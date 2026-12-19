// Run from the repository root after integration, or pass --preview for the isolated build.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const preview=process.argv.includes('--preview')
const root=preview?'.qa/preview/':'dist/'
const read=name=>fs.readFileSync(root+name,'utf8')
const load=name=>import('../../'+root+name+'.js')
const ctx=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),ctx)
globalThis.SoulGame=ctx.SoulGame
const {createJourney}=await load('rpg'),{buildMap}=await load('area')
const {buildCastle}=await load('castle'),{solidKit}=await load('geometry'),{lighting}=await load('light')
const {cellarDirections}=await load('cellar-floor'),T=await load('vendor/three')
const {ports,routes,guard}=await load('skybridge-plan')
const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,12)
const a=preview?(await load('preview-area')).previewArea(trip.area(1)):trip.area(6)
const scene=new T.Scene(),castle=buildCastle(scene,a,solidKit(JSON.parse(read('sculta.json'))),lighting(scene,{}))
const {devices,views}=a.survey
assert.equal(a.skybridge,a.survey)
assert.equal(devices.length,7)
assert.equal(a.steps.length,22)
assert.equal(a.zones.size,110)
assert.equal(a.tiles.size,10806)
assert.deepEqual(a.ports.map(({room,cell:t,nx,nz})=>[room,t.v-46,t.u-1,-t.b,nx,nz]),ports)
assert.equal(JSON.parse(read('rules/world-map.json')).zones[6].rooms[guard.room].type,'战斗')
const center=id=>a.zones.get(id).center
const point=t=>({x:t.x,y:t.h,z:t.z})
const stacks=new Map()
for(const t of a.tiles.values()){
  const key=t.u+':'+t.v
  const column=stacks.get(key)||[]
  assert(column.every(q=>Math.abs(q.h-t.h)>15))
  column.push(t)
  stacks.set(key,column)
}
for(const z of a.zones.values()){
  assert(!z.center.step)
  const reached=new Set([z.center])
  for(const t of reached)for(const {to} of t.links)if(to.id===z.id)reached.add(to)
  assert.equal(reached.size,z.cells.length,'Disconnected room '+z.id)
}
assert.equal(cellarDirections(a.ports[0].cell).size,a.tiles.size)
for(const path of routes){
  assert.equal(path[0],1)
  assert.equal(path.at(-1),29)
  let steps=0,metres=0
  for(let i=1;i<path.length;i++){
    const leg=cellarDirections(center(path[i])).get(center(path[i-1]))
    steps+=leg.steps
    metres+=leg.metres
  }
  console.log('Route',steps,Math.round(metres))
}
for(const g of devices){
  const {cell,other}=g.edge
  const p=point(cell)
  a.walk(p,other.x-cell.x,other.z-cell.z)
  assert.equal(a.at(p.x,p.z,p.y),cell)
  const detour=cellarDirections(cell).get(other).metres
  assert(detour>150)
  console.log(g.name,Math.round(detour))
  const eye=new T.Vector3(cell.x,cell.h+1.68,cell.z)
  castle.update(eye,.07)
  const grate=scene.children.find(o=>o.name.endsWith(g.name)&&o.isInstancedMesh)
  const y=grate.instanceMatrix.array[13]
  g.open=true
  for(let i=0;i<23;i++)castle.update(eye,.07)
  assert(grate.instanceMatrix.array[13]-y>5.8)
  assert(cellarDirections(cell).get(other).metres<8)
  g.open=false
  castle.update(eye,.07)
  assert.equal(grate.instanceMatrix.array[13],y)
}
for(const g of devices)g.open=true
let edges=0
for(const t of a.tiles.values())for(const {to} of t.links){
  const p=point(t)
  a.walk(p,to.x-t.x,to.z-t.z,1.2)
  assert(Math.hypot(p.x-to.x,p.y-to.h,p.z-to.z)<.001,'Blocked '+[t.id,t.i,t.j,to.id,to.i,to.j])
  edges++
}
console.log('Directed edges',edges,'obstacles',a.blocks.length)
for(const g of devices)g.open=false
const rotor=scene.children.find(o=>o.name.endsWith('绞盘风箱'))
const pos=new T.Vector3(center(15).x,center(15).h,center(15).z)
for(const open of [false,true,false]){
  devices[guard.device].open=open
  const before=rotor.instanceMatrix.array.slice()
  castle.update(pos,.06)
  assert(rotor.visible)
  assert.equal(before.every((v,i)=>v===rotor.instanceMatrix.array[i]),open)
}
for(const [id,x,y,z] of [[4,-471.2,744,-1201.35],[2,359.54,452,-979.2],[34,-8.5,200.1,-434.7]]){
  const t=center(id),target=new T.Vector3(x,y,z)
  const cam=new T.PerspectiveCamera(48,.45,.12,1960)
  cam.position.set(t.x,t.h+1.68,t.z)
  cam.lookAt(target)
  cam.updateMatrixWorld()
  castle.update(cam.position,.07,cam,t.h)
  scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();meshes.push(o)}})
  const ray=new T.Raycaster(cam.position,target.clone().sub(cam.position).normalize(),.12)
  const hit=ray.intersectObjects(meshes,false)[0].point
  console.log('Sightline',id,hit.toArray())
  assert(hit.distanceTo(target)<5)
  if(id!==34){
    const other=id===4?new T.Vector3(380,452,-979.2):new T.Vector3(-471.2,744,-1201.35)
    assert(Math.abs(other.project(cam).x)>1)
  }
}
for(const aspect of [360/800,1280/760]){
  const camera=new T.PerspectiveCamera(48,aspect,.12,1960)
  let peak=0,batches=0,worst
  for(let {id,center:t} of a.zones.values()){
    camera.position.set(t.x,t.h+1.68,t.z)
    for(let [yaw,pitch] of [views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
      camera.rotation.set(pitch,-yaw,0,'YXZ')
      camera.updateMatrixWorld()
      castle.update(camera.position,.04,camera,t.h)
      let tri=0,n=0
      scene.traverseVisible(o=>{if(o.isInstancedMesh&&o.count){n++;tri+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3}})
      if(tri>peak)worst=[id,yaw,pitch]
      peak=Math.max(peak,tri);batches=Math.max(n,batches)
    }
  }
  assert(peak>0&&peak<=450000&&batches<=200)
  console.log(aspect,peak,batches,worst)
}
