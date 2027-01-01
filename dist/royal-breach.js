import {V,clamp,lerp} from './geometry.js'
// The blocked lift gives a view of the west stair, never a through route.
export function installForge(w,arches,walls,block,locate){
  const r=w.ruins,low=locate(763,54,40),high=locate(799,54,40)
  const ladder={name:'守炉检修梯',en:'Smith’s ladder',low,high,foot:low,trigger:high,
    ruin:r.shafts[0],open:true,fixed:true}
  r.lifts.push(ladder)
  w.ladders.push(ladder)
  high.ruinCuts=[[-.08,.66,2.32,3.06]]
  Object.assign(block(high.x+1.12,high.z+1.86,1.2,1.2,1.1),{layer:high.h})
  const edge=arches.find(e=>e.cell.id===755&&e.other.id===751)
  const {x,z,cell:back,other:trigger}=edge
  const cart=r.forge=edge.gate={name:'运料车',en:'Ore cart',key:'forge:cart',edge,trigger,back,x,z,
    watch:locate(791,55,40),release:w.royal,ladder,open:false}
  // The impact tore the north-west corner of the dead stair out of its wall.
  // The same shelf is cut out of the walk surface and the rendered slab; the
  // crushed stair's existing block and a visible rail are its near boundary.
  const watch=cart.watch
  watch.ruinCuts=[[-3.36,-3.8,-.16,-.74]]
  walls.find(e=>e.cell===watch&&e.nz===-1&&!e.other).forgeReleaseView=true
  const curb=cart.release.trigger
  // The working handwheel is bolted to the room-facing bevel of the Rain
  // Curb's existing right jamb: no duplicate switch, new floor obstruction,
  // or newly invalidated old save beside the mechanism.
  cart.releaseMount=V(curb.x+2.14,curb.h,curb.z+3.30)
  cart.releaseAngle=-1.10
  const mount=cart.releaseMount,a=cart.releaseAngle
  cart.releaseFocus=V(mount.x+.32*Math.sin(a),mount.y+1.49,mount.z+.32*Math.cos(a))
  w.devices.push(cart)
  const head=locate(827,56,33)
  cart.wheel=V(head.x+3.25,head.h+5.74,head.z+2.84)
  cart.treads=arches.filter(e=>e.stair&&(e.cell.id===87||e.other.id===87)).flatMap(e=>{
    const s=e.stair
    s.sunStair=true
    return [.24,.76].map(t=>stairEdge(s,t))
  })
  Object.assign(block(x+.52,z,.79,1.37,2.33),{gate:cart,layer:0})
  block(x+1.73,z+2.59,.885,1.325,8.42).layer=0
  block(x+.51,z-2.59,.81,1.26,2.3).layer=0
  Object.assign(block(cart.watch.x,cart.watch.z-2.26,3.1,1.65,6.2),{layer:high.h})
  for(const side of [-1,1])block(x,z+side*2.56,.65,1.24,8.42).layer=0
  for(const e of arches)if(e.stair&&[e.cell,e.other].some(t=>[86,88,793,812].includes(t.id)))e.stair.ruinRamp='forge'
  fracture(walls,r)
  if(locate(776,57,39)){
    const lips=walls.filter(e=>e.cell.id===773&&!e.other&&e.nz===-1).sort((a,b)=>a.x-b.x)
    if(lips.length!==2)throw Error('Missing fallen water-shrine frontage')
    const mid=(lips[0].x+lips[1].x)/2,z=lips[0].z
    // The jagged low break is visible across both former doorway bays.
    // Top+thickness mainly occupy lost ground behind it, not the switch.
    const profile=[[-7.60,2.12,1.26],[-6.78,1.64,.87],[-5.86,2.24,1.45],[-5.12,3.14,1.73],
      [-3.97,2.61,1.32],[-2.84,1.72,1.03],[-1.23,1.12,1.84],[-.38,.76,1.31],
      [.73,1.03,1.65],[1.53,.68,1.12],[3.18,1.32,1.78],[3.97,2.08,1.23],
      [5.18,1.83,1.65],[6.32,2.93,1.02],[7.60,2.66,1.76]]
    r.shrineFall={x:mid,z,profile}
    for(const e of lips){e.shrineFall=true;e.block.top=.16;e.cell.ruinRoof=true}
    for(let i=1;i<profile.length;i++){
      const [u,h,d]=profile[i-1],[v,j,k]=profile[i],rear=(d+k)*.5
      // Recess the tall obstruction onto the slumped stone; low-sill
      // contact is at the toe, so the camera may see over the broken middle.
      block(mid+(u+v)*.5,z-rear,(v-u)*.5,.38,Math.min(h,j)).layer=0
    }
    // Neither wall panels nor a flat roof may rebuild the original shrine.
    for(const t of [locate(776,57,39),locate(776,58,39)])t.ruinRoof=true
  }
}

export function stairEdge(s,t,h=.21){
  return V(s.x+s.width/2,lerp(s.h,s.base,t)+h,s.z-s.dz*s.length*t)
}

