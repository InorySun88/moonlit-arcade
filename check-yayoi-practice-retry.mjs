// Practice retries retain a ready runtime body, not the round or the previous pose.
// Production GLTFs, loaders, mixer, roster and dress(); only native image decoding is stubbed.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {setTimeout as delay} from 'node:timers/promises'
import {Vector3} from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {setModelQuality} from './dist/character-model.js'
import {createYinling} from './dist/yinling.js'
import {practiceRoster,latestChoice} from './dist/practice-roster.js'
globalThis.self??=globalThis
const native=fetch,parse=GLTFLoader.prototype.parseAsync,original=new WeakMap()
let reads=0,parses=0,images=0,closed=0
const counts=()=>[reads,parses,images,closed]
async function model(url,opt){
  url=new URL(url.href??url.url??url)
  if(url.protocol==='blob:')return native(url,opt)
  assert(/^Yayoi(?:-Field)?\.glb$/.test(url.pathname.split('/').at(-1)))
  reads++;return new Response(await readFile(url))
}
globalThis.fetch=model
globalThis.createImageBitmap=async()=>{
  images++;let freed=false
  return {width:1,height:1,close(){assert(!freed);freed=true;closed++}}
}
GLTFLoader.prototype.parseAsync=async function(...args){
  const gltf=await parse.apply(this,args);parses++
  original.set(gltf.scene,gltf.animations.map(clip=>[clip,clip.tracks]))
  return gltf
}
function pose(scene){
  const values=[]
  scene.traverse(o=>values.push(...o.position,...o.quaternion,...o.scale,...o.morphTargetInfluences||[]))
  return values
}
const ready=async test=>{
  const end=Date.now()+15000
  while(!test()){assert(Date.now()<end,'model timed out');await delay(2)}
}
const locate=(hero,tier)=>hero.root.getObjectByName('Cast yayoi '+tier)
const step=(hero,actor,frame)=>{
  const t=frame/60,speed=2.2
  hero.root.position.z+=speed/60;hero.pose(t,1/60,speed,.3,0,0,()=>0,speed);actor.walk(t,1/60,speed)
}
const cast=(actor,time,age,eyeView=false)=>actor.drawCast(time,{eyeView,castAction:{id:'weapon_special',age,span:1,hits:[{at:.5}]}})
const guest=async()=>{const hero=createYinling(null),roster=practiceRoster(()=>hero),fighter=await roster.load('yayoi');return {hero,roster,fighter,actor:fighter.actor}}
for(const [value,tier] of [['1','lite'],['2','full']]){
  setModelQuality(value)
  const {hero,roster,fighter,actor}=await guest()
  assert.equal(actor.retryPracticeVisual(),false,'an unclaimed preview stays owned by the picker')
  actor.show()
  const body=locate(hero,tier),initial=pose(body),before=counts()
  const {hero:other,actor:clean}=await guest();clean.show()
  assert.deepEqual(pose(locate(other,tier)),initial)
  const loaded=counts()
  // The hidden body supplies the authored dial and pointer path at the same
  // time as the visible cast. Both must keep the original right-hand grip.
  const reference=locate(other,tier)
  for(const [id,age] of [['arts_clock_7',25/60],['arts_clock_7',32/60],['arts_prism_5',0],['arts_prism_5',16/60],['arts_prism_5',27/60]]){
    const castAction={id,age,span:1,hits:[{at:.5}]},t=id==='arts_clock_7'?age:1+age
    actor.drawCast(t,{castAction});clean.drawCast(t,{castAction,eyeView:true})
    const once=pose(body)
    actor.drawCast(t,{castAction})
    assert.deepEqual(pose(body),once,'repeating a frame must not wind up the wrists')
    const get=name=>body.getObjectByName(name)
    for(const side of ['L','R']){
      const hand=get(side+'_hand'),palm=new Vector3(0,-1,0).applyQuaternion(hand.quaternion)
      assert(hand.position.angleTo(palm)<1.45,tier+' '+id+' folds the '+side+' wrist at '+age)
    }
    const staff=get('ReverseSand')
    assert.equal(staff.parent,get('R_hand'))
    assert(staff.position.distanceTo(reference.getObjectByName('ReverseSand').position)<1e-6)
    assert(get('R_Digits_Blush').morphTargetInfluences[0]>.99)
    for(const name of ['ReverseSand','StarCore','IndexStar']){
      const marker=new Vector3(name==='IndexStar' ? .103 : 0,0,0)
      const point=get(name).localToWorld(marker.clone())
      assert(point.distanceTo(reference.getObjectByName(name).localToWorld(marker))<.00025,id+' shifts '+name)
    }
  }
  // The two prism accents must lead from the forearm, not just roll the palm.
  // Use the game cue clock, including the exact strike instants between ticks.
  for(const [id,side,span,beats,frame] of [
    ['arts_prism_5','L',.950,[.254,.428,.660],27],
    ['arts_prism_1','R',.711,[.346],22]
  ]){
    assert(actor.retryPracticeVisual()&&clean.retryPracticeVisual())
    const times=[...new Set([...Array(Math.ceil(span*60)+1)].map((_,i)=>Math.min(i/60,span)).concat(beats))].sort((a,b)=>a-b)
    const mid=scene=>scene.getObjectByName(side+'_elbow').getWorldPosition(new Vector3())
      .lerp(scene.getObjectByName(side+'_hand').getWorldPosition(new Vector3()),.5)
    for(const age of times){
      const castAction={id,age,span,hits:beats.map(at=>({at}))}
      actor.drawCast(age,{castAction});clean.drawCast(age,{castAction,eyeView:true})
      const grip=scene=>scene.getObjectByName('ReverseSand').getWorldPosition(new Vector3())
      assert(grip(body).distanceTo(grip(reference))<.00025,tier+' '+id+' moved the grip at '+age)
      for(const name of ['StarCore','IndexStar']){
        const marker=scene=>scene.getObjectByName(name).localToWorld(new Vector3(.103,0,0))
        assert(marker(body).distanceTo(marker(reference))<.00025,tier+' '+id+' moved the dial at '+age)
      }
      if(age!==frame/60)continue
      const hand=body.getObjectByName(side+'_hand'),palm=new Vector3(0,-1,0).applyQuaternion(hand.quaternion)
      assert(hand.position.angleTo(palm)<.80,tier+' '+id+' leaves a folded '+side+' wrist')
      const change=mid(body).sub(mid(reference))
      assert(change.y<-.03,tier+' '+id+' only changed the hand, not the raised forearm')
      // The free elbow reaches forward. The staff hand stays on its cylinder,
      // keeping its forearm within two centimetres of the authored reach.
      assert(change.z>(side==='L'?.020:-.020),tier+' '+id+' pulls the forearm behind its reach')
    }
  }
  assert(actor.retryPracticeVisual());assert(clean.retryPracticeVisual())
  assert.deepEqual(pose(body),initial,'cast arm corrections must clear on retry')
  if(value==='1')setModelQuality('0') // both presets use the identical installed Lite export
  for(let i=0;i<5;i++){
    // Leave the body in a different gait and a half-finished card, in first person.
    for(let frame=0;frame<35;frame++){step(hero,actor,frame);step(other,clean,frame)}
    for(const a of [actor,clean]){cast(a,2,.36);cast(a,2.11,.47,true)}
    assert(hero.rig.visible);assert.notDeepEqual(pose(body),initial)
    assert.equal(await roster.load('yayoi'),fighter)
    assert(actor.retryPracticeVisual());assert(clean.retryPracticeVisual());assert.equal(locate(hero,tier),body)
    assert(body.visible&&!hero.rig.visible)
    assert.deepEqual(pose(body),initial,'all bones, root transforms and morph weights return to the fresh pose')
    for(const [clip,tracks] of original.get(body))assert.equal(clip.tracks,tracks,'restore '+clip.name+' including root motion tracks')
    for(const t of [.03,.41,.83]){cast(actor,t,t);cast(clean,t,t);assert.deepEqual(pose(body),pose(locate(other,tier)))}
  }
  assert.deepEqual(counts(),loaded,'retries did not read, parse, recreate, or release the body')
  // The drivers have taken the same steps. Give only the reference a brand-new GLB.
  // Keeping the old fitted gait just because the body is still mounted fails this trace.
  assert(actor.retryPracticeVisual());const previous=locate(other,tier);clean.hide();clean.show()
  await ready(()=>locate(other,tier)&&locate(other,tier)!==previous)
  actor.drawCast(0,{});clean.drawCast(0,{})
  for(let frame=0;frame<60;frame++){
    step(hero,actor,frame);step(other,clean,frame)
    assert.deepEqual(pose(body),pose(locate(other,tier)),'freshly fitted gait, frame '+frame)
  }
  const beforeExit=counts();actor.hide();clean.hide()
  assert(!locate(hero,tier)&&hero.rig.visible);assert(!actor.retryPracticeVisual())
  assert.equal(closed-beforeExit[3],2*(loaded[2]-before[2]),'both real bodies released their images')
  actor.show();await ready(()=>locate(hero,tier))
  assert.notEqual(locate(hero,tier),body);assert.equal(parses,beforeExit[1]+1,'return after exit reloads once')
  actor.hide()
}
// Keep a Lite view visible while Full is pending; retry must use hide/show and cancel it.
setModelQuality('1')
{
  const {hero,actor}=await guest();actor.show()
  let release,blocked,tries=0
  const gate=new Promise(ok=>{release=ok})
  globalThis.fetch=async(url,opt)=>{
    if(String(url.href??url).endsWith('/Yayoi.glb')&&++tries===1){
      blocked=opt.signal;await gate
      if(opt.signal.aborted)throw opt.signal.reason
    }
    return model(url,opt)
  }
  setModelQuality('2');await ready(()=>blocked);assert(locate(hero,'lite'));assert(!actor.retryPracticeVisual())
  const before=parses
  actor.hide();actor.show();assert(blocked.aborted);release();await ready(()=>locate(hero,'full'))
  assert.equal(tries,2);assert.equal(parses,before+1);assert(!locate(hero,'lite'))
  assert(actor.retryPracticeVisual());actor.hide();globalThis.fetch=model
}
// A valid fallback is not a successful requested Full. A later visit must still recover.
{
  let offline=true
  globalThis.fetch=(u,o)=>offline&&String(u.href??u).endsWith('/Yayoi.glb')?new Response(null,{status:503}):model(u,o)
  const {hero,actor}=await guest();actor.show();assert(locate(hero,'lite'));assert(!actor.retryPracticeVisual())
  offline=false;actor.hide();actor.show();await ready(()=>locate(hero,'full'))
  assert(actor.retryPracticeVisual());actor.hide();globalThis.fetch=model
}
// An outright load failure cannot enter practice or retain an active model.
{
  let committed=false,failed=false;const misses=[]
  globalThis.fetch=async u=>{misses.push(new URL(u).pathname.split('/').at(-1));return new Response(null,{status:404})}
  const hero=createYinling(null),r=practiceRoster(()=>hero),pick=latestChoice(r.load,r.discard)
  const warn=console.warn,diagnostics=[]
  try{
    console.warn=(...args)=>diagnostics.push(args.map(String).join(' '))
    await pick.select('yayoi',()=>{committed=true},()=>{failed=true})
  }finally{console.warn=warn}
  assert.equal(diagnostics.length,1);assert.match(diagnostics[0],/Yayoi-Field\.glb: 404/)
  assert(failed&&!committed&&!locate(hero,'lite')&&!locate(hero,'full'))
  assert.deepEqual(misses,['Yayoi.glb','Yayoi-Field.glb'])
  setModelQuality('1');assert.equal(misses.length,2,'a failed first selection does not follow quality changes')
  globalThis.fetch=model
}
// A cancelled first selection must not become an active reusable guest.
{
  const hero=createYinling(null),r=practiceRoster(()=>hero),pick=latestChoice(r.load,r.discard)
  let resume,signal,mounted=false;const gate=new Promise(ok=>{resume=ok})
  globalThis.fetch=async(u,o)=>{
    if(!String(u.href??u).startsWith('blob:')){signal=o.signal;await gate;if(signal.aborted)throw signal.reason}
    return model(u,o)
  }
  const opening=pick.select('yayoi',f=>{mounted=true;f.actor.show()},()=>{})
  await ready(()=>signal);pick.cancel();resume();await opening
  assert(signal.aborted&&!mounted&&!locate(hero,'full')&&!locate(hero,'lite'));globalThis.fetch=model
}
assert.equal(images,closed,'no remaining images or other model kept warm after exit')
console.log('PASS: actual Lite/Full retry rewinds body/mixer and gait without re-reading a GLB; cancellation, fallback, pending switch and real exit retain normal release/reload.')
