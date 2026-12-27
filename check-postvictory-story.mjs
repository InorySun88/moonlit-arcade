// The full rollback reducer is the oracle. Count snapshots of *this state*,
// not all JSON activity; normal rewards/UI may make smaller independent copies.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
if(!globalThis.SoulGame)loadTestRules(read)
const {G,W,createJourney}=await import('./dist/rpg.js')
const raw=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const game=(mode='challenge',storage={getItem:()=>null,setItem(){}})=>createJourney(raw,buildMap(layout),storage,137,mode)
game() // Install the same district extensions as the shipped game, including 158.
const base=G.newGame(137)
function at(s,z,n,pos){
 s.zone=z;s.node=n
 const p=G.exploration.record(s,W.room(z,n));p.position=pos
}
at(base,1,45,5);W.data(base);base.lastBattle={outcome:'win',pendingConfirmation:false}
assert(!W.room(1,45).events.some(e=>e.cell===5))
assert(W.room(1,158).events.some(e=>e.cell===5&&e.type==='encounter'))
const copy=v=>JSON.parse(JSON.stringify(v))
let fixtures=0
function compare(name,edit,fast=false){
 const legacy=copy(base);edit(legacy)
 const optimized=copy(legacy),before=JSON.stringify(legacy),expected=W.resumeStories(legacy)
 let copies=0
 Object.defineProperty(optimized,'toJSON',{configurable:true,value(){copies++;return {...this}}})
 const result=W.resumeAfterVictory(optimized)
 delete optimized.toJSON
 assert.equal(copies===0,fast,name+' snapshot')
 assert.deepEqual(copy(result),copy(expected),name+' return')
 assert.equal(JSON.stringify(optimized),JSON.stringify(legacy),name+' complete state')
 fixtures++;return {s:optimized,result,before}
}
const empty=compare('clear cell, ordinary already-awarded loot',s=>{
 s.cardRewards.push({receiptId:'already-granted',type:'equipment'})
},true)
assert.equal(JSON.stringify(empty.s),empty.before)
compare('completed tutorial and a historical choice',s=>{
 s.worldState.equipmentTutorial={status:'done'};s.worldState.choiceReceipts={old:{id:'yes'}}
},true)
compare('reloaded shaped room omits derived geometry',s=>{
 const p=s.roomExploration.rooms['1:45'];delete p.cellOrder;delete p.cells
},true)
compare('158 has an authored encounter in the compiled room',s=>at(s,1,158,5))
compare('old completed authored event is not a skip',s=>{at(s,0,1,1);s.worldState.completedDialogs={encounter_early_flow_guard:true}})
function continuation(s,effects){
 s.worldState.victoryPending={encounterId:'probe',zone:11,node:3,
  dialogue:{id:'probe-scene',type:'dialogue',once:true,cell:1,lines:[{text:'test',effects}]},
  flow:{events:[],equipmentData:{}}}
}
const cross=compare('global victory in a different area',s=>continuation(s,[{type:'set_flag',flag:'other_area'}]))
assert(cross.s.worldState.flags.other_area);assert(cross.s.worldState.receipts['probe-scene'])
assert.equal(W.presentation(cross.s).zone,11);assert(!cross.s.worldState.victoryPending)
const rolled=compare('effect 2 fails after effect 1 mutates the save',s=>continuation(s,[
 {type:'set_flag',flag:'must_rollback'},{type:'unsupported_test_effect'}
]))
assert.equal(rolled.result.ok,false);assert(!rolled.s.worldState.flags.must_rollback)
assert.equal(JSON.stringify(rolled.s),rolled.before)
for(const [name,edit] of [
 ['remote pending flow',s=>{s.worldState.flowPending={zone:11,node:3,cell:27,nextEvent:{id:'later'},flow:{events:[]}}}],
 ['active equipment tutorial',s=>{s.worldState.equipmentTutorial={status:'active',step:'equip'}}],
 ['unknown equipment tutorial',s=>{s.worldState.equipmentTutorial={status:'?'}}],
 ['pending choice',s=>{s.worldState.presentations=[{receiptId:1,choices:[{id:'choice'}]}]}],
 ['blocked reward capacity',s=>{s.worldState.presentations=[{receiptId:1,capacityBlocked:'gear'}]}],
 ['unclaimed story reward',s=>{s.cardRewards=[{receiptId:2}];s.worldState.presentations=[{receiptId:1,rewardReceipts:[2]}]}],
 ['active fight',s=>{s.battle={}}],
 ['defeat',s=>{s.lastBattle.outcome='loss'}],
 ['game over',s=>{s.gameOver=true}],
 ['confirmation pending',s=>{s.lastBattle.pendingConfirmation=true}],
 ['missing world',s=>{delete s.worldState}],
 ['previous world cycle',s=>{s.worldState.cycle++}],
 ['previous exploration cycle',s=>{s.roomExploration.cycle++}],
 ['malformed queue',s=>{s.worldState.presentations={0:{receiptId:1}}}],
 ['malformed receipt index',s=>{s.worldState.receipts=[]}],
 ['missing room',s=>{s.node=123456}],
 ['invalid shaped cell',s=>{s.roomExploration.rooms['1:45'].position=1000}]
])compare(name,edit)

// Exercise the actual last-hit caller, both modes, a real mastery/card/gear
// receipt, persistence and Continue. Only the test enemy HP is reduced.
for(const mode of ['challenge','all-cards']){
 const run=reference=>{
  const files=new Map(),store={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}
  const j=game(mode,store);j.begin({newGame:true})
  const s=j.state;G.exploration.record(s,W.room(s.zone,s.node))
  const id=s.items.find(g=>g.uid===s.equipment.weapon).templateId
  s.equipmentMastery={[id]:{version:2,stage:1,xp:20,claimed:false}}
  assert(G.startBattle(s,{zone:s.zone,node:s.node,encounterIndex:0,type:'战斗',monsters:['court_bull']}).ok)
  const actual=W.resumeAfterVictory;let calls=0,dropCount=0
  W.resumeAfterVictory=s=>{calls++;dropCount=s.cardRewards.length;return (reference?W.resumeStories:actual)(s)}
  try{
   for(let i=0;i<60&&s.battle;i++){
    for(const e of s.battle.enemies){if(e.hp>1)e.hp=1;e.violet=0}
    s.hp=s.maxhp
    if(!j.dispatch({type:'auto'}).ok)assert(j.dispatch({type:'endTurn'}).ok)
   }
  }finally{W.resumeAfterVictory=actual}
  assert.equal(calls,1);assert(dropCount>0);assert.equal(j.receipt?.outcome,'win')
  const receipt=copy(j.receipt),winSave=[...files.values()]
  j.leave();const afterSave=[...files.values()]
  const reload=game(mode,store);assert(reload.saved&&!reload.incompatible);reload.begin()
  assert.equal(reload.state.rng,s.rng);assert.deepEqual(copy(reload.state.souls),copy(s.souls))
  return {receipt,winSave,afterSave}
 }
 assert.deepEqual(run(false),run(true),mode+' full receipt and both persisted saves')
}
console.log('Post-victory story: clear cells skip the snapshot; '+fixtures+' state comparisons, cross-area effects, rollback, rewards and both save slots pass.')
