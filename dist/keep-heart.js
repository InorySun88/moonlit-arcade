import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,grid,tube,fade} from './geometry.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'

const q=PI/2,sides=[-1,1],silver=0xb7c8df,basalt=0x292c41,slate=0x697590
const gold=0xf2bc71,brass=0x986741,green=0x12494e,fire=new T.Color(.075,2.97,2.18)
const X=i=>7.6*(i-62),Z=j=>-7.6*(157+j)
const x=X(0),z=Z(6)

// The prisoner's throne travels inside the crown. The southern leaf of the
// crown is cut away, so the seat can be seen even at avenue level.
function cage({m,kit,cube,drum,ring,layout},actor,link){
  const control={get open(){return !!layout.keep.liftOpen}}
  const p=actor('囚王梯笼',x,0,z,0,control,185,4,
    (mat,t)=>mat.makeTranslation(0,19*(1-fade(t,0,1)),0))
  p(drum,m.edge,0,-.64,0,8.47,1.28,8.47,basalt)
  for(const [h,r] of [[-1.21,8.3],[-.33,8.6],[9.8,8.4],[10.6,8.6],[12,9],[16,4.18]]){
    p(ring,m.bronze,0,h,0,r,r,9,gold,0,0,q)
  }
  p(cube,m.edge,0,.28,-1,5.7,.56,5,basalt)
  p(cube,m.bronze,0,.57,-1,5.53,.1,4.89,gold)
  p(cube,m.carpet,0,1.24,-1.5,3.69,1.36,2.6,green)
  p(kit.ogive,m.carpet,0,.61,-2.41,2.38,8.16,.71,green)
  p(kit.archivolt,m.bronze,0,.61,-2.16,2.36,8.19,.83,gold)
  p(kit.crownMark,m.bronze,0,4.63,-2.04,1.49,1.49,.21,gold)
  for(const s of sides){
    p(cube,m.edge,s*1.94,1.62,-1.43,.55,2,3,basalt)
    p(kit.pinnacle,m.bronze,s*1.94,2.55,-.02,.48,1.77,.48,gold)
    for(let j=0;j<4;j++)p(kit.pinnacle,m.bronze,s*(2.68-j*.69),.59,-3.41,.47,6.61+j*1.23,.48,gold)
  }
  const brace=tube([[0,11,8.4],[0,13.4,7.6],[0,14.9,5.1],[0,19,2.4]],.23,6,14)
  for(let i=0;i<12;i++){
    const a=(i+.5)*tau/12
    const r=(g,mat,r,h,w,b,d,c,rx=0)=>p(g,mat,r*sin(a),h,r*cos(a),w,b,d,c,0,a,rx)
    r(kit.cornerShaft,m.bronze,8.16,-.37,.23,11,.23,gold)
    r(kit.garnet,m.glow,8.46,1.34,.19,2.87,.19,fire)
    r(kit.pinnacle,m.bronze,8.99,11.54,.92,i%3===1?7.24:4.4,.92,gold,.19)
    r(kit.garnet,m.glow,9.32,12,.41,2.91,.54,fire,.19)
    r(brace,m.bronze,0,0,1,1,1,gold)
    r(kit.garnet,m.bronze,7.93,-2.58,.47,4.46,.51,gold,-.23)
    if(!i)continue
    const b=i*tau/12
    p(kit.archivolt,m.bronze,7.94*sin(b),0,7.94*cos(b),2.07,9.76,.47,gold,0,b)
  }
  p(drum,m.bronze,0,18,0,2.81,2.26,2.81,gold)
  // The undercroft sees the underside of the car between the guide chains.
  for(const r of [3.17,5.97,7.86])p(ring,m.bronze,0,-1.34,0,r,r,6,gold,0,0,q)
  for(let j=0;j<16;j++){
    const a=j*PI/8
    p(cube,m.bronze,4.29*sin(a),-1.52,4.29*cos(a),.24,.39,7.14,gold,0,a)
    p(kit.garnet,m.glow,6.68*sin(a),-2.06,6.68*cos(a),.31,.83,.43,fire,0,a)
  }
  p(kit.garnet,m.glow,0,-3.23,0,1.97,7.04,1.97,fire)
  for(let j=0;j<29;j++)p(link,m.bronze,0,19.52+j*2.51,0,1.33,1.87,1.72,gold,0,q*j)
}

