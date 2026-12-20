import {districtOrder} from './dist/regions.js'
import {checkWall} from './check-wall.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import * as T from './dist/vendor/three.js'
import {buildCastle} from './dist/castle.js'
import {span} from './dist/area.js'
import {avenueSurvey} from './dist/avenue-map.js'
import {wallOffset,wallViews,wallDirections} from './dist/outer-wall-plan.js'
import {halls,impactTime,towerSite} from './dist/avenue-plan.js'
import {lighting} from './dist/light.js'
import {liftCar} from './dist/lift.js'
import {solidKit} from './dist/geometry.js'
import {castellans} from './dist/rules/castellans.js'

function walk(map,start,end,arrive){
  const p={...start},dx=end.x-start.x,dz=end.z-start.z
  const steps=Math.ceil(Math.hypot(dx,dz)/.09)
  for(let i=0;i<steps;i++){
    map.walk(p,dx/steps,dz/steps)
    arrive?.(p)
  }
  assert(Math.hypot(p.x-end.x,p.z-end.z,p.y-end.y)<.04,
    map.area.name+' blocked between '+[start.x,start.z,start.y]+' and '+[end.x,end.z,end.y])
}
const point=t=>({x:t.x,y:t.h,z:t.z})
function walkRooms(map){
  const entrance=map.area.id===1?map.ports[0].cell:map.zones.get(0).cells[0]
  const reached=new Map([[entrance,0]]),queue=[entrance]
  for(const t of queue){
    if(map.survey){
      for(const {to} of t.links){
        walk(map,point(t),point(to))
        if(!reached.has(to)){reached.set(to,reached.get(t)+1);queue.push(to)}
      }
      continue
    }
    for(const [dx,dz] of [[span,0],[-span,0],[0,span],[0,-span]]){
      const dest=map.at(t.x+dx,t.z+dz,t.h)
      if(!dest||dest.bridgeGate&&!dest.bridgeGate.open||dest.flood&&!dest.flood.open)continue
      // Ground-level outdoor rooms share the entire frontage, including lanes beside the door marker.
      const broad=map.area.id===1&&!t.h&&!dest.h&&!halls.has(t.id)&&!halls.has(dest.id)
      const matches=(a,b)=>a===b||broad&&a.id===b.id
      if(dest.id!==t.id&&!map.arches.some(({cell:a,other:b})=>
        matches(a,t)&&matches(b,dest)||matches(a,dest)&&matches(b,t)))continue
      if(map.curtain&&!map.curtain.hoist.open&&dest.id===512)continue
      walk(map,point(t),point(dest))
      if(!reached.has(dest)){
        reached.set(dest,reached.get(t)+1)
        queue.push(dest)
      }
    }
  }
  if(map.area.id===1&&map.batteries.every(g=>!g.open)){
    // Shortest paths in 7.6 m cells, without room jumps or opened shortcuts.
    assert.deepEqual(Array.from(map.ports,p=>[p.room,reached.get(p.cell)]),[[0,0],[43,42],[20,239],[1,176],[68,21]])
    assert.equal(new Set([...reached.keys()].map(t=>t.h)).size,31)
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
    for(const [id,u,east] of [[232,30,-79],[303,49,-8],[511,66,-22],[410,49,44],[500,63,22],[283,39,0],[494,60,0]]){
      const t=map.zones.get(id).cells.find(t=>t.u===u&&t.v===46+east)
      const from=new T.Vector3(t.x,t.h+1.68,id===494?-451.2:t.z)
      const [name,,x,y,z]=wallViews[id]
      const face=new T.Vector3(x,y,z-wallOffset+(x<0?36.65:x?20.46:0))
      const hit=first(from,face.x,face.y,face.z)
      assert(hit.distanceTo(face)<(x?6:25),id+' blocked sightline to '+name)
      if(x){
        const opposite=towerSite(map.avenue,x>0)
        const ndc=new T.Vector3(opposite.x,opposite.focus,opposite.z-wallOffset).project(camera)
        assert(Math.abs(ndc.x)>1.12,id+' contains both tower faces')
      }
    }
    const threshold=new T.Vector3(0,1.68,map.curtain.gate.trigger.z)
    const rose=()=>first(threshold,0,100.27,-324-wallOffset)
    assert(rose().z> -425,'Gate is missing')
    map.curtain.gate.open=true
    assert(rose().z< -750,'Chapel rose hidden after unlocking the gate')
    map.curtain.gate.open=false
    return
  }
  const gate=new T.Vector3(0,1.68,7.6),terrace=new T.Vector3(-7.6,19.6,-744.8)
  assert(first(gate,0,100.27,-324).z< -320,'Chapel rose hidden')
  const tips=[true,false].map(west=>{
    const {x,z,focus,summit}=towerSite(map,west)
    for(const from of [gate,terrace]){
      // Aim at the actual window or dial, not the centre inside the shaft.
      const face=west?new T.Vector3(x,focus,z+36.65):from===gate?
        new T.Vector3(x,focus,z+20.46):new T.Vector3(x-20.46,focus,z)
      assert(first(from,face.x,face.y,face.z).distanceTo(face)<6,'Tower crown hidden')
    }
    assert(first(gate,x,west?568:377,z).z> -90,'Tower shaft exposed at entry')
    const tip=first(gate,x,summit-7,z)
    assert(Math.abs(tip.y-summit)<12,'Missing finial')
    return Math.atan2(tip.y-gate.y,Math.hypot(tip.x-gate.x,tip.z-gate.z))
  })
  assert(tips[0]-tips[1]>9*Math.PI/180,'Both towers read as the same height at the gate')
}
function explore(map,kit){
  const scene=new T.Scene(),lights=lighting(scene,{})
  const castle=buildCastle(scene,map,kit,lights),lift=!map.survey&&liftCar(scene,map,kit)
  if(map.survey){
    checkViews(map,scene,castle)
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
    if(map.survey.plan)for(let mask=0;mask<128;mask++){
      for(const g of locks)g.open=!!(mask&g.bit)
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
  }
  if(map.curtain){
    checkViews(map,scene,castle)
    assert.equal(walkRooms(map),4918)
    map.curtain.cup.open=map.curtain.hoist.open=true
  }
  if(map.area.id===1){
    checkViews(map,scene,castle)
    assert.equal(walkRooms(map),map.tiles.size-2) // Only the two raised leaves are inaccessible.
    for(const g of map.batteries)g.open=true
  }
  assert.equal(walkRooms(map),map.tiles.size,map.area.name)
  const {stops}=map.lift
  for(const s of stops){
    const player=new T.Vector3(s.x,s.h,s.z),camera=new T.PerspectiveCamera()
    const to=stops[s.level%stops.length]
    const ride=lift.ride(s.level,to.level,player.clone())
    for(let j=0;j<100&&!ride(.08,player,camera);j++)assert(camera.matrixWorld.elements.every(Number.isFinite))
    assert(map.at(player.x,player.z,player.y).landing)
    assert.equal(player.y,to.h)
    castle.update(player)
    if(!map.area.id)continue // The first tower's offset stair routes are exercised in check.mjs.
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
const avenueCell=(map,id,cell)=>point(map.zones.get(id).cells.find(t=>t.cell===cell))
function cut(j,id,cell){
  assert(j.travel(1,avenueCell(j.area(1),id,cell),0).ok)
  assert(j.interact().cut)
}
// Start the other district tests after a real gate operation, with no
// injected stats, progress flags or room skips in the travel implementation.
export function enterCity(j){
  j.begin()
  const {wind,cup,gate}=j.map.curtain
  for(const g of [wind,cup,gate]){
    assert(j.enter(point(g.trigger),0).ok)
    assert(j.interact().ok)
  }
  assert(j.travel(1,point(j.area(1).ports[0].cell),0).ok)
}
function avenue(newRun,slot){
  const store=memory(),j=newRun(16,store),m=j.area(1)
  enterCity(j)
  assert.deepEqual([m.zones.size,m.tiles.size,m.arches.length,m.steps.length],[315,2030,368,190])
  assert.deepEqual(Array.from(m.ports,p=>[p.room,p.to,p.dest,p.cell.u,p.cell.v-46,p.cell.h]),
    [[0,0,8,0,0,0],[43,2,1,42,0,7*4.48],[20,10,0,157,-62,0],[1,11,0,124,50,0],[68,0,534,21,0,-3*4.48]])
  // The postern cannot be opened from the Avenue after a front-door arrival.
  assert(j.travel(1,point(m.ports.find(p=>p.room===68).cell),0).ok)
  assert(!j.passage()&&!j.interact().ok&&!m.postern.open)
  const entrance=m.ports[0].cell
  const bearings=[false,true].map(west=>{
    const {x,z}=towerSite(m,west)
    return Math.atan2(x-entrance.x,entrance.z-z)
  })
  // The tower axes are separated by over 40 degrees at the gate.
  assert(bearings[0]-bearings[1]>40*Math.PI/180)
  for(const t of m.tiles.values())if(t.steps?.length>1)
    assert(!(t.steps.some(g=>g.dx)&&t.steps.some(g=>g.dz)),'No landing in '+t.id)
  const survey=avenueSurvey(m,0,(en,zh)=>zh)
  assert.equal((survey.match(/<path data-focus=/g)||[]).length,m.zones.size)
  for(const [,id] of survey.matchAll(/<g data-focus="(\d+)"/g))assert(m.zones.has(+id))
  for(const [low,high] of [[68,78],[139,131]]){
    const {x,z,h}=m.zones.get(high).cells[0]
    assert.deepEqual([m.at(x,z).id,m.at(x,z,0).id,m.at(x,z,h).id],[low,low,high])
    assert.equal(h,17.92)
    for(const y of [h,m.at(x,z).h]){
      assert(j.travel(1,{x,y,z},.4).ok)
      const loaded=newRun(16,{...store})
      assert.deepEqual(loaded.begin(),{x,y,z,yaw:.4})
      assert.equal(loaded.state.node,y===h?high:low)
    }
  }
  assert.deepEqual(m.batteries.map(g=>[g.room,g.cell,g.bridge]),[[15,1,65],[22,2,66]])
  walk(m,avenueCell(m,0,2),avenueCell(m,43,1))
  for(const x of [-span,span])walk(m,{x,y:0,z:-3*span},{x,y:0,z:-10*span})
  // Walk from the south gate without room jumps. Each waypoint is [east, north].
  const west=[[0,1],[-3,1],[-3,2],[-4,2],[-4,5],[-5,5],[-5,8]]
  const east=[[0,1],[5,1],[5,5],[6,5],[6,8]]
  const ridge=[...west,[-10,8],[-10,21]]
  const keep=[...ridge,[-17,21],[-17,30],[-16,30],[-16,40]]
  const crown=[[-15,86],[-18,86],[-18,96],[-14,96],[-14,112],[-17,112],[-17,135],[-45,135],[-45,131],[-49,131],[-49,133],[-50,133],[-50,135],[-64,135],[-64,145],[-62,145],[-62,157]]
  const brake=[[16,42],[16,61],[10,61],[10,70],[11,70],[11,90],[14,90],[14,100],[15,100],[15,108],[47,108],[47,116],[50,116],[50,124]]
  const crypt=[[-5,10],[0,10],[0,26],[-1,26],[-1,29],[-4,29],[-4,30],[-7,30],[-7,39],[-9,39],[-9,52],[-7,52],[-7,54],[7,54],[7,45],[6,45],[6,38],[7,38],[7,39],[13,39],[13,42]]
  const high=[[-21,40],[-21,57],[-23,57],[-23,63],[-29,63],[-29,70],[-28,70],[-28,71],[-22,71],[-22,77],[-20,77],[-20,78],[-19,78],[-23,78],[-23,79],[-27,79],[-27,85],[-24,85],[-24,86],[-20,86],[-20,91],[-21,91],[-21,92],[-25,92],[-25,99],[-20,99],[-20,96]]
  const lookout=[[-12,96],[-12,97],[-6,97],[-6,98],[7,98],[7,99],[13,99],[13,103],[14,103],[14,107],[17,107],[17,108],[25,108],[25,102],[42,102],[42,108],[47,108],[47,115],[50,115],[50,124]]
  for(const [gate,cutMask,crossing,path] of [
    [2,0,68,[[0,42]]],
    [2,4,68,[...west,[-5,10],[0,10],[0,42]]],
    [2,8,68,[...east,[6,11],[7,11],[6,11],[6,15],[2,15],[2,16],[0,16],[0,42]]],
    [2,4,78,[...ridge,[3,21],[3,29],[0,29],[0,42]]],
    [10,4,131,[...keep,[-21,40],[-21,55],[-11,55],[-11,67],[-15,67],...crown]],
    [10,4,139,[...keep,[-15,40],...crown]],
    [11,0,107,[...east,[10,8],[10,30],[9,30],[9,42],...brake]],
    [11,4,206,[...west,...crypt,...brake]],
    [11,4,262,[...keep,...high,...lookout]]
  ]){
    const run=newRun(782347,null),state=run.state,front=[],seen=new Set(),fought=new Set()
    let from=avenueCell(m,0,2),hits=0
    enterCity(run)
    assert(run.travel(1,from,0).ok)
    for(const [v,u] of path){
      const dest=point(m.at(v*span,(1-u)*span,from.y))
      walk(run.map,from,dest,p=>{
        if(run.enter(p,0)){
          seen.add(state.node)
          if(state.battle){
            if(state.node>=67){
              assert(!fought.has(state.node),'Duplicate sentry '+state.node)
              fought.add(state.node)
            }
            if([48,52].includes(state.node))front.push(state.node)
            for(let t=0;state.battle&&t<105;t++)assert(run.dispatch({type:'auto'}).ok)
            assert.equal(run.receipt?.outcome,'win')
            run.leave()
          }
          if(run.prompt().startsWith('斩断'))assert(run.interact().cut)
          if(run.prompt()==='休息并存档'&&state.checkpoint.node!==state.node)assert(run.interact().rest)
        }
        if(run.barrage(p,.021))hits++
      })
      from=dest
    }
    assert.equal(run.passage()?.to,gate)
    assert(seen.has(crossing),'Missed room '+crossing)
    if(crossing===262)for(const id of [172,192,308])assert(seen.has(id),'Missed room '+id)
    // Following the guarded street and taking the adjacent roof must
    // differ even if both paths enter the same guardhouse.
    if(gate===2)assert.equal(fought.has(69),crossing===68)
    if(gate===10)assert.equal(fought.has(138),crossing===139)
    if(gate===11){
      assert(seen.has(302))
      assert.equal(fought.has(235),crossing!==262)
      assert.equal(fought.has(302),crossing!==262)
      assert(fought.has(239))
    }
    for(const id of fought)assert(!run.patrol(1,run.map.zones.get(id)))
    assert.deepEqual(front,gate===2&&!cutMask?[48,52]:[])
    assert.equal(state.roomExploration.avenueGates||0,cutMask)
    assert.equal(hits,gate===2&&!cutMask?2:0)
    const port=run.map.ports.find(p=>p.to===gate),back=run.area(gate).ports.find(q=>q.to===1)
    assert(run.travel(gate,point(back.cell),back.yaw).ok)
    assert.equal(run.passage(),back)
    assert(run.travel(1,point(port.cell),port.yaw).ok&&run.passage()===port)
  }
  const rest=avenueCell(m,34,2),altar=avenueCell(m,12,2)
  assert(j.travel(1,rest,.4).ok&&j.interact().rest&&j.travel(1,altar,.4).ok)
  const copy={...store}
  assert.deepEqual(newRun(16,copy).begin(),{...altar,yaw:.4})
  assert.deepEqual(JSON.parse(copy[slot]).checkpoint,{...rest,yaw:.4})
  for(const port of m.ports.filter(p=>p.to)){
    const gate=point(port.cell)
    assert(j.travel(1,gate,.4).ok)
    assert.deepEqual(newRun(16,{...store}).begin(),{...gate,yaw:.4})
  }
  for(const [i,gun] of m.batteries.entries()){
    const horn=m.shortcuts[i],leaf=point(m.zones.get(gun.bridge).cells.find(t=>t.bridgeGate===gun))
    assert(!m.clear(leaf.x,leaf.z,.29)&&!j.travel(1,leaf,0).ok)
    assert(!m.clear(horn.x,horn.z,.29,1.4))
    const fire=x=>{gun.phase=impactTime-.01;return j.barrage({x,y:0,z:gun.line},.02)}
    const hp=j.state.hp
    assert(!fire(span)&&fire(0))
    assert.equal(j.state.hp,hp-Math.ceil(j.state.maxhp*.1))
    cut(j,gun.room,gun.cell)
    assert(!fire(0)&&m.clear(leaf.x,leaf.z,.29)&&j.travel(1,leaf,0).ok)
    assert(j.travel(1,{...horn.trigger,y:0},0).ok&&j.interact().horn===horn.side)
    const a={x:horn.x-span/2,y:0,z:horn.z},b={...a,x:a.x+span}
    walk(m,a,b);walk(m,b,a)
    const reload=newRun(16,store).area(1)
    assert.deepEqual(reload.batteries.map(g=>g.open),[true,i===1])
    assert.deepEqual(reload.shortcuts.map(g=>g.open),[true,i===1,false,false])
  }
  for(const postern of m.shortcuts.slice(2)){
    const {x,z}=postern
    assert(!m.clear(x,z,.29))
    assert(j.travel(1,{...postern.trigger,y:0},0).ok&&j.interact().horn===1)
    walk(m,{x:x-span/2,y:0,z},{x:x+span/2,y:0,z})
  }
  const controlsStore={...store},controls=newRun(4,controlsStore)
  controls.begin()
  const visit=(id,x,z)=>controls.travel(1,point(m.zones.get(id).cells.find(t=>t.u===z&&t.v===46+x)),0)
  assert(controls.area(1).shortcuts.every(g=>g.open))
  assert(visit(143,-16,79).ok&&!controls.prompt().includes('绞盘'))
  assert(visit(192,-17,79).ok&&controls.interact().winch==='down')
  assert(visit(143,-16,79).ok&&controls.interact().winch==='up')
  const hardware=controls.map.escapement
  const victim={x:87.4,y:0,z:-387.6}
  hardware.phase=1.43
  assert(controls.barrage(victim,.08))
  assert(visit(107,16,57).ok&&controls.interact().cut)
  hardware.phase=1.43
  assert(!controls.barrage(victim,.08))
  const again=newRun(4,controlsStore)
  assert(again.area(1).winch.open&&again.area(1).escapement.open)
  // Each line protects all three lanes. Only disabling its own battery removes a guard.
  for(const [i,room] of [48,52].entries())for(const disabled of [0,1,2,3])for(const lane of [-1,0,1]){
    const run=newRun(782347,null)
    enterCity(run)
    if(disabled&1)cut(run,15,1)
    if(disabled&2)cut(run,22,2)
    assert(run.travel(1,avenueCell(m,room,4+i+lane),0).ok)
    const enemies=Array.from(run.state.battle.enemies,e=>e.monsterId)
    assert.deepEqual(enemies,(i?['mob_1_2','mob_1_6']:['mob_1_9','mob_1_5']).slice(0,disabled&(1<<i)?1:2))
    if(disabled||lane)continue
    for(let n=0;run.state.battle&&n<105;n++)assert(run.dispatch({type:'auto'}).ok)
    assert.equal(run.receipt?.outcome,'win')
    run.leave()
    assert(run.travel(1,avenueCell(m,room,3+i),0).ok&&!run.state.battle)
  }
}
function checkpoint(newRun){
  const store=memory(),j=newRun(16,store)
  enterCity(j)
  function visit(area,kind){
    const z=[...j.area(area).zones.values()].find(z=>z.type===kind)
    assert(j.travel(area,point(z.center||z.cells[0]),.38).ok)
    assert(j.interact().ok)
  }
  cut(j,15,1)
  assert(j.travel(1,avenueCell(j.area(1),49,2),0).ok&&j.interact().horn===1)
  visit(5,'休息')
  const anchor={...j.place}
  cut(j,22,2)
  assert(j.travel(1,avenueCell(j.area(1),54,2),0).ok&&j.interact().horn===-1)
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
    assert.deepEqual(run.area(1).batteries.map(g=>g.open),[true,false])
    assert.deepEqual(run.area(1).shortcuts.map(g=>g.open),[false,true,false,false])
    assert.equal(run.state.zone,5)
    assert.equal(run.map.area.id,5)
    assert(run.state.hp>0&&!run.state.gameOver)
    assert.equal(run.map.at(anchor.x,anchor.z,anchor.y).id,run.state.node)
  }
}

function checkSurvey(newRun,id,rest,guard){
  const store=memory(),run=newRun(16,store)
  enterCity(run)
  const hall=run.area(id)
  const visit=n=>assert(run.travel(id,point(hall.zones.get(n).center),0).ok)
  visit(rest)
  assert(run.interact().rest)
  const anchor={...run.place}
  for(const g of hall.survey.devices){
    assert(run.travel(id,point(g.trigger),0).ok)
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

export function checkCastle(newRun,world,slot,G){
  const trip=newRun(16,null),kit=solidKit(JSON.parse(fs.readFileSync('dist/sculta.json')))
  let doors=0,rooms=0,tiles=0,links=0,stops=0
  for(const z of districtOrder){
    const map=trip.area(z.id)
    assert.equal(map.lift.stops.length,map.survey?0:z.id+4)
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
    doors+=map.arches.length;tiles+=map.tiles.size;rooms+=map.zones.size;stops+=map.lift.stops.length
    if(!z.id)continue
    const posts=[...map.zones.values()].map(room=>trip.patrol(z.id,room)).filter(Boolean)
    assert(posts.length>0,'each district still has a fixed encounter')
    if(map.vintage){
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
    assert(test.travel(z.id,point(p),0).ok)
    const enemies=test.state.battle.enemies
    assert.equal(enemies[0].monsterId,test.sentryId(p))
    assert(enemies.every(e=>e.kind==='boss'&&castellans[e.monsterId].zone===G.areaTier(z.id)))
  }
  assert.deepEqual([rooms,tiles,doors,links,stops],[2043,111676,2778,34,9])
  const explorer=newRun(326,null),found=new Set()
  enterCity(explorer)
  for(const {id} of world.zones)for(const z of explorer.area(id).zones.values()){
    if(!z.name.includes('藏兵室「'))continue
    const last=z.center||z.cells.reduce((a,c)=>c.cell>a.cell?c:a)
    assert(explorer.travel(id,point(last),0).ok)
    assert.equal(explorer.prompt(),'开启宝箱',z.name)
    const item=explorer.interact().loot.items[0]
    assert(item?.slot==='weapon'&&z.name.includes('「'+item.name+'」'),z.name)
    assert.equal(item.templateId,explorer.current().vault)
    assert(!explorer.prompt())
    found.add(item.templateId)
  }
  assert.equal(found.size,35)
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
  const save=memory(),ride=newRun(16,save)
  enterCity(ride)
  const dock=(a,b)=>ride.area(a).ports.find(p=>p.to===b)
  const land=(a,b)=>assert(ride.travel(a,point(dock(a,b).cell),0).ok)
  land(10,8)
  assert(!ride.passage()&&!ride.interact().ok)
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
  land(11,7)
  assert(!ride.passage()&&!ride.interact().ok)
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
  console.log({rooms,tiles,doors,links,stops})
  if(process.argv.includes('--tour'))campaign(newRun,world,slot)
}

// Separate from walking tests. Use the in-game map travel and auto turns, no injected stats.
function campaign(newRun,world,slot){
  let count=0,largest=0
  const store=memory()
  store.setItem=function(k,v){this[k]=v;largest=Math.max(largest,v.length*2)}
  const j=newRun(782347,store),s=j.state,seen=new Set()
  enterCity(j)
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
    const result=j.travel(id,point(t),0)
    assert(result.ok,id+"/"+t.id+" "+result.reason)
    if(s.battle)win()
    if(j.map.batteries.some(g=>g.room===t.id&&g.cell===t.cell))assert(j.interact().cut)
    if(['开启宝箱','调查','触碰祭坛'].includes(j.prompt())){
      const r=j.interact()
      assert(r.ok,r.reason)
      if(s.battle)win()
    }
    if(j.prompt()==='休息并存档'&&s.checkpoint.node!==s.node)assert(j.interact().ok)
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
        if(['开启宝箱','触碰祭坛','休息并存档'].includes(j.prompt())&&s.checkpoint.node!==t.id)assert(j.interact().ok)
      }
    }
    if(!id){
      go(0,map.curtain.hoist.trigger)
      assert(j.interact().ok)
      j.enter(point(map.curtain.postern.trigger),0)
      assert(j.interact().ok)
    }
    if(id!==9)for(const t of map.tiles.values())if(!t.zone.type.includes('Boss'))go(id,t)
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
    for(const room of map.zones.values())if(room.type.includes('Boss')){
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
  assert.deepEqual([seen.size,Object.keys(s.bosses).length,Object.keys(s.trials).length],[127,9,9])
}
