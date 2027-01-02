// Read the live practice rules and the merged Blender performance. Units here are metres.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {createHash} from 'node:crypto'
import {loadTestRules} from '../../../../../load-test-rules.mjs'
import * as T from '../../../../../dist/vendor/three.js'
export const root=new URL('../../../../../',import.meta.url)
export const file=path=>read(new URL(path,root))
export const digest=b=>createHash('sha256').update(b).digest('hex')
export const V=(...a)=>new T.Vector3(...a), Q=(...a)=>new T.Quaternion(...a), rot=(x=0,y=0,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
export const pos=b=>b.getWorldPosition(V()),ori=b=>b.getWorldQuaternion(Q())
export function glb(buf){
  const end=20+buf.readUInt32LE(12),g=JSON.parse(buf.toString('utf8',20,end))
  const view=i=>{const v=g.bufferViews[i],off=end+8+(v.byteOffset||0);return buf.subarray(off,off+v.byteLength)}
  function data(i){
    const a=g.accessors[i],v=g.bufferViews[a.bufferView],b=view(a.bufferView)
    const F=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
    const n=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16})[a.type]
    assert(!a.sparse&&(!v.byteStride||v.byteStride===F.BYTES_PER_ELEMENT*n))
    const values=new F(b.buffer,b.byteOffset+(a.byteOffset||0),a.count*n)
    return a.normalized?Float32Array.from(values,x=>x/(F===Uint8Array?255:65535)):values
  }
  const parents=[]
  g.nodes.forEach((node,i)=>node.children?.forEach(id=>parents[id]=i))
  const skeleton={}
  for(const skin of g.skins){
    const bind=data(skin.inverseBindMatrices)
    for(const [k,i] of skin.joints.entries()){
      const m=new T.Matrix4().fromArray(bind,k*16).invert()
      assert(1-Math.abs(Q().setFromRotationMatrix(m).w)<.00001)
      skeleton[g.nodes[i].name]=V().setFromMatrixPosition(m)
    }
  }
  function motion(name){
    const a=g.animations.find(a=>a.name===name);assert(a,'Missing '+name)
    const tracks=a.channels.map(({target,sampler})=>{
      const s=a.samplers[sampler], t=data(s.input),y=data(s.output)
      const interp=target.path==='rotation'?T.QuaternionLinearInterpolant:T.LinearInterpolant
      assert(!s.interpolation||s.interpolation==='LINEAR')
      return [g.nodes[target.node].name,target.path,new interp(t,y,y.length/t.length)]
    })
    return (time,b,morph)=>{
      for(const [n,path,f] of tracks){
        if(path==='weights'){if(morph)morph[n]=Array.from(f.evaluate(time));continue}
        if(!b[n])continue
        if(path==='scale'){b[n].scale.fromArray(f.evaluate(time));continue}
        const a=f.evaluate(time)
        if(path==='translation')b[n].position.fromArray(a)
        else b[n].quaternion.fromArray(a).normalize()
      }
    }
  }
  return {g,view,data,parents,skeleton,motion}
}
export function bind(records){
  const b={}
  for(const {name,parent,head} of records){
    const j=b[name]=new T.Bone();j.name=name
    j.bind=V().fromArray(head);j.position.copy(j.bind)
    if(parent){b[parent].add(j);j.position.sub(b[parent].bind)}
    j.rest=j.position.clone()
  }
  return b
}
export function yinling(){
  const buf=file('design/characters/yinling/model/Yinling-Field.glb')
  assert(buf.equals(file('dist/art/yinling/Yinling-Field.glb')))
  const {g,skeleton,motion,parents}=glb(buf)
  const b=bind(g.skins[0].joints.map(i=>({name:g.nodes[i].name,parent:g.nodes[parents[i]]?.name,head:skeleton[g.nodes[i].name].toArray()})))
  return {b,Walk:motion('Walk'),Run:motion('Run'),hash:digest(buf)}
}
loadTestRules(f=>file('dist/'+f).toString())
const {G,catalog}=await import('../../../../../dist/rpg.js')

export {G,catalog}
