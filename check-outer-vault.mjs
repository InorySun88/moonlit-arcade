import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {buildCastle} from './dist/castle.js'
import {vaultPlan} from './dist/outer-vault-plan.js'
import {innerShift} from './dist/outer-belfries.js'
import {lighting} from './dist/light.js'
import area from './dist/area.json' with {type:'json'}
import parts from './dist/sculta.json' with {type:'json'}

const layout=buildMap(area),{seals,sluice,postern}=layout.curtain
for(const [door,id,u,east,level,nx,nz] of [[sluice,527,81,-3,-10,0,-1],[postern,534,78,1,-3,-1,0]]){
  const t=door.trigger
  assert.deepEqual([t.id,t.u,t.v-46,t.zone.level-1],[id,u+innerShift,east,level])
  layout.walls.find(e=>e.cell===t&&e.nx===nx&&e.nz===nz&&!e.other).port={room:id}
}
const scene=new T.Scene()
const world=buildCastle(scene,layout,solidKit(parts),lighting(scene,{}))
for(const door of [sluice,postern]){
  const panel=scene.children.find(o=>o.name==='Outer Wall · '+door.name)
  const {x,h,z}=door.trigger
  const lower=panel.instanceMatrix.array[13]
  door.open=true
  world.update(new T.Vector3(x,h+1.7,z),0)
  assert(panel.instanceMatrix.array[13]>lower+4)
}
const shortcut=seals.find(s=>s.trigger.id===449)
const {cell,other}=shortcut.edge
function walk(a,b){
  const p={x:a.x,y:a.h,z:a.z}
  layout.walk(p,b.x-a.x,b.z-a.z)
  return Math.hypot(p.x-b.x,p.y-b.h,p.z-b.z)<.01
}
assert(!walk(cell,other)&&!walk(other,cell))
shortcut.open=true
const edges=layout.arches.filter(e=>e.cell.zone.grotto||e.other.zone.grotto)
assert.equal(edges.length,vaultPlan.doors.length)
edges.push(shortcut.edge)
for(const [id] of vaultPlan.rooms){
  const {cells}=layout.zones.get(id)
  for(const a of cells)for(const b of cells){
    if(Math.abs(a.u-b.u)+Math.abs(a.v-b.v)===1&&a.u+a.v<b.u+b.v)edges.push({cell:a,other:b})
  }
}
for(const {cell:a,other:b} of edges)assert(walk(a,b)&&walk(b,a),a.id+' ↔ '+b.id)
console.log('Vault routes checked in both directions:',edges.length)
