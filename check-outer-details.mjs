import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {buildCastle} from './dist/castle.js'
import {lighting} from './dist/light.js'
import {wallDirections,wallViews,wallOffset} from './dist/outer-wall-plan.js'
import {outerChestSpot} from './dist/outer-chests.js'
import {stations} from './dist/outer-stations.js'
import {roomBays} from './dist/outer-rooms.js'

const read=name=>fs.readFileSync('dist/'+name,'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {createJourney,restoreCell,saveSlot}=await import('./dist/rpg.js')
const {fieldEvents}=await import('./dist/field.js')
const map=buildMap(JSON.parse(read('area.json')))
// Compare the catalogue against the playable cells, including the
// cut-out courts and the stair mouths on stacked wall walks.
const catalogue='design/01-outer-wall/'
const sheets=vm.runInNewContext(fs.readFileSync(catalogue+'rooms-data.js','utf8')+'\n;rooms')
assert.deepEqual(Array.from(sheets,r=>r.id),[...map.zones.keys()])
const files=new Set()
for(const r of sheets){
  const z=map.zones.get(r.id),no=String(r.id).padStart(3,'0')
  assert.deepEqual([r.name,r.type,r.w,r.d],[z.name,z.type,z.d,z.w],no)
  assert(Math.abs(r.height-z.height)<.001,no)
  const shape=Array.from({length:z.w},()=>Array(z.d).fill('.'))
  for(const t of z.cells)shape[z.u+z.w-1-t.u][t.v-z.v]='X'
  assert.equal(r.shape,shape.map(row=>row.join('')).join('/'),no)
  const mouths=map.arches.filter(e=>e.cell.id===r.id||e.other?.id===r.id).map(e=>{
    const t=e.cell.id===r.id?e.cell:e.other,s=t===e.cell?1:-1
    const side=e.nx?s*e.nx>0?'E':'W':s*e.nz>0?'S':'N'
    const bay=e.nx?z.u+z.w-t.u:1+t.v-z.v
    return side+bay+(e.stair?(e.base===z.height?'up':'down'):'')
  })
  assert.deepEqual([...r.openings],mouths,no)
  const art=r.id===2?['arms/plan.png','arms/walls.png']:['rooms/'+no+'.webp']
  if(wallViews[r.id])art.push('review/look-'+r.id+'.webp')
  if([409,414,450,480,527,534].includes(r.id))art.push('review/open-'+r.id+'.webp')
  for(const name of [...art,'before/'+no+'.webp','views/'+no+'.webp','model/'+no+'.webp']){
    const data=fs.readFileSync(catalogue+name)
    if(name.endsWith('.webp')){
      assert.equal(data.toString('ascii',8,12),'WEBP',name)
      assert.equal(data.readUInt32LE(4)+8,data.length,name)
    }else assert.equal(data.toString('ascii',1,4),'PNG',name)
    const hash=createHash('sha256').update(data).digest('hex')
    assert(!files.has(hash),'repeated gallery image '+name)
    files.add(hash)
  }
}
console.log('01:',sheets.length,'room plans and door layouts,',files.size,'distinct images.')

const run=createJourney(JSON.parse(read('rules/world-map.json')),map,null,782347)
const scene=new T.Scene(),kit=solidKit(JSON.parse(read('sculta.json')))
const lights=lighting(scene,{})
const castle=buildCastle(scene,map,kit,lights)
const camera=new T.PerspectiveCamera(55,1,.12,800)
function visibleMeshes(p,h){
  castle.update(p,.1,camera,h);scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh&&o.count){o.computeBoundingSphere();meshes.push(o)}})
  return meshes
}
function guard(x,z,h,dx,dz,expected){
  const p=new T.Vector3(x-1.1*dx,h+1.68,z-1.1*dz)
  assert(map.at(p.x,p.z,h)&&map.clear(p.x,p.z,.29,0,h),'blocked approach '+[p.x,p.z,h])
  camera.position.copy(p);camera.lookAt(x,h+.985,z);camera.updateMatrixWorld()
  const meshes=visibleMeshes(p,h)
  const ray=new T.Raycaster(new T.Vector3(p.x,h+.985,p.z),new T.Vector3(dx,0,dz),.82,1.3)
  assert.equal(!!ray.intersectObjects(meshes,false).length,expected,'visible rail '+[x,z,h])
  const feet={x:p.x,z:p.z,y:h}
  map.walk(feet,2.3*dx,2.3*dz)
  assert.equal((feet.x-x)*dx+(feet.z-z)*dz<0,expected,'walk across '+[x,z,h])
}
for(const e of map.walls.filter(e=>e.exit)){
  for(const a of [-2.75,0,2.75])guard(e.x+e.nz*a,e.z-e.nx*a,e.h,e.nx,e.nz,a!==0)
}
for(const h of [0,4.48,8.96,13.44]){
  guard(1.9,12.43,h,1,0,true);guard(9.06,12.43,h,-1,0,true)
  guard(1.9,21.48,h,1,0,h>13)
  guard(9.06,21.48,h,-1,0,h===0)
}
// Check each possible lookout cell, including approaches other than the
// gallery landing. Original buttresses may frame the edges of the view.
for(const [key,[,,x,y,z]] of Object.entries(wallViews)){
  const id=Number(key),zone=map.zones.get(id)
  for(const t of zone.cells){
    if(id===494&&(t.u!==60||t.v!==46))continue
    const p=new T.Vector3(t.x,t.h+1.68,id===494?-451.2:t.z)
    camera.position.copy(p);camera.lookAt(x,y,z-wallOffset);camera.updateMatrixWorld()
    const ray=new T.Raycaster(p,camera.getWorldDirection(new T.Vector3()),.05,40)
    const hit=ray.intersectObjects(visibleMeshes(p,t.h),false)[0]
    const landing=id===494||id===283&&t.u===39&&t.v===46||
      t.u===zone.u+Math.floor(zone.w/2)&&t.v===zone.v+Math.floor(zone.d/2)
    if(landing)assert(!hit,'obstructed lookout '+id)
    if(hit)assert(hit.object.material!==lights.surfaces.enamel,'fitting across view '+[id,t.u,t.v])
  }
}

