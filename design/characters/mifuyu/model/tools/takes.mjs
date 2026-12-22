// Both sides of the review use the actual #128 IK and castle footfall clocks.
import * as T from '../../../../../dist/vendor/three.js'
import {V,fade,tau} from '../../../../../dist/geometry.js'
import {act,rig,archerHand,shaftPose,pos} from '../motion.mjs'
import {Q,nock,hook,grip} from '../archery.mjs'
import {retarget} from '../retarget.mjs'
import assert from 'node:assert/strict'

export const fps=60
export const clips={Idle:420,Feather:840,Walk:56,Run:40,Aim:288,Lineup:420}
// The fast swing and toe-off rotate three joints at once. Half-frame
// keys keep the sole against the floor between the 60 Hz display frames.
export const substeps={Walk:2,Run:2}

// Bind at the balanced V02 head position. The old bind put the jaw behind
// the collar and applied the entire forward correction in every animation.
export function skeleton(scene,bones){
  const {ref:b}=rig(scene)
  function helper(name,parent,absolute){
    const bone=b[name]=new T.Bone()
    bone.name=name
    bone.bind=absolute.clone()
    bone.position.copy(absolute).sub(parent.bind||V()).multiplyScalar(.01)
    parent.add(bone)
    return bone
  }
  const origin=helper('Origin',scene,V())
  origin.add(b.pelvis,b.GreyArrow)
  for(const k of ['right_','left_']){
    const arm=b[k+'arm']
    const collar=helper(k+'clavicle',b.ribs,V(k==='right_'?-3:3,139,-.1))
    collar.add(arm)
    arm.position.copy(arm.bind).sub(collar.bind).multiplyScalar(.01)
    helper(k+'cap',collar,arm.bind)
    helper(k+'bend',arm,b[k+'elbow'].bind)
    helper(k+'knee',b[k+'thigh'],b[k+'shin'].bind)
  }
  const bind={}
  for(const bone of bones)bind[bone.name]=bone.bind.clone()
  for(const name of ['head','jade','right_lock','left_lock','braid','braidEnd','tuft'])
    bind[name].add(V(0,-.85,3.3))
  bind.nape.add(V(0,.25,4.7))
  // String meshes are modelled from the ferrule along local +Y.
  const gear=['Qixue','LowerTip','LowerString','UpperTip','UpperString','Quiver','WhiteOne','WhiteTwo','GreyArrow']
  for(const name of gear){
    const o=b[name]
    bind[name]=name==='GreyArrow'?V(-25,108,13):
      name.endsWith('String')?bind[name.replace('String','Tip')].clone():
      bind[o.parent.name].clone().addScaledVector(o.position,100)
  }
  const records=[]
  origin.traverse(o=>{
    if(!o.isBone&&!gear.includes(o.name))return
    const v=bind[o.name]||o.bind
    records.push({name:o.name,parent:o===origin?null:o.parent.name,head:v.toArray()})
  })
  assert.equal(records.length,bones.length+9+gear.length)
  return records
}

