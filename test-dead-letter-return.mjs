// The same walked, not fabricated, story saves as the field-post suite. The
// cache is an ordinary room treasure, not a quest flag or a gifted shortcut.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {wallDirections,wallAim} from './dist/outer-wall-plan.js'
import {drive} from './check-workshop-ruins.mjs'
import {createJourney} from './dist/rpg.js'
const read=n=>JSON.parse(readFileSync(new URL('./dist/'+n,import.meta.url)))
const data=read('area.json'),world=read('rules/world-map.json')
const latch='抽开邮袋侧闸的内闩'
const point=t=>({x:t.x,y:t.h,z:t.z})
export function checkDeadLetterReturn({key,mode,grilleSaves,assistReady},mount=()=>{}){
  const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
  function resume(raw){
    store.set(key,raw)
    const m=buildMap(data),j=createJourney(world,m,storage,221,mode)
    mount(m);assert(j.saved&&j.checkArrival(mount))
    const p=j.begin(),d=drive(j,p)
    const g=m.curtain.mailReturn
    assert.equal(g.trigger,m.zones.get(641).caches[0]);assert.equal(g.trigger.cell,2);assert.equal(g.back.cell,3)
    return {m,j,p,d,g,x:g.edge.x,z:g.edge.z}
  }
  function barrier({m,j,g,x,z},open){
    for(const side of [-1,1])for(const [u,through] of [[x,open],[g.trigger.x,false],[m.zones.get(641).cells[0].x,false]]){
      const p={x:u,y:g.trigger.h,z:z+side*1.12}
      m.walk(p,0,-side*2.24,.29,j.guardBoundary)
      assert.equal(side*(p.z-z)<-.65,through,'real walk through gate or either intact bay')
      assert.equal(p.y,g.back.h)
    }
  }
  function inside(s){s.d.reach(s.g.trigger);s.d.move(s.x,s.g.trigger.z);s.d.move(s.x,s.z+.98)}
  function snap(s){assert(s.j.save(s.p,0));return store.get(key)}
  function reward(s){return structuredClone(s.j.state.roomExploration.rooms['0:641'].events[2])}
  // The old route already reaches this chest before the cannon. Opening it
  // early is fine; even at the inside bolt neither prompt nor passage unlocks.
  let s=resume(grilleSaves.afterOpen);assert(!s.m.curtain.breach.open)
  inside(s);assert.equal(s.j.prompt(),'开启宝箱');assert(s.j.interact().ok)
  assert.equal(reward(s).status,'done');assert.notEqual(s.j.prompt(),latch)
  assert(!s.j.interact().ok);barrier(s,false);s.j.suspend()
  // Start again from an independently earned wall break, with no cache yet.
  s=resume(assistReady);assert(s.m.curtain.breach.open);assert(!s.g.open)
  s.d.reach(s.g.back);s.d.move(s.x,s.g.back.z);s.d.move(s.x,s.z-.98)
  assert.notEqual(s.j.prompt(),latch);assert(!s.g.open);barrier(s,false)
  s.d.move(s.x,s.g.back.z);s.d.move(s.g.back.x,s.g.back.z);s.d.reach(s.g.trigger)
  inside(s);assert.equal(s.j.prompt(),'开启宝箱','at the bolt, unclaimed mail cannot be skipped')
  barrier(s,false);assert(s.j.interact().ok);assert(!s.g.open,'opening the cache is not the bolt interaction')
  s.d.move(s.x,s.g.trigger.z);s.d.move(s.g.trigger.x,s.g.trigger.z)
  const paid=reward(s);assert.equal(paid.kind,'room-treasure');assert.equal(paid.status,'done')
  assert.notEqual(s.j.prompt(),latch,'not at the bolt')
  const chest=snap(s);s.j.suspend()
  s=resume(chest)
  const from=s.d.walked,steps=wallDirections(s.m,s.g.back).get(s.g.trigger).steps
  s.d.reach(s.g.back);const detour=s.d.walked-from
  s.d.move(s.x,s.g.back.z);s.d.move(s.x,s.z-.98)
  assert.notEqual(s.j.prompt(),latch,'even after claiming the chest the outside cannot open it')
  assert(!s.g.open);s.j.suspend()
  s=resume(chest);const start=s.d.walked;s.d.reach(s.m.zones.get(38).cells[0]);const holeBefore=s.d.walked-start;s.j.suspend()
  s=resume(chest);const near=s.d.walked;inside(s)
  assert.equal(s.j.prompt(),latch)
  const inv=()=>[s.j.state.gold,s.j.state.materials,s.j.state.potions,s.j.state.items.length,s.j.state.metrics.kills]
  const inventory=inv(),doors={...s.j.state.roomExploration.wallDoors}
  const opened=s.j.interact();assert(opened.ok);assert.match(opened.event.en,/old field post/);assert.match(opened.event.text,/旧军邮站/);assert(s.g.open);assert.deepEqual(inv(),inventory)
  assert.deepEqual({...s.j.state.roomExploration.wallDoors},{...doors,[s.g.key]:true})
  assert.notEqual(s.j.prompt(),latch);assert(!s.j.interact().ok);assert.deepEqual(reward(s),paid)
  assert.equal(wallDirections(s.m,s.g.back).get(s.g.trigger).steps,1)
  assert.equal(wallAim(point(s.g.trigger),s.g.trigger,s.g.back).x,s.x)
  barrier(s,true)
  s.d.move(s.x,s.z-.98);s.d.reach(s.g.back);s.d.move(s.x,s.g.back.z);s.d.move(s.g.back.x,s.g.back.z)
  const direct=s.d.walked-near;assert.equal(s.d.at(),s.g.back)
  s.d.reach(s.m.zones.get(38).cells[0]);const holeAfter=s.d.walked-near
  assert(steps>=8&&direct<detour*.25&&holeAfter<holeBefore*.45,'shortens actual ground routes, not just the graph')
  s.d.reach(s.g.back);s.d.move(s.x,s.g.back.z);s.d.move(s.x,s.z+.02)
  const p={...s.p},threshold=snap(s);s.j.suspend()
  s=resume(threshold);assert(s.g.open);assert(Math.hypot(s.p.x-p.x,s.p.y-p.y,s.p.z-p.z)<.001,'exact saved doorway pose')
  s.d.move(s.x,s.g.trigger.z);s.d.move(s.g.trigger.x,s.g.trigger.z)
  assert.equal(s.d.at(),s.g.trigger);assert(!s.j.unopened(s.g.trigger));assert.deepEqual(reward(s),paid);s.j.suspend()
  console.log(mode,'dead-letter chest → post',steps,'→ 1 edges;',detour.toFixed(2),'→',direct.toFixed(2),'m; chest → breach',holeBefore.toFixed(2),'→',holeAfter.toFixed(2),'m')
}
