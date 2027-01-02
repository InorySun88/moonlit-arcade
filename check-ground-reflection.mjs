// Exercise actual pass submission (not a guessed FPS or a camera-facing heuristic).
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {lighting,pipeline} from './dist/light.js'
import {outerChestViews} from './dist/outer-chest-view.js'
import {registerGroundBatch,registerDepthSortedDust} from './dist/ground-reflection.js'

const scene=new T.Scene(),camera=new T.PerspectiveCamera(),lights=lighting(scene,{})
const {U,surfaces:{floor,seal}}=lights
let mirror=0,colour=0
const originalDpr=Object.getOwnPropertyDescriptor(globalThis,'devicePixelRatio')
try{
  Object.defineProperty(globalThis,'devicePixelRatio',{value:1,configurable:true})
  const renderer={domElement:{clientWidth:160,clientHeight:90},extensions:{has:()=>true},shadowMap:{},
    setPixelRatio(){},setSize(){},getDrawingBufferSize:v=>v.set(160,90),setRenderTarget(){},
    render(s,c){if(s===scene){if(c===camera)colour++;else if(c.layers.mask===4)mirror++}}}
  const pipe=pipeline(renderer,scene,camera,lights),walk=()=>true,geometry=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2)
  const tile=new T.InstancedMesh(geometry,floor,2),sigil=new T.InstancedMesh(geometry,seal,1)
  const move=(o,i,y)=>o.setMatrixAt(i,new T.Matrix4().makeTranslation(0,y,0))
  move(tile,0,0);move(tile,1,4.48);move(sigil,0,4.49);scene.add(tile,sigil)
  function frame(expected,{height=2.24,q=1,eligible=walk,wet=true,eye=height+1}={}){
    pipe.resize(q);camera.position.y=eye
    const before=mirror,c=colour
    pipe.render(0,height,0,1,wet,0,null,eligible)
    assert.equal(mirror-before,expected,'unexpected mirror submission '+JSON.stringify({height,q,eligible:!!eligible,wet}))
    assert.equal(colour-c,1);assert.equal(U.wet.value,wet&&q!==0?1:0,'do not turn off the wet floor material')
  }
  frame(1);registerGroundBatch(tile);frame(1);registerGroundBatch(sigil)
  frame(0);const regular=scene.onBeforeRender;scene.onBeforeRender=()=>{};frame(1);scene.onBeforeRender=regular;frame(0)
  // A real outer-wall chest queues background shader preparation. While it is queued, a dry
  // stair still skips the mirror. Only that exact scene's colour-only callback is eligible.
  function armChest(){
    const box=new T.Group().add(new T.Mesh(geometry,new T.MeshStandardMaterial()))
    const view=outerChestViews(scene,box),cell={x:0,z:0,h:0}
    view.update({area:{id:0},curtain:{revision:0},at:()=>cell},cell,{x:0,y:0,z:0},{revision:0})
  }
  {
    const own=Object.hasOwn(scene,'onAfterRender'),idle=scene.onAfterRender
    armChest();const job=scene.onAfterRender
    assert.notEqual(job,idle)
    const waiting={extensions:{has:()=>true},getContext:()=>({isContextLost:()=>false})}
    for(let i=0;i<4;i++){frame(0);job(waiting,scene,camera)}
    // A replacement callback is not trusted; stale completion must not delete it. An existing
    // third-party callback takes priority over optional shader preparation.
    const foreign=()=>{};scene.onAfterRender=foreign;frame(1)
    job({extensions:{has:()=>false}},scene,camera);assert.equal(scene.onAfterRender,foreign)
    armChest();assert.equal(scene.onAfterRender,foreign);frame(1)
    if(own)scene.onAfterRender=idle;else delete scene.onAfterRender
    frame(0)
  }
  frame(1,{height:0});frame(1,{eligible:null});frame(1,{eligible:()=>false})
  let calls=0;const watch=()=>{calls++;return true}
  frame(0,{wet:false,eligible:watch});frame(0,{q:0,eligible:watch});frame(0,{eye:2.24,eligible:watch});frame(1,{height:0,eligible:watch})
  assert.equal(calls,0,'off/low/under-surface/flat do not scan the scene or query game UI')
  frame(0,{q:2,eligible:watch});assert.equal(calls,1)
  move(sigil,0,2.24+.699);frame(1);move(sigil,0,2.24+.701);frame(0)
  move(tile,1,2.24);frame(1);tile.count=1;frame(0);tile.count=2;frame(1)
  tile.layers.set(2);frame(1);tile.layers.set(3);frame(0);tile.layers.set(0);frame(1)
  const parent=new T.Group();scene.add(parent);parent.add(tile);parent.visible=false;frame(0);parent.visible=true;frame(1)
  move(tile,1,4.48);frame(0);parent.position.y=2;frame(1);parent.position.y=0;frame(0)
  // Unregistered, deformed and dynamically replaced receiver data cannot certify this frame.
  for(const m of [new T.ShaderMaterial(),new T.ShaderMaterial({defines:{FLOOR:1},vertexShader:floor.vertexShader,fragmentShader:floor.fragmentShader,uniforms:floor.uniforms}),new T.ShaderMaterial({defines:{SEAL:1}})]){
    const x=new T.Mesh(geometry,m);scene.add(x);frame(1);x.visible=false;frame(0);scene.remove(x)
  }
  const plain=new T.Mesh(geometry,floor);scene.add(plain);frame(1);scene.remove(plain)
  // The floor's second, colour-only draw reflects exactly like the plain floor.
  tile.material=lights.early.get(floor).colour;frame(0);move(tile,1,2.24);frame(1);move(tile,1,4.48);frame(0);tile.material=floor
  // The depth-first copy of a wet floor writes no colour, so it can't show a reflection.
  const depth=new T.Mesh(geometry,lights.early.get(floor).depth);scene.add(depth);frame(0)
  depth.material.colorWrite=true;frame(1);depth.material.colorWrite=false;frame(0);scene.remove(depth)
  const lod=new T.LOD();lod.addLevel(new T.Mesh(geometry,floor),30);lod.children[0].visible=false;scene.add(lod)
  frame(1);lod.autoUpdate=false;frame(0);scene.remove(lod)
  tile.instanceMatrix.meshPerAttribute=2;frame(1);tile.instanceMatrix.meshPerAttribute=1;frame(0)
  const old=tile.geometry;tile.geometry=old.clone();frame(1);tile.geometry=old;frame(0)
  tile.morphTargetInfluences=[1];frame(1);delete tile.morphTargetInfluences;frame(0)
  floor.defines.DRAPE=1;frame(1);delete floor.defines.DRAPE
  const v=floor.vertexShader;floor.vertexShader=v+' ';frame(1);floor.vertexShader=v;frame(0)
  // The centre alone misses both of these. A rotated or sheared tile still reaches the sampling band.
  const tilted=new T.Matrix4().makeRotationZ(Math.PI/2).setPosition(0,1.35,0)
  tile.setMatrixAt(0,tilted);frame(1)
  const shear=new T.Matrix4();shear.elements[9]=-2.4;shear.elements[13]=.04;tile.setMatrixAt(0,shear);frame(1)
  shear.elements[13]=-5;tile.setMatrixAt(0,shear);frame(0)
  move(tile,0,NaN);frame(1);move(tile,0,0)
  tile.instanceMatrix.array[3]=.1;frame(1);tile.instanceMatrix.array[3]=0;frame(0)
  const sampled=floor.uniforms.plane;floor.uniforms.plane={value:99};frame(1);floor.uniforms.plane=sampled;frame(0)
  const other=new T.Mesh(geometry,new T.MeshStandardMaterial());scene.add(other);frame(0)
  const hook=()=>{},reset=T.Object3D.prototype
  other.onBeforeRender=hook;frame(1);other.layers.set(2);frame(1);other.layers.set(0);other.onBeforeRender=reset.onBeforeRender
  other.onAfterRender=hook;frame(1);other.onAfterRender=reset.onAfterRender;frame(0)
  scene.onAfterRender=hook;frame(1);scene.onAfterRender=reset.onAfterRender;frame(0)
  scene.background=U.mirror.value;frame(1);scene.background=null;scene.environment=U.mirror.value;frame(1);scene.environment=null;frame(0)
  const dust=new T.Points(geometry,new T.PointsMaterial());dust.onBeforeRender=hook;scene.add(dust)
  frame(1);registerDepthSortedDust(dust);frame(0);dust.onBeforeRender=()=>{};frame(1);dust.onBeforeRender=hook
  dust.material=dust.material.clone();frame(1);scene.remove(dust);frame(0)
  other.material.map=U.mirror.value;frame(1);other.material.map=null;scene.remove(other)
  const skyMap=lights.sky.material.uniforms.image;skyMap.value=U.mirror.value;frame(1);skyMap.value=null;frame(0)
  scene.onBeforeRender=()=>{}
  const hooked=pipeline(renderer,scene,camera,lights,undefined,scene.onBeforeRender)
  const mark=mirror
  hooked.render(0,2.24,0,1,true,0,null,()=>false);assert.equal(mirror,mark+1,'pending cleanup uses the real pass')
  hooked.render(0,2.24,0,1,true,0,null,walk);assert.equal(mirror,mark+1,'trusted cleared hook can certify a gap')
  scene.onBeforeRender=()=>{};hooked.render(0,2.24,0,1,true,0,null,walk);assert.equal(mirror,mark+2,'replaced hook is unknown')
  scene.onBeforeRender=regular
  geometry.attributes.position.needsUpdate=true;frame(1)
  scene.remove(tile,sigil);frame(1)
}finally{
  if(originalDpr)Object.defineProperty(globalThis,'devicePixelRatio',originalDpr)
  else delete globalThis.devicePixelRatio
}
console.log('Area 01 mirror: live bounds, floor/seal, dynamic and unknown fallback, re-entry and toggles passed')
