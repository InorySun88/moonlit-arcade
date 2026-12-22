// From the repository root: node design/02-triumphal-avenue/rooms/check.mjs
import '../../../test-district-painters.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {buildMap,span} from '../../../dist/area.js'
import {rooms,doors} from '../../../dist/avenue-plan.js'
import {buildCastle} from '../../../dist/castle.js'
import {solidKit} from '../../../dist/geometry.js'
import {lighting} from '../../../dist/light.js'
import * as T from '../../../dist/vendor/three.js'

const dist=name=>readFileSync(new URL('../../../dist/'+name,import.meta.url),'utf8')
const rules=vm.createContext({console,structuredClone})
for(const [,src] of dist('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(dist(src),rules,{filename:src})
globalThis.SoulGame=rules.SoulGame
const {createJourney}=await import('../../../dist/rpg.js')
const entry=buildMap(JSON.parse(dist('area.json')))
const run=createJourney(JSON.parse(dist('rules/world-map.json')),entry,null,782347)
const map=run.area(1),scene=new T.Scene(),kit=solidKit(JSON.parse(dist('sculta.json')))
const castle=buildCastle(scene,map,kit,lighting(scene,{}))
const {zones,tiles,arches,avenuePlan}=map

assert.deepEqual([zones.size,tiles.size,arches.length,map.steps.length,map.ports.length],[338,1483,388,72,7])
assert.equal(new Set(rooms.map(r=>r[1])).size,zones.size)
const pair=(a,b)=>Math.min(a,b)+'/'+Math.max(a,b)
const links=new Set(doors.map(([a,b])=>pair(a,b)))
assert.equal(links.size,doors.length)
const degree=rooms.map(()=>0)
for(const [a,b] of doors){degree[a]++;degree[b]++}
for(const z of zones.values()){
  assert(degree[z.id])
  if(degree[z.id]===1)assert(['入口','连接','休息','隐藏Boss','宝箱','精英','祭坛'].includes(z.type),z.name)
  for(const t of z.cells)assert(map.at(t.x,t.z,t.h)===t,'overlapping floor '+z.name)
}
assert.deepEqual(new Set(arches.map(e=>pair(e.cell.id,e.other.id))),links)

const point=(t,h)=>new T.Vector3(t.x,t.h+h,t.z)
const label=t=>t.zone.name+' #'+t.id+'/'+t.cell
let walks=0,pairs=0,casts=0,thresholds=0
function walk(a,b,open){
  const p=point(a,0)
  map.walk(p,b.x-a.x,b.z-a.z)
  assert.equal(p.distanceTo(point(b,0))<.04,open,label(a)+' → '+label(b))
  walks++
}
for(const g of avenuePlan.seals){
  walk(g.trigger,g.back,false)
  walk(g.back,g.trigger,false)
}
for(const g of avenuePlan.devices)g.open=true
const wide=new Set(arches.filter(e=>e.promenade).map(e=>pair(e.cell.id,e.other.id)))
const open=(a,b)=>a.id===b.id||wide.has(pair(a.id,b.id))||
  arches.some(e=>e.cell===a&&e.other===b||e.other===a&&e.cell===b)

// At a right-angle turn the banister must not consume the last metre
// of the doorway. Approach the landing off centre, as a running player can.
let turns=0
for(const {cell,other,nx,nz,stair} of arches){
  if(!stair||stair.width>5)continue
  for(const t of [cell,other])for(const sign of [-1,1]){
    const a=map.at(t.x+nz*span*sign,t.z+nx*span*sign,t.h)
    if(!a||a.h!==t.h||!open(t,a))continue
    for(const d of [-1.26,1.26]){
      const goal=point(t,0)
      goal.x+=nx*d
      goal.z+=nz*d
      const start=goal.clone()
      start.x+=nz*sign*4.7
      start.z+=nx*sign*4.7
      const p=start.clone()
      map.walk(p,goal.x-p.x,goal.z-p.z)
      assert(p.distanceTo(goal)<.04,'turn into '+label(t)+' from '+label(a))
      map.walk(p,start.x-p.x,start.z-p.z)
      assert(p.distanceTo(start)<.04,'turn out of '+label(t))
      turns+=2
    }
  }
}

// Collision boxes miss decorative geometry. Query the loaded instanced
// meshes in small neighbourhoods so each ray only sees nearby masonry.
const groups=new Map()
for(const t of tiles.values()){
  const key=[Math.floor(t.x/28),Math.floor(t.z/28),t.h].join('/')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push(t)
}
const box=new T.Box3(),matrix=new T.Matrix4(),ray=new T.Raycaster(),mesh=new T.Mesh()
const sky=new Set()
for(const group of groups.values()){
  const centre=group.reduce((v,t)=>v.add(point(t,1.62)),new T.Vector3()).divideScalar(group.length)
  castle.update(centre,.1,null,group[0].h)
  const nearby=new Map(group.map(t=>[t,[]]))
  for(const obj of scene.children){
    if(!obj.visible||!obj.isInstancedMesh||obj.name!=='Castle masonry')continue
    if(!obj.geometry.boundingBox)obj.geometry.computeBoundingBox()
    for(let i=0;i<obj.count;i++){
      obj.getMatrixAt(i,matrix)
      box.copy(obj.geometry.boundingBox).applyMatrix4(matrix)
      if(box.max.y<centre.y-6||box.min.y>centre.y+13)continue
      let part
      for(const t of group){
        if(box.max.x<t.x-7.7||box.min.x>t.x+7.7||box.max.z<t.z-7.7||box.min.z>t.z+7.7)continue
        nearby.get(t).push(part??={obj,matrix:matrix.clone(),box:box.clone()})
      }
    }
  }
  function blocked(t,from,to){
    casts++
    ray.set(from,to.clone().sub(from).normalize())
    ray.near=.001
    ray.far=from.distanceTo(to)-.001
    for(const part of nearby.get(t)){
      if(!ray.ray.intersectsBox(part.box))continue
      mesh.matrixWorld.copy(part.matrix)
      mesh.geometry=part.obj.geometry
      mesh.material=part.obj.material
      const hits=[]
      mesh.raycast(ray,hits)
      if(hits.length)return true
    }
    return false
  }
  for(const t of group){
    assert(map.clear(t.x,t.z,.29,0,t.h),label(t))
    assert(!blocked(t,point(t,.4),point(t,2)),label(t))
    if(t.zone.inside||t.zone.district===4){
      if(!blocked(t,point(t,1.62),point(t,t.zone.type.includes('Boss')?13.6:9.2)))sky.add(t.id)
    }
    // A 2.52 m strip across every threshold, including the handrails.
    for(const e of arches)if(e.cell===t)for(const d of [-1.26,1.26]){
      const {x,z,nx,nz}=e
      function side(k){
        const u=x+nz*d+k*nx,v=z+nx*d+k*nz
        return new T.Vector3(u,map.floor(u,v,false,k<0?t.h:e.other.h),v)
      }
      const a=side(-1),b=side(1),p=a.clone()
      map.walk(p,2*nx,2*nz)
      assert(p.distanceTo(b)<.04,'narrow '+label(t)+' → '+label(e.other))
      a.y+=1.61
      b.y+=1.61
      assert(!blocked(t,a,b),'overhang '+label(t)+' → '+label(e.other))
      thresholds++
    }
    for(const [dx,dz] of [[span,0],[-span,0],[0,span],[0,-span]]){
      // At an underpass the nearest centre by height may be the floor
      // below. Follow the physical stair in both directions.
      const stair=t.steps&&arches.find(e=>e.stair&&(e.cell===t||e.other===t)&&
        Math.hypot(e.x-t.x-dx/2,e.z-t.z-dz/2)<.01)
      const u=stair?(stair.cell===t?stair.other:stair.cell):map.at(t.x+dx,t.z+dz,t.h)
      if(!u||Math.abs(u.h-t.h)>4.49)continue
      const through=open(t,u)
      walk(t,u,through)
      if(!through||dx+dz<0)continue
      pairs++
      for(const h of [.61,1.61,2.08]){
        // Follow the two horizontal landings and the real slope. A ray
        // between cell centres would run through the last few risers.
        const path=[point(t,h),point(u,h)]
        if(stair){
          const {x,z,dx,dz,length,base,h:top}=stair.stair
          const low=new T.Vector3(x-dx*length,base+h,z-dz*length)
          const high=new T.Vector3(x,top+h,z)
          path.splice(1,0,...(t.h<u.h?[low,high]:[high,low]))
        }
        for(const d of stair?[0,-1.26,1.26]:[0]){
          const offset=new T.Vector3(dz*d/span,0,dx*d/span)
          for(let i=1;i<path.length;i++)
            assert(!blocked(t,path[i-1].clone().add(offset),path[i].clone().add(offset)),
              label(t)+' → '+label(u)+' at '+h+', offset '+d)
        }
      }
    }
  }
}
// Only the nine galleries looking into the decanter shaft lack a low ceiling.
assert.deepEqual(sky,new Set([223,224,225,226,227,229,252,254,260]))
assert.equal(pairs,1988)
console.log({rooms:zones.size,cells:tiles.size,walks,pairs,thresholds,turns,casts,openGalleries:sky.size})
