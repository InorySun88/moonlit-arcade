import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import {buildMap} from './dist/area.js'
import {shopFaces} from './dist/cellar-shops.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import * as T from './dist/vendor/three.js'

const input=file=>fs.readFileSync('dist/'+file,'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of input('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(input(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {createJourney}=await import('./dist/rpg.js')
const {fieldEvents}=await import('./dist/field.js')
const layout=createJourney(JSON.parse(input('rules/world-map.json')),buildMap(JSON.parse(input('area.json'))),null,782347).area(9)
const scene=new T.Scene(),kit=solidKit(JSON.parse(input('sculta.json')))
const lights=lighting(scene,{})
const world=buildCastle(scene,layout,kit,lights)
const faces=[...shopFaces(layout).values()].flatMap(m=>[...m.values()])
assert.equal(faces.length,404)
assert.equal(new Set(faces.map(f=>f.t)).size,faces.length)
assert.equal(new Set(faces.map(f=>f.model)).size,56)
const evidence='design/03-scarlet-cellar/five-views/'
const prompts=fs.readFileSync(evidence+'prompt.txt','utf8').trim().split(/\r?\n\r?\n/)
const catalogue=fs.readFileSync(evidence+'coverage.md','utf8').split(/\r?\n/)
const page=fs.readFileSync(evidence+'index.html','utf8')
const gallery=JSON.parse(page.match(/const rooms=(\[.*?\])\s+const get=/s)[1])
assert.equal(gallery.length,layout.zones.size)
assert.equal(prompts.length,layout.zones.size)
const combinations=new Set(),images=new Set()
for(const {id,name,center,footprint,b,type,cells} of layout.zones.values()){
  const prompt=prompts[id]
  assert(prompt.includes('room '+id+' '+name+' ('+type+')')&&prompt.includes(JSON.stringify(footprint)),name)
  assert(prompt.includes('through ['+center.i+','+center.j+']')&&['PLAN','NORTH','EAST','SOUTH','WEST'].every(view=>prompt.includes(view)),name)
  const row=catalogue.find(line=>line.startsWith('|'+id+'|B'+b+'|'+name+'|'+type+'|'))
  assert(row,'missing catalogue entry '+name)
  const columns=row.split('|')
  assert.deepEqual(gallery[id].slice(0,6),columns.slice(3,9),name)
  const [outline,exits,markers]=gallery[id][9]
  assert(outline&&markers.length===4,name)
  // The top view ends at stair landings. A flight can cross a room boundary mid-run.
  const links=cells.filter(t=>!t.step).flatMap(t=>t.links.filter(({to})=>to.step||to.id!==id))
  assert.equal(exits.length,links.length+layout.ports.filter(p=>p.room===id).length,name)
  assert.equal(gallery[id][6],columns[10],name)
  assert.equal(gallery[id][7],b,name)
  for(const path of [id+'.webp','section/'+id+'.webp','room'+id+'.webp','arrival/'+id+'.webp','arrival/touch-'+id+'.webp']){
    const data=fs.readFileSync(evidence+path)
    assert(row.includes(']('+path+')')&&data.toString('ascii',8,12)==='WEBP',path)
    const key=createHash('sha256').update(data).digest('hex')
    assert(!images.has(key),'duplicate image '+path)
    images.add(key)
  }
  const room=faces.filter(f=>id===f.id)
  assert.deepEqual(room.filter(f=>f.primary).map(f=>f.dir),['NESW'[gallery[id][10]]],name)
  assert.equal([...new Set(room.map(f=>f.dir))].sort().join(''),id===6?'EW':'ENSW',name)
  assert.equal(room.length,id===6?2:id===0||id===15?5:4,name)
  assert(room.every(f=>f.t!==center),'arrival bay '+name)
  combinations.add(room.map(f=>f.dir+f.model).sort().join('/'))
  assert(layout.clear(center.x,center.z,.29,0,center.h),'blocked arrival '+name)
}
assert.equal(combinations.size,101)
// Side cupboards and the principal bays must also clear the piers, shaft
// railings and the landing of the movable bridge.
const fittings=layout.blocks.filter(b=>b.rx===1.986||b.rz===1.986)
assert.equal(fittings.length,620)
function approach(t,x,z){
  const pos={x:t.x,y:t.h,z:t.z}
  for(const [u,v] of [[x,z],[t.x,t.z]]){
    layout.walk(pos,u-pos.x,v-pos.z)
    assert(Math.hypot(pos.x-u,pos.y-t.h,pos.z-v)<.01,'blocked approach '+[t.id,t.i,t.j])
  }
}
for(const b of fittings){
  const t=layout.at(b.x,b.z,b.layer)
  assert(t!==t.zone.center,'service at arrival '+t.id)
  const dx=b.rx===.55?Math.sign(t.x-b.x):0,dz=b.rz===.55?Math.sign(t.z-b.z):0
  approach(t,b.x+dx*1.3,b.z+dz*1.3)
}
for(const {w,t,x,z,h,dx,dz,model,primary,range} of faces){
  assert(model&&!w.stair&&!w.port&&!w.door)
  assert.equal(t.h,h)
  if(primary)assert(range>=Math.hypot(x-t.zone.x,z-t.zone.z)+5.4*1.26)
  const cx=x+dx*1.02,cz=z+dz*1.02
  const bounds=layout.blocks.find(b=>b.layer===h&&b.x===cx&&b.z===cz)
  assert(bounds&&!layout.clear(cx,cz,.29,0,h),'missing collision '+t.id)
  fittings.push(bounds)
  approach(t,x+dx*2.48,z+dz*2.48)
}
for(const a of fittings)for(const b of layout.blocks)if(b!==a&&a.layer===b.layer)
  assert(Math.abs(b.x-a.x)>=b.rx+a.rx||Math.abs(b.z-a.z)>=b.rz+a.rz,'overlap '+[a.x,a.z,a.layer])
assert.deepEqual(layout.ports.map(p=>[p.room,p.to,p.dest]),[[0,0,527],[15,5,0]])
for(const {cell:t} of layout.ports)assert(layout.clear(t.x,t.z,.29,0,t.h))

// Roll a chest on every flat tile to test field placement independently of loot luck.
const stage=new T.Scene(),fixture={map:layout,active:true,state:{},current:()=>({type:'宝箱'}),prompt:()=>'开启宝箱'}
const field=fieldEvents(stage,fixture,kit,{brocade:new T.Texture()})
const gift=stage.children[0]
let chestPoses=0
for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
  for(const t of layout.tiles.values())if(!t.step){
    const pos={x:t.x,y:t.h,z:t.z}
    field.update('walk',1,pos,yaw)
    const {x,y,z}=gift.position
    assert(gift.visible&&layout.at(x,z,y)===t&&layout.clear(x,z,.57,0,y),'chest clearance '+[t.id,t.i,t.j])
    assert(Math.hypot(x-pos.x,z-pos.z)>2,'chest at player '+[t.id,t.i,t.j])
    assert(Math.abs(y-t.h)<.01)
    chestPoses++
  }
}
assert.equal(chestPoses,5317*4)
console.log('Field chest placements',chestPoses)

// Exercise the game's own radius and slope limits, in both directions.
const devices=layout.vintage.devices
assert.equal(devices.length,9)
let routes=0,stairs=0,doors=0
for(const g of devices){
  const {x,z,h}=g.trigger
  assert(layout.clear(x,z,.29,0,h),g.name)
  assert(!g.open)
  if(g.edge)assert(!layout.clear(g.edge.x,g.edge.z,.29,0,g.edge.h),g.name)
  g.open=true
}
for(const a of layout.tiles.values())for(const {to:b} of a.links){
  const pos={x:a.x,y:a.h,z:a.z}
  layout.walk(pos,b.x-a.x,b.z-a.z)
  assert(Math.hypot(pos.x-b.x,pos.y-b.h,pos.z-b.z)<.04,'blocked '+[a.id,a.i,a.j,b.id,b.i,b.j])
  if(a.step||b.step)stairs++
  if(a.id!==b.id)doors++
  routes++
}
assert.deepEqual([routes,stairs,doors],[18246,452,272])
for(const g of devices)g.open=false
console.log({rooms:combinations.size,images:images.size,faces:faces.length,devices:devices.length,routes,stairs,doors})

const camera=new T.PerspectiveCamera(55,1.6,.12,1960)

// The three falling streams used to disappear with short cylinder details at 19 m.
const jets=faces.find(f=>f.id===73&&f.primary)
const {center}=jets.t.zone
camera.position.set(center.x,center.h+1.68,center.z)
camera.rotation.set(0,Math.atan2(jets.dx,jets.dz),0,'YXZ')
camera.updateMatrixWorld()
world.update(camera.position,.016,camera,center.h)
const matrix=new T.Matrix4(),scale=new T.Vector3(),position=new T.Vector3()
let streams=0
scene.traverseVisible(o=>{
  if(!o.isInstancedMesh||o.material!==lights.surfaces.glow)return
  for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,matrix)
    position.setFromMatrixPosition(matrix)
    scale.setFromMatrixScale(matrix)
    if(Math.hypot(position.x-jets.x,position.z-jets.z)<2.4&&Math.abs(position.y-jets.h-2.4)<.7&&scale.y>1)streams++
  }
})
assert.equal(streams,3,'missing water from aisle')

