// Only test-generated saves. These eight unmodified v5 payloads were written by
// 6536c469 after walking each mode to the lodge, reserve, bridge and side room.
// Drive the shipped prologue and save manager against isolated in-memory storage.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {spawnSync} from 'node:child_process'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {saveSlot,hasSave,hasLegacySave} from './dist/save-slots.js'
const modes=['challenge','all-cards'],mode=process.argv[2]
if(!mode){
  for(const m of modes){
    const r=spawnSync(process.execPath,[process.argv[1],m],{stdio:'inherit'})
    if(r.status!==0)process.exit(r.status??1)
  }
  process.exit(0)
}
assert(modes.includes(mode))
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8')
loadTestRules(f=>read('./dist/'+f))
const {createJourney}=await import('./dist/rpg.js'),{awakening}=await import('./dist/awakening.js')
const world=JSON.parse(read('./dist/rules/world-map.json')),data=JSON.parse(read('./dist/area.json'))
const slots=gunzipSync(fs.readFileSync(new URL('./design/qa/campaign-v5-barracks.ndjson.gz',import.meta.url))).toString().trimEnd().split('\n')
assert.equal(slots.length,8)
const off=modes.indexOf(mode)*4,rooms=[18,647,643,639],key=saveSlot(mode),backup=key+'.backup'
const other=saveSlot(modes[1-modes.indexOf(mode)]),old=key.replace('.v8','.v5'),otherOld=other.replace('.v8','.v5')
assert.notEqual(old,key)
const records=new Map(),writes=[]
const store={getItem:k=>records.get(k)??null,setItem:(k,v)=>{writes.push(k);records.set(k,v)},removeItem:k=>{writes.push(k);records.delete(k)}}
const sentinels=[[other,'other mode live'],[other+'.backup','other mode backup'],[otherOld,slots[off?0:4]],['eclipse.music','on']]
const run=()=>createJourney(world,buildMap(data),store,782347,mode)
function reset(entries){records.clear();for(const [k,v] of [...sentinels,...entries])records.set(k,v);writes.length=0}
function guarded(j,replacing){
  assert(j.incompatible&&j.awakening&&!j.active&&!j.saved&&!j.blocked)
  assert.equal(j.replacing,replacing);assert.equal(j.state.node,0)
  assert(!j.map.curtain.winch.open&&!j.state.regionMarks.key_wing)
  j.begin();j.save();j.leave()
  assert(!j.dispatch({type:'loadCheckpoint'}).ok&&!j.active)
}
for(const [i,room] of rooms.entries()){
  const bytes=slots[off+i],s=JSON.parse(bytes)
  assert.equal(s.wallRevision,3);assert.equal(s.state.node,room);assert.equal(s.state.checkpoint.node,18)
  for(const at of [s.state,s.state.checkpoint]){
    assert.equal(at.storySaveVersion,12);assert.equal(at.roomExploration.cellarRevision,4)
    assert.equal(at.campaignMode,mode==='challenge'?mode:undefined)
    assert(at.worldState.flags.awakening_read&&!at.regionMarks.key_wing)
  }
  // An old live record, a lone old backup, and a real v5 copied into a v7
  // slot are all refused; reachable and stranded positions get the same guard.
  for(const at of [old,old+'.backup',key]){
    reset([[at,bytes]]);const before=new Map(records)
    const j=run();guarded(j,at===key)
    assert.equal(hasLegacySave(store,mode),at!==key)
    assert.deepEqual(writes,[]);assert.deepEqual(records,before)
  }
}
// Only model the DOM surface used by these two production controllers.
function element(){
  const children=new Map()
  return {dataset:{},children:[],focus(){},setAttribute(){},
    querySelector(s){if(!children.has(s))children.set(s,element());return children.get(s)},
    replaceChildren(...c){this.children=c},showModal(){this.open=true},close(){this.open=false}}
}
const dom=element(),events=new Map(),at=k=>dom.querySelector(k)
globalThis.localStorage=store
globalThis.document={body:{dataset:{page:'save'}},documentElement:{},getElementById:at,createElement:element}
globalThis.location={search:'?mode='+mode}
globalThis.addEventListener=(k,fn)=>events.set(k,fn)
reset([[old,slots[off+2]],[old+'.backup',slots[off+3]]])
const original=new Map(records)
await import('./dist/save/manager.js')
function checkRetiredNotice(){
  assert.equal(at('saveStatus').textContent,'此处没有删除旧档。请返回标题页，进入游戏前检查不兼容的已停用存档。')
  assert.equal(at('keepSave').textContent,'返回标题')
  assert.equal(at('keepSave').href,new URL(mode==='challenge'?'./dist/?mode=challenge':'./dist/',import.meta.url).href)
}
assert.match(at('saveTitle').textContent,/存档不兼容/);assert.doesNotMatch(at('saveTitle').textContent,/已删除/)
checkRetiredNotice();assert(at('eraseSave').hidden)
assert.deepEqual(records,original);assert.deepEqual(writes,[])
for(const copied of [false,true]){
  reset([...original,...(copied?[[key,slots[off+1]]]:[])])
  const before=new Map(records),j=run();guarded(j,copied)
  const dialog=element(),args={trip:j,txt:(en,zh)=>zh,touch:false,release(){},effect(){},hint(){},
    resumeWalk:teach=>j.begin({newGame:true,teach})}
  const opening=awakening(dialog,args);opening()
  assert(dialog.open);assert.deepEqual(records,before);assert.deepEqual(writes,[])
  if(copied){
    // Skipping the prologue is the other real handover. In the actual title,
    // an in-slot replacement already required the separate confirmation first.
    dialog.querySelector('.skip').onclick()
    assert(!dialog.open)
  }else{
    const next=dialog.querySelector('.advance')
    for(let i=0;i<12;i++)next.onclick()
    assert.equal(next.querySelector('span').textContent,'接过流泉')
    assert.deepEqual(records,before);assert.deepEqual(writes,[])
    next.onclick()
  }
  assert(j.active&&j.saved&&!j.awakening&&!j.incompatible)
  assert.deepEqual(writes,[key]);const fresh=JSON.parse(records.get(key))
  assert.equal(fresh.wallRevision,5)
  for(const s of [fresh.state,fresh.state.checkpoint]){
    assert.equal(s.node,0);assert(s.worldState.flags.awakening_read&&!s.regionMarks.key_wing)
    assert.equal(s.items.find(i=>i.uid===s.equipment.weapon).templateId,'solo_katana_01')
  }
  for(const [k,v] of original)assert.equal(records.get(k),v)
  const resume=run();assert(resume.saved&&!resume.incompatible);resume.begin()
  // A stale v5 tab can still rewrite its own generation, never this v8 slot.
  const live=records.get(key);store.setItem(old,slots[off]);assert.equal(records.get(key),live)
  store.setItem(backup,live);const kept=new Map(records);kept.delete(key);kept.delete(backup)
  events.get('pageshow')()
  assert.match(at('saveTitle').textContent,/删除本机存档/);assert(!at('eraseSave').hidden)
  writes.length=0
  at('eraseSave').onclick() // confirmation in the real selected-mode manager
  assert.deepEqual(writes,[backup,key]);assert.deepEqual(records,kept)
  assert.match(at('saveTitle').textContent,/存档已删除/);checkRetiredNotice()
  assert(at('eraseSave').hidden&&!hasSave(store,mode)&&hasLegacySave(store,mode))
  writes.length=0;j.save();resume.save();resume.afterErase(true);resume.begin();resume.save()
  assert.deepEqual(writes,[]);assert.deepEqual(records,kept);assert(run().incompatible)
  // After confirmed deletion New Game remains playable and Continue reloads it.
  const restart=run();restart.begin({newGame:true})
  assert(restart.active&&restart.saved);const continued=run();assert(continued.saved&&!continued.awakening)
  continued.begin();assert(continued.active);continued.suspend();restart.suspend()
}
console.log(mode+': four authentic v5 positions rejected from primary/backup/copied slot; original bytes held until handover, both prologue controls, scoped Delete, stale writers, fresh v8 and Continue passed.')
