import * as T from '../../../../dist/vendor/three.js'
import {V,PI} from '../../../../dist/geometry.js'

// The centre of the grip, the nock and the bow tips use the same frames in
// the authoring rig, the exported clips, the practice stage and the tests.
export const Y=V(0,1,0),Z=V(0,0,1)
export const Q=(pitch=0,yaw=0,roll=0)=>new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ'))
export const grip=V(-2.23,-7.64,0),hook=V(2.51,-10.27,1.57)
export const brace=12.8,span=64.3,rest=5.42,draw=65.5,arrowLength=72
export const bowInHand=Q(PI/2)
export const retreat=19.7
export const tipName=s=>s>0?'Upper':'Lower'
// Each half retains its braced length as the limb folds towards the hand.
// The nocking point sits above the grip, so the two limbs bend differently.
export function tip(s,pull){
  const length=span-s*rest,sag=pull*(draw-brace-retreat)
  const fold=length-Math.sqrt(length*length-sag*sag)
  return V(0,s*(span-fold),-brace-pull*retreat)
}
export function nock(pull){return V(0,rest,-brace-(draw-brace)*pull)}
export const shafts=['WhiteOne','WhiteTwo','GreyArrow']
export function seated(i){
  const offset=1-i
  const base=V(offset*3.68,.29*(i===1?1:-1)+21.4,offset*.49+(i===1?-1.01:.37))
  const axis=V(offset*.94,-50.45,0).sub(base).normalize()
  return {base,axis,rotation:new T.Quaternion().setFromUnitVectors(Z,axis)}
}
export function bend(ref,shape,pull){
  const n=nock(pull)
  shape('Flex',pull)
  for(const s of [-1,1]){
    const name=tipName(s),p=tip(s,pull),delta=n.clone().sub(p)
    shape(name+'Fold',(span-Math.abs(p.y))/(span-Math.abs(tip(s,1).y)))
    const end=ref[name+'Tip'],line=ref[name+'String']
    end.position.copy(p).multiplyScalar(.01)
    end.rotation.x=-s*.397*pull
    line.position.copy(end.position)
    line.scale.y=delta.length()*.01
    line.rotation.x=Math.atan2(delta.z,delta.y)
  }
  return n
}
