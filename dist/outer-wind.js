import * as T from './vendor/three.js'
import {V,PI,cos,sin,clamp,grid,join,tube,fade} from './geometry.js'

const sides=[-1,1],stone=0xbeb7aa,chalk=0xf0dfbf,ash=0x777787,lead=0x343545
const enamel=0x2f4655,brass=0xce8d4c,gold=0xffd794,iron=0x584953,black=0x211e2d

// Cross-sections run from the neck to the hooked tip. Both halves close
// against the same seam. The lower lip and the tongue share its hinge.
function bill(upper){
  const sections=upper?[
    [-1.55,.012,.28,.02],[-1.33,.73,.11,.912],[-.74,1.052,.054,1.242],
    [-.156,1.111,0,1.132],[.57,.937,0,1.016],[1.434,.661,.057,.911],
    [2.016,.379,.057,.71],[2.342,.201,-.02,.46],[2.572,.044,-.34,.312],[2.591,.006,-.365,.018]
  ]:[
    [-.492,.12,-.18,.079],[-.219,.962,-.193,.615],[.51,.896,-.156,.586],
    [1.063,.72,-.113,.558],[1.42,.565,-.074,.442],[1.926,.328,-.066,.232],
    [2.23,.119,-.074,.123],[2.34,.023,-.061,.018]
  ]
  const profile=[[-1,0],[-.954,.359],[-.728,.766],[-.377,.947],[0,1.037],
    [.377,.947],[.728,.766],[.954,.359],[1,0],[.718,-.046],[0,-.083],[-.718,-.046],[-1,0]]
  const casting=grid(12,sections.length-1,(u,v)=>{
    const [z,w,y,h]=sections[Math.round(v*(sections.length-1))]
    const [offset,lift]=profile[Math.round(u*12)]
    return [w*offset,y+lift*h*(upper?1:-1),z]
  },true,upper)
  const trim=sides.map(s=>tube(sections.slice(1,-1).map(([z,w,y,h])=>[w*s,y+h*(upper?.098:-.094),z]),.048,6,12))
  trim.push(tube(sections.slice(upper?1:2,-1).map(([z,,y,h])=>[0,y+h*(upper?1.036:-1.032),z]),.057,6,13))
  return [casting,join(trim)]
}

