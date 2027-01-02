import * as T from './vendor/three.js'
import {courses,heights,lifted,west} from './court-mesh.js'
import {fade,random,V} from './geometry.js'

// The cut arcade beyond the split paving, both thresholds and the oak
// keep their own surfaces. Use the same NW–SE diagonal for feet and faces.
const x0=-26.6,z0=-437,pitch=.95
const grids=[[heights,x0,lifted],[west,-49.4,{}]]
// The earlier height field is still needed to verify old saved positions.
const earlyHeights=heights.map((row,j)=>row.map((value,i)=>{
  const x=x0+pitch*i,z=z0+pitch*j
  const radius=Math.hypot((x-2.0)/15.4,(z+420.5)/11.2)
  const blend=1-fade(radius,.65,1.09)
  return Math.round(value*(1-blend)+Math.max(-21,Math.min(19,value))*blend)
}))
const earlyLifted=Object.fromEntries(Object.entries(lifted).map(([key,value])=>{
  const width=heights[0].length-1,i=+key%width,j=Math.floor(+key/width)
  const x=x0+pitch*(i+.5),z=z0+pitch*(j+.5)
  const radius=Math.hypot((x-2)/15.4,(z+420.5)/11.2)
  return [key,Math.round(value*fade(radius,.65,1.09))]
}))
const earlyGrids=[[earlyHeights,x0,earlyLifted],[west,-49.4,{}]]
// Chapter one keeps the impact below the surviving stone. The flags
// around the hole lie on one plane, including the old raised shortcuts.
// The separate western workshop deck and pre-chapter saves keep their mesh.
const flat=heights.map(row=>row.map(()=>0))
const oldHole=(x,z,y)=>y<-2.15&&Math.hypot((x-2)/13.2,(z+420.5)/9.8)<1.18
// Above-grade samples locate the break *within* a paving triangle. Both
// feet and faces clip the interpolated surface to street level at that line.
export const apronHit=[11.4,-396.8]
function bowl(u,v,turn=0){
  const a=Math.atan2(v,u)+turn
  const rib=.043*Math.sin(5*a)+.032*Math.sin(9*a+1)+.026*Math.sin(17*a)+.024*Math.cos(29*a)
  const r=Math.hypot(u,v)/(1+rib)
  return r>=1?(r-1)*7700:-1040+750*r*r+rib*660
}
const crater=flat.map((row,j)=>row.map((_,i)=>{
  const x=x0+i*pitch,z=z0+j*pitch
  return bowl((x+2.55)/15.1,(z+418.6)/14.1,2.28)
}))
// The shell in the square overlaps the third crater and the subsidence
// under the falling gallery. The unsupported side breaks farther into
// the old crater than the two sides backed by the stairs and rampart.
const collapse=crater.map((row,j)=>Array.from({length:57},(_,i)=>{
  const x=x0+i*pitch,z=z0+j*pitch,dz=z-apronHit[1],dx=x-apronHit[0]-.48*dz
  return Math.min(row[i]??Infinity,bowl(dx/(dx>0?5.72:13.8),dz/(dz>0?7.35:13.2),1.4),
    bowl((x-18.25)/7.55,(z+394.45)/3.87,2.1)*.65)
}))
const forecourt=[[flat,x0,{}],grids[1]],splitCourt=[[crater,x0,{}],grids[1]],fallenCourt=[[collapse,x0,{}],grids[1]]
const courtField=story=>!story?grids:story.astrology?fallenCourt:story.split?splitCourt:forecourt
export function courtFloor(story,x,z){
  const y=sample(courtField(story)[x<x0?1:0],x,z)
  return story?.split&&x>=x0?Math.min(0,y):y
}
// Leave the original observatory cutouts on their existing stone lip.
const limit=[47,46,45,44,45,46,47]
export const arcadeLip=u=>x0+pitch*limit[58-u]
export function impactHeight(x,z,split=true){
  const field=split?grids:earlyGrids
  return x<x0?sample(field[1],x,z):sample(field[0],x,z)
}
export function formerCourtFoot(p,story){
  if(!story?.royal||![p?.x,p?.y,p?.z].every(Number.isFinite))return false
  const y=impactHeight(p.x,p.z,story.split)
  return (p.y===0||Math.abs(y-p.y)<.001)&&!(story.split&&oldHole(p.x,p.z,y))
}
function sample([heights,start,lifted],x,z){
  const u=(x-start)/pitch,v=(z-z0)/pitch,width=heights[0].length-1
  if(u<0||v<0||u>=width||v>=heights.length-1)return 0
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const nw=heights[j][i],se=heights[j+1][i+1]
  return ((lifted[j*width+i]??0)+(a>b?nw*(1-a)+heights[j][i+1]*(a-b)+se*b:
    nw*(1-b)+heights[j+1][i]*(b-a)+se*a))*.01
}

