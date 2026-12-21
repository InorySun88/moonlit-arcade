// Run from the repository root after integration, or pass --preview for the isolated build.
import fs from 'node:fs'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const preview=process.argv.includes('--preview')
if(!preview)await import('../../test-district-painters.mjs')
const root=preview?'.qa/preview/':'dist/'
const read=name=>fs.readFileSync(root+name,'utf8')
const load=name=>import('../../'+root+name+'.js')
const ctx=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),ctx)
globalThis.SoulGame=ctx.SoulGame
const {createJourney}=await load('rpg'),{buildMap}=await load('area')
const {buildCastle}=await load('castle'),{solidKit}=await load('geometry'),{lighting}=await load('light')
const {cellarDirections}=await load('cellar-floor'),T=await load('vendor/three')
const {ports,routes,guard,openPair}=await load('skybridge-plan')
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json')))
const trip=createJourney(world,map,null,12)
const a=preview?(await load('preview-area')).previewArea(trip.area(1)):trip.area(6)
const scene=new T.Scene(),castle=buildCastle(scene,a,solidKit(JSON.parse(read('sculta.json'))),lighting(scene,{}))
const {devices,views}=a.survey
assert.equal(a.skybridge,a.survey)
assert.equal(devices.length,7)
assert.equal(a.steps.length,22)
assert.equal(a.steps.reduce((sum,s)=>sum+s.count,0),3080)
assert.equal([...a.tiles.values()].filter(t=>t.step).length,110)
assert.equal(a.zones.size,110)
assert.equal(a.tiles.size,10806)
assert.deepEqual(a.ports.map(({room,cell:t,nx,nz})=>[room,t.v-46,t.u-1,-t.b,nx,nz]),ports)
assert.equal(world.zones[6].rooms[guard.room].type,'战斗')
const point=t=>({x:t.x,y:t.h,z:t.z})
if(!preview){
  assert.deepEqual(a.ports.map(p=>[p.room,p.to,p.dest]),[[1,7,37],[29,8,26]])
  assert.equal(Object.keys(views).length,110)
  const {displays,stations}=await load('skybridge-craft')
  const points=[...stations(a)]
  const vaults=points.filter(p=>!p.n&&p.key==='槊').map(p=>p.id)
  assert.deepEqual(vaults,[63,69,75,81,87,93])
  for(const [i,id] of vaults.entries()){
    const gear=globalThis.SoulGame.relics.vault(6,i)
    assert.equal(gear.family,'spear')
    assert.equal(a.zones.get(id).type,'宝箱')
    assert(a.zones.get(id).name.endsWith('「'+gear.name+'」'))
  }
  // Exercise the real travel and save flow in a separate journey so the
  // geometry checks below can start with all seven gates closed.
  const {enterCity}=await import('../../check-castle.mjs')
  const store={getItem(k){return this[k]},setItem(k,s){this[k]=s}}
  const resume=()=>createJourney(world,map,store,16)
  const run=resume(),area=run.area(6)
  enterCity(run)
  for(const port of area.ports){
    assert(run.travel(6,point(port.cell),port.yaw).ok)
    assert.equal(run.passage(),port)
    const back=run.area(port.to).ports.find(p=>p.to===6&&p.room===port.dest&&p.dest===port.room)
    assert(run.travel(port.to,point(back.cell),back.yaw+Math.PI).ok)
    assert.equal(run.passage(),back)
    assert(run.travel(6,point(port.cell),port.yaw+Math.PI).ok)
    assert.equal(run.passage(),port)
  }
  for(const g of area.survey.devices){
    assert(run.travel(6,point(g.trigger),0).ok)
    assert(run.interact().cut&&g.open,g.name)
  }
  for(const id of vaults){
    assert(run.travel(6,point(area.zones.get(id).center),0).ok)
    assert.equal(run.prompt(),'开启宝箱')
    assert.equal(run.interact().loot.items[0].templateId,run.current().vault)
    assert(!run.prompt())
  }
  run.save()
  const again=resume()
  again.begin()
  assert(again.map.survey.devices.every(g=>g.open))
  for(const id of vaults){
    assert(again.travel(6,point(again.map.zones.get(id).center),0).ok)
    assert(!again.prompt(),'Loot repeated after load in '+id)
  }
  console.log('Both crossings, seven gates and six vaults restored')
  const placed=a.blocks.filter(b=>b.craft),sills=a.blocks.filter(b=>b.sill)
  assert.equal(placed.length,2302)
  assert.equal(sills.length,1711)
  assert.equal(points.length,placed.length)
  for(const {id,t,x,z,r,h,wall,key} of points){
    const b=placed.find(b=>b.x===x&&b.z===z&&b.layer===h)
    assert.deepEqual([b.angle,b.craft],[r,key])
    assert(!t.step&&t!==t.zone.center)
    if(wall)assert(t.sides.some(e=>!e.door&&!e.stair&&!e.port&&
      Math.abs(e.x-t.x+3.8*Math.sin(r))<.01&&Math.abs(e.z-t.z+3.8*Math.cos(r))<.01),'Wall '+id)
  }
  // Every new collision box is axis aligned after its quarter turn. Test
  // corners on the correct storey and compare with existing piers and levers.
  const size=b=>Math.abs(Math.sin(b.angle||0))>.5?[b.rz,b.rx]:[b.rx,b.rz]
  for(const b of [...placed,...sills]){
    const {x,z,layer:h}=b
    const {id}=a.at(x,z,h),[w,d]=size(b)
    for(const u of [-w,w])for(const v of [-d,d]){
      const t=a.at(x+u,z+v,h)
      assert(t&&!t.step&&t.id===id&&t.h===h,'Footprint '+id)
    }
    for(const other of a.blocks){
      if(other===b||other.layer!==h||Math.abs(other.x-x)>8)continue
      const [W,D]=size(other)
      assert(Math.abs(other.x-x)>=w+W||Math.abs(other.z-z)>=d+D,'Overlap '+[id,x,z])
    }
  }
  const art=name=>new URL(name,import.meta.url)
  const photos=new Set(),catalogue=[]
  const poses=JSON.parse(fs.readFileSync(art('cameras.json')))
  const dir=(x,z)=>x>0?1:x<0?3:z>0?2:0
  const coord=(x,z)=>[+((x/7.6).toFixed(3)),+((-z/7.6-127).toFixed(3))]
  const photosizes={'':null,'before/':[1152,720],'after/':[1152,720],'views/':[1280,800],'plan/':[960,960],'tour/':[390,844],'around/':[1280,800]}
  for(const {id,name,type,kind,center,cells,footprint,level,h} of a.zones.values()){
    assert(views[id]?.length===2&&views[id].every(Number.isFinite),'Entry view '+id)
    const items=points.filter(p=>p.id===id)
    assert(items.length>=(id===1?4:5),'Display count in '+id)
    assert.equal(displays[id].split(' ').length,items.length)
    assert(a.clear(center.x,center.z,1.2,0,h))
    const exits=[]
    for(const t of cells)for(const {to,gate} of t.links)if(to.id!==id){
      exits.push([t.i,t.j,dir(to.x-t.x,to.z-t.z),to.id,gate?.name||(t.step||to.step?'楼梯':'')])
    }
    for(const p of a.ports)if(p.room===id){
      const there=trip.area(p.to)
      exits.push([p.cell.i,p.cell.j,dir(p.nx,p.nz),there.area.name+' · '+there.zones.get(p.dest).name,'跨区'])
    }
    const stairs=cells.filter(t=>t.step).map(t=>[t.i,t.j])
    const levers=devices.filter(g=>g.trigger.id===id).map(g=>[g.trigger.i,g.trigger.j,g.name])
    const pieces=items.map(p=>[p.key,...coord(p.x,p.z),Math.round(-p.r/(Math.PI/2))])
    const cameras=poses[id].map(([x,y,z,yaw])=>[...coord(x,z),Math.round(yaw*180/Math.PI)])
    for(const b of sills)if(b.layer===h&&a.at(b.x,b.z,h).id===id)pieces.push([b.sill,...coord(b.x,b.z)])
    catalogue[id]={id,name,type,kind,level,count:cells.length,center:[center.i,center.j],footprint,stairs,exits,levers,pieces,cameras}
    assert.equal(poses[id].length,6)
    for(const [i,[x,y,z,yaw]] of poses[id].entries()){
      assert.equal(a.at(x,z,y-1.47).id,id,'Camera '+id)
      assert(a.clear(x,z,.75,y-h,h),'Camera collision '+id)
      if(i)assert(Math.abs(yaw-(i-1)%4*Math.PI/2)<.0001)
    }
    if(!process.argv.includes('--catalogue'))for(const [prefix,size] of Object.entries(photosizes)){
      const file=prefix+id+'.webp',photo=fs.readFileSync(art(file))
      assert.equal(photo.toString('ascii',8,12),'WEBP')
      assert.equal(photo.readUInt32LE(4)+8,photo.length,file)
      const extended=photo.toString('ascii',12,16)==='VP8X'
      const [width,height]=extended?[photo.readUIntLE(24,3)+1,photo.readUIntLE(27,3)+1]:
        [photo.readUInt16LE(26)&16383,photo.readUInt16LE(28)&16383]
      if(size)assert.deepEqual([width,height],size,file)
      else assert(width>=1536&&height>=880,file)
      assert(photo.length>8000,file)
      photos.add(createHash('sha256').update(photo).digest('hex'))
    }
  }
  const source='const rooms='+JSON.stringify(catalogue).replaceAll('},{"id"', '},\n{"id"')+'\n'
  if(process.argv.includes('--catalogue'))fs.writeFileSync(art('rooms.js'),source)
  else{
    assert.equal(photos.size,Object.keys(photosizes).length*catalogue.length)
    assert(fs.readFileSync(art('rooms.js'),'utf8')===source,'Refresh the room catalogue with --catalogue')
    console.log('Unique WebP sheets',photos.size)
  }
  console.log('Rooms',catalogue.length,'furnishings',placed.length,'perimeter pieces',sills.length)
}
const center=id=>a.zones.get(id).center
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
for(const [index,path] of routes.entries()){
  assert.equal(path[0],1)
  assert.equal(path.at(-1),29)
  let steps=0,metres=0
  for(let i=1;i<path.length;i++){
    const leg=cellarDirections(center(path[i])).get(center(path[i-1]))
    steps+=leg.steps
    metres+=leg.metres
  }
  assert.equal(steps,[159,283,475][index])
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
const pairs=[new Set(),new Set()]
let edges=0
for(const t of a.tiles.values())for(const {to} of t.links){
  const p=point(t)
  a.walk(p,to.x-t.x,to.z-t.z,1.2)
  assert(Math.hypot(p.x-to.x,p.y-to.h,p.z-to.z)<.001,'Blocked '+[t.id,t.i,t.j,to.id,to.i,to.j])
  if(t.id<to.id)pairs[Number(openPair(t,to))].add(t.id*256+to.id)
  edges++
}
assert.equal(edges,38268)
assert.deepEqual(pairs.map(s=>s.size),[160,8])
console.log('Directed edges',edges,'obstacles',a.blocks.length,'arched / open pairs',...pairs.map(s=>s.size))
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
// An intact trigger does not prove the painted portal can be seen. Test from
// the actual player eye on both sides of the bridge, with the gates closed.
if(!preview)for(const {cell:t,nx,nz} of a.ports){
  const eye=new T.Vector3(t.x,t.h+1.68,t.z)
  castle.update(eye,.06)
  scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();meshes.push(o)}})
  const ray=new T.Raycaster(eye,new T.Vector3(nx,0,nz),.12,4.3)
  const hit=ray.intersectObjects(meshes,false)[0]
  assert(hit&&hit.distance>3.09,'Occluded bridge portal '+t.id)
  console.log('Portal',t.id,'first surface',hit.distance.toFixed(3))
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
