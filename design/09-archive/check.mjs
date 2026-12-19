// Run from the repository root. --preview uses the isolated district harness.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import * as plan from '../../dist/archive-plan.js'
const preview=process.argv.includes('--preview')
const root=new URL(preview?'../../.qa/preview/':'../../dist/',import.meta.url)
const load=name=>import(new URL(name+'.js',root))
const read=name=>fs.readFileSync(new URL(name,root),'utf8')
const data=name=>JSON.parse(read(name+'.json'))
const context=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),context)
globalThis.SoulGame=context.SoulGame
const {createJourney}=await load('rpg'),{buildMap}=await load('area')
const {cellarDirections}=await load('cellar-floor')
const {buildCastle}=await load('castle'),{solidKit}=await load('geometry'),{lighting}=await load('light')
const trip=createJourney(data('rules/world-map'),buildMap(data('area')),null,16)
const a=preview?(await load('preview-area')).previewArea(trip.area(1)):trip.area(3)
assert(a.archive&&a.archive===a.survey,'Requires the shared district runtime or --preview')
const T=await load('vendor/three'),scene=new T.Scene()
const castle=buildCastle(scene,a,solidKit(data('sculta')),lighting(scene,{}))
const c=id=>a.zones.get(id).center
assert.equal(a.zones.size,109)
assert.equal(a.tiles.size,10325)
assert.equal(a.steps.length,20)
assert.deepEqual(a.ports.map(({cell:t,nx,nz})=>[t.id,t.v-46,t.u-1,-t.b,nx,nz]),plan.ports)
assert.equal(a.survey.devices.length,7)
assert.equal(cellarDirections(c(10)).size,a.tiles.size)
for(const z of a.zones.values()){
  assert(!z.center.step)
  const seen=new Set([z.center])
  for(const t of seen)for(const {to} of t.links)if(to.zone===z)seen.add(to)
  assert.equal(seen.size,z.cells.length,z.name)
}
const lengths=plan.routes.map(path=>path.slice(1).reduce((sum,id,k)=>
  sum+cellarDirections(c(id)).get(c(path[k])).steps,0))
assert.deepEqual(lengths,[85,181,243])
for(const {name,edge:{cell:t,other:b}} of a.survey.devices){
  const metres=cellarDirections(t).get(b).metres
  assert(metres>150,name)
  for(const [u,v] of [[t,b],[b,t]]){
    const p={x:u.x,y:u.h,z:u.z}
    a.walk(p,v.x-u.x,v.z-u.z)
    assert(a.at(p.x,p.z,p.y)===u,name)
  }
}
for(const g of a.survey.devices)g.open=true
let edges=0
for(const t of a.tiles.values())for(const {to:b} of t.links){
  const dx=b.x-t.x,dz=b.z-t.z,p={x:t.x,y:t.h,z:t.z}
  a.walk(p,dx,dz)
  assert(Math.hypot(p.x-b.x,p.z-b.z,p.y-b.h)<.02,'Blocked '+[t.id,t.i,t.j,b.id])
  for(const s of [-1,1])for(let k=0;k<=10;k++){
    const x=t.x+dx*k/10+s*1.2*dz/7.6,z=t.z+dz*k/10-s*1.2*dx/7.6
    assert(a.clear(x,z,.29,0,t.h+(b.h-t.h)*k/10),'Clearance '+[t.id,t.i,t.j,s])
  }
  edges++
}
console.log({rooms:a.zones.size,tiles:a.tiles.size,edges,lengths})
for(const aspect of [360/800,1280/760]){
  const cam=new T.PerspectiveCamera(48,aspect,.12,1960)
  let peak=0,batches=0
  for(const {id,center:t} of a.zones.values()){
    cam.position.set(t.x,t.h+1.68,t.z)
    for(const [yaw,pitch] of [plan.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
      cam.rotation.set(pitch,-yaw,0,'YXZ')
      cam.updateMatrixWorld()
      castle.update(cam.position,.04,cam,t.h)
      let triangles=0,draws=0
      scene.traverseVisible(o=>{
        if(!o.isInstancedMesh||!o.count)return
        draws++
        triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
      })
      assert(draws>0&&draws<=200&&triangles<=450000,'View '+[id,yaw,aspect])
      peak=Math.max(peak,triangles)
      batches=Math.max(batches,draws)
    }
  }
  console.log({aspect,peak,batches})
}
const targets=[new T.Vector3(-471.2,744,-1201.35),new T.Vector3(380,452,-958.13)]
for(const [i,id] of [104,93].entries()){
  const t=c(id),cam=new T.PerspectiveCamera(48,.45,.12,1960),target=targets[i]
  cam.position.set(t.x,t.h+1.68,t.z)
  cam.lookAt(target)
  cam.updateMatrixWorld()
  castle.update(cam.position,.01,cam,t.h)
  scene.updateMatrixWorld(true)
  const models=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();models.push(o)}})
  const ray=new T.Raycaster(cam.position,target.clone().sub(cam.position).normalize(),.12)
  const hit=ray.intersectObjects(models,false)[0].point
  assert(hit.distanceTo(target)<1,'Obstructed '+id)
  assert(Math.abs(targets[1-i].clone().project(cam).x)>1)
  console.log(id,hit.toArray())
}
