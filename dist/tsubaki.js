import * as T from './vendor/three.js'
import {V,clamp,lerp,fade,sin,cos,PI,tau} from './geometry.js'
import {characterModel,cardClip,gaitClip} from './character-model.js'
import {guestMotion} from './guest-motion.js'

export async function tsubaki(){
  const r=await fetch('./art/tsubaki.bin')
  if(!r.ok)throw Error('Tsubaki '+r.status)
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  return equipTsubaki(await new T.ObjectLoader().parseAsync(data))
}

const Q=()=>new T.Quaternion(),up=V(0,1,0)
// Heel peg, ball and toe in the boot's own frame. Undo the splay in the bind pose.
function landing({x,z,lift,pitch,yaw},s,goal,boot,fighting){
  const height=Math.max(.13*cos(pitch)-.0377*sin(pitch),.13*cos(pitch)+.15*sin(pitch),.128*cos(pitch)+.201*sin(pitch))
  goal.set(x*.01*(fighting?.88:1)+s*.012,height+lift*.01,z*.01*(fighting?.9:1))
  boot.setFromEuler(new T.Euler(pitch,yaw,0,'YXZ')).multiply(Q().setFromAxisAngle(up,s<0?.25:-.307))
}

// Move the brocade, lining and bound edges together, with zero displacement at the obi.
function drape(model,{pelvis,legs}){
  const panels=model.children.filter(m=>m.name.startsWith('skirt_')).map(m=>{
    const p=m.geometry.attributes.position
    return {p,rest:p.array.slice()}
  })
  const knee=V(),ankle=V()
  return ()=>{
    let front=0,back=0,width=0
    for(const {thigh,foot} of legs){
      const shin=foot.parent
      knee.copy(shin.position).applyQuaternion(thigh.quaternion).add(thigh.position)
      ankle.copy(foot.position).applyQuaternion(shin.quaternion).applyQuaternion(thigh.quaternion).add(knee)
      front=Math.max(front,knee.z-.1,ankle.z-.13)
      back=Math.max(back,-knee.z-.084,-ankle.z-.11)
      width=Math.max(width,Math.abs(knee.x)-.14,Math.abs(ankle.x)-.22)
    }
    const lift=Math.max(0,.99-pelvis.position.y-.018)
    for(const {p,rest} of panels){
      for(let j=0;j<rest.length;j+=3){
        const x=rest[j],y=rest[j+1],z=rest[j+2],weight=fade(y,.96,.43)
        if(!weight)continue
        const side=fade(z,-.128,.174)
        p.array[j]=x+weight*(2*fade(x,-.18,.18)-1)*width
        p.array[j+1]=y+lift*fade(y,.88,.16)
        p.array[j+2]=z+weight*lerp(-back,front,side)
      }
      p.needsUpdate=true
    }
  }
}