// The central pier, stool, workbench, suit and supplies have solid footprints.
for(const [x,z] of [[-19,-11.4],[-22.48,-6.67],[-22.8,-5.42],[-25.22,-11.4],[-12.45,-11.4]]){
  assert(!map.clear(x,z,.29,0,0),'walk through arms reserve furniture')
}
for(const t of map.zones.get(2).cells.filter(t=>t.cell<=2)){
  const spot=outerChestSpot(map,t)
  assert(Math.hypot(spot.x+20.45,spot.z+(t.cell===1?9.95:12.85))<.001,'reserve chest moved')
}
// The unopened and fully unlocked maps must both offer a stable flat spot in
// every accessible event cell; the approach stays in the original cell/layer.
const start=map.zones.get(0).cells[0]
function inspectSpots(){
  const cells=wallDirections(map,start)
  for(const tile of cells.keys()){
    const s=outerChestSpot(map,tile),label=tile.id+'/'+tile.cell
    assert(s,label+' has no reachable chest pocket')
    assert.deepEqual(s,outerChestSpot(map,tile),label+' moved')
    assert(map.clear(s.x,s.z,.70,0,tile.h))
    for(const a of [-.63,0,.63])for(const b of [-.63,0,.63]){
      assert(map.at(s.x+a,s.z+b,tile.h)===tile,label)
      assert(Math.abs(map.floor(s.x+a,s.z+b,true,tile.h)-tile.h)<.002,label+' on a tread')
    }
    assert(Math.hypot(s.x-tile.x,s.z-tile.z)>2,label+' blocks the middle')
  }
  return cells.size
}
assert.equal(inspectSpots(),4918)
for(const gate of map.curtain.devices)gate.open=true
assert.equal(inspectSpots(),5160)

