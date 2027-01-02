// node check-avenue-workshop-lod.mjs — no GL needed. Start a real game, open the
// first city gate, and inspect the scene actually built on entering the Avenue.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {enterCity} from './test-city-entry.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {buildCastle,castlePlacementRows} from './dist/castle.js'
import {readPainter} from './dist/district-painters.js'

const read=p=>readFileSync(new URL('./dist/'+p,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js')
const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221)
enterCity(trip)
await readPainter(1)
const scene=new T.Scene(),lights=lighting(scene,{})
const kit=solidKit(JSON.parse(read('sculta.json'))),castle=buildCastle(scene,trip.map,kit,lights)
// Both the near carving and its distant relief must draw the original triangle
// stream, including UV/normal seams, without storing a private vertex per corner.
const shapes=new Set(scene.children.filter(o=>o.name==='Castle masonry').map(o=>o.geometry))
function sameCorners(g,src,order){
  if(!g.index||g.index.count!==order.length||g.attributes.position.count>=order.length)return false
  for(const key of ['position','normal','uv']){
    const a=g.attributes[key],b=src.attributes[key]
    if(!a||a.itemSize!==b.itemSize)return false
    for(let j=0;j<order.length;j++)for(let k=0;k<b.itemSize;k++)
      if(!Object.is(a.array[g.index.array[j]*a.itemSize+k],b.array[order[j]*b.itemSize+k]))return false
  }
  return true
}
for(const name of ['star','ogive']){
  const src=kit[name],n=src.attributes.position.count,all=Array.from({length:n},(_,i)=>i)
  assert.equal(src.index,null,'do not change the kit shared with other districts')
  const front=all.filter(i=>src.attributes.normal.getZ(i-i%3)>.999)
  for(const [kind,order] of [['near',all],['far',front]]){
    assert([...shapes].some(g=>sameCorners(g,src,order)),name+' '+kind+' no longer draws the original indexed corners')
  }
}
const models=new Map(scene.children.filter(o=>o.name==='Castle masonry'&&o.geometry?.name.startsWith('Cellar / '))
  .map(mesh=>[mesh.geometry.name.slice('Cellar / '.length),mesh]))
// Sample both wall bays (25 m) and stock (27 m). They retire before the 28 m
// district LOD threshold. The high-detail original must still exist in each case.
for(const name of ['ochre vault','wall arms','votive shade','tools','barrels','pikes']){
  assert(models.has(name),'Missing near model: '+name)
  assert(!models.has(name+' (far)'),'Unreachable far model allocated: '+name)
}
// Long floor decorations from exactly the same workshop API still need their LODs.
const floor=['vine border','slotted drain','floor vintage','floor water']
for(const name of floor)for(const suffix of ['',' (far)'])assert(models.has(name+suffix),'Missing floor model: '+name+suffix)
const used=new Set()
for(const z of trip.map.zones.values()){
  const cell=z.center||z.cells[0]
  castle.update(new T.Vector3(cell.x,cell.h+1.62,cell.z),0,undefined,cell.h)
  for(const name of floor)if(models.get(name+' (far)').count)used.add(name)
  if(used.size===floor.length)break
}
assert.equal(used.size,floor.length,'A legitimate distant floor stopped drawing')
console.log('Avenue: close walls and stock have near geometry only; all four long-range floor LODs remain drawable.')

// A capacity from the previous build must not determine what is rendered.
// Interleave sectors across a scratch page; include both over/underestimates.
const layout=id=>({area:{id},tiles:new Map(),zones:new Map(),walls:[],arches:[],steps:[],curtain:{}})
function checkRows(map,kit,counts,expected=[]){
  const store=castlePlacementRows(map,kit)
  const cells=counts.map((_,i)=>{const c={};store.begin(c,i);return c})
  const first=cells.map(c=>c.data)
  assert.deepEqual(first.map(a=>(a?.length??0)/6),counts.map((_,i)=>expected[i]??0))
  for(let j=0;j<Math.max(...counts);j++)for(let i=0;i<counts.length;i++)if(j<counts[i]){
    const v=j*4+i
    store.record(cells[i],-v,v+.1,v,v/7,v+1,v+2,v,v+3,0xff000001,v+4)
  }
  store.finish(cells)
  cells.forEach(({data,refs,count,parts},i)=>{
    assert.equal(count,counts[i]);assert.equal(parts,null)
    assert.equal(data.buffer.byteLength,count*48);assert.equal(refs.buffer.byteLength,count*16)
    if(count&&count===expected[i])assert.equal(data,first[i],'an exact warm sector must not allocate a second copy')
    for(let j=0;j<count;j++){
      const v=j*4+i
      assert.deepEqual(Array.from(data.subarray(j*6,j*6+6)),[-v,v+.1,v,v/7,v+1,v+2])
      assert.deepEqual(Array.from(refs.subarray(j*4,j*4+4)),[v,v+3,0xff000001,v+4])
    }
  })
}
const site=layout(0),other=layout(1),set={},sizes=[2048,3,1],changed=[2050,1,1,2]
checkRows(site,set,sizes)
checkRows(other,set,[2])
checkRows(site,set,sizes,sizes)
checkRows(site,set,changed,sizes)
checkRows(site,set,changed,changed)
site.curtain.ruins={}
checkRows(site,set,[1])
checkRows(site,{},[1])
checkRows(layout(0),set,[1])
checkRows(other,set,[2],[2])
const untracked=layout(2)
checkRows(untracked,set,[3]);checkRows(untracked,set,[3])
console.log('Revisited castle sectors: exact-size reuse, stale capacity fallback and generation isolation.')

// Watch the real page holders, not GC timing. Page 0 has one consumer,
// page 1 is shared by two sectors and the partial last page has five rows.
function checkTowerCompaction(id){
  const store=castlePlacementRows(layout(id),{}),cells=Array.from({length:4},(_,i)=>{const c={};store.begin(c,i);return c})
  const push=Array.prototype.push
  let measures,links
  // Observe only the first physical page allocation in this synchronous fixture.
  try{
    Array.prototype.push=function(v){
      if(v instanceof Float64Array&&v.length===2048*6)measures=this
      if(v instanceof Uint32Array&&v.length===2048*4)links=this
      return Reflect.apply(push,this,arguments)
    }
    store.record(cells[0],0,.5,0,0,1,2,0,3,4,5)
  }finally{Array.prototype.push=push}
  for(let n=1;n<4101;n++){
    const i=n<2048?0:n<4096?n%2:2
    store.record(cells[i],n,n+.5,-n,n/7,n+1,n+2,n,n+3,n+4,n+5)
  }
  const sectors=cells.slice()
  function expectPages(expected){
    for(const list of [measures,links])assert.deepEqual(list.map(Boolean),expected,'tower '+id+' live scratch pages')
  }
  expectPages([true,true,true])
  for(const [i,alive] of [[1,[false,true,true]],[2,[false,false,true]],[3,[false,false,false]]]){
    Object.defineProperty(sectors,i,{get(){expectPages(alive);return cells[i]}})
  }
  store.finish(sectors)
  expectPages([])
  assert.deepEqual(cells.map(c=>c.count),[3072,1024,5,0])
  for(const [i,c] of cells.entries())for(let j=0;j<c.count;j++){
    const n=i===0?(j<2048?j:2048+(j-2048)*2):i===1?2049+j*2:4096+j
    assert.equal(c.data[j*6+1],n+.5);assert.equal(c.refs[j*4+3],n+5)
  }
}
checkTowerCompaction(10);checkTowerCompaction(11)

// The surface whitelist must fail closed for painter-owned shaders. These
// real Avenue batches use custom vertex motion with *no* DRAPE/FLAME/etc.
// Before checking general visibility, exercise the exact old false-eligible
// views, including each packed flame's active vertex data and the wine jet.
function checkMovingSurfaces(){
  const cam=new T.PerspectiveCamera(59,1.36,.035,700),eye=new T.Vector3()
  const batches=scene.children.filter(o=>o.name==='Castle masonry'),original=new Map(batches.map(o=>[o,o.layers.mask]))
  const cases=[[5,0,'wine jet'],[1,2,'Cellar / silversmith'],[29,1,'Cellar / libation'],[46,0,'Cellar / royalFire'],[46,0,'Cellar / altar'],[84,0,'Cellar / goldFire'],[100,0,'Cellar / forge']]
  let checks=0
  for(const [room,turn,name] of cases){
    const zone=trip.map.zones.get(room),c=zone.center||zone.cells[0]
    eye.set(c.x,c.h+1.65,c.z);cam.position.copy(eye);cam.rotation.set(.03,turn*Math.PI/2+.06,0,'YXZ');cam.updateMatrixWorld()
    for(const [time,wet] of [[.19,0],[.71,1]]){
      lights.U.time.value=time;lights.U.wet.value=wet
      castle.update(eye,0,cam,c.h)
      const target=batches.filter(o=>{
        if(!o.visible||!o.count||o.count>16)return false
        const v=o.material.vertexShader,g=o.geometry
        if(name==='wine jet')return v.includes('uv.y-time*.54')&&g.attributes.uv&&Array.from({length:g.attributes.uv.count},(_,i)=>g.attributes.uv.getY(i)).some(y=>Math.abs(Math.sin(y*Math.PI))>.03)
        if(g.name!==name||!v.includes('float phase=world.x*3.78')||!g.attributes.enamel)return false
        const e=g.attributes.enamel
        for(let i=0;i<e.count;i++){const f=Math.floor(e.getW(i)*255+.5);if(f>16&&f<75)return true}
        return false
      })
      assert(target.length,'missing live deforming batch '+name+' in '+room)
      for(const o of target){
        assert.equal(o.layers.mask,original.get(o),'custom vertex motion was colour-culled: '+name+' in '+room)
        checks++
      }
    }
  }
  castle.update(eye,0,undefined,0)
  console.log(`Avenue: ${checks} live custom wine-jet/furniture-flame checks across seven formerly eligible moving batches (two time/wet phases).`)
}
checkMovingSurfaces()

// Model only Three's attribute transport: first use creates the whole buffer;
// dirty ranges are consumed on a later draw, not when world.update returns.
// An eye-only pass can miss several refills, including hide/reappear sequences.
function checkMasonryUploads(id,world,batches,points,light){
  const camera=new T.PerspectiveCamera(64,1.6,.05,800)
  let gpu=new WeakMap(),short=0,delayed=0,returns=0
  const omitted=new Set(),seen=new Set()
  const bytes=(a,n)=>Buffer.from(a.buffer,a.byteOffset,n*a.BYTES_PER_ELEMENT)
  function draw(attr,count){
    let copy=gpu.get(attr)
    if(!copy){
      copy={version:attr.version,array:attr.array.slice()}
      gpu.set(attr,copy)
    }else if(copy.version!==attr.version){
      if(attr.version>copy.version+1)delayed++
      const n=count*attr.itemSize
      if(attr.updateRanges.length){
        for(const {start,count:size} of attr.updateRanges){
          assert(start>=0&&size>0&&start+size<=attr.array.length,'invalid GPU upload range')
          if(start>0||start+size<n)short++
          copy.array.set(attr.array.subarray(start,start+size),start)
        }
        attr.clearUpdateRanges()
      }else copy.array.set(attr.array)
      copy.version=attr.version
    }
    assert(bytes(copy.array,count*attr.itemSize).equals(bytes(attr.array,count*attr.itemSize)),
      'delayed draw lost a matrix or colour in district '+id)
  }
  // A battle room shares the same batches as the exploration district.
  const arena={x:world.stages[0],z:0,h:0},stage=light.sky.material.uniforms.stage
  const oldStage=stage.value,oldWet=light.U.wet.value
  const route=[points[0],points.at(-1),arena,points[0]]
  let frame=0
  for(const p of route)for(let i=0;i<24;i++,frame++){
    const h=i*Math.PI/12
    camera.position.set(p.x+.16*Math.sin(h),p.h+1.67,p.z)
    camera.rotation.set(.04*Math.cos(h),h,0,'YXZ');camera.updateMatrixWorld()
    stage.value=p===arena?1:0;light.U.wet.value=i<12?1:0
    world.update(camera.position,.016,camera,p.h)
    // A fresh context has no GPU buffers, even for previously untouched rows.
    if(frame===32)gpu=new WeakMap()
    for(const [j,mesh] of batches.entries()){
      if(!mesh.visible||!(mesh.layers.mask&1)){
        if(seen.has(mesh))omitted.add(mesh)
        continue
      }
      if((frame+j)%5<2)continue
      if(omitted.delete(mesh))returns++
      seen.add(mesh)
      draw(mesh.instanceMatrix,mesh.count);draw(mesh.instanceColor,mesh.count)
    }
  }
  stage.value=oldStage;light.U.wet.value=oldWet
  assert(short&&delayed&&returns,'incomplete dirty/undrawn/reappearing coverage for '+id)
}

// Chapter II exact eye-frustum omission is an additional *colour* filter.
// Inspect the real district geometry and its currently filled instance prefix;
// Three's eight-corner transform is an independent reference for the fast
// placement bounds used inside the castle. The first district's existing
// colour/mirror/sun restrictions are separate and must remain intact.
function checkChapterEye(id,m,layer,world,light){
  const camera=new T.PerspectiveCamera(64,1.6,.05,800),frozen=new T.Frustum(),vp=new T.Matrix4()
  const matrix=new T.Matrix4(),box=new T.Box3(),eye=new T.Vector3()
  const batches=layer.children.filter(o=>o.name==='Castle masonry'),original=new Map(batches.map(o=>[o,o.layers.mask]))
  // Only the named original lighting materials have rigid vertices; a
  // different identity is not made safe by identical common defines.
  const approved=new Set(['enamel','fracture','stone','edge','trim','floor','seal','bronze','plain','glow','glass','ruby','carpet','triumph','westview','eastview'].map(k=>light.surfaces[k]).concat(light.surfaces.artworks))
  const rooms=id===1?[0,45,48,158]:[0,2,18,36,46]
  const points=[...m.ports.map(p=>p.cell),...rooms.map(n=>m.zones.get(n)?.cells.find(c=>!c.step&&m.clear(c.x,c.z,.29,0,c.h))).filter(Boolean)]
  assert(points.length>=4,'test must cover real rooms and entrances: '+id)
  let hidden=0,visible=0,protectedGroups=0,restored=0,views=0,reused=0
  function inspect(){
    frozen.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    for(const o of batches){
      if(!o.count||!o.visible)continue
      const layers=original.get(o)
      assert.equal(o.layers.mask&~1,layers&~1,`non-colour layer changed in ${id}`)
      if(o.count>16||!approved.has(o.material)){
        protectedGroups++
        assert.equal(o.layers.mask,layers,`dense or unapproved batch changed in ${id}`)
        continue
      }
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
      let seen=false
      for(let i=0;i<o.count&&!seen;i++){
        o.getMatrixAt(i,matrix)
        box.copy(o.geometry.boundingBox).applyMatrix4(matrix).expandByScalar(.2)
        seen=frozen.intersectsBox(box)
      }
      const expected=seen?layers:layers&~1
      assert.equal(o.layers.mask,expected,`incorrect main visibility: ${id} ${o.geometry.name} / ${o.count}`)
      if(seen)visible++;else hidden++
    }
  }
  for(const p of points){
    // Includes small (below prefix-rebuild threshold) movement, a full turn,
    // upward/downward views, mixed wet/dry passes and FOV changes.
    let before
    for(const [dx,dz,h,pitch,fov,wet,restore] of [[0,0,.45,.07,64,0,0],[.02,.01,.46,.075,64,0,0],[-.3,.2,2.7,-.34,64,1,0],[.3,-.2,4.4,.52,56,1,1]]){
      eye.set(p.x+dx,p.h+1.72,p.z+dz)
      camera.position.copy(eye);camera.rotation.set(pitch,h,0,'YXZ');camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
      light.U.wet.value=wet
      world.update(eye,0,camera,p.h);views++;inspect()
      const now=batches.map(o=>[o.layers.mask,o.count,o.instanceMatrix.version,o.instanceColor?.version])
      if(h===.46){
        // The exact eye must track small changes while the coarse prefix
        // remains cached from the previous frame.
        assert.deepEqual(now.map(x=>x.slice(1)),before.map(x=>x.slice(1)))
        reused++
      }
      before=now
      // A stopped camera must not dirty the prefix or alter any layers.
      world.update(eye,0,camera,p.h)
      assert.deepEqual(batches.map(o=>[o.layers.mask,o.count,o.instanceMatrix.version,o.instanceColor?.version]),before)
      if(!restore)continue
      // Battle/non-camera update restores every original bit on exactly
      // the same prefix; no new instance uploads or reflection changes.
      world.update(eye,0,undefined,p.h)
      for(let i=0;i<batches.length;i++){
        const o=batches[i];assert.equal(o.layers.mask,original.get(o))
        assert.deepEqual([o.count,o.instanceMatrix.version,o.instanceColor?.version],before[i].slice(1))
        if(o.count&&before[i][0]!==o.layers.mask)restored++
      }
      world.update(eye,0,camera,p.h);inspect()
    }
  }
  assert(hidden>0&&visible>0&&protectedGroups>0&&restored>0&&reused>0,`incomplete colour cases in ${id}`)
  if(id===1||id===11)checkMasonryUploads(id,world,batches,points,light)
  layer.clear()
  console.log(`Chapter II ${id}: ${views} doorway/room views, ${hidden} safe omissions, ${restored} restores, ${protectedGroups} protected dense or unapproved groups.`)
}
// The first two sections above reused the real Avenue. Build each Clock
// Tower level once and clear the test layer afterwards.
checkChapterEye(1,trip.map,scene,castle,lights)
for(const id of [7,11]){
  await readPainter(id)
  const layer=new T.Scene(),light=lighting(layer,{}),map=trip.area(id)
  const world=buildCastle(layer,map,kit,light)
  checkChapterEye(id,map,layer,world,light)
}
