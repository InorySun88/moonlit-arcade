// From the worktree root after preview.mjs, or in the integrated game.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const preview=fs.existsSync('.qa/preview/preview-area.js')
const root=preview?'.qa/preview/':'dist/'
const load=name=>import('../../'+root+name+'.js')
const read=name=>fs.readFileSync(root+name,'utf8')
const env=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(src),env,{filename:src})
globalThis.SoulGame=env.SoulGame
const {buildMap}=await load('area'),{createJourney}=await load('rpg')
const game=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,16)
const area=preview?(await load('preview-area')).previewArea(game.area(1)):game.area(4)
const T=await load('vendor/three'),{lighting}=await load('light'),{solidKit}=await load('geometry')
const {buildCastle}=await load('castle'),scene=new T.Scene()
const castle=buildCastle(scene,area,solidKit(JSON.parse(read('sculta.json'))),lighting(scene,{}))
const {zones,tiles,ports,survey,steps}=area
const {devices,views}=survey
const {routes}=await load('ballroom-plan')
assert.deepEqual([zones.size,tiles.size,ports.length,devices.length,steps.length],[110,10074,2,7,22])
const start=ports[0].cell,pt=t=>({x:t.x,y:t.h,z:t.z})
function distances(from){
  const d=new Map([[from,0]]),queue=[from]
  for(const t of queue)for(const {to,gate} of t.links)if(!d.has(to)&&(!gate||gate.open)){
    d.set(to,d.get(t)+1)
    queue.push(to)
  }
  return d
}
const closed=distances(start)
assert.equal(closed.size,tiles.size)
for(const r of routes){
  let n=0
  for(let i=1;i<r.length;i++)n+=distances(zones.get(r[i-1]).center).get(zones.get(r[i]).center)
  assert(Number.isFinite(n))
  console.log(r.join(' → '),n)
}
for(const d of devices){
  for(const {cell,other} of [d.edge,{cell:d.edge.other,other:d.edge.cell}]){
    const p=pt(cell)
    area.walk(p,other.x-cell.x,other.z-cell.z)
    assert.equal(area.at(p.x,p.z,p.y).id,cell.id)
  }
  const grate=scene.children.find(o=>o.name.endsWith(' · '+d.name))
  const eye=new T.Vector3(d.edge.x,d.edge.h+1.68,d.edge.z)
  castle.update(eye,.04)
  const low=grate.instanceMatrix.array[13]
  d.open=true
  castle.update(eye,1.5)
  assert(Math.abs(grate.instanceMatrix.array[13]-low-6.5)<.001)
  const before=closed.get(d.trigger),after=distances(start).get(d.trigger)
  assert(after<before,d.name)
  console.log(d.name,before,after)
  d.open=false
  castle.update(eye,.04)
  assert.equal(grate.instanceMatrix.array[13],low)
}
const wheel=scene.children.find(o=>o.name.endsWith(' · 旋舞台'))
const pivot=zones.get(3).center
function spin(){
  castle.update(new T.Vector3(pivot.x,pivot.h+1.68,pivot.z),.2)
  return wheel.instanceMatrix.array.slice()
}
assert.notDeepEqual(spin(),spin())
devices[0].open=true
assert.deepEqual(spin(),spin())
for(const d of devices)d.open=true
let edges=0
for(const t of tiles.values()){
  assert(area.clear(t.x,t.z,1.2,0,t.h),'clearance '+t.id+' '+t.i+','+t.j)
  for(const {to} of t.links){
    const p=pt(t)
    area.walk(p,to.x-t.x,to.z-t.z)
    assert(Math.hypot(p.x-to.x,p.z-to.z,p.y-to.h)<.02,'walk '+t.id+' '+t.i+','+t.j)
    edges++
  }
}
console.log('edges',edges,'treads',steps.reduce((sum,s)=>sum+s.count,0),'blocks',area.blocks.length)
for(const d of devices)d.open=false
const towers=[new T.Vector3(380,452,-958.74),new T.Vector3(-471.2,744,-1201.35)]
for(const [id,k] of [[73,0],[67,1]]){
  const t=zones.get(id).center,camera=new T.PerspectiveCamera(48,360/800,.12,1960)
  camera.position.set(t.x,t.h+1.68,t.z)
  camera.rotation.set(views[id][1],-views[id][0],0,'YXZ')
  camera.updateMatrixWorld()
  castle.update(camera.position,.04,camera,t.h)
  scene.updateMatrixWorld(true)
  const models=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh&&o.count){o.computeBoundingSphere();models.push(o)}})
  const ray=new T.Raycaster(camera.position,towers[k].clone().sub(camera.position).normalize(),.12)
  const hit=ray.intersectObjects(models,false)[0].point
  console.log(id,hit.toArray())
  assert(hit.distanceTo(towers[k])<6)
  assert(Math.abs(towers[1-k].clone().project(camera).x)>1)
}
for(const aspect of [360/800,1280/760]){
  const camera=new T.PerspectiveCamera(48,aspect,.12,1960)
  let peak=0,batches=0
  for(const {id,center:t} of zones.values()){
    camera.position.set(t.x,t.h+1.68,t.z)
    for(const [yaw,pitch] of [views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
      camera.rotation.set(pitch,-yaw,0,'YXZ')
      camera.updateMatrixWorld()
      castle.update(camera.position,.04,camera,t.h)
      let triangles=0,draws=0
      scene.traverseVisible(o=>{
        if(!o.isInstancedMesh||!o.count)return
        draws++
        triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
      })
      assert(draws&&draws<=200&&triangles<=450000,[id,aspect,yaw,draws,triangles].join(' '))
      peak=Math.max(peak,triangles)
      batches=Math.max(batches,draws)
    }
  }
  console.log(aspect,peak,batches)
}
