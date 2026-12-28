import fs from 'node:fs';import assert from'node:assert/strict';import * as T from './dist/vendor/three.js';import{buildMap}from'./dist/area.js';import{buildCastle}from'./dist/castle.js';import{solidKit}from'./dist/geometry.js';import{lighting}from'./dist/light.js';import{ruinLookout}from'./dist/workshop-ruins.js';import{loadTestRules}from'./load-test-rules.mjs';
import {seesStair} from './dist/royal-breach.js'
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
