// Exercise the shipped event data and save migration; no alternate map/rules implementation.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
const read=file=>fs.readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
await import('./dist/rpg.js')
const {regions}=await import('./dist/regions.js')
const G=globalThis.SoulGame,W=G.world,raw=JSON.parse(read('rules/world-map.json'))
const zones=W.apply(raw),room=(z,n)=>zones[z].nodes[n],copy=v=>JSON.parse(JSON.stringify(v))
const scenes={1:[48,56],2:[49,52],3:[41],4:[44,48],5:[58,64,69],6:[46,52,57],7:[48,54,57],8:[48,52,59,63]}
const prior=/乌鸦|烏鴉|黑羽渡|story_raven_|raven-v1\.png|鸣之力/
for(const z of raw.zones)for(const r of z.rooms)for(const e of r.events)if(e.type==='dialogue')
 assert.doesNotMatch(JSON.stringify(e),prior,e.id)
assert.equal(room(0,0).events.length,0)
// Room sizes are compiled ahead of the floors, so they must count the same tiles.
const {districts}=await import('./dist/districts.js'),{cellarFloor}=await import('./dist/cellar-floor.js')
for(const [id,{sizes}] of districts){
 const rooms=[...cellarFloor({...regions[id],floors:[]}).zones.values()]
 assert.deepEqual(rooms.map(z=>sizes[z.id]),rooms.map(z=>z.cells.length),'room sizes in district '+id)
}
const early=room(0,1).events,guard='encounter_early_flow_guard'
assert.equal(early.length,1);assert.equal(early[0].id,guard)
assert(!early[0].condition&&!early[0].onVictory);assert.equal(early[0].monsters[0].id,'mob_0_0')
const edge=raw.links.find(x=>x.id==='door_0_0_1')
assert(edge&&!edge.gateFlag)
const fresh=G.newGame(557);assert.equal(W.rawTravelReason(fresh,'0:0','0:1'),'')
const normal=raw.zones[0].rooms[2].events.find(e=>e.id==='gear_chest_solo_head_01')
assert.equal(normal.rewards[0].id,'solo_head_01');assert(G.getContent().monsters.court_raven)
let seen=0
for(const [z,ids] of Object.entries(scenes))for(const id of ids){
 const r=room(+z,id),s=G.newGame(137)
 s.zone=+z;s.node=id
 const e=r.events.find(v=>v.id==='wing_'+z+'_'+id),p=G.exploration.record(s,r)
 assert.equal(e.trigger,'cell_enter');assert.equal(e.type,'dialogue')
 assert(e.lines.length);assert(e.lines.every(v=>!v.speaker||v.speaker==='银绫'))
 p.position=e.cell
 assert(W.enterCell(s,r,p)?.ok,e.id)
 const active=W.presentation(s);assert.equal(active.eventId,e.id)
 assert.deepEqual(copy(active.lines),copy(e.lines))
 const gold=s.gold,gear=s.items.length
 while(W.presentation(s))assert(W.advancePresentation(s,active.receiptId).ok)
 assert.equal(W.data(s).receipts[e.id].status,'done')
 assert(!W.presentation(s));assert(!W.movementReason(s))
 assert.equal(s.gold,gold);assert.equal(s.items.length,gear)
 assert.equal(W.enterCell(s,r,p),null);assert(!W.presentation(s))
 seen++
}
assert.equal(seen,20)
assert.match(raw.zones[2].rooms[52].events[0].lines.map(l=>l.text).join(''),/我在这儿/)
const stale='story_raven_combat_victory',oldScene={eventId:stale,lines:[{speaker:'乌鸦',text:'旧测试台词'}],index:0,receiptId:'scene_old'}
const ordinary={eventId:'test_other',lines:[{speaker:'银绫',text:'照旧'}],index:0,receiptId:'scene_kept'}
const past=G.newGame(121)
const d=W.data(past),cell=G.exploration.record(past,room(0,0))
d.flags.awakening_read=true;d.flags.fujino_companion=true;d.flags.raven_joined=true
d.presentations=[copy(oldScene),copy(ordinary)]
d.equipmentTutorial={kind:'resonance',status:'active',equipmentId:'solo_katana_01'}
d.victoryPending={dialogue:{id:stale}}
d.flowPending={nextEvent:{id:guard},flow:{events:[{id:stale}]}}
d.receipts[guard]={status:'pending',victory:{dialogue:{id:stale}}}
d.receipts[stale]={status:'done'};d.receipts.wing_2_52={status:'done'}
d.choiceReceipts={[stale]:{id:'nod'},new_choice:{id:'keep'}}
const spent={kind:'world-dialogue',status:'done',position:1,lines:[{speaker:'乌鸦',text:'旧测试台词'},{speaker:'银绫',text:'前版场景'}]}
cell.events[1]=copy(spent);cell.last=copy(spent)
past.logs=['乌鸦：旧测试台词','银绫：前版场景','获得旅鸦软帽。'];past.gold=103
past.checkpoint=copy(past)
const resumed=G.migrate(copy(past))
function compatible(s){
 const d=s.worldState
 assert.equal(s.gold,103);assert(d.flags.awakening_read&&d.flags.fujino_companion)
 assert(!d.flags.raven_joined&&!d.victoryPending&&!d.flowPending&&!d.equipmentTutorial)
 assert.equal(d.receipts[guard].status,'pending');assert(!d.receipts[guard].victory)
 assert(!d.receipts[stale]&&d.receipts.wing_2_52&&d.choiceReceipts.new_choice)
 assert(!d.choiceReceipts[stale]);assert.deepEqual(copy(d.presentations),[ordinary])
 assert.equal(s.roomExploration.rooms['0:0'].events[1].kind,'quiet')
 assert.equal(s.roomExploration.rooms['0:0'].last.kind,'quiet')
 assert.deepEqual(copy(s.logs),['获得旅鸦软帽。'])
}
compatible(resumed);compatible(resumed.checkpoint)
assert(W.advancePresentation(resumed,'scene_kept').ok)
assert.equal(W.movementReason(resumed),'')
console.log('20 regional encounters read once, preserve room receipts/rewards; independent gear and boss retained. Old live/checkpoint scene, locks and logs cleaned; modern handover and choices kept.')
// Continue through the real 3D storage codec, including its rollback snapshot.
const {buildMap}=await import('./dist/area.js'),{createJourney,saveSlot}=await import('./dist/rpg.js')
const layout=JSON.parse(read('area.json'))
// Recreate the old four-line letter using the shipped event dispatcher. Unlike a
// removed guide conversation, this scene had an unused cast portrait and no guide lines.
const beforeCast=[{name:'银绫',art:'assets/story/awakening/yinling-guarded-v2.png',position:'left'},
 {name:'乌鸦',art:'assets/story/awakening/raven-v1.png',position:'right',scale:.58}]
