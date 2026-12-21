// Run from the worktree root with the shared runtime or the generated district preview.
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {routes,guard,ports,east,north,stairs as flights} from '../../dist/clock-plan.js'
import {commissions,stations} from '../../dist/clock-details.js'
const preview=!fs.existsSync('dist/districts.js')
if(!preview)await import('../../test-district-painters.mjs')
const root=preview?'../../.qa/preview/':'../../dist/'
const {buildMap}=await import(root+'area.js')
const {solidKit,random}=await import(root+'geometry.js')
const {buildCastle}=await import(root+'castle.js')
const T=await import(root+'vendor/three.js')
const {lighting}=await import(root+'light.js')
const {cellarDirections}=await import(root+'cellar-floor.js')
const file=f=>fs.readFileSync('dist/'+f,'utf8')
const context=vm.createContext({console,structuredClone})
for(const [,src] of file('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(file(src),context,{filename:src})
globalThis.SoulGame=context.SoulGame
const {createJourney}=await import(root+'rpg.js')
const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const journey=()=>createJourney(JSON.parse(file('rules/world-map.json')),buildMap(JSON.parse(file('area.json'))),storage,16)
const trip=journey()
const scene=new T.Scene(),lights=lighting(scene,{})
const map=preview?(await import(root+'preview-area.js')).previewArea(trip.area(1)):trip.area(7)
if(preview)for(const z of map.zones.values())z.type=trip.area(7).zones.get(z.id)?.type||z.type
assert.equal(map.zones.get(guard.room).type,'战斗')
for(const [id,E,N,L,nx,nz] of ports){
  const p=map.ports.find(p=>p.room===id)
  assert.deepEqual([p.cell.v-46,p.cell.u-1,p.cell.level-1,p.nx,p.nz],[E,N,L,nx,nz])
}
if(!preview)await (await import(root+'district-painters.js')).readPainter(7)
const castle=buildCastle(scene,map,solidKit(JSON.parse(file('sculta.json'))),lights)
const center=i=>map.zones.get(i).center
const all=[...map.tiles.values()],groups=new Map()
assert.deepEqual([map.zones.size,all.length,map.steps.length,commissions.length],[111,10743,18,111])
const chests=all.filter(t=>t.clockStand)
const fittings=map.blocks.filter(b=>b.fixture)
const wallBays=map.blocks.filter(b=>b.angle!=null&&!b.fixture&&b.stand==null)
const register=[],gaps=[]
const grid=(x,z)=>[Math.round((x/7.6-east)*100)/100,Math.round((-z/7.6-north)*100)/100]
for(const zone of map.zones.values()){
  const {id,name,i,j,level,type,footprint,cells}=zone
  assert(map.survey.views[id]?.every(Number.isFinite),name)
  const bays=stations(map,zone)
  assert.deepEqual(bays.map(c=>c.model),commissions[id][0].split(' '),name)
  for(const {t,e,dx,dz} of bays){
    assert(map.walls.includes(e)&&!e.door&&!e.stair&&!e.port&&!e.gate&&!t.step,name)
    assert(wallBays.some(b=>b.layer===t.h&&Math.hypot(b.x-e.x+dx*1.14,b.z-e.z+dz*1.14)<.001),name)
  }
  const equipment=fittings.filter(b=>map.at(b.x,b.z,b.layer)?.id===id)
  assert.deepEqual(equipment.filter(b=>!b.extra).map(b=>b.fixture),commissions[id][1].split(' ').slice(1),name)
  assert.deepEqual(equipment.filter(b=>b.extra).map(b=>b.fixture),commissions[id][3]?.split(' ')||[],name)
  // Sample each landing's open floor, including blind ends and remote wings.
  // The principal inlay counts as a feature. Structural piers do not.
  const features=[zone.center,...equipment,...bays.map(({e,dx,dz})=>({x:e.x-1.14*dx,z:e.z-1.14*dz})),
    ...cells.filter(t=>t.clockStand).map(t=>t.clockStand)]
  const exits=[],stairs=[],loot=[],switches=[]
  for(const t of cells){
    if(t.step)stairs.push([t.i,t.j])
    else{
      const gap=Math.min(...features.map(p=>Math.hypot(p.x-t.x,p.z-t.z)))
      assert(gap<24,'Undressed stretch '+[id,t.i,t.j,gap])
      gaps.push(gap)
    }
    if(t.clockStand)loot.push([...grid(t.clockStand.x,t.clockStand.z),t.cell,t===zone.center])
    for(const {to,gate} of t.links)if(t.id!==to.id)exits.push([t.i,t.j,to.i-t.i,to.j-t.j,to.id,gate?.name||''])
  }
  for(const p of map.ports)if(p.room===id)exits.push([p.cell.i,p.cell.j,p.nx,-p.nz,null,trip.area(p.to).area.name])
  for(const d of map.survey.devices)if(d.trigger.id===id)switches.push([d.trigger.i,d.trigger.j,d.name])
  register[id]={name,i,j,level,type,footprint,stairs,exits,loot,switches,
    walls:bays.map(({t,dx,dz,model})=>[t.i,t.j,dx,-dz,model]),
    pieces:equipment.map(b=>[...grid(b.x,b.z),b.fixture,+b.extra])}
}
assert.deepEqual([wallBays.length,fittings.length,fittings.filter(b=>!b.extra).length,chests.length],[442,1310,903,14])
assert.equal(new Set(chests.map(t=>t.id)).size,12)
gaps.sort((a,b)=>a-b)
console.log('Flat cells, median / 95th / max distance to display or inlay in metres',gaps.length,
  ...[.5,.95,1].map(p=>gaps[Math.round((gaps.length-1)*p)].toFixed(2)))
// All furnishings use quarter turns. Compare their real rotated footprints,
// including previous pillars, switch plinths and neighbouring displays.
const bounds=map.blocks.map(b=>{
  const a=b.angle||0,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a))
  return {...b,rx:c*b.rx+s*b.rz,rz:c*b.rz+s*b.rx}
})
for(const [i,a] of bounds.entries()){
  for(let j=0;j<i;j++){
    const b=bounds[j]
    if(a.layer!==b.layer||a.angle==null&&b.angle==null)continue
    assert(Math.abs(a.x-b.x)>=a.rx+b.rx-.002||Math.abs(a.z-b.z)>=a.rz+b.rz-.002,'overlap '+[a.x,a.z,a.layer,a.fixture,b.fixture])
  }
}
console.log('wall bays, main and auxiliary furnishings, live chests',wallBays.length,903,fittings.length-903,chests.length)
for(const t of all){
  const k=t.i+256*t.j,col=groups.get(k)||[]
  for(const q of col)assert(Math.abs(q.h-t.h)>5,'headroom '+[t.id,q.id,t.i,t.j])
  col.push(t);groups.set(k,col)
}
assert.equal(cellarDirections(center(5)).size,all.length)
console.log('rooms, cells, stacked columns, max decks, steps, treads, blocks',map.zones.size,all.length,[...groups.values()].filter(c=>c.length>1).length,Math.max(...[...groups.values()].map(c=>c.length)),map.steps.length,map.steps.reduce((n,s)=>s.count+n,0),map.blocks.length)
// Holding forward from an aligned landing must take the player straight up
// the middle. A small yaw error puts the player against the rail by mid-flight.
let aligned=0
for(const {id,x,y,X,Y} of flights){
  const t=center(id)
  if(t.i!==x||x!==X)continue
  const p={x:t.x,y:t.h,z:t.z},yaw=map.survey.views[id][0],length=(Math.abs(Y-t.j)+1)*7.6
  const n=Math.ceil(length/.09)
  for(const sign of [1,-1]){
    for(let i=0;i<n;i++)map.walk(p,sign*Math.sin(yaw)*length/n,-sign*Math.cos(yaw)*length/n)
    const goal=map.at(p.x,p.z,p.y)
    assert(goal&&!goal.step&&Math.abs(p.x-t.x)<.01,'Stair alignment '+id)
    if(sign>0)assert.equal(goal.j,Y+Math.sign(Y-y))
    else assert(Math.hypot(p.z-t.z,p.y-t.h)<.01)
  }
  aligned++
}
assert.equal(aligned,5)
for(const route of routes){
  let count=0
  for(let k=1;k<route.length;k++)count+=cellarDirections(center(route[k])).get(center(route[k-1])).steps
  console.log('route',route.join(' '),count)
}
for(const {name,edge:{cell:a,other:b}} of map.survey.devices){
  const p={x:a.x,y:a.h,z:a.z}
  map.walk(p,b.x-a.x,b.z-a.z)
  assert(map.at(p.x,p.z,p.y)===a)
  const detour=cellarDirections(a).get(b).metres
  assert(detour>150)
  console.log(name,Math.round(detour))
}
for(const g of map.survey.devices)g.open=true
let edges=0
for(const t of all){
  assert(map.clear(t.x,t.z,1.2,0,t.h))
  for(const {to} of t.links){
    const p={x:t.x,y:t.h,z:t.z}
    for(const k of [.25,.5,.75,1]){
      map.walk(p,(to.x-t.x)/4,(to.z-t.z)/4)
      assert(map.clear(p.x,p.z,1.2,0,p.y),'clearance '+[t.id,t.i,t.j,k])
    }
    assert(Math.hypot(p.x-to.x,p.z-to.z,p.y-to.h)<.01,'walk '+[t.id,t.i,t.j,to.id,to.i,to.j])
    edges++
  }
}
assert.equal(edges,38098)
console.log('edges',edges,'open return',cellarDirections(center(5)).get(center(37)).steps)
for(const g of map.survey.devices)g.open=false
const shots=JSON.parse(fs.readFileSync(new URL('shots.json',import.meta.url)))
assert.equal(shots.length,map.zones.size)
for(const aspect of [360/800,1280/760]){
  const cam=new T.PerspectiveCamera(aspect<1?69:48,aspect,.12,1960)
  let peak=0,batches=0,poses=0
  function measure(id,yaw,pitch){
    cam.rotation.set(pitch,-yaw,0,'YXZ')
    cam.updateMatrixWorld()
    castle.update(cam.position,.04,cam,cam.position.y-1.68)
    let triangles=0,draws=0
    scene.traverseVisible(o=>{
      if(!o.isInstancedMesh||!o.count)return
      draws++
      triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
    })
    assert(draws&&draws<=200&&triangles<=450000,'Clock view '+[id,aspect,yaw,draws,triangles])
    poses++
    peak=Math.max(peak,triangles)
    batches=Math.max(batches,draws)
  }
  for(const {id,center:t} of map.zones.values()){
    cam.position.set(t.x,t.h+1.68,t.z)
    for(const [yaw,pitch] of [map.survey.views[id],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]])measure(id,yaw,pitch)
  }
  console.log('Clock',aspect,'peak triangles',peak,'peak batches',batches)
  // The oblique view across the long flights can be heavier than looking
  // along either grid axis, especially at a parapet corner.
  for(const {id,center:t} of map.zones.values()){
    cam.position.set(t.x,t.h+1.68,t.z)
    for(const pitch of [-.13,0,.21])for(let i=0;i<8;i++)
      if(pitch||i%2)measure(id,i*Math.PI/4,pitch)
  }
  for(const b of [...wallBays,...fittings]){
    const d=b.rz+2.8
    cam.position.set(b.x+Math.sin(b.angle)*d,b.layer+1.68,b.z+Math.cos(b.angle)*d)
    for(const offset of [-.36,0,.36])measure(b.fixture||'wall',-b.angle+offset,.13)
  }
  console.log('Including approaches',poses,peak,batches)
  // The valley is expensive at an oblique angle, where the reflected view
  // also spans several decks. Revisit actual walkable points between fixtures.
  const vantage=[
    [97,545.116,-1108.521,-1.941,.506],[97,511.336,-1099.130,-2.108,-.556],
    [97,527.570,-1132.210,-2.077,.345],[66,517.176,-1087.698,-1.980,.363]
  ]
  for(const [id,x,z,yaw,pitch] of vantage){
    const y=center(id).h
    assert(map.clear(x,z,.29,0,y)&&map.at(x,z,y).id===id)
    cam.position.set(x,y+1.72,z)
    measure(id,yaw,pitch)
  }
  if(aspect>1){
    const sample=random(4111)
    for(const {id,cells} of map.zones.values()){
      const count=[26,37,39,40,47,78,97,98].includes(id)?460:64
      for(let k=0;k<count;k++){
        const t=cells[Math.floor(sample()*cells.length)]
        const x=t.x+(sample()-.5)*6.8,z=t.z+(sample()-.5)*6.8
        if(!map.clear(x,z,.29,0,t.h))continue
        cam.position.set(x,t.h+1.72,z)
        measure(id,(sample()*2-1)*Math.PI,(sample()-.42)*.67)
      }
    }
  }
  console.log('Including oblique valley views',poses,peak,batches)
  if(aspect>1){
    cam.aspect=1152/720
    for(const {id,center:t} of map.zones.values()){
      const [x,y,z,a,b,c,fov]=shots[id]
      assert(shots[id].length===7&&shots[id].every(Number.isFinite)&&fov>=22&&fov<=90,'Camera '+id)
      cam.fov=fov
      cam.updateProjectionMatrix()
      cam.position.set(t.x+x,t.h+y,t.z+z)
      measure(id,Math.atan2(a-x,z-c),Math.atan2(b-y,Math.hypot(a-x,z-c)))
    }
    console.log('Including full-room photos',poses,peak,batches)
  }
}

