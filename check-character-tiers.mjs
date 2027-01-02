// CPU side: actual exported meshes, animations and preset events, plus deterministic request races.
// Image payloads are checked here; real decoding/WebGL is covered by check-character-tier-browser.mjs.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {characterAssets,modelFile,packedLite,shippedFiles,standingGuests} from './dist/character-assets.js'
import {characterModel,bindModelQuality,setModelQuality,readCharacterModel} from './dist/character-model.js'
import {createFoe} from './dist/foes.js'
import {gardenVine} from './dist/garden-vine.js'
import {braid} from './dist/lash.js'
import {practiceRoster,latestChoice} from './dist/practice-roster.js'
import {guideWhip,fitBrocade} from './dist/tsubaki-contact.js'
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
// The portrait, equipped hand and blade must survive each tier swap together.
function checkSakuya(skin){
  const faces=[],head=skin.scene.getObjectByName('Head')
  skin.scene.traverse(o=>{if(o.morphTargetInfluences)faces.push(o)})
  assert(skin.has('Idle')&&skin.has('Expressions')&&head&&faces.length)
  const names=['Smile','Doubt','Stern','Rebuke','Surprise','Sorrow','Stillness']
  for(const face of faces)assert.deepEqual(Object.keys(face.morphTargetDictionary),names)
  for(let i=0;i<8;i++){
    skin.sample('Expressions',i+.5)
    for(const face of faces)assert.deepEqual(face.morphTargetInfluences,names.map((_,j)=>Number(i===j+1)))
    if(i)assert(head.quaternion.angleTo(new T.Quaternion())>0,'Missing expression head pose '+i)
  }
  skin.sample('Idle',2.26)
  for(const face of faces)assert.equal(face.morphTargetInfluences[6],1,'Idle blink')
  const node=name=>skin.scene.getObjectByName(name),blade=node('SakuyaKatana'),hand=node('RightHand')
  assert.equal(blade.parent.parent.parent,hand)
  assert.equal(node('BladeTip').parent,blade)
  const {bones,boneInverses}=faces[0].skeleton
  const rest=name=>new T.Vector3().setFromMatrixPosition(boneInverses[bones.indexOf(node(name))].clone().invert())
  for(const side of ['Right','Left']){
    const arm=rest(side+'Arm')
    for(const joint of ['ForeArm','Hand']){
      const p=rest(side+joint)
      assert(Math.abs(arm.y-p.y)<1e-5&&Math.abs(arm.z-p.z)<1e-5&&Math.abs(arm.x-p.x)>.2)
    }
  }
  const at=o=>o.getWorldPosition(new T.Vector3())
  const cuts=skin.scene.userData.attacks
  assert.equal(Object.keys(cuts).length,5)
  for(const [name,{beats}] of Object.entries({...cuts,ThousandLeaves:{beats:[0,218/30,400/30]}})){
    assert(skin.has(name))
    for(const t of beats){
      skin.sample(name,t)
      assert(at(blade).distanceTo(at(hand))<.07&&at(node('BladeTip')).distanceTo(at(blade))>1.1,name)
    }
  }
}
// The standing tour drives facial expressions only. No steps or card motions.
function checkMakoto(skin){
  const face=skin.scene.getObjectByProperty('isSkinnedMesh',true),limbs=[]
  skin.scene.traverse(o=>{if(o.isBone&&/^(Hand|Foot)[LR]$/.test(o.name))limbs.push(o)})
  assert.equal(limbs.length,4)
  const pose=()=>{skin.scene.updateMatrixWorld(true);return limbs.map(o=>o.matrixWorld.toArray())}
  const still=pose()
  for(let i=1;i<=8;i++){
    const clip='E0'+i
    assert(skin.has(clip));skin.sample(clip,0)
    assert.deepEqual(face.morphTargetInfluences,Array.from({length:8},(_,j)=>Number(i>1&&j===i-1)),clip)
    assert.deepEqual(pose(),still,clip+' changed the stance')
  }
  skin.sample('Blink',.12);assert.equal(face.morphTargetInfluences[face.morphTargetDictionary.Blink],1)
  if(skin.tier==='lite')for(const name of ['10 • Broadcloth','16 • Silk']){
    let map
    skin.scene.traverse(o=>{if(o.material?.name===name)map=o.material.map})
    assert(map?.isTexture,'Missing Lite texture: '+name)
  }
}
function checkV7(skin){
  const faces=[],head=skin.scene.getObjectByName('Head')
  skin.scene.traverse(o=>{if(o.morphTargetInfluences)faces.push(o)})
  assert(head?.isBone&&faces.length===8)
  const names=['Tender','Severe','Mock','Disdain','Fury','Laugh','Shock','Grief']
  assert.deepEqual(standingGuests.v7.clips,names)
  for(const key of [...names,'Blink','HalfSmile','Defiant']){
    assert(skin.has(key),key)
    skin.sample(key,0)
    for(const face of faces){
      assert.equal(face.morphTargetInfluences[face.morphTargetDictionary[key]],1,face.name+' '+key)
      assert.equal(face.morphTargetInfluences.reduce((sum,w)=>sum+w,0),1)
    }
    if(key!=='Blink')assert(head.quaternion.angleTo(new T.Quaternion())>0,key)
  }
  skin.sample('Idle',1.3)
  const face=skin.scene.getObjectByName('Acting_Face')
  assert(face.morphTargetInfluences[face.morphTargetDictionary.Blink]>.99)
}
// Juzo uses the post's Carry / Volley clock and the shared exit gait.
function checkJuzo(skin){
  const file='dist/art/cast/'+modelFile('juzo',skin.tier)
  const bytes=readFileSync(new URL(file,import.meta.url))
  assert(bytes.length<=(skin.tier==='lite'?5_000_000:25*1024**2),file+' exceeds its raw byte budget')
  const glb=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  assert(glb.buffers.length===1&&!glb.buffers[0].uri&&glb.images.length===14&&glb.images.every(i=>i.bufferView!=null&&!i.uri))
  assert.equal(glb.skins[0].joints.length,34)
  const face=skin.scene.getObjectByName('Face_Portrait_Blink_R'),beard=skin.scene.getObjectByName('Beard_Iron_grey')
  const names=['Blink_R','Blink_L','E02_Sure','E03_Listen','E04_Impatient','E05_Decision','E06_Focus','E07_Surprise','E08_Laugh']
  for(const mesh of [face,beard])assert.deepEqual(Object.keys(mesh.morphTargetDictionary),names)
  for(let i=1;i<=8;i++){
    const clip='E0'+i
    assert(skin.has(clip));skin.sample(clip,.72)
    for(const mesh of [face,beard])assert.deepEqual(mesh.morphTargetInfluences,names.map((_,j)=>Number(i>1&&i===j)),clip)
  }
  skin.sample('Carry',.905)
  assert(face.morphTargetInfluences.slice(0,2).every(w=>w>.95),'both eyelids close')
  skin.sample('Carry',2.68);assert(face.morphTargetInfluences[3]>.75,'listens')
  const bow=skin.scene.getObjectByName('Ballista'),back=bow.position.clone()
  skin.sample('Volley',3.966)
  assert(face.morphTargetInfluences[6]>.85&&bow.position.distanceTo(back)>.6,'aims with the bow off his back')
  assert(Math.abs(skin.scene.animations.find(c=>c.name==='Volley').duration-6.6)<1e-5)
}
// Neutral plus seven authored expressions, with separate blink and calibration controls.
function checkYayoi(skin){
  const file=modelFile('yayoi',skin.tier),bytes=readFileSync(new URL('dist/art/cast/'+file,import.meta.url))
  assert(bytes.length<=(skin.tier==='lite'?5_000_000:25*1024**2),file+' exceeds its raw byte budget')
  const glb=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  assert(glb.buffers.length===1&&!glb.buffers[0].uri&&glb.images.length===11&&glb.images.every(i=>i.bufferView!=null&&!i.uri))
  assert.equal(glb.animations.length,25)
  assert(skin.has('Set the Star')&&skin.has('Run'))
  const get=name=>skin.scene.getObjectByName(name)
  const names=['Blink','Crease','Smile','Read','Calibrate','Sad','Listen','Startled','Hurt']
  for(const name of ['Head_Plum_iris','R_Iris0','R_Iris2','Jaw_Edge','R_Alar']){
    const mesh=get(name)
    assert.deepEqual(Object.keys(mesh.morphTargetDictionary),names)
    for(const target of mesh.geometry.morphAttributes.position)assert(target.array.some(v=>v!==0),name+' has an empty expression')
  }
  assert.equal(get('ReverseSand').parent,get('R_hand'))
  for(const part of ['Outer','Middle','Inner','StarCore','IndexStar'])assert(get('ReverseSand').getObjectByName(part)?.isBone,part)
  const weight=(name,key)=>get(name).morphTargetInfluences[get(name).morphTargetDictionary[key]]
  skin.sample('Idle',118/60);assert(weight('Head_Plum_iris','Blink')>.99)
  skin.sample('Set the Star',275/60)
  assert(weight('L_Digits_Blush','IndexPress')>.9&&weight('R_Digits_Blush','Grip')>.99)
  skin.sample('Set the Star',288/60);assert(weight('L_Digits_Blush','IndexGlide')>.75)
}
function checkWhipGrip(at,label){
  // Measure against the physical handle, 132.4 mm behind its outlet.
  const wrist=at('RightHand'),outlet=at('Lash0'),back=outlet.clone().sub(at('Lash2')).normalize()
  const grasp=outlet.addScaledVector(back,.1324),forearm=wrist.clone().sub(at('RightElbow'))
  assert(grasp.sub(wrist).angleTo(forearm)<.85,label+' folded casting wrist')
}
function checkTsubaki(skin){
  const names=['Confused','Pain','Sorrow','Guarded','Shock','Remorse','Relief','Blink']
  const faces=['Face_Wine_eyes','Lid_Lashes','Iris_Wine','Lacrimal_Glass'].map(name=>skin.scene.getObjectByName(name))
  assert(skin.has('Expressions')&&skin.has('Return'))
  for(const face of faces)assert.deepEqual(Object.keys(face.morphTargetDictionary),names)
  for(let i=0;i<8;i++){
    skin.sample('Expressions',i+.29)
    for(const face of faces)assert.deepEqual(face.morphTargetInfluences,names.map((_,j)=>Number(i===j+1)),face.name+' expression '+i)
  }
  // The back heel used to come through the brocade during the planted throw.
  // Cast from the stiletto towards the back of the actual skinned skirt.
  skin.sample('briar_06',.633)
  const part=name=>skin.scene.getObjectByName(name),cloth=fitBrocade(skin.scene)
  const trim=part('Edge_Cord_shadow')
  assert.deepEqual(trim.material.map(m=>m.side),[T.DoubleSide,T.FrontSide],'only the lining is single-sided')
  assert.equal(trim.geometry.groups.reduce((n,g)=>n+g.count,0),trim.geometry.index.count)
  const positions=()=>part('Hem').children.map(o=>o.position.toArray()),before=positions()
  const heel=part('LeftFoot').localToWorld(new T.Vector3(-.009,-.125,-.034))
  cloth.fit()
  skin.scene.updateMatrixWorld(true)
  const ray=new T.Raycaster(heel,new T.Vector3(0,0,-1),0,.13)
  assert(ray.intersectObject(part('Skirt_Brocade'),false)[0]?.distance>.01,skin.tier+' Tsubaki heel through skirt')
  cloth.restore()
  assert.deepEqual(positions(),before,'leave the original pleats for the next mixer tick')
  skin.sample('Idle',1.72)
  for(const face of faces)assert.equal(face.morphTargetInfluences[7],1,face.name+' idle blink')
}
function checkQiangwei(skin){
  const parts=shippedFiles('lord_6',skin.tier).map(name=>readFileSync(new URL('dist/art/cast/'+name,import.meta.url)))
  const bytes=parts.length===1?parts[0]:gunzipSync(Buffer.concat(parts))
  assert(bytes.length<=(skin.tier==='lite'?5_000_000:25*1024**2),'Qiangwei raw byte budget')
  const glb=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  assert(glb.buffers.length===1&&!glb.buffers[0].uri&&glb.images.every(i=>i.bufferView!=null&&!i.uri))
  const face=skin.scene.getObjectByName('Qiangwei_Face')
  const names=['Smile','Focus','Surprise','Anger','Pain','Tears','Laugh','Wink']
  assert(skin.has('Expressions')&&skin.has('Garden')&&skin.has('Recover'))
  for(const [i,name] of names.entries()){
    const clip='E0'+(i+1)+'_'+name
    assert(skin.has(clip));skin.sample(clip,1.07)
    assert.deepEqual(names.map(k=>face.morphTargetInfluences[face.morphTargetDictionary[k]]),names.map(k=>Number(k===name)),clip)
  }
  // One live assist uses a single contact from the original double. The skinned tip owns the hit.
  const garden=gardenVine(skin.scene),lash=braid(new T.Group(),{color:new T.Color()})
  const mark=new T.Vector3(.4,1,-2),start=new T.Vector3(),end=new T.Vector3()
  assert(skin.has('Kata_aspect_6_18')&&skin.has('Kata_aspect_6_18_single'))
  skin.sample('Kata_aspect_6_18_single',.519)
  garden.mount()
  lash.bend(.519,{gardenVine:garden.follow,reach:1,weight:1},mark,start,end)
  assert(!lash.items[0].visible&&end.distanceTo(mark)<1e-5)
  assert(skin.scene.getObjectByName('Vine40').getWorldPosition(end).distanceTo(mark)<1e-5)
  garden.reset()
  lash.bend(.6,null,mark,start,end)
  assert(lash.items[0].visible,'the next ordinary whip must return')
  for(const m of lash.items){m.geometry.dispose();m.material.dispose()}
}
// The neck bends in the portrait pose. Its origin must not slide off the rig.
function checkAkari(skin){
  const file=modelFile('akari',skin.tier),bytes=readFileSync(new URL('dist/art/cast/'+file,import.meta.url))
  assert(bytes.length<=(skin.tier==='lite'?5_000_000:25*1024**2),file+' exceeds its raw budget')
  const glb=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  assert(glb.buffers.length===1&&!glb.buffers[0].uri&&glb.images.every(i=>i.bufferView!=null&&!i.uri))
  const get=name=>skin.scene.getObjectByName(name),faces=[],palms=[]
  skin.scene.traverse(o=>{
    if(o.morphTargetDictionary?.Blink===0)faces.push(o)
    if(o.morphTargetDictionary?.Cup===1)palms.push(o)
  })
  assert(faces.length>0);assert.equal(palms.length,2)
  for(const [blade,hand] of [['Asanagi','RightHand'],['Yunagi','LeftHand']]){
    assert.equal(get(blade).parent,get(hand))
    assert.equal(get(blade).userData.grip,'reverse')
  }
  const head=get('Head'),neck=get('Neck')
  assert.equal(head.parent,neck)
  skin.sample('Idle',0)
  const bind=head.position.clone()
  assert(Math.abs(bind.length()-.05016)<.00001)
  for(const clip of ['Portrait','Butterfly','Walk','Run','Draw','Sheathe']){
    assert(skin.has(clip))
    skin.sample(clip,0,.5)
    assert(head.position.distanceTo(bind)<1e-6,file+' stretches the neck in '+clip)
  }
  for(let i=1;i<=8;i++){
    const clip='E0'+i
    assert(skin.has(clip));skin.sample(clip,0)
    for(const o of faces)assert.deepEqual(o.morphTargetInfluences,Array.from({length:8},(_,j)=>Number(i>1&&j===i-1)),clip)
  }
  skin.sample('Blink',.12)
  for(const o of faces)assert(o.morphTargetInfluences[0]>.99)
  for(const [clip,t] of [['Draw',.112],['Sheathe',.688]]){
    skin.sample(clip,t)
    for(const palm of palms)assert(palm.morphTargetInfluences[1]>.99,clip+' needs its half grip')
  }
}
const sizes={}
for(const id of Object.keys(characterAssets)){
  const group=new T.Group(),skin=characterModel(id,group),size=[]
  for(const [v,tier] of [['1','lite'],['0','lite'],['2','full']]){
    set(v);assert(await skin.start());assert.equal(skin.tier,tier);assert.equal(group.children.length,1)
    let n=0,bone;skin.scene.traverse(o=>{if(o.isSkinnedMesh)n+=o.geometry.index?.count??o.geometry.attributes.position.count;if(o.isBone&&!bone)bone=o})
    assert(n>0&&bone)
    if(id==='sakuya')checkSakuya(skin)
    else if(id==='makoto')checkMakoto(skin)
    else if(id==='v7')checkV7(skin)
    else if(id==='juzo')checkJuzo(skin)
    else if(id==='makoto_duel'){
      const node=name=>skin.scene.getObjectByName(name)
      const sword=node('Masamune'),face=node('Part_00'),wing=node('BlackWing')
      assert.equal(sword.parent.name,'LeftWeapon')
      assert.equal(sword.parent.parent.parent,node('LeftHand'))
      assert.equal(sword.children[0],node('BladeTip'))
      assert.equal(sword.geometry.index.count/3,429)
      assert.equal(wing.geometry.index.count/3,500)
      assert.equal(wing.skeleton.bones[0],face.skeleton.bones[0])
      assert.equal(face.morphTargetInfluences.length,8)
      let facial=0
      skin.scene.traverse(o=>{if(o.isSkinnedMesh&&/^Part_0[0-7]$/.test(o.name))facial+=o.geometry.index.count/3})
      assert.equal(facial,51840)
      assert(n/3-facial<=4968)
      const rest=name=>new T.Vector3().setFromMatrixPosition(face.skeleton.boneInverses[face.skeleton.bones.indexOf(node(name))].clone().invert())
      for(const side of ['Left','Right']){
        const shoulder=rest(side+'Arm'),hand=rest(side+'Hand')
        assert(Math.abs(shoulder.y-hand.y)<1e-5&&Math.abs(shoulder.z-hand.z)<1e-5)
        assert(Math.abs(shoulder.x-hand.x)>.5)
      }
      assert(rest('Mantle').x<0&&rest('LeftWing_00').x>0)
      for(const [clip,t,open] of [['Idle',.1,false],['Ascend',18/68,false],['Ascend',19.1/68,true],['Eclipse',76/98,true],['Cut',.27,false]]){
        skin.sample(clip,0,t)
        skin.scene.updateMatrixWorld(true)
        assert.equal(node('LeftWing_00').scale.x>.0001,open,clip)
        const at=o=>o.getWorldPosition(new T.Vector3())
        assert(at(node('BladeTip')).distanceTo(at(sword))>1.9,clip)
        assert(at(sword).distanceTo(at(node('LeftHand')))<.11,clip)
      }
    }
    else{
      const clip=id==='fujino'?'Lion Oath':'Idle';assert(skin.has(clip));assert(skin.has('Walk'))
      skin.sample('Walk',.2);assert(bone.matrix.elements.every(Number.isFinite))
      if(id==='akari'&&v!=='0')checkAkari(skin)
      if(id==='tsubaki')checkTsubaki(skin)
      if(id==='lord_6'&&v!=='0')checkQiangwei(skin)
      if(id==='yayoi'&&v!=='0')checkYayoi(skin)
    }
    if(v!=='0')size.push(n)
  }
  skin.stop();assert.equal(group.children.length,0);assert(size[1]>size[0],id);sizes[id]=size
  assert.equal(gets.filter(k=>k===shippedFiles(id,'lite')[0]).length,1,'balanced→performance must not reload')
  globalThis.gc?.()
}
assert(images>=100)
// Equip the real avatar so these checks include the fitted skirt after locomotion.
{
  const {equipTsubaki}=await import('./dist/tsubaki.js')
  const data=JSON.parse(gunzipSync(readFileSync(new URL('./dist/art/tsubaki.bin',import.meta.url))))
  delete data.images;delete data.textures
  for(const m of data.materials)for(const k in m)if(/map$/i.test(k))delete m[k]
  const equip=()=>equipTsubaki(new T.ObjectLoader().parse(data))
  // Before a GLB is mounted the .bin must itself cover the right thigh in practice.
  const guest=equip(),at=n=>guest.root.getObjectByName(n).getWorldPosition(new T.Vector3())
  guest.combat(2,{family:'whip'})
  guest.root.updateMatrixWorld(true)
  const mid=at('RightKnee').lerp(at('RightThigh'),.5)
  const ray=new T.Raycaster(mid,new T.Vector3(0,0,1))
  const depth=n=>ray.intersectObject(guest.root.getObjectByName(n),false)[0]?.distance
  assert(depth('skirt_Brocade')>depth('body_Skin'),'Tsubaki fallback thigh through skirt')
  const release={weight:1,x:0,y:0,reach:1,offset:0,move:'sweep'}
  guest.combat(2.403,{family:'whip',motionPose:release,swing:1})
  guest.weapon.pose(2.403,1,0,0,0,release,new T.Vector3(0,1.18,2.73))
  checkWhipGrip(at,'Tsubaki fallback')

  const exposed=[],dt=1/60,tread=.271,n=32
  for(const [quality,tier] of [['1','lite'],['2','full']]){
    set(quality)
    const hero=equip(),{root}=hero,cast=()=>root.getObjectByName('Cast tsubaki '+tier)
    new T.Group().add(root)
    await until(cast)
    const part=name=>cast().getObjectByName(name)
    // Keep one stride clock through the walk, run, ascent and descent.
    let time=0
    for(const [dir,target] of [[0,1.69],[0,4.15],[1,1.69],[-1,1.69]]){
      root.position.set(0,0,dir<0?n*tread:0)
      root.rotation.y=dir<0?Math.PI:0
      const ramp=z=>dir?Math.max(0,Math.min(n,z/tread)):0
      let v=0
      for(let i=0;i<180;i++){
        const wish=i>=10&&i<=140?target:0
        v+=(wish-v)*(1-Math.exp(-13*dt))
        root.position.z+=(dir||1)*v*dt
        const z=root.position.z,y=root.position.y=ramp(z)*.16
        const ground=(x,d,step=true)=>{
          const t=ramp(z+dir*d*.01)
          return 100*((step?Math.ceil(t-1e-9):t)*.16-y)
        }
        hero.pose(time+=dt,dt,v,0,0,0,ground,wish)
        if(dir!==-1||i<45||i>47)continue
        root.updateMatrixWorld(true)
        // Facing -Z, the back of the red skirt must be closer than the heel.
        for(const [h,mesh] of [[-.126,'Edge_Cord_shadow'],[-.02,'LeftBoot_Kid']]){
          const p=part('LeftFoot').localToWorld(new T.Vector3(-.009,h,-.034))
          p.z+=.15
          const ray=new T.Raycaster(p,new T.Vector3(0,0,-1),0,.38)
          const depth=n=>ray.intersectObject(part(n),false)[0]?.distance
          if(!(depth('Skirt_Brocade')<depth(mesh)))exposed.push([tier,i,mesh])
        }
      }
    }
    root.removeFromParent()
  }
  assert.deepEqual(exposed,[],'Tsubaki heel through skirt descending stairs')
}
// Reverting to Lite during the first texture batch keeps the visible actor and releases the upload.
{
  set('1')
  const skin=characterModel('yayoi',new T.Group())
  assert(await skin.start())
  const current=skin.scene
  let uploads=0,freed=0
  setModelQuality('2',{initTexture(texture){
    texture.addEventListener('dispose',()=>freed++)
    if(++uploads===1)queueMicrotask(()=>set('1'))
  }})
  assert.equal(await skin.refresh(),false)
  assert(uploads>0&&freed===uploads)
  assert.equal(skin.scene,current);assert.equal(skin.tier,'lite')
  skin.stop()
}
// The explicit technical preview is not a playable character or boss. Both
// approved model tiers must fit the shared standing body exercises and the
// diagnostic hand markers must track their skin, instead of the hidden driver.
{
  const [{createYinling},{standingCombatPreview},{readSkeleton}]=await Promise.all([
    import('./dist/yinling.js'),import('./dist/standing-combat-preview.js'),import('./dist/locomotion.js')])
  const hero=createYinling(),skin=characterModel('makoto',hero.root),preview=standingCombatPreview(skin,hero)
  const mark=(side)=>hero.root.getObjectByName('Shared motion test · '+side+' hand')
  const v=new T.Vector3(),w=new T.Vector3()
  for(const [value,tier] of [['1','lite'],['2','full']]){
    set(value);assert(await skin.start());assert.equal(skin.tier,tier)
    const {bones}=readSkeleton(skin.scene)
    const draw=(t,animate)=>{
      skin.sample('E05',0);assert(preview.draw(t,animate))
      hero.root.updateMatrixWorld(true)
      for(const side of ['right','left'])assert(mark(side).getWorldPosition(v).distanceTo(bones[side+' hand'].getWorldPosition(w))<1e-6)
      return bones['right hand'].getWorldPosition(v).clone()
    }
    // Sample the actual skinned vertices at the bench's floor. This is a
    // shallow rehearsal only: full wind-up and fall are intentionally absent.
    const floor=()=>{
      let low=Infinity
      skin.scene.traverse(o=>{
        if(!o.isSkinnedMesh)return
        for(let i=0;i<o.geometry.attributes.position.count;i++){
          o.getVertexPosition(i,v);o.localToWorld(v);low=Math.min(low,v.y)
        }
      })
      assert(low>=-.01,tier+' shared preview clipped the stage: '+low)
    }
    const idle=draw(0,false);floor()
    preview.next(0)
    assert(draw(1,false).distanceTo(idle)>.4)
    for(const t of [0,.25,.5,.65,.75,.8,.85,1,1.35,1.75,2.1]){draw(t,true);floor()}
    preview.next(0)
    assert(draw(.4,false).distanceTo(idle)>.08)
    for(const t of [0,.2,.4,.8,1.15]){draw(t,true);floor()}
    preview.next(0)
    assert(draw(0,false).distanceTo(idle)<1e-6)
    assert(!skin.has('Attack')&&!skin.has('Recover'),'the release is still a standing skin')
  }
  preview.hide();assert.equal(mark('right').parent.visible,false)
  preview.stop();skin.stop();assert(!mark('right')&&!mark('left'))
  console.log('PASS: explicit shared-motion technical preview on both Makoto tiers; paired hand markers, shallow motion floor, release unchanged')
}
// A packed copy that is lost, damaged or not a model gets one try at its plain export. An actor that
// has left, changed quality or simply loaded asks for nothing more.
{
  const serve=globalThis.fetch,name=u=>u.pathname.split('/').at(-1)
  try{
    for(const id of packedLite){
      const [one,two]=shippedFiles(id,'lite'),plain=modelFile(id,'lite'),not=gzipSync('not a model')
      const flip=async u=>{const b=await readFile(u);b[b.length-6]^=255;return new Response(b)}
      const faults={
        'part one 404':(u,n)=>n===one&&new Response('',{status:404}),'part two 404':(u,n)=>n===two&&new Response('',{status:404}),
        'part two offline':(u,n)=>{if(n===two)throw TypeError('offline')},'damaged':(u,n)=>n===two&&flip(u),
        'no model inside':(u,n)=>n===one?new Response(not.subarray(0,9)):n===two&&new Response(not.subarray(9))
      }
      const run=async(fault,after=()=>{})=>{
        gets=[];set('1');const group=new T.Group(),skin=characterModel(id,group)
        globalThis.fetch=async(input,opt)=>{
          const u=new URL(input.href??input.url??input,import.meta.url)
          if(u.protocol==='blob:')return serve(input,opt)
          const n=name(u);gets.push(n);after(n,skin)
          return await fault(u,n)||new Response(await readFile(u))
        }
        return {group,skin,ok:await skin.start()}
      }
      let r=await run(()=>null);assert(r.ok);assert.deepEqual(gets,[one,two],'a healthy copy is downloaded once');r.skin.stop()
      for(const [label,fault] of Object.entries(faults)){
        r=await run(fault);assert(r.ok,id+' keeps her stand-in: '+label);assert.equal(r.group.children.length,1)
        assert.deepEqual(gets,label==='part one 404'?[one,plain]:[one,two,plain],id+' '+label);r.skin.stop()
      }
      // Everything fails: one try each, then the stand-in as before.
      r=await run(()=>new Response('',{status:404}));assert(!r.ok);assert.deepEqual(gets,[one,plain]);r.skin.stop()
      // She leaves, or the quality changes, while the damaged part is on its way.
      r=await run(faults['part two 404'],(n,skin)=>{if(n===two)skin.stop()})
      await wait(30);assert.deepEqual(gets,[one,two],id+' left the scene');assert.equal(r.group.children.length,0)
      r=await run(faults['part two 404'],n=>{if(n===two)set('2')})
      await until(()=>r.skin.tier==='full');assert(!gets.includes(plain),id+' changed quality');r.skin.stop()
    }
  }finally{globalThis.fetch=serve}
}
function synthetic(label){const scene=new T.Group();scene.name=label;return {scene,animations:[new T.AnimationClip('Idle',1,[])]}}
// A late parse after switching back or leaving must never replace the current body.
for(const id of ['akari',...Object.keys(standingGuests)]){
  const host=new T.Group(),requests=[]
  const actor=characterModel(id,host,()=>{},()=>{},(_,tier,signal)=>new Promise((ok,bad)=>requests.push({tier,signal,ok,bad})))
  set('2')
  const first=actor.start(),full=synthetic('full')
  requests[0].ok(full);assert(await first)
  set('1');const failed=actor.refresh()
  assert.deepEqual(host.children,[full.scene])
  requests[1].bad(Error('503'));assert(!await failed)
  assert.equal(actor.scene,full.scene)
  const retry=actor.refresh()
  set('0');assert.equal(requests.length,3)
  set('2');assert(requests[2].signal.aborted)
  set('1');const newer=actor.refresh()
  requests[2].ok(synthetic('stale'));assert(!await retry)
  assert.deepEqual(host.children,[full.scene])
  requests[3].ok(synthetic('lite'));assert(await newer)
  assert.equal(actor.tier,'lite');assert.equal(host.children.length,1)
  set('2');const exit=actor.refresh()
  actor.stop();assert(requests[4].signal.aborted)
  requests[4].ok(synthetic('late'));assert(!await exit)
  assert.equal(host.children.length,0)
}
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
// The picker must wait for the first visible Akari, not just her legacy combat rig.
{
  const {createYinling}=await import('./dist/yinling.js')
  const h=createYinling(null),picker=practiceRoster(()=>h),choice=latestChoice(picker.load,picker.discard)
  const serve=globalThis.fetch,parse=T.ObjectLoader.prototype.parseImagesAsync
  const baseline=h.root.children.slice(),requests=[],start=gets.length
  let commits=0,failures=0,rigs=0,actor
  const choose=()=>choice.select('akari',f=>{commits++;actor=f.actor;actor.show()},()=>{failures++})
  const unchanged=()=>{
    assert(h.rig.visible);assert.equal(commits,0);assert.equal(h.root.children.length,baseline.length)
    baseline.forEach((o,i)=>assert.equal(h.root.children[i],o))
  }
  T.ObjectLoader.prototype.parseImagesAsync=async images=>Object.fromEntries(images.map(a=>[a.uuid,new T.Source({data:new Uint8Array(4),width:1,height:1})]))
  globalThis.fetch=async(url,opt)=>{
    if(String(url).endsWith('akari.bin')){rigs++;return new Response(readFileSync(new URL('dist/art/akari.bin',import.meta.url)))}
    if(!String(url).endsWith('Akari-Field.glb'))return serve(url,opt)
    return new Promise(resolve=>requests.push({signal:opt.signal,finish:ok=>resolve(ok?serve(url,opt):new Response('',{status:503}))}))
  }
  try{
    set('1')
    const first=choose()
    await until(()=>requests.length||commits||failures)
    unchanged();assert.equal(requests.length,1)
    requests[0].finish(false);await first
    unchanged();assert.equal(failures,1)
    const retry=choose()
    await until(()=>requests.length===2)
    unchanged();requests[1].finish(true);await retry
    assert.equal(commits,1);assert(!actor.model.visible&&!h.rig.visible)
    const live=h.root.getObjectByName('Cast akari lite')
    assert(live?.visible)
    assert.equal((await picker.load('akari')).actor,actor)
    assert(actor.retryPracticeVisual());assert.equal(h.root.getObjectByName('Cast akari lite'),live)
    set('2');await until(()=>h.root.getObjectByName('Cast akari full'))
    set('1');await until(()=>requests.length===3);requests[2].finish(true)
    await until(()=>h.root.getObjectByName('Cast akari lite'))
    actor.hide();commits=0;unchanged()
    const pending=choose()
    await until(()=>requests.length===4)
    unchanged();choice.cancel();assert(requests[3].signal.aborted)
    requests[3].finish(true);await pending
    set('2');unchanged()
    assert.equal(failures,1);assert.equal(rigs,1)
    assert.deepEqual(gets.slice(start),['Akari-Field.glb','Akari.glb','Akari-Field.glb','Akari-Field.glb'])
    // A failed Full on entry or on upgrade leaves a usable Lite. Re-selecting
    // Akari must try Full again without first tearing down that visible Lite.
    for(const initialFull of [true,false]){
      const pendingFull=[]
      let fullReads=0
      globalThis.fetch=async(url,opt)=>{
        if(String(url).endsWith('akari.bin'))return new Response(readFileSync(new URL('dist/art/akari.bin',import.meta.url)))
        if(!String(url).endsWith('Akari.glb'))return serve(url,opt)
        if(++fullReads===1)return new Response('',{status:503})
        return new Promise(resolve=>pendingFull.push(ok=>resolve(ok?serve(url,opt):new Response('',{status:503}))))
      }
      set(initialFull?'2':'1')
      await choose()
      const lite=h.root.getObjectByName('Cast akari lite')
      if(!initialFull){set('2');await wait(0)}
      assert.equal(fullReads,1);assert.equal(commits,1)
      const retained=()=>{
        assert(lite?.visible&&!actor.model.visible&&!h.rig.visible)
        assert.equal(h.root.getObjectByName('Cast akari lite'),lite)
        assert.equal(commits,1)
      }
      retained()
      for(const success of [false,true]){
        const previous=failures
        const retry=choice.select('akari',f=>{
          assert.equal(f.actor,actor);assert(actor.retryPracticeVisual());commits++
        },()=>{failures++})
        await until(()=>pendingFull.length||commits!==1||failures!==previous)
        assert.equal(pendingFull.length,1,'explicit retry must request Full')
        retained()
        pendingFull.shift()(success);await retry
        assert.equal(failures,previous+Number(!success))
        if(!success)retained()
      }
      assert.equal(commits,2);assert.equal(fullReads,3);assert(!lite.parent)
      const full=h.root.getObjectByName('Cast akari full')
      assert(full?.visible&&!actor.model.visible)
      assert.equal((await picker.load('akari')).actor,actor)
      assert(actor.retryPracticeVisual());assert.equal(fullReads,3)
      assert.equal(h.root.getObjectByName('Cast akari full'),full)
      actor.hide();commits=0;unchanged()
    }
  }finally{globalThis.fetch=serve;T.ObjectLoader.prototype.parseImagesAsync=parse}
  console.log('PASS: Akari waits for first skin, retries Lite, cancels re-entry and recovers Full after fallback or failed upgrade.')
}
// Every card a practice character can play needs a motion of its own. A missing clip used to
// fall back to Idle, and the hit landed on a figure standing still.
let played=0,lent=0
{
  loadTestRules(name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8'))
  const {G,catalog}=await import('./dist/rpg.js')
  const {practice,disciplines}=await import('./dist/practice.js')
  const {cues}=await import('./dist/duel.js')
  const {gesture,footwork}=await import('./dist/strikes.js')
  const {cardMotion,motions}=await import('./dist/card-motions.js')
  const {trainees}=await import('./dist/practice-roster.js')
  const families={sosuke:'spear',yayoi:'special',tsubaki:'whip',akari:'daggers',yae:'hammer'}
  assert.deepEqual(Object.keys(trainees).filter(k=>k!=='yinling').sort(),Object.keys(families).sort())
  const borrow=c=>Object.assign(c,{family:'daggers',form:0,heavy:false,ranged:false,pierce:false})
  const listed={weapon_spear:'gale_01',tech_spear:'gale_02',weapon_special:'clock_01',tech_special:'clock_02',
    weapon_whip:'briar_01',tech_whip:'briar_02',weapon_daggers:'twilight_01',arts_sleight_9:'sleight_10'}
  const seen={}
  for(const [who,family] of Object.entries(families)){
    const style=Object.keys(disciplines).find(k=>disciplines[k].family===family)
    const actor={family,style,freeOnly:true,...who==='akari'?{borrow}:{}},strikes=[]
    for(const [school,d] of Object.entries(disciplines))if(d.family===family)for(const id of d.cards){
      let cast
      // Some cards need a shield, moonlight or an earlier attack.
      for(const setup of [[],[0],[0,10],[1],[5]]){
        const demo=practice(G.newGame(178,'all-cards'),family,undefined,actor);demo.choose(school)
        if(setup.some(i=>!demo.dispatch({type:'play',index:i}).ok))continue
        const action={type:'play',index:demo.state.battle.hand.indexOf(id)},res=demo.dispatch(action)
        if(!res.ok)continue
        cast=cues(res.events,action,false,null,actor).filter(c=>c.kind==='strike');break
      }
      assert(cast?.length,who+' cannot play '+id);strikes.push(...cast.map(c=>({c,school})))
    }
    // 万灯 as it settles, waits and all, then every attack she could draw with it.
    const queues=[]
    if(who==='akari')for(const [school,d] of Object.entries(disciplines))for(const id of d.cards)if(id==='arts_swarm_9'||d.family!==family){
      for(const setup of [[],[0],[0,10],[1],[5]]){
        const demo=practice(G.newGame(178,'all-cards'),d.family);demo.choose(school)
        if(setup.some(i=>!demo.dispatch({type:'play',index:i}).ok))continue
        const action={type:'play',index:demo.state.battle.hand.indexOf(id)},res=demo.dispatch(action)
        if(res.ok){queues.push([id,cues(res.events,action,false,null,actor)]);break}
      }
    }
    queues.sort((a,b)=>(b[0]==='arts_swarm_9')-(a[0]==='arts_swarm_9'))
    const host=new T.Group(),skin=characterModel(who,host),took=[]
    for(const [value,tier] of [['1','lite'],['2','full']]){
      set(value);assert(await skin.start());assert.equal(skin.tier,tier)
      const joints=[],feet=[]
      skin.scene.traverse(o=>{if(o.isBone){joints.push(o);if(/^(r|l|right|left)_?foot$/i.test(o.name))feet.push(o)}})
      const local=()=>joints.map(b=>b.quaternion.clone())
      const furthest=(a,b)=>a.reduce((n,q,i)=>Math.max(n,q.angleTo(b[i])),0)
      const ankle=()=>{host.updateMatrixWorld(true);return Math.min(...feet.map(b=>b.matrixWorld.elements[13]))}
      const {grip,soles}=motions[who];let clock=5
      skin.play(clock,null,grip,soles);const floor=ankle();assert.equal(feet.length,2)
      // Leaving a battle halfway through a change of pose must not leave anything behind.
      const clean=()=>{skin.sample('Idle',2);host.updateMatrixWorld(true);return joints.map(b=>b.matrixWorld.elements.slice())}
      const midway=Object.values(motions[who].clips||{})[0]||'Crush',untouched=clean();skin.play(clock,null,grip,soles)
      skin.play(clock+.1,[midway,.3],grip,soles);skin.play(clock+.15,[midway,.35],grip,soles)
      for(const [i,m] of clean().entries())for(const [k,v] of m.entries())assert(Math.abs(v-untouched[i][k])<1e-5,who+' '+joints[i].name)
      const names=[]
      for(const {c,school} of strikes){
        const id=c.artId||c.id,label=who+' '+tier+' '+id,at=age=>cardMotion(who,{id,move:c.move,magic:c.magic,age,span:c.span,hits:c.hits},skin.has)
        const beats=c.magic?[c.impact]:[...new Set(c.hits.map(h=>h.at))]
        for(const [k,age] of beats.entries()){
          const take=at(age);assert(take,label+' stands still');assert.notEqual(take[0],'Idle',label);assert(skin.has(take[0]),label)
          names.push([school,id,k,take[0],+take[1].toFixed(4)])
        }
        const first=at(beats[0]);if(listed[id]&&!c.magic){assert.equal(first[0],listed[id],label);seen[id]=true}
        // Play it on screen: away from the idle at the hit, no boot under the floor, and all
        // the way back afterwards without a jump.
        skin.play(clock+=1,null,grip,soles);const still=local();let before=still,step=0
        for(let age=0;age<=c.span+.22;age+=1/60){
          skin.play(clock+age,age<=c.span?at(age):null,grip,soles)
          if(c.magic)assert(ankle()>floor-.01,label+' sinks at '+age.toFixed(2))
          if(age>c.span){const now=local();step=Math.max(step,furthest(before,now));before=now}else before=local()
          if(Math.abs(age-beats[0])<1/120)assert(furthest(still,before)>.2,label+' does not leave the idle')
        }
        assert(step<.6,label+' snaps home: '+step.toFixed(2))
        played++
      }
      if(who==='tsubaki'){
        // Move the target off the authored line. Check the visible rig at each
        // direct hit and give the uncorrected pose back to the mixer afterwards.
        const guide=guideWhip(skin),tip=skin.scene.getObjectByName('Lash160'),mark=new T.Vector3(.25,1.18,2.73)
        const at=n=>skin.scene.getObjectByName(n).getWorldPosition(new T.Vector3())
        let direct=0
        for(const {c} of strikes){
          const play=age=>{
            const card={...c,id:c.artId||c.id,age}
            guide.play(clock+age,guide.sample(card,cardMotion(who,card,skin.has)))
          }
          guide.play(clock+=1,null);play(0)
          for(const h of c.hits)if(!h.follow&&h.type==='damage'){
            play(h.at)
            const rest=tip.position.clone(),pose=local(),label=tier+' '+c.id+' at '+h.at
            guide.aim(mark)
            assert(at('Lash160').distanceTo(mark)<.0005,label)
            const reach=at('RightHand').distanceTo(at('RightArm'))
            assert(reach>.40&&reach<.535,label+' casting elbow must extend without locking')
            if(c.id==='weapon_whip')assert(at('RightArm').z-at('LeftArm').z>.06,label+' missing shoulder turn')
            assert(at('LeftHand').distanceTo(at('LeftArm'))>.28,label+' support hand folded into shoulder')
            assert(Math.abs(at('Lash2').distanceTo(at('Lash3'))-.02381)<.002,label+' detached ferrule')
            checkWhipGrip(at,label)
            guide.restore();assert(tip.position.equals(rest))
            assert(joints.every((b,i)=>b.quaternion.equals(pose[i])),label+' pose leaked into mixer')
            direct++
          }
          if(c.id==='arts_coil_5'){
            play(c.impact+.28);guide.aim(mark)
            checkWhipGrip(at,tier+' Coil recovery')
            if(tier==='lite'){
              // Each hexagonal ring has a duplicated seam. Measure the
              // rendered braid between ring centres, including the loops.
              skin.scene.updateMatrixWorld(true)
              const lash=skin.scene.getObjectByName('Kaeritoge_Lash')
              const centre=i=>lash.getVertexPosition(i,new T.Vector3()).lerp(lash.getVertexPosition(i+3,new T.Vector3()),.5)
              let length=0,prev=centre(0)
              for(let i=7;i<lash.geometry.attributes.position.count;i+=7){
                const next=centre(i);length+=prev.distanceTo(next);prev=next
              }
              assert(Math.abs(length-3.81)<.07,'Lite braid length on recovery '+length)
            }
            guide.restore()
            // The two turns in the left palm stay put on the catch. The
            // right forearm should reach forward, not point upward with the
            // wrist folded down to retain the angle of the rigid handle.
            play(c.impact+.42)
            const held=['LeftHand','Lash67','Lash116','Lash160'],saved=held.map(at)
            const axis=at('Lash2').sub(at('Lash0')).normalize()
            guide.aim(mark)
            const wrist=at('RightHand'),fore=wrist.clone().sub(at('RightElbow')).normalize()
            assert(fore.y<.50&&fore.z>.65,tier+' Coil catch: lead forward with the forearm')
            assert(axis.distanceTo(at('Lash2').sub(at('Lash0')).normalize())<1e-4,tier+' twisted the grip')
            assert(held.every((n,i)=>at(n).distanceTo(saved[i])<.0005),tier+' moved the catching hand, its turns or the tip')
            checkWhipGrip(at,tier+' Coil closed-palm recovery')
            guide.restore()
          }
          if(c.id==='arts_briar_7'||c.id==='arts_coil_9'){
            play(c.span)
            const caught=tip.position.clone()
            skin.sample(cardMotion(who,{...c,age:0},skin.has)[0],0,1)
            assert(tip.position.distanceTo(caught)<1e-5,tier+' unfinished catch '+c.id)
          }
          clock+=c.span
        }
        // Single-card fixtures give Coil seven contacts and Storm one.
        assert.equal(direct,29)
      }
      // 万灯 deals her attacks of every other school.
      if(who==='akari')for(const id of Object.keys(catalog.cards)){
        const take=cardMotion(who,{id,move:catalog.cards[id].move?.kind||'cleave',age:.254,span:.6,hits:[{at:.254}]},skin.has)
        assert(take&&skin.has(take[0]),'朱里 borrows '+id)
      }
      // The ankle can keep its height while the toe goes through the floor. Look at the boots.
      if(queues.length){
        host.position.y=0;skin.play(clock+=1,null,grip,soles);host.updateMatrixWorld(true)
        const boots=[],v=new T.Vector3()
        skin.scene.traverse(m=>{
          if(!m.isSkinnedMesh)return
          const {position,skinIndex,skinWeight}=m.geometry.attributes,ids=feet.map(b=>m.skeleton.bones.indexOf(b))
          for(let i=0;i<position.count;i++){
            let w=0;for(let k=0;k<4;k++)if(ids.includes(skinIndex.getComponent(i,k)))w+=skinWeight.getComponent(i,k)
            if(w>.6&&m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).y<.05)boots.push([m,i])
          }
        })
        const low=(some=boots)=>{
          host.updateMatrixWorld(true);let y=Infinity
          for(const [m,i] of some)y=Math.min(y,m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld).y)
          return y
        }
        assert(boots.length>400);const rest=low(),some=boots.filter((_,i)=>i%Math.ceil(boots.length/400)===0),tried=new Set(),landings=[]
        for(const [id,queue] of queues)for(const c of queue){
          const strike=c.kind==='strike',beats=strike?c.hits.map(h=>+h.at.toFixed(3)):[]
          if(id!=='arts_swarm_9'){
            const key=[c.move,c.magic,c.span.toFixed(3),beats].join()
            if(!strike||tried.has(key))continue
            tried.add(key);skin.play(clock+=1,null,grip,soles)
          }
          for(let age=0;age<=c.span;age+=1/60){
            const lift=strike&&!c.magic?footwork(c,age,gesture(c,age)).lift:0;host.position.y=lift
            skin.play(clock+=1/60,strike?cardMotion(who,{id:c.artId||c.id,move:c.move,magic:c.magic,age,span:c.span,hits:c.hits,lands:c.lands},skin.has):null,grip,soles)
            const y=low(some)-rest
            assert(y>-.01,who+' '+tier+' '+id+' > '+(c.artId||c.id)+' boot '+(-y*100).toFixed(1)+' cm under the floor at '+age.toFixed(3))
          }
          if(id==='arts_swarm_9'&&strike)landings.push(c.id)
        }
        for(const id of ['arts_zenith_2','arts_geode_9','arts_lastlight_9'])assert(landings.includes(id),'seed 178 no longer lends '+id)
        assert(tried.size>20);lent=tried.size;host.position.y=0
      }
      took.push(names)
    }
    assert.deepEqual(took[0],took[1],who+' differs between the tiers')
    if(who==='yae')for(const school of ['forge','bells','geode'])
      assert(new Set(took[0].filter(n=>n[0]===school).map(n=>n[3])).size===3,'八重 '+school+' repeats one swing')
    skin.stop()
  }
  assert.deepEqual(Object.keys(seen).sort(),Object.keys(listed).sort())
}
// A new practice match can start during the previous hit. Retain the downloaded rig, never the hit clock.
{
  const {G}=await import('./dist/rpg.js'),{practice}=await import('./dist/practice.js')
  const {createDuel}=await import('./dist/duel.js'),{createYinling}=await import('./dist/yinling.js')
  const campaign={state:G.newGame(50,'all-cards')},round=practice(campaign.state,'greatsword')
  const scene=new T.Scene(),hero=createYinling(null),noop=()=>{}
  scene.add(hero.root)
  const duel=createDuel({trip:campaign,scene,hero,tex,camera:new T.PerspectiveCamera(46,1.62,.035,180),
    world:{stages:[172,268]},lights:{sky:{material:{uniforms:{stage:{value:0}}}}},motion:{checked:true},audio:{effect:noop}})
  let time=0,damage=0
  const tick=()=>duel.update(time+=1/60,1/60)
  const hud=new Proxy({hit(h){if(h.type==='damage')damage+=h.hp}},{get:(o,k)=>o[k]??noop})
  async function restart(phase=0){
    const {prepared,ready}=duel.prepareGarden()
    assert(await ready)
    if(duel.active)duel.close('lord_6')
    round.match('lord_6','infinite',phase)
    duel.begin(hud,round,prepared)
    duel.skip()
  }
  set('1')
  const count=()=>gets.filter(n=>n==='Qiangwei-Field.glb').length,prior=count()
  await restart()
  const model=scene.getObjectByName('Cast lord_6 lite'),root=model.parent
  const joints=[root,...['Origin','Head','Stem','LeftHand','RightHand'].map(k=>model.getObjectByName(k))]
  const pose=()=>joints.flatMap(o=>[...o.position.toArray(),...o.quaternion.toArray()])
  const fresh=Array.from({length:300},()=>{tick();return pose()})
  const attack={type:'play',index:0},result=round.dispatch(attack)
  assert(result.ok&&result.events.some(e=>e.id==='weapon_greatsword'))
  duel.run(result.events,attack)
  for(let i=0;!damage&&i<180;i++)tick()
  assert(damage>0)
  const resolved=damage
  for(let i=0;i<8;i++)tick()
  assert(Math.abs(root.rotation.x)+Math.abs(root.rotation.z)>1e-4,'retry inside knockback')
  await restart()
  assert.equal(scene.getObjectByName('Cast lord_6 lite'),model)
  for(const frame of fresh){tick();assert.deepEqual(pose(),frame,'rematch starts from a fresh pose')}
  assert.equal(damage,resolved,'no stale hit after restarting')
  await restart(2);tick()
  assert.equal(round.startPhase,2)
  assert.equal(count(),prior+1)
  duel.close('mob_0_2')
  round.match('mob_0_2','infinite',0)
  duel.begin(hud,round);tick()
  assert(!root.parent&&!model.parent)
  duel.close()
  assert(!scene.getObjectByName('Cast lord_6 lite'))
}
// Fujino's idle must fit the spheres that let the view, the shadow and the wet ground skip her, in both
// tiers. They keep their centres, which sort the draws, and an assist is never culled by them.
{
  const {gunzipSync,gzipSync}=await import('node:zlib')
  const [{fujino},{createYinling}]=await Promise.all([import('./dist/fujino.js'),import('./dist/yinling.js')])
  const d=JSON.parse(gunzipSync(readFileSync(new URL('./dist/art/awakening/fujino.bin',import.meta.url))))
  delete d.images;delete d.textures;for(const m of d.materials)for(const k in m)if(/map$/i.test(k))delete m[k]
  const field=gzipSync(JSON.stringify(d)),models=fetch
  globalThis.fetch=async(url,o)=>String(url).endsWith('fujino.bin')?new Response(field):models(url,o)
  const post={id:0,x:0,h:0,z:0},eye=new T.PerspectiveCamera(),hero=createYinling(),v=new T.Vector3()
  for(const tier of ['1','2']){
    set(tier)
    const layer=new T.Group(),guide=fujino(layer,{hidden:true,style:{setProperty(){}}}),meshes=[]
    const step=dt=>{guide.update(post,false,{x:3,y:0,z:0},eye,dt);layer.updateMatrixWorld(true)}
    step(0);await until(()=>layer.children[0]?.children.some(o=>o.name.startsWith('Cast ')))
    layer.children[0].children.find(o=>o.name.startsWith('Cast ')).traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
    step(.1);assert(meshes.length&&meshes.every(o=>!o.frustumCulled),'not measured before her first frame')
    for(const o of meshes)o.computeBoundingSphere() // three.js does this when it first sorts her
    const centres=meshes.map(o=>o.boundingSphere.center.clone())
    let room=Infinity
    for(let k=0;k<24;k++){
      step(.73)
      for(const o of meshes)for(let i=k%7;i<o.geometry.attributes.position.count;i+=7)
        room=Math.min(room,o.boundingSphere.radius-o.getVertexPosition(i,v).distanceTo(o.boundingSphere.center))
    }
    assert(room>.1,'idle leaves its sphere: '+room)
    assert(meshes.every((o,i)=>o.frustumCulled&&o.boundingSphere.center.equals(centres[i])))
    // Reuse the real field body, including its measured idle spheres, as the
    // opening film does. The film must render her, not just the enemy, and
    // return every mesh's original render state to the field.
    const {lionOath}=await import('./dist/fujino/film.js')
    const host=new T.Group(),opponent=characterModel('court_ember',host)
    await opponent.start();assert(opponent.scene)
    const actor=guide.skin.scene,options=meshes.map(o=>[o.material,o.frustumCulled])
    const owner=actor.parent,serve=globalThis.fetch,load=T.TextureLoader.prototype.loadAsync
    let target=null,viewport=new T.Vector4(0,0,960,540),seen=0,fail=false,sample
    const renderer={
      localClippingEnabled:false,shadowMap:{needsUpdate:false},
      getSize:v=>v.set(960,540),getPixelRatio:()=>1,
      getRenderTarget:()=>target,setRenderTarget:v=>{target=v},
      getViewport:v=>v.copy(viewport),setViewport:(...v)=>{if(v.length===1)viewport.copy(v[0]);else viewport.set(...v)},
      render(scene,camera){
        if(!scene.isScene)return
        if(fail)throw Error('test film draw interruption')
        scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)
        const head=actor.getObjectByName('head'),lion=scene.getObjectByName('GoldenLion')
        const spirit=lion.children[0].material.uniforms,mark=scene.getObjectByName('Roar')
        const point=head.getWorldPosition(new T.Vector3())
        sample={
          distance:point.distanceTo(camera.position),
          camera:[camera.fov,...camera.matrixWorld.elements],
          root:actor.matrixWorld.elements[13],grip:actor.getObjectByName('Lionheart').matrixWorld.elements[13],
          hand:actor.getObjectByName('left_hand').getWorldPosition(new T.Vector3()),
          foeY:opponent.scene.matrixWorld.elements[13],foeZ:opponent.scene.matrixWorld.elements[14],
          tip:new T.Vector3(0,-1.3498,0).applyMatrix4(actor.getObjectByName('Lionheart').matrixWorld),
          size:lion.visible?lion.scale.x:0,position:lion.position.clone(),
          plane:scene.getObjectByName('Airwall').parent.position.z,
          jaw:spirit.jaw.value,decay:spirit.release.value,
          roar:mark.visible,etch:mark.children[0].material.uniforms.release.value
        }
        point.project(camera)
        const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
        if(Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1){
          seen++
          assert(actor.visible&&meshes.some(o=>o.visible&&(!o.frustumCulled||frustum.intersectsObject(o))),'film culled the entire character in frame')
        }
        assert(meshes.every(o=>!o.frustumCulled),'film reuses the field idle bounds during an attack')
      },
      renderLists:{get:()=>({init(){},finish(){}})}
    }
    globalThis.fetch=(u,o)=>String(u).endsWith('/fujino-oath.bin')?
      Promise.resolve(new Response(readFileSync(new URL('./dist/art/fujino-oath.bin',import.meta.url)))):serve(u,o)
    T.TextureLoader.prototype.loadAsync=async()=>new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
    let shot
    function restored(){
      assert.equal(actor.parent,owner);assert.equal(opponent.scene.parent,host)
      assert(meshes.every((o,i)=>o.material===options[i][0]&&o.frustumCulled===options[i][1]))
      assert.equal(renderer.localClippingEnabled,false);assert.equal(renderer.shadowMap.needsUpdate,false)
      assert.equal(target,null)
    }
    try{
      shot=await lionOath(renderer,new AbortController().signal,opponent)
      const draw=t=>{assert(shot.draw(guide.skin,t,false));restored();return sample}
      for(const frame of [0,60,90,150,300,450,570,750])draw(frame/60)
      const [open,drop,turn,slam,toss,first,second,strike]=shot.impacts
      const [,,,,wall,openJaw,bite,fadeOut,wide,raise,plant,snap,touch,fang,brow,etched,end]=shot.closing
      for(const [up,down] of [[open,drop],[turn,slam]]){
        assert(draw((up+down)/2).foeY>.6&&draw(down).foeY>.3&&draw(down+.12).foeY<.02)
      }
      assert(draw(toss+.35).foeY>1.3,'cut to the charge at the top of the launch')
      const a=draw(first),b=draw(second),wind=draw(strike-.1),hit=draw(strike)
      for(const pose of [a,b,hit]){
        assert(pose.foeY>.35&&Math.abs(pose.root)<.01&&pose.tip.y>pose.grip+.32,'grounded swing into an airborne target')
      }
      assert(a.size>0&&a.size<b.size&&a.position.z<b.position.z&&wind.position.z<hit.position.z)
      const send=draw(strike+1/60)
      assert(send.tip.distanceTo(hit.tip)>.4&&send.foeZ>hit.foeZ+.05&&send.foeY>hit.foeY+.05,'launch on the next frame')
      for(let i=Math.round(strike*60);i<=Math.round(wall*60);i++){
        const pass=draw(i/60)
        assert(pass.distance>3&&pass.size>0&&Math.abs(pass.position.z-pass.foeZ)<1.6,'escort the target to the wall')
      }
      const crash=draw(wall),jaws=draw(openJaw),shut=draw(bite),ash=draw(fadeOut)
      assert(crash.position.z===crash.plane&&crash.plane>hit.position.z+13)
      assert(crash.jaw<.5&&jaws.jaw>1.5&&shut.jaw<-.45&&!shut.decay,'bite after the target is pinned')
      assert(jaws.foeZ===crash.foeZ&&shut.foeZ===crash.foeZ&&ash.decay>.5&&!draw(wide).size)
      const raised=draw(raise),planted=draw(plant),lift=draw(snap),lock=draw(touch)
      assert(raised.tip.y>.2&&planted.tip.y<0&&planted.tip.distanceTo(lock.tip)<.002,'plant the blade before the salute')
      assert(planted.hand.y<lift.hand.y&&!lift.roar&&lock.roar&&lift.hand.distanceTo(lock.hand)>.05)
      const teeth=draw(fang),eyes=draw(brow),finish=draw(etched)
      assert(lock.etch<.05&&teeth.etch>.3&&teeth.etch<eyes.etch&&finish.etch===1,'the lion is etched behind the pinned target')
      assert.deepEqual({...lock,etch:finish.etch},finish,'hold the pose through the wall imprint')
      assert.deepEqual(draw(end),finish,'cut on the completed imprint')
      assert(!shot.draw(guide.skin,end+1/60,false))
      assert(seen>0)
      fail=true
      assert.throws(()=>shot.draw(guide.skin,plant,false),/test film draw interruption/)
      restored()
    }finally{
      shot?.dispose();globalThis.fetch=serve;T.TextureLoader.prototype.loadAsync=load
      opponent.stop()
    }
    // Restore the field sample before the pre-existing ordinary assist test.
    step(0)
    guide.assist(hero,new T.Vector3(2,0,0),1.5,{entry:1,kind:'assist',hits:[]},0,0)
    assert(meshes.every(o=>!o.frustumCulled))
    layer.children[0].removeFromParent()
  }
  // Exercise the resident, not just a generic skin. Leaving its post must not fetch Full,
  // dispose Lite, or make a late body revive a district that has been removed.
  set('1')
  const layer=new T.Group(),guide=fujino(layer,{hidden:true,style:{setProperty(){}}}),player={x:3,y:0,z:0}
  const step=(room,walk=true)=>guide.update(room,false,player,eye,0,walk)
  const cast=tier=>guide.stand.getObjectByName('Cast fujino '+tier)
  const full='Fujino.glb',requested=()=>gets.filter(p=>p===full).length
  await guide.arrive();step(post)
  const lite=cast('lite'),prior=requested()
  assert(lite&&guide.ready&&guide.dressed&&guide.stand.visible)
  step(null);set('2');set('0');set('2')
  assert(!guide.stand.visible);assert.equal(cast('lite'),lite);assert.equal(requested(),prior,'no off-room Full')
  step(post);step(post);assert.equal(requested(),prior+1,'one visible return request')
  assert.equal(cast('lite'),lite,'keep the old body until the replacement arrives')
  await guide.arrive();assert(cast('full'));assert(!lite.parent)
  set('1');await guide.arrive();assert(cast('lite'),'the opening cut waits for the new field body')
  set('2');await guide.arrive();assert(cast('full'),'the opening cut joins the current upgrade')
  step(null);set('1');assert(!cast('full'),'release Full immediately even off-room')
  await until(()=>cast('lite'))
  // A queued support can be prepared outside her room; temporary null posts during
  // the duel must not park her again. An upgrade failure leaves the same Lite skin.
  const fallback=cast('lite'),serve=globalThis.fetch
  let misses=0
  globalThis.fetch=async(u,o)=>String(u).endsWith('/'+full)?(++misses,new Response('',{status:503})):serve(u,o)
  set('2');assert.equal(misses,0)
  guide.prepare();step(null,false);await guide.arrive();assert.equal(misses,1);assert.equal(cast('lite'),fallback)
  set('1');set('2');await guide.arrive();assert.equal(misses,2,'queued support follows the live preset')
  guide.assist(hero,new T.Vector3(2,0,0),1.5,{entry:1,kind:'assist',hits:[]},0,0)
  assert(guide.stand.visible&&guide.ready&&cast('lite')===fallback)
  globalThis.fetch=serve
  guide.stand.removeFromParent();assert(!guide.ready&&!guide.dressed)
  const disposed=requested();set('1');set('2');assert.equal(requested(),disposed)
  step(null,false);await guide.arrive()
  assert(cast('full')&&!guide.stand.visible,'opening preload still dresses the offscreen guide')
  guide.stand.removeFromParent()
  // A training duel parks the *field* rig, never the selected training avatar.
  // A field Full already in flight still belongs to this rig when it returns.
  for(const path of ['deferred','inflight','503','downgrade']){
    set('1');await guide.arrive();step(post)
    const original=cast('lite');let calls=0,release,signal
    assert(original)
    const hold=new Promise(r=>{release=r})
    globalThis.fetch=async(u,o)=>{
      if(String(u).endsWith('/'+full)){
        calls++;signal=o.signal
        if(path!=='deferred'&&calls===1){
          await hold
          if(path==='503')return new Response('',{status:503})
        }
      }
      return serve(u,o)
    }
    if(path!=='deferred'){set('2');assert.equal(calls,1)}
    let arena
    if(path==='deferred'){
      // Exercise begin() too: leaving the field for the real disposable round is
      // what must park her; simply calling the resident hook would miss broken wiring.
      const {practice}=await import('./dist/practice.js'),{G}=await import('./dist/rpg.js'),{createDuel}=await import('./dist/duel.js')
      const campaign={state:G.newGame(178,'all-cards')},round=practice(campaign.state),scene=new T.Scene(),noop=()=>{}
      round.match('mob_1_0')
      arena=createDuel({trip:campaign,scene,hero,guide,camera:eye,distance:{valueAsNumber:1.62},world:{stages:[172,268]},
        lights:{sky:{material:{uniforms:{stage:{value:0}}}}},motion:{checked:false},audio:{effect:noop},
        tex:new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})})
      arena.begin(new Proxy({},{get:()=>noop}),round)
    }else guide.parkForPractice()
    step(null,false)
    if(path==='deferred'){
      set('2');assert.equal(calls,0);assert.equal(cast('lite'),original)
    }else{
      if(path==='downgrade'){set('1');assert(signal.aborted);set('2')}
      release()
      if(path==='inflight')await until(()=>cast('full'))
      else{
        // Drain the failed/aborted promise before the post becomes visible.
        await new Promise(r=>setImmediate(r))
        assert.equal(cast('lite'),original)
      }
      assert.equal(calls,1,'no second hidden request')
    }
    arena?.close()
    step(post);step(post);await guide.arrive();await until(()=>cast('full'))
    assert(guide.stand.visible&&!original.parent)
    assert.equal(calls,['503','downgrade'].includes(path)?2:1,path+' request count')
    globalThis.fetch=serve;guide.stand.removeFromParent()
  }
  globalThis.fetch=models
}
console.log('PASS: '+Object.keys(sizes).length+' real lightweight/full pairs, '+images+' embedded texture reads, actual opponent + three new training guests, switching, stale responses, failures and disposal; '+played/2+' practice card motions and '+lent+' borrowed attacks in each tier.')

