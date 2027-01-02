import * as T from './vendor/three.js'
import {V,PI,tau,cos,sin,abs,max,min,sqrt,exp,pow,lerp,clamp,fade,grid,rings,ellipsoid,tube,join,random,sample} from './geometry.js'
import {dressHair} from './hair.js'
import {stairGait} from './stair-gait.js'
import {sculptHead} from './face.js'
import {K,mix,sample as strokeAt,breathe,react,stances,rowSize} from './kata.js'

export const portraitMaps=['anime','pearl','study-a01-bow','study-c01-bodice','study-c02-sleeves','study-c03-skirt','study-c04-boots','study-a02-collar','study-a03-bat','study-a04-filigree','study-a05-sleeve-pin']
const sq=x=>x*x

export function fingers(s,hx,closed,saya=false){
  const pieces=[]
  for(let j=0;j<4;j++){
    const size=[5.48,6.81,7.16,6.74][j],width=[.594,.671,.702,.679][j]
    pieces.push(grid(18,24,(u,v)=>{
      const a=u*tau,t=1-v
      const r=width*sqrt(max(.0001,1-sq(max(0,t-.867)/.133)))*(1.116-.19*t+.062*cos(14*t))
      let x=hx+s*(.28+.24*t-(2.21-.18*j)*t*t+.079*j-.14*sq(j-1.8))+r*sin(a)
      let y=88.19+.17*sq(j-1.91)-size*t
      let z=.72+1.46*j+t*(j-1.5)*.34+.21*t+r*cos(a)
      if(closed){
        const angle=-.062+(size*.406+.215-(saya?.432:0))*t
        const outer=(saya?3.11:1.49)+width*.893+s*r*sin(a)
        x=s*(19.51-(saya?2.56:1.67)+outer*cos(angle))
        y=95.3-(saya?6.66:6.52)-((saya?1.96:1.49)+width*.91+s*r*sin(a))*sin(angle)
        z=.86+1.423*j+.077*t*(j-1)+r*cos(a)
      }
      const bed=fade(t,.748,.807)*(1-fade(t,.938,.972))*fade(s*sin(a),.52,.88)
      const shade=1-.18*cos(a)**4-.077*exp(-sq((t-.482)*21))-.071*t
      return [x,y,z,u,v,shade-.37*bed,shade-.062*t-.784*bed,shade-.061*t-.66*bed]
    },true))
  }
  const reach=saya?1.81:0
  const thumb=new T.CatmullRomCurve3((closed?
    [[.53,93.57,3.04],[1.02,91.55,4.32],[2.24+.27*reach,90.78,5.34],[3.44+.72*reach,89.74,5.73],[3.84+reach,88.13,5.62],[3.76+reach,87.34,4.39]]:
    [[.46,93.57,3.08],[.89,91.81,4.67],[1.28,90.55,5.93],[1.73,89.24,6.48],[1.92,87.04,6.971],[1.91,85.35,6.96]])
    .map(([dx,y,z])=>V(hx-s*dx,y,z)))
  const frames=thumb.computeFrenetFrames(26,false)
  pieces.push(grid(18,26,(u,v)=>{
    const t=1-v,a=tau*u,i=Math.round(t*26),width=(1.48-.8*fade(t,.14,.63))*sqrt(max(.0001,1-sq(max(0,t-.92)/.08)))
    const center=thumb.getPointAt(t).addScaledVector(frames.normals[i],width*cos(a)).addScaledVector(frames.binormals[i],width*sin(a))
    const shade=1-.092*exp(-sq((t-.72)*32))-.04*t
    return [...center.toArray(),u,v,shade,shade-.058*t,shade-.067*t]
  },true,true))
  return join(pieces)
}

const corsetRows=[[110.8,12.84,9.88,0,157],[114.3,12.21,9.31,0,170],
  [117.7,10.74,8.62,0,153],[122.8,8.51,7.22,0,118],[125.7,8.23,7.09,0,117],
  [131.2,9.33,8.04,.44,155],[134.31,10.53,9.18,.97,182],
  [137.41,11.93,10.25,1.22,195],[140.1,11.35,9.21,1.14,188],[144.26,9.4,7.73,.25,151]]
export function corset(a,v){
  const S=sin(a),C=cos(a),fr=fade(C,0,.4),m=abs(S)
  const hem=111.22+6.14*m, top=144.18-2.44*exp(-sq(S/.23))-3.23*pow(m,4)-(1-fr)*1.43
  const y=lerp(hem,top,v), [w,d,z,r]=sample(corsetRows,y), round=exp(-sq((y-137.4)/4.39))*fr
  const depth=z+C*d+round*(2.62*exp(-sq((m-.5)/.41))-.66*exp(-sq(m/.106)))
  const ty=lerp(655-139*m,90-21*sin(m*PI),v)
  return [S*w,y,depth,(360+S*r)/720,1-ty/720]
}

// The two blades alternate on the actual hit clock, including paired cuts.
export function daggerBeat(g,i,release=.226){
  const paired=g?.single&&(g.move==='cross'||g.ultimate)
  const offset=i&&!paired?g?.offBeat:g?.beat
  const lead=offset==null?0:fade(offset,-.176,-.069)*(1-fade(offset,.092,release))*(g.weight||0)
  const swing=offset==null?0:sin(clamp(offset/.087,-1,1)*PI*.5)
  return {lead,cut:swing*lead,reach:lead*(1-swing*swing),paired}
}

// Both swordswomen use the same two-handed grip. Bone offsets are in
// centimetres on Yinling and metres on Fujino's baked field skeleton.
export function weaponArms(root,hips,limbs,unit,swordLength=1.445){
  const hip=V(),rot=new T.Euler()
  // Two links to the wrist. Targets are local to the character, including during a turn.
  const shoulder=V(),axis=V(),pole=V(),offset=V(),elbowAt=V(),wristAt=V()
  const before=new T.Quaternion(),aligned=new T.Quaternion(),wrist=new T.Quaternion()
  function reachHand({s,arm,elbow,hand},weight,elbowPole){
    root.worldToLocal(arm.getWorldPosition(shoulder))
    axis.subVectors(wristAt,shoulder)
    const a=upperArm,b=forearm
    const d=clamp(axis.length(),close,reach)
    axis.normalize()
    if(elbowPole)pole.copy(elbowPole)
    else pole.set(s*.77,-.91,-.746)
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const bend=(d*d+a*a-b*b)/(2*d)
    elbowAt.copy(axis).multiplyScalar(bend).addScaledVector(pole,sqrt(max(0,a*a-bend*bend)))
    arm.parent.getWorldQuaternion(aligned).invert().multiply(root.getWorldQuaternion(before))
    before.setFromUnitVectors(offset.copy(elbow.position).normalize(),hip.copy(elbowAt).normalize().applyQuaternion(aligned))
    arm.quaternion.slerp(before,weight)
    aligned.premultiply(before.invert())
    axis.multiplyScalar(d).sub(elbowAt).normalize().applyQuaternion(aligned)
    before.setFromUnitVectors(offset.copy(hand.position).normalize(),axis)
    elbow.quaternion.slerp(before,weight)
    hand.quaternion.slerp(aligned.premultiply(before.invert()).multiply(wrist),weight)
  }
  const handPoint=V(),otherWrist=new T.Quaternion(),otherShoulder=V()
  const upperArm=limbs[0].elbow.position.length()*unit,forearm=limbs[0].hand.position.length()*unit
  const close=upperArm-forearm+.001,reach=upperArm+forearm-.002
  function gripPair(shaft,length,clearance,pitch,yaw,roll,weight,over=2.91){
    root.worldToLocal(limbs[0].arm.getWorldPosition(shoulder))
    root.worldToLocal(limbs[1].arm.getWorldPosition(otherShoulder))
    // Fit the handle within both arms' reach. Each wrist has its own grip
    // offset. Keep the tip above the floor even in the deepest crouch.
    for(let i=0;i<5;i++){
      const room=root.position.y+wristAt.y-clearance-.067
      pitch=max(pitch,-Math.asin(clamp(room/length,-1,1)))
      wrist.setFromEuler(rot.set(-pitch,yaw,roll,'YXZ'))
      otherWrist.setFromEuler(rot.set(-pitch,yaw,roll+over,'YXZ'))
      handPoint.set(.0167,-.0652,.0147+shaft).applyQuaternion(wrist)
        .sub(offset.set(-.0167,-.0652,.0147).applyQuaternion(otherWrist))
      wristAt.add(handPoint).sub(otherShoulder).clampLength(close,reach).add(otherShoulder).sub(handPoint)
      wristAt.sub(shoulder).clampLength(close,reach).add(shoulder)
      const d=offset.copy(wristAt).add(handPoint).distanceTo(otherShoulder)
      if(d>=close&&d<=reach&&wristAt.y>=room+clearance+.066-root.position.y)break
    }
    reachHand(limbs[0],weight)
    wristAt.add(handPoint)
    wrist.copy(otherWrist)
    reachHand(limbs[1],weight)
  }
  // Work in model space so the second hand and eye line survive a turning root.
  function weaponHands(family,g,cast,guard,win,fall,eyeView){
    const w=g?.weight||0,x=(g?.x||0)*w,y=(g?.y||0)*w,r=(g?.reach||0)*w
    const aim=(g?.aim||0)*r,y0=hips.position.y*unit+.32
    const blend=(1-fall)*(1-.62*win)
    const lift=cast*.23+guard*.14
    const set=(i,X,Y,Z,pitch,yaw,roll)=>{
      wristAt.set(X,Y,Z)
      wrist.setFromEuler(rot.set(-pitch,yaw,roll,'YXZ'))
      reachHand(limbs[i],blend)
    }
    if(family==='daggers'){
      for(const i of [0,1]){
        const side=i?1:-1,{lead,cut}=daggerBeat(g,i)
        const height=i?-.418:.493
        set(i,side*(.335+.229*w-.577*cut-.525*lead),y0+.025+lift+height*cut+.191*w-.083*i+.16*aim,
          .268+.513*lead-.469*(w-lead)-.238*abs(cut),.32-.314*w+height*cut*2.51+aim,
          side*(.74-.856*lead-1.884*cut),side*(-.36+.973*cut))
      }
    }else if(family==='bow'){
      const pull=g?.pull||0,kick=g?.recoil||0,raise=g?.raised?.53:0
      const up=raise*pull+.12*lift
      const bank=(g?.move==='fan'?.858:g?.move==='flurry'?(g.step%2?.47:-.41):0)*w
      const draw=max(pull,kick*.93)
      set(1,.206-.241*draw+(eyeView?.216:0),y0-.118+.279*w+up*.53+lift+.153*kick,.32+.464*draw-.125*kick,
        up+.22*aim+.234*kick,.119*(1-w)-.183*kick,-.384+.298*pull+.657*kick+bank*draw)
      set(0,-.199+.107*pull-.319*kick,y0-.126+.339*w+.041*pull+lift,.234+.14*w-(eyeView?.173:.498)*pull-.635*kick,
        .18+.24*pull,.29-.283*pull,.85+pull*.54)
    }else if(family==='special'){
      const pull=g?.pull||0,kick=g?.recoil||0,orbit=g?.raised||g?.move==='wheel'
      const liftOrb=orbit?.49*pull:0
      set(0,-.307+(orbit?.17:-.372)*pull+.237*kick,y0+.289*pull+.171*kick+lift+liftOrb,.303+.619*kick-.357*pull,
        .799+.694*pull-.837*kick+lift,-.33-.718*pull+.426*kick,.264+1.997*pull-1.179*kick)
      set(1,.31+.314*kick-.251*pull,y0+.255*pull-.103*kick+lift+liftOrb*.64,.189+.354*pull-.49*kick,.21+lift,-.446,-.593-1.146*pull)
    }else if(family==='whip'){
      set(0,-.216-.694*x+.188*r,y0+.162+.544*y+lift,.292+.593*r-.213*abs(x),
        .033+1.14*y+.278*aim,-.34*(1-w)-2.026*x,.58-1.059*x)
    }else{
      const spear=family==='spear',hammer=family==='hammer',wind=g?.wind||0
      const jab=spear&&(g?.move==='pierce'||g?.move==='flurry')
      const lead=eyeView?.14:.064
      const shaft=spear?.284:hammer?-.194:-.139
      const hold=spear?.41:hammer?.91:.722
      const height=y0+lift+(spear?.014:.119)+y*(hammer?.467:.419)+.118*aim
      const yaw=(spear?.79:.342)*(1-w)-(spear?1.97:1.72)*x+(jab?.469*wind+.037:.063)
      const pitch=hold*(1-w)+(y<0?.786:hammer?1.79:1.58)*y+.734*aim+.09*guard
      wristAt.set(-.086-(spear?.109:0)-.413*x-(jab?.159*wind:0)+.086*r,height,
        .256+lead+(spear?.141:.391)*r-(jab?.382*wind:0)-.153*max(0,y))
      gripPair(shaft,spear?1.625:hammer?.835:swordLength,hammer?.311:.028,pitch,yaw,.316-.752*x,blend)
    }
  }
  return {wrist,wristAt,reachHand,gripPair,weaponHands}
}

