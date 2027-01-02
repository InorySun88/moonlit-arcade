import * as T from './vendor/three.js'
import {V,clamp,lerp,fade,sin,cos,PI,tau} from './geometry.js'
import {characterModel} from './character-model.js'
import {cardMotion} from './card-motions.js'
import {guideWhip,fitBrocade,steadyGrip} from './tsubaki-contact.js'
import {locomotion,dress,gaits} from './locomotion.js'

export async function tsubaki(){
  const r=await fetch('./art/tsubaki.bin')
  if(!r.ok)throw Error('Tsubaki '+r.status)
  const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
  return equipTsubaki(await new T.ObjectLoader().parseAsync(data))
}

const Q=()=>new T.Quaternion(),up=V(0,1,0)

// The fallback .bin has no pleat bones. Keep all five skirt meshes together
// and limit the lift when a deep lunge takes a knee above the waist.
function drape(model,{pelvis,legs}){
  const panels=model.children.filter(m=>m.name.startsWith('skirt_')).map(m=>{
    if(m.name==='skirt_Lining'){
      m.material=m.material.clone() // shared with the bodice
      m.material.side=T.FrontSide
    }
    const p=m.geometry.attributes.position
    return {p,rest:p.array.slice()}
  })
  const probes=legs.map(({thigh,foot,s})=>({
    thigh,foot,s,knee:V(),ankle:V(),toe:V(),heel:V(),
    start:foot.position.clone().add(foot.parent.position).add(thigh.position)
  }))
  const q=Q()
  return ()=>{
    let swing=0
    for(const {thigh,foot,s,knee,ankle,toe,heel,start} of probes){
      const shin=foot.parent
      q.copy(thigh.quaternion)
      knee.copy(shin.position).applyQuaternion(q).add(thigh.position)
      ankle.copy(foot.position).applyQuaternion(q.multiply(shin.quaternion)).add(knee)
      heel.set(-s*.009,-.126,-.034).applyQuaternion(q.multiply(foot.quaternion)).add(ankle)
      toe.set(s*.053,-.112,.183).applyQuaternion(q).add(ankle)
      swing=Math.max(swing,ankle.distanceTo(start))
    }
    const active=fade(swing,.005,.075)
    const lift=Math.max(0,.99-pelvis.position.y-.018)
    for(const {p,rest} of panels){
      for(let j=0;j<rest.length;j+=3){
        const x=rest[j],y=rest[j+1],z=rest[j+2],weight=clamp((1.025-y)/.345)
        if(y>=1.15)continue
        const r=Math.hypot(x,z),nx=x/r,nz=z/r,lower=fade(y,.86,.55)
        let delta=0,raise=0
        // Project each knee and boot onto the panel's radius. Blend the
        // knee support into the boot at the bottom, where the skirt flares.
        for(const {knee,ankle,toe,heel} of probes){
          const near=knee.x*nx+knee.z*nz,far=Math.max(ankle.x*nx+ankle.z*nz+.04,toe.x*nx+toe.z*nz,heel.x*nx+heel.z*nz)
          const across=fade(Math.abs(knee.x*nz-knee.z*nx),.4,.195)
          const thigh=Math.max(0,near-.04)*across
          const high=fade(ankle.y,-.43,-.18)*fade(far,.09,.24)
          const boot=Math.max(thigh*(.65+.35*high),far-.055-.09*fade(y,.63,.235))
          const upper=Math.max(high,fade(knee.y,-.3,-.08)*fade(near,.05,.195)),reach=lerp(weight,clamp((1.15-y)/.43),upper)
          delta=Math.max(delta,reach*lerp(thigh,boot,Math.max(lower,high*fade(y,1.07,.775))))
          raise=Math.max(raise,reach*Math.max(across*fade(near,.06,.22)*(knee.y+.5),high*(ankle.y+.415))*fade(y,.2,.62))
        }
        delta*=active;raise=Math.min(.32,raise)*active
        p.array[j]=x+nx*delta
        p.array[j+1]=y+raise+lift*fade(y,.8,.27)
        p.array[j+2]=z+nz*delta
      }
      p.needsUpdate=true
    }
  }
}

