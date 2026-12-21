import {T,assemble,scene,bones,paint,limbs,sides,series} from './rig.mjs'
import {fade} from '../../../../dist/geometry.js'
import {portrait} from './portrait.mjs'
import {costume} from './costume.mjs'
import {hands} from './hands.mjs'
import {handle} from './handle.mjs'
import {pose,idleTime,returnTime} from './motion.mjs'
import {strandRig,bend,stations,pathAt,lashLength} from './lash.mjs'
import {saveSculta} from './sculta.mjs'

// Add only as many keys as a linear glTF player needs through a tight bend.
// Otherwise the interpolated straight chords shorten the rapidly moving coil.
function returnKeys(){
  const times=[0]
  const sample=t=>stations(pathAt(pose(t,true),t))
  function step(t0,p0,t1,p1){
    let length=0,last
    for(let i=0;i<p0.length;i++){
      const mid=p0[i].clone().lerp(p1[i],.5)
      if(i)length+=last.distanceTo(mid)
      last=mid
    }
    if(length<.9956*lashLength&&t1-t0>1/238){
      const t=(t0+t1)/2,p=sample(t)
      step(t0,p0,t,p)
      step(t,p,t1,p1)
    }else times.push(t1)
  }
  let p=sample(0)
  for(let i=1;i<=returnTime*30;i++){
    const next=sample(i/30)
    step((i-1)/30,p,i/30,next)
    p=next
  }
  return times
}

function motions(joints,field){
  const driven=[...bones,...joints],lids=[],cup=[]
  scene.traverse(m=>{
    if(m.morphTargetDictionary?.Blink!==undefined)lids.push(m)
    if(m.name.startsWith('LeftCup_'))cup.push(m)
  })
  // The prop-free viewer uses these local arm rotations on top of the idle clip.
  pose(0,false,true)
  for(const s of sides){
    const {arm,elbow,hand}=limbs[s]
    for(const bone of [arm,elbow,hand])bone.userData.relaxed=bone.quaternion.toArray()
  }
  function clip(move){
    const duration=move?returnTime:idleTime
    const times=move?returnKeys():series(60,t=>duration*t),tracks=[]
    const keys=driven.map(b=>({b,position:[],quaternion:[]}))
    for(const time of times){
      bend(joints,pose(time,move),move?time:0)
      for(const {b,position,quaternion} of keys){
        position.push(...b.position.toArray())
        const q=b.quaternion.toArray()
        const m=quaternion.length-4
        if(m>=0&&q.reduce((x,r,i)=>x+quaternion[m+i]*r,0)<0)for(let i=0;i<4;i++)q[i]=-q[i]
        quaternion.push(...q)
      }
    }
    for(const {b,position,quaternion} of keys){
      if(position.some((v,i)=>Math.abs(v-position[i%3])>1e-8))
        tracks.push(new T.VectorKeyframeTrack(b.uuid+'.position',times,position))
      if(quaternion.some((v,i)=>Math.abs(v-quaternion[i%4])>1e-8))
        tracks.push(new T.QuaternionKeyframeTrack(b.uuid+'.quaternion',times,quaternion))
    }
    const blink=[0,...(move?[.4,3.49,6.41]:[1.63,4.09]).flatMap(t=>[t,t+.068,t+.104,t+.234]),duration]
    for(const m of lids)tracks.push(new T.NumberKeyframeTrack(m.uuid+'.morphTargetInfluences',blink,blink.map((_,i)=>+(i%4===2||i%4===3))))
    for(const m of cup)tracks.push(new T.NumberKeyframeTrack(m.uuid+'.morphTargetInfluences',times,times.map(t=>
      move?fade(t,.259,.54)*fade(t,6.64,5.82)*(.32+.68*fade(t,4.18,3.82)):0)))
    return new T.AnimationClip(move?'Return':'Idle',duration,tracks)
  }
  const clips=[clip(false)]
  if(!field)clips.push(clip(true))
  bend(joints,pose(),0)
  return clips
}
export function build({field=false}={}){
  portrait()
  costume()
  hands()
  handle()
  assemble()
  if(!field)saveSculta()
  const joints=strandRig(field)
  const animations=motions(joints,field)
  scene.updateMatrixWorld(true)
  return {scene,bones,paint,animations}
}
