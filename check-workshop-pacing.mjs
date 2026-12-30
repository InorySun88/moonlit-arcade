// Historical pre-ruins map contract; current runtime is separately checked by check-workshop-ruins.mjs.
// Narrow real-journey integration: the ordinary eligibility gate and v7 save
// codec are exercised in both modes. Coordinates start each test in a named
// fixture room; first-pass campaign routes are verified by chapter:balance.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap,span} from './dist/area.js'
import {loadTestRules} from './load-test-rules.mjs'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
if(!globalThis.SoulGame)loadTestRules(read)
const {createJourney,saveSlot}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),area=JSON.parse(read('area.json'))
const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' ≠ '+b)
for(const mode of ['all-cards','challenge']){
  const key=saveSlot(mode),db=new Map()
  const store={getItem:key=>db.get(key)??null,setItem:(key,value)=>db.set(key,value)}
  const open=()=>createJourney(world,buildMap({...area,ruinedWorkshops:false}),store,37,mode)
  let j=open();j.begin()
  let p,t
  function enter(room,cell){t=j.map.zones.get(room).cells.find(t=>t.cell===cell)
    p={x:t.x,y:t.h,z:t.z};j.enter(p,0);assert.equal(j.state.node,room)}
  function advance(dx,rate){
    const start=j.state.roomExploration.fieldRisk?.distance||0,x=p.x
    j.map.walk(p,dx,0);near(p.x-x,dx);j.enter(p,0)
    j.walkRisk(p,0,Math.abs(p.x-x));assert(!j.state.battle)
    near((j.state.roomExploration.fieldRisk?.distance||0)-start,Math.abs(dx)*rate)
  }
  const left=()=>j.record().workshopFirstPass[t.cell]??0
  function reload(){
    j.save(p,0);j.suspend();j=open();assert(j.saved&&!j.incompatible&&!j.blocked)
    p=j.begin();j.enter(p,0);t=j.map.at(p.x,p.z,p.y)
  }
  // Partial metres, not a one-shot entry reward. A U-turn, a room change
  // and a Continue do not recreate even a fraction of an allowance.
  enter(967,1);assert.notEqual(j.risk,'safe');near(left(),span)
  advance(.8,5/32);advance(-.45,5/32)
  const target=j.state.roomExploration.fieldRisk.target,rng=j.state.rng,spent=j.state.roomExploration.fieldRisk.distance
  reload();near(left(),span-1.25);assert.equal(j.state.rng,rng)
  assert.equal(j.state.roomExploration.fieldRisk.target,target);assert.equal(j.state.roomExploration.fieldRisk.distance,spent)
  advance(-.35,5/32);enter(967,2);advance(.1,5/32);enter(967,1);near(left(),span-1.6)
  for(let i=0;i<6;i++)advance(i%2?-1:1,5/32)
  near(left(),0);advance(.3,1);reload();advance(-.3,1)
  // Side cell of a partly marked room, entire side room, and another map
  // district: all retain the ordinary risk rate. Quiet places stay quiet.
  enter(969,1);assert(!t.workshopPace&&t.zone.workshopPace);advance(.4,1)
  enter(962,1);assert(!t.workshopPace);advance(.4,1)
  enter(488,5);assert(!t.zone.workshopPace);advance(.4,1)
  enter(26,5);assert.equal(j.risk,'safe');advance(.4,0)
  for(const id of [972,988]){enter(id,id===988?2:1);assert.equal(j.risk,'safe');advance(.2,0)}
  // Same floor reached and left by the actual downstairs map record:
  // full rate even on a marked cell that had unused allowance.
  enter(91,1);enter(967,2);assert(t.workshopPace.complete(j.state));advance(.4,1)
  reload();advance(-.3,1)
  // Pre-update v7 fixture: simulated by removing ONLY the new metadata
  // from an otherwise normal saved room. Revisited cells default to full
  // rate; marked cells not yet visited can still use their finite allowance.
  db.clear(); j.suspend();j=open();j.begin();enter(967,1);advance(.4,5/32)
  j.save(p,0);let raw=JSON.parse(db.get(key));delete raw.state.roomExploration.rooms['0:967'].workshopFirstPass
  db.set(key,JSON.stringify(raw));j.suspend();j=open();assert(j.saved&&!j.incompatible)
  p=j.begin();j.enter(p,0);t=j.map.at(p.x,p.z,p.y);near(left(),0);advance(-.2,1)
  enter(967,2);near(left(),span);advance(.2,5/32)
  j.suspend()
}
console.log('Workshop pacing: two real save modes, same hidden target/seed across partial Continue, bounded U-turns, full-rate side/return and legacy v7.')
