// Real field and throne interactions; legal editor decks, no battle/hand/RNG/stat writes.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json')))
const entry=name=>'katana_'+name
// A legal mixed-school Katana recipe. Its old Lotus/Oboro fillers changed; the original named-seed and image assertions below remain unchanged.
const deck='mirror_copy lotus_spark lotus_blaze mirror_split mirror_thousand lotus_rain mirror_reflect mirror_shatter mirror_thousand lotus_crown mirror_copy mirror_thousand lotus_rain lotus_crown mirror_split mirror_copy lotus_blaze mirror_shatter lotus_spark lotus_blaze'.split(' ').map(entry)
const ok=r=>assert(r?.ok,r?.reason)
const pos=t=>({x:t.x,y:t.h??t.y,z:t.z})
function start(kind,seed,list=deck,allowTransfer=false){
  const j=createJourney(world,map,null,seed,'all-cards')
  const s=j.state;j.begin()
  assert.equal(list.length,20)
  const links=list.filter(id=>G.definition(s,id)?.link)
  assert.deepEqual(links,allowTransfer?['link_weapon_greatsword']:[])
  assert(list.every(id=>links.includes(id)||G.definition(s,id)?.family==='katana'))
  assert.equal(G.arsenal.legal(s,list,'katana'),'');ok(j.dispatch({type:'weaponDeck',family:'katana',cards:list}))
  assert.deepEqual(Array.from(s.items,g=>[g.templateId,g.upgrade]),[['corridor_armor',0],['solo_katana_01',0]])
  if(kind==='fox'){
    const z=j.map.zones.get(43)
    ok(j.enter(pos(z.bossTile||z.cells[0]),0));assert(j.prompt().startsWith('挑战'));ok(j.interact())
  }else{
    ok(j.enter(pos(j.map.curtain.gate.trigger),0));ok(j.interact())
    ok(j.travel(1,pos(j.area(1).ports[0].cell),0))
    const hall=j.map.zones.get(7),p=pos(hall.cells.at(-1))
    ok(j.enter(p,0))
    // Pace one metre back and forth in an eligible tile. The game picks the
    // encounter threshold, post and party. Do not request a specific roster.
    for(let n=0;!s.battle&&n<300;n++){
      const here={...p,x:p.x+(n%2?0:1)};j.enter(here,0);j.walkRisk(here,0,1)
    }
    assert(s.battle?.encounterContext.roaming)
  }
  const b=s.battle
  assert.deepEqual([s.lv,s.atk,s.def,s.hp,s.maxhp,s.graySlots.length,s.relics.length,s.weaponMastery['刀'].xp],[1,19,7,220,220,0,0,0])
  assert.deepEqual([s.equipment.armor,s.equipment.weapon].map(uid=>{const g=s.items.find(g=>g.uid===uid);return [g.templateId,g.upgrade]}),[['corridor_armor',0],['solo_katana_01',0]])
  assert.deepEqual([b.arm,b.swaps,b.turn,b.bladeGauge,b.bladeRank,b.heat,b.heatUsed,b.heatCap,b.hand.length],['katana',0,1,0,0,0,0,100,5])
  if(kind==='fox')assert.deepEqual(Array.from(b.enemies,e=>[e.monsterId,e.maxhp,e.level]),[['lord_0',2646,7]])
  else assert(b.enemies.every(e=>e.rewardKind==='normal'&&!e.reflectionOf))
  return {j,s,b}
}
// Independent of the pure-Katana benchmark. These are legal deck-editor orders
// on four new seed-1 journeys; production draw, refill, damage and expiry only.
const carryIds=Object.fromEntries(['copy','keep','reflect','shatter','thousand','dodge'].map(k=>[k,entry('mirror_'+k)]))
Object.assign(carryIds,{basic:entry('basic'),combo:entry('combo'),spark:entry('lotus_spark'),swap:'link_weapon_greatsword'})
const shatterDeck='copy basic shatter combo keep keep copy reflect spark shatter shatter basic basic swap combo keep reflect reflect copy combo'
const shatterSetup='reflect basic keep:copy combo:basic combo:keep basic reflect keep:shatter swap'
const carried=[
  {name:'shatter',deck:shatterDeck,route:shatterSetup+' great great',last:'copy:shatter',hits:0},
  {name:'live-shatter',deck:shatterDeck,route:shatterSetup,last:'copy:shatter',hits:1},
  {name:'thousand',deck:'copy reflect reflect keep swap combo reflect thousand thousand shatter thousand spark keep shatter copy combo combo keep shatter copy',
    route:'reflect copy:keep:thousand spark burn swap',last:'thousand',hits:10},
  {name:'carry',deck:'reflect dodge keep copy reflect thousand thousand reflect thousand swap combo combo copy combo copy keep keep dodge dodge spark',
    route:'reflect dodge reflect copy:combo copy:reflect keep:thousand swap great',last:'thousand',hits:19}
]
function checkCarried({name,deck:cards,route,last,hits:rounds}){
  const list=cards.split(' ').map(id=>carryIds[id]),{j,s,b}=start('fox',1,list,true)
  const idInHand=(key,except=[],when=()=>true)=>b.hand.find(id=>!except.includes(id)&&G.katana.origin(s,id)===carryIds[key]&&when(id))
  const roster=()=>Array.from(b.clones||[],c=>[c.id,c.hp,c.left])
  function action(text){
    const [key,...targets]=text.split(':')
    const uid=key==='great'?b.hand.find((id,i)=>{const c=G.definition(s,id);return c.family==='greatsword'&&c.move?.power&&!G.cardReason(s,i)}):
      key==='burn'?idInHand('shatter',[],id=>!b.kept?.[id]):idInHand(key)
    const choice=[]
    for(const key of targets)choice.push(idInHand(key,[uid,...choice]))
    assert(uid&&choice.every(Boolean),'natural deal lacks '+text)
    return {uid,choice,args:{type:'play',index:b.hand.indexOf(uid),choice:choice.length?choice:undefined}}
  }
  let expired=false,burned=false
  for(const text of route.split(' ')){
    assert.equal(b.turn,1)
    const {args}=action(text),from=b.events.length
    const before=roster(),heat=b.heat,bonus=b.bladeCap,evades=b.phantomEvades||0
    ok(j.dispatch(args))
    const events=b.events.slice(from)
    if(text==='swap'){
      assert.deepEqual([b.heat,b.bladeRank,b.bladeGauge,b.bladeCap,b.phantomEvades||0],[heat,0,0,bonus,evades])
      assert.deepEqual(roster(),before.map(([id,hp,left])=>[id,hp,left-1]),'real swap neither removes nor refreshes a paid technique mirror')
      if(name==='carry')assert.equal(evades,1,'the real retained 残影 still has its earned dodge')
    }else if(text==='great'){
      assert(!events.some(e=>e.type==='mirror-sync'||e.type==='mirror-repeat'||e.type==='damage'&&e.shadow))
      expired||=events.some(e=>e.type==='mirror-lost'&&e.reason==='expired')
    }else if(text==='burn'){
      assert.equal(before.length,1)
      burned=events.some(e=>e.type==='mirror-lost'&&e.reason==='detonate')
      assert.equal(roster().length,0)
    }
  }
  if(name==='shatter')assert(expired,'the original mirror aged out on real Greatsword plays')
  if(name==='thousand')assert(burned,'native Shatter consumed the original technique mirror before swapping')
  const count=['carry','live-shatter'].includes(name)?1:0
  const {uid,choice,args}=action(last),d=G.definition(s,uid)
  assert.deepEqual([s.lv,b.turn,b.arm,b.swaps,roster().length,b.bladeRank,b.bladeGauge,b.carried[uid]],[1,1,'greatsword',1,count,0,0,'katana'])
  for(const other of choice)assert.equal(b.carried[other],'katana')
  const before=JSON.stringify(b),mirror=roster()[0]?.[0]
  const p=G.combos.plan(s,d,args.index,args.choice)
  assert.equal(JSON.stringify(b),before,'card preview must not mutate battle or draw')
  assert(!p.invalid&&!p.fizzle&&p.clones===count)
  assert.equal(p.hits,rounds)
  if(name==='shatter')assert.match(p.note,/不造成伤害/)
  if(name==='live-shatter')assert.match(p.note,/引爆1具/)
  if(name==='thousand'){
    assert.match(p.note,/仅本体.*每名敌人10击/)
    assert.deepEqual([b.heat,p.heat,p.sync],[58,200,0])
  }
  if(name==='carry'){
    assert.match(p.note,/本体＋1具分身.*每名敌人38击/)
    assert.deepEqual([b.heat,p.heat,p.sync],[18,300,1])
  }
  const strikes=[b.comboHits,b.strikes,b.localStrikes,b.lastBase],used=b.cardsPlayed,from=b.events.length
  const fox=b.enemies.find(e=>e.monsterId==='lord_0'&&!e.reflectionOf).instanceId
  ok(j.dispatch(args))
  const events=b.events.slice(from),hits=events.filter(e=>e.type==='damage'&&e.skillId===uid)
  const foxHits=hits.filter(e=>e.target===fox),shadows=foxHits.filter(e=>e.shadow)
  assert.equal(b.cardsPlayed,used+1,'a legal retained card is used once')
  assert(!events.some(e=>e.type==='mirror-born'))
  assert.deepEqual([b.bladeRank,b.bladeGauge],[0,0])
  assert.equal(foxHits.length-shadows.length,rounds)
  if(name==='shatter'){
    assert.equal(hits.length,0)
    assert(!events.some(e=>e.type==='technique-finish'))
    assert.deepEqual([b.comboHits,b.strikes,b.localStrikes,b.lastBase],strikes)
    assert.equal(b.heat,p.heat,'a copy still pays for its own heating')
  }else if(name==='live-shatter'){
    assert(events.some(e=>e.type==='mirror-lost'&&e.reason==='detonate'&&e.clone===mirror))
    assert.equal(roster().length,0)
  }else assert.equal(b.heat,p.heat)
  if(name==='carry'){
    assert.equal(b.phantomEvades,1)
    assert.equal(roster().length,1)
    assert.equal(shadows.length,rounds)
    assert(shadows.every(e=>e.shadow===mirror))
  }else assert(!hits.some(e=>e.shadow))
  assert(b.piles.katana.discard.includes(uid))
  for(const other of choice)assert(b.piles.katana.discard.includes(other))
  if(name==='carry'){
    const beforeEvade=b.events.length
    ok(j.dispatch({type:'endTurn'}))
    assert.equal(b.phantomEvades,0,'the actual boss consumes the earned dodge after switching')
    const reaction=b.events.slice(beforeEvade)
    assert(reaction.some(e=>e.type==='evade'&&e.source===fox))
    assert(reaction.some(e=>e.type==='mirror-born'&&e.clone!==mirror),'the earned dodge still creates a real technique mirror')
  }
  console.log('Held '+name+' (seed 1): '+rounds+' planned and '+(foxHits.length-shadows.length)+' actual main hits, '+shadows.length+' actual genuine technique mirror hits on the fox.')
}
const carryOnly=process.argv.find(x=>x.startsWith('--carry='))?.slice('--carry='.length)
if(carryOnly)assert(carried.some(d=>d.name===carryOnly),'unknown carried-Mirror case')
for(const c of carried)if(!carryOnly||carryOnly===c.name)checkCarried(c)

