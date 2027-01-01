import './test-district-painters.mjs'
import {districtOrder} from './dist/regions.js'
import {checkWall,beginWalk} from './check-wall.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from './dist/vendor/three.js'
import {buildCastle} from './dist/castle.js'
import {span} from './dist/area.js'
import {avenueSurvey,cellarDiagram,roomPath} from './dist/avenue-map.js'
import {birth,wallOffset,wallDirections,wallAim} from './dist/outer-wall-plan.js'
import {flightGuide,dropGuide,fallPose,worldPoint} from './dist/workshop-ruins-paths.js'
import {procession,towerSite} from './dist/avenue-plan.js'
import {lighting} from './dist/light.js'
import {openAisle} from './dist/votive.js'
import {liftCar} from './dist/lift.js'
import {solidKit} from './dist/geometry.js'
import {castellans} from './dist/rules/castellans.js'
import {enterCity,point} from './test-city-entry.mjs'

function walk(map,start,end,arrive){
  if(map.curtain?.ruins&&[start,end].every(p=>map.at(p.x,p.z,p.y)?.id===85)){
    start={...start,y:map.floor(start.x,start.z,false,start.y)}
    end={...end,y:map.floor(end.x,end.z,false,end.y)}
  }
  const p={...start},dx=end.x-start.x,dz=end.z-start.z
  const steps=Math.ceil(Math.hypot(dx,dz)/.09)
  for(let i=0;i<steps;i++){
    map.walk(p,dx/steps,dz/steps)
    arrive?.(p)
  }
  assert(Math.hypot(p.x-end.x,p.z-end.z,p.y-end.y)<.04,
    map.area.name+' blocked between '+[start.x,start.z,start.y]+' and '+[end.x,end.z,end.y])
}
function crossFlight(map,f,from,to,position=point(from)){
  const path=f.low===from?f.path:f.path.slice().reverse(),a=path[0],b=path.at(-1),pts=[[-3.11,a[1]*.23,from.h],...path,[-3.11,b[1]*.23,to.h],[0,0,to.h]]
  let p=position
  for(const [x,z,h]of pts){const next=worldPoint(f,x,z,h);walk(map,p,next);p=next}
  assert.equal(map.at(p.x,p.z,p.y),to);return p
}
function walkRooms(map){
  const entrance=map.area.id===1?map.ports[0].cell:map.zones.get(0).cells[0]
  const reached=new Map([[entrance,0]]),queue=[entrance]
  for(const t of queue){
    if(t.drop&&!reached.has(t.drop)){reached.set(t.drop,reached.get(t)+1);queue.push(t.drop)}
    for(const f of t.ruinFlights||[]){const dest=t===f.low?f.high:f.low;crossFlight(map,f,t,dest);if(!reached.has(dest)){reached.set(dest,reached.get(t)+1);queue.push(dest)}}
    if(t.mirror?.to===map.area.id&&t.mirror.gate?.open!==false&&!reached.has(t.mirror.end)){reached.set(t.mirror.end,reached.get(t)+1);queue.push(t.mirror.end)}
    if(map.survey){
      const link=t.transfer
      if(link&&(!link.gate||link.gate.open)&&!reached.has(link.to)){
        reached.set(link.to,reached.get(t)+1)
        queue.push(link.to)
      }
      for(const {to} of t.links){
        walk(map,point(t),point(to))
        if(!reached.has(to)){reached.set(to,reached.get(t)+1);queue.push(to)}
      }
      continue
    }
    const fixed=map.curtain?.ruins?.forge.ladder
    if(fixed&&t===fixed.foot&&!reached.has(fixed.trigger)){
      reached.set(fixed.trigger,reached.get(t)+1)
      queue.push(fixed.trigger)
    }
    if(map.avenuePlan){
      const ladder=map.avenuePlan.ladders.find(g=>g.open&&t===g.foot)
      const dest=ladder?.trigger
      if(dest&&!reached.has(dest)){reached.set(dest,reached.get(t)+1);queue.push(dest)}
    }
    for(const [dx,dz] of [[span,0],[-span,0],[0,span],[0,-span]]){
      const portal=map.curtain&&map.arches.find(e=>e.cell===t&&dx*e.nx+dz*e.nz===span||e.other===t&&dx*e.nx+dz*e.nz===-span)
      const dest=portal?(portal.cell===t?portal.other:portal.cell):map.at(t.x+dx,t.z+dz,t.h)
      if(!dest||portal?.ruinBarrier||t.partition?.has(dest)||map.curtain?.seals.some(g=>g.ruinBlocked&&(g.trigger===t&&g.back===dest||g.back===t&&g.trigger===dest)))continue
      if(dest.id!==t.id&&!map.curtain?.seals.some(g=>g.open&&(g.trigger===t&&g.back===dest||g.back===t&&g.trigger===dest))&&!map.arches.some(({cell:a,other:b,promenade,gate})=>{
        const matches=(u,v)=>u===v||promenade&&u.id===v.id
        return (!gate||gate.open)&&(matches(a,t)&&matches(b,dest)||matches(a,dest)&&matches(b,t))
      }))continue
      const slot=t.returnShutter
      if(slot?.oneWay&&t===slot.back&&dest===slot.trigger)continue
      if(slot?.open&&(slot.trigger===t?slot.back:slot.trigger)===dest){
        const from={...point(t),x:slot.edge.x},to={...point(dest),x:slot.edge.x}
        walk(map,point(t),from);walk(map,from,to);walk(map,to,point(dest))
      }else walk(map,point(t),point(dest))
      if(!reached.has(dest)){
        reached.set(dest,reached.get(t)+1)
        queue.push(dest)
      }
    }
  }
  if(map.avenuePlan&&!map.avenuePlan.devices.some(g=>g.open)){
    // Raw geometry with the three new physical apertures, independently of
    // the live directed route gates. The approved mandatory chain is tested
    // separately: these shortest unlocked distances are not quest shortcuts.
    assert.deepEqual(map.ports.map(p=>[p.room,reached.get(p.cell)]),[[0,0],[43,46],[20,58],[1,48],[68,31],[94,undefined],[95,undefined]])
    assert.equal(new Set([...reached.keys()].map(t=>t.h)).size,17)
    assert.deepEqual([...map.tiles.values()].filter(t=>!reached.has(t)).map(t=>t.id).sort((a,b)=>a-b),[94,95,336,337])
  }
  return reached.size
}
// Use real meshes, including the distance proxies. A visible tower axis
// alone would miss a misplaced foreground roof across the face.
function checkViews(map,scene,castle){
  const camera=new T.PerspectiveCamera(50,576/1280,.12,2620)
  function first(from,x,y,z){
    const target=new T.Vector3(x,y,z)
    camera.position.copy(from)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    castle.update(from,map.curtain?2.5:.01,camera,map.floor(from.x,from.z,false,from.y-1.68))
    scene.updateMatrixWorld(true)
    const models=[]
    scene.traverseVisible(o=>{if(o.isInstancedMesh)models.push(o)})
    for(const o of models)o.computeBoundingSphere()
    const ray=new T.Raycaster(from,target.sub(from).normalize(),.12)
    return ray.intersectObjects(models,false)[0].point
  }
  if(map.chapel||map.survey?.plan){
    if(map.keep){
      const vista=(t,x,y,z,r)=>{
        const target=new T.Vector3(x,y,z)
        const hit=first(new T.Vector3(t.x,t.h+1.68,t.z),x,y,z)
        assert(hit.distanceTo(target)<r,'Keep vista '+t.id+' '+hit.toArray())
      }
      for(const id of [0,1,6,22,23])vista(map.zones.get(id).center,-471.2,id>=22?30:19,-1238.8,13)
      vista(map.zones.get(71).center,-471.2,19,-1238.8,13)
      // The flag terrace faces the west window.
      vista(map.zones.get(17).center,-507.85,744,-1238,6)
      const portrait=new T.PerspectiveCamera(69,360/800,.12,1960)
      for(const id of [15,17,21,26,37,39,50]){
        const t=map.zones.get(id).center,[yaw,pitch]=map.keep.views[id]
        const west=id===17||id===26
        if(west)vista(t,-471.2,1008,-1238,12)
        else vista(t,380,452,-979.2,38)
        portrait.position.set(t.x,t.h+1.68,t.z)
        portrait.rotation.set(pitch,-yaw,0,'YXZ')
        portrait.updateMatrixWorld()
        const tower=main=>new T.Vector3(...(main?[-507.85,744,-1238]:[380,452,-979.2])).project(portrait)
        const visible=v=>Math.abs(v.x)<1&&Math.abs(v.y)<1&&v.z<1
        assert(visible(tower(west))&&!visible(tower(!west)),'Keep portrait framing '+id)
      }
      // A clear centre ray can pass between two suspension cables across the dial.
      for(const y of [438,452,466])vista(map.zones.get(37).center,359.54,y,-979.2,6)
      for(const id of [4,57])vista(map.zones.get(id).center,0,196,-406,42)
      for(const t of map.zones.get(0).cells)if(!t.j&&[1,2].includes(Math.abs(t.i)))vista(t,0,196,-406,42)
    }
    if(map.chapel)for(const [id,x,y,z] of [[24,-471.2,744,-1201.35],[66,380,452,-958.74],[104,0,39,-148]]){
      const t=map.zones.get(id).center
      const hit=first(new T.Vector3(t.x,t.h+1.68,t.z),x,y,z)
      assert(hit.distanceTo(new T.Vector3(x,y,z))<(id===104?12:6),'Chapel sightline '+id)
      if(id!==104){
        const other=towerSite(map.avenue,id===66)
        assert(Math.abs(new T.Vector3(other.x,other.focus,other.z).project(camera).x)>1.12)
      }
    }
    if(map.chapel){
      for(const [id,x,y,z,r] of [[1,0,76,-410.4,10],[7,9,93,-522.47,3],
        [44,-19,83,-661.2,2],[98,0,85,-410.4,6],[98,0,100.27,-326,3]]){
        const t=map.zones.get(id).center
        const hit=first(new T.Vector3(t.x,t.h+1.68,t.z),x,y,z)
        assert(hit.distanceTo(new T.Vector3(x,y,z))<r,'Chapel landmark '+id+' '+hit.toArray())
      }
    }
    for(const aspect of [360/800,1280/760]){
      const cam=new T.PerspectiveCamera(map.keep&&aspect<1?69:48,aspect,.12,1960)
      let peak=0,batches=0
      for(const {id,center:t} of map.zones.values()){
        cam.position.set(t.x,t.h+1.68,t.z)
        for(const [yaw,pitch] of [map.survey.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
          cam.rotation.set(pitch,-yaw,0,'YXZ')
          cam.updateMatrixWorld()
          castle.update(cam.position,.04,cam,t.h)
          let triangles=0,draws=0
          scene.traverseVisible(o=>{
            if(!o.isInstancedMesh||!o.count)return
            draws++
            triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
          })
          assert(draws&&draws<=200&&triangles<=450000,map.area.name+' view '+[id,aspect,yaw,draws,triangles])
          peak=Math.max(peak,triangles)
          batches=Math.max(batches,draws)
        }
      }
      console.log(map.area.name,aspect,'peak triangles',peak,'peak batches',batches)
    }
    return
  }
  if(map.vintage){
    for(const [id,x,y,z] of [[27,0,100.27,-324],[30,-471.2,744,-1201.35],[59,380,452,-958.74]]){
      const cells=map.zones.get(id).cells,t=cells[Math.floor(cells.length/2)]
      const eye=new T.Vector3(t.x,t.h+1.68,t.z)
      const hit=first(eye,x,y,z)
      assert(hit.distanceTo(new T.Vector3(x,y,z))<(id===27?25:6),'Obstructed cellar window '+id+' '+hit.toArray())
      if(id!==27){
        const other=towerSite(map.avenue,id===59)
        assert(Math.abs(new T.Vector3(other.x,other.focus,other.z).project(camera).x)>1.12)
      }
    }
    return
  }
  if(map.curtain){
    for(const p of map.ports.filter(p=>p.to===1)){
      const back=map.avenue.ports.find(q=>q.room===p.dest&&q.dest===p.room)
      const dx=back.cell.x-p.cell.x,dz=back.cell.z-wallOffset-p.cell.z
      assert(Math.hypot(dx-span*Math.sin(p.yaw),dz+span*Math.cos(p.yaw))<.01)
      assert.equal(back.cell.h,p.cell.h)
      assert(Math.cos(p.yaw-back.yaw)<-.9999)
    }
    const threshold=new T.Vector3(0,1.68,map.curtain.gate.trigger.z)
    assert(first(threshold,0,1.68,threshold.z-20).z>threshold.z-6,'Gate is missing')
    return
  }
  const gate=new T.Vector3(0,1.68,7.6),crown=new T.Vector3(0,19.6,-152)
  for(const eye of [gate,crown])assert(first(eye,0,100.27,-324).z< -320,'Chapel rose hidden')
  const tips=[true,false].map(west=>{
    const {x,z,focus,summit}=towerSite(map,west)
    const face=new T.Vector3(x,focus,z+(west?36.65:20.46))
    const wall=new T.Vector3(west?-53.2:53.2,19.6,-152)
    for(const from of [gate,wall,crown]){
      const hit=first(from,face.x,face.y,face.z)
      assert(hit.distanceTo(face)<6,'Tower face occluded from '+from.toArray()+' by '+hit.toArray())
    }
    const tip=first(gate,x,summit-7,z)
    assert(Math.abs(tip.y-summit)<12,'Missing finial '+tip.toArray())
    return Math.atan2(tip.y-gate.y,Math.hypot(tip.x-gate.x,tip.z-gate.z))
  })
  assert(tips[0]-tips[1]>9*Math.PI/180,'Both towers read as the same height at the gate')
}
function explore(map,kit){
  const scene=new T.Scene(),lights=lighting(scene,{}),spots=[]
  // Continue trusts these rollback points without building their district.
  if(map.area.id)for(const t of map.tiles.values()){
    if(map.avenuePlan?t!==t.zone.shrine:!['入口','休息'].includes(t.zone.type)||t!==t.zone.center)continue
    const free=spots.length
    for(let i=-38;i<=38;i++)for(let k=-38;k<=38;k++){
      const p={x:t.x+i/10,y:t.h,z:t.z+k/10}
      if(openAisle(map,p)&&map.at(p.x,p.z,p.y)===t&&map.clear(p.x,p.z,.33,0,p.y))spots.push([p,t])
    }
    assert(spots.length-free>1000,map.area.name+' '+t.id+' aisles')
  }
  const castle=buildCastle(scene,map,kit,lights),lift=map.lift.stops.length&&liftCar(scene,map,kit)
  if(map.keep){
    // The two moving counterweights use the same casts, not the same transforms.
    const pair=scene.children.filter(o=>o.isInstancedMesh&&o.name.endsWith(' · 卸甲配重'))
    assert.equal(pair.length,6)
    assert.equal(new Set(pair.map(o=>o.instanceMatrix)).size,6)
    const casts=new Set(pair.map(o=>o.geometry))
    assert.equal(casts.size,3)
    for(const geometry of casts){
      const twins=pair.filter(o=>o.geometry===geometry)
      assert.equal(twins.length,2)
      const [a,b]=twins.map(o=>o.instanceMatrix.array)
      assert.notEqual(a[12],b[12])
      assert.notEqual(a[13],b[13])
    }
  }
  if(map.area.id)assert(spots.length,map.area.name+' sanctuaries')
  for(const [p,t] of spots)assert(map.clear(p.x,p.z,.33,0,p.y),map.area.name+' furniture in the aisle of '+t.id+' at '+[p.x-t.x,p.z-t.z])
  if(map.survey){
    checkViews(map,scene,castle)
    const paths=wallDirections(map,map.ports[0].cell)
    const reserved=map.chapel?.mirrors.flatMap(g=>[g.high,g.ladder.trigger])||map.vintage?.ladders.map(g=>g.trigger)||[]
    assert.equal(paths.size,map.tiles.size-reserved.length)
    for(const t of reserved)assert(!paths.has(t))
    for(const g of map.survey.ladders||[]){
      assert(paths.has(g.foot))
      g.open=true
    }
    assert.equal(wallDirections(map,map.ports[0].cell).size,map.tiles.size)
    const locks=map.survey.devices.filter(g=>g.edge)
    for(const {edge:{cell,other}} of locks){
      const p=point(cell)
      map.walk(p,other.x-cell.x,other.z-cell.z)
      assert(map.at(p.x,p.z,p.y)===cell)
      const detour=wallDirections(map,cell).get(other).metres
      // The Queen's aisle wraps around 13 bays in the open crypt nave.
      if(map.crypt&&[cell.id,other.id].includes(18))assert(Math.abs(detour-13*span)<.01)
      else assert(detour>150,map.area.name+' '+cell.id+' / '+other.id)
    }
    if(map.survey.plan)assert.equal(locks.length,7)
    if(map.chapel)assert.deepEqual(locks.map(g=>g.bit),[1,4,32])
    if(map.survey.plan||map.chapel)for(let mask=0;mask<1<<locks.length;mask++){
      for(const [i,g] of locks.entries())g.open=!!(mask&1<<i)
      for(const {edge:e,open,gap} of locks){
        assert.equal(map.clear(e.x,e.z,.29,0,e.h),open)
        for(const [a,b] of [[e.cell,e.other],[e.other,e.cell]]){
          const p=point(a)
          map.walk(p,b.x-a.x,b.z-a.z)
          assert(map.at(p.x,p.z,p.y)===(open?b:a),map.area.name+' gate '+a.id+' → '+b.id+', mask '+mask)
          if(open)assert(Math.hypot(p.x-b.x,p.z-b.z)<.03)
          else if(gap)assert(Math.hypot(p.x-e.x,p.z-e.z)>gap)
        }
      }
    }
    for(const g of locks)g.open=true
    // The full-room sweep is a settled late-game route. Let the visible
    // drawbridge finish its 0.51 s lowering with the actual world update
    // before attempting to cross it; the dedicated bridge check covers the
    // blocked motion and the immediate static gate state separately.
    if(map.vintage){
      const cell=map.vintage.bridge.cell,bank=new T.Vector3(cell.x,cell.h+1.68,cell.z)
      for(let frame=0;frame<26;frame++)castle.update(bank,.02,undefined,cell.h)
    }
  }
  // Steer as the HUD does. It turns on entering a tile, before its centre.
  if(map.curtain||map.avenuePlan){
    const w=map.curtain,gates=w?[w.royal,w.outer,w.tree]:map.avenuePlan.seals.slice(0,2)
    if(w)w.winch.open=w.breach.open=w.clock.open=true
    if(w?.ruins)w.ruins.forge.open=w.ruins.cart.open=true // both detours completed
    const boss=map.curtain?map.zones.get(26).bossTile:map.zones.get(44).center
    for(let mask=0;mask<1<<gates.length;mask++){
      gates.forEach((gate,i)=>gate.open=!!(mask&(1<<i)))
      const tree=wallDirections(map,boss),p=point(map.zones.get(0).cells[0])
      let t=map.at(p.x,p.z,p.y)
      if(w){
        // The first five gate configurations still take the irreversible roof drop.
        // Pin each leg independently: changes to the western ascent must not
        // hide a shortcut on the eastern descent, and the tree bypass is unchanged.
        const trail=[]
        for(let c=t;c;c=tree.get(c)?.to)trail.push(c)
        if(mask<5){
          assert.equal(trail.indexOf(w.jump.to),w.ruins?82:162,'approach to the Observatory')
          assert.equal(trail.indexOf(w.clock.trigger)-trail.indexOf(w.jump.to),w.ruins?110:147,'first four-floor descent')
          assert.equal(trail.length-1-trail.indexOf(w.clock.trigger),3,'front gate to the lord')
        }else{
          assert(!trail.includes(w.jump.to)&&!trail.includes(w.clock.trigger))
          assert.equal(tree.get(t).steps,(w.ruins?[48,36,36]:[48,34,34])[mask-5],'fallen-tree shortcut')
        }
      }
      const limit=Math.ceil((tree.get(t).steps+1)*span/.11)
      for(let i=0;t!==boss&&i<limit;i++){
        const {to}=tree.get(t),segment=flightGuide(t,to,p),aim=segment?.point||(w?wallAim(p,t,to):to),dx=aim.x-p.x,dz=aim.z-p.z,k=Math.min(1,.11/(Math.hypot(dx,dz)||1))
        if(t.drop===to){if(t.ruinDrop){const lip=fallPose(t.ruinDrop,0);if(Math.hypot(p.x-lip.x,p.z-lip.z)>.12){const q=dropGuide(t,to,p),dx=q.x-p.x,dz=q.z-p.z,f=Math.min(1,.11/(Math.hypot(dx,dz)||1));map.walk(p,dx*f,dz*f);continue}const a=fallPose(t.ruinDrop,1);walk(map,a,point(to))}Object.assign(p,point(to))}
        else map.walk(p,dx*k,dz*k)
        t=map.at(p.x,p.z,p.y)
      }
      assert(t===boss,'Guide stuck at '+t.zone.name+'/'+t.cell+' pose '+JSON.stringify(p)+' → '+tree.get(t)?.to?.id+' mask '+mask)
    }
    for(const gate of gates)gate.open=false
  }
  if(map.curtain){
    checkViews(map,scene,castle)
    for(const g of map.curtain.tideSeals)g.open=true // full late-game traversal
    for(const g of map.curtain.seals)g.open=true
    assert.equal(walkRooms(map),map.tiles.size-map.curtain.ladders.filter(g=>!g.ruin).length)
    for(const g of map.curtain.seals)g.open=false
    for(const g of map.curtain.tideSeals)g.open=false
    if(map.curtain.ruins)map.curtain.ruins.forge.open=false
    map.curtain.winch.open=map.curtain.breach.open=false
    if(map.curtain.ruins)map.curtain.ruins.cart.open=false
  }
  if(map.area.id===1){
    checkViews(map,scene,castle)
    assert.equal(walkRooms(map),map.tiles.size-4)
    const {seals,devices}=map.avenuePlan
    for(const {cell,other,stair} of map.arches)if(stair){
      walk(map,point(cell),point(other))
      walk(map,point(other),point(cell))
    }
    for(const g of seals){
      const {trigger:a,back:b}=g
      assert(wallDirections(map,a).get(b).steps>1)
      for(const [from,to] of [[a,b],[b,a]]){
        const p=point(from)
        map.walk(p,to.x-p.x,to.z-p.z)
        assert(map.at(p.x,p.z,p.y)===from,'closed '+g.name)
      }
    }
    for(const g of devices)g.open=true
  }
  if(!map.curtain)assert.equal(walkRooms(map),map.tiles.size,map.area.name)
  const {stops}=map.lift
  for(const s of stops){
    const player=new T.Vector3(s.x,s.h,s.z),camera=new T.PerspectiveCamera()
    const to=stops[s.level%stops.length]
    const ride=lift.ride(s.level,to.level,player.clone())
    for(let j=0;j<100&&!ride(.08,player,camera);j++)assert(camera.matrixWorld.elements.every(Number.isFinite))
    assert(map.at(player.x,player.z,player.y).landing)
    assert.equal(player.y,to.h)
    castle.update(player)
    const path=[point(s),{x:s.x,y:s.h,z:15.26},{x:s.exit,y:s.h,z:15.26},{x:s.exit,y:s.h,z:7.6}]
    for(let i=1;i<path.length;i++){
      walk(map,path[i-1],path[i])
      walk(map,path[i],path[i-1])
    }
    assert(map.at(s.exit,12.77,s.h).bridge)
  }
  for(const [i,x] of castle.stages.entries()){
    lights.sky.material.uniforms.stage.value=i+1
    castle.update(new T.Vector3(x,1.6,0))
  }
  scene.traverse(m=>{
    if(m.isInstancedMesh)assert(m.instanceMatrix.array.every(Number.isFinite),map.area.name)
  })
}

const memory=()=>({getItem(k){return this[k]},setItem(k,v){this[k]=v}})
export {enterCity}
// Reach the lift's upper control, then use its actual matching destination.
export function enterTower(j,id){
  // Geometry/old-lift fixture: previously admitted tower, independent of
  // the new mainline admission tested in check-chapter-two-route.
  j.state.roomExploration.chapterTwoSealRoute.legacyTowerMask|=id===10?1:2
  const top=id===10?8:7
  const lift=j.area(top).ports.find(p=>p.to===id)
  const bottom=j.area(id).ports.find(p=>p.to===top)
  assert(j.travel(top,point(lift.cell),0).ok)
  if(!j.passage())assert(j.interact().cut)
  assert.equal(j.passage()?.to,id)
  assert(j.travel(id,point(bottom.cell),0).ok)
  assert.equal(j.passage()?.to,top)
}
function avenue(newRun,slot){
  const store=memory(),j=newRun(16,store),m=j.area(1)
  enterCity(j)
  assert.deepEqual([m.zones.size,m.tiles.size,m.arches.length,m.steps.length],[338,1483,391,72])
  const diagram=avenueSurvey(m,0,(en,zh)=>zh)
  assert.equal((diagram.match(/<path data-focus=/g)||[]).length,m.zones.size)
  const {seals,mirrors,ladders}=m.avenuePlan
  const cell=id=>m.zones.get(id).center
  const enter=t=>assert(j.enter(point(t),0)?.ok,'enter '+t.id)
  const cross=(run,to,t)=>assert(run.travel(to,point(t),0).ok,'cross '+to+'/'+t.id)
  const reload=()=>{
    const resumed=newRun(82,store)
    assert(resumed.saved&&!resumed.error)
    const p=resumed.begin()
    resumed.enter(p,p.yaw)
    return resumed
  }
  assert(!j.travel(1,point(cell(43)),0).ok)
  function follow(start,end){
    const tree=wallDirections(m,end),path=[start.id]
    for(let t=start;t!==end;){
      const next=tree.get(t).to
      walk(m,point(t),point(next))
      if(next.id!==path.at(-1))path.push(next.id)
      t=next
    }
    return path
  }
  // Preserve the original avenues' exact old routes and latch distances
  // independently of the three new apertures; the new directed routes have
  // their own integrated check. This override is a geometry-only fixture.
  const actualRouteBlock=m.routeBlocked
  m.routeBlocked=(a,b)=>m.routeBars.some(g=>g.width!==7.6&&(g.from===a&&g.to===b||g.to===a&&g.from===b))
  assert.deepEqual(follow(cell(0),cell(43)),procession)
  assert.equal(wallDirections(m,cell(44)).get(cell(0)).steps,25)
  assert.deepEqual(follow(cell(0),seals[0].trigger),[0,56,4,14,54,10,11])
  for(const [i,g] of seals.slice(0,2).entries()){
    assert.equal(wallDirections(m,g.trigger).get(cell(0)).steps,[16,14][i])
    assert.equal(wallDirections(m,cell(44)).get(g.trigger).steps,11)
    g.open=true
    assert.equal(wallDirections(m,cell(44)).get(cell(0)).steps,21)
    assert.deepEqual(follow(cell(0),cell(44)),[0,56,48,52,g.a,34,2,5,58,44])
    g.open=false
  }
  m.routeBlocked=actualRouteBlock
  enter(cell(68))
  assert(!j.passage()&&!j.travel(0,point(j.area(0).curtain.postern.trigger),0).ok)
  for(const g of seals){
    if(g.back.id===52)assert.equal(wallDirections(m,cell(34)).get(g.trigger).steps,4)
    else assert(g.back.zone.shrine&&wallDirections(m,g.back).get(g.back.zone.shrine).steps<=2)
    enter(g.back)
    assert(!g.open&&!j.prompt().includes('门闩'))
    enter(g.trigger)
    assert(j.interact().cut&&g.open)
    walk(m,point(g.trigger),point(g.back))
    walk(m,point(g.back),point(g.trigger))
    assert.equal(wallDirections(m,g.back).get(g.trigger).steps,1)
    assert(reload().area(1).avenuePlan.seals.find(h=>h.bit===g.bit).open)
  }
  // Even with both shortcuts open, no lane crosses the parapet.
  for(const t of m.zones.get(52).cells.slice(-3)){
    const p=point(t)
    m.walk(p,0,-span)
    assert.equal(m.at(p.x,p.z,p.y),t)
  }
  for(const {origin,landing,lock,high,area:id,ladder:g} of mirrors){
    const rear=j.area(id),post=rear.avenuePost
    assert.equal(post.returnCell.h,g.trigger.h)
    enter(g.foot)
    assert.equal(j.prompt(),'开启宝箱')
    assert(j.interact().ok&&!j.interact().ok&&!g.open)
    assert(!j.travel(1,point(g.trigger),0).ok&&!j.travel(1,point(high),0).ok)
    assert(!j.travel(1,point(landing),0).ok)
    enter(origin)
    assert(j.passage().end===landing)
    cross(j,1,landing)
    assert(j.passage().end===origin&&!post.open)
    assert(!j.travel(1,point(lock),0).ok)
    enter(lock)
    assert(!j.interact().ok&&!j.passage())
    for(const run of [j,reload()]){
      assert(!run.travel(id,point(post.trigger),0).ok)
      assert(!run.travel(id,point(post.returnCell),0).ok)
      assert(!run.travel(1,point(cell(0)),0).ok)
    }
    enter(landing)
    cross(j,1,origin)
    enterTower(j,id)
    enter(post.trigger)
    assert(!j.passage()&&j.interact().cut&&post.open&&!g.open)
    cross(j,1,lock)
    cross(j,id,post.trigger)
    enter(post.returnCell)
    assert(j.passage().end===high)
    cross(j,1,high)
    assert(j.passage().end===post.returnCell)
    enter(g.trigger)
    const back=j.area(0).curtain.ladders.find(l=>l.trigger.x===g.trigger.x)
    assert(j.passage().high&&j.passage().dest===back.trigger.id)
    const other=j.area(0).curtain.ladders.find(l=>l!==back)
    if(!other.open)assert(!j.travel(0,point(other.trigger),0).ok)
    cross(j,0,back.trigger)
    assert(!back.open&&!g.open&&j.passage().dest===g.trigger.id)
    assert(j.interact().cut&&back.open&&!g.open)
    assert.equal(reload().interact().ladder.id,back.foot.id)
    enter(back.foot)
    if(j.prompt()==='开启宝箱')assert(j.interact().ok)
    assert(j.interact().ladder===back.trigger)
    enter(back.trigger)
    cross(j,1,g.trigger)
    assert(j.interact().cut&&g.open)
    assert(j.interact().ladder===g.foot)
    enter(g.foot)
    assert(j.interact().ladder===g.trigger)
    assert.equal(reload().state.roomExploration.avenueGates,j.state.roomExploration.avenueGates)
  }
  assert.equal(j.state.roomExploration.avenueGates,1023)
  assert([...ladders,...mirrors].every(g=>g.open))
  // The centre stripe must play both opening cues. The eleven side
  // inscriptions are readable, and pay only once even after resuming.
  for(const [id,n] of [[56,3],[48,4]]){
    enter(m.zones.get(id).cells[n-1])
    assert.equal(j.state.worldState.receipts['wing_1_'+id].status,'done')
  }
  for(const id of [30,40,116,135,157,172,216,244,258,278,310]){
    enter(cell(id))
    const note=j.interact()
    assert(note.event?.kind==='inscription'&&note.loot.gold>0&&j.record().rewardClaimed)
    assert(!reload().interact().ok)
  }
  for(const lane of [4,5,6]){
    const run=newRun(782347,null)
    enterCity(run)
    const column=n=>run.map.zones.get(52).cells[n-1]
    assert(run.enter(point(column(lane)),0).ok&&run.state.battle)
    for(let i=0;i<105&&run.state.battle;i++)assert(run.dispatch({type:'auto'}).ok)
    assert.equal(run.receipt?.outcome,'win')
    run.leave()
    assert(run.enter(point(column(lane===6?4:lane+1)),0).ok&&!run.state.battle)
  }
  // An old tower layout must not load, grant progress or rewrite either slot.
  enter(m.zones.get(67).shrine)
  const rest=j.interact()
  assert(rest.rest&&rest.prayer)
  const current=store[slot],raw=JSON.parse(current)
  delete raw.avenueRevision
  raw.place.x=9999
  raw.state.lv=24
  store[slot]=JSON.stringify(raw)
  const before=store[slot],backup=store[slot+'.backup'],blocked=newRun(82,store)
  assert(blocked.incompatible&&!blocked.saved)
  assert.deepEqual(blocked.place,birth)
  assert.equal(blocked.state.lv,1)
  assert.equal(store[slot],before)
  assert.equal(store[slot+'.backup'],backup)
  store[slot]=current
  assert.deepEqual(reload().place,JSON.parse(current).place)
}
function checkpoint(newRun){
  const store=memory(),j=newRun(16,store)
  enterCity(j)
  function visit(area,kind){
    const z=[...j.area(area).zones.values()].find(z=>z.type===kind)
    assert(j.travel(area,point(z.center||z.cells[0]),.38).ok)
    assert(j.interact().ok)
  }
  const [west,east]=j.map.avenuePlan.seals
  assert(j.enter(point(west.trigger),0).ok&&j.interact().cut)
  visit(5,'休息')
  const anchor={...j.place}
  assert(j.travel(1,point(west.trigger),0).ok)
  assert(j.enter(point(east.trigger),0).ok&&j.interact().cut)
  visit(7,'主Boss')
  j.state.hp=1
  for(let i=0;i<12&&j.state.battle;i++){
    j.state.battle.heat=100
    assert(j.dispatch({type:'endTurn'}).ok)
  }
  assert(j.state.gameOver)
  const after=newRun(16,store)
  after.begin()
  assert.equal(after.receipt.outcome,'lose')
  assert.deepEqual(after.leave(),anchor)
  for(const run of [after,newRun(16,store)]){
    assert.deepEqual(run.area(1).avenuePlan.seals.map(g=>g.open),[true,false,false,false,false,false])
    assert.equal(run.state.zone,5)
    assert.equal(run.map.area.id,5)
    assert(run.state.hp>0&&!run.state.gameOver)
    assert.equal(run.map.at(anchor.x,anchor.z,anchor.y).id,run.state.node)
  }
}

function checkSurvey(newRun,id,rest,guard){
  const store=memory(),run=newRun(16,store)
  enterCity(run)
  if(id===2)run.state.roomExploration.chapterTwoSealRoute.legacyChapel=true
  const hall=run.area(id)
  if(id===10||id===11)enterTower(run,id)
  const visit=n=>assert((run.map===hall?run.enter(point(hall.zones.get(n).center),0):run.travel(id,point(hall.zones.get(n).center),0)).ok)
  visit(rest)
  assert(run.interact().rest)
  const anchor={...run.place}
  for(const g of hall.survey.devices){
    assert(run.enter(point(g.trigger),0).ok)
    assert(run.interact().cut&&g.open)
  }
  const resumed=newRun(16,store)
  resumed.begin()
  assert(resumed.map.survey.devices.every(g=>g.open))
  const encounter=(j,n)=>{
    assert(j.enter(point(j.map.zones.get(guard).center),0).ok)
    if(!j.state.battle)assert(j.interact().ok)
    assert.equal(j.state.battle.enemies.length,n)
    assert.equal(j.state.battle.zone,id)
  }
  encounter(resumed,1)
  resumed.state.hp=1
  for(let i=0;resumed.state.battle&&i<16;i++){
    resumed.state.battle.heat=100
    assert(resumed.dispatch({type:'endTurn'}).ok)
  }
  assert(resumed.state.gameOver)
  const retry=newRun(16,store)
  retry.begin()
  assert.deepEqual(retry.leave(),anchor)
  assert(retry.map.survey.devices.every(g=>!g.open))
  encounter(retry,2)
}

function checkDistrictFixtures(newRun,world,slot,G){
  const trip=newRun(16,null),kit=solidKit(JSON.parse(fs.readFileSync('dist/sculta.json')))
  // Full-district geometry sweep models a legacy all-card atlas that could
  // already inspect the old chapel/lord routes, not the new story sequence.
  // New campaign navigation (including every closed route gate) is tested separately.
  trip.state.roomExploration.chapterTwoSealRoute.legacyChapel=true
  let doors=0,rooms=0,tiles=0,links=0,stops=0,royalDoors=0
  for(const z of districtOrder){
    const map=trip.area(z.id)
    assert.equal(map.lift.stops.length,0)
    assert.equal(map.tiles.size,[...map.zones.values()].reduce((sum,r)=>sum+r.cells.length,0))
    for(const s of map.lift.stops)assert([...map.zones.values()].some(r=>r.level===s.level))
    explore(map,kit)
    for(const p of map.ports){
      const back=trip.area(p.to).ports.find(q=>q.to===z.id&&q.room===p.dest&&q.dest===p.room)
      assert(back?.cell&&Number.isFinite(back.yaw))
      if(z.id&&p.to){
        const dx=back.cell.x-p.cell.x,dz=back.cell.z-p.cell.z
        if(p.cell.h!==back.cell.h){
          assert([[8,10],[7,11]].some(pair=>pair.includes(z.id)&&pair.includes(p.to)))
          assert(Math.hypot(dx,dz)<.01)
        }else{
          assert(Math.hypot(dx-span*p.nx,dz-span*p.nz)<.01,z.name+' gate '+p.room)
          assert(Math.cos(p.yaw-back.yaw)<-.9999)
        }
      }
      if(map.vintage&&p.to===0){
        assert(Math.abs(p.cell.x-back.cell.x)<.01&&Math.abs(p.cell.h-back.cell.h)<.01)
        assert(Math.abs(back.cell.z+wallOffset-p.cell.z-span)<.01)
        assert(Math.cos(p.yaw-back.yaw)<-.9999)
      }
      links++
    }
    if(!z.id){
      royalDoors=map.arches.filter(e=>[e.cell,e.other].every(t=>t.id>=750&&t.id<870)).length
      assert.equal(royalDoors,map.curtain.ruins?69:141)
    }
    doors+=map.arches.length;tiles+=map.tiles.size;rooms+=map.zones.size;stops+=map.lift.stops.length
    if(!z.id)continue
    const posts=[...map.zones.values()].map(room=>trip.patrol(z.id,room)).filter(Boolean)
    assert(posts.length>0,'each district still has a fixed encounter')
    if(map.vintage){
      // The fast cold survey outline must preserve the exact SVG command order,
      // including stairs, disconnected footprints and touching corners.
      const outlines=area=>new Map([...cellarDiagram(area,0).matchAll(/<path data-focus="(\d+)" fill="[^"]+" d="([^"]+)"/g)].map(([,id,path])=>[Number(id),path]))
      const shapes=outlines(map)
      assert.equal(shapes.size,map.zones.size,'cellar SVG contains every room')
      for(const z of map.zones.values())assert.equal(shapes.get(z.id),roomPath(z),'cellar outline '+z.id)
      const first=map.zones.values().next().value
      const synthetic=points=>{
        const z={...first,cells:points.map(([u,v])=>({u,v}))}
        const zones=new Map([[z.id,z]])
        assert.equal(outlines({...map,zones}).get(z.id),roomPath(z),'cellar outline fallback/hole')
      }
      synthetic([[0,0],[1,1],[2,1],[1,2],[2,3],[3,2],[3,3]])
      synthetic([[0,0],[1,0],[2,0],[0,1],[2,1],[0,2],[1,2],[2,2]])
      synthetic([[0,0],[0,0],[1,0]])
      synthetic([[0,0],[7000,0]])
      const run=newRun(16,null)
      enterCity(run)
      const water=run.area(5).ports.find(p=>p.to===9)
      assert(run.travel(5,point(water.cell),0).ok)
      assert(!run.passage()&&!run.travel(9,point(map.ports[1].cell),0).ok)
      continue
    }
    const p=posts[0]
    const test=newRun(3876,null)
    enterCity(test)
    if(z.id===2)test.state.roomExploration.chapterTwoSealRoute.legacyChapel=true
    if(z.id===10||z.id===11)enterTower(test,z.id)
    assert((test.map.area.id===z.id?test.enter(point(p),0):test.travel(z.id,point(p),0)).ok)
    const enemies=test.state.battle.enemies
    assert.equal(enemies[0].monsterId,test.sentryId(p))
    assert(enemies.every(e=>e.kind==='boss'&&castellans[e.monsterId].zone===G.areaTier(z.id)))
  }
  const insideObservatory=t=>t.id>=870&&t.id<990
  const east=trip.area(0),bays=[...east.zones.values()].filter(insideObservatory)
  const eastArches=east.arches.filter(e=>insideObservatory(e.cell)&&insideObservatory(e.other)).length
  if(east.curtain.ruins)assert(bays.length<=120*.6,'at least 40% of the observatory must be destroyed')
  else assert.deepEqual([bays.length,eastArches],[120,145])
  // Stair 90 now reaches the two remaining landings via three extra bays.
  const fallen=east.curtain.ruins?1:0
  // The replacement exits into 930 and 910 leave two fewer outside links.
  const missingExit=[879,912].filter(id=>!east.zones.has(id)).length
  assert.deepEqual([rooms-bays.length,tiles-bays.reduce((n,z)=>n+z.cells.length,0),doors-eastArches-royalDoors+missingExit,links,stops],
    [2142-120-51*fallen,105835-349+(3-202)*fallen,2939-140-152,38,0])
  {
  const explorer=newRun(326,null),found=new Set()
  enterCity(explorer)
  Object.assign(explorer.state.roomExploration.chapterTwoSealRoute,{legacyChapel:true,legacyTowerMask:3})
  for(const {id} of world.zones)for(const z of explorer.area(id).zones.values()){
    if(!z.name.includes('藏兵室「'))continue
    const last=z.center||z.cells.reduce((a,c)=>c.cell>a.cell?c:a)
    if(z.outpost){
      const {origin,landing}=z.outpost
      assert(explorer.enter(point(origin),0).ok)
      assert(explorer.travel(1,point(landing),0).ok)
    }
    assert((explorer.map.area.id===id?explorer.enter(point(last),0):explorer.travel(id,point(last),0)).ok)
    assert.equal(explorer.prompt(),'开启宝箱',z.name)
    const item=explorer.interact().loot.items[0]
    assert(item?.slot==='weapon'&&z.name.includes('「'+item.name+'」'),z.name)
    assert.equal(item.templateId,explorer.current().vault)
    assert(!explorer.prompt())
    found.add(item.templateId)
    if(z.outpost){
      const {origin,landing}=z.outpost
      assert(explorer.enter(point(landing),0).ok)
      assert(explorer.travel(1,point(origin),0).ok)
    }
  }
  assert.equal(found.size,38)
  }
  const art=JSON.parse(fs.readFileSync('artwork.json')),files=art.castleBosses.portraits
  assert.equal(new Set(Object.values(files).map(f=>f.sourceSha256)).size,96)
  for(const id of Object.keys(castellans)){
    const path='dist/art/'+id+'.webp'
    assert.equal(art.localArt[path],undefined)
    assert.equal(createHash('sha256').update(fs.readFileSync(path)).digest('hex'),files[path].sha256)
    assert(G.MONSTERS[id].bossRules)
  }
  checkSurvey(newRun,2,0,50)
  checkSurvey(newRun,10,15,3)
  for(const {id} of districtOrder.slice(5)){
    const hall=trip.area(id),guard=hall.survey.plan.guard
    const rest=[...hall.zones.values()].find(z=>z.type==='休息'&&!hall.survey.devices.some(g=>g.trigger===z.center))
    checkSurvey(newRun,id,rest.id,guard.room)
  }
  return {rooms,tiles,doors,links,stops}
}
export function checkCastle(newRun,world,slot,G){
  const totals=checkDistrictFixtures(newRun,world,slot,G)
  const save=memory(),ride=newRun(16,save)
  enterCity(ride)
  ride.state.roomExploration.chapterTwoSealRoute.legacyTowerMask=3
  const dock=(a,b)=>ride.area(a).ports.find(p=>p.to===b)
  const land=(a,b)=>assert(ride.travel(a,point(dock(a,b).cell),0).ok)
  assert(!ride.travel(10,point(dock(10,8).cell),0).ok)
  land(8,6)
  assert.equal(ride.passage()?.to,6)
  land(8,10)
  assert(!ride.passage()&&ride.interact().cut)
  assert.equal(ride.passage()?.to,10)
  land(10,8)
  assert.equal(ride.passage()?.to,8)
  const loaded=newRun(16,save)
  loaded.enter(loaded.begin(),0)
  assert(loaded.map.keep.liftOpen&&loaded.passage()?.to===8)
  assert(!ride.travel(11,point(dock(11,7).cell),0).ok)
  land(7,11)
  assert(!ride.passage()&&ride.interact().cut)
  land(11,7)
  assert.equal(ride.passage()?.to,7)
  const both=newRun(16,save)
  both.enter(both.begin(),0)
  assert.equal(both.passage()?.to,7)
  for(const id of [7,8,10,11])assert(both.area(id).survey.liftOpen)
  checkWall(newRun,walk)
  avenue(newRun,slot)
  checkpoint(newRun)
  console.log(totals)
  if(process.argv.includes('--tour'))campaign(newRun,world,slot)
}

// Sweep rewards and encounters via actual cell entry in first-visit districts.
// Keep map travel for discovered rooms and auto turns with unmodified stats.
function campaign(newRun,world,slot){
  let count=0,largest=0
  const store=memory()
  store.setItem=function(k,v){this[k]=v;largest=Math.max(largest,v.length*2)}
  const j=newRun(782347,store),s=j.state,seen=new Set()
  beginWalk(j)
  enterCity(j)
  // This district-order sweep visits the Chapel before either tower. Use the
  // pre-seal atlas here, as in checkDistrictFixtures. Fresh admission has its own route test.
  s.roomExploration.chapterTwoSealRoute.legacyChapel=true
  function win(){
    const b=s.battle
    assert.equal(b.zone,s.zone,'Battle credited to the wrong district')
    for(let turn=0;s.battle&&turn<105;turn++){
      for(const e of b.enemies){
        if(e.reflectionOf){assert(e.kind==='reflection'&&e.actionCount===0);continue}
        seen.add(e.monsterId)
        assert(b.monsterData[e.monsterId].bossRules&&['boss','hidden'].includes(e.kind))
      }
      const r=j.dispatch({type:'auto'})
      assert(r.ok,r.reason)
    }
    assert.equal(j.receipt?.outcome,'win',s.zone+'/'+s.node+' '+b.name)
    count++;j.leave()
  }
  function go(id,t){
    const first=j.map.area.id===id&&(!s.roomExploration.rooms[id+':'+t.id]?.visited[t.cell]||t.zone.champion&&!j.clearedBoss(t))
    const result=first?j.enter(point(t),0):j.travel(id,point(t),0)
    assert(result.ok,id+"/"+t.id+" "+result.reason)
    if(s.battle)win()
    if(j.map.avenuePlan?.seals.some(g=>g.trigger===t&&!g.open))assert(j.interact().cut)
    if(['开启宝箱','调查'].includes(j.prompt())){
      const r=j.interact()
      assert(r.ok,r.reason)
      if(s.battle)win()
    }
    if(/祈祷|休息并存档/.test(j.prompt())&&s.checkpoint.node!==s.node)assert(j.interact().rest)
  }
  for(const {id} of [...world.zones,{id:10},{id:11},{id:12},{id:9}]){
    const map=j.area(id)
    if(id===9){
      const w=j.area(0).curtain
      go(0,w.sluice.trigger)
      assert(j.interact().ok&&j.passage().to===9)
      go(id,map.ports[0].cell)
      for(const g of map.vintage.devices){
        assert(j.enter(point(g.trigger),0)?.ok)
        if(s.battle){win();j.enter(point(g.trigger),0)}
        assert(j.interact().cut)
      }
      // The cellar never allows first visits via map travel.
      for(const t of map.tiles.values()){
        j.enter(point(t),0)
        if(s.battle)win()
        if(['开启宝箱','向圣像祈祷 · 存档'].includes(j.prompt())&&s.checkpoint.node!==t.id)assert(j.interact().ok)
      }
      const outpost=map.zones.get(s.node).outpost
      if(outpost){
        assert(j.enter(point(outpost.landing),0)?.ok)
        go(id,outpost.origin)
      }
    }
    if(!id){
      const w=map.curtain
      go(0,w.gate.trigger)
      assert(j.enter(point(w.postern.trigger),0).ok)
      assert(j.interact().cut)
      go(0,w.tree.trigger)
      assert(j.interact().cut&&w.tree.open)
      for(const g of w.mirrors){
        go(0,g.origin)
        go(0,g.landing)
        for(const t of map.tiles.values())if(t.zone.outpost===g){
          j.enter(point(t),0)
          if(['开启宝箱'].includes(j.prompt()))assert(j.interact().ok)
        }
        j.enter(point(g.landing),0)
        go(0,g.origin)
      }
    }
    if(id===1){
      go(0,j.area(0).curtain.gate.trigger)
      // Visit the formation and the east wing before the Rider.
      for(const room of [0,56,48,52,...procession.slice(2)])for(const t of map.zones.get(room).cells)if(!t.x||t.zone.district){
        go(1,t)
        if(room===44&&!s.bosses['1:44']){
          assert(j.interact().ok)
          win()
        }
      }
      for(const post of map.avenuePlan.mirrors){
        go(1,post.origin)
        go(1,post.landing)
        for(const t of map.tiles.values())if(t.zone.outpost===post&&t!==post.landing)go(1,t)
        go(1,post.landing)
        go(1,post.origin)
      }
    }
    if(id===10||id===11){
      enterTower(j,id)
      const post=map.avenuePost
      go(id,post.returnCell)
      go(1,post.high)
      go(1,post.ladder.trigger)
      assert(j.interact().cut)
      go(1,post.high)
      go(id,post.returnCell)
    }
    if(id!==9)for(const t of map.tiles.values()){
      if(t.zone.type.includes('Boss')||t.zone.outpost)continue
      if(j.depthReason(id,t)||t.mirror?.high||t.rear?.ladder&&t===t.rear.trigger||t.returnMirror||
        (map.curtain||map.avenuePlan||map.chapel)?.ladders.some(g=>g.trigger===t&&!g.ruin)){
        assert(j.travelReason(id,point(t)))
        continue
      }
      go(id,t)
    }
    // Map hops cannot sample a roaming roster. Walk sampled distances in a
    // district gallery until the original ten enemy/droptable IDs are seen.
    const eligible=[...map.tiles.values()].find(t=>{
      if(t.tower||t.step||!['通道','战斗'].includes(t.zone.type)||j.patrol(id,t.zone))return false
      const r=j.travel(id,point(t),0)
      return r.ok&&!s.battle&&j.risk!=='safe'
    })
    assert(eligible,'no roaming gallery in '+id)
    const pool=Array.from({length:10},(_,n)=>globalThis.SoulGame.court.patrolId(id,eligible.id,eligible.cell,n))
    for(let cycle=0;cycle<160&&pool.some(key=>!seen.has(key));cycle++){
      const p=point(eligible);j.enter(p,0)
      for(let i=0;i<23&&!s.battle;i++)j.walkRisk(p,0,7.6)
      assert(s.battle?.encounterContext.roaming);win()
    }
    assert(pool.every(key=>seen.has(key)),'missing roaming enemy in '+id)
    // Optional wings are authored in geographic order. The trial sequence
    // still follows its stage numbers, even when the hall is visible early.
    const bosses=[...map.zones.values()].filter(r=>r.type.includes('Boss'))
    if(!id)bosses.sort((a,b)=>a.id-b.id)
    for(const room of bosses){
      if(id===1&&room.id===44)continue
      if(id===1){
        const t=map.zones.get(({45:9,46:255,47:39})[room.id]).shrine
        go(id,t)
        // Use equipment actually acquired on the route, before the rite.
        assert(j.dispatch({type:'autoBuild'}).ok)
        assert(j.interact().rest)
      }
      go(id,room.cells[0])
      const r=j.interact()
      assert(r.ok,r.reason)
      win()
    }
    j.save()
    const next=newRun(16,{...store})
    assert(largest<5*1024*1024,'Save exceeds a 5 MiB storage budget '+largest)
    assert.equal(next.state.zone,id)
    assert.equal(next.state.node,s.node)
    assert(!next.error)
    for(const key in s.roomExploration.rooms){
      const before=s.roomExploration.rooms[key],after=next.state.roomExploration.rooms[key]
      assert.equal(JSON.stringify(after.visited),JSON.stringify(before.visited),key+' visited')
      assert.equal(JSON.stringify(after.events),JSON.stringify(before.events),key+' rolls')
      assert.equal(JSON.stringify(after.last),JSON.stringify(before.last),key+' last event')
    }
    console.log(map.area.name,'level',s.lv,'battles',count,'save length',store[slot].length)
  }
  console.log('Largest save',largest,'bytes')
  assert(seen.has('secret_8_3')&&s.bestiary.secret_8_3.kills)
  assert.deepEqual([seen.size,Object.keys(s.bosses).length,Object.keys(s.trials).length],[129,9,9])
}
