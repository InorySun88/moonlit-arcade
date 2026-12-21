// Run from the repository root. --preview uses the isolated district harness.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import * as plan from '../../dist/archive-plan.js'
import {aisles} from '../../dist/archive-displays.js'
const preview=process.argv.includes('--preview')
const root=new URL(preview?'../../.qa/preview/':'../../dist/',import.meta.url)
const load=name=>import(new URL(name+'.js',root))
const read=name=>fs.readFileSync(new URL(name,root),'utf8')
const data=name=>JSON.parse(read(name+'.json'))
const context=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(src),context)
globalThis.SoulGame=context.SoulGame
const {createJourney}=await load('rpg'),{buildMap}=await load('area')
const {cellarDirections}=await load('cellar-floor')
const {buildCastle}=await load('castle'),{solidKit}=await load('geometry'),{lighting}=await load('light')
const world=data('rules/world-map'),outer=buildMap(data('area'))
const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const run=store=>createJourney(world,outer,store,16)
const trip=run(storage)
const a=preview?(await load('preview-area')).previewArea(trip.area(1)):trip.area(3)
assert(a.archive&&a.archive===a.survey,'Requires the shared district runtime or --preview')
const T=await load('vendor/three'),scene=new T.Scene()
const kit=solidKit(data('sculta'))
if(!preview)await (await load('district-painters')).readPainter(3)
const castle=buildCastle(scene,a,kit,lighting(scene,{}))
const c=id=>a.zones.get(id).center
assert.equal(a.zones.size,109)
assert.equal(a.tiles.size,10325)
assert.equal(a.steps.length,20)
// Each repeat of the stair runner covers one bay and 28 risers.
for(const s of a.steps){
  assert.equal(s.count,196)
  assert(Math.abs(s.length-7*7.6)<.001&&Math.abs(s.h-s.base-7*4.48)<.001)
}
assert.equal(a.arches.length,173)
assert.equal(plan.elevations.length,a.zones.size)
assert.equal(new Set(plan.displays.map(d=>d[3])).size,a.zones.size)
let runners=0
const rooms=[],images=new Set()
const gallery=new URL('index.html',import.meta.url)
const html=fs.readFileSync(gallery,'utf8')
const poses=JSON.parse(html.match(/^const poses=(.*)$/m)[1])
assert.equal(poses.length,109)
function checkImage(name,w,h){
  const file=fs.readFileSync(new URL(name+'.webp',gallery))
  assert(file.toString('ascii',8,12)==='WEBP'&&file.readUInt32LE(4)===file.length-8,name)
  const extended=file.toString('ascii',12,16)==='VP8X'
  const width=extended?file.readUIntLE(24,3)+1:file.readUInt16LE(26)
  const height=extended?file.readUIntLE(27,3)+1:file.readUInt16LE(28)
  assert(w?width===w&&height===h:width>=1536&&height>=880,name+' size')
  images.add(createHash('sha256').update(file).digest('hex'))
}
for(const z of a.zones.values()){
  assert.match(plan.elevations[z.id],/^[ABWRTPD]{4}$/)
  if(!['sky','entry','well'].includes(z.kind)&&z.id!==37){
    const carpet=aisles(z)
    assert(carpet.has(z.center),z.name+' missing runner')
    for(const t of z.cells)if(!t.step){
      for(const {to} of t.links)if(to.zone!==z||to.step){
        const side=to.j>t.j?1:to.i>t.i?2:to.j<t.j?4:8
        assert(carpet.get(t)&side,z.name+' runner misses door or stair')
        runners++
      }
      for(const e of t.sides)if(e.port){
        assert(carpet.get(t)&(e.nx===1?2:4),z.name+' runner misses port')
        runners++
      }
    }
  }
  const objects=a.blocks.filter(b=>b.fixture&&b.layer===z.h&&a.at(b.x,b.z,b.layer)?.zone===z)
  assert(objects.length>=2,z.name+' missing work bays')
  const [east,north,,feature]=plan.displays[z.id]
  const first=objects.find(o=>o.fixture!=='throne')
  assert(Math.hypot(first.x-z.x-3.8*east,first.z-z.z+3.8*north)<.01,z.name+' primary exhibit')
  // Follow a ray from the encounter to the near face of the exhibit.
  const dx=first.x-z.x,dz=first.z-z.z,s=Math.sin(first.angle),c=Math.cos(first.angle)
  const end=1-Math.min((first.rx+.17)/Math.abs(dx*c-dz*s),(first.rz+.17)/Math.abs(dz*c+dx*s))
  for(let i=1;i<=50;i++){
    assert(a.clear(z.x+dx*i*end/50,z.z+dz*i*end/50,.16,2.1,z.h),z.name+' blocked sightline')
  }
  const footprints=[]
  for(const b of objects){
    assert(!a.clear(b.x,b.z,.29,0,b.layer),z.name+' missing collision')
    const turn=b.angle/(Math.PI/2)
    assert(Number.isInteger(turn),z.name+' unaligned furniture')
    const [rx,rz]=turn%2?[b.rz,b.rx]:[b.rx,b.rz]
    for(const p of footprints)
      assert(Math.abs(b.x-p.x)>=rx+p.rx||Math.abs(b.z-p.z)>=rz+p.rz,z.name+' furniture overlap')
    footprints.push({x:b.x,z:b.z,rx,rz})
  }
  const [x,y,yaw,pitch,eye]=poses[z.id]
  assert([x,y,yaw,pitch,eye,...plan.views[z.id]].every(Number.isFinite))
  assert(a.at(z.x+x,z.z+y,z.h)?.zone===z&&a.clear(z.x+x,z.z+y,.17,eye,z.h),z.name+' camera')
  checkImage(z.id)
  checkImage('field/'+z.id,1120,672)
  checkImage('field/'+z.id+'-old',840,504)
  checkImage('field/'+z.id+'-walk',360,800)
  checkImage('field/'+z.id+'-walls',1280,768)
  checkImage('field/'+z.id+'-top',1024,1024)
  checkImage('field/'+z.id+'-facades',1408,1024)
  const gaps=[]
  for(const t of z.cells){
    if(t.step)continue
    for(const {to:q,gate} of t.links){
      if(q.zone===z&&!q.step)continue
      let last=t,dest=q
      while(dest.step){
        const next=dest.links.find(e=>e.to!==last).to
        last=dest
        dest=next
      }
      const label=q.step?dest.h>z.h?'上阶':'下阶':gate?gate.name:''
      gaps.push([t.i,t.j,q.i-t.i,q.j-t.j,dest.id,label])
    }
    for(const e of t.sides)if(e.port){
      const b=trip.area(e.port.to).area
      gaps.push([t.i,t.j,e.nx,-e.nz,null,b.number+' '+b.name])
    }
  }
  assert(gaps.length,z.name+' missing entrance')
  assert.equal(gaps.some(g=>g[5]==='上阶'),z.cells.some(t=>t.step))
  if(z.cells.some(t=>t.step))checkImage('field/'+z.id+'-stairs',1280,384)
  const furniture=objects.map(b=>[+((b.x/7.6)-plan.east).toFixed(3),+(-b.z/7.6-plan.north).toFixed(3),
    b.fixture,Math.round(b.angle*2/Math.PI),b.rx,b.rz])
  const control=a.survey.devices.find(g=>g.trigger.zone===z)
  const device=control&&[control.name,control.trigger.i,control.trigger.j]
  const prize=z.name.match(/「(.+?)」/)?.[1]
  const chests=z.type==='宝箱'?z.cells.filter(t=>t===z.center||
    trip.room(z.id,3).events.some(e=>e.type==='chest'&&e.cell===t.cell)).map(t=>[t.i,t.j]):undefined
  if(z.type.includes('Boss')){
    const giant=z.type==='主Boss'
    const x=z.focus.x+(giant?.43:.33),v=z.focus.z+(giant?.64:-1.62)
    assert(a.at(x,v,z.h)?.zone===z&&a.clear(x,v,giant?2.24:.82,0,z.h),z.name+' actor')
    const yaw=plan.views[z.id][0]
    assert((x-z.x)*Math.sin(yaw)-(v-z.z)*Math.cos(yaw)>(giant?12:3.5),z.name+' camera')
  }
  rooms.push({id:z.id,name:plan.sites[z.id].name,level:z.level,height:+z.h.toFixed(2),type:z.type,feature,prize,device,chests,
    center:[z.i,z.j],area:z.footprint,gaps,furniture})
}
assert.equal(images.size,783,'Duplicate evidence')
const fittings=rooms.flatMap(r=>r.furniture)
const models=new Set(fittings.map(f=>f[2]))
assert.equal(models.size,29)
assert.equal(fittings.length,1629)
console.log({images:images.size,fittings:fittings.length,models:models.size,runners})
assert.equal(rooms.filter(r=>r.device).length,7)
assert.equal(rooms.flatMap(r=>r.gaps).filter(g=>g[5]?.endsWith('阶')).length,40)
assert.equal(rooms.flatMap(r=>r.gaps).filter(g=>g[4]===null).length,2)
assert.equal(rooms.filter(r=>r.prize).length,4)
for(const r of rooms)for(const [,,,,id,label] of r.gaps){
  if(id!==null)assert(rooms[id].gaps.some(g=>g[4]===r.id),r.name+' missing return from '+id)
  else assert(label)
}
const updated=html.replace(/const rooms=.*\n/,'const rooms='+JSON.stringify(rooms)+'\n')
if(process.argv.includes('--write'))fs.writeFileSync(gallery,updated)
else assert(html===updated,'Regenerate the gallery with --write')