function pilot(s){
  const b=s.battle,c=b.clones?.length||0,hot=b.heat>=b.heatCap,full=b.bladeGauge===100
  let best,score=-1
  const consider=(d,index,other)=>{
    const opt=other?[other]:undefined
    const p=G.combos.plan(s,d,index,opt)
    if(p.invalid||p.fizzle)return
    const m=(p.as||d).move
    if(m.copy)return
    const book=m.book,phys=d.move?.school==='mirror',building=b.bladeRank===0
    const fullOpen=phys&&p.blade?.open
    const targetCount=b.enemies.filter(e=>e.hp>0&&!e.reflectionOf).length
    const heldCrown=b.hand.some(id=>G.definition(s,id).move?.book==='crown')
    const heavy=other&&m.thousand?115+(c?10:0):m.thousand?(b.heat<50?118:77)+5*Math.min(6,p.hits):0
    const red=book==='blaze'?(!other&&heldCrown?165:targetCount>1?130:101):book==='rain'?targetCount>1?86:55:book==='spark'?59:book==='graft'?54:book==='link'?39:35
    let rate=fullOpen?300+(m.shatter?c*8:0):book?red:m.split&&c<3?96+(c===2?8:0):m.shatter?c>=3?190:c===2?139:38:heavy|| (m.reflect?!c?113:70:45)
    if(building&&phys&&!fullOpen){if(m.thousand)rate+=85;else if(m.reflect&&!c)rate+=32;if(m.shatter||m.split)rate+=12}
    if(!building&&book==='blaze')rate+=22
    if(rate>score){best={index,choice:opt};score=rate}
  }
  for(const [i,uid] of b.hand.entries()){
    const d=G.definition(s,uid);if(G.cardReason(s,i))continue
    if(d.move.copy)for(const other of b.hand)if(other!==uid&&!G.definition(s,other).move?.copy)consider(d,i,other)
    if(!d.move.copy)consider(d,i)
  }
  return best
}
function run(kind,seed){
  const {j,s,b}=start(kind,seed),limit=kind==='fox'?2:1
  const units=Array.from(b.enemies,e=>[e.monsterId,e.maxhp]),trace=[]
  if(kind==='pair'&&units.length!==2)return {solo:true}
  for(let i=0;i<64&&s.battle===b&&b.turn<=limit;i++){
    const live=b.enemies.filter(e=>e.hp>0&&!e.reflectionOf).sort((a,c)=>(!!c.violet)-(!!a.violet)||a.hp-c.hp)
    const target=live[0]
    if(!target)break
    G.selectEnemy(s,b.enemies.indexOf(target))
    const a=pilot(s)
    if(!a){
      if(b.turn===limit)break
      trace.push('|');ok(j.dispatch({type:'endTurn'}));continue
    }
    const d=G.definition(s,b.hand[a.index]);assert(deck.includes(d.origin))
    trace.push(d.name+(a.choice?':'+G.definition(s,a.choice[0]).name:''))
    ok(j.dispatch({type:'play',...a}));assert.equal(b.swaps,0)
  }
  const won=s.lastBattle?.outcome==='win'&&b.turn<=limit
  return {won:!!won,turn:b.turn,units,images:b.events.filter(e=>e.type==='damage'&&e.shadow?.startsWith('blade_image_')).length,opens:b.events.filter(e=>e.type==='blade-open').length,level:b.bladeRank,trace,left:b.enemies.filter(e=>!e.reflectionOf).map(e=>[e.hp,e.violet])}
}
// Holdout seeds are a fixed arithmetic sequence, independent of the pilot.
const groups={reference:[913721,1400009,1609467,1,2,3,4,5,6,7,8,9,10],holdout:Array.from({length:32},(_,i)=>2000003+104729*i)}
for(const [group,seeds] of Object.entries(carryOnly?{}:groups)){
  const results=seeds.map(seed=>({seed,pair:run('pair',seed),fox:run('fox',seed)}))
  const paired=results.filter(r=>!r.pair.solo)
  const both=paired.filter(r=>r.pair.won&&r.fox.won&&r.pair.images&&r.fox.images)
  const summary={seeds:seeds.length,pairs:paired.length,pairT1:paired.filter(r=>r.pair.won).length,foxT2:results.filter(r=>r.fox.won).length,both:both.length}
  console.log(group,JSON.stringify(summary))
  if(both.length)console.log('witness',JSON.stringify(both[0]))
  assert(both.length,'one natural deal in each group must beat a real pair T1 and the fox by T2 with synchronized mirrors')
  if(group==='holdout')assert(both.some(r=>r.seed===2418919),'the level-one pure-Katana witness must remain reproducible')
}
