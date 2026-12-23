// CPU side: actual exported meshes, animations and preset events, plus deterministic request races.
// Image payloads are checked here; real decoding/WebGL is covered by check-character-tier-browser.mjs.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import * as T from './dist/vendor/three.js'
import {characterAssets,shippedFiles} from './dist/character-assets.js'
import {characterModel,bindModelQuality,setModelQuality,readCharacterModel} from './dist/character-model.js'
import {createFoe} from './dist/foes.js'
import {practiceRoster,latestChoice} from './dist/practice-roster.js'
globalThis.self??=globalThis
let images=0
globalThis.createImageBitmap=async b=>{const v=new Uint8Array(await b.slice(0,12).arrayBuffer());assert(v[0]===0xff&&v[1]===0xd8||v[0]===0x89&&v[1]===0x50||v[0]===0x52&&v[1]===0x49);images++;return {width:1,height:1,close(){}}}
const native=fetch
let gets=[]
globalThis.fetch=async(input,opt)=>{
  const u=new URL(typeof input==='string'?input:input.href??input.url,import.meta.url)
  if(u.protocol==='blob:')return native(input,opt)
  assert(u.pathname.includes('/dist/art/cast/'));gets.push(u.pathname.split('/').at(-1));return new Response(await readFile(u))
}
const select=new EventTarget();select.value='1';bindModelQuality(select)
const set=v=>{select.value=v;select.dispatchEvent(new Event('input'))}
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const until=async f=>{const end=Date.now()+30000;while(!f()){if(Date.now()>end)throw Error('timed out');await wait(20)}}
const sizes={}
for(const id of Object.keys(characterAssets)){
  const group=new T.Group(),skin=characterModel(id,group),size=[]
  for(const [v,tier] of [['1','lite'],['0','lite'],['2','full']]){
    set(v);assert(await skin.start());assert.equal(skin.tier,tier);assert.equal(group.children.length,1)
    let n=0,bone;skin.scene.traverse(o=>{if(o.isSkinnedMesh)n+=o.geometry.index?.count??o.geometry.attributes.position.count;if(o.isBone&&!bone)bone=o})
    assert(n>0&&bone);const clip=id==='fujino'?'Lion Oath':'Idle';assert(skin.has(clip));assert(skin.has('Walk'))
    skin.sample('Walk',.2);assert(bone.matrix.elements.every(Number.isFinite))
    if(v!=='0')size.push(n)
  }
  skin.stop();assert.equal(group.children.length,0);assert(size[1]>size[0],id);sizes[id]=size
  assert.equal(gets.filter(k=>k===shippedFiles(id,'lite')[0]).length,1,'balanced→performance must not reload')
  globalThis.gc?.()
}
assert(images>=100)
function synthetic(label){const scene=new T.Group();scene.name=label;return {scene,animations:[new T.AnimationClip('Idle',1,[])]}}
const pending=[]
set('1')
const host=new T.Group(),skin=characterModel('sosuke',host,()=>{},()=>{},(_,level,signal)=>new Promise((ok,bad)=>pending.push({level,signal,ok,bad})))
const first=skin.start();set('2');const latest=skin.start()
pending[1].ok(synthetic('new'));await latest;pending[0].ok(synthetic('stale'));assert(await first,'newly selected guests follow a superseding quality switch')
assert.equal(skin.tier,'full');assert.equal(host.children.length,1)
set('0');assert.equal(host.children.length,0);const lower=skin.start();pending[2].ok(synthetic('low'));await lower
set('2');const offline=skin.start();pending[3].bad(Error('simulated offline'));assert.equal(await offline,false);assert.equal(skin.tier,'lite')
set('1');set('2');const late=skin.start();skin.stop();pending[4].ok(synthetic('late after dispose'));await late;assert.equal(host.children.length,0)
set('2')
let attempts=[]
const fresh=characterModel('yae',new T.Group(),()=>{},()=>{},async(_,tier)=>{attempts.push(tier);if(tier==='full')throw Error('offline full');return synthetic('fallback')})
assert(await fresh.start());assert.equal(fresh.tier,'lite');assert.deepEqual(attempts,['full','lite']);fresh.stop()
// A mounted character owns the decoded scene and clips, not their loader envelope.
{
  set('1')
  const scene=new T.Group(),host=new T.Group(),geometry=new T.BoxGeometry(),texture=new T.Texture()
  let disposed=0,closed=0
  texture.image={close(){closed++}}
  geometry.addEventListener('dispose',()=>disposed++)
  scene.add(new T.Mesh(geometry,new T.MeshBasicMaterial({map:texture})))
  const fallback=new T.AnimationClip('Only clip',1,[new T.NumberKeyframeTrack('.position[x]',[0,1],[0,2])])
  const result=Proxy.revocable({scene,animations:[fallback]}, {})
  const active=characterModel('lord_6',host,()=>{},()=>{},async()=>result.proxy)
  assert(await active.start())
  result.revoke()
  assert.equal(active.scene,scene)
  active.sample('unknown',0,.5)
  assert.equal(scene.position.x,1,'missing named/idle clips still sample the first original clip')
  active.stop()
  assert.equal(host.children.length,0);assert.equal(disposed,1);assert.equal(closed,1)
}
const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
set('1')
const boss=createFoe('court_tide',tex)
await until(()=>boss.root.getObjectByName('Cast court_tide lite'))
boss.pose(1,0,0,0,0,1);boss.pose(1.5,0,0,0,0,.5);boss.pose(2);boss.pose(2.4,1,0,0,0,0,0,'tide_strike',0,null,0,0,1,null,.35)
set('2');await until(()=>boss.root.getObjectByName('Cast court_tide full'));boss.release()
const hero={root:new T.Group(),rig:new T.Group()},roster=practiceRoster(()=>hero)
for (const id of ['sosuke','yayoi','yae']){
  const result=await roster.load(id);result.actor.show();assert(hero.root.getObjectByName('Cast '+id+' full'))
  result.actor.walk(.3,.016,1.5);result.actor.drawCast(.3,{eyeView:true});assert(hero.rig.visible)
  result.actor.drawCast(.4,{eyeView:false});assert(!hero.rig.visible);result.actor.hide()
  assert(hero.rig.visible&&!hero.root.children.length)
}
// An arena guest can finish parsing after the chooser is closed. Never promote
// that invisible preview to the next quality, or throw away the active/retried rig.
{
  const picker=practiceRoster(()=>hero),choice=latestChoice(picker.load,picker.discard)
  let resume,parsing=false,decoded=0,closed=0,commits=0,fails=0
  const gate=new Promise(ok=>{resume=ok}),decode=globalThis.createImageBitmap
  globalThis.createImageBitmap=async blob=>{
    const im=await decode(blob);decoded++
    if(!parsing){parsing=true;await gate}
    return {...im,close(){closed++;im.close()}}
  }
  const show=fighter=>{commits++;fighter.actor.show()},fail=()=>{fails++}
  set('1');const at=gets.length
  const abandoned=choice.select('sosuke',show,fail)
  await until(()=>parsing);choice.cancel();set('2');resume();await abandoned
  globalThis.createImageBitmap=decode
  assert.deepEqual(gets.slice(at),['Sosuke-Field.glb'],'cancelled guest requested new quality')
  assert(decoded>0);assert.equal(closed,decoded,'every late image closes exactly once')
  assert.equal(commits,0);assert.equal(fails,0);assert(!hero.root.children.length)
  const retry=gets.length
  await Promise.all([choice.select('sosuke',show,fail),choice.select('sosuke',show,fail)])
  assert.deepEqual(gets.slice(retry),['Sosuke.glb'],'same guest should share the in-flight retry')
  assert.equal(commits,1);assert.equal(fails,0);choice.cancel()
  const selected=await picker.load('sosuke');const live=hero.root.getObjectByName('Cast sosuke full')
  assert(live);assert(!hero.rig.visible);selected.actor.walk(.4,.016,1.6)
  // A dismissed menu can already be closed before its asynchronous close event.
  await choice.select('yayoi',()=>false,fail)
  assert.equal(hero.root.getObjectByName('Cast sosuke full'),live);assert(!hero.rig.visible)
  selected.actor.hide();const done=gets.length;set('1');assert.equal(gets.length,done)
}
console.log('PASS: 18 real lightweight/full pairs; 36 GLTF parses, '+images+' embedded texture reads, actual opponent + three new training guests, switching, stale responses, failures and disposal.')
