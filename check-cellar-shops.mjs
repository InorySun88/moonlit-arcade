import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import {buildMap} from './dist/area.js'
import {shopFaces} from './dist/cellar-shops.js'
import {walls} from './dist/cellar-walls.js'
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
assert.equal(faces.length,399)
assert.equal(new Set(faces.map(f=>f.t)).size,faces.length)
assert.equal(new Set(faces.map(f=>f.model)).size,56)
const evidence='design/03-scarlet-cellar/five-views/'
const prompts=fs.readFileSync(evidence+'prompt.txt','utf8').trim().split(/\r?\n\r?\n/)
const catalogue=fs.readFileSync(evidence+'coverage.md','utf8').split(/\r?\n/)
const page=fs.readFileSync(evidence+'index.html','utf8')
// The original 101-room orthographic catalogue is an archive. Verify it
// independently of the live courts, balconies, changed exits and stairs.
assert.equal(walls.length,101)
assert.equal(layout.zones.size,143)
const gallery=JSON.parse(page.match(/const rooms=(\[.*?\])\s+const get=/s)[1])
assert.equal(gallery.length,walls.length)
assert.equal(prompts.length,walls.length)
const combinations=new Set(),images=new Set()
function checkImage(path,w,h){
  const data=fs.readFileSync(evidence+path)
  assert(data.toString('ascii',8,12)==='WEBP',path)
  assert.equal(data.readUInt32LE(4)+8,data.length,path)
  // The generated sheets are simple VP8 WebP. Earlier versions have the
  // same filenames but fewer rows and would crop the wrong wall.
  if(w){
    assert.equal(data.toString('ascii',12,16),'VP8 ',path)
    assert.deepEqual([data.readUInt16LE(26)&16383,data.readUInt16LE(28)&16383],[w,h],path)
  }
  const key=createHash('sha256').update(data).digest('hex')
  assert(!images.has(key),'duplicate image '+path)
  images.add(key)
}
const flights=JSON.parse(page.match(/const flights=(\[.*\])/)[1])
const stairTiles=[...layout.tiles.values()].filter(t=>t.step)
assert.equal(stairTiles.length,208)
assert.equal(layout.steps.reduce((sum,s)=>sum+s.count,0),5712)
assert.equal(flights.length,32)
const runs=layout.steps.map(s=>{
  const run=stairTiles.filter(t=>t.step===s)
  const ends=run.flatMap(t=>t.links.filter(l=>!l.to.step).map(l=>l.to)).sort((a,b)=>a.h-b.h)
  assert.equal(ends.length,2)
  return [run[0].id,ends[0].id,ends[1].id]
})
assert.deepEqual(runs,[
  [102,102,0],[102,103,102],[104,104,0],[104,105,104],[107,107,104],
  ...flights.slice(1,5),[14,126,14],...flights.slice(6,12),[83,83,2],
  ...flights.slice(13,15),[5,87,5],...flights.slice(16,21),[64,64,125],
  ...flights.slice(22),[132,134,132],[140,140,142]
])
for(let i=0;i<flights.length/8;i++)checkImage('stairs/'+i+'.webp',1600,4000)
for(const [id,[name,type]] of gallery.entries()){
  const prompt=prompts[id],b=gallery[id][7]
  assert(prompt.includes('room '+id+' '+name+' ('+type+')'),name)
  assert(['PLAN','NORTH','EAST','SOUTH','WEST'].every(view=>prompt.includes(view)),name)
  const row=catalogue.find(line=>line.startsWith('|'+id+'|B'+b+'|'+name+'|'+type+'|'))
  assert(row,'missing catalogue entry '+name)
  const columns=row.split('|')
  assert.equal(gallery[id].length,13,name)
  assert.deepEqual(gallery[id].slice(0,6),columns.slice(3,9),name)
  assert(gallery[id][11]&&gallery[id][12],name)
  assert.equal(gallery[id][12],columns[15],name)
  const {center,footprint,cells}=layout.zones.get(id)
  // The archived five-view briefs still match the 83 untouched plans.
  if(![0,1,2,4,5,7,8,11,12,13,14,15,17,22,48,83,95,99].includes(id)){
    assert(prompt.includes(JSON.stringify(footprint))&&prompt.includes('through ['+center.i+','+center.j+']'),name)
    assert.equal(layout.zones.get(id).name,name)
    assert.equal(layout.zones.get(id).b,b)
  }
  const [outline,exits,markers]=gallery[id][9]
  assert(outline&&markers.length===4,name)
  assert(exits.length,name)
  assert.equal(gallery[id][6],columns[10],name)
  assert.equal(gallery[id][7],b,name)
  for(const [path,w,h] of [[id+'.webp'],['section/'+id+'.webp',1008,3360],['room'+id+'.webp',1600,3000],
      ['arrival/'+id+'.webp',1152,720],['arrival/touch-'+id+'.webp',390,844]]){
    assert(row.includes(']('+path+')'),path)
    checkImage(path,w,h)
  }
}
for(const {id,name,cells,center,vault,type} of layout.zones.values()){
  const exits=layout.arches.filter(({cell,other})=>cell.id===id||other.id===id).length
  if(!exits)assert(center.ladder?.trigger===center,'unreachable chamber '+name)
  if(exits===1)assert(vault||type==='隐藏Boss'||center.rear,'empty dead end '+name)
  const bearings=layout.survey.views[id]
  assert(bearings?.length===2&&bearings.every(Number.isFinite),name)
  assert(layout.clear(center.x,center.z,.29,0,center.h),'blocked arrival '+name)
  if(!id||id>=101)continue
  const room=faces.filter(f=>id===f.id)
  assert.deepEqual(room.filter(f=>f.primary).map(f=>f.dir),['NESW'[gallery[id][10]]],name)
  assert.equal([...new Set(room.map(f=>f.dir))].sort().join(''),id===6?'EW':'ENSW',name)
  assert.equal(room.length,id===6?2:id===0||id===15?5:4,name)
  assert(room.every(f=>f.t!==center),'arrival bay '+name)
  // The two guarded ports have one hoist on each side. The through
  // bridge has stores on either side of the opening at both ends.
  const rows=walls[id]
  assert.equal(rows.length,4,name)
  for(const [i,row] of rows.entries()){
    const dir='NESW'[i],group=room.filter(f=>f.dir===dir)
    assert.equal(row.length,3,name)
    if(row[1]==='span'){
      assert.equal(id,6)
      assert(!group.length&&i%2===0,name)
      const end=cells.find(t=>t.j===(i?72:85))
      const stored=layout.blocks.filter(b=>b.fitting&&b.layer===end.h&&Math.abs(b.z-end.z-(i?-1:1)*1.024)<.001&&Math.abs(b.x-end.x)<3)
      stored.sort((a,b)=>(i?-1:1)*(a.x-b.x))
      assert.deepEqual(stored.map(b=>b.fitting),[row[0],row[2]],name)
    }else if(row[1]==='sluice'){
      assert(layout.ports.some(p=>p.room===id),name)
      assert.deepEqual(group.map(f=>f.bays[0].keys[0]),[row[0],row[2]],name)
    }else{
      assert.equal(group.length,1,name)
      assert.deepEqual(group[0].bays.flatMap(b=>b.keys),row,name+' '+dir)
    }
  }
  combinations.add(room.map(f=>f.dir+f.model).sort().join('/'))
}
assert.equal(combinations.size,100)
assert.equal(new Set(gallery.map(r=>r[12])).size,gallery.length)
const loads=new Set()
scene.traverse(o=>{
  if(o.isInstancedMesh&&o.geometry.name.startsWith('Cellar / load ')){
    const name=o.geometry.name.slice('Cellar / load '.length)
    const id=Number(name.replace(/ \(far\)$/,''))
    assert(layout.zones.has(id)&&o.geometry.attributes.position.count>0&&o.geometry.index.count>0,name)
    if(!name.endsWith(' (far)'))loads.add(id)
  }
})
assert.equal(loads.size,87)
// Side cupboards and the principal bays must also clear the piers, shaft
// railings and the landing of the movable bridge.
const cupboards=layout.blocks.filter(b=>b.stock)
const installed=layout.blocks.filter(b=>b.fitting)
const islands=layout.blocks.filter(b=>b.island!==undefined)
const tea=layout.blocks.filter(b=>b.restTable)
const fittings=[...cupboards,...installed,...islands,...tea]
assert.deepEqual([cupboards.length,installed.length,islands.length,tea.length],[898,1158,1113,16])
assert.equal(installed.reduce((n,b)=>n+b.fitting.split(' ').length,0),1228)
assert.equal(new Set(installed.map(b=>layout.at(b.x,b.z,b.layer).id)).size,128)

