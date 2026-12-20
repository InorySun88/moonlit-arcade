import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {buildCastle} from './dist/castle.js'
import {lighting} from './dist/light.js'
import {wallDirections,birth,wallOffset} from './dist/outer-wall-plan.js'
import {outerChestSpot} from './dist/outer-chests.js'

const read=name=>fs.readFileSync('dist/'+name,'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {createJourney,restoreCell,saveSlot}=await import('./dist/rpg.js')
const {fieldEvents}=await import('./dist/field.js')
const map=buildMap(JSON.parse(read('area.json')))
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
const path=wallDirections(map,map.zones.get(0).cells[0])
assert.equal(path.get(map.zones.get(43).cells[0]).steps,20)
assert.equal(path.get(map.curtain.gate.trigger).steps,26)
assert.deepEqual([...map.tiles.values()].filter(t=>!path.has(t)).map(t=>t.id).sort(),[502,508])
assert.equal(map.lift.stops.length,0)
for(const t of map.tiles.values()){
  const goal={x:t.x,y:t.h,z:t.z,yaw:.67}
  assert(restoreCell(map,goal)===t,t.zone.name)
  assert.equal(goal.yaw,.67)
}
// The unopened and fully unlocked maps must both offer a stable flat spot in
// every accessible event cell; the approach stays in the original cell/layer.
const start=map.zones.get(0).cells[0]
function inspectSpots(){
  const cells=wallDirections(map,start)
  for(const tile of cells.keys()){
    if(tile.zone.type!=='宝箱')continue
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
assert.equal(inspectSpots(),map.tiles.size-2)
for(const gate of map.curtain.devices)gate.open=true
assert.equal(inspectSpots(),map.tiles.size)

// An overhead pipe, pendant or arch can clip the follow camera without
// touching a floor collider. Trace the actual meshes above the stair treads.
const up=new T.Vector3(0,1,0)
for(const {cell,other,x,z,nx,nz} of map.arches){
  if(!cell.steps&&!other.steps)continue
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
console.log('01 verified',map.zones.size,'rooms,',map.tiles.size,'cells,',map.steps.length,'stairs and five named rewards.')
