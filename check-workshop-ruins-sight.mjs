import fs from 'node:fs';import assert from'node:assert/strict';import * as T from './dist/vendor/three.js';import{buildMap}from'./dist/area.js';import{buildCastle}from'./dist/castle.js';import{solidKit}from'./dist/geometry.js';import{lighting}from'./dist/light.js';import{ruinLookout}from'./dist/workshop-ruins.js';import{loadTestRules}from'./load-test-rules.mjs';
import {seesStair,frameForge,forgeEye,seesRelease} from './dist/royal-breach.js'
import {worldPoint} from './dist/workshop-ruins-paths.js'
import {operateWall} from './dist/outer-wall-plan.js'
const read=n=>fs.readFileSync(new URL('./dist/'+n,import.meta.url),'utf8');loadTestRules(read)
const map=buildMap({...JSON.parse(read('area.json')),ruinedWorkshops:true}),scene=new T.Scene(),lights=lighting(scene,{}),model=buildCastle(scene,map,solidKit(JSON.parse(read('sculta.json'))),lights)
function walkTo(t,eye){
 const foot={x:t.x,y:map.floor(t.x,t.z,false,t.h),z:t.z}
 for(let step=0;step<120;step++){
  const dx=eye.x-foot.x,dz=eye.z-foot.z,f=Math.min(1,.11/(Math.hypot(dx,dz)||1))
  map.walk(foot,dx*f,dz*f,.29)
 }
 assert(Math.hypot(eye.x-foot.x,map.floor(eye.x,eye.z,false,t.h)-foot.y,eye.z-foot.z)<.02,'viewpoint not reachable on foot')
}
// The desktop lookout is the narrower of the two landscape views.
function viewFrom(t,eye,target,dt=.1){
 const cam=new T.PerspectiveCamera(46,16/9,.035,180)
 cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld()
 model.update(eye,dt,cam,t.h);scene.updateMatrixWorld()
 const objs=[]
 scene.traverseVisible(o=>{
  if(!o.isMesh||!o.layers.test(cam.layers))return
  // Castle batches are repopulated at each view. Three's raycaster otherwise
  // tests the cached sphere from an unrelated room before testing instances.
  if(o.isInstancedMesh)o.computeBoundingSphere()
  objs.push(o)
 })
 return {cam,objs}
}
// From the legally walkable upper landing, its paving must be the visible face:
// a first hit alone is insufficient when the stone top shares the same depth.
for(const [high,low] of [[508,509],[502,501]]){
 const ladder=map.curtain.ladders.find(g=>g.trigger.id===high)
 assert.equal(ladder.foot.id,low)
 const t=ladder.trigger,eye=new T.Vector3(t.x,t.h+1.69,t.z)
 assert(map.clear(t.x,t.z,.29,0,t.h),'gallery viewpoint blocked in '+high)
 const target=dx=>new T.Vector3(t.x+dx,t.h,t.z+3.47)
 const {objs}=viewFrom(t,eye,target(0)),opaque=objs.filter(o=>!o.material.transparent&&o.material.depthWrite)
 const hit=q=>new T.Raycaster(eye,q.clone().sub(eye).normalize(),.035,eye.distanceTo(q)+.25).intersectObjects(opaque,false)
 for(const lane of [-2.5,-.73,2.3]){
   const q=target(lane),hits=hit(q),p=hits[0]
   assert(p&&p.object.material===lights.surfaces.floor&&Math.abs(p.point.y-t.h)<.002,'no visible paving at '+high+'/'+lane)
   const m=new T.Matrix4()
   const back=hits.find(h=>{
     if(h.object.material!==lights.surfaces.stone||h.object.geometry.type!=='BoxGeometry')return false
     h.object.getMatrixAt(h.instanceId,m)
     return Math.abs(m.elements[12]-t.x)<.02&&Math.abs(m.elements[14]-t.z-3.51)<.02&&m.elements[5]>8
   })
   assert(back?.face.normal.y>.99,'missing stone backing behind '+high+'/'+lane)
   const gap=t.h-back.point.y
   assert(gap>=.03&&gap<=.045,'ladder backing competes with or pulls away from '+high+': '+gap)
   const box=back.object.geometry.boundingBox.clone().applyMatrix4(m)
   assert(Math.abs(box.min.y-ladder.foot.h)<.002&&Math.abs(box.min.x-(t.x-3.8))<.002&&Math.abs(box.max.x-(t.x+3.8))<.002&&
     Math.abs(box.min.z-(t.z+3.11))<.002&&Math.abs(box.max.z-(t.z+3.91))<.002,'stone foot or footprint moved at '+high)
 }
 const blocked=hit(target(1.45))[0]
 assert(blocked?.object.material===lights.surfaces.edge&&blocked.distance<eye.distanceTo(target(1.45))-.25,'lost the foreground ladder fitting at '+high)
}
// Walk into the five false road segments at the Outer Gate. At each real
// collision plane the player sees low stone, not an apparently open road;
// the eye-level view beyond it and routes between the forecourt tiles stay open.
{
 const failures=[]
 for(const [u,v,nx,nz] of [[47,45,0,1],[47,46,0,1],[47,46,1,0],[48,46,1,0],[49,46,1,0]]){
   const t=map.zones.get(5).cells.find(t=>t.u===u&&t.v===v)
   const e=map.walls.find(e=>e.cell===t&&!e.other&&e.nx===nx&&e.nz===nz)
   assert(e&&!e.drop&&!e.port,'forecourt edge is not a closed perimeter')
   const normal=new T.Vector3(nx,0,nz),eye=new T.Vector3(t.x,t.h+1.62,t.z)
   const {objs}=viewFrom(t,eye,eye.clone().add(normal)),opaque=objs.filter(o=>!o.material.transparent)
   // At cell 6 the gate's old side buttress already occupies the northernmost
   // sight lane. Walk the genuinely open-looking lanes, not through the buttress.
   for(const offset of u===49?[-2.55,-1.44,0]:[-2.55,0,2.55]){
     const at=new T.Vector3(t.x+nz*offset,t.h,t.z-nx*offset)
     for(let i=0;i<90;i++)map.walk(at,nx*.09,nz*.09,.29)
     const gap=(e.x-at.x)*nx+(e.z-at.z)*nz
     assert(gap>.3&&gap<.8&&!map.clear(e.x+nz*offset,e.z-nx*offset,.29,0,t.h),'road no longer ends at the visible sill')
     const ray=y=>new T.Raycaster(new T.Vector3(t.x+nz*offset,t.h+y,t.z-nx*offset),normal,3.35,4.24)
     for(const y of [.32,.72])if(!ray(y).intersectObjects(opaque,false).length)failures.push([u,v,nx,nz,offset,y])
     assert(!ray(1.62).intersectObjects(opaque,false).length,'forecourt skyline has been walled off')
   }
 }
 assert.deepEqual(failures,[],'unmarked Outer Gate forecourt stop(s) [u,v,nx,nz,lane,height]')
 const [southWest,southEast]=map.zones.get(5).cells
 const p={x:southWest.x,y:southWest.h,z:southWest.z}
 for(let i=0;i<76;i++)map.walk(p,.10,0,.29)
 assert(Math.hypot(p.x-southEast.x,p.z-southEast.z)<.02,'inner east-west crossing through room 5 blocked')
 for(const [lock,end] of [[map.curtain.winch,'exit'],[map.curtain.outer,'edge']]){
   const {cell,other}=lock[end],prior=lock.open
   assert.equal(end==='exit'?other.id:cell.id,5)
   for(const open of [false,true]){
     lock.open=open
     const foot={x:cell.x,y:cell.h,z:cell.z},dx=(other.x-cell.x)/76,dz=(other.z-cell.z)/76
     for(let i=0;i<76;i++)map.walk(foot,dx,dz,.29)
     assert.equal(Math.hypot(foot.x-other.x,foot.z-other.z)<.02,open,'changed forecourt gate '+cell.id+' to '+other.id)
   }
   lock.open=prior
 }
}
// Check the rendered first hit, including vertical occlusion, at walking
// height. Direction alone would accept a sign hidden behind masonry.
{
 const {cart:c,crest:b}=map.curtain.ruins
 const moon=c.mark.clone().setX(c.mark.x-.63)
 const beam=new T.Vector3(b.x,b.h+b.rise*.54,b.z+b.run*.46)
 const cart=new T.Vector3(c.x,c.trigger.h+1.25,c.z)
 function look(t,x,z,target){
   const eye=new T.Vector3(x,t.h+1.68,z)
   walkTo(t,eye)
   const {cam,objs}=viewFrom(t,eye,target,.5)
   return q=>{
     const screen=q.clone().project(cam)
     assert(Math.abs(screen.x)<1&&Math.abs(screen.y)<1&&Math.abs(screen.z)<1)
     const ray=new T.Raycaster(eye,q.clone().sub(eye).normalize(),.035,eye.distanceTo(q)+.48)
     return ray.intersectObjects(objs,false)[0]
   }
 }
 const hidden=look(c.trigger,c.trigger.x,c.trigger.z,moon)
 for(const q of [moon,beam])assert(hidden(q)?.distance<10,'landing reveals the upper bridge')
 const far=look(c.watch,c.watch.x,c.watch.z-2.09,moon.clone().lerp(beam,.5))
 assert.equal(far(moon)?.object.geometry.name,'Chart route crescent')
 assert.equal(far(beam)?.object.geometry.name,'Chart bridge tread')
 const back=look(c.trigger.zone.cells[1],42.17,-371.72,new T.Vector3(38,29.4,-375))
 assert.equal(back(new T.Vector3(37.61,30.16,-375.3))?.object.geometry.name,'Chart route crescent')
 assert.equal(back(cart)?.object.name,'Outer Wall · Chart case')
 c.open=true
 const halfway=c.x+c.shift*.5
 const {objs}=viewFrom(c.trigger,new T.Vector3(c.x,c.trigger.h+1.68,c.trigger.z),cart,.2)
 assert(Math.abs(objs.find(o=>o.name==='Outer Wall · Chart case').instanceMatrix.array[12]-halfway)<.001)
 assert(!map.clear(halfway,c.z,.05,0,c.trigger.h),'cart lost collision mid-push')
 assert(map.clear(c.x,c.z,.05,0,c.trigger.h),'unmoved collision after push')
 const through=look(c.trigger,c.trigger.x,c.trigger.z,cart.clone().setX(c.x+1.1))
 assert(!through(cart),'opened cart still spans the doorway')
 assert.match(through(cart.clone().setX(c.x+c.shift))?.object.name,/Chart/)
 c.open=false
}
// Test the opaque faces themselves. A collision block with only a railing
// above the floor used to pass movement checks while revealing every room.
{
 const east=t=>t?.id>=870&&t.id<990
 const walls=map.walls.filter(e=>east(e.cell)&&east(e.other)&&!e.seal&&e.base===e.h)
 assert(walls.length&&walls.some(e=>e.starScar)&&walls.some(e=>!e.starScar))
 for(const e of walls){
   const {cell:t,x,z,nx,nz,h}=e
   assert(!e.ruinWindow&&!e.starArcade&&e.block.top>=2)
   if(e.starScar)assert(Math.hypot(x-39,z+413)<15)
   const eye=new T.Vector3(x-2*nx,h+1.68,z-2*nz),normal=new T.Vector3(nx,0,nz)
   const {objs}=viewFrom(t,eye,eye.clone().add(normal))
   assert(!map.clear(x,z,.29,0,h),'missing wall collision '+t.id+' to '+e.other.id)
   for(const a of [-2.5,0,2.5])for(const y of e.starScar?[1.68,8.2]:[1.68,3.8,8.2]){
     eye.set(x-2*nx+a*nz,h+y,z-2*nz-a*nx)
     const hits=new T.Raycaster(eye,normal,1.53,2.47).intersectObjects(objs,false)
     assert(hits.some(hit=>!hit.object.material.transparent),'see-through masonry '+t.id+' to '+e.other.id)
   }
 }
 console.log('Observatory walls opaque at eye level:',walls.length,'with high chips:',walls.filter(e=>e.starScar).length)
}
// Cantors’ Gate: the outside of the folded landing is already impassable.
// Check the visible stone at the same edge, not the legal holes leading to 915.
{
 const drop=map.curtain.ruins.drops.find(d=>d.high.id===944&&d.low.id===915)
 const t=drop.high,e=map.walls.find(e=>e.cell===t&&e.nx===1&&!e.other)
 const eye=new T.Vector3(t.x,t.h+1.62,t.z),dir=new T.Vector3(1,0,0)
 const {objs}=viewFrom(t,eye,eye.clone().add(dir)),opaque=objs.filter(o=>!o.material.transparent)
 for(const dz of [-3,-1.55,0,1.86,3]){
   const ray=y=>new T.Raycaster(new T.Vector3(t.x,t.h+y,t.z+dz),dir,e.x-t.x-.40,e.x-t.x+.40)
   assert(!map.clear(e.x,t.z+dz,.29,0,t.h),'the far edge is not a passage')
   assert(ray(.25).intersectObjects(opaque,false).length,'missing visible east parapet at '+dz)
   assert(!ray(1.62).intersectObjects(opaque,false).length,'parapet closed the eye-level vista at '+dz)
 }
}
// Each foundation overlaps a different walkable aisle. Coplanar opaque faces
// can alternate with camera motion even if a single ray happens to hit the tile first.
{
 const down=new T.Vector3(0,-1,0),matrix=new T.Matrix4()
 for(const [id,u,v] of [[751,53,38],[771,56,32],[765,56,40]]){
   const t=map.zones.get(id).cells.find(c=>c.u===u&&c.v===v)
   const eye=new T.Vector3(t.x,t.h+1.62,t.z)
   const {objs}=viewFrom(t,eye,eye.clone().add(new T.Vector3(1,-.2,0)))
   const opaque=objs.filter(o=>!o.material.transparent)
   const samples=[[-.71,-.63],[.45,.51]]
   if(id===765)samples.push([0,3.79],[0,3.81]) // 1 cm either side of the foundation split
   for(const [dx,dz] of samples){
     const broken=id===765&&dz<3.8
     const x=t.x+dx,z=t.z+dz,y=map.floor(x,z,false,t.h)
     assert(map.clear(x,z,.29,0,y),'not a walkable floor sample: '+id)
     const hits=new T.Raycaster(new T.Vector3(x,t.h+.12,z),down,0,broken?1.7:.3).intersectObjects(opaque,false)
     const tile=hits.find(h=>broken?h.object.geometry.name==='Court · spall':h.object.geometry.type==='PlaneGeometry')
     const plinth=hits.find(({object,instanceId})=>{
       if(!object.isInstancedMesh||object.geometry.type!=='BoxGeometry')return false
       object.getMatrixAt(instanceId,matrix)
       return matrix.elements[0]>10&&matrix.elements[10]>10
     })
     assert(tile&&plinth&&Math.abs(tile.point.y-y)<.001,'missing royal tile or foundation: '+id)
     const gap=tile.point.y-plinth.point.y
     if(broken){
       if(dz<1)assert(y<-.05)
       assert(Math.abs(plinth.point.y+1.52)<.001&&gap>=.03&&hits[0]===tile,'exposed or missing west footing')
     }else assert(gap>=.03&&gap<=.06&&hits[0]===tile,'royal floor must win depth with clearance: '+[id,dx,dz,gap])
   }
 }
}
// The roof across these two cut corners is nearly flush with the floor.
for(const [id,v,dx,dz] of [[785,38,0,-1],[788,40,-1,0]]){
 const t=[...map.tiles.values()].find(t=>t.id===id&&t.v===v)
 const normal=new T.Vector3(dx,0,dz),side=new T.Vector3(-dz,0,-dx)
 const from=new T.Vector3(t.x,t.h,t.z).addScaledVector(side,2.85)
 const eye=from.clone().add(new T.Vector3(0,1.62,0))
 walkTo(t,eye)
 const {objs}=viewFrom(t,eye,eye.clone().add(normal)),opaque=objs.filter(o=>!o.material.transparent)
 for(const offset of [-.21,0,.21]){
   const foot=from.clone().addScaledVector(side,offset)
   for(let i=0;i<100;i++)map.walk(foot,dx*.08,dz*.08,.29)
   const d=foot.clone().sub(from).dot(normal)
   assert(d>(offset===0?2.8:1.5)&&d<3.8&&Math.abs(foot.y-t.h)<.01,'expected blocked roof edge '+[id,offset,d,foot.y])
   const ray=y=>new T.Raycaster(from.clone().addScaledVector(side,offset).addScaledVector(new T.Vector3(0,1,0),y),normal,2.7,3.94)
   assert(ray(.21).intersectObjects(opaque,false).length,'missing visible masonry at Royal roof edge '+id+' offset '+offset)
   assert(!ray(1.62).intersectObjects(opaque,false).length,'roof edge blocks standing view '+id)
 }
}
// Look up from inside. A frame, boss or rooftop ornament alone must not
// pass as an opaque ceiling. The shaft sightlines are tested separately.
{
 const up=new T.Vector3(0,1,0)
 let probes=0
 for(const t of map.tiles.values()){
   if(t.id<870||t.id>=990)continue
   if(t.v>=57)assert(!t.ruinRoof&&!t.starCuts,'damage behind the east bearing wall '+t.id)
   const next=t.above
   if(t.ruinRoof||next&&next.h-t.h<9&&(next.cut||next.ruinCuts||next.ruinHole))continue
   const eye=new T.Vector3(t.x,t.h+1.68,t.z)
   const {objs}=viewFrom(t,eye,eye.clone().add(up))
   const solid=objs.filter(o=>!o.material.transparent&&o.geometry.type==='BoxGeometry')
   for(const [dx,dz] of [[0,0],[-3.34,-3.34],[3.34,-3.34],[-3.34,3.34],[3.34,3.34]]){
     const ray=new T.Raycaster(eye.clone().add(new T.Vector3(dx,0,dz)),up,6.69,6.8)
     assert(ray.intersectObjects(solid,false).length,'missing ceiling '+[t.id,t.u,t.v,dx,dz])
     probes++
   }
 }
 const rim=map.zones.get(977).cells[1],eye=new T.Vector3(rim.x,rim.h+1.68,rim.z)
 assert(!new T.Raycaster(eye,up,6.69,6.8).intersectObjects(viewFrom(rim,eye,eye.clone().add(up)).objs,false).length,'impact sealed over')
 // Three recesses have no fourth-floor tile at all. Their covers must
 // survive free-camera culling along with the ordinary indoor ceilings.
 const high=new T.Vector3(92,148,-414.2),down=new T.Vector3(0,-1,0)
 const roofs=viewFrom(rim,high,high.clone().add(down)).objs.filter(o=>!o.material.transparent&&o.geometry.type==='BoxGeometry')
 for(const [x,z] of [[76,-433.2],[98.8,-433.2],[98.8,-440.8],[83.6,-433.2],[98.8,-395.2]]){
   const ray=new T.Raycaster(new T.Vector3(x,high.y,z),down,112.1,112.4)
   assert(ray.intersectObjects(roofs,false).length,'open roof above east wing '+[x,z])
 }
 console.log('Solid observatory ceiling probes:',probes)
}
// From the surviving 1F edge, look down past the joists at the wreck on B1F.
// The working armillary in the shaft is checked separately below.
{
 const eye=new T.Vector3(59.5,1.68,-415.1),t=map.at(eye.x,eye.z,0)
 assert.equal(t.id,881)
 eye.y+=map.floor(eye.x,eye.z,false,t.h)
 walkTo(t,eye)
 const target=new T.Vector3(46.55,-2.78,-414.2),{objs}=viewFrom(t,eye,target)
 const [hit]=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.035,14).intersectObjects(objs,false)
 assert.equal(hit?.object.geometry.name,'Observatory · split celestial globe','globe hidden from the 1F gallery')
 const matrix=new T.Matrix4()
 hit.object.getMatrixAt(hit.instanceId,matrix)
 matrix.premultiply(hit.object.matrixWorld)
 const center=new T.Vector3().setFromMatrixPosition(matrix),axis=new T.Vector3().setFromMatrixColumn(matrix,1).normalize()
 assert(center.distanceTo(target)<.4,'globe must lie beneath the torn dial in the workshop')
 const radius=new T.Vector3().setFromMatrixColumn(matrix,0).length()
 assert(center.y+radius<0&&Math.abs(center.y-radius+4.5)<.4,'shell must rest on B1F below the broken floor')
 assert(axis.y<-.3&&axis.y>-.85,'spindle must slope down into the rubble')
 const above=new T.Vector3(center.x,31,center.z)
 const [seen]=new T.Raycaster(above,new T.Vector3(0,-1,0),.035,35).intersectObjects(viewFrom(t,above,center).objs,false)
 assert.equal(seen?.object.geometry.name,hit.object.geometry.name,'the old arch must not hide the globe from above')
 for(const [id,n] of [[910,4],[915,2]]){
   const bay=map.zones.get(id).cells[n-1]
   assert(!map.clear(center.x,-414.2,.29,0,bay.h),'no invisible floor across the hole')
   walkTo(bay,new T.Vector3(bay.x+3.52,bay.h+1.68,bay.z))
 }
}
// The gable seen from across the castle used to plant a post in the
// landing. Check the actual rendered approach as well as the map blocks.
{
 const {from,to,edge}=map.curtain.jump
 const eye=new T.Vector3(edge.x-.7,from.h+1.68,from.z),target=new T.Vector3(to.x,to.h+1.2,to.z)
 const {objs}=viewFrom(from,eye,target)
 const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.03,eye.distanceTo(target))
 assert(!ray.intersectObjects(objs,false).length,'obstruction on the jump to 495')
}
for(const s of map.curtain.ruins.shafts) for(const t of [s.cells[0],s.cells.at(-1)]){
 const {target:o}=ruinLookout(t),eye=new T.Vector3().copy(o.eye),target=new T.Vector3(o.x,o.focus,o.z)
 // The built-in shaft camera leans past the rail while the player stays on the deck.
 assert(map.clear(t.x,t.z,.29,0,t.h))
 const {objs}=viewFrom(t,eye,target)
 const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.03,eye.distanceTo(target)+1.25),hits=ray.intersectObjects(objs,false)
 console.log(s.material,'floor',t.h.toFixed(2),'target distance',eye.distanceTo(target).toFixed(2),'first visible',hits[0]?.object?.geometry?.name,hits[0]?.distance)
 assert(hits[0]?.object.geometry.name?.startsWith(s.material==='clock'?'Ruins observatory':'Ruins forge'),'opaque cover or wrong sightline')
}

