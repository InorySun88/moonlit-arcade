import * as T from './vendor/three.js'
import {courses,heights,lifted,west} from './court-mesh.js'

// The cut arcade beyond the split paving, both thresholds and the oak
// keep their own surfaces. Use the same NW–SE diagonal for feet and faces.
const x0=-26.6,z0=-437,pitch=.95
const grids=[[heights,x0,lifted],[west,-49.4,{}]]
// The second strike cuts the central bowl. Earlier Royal debris and the
// rough surrounding field already exist. Height and triangles use one set
// of measured vertex samples, never independent visual-only displacement.
const clamp=n=>Math.max(0,Math.min(1,n))
const smooth=n=>{n=clamp(n);return n*n*(3-2*n)}
const earlyHeights=heights.map((row,j)=>row.map((value,i)=>{
  const x=x0+pitch*i,z=z0+pitch*j
  const radius=Math.hypot((x-2.0)/15.4,(z+420.5)/11.2)
  const blend=1-smooth((radius-.65)/.44)
  return Math.round(value*(1-blend)+Math.max(-21,Math.min(19,value))*blend)
}))
const earlyLifted=Object.fromEntries(Object.entries(lifted).map(([key,value])=>{
  const width=heights[0].length-1,i=+key%width,j=Math.floor(+key/width)
  const x=x0+pitch*(i+.5),z=z0+pitch*(j+.5)
  const radius=Math.hypot((x-2)/15.4,(z+420.5)/11.2)
  return [key,Math.round(value*smooth((radius-.65)/.44))]
}))
const earlyGrids=[[earlyHeights,x0,earlyLifted],[west,-49.4,{}]]
// Leave the original observatory cutouts on their existing stone lip.
const limit=[47,46,45,44,45,46,47]
export const arcadeLip=u=>x0+pitch*limit[58-u]
export function impactHeight(x,z,split=true){
  const field=split?grids:earlyGrids
  return x<x0?sample(field[1],x,z):sample(field[0],x,z)
}
function sample([heights,start,lifted],x,z){
  const u=(x-start)/pitch,v=(z-z0)/pitch,width=heights[0].length-1
  if(u<0||v<0||u>=width||v>=heights.length-1)return 0
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const nw=heights[j][i],se=heights[j+1][i+1]
  return ((lifted[j*width+i]??0)+(a>b?nw*(1-a)+heights[j][i+1]*(a-b)+se*b:
    nw*(1-b)+heights[j+1][i]*(b-a)+se*a))*.01
}

// The oak cells span the *whole* rift, but some of the first cell is the
// surviving south shore. Keep only the cap triangles attached to the paving
// seam. Derive both feet and their free edges from the shipped vertices: no
// invisible rectangle, no guessed height, and no extra walkable cliff face.
let bank
function southBank(){
  const [xyz,index]=courses.cap,faces=[],edges=new Map()
  const point=i=>({x:xyz[i*3]*.01,y:xyz[i*3+1]*.01,z:xyz[i*3+2]*.01-420})
  for(let i=0;i<index.length;i+=3){
    const ids=index.slice(i,i+3),[a,b,c]=ids.map(point)
    // One bay on either side of the old tree lane covers the player's disk.
    if(Math.max(a.z,b.z,c.z)!==z0||Math.min(a.z,b.z,c.z)>=z0||
      Math.min(a.x,b.x,c.x)>7.6||Math.max(a.x,b.x,c.x)<-7.6)continue
    const bx=b.x-a.x,bz=b.z-a.z,cx=c.x-a.x,cz=c.z-a.z,D=bx*cz-bz*cx
    if(D>=-1e-6)continue // top faces only
    faces.push({a,bx,bz,cx,cz,by:b.y-a.y,cy:c.y-a.y,D})
    for(let j=0;j<3;j++){
      const u=ids[j],v=ids[(j+1)%3],key=Math.min(u,v)+':'+Math.max(u,v)
      if(edges.has(key))edges.delete(key)
      else edges.set(key,[point(u),point(v)])
    }
  }
  // The south seam has continuous paving on its other side. All other
  // outside edges are cliffs: the complete foot disk must stay behind them.
  return {faces,edges:[...edges.values()].filter(([a,b])=>a.z!==z0||b.z!==z0)}
}
export function southBankHeight(x,z,r=0){
  if(z>z0||z<z0-7.6||Math.abs(x)>7.6)return
  bank??=southBank()
  for(const {a,bx,bz,cx,cz,by,cy,D} of bank.faces){
    const dx=x-a.x,dz=z-a.z,u=(dx*cz-dz*cx)/D,v=(bx*dz-bz*dx)/D
    if(u< -1e-8||v< -1e-8||u+v>1+1e-8)continue
    if(r)for(const [p,q] of bank.edges){
      const ex=q.x-p.x,ez=q.z-p.z,px=x-p.x,pz=z-p.z
      const t=clamp((px*ex+pz*ez)/(ex*ex+ez*ez))
      if((px-ex*t)**2+(pz-ez*t)**2<r*r)return
    }
    return a.y+by*u+cy*v
  }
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

export function impactCourt({put,m,layout}){
  const field=layout?.curtain?.story?.split===false?earlyGrids:grids
  function surface(name,positions,index,mat,tint){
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
  for(const [name,[points,indices]] of Object.entries(courses))
    surface(name,points.map(n=>n*.01),indices,...material[name])
  // Raised flags share the height field. Close just the exposed part of
  // each edge, avoiding a second copy of their coordinates in the asset.
  const positions=[],paving=[],broken=[],plates=[],edges=[],core=[]
  const corners=[[0,0],[0,1],[1,1],[1,0]]
  for(const [heights,start,lifted] of field){
    const width=heights[0].length-1
    const adjacent=[-1,width,1,-width]
    for(let j=0;j<heights.length-1;j++)for(let i=0;i<width;i++){
      if(heights===west ? i<8&&j>=8&&j<16 : i>=limit[j>>3])continue
      const tile=j*width+i,lift=lifted[tile]??0
      const a=positions.length/3
      for(const [dx,dz] of corners){
        const u=i+dx,v=j+dz
        positions.push(start+u*pitch,(heights[v][u]+lift)*.01,z0+420+v*pitch)
      }
      const depth=Math.min(heights[j][i],heights[j][i+1],heights[j+1][i],heights[j+1][i+1])
      const target=depth<-410?core:lift?plates:depth<-29?broken:paving
      target.push(a,a+1,a+2,a,a+2,a+3)
      if(!lift)continue
      for(let k=0;k<4;k++){
        const drop=lift-(lifted[tile+adjacent[k]]??0)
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

// Two broken slabs on the court ridge. The horizontal edges are tile
// boundaries; both contact heights come from the same mesh as walking.
export function courtHop(map,p,input,blocked){
  if(!map.curtain?.ruins||map.curtain.story?.split===false||map.at(p.x,p.z,p.y)?.id!==85)return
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
