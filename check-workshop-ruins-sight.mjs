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

