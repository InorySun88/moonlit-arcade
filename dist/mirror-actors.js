import * as T from './vendor/three.js'
import {PI,clamp,sin} from './geometry.js'
import {arcAt,gesture,footwork} from './strikes.js'
import {steps} from './kata.js'

// Share the original geometry. A friendly projection needs its own bones so the
// hero can be casting a buff while the projections are still swinging a sword.
const mist=(color,emissive)=>new T.MeshPhongMaterial({color,emissive,shininess:42,
  transparent:true,opacity:.78,side:T.DoubleSide,forceSinglePass:true})
const purple=mist(0xd2b9ff,0x452183),violet=mist(0x7950bb,0x270d59)
const cyan=mist(0x87f3ff,0x0a4963),teal=mist(0x129aa9,0x053553)
function project(source,light,dark){
  const parts=new Map(),skins=new Map()
  function copy(node){
    const out=node.clone(false)
    parts.set(node,out)
    out.layers.set(0)
    // A copy does not track the joints of a shipped body, so it cannot be culled by them.
    if(Object.hasOwn(node,'updateMatrixWorld'))out.frustumCulled=false
    if(out.isMesh){
      out.castShadow=out.receiveShadow=false
      const c=node.material.color
      out.material=c&&c.r+c.g+c.b<.9?dark:light
    }
    // A projection is seen from outside. Its complete skinned body already
    // contains both arms; the owner's first-person overlay must never be copied.
    for(const child of node.children)if(!child.userData.firstPersonOnly)out.add(copy(child))
    return out
  }
  const root=copy(source)
  parts.delete(source)
  for(const [from,to] of parts)if(from.isSkinnedMesh){
    const skin=from.skeleton
    if(!skins.has(skin))skins.set(skin,new T.Skeleton(skin.bones.map(b=>parts.get(b)),skin.boneInverses))
    to.skeleton=skins.get(skin)
  }
  function pose(){
    for(const [from,to] of parts){
      to.visible=from.visible
      to.position.copy(from.position)
      to.quaternion.copy(from.quaternion)
      to.scale.copy(from.scale)
      if(from.morphTargetInfluences)for(const [i,v] of from.morphTargetInfluences.entries())to.morphTargetInfluences[i]=v
    }
  }
  function release(){
    root.removeFromParent()
    for(const skin of skins.values())skin.dispose()
  }
  return {root,pose,release,parts}
}

export function reflection(owner){
  const ghost=project(owner.root,cyan,teal)
  return {...ghost,height:owner.height,shade:owner.shade,energy:0x82efff,image:true,
    pose(t){ghost.root.position.y+=.052+.027*sin(t*2.6+ghost.root.position.x)}}
}

// Keep one short source-pose ring for all images. Sample the actual posed GLB
// and weapons, not a guessed wrist angle; never rewind the hero's own mixer.
// At most 30 samples for the longest .43 s phase, independent of render FPS.
function poseHistory(source,template){
  const nodes=[source,...template.keys()]
  const offsets=[],rot=new Float32Array(4)
  let size=0
  for(const node of nodes){offsets.push(size);size+=11+(node.morphTargetInfluences?.length||0)}
  const frames=Array.from({length:30},()=>({time:0,slot:-1,data:new Float32Array(size)}))
  let first=0,count=0
  const frame=i=>frames[(first+i)%frames.length]
  function record(t,advance){
    const slot=Math.floor(t*60),last=count&&frame(count-1)
    if(!last||last.slot!==slot){
      if(count===frames.length)first=(first+1)%frames.length
      else count++
    }
    const f=frame(count-1),v=f.data
    f.time=t;f.slot=slot;f.advance=advance
    for(let i=0;i<nodes.length;i++){
      const o=offsets[i],n=nodes[i]
      n.position.toArray(v,o);n.quaternion.toArray(v,o+3);n.scale.toArray(v,o+7);v[o+10]=Number(n.visible)
      if(n.morphTargetInfluences)v.set(n.morphTargetInfluences,o+11)
    }
  }
  function sample(actor,time,pos,quat){
    let j=0
    while(j<count-1&&frame(j+1).time<time)j++
    const a=frame(j),b=frame(Math.min(j+1,count-1)),x=a.data,y=b.data
    const q=b.time>a.time?clamp((time-a.time)/(b.time-a.time)):0
    const val=k=>x[k]+(y[k]-x[k])*q
    for(let i=0;i<nodes.length;i++){
      const o=offsets[i],dst=i?actor.parts.get(nodes[i]):null
      if(i&&!dst)continue
      ;(i?dst.position:pos).set(val(o),val(o+1),val(o+2))
      T.Quaternion.slerpFlat(rot,0,x,o+3,y,o+3,q)
      ;(i?dst.quaternion:quat).fromArray(rot)
      if(!i)continue
      dst.scale.set(val(o+7),val(o+8),val(o+9));dst.visible=!!(q<.5?x:y)[o+10]
      if(dst.morphTargetInfluences)for(let k=0;k<dst.morphTargetInfluences.length;k++)dst.morphTargetInfluences[k]=val(o+11+k)
    }
    return a.advance+(b.advance-a.advance)*q
  }
  return {record,sample,reset(){first=count=0}}
}

