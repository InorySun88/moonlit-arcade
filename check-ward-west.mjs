import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {rise} from './dist/tower.js'
import {lighting} from './dist/light.js'
import {solidKit} from './dist/geometry.js'
import {wallFittings} from './dist/outer-fittings.js'
import {plan,buildWing} from './dist/ward-west.js'

const json=file=>JSON.parse(readFileSync(new URL('./dist/'+file,import.meta.url)))
const layout=buildMap(json('area.json'))
const ids=plan.rooms.map(r=>r[0])
assert.deepEqual(ids,Array.from({length:144},(_,i)=>600+i))
for(const i of [1,8])assert.equal(new Set(plan.rooms.map(r=>r[i])).size,144)
const west=ids.flatMap(id=>layout.zones.get(id).cells)
assert(west.every(t=>t.u<=49&&t.v<=43&&t.h===(t.id<663?0:-2*rise)))
assert(west.some(t=>t.above)&&west.some(t=>t.overpass))
const links=new Map([...west,...[13,18,38].flatMap(id=>layout.zones.get(id).cells)].map(t=>[t,[]]))
for(const t of links.keys()){
  for(const s of t.zone.cells)if(Math.abs(s.u-t.u)+Math.abs(s.v-t.v)===1)links.get(t).push(s)
  assert((t.steps?.length||0)<=1)
  if(t.steps)assert(t.id===18&&t!==t.zone.cells[0]||['楼梯','通道'].includes(t.zone.type),t.zone.name)
}
const pair=(a,b)=>[Math.min(a,b),Math.max(a,b)].join('/')
const expected=new Set(plan.doors.map(([a,b])=>pair(a,b)))
assert.equal(expected.size,plan.doors.length)
for(const {cell:a,other:b,stair} of layout.arches){
  if(!ids.includes(a.id)&&!ids.includes(b.id))continue
  assert(expected.delete(pair(a.id,b.id)))
  assert.equal(Math.abs(a.h-b.h),stair?rise:0)
  links.get(a).push(b)
  links.get(b).push(a)
}
assert(!expected.size)
for(const id of ids){
  const count=plan.doors.filter(p=>p.includes(id)).length
  if(count<2&&!plan.shortcuts.some(([a,b])=>a===id||b===id))assert.equal(layout.zones.get(id).type,'宝箱')
}

const parts={layout,kit:solidKit(json('sculta.json')),m:lighting(new T.Scene(),{}).surfaces,
  cube:new T.BoxGeometry(),drum:new T.CylinderGeometry(),cap:new T.ConeGeometry(),
  plane:new T.PlaneGeometry(),disc:new T.CircleGeometry(),ring:new T.TorusGeometry(1,.029),lanterns:[],
  put(g,m,x,y,z,w,h,d,tint,ry=0,rx=0,rz=0){
    assert(m&&g)
    g.computeBoundingBox()
    const box=g.boundingBox.clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),
      new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d)))
    const room=layout.at(x,z,box.min.y<0?-2*rise:0).zone
    assert(box.min.y>=room.height-.01&&box.max.y<=room.height+9.61,room.name)
    for(const a of [box.min,box.max])for(const b of [box.min,box.max])
      assert.equal(layout.at(a.x,b.z,room.height)?.id,room.id)
  }}
const fit=wallFittings(parts)
for(const key of new Set(Object.values(plan.decor).flat()))assert(fit(key).meshes.length)
buildWing(parts)
layout.index()
function cross(a,b){
  const pos={x:a.x,z:a.z,y:layout.floor(a.x,a.z,false,a.h)}
  layout.walk(pos,b.x-a.x,b.z-a.z,.35)
  assert(Math.hypot(pos.x-b.x,pos.z-b.z,pos.y-layout.floor(b.x,b.z,false,b.h))<.001,pair(a.id,b.id))
}
layout.curtain.winch.open=layout.curtain.breach.open=true
// This geometry audit traverses both directions of the entire late-game wing.
for(const g of layout.curtain.tideSeals)g.open=true
for(const [a,next] of links)for(const b of next)cross(a,b)
function distances(t){
  const d=new Map([[t,0]])
  for(const [a,n] of d)for(const b of links.get(a))if(!d.has(b))d.set(b,n+1)
  return d
}
const from=new Map([...distances(layout.zones.get(13).cells[0]),...distances(layout.zones.get(18).cells[0])])
assert.equal(from.size,links.size)
const rests=west.filter(t=>t.zone.type==='休息'&&t.zone.cells[0]===t).map(distances)
const refuge=Math.max(...west.map(t=>Math.min(...rests.map(r=>r.get(t)??Infinity))))
assert(Math.max(...from.values())<=35)
assert(refuge<=12)
const lengths=[]
for(const [a,b] of plan.shortcuts){
  const edges=layout.walls.filter(e=>e.other&&pair(e.cell.id,e.other.id)===pair(a,b))
  assert.equal(edges.length,1)
  const {cell,other,block}=edges[0],s=cell.id===a?cell:other,t=s===cell?other:cell
  assert(s.h===t.h&&!s.steps&&!t.steps&&from.get(s)>from.get(t))
  const d=distances(s)
  assert(d.get(t)>=7)
  lengths.push(d.get(t))
  assert(rests.some(r=>r.get(s)<=4))
  const pos={x:s.x,z:s.z,y:s.h}
  layout.walk(pos,t.x-s.x,t.z-s.z)
  assert.equal(layout.at(pos.x,pos.z,pos.y).id,a)
  block.gate??={open:false}
  block.gate.open=true
  cross(s,t)
  cross(t,s)
  block.gate.open=false
}
console.log('West wing:',ids.length,'rooms,',west.length,'tiles,',plan.doors.length,'doors, longest approach',
  Math.max(...from.values()),'tiles, furthest shrine',refuge,'tiles, shortcut detours',lengths)