export function windOrgan({scene,layout,put,m,kit,disc,drum,cube,cap,lanterns,stage}){
  const wind=layout.curtain.wind,{x:X,h:Y,z:Z}=wind.trigger
  const metal=m.bronze,shaft=-31.72,step=2.58
  const [upper,crest]=bill(true),[lower,lip]=bill(false)
  const wire=new T.CylinderGeometry(1,1,1,7)
  const p=(g,mat,x,y,z,w,h,d,c,range=126,r=0,rx=0,rz=0)=>
    put(g===drum&&w<.16?wire:g,mat,X+x,Y+y,Z+z,w,h,d,c,r,rx,rz,range)
  const torches=new T.Color(4.3,1.54,.35)
  // Cantilevered mounting: the walking area ends at the parapet 19 m
  // north of the valve. No flue, strut or landing intrudes on it.
  p(cube,m.stone,0,-47,shaft,17.52,92,8.32,ash,682)
  p(cube,m.stone,0,-2.77,shaft+1.56,22.4,6.91,8.94,stone,510)
  for(const s of sides){
    const x=s*8.74
    p(kit.cornerShaft,m.stone,x,-125,shaft,3.7,125,3.7,ash,650,PI/8)
    p(kit.abacus,m.edge,x,-.535,shaft,4.24,1.18,4.24,chalk,342,PI/8)
    p(kit.counterfort,m.stone,x,-106,shaft+2.34,2.59,104.881,3.996,stone,513)
    p(kit.cornerShaft,m.edge,x,0,shaft,1.334,3.11,1.334,stone,212,PI/8)
    for(const k of [0,2.635]){
      p(kit.abacus,metal,x,k,shaft,1.612,.563,1.612,brass,146,PI/8)
    }
    p(kit.pinnacle,m.edge,x,3.15,shaft,1.872,6.192,1.872,lead,388,PI/8)
    p(kit.spire,metal,x,9.13,shaft,.857,.761,.857,gold,213)
    for(const front of sides){
      const z=shaft+front*2.183,r=front<0?PI:0
      p(kit.volute,m.edge,x-s*2.013,.625,z,4.664,5.444,1.8,chalk,328,r+(s<0?PI:0))
      p(kit.scrollFillet,metal,x-s*2.013,.625,z+s*.18,4.664,5.444,.212,brass,124,r+(s<0?PI:0))
    }
    for(let i=0;i<4;i++){
      const a=-s*(.19+i*.17),u=x+s*(.73+.487*i)
      p(s<0?kit.leftPinion:kit.pinion,m.edge,u,1.042,shaft-.392-i*.17,1.262,6.96-i*.747,1.948,stone,303,0,0,a)
      p(s<0?kit.leftRachis:kit.rachis,metal,u,1.042,shaft-.269-i*.17,1.262,6.96-i*.747,1.948,gold,139,0,0,a)
    }
    p(kit.volute,m.edge,6.37*s,.41,shaft+2.6,3.891,4.442,1.445,stone,208,s>0?0:PI)
    p(kit.scrollFillet,metal,6.37*s,.41,shaft+2.6+.069*s,3.891,4.442,.087,gold,118,s>0?0:PI)
  }
  for(const y of [-5.83,-4.836,.3,.71]){
    p(cube,m.edge,0,y,shaft+1.91,22.94,.392,9.644,chalk,287)
    p(cube,metal,0,y-.197,shaft+6.382,22.47,.177,.972,brass,161)
  }
  const sockets=[]
  const trunk=tube([[0,3.75,1.41],[0,3.08,2.36],[0,2.94,4.68],[0,2.06,5.15]],.269,10,12)
  const pipes=tube([[0,-1.92,5.391],[0,-1.3,6.64],[0,-1.924,8.18],[0,-.75,11.11],[0,-.94,12.94]],.377,10,18)
  for(let i=0;i<5;i++){
    const j=i-2,x=j*step,h=[10.133,12.482,15.261,13.237,10.796][i],z=shaft+Math.abs(j)*.23
    const r=j*.08
    sockets.push({x:X+x,y:Y+h,z:Z+z,r})
    p(kit.clusteredPier,m.stone,x,.712,z,1.218,h-.728,1.249,stone,465)
    p(drum,metal,x,(h+2.6)*.5,z,1.026,h-2.5,1.026,lead,369,PI/10)
    for(let k=-2;k<=2;k++){
      const a=k*.572
      p(drum,metal,x+sin(a)*.917,(h+2.15)*.5,z+.941*cos(a),.153,h-2.51,.153,k?brass:gold,152)
    }
    for(const y of [2.193,3.286,h-1.964,h-.792]){
      p(kit.ferrule,metal,x,y,z,1.201,.342,1.198,brass,176)
      p(drum,metal,x,y+.211,z,1.143,.109,1.159,gold)
    }
    p(kit.abacus,m.edge,x,.58,z,1.356,.96,1.44,stone,285,PI/8)
    p(kit.abacus,metal,x,1.412,z,1.232,.324,1.316,gold,150,PI/8)
    p(kit.slit,m.plain,x,3.51,z+1.103,.636,h-5.577,.436,black,204)
    p(kit.archivolt,metal,x,3.51,z+1.163,.673,h-5.549,.266,gold,146)
    p(kit.giltRib,metal,x,3.51,z+1.204,.537,h-6.039,.274,brass,104)
    p(kit.sun,metal,x,h-3.515,z+1.291,.331,.628,.303,gold)
    for(const k of [-1,0,1]){
      const length=h-7.178-Math.abs(k)*1.084
      p(drum,metal,x+k*.304,3.2+length*.5,z+1.276,.115,length,.115,k?brass:gold,141)
      p(kit.ferrule,metal,x+k*.304,length+3.191,z+1.276,.162,.157,.165,gold,87)
      p(cap,metal,x+k*.304,length+3.599,z+1.276,.164,.742,.165,stone,75)
    }
    p(trunk,metal,x,0,z,1,1,1,brass,131)
    p(pipes,metal,x,0,shaft,1,1,1,brass,182)
    for(const v of [2.848,3.218,4.251,4.54]){
      p(kit.ferrule,metal,x,3.062,z+v,.357,.142,.357,gold,119,0,PI/2)
    }
    p(kit.spandrel,m.stone,x,.85,shaft+5.65,1.086,2.307,1.533,ash,289)
    p(kit.ogive,m.plain,x,.866,shaft+5.461,1.077,2.289,1.089,lead,191)
    p(kit.archivolt,m.edge,x,.82,shaft+5.951,1.116,2.462,.87,chalk,207)
    p(kit.giltRib,metal,x,.86,shaft+6.029,1.118,2.488,.144,gold,140)
    for(const s of sides){
      const a=s*(h*.016+.054)
      p(kit.grilleSpike,metal,x+s*.81,3.128,shaft+5.628,1.241,3.03,1.241,brass,122,0,0,PI)
      p(kit.volute,metal,x+s*.12,2.247,shaft+6.234,.634,.519,.185,brass,97,s===1?0:PI)
      p(kit.grilleSpike,metal,x+s*1.244,.754,shaft+5.832,1.005,4.84,1.232,gold,113)
      for(let k=0;k<3;k++){
        const u=x+s*(.62+.128*k),y=h-.26-.86*k
        p(s<0?kit.leftPinion:kit.pinion,metal,u,y,z-.44,.43,2.447,.84,brass,159,PI,0,0,-a)
        p(s<0?kit.leftRachis:kit.rachis,metal,u,y,z-.313,.46,2.449,.84,gold,123,PI,0,0,-a)
      }
      const u=x+s*.802,z1=z+.746
      p(kit.dialRim,metal,u,h+.526,z1,.289,.263,.875,gold,151,s*1.09)
      p(kit.garnet,m.glow,u,h+.316,z1,.207,.441,.22,torches,140,s*1.09)
      p(drum,metal,x+s*1.05,h-.143,z,.183,.476,.183,gold,126,0,0,PI/2)
    }
    p(kit.pinnacle,metal,x,h+.79,z-.69,.657,1.974,.647,enamel,318,PI/8)
    p(kit.sun,metal,x,h+2.501,z-.669,.326,.761,.549,gold,193)
    p(upper,metal,x,h,z,1,1,1,enamel,484,r)
    p(crest,metal,x,h,z,1,1,1,gold,259,r)
    // A corbel and a suspended drop mark each aperture in the lower register.
    p(kit.pinnacle,metal,x,-.49,shaft+6.731,.314,.895,.312,gold,155,0,0,PI)
    p(drum,metal,x,2.211,shaft+6.1,.045,1.598,.045,gold)
    p(kit.eyelet,metal,x,2.317,shaft+6.126,.831,.831,.926,brass)
    p(kit.garnet,metal,x,1.306,shaft+6.193,.316,.892,.244,brass)
    p(kit.garnet,metal,x,.977,shaft+6.17,.177,.326,.186,gold)
    p(kit.grilleSpike,metal,x,1.083,shaft+6.17,.64,1.11,.631,gold,81,0,0,PI)
  }
  // Five copper guides fan out from the floor valve. The control frames
  // sit between paths, off both centre lines and off the east bridge axis.
  const stop=2.02,axle=-2.19
  p(disc,m.edge,0,.012,0,2.92,2.92,1,enamel,91,0,-PI/2)
  for(const r of [1.35,2.31,2.876])p(kit.dialRim,metal,0,.026,0,r,r,.118,gold,78,0,-PI/2)
  for(let i=0;i<24;i++){
    const a=i*PI/12
    p(cube,metal,1.829*sin(a),.037,1.829*cos(a),.102,.044,i%3?.303:.784,brass,63,a)
  }
  p(kit.moon,metal,0,.053,0,1.09,1.09,.089,gold,54,0,-PI/2)
  for(let i=-2;i<=2;i++){
    const start=i*.388,end=i*step,len=Math.hypot(end-start,16.133),a=-Math.atan2(end-start,16.133)
    p(cube,metal,(start+end)/2,.026,-10.698,.118,.028,len,brass,93,a)
    for(const t of [.28,.73]){
      p(kit.sun,metal,start+t*(end-start),.049,-2.632-t*16.133,.237,.769,.109,gold,86,a,-PI/2)
    }
  }
  for(const s of sides){
    const x=s*stop
    layout.block(X+x,Z+axle,.567,.547,1.72).layer=Y
    p(kit.plinth,m.stone,x,0,axle,.546,.22,.533,stone,84)
    p(kit.abacus,metal,x,.17,axle,.472,.241,.46,brass,77,PI/8)
    p(kit.clusteredPier,m.edge,x,.35,axle,.226,.932,.265,stone,82)
    p(kit.ferrule,metal,x,1.13,axle,.359,.181,.33,brass,66)
    p(kit.windlass,metal,x,1.271,axle,.686,.686,.591,iron,79)
    for(const k of sides)p(kit.grilleSpike,metal,x+k*.338,1.004,axle,.617,1.488,.68,gold,62)
    for(const d of [4.55,8.293]){
      const v=-d+axle
      p(cube,m.edge,s*19.201,-.276,v,1.321,.568,1.164,stone,115)
      p(kit.cornerShaft,m.edge,s*19.237,0,v,.335,1.181,.371,stone,95)
      p(kit.ferrule,metal,s*19.237,1.11,v,.446,.208,.436,gold,78)
      p(kit.garnet,m.glow,s*19.237,1.267,v,.189,.674,.189,torches,94)
      lanterns.push(V(X+s*19.237,Y+1.53,Z+v))
    }
  }

  const pose=new T.Object3D()
  function moving(g,material,color,count,name){
    const row=new T.InstancedMesh(g,material,count)
    row.name='Wind pipes / '+name
    row.layers.enable(2)
    row.boundingSphere=new T.Sphere(V(X,Y+8,Z-14),21)
    row.instanceMatrix.setUsage(T.DynamicDrawUsage)
    const c=new T.Color(color)
    for(let i=0;i<count;i++)row.setColorAt(i,c)
    scene.add(row)
    return row
  }
  const jaws=moving(lower,metal,iron,5,'mandibles')
  const rims=moving(lip,metal,gold,5,'lower fillets')
  const reeds=moving(kit.jewel,m.glow,brass,5,'reeds')
  const drops=moving(kit.jewel,m.glow,gold,5,'pressure lamps')
  const teeth=moving(kit.ratchet,metal,gold,2,'valves')
  const levers=moving(cube,metal,brass,2,'levers')
  const grips=moving(kit.ferrule,metal,gold,2,'handles')
  const parts=[jaws,rims,reeds,drops,teeth,levers,grips]
  const hot=new T.Color(1.39,.116,.071),off=new T.Color(.21,1.31,1.7),light=new T.Color()
  const set=(o,i,x,y,z,w,h,d,rx=0,r=0,rz=0)=>{
    pose.position.set(x,y,z)
    pose.rotation.set(rx,r,rz,'YXZ')
    pose.scale.set(w,h,d)
    pose.updateMatrix()
    o.setMatrixAt(i,pose.matrix)
  }
  let shut=+wind.open,last=-1
  function update(dt,pos){
    const visible=!stage?.value&&(!pos||(pos.x-X)**2+(pos.z-Z-shaft)**2+(pos.y-Y)**2<420**2)
    for(const o of parts)o.visible=visible
    if(!visible){
      // A battle or a warp can interrupt the closing animation. Rebuild
      // the matrices once on return, even when the phase has not advanced.
      shut=+wind.open
      last=-1
      return
    }
    if(shut===+wind.open&&last===(wind.open?-2:wind.phase))return
    shut=clamp(shut+dt*(wind.open?.81:-.81))
    last=wind.open?-2:wind.phase
    for(let i=0;i<5;i++){
      const {x,y,z,r}=sockets[i],v=fade(shut,i*.079,.684+i*.079)
      const blow=fade(wind.phase,4.2,5.82)*(1-v)
      const a=.593*(1-v)+blow*.209
      set(jaws,i,x,y,z,1,1,1,a,r)
      rims.setMatrixAt(i,pose.matrix)
      set(reeds,i,x+1.344*sin(r),y-.389,z+1.344*cos(r),.272,.296,.471,.244,r)
      set(drops,i,x,Y+1.77,Z+shaft+6.339,.219,.322,.139)
      light.copy(hot).multiplyScalar(.7+blow*2).lerp(off,v)
      drops.setColorAt(i,light)
      reeds.setColorAt(i,light.multiplyScalar(1-v))
    }
    for(let k=0;k<2;k++){
      const s=sides[k],a=s*(.76-1.536*shut),x=X+s*stop,z=Z+axle
      set(teeth,k,x,Y+1.264,z+.254,1.27,1.27,.922,0,0,a)
      set(levers,k,x-.351*sin(a),Y+1.264+.351*cos(a),z+.329,.122,.776,.123,0,0,a)
      set(grips,k,x-.715*sin(a),Y+1.264+.715*cos(a),z+.40,.119,.253,.119,PI/2)
    }
    for(const o of parts)o.instanceMatrix.needsUpdate=true
    drops.instanceColor.needsUpdate=reeds.instanceColor.needsUpdate=true
  }
  update(0)
  return update
}
