import * as T from './vendor/three.js'
import {createYinling,strideClock} from './yinling.js'
import {loadFieldModel} from './character-assets.js'

// The two immutable exports are also stored under design/characters/yinling/model.
// The playable build serves only dist/. Load field once, and near only on explicit close-ups.
const urls={field:new URL('./art/yinling/Yinling-Field.glb',import.meta.url),
  near:new URL('./art/yinling/Yinling.glb',import.meta.url)}
// The title waits for the field export and the host sends .glb uncompressed. This lossless gzip of it,
// written by prepare-character-assets.mjs, is a megabyte smaller. If it is lost, damaged or not a model,
// the .glb gets one try.
const fieldClips=['Idle','Walk','Run','Katana','Glimpse']
const fieldBones=['head','pelvis','spine','nape',...['right','left'].flatMap(side=>['thigh','shin','foot','knee arc','elbow arc','elbow'].map(name=>side+' '+name))]
const fieldModel=(GLTFLoader,load)=>loadFieldModel(GLTFLoader,load,fieldClips,fieldBones)
async function readPacked(GLTFLoader){
  if(typeof DecompressionStream==='undefined')return
  try{
    const res=await fetch(new URL('./art/yinling/Yinling-Field.glb.gz.1',import.meta.url))
    if(res.ok){
      const data=await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
      return await fieldModel(GLTFLoader,loader=>loader.parseAsync(data,''))
    }
  }catch{}
}
export async function readYinling(detail='field'){
  const {GLTFLoader}=await import('./vendor/GLTFLoader.js')
  const packed=detail==='field'&&await readPacked(GLTFLoader)
  // The roster keeps the field asset. Keep its rig and clips, not the parser and its source buffers.
  const {scene,animations}=packed||await(detail==='field'?fieldModel(GLTFLoader,loader=>loader.loadAsync(urls[detail].href)):new GLTFLoader().loadAsync(urls[detail].href))
  return {scene,animations}
}
const nameOf=o=>o.userData.name||o.name
const {clamp,lerp}=T.MathUtils, smooth=T.MathUtils.smoothstep
const yAxis=new T.Vector3(0,1,0)
const armName=/^(left|right) (arm|elbow|elbow arc|hand)$/
// Hair, its ribbons and the locks over her shoulders. They keep the standing shape
// while she moves, so walk and run do not animate them.
export const hairName=/^(nape|hair|ends|lock\.\d|(left|right) (curls|lock\.\d|wisp|ribbon|fringe|sidelock))$/

// The export batches skin and clothing by material, not by arm. An index-only
// first-person pass retains both moving arms without putting the face in front
// of the camera. Skin, morphs and GPU vertex buffers remain shared.
function armSection(mesh){
  const geo=mesh.geometry,idx=geo.index
  const joints=geo.attributes.skinIndex,weights=geo.attributes.skinWeight
  const enabled=mesh.skeleton.bones.map(b=>armName.test(nameOf(b)))
  const arms=new Uint8Array(joints.count)
  for(let i=0;i<arms.length;i++){
    let w=0
    for(let j=0;j<4;j++)if(enabled[joints.getComponent(i,j)])w+=weights.getComponent(i,j)
    arms[i]=w>=.62
  }
  const tris=[]
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2)
    if(arms[a]&&arms[b]&&arms[c])tris.push(a,b,c)
  }
  if(!tris.length)return
  const part=new T.BufferGeometry()
  for(const [key,attr] of Object.entries(geo.attributes))part.setAttribute(key,attr)
  part.morphAttributes=geo.morphAttributes;part.morphTargetsRelative=geo.morphTargetsRelative
  part.setIndex(tris)
  const hands=new T.SkinnedMesh(part,mesh.material)
  hands.name='View arms '+nameOf(mesh);hands.userData.firstPersonOnly=true
  hands.bind(mesh.skeleton,mesh.bindMatrix)
  hands.morphTargetInfluences=mesh.morphTargetInfluences
  hands.receiveShadow=true;hands.frustumCulled=false;hands.visible=false
  return hands
}

