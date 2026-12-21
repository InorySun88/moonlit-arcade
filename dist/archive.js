import * as T from './vendor/three.js'
import {PI,V,fade,grid,join,sin,cos} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {skyline} from './avenue-skyline.js'
import {bookPanels} from './archive-panels.js'
import {elevations} from './archive-plan.js'
import {buildOrrery} from './archive-orrery.js'
import {furnishArchive} from './archive-furnish.js'

const brass=0xba7943,gold=0xefbc70,silver=0xbfcde3,stone=0x777a94,slate=0x38354e,oak=0x602f37
const iris=new T.Color(1.65,.45,4.1),ice=new T.Color(.35,1.71,3.4),ember=new T.Color(3.2,1.32,.29)
const sides=[-1,1],bay=7.6,half=3.8
const finishes={
  // Floor, livery, vault height, marble.
  entry:[0xc6aed7,0x512772,32,0xd8cae7],script:[0xf9bd8a,0x721e3f,14,0xe1ac7a],
  ink:[0x81a5cb,0x193f6c,11,0x92c1f3],index:[0x95c1ae,0x20544f,17,0x8ac3b8],
  well:[0xd0c4e3,0x542d73,30.56,0xd7c6f3],sky:[0x96afce,0x2e4763,0,silver],
  score:[0xe4aa89,0x89234f,16,0xeac194],ban:[0xbc899c,0x591b45,23,0xc08aab]
}
// A borrowed navigation index must group exactly the tile references supplied
// to this mount, in the same column and layer order. Edited or synthetic maps
// fall back to the original grouping; no index is cached by the renderer.
export function archiveColumns({tiles,archiveGrid:g}){
  // Very sparse/large authoring fixtures should use the ordinary Map instead.
  if(g?.columns instanceof Map&&tiles.size===g.count&&g.count<=65535&&g.span>0&&g.span<=g.count*8){
    const used=new Uint16Array(g.span),order=g.columns.keys()
    let match=true,remaining=tiles.size
    for(const t of tiles.values()){
      const k=t.j*256+t.i,n=used[k-g.first]++,col=g.columns.get(k)
      if(!(n<col?.length)||col[n]!==t){match=false;break}
      if(n===0){
        if(order.next().value!==k||!Array.isArray(col)){match=false;break}
        remaining-=col.length
      }
    }
    // Matching every slot is not enough if the index has trailing layers or keys.
    if(match&&remaining===0&&order.next().done)return g.columns
  }
  const columns=new Map()
  for(const t of tiles.values()){
    const key=t.j*256+t.i
    if(!columns.has(key))columns.set(key,[])
    columns.get(key).push(t)
  }
  return columns
}
function shell(parts){
  const {layout,kit,m,cube,box,plane,put,lanterns,ring,drum,candles}=parts
  const panel=bookPanels(parts),gem=new T.OctahedronGeometry()
  const fence=join(Array.from({length:15},(_,i)=>new T.BoxGeometry(.064,.96,.074).translate(.5*(i-7),.54,0)))
  const rib=grid(8,2,(u,v)=>{
    const t=u*u
    return [(t-.5)*bay+(v-.5)*.29,Math.sqrt(t*(1.52-.52*t))-.057*Math.sin(PI*v),(t-.5)*bay-(v-.5)*.29]
  })
  const columns=archiveColumns(layout)
  const heights=new Map()
  for(const col of columns.values())for(const t of col){
    if(t.step)continue
    const k=t.zone.kind
    let h=heights.get(t.id)??(k==='well'&&t.b===-33?25.16:finishes[k][2])
    for(const q of col)if(q.h>t.h)h=Math.min(h,q.h-t.h-(q.step?3.98:.80))
    heights.set(t.id,h)
  }
  const roof=t=>t&&!t.step?heights.get(t.id):0
  // Shelves wrap only the freestanding piers. Their bronze band and
  // candles run below eye height, clear of the vault's springing.
  const racks=[[],[],[]],inlay=[],piers=new Map()
  for(let i=0;i<26;i++){
    const a=i*PI/13,b=.48+.108*cos(i*4.17)
    racks[i%3].push(new T.BoxGeometry(.277,b,.615).translate(0,.386+b/2,1.16).rotateY(a))
    inlay.push(new T.BoxGeometry(.276,.032,.018).translate(0,.49,1.471).rotateY(a))
  }
  const bindings=racks.map(join),bands=join(inlay)
  function podium(t,x,z,H,trim){
    const {h,zone,id,i,j}=t
    const distance=Math.hypot(zone.x-x,zone.z-z)
    piers.set(id*65536+256*j+i,t)
    const spring=h+H-Math.min(7.1,H*.39)-.22
    put(kit.abacus,m.edge,x,spring-.292,z,.984,.65,.984,silver,PI/8,0,0,64)
    put(kit.abacus,m.bronze,x,spring-.309,z,1.011,.132,1.011,gold,PI/8,0,0,62)
    if(distance>22&&Math.abs(i+j)%6!==0)return
    const r=Math.atan2(zone.x-x,zone.z-z)
    const p=front(put,x,h,z,r)
    const drop=Math.min(5.73,H-5.27)
    p(kit.pennon,m.bronze,0,4.04,.81,.849,drop,.581,gold,0,0,0,59)
    p(kit.pennon,m.plain,0,4.22,.854,.741,drop-.22,.533,trim,0,0,0,59)
    p(kit.star,m.bronze,0,4.05+.57*drop,.906,.479,.77,.27,gold,0,0,0,61)
    p(cube,m.bronze,0,4.05+drop,.831,1.936,.144,.173,gold)
    for(const d of sides)p(cube,m.bronze,.62*d,4.03+drop,.581,.126,.14,.647,brass)
    if(distance>26)return
    const near=zone.cells.filter(c=>Math.abs(c.x-x)<4&&Math.abs(c.z-z)<4)
    if(near.length!==4||near.some(c=>c.step||c.sides.some(e=>e.door||e.stair||e.port)))return
    layout.block(x,z,1.65,1.65,1.36).layer=h
    for(const y of [.21,1.133]){
      p(drum,m.plain,0,y,0,1.594,.323,1.594,oak)
      p(drum,m.bronze,0,y+.06,0,1.626,.069,1.626,brass)
    }
    p(drum,m.plain,0,.658,0,1.157,.65,1.157,slate)
    for(let k=0;k<3;k++)p(bindings[k],m.plain,0,0,0,1,1,1,[trim,oak,0x42566d][k],0,0,0,28)
    p(bands,m.bronze,0,0,0,1,1,1,gold,0,0,0,23)
    for(const d of sides){
      const a=r+d*.963
      candles(x+1.229*sin(a),h+1.3,z+1.229*cos(a),3,.152,true)
    }
  }
  function arcades(){
    for(const [key,t] of piers)for(const step of [2,512]){
      const b=piers.get(key+step)
      if(!b)continue
      const x=(t.x+b.x)/2+half,z=(t.z+b.z)/2-half,H=roof(t),rise=Math.min(7.1,H*.39)
      const p=front(put,x,t.h+H-rise-.22,z,step===2?0:PI/2)
      p(kit.archivolt,m.edge,0,0,.418,7.34,rise,.835,silver,0,0,0,86)
      for(const s of sides)p(kit.giltRib,m.bronze,0,0,.475*s,7.253,rise,.097,gold,s>0?0:PI,0,0,79)
      p(cube,m.bronze,0,rise-.35,0,.223,1.27,.947,brass,0,0,0,69)
      p(gem,m.glow,0,rise-1.168,0,.222,.529,.277,ember,0,0,0,59)
    }
  }
  function pier(x,h,z,H,banner,marble=silver){
    layout.block(x,z,.94,.94,H).layer=h
    put(kit.clusteredPier,m.edge,x,h,z,.754,H,.754,marble,0,0,0,113)
    for(const u of [0,H-1.15]){
      put(kit.abacus,m.edge,x,h+u,z,.934,1.16,.934,silver,PI/8,0,0,62)
      put(kit.abacus,m.bronze,x,h+u+.43,z,.96,.185,.96,gold,PI/8,0,0,48)
    }
    if(banner){
      put(kit.pennon,m.plain,x,h+4,z+.82,1.17,9,.84,banner,0,0,0,115)
      put(kit.star,m.bronze,x,h+8,z+1,1,2.2,.33,gold,0,0,0,87)
      put(gem,m.glow,x,h+8,z+1.06,.24,.56,.16,iris,0,0,0,107)
    }
    put(kit.lampBell,m.bronze,x,h+3,z+.91,1,.85,1,gold)
    put(gem,m.glow,x,h+2.63,z+.94,.216,.46,.216,banner?iris:ember,0,0,0,62)
    lanterns.push(V(x,h+2.59,z+1.12))
  }
  for(const t of layout.tiles.values()){
    const {i,j,x,h,z,id,step:s}=t,k=t.zone.kind
    if(s){
      const r=s.angle,slope=Math.atan2(s.h-s.base,s.length)
      // The shared large-flight backing sits 6 cm above the slope and
      // breaks through the carpet. Bed the treads below their lower edges.
      put(cube,m.stone,x,h-.247,z,bay+.06,.367,bay/cos(slope)+.03,stone,r,-slope,0,114)
      put(cube,m.stone,x,h+10,z,bay+.06,.5,bay/cos(slope)+.03,stone,r,-slope,0,245)
      for(const d of sides){
        const a=x+d*s.dz*half,b=z-d*s.dx*half
        box(a,h+4.75,b,.34,15.1,bay+.023,m.stone,stone,r,245)
        put(cube,m.bronze,a,h+4.4,b,.58,.236,bay/cos(slope)+.03,gold,r,-slope,0,54)
      }
      put(kit.archivolt,m.edge,x,h+4.4,z,3.55,5.25,.61,silver,r,0,0,67)
      continue
    }
    const [floor,trim,,marble]=finishes[k],H=roof(t)
    box(x,h-.409,z,bay+.006,.802,bay+.006,m.stone,slate,0,213)
    put(plane,m.floor,x,h,z,bay,bay,1,floor,0,-PI/2,0,139)
    if(H&&id!==46){
      const top=h+H
      box(x,top+.16,z,bay+.01,.32,bay+.01,m.stone,stone,0,k==='well'?249:205)
      const rise=Math.min(4,H*.23),angle=i%2?j%2?0:PI/2:j%2?-PI/2:PI
      put(rib,m.edge,x,top-rise,z,1,rise,1,marble,angle,0,0,79)
      if(i%2&&j%2){
        const a=x+half,b=z-half
        put(kit.abacus,m.bronze,a,top-.48,b,.71,.48,.71,gold,PI/8,0,0,65)
        put(gem,m.glow,a,top-.994,b,.251,.561,.251,k==='ink'||k==='index'?ice:ember,0,0,0,64)
      }
      const special=k==='entry'||id===37
      const support=special?Math.abs(i+.5)===2.5&&j%3===1:i%2===0&&j%2===0
      if(support&&k!=='well'&&t.links.some(l=>!l.to.step&&l.to.i>i)&&t.links.some(l=>!l.to.step&&l.to.j>j)){
        pier(x+half,h,z-half,H,special?trim:null,marble)
        if(!special)podium(t,x+half,z-half,H,trim)
        if(special&&i>0){
          put(kit.archivolt,m.edge,0,top-15,z-half,18.8,15,1.46,silver,0,0,0,149)
          put(kit.giltRib,m.bronze,0,top-15,z-half,18.56,14.9,1.62,gold,0,0,0,145)
          // Ribbed canopies on the tall piers of the nave and the throne.
          for(const side of sides){
            const p=front(put,19*side,h,z-half,-side*PI/2)
            for(const y of [1.26,H-15.17,H-14.73]){
              p(kit.abacus,m.edge,0,y,0,1.327,.454,1.327,slate,PI/8,0,0,124)
              p(kit.abacus,m.bronze,0,y+.114,0,1.368,.131,1.368,gold,PI/8,0,0,122)
            }
            const height=Math.min(H-16,12.27)
            p(kit.pennon,m.bronze,0,3,.895,1.183,height-3,.434,gold)
            p(kit.pennon,m.plain,0,3.112,.94,1.07,height-3.138,.477,trim)
            p(k==='entry'?kit.moon:kit.crownMark,m.bronze,0,4.667,1.01,.779,1.342,.16,gold)
            p(cube,m.bronze,0,height,.946,2.732,.134,.217,gold)
            p(kit.giltRib,m.bronze,0,height,.946,1.226,1.943,.241,gold)
            p(gem,m.glow,0,height+.946,.922,.236,.667,.22,ember)
          }
        }
      }
    }
  }
  arcades()
  // Anchor the feature on each side to a solid bay, even in L-shaped rooms.
  // The wall and its freestanding counter must agree on the same bay.
  const bays=new Map(),seed=t=>Math.abs(t.i*17+t.j*13+t.id*5)
  const sideOf=r=>(6-Math.round(r*2/PI))%4
  const wellRim=({cell:t,nx,nz})=>t.zone.kind==='well'&&Math.abs(t.i+nx)<=4&&Math.abs(t.j-nz-33)<=4
  for(const e of layout.walls){
    if(e.port||e.stair||!e.other&&wellRim(e))continue
    for(const t of [e.cell,e.other]){
      if(!t||!roof(t)||seed(t)%7===0||t.id===37&&t.j===59)continue
      const r=e.angle+(e.cell===t?0:PI),side=sideOf(r)
      const key=t.id*4+side,d=Math.hypot(e.x-t.zone.x,e.z-t.zone.z)
      if(!bays.has(key)||d<bays.get(key).d)bays.set(key,{e,r:r+PI,d})
    }
  }
  // Read outwards from the focal bay. A low stack carries a clerestory.
  const rhythm={B:'BBLBW',A:'WVWV',W:'WVBLB',R:'WWBLB',T:'BWLBB',P:'BVWWB',D:'BBVLB'}
  function face(e,t,r){
    const {x,h,z}=e,H=roof(t),k=t.zone.kind
    if(!H){
      if(!e.other)return
      const p=front(put,x,h,z,r+PI)
      p(kit.ogive,m.glass,0,1.4,.35,2.1,11,.087,silver,0,0,0,160)
      p(kit.tracery,m.edge,0,1.4,.57,2.1,11,.19,slate,0,0,0,129)
      p(kit.archivolt,m.edge,0,1.4,.74,2.1,11,.45,silver,0,0,0,144)
      p(kit.pinnacle,m.edge,3.2,16,0,.99,9,.99,silver,0,0,0,213)
      return
    }
    const p=front(put,x,h,z,r+PI),n=seed(t)
    const great=k==='well'||k==='entry',side=sideOf(r)
    const style=elevations[t.id][side],focus=bays.get(t.id*4+side)?.e
    const offset=focus?Math.round(Math.abs((x-focus.x)*cos(r)-(z-focus.z)*sin(r))/bay):n
    const feature=focus===e&&'RTPD'.includes(style)
    const bayType=rhythm[style][offset%rhythm[style].length],low=bayType==='L'
    const books=t.id===37&&t.j===59?Math.abs(t.i)>1:!feature&&(bayType==='B'||low)
    const ruby=k==='ban'||(k==='script'||k==='score')&&style!=='A'&&n%3===1
    function lancet(u,y,w,l){
      p(kit.ogive,ruby?m.ruby:m.glass,u,y,.33,w,l,.06,silver,0,0,0,112)
      p(kit.tracery,m.edge,u,y,.411,w,l,.16,slate,0,0,0,63)
      p(kit.archivolt,m.edge,u,y,.52,w+.02,l,.42,silver,0,0,0,68)
      p(kit.giltRib,m.bronze,u,y,.65,w+.02,l,.28,gold,0,0,0,77)
    }
    const high=low?Math.min(H*.49,9.3):Math.min(H-.37,12.4)
    if(books){
      panel(x,h,z,r,high,n)
      Object.assign(layout.block(x-.77*sin(r),z-.77*cos(r),3.22,.48,high),{angle:r,layer:h})
      if(n%7===0){
        const u=n%2?-1.5:1.5
        Object.assign(layout.block(x+cos(r)*u-1.55*sin(r),z-sin(r)*u-1.55*cos(r),.65,.41,5.3),{angle:r,layer:h})
      }
      if(low){
        lancet(0,high+.36,2.471,H-high-1.49)
        p(cube,m.bronze,0,high+.163,.662,6.313,.171,.842,gold)
      }else if(H>24)panel(x,h+high,z,r,high,n+3)
    }else if(!feature){
      if(bayType==='V'){
        for(const s of sides)lancet(1.46*s,1.48,1.273,H*.649)
        p(kit.star,m.bronze,0,H*.869,.53,.782,.869,.212,gold,0,0,0,92)
        p(gem,m.glow,0,H*.869,.591,.189,.416,.17,k==='ink'||k==='index'?ice:ember,0,0,0,92)
      }else lancet(0,1.48,2.49,H*.75)
      p(cube,m.trim,0,1.36,.35,5.89,.245,.73,silver)
    }
    // Gilded capitals and a pair of side lights keep the upper aisle legible
    // when looking across the room. Never put a plinth in an opening.
    for(const u of [1.091,H-.69])p(cube,m.bronze,-3.49,u,.43,.91,.174,.788,brass,0,0,0,63)
    if(great?n%3===1:n%2===0){
      p(cube,m.bronze,-3.451,3.183,.862,.134,.161,1.023,brass,0,0,0,65)
      p(kit.lampBell,m.bronze,-3.451,3.29,1.19,1.052,.74,1.052,gold,0,PI,0,59)
      p(gem,m.glow,-3.451,3.731,1.19,.232,.519,.232,k==='ink'?ice:ember,0,0,0,82)
      p(kit.lampBell,m.bronze,-3.451,4.117,1.19,1.043,.82,1.043,gold,0,0,0,59)
      lanterns.push(V(x+3.451*cos(r)-1.32*sin(r),h+3.77,z-3.451*sin(r)-1.32*cos(r)))
    }
    if(books&&!low&&H>14&&H<24){
      const peak=H-12.69
      p(kit.archivolt,m.edge,0,12.32,.892,3.23,peak,.39,silver,0,0,0,84)
      p(kit.giltRib,m.bronze,0,12.33,1.021,3.19,peak,.216,gold,0,0,0,79)
      p(kit.star,m.bronze,0,12.37+peak*.383,.844,.85,Math.min(1.88,peak*.33),.875,brass,0,0,0,77)
      p(gem,m.glow,0,12.37+peak*.383,.916,.176,.37,.16,k==='ban'?ember:ice,0,0,0,77)
    }
    p(kit.clusteredPier,m.edge,-3.49,0,.34,.386,H,.38,silver,0,0,0,76)
    p(cube,m.bronze,0,H-.47,.5,7.62,.194,.55,gold,0,0,0,80)
  }
  // Open arcades on the terraces. The gap between the shafts frames the
  // distant tower, with no glazing above the existing balustrade.
  function loggia(e){
    const {cell:t,x,h,z,angle:r,nx,nz}=e
    const u=nx?t.j-t.zone.j:t.i-t.zone.i
    const H=t.id===68?14.7:11.46
    const p=front(put,x,h,z,r+PI)
    p(kit.archivolt,m.edge,0,H-6,.236,3.65,6,.492,silver,0,0,0,145)
    p(kit.giltRib,m.bronze,0,H-6,.331,3.571,6,.137,gold,0,0,0,125)
    p(cube,m.edge,0,H,.02,7.64,.487,.747,slate,0,0,0,157)
    p(cube,m.bronze,0,H-.219,.14,7.68,.086,.747,gold,0,0,0,146)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,3.62*s,0,0,.216,H-4.8,.386,silver,0,0,0,142)
      p(kit.abacus,m.bronze,3.62*s,H-6.13,0,.248,.317,.43,gold,0,0,0,104)
    }
    if(u%2===0){
      p(kit.pinnacle,m.edge,0,H+.2,0,.653,3.81,.654,silver,0,0,0,166)
      p(cube,m.bronze,0,H-1.86,0,.073,3.89,.073,gold)
      p(kit.lampBell,m.bronze,0,H-3.98,0,1.498,1.48,1.49,gold)
      p(gem,m.glow,0,H-4.59,0,.383,.847,.387,t.id===104?iris:ice,0,0,0,121)
      p(ring,m.bronze,0,H-4.54,0,1.146,1.146,1.61,gold)
    }else{
      p(kit.pennon,m.plain,3.17,H-7.311,.47,.581,4.09,.834,0x25294e)
      p(kit.star,m.bronze,3.17,H-4.89,.531,.383,.618,.254,gold)
    }
  }
  function wellLight(e,u){
    const {cell:t,x,h,z,angle:r}=e
    const p=front(put,x,h,z,r+PI)
    const high=t.b===-33,H=high?10.46:13.18
    const crescent=t.id===97||t.id===78
    p(cube,m.bronze,0,H*.5,.11,.083,H,.083,brass)
    p(kit.giltRib,m.bronze,0,1.11,.423,3.512,3.666,.177,gold)
    for(const s of sides){
      p(kit.clusteredPier,m.edge,3.53*s,0,.231,.24,5.41,.38,silver)
      p(kit.pinnacle,m.bronze,3.53*s,5.33,.18,.309,1.59,.376,gold)
    }
    p(kit.lampBell,m.bronze,0,5.71,.13,1.56,1.52,1.56,gold)
    p(ring,m.bronze,0,5.277,.147,1.423,1.423,2.05,gold)
    p(crescent?kit.moon:kit.star,m.bronze,0,5.26,.238,.879,1.19,.606,gold)
    p(gem,m.glow,0,3.917,.235,.286,.687,.364,u>0?iris:ice)
    p(cube,m.bronze,0,(roof(t)+H)/2,.11,.086,roof(t)-H,.086,brass,0,0,0,126)
  }
  // From the terraces you can see the outside of the upper stacks and
  // the space between storeys. Stop each support at the first roof below.
  const terraces=[68,93,104].map(i=>layout.zones.get(i))
  function exterior({x,h,z,angle:r,cell:t,nx,nz},H){
    const column=columns.get(t.i+t.j*256)
    const exposed=terraces.some(s=>(s.x-x)*nx+(s.z-z)*nz>0&&s.h<h+H+8&&Math.hypot(s.x-x,s.z-z)<244)
    if(!exposed&&column.length>1)return
    let base=-18
    for(const b of column)if(b.h<h)base=Math.max(base,b.h+(b.step?12:roof(b)))
    const p=front(put,x,h,z,r)
    if(base<h-.8)p(cube,m.stone,0,(base-h)/2,-.313,7.612,h-base,.612,slate,0,0,0,264)
    if(!column.some(s=>s.h>h))p(kit.pinnacle,m.edge,3.5,H,0,.72,6,.72,silver,0,0,0,227)
    if(!exposed)return
    let lower=Math.max(base,116)
    for(const b of columns.get(t.i+nx+(t.j-nz)*256)||[]){
      if(b.h<h)lower=Math.max(lower,b.h+(b.step?12:roof(b)))
    }
    const high=H+h-lower
    p(cube,m.edge,3.399,H-high/2,.211,.871,high,1.123,slate,0,0,0,259)
    for(const y of [H-.22,.13])p(cube,m.edge,0,y,.31,7.65,.55,1.15,silver,0,0,0,261)
    p(kit.ogive,m.glass,0,1.72,.36,1.68,H*.72,.073,silver,0,0,0,247)
    p(kit.archivolt,m.edge,0,1.72,.56,1.71,H*.72,.256,silver,0,0,0,231)
    p(cube,m.bronze,0,1.59,.47,4.51,.231,.821,gold,0,0,0,229)
    for(let y=-12;y>Math.max(lower-h,-75);y-=14){
      p(kit.ogive,m.glass,0,y,.053,1.137,8.97,.073,silver,0,0,0,247)
      p(cube,m.edge,0,y-.24,.09,3.173,.44,.741,silver,0,0,0,235)
    }
  }
  for(const e of layout.walls){
    const {x,h,z,angle:r,cell:t,other:q,nx,nz}=e
    if(t.step||e.port)continue
    const rim=wellRim(e)
    if(!q&&(rim||!roof(t))){
      e.open='sky'
      if(!rim)loggia(e)
      put(fence,m.bronze,x,h,z,1,1,1,gold,r,0,0,85)
      for(const v of [.084,1.034])box(x,h+v,z,7.61,.178,.335,m.edge,silver,r,149)
      put(kit.abacus,m.edge,x+3.61*nz,h,z-3.61*nx,.33,1.19,.33,silver,PI/8,0,0,118)
      if(rim){
        box(x,h-.86,z,7.61,1.56,.66,m.edge,slate,r,162)
        box(x,h-.49,z,7.64,.184,.79,m.bronze,gold,r,152)
        const H=roof(t),u=nx?t.j-33:t.i
        if(Math.abs(u)>1&&u%2===0)wellLight(e,u)
        // A single three-bay opening frames the rotating rings at eye level.
        if(!u){
          put(kit.archivolt,m.edge,x,h+H-10,z,11.28,9.72,1.04,silver,r,0,0,168)
          put(kit.giltRib,m.bronze,x,h+H-10,z,11.16,9.61,1.28,gold,r,0,0,168)
        }
        if(Math.abs(u)<=1){
          if(Math.abs(u+(nx?nx:nz)*.5)>1)put(kit.clusteredPier,m.edge,x+3.8*nz,h,z-3.8*nx,.44,H,.44,silver,0,0,0,146)
          continue
        }
        put(kit.clusteredPier,m.edge,x+3.8*nz,h,z-3.8*nx,.44,H,.44,silver,0,0,0,146)
        put(kit.archivolt,m.edge,x,h+H-7,z,3.65,6.49,.61,silver,r,0,0,134)
        put(gem,m.glow,x,h+H-2.2,z,.32,.91,.32,iris,0,0,0,131)
      }
      continue
    }
    const H=Math.max(roof(t),roof(q))
    // The upper well looks straight through two open reading rooms.
    box(x,h+H/2,z,7.615,H+.04,.61,m.stone,stone,r,!q&&t.b===-33?312:258)
    face(e,t,r)
    if(q)face(e,q,r+PI)
    else exterior(e,H)
  }
  for(const e of [...layout.arches,...layout.walls.filter(e=>e.port)]){
    const {x,h,z,angle:r,cell:t,other:q,gate,port}=e,H=Math.max(roof(t),roof(q),9)
    const p=front(put,x,h,z,r)
    if(e.stair)continue
    for(const d of sides){
      p(cube,m.stone,d*3.18,3,0,1.38,6,.68,stone,0,0,0,245)
      p(kit.clusteredPier,m.edge,d*3.13,0,0,.568,6.2,.78,silver)
      for(const v of [-1,1])p(gem,m.glow,d*3.13,3,v*.83,.19,.567,.19,port||gate?ice:iris)
    }
    p(cube,m.stone,0,(H+6)/2,0,7.64,H-6,.61,stone,0,0,0,246)
    p(kit.archivolt,m.edge,0,3.77,0,2.736,4.36,1.01,silver)
    p(kit.giltRib,m.bronze,0,3.77,0,2.71,4.33,1.29,gold)
    if(H>10.3)for(const s of sides){
      if(s===1&&!q)continue
      const face=s<0?PI:0
      p(kit.ogive,m.plain,0,7.02,s*.358,1.59,2.95,.052,finishes[(s<0?t:q).zone.kind][1],face)
      p(kit.giltRib,m.bronze,0,7.02,s*.479,1.587,2.95,.143,gold,face)
      p(gate?kit.crownMark:kit.moon,m.bronze,0,gate?7.69:8.231,s*.59,.772,gate?1.301:.812,.19,gold,face)
      for(const u of sides){
        p(kit.pennon,m.plain,u*2.819,5.017,s*1.12,.604,4.591,.57,finishes[(s<0?t:q).zone.kind][1],face)
        p(kit.star,m.bronze,u*2.819,7.532,s*1.221,.387,.748,.442,gold,face)
        p(cube,m.bronze,u*2.819,9.586,s*.737,.157,.138,.966,brass)
        p(cube,m.bronze,u*2.819,9.586,s*1.112,1.459,.119,.142,gold)
      }
    }
    if(port){
      p(cube,m.plain,0,3,.22,5.42,6.04,.4,oak,0,0,0,245)
      p(ring,m.glow,0,3,-.12,1.73,1.73,.86,ice,0,0,0,174)
      p(kit.moon,m.bronze,0,3,-.22,1.28,1.28,.38,gold,0,0,0,174)
      for(const d of sides){
        p(cube,m.bronze,d*2.159,3,-.054,.14,5.92,.133,brass)
        for(const y of [.46,5.53]){
          p(cube,m.bronze,d*1.264,y,-.078,2.462,.175,.111,gold)
          p(kit.star,m.bronze,d*1.782,y,-.15,.246,.33,.24,gold)
        }
      }
    }
  }
  // Fill the triangular view over the first tread, including the high nave.
  for(const t of layout.tiles.values())if(!t.step)for(const {to:q} of t.links){
    if(!q.step)continue
    const r=Math.atan2(q.x-t.x,q.z-t.z),H=roof(t),x=(q.x+t.x)/2,z=(q.z+t.z)/2
    if(H>8)box(x,t.h+(H+8)/2,z,7.62,H-8,.36,m.stone,stone,r,249)
    put(kit.archivolt,m.edge,x,t.h+4.28,z,3.41,4.78,.94,silver,r,0,0,156)
    put(kit.giltRib,m.bronze,x,t.h+4.28,z,3.4,4.77,1.07,gold,r,0,0,143)
    if(H>15){
      put(kit.star,m.bronze,x,t.h+12,z,1.82,2.75,1.25,gold,r,0,0,158)
      put(gem,m.glow,x,t.h+12,z,.43,.92,.77,iris,r,0,0,149)
    }
  }
  // Pendant lanterns at the readers’ tables and along the ceremonial aisle.
  for(const id of [0,2,3,11,37,73,14,54,29,105,106,25,42,38,39,40,45,47,48,49,80]){
    const t=layout.zones.get(id).center,H=roof(t),D=id===14?13.5:id===37?10.5:9.5
    for(const d of sides){
      const cross=id===45||id===47
      const high=t.zone.kind==='well'||id===40||id===2
      const x=t.x+(cross?Math.sign(t.x)*5.68:d*D)
      const h=t.h+Math.min(H-3.81,high?9.6:6.96),z=t.z+(cross?d*D:id===42?-5.19:-2)
      const p=front(put,x,h,z)
      const drop=t.h+H-h
      p(cube,m.bronze,0,drop*.5,0,.101,drop,.101,gold)
      p(gem,m.glow,0,0,0,.633,1.68,.633,iris)
      for(const s of sides){
        p(kit.lampBell,m.bronze,0,s*1.06,0,1.87,1.48,1.87,gold,0,s===1?0:PI)
        p(ring,m.bronze,0,s*.88,0,.81,.81,2.84,gold,0,PI/2)
      }
      for(let n=0;n<6;n++)p(cube,m.bronze,.72*sin(n*PI/3),0,.72*cos(n*PI/3),.063,1.76,.063,gold)
      p(gem,m.glow,0,-2.06,0,.144,.46,.144,ember)
      lanterns.push(V(x,h-1.3,z))
    }
  }
  // The chained frontispiece hangs in the line of the ascending reader.
  for(const d of sides){
    const r=-d*.25,z=-848
    box(d*4.03,105,z,8.65,11,.56,m.plain,oak,r,179)
    box(d*4.03,105,z+.46,8.17,10.46,.375,m.plain,0xffedba,r,173)
    for(let j=0;j<10;j++)box(d*4.03,101.1+j*.57,z+.66,5.83,.108,.079,m.bronze,oak,r,104)
    put(kit.star,m.bronze,d*4.03,108,z+.71,1.34,1.44,.17,gold,r,0,0,150)
    const leaf=front(put,d*4.03,105,z,r)
    for(const u of sides){
      leaf(cube,m.bronze,u*3.78,0,.68,.135,10,.08,gold,0,0,0,153)
      leaf(cube,m.bronze,0,u*4.83,.68,7.64,.135,.08,gold,0,0,0,153)
      leaf(kit.trefoil,m.bronze,u*3.15,3.28,.76,.42,.96,.2,gold,0,0,0,119)
    }
    leaf(ring,m.glow,0,3,.79,1.36,1.36,1,ember,0,0,0,132)
    // The climb reveals the leather binding before the book disappears below.
    leaf(cube,m.plain,0,0,-.312,8.19,10.69,.121,0x402047,0,0,0,145)
    for(const u of sides){
      leaf(cube,m.bronze,u*3.743,0,-.421,.142,10.032,.1,gold)
      leaf(cube,m.bronze,0,4.891*u,-.421,7.633,.147,.1,gold)
      for(const v of sides){
        leaf(kit.trefoil,m.bronze,u*3.19,v*4.03,-.491,.419,1.16,.26,gold,PI,0,v<0?PI:0)
        leaf(gem,m.glow,u*3.371,v*4.452,-.539,.142,.219,.177,iris)
      }
    }
    leaf(ring,m.bronze,0,0,-.457,2.898,2.898,1.79,gold)
    leaf(ring,m.bronze,0,0,-.454,2.51,2.51,1.69,brass)
    leaf(d>0?kit.moon:kit.sun,m.bronze,0,0,-.553,1.698,1.916,.47,gold,PI)
    for(let i=-3;i<=3;i++)leaf(cube,m.bronze,-d*4.024,1.419*i,-.413,.772,.196,.34,brass)
    put(drum,m.bronze,d*6.98,113.6,z+1,.12,7.2,.082,gold,0,0,0,150)
  }
  put(ring,m.bronze,0,105,-848,11.04,11.04,6,gold,0,0,0,154)
  put(gem,m.glow,0,98,-846,.87,2.41,.87,iris,0,0,0,145)
  put(drum,m.bronze,0,103,-846,.136,9.71,.136,gold,0,0,0,145)
  for(let i=0;i<32;i++){
    const a=i*PI/16
    put(kit.star,m.bronze,11.1*sin(a),105+11.1*cos(a),-847.8,.32,i%4?.59:1.41,.73,gold,0,0,-a,163)
  }
  // Hang the reader's globe and the forbidden moon above their floor seals.
  // Keep the sightline from the bridge to the frontispiece under the globe.
  for(const id of [0,37]){
    const t=layout.zones.get(id).center,H=roof(t),lord=id===37
    const y=lord?12.66:15.96,r=lord?4.237:3.536
    const p=front(put,t.x,t.h,t.z)
    p(cube,m.bronze,0,(y+H)/2,0,.16,H-y,.16,brass)
    p(ring,m.bronze,0,y,0,r,r,3.52,gold,0,0,0,122)
    for(const d of sides){
      p(ring,m.bronze,0,y,0,r+.196,r+.196,3.312,gold,PI/3*d,.629,0,129)
      p(cube,m.bronze,r*d,(H+y)/2,0,.113,H-y,.112,brass)
      p(kit.lampBell,m.bronze,r*d,y,0,1.87,1.73,1.87,gold)
      p(gem,m.glow,r*d,y-.932,0,.429,1.182,.433,lord?ember:iris)
    }
    p(lord?kit.moon:gem,m.glow,0,y,0,lord?2.237:1.33,lord?2.39:1.854,.873,lord?ember:iris)
    for(let j=0;j<16;j++){
      const a=j*PI/8
      p(kit.star,m.bronze,r*sin(a),y+r*cos(a),.169,.234,.486,.38,gold,0,0,-a)
    }
    if(lord){
      for(const d of sides)for(let i=1;i<=6;i++){
        const z=d*(i*7.6+3.8)
        p(kit.moon,m.bronze,0,.059,z,.751,.861,.124,gold,i%2?0:PI,-PI/2)
        for(const s of sides)p(kit.star,m.bronze,1.131*s,.058,z,.251,.444,.177,gold,0,-PI/2)
      }
    }
  }
  // Torn gilt leaves spiral out of the censored volume above the throne.
  const throne=layout.zones.get(37)
  // The atlas lands on the centre seal. Face the three challengers
  // across it and keep the giant librarian two bays up the throne aisle.
  for(const [id,dx,dz] of [[37,0,-2*bay],[38,0,-2.8],[39,2.34,5.62],[40,-4.53,-.28]]){
    const room=layout.zones.get(id)
    room.focus={x:room.x+dx,z:room.z+dz}
  }
  const pages=front(put,0,throne.h,throne.z-40)
  for(let i=0;i<44;i++){
    const a=i*.43,r=3+i*.32,h=9+i*.25
    pages(cube,m.plain,r*cos(a),h,r*sin(a),1.41,1.97,.069,i%4===0?0x612044:0xecc99b,a+.4,.58,-a,123)
    pages(kit.star,m.bronze,r*cos(a),h,r*sin(a),.55,.83,2.7,gold,a+.4,.58,-a,117)
  }
  for(const d of sides){
    pages(kit.pennon,m.plain,d*11.4,3,-15.69,2.24,17,1.4,0x6f1336)
    pages(kit.sun,m.bronze,d*11.4,11,-15.26,1.8,2.74,.67,gold)
  }
  pages(ring,m.bronze,0,11,-14.67,8.89,8.89,3,gold)
  pages(kit.crownMark,m.bronze,0,13,-13.83,4.9,6.12,.57,gold)
  pages(gem,m.glow,0,14,-13.08,.89,2.24,.81,iris)
  for(const id of [68,93,104,37,46,14,73]){
    const {x,h,z}=layout.zones.get(id)
    for(const r of [4.78,5.11,8.34])put(ring,m.bronze,x,h+.057,z,r,r,.35,gold,0,-PI/2,0,94)
    for(let i=0;i<16;i++){
      const a=i*PI/8
      put(kit.star,m.bronze,x+6.77*sin(a),h+.064,z+6.77*cos(a),.57,i%4?.81:1.81,.125,gold,a,-PI/2,0,67)
    }
  }
  // Four instrument plinths register the plumb line on the lower storey.
  // The rotating apparatus ends 14 m above this floor. Its axis stays free.
  const bottom=layout.zones.get(46),surveyRing=front(put,bottom.x,bottom.h,bottom.z)
  const radius=1.5*bay*Math.SQRT2
  const rail=new T.TorusGeometry(1,.009,6,96)
  surveyRing(ring,m.bronze,0,.061,0,radius,radius,.33,gold,0,PI/2)
  for(const y of [7.35,8.01])surveyRing(rail,m.bronze,0,y,0,radius,radius,13.4,gold,0,PI/2)
  for(let i=0;i<4;i++){
    const a=i*PI/2+PI/4,x=bottom.x+radius*sin(a),z=bottom.z+radius*cos(a)
    const p=front(put,x,bottom.h,z,a+PI)
    layout.block(x,z,1.471,1.471,10.34).layer=bottom.h
    p(kit.plinth,m.edge,0,0,0,1.281,.316,1.281,slate)
    p(kit.altar,m.edge,0,.311,0,1.464,1.391,1.464,silver)
    p(kit.clusteredPier,m.edge,0,1.861,0,.572,5.725,.572,silver)
    for(const y of [1.79,2.39,6.812,7.28])p(kit.abacus,m.bronze,0,y,0,.988,.23,.988,brass)
    p(kit.abacus,m.edge,0,7.137,0,1.237,.849,1.237,slate)
    p(kit.pinnacle,m.bronze,0,8,0,.884,2.42,.884,gold)
    p(kit.pennon,m.plain,0,2.14,.719,.757,4.596,.54,0x45246d)
    p(kit.star,m.bronze,0,4.78,.861,.532,.988,.244,gold)
    for(const s of sides){
      p(cube,m.bronze,s*.826,6.49,0,1.38,.144,.14,brass)
      p(gem,m.glow,s*1.388,5.936,0,.297,.591,.285,s===1?iris:ice)
    }
  }
  for(let j=0;j<32;j++){
    const a=PI*j/16
    if(j%8===4)continue
    surveyRing(kit.star,m.bronze,radius*sin(a),7.681,radius*cos(a),.36,j%4?.562:1.258,.798,gold,a)
    surveyRing(gem,m.glow,radius*sin(a),7.681,radius*cos(a),.135,.282,.133,j%2?ice:iris,a)
    if(j%2===1){
      const p=front(put,bottom.x+radius*sin(a),bottom.h,bottom.z+radius*cos(a),a)
      p(cube,m.bronze,0,6.773,0,.078,1.27,.078,brass)
      p(kit.lampBell,m.bronze,0,6.016,0,1.66,1.394,1.66,gold)
      p(gem,m.glow,0,5.692,0,.298,.581,.293,j%4===1?iris:ember)
      p(kit.lampBell,m.bronze,0,5.289,0,1.41,1.161,1.41,brass,0,PI)
      lanterns.push(V(bottom.x+radius*sin(a),bottom.h+5.62,bottom.z+radius*cos(a)))
    }
  }
  const dome=layout.zones.get(68)
  for(let i=0;i<8;i++){
    const a=i*PI/4,u=Math.round(4.5*sin(a)-.5)+.5,v=Math.round(4.5*cos(a)-.5)+.5
    const x=dome.x+u*bay,z=dome.z+v*bay,h=dome.h
    pier(x,h,z,17,0x302d6c)
    put(kit.pinnacle,m.edge,x,h+17,z,1.11,7.41,1.11,silver,0,0,0,209)
    const len=Math.hypot(u,v)*bay,r=Math.atan2(-v,u)
    put(kit.flyer,m.edge,x,h+16,z,len,19,1.19,silver,r+PI,0,0,152)
    put(kit.flyerCap,m.bronze,x,h+16,z,len,19,1.28,gold,r+PI,0,0,154)
    put(ring,m.bronze,dome.x,h+33,dome.z,7.65,7.65,2.6,gold,a,PI/4,0,184)
  }
  put(gem,m.glow,dome.x,dome.h+33,dome.z,1.69,5.18,1.69,iris,0,0,0,179)
  const ecliptic=front(put,dome.x,dome.h,dome.z)
  ecliptic(cube,m.bronze,0,20.66,0,.196,21.11,.196,brass)
  for(const a of [0,PI/2])ecliptic(ring,m.bronze,0,14.63,0,4.63,4.63,6,gold,a)
  ecliptic(ring,m.bronze,0,14.63,0,6.462,6.462,5,gold,.487,1.14)
  ecliptic(kit.moon,m.bronze,0,14.63,0,2.579,2.73,2.199,gold)
  for(let j=0;j<12;j++){
    const a=j*PI/6
    ecliptic(kit.star,m.bronze,4.648*sin(a),14.63+4.648*cos(a),0,.344,.627,.37,gold,0,0,-a)
  }
  ecliptic(gem,m.glow,0,9.121,0,.561,1.413,.545,ice)
  return {roof,bays}
}

