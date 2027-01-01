import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {ellipsoid,tube,join,fade} from './geometry.js'

// Zero-based, 30 fps. A parry can remove hit two without moving hit one.
const frames={Rake:39,StarLance:63,Syzygy:49,Guard:23,Chant:40,Eclipse:63,Inversion:81,Hurt:12,Recover:67,Fall:40}
const rake=['Rake',13],lance=['StarLance',31],twins=['Syzygy',13,27],star=['Inversion',44]
const attacks={
  raid_vesperlich_rake:rake,raid_vesperlich_lance:lance,raid_vesperlich_pursuit:lance,
  raid_vesperlich_twins:twins,raid_vesperlich_guard:['Guard',9],raid_vesperlich_burst:star,
  phase_1:['Eclipse',31],phase_2:twins,phase_3:star,burst_ultimate:star
}
function score(clip){
  const [move,hit,next=hit]=attacks[clip.id]||rake
  const cadence=(next-hit)/30,impact=hit/30
  for(const h of clip.hits)h.at=impact+Math.round((h.at-clip.impact)/.206)*cadence
  Object.assign(clip,{move,impact,cadence,last:clip.hits.at(-1)?.at??impact,span:frames[move]/30})
}
function illustrate(clip){
  if(clip.id==='raid_vesperlich_lance'){clip.phase='special';clip.special=true}
  if(clip.id==='raid_vesperlich_twins'||clip.id==='phase_2')clip.phase='burst'
  if(clip.id==='phase_1')clip.phase='charge'
  if(clip.id==='phase_3')clip.phase='ultimate'
  if(clip.id==='raid_vesperlich_burst'||clip.id==='burst_ultimate')clip.phase='burst_ultimate'
}

// Keep the silhouette and impact feedback if neither tier can be downloaded.
function silhouette(){
  const shapes=[ellipsoid(0,3,0,.82,2.4,.76),ellipsoid(0,5.2,0,.42,.65,.43)]
  for(const s of [-1,1]){
    shapes.push(ellipsoid(.94*s,4.49,0,.69,.37,.55),ellipsoid(1.47*s,3.45,.55,.27,.46,.28),
      tube([[0,4.88,.32],[.5*s,5.44,.19],[.28*s,6.4,.08]],.087),
      tube([[0,4.02,0],[.64*s,2,.12],[1.35*s,.41,-.35]],.5))
  }
  const robe=new T.Mesh(join(shapes),new T.MeshStandardMaterial({color:0x32174f,emissive:0x130a25}))
  const ring=new T.Mesh(new T.TorusGeometry(1.78,.052,7,40,5.65),new T.MeshStandardMaterial({color:0xf5c26a,emissive:0x814627}))
  ring.position.set(0,4.58,-.68)
  robe.add(ring)
  robe.layers.enable(2);ring.layers.enable(2)
  return robe
}