// The player must look through the notch. Test the projected wheel and
// actual stair nosings, including where each ray crosses the broken wall.
export function seesStair(cart,camera){
  const eye=camera.position,screen=V(),t=cart.watch
  if(eye.z<t.z-1.16)return false // The crushed lintel overhangs the end of the platform.
  function visible(p){
    screen.copy(p).project(camera)
    if(Math.abs(screen.x)>.91||Math.abs(screen.y)>.87||Math.abs(screen.z)>=1)return false
    const f=(t.x-3.8-eye.x)/(p.x-eye.x)
    const z=lerp(eye.z,p.z,f)-t.z
    return f>0&&f<1&&z> -2.85&&z<3.14&&lerp(eye.y,p.y,f)>t.h+.94
  }
  return visible(cart.wheel)&&cart.treads.filter(visible).length>=2
}

// The camera remains over the surviving floor, just behind the near rail.
export const forgeEye=c=>V(c.watch.x-1.85,c.watch.h+1.63,c.watch.z-.10)
export const forgeClueLines=[
  ['The way is buried. Look left across the break.','前面塌了。往左看看断口对面。'],
  ['There’s a mechanism by the well. Perhaps pulling it will move the ore cart.','井栏旁有个机关。扳动它，也许能把运料车移开。']
]
export function frameForge(c,camera,from,t){
  camera.position.lerpVectors(from.eye,forgeEye(c),t)
  // Hold the handle in the upper half of the 3D window, above the dialogue.
  const focus=c.releaseFocus
  camera.lookAt(focus.x,focus.y-.70,focus.z)
  camera.quaternion.slerp(from.rotation,1-t)
  camera.fov=lerp(from.fov,camera.aspect<1?31:23,t)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
export function seesRelease(c,camera){
  if(!camera||camera.position.distanceTo(forgeEye(c))>.15)return false
  const q=c.releaseFocus.clone().project(camera)
  return Math.abs(q.x)<.70&&Math.abs(q.y)<.64&&Math.abs(q.z)<1
}

// Only live switch activation rolls the cart. A Continue/checkpoint already
// owns the parked cart, and a zero-delta scene refresh must not snap a live roll.
export function forgeCartSlide(c,slide,dt){
  if(!c.open)return 0
  if(!c.rolling)return 1
  slide=Math.min(1,(slide??0)+Math.max(0,dt)*1.34)
  if(slide===1)c.rolling=false
  return slide
}

function fracture(walls,r){
  const hits=new Map()
  for(const e of walls){
    const {cell:t,nx,nz}=e
    if(e.other||e.seal||!e.block||!(t.id>=750&&t.id<870||t.id===87))continue
    const x=t.x+60.8+11,z=t.z+372.4+51,level=t.h/8.96
    const inward=-nx*x-nz*z
    const distance=Math.hypot(x/(40.3+3.55*level),z/((z>0?28:22)+3*level))
    const stair=t.id===87||t.id===827&&t.v===33||t.id===805&&t.v===33
    const sight=t===r.forge.watch&&nx===-1||t===r.galleryGlimpse&&nx===1||t.id===843&&(nx===1||nz===1)
    if(!sight&&!stair&&(inward<7||distance>1.21||t.id===799||t.id===791||t.id===755))continue
    e.forgeEdge=true
    e.ruinWindow=e.ruinExterior=true
    e.block.top=sight?.84:1.06
    t.ruinRoof=true
    r.exterior.push(e)
    if(sight||stair||t.steps||t.ruinShaft||t.ruinFlights||t.ruinCuts||t.zone.type==='宝箱'||t.zone.type==='休息')continue
    if(!hits.has(t)||hits.get(t).inward<inward)hits.set(t,{e,inward,distance})
  }
  // The same profile clips solid ground and the rendered slab. Taper into
  // the neighbouring walls, leaving the load-bearing centre aisle intact.
  for(const [t,{e,distance}] of hits){
    const depth=clamp(3.25*(1.34-distance),.91,2.98)
    const rim=Array.from({length:9},(_,i)=>{
      const offset=1+.19*Math.sin(t.x+i*4.41+t.h)+.13*Math.cos(t.z+i*2.9)
      return 3.8-Math.min(3,depth*offset*Math.min(1,i*.64,(8-i)*.64))
    })
    t.fracture={nx:e.nx,nz:e.nz,rim}
  }
  // A crack crosses a hall without returning to the grid at every tile.
  for(const t of hits.keys()){
    const {nx,nz,rim}=t.fracture
    const next=t.zone.cells.find(q=>q.u===t.u-nx&&q.v===t.v-nz)?.fracture
    if(next?.nx!==nx||next.nz!==nz)continue
    rim[8]=next.rim[0]=(rim[6]+next.rim[2])/2
    rim[7]=(rim[6]+rim[8])/2
    next.rim[1]=(next.rim[2]+rim[8])/2
  }
}