assert.deepEqual(a.ports.map(({cell:t,nx,nz})=>[t.id,t.v-46,t.u-1,-t.b,nx,nz]),plan.ports)
assert.equal(a.survey.devices.length,7)
assert.equal(cellarDirections(c(10)).size,a.tiles.size)
for(const z of a.zones.values()){
  assert(!z.center.step)
  const seen=new Set([z.center])
  for(const t of seen)for(const {to} of t.links)if(to.zone===z)seen.add(to)
  assert.equal(seen.size,z.cells.length,z.name)
}
const lengths=plan.routes.map(path=>path.slice(1).reduce((sum,id,k)=>
  sum+cellarDirections(c(id)).get(c(path[k])).steps,0))
assert.deepEqual(lengths,[85,181,243])
for(const {name,edge:{cell:t,other:b}} of a.survey.devices){
  const metres=cellarDirections(t).get(b).metres
  assert(metres>150,name)
  for(const [u,v] of [[t,b],[b,t]]){
    const p={x:u.x,y:u.h,z:u.z}
    a.walk(p,v.x-u.x,v.z-u.z)
    assert(a.at(p.x,p.z,p.y)===u,name)
  }
}
for(const g of a.survey.devices)g.open=true
let edges=0
for(const t of a.tiles.values())for(const {to:b} of t.links){
  const dx=b.x-t.x,dz=b.z-t.z,p={x:t.x,y:t.h,z:t.z}
  a.walk(p,dx,dz)
  assert(Math.hypot(p.x-b.x,p.z-b.z,p.y-b.h)<.02,'Blocked '+[t.id,t.i,t.j,b.id])
  for(const s of [-1,1])for(let k=0;k<=10;k++){
    const x=t.x+dx*k/10+s*1.2*dz/7.6,z=t.z+dz*k/10-s*1.2*dx/7.6
    assert(a.clear(x,z,.29,0,t.h+(b.h-t.h)*k/10),'Clearance '+[t.id,t.i,t.j,s])
  }
  edges++
}
assert.equal(edges,36668)
console.log({rooms:a.zones.size,tiles:a.tiles.size,edges,lengths})
for(const aspect of [360/800,1280/760]){
  const cam=new T.PerspectiveCamera(48,aspect,.12,1960)
  let peak=0,batches=0
  for(const {id,center:t} of a.zones.values()){
    cam.position.set(t.x,t.h+1.68,t.z)
    for(const [yaw,pitch] of [plan.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
      cam.rotation.set(pitch,-yaw,0,'YXZ')
      cam.updateMatrixWorld()
      castle.update(cam.position,.04,cam,t.h)
      let triangles=0,draws=0
      scene.traverseVisible(o=>{
        if(!o.isInstancedMesh||!o.count)return
        draws++
        triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
      })
      assert(draws>0&&draws<=200&&triangles<=450000,'View '+[id,yaw,aspect])
      peak=Math.max(peak,triangles)
      batches=Math.max(batches,draws)
    }
  }
  console.log({aspect,peak,batches})
}
const targets=[new T.Vector3(-471.2,744,-1201.35),new T.Vector3(380,452,-958.13)]
for(const [i,id] of [104,93].entries()){
  const t=c(id),cam=new T.PerspectiveCamera(48,.45,.12,1960),target=targets[i]
  cam.position.set(t.x,t.h+1.68,t.z)
  cam.lookAt(target)
  cam.updateMatrixWorld()
  castle.update(cam.position,.01,cam,t.h)
  scene.updateMatrixWorld(true)
  const models=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();models.push(o)}})
  const ray=new T.Raycaster(cam.position,target.clone().sub(cam.position).normalize(),.12)
  const hit=ray.intersectObjects(models,false)[0].point
  assert(hit.distanceTo(target)<1,'Obstructed '+id)
  assert(Math.abs(targets[1-i].clone().project(cam).x)>1)
  console.log(id,hit.toArray())
}

