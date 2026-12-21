import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,grid,join,tube,fade,clamp} from './geometry.js'
import {moving,place} from './outer-east.js'
import {east,north,sites} from './crypt-plan.js'
import {rise} from './tower.js'

const sides=[-1,1],quarter=PI/2
const X=east*7.6,H=-sites[0].b*rise,Z=j=>-(north+j)*7.6
const night=0x242939,ash=0x65738b,pearl=0xd1e2ef,gold=0xffc670,brass=0xb57b42
const mint=new T.Color(.13,2.1,1.37),ice=new T.Color(.31,.85,1.65)

// Four chains take the shoulders of the coffin to the piers of the crossing.
// The separate coronet descends on release, leaving the stone body supported.
function regalia({scene,m,kit,put,layout,stage}){
  const z=Z(12)
  const shell=new T.Shape([[0,-13],[-5,-8],[-8,7],[0,13],[8,7],[5,-8]].map(p=>new T.Vector2(...p)))
  const body=new T.ExtrudeGeometry(shell,{depth:5,bevelThickness:.56,bevelSize:.46,bevelSegments:1}).translate(0,0,-2.5)
  const p=(g,mat,x,y,d,w,h,b,c,r=0,rx=0,rz=0)=>put(g,mat,X+x,H+y,z+d,w,h,b,c,r,rx,rz,187)
  p(body,m.edge,0,23,0,1,1,1,night)
  p(body,m.bronze,0,23,0,.975,.973,1.042,gold)
  p(body,m.edge,0,23,0,.91,.937,1.101,night)
  p(body,m.bronze,0,23,0,.807,.871,1.147,brass)
  p(body,m.edge,0,23,0,.78,.854,1.168,0x32435b)
  const chain=new T.TorusGeometry(.51,.136,5,10).scale(1,1.65,1)
  const crossLink=chain.clone().rotateY(quarter)
  const shard=new T.OctahedronGeometry()
  for(const s of sides){
    const r=s>0?0:PI
    const face=(g,mat,x,y,d,w,h,b,c,turn=0)=>p(g,mat,x*s,y,d*s,w,h,b,c,r,0,turn)
    face(kit.ogive,m.plain,0,17,3.67,3.48,15.2,.27,night)
    face(kit.archivolt,m.bronze,0,17,3.84,3.48,15.2,.55,gold)
    face(kit.crownMark,m.bronze,0,16.27,4,1.66,1.85,.52,gold)
    face(kit.sun,m.bronze,0,26.55,4,3.27,3.56,.45,gold)
    face(kit.garnet,m.glow,0,25.4,4.32,.67,2.65,.66,ice)
    face(kit.wineDrop,m.glow,0,19.63,4.29,1.19,5.57,1.41,mint)
    face(kit.star,m.bronze,0,21.43,5.91,.71,1.32,.65,gold)
    // Seven dynastic studs on each face stay above the moving crown.
    for(let i=-3;i<=3;i++){
      const y=13.26+Math.abs(i)*1.328,u=i*1.128
      face(kit.dialRim,m.bronze,u,y,3.729,.491,.491,1.69,gold)
      face(kit.star,m.bronze,u,y,3.827,.431,.451,.392,pearl)
      face(shard,m.glow,u,y,3.941,.136,.229,.144,ice)
    }
    face(kit.moon,m.bronze,0,29.86,4.009,1.18,1.153,1.73,gold,-.76)
    for(const t of sides){
      for(let k=0;k<4;k++){
        face(t>0?kit.pinion:kit.leftPinion,m.bronze,t*(1.4+.55*k),20.9+k*1.24,4.05-k*.13,
          2.49,3.56-k*.32,.82,k%2?brass:gold)
      }
      face(shard,m.glow,t*5.54,27.99,3.68,.23,2.24,.19,mint)
      const a=V(7.2*t,30,2*s),end=V(19*t,33.4,26.6*s)
      const axis=end.clone().sub(a),count=Math.ceil(axis.length()/1.54)
      const yaw=Math.atan2(axis.x,axis.z),tilt=Math.atan2(Math.hypot(axis.x,axis.z),axis.y)
      for(let i=0;i<=count;i++){
        const v=a.clone().lerp(end,i/count)
        p(i%2?chain:crossLink,m.bronze,v.x,v.y,v.z,1,1,1,gold,yaw,tilt)
      }
      p(kit.clusteredPier,m.edge,end.x,29.3,end.z,1.29,5.41,1.29,ash)
      p(kit.abacus,m.bronze,end.x,32.7,end.z,1.74,1.57,1.74,brass)
      p(kit.abacus,m.bronze,a.x,29.29,a.z,1.54,1.39,1.54,gold)
    }
  }

  const metal=[],gems=[]
  for(const y of [0,.38,1.44])metal.push(new T.TorusGeometry(9,.21,6,48).rotateX(quarter).translate(0,y,0))
  for(let i=0;i<16;i++){
    const angle=i*tau/16,len=i%2?2.76:4.12
    metal.push(kit.archivolt.clone().scale(1.73,2.37,.25).translate(0,-2.31,8.97).rotateY(angle+PI/16))
    metal.push(kit.grilleSpike.clone().scale(2.41,len/.52,2.41).rotateZ(PI).translate(0,.38,9).rotateY(angle))
    metal.push(kit.sun.clone().scale(.87,.86,2).translate(0,.93,9.24).rotateY(angle))
    gems.push(shard.clone().scale(.38,.67,.37).translate(0,.92,9.45).rotateY(angle))
    gems.push(shard.clone().scale(.23,.6,.25).translate(0,.39-len,9).rotateY(angle))
  }
  const crown=moving(scene,join(metal),m.bronze,gold,'王椁倒冠')
  const jewels=moving(scene,join(gems),m.glow,mint,'倒冠泪石')
  const matrix=new T.Matrix4(),device=layout.survey.devices[0]
  let angle=0,lower=+device.open
  return (dt,pos)=>{
    const near=!stage.value&&Math.hypot(pos.x-X,pos.z-z,pos.y-H)<180
    crown.visible=jewels.visible=near
    lower=near&&dt?clamp(lower+(device.open?1:-1)*dt*.68):+device.open
    if(!near)return
    const progress=fade(lower,0,1)
    angle+=dt*.19*(1-progress)
    matrix.makeRotationY(angle).setPosition(X,H+16.8-5.8*progress,z)
    place(crown,matrix)
    place(jewels,matrix)
  }
}

