import {region,reopen,sealedBays} from './workshop-ruins-plan.js'
const split=(a,b)=>region.has(a)&&region.has(b)&&region.get(a)!==region.get(b)
const pair=(a,b)=>Math.min(a,b)+'/'+Math.max(a,b)
// The eastern hearth is reached from the landing. Keep the fallen arch
// below 987 and the laurel bolt blocked.
const blocks=(a,b,old)=>!old&&region.get(a)?.startsWith('w')?pair(a,b)==='840/843':
 pair(a,b)==='855/859'||split(a,b)&&pair(a,b)!=='955/956'
const range=(a,b,t)=>Math.max(a,Math.min(b,t)),snap=Math.abs
// All flight endpoints are real coincident floor tiles. Centres stay legal at both levels.
// U-shaped stairs/gantries are traversed with the player's movement resolver, never by teleport.
const previous=[
 [54,39,751,792,0,'stair'],[54,40,791,819,1,'stair'],[54,41,819,850,3,'stair'],
 [56,39,823,859,3,'drop'],[55,39,795,823,1,'drop'],[56,37,796,820,2,'beam'],
 [57,33,805,830,0,'drop'],[58,37,778,807,2,'drop'],[53,35,760,789,1,'slope'],
 [52,36,786,814,3,'beam'],[56,31,827,858,1,'stair']]
const east=[
 [58,57,956,987,1,'drop'],[56,53,915,944,0,'drop'],[53,59,906,936,3,'beam'],
 [54,55,910,940,2,'drop'],[54,54,881,910,0,'drop'],[58,57,899,922,1,'stair'],
 [59,53,892,924,3,'drop']]
// Optional branches drop back to floors already reached on the way in. The original
// lower routes and chambers stay intact. There is no reverse climb or new lock.
const cacheReturns=[
 [58,32,830,865,1,'drop','沿残花架落回夜祷回廊'],
 [59,58,898,927,2,'drop','沿断秤架落回浮箭阶']]
export const noReveal=new Set([758,779,784,794,835,836,838,839,864,865,868,869,
 873,896,897,903,904,958,959,988])
// The impact entered above the west gate. Its cone widens towards the roof.
const distance=(x,y,z)=>Math.hypot(x-39,(y-22)*.67,z+413)