function approach(t,x,z){
  const pos={x:t.x,y:t.h,z:t.z}
  for(const [u,v] of [[x,z],[t.x,t.z]]){
    layout.walk(pos,u-pos.x,v-pos.z)
    assert(Math.hypot(pos.x-u,pos.y-t.h,pos.z-v)<.01,'blocked approach '+[t.id,t.i,t.j])
  }
}
for(const b of cupboards){
  const t=layout.at(b.x,b.z,b.layer)
  assert(t!==t.zone.center,'service at arrival '+t.id)
  const dx=b.rx===.55?Math.sign(t.x-b.x):0,dz=b.rz===.55?Math.sign(t.z-b.z):0
  approach(t,b.x+dx*1.3,b.z+dz*1.3)
}
// Each free-standing load is anchored between four walkable cells. Approach
// from one cell, walk all the way around the load and return to that cell.
for(const {x,z,layer:h,rx,rz,island:id} of islands){
  const pos={x:x+3.8,y:h,z:z+3.8}
  assert(!layout.clear(x,z,.29,0,h),'missing island collision '+id)
  for(const [u,v] of [[1,1],[-1,1],[-1,-1],[1,-1],[1,1],[0,0]]){
    const a=x+(u?u*(rx+.62):3.8),b=z+(v?v*(rz+.62):3.8)
    layout.walk(pos,a-pos.x,b-pos.z)
    assert(Math.hypot(pos.x-a,pos.y-h,pos.z-b)<.01,'blocked aisle '+[id,x,z])
  }
}
const baysSeen=new Set()
for(const {w,t,h,dx,dz,model,primary,range,bays} of faces){
  assert(model&&!w.stair&&!w.port&&!w.door)
  assert.equal(t.h,h)
  for(const {t:cell,w:edge,keys,shift=0} of bays){
    const x=edge.x+shift,z=edge.z
    if(primary)assert(range>=Math.hypot(x-t.zone.x,z-t.zone.z)+5.4*1.26)
    if(edge.door){
      assert(!edge.gate&&!edge.stair&&['door','aisle','curtain'].includes(keys[0]))
      continue
    }
    assert(!edge.stair&&!edge.port&&!baysSeen.has(cell),'reused bay '+t.id)
    baysSeen.add(cell)
    const cx=x+dx*1.02,cz=z+dz*1.02
    const bounds=installed.find(b=>b.layer===h&&b.x===cx&&b.z===cz)
    assert.equal(bounds?.fitting,keys.join(' '),'wrong fitting '+t.id)
    assert(!layout.clear(cx,cz,.29,0,h),'missing collision '+t.id)
    const reach=keys.length===1&&keys[0].endsWith('Settle')?3.12:2.48
    approach(cell,x+dx*reach,z+dz*reach)
  }
}
assert.equal(baysSeen.size,1094)
// The new bays are fitted directly to their rooms, outside the legacy catalogue.
const extra=installed.filter(b=>{
  const t=layout.at(b.x,b.z,b.layer)
  return t.id===0||t.id>=101
})
assert.equal(extra.length,60)
for(const b of extra){
  const t=layout.at(b.x,b.z,b.layer)
  assert(!t.step&&!layout.clear(b.x,b.z,.29,0,t.h))
  approach(t,b.x+Math.sign(t.x-b.x)*1.46,b.z+Math.sign(t.z-b.z)*1.46)
}
for(const a of fittings){
  assert([a.x,a.z,a.layer,a.rx,a.rz,a.top].every(Number.isFinite)&&a.top>0)
  for(const b of layout.blocks)if(b!==a&&a.layer===b.layer)
    assert(Math.abs(b.x-a.x)>=b.rx+a.rx||Math.abs(b.z-a.z)>=b.rz+a.rz,'overlap '+[a.x,a.z,a.layer])
}
console.log('Cellar fittings',{bays:baysSeen.size,triplets:(walls.length-1)*4,blocks:fittings.length})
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
assert.equal(chestPoses,5577*4)
console.log('Field chest placements',chestPoses)

