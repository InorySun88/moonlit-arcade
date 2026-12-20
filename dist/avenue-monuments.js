import * as T from './vendor/three.js'
import {V,PI,sin,cos,fade} from './geometry.js'

const sides=[-1,1],gold=0xffc56b,brass=0xd99545,bronze=0xa56434,patina=0x498a80
const steel=0x666462,gunmetal=0x383e49,basalt=0x766e68,black=0x201c22
const amber=new T.Color(4.85,1.76,.29),signal=new T.Color(2.45,1.07,.21)
const rise=3.45,duration=1.35

export function avenueMonuments({scene,layout,kit,m,put,cube,drum,ring,lanterns}){
  const metal=m.bronze,stone=m.edge
  // A local +Z faces the observer. Local YXZ rotations match castle.put.
  function mount(x,z,yaw,range){
    return (g,mat,u,y,v,w,h=w,d=w,c,r=0,rx=0,rz=0,far=range)=>
      put(g,mat,x+u*cos(yaw)+v*sin(yaw),y,z-u*sin(yaw)+v*cos(yaw),w,h,d,c,yaw+r,rx,rz,far)
  }

  // One seal for the plinths, breastplates and both faces of the rising gate.
  // The fan folds over the two slopes of the breastplate.
  function seal(part,y,z,w,h,fold=0,face=1){
    for(const s of sides)for(let i=0;i<6;i++){
      const end=w*(.416+.115*i),height=h*(-.668+.218*i)
      part(kit.sunRay,metal,0,y,z+face*i*.008,Math.hypot(end,height),h*1.175,h,
        [brass,gold,bronze,gold,patina,brass][i],(s===1?0:PI)+s*face*fold,0,Math.atan2(height,end))
    }
    const r=face===1?0:PI
    part(kit.sun,metal,0,y,z+.109*face,h*1.346,h,h,gold,r)
    part(drum,metal,0,y,z+.15*face,.318*h,.122*h,.318*h,bronze,r,PI/2)
    part(drum,metal,0,y,z+.211*face,.253*h,.096*h,.253*h,gold,r,PI/2)
  }

  function guardian(side){
    const x=17.86*side,z=-34.96,yaw=-side*1.015
    const base=mount(x,z,0,122),body=mount(x,z,yaw,122)
    for(const [y,w,h,c] of [[-.11,4.5,.58,basalt],[.45,4.32,.15,brass],[.58,4.17,1.51,basalt],
      [2.08,4.24,.11,gold],[2.18,4.16,.35,basalt],[2.52,3.79,.36,basalt],[2.87,3.55,.066,brass],[2.93,3.51,.11,basalt]]){
      base(kit.plinth,c===basalt?stone:metal,0,y,0,w,h,w,c)
    }
    for(const r of [0,PI/2,PI,-PI/2]){
      const face=mount(x,z,r,87)
      seal(face,1.38,4.213,2.06,.735)
      for(const s of sides){
        face(kit.slab,metal,2.59*s,1.365,4.143,.46,1.63,.32,bronze)
        face(kit.slab,metal,2.59*s,1.365,4.312,.22,1.44,.036,patina)
        face(kit.sun,metal,2.59*s,1.365,4.373,.12,.55,.5,gold)
      }
    }
    // Tapered barrel underneath two overlapping lames and a flared gorget.
    body(kit.cuirass,metal,0,3.02,0,1,1,1,patina)
    body(kit.binding,metal,0,3.13,.135,2.072,.14,1.681,brass)
    body(kit.fauld,metal,0,4.49,0,1,1,1,steel)
    body(kit.binding,metal,0,4.476,.147,1.877,.11,1.69,bronze)
    body(kit.breastplate,metal,0,5.81,0,1,1,1,0x626563)
    body(kit.binding,metal,0,5.824,.152,2.025,.11,1.87,brass)
    body(kit.gorget,metal,0,8.14,0,1,1,1,patina)
    body(kit.binding,metal,0,8.184,.117,1.862,.135,1.69,brass)
    body(kit.binding,metal,0,9.269,.035,1.5,.118,1.327,gold)
    body(kit.gorget,metal,0,9,-.125,.681,1.973,.702,0x434743)
    body(kit.binding,metal,0,10.412,-.106,.99,.087,.931,bronze)
    body(kit.keel,metal,0,3.022,0,1,1,1,brass)
    body(kit.keel,metal,0,3.022,.033,.38,1,1,gold)
    seal(body,7.188,2.39,2.64,1.18,.39)

    // Rolled shoulders, round pivots and the crown's raised central comb.
    for(const s of sides){
      for(const [y,u,k,c] of [[6.18,2.87,.94,gunmetal],[6.85,2.79,1,patina]]){
        body(kit.pauldron,metal,s*u,y,0,k,k,k,c,0,0,s*.314)
        body(kit.binding,metal,s*(u+.007),y-.023,0,k*1.356,.122,k*1.671,brass,0,0,s*.314)
        body(kit.binding,metal,s*(u+.018),y-.055,0,k*1.244,.069,k*1.55,gunmetal,0,0,s*.314)
      }
      body(drum,metal,s*2.718,7.876,1.422,.596,.224,.596,bronze,0,PI/2)
      body(drum,metal,s*2.718,7.876,1.57,.5,.13,.5,patina,0,PI/2)
      body(kit.sun,metal,s*2.718,7.876,1.67,.586,.56,.62,gold)
      body(drum,metal,s*1.154,11.406,.157,.287,.226,.287,brass,s*PI/2,PI/2)
      body(drum,metal,s*1.282,11.406,.157,.186,.111,.186,bronze,s*PI/2,PI/2)
      body(drum,metal,s*.982,10.665,.127,.134,.125,.134,bronze,s*PI/2,PI/2)
    }
    body(kit.helm,metal,0,11.564,0,1,1,1,steel)
    body(kit.binding,metal,0,11.554,.112,1.366,.101,1.6,brass)
    body(kit.crest,metal,0,11.638,0,1.074,1.089,1,brass,PI/2)
    body(kit.crest,metal,0,11.609,0,1.017,1.018,1.19,gunmetal,PI/2)
    body(kit.cheek,metal,0,10,0,1,1,1,0x625d5a)
    body(kit.visorLip,metal,0,10,0,1,1,1,brass)
    body(kit.visorSlit,metal,0,11.395,.005,1.085,1.3,1.01,black)
    body(kit.visorSlit,m.glow,0,11.41,.075,1.06,.89,1.006,amber)

    // Blade tips face out over the water. Each has a bronze perimeter, a
    // recessed verdigris face and its own raised central quill.
    const fan=mount(x+side*1.133,z+2.723,-side*.14,122)
    const blade=side===1?kit.pinion:kit.leftPinion,quill=side===1?kit.rachis:kit.leftRachis
    const inlay=side===1?kit.pinionFace:kit.leftPinionFace
    for(let i=0;i<5;i++){
      const a=-side*(.448+i*.273),len=[9.92,9.078,8.236,7.221,6.12][i],w=1.24-i*.054
      const depth=-i*.119
      fan(blade,metal,0,8.008,depth,w,len,1.68,brass,0,0,a)
      fan(inlay,metal,0,8.008,depth+.064,w,len,1.68,i%2?0x558f84:0x40776c,0,0,a)
      fan(quill,metal,0,8.008,depth+.052,w,len,1.68,gold,0,0,a)
    }
    fan(drum,metal,0,8.008,.368,.825,.365,.825,bronze,0,PI/2)
    fan(drum,metal,0,8.008,.574,.747,.1,.747,patina,0,PI/2)
    fan(kit.sun,metal,0,8.008,.694,.773,.844,1,gold)
    fan(drum,metal,0,8.008,.773,.234,.18,.234,gold,0,PI/2)
  }

  function horn({horn:{x:px,z:pz},x,z}){
    const part=mount(px,pz,Math.atan2(x-px,z-pz),42)
    for(const [y,r,h,c] of [[0,.68,.176,basalt],[.166,.633,.044,gold],[.205,.574,.625,basalt],
      [.813,.597,.077,bronze],[.883,.629,.105,basalt],[.977,.607,.026,brass],[.991,.554,.031,basalt]]){
      part(kit.plinth,c===basalt?stone:metal,0,y,0,r,h,r,c)
    }
    for(const s of sides){
      part(kit.sun,metal,.586*s,.534,0,.261,.272,.57,brass,PI/2)
      part(kit.ferrule,metal,0,1.152,.383*s,.098,s===1?.27:.228,.088,bronze)
      part(kit.plinth,metal,0,1.021,.383*s,.182,.055,.124,brass)
    }
    part(kit.eyelet,metal,0,.648,-.623,1,1,1,brass)
    part(kit.slab,metal,0,.803,-.628,.078,.153,.104,gold)
    // The return profile of the turned horn is visible right into the throat.
    // Keep the bell lip inside the plinth's clearance, even when it points
    // diagonally across the approach. Move the collars with the tapered bore.
    const tilt=.144,pitch=PI/2-tilt,length=.894
    const Y=t=>1.206+t*length*sin(tilt),Z=t=>(t-.854)*length*cos(tilt)
    part(kit.trumpet,metal,0,Y(0),Z(0),1,length,1,0xe9a856,0,pitch)
    part(kit.eyelet,metal,0,Y(1.739),Z(1.739),2.425,2.425,1.135,gold,0,-tilt)
    for(const [t,r,w] of [[.16,.046,.036],[.291,.058,.039],[.442,.073,.055],[.66,.096,.129],
      [1.063,.123,.061],[1.149,.136,.063],[1.247,.158,.074]]){
      part(kit.ferrule,metal,0,Y(t),Z(t),r,w,r,t===.66?bronze:gold,0,pitch)
    }
    part(kit.eyelet,metal,0,Y(.66)+.233,Z(.66),1,1,1,gold,PI/2)
    part(kit.ferrule,metal,0,Y(.66)+.104,Z(.66),.043,.092,.043,brass)
    for(const s of sides){
      const r=s*(PI/2+.49)
      part(drum,metal,s*.251,Y(1.526),Z(1.526),.118,.031,.109,patina,r,PI/2)
      part(kit.sun,metal,s*.272,Y(1.526),Z(1.526),.174,.182,.32,gold,r)
      part(drum,metal,s*.295,Y(1.526),Z(1.526),.049,.038,.049,bronze,r,PI/2)
    }
    for(const r of [.926,1.122])part(ring,m.glow,0,.052,0,r,r,.561,signal,0,PI/2)
    for(let j=0;j<8;j++){
      const a=j*PI/4
      part(kit.sun,m.glow,1.121*sin(a),.06,1.121*cos(a),.074,.233,.19,amber,a,-PI/2)
    }
    lanterns.push(V(px,1.871,pz))
  }

  // Static work uses the castle's distance batches. All moving brass of a
  // given shape shares one buffer across the two independently driven gates.
  const moving=new Map()
  function attach(parent){
    return (g,mat,x,y,z,w,h=w,d=w,c,yaw=0,rx=0,rz=0)=>{
      const key=g.id+'/'+mat.id
      if(!moving.has(key))moving.set(key,{g,mat,parts:[]})
      const q=new T.Quaternion().setFromEuler(new T.Euler(rx,yaw,rz,'YXZ'))
      const local=new T.Matrix4().compose(V(x,y,z),q,V(w,h,d))
      moving.get(key).parts.push({parent,local,c})
    }
  }

  function gate(entry){
    const {x,z,side}=entry,yaw=-side*PI/2
    const post=mount(x,z,yaw,106)
    const root=new T.Group()
    root.position.set(x,0,z)
    root.rotation.y=yaw
    const carriage=new T.Group()
    root.add(carriage)
    const lift=attach(carriage),drives=[]
    for(const s of sides){
      const u=s*3.3
      // A stepped stone pier leaves 5.6 m clear between its inner faces.
      for(const [y,w,d,h,c] of [[0,.5,.934,.34,basalt],[.325,.489,.89,.09,brass],[.398,.468,.851,1.018,basalt],
        [1.401,.458,.805,.135,bronze],[1.516,.431,.748,2.265,basalt],[3.76,.448,.766,.136,brass],
        [3.875,.416,.689,.83,basalt],[4.689,.426,.708,.123,brass],[4.798,.377,.583,2.291,gunmetal]]){
        post(kit.plinth,c===basalt||c===gunmetal?stone:metal,u,y,0,w,h,d,c)
      }
      for(const face of sides){
        post(kit.slab,metal,u,2.619,face*.743,.394,2.06,.113,bronze)
        post(kit.slab,metal,u,2.601,face*.809,.247,1.948,.055,patina)
        post(kit.sun,metal,u,2.563,face*.886,.235,.948,.526,gold)
        post(kit.slab,metal,u,6.127,.586*face,.184,2.779,.108,brass)
        post(kit.slab,metal,u+s*.29,6.103,.494*face,.091,2.655,.149,bronze)
      }
      post(kit.slab,metal,s*2.841,3.713,0,.078,7.236,.352,bronze)
      for(const y of [.638,2.31,3.152,4.111,5.758,6.88]){
        post(kit.slab,metal,s*2.911,y,0,.213,.173,.421,brass)
      }

      // Dual ratchets, a grooved spindle and two lines meet the gate ears.
      const spindle=new T.Group(),line=new T.Group(),drive=new T.Group()
      const wind=attach(spindle),rope=attach(line),wheel=attach(drive)
      root.add(spindle,line,drive)
      spindle.position.set(u,7.297,0)
      wind(kit.windlass,metal,0,0,0,1,1,1.48,bronze)
      drive.position.set(u,5.429,.732)
      wheel(drum,metal,0,0,0,.349,.224,.349,bronze,0,PI/2)
      wheel(drum,metal,0,0,.108,.289,.064,.289,gunmetal,0,PI/2)
      for(let i=0;i<4;i++)wheel(cube,metal,0,0,.143,.549,.046,.056,brass,0,0,i*PI/4)
      wheel(drum,metal,0,0,.167,.114,.127,.114,gold,0,PI/2)
      for(const track of sides)post(cube,metal,u+.337*track,6.363,.788,.035,1.868,.03,brass)
      for(const face of sides){
        wind(kit.ratchet,metal,0,0,face*.696,1,1,1,brass)
        wind(drum,metal,0,0,face*.764,.294,.045,.294,gunmetal,0,PI/2)
        for(let i=0;i<3;i++)wind(cube,metal,0,0,face*.797,.514,.047,.049,brass,0,0,i*PI/3)
        wind(drum,metal,0,0,face*.831,.123,.098,.123,gold,0,PI/2)
        rope(drum,metal,0,0,.214*face,.042,1,.042,brass)
      }
      drives.push({s,spindle,line,drive})

      lift(cube,metal,s*2.721,1.957,0,.169,3.131,.239,brass)
      lift(kit.eyelet,metal,s*2.403,3.485,0,.716,.716,1.45,gold)
      lift(drum,metal,s*2.403,3.532,0,.057,.504,.057,brass,0,PI/2)
    }
    for(let i=-5;i<=5;i++){
      const u=i*.488
      lift(cube,metal,u,1.764,0,.084,2.654,.096,brass)
      lift(kit.grilleSpike,metal,u,.075,0,1,1,1,gold)
      for(const y of [.52,1.369,2.223])lift(cube,metal,u,y,0,.146,.152,.182,gold)
    }
    for(const y of [.52,1.369,2.223])lift(cube,metal,0,y,0,5.377,.106,.124,bronze)
    lift(kit.slab,metal,0,3.209,0,5.52,.552,.308,gunmetal)
    for(const y of [2.935,3.5])lift(cube,metal,0,y,0,5.515,.098,.357,brass)
    for(const face of sides)seal(lift,3.273,face*.196,2.31,.649,0,face)

    let progress=entry.open?1:0
    function pose(){
      const distance=rise*fade(progress,0,1)
      carriage.position.y=distance
      for(const {s,spindle,line,drive} of drives){
        spindle.rotation.z=-s*distance/.286
        drive.rotation.z=spindle.rotation.z
        const lower=3.527+distance,dy=spindle.position.y-lower,dx=.611*s
        line.position.set(s*2.403+dx/2,lower+dy/2,0)
        line.rotation.z=-Math.atan2(dx,dy)
        line.scale.y=Math.hypot(dx,dy)
      }
      root.updateMatrixWorld(true)
    }
    pose()
    return dt=>{
      const target=entry.open?Math.min(1,progress+dt/duration):0
      if(target===progress)return false
      progress=target
      pose()
      return true
    }
  }

  for(const s of sides)guardian(s)
  const gates=layout.shortcuts.map(entry=>{
    horn(entry)
    return gate(entry)
  })
  for(const batch of moving.values()){
    const {g,mat,parts}=batch
    const obj=batch.obj=new T.InstancedMesh(g,mat,parts.length)
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    obj.name='Avenue wing gates'
    obj.layers.enable(1)
    obj.layers.enable(2)
    parts.forEach(({c},i)=>obj.setColorAt(i,new T.Color(c)))
    scene.add(obj)
  }
  const world=new T.Matrix4()
  function upload(){
    for(const {obj,parts} of moving.values()){
      parts.forEach(({parent,local},i)=>obj.setMatrixAt(i,world.multiplyMatrices(parent.matrixWorld,local)))
      obj.instanceMatrix.needsUpdate=true
      obj.computeBoundingSphere()
    }
  }
  upload()
  return (dt=0)=>{
    let changed=false
    for(const animate of gates)if(animate(dt))changed=true
    if(changed)upload()
  }
}