const eye=id=>{const t=center(id);return new T.Vector3(t.x,t.h+1.68,t.z)}
const camera=new T.PerspectiveCamera(48,.45,.12,1960)
function sight(from,x,y,z){
  const target=new T.Vector3(x,y,z)
  camera.position.copy(from)
  camera.lookAt(target)
  camera.updateMatrixWorld()
  castle.update(from,.01,camera,from.y-1.68)
  scene.updateMatrixWorld(true)
  const models=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();models.push(o)}})
  const ray=new T.Raycaster(from,target.sub(from).normalize(),.12)
  const hit=ray.intersectObjects(models,false)[0].point
  console.log('sight',hit.toArray().map(v=>v.toFixed(2)).join(', '))
  return hit
}
assert(Math.abs(sight(eye(48),380,452,-958.14).y-452)<1)
assert(Math.abs(sight(eye(105),-471.2,744,-1201.35).y-744)<7)
const sill=new T.Vector3(380,445.2,-969.68)
assert(map.clear(sill.x,sill.z,.29,0,sill.y-1.68))
assert(sight(sill,0,39,-148).z> -200)

const meshes=name=>scene.children.filter(o=>o.name.endsWith(' · '+name))
for(const d of [...map.survey.devices,{name:'东塔升降梯',edge:center(0),set open(v){map.survey.liftOpen=v}}]){
  const {x,h,z}=d.edge,pos=new T.Vector3(x,h+1,z)
  const grid=meshes(d.name)[0]
  castle.update(pos,.01)
  const before=grid.instanceMatrix.array[13]
  d.open=true
  castle.update(pos,1.4)
  assert(Math.abs(grid.instanceMatrix.array[13]-before-5.9)<.01)
  d.open=false
  castle.update(pos,.01)
  assert.equal(grid.instanceMatrix.array[13],before)
}
for(const [name,i,id] of [['日蚀摆锤',0,1],['擒纵轮',5,68]]){
  const actor=meshes(name)[0],pos=eye(id)
  const sample=dt=>{castle.update(pos,dt);return [...actor.instanceMatrix.array]}
  assert.notDeepEqual(sample(.1),sample(.72))
  map.survey.devices[i].open=true
  assert.deepEqual(sample(14),sample(.7))
}
console.log('seven grates, lift, pendulum and escapement passed')

