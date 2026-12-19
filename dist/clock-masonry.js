import * as T from './vendor/three.js'
import {PI,V,grid,join,cos,sin} from './geometry.js'

const bay=7.6,half=3.8,pair=[-1,1],quarter=PI/2
const gold=0xdca15c,lead=0x42475d,ice=0xcdddeb,wine=0x9e1c3b
const amber=new T.Color(4.7,1.91,.35),blue=new T.Color(.23,1.26,2.55)
// Height, paving, wall, enamel. Open landings have no spring line.
const finish={
  nave:[24.8,0xa8bbcf,0x8692ac,wine],
  dial:[0,0x93acc4,0xa1b9d5,0x464470],
  roof:[0,0x8c9bb6,0x738194,0x394661],
  loft:[0,0xb0bbcd,0x7f8c9e,0x2b6079],
  well:[0,0x9299b0,0x757586,0x552c35],
  works:[12.6,0xa29ca8,0x8a8490,0x573947],
  water:[9.8,0x8fb1bf,0x7894a3,0x255d6a],
  escapement:[17.4,0xa89fa6,0x928895,0x3c4c68],
  crown:[22.6,0xcebac1,0xb2abbc,wine]
}
const style=t=>finish[t.zone.kind]||finish.works
const pit=(i,j)=>Math.abs(i)<=2&&j>=10&&j<=15
export function buildMasonry({layout,kit,m,put,box,cube,plane,lanterns}){
  const {tiles,walls,arches}=layout
  const prism=new T.OctahedronGeometry()
  const bars=join(Array.from({length:13},(_,n)=>new T.BoxGeometry(.068,.92,.074).translate((n-6)*.55,.56,0)))
  const key=t=>t.j*256+t.i,stack=new Map(),top=new Map()
  for(const t of tiles.values()){
    if(!stack.has(key(t)))stack.set(key(t),[])
    stack.get(key(t)).push(t)
  }
  // Keep a single spring line across each chamber, including beneath ramps.
  for(const col of stack.values())for(const t of col){
    if(t.step)continue
    let H=top.get(t.id)??style(t)[0]
    for(const q of col)if(q.h>t.h)H=Math.min(H,q.h-t.h-(q.step?3.64:1.46))
    top.set(t.id,Math.max(0,H))
  }
  const height=t=>t&&!t.step?top.get(t.id):0

  function lamp(x,y,z,wet=false){
    put(prism,m.glow,x,y,z,.171,.39,.171,wet?blue:amber,0,0,0,75)
    put(kit.lampBell,m.bronze,x,y+.226,z,.733,.73,.733,gold,0,0,0,20)
    put(kit.lampBell,m.bronze,x,y-.23,z,.707,.52,.707,gold,0,PI,0,20)
    if(!wet)lanterns.push(V(x,y,z))
  }

  function shaft(t,H,nave){
    const x=t.x+half,z=t.z-half,h=t.h,w=nave?1.01:.57
    layout.block(x,z,w*1.23,w*1.23,H).layer=h
    put(kit.clusteredPier,m.edge,x,h,z,w,H,w,ice,0,0,0,108)
    for(const y of [0,H-1.04]){
      put(kit.abacus,m.edge,x,h+y,z,w*1.32,1.08,w*1.32,lead,PI/8,0,0,44)
      put(kit.abacus,m.bronze,x,h+y+.66,z,w*1.36,.18,w*1.36,gold,PI/8,0,0,36)
    }
    box(x,h+2.07,z+w,.13,.18,.87,m.bronze,gold,0,45)
    lamp(x,h+2.52,z+w+.37,t.zone.kind==='water')
    if(nave||t.zone.kind==='crown'){
      for(const s of pair){
        put(kit.pennon,m.plain,x,h+3.92,z+s*w,w*1.18,H-5.16,1,wine,s>0?0:PI,0,0,108)
        put(kit.sun,m.bronze,x,h+H*.627,z+s*(w+.09),w*.79,w*1.53,.65,gold,0,0,0,80)
        put(kit.cornerShaft,m.bronze,x+s*w,h+1,z,.158,H-2,.158,gold,0,0,0,44)
      }
    }
  }
  // Each pair of shafts supports a full-width pointed transverse arch.
  // The transept widens around the sweep of the bob.
  function colonnade(t,H){
    const {i,j,x,h,z}=t
    if(j%3!==1||j>16)return
    const span=j>=9?3.5:1.5
    if(Math.abs(i+.5)!==span)return
    shaft(t,H-6.21,true)
    if(i>0||j===10)return
    const w=span*bay
    put(kit.archivolt,m.edge,x+half+w,h+H-6.82,z-half+.54,w,6.44,1.08,ice,0,0,0,151)
    for(const s of pair)put(kit.giltRib,m.bronze,x+half+w,h+H-6.82,z-half+s*.595,w,6.5,.085,gold,s>0?0:PI,0,0,109)
    put(kit.star,m.glow,x+half+w,h+H-1.24,z-half+.61,.59,.91,.5,amber,0,0,0,96)
  }
  const canopy=grid(18,1,(u,v)=>{
    const a=(1-Math.abs(u*2-1))*PI/3
    return [Math.sign(u-.5)*(2*cos(a)-1),.48+.52*sin(a)/sin(PI/3),v-.5]
  })
  const quarterVault=grid(4,4,(u,v)=>[(u-.5)*bay,Math.sqrt(Math.max(u,v)),(v-.5)*bay])
  const groin=grid(7,1,(u,v)=>[(u*u-.5)*bay+(v-.5)*.39,u-.057,(u*u-.5)*bay-(v-.5)*.39])
  for(const t of tiles.values()){
    if(t.step)continue
    const {i,j,x,h,z,zone}=t,{kind}=zone,H=height(t)
    const [,floor,stone,accent]=style(t)
    box(x,h-.393,z,bay,.77,bay,m.stone,lead,0,154)
    put(plane,m.floor,x,h,z,bay,bay,1,floor,0,-quarter,0,137)
    const nave=kind==='nave',wet=kind==='water'
    if((nave?i===0:i===zone.i)&&kind!=='dial'){
      const carpet=nave||kind==='crown'
      put(plane,carpet?m.carpet:wet?m.tide:m.edge,x,h+.017,z,carpet?4.21:2.56,bay,1,accent,0,-quarter,0,102)
      for(const s of pair)box(x+s*(carpet?2:1.27),h+.031,z,.074,.022,bay,m.bronze,gold,0,53)
      if(j%3===0&&!wet)put(kit.star,m.bronze,x,h+.051,z,.728,1.3,.082,gold,0,-quarter,0,42)
    }
    if(t.id===100&&i===-12&&j>=6&&j<=18&&j!==14&&j%4===2){
      for(const s of pair){
        const u=x+half+s*bay,v=z-half
        layout.block(u,v,.82,.82,26.1).layer=h
        put(kit.clusteredPier,m.edge,u,h,v,.8,26.1,.8,ice,0,0,0,125)
        for(const y of [.1,1.33,15.7,16.4,24.9])put(kit.abacus,m.bronze,u,h+y,v,1.05,.41,1.05,gold,0,0,0,89)
        put(kit.pennon,m.plain,u,h+5,v+.92,.73,9.7,1,wine,0,0,0,106)
        lamp(u,h+3.33,v+1.12)
      }
      put(kit.archivolt,m.edge,x+half,h+15.7,z-half,bay,10.4,.91,ice,0,0,0,120)
      put(kit.giltRib,m.bronze,x+half,h+15.7,z-half+.6,bay,10.4,.32,gold,0,0,0,105)
    }
    if(!H)continue
    box(x,h+H+.22,z,7.605,.45,7.605,m.stone,stone,0,nave?176:123)
    if(nave){
      if(Math.abs(i)===1&&j%2===0&&j<9){
        const a=x-Math.sign(i)*half,b=z-half
        layout.block(a,b,.74,.74,3.3).layer=h
        put(kit.clusteredPier,m.edge,a,h,b,.44,2.24,.44,lead,0,0,0,106)
        for(const y of [.11,1.7,2.2])put(kit.abacus,m.bronze,a,h+y,b,.62,.21,.62,gold,0,0,0,106)
        for(const k of [-1,0,1]){
          const u=a+k*.5
          put(kit.grilleSpike,m.bronze,u,h+1.91,b,.95,1.46,.94,gold,0,0,0,101)
          lamp(u,h+2.91-.38*Math.abs(k),b)
        }
      }
      // The open shaft begins beyond the third pair of piers.
      if(!i&&j<10){
        put(canopy,m.stone,x,h+H-6.82,z,1.5*bay,6.73,bay,stone,0,0,0,176)
        box(x,h+H-.39,z,.41,.42,bay,m.trim,ice,0,112)
      }
      colonnade(t,H)
      continue
    }
    const rise=Math.min(H*.24,3.46),r=i%2?(j%2?quarter:0):(j%2?PI:-quarter)
    put(quarterVault,m.stone,x,h+H-rise,z,1.001,rise,1.001,stone,r,0,0,55)
    put(groin,m.edge,x,h+H-rise,z,1,rise,1,ice,r,0,0,43)
    if(i%2||j%2)continue
    const east=t.links.find(l=>l.to.i===i+1&&l.to.id===t.id&&!l.to.step)
    const north=l=>l.to.j===j+1&&l.to.id===t.id&&!l.to.step
    if(east&&t.links.some(north)&&east.to.links.some(north))shaft(t,H-rise,false)
  }

  function face(e,sign=1){
    const a=e.angle+(sign<0?PI:0),c=cos(a),s=sin(a)
    return (g,mat,u,y,v,w,H,d,color,far=53,r=0)=>
      put(g,mat,e.x+c*u+s*v,e.h+y,e.z-s*u+c*v,w,H,d,color,a+r,0,0,e.cell.zone.kind==='nave'||e.other?.zone.kind==='nave'?176:far)
  }
  function rail(e){
    const p=face(e),{cell:t,nx,nz}=e
    e.open='sky'
    p(cube,m.edge,0,.09,0,7.61,.18,.34,lead,122)
    p(cube,m.edge,0,1.043,0,7.61,.17,.28,ice,122)
    p(cube,m.bronze,0,1.14,0,7.61,.047,.17,gold,54)
    p(bars,m.bronze,0,0,0,1,1,1,gold,40)
    for(const s of pair){
      p(kit.clusteredPier,m.edge,s*3.61,0,0,.185,1.16,.185,ice,67)
      p(kit.pinnacle,m.bronze,s*3.61,1.13,0,.202,.48,.202,gold,36)
    }
    p(kit.sun,m.bronze,0,.597,-.14,.47,.49,.7,gold,42)
    if(t.zone.kind==='dial')return
    if((t.i+t.j)%3===0)lamp(e.x,e.h+1.47,e.z)
    if(e.other||pit(t.i+nx,t.j-nz))return
    const roof=t.zone.kind==='roof'
    if(roof&&(t.i+t.j)%3===1){
      p(kit.clusteredPier,m.edge,0,-.72,.29,.673,6.4,.657,ice,125)
      p(kit.pinnacle,m.edge,0,5.67,.29,.942,6.44,.942,lead,129)
      p(kit.pennon,m.plain,0,1.45,-.391,.78,3.37,1,wine,82,PI)
    }
    if(!stack.has(key(t)+nx-nz*256)){
      p(kit.counterfort,m.stone,-3.15,-27,.05,.766,27,1.67,lead,158)
      p(kit.flyer,m.edge,-3.15,-7.57,1.39,5.83,6.54,.45,ice,124,quarter)
    }
  }
  function moulding(e,t,sign,H){
    const p=face(e,sign),kind=t.zone.kind
    const cold=kind==='water',lit=!e.other,rich=kind==='nave'||kind==='crown'
    const y=rich?2.19:1.42,w=cold?1.56:2.19,a=(H-y)*.752
    p(cube,m.trim,0,.54,.348,7.608,.94,.162,style(t)[3],41)
    p(cube,m.edge,0,1.05,.392,7.609,.158,.205,ice,54)
    p(kit.ogive,lit?m.glass:m.plain,0,y,.329,w,a,.059,lit?ice:style(t)[3],76)
    p(kit.archivolt,m.edge,0,y,.535,w,a,.229,ice,52)
    p(kit.giltRib,m.bronze,0,y,.563,w,a,.04,gold,31)
    if(lit)p(kit.tracery,m.edge,0,y,.454,w,a,.087,lead,39)
    else p(kit.sun,m.bronze,0,y+a*.44,.418,1.22,1.67,.48,gold,42)
    p(kit.clusteredPier,m.edge,-3.41,0,.367,.491,H,.495,ice,78)
    p(cube,m.trim,0,H-.876,.317,7.624,.517,.581,ice,73)
    if((t.i+t.j)%2===0){
      p(cube,m.bronze,-3.41,2.09,.847,.161,.149,.781,gold,32)
      lamp(e.x+sign*(-3.41*e.nz+1.101*e.nx),e.h+2.5,e.z+sign*(3.41*e.nx+1.101*e.nz),cold)
    }
  }
  for(const e of walls){
    const {cell:t,other:q,nx,nz}=e
    if(e.port||e.gate||t.step)continue
    const H=Math.max(height(t),height(q))
    if(!H||(!q&&pit(t.i+nx,t.j-nz)&&t.h<310)){
      rail(e)
      continue
    }
    const p=face(e)
    p(cube,m.stone,0,H*.5,0,7.61,H+.92,.596,style(t)[2],138)
    moulding(e,t,-1,height(t)||H)
    if(q)moulding(e,q,1,height(q)||H)
    else if(!stack.has(key(t)+nx-nz*256)){
      p(kit.ogive,m.glass,0,1.6,.319,1.73,H*.715,.051,ice,109)
      p(kit.clusteredPier,m.edge,-3.38,-.66,.37,.516,H+1.57,.516,ice,139)
      p(kit.pinnacle,m.edge,-3.38,H+.87,.37,.767,4.42,.767,lead,151)
    }
  }
  for(const e of arches){
    if(e.gate||e.port)continue
    const H=Math.max(height(e.cell),height(e.other)),p=face(e)
    const rise=H>14?10.31:7.48,peak=rise*1.064
    if(H>peak)p(cube,m.stone,0,(H+peak)*.5,0,7.62,H-peak+.8,.57,style(e.cell)[2],132)
    if(e.stair)continue
    p(kit.spandrel,m.stone,0,0,.34,3.17,rise,.68,style(e.cell)[2],91)
    p(kit.archivolt,m.edge,0,0,.538,2.74,rise,1.076,ice,88)
    p(cube,m.trim,0,peak+.121,0,7.632,.429,1.28,ice,84)
    for(const s of pair){
      p(kit.clusteredPier,m.edge,s*3.15,0,0,.604,rise*.573,.612,ice,81)
      p(kit.abacus,m.bronze,s*3.15,rise*.49,0,.697,.381,.697,gold,57)
      p(kit.giltRib,m.bronze,0,0,s*.572,2.74,rise,.053,gold,61,s>0?0:PI)
      p(kit.star,m.glow,0,peak-.233,s*.683,.514,.863,.61,amber,78)
    }
  }
}
