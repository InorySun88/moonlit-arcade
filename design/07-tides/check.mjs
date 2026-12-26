// Run from the checkout root. --preview selects the coordinator's isolated build.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {routes,guard,ports} from '../../dist/tides-plan.js'
const preview=process.argv.includes('--preview')
if(!preview)await import('../../test-district-painters.mjs')
const root=preview?'.qa/preview/':'dist/'
const read=f=>fs.readFileSync(root+f,'utf8')
const load=f=>import('../../'+root+f+'.js')
const box=vm.createContext({console,structuredClone})
for(const [,f] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(f),box,{filename:f})
globalThis.SoulGame=box.SoulGame
const {buildMap}=await load('area'),{createJourney}=await load('rpg')
const world=JSON.parse(read('rules/world-map.json'))
assert.equal(world.zones[5].rooms[guard.room].type,'战斗')
assert.equal(world.zones[5].rooms[guard.room].events.length,0)
const memory={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
const newTrip=()=>createJourney(world,buildMap(JSON.parse(read('area.json'))),memory,16)
const trip=newTrip()
const area=preview?(await load('preview-area')).previewArea(trip.area(1)):trip.area(5)
const {zones,tiles,steps,survey:{devices}}=area
// The painter must also accept edited/sparse tile maps. Compare with an independent
// grouped reference, including exactly coincident floors and repeated tile objects.
if(!preview){
  const {crownHeights}=await load('tides')
  function compareCrowns(tiles){
    const byColumn=new Map(),want=[]
    for(const t of tiles.values()){
      const k=t.j*256+t.i
      if(!byColumn.has(k))byColumn.set(k,[])
      byColumn.get(k).push(t)
    }
    for(const col of byColumn.values())for(const t of col)if(!t.step){
      const kind=t.zone.kind
      let h=({wheel:48,river:24,ferry:42})[kind]??(t.id===86||t.id===98?27:kind==='canal'?20:kind==='silt'?10.6:15.6)
      for(const q of col)if(q.h>t.h)h=Math.min(h,q.h-t.h-(q.step?4:1.75))
      want[t.id]=Math.min(want[t.id]??h,h)
    }
    assert.deepEqual(crownHeights({tiles}),want)
  }
  compareCrowns(area.tiles)
  const t=area.zones.get(0).center,lower={...t,id:86,h:-21.8},upper={...t,id:98,h:-9.2}
  const stair={...upper,h:-7.7,step:true},far={...upper,i:1e8+.5},same={...t,h:lower.h}
  compareCrowns(new Map())
  compareCrowns(new Map([[3,upper],[90,lower],[91,stair],[93,lower],[999,far],[28,same],[53,upper]]))
  compareCrowns(new Map([[2,stair],[3,far],[5,{...stair,h:stair.h+1}]]))
}
assert.deepEqual([zones.size,tiles.size,steps.length],[117,9778,19])
assert.deepEqual(area.ports.map(({room,cell:t,nx,nz})=>[room,t.v-46,t.u-1,t.level-1,nx===0?0:nx,nz===0?0:nz]),ports)
const T=await load('vendor/three'),{lighting}=await load('light'),{buildCastle}=await load('castle')
const {solidKit}=await load('geometry'),{towerSite}=await load('avenue-plan')
const kit=solidKit(JSON.parse(read('sculta.json')))
const scene=new T.Scene(),light=lighting(scene,{}),castle=buildCastle(scene,area,kit,light)
// Match each authored placement to a real collider, independently of build order.
const {displays,floors}=await load('tides-displays')
const sections=new Set(),styles=new Map()
for(const zone of zones.values()){
  const {id,center:t,name,kind}=zone
  const middle=kind==='river'?-23:['wheel','ferry'].includes(kind)?0:Infinity
  const visited=new Set()
  sections.add(floors[id])
  for(const run of floors[id].split(' | ')){
    const [style,...points]=run.split(' ')
    assert(/^[WIMTV]$/.test(style)&&points.length>=4&&points.length%2===0,name)
    const coords=points.map(Number)
    assert(coords.every(x=>Number.isInteger(x)&&Math.abs(x%2)===1),name)
    function corner(u,v){
      const key=u+','+v
      assert(!visited.has(key),name+' crossing '+key)
      visited.add(key)
      for(const i of [-1,1])for(const j of [-1,1]){
        const q=area.at(t.x+3.8*(u+i),t.z-3.8*(v+j),t.h)
        assert(q?.zone===zone&&!q.step&&q.h===t.h,name+' outside '+key)
      }
    }
    let [u,v]=coords
    corner(u,v)
    for(let i=2;i<coords.length;i+=2){
      const du=coords[i]-u,dv=coords[i+1]-v
      assert((du===0)!==(dv===0),name+' invalid segment')
      assert((t.i+u/2-middle)*(t.i+coords[i]/2-middle)>0,name+' over central walk')
      const n=(Math.abs(du)+Math.abs(dv))/2
      styles.set(style,(styles.get(style)||0)+n)
      for(let j=0;j<n;j++){
        u+=2*Math.sign(du);v+=2*Math.sign(dv)
        corner(u,v)
      }
    }
  }
}
assert.equal(sections.size,117)
console.log('Floor layouts / spans',sections.size,Object.fromEntries(styles))
const rooms=new Set(),focals=new Set(),models=new Set(),facades=new Set()
const extents=area.blocks.map(b=>{
  const c=Math.abs(Math.cos(b.angle||0)),s=Math.abs(Math.sin(b.angle||0))
  return {...b,w:c*b.rx+s*b.rz,d:c*b.rz+s*b.rx,padding:.29*(c+s)}
})
const objects=new Set(extents.filter(b=>b.angle!==undefined&&b.layer!==undefined))
const count=objects.size
let clearance=Infinity
for(const {id,name,center:t} of zones.values()){
  const [walls,...items]=displays[id]
  assert.equal(walls.split(' ').length,4,name)
  assert(items.length>=4,name)
  rooms.add(items.join('/'))
  facades.add(walls)
  focals.add(items[0].split(' ')[0])
  const used=new Set()
  for(const item of items){
    const [model,east,north,angle]=item.split(' ')
    assert(!used.has(model),name+' repeated '+model)
    used.add(model)
    models.add(model)
    const x=t.x+3.8*east,z=t.z-3.8*north
    const b=[...objects].find(o=>o.layer===t.h&&Math.abs(o.x-x)<1.5&&Math.abs(o.z-z)<1.5)
    assert(b&&b.angle===angle*Math.PI/180&&b.top>0&&b.top<6.6,name+' missing collider '+item)
    objects.delete(b)
    // clear() expands both local box axes by the avatar radius before rotation.
    // Require a continuous aisle even between the walk probes on a tile link.
    const gap=3.8-Math.max(Math.abs(b.x-x)+b.w,Math.abs(b.z-z)+b.d)-b.padding
    assert(gap>=1.2,name+' intrudes into aisle '+item)
    clearance=Math.min(clearance,gap)
    for(const u of [-1,1])for(const v of [-1,1]){
      const tile=area.at(b.x+u*b.w,b.z+v*b.d,t.h)
      assert(tile?.id===id&&tile.h===t.h&&!tile.step,name+' over boundary '+item)
    }
    assert(!area.clear(x,z,.29,0,t.h),name+' walk through '+item)
    const occupied={x,y:t.h,z},original=area.at(x,z,t.h)
    area.walk(occupied,0,0)
    assert(area.at(occupied.x,occupied.z,occupied.y)===original&&
      area.clear(occupied.x,occupied.z,.29,0,occupied.y),name+' recovery '+item)
    const collision=extents.find(o=>o!==b&&Math.abs(o.layer-t.h)<=3&&
      Math.abs(o.x-b.x)<o.w+b.w+.12&&Math.abs(o.z-b.z)<o.d+b.d+.12)
    assert(!collision,name+' overlap '+item)
  }
}
assert.equal(objects.size,0)
assert.deepEqual([rooms.size,facades.size,focals.size],[117,117,117])
console.log('Room layouts / wall sets / landmarks / models / placements / min offset',rooms.size,facades.size,focals.size,models.size,count,clearance.toFixed(3))
// Do not count a contiguous hall, a channel edge or a door as missing masonry.
const faces=new Set(),solid=new Set()
const cabinets=area.blocks.filter(b=>b.rx===.68&&b.rz===3.04||b.rz===.68&&b.rx===3.04)
for(const e of area.walls){
  if(e.open||e.port||e.stair||e.door)continue
  for(const t of [e.cell,e.other]){
    if(!t||t.step)continue
    const s=e.cell===t?1:-1,face=t.id*4+(e.nx?2-s*e.nx:1+s*e.nz)
    solid.add(face)
    const x=e.x-s*.68*e.nx,z=e.z-s*.68*e.nz
    if(cabinets.some(b=>b.layer===t.h&&Math.abs(x-b.x)<.001&&Math.abs(z-b.z)<.001))faces.add(face)
  }
}
assert.deepEqual(faces,solid)
console.log('Decorated bays / solid sides / open sides',cabinets.length,faces.size,zones.size*4-faces.size)

const {cellarDirections}=await load('cellar-floor')
const center=id=>zones.get(id).center,home=()=>cellarDirections(center(0))
const closed=home()
assert.equal(closed.size,tiles.size)
// The live lord uses the offsets and collision radius from field.js. The tour
// hides her, so verify her physical footprint independently of the screenshots.
const lake=zones.get(52),lord={x:lake.focus.x+.43,z:lake.focus.z+.64}
assert(area.at(lord.x,lord.z,lake.h)?.zone===lake&&area.clear(lord.x,lord.z,2.24,0,lake.h))
assert(lake.z-lord.z>9&&Math.abs(lord.x-lake.x)>2.24+1.2)
for(const t of lake.cells)for(const {to} of t.links){
  const x=Math.max(Math.min(t.x,to.x),Math.min(lord.x,Math.max(t.x,to.x)))
  const z=Math.max(Math.min(t.z,to.z),Math.min(lord.z,Math.max(t.z,to.z)))
  assert(Math.hypot(x-lord.x,z-lord.z)>2.24+1.2,'Lord blocks the route')
}
for(const id of [53,54,55]){
  const z=zones.get(id),[a]=area.survey.views[id]
  const x=z.focus.x+.33,y=z.focus.z-1.62
  const dx=x-z.x,dz=y-z.z
  assert(area.clear(x,y,.75,0,z.h)&&area.at(x,y,z.h)?.zone===z,z.name+' trial placement')
  assert(dx*Math.sin(a)-dz*Math.cos(a)>1&&dx*Math.cos(a)+dz*Math.sin(a)<-.5,z.name+' is behind avatar')
}
const cols=new Map(),pairs=new Set()
for(const t of tiles.values()){
  const key=t.i+256*t.j,col=cols.get(key)||[]
  assert(col.every(q=>Math.abs(q.h-t.h)>8.9))
  col.push(t);cols.set(key,col)
  if(t.step)assert.equal(t.links.length,2)
  for(const {to} of t.links)if(to.id>t.id)pairs.add(t.id*256+to.id)
}
console.log('Stacked positions / deepest stack / room pairs / treads',
  [...cols.values()].filter(c=>c.length>1).length,Math.max(...Array.from(cols.values(),c=>c.length)),pairs.size,steps.reduce((n,s)=>n+s.count,0))
for(const route of routes){
  let length=0
  for(let i=1;i<route.length;i++){
    const goal=center(route[i]),path=cellarDirections(goal)
    for(let t=center(route[i-1]);t!==goal;t=path.get(t).to){
      if(i<route.length-1)assert.notEqual(t.id,52,'Passed the lord before finishing the side route')
      length++
    }
  }
  console.log('Via',route.join('–'),length,'return',closed.get(center(route.at(-1))).steps)
}
const point=t=>new T.Vector3(t.x,t.h,t.z)
for(const g of devices){
  const {cell:t,other:q}=g.edge
  for(const [a,b] of [[t,q],[q,t]]){
    const p=point(a)
    area.walk(p,b.x-a.x,b.z-a.z)
    assert.equal(area.at(p.x,p.z,p.y)?.id,a.id)
  }
  const detour=cellarDirections(q).get(t).metres
  assert(detour>150)
  const grate=scene.getObjectByName('Outer Wall · '+g.name)
  const y=()=>grate.instanceMatrix.array[13]
  const pos=point(t)
  castle.update(pos,.04)
  const start=y()
  g.open=true
  castle.update(pos,.69)
  assert(y()>start+2&&y()<start+4)
  castle.update(pos,.71)
  assert(y()>start+6)
  const before=closed.get(g.trigger).steps,after=home().get(g.trigger).steps
  assert(before>after)
  console.log(g.name,before,after,detour.toFixed(1)+' m')
  g.open=false
  castle.update(pos,.04)
  assert.equal(y(),start)
}
const rotor=scene.getObjectByName('Outer Wall · 逆潮轮')
const spray=scene.getObjectByName('Outer Wall · 溢水')
// A second, closed-stage instance must own its buffers, not the shared kit's.
// Count two ornaments on this wheel only; other parts of the area's art are free to change.
if(!preview){
  const {buildWheel}=await load('tides-wheel'),localKit={...kit},copy=new T.Group()
  let bakes=0
  for(const key of ['star','archivolt']){
    localKit[key]=Object.create(kit[key])
    localKit[key].clone=()=>{bakes++;return kit[key].clone()}
  }
  buildWheel({scene:copy,stage:{value:1},kit:localKit,m:light.surfaces,put(){},
    cube:new T.BoxGeometry(),plane:new T.PlaneGeometry(),drum:new T.CylinderGeometry(1,1,1,10),
    layout:{survey:{devices:[{open:true}]},block:()=>({})}})
  assert(bakes<=4,`Expected at most two sides per ornament; got ${bakes} bakes`)
  const wheels=[scene,copy].map(parent=>parent.children.filter(o=>o.name===rotor.name))
  assert(wheels.every(w=>w.length===4))
  assert(copy.children.every(o=>!o.visible))
  const streams=g=>[g.index,...Object.values(g.attributes)].filter(Boolean)
  const {plain,bronze,glow}=light.surfaces
  for(const group of wheels)assert.deepEqual(group.map(o=>o.material),[plain,bronze,bronze,glow])
  const buffers=new Set(Object.values(kit).flatMap(g=>streams(g).map(a=>a.array.buffer)))
  for(const group of wheels)for(const o of group){
    for(const a of [...streams(o.geometry),o.instanceMatrix,o.instanceColor]){
      assert(!buffers.has(a.array.buffer),'A moving surface must own its buffers')
      buffers.add(a.array.buffer)
    }
  }
}
const spin=()=>{
  castle.update(point(center(0)),.14)
  return rotor.instanceMatrix.array[0]
}
assert.notEqual(spin(),spin())
devices[0].open=true
for(let i=0;i<26;i++)spin()
assert.equal(spin(),spin())
assert(!spray.visible)
devices[0].open=false
assert.notEqual(spin(),spin())
assert(spray.visible)
for(const g of devices)g.open=true
let reentries=0
for(const t of tiles.values())if(t.step){
  const {dx,dz}=t.step
  for(const sign of [-1,1]){
    const pos=point(t)
    pos.x+=3.18*sign*dz;pos.z-=3.18*sign*dx
    assert(!area.clear(pos.x,pos.z,.29,0,t.h),'Walk through rail '+t.id)
    area.walk(pos,0,0)
    assert(area.at(pos.x,pos.z,pos.y)===t&&Math.abs(pos.y-t.h)<1e-9&&area.clear(pos.x,pos.z,.29,0,t.h))
    reentries++
  }
}
assert.equal(reentries,186)
console.log('Stair surfaces / side recoveries',steps.reduce((n,s)=>n+s.count,0),reentries)
let n=0
for(const t of tiles.values())for(const {to:q} of t.links){
  const p=point(t)
  for(const side of [-1.2,1.2])for(const k of [0,.25,.5,.75,1]){
    const x=t.x+(q.x-t.x)*k+side*(q.j-t.j)
    const z=t.z+(q.z-t.z)*k+side*(q.i-t.i)
    assert(area.clear(x,z,.29,0,t.h+(q.h-t.h)*k),'Narrow '+[t.id,t.i,t.j,q.id,q.i,q.j])
  }
  for(let i=0;i<86;i++)area.walk(p,(q.x-t.x)/86,(q.z-t.z)/86)
  assert(p.distanceTo(point(q))<.04,'Blocked '+[t.id,t.i,t.j,q.id,q.i,q.j])
  n++
}
assert.equal(n,34642)
console.log('Walked',n,'directed edges, blocks',area.blocks.length)
for(const g of devices)g.open=false
const eye=t=>point(t).add(new T.Vector3(0,1.68,0))
for(const id of [86,98]){
  const west=id===98,{x,z,focus:y}=towerSite(area.avenue,west),other=towerSite(area.avenue,!west)
  const target=new T.Vector3(x+(west?36.65:0),y,z-(west?8:20.46))
  const camera=new T.PerspectiveCamera(48,.45,.12,1960),from=eye(center(id))
  camera.position.copy(from);camera.lookAt(target);camera.updateMatrixWorld()
  assert(Math.abs(new T.Vector3(other.x,other.focus,other.z).project(camera).x)>1)
  castle.update(from,.04,camera,center(id).h)
  scene.updateMatrixWorld(true)
  const models=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh){o.computeBoundingSphere();models.push(o)}})
  const ray=new T.Raycaster(from,target.clone().sub(from).normalize(),.12)
  const hit=ray.intersectObjects(models,false)[0].point
  assert(hit.distanceTo(target)<3)
  console.log('Tower',id,hit.toArray().map(v=>v.toFixed(2)))
}
for(const aspect of [360/800,1280/760]){
  const camera=new T.PerspectiveCamera(48,aspect,.12,1960)
  let peak=0,batches=0
  for(const {id,center:t} of zones.values()){
    camera.position.copy(eye(t))
    for(const [yaw,pitch] of [area.survey.views[id]||[0,.025],[0,0],[Math.PI,0],[Math.PI/2,0],[-Math.PI/2,0]]){
      camera.rotation.set(pitch,-yaw,0,'YXZ')
      camera.updateMatrixWorld()
      castle.update(camera.position,.04,camera,t.h)
      let triangles=0,draws=0
      scene.traverseVisible(o=>{
        if(!o.isInstancedMesh||!o.count)return
        draws++
        triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
      })
      assert(draws&&draws<=200&&triangles<=450000,'View '+[id,aspect,yaw,draws,triangles])
      peak=Math.max(peak,triangles);batches=Math.max(batches,draws)
    }
  }
  console.log(aspect,'peak triangles',peak,'peak batches',batches)
}