// The main vault and the two aisles share the same spring line and ribs.
function crossing({put,box,kit,m,layout}){
  const arches=[-.5,2.5,5.5,8.5,15.5,18.5,20.5,22.5]
  const top=t=>Math.sqrt(1-Math.abs(t)*(.42+Math.abs(t)*.58))
  const web=grid(14,14,(u,v)=>{
    const x=u*2-1,z=v*2-1
    return [x,18*top(Math.min(Math.abs(x),Math.abs(z))),z]
  })
  const rib=tube(Array.from({length:21},(_,i)=>{
    const t=sin((i-10)*PI/20)
    return [t,17.89*top(t),0]
  }),.021,5,24)
  for(const [n,j] of arches.entries()){
    const z=Z(j),half=(z-Z(arches[n+1]??j))/2
    for(const s of [-1,0,1]){
      const x=X+s*34.2,w=s?15.2:19
      put(rib,m.edge,x,H+30,z,w,1,w,pearl,0,0,0,195)
      if(!half)continue
      put(web,m.stone,x,H+30,z-half,w,1,half,ash,0,0,0,210)
      const length=Math.hypot(w,half)
      for(const t of sides)put(rib,m.edge,x,H+30,z-half,length,1,length,pearl,t*Math.atan2(half,w),0,0,172)
      put(kit.abacus,m.bronze,x,H+46.61,z-half,1.64,1.56,1.64,gold,0,0,0,149)
      put(kit.garnet,m.glow,x,H+44.94,z-half,.46,2,.46,ice,0,0,0,141)
    }
    for(const s of sides){
      const x=X+s*19,r=-s*quarter
      layout.block(x,z,2.37,2.37,31).layer=H
      put(kit.clusteredPier,m.edge,x,H,z,2.04,30,2.04,pearl,0,0,0,189)
      for(const y of [0,5.8,20.2,28.4]){
        put(kit.abacus,m.edge,x,H+y,z,2.32,1.6,2.32,ash,0,0,0,162)
        put(kit.abacus,m.bronze,x,H+y+1.24,z,2.36,.26,2.36,gold,0,0,0,124)
      }
      for(const t of sides)box(x-1.7*s,H+14.46,z+t*.93,.26,12.9,.23,m.bronze,gold,0,108)
      put(kit.pennon,m.plain,x-s*2.09,H+8,z,1.34,12.2,1.16,0x681932,r,0,0,125)
      put(kit.crownMark,m.bronze,x-s*2.29,H+18,z,1,3.27,.1,gold,r,0,PI,103)
      put(kit.garnet,m.glow,x-s*2.29,H+11,z,.23,4.6,.19,mint,r,0,0,104)
      if(!half)continue
      const arc=(g,mat,d,b,c)=>put(g,mat,x-s*d,H+29.51,z-half,half,17.76,b,c,r,0,0,181)
      arc(kit.archivolt,m.edge,.66,1.53,pearl)
      arc(kit.giltRib,m.bronze,.88,.15,gold)
    }
  }
}

