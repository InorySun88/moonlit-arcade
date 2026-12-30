// Exercise the reviewed Tsubaki Full export through the real packed loader, not a
// machine-dependent timing threshold. Three still owns sparse/quantized accessors.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {characterAssets} from './dist/character-assets.js'
import {characterModel,readCharacterModel,setModelQuality} from './dist/character-model.js'

globalThis.self??=globalThis
const dir=new URL('./dist/art/cast/',import.meta.url),file=n=>readFileSync(new URL(n,dir))
const names=['Tsubaki.glb.gz.1','Tsubaki.glb.gz.2'],original=names.map(file)
const raw=gunzipSync(Buffer.concat(original)),size=raw.readUInt32LE(12),start=28+size,bin=raw.subarray(start)
const reviewed=size===1802588&&bin.length===15129268&&
  createHash('sha256').update(raw.subarray(20,20+size)).digest('hex')==='d6800160cb62c767af4b94be4ee36090c8c52b9be440ada3845807d73daf8e6d'
const native=fetch,parse=GLTFLoader.prototype.parseAsync,slice=ArrayBuffer.prototype.slice,bitmap=globalThis.createImageBitmap
const signal=new AbortController().signal,load=(tier='full',s=signal,id='tsubaki')=>readCharacterModel(id,tier,s)
const stop=Error('stop at parser boundary'),requests=[]
let parts=original,changeURL,redirectIndex=-1,failIndex=-1,probe=false,input=null,copies=0,partGate
function repack(bytes){const gz=gzipSync(bytes,{level:1}),at=Math.floor(gz.length/2);parts=[gz.subarray(0,at),gz.subarray(at)]}
try{
  globalThis.fetch=async(u,opts)=>{
    const url=new URL(u.href??u.url??u)
    if(url.protocol==='blob:')return native(u,opts)
    assert.equal(new URL('.',url).href,dir.href)
    opts.signal.throwIfAborted()
    const name=url.pathname.split('/').at(-1),i=/\.gz\.([12])$/.test(name)?Number(name.at(-1))-1:-1
    requests.push(name)
    if(partGate&&i===1)await partGate(opts.signal)
    opts.signal.throwIfAborted()
    const bad=i>=0&&failIndex===i
    const r=new Response(bad?null:i>=0?parts[i]:file('Tsubaki-Field.glb'),{status:bad?503:200})
    Object.defineProperties(r,{url:{value:changeURL?changeURL(url,i):url.href},redirected:{value:i>=0&&i===redirectIndex}})
    return r
  }
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
  GLTFLoader.prototype.parseAsync=function(data,...args){
    input=data instanceof ArrayBuffer?'stock':'owned'
    if(probe)throw stop
    return parse.call(this,data,...args)
  }
  ArrayBuffer.prototype.slice=function(...args){
    const result=slice.apply(this,args)
    if(this.byteLength===raw.length&&result.byteLength===bin.length)copies++
    return result
  }
  if(!reviewed){
    await load();assert.equal(input,'stock','a different export must not use this reviewed layout')
  }else{
    const json=JSON.parse(raw.subarray(20,20+size))
    assert.deepEqual(json.buffers,[{byteLength:bin.length}]);assert.equal(json.bufferViews.length,278)
    assert.deepEqual(json.extensionsRequired,['KHR_mesh_quantization'])
    assert(json.accessors.some(a=>a.sparse),'reviewed sparse accessors')
    async function verify(parser,expected){
      for(const [i,v] of json.bufferViews.entries()){
        assert.equal(v.buffer,0);assert(!v.extensions)
        const off=v.byteOffset??0,out=await parser.getDependency('bufferView',i)
        assert(out instanceof ArrayBuffer && Buffer.from(out).equals(expected.subarray(off,off+v.byteLength)),'view '+i)
      }
    }
    const {parser,scene,animations}=await load()
    const hand=side=>scene.getObjectByName(side+'Hand').getWorldPosition(new T.Vector3())
    const span=hand('Left').sub(hand('Right'))
    assert(span.x>1.38&&Math.hypot(span.y,span.z)<.001,'horizontal arm bind')
    const shot=animations.find(clip=>clip.name==='ThornFlurry')
    const sword=scene.getObjectByName('RightWeapon')
    const mixer=new T.AnimationMixer(scene),action=mixer.clipAction(shot)
    assert.equal(sword.scale.x,0)
    action.play();mixer.setTime(shot.duration/2);assert.equal(sword.scale.x,1)
    action.stop();assert.equal(sword.scale.x,0)
    assert.deepEqual(requests,names);assert.equal(copies,0,'Tsubaki Full eagerly copied the BIN');assert.equal(input,'owned')
    await verify(parser,bin);assert.equal(copies,0)
    const whole=await parser.getDependency('buffer',0)
    assert(Buffer.from(whole).equals(bin));assert.strictEqual(await parser.getDependency('buffer',0),whole);assert.equal(copies,1)
    const offset=json.bufferViews[0].byteOffset??0,first=new Uint8Array(await parser.getDependency('bufferView',0))
    new Uint8Array(whole)[offset]^=1;assert.equal(first[0],bin[offset],'explicit BIN must be private')
    const next=await load(),second=new Uint8Array(await next.parser.getDependency('bufferView',0))
    assert.notStrictEqual(first.buffer,second.buffer)
    first[0]^=1;assert.equal(second[0],bin[offset],'actors must not share views')
    assert.equal(copies,1)
    // The same JSON with different BIN values must use this response, not the
    // reviewed file or cached bytes from another actor.
    const edited=Buffer.from(raw),positions=new Set()
    for(const mesh of json.meshes)for(const p of mesh.primitives){
      const a=json.accessors[p.attributes.POSITION],v=json.bufferViews[a?.bufferView]
      if(v&&a.componentType===5126)positions.add((v.byteOffset??0)+(a.byteOffset??0))
    }
    assert(positions.size>=20);for(const off of positions)edited[start+off]^=1
    repack(edited);const fresh=(await load()).parser;assert.equal(input,'owned')
    await verify(fresh,edited.subarray(start))
    assert(Buffer.from(await fresh.getDependency('buffer',0)).equals(edited.subarray(start)))
    assert.equal(copies,2,'only direct whole-BIN requests may copy the BIN')
    parts=original;probe=true
    async function stock(tier,id='tsubaki'){
      input=null;await assert.rejects(load(tier??'full',signal,id),e=>e===stop);assert.equal(input,'stock')
    }
    await stock('lite');await stock('full','v7')
    for(const i of [0,1]){
      for(const altered of [url=>url.href+'?from=alternate',()=>'']){
        changeURL=(url,part)=>part===i?altered(url):url.href;await stock()
      }
      changeURL=null;redirectIndex=i;await stock();redirectIndex=-1
      requests.length=0;failIndex=i;input=null;await assert.rejects(load(),new RegExp(names[i].replaceAll('.','\\.')+': 503'));assert.equal(input,null);assert.deepEqual(requests,names.slice(0,i+1))
      failIndex=-1
    }
    try{characterAssets.tsubaki='Alternate';await stock()}finally{characterAssets.tsubaki='Tsubaki'}
    const changed=Buffer.from(raw),at=changed.indexOf('Moonlit Arcade',20);assert(at>=20&&at<20+size)
    changed[at]^=1;repack(changed);await stock()
    const wrongHeader=Buffer.from(raw);wrongHeader.writeUInt32LE(0,start-4);repack(wrongHeader);await stock();parts=original
    // A cancelled request must not reach either parser, even mid-stream or while
    // the metadata digest is pending. An unavailable digest must use stock.
    const ac=new AbortController()
    let entered;const waiting=new Promise(r=>entered=r)
    partGate=s=>new Promise((resolve,reject)=>{s.addEventListener('abort',()=>reject(s.reason),{once:true});entered()})
    input=null;const stream=load('full',ac.signal);await waiting;ac.abort()
    await assert.rejects(stream,e=>e===ac.signal.reason);assert.equal(input,null);partGate=null
    const subtle=crypto.subtle,digest=subtle.digest,hashAbort=new AbortController()
    let hashing,release;const hashStart=new Promise(r=>hashing=r),gate=new Promise(r=>release=r)
    try{
      subtle.digest=async()=>{throw Error('unavailable')};await stock()
      subtle.digest=async(...args)=>{hashing();await gate;return digest.apply(subtle,args)}
      input=null;const pending=load('full',hashAbort.signal);await hashStart;hashAbort.abort();release()
      await assert.rejects(pending,e=>e===hashAbort.signal.reason);assert.equal(input,null)
    }finally{delete subtle.digest}
    // Exercise the real actor lifecycle. Failed cold Full still falls back to
    // Lite, and its next real entry retries the exact Full; never keep both.
    probe=false;setModelQuality('2')
    const host=new T.Group(),skin=characterModel('tsubaki',host)
    try{
      requests.length=0;failIndex=1
      assert(await skin.start());assert.equal(skin.tier,'lite');assert.equal(input,'stock')
      assert.deepEqual(requests,[...names,'Tsubaki-Field.glb'])
      assert.equal(host.children.length,1);assert(skin.has('Idle')&&skin.has('briar_06'))
      skin.stop();assert.equal(host.children.length,0)
      requests.length=0;failIndex=-1
      assert(await skin.start());assert.equal(skin.tier,'full');assert.equal(input,'owned')
      assert.deepEqual(requests,names);assert.equal(host.children.length,1);assert(skin.has('Idle')&&skin.has('briar_06'))
    }finally{skin.stop()}
    assert.equal(host.children.length,0);assert.equal(copies,2)
  }
}finally{
  globalThis.fetch=native;GLTFLoader.prototype.parseAsync=parse;ArrayBuffer.prototype.slice=slice
  if(bitmap===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=bitmap
}
console.log(reviewed?'PASS: packed Tsubaki Full zero eager BIN copy; all reviewed views, private actors, changed BIN, redirect/layout/error/cancel/actor-retry fallbacks.':
  'PASS: new Tsubaki Full layout stayed on the stock parser.')
