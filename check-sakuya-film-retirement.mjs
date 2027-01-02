// A tiny valid film plus independently controlled image decoders. Uses the production
// tour and film constructors so abort/replay races can be exercised without a GPU.
import assert from 'node:assert/strict'
import {gzipSync} from 'node:zlib'
import {setImmediate as turn} from 'node:timers/promises'
import * as T from './dist/vendor/three.js'
import {sakuyaTour} from './dist/sakuya.js'

const header=Buffer.from(JSON.stringify({
  images:['a','b','c'].map(u=>[u,T.ClampToEdgeWrapping,T.ClampToEdgeWrapping]),
  shapes:[[[0,0,0,1,0,0,0,1,0],[0,0,1,0,0,1],null,[0,1,2]]],
  batches:[{g:0,max:1,kind:0,main:0,mask:1,depth:true}],
  frames:Array.from({length:445},()=>[[0,0,0],[0,0,0,1],[]])
}))
const size=Buffer.alloc(4);size.writeUInt32LE(header.length)
const pack=gzipSync(Buffer.concat([size,header])),originalFetch=globalThis.fetch,loader=T.TextureLoader.prototype
const originalLoad=loader.loadAsync,decs=[]
function watch(x){
  let n=0;x.addEventListener('dispose',()=>n++)
  return ()=>n
}
function generation(){
  const jobs=[]
  decs.push(jobs)
  return jobs
}
const actor=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial())
const hips=new T.Group();hips.name='Hips';actor.add(hips,mesh)
const host=new T.Group();host.add(actor)
const slate=new T.Texture(),plinth=new T.BoxGeometry()
const borrowed=[mesh.geometry,mesh.material,slate,plinth].map(watch)
let beforePlinth,filmMeshes=new Map()
const sampled=[],kit={get plinth(){const f=beforePlinth;beforePlinth=null;f?.();return plinth}}
const renderer={
  getSize:v=>v.set(320,180),setViewport(){},
  render(scene){assert.equal(actor.parent,scene);for(const o of scene.children){
    if(!o.isMesh||filmMeshes.has(o))continue
    filmMeshes.set(o,[watch(o.geometry),watch(o.material)])
  }},
  renderLists:{get:()=>({init(){},finish(){}})}
}
const tour=sakuyaTour({scene:actor,sample:(name,at)=>sampled.push([name,at])},{root:host},renderer,{kit,slate},()=>{})
async function start(){
  const jobs=generation(),done=tour.perform()
  // fetch, DecompressionStream and dynamic import take actual event-loop turns.
  for(let end=Date.now()+5000;jobs.length!==3;){assert(Date.now()<end,'decoders never started');await turn()}
  return {jobs,done}
}
const check=(jobs,expected)=>assert.deepEqual(jobs.map(j=>j.count()),expected)
const checkMeshes=n=>{assert.equal(filmMeshes.size,4);for(const pair of filmMeshes.values())for(const count of pair)assert.equal(count(),n)}
const doneFilm=()=>{assert(!tour.busy);assert.equal(actor.parent,host);assert.deepEqual(borrowed.map(f=>f()),[0,0,0,0])}
try{
  globalThis.fetch=async url=>{assert.equal(url,'./art/sakuya.bin');return new Response(pack)}
  loader.loadAsync=function(){return new Promise((resolve,reject)=>{
    const texture=new T.Texture()
    decs.at(-1).push({ok:()=>resolve(texture),fail:reject,count:watch(texture)})
  })}
  // Exit before the first response and while independent decoders are running.
  const pre=tour.perform();tour.stop();await pre;doneFilm()
  const old=await start();old.jobs[0].ok();await turn()
  tour.stop();await turn();check(old.jobs,[1,0,0]);doneFilm()
  // Start another generation before the two old decoders finish.
  const next=await start();next.jobs.forEach(j=>j.ok());await next.done
  assert(tour.playing);old.jobs[1].ok();old.jobs[2].ok();await old.done;await turn()
  check(old.jobs,[1,1,1]);check(next.jobs,[0,0,0]);assert(tour.playing)
  assert(tour.film(444/30));assert(tour.film(1/30+.001));assert(!tour.film(0))
  assert.deepEqual(sampled,[['ThousandLeaves',0],['ThousandLeaves',444/30]])
  check(next.jobs,[1,1,1]);checkMeshes(1);doneFilm()
  tour.stop();checkMeshes(1);check(next.jobs,[1,1,1])
  // A failed decode can be followed by a successful late completion.
  const fail=await start();fail.jobs[0].ok();await turn();fail.jobs[1].fail(Error('image rejected'))
  await assert.rejects(fail.done,/image rejected/);check(fail.jobs,[1,0,0]);doneFilm()
  const replay=await start();replay.jobs.forEach(j=>j.ok());await replay.done
  fail.jobs[2].ok();await turn();check(fail.jobs,[1,0,1]);assert(tour.playing)
  filmMeshes=new Map();tour.film(0);checkMeshes(0)
  await tour.perform();doneFilm();check(replay.jobs,[1,1,1]);checkMeshes(1)
  tour.cancel();tour.stop();check(replay.jobs,[1,1,1]);checkMeshes(1)
  // Settle the factory, then cancel on a microtask before the tour can publish it.
  const stale=await start();beforePlinth=()=>queueMicrotask(()=>tour.cancel())
  stale.jobs.forEach(j=>j.ok());await stale.done;doneFilm();check(stale.jobs,[1,1,1])
  // Once the images are ready a scene assembly error must retire them, too.
  const broken=await start();beforePlinth=()=>{throw Error('bad geometry')}
  broken.jobs.forEach(j=>j.ok());await assert.rejects(broken.done,/bad geometry/)
  doneFilm();check(broken.jobs,[1,1,1])
  console.log('PASS: thousand leaves releases its images and scene on end, skip, abort, error and replay; old decoders never replace a newer shot or dispose borrowed assets')
}finally{globalThis.fetch=originalFetch;loader.loadAsync=originalLoad}
