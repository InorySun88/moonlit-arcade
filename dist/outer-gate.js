import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,fade,clamp,tube,join,grid} from './geometry.js'
import {wallOffset} from './outer-wall-plan.js'

const sides=[-1,1],iron=0x34333f,slate=0x545566,flint=0x98949a,ash=0xb5b5bd,bone=0xeee2d5
const brass=0xbe813f,gold=0xffce81,tarnish=0x684537,silver=0xd6cbb9,plum=0x40182c,red=0x912238
const flame=new T.Color(4.97,2.21,.55),amber=new T.Color(1.64,.658,.179)
const frost=new T.Color(.32,.82,1.14),ruby=new T.Color(2.3,.046,.083)
const threshold=-421.8

// Keep the cut-through metalwork on the same local plane on both leaves.
// Sculta reliefs face +Z, with their return surfaces between -1 and 0.
function relief(p,s,g,mat,x,y,z,w,h,d,c,range){
  p(g,mat,x,y,s<0?z-d:z,w,h,d,c,s<0?PI:0,0,0,range)
}
export function front(put,x,y,z,yaw=0){
  const a=cos(yaw),b=sin(yaw)
  return (g,mat,u,v,k,w,h,d,c,r=0,rx=0,rz=0,far=96)=>
    put(g,mat,x+u*a+k*b,y+v,z+k*a-u*b,w,h,d,c,yaw+r,rx,rz,far)
}

// Both sides see the same load-bearing shell in their own world frame.
function gateNeedle({kit,m,cap,drum},p,x,y,z,r,h,c=slate,range=290){
  p(kit.pinnacle,m.edge,x,y,z,r,h,r,c,PI/8,0,0,range)
  p(cap,m.bronze,x,y+h,z,.131*r,.24*h,.131*r,gold,0,0,0,range)
  p(drum,m.bronze,x,y+h*.093,z,r,.037*h,r,brass,0,0,0,Math.min(range,114))
}
function gateCrown(parts,p){
  const {kit,m,cube}=parts
  const stone=(x,y,z,w,h,d,color,range,mat=m.stone)=>p(cube,mat,x,y,z,w,h,d,color,0,0,0,range)
  p(kit.spandrel,m.stone,0,0,.99,11.36,31.48,8.59,slate,0,0,0,612)
  stone(0,45.341,-3.29,28.58,23.416,8.62,slate,612)
  for(const y of [44.033,54.37,56.274])stone(0,y,-2.931,32.11,.736,9.636,ash,465,m.edge)
  for(const s of sides){
    stone(s*17.39,7.517,-3.064,parts.inner?7.729:8.08,82.24,parts.inner?10.22:10.6,flint,576)
    for(const y of [.39,3.37,17.344,23.276,34.46,47.9]){
      // The north face backs onto East Barracks. The bottom string course
      // must stop at the skirting, clear of the walkable floor on that side.
      const foot=parts.inner&&y===.39
      stone(s*17.551,y,-2.982,8.9,.616,foot?10.32:11.508,ash,412,m.edge)
      stone(s*17.551,y+.41,-2.982,9.268,.211,foot?10.48:11.855,bone,339,m.edge)
    }
    gateNeedle(parts,p,s*17.551,48.38,-2.256,3.996,16.512)
  }
}
const gateFlankSite=s=>[s*29.28,s<0?8.21:4.11,s<0?88.8:63.932]
function gateFlank(parts,p,s,h){
  const {kit,m}=parts
  p(kit.plinth,m.stone,0,-28,0,8.79,h+28,8.79,slate,0,0,0,696)
  p(kit.plinth,m.stone,0,h,0,6.482,12.729,6.482,iron,0,0,0,584)
  gateNeedle(parts,p,0,h+12.19,0,7.779,s<0?31.08:26.41,iron,681)
  for(const y of [0,6.73,h*.491,h*.777,h,h+12.317]){
    // The first ledge of the west tower faces the raised drum rest.
    const a=y>h?6.94:parts.inner&&s<0&&y===6.73?8.442:9.352
    p(kit.plinth,m.edge,0,y-.791,0,a,.921,a,ash,0,0,0,512)
    p(kit.plinth,m.edge,0,y-.927,0,a+.34,.312,a+.34,bone,0,0,0,471)
  }
}

// Bake each finish of a moving leaf once. Only the leaf transform changes
// during travel. Instance matrices are in world space in the castle shaders.
function carriage(scene,x,y,z,yaw){
  const finishes=new Map(),root=new T.Group(),matrix=new T.Matrix4()
  const emit=(g,mat,u,v,k,w,h,d,c,r=0,rx=0,rz=0)=>{
    const id=mat.id+'/'+(c.isColor?c.r+'/'+c.g+'/'+c.b:c)
    if(!finishes.has(id))finishes.set(id,{mat,c,bits:[]})
    finishes.get(id).bits.push(g.clone().scale(w,h,d).rotateZ(rz).rotateX(rx).rotateY(r).translate(u,v,k))
  }
  function bake(){
    for(const {mat,c,bits} of finishes.values()){
      const obj=new T.InstancedMesh(join(bits),mat,1)
      obj.setColorAt(0,new T.Color(c))
      if(!mat.defines.FLOOR)obj.layers.enable(2)
      if(!mat.defines.LUMEN)obj.layers.enable(1)
      root.add(obj)
    }
    finishes.clear()
    scene.add(root)
    return (u,v)=>{
      matrix.makeRotationY(yaw).setPosition(x+u*cos(yaw),y+v,z-u*sin(yaw))
      for(const obj of root.children){
        obj.setMatrixAt(0,matrix)
        obj.instanceMatrix.needsUpdate=true
        obj.computeBoundingSphere()
      }
    }
  }
  return {emit,bake,root}
}