function dressYinling(tex,kit,{rig,bones,both,hips,spine,chest,neck,head,limbs,apron,hairRoot,hairMid,hairTip,ribbons,curls,eyes,expression,body,grasp}){
  const groups=new Map(),arms=new Map(),rand=random(520)
  let batch=groups
  function add(g,m,joint){
    const p=g.attributes.position,ids=new Uint16Array(p.count*4),weights=new Float32Array(p.count*4)
    for(let i=0;i<p.count;i++){
      // Share the deltoid's shading frame across the shoulder and upper arm.
      const x=p.getX(i),h=p.getY(i),w=abs(x)
      if(m===skin&&h>140&&w>5.2){
        const a=fade(h,140,145)*fade(w,5.2,10.34)
        p.setY(i,h+1.1*a)
        const n=g.attributes.normal
        const shoulder=V(Math.sign(x)*(w-11.48)*.73,(h-143.87)*.61,p.getZ(i)+.39).normalize()
        const normal=V().fromBufferAttribute(n,i).lerp(shoulder,a).normalize()
        n.setXYZ(i,normal.x,normal.y,normal.z)
      }
      const item=joint.isBone?joint:joint(p.getY(i),p.getX(i),p.getZ(i))
      if(item.isBone){ids[i*4]=item.i;weights[i*4]=1}
      else {
        ids[i*4]=item[0].i;ids[i*4+1]=item[1].i
        const remaining=1-item[2],curl=item[4]??0
        weights[i*4]=remaining*(1-curl)
        weights[i*4+1]=item[2]
        if(item[3]){
          ids[i*4+2]=item[3].i
          weights[i*4+2]=remaining*curl
        }
      }
    }
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids,4))
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights,4))
    if(!batch.has(m))batch.set(m,[])
    batch.get(m).push(g)
  }
  const torso=y=>y>143?[chest,neck,fade(y,145,152)]:y>124?[spine,chest,fade(y,126,140)]:[hips,spine,fade(y,106,121)]
  const front=(y,x)=>[limbs[x<0?0:1].lock,head,fade(y,142,158)]
  const hair=(y,x)=>y>154?[hairRoot,head,fade(y,154,162)]:y>135?[hairMid,hairRoot,fade(y,136,154)]:
    [hairTip,hairMid,fade(y,106,135),curls[x<0?0:1],fade(abs(x),4,14)]
  const standard=(color,roughness=.58,metalness=0,other={})=>new T.MeshStandardMaterial({color,roughness,metalness,...other})
  const print=(map,roughness=.55,metalness=0,c=0xffffff,opts={})=>standard(c,roughness,metalness,{map,side:T.DoubleSide,...opts})
  const skin=standard(0xfaddd7,.78),gold=standard(0xf6c384,.275,.69),ruby=standard(0xb60928,.17,.34,{emissive:0x41030d})
  const digits=both.map(()=>standard(0xfaddd7,.62,0,{vertexColors:true}))
  const leather=standard(0x251f25,.4,.14), silk=standard(0x670d1c,.67,.07,{side:T.DoubleSide})
  const lace=print(tex.collar,.66,.035,0xfff9ff,{emissive:0x68565e}),dark=standard(0x0d0a12,.61),tights=standard(0x432c29,.57,.09)
  tights.onBeforeCompile=shader=>{
    shader.vertexShader='varying float height;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nheight=position.y;')
    shader.fragmentShader='varying float height;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
      float sheen=max(0.,dot(normalize(vViewPosition),normal));
      float edge=pow(1.-sheen,2.);
      float weave=.5+.5*sin(height*43.);
      outgoingLight*=.65+.27*sheen-.16*smoothstep(78.,83.,height)+.017*weave;
      outgoingLight+=vec3(.023,.016,.014)*edge;
      #include <opaque_fragment>
    `)
  }
  const legMat=print(tex.boots,.42,.15), sleeve=print(tex.sleeves,.58,.08),bat=print(tex.bat,.43,.33,0xd4c3aa,{alphaTest:.4})
  const appliqué=print(tex.pin,.33,.5,0xffffff,{alphaTest:.45})
  function trinket(x,y,z,size,joint){
    add(kit.jewel.clone().scale(size*1.2,size*1.2,size*1.2).translate(x,y,z),gold,joint)
    add(kit.jewel.clone().scale(size,size,size).translate(x,y,z+size*.25),ruby,joint)
  }
  sculptHead({tex,head,add,eyes,expression})
  // Blend the top of the neck into the raised jaw, including when looking down.
  add(rings([[130,7.88,6.36,0],[136,9.24,6.95,.5],[140,10.29,6.79,.26],[143,12.21,5.61,-.43],[145.5,14.07,5.11,-.5],[147.62,13.49,4.56,-.73],[148.73,10.15,3.994,-.69],[149.53,6.47,3.79,-.65],[150.68,3.71,3.47,-.62],[153.41,3.03,3.36,-.64],[156,3.18,3.47,-.46],[158,3.64,3.65,-.31]],62,54,
    (a,y,w,d,z)=>[w*sin(a),y+3.8*fade(y,154,158)-.69*fade(abs(sin(a)),.52,1)*fade(y,143,148),
      z+cos(a)*d+fade(cos(a),.2,.8)*(2.73*exp(-sq((y-137)/4.4))+.31*exp(-sq((y-145.84-abs(w*sin(a))*.136)/.47))+.094*fade(y,148,152)*cos(7*a))]),skin,y=>y>156?[neck,head,fade(y,156,160)]:torso(y))
  // The neckline is built as a ruff, two piping seams, and a separate
  // gathered collar. Each uses the corresponding piece of woven fabric.
  const collar=print(tex.collar,.64,0,0xfffcff), piping=standard(0xffeeef,.61,.12)
  function collarPos(a,v){
    const x=sin(a),z=cos(a),k=abs(x),rear=1-fade(z,0,.66)
    const flare=(1-v)**1.81
    const ripple=cos(22*a+.51*sin(6*a))*(.031+.29*flare)
    const w=3.93+4.85*flare+.32*v+ripple
    const d=4.21+2.41*flare+.28*v+ripple
    const y=lerp(146.58-1.04*sin(k*PI)**2+.23*cos(22*a)+3.65*rear,150.51+2.36*k**1.28+rear*.66,v)
    return [x*w,y,-.14+z*d+(.48+1.58*k)*flare,(356+(153-36*v)*x)/720,1-(506-78*k-v*(165-37*k))/720]
  }
  add(grid(176,18,(u,v)=>collarPos((u-.5)*tau,v),true),collar,torso)
  // Lace has a scalloped selvage which stands clear of the lower band.
  add(grid(216,3,(u,v)=>{
    const a=(u-.5)*tau,x=sin(a),c=cos(a)
    const [X,Y,Z]=collarPos(a,.946)
    const wave=sin(19*a+.39*cos(5*a))
    const r=.09+v*(.48+.47*wave)
    return [X+x*r,Y+v*(1.89+.19*wave+.22*sin(38*a)),Z+c*r,
      (347+135*x)/720,1-(344-64*abs(x)-v*45)/720]
  },true),lace,torso)
  for(const h of [.57,.75,.939]){
    const line=Array.from({length:118},(_,j)=>{
      const a=tau*j/118,[x,y,z]=collarPos(a,h)
      return [x+.051*sin(a),y,z+.051*cos(a)]
    })
    add(tube(line,.128,6,144,true),piping,torso)
  }
  add(grid(44,32,(u,v)=>{
    const x=(u-.5)*11.89
    return [x,142.61+v*12.03,7.14-2.93*fade(v,.28,.748)-sq(x)*.042+.28*sin(PI*v),u,v]
  }),bat,torso)
  skin.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 body;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbody=position;')
    shader.fragmentShader='varying vec3 body;\n'+shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float q=abs(body.x),h=body.y;
      float clavicle=exp(-pow(abs((h-145.19-.13*q)/.44),2.))*smoothstep(2.,5.,q)*(1.-smoothstep(8.,11.,q));
      float shade=.38*exp(-pow(abs((h-154.)/4.3),2.))+.13*smoothstep(154.,158.,h)+.123*exp(-pow(abs((h-141.)/2.31),2.))
        +.2*exp(-pow(abs((h-88.)/3.8),2.))+.093*clavicle;
      shade+=.081*exp(-pow(abs((h-148.)/1.67),2.))*exp(-pow(abs((q-8.8)/2.32),2.));
      shade+=.081*exp(-pow(abs((h-142.)/1.28),2.))*smoothstep(11.,14.,q);
      shade+=.125*exp(-pow(abs((q-9.8)/2.3),2.))*smoothstep(142.,148.,h);
      diffuseColor.rgb*=vec3(1.-shade*.71,1.-1.19*shade,1.-1.09*shade);
    `).replace('#include <opaque_fragment>',`
      vec3 viewDir=normalize(vViewPosition);
      float rim=1.-max(dot(viewDir,normal),0.);
      outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(.922,.898,.898),.414);
      outgoingLight+=vec3(.013,.004,.003)*smoothstep(138.,145.,body.y);
      outgoingLight*=1.-.355*pow(rim,4.);
      #include <opaque_fragment>
    `)
  }
  trinket(0,149.1,6.24,.36,torso)
  // UVs follow the corset study's seam and flared hem, with the lacing localized to the sides.
  const bodice=print(tex.bodice,.415,.155,0xffffff)
  add(grid(88,64,(u,v)=>corset((u-.5)*tau,v),true),bodice,torso)
  for(const height of [.006,.998])add(tube(Array.from({length:86},(_,i)=>corset(i*tau/86,height).slice(0,3)),.143,6,96,true),gold,torso)
  const frontGold=print(tex.filigree,.32,.57,0xffdda8,{alphaTest:.26})
  add(grid(48,42,(u,v)=>{
    const [x,y,z]=corset((u-.5)*1.98,v)
    return [x,y,z+.12,u,v]
  }),frontGold,torso)
  trinket(0,140.18,corset(0,.95)[2]+.18,.615,torso)
  trinket(0,114.26,corset(0,.098)[2]+.18,.48,torso)
  for(const s of both){
    const seam=[]
    for(let j=0;j<=18;j++){
      const a=s*(.62+.23*j/18),[x,y,z]=corset(a,j/18)
      seam.push([x+s*.085,y,z+.08])
    }
    add(tube(seam,.09),gold,torso)
  }
  // A scalloped velvet welt and a narrow row of embroidery follow the sweetheart neckline.
  const border=(a,d)=>{
    const [x,y,z]=corset(a,.992)
    const f=cos(18*a)
    return [x+(d*.23+.09)*sin(a),y+.01+d*(.89+.28*f),z+(.16-.21*d)*cos(a)]
  }
  add(grid(128,3,(u,v)=>border((u-.5)*2.94,v)),leather,torso)
  add(tube(Array.from({length:120},(_,i)=>border((i/119-.5)*2.94,1)),.066,5,135),gold,torso)
  for(const s of both){
    for(let j=0;j<4;j++){
      const a=(j+.5)*PI/9*s
      add(ellipsoid(...border(a,.479),.115,.119,.113,8),gold,torso)
    }
    const chain=[[.36,148.69,6.62],[2.81,147.03,7.01],[6.64,145.98,6.51],[10.67,145.41,4.67],
      [13.41,144.12,4.27],[15.07,142.13,3.98],[16.16,138.08,3.62]]
    const shoulder=(y,x)=>[chest,limbs[s<0?0:1].arm,fade(abs(x),9.1,15.66)*(1-fade(y,142,149))]
    for(const lift of [0,1]){
      const wire=chain.map(([x,y,z],i)=>[s*x,y-lift*1.21*sin(PI*i/6),z+.24+lift*.39])
      add(tube(wire,.071,5,26),gold,shoulder)
      if(lift)for(const k of [1,2,3,4,5])add(ellipsoid(...wire[k],.162,.169,.163,9),gold,shoulder)
    }
    trinket(s*16.16,138.08,4.12,.477,shoulder)
  }
  // The skirt continues under the pointed centre of the corset. Its
  // waistband and chain follow the same surface, including during hip motion.
  const skirt=print(tex.skirt,.69,.018,0xc7c2c6)
  function skirtRig(y,x,z){
    const low=fade(y,105,87),side=fade(abs(x),.19,8.66)
    return [hips,limbs[x<0?0:1].thigh,low*.694*side,apron,low*(1-side)*fade(z,0,9)]
  }
  const folds=[[86,19.92,16.35],[91,18.74,15.39],[97,17.31,13.39],[103,16.31,12.1],
    [108,14.93,10.87],[111,13.49,9.46],[114,11.67,8.56],[118,9.93,7.61],[122,7.9,6.97]]
  function fabric(a,y,offset=0){
    const v=clamp((y-89)/30),s=sin(a),c=cos(a)
    const fl=(.98*cos(a*21+v*.8)+.37*sin(a*42-v*1.7))*(1-v)**1.73+.23*sin(v*27.4+1.59*sin(a)+.87*sin(2*a))*fade(v,0,.32)*(1-fade(v,.41,.79))
    const [w,d]=sample(folds,y),r=offset+fl+sin(6.1*y+1.71*c)*.039
    return [s*(w+r),y,c*(d+r)-.84+.73*v,.5+s*(.141-.057*v),1-(245-174*v)/720]
  }
  function hem(a,v,edge=0,offset=0){
    const slit=exp(-sq((a-.83)/.166))
    const low=91.51+1.08*cos(5*a)+.65*sin(11*a)+.27*sin(19*a)+slit*6.83-2.96*fade(-cos(a),0,.87)
    return fabric(a,lerp(low,120,v)+edge,offset)
  }
  add(grid(146,44,(u,v)=>hem((u-.5)*tau,v),true),skirt,skirtRig)
  // A double hem gives the backlit skirt an actual lining and a toothed edge in motion.
  for(let j=0;j<2;j++){
    const binding=(a,v)=>hem(a,0,j?1.38+v*.54:.11-v*(1.56+.519*cos(35*a)),j?.125:.075+.36*v)
    add(grid(224,4,(u,v)=>binding((u-.5)*tau,v),true),silk,skirtRig)
    add(tube(Array.from({length:224},(_,i)=>binding((i/224-.5)*tau,1).slice(0,3)),j?.069:.076,5,244,true),gold,skirtRig)
  }
  const overlap=(u,v)=>{
    const a=(u-.5)*2.23-.404
    const low=90.1+8.74*u**2.61+1.021*cos(7*u)+.299*sin(28*u)
    return fabric(a,lerp(low,111,v),.37*(1-fade(v,.645,.88)))
  }
  add(grid(68,22,overlap),skirt,skirtRig)
  add(tube(Array.from({length:82},(_,i)=>overlap(i/81,0).slice(0,3)),.086,5,84),gold,skirtRig)
  add(rings([[93.56,16.52,12.27,-1.2],[95,16.66,12.38,-.84],[105,15.14,10.97,-.79],[113,11.51,8.61,-.3],[119,8.48,6.7,0]],71,22),dark,skirtRig)
  const sash=print(tex.skirt,.5,.12,0xe48c97)
  const band=(a,v)=>{
    const y=108.25+2.64*v-1.42*sin(a)-.56*cos(a)+.63*cos(2*a)
    const [x,,z]=fabric(a,y,.21+.09*sin(v*PI))
    return [x,y,z,.684+.02*sin(a),.6-.11*v]
  }
  for(let i=0;i<2;i++){
    add(grid(124,9,(u,v)=>{
      const a=(i?.47:0)+u*(i?5.37:tau),[x,y,z,U,W]=band(a,v)
      if(!i)return [x,y,z,U,W]
      const offset=fade(-cos(a),-.12,.33)
      return [x+sin(a)*(.29*offset-.12),y+offset*(1.2-2.79*sin(a)),z+cos(a)*(.32*offset-.13),U,W-.024]
    },true),i?sash:silk,hips)
  }
  for(const v of [.026,.969]){
    const seam=Array.from({length:95},(_,i)=>band(tau*i/95,v).slice(0,3))
    add(tube(seam,.095,5,105,true),gold,hips)
  }
  for(let i=-9;i<10;i++){
    const a=.19*i,[x,y,z]=band(a,.49)
    add(ellipsoid(x+.09*sin(a),y,z+.09*cos(a),.135,.121,.15,8),gold,hips)
  }
  for(const s of both)for(const h of [121.89,125.41]){
    const strap=(a,v)=>{
      const y=h+.84*v-.57*cos(a)
      const [w,d,z]=sample(corsetRows,y)
      return [s*(w+.19)*sin(a),y,z+(d+.21)*cos(a)]
    }
    add(grid(32,4,(u,v)=>strap(.82+u*1.45,v)),leather,torso)
    for(const a of [.84,1.63]){
      const [x,y,z]=strap(a,.5)
      add(kit.star.clone().scale(.73,.91,.64).rotateY(s*a).translate(x,y,z),gold,torso)
    }
  }
  const [bx,by,bz]=band(.697,.5)
  add(kit.buckle.clone().rotateY(.76).rotateZ(-.121).translate(bx,by,bz+.28),gold,hips)
  for(let j=0;j<2;j++)for(let i=0;i<=22;i++){
    const t=i/22,a=.71+1.04*t,drop=sin(t*PI)*(j?6.28:3.53)
    const link=kit.link.clone().rotateZ(PI*.5-.88*cos(t*PI)).rotateX(i%2?1.06:0).rotateY(a)
    const [x,y,z]=fabric(a,107-drop-1.06*t,.83)
    add(link.translate(x,y,z),gold,hips)
  }
  const [gx,gy,gz]=fabric(1.23,99.14,.87)
  trinket(gx,gy,gz,1.13,hips)
  for(const {arm,elbow,hand,thigh,shin,foot,tail,tip,lock,s} of limbs){
    const armRig=y=>y>138?[arm,chest,.86*fade(y,142,150)]:y>105?[elbow,arm,fade(y,111.8,123.1)]:[hand,elbow,fade(y,92,99)]
    const legRig=y=>y>83?[thigh,hips,fade(y,86,101)]:y>26?[shin,thigh,fade(y,49,59)]:[foot,shin,fade(y,8.65,16.3)]
    const tails=y=>y>97?[tail,hips,fade(y,98,111)]:[tip,tail,fade(y,66,91)]
    const drape=(u,v,offset)=>{
      const flow=sin(PI*v),a=(u-.5)*3.19-.98+1.24*v+.46*sin(v*PI*2)
      const width=.21+10.39*sqrt(v)*(.85+.21*flow)*(1-.64*fade(v,.74,1))
      const spine=29.86-17.34*v+1.18*flow+2.87*exp(-sq((v-.67)/.169))+2.23*exp(-sq((v-.09)/.108))-.94*exp(-sq((v-.306)/.1))
      const x=s*(spine+(cos(a)*.72-.22)*width+offset*cos(a)+.39*flow*sin(14*u+v)-5.78*exp(-sq((v-.699)/.193)))
      const y=32.65+v*80.62+flow*5.82*sin(a)+1.08*u
      const z=-12.6+v*10.42-5.22*flow+sin(a)*(width+offset)+.79*flow*cos(13.1*u+.8*v)
      const [tx,,tz]=fabric(s*(2.13-u*1.04),110.38,-.52)
      const tuck=fade(v,.849,1)
      return [lerp(x,tx,tuck),y-3.46*tuck,lerp(z,tz,tuck),.512+(u-.51)*.129,.68+v*.198]
    }
    add(grid(26,51,(u,v)=>drape(u,v,-.13)),silk,tails)
    add(grid(26,51,(u,v)=>drape(u,v,.09)),skirt,tails)
    for(const u of [0,1])add(tube(Array.from({length:37},(_,j)=>drape(u,j/36,.09).slice(0,3)),.111,5,41),gold,tails)
    // A pair of folded hip panels turns back to show the wine-coloured lining.
    const flap=(u,v,j,delta=0)=>{
      const f=1-v,a=(u-.38)*1.71+sin(f*2.3)*.43
      const x=s*(11.97+f*(7.9+1.48*j)-.44*sin(f*PI)+
        (2.44+1.34*v)*cos(a)+.49*sin(3.6*PI*u-1.4*v)+delta-2.69*fade(f,.11,.55))
      const y=109.19-f*(21.23+10.04*j+6.11*cos(PI*(u-.5)))-2.18*u
      const fold=fade(f,.43,.92)*fade(u,.24,.88)
      const z=7.47-6.34*u-12.15*f-7.44*sin(a)-2.56*j+2.04*fold
      const [tx,,tz]=fabric(s*(.84+.99*u),y,-.26+.36*j+delta)
      const tuck=fade(v,.633,1)
      return [lerp(x-1.04*s*fold,tx,tuck),y,lerp(z,tz,tuck),.51+(u-.5)*.167,.684+v*.182]
    }
    for(const j of [0,1]){
      add(grid(18,25,(u,v)=>flap(u,v,j)),j?silk:skirt,tails)
      const edge=Array.from({length:27},(_,k)=>flap(.01,k/26,j,.061).slice(0,3))
      add(tube(edge,.083,5,30),gold,tails)
    }
    // Embroidery is sewn along the curved panels, including the moving split at the knee.
    for(const edge of [-1,1]){
      const braid=[],inner=[]
      for(let j=0;j<=40;j++){
        const t=j/40,curve=sin(PI*t)
        braid.push(drape(.37+edge*(.226*curve+.039*sin(4*PI*t)),.063+.49*t,.26).slice(0,3))
        inner.push(drape(.37+edge*.124*curve,.129+.23*t,.27).slice(0,3))
      }
      add(tube(braid,.11,5,45),gold,tails)
      add(tube(inner,.083,5,41),gold,tails)
    }
    // The split tails show their narrow, folded face to the chase camera.
    const inlay=(t,k,offset)=>{
      const w=sin(PI*t)*(.064+.055*sin(t*PI*3)**2)
      return drape(.18+.061*sin(PI*t*2.4)+k*w,.087+.483*t,offset).slice(0,3)
    }
    add(grid(5,32,(u,t)=>inlay(t,2*u-1,.202)),silk,tails)
    for(const k of [-1,1]){
      const seam=Array.from({length:33},(_,j)=>inlay(j/32,k,.258))
      add(tube(seam,.119,5,36),gold,tails)
    }
    for(const t of [.231,.768]){
      const [x,y,z]=inlay(t,0,.284)
      add(kit.star.clone().scale(.72,1.12,.51).rotateY(PI-.393*s).translate(x,y,z),gold,tails)
    }
    for(const v of [.103,.226,.394,.585]){
      const [x,y,z]=drape(.37,v,.31)
      add(ellipsoid(x,y,z,.467,1.12,.47,10),gold,tails)
      add(ellipsoid(x+.185*s,y,z-.245,.337,.89,.38,10),ruby,tails)
    }
    const [dx,dy,dz]=drape(1,.109,.14)
    add(kit.star.clone().scale(1.08,3.12,1).rotateY(s*.96).translate(dx,dy,dz),gold,tails)
    batch=arms
    const ax=y=>s*(12.79+.129*(145.62-y))
    const az=y=>y>118?(y-145.62)*.078:-2.154+(118-y)*.179
    const armRows=[[94,2.12,2.2],[103,2.42,2.7],[114,3.12,3.14],[119,2.86,2.92],[136,3.37,3.74],[143,3.57,3.89],[145.7,3.36,3.83],[147.37,2.77,3.14],[148.11,2.14,2.42],[148.54,1.39,1.7],[148.69,.82,.96],[148.76,.09,.11]]
    add(grid(36,62,(u,v)=>{
      const a=tau*u,y=148.76-54.76*(1-v)**1.77,[w,d]=sample(armRows,y)
      return [ax(y)+w*sin(a)-s*fade(y,143,147)*.58,y,az(y)+d*cos(a)]
    },true),skin,armRig)
    const folds=[[94.3,4.09,4.19,0,653],[95.48,4.55,4.51,0,627],[100,3.08,3.19,0,577],[104,2.94,3.22,0,520],[110,3.75,3.88,0,440],[113,4.03,4.25,0,412],[117.8,3.93,4.04,0,330],[122,3.79,3.96,0,280],[129.6,4.23,4.3,0,190],[134.73,4.84,4.81,0,142],[136.74,4.44,4.5,0,116]]
    add(rings(folds,42,62,(a,y,w,d)=>{
      const k=1+.058*sin(y*2.1+1.8*cos(a))*(.19+.93*exp(-sq((y-117)/6)))+.017*sin(y*.87+a*3)
      const u=(sample(folds,y)[3]-116)/537
      return [ax(y)+w*.883*k*sin(a),y,az(y)+d*.94*k*cos(a),(.36+.025*u)+(.049+.014*cos(5.4*u))*sin(a),1-(116+u*537)/720]
    }),sleeve,armRig)
    for(const [y,r,h] of [[135.61,3.95,5.32],[94.64,3.49,1.7]]){
      const cuff=y>100
      if(cuff)add(grid(98,15,(u,v)=>{
        const a=u*tau,lean=.51*cos(a)+.93*s*sin(a)
        const rr=r+.32+.27*cos(v*12.+a*3)+.21*sin(v*3+a)+.46*v
        const yy=y+h*v+v*(1.52*cos(a+.41)+.41*sin(a*3))-.68*lean
        return [ax(yy)+rr*sin(a),yy,az(yy)+rr*cos(a),.49+.172*sin(a),.29+.171*v]
      },true),lace,armRig)
      for(let j=0;j<2;j++)add(grid(128,5,(u,v)=>{
        const a=u*tau,rr=r+.29+v*(.47+j*.24)+v*(.43*cos(16*a+j)+.17*sin(32*a+.69*v))+.167*j
        const yy=y+.29*j+(cuff?1:-1)*v*(cuff?2.43:h)*(1-.41*j)+.29*sin(a*16)*v
        return [ax(yy)+rr*sin(a),yy,az(yy)+rr*cos(a),.49+.192*sin(a),.31+.146*v]
      },true,!cuff),lace,armRig)
      add(grid(12,15,(u,v)=>{
        const a=s*.84+(u-.5)*1.24,yy=y+(v-.63)*(y>100?8:4)
        return [ax(yy)+(r+.89)*sin(a),yy,az(yy)+(r+.89)*cos(a),.18+.64*u,v]
      }),appliqué,armRig)
    }
    add(ellipsoid(ax(94.32),94.32,az(94.32),3.485,.522,3.818,22),leather,armRig)
    // Relaxed palm, five tapered digits and nail beds.
    const hx=ax(94.3)
    add(rings([[86.87,.45,1.81,2.96,hx+s*.26],[87.74,1.03,3.09,2.94,hx+s*.21],[88.85,1.19,3.22,2.84,hx+s*.14],[90.5,1.38,3.18,2.84,hx],[93.67,1.55,2.51,2.33,hx],[96.84,1.96,2.05,1.89,hx]],25,20),skin,hand)
    // Separate contact shapes for a relaxed hand, a round grip and the oval sheath.
    // The same skinned vertices stay attached to the wrist as the hand opens.
    const neutral=fingers(s,hx,false),shapes=[fingers(s,hx,true)]
    if(s>0)shapes.push(fingers(s,hx,true,true))
    for(const key of ['position','normal'])neutral.morphAttributes[key]=shapes.map(g=>g.attributes[key])
    add(neutral,digits[s<0?0:1],hand)
    batch=groups
    const legRows=[[9,3.01,3.4,-1,8.66],[18,3.67,4.22,-1.61,8.7],[30,4.68,5.68,-1.85,8.81],[40,5.34,6.33,-1.23,8.83],[48,4.36,5.06,.66,8.76],[54,4.68,5.23,1.44,8.68],[58,4.82,5.32,1.57,8.51],[63,5.41,6.42,1.17,8.29],[71,6.8,8.1,.44,8.27],[82,7.43,8.98,.1,8.45],[90,8.11,9.09,-.51,8.34],[97,7.14,8.7,-1,8.22]]
    const leg=(lo,hi,delta,mat)=>{
      add(grid(38,max(4,Math.round((hi-lo)*1.47)),(u,v)=>{
        const a=u*tau, y=lerp(lo,hi,v),[w,d,z,x]=sample(legRows,y)
        return [s*(x-.38)+(w*.868+delta)*sin(a),y,z+(d*.928+delta)*cos(a)]
      },true),mat,legRig)
    }
    leg(75,97,0,skin)
    leg(42,s<0?85:77,.065,tights)
    for(const y of s<0?[84.3]:[84.3,77.3]){
      leg(y-1.51,y+1.51,.24,leather)
      for(const h of [y-1.11,y+1.11]){
        const [w,d,z,x]=sample(legRows,h)
        add(tube(Array.from({length:43},(_,i)=>{
          const a=tau*i/43
          return [s*(x-.38)+(w*.868+.252)*sin(a),h,z+(d*.928+.252)*cos(a)]
        }),.072,5,46,true),gold,legRig)
      }
      for(const e of [-1.49,1.49])leg(y+e-.12,y+e+.12,.28,dark)
      if(s>0){
        const [,,z]=sample(legRows,y)
        add(kit.buckle.clone().translate(s*8.07,y,8.75+z),gold,legRig)
        add(ellipsoid(s*8.07,y,8.81+z,.14,1.22,.13),gold,legRig)
      }
    }
    const bootRows=[[8.3,3.48,4.48,0],[12.65,3.64,4.25,-.41],[16,3.73,4.36,-.76],[21,4.02,4.71,-.98],[31,4.99,6.01,-1.9],[39.25,5.59,6.32,-1.25],[45.4,5.4,5.84,-.06],[50.56,5.62,6.02,.62]]
    const bx=8.29*s
    add(rings(bootRows,34,46,(a,y,w,d,z,x,v)=>{
      const b=.22*exp(-sq((y-14)/3))*sin(3.5*y+3*sin(a))
      return [bx+(w*.889+b)*sin(a),y,z+(d+b)*cos(a),.327+(.046+.018*v)*sin(a),.32+.59*v]
    }),legMat,legRig)
    const cuff=(a,v)=>[bx+sin(a)*(5.23+.69*v),lerp(42.5+2.41*exp(-sq((abs(a)-.04)/.3))-.69*sin(3*a),51.63-.79*cos(a),v),cos(a)*(6.42+.34*v)+.56*v,.334+.079*sin(a),.763+.124*v]
    add(grid(42,12,(u,v)=>cuff((u-.5)*tau,v),true),legMat,legRig)
    for(let v of [0,1])add(tube(Array.from({length:40},(_,j)=>cuff(tau*(j/40-.5),v).slice(0,3)),.105,5,42,true),gold,legRig)
    add(grid(48,3,(u,v)=>{const a=(u-.5)*tau,[x,y,z]=cuff(a,1);return [lerp(x,bx,v*.39),y-1.4*v,z*(1-.39*v)]},true),leather,legRig)
    trinket(bx,47.1,7.5,.97,legRig)
    for(const side of [-1,1]){
      const path=Array.from({length:31},(_,j)=>{
        const f=j/30,y=12.33+34*f,a=PI+side*(.113+.157*sin(PI*f)+.34*fade(f,.71,.98))
        const [w,d,z]=sample(bootRows,y)
        return [bx+(w*.889+.076)*sin(a),y,z+(d+.104)*cos(a)]
      })
      add(tube(path,.085,5,32),gold,legRig)
    }
    // Flat lacing crosses the rear seams and bends with the boot.
    for(const side of [-1,1]){
      for(let j=0;j<5;j++)add(grid(2,9,(u,v)=>{
        const y=24.41+3.18*(j+v)+.45*(u-.5)
        const [w,d,z]=sample(bootRows,y)
        const a=PI+side*(v-.5)*.524
        return [bx+(w*.889+.168)*sin(a),y,z+(d+.189+.05*side)*cos(a)]
      }),silk,legRig)
      const [x,y,z]=cuff(PI+side*.235,.593)
      add(ellipsoid(x,y,z,.232,.244,.237,8),gold,legRig)
    }
    add(kit.jewel.clone().rotateY(PI).translate(bx,46.9,-6.37),gold,legRig)
    add(kit.jewel.clone().scale(.76,.76,.76).rotateY(PI).translate(bx,46.9,-6.63),ruby,legRig)
    // Boot last, swept vamp, thin outsole and supported heel.
    const shoeRows=[[-5.3,.27,1.1,10],[-4.1,2.75,3.16,10.83],[-1.52,3.52,4.57,11.44],[2.42,3.53,4.71,9.61],[6.3,3.67,3.51,6.51],[10.52,4.08,2.62,3.65],[14,4.16,2.29,2.62],[18,3.1,1.8,2.19],[21.11,1.49,1.09,1.54],[22.49,.16,.4,1.48]]
    function last(a,z,h=.0){
      const [w,d,y]=sample(shoeRows,z)
      return [bx+(w*.921+h)*sin(a),y+(d+h)*cos(a),z,.33+sin(a)*.046,.073+.27*(1-z/23)]
    }
    add(grid(32,44,(u,v)=>last(u*tau,lerp(-5.3,22.49,v)),true,true),legMat,foot)
    for(let a of [PI*.67,PI*1.33])add(tube(Array.from({length:32},(_,k)=>last(a,-5+27.34*k/31,.11).slice(0,3)),.133,5,36),gold,foot)
    add(kit.heel.clone().translate(bx,0,-2.13),leather,foot)
    add(ellipsoid(bx,.42,-2.13,.9,.17,.92),gold,foot)
  }
  dressHair({tex,head,hair,front,add,print,rand,gold,ruby,silk,ribbons})
  rig.updateMatrixWorld(true)
  const skeleton=new T.Skeleton(bones)
  for(const set of [groups,arms])for(const [material,parts] of set){
    const mesh=new T.SkinnedMesh(join(parts),material)
    mesh.name='Yinling · '+(material.map?.image?.src?.split('/').pop()||material.color?.getHexString()||'hair')
    if(digits.includes(material))grasp[digits.indexOf(material)]=mesh.morphTargetInfluences
    mesh.frustumCulled=false
    mesh.castShadow=!material.transparent
    mesh.receiveShadow=true
    if(set===groups)body.push(mesh)
    rig.add(mesh)
    mesh.bind(skeleton,new T.Matrix4())
  }
}