// Project the repeating carving onto each face's broadest plane. Keep
// vertical mouldings upright and use one repeat per 1.65 m ashlar length.
// Flat, unshared vertices let the bevels turn without collapsing their UVs.
function carvingUV(g){
  const {position:p,normal:n}=g.attributes
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i))
    const top=y>=x&&y>=z
    const u=top||z>=x?p.getX(i):-p.getZ(i)
    const v=top?-p.getZ(i):p.getY(i)
    uv.setXY(i,u/1.65,v/1.65)
  }
  g.setAttribute('uv',uv)
}

export function impactCourt({put,m,layout,rock,cube}){
  const story=layout?.curtain?.story,field=courtField(story)
  function surface(name,positions,index,mat,tint){
    if(!index.length)return
    const mesh=new T.BufferGeometry()
    mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    mesh.setIndex(index)
    const g=mesh.toNonIndexed()
    g.name='Court · '+name
    g.computeVertexNormals()
    if(mat===m.trim)carvingUV(g)
    put(g,mat,0,0,-420,1,1,1,tint,0,0,0,210)
  }
  const material={
    wall:[m.stone,0x85899b],roof:[m.stone,0x47485e],trim:[m.trim,0x928c89],beam:[m.plain,0x603e30],
    cap:[m.stone,0x848395],cut:[m.stone,0xad9b89],
    shale:[m.stone,0x655863],rock:[m.stone,0x716d79],bed:[m.stone,0x464352]
  }
  for(const [name,[points,indices]] of Object.entries(courses)){
    const verts=points.map(n=>n*.01)
    // Reveal the whole fractured lip once both sides of the oak road fall.
    if(story&&!story.road)for(let i=0;i<verts.length;i+=3)
      if(verts[i+2]-420<z0&&verts[i+1]<2)verts[i+1]=Math.min(-.12,verts[i+1])
    surface(name,verts,indices,...material[name])
  }
  // Raised flags share the height field. Close just the exposed part of
  // each edge, avoiding a second copy of their coordinates in the asset.
  const positions=[],paving=[],broken=[],plates=[],edges=[],core=[]
  const corners=[[0,0],[0,1],[1,1],[1,0]]
  for(const [heights,start,lifts] of field){
    const cut=start===x0&&story?.split
    const width=heights[0].length-1
    const adjacent=[-1,width,1,-width]
    for(let j=0;j<heights.length-1;j++)for(let i=0;i<width;i++){
      if(heights===west ? i<8&&j>=8&&j<16 : i>=limit[j>>3]&&!(heights===collapse&&j>=40))continue
      const tile=j*width+i,lift=lifts[tile]??0
      const a=positions.length/3,levels=[]
      for(const [dx,dz] of corners){
        const u=i+dx,v=j+dz,h=heights[v][u]
        levels.push(h)
        positions.push(start+u*pitch,((cut?Math.min(0,h):h)+lift)*.01,z0+420+v*pitch)
      }
      const depth=Math.min(...levels)
      // Keep the colour changes of the old paving without its raised edges.
      const flag=j*(flat[0].length-1)+i
      const worn=depth>=0&&start===x0&&field!==grids&&i<flat[0].length-1&&lifted[flag]
      const target=depth<-410?core:lift||worn?plates:depth<-29?broken:paving
      // Seed by flag, so untouched debris stays put when the gate falls.
      const rand=cut&&depth<0?random(85+flag*7919):null
      if(!rand||Math.max(...levels)<0)target.push(a,a+1,a+2,a,a+2,a+3)
      else for(const face of [[0,1,2],[0,2,3]]){
        const top=[],pit=[],rim=[]
        for(let n=0;n<3;n++){
          const i=face[n],j=face[(n+1)%3],h=levels[i],k=levels[j]
          ;(h<0?pit:top).push(a+i)
          if((h<0)===(k<0))continue
          const p=V().fromArray(positions,3*(a+i)).lerp(V().fromArray(positions,3*(a+j)),h/(h-k))
          p.y=0;rim.push(p)
          const edge=positions.length/3
          positions.push(p.x,0,p.z);top.push(edge);pit.push(edge)
        }
        for(let k=2;k<top.length;k++)paving.push(top[0],top[k-1],top[k])
        for(let k=2;k<pit.length;k++)target.push(pit[0],pit[k-1],pit[k])
        if(!rim.length)continue
        const drop=V().fromArray(positions,3*(a+face.find(i=>levels[i]<0)))
        for(let k=0;k<2;k++){
          const p=rim[0].clone().lerp(rim[1],(k+rand())/2).lerp(drop,.1+.14*rand())
          const r=.24+.48*rand()
          put(rock,m.stone,p.x,-r*(1+rand()*.4),p.z-420,r,r,r*.85,k?0x8a8290:0x766f79,rand()*6,rand(),rand(),118)
        }
        // Hairline fractures and flat chips stop at the next broken edge.
        if(rand()>.28)continue
        const p=rim[0].clone().lerp(rim[1],.5)
        const angle=Math.atan2(p.x-drop.x,p.z-drop.z)
        for(let i=0;i<5;i++){
          const yaw=angle+(rand()-.5)*1.48,len=.35+rand()*.63,dx=len*Math.sin(yaw),dz=len*Math.cos(yaw)
          const x=p.x+dx,z=p.z+dz-420
          if(z<z0||layout.at(x,z,0)?.id!==85||!layout.clear(x,z,.38,0,0)||courtFloor(story,x-dx/2,z-dz/2)<0)break
          put(cube,m.plain,x-dx/2,.019,z-dz/2,.145-.027*i,.01,len+.045,0x282330,yaw,0,0,100)
          if(i<2)put(rock,m.edge,x,.012,z,.15+rand()*.22,.06,.13+rand()*.14,0x978f87,yaw,0,0,86)
          p.x=x;p.z=z+420
        }
      }
      if(rand&&depth<-190&&rand()<.14){
        const x=start+(i+.5)*pitch,z=z0+(j+.5)*pitch,y=courtFloor(story,x,z)
        const size=.65+rand()*1.9
        put(cube,m.stone,x,Math.min(-1.6,y),z,size,.36+rand()*.57,size*.68,
          rand()<.5?0x938a85:0x6f6974,rand()*6,rand()-.5,rand()-.5,118)
      }
      if(!lift)continue
      for(let k=0;k<4;k++){
        const drop=lift-(lifts[tile+adjacent[k]]??0)
        if(drop<=0)continue
        const b=a+k,c=a+(k+1)%4,d=positions.length/3
        for(const n of [b,c])positions.push(positions[n*3],positions[n*3+1]-drop*.01,positions[n*3+2])
        edges.push(b,d,c,c,d,d+1)
      }
    }
  }
  surface('risers',positions,edges,m.stone,0xad9b89)
  surface('plates',positions,plates,m.floor,0xd4c8b8)
  surface('paving',positions,paving,m.floor,0xbecee1)
  surface('scour',positions,core,m.stone,0x605765)
  surface('spall',positions,broken,m.stone,0x988885)
}