function well({put,kit,m,box,ring,cube,disc},link){
  box(x,-86,z,22.9,1,22.9,m.plain,basalt,0,194)
  for(let k=0;k<4;k++){
    const a=k*q
    // The B6 spillway looks up through the east face of the real shaft.
    if(k===1){
      box(x+11.67,-56.44,z,22.84,59.12,.57,m.stone,slate,a,178)
      box(x+11.67,-1.44,z,22.84,2.88,.57,m.stone,slate,a,178)
      box(x+10.87,-27.28,z,1.09,.74,22.84,m.edge,silver,0,118)
      put(cube,m.tide,x+10.29,-56.62,z,.17,59,1.51,green,0,0,0,137)
    }else box(x+11.67*sin(a),-43,z+11.67*cos(a),22.84,86,.57,m.stone,slate,a,178)
    for(const s of sides){
      const u=x+10.63*sin(a)+s*7.24*cos(a),v=z+10.63*cos(a)-s*7.24*sin(a)
      put(kit.clusteredPier,m.edge,u,-86,v,.62,86,.62,slate,a,0,0,177)
      for(let j=0;j<69;j++){
        put(link,m.bronze,u-1.36*sin(a),-84+j*1.94,v-1.36*cos(a),.86,1.34,1,brass,a+j*q,0,0,146)
      }
    }
  }
  for(const h of [-76,-55,-34,-18,47,57,67,77]){
    put(ring,m.bronze,x,h,z,11.29,11.29,12,gold,0,q,0,171)
    put(ring,m.glow,x,h+.69,z,11.25,11.25,4,fire,0,q,0,171)
  }
  const wall=grid(32,1,(u,v)=>[sin(u*tau),v,cos(u*tau)],true,true)
  put(wall,m.stone,x,48,z,11.72,43,11.72,slate,0,0,0,198)
  put(disc,m.glow,x,90,z,11.74,11.74,1,fire,0,q,0,198)
  for(let k=0;k<8;k++){
    const a=k*PI/4
    put(cube,m.edge,x+6*sin(a),88,z+6*cos(a),.78,2,12,basalt,a,0,0,178)
  }
}

// The two principal frames straddle the shaft. The high clerestory is
// pierced by a round opening directly under the return wheel.
function hall({put,box,kit,m,layout,cube,ring,lanterns,flame}){
  const roof=grid(64,1,(u,v)=>{
    const a=u*tau,c=cos(a),s=sin(a),r=v?26.6/Math.max(Math.abs(c),Math.abs(s)):11.71
    return [r*s,0,r*c]
  })
  put(roof,m.stone,x,48,z,1,1,1,slate,0,0,0,181)
  box(x,48.51,Z(1),53.21,1.04,22.81,m.stone,slate,0,181)
  box(x,48.51,Z(10),53.21,1.04,7.62,m.stone,slate,0,181)
  const strut=tube([[-19,0,0],[-17,8,0],[-11,12,0],[0,16,0],[11,12,0],[17,8,0],[19,0,0]],.85,6,24)
  for(const j of [.5,3.5,8.5]){
    const v=Z(j)
    put(strut,m.edge,x,31.7,v,1,1,1,silver,0,0,0,152)
    put(strut,m.bronze,x,31.56,v,1,1,.41,gold,0,0,0,152)
    for(const s of sides){
      const u=X(2.5*s)
      layout.block(u,v,2.16,2.16,48).layer=0
      put(kit.clusteredPier,m.edge,u,0,v,1.67,48,1.67,slate,0,0,0,152)
      for(const y of [0,2,12,30,46]){
        put(kit.abacus,m.edge,u,y,v,2.11,1.21,2.11,silver,0,0,0,138)
        put(kit.abacus,m.bronze,u,y+1.2,v,2.15,.26,2.15,gold,0,0,0,138)
      }
      put(kit.escutcheon,m.plain,u,14,v+1.81,2.63,5,.48,green,0,0,0,129)
      put(kit.crownMark,m.bronze,u,15,v+1.94,1.89,2,.25,gold,0,0,0,129)
      put(kit.abacus,m.bronze,u,3.18,v+1.91,.83,.65,.73,gold,0,0,0,124)
      put(flame,m.glow,u,4.99,v+1.91,.56,1.34,.56,fire,0,0,0,124)
      put(kit.garnet,m.glow,u,4.92,v+1.94,.47,2.33,.47,fire,0,0,0,124)
      lanterns.push(V(u,4.8,v+2.41))
      if(j===8.5)continue
      const h=j===.5?11.4:19
      put(kit.archivolt,m.edge,u,0,v-h,h,39,2.6,silver,-s*q,0,0,154)
      put(kit.giltRib,m.bronze,u-s*.21,0,v-h,h,39,.73,gold,-s*q,0,0,154)
    }
  }
  for(const s of sides){
    box(X(s*5.5),48.51,Z(.5),30.41,1.04,15.21,m.stone,slate,0,168)
    for(let i=0;i<5;i++){
      box(x+3.58*s,.028,Z(i),.14,.054,7.61,m.bronze,gold,0,127)
      put(kit.star,m.bronze,x+3.58*s,.065,Z(i),.51,.91,.12,gold,0,-q,0,108)
    }
  }
  for(const r of [5.64,6.13,8.26])put(ring,m.bronze,x,.029,Z(2),r,r,.48,gold,0,-q,0,141)
  put(kit.crownMark,m.bronze,x,.047,Z(2),4.64,4.64,.05,gold,0,-q,0,127)
}

