import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {basename} from 'node:path'
import {gzipSync,gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import * as T from './dist/vendor/three.js'
import {readOath,particles} from './dist/fujino/particles.js'
import {lionOath} from './dist/fujino/film.js'

const dir=new URL('./dist/art/',import.meta.url),core='fujino-oath.bin',extra='fujino-oath-stone.bin'
const hash=(...parts)=>parts.reduce((h,x)=>h.update(x),createHash('sha256')).digest('hex')
function unpack(compressed){
  const raw=gunzipSync(compressed),off=4+raw.readUint32LE()
  return {data:JSON.parse(raw.toString('utf8',4,off)),bytes:raw.subarray(off)}
}
const coreFile=await readFile(new URL(core,dir)),stoneFile=await readFile(new URL(extra,dir))
const {data:guide,bytes}=unpack(coreFile),stone=unpack(stoneFile)
const [shape,image,boneCount]=guide.rock
assert.equal(guide.images[image][0],0)
assert(guide.frames.every(f=>f[10]===null))
assert(guide.batches.every(b=>b.g!==shape&&b.main!==image&&b.mask!==image))
assert(guide.walls.every(([g,t])=>g!==shape&&t!==image))
guide.images[image]=stone.data.image;guide.shapes[shape]=stone.data.shape
guide.frames.forEach((f,i)=>{f[10]=stone.data.bones[i]})
assert(guide.frames.every(f=>f[10].length===16*boneCount))
// Goldens from the reviewed, combined #606 asset. Do not ship a second copy to check it.
assert.equal(hash(JSON.stringify(guide)),'39bffe73bbdf1c4392353d623b36ce2bb72264cbd51956b2342e8f668dcf0dba')
assert.equal(hash(stone.bytes,bytes),'231e43dff036368f72df4bcd5cf01e349979ec8c3e375f0863869854b5c6a6cd')
assert(coreFile.length<8_000_000&&coreFile.length+stoneFile.length<=8_510_851)

const nativeFetch=globalThis.fetch,load=T.TextureLoader.prototype.loadAsync,requests=[]
let wrongTarget=false
globalThis.fetch=async (url,{signal}={})=>{
  const name=basename(url.pathname);assert(url.protocol==='file:');requests.push(name)
  signal?.throwIfAborted()
  if(name===core)return new Response(coreFile)
  assert.equal(name,extra)
  if(wrongTarget){
    const j=Buffer.from(JSON.stringify({...stone.data,bones:stone.data.bones.slice(1)})),n=Buffer.alloc(4);n.writeUInt32LE(j.length)
    return new Response(gzipSync(Buffer.concat([n,j,stone.bytes])))
  }
  return new Response(stoneFile)
}
T.TextureLoader.prototype.loadAsync=async function(url){
  const texture=new T.Texture()
  texture.userData.bytes=hash(Buffer.from(await (await nativeFetch(url)).arrayBuffer()))
  return texture
}
function uploads(data,every){
  const scene=new T.Scene(),pose=particles(scene,data),store=new Map()
  let whole=0,actual=0
  for(const [frameIndex,frame] of data.frames.entries()){
    pose(frame)
    if(frameIndex%every)continue // also leave dirty ranges pending across several poses
    let offset=frame.start
    for(let i=0;i<frame[2].length;i+=2){
      const [id,count]=[frame[2][i],frame[2][i+1]]
      const mesh=scene.children[id],buf=mesh.geometry.attributes.rowX.data
      assert(mesh.visible);assert.equal(mesh.geometry.instanceCount,count)
      const items=count*buf.stride,all=buf.array.byteLength
      whole+=all
      let gpu=store.get(buf)
      if(!gpu){gpu=buf.array.slice();store.set(buf,gpu);actual+=all} // Three retains ranges after first allocation
      else if(buf.updateRanges.length){
        assert.deepEqual(buf.updateRanges,[{start:0,count:items}])
        gpu.set(buf.array.subarray(0,items));actual+=items*2;buf.clearUpdateRanges()
      }else{gpu.set(buf.array);actual+=all}
      assert(Buffer.from(gpu.buffer,0,items*2).equals(
        Buffer.from(data.rows.buffer,data.rows.byteOffset+offset*2,items*2)))
      offset+=items
    }
  }
  scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
  assert(actual<whole)
  return [whole,actual]
}
// Exercise sibling failure both before headers and during gzip streaming.
async function groupFailure(failed,streaming){
  const goodFetch=globalThis.fetch,outer=new AbortController(),calls=[]
  const late=streaming?Promise.withResolvers():null
  let active=0
  globalThis.fetch=async(url,{signal})=>{
    const name=basename(url.pathname);calls.push([name,signal]);signal.throwIfAborted()
    if(name===failed){
      if(late)await late.promise
      else await Promise.resolve()
      return new Response('unavailable',{status:503})
    }
    active++
    if(!streaming)return new Promise((resolve,reject)=>{
      signal.addEventListener('abort',()=>{active--;reject(signal.reason)},{once:true})
    })
    return new Response(new ReadableStream({
      start(controller){
        signal.addEventListener('abort',()=>{active--;controller.error(signal.reason)},{once:true})
        // Headers arrived and only the beginning of gzip body is available.
        controller.enqueue((name===core?coreFile:stoneFile).subarray(0,256))
        late.resolve()
      }
    }))
  }
  try{
    await assert.rejects(readOath(outer.signal,true),/狮誓破阵 503/)
    assert.equal(calls.length,2)
    assert(calls.every(([,signal])=>signal.aborted))
    assert.equal(active,0);assert.equal(outer.signal.aborted,false)
    // Retry with the original outer controller, as a caller may do.
    globalThis.fetch=goodFetch
    const retry=await readOath(outer.signal,true)
    retry.maps.forEach(t=>t.dispose());retry.shapes.forEach(g=>g.dispose())
    assert.deepEqual(requests.splice(0),[core,extra])
  }finally{globalThis.fetch=goodFetch}
}
async function groupCancel(useStone){
  const goodFetch=globalThis.fetch,outer=new AbortController(),calls=[]
  globalThis.fetch=(url,{signal})=>new Promise((resolve,reject)=>{
    calls.push([basename(url.pathname),signal]);signal.throwIfAborted()
    signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
  })
  try{
    const pending=readOath(outer.signal,useStone),reason=new DOMException('exit','AbortError')
    outer.abort(reason)
    await assert.rejects(pending,error=>error===reason)
    assert.deepEqual(calls.map(([name])=>name),useStone?[core,extra]:[core])
    assert(calls.every(([,signal])=>signal.aborted))
  }finally{globalThis.fetch=goodFetch}
}
const sig=new AbortController().signal
try{
  await assert.rejects(readOath(AbortSignal.abort(),false),{name:'AbortError'});assert.deepEqual(requests,[])
  const live=await readOath(sig,false);assert.deepEqual(requests,[core]);requests.length=0
  assert(live.maps[image].isDataTexture&&live.frames.every(f=>f[10]===null))
  assert.deepEqual(uploads(live,1),[27921560,16953600]);uploads(live,3);uploads(live,17)
  const demo=await readOath(sig);assert.deepEqual(requests,[core,extra]);requests.length=0
  assert.equal(demo.maps[image].userData.bytes,hash(stone.bytes))
  assert.deepEqual(demo.frames[0][10],stone.data.bones[0])
  assert(live.maps.every((t,i)=>i===image||t.userData.bytes===demo.maps[i].userData.bytes))
  assert(Buffer.from(live.rows.buffer).equals(Buffer.from(demo.rows.buffer)))
  for(const d of [live,demo]){d.maps.forEach(t=>t.dispose());d.shapes.forEach(g=>g.dispose())}
  // #612 keeps the raw 846-frame packet but trims duplicated contacts and
  // extends the closing choreography. Exercise film's actual loader and schedule.
  for(const opponent of [{},undefined]){
    const shot=await lionOath({},sig,opponent)
    assert.deepEqual(requests.splice(0),opponent?[core]:[core,extra])
    assert.deepEqual(shot.impacts.map(t=>Math.round(t*60)),[139,195,241,285,366,531,548,572])
    assert.deepEqual(shot.closing.map(t=>Math.round(t*60)),[582,593,604,615,626,643,648,655,662,692,699,805,812,818,825,832,855])
    shot.dispose()
  }
  for(const failed of [core,extra])for(const streaming of [false,true])await groupFailure(failed,streaming)
  await groupCancel(true);await groupCancel(false)
  console.log('PASS sibling request cancellation in both failure directions, stalled headers/body, retry and caller exit')
  wrongTarget=true
  await assert.rejects(readOath(sig,true),/石靶数据不完整/)
  console.log('PASS tutorial never requests the stone sidecar; original 846 frames, texture/particle bytes and active uploads verified')
}finally{globalThis.fetch=nativeFetch;T.TextureLoader.prototype.loadAsync=load}
