// Run: node check-atmosphere-material-lifetime.mjs
// Check Three resource identities and lifetimes; full-render timings are measured in a browser.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {atmosphere} from './dist/light.js'
import './dist/geometry.js'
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

// Shadow casters: one depth material per kind of mesh, so drawing them in turn never rebuilds a program key.
const plain=()=>new T.BoxGeometry(),mat=new T.MeshStandardMaterial({map:new T.Texture()})
const morphed=(n,...names)=>{
  const g=plain()
  for(const name of names)g.morphAttributes[name]=Array.from({length:n},()=>g.attributes[name==='color'?'position':name].clone())
  return g
}
const tinted=new T.InstancedMesh(plain(),mat,2),posed=new T.InstancedMesh(plain(),mat,2)
tinted.setColorAt(0,new T.Color(1,0,0));posed.morphTexture=new T.DataTexture(new Float32Array(4),1,1)
const makers=[()=>new T.Mesh(plain(),new T.MeshStandardMaterial()),()=>new T.Mesh(plain(),mat),()=>new T.SkinnedMesh(plain(),mat),()=>new T.InstancedMesh(plain(),mat,2),()=>tinted,()=>posed,
  ()=>new T.Mesh(morphed(1,'position'),mat),()=>new T.Mesh(morphed(2,'position'),mat),()=>new T.Mesh(morphed(2,'position','normal'),mat),
  ()=>new T.Mesh(morphed(2,'color'),mat),()=>new T.SkinnedMesh(morphed(1,'position'),mat)]
const depths=makers.map(make=>make().customDepthMaterial)
assert.equal(new Set(depths).size,makers.length,'each program variant keeps its own material')
assert.deepEqual(makers.map(make=>make().customDepthMaterial),depths,'and meshes of one kind share it')
for(const depth of depths){
  assert.ok(depth.isMeshDepthMaterial);assert.equal(depth.depthPacking,T.RGBADepthPacking)
}
// three.js copies these onto a clone of its own per source material; sharing would switch programs or cut wrong holes.
for(const special of [{alphaTest:.5},{displacementMap:new T.Texture()},{clippingPlanes:[new T.Plane()]}])
  assert.equal(new T.Mesh(plain(),new T.MeshStandardMaterial(special)).customDepthMaterial,undefined)
assert.equal(new T.Mesh(plain(),[mat,mat]).customDepthMaterial,undefined)
const own=new T.MeshDepthMaterial(),custom=new T.Mesh(plain(),mat);custom.customDepthMaterial=own
assert.equal(custom.customDepthMaterial,own);assert.notEqual(new T.Mesh(plain(),mat).customDepthMaterial,own)
console.log('Shadow casters reuse one depth material per mesh kind; cutouts and explicit materials keep three.js behaviour.')

// The first chests of the outer wall get their programs ready ahead as well.
await import('./check-outer-chest-sight.mjs')
// Also exercise a real lost/restored WebGL2 context on the hosted CI runner (Chrome is preinstalled).
// Local opt-in: node check-outer-chest-restore-browser.mjs, optionally with CHROME_BIN set.
if(process.env.GITHUB_ACTIONS==='true')await import('./check-outer-chest-restore-browser.mjs')
