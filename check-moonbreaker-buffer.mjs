// First field/battle Moonbreaker. Count actual whole-BIN slices, not elapsed time or RSS.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {setImmediate as turn} from 'node:timers/promises'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {Group} from './dist/vendor/three.js'
import {characterAssets} from './dist/character-assets.js'
import {characterModel,readCharacterModel,setModelQuality} from './dist/character-model.js'

assert.equal(typeof global.gc,'function','run with --expose-gc')
globalThis.self??=globalThis
const dir=new URL('./dist/art/cast/',import.meta.url),signal=new AbortController().signal
const tiers={}
for(const [tier,name,hash,bytes] of [
  ['lite','Moonbreaker-Field.glb','93bda8faa4229a27356e2e9f9c19f8cfc9b12c5a84c769f40b190643a77e8a45',2374792],
  ['full','Moonbreaker.glb','5813d361ad372e64838430e7d9f7b3ebc98bdc4d5f2df95fbb7da568d88dd226',6437736]
]){
  const raw=readFileSync(new URL(name,dir)),n=raw.readUInt32LE(12),metadata=raw.subarray(20,20+n),start=28+n
  tiers[tier]={tier,name,raw,start,bin:raw.subarray(start),json:JSON.parse(metadata),
    reviewed:createHash('sha256').update(metadata).digest('hex')===hash&&raw.length-start===bytes}
}
const clips=['Idle','Walk','Run','Swipe','DoubleRake','Gore','Guard','Roar','Sunder','Hurt','Recover','Fall']
const nativeFetch=fetch,parse=GLTFLoader.prototype.parseAsync,slice=ArrayBuffer.prototype.slice
const bitmap=globalThis.createImageBitmap,cryptoDescriptor=Object.getOwnPropertyDescriptor(globalThis,'crypto')
const sources=new WeakMap(),requests=[],sliced=[]
let sourceRef,body,changeURL,redirect=false,failFull=false,stop=false,seen
const sentinel=Error('at Three parser boundary')
try{
  globalThis.fetch=async(u,opt)=>{
    const url=new URL(u.url??u.href??u)
    if(url.protocol==='blob:')return nativeFetch(u,opt)
    assert.equal(new URL('.',url).href,dir.href)
    opt.signal.throwIfAborted()
    const name=url.pathname.split('/').pop();requests.push(name)
    const entry=name===tiers.lite.name?tiers.lite:tiers.full
    const res=new Response(body??entry.raw,{status:failFull&&name===tiers.full.name?503:200})
    Object.defineProperties(res,{url:{value:changeURL?changeURL(url):url.href},redirected:{value:redirect}})
    const read=res.arrayBuffer.bind(res)
    res.arrayBuffer=async()=>{const b=await read();sources.set(b,entry);sourceRef=new WeakRef(b);return b}
    return res
  }
  // Node has no bitmap decoder; the native-browser check covers real decoding.
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
  GLTFLoader.prototype.parseAsync=function(input,...args){
    seen=input instanceof ArrayBuffer?'stock':'views'
    if(stop)throw sentinel
    return parse.call(this,input,...args)
  }
  ArrayBuffer.prototype.slice=function(...args){
    const b=slice.apply(this,args),entry=sources.get(this)
    if(entry&&args[0]===entry.start&&b.byteLength===entry.bin.length)sliced.push(b.byteLength)
    return b
  }
  const load=(tier,id='moonbreaker',s=signal)=>readCharacterModel(id,tier,s)
  async function stock(tier,id){
    seen=null;stop=true
    try{await assert.rejects(load(tier,id),e=>e===sentinel);assert.equal(seen,'stock')}finally{stop=false}
  }
  const expectClips=asset=>assert.deepEqual(asset.animations.map(c=>c.name),clips)
  for(const e of Object.values(tiers)){
    const {tier,name,raw,start,json,bin}=e
    // A future re-export is still valid: opt out of this layout-specific optimization.
    if(!e.reviewed){await stock(tier);continue}
    assert.deepEqual(json.buffers,[{byteLength:bin.length}]);assert.equal(json.bufferViews.length,603)
    changeURL=()=>'';sliced.length=0
    const original=await load(tier);expectClips(original);assert.equal(seen,'stock')
    assert.deepEqual(sliced,[bin.length],tier+' stock control');changeURL=null
    requests.length=sliced.length=0
    const asset=await load(tier);assert.equal(seen,'views');assert.deepEqual(requests,[name]);expectClips(asset)
    for(const [i,view] of json.bufferViews.entries()){
      assert.equal(view.buffer,0);const off=view.byteOffset??0,got=await asset.parser.getDependency('bufferView',i)
      assert(got instanceof ArrayBuffer&&Buffer.from(got).equals(bin.subarray(off,off+view.byteLength)),tier+' view '+i)
    }
    assert.deepEqual(sliced,[],tier+' should not copy its entire BIN during parse or normal view reads')
    const whole=await asset.parser.getDependency('buffer',0),again=await asset.parser.getDependency('buffer',0)
    assert(Buffer.from(whole).equals(bin));assert.strictEqual(again,whole);assert.deepEqual(sliced,[bin.length])
    const pos=json.accessors[json.meshes[0].primitives[0].attributes.POSITION],i=pos.bufferView,at=pos.byteOffset??0,off=(json.bufferViews[i].byteOffset??0)+at
    const owned=new Uint8Array(await asset.parser.getDependency('bufferView',i))
    new Uint8Array(whole)[off]^=1;assert.equal(owned[at],bin[off],'whole BIN must be private')
    const modified=body=Buffer.from(raw);modified[start+off]^=1
    const second=await load(tier),fresh=new Uint8Array(await second.parser.getDependency('bufferView',i))
    assert.equal(seen,'views');assert.notStrictEqual(owned.buffer,fresh.buffer)
    assert.equal(fresh[at],modified[start+off]);assert.equal(owned[at],bin[off]);body=null
    assert.deepEqual(sliced,[bin.length],'no cross-actor data/cache')
    changeURL=u=>u.href+'?variant';await stock(tier);changeURL=()=>'';await stock(tier);changeURL=null
    redirect=true;await stock(tier);redirect=false
    const generator=raw.indexOf('original sculpt',20);assert(generator>=20&&generator<start-8)
    body=Buffer.from(raw);body[generator]^=1;await stock(tier)
    body=Buffer.from(raw);body.writeUInt32LE(0,start-4);await stock(tier);body=null
    Object.defineProperty(globalThis,'crypto',{configurable:true,value:undefined})
    try{await stock(tier)}finally{Object.defineProperty(globalThis,'crypto',cryptoDescriptor)}
    const ac=new AbortController(),subtle=crypto.subtle,digest=subtle.digest
    let resume,entered
    const waiting=new Promise(r=>resume=r),hashing=new Promise(r=>entered=r)
    try{
      subtle.digest=async()=>{throw Error('unavailable')};await stock(tier)
      subtle.digest=async(...args)=>{entered();await waiting;return digest.apply(subtle,args)}
      seen=null;const pending=load(tier,'moonbreaker',ac.signal);await hashing;ac.abort();resume()
      await assert.rejects(pending,e=>e===ac.signal.reason);assert.equal(seen,null,'cancelled digest must not start parsing')
    }finally{delete subtle.digest}
    console.log(tier+': avoided one '+bin.length+'-byte eager BIN allocation; 603 byte-exact private views and 12 clips')
  }
  // Filename aliases or other actors never inherit Moonbreaker’s reviewed path.
  const stem=characterAssets.moonbreaker
  try{characterAssets.moonbreaker='Unlisted';await stock('full')}finally{characterAssets.moonbreaker=stem}
  await stock('full','lord_4')
  const host=new Group(),skin=characterModel('moonbreaker',host)
  try{
    setModelQuality('2');failFull=true;requests.length=sliced.length=0
    assert(await skin.start());assert.equal(skin.tier,'lite');assert.equal(seen,tiers.lite.reviewed?'views':'stock')
    assert.deepEqual(requests,[tiers.full.name,tiers.lite.name]);assert.equal(host.children.length,1)
    // While the installed scene/mixer is still alive, it must not retain the response via a parser, subarray or plugin.
    for(let i=0;i<8;i++){await turn();global.gc()}
    assert(!sourceRef.deref(),'installed fallback retained its entire source GLB')
    skin.stop();assert.equal(host.children.length,0)
    failFull=false;requests.length=0;assert(await skin.start());assert.equal(skin.tier,'full')
    assert.deepEqual(requests,[tiers.full.name]);assert(clips.every(n=>skin.has(n)))
    for(let i=0;i<8;i++){await turn();global.gc()}
    assert(!sourceRef.deref(),'installed Full actor retained its entire source GLB')
    skin.sample('Swipe',0,.5);assert.equal(host.children.length,1)
  }finally{skin.stop()}
  assert.equal(host.children.length,0)
}finally{
  globalThis.fetch=nativeFetch;ArrayBuffer.prototype.slice=slice;GLTFLoader.prototype.parseAsync=parse
  if(bitmap===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=bitmap
}
