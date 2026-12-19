import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,clamp,join} from './geometry.js'

const x=-121.6,z=-592.8,top=89.6,span=7.6,edge=3.65,hook=2.82
const shaft=top+5.72,barrel=.646,sheave=.542
const sides=[-1,1],steel=0x484959,iron=0x2d3039,red=0x852537
const brass=0xb57636,gold=0xf1bc6b,stone=0xb5aea0
const dormant=new T.Color(2.82,.158,.03),live=new T.Color(.11,2.15,1.57)
// Feed opposite tangents of a common winding drum. Both cables shorten
// together even though their free pulleys revolve in opposite directions.
const axle=s=>shaft-s*barrel-sheave

function headframes({kit,m,box,put,drum,cap}){
  for(const face of sides){
    const v=z+face*edge
    for(const s of sides){
      const u=x+s*3.47
      // High, open guides at the four corners keep the central views clear.
      put(kit.clusteredPier,m.edge,u,-1,v,.238,shaft+3.04,.238,steel,0,0,0,600)
      box(u+s*.194,shaft*.5,v,.107,shaft,.16,m.bronze,brass,0,298)
      for(let i=0;i<=5;i++){
        const y=top*i/5
        put(kit.abacus,m.bronze,u,y-.16,v,.318,.52,.318,brass,0,0,0,243)
        put(kit.slab,m.bronze,u,y+.54,v,.522,.48,.51,red,0,0,0,213)
        put(kit.star,m.bronze,u,y+.54,v+.263*face,.21,.27,.68,gold,0,0,0,127)
        if(i<5)box(u,y+1.026,v+.234*face,.126,.19,.081,m.glow,new T.Color(2.26,.71,.18),0,169)
      }
      put(kit.pinnacle,m.edge,u,shaft+1.97,v,.51,3.06,.51,stone,PI/8,0,0,423)
      put(cap,m.bronze,u,shaft+4.91,v,.132,1.48,.132,gold,0,0,0,437)
      for(const h of [shaft-2.14,shaft+1.72]){
        put(kit.slab,m.bronze,u,h,v,.67,.42,.71,brass,0,0,0,295)
      }
      const ux=x+s*(hook-sheave)
      box(ux,shaft-.218,v,.204,4.12,.261,m.bronze,iron,0,292)
      put(drum,m.bronze,ux,axle(s),v,.177,.733,.177,gold,0,PI/2,0,236)
      // A horizontal run from the crown of each pulley into the barrel.
      box((ux+x)/2,shaft-s*barrel,v,hook-sheave,.111,.111,m.bronze,brass,0,246)
    }
    for(const h of [shaft-2.14,shaft+1.72]){
      box(x,h,v,7.09,.344,.373,m.bronze,steel,0,420)
      box(x,h-.187,v,6.91,.061,.409,m.bronze,gold,0,237)
    }
    put(kit.giltRib,m.bronze,x,shaft+1.74,v+.14,3.471,4.42,.28,brass,0,0,0,465)
    put(kit.trefoil,m.bronze,x,shaft+1.74,v+.11,3.471,4.42,.22,gold,0,0,0,326)
    box(x,shaft+4,v,.234,4.53,.163,m.bronze,iron,0,365)
    put(kit.crownMark,m.bronze,x,shaft+2.1,v+.12,1.07,1.02,.24,gold,0,0,0,340)
    put(kit.windlass,m.bronze,x,shaft,v,barrel/.4,barrel/.4,1.252,iron,0,0,0,320)
    for(const s of sides){
      put(drum,m.bronze,x,shaft,v+s*.543,.426,.045,.426,red,0,PI/2,0,205)
      put(kit.star,m.bronze,x,shaft,v+s*.585,.375,.375,.414,gold,0,0,0,175)
      put(kit.star,m.bronze,x,shaft+4.973,v+s*.14,.713,.716,.714,red,0,0,0,231)
    }
    put(kit.slab,m.bronze,x,shaft+6.17,v,.497,.629,.479,red,0,0,0,245)
    put(kit.spire,m.bronze,x,shaft+6.44,v,.83,1.17,.83,gold,0,0,0,356)
  }
}