function display(group,show){
  if(group.visible===show)return
  group.visible=show
  for(const mesh of group.children)mesh.visible=show
}
function slide(cart,control,side,range,travel){
  const place=cart.bake(),point=control.trigger
  cart.root.name='Outer Wall · '+control.en
  let t
  return (dt,pos,arena)=>{
    const visible=!arena&&(!pos||(pos.x-point.x)**2+(pos.y-point.h)**2+(pos.z-point.z)**2<range**2)
    display(cart.root,visible)
    const target=+control.open
    const q=t==null||!dt||!visible?target:clamp(t+(target?1:-1)*dt/(side?1.83:1.03))
    if(q===t)return
    t=q
    const k=fade(t,0,1),x=side*5.12*k,y=side?0:3.84*k
    place(x,y)
    travel?.(x,y)
  }
}

export function outerGate({scene,layout,kit,m,put,box,cube,plane,drum,disc,arch,cap,lanterns,stage}){
  const {gate}=layout.curtain
  const brasswork=m.bronze,limestone=m.edge
  const animate=[]
  const plaza=front(put,0,0,threshold)
  const sill=(x,y,z,w,h,d,color=flint,range=320,mat=m.stone)=>
    plaza(cube,mat,x,y,z,w,h,d,color,0,0,0,range)
  const gateParts={kit,m,cube,cap,drum}
  const needle=(...v)=>gateNeedle(gateParts,...v)
  function fluted(p,x,y,z,r,h,c=ash,far=161){
    p(kit.clusteredPier,limestone,x,y,z,r,h,r,c,0,0,0,far)
    for(const f of sides){
      const height=Math.min(h*.167,r*1.4)
      const base=y+(f===1?h-height:height)
      p(kit.abacus,limestone,x,base,z,1.28*r,height,1.28*r,bone,PI/8,f===1?0:PI,0,far)
      p(drum,brasswork,x,base-f*.115*height,z,r*1.045,.085*height,r*1.045,brass,0,0,0,126)
    }
  }
  function window(p,x,y,z,w,h,warm=false,far=192){
    p(kit.ogive,m.plain,x,y,z+.026,w,h,.151,iron,0,0,0,far)
    p(kit.ogive,warm?m.ruby:m.glass,x,y,z+.082,w*.96,h*.973,.122,warm?amber:silver,0,0,0,far)
    p(kit.tracery,limestone,x,y,z+.176,w,h,.138,flint,0,0,0,163)
    p(kit.archivolt,limestone,x,y,z+.261,w,h,.276,ash,0,0,0,far)
    p(kit.giltRib,brasswork,x,y,z+.288,w*1.096,h*1.04,.101,brass,0,0,0,104)
    for(const s of [-1,0,1])p(kit.slit,m.glow,x+s*.564*w,y+h*.083,z+.104,w*.121,h*(s?.408:.53),.098,warm?amber:frost,0,0,0,far)
    p(cube,limestone,x,y-.056,z+.125,w*2.46,.271,.581,bone,0,0,0,far)
  }
  function scroll(p,s,x,y,z,r,h=r,d=.36){
    relief(p,s,kit.volute,limestone,x,y,z,r,h,d,bone,165)
    relief(p,s,kit.scrollFillet,brasswork,x,y,z+.084,r,h,.1,brass,118)
    p(disc,brasswork,x+s*.612*r,y+.26*h,z+.118,.057*r,.057*r,1,gold)
  }
  function lancets(p,x,y,z,w,h,range=210){
    for(const [g,mat,u,v,k,d,c] of [[kit.archivolt,limestone,1.148,1.081,0,.74,flint],
      [kit.archivolt,limestone,1.073,1.04,.219,.791,bone],[kit.archivolt,limestone,1,1,.371,.57,ash],
      [kit.giltRib,brasswork,1.102,1.058,.29,.322,gold],[kit.giltRib,brasswork,1.013,1.009,.461,.155,brass]]){
      p(g,mat,x,y,z+k,w*u,h*v,d,c,0,0,0,range)
    }
  }

  // Convex membrane, hem, six gold ribs and a clavicle at the wrist.
  function wings(p,s,x,y,z,r,range=172){
    const web=s===1?kit.batWing:kit.leftBatWing,hem=s===1?kit.batHem:kit.leftBatHem
    p(web,brasswork,x,y,z,r,1.11*r,.84*r,0x8c8c9c,0,0,0,range)
    p(hem,brasswork,x,y,z,r,1.11*r,.84*r,gold,0,0,0,range)
    p(ribs.get(s),brasswork,x,y,z,r,1.11*r,.84*r,gold,0,0,0,range)
    p(kit.garnet,brasswork,x,y-.194*r,z+.127*r,.087*r,.335*r,.072*r,brass,0,0,0,range)
    p(kit.garnet,m.glow,x,y-.099*r,z+.166*r,.037*r,.168*r,.037*r,amber,0,0,0,range)
  }
  const ribs=new Map()
  for(const s of sides){
    const parts=[]
    for(const [a,b] of [[.306,.334],[.873,.217],[1,-.245],[.769,-.565],[.466,-.758],[.147,-.813]]){
      const radius=Math.hypot(a,b)
      const points=[0,.18,.41,.62,.84,1].map(t=>{
        const theta=Math.atan2(b,a)+.075*(1-t)
        return [s*t*radius*cos(theta),t*radius*sin(theta),.021+.111*(1-t)+.043*sin(PI*t)]
      })
      parts.push(tube(points,.0094,5,10))
    }
    ribs.set(s,join(parts))
  }
  function crescent(p,x,y,z,r){
    for(const s of sides){
      relief(p,s,kit.halfMoon,brasswork,x,y,z,r,r,r*.071,gold,161)
      for(const [a,b,k] of [[.651,.392,.046],[.332,.232,.062],[.851,.584,.027]])p(disc,m.glow,x+s*a*r,y+b*r,z-.016*r,k*r,k*r,1,amber)
    }
  }
  function leaf(s){
    const cart=carriage(scene,0,0,threshold,0),trim=carriage(scene,0,0,threshold,0),p=trim.emit
    const w=11.48,h=31.8
    relief(cart.emit,s,kit.moonLeaf,brasswork,0,0,0,w,h,.722,0x413648)
    // The lower blind arcade is at hand height. Its slender recessed stiles
    // let the axial handles remain visible when the upper badge leaves frame.
    for(let j=0;j<5;j++){
      const x=s*(1.37+j*2.16),rise=[5.72,4.87,5.23,6.65,7.83][j]
      p(kit.ogive,brasswork,x,.35,.067,.934,rise,.119,iron)
      p(kit.archivolt,brasswork,x,.35,.151,.953,rise,.17,brass)
      p(kit.giltRib,brasswork,x,.38,.171,.824,rise-.341,.05,gold)
      p(kit.star,brasswork,x,1.67,.172,.376,.889,.822,tarnish)
      p(kit.dialRim,brasswork,x,rise*.721,.162,.424,.424,.491,brass)
      p(kit.star,brasswork,x,rise*.721,.192,.433,.937,.44,gold)
      const top=15.26+19.1*Math.sqrt(1-((Math.abs(x)+w)/(2*w))**2)
      p(cube,brasswork,x,(top+rise)/2,.079,.054,top-rise,.073,tarnish)
      p(kit.ogive,brasswork,x,rise+.529,.054,.984,top-rise-1.327,.083,0x302b43)
      p(kit.giltRib,brasswork,x,rise+.529,.117,.984,top-rise-1.327,.098,tarnish)
      p(kit.garnet,brasswork,x,top-1.81,.139,.189,1.75,.166,brass)
      p(kit.garnet,m.glow,x,top-1.59,.235,.096,1.36,.098,ruby)
    }
    for(const [y,c] of [[.21,gold],[2.21,brass],[11.67,tarnish],[15.35,tarnish]]){
      p(cube,brasswork,s*w*.5,y,.23,w,.106,.075,c)
      for(let i=1;i<15;i++)p(drum,brasswork,s*(i-.5)*.8,y,.28,.059,.057,.059,gold,0,PI/2)
    }
    for(const [x,k] of [[.092,.149],[.302,.045],[10.88,.196],[11.25,.135]]){
      const top=x<1?30.91:16
      p(cube,brasswork,s*x,top*.5,.189,k,top,.183,x<1?gold:brass)
      for(let i=0;i<5;i++)p(kit.star,brasswork,s*x,(.08+i*.20)*top,.312,k*1.04,k*2.65,.56,brass)
    }
    const grip=s*.419
    p(kit.garnet,m.glow,grip,1.638,.448,.083,.241,.069,ruby)
    p(kit.escutcheon,brasswork,grip,1.127,.232,.313,.957,.13,brass)
    p(kit.garnet,brasswork,grip,1.555,.32,.146,.414,.179,gold)
    p(kit.eyelet,brasswork,grip,1.419,.399,1.271,1.432,1.72,gold)
    for(const h of [.47,4.08,8.62,12.72]){
      p(cube,brasswork,s*10.379,h,.22,2.059,.342,.192,brass)
      relief(p,-s,kit.thorn,brasswork,s*9.986,h-.132,.36,1.152,1.53,.155,gold)
      p(kit.ferrule,brasswork,s*11.29,h,.421,.242,.665,.242,brass)
    }
    wings(cart.emit,s,s*.877,14.42,.29,8.97)
    relief(cart.emit,s,kit.halfMoon,brasswork,0,19.09,.711,4.79,5.34,.56,gold)
    for(let i=0;i<5;i++){
      const x=s*(.571+2.272*i),y=12.51+5.93*Math.sqrt(1-(x/11.53)**2)
      relief(p,s,kit.thorn,brasswork,x,y-.223,.674,1.329,i<3?1.341:2.114,.23,brass)
      relief(p,s,kit.scrollFillet,brasswork,x,y-.18,.793,2.81,i<3?1.71:2.213,.12,gold)
    }
    animate.push(slide(cart,gate,s,523))
    animate.push(slide(trim,gate,s,178))
  }
  for(const s of sides)leaf(s)
  const gripStop=layout.block(0,threshold+.065,.731,.484,2.117)
  gripStop.layer=0
  gripStop.gate=gate

  // A garnet suspended between the leaves rises clear of the closing seam.
  const pendant=carriage(scene,0,0,threshold,0)
  pendant.emit(cube,brasswork,0,21.15,1.024,.221,12.49,.42,brass)
  for(const [y,r] of [[25.27,.703],[22.43,.446],[19.42,1.43],[17.93,.514]]){
    pendant.emit(kit.star,brasswork,0,y,1.43,r,r*1.72,1.57,gold)
    pendant.emit(kit.garnet,m.glow,0,y-r*.43,1.61,.129*r,.897*r,.136*r,ruby)
  }
  pendant.emit(kit.garnet,brasswork,0,12.679,1.488,1.059,5.413,1.016,gold)
  pendant.emit(kit.garnet,m.glow,0,12.973,1.794,.893,4.824,1.108,new T.Color(1.144,.013,.027))
  pendant.emit(kit.garnet,brasswork,0,13.396,2.312,.611,4.124,.66,red)
  animate.push(slide(pendant,gate,0,468))

  // The gatehouse reaches the underside of the wall walk. The opening is
  // continuous through the full 7.6 m depth of the boundary with the Avenue.
  gateCrown(gateParts,plaza)
  sill(0,-13.66,-.939,37.41,27.281,12.43,slate,455)
  for(const z of [1.017,-2.663,-6.75])lancets(plaza,0,0,z,11.29,31.483,444)
  plaza(arch,limestone,0,15.167,1.876,3.662,4.194,1.93,bone,0,0,0,408)
  // Two silver climbing borders spring from stepped stone jambs.
  for(const s of sides){
    for(const [x,r,h,k] of [[12.155,.657,18.201,1.59],[13.18,.947,20.204,1.264],[14.29,1.287,23.02,.77]]){
      fluted(plaza,s*x,0,k,r,h,x>13?ash:bone,349)
      needle(plaza,s*x,h,k,r*.876,7.412,flint)
    }
    window(plaza,s*17.591,4.049,2.196,1.95,12.114,false,206)
    window(plaza,s*17.591,35.193,2.243,1.629,10.751,true,352)
    for(const k of sides)fluted(plaza,s*17.535+k*2.848,34.81,2.083,.524,12.92,bone)
    scroll(plaza,s,14.17*s,13.76,3.86,7.42,10.16,1.95)
    scroll(plaza,-s,19.157*s,20.74,3.46,5.83,7.16,1.54)
    relief(plaza,s,kit.thorn,limestone,14.618*s,24.816,3.333,5.76,7.25,1.54,bone,233)
    for(let i=0;i<6;i++){
      const a=(i+.12)*PI/19.8
      const x=13.381*(2*cos(a)-1),y=16.86+21.782*sin(a)
      relief(plaza,s,kit.thorn,limestone,s*x,y,2.23,1.727,2.579,.948,bone,236)
      if(i%2===0)needle(plaza,s*x,y,1.779,.449,4.91,flint)
    }
  }
  for(let i=-4;i<=4;i++){
    const h=9.97-Math.abs(i)*.59,x=i*2.963
    window(plaza,x,42.564-h*.84,1.034,1.061,h,i%3===0,223)
    if(i!==4)fluted(plaza,x+1.48,34.32,1.327,.289,9.581,ash)
  }
  for(const s of sides){
    scroll(plaza,s,0,34.24,2.99,7.114,8.225,1.62)
    relief(plaza,s,kit.thorn,limestone,.361*s,37.32,3.445,3.01,3.68,.75,ash)
    for(let i=0;i<4;i++){
      const x=s*(2.18+4.07*i)
      plaza(kit.counterfort,m.stone,x,44.414,1.021,.396,9.65,1.154,ash,0,0,0,321)
      window(plaza,x-s*1.918,45.679,1.074,1.121,6.132,i%3===1,302)
    }
  }
  needle(plaza,0,41.261,2.21,.952,9.164,ash,417)
  plaza(kit.star,brasswork,0,35.901,3.891,1.914,4.673,3.02,gold,0,0,0,363)
  plaza(kit.garnet,m.glow,0,34.747,4.081,.508,2.356,.54,ruby,0,0,0,241)

  // Counterforts recede in depth. Lower niches, belfry and roof are visible
  // from below and from the returning path on the north side of the wall.
  function flank(s){
    const [u,z,h]=gateFlankSite(s)
    gateFlank(gateParts,front(put,u,0,threshold+z),s,h)
    for(const yaw of [0,PI,-s*PI/2,s*PI/2]){
      const wall=front(put,u,0,threshold+z,yaw)
      for(const v of sides){
        fluted(wall,v*5.765,0,8.704,.853,h,ash,544)
        needle(wall,v*5.765,h,8.704,1.052,10.719,slate,441)
        window(wall,v*2.278,h*.524,8.791,1.582,h*.221,v===s,494)
        window(wall,v*2.278,h*.787,8.791,1.434,h*.172,v!==s,516)
      }
      window(wall,0,h+.893,6.483,2.621,9.82,false,348)
      const side=yaw!==PI
      if(side){
        wall(kit.pennon,m.plain,0,7.178,9.154,2.656,h*.469-7.178,1.414,plum,0,0,0,365)
        wall(cube,brasswork,0,h*.469,9.18,6.831,.312,.542,brass,0,0,0,313)
        crescent(wall,0,h*.326,9.199,1.649)
        wall(kit.garnet,m.glow,0,h*.326-3.21,9.389,.362,2.79,.281,ruby,0,0,0,123)
      }
    }
    for(const n of [0,1]){
      const x=s*(23.172+8.296*n)
      plaza(kit.counterfort,m.stone,x,0,13.9,2.495,32.291,5.688,flint,0,0,0,398)
      fluted(plaza,x,1.127,18.05,.546,15.99,ash,264)
      needle(plaza,x,32.292,15.1,1.463,11.646,iron,378)
    }
  }
  for(const s of sides)flank(s)


  return (dt,pos)=>{for(const tick of animate)tick(dt,pos,stage?.value)}
}