function modelView(asset,driver){
  const obj=asset.scene, mixer=new T.AnimationMixer(obj),bones=new Map(),body=[],eyes=[],arms=[],links=[]
  const control=new Map()
  driver.rig.traverse(o=>{if(o.isBone&&!control.has(o.name))control.set(o.name,o)})
  obj.traverse(o=>{
    if(o.isBone){
      const name=nameOf(o);bones.set(name,o)
      if(control.has(name))links.push([o,control.get(name)])
    }
    if(!o.isMesh)return
    // Its baked preview sword is not the equipped game weapon.
    if(nameOf(o)==='Steel'||nameOf(o)==='Hilt'){o.visible=false;return}
    o.frustumCulled=false;o.castShadow=!o.material.transparent;o.receiveShadow=true;o.layers.enable(2)
    body.push(o)
    if(o.morphTargetInfluences)eyes.push(o)
  })
  // A deep wrist bend can fold the wide sleeve through itself. Share the rig
  // except for the two clothing transforms, keeping skin and grips on the hands.
  const cloth=body[0].skeleton.clone()
  const cuffs=['left','right'].map(side=>{
    const hand=bones.get(side+' hand'),cuff=new T.Object3D()
    hand.add(cuff)
    cloth.bones[cloth.bones.indexOf(hand)]=cuff
    return cuff
  })
  for(const mesh of body){
    const hand=armSection(mesh)
    if(['Sleeve','Leather','Linen','Enamel'].includes(nameOf(mesh))){
      mesh.skeleton=cloth
      if(hand)hand.skeleton=cloth
    }
    if(hand){mesh.parent.add(hand);arms.push(hand)}
  }
  function fitCuffs(){
    for(const cuff of cuffs){
      const q=cuff.parent.quaternion,angle=2*Math.acos(Math.min(1,Math.abs(q.w)))
      // Let the opening follow a deep palm bend about local X, but keep the
      // twist limit and ease back before the rotation axis flips at 180°.
      const flex=smooth(q.x*q.x-q.y*q.y-q.z*q.z,.5,.65)
      const bend=flex*(1-smooth(angle,3*Math.PI/4,5*Math.PI/6))
      const limit=Math.min(Math.PI/3+bend*Math.PI/6,3*(Math.PI-angle))
      cuff.quaternion.identity()
      if(angle>limit)cuff.quaternion.slerp(q,1-limit/angle).invert()
      // Bring the pivot closer to the wrist as the palm folds into the cuff.
      const depth=lerp(.028,.021,bend)
      cuff.position.set(0,depth,0).applyQuaternion(cuff.quaternion)
      cuff.position.y-=depth
    }
  }
  const hair=new Set([...bones].filter(([name])=>hairName.test(name)).map(([,bone])=>bone.name))
  const part=(clip,name,wanted)=>new T.AnimationClip(name,clip.duration,
    clip.tracks.filter(k=>hair.has(T.PropertyBinding.parseTrackName(k.name).nodeName)===wanted))
  const clips=new Map()
  for(const clip of asset.animations){
    const moving=/^(Idle|Walk|Run)$/.test(clip.name)
    clips.set(clip.name,mixer.clipAction(moving?part(clip,clip.name,false):clip))
    if(clip.name==='Idle')clips.set('Hair',mixer.clipAction(part(clip,'Hair',true)))
  }
  for(const required of ['Idle','Walk','Run','Katana','Glimpse'])if(!clips.has(required))throw Error('Missing Yinling clip '+required)
  for(const c of clips.values()){c.play();c.paused=true;c.weight=0}
  const head=bones.get('head'),hips=bones.get('pelvis'),ctrlHips=control.get('pelvis')
  const feet=['right','left'].map(side=>bones.get(side+' foot'))
  const dq=new T.Quaternion(),lean=new T.Quaternion(),p=new T.Vector3(),up=new T.Vector3(),inverse=new T.Matrix4()
  const thighs=['right','left'].map(side=>{const bone=bones.get(side+' thigh');return [bone,bone.position.clone()]})
  const solePad=new T.Vector3(),inverseHip=new T.Quaternion()
  let bootsRaised=false
  // The Blender boot's visible outsole is 3 mm deeper than the solver shoe.
  // Adjust only the visible leg chains; pelvis, camera and the two grips stay exact.
  function registerBoots(enabled){
    if(!enabled&&!bootsRaised)return
    solePad.set(0,enabled?.003:0,0).applyQuaternion(inverseHip.copy(hips.quaternion).invert())
    for(const [thigh,rest] of thighs)thigh.position.copy(rest).add(solePad)
    bootsRaised=!!enabled
  }
  const legs=links.filter(([to])=>/ (thigh|shin|foot)$/.test(nameOf(to))),spine=bones.get('spine')
  const arcs=[]
  for(const side of ['right','left']){
    arcs.push([bones.get(side+' knee arc'),bones.get(side+' shin')],[bones.get(side+' elbow arc'),bones.get(side+' elbow')])
  }
  // Running tips her back forward under a level head. Tip the fixed hair with it, by one
  // constant angle, so that its ends clear her back.
  const nape=bones.get('nape'),tuck=new T.Quaternion()
  function sample(weights,run=0){
    nape.quaternion.premultiply(tuck.invert())
    for(const [name,a] of clips){
      const pair=weights[name]
      a.weight=pair?pair[0]:0
      if(pair)a.time=((pair[1]%1+1)%1)*a.getClip().duration
    }
    mixer.update(0)
    nape.quaternion.premultiply(tuck.setFromAxisAngle(up.set(1,0,0),.2*run))
  }
  // Apply offsets to the export's authored rest translations, not the old head
  // and hair pivots. Both rigs use the same axes; only the game solver uses cm.
  function fromSolver(kata=false){
    hips.position.copy(ctrlHips.position).multiplyScalar(.01)
    for(const [to,from] of links)to.quaternion.copy(from.quaternion)
    fitCuffs()
    registerBoots(kata)
    for(const [arc,joint] of arcs)arc.quaternion.identity().slerp(joint.quaternion,.5)
  }
  function morph(mesh,key,value){
    const i=mesh.morphTargetDictionary?.[key]
    if(i!==undefined)mesh.morphTargetInfluences[i]=value
  }
  function feetOffset(){
    // Calibrated contact points of the approved boot in the ankle's frame (m).
    // Evaluate after mixing: a single correction serves walk/run and transitions.
    obj.updateWorldMatrix(true,true)
    inverse.copy(obj.matrixWorld).invert()
    let low=Infinity
    for(const foot of feet){
      for(const f of [[0,-.11,-.017],[0,-.106,.218]]){
        p.fromArray(f).applyMatrix4(foot.matrixWorld).applyMatrix4(inverse)
        low=Math.min(low,p.y)
      }
    }
    hips.position.y-=clamp(low,-.075,.075)
  }
  function gait(t,phase,move,run,tilt,look,turn,stairs,glimpse){
    registerBoots(false)
    // A short quick step needs a smaller arm swing than a level sprint.
    run*=1-.4*stairs
    const glance=(1-move)*glimpse
    sample({Idle:[(1-move)*(1-glimpse),t/3],Walk:[move*(1-run),phase],
      Run:[move*run,phase],Glimpse:[glance,t/4],Hair:[1-glance,t/3]},move*run)
    fitCuffs()
    if(stairs<1)feetOffset()
    if(stairs){
      // The clip and the stair solver share one stride clock, so the pelvis and
      // both legs can cross over gradually. The arms and cloth stay on the clip.
      hips.position.lerp(p.copy(ctrlHips.position).multiplyScalar(.01),stairs)
      hips.quaternion.slerp(ctrlHips.quaternion,stairs)
      for(const [to,from] of legs)to.quaternion.slerp(from.quaternion,stairs)
      for(const [arc,joint] of arcs)arc.quaternion.identity().slerp(joint.quaternion,.5)
      const climb=driver.stride.climb*stairs
      spine.quaternion.multiply(dq.setFromAxisAngle(up.set(1,0,0),climb>0?.12*climb:.03*climb))
    }
    dq.setFromAxisAngle(yAxis,clamp(look*.3+turn*.14,-.48,.48))
    lean.setFromAxisAngle(up.set(1,0,0),clamp(tilt*.52,-.45,.45));head.quaternion.multiply(dq).multiply(lean)
  }
  function combat(t,pose){
    const attack=pose.family==='katana'&&pose.arc?.weight>0
    sample(attack?{Katana:[1,((pose.motionPose?.step||0)+clamp((pose.arc?.reach||0)*.65+(pose.follow||0)*.3,.02,.97))/3]}:{Idle:[1,t/3],Hair:[1,t/3]})
    // Imported secondary joints and facial animation stay live; run the actual
    // card choreography/IK on the matching primary bones (including both wrists).
    fromSolver(!!pose.kata)
    const {gaze,expression}=driver.faceState
    for(const mesh of eyes){
      morph(mesh,'Blink',driver.blink)
      morph(mesh,'Smile',clamp(expression.x,0,1));morph(mesh,'Resolve',clamp(expression.z,0,1))
      morph(mesh,'Breath',clamp(expression.y,0,1))
      morph(mesh,'Look.L',clamp(-gaze.x/12,0,1));morph(mesh,'Look.R',clamp(gaze.x/12,0,1))
      morph(mesh,'Up',clamp(-gaze.y/10,0,1));morph(mesh,'Down',clamp(gaze.y/10,0,1))
      if(nameOf(mesh)==='Skin')morph(mesh,'Grip',1)
      if(nameOf(mesh)==='Grip_L'){
        morph(mesh,'Grip',!['katana','whip','special'].includes(pose.family??'katana')?1:0)
        morph(mesh,'Sheath',pose.feet?.pivot||0)
      }
    }
  }
  function first(on){
    for(const mesh of body){on?mesh.layers.disable(0):mesh.layers.enable(0);mesh.layers.enable(2)}
    for(const hand of arms){hand.visible=on;hand.layers.set(0)} // reflected pass uses the intact body
  }
  // Play only a real exported one-shot by exact name. A missing clip is not
  // replaced with Idle, Glimpse or a different person's animation.
  function storyClip(name){
    const clip=asset.animations.find(clip=>clip.name===name)
    if(!clip||!(clip.duration>0))return null
    const player=new T.AnimationMixer(obj),once=player.clipAction(clip)
    let finished=false
    player.addEventListener('finished',()=>{finished=true})
    once.setLoop(T.LoopOnce,1);once.clampWhenFinished=true;once.play()
    return {tick(dt,progress){player.update(dt);fitCuffs();if(!finished)progress?.(once.time);return finished},stop(){player.stopAllAction();fitCuffs();player.uncacheRoot(obj)}}
  }
  return {obj,head,gait,combat,first,fromSolver,bones,storyClip}
}

