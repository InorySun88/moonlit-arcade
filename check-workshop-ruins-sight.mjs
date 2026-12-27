import fs from 'node:fs';import assert from'node:assert/strict';import * as T from './dist/vendor/three.js';import{buildMap}from'./dist/area.js';import{buildCastle}from'./dist/castle.js';import{solidKit}from'./dist/geometry.js';import{lighting}from'./dist/light.js';import{ruinLookout}from'./dist/workshop-ruins.js';import{loadTestRules}from'./load-test-rules.mjs';
const read=n=>fs.readFileSync(new URL('./dist/'+n,import.meta.url),'utf8');loadTestRules(read)
const map=buildMap({...JSON.parse(read('area.json')),ruinedWorkshops:true}),scene=new T.Scene(),model=buildCastle(scene,map,solidKit(JSON.parse(read('sculta.json'))),lighting(scene,{}))
for(const s of map.curtain.ruins.shafts) for(const t of [s.cells[0],s.cells.at(-1)]){
 const {target:o}=ruinLookout(t),eye=new T.Vector3().copy(o.eye),target=new T.Vector3(o.x,o.focus,o.z),cam=new T.PerspectiveCamera(54,2.1,.035,180)
 cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld();model.update(eye,.1,cam,t.h);scene.updateMatrixWorld()
 const objs=[];scene.traverseVisible(obj=>{if(obj.isMesh&&obj.layers.test(cam.layers))objs.push(obj)})
 const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.03,eye.distanceTo(target)+1.25),hits=ray.intersectObjects(objs,false)
 console.log(s.material,'floor',t.h.toFixed(2),'target distance',eye.distanceTo(target).toFixed(2),'first visible',hits[0]?.object?.geometry?.name,hits[0]?.distance)
 assert(hits[0]?.object.geometry.name?.startsWith(s.material==='clock'?'Ruins observatory':'Ruins forge'),'opaque cover or wrong sightline')
}


function standingView(t,eye,target,fov=54){
 const cam=new T.PerspectiveCamera(fov,16/9,.035,180);cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld()
 const foot={x:t.x,y:t.h,z:t.z};for(let step=0;step<120;step++){const dx=eye.x-foot.x,dz=eye.z-foot.z,f=Math.min(1,.11/(Math.hypot(dx,dz)||1));map.walk(foot,dx*f,dz*f,.29)}
 assert(Math.hypot(eye.x-foot.x,eye.z-foot.z)<.02,'viewpoint not reachable on foot')
 model.update(eye,.1,cam,t.h);scene.updateMatrixWorld();const objs=[];scene.traverseVisible(v=>{if(v.isMesh&&v.layers.test(cam.layers))objs.push(v)})
 return {cam,objs}
}

// Each sightline must reach the OTHER storey's binding through the same missing slab.
const {t:deck}=map.curtain.ruins.fractures.find(f=>f.t.id===987)
for(const [id,x,z,u,y,d] of [[987,3.96,2.78,.63,-7.12,3.8],[955,3.04,1.87,2.23,1.36,3.62]]){
 const h=map.zones.get(id).cells[0].h,eye=new T.Vector3(deck.x+x,h+1.68,deck.z+z),t=map.at(eye.x,eye.z,h)
 assert.equal(t.id,id)
 const target=new T.Vector3(deck.x+u,deck.h+y,deck.z+d),{objs}=standingView(t,eye,target,46)
 const [hit]=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.035,10).intersectObjects(objs,false)
 assert.equal(hit?.object.geometry.name,'Fracture · sleeve','obstructed broken rafter from '+id)
 assert(hit.point.distanceTo(target)<.4,'wrong binding from '+id)
}

// The three landmarks are real destination-mounted geometry from one normal standing
// balcony. A wall in front of any one, or moving it out of this same frame, is a failure.
{
 for(const t of [map.curtain.ruins.lookout,map.curtain.ruins.galleryGlimpse,map.curtain.ruins.starView]){ const o=ruinLookout(t).target,eye=new T.Vector3().copy(o.eye)
 const {cam,objs}=standingView(t,eye,new T.Vector3(o.x,o.focus,o.z))
 for(const s of t.ruinGlimpse?map.curtain.ruins.silhouettes.slice(2):t.ruinExteriorLook?map.curtain.ruins.silhouettes.slice(0,1):map.curtain.ruins.silhouettes){const target=new T.Vector3(s.x,s.y,s.z),screen=target.clone().project(cam)
  assert(Math.abs(screen.x)<.94&&Math.abs(screen.y)<.88,'not in frame: '+s.name)
  const hits=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.035,eye.distanceTo(target)+1.95).intersectObjects(objs,false)
  assert.equal(hits[0]?.object.geometry.name,s.name,'foreground obstruction to '+s.name)
  console.log('confirmed from',t.id,'height',t.h,s.name,'distance',hits[0].distance.toFixed(1))
 }}
}
