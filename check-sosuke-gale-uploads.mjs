// Optional, headless regression: node check-sosuke-gale-uploads.mjs (from repo root).
// Use the shipped pose and effect pack; pixel output and driver/FPS are not measured here.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {characterModel} from './dist/character-model.js'
import {galeBurst} from './dist/sosuke-gale.js'

const read=path=>readFileSync(new URL('./dist/art/'+path,import.meta.url))
const pack=read('sosuke-gale.bin'),fetchImage=globalThis.fetch
globalThis.fetch=(url,options)=>{
  if(url==='./art/sosuke-gale.bin')return Promise.resolve(new Response(pack))
  assert(/^(blob:|data:)/.test(String(url)),'unexpected resource: '+url)
  return fetchImage(url,options)
}
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const load=async(_,tier)=>{
  const data=read(tier==='lite'?'cast/Sosuke-Field.glb':'cast/Sosuke.glb')
  return new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
}

for(const [tier,motion] of [['lite',true],['full',false]]){
  const skin=characterModel('sosuke',new T.Group(),undefined,undefined,load,()=>tier)
  assert(await skin.start())
  const effect=await galeBurst(skin,new AbortController().signal),cam=new T.PerspectiveCamera(50,1.5,.1,300)
  const shadow=new T.Object3D(),point=new T.Vector3(0,1,2),gpu=new Map(),hits=[],tiles=new Set()
  let bytes=0,oldBytes=0,short=0
  for(let frame=0;frame<=effect.span*30;frame++){
    if(effect.draw(frame/30,cam,shadow,point,motion))hits.push(frame)
    if(frame%19===0)continue // leave an old range pending while live counts change
    if(frame===191)gpu.clear() // fresh GPU objects must receive their entire initial array
    for(const mesh of effect.layer.children)if(mesh.visible){
      const {fxTint,fxTile}=mesh.geometry.attributes
      tiles.add(fxTile)
      for(const a of [mesh.instanceMatrix,fxTint,fxTile]){
        let buf=gpu.get(a);oldBytes+=a.array.byteLength
        if(!buf){buf={copy:a.array.slice(),v:a.version};gpu.set(a,buf);bytes+=a.array.byteLength}
        else if(buf.v!==a.version){
          assert(a.updateRanges.length<=1,'pending updates must replace one another')
          const [{start,count}]=a.updateRanges.length?a.updateRanges:[{start:0,count:a.array.length}]
          assert.equal(start,0);assert.equal(count,mesh.count*a.itemSize)
          buf.copy.set(a.array.subarray(0,count));buf.v=a.version;bytes+=count*a.array.BYTES_PER_ELEMENT
          if(count<a.array.length)short++
          a.clearUpdateRanges()
        }
        const n=mesh.count*a.itemSize
        assert.deepEqual(buf.copy.subarray(0,n),a.array.subarray(0,n),'stale drawn instances')
      }
    }
  }
  assert.deepEqual(hits,[131,156,183,269])
  assert([...tiles].some(a=>a.version===0)&&[...tiles].some(a=>a.version>0),'expect fixed and animated UVs')
  assert(short>0&&bytes<oldBytes)
  console.log(tier,{uploadedBytes:bytes,fullUploadReferenceBytes:oldBytes})
  effect.dispose();skin.stop()
}
