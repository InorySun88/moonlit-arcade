// Structural performance regression, not a timing threshold: parsing the actual Full export
// must not first copy its entire BIN. Exercise the shipped read/decompress/validate entry point.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {readCharacterModel} from './dist/character-model.js'

globalThis.self??=globalThis
const part=n=>readFileSync(new URL('./dist/art/cast/'+n,import.meta.url))
const splits=[part('Qiangwei.glb.gz.1'),part('Qiangwei.glb.gz.2')]
const raw=gunzipSync(Buffer.concat(splits)),start=28+raw.readUInt32LE(12),bin=raw.subarray(start)
const signal=new AbortController().signal,served=[],stockFetch=fetch,originalSlice=ArrayBuffer.prototype.slice
const originalParse=GLTFLoader.prototype.parseAsync,originalBitmap=globalThis.createImageBitmap
const stop=Error('routing probe reached the real parser')
let input,probe=false,wholeCopies=0,packedBody
globalThis.fetch=(url,opt)=>{
  const value=new URL(typeof url==='string'?url:url.href??url.url)
  if(value.protocol==='blob:')return stockFetch(url,opt)
  const n=value.pathname.split('/').at(-1)
  served.push(n)
  const parts=packedBody||splits
  return Promise.resolve(new Response(n.endsWith('.gz.1')?parts[0]:n.endsWith('.gz.2')?parts[1]:raw))
}
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
ArrayBuffer.prototype.slice=function(...range){
  const result=originalSlice.apply(this,range)
  if(this.byteLength===raw.length&&result.byteLength===bin.length)wholeCopies++
  return result
}
GLTFLoader.prototype.parseAsync=function(data,...rest){
  input=data instanceof ArrayBuffer?'stock':'checked'
  if(probe)throw stop
  return originalParse.call(this,data,...rest)
}
try{
  const asset=await readCharacterModel('lord_6','full',signal)
  assert.deepEqual(served,['Qiangwei.glb.gz.1','Qiangwei.glb.gz.2'])
  assert.equal(wholeCopies,0,'Rose Full made an eager copy of the entire BIN')
  assert.equal(input,'checked')
  const parser=asset.parser,views=parser.json.bufferViews
  for(const [i,v] of views.entries()){
    const at=v.byteOffset??0
    const result=await parser.getDependency('bufferView',i)
    assert(result instanceof ArrayBuffer)
    assert.deepEqual(Buffer.from(result),bin.subarray(at,at+v.byteLength),'buffer view '+i)
  }
  assert.equal(wholeCopies,0,'a buffer view materialized the entire BIN')
  const full=await parser.getDependency('buffer',0)
  assert.deepEqual(Buffer.from(full),bin)
  assert.strictEqual(await parser.getDependency('buffer',0),full)
  assert.equal(wholeCopies,1,'only an explicit full-buffer request should copy it once')
  const first=views[0],at=first.byteOffset??0,copy=new Uint8Array(await parser.getDependency('bufferView',0))
  assert(copy.length>0)
  new Uint8Array(full)[at]^=1
  assert.equal(copy[0],bin[at],'buffer view aliases an explicitly requested whole BIN')

  // Stop at parse: fallback is about selecting stock Three, not predicting how it treats bad input.
  probe=true
  async function stock(id,tier){
    input=null
    await assert.rejects(readCharacterModel(id,tier,signal),e=>e===stop)
    assert.equal(input,'stock',id+' '+tier+' should use stock Three')
  }
  // The metadata check is asynchronous. A switch/exit while it is pending must not
  // start a second, already-abandoned 3D parse. An unavailable digest falls back to Three.
  const subtle=globalThis.crypto.subtle,digest=subtle.digest
  try{
    subtle.digest=async()=>{throw Error('digest unavailable')}
    await stock('lord_6','full')
    let entered,resume
    const called=new Promise(r=>{entered=r}),gate=new Promise(r=>{resume=r}),actor=new AbortController()
    subtle.digest=async(...args)=>{entered();await gate;return digest.apply(subtle,args)}
    input=null
    const pending=readCharacterModel('lord_6','full',actor.signal)
    await called;actor.abort();resume()
    await assert.rejects(pending,e=>e===actor.signal.reason)
    assert.equal(input,null,'a cancelled model still entered the parser')
  }finally{delete subtle.digest}

  // Even when fed the identical Full export, another actor or tier never opts in.
  await stock('lord_6','lite');await stock('yae','full')
  function withPacked(bytes){
    const gz=gzipSync(bytes,{level:1}),half=gz.length>>1
    packedBody=[gz.subarray(0,half),gz.subarray(half)]
  }
  for(const change of [
    b=>b.writeUInt32LE(1,4),                           // not a GLB v2
    b=>b.writeUInt32LE(0x4e4f534a,start-4),           // wrong second chunk
    b=>b.writeUInt32LE(bin.length-4,start-8),         // wrong payload boundary
    b=>b.write('X',b.indexOf('KHR_materials_specular',20)), // same size, unknown extension
    b=>b.write('!',20)                                // same size, damaged JSON
  ]){
    const changed=Buffer.from(raw);change(changed);withPacked(changed)
    await stock('lord_6','full')
  }
  withPacked(Buffer.from('{"asset":{"version":"2.0"}}'));await stock('lord_6','full')
}finally{
  globalThis.fetch=stockFetch;GLTFLoader.prototype.parseAsync=originalParse
  ArrayBuffer.prototype.slice=originalSlice
  if(originalBitmap===undefined)delete globalThis.createImageBitmap
  else globalThis.createImageBitmap=originalBitmap
}
console.log('PASS: Rose Full skips the eager BIN, owns every view, lazily serves buffer 0 and falls back for all other layouts.')