const legacy=copy(raw),letterId='wing_3_41',letterEvent=legacy.zones[3].rooms[41].events.find(e=>e.id===letterId)
letterEvent.cast=beforeCast
const legacyZones=W.apply(legacy),letterRoom=legacyZones[3].nodes[41],letterState=G.newGame(169)
letterState.zone=3;letterState.node=41
const letterCell=G.exploration.record(letterState,letterRoom);letterCell.position=letterEvent.cell
assert(W.enterCell(letterState,letterRoom,letterCell).ok)
const inLetter=W.presentation(letterState);assert.equal(inLetter.eventId,letterId)
assert(W.advancePresentation(letterState,inLetter.receiptId).ok);assert.equal(inLetter.index,1)
const letterLines=copy(inLetter.lines),letterLogs=copy(letterState.logs),letterReceipt=copy(W.data(letterState).receipts[letterId])
assert.equal(letterLines.length,4);assert.deepEqual(copy(inLetter.flow.events[0].cast),beforeCast)
function assertLetter(s){
 const q=W.presentation(s);assert.equal(q.eventId,letterId);assert.equal(q.receiptId,inLetter.receiptId)
 assert.equal(q.index,1);assert.deepEqual(copy(q.lines),letterLines);assert.deepEqual(copy(q.cast),[beforeCast[0]])
 const snapshot=q.flow.events.find(e=>e.id===letterId);assert.deepEqual(copy(snapshot.lines),letterLines)
 assert.deepEqual(copy(snapshot.cast),[beforeCast[0]]);assert.deepEqual(copy(s.logs),letterLogs)
 assert.deepEqual(copy(W.data(s).receipts[letterId]),letterReceipt)
 for(const line of letterLines)assert(letterLogs.includes((line.speaker?line.speaker+'：':'')+line.text))
 assert.equal(W.movementReason(s),'请先阅读当前事件')
}
for(const mode of ['all-cards','challenge']){
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
 const load=()=>createJourney(raw,buildMap(layout),storage,913,mode),key=saveSlot(mode)
 const first=load();first.begin({newGame:true});assert(first.saved)
 const onDisk=JSON.parse(db.get(key))
 for(const at of [onDisk.state,onDisk.state.checkpoint]){
  const d=at.worldState;d.presentations=[copy(oldScene)];d.flags.raven_joined=true;d.flags.fujino_companion=true
  d.equipmentTutorial={status:'active',equipmentId:'corridor_weapon',step:'choose_weapon'}
  d.flowPending={nextEvent:{id:guard},flow:{events:[{id:stale}]}}
 }
 db.set(key,JSON.stringify(onDisk))
 const session=load();assert(session.saved&&!session.incompatible&&!session.blocked)
 session.begin();assert(session.active&&!session.error)
 const out=JSON.parse(db.get(key))
 for(const at of [out.state,out.state.checkpoint]){
  assert(at.worldState.flags.awakening_read&&at.worldState.flags.fujino_companion)
  assert(!at.worldState.flags.raven_joined&&!at.worldState.equipmentTutorial&&!at.worldState.flowPending)
  assert(!at.worldState.presentations?.length)
  const blade=at.items.filter(x=>x.templateId==='solo_katana_01')
  assert.equal(blade.length,1);assert.equal(blade[0].uid,at.equipment.weapon)
 }
 assert.equal(W.movementReason(session.state),'');assert(load().saved)
 // Freeze that exact second page inside compatible live and rollback 3D records.
 for(const at of [out.state,out.state.checkpoint]){
  const d=at.worldState;d.presentations=[copy(inLetter)];d.receipts[letterId]=copy(letterReceipt)
  at.logs=copy(letterLogs);at.roomExploration.rooms['3:41']=copy(letterCell)
 }
 db.set(key,JSON.stringify(out))
 // The paged rules client resumes the open page; its checkpoint is independent.
 const engine=G.migrate(copy(out.state))
 for(const at of [engine,engine.checkpoint]){
  assertLetter(at)
  for(let idx=1;idx<4;idx++){assert.equal(W.presentation(at).index,idx);assert(W.advancePresentation(at,inLetter.receiptId).ok)}
  assert(!W.presentation(at)&&!W.movementReason(at));assert.deepEqual(copy(at.logs),letterLogs)
  const revisit=copy(at);revisit.zone=3;revisit.node=41
  const r=W.room(3,41),p=G.exploration.record(revisit,r);p.position=letterEvent.cell
  assert.equal(W.enterCell(revisit,r,p),null);assert(!W.presentation(revisit));assert.deepEqual(copy(revisit.logs),letterLogs)
 }
 // The 3D client has always settled map short stories into the journal on
 // Continue. It must actually finish the letter, not silently drop it as retired.
 const reading=load();assert(reading.saved&&!reading.incompatible);reading.begin()
 const check3d=state=>{
  assert(!W.presentation(state));assert(!W.movementReason(state))
  assert(W.data(state).completedDialogs[letterId]);assert.deepEqual(copy(state.logs),letterLogs)
  assert.deepEqual(copy(W.data(state).receipts[letterId]),letterReceipt);assertLetter(state.checkpoint)
 }
 check3d(reading.state);assert(!reading.map.curtain.depthSeal.open)
 reading.save();const final=load();assert(final.saved&&!final.incompatible);check3d(final.state)
}
console.log('Both 3D save slots can Continue with a retired scene active; progress, equipped weapon and rollback survive a second write and load.')
// The map sheet reads the same campaign from its own process.
const {spawnSync}=await import('node:child_process')
assert.equal(spawnSync(process.execPath,['check-map-finds.mjs'],{cwd:new URL('.',import.meta.url),stdio:'inherit'}).status,0,'check-map-finds.mjs')
