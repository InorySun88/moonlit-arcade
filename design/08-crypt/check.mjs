import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {orders,pools} from '../../dist/crypt-offerings.js'
import {patrolLane} from '../../dist/field-patrol.js'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {buildMap} from '../../dist/area.js'
import {enterCity} from '../../check-castle.mjs'
const input=file=>fs.readFileSync('dist/'+file,'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,src] of input('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(input(src),box,{filename:src})
globalThis.SoulGame=box.SoulGame
const {createJourney}=await import('../../dist/rpg.js')
const map=buildMap(JSON.parse(input('area.json'))),world=JSON.parse(input('rules/world-map.json'))
const memory=()=>({getItem(k){return this[k]},setItem(k,v){this[k]=v}})
const newRun=(seed=782347,store=memory())=>createJourney(world,map,store,seed)
import {cellarDirections} from '../../dist/cellar-floor.js'
import {solidKit} from '../../dist/geometry.js'
import {lighting} from '../../dist/light.js'
import * as T from '../../dist/vendor/three.js'
import {buildCastle} from '../../dist/castle.js'
import {towerSite} from '../../dist/avenue-plan.js'
const journey=newRun(),a=journey.area(12),scene=new T.Scene(),kit=solidKit(JSON.parse(input('sculta.json')))
console.log('tower',towerSite(a.avenue,true))
const b=buildCastle(scene,a,kit,lighting(scene,{}))
// Measure the assembled scene, including both sides of internal walls. The
// offline atlas consumes these exact positions without loading game assets.
const rooms=[...a.zones.values()].map(z=>{
 const {id,name,type,b,i,j,footprint}=z
 const doors=[],stairs=[],open=[]
 for(const t of z.cells){
   if(t.step)stairs.push([t.i,t.j])
   for(const {to,gate} of t.links){
     if(t.id===to.id)continue
     const dir=to.j>t.j?0:to.i>t.i?1:to.j<t.j?2:3
     const isDoor=t.sides.some(e=>e.door&&(e.cell===to||e.other===to))
     const row=[t.i,t.j,dir,to.id]
     if(!isDoor)open.push(row)
     else doors.push([...row,gate?'gate':t.step||to.step?'stair':'door'])
   }
 }
 const port=a.ports.find(p=>p.room===id)
 if(port)doors.push([port.cell.i,port.cell.j,port.nx?1:2,-port.to,'exit'])
 const g=a.survey.devices.find(g=>g.id===id)
 const lever=g&&[g.trigger.i,g.trigger.j,g.name]
 return {id,name,type,b,i,j,footprint,cells:z.cells.length,doors,open,stairs,lever,objects:[],shrines:[],shelves:[],bases:[]}
})
assert.equal(rooms.reduce((n,r)=>n+r.doors.length,0),171*2+2)
assert.equal(rooms.reduce((n,r)=>n+r.stairs.length,0),152)
let displays=0,shrines=0,shelves=0
const models=new Set()
const byLevel=new Map()
const round=n=>Math.round(n*1000)/1000
for(const block of a.blocks){
 const {x,z,rx,rz,layer,angle=0,top,theme,model,short}=block
 if(layer==null&&!a.at(x,z)&&!model&&!theme)continue
 assert([x,z,rx,rz,layer,angle,top].every(Number.isFinite))
 const sideways=Math.abs(Math.sin(angle))>.5
 const w=sideways?rz:rx,h=sideways?rx:rz
 if(!byLevel.has(layer))byLevel.set(layer,[])
 const earlier=byLevel.get(layer)
 for(const b of earlier)if(Math.abs(x-b.x)<w+b.w-.001&&Math.abs(z-b.z)<h+b.h-.001)
   assert.fail('overlap at '+[x,z,layer,model||theme,b.label])
 earlier.push({x,z,w,h,label:model||theme})
 const t=a.at(x,z,layer)
 if(!t){assert(!model&&!theme);continue}
 const r=rooms[t.id]
 const box=[round(t.i+(x-t.x)/7.6),round(t.j-(z-t.z)/7.6),round(w/7.6),round(h/7.6)]
 if(model){
   displays++
   models.add(model)
   for(const dx of [-3.8,3.8])for(const dz of [-3.8,3.8]){
     const corner=a.at(x+dx,z+dz,layer)
     assert(corner?.id===t.id&&!corner.step&&corner.h===layer,r.name+' '+model+' support')
     assert(!a.survey.devices.some(g=>g.trigger===corner))
   }
   r.objects.push([...box,model])
   assert(Math.max(w,h)<2.6)
 }else if(theme){
   const dir=Math.round(-angle*2/Math.PI)
   assert.equal(theme,orders[t.id][dir])
   const bay=[...box,theme,dir]
   if(short){shelves++;r.shelves.push(bay)}
   else{shrines++;r.shrines.push(bay)}
 }else r.bases.push(box)
}
const layered=[...byLevel.values()].reduce((n,blocks)=>n+blocks.length,0)
console.log('non-overlapping blocks on walkable layers',layered)
assert.equal(layered,4458)
let covered=0
for(const r of rooms){
 assert(r.objects.length>=4,r.name+' is empty')
 assert(r.shrines.length||[3,6].includes(r.id),r.name+' has no decorated wall')
 assert(r.shrines.every(row=>row[4]&&row[5]>=0&&row[5]<=3))
 const zone=a.zones.get(r.id),t=zone.center
 // Check the ends of wings as well as the room centre. Leave the view
 // across the open quay clear for the ferry, which moves with gate 6.
 const nearby=[...r.objects,...r.shrines,...r.shelves]
 for(const cell of zone.cells)if(!cell.step){
   if(nearby.some(([x,y])=>Math.hypot(x-cell.i,y-cell.j)<=3))covered++
   else assert(r.id===78&&cell.j<r.j,r.name+' bare wing '+[cell.i,cell.j])
 }
 for(const [u,v,w,h,trough] of pools[r.id]||[]){
   for(let x=-1;x<=1;x+=.0625)for(let z=-1;z<=1;z+=.0625){
     if(!trough&&x*x+z*z>1)continue
     const tile=a.at(zone.x+u*7.6+x*(w+.69),zone.z-v*7.6+z*(h+.69),zone.h)
     assert(tile?.id===r.id&&!tile.step,r.name+' basin edge')
   }
 }
 assert(a.clear(t.x,t.z,.65,0,t.h),r.name+' centre')
 if(r.type==='宝箱'){
   for(let j=0;j<16;j++){
     const yaw=j*Math.PI/8
     assert([.38,-.38,.08,.89,-.91,1.72,2.61].some(turn=>{
       const x=t.x+2.29*Math.sin(yaw+turn),z=t.z-2.29*Math.cos(yaw+turn)
       return a.at(x,z,t.h)===t&&a.clear(x,z,.57,0,t.h)
     }),r.name+' chest approach')
   }
 }
}
const spans=a.blocks.filter(b=>b.span).length/2
console.log('floor cells within three grid units of furnishings',covered,'of',a.tiles.size-152)
assert.deepEqual([displays,models.size,shrines,shelves,spans],[1354,67,423,392,36])
console.log('furnished rooms',rooms.length,'displays',displays,'models',models.size,'shrines',shrines,'shelves',shelves,'spans',spans)
const atlas='design/08-crypt/views/survey.js'
const source='const rooms=[\n'+rooms.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n'
if(process.argv.includes('--record'))fs.writeFileSync(atlas,source)
assert(fs.readFileSync(atlas,'utf8')===source,'Recheck layout before updating the atlas')
if(process.argv.includes('--assets')){
 const files='design/08-crypt/'
 const prompts=fs.readFileSync(files+'prompt.txt','utf8').split('\n').filter(t=>/^\d{3} /.test(t))
 const entries=fs.readFileSync(files+'rooms.md','utf8').split('\n').filter(t=>/^\|\[\d+\]/.test(t))
 assert.equal(entries.length,rooms.length)
 assert.equal(prompts.length,rooms.length)
 for(const {id,name,type,b,i,j,cells,doors,open} of rooms){
   const num=String(id).padStart(3,'0')
   assert(prompts[id].startsWith(num+' '+name+' '),name)
   assert.equal(prompts[id].split('|').at(-1).trim(),orders[id].join(' / '),name)
   const targets=[...new Set([...doors,...open].map(row=>row[3]).filter(n=>n>=0))].sort((a,b)=>a-b)
   const neighbors=targets.map(n=>n+(doors.some(row=>row[3]===n&&row[4]==='gate')?'﹡':'')).join('、')
   assert.deepEqual(entries[id].split('|').slice(1,-1),['['+id+'](views/index.html#'+num+')',name,type,'B'+b,i+', '+j,String(cells),neighbors],name)
 }
 console.log('room register, wall themes and gate marks',rooms.length)
 const seen=new Set()
 for(const r of rooms)for(const prefix of ['','before-','after-','walls-','plan-','tour-']){
   const file='design/08-crypt/views/'+prefix+r.id+'.webp'
   const buf=fs.readFileSync(file)
   assert(buf.length>3000&&buf.toString('ascii',8,12)==='WEBP'&&buf.readUInt32LE(4)+8===buf.length,file)
   const hash=createHash('sha256').update(buf).digest('hex')
   assert(!seen.has(hash),'duplicate '+file)
   seen.add(hash)
 }
 console.log('unique images',seen.size)
 const walk=JSON.parse(fs.readFileSync('design/08-crypt/views/walk.json'))
 assert.deepEqual(walk.route,[0,2,3,6,3,2,0])
 assert(walk.frames>100&&walk.p95Ms>=walk.medianMs&&walk.medianMs>0)
 for(const id of new Set(walk.route)){
   const shot=fs.readFileSync('design/08-crypt/views/walk-'+id+'.jpg')
   assert(shot.length>3500&&shot.readUInt16BE()===0xffd8&&shot.readUInt16BE(shot.length-2)===0xffd9)
 }
 console.log('keyboard walk',walk.frames,'frames',walk.medianMs,'median ms',walk.p95Ms,'p95 ms')
 for(const phase of ['before','after','plan']){
   const frames=JSON.parse(fs.readFileSync('design/08-crypt/views/'+phase+'.json'))
   assert.equal(frames.length,rooms.length)
   let calls=0,triangles=0
   for(const r of rooms){
     const [id,batches,count,...sides]=frames[r.id]
     assert.equal(r.id,id)
     assert.equal(sides.length,phase==='after'?4:0)
     for(const [n,t,i,j] of [[batches,count],...sides]){
       assert(Number.isInteger(n)&&n>0&&Number.isInteger(t)&&t>0)
       if(i!=null)assert(a.zones.get(id).cells.some(c=>!c.step&&c.i===i&&c.j===j))
       calls=Math.max(calls,n)
       triangles=Math.max(triangles,t)
     }
   }
   console.log(phase,'peak calls',calls,'peak triangles',triangles)
 }
}

const d=cellarDirections(a.ports[0].cell)
assert.equal(d.size,a.tiles.size)
assert.deepEqual([a.zones.size,a.tiles.size,a.steps.length,a.survey.devices.length],[112,11448,19,7])
const plan=a.survey.plan
assert.deepEqual(a.ports.map(({cell:t,nx,nz})=>[t.id,t.v-46,t.u-1,-t.b,nx,nz]),plan.ports)
assert.equal(a.zones.get(plan.guard.room).type,'战斗')
const columns=new Map(),pairs=new Set()
for(const z of a.zones.values()){
 const reached=new Set([z.center])
 for(const t of reached){
   const key=t.i+256*t.j
   columns.set(key,(columns.get(key)||0)+1)
   for(const {to} of t.links){
     if(t.id===to.id)reached.add(to)
     else if(t.id<to.id)pairs.add(t.id*256+to.id)
   }
 }
 assert(!z.center.step&&reached.size===z.cells.length,z.name)
}
assert.equal(pairs.size,186)
assert.equal([...columns.values()].filter(n=>n>1).length,3385)
assert.equal(Math.max(...columns.values()),4)
const routes=plan.routes.map(ids=>{
 let steps=0
 for(let i=1;i<ids.length;i++){
   const go=cellarDirections(a.zones.get(ids[i]).center)
   steps+=go.get(a.zones.get(ids[i-1]).center).steps
 }
 return steps
})
assert.deepEqual(routes,[122,222,242])
console.log('routes',routes)

for(const {trigger,edge:e} of a.survey.devices){
 assert(d.has(trigger))
 const p={x:e.cell.x,y:e.h,z:e.cell.z}
 a.walk(p,e.other.x-p.x,e.other.z-p.z)
 assert.equal(a.at(p.x,p.z,p.y),e.cell)
 const detour=cellarDirections(e.cell).get(e.other)
 assert(detour.metres>7.6)
 console.log(e.gate.name,detour.metres.toFixed(2))
}
for(const aspect of [.45,1280/760]){
 const cam=new T.PerspectiveCamera(48,aspect,.12,1960)
 let peak=0,count=0,who
 for(const {id,center:t} of a.zones.values()){
   cam.position.set(t.x,t.h+1.68,t.z)
   for(const [yaw,pitch] of [a.survey.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
     cam.rotation.set(pitch,-yaw,0,'YXZ')
     cam.updateMatrixWorld()
     b.update(cam.position,.04,cam,t.h)
     let triangles=0,draws=0
     scene.traverseVisible(o=>{
       if(!o.isInstancedMesh||!o.count)return
       draws++
       triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
     })
     if(triangles>peak){peak=triangles;who=id}
     count=Math.max(draws,count)
   }
 }
 assert(peak>0&&peak<=450000&&count<=200)
 console.log(aspect,peak,count,who)
}
for(const coords of [[-471.2,744,-1274.65],[-471.2,1007,-1238]]){
 const c=a.zones.get(35).center,cam=new T.PerspectiveCamera(48,.45,.12,1960),target=new T.Vector3(...coords)
 cam.position.set(c.x,c.h+1.68,c.z);cam.lookAt(target);cam.updateMatrixWorld();b.update(cam.position,.1,cam,c.h)
 scene.updateMatrixWorld(true)
 const meshes=[]
 scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();meshes.push(o)}})
 const hit=new T.Raycaster(cam.position,target.clone().sub(cam.position).normalize(),.12).intersectObjects(meshes,false)[0]
 assert(hit&&hit.point.distanceTo(target)<2)
 console.log('sightline',hit?.point,hit?.point.distanceTo(target))
}
let links=0
for(const g of a.survey.devices)g.open=true
for(const t of a.tiles.values())for(const {to} of t.links){
 const p={x:t.x,y:t.h,z:t.z}
 for(const sign of [-1,1])for(let i=0;i<=10;i++){
   const x=t.x+(to.x-t.x)*i/20+sign*1.2*Math.sign(to.z-t.z)
   const z=t.z+(to.z-t.z)*i/20+sign*1.2*Math.sign(to.x-t.x)
   assert(a.clear(x,z,0,0,t.h+(to.h-t.h)*i/20),'clearance '+[t.id,t.i,t.j,to.i,to.j])
 }
 a.walk(p,to.x-p.x,to.z-p.z)
 assert(Math.hypot(p.x-to.x,p.z-to.z,p.y-to.h)<.01,'walk '+[t.id,t.i,t.j,to.id,to.i,to.j])
 links++
}
console.log('walked',links)
assert.equal(links,41036)
const matrix=o=>new T.Matrix4().fromArray(o.instanceMatrix.array)
for(const gate of a.survey.devices){
 const {edge:e}=gate
 const pos=new T.Vector3(e.x,e.h,e.z)
 const actors=scene.children.filter(o=>o.name.endsWith('· '+gate.name))
 assert(actors.length)
 gate.open=false
 b.update(pos,0)
 const start=actors.map(matrix)
 gate.open=true
 b.update(pos,1.6)
 assert(actors.some((o,i)=>matrix(o).elements[13]-start[i].elements[13]>6))
 assert.equal(cellarDirections(e.cell).get(e.other).steps,1)
}
for(const [name,room,index,axis,drop] of [['王椁倒冠',6,0,13,5.8],['冥河渡船',78,5,14,14]]){
 const o=scene.children.find(o=>o.name.endsWith(name)),g=a.survey.devices[index]
 const {x,h,z}=a.zones.get(room).center,pos=new T.Vector3(x,h,z)
 g.open=false
 b.update(pos,0)
 const start=matrix(o).elements[axis]
 g.open=true
 b.update(pos,5)
 assert(Math.abs(start-matrix(o).elements[axis]-drop)<.001,name)
}

