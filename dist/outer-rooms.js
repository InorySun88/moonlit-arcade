import * as T from './vendor/three.js'
import {PI,sin,cos,V,join} from './geometry.js'
import {front} from './outer-gate.js'
import {stations} from './outer-stations.js'
import {wallFittings} from './outer-fittings.js'
import {armsReserve} from './outer-arms.js'

const angles={N:0,E:-PI/2,S:PI,W:PI/2}
const gold=0xe8b164,silver=0xbad4ec,wine=0x8d2740
const sides=[-1,1]

export function roomBays(id){
  const [motif,...furniture]=stations[id].split(' ')
  const bays=new Map()
  for(const code of furniture){
    const [,key,slot]=code.match(/^([a-z]+)(\d+[NESW])$/)
    if(!bays.has(slot))bays.set(slot,[])
    bays.get(slot).push(key)
  }
  return {motif,bays}
}

// The working floor, moving doors and stairs are still built by the area.
// A bay can carry a single focal piece or a smaller group on a narrow landing.
export function dressOuterWall(parts){
  const {layout,put,m,kit:k,lanterns}=parts
  armsReserve(parts)
  const fitting=wallFittings(parts)
  const hoop=new T.RingGeometry(.98,1.02,40)
  const compass=join(Array.from({length:8},(_,j)=>k.star.clone()
    .scale(.105,j%2?.147:.332,.075).translate(0,1.734,0).rotateZ(PI*j/4)))
  const rays=join(Array.from({length:16},(_,j)=>k.sunRay.clone()
    .scale(j%2?.51:.797,.601,.036).translate(.536,0,0).rotateZ(PI*j/8)))
  for(const [id,zone] of layout.zones){
    if(id===2)continue
    const {motif,bays}=roomBays(id)
    for(const [slot,items] of bays){
      const tile=zone.cells[Number(slot.slice(0,-1))],angle=angles[slot.at(-1)]
      const dx=sin(angle),dz=cos(angle)
      const xAxis=Math.abs(dx)>.5
      for(const [i,key] of items.entries()){
        const {meshes,size}=fitting(key)
        let u=(i-(items.length-1)/2)*1.359,offset=2.122
        let width=items.length===1?2.7:items.length===2?1.31:1.225
        if(id===0&&key==='eagle'){
          u=i?2.324:-2.324
          width=1.899
        }
        // Prayer Room has a stair on every tile. Use the level returns.
        if(id===11){
          u=slot==='3E'?1.688:-1.25+i*1.03
          width=.954
          offset=slot==='3E'?2.09:1.17
        }
        const x=tile.x+u*dz-offset*dx,z=tile.z-u*dx-offset*dz
        const scale=Math.min(1.18,width/size.x,1.201/size.z)
        const w=size.x*scale,d=size.z*scale,h=size.y*scale
        const range=Math.min(37,16+5*h)
        for(const {g,mat,tint} of meshes)put(g,mat,x,tile.h,z,scale,scale,scale,tint,angle,0,0,range)
        const block=layout.block(x,z,(xAxis?d:w)/2,(xAxis?w:d)/2,h)
        block.layer=tile.h
        if(meshes.some(({mat})=>mat===m.glow)){
          lanterns.push(V(x+dx*.51,tile.h+h*.719,z+dz*.51))
        }
      }
    }
    // Leave the wind warnings, water level, gateway and lift diagrams uncovered.
    if([1,7,8,97,98,99,109,110,221,409,414,450,480,527,534].includes(id))continue
    const floor=zone.cells.filter(t=>!t.steps&&!t.cut&&!t.bridgeGate)
    if(!floor.length)continue
    const lateral=zone.d>zone.w
    // Centre inlays on the hall, including even bay counts. On an irregular
    // floor, use the nearest intact bay rather than spanning a stair or void.
    const cx=(zone.v-46+(zone.d-1)*.5)*7.6,cz=(1-zone.u-(zone.w-1)*.5)*7.6
    const dist=t=>(t.x-cx)**2+(t.z-cz)**2
    const t=floor.reduce((a,b)=>dist(a)<dist(b)?a:b)
    const full=floor.length===zone.w*zone.d
    if(motif==='runner'||motif==='path'){
      const mid=lateral?t.u:t.v
      for(const b of floor){
        if((lateral?b.u:b.v)!==mid)continue
        const q=front(put,b.x,b.h,b.z,lateral?PI/2:0)
        if(motif==='runner')q(parts.plane,m.carpet,0,.016,0,2.432,7.599,1,0xd98979,0,-PI/2,0,41)
        for(const side of sides)q(parts.cube,m.bronze,side*1.081,.021,0,.034,.006,7.598,gold,0,0,0,32)
        q(k.star,m.bronze,0,.028,0,.158,.321,.093,gold,0,-PI/2,0,26)
      }
    }else{
      const face=front(put,full?cx:t.x,t.h,full?cz:t.z)
      const r=full?Math.min(2.226,.515+.437*Math.min(zone.w,zone.d)):.873
      const p=(g,mat,x,y,z,w,h,d,...args)=>face(g,mat,x*r,y,z*r,w*r,h*r,d,...args)
      p(hoop,m.bronze,0,.029,0,1.618,1.618,1,gold,0,-PI/2,0,37)
      p(hoop,m.bronze,0,.029,0,1.767,1.767,1,silver,0,-PI/2,0,37)
      p(compass,m.bronze,0,.033,0,1,1,.061,gold,0,-PI/2,0,31)
      if(motif==='sun'||motif==='eclipse'){
        p(rays,m.bronze,0,.033,0,1,1,.071,gold,0,-PI/2,0,33)
        p(motif==='sun'?k.sun:k.moon,m.bronze,0,.038,0,.512,.512,.084,gold,-.86,-PI/2,0,33)
      }else if(motif==='feather'||motif==='gust'){
        for(const s of sides)p(s>0?k.pinion:k.leftPinion,m.bronze,0,.029,.758,.91,1.491,.028,silver,s*.337,-PI/2,0,28)
        if(motif==='gust')p(k.star,m.bronze,0,.044,0,.254,1.234,.103,gold,0,-PI/2,0,25)
      }else if(motif==='lotus'){
        for(let i=0;i<8;i++)p(k.escutcheon,m.bronze,0,.037,0,.258,1.37,.011,i%2?wine:gold,i*PI/4,-PI/2,0,27)
      }else if(motif==='drop'){
        p(k.garnet,m.bronze,0,.036,1.137,.576,2.274,.024,wine,0,-PI/2,0,31)
        p(k.star,m.bronze,0,.061,0,.268,.457,.036,gold,0,-PI/2,0,27)
      }else{
        p(motif==='star'?k.star:k.moon,m.bronze,0,.036,0,.866,1.091,.113,silver,-.84,-PI/2,0,36)
      }
    }
  }
}
