// Historical pre-ruins map contract; current runtime is separately checked by check-workshop-ruins.mjs.
// Room IDs are the authored event/save IDs. No test map or substitute geometry.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {buildMap} from './dist/area.js'
import {wallDirections,wallGuide} from './dist/outer-wall-plan.js'
import {syncObservatory,retainObservatoryPassage} from './dist/observatory-walk.js'

const map=buildMap({...JSON.parse(fs.readFileSync(new URL('./dist/area.json',import.meta.url))),ruinedWorkshops:false})
const w=map.curtain,point=t=>({x:t.x,y:t.h,z:t.z}),zh=(_,s)=>s
const table=[
  // from, destination, tile steps, numbered interior rooms, same-layer landmarks
  [495,91,40,18,[967,973,980,988,983,968]],
  [91,90,29,16,[937,953,948,950,942,940,933]],
  [90,89,46,21,[912,902,907,929,925,917,915]],
  [89,92,32,16,[879,882,870,881,885,890,892,894]]
]
const inside=(id,i)=>id>=960-i*30&&id<=989-i*30
const traversal=(start,goal)=>{
  const way=wallDirections(map,goal),cells=[]
  for(let t=start;t;t=way.get(t)?.to)cells.push(t)
  assert.equal(cells.at(-1),goal)
  return cells
}
const testWalk=(a,b)=>{
  const p=point(a)
  for(let t=0;t<80;t++)map.walk(p,(b.x-a.x)/80,(b.z-a.z)/80)
  assert(Math.hypot(p.x-b.x,p.z-b.z,p.y-b.h)<.04,'Motion blocked: '+a.id+'→'+b.id)
}
for(const [i,[source,dest,steps,rooms,marks]] of table.entries()){
  const start=map.zones.get(source).cells[0],end=dest===92?w.clock.trigger:map.zones.get(dest).cells[0]
  // Metadata must be exactly the union of equal-shortest first approaches.
  // A side cell in the very same room must not inherit the corridor discount.
  const ds=wallDirections(map,start),dg=wallDirections(map,end)
  const floorTiles=[...map.zones.values()].filter(z=>inside(z.id,i)).flatMap(z=>z.cells)
  assert(floorTiles.length>40)
  for(const t of floorTiles)assert.equal(!!t.workshopPace,
    ds.get(t)?.steps+dg.get(t)?.steps===steps,'approach mask '+t.id+'/'+t.cell)
  const pace=floorTiles.find(t=>t.workshopPace).workshopPace
  assert.equal(pace.scale,[5/32,3/20,3/36,9/21][i])
  const state=(visited={},wallDoors={})=>({visited,roomExploration:{wallDoors}})
  assert(!pace.complete(state({['0:'+w.observatory[i].finish]:true})))
  for(const d of w.observatory[i].shutters)assert(!pace.complete(state({},{[d.key]:true})))
  for(const [k,id] of [91,90,89,92].entries())assert.equal(pace.complete(state({['0:'+id]:true})),k>=i)
  assert(pace.complete(state({},{[w.clock.key]:true})))
  const path=traversal(start,end),walked=new Set(path.filter(t=>inside(t.id,i)).map(t=>t.id))
  assert.equal(path.length-1,steps)
  assert.equal(walked.size,rooms)
  assert(marks.every(id=>walked.has(id)))
  for(const [j,b] of path.slice(1).entries()){
    const a=path[j]
    testWalk(a,b)
    if(a.id!==b.id&&(inside(a.id,i)||[89,90,91,495].includes(a.id))){
      // At an equal-cost fork the guidance can name another equally short
      // route to the *main gate*, never a blocked door or a closed shutter.
      const actual=wallDirections(map,w.clock.trigger).get(a)?.to
      if(actual?.id!==a.id)assert(wallGuide(w,a.id,true,true,zh,true,a).includes(actual.zone.name))
    }
  }
  const g=w.observatory[i]
  assert(g.shutters.every(r=>!r.open&&r.edge.gate===r))
  for(const d of g.shutters){
    const {x,z,base}=d.edge
    assert(!map.clear(x,z,.29,0,base),'old crossing still collision-free before first approach')
  }
  // Even with every OTHER old side-bolt already open there is no downstairs
  // shortcut across a new floor. The actual first trip can only be as short.
  const old=w.seals.filter(s=>inside(s.trigger.id,i))
  old.forEach(s=>s.open=true)
  const best=traversal(start,end),interior=new Set(best.filter(t=>inside(t.id,i)).map(t=>t.id))
  assert(interior.size>=12,'pre-opened side bolts bypassed most of floor '+(4-i)+': '+interior.size)
  old.forEach(s=>s.open=false)
  const blank={visited:{},roomExploration:{}},migrated={visited:{['0:'+dest]:true},roomExploration:{}}
  syncObservatory(w,{visited:{['0:'+g.finish]:true},roomExploration:{}})
  assert(g.shutters.every(r=>r.open))
  assert(w.observatory.slice(i+1).every(c=>c.shutters.every(r=>!r.open)),'do not skip a lower unvisited floor')
  // An ordinary side bolt should still cut a real detour, even after these
  // grilles have risen. In particular, preserve the old laurel postern.
  for(const bolt of old){
    const walkAround=wallDirections(map,bolt.trigger).get(bolt.back)
    assert(!walkAround||walkAround.steps>=7,bolt.name+' no longer saves meaningful travel')
  }
  syncObservatory(w,blank)
  syncObservatory(w,migrated)
  assert(g.shutters.every(r=>r.open))
  for(const d of g.shutters){
    const {x,z,base}=d.edge
    assert(map.clear(x,z,.29,0,base),'return aperture did not open')
  }
  syncObservatory(w,blank)
  const d=g.shutters[0],e=d.edge,who={zone:0,node:e.cell.id,visited:{},roomExploration:{}},p={x:e.x,z:e.z,y:e.base}
  retainObservatoryPassage(w,who,{...p,y:p.y+9})
  retainObservatoryPassage(w,who,{...p,x:p.x+30})
  assert(!who.roomExploration.wallDoors)
  retainObservatoryPassage(w,who,p)
  assert.deepEqual(who.roomExploration.wallDoors,{[d.key]:true})
  syncObservatory(w,who)
  assert(d.open&&g.shutters.filter(d=>d.open).length===1,'legacy threshold should not grant an entire floor')
  syncObservatory(w,blank)
}
syncObservatory(w,{visited:{},roomExploration:{wallDoors:{'92-26':true}}})
assert(w.observatory.every(c=>c.shutters.every(g=>g.open)),'old open front should not force any floor to repeat')
assert(!w.tree.open&&!w.clock.open&&!w.cooper.open,'compatibility must not operate any existing doors')
console.log('Observatory descent: 4 complete circuits, optional side bolts, real barriers, far-side returns and precise v7 doorway retention passed.')
