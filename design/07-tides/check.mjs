// Run from the checkout root. --preview selects the coordinator's isolated build.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {routes,guard,ports} from '../../dist/tides-plan.js'
const preview=process.argv.includes('--preview')
const root=preview?'.qa/preview/':'dist/'
const read=f=>fs.readFileSync(root+f,'utf8')
const load=f=>import('../../'+root+f+'.js')
const box=vm.createContext({console,structuredClone})
for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(f),box,{filename:f})
globalThis.SoulGame=box.SoulGame
const {buildMap}=await load('area'),{createJourney}=await load('rpg')
const world=JSON.parse(read('rules/world-map.json'))
assert.equal(world.zones[5].rooms[guard.room].type,'战斗')
assert.equal(world.zones[5].rooms[guard.room].events.length,0)
const trip=createJourney(world,buildMap(JSON.parse(read('area.json'))),null,16)
const area=preview?(await load('preview-area')).previewArea(trip.area(1)):trip.area(5)
const {zones,tiles,steps,survey:{devices}}=area
assert.deepEqual([zones.size,tiles.size,steps.length],[117,9778,19])
assert.deepEqual(area.ports.map(({room,cell:t,nx,nz})=>[room,t.v-46,t.u-1,t.level-1,nx===0?0:nx,nz===0?0:nz]),ports)
const T=await load('vendor/three'),{lighting}=await load('light'),{buildCastle}=await load('castle')
const {solidKit}=await load('geometry'),{towerSite}=await load('avenue-plan')
const scene=new T.Scene(),castle=buildCastle(scene,area,solidKit(JSON.parse(read('sculta.json'))),lighting(scene,{}))
const {cellarDirections}=await load('cellar-floor')
const center=id=>zones.get(id).center,home=()=>cellarDirections(center(0))
const closed=home()
assert.equal(closed.size,tiles.size)
const cols=new Map(),pairs=new Set()
for(const t of tiles.values()){
  const key=t.i+256*t.j,col=cols.get(key)||[]
  assert(col.every(q=>Math.abs(q.h-t.h)>8.9))
  col.push(t);cols.set(key,col)
  if(t.step)assert.equal(t.links.length,2)
  for(const {to} of t.links)if(to.id>t.id)pairs.add(t.id*256+to.id)
}
console.log('Stacked positions / deepest stack / room pairs / treads',
  [...cols.values()].filter(c=>c.length>1).length,Math.max(...Array.from(cols.values(),c=>c.length)),pairs.size,steps.reduce((n,s)=>n+s.count,0))
for(const route of routes){
  let length=0
  for(let i=1;i<route.length;i++){
    const goal=center(route[i]),path=cellarDirections(goal)
    for(let t=center(route[i-1]);t!==goal;t=path.get(t).to){
      if(i<route.length-1)assert.notEqual(t.id,52,'Passed the lord before finishing the side route')
      length++
    }
  }
  console.log('Via',route.join('–'),length,'return',closed.get(center(route.at(-1))).steps)
}
const point=t=>new T.Vector3(t.x,t.h,t.z)
for(const g of devices){
  const {cell:t,other:q}=g.edge
  for(const [a,b] of [[t,q],[q,t]]){
    const p=point(a)
    area.walk(p,b.x-a.x,b.z-a.z)
    assert.equal(area.at(p.x,p.z,p.y)?.id,a.id)
  }
  const detour=cellarDirections(q).get(t).metres
  assert(detour>150)
  const grate=scene.getObjectByName('Outer Wall · '+g.name)
  const y=()=>grate.instanceMatrix.array[13]
  const pos=point(t)
  castle.update(pos,.04)
  const start=y()
  g.open=true
  castle.update(pos,.69)
  assert(y()>start+2&&y()<start+4)
  castle.update(pos,.71)
  assert(y()>start+6)
  const before=closed.get(g.trigger).steps,after=home().get(g.trigger).steps
  assert(before>after)
  console.log(g.name,before,after,detour.toFixed(1)+' m')
  g.open=false
  castle.update(pos,.04)
  assert.equal(y(),start)
}
const rotor=scene.getObjectByName('Outer Wall · 逆潮轮')
const spray=scene.getObjectByName('Outer Wall · 溢水')
const spin=()=>{
  castle.update(point(center(0)),.14)
  return rotor.instanceMatrix.array[0]
}
assert.notEqual(spin(),spin())
devices[0].open=true
for(let i=0;i<26;i++)spin()
assert.equal(spin(),spin())
assert(!spray.visible)
devices[0].open=false
assert.notEqual(spin(),spin())
assert(spray.visible)
for(const g of devices)g.open=true
let n=0
for(const t of tiles.values())for(const {to:q} of t.links){
  const p=point(t)
  for(const side of [-1.2,1.2])for(const k of [0,.25,.5,.75,1]){
    const x=t.x+(q.x-t.x)*k+side*(q.j-t.j)
    const z=t.z+(q.z-t.z)*k+side*(q.i-t.i)
    assert(area.clear(x,z,.29,0,t.h+(q.h-t.h)*k),'Narrow '+[t.id,t.i,t.j,q.id,q.i,q.j])
  }
  for(let i=0;i<86;i++)area.walk(p,(q.x-t.x)/86,(q.z-t.z)/86)
  assert(p.distanceTo(point(q))<.04,'Blocked '+[t.id,t.i,t.j,q.id,q.i,q.j])
  n++
}
console.log('Walked',n,'directed edges, blocks',area.blocks.length)
for(const g of devices)g.open=false
const eye=t=>point(t).add(new T.Vector3(0,1.68,0))
for(const id of [86,98]){
  const west=id===98,{x,z,focus:y}=towerSite(area.avenue,west),other=towerSite(area.avenue,!west)
  const target=new T.Vector3(x+(west?36.65:0),y,z-(west?8:20.46))
  const camera=new T.PerspectiveCamera(48,.45,.12,1960),from=eye(center(id))
  camera.position.copy(from);camera.lookAt(target);camera.updateMatrixWorld()
  assert(Math.abs(new T.Vector3(other.x,other.focus,other.z).project(camera).x)>1)
  castle.update(from,.04,camera,center(id).h)
  scene.updateMatrixWorld(true)
  const models=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();models.push(o)}})
  const ray=new T.Raycaster(from,target.clone().sub(from).normalize(),.12)
  const hit=ray.intersectObjects(models,false)[0].point
  assert(hit.distanceTo(target)<3)
  console.log('Tower',id,hit.toArray().map(v=>v.toFixed(2)))
}
for(const aspect of [360/800,1280/760]){
  const camera=new T.PerspectiveCamera(48,aspect,.12,1960)
  let peak=0,batches=0
  for(const {id,center:t} of zones.values()){
    camera.position.copy(eye(t))
    for(const [yaw,pitch] of [area.survey.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
      camera.rotation.set(pitch,-yaw,0,'YXZ')
      camera.updateMatrixWorld()
      castle.update(camera.position,.04,camera,t.h)
      let triangles=0,draws=0
      scene.traverseVisible(o=>{
        if(!o.isInstancedMesh||!o.count)return
        draws++
        triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
      })
      assert(draws&&draws<=200&&triangles<=450000,'View '+[id,aspect,yaw,draws,triangles])
      peak=Math.max(peak,triangles);batches=Math.max(batches,draws)
    }
  }
  console.log(aspect,'peak triangles',peak,'peak batches',batches)
}
