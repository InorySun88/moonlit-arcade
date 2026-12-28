// Exercise the exact two packed files through the public loader. The regression is a
// whole-BIN copy, not a browser-dependent timing or RSS threshold.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {characterAssets} from './dist/character-assets.js'
import {readCharacterModel} from './dist/character-model.js'

globalThis.self??=globalThis
const dir=new URL('./dist/art/cast/',import.meta.url),file=n=>readFileSync(new URL(n,dir))
const names=['Yae.glb.gz.1','Yae.glb.gz.2'],original=names.map(file)
const raw=gunzipSync(Buffer.concat(original)),size=raw.readUInt32LE(12),start=28+size,bin=raw.subarray(start)
const reviewed=size===344412&&bin.length===22069420&&
  createHash('sha256').update(raw.subarray(20,20+size)).digest('hex')==='78bcc3a00e56537cab1173c59c00bfc53e898f9076a2117b82978a1ea681794c'
const native=fetch,parse=GLTFLoader.prototype.parseAsync,slice=ArrayBuffer.prototype.slice,bitmap=globalThis.createImageBitmap
const signal=new AbortController().signal,load=(id='yae',tier='full',s=signal)=>readCharacterModel(id,tier,s)
const stop=Error('stop at parser boundary'),requests=[]
let parts=original,changeURL,redirectIndex=-1,failIndex=-1,probe=false,input=null,copies=0
function repack(bytes){const gz=gzipSync(bytes,{level:1}),at=Math.floor(gz.length/2);parts=[gz.subarray(0,at),gz.subarray(at)]}
try{
  globalThis.fetch=async(u,opts)=>{
    const url=new URL(u.href??u.url??u)
    if(url.protocol==='blob:')return native(u,opts)
    const name=url.pathname.split('/').at(-1),i=/\.gz\.([12])$/.test(name)?Number(name.at(-1))-1:-1
    requests.push(name)
    const bad=i>=0&&failIndex===i
    const r=new Response(bad?null:i>=0?parts[i]:file('Yae-Web.glb'),{status:bad?503:200})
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
    await load();assert.equal(input,'stock','A new export must not inherit this layout’s performance claim')
  }else{
    const json=JSON.parse(raw.subarray(20,20+size))
    assert.deepEqual(json.buffers,[{byteLength:bin.length}]);assert.equal(json.bufferViews.length,1685)
    const {parser}=await load()
    assert.deepEqual(requests,names);assert.equal(copies,0,'Yae Full eagerly copied the BIN');assert.equal(input,'owned')
    // Request all views, then buffer(0); both are privately owned as in three's stock parser.
    async function verify(parser,expected){
      for(const [i,v] of json.bufferViews.entries()){
        const off=v.byteOffset??0,buf=await parser.getDependency('bufferView',i)
        assert(buf instanceof ArrayBuffer);assert(Buffer.from(buf).equals(expected.subarray(off,off+v.byteLength)),'view '+i)
      }
    }
    await verify(parser,bin);assert.equal(copies,0)
    const whole=await parser.getDependency('buffer',0);assert(Buffer.from(whole).equals(bin))
    assert.strictEqual(await parser.getDependency('buffer',0),whole);assert.equal(copies,1)
    const first=json.bufferViews[0].byteOffset??0,view1=new Uint8Array(await parser.getDependency('bufferView',0))
    new Uint8Array(whole)[first]^=1;assert.equal(view1[0],bin[first])
    const second=await load(),view2=new Uint8Array(await second.parser.getDependency('bufferView',0))
    assert.notStrictEqual(view1.buffer,view2.buffer);view1[0]^=1;assert.equal(view2[0],bin[first]);assert.equal(copies,1)
    // Same layout, different values: no view may come from the reviewed file or from an earlier actor.
    const edited=Buffer.from(raw),changed=new Set()
    for(const mesh of json.meshes)for(const p of mesh.primitives)for(const key of ['POSITION','NORMAL','TEXCOORD_0']){
      const a=json.accessors[p.attributes[key]],v=json.bufferViews[a?.bufferView];if(!v||a.componentType!==5126)continue
      changed.add((v.byteOffset??0)+(a.byteOffset??0))
    }
    assert.equal(changed.size,49);for(const i of changed)edited[start+i]^=1
    repack(edited);const fresh=await load();assert.equal(input,'owned');await verify(fresh.parser,edited.subarray(start))
    assert(Buffer.from(await fresh.parser.getDependency('buffer',0)).equals(edited.subarray(start)))
    parts=original;probe=true
    async function stock(id,tier){input=null;await assert.rejects(load(id,tier),e=>e===stop);assert.equal(input,'stock')}
    await stock('yae','lite')
    for(const i of [0,1]){
      failIndex=-1
      for(const other of [url=>url.href+'?from=alternate',()=>'']){
        changeURL=(url,part)=>part===i?other(url):url.href;await stock()
      }
      changeURL=null;redirectIndex=i;await stock();redirectIndex=-1
      failIndex=i;input=null;await assert.rejects(load(),new RegExp(names[i].replaceAll('.','\\.')+': 503'));assert.equal(input,null)
    }
    failIndex=-1
    try{characterAssets.yae='Different';await stock()}finally{characterAssets.yae='Yae'}
    // Preserving byte lengths alone cannot authorize different metadata or a malformed header.
    const otherLayout=Buffer.from(raw),field=raw.indexOf('generator',20);assert(field>=20&&field<20+size);otherLayout[field]^=1
    repack(otherLayout);await stock()
    const wrongHeader=Buffer.from(raw);wrongHeader.writeUInt32LE(0,start-4);repack(wrongHeader);await stock()
    parts=original
    // Cancellation while the metadata check is pending must never enter either parser.
    const subtle=crypto.subtle,digest=subtle.digest,ac=new AbortController()
    let entered,resume;const checking=new Promise(r=>entered=r),gate=new Promise(r=>resume=r)
    try{
      subtle.digest=async(...args)=>{entered();await gate;return digest.apply(subtle,args)}
      input=null;const pending=load('yae','full',ac.signal);await checking;ac.abort();resume()
      await assert.rejects(pending,e=>e===ac.signal.reason);assert.equal(input,null)
    }finally{delete subtle.digest}
  }
}finally{
  globalThis.fetch=native;GLTFLoader.prototype.parseAsync=parse;ArrayBuffer.prototype.slice=slice
  if(bitmap===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=bitmap
}
console.log(reviewed?'PASS: two verified Yae parts, 1685 private views, changed BIN, redirect/layout/error/cancel fallbacks, no eager whole-BIN copy.':
  'PASS: new Yae Full layout stayed on the stock parser.')
