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

// Dress the two sides of a real bay independently. The front face stays
// within the collision depth already reserved for the sill or balustrade.
const surrounds={
  watch:['spears','salute','armor','shield','arch','portcullis','barricade','tent','horn','arrow'],
  vespers:['shrine','organ','votive','pew','reliquary','chalice','censer','throne','crown','candelabrum','harp','bell'],
  rookery:['eagle','nest','vane','feather','wing','pennant','pipe'],
  ossuary:['fang','beast','hide','rib','cage','urn'],
  vineyard:['press','bottles','cask','banquet'],
  meridian:['sphere','crescent','telescope','sunclock','hourglass','seal','phase','mirror','crystal'],
  spring:['well','basin','gutter','pump','bucket'],
  trellis:['rose','fan','loom','portrait','frame'],
  gallery:['shelf','chart','scroll','coffer','bench','tablet','hearth'],
  rig:['winch','wheel','chain','rope','anvil','bellows','forge','hook','shutter','lock','chimney']
}
function dressReveals({layout,put,kit:k,m},rooms,fitting){
  const frames=new Map()
  for(const [frame,types] of Object.entries(surrounds))for(const type of types)frames.set(type,frame)
  for(const {cell,other,x,z,h,base,angle,nx,nz,block,exit,port,seal,alcove} of layout.walls){
    if(!block||exit||port||seal||alcove||h!==base)continue
    for(const t of [cell,other]){
      if(!t||t.steps||t.cut||t.bridgeGate||[0,1,2,3,7,8,26,97,98,99,109,110,221,409,414,480].includes(t.id))continue
      const side=t===cell?1:-1
      const edge=nx?(side*nx>0?'E':'W'):side*nz>0?'S':'N'
      if(t.id===5&&edge==='W'||t.id===42&&edge==='E')continue
      const slot=t.zone.cells.indexOf(t)+edge
      const key=rooms.get(t.id).bays.get(slot)?.[0]
      const frame=frames.get(key)
      if(!frame)continue
      const open=block.top<=1.2
      if(open&&(other&&side<0||t.zone.span&&frame!=='rookery'))continue
      const {meshes,size}=fitting(frame)
      const r=side>0?angle:angle+PI
      const depth=open?.174:.694
      const y=open?h+1.109:h
      const w=Math.min(1,6.29/size.x),v=open?.673:1,d=(open?.332:.419)/size.z
      for(const {g,mat,tint} of meshes)put(g,mat,x-nx*side*depth,y,z-nz*side*depth,w,v,d,tint,r,0,0,open?29:33)
      // Capped window bays on the covered terraces stay open in the middle.
      // Adjacent rooms share their sill and can still see one another.
      if(open&&t.zone.canopy&&frame!=='gallery'&&frame!=='rig'){
        const q=front(put,x-nx*side*depth,y,z-nz*side*depth,r)
        const spring=(size.y-1.241)*v
        q(k.archivolt,m.edge,0,spring,0,2.586*w,2.739,.237,0x99939c,0,0,0,49)
        q(k.giltRib,m.bronze,0,spring,.096,2.572*w,2.712,.068,gold,0,0,0,34)
        q(k.garnet,m.bronze,0,spring+2.416,.047,.171,.521,.16,gold,0,0,0,39)
      }
    }
  }
}

