// CPU-only. Enemy sheets reach WebGL as decoded bitmaps, then give the memory
// back; every unsupported, uncached or late case keeps the ordinary <img>.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {trackFoeSheets} from './dist/foe-sheets.js'
import {createFoe} from './dist/foes.js'

const real={navigator:Object.getOwnPropertyDescriptor(globalThis,'navigator'),fetch:globalThis.fetch,bitmap:globalThis.createImageBitmap}
const agent=userAgent=>Object.defineProperty(globalThis,'navigator',{value:{userAgent},configurable:true})
agent('Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36')
const order=['sigil','pearl','jacquard','faces','anime','muses','brocade']
let bitmaps,requests,decoding,answer
globalThis.fetch=async(src,options)=>{
  requests.push(src)
  assert.deepEqual(options,{mode:'same-origin',cache:'only-if-cached'},'never a second download')
  return answer()
}
globalThis.createImageBitmap=async(file,options)=>{
  assert.deepEqual(options,{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
  await decoding(requests.at(-1))
  const bitmap={closed:0,close(){this.closed++}}
  bitmaps.push(bitmap)
  return bitmap
}
// WebGLRenderer's own rule: upload when the version differs, only then report it.
function gpu(){
  let seen=new Map()
  const uploads=new Map()
  return {
    uploads,
    lose(){seen=new Map()},
    bind(map){
      if(!map.version||seen.get(map)===map.version)return
      assert(map.image&&!map.image.closed,'a live image to upload')
      uploads.set(map,(uploads.get(map)||0)+1)
      if(!seen.has(map))map.addEventListener('dispose',function gone(){map.removeEventListener('dispose',gone);seen.delete(map)})
      map.onUpdate?.(map)
      seen.set(map,map.version)
    }
  }
}
function stage(){
  bitmaps=[];requests=[];decoding=()=>{};answer=()=>({ok:true,blob:async()=>'file'})
  const tex=Object.fromEntries(order.map(name=>{
    const map=new T.Texture({src:'./textures/'+name+'.webp'})
    map.needsUpdate=true
    return [name,map]
  }))
  const images=new Map(Object.values(tex).map(map=>[map,map.image]))
  return {tex,images,gl:gpu(),warm:trackFoeSheets(tex)}
}
// Everything is on the GPU: no pixels, callbacks or listeners may stay behind.
function clean({tex,images,gl},uploads=1){
  for(const map of Object.values(tex))gl.bind(map)
  for(const map of Object.values(tex)){
    assert.equal(map.image,images.get(map),'later uploads use the <img>')
    assert.equal(map.onUpdate,null)
    assert.equal(map.version,1)
    assert.equal(gl.uploads.get(map),uploads,'uploaded exactly as often as needed')
  }
  for(const bitmap of bitmaps)assert.equal(bitmap.closed,1,'every bitmap is closed once')
}
{
  const s=stage()
  await s.warm()
  assert.deepEqual(requests,order.map(name=>'./textures/'+name+'.webp'))
  assert(bitmaps.every(b=>!b.closed),'pixels stay until the upload')
  await Promise.all([s.warm(),s.warm()])
  assert.equal(bitmaps.length,7,'warming twice decodes once')
  clean(s)
  await s.warm()
  assert.equal(bitmaps.length,7)
}
{
  // The opening uploads each sheet as soon as it is decoded, so the pixels never pile up.
  const s=stage(),next=()=>trackFoeSheets(s.tex).next()
  assert.equal(trackFoeSheets(s.tex),s.warm,'the walk and the opening share one tracker')
  assert(!next(),'nothing to upload before the decoding')
  const taken=[]
  decoding=()=>{const map=next();if(map){s.gl.bind(map);taken.push(map)}assert(bitmaps.every(b=>b.closed))}
  await s.warm()
  s.gl.bind(next());assert(!next());assert.equal(taken.length,6)
  // The first enemy must find its cloth tiled already, or it uploads both again.
  createFoe('court_ember',{...s.tex,hide:new T.Texture()})
  clean(s)
}
{
  // Uploaded by the title or an earlier district, before the walk begins.
  const s=stage()
  s.gl.bind(s.tex.sigil);s.gl.bind(s.tex.pearl)
  await s.warm()
  assert.equal(bitmaps.length,5,'nothing to decode for a sheet on the GPU')
  clean(s)
}
{
  // An enemy uploads later sheets while the first one is still decoding.
  const s=stage()
  decoding=src=>{if(src.includes('sigil'))for(const name of ['pearl','faces','anime'])s.gl.bind(s.tex[name])}
  await s.warm()
  assert.equal(bitmaps.length,4)
  for(const name of ['pearl','faces','anime'])assert.equal(s.tex[name].image,s.images.get(s.tex[name]))
  clean(s)
}
{
  // ...or the very sheet being decoded.
  const s=stage()
  decoding=src=>s.gl.bind(s.tex[src.match(/(\w+)\.webp/)[1]])
  await s.warm()
  assert(bitmaps.every(b=>b.closed===1))
  clean(s)
}
{
  // The game makes empty textures first; their pictures follow behind the title.
  const s=stage()
  const maps=Object.fromEntries(order.map(name=>[name,new T.Texture()])),warm=trackFoeSheets(maps)
  for(const map of Object.values(maps))s.gl.bind(map)
  assert.equal(s.gl.uploads.size,0)
  s.images=new Map(order.map(name=>[maps[name],maps[name].image={src:'./textures/'+name+'.webp'}]))
  for(const map of Object.values(maps))map.needsUpdate=true
  s.gl.bind(maps.sigil)
  decoding=src=>{if(src.includes('pearl'))s.gl.bind(maps.brocade)}
  await warm()
  assert.equal(bitmaps.length,5)
  clean({...s,tex:maps})
}
for(const miss of [()=>({ok:false}),()=>{throw TypeError('not cached')},()=>({ok:true,blob:async()=>{throw Error('broken')}})]){
  const s=stage()
  answer=miss
  await s.warm()
  assert.equal(bitmaps.length,0)
  clean(s)
}
{
  // Disposed before, during and after its own decode; a later use still works.
  const s=stage(),{sigil,pearl,jacquard}=s.tex
  sigil.dispose()
  decoding=src=>{if(src.includes('pearl'))pearl.dispose()}
  await s.warm()
  jacquard.dispose()
  assert.equal(bitmaps.length,6)
  assert.equal(bitmaps.filter(b=>b.closed).length,2)
  clean(s)
}
{
  // A new picture arrives during the decode, or on top of a finished bitmap.
  const s=stage(),{pearl,faces}=s.tex,next=[{src:'a'},{src:'b'}]
  decoding=src=>{if(src.includes('pearl'))pearl.image=next[0]}
  await s.warm()
  faces.image=next[1]
  s.images.set(pearl,next[0]).set(faces,next[1])
  clean(s)
}
{
  // A context lost before or after the upload draws from a live image again.
  const s=stage()
  await s.warm()
  s.gl.lose()
  clean(s)
  s.gl.lose()
  clean(s,2)
}
{
  // Somebody else's upload callback is still theirs.
  let calls=0
  const map=new T.Texture({src:'./textures/pearl.webp'}),own=()=>calls++
  map.needsUpdate=true;map.onUpdate=own
  bitmaps=[];decoding=()=>{};answer=()=>({ok:true,blob:async()=>'file'})
  await trackFoeSheets({pearl:map})()
  gpu().bind(map)
  assert.equal(calls,1);assert.equal(map.onUpdate,own);assert.equal(bitmaps[0].closed,1)
}
agent('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.4 Mobile/15E148 Safari/604.1')
{
  const s=stage()
  await s.warm()
  assert.equal(requests.length,0)
  clean(s)
}
Object.defineProperty(globalThis,'navigator',real.navigator)
globalThis.fetch=real.fetch
globalThis.createImageBitmap=real.bitmap
console.log('Enemy sheets decode ahead, release their pixels once and fall back safely.')
