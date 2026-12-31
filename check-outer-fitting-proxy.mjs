// Run with: node check-outer-fitting-proxy.mjs
import './check-minimap-walk.mjs'
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {PI,random} from './dist/geometry.js'
import {wallFittings,bake} from './dist/outer-fittings.js'

// JOINERY never samples an image or V. Preserve the four exact Float32
// selectors and one U value per position, including any eligible far proxy.
{
  const base=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,24)
  const low=new T.CylinderGeometry(1,1,1,6),proxies=new Map([[drum,low]])
  const mat={enamel:{},glow:{}},kit={star:base,escutcheon:base}
  const fit=wallFittings({proxies,kit,m:mat,cube:base,drum,cap:base,plane:base,disc:base})
  const finishes=new Set()
  let far=0
  for(const key of ['stool','damp']){
    const m=fit(key)
    for(const {g,mat:material} of m.meshes){
      if(material!==mat.enamel)continue
      for(const shape of [g,proxies.get(g)].filter(Boolean)){
        if(shape!==g)far++
        const {position,uv}=shape.attributes
        assert(uv.array instanceof Float32Array&&!uv.normalized)
        assert.equal(uv.count,position.count)
        assert.equal(uv.itemSize,1,'unread V should have no buffer slot')
        assert.equal(uv.array.byteLength,4*position.count)
        for(const f of uv.array)finishes.add(f)
      }
    }
  }
  assert(far>0,'exercise a far fitting as well')
  assert.deepEqual([...finishes].sort((a,b)=>a-b),[-1,0,Math.fround(.4),1])
}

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

// The outside wall may reuse a part only when the far recipe asks for the
// same unmodified source. Low arrays must remain separate and custom clones
// must still run: not all class instances with identical profiles are equal.
{
  function pew(reuse,custom=false,packJoinery=false){
    const cube=new T.BoxGeometry(),drum=geometry(24,4800),low=geometry(24,48)
    const kit={volute:new T.BoxGeometry(),star:new T.OctahedronGeometry(1)}
    const proxies=new Map([[drum,low]]),m={enamel:{},glow:{}}
    const copy=T.BufferGeometry.prototype.copy
    let copies=0,overrides=0,model
    if(custom)cube.clone=function(){overrides++;return new T.BoxGeometry().copy(this).translate(.125,0,0)}
    T.BufferGeometry.prototype.copy=function(g){if(g===cube)copies++;return copy.call(this,g)}
    try{model=wallFittings({m,kit,cube,drum,proxies,packJoinery},reuse)('pew')}
    finally{T.BufferGeometry.prototype.copy=copy}
    const high=model.meshes.find(o=>o.mat===m.enamel).g,far=proxies.get(high)
    assert(far&&far!==high)
    assert.notStrictEqual(far.attributes.normal.array.buffer,high.attributes.normal.array.buffer)
    const data=g=>Object.fromEntries(Object.entries({index:g.index,...g.attributes}).map(([k,v])=>[k,new Uint8Array(v.array.buffer,v.array.byteOffset,v.array.byteLength)]))
    return {copies,overrides,data:[data(high),data(far),model.size]}
  }
  const plain=pew(false),reuse=pew(true)
  assert.deepEqual(reuse.data,plain.data)
  assert(reuse.copies>0&&plain.copies===2*reuse.copies,'copy the shared-source pew carvings only for their near model')
  const special=pew(false,true),kept=pew(true,true)
  assert(kept.overrides>0);assert.equal(kept.overrides,special.overrides)
  assert.deepEqual(kept.data,special.data)
  assert.notDeepEqual(kept.data[1],reuse.data[1],'the custom far geometry is observable')
  const packed=pew(false,true,true)
  assert.equal(packed.overrides,special.overrides);assert.deepEqual(packed.data,special.data)
}


// Compare the Avenue's packed join against the unmodified copy/bake/join path.
// The last pew carving also lets >65K total vertices exercise both index widths.
{
  const bytes=a=>Buffer.from(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))
  const attr=a=>a&&[a.constructor.name,a.array.constructor.name,a.itemSize,a.normalized,bytes(a.array)]
  const shape=g=>g&&[g.type,attr(g.index),Object.keys(g.attributes).map(k=>[k,attr(g.attributes[k])]),
    g.groups.map(q=>({...q})),{...g.drawRange},g.boundingBox?.clone()]
  function verify(star,{fallback=false,width}={}){
    const undo=T.BufferGeometry.prototype.copy,before=shape(star)
    function make(packJoinery){
      const cube=new T.BoxGeometry(),drum=geometry(24,4800),proxies=new Map([[drum,geometry(24,48)]])
      const kit={volute:cube,star},m={enamel:{},glow:{}}
      let copies=0,model
      T.BufferGeometry.prototype.copy=function(source){if(source===star)copies++;return undo.call(this,source)}
      try{
        const fit=wallFittings({m,kit,cube,drum,proxies,packJoinery})
        model=fit('pew');assert.equal(fit('pew'),model)
      }finally{T.BufferGeometry.prototype.copy=undo}
      const g=model.meshes[0].g,low=proxies.get(g)
      assert(low&&low!==g)
      assert.equal(g.groups.length,0,'joined primitive groups do not survive the original join')
      assert.notEqual(low.attributes.position.array.buffer,g.attributes.position.array.buffer)
      if(width)assert.equal(g.index.array.constructor,width)
      return {copies,data:[shape(g),shape(low),model.size.toArray()]}
    }
    const old=make(false),packed=make(true)
    assert(old.copies>0)
    assert.equal(packed.copies,fallback?old.copies:0,'copy unusual inputs, not eligible stock shapes')
    assert.deepEqual(packed.data,old.data,'bounds, groups, exact normals/colors/finish, attribute order and indices')
    assert.deepEqual(shape(star),before,'never mutate the kit')
  }
  const reordered=geometry(24,null)
  delete reordered.attributes.normal
  reordered.setAttribute('normal',new T.BufferAttribute(new Float32Array(72).fill(-0),3))
  assert.deepEqual(Object.keys(reordered.attributes),['position','uv','normal'])
  reordered.addGroup(0,3,1);reordered.setDrawRange(0,3)
  verify(reordered)
  const trailing=geometry(65536,3)
  verify(trailing,{width:Uint16Array})
  trailing.setIndex(new T.Uint32BufferAttribute([0,1,65535],1))
  verify(trailing,{width:Uint32Array})
  for(const change of [
    g=>g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(48),2,true)),
    g=>g.setAttribute('color',new T.BufferAttribute(new Float32Array(72),3)),
    g=>{g.morphAttributes.position=[g.attributes.position.clone()]},
    g=>{g.attributes.normal.clone=function(){return new T.BufferAttribute(this.array.slice().fill(-0),3)}},
    g=>{g.index.clone=function(){return new T.Uint16BufferAttribute(this.array.slice().reverse(),1)}}
  ]){
    const g=geometry(24,6);change(g);verify(g,{fallback:true})
  }
}