// Depth of the torn slab measured from its exposed edge in metres.
// Read north/south edges west to east, east/west edges north to south.
// At the heart of the breach only the stone above the spine beam remains.
// The shaft, stair heads, and the landings of the one-way drops stay intact.
const tornSlabs=[
 [881,1,{W:[1.6,2.16,2.55,3.4],S:[2.67,2.21,1.75,.64]}],
 [881,3,{W:[2.42,1.83,1.54,1.6]}],[881,5,{W:[2.13,2.58,2.91,2.42]}],
 [881,7,{W:[.86,1.23,1.86,2.13]}],
 [905,1,{W:[3.88,3.14,2.85,4.47],S:[4.11,3.2,2.86,2.2]}],
 [905,2,{S:[2.2,2.68,2.43,1.07]}],
 [910,1,{S:[2.93,2.52,2.22,1.42]}],
 [910,4,{W:[2.36,2.95,2.24,.45]}],
 [915,2,{N:[2.13,2.86,2.54,3.07]}],[915,3,{N:[3.07,2.69,2.13,1.25]}],
 [915,4,{N:[4.31,3.07,2.78,5.62],E:[3.72,3.12,2.49,1.17],W:[3.9,2.46,2.91,1.26]}],
 [944,1,{W:[2.89,3.04,2.48,2.93],E:[2.36,2.89,3.11,2.73]}],
 [944,2,{W:[2.14,2.76,3.09,2.89]}],
 [948,1,{W:[2.54,2.99,2.67,2.14],E:[2.65,2.28,2.9,2.36]}],
 [948,2,{N:[2.5,2.99,2.48,2.21]}],[948,3,{N:[2.21,2.69,2.19,1.22],S:[2.65,3.03,2.77,2.26]}],
 [953,1,{N:[3.12,2.54,2.87,2.45],S:[2.36,2.93,2.52,2.89],W:[4.42,3.09,2.79,4.64]}],
 [953,2,{S:[2.89,3.03,2.68,2.07]}],[953,3,{W:[2.08,2.66,3.03,2.43],E:[2.34,3.04,2.61,1.92]}],
 [965,1,{W:[3.11,2.79,3.02,2.36],E:[2.51,3.05,2.66,2.27]}],
 [965,2,{N:[3.14,2.73,3.01,2.57]}],
 [968,2,{N:[2.79,3.16,2.92,3.07],S:[2.96,2.69,3.15,2.77]}],
 [968,3,{N:[3.07,2.72,2.97,3.14],S:[2.77,3.05,2.81,3.11]}],
 [977,1,{W:[2.63,3.07,2.53,3.12],E:[2.47,2.88,3.08,2.58]}],
 [977,2,{N:[2.85,3.06,2.67,2.98],S:[3.08,2.53,2.92,2.58],W:[4.14,2.7,3.05,4.25]}],
 [977,3,{N:[2.98,2.59,3.12,2.41],S:[2.58,3.03,2.83,2.05]}],
 [977,4,{N:[3.08,2.36],S:[2.87,2.14]}]
]
export function ruinLinks(set,key,old){
 for(const [a,b]of sealedBays)set.delete(key(a,b))
 for(const [a,b]of reopen)if(old||b>=870)set.add(key(a,b))
}
export function axis(p,x,z){switch(p.rot){case 0:return [x,z];case 1:return [-z,x];case 2:return [-x,-z];default:return [z,-x]}}
export function worldPoint(p,x,z,y){const [a,b]=axis(p,x,z);return {x:p.low.x+a,z:p.low.z+b,y}}
function local(p,x,z){const a=x-p.low.x,b=z-p.low.z;switch(p.rot){case 0:return [a,b];case 1:return [b,-a];case 2:return [-a,-b];default:return [-b,a]}}
export function installPassages(zones,w,arches,walls,block,old,withCacheReturns=true){
 const survey=(old?previous:[[53,34,786,815,3,'beam']]).concat(east,old||!withCacheReturns?[]:cacheReturns)
 const locate=(id,u,v)=>zones.get(id)?.cells.find(t=>t.u===u&&t.v===v),flights=[],drops=[],broken=[]
 for(const [u,v,lo,hi,rot,kind,cacheReturn]of survey){
  const low=locate(lo,u,v),high=locate(hi,u,v);if(!low||!high||high.h-low.h<8)throw Error('Unaligned historic floors '+lo+':'+hi)
  const p={low,high,rot,kind,w:lo<870?'w':'e'};p.path=[];p.holes=[];p.rect=(x1,z1,x2,z2)=>{const[a,b]=axis(p,x1,z1),[c,d]=axis(p,x2,z2);p.holes.push([Math.min(a,c),Math.min(b,d),Math.max(a,c),Math.max(b,d)])}
  if(kind==='drop'){
   p.from=high;p.to=low;p.name=cacheReturn||(lo<870?'沿破棚落至下层':'沿折板落至下层');p.cacheReturn=!!cacheReturn;p.delta=high.h-low.h
   p.rect(.63,-2.55,3.2,2.87)
   p.path=[[.12,-1.55,high.h],[1.82,-1.1,low.h+p.delta*.5],[2.02,.02,low.h+p.delta*.5],[2.05,1.86,low.h]]
   high.ruinDrop=p;high.drop=low;drops.push(p)
  }else{
   // The Hall's last flight passes immediately under a surviving strip of the
   // upper deck. Keep its full 1.30m walking width, but cross 26cm nearer
   // the lower end of the run and use the shallow remaining stone course.
   if(lo===899&&hi===922&&u===58&&v===57)
     p.upperBridge={start:-.39,end:.91,near:.45,far:3.38,depth:.12,lipInset:.18}
   p.rect(-2.72,-2.82,3.32,-.99);p.rect(1.63,-1.02,3.32,2.86)
   p.rect(-2.34,p.upperBridge?.near??.97,1.66,p.upperBridge?.far??2.86)
   const mid=(low.h+high.h)*.5;p.path=[[-2.73,-1.90,low.h],[2.47,-1.90,mid],[2.47,1.90,mid],[-2.73,1.90,high.h]]
   ;(low.ruinFlights??=[]).push(p);(high.ruinFlights??=[]).push(p);flights.push(p)
  }
  // A visible 1.30 m stone/iron footbridge crosses the void at the original
  // central axes; the traversable elbow goes underneath it, with 2.35 m+
  // headroom. Normal legacy rooms and adjacent door approaches stay walkable.
  p.holes=p.holes.flatMap(([a,b,c,d],i)=>{
   // Only the upper run (third opening) of this rotated flight is offset;
   // its longitudinal coordinate is the tile's Z axis.
   const bridge=i===2?p.upperBridge:null,z0=bridge?.start??-.65,z1=bridge?.end??.65
   // Preserve the 1.30m transverse strip in Z. Only the old west
   // aperture expands to the inner edge actually swept on a turn. Its
   // neighbouring central spine still ends at +.99, so >=1.44m remains.
   return [[a,Math.min(c,bridge?-bridge.near:-.65)],[Math.max(a,.65),c]].flatMap(([left,right])=>
     [[b,Math.min(d,z0)],[Math.max(b,z1),d]].filter(([near,far])=>far>near&&right>left)
       .map(([near,far])=>[left,near,right,far]))
  })
  ;(high.ruinCuts??=[]).push(...p.holes);low.ruinRoom=high.ruinRoom=true
 }
 const rebar=(e,closedGate=false)=>{
  if(!e.other)return
  if(!blocks(e.cell.id,e.other.id,old))return
  // The bottom of 89 fell away. Its upper end now hangs from 915.
  if(e.stair&&[e.cell,e.other].some(t=>t.id===90&&t.h===e.h))return
  const wall=e.ruinBarrier={kind:e.stair?'stair fall':'arch fall',edge:e};broken.push(wall)
  const s=e.stair,offset=s?1.35:0,at=s?s.h-offset*(s.h-s.base)/s.length:e.base
  // Stand the rubble just inside the upper flight, rather than on the central
  // transverse aisle of the upper room. The old stairs stop before the landing.
  const cx=s?s.x-offset*s.dx:e.x,cz=s?s.z-offset*s.dz:e.z
  wall.x=cx;wall.z=cz;wall.h=at
  Object.assign(block(cx,cz,e.nx?.38:2.36,e.nx?2.36:.38,2.26),{layer:at,late:true})
 }
 const shutter=arches.find(e=>pair(e.cell.id,e.other.id)==='973/977').gate
 shutter.ruinSheared=shutter.open=true // permanently collapsed to one side
 for(const e of arches)rebar(e)
 // Some automatic gallery shutters sit behind a real collapsed arch.
 // They are no longer return passages, even after the old floor receipt.
 for(const {shutters} of w.observatory)for(const g of shutters)if(g.edge.ruinBarrier)g.ruinBlocked=true
 for(const g of w.seals){rebar(g.edge,true);if(g.edge.ruinBarrier)g.ruinBlocked=true}
 // Both workshops retain opaque party walls.
 for(const e of walls){
  const a=e.cell,b=e.other
  if(a.id>=870&&a.id<990&&b?.id>=870&&b.id<990&&a.h===b.h&&!a.steps&&!b.steps&&distance(e.x,e.h+4,e.z)<16)e.starScar=true
 }
 // Outer curtain faces are damaged selectively, rather than making every wall glass.
 // Roofs and outer deck corners progressively fail on higher storeys. Keep all central
 // aisles, authored event/shrine/cache cells and navigation edges. The retained stone
 // perimeter and short guards are collidable with the same dimensions as the render.
 const exterior=[],fractures=[]
 // The same rift takes the west edge of the hanging stair and the east
 // edge of the court. The floor mesh and collision use the same cuts.
 for(const [id,v,first,rows] of [
   [85,48,53,[[.15,.61,1.13],[1.13,1.76,2.48],[2.48,3.09,2.76],[2.76,1.85,1.19],[1.19,.84,.21]]],
   [89,50,54,[[.42,.83,1.73],[2.48,3.1,2.82],[2.7,1.44,.68]]]
 ])for(const t of zones.get(id).cells)if(t.v===v&&rows[t.u-first]){
   const [a,b,c]=rows[t.u-first],west=id===89
   t.ruinCuts=[[3.8-a,1.3,3.8,3.8],[3.8-b,-1.3,3.8,1.3],[3.8-c,-3.8,3.8,-1.3]]
   if(west)t.ruinCuts=t.ruinCuts.map(([x,z,X,Z])=>[-X,z,-x,Z])
   for(const [x,z,endX,endZ] of t.ruinCuts){
     // Include the entire lost paving in the late obstacle. A pre-collapse
     // save inside it can then retreat across the lip without getting stuck.
     const half=(endX-x+.16)/2
     Object.assign(block(t.x+(west?x+half:endX-half),t.z+(z+endZ)/2,half,(endZ-z)/2,.61),{layer:t.h,late:true})
   }
 }
 // Keep the run-up (x + 3.1) and the full landing. The cracked coping
 // ends over the existing one-way jump edge.
 w.jump.from.ruinCuts=[[3.24,-1.51,3.8,1.36],[3.52,-2.38,3.8,-1.51],[3.57,1.36,3.8,2.24]]
 for(const [id,n,edges] of tornSlabs){
   const t=zones.get(id).cells[n-1],band=[-3.8,-1.83,-.62,1.61,3.8]
   t.starCuts=[]
   t.ruinBrokenDeck=true
   if(!t.above)t.ruinRoof=true
   for(const [face,depth] of Object.entries(edges))for(const [i,d] of depth.entries()){
     const a=band[i],b=band[i+1],rect=face==='N'?[a,-3.8,b,d-3.8]:face==='S'?[a,3.8-d,b,3.8]:
       face==='W'?[-3.8,a,d-3.8,b]:[3.8-d,a,3.8,b]
     const [x,z,X,Z]=rect
     t.starCuts.push(rect)
     Object.assign(block(t.x+(x+X)/2,t.z+(z+Z)/2,(X-x)/2,(Z-z)/2,.8),{layer:t.h,late:true})
   }
   ;(t.ruinCuts??=[]).push(...t.starCuts)
 }
 for(const [id,zone] of zones)if(id>=870&&id<990&&!noReveal.has(id)){
   for(const t of zone.cells)if(!t.above&&distance(t.x,t.h+8,t.z)<13+t.h*.68)t.ruinRoof=true
 }
 for(const e of walls){
   const t=e.cell,level=1+Math.round(t.h/8.96)
   if(!e.other&&(e.nx===1&&t.id===85&&t.ruinCuts||t===w.jump.from&&e.nz===-1))e.starArcade=true
   // Half-storey landings over the crater have lost their west side only.
   if(!e.other&&!e.seal&&e.block&&(t.id===89||(t.id===90||t.id===91)&&t.u===54)&&e.nx===-1){
     e.starArcade=true;e.block.top=1.18;exterior.push(e)
     if(!t.above)t.ruinRoof=true
     continue
   }
   if(e.other||e.seal||!e.block||t.id<(old?750:870)||t.id>=990||noReveal.has(t.id))continue
   if(t.starCuts){
     e.starArcade=true;e.block.top=.8;exterior.push(e)
     continue
   }
   const hard=t.zone.type==='通道'||t.zone.type==='楼梯'
   const sight=t.id===967&&t.u===52&&t.v===51&&e.nx===-1
   const gable=t.id===987&&t.u===59&&t.v===56&&e.nz===1
   const oldVista=t.ruinBalcony||t.id===855
   if(t.id>=870){
     const r=distance(e.x,t.h+4,e.z),breach=9+level*5
     if(!sight&&!gable&&r>breach){
       if(r<breach+6&&!t.steps)e.starScar=true
       continue
     }
   }else{
     if(level<2||!hard&&!oldVista)continue
     if(!oldVista&&((t.u*7+t.v*11+Math.round(e.angle*2))%7+7)%7>level)continue
   }
   e.ruinWindow=true;e.ruinExterior=true;e.block.top=1.18
   if(!t.above&&!gable&&(level>=3||sight||oldVista))t.ruinRoof=true
   exterior.push(e)
   if(level<3||!hard||t.cut||t.ruinCuts||t.ruinShaft||t.ruinFlights||t.ruinDrop||sight||
      fractures.some(f=>f.t===t))continue
   // One outward corner per damaged slab. Axes are preserved, as are all four door centres.
   // The lower surviving deck and the exterior wall socket give this break real depth.
   const sign=(t.u+t.v)%2?1:-1,depth=level===4?1.65:1.12,wide=level===4?2.45:1.72
   const tangentA=sign>0?3.8-wide:-3.8,tangentB=sign>0?3.8:-3.8+wide,
     inwardA=e.nx>0||e.nz>0?3.8-depth:-3.8,inwardB=e.nx>0||e.nz>0?3.8:-3.8+depth
   const rect=e.nx?[inwardA,tangentA,inwardB,tangentB]:[tangentA,inwardA,tangentB,inwardB]
   t.ruinCuts=[rect]; t.ruinBrokenDeck=true
   const [a,b,c,d]=rect, rails=[]
   const add=(x,z,w,h)=>{const r={x:t.x+x,z:t.z+z,rx:w/2,rz:h/2};rails.push(r);Object.assign(block(r.x,r.z,r.rx,r.rz,1.13),{layer:t.h,late:false})}
   if(e.nx){add(e.nx>0?a:c,(b+d)/2,.10,d-b);add((a+c)/2,sign>0?b:d,c-a,.10)}
   else {add((a+c)/2,e.nz>0?b:d,c-a,.10);add(sign>0?a:c,(b+d)/2,.10,d-b)}
   fractures.push({t,rect,rails})
 }
 return {flights,drops,broken,region,locate,exterior,fractures}
}
// The shoe is offset from the actor. Follow the *same* wooden wearing surface
// for its support, rather than asking surfaceY to select a floor from ankle height.
// Only the lower inclined timber connects the lower floor and the flat elbow;
// the upper incline meets a different, projecting stone threshold.
const lowerPlanks=new WeakMap()
export function beamFooting(tile,pos,yaw){
 if(!tile?.ruinFlights)return
 for(const p of tile.ruinFlights){
  if(p.kind!=='beam')continue
  let plank=lowerPlanks.get(p)
  if(!plank){
   const a=worldPoint(p,...p.path[0]),b=worldPoint(p,...p.path[1]),dx=b.x-a.x,dz=b.z-a.z,
    len=Math.hypot(dx,dz),grade=(b.y-a.y)/len
   if(!len||!grade)continue
   plank={a,len,s:dx/len,c:dz/len,grade}
   lowerPlanks.set(p,plank)
  }
  const {a,len,s,c,grade}=plank,dx=pos.x-a.x,dz=pos.z-a.z,u=dx*s+dz*c,h=a.y+u*grade
  if(u<=0||u>=len||Math.abs(dx*c-dz*s)>.88||Math.abs(h-pos.y)>.006)continue
  const sn=Math.sin(yaw),cs=Math.cos(yaw)
  // workshop-ruins-view: the .09 m wearing plank is centred .012 m below
  // its inclined axis. Its vertical face offset is half-thickness / cos(slope).
  return {tag:plank,x:grade*(s*cs-c*sn),z:grade*(s*sn+c*cs),grade,cs,sn,
   h:h-pos.y-.012+.045*Math.hypot(1,grade),weight:range(0,1,Math.min(u,len-u)/.35)}
 }
}
export function surfaceY(t,x,z,y){
 const c=t?.ruinCrest
 if(c&&snap(x-c.x)<=c.half&&snap(z-c.z)<=c.run)return c.h+c.rise*(1-snap(z-c.z)/c.run)
 for(const p of t?.ruinFlights||[]){const [lx,lz]=local(p,x,z),paths=p.path,vals=[]
  for(let i=1;i<paths.length;i++){
   const [a,b,h]=paths[i-1],[c,d,j]=paths[i],dx=c-a,dz=d-b,n=dx*dx+dz*dz,t0=((lx-a)*dx+(lz-b)*dz)/n,f=range(0,1,t0)
   const lateral=Math.hypot(lx-a-f*dx,lz-b-f*dz);if(lateral<=.88&&t0>=-.075&&t0<=1.075)vals.push([lateral,h+f*(j-h)])
  }
  for(const [,v] of vals.sort((a,b)=>a[0]-b[0]||snap(a[1]-y)-snap(b[1]-y)))if(snap(v-y)<.23)return v
 }
}
export function unsupported(t,x,z,y){
 if(!t||!Number.isFinite(y)||snap(y-t.h)>.13)return false
 if(t.cut?.sunStair){
   const dx=x-t.x,half=t.cut.width/2
   if(t.id===87)return snap(dx)>half-.2
   if(dx>half-.2&&z<t.cut.z)return true
 }
 if(t.fracture){
   const {nx,nz,rim}=t.fracture,dx=x-t.x,dz=z-t.z
   const u=range(0,8,(nx*dz-nz*dx+3.8)/.95),i=Math.min(7,Math.floor(u))
   return nx*dx+nz*dz>rim[i]+(u-i)*(rim[i+1]-rim[i])-.24
 }
 if(!t.ruinCuts)return false
 const lx=x-t.x,lz=z-t.z
 // The game and the visible cut share the same rectangles. The old surface can be
 // exited by legacy occupants but cannot be entered afresh through the side rails.
 if(!t.ruinCuts.some(([a,b,c,d])=>lx>a+.01&&lx<c-.01&&lz>b+.01&&lz<d-.01))return false
 return surfaceY(t,x,z,y)===undefined
}
export function fallProx(d,x,z){const p=worldPoint(d,...d.path[0].slice(0,2),d.from.h);return Math.hypot(p.x-x,p.z-z)<1.83}
export function fallPose(d,t){
 t=range(0,1,t)
 const frame=i=>{const[a,b,h]=d.path[i];return worldPoint(d,a,b,h)}
 const i=t<.40?0:t<.57?1:2,a=frame(i),b=frame(i+1),f=range(0,1,(t-[0,.40,.57][i])/[.40,.17,.43][i]);return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*(i===1?f:f*f)+(i===1?0:.08*Math.sin(Math.PI*f)),z:a.z+(b.z-a.z)*f}
}
export function slabPanels(t){
 const rs=[...(t.ruinCuts||[])];if(t.ruinHole)rs.push([-3.48,.55,-.55,3.48],[.55,.55,3.48,3.48])
 if(!rs.length)return null
 const X=[...new Set([-3.8,3.8,...rs.flatMap(r=>[r[0],r[2]])])].sort((a,b)=>a-b),Z=[...new Set([-3.8,3.8,...rs.flatMap(r=>[r[1],r[3]])])].sort((a,b)=>a-b),out=[]
 const flight=t.ruinFlights?.find(p=>p.high===t&&p.upperBridge)
 for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
  const x=(X[i]+X[i-1])/2,z=(Z[j]+Z[j-1])/2
  if(rs.some(([a,b,c,d])=>a<x&&x<c&&b<z&&z<d))continue
  const panel=[x+t.x,z+t.z,X[i]-X[i-1],Z[j]-Z[j-1]]
  if(flight){
   const [along,across]=local(flight,panel[0],panel[1]),b=flight.upperBridge
   if(along>b.start&&along<b.end&&across>b.near&&across<b.far)panel.push(b.depth)
  }
  out.push(panel)
 }
 return out
}