if(!preview){
  const book=JSON.parse(fs.readFileSync(new URL('./catalogue.js',import.meta.url),'utf8').split('const catalogue=')[1])
  const photos=new Set(),campaign=new Set()
  assert.equal(book.length,zones.size)
  for(const [id,page] of book.entries()){
    const z=zones.get(id)
    assert.deepEqual([page.id,page.level,page.type,page.center,page.rects],[id,z.b,z.type,[z.i,z.j],z.footprint])
    assert.equal(page.name+(page.extra?'·藏兵室'+page.extra:''),z.name)
    assert.equal(page.kind,z.kind)
    assert.deepEqual(page.objects,displays[id].slice(1).map(row=>row.split(' ').slice(1,3).map(Number)))
    assert.equal(page.walls.length,4)
    assert(page.walls.every((description,i)=>!!description&&(description!=='敞开')===faces.has(id*4+i)))
    assert.deepEqual(page.controls,devices.filter(g=>g.trigger.id===id).map(g=>[g.trigger.i,g.trigger.j,g.name]))
    const side=(di,dj)=>di>0?'东':di<0?'西':dj>0?'北':'南'
    assert.deepEqual(page.pins,area.ports.filter(p=>p.room===id).map(p=>{
      const dest=trip.area(p.to)
      return [p.cell.i+.5*p.nx,p.cell.j-.5*p.nz,side(p.nx,-p.nz),dest.area.name,dest.zones.get(p.dest).name]
    }))
    const edges=[]
    for(const q of z.cells)if(!q.step)for(const {to,gate} of q.links){
      if(!to.step&&to.id===id)continue
      let prev=q,end=to
      while(end.step){
        const next=end.links.find(e=>e.to!==prev).to
        prev=end
        end=next
      }
      const mode=to.step?(end.h>q.h?'上行':'下行'):gate?.name||''
      edges.push([(to.i+q.i)/2,(to.j+q.j)/2,side(to.i-q.i,to.j-q.j),end.id,mode])
    }
    assert.deepEqual(page.edges,edges,z.name+' contacts')
    for(const [,,,to] of page.edges)assert(book[to].edges.some(e=>e[3]===id),page.name+' backlink '+to)
    for(const [, ...ids] of page.scenes)for(const index of ids)photos.add(index)
    for(const [index,title] of page.play||[]){
      assert(title&&!campaign.has(index),page.name+' duplicate campaign photo')
      campaign.add(index)
    }
  }
  assert.deepEqual(photos,new Set(Array.from({length:81},(_,i)=>i)))
  assert.deepEqual(campaign,new Set(Array.from({length:54},(_,i)=>i)))
  console.log('Designs / passage / campaign views',book.length,photos.size,campaign.size)
  const {enterCity}=await import('../../check-castle.mjs')
  const {patrolLane,patrolPose}=await load('field-patrol')
  const posts=[...zones.values()].map(z=>trip.patrol(5,z)).filter(Boolean)
  // Ordinary fights moved off the floor after the 6270c50 survey.
  const expectedPosts=trip.walkRisk
    ?[1,10,20,30,40,56,60,63,66,68,72,86,98,101]
    :[1,2,5,8,9,15,18,19,21,22,28,29,31,32,35,41,42,45,48,49,76,77,82,83,88,89,94,95,100]
  assert.deepEqual(posts.map(t=>t.id).sort((a,b)=>a-b),expectedPosts)
  for(const t of posts){
    const lane=patrolLane(area,t)
    assert(lane?.length>1,t.zone.name)
    for(let i=0;i<32;i++){
      const p=patrolPose(area,t,lane,i*.25)
      assert(area.at(p.x,p.z,p.y)===t&&area.clear(p.x,p.z,.32,0,p.y),t.zone.name)
    }
  }
  const fresh=createJourney(world,buildMap(JSON.parse(read('area.json'))),null,16)
  enterCity(fresh)
  const guardPost=fresh.area(5).zones.get(guard.room).center
  assert(fresh.travel(5,guardPost,0).fieldPost)
  assert(fresh.fieldContact(fresh.guardPose(guardPost,0),0,0)?.alert)
  assert(fresh.fieldContact(fresh.guardPose(guardPost,0),0,.2).ok)
  assert.equal(fresh.state.battle.enemies.length,2)
  enterCity(trip)
  const visit=t=>assert(trip.travel(5,t,area.survey.views[t.id][0]).ok,t.zone.name)
  const chests=[...zones.values()].filter(z=>z.type==='宝箱')
  assert.deepEqual([chests.length,devices.length],[16,7])
  const caches=[]
  let claims=0
  for(const {id,name,center,cells} of chests){
    const events=trip.room(id,5).events.filter(e=>e.type==='chest')
    const targets=new Set([center,...events.map(e=>cells.find(q=>q.cell===e.cell))])
    assert.deepEqual(book[id].loot,[...targets].map(t=>[t.i,t.j]))
    for(const t of targets){
      caches.push(t)
      visit(t)
      const yaw=area.survey.views[id][0]
      for(let i=0;i<16;i++){
        assert([.38,-.38,.08,.89,-.91,1.72,2.61].some(offset=>{
          const a=yaw+offset+i*Math.PI/8,x=t.x+2.29*Math.sin(a),z=t.z-2.29*Math.cos(a)
          return area.at(x,z,t.h)===t&&area.clear(x,z,.57,0,t.h)
        }),name+' chest space')
      }
      // The feather charm and the ordinary room reward share one cell.
      const rewards=id===7&&t===center?2:1
      for(let i=0;i<rewards;i++){
        assert.equal(trip.prompt(),'开启宝箱',name)
        const result=trip.interact()
        assert(result.ok,name)
        if(id===7&&i===0)assert.equal(result.loot.items[0].name,events.find(e=>e.cell===t.cell).name.replace('藏匣',''))
        if(book[id].extra)assert.equal('「'+result.loot.items[0].name+'」',book[id].extra)
        assert.equal(trip.record().events[t.cell].status,'done',name)
        claims++
      }
      assert.notEqual(trip.prompt(),'开启宝箱',name)
    }
  }
  assert.deepEqual([caches.length,claims],[18,19])
  for(const g of devices){
    visit(g.trigger)
    assert.equal(trip.prompt(),g.name)
    assert(trip.interact().cut&&g.open)
  }
  // The waterway was an alternate old lower-clock entry. Fresh route
  // progression no longer allows it to skip the mandatory southern door.
  const lower=area.ports.find(p=>p.to===11);assert(lower)
  visit(lower.cell)
  const lowerBack=trip.area(11).ports.find(p=>p.to===5&&p.room===lower.dest)
  assert(lowerBack&&!trip.passage()&&!trip.travel(11,lowerBack.cell,0,'paired').ok)
  // The original round-trip suite exercises the pre-feature admission of
  // an already-legally-visited lower clock district, not a new seal/win.
  trip.state.roomExploration.chapterTwoSealRoute.legacyTowerMask=2
  for(const p of area.ports){
    visit(p.cell)
    const dest=trip.area(p.to),back=dest.ports.find(q=>q.to===5&&q.room===p.dest)
    if(p.room===0){
      assert(!trip.passage())
      // enterCity used the main gate. Access via 527 never needs the 534 bolt.
      const {gate,postern,sluice}=trip.area(0).curtain
      assert(gate.open&&dest.vintage.crossing.open&&!postern.open&&!sluice.open)
      assert(trip.travel(0,sluice.trigger,0).ok)
      assert(trip.interact().ok&&sluice.open&&!postern.open)
      assert.equal(trip.passage().to,p.to)
      assert(trip.travel(p.to,dest.ports.find(q=>q.to===0).cell,0).ok)
      const {pressure,tide}=dest.vintage
      assert(trip.enter(tide.trigger,0).ok&&!trip.interact().ok&&!trip.passage())
      assert(trip.enter(pressure.trigger,0).ok&&trip.interact().cut&&pressure.open)
      assert(trip.enter(tide.trigger,0).ok&&trip.interact().cut&&tide.open)
      assert(trip.passage()===back,'waterway return '+p.room+'↔'+p.to+':'+p.dest)
      visit(p.cell)
    }
    assert(trip.passage()===p,'waterway departure '+p.room+'→'+p.to+':'+p.dest)
    assert(trip.travel(p.to,back.cell,back.yaw).ok)
    assert(trip.passage()===back,'waterway return '+p.room+'↔'+p.to+':'+p.dest)
    visit(p.cell)
  }
  // This was clear in 6270c50. Now it lies in the fire bowl in room 3.
  const tile=center(3),old={x:tile.x+3.41,y:tile.h,z:tile.z-3.41}
  visit(tile)
  trip.save(old,0)
  const resumed=newTrip(),pos=resumed.begin(),map=resumed.map,layer=new T.Scene()
  assert(resumed.saved&&map.survey.devices.every(g=>g.open))
  assert(resumed.area(9).vintage.tide.open)
  buildCastle(layer,map,kit,lighting(layer,{}))
  assert(!map.clear(old.x,old.z,.29,0,old.y))
  map.walk(pos,0,.012)
  assert.equal(map.at(pos.x,pos.z,pos.y),map.zones.get(3).center)
  assert(map.clear(pos.x,pos.z,.29,0,pos.y))
  for(const t of caches){
    assert.equal(resumed.state.roomExploration.rooms['5:'+t.id].events[t.cell].status,'done')
    assert(resumed.enter(t,0).ok,t.zone.name)
    assert.notEqual(resumed.prompt(),'开启宝箱',t.zone.name)
  }
  const post=map.zones.get(guard.room).center
  assert(resumed.enter(post,0).fieldPost)
  assert(resumed.fieldContact(resumed.guardPose(post,0),0,0)?.alert)
  assert(resumed.fieldContact(resumed.guardPose(post,0),0,.2).ok)
  assert.equal(resumed.state.battle.enemies.length,1)
  if(trip.walkRisk){
    const {x,z,h:y}=center(2)
    visit(center(2))
    assert(!trip.state.battle)
    for(let i=0;i<23&&!trip.state.battle;i++)trip.walkRisk({x,y,z},0,7.6)
    assert(trip.state.battle?.encounterContext.roaming)
  }
  console.log('Patrols / chest rooms / chest cells / claims / saved switches / round trips / same-cell recovery',posts.length,chests.length,caches.length,claims,devices.length,area.ports.length,true)
}
