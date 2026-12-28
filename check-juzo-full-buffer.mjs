// Juzo has one embedded BIN and uses Three's specular-material extension.
// Count real copies (not estimated RSS); exercise the same exported loader as Room 637.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {characterAssets} from './dist/character-assets.js'
import {readCharacterModel} from './dist/character-model.js'

globalThis.self??=globalThis
const dir=new URL('./dist/art/cast/',import.meta.url),file=name=>readFileSync(new URL(name,dir))
const full=file('Juzo.glb'),jsonSize=full.readUInt32LE(12),start=28+jsonSize,bin=full.subarray(start)
const json=JSON.parse(full.subarray(20,20+jsonSize)),signal=new AbortController().signal
const reviewed=jsonSize===264380&&bin.length===21560988&&
  createHash('sha256').update(full.subarray(20,20+jsonSize)).digest('hex')==='8fe646a32d47c30d3367f51eac053bd734cb64fd3f1f783eb8dc151be017b098'
const nativeFetch=fetch,parse=GLTFLoader.prototype.parseAsync,slice=ArrayBuffer.prototype.slice,bitmap=globalThis.createImageBitmap
const sentinel=Error('stop before parsing fallback'),requests=[]
let body=full,responseURL,redirected=false,probing=false,input=null,copies=0
try{
  globalThis.fetch=async(u,options)=>{
    const url=new URL(u.href??u.url??u);if(url.protocol==='blob:')return nativeFetch(u,options)
    assert.equal(new URL('.',url).href,dir.href);const name=url.pathname.split('/').at(-1);requests.push(name)
    const r=new Response(name==='Juzo-Field.glb'?file(name):body)
    Object.defineProperties(r,{url:{value:responseURL??url.href},redirected:{value:redirected}});return r
  }
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
  GLTFLoader.prototype.parseAsync=function(data,...args){input=data instanceof ArrayBuffer?'stock':'owned'
    if(probing)throw sentinel
    return parse.call(this,data,...args)
  }
  ArrayBuffer.prototype.slice=function(...args){const out=slice.apply(this,args)
    if(this.byteLength===full.length&&out.byteLength===bin.length)copies++
    return out
  }
  const load=(id='juzo',tier='full',s=signal)=>readCharacterModel(id,tier,s)
  if(!reviewed){
    // A later art export must remain usable, not inherit the old model's performance gate.
    await load();assert.equal(input,'stock','unreviewed Juzo layout must stay on stock parsing')
  }else await checkReviewed()

  async function checkReviewed(){
    assert.deepEqual(json.buffers,[{byteLength:bin.length}]);assert.equal(json.bufferViews.length,1050)
    assert.deepEqual(json.extensionsUsed,['KHR_materials_specular'])
    const {parser}=await load()
    assert.deepEqual(requests,['Juzo.glb']);assert.equal(copies,0,'Juzo Full eagerly copied the entire BIN');assert.equal(input,'owned')
    const spec=json.materials.findIndex(m=>m.extensions?.KHR_materials_specular);assert(spec>=0)
    const material=await parser.getDependency('material',spec);assert(material.isMeshPhysicalMaterial)
    assert.equal(material.specularIntensity,json.materials[spec].extensions.KHR_materials_specular.specularFactor)
    for(const [i,v] of json.bufferViews.entries()){
      const off=v.byteOffset??0,bytes=await parser.getDependency('bufferView',i)
      assert.equal(v.buffer,0);assert(bytes instanceof ArrayBuffer)
      assert.deepEqual(Buffer.from(bytes),bin.subarray(off,off+v.byteLength),'view '+i)
    }
    assert.equal(copies,0)
    const whole=await parser.getDependency('buffer',0);assert.deepEqual(Buffer.from(whole),bin)
    assert.strictEqual(await parser.getDependency('buffer',0),whole);assert.equal(copies,1)
    const i=37,off=json.bufferViews[i].byteOffset??0,a=new Uint8Array(await parser.getDependency('bufferView',i))
    new Uint8Array(whole)[off]^=1;assert.equal(a[0],bin[off])
    const other=await load(),b=new Uint8Array(await other.parser.getDependency('bufferView',i))
    assert.notStrictEqual(a.buffer,b.buffer);a[0]^=1;assert.equal(b[0],bin[off]);assert.equal(copies,1)
    // The allowlist pins path and layout, not the BIN contents. Identical views must expose
    // the actual input bytes even when a same-layout re-export changes a position value.
    const pos=json.accessors[json.meshes[0].primitives[0].attributes.POSITION],pv=json.bufferViews[pos.bufferView]
    body=Buffer.from(full);const at=(pv.byteOffset??0)+(pos.byteOffset??0);body[start+at]^=1
    const edited=await load(),bytes=new Uint8Array(await edited.parser.getDependency('bufferView',pos.bufferView))
    assert.equal(input,'owned');assert.equal(bytes[pos.byteOffset??0],body[start+at]);assert.notEqual(bytes[pos.byteOffset??0],bin[at])
    body=full
    probing=true
    async function expectStock(id,tier){input=null;await assert.rejects(load(id,tier),e=>e===sentinel);assert.equal(input,'stock')}
    await expectStock('juzo','lite');await expectStock('sosuke','full')
    const stem=characterAssets.juzo
    try{characterAssets.juzo='Juzo-New';await expectStock()}finally{characterAssets.juzo=stem}
    responseURL=new URL('redirect.glb',dir).href;await expectStock();responseURL=undefined
    redirected=true;await expectStock();redirected=false
    // Preserve the byte lengths while adding unreviewed extension metadata.
    const changed={...json,asset:{...json.asset,generator:'J'},extensionsUsed:['EXT_future']}
    const replacement=Buffer.from(JSON.stringify(changed));assert(replacement.length<=jsonSize)
    body=Buffer.from(full);body.fill(32,20,start-8);replacement.copy(body,20);await expectStock()
    body=Buffer.from(full);body.writeUInt32LE(bin.length-4,start-8);await expectStock();body=full
    const subtle=globalThis.crypto.subtle,digest=subtle.digest
    try{
      subtle.digest=async()=>{throw Error('digest unavailable')};await expectStock()
      let entered,resume;const ready=new Promise(r=>entered=r),gate=new Promise(r=>resume=r),ac=new AbortController()
      subtle.digest=async(...args)=>{entered();await gate;return digest.apply(subtle,args)}
      input=null;const pending=load('juzo','full',ac.signal);await ready;ac.abort();resume()
      await assert.rejects(pending,e=>e===ac.signal.reason);assert.equal(input,null)
    }finally{delete subtle.digest}
  }
}finally{
  globalThis.fetch=nativeFetch;ArrayBuffer.prototype.slice=slice;GLTFLoader.prototype.parseAsync=parse
  if(bitmap===undefined)delete globalThis.createImageBitmap;else globalThis.createImageBitmap=bitmap
}
console.log(reviewed?'PASS: Juzo Full keeps 1050 views, updated BIN values, specular material and actor ownership without an eager whole-BIN copy.':
  'PASS: new Juzo Full art layout remains on the stock parser; no inherited memory or art claim.')
