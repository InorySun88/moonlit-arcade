// Deterministic transport interruption, priority isolation and retry for the overlapping Avenue Rider and Chapel Bishop exports.
// A tiny stock binary triangle also makes accidental sharing of decoded resources observable.
import assert from 'node:assert/strict'
import {behind,readCharacterModel} from './dist/character-model.js'
const json={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:36}],
  bufferViews:[{buffer:0,byteOffset:0,byteLength:36}],
  accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]}]}
const text=Buffer.from(JSON.stringify(json)),len=Math.ceil(text.length/4)*4,glb=Buffer.alloc(28+len+36)
for(const [o,i] of [[0,0x46546c67],[4,2],[8,glb.length],[12,len],[16,0x4e4f534a],[20+len,36],[24+len,0x004e4942]])glb.writeUInt32LE(i,o)
glb.fill(32,20,20+len);text.copy(glb,20);Buffer.from(new Float32Array([0,0,0,1,0,0,0,1,0]).buffer).copy(glb,28+len)
const native=globalThis.fetch,requests=[],turn=()=>new Promise(resolve=>setImmediate(resolve))
// A transport may resolve even after abort: an old completion must not evict its replacement.
globalThis.fetch=(url,options)=>new Promise((resolve,reject)=>requests.push({url,options,resolve,reject}))
const take=()=>{assert.equal(requests.length,1);return requests.shift()}
const finish=r=>{const data=Uint8Array.from(glb).buffer;r.resolve({ok:true,arrayBuffer:async()=>data});return data}
const rejectCase=async(a,b)=>{await Promise.all([assert.rejects(a.p,/offline/),assert.rejects(b.p,/offline/)])}
async function verify(id,stem){
  const read=(tier='lite')=>{const c=new AbortController(),p=readCharacterModel(id,tier,c.signal);return {c,p}}
  let a=read(),b=read(),r=take(),ca=assert.rejects(a.p,{name:'AbortError'}),cb=assert.rejects(b.p,{name:'AbortError'})
  a.c.abort();assert(!r.options.signal.aborted);b.c.abort();assert(r.options.signal.aborted);await Promise.all([ca,cb])
  a=read();const fresh=take();finish(r);await turn();b=read();assert.equal(requests.length,0)
  const skip=assert.rejects(a.p,{name:'AbortError'});a.c.abort();assert(!fresh.options.signal.aborted)
  finish(fresh);await skip;assert((await b.p).scene)
  // No completed-byte cache, even before leaving the room. A transient shared failure is not cached either.
  a=read();b=read();r=take();const both=rejectCase(a,b);r.reject(Error('offline'));await both
  a=read();b=read();const input=finish(take()),[x,y]=await Promise.all([a.p,b.p]);assert.deepEqual(Buffer.from(input),glb)
  const mesh=o=>o.scene.getObjectByProperty('isMesh',true),m=mesh(x),n=mesh(y)
  assert.notEqual(m,n);assert.notEqual(m.geometry,n.geometry);assert.notEqual(m.material,n.material)
  const p=m.geometry.attributes.position,q=n.geometry.attributes.position;assert.notEqual(p.array.buffer,q.array.buffer)
  p.setX(0,42);assert.equal(q.getX(0),0)
  for(const obj of [m,n]){obj.geometry.dispose();obj.material.dispose()}
  // Full/Lite, higher foreground priority and non-default request policies must not join the previous read.
  const group=[read(),read('full')];behind.priority='low';group.push(read());delete behind.priority
  for(const [key,value] of [['credentials','omit'],['integrity','sha256-guard'],['headers',{'X-Mode':'test'}]]){
    behind[key]=value;group.push(read());delete behind[key]
  }
  assert.equal(requests.length,6);assert.deepEqual(requests.map(r=>r.url.pathname.split('/').at(-1)),
    [stem+'-Field.glb',stem+'.glb',...Array(4).fill(stem+'-Field.glb')])
  assert.equal(requests[2].options.priority,'low');assert.equal(requests[3].options.credentials,'omit')
  assert.equal(requests[4].options.integrity,'sha256-guard');assert.equal(requests[5].options.headers['X-Mode'],'test')
  for(const r of requests.splice(0))finish(r)
  const assets=await Promise.all(group.map(c=>c.p));for(const o of assets){const m=mesh(o);m.geometry.dispose();m.material.dispose()}
}
try{
  await verify('lord_1','Rider')
  await verify('lord_2','Bishop')
  console.log('Rider and Bishop concurrent source identity, independent consumers, cancellation, failure/eviction, tiers and fetch policy passed.')
}finally{globalThis.fetch=native;delete behind.priority;delete behind.credentials;delete behind.integrity;delete behind.headers}
