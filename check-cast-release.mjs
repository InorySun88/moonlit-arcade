// A guest leaves the scene, but the roster keeps the actor for the next visit. Her released
// GLB must not stay with it. Real roster, real files, both quality tiers, real garbage collection.
//   node check-cast-release.mjs        also run by check-locomotion.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {setFlagsFromString} from 'node:v8'
import {runInNewContext} from 'node:vm'
import {setImmediate as turn} from 'node:timers/promises'
import * as T from './dist/vendor/three.js'
import {solidKit} from './dist/geometry.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import {standingGuests} from './dist/character-assets.js'
import {sakuyaTour} from './dist/sakuya.js'
import {characterModel,setModelQuality} from './dist/character-model.js'
import {practiceRoster} from './dist/practice-roster.js'
import {createFoe} from './dist/foes.js'
import {juzo} from './dist/juzo.js'

setFlagsFromString('--expose-gc')
const gc=globalThis.gc??runInNewContext('gc'),file=f=>readFileSync(new URL('dist/'+f,import.meta.url))
globalThis.self??=globalThis
const native={fetch:globalThis.fetch,bitmap:globalThis.createImageBitmap,images:T.ObjectLoader.prototype.parseImagesAsync}
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.fetch=async(url,options)=>{
  const path=String(url.href??url.url??url)
  return path.startsWith('blob:')?native.fetch(url,options):new Response(file('art/'+path.split('/art/')[1]))
}
T.ObjectLoader.prototype.parseImagesAsync=async images=>Object.fromEntries(images.map(a=>[a.uuid,new T.Source({data:new Uint8Array(4),width:1,height:1})]))

const maps=Object.fromEntries(portraitMaps.map(k=>[k.split('-').at(-1),new T.Texture()]))
const hero=createYinling(maps,solidKit(JSON.parse(file('sculta.json')))),scene=new T.Scene(),roster=practiceRoster(()=>hero)
scene.add(hero.root)
const wait=ms=>new Promise(done=>setTimeout(done,ms))
const mounted=(avatar,id,tier)=>{let found;avatar.root.traverse(o=>{if(o.name===`Cast ${id} ${tier}`)found=o});return found}
async function arrive(avatar,id,tier){
  for(const end=Date.now()+30000;!mounted(avatar,id,tier);await wait(5))assert(Date.now()<end,`${id} ${tier} never arrived`)
}
// Weak references only, taken in a function of their own so no frame keeps the model.
function watch(avatar,id,tier){
  const meshes=[],buffers=[],seen=new Set()
  mounted(avatar,id,tier).traverse(o=>{
    if(!o.isMesh)return
    meshes.push(new WeakRef(o))
    for(const a of [o.geometry.index,...Object.values(o.geometry.attributes)]){
      const b=(a?.data??a)?.array.buffer
      if(b&&!seen.has(b)){seen.add(b);buffers.push([new WeakRef(b),b.byteLength])}
    }
  })
  assert(meshes.length&&buffers.length,id+' has a mesh to follow')
  return {meshes,buffers}
}
async function left({meshes,buffers}){
  for(let i=0;i<12;i++){
    await turn();gc()
    if(!meshes.some(m=>m.deref())&&!buffers.some(([b])=>b.deref()))break
  }
  const held=buffers.filter(([b])=>b.deref())
  return {meshes:meshes.filter(m=>m.deref()).length,bytes:held.reduce((n,[,size])=>n+size,0)}
}
let time=0
function walk({avatar,actor},speed=1.69){
  for(let i=0;i<60;i++){
    avatar.pose(time+=1/60,1/60,speed,0,0,0,()=>0,speed);actor?.walk?.(time,1/60,speed)
  }
}
// As dist/duel.js: a guest on the hero's root shows and hides, one with her own root is mounted.
const enter=({avatar,actor})=>{if(avatar!==hero)scene.add(avatar.root);actor.show?.()}
const leave=({avatar,actor})=>{actor.hide?.();if(avatar!==hero)avatar.root.removeFromParent()}

