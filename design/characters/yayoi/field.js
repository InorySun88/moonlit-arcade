import * as T from '../../../dist/vendor/three.js'
import {V,PI,tau,clamp,fade,lerp,sin,cos} from '../../../dist/geometry.js'
import {createYinling,portraitMaps} from '../../../dist/yinling.js'
import {arcAt,footwork,gesture} from '../../../dist/strikes.js'
import {rigFor,q} from './model/motion.js'

const stride=.873,up=V(0,1,0)
const rot=(x,y,z)=>q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
// Foot rolls about a different toe and heel on each last. Extract the original
// lift before adding the offset for Yayoi's much shorter, lower boot.
const sourceSole=(c,s)=>Math.max(.11*c-.017*s,.1073*c+.1912*s,.1061*c+.2173*s,.0993*c+.235*s)
export const bootSole=(c,s)=>Math.max(.088*c-.0382*s,.088*c+.1514*s,.0832*c+.1631*s)

export function puppeteer(model,kit){
  // PR 119's source of truth for body motion. Never render the sample rig.
  const blank=new T.Texture()
  const hero=createYinling(Object.fromEntries(portraitMaps.map(k=>[k.split('-').pop(),blank])),kit)
  const source=hero.root,find=k=>source.getObjectByName(k)
  const rig=rigFor(model),{entries:b,limbs,relative}=rig
  const {pelvis,Bob,Skirt,Winder,Bow,StarCore,ReverseSand}=b
  const torso=['pelvis','spine','ribs','neck','head'].map(k=>[find(k),b[k]])
  const hips=torso[0][0],left=limbs[1],rest=V(),step=new T.Euler()
  const feet=limbs.map((l,i)=>({leg:l,joint:find((i?'left':'right')+' foot'),goal:V(),angle:q()}))
  const hands=['right hand','left hand'].map(k=>({joint:find(k),p:V()}))
  const toBody=o=>source.worldToLocal(o.getWorldPosition(V())).multiplyScalar(stride)
  // On the field the skirt can meet a high knee or a trailing boot. Expand
  // just the cloth and its stitching, in skinned model space. Use the support
  // of each tapering leg at this height and keep the folds and lining together.
  const joints=limbs.flatMap(l=>[l.thigh,l.shin,l.foot])
  const legs=joints.map(()=>V())
  model.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||!mesh.name.startsWith('Skirt_'))return
    mesh.material=mesh.material.clone()
    mesh.material.onBeforeCompile=s=>{
      s.uniforms.legs={value:legs}
      s.vertexShader='uniform vec3 legs[6];\n'+s.vertexShader.replace('#include <skinning_vertex>',`
        #include <skinning_vertex>
        vec3 hips=.5*(legs[0]+legs[3]);
        vec2 radial=normalize(transformed.xz-hips.xz);
        float freeCloth=1.-smoothstep(.81,.978,position.y);
        float envelope=0.;
        for(int i=0;i<6;i+=3){
          vec3 a=legs[i],b=legs[i+1],c=legs[i+2];
          float thigh=1.-smoothstep(b.y+.024,a.y+.107,transformed.y);
          float shin=clamp((b.y-transformed.y+.025)/max(.015,b.y-c.y),0.,1.);
          float high=dot(mix(a,b,thigh).xz-hips.xz,radial)+mix(.085,.093,thigh);
          float low=dot(mix(b,c,shin).xz-hips.xz,radial)+.079;
          envelope=max(envelope,max(high,low*smoothstep(-.06,.02,b.y-transformed.y)));
        }
        float level=clamp((.982-position.y)/.572,0.,1.);
        float bell=.071+.184*level+.021*sin(3.1416*level)+radial.x*radial.x*(.007+.034*level);
        float moveOut=max(0.,envelope-bell);
        transformed.xz+=radial*freeCloth*moveOut;
        transformed.y+=.34*level*freeCloth*moveOut;
      `)
    }
  })
  const blade={family:'special',start:V(),end:V(),second:{family:'special'}}
  let gaitBlend=0,jogBlend=0
  function frame(time,dt,speed,turn,ground,c=null,t=0){
    source.position.copy(model.parent.position).divideScalar(stride)
    source.rotation.y=model.parent.rotation.y
    hero.pose(time,dt,speed/stride,turn,0,0,ground,speed/stride)
    const weight=c?fade(t,0,Math.min(.146,c.impact*.58))*(1-fade(t,c.span-.175,c.span)):0
    const attack=c&&!c.magic&&c.hits.length
    const arc=attack?arcAt(c,t):null,g=arc?gesture(c,t):null,travel=g&&footwork(c,t,g)
    const wind=travel?.wind||0,hit=travel?.strike||0,lift=travel?.lift||0
    const cast=c?.magic?sin(PI*t/c.span)**2:0
    const release=g?.recoil||0,pull=g?.pull||0,follow=g?fade(t,c.last-.012,c.last+.1)*(1-fade(t,c.last+.15,c.span)):0
    const drive=arc?travel.forward*Math.max(arc.weight,travel.sink):0
    const ease=1-Math.exp(-dt*12)
    gaitBlend+=(fade(speed,0,1.18)-gaitBlend)*ease
    jogBlend+=(fade(speed,1.39,3.49)-jogBlend)*ease
    const walking=gaitBlend*(1-weight),run=jogBlend*(1-weight)
    // Capture the walking support before sampling combat. The last frames of
    // each technique return to a live stance without resetting the stride phase.
    const read=f=>{
      pelvis.position.lerp(rest.copy(hips.position).multiplyScalar(stride*.01),f)
      for(const [a,d] of torso)d.quaternion.slerp(a.quaternion,f)
      for(const {joint,goal,angle} of feet){
        const orientation=source.quaternion.clone().invert().multiply(joint.getWorldQuaternion(q()))
        const {x}=step.setFromQuaternion(orientation,'YXZ'),p=toBody(joint)
        p.y+=bootSole(cos(x),sin(x))-stride*sourceSole(cos(x),sin(x))
        goal.lerp(p,f);angle.slerp(orientation,f)
      }
      for(const {joint,p} of hands)p.lerp(toBody(joint),f)
    }
    read(1)
    if(c){
      if(g){
        arc.aim=-.09
        Object.assign(g,{x:arc.x,y:arc.y,reach:arc.reach,aim:arc.aim})
      }
      hero.combat(time,{family:c.family,motionPose:g,arc,feet:travel,wind,follow,cast,
        guard:c.move==='guard'?cast:0,swing:arc?.reach||0,hop:travel?.air||0,
        charge:.11+.43*drive,multi:c.hits.length>1,thrust:c.pierce})
      read(weight)
    }
    if(c&&!c.ranged){
      // Prismatic melee borrows a longer stance (and a two-handed crouch on
      // the hammer beat). Shorten the step around the planted lead foot.
      pelvis.position.y=Math.max(.691,pelvis.position.y)
      for(const {goal} of feet){
        goal.z=lerp(goal.z,clamp(goal.z,pelvis.position.z-.354,pelvis.position.z+.349),weight)
        goal.y-=.578*weight*Math.max(0,goal.y-.184)
      }
    }
    // Keep the red-sun tuck below her high waistband. The source has a much
    // longer shin and a high heel, so copying its airborne ankle folds the knee
    // past the waist on this rig.
    if(travel?.vault){
      for(const {goal,leg} of feet){
        goal.y=lerp(goal.y,.106,travel.vault*(leg.s<0?.69:.56))
        goal.z=lerp(goal.z,pelvis.position.z+leg.s*-.12,travel.vault*.34)
      }
    }
    model.position.y=lift*stride
    pelvis.position.y-=.023
    b.head.rotation.x+=.052+.073*wind-.047*release
    b.neck.rotation.z+=.021*sin(time*2.14)-.05*cast
    // Lower the hip rather than dragging a planted foot backwards when a
    // shortened leg would otherwise overextend.
    for(const {leg,goal} of feet){
      const d=relative(leg.thigh).sub(goal)
      const length=leg.shin.position.length()+leg.foot.position.length()-.0003
      pelvis.position.y-=Math.max(0,d.y-Math.sqrt(Math.max(0,length**2-d.x*d.x-d.z*d.z)))
    }
    for(const {leg,angle,goal} of feet){
      // A folded ankle can pitch almost vertical. Its lateral axis still gives the knee bearing.
      const side=V(1,0,0).applyQuaternion(angle)
      rig.leg(leg,goal,angle,Math.atan2(-side.z,side.x))
    }
    const sweep=(arc?.x||0)*weight,high=(arc?.y||0)*weight
    const reach=(arc?.reach||0)*weight,raised=g?.raised?weight:0
    const toss=(g?.step%2?-1:1)*release,travelZ=hands[0].p.z
    const gait=clamp(travelZ,-.22,.32)*(1-weight)
    // The one-metre length below the fist must clear both the swinging hem
    // and the paving. The top, not the ferrule, leads the release.
    const inclination=.32+.369*walking+.207*run+.22*gait+.37*release+.47*reach-.134*raised+.21*weight-.18*pull+.17*cast
    const yaw=.023*sin(2.4*time)+.267*sweep-.22*pull+.191*toss
    const roll=-.164+.086*sweep-.137*wind+(c&&!c.ranged?.226*weight:0)+.126*release-.137*cast
    const direction=rot(inclination,yaw,roll)
    const center=V(-.319-.041*run-.023*cast+.036*sweep-.042*pull+.025*reach-.034*weight,
      1.012+.022*sin(time*2.05)-.134*walking+.029*run+.078*raised+.048*high+.091*pull-.037*reach+.053*cast,
      .164+.52*gait+.126*reach+.057*drive-.025*pull+.044*weight+.038*release+.057*cast)
    center.y=Math.max(center.y,up.clone().applyQuaternion(direction).y+.038+.022*run)
    rig.carry(center,direction)
    // The left palm conducts the cast. Between attacks the real walking arm
    // drives its counter-swing with the fingers relaxed.
    const elbow=relative(left.arm),h=hands[1].p
    h.x=clamp(h.x,.232,.352)
    h.y=clamp(h.y,.803,1.02)
    h.lerp(V(.233+.104*pull-.071*sweep,.994+.128*pull+.13*cast+.087*high+.051*hit,
      .272+.073*release+.086*reach-.121*pull),weight)
    const palm=rot(.19+weight*.98+.29*cast,-.078-.54*weight,.093+.249*weight)
    rig.solve(left.arm,left.elbow,left.hand,h.sub(elbow).clampLength(.167,.414).add(elbow),V(.72,-1,-.76),palm)
    left.digits.morphTargetInfluences[0]=.16*run+.42*pull
    const phase=c?fade(t,.01,c.span):0
    rig.rings(tau*phase,-tau*phase*(c?.ultimate?3:1),tau*phase*(c?.hits.length>1?2:1),-.21*wind)
    const blink=time%4.7
    rig.expression(fade(blink,3.45,3.54)*(1-fade(blink,3.581,3.693)),.41*weight,.08*(1-weight))
    Bob.rotation.set(-.053*run-.131*release,-.064*turn,.034*sin(3.7*time))
    Bow.rotation.x=-.097*run-.17*release
    Winder.rotation.set(-.15*run+.046*sin(time*2.37),.128*turn,.106*sin(time*3.1)+.19*drive)
    joints.forEach((o,i)=>legs[i].copy(relative(o)))
    Skirt.rotation.set(.054*run,.063*turn,-.61*pelvis.rotation.z)
    for(const [i,l] of limbs.entries()){
      l.panel.rotation.x=-.48*(legs[i*3+1].z-pelvis.position.z)-.059*run
      l.lock.rotation.x=-.057*run+.022*sin(4*time+l.s)
      l.cape.position.y=.1185+.018*weight
      l.cape.rotation.set(-.084+run*.072-.11*weight,.094*turn,l.s*(.052+.071*run+.12*weight))
    }
    ReverseSand.getWorldPosition(blade.start)
    StarCore.getWorldPosition(blade.end)
    return g
  }
  return {frame,blade}
}