function procession({put,box,kit,m,layout,ring,disc,lanterns}){
  const jewel=new T.CylinderGeometry(.24,.25,1.09,6)
  const lampCage=join(Array.from({length:6},(_,i)=>new T.BoxGeometry(.035,1.26,.042).translate(0,0,.28).rotateY(i*tau/6)))
  const lid=new T.CylinderGeometry(.8,1,.49,4).rotateY(PI/4).scale(1.29,1,2.84)
  for(const s of sides){
    // Each tomb fits inside the four-way junction between neighbouring paths.
    for(const j of [1.5,3.5,5.5,7.5,9.5,14.5,16.5,18.5,20.5]){
      const x=X+s*11.4,z=Z(j)
      layout.block(x,z,1.19,2.36,2.92).layer=H
      for(const [y,w,h,d,mat,c] of [[.18,2.36,.36,4.69,m.edge,ash],[.44,2.13,.18,4.49,m.bronze,gold],
        [1.11,1.91,1.18,4.17,m.edge,pearl],[1.74,2.18,.16,4.47,m.bronze,brass],[1.97,2.12,.31,4.36,m.edge,pearl]]){
        box(x,H+y,z,w,h,d,mat,c,0,122)
      }
      put(lid,m.edge,x,H+2.36,z,1,1,1,pearl,0,0,0,108)
      put(kit.crownMark,m.bronze,x,H+2.65,z-.51,.62,1.31,.12,gold,0,-quarter,PI,57)
      for(const t of sides){
        put(kit.escutcheon,m.plain,x,H+1.51,z+2.13*t,.49,.88,.06,night,t>0?0:PI,0,PI,69)
        put(kit.star,m.bronze,x,H+1.09,z+2.18*t,.29,.43,.26,gold,t>0?0:PI,0,0,65)
        for(let k=-1;k<=1;k++){
          put(kit.ogive,m.plain,x+t*.97,H+.57,z+k*1.22,.45,1.03,.1,night,t*quarter,0,0,51)
          put(kit.giltRib,m.bronze,x+t*1.01,H+.57,z+k*1.22,.45,1.03,.1,gold,t*quarter,0,0,51)
        }
      }
      const a=X+s*3.8
      layout.block(a,z,1.12,.62,3.91).layer=H
      put(kit.abacus,m.edge,a,H,z,.61,.47,.61,pearl,0,0,0,102)
      put(kit.clusteredPier,m.bronze,a,H+.41,z,.23,1.41,.23,brass,0,0,0,102)
      put(kit.lampBell,m.bronze,a,H+2.1,z,1.46,1.33,1.46,gold,0,PI,0,102)
      put(jewel,m.glow,a,H+2.59,z,1,1,1,mint,0,0,0,101)
      lanterns.push(V(a-s*.54,H+2.52,z))
      put(lampCage,m.bronze,a,H+2.59,z,1,1,1,gold,0,0,0,58)
      put(kit.lampBell,m.bronze,a,H+3.17,z,1.28,1.36,1.28,gold,0,0,0,102)
      put(kit.grilleSpike,m.bronze,a,H+3.4,z,.93,.91,.93,gold,0,0,0,64)
      for(const t of sides){
        put(kit.grilleSpike,m.bronze,a+t*.36,H+1.97,z,.71,3.05,.71,gold,0,0,0,80)
        put(kit.trumpet,m.bronze,a+t*.16,H+1.62,z,.54,.74,.54,gold,0,0,-t*.56,26)
      }
    }
    for(const [a,b] of [[-.5,10.5],[13.5,22.5]]){
      const z=Z((a+b)/2),len=Z(a)-Z(b)
      if(s>0){
        box(X,H+.017,z,.05,.026,len,m.bronze,brass,0,105)
        for(let j=a+1;j<b;j+=2)put(kit.star,m.bronze,X,H+.041,Z(j),.61,1.39,.12,gold,0,-quarter,0,78)
      }
      for(const d of [2.42,2.69])box(X+s*d,H+.024,z,.093,.031,len,m.bronze,gold,0,152)
      for(let j=a+1;j<b;j++)put(kit.star,m.bronze,X+s*2.56,H+.057,Z(j),.44,1.13,.19,gold,0,-quarter,0,79)
    }
  }
  put(disc,m.seal,X,H+.025,Z(12),10.72,10.72,1,pearl,0,-quarter,0,113)
  for(const r of [9.71,10.98,11.54])put(ring,m.bronze,X,H+.049,Z(12),r,r,.68,gold,0,-quarter,0,121)
}

export function buildCrown(parts){
  crossing(parts)
  procession(parts)
  return regalia(parts)
}
