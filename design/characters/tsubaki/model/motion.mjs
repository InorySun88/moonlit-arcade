import {V,sin,tau,max,sqrt,fade,lerp,sample} from '../../../../dist/geometry.js'
import {T,hips,spine,chest,neck,head,drop,knot,train,limbs,sides,unit,Q} from './rig.mjs'
import {d,outlet,grip} from './hands.mjs'
export const idleTime=5,returnTime=7.2
const DOWN=V(0,-1,0)
const world=b=>b.getWorldPosition(V()).multiplyScalar(100)
const align=(b,q)=>b.quaternion.copy(b.parent.getWorldQuaternion(Q()).invert().multiply(q)).normalize()
function palm(forward,up){
  const x=V().crossVectors(forward,up).normalize()
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,forward,V().crossVectors(x,forward)))
}
// Two-bone solve in world space. The forearm may pronate independently of the wrist.
function reach(s,to,q,pole,held=false){
  const {arm,elbow,hand}=limbs[s],shoulder=world(arm),delta=to.clone().sub(shoulder)
  const A=28.6,B=25.7,L=delta.length(),D=delta.normalize()
  if(L>A+B+.01)throw Error('Unreachable wrist '+s+' '+L)
  const along=(A*A-B*B+L*L)/(2*L)
  const mid=shoulder.clone().addScaledVector(D,along).addScaledVector(pole.projectOnPlane(D).normalize(),sqrt(max(0,A*A-along*along)))
  align(arm,Q().setFromUnitVectors(DOWN,mid.clone().sub(shoulder).normalize()))
  align(elbow,Q().setFromUnitVectors(DOWN,to.clone().sub(mid).normalize()))
  if(held){
    // Keep the rear of the bud ahead of the cuff as the wrist turns over.
    const back=mid.clone().sub(to).normalize(),bud=grip(-7).applyQuaternion(q).normalize()
    const correction=max(0,1.88-back.angleTo(bud))
    if(correction)q.premultiply(Q().setFromAxisAngle(V().crossVectors(back,bud).normalize(),correction))
  }
  align(hand,q)
}
// Wrist translations from the held pose, and roll / pitch of the straight grip.
// Left arm withdraws from under the tossed turns, then meets the middle first.
const cues=[
 [0,0,0,0,0,0,0,0,0,0],
 [.26,1,1,2,.04,.07,1,4,1,.04],
 [.68,-3,3,6,-.23,.07,-8,-10,-7,-.67],
 [1.13,-12,12,10,-.92,-.13,-11,-15,-12,-1.03],
 [1.57,-16,19,8,-1.34,.124,-12,-17,-13,-1.12],
 [1.93,-11,9,10,-1.32,.296,-10,-16,-11,-.99],
 [2.35,-5,7,11,-.964,.327,-7,-13,-10,-.91],
 [2.9,3,11,14,-.395,.21,-6,-12,-9,-.71],
 [3.61,7,14,14,-.133,.16,-4,-9,-5,-.31],
 [4.19,9,12,11,.059,.16,-2,-1,2,.03],
 [4.6,3,7,9,-.119,.04,-1,3,2,0],
 [5.07,10,14,12,.173,.14,-4,-1,4,.08],
 [5.48,5,7,7,-.173,.02,-2,2,2,-.02],
 [5.94,8,11,9,.118,.125,-3,0,2,.06],
 [6.52,-1,-1,1,-.02,0,0,.2,0,0],
 [6.89,0,0,0,0,0,0,0,0,0],
 [7.2,0,0,0,0,0,0,0,0,0]]
export const rest={R:V(-28.88,102.56,15.26),L:V(28.82,124.87,26.6),
  left:palm(unit(1,.073,.069),unit(-.1,1,.277)),tangent:d}
rest.root=outlet.clone().add(rest.R)
const bindHips=hips.position.clone()
export function pose(time=0,move=false,bare=false){
  const t=move?time:0,k=tau*time/(move?returnTime:idleTime)
  const breathe=sin(k),weight=sin(k*2)*.24+breathe*.64
  const reachOut=fade(t,.55,1.6)*fade(t,3.46,2.31)
  hips.position.copy(bindHips).addScaledVector(V(.01,0,0),weight-1.48*reachOut)
  hips.rotation.z=.012*breathe-.023*reachOut
  spine.rotation.set(.012*breathe,-.018*breathe-.12*reachOut,.032-.008*breathe)
  chest.rotation.set(-.018*breathe,.018*sin(k*2)+.068*reachOut,-.021-.012*breathe+.065*reachOut)
  neck.rotation.set(-.012+.027*reachOut,.029*breathe,.01)
  head.rotation.set(-.011+.025*sin(k*2)+.14*reachOut,-.019-.033*breathe-.24*reachOut,.042+.019*breathe)
  drop.rotation.set(.074*sin(2*k),0,-.061+.068*sin(k-.13)-.18*reachOut)
  knot.rotation.z=.026*sin(2*k)+.084*reachOut
  train.rotation.set(.008*sin(2*k),-.021*breathe-.063*reachOut,.009*sin(k))
  for(const s of sides){
    const {thigh,knee,foot,curl}=limbs[s]
    curl.rotation.set(.034*sin(k*2),.019*breathe,.021*breathe-.029*reachOut)
    // Keep both soles planted, letting the knees follow some of the lateral load.
    const x=s<0?-15.2:5.7,z=s<0?8.5:.3
    const K=V(x+.29*weight-.56*reachOut,55,z+.46*reachOut),F=V(s<0?-24:3.6,13,s<0?8:-3)
    align(thigh,Q().setFromUnitVectors(DOWN,K.clone().sub(world(thigh)).normalize()).multiply(Q().setFromUnitVectors(unit(x-s*8.2,-41,z),DOWN)))
    knee.position.copy(thigh.worldToLocal(K.multiplyScalar(.01)))
    align(knee,Q())
    foot.position.copy(knee.worldToLocal(F.multiplyScalar(.01)))
  }
  const R=rest.R.clone().add(V(.37*weight,.41*breathe,0))
  const L=rest.L.clone().add(V(.43*weight,.51*breathe,.28*sin(k*2)))
  const right=Q(),left=rest.left.clone()
  if(move){
    const [x,y,z,roll,pitch,X,Y,Z,tilt]=sample(cues,t)
    R.add(V(x,y,z));L.add(V(X,Y,Z))
    right.setFromEuler(new T.Euler(pitch,roll*.143,roll,'ZXY'))
    left.premultiply(Q().setFromAxisAngle(V(0,0,1),tilt))
  }
  if(bare){
    for(const s of sides)reach(s,V(26.58*s+weight,95.09+.2*weight,3.48),palm(unit(.088*s,-1,.069),unit(-s,0,-.21)),V(.18*s,0,-1))
  }else{
    reach(-1,R,right,V(-.09,0,-1).lerp(V(.51,-.96,-.17),fade(t,.55,1.55)*fade(t,2.92,2.02)),true)
    reach(1,L,left,V(.09,-1,-.43))
  }
  return {R,L,right,left,root:outlet.clone().applyQuaternion(right).add(R),tangent:d.clone().applyQuaternion(right)}
}