// Exercise the game's own radius and slope limits, in both directions.
const devices=layout.vintage.devices
assert.equal(devices.length,5)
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
assert.deepEqual([routes,stairs,doors],[18938,492,362])
for(const g of devices)g.open=false
console.log({rooms:layout.zones.size,images:images.size,faces:faces.length,devices:devices.length,routes,stairs,doors})

// The two drawbridge leaves share ironwork but keep their own transforms and oak cuts.
const leaves=scene.children.filter(o=>o.name==='Outer Wall · 断层吊桥')
assert(leaves.length>0&&new Set(leaves.map(o=>o.geometry)).size*2===leaves.length)
assert.equal(new Set(leaves.map(o=>o.instanceMatrix)).size,leaves.length)
const grain=scene.children.filter(o=>o.name==='Outer Wall · 吊桥木纹')
assert.equal(new Set(grain.map(o=>o.geometry)).size,2)

// Diverting the lower spill leaves both upper flows running. Opening
// the pressure valve stops all three. The stream bottoms stay at impact.
const falls=scene.children.filter(o=>o.name==='Scarlet Cellar · overflow')
const diverter=devices.find(g=>g.trigger.id===87)
const t=diverter.trigger,eye=new T.Vector3(t.x,t.h+1.68,t.z)
const flowing=dt=>{
  world.update(eye,dt)
  return falls.map(o=>o.visible)
}
const sill=layout.zones.get(0).center
world.update(new T.Vector3(sill.x,sill.h+1.68,sill.z),0)
assert.deepEqual(falls.map(o=>o.visible),[true,false,false,false])
assert.deepEqual(flowing(0),[false,true,true,true])
const spill=falls[3],impact=spill.boundingSphere.center.y
const low=spill.geometry.boundingBox.min.y
diverter.open=true
assert.deepEqual(flowing(.9),[false,true,true,true])
const transform=spill.instanceMatrix.array
assert(transform[5]>0&&transform[5]<1&&spill.boundingSphere.center.y<impact)
assert(Math.abs(transform[13]+low*transform[5]-(low-90))<.001)
assert.deepEqual(flowing(2),[false,true,true,false])
diverter.open=false
layout.vintage.pressure.open=true
assert.deepEqual(flowing(6),[false,false,false,false])
layout.vintage.pressure.open=false
assert.deepEqual(flowing(.1),[false,true,true,true])

