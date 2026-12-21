import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,catalog,createJourney}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
const world=JSON.parse(read('rules/world-map.json')),entry=buildMap(JSON.parse(read('area.json')))
const ids={ember:1,plume:2,lamp:3,nest:4,twin:5,ring:6,smoke:7,court:8,release:9}
const counts={ember:3,lamp:3,release:2,nest:2,ring:3,court:3,plume:2,twin:1,smoke:1}
const keys=Object.fromEntries(Object.entries(ids).map(([k,n])=>['arts_lastlight_'+n,k]))
const deck=Object.entries(counts).flatMap(([k,n])=>Array(n).fill('arts_lastlight_'+ids[k]))
assert.equal(deck.length,20)
assert(deck.every(id=>catalog.cards[id].move.school==='lastlight'&&!catalog.cards[id].link&&!catalog.cards[id].mantle))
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
    const z=j.map.zones.get(43)
    ok(j.enter(z.bossTile||z.cells[0],0));ok(j.interact())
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
  let releases=0
  // One forward-only policy, same for both fights. It sees only the live
  // hand/target and counters. Never undo, select a seed, force a draw or switch.
  for(let n=0;n<60&&s.battle===b&&b.turn<=deadline;n++){
    if(b.enemies.length>1)G.selectEnemy(s,b.enemies.reduce((a,e,i,list)=>e.hp+(e.violet||0)>list[a].hp+(list[a].violet||0)?i:a,0))
    const choices=b.hand.flatMap((uid,i)=>{
      if(G.cardReason(s,i))return []
      const d=G.definition(s,uid),m=d.move,k=keys[d.origin],full=b.heat===2*b.heatCap
      assert(deck.includes(d.origin)&&!d.link&&!d.mantle)
      let score
      if(k==='release')score=full?100:0
      else if(k==='nest')score=full&&b.focus<100&&b.heatUsed<=75?140:!full&&b.heatUsed<65?2:0
      else if(k==='smoke')score=full&&!b.enemies[b.enemyIndex].exposed&&b.heatUsed<=80?130:!full&&b.heatUsed<65?1:0
      else score=m.heat+(m.draw?1:0)-(b.played[d.origin]&&b.heat+m.heat<2*b.heatCap?8:0)+(m.all?1:0)
      return [{i,k,d,score}]
    }).sort((a,b)=>b.score-a.score)
    const o=choices[0]
    if(!o?.score){
      if(b.turn===deadline)break
      actions.push('交回合');ok(j.dispatch({type:'endTurn'}));continue
    }
    assert.equal(b.swaps,0);assert.equal(b.arm,'greatsword')
    if(o.k==='release'){
      const p=G.combos.plan(s,o.d,o.i)
      assert(p.channel.full&&p.targetMode==='all');releases++
    }
    actions.push(b.turn+':'+o.d.name);ok(j.dispatch({type:'play',index:o.i}))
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
