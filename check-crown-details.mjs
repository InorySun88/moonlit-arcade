// Run from the repository root. --survey refreshes the measured room atlas.
import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {createHash} from 'node:crypto'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {cellarDirections} from './dist/cellar-floor.js'
import {height,suites} from './dist/crown-suites.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {patrolLane,patrolPose,touchingGuard} from './dist/field-patrol.js'
import {regions} from './dist/regions.js'

const read=name=>fs.readFileSync('dist/'+name,'utf8')
const context=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(src),context,{filename:src})
globalThis.SoulGame=context.SoulGame
const {createJourney,slot}=await import('./dist/rpg.js')
const {fieldEvents}=await import('./dist/field.js')
const {enterCity}=await import('./check-castle.mjs')
const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const origin=buildMap(JSON.parse(read('area.json')))
const journey=store=>createJourney(JSON.parse(read('rules/world-map.json')),origin,store,16)
const run=journey(storage)
enterCity(run)
const zone=8,map=run.area(zone),rooms=[...map.zones.values()],gates=map.survey.devices
const point=t=>({x:t.x,y:t.h,z:t.z})
const byType=type=>rooms.filter(z=>z.type===type)
const fixtures=rooms.flatMap(z=>z.fixtures)
const spans=rooms.flatMap(z=>z.spans)
const posts=rooms.map(z=>run.patrol(zone,z)).filter(Boolean)
const furnishings=fixtures.filter(b=>!b.original&&b.side==null)
const walls=fixtures.filter(b=>b.side!=null)
assert.equal(rooms.length,121)
assert.equal(map.survey.views.length,rooms.length)
assert.deepEqual(rooms.map(r=>r.id),rooms.map((_,i)=>i))
assert.equal(suites.length,121)
assert.equal(new Set(rooms.map(z=>z.title)).size,121)
assert.equal(map.tiles.size,8994)
assert.equal(map.arches.length,187)
assert.equal(map.steps.length,21)
assert.equal(gates.length,7)
assert.deepEqual(map.ports.map(p=>[p.room,p.to,p.dest]),[[26,6,29],[0,10,1]])
assert.equal(fixtures.filter(b=>b.original).length,289)
assert.equal(furnishings.length,2099)
assert.equal(walls.length,1772)
assert.equal(spans.length,71)
assert.equal(byType('战斗').length,39)
assert.equal(byType('精英').length,8)
assert.equal(posts.length,15)
assert.deepEqual(rooms.filter(z=>z.type.endsWith('Boss')).map(z=>z.id),[42,43,44,45])
for(const z of rooms){
  const group=z.fixtures.filter(b=>!b.original&&b.side==null)
  assert.deepEqual(group.slice(0,6).map(b=>b.model),suites[z.id][4].split(' '),z.name)
  for(const b of [...z.fixtures,...z.spans.flatMap(s=>s.posts)]){
    assert(map.blocks.includes(b)&&!map.clear(b.x,b.z,.29,0,z.h),'pre-mount '+z.id)
    const at=map.at(b.x,b.z,z.h)
    assert(at.zone===z&&!at.step&&map.clear(at.x,at.z,.4,0,z.h),'fallback '+z.id)
    if(b.side!=null){
      assert(at.sides.some(e=>!e.door&&!e.port&&!e.stair&&Math.hypot(e.x-b.x,e.z-b.z)<1.2),'wall '+z.id)
    }else for(const u of [-1,1])for(const v of [-1,1]){
      const t=map.at(b.x+u,b.z+v,z.h)
      assert(t.zone===z&&!t.step,'corner '+z.id)
    }
  }
}
const scene=new T.Scene(),kit=solidKit(JSON.parse(read('sculta.json')))
const castle=buildCastle(scene,map,kit,lighting(scene,{}))
const boxes=map.blocks.map(b=>{
  const rotate=Math.abs(Math.sin(b.angle||0))>.5
  return {...b,w:rotate?b.rz:b.rx,d:rotate?b.rx:b.rz}
})
for(const b of boxes)if(b.model||b.motif)for(const a of boxes){
  if(a===b||a.layer!==b.layer)continue
  assert(Math.abs(a.x-b.x)>=a.w+b.w-.001||Math.abs(a.z-b.z)>=a.d+b.d-.001,
    'overlap '+[b.model||b.motif,b.x,b.z,a.model||a.top,a.x,a.z])
}
console.log('Crown rooms',rooms.length,'original',fixtures.filter(b=>b.original).length,'floor',furnishings.length,
  'wall',walls.length,'spans',spans.length,'floor models',new Set(furnishings.map(b=>b.model)).size)

