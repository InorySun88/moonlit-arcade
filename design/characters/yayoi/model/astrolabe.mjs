import * as T from '../../../../dist/vendor/three.js'
import {PI,tau,V,sin,cos,lerp,tube,ellipsoid,join} from '../../../../dist/geometry.js'
import {cast,move,turn,lathe,plate} from './sculta.mjs'
import {axle,gripHeight,ringRadii,home,starAngle} from './motion.js'

const series=(n,f)=>Array.from({length:n},(_,i)=>f(i/n,i))
const brass=(name,color,roughness=.33,metalness=.58)=>new T.MeshStandardMaterial({name,color,roughness,metalness})
const gold=brass('Chased_brass',0xce9b6e),gilt=brass('Rolled_rim',0xf4ce98,.26,.44)
const inset=brass('Blued_steel',0x27223a,.34,.38),blue=brass('Midnight_enamel',0x34294f,.26,.18)
const shadow=brass('Patina',0x8e5334,.45,.37),hide=brass('Grip_leather',0x312848,.74,0)
const purple=brass('Violet_glass',0x9954ad,.18,.16)
purple.emissive.setHex(0x300e3e);purple.vertexColors=true;purple.flatShading=true
const outline=(rx,ry)=>[[0,-ry],[rx,0],[0,ry],[-rx,0]]
const star=(r,n=8)=>series(n*2,(t,i)=>{
  const d=i%2?r*.33:i%4?r*.68:r
  return [d*cos(t*tau),d*sin(t*tau)]
})
// Cut a ridged, two-sided gem. The crown, girdle and pavilion all meet along a closed edge.
export function facet(points,depth){
  const pos=[],color=[]
  for(const s of [-1,1])for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length]
    const inner=([x,y])=>[x*.54,y*.54,depth*s*.69]
    const tri=(x,y,z,v)=>{
      pos.push(...x,...(s===1?y:z),...(s===1?z:y))
      for(const q of [1,.73,.93])color.push(Math.min(1,v*q),Math.min(1,v*q),Math.min(1,v*q))
    }
    tri([...a,0],[...b,0],inner(b),i%2?1:.45)
    tri([...a,0],inner(b),inner(a),i%2?.4:1.34)
    tri(inner(a),inner(b),[0,0,depth*s],i%2?1.5:.7)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.computeVertexNormals()
  return g
}
export function astrolabe(){
  function joint(name,parent,y=0){
    const b=new T.Group()
    b.name=name;b.position.y=y
    parent?.add(b);return b
  }
  const staff=joint('ReverseSand'),groups=new Map(),cy=axle*100,H=gripHeight*100
  const position=move(-32,H,20)
  function put(parent,part,m,g){
    g.deleteAttribute('uv');if(!m.vertexColors)g.deleteAttribute('color')
    const key=part+'_'+m.name
    if(!groups.has(key))groups.set(key,{parent,m,gs:[]})
    groups.get(key).gs.push(g)
  }
  function solid(name,form,m,parent=staff,at=position,flat=false){
    put(parent,name,m,cast(name,form,m,at,flat))
  }
  function trim(parent,points,r,m,loop=false){
    put(parent,parent.name,m,tube(points,r,7,points.length*2,loop))
  }
  const lathed=(name,profile,m)=>solid(name,lathe(profile),m)
  lathed('StaffShaft',[[-84.4,.79],[-83.8,.91],[-54,.98],[-14,1.04],[-10,1.07],[6.3,1.12]],inset)
  lathed('LeatherGrip',[[-9.7,1.12],[-9.3,1.26],[5.1,1.26],[5.74,1.1]],hide)
  for(let i=0;i<8;i++){
    const a=i*PI/4
    trim(staff,[[-84,.84],[-82,.92],[-54,.978],[-16,1.04],[-10,1.06]].map(([y,r])=>[sin(a)*r,y,cos(a)*r]),.062,gold)
    trim(staff,series(19,t=>[sin(a)*1.248,lerp(-9.4,5.72,t),cos(a)*1.248]),.026,blue)
  }
  for(const s of [-1,1]){
    trim(staff,series(121,t=>[1.264*sin(s*t*tau*3),-9.37+15.1*t,1.264*cos(s*t*tau*3)]),.04,s<0?gold:shadow)
  }
  for(const [id,y,r] of [[1,-68,1.1],[2,-31,1.16],[3,-10.4,1.43],[4,6,1.42]]){
    lathed('Collar'+id,[[-.84,.88],[-.79,1.03],[-.61,1.06],[-.48,.96],[-.33,.9],[.3,.9],[.51,.97],[.62,1.07],[.77,1.07],[.88,.87]].map(([h,k])=>[y+h,r*k]),gold)
    for(const d of [-.4,.4])put(staff,'ReverseSand',gilt,new T.TorusGeometry(r*.94,.048,6,32).rotateX(PI/2).translate(0,y+d,0))
  }
  lathed('Ferrule',[[-H,1.08],[-H+.1,1.26],[-H+.45,1.31],[-H+.56,1.1],[-98,1],[-97.8,1.41],[-97.55,1.38],[-97.21,1.03],[-95,.89],[-94.6,1.25],[-94.2,1.22],[-93,.86],[-91,.34]],gold)
  lathed('Socket',[[5.65,1.16],[6.5,1.47],[7.2,.99],[8.98,.53]],gold)
  for(const [name,y,w,h] of [['FootStone',-88.92,2.26,6.06],['CrownStone',10.55,2.65,4.35]]){
    solid(name,plate(outline(w,h),1.8,[outline(w*.68,h*.7)])+move(0,y),gold,staff,position,true)
    put(staff,'Jewels',purple,facet(outline(w*.78,h*.79),1.78).translate(0,y,0))
    for(const s of [-1,1])trim(staff,outline(w*.72,h*.73).map(([x,d])=>[x,y+d,s*.92]),.074,gilt,true)
  }
  // The long cheek has a raised gold lip on each face and a narrowing enamel channel.
  const crescent=(side,t,k=0)=>{
    const a=-1.56+t*(side===1?1.018:3.076)
    const outside=side===1?14.02-1.46*t:15.52+.85*t
    const width=side===1?1.36-.7*t:3.12*Math.pow(Math.max(0,sin(t*PI)),.92)+1.51*(1-t)
    const r=outside-width*k
    return [side*r*cos(a)-side*.33*(1-t),cy+r*sin(a)-.86*(side===1?1-t:0)]
  }
  const contour=(side,start,end,lo,hi)=>{
    const n=side===1?18:49,row=series(n,(u,i)=>lerp(start,end,i/(n-1)))
    return [...row.map(t=>crescent(side,t,lo)),...row.reverse().map(t=>crescent(side,t,hi))]
  }
  solid('Moon',plate(contour(-1,0,.999,0,1),1.33),gold,staff,position,true)
  solid('Cradle',plate(contour(1,0,1,0,1),1.03),gold,staff,position,true)
  const enamel=contour(-1,.067,.926,.095,.887)
  solid('Cloisonne',plate(enamel,1.39),blue,staff,position,true)
  for(const s of [-1,1]){
    for(const k of [0,1])trim(staff,series(63,t=>[...crescent(-1,t,k),s*.65]),.097,gilt)
    const trail=series(18,(t,i)=>[...crescent(-1,.09+t*.83,.48+.29*sin(i*2.2)),s*.708])
    trim(staff,trail,.037,gold)
    for(const [i,p] of trail.entries())put(staff,'ReverseSand',gilt,ellipsoid(...p,i%4?.097:.16,.15,.08,7))
    const [x,y]=crescent(-1,.558,.43)
    put(staff,'ReverseSand',gilt,facet(star(1.1,4),.14).translate(x,y,s*.739))
  }
  // A bifurcated metal neck joins both cheeks to the socket.
  for(const s of [-1,1])for(const d of [-1,1]){
    trim(staff,[[s*.78,6.58,d*.75],[s*1.15,8.11,d*.92],[s*2.64,10.56,d*.92],[s*1.95,12.88,d*.71],[s*3.78,15.56,d*.453]],.198,gilt)
    trim(staff,[[s*.65,-94.7,d*.74],[s*1.46,-91.47,d*.92],[s*2.21,-88.89,d*.92],[s*.57,-83.23,d*.66]],.166,gilt)
  }
  // Two spindle caps support the race without crossing its front slider.
  const base=move(-32,H+cy,20)
  const rim=joint('Outer',staff,axle),mid=joint('Middle',rim),inner=joint('Inner',mid),core=joint('StarCore',inner)
  const slider=joint('IndexStar',rim)
  const midAt=turn(0,home[0]*180/PI),innerAt=turn(home[1]*180/PI)+midAt
  for(const [i,obj] of [rim,mid,inner].entries()){
    const r=ringRadii[i]*100,w=[.34,.27,.244][i],m=i===1?gilt:gold
    const edge=[[-.33,r-w*.66],[-.22,r-w],[.22,r-w],[.33,r-w*.66],[.33,r+w*.66],[.22,r+w],[-.22,r+w],[-.33,r+w*.66],[-.33,r-w*.66]]
    const rot=['',midAt,innerAt][i]
    solid(obj.name+'Band',lathe(edge,96)+turn(90),m,obj,rot+base)
    for(const s of [-1,1])put(obj,obj.name,i===1?gold:gilt,new T.TorusGeometry(r+w*.57,.043,6,96).translate(0,0,s*.328))
  }
  const axlePin=(key,obj,a,b,r,ang,at)=>{
    solid(key,lathe([[a,r*.73],[a+.16,r],[b-.16,r],[b,r*.73]],20)+turn(0,0,ang),gold,obj,at+base)
  }
  // Each pin lies along its child's hinge, so no pin sweeps across another band.
  const [A,B,C]=ringRadii.map(r=>r*100)
  for(const s of [-1,1]){
    const id=s<0?'A':'B'
    axlePin('CrossPin'+id,rim,B+.16,A-.17,.229,s<0?180:0,'')
    axlePin('Trunnion'+id,mid,C+.12,B-.15,.232,s*90,midAt)
    axlePin('CorePin'+id,inner,4.03,C-.14,.19,s<0?180:0,innerAt)
  }
  for(let i=0;i<12;i++){
    const a=tau*i/12,x=(A-.069)*cos(a),y=(A-.069)*sin(a)
    const setting=outline(i%3?.643:.934,i%3?.462:.65)
    for(const s of [-1,1])put(rim,'Marks',gilt,facet(setting,.317).rotateZ(a).translate(x,y,.565*s))
    for(let j=1;j<5;j++){
      const b=a+j*tau/60
      put(rim,'Marks',shadow,new T.BoxGeometry(.31,.063,.077).rotateZ(b).translate(A*cos(b),A*sin(b),.326))
    }
  }
  const ruby=[[0,-4.51],[.99,-1.1],[4.33,0],[.99,1.1],[0,4.51],[-.99,1.1],[-4.33,0],[-.99,-1.1]]
  solid('CoreFrame',plate(ruby,.38),gold,core,innerAt+base,true)
  put(core,'Crystal',purple,facet(ruby,1.88))
  for(const s of [-1,1])trim(core,ruby.map(([x,y])=>[x,y,s*.153]),.064,gilt,true)
  // The guide shoes run inside the band. Their cabochon clears the studs on the front.
  const indexAt=turn(0,0,starAngle*180/PI)+base
  solid('SlideShoe',plate([[-.41,-.49],[.42,-.49],[.42,.49],[-.41,.49]],1.08)+move(A-.76,0,.54),shadow,slider,indexAt,true)
  solid('Cursor',plate(star(2.18),.22)+move(A+.28,0,1.134),gold,slider,indexAt,true)
  put(slider,'Polestar',gilt,facet(star(2.14),.61).translate(A+.28,0,1.235))
  put(slider,'IndexStar',purple,facet(outline(.41,.49),.25).translate(A+.28,0,1.76))
  // Recess the rollers behind the stud track.
  for(const [i,a] of [PI,-.53].entries()){
    const x=cos(a),y=sin(a)
    solid('Roller'+i,lathe([[-.42,.146],[-.256,.187],[-.169,.47],[-.11,.58],[.11,.58],[.169,.47],[.256,.187],[.42,.146]],24)+turn(90)+move(x*(A+.921),cy+y*(A+.921)),gold)
    const len=i?12.44:14.2
    solid('Bearing'+i,lathe([[A+1.07,.31],[A+1.23,.52],[len-.2,.54],[len,.45]],20)+turn(0,0,a*180/PI-90)+move(0,cy),gold)
    put(staff,'ReverseSand',gilt,ellipsoid(x*len,cy+y*len,0,.8,.79,.72))
    put(staff,'ReverseSand',inset,ellipsoid(x*len,cy+y*len,.595,.386,.386,.217))
  }
  for(const [name,{parent,m,gs}] of groups){
    const g=join(gs)
    if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    g.scale(.01,.01,.01)
    const mesh=new T.Mesh(g,m)
    mesh.name=name;parent.add(mesh)
  }
  return staff
}
