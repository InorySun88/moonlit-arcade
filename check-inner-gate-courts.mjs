// Do not accept an illustration or an overhead editor view: shoot first-hit
// rays through a reachable gap in the existing 488 and 494 parapets.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
const json=name=>JSON.parse(readFileSync(new URL('./dist/'+name+'.json',import.meta.url)))
const world=buildMap(json('area')),scene=new T.Scene(),castle=buildCastle(scene,world,solidKit(json('sculta')),lighting(scene,{}))
const v=(x,y,z)=>new T.Vector3(x,y,z)
function moveTo(p,target){
  for(let i=0;i<130;i++){
    const dx=target.x-p.x,dz=target.z-p.z,scale=Math.min(1,.09/(Math.hypot(dx,dz)||1))
    world.walk(p,dx*scale,dz*scale,.29)
  }
}
for(const [room,side] of [[488,-1],[494,1]])for(const lawn of [false,true]){
  const t=world.zones.get(room).cells.find(c=>c.u===(lawn?68:69)),foot=v(t.x,t.h,t.z)
  const target=v(t.x+(lawn?1:-1)*side*3.05,t.h,t.z-1.25)
  moveTo(foot,target);assert(foot.distanceTo(target)<.03,'unreachable 3D viewpoint in '+room)
  const eye=foot.clone().add(v(0,1.68,0)),aim=lawn?v(side*82,-.02,-526.4):v(side*28.1,1.525,-535.45)
  const cam=new T.PerspectiveCamera(52,16/9,.035,180)
  cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld()
  castle.update(eye,.22,cam,t.h);scene.updateMatrixWorld()
  const surfaces=[];scene.traverseVisible(o=>{
    if(!o.isMesh||o.material.transparent||!o.layers.test(cam.layers))return
    if(o.isInstancedMesh)o.computeBoundingSphere()
    surfaces.push(o)
  })
  const cast=point=>new T.Raycaster(eye,point.clone().sub(eye).normalize(),.035,eye.distanceTo(point)+2).intersectObjects(surfaces,false)[0]
  const hit=cast(aim),label=lawn?'grass':'water'
  assert(hit&&hit.object.material.defines[lawn?'PAINT':'TIDE']&&hit.point.distanceTo(aim)<.19,
    'missing '+label+' court or still sees the parapet/vault floor in '+room)
  if(!lawn){
    // A water disk alone is not the dial fountain. Require specular bronze
    // above it from the same playable spot; do not assume any specific mesh.
    const center=v(side*26.61,4.77,-535.65);let bronze=0
    for(let step=0;step<18;step++)for(const scale of [.76,.87,1]){
      const angle=step*Math.PI/9
      const h=cast(center.clone().add(v(scale*2.2*Math.cos(angle),scale*2.2*Math.sin(angle),0)))
      if(h?.object.material.defines.BRASS&&h.point.distanceTo(center)<2.6&&h.point.y>3)bronze++
    }
    assert(bronze>=2,'no bronze dial visible above the water in '+room)
  }
  // The inviting stone and lawn are scenery, not rooms or drop landings.
  assert(!world.at(aim.x,aim.z,0)||world.at(aim.x,aim.z,0).h< -1,'decorative court became walkable')
  moveTo(foot,v(aim.x,t.h,foot.z));assert.equal(world.at(foot.x,foot.z,foot.y)?.id,room)
  assert(Math.abs(foot.y-t.h)<.04&&Math.abs(foot.x-t.x)<3.5,'parapet no longer stops the player')
}
// The adjoining foundation must close the visible rectangle behind the
// courtyard; these are the four normal downward views seen in independent QA.
for(const [room,side] of [[488,-1],[494,1]])for(const [u,dz,off] of [[68,0,-1.25],[68,6,-1.25],[69,6,.95]]){
  const t=world.zones.get(room).cells.find(c=>c.u===u),foot=v(t.x,t.h,t.z)
  const target=v(t.x-side*3.05,t.h,t.z+off)
  moveTo(foot,target);assert(foot.distanceTo(target)<.03)
  const eye=foot.clone().add(v(0,1.68,0)),aim=v(side*26.2,-.18,t.z+dz)
  const cam=new T.PerspectiveCamera(52,16/9,.035,180)
  cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld()
  castle.update(eye,.22,cam,t.h);scene.updateMatrixWorld()
  const surfaces=[];scene.traverseVisible(o=>{
    if(!o.isMesh||o.material.transparent||!o.layers.test(cam.layers))return
    if(o.isInstancedMesh)o.computeBoundingSphere()
    surfaces.push(o)
  })
  const hit=new T.Raycaster(eye,aim.clone().sub(eye).normalize(),.035,aim.distanceTo(eye)+2).intersectObjects(surfaces,false)[0]
  assert(hit&&hit.object.material.defines.ROCK&&hit.point.distanceTo(aim)<.35,
    'visible foundation hole behind courtyard '+room+' u'+u+' delta '+dz)
  assert(!world.at(aim.x,aim.z,0)||world.at(aim.x,aim.z,0).h< -1,'foundation became another landing')
  moveTo(foot,v(aim.x,t.h,foot.z));assert.equal(world.at(foot.x,foot.z,foot.y)?.id,room)
  assert(Math.abs(foot.y-t.h)<.04&&Math.abs(foot.x-t.x)<3.5,'parapet no longer stops the player')
}
// Four ground projections of the remaining blue rectangle in the real west
// u69 frame, outside room 46. Check from an actual nearby reachable crenel.
for(const [x,z] of [[-17.36,-497.38],[-17.34,-493.02],[-21.21,-495.52],[-16.03,-489.78]]){
  const aim=v(x,-.18,z)
  assert(!world.at(x,z,0),'decorative outside footing became another playable tile')
  let seen=false
  for(const u of [67,68,69])for(const off of [-1.25,.95]){
    if(seen)continue
    const t=world.zones.get(488).cells.find(c=>c.u===u),foot=v(t.x,t.h,t.z)
    const target=v(t.x+3.05,t.h,t.z+off)
    moveTo(foot,target);assert(foot.distanceTo(target)<.03)
    const eye=foot.clone().add(v(0,1.68,0)),cam=new T.PerspectiveCamera(52,16/9,.035,180)
    cam.position.copy(eye);cam.lookAt(aim);cam.updateMatrixWorld()
    castle.update(eye,.22,cam,t.h);scene.updateMatrixWorld()
    const surfaces=[];scene.traverseVisible(o=>{
      if(!o.isMesh||o.material.transparent||!o.layers.test(cam.layers))return
      if(o.isInstancedMesh)o.computeBoundingSphere()
      surfaces.push(o)
    })
    const hit=new T.Raycaster(eye,aim.clone().sub(eye).normalize(),.035,aim.distanceTo(eye)+2).intersectObjects(surfaces,false)[0]
    seen=!!(hit&&hit.object.material.defines.ROCK&&hit.point.distanceTo(aim)<.33)
  }
  assert(seen,'visible west wall footing hole near room 46 at '+x+', '+z)
}
for(const room of [450,451,452,453,454,455,456]){
  const c=world.zones.get(room).cells[0]
  assert.equal(world.at(c.x,c.z,c.h)?.id,room)
  assert(Math.abs(world.floor(c.x,c.z,false,c.h)-c.h)<3,'new court covers cellar floor '+room)
}
console.log('Inner gate: both water courts, bronze dials and grass courts visible from the two walks; no new landings or changed cellar rooms.')