// Each sightline must reach the OTHER storey's binding through the same missing slab.
for(const [id,x,z,u,y,d] of [
 [987,79.96,-438.02,76.63,19.76,-437], [955,79.04,-438.93,78.23,28.24,-437.18]
]){
 const h=map.zones.get(id).cells[0].h,eye=new T.Vector3(x,h+1.68,z),t=map.at(eye.x,eye.z,h)
 assert.equal(t.id,id)
 walkTo(t,eye)
 const target=new T.Vector3(u,y,d),{objs}=viewFrom(t,eye,target)
 const [hit]=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.035,10).intersectObjects(objs,false)
 assert.equal(hit?.object.geometry.name,'Fracture · sleeve','obstructed broken rafter from '+id)
 assert(hit.point.distanceTo(target)<.4,'wrong binding from '+id)
 console.log('broken rafter from',id,hit.distance.toFixed(2),'m')
}

// Test the furnished sightline, independently of the runtime frustum test.
{
 const c=map.curtain.ruins.forge,t=c.watch,cart=new T.Vector3(c.x+1.34,1.39,c.z)
 const first=(a,b,objs)=>new T.Raycaster(a,b.clone().sub(a).normalize(),.035,a.distanceTo(b)+.3).intersectObjects(objs,false)[0]
 function checkView(eye,target){
   const {cam,objs}=viewFrom(t,eye,target)
   assert(seesStair(c,cam))
   assert.equal(first(eye,c.wheel,objs)?.object.geometry.name,'Royal sun wheel')
   assert(c.treads.filter(p=>first(eye,p,objs)?.point.distanceTo(p)<.3).length>=2,'actual west stair is obscured')
 }
 for(const [dx,dz] of [[1.59,-.25],[1.04,1.12]]){
   const eye=new T.Vector3(t.x+dx,t.h+1.22,t.z+dz)
   walkTo(t,eye)
   checkView(eye,c.wheel.clone().add(new T.Vector3(0,-8,-2)))
 }
 // Walk right up to the rubble and turn left at the normal shoulder offset.
 const stop={x:t.x,y:t.h,z:t.z}
 for(let i=0;i<32;i++)map.walk(stop,0,-.08,.29)
 const shoulder=new T.Vector3(stop.x+3.55,stop.y+.914,stop.z-.252)
 checkView(shoulder,shoulder.clone().add(new T.Vector3(-1,0,0)))
 const approach=map.zones.get(754).cells[0]
 for(const x of [-1.94,0,1.94])for(const d of [0,7.6,13,16.94]){
   const eye=new T.Vector3(c.trigger.x+x,1.42,c.z+22.8-d),{objs}=viewFrom(approach,eye,cart)
   assert(first(eye,cart,objs)?.distance<eye.distanceTo(cart)-.8,'cart exposed before turn')
 }
 const eye=new T.Vector3(c.trigger.x+2,1.42,c.z),{objs}=viewFrom(c.trigger,eye,cart)
 assert.equal(first(eye,cart,objs)?.object.name,'Outer Wall · Royal cart wheel')
}