// The working floor, moving doors and stairs are still built by the area.
// A bay can carry a single focal piece or a smaller group on a narrow landing.
export function dressOuterWall(parts){
  const {layout,put,m,kit:k,lanterns}=parts
  armsReserve(parts)
  const fitting=wallFittings(parts)
  const rooms=new Map(Object.keys(stations).map(id=>[+id,roomBays(id)]))
  dressReveals(parts,rooms,fitting)
  const hoop=new T.RingGeometry(.98,1.02,40)
  const compass=join(Array.from({length:8},(_,j)=>k.star.clone()
    .scale(.105,j%2?.147:.332,.075).translate(0,1.734,0).rotateZ(PI*j/4)))
  const rays=join(Array.from({length:16},(_,j)=>k.sunRay.clone()
    .scale(j%2?.51:.797,.601,.036).translate(.536,0,0).rotateZ(PI*j/8)))
  const leaf=new T.Shape()
  leaf.moveTo(0,.112)
  leaf.bezierCurveTo(-.183,.467,-.516,.672,0,1.417)
  leaf.bezierCurveTo(.516,.672,.183,.467,0,.112)
  const petals=join(Array.from({length:8},(_,j)=>new T.ShapeGeometry(leaf,8).rotateZ(PI*j/4)))
  const vane=new T.Shape()
  vane.moveTo(0,.042)
  vane.bezierCurveTo(.969,-.186,1.363,.468,.543,1.436)
  vane.bezierCurveTo(.901,.587,.641,.309,0,.042)
  const gale=join(Array.from({length:4},(_,j)=>new T.ShapeGeometry(vane,12).rotateZ(PI*j/2)))
  const rose=join(Array.from({length:8},(_,j)=>k.escutcheon.clone()
    .scale(j%2?.108:.183,j%2?1.166:1.529,.016).rotateZ(PI*j/4)))
  for(const [id,zone] of layout.zones){
    if(id===2)continue
    const {motif,bays}=rooms.get(id)
    for(const [slot,items] of bays){
      const tile=zone.cells[Number(slot.slice(0,-1))],angle=angles[slot.at(-1)]
      const dx=sin(angle),dz=cos(angle)
      const xAxis=Math.abs(dx)>.5
      for(const [i,key] of items.entries()){
        const {meshes,size,light}=fitting(key)
        let u=(i-(items.length-1)/2)*1.359,offset=2.122
        let width=items.length===1?2.7:items.length===2?1.31:1.225
        let depth=1.201,limit=1.18
        if(id===0&&key==='eagle'){
          u=i?2.324:-2.324
          width=1.899
        }
        if(id===4){
          offset=key==='command'?1.616:1.482
          if(key==='command')depth=2.063
          if(slot==='5E')u=2.017
          width=3.112
        }
        if(id===43){
          u=key==='throne'?.379:i?-1.249:1.633
          width=key==='throne'?3.79:2.274
          offset=1.77
          depth=1.92
          limit=1.294
        }
        if(key==='armillary'){
          offset=1.698
          depth=2.389
        }
        if(id===9){
          width=key==='fracture'?5.318:2.046
          offset=1.876
          depth=1.92
          u=key==='fracture'?0:i?1.394:-1.394
        }
        // Every chapel tile carries a stair. Use the four level returns.
        if(id===11){
          u=key==='pew'?0:-.697
          width=key==='pew'?2.563:1.987
          offset=key==='votive'?1.316:slot==='0N'||slot==='1N'?2.593:-2.593
        }
        if(id===13){
          width=1.528
          u=(i-1)*1.682
        }
        if(id===14&&key==='sunclock'){
          width=3.46
          depth=2.252
          limit=1.357
          offset=1.772
        }
        if(id===16&&key==='portcullis'){
          width=4.576
          depth=1.582
          limit=1.722
          offset=1.957
        }
        if(key==='screen'){
          width=5.173
          offset=1.905
        }
        if([24,25,34,36].includes(id)&&items.length===2){
          width=2.397
          u=i?1.392:-1.392
        }
        if(id===26){
          width=3.391
          depth=1.821
          limit=1.576
          offset=1.91
        }
        if(id===29&&slot==='1S')u=1.102
        if(key==='davit'){
          offset=2.604
          u=slot==='0W'?1.176:-.441
          width=3.529
          depth=.92
        }
        if(id===33&&key==='candelabrum'){
          u=slot==='0W'?2.087:-2.087
          offset=.168
          width=2.076
        }
        if(id===33&&key==='crown'){
          u=slot==='3W'?-2.134:2.134
          width=2.827
          depth=1.967
          offset=1.808
          limit=1.367
        }
        if(id===34&&key==='organ'){
          width=4.593
          depth=2.097
          offset=1.714
          limit=1.534
        }
        if(id===46&&key==='hourglass'){
          limit=1.375
          depth=1.761
          offset=1.947
        }
        if(id===55){
          // Leave the turning clearance at the tower bridge behind the scope.
          offset=1.739
          width=1.751
          u=(i-1)*1.883
        }
        const x=tile.x+u*dz-offset*dx,z=tile.z-u*dx-offset*dz
        const scale=Math.min(limit,width/size.x,depth/size.z)
        const w=size.x*scale,d=size.z*scale,h=size.y*scale
        const range=Math.min(37,16+5*h)
        for(const {g,mat,tint} of meshes)put(g,mat,x,tile.h,z,scale,scale,scale,tint,angle,0,0,range)
        const block=layout.block(x,z,(xAxis?d:w)/2,(xAxis?w:d)/2,h)
        block.layer=tile.h
        if(light)lanterns.push(V(x+dx*(light.z*scale+.38),tile.h+light.y*scale,z+dz*(light.z*scale+.38)))
      }
    }
    // Leave the wind warnings, water level, gateway and lift diagrams uncovered.
    if([0,1,7,8,26,33,97,98,99,109,110,125,221,409,414,450,480,527,534].includes(id))continue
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
        const centered=full||id===15
        const q=front(put,centered&&!lateral?cx:b.x,b.h,centered&&lateral?cz:b.z,lateral?PI/2:0)
        if(motif==='runner')q(parts.plane,m.carpet,0,.016,0,2.432,7.599,1,0xd98979,0,-PI/2,0,41)
        for(const side of sides)q(parts.cube,m.bronze,side*1.081,.021,0,.034,.006,7.598,gold,0,0,0,32)
        if(motif==='runner'){
          q(hoop,m.bronze,0,.026,0,.699,.699,1,gold,0,-PI/2,0,26)
          q(k.moon,m.bronze,0,.032,0,.458,.458,.066,gold,-.78,-PI/2,0,26)
          for(const s of sides){
            q(k.star,m.bronze,0,.028,s*.857,.168,.439,.093,gold,0,-PI/2,0,26)
            q(parts.cube,m.bronze,0,.022,s*2.386,.028,.006,2.826,gold,0,0,0,29)
          }
        }else q(k.star,m.bronze,0,.028,0,.158,.321,.093,gold,0,-PI/2,0,26)
      }
    }else{
      // A stair in a corner need not push the rose into another bay.
      // Size it to the closest edge of the actual stair run.
      let radius=Math.min(2.226,.515+.437*Math.min(zone.w,zone.d))
      for(const tile of zone.cells){
        if(tile.bridgeGate){radius=0;break}
        for(const s of tile.steps??[]){
          const w=s.dx?s.length:s.width,d=s.dx?s.width:s.length
          // Step coordinates mark the high end, not the centre.
          const x=s.x-s.dx*s.length/2,z=s.z-s.dz*s.length/2
          const gap=Math.hypot(Math.max(0,Math.abs(cx-x)-w/2),Math.max(0,Math.abs(cz-z)-d/2))
          radius=Math.min(radius,(gap-.07)/2.096)
        }
      }
      const centered=zone.cells.length===zone.w*zone.d&&radius>.661
      const face=front(put,centered?cx:t.x,t.h,centered?cz:t.z)
      const r=centered?radius:.873
      const p=(g,mat,x,y,z,w,h,d,...args)=>face(g,mat,x*r,y,z*r,w*r,h*r,d,...args)
      p(hoop,m.bronze,0,.029,0,1.618,1.618,1,gold,0,-PI/2,0,37)
      p(hoop,m.bronze,0,.029,0,1.767,1.767,1,silver,0,-PI/2,0,37)
      p(compass,m.bronze,0,.033,0,1,1,.061,gold,0,-PI/2,0,31)
      // Scribed sight lines run up to the central emblem and stop just
      // short of the walls. Leave broken floors and stairs unbridged.
      if(full&&Math.min(zone.d,zone.w)>1){
        for(const a of [0,PI/2]){
          const reach=(a?zone.d:zone.w)*3.8-1.491
          const start=1.781*r
          const q=front(put,cx,t.h,cz,a)
          for(const s of sides){
            const z=s*(start+reach)*.5
            for(const k of sides)q(parts.cube,m.bronze,k*.077,.021,z,.026,.005,reach-start,0xc29255,0,0,0,29)
            q(k.star,m.bronze,0,.032,s*reach,.206,.574,.044,gold,0,-PI/2,0,36)
            q(hoop,m.bronze,0,.025,s*reach,.291,.291,1,gold,0,-PI/2,0,27)
          }
        }
      }
      if(motif==='star'){
        p(rose,m.bronze,0,.038,0,1,1,.6,gold,0,-PI/2,0,32)
        p(k.star,m.bronze,0,.056,0,.719,.719,.046,silver,0,-PI/2,0,27)
      }else if(motif==='sun'||motif==='eclipse'){
        p(rays,m.bronze,0,.033,0,1,1,.071,gold,0,-PI/2,0,33)
        p(motif==='sun'?k.sun:k.moon,m.bronze,0,.038,0,.512,.512,.084,gold,-.86,-PI/2,0,33)
      }else if(motif==='feather'){
        for(const s of sides){
          p(s>0?k.pinion:k.leftPinion,m.bronze,0,.029,.758,.91,1.491,.028,silver,s*.337,-PI/2,0,28)
          p(s>0?k.rachis:k.leftRachis,m.bronze,0,.051,.758,.921,1.491,.023,gold,s*.337,-PI/2,0,28)
        }
      }else if(motif==='gust'){
        p(gale,m.bronze,0,.037,0,1,1,1,gold,0,-PI/2,0,29)
        p(gale,m.bronze,0,.043,0,.596,.596,1,silver,-.48,-PI/2,0,29)
        p(hoop,m.bronze,0,.047,0,.324,.324,1,gold,0,-PI/2,0,29)
      }else if(motif==='lotus'){
        p(petals,m.bronze,0,.031,0,1,1,1,gold,0,-PI/2,0,31)
        p(petals,m.bronze,0,.037,0,.761,.761,1,wine,PI/8,-PI/2,0,31)
        p(k.sun,m.bronze,0,.044,0,.349,.349,.051,gold,0,-PI/2,0,31)
      }else if(motif==='drop'){
        p(k.garnet,m.bronze,0,.036,1.137,.576,2.274,.024,wine,0,-PI/2,0,31)
        p(k.star,m.bronze,0,.061,0,.268,.457,.036,gold,0,-PI/2,0,27)
      }else{
        p(k.moon,m.bronze,0,.036,0,.866,1.091,.113,silver,-.84,-PI/2,0,36)
      }
    }
  }
}
