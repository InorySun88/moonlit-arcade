import fs from 'node:fs';import assert from'node:assert/strict';import * as T from './dist/vendor/three.js';import{buildMap}from'./dist/area.js';import{buildCastle}from'./dist/castle.js';import{solidKit}from'./dist/geometry.js';import{lighting}from'./dist/light.js';import{ruinLookout}from'./dist/workshop-ruins.js';import{loadTestRules}from'./load-test-rules.mjs';
import {worldPoint} from './dist/workshop-ruins-paths.js'
const read=n=>fs.readFileSync(new URL('./dist/'+n,import.meta.url),'utf8');loadTestRules(read)
const map=buildMap({...JSON.parse(read('area.json')),ruinedWorkshops:true}),scene=new T.Scene(),model=buildCastle(scene,map,solidKit(JSON.parse(read('sculta.json'))),lighting(scene,{}))
function walkTo(t,eye){
 const foot={x:t.x,y:t.h,z:t.z}
 for(let step=0;step<120;step++){
  const dx=eye.x-foot.x,dz=eye.z-foot.z,f=Math.min(1,.11/(Math.hypot(dx,dz)||1))
  map.walk(foot,dx*f,dz*f,.29)
 }
 assert(Math.hypot(eye.x-foot.x,t.h-foot.y,eye.z-foot.z)<.02,'viewpoint not reachable on foot')
}
// The desktop lookout is the narrower of the two landscape views.
function viewFrom(t,eye,target){
 const cam=new T.PerspectiveCamera(46,16/9,.035,180)
 cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld()
 model.update(eye,.1,cam,t.h);scene.updateMatrixWorld()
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
 [987,79.96,-438.02,76.63,19.76,-437], [955,79.04,-438.93,78.23,28.24,-437.18],
 [859,-53.77,-420.24,-57.03,19.67,-419.30], [823,-55.66,-418.8,-55.48,26.39,-420.37]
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
