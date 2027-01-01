// End-to-end chapter-1 extension to the existing walked workshop suite. An
// earned save is opened through Continue, never replaced with a synthetic win.
import assert from 'node:assert/strict'
import {wallDirections} from './dist/outer-wall-plan.js'
import {earnedLensReturn} from './dist/return-shutters.js'

export function checkLensReturn(mode,raw,resume){
  const title='推开镜匣回程小门'
  const snap=s=>{assert(s.j.save(s.p,0));return s.bytes()}
  const w=s=>s.m.curtain,g=s=>w(s).lensReturn
  const old=s=>w(s).seals.find(d=>d.key==='899-895')
  const tile=(s,id,cell)=>s.m.zones.get(id).cells.find(t=>t.cell===cell)
  const cache=s=>tile(s,878,2)
  function near(s,back=false){
    const gate=g(s),{x,z}=gate.edge,t=back?gate.back:gate.trigger
    s.d.reach(t);s.d.move(x,z+(back?-1:1)*1.18)
  }
  function blocked(s,forward,blocked){
    const gate=g(s),{x,z}=gate.edge,dy=forward?1:-1
    for(const [u,pass] of [[x-.32,!blocked],[x,!blocked],[x+.32,!blocked],[x+1.1,false],[x-1.1,false],[gate.trigger.x,false]]){
      const p={x:u,y:gate.edge.base,z:z+dy*1.12}
      s.m.walk(p,0,-2.24*dy,.29,s.j.guardBoundary)
      assert.equal(dy*(p.z-z)<-.5,pass,'physical passage '+[forward,blocked,u,p.z])
      assert.equal(p.y,gate.edge.base)
    }
  }
  function measure(s,target){
    const t=cache(s);s.d.reach(t);s.d.move(t.x,t.z)
    const start=s.d.walked;s.d.reach(target);return s.d.walked-start
  }
  let s=resume(raw)
  assert(g(s),'missing actual chest-side return shutter')
  assert.equal(g(s).trigger,tile(s,878,4));assert.equal(g(s).back,tile(s,877,1))
  assert.equal(old(s).trigger,tile(s,899,1));assert.equal(old(s).back,tile(s,895,1))
  assert(!old(s).open&&!g(s).open&&!s.j.state.roomExploration.rooms['0:878']?.rewardClaimed)
  // Visit the porch normally. Walking into it cannot open the new gate.
  near(s,true);blocked(s,false,true);assert.notEqual(s.j.prompt(),title)
  const starting=snap(s);s.j.suspend()
  s=resume(starting)
  s.d.reach(old(s).trigger);assert.equal(s.j.prompt(),'解开晨昏线门');assert(s.j.interact().ok&&old(s).open)
  near(s);blocked(s,true,true);assert.notEqual(s.j.prompt(),title,'missing 878:2 payout')
  s.j.suspend()
  s=resume(starting);s.d.reach(cache(s));assert.equal(s.j.prompt(),'开启宝箱');assert(s.j.interact().ok)
  assert(!s.j.unopened(cache(s)));near(s);assert.notEqual(s.j.prompt(),title,'missing 899 lever');blocked(s,true,true)
  s.d.reach(old(s).trigger);assert.equal(s.j.prompt(),'解开晨昏线门');assert(s.j.interact().ok&&old(s).open)
  near(s,true);assert.notEqual(s.j.prompt(),title);assert(!g(s).open);blocked(s,false,true)
  s.d.reach(cache(s));const paid=snap(s),log=s.j.state.roomExploration
  assert(earnedLensReturn(s.j.state));assert.equal(log.rooms['0:878'].events[2].status,'done')
  // A save that knows only the room, not porch cell 1, cannot use the bolt.
  // A stray latch receipt cannot compensate for missing independent evidence.
  for(const [i,remove] of [
    l=>delete l.wallDoors['899-895'],
    l=>delete l.rooms['0:878'].events[2],
    l=>{const r=l.rooms['0:877'];delete r.visited?.[1];delete r.events?.[1]
      r.quiet=r.quiet?.filter(n=>n!==1)
      if(r.quietRanges?.[0]===1){if(r.quietRanges[1]===1)r.quietRanges.splice(0,2);else r.quietRanges[0]=2}}
  ].entries()){
    const wire=JSON.parse(paid),l=wire.state.roomExploration
    l.wallDoors[g(s).key]=true;remove(l)
    assert(!earnedLensReturn(wire.state),'missing prerequisite on disk '+i)
    const neg=resume(JSON.stringify(wire));assert(!earnedLensReturn(neg.j.state),'missing live prerequisite '+i)
    near(neg);assert(!g(neg).open,'forged receipt '+i)
    assert.notEqual(neg.j.prompt(),title);blocked(neg,true,true);neg.j.suspend()
  }
  const goals=[[877,1],[898,1],[924,2]],before=[],after=[]
  s.j.suspend()
  for(const [id,n] of goals){s=resume(paid);before.push(measure(s,tile(s,id,n)));s.j.suspend()}
  s=resume(paid)
  const cuts=()=>({drops:w(s).ruins.drops.length,old:old(s).open,doors:{...s.j.state.roomExploration.wallDoors},
    story:structuredClone(s.j.state.roomExploration.outerWorkshopStory),
    chest:structuredClone(s.j.state.roomExploration.rooms['0:878'].events[2]),wallet:[s.j.state.gold,s.j.state.items.length,s.j.state.materials]})
  s.d.reach(g(s).trigger);assert.notEqual(s.j.prompt(),title,'at cell centre instead of bolt');near(s)
  const kept=cuts();assert.equal(s.j.prompt(),title);assert(s.j.interact().ok&&g(s).open)
  kept.doors[g(s).key]=true;assert.deepEqual(cuts(),kept,'latch must not change old lever, chest, drops, story or inventory')
  assert.notEqual(s.j.prompt(),title);blocked(s,true,false);blocked(s,false,true)
  assert.equal(wallDirections(s.m,g(s).back).get(g(s).trigger)?.steps,1)
  assert(wallDirections(s.m,g(s).trigger).get(g(s).back)?.steps>1,'no backwards shortcut in compass')
  const {x,z}=g(s).edge;s.d.move(x,z+.08)
  const aperture=snap(s),pose={...s.p};s.j.suspend();s=resume(aperture)
  assert(g(s).open&&old(s).open&&!s.j.unopened(cache(s)))
  assert(Math.hypot(s.p.x-pose.x,s.p.y-pose.y,s.p.z-pose.z)<.001,'exact Continue in gate throat')
  s.d.move(x,z-1.24);s.d.reach(g(s).back);assert.equal(s.d.at(),tile(s,877,1));blocked(s,false,true)
  s.d.reach(cache(s));const ready=snap(s);s.j.suspend()
  for(const [id,n] of goals){s=resume(ready);after.push(measure(s,tile(s,id,n)));s.j.suspend()}
  for(let i=0;i<goals.length;i++)assert(before[i]-after[i]>25,'materially shorter real route '+goals[i]+' '+before[i]+' -> '+after[i])
  console.log(mode,'878:2 → 877:1 / 898:1 / 924:2, measured metres',before.map(n=>n.toFixed(2)).join('/'),'→',after.map(n=>n.toFixed(2)).join('/'))
}
