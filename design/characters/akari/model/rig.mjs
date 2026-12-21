import * as T from '../../../../dist/vendor/three.js'
import {V,PI,cos,sin,fade,lerp,tau} from '../../../../dist/geometry.js'
import {guardAt} from './sculta.mjs'
export const sides=[-1,1],rad=PI/180,side=s=>s<0?'Right':'Left'
export const lengths={Idle:5,Butterfly:3.6},meeting=1.5
export const gripOffset=V(.66,2.76,-6.25) // wing, little-finger, forward axes from hilt to wrist
export const bindGrip=s=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(s,0,0),V(0,0,-1),V(0,s,0)))
export function fromPalm(s,a,b,c){
  return V(b-gripOffset.x,a-gripOffset.y,-s*(c-gripOffset.z)).applyQuaternion(bindGrip(s))
}
const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x*rad,y*rad,z*rad,'YXZ'))
const unit=a=>a.clone().normalize()
const delta=(a,b)=>b.clone().sub(a)
const aim=(a,b)=>new T.Quaternion().setFromUnitVectors(unit(a),unit(b))
const qframe=(a,b)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a,b,V().crossVectors(a,b)))

// Every pivot has a design-space position (cm) and a glTF local transform (m).
export function skeleton(scene){
  const bones=[]
  function joint(name,parent,x,y,z=0){
    const b=new T.Bone()
    b.name=name;b.i=bones.length;b.origin=V(x,y,z)
    b.position.copy(b.origin).sub(parent?.origin||V()).multiplyScalar(.01)
    bones.push(b)
    ;(parent||scene).add(b)
    return b
  }
  const pelvis=joint('Pelvis',null,0,94),spine=joint('Spine',pelvis,0,109),
    ribs=joint('Chest',spine,0,122),neck=joint('Neck',ribs,0,136,-.3),
    head=joint('Head',neck,0,141,-.7),nape=joint('Nape',head,0,148,-8),
    waves=joint('Waves',nape,0,133,-13),ends=joint('Ends',waves,0,118,-16)
  const limbs=sides.map(s=>{
    const bone=(id,parent,x,y,z)=>joint(side(s)+id,parent,s*x,y,z)
    const hip=bone('Thigh',pelvis,7.8,93,-.8),knee=bone('Shin',hip,8.15,51.35,1.62),
      ankle=bone('Foot',knee,8.5,9.5,-1.56),clav=bone('Clavicle',ribs,4,134,0),
      arm=bone('Arm',clav,13.35,132.65,0),elbow=bone('Forearm',arm,20.78,107.65,-1),
      fold=bone('Fold',elbow,20.78,107.65,-1),hand=bone('Hand',elbow,27.72,86.25,2.6),tail=bone('Tail',pelvis,12.34,101,-2),
      tip=bone('Hem',tail,19,76,-4.5),lock=bone('Wave',waves,14,127,-16),
      strand=bone('Strand',head,6.9,148,4),tassel=bone('Tassel',pelvis,1,108,9)
    return {s,hip,knee,ankle,clav,arm,elbow,fold,hand,tail,tip,lock,strand,tassel}
  })
  scene.updateMatrixWorld(true)
  return {bones,pelvis,spine,ribs,neck,head,nape,waves,ends,limbs,rig:new T.Skeleton(bones)}
}

const bloom=11.2
const pulse=(t,start,peak,end)=>fade(t,start,peak)*fade(t,end,peak)
function position(b){return b.getWorldPosition(V()).multiplyScalar(100)}
function world(b,q){
  b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q))
}
function reach(root,middle,end,target,pole,tipRotation){
  const base=position(root),r=delta(base,target),d=r.length(),u=unit(r)
  const a=delta(root.origin,middle.origin),b=delta(middle.origin,end.origin)
  const k=(a.lengthSq()-b.lengthSq()+d*d)/(2*d)
  const h=Math.sqrt(Math.max(0,a.lengthSq()-k*k))
  const p=pole.addScaledVector(u,-pole.dot(u)).normalize()
  const upper=u.multiplyScalar(k).addScaledVector(p,h)
  world(root,aim(a,upper))
  world(middle,aim(b,r.sub(upper)))
  world(end,tipRotation)
  return position(end).distanceTo(target)
}