export function mirrorParty(scene,hero,blade){
  const cast=new Map(),upward=new T.Vector3(0,1,0)
  const rootPos=new T.Vector3(),rootRot=new T.Quaternion()
  let history=null,clipKey=null,template=null
  const firstHit=new Map()
  function clear(){
    history=clipKey=template=null
    for(const actor of cast.values())actor.release()
    cast.clear()
  }
  function set(ids){
    for(const [id,actor] of cast)if(!ids.includes(id)){
      actor.release()
      cast.delete(id)
    }
    for(const id of ids)if(!cast.has(id)){
      const actor=project(hero.root,purple,violet)
      actor.arm=blade.family
      actor.root.name=id
      cast.set(id,actor)
      scene.add(actor.root)
    }
  }
  function matchWeapon(arm){
    if([...cast.values()].some(a=>a.arm!==arm)){
      const ids=[...cast.keys()]
      clear();set(ids)
    }
  }
  // A paid cinematic can borrow the real field projections; it may never
  // summon one itself. Their skinned geometry and purple materials stay shared.
  function filmCast(ids){
    matchWeapon(blade.family)
    return ids.map(id=>cast.get(id))
  }
  function draw(t,age,clip,home,hidden,pov,pose,mark=null){
    if(!cast.size)return
    for(const actor of cast.values())actor.root.visible=!hidden
    if(hidden)return
    const echo=clip.repeat,sync=clip.sync,attack=echo?.arcs
    const time=echo?age*echo.span/clip.span:0
    const arc=attack&&echo.form!==5?arcAt(echo,time):null
    const g=arc?gesture(echo,time):null
    const feet=attack?(echo.track?steps:footwork)(echo,time,g):null
    if(g)Object.assign(g,{x:arc.x,y:arc.y,reach:arc.reach})
    const lift=feet?.lift||0,wind=feet?.wind||0
    const original=blade.family,arm=echo?.family||original
    if(arm!==original)blade.equip(arm,purple.color)
    matchWeapon(arm)
    if(!sync)hero.combat(t,{kata:{clip:attack?echo:null,age:time,ghost:true},family:arm,motionPose:g,feet,arc,wind,rise:feet?.air||0,
      swing:arc?.reach||0,cast:echo&&!attack?sin(PI*clamp(age/clip.span)):0})
    const body=hero.root,spread=cast.size===3?1.42:1.18
    const phases=clip.shadowPhases,lead=cast.values().next().value
    if(phases){
      if(template!==lead.parts){template=lead.parts;history=poseHistory(body,template)}
      if(clipKey!==clip){
        clipKey=clip;history.reset();firstHit.clear()
        for(const h of clip.impacts||[])if(h.shadow&&!firstHit.has(h.shadow))firstHit.set(h.shadow,h.at)
      }
      history.record(age,sync?pose.feet?.forward||0:feet?.forward||0)
    }else clipKey=null
    let i=0
    for(const [id,actor] of cast){
      const slot=i++,row=Math.floor(slot/3),obj=actor.root,side=[-1,1,0][slot%3]
      const synced=sync?.includes(id)
      const sourceIndex=(sync||echo?.clones||[]).indexOf(id)
      const move=sourceIndex>=0,delayed=move&&phases&&history
      rootPos.copy(body.position);rootRot.copy(body.quaternion)
      const advance=delayed?history.sample(actor,Math.max(0,age-phases[sourceIndex]),rootPos,rootRot):
        move?synced?pose.feet?.forward||0:feet?.forward||0:0
      obj.position.set(home+(side?side*(spread+row*.42):row?-.57:.57),(synced?rootPos.y:move?lift:0)+.025*sin(t*2+i),
        (side?1.26:.94)+row*.83-(pov?.52:0)-advance*.94)
      obj.rotation.set(0,synced?body.rotation.y:PI+side*.32+(move&&feet?.turn||0),0)
      obj.scale.setScalar(.78)
      if(mark){
        // In a staged attack the images stand around the mark, each a reflection of her from the
        // other side, and answer every step. One that takes no part leaves the picture.
        const appear=Math.min(.07+(phases?.[sourceIndex]||0)*.27,firstHit.get(id)??Infinity)
        // The fifth paid echo can land in the final 90 ms of a short card.
        // The current card owns its participating actor through that actual
        // contact; the next clip/release owns retirement (no added duration).
        actor.root.visible=move&&age>=appear
        const turn=2*PI*(slot+1)/(cast.size+1),c=Math.cos(turn),q=sin(turn)
        const x=rootPos.x-mark.x,z=rootPos.z-mark.z
        obj.position.set(mark.x+x*c+z*q,rootPos.y,mark.z+z*c-x*q)
        obj.quaternion.setFromAxisAngle(upward,turn).multiply(rootRot)
        obj.scale.setScalar(.98)
      }
      if(!delayed&&(move||!echo&&!sync))actor.pose()
    }
    if(arm!==original)blade.equip(original,clip.tint||0xba94ff)
  }
  return {set,draw,clear,filmCast}
}