// An overhead pipe, pendant or arch can clip the follow camera without
// touching a floor collider. Trace the actual meshes above the stair treads.
const up=new T.Vector3(0,1,0)
for(const {cell,other,x,z,nx,nz} of map.arches){
  for(const k of [-2.8,-1.4,0,1.4,2.8]){
    const u=x+k*nx,v=z+k*nz,h=map.floor(u,v,false,k<0?cell.h:other.h)
    const p=new T.Vector3(u,h+.41,v)
    camera.position.copy(p);camera.lookAt(u,h+3,v);camera.updateMatrixWorld()
    const ray=new T.Raycaster(p,up,0,2.65)
    assert.equal(ray.intersectObjects(visibleMeshes(p,h),false).length,0,'low headroom '+cell.id+'–'+other.id+' at '+k)
  }
}

// Keep the whole axis through each open gateway passable, including ramps.
for(const {cell,other,nx,nz,x,z} of map.arches){
  for(let k=-38;k<=38;k++){
    const u=x+k*.1*nx,v=z+k*.1*nz,h=map.floor(u,v,false,k<0?cell.h:other.h)
    assert(map.clear(u,v,.29,0,h),'blocked gateway '+cell.id+'–'+other.id+' at '+k)
  }
}
for(const z of map.zones.values())for(const c of z.cells){
  if(!c.cut&&!c.steps)assert(map.clear(c.x,c.z,.29,0,c.h),'blocked centre '+c.id+'/'+c.cell)
}