export function equipTsubaki(model){
  const motion=guestMotion(model,landing)
  const {root,pelvis,arms,legs,driver}=motion,[right,left]=legs
  const skin=characterModel('tsubaki',root,on=>{model.visible=!on})
  // Tsubaki has her own avatar/root rather than borrowing the player's rig.
  root.addEventListener('added',()=>skin.start())
  root.addEventListener('removed',()=>skin.stop())
  const skirt=drape(model,motion),lash=kaeritoge(model,right.hand,left.hand)
  const cup=model.children.filter(m=>m.name.startsWith('LeftCup_'))
  const body=model.children.filter(m=>m.isMesh&&!/^(arms_|Kaeritoge_|RightGrip_|LeftCup_|body_(Sleeve|Cuff))/.test(m.name))
  const local=b=>root.worldToLocal(b.getWorldPosition(V()))
  const held=legs.map(({hand})=>({p:local(hand),q:hand.getWorldQuaternion(Q())}))
  const forward=V(0,0,1),grip=Q().setFromUnitVectors(V(...model.userData.axis),forward)
  const {wrist,wristAt,reachHand}=arms
  let release=0
  function carry(p){
    const g=p?.motionPose,weight=p?1:motion.gait
    const guard=p?.guard||0,cast=p?.cast||0,ready=p?.charge||0
    const lift=pelvis.position.y-.99
    release=g?.weight||0
    for(const [i,limb] of legs.entries()){
      const source=i?driver.offhand:driver.grip,from=local(source)
      wrist.copy(held[i].q)
      wristAt.copy(held[i].p)
      wristAt.y+=lift
      if(!p){
        wristAt.x+=limb.s*.028
        wristAt.y+=(from.y-.965)*.32
        wristAt.z+=.102+.23*from.z
        wrist.multiply(Q().setFromAxisAngle(up,.14*from.z))
      }else if(i){
        // Open the supporting palm and withdraw it from the casting line.
        wristAt.x+=.11*release-.1*guard
        wristAt.y+=.1*guard-.114*release+.042*cast
        wristAt.z+=.105*guard+.05*cast-.22*release
        wrist.premultiply(Q().setFromAxisAngle(V(0,0,1),-release*.93+.58*guard))
      }else{
        wristAt.y+=.09+.09*ready+.21*cast
        wristAt.z+=.114+.13*guard
        wristAt.x-=.082*cast
        // Bring the ferrule past the front of the skirt before cutting across the torso.
        from.x=Math.min(.18,from.x)
        from.z=Math.max(from.z,.37+.24*fade(Math.abs(from.x),.54,.12))
        from.y=Math.max(from.y,pelvis.position.y+.14)
        wristAt.lerp(from,release)
        const aim=root.getWorldQuaternion(Q()).invert().multiply(source.getWorldQuaternion(Q()))
        const axis=forward.clone().applyQuaternion(aim)
        if(axis.z<.4)aim.premultiply(Q().setFromUnitVectors(axis,V(axis.x,axis.y,.55).normalize()))
        aim.multiply(grip)
        wrist.slerp(aim,release)
      }
      reachHand(limb,weight)
    }
    for(const m of cup)m.morphTargetInfluences[0]=release
    skirt()
  }
  const weapon={
    family:'whip',reach:3.92,start:V(),end:V(),
    apply(){release=0},
    equip(family,tint){lash.cord.emissive.setHex(tint).multiplyScalar(.05)},
    hide(){lash.cord.emissive.setHex(0)},
    pose(t,drive,fall,sheath,pivot,g,mark){
      lash.bend(t,release,g,mark)
      lash.joints[0].getWorldPosition(this.start)
      lash.joints.at(-1).getWorldPosition(this.end)
    }
  }
  return {root,head:motion.head,weapon,get bob(){return motion.bob},
    guest:{name:'椿',family:'whip',style:'coil',portrait:model.userData.portrait},
    firstPerson(on){skin.visible(!on);for(const m of body)if(on)m.layers.disable(0);else m.layers.enable(0)},
    pose(t,...args){
      const step=motion.pose(t,...args);skin.sample(gaitClip(args[1]),t)
      carry()
      lash.bend(t,0)
      return step
    },
    combat(t,p){
      motion.combat(t,p);carry(p)
      const c=p.castAction;skin.sample(c?cardClip(c.id,c.move,'tsubaki'):'Idle',t,c?.progress??null)
    }
  }
}

