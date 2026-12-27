import {openLegacyWeaponFox} from './weapon-benchmark-fox.mjs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync('dist/'+f,'utf8'),box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {G,createJourney,catalog}=await import('./dist/rpg.js')
const {disciplines}=await import('./dist/combos.js')
const $=Object.fromEntries(['twilight','sleight','swarm'].flatMap(k=>disciplines[k].cards.map(id=>[catalog.cards[id].name,id])))
const world=JSON.parse(read('rules/world-map.json')),entry=buildMap(JSON.parse(read('area.json')))
// One deck for both fights; setup uses the new All Cards save and the same armory
// and deck validation as the player. No field/Tutorial rewards or stat mutations.
const deck=Object.entries({'双曙':3,'映轮':3,'蓄阳':2,'日海':3,'月牙':2,'曜石':1,'翼展':3,'月蚀':2,'月涌':1})
  .flatMap(([name,copies])=>Array(copies).fill($[name]))
assert.equal(deck.length,20)
assert(deck.every(id=>catalog.cards[id]?.family==='daggers'&&!catalog.cards[id].link&&!catalog.cards[id].mantle))
function ok(r){assert(r.ok,r.reason)}
// Challenge saves never receive a loan or these All Cards benchmark decks.
// Earning an actual dagger after the boss grants a playable teaching deck once.
{
  const j=createJourney(world,entry,null,812,'challenge'),s=j.state;j.begin()
  assert(!j.dispatch({type:'armWeapon',family:'daggers'}).ok);assert.equal(s.loadouts.daggers.length,0)
  s.bosses['0:43']=true;G.arsenal.chapter.win(s)
  const reward=Object.values(catalog.equipment).find(d=>d.slot==='weapon'&&d.weaponType==='双匕首')
  assert(reward);s.zone=1;G.giveGear(s,G.makeGear(s,1,'weapon','common',reward.weaponType,reward.id))
  const starter=s.loadouts.daggers.slice()
  assert.equal(starter.length,20);assert.equal(G.arsenal.legal(s,starter,'daggers'),'')
  assert(['双曙','月牙','映轮','绯翅'].every(name=>starter.includes($[name])))
  assert($['绯蝶·万灯']&&!s.souls.red[$['绯蝶·万灯']])
  const owned=JSON.stringify(s.souls.red);s.loadouts.daggers.reverse()
  G.chapterOne.equipFamily(s,'daggers')
  assert.deepEqual([...s.loadouts.daggers],[...starter].reverse());assert.equal(JSON.stringify(s.souls.red),owned)
}
function open(kind,seed){
  const j=createJourney(world,entry,null,seed,'all-cards'),s=j.state
  j.begin()
  ok(j.dispatch({type:'armWeapon',family:'daggers'}))
  assert.equal(G.arsenal.legal(s,deck,'daggers'),'')
  ok(j.dispatch({type:'weaponDeck',family:'daggers',cards:deck}))
  assert.deepEqual([s.lv,s.hp,s.maxhp,s.atk,s.def,s.graySlots.length,s.relics.length],[1,220,220,19,7,0,0])
  assert.equal(s.equipment.weapon,'armory_daggers')
  assert.equal(s.items.find(g=>g.uid===s.equipment.weapon).upgrade,0)
  assert.equal(s.items.find(g=>g.uid===s.equipment.armor).templateId,'corridor_armor')
  if(kind==='fox'){
    openLegacyWeaponFox(G,j)
  }else if(kind==='roaming'){
    const pos=t=>({x:t.x,y:t.h,z:t.z})
    ok(j.enter(pos(j.map.curtain.gate.trigger),0));ok(j.interact())
    ok(j.travel(1,pos(j.area(1).ports[0].cell),0))
    const tile=j.map.zones.get(7).cells.at(-1),p=pos(tile)
    ok(j.enter(p,0));assert.equal(j.risk,'low')
    for(let i=0;i<2500&&!s.battle;i++){
      const x=p.x,z=p.z,dx=p.x>=tile.x+.8?-.125:p.x<=tile.x-.8?.125:((i>>4)%2?-.125:.125)
      j.map.walk(p,dx,0);j.enter(p,0);j.walkRisk(p,0,Math.hypot(p.x-x,p.z-z))
    }
    assert(s.battle?.encounterContext.roaming&&!s.battle.fieldInitiative)
  }else{
    // Normal walking encounter in area 02. Let the game pick the actual units,
    // escort and encounter stats, rather than constructing a pair of dummies.
    const r=j.room(7,1),z=j.area(1).zones.get(7)
    assert.equal(r.type,'战斗');assert.notEqual(r.defaultEvents,false);assert(!j.patrol(1,z))
    const prior=[...j.area(1).zones.values()].filter(v=>v.id<r.id&&['战斗','精英'].includes(v.type)).length
    const ctx={zone:1,node:r.id,type:r.type,fieldCell:G.exploration.endCell(G.exploration.layout(r)),
      encounterIndex:r.encounterIndex??prior}
    const {monsters}=G.court.encounter(s,{...ctx,waves:[]})
    ok(G.startBattle(s,{...ctx,roaming:true,waves:[],monsters}))
  }
  const b=s.battle
  if(kind==='roaming')assert(b.enemies.length>=1&&b.enemies.length<=2&&b.enemies.every((e,i)=>/^mob_1_\d$/.test(e.monsterId)&&e.level===1&&!!e.escort===(i>0)))
  else assert.deepEqual(Array.from(b.enemies,e=>[e.monsterId,e.maxhp]),kind==='fox'?[['lord_0',2646]]:[['mob_1_1',1005],['mob_1_9',1090]])
  assert.deepEqual([b.arm,b.swaps,b.heat,b.heatUsed,b.heatCap,b.sun,b.moon,b.energy],['daggers',0,0,0,100,0,0,0])
  return {j,s,b}
}
// Pilot only uses its visible hand, sun state, shield and heat. No access to
// future draws/crit rolls and no search over seeds or undo of failed actions.
function priority(name,b){
  const bright=G.combos.sunlit(b),cold=G.combos.moonlit(b),bank=G.combos.sunAttack(b)===100
  if(name==='蓄阳')return !bank&&b.sun===100?22:0
  if(name==='日海')return bright&&bank?24:bright?14:3
  if(name==='翼展')return 23
  if(name==='映轮')return (b.sun<=75||b.moon<=75)&&!b.shadowDouble?19:!bright||!cold?10:0
  if(name==='曜石')return b.obsidian?5:17
  if(name==='双曙')return !b.sun?20:!bright&&b.heat<80?15:4
  if(name==='月牙')return !cold?16:b.heat>=75?14:3
  if(name==='月涌')return b.moon>=80?14:b.heat>=90?10:4
  if(name==='月蚀')return b.enemies[b.enemyIndex].airborne&&b.moon>=70?12:1
  return 0
}
function run(kind,seed){
  const {j,s,b}=open(kind,seed),deadline=kind==='fox'?2:1
  const actions=[]
  for(let i=0;i<80&&s.battle===b&&b.turn<=deadline;i++){
    const opts=b.hand.flatMap((uid,index)=>{
      const d=G.definition(s,uid)
      return G.cardReason(s,index)?[]:[{index,name:d.name,score:priority(d.name,b)}]
    }).sort((a,b)=>b.score-a.score)
    const best=opts[0]
    assert.equal(b.arm,'daggers');assert.equal(b.swaps,0)
    if(!best?.score){
      if(b.turn===deadline)break // do not claim a kill from a third or enemy turn
      ok(j.dispatch({type:'endTurn'}));continue
    }
    const card=G.definition(s,b.hand[best.index])
    assert(deck.includes(card.origin)&&!card.link&&!card.mantle,card.name)
    actions.push(b.turn+':'+best.name)
    ok(j.dispatch({type:'play',index:best.index}))
  }
  const won=s.lastBattle?.outcome==='win'&&s.lastBattle.turns<=deadline&&b.enemies.every(e=>e.hp<=0)
  return {won:Boolean(won),turn:b.turn,actions,size:b.enemies.length,shield:b.events.some(e=>e.type==='boss-phase'||e.type==='damage'&&e.violet>0)}
}
const reference=[913721,1400009,1609467,1,2,3,4,5,6,7,8]
const holdout=Array.from({length:32},(_,i)=>2000003+104729*i)
const samples=[...reference,...holdout].map(seed=>({seed,pair:run('pair',seed),fox:run('fox',seed)}))
for(const [name,group] of [['reference',samples.slice(0,reference.length)],['holdout',samples.slice(reference.length)]]){
  const wins=(...keys)=>group.filter(r=>keys.every(k=>r[k].won))
  console.log(name,JSON.stringify({n:group.length,pairT1:wins('pair').length,foxT2:wins('fox').length,both:wins('pair','fox').length}))
}
const witness=samples.find(r=>r.pair.won&&r.fox.won)
if(witness)console.log('Same-deck witness',witness.seed,'pair',JSON.stringify(witness.pair.actions),'fox',JSON.stringify(witness.fox.actions))
if(!process.argv.includes('--report')){
  assert(samples.find(r=>r.seed===1&&r.pair.won&&r.fox.won&&r.fox.shield&&r.pair.actions.some(k=>k.includes('翼展'))&&r.fox.actions.some(k=>k.includes('翼展'))),'reproducible natural deal for both fights')
  assert(samples.slice(reference.length).some(r=>r.pair.won&&r.fox.won),'one deck must meet both deadlines outside reference seeds')
}

// Count every naturally rolled encounter, not just deals that contain two monsters.
const roam=Array.from({length:40},(_,i)=>run('roaming',73493+65537*i)),pairs=roam.filter(x=>x.size===2)
console.log('Walk risk',JSON.stringify({n:roam.length,solo:roam.length-pairs.length,pairs:pairs.length,pairsT1:pairs.filter(x=>x.won).length}))
assert(pairs.length&&pairs.some(x=>x.won),'actual rolled pair in one turn')
