import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {readPainter} from './dist/district-painters.js'
import {chapelWalk} from './dist/cellar-floor.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'

const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
const ctx=vm.createContext({console,structuredClone})
for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(f),ctx)
globalThis.SoulGame=ctx.SoulGame
const {createJourney}=await import('./dist/rpg.js')
const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,782347)
const kit=solidKit(JSON.parse(read('sculta.json')))
const cup=trip.area(6).zones.get(22).cells.find(t=>t.i===0&&t.j===28)
const C=new T.Vector3(cup.x,cup.h+24,cup.z),tower=y=>new T.Vector3(0,y,-407)

async function district(id){
  const map=trip.area(id),scene=new T.Scene(),layer=new T.Group()
  await readPainter(id)
  scene.add(layer)
  const castle=buildCastle(layer,map,kit,lighting(scene,{}))
  const camera=new T.PerspectiveCamera(48,16/9,.12,1960)
  const origin=map.ports?.[0]?.cell||map.zones.get(0).center
  function hit(room,target,i,j,offset=0){
    const zone=map.zones.get(room),t=i==null?zone.center:zone.cells.find(t=>t.i===i&&t.j===j)
    assert(t,zone.name+' camera tile has moved')
    const eye=new T.Vector3(t.x+offset,t.h+1.68,t.z),tag=map.area.number+' #'+room+' '+zone.name
    assert(map.at(eye.x,eye.z,t.h)?.id===room&&map.clear(eye.x,eye.z,.29,0,t.h),tag+' is not standable')
    assert((map.chapel?chapelWalk(t):wallDirections(map,t)).has(origin),tag+' is not connected to the entrance')
    camera.position.copy(eye);camera.lookAt(target);camera.updateMatrixWorld()
    castle.update(eye,.033,camera,t.h);scene.updateMatrixWorld(true)
    const meshes=[]
    layer.traverseVisible(o=>{
      if(!o.isMesh||!o.layers.test(camera.layers)||o.isInstancedMesh&&!o.count)return
      if(o.isInstancedMesh)o.computeBoundingSphere()
      meshes.push(o)
    })
    const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),camera.near,camera.far)
    const h=ray.intersectObjects(meshes,false)[0]
    assert(h,tag+' sees empty sky')
    const {object:o,point}=h,tint=new T.Color()
    if(o.instanceColor)o.getColorAt(h.instanceId,tint)
    return {tag,point,tint,part:o.geometry.userData.calyxPart,distance:point.distanceTo(target),ahead:eye.distanceTo(target)-h.distance}
  }
  if(id===1){
    for(const room of [80,90]){
      const {tag,point}=hit(room,tower(231))
      assert(Math.abs(point.z+384.5)<2&&point.y>206,tag+' must see the existing third-course window')
    }
    assert(hit(192,tower(231)).ahead>200,'02 #192 is now an interior, not a lookout')
  }else if(id===2){
    for(const [room,i,j] of [[24,-31,36],[66,18,51]]){
      for(const y of [177,231,148]){
        const {tag,point,distance}=hit(room,tower(y),i,j)
        assert(distance<40&&point.y>(y===231?206:y===177?152:134),tag+' lost the crossing at y='+y)
      }
    }
    const bell=hit(50,new T.Vector3(0,79,-410.4))
    assert(Math.abs(bell.point.y-59)<.6&&bell.tint.r>bell.tint.b*2,'04 #50 indoor bell changed')
    const vault=hit(104,tower(177))
    assert(vault.ahead>50&&Math.abs(vault.point.y-134)<1,'04 #104 vault should still occlude the tower')
  }else{
    const cases={
      3:[[104,'petals'],[93,'blocked']],4:[[73,'dew'],[67,'blocked']],
      7:[[105,'blocked']],6:[[22,'native'],[23,'native']],
      8:[-5,-2,-1].map(j=>[119,'dew',17,j,3.26])
    }
    for(const [room,want,i,j,dx] of cases[id]){
      const {tag,part,distance,tint,ahead}=hit(room,C,i,j,dx)
      if(want==='blocked')assert(!part&&ahead>50,tag+' lost its foreground occluder')
      else if(want==='petals')assert(part===want&&distance>6&&distance<16,tag+' lost the outer whorl')
      else assert(part===(want==='native'?undefined:'dew')&&distance<6&&tint.g>2&&tint.g>4*tint.r,tag+' lost '+want+' mint dew')
    }
  }
  console.log('Verified reachable vistas in '+map.area.number)
}
const select=process.argv[2]
for(const id of select?[Number(select)]:[1,2,3,4,7,6,8])await district(id)