// Route coverage with each possible state of the seven shortcuts.
for(let mask=0;mask<128;mask++){
  for(const g of gates)g.open=!!(mask&g.bit)
  const reachable=cellarDirections(map.ports[0].cell)
  assert.equal(reachable.size,map.tiles.size,'shortcut mask '+mask)
}
for(const g of gates)g.open=false
for(const t of posts){
  const lane=patrolLane(map,t)
  assert(lane?.length>3.5,'shortened patrol '+t.id)
  for(let k=0;k<33;k++){
    const p=patrolPose(map,t,lane,k/4)
    assert(map.at(p.x,p.z,p.y)===t&&map.clear(p.x,p.z,.32,0,p.y),'patrol '+t.id)
    assert(touchingGuard(map,p,p))
  }
}
for(const withdrawn of [false,true]){
  const trial=journey(null)
  enterCity(trial)
  const m=trial.area(zone),g=m.survey.devices[0]
  if(withdrawn){
    assert(trial.travel(zone,point(g.trigger),0).ok)
    assert(trial.interact().cut)
  }
  const post=trial.patrol(zone,m.zones.get(2))
  assert(trial.travel(zone,point(post),0).fieldPost)
  assert(trial.fieldContact(trial.guardPose(post,0),0,0)?.alert)
  assert(trial.fieldContact(trial.guardPose(post,0),0,.2)?.ok)
  assert.equal(trial.state.battle.enemies.length,withdrawn?1:2)
}
for(const g of gates){
  const {x,h,z}=g.edge
  assert(!map.clear(x,z,.29,0,h),'closed '+g.name)
  assert(run.travel(zone,point(g.trigger),0).ok)
  assert(run.interact().cut&&g.open,'switch '+g.name)
  assert(map.clear(x,z,.29,0,h),'open '+g.name)
}
let links=0,doors=0
for(const c of map.tiles.values()){
  assert(map.clear(c.x,c.z,.48,0,c.h),'cell '+[c.id,c.i,c.j])
  for(const {to} of c.links){
    const p=point(c)
    map.walk(p,to.x-c.x,to.z-c.z)
    assert(Math.hypot(to.x-p.x,to.z-p.z,to.h-p.y)<.01,'walk '+[c.id,c.i,c.j,to.id,to.i,to.j])
    links++
    if(c.id!==to.id)doors++
  }
}
assert.equal(links,31352)
assert.equal(doors,410)
console.log('Walked',links,'directed links including',doors,'door and seam crossings. All 128 lock masks, switches and',posts.length,'patrol lanes passed.')