if(!preview){
  for(const g of map.survey.devices)g.open=false
  const {enterCity}=await import('../../check-castle.mjs')
  enterCity(trip)
  assert(trip.travel(7,map.ports.find(p=>p.room===5).cell,0).ok)
  let guards=0,rests=0,lords=0
  for(const z of map.zones.values()){
    const post=trip.patrol(7,z)
    if(post){
      guards++
      for(let step=0;step<=80;step++){
        const a=trip.guardPose(post,step/8)
        assert(a&&map.clear(a.x,a.z,.31,0,a.y)&&map.at(a.x,a.z,a.y)===post,'Patrol '+z.name)
      }
    }
    if(z.type.includes('Boss')){
      lords++
      for(const [dx,dz] of [[.43,.64],[.33,-1.62]])
        assert(map.clear(z.focus.x+dx,z.focus.z+dz,2.24,0,z.h),'Arena '+z.name)
    }
    if(z.type==='休息'){
      rests++
      assert(trip.travel(7,z.center,0).ok)
      assert.equal(trip.prompt(),'休息并存档')
      assert(trip.interact().ok)
    }
  }
  assert.deepEqual([guards,lords,rests],[12,4,7])
  console.log('Patrols, arenas, rest saves',guards,lords,rests)
  for(const t of chests){
    assert(trip.travel(7,t,0).ok)
    assert.equal(trip.prompt(),'开启宝箱')
    // The store's central chest also has a scripted reward on the same cell.
    for(let i=0;i<2&&trip.prompt()==='开启宝箱';i++)assert(trip.interact().ok)
    assert.notEqual(trip.prompt(),'开启宝箱')
  }
  for(const d of map.survey.devices){
    assert(trip.travel(7,d.trigger,0).ok)
    assert.equal(trip.prompt(),d.name)
    assert(trip.interact().ok&&d.open)
  }
  for(const p of map.ports){
    assert(trip.travel(7,p.cell,0).ok)
    if(p.room===0){
      assert.equal(trip.passage(),undefined)
      assert.equal(trip.prompt(),'放下时计塔升降梯')
      assert(trip.interact().ok)
    }
    assert.equal(trip.passage(),p)
    const q=trip.area(p.to).ports.find(q=>q.to===7&&q.room===p.dest)
    assert(trip.travel(p.to,q.cell,0).ok)
    assert.equal(trip.passage(),q)
    assert(trip.travel(7,p.cell,0).ok)
  }
  trip.save()
  const restored=journey()
  assert(restored.saved&&!restored.error)
  restored.begin()
  assert(restored.map.survey.liftOpen&&restored.map.survey.devices.every(d=>d.open))
  for(const t of chests){
    assert(restored.travel(7,t,0).ok)
    assert.notEqual(restored.prompt(),'开启宝箱')
  }
  const post=restored.map.zones.get(guard.room).center
  assert.equal(restored.travel(7,post,0).fieldPost,post)
  assert(!restored.state.battle)
  const actor=restored.guardPose(post,0)
  assert(actor&&restored.fieldContact(actor,0,0)?.alert)
  assert(restored.fieldContact(actor,0,.2)?.ok)
  assert.equal(restored.state.battle.enemies.length,1)
  console.log('Treasure, switches, both ways through three ports, save restoration and contact combat passed')
  const index=new URL('survey.js',import.meta.url)
  const data='// Generated from the mounted game by check.mjs --write.\nconst rooms=[\n'+register.map(z=>JSON.stringify(z)).join(',\n')+'\n]\n'
  if(process.argv.includes('--write'))fs.writeFileSync(index,data)
  else{
    assert.equal(fs.readFileSync(index,'utf8'),data,'Stale gallery survey. Run check.mjs --write')
    const plates=[],views=[]
    for(const [id,room] of register.entries()){
      const tag=String(id).padStart(3,'0')
      plates.push(tag+'.webp')
      views.push(tag+'-tour.jpg',tag+'-portrait.jpg')
      for(const shot of ['before','hall','top','north','east','south','west'])views.push(tag+'-'+shot+'.webp')
      for(const [,,cell,primary] of room.loot)for(const phase of ['reward','open','looted'])
        views.push(tag+(primary?'':'-'+cell)+'-'+phase+'.webp')
    }
    for(const [folder,expected] of [['plates',plates],['views',views]]){
      const dir=new URL(folder+'/',import.meta.url)
      assert.deepEqual(fs.readdirSync(dir).filter(f=>!f.startsWith('.')).sort(),expected.sort(),folder)
      for(const name of expected){
        const data=fs.readFileSync(new URL(name,dir))
        assert(data.length>3200&&(name.endsWith('webp')?
          data.toString('ascii',8,12)==='WEBP'&&data.readUInt32LE(4)+8===data.length:
          data.readUInt16BE(0)===0xffd8&&data.readUInt16BE(data.length-2)===0xffd9),name)
      }
    }
    console.log('Gallery plates and game views',plates.length,views.length)
  }
}