// Physical compass route through a U flight. A room ID flips at mid-height;
// the inclination and current world pose, not the room centre, locate the next bend.
function flightPoints(f){
 const a=f.path[0],b=f.path.at(-1),p=(x,z,y)=>worldPoint(f,x,z,y)
 return [p(0,0,f.low.h),p(-3.11,a[1]*.23,f.low.h),...f.path.map(([x,z,h])=>p(x,z,h)),p(-3.11,b[1]*.23,f.high.h),p(0,0,f.high.h)]
}
function projection(path,pose){
 let best
 for(let i=0;i<path.length-1;i++){
  const a=path[i],b=path[i+1],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=dx*dx+dy*dy+dz*dz
  const f=range(0,1,((pose.x-a.x)*dx+(pose.y-a.y)*dy+(pose.z-a.z)*dz)/len)
  const dist=Math.hypot(pose.x-a.x-dx*f,pose.y-a.y-dy*f,pose.z-a.z-dz*f)
  if(!best||dist<best.dist-1e-7||(Math.abs(dist-best.dist)<1e-7&&i+f>best.i+best.f))best={i,f,dist}
 }
 return best
}
export function flightGuide(tile,to,pose){
 const flights=tile?.ruinFlights||[],requested=flights.find(f=>to===f.low||to===f.high)
 // A player half way through the previous flight must finish it, even if the new
 // nearest-deck cell already has a route into another flight or a flat corridor.
 const active=flights.map(f=>{const points=flightPoints(f);return {f,points,at:projection(points,pose)}}).filter(q=>Math.abs(pose.y-tile.h)>.045?q.at.dist<1.05:
   q.at.dist<.19&&q.at.i>0&&q.at.i<q.points.length-2&&Math.hypot(pose.x-tile.x,pose.z-tile.z)>.80).sort((a,b)=>a.at.dist-b.at.dist)[0]?.f
 const f=active||requested;if(!f)return
 const up=f===requested?to===f.high:tile===f.high,points=flightPoints(f);if(!up)points.reverse()
 const at=projection(points,pose)
 // The approach starts on the ordinary central passage. Once on the actual
 // segment, project onto its 3D centreline and aim at the NEXT physical elbow.
 let i=Math.min(points.length-1,at.i+1)
 if(at.dist<.23&&at.f>.965)i=Math.min(points.length-1,i+1)
 if(!requested&&i===points.length-1&&Math.hypot(pose.x-points[i].x,pose.z-points[i].z)<.12)return
 return {flight:f,point:points[i],up}
}

// Lead into an authored lip along its clear centre approach instead of cutting
// the corner through a broken floor when the player just enters the tile.
export function dropGuide(t,to,pose){
 const d=t?.ruinDrop;if(!d||d.to!==to)return
 const a={x:t.x,y:t.h,z:t.z},b=fallPose(d,0),dx=b.x-a.x,dz=b.z-a.z
 const f=range(0,1,((pose.x-a.x)*dx+(pose.z-a.z)*dz)/(dx*dx+dz*dz))
 const side=Math.hypot(pose.x-a.x-f*dx,pose.z-a.z-f*dz)
 return side<.20?b:a
}
