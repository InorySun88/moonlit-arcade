import * as T from './vendor/three.js'
import {V,tau,PI,sin,cos,abs,max,lerp,grid,rings,random} from './geometry.js'
import {rosette} from './atelier.js'
import {placeLimb} from './footwork.js'

function millinery(c){
  const {head,add,trail,joint,horn,material,metal,crimson,wine,iris,gem,beads,look}=c
  const hat=joint(head,0,173.2,-.37)
  hat.name='rose hat'
  hat.rotation.set(-.063,-.21,.141)
  const black=material(0x140e21,c.tex.brocade,.061,.66),velour=material(0x4a0720,c.tex.brocade,.12,.53)
  const brim=(u,v,dy=0)=>{
    const a=u*tau,r=7.6+25.7*v
    const turn=3.41*sin(2*a+.2)-3.34*cos(3*a-.37)+.48*sin(11*a+.3)+.21*sin(27*a)
    return [sin(a)*r,-1.73*v+v*v*(turn+1.05)+dy,r*.847*cos(a)]
  }
  for(const m of [velour,black]){
    const under=m===velour
    add(hat,m,grid(102,18,(u,v)=>[...brim(u,v,under?-.32:0),u*4,v],true,under))
  }
  trail(hat,metal,t=>brim(t,.992,-.177),.167,145)
  trail(hat,crimson,t=>brim(t,.964,-.2),.28,136)
  for(let i=0;i<56;i++){
    const u=i/56
    const scallop=t=>brim(u+t/56,.968+.076*sin(t*PI),-.316-.56*sin(t*PI))
    trail(hat,black,scallop,.195,8)
    if(i%3===0)gem(hat,wine,...scallop(.5),.51,1.7)
  }
  const crown=[[0,11.4,10.3,0,0],[4,10.6,9.9,-.5,-.55],[10,9.9,8.4,-1.48,-2],
    [16,7.7,6.8,-2.46,-4.3],[21,6.1,5.04,-3.5,-7.7],[24.5,4.8,3.96,-4.1,-11.6],[26.1,1.2,2,-4.7,-14.1]]
  add(hat,black,rings(crown,66,43,(a,y,w,d,z,x)=>{
    const pleat=.7*sin(a*4+y*.32)*cos(y*.81+a*.63)
    return [x+sin(a)*(w+pleat),y+sin(3*a+y*.17)*.6,z+cos(a)*(d+pleat)]
  }))
  horn(hat,black,[-10,21,-4,4.7],[-15,22,-4.2,4.5],[-18.9,18,-4.9,3.1],[-19,12,-4,1.93],[-17,9.43,-3.6,.014])
  add(hat,wine,rings([[.26,11.6,10.9,0,0],[2.7,11.28,10.72,-.3,-.21],[5.4,11,10,-.459,-1]],52,16))
  for(let j=-3;j<4;j++){
    const a=.495*j-.064,r=4.29-abs(j)*.393
    rosette(hat,[11.09*sin(a)-.52,3.85+.81*cos(j*4.46),11.36*cos(a)],r,[-.497+.139*sin(j),a,.4*j],c)
    for(const s of [-1,1]){
      const x=11.33*sin(a)-.57,z=10.51*cos(a)
      horn(hat,wine,[x,3.21,z-.36,.29],[x+2.08*s,4.21,z-.16,1.21],[x+4.85*s,6.01+.89*cos(j),z-.8,.018])
    }
  }
  for(let k=0;k<2;k++){
    const chain=t=>brim(.586+.169*t,.728,-.541-(4.3+k*3.3)*sin(PI*t))
    beads(hat,metal,chain,.202,29)
    gem(hat,iris,...chain(.5),.62,2)
  }
  if(look.key==='damask')hat.scale.setScalar(.935)
  return hat
}

