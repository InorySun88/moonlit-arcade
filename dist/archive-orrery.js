import * as T from './vendor/three.js'
import {PI,tau,sin,cos,grid,join,tube} from './geometry.js'
import {moving,place} from './outer-east.js'

const Z=-133*7.6,Y=132,quarter=PI/2
const gold=0xfcc071,brass=0xb47a42,silver=0xc7d2ea,slate=0x646882
const iris=new T.Color(1.64,.41,4.12),ice=new T.Color(.83,1.67,3.92),amber=new T.Color(2.33,1.16,.37)
const hoop=(r,w,n=72)=>new T.TorusGeometry(r,w,5,n)

// Pendentives turn the square book well into a sixteen-sided lantern.
function lantern({put,kit,m,cube,drum}){
  const turn=tau/16,R=27,apothem=R*cos(turn/2),width=2*R*sin(turn/2)
  const web=grid(16,5,(u,v)=>{
    const a=u*tau,r=34.2/Math.max(Math.abs(sin(a)),Math.abs(cos(a)))
    return [(r*(1-v)+R*v)*sin(a),6*(2*v-v*v),(r*(1-v)+R*v)*cos(a)]
  },true)
  const dome=grid(16,9,(u,v)=>{
    const a=v*quarter
    return [R*sin(tau*u)*cos(a),13*sin(a),R*cos(tau*u)*cos(a)]
  },true)
  const rib=tube(Array.from({length:13},(_,j)=>{
    const a=j*quarter/12
    return [0,12.67*sin(a),26.72*cos(a)]
  }),.39,5,16)
  for(const [skin,h] of [[web,173],[dome,192]])put(skin,m.stone,0,h,Z,1,1,1,slate,0,0,0,210)
  const seams=[]
  for(let i=0;i<16;i++){
    const a=i*turn,b=a+turn/2
    const face=(g,mat,y,r,w,h,d,c)=>put(g,mat,r*sin(b),y,Z+r*cos(b),w,h,d,c,b+PI,0,0,205)
    face(cube,m.edge,179,apothem,width+.26,1,1.62,silver)
    face(cube,m.bronze,179.53,apothem,width+.26,.21,1.81,gold)
    face(cube,m.edge,191.7,apothem,width+.29,1.12,2.23,silver)
    face(kit.spandrel,m.stone,179.42,apothem-.2,width/2.4,11.8,.65,slate)
    face(kit.ogive,m.glass,179.42,apothem-.21,width/2.4,11.8,.13,silver)
    face(kit.tracery,m.edge,179.42,apothem-.6,width/2.4,11.8,.43,slate)
    face(kit.giltRib,m.bronze,179.42,apothem-.91,width/2.4,11.8,.28,gold)
    face(kit.star,m.glow,188.15,apothem-1,.93,1.33,1,i%2?iris:ice)
    put(kit.clusteredPier,m.edge,26.55*sin(a),179,Z+26.55*cos(a),1.02,13,1.02,silver,a,0,0,207)
    put(rib,m.bronze,0,192,Z,1,1,1,gold,a,0,0,213)
    const run=33.75/Math.max(Math.abs(sin(a)),Math.abs(cos(a)))-R
    seams.push(tube([[0,-.35,R+run],[0,4.17,R+run/2],[0,5.67,R]],.45,5,8).rotateY(a))
  }
  put(join(seams),m.edge,0,173,Z,1,1,1,silver,0,0,0,210)
  const rim=hoop(1,.04,16)
  for(const [r,h] of [[21,199.7],[9,203.69],[4,204.23]]){
    put(rim,m.bronze,0,h,Z,r,r,9,gold,0,quarter,0,212)
  }
  put(drum,m.bronze,0,203.7,Z,3.7,1.53,3.7,brass,0,0,0,209)
  put(kit.star,m.glow,0,202.9,Z,3.6,3.6,2,iris,0,quarter,0,209)
}

