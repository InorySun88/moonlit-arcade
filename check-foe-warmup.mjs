// CPU-only. Enemy sheets reach WebGL as decoded bitmaps, then give the memory
// back; every unsupported, uncached or late case keeps the ordinary <img>.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {warmFoeSheets} from './dist/foe-sheets.js'

const real={navigator:Object.getOwnPropertyDescriptor(globalThis,'navigator'),fetch:globalThis.fetch,bitmap:globalThis.createImageBitmap}
const agent=userAgent=>Object.defineProperty(globalThis,'navigator',{value:{userAgent},configurable:true})
agent('Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36')
const sheet=()=>{const map=new T.Texture({src:'./textures/pearl.webp'});map.needsUpdate=true;return map}
let closed=0,requests=0,answer=()=>({ok:true,blob:async()=>'file'}),between=()=>{}
globalThis.fetch=async(src,options)=>{
  requests++
  assert.deepEqual(options,{mode:'same-origin',cache:'only-if-cached'},'never a second download')
  return answer()
}
globalThis.createImageBitmap=async(file,options)=>{
  assert.deepEqual(options,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  between()
  return {close(){closed++}}
}
{
  const pearl=sheet(),image=pearl.image,version=pearl.version
  await warmFoeSheets({pearl})
  assert.notEqual(pearl.image,image)
  assert.equal(closed,0,'pixels stay until the upload')
  pearl.onUpdate(pearl)
  assert.equal(pearl.image,image,'later uploads use the <img>')
  assert.equal(pearl.onUpdate,null)
  assert.equal(pearl.version,version,'handing the <img> back does not upload again')
  assert.equal(closed,1)
}
{
  // An enemy that appears during the decode uploads the <img> itself.
  const pearl=sheet(),image=pearl.image
  between=()=>pearl.onUpdate(pearl)
  await warmFoeSheets({pearl})
  between=()=>{}
  assert.equal(pearl.image,image)
  assert.equal(pearl.onUpdate,null)
  assert.equal(closed,2)
}
for(const miss of [()=>({ok:false}),()=>{throw TypeError('not cached')}]){
  answer=miss
  const pearl=sheet(),image=pearl.image
  await warmFoeSheets({pearl})
  assert.equal(pearl.image,image)
  assert.equal(pearl.onUpdate,null)
}
requests=0
agent('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1')
await warmFoeSheets({pearl:sheet()})
assert.equal(requests,0)
Object.defineProperty(globalThis,'navigator',real.navigator)
globalThis.fetch=real.fetch
globalThis.createImageBitmap=real.bitmap
console.log('Enemy sheets decode ahead, release their pixels and fall back safely.')
