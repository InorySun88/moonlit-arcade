// Exercise the actual permanent Avenue latch, its instance bounds, and the
// pipeline's static depth target. This counts submissions, not GPU time.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {solidKit} from './dist/geometry.js'
import {lighting,pipeline} from './dist/light.js'
import {innerGate} from './dist/outer-gate.js'
import {operateWall} from './dist/outer-wall-plan.js'

export function checkGateSun(){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,16/9,.035,300),lights=lighting(scene,{})
  const stage={value:0},gate={open:false},wall={gate,revision:0}
  const parts={scene,layout:{outerGate:gate},kit:solidKit(JSON.parse(readFileSync(new URL('./dist/sculta.json',import.meta.url)))),
    m:lights.surfaces,put(){},cube:new T.BoxGeometry(),plane:new T.PlaneGeometry(),drum:new T.CylinderGeometry(1,1,1,10),
    disc:new T.CircleGeometry(1,48),cap:new T.ConeGeometry(1,1,8),stage,gateSun:lights.gateSun}
  // Typical lifecycle: the district's movers are installed before the renderer.
  const tick=innerGate(parts)
  camera.position.set(0,1.6,3);camera.lookAt(0,1.6,11.4);camera.updateMatrixWorld()
  let fills=0,fail=false
  const renderer={domElement:{clientWidth:320,clientHeight:180},extensions:{has:()=>true},shadowMap:{},properties:{},
    setPixelRatio(){},setSize(){},getDrawingBufferSize:v=>v.set(320,180),setRenderTarget(){},
    render(s,c){if(s===scene&&c.layers.mask===2){assert(s.overrideMaterial.isMeshDepthMaterial);if(fail)throw Error('sun interrupted');fills++}}}
  const pipe=pipeline(renderer,scene,camera,lights)
  const draw=()=>pipe.render(0,0,0,1,false),frame=dt=>{tick(dt,camera.position,camera);draw()}
  frame(0);assert.equal(fills,1)
  const projection=lights.U.lightMatrix.value.clone()
  camera.position.x+=.18;frame(1/60);assert.equal(fills,1)
  assert(operateWall(wall,gate,true).ok);assert(gate.open)
  // Pin, bolts and panels can move together; they require one fill, not one per mesh.
  for(let i=0;i<110;i++){const prev=fills;frame(1/60);assert.equal(fills,prev+1,'stale or duplicate fill at frame '+i)}
  assert(projection.equals(lights.U.lightMatrix.value),'motion followed a sub-threshold camera')
  const stable=fills;for(let i=0;i<8;i++)frame(1/60)
  assert.equal(fills,stable,'the open latch was refreshing the cached sun')
  stage.value=1;frame(1/60);frame(1/60);assert.equal(fills,stable+1,'lost or repeated hide')
  stage.value=0;tick(1/60,camera.position,camera);fail=true;assert.throws(draw,/sun interrupted/)
  assert.equal(scene.overrideMaterial,null);fail=false;draw();draw();assert.equal(fills,stable+2,'failed re-show was not retried once')
  // Not every changed bound is a contributor. In particular, light-only
  // ornament and a room removed during a chapter switch must not force a fill.
  const group=new T.Group(),child=new T.Mesh(new T.BoxGeometry());group.add(child)
  function change(at){child.position.x=at;group.updateMatrixWorld(true);lights.gateSun.changed(group);draw()}
  scene.add(group);change(0) // default layer only
  child.layers.enable(1);change(10000);group.visible=false;change(0)
  group.visible=true;scene.remove(group);change(0);assert.equal(fills,stable+2)
  // Positive control for the above exclusions, against the original projection.
  scene.add(group);change(0);assert.equal(fills,stable+3)
  camera.position.x=1.25;frame(1/60);assert.equal(fills,stable+3)
  camera.position.x+=.02;frame(1/60);assert.equal(fills,stable+4)
  assert(!projection.equals(lights.U.lightMatrix.value),'lost normal camera recenter')
}
