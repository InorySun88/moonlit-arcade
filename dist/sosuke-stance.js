import * as T from './vendor/three.js'
import {V,clamp,fade,lerp} from './geometry.js'

// Work in the animated rib cage's frame. Saikaze hangs from the rear fist.
// Rolling the palms about their grip points must leave the whole spear in place.
function sosukeStance(scene){
  const bone=name=>scene.getObjectByName(name),ribs=bone('Ribs'),spear=bone('Saikaze')
  const Q=()=>new T.Quaternion(),chest=Q(),delta=Q(),y=V(0,1,0),z=V(0,0,1)
  const saved=[ribs,spear],offset=V()
  const guide=['LeftPalm','LeftDigits','LeftNails'].map(name=>bone(name).morphTargetInfluences)
  const relax=guide.map(()=>0),shaft=V(),base=V(),bracer=new T.Line3()
  const upper=V(),lower=V(),shoulder=V(),joint=V(),wrist=V(),grip=V(),target=V()
  const axis=V(),pole=V(),palm=V(),cross=V(),dir=V(),u=Q(),v=Q(),h=Q(),roll=Q()
  const approach=V(),guideRest=V(-.0246,-.0756,.012)
  const guideArm=bone('LeftArm'),guideForearm=bone('LeftElbow'),guideHand=bone('LeftHand')
  function authoredGuidePoint(out){
    return out.copy(guideRest).applyQuaternion(guideHand.quaternion).add(guideHand.position)
      .applyQuaternion(guideForearm.quaternion).add(guideForearm.position)
      .applyQuaternion(guideArm.quaternion).add(guideArm.position)
  }
  // An immediately preceding high recovery places the free hand high and forward.
  // Follow that measured pose, not a card name; an idle start needs no detour.
  let back=0,applied=false,late=0,carried=0,lastAge=-1,previous='',guideElbow=0
  function catchShaft(centre,reach,sweep,age){
    guideElbow=0
    if(age<.035){
      // The rear grip is near the butt after a played card, not after idle.
      // If the hands already held the shaft, don't dart across the jacket
      // chasing it while the two animations blend: it returns to the hand.
      carried=Math.max(carried,fade(-back,.30,.45))
      if(sweep)late=Math.max(late,fade(grip.y,-.012,.041)*fade(grip.z,.36,.405))
    }
    const along=dir.subVectors(grip,base).dot(shaft)
    const gap=dir.cross(shaft).length()
    if(!sweep&&age<.09&&gap>.05){
      // A free guide hand sweeping up beside the raised chest strap has
      // to clear both its edging and the passing shaft.
      const band=fade(grip.y,-.13,-.010)*fade(grip.y,.24,.155)*fade(grip.x,-.11,-.17)
        *fade(grip.z,.23,.275)*fade(grip.z,.41,.36)
      const pass=band*fade(gap,.05,.085)*fade(age,0,.024)*fade(age,.085,.052)
      approach.set(.018,0,.036)
      dir.subVectors(grip,base).addScaledVector(shaft,-dir.dot(shaft)).normalize()
      approach.addScaledVector(dir,Math.max(0,-approach.dot(dir)))
      grip.addScaledVector(approach,pass)
    }
    if(gap<.002)return
    if(reach){
      const point=pole.copy(base).addScaledVector(shaft,Math.max(along,back+.215))
      if(sweep&&age<.088)late=Math.max(late,fade(point.y,.13,.29)*fade(gap,.20,.35))
      const free=1-Math.max(carried,late)
      reach*=1-carried*(1-late)*fade(age,.123,.109)
      guideElbow=late*fade(age,0,.052)*fade(age,.114,.101)
      let align=1
      if(late&&age<.121){
        // On a high recovery wait ahead of the shoulder. Let the *shaft*
        // come forward to meet the open hand; don't wedge the elbow shut.
        const t=late*fade(age,0,.032)*fade(age,.121,.105)
        const ready=fade(age,.024,.070),height=lerp(.080,.025,fade(age,.072,.094))
        approach.set(Math.max(point.x,lerp(grip.x,.210,ready)),
          Math.min(point.y,lerp(grip.y,height,ready)),
          Math.max(point.z,.345+.090*fade(age,.092,.070)))
        point.lerp(approach,t)
        align=1-t*(1-fade(age,.056,.095))
      }
      // From idle the hands start apart. Turn the open palm toward the
      // shaft first and offer its thumb-side opening, not the palm's back.
      guideElbow=Math.max(guideElbow,.78*free*fade(age,.018,.047)*fade(age,.079,.064))
      reach*=1-free*(1-fade(age,.004,.049))
      delta.setFromUnitVectors(dir.copy(z).applyQuaternion(h),shaft)
      target.copy(centre).applyQuaternion(h).applyQuaternion(delta).negate().add(point)
      const t=reach*fade(target.distanceTo(shoulder),.58,.545)
      grip.lerp(point,t)
      h.premultiply(roll.identity().slerp(delta,t*align+.45*free*(1-t)*fade(age,.021,.059)))
      grip.addScaledVector(dir.set(-.54,.23,0).applyQuaternion(h),t*t*(1-t)*fade(gap,.025,.11))
      if(free&&t>0&&t<1){
        const side=target.set(.766,-.643,0).applyQuaternion(h).projectOnPlane(shaft).normalize()
        approach.copy(base).addScaledVector(shaft,dir.subVectors(grip,base).dot(shaft))
        dir.subVectors(grip,approach)
        const distance=dir.length()
        if(distance>1e-5){
          roll.setFromUnitVectors(dir.multiplyScalar(1/distance),side)
          dir.applyQuaternion(delta.identity().slerp(roll,free*fade(t,.08,.83)))
          grip.copy(approach).addScaledVector(dir,distance)
        }
      }
    }
    const tip=target.set(-.012,-.145,.008).sub(centre).applyQuaternion(h).add(grip)
    const room=bracer.closestPointToPoint(tip,true,dir).distanceTo(tip)
    const distance=dir.subVectors(grip,base).cross(shaft).length()
    const closing=Math.max(late*fade(age,.074,.086)*fade(age,.108,.104),
      sweep?(1-carried)*(1-late)*fade(age,.022,.046)*fade(age,.084,.073):0)
    const open=lerp(fade(distance,.05,.15),fade(distance,.002,.028),closing)*fade(room,.095,.155)
    // A transferred shaft need not be grasped twice. During the blend to a
    // non-catching attack, opening the fingers early can reach through the cuff.
    const retained=carried*(sweep?(1-late)*fade(age,.123,.109):fade(age,.15,.109))
    for(const morph of guide)morph[0]=open*(1-retained)
  }
  function arm(side,rear){
    const a=bone(side+'Arm'),b=bone(side+'Elbow'),hand=bone(side+'Hand')
    const centre=rear?V(.0246,-.0756,.012):guideRest
    saved.push(a,b,hand)
    function aim(angle){
      roll.setFromAxisAngle(z,angle)
      target.copy(centre).applyQuaternion(roll).applyQuaternion(h).negate().add(grip)
    }
    return (weight,age,sweep,t,crossRecovery,longRecovery)=>{
      const carry=rear?fade(t,.028,.092)*fade(t,.168,.108):0
      const slide=fade(t,.09,.128)*(rear?fade(t,.343,.238):fade(t,.363,.268))
      const unwind=fade(t,.208,.27)*fade(t,.338,.27)
      u.copy(a.quaternion)
      v.multiplyQuaternions(u,b.quaternion)
      h.multiplyQuaternions(v,hand.quaternion)
      upper.copy(b.position).applyQuaternion(u)
      lower.copy(hand.position).applyQuaternion(v)
      joint.addVectors(a.position,upper)
      wrist.addVectors(joint,lower)
      grip.copy(centre).applyQuaternion(h).add(wrist)
      if(rear){
        base.copy(spear.position).applyQuaternion(h).add(wrist)
        shaft.copy(y).applyQuaternion(spear.quaternion).applyQuaternion(h).normalize()
        back=dir.subVectors(grip,base).dot(shaft)
        bracer.set(wrist,joint)
        // When the two closed grips pass each other in a non-catching
        // wind-up, keep the rear palm on its authored roll until clear.
        if(!sweep&&age<.100){
          const near=fade(grip.distanceToSquared(authoredGuidePoint(approach)),.15*.15,.11*.11)
          weight*=1-near*fade(age,.100,.060)
        }
      }else{
        shoulder.copy(a.position).applyQuaternion(chest)
        catchShaft(centre,sweep?fade(age,0,.075):0,sweep,age)
      }
      if(!rear&&!sweep&&age>.045&&age<.147){
        // The shaft passes wrist-first before settling into the free hand.
        // Keep the authored forearm and palm roll until it clears the palm.
        dir.subVectors(base,grip).addScaledVector(shaft,-dir.dot(shaft))
        const room=dir.length(),wristSide=dir.dot(approach.copy(y).applyQuaternion(h))
        const near=fade(room,.030,.048)*fade(room,.19,.145)
        const pass=near*fade(wristSide/Math.max(room,.001),.42,.68)*fade(age,.045,.064)*fade(age,.147,.113)
        weight*=1-pass
      }
      // On the shared crossed-arm recoveries, the guide forearm already follows
      // the rear hand in the authored clip. Rolling it into that hand crowds the
      // opposite arm. Preserve that recovery once the real strikes have ended.
      if(!rear&&crossRecovery)weight*=1-fade(age,.531,.550)*fade(age,.776,.714)
      if(rear&&sweep&&age<.125&&late<.15){
        // At belt height the original rear arm already clears the waist.
        weight*=1-fade(age,.062,.075)*fade(age,.121,.100)*
          fade(grip.y,-.08,-.12)*fade(grip.z,.22,.14)
      }
      const bend=rear?upper.angleTo(lower)*180/Math.PI:0
      palm.copy(y).applyQuaternion(h).negate()
      dir.copy(z).applyQuaternion(h)
      lower.normalize()
      const twist=cross.crossVectors(palm,lower).dot(dir),alignment=palm.dot(lower)
      // A high or flared rear elbow has room to roll. Keep the guide arm
      // clear of the jacket as the spear comes back across the body.
      weight*=fade(alignment,.39,-.07)*(rear
        ?Math.max(fade(joint.x,-.16,-.34),fade(joint.y,.11,.25),
          // Roll as the elbow reaches forward, then ease off before the arms cross.
          (.10*fade(joint.z,.16,.21)+.24*fade(joint.z,.255,.30)*fade(bend,113,105))*fade(joint.x,-.09,-.15))
        :fade(wrist.z,.165,.27))
      if(rear){
        // Draw the shoulder back with the butt of the spear on a tight fold.
        const advance=dir.subVectors(wrist,a.position).normalize().z
        // Carry the shoulder forward first to clear the lapel on the way up.
        chest.setFromAxisAngle(y,.11*carry-.07*weight*fade(bend,95,150)*fade(bend,170,155)*advance)
        ribs.quaternion.multiply(chest)
        shoulder.copy(a.position).applyQuaternion(chest)
      }
      let angle=weight*clamp(twist*(.92+.44*fade(alignment,.6,-.55)),-1.1,1.1)
      if(rear){
        aim(angle)
        // Don't straighten a wrist by closing an already folded elbow further.
        const closing=wrist.distanceTo(shoulder)-target.distanceTo(shoulder)
        angle*=1-.8*fade(bend,115,150)*fade(closing,-.005,.024)
      }else angle*=.9
      // On a high recovery the rear wrist would fold into the upper arm.
      // Feed the shaft through the fists. Undo the rear hand's travel in
      // the weapon mount as well as its roll, so the spear never moves.
      if(slide){
        const travel=(rear ? .145 : .07)*slide
        grip.addScaledVector(shaft,travel)
        angle+=(rear ? -.63 : .86)*slide
        if(rear)spear.position.addScaledVector(dir.copy(y).applyQuaternion(spear.quaternion),-travel)
      }
      // During the early cross-body wind-up the grip can feed briefly along
      // the stationary shaft while the forearm clears the near clothing.
      // The grip returns to its authored station before any strike.
      let handoff=0,rolloff=0
      if(rear&&age<.130){
        if(longRecovery){
          const torso=fade(grip.y,.13,.20)*fade(grip.y,.40,.29)*fade(shaft.z,.29,.38)
          handoff=.032*torso*fade(age,.025,.044)*fade(age,.061,.054)
          const low=fade(shaft.z,.35,.24)*fade(grip.y,.045,.085)*fade(grip.y,.22,.135)
          handoff-=.008*low*fade(age,.035,.05)*fade(age,.076,.062)
          rolloff-=.1*low*fade(age,.035,.05)*fade(age,.076,.062)
          const face=fade(grip.y,.43,.52)*fade(Math.abs(grip.x),.12,.04)*fade(grip.z,.08,.025)
          rolloff-=.25*face*fade(age,.071,.083)*fade(age,.115,.101)
        }else if(sweep){
          const high=late
          const before=fade(age,.024,.044)
          const drawBack=fade(age,.0617,.057)
          const part=fade(age,.0636,.0625)
          const after=fade(age,.082,.094)*fade(age,.115,.101)
          handoff=high*(before*(.011*drawBack+.003*part)+.012*after)
          rolloff=high*(-.12*before*fade(age,.063,.0615)-.12*after)
        }
        if(handoff){
          grip.addScaledVector(shaft,handoff)
          spear.position.addScaledVector(dir.copy(y).applyQuaternion(spear.quaternion),-handoff)
        }
      }
      if(rear)angle+=.68*unwind-.18*carry+rolloff
      aim(angle)
      h.multiply(roll)
      // Keep both limb lengths. Start on the authored side of the elbow
      // circle, then let the elbow follow the rolling palm a little.
      axis.subVectors(target,shoulder)
      const d=axis.length(),l=b.position.length(),r=hand.position.length()
      if(d<=Math.abs(l-r)||d>=l+r)return false
      axis.normalize()
      const along=(l*l-r*r+d*d)/(2*d)
      // Keep the tucked elbow below and in front of the shoulder, then
      // turn both elbows out together as the rear hand slides back.
      if(rear&&slide)joint.lerp(dir.set(0,-.15,.12).add(shoulder),.7*slide)
      if(!rear&&guideElbow)joint.lerp(approach.copy(y).applyQuaternion(h).multiplyScalar(r).add(target),.85*guideElbow)
      pole.subVectors(joint,shoulder).projectOnPlane(axis).normalize()
      if(!pole.lengthSq())return false
      palm.copy(y).applyQuaternion(h)
      // A deep fold needs room below the shoulder. On a low thrust the
      // other elbow opens away from the hem.
      const flare=rear?-(1-slide)*Math.min(.46,3.7*weight)*fade(bend,165,171)-.15*slide
        :.7*weight*fade(wrist.y,-.09,-.18)+.15*slide
      // Let the rear elbow drop below the mantle as a sweep finishes.
      const drop=rear&&sweep?fade(age,.5,.575)*fade(age,.65,.6):0
      const follow=.44*(1-drop)*weight*cross.crossVectors(pole,palm).dot(axis)
      // Lead the high handoff with the forearm; rotating just the palm
      // would cut through its own rigid wrist guard.
      const give=rear&&sweep?-.18*late*fade(age,.035,.05)*fade(age,.0612,.058):0
      pole.applyAxisAngle(axis,follow+flare+.56*unwind-.1*carry+give)
      joint.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
      u.premultiply(delta.setFromUnitVectors(upper.normalize(),dir.subVectors(joint,shoulder).normalize()))
      v.premultiply(delta.setFromUnitVectors(lower,dir.subVectors(target,joint).normalize()))
      // Share the remaining twist with the forearm, about its own axis.
      delta.copy(v).invert().premultiply(h)
      const spin=(dir.x*delta.x+dir.y*delta.y+dir.z*delta.z)*delta.w
      v.premultiply(delta.setFromAxisAngle(dir,weight*spin))
      a.quaternion.copy(chest).invert().multiply(u)
      b.quaternion.copy(u).invert().multiply(v)
      hand.quaternion.copy(v).invert().multiply(h)
      if(rear){
        spear.position.sub(centre).applyQuaternion(roll.invert()).add(centre)
        spear.quaternion.premultiply(roll)
      }
      return true
    }
  }
  const rear=arm('Right',true),front=arm('Left',false),rotations=saved.map(Q)
  // The mixer can skip unchanged tracks, even on the next card or a walk.
  function restore(){
    if(!applied)return
    for(let i=0;i<saved.length;i++)saved[i].quaternion.copy(rotations[i])
    for(let i=0;i<guide.length;i++)guide[i][0]=relax[i]
    spear.position.copy(offset)
    applied=false
  }
  // Keep the full bracer clearance while a palm rolls under its rim.
  function bracerBend(hand){
    const w=hand.quaternion.w**2
    return 1-(applied?Math.min(w,rotations[saved.indexOf(hand)].w**2):w)
  }
  return {restore,bracerBend,apply({age,span,id,hits}){
    const weight=fade(age,0,.14)*fade(span-age,0,.13)
    if(!weight&&age!==0)return
    for(let i=0;i<saved.length;i++)rotations[i].copy(saved[i].quaternion)
    for(let i=0;i<guide.length;i++)relax[i]=guide[i][0]
    offset.copy(spear.position)
    applied=true
    const longRecovery=id==='arts_gale_8'||id==='arts_banner_7'||id==='arts_banner_8'
    const crossRecovery=longRecovery||id==='tech_spear'||id==='arts_relay_8'
    const sweep=id==='arts_relay_7'||id==='arts_banner_2'
    if(id!==previous||age<lastAge)late=carried=0
    previous=id;lastAge=age
    // These three clips share the same recovery after the strike. The
    // guide hand stays forward a little longer to let the rear arm pass.
    const high=id==='arts_gale_3'||id==='arts_relay_6'||id==='arts_banner_1'
    const t=high?age-hits[0].at:0
    if(!rear(weight,age,sweep,t,crossRecovery,longRecovery)||!front(weight,age,sweep,t,crossRecovery,longRecovery))restore()
  }}
}

