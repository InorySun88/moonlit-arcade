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
const deck=Object.entries({'双曙':3,'映轮':3,'蓄阳':3,'日海':3,'曜石':2,'反刃':2,'祭晨':2,'金篱':1,'月门':1})
  .flatMap(([name,copies])=>Array(copies).fill($[name]))
assert.equal(deck.length,20)
assert(deck.every(id=>catalog.cards[id]?.family==='daggers'&&!catalog.cards[id].link&&!catalog.cards[id].mantle))
function ok(r){assert(r.ok,r.reason)}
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
    const z=j.map.zones.get(43)
    ok(j.enter(z.bossTile||z.cells[0],0));ok(j.interact())
  }else{
    // Normal walking encounter in area 02. Let the game pick the actual units,
    // escort and encounter stats, rather than constructing a pair of dummies.
    const r=j.room(7,1),z=j.area(1).zones.get(7)
    assert.equal(r.type,'战斗');assert.notEqual(r.defaultEvents,false);assert(!j.patrol(1,z))
    const prior=[...j.area(1).zones.values()].filter(v=>v.id<r.id&&['战斗','精英'].includes(v.type)).length
    const ctx={zone:1,node:r.id,type:r.type,fieldCell:G.exploration.endCell(G.exploration.layout(r)),
      encounterIndex:r.encounterIndex??prior}
    ok(G.startBattle(s,ctx))
  }
  const b=s.battle
  assert.deepEqual(Array.from(b.enemies,e=>[e.monsterId,e.maxhp]),kind==='fox'?[['lord_0',2646]]:[['mob_1_1',1005],['mob_1_9',1090]])
  assert.deepEqual([b.arm,b.swaps,b.heat,b.heatUsed,b.heatCap,b.sun,b.moon,b.energy],['daggers',0,0,0,100,0,0,0])
  return {j,s,b}
}
// Pilot only uses its visible hand, sun state, shield and heat. No access to
// future draws/crit rolls and no search over seeds or undo of failed actions.
function priority(name,b){
  const bright=G.combos.sunlit(b),bank=b.sunAttack?.until>=b.turn&&b.sunAttack.percent===100
  if(name==='反刃')return b.heat>=250?16:0
  if(!bank&&name==='蓄阳'&&b.sun===100)return 15
  if(name==='日海'&&bank&&bright)return 14
  if(name==='金篱'&&b.block>0&&b.sun<100)return 13
  if(name==='映轮'&&!b.shadowDouble&&(b.sun<75||!bank))return 12
  if(!bright&&name==='曜石'&&b.sun)return 11
  if(!bright&&name==='双曙'&&(!b.sun||b.heat<50))return 10
  if(!bright&&name==='祭晨'&&b.sun>0)return 9
  if(!bright&&name==='双曙')return 8
  if(name==='月门'&&b.heat<65)return 7
  if(!bank&&bright&&name==='祭晨')return 6
  if(!bank&&bright&&b.heat<65&&name==='双曙')return 5
  if(!bank&&bright&&b.heat<45&&name==='曜石')return 4
  if(name==='日海'&&bright)return 3
  if(name==='映轮'&&!b.shadowDouble)return 2
  if(name==='祭晨')return 1
  return 0
}
function run(kind,seed){
  const {j,s,b}=open(kind,seed),deadline=kind==='pair'?1:2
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
    let choice
    if(best.name==='祭晨'){
      const pitch=b.hand.find((uid,ix)=>ix!==best.index&&['月门','双曙'].includes(G.definition(s,uid).name))
      if(pitch)choice=[pitch]
    }
    actions.push(b.turn+':'+best.name)
    ok(j.dispatch({type:'play',index:best.index,choice}))
  }
  const won=s.lastBattle?.outcome==='win'&&s.lastBattle.turns<=deadline&&b.enemies.every(e=>e.hp<=0)
  return {won:Boolean(won),turn:b.turn,actions}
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
  assert(samples.find(r=>r.seed===1400009&&r.pair.won&&r.fox.won),'reproducible natural deal for both fights')
  assert(samples.slice(reference.length).some(r=>r.pair.won&&r.fox.won),'one deck must meet both deadlines outside reference seeds')
}
