// Start at a walked, earned workshop save. All positive route changes go
// through game movement/walkRisk/fieldContact and the real interaction path.
import assert from 'node:assert/strict'
import {fallPose} from './dist/workshop-ruins-paths.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {avenueSurvey} from './dist/avenue-map.js'
export function checkDiningReturn(mode,raw,resume,saveEvidence=()=>{}){
  const valve='转动回流阀 · 餐室检修闸卸压',bolt='从餐室内侧抽开检修闸'
  const w=s=>s.m.curtain,g=s=>w(s).diningReturn
  const t=(s,n,c)=>s.m.zones.get(n).cells.find(t=>t.cell===c)
  const snap=(s,yaw=0)=>{assert(s.j.save(s.p,yaw));return s.bytes()}
  const next=(s,raw,cold=false)=>{s.j.suspend();return resume(raw,cold)}
  const near=(s,dining=true,dx=1.43)=>{
    const h=g(s),x=h.edge.x+(dining?-dx:dx),z=h.edge.z
    s.d.reach(dining?h.trigger:h.back)
    s.d.move(s.d.at().x,z);s.d.move(x,z)
  }
  const checkDoors=(s,open)=>{
    const h=g(s),{x,z,base:y}=h.edge
    for(const side of [-1,1])for(const gap of [-.25,0,.25,side*1.12]){
      const p={x:x+1.65*side,y,z:z+gap}
      assert(s.m.clear(p.x,p.z,.29,0,y))
      s.m.walk(p,-3.3*side,0,.29,s.j.guardBoundary)
      if(open&&Math.abs(gap)<.3)assert((p.x-x)*side<-.8,'clear span was not traversable')
      else if(!open)assert((p.x-x)*side>=1.24-1e-6,'skinned body entered the lowered leaf')
      else assert((p.x-x)*side>.28,'stone jamb leaked')
    }
  }
  function oldAtlas(s,shown){
    const curtain=w(s),txt=(en,zh)=>zh
    const without={...s.m,curtain:{...curtain,seals:curtain.seals.filter(g=>g!==curtain.oldDiningValve)}}
    assert.equal(avenueSurvey(s.m,913,txt,new Set())!==avenueSurvey(without,913,txt,new Set()),shown,
      'the old grate must not suggest an unlock in a new save, but stays visible in its earned atlas')
  }
  const priorWallPose=(s,bytes,inside)=>{
    // Both of these actual old, furnished-wall foot positions were legal.
    // Only move away from the new leaf; keep the room, height, view and state.
    const old=JSON.parse(bytes),h=g(s),original={...old.place,x:h.edge.x+(inside?-.82:.82)}
    old.place=original
    const out=next(s,JSON.stringify(old)),d=out.p.x-original.x
    assert.equal(out.d.at(),inside?g(out).trigger:g(out).back)
    assert(d*(inside?-1:1)>.4&&Math.abs(d)<.5&&!g(out).open)
    assert.equal(out.p.y,original.y);assert.equal(out.p.z,original.z)
    assert.equal(out.p.yaw,original.yaw)
    return out
  }
  const progress=s=>s.j.state.roomExploration.diningRoute||0
  const observe=s=>structuredClone([s.j.state.worldState?.receipts,s.j.state.roomExploration.outerWorkshopStory,
    s.j.state.bosses,s.j.state.gold,s.j.state.items,s.j.state.materials,s.j.state.rng,
    s.j.state.roomExploration.fieldRisk,w(s).clock.open,w(s).tree.open,
    w(s).lensReturn.open,w(s).ruins.cart.open])
  const distance=(s,a,b)=>{
    const A=t(s,...a),B=t(s,...b);s.d.reach(A);s.d.move(A.x,A.z)
    const start=s.d.walked;s.d.reach(B)
    return +(s.d.walked-start).toFixed(2)
  }
  let s=resume(raw),h=g(s)
  assert.deepEqual([h.trigger,h.back,w(s).diningValve.trigger],[t(s,910,6),t(s,907,3),t(s,913,1)])
  assert(Math.abs(h.edge.x-72.2)<.001&&Math.abs(h.edge.z+400.28)<.001&&Math.abs(h.edge.block.rz*2-1.50)<.001)
  assert.equal(h.drop.from,t(s,940,4));assert.equal(h.drop.to,h.trigger)
  assert(!h.open&&!w(s).diningValve.open&&!w(s).oldDiningValve.open);oldAtlas(s,false)
  // A first visit and even the old altar room receipt are not a trip over the beam.
  near(s);checkDoors(s,false);assert.notEqual(s.j.prompt(),bolt);assert.equal(progress(s),0)
  const inside=snap(s,Math.PI/2);saveEvidence('legacy-inside',inside)
  s=priorWallPose(s,inside,true);assert.equal(s.d.at(),g(s).trigger);assert(!g(s).open)
  // Historically earned valve receipt, but no new route. Continue must keep
  // the old portal for a save in its opening, never grant the new shortcut.
  s=next(s,raw);s.d.reach(w(s).diningValve.trigger)
  const atValve=snap(s),old=JSON.parse(atValve);old.state.roomExploration.wallDoors['913-907']=true
  const legacy=next(s,JSON.stringify(old)),former=w(legacy).oldDiningValve
  assert(former.open&&w(legacy).diningValve.open&&!g(legacy).open&&progress(legacy)===0);oldAtlas(legacy,true)
  legacy.d.reach(former.trigger);legacy.d.move(former.edge.x,former.edge.z)
  const oldFeet={...legacy.p},aperture=snap(legacy);s=next(legacy,aperture)
  assert(Math.hypot(s.p.x-oldFeet.x,s.p.y-oldFeet.y,s.p.z-oldFeet.z)<.005)
  assert(w(s).oldDiningValve.open&&!g(s).open&&!w(s).lensReturn.open)
  const oldDistances=[distance(s,[913,1],[910,5])]
  // Before the initial guard/side door, the original drop effectively commits
  // you to the lower circuit. Never teleport back for the second comparison.
  s=next(s,aperture);oldDistances.push(distance(s,[907,3],[910,6]))
  s=next(s,atValve);near(s,false);assert(!g(s).open&&s.j.prompt()!==bolt)
  s.d.reach(w(s).diningValve.trigger);assert.equal(s.j.prompt(),valve)
  const prior=observe(s);assert(s.j.interact().cut);assert.deepEqual(observe(s),prior)
  assert(w(s).diningValve.open&&!w(s).oldDiningValve.open&&!g(s).open&&progress(s)===0)
  near(s,false);checkDoors(s,false);assert.notEqual(s.j.prompt(),bolt)
  const onlyValve=snap(s,-Math.PI/2);saveEvidence('outer-locked',onlyValve)
  s=priorWallPose(s,onlyValve,false)
  // Merely entering either endpoint of the staircase, even by a supported
  // transfer to the right room, must never award traversal.
  // An older/partial tool save with a free-standing door bit is not valid
  // either. Do not accidentally turn it into an unlocked return on Continue.
  const stale=JSON.parse(onlyValve)
  stale.state.roomExploration.wallDoors.diningReturn=true
  const stray=next(s,JSON.stringify(stale));assert(!g(stray).open&&progress(stray)===0)
  assert(!stray.j.state.roomExploration.wallDoors.diningReturn)
  const neg=next(stray,onlyValve),F=g(neg).flight,D=g(neg).drop
  for(const q of [F.low,F.high,D.from]){
    neg.j.enter({x:q.x,y:q.h,z:q.z},0,true);assert.equal(progress(neg),0)
  }
  neg.j.enter(fallPose(D,1),0,true);assert.equal(progress(neg),0)
  assert.notEqual(neg.j.prompt(),bolt);assert(!g(neg).open);s=next(neg,onlyValve)
  s.d.reach(g(s).flight.low);s.d.reach(g(s).flight.high)
  assert.equal(progress(s),2,'did not finish the original climbing beam')
  s.d.reach(g(s).drop.from);assert.notEqual(s.j.prompt(),bolt)
  const onTop=snap(s);s=next(s,onTop);assert.equal(progress(s),2);h=g(s)
  const unarmed=next(s,onTop)
  unarmed.j.enter(fallPose(g(unarmed).drop,1),0)
  assert.equal(progress(unarmed),2,'teleport without E was counted as a drop');s=next(unarmed,onTop);h=g(s)
  s.d.reach(h.trigger);assert.equal(progress(s),3,'original one-way drop not completed')
  assert(!h.open&&s.j.prompt()!==bolt,'landing must not implicitly open the hatch')
  near(s);assert.equal(s.j.prompt(),bolt)
  const closed=snap(s,Math.PI/2);saveEvidence('inside-bolt',closed)
  s=next(s,closed);assert.equal(s.j.prompt(),bolt)
  const before=observe(s),doors={...s.j.state.roomExploration.wallDoors}
  assert(s.j.interact().cut&&g(s).open);assert.deepEqual(observe(s),before)
  assert.deepEqual({...s.j.state.roomExploration.wallDoors},{...doors,diningReturn:true})
  const open=snap(s,Math.PI/2);saveEvidence('inside-open',open);s=next(s,open,true)
  assert(w(s).diningValve.open&&g(s).open&&!w(s).oldDiningValve.open)
  checkDoors(s,true)
  assert.equal(wallDirections(s.m,g(s).trigger).get(g(s).back)?.steps,1)
  assert.equal(wallDirections(s.m,g(s).back).get(g(s).trigger)?.steps,1)
  near(s);s.d.move(g(s).edge.x,g(s).edge.z);const pose={...s.p};s=next(s,snap(s,Math.PI/2),true)
  assert(Math.hypot(s.p.x-pose.x,s.p.y-pose.y,s.p.z-pose.z)<.005&&g(s).open,'Continue in new throat')
  near(s,false);saveEvidence('outer-open',snap(s,-Math.PI/2));near(s)
  const fresh=[distance(s,[913,1],[910,5]),distance(s,[907,3],[910,6]),distance(s,[910,5],[913,1])]
  assert(oldDistances[0]>170&&fresh[0]<56&&oldDistances[0]-fresh[0]>120,JSON.stringify({oldDistances,fresh}))
  assert(oldDistances[1]>150&&fresh[1]>12&&fresh[1]<13&&fresh[2]<56)
  console.log(mode,'dining shutter: old valve OPEN vs new passage, measured ground metres',oldDistances,'→',fresh,'(last: reverse to 913); real beam, original drop, cold Continue, both sides and intact jambs checked')
  s.j.suspend()
}
