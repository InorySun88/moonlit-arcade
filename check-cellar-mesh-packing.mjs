// Regression for the Scarlet Cellar's packed furniture and its far-index filtering.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {lighting} from './dist/light.js'
import {workshop,light,tongue} from './dist/cellar-workshop.js'

const cube=new T.BoxGeometry(),m=lighting(new T.Scene(),{}).surfaces
const proxies=new Map(),w=workshop({kit:{},m,cube,proxies})
const noFar=workshop({kit:{},m,cube})
function flatten(g){
  const {position,normal,enamel}=g.attributes
  assert(position instanceof T.Float32BufferAttribute&&normal instanceof T.Int8BufferAttribute&&enamel instanceof T.Uint8BufferAttribute)
  assert.equal(normal.normalized,true);assert.equal(enamel.normalized,true)
  for(const a of [position,normal,enamel,g.index]){
    assert.equal(a.array.byteOffset,0)
    assert.equal(a.array.buffer.byteLength,a.array.byteLength,'final attribute must not keep scratch capacity')
  }
  assert.equal(position.count,normal.count);assert.equal(position.count,enamel.count)
  return position.count
}
function geometry(n,nz=1){
  const g=new T.BufferGeometry(),pos=new Float32Array(n*3),norm=new Float32Array(n*3)
  const nx=Math.sqrt(1-nz*nz)
  for(let i=0;i<n;i++){pos.set([i,i%3,0],3*i);norm.set([nx,0,nz],3*i)}
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(norm,3))
  g.setIndex([2,0,1,1,1,0,n-1,1,0])
  return g
}
const col=0x345678
const part=(emit,g,x=0)=>emit(g,x,0,0,1,1,1,col,light)
assert.equal(flatten(w.make('empty',()=>{})),0)
const outputs=[]
for(const n of [127,128,129,255,256,257,513]){
  const input=geometry(n),p=w.make('grow'+n,({part:emit})=>part(emit,input))
  assert.equal(flatten(p),n)
  assert.deepEqual([...p.index.array],[2,0,1,n-1,1,0],'skip only the degenerate triangle')
  assert.deepEqual([...p.attributes.position.array], [...input.attributes.position.array])
  assert.deepEqual([...p.attributes.normal.array.slice(-3)],[0,0,127])
  assert.deepEqual([...p.attributes.enamel.array.slice(-4)],[0x34,0x56,0x78,light])
  assert.equal(w.make('grow'+n,()=>{throw Error('cache miss')}),p)
  outputs.push(p.attributes.normal.array.buffer)
}
assert.equal(new Set(outputs).size,outputs.length,'separate completed models do not alias')
const both=w.make('two growths',({part:emit})=>{part(emit,geometry(128));part(emit,geometry(130),.5)})
assert.equal(flatten(both),258)
assert.deepEqual([...both.index.array],[2,0,1,127,1,0,130,128,129,257,129,128])
assert.equal(both.attributes.position.getX(128),.5)
const down=geometry(3,.0099),up=geometry(3,.0101)
down.setIndex([2,0,1]);up.setIndex(null)
const mk=(key,num)=>w.make(key,({part:emit})=>{
  for(let i=0;i<num;i++)part(emit,down)
  part(emit,up)
})
const limit=mk('boundary288',96);assert(!proxies.has(limit),'exactly 96 removed triangles does not make a far mesh')
const near=mk('beyond288',97),far=proxies.get(near)
assert(far);assert.equal(flatten(near),294);assert.equal(flatten(far),294)
for(const k of ['position','normal','enamel'])assert.equal(far.attributes[k],near.attributes[k])
assert.equal(near.attributes.normal.array[2],1);assert.equal(near.attributes.normal.array.at(-1),1)
assert.deepEqual([...far.index.array],[291,292,293],'LOD must use the original normal, not its int8 approximation')
assert.notEqual(far.index,near.index)
const a=geometry(3);a.setIndex(null)
for(const [n,kind] of [[21845,Uint16Array],[21846,Uint32Array]]){
  const g=noFar.make('wide'+n,({part:emit})=>{for(let i=0;i<n;i++)part(emit,a,i)})
  assert.equal(flatten(g),n*3);assert(g.index.array instanceof kind)
  assert.deepEqual([...g.index.array.slice(-3)],[n*3-3,n*3-2,n*3-1])
}
const finishes=noFar.make('pack finishes',({part:emit})=>{part(emit,cube);part(emit,tongue)})
const vals=finishes.attributes.enamel.array.filter((_,i)=>i%4===3)
for(const x of [80+light,96+light,112+light,128+light,16,72])assert(vals.includes(x),'missing UV or flame code '+x)
const shifted=w.make('negative scale',({part:emit})=>emit(up,1,2,3,-2,1,.5,col,light,.27,.4,-.37))
assert.equal(flatten(shifted),3)
const cols=new T.Vector3(),q=new T.Quaternion().setFromEuler(new T.Euler(.4,-.37,.27,'YXZ'))
const transform=new T.Matrix4().compose(new T.Vector3(1,2,3),q,new T.Vector3(-2,1,.5))
const normalMatrix=new T.Matrix3().getNormalMatrix(transform)
for(let i=0;i<3;i++){
  cols.fromBufferAttribute(up.attributes.position,i).applyMatrix4(transform)
  assert.deepEqual([...shifted.attributes.position.array.slice(i*3,i*3+3)],cols.toArray().map(Math.fround))
  cols.fromBufferAttribute(up.attributes.normal,i).applyNormalMatrix(normalMatrix)
  assert.deepEqual([...shifted.attributes.normal.array.slice(i*3,i*3+3)],cols.toArray().map(n=>Math.round(n*127)||0))
}
// Raw bits, so +0 and -0 differ: the packed loop against Three's own vector maths and a string-keyed weld.
const bits=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength)
function reference(g,[x,y,z,w,h,d,rz,rx,ry]){
  const {position:p,normal:n}=g.attributes,seen=new Map(),remap=[],pos=[],norm=[],index=[],v=new T.Vector3()
  const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d))
  const nm=new T.Matrix3().getNormalMatrix(m)
  for(let i=0;i<p.count;i++){
    const key=[p.getX(i),p.getY(i),p.getZ(i),n.getX(i),n.getY(i),n.getZ(i)].join(',')
    if(!seen.has(key)){
      seen.set(key,seen.size)
      pos.push(...v.fromBufferAttribute(p,i).applyMatrix4(m).toArray())
      norm.push(...v.fromBufferAttribute(n,i).applyNormalMatrix(nm).toArray().map(c=>Math.round(c*127)))
    }
    remap.push(seen.get(key))
  }
  const order=g.index?[...g.index.array]:remap.map((_,i)=>i)
  for(let i=0;i<order.length;i+=3){
    const [a,b,c]=order.slice(i,i+3).map(j=>remap[j])
    if(a!==b&&a!==c&&b!==c)index.push(a,b,c)
  }
  return {pos:new Float32Array(pos),norm:new Int8Array(norm),index}
}
const zeros=new T.BufferGeometry()
zeros.setAttribute('position',new T.Float32BufferAttribute([-0,0,-0, 1,0,0, 0,1,0, 0,-0,0, 0,1,-0, -1,-0,0],3))
zeros.setAttribute('normal',new T.Float32BufferAttribute([0,-0,1, 0,0,1, -0,0,1, 0,0,1, 0,0,1, 0,0,1],3))
const solids=[zeros,tongue,cube,new T.SphereGeometry(1,7,5),new T.TorusGeometry(1,.068,4,15),new T.CylinderGeometry(.11,1,1,8).toNonIndexed(),new T.OctahedronGeometry()]
const placements=[[0,0,0,1,1,1,0,0,0],[-0,-0,-0,1,-1,1,0,0,0],[.31,-2.7,1.13,-.37,1.42,.056,.4,-.27,2.1],[0,0,0,1,1,1,0,Math.PI/2,0]]
let negative=0
for(const [i,g] of solids.entries())for(const [j,t] of placements.entries()){
  const [x,y,z,w1,h,d,...turn]=t,want=reference(g,t)
  const got=noFar.make('bits '+i+' '+j,({part:emit})=>emit(g,x,y,z,w1,h,d,col,light,...turn))
  assert(bits(got.attributes.position.array).equals(bits(want.pos)),'position bits '+i+' '+j)
  assert(bits(got.attributes.normal.array).equals(bits(want.norm)),'normal bits '+i+' '+j)
  assert.deepEqual([...got.index.array],want.index)
  negative+=want.pos.reduce((n,v)=>n+Object.is(v,-0),0)
}
assert.equal(reference(zeros,placements[0]).pos.length,12,'a -0 seam welds onto its +0 twin')
assert(negative>0,'the samples must reach a negative zero')
// The scratch is shared, so a model made while another is still open must not write into it.
let inner
const outer=noFar.make('outer',({part:emit})=>{
  emit(cube,1,2,3,1,1,1,col,light)
  inner=noFar.make('inner',({part:other})=>other(up,7,0,0,1,1,1,0xffffff,light))
  emit(cube,4,5,6,1,1,1,col,light)
})
const alone=noFar.make('alone',({part:emit})=>{emit(cube,1,2,3,1,1,1,col,light);emit(cube,4,5,6,1,1,1,col,light)})
assert.equal(flatten(inner),3);assert.equal(flatten(outer),48)
for(const k of ['position','normal','enamel'])assert(bits(outer.attributes[k].array).equals(bits(alone.attributes[k].array)),'nested build changed '+k)
assert.deepEqual([...outer.index.array],[...alone.index.array])
console.log('Cellar mesh packing: growth, exact attributes, raw-normal LOD, cache, raw transform bits, signed-zero welds, nested builds, non-indexed and 32-bit thresholds passed.')
