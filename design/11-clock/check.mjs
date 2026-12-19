// Run from the worktree root with the shared runtime or the generated district preview.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {routes,guard,ports} from '../../dist/clock-plan.js'
const preview=!fs.existsSync('dist/districts.js')
const root=preview?'../../.qa/preview/':'../../dist/'
const {buildMap}=await import(root+'area.js')
const {solidKit}=await import(root+'geometry.js')
const {buildCastle}=await import(root+'castle.js')
const T=await import(root+'vendor/three.js')
const {lighting}=await import(root+'light.js')
const {cellarDirections}=await import(root+'cellar-floor.js')
const file=f=>fs.readFileSync('dist/'+f,'utf8')
const context=vm.createContext({console,structuredClone})
for(const [,src] of file('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(file(src),context,{filename:src})
globalThis.SoulGame=context.SoulGame
const {createJourney}=await import(root+'rpg.js')
const trip=createJourney(JSON.parse(file('rules/world-map.json')),buildMap(JSON.parse(file('area.json'))),null,16)
const scene=new T.Scene(),lights=lighting(scene,{})
const map=preview?(await import(root+'preview-area.js')).previewArea(trip.area(1)):trip.area(7)
if(preview)for(const z of map.zones.values())z.type=trip.area(7).zones.get(z.id)?.type||z.type
assert.equal(map.zones.get(guard.room).type,'战斗')
for(const [id,E,N,L,nx,nz] of ports){
  const p=map.ports.find(p=>p.room===id)
  assert.deepEqual([p.cell.v-46,p.cell.u-1,p.cell.level-1,p.nx,p.nz],[E,N,L,nx,nz])
}
const castle=buildCastle(scene,map,solidKit(JSON.parse(file('sculta.json'))),lights)
const center=i=>map.zones.get(i).center
const all=[...map.tiles.values()],groups=new Map()
for(const t of all){
  const k=t.i+256*t.j,col=groups.get(k)||[]
  for(const q of col)assert(Math.abs(q.h-t.h)>5,'headroom '+[t.id,q.id,t.i,t.j])
  col.push(t);groups.set(k,col)
}
assert.equal(cellarDirections(center(5)).size,all.length)
console.log('rooms, cells, stacked columns, max decks, steps, treads, blocks',map.zones.size,all.length,[...groups.values()].filter(c=>c.length>1).length,Math.max(...[...groups.values()].map(c=>c.length)),map.steps.length,map.steps.reduce((n,s)=>s.count+n,0),map.blocks.length)
for(const route of routes){
  let count=0
  for(let k=1;k<route.length;k++)count+=cellarDirections(center(route[k])).get(center(route[k-1])).steps
  console.log('route',route.join(' '),count)
}
for(const {name,edge:{cell:a,other:b}} of map.survey.devices){
  const p={x:a.x,y:a.h,z:a.z}
  map.walk(p,b.x-a.x,b.z-a.z)
  assert(map.at(p.x,p.z,p.y)===a)
  const detour=cellarDirections(a).get(b).metres
  assert(detour>150)
  console.log(name,Math.round(detour))
}
for(const g of map.survey.devices)g.open=true
let edges=0
for(const t of all){
  assert(map.clear(t.x,t.z,1.2,0,t.h))
  for(const {to} of t.links){
    const p={x:t.x,y:t.h,z:t.z}
    for(const k of [.25,.5,.75,1]){
      map.walk(p,(to.x-t.x)/4,(to.z-t.z)/4)
      assert(map.clear(p.x,p.z,1.2,0,p.y),'clearance '+[t.id,t.i,t.j,k])
    }
    assert(Math.hypot(p.x-to.x,p.z-to.z,p.y-to.h)<.01,'walk '+[t.id,t.i,t.j,to.id,to.i,to.j])
    edges++
  }
}
console.log('edges',edges,'open return',cellarDirections(center(5)).get(center(37)).steps)
for(const g of map.survey.devices)g.open=false
for(const aspect of [360/800,1280/760]){
  const cam=new T.PerspectiveCamera(48,aspect,.12,1960)
  let peak=0,batches=0
  for(const {id,center:t} of map.zones.values()){
    cam.position.set(t.x,t.h+1.68,t.z)
    for(const [yaw,pitch] of [map.survey.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
      cam.rotation.set(pitch,-yaw,0,'YXZ')
      cam.updateMatrixWorld()
      castle.update(cam.position,.04,cam,t.h)
      let triangles=0,draws=0
      scene.traverseVisible(o=>{
        if(!o.isInstancedMesh||!o.count)return
        draws++
        triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
      })
      assert(draws&&draws<=200&&triangles<=450000,'Clock view '+[id,aspect,yaw,draws,triangles])
      peak=Math.max(peak,triangles)
      batches=Math.max(batches,draws)
    }
  }
  console.log('Clock',aspect,'peak triangles',peak,'peak batches',batches)
}

const eye=id=>{const t=center(id);return new T.Vector3(t.x,t.h+1.68,t.z)}
const camera=new T.PerspectiveCamera(48,.45,.12,1960)
function sight(from,x,y,z){
  const target=new T.Vector3(x,y,z)
  camera.position.copy(from)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  castle.update(from,.01,camera,from.y-1.68)
  scene.updateMatrixWorld(true)
  const models=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();models.push(o)}})
  const ray=new T.Raycaster(from,target.sub(from).normalize(),.12)
  const hit=ray.intersectObjects(models,false)[0].point
  console.log('sight',hit.toArray().map(v=>v.toFixed(2)).join(', '))
  return hit
}
assert(Math.abs(sight(eye(48),380,452,-958.14).y-452)<1)
assert(Math.abs(sight(eye(105),-471.2,744,-1201.35).y-744)<7)
const sill=new T.Vector3(380,445.2,-969.68)
assert(map.clear(sill.x,sill.z,.29,0,sill.y-1.68))
assert(sight(sill,0,39,-148).z> -200)

const meshes=name=>scene.children.filter(o=>o.name.endsWith(' · '+name))
for(const d of [...map.survey.devices,{name:'东塔升降梯',edge:center(0),set open(v){map.survey.liftOpen=v}}]){
  const {x,h,z}=d.edge,pos=new T.Vector3(x,h+1,z)
  const grid=meshes(d.name)[0]
  castle.update(pos,.01)
  const before=grid.instanceMatrix.array[13]
  d.open=true
  castle.update(pos,1.4)
  assert(Math.abs(grid.instanceMatrix.array[13]-before-5.9)<.01)
  d.open=false
  castle.update(pos,.01)
  assert.equal(grid.instanceMatrix.array[13],before)
}
for(const [name,i,id] of [['日蚀摆锤',0,1],['擒纵轮',5,68]]){
  const actor=meshes(name)[0],pos=eye(id)
  const sample=dt=>{castle.update(pos,dt);return [...actor.instanceMatrix.array]}
  assert.notDeepEqual(sample(.1),sample(.72))
  map.survey.devices[i].open=true
  assert.deepEqual(sample(14),sample(.7))
}
console.log('seven grates, lift, pendulum and escapement passed')
