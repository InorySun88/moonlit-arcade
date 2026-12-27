import {openLegacyWeaponFox} from './weapon-benchmark-fox.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,catalog,createJourney}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
const world=JSON.parse(read('rules/world-map.json')),entry=buildMap(JSON.parse(read('area.json')))
const config={arts_oath_9:3,arts_zenith_9:3,arts_oath_7:3,arts_oath_8:3,arts_oath_5:3,weapon_greatsword:3,arts_zenith_5:2}
const deck=Object.entries(config).flatMap(([id,n])=>Array(n).fill(id))
assert.equal(deck.length,20)
assert(deck.every(id=>catalog.cards[id].family==='greatsword'&&catalog.cards[id].move&&!catalog.cards[id].link&&!catalog.cards[id].mantle))
const ok=r=>assert(r.ok,r.reason)
function open(kind,seed){
  const j=createJourney(world,entry,null,seed,'all-cards'),s=j.state
  j.begin()
  ok(j.dispatch({type:'armWeapon',family:'greatsword'}))
  assert.equal(G.arsenal.legal(s,deck,'greatsword'),'')
  ok(j.dispatch({type:'weaponDeck',family:'greatsword',cards:deck}))
  const weapon=s.items.find(g=>g.uid===s.equipment.weapon),armor=s.items.find(g=>g.uid===s.equipment.armor)
  assert.deepEqual([weapon.uid,weapon.quality,weapon.upgrade,armor.templateId,armor.upgrade],['armory_greatsword','common',0,'corridor_armor',0])
  assert.deepEqual([s.lv,s.atk,s.def,s.hp,s.maxhp,s.relics.length,s.graySlots.length,s.weaponMastery['大剑']?.xp||0],[1,19,7,220,220,0,0,0])
  if(kind==='fox'){
    openLegacyWeaponFox(G,j)
  }else if(kind==='roaming'){
    // Actual gate, field cells, movement distance, risk and unfiltered roster
    // roll. The equip operation above is the only change to the new profile.
    const point=t=>({x:t.x,y:t.h,z:t.z})
    ok(j.enter(point(j.map.curtain.gate.trigger),0));ok(j.interact())
    ok(j.travel(1,point(j.area(1).ports[0].cell),0))
    const tile=j.map.zones.get(7).cells.at(-1),p=point(tile)
    ok(j.enter(p,0));assert.equal(j.risk,'low')
    for(let step=0;step<2500&&!s.battle;step++){
      const x=p.x,z=p.z,dx=p.x>=tile.x+.8?-.125:p.x<=tile.x-.8?.125:((step>>4)%2?-.125:.125)
      j.map.walk(p,dx,0);j.enter(p,0);j.walkRisk(p,0,Math.hypot(p.x-x,p.z-z))
    }
    assert(s.battle?.encounterContext.roaming&&!s.battle.fieldInitiative)
  }else{
    // Same public field encounter derivation used by walkRisk: one specific
    // eligible area-02 post (not hand-supplied monster IDs, stats or a wave).
    const r=j.room(7,1),z=j.area(1).zones.get(7)
    assert(r.type==='战斗'&&r.defaultEvents!==false&&!j.patrol(1,z))
    const prior=[...j.area(1).zones.values()].filter(v=>v.id<r.id&&['战斗','精英'].includes(v.type)).length
    const ctx={zone:1,node:r.id,type:r.type,depth:r.depth,fieldCell:G.exploration.endCell(G.exploration.layout(r)),encounterIndex:r.encounterIndex??prior}
    const {monsters}=G.court.encounter(s,{...ctx,waves:[]})
    ok(G.startBattle(s,{...ctx,roaming:true,waves:[],monsters}))
  }
  const b=s.battle
  if(kind==='roaming')assert(b.enemies.length>=1&&b.enemies.length<=2&&b.enemies.every((e,i)=>/^mob_1_\d$/.test(e.monsterId)&&e.level===1&&e.rewardKind==='normal'&&!!e.escort===(i>0)))
  else assert.deepEqual(Array.from(b.enemies,e=>[e.monsterId,e.level,e.maxhp,e.rewardKind||e.kind,!!e.escort]),
    kind==='pair'?[['mob_1_1',1,1005,'normal',false],['mob_1_9',1,1090,'normal',true]]:[['lord_0',7,2646,'boss',false]])
  assert.deepEqual([b.arm,b.swaps,b.turn,b.heat,b.heatUsed,b.heatCap,b.energy,b.hand.length],['greatsword',0,1,0,0,100,0,5])
  assert(!b.sparring&&!b.freePractice&&!b.morph&&!b.summon)
  return {j,s,b}
}
function run(kind,seed){
  const {j,s,b}=open(kind,seed),deadline=kind==='fox'?2:1,actions=[]
  let releases=0;const used=new Set()
  // One forward-only policy, same for both fights. It sees only the live
  // hand/target and counters. Never undo, select a seed, force a draw or switch.
  for(let n=0;n<60&&s.battle===b&&b.turn<=deadline;n++){
    if(b.enemies.length>1){const live=b.enemies.flatMap((e,i)=>e.hp>0?[{e,i}]:[]).sort((a,z)=>z.e.hp+(z.e.violet||0)-a.e.hp-(a.e.violet||0));if(live.length)G.selectEnemy(s,live[0].i)}
    const choices=b.hand.flatMap((uid,i)=>{
      if(G.cardReason(s,i))return []
      const d=G.definition(s,uid),m=d.move,k=m.sword,foe=b.enemies[b.enemyIndex],p=G.combos.plan(s,d,i)
      assert(deck.includes(d.origin)&&!d.link&&!d.mantle)
      const graveOath=b.discard.filter(x=>G.definition(s,x).move?.school==='oath').length
      const remaining=b.enemies.filter(e=>e.hp>0).length
      const heldOath=b.hand.filter(x=>G.definition(s,x).move?.school==='oath').length-1
      // Play for one real finisher at a time; a naturally selectable large surviving foe is targeted first.
      let score=k==='dawn'?(b.heat<b.heatCap&&foe.airborne?350:52):
        k==='king'?50+Math.min(700,(1+heldOath)*(1+.5*(heldOath+graveOath))*5):
        k==='stair'?110+(remaining>1?50:0):k==='crest'?80:k==='sentry'?70:k==='star'?100:50
      if(!foe.airborne&&m.lift)score+=35
      if(used.has(uid)&&k==='crest')score=2
      return [{i,k,d,score}]
    }).sort((a,b)=>b.score-a.score)
    const o=choices[0]
    if(!o?.score){
      if(b.turn===deadline)break
      actions.push('交回合');ok(j.dispatch({type:'endTurn'}));continue
    }
    assert.equal(b.swaps,0);assert.equal(b.arm,'greatsword')
    if(o.k==='king'||o.k==='dawn')releases++
    used.add(o.d.id);actions.push(b.turn+':'+o.d.name);ok(j.dispatch({type:'play',index:o.i}))
  }
  return {won:!s.battle&&s.lastBattle?.outcome==='win'&&s.lastBattle.turns<=deadline&&b.enemies.every(e=>e.hp<=0)&&(releases>0||kind==='roaming'&&b.enemies.length===1),actions,size:b.enemies.length}
}

