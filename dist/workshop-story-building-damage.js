import * as T from './vendor/three.js'
import {random} from './geometry.js'

// Actual bays struck on the side facing the court. The release-wheel
// observation bay (791/55,40) is a different wall, not part of this cut.
export function storyFacadeKind({cell:t,other,nx,nz}){
 if(t.v===41){
  if(t.id===791&&t.u===55)return nx===1?'lower-corner':nz===-1?'lower-return':null
  if(t.id===799&&t.u===54)return nx===1?'lower-shoulder':nz===-1?'cross-wall':null
  if(t.id===788&&t.u===53&&nx===1)return 'lower-end'
 }
 if(t.id===799&&t.u===54&&t.v===40&&nz===-1&&other?.id===791)return 'lower-arch'
 if(t.u===52&&t.v===39){
  if(t.id===840)return nz===-1&&other?.id===843?'gate-crown':nx===1?'east-crown':null
  if(t.id===810&&nx===1)return 'under-crown'
 }
 if(t.id===841&&t.u===52&&t.v===38&&nz===-1&&other?.id===843)return 'west-arch'
 return null
}

// Surviving height at each end of each *real* course; an abrupt drop across
// a voussoir or bonded stone is intentional. A lower spike meets the return
// around the missing corner. No original straight cornice spans that notch.
const profiles={
 'lower-end':[5.8,5.6,6.48,5.04,4.94,3.08,3.33,1.62,1.87],
 'lower-shoulder':[1.87,1.51,2.66,2.20,2.93,2.81,4.18,4.01,4.51],
 'lower-corner':[4.51,5.58,4.88,4.74,2.77,2.37,1.35,.88,.61],
 'lower-return':[.61,.89,1.56,1.28,2.72,3.88,3.42,6.18,6.60],
 'cross-wall':[4.51,3.95,3.80,4.62,3.94,6.18,6.08,7.46,8.28],
 'under-crown':[2.90,3.75,3.24,1.94,1.40,1.96,3.04,4.73,5.58],
 'east-crown':[5.47,5.58,3.94,3.63,1.44,1.68,2.97,3.28,3.96]
}
const stone=0x8c8c9c,cutTint=0xa89a89
const sections={
 'lower-arch':[
  [[-3.8,0],[-2.15,0],[-2.14,2.67],[-1.69,3.73],[-1.43,3.95],[-1.63,4.16],[-1.97,4.05],[-2.05,4.55],[-2.58,4.43],[-2.78,5.03],[-3.07,4.98],[-3.14,5.41],[-3.8,5.30]],
  [[2.12,0],[3.8,0],[3.8,2.11],[3.43,2.06],[3.30,2.35],[2.96,2.51],[2.74,2.40],[2.65,2.12],[2.20,2.06]]
 ],
 'gate-crown':[
  [[-3.79,0],[-2.16,0],[-2.15,2.61],[-1.86,3.47],[-1.40,3.99],[-1.56,4.23],[-1.82,4.18],[-1.94,4.64],[-2.26,4.44],[-2.38,4.86],[-2.72,4.79],[-2.74,5.51],[-3.15,5.40],[-3.19,5.98],[-3.79,5.67]],
  [[1.61,3.71],[2.12,2.78],[2.16,0],[3.81,0],[3.81,4.69],[3.44,4.81],[3.19,4.53],[2.78,4.58],[2.52,4.11],[2.18,4.17],[2.06,3.94]]
 ],
 'west-arch':[
  [[-3.8,0],[-2.14,0],[-2.14,2.61],[-1.64,3.63],[-1.25,4.09],[-1.47,4.27],[-1.87,4.13],[-2.09,4.7],[-2.52,4.58],[-2.68,5.33],[-3.05,5.17],[-3.25,6.06],[-3.8,6.32]],
  [[2.17,0],[3.81,0],[3.81,2.78],[3.37,2.98],[3.21,2.62],[2.83,2.74],[2.69,2.30],[2.33,2.35]]
 ]
}
// Convert a north/east face station back to the shortened floor edge.
// The sampler uses the same orientation and 0.95m samples as unsupported().
function retreat(e,u){
 const f=e.cell.fracture
 if(!f||f.nx!==e.nx||f.nz!==e.nz)return 0
 const a=Math.max(0,Math.min(8,(3.8-u)/.95)),i=Math.min(7,Math.floor(a))
 return f.rim[i]+(f.rim[i+1]-f.rim[i])*(a-i)-3.8
}
function height(p,u){
 const f=Math.max(0,Math.min(8,(u+3.8)/.95)),i=Math.min(7,Math.floor(f))
 const d=(f-i)*.95,y=p[i],n=p[i+1],k=y+(n-y)*.84
 if(d<.29)return y+.025*d/.29
 if(d<.48)return y+.025+(k-y-.025)*(d-.29)/.19
 if(d<.85)return k+(n-.075-k)*(d-.48)/.37
 return n-.075+.075*(d-.85)/.10
}
// Raw top relative to the bay floor, not including scattered loose chips.
export function storyFacadeHeight(kind,u){
 return profiles[kind]?height(profiles[kind],u):undefined
}
function apron(p){
 const line=[]
 for(let i=0;i<p.length-1;i++){
  const u=i*.95-3.8,y=p[i],n=p[i+1]
  line.push([u,y],[u+.29,y+.025],[u+.48,y+(n-y)*.84],[u+.85,n-.075])
 }
 return [...line,[3.8,p[8]],[3.8,-.37],[-3.8,-.37]]
}
function buffer(name){return {name,p:[],uv:[],rgb:[]}}
function tri(out,a,b,c,tone=1){
 for(const q of [a,b,c]){out.p.push(...q);out.uv.push(.31+q[0]*.018%.12,.33+q[1]*.026%.14);out.rgb.push(tone,tone*.955,tone*.919)}
}
function finish(out,mat,tint,put){
 if(!out.p.length)return
 const g=new T.BufferGeometry(),pos=new T.Float32BufferAttribute(out.p,3)
 g.setAttribute('position',pos);g.setAttribute('uv',new T.Float32BufferAttribute(out.uv,2));g.setAttribute('color',new T.Float32BufferAttribute(out.rgb,3))
 g.computeVertexNormals();g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3());g.translate(-c.x,-c.y,-c.z);g.name=out.name
 put(g,mat,c.x,c.y,c.z,1,1,1,tint,0,0,0,160)
}
// Extrude actual polygonal remnants; the weathered masonry faces and exposed
// aggregate have separate materials. Nothing draws across the missing part.
// Orient each polygon in (u,height); its +normal is the wall's outward side.
function remnant(body,core,vertices,at,start,end,seed){
 const shape=vertices.map(([u,h])=>new T.Vector2(u,h))
 if(T.ShapeUtils.isClockWise(shape))shape.reverse()
 const front=shape.map(v=>at(v.x,v.y,end)),back=shape.map(v=>at(v.x,v.y,start))
 for(const [a,b,c]of T.ShapeUtils.triangulateShape(shape,[])){
  tri(body,front[a],front[b],front[c]);tri(body,back[c],back[b],back[a])
 }
 for(let i=0;i<shape.length;i++){
  const j=(i+1)%shape.length,v=shape[i],n=shape[j]
  const exposed=Math.abs(v.y-n.y)<2&&v.y>.13&&n.y>.13,bin=exposed?core:body,shade=exposed?.76+seed()*.47:1
  tri(bin,back[i],front[j],front[i],shade);tri(bin,back[i],back[j],front[j],shade)
 }
}
// A clipped stone, from one irregular tapered plan, rather than identical
// boxes or spherical rocks. Bottom is flat and rooted to the same support.
function chunk(out,at,u,h,v,w,thick,depth,yaw,tilt,rng,tone=1){
 const n=6+(rng()>.6?1:0),top=[],bot=[],ca=Math.cos(yaw),sa=Math.sin(yaw)
 for(let i=0;i<n;i++){
  const a=2*Math.PI*(i+.09*(rng()-.5))/n,f=.82+.17*rng(),x=Math.cos(a)*w*.5*f,z=Math.sin(a)*depth*.5*f
  const X=x*ca-z*sa,Z=x*sa+z*ca
  bot.push(at(u+X,h,v+Z))
  const s=.67+.29*rng();top.push(at(u+X*s+.07*w,h+thick*(.65+.35*rng())+x*tilt,v+Z*s))
 }
 // In (u,h,v) a counter-clockwise plan seen from +Y orders v before u.
 for(let i=1;i<n-1;i++){tri(out,top[0],top[i+1],top[i],tone*1.14);tri(out,bot[0],bot[i],bot[i+1],tone*.6)}
 for(let i=0;i<n;i++){
  const j=(i+1)%n,b=tone*(.76+.26*rng())
  tri(out,bot[i],top[i],top[j],b);tri(out,bot[i],top[j],bot[j],b)
 }
}
export function storyBuildingScenery({layout,put,m}){
 if(!layout.curtain?.story?.royal)return
 const bands=[['gallery',buffer('Royal breach: gallery faces'),buffer('Royal breach: exposed gallery core')],['crown',buffer('Royal breach: crown faces'),buffer('Royal breach: crown fragments')]]
 for(const e of [...layout.walls,...layout.arches]){
  const key=e.storyFacade===true?storyFacadeKind(e):e.storyFacade
  if(!key||!(key in profiles||key in sections))continue
  const crown=e.base>15,[,body,core]=bands[+crown],{nx,nz}=e
  const rand=random(610111+e.cell.u*617+e.cell.id*71+nx*107+nz*41)
  const world=(u,y,v)=>[e.x+nz*u+nx*v,e.base+y,e.z-nx*u+nz*v]
  const onEdge=(u,h,v)=>world(u,h,v+retreat(e,u))
  const p=profiles[key],seal=sections[key]
  if(p){
   remnant(body,core,apron(p),onEdge,-.54,.36,rand)
   // Coursed rubble on the broken lip: larger bonded quoins stop at the
   // ridge; fresh shards are sparse and uneven. Never fill a notch back in.
   for(let i=0;i<12;i++){
    const u=-3.58+i*.64+(rand()-.5)*.27,y=height(p,u),h=.13+rand()*.26
    chunk(core,onEdge,u,y-.10,rand()*.16-.09,.31+rand()*.49,h,.49+rand()*.31,(rand()-.5)*.32,(rand()-.5)*.18,rand,.78+.24*rand())
   }
   if(key==='under-crown'){
    // Broken springing ribs reveal why the surviving corner deck can still
    // hang out over the hole. Both begin *inside* the standing east skin;
    // only the western one reaches the actual underside at base+8.40.
    // All stone below head height lies inside the existing wall footprint.
    const rib=(u,profile,a,b)=>remnant(body,core,profile,(d,h,t)=>world(u-t,h,d),a,b,rand)
    rib(-2.44,[[-.43,1.02],[.19,1.04],[.29,3.30],[.52,4.00],
     [.73,4.69],[1.06,5.37],[1.53,6.05],[2.21,6.70],
     [2.74,7.05],[3.34,7.36],[3.83,7.52],[3.85,8.54],
     [2.54,8.54],[1.73,8.16],[1.17,7.75],[.42,6.78],
     [-.13,5.88],[-.43,5.21]],-.44,.43)
    // A scar on the outside moulding: only the lower few voussoirs remain.
    rib(-2.44,[[.12,2.91],[.37,3.28],[.66,4.11],[.88,4.80],
     [1.23,5.41],[1.62,5.96],[1.53,6.11],[1.34,5.95],[.96,5.40],
     [.59,4.68],[.42,4.12],[.18,3.39]],.37,.58)
    rib(1.81,[[-.45,1.02],[.19,1.06],[.25,2.88],[.49,3.65],
     [.78,4.47],[1.22,5.11],[1.68,5.55],[1.61,5.85],
     [1.43,5.73],[1.34,5.96],[1.03,5.85],[1.03,6.14],
     [.73,5.94],[.61,6.06],[.17,5.36],[-.44,4.96]],-.36,.47)
    // One block is still embedded in the floor above this snapped rib.
    rib(1.81,[[2.09,7.97],[2.27,7.80],[2.42,7.89],[2.58,7.57],
     [2.73,7.68],[2.94,7.56],[3.57,7.77],[3.61,8.55],
     [2.23,8.55]],-.31,.41)
   }
   // A stub of the original string course in one tall return only.
   if(key==='lower-return'||key==='lower-end'||key==='east-crown'){
    const s=key==='lower-return'?1:-1,u=s*3.17,y=key==='lower-return'?3.30:2.50
    remnant(body,core,[[u-.56,y-.17],[u+.55,y-.17],[u+.58,y+.09],[u+.39,y+.24],[u-.63,y+.13]],onEdge,.27,.78,rand)
   }
  }else{
   for(const profile of seal)remnant(body,core,profile,onEdge,-.5,.37,rand)
   // Two damaged moulded arch roots stop at unequal angles. The keystone
   // and central span are absent, the live gate underneath stays untouched.
   const band=(s,reach)=>{
    const curve=(i,outer)=>{const a=(i/5)*reach;return [s*((outer?2.44:2.13)*Math.cos(a)),2.62+(outer?2.88:2.55)*Math.sin(a)]}
    for(let i=0;i<5;i++){
     const a=curve(i,0),b=curve(i+1,0),c=curve(i+1,1),d=curve(i,1)
     remnant(body,core,[a,b,c,d],onEdge,.33,.62+.04*rand(),rand)
    }
   }
   band(-1,key==='gate-crown'?.80:key==='lower-arch'?.60:.76);if(key==='gate-crown')band(1,.54)
  }
  // The 2F floor overhang folds inwards on impact. Chips rest on the
  // surviving floor, not in midair below the removed old slab.
  if(!e.seal&&!e.other&&!e.cell.ruinShaft){
   for(let i=0;i<9;i++){
    const u=(rand()-.5)*6.75,v=retreat(e,u)-.60-rand()*.58,X=world(u,0,v)
    if(!layout.at(X[0],X[2],e.base)||Math.abs(layout.floor(X[0],X[2],false,e.base)-e.base)>.16)continue
    const size=.16+rand()**1.3*.43;chunk(core,world,u,0,v,size,size*.29,size*(.59+.4*rand()),rand()*Math.PI,.05,rand,.82+rand()*.31)
   }
  }
 }
 // Fallen cornice from the exposed corner, at the foot of the outer skin,
 // close to the obstacle and off the central line through the room. Use
 // the original ground y under each piece (not the balcony's y).
 const [, ,foot]=bands[0],rng=random(610493)
 const ground=(x,dy,z)=>[x,layout.floor(x,z,false,0)+dy,z]
 for(const [x,z,w,h,d,r]of [[-37.2,-414.77,2.65,1.16,1.18,-.59],[-36.05,-414.24,1.70,.76,1.32,.39],[-38.22,-415.28,1.53,.69,1.28,-.31],[-37.15,-415.78,1.23,.44,.81,.84],[-35.86,-415.55,.88,.38,.56,-.34]]){
  if(!layout.at(x,z,0)||!Number.isFinite(layout.floor(x,z,false,0)))continue
  chunk(foot,ground,x,.02,z,w,h,d,r,.025,rng,.83+rng()*.19)
 }
 for(const [,body,core]of bands){finish(body,m.stone,stone,put);finish(core,m.fracture,cutTint,put)}
}