// Use the same journey and mounted collision index as the room survey.
// Give each encounter a private copy of the save just after the seventh lock.
if(!preview){
  const {enterCity}=await import('../../check-castle.mjs')
  const point=t=>({x:t.x,y:t.h,z:t.z})
  const visit=(t,j=trip)=>assert(j.travel(3,point(t),0).ok,'Travel '+t.id)
  const locks=a.survey.devices
  for(let mask=127;mask>=0;mask--){
    for(const [i,g] of locks.entries())g.open=!!(mask&1<<i)
    for(const {open,edge:{cell:t,other:b}} of locks){
      for(const [u,v] of [[t,b],[b,t]]){
        const p=point(u)
        a.walk(p,v.x-u.x,v.z-u.z)
        assert(a.at(p.x,p.z,p.y)===(open?v:u),'Lock state '+mask+' in '+t.id)
      }
    }
  }
  enterCity(trip)
  for(const p of a.ports){
    visit(p.cell)
    assert(trip.passage()===p)
    const back=trip.area(p.to).ports.find(q=>q.to===3&&q.room===p.dest&&q.dest===p.room)
    assert(trip.travel(p.to,point(back.cell),back.yaw).ok&&trip.passage()===back)
    visit(p.cell)
  }
  const {fieldEvents}=await load('field'),stage=new T.Scene()
  const events=fieldEvents(stage,trip,kit,{brocade:new T.Texture()})
  const gift=stage.children[0]
  const actions={宝箱:'开启宝箱',休息:'休息并存档',祭坛:'触碰祭坛'}
  const counts={宝箱:0,休息:0,祭坛:0}
  let chestCells=0
  function checkChest(t){
    for(let k=0;k<32;k++){
      const dir=2*Math.PI*k/32
      events.update('free',0,point(t),dir)
      events.update('walk',0,point(t),dir)
      const {x,y,z}=gift.position
      assert(gift.visible&&a.at(x,z,y)===t&&a.clear(x,z,.57,0,y),t.id+' chest')
      assert(Math.abs(Math.hypot(x-t.x,z-t.z)-2.29)<.01,t.id+' chest fell back onto player')
    }
    chestCells++
  }
  for(const z of a.zones.values())if(actions[z.type]){
    visit(z.center)
    assert.equal(trip.prompt(),actions[z.type],z.name)
    if(z.type==='宝箱')checkChest(z.center)
    const result=trip.interact()
    assert(result.ok&&(z.type!=='休息'||result.rest),z.name)
    counts[z.type]++
  }
  assert.deepEqual(counts,{宝箱:8,休息:6,祭坛:5})
  const anchor={...trip.place}
  for(const g of locks){
    visit(g.trigger)
    assert.equal(trip.prompt(),g.name)
    assert(trip.interact().cut&&g.open)
  }
  // Stair sections never spend the walking encounter budget.
  for(const t of a.tiles.values())if(t.step){
    visit(t)
    assert.equal(trip.risk,'safe')
    trip.walkRisk(point(t),0,7.6)
    assert(!trip.state.battle&&!trip.state.roomExploration.fieldRisk)
  }
  let roaming=0
  function engage(j,id){
    const t=j.map.zones.get(id).center
    visit(t,j)
    if(t.zone.type==='战斗'&&id!==plan.guard.room&&id!==42){
      // Entering the cell no longer starts ordinary fights. Pace across
      // its central aisle using actual displacement with the models mounted.
      assert(!j.patrol(3,t.zone)&&!j.guardPost&&!j.state.battle)
      const p=point(t)
      for(let i=0;i<96&&!j.state.battle;i++){
        const x=p.x
        a.walk(p,t.x+(i%2?-1:1)-p.x,0)
        j.walkRisk(p,0,Math.abs(p.x-x))
      }
      assert(j.state.battle?.encounterContext.roaming,t.zone.name)
      roaming++
    }else if(j.guardPost){
      const actor=j.guardPose(j.guardPost,0)
      assert(a.clear(actor.x,actor.z,.29,0,t.h),t.zone.name+' patrol')
      assert(j.fieldContact(actor,0,0)?.alert)
      assert(j.fieldContact(actor,0,.2).ok)
    }
    if(!j.state.battle)return j.interact()
  }
  let battles=0,rituals=0
  for(const z of a.zones.values()){
    if(!['战斗','精英','主Boss','隐藏Boss'].includes(z.type))continue
    const copy={...storage},j=run(copy)
    j.begin()
    assert(j.map.archive.devices.every(g=>g.open))
    const result=engage(j,z.id)
    if(z.type==='隐藏Boss'){
      assert(!result.ok&&/月影钥匙|深渊刻印/.test(result.reason),z.name)
      j.state.relics.push('月影钥匙','深渊刻印')
      j.state.bosses['3:37']=true
      const boss='secret_3_'+(z.id-38),{id,stage}=context.SoulGame.getContent().monsters[boss].trial
      if(stage>1){
        assert.match(j.interact().reason,/前一阶段/)
        j.state.trials[id]={stage:stage-1}
      }
      assert(j.interact().ok,z.name+' with relics')
      assert.equal(j.state.battle?.monsterId,boss,z.name)
      rituals++
    }
    assert.equal(j.state.battle?.zone,3,z.name)
    if(z.id===42){
      assert.equal(j.state.battle.encounterContext.worldEventId,'wing_3_42')
      assert.equal(j.state.battle.monsterId,'mob_3_1')
    }
    assert.equal(run(copy).state.battle?.node,z.id,z.name+' saved battle')
    battles++
    if(z.id===plan.guard.room){
      assert.equal(j.state.battle.enemies.length,1)
      j.state.hp=1
      for(let i=0;j.state.battle&&i<16;i++){
        j.state.battle.heat=100
        assert(j.dispatch({type:'endTurn'}).ok)
      }
      assert(j.state.gameOver)
      const retry=run(copy)
      retry.begin()
      assert.deepEqual(retry.leave(),anchor)
      assert(retry.map.archive.devices.every(g=>!g.open))
      engage(retry,z.id)
      assert.equal(retry.state.battle.enemies.length,2)
    }
  }
  assert.deepEqual([battles,rituals,roaming],[29,3,17])
  console.log({ports:a.ports.length,gateStates:128,actions:counts,battles,rituals,roaming,rollback:true})

  // A single continuous save. Only the key from 01 is supplied. Earn the
  // lord flag, the abyss mark and every trial stage through actual victories.
  if(process.argv.includes('--campaign')){
    const j=run({...storage}),seen=new Set()
    j.begin()
    j.state.relics.push('月影钥匙')
    const zones=[...j.map.zones.values()],rest=zones.find(z=>z.type==='休息')
    const ids=type=>zones.filter(z=>z.type===type).map(z=>z.id)
    const ordinary=ids('战斗').filter(id=>id!==plan.guard.room&&id!==42)
    function play(id){
      visit(rest.center,j)
      assert(j.interact().rest)
      engage(j,id)
      assert(j.state.battle,'No battle in '+id)
      if(j.state.battle.encounterContext.roaming){
        for(const e of j.state.battle.enemies)seen.add(e.monsterId)
      }
      for(let i=0;j.state.battle&&i<110;i++)assert(j.dispatch({type:'auto'}).ok)
      assert(j.receipt,'No result in '+id)
      const won=j.receipt.outcome==='win'
      j.leave()
      return won
    }
    for(const id of ordinary)assert(play(id),'Walking fight '+id)
    assert.equal(seen.size,10)
    for(const id of [plan.guard.room,42,...ids('精英'),37,38,39,40]){
      // Rest and earn experience in the stacks before a rematch.
      if(!play(id)){
        for(const room of ordinary.slice(0,5))assert(play(room))
        assert(play(id),'Rematch '+id)
      }
    }
    assert(j.state.relics.includes('深渊刻印')&&j.state.bosses['3:37'])
    assert.equal(j.state.trials.evolution_boss_lord_3.stage,3)
    console.log('Archive campaign cleared, roaming roster',seen.size,'trial stage',3)
  }
  // Room 5 has a regular chest as well as six named gear caches.
  for(const [i,j] of rooms[5].chests){
    const t=a.zones.get(5).cells.find(c=>c.i===i&&c.j===j)
    visit(t)
    assert.equal(trip.prompt(),actions.宝箱)
    if(t!==t.zone.center)checkChest(t)
    assert(trip.interact().ok&&!trip.prompt())
  }
  assert.equal(chestCells,13)
  visit(c(41))
  assert.equal(trip.state.worldState.receipts.wing_3_41.status,'done')
  console.log({chestCells,angles:32,dialogue:41})
}
