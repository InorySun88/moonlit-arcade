// From the worktree root. Use --preview only for the old single-area build.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const preview=process.argv.includes('--preview')
const root=preview?'.qa/preview/':'dist/'
const load=name=>import('../../'+root+name+'.js')
const read=name=>fs.readFileSync(root+name,'utf8')
const env=vm.createContext({console,structuredClone})
for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
  vm.runInContext(read(src),env,{filename:src})
globalThis.SoulGame=env.SoulGame
// Expose the real instance buffers only inside the optional Node test.
let hook
if(process.argv.includes('--rays')){
  const {registerHooks}=await import('node:module')
  const target=new URL('../../'+root+'castle.js',import.meta.url).href
  hook=registerHooks({load(url,context,next){
    if(url!==target)return next(url,context)
    const source=read('castle.js').replace('return {update,flames,beamSites,stages}',
      'return {update,flames,beamSites,stages,sectors}')
    return {source,shortCircuit:true,format:'module'}
  }})
}
const {buildMap}=await load('area'),{createJourney,slot}=await load('rpg')
const game=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,16)
const area=preview?(await load('preview-area')).previewArea(game.area(1)):game.area(4)
const T=await load('vendor/three'),{lighting}=await load('light'),{solidKit}=await load('geometry')
const originalBlocks=area.blocks.length
const {buildCastle}=await load('castle'),scene=new T.Scene()
hook?.deregister()
const castle=buildCastle(scene,area,solidKit(JSON.parse(read('sculta.json'))),lighting(scene,{}))
const {zones,tiles,ports,survey,steps}=area
const {devices,views}=survey
const {routes}=await load('ballroom-plan')
assert.deepEqual([zones.size,tiles.size,ports.length,devices.length,steps.length],[110,10074,2,7,22])
const start=ports[0].cell,pt=t=>({x:t.x,y:t.h,z:t.z})
function distances(from){
  const d=new Map([[from,0]]),queue=[from]
  for(const t of queue)for(const {to,gate} of t.links)if(!d.has(to)&&(!gate||gate.open)){
    d.set(to,d.get(t)+1)
    queue.push(to)
  }
  return d
}
const closed=distances(start)
assert.equal(closed.size,tiles.size)
for(const r of routes){
  let n=0
  for(let i=1;i<r.length;i++)n+=distances(zones.get(r[i-1]).center).get(zones.get(r[i]).center)
  assert(Number.isFinite(n))
  console.log(r.join(' → '),n)
}
for(const d of devices){
  for(const {cell,other} of [d.edge,{cell:d.edge.other,other:d.edge.cell}]){
    const p=pt(cell)
    area.walk(p,other.x-cell.x,other.z-cell.z)
    assert.equal(area.at(p.x,p.z,p.y).id,cell.id)
  }
  const grate=scene.children.find(o=>o.name.endsWith(' · '+d.name))
  const eye=new T.Vector3(d.edge.x,d.edge.h+1.68,d.edge.z)
  castle.update(eye,.04)
  const low=grate.instanceMatrix.array[13]
  d.open=true
  castle.update(eye,1.5)
  assert(Math.abs(grate.instanceMatrix.array[13]-low-6.5)<.001)
  const before=closed.get(d.trigger),after=distances(start).get(d.trigger)
  assert(after<before,d.name)
  console.log(d.name,before,after)
  d.open=false
  castle.update(eye,.04)
  assert.equal(grate.instanceMatrix.array[13],low)
}
const wheel=scene.children.find(o=>o.name.endsWith(' · 旋舞台'))
const pivot=zones.get(3).center
function spin(){
  castle.update(new T.Vector3(pivot.x,pivot.h+1.68,pivot.z),.2)
  return wheel.instanceMatrix.array.slice()
}
assert.notDeepEqual(spin(),spin())
devices[0].open=true
assert.deepEqual(spin(),spin())
for(const d of devices)d.open=true
let edges=0
for(const t of tiles.values()){
  assert(area.clear(t.x,t.z,1.2,0,t.h),'clearance '+t.id+' '+t.i+','+t.j)
  for(const {to} of t.links){
    const p=pt(t)
    area.walk(p,to.x-t.x,to.z-t.z)
    assert(Math.hypot(p.x-to.x,p.z-to.z,p.y-to.h)<.02,'walk '+t.id+' '+t.i+','+t.j)
    for(let i=1;i<=12;i++){
      const x=t.x+(to.x-t.x)*i/24,z=t.z+(to.z-t.z)*i/24
      assert(area.clear(x,z,1.2,0,t.h),'narrow edge in '+t.id+' at '+x+','+z)
    }
    edges++
  }
}
console.log('edges',edges,'treads',steps.reduce((sum,s)=>sum+s.count,0),'blocks',area.blocks.length)
if(hook){
  // Index the transformed, high-detail mesh bounds by tile, including props
  // with overhangs outside the rectangles used for player collision.
  const cells=new Map(),matrix=new T.Matrix4()
  const tile=x=>Math.floor(x/7.6+.5)
  let parts=0,rays=0
  for(const sector of castle.sectors){
    if(sector.arena||sector.city)continue
    for(const p of sector.parts){
      matrix.fromArray(p.matrixPage,p.matrixOffset)
      const box=p.full.g.boundingBox.clone().applyMatrix4(matrix)
      assert([...box.min.toArray(),...box.max.toArray()].every(Number.isFinite))
      parts++
      const entry={p,box}
      for(let i=tile(box.min.x-.01);i<=tile(box.max.x+.01);i++){
        for(let j=tile(box.min.z-.01);j<=tile(box.max.z+.01);j++){
          const key=i+','+j
          if(!cells.has(key))cells.set(key,[])
          cells.get(key).push(entry)
        }
      }
    }
  }
  const mesh=new T.Mesh(undefined,new T.MeshBasicMaterial({side:T.DoubleSide}))
  const ray=new T.Raycaster(),hits=[],from=new T.Vector3(),end=new T.Vector3(),corridor=new T.Box3()
  for(const a of tiles.values()){
    const bucket=cells.get(tile(a.x)+','+tile(a.z))||[]
    for(const {to:b} of a.links){
      const dx=b.x-a.x,dz=b.z-a.z
      const h=b.step&&!a.step?a.h:a.step&&!b.step?b.h:(a.h+b.h)/2
      for(const offset of [-1.2,0,1.2])for(const height of [.33,1.6,2.34]){
        from.set(a.x-dz*offset/7.6,a.h+height,a.z+dx*offset/7.6)
        end.set(from.x+dx/2,h+height,from.z+dz/2)
        corridor.makeEmpty().expandByPoint(from).expandByPoint(end)
        ray.ray.origin.copy(from)
        ray.ray.direction.subVectors(end,from).normalize()
        ray.far=end.distanceTo(from)
        rays++
        for(const {p,box} of bucket){
          if(!box.intersectsBox(corridor)||!ray.ray.intersectsBox(box))continue
          mesh.geometry=p.full.g
          mesh.matrixWorld.fromArray(p.matrixPage,p.matrixOffset)
          mesh.raycast(ray,hits)
          assert(!hits.length,'Obstructed room '+a.id+' at '+a.i+','+a.j+' height '+height+' offset '+offset)
        }
      }
    }
  }
  assert(parts>0&&rays===edges*9)
  console.log('Static meshes',parts,'clear half-edge rays',rays)
}
for(const d of devices)d.open=false
const towers=[new T.Vector3(380,452,-958.74),new T.Vector3(-471.2,744,-1201.35)]
for(const [id,k] of [[73,0],[67,1]]){
  const t=zones.get(id).center,camera=new T.PerspectiveCamera(48,360/800,.12,1960)
  camera.position.set(t.x,t.h+1.68,t.z)
  camera.rotation.set(views[id][1],-views[id][0],0,'YXZ')
  camera.updateMatrixWorld()
  castle.update(camera.position,.04,camera,t.h)
  scene.updateMatrixWorld(true)
  const models=[]
  scene.traverseVisible(o=>{if(o.isInstancedMesh&&o.count){o.computeBoundingSphere();models.push(o)}})
  const ray=new T.Raycaster(camera.position,towers[k].clone().sub(camera.position).normalize(),.12)
  const hit=ray.intersectObjects(models,false)[0].point
  console.log(id,hit.toArray())
  assert(hit.distanceTo(towers[k])<6)
  assert(Math.abs(towers[1-k].clone().project(camera).x)>1)
}
function measure(aspect,fov,extended=false){
  const camera=new T.PerspectiveCamera(fov,aspect,.12,1960)
  let peak=0,batches=0,frames=0
  function view(t,yaw,pitch,back=0){
    camera.position.set(t.x-back*Math.sin(yaw),t.h+1.68,t.z+back*Math.cos(yaw))
    camera.rotation.set(pitch,-yaw,0,'YXZ')
    camera.updateMatrixWorld()
    castle.update(camera.position,.04,camera,t.h)
    let triangles=0,draws=0
    scene.traverseVisible(o=>{
      if(!o.isInstancedMesh||!o.count)return
      draws++
      triangles+=o.count*(o.geometry.index?.count||o.geometry.attributes.position.count)/3
    })
    assert(draws&&draws<=200&&triangles<=450000,[t.id,t.i,t.j,aspect,yaw,draws,triangles].join(' '))
    peak=Math.max(peak,triangles)
    batches=Math.max(batches,draws)
    frames++
  }
  for(const {id,center:t} of zones.values()){
    if(extended){
      for(let k=0;k<16;k++)view(t,k*Math.PI/8,.055,5.4)
    }else{
      view(t,...(views[id]||[0,.025]))
      for(let k=0;k<4;k++)view(t,k*Math.PI/2,0)
    }
  }
  // Approaching and leaving an arch exposes several adjoining rooms at once.
  if(extended&&aspect>1)for(const t of tiles.values())if(!t.step){
    for(const {to} of t.links)if(t.id!==to.id||to.step){
      const a=Math.atan2(t.x-to.x,to.z-t.z)
      for(const offset of [0,.55,-.55,Math.PI,Math.PI+.42,Math.PI-.42])view(t,a+offset,.053)
    }
  }
  console.log({aspect,fov,frames,peak,batches})
}
for(const aspect of [360/800,1280/760])measure(aspect,48)
if(process.argv.includes('--sweep')){
  for(const [aspect,fov] of [[.45,48],[1280/760,48],[1.684,67],[2.17,48]])measure(aspect,fov,true)
}

