import * as T from './vendor/three.js'
import {courses,heights,lifted} from './court-mesh.js'

// Five by seven bays. The cut east arcade, both thresholds and the oak
// keep their own surfaces. Use the same NW–SE diagonal for feet and faces.
const x0=-26.6,z0=-437,pitch=.95
export function impactHeight(x,z){
  const u=(x-x0)/pitch,v=(z-z0)/pitch
  if(u<0||v<0||u>=40||v>=56)return 0
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const nw=heights[j][i],se=heights[j+1][i+1]
  return ((lifted[j*40+i]??0)+(a>b?nw*(1-a)+heights[j][i+1]*(a-b)+se*b:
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

export function impactCourt({put,m}){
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
  const positions=[],paving=[],broken=[],plates=[],edges=[]
  const corners=[[0,0],[0,1],[1,1],[1,0]]
  const adjacent=[-1,40,1,-40]
  for(let j=0;j<56;j++)for(let i=0;i<40;i++){
    const tile=j*40+i,lift=lifted[tile]??0
    const a=positions.length/3
    for(const [dx,dz] of corners){
      const u=i+dx,v=j+dz
      positions.push(x0+u*pitch,(heights[v][u]+lift)*.01,z0+420+v*pitch)
    }
    const depth=Math.min(heights[j][i],heights[j][i+1],heights[j+1][i],heights[j+1][i+1])
    const target=lift?plates:depth<-29?broken:paving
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
  surface('risers',positions,edges,m.stone,0xad9b89)
  surface('plates',positions,plates,m.floor,0xd4c8b8)
  surface('paving',positions,paving,m.floor,0xbecee1)
  surface('spall',positions,broken,m.stone,0x988885)
}
