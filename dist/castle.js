import {arcadeLip} from './court-impact.js'
import {registerGroundBatch} from './ground-reflection.js'
import {districtPainter} from './district-painters.js'
import * as T from './vendor/three.js'
import {span,half} from './area.js'
import {rise} from './tower.js'
import {slabPanels} from './workshop-ruins-paths.js'
import {ruinsScenery,ruinsFlight} from './workshop-ruins-view.js'
import {buildCourtStage,courtX} from './moon-court.js'
import {buildOuterWall} from './outer-wall.js'
import {towers,wallSkyline} from './outer-crown.js'
import {innerGate} from './outer-gate.js'
import {buildMirrors} from './outer-mirrors.js'
import {landmarks} from './landmarks.js'
import {regions,foxHall} from './regions.js'
import {V,cos,sin,PI,abs,min,max,sqrt,tau,grid,join,random,tube,clamp} from './geometry.js'
export const worldMaps=['sigil','hide','brocade','faces','muses','jacquard','wing','slate','wall','night','vesper','glass','banner','carving','velvet','painting0','painting1','painting2','painting3','triumph','westview','eastview']

// One bay of the arcade. Each archivolt has a separate profile, radial joints and a pointed crown.
function archivolt(radius,thick,depth,offset,stones=9){
  const bits=[],rise=.74
  const end=Math.acos(rise/(rise+radius))
  const section=[[0,-.86],[.12,-1],[.87,-1],[1,-.87],[1,.87],[.87,1],[.12,1],[0,.86],[0,-.86]]
  for(const s of [-1,1])for(let i=0;i<stones;i++){
    let lo=i*end/stones+.001,hi=(i+1)*end/stones-.001
    function arc(t,w,z){
      const r=radius+rise+thick*w
      const a=(lo+(hi-lo)*t)*(Math.acos(rise/r)/end)
      return [s*(cos(a)*r-rise),r*sin(a),z*depth+offset]
    }
    for(let j=1;j<section.length;j++){
      const [w0,d0]=section[j-1],[w1,d1]=section[j]
      bits.push(grid(stones===1?16:3,1,(u,v)=>[
        ...arc(u,v?w1:w0,v?d1:d0),u*1.3+j*.01,v
      ],false,s>0))
    }
    if(stones!==1)for(let t of [0,1])bits.push(grid(1,1,(u,v)=>arc(t,u,v*1.8-.9)))
  }
  return join(bits)
}
const blue=0xb0c3da, pale=0xd5d7de,gray=0xa29c9a,iron=0x473b38,brass=0xad7944,ebony=0x231f24
const yaw=new T.Euler(0,0,0,'YXZ'),quat=new T.Quaternion(),normal=V()
// Castle placements use finite affine transforms. Take each output axis's
// extremes from three independent products, keeping Vector3.applyMatrix4's
// addition order; a rounded centre/half-extent calculation could differ.
function placementBounds(out,box,matrix){
  if(box.isEmpty())return out.copy(box)
  const {min:lo,max:hi}=box,e=matrix.elements
  for(let i=0;i<3;i++){
    const x0=e[i]*lo.x,x1=e[i]*hi.x
    const y0=e[i+4]*lo.y,y1=e[i+4]*hi.y
    const z0=e[i+8]*lo.z,z1=e[i+8]*hi.z
    out.min.setComponent(i,min(x0,x1)+min(y0,y1)+min(z0,z1)+e[i+12])
    out.max.setComponent(i,max(x0,x1)+max(y0,y1)+max(z0,z1)+e[i+12])
  }
  return out
}
// Give the listed corners shared vertices wherever every stored bit agrees, in the
// same triangle order. Vertices that no corner uses are left out.
function weld(g,corners=g.index?.array??Uint32Array.from({length:g.attributes.position.count},(_,i)=>i)){
  const rows=Object.entries(g.attributes).map(([key,{array,itemSize:w}])=>({key,w,array,bits:new Uint32Array(array.buffer,array.byteOffset,array.length)}))
  // An open hash table: 1 + the new vertex, or 0 for a free slot.
  let slots=64
  while(slots<corners.length*2)slots*=2
  const table=new Uint32Array(slots),kept=[],index=[]
  const same=(a,b)=>rows.every(({w,bits})=>{
    for(let k=0;k<w;k++)if(bits[a*w+k]!==bits[b*w+k])return false
    return true
  })
  for(const i of corners){
    let hash=0
    for(const {w,bits} of rows)for(let k=0;k<w;k++)hash=Math.imul(hash^bits[i*w+k],0x9e3779b1)^hash>>>15
    let slot=(hash^hash>>>16)&slots-1
    while(table[slot]&&!same(kept[table[slot]-1],i))slot=slot+1&slots-1
    if(!table[slot])table[slot]=kept.push(i)
    index.push(table[slot]-1)
  }
  const out=new T.BufferGeometry()
  out.userData=g.userData
  for(const {key,w,array} of rows){
    const data=new Float32Array(kept.length*w)
    for(let n=0;n<kept.length;n++)for(let k=0;k<w;k++)data[n*w+k]=array[kept[n]*w+k]
    out.setAttribute(key,new T.BufferAttribute(data,w))
  }
  out.setIndex(index)
  return out
}
// A warm rebuild only remembers how many rows each sector used, never its
// transforms, scene or collision. One weak layout/kit pair per eligible district.
// Counts are capacity hints, not placement identities or culling decisions.
const lastSectorSizes=[null,null]
export function castlePlacementRows(layout,kit){
  const id=layout.area.id,tracked=id===0||id===1
  const shape=tracked?[layout.tiles.size,layout.zones.size,layout.walls.length,
    layout.arches.length,layout.steps.length,!!layout.curtain?.ruins].join(':'):null
  const prior=tracked&&lastSectorSizes[id]?.get(layout)?.get(kit)
  const sizes=prior&&prior.shape===shape?prior.sizes:null
  const pageSize=2048,measures=[],links=[]
  let spilled=0
  function begin(cell,index){
    const n=sizes?.[index]??0
    cell.count=0;cell.parts=null
    cell.data=n?new Float64Array(n*6):null
    cell.refs=n?new Uint32Array(n*4):null
  }
  function record(cell,x,y,z,radius,range2,lod2,batch,matrix,tint,clip){
    let at,a,b
    if(cell.data&&cell.count<cell.refs.length/4){
      at=cell.count++;a=cell.data;b=cell.refs
    }else{
      // Cold build, new sector, or a longer sector than last time.
      const n=spilled++,page=n>>>11
      at=n%pageSize
      if(!at){measures.push(new Float64Array(pageSize*6));links.push(new Uint32Array(pageSize*4))}
      a=measures[page];b=links[page]
      ;(cell.parts??=[]).push(n)
    }
    a[at*6]=x;a[at*6+1]=y;a[at*6+2]=z;a[at*6+3]=radius;a[at*6+4]=range2;a[at*6+5]=lod2
    b[at*4]=batch;b[at*4+1]=matrix;b[at*4+2]=tint;b[at*4+3]=clip
  }
  function finish(sectors){
    // These two towers build hundreds of cold pages. A spill row is copied once,
    // even when sectors interleave pages. Release each pair at its last reader.
    const remaining=(id===10||id===11)&&spilled?new Uint16Array(measures.length).fill(pageSize):null
    if(remaining)remaining[remaining.length-1]=(spilled-1)%pageSize+1
    // Bound both the retained counts (8 KiB per district) and speculative
    // final arrays on a later, changed generation (8 MiB per build).
    let next=tracked&&sectors.length<=4096?new Uint16Array(sectors.length):null,total=0
    for(let i=0;i<sectors.length;i++){
      const cell=sectors[i],prefix=cell.count,tail=cell.parts,n=prefix+(tail?.length??0)
      if(next){
        total+=n
        if(total>131072||n>65535)next=null
        else next[i]=n
      }
      if(!cell.data||n!==cell.data.length/6||tail){
        const data=new Float64Array(n*6),refs=new Uint32Array(n*4)
        if(prefix){
          data.set(cell.data.subarray(0,prefix*6));refs.set(cell.refs.subarray(0,prefix*4))
        }
        for(let j=0;j<(tail?.length??0);j++){
          const index=tail[j],page=index>>>11,k=index%pageSize,out=prefix+j
          const a=measures[page],b=links[page]
          for(let q=0;q<6;q++)data[out*6+q]=a[k*6+q]
          for(let q=0;q<4;q++)refs[out*4+q]=b[k*4+q]
          if(remaining&&--remaining[page]===0)measures[page]=links[page]=null
        }
        cell.data=data;cell.refs=refs
      }
      cell.count=n;cell.parts=null
    }
    measures.length=links.length=0
    if(tracked)lastSectorSizes[id]=next?new WeakMap([[layout,new WeakMap([[kit,{shape,sizes:next}]])]]):null
  }
  return {begin,record,finish}
}
// A one-mount ownership transfer of immutable stonework model recipes.
// This belongs to one game's solid kit/material set; never share across games.
// No placements, colliders, gate functions, mesh instances or old maps enter it.
// The two actual south doors share these complete recipes (including the
// low relief, material role, tint, footprint and light); tests compare both
// real painters. Never share the other factories used in the chapel or nave.
export const pairedFittingKeys=Object.freeze([
  'anvil','arch','armillary','armor','banquet','barricade','basin','beast','bell','bellows','bench',
  'blackseal','bottles','bower','brazier','bucket','cage','candelabrum','cask','censer','chain','chalice',
  'chart','cistern','coffer','command','crescent','crown','davit','dryer','dummy','fallen','fan','flywheel',
  'font','forge','funnel','gutter','harp','hearth','hide','hook','horn','hourglass','kettle','kiln',
  'lantern','loom','mirror','needlework','organ','ossuary','pennant','pew','phase','pipe','portrait',
  'press','pump','regulator','reliquary','rib','rigging','rope','rose','rubbing','ruin','saltvault',
  'salute','screen','scroll','seal','shards','shelf','shield','shrine','shutter','silverurn','spears',
  'spillway','spring','stained','standard','sunclock','tablet','tattered','telescope','throne','thurible',
  'torn','trellis','urn','vane','vespers','waxpot','well','wheel','winch',
])
const pairedKeys=new Set(pairedFittingKeys)
const boundaryPhase=layout=>layout.area.id===1||layout.area.id===0&&layout.workshopPhase===7
export function pairedFittingBoundary(from,to,port,pos){
  if(!from||!to||!boundaryPhase(from)||!boundaryPhase(to)||from.area.id===to.area.id||
    !port||port.high||port.to!==to.area.id)return false
  const outer=from.area.id===0?port.room:port.dest,avenue=from.area.id===1?port.room:port.dest
  if(!(outer===56&&avenue===0||outer===534&&avenue===68))return false
  const source=from.ports.find(p=>p===port||p.room===port.room&&p.dest===port.dest&&p.to===port.to&&p.cell===port.cell)
  const target=to.ports.find(p=>p.room===port.dest&&p.dest===port.room&&p.to===from.area.id&&!p.high)
  return !!(source&&target&&!source.high&&(!port.end||port.end===target.cell)&&to.at(pos.x,pos.z,pos.y)===target.cell)
}