// North side of the shared threshold, seen from the Avenue. The Avenue
// supplies its street-side posts, pointed archivolts and floor medallion.
export function innerGate({scene,layout,kit,m,put,cube,plane,disc,drum,cap,stage}){
  const entry=layout.outerGate
  if(!entry)return ()=>{}
  const z=threshold+wallOffset,house=carriage(scene,0,0,z,PI),back=house.emit
  // Keep solid outer masonry visible even when the close-range latch is culled.
  const gateParts={kit,m,cube,cap,drum,inner:true}
  gateCrown(gateParts,front(put,0,0,z))
  for(const s of sides){
    const [x,d,h]=gateFlankSite(s)
    gateFlank(gateParts,front(put,x,0,z+d),s,h)
  }
  const metal=m.bronze,jade=0x305657,steel=0x232e3d
  const lift=carriage(scene,0,0,z,PI),arms=[]
  for(const s of sides){
    // A deep slot at either side of the aperture holds an entire half-leaf.
    const leaf=carriage(scene,0,0,z,PI),p=leaf.emit
    relief(p,s,kit.moonLeaf,metal,0,0,-.338,2.517,7.433,.359,steel)
    for(let j=0;j<3;j++){
      const x=s*(.484+.733*j),h=5.94-j*.779
      p(kit.ogive,metal,x,.211,-.262,.313,h,.117,jade)
      p(kit.giltRib,metal,x,.211,-.203,.317,h,.08,brass)
      p(kit.star,metal,x,3.314,-.147,.167,.531,.521,gold)
      p(kit.escutcheon,metal,x,.389,-.198,.151,.598,.108,brass)
      p(kit.star,metal,x,.734,-.165,.141,.177,.619,gold)
    }
    for(const x of [.068,2.263]){
      const top=x<1?7.221:4.435
      p(cube,metal,s*x,top*.5,-.197,.105,top,.108,brass)
      for(let i=1;i<=5;i++)p(drum,metal,s*x,top*i/6,-.131,.044,.053,.044,gold,0,PI/2)
    }
    for(const y of [.156,1.81,2.692,4.24]){
      p(cube,metal,s*1.192,y,-.147,2.38,.158,.129,brass)
      for(let j=0;j<8;j++)p(drum,metal,s*(.13+j*.294),y,-.063,.052,.047,.052,gold,0,PI/2)
    }
    relief(p,-s,kit.thorn,metal,s*2.203,2.752,-.067,.78,1.187,.133,brass)
    relief(p,s,kit.thorn,metal,s*.182,2.769,-.079,.732,.83,.135,gold)
    // The inverted moon is split along the same joint as the door.
    p(kit.halfMoon,metal,0,5.828,s<0?-.061:-.154,1.481,1.462,.093,gold,s<0?0:PI,0,PI)
    for(const [x,y,k] of [[.651,.392,.061],[.332,.232,.081],[.851,.584,.037]]){
      p(disc,m.glow,s*1.481*x,5.828-y*1.462,-.183,k*1.48,k*1.48,1,amber)
    }
    // A bronze guide stays on the plate while a short black bolt retracts.
    const bolt=carriage(scene,0,0,z,PI)
    for(const x of [.394,1.101,1.887]){
      p(cube,metal,s*x,1.463,-.036,.21,.692,.247,brass)
      p(cube,metal,s*x,1.471,.195,.171,.435,.109,gold)
      for(const y of [1.225,1.75])p(drum,metal,s*x,y,.119,.067,.114,.067,gold,0,PI/2)
    }
    bolt.emit(cube,metal,s*.541,1.457,.052,1.082,.301,.143,steel)
    for(const y of [1.351,1.562])bolt.emit(cube,metal,s*.542,y,.117,1.082,.041,.064,brass)
    for(const x of [.148,.891])bolt.emit(cube,metal,s*x,1.457,.147,.147,.302,.059,gold)
    for(const x of [.439,.641])bolt.emit(kit.star,metal,s*x,1.458,.17,.077,.093,.546,gold)
    arms.push({s,plate:leaf.bake(),bolt:bolt.bake(),groups:[leaf.root,bolt.root]})
    back(cube,m.stone,s*3.661,4.226,.007,2.712,8.454,.491,slate)
    back(cube,m.stone,s*3.661,4.215,-1.039,2.712,8.437,.593,flint)
    back(cube,m.stone,s*5.102,4.196,-.512,.285,8.443,1.672,ash)
    back(kit.clusteredPier,m.edge,s*4.489,0,.224,.396,8.437,.421,ash)
    back(kit.abacus,m.edge,s*4.489,7.737,.244,.523,.725,.543,bone)
    back(kit.abacus,m.edge,s*4.489,.711,.244,.523,.725,.543,bone,0,PI)
    back(kit.ogive,m.glass,s*3.759,1.64,.296,.391,4.232,.108,jade)
    back(kit.archivolt,m.edge,s*3.759,1.64,.431,.397,4.232,.174,bone)
    back(kit.slit,m.glow,s*3.759,1.671,.328,.121,3.771,.061,amber)
    // The west cheek faces the footbridge of the lift.
    back(cube,m.stone,s*4.212,-8.022,-.492,2.065,16.061,1.679,flint)
    back(kit.ogive,metal,s*5.259,.681,-.505,.564,4.982,.097,jade,s*PI/2)
    back(kit.archivolt,m.edge,s*5.319,.681,-.505,.568,4.995,.137,bone,s*PI/2)
    back(kit.star,metal,s*5.352,2.283,-.505,.382,1.294,.927,gold,s*PI/2)
    back(kit.garnet,m.glow,s*5.391,1.819,-.505,.121,.923,.148,amber,s*PI/2)
    back(kit.ogive,metal,s*4.063,.512,-1.389,.779,4.842,.175,jade,PI)
    back(kit.archivolt,m.edge,s*4.063,.512,-1.573,.785,4.842,.211,bone,PI)
    back(kit.pennon,m.plain,s*4.063,.877,-1.492,.496,3.166,.367,plum,PI)
    back(kit.star,metal,s*4.063,2.761,-1.519,.391,1.117,.721,gold,PI)
    back(kit.garnet,m.glow,s*4.063,2.46,-1.579,.126,.612,.087,amber,PI)
    for(const h of [.44,5.962,6.351]){
      back(cube,m.edge,s*5.091,h,-.516,.674,.176,1.921,ash)
    }
  }
  back(kit.spandrel,m.stone,0,0,.134,2.285,7.265,.279,slate)
  back(kit.spandrel,m.stone,0,0,-.778,2.285,7.265,.654,flint)
  back(cube,m.edge,0,7.943,-.472,10.717,.659,1.972,ash)
  back(cube,metal,0,7.673,-.437,10.886,.119,2.154,brass)
  back(kit.garnet,m.glow,0,6.983,.711,.154,.742,.173,ruby)
  // Lift the vertical key first. Then withdraw both bolts together.
  const pin=lift.emit
  pin(cube,metal,0,1.815,.191,.142,1.071,.14,steel)
  for(const y of [1.317,1.626,2.119])pin(cube,metal,0,y,.239,.21,.09,.16,gold)
  pin(kit.eyelet,metal,0,1.459,.353,.786,.786,1.381,gold)
  pin(kit.escutcheon,metal,0,1.663,.278,.326,.483,.098,brass)
  pin(kit.garnet,metal,0,1.712,.314,.144,.371,.083,gold)
  pin(kit.garnet,m.glow,0,1.751,.364,.096,.271,.061,ruby)
  const raise=lift.bake(),groups=[lift.root,...arms.flatMap(a=>a.groups)]
  for(const group of groups)group.name='Outer Wall · inner latch'

  // The gate rises above the first lift bridge. The high haunches step
  // outward only above 8.4 m, leaving its far side and all five stops clear.
  back(cube,m.stone,0,9.853,-2.339,10.32,3.289,5.032,slate)
  back(cube,m.stone,0,13.34,-2.757,14.517,3.715,5.137,flint)
  for(const s of sides){
    relief(back,s,kit.volute,m.edge,0,8.261,.699,4.271,5.289,.862,bone)
    relief(back,s,kit.scrollFillet,metal,0,8.261,.723,4.271,5.289,.179,brass)
    relief(back,s,kit.flyer,m.edge,s*4.923,8.411,.162,6.979,6.731,2.937,flint)
    relief(back,s,kit.flyerCap,metal,s*4.923,8.411,.254,6.979,6.731,3.221,brass)
    back(kit.counterfort,m.edge,s*4.488,8.438,-.515,.714,7.628,1.693,ash)
    back(kit.pinnacle,m.edge,s*4.488,15.821,.312,1.047,5.679,1.027,slate,PI/8)
    back(cap,metal,s*4.488,21.771,.312,.132,1.225,.132,gold)
    back(kit.plinth,m.stone,s*9.611,-17.519,-9.606,2.376,36.51,2.41,slate)
    for(const h of [0,6.301,14.79,19.028]){
      back(kit.plinth,m.edge,s*9.611,h,-9.606,2.539,.677,2.596,flint)
    }
    back(kit.pinnacle,m.edge,s*9.611,19.617,-9.606,2.787,8.742,2.746,steel)
    back(kit.pennon,m.plain,s*9.611,1.163,-7.062,1.207,13.641,1.276,plum)
    back(kit.star,metal,s*9.611,7.591,-6.941,1.071,3.389,2.343,gold)
    back(kit.garnet,m.glow,s*9.611,6.737,-6.716,.351,1.866,.287,ruby)
    back(kit.clusteredPier,m.edge,s*7.642,0,-7.108,.489,15.173,.531,flint)
    back(kit.abacus,m.edge,s*7.642,1.296,-7.097,.742,.422,.712,ash)
    back(kit.basin,metal,s*7.642,1.454,-6.591,.481,.464,.497,brass)
    back(kit.garnet,m.glow,s*7.642,1.829,-6.591,.182,.834,.188,flame)
    back(kit.garnet,metal,s*7.642,2.751,-6.591,.093,.411,.096,gold)
    back(cube,metal,s*7.642,4.429,-6.591,.058,2.739,.054,brass)
  }
  back(cube,m.stone,0,17.107,-3.837,23.984,4.278,7.791,slate)
  for(const y of [15.031,19.364]){
    back(cube,m.edge,0,y,-3.737,24.237,.531,8.473,bone)
    back(cube,metal,0,y+.276,-3.737,24.556,.107,8.751,brass)
  }
  for(let j=-6;j<=6;j++){
    const x=j*1.778
    back(kit.ogive,m.glass,x,15.521,.163,.553,3.211,.088,jade)
    for(const s of sides)back(kit.slit,m.glow,x+s*.242,15.72,.18,.094,1.969,.103,j%3===0?amber:frost)
    back(kit.archivolt,m.edge,x,15.521,.369,.567,3.211,.269,ash)
    if(j%2===0)back(kit.pinnacle,m.edge,x,19.574,-.441,.673,j%4?3.912:2.289,.688,slate,PI/8)
  }
  back(kit.escutcheon,metal,0,8.379,.876,1.628,4.34,.325,brass)
  back(kit.escutcheon,metal,0,8.614,.938,1.409,3.911,.347,jade)
  back(kit.star,metal,0,10.862,1.136,1.457,2.537,1.369,gold)
  back(kit.garnet,m.glow,0,9.887,1.332,.463,1.969,.31,ruby)

  // The cut through the former wall at Z = 35 frames the outer road.
  back(kit.spandrel,m.stone,0,0,-18.987,3.764,7.582,9.344,flint)
  back(kit.archivolt,m.edge,0,0,-18.675,3.785,7.583,.628,bone)
  back(kit.giltRib,metal,0,0,-18.655,3.971,7.795,.097,gold)
  house.root.name='Outer Wall · portal'
  house.bake()(0,0)
  // Continue the actual centre line beyond the two portals. Work in outer
  // wall coordinates so the pavement, lamps and two crossings line up with
  // the landmarks on the return transition, including the off-centre span.
  const road=carriage(scene,0,0,wallOffset,0),q=road.emit
  for(const [a,b,w] of [[threshold,-399,7.6],[-399,-383.8,22.8],[-383.8,-353.4,38],[-353.4,-247,7.6]]){
    const v=(a+b)*.5
    q(plane,m.floor,0,0,v,w,b-a,1,ash,0,-PI/2)
    q(cube,m.stone,0,-1.121,v,w,2.232,b-a,slate)
    for(const s of sides)q(cube,m.edge,s*(w*.5-.152),.411,v,.323,.827,b-a,flint)
  }
  for(const s of sides){
    for(const [a,b,w] of [[threshold,-375.5,2.173],[-361.7,-353.4,2.173],[-353.4,-247,1.982]]){
      q(plane,m.edge,w*s,.012,(a+b)*.5,.366,b-a,1,iron,0,-PI/2)
      for(const k of sides)q(plane,metal,w*s+k*.175,.022,(a+b)*.5,.034,b-a,1,brass,0,-PI/2)
    }
    for(const v of [-414.2,-406.6,-399,-383.8,-353.4,-323,-300.2,-277.4,-262.2,-247]){
      const x=s*(v< -399||v===-277.4||v===-262.2?3.8:2.985)
      q(cube,m.edge,x,.562,v,.847,1.124,.847,ash)
      q(drum,metal,x,1.169,v,.311,.146,.311,brass)
      q(drum,m.glow,x,1.539,v,.168,.637,.168,flame)
      q(drum,metal,x,1.853,v,.311,.096,.311,brass)
      q(cap,metal,x,1.997,v,.308,.219,.308,brass)
      q(drum,metal,x,2.166,v,.046,.137,.046,gold)
      for(const k of sides)q(cube,metal,x+k*.184,1.522,v-.109,.038,.617,.044,brass)
    }
    for(const [i,v] of [-252.43,-265.216,-278.002].entries()){
      const x=s*(6.456+i*.688),h=[6.146,8.518,12.751][i]
      q(drum,m.stone,x,h*.5-6,v,1.116,h+12,1.116,slate)
      q(cap,m.edge,x,h+3.413,v,1.328,6.826,1.328,flint)
      q(kit.pennon,m.plain,x,1.298,v-1.17,.711,h*.616,1.045,plum,PI)
    }
    // A glimpse of the two open cupolas at 100 and the southern bell tower
    // keeps the skyline beyond the second arch from reading as a dead end.
    const x=s*7.6
    for(const k of sides)q(drum,m.edge,x+3.793*k,4.199,-193.795,.254,8.428,.254,flint)
    q(drum,m.stone,x,8.467,-190,4.016,.496,4.037,slate)
    q(cap,m.edge,x,10.759,-190,4.083,4.209,4.083,steel)
    q(cap,metal,x,14.823,-190,.693,4.152,.682,brass)
    q(drum,m.glow,x,4.582,-190,.516,1.481,.463,amber)
    const tower=s*7.738,h=s<0?36.44:25.846
    q(cube,m.stone,tower,h*.5-6,-44.983,6.462,h+12,6.284,slate)
    q(cap,m.edge,tower,h+(s<0?7.133:4.947),-44.983,3.407,s<0?12.76:8.387,3.407,steel)
    for(const f of [.28,.62,.87])q(plane,m.glow,tower,f*h,-48.137,1.121,h*.115,1,amber,PI)
  }
  q(cube,m.stone,0,-.857,-124.45,7.6,1.711,245.1,slate)
  q(cube,m.stone,5.48,9.066,18.21,12.581,18.12,10.364,flint)
  q(cap,m.edge,5.48,23.34,18.21,8.691,11.056,8.458,steel)
  q(kit.archivolt,m.edge,0,0,-44.983,5.338,18.116,.743,ash,PI)
  q(disc,m.edge,0,.019,-368.6,6.514,6.514,1,iron,0,-PI/2)
  q(kit.moon,metal,0,.059,-371.944,1.742,1.742,.111,gold,-.887,-PI/2)
  q(kit.garnet,m.glow,0,.061,-366.27,.766,4.461,.022,ruby,0,-PI/2)
  for(const [x,v,r,h] of [[3.8,-357.2,26.6,19],[0,-296.4,15.2,13.102],[0,-304.451,10.935,12.863]]){
    const y=35.84-1.69-h*1.07,w=r*.884
    q(kit.spandrel,m.stone,x,y,v-3.281,w,h,6.544,flint,PI)
    q(kit.archivolt,m.edge,x,y,v-3.718,w,h,.575,bone,PI)
    q(cube,m.stone,x,35.522,v,5*r,2.987,7.615,slate)
    for(const s of sides){
      const px=x+s*r
      q(drum,m.stone,px,12.862,v,2.865,43.675,3.212,slate)
      for(const k of [0,1,2])q(drum,m.edge,px,y*.61+k*3.3,v,3.468,.881,3.827,flint)
    }
  }
  road.root.name='Outer Wall · return road'
  road.bake()(0,0)
  const view=new T.Frustum(),projection=new T.Matrix4()
  const face=new T.Box3(V(-5.26,-7.57,z-.55),V(5.26,7.57,z+.8))
  const wall=new T.Box3(V(-12.74,-28.5,z-2),V(12.74,28.5,z+28.5))
  let progress
  return (dt,pos,camera)=>{
    const near=!stage?.value&&(!pos||Math.hypot(pos.x,pos.y,pos.z-z)<234)
    let active=near
    if(active&&camera){
      const p=camera.projectionMatrix.elements,r=camera.matrixWorld.elements
      // All four corner rays point north and even the projecting bosses are
      // behind the lens. This also holds for the wet floor's reflected view.
      if(pos.z<z-1.68&&r[10]>Math.abs(r[2]/p[0])+Math.abs(r[6]/p[5]))active=false
      else view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    }
    const show=active&&(!camera||view.intersectsBox(face))
    display(house.root,active&&(!camera||view.intersectsBox(wall)))
    display(road.root,active&&(show||!pos||pos.z>=z))
    for(const group of groups)display(group,show)
    const target=+entry.open
    const t=progress==null||!dt||!near?target:clamp(progress+(target?1:-1)*dt/1.83)
    if(t===progress)return
    progress=t
    const clear=fade(t,0,.219),retract=fade(t,.203,.429),slide=fade(t,.403,1)*2.452
    raise(slide,.794*clear)
    for(const {s,plate,bolt} of arms){
      plate(s*slide,0)
      bolt(s*(slide+1.044*retract),0)
    }
  }
}
