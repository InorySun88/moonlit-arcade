// Run from the worktree after building the single-district preview.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import * as T from '../../.qa/preview/vendor/three.js'
import {previewArea} from '../../.qa/preview/preview-area.js'
import {buildMap} from '../../.qa/preview/area.js'
import {solidKit} from '../../.qa/preview/geometry.js'
import {buildCastle} from '../../.qa/preview/castle.js'
import {lighting} from '../../.qa/preview/light.js'
import {cellarDirections as directions} from '../../.qa/preview/cellar-floor.js'
const input=file=>fs.readFileSync('dist/'+file,'utf8'),data=file=>JSON.parse(input(file))
const ctx=vm.createContext({console,structuredClone})
for(const [,src] of input('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(input(src),ctx)
globalThis.SoulGame=ctx.SoulGame
const {createJourney}=await import('../../.qa/preview/rpg.js')
const trip=createJourney(data('rules/world-map.json'),buildMap(data('area.json')),null,16)
const a=previewArea(trip.area(1)),scene=new T.Scene()
const model=buildCastle(scene,a,solidKit(data('sculta.json')),lighting(scene,{}))
const {devices,plan,views}=a.survey,center=id=>a.zones.get(id).center
console.log(a.tiles.size,'tiles',a.steps.length,'stairs',a.blocks.length,'blocks',a.arches.length,'arches')
const closed=directions(center(0))
assert.equal(closed.size,a.tiles.size)
assert.equal(closed.get(center(2)).steps,90)
assert.equal(a.zones.size,109)
assert.equal(a.steps.length,21)
assert.equal(devices.length,7)
assert.equal(a.zones.get(plan.guard.room).type,'战斗')
assert.deepEqual(a.ports.map(p=>[p.room,p.cell.v-46,p.cell.u-1,p.cell.level-1,p.nx,p.nz]),
  [[0,50,124,0,0,1],[2,30,162,-18,0,-1],[1,50,129,0,0,-1]])
const levels=new Map(),pairs=new Set()
for(const t of a.tiles.values()){
  const key=t.i*256+t.j
  const column=levels.get(key)||[]
  assert(column.every(y=>Math.abs(y-t.h)>9))
  column.push(t.h)
  levels.set(key,column)
  for(const {to} of t.links)if(t.id<to.id)pairs.add(t.id*256+to.id)
}
console.log('overlap',Array.from(levels.values()).filter(c=>c.length>1).length,
  Math.max(...Array.from(levels.values(),c=>c.length)),'links',pairs.size)

for(const {name,edge:{cell,other}} of devices){
  const d=directions(cell).get(other)
  assert(d.metres>150)
  console.log(name,d.steps,d.metres.toFixed(1))
  for(const [u,v] of [[cell,other],[other,cell]]){
    const p={x:u.x,y:u.h,z:u.z}
    a.walk(p,v.x-u.x,v.z-u.z)
    assert.equal(a.at(p.x,p.z,p.y).id,u.id)
  }
}
for(const [index,route] of plan.routes.entries()){
  let steps=0,metres=0
  for(let i=1;i<route.length;i++){
    const d=directions(center(route[i])).get(center(route[i-1]))
    steps+=d.steps;metres+=d.metres
  }
  assert.equal(steps,[112,218,200][index])
  console.log('route',steps,Math.round(metres))
}
function visibleMeshes(){
  scene.updateMatrixWorld(true)
  const all=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();all.push(o)}})
  return all
}
for(const s of a.steps){
 const along=new T.Vector3(s.dx*s.length,s.h-s.base,s.dz*s.length)
 const cam=new T.PerspectiveCamera(48,1.68,.12,1960),end=new T.Vector3(s.x,s.h+1.68,s.z)
 cam.position.copy(end).sub(along);cam.lookAt(end);cam.updateMatrixWorld()
 model.update(cam.position,.04,cam,s.base)
 const meshes=visibleMeshes()
 const dist=along.length();along.normalize()
 for(let offset of [-1.2,0,1.2]){
  const from=cam.position.clone().add(new T.Vector3(offset*s.dz,0,-offset*s.dx))
  const hits=new T.Raycaster(from,along,.02,dist-.02).intersectObjects(meshes,false)
  assert.equal(hits.length,0,'Stair obstruction '+[s.x,s.z,offset])
 }
}
for(const [id,x,y,z] of [[27,-471.2,744,-1201.35],[38,380,452,-958.74]]){
  const t=center(id),cam=new T.PerspectiveCamera(48,.45,.12,1960),target=new T.Vector3(x,y,z)
  cam.position.set(t.x,t.h+1.68,t.z)
  cam.lookAt(target);cam.updateMatrixWorld()
  model.update(cam.position,.04,cam,t.h)
  const all=visibleMeshes()
  const ray=new T.Raycaster(cam.position,target.clone().sub(cam.position).normalize(),.12)
  const hit=ray.intersectObjects(all,false)[0].point
  assert(hit.distanceTo(target)<6)
  const other=id===27?new T.Vector3(380,452,-958.74):new T.Vector3(-471.2,744,-1201.35)
  assert(Math.abs(other.project(cam).x)>1.12)
  console.log('ray',id,hit.toArray(),hit.distanceTo(target))
}
for(const aspect of [360/800,1280/760]){
  const cam=new T.PerspectiveCamera(48,aspect,.12,1960)
  let peak=0,batches=0,high
  for(const {id,center:t} of a.zones.values()){
    cam.position.set(t.x,t.h+1.68,t.z)
    for(const [yaw,pitch] of [views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
      cam.rotation.set(pitch,-yaw,0,'YXZ')
      cam.updateMatrixWorld()
      model.update(cam.position,.04,cam,t.h)
      let triangles=0,draws=0
      scene.traverseVisible(o=>{
        if(!o.isInstancedMesh||!o.count)return
        draws++
        triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
      })
      if(triangles>peak){peak=triangles;high=[id,yaw]}
      batches=Math.max(batches,draws)
    }
  }
  assert(peak>0&&peak<=450000&&batches<=200)
  console.log(aspect,peak,batches,high)
}
// Exercise the same animation callback used in the game, including off-screen resets.
const values=name=>Array.from(scene.children.find(o=>o.name.endsWith('· '+name)).instanceMatrix.array)
function tick(t,n=1){
  const pos=new T.Vector3(t.x,t.h+1.68,t.z)
  for(let i=0;i<n;i++)model.update(pos,.1)
}
for(const gate of devices){
  const t=gate.edge.cell
  tick(t)
  const h=values(gate.name)[13]
  gate.open=true
  tick(t,18)
  assert(Math.abs(values(gate.name)[13]-h-6.55)<.001)
  const d=directions(t).get(gate.edge.other)
  assert.equal(d.steps,1)
  gate.open=false
  tick(t)
  assert.equal(values(gate.name)[13],h)
}
tick(center(1))
assert(Math.abs(values('悬笼')[13]-5.1)<.001)
a.survey.liftOpen=true
tick(center(1),25)
assert.equal(values('悬笼')[13],0)
a.survey.liftOpen=false
tick(center(45))
assert(Math.abs(values('悬笼')[13]-5.1)<.001)
const arm=values('双槽锤臂')
tick(center(45))
assert.notDeepEqual(values('双槽锤臂'),arm)
devices[0].open=true
tick(center(45),8)
const stopped=values('双槽锤臂')
tick(center(45),4)
assert.deepEqual(values('双槽锤臂'),stopped)
devices[0].open=false
tick(center(45),8)
assert.notDeepEqual(values('双槽锤臂'),stopped)
devices[5].open=true
tick(center(87),20)
assert(Math.abs(values('卸压水柱')[0]-.09)<.001)
devices[5].open=false
tick(center(87))
assert.equal(values('卸压水柱')[0],1)
for(const g of devices)g.open=true
assert.equal(directions(center(2)).get(center(0)).steps,80)
let count=0
for(const t of a.tiles.values())for(const {to} of t.links){
  const p={x:t.x,y:t.h,z:t.z}
  assert(a.clear(t.x,t.z,1.2,0,t.h),'center '+t.id)
  const dx=to.x-t.x,dz=to.z-t.z
  for(let i=0;i<85;i++){
    a.walk(p,dx/85,dz/85)
    assert(a.clear(p.x,p.z,1.2,0,p.y),'clearance '+[t.id,t.i,t.j,to.id,to.i,to.j])
  }
  assert(Math.hypot(p.x-to.x,p.z-to.z,p.y-to.h)<.04,'walk '+[t.id,t.i,t.j,to.i,to.j])
  count++
}
console.log(count,'directed edges')