// All wheels share the same spindle. The gilded index is a solid belt,
// with its scale on both faces so it can also be read from the well floor.
function wheel({scene,m,kit},radius,tilt,yaw,speed,index){
  const band=index===0,metal=[],lights=[]
  if(band){
    const r=radius
    metal.push(new T.LatheGeometry([
      [r-.09,-.74],[r+.09,-.74],[r+.09,.74],[r-.09,.74],[r-.09,-.74]
    ].map(p=>new T.Vector2(...p)),96).rotateX(quarter))
    for(const s of [-1,1])metal.push(hoop(r,.16,96).translate(0,0,s*.74))
    for(let i=0;i<120;i++){
      const mark=new T.BoxGeometry(i%5?.085:.21,.31,i%5?.49:1.26)
      lights.push(mark.translate(0,r,i%5?.31:0).rotateZ(tau*i/120))
    }
  }else metal.push(hoop(radius,index===1?.175:.121))
  for(let i=0;i<12;i++){
    const a=tau*i/12
    if(i%4){
      metal.push(kit.star.clone().scale(.84,1.22,4).translate(0,radius,0).rotateZ(a))
      continue
    }
    const size=band?1.39:index===1?1.12:.79
    for(const axis of [0,quarter])metal.push(hoop(size,.135,20).rotateY(axis).translate(0,radius,0).rotateZ(a))
    for(const s of [-1,1]){
      metal.push(new T.ConeGeometry(.61*size,1.76,8).rotateZ(-s*quarter).translate(s*(size+.69),radius,0).rotateZ(a))
    }
    lights.push(new T.IcosahedronGeometry(size*.94,1).translate(0,radius,0).rotateZ(a))
    for(const s of [-1,1])metal.push(kit.star.clone().scale(.6*size,.79*size,3).translate(0,radius,s*size*.9).rotateZ(a))
  }
  const frame=moving(scene,join(metal),m.bronze,gold,'armillary rim')
  const gems=moving(scene,join(lights),m.glow,index===2?ice:iris,'sidereal scale')
  const M=new T.Matrix4(),rotation=new T.Euler(0,0,0,'YXZ')
  return (t,visible)=>{
    frame.visible=gems.visible=visible
    if(!visible)return
    rotation.set(tilt,yaw+t*speed,t*speed*1.64+index,'YXZ')
    M.makeRotationFromEuler(rotation).setPosition(0,Y,Z)
    place(frame,M)
    place(gems,M)
  }
}

export function buildOrrery(parts){
  const {put,m,kit,drum,stage}=parts
  lantern(parts)
  const at=(g,mat,h,w,l,c,r=0)=>put(g,mat,0,h,Z,w,l,w,c,r,0,0,196)
  const link=hoop(.71,.16,12)
  for(let i=0;i<27;i++)at(link,m.bronze,158.9+1.64*i,1,1.63,brass,i*quarter+.31)
  at(drum,m.bronze,132,.155,52,gold)
  const rails=[hoop(24.4,.24,96)],studs=[]
  for(let i=1;i<24;i++){
    if(i===12)continue
    const a=i*PI/12,s=i%3?.48:1
    rails.push(kit.star.clone().scale(2*s,.58*s,8*s).translate(0,24.4,0).rotateZ(a))
    studs.push(new T.OctahedronGeometry(.48*s).scale(1.58,1,1).translate(0,24.4,0).rotateZ(a))
  }
  const frame=join(rails),inlay=join(studs)
  for(const r of [.31,quarter+.31]){
    at(frame,m.bronze,Y,1,1,gold,r)
    at(inlay,m.glow,Y,1,1,amber,r)
  }
  for(const s of [-1,1]){
    for(const [h,w,l] of [[24.4,1.55,.83],[25.1,1,.44],[25.88,.54,1.22]]){
      at(drum,m.bronze,Y+s*h,w,l,gold)
    }
    for(let i=0;i<2;i++){
      const a=.31+i*quarter
      put(kit.star,m.bronze,0,Y+s*24.4,Z,3.34,3.13,6,gold,a,0,0,196)
      put(kit.star,m.glow,0,Y+s*24.4,Z,1.23,2.02,11,amber,a,0,0,196)
    }
  }
  // Eight alternating facets and a brass cage around the plumb bob.
  const face=grid(1,2,(u,v)=>{
    const a=u*PI/4,r=v===.5?1.68:.04
    return [r*sin(a),v===.5?3.66:5.73*v,r*cos(a)]
  })
  const cage=tube([[0,0,.04],[0,3.66,1.68],[0,5.73,.04]],.083,5,2)
  const facets=[iris,ice,new T.Color(.65,.08,1.48),iris]
  for(let i=0;i<8;i++){
    at(face,m.glow,100,1,1,facets[i%4],i*PI/4)
    at(cage,m.bronze,100,1,1,gold,i*PI/4)
  }
  const waist=hoop(1.68,.11,8)
  put(waist,m.bronze,0,103.66,Z,1,1,1,gold,0,quarter,0,196)
  const nucleus=new T.OctahedronGeometry(),white=new T.Color(4,2.37,6.41)
  at(nucleus,m.bronze,100,.47,.79,gold)
  at(nucleus,m.glow,Y,1.96,1.96,iris)
  for(let i=0;i<4;i++){
    const a=i*PI/4
    put(nucleus,m.glow,0,Y,Z,6.83,.29,.31,ice,a,0,0,196)
    put(kit.star,m.glow,0,Y,Z,3.41,6.84,2,white,a,0,0,196)
  }
  const halo=hoop(5.32,.101,48)
  for(let i=0;i<3;i++)put(halo,m.glow,0,Y,Z,1,1,1,amber,i*tau/3,.43,0,196)
  const wheels=[wheel(parts,22.3,1.09,1.18,.061,0),wheel(parts,17.9,.46,-.82,-.104,1),wheel(parts,11.4,2.07,.17,.149,2)]
  let time=0
  return (dt,pos)=>{
    time+=dt
    const visible=!stage.value&&Math.hypot(pos.x,pos.z-Z,pos.y-Y)<190
    for(const turn of wheels)turn(time,visible)
  }
}