// Local Y always exits at the little finger. Both hand and weapon inherit this
// rigid frame. The two wings line up only along +Z, never at the same depth.
export function target(s,t,perform){
  const u=t*tau/(perform?lengths.Butterfly:lengths.Idle),r=s<0
  const wait=r?0:.135
  const wind=perform?pulse(t,.32+wait,.68+wait,1.16+wait):0
  const meet=perform?fade(t,.62+wait,1.46+wait*.26)*fade(t,2.14,1.58):0
  const sweep=perform?pulse(t,1.64+wait*.3,2.28+wait,3.49):0
  const tilt=lerp(-6+1.35*sin(u)-wind*6,s*bloom,meet)+sweep*s*17
  const yaw=lerp((r?17:-12)-s*wind*3,0,meet)+s*sweep*7
  const turn=rot(0,yaw,tilt)
  const handQ=qframe(V(0,1,0).applyQuaternion(turn),V(s,0,0).applyQuaternion(turn))
  const x=lerp((r?.36:-6.46)+.37*sin(u)+s*wind*4,-s*(guardAt*cos(bloom*rad)+.48),meet)+s*sweep*24
  const y=lerp((r?120.9:107.67)+.38*cos(u)+wind*(r?3:-1),100.3-guardAt*sin(bloom*rad),meet)-sweep*(r?10:1)
  const separate=perform?pulse(t,.58+wait,.977,1.41)+.45*pulse(t,2.91,3.27,3.57):0
  const z=lerp((r?36.75:34.12)+.6*sin(u)+wind*1.8,r?46:26.2,meet)+sweep*1.8-s*2.16*separate
  const grip=V(x,y,z)
  const wrist=V(gripOffset.x,gripOffset.y,-s*gripOffset.z).applyQuaternion(handQ).add(grip)
  return {grip,wrist,handQ,meet,sweep,wind}
}