const faults=[]
async function released(what,refs){
  const {meshes,bytes}=await left(refs),line=`${what}: ${meshes} of ${refs.meshes.length} meshes and ${(bytes/1e6).toFixed(2)} MB of geometry stay`
  console.log(line)
  if(meshes||bytes)faults.push(line)
}
for(const id of ['sosuke','yayoi','yae','akari','tsubaki']){
  for(const [quality,tier] of [['1','lite'],['2','full']]){
    setModelQuality(quality)
    const guest=await roster.load(id)
    enter(guest);await arrive(guest.avatar,id,tier);walk(guest);walk(guest,4.15)
    const first=watch(guest.avatar,id,tier)
    leave(guest);assert(!mounted(guest.avatar,id,tier),id+' leaves the scene')
    await released(`${id} ${tier}, hidden`,first)
    // The same cached actor comes back with a working walk.
    enter(guest);await arrive(guest.avatar,id,tier);walk(guest)
    const thigh=()=>{let q;mounted(guest.avatar,id,tier).traverse(o=>{if(!q&&o.isBone&&/thigh/i.test(o.name))q=o.quaternion.toArray()});return q}
    const before=thigh();assert(before,id+' has a thigh')
    for(let i=0;i<10;i++)guest.avatar.pose(time+=1/60,1/60,1.69,0,0,0,()=>0,1.69),guest.actor.walk?.(time,1/60,1.69)
    assert(thigh().some((x,i)=>Math.abs(x-before[i])>.005),id+' '+tier+' walks again')
    // Another tier replaces her while she stands in the scene. No further step may be needed.
    const second=watch(guest.avatar,id,tier),other=tier==='full'?['1','lite']:['2','full']
    setModelQuality(other[0]);await arrive(guest.avatar,id,other[1])
    await released(`${id} ${tier}, replaced by ${other[1]}`,second)
    leave(guest)
  }
}
// The portrait tours mount directly. Sakuya also fits the shared gait to each live tier.
for(const id of Object.keys(standingGuests)){
  setModelQuality('1')
  const model=characterModel(id,hero.root)
  assert(await model.start())
  const tour=id==='sakuya'?sakuyaTour(model,hero,null,null,()=>{}):null
  for(const [from,quality,to] of [['lite','2','full'],['full','1','lite']]){
    if(tour){hero.pose(1,1/60,1.69);tour.pose(1,1/60,1.69)}
    const previous=watch(hero,id,from)
    setModelQuality(quality);await arrive(hero,id,to)
    await released(id+' '+from+', replaced by '+to,previous)
  }
  const last=watch(hero,id,'lite')
  tour?.stop()
  model.stop()
  await released(id+', exit',last)
}
// The field and duel both use the quadruped, including its own planted gait.
{
  setModelQuality('1')
  const court={intact:true,strike(){this.intact=false}},sounds=[]
  const beast=createFoe('lord_0',{},undefined,{role:'field',trip:{map:{curtain:{court}}}}),id='moonbreaker'
  scene.add(beast.root)
  const claw=(clip,t)=>{
    beast.pose(t,0,0,0,0,0,0,clip.move,0,null,0,0,0,null,t/clip.span)
    return beast.root.getObjectByName('Paw_R').getWorldPosition(new T.Vector3()).y
  }
  for(const tier of ['lite','full']){
    await arrive(beast,id,tier)
    const clip={id:'phase_3',impact:.3,hits:[{at:.3}]}
    beast.score(clip)
    assert.equal(clip.move,'Sunder')
    assert.equal(clip.hits[0].at,clip.impact)
    if(tier==='lite'){
      const watch=(t,seen)=>beast.fieldPose(t,seen,s=>sounds.push(s))
      watch(1,false);watch(5,true)
      beast.root.rotation.y=1.2;watch(6.21,false)
      assert(court.intact&&beast.root.rotation.y===0&&sounds.length===0)
      watch(6.24,false);watch(6.3,true)
      assert(!court.intact);assert.deepEqual(sounds,['collapse'])
    }
    const high=claw(clip,.9),ground=claw(clip,clip.impact)
    assert(high>ground+2.9&&ground<.4,'paws land on the damage frame')
    const combo={id:'minor_combo',impact:.3,hits:[{at:.3},{at:.506}]}
    beast.score(combo)
    assert.equal(combo.move,'DoubleRake')
    assert.deepEqual(combo.hits.map(h=>Math.round(h.at*1000)),[367,794])
    const old=watch(beast,id,tier)
    if(tier==='lite'){setModelQuality('2');await arrive(beast,id,'full')}
    else beast.release()
    await released(id+' '+tier,old)
  }
}
// A targeted spell is live when quality switches. No cached bone may retain the old rig.
{
  setModelQuality('1')
  const id='raid_vesperlich',raid=createFoe(id,{},undefined,{role:'battle',scene})
  scene.add(raid.root)
  for(const [from,quality,to] of [['lite','2','full'],['full','0','lite']]){
    await arrive(raid,id,from)
    raid.pose(2,0,0,0,0,0,0,'Inversion',0,new T.Vector3(-1,1,4),3,0,0,null,44/81)
    const old=watch(raid,id,from)
    setModelQuality(quality)
    assert(mounted(raid,id,from),'do not switch to the proxy while loading')
    await arrive(raid,id,to)
    assert(!mounted(raid,id,from))
    await released(id+' '+from+', swapped',old)
  }
  const old=watch(raid,id,'lite')
  raid.release()
  await released(id+', exit',old)
}
// The two animated sockets must follow a quality swap even during a cast.
{
  const id='raid_rimepyre',aim=new T.Vector3(0,0,6.4),point=new T.Vector3()
  setModelQuality('1')
  const dragon=createFoe(id,{},undefined,{role:'battle'})
  scene.add(dragon.root)
  for(const tier of ['lite','full']){
    await arrive(dragon,id,tier)
    // Both heads follow a moving target. Holding a frame must not accumulate yaw.
    const look=x=>{
      dragon.pose(.5,0,0,0,0,0,0,'',0,new T.Vector3(x,0,6.4))
      return ['FrostHead','AshHead'].map(name=>dragon.root.getObjectByName(name).quaternion.clone())
    }
    const left=look(-2),right=look(2)
    assert.deepEqual(look(-2),left)
    assert(left.every((q,i)=>q.angleTo(right[i])>.05))
    for(const [skill,frames,bones] of [
      ['rimepyre_fang',[13],['FrostBreath']],['rimepyre_bite',[13,27],['FrostBreath','AshBreath']],
      ['rimepyre_sweep',[21],['Tail13']],['phase_2',[25,29],['FrostBreath','AshBreath']],
      ['phase_3',[25,29],['FrostBreath','AshBreath']]
    ]){
      const clip={id:skill,impact:.52,hits:frames.map((_,i)=>({at:.52+i*.206}))}
      dragon.score(clip)
      for(const [i,hit] of clip.hits.entries()){
        assert.equal(Math.round(hit.at*30),frames[i])
        dragon.pose(hit.at,0,0,0,0,0,0,clip.move,0,aim,0,0,0,null,hit.at/clip.span)
        dragon.root.getObjectByName(bones[i]).getWorldPosition(point)
        if(clip.reach){
          assert(Math.abs(point.z-clip.reach)<.08&&Math.abs(point.x)<.42&&point.y>.52&&point.y<1,skill)
          assert(!dragon.root.getObjectByName('Crossfire').visible)
        }else{
          const beam=dragon.root.getObjectByName(bones[i]+'Core')
          assert(beam.visible&&point.distanceTo(beam.position)<1e-4)
          const mark=dragon.root.getObjectByName('Eclipse')
          assert(mark.visible&&mark.position.distanceTo(point.copy(aim).setY(1.08))<1e-4)
          assert(beam.localToWorld(point.set(0,1/beam.scale.y*beam.position.distanceTo(mark.position),0)).distanceTo(mark.position)<1e-4)
        }
      }
    }
    const old=watch(dragon,id,tier)
    if(tier==='lite'){setModelQuality('2');await arrive(dragon,id,'full')}
    else dragon.release()
    await released(id+' '+tier,old)
  }
}
// The raid owns its splash geometry and a replaceable eight-arm rig.
{
  const id='raid_tidemaw'
  setModelQuality('1')
  const actor=createFoe(id,{},undefined,{role:'battle'})
  scene.add(actor.root)
  function checkHit(skill,move,frames){
    const clip={id:skill,impact:.3,hits:frames.map((_,i)=>({at:.3+.206*i}))}
    actor.score(clip)
    assert.equal(clip.move,move)
    assert.deepEqual(clip.hits.map(h=>Math.round(30*h.at)),frames)
    const aim=new T.Vector3(0,0,4.25)
    for(const [index,{at}] of clip.hits.entries()){
      actor.pose(at,0,0,0,0,0,0,move,0,aim,0,0,0,null,at/clip.span)
      if(move==='Maelstrom'){
        const {radius,force}=actor.root.getObjectByName('Tide pool').material.uniforms
        assert(Math.abs(radius.value*actor.lordScale-aim.z)<.001&&force.value>1)
      }else{
        const side=index||move==='Keelhaul'||move==='LashL'?'L':'R'
        const tip=actor.root.getObjectByName('Lash_'+side+'_15').getWorldPosition(new T.Vector3())
        assert(Math.abs(tip.x)<.22&&Math.abs(tip.z*actor.lordScale-clip.reach)<.12)
        assert(move==='Keelhaul'?tip.y<.12:tip.y>.55&&tip.y<.75)
      }
    }
  }
  for(const [tier,quality,next] of [['lite','2','full'],['full','1','lite'],['lite']]){
    await arrive(actor,id,tier)
    checkHit('tidemaw_lash','LashR',[13])
    checkHit('raid_tidemaw_pursuit','LashL',[13])
    checkHit('phase_1','Keelhaul',[25])
    checkHit('phase_2','Undertow',[13,27])
    checkHit('phase_3','Maelstrom',[50])
    const old=watch(actor,id,tier)
    if(next){setModelQuality(quality);await arrive(actor,id,next)}
    else actor.release()
    await released(id+' '+tier,old)
  }
  assert(!actor.root.parent&&!actor.root.getObjectByName('Tide pool'))
}
{
  const id='raid_bellwarden'
  setModelQuality('1')
  const giant=createFoe(id,{},undefined,{role:'battle'})
  scene.add(giant.root)
  for(const tier of ['lite','full']){
    await arrive(giant,id,tier)
    const clip={id:'phase_3',impact:.522,hits:[{at:.522},{at:.728}]}
    giant.score(clip)
    assert.deepEqual(clip.hits.map(h=>Math.round(h.at*30)),[26,40])
    const bone=(name,f,move=clip.move,frames=72)=>{
      giant.pose(f/30,0,0,0,0,0,0,move,0,null,3,0,0,null,f/frames)
      return giant.root.getObjectByName(name).getWorldPosition(new T.Vector3())
    }
    assert(bone('Toll',26).y>bone('Bell',26).y,'ring before the blade falls')
    const tip=bone('SwordTip',40)
    assert(bone('SwordTip',36).y>2.7&&Math.abs(tip.y)<.01&&tip.z>1.65,'ground contact on the second hit')
    for(const [move,frames,f] of [['Ram',34,16],['Echo',49,15]]){
      const hand=bone('Knuckle_L',f,move,frames).multiplyScalar(giant.lordScale)
      assert(hand.y>1&&hand.y<1.6&&Math.hypot(hand.x,hand.z-giant.reach)<.15,'brace at player height')
    }
    const old=watch(giant,id,tier)
    if(tier==='lite'){setModelQuality('2');await arrive(giant,id,'full')}
    else giant.release()
    await released(id+' '+tier,old)
  }
}
// Changing detail or leaving during the reveal releases the rig, face, wing and sword.
{
  setModelQuality('1')
  const actor=createFoe('secret_8_3',{}),id='makoto_duel'
  scene.add(actor.root)
  for(const tier of ['lite','full']){
    await arrive(actor,id,tier)
    for(const q of [.2,.6,.9]){
      actor.pose(q,0,0,0,0,0,0,'Ascend',0,null,2,0,q,null,q)
      const wing=q>=19/68
      assert.equal(actor.root.getObjectByName('BlackWing').visible,wing)
      const at=name=>actor.root.getObjectByName(name).getWorldPosition(new T.Vector3())
      assert(at('Masamune').distanceTo(at('BladeTip'))>2)
    }
    const old=watch(actor,id,tier)
    if(tier==='lite'){setModelQuality('2');await arrive(actor,id,'full')}
    else actor.release()
    await released(id+' '+tier,old)
  }
}
// The resident is shared between the post and its temporary assist, outside the roster.
{
  const layer=new T.Group(),avatar={root:layer},at=new T.Vector3(),wall={trigger:at,edge:{x:1,z:-3}}
  const actor=juzo(layer,wall)
  const pose=tier=>{
    const body=mounted(avatar,'juzo',tier),node=name=>body.getObjectByName(name)
    assert(body.parent.visible)
    return [...node('Face_Portrait_Blink_R').morphTargetInfluences,...node('head').quaternion.toArray(),
      ...node('right_hand').quaternion.toArray(),...node('Ballista').position.toArray()]
  }
  setModelQuality('1');await actor.prepare();assert(actor.ready)
  actor.update(true,at,2.68,null)
  for(const [from,quality,to] of [['lite','2','full'],['full','0','lite']]){
    if(from==='full')actor.assist(hero,new T.Vector3(6,0,2),3.966)
    const old=watch(avatar,'juzo',from),held=pose(from)
    assert(from==='full'?held[6]>.85:held[3]>.75)
    setModelQuality(quality);assert.deepEqual(pose(from),held,'keep the current pose while loading')
    await arrive(avatar,'juzo',to)
    assert.deepEqual(pose(to),held,'preserve head, expression, hand and bow on a switch')
    assert(!mounted(avatar,'juzo',from));await released('juzo '+from+', swapped',old)
  }
  const far=watch(avatar,'juzo','lite')
  actor.update(true,new T.Vector3(60,0,0),.016,null)
  assert.equal(actor.loadState,'idle');await released('juzo out of range',far)
  // Room 12 lies below the post, well inside its horizontal loading radius.
  const gets=[],fetchModel=globalThis.fetch
  globalThis.fetch=(url,options)=>{
    const name=String(url.href??url.url??url).split('/').at(-1)
    if(/^Juzo(?:-Field)?\.glb$/.test(name))gets.push({name,signal:options.signal})
    return fetchModel(url,options)
  }
  const place=(y,here=true,shot=null,party=false)=>actor.update(here,new T.Vector3(15.2,y,0),.016,shot,party)
  place(0);await arrive(avatar,'juzo','lite');place(0)
  const floor=watch(avatar,'juzo','lite')
  for(const y of [-4.1,-3.95,-4.2]){place(y);assert(actor.ready,'stair lip stays warm')}
  place(-8.96,false);assert(actor.ready,'battle owns its prepared assist')
  place(-8.96,true,{offscreen:true,t:0});assert(actor.ready,'never interrupt a volley')
  place(-8.96,true,null,true);assert(actor.ready,'never interrupt the staged party')
  place(0);setModelQuality('2')
  assert.deepEqual(gets.map(g=>g.name),['Juzo-Field.glb','Juzo.glb'])
  place(-4.48);assert.equal(actor.loadState,'idle');assert(!layer.children.length)
  assert(gets[1].signal.aborted,'going downstairs cancels the in-flight upgrade')
  await released('juzo on another floor',floor)
  for(const [y,q] of [[-8.96,'0'],[-8.96,'2'],[8.96,'0'],[4.2,'2']]){
    place(y);setModelQuality(q)
  }
  await turn();assert.equal(actor.loadState,'idle');assert.equal(gets.length,2,'no requests while away')
  place(3.95);place(0);await arrive(avatar,'juzo','full');place(0)
  assert.deepEqual(gets.slice(2).map(g=>g.name),['Juzo.glb'],'on return load only the selected tier, once')
  assert(mounted(avatar,'juzo','full').parent.visible)
  // The post can be visible in an all-card save when the player opens a drill.
  // Unlike leaving this floor, practice keeps the resident ready for a quick exit.
  const start=gets.length
  actor.parkForPractice();place(0,false)
  setModelQuality('1');await arrive(avatar,'juzo','lite') // still drop an unused Full
  for(const q of ['2','1','2'])setModelQuality(q)
  await turn()
  assert.deepEqual(gets.slice(start).map(g=>g.name),['Juzo-Field.glb'],'no hidden Full reads')
  assert(!mounted(avatar,'juzo','lite').parent.visible)
  actor.parkForPractice() // another sparring round must not implicitly resume the field
  place(0);place(0);await arrive(avatar,'juzo','full');place(0)
  assert(mounted(avatar,'juzo','full').parent.visible)
  assert.deepEqual(gets.slice(start).map(g=>g.name),['Juzo-Field.glb','Juzo.glb'],'one upgrade on return')
  // Enter AFTER requesting Cinema in the field, but before the loader resolves.
  // Finish that same request once and replace Lite; do not cache a second rig.
  setModelQuality('1');await arrive(avatar,'juzo','lite');place(0)
  const oldLite=watch(avatar,'juzo','lite'),before=gets.length
  setModelQuality('2')
  assert.deepEqual(gets.slice(before).map(g=>g.name),['Juzo.glb'])
  assert(mounted(avatar,'juzo','lite'),'Full is still in flight')
  actor.parkForPractice();place(0,false)
  await arrive(avatar,'juzo','full')
  assert(!mounted(avatar,'juzo','full').parent.visible)
  assert(!mounted(avatar,'juzo','lite'))
  place(0);assert(mounted(avatar,'juzo','full').parent.visible)
  assert.equal(gets.length,before+1,'do not fetch or decode that Full again on return')
  await released('juzo Lite replaced during practice',oldLite)
  globalThis.fetch=fetchModel;wall.open=true
  actor.update(true,at,.1,null)
  const leaving=watch(avatar,'juzo','full')
  let exited=false
  actor.afterDeparture(done=>exited=done)
  for(let i=0;i<100&&!exited;i++)actor.update(true,at,.05,null,false,false,true,true,true)
  assert(exited&&!layer.children.length);assert.equal(actor.loadState,'idle')
  await released('juzo departed',leaving)
}
globalThis.fetch=native.fetch;globalThis.createImageBitmap=native.bitmap;T.ObjectLoader.prototype.parseImagesAsync=native.images
assert(!faults.length,'A model outlives its visit:\n'+faults.join('\n'))
console.log('PASS: the whole cast leaves memory on hide and on a change of quality, and walks again on return')
await import('./check-sakuya-film-retirement.mjs')