export function animate(scene,joints,legacy=false){
  const r=rig(scene),b=r.ref,hero=retarget(scene)
  const shapes={}
  scene.traverse(o=>{
    for(const [name,i] of Object.entries(o.morphTargetDictionary||{}))
      shapes[name]=()=>o.morphTargetInfluences[i]
  })
  const channels=Object.keys(shapes)
  const motion={}
  const record=()=>({
    pose:joints.map(({name})=>{
      const o=b[name]
      return [...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]
    }),
    shapes:channels.map(s=>shapes[s]())
  })
  const reset=()=>{
    hero.root.position.setScalar(0)
    scene.position.setScalar(0)
    scene.quaternion.identity()
    act(r,0)
  }
  for(const [name,count] of Object.entries(clips)){
    const frames=count*(legacy?1:substeps[name]||1)
    if(legacy&&['Idle','Feather','Lineup'].includes(name))continue
    reset()
    const samples=motion[name]=[]
    const gait=name==='Walk'||name==='Run',run=name==='Run'
    // Advance one exact stride over the baked cycle. Phase zero is heel strike.
    const speed=run?4.15:1.69,dt=(run?2.74:1.585)/speed/frames
    const step=i=>{
      hero.root.position.z+=speed*dt
      const mark=hero.pose(.22+Math.sin(tau*i/frames)*.13,dt,speed,0,0,0)
      scene.position.setScalar(0)
      return mark
    }
    if(gait){
      hero.pose(0,1,0,0,0,0)
      for(let i=0;i<6*frames;i++)step(i)
      for(let i=0;i<=frames;i++)if(step(i)&&pos(b.right_foot).z>0)break
    }
    let miss=0
    for(let i=0;i<frames;i++){
      const t=i/fps
      if(gait){
        if(i)step(i)
        r.shape('Blink',0)
      }else if(name==='Lineup'){
        miss=Math.max(miss,illustration(r,t))
      }else if(name==='Aim'){
        // Two controlled drills. The practice arena supplies real projectiles.
        // In the studio the SAME grey arrow stays nocked on both let-downs.
        const raised=i>=frames/2,u=(i%(frames/2))/(frames/2)
        const pull=fade(u,.055,.42)*fade(u,.952,.593)
        const g={family:'bow',move:'volley',step:0,pull,weight:pull,raised,x:0,aim:.19*pull,recoil:0}
        hero.combat(.18+.14*Math.sin(t*tau*fps/frames),{family:'bow',motionPose:g})
        const d=pull*(raised?.886:.945),q=b.Qixue.getWorldQuaternion(new T.Quaternion())
        const contact=b.Qixue.localToWorld(nock(d).multiplyScalar(.01)).multiplyScalar(100)
        r.arrow(shaftPose(contact,q,d))
        miss=Math.max(miss,r.arms(-1,contact,archerHand(q),V(-1+.861*d,-.42+.61*d,-.47-.91*d),hook))
        r.shape('Pinch',1)
      }else{
        const a=act(r,t,name==='Feather')
        miss=Math.max(miss,...a.misses)
      }
      samples.push(record())
    }
    samples.push(samples[0])
    console.log(name,frames,'frames',gait?'':(' / maximum IK shortfall '+miss.toFixed(4)+' cm'))
  }
  return {channels,motion}
}
// The asymmetrical guard in mifuyu-front.png. Keep the same actual left
// grip and grey vane as in the measured, balanced #128 breath cycle.
export function illustration(r,t){
  act(r,t)
  const b=r.ref,a=t*tau/7,sway=Math.sin(a),breath=Math.sin(2*a)
  b.pelvis.position.set(-3.66+.22*sway,91.64+.079*breath,-1.73).multiplyScalar(.01)
  b.pelvis.rotation.set(-.017,-.054,.041)
  b.spine.rotation.z=-.158+.003*sway
  b.ribs.rotation.z=.064
  b.nape.rotation.x+=.073
  b.head.rotation.x=-.013+.008*breath
  b.head.rotation.z=.037
  const right=r.legs(-1,V(-26.43,9.3,4.02),Q(0,-.184),V(-.17,0,1))
  const left=r.legs(1,V(3.27,9.3,-3.47),Q(0,.358),V(.18,0,1))
  const p=V(34.55+.14*sway,101.47+.33*breath,26.87+.24*sway)
  const q=Q(-.107).multiply(Q(0,1.21,-.009))
  const palm=archerHand(q.clone().multiply(Q(0,-.345)))
  b.Qixue.quaternion.copy(palm).invert().multiply(q)
  const gripError=r.arms(1,p,palm,V(.37,-1.27,.67),grip)
  const tab=V(.0555,.0439,-.0067)
  b.Quiver.position.add(tab.clone().applyQuaternion(b.Quiver.quaternion))
  b.Quiver.position.y+=.023
  b.Quiver.rotation.set(.412,.027,-.225)
  b.Quiver.position.sub(tab.applyQuaternion(b.Quiver.quaternion))
  const grey=r.seat()
  r.arrow(grey)
  const pad=grey.p.clone().add(V(-2.342,.899,4.86+.016*breath).applyQuaternion(grey.q))
  const brush=r.arms(-1,pad,Q(-.274,.657,-.747),V(.058,-.32,-1.28),V(1.45,-14.31,3.34))
  return Math.max(left,right,gripError,brush)
}
