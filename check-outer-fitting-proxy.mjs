// Run with: node check-outer-fitting-proxy.mjs
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {wallFittings,bake} from './dist/outer-fittings.js'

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

// The actual production problem is construction of a populated default primitive,
// not whether a helper happens to be named clone. Observe the discarded default
// buffers at the point Three copies in the real proxy, without overriding clone.
{
  const m={enamel:{},glow:{}},drum=geometry(24,480)
  const low=new T.TorusGeometry(1,.2,4,8)
  const original=low.attributes.position.array.slice(),proxies=new Map([[drum,low]])
  const copy=T.BufferGeometry.prototype.copy
  let copies=0,populated=0,fit,model
  T.BufferGeometry.prototype.copy=function(source){
    if(source===low){
      copies++
      if(this.getAttribute('position'))populated++
    }
    return copy.call(this,source)
  }
  try{
    fit=wallFittings({m,kit:{},drum,proxies});model=fit('stool')
  }finally{T.BufferGeometry.prototype.copy=copy}
  const solid=model.meshes.find(o=>o.mat===m.enamel).g
  assert.equal(proxies.get(solid).index.count,12*low.index.count+504)
  assert.deepEqual(low.attributes.position.array,original,'source primitive stays untouched')
  assert.equal(fit('stool'),model)
  assert.equal(copies,12,'all eligible proxy parts still get copied')
  assert.equal(populated,0,'do not build discard-only default primitives for a joined far fitting')
}

// Baking a part in one pass must store the very same bits as Three's own chain.
{
  const bits=a=>Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength)
  const shapes=[new T.TorusGeometry(1,.148,4,10),new T.OctahedronGeometry(1),new T.CylinderGeometry(.76,1,1,9)]
  const moves=[[0,0,0,1,1,1,0,0,0],[.3,1.2,-.4,.066,.118,.108,0,0,.99],[-1.7,.02,.592,.057,.121,.057,Math.PI/2,0,0],
    [.09,1.88,-.102,.57,.958,.225,0,Math.PI,-.26],[2,-3,0,1.3,.2,2.1,-.7,1.1,2.4]]
  for(const g of shapes){
    g.computeBoundingBox()
    for(const [x,y,z,w,h,d,rx,ry,rz] of moves){
      const expected=g.clone().scale(w,h,d).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))).translate(x,y,z)
      const actual=g.clone()
      bake(actual,x,y,z,w,h,d,rx,ry,rz)
      for(const name of ['position','normal'])assert(bits(actual.attributes[name]).equals(bits(expected.attributes[name])),name+' differs')
      actual.computeBoundingBox()
      assert.deepEqual(actual.boundingBox,expected.boundingBox)
    }
  }
}

console.log('Outer fitting LOD: size/ratio boundaries, mixed indices, clone counts, cache identity and exact baking passed.')