// A guest uses these same joints and solvers without building a second visible character.
export function createYinling(tex,kit){
  const root=new T.Group(), rig=new T.Group(),bones=[],base=[]
  const body=[],grasp=[[],[]]
  let eyesOnly=false
  const eyes={value:V()},expression={value:V()},both=[-1,1]
  root.add(rig)
  function bone(name,parent,x,y,z=0){
    const b=new T.Bone()
    b.name=name
    b.i=bones.length
    base.push(V(x,y,z))
    bones.push(b)
    b.position.copy(base[b.i])
    if(parent)b.position.sub(base[parent.i])
    ;(parent||rig).add(b)
    return b
  }
  const hips=bone('pelvis',null,0,99), spine=bone('spine',hips,0,116),
    chest=bone('ribs',spine,0,133),neck=bone('neck',chest,0,150),head=bone('head',neck,0,156)
  const limbs=both.map(s=>{
    const side=s<0?'right':'left'
    const thigh=bone(side+' thigh',hips,s*7.97,96,-.7),shin=bone(side+' shin',thigh,s*8.12,54,1.4)
    const foot=bone(side+' foot',shin,s*8.25,11,-1)
    const arm=bone(side+' arm',chest,s*12.78,146.64),elbow=bone(side+' elbow',arm,s*16.47,118,-2.14)
    const hand=bone(side+' hand',elbow,s*19.51,95.3,1.81)
    const lock=bone(side+' sidelock',chest,s*8.51,146,7)
    const tail=bone(side+' tail',hips,s*13.81,109,-4.18),tip=bone(side+' tip',tail,s*20.81,77,-7)
    return {arm,elbow,hand,thigh,shin,foot,tail,tip,lock,s,plant:V(),planted:false,goal:V(),last:V(),from:V(),lift:0}
  })
  const grip=limbs[0].hand,apron=bone('front pleat',hips,0,102,5.3)
  const hairRoot=bone('nape',head,0,160.57,-8),hairMid=bone('hair',hairRoot,0,145,-13),hairTip=bone('ends',hairMid,0,124,-16)
  const ribbons=both.map(s=>bone((s<0?'right':'left')+' ribbon',head,4+s*.6,162.1,-13.33))
  const curls=both.map(s=>bone((s<0?'right':'left')+' curls',hairMid,13*s,131,-15))
  function liftHem(){
    const lift=clamp(-min(limbs[0].thigh.rotation.x,limbs[1].thigh.rotation.x)-.09)
    apron.rotation.x=-.62*lift
    apron.position.z=5.3+1.44*lift
  }
  if(tex)dressYinling(tex,kit,{rig,bones,both,hips,spine,chest,neck,head,limbs,apron,hairRoot,hairMid,hairTip,ribbons,curls,eyes,expression,body,grasp})
  rig.scale.setScalar(.01)
  // Displacement, clearance and ankle angle during the free part of the step.
  // Foot travel is measured from the last footprint, independent of frame rate.
  const walkKeys=[
    [-.135,.048,-1.36,.502],[0,0,0,.695],[.135,.048,3.24,.873],[.31,.251,5.13,.78],
    [.49,.51,4.44,.468],[.657,.739,3.26,.107],[.815,.917,2.75,-.097],
    [.94,.989,1.06,-.181],[1,1,0,-.171],[1.1,.971,-1,.0]
  ]
  const runKeys=[
    [-.102,.024,-1.14,.392],[0,0,0,.742],[.102,.024,3.03,1.073],[.214,.131,13.22,1.249],
    [.312,.265,23.83,1.286],[.433,.445,27.73,1.127],[.562,.621,25.04,.823],
    [.691,.781,18.42,.422],[.819,.91,9.24,.093],[.91,.973,3.77,-.024],
    [1,1,0,.033],[1.09,.973,-1.36,.016]
  ]
  let stride=0,phase=0,run=0,pace=0,grade=0,lean=0,sway=0,trailing=0,sweeping=0,sweepRate=0
  let recovery=0 // Keep the upper body in motion when a stop is interrupted.
  let reachScale=1,input={dt:0,speed:0,wish:0,turn:0,look:0,tilt:0} // see dist/locomotion.js
  let moving=false,stand=1,start=0,stop=1,stopping=false,bob=0,sink=0,coast=0
  const headingGap=a=>Math.atan2(sin(a),cos(a))
  const previous=V(),climbing=stairGait()
  function footfall(leg,duration,delay=0){
    leg.from.copy(leg.last)
    leg.fromPitch=leg.pitch||0
    leg.fromLift=leg.lift||0
    leg.delay=delay
    leg.duration=duration
  }
  // Solve the thigh and shin in the pelvis frame, after accounting for
  // the offset from the ankle pivot to the heel or the supporting toe.
  const upper=Math.hypot(42,2.1),lower=Math.hypot(43,2.4)
  const upperRest=Math.atan2(2.1,42),lowerRest=Math.atan2(-2.4,43)
  const inverseHip=new T.Quaternion(),boot=new T.Quaternion(),rot=new T.Euler()
  const ankle=V(),hip=V(),offset=V()
  function sole(pitch){
    return max(11*cos(pitch)-1.7*sin(pitch),10.73*cos(pitch)+19.12*sin(pitch),10.61*cos(pitch)+21.73*sin(pitch),9.93*cos(pitch)+23.5*sin(pitch))
  }
  const toeRoll=pitch=>(pitch<0?-1.7:21.73)*(1-cos(pitch))+10.61*sin(pitch)
  // Share the final footprints, including tread height and the braking step.
  // A second skeleton has different boot dimensions and solves its own knees.
  const footprints=both.map(()=>({}))
  function positionLeg({s,thigh,shin,foot},x,z,lift,pitch,yaw){
    const mark=footprints[s<0?0:1]
    mark.x=x;mark.z=z;mark.lift=lift;mark.pitch=pitch;mark.yaw=yaw
    ankle.set(x-hips.position.x,sole(pitch)+lift-hips.position.y,z-hips.position.z).applyQuaternion(inverseHip)
    hip.copy(base[thigh.i]).sub(base[hips.i])
    ankle.sub(hip)
    // On a high step the ankle can pass level with the hip. The knee still points ahead.
    const bend=Math.atan2(ankle.x-s*.25,max(14,-ankle.y))
    const reach=clamp(ankle.length(),1.01,upper+lower-.015)
    const dir=Math.atan2(ankle.z,ankle.y<-14?Math.hypot(ankle.y,ankle.x):ankle.x*sin(bend)-ankle.y*cos(bend))
    const angle=dir+Math.acos(clamp((reach*reach+upper*upper-lower*lower)/(2*reach*upper),-1,1))
    const knee=Math.acos(clamp((reach*reach-upper*upper-lower*lower)/(2*upper*lower),-1,1))
    thigh.rotation.set(upperRest-angle,0,bend,'ZXY')
    shin.rotation.x=knee+lowerRest-upperRest
    boot.setFromEuler(rot.set(pitch,yaw,0,'YXZ'))
    foot.quaternion.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion).invert().multiply(boot)
  }
  // A change in intent begins a step. The body can slow immediately while the
  // planted boot finishes supporting it and the free foot completes its arc.
  function pose(t,dt,speed,turn=0,look=0,tilt=0,ground=null,wish=speed,runReach=1){
    input={dt,speed,wish,turn,look,tilt,ground,runReach:1}
    rig.rotation.set(0,0,0);rig.position.set(0,0,0)
    const heading=root.rotation.y,c=cos(heading),q=sin(heading)
    const idle=sin(t*2.16),f=1-exp(-dt*13)
    const warp=root.position.distanceToSquared(previous)>.36||dt>.28
    previous.copy(root.position)
    if(warp){
      moving=stopping=false
      stride=pace=run=lean=grade=trailing=sweeping=sweepRate=recovery=sink=0
      for(const leg of limbs)leg.planted=false
    }
    coast=wish>.035?0:coast+dt
    const active=wish>.035&&speed>.023||moving&&speed>.24&&coast<.081
    const [right,left]=limbs
    if(active&&!moving){
      // On a restart, favour the grounded boot even if the airborne knee is farther forward.
      const leading=climbing.state.weight>.5?climbing.rear():0
      const support=leading?(leading<0?left:right):stopping?(left.goal.z-right.goal.z>3*(left.lift-right.lift)?left:right):stand>0?left:right
      const first=support.s>0?.654:.154
      recovery=stopping?headingGap((phase-first)*tau+recovery):0
      phase=first
      start=0
      for(const leg of limbs){
        leg.p=leg===support?.154:.654
        leg.release=leg===support?0:.553
        leg.planted=leg===support&&!warp
        leg.launch=leg!==support&&!warp
        leg.distance=leg.planted?clamp(27-leg.goal.z,0,52):0
        leg.span=leg.planted?85:0
        if(leg.planted)leg.plant.copy(leg.last)
        footfall(leg,warp?0:.198)
      }
      stopping=false
    }else if(!active&&moving){
      // Lead with the unweighted foot. Keep the other rooted until the catch.
      const cost=leg=>leg.lift+max(0,11*speed-leg.goal.z-43)*.69-.028*leg.goal.z
      const anchor=cost(left)<cost(right)?left:right
      const free=anchor===left?right:left
      stand=free.goal.z>anchor.goal.z||anchor.goal.z<3?free.s:anchor.s
      const reach=clamp((abs(free.goal.z)+free.lift*1.4+speed*5)*.012)
      footfall(free,.122+.133*reach)
      footfall(anchor,.157+.056*run,free.duration*.86)
      stop=0
      stopping=true
      for(const leg of limbs)leg.planted=false
    }
    moving=active
    start+=dt
    stop+=dt
    if(stopping&&limbs.every(l=>stop>=l.delay+l.duration))stopping=false
    stride=lerp(stride,moving?1:0,1-exp(-dt*(moving?16:9)))
    const walk=clamp(speed/1.69)
    if(moving){
      pace=lerp(pace,max(.18,walk/(.588+.412*walk)),1-exp(-dt*22))
      run=lerp(run,clamp((speed-1.69)/2.46),1-exp(-dt*13.5))
    }else if(!stopping){pace*=1-f;run*=1-f}
    // This stride is for level ground. Raised ground has its own, planned below.
    const stairs=climbing.state,onStairs=ground?stairs.weight:0
    grade=lerp(grade,stairs.slope*onStairs,f)
    const pivot=fade(abs(turn),.151,.79)
    // Use the same distance scale for solved steps, authored footprints and their clock.
    // Tight pivots and measured stair treads retain their existing foot placements.
    const stepScale=reachScale*(input.runReach=lerp(1,runReach,(1-pivot)*(1-onStairs)))
    const level=(158.5*max(.18,pace)+115.5*run)*(1-.287*pivot)*stepScale
    const length=lerp(level,2*stairs.step*(1+stairs.correction),onStairs)
    const heel=(31.4*pace-9.6*run)*(1-.35*pivot)*stepScale
    const advance=moving?dt*100*speed/length*(.546+.454*fade(start,0,.139)):0
    const step=Math.floor((phase+advance)*2)!==Math.floor(phase*2)
    phase=(phase+advance)%1
    recovery*=exp(-dt*10)
    const angle=tau*phase+recovery
    lean=lerp(lean,moving?clamp(turn,-1,1):0,f)
    sway=lerp(sway,look,f)
    const amplitude=stride*pace
    const speedBlend=amplitude*(.38+.62*run)
    trailing=lerp(trailing,speedBlend,1-exp(-dt*6.6))
    const pickup=speedBlend-trailing,brake=max(0,-pickup)
    // The ends of the hair, ribbons and coat swing past the turn before settling.
    for(let span=min(.08,dt);span>0;span-=1/90){
      const h=min(span,1/90)
      sweepRate+=((lean-sweeping)*185-sweepRate*14)*h
      sweeping+=h*sweepRate
    }
    const dash=run*stride
    for(const hand of grasp){hand.fill(0);hand[0]=.071+.034*stride+.428*dash}
    const a=cos(angle+.076+run*.131)*amplitude,roll=sin(angle+.088)*amplitude
    const float=cos(2*angle-3.84-1.37*run)*amplitude
    const rebound=sin(2*angle-1.21-run*1.12)*amplitude
    const side=-roll*(2.49-1.27*run),rest=(1-stride)*stand
    bob=float*(.0068+.0026*run)
    hips.position.set(side-2.56*rest+.268*idle-1.86*lean,
      97.87-stride*(1+pace*2.51+run*2.33)-6.41*brake-3.72*abs(lean)+float*(1.85+1.17*run)+.063*idle,
      -.79*dash-6.1*brake+.43*rest)
    hips.rotation.set(.024+.057*dash+.021*stride,a*(.157+.042*run)-.104*rest,
      -.064*rest-roll*(.066-.032*run)-.006*idle-.045*lean)
    inverseHip.copy(hips.quaternion).invert()
    spine.rotation.set(.012*idle-.021+.019*stride+.159*dash*(1-.35*onStairs)+(grade>0?.115:.03)*grade+.221*pickup-.02*rebound,
      -.176*a+.092*rest-.063*a*run+.126*lean,.013*idle+.035*roll-.127*lean+.061*rest)
    chest.rotation.set(-.01*idle-.012+.056*dash-.009*stride,.022*sin(.91*t)-(.098+.086*run)*cos(angle+.273)*amplitude+.123*lean,
      .008*sin(.97*t)+.028*rest+.052*roll+.019*lean)
    neck.rotation.set(-.012-(grade>0?.06:.13)*grade+tilt*.38-.166*dash-.126*pickup+.016*rebound,sway*.28+.126*lean,.008*cos(1.28*t)-.016*roll)
    head.rotation.set(tilt*.52+.016*sin(1.56*t)-.061*dash-.012*float,
      sway*.72+.037*sin(t*.69)+a*(.106+.104*run)+.119*lean,-.014*sin(.83*t)-.064*rest+.067*lean)
    const shift=sin(t*1.06+.27*cos(1.24*t))
    const blink=(t+.327*sin(t*.56))%4.94
    eyes.value.set(4.63*Math.tanh(5*shift)+6.72*sway+lean*8,1.4*sin(.57*t)+tilt*10.42,
      fade(blink,3.655,3.749)*(1-fade(blink,3.786,3.942)))
    expression.value.set((.8+.19*cos(1.41*t))*(1-stride),(.08+.05*idle)*(1-stride)+dash*(.47+.34*sin(t*5.3)),.74*dash)
    let lowerBy=0,catchStep=false
    for(const leg of limbs){
      const {arm,elbow,hand,thigh,tail,tip,lock,s,plant,goal,last,from}=leg
      const p=(phase+(s>0?.5:0))%1
      const contact=min(.614,(89.5-3.45*run)*(1-.287*pivot)*stepScale/level)
      const localX=v=>100*((v.x-root.position.x)*c-(v.z-root.position.z)*q)
      const localZ=v=>100*((v.x-root.position.x)*q+(v.z-root.position.z)*c)
      let yaw=s*(.164+.056*stand*s),x=s*9.33+stand*.72,z=stand*10.63*s+.41
      let pitch=0,lift=0,swing=0
      if(moving){
        // Commit the contact length at heel strike. Changing pace must not rewind a free leg.
        yaw=s*(.087-.055*run)
        x=s*(4.36-.55*run)+lean*2.4
        if(p<leg.p||!leg.release&&!leg.planted){
          leg.launch=false
          leg.span=level*contact
          leg.distance=p*level
          plant.set(root.position.x+(c*x+q*(heel-leg.distance))*.01,heading+yaw,root.position.z+(c*(heel-leg.distance)-q*x)*.01)
          if(!warp&&leg.lift<.64){
            // A heel already brushing the surface should finish landing where it was.
            const hold=(1-fade(leg.lift,.16,.64))*min(1,pivot*3.7+abs(pickup)*10)
            const roll=toeRoll(leg.pitch)
            plant.x=lerp(plant.x,last.x-.01*roll*sin(last.y),hold)
            plant.z=lerp(plant.z,last.z-.01*roll*cos(last.y),hold)
            plant.y+=headingGap(last.y-plant.y)*hold
          }
          leg.planted=true
          leg.release=0
        }else if(leg.planted)leg.distance+=dt*speed*100
        leg.p=p
        const turnOut=headingGap(plant.y-heading-yaw)
        const extent=clamp((-localZ(plant)-15)/47)
        const load=leg.release?1:max(leg.distance/leg.span,p/.614,extent)
        if(!leg.release&&load>=1)leg.release=clamp(p-min(1,load-1)*leg.span/level,.14,.614)
        const u=leg.release?clamp((p-leg.release)/(1-leg.release)):0
        swing=sin(PI*u)
        const [wp,wh,wa]=sample(walkKeys,u),[rp,rh,ra]=sample(runKeys,u)
        const path=lerp(wp,rp,run)
        const stance=lerp(-.171,.033,run)*(1-fade(load,0,.19))
          +lerp(.695,.742,run)*fade(load,.623-.192*run,1)
        pitch=amplitude*(u?lerp(wa,ra,run):stance)
        lift=amplitude*(lerp(wh,rh,run)+pivot*2.14*swing)
        x+=swing*(s*(1.29+.29*run)+4*lean)
        z=heel+level*(path-contact-u*(1-contact))
        if(leg.planted){
          const rotate=fade(abs(turnOut),.14,1.23)
          const stay=1-fade(u,0,.41),grip=stay*(1-rotate)
          // Shorten the step as we pivot, then take weight on the new heading.
          const stanceZ=heel-lerp(leg.distance,level*min(p,contact),rotate)
          x+=clamp(localX(plant)-x,-14,14)*grip
          z=lerp(z,stanceZ+level*path,stay)+clamp(localZ(plant)-stanceZ,-14,14)*grip
          yaw+=clamp(turnOut,-.71,.71)*grip
          lift+=(sin(PI*rotate)*(2.49+1.65*run)+rotate*1.12)*(1-fade(u,0,.346))
          if(rotate===1&&!leg.release){
            // Rebase the footprint without rewinding the heel-to-toe roll.
            leg.distance=heel-stanceZ
            leg.span=max(1,leg.distance/max(.01,load))
            plant.set(root.position.x+(c*x+q*z)*.01,heading+yaw,root.position.z+(c*z-q*x)*.01)
          }
          if(u>=.41)leg.planted=false
        }
        // The high heel rocks onto its supporting toe, then lifts clear.
        const rollZ=toeRoll(pitch)*(1-fade(u,.091,.51))
        x+=rollZ*sin(yaw);z+=rollZ*cos(yaw)
        if(leg.launch){
          const k=clamp((p-.654)/.346),blend=fade(k,0,1)
          const arc=sin(PI*k),twist=headingGap(from.y-heading-yaw)
          swing=arc
          z=lerp(localZ(from),heel+(1-p)*level+rollZ*cos(yaw),blend)
          x=lerp(localX(from),x,max(blend,fade(abs(twist),.07,1.35)))
          yaw+=twist*(1-blend)
          lift=leg.fromLift*(1-blend)+arc*(4.6+6.9*run)*pace
          pitch=lerp(leg.fromPitch,pitch,blend)
        }else if(start<leg.duration&&!warp){
          const blend=1-fade(start,0,leg.duration*(1-.42*pivot))
          x+=clamp(localX(from)-x,-33,33)*blend
          z+=clamp(localZ(from)-z,-81,81)*blend
          pitch=lerp(pitch,leg.fromPitch,blend)
          yaw+=headingGap(from.y-heading-yaw)*blend
          lift=lerp(lift,leg.fromLift,blend)
        }
      }else if(stopping){
        const k=clamp((stop-leg.delay)/leg.duration),f=fade(k,0,1)
        const dx=localX(from)-x,dz=localZ(from)-z,d=Math.hypot(dx,dz)
        x+=dx*(1-f);z+=dz*(1-f)
        yaw+=(1-f)*headingGap(from.y-heading-yaw)
        const arc=sin(PI*k)*clamp(d*.041)
        swing=arc
        const bracing=leg.delay>0
        const rollToToe=max(0,1.021*fade(-localZ(from),14,63)-leg.fromPitch)
        const heelUp=leg.fromPitch+(bracing?rollToToe*fade(stop,0,.076):0)
        pitch=heelUp*(1-f)+.189*arc
        if(bracing){
          const roll=(heelUp-leg.fromPitch)*.5,mid=heelUp-roll
          const shift=2*sin(roll)*(21.73*sin(mid)+10.61*cos(mid))*(1-f)
          x+=shift*sin(yaw);z+=shift*cos(yaw)
        }
        lift=leg.fromLift*(1-fade(stop,0,bracing?.092:leg.duration))+arc*(2.9+.095*min(d,63))
        if(stop>=leg.delay+leg.duration&&stop-dt<leg.delay+leg.duration&&d>12)catchStep=true
      }
      // Clear the opposite ankle during an inside pivot.
      if(moving&&s*x<4.23){
        const inside=fade(abs(z),29,7)*(.5+.5*fade(lift,0,1.29))
        x=lerp(x,4.23*s,inside*max(pivot,fade(abs(lean),.046,.24)))
      }
      last.set(root.position.x+(c*x+q*z)*.01,heading+yaw,root.position.z+(c*z-q*x)*.01)
      leg.lift=lift
      goal.set(x,lift,z)
      leg.pitch=pitch;leg.yaw=yaw
      // Both legs share one pelvis. Lower it just enough to reach a planted
      // boot rather than straightening the knee and letting the heel hover.
      hip.copy(thigh.position).applyQuaternion(hips.quaternion).add(hips.position)
      const span=sqrt(max(0,sq(upper+lower-.089)-sq(x-hip.x)-sq(z-hip.z)))
      const weight=1-fade(lift,.36,3.2)
      leg.reach=hip.y-sole(pitch)-span
      lowerBy=max(lowerBy,(leg.reach-goal.y)*weight)
      const armCycle=angle+(s>0?PI:0)
      const drive=cos(armCycle+.113+.123*run)*amplitude,lag=cos(armCycle-.164+.06*run)*amplitude
      const out=max(0,drive),reach=max(0,-drive)
      arm.rotation.set(.067+.085*stride+.13*dash+.12*pickup+(.321+.396*run)*drive-.165*run*reach+.088*s*rest+.019*idle,
        s*(.068-.292*dash-.031*stride+.092*drive)+.101*lean,
        s*(.051+.01*idle+.058*out+.066*dash*out-.021*reach)-.032*roll+.107*lean)
      elbow.rotation.set(-.326-.091*stride-.829*dash+(.151+.132*run)*lag-.119*reach+.081*s*rest,
        s*(.057-.114*dash-.041*lag),s*(.014+.061*dash))
      hand.rotation.set(.172+.143*lag-.136*dash+.053*sin(armCycle-.43)*amplitude+.022*idle,
        s*(.294-.19*dash+.139*lag)+.187*rest,s*(-.12-.081*lag+.041*idle))
      lock.rotation.set(-.049,0,s*.02*sin(t*1.81+s))
      tail.rotation.set(.057+.039*sin(t*1.63+s)+.136*stride+.272*dash+.127*pickup-.135*lag+.062*rebound,.044*idle+lean*.224,
        s*(.012+.019*sin(t*1.7-s)+stride*.071-.081*out)+.167*sweeping)
      tip.rotation.set(.055*sin(t*1.67-s)+.152*drive+.177*trailing-.069*float,-.19*sweeping,.056*cos(t*1.92)+.24*sweeping)
    }
    sink=max(min(14,lowerBy),sink-dt*45)
    climbing.update({dt,ground,moving,warp,heading,speed,pace,run,phase,lean,stand,limbs,
      x:root.position.x*100,y:root.position.y*100,z:root.position.z*100})
    const w=climbing.state.weight
    if(w){
      const {rise,body,slope}=climbing.state
      // Treads sit half a riser above the walking line. Flex into the climb.
      hips.position.y+=w*(rise+body*(slope>0?5.6+1.5*slope:5.6+7*slope)-.45*float*body)-(1-w)*sink
      hips.position.z+=w*body*(slope>0?3.1:1.2)*slope
      const hipAt=side=>{
        hip.copy(limbs[side<0?0:1].thigh.position).applyQuaternion(hips.quaternion).add(hips.position)
        return offset.set(root.position.x*100+hip.x*c+hip.z*q,root.position.y*100+hip.y,root.position.z*100+hip.z*c-hip.x*q)
      }
      hips.position.y-=w*climbing.balance(dt,hipAt,warp)
    }else hips.position.y-=sink
    for(const [i,leg] of limbs.entries()){
      const {x,y,z}=leg.goal
      if(!w){positionLeg(leg,x,z,y,leg.pitch,leg.yaw);continue}
      const f=climbing.state.feet[i].out,u=f.x-root.position.x*100,v=f.z-root.position.z*100
      positionLeg(leg,lerp(x,u*c-v*q,w),lerp(z,u*q+v*c,w),lerp(y,f.y-root.position.y*100-sole(f.pitch),w),
        lerp(leg.pitch,f.pitch,w),leg.yaw+headingGap(f.yaw-heading-leg.yaw)*w)
    }
    liftHem()
    // Hair and ribbons keep their standing shape on the move and only follow the head.
    hairRoot.rotation.set(.049-.807*tilt,-sway*.56,.037*sin(t*1.52))
    hairMid.rotation.set(.025*sin(t*1.06),0,.063*sin(1.54*t-.63))
    for(const [i,lock] of curls.entries()){
      const s=both[i]
      ribbons[i].rotation.set(.08+.046*sin(2.6*t+s),-.071*s,s*(.045+.054*sin(2.1*t+s)))
      lock.rotation.set(.061*sin(t*1.6+s),.067*idle,.047*sin(t*1.47+s))
    }
    hairTip.rotation.set(.041*sin(t*1.79),.067*idle,.055*sin(t*1.44-1.42))
    return step&&speed>.23||catchStep
  }
  pose(0,1,0)
  const aligned=new T.Quaternion()
  const {wrist,wristAt,reachHand,gripPair,weaponHands}=weaponArms(root,hips,limbs,.01)
  // Layer over the current stance. The left boot rolls onto its toe as
  // the knee touches down, before the wrists close and the head bows.
  function pray(t){
    const sheath=fade(t,0,.28)*fade(t,.76,.34)
    const kneel=fade(t,.23,1.13)*fade(t,3.2,2.35)
    const clasp=fade(t,.45,1.22)*fade(t,2.96,2.23)
    const bow=fade(t,1.05,1.58)*fade(t,2.49,2.02)
    // Raise her gaze to the crescent before releasing the clasp.
    const lift=fade(t,1.96,2.38)*fade(t,2.99,2.48)
    const breath=sin(t*4.6)*bow
    hips.position.lerp(offset.set(0,50,-3),kneel)
    hips.quaternion.slerp(aligned.identity(),kneel)
    inverseHip.copy(hips.quaternion).invert()
    spine.rotation.x+=.086*kneel+.149*bow+.012*breath
    chest.rotation.x+=.056*bow
    neck.rotation.x+=.163*bow
    head.rotation.x+=.287*bow-.126*(kneel-bow)-.125*lift
    hairRoot.rotation.x-=.61*bow
    hairMid.rotation.x-=.14*bow
    eyes.value.z=lerp(eyes.value.z,1,clasp*(1-lift))
    for(const leg of limbs){
      const {s,goal,pitch,yaw,tail,tip,lock}=leg,back=s>0
      const step=fade(kneel,0,back?.89:.61)
      positionLeg(leg,lerp(goal.x,s*10,step),lerp(goal.z,back?-46:32,step),
        lerp(goal.y,0,step)+4*sin(step*PI),lerp(pitch,back?2.19:0,kneel),yaw*(1-step))
      tail.rotation.x+=.47*kneel
      tip.rotation.x+=.68*kneel
      lock.rotation.x-=.32*bow
      grasp[back?1:0][0]*=1-clasp
      if(sheath){
        wristAt.set(back?.18:.025,.01*hips.position.y+.087,back?.156:.211)
        wrist.setFromEuler(rot.set(-.61,0,back?-.58:1.15,'YXZ'))
        reachHand(leg,sheath)
      }
      wristAt.set(s*.024,.01*hips.position.y+.344-.063*bow+.005*breath+.037*lift,.28+.067*bow+.039*lift)
      wrist.setFromEuler(rot.set(-2.91,0,-s*.053,'YXZ'))
      reachHand(leg,clasp)
    }
    liftHem()
  }
  // A leap from dist/leap.js: pelvis, back, head and arms from one row, and each boot either on
  // its print or free in the air. `hold` takes a boot over from the stance she stood in.
  function leap({weight:w,body:[drop,reach,pitch,back,nod,...swing],feet,flow}){
    stand=1 // the stance of her standing clip, which she rises into
    const low=fade(-drop,24,44)
    hips.position.y+=w*drop;hips.position.z+=w*reach
    hips.rotation.x+=w*pitch
    inverseHip.copy(hips.quaternion).invert()
    spine.rotation.x+=w*back*.62;chest.rotation.x+=w*back*.38
    neck.rotation.x+=w*nod*.4;head.rotation.x+=w*nod*.6
    for(const [i,leg] of limbs.entries()){
      const {goal,arm,elbow,tail,tip,s}=leg,f=feet[i],k=f.hold
      const heel=lerp(leg.pitch*(1-k)+f.pitch,leg.pitch,1-w),roll=w*toeRoll(f.pitch)
      positionLeg(leg,lerp(goal.x,f.x,k),lerp(goal.z-(f.shift||0),f.z,k)+roll,lerp(goal.y,f.y,k),heel,lerp(leg.yaw,f.yaw,k))
      const [x,z,bend]=swing.slice(3*i)
      arm.rotation.x=lerp(arm.rotation.x,x,w);arm.rotation.z=lerp(arm.rotation.z,s*z,w)
      elbow.rotation.x=lerp(elbow.rotation.x,bend,w)
      tail.rotation.x+=w*(1.15*flow-.5*pitch+.6*low);tip.rotation.x+=w*(.5*flow+.5*low)
    }
    hairRoot.rotation.x+=w*(.62*flow-.5*(pitch+back+nod));hairMid.rotation.x+=w*.5*flow;hairTip.rotation.x+=w*.34*flow
    liftHem()
  }
  // Hands and opposite boots move in pairs. The supporting pair stays on
  // the same .35 m rung as the root moves, also when climbing down.
  function climb(height,weight){
    const cycles=height/.7
    const step=q=>q-Math.floor(q)
    const reachAt=f=>.7*(fade(f,.55,1)-f)
    hips.position.x+=3*sin(cycles*tau)*weight
    spine.rotation.x+=.113*weight
    head.rotation.x-=.34*weight
    for(const leg of limbs){
      const {s,goal,pitch,yaw}=leg
      const hand=step(cycles+(s>0?.5:0)),foot=step(cycles+(s<0?.5:0))
      const lift=max(0,35+100*reachAt(foot))
      const swing=sin(PI*fade(foot,.55,1))
      positionLeg(leg,lerp(goal.x,s*15,weight),lerp(goal.z,19-15*swing,weight),
        lerp(goal.y,lift,weight),lerp(pitch,.08+.37*swing,weight),yaw*(1-weight))
      wristAt.set(s*.245,min(1.75+reachAt(hand),9.52-height),.315-.1*sin(PI*fade(hand,.55,1)))
      wrist.setFromEuler(rot.set(-1.99,0,-s*.18,'YXZ'))
      reachHand(leg,weight)
    }
    liftHem()
  }
  // The mouth of the scabbard and the hilt meet on one line at her hip.
  function holdScabbard(limb,sheath,snap,weight,quick){
    const cant=lerp(.163+.104*sheath-.037*snap,.133,quick),angle=lerp(1.73,1.986,quick)
    wrist.setFromEuler(rot.set(cant,angle,-1.512,'YXZ'))
    wristAt.set(.166+.053*sheath-.018*snap,1.058-.023*sheath,.252+.019*sheath).lerp(offset.set(.206,.927,.296),quick)
    if(limb.s<0)wristAt.sub(offset.set(.0167,-.0652,.105+.428*sheath).applyQuaternion(wrist))
    else{
      wristAt.add(offset.set(0,0,.069).applyQuaternion(wrist))
      wrist.setFromEuler(rot.set(-cant,angle-PI,1.221,'YXZ'))
      wristAt.sub(offset.set(-.0256,-.0666,.012).applyQuaternion(wrist))
    }
    reachHand(limb,weight)
  }
  // ---- Yinling's own battle motion. The rows come from kata.js.
  const row=new Float64Array(rowSize),shown=new Float64Array(rowSize),carry=new Float64Array(rowSize),opening=new Float64Array(rowSize)
  const body2=V(),hipAt=V(),twistAxis=V(),twist=new T.Quaternion(),raise=V()
  // Trailing hair and cloth follow a chain of delayed copies of the body.
  const flow={t:null,key:null,since:-9,yaw:[0,0,0],drop:[0,0],last:0,x:0,z:0,stream:0,side:0}
  function resetFlow(){flow.t=null;flow.key=null}
  function unwindWrist(elbow,hand){
    // Share a turned grip between the wrist and the forearm. The hand itself does not move.
    twistAxis.copy(hand.position).normalize()
    const q=hand.quaternion,d=q.x*twistAxis.x+q.y*twistAxis.y+q.z*twistAxis.z
    const angle=2*Math.atan2(d,q.w),half=.5*Math.atan2(sin(angle),cos(angle))
    twist.setFromAxisAngle(twistAxis,half)
    elbow.quaternion.multiply(twist)
    hand.quaternion.premultiply(twist.invert())
  }
  function perform(t,p){
    const {family='katana',motionPose:g=null,arc=null,sheath=null,feet=null,eyeView=false,fall=0,win=0,cast=0,guard=0,hit=0,ready=null,hold=0,kata}=p
    const {clip,age=0,distance=0,key=clip,ghost=false}=kata,pivot=feet?.pivot||0,snap=feet?.snap||0
    const strike=feet?.strike||0,reach=arc?.reach||0,aim=(arc?.aim||0)*reach
    rig.rotation.set(0,0,0);rig.position.set(0,0,0)
    grade=stride=lean=sweeping=sweepRate=recovery=trailing=run=pace=bob=sink=0
    moving=stopping=false
    for(const leg of limbs)leg.planted=false
    const twoHand=/greatsword|hammer|spear/.test(family),twins=family==='daggers',bowAim=family==='bow'
    grasp[0][0]=1
    grasp[1][0]=twoHand||twins||bowAim?1:0
    grasp[1][1]=twoHand||twins||bowAim?0:pivot
    // Pose: stance, then the attack, then whatever happens to her.
    const home=stances.guard[family]
    row.set(home)
    if(ready?.v)mix(row,ready.v,hold)
    if(clip?.track){
      opening.set(row)
      strokeAt(clip.track,age,row,opening)
    }else if(clip?.form===5||pivot)mix(row,g?.move==='draw'||kata.crouch?stances.iai:stances.seal,pivot)
    breathe(row,family,t,(1-.9*(arc?.weight||0))*(1-fall))
    react(row,family,clip?.track?{...p,wind:0}:p)
    if(snap){row[K.y]+=1.6*snap;row[K.nod]+=.05*snap}
    // Whatever interrupts a pose, carry the difference over and let it die out.
    if(!ghost){
      if(flow.t===null||t<flow.t||t-flow.t>.5){flow.t=null;carry.fill(0);flow.since=-9}
      else if(flow.key!==key||flow.family!==family){
        for(let i=0;i<rowSize;i++)carry[i]=shown[i]-row[i]
        carry[K.spin]=Math.atan2(sin(carry[K.spin]),cos(carry[K.spin]))
        flow.since=t
      }
      flow.key=key;flow.family=family
      const left=1-fade(t,flow.since,flow.since+.125)
      if(left)for(let i=0;i<rowSize;i++)row[i]+=carry[i]*left
      shown.set(row)
    }
    if(eyeView){
      // The lens stays at standing height: keep her own chest and knees out of its lower edge.
      for(const [k,w] of [['y',.55],['lean',.7],['bow',.7]])row[K[k]]*=1-w
      row[K.z]-=9;row[K.rz]=min(row[K.rz],16);row[K.lz]=min(row[K.lz],16)
    }
    const v=row,speed=(feet?.rush||0)*distance,dash=clamp((abs(speed)-1.4)/6.5)
    const air=(feet?.lift||0)*100,aloft=fade(air,3,16)
    // Head on the mark. In a turn she keeps her eyes there until the neck runs out, then finds it first.
    const round=feet?.turn||0,q=abs(round)%tau
    const spot=q<PI?-min(q,1.15)*(1-fade(q,1.5,2.7)):min(tau-q,1.15)*fade(q,tau-2.7,tau-1.5)
    const facing=clamp(-(v[K.turn]+v[K.coil])*.93+Math.sign(round)*spot+v[K.gaze]-.267*pivot,-1.32,1.32)
    const level=-(v[K.lean]+v[K.bow])*.78+v[K.nod]
    hips.position.set(v[K.x],93.2-v[K.y],v[K.z]+5*dash)
    hips.rotation.set(v[K.lean]+.17*dash,v[K.turn],v[K.tilt])
    spine.rotation.set(v[K.bow]*.55,v[K.coil]*.54,v[K.bend]*.5)
    chest.rotation.set(v[K.bow]*.45,v[K.coil]*.46,v[K.bend]*.5)
    neck.rotation.set(level*.42-.07*dash,facing*.4,-v[K.bend]*.32)
    head.rotation.set(level*.58-.09*dash,facing*.6,-v[K.bend]*.38-v[K.tilt]*.4)
    // Feet. A boot that has to travel leaves the floor; a boot that stays, stays.
    const steps=limbs.map(({s})=>{
      const main=s<0,at=k=>v[K[(main?'r':'l')+k]]
      return {x:at('x'),z:at('z'),lift:max(0,at('y'))*aloft,pitch:at('p'),yaw:at('w')}
    })
    if(clip?.track&&!aloft){
      strokeAt(clip.track,age+.012,opening)
      const next=opening
      for(const [i,step] of steps.entries()){
        const k=i?'l':'r',v0=strokeAt(clip.track,max(0,age-.012),ghostRow)
        const rate=Math.hypot(next[K[k+'x']]-v0[K[k+'x']],next[K[k+'z']]-v0[K[k+'z']])/.024
        step.lift+=min(8.5,max(0,rate-26)*.031)
      }
      // One boot always carries her.
      const both=min(steps[0].lift,steps[1].lift)
      for(const step of steps)step.lift-=both
    }
    if(dash){
      // Running steps counted back from the landing, so the lead boot arrives with the edge.
      const phase=PI*(1-(feet?.forward||0))*distance/1.18,lead=steps[0].z>steps[1].z?1:-1
      for(const [i,step] of steps.entries()){
        const side=(i?-1:1)*lead,swing=side*cos(phase),rising=max(0,side*sin(phase))
        step.z=lerp(step.z,33*swing,dash)
        step.lift+=dash*(3+15*rising+5*max(0,-swing))
        step.pitch=lerp(step.pitch,.12+.95*max(0,-swing)+.2*rising,dash)
        step.yaw*=1-dash
      }
    }
    if(p.retreatFeet){
      for(const [i,boot] of p.retreatFeet.entries())Object.assign(steps[i],boot)
      // Weight drops into each short recovery step, not a forward sprint.
      hips.position.y-=p.retreatWeight*(3+4*p.retreatBend)
      hips.rotation.x-=.055*p.retreatWeight
    }
    hips.updateMatrix()
    // Sink the pelvis until both supporting legs can reach their boots.
    let room=hips.position.y
    for(const [i,step] of steps.entries()){
      hipAt.copy(base[limbs[i].thigh.i]).sub(base[hips.i]).applyQuaternion(hips.quaternion)
      const dx=step.x-hipAt.x-hips.position.x,dz=step.z-hipAt.z-hips.position.z
      const high=sole(step.pitch)+step.lift+sqrt(max(400,(upper+lower-.4)**2-dx*dx-dz*dz))-hipAt.y
      room=min(room,lerp(high,hips.position.y,clamp(step.lift/16)))
    }
    hips.position.y=room
    inverseHip.copy(hips.quaternion).invert()
    for(const [i,leg] of limbs.entries()){
      const {x,z,lift,pitch,yaw}=steps[i]
      positionLeg(leg,x,z,lift,pitch,yaw)
    }
    // Arms. Targets hang from the pelvis, so a crouch takes the weapon down with it.
    const place=(k,high=1)=>{
      const at=n=>v[K[k+n]]
      body2.set(hips.position.x*.6+at('x'),hips.position.y+at('y'),hips.position.z*.7+at('z')).multiplyScalar(.01)
      let yaw=at('w'),pitch=at('p')
      if(eyeView&&high){
        // Same stroke, gathered towards the middle of a narrow first-person frame.
        const s=k==='a'?-1:1
        body2.x=lerp(body2.x,s*.17+body2.x*.34,.86);body2.y=lerp(body2.y,1.25+(body2.y-1.25)*.36,.86);body2.z=max(body2.z,.34)
        yaw*=.56;pitch=lerp(pitch,clamp(pitch,-.8,1.1),.8)
      }
      wristAt.copy(body2)
      return [pitch,yaw,at('r')]
    }
    const solo=twoHand?clamp(v[K.solo]):0
    if(solo)grasp[1][0]=1-solo
    const toss=(spin,x,y,z,choke=0)=>v[spin]||choke||v[x]||v[y]||v[z]?{spin:v[spin],choke,x:v[x]*.01,y:v[y]*.01,z:v[z]*.01}:null
    p.trick=toss(K.spin,K.wx,K.wy,K.wz,v[K.choke]);p.offTrick=twins?toss(K.twirl,K.vx,K.vy,K.vz):null
    const lengths={katana:.99,daggers:.55,whip:.2,special:.5,bow:.2,greatsword:1.45,hammer:1.05,spear:1.63}
    const floor=(pitch,length)=>{
      const least=-Math.asin(clamp((wristAt.y+root.position.y-.055)/length,-1,1))
      return pitch<PI*.5?max(pitch,least):pitch
    }
    const elbowOut=k=>bowAim&&k==='a'&&g?raise.set(-.9,.2+.55*(g.pull||0),-.62):null
    const [pitch,yaw,roll]=place('a')
    wristAt.y+=.18*aim
    if(twoHand){
      const spear=family==='spear',hammer=family==='hammer'
      gripPair(v[K.slide],spear?1.625:hammer?.99:1.445,hammer?.25:.045,pitch+aim*.8,yaw,roll,1,spear?2.91:.24)
      if(solo){
        // One hand on the haft: the right arm is free to use its whole reach.
        const [pitch,yaw,roll]=place('a')
        wristAt.y+=.18*aim
        wrist.setFromEuler(rot.set(-floor(pitch+aim*.8,lengths[family]),yaw,roll,'YXZ'))
        reachHand(limbs[0],solo)
        const [bp,bw,br]=place('b')
        wrist.setFromEuler(rot.set(-bp,bw,br,'YXZ'))
        reachHand(limbs[1],solo)
      }
    }else{
      wrist.setFromEuler(rot.set(-floor(pitch+(bowAim||family==='special'?.2:1)*aim,lengths[family]),yaw,roll,'YXZ'))
      reachHand(limbs[0],1,elbowOut('a'))
      const [bp,bw,br]=place('b',twins||bowAim||family==='special')
      if(twins)wristAt.y+=.18*aim
      wrist.setFromEuler(rot.set(-(twins?floor(bp+aim,.55):bp+(bowAim?aim:0)),bw,br,'YXZ'))
      reachHand(limbs[1],1)
    }
    if(sheath!==null)for(const limb of [limbs[1],limbs[0]])holdScabbard(limb,sheath,snap,pivot,clip?.stage?fade(row[K.y],6,20):+(g?.move==='draw'))
    for(const {elbow,hand} of limbs)unwindWrist(elbow,hand)
    // Follow-through. Each link chases the one before it, on the battle clock.
    const heading=root.rotation.y+v[K.turn]+v[K.coil]*.7,dt=ghost?0:flow.t===null?0:clamp(t-flow.t,0,.1)
    if(!ghost){
      if(flow.t===null){
        flow.yaw.fill(heading);flow.drop.fill(hips.position.y+air);flow.stream=flow.side=0
      }else if(dt>0){
        const c=cos(root.rotation.y),s=sin(root.rotation.y),vx=(root.position.x-flow.x)/dt,vz=(root.position.z-flow.z)/dt
        const k=1-exp(-dt*11)
        flow.stream+=(clamp((vx*s+vz*c)/7,-1,1)-flow.stream)*k
        flow.side+=(clamp((vx*c-vz*s)/5,-1,1)-flow.side)*k
        let from=heading
        for(let i=0;i<3;i++){
          flow.yaw[i]+=Math.atan2(sin(from-flow.yaw[i]),cos(from-flow.yaw[i]))*(1-exp(-dt*[17,12,9][i]))
          from=flow.yaw[i]
        }
        flow.drop[0]+=(hips.position.y+air-flow.drop[0])*(1-exp(-dt*13))
        flow.drop[1]+=(flow.drop[0]-flow.drop[1])*(1-exp(-dt*9))
      }
      flow.t=t;flow.x=root.position.x;flow.z=root.position.z
    }
    const gap=(a,b)=>clamp(Math.atan2(sin(a-b),cos(a-b)),-1.1,1.1)
    const swing=ghost?0:gap(flow.yaw[0],heading),trail=ghost?0:gap(flow.yaw[1],flow.yaw[0]),tail2=ghost?0:gap(flow.yaw[2],flow.yaw[1])
    const rising=ghost?0:clamp((hips.position.y+air-flow.drop[1])/36,-1,1),stream=ghost?0:flow.stream,drift=ghost?0:flow.side
    const idle=sin(t*2.72),wave=sin(t*1.57),bowed=v[K.lean]+v[K.bow]+level
    expression.value.set(.92*win,.41*hit+.55*strike+.1*(feet?.wind||0),.37+.53*max(strike,guard,feet?.wind||0))
    eyes.value.set(4.85+.5*wave-4.1*pivot,-1.84+3.6*pivot,max(fade(fall,.43,1),hit*.87,(1-pivot)*(1-abs(t%4.16-2.63)/.109)))
    for(const {s,tail,tip,lock} of limbs){
      lock.rotation.set(-.07-.24*bowed-.16*stream-.2*hit,-.2*swing,s*(.02*wave)-.12*swing-.1*drift)
      tail.rotation.set(.09+.03*idle+.62*max(0,stream)+.3*abs(swing)-.42*rising+.3*max(0,v[K.lean]),.42*swing,s*(.03+.016*wave+.2*aloft)-.16*drift)
      tip.rotation.set(.1*wave+.44*max(0,stream)+.3*max(0,-rising)-.5*fall,-.1*trail,.04*wave+.3*trail+s*(.12*aloft+.18*fall))
    }
    liftHem()
    if((feet?.flip||feet?.roll)&&!eyeView){
      rig.rotation.set(feet.flip||0,0,feet.roll||0,'ZXY')
      rig.position.copy(hips.position).sub(offset.copy(hips.position).applyQuaternion(rig.quaternion)).multiplyScalar(.01)
    }
    hairRoot.rotation.set(.07+.34*max(0,stream)-.4*rising-.26*bowed,.5*swing,.035*wave-.24*swing-.16*drift)
    hairMid.rotation.set(.02*idle+.36*max(0,stream)-.34*rising,.34*trail,.035*wave-.46*trail-.2*drift)
    hairTip.rotation.set(.05*wave+.24*max(0,stream)-.3*rising,.3*tail2,.055*idle-.52*tail2)
    for(const [i,ribbon] of ribbons.entries())ribbon.rotation.set(.067+.051*wave+.4*max(0,stream)-.3*rising,-.071*both[i]+.3*swing,.3*trail+both[i]*(.054+.14*aloft))
    for(const [i,lock] of curls.entries())lock.rotation.set(.04*idle+.16*max(0,stream)-.2*rising,.098*wave+.3*trail,both[i]*(.037*wave+.12*aloft)-.24*trail)
  }
  const ghostRow=new Float64Array(rowSize)
  function combat(t,p={}){
    if(p.kata)perform(t,p)
    else sharedCombat(t,p)
  }
  // The pose that guests copy onto their own skeletons.
  function sharedCombat(t,{family='katana',motionPose:g=null,ward=false,wind=0,cut=0,swing=0,follow=0,guard=0,rise=0,dodge=0,hit=0,fall=0,win=0,cast=0,draw=0,hop=0,charge=0,eyeView=false,narrow=0,multi=false,arc=null,sheath=null,feet=null,thrust=false,ready=null,hold=0,retreatFeet=null,retreatWeight=0,retreatBend=0}){
    const idle=sin(t*2.72),flow=sin(t*1.57),air=wind+follow*.66+hop+.42*dodge
    rig.rotation.set(0,0,0);rig.position.set(0,0,0)
    grade=stride=lean=sweeping=sweepRate=recovery=trailing=run=pace=bob=sink=0
    moving=stopping=false
    for(const leg of limbs)leg.planted=false
    grasp[0][0]=1
    const step=feet?.step||0,spring=feet?.spring||0,settle=feet?.sink||0,pivot=feet?.pivot||0
    const twoHand=family!=='katana'&&family!=='whip'&&family!=='special'
    grasp[1][0]=twoHand?1:0
    grasp[1][1]=twoHand?0:pivot
    const heavy=family==='hammer'||family==='greatsword',twins=family==='daggers',bowAim=family==='bow'
    const bowDraw=bowAim?g?.pull||0:0,snap=feet?.snap||0
    const airflow=feet?.turn?sin(feet.turn*.5):0
    const sweep=(arc?arc.x*arc.weight:0)+(ready?.x||0)*hold*.77,high=(arc?arc.y*arc.weight:0)+(ready?.y||0)*hold*.69
    const slope=arc?.slope||0
    const brace=feet?.brace||0,strike=feet?.strike||0
    const vault=feet?.vault||0,tumble=feet?.flip?sin(feet.flip*.5):0
    const lance=family==='spear'&&(g?.move==='pierce'||g?.move==='flurry')
    const ranged=bowAim||family==='special',lash=family==='whip'
    const recoil=g?.recoil||0,pull=g?.pull||0,power=g?.weight||0
    const cross=twins?strike*(g?.step%2?-1:1):0
    const twist=thrust||lance?1.14*swing-.97*wind-.4*sweep:bowAim?-.32-.88*bowDraw+.47*recoil:
      family==='special'?-.88*pull+1.09*recoil:eyeView?-.76*sweep:
      twins?-.96*sweep+1.23*cross:-(heavy?1.19:lash?1.61:1.48)*sweep+.816*swing
    // Drive from the hip before the shoulder. After impact the torso settles
    // over the front knee while the edge and the trailing arm keep travelling.
    const drive=ranged?recoil:((.28+.14*slope)*strike-.21*wind-.102*settle)*(twins?cross:1)
    const leanIn=thrust||lance?.34*wind+.65*swing+.212*step+.239*brace:
      ranged?-.187*pull+(bowAim?-.184:.421)*recoil+.119*settle:
      .351*step+(heavy?.618:.331)*settle+(.457-.253*slope)*swing+(.263+.261*slope)*wind-.198*spring-
      (heavy?.259:.17)*high+.067*pivot+(twins?.182*power:0)+.49*tumble-(heavy?.26:0)*vault
    const crouch=ranged?6*charge+7*pull+4*settle+9*guard:
      thrust||lance?21*wind+17*swing+charge*10+step*3+6*brace:
      (16+9*slope)*wind+charge*10+(7-5*slope)*swing+guard*6+(13-6*slope)*settle+
      dodge*11+hit*5+max(0,-high)*4+(heavy?5*settle+4*wind:twins?10*power:0)+snap
    const k=fade(fall,.05,.84),bow=fade(fall,.43,1)
    hips.position.set(.71*idle-6.2*k+3.79*twist-3*settle-4*cross,93.2+.49*idle-crouch-38.3*k+4.12*win+2*pivot,
      10.4*charge-12*wind-4.7*spring+4*swing+(lance||thrust?12:5)*brace-4*pull)
    hips.rotation.set(.041+.218*leanIn,-.19+.34*twist+.154*follow+.42*drive,-.012+.078*twist+.041*k+.16*spring-.107*airflow)
    if(retreatFeet){hips.position.y-=retreatWeight*(3+4*retreatBend);hips.rotation.x-=.055*retreatWeight}
    inverseHip.copy(hips.quaternion).invert()
    spine.rotation.set(.055+.493*leanIn+.135*dodge-.273*hit+.38*bow-.049*win,-.11+.376*twist+.102*follow,.012+.122*twist-.17*follow-.19*hit+.11*bow+.13*cross)
    chest.rotation.set(-.012*idle+.096*bow+.26*leanIn,-.04+.017*flow+.28*twist+.4*cast-.18*drive,.01+.1*dodge+.082*high-.119*cross+.17*airflow)
    neck.rotation.set(-.018-.033*guard+.19*bow-.154*leanIn,.136-.192*twist,.016*flow)
    head.rotation.set((.073+.154*(sheath||0)+.054*snap)*pivot-.034+.023*flow-.426*leanIn-.21*hit+.287*bow+.113*draw,
      .134-.478*twist-.26*cast-.51*win-.267*pivot-.21*drive,-.02-.09*wind+.1*hit-.197*bow)
    expression.value.set(.92*win,.41*hit+.55*max(strike,swing)+.13*wind,.37+.53*max(strike,guard,wind))
    eyes.value.set(4.85+.63*flow-4.1*pivot,-1.84+hop*.59+3.6*pivot,max(bow,hit*.87,(1-pivot)*(1-abs(t%4.16-2.63)/.109)))
    for(const {s,arm,elbow,hand,thigh,shin,foot,tail,tip,lock} of limbs){
      const main=s<0
      const back=main?0:1
      // The trailing knee folds in flight. On landing the lead foot takes the weight.
      const width=charge*9.7+settle*5.3+(heavy?8*wind+4*brace:0)+4*abs(airflow)+6*pull
      const pivotStep=sin(PI*pivot)
      const tuck=max(0,hop-step*.65-spring*.55)
      const f=main?[lerp(-15+5*win-width+8.4*hop,-21,k),
        lerp(16+33*charge-12*win-36*step-51*spring-21*pivot,32,k),
        10*step+14*tuck+23*spring+10*pivotStep,.014+.311*hop+.47*spring]:
        [lerp(14-4*win+width-9.4*hop,11,k),lerp(-17-24*charge-7*wind+13*win-21*step+47*spring+30*pivot,-39,k),
         25*step+18*tuck+5*spring+5*pivotStep,.018+.274*charge+1.158*k+.754*hop]
      if(thrust||lance){
        // Long grounded stride, then bring the trailing foot up under the body.
        f[0]+=s*(4*wind+3.5*swing)
        f[1]+=main?24*step+13*swing-16*wind+7*brace:9*step-10*swing
        f[2]=main?8*step:5*sin(PI*follow)
        if(!main)f[3]+=.29*swing+.23*step
      }else{
        f[1]+=12*wind-(main?12:9)*s*brace
        if(heavy){
          f[2]=main?12*step:0
          f[3]+=main?0:.286*brace
        }
        if(airflow){f[2]+=abs(airflow)*(main?1:18);f[1]+=s*13*airflow}
        if(twins)f[1]-=14*s*cross
        if(ranged){
          f[1]+=s*(bowAim?38:19)*power
          f[2]+=main?0:13*recoil
        }
        if(tuck){
          f[1]+=tuck*(heavy?(main?9:-32):main?25:-26)
          f[2]+=tuck*(heavy?(main?4:23):main?17:9)
          f[3]+=tuck*(main?.14:.542)
          f[1]+=tumble*(main?-15:46)
          f[2]+=tumble*(main?19:12)
          if(family==='spear'){
            f[1]+=s*32*tuck
            f[2]-=(main?24:0)*tuck
          }
        }
      }
      const retreatBoot=retreatFeet?.[back]
      if(retreatBoot)positionLeg({s,thigh,shin,foot},retreatBoot.x,retreatBoot.z,retreatBoot.lift,retreatBoot.pitch,retreatBoot.yaw)
      else positionLeg({s,thigh,shin,foot},...f,s*(.213+.047*s))
      if(main&&eyeView){
        // The same wrist bones stay in frame at a phone's narrower horizontal field of view.
        arm.rotation.set(-.954+.019*idle-.21*wind-.403*swing-.083*guard+.227*follow+.631*draw+.29*hit+.162*cast,
          .326+.247*narrow-(multi?.136*(1-narrow):0)+.33*cut-.26*wind+.227*swing+.411*follow+.09*guard-.045*cast,-.106-.206*wind+.047*follow-.349*draw-.043*cast-.098*hit,'YXZ')
        elbow.rotation.set(-.952-.026*idle-.251*wind+.612*swing+.218*follow-.122*guard+.409*draw,0,.04)
        hand.rotation.set(1.523+.036*idle+.48*cut-.696*wind+.186*swing+.15*follow-.16*guard-.188*cast,-.095-.205*narrow+.31*swing+.559*guard+.26*follow,.141-.085*idle+.264*guard+.594*follow)
      }else if(main){
        arm.rotation.set(-.49+.033*idle-.49*wind-.624*swing-.53*guard-.33*follow+.56*draw+.29*hit+.36*bow+.39*win,
          .123+.43*cut-.69*wind+.81*follow+.71*guard+.22*cast,-.128-.21*wind+.16*follow-.62*draw-.47*cast-.24*hit,'YXZ')
        elbow.rotation.set(-.874-.067*idle-.38*wind+.67*swing+.255*follow-.62*guard+.59*bow+.48*win+.3*draw,0,.043+.25*guard)
        hand.rotation.set(.74+.54*cut-.29*wind+.47*swing+.57*follow-.21*guard-.3*cast-.67*rise+.43*win,.194-.36*wind+.28*follow,.16+.07*idle-.51*wind+.38*follow)
      }else{
        const fan=max(swing,follow*.916,step,spring,brace*.84)
        arm.rotation.set(-.11+.044*flow+.82*fan-.716*guard-.51*wind-.98*cast+.13*hit-.4*bow,
          -.39-.18*guard+.94*fan+.44*twist,.34+1.19*fan+.37*dodge+.41*cast+.49*wind-.23*guard,'YXZ')
        elbow.rotation.set(-.99-.054*flow+.817*fan-.56*guard-.21*wind+.47*bow+.31*win,0,0)
        hand.rotation.set(.18+.16*cast,.19+.13*wind,-.22+.13*idle+.51*cast)
      }
      if(main&&hold>0&&!eyeView){
        wristAt.set(-.083-.377*ready.x,1.047+.461*ready.y+.008*idle,.394)
        wrist.setFromEuler(rot.set(-.75*ready.y,-1.528*ready.x,.624-.31*ready.x,'YXZ'))
        if(ready.thrust){
          wristAt.set(-.271,1.076+.01*idle,.565)
          wrist.setFromEuler(rot.set(-.066,.113,.743,'YXZ'))
        }
        reachHand(limbs[0],.923*hold)
      }
      if(thrust&&main){
        // Draw in close on the bent elbow. At extension the point stays on the line of travel.
        wristAt.set(-.294-.162*wind+.195*swing,1.086-.118*wind+.216*arc.aim, .313-.418*wind+.698*swing)
        wrist.setFromEuler(rot.set(-.205*arc.aim-.035,.081+.197*wind,.854,'YXZ'))
        reachHand(limbs[0],arc.weight)
      }else if(main&&arc&&arc.weight>0&&family==='katana'){
        const {x,y,reach,weight,aim}=arc
        const center=eyeView?1.252:.01*hips.position.y+.295+.046*settle
        wristAt.set(-.061-(eyeView?.267:.649)*x,center+(eyeView?.211:.494)*y+.178*aim*reach,
          .249+.571*reach+(eyeView?.107:.064*charge-.203*abs(x)))
        const pitch=eyeView?.85*y:y>0?1.571*y:(.701-.244*settle)*y
        const floorPitch=Math.asin(clamp(.147-wristAt.y-root.position.y,-1,0))
        wrist.setFromEuler(rot.set(-max(floorPitch,pitch+aim*reach),-x*(eyeView?1.049:2.141)+.079,.56-.826*x,'YXZ'))
        reachHand(limbs[0],weight)
      }
      if(sheath!==null)holdScabbard(limbs[back],sheath,snap,pivot,g?.move==='draw')
      if(cast&&sheath===null&&family==='katana'){
        if(main){
          wristAt.set(ward?-.191:-.48,ward?1.054:1.132,ward?.431:.032)
          wrist.setFromEuler(rot.set(ward?-1.078:.47,ward?.76:-1.86,1.18,'YXZ'))
        }else{
          wristAt.set(ward?.136:.239,ward?1.313:1.542,ward?.498:.427)
          wrist.setFromEuler(rot.set(ward?-1.8:-2.91,-.48,-.193,'YXZ'))
        }
        reachHand(limbs[back],cast)
      }
      lock.rotation.set(-.082-.21*follow-.31*hit+.49*bow,-.061*wind,s*(.022*flow+.06*air))
      tail.rotation.set(.08+.03*idle+.403*air+(thrust?.48*swing:0)-.13*hit+.1*back,.12*flow+.386*(wind-follow),s*(.022+.018*flow+.19*air+.26*bow))
      tip.rotation.set(.12*flow+.24*follow-.61*k,-.23*air,.04*flow+.187*(wind-follow)+s*.24*k)
    }
    liftHem()
    if(family!=='katana')weaponHands(family,g,cast,guard,win,fall,eyeView)
    if(vault&&!eyeView){
      // Rotate the solved pose about the pelvis instead of the ground pivot.
      rig.rotation.set(feet.flip,0,feet.bank,'ZXY')
      rig.position.copy(hips.position).sub(offset.copy(hips.position).applyQuaternion(rig.quaternion)).multiplyScalar(.01)
    }
    hairRoot.rotation.set(.083+.135*wind+.087*follow-.47*bow+.294*step+(thrust?.255*swing:0),-.114-.19*twist+.32*sin(pivot*PI),.039*flow+.097*wind-.195*twist)
    hairMid.rotation.set(.023*idle+.167*air+.217*step-.22*hit-.31*bow,.167*(wind-follow)-.176*twist,.04*flow+.29*follow-.327*twist+.474*spring-.41*sin(pivot*PI)+.466*airflow)
    hairTip.rotation.set(.058*flow+.299*charge+.263*follow-.19*hit-.249*spring,.14*idle-.28*follow,.066*idle+.219*wind-.183*twist)
    for(const [i,ribbon] of ribbons.entries())ribbon.rotation.set(.067+.051*flow+.32*step+.249*air-.166*hit,-.071*both[i]-.19*twist,.266*airflow+both[i]*(.054+.15*air))
    for(const [i,lock] of curls.entries())lock.rotation.set(.04*idle+.14*air,.098*flow-.27*wind,both[i]*(.037*flow+.164*air))
  }
  // Keep the complete silhouette in the wet floor reflection, even at eye level.
  function firstPerson(on){
    if(eyesOnly===on)return
    eyesOnly=on
    for(const mesh of body)if(on)mesh.layers.disable(0);else mesh.layers.enable(0)
  }
  return {root,rig,footprints,pose,pray,climb,leap,combat,resetFlow,faceState:{gaze:eyes.value,expression:expression.value},get blink(){return eyes.value.z},
    get bob(){return bob},get stride(){return {phase,stairs:climbing.state.weight,climb:grade,...input}},setStride(k,bellSkirt=false){reachScale=k;climbing.state.bellSkirt=bellSkirt},grip,offhand:limbs[1].hand,head,firstPerson}
}