// The reserve has bespoke solids. Every other room adds one collision box
// for each complete fitting, after the original wall, stair and gate blocks.
const rooms=[...map.zones.keys()].filter(id=>id!==2)
assert.deepEqual(Object.keys(stations).map(Number),rooms)
const specs=[]
for(const id of rooms){
  const {bays}=roomBays(id)
  assert(bays.size,'missing furniture in '+id)
  for(const [slot,items] of bays)for(const key of items)specs.push([id,slot,key])
}
const fittings=map.blocks.splice(-specs.length)
map.index()
const occupied=new Map()
for(const [i,[id,slot,key]] of specs.entries()){
  const t=map.zones.get(id).cells[+slot.slice(0,-1)],label=id+'/'+key+slot
  const b=fittings[i],{x,z,rx,rz,top,layer:h}=b
  assert(t&&h===t.h&&rx>0&&rz>0&&top>0,label)
  for(const u of [-1,-.5,0,.5,1])for(const v of [-1,-.5,0,.5,1]){
    const a=x+u*rx,c=z+v*rz
    const tile=map.at(a,c,h)
    assert((slot.endsWith('C')?tile?.zone===t.zone:tile===t)&&map.clear(a,c,.015,0,h),label+' clips a boundary')
    for(const tread of [false,true])assert(Math.abs(map.floor(a,c,tread,h)-h)<.001,label+' crosses a stair')
  }
  if(!occupied.has(id))occupied.set(id,[])
  for(const other of occupied.get(id)){
    assert(Math.abs(x-other.x)>=rx+other.rx-.001||Math.abs(z-other.z)>=rz+other.rz-.001,label+' overlaps its neighbour')
  }
  occupied.get(id).push(b)
}
map.blocks.push(...fittings)
map.index()
for(const {x,z,layer:y} of fittings){
  assert(!map.clear(x,z,.29,0,y))
  // Replaying a pre-decoration save must preserve the cell, deck and yaw.
  const p={x,y,z,yaw:.73},tile=map.at(x,z,y)
  assert.equal(restoreCell(map,p),tile)
  assert.equal(map.at(p.x,p.z,p.y),tile)
  assert.equal(p.yaw,.73)
  assert(map.clear(p.x,p.z,.29,0,p.y))
  const safe={...p}
  restoreCell(map,p)
  assert.deepEqual(p,safe)
}
// A save used to stand where a new furnishing now covers the cell centre.
// The closest reachable opening here is only six millimetres wide; a point
// beyond the right-hand wall is clear too, but must never be used.
{
  const geom=buildMap(JSON.parse(read('area.json'))),world=JSON.parse(read('rules/world-map.json'))
  const t=geom.zones.get(0).cells.find(c=>!c.cut&&!c.steps&&geom.at(c.x,c.z,c.h)===c&&geom.clear(c.x,c.z,1.55,0,c.h))
  const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
  const modes=['all-cards','challenge'],saved={x:t.x+.02,y:t.h,z:t.z,yaw:-.623}
  for(const mode of modes){
    const j=createJourney(world,geom,storage,7724,mode)
    j.begin();j.enter(saved,saved.yaw);j.save(saved,saved.yaw)
    const key=saveSlot(mode);assert.deepEqual(JSON.parse(memory.get(key)).place,saved)
    memory.set(key+'.backup',memory.get(key))
  }
  Object.assign(geom.block(t.x+.76,t.z,.035,3.8),{layer:t.h})
  Object.assign(geom.block(t.x-1.236,t.z,.03,3.8),{layer:t.h})
  Object.assign(geom.block(t.x,t.z,.62,.85),{layer:t.h,outerFitting:true})
  geom.index()
  assert(!geom.clear(t.x,t.z,.29,0,t.h)&&geom.clear(t.x+1.3,t.z,.29,0,t.h))
  for(const mode of modes){
    const key=saveSlot(mode),other=saveSlot(modes.find(m=>m!==mode))
    const before=new Map(memory),j=createJourney(world,geom,storage,7725,mode)
    assert(j.saved);assert.deepEqual(memory,before,'loading must not overwrite a save or backup')
    assert.equal(j.state.campaignMode,mode==='challenge'?mode:undefined)
    const pos=j.begin();assert.equal(pos.yaw,saved.yaw);assert.equal(pos.y,t.h);assert.equal(geom.at(pos.x,pos.z,pos.y),t)
    assert(pos.x>t.x-.916&&pos.x<=t.x-.91&&Math.abs(pos.z-t.z)<.001,'nearest opening on original side')
    assert(geom.clear(pos.x,pos.z,.29,0,pos.y))
    const after={...pos},risk=JSON.stringify(j.state.roomExploration.fieldRisk)
    for(let i=0;i<30;i++)j.walkRisk(pos,saved.yaw,0)
    assert.equal(JSON.stringify(j.state.roomExploration.fieldRisk),risk)
    for(let i=0;i<30;i++)geom.walk(after,.12,0)
    assert(after.x<t.x-.90,'ordinary walking must not cross the barrier')
    assert.deepEqual({...pos},JSON.parse(memory.get(key)).place)
    for(const k of [key+'.backup',other,other+'.backup'])assert.equal(memory.get(k),before.get(k))
  }
}
console.log('01:',rooms.length+1,'rooms including the arms reserve,',fittings.length,'additional solid fittings.')
// Check actual placement for authored chests, not just the position calculator.
run.begin()
for(const [id,cell,item] of [[2,1,'苔原猎装'],[2,2,'旅鸦软帽'],[12,1,'麻绳缠腕'],[50,7,'止水'],[55,1,'雾隐']]){
  const tile=map.zones.get(id).cells.find(t=>t.cell===cell)
  run.enter(tile,0)
  assert.equal(run.prompt(),'开启宝箱')
  const expected=outerChestSpot(map,tile)
  for(const yaw of [0,Math.PI]){
    const stage=new T.Scene(),field=fieldEvents(stage,run,kit,{brocade:new T.Texture()})
    field.update('walk',1,{x:tile.x,y:tile.h,z:tile.z},yaw)
    const gift=stage.children[0]
    assert(gift.visible)
    assert.deepEqual(gift.position.toArray(),[expected.x,expected.y,expected.z])
    assert.equal(gift.children[0].rotation.y,expected.yaw)
  }
  assert.equal(run.interact().loot.items[0].name,item)
  assert(!run.interact().ok,'double reward')
}
console.log('01: four bridge mouths and four tower levels raycast + walked; 4,918 / 5,160 chest cells; five authored rewards once each.')