for(const port of map.ports){
  assert(run.travel(zone,point(port.cell),port.yaw).ok)
  if(port.room===0){
    assert(!run.passage()&&run.interact().cut,'lift')
    assert(map.survey.liftOpen&&run.area(port.to).survey.liftOpen)
  }
  assert(run.passage()===port)
  const destination=run.area(port.to),adjacent=new T.Scene()
  buildCastle(adjacent,destination,kit,lighting(adjacent,{}))
  const twin=destination.ports.find(p=>p.to===zone&&p.dest===port.room&&p.room===port.dest)
  assert(twin&&destination.clear(twin.cell.x,twin.cell.z,.48,0,twin.cell.h),'return landing '+port.to)
  assert(run.travel(port.to,point(twin.cell),twin.yaw).ok)
  const loaded=journey(storage)
  assert(!loaded.error&&loaded.saved&&loaded.state.zone===port.to&&loaded.state.node===port.dest)
  assert(loaded.enter(loaded.begin(),twin.yaw).ok)
  assert.equal(loaded.passage()?.to,zone)
  assert(run.passage()===twin&&run.travel(zone,point(port.cell),port.yaw).ok)
}
assert.equal(byType('宝箱').length,19)
let awards=0
for(const {id,center:t} of byType('宝箱')){
  assert(run.travel(zone,point(t),0).ok)
  assert.equal(run.prompt(),'开启宝箱')
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const stage=new T.Scene(),field=fieldEvents(stage,run,kit,{brocade:new T.Texture()})
    field.update('walk',1,point(t),yaw)
    const gift=stage.children[0],p=gift.position
    assert(gift.visible&&map.at(p.x,p.z,p.y)===t&&map.clear(p.x,p.z,.57,0,p.y),'chest '+id)
    assert(Math.hypot(p.x-t.x,p.z-t.z)>2,'space for chest '+id)
  }
  // The first two vaults have a scripted award and a regular chest event.
  for(let n=0;n<([10,20].includes(id)?2:1);n++){
    assert(run.interact().ok,'reward '+id)
    awards++
  }
  assert(!run.interact().ok,'repeated reward '+id)
}
for(const [type,count,prompt] of [['祭坛',7,''],['休息',9,'休息并存档']]){
  assert.equal(byType(type).length,count)
  for(const {id,center:t} of byType(type)){
    assert(run.travel(zone,point(t),0).ok)
    assert.equal(run.prompt(),prompt,'event '+id)
    const materials=run.state.materials,prayers=run.state.permanent.prayerShrines?.length||0
    assert.equal(run.interact().ok,type==='休息','interact '+id)
    assert.equal(run.state.materials,materials);assert.equal(run.state.permanent.prayerShrines?.length||0,prayers)
  }
}
const restored=journey(storage)
assert(!restored.error&&restored.saved&&restored.state.zone===zone)
assert.equal(restored.state.node,run.state.node)
assert.equal(restored.state.roomExploration.crown,127)
assert(restored.area(zone).survey.liftOpen)
const saved=JSON.parse(storage[slot])
const room=map.zones.get(run.state.node)
for(const b of [room.fixtures[0],room.fixtures.at(-1),room.spans[0].posts[0]]){
  const {x,z,layer:h}=b
  const t=map.at(x,z,h)
  Object.assign(saved.place,{x,z,y:h})
  storage[slot]=JSON.stringify(saved)
  const reloaded=journey(storage)
  assert(!reloaded.error&&reloaded.saved&&reloaded.state.node===room.id)
  assert.equal(reloaded.place.x,t.x)
  assert.equal(reloaded.place.z,t.z)
}
console.log('Both ports, lift,',awards,'chest rewards, 7 altars, 9 rests and old-save recovery passed.')
// Use the uploaded instances as well as the collision grid. A low soffit
// or a misplaced standard could otherwise pass the movement assertions.
const camera=new T.PerspectiveCamera(55,1.6,.12,1960)
const eye=(x,h,z)=>new T.Vector3(x,h+1.68,z)
function firstHit(from,target,far=1960){
  camera.position.copy(from)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  castle.update(from,1.6,camera,from.y-1.68)
  scene.updateMatrixWorld(true)
  const solids=[]
  scene.traverseVisible(o=>{
    if(o.isInstancedMesh&&o.count){
      o.computeBoundingSphere()
      solids.push(o)
    }
  })
  const ray=new T.Raycaster(from,target.clone().sub(from).normalize(),.02,far)
  return ray.intersectObjects(solids,false)[0]?.point
}
function passage(a,b,label){
  const hit=firstHit(a,b,a.distanceTo(b))
  assert(!hit,label+' obstructed at '+hit?.toArray())
}
for(const [i,s] of map.steps.entries()){
  const low=eye(s.x-s.length*s.dx,s.base,s.z-s.length*s.dz)
  const high=eye(s.x,s.h,s.z)
  passage(low,high,'ascent '+i)
  passage(high,low,'descent '+i)
}
for(const {cell:a,other:b} of map.arches){
  passage(eye(a.x,a.h,a.z),eye(b.x,b.h,b.z),'open door '+a.id+'-'+b.id)
}
for(const gate of gates)gate.open=false
map.survey.liftOpen=false
for(const [id,x,y,z,dx=0,dz=0] of [
  [63,357.36,452,-979.4], [118,-471.2,744,-1201.35], [118,-471.32,1006.54,-1237.82],
  [119,149.99,311,-1037,3.26,22.8], [119,-.03,354.03,-1180,3.26],
  [17,-506.12,500.92,-1241.35]
]){
  const t=map.zones.get(id).center,goal=new T.Vector3(x,y,z)
  const from=eye(t.x+dx,t.h,t.z+dz)
  assert(map.clear(from.x,from.z,.29,0,t.h))
  const hit=firstHit(from,goal)
  assert(hit&&hit.distanceTo(goal)<.12,'view '+id+' hit '+hit?.toArray())
}
console.log('Cleared 42 stair sightlines, 187 open doorways and 6 landmark views.')

