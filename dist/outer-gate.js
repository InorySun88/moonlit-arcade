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

// A warning belongs to the whole exposed deck. Keep the two sheltered
// side rooms clear, including the south edge of the eastern escape route.
function windCut(scene,wind){
  const phase={value:0}
  const ground=new T.ShaderMaterial({
    uniforms:{phase},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 p;
      void main(){
        p=vec2(position.x*7.34,position.y*9.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform float phase; varying vec2 p;
      void main(){
        float d=abs(p.x);
        float t=p.y+.17*d*d;
        float lane=smoothstep(3.28,3.59,d);
        float streak=1.-smoothstep(.05,.18,abs(fract(t*1.24+phase*3.8)-.5));
        float mark=mod(p.y*7.6+3.8,7.6)-3.8;
        float r=length(vec2(p.x,mark));
        float moon=(1.-smoothstep(2.91,2.96,r))*smoothstep(2.61,2.66,length(vec2(p.x,mark-.52)));
        float a=phase*(.09+lane*.53+.34*moon+.15*streak+.24*phase);
        gl_FragColor=vec4(1.7,.088,.049,a);
      }`
  })
  const wake=new T.Mesh(new T.PlaneGeometry(1,1),ground)
  wake.scale.set(7.34,68.4,1)
  wake.rotation.x=-PI/2
  wake.position.set(0,.092,-152)
  const stream=new T.ShaderMaterial({
    uniforms:{phase},side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,forceSinglePass:true,
    vertexShader:`uniform float phase; varying float strength;
      void main(){
        float row=position.z;
        float s=sin(position.x*1.06+row*.77+phase*4.8);
        float x=position.x+.18*s;
        float z=row-.196*x*x+phase*6.58;
        float y=.212+.109*position.y+.078*sin(row*3.+x)+phase*(.681+.552*s);
        strength=phase*(1.-abs(position.y))*(.54+.47*s);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
      }`,
    fragmentShader:`varying float strength;
      void main(){
        gl_FragColor=vec4(1.69,.443,.163,strength);
      }`
  })
  const currents=new T.Mesh(join(Array.from({length:10},(_,j)=>grid(46,2,(u,v)=>[(u-.5)*6.72,v*2-1,(j-4.5)*6.22-2.64]))),stream)
  currents.position.z=-152
  scene.add(wake,currents)
  return (_,pos,arena)=>{
    phase.value=clamp((wind.phase-4.2)/1.8)
    wake.visible=currents.visible=!arena&&!wind.open&&phase.value>0&&(!pos||Math.hypot(pos.x,pos.y,pos.z+152)<151)
  }
}

export function outerGate({scene,layout,kit,m,put,box,cube,plane,drum,disc,arch,cap,lanterns,stage}){
  const {wind,cup,gate,seals}=layout.curtain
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
  const signals=new Map(sides.map(s=>[s,new T.InstancedMesh(kit.garnet,m.glow,4)]))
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
    // A small stone over each pull ring repeats that side's floor lights.
    const grip=s*.419,signal=signals.get(s)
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
    const inset=new T.Matrix4().makeScale(.083,.241,.069)
    animate.push(slide(trim,gate,s,178,x=>{
      signal.setMatrixAt(3,inset.setPosition(grip+x,1.638,threshold+.448))
      signal.instanceMatrix.needsUpdate=true
      signal.computeBoundingSphere()
    }))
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


  function shutter(seal,index){
    const {edge:e,trigger}=seal
    const yaw=e.angle+(e.cell===trigger?0:PI)
    const frame=front(put,e.x,e.h,e.z,yaw)
    const head=e.cell.zone.inside||e.other.zone.inside?9.62:7.79
    const oak=0x71473b,verdigris=0x285453
    const face=[slate,red,oak,iron,iron,verdigris,oak][index]
    // The slab runs in a slot inside the wall. Mirror all framing except
    // the actual release lever, which exists only on the service side.
    for(const s of sides){
      frame(cube,m.stone,2.94*s,head/2,0,1.72,head,.78,flint,0,0,0,239)
      frame(cube,m.stone,0,(head+3.818)*.5,s*.417,4.19,head-3.818,.216,flint,0,0,0,239)
      const side=front(put,e.x,e.h,e.z,yaw+(s<0?PI:0))
      side(cube,limestone,0,3.975,.478,7.61,.31,.316,ash)
      side(cube,brasswork,0,3.791,.534,4.21,.088,.105,brass)
      side(cube,limestone,0,head-.172,.436,7.73,.351,.36,bone,0,0,0,158)
      side(kit.lancetHood,limestone,0,4.125,.564,2.117,2.544,.193,ash)
      side(kit.ogive,m.plain,0,4.131,.552,1.561,1.84,.15,iron)
      if(s>0)crescent(side,0,4.453,.681,.688)
      else side(kit.escutcheon,brasswork,0,4.336,.666,.583,1.126,.139,tarnish)
      for(const k of sides){
        side(kit.clusteredPier,limestone,k*2.698,0,.308,.432,3.878,.125,ash)
        for(const y of [.089,3.445])side(kit.abacus,limestone,k*2.698,y,.307,.521,.481,.14,bone)
        side(kit.slab,brasswork,k*2.138,2.011,.382,.111,3.941,.125,brass)
        side(cube,m.trim,k*2.908,5.632,.41,.986,2.568,.116,ash)
      }
    }
    const cart=carriage(scene,e.x,e.h,e.z,yaw),p=cart.emit
    p(cube,m.stone,0,1.933,0,4.236,3.908,.258,face)
    for(const s of sides){
      for(const x of sides)p(cube,brasswork,x*1.971,1.95,.158*s,.101,3.91,.108,brass)
      for(const y of [.112,3.664])p(cube,brasswork,0,y,.173*s,3.993,.109,.138,brass)
      p(cube,brasswork,0,1.786+s*.944,-.157,4.189,.15,.126,tarnish)
      for(let i=0;i<5;i++)p(drum,brasswork,(i-2)*.867,1.786+s*.944,-.226,.07,.061,.07,brass,0,PI/2)
    }
    if(index===0){
      p(plane,m.artworks[1],0,1.877,.173,3.719,3.321,1,bone)
      for(const s of sides){
        for(const y of [.29,2.947])relief(p,-s,kit.thorn,brasswork,1.806*s,y,.309,.514,.597,.092,gold)
        p(cube,brasswork,s*1.821,1.865,.244,.037,3.368,.06,gold)
      }
    }else if(index===1){
      for(let i=-6;i<=6;i++){
        const a=i*.214
        p(kit.escutcheon,brasswork,1.03*sin(a),1.138+1.03*cos(a),.157+.008*i,.198,1.05,.043,i%2?plum:red,0,0,-a)
        p(cube,brasswork,.919*sin(a),1.138+.919*cos(a),.239,.035,2.003,.046,gold,0,0,-a)
      }
    }else if(index===2){
      for(let i=0;i<=10;i++){
        const t=i/10
        p(kit.slab,brasswork,0,.651+2.5*t,.127,1.292+2*t,.229,.152,i%2?plum:brass)
      }
      for(const s of sides)p(cube,brasswork,1.114*s,1.891,.241,.11,2.921,.076,gold,0,0,-s*.361)
    }else if(index===3){
      for(let i=-2;i<=2;i++){
        const h=2.89-Math.abs(i)*.387
        p(drum,brasswork,i*.664,1.916,.133,.195,h,.134,brass)
        p(kit.ferrule,brasswork,i*.664,1.891+h*.484,.171,.247,.148,.175,gold)
        p(cube,m.plain,i*.664,1.842-h*.316,.269,.226,.14,.028,iron)
      }
    }else if(index===4){
      for(const s of sides)for(let i=0;i<3;i++){
        const a=-s*(.15+i*.441)
        p(s>0?kit.pinion:kit.leftPinion,brasswork,0,.817,.16,.465,2.432-i*.358,.332,silver,0,0,a)
        p(s>0?kit.rachis:kit.leftRachis,brasswork,0,.817,.171,.465,2.432-i*.358,.332,gold,0,0,a)
      }
    }else if(index===5){
      for(const r of [.512,1.13])p(kit.dialRim,brasswork,0,1.987,.224,r,r,.658,brass)
      for(let j=0;j<5;j++)p(cube,brasswork,0,1.987,.221,.055,2.284,.076,gold,0,0,j*PI/5)
      p(kit.garnet,brasswork,0,1.54,.244,.235,.961,.14,red)
    }else{
      for(let i=0;i<6;i++){
        const y=.574+i*.519
        p(drum,m.plain,0,y,.117,.212,3.532,.188,oak,0,0,PI/2)
        for(const s of sides)p(drum,brasswork,s*1.179,y,.122,.224,.127,.212,brass,0,0,PI/2)
      }
      p(kit.escutcheon,brasswork,0,.71,.32,.468,2.551,.118,iron)
    }
    p(drum,brasswork,0,1.361,.312,.21,.151,.216,brass,0,PI/2)
    p(kit.eyelet,brasswork,0,1.124,.393,1.53,1.53,1.57,gold)
    p(kit.garnet,m.glow,0,1.217,.392,.079,.264,.047,frost)
    p(kit.star,m.glow,0,1.366,.428,.139,.181,.52,frost)
    // Preserve the lip until the slab clears a standing player. Stay inside
    // the closed wall's footprint so a player right at the lever can back up.
    const lip=layout.block(e.x,e.z,e.nx?.37:2.08,e.nx?2.08:.37,2.04)
    lip.layer=e.h
    lip.gate={open:true}
    const reach=e.cell.zone.inside&&e.other.zone.inside?48:e.h<0?81:148
    animate.push(slide(cart,seal,0,reach,(_,height)=>{
      lip.gate.open=!seal.open||height>=1.95
    }))
  }
  seals.forEach(shutter)


  // Hooked rainspouts are the local outlets of the five west-wall flues.
  // Their numbers climb northward. Narrow slits on each jaw face the deck.
  animate.push(windCut(scene,wind))
  const mouths=[]
  function nozzle(x,z,h,yaw,k){
    const beak=front(put,x,h,z,yaw),width=k*1.274
    beak(kit.ferrule,brasswork,0,.168*k,0,1.16*k,.681*k,1.16*k,brass,0,PI/2,0,141)
    beak(kit.ravenBill,limestone,0,.092,0,width,k,1.08*k,bone,0,0,0,125)
    beak(kit.ravenBill,brasswork,0,-.175*k,0,k,.516*k,.762*k,brass,0,0,PI,113)
    beak(kit.garnet,brasswork,0,.33*k,.891*k,.517*k,.87*k,.688*k,iron,0,PI/2)
    beak(kit.archivolt,brasswork,0,-.46*k,.39*k,.814*k,1.744*k,.542*k,brass)
    for(const a of sides){
      beak(kit.garnet,brasswork,.619*a*k,.699*k,.63*k,.204*k,.447*k,.298*k,tarnish)
      beak(kit.garnet,m.glow,.681*a*k,.814*k,.76*k,.168*k,.24*k,.214*k,amber)
      for(let i=0;i<3;i++){
        beak(kit.grilleSpike,brasswork,a*(.28+.147*i)*k,(.14+.051*i)*k,(1.216-.207*i)*k,.61*k,.97*k,.61*k,gold)
      }
    }
    beak(kit.garnet,brasswork,0,-1.937*k,.648*k,.149*k,.99*k,.148*k,gold)
    mouths.push(new T.Matrix4().makeRotationY(yaw).scale(V(.429*k,.338*k,.381*k))
      .setPosition(x+sin(yaw)*.842*k,h+.061*k,z+cos(yaw)*.842*k))
  }
  const bridge=front(put,0,0,0)
  for(const s of sides){
    const west=s<0
    for(let i=0;i<5;i++){
      const z=-122.1-i*14.95
      if(west&&i===1||!west&&i===3)continue
      const x=s*(5.99+(i%2)*.45),h=4.01+i*.57,k=i%2?1.29:1
      put(kit.cornerShaft,m.stone,x,-24,z,1.563,h+24,1.56,slate,PI/8,0,0,218)
      for(const y of [-3.469,.14,h*.763,h]){
        put(kit.abacus,limestone,x,y-.451,z,1.672,.59,1.672,ash,PI/8,0,0,141)
        put(drum,brasswork,x,y+.17,z,1.69,.074,1.69,brass,PI/10,0,0,90)
      }
      put(kit.clusteredPier,limestone,x,h,z,.971,k*2.011,.977,flint,0,0,0,129)
      needle(bridge,x,h+k*1.91,z,1.103,k*(5+i*.717),slate,172)
      nozzle(x-s*.676,z+.801,h+.473*k,-s*.803,k)
      for(const v of sides){
        const a=v*1.512
        put(kit.counterfort,limestone,x,-14,z,1.045,14,1.83,flint,v<0?PI:0,0,0,180)
        put(drum,brasswork,x,-3.307,z+a,.265,7.494,.264,tarnish,PI/2,0,.782*s)
      }
    }
    for(let j=0;j<=8;j++){
      const z=-121.6-j*7.6
      if(west&&j===2||!west&&j===6)continue
      box(s*3.42,-1.862,z,.764,1.714,7.598,m.edge,iron,0,181)
      put(drum,brasswork,s*3.916,-1.423,z,.308,7.6,.308,brass,0,PI/2,0,123)
      put(kit.ferrule,brasswork,s*3.916,-1.423,z,.411,.462,.411,gold,0,PI/2,0,83)
    }
    // Two refuges have feather-white canopies and a low cobalt mark at
    // the opening. Linger here to read the whole next pressure cycle.
    const z=west?-136.8:-167.2,x=s*11.4
    const shelter=front(put,x,0,z,-s*PI/2)
    for(const a of sides){
      for(const b of [-1,0,1])fluted(shelter,3.8*a,0,6.737*b,.241,5.22,ash,102)
      shelter(kit.spandrel,m.stone,0,2.43,6.748*a,3.142,2.772,.466,flint)
      shelter(kit.archivolt,limestone,0,2.43,6.748*a+.18,3.145,2.774,.481,bone)
      shelter(cube,brasswork,3.562*a,4.981,0,.164,.114,14.439,brass)
    }
    put(cap,m.stone,x,7.172,z,5.2,4.02,9.311,slate,PI/2,0,0,131)
    box(x,5.267,z,15.412,.497,7.779,limestone,bone,0,172)
    for(let j=-1;j<=1;j++)put(kit.giltRib,m.glow,x+4.41*j,.023,z,1.138,2.466,.029,frost,-s*PI/2,-PI/2,0,84)
    for(const v of sides){
      const a=x+s*3.41,b=z+v*3.229
      put(kit.garnet,m.glow,a,2.35,b,.135,.824,.152,frost)
      put(kit.chain,brasswork,a,3.312,b,2.47,2.47,2.47,gold)
      box(a,4.067,b,.056,2.062,.056,brasswork,tarnish)
    }
  }
  const lights=new T.InstancedMesh(kit.garnet,m.glow,mouths.length)
  mouths.forEach((matrix,i)=>{lights.setMatrixAt(i,matrix);lights.setColorAt(i,ruby)})
  lights.name='Outer Wall · wind outlets'
  lights.layers.enable(2)
  scene.add(lights)
  animate.push((_,pos,arena)=>{
    lights.visible=!arena&&!wind.open&&(!pos||Math.hypot(pos.x,pos.y,pos.z+152)<156)
    lights.count=lights.visible?mouths.length:0
  })


  // Pier-top cages. The bell and the wide strip of warm glass survive the
  // small iron bars at a distance, to mark a change of direction at night.
  const cage=join(Array.from({length:8},(_,j)=>{
    const a=tau*j/8
    return cube.clone().scale(.029,.693,.036).translate(0,.391,.299).rotateY(a)
  }))
  const bulb=new T.CylinderGeometry(.137,.203,.555,8)
  function lamp(x,y,z,k=1,ice=false){
    const hot=ice?frost:flame
    put(drum,limestone,x,y+.054*k,z,.398*k,.132*k,.398*k,slate,0,0,0,64)
    put(drum,brasswork,x,y+.129*k,z,.319*k,.053*k,.319*k,brass,0,0,0,43)
    put(cage,brasswork,x,y+.04*k,z,k,k,k,gold,0,0,0,28)
    put(bulb,m.glow,x,y+.418*k,z,k,k,k,hot,0,0,0,99)
    put(kit.lampBell,brasswork,x,y+.733*k,z,k,k,k,brass,0,0,0,43)
    put(kit.eyelet,brasswork,x,y+1.148*k,z,.688*k,.688*k,.92*k,gold,0,0,0,25)
    lanterns.push(V(x,y+.563*k,z))
  }
  const inlay=(g,x,z,w,h,color,mat=brasswork,a=0,y=.036,d=.033,far=69)=>
    put(g,mat,x,y,z,w,h,d,color,a,-PI/2,0,far)
  const rim=new T.RingGeometry(.958,1,48)
  function seal(x,z,r){
    inlay(disc,x,z,r,r,iron,limestone,0,.016)
    for(const k of [.769,.978])inlay(rim,x,z,k*r,k*r,brass,brasswork,0,.025)
    inlay(kit.moon,x,z,r*.623,r*.623,gold,brasswork,0,.034,.075)
    inlay(kit.star,x+r*.213,z-r*.225,r*.242,r*.244,frost,m.glow,0,.046,.09)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      inlay(plane,x+sin(a)*r*.856,z+cos(a)*r*.856,r*(i%2?.025:.061),.151*r,i%4?gold:frost,i%4?brasswork:m.glow,a)
    }
  }
  function curb(z0,z1,width){
    for(const s of sides){
      const x=width*s
      inlay(plane,x,(z0+z1)/2,.366,z0-z1,iron,limestone,0,.012,.03,146)
      for(const d of sides)inlay(plane,x+.175*d,(z0+z1)/2,.034,z0-z1,brass,brasswork,0,.022,.03,93)
    }
  }
  function ribbons(p,x,y,z,w,h){
    p(kit.pennon,m.plain,x,y,z,w,h,1.422,plum,0,0,0,134)
    p(cube,brasswork,x,y+h,z+.054,2.41*w,.13,.16,brass,0,0,0,119)
    for(const s of sides)p(cube,brasswork,x+s*w*.887,y+h*.583,z+.031,.055*w,.796*h,.06,gold)
    crescent(p,x,y+h*.567,z+.117,.632*w)
    p(kit.garnet,m.glow,x,y+h*.319,z+.121,.112*w,h*.21,.124*w,ruby)
  }

  // The west refuge interrupts the lower rail. The moon dial above it
  // spans the opening without closing it or obscuring the wind outlets.
  const sweep=new T.RingGeometry(.985,1,32,1,-PI/2,PI)
  for(const s of sides){
    const gallery=front(put,3.8*s,0,-136.8,-s*PI/2)
    for(let i=-2;i<=2;i++){
      const u=i*7.6*s
      gallery(kit.archivolt,limestone,u,3.771,0,3.756,2.158,.245,flint,0,0,0,111)
      gallery(kit.giltRib,brasswork,u,3.761,.066,3.701,2.077,.075,gold)
      gallery(rim,brasswork,u,6.228,.097,.535,.535,1,brass)
      gallery(disc,m.plain,u,6.228,.081,.499,.499,1,iron)
      gallery(i?kit.moon:disc,i?brasswork:m.glow,u,6.228,.158,.392,.392,.245,i?gold:amber,i*s<0?PI:0)
      for(const t of sides)gallery(kit.volute,brasswork,u+1.862*t,5.282,.05,1.607,.936,.083,gold,t<0?PI:0)
      for(const x of [2.923,3.097])inlay(sweep,s*x,-136.8+7.6*i,2.218,3.778,brass,brasswork,s<0?0:PI,.017)
    }
    for(let j=-2.5;j<=2.5;j++){
      const z=-136.8+j*7.6
      fluted(gallery,s*j*7.6,1.048,0,.224,3.237,ash,77)
      needle(gallery,s*j*7.6,4.142,0,.295,1.228,flint,79)
      lamp(s*3.661,1.89,z,.861)
    }
  }

  // 00, 01. The vestibule opens at right angles onto the needle bridge.
  // Leave the approach to the western stair and the lift behind it empty.
  const entry=front(put,0,0,-3.8)
  lancets(entry,0,1.032,0,2.575,9.412,102)
  // A pair of silver crescents rises from the existing piers. The enamel
  // pendant hangs above the sight line to the next altar.
  const horn=new T.TorusGeometry(1,.081,8,32,2.042).rotateZ(-.551)
  const fillet=new T.TorusGeometry(1,.013,5,32,2.042).rotateZ(-.551)
  entry(cube,brasswork,0,8.19,.469,.061,4.51,.061,brass)
  entry(kit.garnet,brasswork,0,5.232,.529,.384,1.408,.287,gold)
  entry(kit.garnet,m.glow,0,5.36,.637,.339,1.139,.341,ruby)
  for(const s of sides){
    const yaw=s<0?PI:0
    entry(horn,brasswork,0,3.424,.497,2.576,3.539,3.859,silver,yaw)
    for(const t of sides){
      const r=1+t*.052
      entry(fillet,brasswork,0,3.424,.764,2.576*r,3.539*r,2.974,gold,yaw)
    }
    for(let j=0;j<8;j++){
      const a=j*.259-.424
      entry(kit.star,brasswork,s*2.576*cos(a),3.424+3.539*sin(a),.823,.081,.132,.224,gold,0,0,s*a,34)
    }
    fluted(entry,s*2.985,1.032,0,.423,5.299,bone)
    needle(entry,s*2.985,6.298,0,.421,3.703)
    lamp(s*2.985,1.066,-26.6,.956)
    lamp(s*3.8,1.185,-11.4,1.21)
    lamp(s*3.8,1.171,-34.2,.931)
    lamp(s*2.992,1.042,-117.8,1.21)
    scroll(entry,-s,s*2.898,5.814,.84,1.232,1.799,.576)
    ribbons(entry,s*3.657,1.144,.356,.652,6.377)
    for(const z of s<0?[-3.8]:[3.8,-3.8]){
      fluted(bridge,s*3.719,1.186,z,.332,7.199)
      put(kit.lampBell,brasswork,s*3.719,8.376,z,1.266,2.353,1.266,brass)
    }
  }
  const side=front(put,3.81,0,0,-PI/2)
  lancets(side,0,1.128,0,3.215,8.568,93)
  lamp(3.809,1.168,.67,1.024)
  for(const s of sides)ribbons(side,s*2.578,2.762,.364,.463,4.703)
  // A low moon arcade over the western parapet points back to the stair.
  // All of it stands on the parapet line, clear of the turning space.
  const west=front(put,-7.6,0,-3.8)
  west(kit.spandrel,m.stone,0,2.049,.1,3.143,5.762,.686,slate)
  west(kit.archivolt,limestone,0,2.049,.267,3.143,5.762,.314,flint)
  west(kit.giltRib,brasswork,0,2.049,.294,3.313,5.973,.114,brass)
  west(cube,limestone,0,8.243,-.18,7.663,.309,1.173,ash)
  west(kit.clusteredPier,limestone,-3.352,1.11,0,.296,7.124,.281,bone)
  for(const k of sides){
    lamp(-7.6+2.54*k,1.178,-3.8,.909,true)
    west(kit.slit,m.glow,2.103*k,6.951,.172,.066,.749,.11,frost)
  }
  west(kit.garnet,m.glow,0,4.613,.14,.162,.787,.134,frost)
  west(cube,brasswork,0,6.587,.117,.041,2.469,.041,brass)
  crescent(west,0,5.459,.166,.712)
  put(kit.pinnacle,limestone,3.815,-17,0,1.734,17,1.731,slate,0,0,0,93)
  curb(11.395,-49.392,2.065)
  seal(0,0,1.612)
  seal(0,-15.2,1.916)
  // The north end is a live passage. Set the altar canopy on the west
  // return, opposite the side door, so its tiers face the processional path.
  const altar=front(put,-3.8,0,-15.2,PI/2)
  lancets(altar,0,1.092,0,2.723,5.911,91)
  crescent(altar,0,4.213,.291,.84)
  altar(cube,brasswork,0,6.087,.253,.041,2.079,.041,gold)
  for(const s of sides){
    fluted(altar,2.917*s,1.062,0,.238,3.979,ash)
    altar(kit.pennon,m.plain,2.178*s,1.414,.498,.491,4.039,.873,0x22395f)
    altar(cube,brasswork,2.178*s,5.454,.541,1.166,.093,.081,gold)
    altar(kit.star,brasswork,2.178*s,3.933,.573,.272,.53,.24,gold)
    for(let j=0;j<9;j++)inlay(kit.star,s*1.398,-5.611-2.154*j,.085,.128,brass,brasswork,0,.026,.063,33)
  }
  // The lower hooks emerge through the parapet on the long sides of the pier.
  for(const s of sides){
    for(const [z,h] of [[-7.6,2.911],[-30.4,5.701],[-38,4.053]]){
      const x=s*4.991
      put(kit.plinth,m.stone,x,h*.5-8,z,1.046,8+h*.5,1.139,flint,0,0,0,129)
      fluted(bridge,x,h,z,.479,1.893,h>3?bone:flint)
      relief(bridge,-s,kit.thorn,limestone,x,h+1.754,z+.671,1.279,1.765,.923,bone,107)
      put(kit.spire,brasswork,x,h+2.696,z,.831,.852,.831,gold,0,0,0,56)
    }
  }

  // 03. Two partly sheared towers on the cliffs carry a thin, open outline.
  // The broken centre of the bridge can be passed on either side.
  const ravine=front(put,0,0,-44.983)
  for(const s of sides){
    const x=s*7.738,h=s<0?36.44:25.846
    ravine(kit.plinth,m.stone,x,-34,0,3.231,h+34,3.142,slate,0,0,0,401)
    for(const y of [0,h*.416,h*.723,h]){
      ravine(kit.plinth,limestone,x,y,0,3.456,.852,3.358,ash,0,0,0,321)
      ravine(kit.plinth,brasswork,x,y+.153,0,3.47,.108,3.374,brass,0,0,0,129)
    }
    for(const a of [0,-s*PI/2]){
      const p=front(put,x,0,-44.983,a)
      for(const k of sides)fluted(p,2.119*k,0,3.097,.456,h,bone,214)
      window(p,0,1.92,3.141,1.526,h*.301,s>0)
      window(p,0,h*.466,3.141,1.294,h*.224,s<0)
      window(p,0,h*.771,3.141,1.161,h*.178,false)
    }
    needle(ravine,x,h+.753,0,3.407,s<0?12.76:8.387,slate,319)
    for(const k of sides)needle(ravine,x+1.894*k,h+.492,2.367,.711,5.718,flint,249)
    ribbons(ravine,s*4.424,3.171,3.613,1.127,11.709)
    ravine(kit.counterfort,limestone,x,-9.854,3.08,1.433,21.177,4.827,flint,0,0,0,191)
    scroll(ravine,s,s*3.68,10.083,2.429,4.238,4.586,1.416)
    relief(ravine,s,kit.thorn,limestone,s*.314,17.961,1.076,3.746,5.738,1.284,bone,152)
    for(let j=0;j<3;j++){
      const a=s*(4.373-1.503*j)
      ravine(kit.garnet,brasswork,a,10.21+j*1.87,.11,.28,2.188,.239,gold)
      ravine(cube,brasswork,a,15.327+j*.931,.12,.062,8.769,.072,brass)
      ravine(kit.garnet,m.glow,a,10.437+j*1.87,.132,.241,1.84,.26,ruby)
    }
  }
  lancets(ravine,0,0,.144,5.338,18.116,193)
  ravine(arch,limestone,0,8.819,.792,1.693,2.418,1.355,ash,0,0,0,221)
  crescent(ravine,0,15.818,1.587,2.568)
  ravine(kit.garnet,brasswork,0,12.355,1.361,.641,4.349,.512,gold)
  ravine(kit.garnet,m.glow,0,12.704,1.456,.529,3.616,.581,ruby)
  needle(ravine,0,18.95,.217,.84,6.415,ash,224)
  for(const s of sides){
    const z=-53.2
    const guide=s<0?frost:ruby
    lamp(s*3.8,1.20,-49.4,1.227,s<0)
    const ruin=front(put,s*2.626,0,-58.171)
    ruin(kit.clusteredPier,limestone,0,-25,0,.832,27.294,.839,flint,0,0,0,175)
    ruin(kit.abacus,limestone,0,2.159,0,1.01,.566,1.013,ash)
    ruin(kit.counterfort,m.stone,0,2.692,0,.572,s<0?3.81:1.548,.821,slate,0,0,-.144*s)
    for(let j=0;j<4;j++){
      const x=s*(1.127+1.08*j)
      inlay(kit.star,x,z,.266,.584,guide,m.glow,-s*PI/2,.043,.074)
      for(const k of sides)inlay(plane,x,z+k*.529,.117,.957,brass,brasswork,s*PI/2+k*.54,.034)
    }
    inlay(plane,s*2.17,z,.821,5.634,iron,limestone,PI/2,.022)
  }
  put(kit.garnet,m.glow,0,-4.75,-61.181,.378,3.916,.413,frost)
  seal(0,-53.2,.897)
  // 26 and 05. A crescent in the court leads past a guardroom on the
  // western parapet. Its open second storey looks out over the cutting.
  seal(0,-76,5.228)
  for(const s of sides){
    const x=11.4*s
    for(const z of [-64.6,-72.201,-79.8,-87.4]){
      fluted(bridge,x,0,z,.234,8.611,bone)
      needle(bridge,x,8.569,z,.511,3.931,slate)
      if(z< -70&&z> -83)lamp(x,1.129,z+(z<-76?-.936:.936),1.01)
    }
    box(x,8.711,-76,.521,.562,23.023,limestone,ash,0,139)
    for(const z of [-68.4,-76,-83.6]){
      put(arch,limestone,x,5.94,z,1.077,.663,.691,ash,PI/2,0,0,99)
    }
    lamp(s*2.985,1.07,-87.4,1.174)
  }
  const guard=front(put,-7.6,0,-106.4)
  for(const s of sides){
    for(const k of [-1,0,1]){
      const col=3.8*s
      if(s===1&&k===0)continue
      fluted(guard,col,0,k*11.4,.236,8.762,bone)
      needle(guard,col,8.625,k*11.4,.517,k?4.461:6.187)
    }
    guard(cube,limestone,3.436*s,8.654,0,.608,.644,22.269,flint,0,0,0,187)
    guard(cube,m.stone,3.44*s,10.347,0,.457,2.695,22.215,slate,0,0,0,164)
    ribbons(guard,3.366*s,2.771,10.996,.914,5.937)
    for(const z of [-7.827,0,7.827])guard(kit.slit,m.glow,3.731*s,9.178,z,.381,2.036,.124,amber,s*PI/2)
  }
  // Timber sentry gallery underneath the original open storey. Braces
  // clear the plumes and the upper arches retain the view of the west cliff.
  const watch=front(put,-11.4,0,-106.4,PI/2)
  for(const x of [-7.6,0,7.6]){
    watch(cube,m.plain,x,4.835,.809,7.589,.29,2.063,0x492c25)
    watch(cube,brasswork,x,4.871,1.854,7.578,.081,.074,gold)
    watch(cube,m.plain,x,6.048,1.716,7.596,.127,.17,0x844634)
    watch(arch,limestone,x,5.85,-.12,1.057,.65,.657,ash)
    for(let i=-5;i<=5;i++){
      watch(kit.rail,limestone,x+.626*i,4.974,1.713,.612,1.239,.612,flint)
    }
    for(const s of sides){
      const u=x+s*2.933
      watch(cube,m.plain,u,4.202,.714,.217,.206,2.218,0x734731,0,-.619)
      watch(cube,m.plain,u,5.469,1.727,.163,1.281,.216,0x472b28)
      watch(kit.grilleSpike,brasswork,u,6.08,1.734,.607,.864,.622,gold)
    }
    ribbons(watch,x,3.639,1.906,.574,2.399)
  }
  // Glazed upper lights and hammer beams frame the open side of the watch.
  // The stone slab alone leaves a dark soffit over the whole approach.
  for(const x of [-7.6,0,7.6]){
    for(const s of sides){
      const u=x+s*2.277
      watch(kit.ogive,m.stone,u,5.051,-.268,.713,2.797,.222,iron)
      watch(kit.slit,m.glass,u,5.111,-.239,.569,2.591,.089,flint)
      watch(kit.giltRib,brasswork,u,5.116,-.034,.668,2.722,.096,brass)
      watch(kit.clusteredPier,m.edge,x+s*3.423,1.058,-.037,.216,7.137,.212,slate)
    }
    for(const a of [-1,1]){
      watch(cube,m.plain,x,8.046,3.773,10.641,.272,.28,0x8a5144,a*PI/4)
      watch(cube,brasswork,x,7.895,3.773,10.681,.032,.069,brass,a*PI/4)
    }
    watch(kit.abacus,limestone,x,7.653,3.773,.597,.349,.581,ash)
    watch(drum,brasswork,x,7.159,3.773,.045,1.143,.045,brass)
    lamp(-7.627,5.739,-106.4-x,.861)
    for(const s of sides)watch(cube,m.plain,x+s*3.697,7.967,3.801,.236,.421,7.61,0x724532)
  }
  // Guard gallery returns. The chained stair feet are outside the patrol
  // route. These steps lead to the timber walk, not a second floor of the map.
  for(const s of sides){
    const x=9.722*s,run=4.83,rise=4.98,n=19
    for(let i=0;i<n;i++){
      const z=6.038-run*(i+.5)/n,y=rise*(i+1)/n
      watch(cube,m.plain,x,y-.093,z,1.161,.186,run/n+.043,i%2?0x6f3825:0x864832,0,0,0,41)
      watch(cube,brasswork,x,y-.026,z+.141,1.18,.052,.022,brass,0,0,0,47)
      if(i%3===0)for(const t of sides){
        watch(kit.rail,limestone,x+t*.539,y,z,.381,.902,.381,flint,0,0,0,44)
        watch(drum,brasswork,x+t*.539,y+.848,z,.102,.084,.102,gold,0,0,0,37)
      }
    }
    for(const t of sides){
      for(const h of [-.186,.973]){
        watch(cube,h>0?brasswork:m.plain,x+t*.539,2.49+h,3.623,.139,h>0?.106:.323,Math.hypot(run,rise),h>0?brass:0x452524,0,Math.atan2(rise,run),0,53)
      }
      watch(kit.pinnacle,brasswork,x+t*.539,1.104,5.908,.122,.367,.122,gold)
    }
    for(let j=-5;j<=5;j++)watch(kit.link,brasswork,x+.096*j,.794+.009*j*j,5.97,.124,.124,.124,j%2*PI/2,0,PI/2,29)
    layout.block(-7.777,-106.4-x,2.466,.608,5.925).layer=0
  }
  guard(cube,m.stone,0,8.42,0,7.585,.517,22.719,slate,0,0,0,203)
  for(const z of [-10.881,10.881]){
    guard(kit.spandrel,m.stone,0,6.562,z,3.197,4.856,.83,ash)
    guard(arch,limestone,0,8.921,z+.047,.987,.647,.917,flint)
  }
  lancets(bridge,0,1.013,-95,2.637,8.251)
  lancets(bridge,0,1.013,-117.8,2.637,7.619)
  curb(-87.404,-117.799,2.052)


  // 100. Two half-domes at the abutments flank an open fire court. The
  // hanging braziers are above the east and west routes, clear of eye level.
  const cupola=new T.SphereGeometry(1,16,6,0,tau,0,PI*.5)
  function pavilion(x,z,top,hot){
    const p=front(put,x,0,z)
    layout.block(x*.5,z-3.795,.323,.323,top).layer=0
    for(const s of sides){
      for(const v of sides)fluted(p,3.793*s,0,3.795*v,.236,top-.111,bone,152)
      for(const a of [0,PI/2]){
        const face=front(put,x,0,z,a+(s<0?PI:0))
        face(arch,limestone,0,top-3.611,3.748,1.061,.969,.664,ash,0,0,0,128)
        face(cube,brasswork,0,top-.057,3.793,7.692,.083,.613,brass,0,0,0,133)
        face(kit.lancetHood,limestone,0,top-.293,3.867,1.916,1.826,.314,bone)
        crescent(face,0,top+.111,3.951,.631)
      }
    }
    p(kit.plinth,m.stone,0,top-.227,0,3.957,.686,3.953,flint,0,0,0,244)
    p(cupola,limestone,0,top+.267,0,3.961,4.391,3.961,slate,0,0,0,239)
    p(kit.abacus,brasswork,0,top+4.415,0,.827,.448,.827,brass,0,0,0,177)
    needle(p,0,top+4.836,0,.731,4.323,slate,225)
    const cast=top-5.21
    p(kit.basin,brasswork,0,cast,0,1.02,.93,1.02,brass)
    for(let j=0;j<4;j++){
      const a=j*PI/2+PI/4
      p(drum,brasswork,.93*sin(a),top-2.29,.93*cos(a),.049,4.354,.049,brass)
      p(kit.garnet,m.glow,.381*sin(a),cast+.856,.381*cos(a),.19,.581+.155*j,.203,hot)
    }
    p(kit.garnet,m.glow,0,cast+.743,0,.486,1.621,.475,hot)
    lanterns.push(V(x,cast+1.26,z))
  }
  for(const s of sides){
    pavilion(7.6*s,-190,8.429,s<0?frost:flame)
    lamp(2.985*s,1.072,-186.2,1.061)
    lamp(2.985*s,1.072,-201.4,1.073)
    lamp(s*2.985,1.066,-231.8)
  }
  seal(0,-197.6,2.32)
  curb(-201.4,-247,2.044)
  // 16 and 35. An asymmetric pair of hinges turn the interior wall from
  // east to west. Narrow copper windows alternate with stone shafts.
  for(const s of sides){
    const z=s>0?-209:-239.4
    const p=front(put,15.824*s,0,z,-s*PI/2)
    const h=s>0?32.842:23.991
    // The west wall stops short of the hidden return from the fresco.
    const dx=s>0?0:3.94
    p(kit.plinth,m.stone,dx,-25,0,3.613,h+25,3.961,slate,0,0,0,322)
    for(const y of [0,9.17,h-8.612,h]){
      p(kit.plinth,limestone,dx,y,0,3.831,.514,4.131,ash,0,0,0,262)
      p(kit.plinth,brasswork,dx,y+.502,0,3.882,.097,4.183,brass,0,0,0,213)
    }
    for(const v of sides){
      fluted(p,dx+v*2.29,0,4.043,.447,h,bone)
      needle(p,dx+v*2.29,h+.364,3.928,.833,6.334,slate,204)
    }
    window(p,dx,1.421,3.957,1.579,6.97,s<0)
    window(p,dx,10.34,3.957,1.557,h-19.282,false)
    window(p,dx,h-6.911,3.957,1.17,5.48,s>0)
    needle(p,dx,h+.51,0,4.046,s>0?16.946:10.41,iron,349)
  }
  // 107. Cantilevered channels link the rain chain to a blood vessel at
  // each tooth of the bridge. The red surfaces go dark after turning the cup.
  const basins=[],drips=[]
  for(const s of sides){
    for(let j=0;j<3;j++){
      const z=-252.43-j*12.786,x=s*(6.456+j*.688)
      const post=front(put,x,0,z,-s*1.031)
      const height=[6.146,8.518,12.751][j]
      post(kit.plinth,m.stone,0,-24,0,1.599,24.263,1.566,slate,0,0,0,237)
      post(kit.clusteredPier,limestone,0,.137,0,1.122,height,1.117,flint,0,0,0,178)
      for(const q of [.25,.832]){
        post(kit.abacus,limestone,0,height*q,0,1.57,.961,1.57,bone,0,0,0,156)
        post(drum,brasswork,0,height*q+.611,0,1.587,.147,1.587,brass,0,0,0,112)
      }
      needle(post,0,height,0,1.322,6.811,slate,218)
      post(kit.pennon,m.plain,0,1.298,1.316,.711,height*.616,1.045,plum)
      for(const k of sides){
        const z0=z+2.646*k
        const h=1.487+j*.56
        const px=x-s*1.138
        put(kit.clusteredPier,limestone,px,-8.722,z0,.432,8.722+h,.426,ash)
        put(kit.basin,brasswork,px,h,z0,.781,.74,.781,brass)
        put(kit.abacus,brasswork,px,-.817,z0,.668,.598,.66,brass)
        basins.push(new T.Matrix4().makeRotationX(-PI/2).scale(V(.798,.798,1)).setPosition(px,h+.631,z0))
        drips.push(new T.Matrix4().makeScale(.146,1.048,.143).setPosition(px-s*.797,h-.403,z0))
      }
    }
    for(const z of [-247,-300.2])lamp(2.985*s,1.071,z,1.082)
    for(const z of [-262.2,-277.4,-292.6])lamp(3.8*s,1.192,z,.967)
    for(const k of sides){
      put(drum,brasswork,s*3.917,-.574+k*.214,-266,.173,37.99,.173,k<0?brass:tarnish,0,PI/2,0,127)
    }
  }
  const contents=new T.InstancedMesh(disc,m.glow,basins.length)
  const beads=new T.InstancedMesh(kit.garnet,m.glow,drips.length)
  basins.forEach((matrix,i)=>{contents.setMatrixAt(i,matrix);contents.setColorAt(i,ruby)})
  drips.forEach((matrix,i)=>{beads.setMatrixAt(i,matrix);beads.setColorAt(i,ruby)})
  contents.name='Outer Wall · cups'
  beads.name='Outer Wall · blood drops'
  contents.layers.enable(2)
  beads.layers.enable(2)
  scene.add(contents,beads)
  animate.push((_,pos,arena)=>{
    contents.visible=beads.visible=!arena&&!cup.open&&(!pos||Math.hypot(pos.x,pos.y,pos.z+265)<129)
    contents.count=beads.count=contents.visible?basins.length:0
  })
  curb(-247,-300.2,1.991)
  // 36 and 108. Stone rib ends and notched curtains on the north gallery.
  for(const s of sides){
    lamp(s*2.985,1.066,-323)
    lamp(s*2.985,1.066,-353.4,1.163)
    for(const z of [-315.4,-338.2]){
      const x=s<0?-11.4:3.8
      const brace=front(put,x,0,z,-s*PI/2)
      if(s<0||z> -325){
        fluted(brace,0,0,0,.243,11.621,ash,109)
        needle(brace,0,11.421,0,.49,4.376,iron)
        ribbons(brace,0,2.164,.421,1.011,7.409)
      }
    }
  }
  curb(-300.2,-353.4,1.979)
  for(const s of sides){
    const x=s<0?-15.42:7.628
    const p=front(put,x,0,-318.531,-s*PI/2)
    p(kit.plinth,m.stone,0,-31,0,2.512,53.218,2.664,slate,0,0,0,269)
    fluted(p,0,0,2.823,.513,22.414,flint,168)
    for(const k of sides){
      scroll(p,k,0,14.713,3.678,2.682,3.889)
      window(p,1.447*k,5.147,2.633,.692,7.256,k===s)
    }
    needle(p,0,22.149,0,2.675,9.976,iron,287)
  }


  // 109–110. Folded choir stalls flank the moon pavement. Flying arches
  // connect the shorter western and eastern lodges to the portal towers.
  const pavement=-368.6
  curb(-353.4,-361.7,2.173)
  curb(-375.5,-421.772,2.173)
  for(const r of [7.052,6.514,5.829]){
    inlay(rim,0,pavement,r,r,r>6.8?iron:brass,r>6.8?limestone:brasswork,0,.021)
  }
  inlay(disc,0,pavement,5.748,5.748,slate,limestone,0,.013)
  for(let i=0;i<24;i++){
    const a=i*PI/12
    inlay(kit.star,sin(a)*6.061,pavement+cos(a)*6.061,i%3?.13:.284,i%3?.291:.637,gold,brasswork,a,.043,.046)
  }
  for(const s of sides){
    // Inlaid scallops stop at the cut between moving door halves.
    const skin=s<0?kit.leftBatWing:kit.batWing
    inlay(skin,.366*s,pavement,4.382,4.853,iron,brasswork,0,.025,.045)
    inlay(s>0?kit.batHem:kit.leftBatHem,.366*s,pavement,4.382,4.853,brass,brasswork,0,.041,.043)
    inlay(ribs.get(s),s*.366,pavement,4.382,4.853,gold,brasswork,0,.049,.042)
    const tabernacle=front(put,s*20.682,0,-392.115,-s*PI/2)
    const height=s<0?38.116:28.14
    tabernacle(kit.plinth,m.stone,0,-38,0,6.87,height+38,6.343,slate,0,0,0,419)
    for(const y of [0,4.916,16.38,height]){
      tabernacle(kit.plinth,limestone,0,y-.262,0,7.017,.671,6.866,ash,0,0,0,268)
      tabernacle(kit.plinth,brasswork,0,y+.33,0,7.075,.149,6.899,brass,0,0,0,163)
    }
    for(const yaw of [0,-s*PI/2]){
      const porch=front(put,s*20.682,0,-392.115,yaw)
      const z=yaw===0?6.87:6.343
      for(const k of sides){
        fluted(porch,4.083*k,0,z,.61,height+.132,bone,243)
        needle(porch,4.083*k,height+.432,z,.963,7.557,flint)
        scroll(porch,-k,3.914*k,12.82,z+.671,2.782,3.838)
        window(porch,1.614*k,6.127,z,1.123,8.046,k===s)
        window(porch,1.791*k,18.113,z,1.422,height-19.624,k!==s)
      }
      ribbons(porch,0,1.396,z+.485,.84,8.62)
    }
    tabernacle(cupola,limestone,0,height,0,6.637,6.361,6.671,iron,0,0,0,332)
    needle(tabernacle,0,height+6.24,0,1.872,10.531,flint)
    const skyline=front(put,s*20.682,0,-392.115,s*PI*.5)
    for(const y of [3.33,18.746]){
      // Both flying arches rise toward the gate. Reverse the local X
      // on the western return; the outer carving stays on the courtyard side.
      relief(skyline,s,kit.flyer,limestone,0,y,.418,23.611,16.953,1.543,bone,261)
      relief(skyline,s,kit.flyerCap,brasswork,0,y,.472,23.611,16.953,1.657,brass,256)
    }
    for(const z of [-361,-376.2]){
      const x=s*11.342
      const nook=front(put,x,0,z)
      nook(kit.plinth,limestone,0,0,0,.821,.488,.827,ash)
      nook(kit.altar,brasswork,0,.471,0,.866,1.123,.865,tarnish)
      nook(kit.basin,limestone,0,1.752,0,.87,.784,.87,bone)
      nook(kit.garnet,m.glow,0,2.311,0,.193,.922,.171,flame)
      for(let j=0;j<6;j++){
        const a=j*PI/3
        nook(kit.garnet,m.glow,.411*sin(a),2.336,.411*cos(a),.093,.33+.24*Math.abs(cos(a)),.089,amber)
      }
      lanterns.push(V(x,2.82,z))
      layout.block(x,z,.853,.853,2.54).layer=0
    }
    for(const [x,z,k,y] of [[2.985,-383.8,1.271,1.073],[2.985,-399,1.286,1.073],[3.8,-406.6,1.075,1.187],[3.8,-414.2,1.023,1.187]]){
      lamp(s*x,y,z,k)
    }
    for(let i=0;i<3;i++){
      const z=-402.8-7.6*i
      const x=s*8.344
      put(kit.plinth,m.stone,x,-25,z,2.732,27.127,2.832,slate,0,0,0,263)
      put(kit.abacus,limestone,x,1.953,z,3.38,.959,3.283,ash,PI/8,0,0,213)
      put(kit.basin,brasswork,x,2.845,z,2.136,1.781,2.133,brass,0,0,0,161)
      put(kit.garnet,m.glow,x,4.191,z,.476,1.989,.486,s<0?frost:ruby,0,0,0,109)
      for(const v of sides)put(kit.garnet,m.glow,x+.933*v,4.267,z,.277,1.132,.281,amber)
      lanterns.push(V(x,4.796,z))
    }
  }
  inlay(kit.garnet,0,pavement+2.33,.766,4.461,ruby,m.glow,0,.061,.022)
  inlay(kit.moon,0,pavement-3.344,1.742,1.742,gold,brasswork,-.887,.059,.111)
  seal(0,-418,1.613)

  // The two sides of the threshold light independently. A completed link
  // stays silver-blue, in the same order as the west pipes and east cup.
  for(const s of sides){
    const control=s<0?wind:cup
    const flames=signals.get(s)
    flames.name='Outer Wall · '+control.en+' indicators'
    flames.layers.enable(2)
    for(const [i,z] of [-387.6,-407.732,-418].entries()){
      const x=s*1.827
      inlay(disc,x,z,.357,.357,iron,limestone,0,.034)
      inlay(rim,x,z,.34,.34,gold,brasswork,0,.041)
      flames.setMatrixAt(i,new T.Matrix4().makeRotationX(-PI*.5).scale(V(.141,.473,.042)).setPosition(x,.047,z+.268))
    }
    scene.add(flames)
    let lit
    animate.push((_,pos,arena)=>{
      flames.visible=!arena&&(!pos||Math.hypot(pos.x,pos.y,pos.z+401)<106)
      flames.count=flames.visible?4:0
      if(lit===control.open)return
      lit=control.open
      for(let i=0;i<4;i++)flames.setColorAt(i,lit?frost:ruby)
      flames.instanceColor.needsUpdate=true
    })
  }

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