// Three finishes per deck, with a flat inlaid surface and a tapered cradle
// entirely underneath. Leave the fixed call station out of the moving plan.
function casting(){
  const pieces=[]
  return {
    add(g,x,y,z,w,h=w,d=w,roll=0,pitch=0){
      pieces.push(g.clone().scale(w,h,d).rotateZ(roll).rotateX(pitch).translate(x,y,z))
    },
    mesh:()=>join(pieces)
  }
}
function platform({kit,cube}){
  const deck=casting(),trim=casting(),enamel=casting()
  const flat=(group,g,u,v,y,w,d,h,a=0)=>group.add(g,u,y,v,w,d,h,a,-PI/2)
  deck.add(kit.slab,0,-.144,0,span,.32,3.34)
  trim.add(kit.slab,0,-.332,0,7.47,.1,3.27)
  enamel.add(kit.slab,0,-.521,0,7.21,.316,3.09)
  deck.add(kit.slab,0,-.736,0,6.53,.207,2.79)
  trim.add(kit.slab,0,-.871,0,5.42,.124,2.37)
  for(const s of sides){
    for(const side of sides){
      // The moving corner castings pass inside the stationary guide collars.
      const u=2.08*s,v=2.637*side
      deck.add(kit.slab,u,-.144,v,2.082,.32,2.058)
      enamel.add(kit.slab,u,-.42,v,1.986,.267,1.938)
      trim.add(kit.slab,u,-.59,v,1.86,.152,1.823)
      deck.add(kit.slab,s*hook,-.765,v,.571,.256,2.26)
      trim.add(kit.slab,s*hook,-.38,side*edge,.529,.718,.29)
      trim.add(kit.capstan,s*hook,-.053,side*edge,.596,.734,.427)
      // Paired diagonal straps end below deck level at the four ferrules.
      trim.add(cube,s*hook,-.82,side*2.43,.179,.161,2.35,0,-side*.16)
      flat(trim,kit.star,u,v,.027,.398,.554,.37,PI/4)
      flat(enamel,kit.dialRim,u,v,.029,.594,.594,.28)
      for(const q of sides)trim.add(cube,u+q*.89,.018,v,.061,.026,1.79)
      trim.add(cube,u,.021,side*3.477,1.78,.026,.057)
    }
    trim.add(cube,s*3.647,.02,0,.071,.03,3.448)
    trim.add(cube,0,.02,s*1.522,2.55,.026,.063)
    for(const side of sides){
      trim.add(cube,s*2.288,.019,side*1.28,2.35,.025,.069)
      enamel.add(cube,s*2.4,.019,side*1.096,2.43,.029,.167)
    }
    for(let i=0;i<3;i++)flat(trim,kit.star,s*(1.76+.696*i),0,.032,.287,.431,.34,PI/4)
  }
  // The western tower's broken sword and crown are set flush into the floor.
  enamel.add(new T.CylinderGeometry(1,1,1,48),0,.021,0,1.411,.012,1.411)
  flat(trim,kit.dialRim,0,0,.034,1.381,1.381,.162)
  flat(trim,kit.dialRim,0,0,.032,1.097,1.097,.178)
  for(let i=0;i<24;i++){
    const a=tau*i/24
    flat(trim,cube,1.24*sin(a),1.24*cos(a),.036,i%3?.04:.089,i%3?.115:.204,.018,a)
  }
  flat(trim,kit.crownMark,0,-.293,.048,.68,.557,.016)
  for(const g of [kit.brokenBlade,kit.bladeTip])flat(trim,g,0,.997,.049,.842,1.166,.018)
  trim.add(cube,0,.04,.766,.764,.019,.099)
  return [deck.mesh(),trim.mesh(),enamel.mesh()]
}

function gear({kit,cube,drum}){
  const wheel=casting(),spokes=casting()
  wheel.add(kit.ratchet,0,0,0,2.404,2.404,1.4)
  for(const f of sides){
    spokes.add(kit.dialRim,0,0,f*.088,.855,.855,.32)
    spokes.add(kit.dialRim,0,0,f*.094,.321,.321,.43)
    spokes.add(kit.star,0,0,f*.135,.284,.294,.338)
    for(let j=0;j<8;j++){
      const a=j*PI/4
      spokes.add(cube,.554*sin(a),.554*cos(a),f*.1,j%2?.063:.117,.459,.053,-a)
      spokes.add(drum,.693*sin(a),.693*cos(a),f*.136,.047,.042,.047,0,PI/2)
    }
  }
  return [wheel.mesh(),spokes.mesh()]
}

