// Run with: node check-outer-fitting-proxy.mjs
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {wallFittings} from './dist/outer-fittings.js'

// The stool fitting contains two sets of six drum parts and a torus. Supplying
// our own drum proxy makes the existing strict LOD boundaries reproducible.
function geometry(vertices, indices){
  const g=new T.BufferGeometry(),box=new T.BoxGeometry()
  for(const [name,a] of Object.entries(box.attributes)){
    const out=new Float32Array(vertices*a.itemSize)
    for(let i=0;i<out.length;i++)out[i]=a.array[i%a.array.length]
    g.setAttribute(name,new T.BufferAttribute(out,a.itemSize))
  }
  if(indices!==null)g.setIndex(new T.Uint16BufferAttribute(Array.from({length:indices},(_,i)=>i%vertices),1))
  return g
}
function check(nearIndices,vertices,indices,expectFar){
  const drum=geometry(24,nearIndices),low=geometry(vertices,indices)
  const proxies=new Map([[drum,low]]),m={enamel:{},glow:{}}
  let copies=0
  low.clone=function(){copies++;return T.BufferGeometry.prototype.clone.call(this)}
  const fit=wallFittings({m,kit:{},drum,proxies}),model=fit('stool')
  const solid=model.meshes.find(group=>group.mat===m.enamel).g
  const saved=proxies.get(solid)
  assert.equal(solid.index.count,12*nearIndices+1440)
  assert.equal(!!saved,expectFar,'discard only an ineligible far mesh')
  if(saved)assert.equal(saved.index.count,12*(indices??vertices)+504)
  assert.equal(fit('stool'),model,'cache the already centred near model')
  assert.equal(proxies.get(solid),saved)
  assert.equal(copies,expectFar?12:0,'do not clone discarded far pieces')
}
check(230,24,0,false)        // near is exactly 4,200
check(480,24,492,false)      // far equals 89%, not strictly smaller
check(480,24,493,false)      // above the cut
check(480,24,491,true)
check(480,492,null,false)    // joining non-indexed parts generates indices
check(480,491,null,true)
check(480,800,0,true)        // an existing empty index contributes zero, not 800
console.log('Outer fitting LOD: size/ratio boundaries, mixed indices, clone counts and cache identity passed.')
