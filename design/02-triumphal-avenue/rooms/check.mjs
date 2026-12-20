// Run from the repository root with node design/02-triumphal-avenue/rooms/check.mjs
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {buildMap} from '../../../dist/area.js'
import {solidKit} from '../../../dist/geometry.js'
import {buildCastle} from '../../../dist/castle.js'
import {lighting} from '../../../dist/light.js'
import {avenueTours,towerSite} from '../../../dist/avenue-plan.js'
import {Matrix4,Box3,PerspectiveCamera,Raycaster,Scene,Texture,Vector3} from '../../../dist/vendor/three.js'
import {studies} from '../../../dist/avenue-studies.js'
import {patrolLane,fieldInitiative} from '../../../dist/field-patrol.js'
import './rooms.js'

const file=name=>readFileSync(new URL(name,import.meta.url))
const dist=name=>file('../../../dist/'+name).toString()
const rules=vm.createContext({console,structuredClone})
for(const [,src] of dist('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(dist(src),rules,{filename:src})
globalThis.SoulGame=rules.SoulGame
const {createJourney,X}=await import('../../../dist/rpg.js')
const world=JSON.parse(dist('rules/world-map.json')),entry=buildMap(JSON.parse(dist('area.json')))
const run=createJourney(world,entry,{getItem(k){return this[k]},setItem(k,v){this[k]=v}},782347)
const {fieldEvents}=await import('../../../dist/field.js')
const map=run.area(1),scene=new Scene()
const kit=solidKit(JSON.parse(dist('sculta.json')))
const castle=buildCastle(scene,map,kit,lighting(scene,{}))
const {enterCity}=await import('../../../check-castle.mjs')
enterCity(run)
const rooms=globalThis.avenueRooms
assert.equal(rooms.length,315)
assert.equal(new Set(rooms.map(q=>q.note)).size,rooms.length)
assert.equal(rooms.length,map.zones.size)
assert.equal(studies.length,rooms.length)
assert.equal(new Set(studies.map(row=>row.join(' '))).size,rooms.length)
assert.equal(map.shortcuts.length,4)
assert.equal(map.arches.length,368)
assert.equal(map.ports.length,5)
assert.equal(map.steps.length,190)
for(const [key,[index,bearing]] of Object.entries(avenueTours)){
  const t=map.zones.get(+key).cells[index]
  assert(t&&!t.bridgeGate&&map.clear(t.x,t.z,.29,0,t.h),'blocked map preview '+key)
  assert(!map.ports.some(p=>p.room===+key),'port preview overridden '+key)
  assert(Number.isFinite(bearing)&&Math.abs(bearing)<=180,'invalid bearing '+key)
}
for(const [id,top,count] of [[119,1.04,7],[299,1.04,4],[254,1.32,6]]){
  const bays=map.blocks.filter(b=>b.top===top&&b.layer!=null&&map.at(b.x,b.z,b.layer)?.id===id)
  assert.equal(bays.length,count,'bed or stand bays '+id)
  for(const b of bays){
    const t=map.at(b.x,b.z,b.layer)
    assert(!map.clear(b.x,b.z,.29,0,b.layer))
    assert(map.clear(t.x+Math.sign(b.x-t.x)*1.573,t.z,.29,0,b.layer))
  }
}
assert.equal(Object.keys(avenueTours).length,266)
// A whole ground-level frontage shares one marker in the world map.
const openings=map.arches.slice()
for(const cell of map.tiles.values())if(!cell.h){
  for(const [nx,nz] of [[1,0],[0,-1]]){
    const other=map.at(cell.x+7.6*nx,cell.z+7.6*nz,0)
    if(other?.h!==0||other.id===cell.id)continue
    const shared=e=>e.cell===cell&&e.other===other
    if(!map.arches.some(shared)&&!map.walls.some(shared))
      openings.push({cell,other,nx,nz,x:cell.x+3.8*nx,z:cell.z+3.8*nz,frontage:true})
  }
}
assert.equal(openings.length,419)
const hashes=new Set()
function photo(path){
  const data=file(path)
  assert.equal(data.toString('ascii',0,4),'RIFF',path)
  assert.equal(data.toString('ascii',8,12),'WEBP',path)
  assert.equal(data.readUInt32LE(4)+8,data.length,path)
  const digest=createHash('sha256').update(data).digest('hex')
  assert(!hashes.has(digest),'Repeated capture in '+path)
  hashes.add(digest)
}
let chests=0,guards=0,sites=0,tiles=0
for(const [id,q] of rooms.entries()){
  const room=map.zones.get(id),where=id+' '+q.name
  assert.equal(q.name,room.name,where)
  assert.equal(q.type,room.type,where)
  assert.equal(q.tiles.length,room.cells.length,where)
  assert.equal(q.w,room.d,where)
  assert.equal(q.d,room.w,where)
  assert(q.note&&q.focus.length&&q.focus[0][3]===studies[id][1],where)
  assert(q.render.length===4&&q.render.every(x=>Number.isInteger(x)&&x>0),where)
  const x0=Math.min(...room.cells.map(t=>t.x))-3.8,z0=Math.min(...room.cells.map(t=>t.z))-3.8
  for(const [a,b,c] of [q.camera[0],q.camera[2]]){
    const x=x0+a,z=z0+c,y=map.floor(x,z,false,room.height)
    const t=map.at(x,z,y),height=room.height+b-y
    assert(t&&map.clear(x,z,.29,0,y)&&height>1.57&&height<1.86,where+' camera')
    if(id!==65&&id!==66)assert.equal(t.id,id,where+' camera')
    const eye={x:t.x,y:map.floor(t.x,t.z,false,y),z:t.z}
    map.walk(eye,x-t.x,z-t.z)
    assert(Math.hypot(eye.x-x,eye.y-y,eye.z-z)<.01,where+' walk to camera')
  }
  const prompt=file('art/'+id+'.txt').toString()
  for(const detail of [q.name,'PLAN','NORTH','EAST','SOUTH','WEST'])assert(prompt.includes(detail),where+' '+detail)
  for(const folder of ['art','before','live','model','cardinal','play','mobile'])photo(folder+'/'+id+'.webp')
  if([0,38,65,66,68,261,301].includes(id))photo('open/'+id+'.webp')
  const cell=(x,y)=>room.cells.find(t=>t.v===room.v+x&&t.u===room.u+room.w-1-y)
  const entrances=[...openings,...map.walls.filter(e=>e.shortcut||e.port)].filter(e=>e.cell.id===id||e.other?.id===id)
  assert.equal(q.edges.length,entrances.length,where+' entrances')
  for(const [x,y,d,to,kind] of q.edges){
    const t=cell(x,y)
    const index=entrances.findIndex(e=>(e.cell===t||e.other===t)&&
      Math.hypot(t.x+3.8*[0,1,0,-1][d]-e.x,t.z+3.8*[-1,0,1,0][d]-e.z)<.01)
    assert(index>=0,where+' exit')
    const [e]=entrances.splice(index,1)
    const other=e.cell===t?e.other:e.cell
    if(e.port)assert.equal(typeof to,'string',where)
    else assert.equal(to,other.id,where)
    assert.equal(kind,e.frontage?'街':e.port?'门':e.shortcut?'闸':e.stair?(t.h<other.h?'上阶':'下阶'):'',where)
  }
  const gameRoom=run.room(id,1)
  const boxes=new Set(gameRoom.events.filter(e=>e.type==='chest').map(e=>e.cell))
  if(q.type==='宝箱'&&gameRoom.defaultEvents!==false)boxes.add(X.endCell(X.layout(gameRoom)))
  const post=run.patrol(1,room)
  if(post){
    guards++
    assert(patrolLane(map,post)?.length>3.5,where+' patrol length')
    for(let i=0;i<100;i++){
      const p=run.guardPose(post,i/5)
      assert(map.at(p.x,p.z,p.y)===post&&map.clear(p.x,p.z,.32,0,p.y),where+' patrol')
      assert.equal(fieldInitiative(map,p,p,p.yaw,true),'player',where+' field strike')
    }
  }
  for(const [x,y,kind,chest] of q.tiles){
    const t=cell(x,y)
    assert(t,where)
    assert.equal(kind,t.cut?1:t.bridgeGate?2:0,where)
    assert.equal(!!chest,boxes.has(t.cell),where+' chest')
    assert.equal(map.clear(t.x,t.z,.29,0,t.h),!t.bridgeGate,where)
    tiles++
  }
  for(const index of boxes){
    const t=room.cells.find(t=>t.cell===index)
    assert(run.travel(1,{x:t.x,y:t.h,z:t.z},0).ok,where+' chest '+index)
    assert.equal(run.prompt(),'开启宝箱',where)
    for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
      const stage=new Scene(),field=fieldEvents(stage,run,kit,{brocade:new Texture()})
      field.update('walk',1,{x:t.x,y:t.h,z:t.z},yaw)
      const gift=stage.children[0],p=gift.position
      assert(gift.visible&&map.at(p.x,p.z,p.y)===t&&map.clear(p.x,p.z,.57,0,p.y),where+' gift '+yaw)
      assert(Math.hypot(p.x-t.x,p.z-t.z)>2,where+' gift behind player')
    }
    assert(run.interact().ok,where+' interaction')
    assert.notEqual(run.prompt(),'开启宝箱',where+' repeated reward')
    chests++
  }
  for(const [x,y,d,,,hanging] of q.focus){
    sites++
    if(d===null){assert([34,65,66].includes(id),where);continue}
    const t=cell(x,y)
    const dx=[0,1,0,-1][d],dz=[-1,0,1,0][d]
    assert(map.walls.some(e=>!e.port&&!e.shortcut&&!e.exit&&(e.cell===t||e.other===t)&&
      Math.hypot(t.x+3.8*dx-e.x,t.z+3.8*dz-e.z)<.01),where+' wall')
    assert.equal(map.clear(t.x+2.982*dx,t.z+2.982*dz,.03,0,t.h),!!hanging,where+' furnishing')
    assert(map.clear(t.x+1.573*dx,t.z+1.573*dz,.29,0,t.h),where+' aisle')
  }
}
assert.equal(tiles,2030)
photo('clearance/59-before.webp')
photo('clearance/59-after.webp')
assert.equal(hashes.size,2214)
assert.equal(rooms.filter(q=>q.actions?.length).length,18)
for(const q of rooms)for(const [file,label] of q.actions||[]){
  assert(label&&/^[a-z]+\d+-[a-z]+$/.test(file))
  photo('actions/'+file+'.webp')
}
assert.equal(hashes.size,2264)
assert.equal(sites,764)
assert.equal(rooms.flatMap(q=>q.focus).filter(f=>f[5]).length,4)
assert.equal(rooms.flatMap(q=>q.focus).filter(f=>f[2]===null).length,3)
assert.equal(chests,35)
assert.equal(guards,26)
assert.equal(rooms.filter(q=>q.type==='宝箱').length,32)
// See the physical tower through the east lancet from the brass sighting mark.
const tower=towerSite(map,false),face=map.walls.find(e=>e.cell.id===261&&e.other?.id===262)
const target=new Vector3(tower.x,tower.focus,tower.z+20.46)
const eye=new Vector3(face.x-7.76,face.cell.h+1.741,face.z+7.76*(face.z-target.z)/(target.x-face.x))
assert(map.clear(eye.x,eye.z,.29,0,face.cell.h))
const camera=new PerspectiveCamera(27,1.6,.115,1960)
function visible(point,look,h){
  camera.position.copy(point)
  camera.lookAt(look)
  camera.updateMatrixWorld()
  castle.update(camera.position,0,camera,h)
  scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();meshes.push(o)}})
  return meshes
}
const meshes=visible(eye,target,face.cell.h)
for(const dy of [-14,0,14]){
  const q=target.clone()
  q.y+=dy
  const ray=new Raycaster(eye,q.clone().sub(eye).normalize(),.115)
  const hit=ray.intersectObjects(meshes,false)[0]
  assert(hit&&hit.point.distanceTo(q)<6,'Clock Window sightline')
}
// The collision map alone cannot catch a decorative ledge or a hanging corbel.
// Cast both ways through the visible model at the closest walkable points.
const clearance=[
  [4,13.284,2.874],[9,-32.555,10.713],[55,57.76,-69.008],[59,-86.4,10.49],
  [75,-65.287,-147.513],[95,65.494,-243.2],[106,118.56,-350.208],[118,-81.68,-116.559],
  [144,-103.43,-601.045],[197,-56.313,-268.634],[206,-4.726,-421.113],
  [219,-18.313,-451.513],[314,324.166,-848.087]
]
camera.fov=71
camera.updateProjectionMatrix()
for(const [id,x,z] of clearance){
  const h=map.zones.get(id).height
  assert(map.at(x,z,h)?.id===id&&map.clear(x,z,.29,0,h),'standing point '+id)
  const meshes=visible(new Vector3(x,h+1.5,z+2.1),new Vector3(x,h+1.1,z),h)
  for(const s of [-1,1]){
    const ray=new Raycaster(new Vector3(x,h+(s>0?.212:1.984),z),new Vector3(0,s,0),0,1.772)
    assert(!ray.intersectObjects(meshes,false).length,'body clearance '+id)
  }
}
// Trip the same battery levers a player uses. The decorations and rails must
// descend with the planks, clear both piers and leave a flat central passage.
for(const g of map.batteries){
  const deck=scene.getObjectByName('Drawbridge '+g.bridge)
  const t=map.tiles.get(g.u+','+g.v),trigger=map.zones.get(g.room).cells.find(t=>t.cell===g.cell)
  const M=new Matrix4(),bounds=new Box3(),local=[]
  deck.geometry.computeBoundingBox()
  let previous=Infinity
  assert(!g.open&&!map.clear(t.x,t.z,.29,0,t.h))
  assert(run.travel(1,{x:trigger.x,y:trigger.h,z:trigger.z},0).ok)
  assert(run.interact().cut&&g.open)
  for(let frame=0;frame<=600;frame++){
    castle.update(eye,frame?1/600:0,camera,face.cell.h)
    deck.getMatrixAt(17,M)
    const y=M.elements[13]
    assert(y<=previous+.00001)
    if(!frame)assert(y>7.1)
    if(frame===600)assert(Math.abs(y+.11)<.00001)
    previous=y
    deck.getMatrixAt(0,M)
    const inverse=M.clone().invert()
    for(let i=0;i<deck.count;i++){
      deck.getMatrixAt(i,M)
      bounds.copy(deck.geometry.boundingBox).applyMatrix4(M)
      const {min,max}=bounds
      const flank=Math.max(max.z-t.z,t.z-min.z)
      if(flank>3.18){
        const near=(g.side>0?min.x-t.x:t.x-max.x)
        const far=(g.side>0?max.x-t.x:t.x-min.x)
        assert(near> -3.41,'landing pier '+g.bridge)
        // Only the two eyelets project outside the cable line.
        if(flank>3.609)assert(far<3.29&&flank>=3.653,'hoist '+g.bridge)
      }
      if(frame===600&&min.z<t.z+3.2&&max.z>t.z-3.2)assert(max.y<.07,'deck trim '+g.bridge)
      const relative=M.premultiply(inverse).elements
      if(frame===0)local.push(relative.slice())
      else assert(relative.every((v,k)=>Math.abs(v-local[i][k])<.0002),'detached bridge detail '+g.bridge)
    }
  }
  assert(map.clear(t.x,t.z,.29,0,t.h))
}
// Sample the full walk between cell centres and a 2.52 m strip across each
// threshold. Compare each lateral line to the original footprint, including
// asymmetrical obstructions such as the battery at 014 and the tomb at 206.
function sweep(){
  const pass=[]
  for(const {cell,other,nx,nz} of openings){
    for(const [a,b] of [[cell,other],[other,cell]])for(let i=-30;i<=30;i++){
      const half=i?1.26:3.8,dx=(b.x-a.x)*half/7.6,dz=(b.z-a.z)*half/7.6
      const x=(a.x+b.x)/2+i*.1*nz,z=(a.z+b.z)/2+i*.1*nx
      const p={x:x-dx,z:z-dz,y:map.floor(x-dx,z-dz,false,a.h)}
      const free=map.clear(p.x,p.z,.29,0,p.y)
      map.walk(p,dx*2,dz*2)
      const ok=free&&Math.hypot(p.x-x-dx,p.y-map.floor(x+dx,z+dz,false,b.h),p.z-z-dz)<.045
      if(!i)assert(ok,a.id+' → '+b.id)
      pass.push(ok)
    }
  }
  return pass
}
// Walk Crown Banner Walk in the mounted scene. A camera turn in place
// cannot raise risk. A roaming formation must still reach the player here.
const street=map.zones.get(7),start=street.cells[0],end=street.cells.at(-1)
const walker={x:start.x,y:start.h,z:start.z}
assert(run.travel(1,walker,0).ok)
assert(!run.patrol(1,street)&&run.risk==='low')
assert(!run.walkRisk(walker,Math.PI,0)&&!run.state.roomExploration.fieldRisk)
const bands=new Set([run.risk])
for(let pass=0;pass<8&&!run.state.battle;pass++){
  const stop=pass%2?start:end
  const step=(stop.z-walker.z)/100
  for(let i=0;i<100&&!run.state.battle;i++){
    const z=walker.z
    map.walk(walker,0,step)
    assert(Math.abs(walker.z-z-step)<.001&&map.at(walker.x,walker.z,walker.y).id===7)
    run.enter(walker,0)
    run.walkRisk(walker,0,Math.abs(z-walker.z))
    if(!run.state.battle)bands.add(run.risk)
  }
}
assert.deepEqual([...bands],['low','rising','high'])
assert(run.state.battle?.encounterContext.roaming&&!run.state.battle.fieldInitiative)
const traversals=sweep()
const furniture=map.blocks.filter(b=>b.layer!=null&&[4.4,1.04,1.32].includes(b.top))
assert.equal(furniture.length,774)
for(const block of furniture){
  const t=map.at(block.x,block.z,block.layer)
  assert(t?.zone&&map.clear(t.x,t.z,.29,0,t.h),'no safe cell for a pre-update save')
  map.blocks.splice(map.blocks.indexOf(block),1)
}
map.index()
const original=sweep()
for(const [i,open] of original.entries()){
  const {cell,other}=openings[Math.floor(i/122)]
  assert.equal(traversals[i],open,cell.id+' ↔ '+other.id+' at '+(i%61-30)*10+' cm')
}
console.log({rooms:rooms.length,tiles,sites,images:hashes.size,chests,guards,clearance:clearance.length,directions:openings.length*2,
  traversals:traversals.length,open:traversals.filter(Boolean).length})