// Baking a part in one pass must store the very same bits as Three's own chain.
{
  const bits=a=>new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length)
  function same(g,[x,y,z,w,h,d,rx,ry,rz]){
    const expected=g.clone().scale(w,h,d).applyQuaternion(new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))).translate(x,y,z)
    const actual=g.clone()
    bake(actual,x,y,z,w,h,d,rx,ry,rz)
    for(const name of Object.keys(g.attributes)){
      const a=bits(actual.attributes[name]),b=bits(expected.attributes[name])
      // Raw bits, because assert.equal and === take 0 and -0 for the same value.
      for(let i=0;i<b.length;i++)if(a[i]!==b[i])
        assert.fail(`${g.type} ${name}[${i}] 0x${a[i].toString(16)} != 0x${b[i].toString(16)} for ${[x,y,z,w,h,d,rx,ry,rz]}`)
    }
    actual.computeBoundingBox();expected.computeBoundingBox()
    assert.deepEqual(actual.boundingBox,expected.boundingBox)
    return actual
  }
  // Without the identity step of translate(), normal[100] is -0 instead of 0.
  const link=same(new T.TorusGeometry(1,.148,4,10),[1,2,0,.1,1.5,1.1,0,0,-2])
  assert(Object.is(link.attributes.normal.array[100],0))
  const shapes=[new T.TorusGeometry(1,.148,4,10),new T.OctahedronGeometry(1),new T.CylinderGeometry(.76,1,1,9),
    new T.BoxGeometry(),new T.SphereGeometry(1,7,5)]
  const tangents=new T.BoxGeometry()
  tangents.setAttribute('tangent',new T.Float32BufferAttribute(Array.from({length:96},(_,i)=>[1,0,-0,1][i%4]),4))
  shapes.push(tangents)
  for(const g of shapes)g.computeBoundingBox()
  const next=random(220),pick=list=>list[Math.floor(next()*list.length)]
  // Round values hit exact zeros; free ones cover ordinary rounding.
  const offset=()=>next()<.5?pick([0,-0,1,-1,2,.5]):next()*8-4
  const size=()=>next()<.5?pick([0,-1,1,.1,1.1,1.5]):next()*4-2
  const angle=()=>next()<.5?pick([0,-0,PI,-PI,PI/2,-PI/2,PI/4,-2]):(next()-.5)*2*PI
  for(let i=0;i<1200;i++)same(shapes[i%shapes.length],[offset(),offset(),offset(),size(),size(),size(),angle(),angle(),angle()])
}

// The direct vertex loops must store the bits of Three's own Vector3 walk, and
// leave every other attribute layout to Three.
{
  const v=new T.Vector3(),next=random(326),bits=a=>new Uint8Array(a.array.buffer)
  const walk=(a,step)=>{for(let i=0;i<a.count;i++){step(v.fromBufferAttribute(a,i));a.setXYZ(i,v.x,v.y,v.z)}return a}
  const number=()=>next()<.3?[0,-0,1,-1][Math.floor(next()*4)]:next()*9-4.5
  for(let round=0;round<400;round++){
    const data=Float32Array.from({length:36},number)
    const list=[new T.BufferAttribute(data,3),new T.Float32BufferAttribute(data,3),new T.BufferAttribute(data,4),
      new T.BufferAttribute(Int16Array.from(data,x=>x*7000),3,true)]
    const e=Array.from({length:16},number),matrix=new T.Matrix4().fromArray(e)
    if(round%4)matrix.elements[3]=matrix.elements[7]=matrix.elements[11]=0,matrix.elements[15]=1
    const normal=new T.Matrix3().getNormalMatrix(matrix)
    for(const a of list){
      assert.deepEqual(bits(a.clone().applyMatrix4(matrix)),bits(walk(a.clone(),p=>p.applyMatrix4(matrix))))
      assert.deepEqual(bits(a.clone().applyNormalMatrix(normal)),bits(walk(a.clone(),p=>p.applyNormalMatrix(normal))))
      const box=new T.Box3()
      for(let i=0;i<a.count;i++)box.expandByPoint(v.fromBufferAttribute(a,i))
      assert.deepEqual(new T.Box3().setFromBufferAttribute(a),box)
    }
  }
  assert(new T.Box3().setFromBufferAttribute(new T.BufferAttribute(new Float32Array(0),3)).isEmpty())
}

console.log('Outer fitting LOD: size/ratio boundaries, mixed indices, clone counts, cache identity, exact baking and vertex loops passed.')
