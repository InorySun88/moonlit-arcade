// The practice opponent uses one reviewed, direct Full GLB. Measure its eager BIN copy
// through the game's public API; elapsed time and OS-dependent RSS are not CI gates.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {characterAssets} from './dist/character-assets.js'
import * as T from './dist/vendor/three.js'
import {readCharacterModel,characterModel,setModelQuality} from './dist/character-model.js'

globalThis.self??=globalThis
const dir=new URL('./dist/art/cast/',import.meta.url)
const file=n=>readFileSync(new URL(n,dir)),raw=file('Bishop.glb'),n=raw.readUInt32LE(12),start=28+n,bin=raw.subarray(start)
const reviewed=n===775284&&bin.length===15709168&&
  createHash('sha256').update(raw.subarray(20,20+n)).digest('hex')==='c140c992d9db4a8c1fe72a7c286d1ef19ff732d08b88f610ac1c9f477bc5d885'
const originalFetch=fetch,parse=GLTFLoader.prototype.parseAsync,slice=ArrayBuffer.prototype.slice,bitmap=globalThis.createImageBitmap
const halt=Error('parser boundary'),signal=new AbortController().signal
let payload=raw,urlTransform,redirect=false,failed=false,probe=false,kind=null,copies=0,fetchGate
const requests=[]
const load=(id='lord_2',tier='full',s=signal)=>readCharacterModel(id,tier,s)
try{
  globalThis.fetch=async(u,options)=>{
    const request=new URL(u.href??u.url??u)
    if(request.protocol==='blob:')return originalFetch(u,options)
    assert.equal(new URL('.',request).href,dir.href)
    const name=request.pathname.split('/').pop();requests.push(name)
    options.signal.throwIfAborted()
    if(fetchGate)await fetchGate(options.signal)
    options.signal.throwIfAborted()
    const unavailable=failed&&name==='Bishop.glb'
    const r=new Response(unavailable?null:name==='Bishop-Field.glb'?file(name):payload,{status:unavailable?503:200})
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
    await load();assert.equal(kind,'stock','a new Bishop export must stay on stock parsing')
  }else{
    const json=JSON.parse(raw.subarray(20,20+n))
    assert.deepEqual(json.buffers,[{byteLength:bin.length}]);assert.equal(json.bufferViews.length,2475)
    async function allViews(parser,expected){
      for(const [i,v] of json.bufferViews.entries()){
        assert.equal(v.buffer,0)
        const off=v.byteOffset??0,out=await parser.getDependency('bufferView',i)
        assert(out instanceof ArrayBuffer && Buffer.from(out).equals(expected.subarray(off,off+v.byteLength)),'bufferView '+i)
      }
    }
    const {parser}=await load()
    assert.deepEqual(requests,['Bishop.glb']);assert.equal(copies,0,'eagerly copied the Bishop Full BIN');assert.equal(kind,'owned')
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
    await stock('lord_2','lite');await stock('lord_4','full')
    const stem=characterAssets.lord_2
    try{characterAssets.lord_2='Alternate';await stock()}finally{characterAssets.lord_2=stem}
    for(const altered of [()=>'',u=>u.href+'?other',()=>'https://invalid.test/Bishop.glb']){
      urlTransform=altered;await stock()
    }
    urlTransform=null;redirect=true;await stock();redirect=false
    failed=true;kind=null;await assert.rejects(load(),/Bishop\.glb: 503/);assert.equal(kind,null);failed=false
    const changed=Buffer.from(raw),at=changed.indexOf('Blender',20);assert(at>=20&&at<20+n)
    changed[at]='Z'.charCodeAt(0);payload=changed;await stock()
    payload=Buffer.from(raw);payload.writeUInt32LE(0,start-4);await stock();payload=raw
    const fetchAbort=new AbortController()
    let reached;const fetching=new Promise(r=>reached=r)
    fetchGate=s=>new Promise((resolve,reject)=>{s.addEventListener('abort',()=>reject(s.reason),{once:true});reached()})
    kind=null;const firstPending=load('lord_2','full',fetchAbort.signal);await fetching;fetchAbort.abort()
    await assert.rejects(firstPending,e=>e===fetchAbort.signal.reason);assert.equal(kind,null);fetchGate=null
    const subtle=crypto.subtle,digest=subtle.digest,ac=new AbortController()
    let entered,release;const hashing=new Promise(r=>entered=r),wait=new Promise(r=>release=r)
    try{
      subtle.digest=async()=>{throw Error('unavailable')};await stock()
      subtle.digest=async(...args)=>{entered();await wait;return digest.apply(subtle,args)}
      kind=null;const pending=load('lord_2','full',ac.signal);await hashing;ac.abort();release()
      await assert.rejects(pending,e=>e===ac.signal.reason);assert.equal(kind,null)
    }finally{delete subtle.digest}
    probe=false;setModelQuality('2')
    const host=new T.Group(),skin=characterModel('lord_2',host)
    try{
      failed=true;requests.length=0
      assert(await skin.start());assert.equal(skin.tier,'lite');assert.equal(kind,'stock')
      assert.deepEqual(requests,['Bishop.glb','Bishop-Field.glb']);assert.equal(host.children.length,1)
      skin.stop();assert.equal(host.children.length,0)
      failed=false;requests.length=0
      assert(await skin.start());assert.equal(skin.tier,'full');assert.equal(kind,'owned')
      assert.deepEqual(requests,['Bishop.glb']);assert.equal(host.children.length,1)
      assert(skin.has('Idle'))
    }finally{skin.stop()}
    assert.equal(host.children.length,0);assert.equal(copies,2)
  }
}finally{
  globalThis.fetch=originalFetch;GLTFLoader.prototype.parseAsync=parse;ArrayBuffer.prototype.slice=slice
  if(bitmap===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=bitmap
}
console.log(reviewed?'PASS: Bishop direct Full: zero eager BIN copies; all 2475 views, explicit BIN, private actors, edited BIN and fallbacks.':'PASS: unreviewed Bishop export used the stock parser.')