// An actual switch invocation must move both real cart meshes along the
// existing rails, even if a zero-delta UI refresh falls between the E and
// the first live world step. This is not a simulated second cart interaction.
{
 const w=map.curtain,c=w.ruins.forge,s=c.release.trigger
 const eye=new T.Vector3(s.x,s.h+1.63,s.z),target=c.releaseFocus
 const coords=name=>{
   const o=scene.getObjectByName('Outer Wall · Royal '+name),mat=new T.Matrix4()
   assert(o?.isInstancedMesh&&o.visible);o.getMatrixAt(0,mat)
   return mat.elements[14]
 }
 const step=dt=>{viewFrom(s,eye,target,dt);return ['ore cart','cart wheel'].map(coords)}
 const start=step(0);assert(start.every(z=>Math.abs(z-c.z)<1e-4))
 assert(!operateWall(w,c).ok&&!c.open&&!map.clear(c.x,c.z,.29,0,0))
 assert(operateWall(w,w.royal).ok&&c.open&&c.rolling)
 // Even the closest corner of the real switch tile is over 30 metres
 // away. The 0.75s motion finishes well before the player reaches the hall.
 const minimum=Math.hypot(Math.abs(s.x-c.x)-3.8,Math.abs(s.z-c.z)-3.8)
 assert(minimum>30&&map.clear(c.x,c.z,.29,0,0))
 assert.deepEqual(step(0),start)
 let prior=start
 for(let i=0;i<8;i++){
   const moved=step(.1);assert(moved.every((z,j)=>z<prior[j]&&Math.abs(z-moved[0])<1e-4))
   if(i===2)assert(!operateWall(w,w.royal).ok&&c.rolling,'repeat E restarted automatic slide')
   prior=moved
 }
 assert(!c.rolling&&prior.every(z=>Math.abs(z-(c.z-2.58))<1e-4))
 assert.deepEqual(step(.1),prior)
 // A restored (already moved) cart instantly starts in its parked pose,
 // whereas rollback before unlocking restores the shut collision & mesh.
 c.open=c.release.open=false;w.revision++
 assert.deepEqual(step(0),start);assert(!map.clear(c.x,c.z,.29,0,0))
 c.open=true;assert.deepEqual(step(0),prior);assert(map.clear(c.x,c.z,.29,0,0))
 c.open=false;w.revision++;step(0)
 console.log('real 773 operated once: actual ore cart and wheel slid 2.58m over 0.75s, zero-delta refresh did not snap; parked remains after Continue')
}