export function workshopFittingHandoff(){
  let mounted
  return function begin(layout,impact=false,paired=false){
    const id=layout.area.id,phase=id===0?layout.workshopPhase:null
    const early=phase!=null&&phase<7,boundary=boundaryPhase(layout)
    // Only use the previous active painter's resources. The earlier phases
    // retain their own complete recipe list for the original story handoff.
    let prior=(impact&&phase!=null&&mounted?.early||
      paired&&boundary&&mounted?.boundary&&mounted.id!==id)?mounted:null
    let next=early||boundary?{id,early,boundary,recipes:new Map(),resources:new Set()}:null
    mounted=null
    if(!prior&&!next)return null
    const claimed=new Set()
    function register(key,entry){
      if(!next||!early&&!pairedKeys.has(key))return
      next.recipes.set(key,entry)
      for(const {g} of entry.model.meshes)next.resources.add(g)
      for(const [,low] of entry.lods)next.resources.add(low)
    }
    return {
      held:prior?.resources,
      bind(bake,proxies){
        const used=new Map()
        return key=>{
          if(used.has(key))return used.get(key)
          let entry=prior?.recipes.get(key),model
          if(entry){
            model=entry.model
            for(const {g} of model.meshes)claimed.add(g)
            for(const [near,low] of entry.lods){proxies.set(near,low);claimed.add(low)}
            register(key,entry)
          }else{
            model=bake(key)
            if(next&&(early||pairedKeys.has(key))){
              const lods=[]
              for(const {g} of model.meshes)if(proxies.has(g))lods.push([g,proxies.get(g)])
              register(key,{model,lods})
            }
          }
          used.set(key,model);return model
        }
      },
      finish(ok){
        if(prior)for(const g of prior.resources)if(!ok||!claimed.has(g))g.dispose()
        mounted=ok?next:null
        // The painter can keep its parts object in render closures. Sever this
        // transaction after ownership is settled, including skipped recipes.
        prior=next=null;claimed.clear();this.held=undefined
      }
    }
  }
}