export function playableYinling(field,loadNear=()=>readYinling('near')){
  const driver=createYinling(null),slot=new T.Group()
  slot.name='Yinling playable model';slot.scale.setScalar(100)
  const fieldView=modelView(field,driver),clock=strideClock()
  driver.rig.add(slot)
  let visit=0,tried=-1
  let current=fieldView,near,request,wantNear=false,first=false,revision=0,idle=0
  slot.add(current.obj)
  function select(v){
    if(current===v)return
    slot.remove(current.obj);current=v;slot.add(v.obj);current.first(first);revision++
    idle=0
  }
  // The close-up sheets take 33 MB on the GPU. Free them once she has been out of close-up for
  // three seconds. Their decoded images stay, so the next portrait only uploads them again.
  function restNear(dt){
    if(!near||current===near||idle>=3)return
    idle+=dt
    if(idle<3)return
    const sheets=new Set()
    near.obj.traverse(o=>{if(o.isMesh)for(const map of Object.values(o.material))if(map?.isTexture)sheets.add(map)})
    for(const map of sheets)map.dispose()
  }
  function fetchNear(){
    if(near||request||tried===visit)return
    tried=visit
    request=Promise.resolve().then(loadNear).then(asset=>{
      near=modelView(asset,driver)
      if(wantNear)select(near)
    }).catch(e=>console.warn('银绫近景模型读取失败，保留战斗模型。',e)).finally(()=>{
      request=null
      // A later explicit visit may have started during a failed request.
      if(wantNear&&!near&&tried!==visit)fetchNear()
    })
  }
  function detail(on,explicit=true){
    // A visibility/occlusion edge in draw is not a new player request.
    if(on&&!wantNear&&(explicit||visit===0))visit++
    wantNear=!!on
    if(!wantNear){select(fieldView);return}
    if(near){select(near);return}
    fetchNear() // one in flight and at most one attempt per visit, never one per frame
  }
  return {
    ...driver,get head(){return current.head},get bob(){return driver.bob},get blink(){return driver.blink},get stride(){return driver.stride},
    get modelRevision(){return revision},get modelLOD(){return current===fieldView?'field':'near'},detail,
    storyClip(name){
      if(!driver.rig.visible)return null
      // Always use the shipped field rig. A portrait-tier download finishing
      // during a scene must not replace the animated model part way through.
      const prior=wantNear,clip=fieldView.storyClip(name)
      if(!clip)return null
      detail(false,false);current.first(false)
      return {tick:clip.tick,stop(){clip.stop();current.first(first);detail(prior,false)}}
    },
    firstPerson(on){if(first!==!!on){first=!!on;current.first(first)}},
    pose(t,dt,speed,turn=0,look=0,tilt=0,ground=null,wish=speed){
      const step=driver.pose(t,dt,speed,turn,look,tilt,ground,wish)
      restNear(dt)
      if(!driver.rig.visible)return step // e.g. Akari is borrowing the motion driver
      const {stairs}=driver.stride,{phase,move,run}=clock.advance(dt,speed,wish,driver.stride)
      const glimpse=wantNear&&!wish?smooth(t%14,8,8.4)*(1-smooth(t%14,11.6,12)):0
      current.gait(t,phase,move,run,tilt,look,turn,stairs,glimpse)
      return step
    },
    combat(t,pose){detail(false);restNear(3);driver.combat(t,pose);if(driver.rig.visible)current.combat(t,pose)},
    pray(t){driver.pray(t);current.fromSolver()},
    climb(t,g){driver.climb(t,g);current.fromSolver()},
    leap(a,b){driver.leap(a,b);current.fromSolver()}
  }
}