// Sample only the moving panel in wrist space. Seven small spheres (millimetres)
// follow the relaxed thumb, fingertips, palm and bracer. Limit the whole fold so
// its lining and embroidered piping stay attached to the same three bones.
function sosukeClearance(mesh,hand,panel){
  const probes=[[-64,-102,40,16],[-10,-152,16,33],[-10,-138,-19,36],[0,-58,17,44],
    [0,-40,-19,44],[-16,27,-20,64],[-21,113,-29,69]].map(([x,y,z,r])=>[new T.Vector3(x,y,z).multiplyScalar(.001),r*.001])
  const {position,skinIndex,skinWeight}=mesh.geometry.attributes
  const inverse=new T.Matrix4(),point=new T.Vector3(),vertices=[]
  const {bones}=mesh.skeleton
  for(let i=0;i<position.count;i++){
    if(position.getY(i)<.52)continue
    for(let k=0;k<4;k++)if(skinWeight.getComponent(i,k)&&panel.includes(bones[skinIndex.getComponent(i,k)])){
      vertices.push(i);break
    }
  }
  return ()=>{
    hand.updateWorldMatrix(true,false)
    for(const bone of panel[0].parent.children)if(bone.isBone)bone.updateWorldMatrix(false,false)
    mesh.updateMatrixWorld(true)
    inverse.copy(hand.matrixWorld).invert().multiply(mesh.matrixWorld)
    let gap=.020
    for(const i of vertices){
      mesh.getVertexPosition(i,point).applyMatrix4(inverse)
      for(const [centre,radius] of probes){
        const distance=point.distanceToSquared(centre)
        if(distance<(radius+gap)**2)gap=Math.sqrt(distance)-radius
        if(gap<.011)return 1
      }
    }
    return fade(gap,.020,.011)
  }
}