export function buildCastle(scene,layout,kit,lights,workshopFittings){
  const region=layout.area.id,accent=layout.area.color,beacon=new T.Color(accent).multiplyScalar(2.6)
  const rows=castlePlacementRows(layout,kit)
  // The outer wall and Avenue copy these carvings into hundreds of fittings.
  // Share identical corners before copying; leave the common source kit untouched.
  const indexedCarvings=!region||region===1
  if(indexedCarvings)kit=Object.fromEntries(Object.entries(kit).map(([key,g])=>[key,weld(g)]))
  const avenue=region<=1||!!layout.survey,interior=region===1||layout.chapel||layout.survey?.plan||layout.vintage
  const rand=random(747+region*101),{surfaces:m,U}=lights, batches=[],byGeometry=new Map(),palette=new Map(),lanterns=[],flames=[],beamSites=[]
  const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry()
  const rock=new T.DodecahedronGeometry(1,0),drum=new T.CylinderGeometry(1,1,1,10)
  const cap=new T.ConeGeometry(1,1,8)
  const ring=new T.TorusGeometry(1,.029,6,52),disc=new T.CircleGeometry(1,48)
  const ceiling=new T.SphereGeometry(1,36,18,0,tau,0,PI*.5)
  const chandelierHoops=[1.18,.57].map(r=>new T.TorusGeometry(r,.045,5,32))
  const flame=grid(8,7,(u,v)=>{
    const r=sin(v*PI)**.71*(1.64-1.35*v)
    return [r*cos(u*tau)+v**3*.28,v*2-1,r*sin(u*tau)]
  },true)
  const petal=grid(3,4,(u,v)=>[(u-.5)*sin(v*PI)**.53,.17*sin(v*PI)+.19*abs(u-.5),v-.5])
  const arch=archivolt(3.22,.58,.4,0),string=archivolt(3.21,.16,.11,0,1)
  const lace=archivolt(3.46,.28,.094,0,10),outer=archivolt(3.74,.1,.155,0,1)
  const vault=grid(16,16,(u,v)=>{
    const a=u*2-1,b=v*2-1
    return [a*half,3.1*sqrt(max(0,1-min(a*a,b*b))),b*half,u,v]
  })
  const fabric=grid(32,27,(u,v)=>[(u-.5),v-.5-.097*abs(u*2-1)**.84,.059*sin(u*21.4+v*.84)+.023*sin(37*u+v*1.91)])
  const glass=grid(18,10,(u,v)=>[u-.5,v*(.59+.41*sqrt(max(0,1-(u*2-1)**2))),0,u,v])
  // The clock sees the Avenue's arch profile only across the valley.
  const sides=layout.clock?[1]:[-1,1]
  const silhouette=join([-1,1].flatMap(s=>sides.map(face=>grid(layout.clock?5:11,1,(u,v)=>{
    const r=3.96+.58*v,a=u*Math.acos(.74/r)
    return [s*(cos(a)*r-.74),r*sin(a),face*.392]
  },false,s===face))))
  const proxies=new Map([[kit.slab,cube],[arch,silhouette],[fabric,plane],
    [kit.column,new T.CylinderGeometry(.426,.471,4.4,8).translate(0,2.2,0)],
    [kit.rail,new T.BoxGeometry(.199,.82,.199).translate(0,.41,0)],
    [vault,grid(4,4,(u,v)=>[(u-.5)*span,3.1*sqrt(1-min((u*2-1)**2,(v*2-1)**2)),(v-.5)*span])]])
  let arena=false,city=false
  const cells=new Map(),cellSize=13
  // Test the cellar's dense runs of furniture against both the main
  // and reflected frusta just beyond the nearest bay.
  const nearParts=layout.chapel?2:layout.vintage?9:interior?11:region?38:7
  const bounds=new T.Box3(),frustum=new T.Frustum(),viewMatrix=new T.Matrix4(),sphere=new T.Sphere()
  if(avenue){
    proxies.set(ring,new T.RingGeometry(.968,1.032,32))
    proxies.set(disc,new T.CircleGeometry(1,20))
    // Keep the exact outlines and window openings from the Sculta solids
    // but drop their return faces once the carving is too far to read.
    const reliefs=[kit.regalLight,kit.tracery,kit.trefoil,kit.archivolt,kit.giltRib,kit.ogive,
      kit.slit,kit.sun,kit.star,kit.volute,kit.scrollFillet,kit.lancetHood,kit.escutcheon]
    if(layout.chapel||layout.clock||layout.vintage)reliefs.push(kit.moon,kit.ratchet,kit.spandrel,kit.dialRim)
    if(layout.clock||layout.vintage){
      // Preserve the split hem in silhouette beyond the nearest arcade.
      proxies.set(kit.pennon,grid(10,1,(u,v)=>{
        const x=u*2-1,t=Math.abs(x)
        return [x,v||Math.min(t*.39,.47-.4*t),0]
      }))
    }
    if(layout.vintage){
      reliefs.push(kit.vineCrest)
      proxies.set(kit.wineDrop,new T.LatheGeometry([[.02,0],[.767,.128],[1,.36],[.712,.597],[.154,.853],[.119,1]].map(p=>new T.Vector2(...p)),8))
      proxies.set(kit.link,new T.TorusGeometry(.37,.11,4,10).scale(1,1.62,1))
      proxies.set(kit.ferrule,new T.CylinderGeometry(1,1,1,8))
    }
    for(const g of reliefs){
      const {normal}=g.attributes,front=[]
      if(indexedCarvings){
        const {array}=g.index
        for(let i=0;i<array.length;i+=3)if(normal.getZ(array[i])>.999)front.push(...array.subarray(i,i+3))
        proxies.set(g,weld(g,front))
        continue
      }
      for(let i=0;i<normal.count;i+=3)if(normal.getZ(i)>.999)front.push(i,i+1,i+2)
      const flat=new T.BufferGeometry()
      for(const attr in g.attributes)flat.setAttribute(attr,g.attributes[attr])
      flat.setIndex(front)
      proxies.set(g,flat)
    }
    proxies.set(kit.pinnacle,new T.ConeGeometry(.915,1,8).translate(0,.5,0))
    const facets=layout.clock||layout.chapel?6:8
    proxies.set(kit.abacus,new T.CylinderGeometry(1,.79,1,facets).translate(0,.5,0))
    proxies.set(kit.cornerShaft,new T.CylinderGeometry(.93,.977,1,facets).translate(0,.5,0))
    if(region<=1){
      // Preserve the three setbacks and the foot of the high spires at a distance.
      proxies.set(kit.counterfort,join([
        cube.clone().scale(2,.266,1).translate(0,.133,.5),
        cube.clone().scale(1.666,.27,.864).translate(0,.401,.432),
        cube.clone().scale(1.448,.237,.692).translate(0,.6545,.346),
        cube.clone().scale(1.22,.227,.54).translate(0,.8865,.27)
      ]))
      proxies.set(kit.spire,join([new T.CylinderGeometry(.301,.38,.49,8).translate(0,.245,0),
        new T.ConeGeometry(.255,1.33,8).translate(0,1.155,0)]))
    }
    if(layout.chapel||layout.clock||layout.vintage||region<=1){
      proxies.set(kit.clusteredPier,proxies.get(kit.cornerShaft))
      // Distant drops along the bell and choir still need their glowing silhouette.
      proxies.set(kit.garnet,new T.OctahedronGeometry(1).scale(1,.5,.72).translate(0,.5,.04))
    }
  }
  // Keep the original first-use draw order without building a string key for every placement.
  function batch(g,mat){
    let materials=byGeometry.get(g)
    if(!materials)byGeometry.set(g,materials=new Map())
    let group=materials.get(mat)
    if(!group){
      materials.set(mat,group={g,mat,total:0,id:batches.length})
      batches.push(group)
    }
    group.total++
    return group
  }
  // Bounds use the full-precision transform. In the district's CPU pages
  // only the nine basis coefficients vary: the fourth row is constant, and
  // the translation is already stored on the placement for distance tests.
  const position=V(),size=V(),recentBasis=[]
  const matrixPages=[]
  let matrixPage,matrixOffset=0
  // The hash picks one of 512 construction-only slots; Object.is checks
  // all six inputs, including signed zero. Evictions never overwrite the
  // immutable coefficients already referenced by placements.
  function basis(w,h,d,rot,rx,rz,x,y,z){
    const i=((w*2971+h*7901+d*1319+rot*4051+rx*7411+rz*3541)|0)&511
    let s=recentBasis[i]
    if(s&&Object.is(w,s.w)&&Object.is(h,s.h)&&Object.is(d,s.d)&&Object.is(rot,s.rot)&&Object.is(rx,s.rx)&&Object.is(rz,s.rz)){
      s.matrix.setPosition(x,y,z)
      return s
    }
    if(!s)s=recentBasis[i]={matrix:new T.Matrix4()}
    s.w=w;s.h=h;s.d=d;s.rot=rot;s.rx=rx;s.rz=rz
    s.shape=null
    s.matrix.compose(position.set(x,y,z),quat.setFromEuler(yaw.set(rx,rot,rz)),size.set(w,h,d))
    if(!matrixPage||matrixOffset===matrixPage.length){
      matrixPages.push(matrixPage=new Float32Array(1024*9))
      matrixOffset=0
    }
    const e=s.matrix.elements,j=matrixOffset
    matrixPage[j]=e[0];matrixPage[j+1]=e[1];matrixPage[j+2]=e[2]
    matrixPage[j+3]=e[4];matrixPage[j+4]=e[5];matrixPage[j+5]=e[6]
    matrixPage[j+6]=e[8];matrixPage[j+7]=e[9];matrixPage[j+8]=e[10]
    s.row=(matrixPages.length-1)*1024+j/9;matrixOffset+=9
    return s
  }
  const tints=[],tintIds=new Map(),clips=[]
  // Walls and floors of the first district hide most of the view behind them. They are drawn
  // twice, depth first, so each pixel runs the long colour shader about once instead of 3 to 5 times.
  const broad=region?null:new Set([m.stone,m.floor]),unders=[]
  function put(g,mat,x,y,z,w=1,h=w,d=w,color=pale,rot=0,rx=0,rz=0,range=39){
    const a=Math.floor(x/cellSize),b=Math.floor(z/cellSize)
    const key=avenue?(a*1024+b)*256+Math.floor(y/22)+(arena?1e8:city?2e8:0):a*1024+b
    let cell=cells.get(key)
    if(!cell){
      cell={x:(a+.5)*cellSize,z:(b+.5)*cellSize,r2:0,arena,city}
      rows.begin(cell,cells.size);cells.set(key,cell)
    }
    const linear=basis(w,h,d,rot,rx,rz,x,y,z),matrix=linear.matrix
    if(avenue){
      if(!g.boundingBox)g.computeBoundingBox()
      cell.bounds??=new T.Box3()
      cell.bounds.union(placementBounds(bounds,g.boundingBox,matrix))
    }
    let tint=color
    if(!color?.isColor){
      tint=palette.get(color)
      if(!tint)palette.set(color,tint=new T.Color(color))
    }
    const proxy=proxies.get(g)
    if(g===arch||g===kit.column||g===kit.spire||g===vault||g===cube&&mat===m.stone&&max(w,h,d)>5)range=max(range,75)
    else if(g===fabric||g===glass)range=max(range,53)
    else if(g===lace||g===outer||g===string)range=18.5
    else if(g===flame||g===kit.cup||g===kit.chain||g===kit.jewel||g===petal)range=min(16,range)
    else if(g===drum&&w<.16)range=min(19,range)
    // Narrow distant details drop out below a pixel, while small nearby
    // lights, bells and the full gate profiles still use their explicit range.
    if(avenue&&range>390){
      const {min:a,max:b}=bounds
      range=min(range,max(390,max(b.x-a.x,b.y-a.y,b.z-a.z)*477))
    }
    // From the chapel keep the near gate and skyline. Trim only distant
    // avenue fittings before either the cell or the instance stores its range.
    if(layout.chapel&&city&&range>150){
      const {min:lo,max:hi}=bounds
      const radius=sqrt(max(hi.x-x,x-lo.x)**2+max(hi.y-y,y-lo.y)**2+max(hi.z-z,z-lo.z)**2)
      range=min(range,max(150,144*radius))
    }
    cell.r2=max(cell.r2,(range+.71*cellSize)**2)
    const close=!region&&(g===kit.column||g===kit.rail)?10:17
    const facade=avenue&&proxy&&mat!==m.enamel&&g!==arch&&g!==kit.column&&g!==kit.rail
    // Keep large silhouettes intact. A small fitting can use its relief
    // front sooner than a whole window can.
    const detail=layout.vintage?18:layout.chapel?min(28,14+2*max(w,h,d)):!region||interior?28:50
    const change=facade?g.userData.detailRange??max(detail,w*5,h*2):close
    const {min:lo,max:hi}=bounds
    // A hanging lamp and a pier may use the same transform but have
    // different origins. Share local bounds only with the same geometry.
    if((layout.chapel||layout.vintage)&&linear.shape!==g){
      linear.shape=g
      linear.clip={dy:layout.vintage?0:(lo.y+hi.y)/2-y,top:hi.y-y,rx:max(hi.x-x,x-lo.x),rz:max(hi.z-z,z-lo.z),id:clips.length+1}
      clips.push(linear.clip)
    }
    const clip=linear.clip,cy=clip?y+clip.dy:y
    const full=batch(g,mat)
    if(proxy)full.far=batch(proxy,mat)
    if(broad?.has(mat)){
      // The middle extent: a wall or a floor has a broad side, a shaft or a rail has none.
      const a=hi.x-lo.x,b=hi.y-lo.y,c=hi.z-lo.z,side=a+b+c-max(a,b,c)-min(a,b,c)
      full.side=max(full.side||0,side)
      if(proxy)full.far.side=max(full.far.side||0,side)
    }
    const radius=avenue?sqrt(max(hi.x-x,x-lo.x)**2+max(hi.y-cy,cy-lo.y)**2+max(hi.z-z,z-lo.z)**2):0
    let tintId=tintIds.get(tint)
    if(tintId===undefined)tintIds.set(tint,tintId=tints.push(tint)-1)
    rows.record(cell,x,y,z,radius,range*range,change*change,full.id,linear.row,tintId,clip?clip.id:0)
  }
  const box=(x,y,z,w,h,d,mat=m.stone,c=blue,r=0,far=39)=>put(cube,mat,x,y,z,w,h,d,c,r,0,0,far)
  const stone=(x,y,z,w,h,d,c=pale,r=0,far=28)=>put(kit.slab,m.edge,x,y,z,w,h,d,c,r,0,0,far)
  const gold=(g,x,y,z,w,h,d,r=0,c=brass,near=32)=>put(g,m.bronze,x,y,z,w,h,d,c,r,0,0,near)
  function candle(x,y,z,size=1,stand=false){
    size*=.61
    if(stand)gold(kit.cup,x,y,z,size,size,size,0,brass,19)
    const bottom=y+(stand?.67*size:0),h=(.217+.32*rand())*size
    const radius=size*(.04+.022*rand())
    put(drum,m.plain,x,bottom+h/2,z,radius,h,radius,0xf6cf97,0,0,0,23)
    put(flame,m.glow,x,bottom+h+.066*size,z,.021*size,.068*size,.021*size,new T.Color(8.4,3.6,.83),0,0,0,31)
    flames.push([x,bottom+h+.059*size,z,size])
  }
  function candles(x,y,z,n=5,r=.33,stand=false){
    for(let i=0;i<n;i++){
      const a=i*2.4,rad=sqrt(i/n)*r
      candle(x+cos(a)*rad,y,z+sin(a)*rad,.65+rand()*.77,stand&&i%3===0)
    }
    lanterns.push(V(x,y+(stand?.642:.42),z))
  }
  function pillar(x,y,z,sy=1,scale=1){
    stone(x,y+.11,z,1.49*scale,.24,1.49*scale)
    put(kit.column,m.stone,x,y+.16,z,scale,sy,scale,blue,PI/16)
    for(let i=0;i<6;i++){
      const a=i*PI/3
      put(drum,m.edge,x+cos(a)*.37*scale,y+2.3*sy,z+sin(a)*.37*scale,.121*scale,3.32*sy,.121*scale,pale,0,0,0,25)
    }
    const t=y+4.57*sy
    for(const [lift,w,h] of [[-.71,.49,.072],[-.09,.64,.072],[-3.77,.49,.04]]){
      gold(drum,x,t+lift*sy,z,w*scale,h,w*scale,0,0x80634b,23)
    }
    put(cube,m.trim,x,t-.285*sy,z,1.096*scale,.406*sy,1.096*scale,gray,0,0,0,29)
    stone(x,t,z,1.44*scale,.21,1.44*scale)
  }
  function opening(x,y,z,r,wide=1,high=1){
    const rh=y+4.57*high
    put(arch,m.stone,x,rh,z,wide,high,1,pale,r)
    for(const s of [-1,1]){
      const a=x+s*sin(r)*.399,b=z+s*cos(r)*.399
      put(string,m.edge,a,rh,b,wide,high,1,pale,r,0,0,34)
      put(lace,m.trim,a,rh,b,wide,high,1,0xac9a86,r,0,0,27)
      put(outer,m.edge,a,rh,b,wide,high,1,gray,r,0,0,29)
    }
    put(kit.slab,m.edge,x,rh+4.13*high,z,.48*wide,.84*high,1.11,pale,r)
  }
  function emblem(x,y,z,r,scale){
    gold(kit.moon,x,y,z,scale,scale,scale,r,0xe9bc75)
    gold(kit.star,x+sin(r)*.04,y+.11*scale,z+cos(r)*.04,.274*scale,.593*scale,.95*scale,r,0xffcb83)
    for(let j=0;j<12;j++)gold(kit.chain,x,y+scale*(.95+j*.184),z,scale,scale,scale,r+(j%2)*1.57,iron,23)
  }
  function standard(x,y,z,r,w=1.7,h=5.4){
    put(fabric,m.cloth,x,y,z,w,h,w,0xffffff,r)
    gold(cube,x,y+h*.5,z,w+.42,.064,.083,r,0xc1935b)
    for(const s of [-1,1])gold(kit.jewel,x+s*cos(r)*(w*.5+.21),y+h*.5,z-s*sin(r)*(w*.5+.21),.156,.11,.152,r)
  }
  function shrine(x,y,z,r,s=1){
    put(kit.altar,m.stone,x,y,z,s,s,s,pale)
    put(cube,m.trim,x,y+.64*s,z,.91*s,.43*s,.91*s,gray,r)
    gold(drum,x,y+1.044*s,z,.777*s,.035,.777*s)
    candles(x,y+1.15*s,z,7,.56*s,true)
    layout.block(x,z,.74*s,.74*s,1.7)
  }
  function rubble(x,y,z,r=1,n=12){
    for(let j=0;j<n;j++){
      const t=rand()*tau,len=rand()*r,w=.049+rand()**3*.23
      put(rock,m.edge,x+cos(t)*len,y+w*.23,z+sin(t)*len,w,w*rand()*.81,w*(.57+rand()),gray,t,rand(),rand(),21)
    }
  }
  function roses(x,y,z,r=1,n=25){
    for(let j=0;j<n;j++){
      const a=rand()*tau,len=rand()*r,w=.054+rand()*.082
      put(petal,m.plain,x+cos(a)*len,y+.015,z+sin(a)*len,w,w,w*1.38,rand()>.5?0x82172f:0x4f0b23,a,rand()*.31,.13,17)
    }
  }
  function vine(x,y,z,a,h=3){
    for(let j=0;j<2;j++){
      const knots=[]
      for(let i=0;i<=9;i++){
        const b=a+j*.62+i*.25
        knots.push([.69*sin(b)+rand()*.28,-h*i/9,.69*cos(b)+rand()*.24])
      }
      put(tube(knots,.021,4,16),m.plain,x,y,z,1,1,1,0x392830,0,0,0,20)
      for(let i=0;i<34;i++){
        const t=rand()*9,b=a+j*.62+t*.25+rand()*.36,w=.105+rand()*.196
        put(petal,m.plain,x+.84*sin(b)+.34*rand(),y-h*t/9,z+.84*cos(b)+.29*rand(),w,w,w*1.24,rand()<.37?0x751129:0x39152a,b,1.12+rand()*.6,rand()*3,19)
      }
    }
  }
  function chandelier(x,y,z,scale=1){
    for(const hoop of chandelierHoops)put(hoop,m.bronze,x,y,z,scale,scale,scale,brass,0,PI/2,0,27)
    for(let j=0;j<12;j++){
      const a=j*tau/12,q=x+cos(a)*1.18*scale,p=z+sin(a)*1.18*scale
      candle(q,y,p,.66,true)
      if(j%3===0){
        put(drum,m.bronze,x+.59*cos(a)*scale,y+1,z+.59*sin(a)*scale,.023,2.32,.023,brass,-a,0,.53,24)
        gold(kit.jewel,q,y-.21,p,.103,.095,.24,0,brass,22)
      }
    }
    gold(drum,x,y+3.15,z,.043,5.87,.043)
    lanterns.push(V(x,y+.36,z))
  }
  // The upper walls and lower bridge foundations are separate so the arcades
  // can be seen from outside by the detached camera.
  function slab(x,h,z,w,d,depth=.55){
    // Keep the wearing face fixed; any thinner course loses depth on its underside.
    box(x,h-.284+(.55-depth)/2,z,w,depth,d,m.stone,gray,0,region?67:246)
    put(plane,m.floor,x,h,z,w,d,1,region===1?0xf5e5c8:0xbecee1,0,-PI/2,0,avenue?130:44)
  }
  function rail(x,z,y,X,Z,Y=y){
    const dx=X-x,dz=Z-z,dy=Y-y,r=Math.atan2(-dz,dx)
    const length=Math.hypot(dx,dz),slope=Math.atan2(dy,length)
    const n=Math.ceil(length/.553)
    for(let i=0;i<=n;i++){
      const t=i/n,a=x+dx*t,b=z+dz*t,h=y+dy*t
      if(i===0||i===n||i%6===0){
        stone(a,h+.49,b,.207,1.02,.207,pale,r,40)
        gold(kit.jewel,a,h+1.076,b,.132,.161,.132,r)
      }else put(kit.rail,m.stone,a,h+.084,b,.826,1,.826,gray,r,0,0,25)
    }
    for(const lift of [.063,.982])put(cube,m.edge,(x+X)/2,(y+Y)/2+lift,(z+Z)/2,Math.hypot(length,dy)+.097,.131,.193,pale,r,0,slope,49)
    put(cube,m.bronze,(x+X)/2,(y+Y)/2+1.056,(z+Z)/2,Math.hypot(length,dy),.021,.134,brass,r,0,slope,32)
  }
  let screeBed
  function flight({x,z,base,h,dx,dz,length,count,angle:r,width,large,rubble,ruinRamp,sunStair}){
    if(ruinRamp)return ruinsFlight({put,box,cube,m},{x,z,base,h,dx,dz,length,width,kind:ruinRamp})
    if(rubble){
      // The terrace's collapsed bank has one worn line, not a paved slab
      // between two kerbs. This seed is local: no other dressing or loot moves.
      const grit=random(22489),rise=h-base,rim=width*.5
      const spread=(t,side)=>rim+.52+.52*(1-t)+.24*sin(9*t+side*1.8)+.14*sin(20*t+side)*sin(PI*t)
      const track=t=>.26*sin(5*t)-.07
      const edge=(t,s)=>clamp((abs(s)-rim-.025)/(spread(t,Math.sign(s))-rim-.025))
      const bed=(t,s)=>rise*clamp(t)*(1-edge(t,s)**1.2)-.035
      const turn=Math.atan2(-dz,dx),sx=x-length*dx,sz=z-length*dz
      screeBed=grid(16,14,(u,v)=>{
        const t=u+(u>0&&u<1?(grit()-.5)*.038:0)
        const side=2*v-1+(v>0&&v<1?(grit()-.5)*.055:0),s=side*spread(t,Math.sign(side))
        const outside=clamp((abs(s-track(t))-.75)/.9)
        const lift=(.033+.09*outside)*(grit()-.5)
        const dust=.55+.48*grit()+.18*(1-outside)
        return [length*t,bed(t,s)+lift,s,0,0,dust,dust*.91,dust*.82]
      },false,true)
      screeBed.name='Royal Terrace scree bed'
      put(screeBed,m.enamel,sx,base,sz,1,1,1,0x665d53,turn,0,0,99)
      const flint=new T.IcosahedronGeometry(1,0),slope=Math.atan2(rise,length)
      flint.name='Royal Terrace stone flakes'
      const tones=[0x85776d,0xa99b89,0xb2aba0,0x79756e,0xc3b59e,0x979188]
      function fragment(t,s,size,thick){
        const a=grit()*tau,c=tones[Math.floor(grit()*tones.length)]
        const y=base+bed(t,s)+thick*.22
        const paleChip=grit()<.44,fragmentMat=paleChip?m.plain:m.edge
        put(grit()<.76?flint:rock,fragmentMat,sx+dx*t*length-dz*s,y,sz+dz*t*length+dx*s,
          size*(1+.48*grit()),thick,size*(.42+.46*grit()),paleChip?0x67625c:c,turn+a,
          -slope*sin(a)+(grit()-.5)*.25,slope*cos(a)+(grit()-.5)*.3,size>.22?70:24)
      }
      // Fracture fans tail out towards the toe. Large slabs stay off the
      // walking line; only low flakes cross it. No collision is added.
      for(const [u,s,n] of [[-.05,1.7,9],[.11,-1.43,14],[.33,1.88,11],[.57,-1.9,7],[.83,1.41,12]]){
        for(let i=0;i<n;i++){
          const t=clamp(u+(grit()-.5)*.28,-.16,.99)
          const side=Math.sign(s)*max(1.22,abs(s)+(grit()-.5)*.70)
          const size=.13+.34*grit()**1.4
          fragment(t,side,size,size*(.32+.48*grit()))
        }
      }
      for(let i=0;i<151;i++){
        const t=grit()*1.14-.14,s=(2*grit()-1)*(rim+.05),lane=abs(s-track(t))<.72
        const size=(lane?.06:.095)+(lane?.126:.19)*grit()
        fragment(t,s,size,size*(lane?.24:.38))
      }
      return
    }
    const tread=length/count
    // On the two Royal Forge sun stairs the metal and stone fronts were flush.
    // Extend only the exposed metal face, leaving its back set into the riser.
    const lip=sunStair ? .004 : 0
    const votive=region===1&&width>5&&z< -240&&x===0
    for(let i=0;i<count;i++){
      const inset=length-(i+.5)*tread
      // In the cellar each tread bears on solid masonry down to the lower floor.
      const skirt=(!region&&base<0||region===1&&large)?.16*i:0
      stone(x-inset*dx,base+.16*i+.071-skirt*.5,z-inset*dz,width+.126,.176+skirt,tread+.018,pale,r,sunStair?138:avenue&&width>5?302:skirt?99:46)
      const nose=inset+(tread+lip)*.5
      gold(cube,x-nose*dx,base+.16*i+.127,z-nose*dz,width,.019,.018+lip,r,0xb49869,23)
      if(votive){
        const u=z+inset,y=base+i*.16
        box(0,y+.087,u,3.64,.177,tread+.031,m.carpet,0x9c2134,0,112)
        for(const side of [-1,1]){
          box(side*1.78,y+.09,u,.094,.187,tread+.042,m.bronze,0xf2c785,0,89)
          if(i%5===1)candle(side*2.45,y+.16,u,1.48,i%10===1)
        }
      }
    }
    if(votive){
      box(0,h+.006,z-.52,3.64,.014,1.05,m.carpet,0x9c2134,0,110)
      for(const s of [-1,1])box(s*1.78,h+.02,z-.52,.094,.014,1.05,m.bronze,0xf2c785,0,95)
    }
    if(large){
      const slope=Math.atan2(h-base,length)
      put(cube,m.stone,x-length*.5*dx,(h+base)*.5-.152,z-length*.5*dz,Math.hypot(length,h-base)+.05,.367,width+.13,gray,Math.atan2(-dz,dx),0,slope,avenue?255:72)
    }
    for(const s of [-1,1]){
      const a=x+s*dz*width*.5,b=z-s*dx*width*.5
      if(large)rail(a-dx*length,b-dz*length,base,a,b,h)
      if(!avenue)for(let i=0;i<count;i+=large?4:2){
        const k=length-(i+.5)*tread
        candle(a-k*dx-s*dz*.222,base+(i+1)*.16,b-k*dz+s*dx*.222,.93)
      }
    }
  }
  U.district.value=layout.keep?-1:layout.survey?0:region
  U.haze.value.set(...[[.93,1.055,1.16],[1.04,1.04,.98],[1.016,1.296,1.47],[1.59,.816,1.358],
    [2.137,.793,.929],[.383,1.414,1.194],[.897,1.463,.834],[1.81,1.053,.72],[2.518,.419,.68],[.96,1.07,1.22],[.88,1.29,1.38],[1.28,1.04,.91],[.75,1.22,1.19]][region])
  const stage=lights.sky.material.uniforms.stage
  const parts={scene,layout,proxies,workshopFittings,gateSun:lights.gateSun,kit,m,put,box,flight,cube,rock,plane,drum,disc,ring,arch,cap,lanterns,stage,actorFeet:U.hero,candles,roses,chandelier,flame,flames,beamSites}
  const paint=districtPainter(region),heart=layout.keep&&paint.heart(parts)
  const throughDoor=layout.vintage&&paint.sight(layout)
  const openViews=new Set()
  if(layout.keep){
    paint.shell(parts)
  }else if(layout.chapel||layout.vintage){
    city=true
    paint.skyline(parts)
    city=false
  }else if(layout.curtain&&layout.avenue){
    city=true
    wallSkyline(parts)
    // The follow camera can still be under an arch as the player steps outside.
    if(layout.curtain.ruins){openViews.add(layout.curtain.ruins.lookout.zone);for(const e of layout.curtain.ruins.exterior)openViews.add(e.cell.zone)}
    for(const {cell,other} of layout.arches){
      if(!cell.zone.inside)openViews.add(other.zone)
      if(!other.zone.inside)openViews.add(cell.zone)
    }
    city=false
  }else if(region===1){
    towers(parts)
  }
  const animateRuins=layout.curtain?.ruins&&ruinsScenery(parts)
  const animateGate=region===1&&innerGate(parts)
  const mirrors=buildMirrors(parts)
  const animateDistrict=heart?paint.finish(parts,heart):paint?paint.build(parts):avenue&&buildOuterWall(parts)
  const art=region&&!avenue&&landmarks({layout,m,kit,put,block:layout.block,beamSites,flames,candles,roses,box,
    cube,rock,cap,drum,disc,ring,plane,flame,petal,beacon})
  const covered=avenue?new Set():new Set(Array.from(layout.zones.values()).filter(z=>z.type.includes('Boss')||
    ['宝箱','精英','休息'].includes(z.type)||[2,3,4,7].includes(region)&&z.type!=='楼梯'&&z.type!=='连接').map(z=>z.id))
  const wind=random(409)
  if(!layout.survey)for(const tile of layout.tiles.values()){
    const {id,x,z,h,u,v,cut,log}=tile
    if(log||tile.fracture||tile.storyRescuePit)continue
    if(tile.courtDeck)continue
    if(layout.curtain?.ruins&&id===85&&u>=52&&u<=58&&v>=43&&v<=48){
      // The bell-side cutouts stay on their original narrow ledge.
      if(v===48)for(const [cx,cz,w,d] of slabPanels(tile)||[[x,z,span,span]]){
        const left=Math.max(arcadeLip(u),cx-w/2),right=cx+w/2
        if(right>left)slab((left+right)/2,h,cz,right-left,d)
      }
      continue
    }
    const rp=slabPanels(tile);if(rp){for(const [cx,cz,w,d,depth] of rp)slab(cx,h,cz,w,d,depth)}
    else if(!cut)slab(x,h,z,span,span)
    else{
      // Three floor pieces leave the upper half of the stair uncovered.
      const {dx,dz,width:w,inset:k}=cut,side=(span-w)*.5
      if(cut.sunStair&&id===87){
        slab(x,h,z,w,span-2*k)
        continue
      }
      slab(x+dx*k*.5,h,z+dz*k*.5,span-abs(dx)*k,span-abs(dz)*k)
      for(const s of [-1,1]){
        if(cut.sunStair&&s===1)continue
        const a=x-dx*(half-k*.5),b=z-dz*(half-k*.5)
        slab(a+s*dz*(half-side*.5),h,b+s*dx*(half-side*.5),dx?k:side,dx?side:k)
        box(a+s*dz*w*.5,h-k/2,b+s*dx*w*.5,dx?k:.095,k,dx?.095:k,m.stone)
      }
    }
    if(avenue)continue
    const indoor=covered.has(id)
    const throne=layout.zones.get(id).type==='主Boss'
    if(!throne&&art&&!cut&&(id===0&&x===0&&z===0||id!==0&&layout.zones.get(id).type!=='楼梯'&&
      (layout.ports.some(p=>p.cell.x===x&&p.cell.z===z)||(u+v*3)%13===0)))art.feature(x,h,z,id===0)
    if(!indoor)for(let j=0;j<(id===0?6:3);j++){
      const w=.052+.042*wind()
      put(petal,m.falling,x+5.3*(wind()-.5),h,z+5.3*(wind()-.5),w,w,w*1.4,
        wind()<.6?accent:wind()<.4?0x87132c:0xb82438,wind()*tau,wind()*.7,wind()*.52,24)
    }
    if(indoor){
      put(vault,m.stone,x,h+7.01,z,1,1,1,gray)
      if(!throne&&!cut&&((u+v)%4===0||id===15)&&![39,43,44,45,46,foxHall.id].includes(id))chandelier(x,h+4.4,z,.88)
      if(!cut&&[2,8].includes(region)){
        put(plane,m.carpet,x,h+.012,z,3.92,span,1,0xffffff,0,-PI/2,0,35)
      }
    }
    if(rand()<.35||id===0)roses(x+rand()*3-1.5,h,z+rand()*3-1.5,3.14,35)
  }
  for(const {x,h,z} of layout.posts.values()){
    pillar(x,h,z)
    if(rand()<.34||abs(x)<5&&abs(z)<6)vine(x,h+5.2,z,rand()*tau,3.16+rand()*1.3)
    if(rand()<.61)rubble(x,h,z,1.56)
  }
  if(!layout.survey)for(const {x,z,base,h,angle:r,cell,other,stair} of layout.arches){
    const y=stair?(h+base)*.5:base
    if(stair)for(const s of [-1,1]){
      const wing=(span-stair.width)*.5,off=s*(half-wing*.5)
      box(x+cos(r)*off,y,z-sin(r)*off,wing,h-base,.68,m.stone,gray,r,57)
    }
    if(avenue)continue
    const first=cell.id===0&&other.id===1
    opening(x,y,z,r,.887,.94)
    for(const s of [-1,1]){
      const cx=x+cos(r)*s*2.893,cz=z-sin(r)*s*2.893
      pillar(cx,y,cz,.94,.84)
      if(rand()<.51||first)standard(cx+sin(r)*.66,y+4.48,cz+cos(r)*.66,r,1.24,4.92)
      if(rand()<.41||first){
        candles(cx+sin(r)*.93,h,cz+cos(r)*.93,5,.38,true)
        roses(cx,h,cz,2.12,34)
      }
    }
    if(first||[11,26,43,44,45,46,47,foxHall.id].includes(other.id))emblem(x,y+5.39,z,r,.92)
  }
  if(!layout.survey)for(const s of layout.steps)flight(s)
  let n=0
  if(!avenue)for(const {x,z,base,h,angle:r,open,cell,other,nx,nz,exit,port} of layout.walls){
    const first=cell.id===0, id=cell.id
    n++
    if(!other){
      const depth=base+21
      box(x,base-depth*.5,z,7.61,depth,.89,m.stone,gray,r,77)
      for(let i=-1;i<=1;i++)box(x+i*cos(r)*3.22,base-depth*.5,z-i*sin(r)*3.22,.75,depth,1.45,m.edge,pale,r,65)
      for(let i=0;i<3;i++)for(const s of [-1,1]){
        const y=base-2.46-4.48*i,px=x+cos(r)*s*1.74,pz=z-sin(r)*s*1.74
        put(plane,m.glow,px+nx*.453,y,pz+nz*.453,.272,1.452,1,(n+i)%3===1?new T.Color(.294,.486,.781):new T.Color(1.52,.622,.211),r+PI,0,0,68)
        box(px+nx*.53,y-.734,pz+nz*.53,1.07,.095,.38,m.edge,gray,r,54)
      }
    }
    if(port){
      const tint=new T.Color(regions[port.to].color).multiplyScalar(2.3)
      opening(x,base,z,r,.887,.93)
      for(const s of [-1,1]){
        const px=x+s*nz*2.72,pz=z+s*nx*2.72
        pillar(px,base,pz,.94,.84)
        candles(px-nx*.64,base,pz-nz*.64,7,.3,true)
        put(cube,m.glow,px-nx*.43,base+2.49,pz-nz*.43,.063,4.51,.08,tint,r)
      }
      for(const radius of [1.36,1.76])put(ring,m.glow,x,base+2.56,z,radius,radius,.5,tint,r)
      put(kit.star,m.glow,x,base+2.56,z,.84,1.32,1,tint,r)
      put(kit.moon,m.bronze,x,base+2.56,z,1.19,1.19,.78,brass,r)
      put(disc,m.seal,x-nx*1.83,base+.025,z-nz*1.83,1.47,1.47,1,tint,0,-PI/2)
      beamSites.push([x,base,z,nx,nz])
      if(!exit)rail(x-half*nz,z-half*nx,base,x+half*nz,z+half*nx)
      continue
    }
    if(exit){
      opening(x,base,z,r,.759,.487)
      for(const s of [-1,1]){
        const px=x+s*cos(r)*2.49,pz=z-s*sin(r)*2.49
        pillar(px,base,pz,.49,.68)
        candles(px-nx*.61,base,pz-nz*.61,5)
      }
      continue
    }
    if(open){
      stone(x,base+.091,z,span,.197,.62,gray,r,42)
      stone(x,base+1.045,z,span,.161,.47,gray,r,41)
      for(let i=-7;i<=7;i++)put(kit.rail,m.stone,x+cos(r)*.445*i,base+.166,z-sin(r)*.445*i,1,1,1,gray,r,0,0,23)
      if(art)art.balcony(x,base,z,r,n,first)
      if(region||![31,38,40,54,55,56,57].includes(id)){
        opening(x,base,z,r)
        if(n%3===0&&!first&&!([3,5,7].includes(region)&&n%5===0))standard(x,base+5.22,z,r,1.74,5.07)
        if(first||n%3===1)beamSites.push([x,base,z,nx,nz])
      }
      if(first||rand()<.56){
        const k=first?1.91:rand()*3.7-1.84
        const lx=x+k*cos(r),lz=z-k*sin(r)
        candles(lx,base+1.13,lz,4,.26,false)
        if(first)roses(lx-nx,base,lz-nz,1.93)
      }
      continue
    }
    const variation=(n+id)%5
    box(x,(base+h)*.5+4.46,z,span,9.06+h-base,.68,m.stone,gray,r,51)
    for(const lift of [.33,.77,4.35,7.87,8.79]){
      stone(x,base+lift,z,span,lift===.33?.5:.18,1.026,gray,r,38)
    }
    for(const sign of other?[1,-1]:[1]){
      const rotation=r+(sign===1?0:PI)
      const px=x-nx*sign*.438,pz=z-nz*sign*.438
      const level=sign===1?cell.h:other.h
      const stained=variation===0||variation===2||id===11||id===43||first
      const side=sign>0?id:other.id
      if(art&&(side===0||variation===1||variation===3&&[3,5,7].includes(region))){
        art.gallery(px,level,pz,rotation,n)
        continue
      }
      if(stained||side===43||side===39||side===11){
        if(id===11||id===15||id===39||id===43||n%3===0)beamSites.push([px,level,pz,nx*sign,nz*sign])
        put(glass,m.glass,px,level+1.29,pz,4.08,6.38,1,pale,rotation)
        for(const k of [-2.04,-.756,.756,2.04]){
          stone(px+cos(r)*k,level+3.76,pz-sin(r)*k,.168,5.11,.39,pale,r,36)
        }
        stone(px,level+1.18,pz,4.61,.34,.57,pale,r)
        put(arch,m.edge,px,level+5.42,pz,.616,.59,.71,gray,r)
        candles(px-nx*sign*.112,level+1.33,pz-nz*sign*.112,4,.23)
      }else{
        opening(x,level,z,r)
        standard(px-nx*sign*.225,level+4.828,pz-nz*sign*.225,r,2.36,5.925)
        for(const s of [-1,1]){
          const cx=px+cos(r)*s*1.96,cz=pz-sin(r)*s*1.96
          put(cube,m.trim,cx,level+3.25,cz,.65,5.1,.36,gray,r,0,0,28)
          if(s>0)shrine(cx-nx*sign*.52,level,cz-nz*sign*.52,rotation,.77)
        }
      }
      if(rand()<.45)rubble(px,level,pz,2.04,21)
      if(rand()<.67)roses(px,level,pz,2.41,26)
    }
  }
  // Close the vaults with broad, low-poly roof ridges visible from the upper bridges.
  const tiled=join([-1,1].flatMap(s=>[
    grid(1,1,(u,v)=>[s*(1-v),v,(2*u-1)*(1-.434*v)],false,s===1),
    grid(1,1,(u,v)=>[(2*u-1)*(1-v),v,s*(1-.434*v)],false,s===-1)
  ]))
  for(const zone of layout.zones.values()){
    if(!covered.has(zone.id)||zone.cells.length<zone.w*zone.d)continue
    const {height:h,u,v,w,d}=zone
    const x=span*(v-46+(d-1)*.5),z=span*(1-u-(w-1)*.5),r=w>=d?0:PI/2
    const a=min(d,w)*half+.34,b=max(d,w)*half+.34,y=h+10.38
    const loft=2.46+a*.274
    box(x,y-1.011,z,a*2-.76,2.063,b*2-.76,m.stone,gray,r,81)
    box(x,y,z,2*a,.38,2*b,m.edge,0x716570,r,79)
    put(tiled,m.stone,x,y,z,a,loft,b,0x454861,r,0,0,84)
    box(x,y+loft,z,.336,.36,b*1.17,m.edge,iron,r,84)
    for(const s of [-1,1]){
      const px=x+s*b*.568*sin(r),pz=z+s*b*.568*cos(r)
      put(kit.spire,m.bronze,px,y+loft,pz,.775,.944,.775,brass,0,0,0,84)
    }
    if([5,19,25,33,43,50,51].includes(zone.id)){
      const px=x+half*(d-1),pz=z-half*(w-1)
      put(drum,m.stone,px,y+4.92,pz,2.39,10.22,2.39,gray,0,0,0,85)
      for(const H of [7.12,9.79])put(drum,m.edge,px,y+H,pz,2.61,.374,2.61,pale,0,0,0,85)
      put(cap,m.edge,px,y+14.65,pz,3.07,9.83,3.07,ebony,0,0,0,85)
      put(kit.spire,m.bronze,px,y+19.34,pz,1,1.47,1,brass,0,0,0,85)
      for(let j=0;j<10;j++){
        const a=(j+.5)*tau/10
        put(plane,m.glow,px+2.29*sin(a),y+8.45,pz+2.29*cos(a),.411,1.55,1,new T.Color(1.72,.681,.198),a,0,0,83)
      }
    }
  }
  if(layout.lift.stops.length)buildLift()
  function buildLift(){
  const {x:cx,z:cz,stops}=layout.lift
  const crown=stops.at(-1).h+5.38,piers=new Map()
  for(const stop of stops){
    const {h:y,exit:x}=stop
    if(region){
      const l=min(cx,x),r=max(cx,x)
      slab(x,y,12.36,3.88,1.92)
      for(const d of [1.06,1.16])put(ring,m.glow,x,y+.018,12.77,d,d,.49,beacon,0,-PI/2)
      put(kit.star,m.bronze,x,y+.022,12.77,.731,.792,.119,brass,0,-PI/2)
      slab((l+r)/2,y,15.26,r-l+3.88,3.88)
      slab(cx,y,20.38,5.88,6.36)
      const barrier=(a,b,c,d)=>{if(abs(a-c)+abs(b-d)>.01)rail(a,b,y,c,d)}
      for(const sign of [-1,1]){
        rail(x+1.94*sign,11.4,y,x+1.94*sign,13.32)
        rail(cx+2.94*sign,17.2,y,cx+2.94*sign,23.56)
        rail(cx+2.94*sign,23.56,y,cx+1.87*sign,23.56)
        pillar(cx+2.94*sign,y,17.2,.98,.68)
        candles(cx+sign*2.39,y,18.61,4,.28,true)
        if(stop.level===stops.length)put(kit.spire,m.bronze,cx+2.94*sign,y+4.32,17.2,1,2,1,brass)
      }
      barrier(l-1.94,13.32,x-1.94,13.32)
      barrier(x+1.94,13.32,r+1.94,13.32)
      barrier(l-1.94,17.2,cx-(x>=cx?1.94:2.94),17.2)
      barrier(cx+(x<=cx?1.94:2.94),17.2,r+1.94,17.2)
      for(const a of new Set([l-1.94,r+1.94]))rail(a,13.32,y,a,17.2)
      for(let p=l+3.8;p<r-3;p+=7.6){
        for(const z of [13.32,17.2]){
          piers.set(Math.round(p*10)+':'+z,{p,y,z})
          gold(kit.spire,p,y+1.01,z,.57,.74,.57)
        }
        candles(p,y+1.1,13.32,3,.145)
      }
    }
    put(disc,m.seal,cx,y+.014,21.25,1.53,1.53,1,accent,0,-PI/2)
    for(const r of [1.28,1.61])put(ring,m.glow,cx,y+.024,21.25,r,r,.26,beacon,0,-PI/2)
    for(const sign of [-1,1]){
      gold(cube,cx+sign*.25,y+.04,19.44,.66,.028,.103,sign*-.69)
      for(let i=0;i<2;i++)put(kit.jewel,m.glow,cx+sign*.19,y+.052,19.83+i*.37,.094,.184,.15,beacon,0,PI/2)
      for(const z of [cz-1.97,cz+1.97]){
        pillar(cx+2.11*sign,y,z,.99,.62)
        gold(cube,cx+sign*1.94,y+2.18,z,.094,rise,.115)
        put(cube,m.glow,cx+sign*1.82,y+2.18,z,.041,rise,.04,beacon)
      }
    }
    opening(cx,y,cz-1.98,0,.577,.46)
    for(let j=0;j<stop.level;j++)put(kit.star,m.glow,cx+(j-.5*(stop.level-1))*.291,y+3.35,cz-1.675,.121,.19,.142,beacon)
  }
  for(const {p,y,z} of piers.values())put(drum,m.stone,p,(y-22.43)/2,z,.52,y+21.57,.52,gray,0,0,0,89)
  for(const s of [-1,1])for(const v of [-1,1]){
    const x=cx+s*2.11,z=cz+v*1.97
    box(x,-9,z,.77,18,.77,m.stone,gray,0,82)
    put(kit.spire,m.edge,x,crown-.77,z,.95,2.1,.95,brass,0,0,0,91)
    for(let j=0;j<Math.ceil((crown+1)/.35);j++)
      put(kit.chain,m.bronze,cx+s*1.57,crown-j*.35,cz+v*1.56,1.81,1.81,1.81,brass,j%2*PI/2)
  }
  put(drum,m.edge,cx,crown-.66,cz,3.49,.43,3.49,pale,0,0,0,91)
  put(cap,m.stone,cx,crown+3.73,cz,3.37,8.78,3.37,ebony,0,0,0,108)
  put(kit.spire,m.bronze,cx,crown+7.78,cz,1.12,2.78,1.12,brass,0,0,0,111)
  for(const h of [crown,crown+1.48])put(ring,m.glow,cx,h,cz,3.58,3.58,.65,beacon,0,PI/2,0,102)
  }
  // Distant, fully modeled aqueducts, spires and buttresses hold parallax against the sky.
  if(!avenue)for(const side of [-1,1]){
    const x=side>0?32:(layout.bounds.v-49)*span
    for(let j=-2;j<Math.ceil(layout.bounds.w*2/3)+2;j++){
      const z=14-j*11.4, y=-.73+1.03*sin(j*.47)+5.8*(side<0)
      put(arch,m.stone,x,y-6.82,z,1.53,1.56,2,gray,PI/2,0,0,97)
      box(x,y-12,z+5.7,2.25,24,1.94,m.stone,gray,0,97)
      box(x,y+.26,z,1.91,.83,11.41,m.stone,gray,0,97)
      put(kit.spire,m.edge,x,y+.67,z+5.7,1,1.1,1,blue,0,0,0,90)
      if(j%4!==0)continue
      const lift=y+5+rand()*6
      for(const off of [-2.66,0,2.66]){
        const w=off===0?3.18:1.24,top=lift+(off===0?1.34:rand()*3)
        put(drum,m.stone,x,top-17,z+off,w,34,w,gray,0,0,0,94)
        put(cap,m.edge,x,top+w*1.72,z+off,w*1.19,w*3.76,w,ebony,0,0,0,94)
        for(let k=0;k<5;k++){
          const a=k*PI/4
          put(plane,m.glow,x-w*side*cos(a),top-2.1,z+off+w*sin(a),.23,1.69,1,new T.Color(2.4,1.17,.53),-side*PI/2+a,0,0,91)
        }
      }
    }
  }
  // The two battle rooms share the gallery's stonework, reflection pass and draw batches.
  arena=true
  const stages=[172,268]
  for(const [lord,x] of stages.entries()){
    put(plane,m.floor,x,-.006,0,23,17,1,0x9894b0,0,-PI/2)
    put(new T.CircleGeometry(1,128),m.seal,x,0,0,3.39,3.39,1,0xffffff,0,-PI/2)
    for(const r of [3.43,3.54,3.84])put(ring,m.bronze,x,-.052,0,r,r,.9,brass,0,-PI/2)
    for(let i=0;i<48;i++){
      const t=i*tau/48
      gold(kit.star,x+3.681*sin(t),.012,3.681*cos(t),.059,.039,.074,t)
    }
    const depth=lord?-7.1:-5.68
    for(let j=-2;j<=2;j++){
      const px=x+j*4.55
      opening(px,0,depth,0,.6,.46)
      if(art&&abs(j)===1){
        art.mural(px,.01,depth-.38,0,.61,j)
      }else if(j!==0){
        put(glass,lord?m.ruby:m.glass,px,.51,depth-.16,3.93,3.85,1,0xa4c1d5)
        for(const a of [-1,0,1])gold(cube,px+a*.89,2.01,depth,.061,3.31,.07)
        box(px,.24,depth,4.5,.52,.48)
        beamSites.push([px,-1,depth,0,-1])
      }
      for(const side of [-1,1]){
        const u=px+side*2.275
        if(side===1||j===-2){
          pillar(u,0,depth,.46,.62)
          standard(u,2.64,depth+.53,0,.925,2.98)
          shrine(u,0,depth+1,.71)
          if(j!==-1&&j!==0)vine(u,4,depth+.63,0,2.61)
        }
      }
    }
    if(lord){
      for(let i=0;i<4;i++)stone(x,.06+i*.122,depth+2-i*.48,7.1-i*.62,.152,2.88)
      // Keep the full blood moon in the arch. The raised reliquary sits below its horizon.
      shrine(x,.49,depth+.48,0,.574)
      for(const side of [-1,1]){
        const px=x+side*1.69
        put(kit.reredos,m.bronze,px,.49,depth+.32,.34,.48,.48,brass)
        standard(px,3.49,depth+.76,0,.55,3.87)
        for(let j=0;j<4;j++){
          const z=depth-.2-.98*j
          put(kit.spire,m.stone,px+side*.27*j,.57,z,.26+rand()*.24,.47+.16*j,.46,pale)
        }
      }
      for(const side of [-1,1])for(let i=0;i<4;i++)candles(x+side*(2.96-.3*i),.14+i*.12,depth+3.15-.48*i,6,.21)
    }else{
      stone(x,.052,depth,4.66,.108,.52)
      for(let j=-8;j<=8;j++)gold(kit.rail,x+j*.247,.11,depth,.53,.58,.53)
      stone(x,.711,depth,4.5,.087,.38)
    }
    for(const s of [-1,1]){
      for(let k=-1;k<2;k++){
        const px=x+s*4.55,z=k*3.86
        pillar(px,0,z,.8,.81)
        opening(px,0,z-1.93,PI/2,.51,.8)
        standard(px-s*.52,3.18,z,-s*PI/2,1.42,3.3)
        candles(px-s*.84,.008,z,12,.52,true)
        roses(px-s*1.22,.01,z,1.48,36)
      }
      for(let j=0;j<4;j++){
        const a=.36+.316*j,px=x+s*3.93*sin(a),z=-3.94*cos(a)
        const h=j===0?.11:j===2?.37:.206
        put(drum,m.edge,px,h/2,z,.381,h,.381)
        gold(drum,px,h,z,.388,.027,.388)
        candles(px,h+.013,z,7,.291,true)
        roses(px,.008,z,.71,13)
      }
      roses(x+2.18*s,.004,1.23,1.32,23)
      candles(x+3.44*s,0,1.66,8,.24)
    }
    roses(x,.005,-1.23,3.46,110)
  }
  if(layout.curtain){buildCourtStage(parts);stages.push(courtX)}
  arena=false
  recentBasis.length=0
  layout.index()
  // Reject whole bays first. Fill only the visible prefix of each shared instance buffer.
  const sectors=Array.from(cells.values())
  rows.finish(sectors)
  const stablePrefix=region===1||region===10||region===11
  // A finished row has one immutable matrix/tint for this castle's lifetime.
  // IDs are local to this build; 0 means the slot has never been filled.
  if(stablePrefix){
    let offset=1
    for(const cell of sectors){cell.instanceBase=offset;offset+=cell.count}
  }
  tintIds.clear();cells.clear()
  for(const group of batches){
    const {g,mat}=group
    const obj=group.obj=new T.InstancedMesh(g,mat,0)
    obj.name='Castle masonry'
    // All masonry uses world-space instance matrices. The batch transform
    // stays at identity across the depth, reflection and colour passes.
    obj.matrixAutoUpdate=obj.matrixWorldAutoUpdate=false
    obj.frustumCulled=false
    if([m.stone,m.edge,m.trim,m.plain,m.cloth,m.fracture].includes(mat)||g===screeBed)obj.layers.enable(1)
    if(mat!==m.floor&&mat!==m.seal)obj.layers.enable(2)
    else if(!region)registerGroundBatch(obj)
    group.layers=obj.layers.mask
    scene.add(obj)
    if(group.side>9){
      const {depth,colour}=lights.early.get(mat),under=new T.InstancedMesh(g,depth,0)
      obj.material=colour
      under.name='Castle depth'
      under.matrixAutoUpdate=under.matrixWorldAutoUpdate=under.frustumCulled=false
      under.renderOrder=-20 // before the sky
      scene.add(under);unders.push({under,obj})
    }
  }
  // Only the visible prefix is submitted. Keep all authoritative placements and
  // their original order, but don't allocate a GPU slot for every distant LOD.
  function grow(group){
    const {obj,total}=group,n=Math.min(total,Math.max(32,obj.count*2))
    // Three removes the old instance attributes, not the shared geometry/material.
    obj.dispose()
    if(stablePrefix){
      const previous=group.instanceIds
      group.instanceIds=new Uint32Array(n)
      if(previous)group.instanceIds.set(previous)
    }
    for(const [key,width] of [['instanceMatrix',16],['instanceColor',3]]){
      const attr=new T.InstancedBufferAttribute(new Float32Array(n*width),width)
      if(obj.count)attr.array.set(obj[key].array)
      obj[key]=attr.setUsage(T.DynamicDrawUsage)
    }
  }
  const last=V(999,999,999),lastDirection=V(),direction=V()
  // Turning never changes a distance. Until the eye is `reach` metres from
  // the anchor, only these sectors and placements can come within range.
  const reach=8,anchor=V(Infinity),near=[]
  // These four Chapter II districts finish placing their fixed lamps at build time.
  // Keep their painter order (stable distance ties), not the previous frame's top ten.
  const lampRange=31,lampSurveyRadius2=(lampRange+reach+.000001)**2
  const nearLamps=region===1||region===2||region===10||region===11?[]:null
  let survey=0
  function gather(pos){
    anchor.copy(pos);survey++;near.length=0
    if(nearLamps){
      nearLamps.length=0
      // A lamp closer than 31 m before the next 8 m anchor move was within 39 m
      // here. Use full XYZ: vertically stacked floors have independent lights.
      for(const p of lanterns)if(p.distanceToSquared(pos)<=lampSurveyRadius2)nearLamps.push(p)
    }
    for(const cell of sectors)
      if((cell.x-pos.x)**2+(cell.z-pos.z)**2<=(sqrt(cell.r2)+reach+.1)**2)near.push(cell)
  }
  // A sector's own list waits until the sector is first needed.
  function within(cell){
    if(cell.survey===survey)return cell.near
    const list=cell.near??=[]
    cell.survey=survey;list.length=0
    const {data}=cell
    for(let n=0,j=0;n<cell.count;n++,j+=6){
      const d2=(data[j]-anchor.x)**2+(data[j+2]-anchor.z)**2+.82*(data[j+1]-anchor.y)**2
      if(d2<=(sqrt(data[j+4])+reach+.1)**2)list.push(n)
    }
    return list
  }
  let lens=0,lastPlane=0,lastWet
  if(avenue){
    // Only the outer wall, avenue and chapel cutaways below read sector boxes
    // after construction. Other surveyed layouts cull by the derived sphere.
    const keepCutawayBounds=region<=1||!!layout.chapel
    for(const cell of sectors){
      cell.ball=cell.bounds.getBoundingSphere(new T.Sphere())
      if(!keepCutawayBounds)cell.bounds=null
    }
  }
  // A section fully inside the chapel masonry, including its underground
  // footing. Only drop a batch if both projections fit behind that section.
  function behindChapel({min:lo,max:hi},eye,plane){
    const depth=352
    if(hi.z>=-depth||eye.z<=2-depth)return false
    const near=(eye.z+depth)/(eye.z-hi.z),far=(eye.z+depth)/(eye.z-lo.z)
    const bottom=U.wet.value?min(eye.y,2*plane-eye.y):eye.y
    const top=U.wet.value?max(eye.y,2*plane-eye.y):eye.y
    return Math.abs(eye.x)*(1-far)+max(abs(lo.x),abs(hi.x))*near<47&&
      bottom+(lo.y-bottom)*(lo.y<bottom?near:far)>-19&&
      top+(hi.y-top)*(hi.y>top?near:far)<94
  }
  function visible(plane){
    if(frustum.intersectsSphere(sphere))return true
    if(layout.chapel&&sphere.center.y+sphere.radius<plane)return false
    sphere.center.y=2*plane-sphere.center.y
    return U.wet.value&&frustum.intersectsSphere(sphere)
  }
  // The prefix keeps a margin for small moves, and one far instance keeps its
  // batch alive for every pass. In the first district, submit a batch to the
  // colour pass or the floor mirror only when this very frame can show it.
  // The Avenue and both Clock Tower levels share the exact colour test only;
  // their shadow and reflected prefixes retain every original submission.
  const chapterTwo=region===1||region===7||region===11
  const eyes=(region===0?[1,4]:chapterTwo?[1]:[]).map(bit=>({bit,frustum:new T.Frustum(),matrix:new T.Matrix4()}))
  // Opt in only the original castle surfaces with rigid vertex positions.
  // A painter may make its own material (e.g. swaying wine jets or packed
  // furniture flames) without the common animation defines; even a clone
  // of an approved surface is not eligible. Unknown materials stay visible.
  const rigidSurfaces=chapterTwo?new Set([m.enamel,m.fracture,m.stone,m.edge,m.trim,
    m.floor,m.seal,m.bronze,m.plain,m.glow,m.glass,m.ruby,m.carpet,
    m.triumph,m.westview,m.eastview,...m.artworks]):null
  const trimmedBatches=chapterTwo?batches.filter(({mat})=>rigidSurfaces.has(mat)):batches
  const twin=new T.PerspectiveCamera(),item=new T.Matrix4()
  let trimmed=false,twinPlane
  function trim(camera,plane,refilled){
    const [colour,mirror]=eyes
    camera.updateMatrixWorld()
    item.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    if(trimmed&&!refilled&&twinPlane===plane&&colour.matrix.equals(item))return
    colour.matrix.copy(item)
    if(mirror){
      // The same reflected pose as the pipeline.
      twin.position.copy(camera.position);twin.position.y=2*plane-camera.position.y
      twin.up.set(0,-1,0)
      camera.getWorldDirection(direction);direction.y*=-1
      twin.lookAt(direction.add(twin.position));twin.updateMatrixWorld()
      mirror.matrix.multiplyMatrices(camera.projectionMatrix,twin.matrixWorldInverse)
    }
    trimmed=true;twinPlane=plane
    for(const {frustum,matrix} of eyes)frustum.setFromProjectionMatrix(matrix)
    for(const group of trimmedBatches){
      const {obj,g,mat,layers}=group,n=obj.count
      // The shader spins these wheels, so their resting box says little.
      if(!n||mat===m.turn)continue
      // Dense prefixes already amortize one draw over many placements; do
      // not spend an unbounded per-frame scan trying to reject them.
      if(chapterTwo&&n>16){obj.layers.mask=layers;continue}
      if(!g.boundingBox)g.computeBoundingBox()
      const seen=group.seen??=[0,0]
      let mask=layers
      for(let e=0;e<eyes.length;e++){
        const {bit,frustum}=eyes[e]
        if(!(layers&bit))continue
        // Start with the instance that was in view last time. The padding holds
        // the sway of cloth and flames.
        let k=0,i=seen[e]
        for(;k<n;k++,i++){
          if(i>=n)i=0
          item.fromArray(obj.instanceMatrix.array,i*16)
          placementBounds(bounds,g.boundingBox,item).expandByScalar(.2)
          // Below the floor the mirror discards everything.
          if((!e||bounds.max.y>plane)&&frustum.intersectsBox(bounds))break
        }
        if(k===n)mask&=~bit;else seen[e]=i
      }
      obj.layers.mask=mask
    }
  }
  function update(pos,dt=0,camera,plane=0){
    prefixes(pos,dt,camera,plane)
    for(const {under,obj} of unders){
      under.visible=obj.visible;under.layers.mask=obj.layers.mask&~2
      under.count=obj.count;under.instanceMatrix=obj.instanceMatrix;under.instanceColor=obj.instanceColor
    }
  }
  function prefixes(pos,dt,camera,plane){
    const refilled=refill(pos,dt,camera,plane)
    if(!eyes.length)return
    if(camera)trim(camera,plane,refilled)
    else if(trimmed){
      trimmed=false
      for(const {obj,layers} of batches)obj.layers.mask=layers
    }
  }
  // Returns true when the instance prefixes were filled again.
  function refill(pos,dt,camera,plane){
    const belowFont=layout.chapel&&!stage.value&&pos.z> -800&&plane<31.36
    U.indoors.value=belowFont?min(.82,(31.36-plane)/27):
      (layout.curtain||layout.avenuePlan)&&!stage.value?min(1,max(0,-plane/8.96)):0
    if(animateGate)animateGate(dt,pos,camera)
    if(animateDistrict)animateDistrict(dt,pos)
    if(animateRuins)animateRuins(dt,pos)
    if(mirrors)mirrors(dt,pos)
    const view=avenue&&camera
    if(view){
      camera.getWorldDirection(direction)
      const field=camera.fov*camera.aspect
      if(last.distanceToSquared(pos)<.845&&lastDirection.distanceToSquared(direction)<.00081&&
        Math.abs(lens-field)<.44&&abs(lastPlane-plane)<.8&&lastWet===U.wet.value)return
      lastDirection.copy(direction);lens=field;lastPlane=plane;lastWet=U.wet.value
      frustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    }else{
      lens=0
      if(last.distanceToSquared(pos)<.845)return
    }
    last.copy(pos)
    if(!(anchor.distanceToSquared(pos)<reach*reach))gather(pos)
    const room=!region&&layout.at(pos.x,pos.z,plane)?.zone
    const cellar=plane< -8&&room?.grotto
    const hiddenSky=room&&(room.grotto||room.inside&&pos.y<plane+8&&!openViews.has(room))
    const underStreet=region===1&&!stage.value&&plane< -11
    const inStreet=region===1&&!stage.value&&plane>=0&&pos.z> -370
    // From below the font only the open shaft and its upper lip break
    // the vault. From inside the nave the floor hides the buried conduit.
    const cistern=belowFont&&plane<16&&pos.y<25
    const inNave=layout.chapel&&!stage.value&&abs(pos.x)<36&&pos.z< -312&&pos.z> -520&&pos.y>30&&plane>=30
    const inApse=layout.chapel&&!stage.value&&abs(pos.x)<40&&pos.z< -600&&pos.z> -752&&pos.y>57&&plane>=57
    // The uninterrupted three-tile strip includes both abutments, j=38..56.
    const onBridge=inApse&&plane>=85&&pos.y>=85.12&&abs(pos.x)<10&&abs(pos.z+684)<70
    const split=layout.vintage&&view
    const sight=split&&!stage.value&&throughDoor(pos,plane)
    for(const group of batches){
      const {obj,layers}=group
      obj.count=0
      if(stablePrefix){group.dirtyFirst=Infinity;group.dirtyLast=-1}
      if(layout.chapel||layout.vintage)obj.layers.mask=layout.chapel||split?0:layers
    }
    for(const cell of near){
      if(avenue&&cell.arena!==!!stage.value)continue
      if(cell.city&&(hiddenSky||layout.vintage&&plane< -28||cistern))continue
      if(cistern&&cell.bounds.min.y>33&&(cell.bounds.max.x<101||cell.bounds.min.x>240||cell.bounds.max.z< -556||cell.bounds.min.z> -380))continue
      if(inNave&&!cell.city&&cell.bounds.max.y<30||inApse&&cell.bounds.max.y<55)continue
      if(cellar&&cell.bounds.min.y>plane+24)continue
      // Solid stone separates the upper curtain from the buried vaults.
      if(!region&&plane>=8.96&&cell.bounds.max.y< -2)continue
      // The covered stair turns under a continuous ceiling at B3. Keep
      // its upper lip and the entire shaft, even in a reflected view.
      if(underStreet&&cell.bounds.min.y>3||inStreet&&cell.bounds.max.y< -12)continue
      if((cell.x-pos.x)**2+(cell.z-pos.z)**2>cell.r2)continue
      // Small movements reuse this prefix. Keep a padded frustum, nearby
      // shadow casters and the reflected view below the current floor.
      if(view){
        sphere.copy(cell.ball)
        const d=sphere.center.distanceTo(pos)
        if(d>sphere.radius+(interior?14:region?41:9)){
          if(region===1&&behindChapel(cell.bounds,pos,plane))continue
          sphere.radius+=3+d*.044
          if(!visible(plane))continue
        }
      }
      const {data,refs}=cell
      for(const n of within(cell)){
        const j=n*6,x=data[j],y=data[j+1],z=data[j+2]
        const d2=(x-pos.x)**2+(z-pos.z)**2+.82*(y-pos.y)**2
        if(d2>data[j+4])continue
        const ref=n*4,radius=data[j+3],clip=refs[ref+3]?clips[refs[ref+3]-1]:undefined
        const cy=clip?y+clip.dy:y,top=clip?y+clip.top:y
        if(inNave&&!cell.city&&top<30||inApse&&top<55)continue
        if(cistern&&2*cy-top>54)continue
        // Project the top of the batch onto the deck. Lower points project
        // closer to the eye. Reserve a metre for camera motion between tests.
        if(onBridge&&top<84.8){
          const t=(pos.y+1-85.12)/(pos.y+1-top)
          if(abs(pos.x+t*(x-pos.x))+t*clip.rx<10&&
            abs(pos.z+684+t*(z-pos.z))+t*clip.rz<70)continue
        }
        const full=batches[refs[ref]],group=full.far&&d2>data[j+5]?full.far:full
        const {obj}=group
        if(split){
          // Keep the main and reflected prefixes shared, but only submit a
          // batch to a pass that sees it. The mirror clips at the waterline.
          sphere.center.set(x,y,z)
          sphere.radius=radius+1.33+sqrt(d2)*.036
          const inRoom=!sight||sight(x,z,sphere.radius)
          let mask=inRoom&&frustum.intersectsSphere(sphere)?1:0
          if(inRoom&&U.wet.value&&top>plane+.001&&(group.layers&4)){
            sphere.center.y=2*plane-y
            if(frustum.intersectsSphere(sphere))mask|=4
          }
          if(group.layers&2&&d2<(radius+26)**2)mask|=2
          if(!mask)continue
          obj.layers.mask|=mask
        }else if(view&&d2>(radius+nearParts)**2){
          sphere.center.set(x,cy,z)
          sphere.radius=radius+(layout.chapel?1.25+sqrt(d2)*.043:3+sqrt(d2)*.05)
          if(layout.chapel){
            // Reflections discard everything below the floor. The shadow
            // camera only covers a small patch around the observer.
            const main=frustum.intersectsSphere(sphere)
            sphere.center.y=2*plane-cy
            const mirror=(top+1.2>=plane||group.mat===m.falling)&&frustum.intersectsSphere(sphere)
            if(!main&&(!mirror||!U.wet.value))continue
            const shade=d2<(radius+52+abs(clip.dy))**2
            obj.layers.mask|=group.layers&((main?1:0)|(shade?2:0)|(mirror?4:0))
          }else if(!visible(plane))continue
        }else if(layout.chapel)obj.layers.mask=group.layers
        if(obj.count===obj.instanceMatrix.count)grow(group)
        if(stablePrefix){
          const id=cell.instanceBase+n
          if(group.instanceIds[obj.count]===id){obj.count++;continue}
          group.instanceIds[obj.count]=id
          if(group.dirtyFirst===Infinity)group.dirtyFirst=obj.count
          group.dirtyLast=obj.count
        }
        const dst=obj.instanceMatrix.array,start=obj.count*16
        const row=refs[ref+1],src=matrixPages[row>>>10],i=(row&1023)*9
        dst[start]=src[i];dst[start+1]=src[i+1];dst[start+2]=src[i+2];dst[start+3]=0
        dst[start+4]=src[i+3];dst[start+5]=src[i+4];dst[start+6]=src[i+5];dst[start+7]=0
        dst[start+8]=src[i+6];dst[start+9]=src[i+7];dst[start+10]=src[i+8];dst[start+11]=0
        dst[start+12]=x;dst[start+13]=y;dst[start+14]=z;dst[start+15]=1
        obj.setColorAt(obj.count++,tints[refs[ref+2]])
      }
    }
    for(const group of batches){
      const {obj}=group
      obj.visible=obj.count>0
      if(!obj.visible||(stablePrefix&&group.dirtyFirst===Infinity))continue
      for(const a of [obj.instanceMatrix,obj.instanceColor]){
        let start=0,end=obj.count*a.itemSize
        if(stablePrefix){
          start=group.dirtyFirst*a.itemSize;end=(group.dirtyLast+1)*a.itemSize
          // Undrawn batches can retain writes from earlier frames. Never discard
          // that pending range, even when the visible prefix has since shrunk.
          for(const range of a.updateRanges){start=min(start,range.start);end=max(end,range.start+range.count)}
        }
        a.clearUpdateRanges()
        a.addUpdateRange(start,end-start)
        a.needsUpdate=true
      }
    }
    const nearest=(nearLamps??lanterns).filter(p=>p.distanceToSquared(pos)<lampRange**2).sort((a,b)=>a.distanceToSquared(pos)-b.distanceToSquared(pos))
    U.lamps.value.forEach((v,i)=>{
      if(nearest[i])v.copy(nearest[i]);else v.set(0,-80,0)
      if(layout.keep)U.tapers.value[i]=nearest[i]?.taper?1:0
    })
    return true
  }
  // Colour and reflection retain their complete shared instance prefixes.
  // Against the terrain sun, omit only the suffix of fragments outside the sun's bounds.
  if(region!==0)return {update,flames,beamSites,stages,renderMasonrySun:null}
  const sunFrustum=new T.Frustum(),sunMatrix=new T.Matrix4(),hidden=[],changed=[]
  const identity=new T.Matrix4(),depthBounds=new WeakMap()
  function depthBox(g){
    let b=depthBounds.get(g)
    if(!b){
      const {min:a,max:h}=g.boundingBox
      b=[(a.x+h.x)*.5,(a.y+h.y)*.5,(a.z+h.z)*.5,(h.x-a.x)*.5,(h.y-a.y)*.5,(h.z-a.z)*.5]
      depthBounds.set(g,b)
    }
    return b
  }
  // A world-space affine AABB in center/extent form. This tests the exact
  // same padded bounds as placementBounds, without copying a matrix per tail.
  function sunTouches(a,i,b){
    const k=i*16,cx=b[0],cy=b[1],cz=b[2],sx=b[3],sy=b[4],sz=b[5]
    const x=a[k]*cx+a[k+4]*cy+a[k+8]*cz+a[k+12],
      y=a[k+1]*cx+a[k+5]*cy+a[k+9]*cz+a[k+13],
      z=a[k+2]*cx+a[k+6]*cy+a[k+10]*cz+a[k+14]
    const X=abs(a[k])*sx+abs(a[k+4])*sy+abs(a[k+8])*sz+.025001,
      Y=abs(a[k+1])*sx+abs(a[k+5])*sy+abs(a[k+9])*sz+.025001,
      Z=abs(a[k+2])*sx+abs(a[k+6])*sy+abs(a[k+10])*sz+.025001
    for(const p of sunFrustum.planes){
      const n=p.normal
      if(n.x*x+n.y*y+n.z*z+p.constant+abs(n.x)*X+abs(n.y)*Y+abs(n.z)*Z<0)return false
    }
    return true
  }
  function renderMasonrySun(camera,draw){
    sunFrustum.setFromProjectionMatrix(viewMatrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let root=scene
    while(root.parent)root=root.parent
    const mat=root.overrideMaterial
    const solidDepth=mat?.isMeshDepthMaterial&&!mat.map&&!mat.alphaMap&&!mat.displacementMap&&
      !mat.wireframe&&mat.onBeforeCompile===T.Material.prototype.onBeforeCompile
    try{
      for(const {g,obj} of batches){
        if(!obj.visible||!obj.layers.test(camera.layers))continue
        if(!g.boundingBox)g.computeBoundingBox()
        const depth=solidDepth&&g.indexedDepth,count=obj.count
        // Visit fracture tails first: the last possible caster is the end of
        // the original prefix. No sorting, copies or instance-buffer uploads.
        let i=depth?count-1:0,step=depth?-1:1
        if(depth&&obj.matrixWorld.equals(identity)){
          const a=obj.instanceMatrix.array,b=depthBox(g)
          while(i>=0&&!sunTouches(a,i,b))i--
        }else for(;i>=0&&i<count;i+=step){
          obj.getMatrixAt(i,sunMatrix)
          sunMatrix.premultiply(obj.matrixWorld)
          if(sunFrustum.intersectsBox(placementBounds(bounds,g.boundingBox,sunMatrix).expandByScalar(.025)))break
        }
        if(i<0||i===count){hidden.push(obj);obj.visible=false}
        else if(depth){
          // Three can initialise this sort key inside the first draw. Preserve
          // the full-colour sphere rather than caching one for the shadow tail.
          if(obj.boundingSphere===null)obj.computeBoundingSphere()
          changed.push(obj,g,count)
          obj.geometry=depth
          obj.count=i+1
        }
      }
      return draw()
    }finally{
      for(const obj of hidden)obj.visible=true
      hidden.length=0
      for(let i=0;i<changed.length;i+=3){
        changed[i].geometry=changed[i+1]
        changed[i].count=changed[i+2]
      }
      changed.length=0
    }
  }
  return {update,flames,beamSites,stages,renderMasonrySun}
}