function weights({layout,m,kit,box,put,ring,drum,cube},actor,link){
  const {x,h,z}=layout.zones.get(28).center
  const control=layout.keep.devices.find(g=>g.id===28)
  const pattern=new Map()
  for(const s of sides){
    const u=x+s*11.4,v=z-11.4
    for(const k of sides){
      const a=u+k*5.6
      put(kit.clusteredPier,m.edge,a,h,v,.67,23,.67,slate,0,0,0,104)
      layout.block(a,v,.76,.76,23).layer=h
    }
    box(u,h+19,v,12.6,1.32,1.82,m.edge,silver,0,120)
    put(ring,m.bronze,u,h+19,v+1,3.34,3.34,9,gold,0,0,0,106)
    put(kit.sun,m.bronze,u,h+19,v+1.25,3.12,3.12,.48,brass,0,0,0,106)
    const p=actor('卸甲配重',u,h,v,0,control,127,2,
      (mat,t)=>mat.makeTranslation(0,5.13+s*2.24*(1-2*fade(t,0,1)),0),pattern)
    for(let j=0;j<6;j++){
      p(drum,m.edge,0,j+.5,0,3.19,.91,3.19,basalt)
      p(drum,m.bronze,0,j+.93,0,3.31,.12,3.31,gold)
    }
    for(const k of sides){
      p(cube,m.bronze,k*1.97,3,2.51,.31,6.23,.31,gold)
      for(let j=0;j<11;j++)p(link,m.bronze,k*2.59,6+j*1.01,0,.43,.77,.54,gold,0,j*q)
    }
    p(kit.garnet,m.glow,0,3,3.19,1.06,4.57,.77,fire)
  }
}

export function buildHeart(parts){
  const {actor,finish}=mechanisms({scene:parts.scene,moving,place})
  const link=new T.TorusGeometry(1,.19,5,10)
  hall(parts)
  well(parts,link)
  // A Three primitive's clone builds default geometry before replacing its
  // buffers. Moving pieces only read the finished mesh, so prepare each of
  // this hall's primitive shapes once without changing static draw batches.
  const templates=new Map()
  function rigid(...args){
    const add=actor(...args)
    return (shape,...pose)=>{
      if(shape.constructor!==T.BufferGeometry){
        if(!templates.has(shape))templates.set(shape,new T.BufferGeometry().copy(shape))
        shape=templates.get(shape)
      }
      add(shape,...pose)
    }
  }
  cage(parts,rigid,link)
  weights(parts,rigid,link)
  tideWheel(parts,rigid)
  doorLion(parts,rigid)
  templates.clear() // No staging buffers travel with the mounted actors.
  const move=finish()
  return (dt,pos)=>move(dt,pos,parts.stage.value)
}