// The actual pull in 773 is visible from above through a real broken slab.
{
 const c=map.curtain.ruins.forge,t=c.watch,s=c.release.trigger,focus=c.releaseFocus
 assert.equal(s.id,773);assert.equal(map.at(c.releaseMount.x,c.releaseMount.z,c.releaseMount.y),s)
 const eye=forgeEye(c),far=focus.clone()
 walkTo(t,eye)
 for(const aspect of [21/9,16/9,1.42,.6]){
   const cam=new T.PerspectiveCamera(61,aspect,.035,180),from={eye:eye.clone(),rotation:cam.quaternion.clone(),fov:cam.fov}
   frameForge(c,cam,from,1);assert(seesRelease(c,cam))
   const screen=focus.clone().project(cam)
   assert(Math.abs(screen.x)<.05&&screen.y>.05&&screen.y<.60,'switch obscured by dialogue or heading')
 }
 for(const [x,z] of [[0,0],[-.23,.15],[.26,-.035]]){
   const a=eye.clone().add(new T.Vector3(x,0,z));walkTo(t,a)
   const {objs}=viewFrom(t,a,far,.42),opaque=objs.filter(o=>!o.material.transparent&&o.material.depthWrite)
   const first=(p)=>new T.Raycaster(a,p.clone().sub(a).normalize(),.035,a.distanceTo(p)+.38).intersectObjects(opaque,false)[0]
   const h=first(far);assert(h?.object.geometry.name?.includes('Rain Curb · release'),'not the actual handwheel at '+[x,z,h?.object.geometry.name,h?.distance])
 }
 // Every point of the possible eye glide stays on 791's walkable apron.
 for(const x of [-2.64,0,2.64])for(const z of [-.30,1.1,2.08]){
   for(let i=0;i<=18;i++){
     const a=new T.Vector3(t.x+x,t.h+1.63,t.z+z).lerp(eye,i/18)
     assert(map.clear(a.x,a.z,.10,0,t.h)&&map.at(a.x,a.z,t.h)===t,'camera crossed a wall or void')
   }
 }
 // A centre ray alone passed while the torus clipped the stone jamb. Check
 // the whole assembled wheel, all its shaft/spoke vertices and the visible
 // ring from real upper and lower locations. The stationary iron shoe may
 // overlap the jamb (it is the mount), but the moving parts may not.
 const near=new T.Vector3(s.x-.8,s.h+1.55,s.z+2.6),u=new T.Vector3(Math.cos(c.releaseAngle),0,-Math.sin(c.releaseAngle))
 walkTo(s,near)
 const parts=[],solids=[],backings=[],physical=viewFrom(s,near,focus).objs
 for(const o of physical){
   if(!o.isInstancedMesh||o.name!=='Castle masonry'||o.material.transparent||!o.material.depthWrite)continue
   const g=o.geometry;g.computeBoundingBox()
   for(let i=0;i<o.count;i++){
     const mat=new T.Matrix4();o.getMatrixAt(i,mat);mat.premultiply(o.matrixWorld)
     const box=g.boundingBox.clone().applyMatrix4(mat);if(box.distanceToPoint(focus)>.82)continue
     if(/Rain Curb · release (crank|axle|spoke|ratchet)$/.test(g.name)){parts.push({g,mat,box});continue}
     if(/Rain Curb · release/.test(g.name)){backings.push({g,box});continue}
     const pos=g.attributes.position,idx=g.index,at=i=>new T.Vector3().fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(mat)
     const tri=[]
     for(let j=0;j<(idx?.count??pos.count);j+=3)tri.push(new T.Triangle(at(j),at(j+1),at(j+2)))
     const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.matrixAutoUpdate=false;mesh.matrix.copy(mat);mesh.updateMatrixWorld()
     solids.push({g,box,tri,mesh})
   }
 }
 const shoe=solids.find(({g})=>g.name==='Rain Curb · jamb shoe')
 assert(shoe&&backings.some(({g,box})=>g.name==='Rain Curb · release body'&&box.intersectsBox(shoe.box))&&solids.some(o=>o!==shoe&&o.box.intersectsBox(shoe.box)),'iron mount must touch both plate and stone')
 assert.deepEqual(parts.map(({g})=>g.name.split(' ').at(-1)).sort(),['axle','axle','crank','ratchet','spoke','spoke','spoke'])
 const cross=new T.Vector3(.416,.394,.857).normalize(),q=new T.Vector3();let vertices=0,minimum=Infinity,rimClearance=Infinity
 for(const {g,mat,box} of parts){
   const pos=g.attributes.position,idx=g.index
   function clearance(p){
     let nearest=Infinity
     for(const {box,tri,mesh} of solids){
       if(box.distanceToPoint(p)>nearest)continue
       for(const t of tri)nearest=Math.min(nearest,t.closestPointToPoint(p,q).distanceTo(p))
       if(box.containsPoint(p)){
         const hits=new T.Raycaster(p,cross,0,100).intersectObject(mesh,false)
         const crossings=new Set(hits.filter(h=>h.distance>1e-5).map(h=>h.distance.toFixed(5))).size
         assert.equal(crossings%2,0,'rotating release part embedded in fixed stone')
       }
     }
     assert(nearest>.035,g.name+' mounted too close to masonry: '+nearest)
     minimum=Math.min(minimum,nearest)
     if(g.name.endsWith('crank'))rimClearance=Math.min(rimClearance,nearest)
   }
   const samples=Array.from({length:pos.count},(_,i)=>new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mat))
   for(const p of samples){vertices++;clearance(p)}
   // A long spoke might cross a pillar despite three clear vertices. Tile
   // its triangles into subtriangles of max edge < the certified clearance.
   const at=i=>samples[idx?idx.getX(i):i]
   for(let i=0;i<(idx?.count??pos.count);i+=3){
     const [a,b,d]=[at(i),at(i+1),at(i+2)]
     const n=Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(d),d.distanceTo(a))/.034)
     if(n<=1)continue
     for(let j=0;j<=n;j++)for(let k=0;k<=n-j;k++){
       if(j===n||k===n||j===0&&k===0)continue // corners already checked
       clearance(a.clone().multiplyScalar(1-(j+k)/n).addScaledVector(b,j/n).addScaledVector(d,k/n))
     }
   }
 }
 for(const a of [eye,eye.clone().add(new T.Vector3(-.23,0,.15)),eye.clone().add(new T.Vector3(.26,0,-.035)),near]){
   const room=a===near?s:t,{objs}=viewFrom(room,a,focus,.4),opaque=objs.filter(o=>!o.material.transparent&&o.material.depthWrite)
   for(let i=0;i<96;i++){
     const theta=2*Math.PI*i/96,p=focus.clone().addScaledVector(u,.31*Math.cos(theta)).add(new T.Vector3(0,.31*Math.sin(theta),0))
     const hit=new T.Raycaster(a,p.clone().sub(a).normalize(),.035,a.distanceTo(p)+.12).intersectObjects(opaque,false)[0]
     assert(/Rain Curb · release (crank|axle)/.test(hit?.object.geometry.name),'stone masks ring at '+i+' from '+room.id)
   }
 }
 console.log('773 wheel repair: '+vertices+' actual vertices, no contact, '+(rimClearance*100).toFixed(2)+'cm rim / '+(minimum*100).toFixed(2)+'cm rotating-part clearance; 384 visible ring samples')
 const approach={x:eye.x,y:t.h,z:t.z+.23}
 for(let i=0;i<130;i++)map.walk(approach,0,-.09,.29)
 assert(approach.z>t.z-.73&&Math.abs(approach.y-t.h)<.01)
 const {objs}=viewFrom(t,eye,far)
 const stop=new T.Raycaster(new T.Vector3(eye.x,t.h+.70,t.z+.70),new T.Vector3(0,0,-1),0,1.90).intersectObjects(objs,false)
 assert(stop.length,'the near rail must visibly mark the impassable edge')
 console.log('791 real release in 773: legal fixed upper camera, crank first hit, guarded one-way boundary')
}
// A full-width landing or a handrail continued past its return can visibly
// cross the player even when the map accepts the entire switchback.
for(const p of map.curtain.ruins.flights){
 const [[x,z,y],[u,,h],[,v]]=p.path
 const at=(a,b,c)=>new T.Vector3().copy(worldPoint(p,a,b,c))
 const {objs}=viewFrom(p.low,at(u,z,h+1.68),at(u,0,h))
 for(const feet of [at(u-.72,z,h-.72*(h-y)/(u-x)),at(u,z+.99,h),at(u,v-.99,h)]){
  const ray=new T.Raycaster(feet,new T.Vector3(0,1,0),.28,1.83)
  assert(!ray.intersectObjects(objs,false).length,'obstruction on flight to '+p.high.id)
 }
}

