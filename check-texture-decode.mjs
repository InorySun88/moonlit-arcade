// CPU-only. First-frame sheets reach WebGL as decoded bitmaps, then give the
// memory back; every unsupported or uncached case keeps the ordinary <img>.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {loadTextures} from './dist/geometry.js'

T.TextureLoader.prototype.loadAsync=async src=>{
  const map=new T.Texture({src,width:4,height:4})
  map.needsUpdate=true
  return map
}
const agent=userAgent=>Object.defineProperty(globalThis,'navigator',{value:{userAgent},configurable:true})
const chrome='Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
const safari=v=>'Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/'+v+'.4 Mobile/15E148 Safari/604.1'
const firefox=v=>'Mozilla/5.0 (X11; Linux x86_64; rv:'+v+'.0) Gecko/20100101 Firefox/'+v+'.0'
let requests=[],closed=0,cached=()=>({ok:true,blob:async()=>'file'})
globalThis.fetch=async(src,options)=>{requests.push([src,options]);return cached()}
globalThis.createImageBitmap=async(file,options)=>{
  assert.deepEqual(options,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  return {width:4,height:4,close(){closed++}}
}

for(const name of [chrome,safari(17),firefox(98)]){
  agent(name);requests=[];closed=0
  const {wall,hide}=await loadTextures(['wall','hide'])
  // The enemy wing sheet borrows hide.image, so that one must stay an <img>.
  assert.equal(hide.image.src,'./textures/hide.webp')
  // Only the browser's own copy may be read: no second download.
  assert.deepEqual(requests,[['./textures/wall.webp',{mode:'same-origin',cache:'only-if-cached'}]])
  assert.equal(typeof wall.image.close,'function')
  assert.equal(closed,0,'pixels stay until the upload')
  const version=wall.version
  wall.onUpdate(wall)
  assert.equal(closed,1)
  assert.equal(wall.image.src,'./textures/wall.webp','later uploads use the <img>')
  assert.equal(wall.onUpdate,null)
  assert.equal(wall.version,version,'handing the <img> back does not upload again')
}
for(const name of [safari(16),firefox(97)]){
  agent(name);requests=[]
  assert.equal((await loadTextures(['wall'])).wall.image.src,'./textures/wall.webp')
  assert.equal(requests.length,0)
}
agent(chrome)
for(const miss of [()=>({ok:false}),()=>{throw TypeError('not cached')}]){
  cached=miss
  const {wall}=await loadTextures(['wall'])
  assert.equal(wall.image.src,'./textures/wall.webp')
  assert(!wall.onUpdate)
}
console.log('First-frame sheets decode ahead, release their pixels and fall back safely.')