// Bronze paddles close the spillway when the keeper diverts the current.
function tideWheel({m,kit,layout,drum,box,cube,put},actor){
  const g=layout.keep.devices.find(g=>g.id===74)
  const {x,h,z}=g.trigger,u=x-3.8,v=z-11.4
  layout.block(u,v,3.03,1.81,6.43).layer=h
  box(u,h+.21,v,6.06,.42,3.59,m.edge,slate,0,89)
  for(const s of sides){
    put(kit.clusteredPier,m.edge,u,h+.42,v+s*1.43,.54,3.09,.36,slate)
    put(kit.abacus,m.bronze,u,h+3.51,v+s*1.43,.57,.43,.41,gold)
  }
  const p=actor(g.name,u,h+3.37,v,0,g,104,3,(mat,t)=>mat.makeRotationZ(-2.43*PI*fade(t,0,1)))
  p(drum,m.bronze,0,0,0,.39,4.17,.39,brass,0,0,q)
  for(const s of sides){
    p(kit.dialRim,m.bronze,0,0,s*.91,2.61,2.61,2.73,gold)
    p(kit.ratchet,m.bronze,0,0,s*1.13,2.29,2.29,2.78,green)
  }
  for(let j=0;j<18;j++){
    const a=j*tau/18
    p(cube,m.edge,2.64*sin(a),2.64*cos(a),0,.13,.84,1.81,slate,0,0,0,.36-a)
    if(j%2)continue
    p(cube,m.bronze,1.29*sin(a),1.29*cos(a),0,.17,2.6,.37,brass,0,0,0,-a)
    p(kit.garnet,m.glow,2.05*sin(a),2.05*cos(a),1.11,.127,.41,.14,fire,0,0,0,-a)
  }
}

function doorLion({m,kit,layout,cap,ring,put},actor){
  const g=layout.keep.devices.find(g=>g.id===108)
  const {x,z,h}=g.trigger,u=x+3.8,v=z-11.4
  layout.block(u,v,2.71,2.71,6.42).layer=h
  put(kit.plinth,m.edge,u,h,v,2.61,.66,2.61,slate)
  put(kit.abacus,m.bronze,u,h+.66,v,2.52,.29,2.52,gold)
  const p=actor(g.name,u,h+.95,v,0,g,88,1.88,(mat,t)=>mat.makeRotationY(-q*fade(t,0,1)))
  p(kit.clusteredPier,m.edge,0,0,0,1.42,2.87,1.42,slate)
  p(kit.helm,m.edge,0,2.87,0,1.29,1.21,1.07,silver)
  for(let i=-8;i<=8;i++){
    const a=i*PI/9
    p(kit.brokenBlade,m.bronze,1.4*sin(a),2.68+1.4*cos(a),.73,2.17,2.03,.4,i%2?brass:slate,0,0,0,-a)
  }
  p(kit.escutcheon,m.edge,0,1.39,1.22,1.33,2.72,1.07,silver)
  for(const s of sides){
    p(kit.helm,m.edge,s*1.35,3.47,.62,.52,.97,.41,slate,0,0,0,-s*.62)
    p(kit.crest,m.bronze,s*.73,2.94,1.63,.51,.31,.8,gold,0,0,0,s*.412)
    p(kit.sun,m.glow,s*.79,3,1.62,.38,.17,.74,fire,0,0,0,s*.31)
    p(kit.pauldron,m.edge,s*.46,1.95,1.61,.413,.35,.46,silver)
    p(cap,m.edge,.72*s,1.92,1.86,.121,.72,.12,silver,0,0,PI)
  }
  p(kit.escutcheon,m.bronze,0,2.05,2.34,.391,.55,.71,basalt)
  p(ring,m.bronze,0,1.44,1.95,.67,.67,4,gold)
}
