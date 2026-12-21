// node check-fujino-guidance.mjs [--browser]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {crossed,fujinoPost,wallDirections,wallTarget} from './dist/outer-wall-plan.js'
import {loadTestRules} from './load-test-rules.mjs'

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney,saveSlot}=await import('./dist/rpg.js')
const {fujinoAdvice}=await import('./dist/awakening.js')
const world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const en=(en,zh)=>en,zh=(en,zh)=>zh,point=t=>({x:t.x,y:t.h,z:t.z})
function checkRoute(mode){
  const saved=new Map(),key=saveSlot(mode),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
  const load=()=>createJourney(world,buildMap(layout),storage,221,mode)
  const j=load(),{map,state:s}=j,w=map.curtain,gate=w.outer.back,a=j.area(1),entry=a.ports.find(p=>p.room===68)
  const visit=t=>assert(j.enter(point(t),0)?.ok)
  const back=()=>assert(j.travel(0,point(gate),0).ok)
  const cross=(port,to)=>{assert(j.passage()===port,'outbound passage');assert(j.travel(port.to,point(to.cell),to.yaw+Math.PI).ok);assert(j.passage()===to,'matching return passage')}
  const sign=(trip,reCN,reEN)=>{assert.match(fujinoAdvice(zh,trip)[1],reCN);assert.match(fujinoAdvice(en,trip)[1],reEN)}
  j.begin()
  // A pristine chapel Continue also exercises the other NPC location in the browser.
  const chapel=saved.get(key)
  visit(gate);visit(map.zones.get(38).cells[0]);visit(w.jump.to);visit(w.postern.trigger)
  if(mode==='challenge'){
    assert(!j.interact().ok&&!w.postern.open&&!j.passage())
    assert.match(j.travelReason(1,point(entry.cell)),/绯月/)
    // Stage the final hit only. The real victory/receipt must unlock the passage;
    // never inject a chapter-clear flag to make the route possible.
    visit(map.zones.get(43).bossTile);assert(j.interact().ok&&s.battle)
    for(const e of s.battle.enemies)e.hp=1
    s.battle.hp=1
    for(let i=0;s.battle&&i<24;i++)assert(j.dispatch({type:'auto'}).ok)
    assert.equal(j.receipt?.outcome,'win');j.leave();assert(s.chapterOneCleared)
    visit(w.postern.trigger)
  }
  assert(j.interact().ok&&w.postern.open)
  const door=map.ports.find(p=>p.cell===w.postern.trigger)
  cross(door,entry)
  assert.equal(s.node,68);assert(s.roomExploration.outerWall&crossed)
  // Under the bridge, the freight stairs reach Bridle Court; its southern
  // exit leads through Washing Spring and Eagle Passage without a shield gate.
  const bridle=a.zones.get(70).center,rider=a.zones.get(44).center
  assert(wallDirections(a,bridle).has(entry.cell))
  const path=wallDirections(a,rider),rooms=[]
  for(let t=bridle;t;t=path.get(t)?.to)if(rooms.at(-1)!==t.id)rooms.push(t.id)
  assert.deepEqual(rooms,[70,53,38,44]);assert(bridle.z<rider.z)
  cross(entry,door);assert.equal(s.node,534)
  back();assert(fujinoPost(map,s)===gate,'Fujino at the visited outer gate');assert(!w.gate.open&&!w.clock.open&&!s.bosses['1:44'])
  function secret(trip){
    const {map:m,state}=trip,at=fujinoPost(m,state),goal=m.curtain.postern.trigger
    assert.equal(at.id,5);assert(wallTarget(m,state,at)===goal,'compass should lead back to the open wine postern');assert(wallDirections(m,goal).has(at))
    sign(trip,/运酒暗门.*系缰中庭.*南/,/postern.*Bridle Court.*south/i)
  }
  const raw=saved.get(key);secret(j);assert.equal(saved.get(key),raw)
  const resumed=load();assert(resumed.saved);resumed.begin();secret(resumed)
  // Unbarring the front gate from the Avenue does not unlock the astrologers'
  // front door. It is usable from its own landing, not from Fujino's post.
  visit(w.postern.trigger);cross(door,entry)
  const front=a.ports.find(p=>p.room===0&&p.to===0);visit(front.cell);assert(j.interact().ok&&w.gate.open)
  cross(front,map.ports.find(p=>p.cell===w.gate.trigger))
  assert(wallTarget(map,s,w.gate.trigger)===w.gate.trigger,'front entrance is usable from its landing');back();secret(j)
  visit(w.clock.trigger);assert(j.interact().ok&&w.clock.open);back()
  assert(wallDirections(map,w.gate.trigger).has(gate));assert(wallTarget(map,s,gate)===w.gate.trigger,'front entrance is now reachable from Fujino')
  sign(j,/西营或东院.*往北/,/west camp or east court.*north/i)
  const before=saved.get(key)
  // Advice after the Rider's defeat still points to the chapel, not back to the boss.
  sign({...j,state:{...s,bosses:{...s.bosses,'1:44':true}}},/礼拜堂/,/Chapel Doors/i)
  assert.equal(saved.get(key),before)
  return {mode,key,gate:raw,chapel}
}
const cases=['all-cards','challenge'].map(checkRoute)
console.log('Fujino: both modes, paired wine postern, south to the Rider, reachable front gate, Continue and chapter lock passed.')
if(process.argv.includes('--browser'))await (await import('./check-fujino-guidance-browser.mjs')).checkBrowser(cases)