// Test the normal stairs too. A beam beneath a cut slab can span its
// ramp even though the floor resolver and both landing centres are clear.
for(const e of map.arches)if(e.stair&&!e.ruinBarrier&&[89,90,91,37,439,440,441,449].includes(e.cell.id)){
 const s=e.stair,up=new T.Vector3(0,1,0)
 const eye=new T.Vector3(e.x,(s.h+s.base)/2+1.68,e.z)
 const {objs}=viewFrom(e.cell,eye,new T.Vector3(s.x,s.h+1.68,s.z))
 for(let i=0;i<=16;i++)for(const a of [-1,0,1]){
   const d=i*s.length/16
   const foot=new T.Vector3(s.x-s.dx*d+a*s.dz,s.h-(s.h-s.base)*i/16,s.z-s.dz*d-a*s.dx)
   assert(Math.abs(map.floor(foot.x,foot.z,false,foot.y)-foot.y)<.001,'overlapping steps to '+e.other.id)
   assert(!new T.Raycaster(foot,up,.25,1.85).intersectObjects(objs,false).length,'obstruction over stair '+e.cell.id+' to '+e.other.id+' at '+foot.toArray())
 }
}

// The three landmarks are real destination-mounted geometry from one normal standing
// balcony. A wall in front of any one, or moving it out of this same frame, is a failure.
{
 for(const t of [map.curtain.ruins.lookout,map.curtain.ruins.galleryGlimpse,map.curtain.ruins.starView]){ const o=ruinLookout(t).target,eye=new T.Vector3().copy(o.eye)
 walkTo(t,eye)
 const {cam,objs}=viewFrom(t,eye,new T.Vector3(o.x,o.focus,o.z))
 for(const s of t.ruinGlimpse?map.curtain.ruins.silhouettes.slice(2):t.ruinExteriorLook?map.curtain.ruins.silhouettes.slice(0,1):map.curtain.ruins.silhouettes){const target=new T.Vector3(s.x,s.y,s.z),screen=target.clone().project(cam)
  assert(Math.abs(screen.x)<.94&&Math.abs(screen.y)<.88,'not in frame: '+s.name)
  const hits=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.035,eye.distanceTo(target)+1.95).intersectObjects(objs,false)
  assert.equal(hits[0]?.object.geometry.name,s.name,'foreground obstruction to '+s.name)
  console.log('confirmed from',t.id,'height',t.h,s.name,'distance',hits[0].distance.toFixed(1))
 }}
}

import {checkWorkshopShadow} from './check-workshop-ruins-shadow.mjs'
checkWorkshopShadow(scene,model,map)
await import('./check-leap.mjs')