function thornlight(c){
  const {torso,joint,add,trail,crimson,iris,core}=c
  const magic=joint(torso)
  magic.name='wild roses'
  const rand=random(1991)
  const edge=new T.MeshBasicMaterial({color:new T.Color(3.2,.041,1.43),transparent:true,opacity:.74,
    depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
  const leaves=[]
  for(let i=0;i<4;i++){
    const arc=joint(magic)
    arc.rotation.set(.174*sin(i*4.41),i*1.77,.21*cos(i*2.26))
    const path=(t,w)=>{
      const a=t*4.35,r=.92+.233*i+.173*sin(t*PI*2.3)+w
      return [sin(a)*r,.066+.69*t*t+.073*sin(11*t)+w*.63,cos(a)*r]
    }
    add(arc,edge,grid(4,59,(u,v)=>path(v,(u-.5)*.029*sin(v*PI))))
    trail(arc,edge,t=>path(t,.027*sin(t*34)),.0021,83)
    trail(arc,core,t=>path(t*.56,0),.0021,49)
  }
  const petal=grid(7,7,(u,v)=>{
    const x=u*2-1
    return [.024*x*(.4+.6*sin(v*PI*.72)),.057*v-.009*x*x,.015*(x*x-v*v)]
  })
  for(let i=0;i<21;i++){
    const leaf=joint(magic)
    add(leaf,i%5?crimson:iris,petal.clone())
    leaves.push({leaf,r:.53+rand()*.73,w:rand()*.75+1.39,phase:tau*rand(),lift:rand()})
  }
  return (t,low,stage)=>{
    magic.visible=stage>=2
    if(!magic.visible){magic.scale.setScalar(.001);return}
    magic.position.y=-torso.position.y+.012
    magic.rotation.y=t*(stage===3?1.96:1.28)
    magic.scale.setScalar(.61+.23*low+.23*(stage===3))
    for(const {leaf,r,w,phase,lift} of leaves){
      const a=phase+t*w,h=(lift+t*.47)%1
      leaf.position.set(r*cos(a),2.43*h,r*sin(a))
      leaf.rotation.set(4*a+phase,phase+1.76*a,a*2.31)
      leaf.scale.setScalar(sin(PI*h)**.47)
    }
  }
}

export function briarWitch(c){
  const hat=millinery(c)
  if(c.look.key!=='briar')return
  const {joint,add,material,torso,breast,arms,neck,front,hair,eyes,gem,trail,metal,crimson,wine,core,black,horn}=c
  const lightning=thornlight(c)
  const [free,held]=arms
  const edge=material(0xff538c,null,.19,.27,0xda1461)
  const glow=new T.MeshBasicMaterial({color:new T.Color(3.71,.49,2.26),side:T.DoubleSide})
  const thorn=joint(held.palm,0,-.063,.004)
  thorn.name='rose focus'
  for(const s of [-1,1]){
    horn(thorn,metal,[0,.013,0,.016],[.023*s,-.051,0,.023],[.127*s,-.024,.003,.013],[.163*s,-.052,.003,.002])
    horn(thorn,wine,[0,-.016,0,.014],[.071*s,-.074,.002,.015],[.112*s,-.104,.006,.001])
    trail(thorn,edge,t=>[s*.032*(1-t)*cos(19*t),-.072-.752*t,s*.032*(1-t)*sin(19*t)],.005,48)
  }
  gem(thorn,metal,0,-.036,0,.038,1.89)
  gem(thorn,crimson,0,-.034,.022,.028,1.66)
  gem(thorn,black,0,.046,-.001,.014,8.8)
  gem(thorn,edge,0,.164,0,.017,1.8)
  add(thorn,glow,grid(5,17,(u,v)=>[(u-.5)*.053*(1-v),-.072-.785*v,.012*sin(PI*u)*(1-v)]))
  trail(thorn,core,t=>[.001,-.09-.757*t,.014*(1-t)],.003)
  const pole=V(),goal=V(),rotation=new T.Quaternion(),inv=new T.Quaternion(),angle=new T.Euler()
  const ground=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,-1,0),V(0,0,-1),V(1,0,0)))
  // Work in the body frame so the same gesture follows an enemy at any world scale.
  function reach(chain,point,outward,wrist,f){
    const {arm,elbow,palm}=chain
    shoulder.copy(arm.quaternion);lower.copy(elbow.quaternion);hand.copy(palm.quaternion)
    goal.copy(point).sub(torso.position).applyQuaternion(inv.copy(torso.quaternion).invert())
    goal.sub(breast.position).applyQuaternion(inv.copy(breast.quaternion).invert())
    rotation.copy(inv).multiply(wrist)
    placeLimb(arm,elbow,palm,goal,outward.applyQuaternion(inv),rotation)
    arm.quaternion.slerp(shoulder,1-f)
    elbow.quaternion.slerp(lower,1-f)
    palm.quaternion.slerp(hand,1-f)
  }
  const point=V(),orient=new T.Quaternion()
  const shoulder=new T.Quaternion(),lower=new T.Quaternion(),hand=new T.Quaternion()
  return (t,p,a,h,d,low,stage)=>{
    const breath=.009*sin(2.18*t)
    lightning(t,low,stage)
    const fierce=stage>=2
    hat.rotation.z=.143+.037*sin(t*1.97)+.015*low
    breast.rotation.order='XYZ'
    breast.rotation.y-=.097+.34*p-.6*a
    neck.rotation.y+=.19
    if(fierce){
      breast.rotation.x+=.115
      neck.rotation.x-=.086
      hair.rotation.z-=.19
    }
    thorn.rotation.set(-1.347-.93*p+.728*a,.04,1.32-1.06*a)
    const ready=(1-low)*(1-d)*(1-a)*(1-p)
    if(ready>.001){
      reach(held,point.set(.431,.967+breath,.221),pole.set(.77,.68,-1),orient.setFromEuler(angle.set(-.084,-.47,-.063)),ready)
      thorn.rotation.set(lerp(thorn.rotation.x,-.523,ready),.06,lerp(thorn.rotation.z,.38,ready))
    }
    if(low<.001)return
    rotation.setFromEuler(angle.set(1.232+breath,-.064,.346,'ZXY'))
    breast.quaternion.slerp(rotation,low)
    inv.copy(breast.quaternion).invert()
    rotation.setFromEuler(angle.set(-.048+breath,.125,.198,'ZXY')).premultiply(inv)
    neck.quaternion.slerp(rotation,low)
    hair.rotation.set(lerp(hair.rotation.x,.802+.056*sin(1.86*t),low),
      lerp(hair.rotation.y,.415+.063*sin(t),low),lerp(hair.rotation.z,-.599+.043*cos(t*2.1),low))
    front.rotation.x-=.047*low
    eyes.value.set(2.17*sin(t),-5.27,eyes.value.z*.27)
    reach(free,point.set(-.068,.022,.542),pole.set(-1,.24,-.13),ground,low)
    reach(held,point.set(.503,.456+breath,.53),pole.set(.87,1,-.76),orient.setFromEuler(angle.set(-.369,-.17,.019)),low)
    thorn.rotation.set(lerp(thorn.rotation.x,-.787,low),lerp(thorn.rotation.y,.102,low),lerp(thorn.rotation.z,.222,low))
  }
}
