import {V,Q,ori,pos,rot} from './source.mjs'
import {clamp,fade} from '../../../../../dist/geometry.js'
import {role} from './role.mjs'
const {min,max,abs,PI,sin,cos,hypot}=Math
function transform(j,p,q){
   j.position.copy(j.parent.worldToLocal(p.clone()))
   j.quaternion.copy(ori(j.parent).invert().multiply(q))
}
export const standard=ref=>{
  const j=ref['right hand'],q=ori(j)
  return {center:j.localToWorld(V(.0167,-.0652,.3747)),q}
}
// Mirror neither casting side. The main foe channels through the left hand.
// The inherited special action sends the seal on the cover from the right hand.
export function wield(b,d,t,src){
  const gait=d.form==='gait',show=d.form==='study',kata=!!src,fall=d.name==='Recover'
  const front=ori(b.Origin),from=front.clone().invert()
  const vec=v=>v.applyQuaternion(front)
  const here=j=>pos(j).sub(pos(b.Origin)).applyQuaternion(from)
  const stage=(p,q)=>[vec(p).add(pos(b.Origin)),front.clone().multiply(q)]
  const palm=b.LeftHand,hand=b.RightHand
  const hi=here(b.Head)
  const halo=hi.clone().add(V(0,.153,-.132).applyQuaternion(from.clone().multiply(ori(b.Head))))
  transform(b.Halo,...stage(halo,rot(-.035,.029,.073*sin(t))))
  b.Halo.scale.setScalar(.943)
  if(gait){
     hand.quaternion.copy(ori(hand.parent).invert().multiply(front)).multiply(rot(-.362,1.371,-.894))
  }
  b.BookSeal.position.copy(b.Handle.position)
  b.BookSeal.quaternion.identity();b.BookSeal.scale.setScalar(1)
  const h=here(b.Handle)
  const x=h.x,z=h.z,v=fade(h.y,.593,.221)
  const spin=show?-.216:clamp(x*.346,-.361,.3)
  const pitch=show?-.249:clamp(-.247-z*.35-v*.98,-1.6,.27)
  const roll=show?-.246:gait?-.496:clamp(x*.727-.173,-.644,.572)
  const forward=fade(z,.075,.306),sweep=fade(Math.abs(x),.547,.123)
  const target=show?rot(pitch,spin,roll):
    gait?rot(-.215-.322*forward,0,-.759).multiply(rot(0,-1.3)):
    rot(pitch-forward*(.311+.56*sweep),0,roll-.185*sweep).multiply(rot(0,spin-.47*sweep))
  if(!show&&!gait){
    const arm=here(b.RightElbow).sub(h)
    const dodge=fade(arm.y,.075,-.067)*fade(arm.x,-.148,.054)*fade(z,.161,-.175)
    target.premultiply(rot(-.159*dodge,0,-.617*dodge))
  }
  if(kata){
     const wave=fade(-x,.126,.297)*fade(z,.281,.099),cross=fade(x,.045,.173)
     target.premultiply(rot(-.152*wave,0,-.592*wave+.344*cross))
  }
  transform(b.Codex,...stage(h.clone(),target))
  const lift=d.name==='phase_2'?sin(PI*t/d.seconds)**2:
     d.name==='Invitation'?fade(t/d.seconds,.06,.31)*fade(t/d.seconds,.92,.68):
     d.name==='aspect_3_1'||d.name==='aspect_3_19'?sin(PI*t/d.seconds)**2:0
  b.Cover.quaternion.copy(rot(0,-1.934*lift))
  b.Leaf.quaternion.copy(rot(0,-1.418*lift))
  const seal=b.Signet
  if(kata){
    const {center,q}=standard(src.b)
    transform(seal,...stage(center,q))
    seal.scale.setScalar(1)
  }else{
    transform(seal,b.Cover.localToWorld(V(.091,-.124,.026)),ori(b.Cover).multiply(rot(0,0,2.14*t)))
    seal.scale.setScalar(.407)
  }
  // Preserve the hand's original rhythm while leaving room between the open fingers and the equator.
  const orb=b.Orrery,old=ori(orb),oldPoint=here(orb),base=here(palm)
  const anchor=palm.localToWorld(V(-.025,-.084,.008)).sub(pos(b.Origin)).applyQuaternion(from)
  const r=clamp(orb.scale.x*b.PalmSeal.scale.x,.37,1.27)
  let dir=oldPoint.clone().sub(base)
  const cycle=t/d.seconds*tau
  if(gait)dir.set(.847,.423,.256)
  else if(show)dir.set(-.076,1,.025)
  else if(kata)dir.set(.47,.667,.365)
  else dir.normalize().add(V(.31,.129,.25))
  dir.normalize()
  const size=show?1.074:gait?.481:kata?.575:.79*r
  const position=anchor.clone().addScaledVector(dir,.199*size+(show?.016:.076))
  if(!show){
    if(gait)position.x+=.112
    else if(kata){position.z+=.158;position.x+=.075}
    else if(d.name==='phase_2'){position.z+=.121+.139*fade(hi.distanceTo(base),.516,.305);position.x+=.085}
    else if(d.name==='phase_3'){position.z+=.149;position.x+=.096}
    else{position.z+=.069;position.x+=.032}
  }
  if(kata){
    const sealPoint=here(seal),delta=position.clone().sub(sealPoint)
    if(delta.length()<.239)position.copy(sealPoint).add(delta.setLength(.239))
  }
  b.PalmSeal.scale.setScalar(1)
  transform(orb,...stage(position,show?rot(1.267,.056,-.244).multiply(rot(0,0,cycle)).multiply(b.Equator.quaternion.clone().invert()):from.clone().multiply(old)))
  orb.scale.setScalar(size)
}
const tau=PI*2