// Manual campaign movement only. The exported source walk/run clips stay untouched.
export const explorationRunSpeed=5.4
// Keep the established walk-to-run transition; distribute the extra speed
// above the former 4.8 m/s sprint between a longer step and a faster beat.
export const explorationRunReach=speed=>1+.08*fade(speed,1.69,4.8)+.06*fade(speed,4.8,explorationRunSpeed)

// Speed to cadence, shared with dist/locomotion.js so that everyone's boots strike on the same beat.
export function strideClock(stride=1,blendRate=13){
  const {damp,smoothstep:smooth}=T.MathUtils
  let phase=0,move=0,run=0
  const clock={
    get phase(){return phase},get move(){return move},get run(){return run},
    advance(dt,speed,wish,solver,runReach=1){
      const d=clamp(dt,0,.12)
      move=damp(move,wish>.03?smooth(speed,0,.55):0,blendRate,d)
      run=damp(run,smooth(speed,1.69,4.15),min(12,blendRate),d)
      const length=stride*runReach
      const rate=(1-run)*clamp(speed/(1.69*length),0,1.3)/(56/60)+run*clamp(speed/(4.15*length),0,1.3)/(40/60)
      // Stay in step with the solver, whose boots strike at the start of its clock.
      // Its flights have their own cadence, and a stop or turn can restart it.
      const strike=solver.phase+.28-.043*run,gap=((strike-phase-rate*d)%1+1.5)%1-.5
      phase=(phase+rate*d+gap*(move<.12?1:1-exp(-d*lerp(9,60,solver.stairs)))+1)%1
      return clock
    },
    reset(){phase=move=run=0}
  }
  return clock
}