// Exercise the real event dispatcher independently of the survey camera.
// Separate in-memory slots keep a battle or a full bag out of later rooms.
const pos=t=>({x:t.x,y:t.h,z:t.z})
const counts={宝箱:0,祭坛:0,休息:0,战斗:0}
for(const {id,type,name,center} of a.zones.values()){
 if(!(type in counts))continue
 const store=memory(),run=newRun(582340,store)
 enterCity(run)
 const visit=run.travel(12,pos(center),0)
 assert(visit.ok,name)
 if(type==='战斗'){
   if(id===plan.guard.room){
     const post=journey.patrol(12,a.zones.get(id))
     assert(post&&patrolLane(a,post)?.length>3.5,name+' patrol')
     assert.equal(visit.fieldPost.id,id)
     const guard=run.guardPose(visit.fieldPost,0)
     assert(run.fieldContact(guard,0,0)?.alert)
     assert(run.fieldContact(guard,0,.2)?.ok,name)
     assert.equal(run.state.battle.enemies.length,2)
   }else{
     // Walk inside the furnished room, counting actual travel, not key presses.
     const p=pos(center)
     assert(!visit.fieldPost&&!run.patrol(12,run.map.zones.get(id)),name)
     assert.equal(run.risk,'low',name)
     for(let i=0;i<900&&!run.state.battle;i++){
       const {x,z}=p
       a.walk(p,i%8<4?.2:-.2,0)
       run.enter(p,0)
       run.walkRisk(p,0,Math.hypot(p.x-x,p.z-z))
     }
     assert(run.state.battle?.encounterContext.roaming,name)
   }
   assert.equal(run.state.battle.zone,12)
   assert.equal(run.state.battle.node,id)
 }else{
   assert.equal(run.prompt(),{宝箱:'开启宝箱',祭坛:'触碰祭坛',休息:'休息并存档'}[type])
   const result=run.interact()
   assert(result.ok&&(type==='休息'?result.rest:result.loot),name)
   const loaded=newRun(582340,store),where=loaded.begin()
   assert.deepEqual(where,{...pos(center),yaw:0})
   loaded.enter(where,0)
   assert.equal(loaded.prompt(),type==='休息'?'休息并存档':'',name)
 }
 counts[type]++
}
assert.deepEqual(counts,{宝箱:10,祭坛:4,休息:5,战斗:16})
const walker=newRun()
enterCity(walker)
for(const port of a.ports){
 const back=walker.area(port.to).ports.find(p=>p.to===12&&p.room===port.dest)
 for(const [area,p,to] of [[12,port,port.to],[port.to,back,12],[12,port,port.to]]){
   assert(walker.travel(area,pos(p.cell),0).ok)
   assert.equal(walker.passage()?.to,to)
 }
}
console.log('events',counts,'bidirectional portals',a.ports.length)