// Sosuke's split coat has two independent panels. Follow the posed limbs in
// their parents' space, leaving the shared gait, grip and card clips alone.
export function sosukeCloth(scene){
  const v=new T.Vector3(),panels=[],stance=sosukeStance(scene)
  const sides=['Left','Right'].map((side,i)=>{
    const bone=part=>scene.getObjectByName(side+part),sign=i?-1:1
    const arm=bone('Arm'),elbow=bone('Elbow'),hand=bone('Hand'),mantle=bone('Mantle'),cuff=bone('Cuff')
    const thigh=bone('Thigh'),shin=bone('Shin'),skirt=bone('Skirt'),gusset=bone('Gusset'),hem=bone('Hem')
    const clearance=i===0?sosukeClearance(scene.getObjectByName('Jinbaori'),hand,[skirt,gusset,hem]):null
    panels.push(skirt,gusset,hem)
    return walking=>{
      // The embroidered edge lifts with the upper arm. A bent wrist pushes
      // the rigid end of the bracer up the forearm instead of twisting it.
      v.copy(elbow.position).applyQuaternion(arm.quaternion).normalize()
      const lift=fade(v.y+.15*Math.abs(v.z)-.12*sign*v.x,-.1,.48)
      mantle.position.set(-.06*sign,.074,-.035*v.z).multiplyScalar(lift)
      cuff.position.copy(hand.position).normalize().multiplyScalar(-.029*fade(stance.bracerBend(hand),.055,.63))
      if(!walking)return
      // Only open the panel where the knee overtakes its animated fold.
      v.copy(shin.position).applyQuaternion(thigh.quaternion).add(thigh.position)
      const ahead=Math.max(0,Math.min(.095,v.z-.055,v.z-skirt.position.z-.03))
      const gap=sign*ahead*fade(sign*v.x,.015,.14)*fade(v.y,-.45,-.425)
      // Tuck the upper fold under the passing hand until the thigh rises or swings forward.
      const open=Math.max(fade(v.y,-.44,-.4),fade(v.z,.15,.2))
      if(!gap)return
      const reach=v.z+skirt.position.z
      // Roll the left seam forward as the knee lowers beside the free hand.
      const roll=clearance?fade(Math.abs(v.z-.28),.075,.04)*fade(Math.abs(v.x-.151),.07,.043)
        *fade(Math.abs(skirt.position.z-.085),.075,.038):0
      const spread=open*(.4+.8*fade(v.y,-.435,-.29))-.2
      const fit=amount=>{
        skirt.position.x+=amount*(1-.9*roll)
        skirt.position.z+=amount*.65*roll
        if(roll)skirt.rotateY(6*amount*roll)
        gusset.position.x+=amount*lerp(spread,.38,roll)
        gusset.rotation.z+=amount*(3*open-1)
        hem.position.x+=amount*.5
      }
      fit(gap)
      if(clearance&&reach>.158)fit(-gap*fade(reach,.158,.18)*clearance())
    }
  })
  return {scene,stance,
    // skin.stride restores the six panel joints before the next mixer update or card.
    track(body){
      stance.restore()
      if(body&&!body.driven.includes(panels[0]))body.driven.push(...panels)
    },
    fit(walking){for(const side of sides)side(walking)}
  }
}
