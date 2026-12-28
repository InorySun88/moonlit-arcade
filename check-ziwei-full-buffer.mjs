// The practice opponent uses one reviewed, direct Full GLB. Measure its eager BIN copy
// through the game's public API; elapsed time and OS-dependent RSS are not CI gates.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {characterAssets} from './dist/character-assets.js'
import {readCharacterModel} from './dist/character-model.js'

globalThis.self??=globalThis
const dir=new URL('./dist/art/cast/',import.meta.url)
const file=n=>readFileSync(new URL(n,dir)),raw=file('Ziwei.glb'),n=raw.readUInt32LE(12),start=28+n,bin=raw.subarray(start)
const reviewed=n===856304&&bin.length===15702576&&
  createHash('sha256').update(raw.subarray(20,20+n)).digest('hex')==='092c0a6a59c9e867762963a943d0abcafb0050617caedfbb98eeb40542666309'
const originalFetch=fetch,parse=GLTFLoader.prototype.parseAsync,slice=ArrayBuffer.prototype.slice,bitmap=globalThis.createImageBitmap
const halt=Error('parser boundary'),signal=new AbortController().signal
let payload=raw,urlTransform,redirect=false,failed=false,probe=false,kind=null,copies=0
const requests=[]
const load=(id='lord_3',tier='full',s=signal)=>readCharacterModel(id,tier,s)
try{
  globalThis.fetch=async(u,options)=>{
    const request=new URL(u.href??u.url??u)
    if(request.protocol==='blob:')return originalFetch(u,options)
    assert.equal(new URL('.',request).href,dir.href)
    const name=request.pathname.split('/').pop();requests.push(name)
    const r=new Response(failed?null:name==='Ziwei-Field.glb'?file(name):payload,{status:failed?503:200})
    Object.defineProperties(r,{url:{value:urlTransform?urlTransform(request):request.href},redirected:{value:redirect}})
    return r
  }
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
  GLTFLoader.prototype.parseAsync=function(input,...args){
    kind=input instanceof ArrayBuffer?'stock':'owned'
    if(probe)throw halt
    return parse.call(this,input,...args)
  }
  ArrayBuffer.prototype.slice=function(...args){
    const out=slice.apply(this,args)
    if(this.byteLength===raw.length&&out.byteLength===bin.length)copies++
    return out
  }
  if(!reviewed){
    await load();assert.equal(kind,'stock','a new Ziwei export must stay on stock parsing')
  }else{
    const json=JSON.parse(raw.subarray(20,20+n))
    assert.deepEqual(json.buffers,[{byteLength:bin.length}]);assert.equal(json.bufferViews.length,2652)
    async function allViews(parser,expected){
      for(const [i,v] of json.bufferViews.entries()){
        assert.equal(v.buffer,0)
        const off=v.byteOffset??0,out=await parser.getDependency('bufferView',i)
        assert(out instanceof ArrayBuffer && Buffer.from(out).equals(expected.subarray(off,off+v.byteLength)),'bufferView '+i)
      }
    }
    const {parser}=await load()
    assert.deepEqual(requests,['Ziwei.glb']);assert.equal(copies,0,'eagerly copied the Ziwei Full BIN');assert.equal(kind,'owned')
    await allViews(parser,bin);assert.equal(copies,0)
    const whole=await parser.getDependency('buffer',0)
    assert(Buffer.from(whole).equals(bin));assert.strictEqual(await parser.getDependency('buffer',0),whole);assert.equal(copies,1)
    const index=0,offset=json.bufferViews[index].byteOffset??0,first=new Uint8Array(await parser.getDependency('bufferView',index))
    new Uint8Array(whole)[offset]^=1;assert.equal(first[0],bin[offset],'explicit buffer must be private')
    const next=await load(),second=new Uint8Array(await next.parser.getDependency('bufferView',index))
    assert.notStrictEqual(first.buffer,second.buffer)
    first[0]^=1;assert.equal(second[0],bin[offset],'actors must not share private views');assert.equal(copies,1)
    // The JSON fingerprint establishes layout only. Bytes must come from this response.
    const edited=Buffer.from(raw),positions=new Set()
    for(const mesh of json.meshes)for(const p of mesh.primitives)for(const key of ['POSITION','NORMAL','TEXCOORD_0']){
      const a=json.accessors[p.attributes[key]],v=json.bufferViews[a?.bufferView]
      if(v&&a.componentType===5126)positions.add((v.byteOffset??0)+(a.byteOffset??0))
    }
    assert(positions.size>30);for(const off of positions)edited[start+off]^=1
    payload=edited;const fresh=(await load()).parser;assert.equal(kind,'owned');await allViews(fresh,edited.subarray(start))
    assert(Buffer.from(await fresh.getDependency('buffer',0)).equals(edited.subarray(start)))
    assert.equal(copies,2,'only explicit whole-buffer reads should copy it')
    payload=raw;probe=true
    async function stock(id,tier){
      kind=null;await assert.rejects(load(id,tier),e=>e===halt);assert.equal(kind,'stock')
    }
    await stock('lord_3','lite');await stock('lord_4','full')
    const stem=characterAssets.lord_3
    try{characterAssets.lord_3='Alternate';await stock()}finally{characterAssets.lord_3=stem}
    for(const altered of [()=>'',u=>u.href+'?other',()=>'https://invalid.test/Ziwei.glb']){
      urlTransform=altered;await stock()
    }
    urlTransform=null;redirect=true;await stock();redirect=false
    failed=true;kind=null;await assert.rejects(load(),/Ziwei\.glb: 503/);assert.equal(kind,null);failed=false
    const changed=Buffer.from(raw),at=changed.indexOf('Blender',20);assert(at>=20&&at<20+n)
    changed[at]='Z'.charCodeAt(0);payload=changed;await stock()
    payload=Buffer.from(raw);payload.writeUInt32LE(0,start-4);await stock();payload=raw
    const subtle=crypto.subtle,digest=subtle.digest,ac=new AbortController()
    let entered,release;const hashing=new Promise(r=>entered=r),wait=new Promise(r=>release=r)
    try{
      subtle.digest=async()=>{throw Error('unavailable')};await stock()
      subtle.digest=async(...args)=>{entered();await wait;return digest.apply(subtle,args)}
      kind=null;const pending=load('lord_3','full',ac.signal);await hashing;ac.abort();release()
      await assert.rejects(pending,e=>e===ac.signal.reason);assert.equal(kind,null)
    }finally{delete subtle.digest}
  }
}finally{
  globalThis.fetch=originalFetch;GLTFLoader.prototype.parseAsync=parse;ArrayBuffer.prototype.slice=slice
  if(bitmap===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=bitmap
}
console.log(reviewed?'PASS: Ziwei direct Full: zero eager BIN copies; all 2652 views, explicit BIN, private actors, edited BIN and fallbacks.':'PASS: unreviewed Ziwei export used the stock parser.')
