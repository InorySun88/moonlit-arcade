// Run with node design/06-foundry/check.mjs from the worktree.
import {arrangements} from '../../dist/foundry-arrangements.js'
import {buildCentres} from '../../dist/foundry-centres.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import * as T from '../../dist/vendor/three.js'
import {buildMap} from '../../dist/area.js'
import {solidKit} from '../../dist/geometry.js'
import {buildCastle} from '../../dist/castle.js'
import {lighting} from '../../dist/light.js'
import {patrolLane,patrolPose} from '../../dist/field-patrol.js'
import {cellarDirections as directions} from '../../dist/cellar-floor.js'
const input=file=>fs.readFileSync('dist/'+file,'utf8'),data=file=>JSON.parse(input(file))
const ctx=vm.createContext({console,structuredClone})
for(const [,src] of input('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(input(src),ctx)
globalThis.SoulGame=ctx.SoulGame
const {createJourney}=await import('../../dist/rpg.js')
const {enterCity,enterTower}=await import('../../check-castle.mjs')
const trip=createJourney(data('rules/world-map.json'),buildMap(data('area.json')),null,16)
const a=trip.area(11),scene=new T.Scene()
const kit=solidKit(data('sculta.json')),lights=lighting(scene,{})
const model=buildCastle(scene,a,kit,lights)
const {devices,plan,views}=a.survey,center=id=>a.zones.get(id).center
console.log(a.tiles.size,'tiles',a.steps.length,'stairs',a.blocks.length,'blocks',a.arches.length,'arches')
const closed=directions(center(0))
assert.equal(closed.size,a.tiles.size)
assert.equal(closed.get(center(2)).steps,90)
assert.equal(a.zones.size,109)
assert.equal(a.tiles.size,9156)
assert.equal(a.arches.length,179)
// Loading happens before buildCastle. A point that used to be free, now
// under a rope bed, must move to a walkable point in the same room and tile.
{
  const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
  const load=()=>createJourney(data('rules/world-map.json'),buildMap(data('area.json')),storage,16)
  const old=load(),{x,z,layer:y}=a.zones.get(8).stations[0],tile=a.at(x,z,y)
  enterCity(old)
  enterTower(old,11)
  assert(old.enter({x,z,y},.4).ok)
  const current=load(),p=current.begin()
  assert.equal(current.state.zone,11)
  assert.equal(current.state.node,8)
  assert.deepEqual(p,{x:tile.x,y:tile.h,z:tile.z,yaw:.4})
  assert(a.clear(p.x,p.z,.29,0,p.y))
  a.walk(p,.8,.01)
  assert(Math.abs(p.x-tile.x-.8)<.001)
}
// Export a compact survey for the offline comparison page. Use actual navigation
// links so that colonnades, stairs, sealed boundaries and gates stay distinct.
// Prefer three clear sight lines across the front, allowing a pier to
// obscure one edge of the view. Keep the camera on a walkable approach.
function cameraFor(id,station){
  const {x,z,angle,layer:h}=station
  const eye=1.68
  const tall=[27,32,41,42,108].includes(id)
  const height=tall?3.59:3.03
  const choices=[]
  for(const dist of [9.7,10.7,8.7,11.7,7.7,6.8,5.9])for(const delta of [.32,-.32,0,.53,-.53,.73,-.73]){
    const yaw=angle+delta,cx=x+Math.sin(yaw)*dist,cz=z+Math.cos(yaw)*dist,t=a.at(cx,cz,h)
    if(!t||t.id!==id||t.step||!a.clear(cx,cz,.63,0,h))continue
    let clear=0
    for(const side of [0,2.1,-2.1]){
      const tx=x+side*Math.cos(angle)+Math.sin(angle)*2.48,tz=z-side*Math.sin(angle)+Math.cos(angle)*2.48
      let ok=true
      for(let n=0;n<32;n++){
        const px=cx+(tx-cx)*n/32,pz=cz+(tz-cz)*n/32
        if(!a.clear(px,pz,.09,eye,h)||a.at(px,pz,h)?.id!==id){ok=false;break}
      }
      if(ok)clear++
    }
    const score=clear*10-Math.abs(dist-(tall?10.7:9.7))-Math.abs(Math.abs(delta)-.32)*5
      -(id===108&&delta>0?2:0)
    choices.push({score,eye:[cx,h+eye,cz],target:[x,h+height,z]})
  }
  choices.sort((l,r)=>r.score-l.score)
  const best=choices[0]
  assert(best&&best.score>17,'Obstructed camera in '+id)
  return [...best.eye,...best.target].map(v=>+v.toFixed(3))
}
// Compare the local geometry above each plinth, ignoring floor patterns,
// world placement, colour, material and the order of the draw commands.
const centre=buildCentres({kit,m:lights.surfaces,cube:'box',plane:'plane',ring:'ring',
  drum:'drum',disc:'disc',flame:'flame',cap:'cap'})
const shapes=new Set(),spacing=[],survey=[]
assert.equal(arrangements.length,109)
assert.equal(new Set(arrangements.map(row=>row[0][0])).size,109)
for(const {id,name,type,cells,footprint,h,center:t0,stations} of a.zones.values()){
  const pieces=[]
  centre(id,(g,m,x,y,z,w,h,d,c,r,rx,rz)=>{
    assert(g&&m&&[x,y,z,w,h,d,r,rx,rz].every(Number.isFinite),name)
    if(y>.52)pieces.push([g.id??g,x,y,z,w,h,d,r,rx,rz].join('/'))
  })
  const shape=pieces.sort().join(',')
  assert(shape&&!shapes.has(shape),name+' empty or repeated centrepiece')
  shapes.add(shape)
  const benches=a.blocks.filter(b=>b.workshop&&a.at(b.x,b.z,b.layer)?.id===id)
  const items=benches.map(b=>b.workshop)
  assert.deepEqual(benches,stations)
  assert(!benches[0].stock,name+' primary piece')
  const sizes=benches.map(b=>[b.rx,b.rz])
  const fixtures=benches.map(b=>[
    +(b.x/7.6-plan.east).toFixed(2),+(-b.z/7.6-plan.north).toFixed(2),Math.round(b.angle*2/Math.PI)])
  assert.deepEqual(fixtures.map((f,n)=>[items[n],...f]),arrangements[id],name)
  for(const b of benches){
    const t=a.at(b.x,b.z,h)
    assert(!t.step&&t.id===id)
    assert(!a.clear(b.x,b.z,.29,0,h),name+' obstacle')
  }
  const links=[],steps=[]
  for(const t of cells){
    if(t.step)steps.push([t.i,t.j])
    else spacing.push(Math.min(...benches.map(b=>Math.hypot(t.x-b.x,t.z-b.z))))
    for(const {to,gate} of t.links){
      if(to.id!==id)links.push([t.i,t.j,to.i-t.i,to.j-t.j,to.id,gate?.name])
    }
  }
  for(const p of a.ports)if(p.room===id)links.push([p.cell.i,p.cell.j,p.nx,-p.nz,-1,'跨区'])
  const device=devices.find(g=>g.trigger===t0)?.name
  survey.push({id,name,type,h:+h.toFixed(2),footprint,steps,center:[t0.i,t0.j],device,fixtures,sizes,items,links,view:cameraFor(id,benches[0])})
}
const atlas='const rooms=[\n'+survey.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n'
const directory='design/06-foundry/rooms/'
if(process.argv.includes('--write'))fs.writeFileSync(directory+'survey.js',atlas)
else{
  assert.equal(fs.readFileSync(directory+'survey.js','utf8'),atlas)
  const prompts=fs.readFileSync(directory+'prompts.txt','utf8').trim().split('\n')
  assert.equal(prompts.length,survey.length)
  const images=new Set()
  for(const {id,name} of survey){
    assert(prompts[id].includes(name),name)
    for(const prefix of ['','before','after','walls','top','tour','phone']){
      const bytes=fs.readFileSync(directory+prefix+id+'.webp')
      assert(bytes.length>5000&&bytes.toString('ascii',8,12)==='WEBP',prefix+id)
      assert.equal(bytes.readUInt32LE(4)+8,bytes.length,prefix+id)
      const hash=createHash('sha256').update(bytes).digest('hex')
      assert(!images.has(hash),'duplicate '+prefix+id)
      images.add(hash)
    }
  }
  console.log(images.size,'distinct images')
}
console.log(survey.length,'rooms',survey.flatMap(s=>s.fixtures).length,'stations')
spacing.sort((a,b)=>a-b)
console.log(shapes.size,'distinct centrepieces,',spacing.length,'level cells, nearest fixture (m), median / p95 / max',
  [.5,.95,1].map(p=>spacing[Math.ceil(p*spacing.length)-1].toFixed(2)))
assert.equal(a.steps.length,21)
assert.equal(devices.length,7)
assert.equal(survey.filter(s=>s.device).length,devices.length)
assert.equal(a.zones.get(plan.guard.room).type,'战斗')
const posts=[...a.zones.values()].filter(zone=>zone.type==='战斗')
assert.equal(posts.length,16)
for(const zone of posts){
  const post=zone.center
  assert.equal(trip.patrol(11,zone),zone.id===plan.guard.room?post:undefined,zone.name+' fixed patrol')
  const lane=patrolLane(a,post)
  assert(lane?.length>3.59,zone.name+' lost patrol space')
  for(let n=0;n<=80;n++){
    const p=patrolPose(a,post,lane,n/10)
    assert(a.at(p.x,p.z,p.y)===post,zone.name+' left patrol tile')
    assert(a.clear(p.x,p.z,.48,0,p.y),zone.name+' blocked patrol')
  }
}
assert.deepEqual(a.ports.map(p=>[p.room,p.to,p.dest]),[[0,1,1],[1,7,0],[2,5,50]])
assert.deepEqual(a.ports.map(p=>[p.room,p.cell.v-46,p.cell.u-1,p.cell.level-1,p.nx+0,p.nz]),
  [[0,50,124,0,0,1],[1,50,129,0,0,-1],[2,30,162,-18,0,-1]])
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
assert.equal(pairs.size,187)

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
// The two landings have different fixtures and visibility ranges. Sample
// from both ends, including the head clearance below the new brackets.
for(const s of a.steps)for(const up of [true,false]){
  const along=new T.Vector3(s.dx*s.length,s.h-s.base,s.dz*s.length)
  const cam=new T.PerspectiveCamera(48,1.68,.12,1960),top=new T.Vector3(s.x,s.h+1.68,s.z)
  const bottom=top.clone().sub(along)
  cam.position.copy(up?bottom:top)
  cam.lookAt(up?top:bottom)
  cam.updateMatrixWorld()
  model.update(cam.position,.04,cam,up?s.base:s.h)
  const meshes=visibleMeshes()
  const dist=along.length()
  along.normalize().multiplyScalar(up?1:-1)
  for(const offset of [-1.2,0,1.2])for(const eye of [.19,1.68,2.11]){
    const from=cam.position.clone().add(new T.Vector3(offset*s.dz,eye-1.68,-offset*s.dx))
    const hits=new T.Raycaster(from,along,.02,dist-.02).intersectObjects(meshes,false)
    assert.equal(hits.length,0,'Stair obstruction '+[s.x,s.z,up,offset,eye])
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
// The default portrait boom puts the hearths beyond the candle's 16 m cutoff.
// Check the actual batches, including the two blue fires sharing the same mesh.
const fires=new Set()
scene.traverse(o=>{if(o.material?.defines?.FLAME)fires.add(o.geometry)})
for(const id of [4,14,22,42,58,79,97]){
  const {x,z,h}=center(id),hearth=a.zones.get(id).stations[0]
  const [yaw,pitch]=views[id],radius=5.4*1.26
  const cam=new T.PerspectiveCamera(48,390/844,.12,1960)
  cam.position.set(x-radius*Math.sin(yaw),h+.92,z+radius*Math.cos(yaw))
  cam.rotation.set(pitch,-yaw,0,'YXZ')
  cam.updateMatrixWorld()
  model.update(cam.position,.04,cam,h)
  let found=false
  scene.traverseVisible(o=>{
    if(!o.isInstancedMesh||!fires.has(o.geometry))return
    const a=o.instanceMatrix.array
    for(let j=0;j<o.count*16;j+=16)
      if(Math.hypot(a[j+12]-hearth.x,a[j+14]-hearth.z)<1.37&&a[j+13]>h+1.75&&a[j+13]<h+8)found=true
  })
  assert(found,'Missing fire in '+id)
}
// Exercise the same animation callback used in the game, including off-screen resets.
const values=name=>Array.from(scene.children.find(o=>o.name.endsWith('· '+name)).instanceMatrix.array)
function tick(t,n=1){
  const pos=new T.Vector3(t.x,t.h+1.68,t.z)
  for(let i=0;i<n;i++)model.update(pos,.1)
}
for(const gate of devices){
  const t=gate.edge.cell
  const wheel=scene.children.findLast(o=>o.name.endsWith('· '+gate.name))
  const original=wheel.instanceMatrix.array.slice()
  tick(t)
  const h=values(gate.name)[13]
  gate.open=true
  tick(gate.trigger,5)
  assert(wheel.visible)
  const turning=wheel.instanceMatrix.array.slice()
  assert.notDeepEqual(turning,original)
  tick(t,18)
  assert(Math.abs(values(gate.name)[13]-h-6.55)<.001)
  assert.notDeepEqual(wheel.instanceMatrix.array,original)
  assert.notDeepEqual(wheel.instanceMatrix.array,turning)
  const d=directions(t).get(gate.edge.other)
  assert.equal(d.steps,1)
  gate.open=false
  tick(t)
  assert.deepEqual(wheel.instanceMatrix.array,original)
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
// From the valve room the camera can see beyond the previous 116 m wall
// cutoff into the pipe gallery. Nothing below the roof should show the sky.
const advance=(t,i,j)=>t.links.find(({to})=>!to.step&&to.i-t.i===i&&to.j-t.j===j)?.to
const camera=new T.PerspectiveCamera(48,1.68,.12,1960)
let longViews=0
for(const t of a.tiles.values()){
  if(t.step||t.h>0)continue
  for(const [i,j] of [[1,0],[0,1]]){
    if(advance(t,-i,-j))continue
    let end=t
    for(let next;next=advance(end,i,j);)end=next
    const distance=Math.hypot(end.x-t.x,end.z-t.z)
    if(distance+7.6<116)continue
    for(const [from,to] of [[t,end],[end,t]]){
      camera.position.set(from.x,from.h+1.68,from.z)
      camera.lookAt(to.x,to.h+1.68,to.z)
      camera.updateMatrixWorld()
      model.update(camera.position,.05,camera,from.h)
      const shell=visibleMeshes().filter(o=>{
        const flags=o.material.defines
        return o.name==='Castle masonry'&&(flags.ROCK||flags.FLOOR||flags.PAINT)
      })
      for(const dy of [-2,0,1.9]){
        const dir=new T.Vector3(to.x-from.x,dy,to.z-from.z).normalize()
        const hits=new T.Raycaster(camera.position,dir,.11,distance+73).intersectObjects(shell,false)
        assert(hits.length,'Sky visible through '+[from.id,from.i,from.j,to.id,dy])
        longViews++
      }
    }
  }
}
assert.equal(longViews,648)
console.log(longViews,'long indoor rays')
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
assert.equal(count,32142)
console.log(count,'directed edges')