// Use the game's instancing and culling at both gameplay aspect ratios.
// Count the 3D environment, excluding UI, character and post-processing.
const folder='design/13-crown/'
const views=JSON.parse(fs.readFileSync(folder+'views.json'))
assert.equal(views.length,rooms.length)
function measure(key,ground,checkView=false){
  camera.updateMatrixWorld()
  castle.update(camera.position,.04,camera,ground)
  let triangles=0,batches=0
  const meshes=[]
  scene.traverseVisible(o=>{
    if(!o.isInstancedMesh||!o.count)return
    batches++
    triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
    if(checkView){
      o.computeBoundingSphere()
      meshes.push(o)
    }
  })
  // The side view used to lose the breastplate and chair legs before the
  // plume and backs. Count the actual GPU instances in the east aisle.
  if(key==='42E'){
    const hall=map.zones.get(42),matrix=new T.Matrix4()
    for(const b of hall.fixtures){
      const seat=b.model==='听席'
      if(b.x<hall.center.x||!seat&&b.model!=='兵甲')continue
      let parts=0
      for(const m of meshes)if(m.geometry===(seat?kit.clusteredPier:kit.cuirass)){
        for(let i=0;i<m.count;i++){
          m.getMatrixAt(i,matrix)
          const [x,y,z]=matrix.elements.slice(12,15)
          if(Math.hypot(x-b.x,z-b.z)<2&&Math.abs(y-ground-(seat?0:2.43))<.01)parts++
        }
      }
      assert.equal(parts,seat?8:1,'distant '+b.model+' at '+b.z)
    }
  }
  if(checkView){
    const ray=new T.Raycaster()
    for(const x of [0,-.39,.39,-.68,.68]){
      ray.setFromCamera(new T.Vector2(x,0),camera)
      ray.far=x?5.2:10.25
      assert(!ray.intersectObjects(meshes,false).length,'obstructed '+key+' at '+x)
    }
  }
  assert(batches&&batches<=200&&triangles<=450000,'budget '+[key,batches,triangles])
  return {batches,triangles}
}
for(const aspect of [360/800,1280/760,1.6]){
  let batches=0,triangles=0,frames=0
  const record=({triangles:n,batches:b})=>{batches=Math.max(batches,b);triangles=Math.max(triangles,n);frames++}
  camera.aspect=aspect
  camera.fov=48
  camera.updateProjectionMatrix()
  for(const {id,center:t} of rooms){
    if(aspect!==1.6){
      camera.position.copy(eye(t.x,t.h,t.z))
      for(const [yaw,pitch] of [map.survey.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
        camera.rotation.set(pitch,-yaw,0,'YXZ')
        record(measure([id,aspect,yaw],t.h))
      }
      continue
    }
    const stair=rooms[id].cells.some(t=>t.step)
    assert.equal(Object.keys(views[id]).join(''),stair?'ANESWPUD':'ANESWP')
    for(const [key,pose] of Object.entries(views[id])){
      const [x,y,z,u,v,w,h,fov]=pose
      assert(pose.every(Number.isFinite)&&y>h&&fov>0&&fov<90)
      if(key==='P')continue
      const landing='UD'.includes(key)
      if(!landing){
        const tile=map.at(x,z,h)
        assert(tile.id===id&&!tile.step&&map.clear(x,z,.29,0,h),'position '+id+key)
        if(key!=='A'){
          const d=[z-w,u-x,w-z,x-u]['NESW'.indexOf(key)]
          assert(d/Math.hypot(x-u,z-w)>.88,'bearing '+id+key)
        }
      }
      camera.position.set(x,y,z)
      camera.lookAt(u,v,w)
      camera.fov=fov
      camera.updateProjectionMatrix()
      record(measure(id+key,h,!landing))
    }
  }
  console.log(aspect.toFixed(3),frames,'views, peaks',triangles,'triangles and',batches,'batches.')
  if(aspect===1280/760&&process.argv.includes('--walk')){
    batches=triangles=frames=0
    for(const t of map.tiles.values()){
      camera.position.copy(eye(t.x,t.h,t.z))
      for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
        camera.rotation.set(0,-yaw,0,'YXZ')
        record(measure([t.id,t.i,t.j,yaw],t.h))
      }
    }
    console.log(frames,'tile views, peaks',triangles,'triangles and',batches,'batches.')
  }
}