assert.deepEqual([area.arches.length,edges,steps.reduce((n,s)=>n+s.count,0)],[169,35762,3696])
assert.equal(closed.get(ports[1].cell),115)
if(!preview){
  // The published map number and its internal RPG index differ.
  assert.equal(area.area.number,'10')
  const gallery=new URL('atlas.js',import.meta.url)
  const old=fs.readFileSync(gallery,'utf8')
  const captions=JSON.parse(old.slice('const rooms='.length))
  const images=new Set(),rooms=[]
  function image(path,w,h){
    const data=fs.readFileSync(new URL(path+'.webp',gallery))
    assert(data.toString('ascii',0,4)==='RIFF'&&data.toString('ascii',8,12)==='WEBP',path)
    assert.equal(data.readUInt32LE(4),data.length-8,path)
    const x=data.toString('ascii',12,16)==='VP8X'
    const width=x?data.readUIntLE(24,3)+1:data.readUInt16LE(26)&16383
    const height=x?data.readUIntLE(27,3)+1:data.readUInt16LE(28)&16383
    if(w)assert.deepEqual([width,height],[w,h],path)
    else assert(width>=1536&&height>=880,path)
    const hash=createHash('sha256').update(data).digest('hex')
    assert(!images.has(hash),'Duplicate '+path)
    images.add(hash)
  }
  const {patrolLane,patrolPose}=await load('field-patrol')
  let posts=0,bosses=0
  const axes=b=>Math.abs(Math.cos(b.angle||0))>.7?[b.rx,b.rz]:[b.rz,b.rx]
  for(const z of zones.values()){
    const {id,type,level,footprint:shape}=z
    const {title,note}=captions[id]
    const name=survey.plan.sites[id].name
    assert(title&&note&&captions[id].id===id,name)
    const items=[],doors=[],chests=[]
    assert(z.furniture.length>=6,name)
    for(const b of z.furniture){
      const [w,d]=axes(b),face=b.angle*2/Math.PI
      assert(Number.isInteger(face)&&face>=0&&face<4,name)
      assert(!area.clear(b.x,b.z,.29,0,b.layer),name+' has no collision')
      for(const other of area.blocks){
        if(other===b||Math.abs(other.layer-b.layer)>3)continue
        const [W,D]=axes(other)
        assert(Math.abs(b.x-other.x)>=w+W+.1||Math.abs(b.z-other.z)>=d+D+.1,name+' overlap '+b.model)
      }
      if(b.wall){
        const t=area.at(b.x,b.z,b.layer)
        const back=7.6*(.5-.303)
        assert(t.zone===z&&t.sides.some(e=>!e.door&&!e.port&&!e.stair&&
          Math.hypot(e.x-b.x+Math.sin(b.angle)*back,e.z-b.z+Math.cos(b.angle)*back)<.001),name+' wall')
      }
      for(const x of [b.x-w,b.x+w])for(const y of [b.z-d,b.z+d]){
        const t=area.at(x,y,b.layer)
        assert(t?.zone===z&&!t.step,name+' outside '+b.model)
      }
      items.push([b.model,+(z.i+(b.x-z.x)/7.6).toFixed(3),+(z.j-(b.z-z.z)/7.6).toFixed(3),face,b.rx,b.rz])
    }
    const post=game.patrol(4,z)
    if(post){
      const lane=patrolLane(area,post)
      assert(lane.length>3.59,name)
      for(let i=0;i<96;i++){
        const p=patrolPose(area,post,lane,i/12)
        assert(area.at(p.x,p.z,p.y)===post&&area.clear(p.x,p.z,.68,0,p.y),name)
      }
      posts++
    }
    if(type.includes('Boss')){
      for(const [dx,dz] of [[.43,.64],[.33,-1.62]])assert(area.clear(z.focus.x+dx,z.focus.z+dz,5,0,z.h),name)
      bosses++
    }
    const events=game.room(id,4).events
    for(const t of z.cells)if(!t.step){
      if(type==='宝箱'&&t===z.center||events.some(e=>e.type==='chest'&&e.cell===t.cell)){
        chests.push([t.i,t.j])
        for(let k=0;k<16;k++)assert([.38,-.38,.08,.89,-.91,1.72,2.61].some(a=>{
          const u=a+k*Math.PI/8,x=t.x+2.29*Math.sin(u),v=t.z-2.29*Math.cos(u)
          return area.at(x,v,t.h)===t&&area.clear(x,v,.57,0,t.h)
        }),name+' chest')
      }
      for(const {to,gate} of t.links)if(to.step||to.zone!==z){
        let from=t,dest=to
        while(dest.step){
          const next=dest.links.find(link=>link.to!==from).to
          from=dest
          dest=next
        }
        const open=survey.plan.openPair?.(t,to)
        const kind=to.step?dest.h>t.h?'上阶':'下阶':gate?.name||(open?'通厅':'门')
        doors.push([t.i,t.j,to.i-t.i,to.j-t.j,dest.id,kind])
      }
    }
    for(const p of ports)if(p.cell.zone===z){
      const target=game.area(p.to).area
      doors.push([p.cell.i,p.cell.j,p.nx,-p.nz,null,String(target.number).padStart(2,'0')+' '+target.name])
    }
    const device=devices.find(d=>d.trigger.zone===z)
    const prize=z.name.match(/「(.+?)」/)?.[1]
    assert(doors.length&&views[id]?.every(Number.isFinite),name)
    rooms[id]={id,name,title,note,type,level,prize,device:device?.name,trigger:device&&[device.trigger.i,device.trigger.j],center:[z.i,z.j],shape,doors,items,chests}
    image('plates/'+id)
    image('models/'+id,2140,1152)
    image('tour/'+id,1672,1004)
    image('mobile/'+id,390,844)
    for(const mode of ['before','after'])image('comparison/'+id+'-'+mode,1080,648)
  }
  function checkJpeg(path){
    const jpeg=fs.readFileSync(new URL(path+'.jpg',gallery))
    assert(jpeg.readUInt16BE()===0xffd8&&jpeg.readUInt16BE(jpeg.length-2)===0xffd9,path)
  }
  const direct=[39,40,43,54,74,75,84,109]
  for(const id of direct)checkJpeg('direct/'+id)
  assert.equal(new Set(direct.map(i=>rooms[i].level)).size,6)
  const {stats,samples}=JSON.parse(fs.readFileSync(new URL('walk/results.json',gallery)))
  assert(stats.frames>0&&stats.medianMs>0&&stats.medianMs<=stats.p95Ms&&stats.p95Ms<=stats.maximumMs)
  assert.equal(samples.length,20)
  for(const [n,{i,j,room,back,altitude}] of samples.entries()){
    assert.equal(back,n>=10)
    assert.equal(j,8)
    const other=samples[19-n]
    assert.deepEqual([i,j,room],[other.i,other.j,other.room])
    if(room!=='stairs')assert(Math.abs(zones.get(room).h-altitude)<.01)
    if(!back)checkJpeg('walk/'+i)
  }
  const fixtures=rooms.flatMap(r=>r.items),doors=rooms.flatMap(r=>r.doors)
  for(const z of rooms)for(const [,,,,to] of z.doors)if(to!==null)
    assert(rooms[to].doors.some(d=>d[4]===z.id),z.name+' missing return')
  assert.deepEqual([posts,bosses],[5,4])
  assert.equal(new Set(rooms.map(z=>z.title)).size,110)
  assert.deepEqual([images.size,fixtures.length,new Set(fixtures.map(b=>b[0])).size],[660,2079,38])
  assert.deepEqual([rooms.filter(z=>z.prize).length,rooms.filter(z=>z.device).length,
    doors.filter(d=>d[4]===null).length,doors.filter(d=>d[5].endsWith('阶')).length],[4,7,2,44])
  const next='const rooms=[\n'+rooms.map(z=>'  '+JSON.stringify(z)).join(',\n')+'\n]\n'
  if(process.argv.includes('--write'))fs.writeFileSync(gallery,next)
  else assert(old===next,'Update atlas.js with --write')
  console.log('Evidence',images.size,'fixtures',fixtures.length,'chest locations',rooms.flatMap(r=>r.chests).length)
  assert.equal(originalBlocks,fixtures.length)
  assert.equal(area.blocks.length,2161)
  assert.equal(rooms.flatMap(r=>r.chests).length,14)

  // Exercise the actual adventure state, including reloading a pre-furnishing
  // save whose player position is now inside a solid object.
  const {enterCity}=await import('../../check-castle.mjs')
  const source=JSON.parse(read('rules/world-map.json')),origin=buildMap(JSON.parse(read('area.json')))
  const run=storage=>createJourney(source,origin,storage,326)
  const store={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
  const trip=run(store)
  enterCity(trip)
  let opened=0,restored=0
  for(const z of zones.values())if(z.type==='宝箱'){
    assert(trip.travel(4,pt(z.center),0).ok)
    assert.equal(trip.prompt(),'开启宝箱',z.name)
    const result=trip.interact(),prize=rooms[z.id].prize
    assert(result.ok&&result.loot)
    if(prize)assert(result.loot.items.some(item=>item.name===prize),prize)
    if(trip.current().vault)assert.notEqual(trip.prompt(),'开启宝箱')
    opened++
  }
  for(const {to,dest,cell} of ports){
    const target=trip.area(to).ports.find(p=>p.room===dest&&p.to===4)
    assert(target&&trip.travel(4,pt(cell),0).ok)
    assert.equal(trip.passage()?.to,to)
    assert(trip.travel(to,pt(target.cell),0).ok)
    assert.equal(trip.passage()?.to,4)
    assert(trip.travel(4,pt(cell),0).ok)
  }
  for(const d of devices){
    assert(trip.travel(4,pt(d.trigger),0).ok)
    assert.equal(trip.prompt(),d.name)
    assert(trip.interact().cut)
  }
  assert(run({...store}).area(4).survey.devices.every(d=>d.open))
  for(const id of [0,4,16,34,54,66,72,84,97,109]){
    const z=zones.get(id)
    for(const b of [z.furniture.find(b=>b.wall),z.furniture.find(b=>!b.wall)].filter(Boolean)){
      const t=area.at(b.x,b.z,b.layer)
      assert(trip.travel(4,pt(t),.75).ok,z.name)
      const data=JSON.parse(store[slot])
      data.place={x:b.x,y:b.layer,z:b.z,yaw:.75}
      const loaded=run({...store,[slot]:JSON.stringify(data)})
      assert(!loaded.error,loaded.error)
      assert.equal(loaded.state.zone,4)
      assert.equal(loaded.state.node,id)
      assert.deepEqual(loaded.place,{...pt(t),yaw:.75})
      assert(loaded.map.clear(t.x,t.z,1.2,0,t.h))
      restored++
    }
  }
  assert.deepEqual([opened,restored],[10,19])
  console.log('Opened',opened,'chests, saved',devices.length,'shortcuts, restored',restored,'old positions')
}
