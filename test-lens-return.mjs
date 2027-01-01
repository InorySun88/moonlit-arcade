// End-to-end chapter-1 extension to the existing walked workshop suite. An
// earned save is opened through Continue, never replaced with a synthetic win.
import assert from 'node:assert/strict'
import {wallDirections} from './dist/outer-wall-plan.js'
import {earnedLensReturn,lensPorchSetback,lensPorchHalf} from './dist/return-shutters.js'

export function checkLensReturn(mode,raw,resume){
  const title='推开镜匣回程小门'
  const snap=s=>{assert(s.j.save(s.p,0));return s.bytes()}
  const w=s=>s.m.curtain,g=s=>w(s).lensReturn
  const old=s=>w(s).seals.find(d=>d.key==='899-895')
  const tile=(s,id,cell)=>s.m.zones.get(id).cells.find(t=>t.cell===cell)
  const cache=s=>tile(s,878,2)
  function near(s,back=false){
    const gate=g(s),{x,z}=gate.edge,t=back?gate.back:gate.trigger
    s.d.reach(t);s.d.move(x,z+(back?-1.55:1.18))
  }
  function blocked(s,forward,blocked){
    const gate=g(s),{x,z}=gate.edge,dy=forward?1:-1
    for(const [u,pass] of [[x-.32,!blocked],[x,!blocked],[x+.32,!blocked],[x+1.1,false],[x-1.1,false],[gate.trigger.x,false]]){
      const p={x:u,y:gate.edge.base,z:z+dy*(forward?1.12:1.55)}
      s.m.walk(p,0,-2.24*dy,.29,s.j.guardBoundary)
      assert.equal(dy*(p.z-z)<-.5,pass,'physical passage '+[forward,blocked,u,p.z])
      assert.equal(p.y,gate.edge.base)
      if(!forward&&Math.abs(u-x)<lensPorchHalf)assert(p.z<=z-lensPorchSetback+.001,'reverse body envelope stayed clear of the closed leaf')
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
  // Genuine forward passage can be saved in the negative half without
  // re-seating, even though a reverse approach at that exact point is illegal.
  s.d.move(x,z-.18);assert.equal(s.d.at(),tile(s,877,1))
  const departing=snap(s),through={...s.p},oldOverlap=JSON.parse(departing)
  assert.equal(oldOverlap.place.lensPass,true)
  // R1 had no evidence the avatar was actually still passing through. Its
  // former reverse collision would allow this exact stored porch-side pose.
  delete oldOverlap.place.lensPass
  s.j.suspend();s=resume(departing)
  assert(Math.hypot(s.p.x-through.x,s.p.y-through.y,s.p.z-through.z)<.001,'positive passage Continue moved the avatar')
  const away={...s.p},reverse={...s.p}
  s.m.walk(reverse,0,.5,.29,s.j.guardBoundary);assert(reverse.z<=through.z+.001)
  s.m.walk(away,0,-1.5,.29,s.j.guardBoundary);assert(away.z<z-lensPorchSetback)
  s.j.suspend();s=resume(JSON.stringify(oldOverlap))
  assert.equal(s.d.at(),tile(s,877,1));assert.equal(s.p.x,through.x);assert.equal(s.p.y,through.y)
  assert(Math.abs(s.p.z-(z-lensPorchSetback-.01))<.001,'R1 reverse overlap must be corrected in the same porch')
  assert(g(s).open&&old(s).open&&!s.j.unopened(cache(s))&&earnedLensReturn(s.j.state))
  const held={x,y:g(s).edge.base,z:z-2}
  s.m.walk(held,0,4,.29,s.j.guardBoundary);assert(held.z<=z-lensPorchSetback+.001)
  const corner={x:x+lensPorchHalf+.1,y:held.y,z:z-.94}
  s.m.walk(corner,-1.4,0,.29,s.j.guardBoundary)
  assert(corner.x>=x+lensPorchHalf-.001,'side approach must not sneak into the protected setback')
  // Beyond the central setback the real uncut piers still keep a running
  // body clear of the grille's closest bar (porch edge is -.07 m).
  let sidePasses=0
  for(let u=x-2.4;u<=x+2.401;u+=.06){
    const foot={x:u,y:held.y,z:z-2.8}
    if(s.m.at(foot.x,foot.z,foot.y)!==g(s).back||!s.m.clear(foot.x,foot.z,.29,0,foot.y))continue
    s.m.walk(foot,0,4,.29,s.j.guardBoundary)
    if(s.m.at(foot.x,foot.z,foot.y)!==g(s).back)continue
    assert(Math.hypot(Math.max(0,Math.abs(foot.x-x)-g(s).edge.block.rx),Math.max(0,z-foot.z-.07))>=.94,
      'the outer piers must protect the side of the shut leaf')
    sidePasses++
  }
  assert(sidePasses>40)
  // Any R1 static-valid pose in the new porch envelope must have the
  // small same-X retreat available even after all authored furniture mounts.
  let oldSafe=0
  for(const opened of [true,false]){
    g(s).open=opened
    for(let u=x-lensPorchHalf+.04;u<x+lensPorchHalf;u+=.08)
      for(let v=z-lensPorchSetback+.025;v<z;v+=.08){
        if(s.m.at(u,v,held.y)!==g(s).back||!s.m.clear(u,v,.29,0,held.y))continue
        const v2=z-lensPorchSetback-.01
        assert(s.m.at(u,v2,held.y)===g(s).back&&s.m.clear(u,v2,.29,0,held.y),
          'compatible old pose has no furnished retreat '+[opened,u,v])
        oldSafe++
      }
  }
  g(s).open=true;assert(oldSafe>200)
  s.d.reach(g(s).back);assert.equal(s.d.at(),tile(s,877,1));blocked(s,false,true)
  s.d.reach(cache(s));const ready=snap(s);s.j.suspend()
  for(const [id,n] of goals){s=resume(ready);after.push(measure(s,tile(s,id,n)));s.j.suspend()}
  for(let i=0;i<goals.length;i++)assert(before[i]-after[i]>25,'materially shorter real route '+goals[i]+' '+before[i]+' -> '+after[i])
  console.log(mode,'878:2 → 877:1 / 898:1 / 924:2, measured metres',before.map(n=>n.toFixed(2)).join('/'),'→',after.map(n=>n.toFixed(2)).join('/'))
}