function shortcuts({scene,layout,kit,put,cube,m,drum,ring,lanterns}){
  const {actor,finish}=mechanisms({scene,moving,place})
  for(const [k,g] of layout.survey.devices.entries()){
    const {x,z,h,angle:r}=g.edge,a=g.trigger
    const slide=k===0||k===1||k===6
    const grate=actor(g.name,x,h,z,r,g,97,1.37,(matrix,t)=>{
      const u=fade(t,0,1)
      return matrix.makeTranslation(slide?5.56*u:0,slide?0:6.61*u,0)
    })
    if(slide)put(cube,m.bronze,x+2.78*cos(r),h+5.94,z-2.78*sin(r),11,.143,.74,gold,r)
    for(const d of sides){
      grate(cube,m.plain,d*2.46,2.95,0,.21,5.9,.42,oak)
      for(const y of [.31,5.61])grate(drum,m.bronze,d*2.23,y,0,.312,.53,.312,gold,0,0,PI/2)
    }
    const count=[14,5,7,9,6,15,10][k]
    for(let n=0;n<count;n++){
      const u=(n+.5)/count
      if(!k){
        grate(cube,m.bronze,0,u*5.89,0,1.76,.083,.28,gold)
        if(n%3===1)for(const d of sides){
          grate(cube,m.plain,1.68*d,u*5.89,0,1.56,.126,.47,oak)
          for(let b=0;b<6;b++)grate(cube,m.plain,(1.09+b*.23)*d,u*5.89+.51,0,.213,.87-.051*b,.33,[0xab4259,0xac7d4b,0x655285][b%3])
        }
      }else if(k===4)grate(cube,m.bronze,(u-.5)*5,3,0,.117,6,.22,gold)
      else grate(cube,k===5?m.plain:m.bronze,0,u*5.89,0,4.97,k===5?.38:.104,.34,k===5?0x761e48:gold)
      if([1,3,6].includes(k))for(let j=0;j<12;j++){
        grate(cube,m.plain,(j-5.5)*.393,u*5.89+2.4/count,0,.36,4/count,.28,[oak,slate,0x813459][(j+n)%3])
      }
    }
    if(!k)for(const d of sides){
      grate(cube,m.bronze,.89*d,2.96,0,.139,5.92,.32,gold)
      for(const y of [.56,4.69])grate(kit.giltRib,m.bronze,1.68*d,y,0,.69,.98,.66,gold)
    }
    for(const d of sides)grate(kit.star,m.glow,0,3,d*.25,.81,1.08,.19,iris,0,d===1?0:PI)
    const X=a.x+2.35,Z=a.z-2.35
    layout.block(X,Z,.82,.82,2.64).layer=a.h
    put(kit.clusteredPier,m.edge,X,a.h,Z,.55,1.44,.55,silver)
    put(kit.abacus,m.bronze,X,a.h+1.21,Z,.76,.29,.76,gold)
    put(ring,m.bronze,X,a.h+1.63,Z,.72,.72,.83,gold)
    put(ring,m.glow,a.x,a.h+.042,a.z,1.54,1.54,.73,ice,0,-PI/2)
    lanterns.push(V(X,a.h+2,Z+.83))
    const lock=actor(g.name,X,a.h+1.62,Z+.21,0,g,59,.65,(mat,t)=>mat.makeRotationZ(.94-1.88*fade(t,0,1)))
    lock(cube,m.bronze,0,.48,0,.123,1.13,.12,gold)
    lock(kit.garnet,m.glow,0,.94,0,.21,.51,.23,ice)
  }
  return finish()
}

export function buildDistrict(parts){
  const {layout,flight,put,box,stage}=parts
  // Keep both real crowns and the stepped garden above the archive.
  const visible=(x,y,z)=>y>287||Math.abs(x)>346&&z< -830
  skyline({...parts,layout:layout.avenue,underground:true,
    put:(g,m,x,y,z,...args)=>visible(x,y,z)&&put(g,m,x,y,z,...args),
    box:(x,y,z,...args)=>visible(x,y,z)&&box(x,y,z,...args)})
  const {roof,bays}=shell(parts)
  for(const s of layout.steps)flight({...s,large:false})
  const orbit=buildOrrery(parts),move=shortcuts(parts)
  furnishArchive(parts,roof,bays)
  return (dt,pos)=>{move(dt,pos,stage.value);orbit(dt,pos)}
}