export function vesperlich(root,read,coat,pulse,ash,temper,scene){
  let hall,released=false
  // Leave the district furniture out of the title and campaign import graph.
  if(scene)import('./vesperlich-hall.js').then(({library})=>{
    if(!released)hall=library(scene)
  }).catch(e=>console.warn('Vesperlich library',e))
  let hurt=-10,prior=0,wasLow=0,rising=false,previous
  const proxy=silhouette(),lights=[],bones={},offset=new T.Vector3()
  root.add(proxy)
  const skin=characterModel('raid_vesperlich',root,on=>{
    proxy.visible=!on
    for(const key in bones)delete bones[key]
    if(on)skin.scene.traverse(o=>{if(o.isBone)bones[o.name]=o})
    else lights.length=0
  },mat=>{
    coat(mat)
    if(['Sirius','Amethyst','Comet'].includes(mat.name))lights.push([mat,mat.emissiveIntensity])
  },read)
  skin.start()

  // The exported effects are siblings in Origin space. Adjust only their
  // current matrices so the mixer can reuse a paused contact pose without drift.
  const traces=['Trace1','Trace2','Trace3']
  function direct(move,q,aim){
    const drop=move==='Inversion',seal=move==='Eclipse',beam=move==='StarLance'
    if(!drop&&!seal&&!beam&&move!=='Rake'&&move!=='Syzygy')return
    root.worldToLocal(offset.copy(aim))
    if(drop)offset.y=.394
    offset.sub(new T.Vector3(0,drop?.394:seal?.986:beam?.97:.966,drop?5.55:seal?5.69:5.68))
    function shift(key,w,axis=12){
      const b=bones[key]
      if(!b||b.scale.x<.001)return
      b.matrixAutoUpdate=false;b.updateMatrix()
      const v=b.matrix.elements
      v[axis]+=offset.x*w;v[axis+1]+=offset.y*w;v[axis+2]+=offset.z*w
    }
    if(drop||seal){
      for(const key of ['Nova',...traces]){
        const z=bones[key]?.position.z
        shift(key,drop?(z-.476)/5.074:(z-.75)/4.94)
      }
    }else if(beam){
      const ray=bones.Ray
      if(!ray)return
      shift('Ray',ray.scale.z/Math.max(.01,ray.position.distanceTo(new T.Vector3(0,.97,5.68))),8)
      for(const key of traces)shift(key,(bones[key].position.z-ray.position.z)/Math.max(.01,5.68-ray.position.z))
    }else{
      const f=q*frames[move]
      for(const [key,hit] of [['Wake_R',13],['Wake_L',27]])shift(key,fade(f,hit-3,hit)*(1-fade(f,hit+1.3,hit+6.46)),8)
    }
  }
  function pose(t,prep=0,lunge=0,hit=0,dead=0,stun=0,dissolve=0,move='',beat,aim,stage=0,low=0,shatter,frame,q=null){
    if(hit>prior)hurt=t
    prior=hit
    pulse.value=hit*hit
    ash.value=Math.max(dissolve,fade(dead,.69,1))
    if(low!==wasLow)rising=low<wasLow
    wasLow=low
    if(dead){move='Fall';q=Math.min(1,dead*1.15)}
    else if(move==='Chant'&&stage===2){move='Recover';q=20*fade(q,.06,.417)/67}
    else if(move==='Recover')q=(37+30*q)/67
    else if(low&&!move){move='Recover';q=(rising?67-30*low:20*low)/67}
    else if(!move&&t-hurt<.4){move='Hurt';q=(t-hurt)/.4}
    const energy=move==='Inversion'?fade(q,.13,.41)*(1-fade(q,.56,.86)):
      move==='Chant'||move==='Eclipse'?.65*Math.sin(Math.PI*q):lunge*.56
    temper.value=low?-.56*low:(stage>=2?.14:0)+energy*.18
    for(const [mat,base] of lights)mat.emissiveIntensity=base*(1+.14*Math.cos(t*3.14)+energy*1.9)*(1-dead)
    if(proxy.visible){
      proxy.position.y=.1*Math.sin(t*3.14)-.56*low-.75*dead
      proxy.rotation.x=.12*lunge-.09*prep+.86*dead
      proxy.children[0].rotation.z=t*.41
    }
    for(const key of ['Nova','Ray','Wake_R','Wake_L',...traces])if(bones[key])bones[key].matrixAutoUpdate=true
    // Settle the arms, hem and rings from the pose on screen. A seek straight
    // to a contact (or a late tier swap) must still land on its authored frame.
    const take=move?[move,Math.min(.99999,q)*frames[move]/30]:null
    if(take&&move!==previous&&take[1]>.12&&move!=='Recover')skin.sample(move,t,Math.min(.99999,q))
    else skin.play(t,take)
    previous=move
    if(aim&&skin.scene)direct(move,q,aim)
    hall?.update(root.position.x,t,energy,dead,bones.Nova,move==='Inversion'?(81*q-44)/22:-1,aim)
  }
  return {root,pose,score,illustrate,chant:'Chant',height:6.61,lift:0,shade:1.23,lordScale:1.048,energy:0xca8afa,
    eyes(point){return bones.Eye?bones.Eye.getWorldPosition(point):root.localToWorld(point.set(0,5.17,.39))},
    style:{key:'vesperlich',heavy:true,ranged:true},get filmSkin(){return skin},refreshSkin:skin.refresh,
    release(){
      released=true;hall?.release();skin.stop()
      proxy.traverse(o=>{o.geometry.dispose();o.material.dispose()})
      root.removeFromParent()
    }}
}