export function pose(R,t,perform=false,empty=false){
  const {pelvis,spine,ribs,neck,head,nape,waves,ends,limbs}=R
  const u=t*tau/(perform?lengths.Butterfly:lengths.Idle),breath=sin(u)
  const bow=perform?pulse(t,.43,1.42,2.4):0,open=perform?pulse(t,1.6,2.27,3.46):0
  const smile=perform?pulse(t,.08,.47,1.4):0
  const blink=perform?pulse(t,2.68,2.765,2.89):pulse(t,1.14,1.225,1.35)+pulse(t,4.01,4.09,4.19)
  pelvis.position.copy(empty?V(.32*sin(u),93.94+.06*breath,-.45):
    V(-3.16+.97*sin(u)+1.7*bow-1.46*open,88.82+.44*breath-1.98*bow+.4*open,1.14+.31*cos(u)+.86*bow)).multiplyScalar(.01)
  pelvis.quaternion.copy(empty?rot(2.61,.6*sin(u)):rot(6.15,4.6+1.6*sin(u),-2.4+.74*sin(u)))
  spine.quaternion.copy(empty?rot(-4.85+.45*breath):rot(-1.05+.66*breath+1.7*bow,1.4+bow*2-4*open,1.65+.5*breath))
  ribs.quaternion.copy(empty?rot(2.61+.68*breath):rot(5.09-.65*breath,2.4+3*bow-5*open,1.1+.45*cos(u)))
  ribs.position.y=.13+.0028*breath
  neck.quaternion.copy(empty?rot(13.75-.4*breath):rot(7.51,-4,1))
  world(head,empty?rot(2.12+.3*breath,.7*breath,0):rot(5.13+1.6*bow-.6*breath-2*open,1.3*sin(u)-2-4*smile,-3.6+smile*3+1.2*cos(u)))
  nape.quaternion.copy(rot(-1.1*cos(u)-2*bow,1.1*sin(u),1.1*sin(u-.4)))
  waves.quaternion.copy(rot(.75*sin(u)-2*open,1.9*cos(u-.4),1.1*sin(u-.95)+open*3.2))
  ends.quaternion.copy(rot(1.35*sin(u-1.4),2.1*sin(u-1.9),2.45*sin(u-1.35)-2.2*bow+4*open))
  let armError=0,legError=0
  for(const {s,hip,knee,ankle,clav,arm,elbow,fold,hand,tail,tip,lock,strand,tassel} of limbs){
    const r=s<0
    const foot=empty?V(s*9,9.5,-1.56):V(s*(r?25.45:28),9.5,r?14.25:-8.2)
    legError=Math.max(legError,reach(hip,knee,ankle,foot,V(s*(empty?.05:r?.28:.85),0,1),rot(0,empty?s*3:r?-6:29)))
    const {wrist,handQ,meet,sweep}=target(s,t,perform)
    if(empty){
      clav.quaternion.identity();arm.quaternion.copy(rot(-1.1+.55*breath,0,.66*s*sin(u)))
      elbow.quaternion.copy(rot(-1.3,0,-2*s));hand.quaternion.copy(rot(0,0,-6*s))
    }else{
      clav.quaternion.copy(rot(0,-s*(8+meet*5-sweep*4),s*(r?2:0)))
      const error=reach(arm,elbow,hand,wrist,V(s,r?.19+.19*meet:-.18,-.38+(r?.93*meet:0)),handQ.multiply(bindGrip(s).invert()))
      armError=Math.max(armError,error)
    }
    fold.quaternion.copy(elbow.quaternion).invert().slerp(new T.Quaternion(),.5)
    tail.quaternion.copy(rot(1.8*sin(u-.7+s*.35)+.45-2.5*open,1.7*breath,s*(empty?0:11.5+1.6*bow)+.75*breath))
    tip.quaternion.copy(rot(1.6*sin(u-1+s*.4),1.25*sin(u-.76),s*(1.55*cos(u-.85)+2.8*open)))
    lock.quaternion.copy(rot(-.8*cos(u-.4),s*.77*cos(u+.42),1.06*sin(u+s*.76)-3*open))
    strand.quaternion.copy(rot(cos(u-.18),0,1.4*breath))
    tassel.quaternion.copy(rot(-1.6-.84*breath-2*open-.57*s,1.9*sin(u),3.3*sin(u+.7*s)+4*open))
  }
  return {armError,legError,weights:[blink+.45*smile,smile]}
}

export function clips(R,scene){
  const animations=[]
  for(const [name,duration] of Object.entries(lengths)){
    const rows=R.bones.map(()=>[]),pos=[],size=[],times=[],expressions=[]
    const n=Math.round(60*duration)
    for(let i=0;i<=n;i++){
      const t=i/60
      const {weights}=pose(R,t,name==='Butterfly')
      times.push(t);expressions.push(...weights)
      R.pelvis.position.toArray(pos,pos.length);R.ribs.position.toArray(size,size.length)
      for(const b of R.bones){
        const q=b.quaternion,arr=rows[b.i]
        if(i&&q.dot(new T.Quaternion().fromArray(arr,arr.length-4))<0)arr.push(-q.x,-q.y,-q.z,-q.w)
        else q.toArray(arr,arr.length)
      }
    }
    const tracks=R.bones.map(b=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,rows[b.i]))
    tracks.push(new T.VectorKeyframeTrack('Pelvis.position',times,pos),new T.VectorKeyframeTrack('Chest.position',times,size))
    scene.traverse(o=>{
      if(o.morphTargetDictionary?.Blink===0)tracks.push(new T.NumberKeyframeTrack(o.name+'.morphTargetInfluences',times,expressions))
    })
    animations.push(new T.AnimationClip(name,duration,tracks))
  }
  pose(R,0)
  return animations
}
