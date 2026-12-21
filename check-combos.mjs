import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {checkGreatsword} from './check-greatsword.mjs'
import {checkPhases} from './check-phases.mjs'
import {checkLotus} from './check-lotus.mjs'
import {checkSun,checkShadowSwitch} from './check-sun.mjs'
import {checkMoon} from './check-moon.mjs'
import {buildMap} from './dist/area.js'
const input=file=>fs.readFileSync('dist/'+file,'utf8')
loadTestRules(input)
const {G,createJourney,slot}=await import('./dist/rpg.js')
const {cardRule,forecast,disciplines,finishTypes,coolingRate,inCombo,pendingCharge}=await import('./dist/combos.js')
const map=buildMap(JSON.parse(input('area.json'))),world=JSON.parse(input('rules/world-map.json'))
// Keep scripted hands stable (in particular, whether 迅雷 is held).
const seed=913721,samples=Number(process.argv[2]||6),runSeed=Number(process.argv[3]||seed)
assert(Number.isInteger(samples)&&samples>0&&Number.isInteger(runSeed))
const base=createJourney(world,map,null,seed)
base.begin()
const {cards}=G.getContent(),A=G.arsenal
const keys=Object.keys(A.mixed),schools=Object.keys(disciplines)
const zones=b=>[...b.hand,...b.draw,...b.discard,...b.excluded]
const definitions=s=>s.battle.hand.map(id=>G.definition(s,id))
const mode=process.argv[4]||'endurance',blind=process.argv.includes('--blind')
const fights={
  lord:{node:43,type:'主Boss'},
  first:{node:1,type:'战斗',monsters:['court_ember']},
  single:{node:16,type:'战斗',monsters:['court_bull']},
  pair:{node:4,type:'战斗',monsters:['court_thread','court_tide']}
}
assert(mode==='endurance'||Object.hasOwn(fights,mode))
function battle(key,rng=seed,enemyCount=1,room,prepare){
  const family=disciplines[key]?.family||key,s=structuredClone(base.state)
  const equip=G.dispatch(s,{type:'armWeapon',family})
  assert(equip.ok,equip.reason)
  if(disciplines[key])assert(G.dispatch(s,{type:'katanaPreset',key,family}).ok)
  prepare?.(s)
  s.rng=rng
  const fight=room||{node:16,type:'战斗',monsters:['court_bull','court_drake'].slice(0,enemyCount)}
  const res=G.startBattle(s,{zone:0,encounterIndex:0,...fight})
  assert(res.ok,res.reason)
  const b=s.battle
  assert.equal(b.arm,family)
  assert.equal(b.energy,0)
  assert.deepEqual([b.heat,b.heatCap,b.heatUsed],[0,100,0])
  if(!room){
    for(const e of b.enemies)e.hp=e.maxhp=100000
    b.hp=b.maxhp=100000
  }
  return s
}
function verifyPiles(s){
  const b=s.battle,seen=new Set()
  for(const [k,pile] of Object.entries({...b.piles,[b.arm]:b})){
    const ids=zones(pile).filter(id=>!b.carried?.[id])
    for(const [id,home] of Object.entries(b.carried||{}))if(home===k){assert(b.hand.includes(id),k+' '+id+' '+G.definition(s,id).name+' '+b.arm+' '+b.turn);ids.push(id)}
    assert.deepEqual(ids.filter(id=>!G.definition(s,id).temporary).map(id=>G.katana.origin(s,id)).sort(),s.loadouts[k].slice().sort(),k+' lost a card')
    for(const id of ids){assert(!seen.has(id),id+' duplicated');seen.add(id)}
  }
  assert(b.hand.length<=A.ceiling(s))
  assert.equal(new Set(b.entered).size,b.entered.length)
  assert(b.heatUsed>=0&&b.heatUsed<=b.heat&&b.scale>=30&&b.scale<=100)
  for(const n of [b.sun,b.moon])assert(Number.isInteger(n)&&n>=0&&n<=100)
  if(b.heat>b.heatCap)assert(b.events.some(e=>{
    if(e.type!=='school-combo'||e.turn!==b.turn)return false
    const m=cards[e.source]?.move
    return m?.school==='lastlight'&&e.chargeLimit===2*b.heatCap&&b.heat<=e.heat&&e.heat<=e.chargeLimit||m?.school==='lotus'&&e.heat===b.heat||(e.solar||e.sleeve||m?.tide||m?.drop)&&e.heat>=b.heat&&e.heat<=500
  }))
  const initial=b.events.findLast(e=>e.type==='counter-turn'&&e.turn===b.turn)?.heatCap||100+(b.moonCap||0)
  assert.equal(b.heatCap,Math.min(500,initial+100*(b.swaps-(b.passSwaps||0)))+b.lotusCap+(b.bladeCap||0))
}
function index(s,id){
  const at=definitions(s).findIndex(d=>d.origin===id)
  if(at>=0)return at
  assert(A.seek(s,d=>d.origin===id),id)
  return s.battle.hand.length-1
}
function play(s,id){
  const i=index(s,id),res=G.playCard(s,i)
  assert(res.ok,id+' '+res.reason)
  return res
}
assert.equal(schools.length,24)
assert.equal(keys.length,8)
const all=schools.flatMap(key=>disciplines[key].cards)
assert.equal(new Set(all).size,218)
for(const key of schools)assert.equal(disciplines[key].cards.length,['lotus','mirror'].includes(key)?8:key==='swarm'?11:['sleight','twilight'].includes(key)?10:9)
const finishes=all.filter(id=>cards[id].move.finish)
assert.equal(finishes.length,24)
for(const key of [...schools,...keys]){
  const list=A.presets[key]||A.mixed[key]
  assert.equal(list.length,24)
  assert.equal(A.legal(base.state,list,disciplines[key]?.family||key),'')
  assert(list.every(id=>cards[id].move||cards[id].link))
}
for(const id of all){
  const d=cards[id],m=d.move,rule=cardRule(d)
  if(['twilight','sleight','swarm'].includes(m.school)){
    assert.deepEqual([d.cost,d.gate,d.heat],[0,0,m.heat]);assert.equal(!!m.use,m.school==='sleight')
    const cost=m.spendBoth?'结算后日影−'+m.spendBoth[0]+'／月影−'+m.spendBoth[1]:m.shadowDouble?'无费用':m.use?'排热'+m.use+'%':'升温'+m.heat+'%'
    assert(rule.label.endsWith(cost),id);continue
  }
  assert(d.heat===m.heat&&(m.copy||m.reflect||m.power&&!m.use&&(!m.finish||m.finish==='fixed')?d.heat>0:d.heat===0),id)
  assert.equal(d.cost,0)
  if(m.finish)assert(rule.label.includes(m.thousand?'每轮升温15%至上限':finishTypes[m.finish].cost),id)
  else if(!m.use&&(m.power||m.copy||m.reflect))assert(rule.label.includes('升温'+m.heat+'%'),id)
  else if(m.counter)assert(rule.label.includes('无需热量'),id)
  else assert(m.use>0&&rule.label.includes('排热'+m.use+'%'),id)
  if(d.gate)assert(rule.label.includes('需'+d.gate+'%热量'),id)
  if(m.finish)assert((m.ignition||m.shatter||m.thousand?m.gate===0:m.gate>=60)&&!rule.text.includes('强制结束回合'),id)
  if(m.counter)assert(d.desc.includes('抢回合'),id)
}
// Utility reserves the available heat without lowering total heat or hiding attack gates.
for(const id of all.filter(id=>cards[id].move.use&&!['sleight'].includes(cards[id].move.school))){
  const {school,use}=cards[id].move,s=battle(school),b=s.battle
  const i=index(s,id)
  if(school==='mirror')G.mirror.summon(s)
  if(cards[id].move.drop)b.moon=10
  if(school==='swarm'){
    {b.moon=100;b.moonTurn=b.turn}
    b.lastHits={[b.enemies[0].instanceId]:1}
  }
  b.heat=60;b.heatUsed=b.heat-(school==='swarm'?use/2:use)+1
  assert.match(G.cardReason(s,i),/差1%/)
  assert(!forecast(b,cards[id],G.combos.plan(s,cards[id],i)).includes('→'))
  assert(!G.playCard(s,i).ok)
  b.heatUsed--
  const p=G.combos.plan(s,cards[id],i)
  play(s,id)
  assert.deepEqual([b.heat,b.heatUsed,b.heatCap,b.turn],[60,60,100,1])
  assert.equal(p.heatUsed,b.heatUsed)
}
// Place real copies in explicit zones to isolate pursuit from random draws.
function oboro(hand,foes=1){
  const s=battle('oboro',seed,foes),b=s.battle
  b.draw.push(...b.hand.splice(0))
  for(const name of hand)assert(A.seek(s,c=>c.origin==='katana_'+name))
  s.crit=0
  return s
}
const hitsOf=(b,id)=>b.events.filter(e=>e.type==='damage'&&e.skillOrigin==='katana_'+id)
{
  const s=oboro(['combo','thunder']),b=s.battle,e=b.enemies[0]
  // Some legacy effects counter without a weapon card and cannot apply marks.
  G.damageEnemy(s,10,'physical',{source:'counter',counter:true})
  assert.equal(b.comboHits,0)
  e.airborne=true
  for(const zone of ['discard','excluded']){
    const uid=A.seek(s,c=>c.origin==='katana_thunder')
    assert(uid)
    b.hand.pop()
    b[zone].push(uid)
    b.spent.push(uid)
  }
  play(s,'katana_combo')
  assert.deepEqual([b.heat,b.comboHits,b.bladeGauge,b.hand.length],[14,8,100,6])
  const cuts=hitsOf(b,'combo'),pursuits=hitsOf(b,'thunder')
  assert.deepEqual(cuts.map(h=>h.bladeGain||0),[25,25,25,25,0])
  cuts.forEach((h,i)=>assert(Math.abs(h.raw-s.atk*.2)<1e-6))
  assert.equal(new Set(pursuits.map(h=>h.skillId)).size,3)
  pursuits.forEach((h,i)=>assert(Math.abs(h.raw-s.atk*.4)<1e-6))
  assert.equal(b.cardsPlayed,4)
  assert(pursuits.every(h=>!h.critical))
  assert.equal(new Set(b.spent).size,b.spent.length)
  verifyPiles(s)
}
{
  const s=oboro(['leap','thunder','thunder']),b=s.battle,e=b.enemies[0]
  b.heat=20
  play(s,'katana_leap')
  assert(e.airborne&&!hitsOf(b,'leap')[0].oboroMarks)
  assert.equal(hitsOf(b,'thunder').length,3)
  assert.deepEqual([b.heat,b.comboHits,b.bladeGauge],[39,4,100])
  assert(!b.hand.some(id=>G.definition(s,id).temporary))
  play(s,'katana_leap')
  assert(b.hand.some(id=>G.definition(s,id).temporary&&G.definition(s,id).move.school==='oboro'))
  verifyPiles(s)
}
{
  const s=oboro(['thunder','thunder']),b=s.battle,e=b.enemies[0]
  e.airborne=true
  play(s,'katana_thunder')
  assert.deepEqual([b.heat,b.comboHits,b.bladeGauge],[15,1,25])
  assert(Math.abs(hitsOf(b,'thunder')[0].raw-1.38*s.atk)<1e-6)
  assert(!hitsOf(b,'thunder')[0].critical)
  verifyPiles(s)
}
{
  const s=oboro(['swallow'],2),b=s.battle,[a,c]=b.enemies
  b.heat=65
  a.airborne=true;a.oboroMarks=12;c.oboroMarks=3 // existing marks on a saved enemy, not generated by the new card
  G.selectEnemy(s,1)
  play(s,'katana_swallow')
  const hits=hitsOf(b,'swallow')
  assert.deepEqual(hits.map(h=>h.hit),[1,1,2,2,3,3,4,4])
  assert.deepEqual(hits.slice(-2).map(h=>h.detonated),[12,undefined])
  assert(!a.airborne&&!c.airborne&&!a.oboroMarks&&c.oboroMarks===3)
  assert(Math.abs(hits[6].raw-s.atk*1.2*1.5)<1e-6)
  assert.deepEqual(hits.slice(-2).map(h=>h.slamDamage),[11000,undefined])
  assert.equal(hits[7].combo,8)
  assert.equal(b.turn,1,'the first shield does not end this manual turn')
  assert.equal(b.shieldTurn,b.turn)
  assert(b.events.findIndex(e=>e.type==='boss-phase')>b.events.indexOf(hits[7]),
    'the 90% shield activates after all eight hits of the triggering card')
}
for(const killed of [false,true]){
  const s=oboro(['swallow'],2),b=s.battle,[a,c]=b.enemies
  b.heat=65
  if(killed){a.airborne=true;b.hp=a.hp=1}
  c.oboroMarks=3
  play(s,'katana_swallow')
  assert.equal(hitsOf(b,'swallow').filter(h=>h.target===c.instanceId).length,3)
  assert.equal(c.oboroMarks,3)
}
{
  const s=oboro(['retreat','thunder']),b=s.battle,e=b.enemies[0]
  b.heat=15
  play(s,'katana_retreat')
  assert.deepEqual([b.evades,b.coolingBuff,b.block,b.heat,b.heatUsed,b.comboHits],[1,0,0,15,15,1])
  assert.equal(hitsOf(b,'thunder').length,1)
  s.dodge=0
  let received=0
  for(let i=0;i<2;i++)G.katana.enemyAttack(s,e.instanceId,()=>received++)
  assert.deepEqual([received,b.evades],[1,0])
  verifyPiles(s)
}
{
  const s=oboro(['sheathe','zanshin']),b=s.battle
  b.heat=35
  for(let i=0;i<2;i++){
    index(s,'katana_isshin')
    const uid=b.hand.pop()
    b.discard.push(uid);b.spent.push(uid)
  }
  play(s,'katana_sheathe')
  assert(b.hand.some(id=>G.katana.origin(s,id)==='katana_isshin'&&!b.spent.includes(id)))
  play(s,'katana_zanshin')
  const gift=definitions(s).find(d=>d.temporary)
  assert(gift&&['lotus','mirror'].includes(gift.move.school))
  assert.deepEqual([b.block,b.focus,b.heatUsed],[0,0,30])
  verifyPiles(s)
}
{
  const s=battle('oboro',seed,1,null,s=>s.loadouts.katana.push('katana_basic')),b=s.battle,e=b.enemies[0]
  assert.equal(A.presets.oboro.filter(id=>id==='katana_basic').length,5)
  e.airborne=true
  // Keep the held copies separate from the normal refill.
  b.draw.push(...b.hand.splice(0))
  for(let i=0;i<6;i++)assert(A.seek(s,c=>c.origin==='katana_basic'))
  const heat=[],raw=[]
  for(let i=0;i<6;i++){
    const p=G.combos.plan(s,cards.katana_basic,index(s,'katana_basic'))
    raw.push(p.base,p.hits)
    play(s,'katana_basic');heat.push(b.heat)
  }
  assert.deepEqual(heat,[12,18,21,24,27,39])
  assert.deepEqual(raw,[78,1,78,1,78,1,78,1,70,3,78,1])
  assert.deepEqual(hitsOf(b,'basic').map(h=>h.hit),[1,1,1,1,1,2,3,1])
  assert.equal(b.formIndex,1)
  verifyPiles(s)
}
{
  const s=battle('zenith',seed,2,null,s=>{
    s.loadouts.greatsword.push('link_style_oboro')
    s.loadouts.katana=A.presets.oboro.slice()
    s.loadouts.katana.push('link_style_zenith')
  }),b=s.battle,[a,c]=b.enemies
  const defense=G.bossDefense(s)
  play(s,'arts_zenith_1')
  assert(a.airborne&&!c.airborne)
  assert.equal(G.bossDefense(s),defense/2)
  play(s,'link_style_oboro')
  assert(inCombo(b)&&a.airborne&&b.comboHits===1)
  G.selectEnemy(s,1)
  assert.equal(G.bossDefense(s),c.def)
  assert.equal(G.combos.plan(s,cards.katana_combo,0).hits,2)
  G.selectEnemy(s,0)
  assert.equal(G.bossDefense(s),defense/2)
  assert.equal(G.combos.plan(s,cards.katana_combo,0).hits,5)
  play(s,'katana_combo')
  assert(a.airborne&&b.bladeGauge===100&&!a.oboroMarks)
  const marks=0,hits=b.comboHits
  play(s,'link_style_zenith')
  b.heat=70
  b.sparring='infinite'
  c.airborne=true;c.oboroMarks=2
  play(s,'arts_zenith_9')
  assert(!a.airborne&&c.airborne&&!a.oboroMarks&&c.oboroMarks===2)
  assert.equal(G.bossDefense(s),defense)
  assert(b.comboHits>hits&&inCombo(b))
  assert(b.events.some(e=>e.type==='damage'&&e.slam&&e.detonated===marks&&e.target===a.instanceId))
  verifyPiles(s)
  assert(G.endTurn(s).ok)
  assert(!c.airborne&&!inCombo(b)&&!a.oboroMarks&&c.oboroMarks===2)
}
{
  const s=battle('zenith'),b=s.battle
  b.heat=20
  play(s,'arts_zenith_4')
  assert(b.enemies[0].airborne&&inCombo(b)&&!b.comboHits)
  assert(G.endTurn(s).ok)
  assert(!b.enemies[0].airborne&&!inCombo(b))
}
{
  const s=oboro(['leap','retreat','basic','basic','basic']),b=s.battle,e=b.enemies[0]
  b.heat=20
  play(s,'katana_leap')
  // Put all newly drawn thunder cards back before testing actions with no hit.
  const reserve=()=>{for(let i=b.hand.length-1;i>=0;i--)if(G.definition(s,b.hand[i]).move?.pursuit)b.draw.push(...b.hand.splice(i,1))}
  reserve()
  play(s,'katana_retreat')
  assert(e.airborne&&b.comboHits===1)
  e.states.push({id:'evasion',chance:1,remaining:1})
  reserve()
  play(s,'katana_basic')
  assert.equal(b.comboHits,1)
  assert(!e.oboroMarks&&e.airborne&&b.formIndex===1)
  assert.deepEqual([b.heat,b.heatUsed,b.evades],[51,15,1])
  verifyPiles(s)
  assert(G.endTurn(s).ok)
  assert(!e.airborne&&!b.comboHits&&!b.formIndex&&b.scale===100)
}
// Exact and overshooting attacks lock further heat generation but never pass the turn.
for(const [limit,start,ends] of [[100,87,false],[100,88,true],[100,99,true],[200,88,false],[200,188,true],[500,487,false],[500,493,true]]){
  const s=battle('oboro'),b=s.battle
  b.heatCap=limit;b.heat=start;b.heatUsed=30
  const p=G.combos.plan(s,cards.katana_basic,0)
  const res=play(s,'katana_basic')
  assert(res.damage>0)
  assert.equal(p.overheat,ends)
  assert.equal(b.events.filter(e=>e.type==='overheat').length,ends?1:0)
  assert.deepEqual([b.turn,b.heat,b.heatUsed,b.heatCap],[1,Math.min(limit,start+12),30,limit])
  if(ends){
    for(const id of ['katana_basic','katana_isshin','katana_swallow','link_random_cold','link_random_hot'])
      assert.match(G.combos.reason(s,cards[id]),/过热/)
    s.hp-=40
    assert(!G.potion(s).ok)
    for(const type of ['potion','summon','bossCard','steal'])assert.match(G.dispatch(s,{type}).reason,/过热/)
    play(s,'katana_retreat')
    assert.deepEqual([b.heat,b.heatUsed,b.turn],[limit,45,1])
    assert.equal(coolingRate(s),72.5)
    assert.equal(b.evades,1)
  }
}
{
  const s=battle('oboro'),b=s.battle
  b.heat=95;b.heatUsed=95
  const base=G.combos.plan(s,cards.katana_swallow,0)
  assert.equal(base.bonus,72)
  assert.equal(G.combos.plan(s,cards.katana_leap,0).bonus,36)
  play(s,'link_random_hot')
  assert.deepEqual([b.heat,b.heatUsed,b.heatCap],[95,95,200])
  play(s,'link_random_cold')
  assert.deepEqual([b.heat,b.heatUsed,b.heatCap],[95,0,300])
  assert.equal(G.combos.plan(s,cards.katana_swallow,0).bonus,0)
  assert(G.endTurn(s).ok)
  assert.deepEqual([b.heat,b.heatUsed,b.heatCap],[0,0,100])
  assert(b.events.some(e=>e.type==='cooling'&&e.to===0))
}
{
  const s=battle('storm'),b=s.battle,finale=cards[disciplines.storm.hero]
  b.heat=150;b.heatCap=200;b.heatUsed=29
  assert(!G.combos.plan(s,finale,0).boosted)
  b.heatUsed=30
  assert(G.combos.plan(s,finale,0).boosted)
  b.heatUsed=150
  assert.equal(G.combos.plan(s,finale,0).bonus,80)
  assert.equal(G.combos.plan(s,cards.katana_leap,0).bonus,40)
}
// Heat-reducing passives can soften the third attack but cannot make it cool the gauge.
for(const level of [1,6]){
  const s=battle('oboro',16,1,null,s=>{
    s.loadouts.katana=s.loadouts.katana.filter(id=>id!=='katana_thunder')
    s.graySlots=['gray_breath','gray_blood']
    s.souls.gray.gray_breath=level
    s.souls.gray.gray_blood=1
  }),b=s.battle
  play(s,'katana_basic');play(s,'katana_combo')
  assert.equal(b.heat,20)
  const p=G.combos.plan(s,cards.katana_basic,0)
  play(s,'katana_basic')
  assert.equal(b.heat,p.heat)
  assert.equal(b.heat,level===1?24:21)
}
// A weapon slot accepts a mix of its three styles and switches to other families.
{
  const s=structuredClone(base.state),deck=A.mixed.katana
  assert.equal(A.legal(s,deck.slice(0,20)),'')
  assert.equal(A.legal(s,[...deck,...Array(6).fill('katana_basic')]),'')
  assert(A.legal(s,deck.slice(0,19)))
  assert(A.legal(s,[...deck,...Array(7).fill('katana_basic')]))
  for(const bad of ['weapon_special','link_weapon_katana','link_style_lotus','link_reset','monster_mob_0_0_c']){
    assert(!A.edit(s,{cards:[bad,...deck.slice(1)]}).ok,bad)
  }
  assert(A.edit(s,{family:'bow',cards:A.presets.stars}).ok)
  assert.deepEqual(s.deck,deck)
  assert(A.arm(s,'bow').ok)
  assert.deepEqual(s.deck,A.presets.stars)
  assert(!G.dispatch(s,{type:'salvage',uid:s.equipment.weapon}).ok)
  assert(A.arm(s,'katana').ok)
  assert(!s.items.some(item=>item.loan))
}
{
  const s=battle('oboro'),b=s.battle
  const i=index(s,'katana_leap'),hand=b.hand.slice()
  assert(!G.playCard(s,i).ok)
  assert.deepEqual(b.hand,hand)
  play(s,'katana_basic')
  assert.deepEqual([b.heat,b.scale,b.strikes],[12,100,1])
  const first=b.hand.length
  play(s,'katana_combo')
  assert(b.hand.length>=5&&b.hand.length<=Math.max(5,first))
  assert.deepEqual([b.heat,b.scale,b.comboHits],[26,96,3])
  play(s,'katana_basic')
  assert.equal(b.scale,81,'a second copy compounds the same-name penalty')
  play(s,'katana_leap')
  assert.deepEqual([b.enemies[0].airborne,b.heat],[true,57])
  const p=G.combos.plan(s,cards.katana_thunder,0)
  assert(p.boosted&&p.detail.includes('高热'))
  s.crit=0
  const strike=play(s,'katana_thunder')
  assert(strike.damage>0&&!b.events.findLast(e=>e.type==='damage').critical)
  const scale=b.scale,heat=b.heat
  play(s,'katana_retreat')
  assert.equal(b.scale,scale)
  assert.deepEqual([b.heat,b.heatUsed],[0,0])
  assert.match(G.cardReason(s,index(s,'katana_swallow')),/热量/)
  assert.equal(b.bladeRank,1)
  play(s,'katana_basic');play(s,'katana_thunder')
  b.heat=65 // isolate the earlier finisher gate from the opening's real heat reset
  assert.equal(G.combos.plan(s,cards.katana_swallow,0).bonus,0)
  const turn=b.turn
  play(s,'katana_swallow')
  assert.deepEqual([b.turn,b.heat,b.heatUsed],[turn,165,0])
  assert(b.comboHits>0)
  assert(G.endTurn(s).ok)
  assert.deepEqual([b.turn,b.scale,b.heat,b.comboHits],[turn+1,100,0,0])
  verifyPiles(s)
}
{
  const s=battle('oboro',seed,1,null,s=>{
    s.lv=5
    A.unlock(s)
    assert.equal(s.souls.red.link_reset,1)
    assert(A.edit(s,{family:'greatsword',cards:[...s.loadouts.greatsword,'link_weapon_katana']}).ok)
    assert(A.edit(s,{cards:[...s.loadouts.katana,'link_reset']}).ok)
  }),b=s.battle
  play(s,'katana_basic')
  play(s,'katana_combo')
  play(s,'katana_leap')
  play(s,'katana_sheathe')
  const guard=b.block
  const seen=b.spent.slice(),saved=[b.enemies[0].airborne,b.heat,b.comboHits,b.scale]
  assert(G.cardReason(s,index(s,'link_reset')))
  play(s,'link_style_oath')
  assert.deepEqual([b.arm,b.heatCap,b.heatUsed,b.focus,b.block],['greatsword',300,0,0,guard])
  assert.deepEqual([b.enemies[0].airborne,b.heat,b.comboHits,b.scale],saved)
  assert(definitions(s).some(d=>d.move?.school==='oath'))
  play(s,'link_weapon_katana')
  assert.deepEqual([b.arm,b.enemies[0].airborne,b.heat,b.comboHits,b.scale],['katana',...saved])
  assert.deepEqual([b.heatCap,b.heatUsed,b.focus,b.block],[400,0,0,guard])
  assert(seen.every(id=>b.discard.includes(id)))
  assert(!A.targets(b,{}).some(k=>k==='katana'||k==='greatsword'))
  assert(G.combos.reason(s,cards.link_style_oath))
  assert(G.combos.reason(s,cards.link_weapon_katana))
  play(s,'link_reset')
  assert(b.resetUsed&&b.entered.length===1&&b.arm!=='katana')
  assert.equal(A.targets(b,{}).length,7)
  assert(G.combos.reason(s,cards.link_reset))
  verifyPiles(s)
  assert(!A.arm(s,'hammer').ok&&!A.edit(s,{cards:A.mixed.hammer}).ok)
  assert(G.endTurn(s).ok)
  assert.equal(b.entered.length,0)
  assert.equal(A.targets(b,{}).length,7)
  assert(G.combos.reason(s,cards.link_reset))
}
// Fixed and random switches share the same once-per-destination budget.
{
  const s=battle('katana'),b=s.battle
  const visited=new Set()
  for(let i=0;i<keys.length;i++){
    const prev=b.arm
    const available=zones(b).filter(id=>!b.spent.includes(id)).map(id=>G.katana.origin(s,id))
    play(s,available.includes('link_random_hot')?'link_random_hot':'link_random_cold')
    assert(!visited.has(b.arm)&&b.arm!==prev)
    visited.add(b.arm)
    verifyPiles(s)
  }
  assert.equal(A.targets(b,{}).length,0)
  assert(G.combos.reason(s,cards.link_random_hot))
  assert.equal(visited.size,keys.length)
}
// The enemy takes its whole sequence before cooling resumes. A pursuit adds heat first.
{
  const s=battle('oboro',16,1,fights.lord),b=s.battle
  s.dodge=0
  b.heat=100
  Object.assign(b.enemies[0],{speed:100,atb:300})
  assert(G.endTurn(s).ok)
  const events=type=>b.events.filter(e=>e.type===type)
  assert.deepEqual(events('cooling').map(e=>[e.from,e.to,e.span]),[[100,30,1.4],[45,0,.9]])
  assert.deepEqual(events('damage').map(e=>[e.vulnerability,e.hp]),[[30,10],[30,10],[45,17]])
  assert.deepEqual([b.heat,b.heatUsed,b.turn],[0,0,2])
}
// An attacking opponent is interrupted before the other ready opponents can act.
for(const id of all.filter(k=>cards[k].move.counter)){
  const d=cards[id],s=battle(d.move.school,seed,2),b=s.battle
  for(const enemy of b.enemies){
    enemy.airborne=true
    const data=b.monsterData[enemy.monsterId]
    ;(data.demoStats||data).randomSkills=[{id:'attack',name:'试招',power:1,hits:3}]
    enemy.atb=1000
    delete enemy.plannedIntent
  }
  b.atb=1000;delete b.plannedIntent
  Object.assign(b,{swaps:1,heat:164,heatCap:200,heatUsed:60,block:22,focus:42,coolingBuff:30})
  const dodge=d.move.metric==='dodge'
  if(dodge){b.sun=b.moon=100;b.sunTurn=b.moonTurn=b.turn}
  const bonus=G.combos.plan(s,d,0).counterBonus,wardBefore=b.block+Math.round(G.actorAtk(s)*(d.move.shield||0)/100)
  const hp=s.hp
  play(s,id)
  assert.equal(s.hp,hp)
  const blade=['over','moon'].includes(d.move.metric)
  assert.deepEqual([b.heat,b.heatCap,b.heatUsed,b.focus,b.coolingBuff],blade?[0,d.move.metric==='moon'?210:200,0,42,30]:[164,200,60,42,30])
  assert.equal(bonus,({katana_isshin:164,arts_oath_6:wardBefore*2,arts_twilight_7:0,arts_sleight_5:0,arts_swarm_3:0})[id])
  if(id==='arts_oath_6')assert.equal(b.block,wardBefore+Math.round(b.events.filter(e=>e.type==='damage'&&e.source==='player').reduce((sum,e)=>sum+e.hp,0)*.05))
  assert(!b.events.some(e=>e.type==='cooling'))
  assert.equal(b.turn,2)
  assert.equal(b.riposte,d.move.boost)
  assert.equal(b.comboHits,dodge?6:2)
  assert(b.enemies.every(e=>!e.airborne&&!e.oboroMarks))
  assert.equal(b.events.filter(e=>e.type==='enemy-windup').length,1)
  const p=G.combos.plan(s,cards[disciplines[d.move.school].cards[0]],0)
  assert(Math.abs(p.power/p.base-(blade?1:1.2)*1.42*(1+b.riposte/100))<.00001)
  play(s,'link_random_hot')
  assert.equal(b.riposte,d.move.boost)
  assert.equal(b.scale,100)
}
{
  const s=battle('oboro'),b=s.battle
  const data=b.monsterData[b.monsterId]
  ;(data.demoStats||data).randomSkills=[{id:'guard',name:'格挡',power:0,effects:[{op:'shield',amount:1}]}]
  delete b.plannedIntent;delete b.enemies[0].plannedIntent
  const from=b.events.length
  play(s,'katana_isshin')
  const events=b.events.slice(from),foe=b.enemies[0].instanceId
  assert(events.some(e=>e.type==='enemy-support'&&e.skillId==='guard'&&e.actor===foe&&e.target===foe))
  assert(!events.some(e=>e.type==='evade'&&e.target==='player'))
  assert(!events.some(e=>e.type==='card-start'&&e.id==='katana_isshin'&&e.forced))
  assert(!b.isshin&&!b.riposte&&!b.comboHits)
  assert.equal(b.turn,2)
}
{
  const s=battle('oboro',seed,1,null,s=>{
    s.souls.gray.gray_archive=1
    s.graySlots=['gray_archive']
  }),b=s.battle
  b.discard.push(...b.draw.splice(0))
  b.spent=b.discard.slice()
  const remaining=b.hand.length
  G.effect(s,{op:'draw',amount:2})
  assert.equal(b.hand.length,remaining)
  b.spent=[]
  G.effect(s,{op:'draw',amount:2})
  assert.equal(b.hand.length,remaining+3)
}
// Old saves can have a summon freezing a depleted weapon hand.
{
  const s=battle('oboro'),b=s.battle,id='boss_secret_0_0',owned=cards[id].startingOwned
  s.bossCopies[id]=1
  s.extraDeck.push(id)
  s.summonOwned[id]={...owned}
  s.summonDecks[id]=Object.entries(owned).flatMap(([id,count])=>Array(count).fill(id))
  play(s,'katana_basic')
  play(s,'katana_combo')
  play(s,'katana_thunder')
  b.draw.push(...b.hand.splice(1))
  b.enemies[0].airborne=true
  assert(G.dispatch(s,{type:'summon',id}).ok)
  assert(b.enemies[0].airborne)
  const lost=structuredClone(s)
  lost.battle.summon.hp=0
  assert(G.afterAction(lost).forcedTurn&&!lost.battle.enemies[0].airborne)
  delete s.loadouts
  delete b.arm
  delete b.scale
  G.arsenal.migrate(s)
  assert.equal(b.energy,cards[id].summon.energy)
  assert(G.dispatch(s,{type:'dismissSummon'}).ok)
  assert(b.enemies[0].airborne)
  assert.deepEqual([b.energy,b.heat,b.scale,b.hand.length],[0,0,100,5])
  assert(G.combos.hint(s)>=0)
}
// Every gated move checks heat before play. 天华 can open from zero.
for(const key of schools){
  const s=battle(key),b=s.battle
  for(const id of disciplines[key].cards){
    const d=cards[id]
    if(!d.gate)continue
    b.heat=d.gate-1
    assert(G.combos.reason(s,d))
    b.heat=d.gate
    assert(!G.combos.reason(s,d))
  }
  if(key==='sleight'){assert(cards[disciplines[key].hero].move.drop);continue}
  if(key==='swarm'){b.sun=b.moon=100;b.sunTurn=b.moonTurn=b.turn}
  Object.assign(b,{heat:89,heatCap:200,heatUsed:35,swaps:1})
  const id=disciplines[key].hero,d=cards[id],m=d.move
  const p=G.combos.plan(s,d,index(s,id))
  assert(!forecast(b,d,p).includes('结束回合'))
  play(s,id)
  assert.equal(b.turn,1)
  const strikes=b.events.filter(e=>e.type==='damage'&&e.skillOrigin===id&&e.source==='player'&&!e.shadow)
  if(key==='swarm'){
    assert.deepEqual([strikes.length,b.sun,b.moon,b.heat,b.heatUsed],[0,0,0,89,35])
    assert.equal(b.events.find(e=>e.type==='lanterns').order.length,10)
    assert(b.events.some(e=>e.type==='technique-finish'&&e.id===id))
    continue
  }
  assert.equal(strikes.length,p.hits)
  if(m.sea)assert.deepEqual([b.heat,b.heatUsed,p.hits],[109,35,5])
  else if(m.ignition)assert.deepEqual([b.heat,b.heatUsed,p.hits],[289,35,2])
  else if(m.finish==='fixed')assert.deepEqual([b.heat,b.heatUsed],[189,35])
  else{
    assert.deepEqual([b.heat,b.heatUsed,p.hits],m.finish==='limit'?[200,35,8]:[89,89,3])
    assert.equal(strikes[1].raw,strikes[0].raw/4)
  }
  if(m.finish==='use'){
    b.heat=200
    play(s,id)
    assert.deepEqual([b.heat,b.heatUsed,b.turn],[200,200,1])
    assert.match(G.combos.reason(s,d),/用尽/)
  }
  assert(b.events.some(e=>e.type==='technique-finish'&&e.id===id))
}
const {checkMirror}=await import('./check-mirror.mjs')
await checkGreatsword({G,battle,disciplines,index,player:base.state,journey:(seed=1)=>createJourney(world,map,null,seed,'all-cards')})
const {checkBlade}=await import('./check-katana-spirit.mjs')
checkBlade({G,battle,play,index,verifyPiles})
checkMirror({G,battle,disciplines,verifyPiles})
checkLotus({G,battle,disciplines,verifyPiles,forecast})
checkSun({G,battle,disciplines,verifyPiles,forecast,player:base.state,practice:(await import('./dist/practice.js')).practice})
checkShadowSwitch({G,slot,verifyPiles,fresh:(store,seed)=>createJourney(world,buildMap(JSON.parse(input('area.json'))),store,seed,'all-cards')})
checkMoon({G,battle,disciplines,verifyPiles,forecast,pendingCharge})
const {checkSwarm}=await import('./check-swarm.mjs')
checkSwarm({G,battle,disciplines,verifyPiles,forecast,index})
const {checkExpansion}=await import('./check-expansion.mjs')
checkExpansion({G,world,battle,base,zones,verifyPiles,play,index,disciplines,cardRule})
checkPhases(G,battle,play,cards,all.filter(k=>cards[k].move.counter))
// Leave room for the planned swap or finisher. 焚苑 can overheat from 42%.
// Keep the original route policy for other weapons. Only dagger counters and the queued sleeve
// are active decisions, not end-of-round filler to cast merely because they have a vent cost.
const utility=d=>d.move?.use&&!d.move.power&&!d.move.pass&&(!['twilight','sleight'].includes(d.move.school)||!d.move.counter&&!d.move.sleeve)
const tally=[],rounds=mode==='endurance'?3:1
const start=Date.now()
for(const key of [...schools,...keys]){
  const turns=Array.from({length:rounds},()=>({pass:0,solo:0,swap:0,early:0,phase:0,miss:0}))
  let example,peak=0
  const routes=new Set()
  for(let i=0;i<samples;i++){
    const rng=((i+1)*2654435761+runSeed)>>>0,roll={rng:(rng^0xb2934c19)>>>0}
    const s=battle(key,rng,1+i%2,fights[mode]),b=s.battle
    assert.equal(b.hand.length,5)
    for(const [turn,stats] of turns.entries()){
      if(!s.battle){stats.miss++;example??={rng,turn,outcome:s.lastBattle?.outcome};continue}
      const here=b.arm,round=b.turn,swap=(i&2)===0
      // Mirror opens with a summon and a setup card, then a finisher or a change of weapon.
      const mirror=key==='mirror'&&here==='katana',opening=mirror?2:3
      let attacks=0,after=0,transfers=0,finished=false
      const route=[]
      if(s.hp<s.maxhp*.5&&s.potions&&!G.combos.overheated(b))assert(G.potion(s).ok)
      verifyPiles(s)
      while(s.battle===b&&b.turn===round&&!finished&&route.length<35){
        if(!blind&&b.arm==='katana'&&b.bladeRank&&s.hp<s.maxhp*.75&&s.potions&&!b.potionUsed&&!G.combos.overheated(b))assert(G.potion(s).ok)
        const hand=definitions(s),options=hand.map((d,i)=>i).filter(i=>!G.cardReason(s,i))
        const choose=fn=>{
          const choices=options.filter(j=>fn(hand[j]))
          const safe=blind?choices:choices.filter(j=>{
            const m=hand[j].move
            const switching=swap&&!transfers
            if(b.arm==='katana'&&m&&!m.copy){
              const p=G.combos.plan(s,hand[j],j)
              if(p.blade?.hpFee&&s.hp-p.blade.hpFee<s.maxhp*.45)return false
              if(switching&&attacks<opening&&p.overheat)return false
            }
            if(!m?.seedHeat&&!(m?.power&&(m.school==='sleight'||m.school==='swarm'&&switching||m.school==='twilight'&&(switching||m.chilian&&b.moon))))return true
            const p=G.combos.plan(s,hand[j],j)
            return !p.overheat&&!(p.moon===100&&b.moon<100&&(switching||p.heat===p.heatUsed&&!p.sun))
          })
          const switchDaggers=!blind&&swap&&!transfers&&b.arm==='daggers'
          const warm=switchDaggers&&!safe.length?choices.filter(j=>!G.combos.plan(s,hand[j],j).overheat):[]
          const pool=safe.length?safe:warm.length?warm:choices
          return pool[Math.floor(G.rng(roll)*pool.length)]
        }
        let idx
        // An enemy decoy is already on the field. Pair it with another native
        // move instead of spending the opening on a second copy of the same decoy.
        if(!blind&&mirror&&attacks<opening&&b.clones?.length&&b.enemies.some(e=>e.reflectionOf&&e.hp>0)){
          idx=options.find(j=>hand[j].move?.split)??options.find(j=>hand[j].move?.copy)
        }
        // The katana's new physical vent opens before its attack. Use this real
        // resource when available rather than stumbling into a dry or capped hand.
        if(!blind&&b.arm==='katana'&&b.bladeGauge===100&&(!swap||transfers||attacks<opening)){
          const opened=(d)=>d.move&&!d.move.copy&&!d.move.pass&&G.combos.plan(s,d,b.hand.indexOf(d.id)).blade?.open
          idx??=choose(d=>opened(d)&&d.move.power&&!d.move.finish)
          idx??=choose(d=>opened(d)&&!d.move.power)
        }
        const ready=swap?after>=2:attacks>=opening
        if(b.arm!=='daggers'&&swap&&!transfers&&attacks>=2&&!b.heatUsed)idx??=choose(utility)
        if(swap&&!transfers&&attacks>=opening)idx??=choose(d=>d.link)
        if(ready)idx??=choose(d=>d.move?.finish||d.move?.drop)
        if(!blind&&b.arm==='daggers'&&idx===undefined){
          const build=!swap||transfers,bright=G.combos.sunlit(b),cold=G.combos.moonlit(b)
          if(build&&(!bright||!cold)&&!b.shadowDouble)idx=choose(d=>d.move?.shadowDouble)
          if(build&&!cold)idx??=choose(d=>d.move?.crescent||d.move?.surge)
          if(!bright)idx??=choose(d=>d.move?.dawn||d.move?.obsidian)
          if(build&&(!bright||!cold))idx??=choose(d=>d.move?.shadowDouble)
          if(build&&!cold)idx??=choose(d=>d.move?.school==='sleight'&&d.move.power&&!d.move.lunarEclipse&&!d.move.drop)
        }
        if(b.arm==='daggers'&&swap&&!transfers&&attacks>=2&&!b.heatUsed)idx??=choose(utility)
        idx??=choose(d=>d.move?.power&&!d.move.finish&&(!d.move.drop||swap&&!transfers))
        idx??=choose(d=>d.move?.drop)
        idx??=choose(d=>d.move?.reflect)
        idx??=choose(d=>d.move?.copy)
        idx??=choose(utility)
        if(idx===undefined)break
        const d=hand[idx],n=b.events.length,prev=b.arm,heat=b.heat,used=b.heatUsed,cap=b.heatCap,scale=b.scale,hits=b.comboHits
        const mirrorCount=b.clones?.length||0
        const vent=G.combos.venting(b,d),sun=b.sun,moon=b.moon,bright=G.combos.sunlit(b),cold=G.combos.moonlit(b),doubling=b.shadowDouble
        route.push(d.origin)
        let choice
        if(d.move?.copy){
          // Keep airborne finishers for the end. A slam and its 80% replay can cross the 90% phase together.
          const setup=(id,j)=>j!==idx&&hand[j].move&&!hand[j].move.pass&&!hand[j].move.copy&&!hand[j].move.counter
          const uid=b.hand.find((id,j)=>j!==idx&&(hand[j].move?.reflect||hand[j].move?.split||hand[j].move?.phantom||hand[j].move?.power&&!hand[j].move.finish))||
            b.hand.find((id,j)=>setup(id,j)&&!hand[j].move.slam)||b.hand.find(setup)
          if(uid){
            const pick=G.mirror.selection(s,d,[uid])
            choice=pick.options?[uid,pick.options[0]]:[uid]
          }
        }
        const restore=b.mirrorLast?.bond?.restore||0
        const res=G.playCard(s,idx,choice)
        assert(res.ok,d.name+' '+res.reason)
        if(d.link){
          transfers++
          assert.notEqual(b.arm,prev)
          assert.deepEqual([b.sun,b.moon,b.shadowDouble],[0,0,false],d.name)
          if(b.turn===round)assert.deepEqual([G.combos.sunlit(b),G.combos.moonlit(b)],[bright,cold],d.name)
          const replays=b.events.slice(n).filter(e=>e.type==='mirror-repeat').length
          if(b.turn!==round){
            assert(replays>0&&b.events.slice(n).some(e=>e.type==='boss-phase'))
            assert.deepEqual([b.scale,b.comboHits,b.heat,b.heatUsed],[100,0,0,0])
            continue
          }
          assert.equal(b.scale,Math.min(100,scale+replays*restore))
          assert.equal(b.comboHits,hits+b.events.slice(n).filter(e=>e.type==='damage'&&e.shadow&&e.combo).length)
          assert.deepEqual([b.heat,b.heatUsed,b.heatCap],[heat,d.link.keep?used:0,Math.min(500+b.lotusCap+(b.bladeCap||0),cap+100)])
        }
        if(d.move?.reflect||d.move?.copy){
          const cardEvents=b.events.slice(n)
          if(prev==='katana')assert(b.clones.length||cardEvents.some(e=>e.type==='mirror-lost'))
          else{
            // Retention cannot create a native free summon or activate the blade.
            // A real earned mirror is still eligible for an explicit split/sync.
            const effect=cards[cardEvents.find(e=>e.type==='card-start'&&e.instanceId===d.id)?.effectId]||d
            assert(!cardEvents.some(e=>e.type==='blade-open'||e.bladeGain))
            if(!mirrorCount||!effect.move?.split)assert(!cardEvents.some(e=>e.type==='mirror-born'))
            if(!mirrorCount||!effect.move?.thousand)assert(!cardEvents.some(e=>e.type==='mirror-sync'))
          }
          if(transfers)after++
          else attacks++
        }else if(d.move?.finish==='lanterns'){
          const events=b.events.slice(n),order=events.find(e=>e.type==='lanterns').order
          assert(bright&&cold);assert.equal(order.length,10)
          if(b.turn===round)assert.deepEqual([b.heat,b.heatUsed,b.sun,b.moon],[heat,used,0,0])
          finished=events.some(e=>e.type==='damage'&&order.includes(e.skillOrigin)&&e.final>0)
        }else if(d.move?.power){
          const landed=b.events.slice(n).some(e=>e.type==='damage'&&e.skillId===d.id&&(e.hp>0||e.violet>0))
          if(d.move.drop&&ready){
            assert(moon>0)
            if(b.turn===round)assert.equal(b.moon,0)
            finished=landed
          }else if(d.move.finish){
            if(b.turn!==round)assert(b.events.slice(n).some(e=>e.type==='boss-phase'),'only a boss transition may take the turn')
            else if(b.events.slice(n).some(e=>e.type==='blade-open')){
              assert.deepEqual([b.heat,b.heatUsed],[0,0],d.name)
            }else if(d.move.sea){assert.deepEqual([b.heat,b.heatUsed],[Math.min(cap,heat+20),used],d.name)}
            else if(d.move.finish==='use'){
              assert.deepEqual([b.heat,b.heatUsed],[heat,heat],d.name)
            }else if(vent||d.move.shatter){
              const cost=vent?d.move.heat:d.move.use
              assert.deepEqual([b.heat,b.heatUsed],[heat,used+cost],d.name)
            }else if(d.move.ignition){
              const casts=b.events.slice(n).filter(e=>e.type==='skill-impact'&&e.skillId===d.id).length
              assert.deepEqual([b.heat,b.heatUsed],[heat+100*casts,used])
            }else{
              const expected=d.move.finish==='fixed'?Math.min(cap,heat+100):cap
              assert.deepEqual([b.heat,b.heatUsed],[expected,used],d.name)
            }
            if(d.move.sea&&b.turn===round)assert.equal(b.sun,Math.min(100,sun+(doubling?40:20)))
            finished=landed
          }else if(landed){
            if(transfers)after++
            else attacks++
          }
        }
        if(s.battle)verifyPiles(s)
      }
      peak=Math.max(peak,route.length)
      if(attacks>=opening&&finished&&(!swap?here===b.arm:transfers===1&&after>=2)){
        stats.pass++
        stats[swap?'swap':'solo']++
        routes.add(route.join(','))
      }else if(!s.battle&&s.lastBattle?.outcome==='win')stats.early++
      else if(b.turn!==round&&b.enemies.some(e=>e.violet))stats.phase++
      else{
        stats.miss++
        example??={rng,arm:here,turn,swap,attacks,after,finished,route}
      }
      if(s.battle&&b.turn===round&&turn+1<rounds){
        // Convert remaining heat into buffs and faster cooling before passing.
        while(s.battle===b&&b.turn===round){
          const hand=definitions(s)
          // Once the chain has finished, spend a capped blade to end at zero heat
          // rather than taking the enemy's longest possible cooling window.
          const open=b.arm==='katana'&&b.bladeGauge===100&&b.heat>0?hand.findIndex((d,j)=>d.move&&!d.move.copy&&!d.move.pass&&!G.cardReason(s,j)&&G.combos.plan(s,d,j).blade?.open):-1
          const i=open>=0?open:hand.findIndex((d,j)=>(utility(d)||b.heat>b.heatCap&&d.move?.metric==='over')&&!G.cardReason(s,j))
          if(i<0)break
          assert(G.playCard(s,i).ok)
        }
        if(s.battle!==b||b.turn!==round)continue
        if(s.hp<s.maxhp*.5&&s.potions&&!b.potionUsed&&!G.combos.overheated(b))assert(G.potion(s).ok)
        assert(G.endTurn(s).ok)
      }
    }
  }
  tally.push({key,turns,routes:routes.size,peak,example})
  console.log(key,turns.map(t=>t.pass).join('/'),routes.size,'routes',example?JSON.stringify(example):'')
}
const worst=Math.min(...tally.flatMap(row=>row.turns.map(t=>t.pass)))/samples
console.log('Minimum '+(100*worst).toFixed(2)+'% in '+((Date.now()-start)/1000).toFixed(2)+'s')
if(process.argv[2])console.log(JSON.stringify({seed:runSeed,samples,mode,blind,tally}))
if(mode==='endurance'||mode==='lord'){
  const swaps=2*Math.floor(samples/4)+Math.min(samples%4,2)
  for(const row of tally)for(const t of row.turns){
    if(swaps)assert(t.swap/swaps>.9,row.key+' switch route')
    if(samples>swaps)assert(t.solo/(samples-swaps)>.9,row.key+' same weapon route')
  }
}