// Fit one continuous braid to the two hands or to the current duel contact.
// A travelling loop takes up slack. Only the ivory tip reaches the mark.
function kaeritoge(model,right,left){
  const joints=model.getObjectByName('KaeritogeCurve').children,n=joints.length-1
  const cord=model.getObjectByName('Kaeritoge_Lash').material
  const {axis,outlet,length}=model.userData
  const inHand=hand=>joints.map(j=>hand.worldToLocal(j.getWorldPosition(V())))
  const R=inHand(right),L=inHand(left)
  const base=joints.map(()=>V()),wave=joints.map(()=>V()),points=joints.map(()=>V())
  const a=V(),b=V(),d=V(),tmp=V(),prev=V(),x=V(),y=V(),z=V(),q=Q(),matrix=new T.Matrix4()
  const r=new T.Matrix4(),l=new T.Matrix4(),inv=new T.Matrix4()
  function fit(k){
    let total=0
    for(let i=0;i<=n;i++){
      const v=points[i].copy(base[i]).addScaledVector(wave[i],k)
      v.y=Math.max(.025,v.y)
      if(i)total+=v.distanceTo(points[i-1])
    }
    return total
  }
  function bend(t,release,g,mark){
    right.updateWorldMatrix(true,false);left.updateWorldMatrix(true,false)
    inv.copy(model.matrixWorld).invert()
    r.multiplyMatrices(inv,right.matrixWorld);l.multiplyMatrices(inv,left.matrixWorld)
    a.fromArray(outlet).applyMatrix4(r)
    d.fromArray(axis).transformDirection(r)
    const sweep=/^(sweep|spin|wheel)$/.test(g?.move),turn=t*7.8+(g?.x||0)*2.15
    if(release){
      tmp.copy(mark).applyMatrix4(inv)
      const reach=Math.max(g.reach,fade(Math.abs(g.offset),.19,.008)*fade(tmp.z,1,3))
      b.set(-.82-.68*g.x,Math.max(.11,.72+.55*g.y),1.53+.34*cos(turn))
      b.lerp(tmp,reach)
    }
    // Lift the turns off the palm (+Z) and slide them past the fingers (+Y)
    // before uncoiling. Reverse the same path for the catch.
    const uncoil=fade(release,.138,.97),toss=fade(release,.138,.33)*(1-uncoil)
    const slide=.206*fade(release,0,.148),lift=.091*fade(release,0,.077)
    for(let i=0;i<=n;i++){
      const f=i/n,p=base[i],w=wave[i],palm=L[i]
      tmp.set(palm.x,palm.y+slide,palm.z+lift).applyMatrix4(l)
      p.copy(R[i]).applyMatrix4(r).lerp(tmp,fade(f,.028,.361))
      w.set(0,f<.355?-(sin(PI*f/.355)**2):0,0)
      if(i<3){
        p.copy(a).addScaledVector(d,i*length/n);w.setScalar(0)
      }else if(release){
        const u=(i-2)/(n-2),k=sin(PI*u),phase=tau*u-turn
        p.lerp(tmp.copy(base[2]).lerp(b,u),uncoil)
        p.addScaledVector(tmp.set(.195,.14,.34),toss*fade(f,.21,.39))
        w.lerp(tmp.set(-.43+.96*sin(phase),(.52+.39*cos(phase))*(sweep?.5:1),.88+.39*cos(phase)).multiplyScalar(k),uncoil)
      }
    }
    let low=-.43*(1-fade(uncoil,0,.24)),high=1.7
    for(let i=0;i<12;i++){
      const mid=(low+high)/2
      if(fit(mid)<length)low=mid
      else high=mid
    }
    // Equal arc-length stations and parallel transport keep the plaits from twisting.
    const step=fit((low+high)/2)/n
    let j=1,at=0
    for(let i=0;i<=n;i++){
      let h=points[j].distanceTo(points[j-1])
      while(at+h<i*step&&j<n){at+=h;j++;h=points[j].distanceTo(points[j-1])}
      joints[i].position.lerpVectors(points[j-1],points[j],clamp((i*step-at)/Math.max(h,1e-8)))
    }
    prev.copy(d);x.set(-.798,-.167,0).transformDirection(r)
    for(let i=0;i<=n;i++){
      if(!i)y.copy(d)
      else y.subVectors(joints[Math.min(n,i+1)].position,joints[i-1].position).normalize()
      x.applyQuaternion(q.setFromUnitVectors(prev,y)).projectOnPlane(y).normalize()
      z.crossVectors(x,y)
      joints[i].quaternion.setFromRotationMatrix(matrix.makeBasis(x,y,z)).normalize()
      prev.copy(y)
    }
  }
  return {bend,cord,joints}
}
