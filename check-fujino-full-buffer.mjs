// Regression on the real cold/upgrade input, not an RSS or wall-clock threshold.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {characterAssets} from './dist/character-assets.js'
import {readCharacterModel} from './dist/character-model.js'

globalThis.self??=globalThis
const dir=new URL('./dist/art/cast/',import.meta.url),file=name=>readFileSync(new URL(name,dir))
const raw=file('Fujino.glb'),jsonSize=raw.readUInt32LE(12),start=28+jsonSize,bin=raw.subarray(start)
const json=JSON.parse(raw.subarray(20,20+jsonSize)),signal=new AbortController().signal
assert.deepEqual(json.buffers,[{byteLength:bin.length}]);assert.equal(json.bufferViews.length,1636)
// GLSL smoothstep needs strictly increasing edges, including fades to zero.
const stage=new URL('./dist/fujino/',import.meta.url)
for(const name of readdirSync(stage).filter(n=>n.endsWith('.js'))){
  const source=readFileSync(new URL(name,stage),'utf8')
  for(const [call,lo,hi] of source.matchAll(/\bsmoothstep\s*\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,/g))
    assert(+lo<+hi,name+' invalid edges in '+call)
}
// Both costumes must share the camera clock, including the brief hold before the launch.
const pack=gunzipSync(file('../fujino-oath.bin'))
const {frames,impacts,blasts,final}=JSON.parse(pack.subarray(4,4+pack.readUInt32LE(0)))
assert.equal(impacts.length,8);assert.equal(impacts.at(-1),final)
assert.equal(blasts.length,5);assert(blasts[0]>final)
const lite=file('Fujino-Field.glb')
for(const model of [json,JSON.parse(lite.subarray(20,20+lite.readUInt32LE(12)))]){
  assert.equal(model.animations[0].name,'Lion Oath')
  const {duration,impact,hold}=model.animations.find(a=>a.name==='Oathbreaker').extras
  assert.equal(frames.length,duration*60)
  const at=Math.round(impact*60),release=Math.ceil((impact+hold)*60)
  assert(frames.slice(at,release).every(f=>f[3]===final&&f[5]===impact))
  assert(frames[release][3]>final)
  for(const side of ['right','left'])assert.equal(model.nodes.find(n=>n.name===side+' hand').extras.assistAxis.length,4)
}
const nativeFetch=fetch,nativeParse=GLTFLoader.prototype.parseAsync,slice=ArrayBuffer.prototype.slice,bitmap=globalThis.createImageBitmap
const requested=[],probeStop=Error('stop before stock parse');let body=raw,redirect='',probe=false,mode=null,fullCopies=0
try{
  globalThis.fetch=async(input,options)=>{
    const u=new URL(input.href??input.url??input)
    if(u.protocol==='blob:')return nativeFetch(input,options)
    assert.equal(new URL('.',u).href,dir.href);const name=u.pathname.split('/').at(-1);requested.push(name)
    const response=new Response(name.startsWith('Fujino-Field.')?file(name):body)
    Object.defineProperty(response,'url',{value:redirect||u.href});return response
  }
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
  GLTFLoader.prototype.parseAsync=function(input,...rest){
    mode=input instanceof ArrayBuffer?'stock':'scoped';if(probe)throw probeStop
    return nativeParse.call(this,input,...rest)
  }
  ArrayBuffer.prototype.slice=function(...args){const out=slice.apply(this,args)
    if(this.byteLength===raw.length&&out.byteLength===bin.length)fullCopies++
    return out
  }
  const load=(id='fujino',tier='full',s=signal)=>readCharacterModel(id,tier,s)
  const {parser}=await load()
  assert.deepEqual(requested,['Fujino.glb']);assert.equal(fullCopies,0,'Fujino Full eagerly copied the complete BIN')
  assert.equal(mode,'scoped')
  for(const [i,d] of json.bufferViews.entries()){
    const at=d.byteOffset??0,v=await parser.getDependency('bufferView',i)
    assert(v instanceof ArrayBuffer);assert.equal(d.buffer,0)
    assert.deepEqual(Buffer.from(v),bin.subarray(at,at+d.byteLength),'buffer view '+i)
  }
  assert.equal(fullCopies,0);const entire=await parser.getDependency('buffer',0)
  assert.deepEqual(Buffer.from(entire),bin);assert.strictEqual(await parser.getDependency('buffer',0),entire);assert.equal(fullCopies,1)
  const first=json.bufferViews[0].byteOffset??0,view=new Uint8Array(await parser.getDependency('bufferView',0))
  new Uint8Array(entire)[first]^=1;assert.equal(view[0],bin[first],'whole BIN must not alias a returned view')
  const [a,b]=await Promise.all([load(),load()]);const va=await a.parser.getDependency('bufferView',0),vb=await b.parser.getDependency('bufferView',0)
  assert.notStrictEqual(va,vb);assert.deepEqual(new Uint8Array(va),new Uint8Array(vb));assert.equal(fullCopies,1)

  probe=true
  async function stock(id='fujino',tier='full'){
    mode=null;await assert.rejects(load(id,tier),e=>e===probeStop);assert.equal(mode,'stock',id+' '+tier+' must use stock parser')
  }
  await stock('fujino','lite');await stock('sosuke','full') // same Full bytes, wrong actor
  const stem=characterAssets.fujino
  try{characterAssets.fujino='Fujino-Replacement';await stock()}finally{characterAssets.fujino=stem}
  redirect=new URL('Fujino-Replacement.glb',dir).href;await stock();redirect=''
  // Keep the original byte counts while introducing an unreviewed extension.
  const changed={...json,asset:{...json.asset,generator:'F'},extensionsUsed:['EXT_future']},text=Buffer.from(JSON.stringify(changed))
  assert(text.length<=jsonSize);body=Buffer.from(raw);body.fill(32,20,20+jsonSize);text.copy(body,20);await stock()
  body=Buffer.from(raw);body.writeUInt32LE(bin.length-4,start-8);await stock();body=raw

  const subtle=globalThis.crypto.subtle,digest=subtle.digest
  try{
    subtle.digest=async()=>{throw Error('digest unavailable')};await stock()
    let entered,resume;const ready=new Promise(r=>entered=r),gate=new Promise(r=>resume=r),controller=new AbortController()
    subtle.digest=async(...args)=>{entered();await gate;return digest.apply(subtle,args)}
    mode=null;const req=load('fujino','full',controller.signal);await ready;controller.abort();resume()
    await assert.rejects(req,e=>e===controller.signal.reason);assert.equal(mode,null,'cancelled Full entered parser')
  }finally{delete subtle.digest}
}finally{
  globalThis.fetch=nativeFetch;GLTFLoader.prototype.parseAsync=nativeParse;ArrayBuffer.prototype.slice=slice
  if(bitmap===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=bitmap
}
console.log('PASS: Fujino Full uses independent, byte-identical buffer views; no eager whole BIN or unsafe fallback routing.')
