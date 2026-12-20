import * as T from './vendor/three.js'
import {PI,sin,cos,V,join} from './geometry.js'
import {front} from './outer-gate.js'
import {stations,spacing} from './outer-stations.js'
import {wallFittings} from './outer-fittings.js'
import {armsReserve} from './outer-arms.js'

const angles={N:0,E:-PI/2,S:PI,W:PI/2}
const gold=0xe8b164,silver=0xbad4ec,wine=0x8d2740
const sides=[-1,1]

export function roomBays(id){
  const [motif,...furniture]=stations[id].split(' ')
  const bays=new Map()
  for(const code of furniture){
    const [,key,slot]=code.match(/^([a-z]+)(\d+[NESWC])$/)
    if(!bays.has(slot))bays.set(slot,[])
    bays.get(slot).push(key)
  }
  return {motif,bays}
}

// Dress the two sides of a real bay independently. The front face stays
// within the collision depth already reserved for the sill or balustrade.
const surrounds={
  watch:['spears','salute','armor','shield','arch','portcullis','barricade','tent','horn','arrow','pinnacle','dummy'],
  vespers:['shrine','alcove','organ','votive','pew','reliquary','chalice','censer','throne','crown','candelabrum','harp','bell','lantern','standard','tattered'],
  rookery:['eagle','nest','perch','vane','feather','wing','pennant','signal','pipe'],
  ossuary:['fang','talon','beast','corbel','hide','rib','ribwall','antler','buttress','cage','urn','ruin','fallen','shards'],
  vineyard:['press','bottles','cask','banquet'],
  meridian:['sphere','crescent','telescope','sunclock','hourglass','seal','blackseal','phase','mirror','crystal','rime'],
  spring:['well','basin','font','gutter','spillway','funnel','pump','bucket','gargoyle','regulator'],
  trellis:['rose','bower','fan','loom','torn','portrait','frame'],
  gallery:['shelf','damp','chart','scroll','coffer','bench','tablet','hearth','rubbing','volute'],
  rig:['winch','wheel','flywheel','chain','snapped','rope','rigging','anvil','bellows','forge','waxpot','kiln','hook','shutter','stained','lock','hatch','chimney','kindling']
}
function dressReveals({layout,put,kit:k,m,cube,lanterns},rooms,fitting){
  const frames=new Map(),amber=new T.Color(2.68,1.027,.292)
  for(const [frame,types] of Object.entries(surrounds))for(const type of types)frames.set(type,frame)
  for(const {cell,other,x,z,h,base,angle,nx,nz,block,exit,port,seal,alcove} of layout.walls){
    if(!block||exit||port||seal||alcove)continue
    // A shared parapet can only carry one pair of posts.
    let framed=false
    for(const t of [cell,other]){
      if(!t||t.steps||t.cut||t.bridgeGate||[0,1,2,3,7,8,26,97,98,99,109,110,221,409,414,480].includes(t.id))continue
      const side=t===cell?1:-1
      const edge=nx?(side*nx>0?'E':'W'):side*nz>0?'S':'N'
      if(t.id===5&&edge==='W'||t.id===42&&edge==='E'||(t.id===230||t.id===239)&&edge==='N')continue
      const bay=t.zone.cells.indexOf(t),slot=bay+edge
      if(t.id===473&&slot==='18N'||t.id===518&&(slot==='13N'||slot==='14N'))continue // Full-height hearths.
      // Keep the distant lit windows and the clock dial in the lookout frame.
      if((t.id===232||t.id===500)&&slot==='10N'||t.id===488&&slot==='1E')continue
      if(t.id===521&&edge==='N')continue // Seven vintages already line this wall.
      // Leave the broken chalice, sluice, wreck, eagle and key hooks exposed.
      if(t.id===525&&slot==='7N'||[527,529,531,533].includes(t.id)&&edge==='N')continue
      if(t.id===534&&slot==='0W'||(t.id===535||t.id===538)&&edge==='E')continue
      if(t.id===537&&edge==='N'||t.id===540&&edge==='W')continue // Silver dies and the keeper's drawers.
      const key=rooms.get(t.id).bays.get(slot)?.[0]
      // In the wine shafts a higher adjoining landing can share one solid
      // wall all the way up to the lower room's ceiling.
      const cellar=t.id>=452&&t.id<=486&&t.zone.grotto||t.id===471&&edge==='W'||
        t.id>=512&&t.id<=540&&(t.zone.grotto||t.zone.inside)
      const low=t.h<h&&!(cellar&&t.h===base&&block.top>=8.93)
      const open=!low&&block.top<=1.2
      // The customs walk and rain galleries have continuous open arcades.
      // Fill only exposed parapets, never the gate to a neighbouring room.
      const pressShaft=t.id===329&&['9N','15E','16W','22S'].includes(slot)
      const colonnade=open&&!other&&(
        pressShaft||
        [164,167,170,173,176,178,188,189,195,197,273,274,275,279,281,282,285,287].includes(t.id)||
        t.id>=291&&t.id<=305||t.id>=308&&t.id<=328||t.id>=330&&t.id<=387||
        t.id>=389&&t.id<=438||t.id>=449&&t.id<=451||t.id===471||t.id===472||t.id===476||t.id===479||
        t.id>=490&&t.id<=498&&!(t.id===494&&slot==='7N')||t.id>=500&&t.id<=502&&!(t.id===502&&slot==='1E')||
        t.id===504||t.id===506||t.id===508||t.id===509||t.id===510||t.id===511&&slot!=='3N'||
        t.id===306&&edge==='E'||
        // The moon crossing already has a staggered screen on each side.
        t.id===278&&(edge==='N'?bay>=3:bay<4)||
        t.id===284&&(edge==='N'?bay<1||bay>3:bay<5||bay>8)||
        t.id===286&&(edge==='N'?bay<4:bay>=3)||
        t.id>=202&&t.id<=267&&![210,221,229,233,234,238,247,248,259].includes(t.id)
      )
      const arcade=colonnade||t.zone.canopy||[103,107,111,164,176,183,189].includes(t.id)
      // At these four bays rock fills the space above the rail. Set the
      // decoration against that rock instead of burying it behind the vein.
      const crag=[191,193,194,198].includes(t.id)
      if(t.id===503&&open){
        // Windblown snow lies on the coping. The icicles hang inside the rail.
        const q=front(put,x,h,z,side>0?angle:angle+PI)
        q(cube,m.plain,0,1.14,0,7.041,.127,.512,0xf5f9ff,0,0,0,39)
        for(let i=-3;i<=3;i++){
          const u=i*.922+.191*sin(5*bay+i),drop=.246+.126*cos(i*2+bay)
          q(k.abacus,m.plain,u,1.174,.017,1.094,.136,.546,0xe8f5ff,0,0,0,35)
          q(k.garnet,m.plain,u+.113,1.126-drop,.268,.104,drop,.085,0xc9f2fe,0,0,0,32)
        }
      }
      const trim=frames.get(key)
      const wineCellar=cellar&&![461,465,486,515,524,526,527,530,536,539].includes(t.id)
      const vault=(cellar||t.id>=439&&t.id<=451)&&!open&&!low
      const frame=vault?(wineCellar?'winevault':'saltvault'):pressShaft?'vineyard':colonnade&&(!trim||trim==='gallery'||trim==='rig')?'loggia':trim
      if(!frame)continue
      if(open&&(framed||t.zone.span&&frame!=='rookery'&&!arcade&&t.id!==166))continue
      if(low&&(h-t.h<3.82||t.h!==base))continue
      if(open)framed=true
      const {meshes,size}=fitting(frame)
      const r=side>0?angle:angle+PI
      const depth=crag&&open?.899:open?.174:low?.468:.694
      const y=open?h+1.109:t.h
      const w=Math.min(1,6.29/size.x),v=pressShaft?1.33:open?.673:low?Math.min(.83,(h-t.h-.106)/size.y):1
      const d=(crag&&open?.207:open?.332:low?.138:.419)/size.z
      for(const {g,mat,tint} of meshes)put(g,mat,x-nx*side*depth,y,z-nz*side*depth,w,v,d,tint,r,0,0,open&&arcade?39:33)
      if(vault)for(const s of sides){
        const a=s*2.629*w
        lanterns.push(V(x-nx*side*1.277+a*cos(r),y+2.885*v,z-nz*side*1.277-a*sin(r)))
      }
      if(t.id===448&&key==='brazier'&&!open||t.id===464&&slot==='13N'){
        const q=front(put,x-nx*side*1.021,y,z-nz*side*1.021,r)
        const top=low?4.212:6.873,hem=t.id===464?3.83:2.141
        q(cube,m.bronze,0,top,0,2.327,.092,.083,gold,0,0,0,37)
        for(const s of sides)q(k.star,m.bronze,s*1.16,top,.021,.123,.228,.068,gold,0,0,0,33)
        q(k.pennon,m.bronze,0,hem,0,.897,top-hem,.652,gold,0,0,0,39)
        q(k.pennon,m.plain,0,hem+.1,.042,.83,top-hem-.1,.642,wine,0,0,0,39)
        q(k.moon,m.bronze,0,top-.772,.132,.493,.482,.136,gold,0,0,.823,34)
      }
      // Capped window bays on the covered terraces stay open in the middle.
      // Adjacent rooms share their sill and can still see one another.
      if(open&&arcade&&frame!=='gallery'&&frame!=='rig'&&!(t.id===500&&slot==='11N')){
        const q=front(put,x-nx*side*depth,y,z-nz*side*depth,r)
        const spring=(size.y-1.241)*v
        q(k.archivolt,m.edge,0,spring,.041,2.586*w,2.739,.237,0x99939c,0,0,0,37)
        q(k.giltRib,m.bronze,0,spring,.096,2.572*w,2.712,.068,gold,0,0,0,34)
        q(k.garnet,m.bronze,0,spring+2.416,.047,.171,.521,.16,gold,0,0,0,34)
        if(pressShaft||frame==='vespers'||frame==='meridian'||frame==='watch'||frame==='loggia'){
          q(cube,m.bronze,0,spring+2.226,.021,.056,.593,.056,gold,0,0,0,32)
          q(k.lampBell,m.bronze,0,spring+1.626,.021,.927,1.32,.927,gold,0,0,0,31)
          q(k.garnet,m.glow,0,spring+1.094,.036,.125,.563,.131,amber,0,0,0,30)
          lanterns.push(V(x-nx*side*(depth+.38),y+spring+1.094,z-nz*side*(depth+.38)))
        }
      }
    }
  }
}