function measure(label,views){
  let peak=0,batches=0,sum=0
  for(const [id,x,h,z,yaw,pitch=0] of views){
    camera.position.set(x,h+1.68,z)
    camera.rotation.set(pitch,yaw,0,'YXZ')
    camera.updateMatrixWorld()
    world.update(camera.position,.016,camera,h)
    let tris=0,calls=0
    scene.traverseVisible(o=>{
      if(!o.isInstancedMesh||!o.count)return
      calls++
      tris+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
    })
    assert(tris>0&&tris<=450000&&calls<=200,[id,yaw,tris,calls].join(' '))
    peak=Math.max(peak,tris);batches=Math.max(batches,calls);sum+=tris
  }
  console.log(label,{views:views.length,peak,batches,mean:Math.round(sum/views.length)})
}
measure('Centre',[...layout.zones.values()].flatMap(({id,center:{x,h,z}})=>
  [0,Math.PI/2,Math.PI,-Math.PI/2].map(yaw=>[id,x,h,z,yaw])))
measure('Wall',faces.map(({id,x,h,z,dx,dz})=>[id,x+dx*5.6,h,z+dz*5.6,Math.atan2(dx,dz)]))
for(const aspect of [390/844,1280/760]){
  camera.aspect=aspect
  camera.fov=48
  camera.updateProjectionMatrix()
  measure(aspect<1?'Portrait':'Landscape',[...layout.zones.values()].flatMap(({id,center:{x,h,z}})=>{
    const [yaw,pitch]=layout.survey.views[id]||[0,.025]
    return [[id,x,h,z,-yaw,pitch],...[0,Math.PI/2,Math.PI,-Math.PI/2].map(a=>[id,x,h,z,a])]
  }))
}