// Capture the positions from the assembled game, never from the painted
// plates. Coordinates are in 7.6 m bays, east and north positive.
const round=x=>+x.toFixed(3)
const atlas=rooms.map(r=>{
  const {id,level,type,footprint,title,crest,cloth,center:t}=r
  const coord=({x,z})=>[round(t.i+(x-t.x)/7.6),round(t.j+(t.z-z)/7.6)]
  const plates=views[id],watch=posts.find(p=>p.zone===r),gate=gates.find(g=>g.id===id)
  const tour=map.survey.views[id]
  assert(tour.length===2&&tour.every(Number.isFinite))
  const floor=r.cells.filter(b=>!b.step)
  const xs=floor.map(b=>b.x),zs=floor.map(b=>b.z)
  const [x,,z,,,,,,extent]=plates.P
  const mid=a=>(Math.max(...a)+Math.min(...a))*.5
  assert.equal(round(mid(xs)),x)
  assert.equal(round(mid(zs)),z)
  for(const b of floor)
    assert(Math.abs(x-b.x)+3.8<=extent*1.6&&Math.abs(z-b.z)+3.8<=extent)
  const doors=r.cells.flatMap(b=>b.links.filter(e=>e.to.zone!==r).map(({to,gate})=>
    [b.i,b.j,to.i-b.i,to.j-b.j,to.id,gate?.bit||0]))
  const stairs=r.cells.filter(b=>b.step).sort((a,b)=>a.h-b.h)
  if(stairs.length){
    const {x,z,h,dx,dz,base,length}=stairs[0].step
    assert.equal(stairs.length,10)
    for(const [pose,u,v,y] of [[plates.U,x-length*dx,z-length*dz,base],[plates.D,x,z,h]]){
      assert(Math.hypot(pose[0]-u,pose[2]-v)<2&&Math.abs(pose[6]-y)<.01,'landing '+id)
      assert(map.clear(pose[0],pose[2],.29,0,y))
    }
  }
  return {id,name:map.survey.plan.sites[id].name,level,type,title,crest,cloth,outdoor:height(r)===0,tour,
    axis:suites[id][3],center:[t.i,t.j],footprint,plan:[...coord({x,z}),round(extent/7.6)],
    doors,stairs:stairs.map(b=>[b.i,b.j,b.level]),
    ports:map.ports.filter(p=>p.room===id).map(p=>[p.cell.i,p.cell.j,p.nx,-p.nz,regions[p.to].name,p.dest]),
    trigger:gate&&[gate.trigger.i,gate.trigger.j,gate.name,gate.bit],watch:watch&&[watch.i,watch.j],
    spans:r.spans.map(s=>[s.motif,...s.posts.flatMap(coord)]),
    fixtures:r.fixtures.map(b=>[...coord(b),Math.round(b.angle*2/Math.PI),b.rx,b.rz,b.model,b.side??-1,+b.original]),
    cameras:[...'ANESW'].map(key=>{
      const [x,,z,u,,w]=plates[key]
      return [...coord({x,z}),round(Math.atan2(u-x,z-w)*180/Math.PI)]
    })}
})
assert.equal(atlas.reduce((n,r)=>n+r.doors.length,0),410)
const file=folder+'survey.js'
const data='// Generated by node check-crown-details.mjs --survey\nconst rooms=[\n'+atlas.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n'
if(process.argv.includes('--survey'))fs.writeFileSync(file,data)
else{
  assert(fs.readFileSync(file,'utf8')===data,'Stale crown survey')
  const seen=new Set()
  function webp(name){
    const bytes=fs.readFileSync(folder+name+'.webp')
    assert(bytes.length>1024&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'
      &&bytes.readUInt32LE(4)+8===bytes.length,name)
    const hash=createHash('sha256').update(bytes).digest('hex')
    assert(!seen.has(hash),'Duplicate '+name)
    seen.add(hash)
  }
  for(const {id,stairs,trigger,watch,type} of atlas){
    webp(id)
    webp('before/'+id)
    const extra=(stairs.length?'UD':'')+(trigger?'TLO':'')+(type==='宝箱'?'C':'')+
      (watch?'G':'')+(id===2?'LOB':id===0?'LO':'')
    for(const key of ['',...'NESWPMV',...extra])webp('actual/'+id+key)
  }
  assert.equal(seen.size,1312)
  console.log('Verified survey and',seen.size,'distinct WebPs.')
}