// The working floor, moving doors and stairs are still built by the area.
// A bay can carry a single focal piece or a smaller group on a narrow landing.
export function dressOuterWall(parts){
  const {layout,put,m,kit:k,lanterns}=parts
  const firstFitting=layout.blocks.length
  armsReserve(parts)
  const fitting=wallFittings(parts)
  const rooms=new Map(Object.keys(stations).map(id=>[+id,roomBays(id)]))
  dressReveals(parts,rooms,fitting)
  const island={width:3.08,depth:3.08,limit:1.53}
  const medallions={83:1.507,237:3.871,250:4.289,252:3.132,254:3.526,261:3.951,267:3.238,
    268:2.165,305:3.064,315:2.417,319:1.934,325:3.178,330:3.316,334:3.821,339:3.779,341:3.382,343:3.927,
    361:3.239,365:2.848,369:2.568,371:2.799,375:3.131,377:2.958,380:2.414,381:3.695,382:2.493,384:3.259,
    389:3.475,391:2.424,393:3.369,395:3.421,396:3.721,398:3.051,401:2.38,402:2.613,404:3.179,
    406:3.907,408:4.012,409:2.84,410:2.978,412:4.273,413:3.166,416:2.332,417:2.117,418:3.441,
    422:3.181,423:2.323,425:1.801,427:2.634,428:3.227,430:2.786,431:3.429,432:3.606,434:3.961,
    436:2.346,437:1.287,439:1.587,440:2.447,442:2.619,444:3.119,446:3.021,447:2.439,448:3.277,
    452:3.468,453:2.792,455:3.052,456:1.894,457:2.619,459:2.139,
    461:3.082,462:3.453,465:2.341,466:3.619,469:2.976,470:3.253,473:3.852,482:2.052,486:2.414,
    489:2.128,491:2.372,493:1.489,494:3.106,497:2.267,498:3.312,499:1.589,500:3.476,
    502:2.472,503:1.412,504:3.832,506:3.379,510:2.662,
    514:2.553,516:2.337,518:2.203,519:1.237,521:2.764,523:2.716,
    524:2.619,525:3.316,526:2.808,533:2.854,536:2.387,537:2.575,538:3.153,540:2.734}
  const gusts={165:10.813,168:12.514,178:5.969,231:11.128,294:3.752,439:5.617,487:2.629,489:4.341}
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
  // Individual vanes leave narrow stone cuts between the inlays. A
  // curved silver shaft ties the two unequal sides into one flight feather.
  const quill=[]
  const spine=y=>.169*y*y-.114
  for(const s of sides)for(let j=0;j<13;j++){
    const y=-1.016+j*.151
    const end=y+.467+.12*sin(j*.144)
    const u=spine(y),v=spine(end)+s*(.141+.272*sin(PI*(j+1)/14))*(s<0?.88:1)
    const barb=new T.Shape()
    barb.moveTo(u,y)
    barb.quadraticCurveTo(v,y+.154,v,end)
    barb.quadraticCurveTo((u+v)*.5,y+.24,spine(y+.135),y+.135)
    quill.push(new T.ShapeGeometry(barb,7))
  }
  const plume=join(quill)
  const spinePath=new T.Shape()
  spinePath.moveTo(spine(-1.466),-1.466)
  spinePath.quadraticCurveTo(-.571,0,spine(1.411),1.411)
  spinePath.quadraticCurveTo(-.255,0,spine(-1.466),-1.466)
  const shaft=new T.ShapeGeometry(spinePath,29)
  const vane=new T.Shape()
  vane.moveTo(0,.042)
  vane.bezierCurveTo(.969,-.186,1.363,.468,.543,1.436)
  vane.bezierCurveTo(.901,.587,.641,.309,0,.042)
  const gale=join(Array.from({length:4},(_,j)=>new T.ShapeGeometry(vane,12).rotateZ(PI*j/2)))
  // Long brass strokes curl back on themselves around the wind rose.
  const curl=new T.Shape()
  curl.moveTo(.334,0)
  curl.bezierCurveTo(.866,-.066,1.248,.542,.808,.839)
  curl.bezierCurveTo(.474,1.03,.278,.639,.536,.561)
  curl.bezierCurveTo(.306,.659,.499,1.006,.794,.817)
  curl.bezierCurveTo(1.202,.52,.843,.014,.334,.019)
  const swirl=new T.ShapeGeometry(curl,14)
  const sweep=new T.Shape()
  sweep.moveTo(0,.126)
  sweep.bezierCurveTo(.262,.658,.619,-.891,1,.107)
  sweep.bezierCurveTo(.604,-.796,.278,.746,0,.126)
  const stream=new T.ShapeGeometry(sweep,26)
  const bead=new T.Shape()
  bead.moveTo(0,1.289)
  bead.bezierCurveTo(-.23,.427,-1.538,-1.074,0,-1.074)
  bead.bezierCurveTo(1.538,-1.074,.23,.427,0,1.289)
  const tear=new T.ShapeGeometry(bead,16)
  const rose=join(Array.from({length:8},(_,j)=>k.escutcheon.clone()
    .scale(j%2?.108:.183,j%2?1.166:1.529,.016).rotateZ(PI*j/4)))
  for(const [id,zone] of layout.zones){
    if(id===2)continue
    const {motif,bays}=rooms.get(id)
    for(const [slot,items] of bays){
      const tile=zone.cells[Number(slot.slice(0,-1))]
      const shared=slot.endsWith('C')
      const angle=shared?0:angles[slot.at(-1)]
      const dx=sin(angle),dz=cos(angle)
      const xAxis=Math.abs(dx)>.5
      for(const [i,key] of items.entries()){
        const {meshes,size,light}=fitting(key)
        const pose=spacing[id]
        const {u,offset=2.122,width=items.length===1?2.7:items.length===2?1.31:1.225,
          depth=1.201,limit=1.18}=pose?.[slot]??(shared?island:pose?.[key]??pose?.all??{})
        const shift=Array.isArray(u)?u[i]:u??(i-(items.length-1)/2)*1.359
        const x=tile.x+(shared?3.8:shift*dz-offset*dx)
        const z=tile.z-(shared?3.8:shift*dx+offset*dz)
        const scale=Math.min(limit,width/size.x,depth/size.z)
        const w=size.x*scale,d=size.z*scale,h=size.y*scale
        const range=Math.min(37,16+5*h)
        for(const {g,mat,tint} of meshes)put(g,mat,x,tile.h,z,scale,scale,scale,tint,angle,0,0,range)
        const block=layout.block(x,z,(xAxis?d:w)/2,(xAxis?w:d)/2,h)
        block.layer=tile.h
        if(light)lanterns.push(V(x+dx*(light.z*scale+.38),tile.h+light.y*scale,z+dz*(light.z*scale+.38)))
      }
    }
    // These stair bridges have no complete floor tile. Mark the flat
    // returns beside the hoists, clear of both ramps and their guardrails.
    if(id===31||id===55){
      const x=id===55?-53.75:-46.275
      for(const z of id===55?[15.2]:[-60.8,-54.05]){
        const q=front(put,x,zone.height,z)
        q(hoop,m.bronze,0,.025,0,.565,.565,1,gold,0,-PI/2,0,27)
        q(id===55?k.star:k.moon,m.bronze,0,.037,0,.343,.376,.083,silver,.44,-PI/2,0,24)
      }
    }
    // Leave the wind warnings, water level, gateway and lift diagrams uncovered.
    if([0,1,7,8,26,33,97,98,99,109,110,125,221,283,414,450,480,527,534].includes(id))continue
    const floor=zone.cells.filter(t=>!t.steps&&!t.cut&&!t.bridgeGate)
    if(!floor.length)continue
    // The violet aisle runs between the thrones and the central feather.
    const lateral=id!==266&&zone.d>zone.w
    // Centre inlays on the hall, including even bay counts. On an irregular
    // floor, use the nearest intact bay rather than spanning a stair or void.
    const cx=(zone.v-46+(zone.d-1)*.5)*7.6,cz=(1-zone.u-(zone.w-1)*.5)*7.6
    const dist=t=>(t.x-cx)**2+(t.z-cz)**2
    const t=floor.reduce((a,b)=>dist(a)<dist(b)?a:b)
    const full=floor.length===zone.w*zone.d
    if(id===28||id===131||id===136){
      const q=front(put,cx,t.h,cz)
      q(parts.plane,m.carpet,0,.013,0,15.199,2.432,1,0xd98979,PI,-PI/2,0,41)
      for(const s of sides)for(const d of sides)q(parts.cube,m.bronze,4.34*d,.022,1.081*s,6.513,.006,.036,gold,0,0,0,38)
      q(hoop,m.bronze,0,.032,0,1.2,1.2,1,gold,0,-PI/2,0,31)
      q(id===28?petals:rose,m.bronze,0,.041,0,.681,.681,.031,gold,.21,-PI/2,0,32)
    }
    if(id===318){
      // The broad carpet leads through the pouring gate. The centre of
      // the bunch sits in the gap between the paired wine spouts.
      const q=front(put,cx,t.h,cz)
      q(parts.plane,m.carpet,0,.016,0,45.599,4.962,1,0xe5697e,PI,-PI/2,0,56)
      for(const s of sides){
        for(const z of [2.11,2.33])q(parts.cube,m.bronze,0,.023,s*z,45.592,.007,.044,gold,0,0,0,53)
        for(const j of sides){
          q(parts.cube,m.bronze,1.881*s,.024,.953*j,4.199,.009,.057,gold,-s*j*.47,0,0,47)
          for(let i=1;i<=5;i++){
            const x=3.8*i*s
            q(k.star,m.bronze,x,.036,j*1.656,.131,.221,.074,gold,0,-PI/2,0,42)
            q(parts.cube,m.bronze,x+s*.942,.026,j*.521,.048,.006,2.15,gold,s*j*1.067,0,0,44)
            q(parts.cube,m.bronze,x-s*.942,.026,j*.521,.048,.006,2.15,gold,-s*j*1.067,0,0,44)
          }
        }
        q(k.escutcheon,m.bronze,s*.337,.038,-.819,.293,.895,.061,gold,s*.93,-PI/2,0,39)
      }
      for(let row=0;row<4;row++)for(let j=0;j<=row;j++){
        const x=(j-row*.5)*.426,z=1.029-row*.403
        q(parts.disc,m.bronze,x,.034,z,.209,.209,1,gold,0,-PI/2,0,40)
        q(parts.disc,m.plain,x,.04,z,.17,.17,1,wine,0,-PI/2,0,40)
      }
      continue
    }
    if(id===366){
      // The two clipped corners leave the full length of the carpet
      // intact. The wards of the key point at the east lock.
      const q=front(put,cx,t.h,cz)
      parts.chandelier(cx,t.h+5.389,cz,1.274)
      q(parts.plane,m.carpet,0,.016,0,4.498,53.185,1,0xdc6977,0,-PI/2,0,62)
      for(const s of sides){
        for(const a of [1.873,2.089])q(parts.cube,m.bronze,s*a,.024,0,.047,.007,53.179,gold,0,0,0,58)
        for(let i=1;i<=6;i++){
          const z=s*i*3.8
          for(const j of sides){
            q(parts.cube,m.bronze,j*.797,.029,z,.048,.008,4.114,gold,j*s*(i%2?1:-1)*PI*.126,0,0,42)
            if(i%2)q(k.star,m.bronze,j*1.584,.036,z+s*1.9,.279,.579,.072,gold,0,-PI/2,0,41)
          }
        }
      }
      for(const a of [.771,1.057])q(hoop,m.bronze,0,.032,-1.074,a,a,1,gold,0,-PI/2,0,45)
      q(k.star,m.bronze,0,.041,-1.074,.576,.652,.116,gold,0,-PI/2,0,44)
      q(parts.cube,m.bronze,0,.038,1.115,.156,.013,2.349,gold,0,0,0,43)
      for(const z of [1.459,1.981])q(parts.cube,m.bronze,.317,.039,z,.747,.014,.182,gold,0,0,0,43)
      continue
    }
    if(id===517||id===539){
      // The vats and sunken bells stand on the centreline. Mark the gaps where the
      // taster can reach the rim and keep each drop in sight.
      const q=front(put,cx,t.h,cz)
      for(const x of [-7.6,0,7.6]){
        for(const r of [2.537,2.682])q(hoop,m.bronze,x,.029,0,r,r,1,gold,0,-PI/2,0,41)
        for(const s of sides){
          q(k.star,m.bronze,x,.042,s*2.619,.256,.593,.052,gold,0,-PI/2,0,36)
          q(parts.cube,m.bronze,x,.024,s*3.933,.038,.006,2.427,gold,0,0,0,34)
        }
      }
      for(const s of sides){
        q(tear,m.bronze,s*3.8,.032,0,.927,1.46,1,gold,0,-PI/2,0,39)
        q(tear,m.plain,s*3.8,.042,0,.861,1.33,1,id===539?0x298198:wine,0,-PI/2,0,37)
        q(k.star,m.bronze,s*3.8,.049,.379,.307,.481,.033,gold,0,-PI/2,0,32)
      }
      continue
    }
    if(id===513){
      // End each strip at the scales. The ochre and crimson inspection
      // channels are raised above the cloth at the south fork.
      const q=front(put,cx,t.h,cz)
      for(const s of sides){
        q(parts.plane,m.carpet,s*13.06,.016,0,11.876,2.796,1,0xc98173,PI,-PI/2,0,42)
        for(const v of sides)q(parts.cube,m.bronze,s*13.06,.023,v*1.337,11.866,.006,.043,gold,0,0,0,42)
        for(const x of [9.086,13.06,17.034]){
          q(hoop,m.bronze,s*x,.031,0,.739,.739,1,gold,0,-PI/2,0,35)
          q(k.star,m.bronze,s*x,.042,0,.453,.881,.082,gold,PI/2,-PI/2,0,35)
        }
      }
      continue
    }
    if(motif==='runner'||motif==='path'){
      const mid=lateral?t.u:t.v
      // A stair at the outer edge needn't displace the runner into the
      // next row. Check the centreline against the actual stair rectangle.
      const centered=full||id===15||id===220||zone.cells.length===zone.w*zone.d&&zone.cells.every(b=>
        !b.bridgeGate&&!b.steps?.some(s=>{
          const gap=lateral?Math.abs(s.z-s.dz*s.length/2-cz):Math.abs(s.x-s.dx*s.length/2-cx)
          return gap<1.24+((lateral?s.dz:s.dx)?s.length:s.width)/2
        }))
      for(const b of centered?zone.cells:floor){
        if((lateral?b.u:b.v)!==mid)continue
        const q=front(put,centered&&!lateral?cx:b.x,b.h+(id===392?.041:0),centered&&lateral?cz:b.z,lateral?PI/2:0)
        const silk=id===390||id===392||id===394||id===400||id===426||id===429||id===479||id===492||id===508||id===531||id===535
        if(motif==='runner')q(parts.plane,m.carpet,0,.016,0,silk?3.616:2.432,7.599,1,id===266?0xe79aff:0xd98979,0,-PI/2,0,41)
        for(const side of sides)q(parts.cube,m.bronze,side*(silk?1.711:1.081),.021,0,.034,.006,7.598,gold,0,0,0,32)
        if(id===484){
          // The snapped chain flanks the narrow culvert.
          for(const s of sides)for(const j of sides){
            q(parts.cube,m.bronze,s*1.061,.025,j*1.871,.047,.007,3.841,gold,s*j*.248,0,0,31)
            q(hoop,m.bronze,s*1.534,.033,j*3.512,.251,.251,1,gold,0,-PI/2,0,34)
            q(k.star,m.bronze,s*1.534,.042,j*3.512,.124,.206,.049,gold,0,-PI/2,0,31)
          }
          continue
        }
        if(id===464){
          // Split the cart marks around the live drain and iron grating.
          for(const s of sides){
            q(parts.cube,m.bronze,s*2.937,.022,0,.054,.009,7.596,gold,0,0,0,35)
            q(k.star,m.bronze,s*2.937,.046,0,.697,.719,.079,gold,0,-PI/2,0,39)
            q(hoop,m.bronze,s*2.937,.032,0,.679,.679,1,gold,0,-PI/2,0,36)
            for(const j of sides)q(parts.cube,m.bronze,s*1.728,.028,j*1.88,.047,.008,4.249,gold,s*j*.508,0,0,34)
          }
          continue
        }
        if(id===379||id===421||silk){
          // Pair each moon with a long gold lozenge and two rows of stars.
          for(const s of sides)for(const j of sides){
            q(parts.cube,m.bronze,.541*s,.026,j*1.9,.047,.007,3.926,gold,-s*j*.277,0,0,35)
            q(k.star,m.bronze,s*(silk?1.306:1.727),.041,j*1.9,.344,.529,.061,gold,0,-PI/2,0,35)
          }
        }
        if(motif==='runner'){
          q(hoop,m.bronze,0,.026,0,.699,.699,1,gold,0,-PI/2,0,26)
          q(k.moon,m.bronze,0,.032,0,.458,.458,.066,gold,-.78,-PI/2,0,26)
          for(const s of sides){
            q(k.star,m.bronze,0,.028,s*.857,.168,.439,.093,gold,0,-PI/2,0,26)
            q(parts.cube,m.bronze,0,.022,s*2.386,.028,.006,2.826,gold,0,0,0,29)
          }
        }else{
          q(k.star,m.bronze,0,.028,0,.158,.321,.093,gold,0,-PI/2,0,26)
          if([164,167,170,173,176,185,186,189,191,200,206,224,227,246,314,332,333,335,340,342,344,346,349,352,362,363,374,415,420,424,433,435,438,441,443,445,449,451,454,458,460,463,467,468,471,472,474,475,476,477,478,481,483,485,488,495,496,501,505,507,509,512,515,520,522,528,529,530,532].includes(id)){
            for(const s of sides)for(const j of sides){
              q(parts.cube,m.bronze,j*.552,.024,s*.552,.037,.007,1.536,gold,-s*j*PI/4,0,0,31)
            }
            q(hoop,m.bronze,0,.028,0,.414,.414,1,gold,0,-PI/2,0,28)
          }
        }
      }
      if(id===495){
        // The closed gate below the battlements is traced in brass.
        const q=front(put,cx,t.h,cz)
        q(hoop,m.bronze,0,.037,0,2.158,2.158,1,gold,0,-PI/2,0,39)
        for(let j=-2;j<=2;j++){
          const h=1.79-.135*j*j
          q(parts.cube,m.bronze,j*.761,.051,0,.072,.006,h*2,gold,0,0,0,37)
          q(k.star,m.bronze,j*.761,.054,h,.181,.437,.07,gold,0,-PI/2,0,37)
        }
      }
      if(id===405||id===411){
        const q=front(put,cx,t.h,cz)
        for(const s of sides){
          q(k.star,m.bronze,s*7.6,.032,0,.619,.414,.062,gold,0,-PI/2,0,33)
          q(parts.cube,m.bronze,s*(id===405?9.25:13),.025,0,id===405?18.5:26,.008,.046,gold,0,0,0,41)
          for(const j of sides)q(parts.cube,m.bronze,s*1.618,.028,j*.547,3.401,.006,.069,gold,-j*s*.325,0,0,35)
        }
        q(k.star,m.bronze,0,.036,0,2.034,1.193,.087,gold,0,-PI/2,0,39)
      }
      if(id===335||id===362||id===426||id===475){
        const q=front(put,cx,t.h,cz)
        for(let j=-2;j<=2;j++){
          const z=j*7.6
          q(hoop,m.bronze,0,.032,z,1.318,1.318,1,gold,0,-PI/2,0,36)
          for(const s of sides){
            q(parts.cube,m.bronze,4.359*s,.024,z,5.924,.007,.032,gold,0,0,0,36)
            q(k.star,m.bronze,7.522*s,.034,z,.696,.287,.087,gold,0,-PI/2,0,36)
          }
        }
      }
      if(id===370||id===373||id===374||id===385||id===399||id===400||id===415||id===435||id===443||id===483){
        const q=front(put,cx,t.h,cz)
        const span=id===374||id===400||id===415||id===435?10.144:6.431
        for(const z of id===370||id===399||id===415?[0]:[-3.8,3.8]){
          for(const s of sides)for(const j of sides){
            q(parts.cube,m.bronze,s*(span+1.046)*.5,.026,z+j*1.081,span-1.046,.007,.036,gold,0,0,0,32)
            q(k.star,m.bronze,s*1.081,.032,z+j*1.081,.268,.424,.068,gold,0,-PI/2,0,30)
          }
          q(hoop,m.bronze,0,.028,z,1.422,1.422,1,gold,0,-PI/2,0,36)
          q(k.moon,m.bronze,0,.038,z,.841,.866,.078,gold,-.744,-PI/2,0,35)
        }
      }
      if(id===376){
        const q=front(put,cx,t.h,cz)
        for(const s of [-1,0,1]){
          const z=s*7.6
          for(const j of sides)for(const v of sides){
            q(parts.cube,m.bronze,j*3.629,.026,z+v*1.081,5.109,.007,.042,gold,0,0,0,36)
            q(parts.cube,m.bronze,j*1.694,.03,z+v*1.694,.04,.008,3.783,gold,-j*v*PI/4,0,0,36)
          }
        }
      }
      if(id===397){
        const q=front(put,cx,t.h,cz)
        for(const s of sides)for(const j of sides){
          q(stream,m.bronze,10.732*s,.034,j*.318,9.67,j*s*3.635,1,gold,s>0?PI:0,-PI/2,0,36)
        }
      }
      if(id===355||id===387||id===509){
        const q=front(put,cx,t.h,cz)
        for(const s of sides){
          for(const r of [7.418,7.719]){
            q(parts.cube,m.bronze,s*r,.023,0,.04,.007,26.131,gold,0,0,0,39)
            q(parts.cube,m.bronze,0,.023,s*r,26.131,.007,.04,gold,0,0,0,39)
          }
          for(const j of sides){
            q(hoop,m.bronze,s*7.6,.033,j*7.6,.866,.866,1,gold,0,-PI/2,0,37)
            q(k.star,m.bronze,s*7.6,.038,j*7.6,.661,.74,.048,gold,0,-PI/2,0,36)
          }
        }
      }
      if(id===321||id===327||id===356){
        // The brass cart tracks bend on a pair of return loops. Keep
        // them inside the level floor even where the corners are cut away.
        const q=front(put,cx,t.h,cz)
        const bend=new T.RingGeometry(.971,1.029,18,1,0,PI/2)
        for(const s of sides){
          for(const x of [8.67,8.96])q(parts.cube,m.bronze,s*x,.021,0,.041,.006,19.82,gold,0,0,0,38)
          for(const j of sides){
            const angle=s<0?j<0?PI/2:PI:j<0?0:-PI/2
            for(const r of [1.07,1.36]){
              q(bend,m.bronze,s*7.6,.024,j*9.91,r,r,1,gold,angle,-PI/2,0,38)
              q(parts.cube,m.bronze,s*4.346,.023,j*(9.91+r),6.508,.006,.041,gold,0,0,0,39)
            }
            q(k.star,m.bronze,s*8.815,.034,j*5.246,.332,.679,.05,gold,0,-PI/2,0,36)
          }
          q(parts.cube,m.bronze,s*6.283,.023,0,8.82,.007,.035,gold,0,0,0,37)
          q(hoop,m.bronze,s*8.815,.034,0,.57,.57,1,gold,0,-PI/2,0,36)
        }
      }
      if(id===296||id===299){
        const q=front(put,cx,t.h,cz)
        if(id===296){
          for(let j=0;j<4;j++){
            const phi=j*PI/2+.11
            q(swirl,m.bronze,0,.039,0,5.597,5.597,1,gold,phi,-PI/2,0,37)
            q(swirl,m.bronze,0,.039,0,5.34,5.34,1,gold,phi,-PI/2,0,37)
          }
        }else{
          for(const j of sides)for(const s of sides){
            if(j===1)q(parts.cube,m.bronze,s*3.396,.023,0,.039,.009,22.568,gold,0,0,0,37)
            q(parts.cube,m.bronze,s*5.873,.022,j*3.396,10.834,.007,.039,gold,0,0,0,37)
            q(hoop,m.bronze,s*3.396,.029,j*3.396,.789,.789,1,gold,0,-PI/2,0,36)
            q(k.star,m.bronze,s*3.396,.038,j*3.396,.732,.732,.045,silver,0,-PI/2,0,36)
          }
        }
        q(hoop,m.bronze,0,.035,0,1.673,1.673,1,gold,0,-PI/2,0,40)
        q(k.star,m.bronze,0,.051,0,1.5,1.51,.073,gold,0,-PI/2,0,36)
      }
      if(id===287){
        // The meal is served around the edges. Keep the two axes free
        // between the doors, with an inset moon at their crossing.
        const q=front(put,cx,t.h,cz)
        q(parts.plane,m.carpet,0,.019,0,37.996,2.432,1,0xcc8076,PI,-PI/2,0,42)
        for(const s of sides){
          for(const j of sides)q(parts.cube,m.bronze,s*10.661,.023,j*1.081,16.557,.006,.034,gold,0,0,0,39)
          for(const gap of [7.6,15.2]){
            q(hoop,m.bronze,s*gap,.027,0,.727,.727,1,gold,0,-PI/2,0,37)
            q(k.star,m.bronze,s*gap,.036,0,.671,.671,.062,gold,0,-PI/2,0,35)
          }
        }
        q(parts.disc,m.plain,0,.045,0,2.421,2.421,1,0x5d1f29,0,-PI/2,0,42)
        for(const r of [2.176,2.331,2.458])q(hoop,m.bronze,0,.053,0,r,r,1,gold,0,-PI/2,0,41)
        q(k.moon,m.bronze,0,.063,0,1.544,1.633,.092,gold,.691,-PI/2,0,39)
      }
      if(id===280){
        const q=front(put,cx,t.h,cz,PI/2)
        for(const s of sides)for(const j of sides){
          const b=front(put,cx+s*7.6,t.h,cz,PI/2)
          b(parts.cube,m.bronze,.773*j,.031,1.764,.036,.008,4.959,gold,j*.766,0,0,34)
          b(parts.cube,m.bronze,.773*j,.031,-1.764,.036,.008,4.959,gold,-j*.766,0,0,34)
        }
        q(k.moon,m.bronze,0,.051,0,1.073,1.061,.094,gold,.77,-PI/2,0,34)
      }
      if(id===266){
        const q=front(put,cx,t.h,cz)
        q(parts.disc,m.plain,0,.036,0,1.921,1.921,1,0x592939,0,-PI/2,0,34)
        for(const r of [1.881,2.036])q(hoop,m.bronze,0,.052,0,r,r,1,gold,0,-PI/2,0,34)
        q(k.moon,m.bronze,0,.059,0,1.264,1.361,.111,gold,-.821,-PI/2,0,34)
        q(k.star,m.bronze,.371,.063,-.278,.461,.669,.067,silver,0,-PI/2,0,34)
        for(const s of sides){
          q(plume,m.bronze,3.759*s,.039,0,.817,1.078,1,gold,-s*PI/2,-PI/2,0,42)
          q(shaft,m.bronze,3.759*s,.049,0,.817,1.078,1,silver,-s*PI/2,-PI/2,0,42)
        }
      }
      if(id===260){
        const q=front(put,cx,t.h,cz)
        for(const s of [-1,0,1]){
          const d=s*15.2
          for(const r of [.979,1.244])q(hoop,m.bronze,0,.027,d,r,r,1,gold,0,-PI/2,0,36)
          q(s?k.moon:k.star,m.bronze,0,.041,d,.72,.832,.079,silver,-.712*s,-PI/2,0,36)
          for(const j of sides)q(k.star,m.bronze,0,.036,d+1.639*j,.156,.33,.061,gold,0,-PI/2,0,33)
        }
      }
      if(id===220){
        const q=front(put,cx,t.h,cz)
        for(const s of sides){
          q(parts.plane,m.carpet,0,.016,s*6.421,2.432,10.41,1,0xd98979,0,-PI/2,0,41)
          for(const j of sides)q(parts.cube,m.bronze,j*1.081,.021,s*6.421,.034,.006,10.41,gold,0,0,0,35)
          for(const d of [3.8,7.6,10.94]){
            q(k.star,m.bronze,0,.032,s*d,.179,.347,.083,gold,0,-PI/2,0,31)
            q(hoop,m.bronze,0,.028,s*d,.449,.449,1,gold,0,-PI/2,0,30)
          }
        }
        q(hoop,m.bronze,0,.038,0,1.431,1.431,1,gold,0,-PI/2,0,36)
      }
      // The broken pipes face a double-lined turn between two ranks of
      // fallen capitals. Neither turn reaches the stair in the south bay.
      if(id===236){
        const q=front(put,cx,t.h,cz)
        for(const s of sides){
          for(const j of sides){
            q(parts.cube,m.bronze,j*1.081,.022,s*6.067,.034,.006,9.943,gold,0,0,0,35)
            q(parts.cube,m.bronze,j*5.917,.022,s*7.598,9.581,.006,.036,gold,0,0,0,35)
            q(hoop,m.bronze,j*10.945,.033,s*7.598,.417,.417,1,gold,0,-PI/2,0,35)
            q(k.star,m.bronze,j*10.945,.044,s*7.598,.175,.283,.031,silver,0,-PI/2,0,34)
          }
          q(hoop,m.bronze,0,.033,s*7.598,.817,.817,1,gold,0,-PI/2,0,35)
          q(k.star,m.bronze,0,.045,s*7.598,.331,.776,.036,gold,0,-PI/2,0,34)
        }
      }
      if([206,209,211,219,228,236,239,244,246,253,255,258,264,273,288,293,300,301,307,316,321,322,324,327,333,342,344,346,349,351,355,356,387,397,407,420,421,424,426,429,433,438,441,445,449,451,454,458,463,467,468,471,472,474,475,476,477,478,481,483,485,488,492,496,501,505,507,509,515,520,522,528,529,532,535].includes(id)){
        const q=front(put,cx,t.h,cz+(id===324?2.842:0))
        for(const r of [1.716,1.822])q(hoop,m.bronze,0,.036,0,r,r,1,gold,0,-PI/2,0,31)
        q(k.moon,m.bronze,0,.043,0,1.102,1.212,.093,gold,-.73,-PI/2,0,31)
      }
    }else{
      // A stair in a corner need not push the rose into another bay.
      // Size it to the closest edge of the actual stair run.
      let radius=medallions[id]??Math.min(2.226,.515+.437*Math.min(zone.w,zone.d))
      if(motif==='feather'&&![...bays.keys()].some(key=>key.endsWith('C'))){
        radius=Math.min(4.55,1.026*Math.min(zone.w,zone.d))
      }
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
      // These chamfered courts have a complete central span.
      const centered=(zone.cells.length===zone.w*zone.d||[168,229,231,250,319,323,334,343,409,434,473].includes(id))&&radius>.661
      const face=front(put,centered?cx:t.x,t.h+([328,350,357,359,367,386,393,434,473,482].includes(id)?.038:0),id===487?cz-1.386:centered?cz:t.z)
      const r=centered?radius:.873
      const p=(g,mat,x,y,z,w,h,d,...args)=>face(g,mat,x*r,y,z*r,w*r,h*r,d,...args)
      p(hoop,m.bronze,0,.029,0,1.618,1.618,1,gold,0,-PI/2,0,37)
      p(hoop,m.bronze,0,.029,0,1.767,1.767,1,silver,0,-PI/2,0,37)
      p(compass,m.bronze,0,.033,0,1,1,.061,gold,0,-PI/2,0,31)
      // Scribed sight lines run up to the central emblem and stop just
      // short of the walls. Leave broken floors and stairs unbridged.
      if((full||[252,254,295,298,302,369,375,377,378,380,383,384,386,388,389,393,395,396,398,401,402,404,406,413,416,417,418,427,428,430,431,432,434,436,439,440,442,444,446,447,448,452,453,455,456,457,459,462,465,466,469,470,473,490,491,497,498,504,506,514,516,518,519,521,523,533,536,537].includes(id))&&Math.min(zone.d,zone.w)>1){
        for(const a of [0,PI/2]){
          const stair=a?id===389||id===406||id===427||id===436||id===440||id===456||id===457||id===465||id===497||id===521:id===298||id===302||id===418||id===431||id===436||id===447
          const reach=(a?zone.d:zone.w)*3.8-(stair?4.976:1.491)
          const start=1.781*r
          if(reach<start+.352)continue
          const q=front(put,cx,t.h,cz,a)
          for(const s of sides){
            if(a&&(id===516||id===519))continue // Keep the presses and the four vats clear.
          if(!a&&(id===473||id===482||id===410&&s<0))continue // Leave the drain or clock face visible.
            const z=s*(start+reach)*.5
            for(const k of sides)q(parts.cube,m.bronze,k*.077,.021,z,.026,.005,reach-start,0xc29255,0,0,0,29)
            q(k.star,m.bronze,0,.032,s*reach,.206,.574,.044,gold,0,-PI/2,0,36)
            q(hoop,m.bronze,0,.025,s*reach,.291,.291,1,gold,0,-PI/2,0,27)
          }
        }
      }
      if(motif==='star'){
        if(id===431)for(const s of sides){
          face(parts.cube,m.bronze,s*3.8,.022,0,.046,.006,40.546,gold,0,0,0,44)
          for(const d of [-15.2,-7.6,7.6,15.2]){
            face(parts.cube,m.bronze,s*4.658,.024,d,9.316,.006,.042,gold,0,0,0,40)
            face(k.star,m.bronze,s*3.8,.034,d,.414,.623,.049,gold,0,-PI/2,0,39)
          }
        }
        if(id===304)for(const s of sides){
          face(parts.cube,m.bronze,s*19.4,.024,0,33.983,.006,.046,gold,0,0,0,45)
          for(let j=1;j<=4;j++){
            face(k.star,m.bronze,s*7.6*j,.032,0,.565,.877,.059,silver,0,-PI/2,0,42)
            face(hoop,m.bronze,s*7.6*j,.025,0,.683,.683,1,gold,0,-PI/2,0,40)
          }
        }
        if(id===284){
          for(const s of sides){
            face(parts.cube,m.bronze,0,.023,s*1.458,75.31,.009,.046,gold,0,0,0,42)
            for(let j=-9;j<=9;j++){
              const x=j*3.8
              face(hoop,m.bronze,x,.032,s*1.458,.224,.224,1,gold,0,-PI/2,0,37)
              face(parts.drum,m.bronze,x,.048,s*1.458,.155,.039,.155,silver,0,0,0,37)
            }
          }
        }
        p(rose,m.bronze,0,.038,0,1,1,.6,gold,0,-PI/2,0,32)
        p(k.star,m.bronze,0,.056,0,.719,.719,.046,silver,0,-PI/2,0,27)
      }else if(motif==='sun'||motif==='eclipse'){
        if(id===493||id===499){
          // The sun line runs between the rails of both narrow crossings.
          const span=zone.d*3.8-.117
          for(const s of sides){
            const from=1.796*r
            face(parts.cube,m.bronze,s*(from+span)/2,.024,0,span-from,.007,.049,gold,0,0,0,39)
            if(id===499)for(let j=0;j<3;j++){
              const x=s*(j*7.6+3.8)
              for(const d of sides)face(stream,m.bronze,x,.037,d*.159,3.734,2.623,1,gold,s*d>0?PI:0,-PI/2,0,38)
            }
          }
        }
        if(id===357){
          for(const s of sides){
            face(parts.cube,m.bronze,s*9.414,.023,0,13.959,.007,.043,gold,0,0,0,40)
            face(k.moon,m.bronze,s*5.781,.041,0,.861,.947,.067,gold,s<0?PI:0,-PI/2,0,37)
            for(const d of [8.282,14.619])face(k.star,m.bronze,s*d,.043,0,.702,.457,.053,gold,0,-PI/2,0,38)
          }
        }
        if(id===339||id===343||id===347||id===384||id===434||id===446||id===448||id===462||id===473||id===482||id===494||id===506||id===510){
          // Bronze studs mark the hours on the outer edge of the altar
          // shadow. Leave the old king's chalice in the middle of it.
          for(let j=0;j<24;j++){
            const a=j*PI/12,x=2.098*sin(a),z=2.098*cos(a)
            p(k.star,m.bronze,x,.047,z,j%3?.043:.115,j%3?.109:.394,.064,gold,a,-PI/2,0,38)
            if(j%3===0)p(hoop,m.bronze,x,.036,z,.184,.184,1,gold,0,-PI/2,0,38)
          }
          if(id===339)for(const j of sides)for(const s of sides){
            face(parts.cube,m.bronze,j*7.6,.023,s*7.6,11.012,.008,.04,gold,-s*j*PI/4,0,0,40)
            face(k.star,m.bronze,j*7.6,.043,s*7.6,.633,.879,.067,gold,0,-PI/2,0,39)
          }
        }
        p(rays,m.bronze,0,.033,0,1,1,.071,gold,0,-PI/2,0,33)
        if(id===510){
          p(parts.disc,m.plain,0,.045,0,.576,.576,1,0x151227,0,-PI/2,0,37)
          p(hoop,m.bronze,0,.054,0,.584,.584,1,gold,0,-PI/2,0,36)
        }else p(motif==='sun'?k.sun:k.moon,m.bronze,0,.038,0,.512,.512,.084,gold,-.86,-PI/2,0,33)
      }else if(motif==='feather'){
        p(plume,m.bronze,0,.039,0,1.058,1,1,gold,-.676,-PI/2,0,36)
        p(shaft,m.bronze,0,.046,0,1.058,1,1,silver,-.676,-PI/2,0,36)
        if(id===290){
          for(const s of sides){
            face(plume,m.bronze,.346*s,.041,9.993*s,1.636,2.194,1,gold,-.581,-PI/2,0,44)
            face(shaft,m.bronze,.346*s,.05,9.993*s,1.636,2.194,1,silver,-.581,-PI/2,0,44)
            face(hoop,m.bronze,0,.042,15.204*s,.713,.713,1,gold,0,-PI/2,0,43)
          }
        }
        if(id===274||id===490||id===511)for(const s of sides){
          const reach=id===511?5.919:s>0?7.639:5.132
          face(stream,m.bronze,0,.036,.162*s,reach,4.931,1,gold,s>0?0:PI,-PI/2,0,35)
          face(k.star,m.bronze,s*(reach+.101),.043,-s*.302,.229,.429,.082,gold,0,-PI/2,0,34)
        }
      }else if(motif==='gust'){
        p(gale,m.bronze,0,.037,0,1,1,1,gold,0,-PI/2,0,29)
        p(gale,m.bronze,0,.043,0,.596,.596,1,silver,-.48,-PI/2,0,29)
        p(hoop,m.bronze,0,.047,0,.324,.324,1,gold,0,-PI/2,0,29)
        if([201,204,205,208,213,217,222,226,241,251,256,265,270,275,276,289,291,292,360].includes(id)){
          // The two arms of the wind rose follow the long axis. They end
          // inside the landings and stay below the stair openings.
          const w=Math.max(zone.d,zone.w)*3.8-5.799
          for(const a of [0,PI]){
            const q=front(put,cx,t.h,cz,a+(lateral?0:PI/2))
            q(stream,m.bronze,.436,.039,0,w,5.424,1,gold,0,-PI/2,0,43)
            q(stream,m.bronze,.817,.035,.898,w*.808,4.391,1,gold,0,-PI/2,0,42)
            q(k.star,m.bronze,w+.474,.034,-.621,.32,.446,.054,silver,.67,-PI/2,0,39)
          }
        }else if([165,168,172,174,175,178,199,215,231,234,238,248,263,294,439,487,489].includes(id)){
          const n=id===168||id===178||id===487||id===489?2:4
          const size=gusts[id]??7.145
          for(let j=0;j<n;j++){
            const angle=2*PI*j/n+(n===2?.927:.217)
            face(swirl,m.bronze,0,.054,0,size,size,1,gold,angle,-PI/2,0,46)
            face(swirl,m.bronze,0,.052,0,size*.83,size*.946,1,0xa07a48,angle+.144,-PI/2,0,44)
          }
        }
      }else if(motif==='lotus'){
        if(id===430)for(const s of sides){
          for(const j of sides){
            face(parts.cube,m.bronze,s*7.048,.022,j*3.8,14.096,.006,.039,gold,0,0,0,40)
            face(k.star,m.bronze,s*7.6,.034,j*3.8,.616,.877,.061,gold,0,-PI/2,0,40)
          }
          face(parts.cube,m.bronze,s*7.6,.023,0,.043,.006,12.663,gold,0,0,0,39)
        }
        if(id===393||id===396||id===408||id===428||id===432)for(const s of sides){
          const x=7.6*s
          face(parts.cube,m.bronze,0,.022,x,id===393?37.68:id===408?34.827:25.119,.006,.036,gold,0,0,0,41)
          face(parts.cube,m.bronze,x,.023,0,.038,.006,id===393?18.802:24.892,gold,0,0,0,41)
          for(const j of sides)face(k.star,m.bronze,x,.036,j*7.6,.876,.952,.091,gold,0,-PI/2,0,43)
        }
        if(id===398||id===404){
          for(const s of sides){
            for(const d of id===398?[7.6,15.2]:[7.6]){
              face(parts.cube,m.bronze,0,.021,s*d,19.473,.006,.037,gold,0,0,0,39)
              for(const j of [-1,0,1]){
                face(k.star,m.bronze,j*7.6,.036,s*d,.614,.843,.071,gold,0,-PI/2,0,39)
                face(hoop,m.bronze,j*7.6,.034,s*d,.663,.663,1,gold,0,-PI/2,0,39)
              }
            }
          }
        }
        p(petals,m.bronze,0,.031,0,1,1,1,gold,0,-PI/2,0,31)
        p(petals,m.bronze,0,.037,0,.761,.761,1,wine,PI/8,-PI/2,0,31)
        p(k.sun,m.bronze,0,.044,0,.349,.349,.051,gold,0,-PI/2,0,31)
      }else if(motif==='drop'){
        if([315,319,320,326,336,337,341,354,358,359,367,368,372,375,377,378,381,386,401,406,409,412,422,425,452,453,455,456,457,466,469,502,514,523,524,526,536].includes(id)){
          for(const s of sides){
            for(const j of sides)p(parts.cube,m.bronze,s*1.227,.024,j*1.227,3.449,.007,.048,gold,s*j*PI/4,0,0,37)
            p(k.star,m.bronze,s*2.453,.037,0,.44,.226,.06,gold,0,-PI/2,0,34)
          }
        }
        if(id===437)for(const s of sides){
          face(parts.cube,m.bronze,0,.022,s*6.069,.044,.006,7.568,gold,0,0,0,36)
          face(parts.cube,m.bronze,0,.023,s*3.8,5.82,.006,.057,gold,0,0,0,36)
          face(hoop,m.bronze,0,.029,s*3.8,.561,.561,1,gold,0,-PI/2,0,31)
          face(k.star,m.bronze,0,.038,s*3.8,.537,.694,.09,gold,0,-PI/2,0,31)
        }
        if(id===419)for(const s of sides){
          face(parts.cube,m.bronze,0,.023,s*3.264,.058,.007,2.721,gold,0,0,0,29)
          face(k.star,m.bronze,0,.038,s*3.481,.284,.599,.041,gold,0,-PI/2,0,29)
        }
        if(id===417){
          for(const s of sides){
            face(parts.cube,m.plain,s*3.8,.016,0,.233,.006,19.074,wine,0,0,0,39)
            face(parts.cube,m.plain,0,.017,s*3.8,16.852,.006,.233,wine,0,0,0,39)
            for(const j of sides){
              face(parts.cube,m.bronze,s*3.8+j*.118,.022,0,.043,.006,19.074,gold,0,0,0,39)
              face(parts.cube,m.bronze,0,.023,s*3.8+j*.118,16.852,.006,.043,gold,0,0,0,39)
              face(hoop,m.bronze,s*3.8,.032,j*3.8,.653,.653,1,gold,0,-PI/2,0,38)
              face(k.star,m.bronze,s*3.8,.041,j*3.8,.688,.721,.071,gold,0,-PI/2,0,39)
            }
          }
        }
        if(id===371||id===375||id===413||id===422){
          for(const s of sides)for(const j of sides){
            face(parts.cube,m.bronze,s*6.178,.023,j*6.178,.039,.008,12.356,gold,0,0,0,39)
            face(parts.cube,m.bronze,s*6.178,.024,j*6.178,12.356,.008,.039,gold,0,0,0,39)
            face(hoop,m.bronze,s*6.178,.031,j*6.178,.737,.737,1,gold,0,-PI/2,0,38)
            face(k.star,m.bronze,s*6.178,.038,j*6.178,.761,.917,.077,gold,0,-PI/2,0,39)
          }
        }
        // Keep the sluice grate, chain bearings and crank lane clear.
        if(id===409)for(const s of sides){
          for(const j of sides){
            face(parts.cube,m.bronze,13.424*s,.023,j*7.6,21.453,.006,.044,gold,0,0,0,39)
            for(const x of [7.6,15.2,22.8]){
              face(k.star,m.bronze,x*s,.034,j*7.6,.528,.896,.077,gold,0,-PI/2,0,39)
            }
          }
          for(const x of [7.6,15.2])face(parts.cube,m.bronze,s*x,.022,0,.044,.006,32.276,gold,0,0,0,41)
        }
        if(id===403)for(const s of sides){
          face(parts.cube,m.bronze,s*6.61,.024,0,9.528,.007,.044,gold,0,0,0,38)
          face(hoop,m.bronze,s*7.6,.029,0,1.207,1.207,1,gold,0,-PI/2,0,37)
          face(tear,m.bronze,s*7.6,.036,0,.677,.791,1,gold,0,-PI/2,0,37)
          face(tear,m.plain,s*7.6,.041,0,.558,.676,1,0x315773,0,-PI/2,0,37)
        }
        if(id===381||id===412){
          // The vat occupies the centre of the lower hall.
          for(const s of sides){
            face(parts.cube,m.bronze,0,.024,12.73*s,.039,.008,11.863,gold,0,0,0,46)
            for(const z of [10.92,16.132]){
              face(tear,m.bronze,0,.039,z*s,1.153,1.773,1,gold,0,-PI/2,0,44)
              face(tear,m.plain,0,.046,z*s,.982,1.541,1,wine,0,-PI/2,0,44)
            }
          }
        }
        if(id===383){
          for(const x of [-7.6,0,7.6])for(const j of [-1.5,-.5,.5,1.5]){
            face(tear,m.bronze,x,.036,7.6*j,.638,.981,1,gold,0,-PI/2,0,41)
            face(tear,m.plain,x,.043,7.6*j,.523,.821,1,wine,0,-PI/2,0,40)
          }
        }
        if(id===328||id===350||id===359){
          for(const s of sides)for(let j=1;j<=3;j++){
            const z=4.051*s*j,d=1.308-.243*j
            face(tear,m.bronze,0,.037,z,d,d*1.38,1,gold,0,-PI/2,0,40)
            face(tear,m.plain,0,.043,z,d*.854,d*1.195,1,j===1?wine:0x394971,0,-PI/2,0,39)
          }
        }
        if(id===309||id===364){
          // The inlaid trail follows the channel between the two stairs.
          for(const s of sides){
            face(parts.cube,m.bronze,0,.023,9.764*s,.039,.009,13.979,gold,0,0,0,44)
            for(let j=1;j<=2;j++){
              const z=7.6*s*j
              face(tear,m.bronze,0,.034,z,.922,1.135,1,gold,0,-PI/2,0,44)
              face(tear,m.plain,0,.04,z,.807,1.012,1,id===309&&s>0?0x376786:wine,0,-PI/2,0,44)
              face(k.star,m.bronze,0,.04,z-2.183*s,.278,.671,.062,gold,0,-PI/2,0,44)
            }
          }
        }
        if(id===286){
          for(const s of sides){
            face(parts.cube,m.bronze,13.831*s,.018,0,23.749,.006,.048,gold,0,0,0,37)
            for(let j=1;j<=6;j++){
              face(hoop,m.bronze,j*3.8*s,.031,0,.304,.304,1,gold,0,-PI/2,0,36)
              face(k.star,m.bronze,j*3.8*s,.043,0,.314,j%2?.694:1.318,.068,gold,0,-PI/2,0,36)
            }
          }
        }
        p(tear,m.bronze,0,.036,0,1,1,1,gold,0,-PI/2,0,38)
        p(tear,m.bronze,0,.041,0,.917,.916,1,id===523?0x211627:id===524||id===526||id===536?0x20777f:wine,0,-PI/2,0,38)
        p(k.garnet,m.bronze,0,.05,.863,.451,1.845,.021,id===523?0x56314a:id===524||id===526||id===536?0x83c7c1:0xc0173e,0,-PI/2,0,35)
        p(k.star,m.bronze,0,.073,.246,.268,.457,.036,gold,0,-PI/2,0,32)
      }else{
        p(k.moon,m.bronze,0,.036,0,.866,1.091,.113,id===250||id===330||id===365?gold:silver,-.84,-PI/2,0,36)
        if(id===444||id===461)for(const s of sides)for(const j of sides){
          face(parts.cube,m.bronze,s*3.8,.024,j*5.697,.05,.007,11.394,gold,0,0,0,34)
          face(parts.cube,m.bronze,s*4.816,.026,j*7.6,9.632,.007,.052,gold,0,0,0,34)
          face(k.star,m.bronze,s*3.8,.038,j*7.6,.619,.791,.057,gold,0,-PI/2,0,34)
        }
        if(id===503){
          for(const s of sides){
            face(parts.cube,m.bronze,s*12.786,.023,0,20.017,.006,.043,gold,0,0,0,36)
            for(const x of [7.6,15.2])face(k.star,m.bronze,s*x,.038,0,.467,.866,.083,silver,0,-PI/2,0,34)
          }
        }
        if(id===389||id===418||id===465||id===470||id===486||id===521||id===525||id===533||id===537||id===540){
          for(let j=0;j<16;j++){
            const a=j*PI/8,x=2.151*sin(a),z=2.151*cos(a)
            p(petals,m.bronze,x,.04,z,j%2?.118:.207,j%2?.118:.207,1,gold,a,-PI/2,0,46)
            p(k.star,m.bronze,x,.045,z,.048,.127,.034,silver,a,-PI/2,0,38)
          }
        }
        if(id===382)face(k.star,m.bronze,.782,.053,-.817,1.017,1.681,.087,gold,.21,-PI/2,0,36)
        if(id===369)for(const s of sides){
          face(hoop,m.bronze,0,.039,7.6*s,1.663,1.663,1,gold,0,-PI/2,0,39)
          face(k.moon,m.bronze,0,.05,7.6*s,1.217,1.347,.114,gold,s*.89,-PI/2,0,39)
          for(const d of [12.17,15.2,22.8]){
            face(k.star,m.bronze,0,.038,s*d,.838,.899,.057,gold,0,-PI/2,0,41)
            face(hoop,m.bronze,0,.031,s*d,.79,.79,1,gold,0,-PI/2,0,39)
          }
        }
        if(id===278)for(const s of sides){
          for(const j of sides)face(parts.cube,m.bronze,s*16.516,.021,j*.127,29.22,.009,.045,gold,0,0,0,40)
          for(let i=1;i<=4;i++){
            face(hoop,m.bronze,s*i*7.6,.034,0,.552,.552,1,gold,0,-PI/2,0,39)
            face(k.star,m.bronze,s*i*7.6,.047,0,.887,.337,.056,silver,0,-PI/2,0,39)
          }
        }
        if(id===250){
          face(k.star,m.bronze,.432,.053,-.442,.629,1.103,.087,silver,0,-PI/2,0,36)
          for(let j=0;j<8;j++){
            const a=j*PI/4
            face(k.star,m.bronze,9.013*sin(a),.064,9.013*cos(a),.316,j%2?.618:1.073,.034,gold,a,-PI/2,0,42)
          }
        }
      }
    }
  }
  for(let i=firstFitting;i<layout.blocks.length;i++)layout.blocks[i].outerFitting=true
}
