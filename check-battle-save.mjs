import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
// Browser-independent integration test for the same rule scripts and journey entry as the game.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const input=f=>fs.readFileSync('dist/'+f,'utf8')
if(!globalThis.SoulGame)loadTestRules(input)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js')
const world=JSON.parse(input('rules/world-map.json'))

// A battle is live only: serialization hooks and mutated/aliased large books
// must never run. Retain native failure notices at the exploration boundary.
globalThis.SoulGame=G
let fights=0
for(const mode of ['all-cards','challenge'])for(const family of mode==='challenge'?['katana']:Object.keys(G.arsenal.mixed)){
  const key=saveSlot(mode),notices=[]
  let text=null,count=0,failWrite=false
  const memory={getItem:k=>k===key?text:null,setItem(k,v){assert.equal(k,key);if(failWrite)throw new DOMException('quota','QuotaExceededError');text=v;count++}}
  const newJourney=()=>createJourney(world,buildMap(JSON.parse(input('area.json'))),memory,77,mode,n=>notices.push(n))
  const j=newJourney();j.begin({newGame:true})
  if(mode==='all-cards')assert(j.dispatch({type:'armWeapon',family}).ok)
  const good=text;failWrite=true
  assert(!j.save());assert.equal(text,good);assert.match(j.error,/空间不足.*原档已保留/)
  const alerts=notices.length;assert(!j.save());assert.equal(notices.length,alerts)
  failWrite=false;assert(j.save());assert.equal(j.error,'');assert.equal(notices.at(-1),null)
  const foes=['mob_0_0','mob_0_1'].map(id=>({id}))
  assert(G.startBattle(j.state,{zone:0,node:0,type:'战斗',roaming:true,monsters:foes,waves:[foes]}).ok)
  const b=j.state.battle,orig=text,writes=count
  const unopened=Object.keys(b.monsterData).find(id=>Object.getOwnPropertyDescriptor(b.monsterData,id).get)
  assert.equal(!!unopened,mode==='all-cards')
  for(const obj of [j.state,b,b.monsterData,b.cardData]){
    Object.defineProperty(obj,'toJSON',{value(){throw Error('must not encode a midbattle save')},configurable:true})
    assert(j.save());assert.equal(text,orig);assert.equal(count,writes);delete obj.toJSON
  }
  const alias=b.monsterData.mob_0_0
  alias.probe={self:alias};j.state.saveProbe={monsterData:':eclipse:unopened-monster-definitions:',cardData:'@'}
  failWrite=true;assert(j.save());assert.equal(text,orig);assert.equal(count,writes);assert.equal(j.error,'');failWrite=false
  delete alias.probe;delete j.state.saveProbe
  if(mode==='all-cards'&&family==='katana'){
    // A regular combat card still consults this battle's live drop table.
    const id='battle_reward_fixture',row=b.monsterData.mob_0_0.demoStats||b.monsterData.mob_0_0
    const saved=Object.getOwnPropertyDescriptor(row,'rareCard')
    b.cardData[id]={id,name:id,kind:'combat'}
    assert.equal(G.canAcquireCardDrop(j.state,id),true)
    row.rareCard=id
    assert.equal(G.canAcquireCardDrop(j.state,id),false)
    if(saved)Object.defineProperty(row,'rareCard',saved);else delete row.rareCard
    delete b.cardData[id]
  }
  const legacy=legacyBattleFixture(orig,j.state);text=legacy
  const next=newJourney();assert(next.saved&&next.legacyBattle);next.begin()
  const resumed=next.state.battle
  assert.equal(resumed.arm,family)
  assert.equal(Object.keys(resumed.monsterData).some(id=>!!Object.getOwnPropertyDescriptor(resumed.monsterData,id).get),mode==='all-cards')
  assert.equal(text,legacy);assert.equal(count,writes)
  assert(next.dispatch({type:'auto'}).ok);if(next.state.battle){assert.equal(text,legacy);assert.equal(count,writes)}
  fights++
}
// Finish a real Avenue guard battle through the journey dispatcher. The two
// seeded auto turns retain the same live battle book; never stringify it here.
{
  const memory=new Map(),j=createJourney(world,buildMap(JSON.parse(input('area.json'))),
    {getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},123,'all-cards')
  const at=t=>({x:t.x,y:t.h,z:t.z})
  j.begin({newGame:true});j.state.chapterOneCleared=true
  assert(j.enter(at(j.map.curtain.gate.trigger),0).ok&&j.interact().ok)
  assert(j.travel(1,at(j.area(1).ports[0].cell),0).ok)
  const z=j.map.zones.get(69),tile=z.cells.find(t=>t.cell===j.room(69,1).endCell)
  j.enter(at(tile),0)
  const guard={...j.guardPose(tile),y:tile.h}
  j.fieldContact(guard,0,0);assert(j.fieldContact(guard,0,3).ok)
  const book=j.state.battle.monsterData,unopened=()=>Object.keys(book).filter(id=>Object.getOwnPropertyDescriptor(book,id).get)
  const cold=unopened();assert(cold.length>0)
  for(let n=0;n<8&&j.state.battle;n++)assert(j.dispatch({type:'auto'}).ok)
  assert.equal(j.receipt?.outcome,'win')
  const remaining=unopened()
  assert.equal(remaining.length,cold.length,'victory must not unpack enemies outside this battle')
  assert.deepEqual(remaining,cold)
}
console.log(`Save packing: ${fights} weapon fixtures keep live books out of saves and read legacy data.`)