// Only the legacy map still has the two raised slabs on the court ridge.
export function courtHop(map,p,input,blocked){
  if(!map.curtain?.ruins||map.curtain.story||map.at(p.x,p.z,p.y)?.id!==85)return
  const speed=Math.hypot(input.x,input.z)
  if(speed<.1)return
  for(const [axis,side,centre,lo,hi] of [['z','x',-9.5,-421.8,-418.95],['x','z',-391.4,-12.35,-9.5]]){
    if(Math.abs(p[side]-centre)>1.65||Math.abs(input[axis])<.72*speed)continue
    const sign=Math.sign(input[axis])
    for(const edge of [lo,hi]){
      const distance=(edge-p[axis])*sign
      if(distance<0||distance>.79)continue
      const start={x:p.x,y:p.y,z:p.z},end={...start}
      end[axis]=edge+sign*.72
      end[side]=centre+Math.max(-.54,Math.min(.54,start[side]-centre))
      end.y=map.floor(end.x,end.z,false,p.y)
      const rise=end.y-p.y
      const up=(edge===lo)===(sign>0)
      if((up?rise:-rise)<.45||Math.abs(rise)>.66)continue
      const dx=end.x-p.x,dz=end.z-p.z
      for(let i=0;i<=16;i++){
        const x=p.x+dx*i/16,z=p.z+dz*i/16
        if(map.at(x,z,p.y)?.id!==85||!map.clear(x,z,.29,0,p.y)||blocked?.(x,z,p))return
      }
      let t=0
      function ride(dt){
        t=Math.min(.54,t+dt)
        const u=Math.min(1,t/.46),air=4*u*(1-u)
        // Tuck before crossing an uphill nosing, extend before landing.
        const delay=Math.max(0,.26-distance*.45)
        const a=rise>0?Math.max(0,(u-delay)/(1-delay)):Math.min(1,u/(1-delay))
        p.x=start.x+dx*a;p.z=start.z+dz*a
        p.y=start.y+rise*u+.69*air
        const w=Math.min(1,t/.08,(.54-t)/.08)
        ride.pose={weight:w,flow:.44*air,body:[-9,3,.23,.11,0,.6,.22,-.8,-.55,.16,-.72],
          feet:[-1,1].map(s=>({x:s*10,y:(s>0?19:9)*air,z:s*12*air,pitch:.23*air,yaw:s*.06,hold:w}))}
        return t===.54
      }
      ride.courtMetres=Math.hypot(dx,dz)
      ride.heading=Math.atan2(dx,dz)
      return ride
    }
  }
}
