// Run from a full checkout: node --expose-gc check-regalia-lifetime.mjs
// Three's CPU geometry only; no browser, GL context or timing threshold.
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setImmediate as nextTurn} from 'node:timers/promises'

assert.equal(typeof global.gc,'function','Run with node --expose-gc')
const dist=process.argv[2]?pathToFileURL(resolve(process.argv[2])+'/'):new URL('./dist/',import.meta.url)
const [T,{regalia}]=await Promise.all(['vendor/three.js','magic.js'].map(p=>import(new URL(p,dist))))

// Weak probes must not keep the discarded source buffers alive themselves.
function createdBy(fn){
  const refs=[],seen=new WeakSet(),old=T.BufferGeometry.prototype.setAttribute
  T.BufferGeometry.prototype.setAttribute=function(name,a){
    if(name==='position'&&!seen.has(this)){seen.add(this);refs.push(new WeakRef(this))}
    return old.call(this,name,a)
  }
  try{fn();return refs}finally{T.BufferGeometry.prototype.setAttribute=old}
}
function resources(scene){
  const nodes=new Set(),geometries=new Set(),materials=new Set()
  scene.traverse(o=>{
    nodes.add(o)
    if(o.geometry)geometries.add(o.geometry)
    if(o.material)for(const m of [].concat(o.material))materials.add(m)
  })
  return {nodes,geometries,materials}
}
function temporary(refs,live){
  const buffers=g=>[g.index,...Object.values(g.attributes)].filter(Boolean).map(a=>a.array.buffer)
  const onMesh=new Set([...live].flatMap(buffers)),seen=new Set(),geometries=[],arrays=[]
  for(const ref of refs){
    const g=ref.deref()
    if(!g||live.has(g))continue
    geometries.push(ref)
    for(const b of buffers(g))if(!onMesh.has(b)&&!seen.has(b)){
      seen.add(b);arrays.push([new WeakRef(b),b.byteLength])
    }
  }
  return {geometries,arrays}
}
const scene=new T.Scene(),grip=new T.Group(),offhand=new T.Group()
scene.add(grip,offhand)
let rig,disposals=0
const restore=[T.BufferGeometry.prototype,T.Material.prototype].map(p=>{
  const old=p.dispose
  p.dispose=function(...a){disposals++;return old.apply(this,a)}
  return ()=>{p.dispose=old}
})
let temps,resident,warmAllocations
try{
  const first=createdBy(()=>{rig=regalia(grip,offhand,scene)})
  temps=temporary(first,resources(scene).geometries)
  assert.ok(temps.arrays.length,'Fixture must include distinct pre-merge work buffers')
  const families=['katana','daggers','greatsword','hammer','spear','bow','whip','special']
  const mark=new T.Vector3(.6,.9,-1.3)
  function pose(family,step){
    rig.equip(family,step%2?0x65dcff:0xffcb4f)
    rig.pose(.23*step,.2,0,.4,.91,{move:'fan',pull:.4,flight:.36,reach:.44,weight:.8},mark)
  }
  families.forEach(pose)
  resident=resources(scene)
  warmAllocations=createdBy(()=>{
    for(let i=0;i<36;i++)families.forEach((f,j)=>pose(f,i+j))
    rig.hide();rig.apply(0xbf425f)
  }).length
  const final=resources(scene)
  for(const k of Object.keys(resident))assert.deepEqual([...final[k]],[...resident[k]],'An existing '+k+' object was replaced')
  assert.equal(warmAllocations,0,'Revisiting built families must not recreate geometry')
  assert.equal(disposals,0,'A switch must not dispose the cached resources')
}finally{restore.forEach(fn=>fn())}

// WeakRef targets are kept through the current JS job. Collect after yielding;
// keep the real rig and its attached meshes in use past the last collection.
for(let i=0;i<8;i++){await nextTurn();global.gc()}
const keptGeom=temps.geometries.filter(r=>r.deref()).length
const kept=temps.arrays.filter(([r])=>r.deref()),bytes=kept.reduce((n,[,v])=>n+v,0)
console.log(JSON.stringify({temporaryGeometries:keptGeom,temporaryBuffers:kept.length,temporaryBytes:bytes,
  repeatEquips:288,repeatGeometries:warmAllocations,disposals,residentGeometries:resident.geometries.size}))
assert.equal(keptGeom,0,'Fresh katana still retains unattached geometry after material joining')
assert.equal(bytes,0,'Fresh katana still retains unattached backing buffers')
assert.equal(rig.family,'katana')
assert.ok(scene.children.includes(grip)&&grip.children.includes(rig.root))