const challenge=createJourney(world,entry,null,7,'challenge');challenge.begin()
assert(!challenge.dispatch({type:'armWeapon',family:'greatsword'}).ok)
const sets=[['development',24,1],['holdout',40,973400003]]
for(const [name,n,start] of sets){
  let pairs=0,foxes=0,both=0
  for(let i=0;i<n;i++){
    const seed=start+104729*i,p=run('pair',seed),f=run('fox',seed)
    if(!i)console.log(name,'seed',seed,'pair:',p.actions.join(' → '),'fox:',f.actions.join(' → '))
    pairs+=+p.won;foxes+=+f.won;both+=+(p.won&&f.won)
  }
  console.log(name,JSON.stringify({n,pairTurn1:pairs,foxByTurn2:foxes,both}))
  assert(both>=Math.ceil(.8*n),'the same deck must regularly achieve both, not only on a selected deal')
}

// Do not discard solo draws to manufacture a pair: count all encounters and
// report the independently rolled, real pairs as a subset.
const roster={n:40,solos:0,soloTurn1:0,pairs:0,pairTurn1:0}
for(let i=0;i<roster.n;i++){
  const f=run('roaming',73493+65537*i),pair=f.size===2
  roster[pair?'pairs':'solos']++;roster[pair?'pairTurn1':'soloTurn1']+=+f.won
}
console.log('actual walk-risk sample',JSON.stringify(roster))
assert(roster.pairs>0&&roster.pairTurn1>=Math.ceil(.8*roster.pairs))
