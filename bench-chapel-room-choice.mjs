// Node 24+, repository root: node bench-chapel-room-choice.mjs [rounds=31]
// Start at the actual Chapel entrance. Times route choice only, not FPS, DOM or painting.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {buildMap} from './dist/area.js'
import {cellarDirections,chapelWalk} from './dist/cellar-floor.js'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInThisContext(read(src),{filename:src})
const {createJourney}=await import('./dist/rpg.js')
const saves=new Map(),storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221)
trip.begin()
const pos=t=>({x:t.x,y:t.h,z:t.z}),gate=trip.map.curtain.gate
trip.enter(pos(gate.trigger),0);assert(trip.interact().ok&&gate.open)
for(const id of [1,2]){
  const old=trip.map,p=old.ports.find(p=>p.to===id),next=trip.area(id)
  trip.enter(pos(p.cell),0);assert.equal(trip.passage(),p)
  const back=next.ports.find(q=>q.to===old.area.id&&q.room===p.dest&&q.dest===p.room)
  assert(trip.travel(id,pos(back.cell),back.yaw+Math.PI).ok)
}
const area=trip.map,here=area.at(trip.place.x,trip.place.z,trip.place.y)
const target=id=>area.ports.find(p=>p.room===id)?.cell||area.zones.get(id).center
const rooms=[0,2,7,24,44,51,66,71,87,98,104,111,114,117,127]
const flags=[...area.chapel.devices,...area.chapel.mirrors.flatMap(m=>[m,m.ladder])]
function trace(actual,reference,t){
  let count=0
  while(t){
    const a=actual.get(t),b=reference.get(t)
    assert(a?.to===b?.to&&a?.metres===b?.metres&&a?.steps===b?.steps,'changed predecessor, distance or step count')
    if(!b?.to)break
    t=b.to;assert(++count<reference.size,'route cycle')
  }
}
for(const mask of [0,1,2,4,8,16,32,64,127,85,42]){
  flags.forEach((g,i)=>g.open=!!(mask>>i&1))
  for(const id of rooms){
    const t=target(id),full=cellarDirections(t),walk=chapelWalk(t)
    trace(walk,full,here)
    for(const m of area.chapel.mirrors)for(const endpoint of [m.origin,m.landing,m.ladder.foot,m.ladder.trigger])trace(walk,full,endpoint)
    for(const diverted of rooms)trace(walk,full,target(diverted))
    const order=walk[Symbol.iterator]()
    for(const [tile,p] of full){
      const row=order.next().value
      assert(row[0]===tile&&row[1].to===p.to&&row[1].metres===p.metres&&row[1].steps===p.steps)
    }
    assert(order.next().done)
  }
}
// Equal costs (newest first), a superseded relaxation, a free mirror, and an unreachable tile.
const nodes=Array.from({length:6},()=>({links:[]}))
for(const [i,j,length] of [[0,1,9],[0,2,2],[0,3,2],[2,1,4],[3,1,4],[2,4,0],[3,4,0],[4,1,1]]){
  nodes[i].links.push({to:nodes[j],length});nodes[j].links.push({to:nodes[i],length})
}
for(const t of nodes){
  const full=cellarDirections(t),lazy=chapelWalk(t)
  for(const n of nodes.toReversed()){assert.equal(lazy.has(n),full.has(n));trace(lazy,full,n)}
  assert.equal(lazy.get(undefined),undefined)
}
flags.forEach(g=>g.open=false)
const rounds=Number(process.argv[2]||31);assert(Number.isSafeInteger(rounds)&&rounds>0)
const mid=a=>a.toSorted((a,b)=>a-b)[a.length>>1].toFixed(3)
for(const id of [2,24,66,98,104,117]){
  const t=target(id),samples=[[],[]],deviations=[[],[]]
  for(let i=-5;i<rounds;i++)for(const k of i%2?[1,0]:[0,1]){
    const start=performance.now(),route=k?chapelWalk(t):cellarDirections(t),p=route.get(here),stop=performance.now()
    assert(p?.to)
    const side=here.links.find(e=>(!e.gate||e.gate.open)&&e.to!==p.to)?.to
    assert(side)
    const a=performance.now(),step=route.get(side),b=performance.now();assert(step)
    if(i>=0){samples[k].push(stop-start);deviations[k].push(b-a)}
  }
  console.log('room',id,'choice ms (eager, lazy)',samples.map(mid),'off-route neighbour ms',deviations.map(mid))
}
