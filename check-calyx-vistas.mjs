import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {solidKit} from './dist/geometry.js'
import {buildCastle} from './dist/castle.js'
import {lighting} from './dist/light.js'

const read=f=>fs.readFileSync('dist/'+f,'utf8'),ctx=vm.createContext({console,structuredClone})
for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(f),ctx)
globalThis.SoulGame=ctx.SoulGame
const {createJourney}=await import('./dist/rpg.js')
const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,782347)
const kit=solidKit(JSON.parse(read('sculta.json')))
const anchor=trip.area(6).zones.get(22).cells.find(t=>t.i===0&&t.j===28)
const target=new T.Vector3(anchor.x,anchor.h+24,anchor.z)

function checkArea(area,cases){
  const map=trip.area(area),scene=new T.Scene()
  const castle=buildCastle(scene,map,kit,lighting(scene,{}))
  const walks=wallDirections(map,map.ports[0].cell),cam=new T.PerspectiveCamera(48,360/800,.12,1960)
  for(const [room,want,i,j,offset=0] of cases){
    const zone=map.zones.get(room),tile=i===undefined?zone.center:zone.cells.find(t=>t.i===i&&t.j===j)
    const eye=new T.Vector3(tile.x+offset,tile.h+1.68,tile.z),tag=zone.name+' #'+room
    assert(walks.has(tile)&&map.clear(eye.x,eye.z,.29,0,tile.h)&&map.at(eye.x,eye.z,tile.h)?.id===room,tag+' camera is not reachable')
    cam.position.copy(eye);cam.lookAt(target);cam.updateMatrixWorld()
    castle.update(eye,.033,cam,tile.h);scene.updateMatrixWorld(true)
    const meshes=[]
    scene.traverseVisible(m=>{if(m.isInstancedMesh&&m.count){m.computeBoundingSphere();meshes.push(m)}})
    const ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.12,1960)
    const hit=ray.intersectObjects(meshes,false)[0]
    assert(hit,tag+': expected '+want+', saw empty sky')
    const proxy=!!hit.object.geometry.userData.skybridgeCalyx
    const distance=hit.point.distanceTo(target),color=new T.Color()
    hit.object.getColorAt(hit.instanceId,color)
    if(want==='occluded')assert(!proxy&&hit.distance<eye.distanceTo(target)-50,tag+': foreground no longer occludes the cup')
    else if(want==='petal')assert(proxy&&distance<16&&distance>6,tag+': should see outer petals from below')
    else assert(proxy===(want==='dew')&&distance<6&&color.g>2&&color.g>color.r*4,tag+': expected mint '+want)
  }
}
// Atlas 09/10/11: one visible and three genuinely obstructed sightlines.
checkArea(3,[[104,'petal'],[93,'occluded']])
checkArea(4,[[73,'dew'],[67,'occluded']])
checkArea(7,[[105,'occluded']])
// Atlas 12: these are the detailed local model, not the remote proxy.
checkArea(6,[[22,'native'],[23,'native']])
// Atlas 13: the eastern lip is reachable in the south gallery, centred on the distant court.
checkArea(8,[[119,'dew',17,-5,3.26],[119,'dew',17,-2,3.26],[119,'dew',17,-1,3.26]])
console.log('10 reachable calyx sightlines passed (09–13; local, distant and occluded).')