function controls({kit,m,put,drum}){
  const signal=casting()
  const plate=new T.CylinderGeometry(1,1,1,32)
  for(const high of [false,true]){
    const u=high?x-span:x,y=high?top:0,v=z-2.2
    put(kit.plinth,m.edge,u,y,v,.636,.18,.419,stone,0,0,0,142)
    put(kit.clusteredPier,m.bronze,u,y+.148,v-.067,.329,1.039,.197,iron,0,0,0,102)
    put(kit.abacus,m.bronze,u,y+.205,v,.454,.169,.317,gold,0,0,0,105)
    put(kit.ratchet,m.bronze,u,y+1.213,v,1.425,1.425,2.14,brass,0,0,0,133)
    put(plate,m.bronze,u,y+1.213,v+.151,.48,.138,.48,red,0,PI/2,0,112)
    put(kit.crownMark,m.bronze,u,y+1.712,v+.065,.336,.29,.118,gold,0,0,0,90)
    for(const s of sides){
      put(kit.grilleSpike,m.bronze,u+s*.528,y+.61,v,1.14,1.22,1.14,steel,0,0,0,86)
      put(drum,m.bronze,u+s*.528,y+1.19,v,.093,.139,.093,gold)
    }
  }
  signal.add(kit.dialRim,0,0,.231,.425,.425,.226)
  const arrow=new T.Shape().moveTo(0,.223).lineTo(.25,-.021).lineTo(.187,-.087)
    .lineTo(.051,.048).lineTo(.051,-.234).lineTo(-.051,-.234)
    .lineTo(-.051,.048).lineTo(-.187,-.087).lineTo(-.25,-.021).closePath()
  signal.add(new T.ExtrudeGeometry(arrow,{bevelEnabled:false,depth:.036}),0,0,.227,1)
  return signal.mesh()
}

export function winch(parts){
  const {layout,scene,m}=parts
  function batch(geo,mat,c,n,name,origin,r){
    const row=new T.InstancedMesh(geo,mat,n)
    row.name='Starfall '+name
    row.layers.enable(2)
    row.instanceMatrix.setUsage(T.DynamicDrawUsage)
    row.boundingSphere=new T.Sphere(origin,r)
    const tint=new T.Color(c)
    for(let i=0;i<n;i++)row.setColorAt(i,tint)
    scene.add(row)
    return row
  }
  headframes(parts)
  const colors=[steel,gold,red]
  const deck=platform(parts).map((g,i)=>batch(g,i?m.bronze:m.edge,colors[i],1,'platform',V(x,0,z),5.6))
  const wheels=gear(parts).map((g,i)=>batch(g,m.bronze,i?gold:iron,6,'flywheels',V(x,shaft,z),6))
  const wires=batch(new T.CylinderGeometry(1,1,1,8),m.bronze,brass,4,'ropes',V(x,shaft/2,z),49)
  const lamps=batch(controls(parts),m.glow,dormant,2,'call stations',V(x-span/2,top/2+1.213,z-2.2),46)
  const pose=new T.Object3D()
  for(let i=0;i<2;i++){
    pose.position.set(x-i*span,top*i+1.213,z-2.2)
    pose.rotation.z=i*PI
    pose.updateMatrix()
    lamps.setMatrixAt(i,pose.matrix)
  }
  let lastY,lastOpen
  function rotor(i,u,h,v,r,turn){
    pose.position.set(u,h,v)
    pose.rotation.z=turn
    pose.scale.set(r,r,1)
    pose.updateMatrix()
    wheels[0].setMatrixAt(i,pose.matrix)
    wheels[1].setMatrixAt(i,pose.matrix)
  }
  function update(){
    const y=clamp(layout.winch.y,0,top),open=layout.winch.open
    if(lastOpen!==open){
      for(let i=0;i<2;i++)lamps.setColorAt(i,open?live:dormant)
      lamps.instanceColor.needsUpdate=true
      lastOpen=open
    }
    if(lastY===y)return
    lastY=y
    pose.matrix.makeTranslation(x,y,z)
    for(let j=0;j<deck.length;j++){
      deck[j].setMatrixAt(0,pose.matrix)
      deck[j].instanceMatrix.needsUpdate=true
      deck[j].boundingSphere.center.y=y
    }
    for(let i=0;i<2;i++){
      const v=z+sides[i]*edge
      rotor(i,x,shaft,v,1.764,-y/barrel)
      for(let j=0;j<2;j++){
        const s=sides[j],k=2*i+j,h=axle(s)
        rotor(k+2,x+s*(hook-sheave),h,v,sheave,s*y/sheave)
        pose.matrix.makeScale(.061,h-y,.061).setPosition(x+s*hook,(h+y)/2,v)
        wires.setMatrixAt(k,pose.matrix)
      }
    }
    wires.instanceMatrix.needsUpdate=true
    wheels[0].instanceMatrix.needsUpdate=wheels[1].instanceMatrix.needsUpdate=true
  }
  update()
  return update
}
