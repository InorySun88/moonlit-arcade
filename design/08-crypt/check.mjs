import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {buildMap} from '../../.qa/preview/area.js'
const input=file=>fs.readFileSync('dist/'+file,'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of input('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(input(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {createJourney}=await import('../../.qa/preview/rpg.js')
const map=buildMap(JSON.parse(input('area.json'))),world=JSON.parse(input('rules/world-map.json'))
const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const newRun=(seed=782347,memory=storage)=>createJourney(world,map,memory,seed)
import {previewArea} from '../../.qa/preview/preview-area.js'
import {cellarDirections} from '../../.qa/preview/cellar-floor.js'
import {solidKit} from '../../.qa/preview/geometry.js'
import {lighting} from '../../.qa/preview/light.js'
import * as T from '../../.qa/preview/vendor/three.js'
import {buildCastle} from '../../.qa/preview/castle.js'
import {towerSite} from '../../.qa/preview/avenue-plan.js'
const a=previewArea(newRun().area(1)),scene=new T.Scene(),kit=solidKit(JSON.parse(input('sculta.json')))
console.log('tower',towerSite(a.avenue,true))
const b=buildCastle(scene,a,kit,lighting(scene,{}))
const d=cellarDirections(a.ports[0].cell)
assert.equal(d.size,a.tiles.size)
assert.deepEqual([a.zones.size,a.tiles.size,a.steps.length,a.survey.devices.length],[112,11448,19,7])
const plan=a.survey.plan
assert.deepEqual(a.ports.map(({cell:t,nx,nz})=>[t.id,t.v-46,t.u-1,-t.b,nx,nz]),plan.ports)
assert.equal(a.zones.get(plan.guard.room).type,'战斗')
const columns=new Map(),pairs=new Set()
for(const z of a.zones.values()){
 const reached=new Set([z.center])
 for(const t of reached){
   const key=t.i+256*t.j
   columns.set(key,(columns.get(key)||0)+1)
   for(const {to} of t.links){
     if(t.id===to.id)reached.add(to)
     else if(t.id<to.id)pairs.add(t.id*256+to.id)
   }
 }
 assert(!z.center.step&&reached.size===z.cells.length,z.name)
}
assert.equal(pairs.size,186)
assert.equal([...columns.values()].filter(n=>n>1).length,3385)
assert.equal(Math.max(...columns.values()),4)
const routes=plan.routes.map(ids=>{
 let steps=0
 for(let i=1;i<ids.length;i++){
   const go=cellarDirections(a.zones.get(ids[i]).center)
   steps+=go.get(a.zones.get(ids[i-1]).center).steps
 }
 return steps
})
assert.deepEqual(routes,[122,222,242])
console.log('routes',routes)

for(const {trigger,edge:e} of a.survey.devices){
 assert(d.has(trigger))
 const p={x:e.cell.x,y:e.h,z:e.cell.z}
 a.walk(p,e.other.x-p.x,e.other.z-p.z)
 assert.equal(a.at(p.x,p.z,p.y),e.cell)
 const detour=cellarDirections(e.cell).get(e.other)
 assert(detour.metres>7.6)
 console.log(e.gate.name,detour.metres.toFixed(2))
}
for(const aspect of [.45,1280/760]){
 const cam=new T.PerspectiveCamera(48,aspect,.12,1960)
 let peak=0,count=0,who
 for(const {id,center:t} of a.zones.values()){
   cam.position.set(t.x,t.h+1.68,t.z)
   for(const [yaw,pitch] of [a.survey.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
     cam.rotation.set(pitch,-yaw,0,'YXZ')
     cam.updateMatrixWorld()
     b.update(cam.position,.04,cam,t.h)
     let triangles=0,draws=0
     scene.traverseVisible(o=>{
       if(!o.isInstancedMesh||!o.count)return
       draws++
       triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
     })
     if(triangles>peak){peak=triangles;who=id}
     count=Math.max(draws,count)
   }
 }
 assert(peak>0&&peak<=450000&&count<=200)
 console.log(aspect,peak,count,who)
}
for(const coords of [[-471.2,744,-1274.65],[-471.2,1007,-1238]]){
 const c=a.zones.get(35).center,cam=new T.PerspectiveCamera(48,.45,.12,1960),target=new T.Vector3(...coords)
 cam.position.set(c.x,c.h+1.68,c.z);cam.lookAt(target);cam.updateMatrixWorld();b.update(cam.position,.1,cam,c.h)
 scene.updateMatrixWorld(true)
 const meshes=[]
 scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();meshes.push(o)}})
 const hit=new T.Raycaster(cam.position,target.clone().sub(cam.position).normalize(),.12).intersectObjects(meshes,false)[0]
 assert(hit&&hit.point.distanceTo(target)<2)
 console.log('sightline',hit?.point,hit?.point.distanceTo(target))
}
let links=0
for(const g of a.survey.devices)g.open=true
for(const t of a.tiles.values())for(const {to} of t.links){
 const p={x:t.x,y:t.h,z:t.z}
 for(const sign of [-1,1])for(let i=0;i<=10;i++){
   const x=t.x+(to.x-t.x)*i/20+sign*1.2*Math.sign(to.z-t.z)
   const z=t.z+(to.z-t.z)*i/20+sign*1.2*Math.sign(to.x-t.x)
   assert(a.clear(x,z,0,0,t.h+(to.h-t.h)*i/20),'clearance '+[t.id,t.i,t.j,to.i,to.j])
 }
 a.walk(p,to.x-p.x,to.z-p.z)
 assert(Math.hypot(p.x-to.x,p.z-to.z,p.y-to.h)<.01,'walk '+[t.id,t.i,t.j,to.id,to.i,to.j])
 links++
}
console.log('walked',links)
assert.equal(links,41036)
const matrix=o=>new T.Matrix4().fromArray(o.instanceMatrix.array)
for(const gate of a.survey.devices){
 const {edge:e}=gate
 const pos=new T.Vector3(e.x,e.h,e.z)
 const actors=scene.children.filter(o=>o.name.endsWith('· '+gate.name))
 assert(actors.length)
 gate.open=false
 b.update(pos,0)
 const start=actors.map(matrix)
 gate.open=true
 b.update(pos,1.6)
 assert(actors.some((o,i)=>matrix(o).elements[13]-start[i].elements[13]>6))
 assert.equal(cellarDirections(e.cell).get(e.other).steps,1)
}
for(const [name,room,index,axis,drop] of [['王椁倒冠',6,0,13,5.8],['冥河渡船',78,5,14,14]]){
 const o=scene.children.find(o=>o.name.endsWith(name)),g=a.survey.devices[index]
 const {x,h,z}=a.zones.get(room).center,pos=new T.Vector3(x,h,z)
 g.open=false
 b.update(pos,0)
 const start=matrix(o).elements[axis]
 g.open=true
 b.update(pos,5)
 assert(Math.abs(start-matrix(o).elements[axis]-drop)<.001,name)
}