// The three seals reflect independent conditions, even when a player
// arrives via the Avenue first. No hidden duplicate lit meshes.
const marks=scene.children.filter(o=>o.name.endsWith('逆潮闸 · 印记'))
assert.equal(marks.length,3)
assert(marks.every(o=>!o.visible))
const {pressure,crossing,tide}=layout.vintage
const conditions=[pressure,crossing,layout.avenue.outerGate]
const gateEye=new T.Vector3(tide.trigger.x,tide.trigger.h+1.68,tide.trigger.z)
for(let state=7;state>=0;state--){
  conditions.forEach((g,i)=>g.open=!!(state&1<<i))
  world.update(gateEye,0)
  assert(marks.every(o=>o.visible))
  assert.deepEqual(marks.map(o=>o.material===lights.surfaces.glow),conditions.map(g=>g.open))
}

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
  let peak=0,batches=0,sum=0,peakRoom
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
    assert(tris>0&&tris<=450000&&calls<=200,[id,x,z,yaw,tris,calls].join(' '))
    if(tris>peak){peak=tris;peakRoom=id}
    batches=Math.max(batches,calls)
    sum+=tris
  }
  console.log(label,{views:views.length,peak,peakRoom,batches,mean:Math.round(sum/views.length)})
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

// A wide, oblique view sees several rows of vaults at once. Include the
// busiest aisle cells as well as the centres used by the map.
camera.aspect=16/9
camera.fov=74
camera.updateProjectionMatrix()
const wide=[...layout.zones.values()].flatMap(({id,center:{x,h,z}})=>
  [1,3,5,7].map(n=>[id,x,h,z,n*Math.PI/4,.05]))
for(const [id,i,j] of [[5,-7,50],[10,8,55],[86,13,50],[88,18,45],[88,17,44]]){
  const {x,h,z}=layout.zones.get(id).cells.find(t=>t.i===i&&t.j===j)
  for(let n=0;n<8;n++)wide.push([id,x,h,z,n*Math.PI/4,.05])
}
measure('Wide',wide)

// Opt in to the full walkable area, including every stair and landing.
if(process.argv.includes('--all-views')){
  const all=[...layout.tiles.values()].flatMap(({id,x,h,z})=>
    Array.from({length:8},(_,i)=>[id,x,h,z,i*Math.PI/4,.05]))
  assert.equal(all.length,5785*8)
  for(const [fov,aspect] of [[48,1280/760],[74,16/9]]){
    camera.aspect=aspect
    camera.fov=fov
    camera.updateProjectionMatrix()
    measure('All tiles '+fov,all)
  }
  // Main and distant geometry can share vertex buffers. Measure after
  // visiting every room, when the dynamic instance arrays have grown.
  const buffers=new Set()
  scene.traverse(o=>{
    if(!o.isInstancedMesh)return
    for(const attr of [o.instanceColor,o.instanceMatrix,o.geometry.index,...Object.values(o.geometry.attributes)]){
      if(attr)buffers.add((attr.data||attr).array.buffer)
    }
  })
  console.log('Instanced buffers (bytes)',[...buffers].reduce((n,b)=>n+b.byteLength,0))
}