export function equipTsubaki(model,gait=gaits.tsubaki){
  const motion=locomotion(model,gait)
  const {root,pelvis,arms,legs,driver}=motion,[right,left]=legs
  let brocade
  const skin=characterModel('tsubaki',root,on=>{
    model.visible=!on
    brocade?.restore()
    brocade=on?fitBrocade(skin.scene):null
  }),stride=dress(skin,driver,gait,motion.body)
  // Tsubaki has her own avatar/root rather than borrowing the player's rig.
  root.addEventListener('added',()=>skin.start())
  root.addEventListener('removed',()=>{stopFlourish();skin.stop()})
  const guide=guideWhip(skin)
  const skirt=drape(model,motion),lash=kaeritoge(model,right.hand,left.hand)
  const cup=model.children.filter(m=>m.name.startsWith('LeftCup_'))
  const body=model.children.filter(m=>m.isMesh&&!/^(arms_|Kaeritoge_|RightGrip_|LeftCup_|body_(Sleeve|Cuff))/.test(m.name))
  const local=b=>root.worldToLocal(b.getWorldPosition(V()))
  const held=legs.map(({hand})=>({p:local(hand),q:hand.getWorldQuaternion(Q())}))
  const forward=V(0,0,1),grip=Q().setFromUnitVectors(V(...model.userData.axis),forward)
  const {wrist,wristAt,reachHand}=arms,castTo=V()
  let release=0,ownEyes=false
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
        if(release&&model.visible){
          // In eye view and on the fallback, let the loop take the widest
          // part of the sweep while the wrist stays ahead of the shoulder.
          castTo.set(-.18-.19*(g.x||0),pelvis.position.y+.27+.15*(g.y||0),.54+.23*(g.reach||0)+.66*pelvis.position.z)
          from.lerp(castTo,release*.68)
        }
        wristAt.lerp(from,release)
        const aim=root.getWorldQuaternion(Q()).invert().multiply(source.getWorldQuaternion(Q()))
        const axis=forward.clone().applyQuaternion(aim)
        if(axis.z<.4)aim.premultiply(Q().setFromUnitVectors(axis,V(axis.x,axis.y,.55).normalize()))
        aim.multiply(grip)
        wrist.slerp(aim,release)
      }
      reachHand(limb,weight)
      if(!i&&release&&model.visible)steadyGrip(limb.hand,fade(release,.1,.65))
    }
    for(const m of cup)m.morphTargetInfluences[0]=release
    if(model.visible&&!ownEyes)skirt()
  }
  let loading,film,start,elapsed=-1,frame=-1
  function stopFlourish(){
    loading?.abort();loading=null
    film?.dispose();film=null
    elapsed=frame=-1
  }
  function flourish(){
    stopFlourish()
    start=null;elapsed=0
  }
  function renderFlourish(renderer,foe,motion,audio,t){
    if(elapsed<0||loading||!skin.scene)return false
    if(!film){
      const request=loading=new AbortController()
      import('./tsubaki-flurry.js').then(({thornFlurry})=>thornFlurry(skin.tier==='lite',!!foe,request.signal)).then(next=>{
        if(request.signal.aborted)return next.dispose()
        film=next;loading=null
      }).catch(e=>{
        if(request.signal.aborted)return
        stopFlourish();console.warn('返棘·连斩载入失败',e)
      })
      return false
    }
    start??=t
    elapsed=t-start
    if(elapsed>=film.duration||elapsed<0){stopFlourish();return false}
    const next=Math.floor(elapsed*30)
    frame=film.accents.find(f=>frame<f&&f<next)??next
    film.render(renderer,skin.scene,foe,frame,motion,audio)
    return true
  }
  const weapon={
    family:'whip',reach:3.92,start:V(),end:V(),
    apply(){release=0},
    equip(family,tint){lash.cord.emissive.setHex(tint).multiplyScalar(.05)},
    hide(){lash.cord.emissive.setHex(0)},
    pose(t,drive,fall,sheath,pivot,g,mark){
      lash.bend(t,release,g,mark)
      guide.aim(mark)
      lash.joints[0].getWorldPosition(this.start)
      lash.joints.at(-1).getWorldPosition(this.end)
    }
  }
  return {root,head:motion.head,weapon,get bob(){return motion.bob},
    // Her authored clips plant both feet. Only the drawn rig and the first-person view sway.
    get sideStep(){return skin.tier&&!ownEyes?0:1},
    renderFlourish,stopFlourish,pauseFlourish:()=>film?.pause(),
    get flourishTime(){return elapsed},get flourishHits(){return film?.hits},
    guest:{name:'椿',family:'whip',style:'coil',portrait:model.userData.portrait,gesture:'返棘·连斩',flourish},
    firstPerson(on){ownEyes=on;skin.visible(!on);for(const m of body)if(on)m.layers.disable(0);else m.layers.enable(0)},
    pose(t,...args){
      brocade?.restore()
      guide.restore()
      const step=motion.pose(t,...args);stride.walk(t,args[0],args[1])
      brocade?.fit(driver.stride,stride.gait)
      carry()
      lash.bend(t,0)
      return step
    },
    combat(t,p){
      brocade?.restore()
      // Idle is shared with the walking mixer. Hand it back at full weight
      // before sampling combat, even when the player entered at a sprint.
      if(stride.gait){stride.stop();stride.walk(t,0,0)}
      motion.combat(t,p);carry(p)
      const c=p.castAction,take=c?cardMotion('tsubaki',c,skin.has):null
      guide.play(t,guide.sample(c,take))
      brocade?.fit()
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
