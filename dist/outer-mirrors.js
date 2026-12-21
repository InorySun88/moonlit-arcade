import * as T from './vendor/three.js'
import {PI,tau,sin,cos,grid,join,V,clamp,fade} from './geometry.js'
import {hardware} from './outer-wall.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'

// A scene captured from the far side of each threshold replaces a second
// loaded district. The frame, shutters, light and foreground are solid.
export function buildMirrors(parts){
  const {scene,layout,kit:k,put,m,cube,ring,plane,lanterns,stage}=parts
  const gallery=layout.chapel||layout.avenuePlan
  if(!layout.curtain&&!layout.rear&&!gallery&&!layout.avenuePost&&!layout.chapelPost&&!layout.vintage&&!layout.cellarRear)return
  const locks=[],gold=0xe4ac6c,bone=0xd4cbbe,blue=0x283757,flint=0x575774
  const glass=grid(36,12,(u,v)=>{
    const a=u*tau,x=cos(a)*v,y=sin(a)*v
    return [x,y,.06*(1-v*v),.5+x*.225,.5+y*.5]
  })
  if(layout.curtain){
    const t=layout.curtain.gate.trigger
    put(plane,m.triumph,0,6.9,t.z-26,26.8,15,1,0xffffff,0,0,0,74)
    put(plane,m.carpet,0,.012,t.z-14.9,3.92,22.2,1,0xfffffd,0,-PI/2)
    put(k.spandrel,m.stone,0,0,t.z-24.3,10.85,12.29,.79,flint)
    put(k.archivolt,m.edge,0,0,t.z-24.04,10.86,12.29,.92,bone)
    put(k.giltRib,m.bronze,0,0,t.z-23.9,10.84,12.31,.38,gold)
    // The outer gate tunnel frames the vista from oblique wall walks too.
    put(cube,m.stone,0,13.1,t.z-17.5,30,1.8,20,flint)
    put(cube,m.stone,0,3,t.z-26.6,30,21,.9,blue)
    for(const s of [-1,1]){
      put(cube,m.stone,s*7,-.09,t.z-14,14,.16,24,flint)
      put(cube,m.bronze,s*1.91,.019,t.z-14.9,.047,.013,22.2,gold)
      put(k.garnet,m.glow,s*10.1,3.62,t.z-23.24,.31,1.41,.31,new T.Color(3.9,1.6,.42))
      put(cube,m.stone,s*13.5,6,t.z-17.5,2,14,19,flint)
      for(const z of [-12,-20])put(k.clusteredPier,m.edge,s*10.9,0,t.z+z,1.34,12.4,1.34,bone)
    }
  }
  // Across the 7F seam only the opposite landing and its ladder head show.
  // The two brakes have separate saves and are operated on their own side.
  for(const {cell:t,nz,high} of layout.ports||[])if(high){
    const p=front(put,t.x,t.h,t.z+3.8*nz,nz>0?PI:0)
    p(cube,m.stone,0,-1.26,-3.8,7.6,2.51,7.62,flint)
    p(plane,m.floor,0,0,-3.8,7.6,7.6,1,bone,0,-PI/2)
    p(cube,m.bronze,0,.027,0,4.45,.05,.26,gold)
    p(k.archivolt,m.edge,0,0,0,2.62,6.67,.56,bone)
    p(k.giltRib,m.bronze,0,0,.11,2.41,6.56,.42,gold)
    p(t.x<0?k.crownMark:k.dialRim,m.bronze,0,5.96,.37,.86,.89,.23,gold)
    for(const s of [-1,1]){
      p(cube,m.stone,s*3.56,.49,-3.8,.55,.98,7.61,flint)
      p(cube,m.edge,s*3.56,1,-3.8,.72,.21,7.61,bone)
      p(cube,m.bronze,s*1.61,.028,-3.8,.073,.05,7.61,gold)
      p(k.clusteredPier,m.edge,s*3.14,-.43,0,.61,6.17,.65,bone)
      p(k.pinnacle,m.edge,s*3.14,5.6,0,.79,4.24,.81,flint)
      p(k.pennon,m.cloth,s*3.14,1.11,.47,.69,4.52,.5,t.x<0?0x962739:blue)
      p(k.garnet,m.glow,s*3.14,2.36,.62,.2,.84,.15,new T.Color(.4,1.42,2.9))
      p(k.grilleSpike,m.bronze,s*.97,0,-7.45,.86,1.17,.86,gold)
      layout.block(t.x+s*3.14,t.z+3.8*nz,.68,.46,6).layer=t.h
    }
  }
  function gate(t,yaw,g,barred){
    const x=t.x-3.14*sin(yaw),z=t.z-3.14*cos(yaw)
    const p=front(put,x,t.h,z,yaw)
    const keep=g.area===10
    const light=!g.area?new T.Color(.24,2.14,3.6):keep?new T.Color(.49,2.92,2.23):new T.Color(4.12,1.36,.31)
    const image=g.area?(keep?m.westview:m.eastview):m.tide
    p(cube,m.edge,0,.11,0,4.76,.22,1.19,flint)
    p(cube,m.bronze,0,.24,0,4.8,.048,1.21,gold)
    p(k.ogive,m.stone,0,.27,-.24,2.42,6.81,.36,blue)
    p(k.archivolt,m.edge,0,.24,0,2.34,6.83,.39,bone)
    p(k.giltRib,m.bronze,0,.26,.04,2.27,6.77,.33,gold)
    p(glass,image,0,2.58,.081,1.71,2.19,1,0xffffff)
    for(const r of [1.74,1.86,2.03]){
      p(ring,r===1.86?m.glow:m.bronze,0,2.58,.176,r,r*1.28,1.42,r===1.86?light:gold)
    }
    for(let i=0;i<24;i++){
      const a=tau*i/24
      p(k.garnet,i%3?m.bronze:m.glow,1.94*sin(a),2.58+2.47*cos(a),.26,.069,i%3?.135:.226,.057,i%3?gold:light,0,0,-a)
    }
    p(keep?k.crownMark:k.dialRim,m.bronze,0,5.5,.25,.65,.77,.25,gold)
    for(const s of [-1,1]){
      p(k.clusteredPier,m.edge,2.31*s,0,.16,.306,4.82,.31,bone)
      p(k.pinnacle,m.bronze,2.31*s,4.82,.17,.38,2.19,.38,gold)
      p(k.garnet,m.glow,2.31*s,1.76,.58,.132,.64,.145,light)
    }
    lanterns.push(V(t.x-1.86*sin(yaw),t.h+1.6,t.z-1.86*cos(yaw)))
    layout.block(x,z,.69+1.98*Math.abs(cos(yaw)),.69+1.98*Math.abs(sin(yaw)),6).layer=t.h
    if(!barred)return
    const grid=[]
    for(let i=-4;i<=4;i++)grid.push(cube.clone().scale(.105,4.88,.14).translate(.39*i,2.48,.36))
    for(const h of [.35,1.5,3.48,4.72])grid.push(cube.clone().scale(3.54,.14,.22).translate(0,h,.36))
    grid.push(k.escutcheon.clone().scale(.64,1.65,.2).translate(0,1.74,.53))
    const bars=moving(scene,join(grid),m.bronze,gold,'门闩 · '+(g.bolt||g.name||'回水镜'))
    const matrix=new T.Matrix4().makeRotationY(yaw)
    let y
    locks.push((dt,pos)=>{
      const near=!stage.value&&Math.hypot(pos.x-x,pos.z-z,pos.y-t.h)<45
      y=y==null||!near||!dt?+g.open:clamp(y+(g.open?dt:-dt))
      bars.visible=near&&y<1
      if(bars.visible)place(bars,matrix.setPosition(x,t.h+5*fade(y,0,1),z))
    })
  }
  if(layout.rear)gate(layout.rear.trigger,PI,layout.rear,true)
  if(layout.cellarRear){
    const g=layout.cellarRear
    gate(g.trigger,PI,g,true)
    gate(g.highCell,PI,g,false)
  }
  if(layout.vintage){
    const {home,mirrors}=layout.vintage
    gate(home.origin,PI,home,true)
    gate(home.landing,PI,home,false)
    for(const g of mirrors){
      gate(g.origin,g.side*PI/2,g,false)
      gate(g.landing,PI,g,false)
      gate(g.lock,0,g,true)
      gate(g.ladder.trigger,0,g,false)
    }
  }
  if(layout.curtain)for(const g of layout.curtain.mirrors){
    gate(g.origin,-g.side*PI/2,g,false)
    gate(g.landing,g.side*PI/2,g,false)
    gate(g.lock,0,g,true)
  }
  for(const g of [layout.avenuePost,layout.chapelPost])if(g){
    gate(g.trigger,PI,g,true)
    gate(g.returnCell,PI,g,false)
  }
  if(gallery){
    const {mirrors,seals=[],ladders}=gallery
    for(const g of mirrors){
      gate(g.origin,-g.side*PI/2,g,false)
      gate(g.landing,PI,g,false)
      gate(g.high,PI,g,false)
      gate(g.lock,0,g,true)
    }
    for(const g of [...ladders,...seals])locks.push(hardware(parts,g))
  }
  return (dt,pos)=>{for(const lock of locks)lock(dt,pos)}
}
