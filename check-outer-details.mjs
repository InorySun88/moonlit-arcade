import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {buildCastle} from './dist/castle.js'
import {lighting} from './dist/light.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {outerChestSpot} from './dist/outer-chests.js'

const read=name=>fs.readFileSync('dist/'+name,'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {createJourney}=await import('./dist/rpg.js')
const {fieldEvents}=await import('./dist/field.js')
const map=buildMap(JSON.parse(read('area.json')))
const run=createJourney(JSON.parse(read('rules/world-map.json')),map,null,782347)
const scene=new T.Scene(),kit=solidKit(JSON.parse(read('sculta.json')))
const castle=buildCastle(scene,map,kit,lighting(scene,{}))
const camera=new T.PerspectiveCamera(55,1,.12,800)
function guard(x,z,h,dx,dz,expected){
  const p=new T.Vector3(x-1.1*dx,h+1.68,z-1.1*dz)
  assert(map.at(p.x,p.z,h)&&map.clear(p.x,p.z,.29,0,h),'illegal probe position')
  camera.position.copy(p);camera.lookAt(x,h+.985,z);camera.updateMatrixWorld()
  castle.update(p,.1,camera,h);scene.updateMatrixWorld(true)
  const meshes=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh&&o.count){o.computeBoundingSphere();meshes.push(o)}})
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
