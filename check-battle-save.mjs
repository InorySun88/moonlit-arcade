// Browser-independent integration test for the same rule scripts and journey entry as the game.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const input=f=>fs.readFileSync('dist/'+f,'utf8')
if(!globalThis.SoulGame)loadTestRules(input)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js')
const world=JSON.parse(input('rules/world-map.json'))

// Exercise v7 save compatibility for both ordinary definitions and cold monster snapshots.
// Play every All Cards weapon and the Challenge starter: each save must hold exactly what the rules hold now.
globalThis.SoulGame=G // imported by another check, the rules loaded above are not the ones in play
let fights=0
for(const mode of ['all-cards','challenge'])for(const family of mode==='challenge'?['katana']:Object.keys(G.arsenal.mixed)){
  let text=''
  let failWrite=null
  const notices=[]
  const key=saveSlot(mode)
  const memory={getItem:k=>k===key&&text||null,setItem(k,v){assert.equal(k,key);if(failWrite)throw failWrite;text=v}}
  const j=createJourney(world,buildMap(JSON.parse(input('area.json'))),memory,77,mode,notice=>notices.push(notice))
  j.begin({newGame:true})
  if(mode==='all-cards')assert(j.dispatch({type:'armWeapon',family}).ok,family)
  const foes=['mob_0_0','mob_0_1'].map(id=>({id}))
  assert(G.startBattle(j.state,{zone:0,node:0,fieldCell:1,type:'战斗',roaming:true,monsters:foes,waves:[foes]}).ok)
  const b=j.state.battle,full=(label,battle=b)=>{
    fights++
    for(const key of ['cardData','monsterData','equipmentData'])
      assert(text.includes(`"${key}":`+JSON.stringify(battle[key])),`${family} ${label}: ${key}`)
    assert.equal(JSON.stringify(JSON.parse(text)),text,`${family} ${label}`)
  }
  assert(j.save())
  const firstText=text
  // Native serialization hooks on the path must see their actual parent key.
  // Always restore a normal save before Continue; a scalar/omitted book is a
  // serializer contract test, not a valid encounter for gameplay to resume.
  if(mode==='all-cards'&&family==='katana'){
    for(const [target,key,read] of [[b.monsterData,'monsterData',v=>v.state.battle.monsterData],
      [b,'battle',v=>v.state.battle],[j.state,'state',v=>v.state]]){
      for(const hook of [k=>'encoded:'+k,k=>({actualKey:k}),()=>undefined]){
        Object.defineProperty(target,'toJSON',{value:hook,enumerable:true,configurable:true})
        assert(j.save());assert.deepEqual(read(JSON.parse(text)),hook(key))
        delete target.toJSON
      }
    }
    assert(j.save());assert.equal(text,firstText)
  }
  // This has to run before full(), whose native JSON walk deliberately opens
  // every row. Marker-shaped data is ordinary player data, at any path.
  j.state.saveProbe={monsterData:':eclipse:unopened-monster-definitions:',cardData:'@'}
  assert(j.save());assert.deepEqual(JSON.parse(text).state.saveProbe,j.state.saveProbe)
  delete j.state.saveProbe;assert(j.save());assert.equal(text,firstText)
  const untouched=Object.keys(b.monsterData).find(id=>Object.getOwnPropertyDescriptor(b.monsterData,id).get)
  assert.equal(!!untouched,mode==='all-cards','only All Cards snapshots use the lazy path')
  if(untouched){
    const row=b.monsterData[untouched];row.saveProbe={mutable:1};assert(j.save())
    row.saveProbe.mutable=2;assert(j.save());assert.equal(JSON.parse(text).state.battle.monsterData[untouched].saveProbe.mutable,2)
    delete row.saveProbe;assert(j.save())
  }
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
  full('opening')
  // A save must see in-place writes through existing references, even a nested
  // object or an alias retained after a replacement. Unrelated marker-like keys
  // (including the fast-path marker) must survive byte-for-byte.
  const [card]=Object.values(b.cardData),[gear]=Object.values(b.equipmentData)
  const monster=b.monsterData.mob_0_0
  card.name+=' changed';gear.notes='new notes';monster.pattern.push('save-probe')
  j.state.saveProbe={cardData:'@',monsterData:':eclipse:unopened-monster-definitions:',equipmentData:'@'}
  assert(j.save());full('in-place changes')
  assert.deepEqual(JSON.parse(text).state.saveProbe,j.state.saveProbe)
  delete j.state.saveProbe
  const aliased={name:'replacement',nested:{n:1}}
  b.monsterData.save_probe=aliased
  assert(j.save())
  aliased.nested.n=2
  assert(j.save());full('changed through alias')
  const lastGood=text
  aliased.self=aliased
  assert(!j.save());assert.equal(text,lastGood,'failed encoding replaced durable data')
  assert.match(j.error,/无法保存最新进度.*原档已保留/);assert.doesNotMatch(j.error,/空间不足/)
  delete aliased.self
  delete b.monsterData.save_probe
  failWrite=new DOMException('native quota','QuotaExceededError')
  assert(!j.save());assert.equal(text,lastGood,'failed write replaced durable data')
  assert.match(j.error,/空间不足.*原档已保留/);assert.equal(j.blocked,false)
  const count=notices.length
  assert(!j.save());assert.equal(notices.length,count,'one announcement per state, not per retry')
  failWrite=null
  assert(j.save());assert(!('save_probe' in JSON.parse(text).state.battle.monsterData))
  assert.equal(j.error,'');assert.equal(notices.at(-1),null);assert.equal(notices.length,count+1)
  assert(j.save());assert.equal(notices.length,count+1,'do not announce ordinary successful writes')
  const next=createJourney(world,buildMap(JSON.parse(input('area.json'))),memory,5,mode),kept=JSON.parse(text).state.battle
  assert(next.saved);next.begin()
  for(const key of ['monsterData','equipmentData'])assert.deepEqual(JSON.parse(text).state.battle[key],kept[key],key)
  const resumed=next.state.battle
  assert.equal(Object.keys(resumed.monsterData).some(id=>!!Object.getOwnPropertyDescriptor(resumed.monsterData,id).get),mode==='all-cards','Continue uses the same mode gate')
  for(let turn=0;turn<12&&next.state.battle===resumed;turn++)
    if(next.dispatch({type:'auto'}).ok&&next.state.battle===resumed)full('resumed turn '+turn,resumed)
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
console.log(`Save packing: ${fights} saves in battle hold the current definitions.`)
