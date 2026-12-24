// Run: node check-atmosphere-material-lifetime.mjs
// Check Three resource identities and lifetimes; full-render timings are measured in a browser.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {atmosphere} from './dist/light.js'
import './check-texture-decode.mjs'

const uniforms=()=>({time:{value:1},limit:{value:-20},pixels:{value:300}})
const U=uniforms(),resources={}
function district(seed,shared,uniforms,chapel=false){
  const scene=new T.Scene(),map={tiles:Array.from({length:seed+3},(_,i)=>({x:i,h:seed,z:-i}))}
  if(chapel)map.chapel={basin:new T.Vector3(1,2,3)}
  atmosphere(scene,map,{flames:[[seed,1,0,.15]],stages:[10],beamSites:[[1,3,5,1,1]]},uniforms,shared)
  return scene
}
function snapshot(scene){
  return scene.children.map(({geometry,material})=>({
    vertex:material.vertexShader,fragment:material.fragmentShader,defines:{...material.defines},
    flags:[material.depthWrite,material.transparent,material.blending,material.side,material.forceSinglePass],
    attrs:Object.fromEntries(Object.entries(geometry.attributes).map(([k,v])=>[k,[...v.array]])),index:geometry.index&&[...geometry.index.array],
  }))
}
function unload(scene,persistent){
  const owned=new Set(),counts={geo:0,mat:0}
  scene.traverse(obj=>{
    for(const item of [obj.geometry,obj.material])if(item&&!owned.has(item)){
      owned.add(item)
      item.addEventListener('dispose',()=>{counts[item.isMaterial?'mat':'geo']++})
    }
  })
  scene.clear()
  for(const x of owned)if(!persistent.has(x))x.dispose()
  return counts
}
const a=district(1,resources,U),original=[...a.children]
assert.deepEqual(Object.keys(resources).sort(),['beam','dust','ember'])
assert.equal(new Set(original.map(x=>x.material)).size,3)
assert.equal(resources.ember.defines.EMBER,1)
assert.equal(resources.dust.defines.EMBER,undefined)
for(const m of Object.values(resources)){
  assert.equal(m.uniforms.time,U.time)
  assert.equal(m.uniforms.limit,U.limit)
  assert.equal(m.uniforms.pixels,U.pixels)
}
const owned=new Set(Object.values(resources))
assert.deepEqual(unload(a,owned),{geo:3,mat:0})
for(const [seed,chapel] of [[2,false],[3,true],[1,false]]){
  const s=district(seed,resources,U,chapel),independent=district(seed,{},uniforms(),chapel)
  assert.deepEqual(snapshot(s),snapshot(independent),'generated shaders, flags and all district geometry match an independently created set')
  assert.equal(owned.size,3);assert.equal(new Set(Object.values(resources)).size,3)
  for(const item of s.children){
    assert.ok(!original.some(o=>o.geometry===item.geometry),'geometry must not be retained between districts')
    assert.equal(owned.has(item.material),!item.isLineSegments,'chapel rain must stay district-owned')
    if(!item.isLineSegments)assert.ok(!independent.children.some(o=>o.material===item.material),'do not share between renderers')
  }
  assert.deepEqual(unload(s,owned),{geo:chapel?4:3,mat:chapel?1:0})
}
console.log('Three atmosphere materials are renderer-local; district geometry and chapel rain remain disposable.')
