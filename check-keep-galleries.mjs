import './test-district-painters.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import fs from 'node:fs'
import vm from 'node:vm'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {regions} from './dist/regions.js'
import {solidKit} from './dist/geometry.js'
import {buildCastle} from './dist/castle.js'
import {commissions} from './dist/keep-galleries.js'
import {lighting} from './dist/light.js'
import {patrolLane,patrolPose,touchingGuard} from './dist/field-patrol.js'
const read=name=>fs.readFileSync('dist/'+name,'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {createJourney}=await import('./dist/rpg.js')
const {fieldEvents}=await import('./dist/field.js')
const {enterCity,enterTower}=await import('./check-castle.mjs')
const origin=buildMap(JSON.parse(read('area.json')))
const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const run=createJourney(JSON.parse(read('rules/world-map.json')),origin,storage,16)
enterCity(run)
enterTower(run,10)
const map=run.area(10)
const scene=new T.Scene(),kit=solidKit(JSON.parse(read('sculta.json')))
const castle=buildCastle(scene,map,kit,lighting(scene,{}))
const camera=new T.PerspectiveCamera(63,16/9,.12,1960)
const props=map.blocks.filter(b=>b.gallery!=null),loads=[]
assert.equal(map.zones.size,109)
assert.equal(map.tiles.size,10988)
assert.equal(map.arches.length,148)
assert.equal(map.steps.length,20)
assert.deepEqual(map.ports.map(p=>[p.room,p.to]),[[0,1],[1,8],[2,12]])
assert.equal(map.survey.devices.length,7)
assert.equal(commissions.length,109)
assert.equal(new Set(commissions.map(row=>row[0])).size,109)
assert.equal(props.filter(b=>b.principal).length,109)
assert.equal(new Set(props.filter(b=>!b.principal).map(b=>b.model)).size,51)
assert.equal(props.filter(b=>b.gallery===88&&b.model==='stoneBier').length,6)

// Try the front of the piece first. A sightline must start in this room and
// stay clear of posts, props, walls and gates until it meets the exhibit.
function view(zone,b,main){
  const {x,z,angle:a}=b,{id,h}=zone
  const dx=Math.sin(a),dz=Math.cos(a)
  const high=main&&(id===4||id===5)
  // Step past the foreground winch or pier lantern in the narrow bays.
  const distances=main?[7.8,7.1,6.4,5.7,5,4.3,3.6]:[7.6,8.4,6.4,5.4,4.7,4.1]
  const offsets=high?[5.2,-5.2,3.7,-3.7]:main?[2.4,-2.4,0,3.7,-3.7,5.2,-5.2]:[0,1.2,-1.2,2.4,-2.4]
  const scale=!main&&b.rx<2?.68:1
  for(const radius of main?[2.92,1.18]:[1.18])for(const distance of distances)for(const side of offsets){
    if(main&&(radius===1.18||[58,84,106].includes(id))&&distance>6.4)continue
    const d=distance*scale,s=side*scale
    const u=x+dx*d+dz*s,v=z+dz*d-dx*s
    if(map.at(u,v,h)?.id!==id||!map.clear(u,v,radius,1.8,h))continue
    // The centre ray can pass a pier while its projecting lantern fills
    // one third of the shot. Check both edges of the near field as well.
    if(radius>2){
      const yaw=Math.atan2(x-u,z-v)
      if([2,3.4,4.6].some(r=>[-1,1].some(s=>
        !map.clear(u+r*(Math.sin(yaw)+s*Math.cos(yaw)),v+r*(Math.cos(yaw)-s*Math.sin(yaw)),.89,1.8,h))))continue
    }
    let clear=true
    for(let i=0;i<=Math.floor((d-b.rz-.45)*4);i++){
      const f=i/(4*d)
      if(!map.clear(u+(x-u)*f,v+(z-v)*f,.22,1.8,h)){clear=false;break}
    }
    if(clear)return [u,h+2.43,v,x,h+(high?3.72:main?2.8*b.rx/2.23:3.32*scale),z]
  }
}
const row=(x,z)=>[+(x/7.6+62).toFixed(2),+(-z/7.6-157).toFixed(2)]
const rounded=p=>p.map(n=>+n.toFixed(3))
const flights=map.steps.map((s,i)=>{
  const from=map.at(s.x-(s.length+3.8)*s.dx,s.z-(s.length+3.8)*s.dz,s.base)
  const to=map.at(s.x+3.8*s.dx,s.z+3.8*s.dz,s.h)
  assert(from&&!from.step&&to&&!to.step&&from.id!==to.id&&s.count===168)
  return [i+1,from.id,to.id]
})
const rooms=[]
for(const zone of map.zones.values()){
  const {id,name,h,type,footprint,cells}=zone
  const items=props.filter(b=>b.gallery===id),b=items[0]
  assert(b?.principal,'missing display '+id)
  assert.equal(b.model,commissions[id][0])
  const pose=view(zone,b,true)
  assert(pose,'no clear view '+id)
  const sides=commissions[id][3].split(' ')
  assert.equal(sides.length,4)
  if(commissions[id][4])assert.equal('NESW'[b.side],commissions[id][4],name+' focal wall')
  const views=sides.map((key,i)=>{
    const stations=items.filter(t=>t.side===i)
    if(stations.length){
      const t=stations.find(t=>t.model===key)
      assert(t,name+' missing '+key)
      const p=view(zone,t,false)
      assert(p,name+' obstructed '+key)
      return [items.indexOf(t),...rounded(p)]
    }
    // The central lift opens onto adjoining rooms and has no wall in
    // several directions. Show the actual opening from inside its room.
    const a=i*Math.PI/2
    const z=zone.z-(id===4||id===5?1.8*Math.cos(a):0)
    assert(map.clear(zone.x,z,.4,1.8,h),'open camera '+id)
    return [-1,...rounded([zone.x,h+2.43,z,zone.x+9*Math.sin(a),h+3.8,z-9*Math.cos(a)])]
  })
  for(const [i,p] of [pose,...views.map(v=>v.slice(1))].entries()){
    if(i){
      const yaw=Math.atan2(p[3]-p[0],p[2]-p[5])
      assert(Math.cos(yaw-(i-1)*Math.PI/2)>.9999,name+' camera '+i)
    }
    camera.position.fromArray(p);camera.lookAt(...p.slice(3));camera.updateMatrixWorld()
    castle.update(camera.position,.1,camera,h)
    let triangles=0,draws=0
    scene.traverseVisible(o=>{
      if(!o.isInstancedMesh||!o.count)return
      draws++;triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
    })
    loads.push({id,i,triangles,draws})
  }
  const stairs=cells.filter(t=>t.step).map(t=>[t.i,t.j])
  const doors=[]
  for(const c of cells){
    for(const {to,gate} of c.links)if(to.id!==id)doors.push([(to.i+c.i)/2,(to.j+c.j)/2,to.id,gate?1:0])
    for(const e of c.sides)if(e.port){
      const area=regions[e.port.to]
      doors.push([...row(e.x,e.z),area.number+' '+area.name,2])
    }
  }
  const devices=map.survey.devices.filter(g=>g.id===id).map(g=>[g.trigger.i,g.trigger.j,g.name,g.edge.cell.id,g.edge.other.id])
  const furniture=items.map(b=>[...row(b.x,b.z),+b.angle.toFixed(3),b.model,+(b.rx/7.6).toFixed(3),+(b.rz/7.6).toFixed(3)])
  const landings=flights.filter(([,lo,hi])=>lo===id||hi===id)
  const entry=map.ports.find(p=>p.room===id)?.cell||zone.center
  const [yaw,pitch]=map.survey.views[id]
  assert(Number.isFinite(yaw)&&Math.abs(pitch)<Math.PI/2&&map.clear(entry.x,entry.z,.29,0,h),'entry '+name)
  const arrival=[...row(entry.x,entry.z),+yaw.toFixed(4),pitch]
  rooms.push({id,name,h:+h.toFixed(2),type,footprint,stairs,landings,doors,devices,furniture,pose:rounded(pose),views,arrival})
}
assert.equal(rooms.reduce((n,r)=>n+r.doors.length,0),329)
const gaps=rooms.flatMap(r=>r.views.flatMap(([k],i)=>k<0?[r.id+'NESW'[i]]:[]))
assert.deepEqual(gaps,['1S','3N','4N','4S','5N','5S'])
console.log('rooms',rooms.length,'placements',props.length,'open views',gaps.join(' '))
console.log('views',loads.length,'triangle median',loads.sort((a,b)=>a.triangles-b.triangles)[272].triangles,'max',loads.at(-1))
console.log('peak draws',loads.sort((a,b)=>a.draws-b.draws).at(-1))
// A legal walk can still pass through a stray roof or hanging finial.
// Cast against the rendered solids in both directions, including each sill.
function sightline(from,to,label){
  const d=to.clone().sub(from)
  const ray=new T.Raycaster(from,d.clone().normalize(),.01,d.length())
  camera.position.copy(from);camera.lookAt(to);camera.updateMatrixWorld()
  castle.update(from,0,camera,from.y-1.68)
  scene.updateMatrixWorld(true)
  const solids=[]
  scene.traverseVisible(o=>{
    if(o.isInstancedMesh&&o.count){o.computeBoundingSphere();solids.push(o)}
  })
  const hit=ray.intersectObjects(solids,false)[0]
  assert(!hit,label+' intersects '+hit?.object.geometry.type+' at '+hit?.point.toArray())
}
for(const [i,s] of map.steps.entries()){
  const low=new T.Vector3(s.x-s.length*s.dx,s.base+1.68,s.z-s.length*s.dz)
  const high=new T.Vector3(s.x,s.h+1.68,s.z)
  sightline(low,high,'ascent '+(i+1))
  sightline(high,low,'descent '+(i+1))
}
const court=map.zones.get(32)
for(const j of [34,35]){
  const row=court.cells.filter(t=>t.j===j).sort((a,b)=>a.x-b.x)
  const eye=t=>new T.Vector3(t.x,t.h+1.68,t.z)
  sightline(eye(row[0]),eye(row.at(-1)),'bridge below armour court')
}
// Check the collision index and the fallback cell for pre-furnishing saves.
for(const b of props){
  const t=map.at(b.x,b.z,b.layer)
  assert.equal(t.id,b.gallery)
  assert(!map.clear(b.x,b.z,.29,0,b.layer))
  assert(map.clear(t.x,t.z,.29,0,t.h),'save recovery '+t.id)
  const horizontal=Math.abs(Math.sin(b.angle))>.5
  const rx=(horizontal?b.rz:b.rx)+.48,rz=(horizontal?b.rx:b.rz)+.48
  for(const c of t.zone.cells){
    assert(Math.abs(c.x-b.x)>rx||Math.abs(c.z-b.z)>rz,'cell '+t.id)
    for(const {to} of c.links){
      if(Math.abs(to.h-b.layer)>3)continue
      const u=Math.max(Math.min(c.x,to.x),Math.min(b.x,Math.max(c.x,to.x)))
      const v=Math.max(Math.min(c.z,to.z),Math.min(b.z,Math.max(c.z,to.z)))
      assert(Math.abs(u-b.x)>rx||Math.abs(v-b.z)>rz,'path '+t.id)
    }
  }
}
const point=t=>({x:t.x,y:t.h,z:t.z})
const ofType=type=>[...map.zones.values()].filter(z=>z.type===type)
const battles=ofType('战斗')
assert.equal(battles.length,16)
// Keep all authored battle rooms, but only the throne-counterweight guard
// should have a map post. Every other former position is ordinary roaming.
const posts=[...map.zones.values()].flatMap(z=>{
  const post=run.patrol(10,z)
  return post?[post]:[]
})
assert.equal(map.survey.plan.guard.room,3)
assert.deepEqual(posts.map(p=>[p.id,p.cell]),[[3,8]])
for(const post of posts){
  const z=post.zone
  const lane=patrolLane(map,post)
  assert(lane?.length>3.5,'shortened patrol '+z.id)
  for(let i=0;i<=32;i++){
    const actor=patrolPose(map,post,lane,i/4)
    assert(map.at(actor.x,actor.z,actor.y)===post&&map.clear(actor.x,actor.z,.32,0,actor.y))
    assert(touchingGuard(map,actor,actor))
  }
}
for(const g of map.survey.devices){
  const {x,h,z}=g.edge
  assert(!map.clear(x,z,.29,0,h),'closed '+g.name)
  assert(run.enter(point(g.trigger),0).ok)
  assert(run.interact().cut&&g.open,g.name)
  assert(map.clear(x,z,.29,0,h),'open '+g.name)
}
const chests=ofType('宝箱')
assert.equal(chests.length,12)
for(const {center:t} of chests){
  assert(run.enter(point(t),0).ok)
  assert.equal(run.prompt(),'开启宝箱')
  for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){
    const stage=new T.Scene(),field=fieldEvents(stage,run,kit,{brocade:new T.Texture()})
    field.update('walk',1,point(t),yaw)
    const gift=stage.children[0],p=gift.position
    assert(gift.visible&&map.at(p.x,p.z,p.y)===t&&map.clear(p.x,p.z,.57,0,p.y))
    assert(Math.hypot(p.x-t.x,p.z-t.z)>2,'no space for chest '+t.id)
  }
  assert(run.interact().ok)
  assert(!run.interact().ok,'double reward '+t.id)
}
for(const [type,n,prompt] of [['祭坛',5,''],['休息',11,'休息并存档']]){
  assert.equal(ofType(type).length,n)
  for(const {center:t} of ofType(type)){
    assert(run.enter(point(t),0).ok)
    assert.equal(run.prompt(),prompt,'event '+t.id)
    const materials=run.state.materials,prayers=run.state.permanent.prayerShrines?.length||0
    assert.equal(run.interact().ok,type==='休息','interact '+t.id)
    assert.equal(run.state.materials,materials);assert.equal(run.state.permanent.prayerShrines?.length||0,prayers)
  }
}
const restored=createJourney(JSON.parse(read('rules/world-map.json')),origin,storage,16)
assert(!restored.error&&restored.saved&&restored.state.zone===10)
assert.equal(restored.state.node,run.state.node)
assert.equal(restored.state.roomExploration.keep,127)
console.log('devices',map.survey.devices.length,'chests',chests.length,'battles',battles.length,'altars',ofType('祭坛').length,'rest saves',ofType('休息').length)
let links=0
for(const c of map.tiles.values())for(const {to} of c.links){
  const pos={x:c.x,y:c.h,z:c.z}
  map.walk(pos,to.x-c.x,to.z-c.z)
  assert(Math.hypot(to.x-pos.x,to.z-pos.z,to.h-pos.y)<.01,'walk '+[c.id,c.i,c.j,to.id,to.i,to.j])
  links++
}
assert.equal(links,39072)
console.log('walked directed links',links)
const over=loads.filter(l=>l.triangles>450000||l.draws>200||!l.draws)
assert(!over.length,'Budget: '+JSON.stringify(over.slice(0,8)))
const path='design/05-lower-keep/rooms/rooms.js'
const snapshot='const rooms='+JSON.stringify(rooms).replaceAll('},{"id"', '},\n{"id"')+'\n'
if(process.argv.includes('--record'))fs.writeFileSync(path,snapshot)
else{
  assert(fs.readFileSync(path,'utf8')===snapshot,'Room data or capture poses out of date')
  const seen=new Set()
  function image(dir,id){
    const f='design/05-lower-keep/rooms/'+dir+'/'+String(id).padStart(3,'0')+'.webp'
    const bytes=fs.readFileSync(f)
    assert(bytes.length>1024&&bytes.toString('ascii',8,12)==='WEBP'&&bytes.readUInt32LE(4)+8===bytes.length,f)
    const key=createHash('sha256').update(bytes).digest('hex')
    assert(!seen.has(key),'duplicate image '+f)
    seen.add(key)
  }
  for(const r of rooms){
    for(const dir of ['plates','before','after','walls','visit','sections'])image(dir,r.id)
    if(r.devices.length)image('mechanisms',r.id)
    if(r.type==='宝箱'||r.type==='战斗')image('encounters',r.id)
  }
  for(const [id] of flights)image('stairs',id)
  image('stairs','004-before')
  for(const n of [1,2])image('encounters','throne-'+n)
  assert.equal(seen.size,712)
  console.log('unique WebPs',seen.size)
}