// Batch in bind space once. Each skinned vertex is a convex combination
// of its bones' transformed points, so their union box contains every pose.
// Morphing hands stay in the pass. Never clip the main model or its shadow.
export function reflectionBounds(root){
  const parts=[],point=V(),matrix=new T.Matrix4(),frustum=new T.Frustum()
  const bounds=new T.Box3(),part=new T.Box3()
  root.traverse(mesh=>{
    if(!mesh.isSkinnedMesh||mesh.userData.firstPersonOnly||mesh.morphTargetInfluences)return
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes,boxes=[]
    const {bones,boneInverses}=mesh.skeleton
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i)
      for(let j=i*4;j<i*4+4;j++)if(skinWeight.array[j]){
        const k=skinIndex.array[j]
        boxes[k]??=new T.Box3()
        boxes[k].expandByPoint(point)
      }
    }
    const joints=boxes.map((box,i)=>({bone:bones[i],box:box.applyMatrix4(boneInverses[i])})).filter(Boolean)
    parts.push({mesh,joints})
  })
  return camera=>{
    if(camera)frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const {mesh,joints} of parts){
      bounds.makeEmpty()
      if(camera)for(const {bone,box} of joints)bounds.union(part.copy(box).applyMatrix4(bone.matrixWorld))
      if(!camera||frustum.intersectsBox(bounds.expandByScalar(.02)))mesh.layers.enable(2)
      else mesh.layers.disable(2)
    }
  }
}
