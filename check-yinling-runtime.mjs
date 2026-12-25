import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {gunzipSync,gzipSync} from 'node:zlib'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {playableYinling,readYinling} from './dist/yinling-model.js'
import {regalia} from './dist/magic.js'
import {reflectionBounds} from './dist/yinling.js'
import {mirrorParty} from './dist/mirror-actors.js'

// Node verifies real geometry, skin, animation, JPEG data and actor state. GPU
// image decode is deliberately left to the browser, not faked as a render test.
globalThis.self??=globalThis
let textures=0
globalThis.createImageBitmap=async blob=>{
  const bytes=new Uint8Array(await blob.arrayBuffer());assert.deepEqual([...bytes.slice(0,2)],[255,216]);textures++
  return {width:2,height:2,close(){}}
}
const verified=async(file,sha)=>{
  const bytes=await readFile(new URL('./dist/art/yinling/'+file,import.meta.url))
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha)
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')
}
const field=await verified('Yinling-Field.glb','41842b52ad305425ec16e7925bee5a9faa64cc1e')
const near=await verified('Yinling.glb','9cd179774c18b68681238b0361e9527236f75793')
assert(textures>=16)
let request=0,resolveNear
const hero=playableYinling(field,()=>{request++;return new Promise(r=>{resolveNear=r})})
const scene=new T.Scene();scene.add(hero.root)
const slot=hero.root.getObjectByName('Yinling playable model'),active=()=>slot.children[0]
const find=n=>{let out;active().traverse(o=>{if(o.userData.name===n)out=o});return out}
const parts=()=>{const meshes=[];active().traverse(o=>{if(o.isSkinnedMesh&&o.visible&&o.layers.isEnabled(0))meshes.push(o)});return meshes}
const tris=()=>parts().reduce((n,o)=>n+o.geometry.index.count/3,0)
assert.equal(hero.modelLOD,'field');assert.equal(tris(),36210)
let oldHead=hero.head
const step=(t,s,g=null)=>hero.pose(t,1/60,s,.2,.4,.1,g,s)
const sample=()=>{hero.root.updateMatrixWorld(true);const p=new T.Vector3();return ['head','right hand','left foot'].flatMap(b=>find(b).getWorldPosition(p).toArray())}
step(0,0);const idle=sample()
for(let i=1;i<75;i++)step(i/60,1.69);const walk=sample()
for(let i=75;i<150;i++)step(i/60,4.15);const run=sample()
assert(idle.every(Number.isFinite)&&walk.every(Number.isFinite)&&run.every(Number.isFinite));assert.notDeepEqual(idle,walk);assert.notDeepEqual(walk,run)
for(let i=0;i<10;i++)step(3+i/60,1,x=>.2*x)
hero.pray(.6);hero.climb(.22,.4);hero.leap(.3,.1)
assert(sample().every(Number.isFinite))
hero.detail(true);hero.detail(false);await Promise.resolve();resolveNear(near)
await new Promise(r=>setTimeout(r,0))
assert.equal(hero.modelLOD,'field');hero.detail(true);assert.equal(request,1);assert.equal(tris(),75652);assert.notEqual(hero.head,oldHead)
const before=hero.modelRevision;hero.detail(false);assert.equal(hero.modelRevision,before+1);assert.equal(tris(),36210);assert.equal(slot.children.length,1)
const blades=regalia(hero.grip,hero.offhand,scene),ghosts=mirrorParty(scene,hero,blades)
const readPos=bone=>bone.getWorldPosition(new T.Vector3())
for(const family of ['katana','daggers','greatsword','hammer','spear','bow','whip','special']){
  for(const pov of [false,true]){
    hero.firstPerson(pov);blades.equip(family,0xaa88ff);hero.combat(4,{family,eyeView:pov,swing:.32,draw:.18})
    for(const [target,attachment] of [['right hand',hero.grip],['left hand',hero.offhand]]){
      assert(readPos(find(target)).distanceTo(readPos(attachment))<.001,family+' '+target)
    }
    const seen=parts()
    if(pov){
      assert(seen.length>0&&seen.every(o=>o.name.startsWith('View arms ')))
      assert(seen.every(o=>!o.layers.isEnabled(2)))
      assert(find('Portrait').layers.isEnabled(2)&&!find('Portrait').layers.isEnabled(0))
    }else assert.equal(tris(),36210)
  }
}
hero.firstPerson(false);ghosts.set(['clone-1']);assert(scene.getObjectByName('clone-1'));ghosts.clear()
hero.firstPerson(true);const clip=reflectionBounds(hero.root);clip(new T.PerspectiveCamera());clip(null);assert(find('Portrait').layers.isEnabled(2));assert(parts().every(o=>!o.layers.isEnabled(2)));hero.firstPerson(false)
assert.equal(hero.modelLOD,'field');assert(!find('Hilt').visible&&!find('Steel').visible)
const gates=[]
async function verify(label,fn){
  try{await fn();console.log('PASS: '+label)}
  catch(e){gates.push(label+': '+e.message);console.error('FAIL: '+label+': '+e.message)}
}
await verify('the playable loader keeps the original scene and clips, not the parser',async()=>{
  const load=GLTFLoader.prototype.loadAsync
  try{
    for(const [detail,file,source] of [['field','Yinling-Field.glb',field],['near','Yinling.glb',near]]){
      GLTFLoader.prototype.loadAsync=async url=>{
        assert.equal(url,new URL('./dist/art/yinling/'+file,import.meta.url).href)
        return source
      }
      const active=await readYinling(detail)
      assert.equal(active.scene,source.scene);assert.equal(active.animations,source.animations)
      assert(!('parser' in active),'the loader retains the GLB source')
    }
  }finally{GLTFLoader.prototype.loadAsync=load}
})
await verify('packed first-visit models are lossless, and Yinling falls back to her plain file',async()=>{
  const {packedLite,modelFile,shippedFiles}=await import('./dist/character-assets.js')
  const at=file=>new URL('./dist/art/'+file,import.meta.url),same=async(file,parts)=>
    assert((await readFile(at(file))).equals(gunzipSync(Buffer.concat(await Promise.all(parts.map(p=>readFile(at(p))))))),file)
  await same('yinling/Yinling-Field.glb',['yinling/Yinling-Field.glb.gz.1'])
  for(const id of packedLite){
    const parts=shippedFiles(id,'lite');assert.equal(parts.length,2)
    await same('cast/'+modelFile(id,'lite'),parts.map(p=>'cast/'+p))
  }
  const {fetch}=globalThis,load=GLTFLoader.prototype.loadAsync,asked=[]
  try{
    GLTFLoader.prototype.loadAsync=async url=>{asked.push(url.split('/').at(-1));return field}
    let reply=async url=>new Response(await readFile(url))
    globalThis.fetch=async(url,opt)=>{
      if(String(url.href??url.url??url).startsWith('blob:'))return fetch(url,opt)
      asked.push(url.href.split('/').at(-1));return reply(url)
    }
    const {scene,animations}=await readYinling()
    assert.deepEqual(asked,['Yinling-Field.glb.gz.1'],'one download only')
    assert.deepEqual(animations.map(a=>[a.name,a.tracks.length]),field.animations.map(a=>[a.name,a.tracks.length]));assert(scene.children.length)
    const damaged=await readFile(at('yinling/Yinling-Field.glb.gz.1'));damaged[damaged.length-6]^=255
    for(const [label,bad] of [['404',async()=>new Response('',{status:404})],['offline',async()=>{throw Error('offline')}],
      ['damaged gzip',async()=>new Response(damaged)],['a gzip that holds no model',async()=>new Response(gzipSync('not a model'))]]){
      reply=bad;asked.length=0
      assert.equal((await readYinling()).scene,field.scene,label);assert.deepEqual(asked,['Yinling-Field.glb.gz.1','Yinling-Field.glb'],label)
    }
  }finally{globalThis.fetch=fetch;GLTFLoader.prototype.loadAsync=load}
})
await verify('portrait button starts the near request even without a draw frame',async()=>{
  // Exercise the real UI callback in isolation, including the actual click binding.
  const source=await readFile(new URL('./dist/game.js',import.meta.url),'utf8')
  const start=source.indexOf('  function closeup('),end=source.indexOf('  let trail,showRoute',start)
  assert(start>=0&&end>start&&source.includes("$('portrait').onclick=()=>closeup()"))
  const invoke=new Function('view','ride','tour','duel','hero','leaveLookout','wake','title',
    'let portrait=false,heading=0,pitch=0,shoulder=0,entrance=null,yaw=0,portraitDistance=0,PI=Math.PI;'+source.slice(start,end)+';return closeup')
  const mock=(view='walk',ride=null,tour=null,active=false)=>{
    const calls=[],click=invoke(view,ride,tour,{active},{detail:on=>calls.push(on)},()=>{},()=>{},()=>{})
    return {click,calls}
  }
  const a=mock();a.click();a.click();a.click();assert.deepEqual(a.calls,[true,true,false])
  for(const box of [mock('title'),mock('free'),mock('walk',{}),mock('walk',null,{actor:{}}),mock('walk',null,null,true)]){
    box.click();assert.deepEqual(box.calls,[])
  }
})
await verify('failed near download retries once on the next visit, never on every frame',async()=>{
  const fresh=await verified('Yinling-Field.glb','41842b52ad305425ec16e7925bee5a9faa64cc1e')
  let n=0,resume
  const options=playableYinling(fresh,()=>{n++;if(n===1)return Promise.reject(new Error('expected QA failure'))
    return new Promise(r=>{resume=r})})
  const turn=()=>new Promise(r=>setTimeout(r,0))
  options.detail(true);await turn()
  for(let i=0;i<60;i++)options.detail(true)
  await turn();assert.equal(n,1);assert.equal(options.modelLOD,'field')
  // The draw loop can hide and redisplay the body near a wall: not a new visit.
  options.detail(false,false);options.detail(true,false);await turn();assert.equal(n,1)
  options.detail(false);options.detail(true);await turn();assert.equal(n,2)
  options.detail(false);resume(await verified('Yinling.glb','9cd179774c18b68681238b0361e9527236f75793'))
  await turn();assert.equal(options.modelLOD,'field');options.detail(true)
  assert.equal(n,2);assert.equal(options.modelLOD,'near')
})
await verify('close-up sheets leave the GPU after three seconds away or in battle, and only then',async()=>{
  const options=playableYinling(await verified('Yinling-Field.glb','41842b52ad305425ec16e7925bee5a9faa64cc1e'),()=>
    verified('Yinling.glb','9cd179774c18b68681238b0361e9527236f75793'))
  options.detail(true)
  // The loader keeps the field model on failure; don't poll until the CI job expires.
  const deadline=performance.now()+10_000
  while(options.modelLOD!=='near'){
    assert(performance.now()<deadline,'Yinling near LOD did not activate within 10 s; still '+options.modelLOD)
    await new Promise(r=>setTimeout(r,10))
  }
  const freed=new Map(),count=new Set()
  const watch=(model,name)=>model.traverse(o=>{for(const mat of [].concat(o.material||[]))for(const map of Object.values(mat))
    if(map?.isTexture&&!count.has(map)){count.add(map);freed.set(name,0);map.addEventListener('dispose',()=>freed.set(name,freed.get(name)+1))}})
  const slot=options.root.getObjectByName('Yinling playable model')
  watch(slot.children[0],'near');const sheets=count.size;assert(sheets>=8)
  const walk=seconds=>{for(let i=0;i<seconds*60;i++)options.pose(i/60,1/60,0)}
  walk(5);assert.equal(freed.get('near'),0)
  options.detail(false);watch(slot.children[0],'field')
  walk(2);options.detail(true,false);options.detail(false,false);walk(2);assert.equal(freed.get('near'),0,'a wall edge must not drop them')
  walk(2);assert.equal(freed.get('near'),sheets);walk(5);assert.equal(freed.get('near'),sheets,'one release per close-up')
  options.detail(true);assert.equal(options.modelLOD,'near');options.combat(1,{family:'katana'})
  assert.equal(freed.get('near'),2*sheets);assert.equal(freed.get('field'),0)
})
await verify('real mirror-party clones only show the full body in both views',()=>{
  for(const pov of [true,false]){
    hero.firstPerson(pov);const id='runtime-ghost';ghosts.set([id]);ghosts.draw(8,0,{},0,false,pov,{})
    const model=scene.getObjectByName(id).getObjectByName('Yinling playable model')
    let triangles=0,overlays=0
    model.traverseVisible(o=>{if(o.isSkinnedMesh&&o.layers.isEnabled(0)){triangles+=o.geometry.index.count/3;if(o.userData.firstPersonOnly)overlays++}})
    ghosts.clear();assert.deepEqual({triangles,overlays},{triangles:36210,overlays:0})
  }
  hero.firstPerson(false)
})
if(gates.length)throw Error(gates.join('; '))
console.log('PASS: exact two Blender exports, 16 embedded JPEG decodes requested, 36,210/75,652 body triangles, gait and terrain actions, stale LOD request, combat wrists for 8 weapon families and 2 views, mirror, intact reflected body.')
