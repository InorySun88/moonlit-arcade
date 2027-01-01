import assert from 'node:assert/strict'
import {readdirSync,readFileSync,statSync} from 'node:fs'
import {tracks} from './dist/music/tracks.js'
import {songOrder} from './dist/music-box.js'
import * as T from './dist/vendor/three.js'
import {impactHeight} from './dist/court-impact.js'
import {buildMap,span} from './dist/area.js'
import {syncObservatory} from './dist/observatory-walk.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {worldPoint,fallPose,fallProx,slabPanels} from './dist/workshop-ruins-paths.js'
import {cellarFloor} from './dist/cellar-floor.js'
import {floorAt} from './dist/atlas.js'
import {rise} from './dist/tower.js'
import {buildCastle,worldMaps} from './dist/castle.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import './check-quality-targets.mjs'
import './check-battle-touch.mjs'
import './check-title-preload.mjs'
import './check-title-settings-frames.mjs'
import './check-language.mjs'
import {lighting} from './dist/light.js'
import {solidKit} from './dist/geometry.js'
import data from './dist/area.json' with {type:'json'}
import parts from './dist/sculta.json' with {type:'json'}
// It replaces fetch and navigator for a while, so it must not overlap the checks imported above.
await import('./check-foe-warmup.mjs')
const manifest=JSON.parse(readFileSync('dist/game.webmanifest','utf8'))
assert.deepEqual(readdirSync('dist/music').filter(s=>s.endsWith('.mp3')).sort(),tracks.map(t=>t.id+'.mp3').sort())
assert.equal(new Set(tracks.map(t=>t.id)).size,tracks.length)
assert.equal(new Set(tracks.map(t=>t.cover)).size,tracks.length)
assert.equal(tracks.filter(t=>t.id.startsWith('C')).length,55)
assert.deepEqual(tracks.filter(t=>!t.id.startsWith('C')).map(t=>t.id),['B02','B04','B05','B06','B12','B14','B22','B24'])
for(const t of tracks)assert(t.duration>0&&statSync('dist/'+t.cover).size>0,t.id)
const shuffled=songOrder(tracks,tracks[5],true)
assert.equal(shuffled[0],tracks[5])
assert.deepEqual(new Set(shuffled),new Set(tracks))
assert.deepEqual(songOrder(tracks.slice(0,1),tracks[5],true),[tracks[0]])
assert.deepEqual([manifest.display,manifest.orientation],['fullscreen','any'])
for(const {src,sizes} of manifest.icons){
  const png=readFileSync('dist/'+src)
  assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes)
}
const area=buildMap(data),kit=solidKit(parts),scene=new T.Scene()
const textures=[...portraitMaps,...worldMaps]
// The original fox face study is preserved in artwork.json and in the shipped
// art archive, but court faces use faces/muses. Do not fetch it before play.
assert.deepEqual(readdirSync('dist/textures').filter(s=>s.endsWith('.webp')).sort(),[...textures,'fox'].map(k=>k+'.webp').sort())
assert.equal(new Set(textures.map(k=>k.split('-').pop())).size,textures.length)
// Deck thumbnails may reuse these loaded paintings only while the packaged originals match.
for(const [i,card] of ['bells_4','falcon_2','clock_6','lastlight_1'].entries()){
  assert(worldMaps.includes('painting'+i))
  assert(readFileSync('dist/textures/painting'+i+'.webp').equals(readFileSync('dist/art/card_arts_'+card+'.webp')),card)
}
const castle=buildCastle(scene,area,kit,lighting(scene,{}))
const visited=new Set(),queue=[area.zones.get(0).cells[0]]
for(const g of [...area.curtain.seals,area.curtain.winch,area.curtain.breach,area.curtain.ruins.cart,...area.curtain.tideSeals])g.open=!g.ruinBlocked
// Measure actual voids against the complete pre-impact floor masks. A missing
// label does not count if a replacement room occupies its old slab.
const original=buildMap({...data,ruinedWorkshops:false})
const observatory=z=>z.id>=870&&z.id<990
const bays=[...original.zones.values()].filter(observatory)
const lost=bays.filter(z=>!area.zones.has(z.id))
assert.equal(bays.length,120)
assert(lost.length*5>=bays.length*2,'destroy at least 40% of the observatory rooms')
const slabs=lost.flatMap(z=>z.cells)
// A corridor of missing cells used to let an entire remote wing disappear
// while still passing the connectivity check. Keep the buttressed east bays.
for(const z of bays)if(z.cells.every(t=>t.x>=83.59))assert(area.zones.has(z.id),'lost sheltered bay '+z.id)
for(const t of slabs)assert(Math.hypot(t.x-39,t.z+413)<57,'outlying damage '+t.id)
for(const {x,z,h,id} of slabs)assert.notEqual(area.at(x,z,h)?.h,h,'replacement deck in lost room '+id)
// Start at the actual impact and flood face-adjacent voids, including
// vertical neighbours. Remote holes cannot count towards this collapse.
const breach=new Set([slabs.find(t=>Math.hypot(t.x-39,t.h-22,t.z+413)<5)])
assert(!breach.has(undefined),'no missing slab at the point of impact')
for(const t of breach)for(const q of slabs){
  if(Math.abs(t.u-q.u)+Math.abs(t.v-q.v)+Math.round(Math.abs(t.h-q.h)/8.96)===1)breach.add(q)
}
assert.equal(breach.size,slabs.length,'disconnected pocket of missing rooms')
const half=[]
for(const {id} of bays){
  const cells=area.zones.get(id)?.cells
  if(!cells?.some(t=>t.starCuts))continue
  let missing=0
  for(const t of cells)if(t.starCuts){
    // Stairs, landings and sight wells do not count towards blast damage.
    const panels=slabPanels({ ...t,ruinCuts:t.starCuts,ruinHole:false })
    missing+=span**2-panels.reduce((sum,[,,w,h])=>sum+w*h,0)
    assert(area.clear(t.x,t.z,.29,0,t.h),'stranded centre in room '+id)
    for(const [a,b,c,d] of t.starCuts){
      const x=t.x+(a+c)/2,z=t.z+(b+d)/2
      assert(!panels.some(([u,v,w,h])=>Math.abs(x-u)<w/2&&Math.abs(z-v)<h/2))
      assert(!area.clear(x,z,.29,0,t.h),'missing floor still walkable in '+id)
    }
  }
  if(missing>=.5*span**2*cells.length)half.push(id)
}
assert([944,948,953,965,968,977].every(id=>half.includes(id)),'missing half-room footprints beside the breach')
assert.equal([...area.zones.values()].filter(observatory).length,bays.length-lost.length)
for(const z of bays)if(!lost.includes(z))for(const t of z.cells){
  const q=area.at(t.x,t.z,t.h)
  assert(q?.id===z.id&&q.h===t.h,'surviving bay lost original floor '+z.id)
}
console.log('Observatory collapse:',lost.length,'of',bays.length,'rooms and',slabs.length,'floor cells lost. Over half torn away:',half)
assert.equal(original.zones.size-area.zones.size-lost.length,51)
const smith=area.curtain.ruins.forge
assert(!area.clear(smith.x,smith.z,.29,0,0))
smith.open=true
assert(area.clear(smith.x,smith.z,.29,0,0))
// The pre-impact layout keeps all shutters. Only grilles with two surviving
// rooms can rise in the ruined map.
const oldReturns=original.curtain.observatory.flatMap(c=>c.shutters)
assert.equal(oldReturns.length,16)
for(const g of oldReturns){
  const {x,z,base}=g.edge
  assert(!g.open&&!original.clear(x,z,.29,0,base),'historical locked '+g.key)
}
syncObservatory(original.curtain,{visited:{'0:92':true},roomExploration:{}})
assert(oldReturns.every(g=>g.open&&original.clear(g.edge.x,g.edge.z,.29,0,g.edge.base)))
const returns=area.curtain.observatory.flatMap(c=>c.shutters)
assert.deepEqual(returns.map(g=>g.key),oldReturns.filter(g=>area.zones.has(g.trigger.id)&&area.zones.has(g.back.id)).map(g=>g.key))
assert.deepEqual(returns.filter(g=>g.ruinSheared).map(g=>g.key),['observatory-977-973'])
assert.deepEqual(returns.filter(g=>g.ruinBlocked).map(g=>g.key),['observatory-950-941','observatory-910-905'])
for(const g of returns){
  const {x,z,base}=g.edge
  assert.equal(g.open,!!g.ruinSheared,g.key)
  assert.equal(area.clear(x,z,.29,0,base),!!g.ruinSheared,'actual shutter '+g.key)
}
// A completed floor can lift the surviving shutters, but cannot mend a
// collapsed arch; even an explicit saved old-open flag is not a route.
const oldOpen=Object.fromEntries(returns.filter(g=>g.ruinBlocked).map(g=>[g.key,true]))
syncObservatory(area.curtain,{visited:{'0:92':true},roomExploration:{wallDoors:oldOpen}})
for(const g of returns){
  assert.equal(g.open,!g.ruinBlocked,'completed shutter '+g.key)
  assert.equal(area.clear(g.edge.x,g.edge.z,.29,0,g.edge.base),!g.ruinBlocked,g.key)
}
const edges=area.arches.concat(area.curtain.seals.map(g=>g.edge))
const courtBreaks=[]
let routes=0,ruinedDirections=0,flights=0
let mailDirections=0,lensDirections=0
const walkedDrops=[],cellKey=t=>`${t.id}:${t.zone.cells.indexOf(t)+1}`
const point=t=>({x:t.x,y:area.floor(t.x,t.z,false,t.h),z:t.z})
function reach(p,q){
  const dx=q.x-p.x,dz=q.z-p.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.055))
  for(let i=0;i<n;i++){
    const y=p.y;area.walk(p,dx/n,dz/n)
    assert(Math.abs(y-p.y)<.075,'discontinuous step')
  }
  assert(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)<.04,'ruin approach blocked '+JSON.stringify(q))
}
while(queue.length){
  const c=queue.pop()
  if(visited.has(c))continue
  visited.add(c)
  if(c===smith.ladder.low)queue.push(smith.ladder.high)
  if(c.mirror)queue.push(c.mirror.end)
  if(c.drop){
    if(c.ruinDrop){
      const d=c.ruinDrop,p=point(c),lip=fallPose(d,0),land=fallPose(d,1)
      reach(p,lip);assert(fallProx(d,p.x,p.z))
      assert(area.clear(land.x,land.z,.29,0,d.low.h))
      reach({...land,y:d.low.h},point(d.low))
      assert(c.drop===d.low&&d.low.drop!==c)
      walkedDrops.push(`${cellKey(c)}>${cellKey(d.low)}`)
    }
    queue.push(c.drop)
  }
  for(const f of c.ruinFlights||[]){
    const dest=c===f.low?f.high:f.low,path=c===f.low?f.path:f.path.slice().reverse(),a=path[0],b=path.at(-1),p=point(c)
    for(const [x,z,h] of [[-3.11,a[1]*.23,c.h],...path,[-3.11,b[1]*.23,dest.h],[0,0,dest.h]])reach(p,worldPoint(f,x,z,h))
    assert.equal(area.at(p.x,p.z,p.y),dest)
    queue.push(dest);flights++
  }
  assert(c.zone.en&&area.clear(c.x,c.z,.29,0,c.h),c.zone.name)
  for(const [dx,dz] of [[span,0],[-span,0],[0,span],[0,-span]]){
    const door=edges.find(a=>a.cell===c&&a.nx*dx+a.nz*dz===span||a.other===c&&a.nx*dx+a.nz*dz===-span)
    const next=door?(door.cell===c?door.other:door.cell):area.at(c.x+dx,c.z+dz,c.h)
    const p=point(c)
    const divided=c.partition?.has(next),ruined=door?.ruinBarrier
    if(divided){
      assert(next.partition.has(c)&&!door&&c.id===85&&next.id===85)
      courtBreaks.push(cellKey(c)+'>'+cellKey(next))
    }
    const allowed=next&&(c.id===next.id&&!divided||door&&!ruined)
    // Probe the court at 3.8 cm intervals so one call cannot hide two
    // movement substeps. Tilted stones have authored lips of up to 9 cm.
    const court=c.id===85||next?.id===85,n=court?200:100
    for(let i=0;i<n;i++){
      const y=p.y
      area.walk(p,dx/n,dz/n)
      const onPaving=court&&area.at(p.x,p.z,p.y)?.id===85
      if(onPaving)assert(Math.abs(p.y-impactHeight(p.x,p.z))<.001,'off the impact mesh')
      assert(Math.abs(y-p.y)<(onPaving?.09:.075),'discontinuous step '+cellKey(c))
    }
    const exit=area.walls.find(w=>w.cell===c&&w.exit&&dx===span*w.nx&&dz===span*w.nz)
    if(exit){assert(area.at(p.x,p.z,p.y)?.tower);continue}
    if(door?.seal?.clearance){
      // Narrow offset shutters never remove the original centre masonry.
      const gate=door.seal,a=point(c),b=point(next)
      const from={...a,x:door.x},to={...b,x:door.x}
      assert(gate.open&&allowed)
      assert.equal(area.at(p.x,p.z,p.y),c,'open shutter must not remove the centre wall')
      reach(a,from)
      gate.open=false
      try{
        for(const blocked of [point(c),{...from}]){
          for(let i=0;i<100;i++){
            const y=blocked.y
            area.walk(blocked,dx/100,dz/100)
            assert(Math.abs(y-blocked.y)<.075,'discontinuous step')
          }
          assert.equal(area.at(blocked.x,blocked.z,blocked.y),c,'closed shutter crossed')
        }
        assert(!area.clear(door.x,door.z,.29,0,door.base),'closed shutter has no blocking footprint')
      }finally{gate.open=true}
      if(gate.oneWay&&c===gate.back){
        area.walk(a,to.x-a.x,to.z-a.z)
        assert.equal(area.at(a.x,a.z,a.y),c,'outside cannot walk backwards into black box')
      }else{
        reach(a,to);reach(a,b)
        assert.equal(area.at(a.x,a.z,a.y),next,'released shutter must be a physical route')
      }
      if(gate.oneWay)lensDirections++;else mailDirections++
    }else if(ruined){
      // The remaining stair may climb onto its broken landing, but may not
      // cross the debris into the opposite room's actual centre.
      assert(Math.hypot(p.x-next.x,p.z-next.z,p.y-next.h)>.30,'Collapsed edge still traversable '+c.id+'→'+next.id)
      assert(!area.clear(ruined.x,ruined.z,.29,0,ruined.h),'collapsed geometry is decorative only')
      assert.notEqual(wallDirections(area,next).get(c)?.to,next,'guide suggests collapsed route')
      ruinedDirections++
    }else assert(area.at(p.x,p.z,p.y)===(allowed?next:c),'Traversal from '+c.id+' to '+next?.id+' at '+[c.x,c.z]+' via '+[dx,dz])
    if(door)routes++
    if(allowed)queue.push(next)
  }
}
assert.equal(visited.size,area.tiles.size-area.curtain.ladders.filter(g=>!g.ruin).length)
assert.equal(routes,2*edges.length)
assert.equal(lensDirections,2,'both physical directions tested: only chest to porch passes')
assert.equal(mailDirections,2,'both dispatch shutter directions must be exercised')
assert.equal(ruinedDirections,2*edges.filter(e=>e.ruinBarrier).length)
assert.equal(flights,6)
// Pin the actual traversed endpoints, not just the number of drops: losing a
// previous route must not be hidden by adding another treasure return.
assert.deepEqual(walkedDrops.sort(),[
  '910:3>881:3','924:1>892:2','940:4>910:6','944:2>915:3','987:1>956:1',
  '865:1>830:3','927:1>898:2','930:1>910:1'
].sort(),'traversed one-way ruin drops (room:cell > room:cell)')
assert.deepEqual(courtBreaks.sort(),[[17,23],[18,24],[30,36],[33,39],[42,48]]
  .flatMap(([a,b])=>['85:'+a+'>85:'+b,'85:'+b+'>85:'+a]).sort(),'only the five court breaks block both directions')
assert.equal(area.walls.filter(w=>w.exit).length,0)
assert(area.steps.length>=27&&area.steps.every(s=>s.large))
// The first rendered slab already rises one step above the lower landing.
const keep=cellarFloor({id:10,floors:[]})
assert.equal(keep.steps.length,20)
assert.equal(keep.steps.reduce((n,s)=>n+s.count,0),3360)
for(const map of [cellarFloor(),keep])for(const s of map.steps)for(let i=0;i<s.count;i++){
  const d=s.length*(i+.5)/s.count,x=s.x-d*s.dx,z=s.z-d*s.dz,top=s.h-i*.16
  assert(Math.abs(map.floor(x,z,true,top)-top)<.002,'survey tread below slab')
  assert(Math.abs(map.floor(x,z,false,top)-(top-.08))<.002,'survey walking slope')
  assert.equal(floorAt(map,map.at(x,z,top),x,z,top),1+Math.round((top-.08)/rise),'survey minimap floor')
}
const start=area.zones.get(0).cells[0]
assert.equal(area.lift.stops.length,0)
assert.equal(start.h,-2*rise)
castle.update(new T.Vector3(start.x,start.h+1,start.z))
const batches=scene.children.filter(o=>o.isInstancedMesh&&o.name==='Castle masonry')
const visible=batches.filter(o=>o.visible)
assert(visible.length>0&&visible.length<batches.length)
for(const o of visible){
  assert(o.count>0&&o.count<=o.instanceMatrix.count)
  for(const a of [o.instanceMatrix,o.instanceColor])assert.equal(a.updateRanges[0].count,o.count*a.itemSize)
}
// The shared instance prefix is unchanged outside the terrain sun pass. Test
// its light camera, not the player camera; check the world boxes independently.
{
  const sun=new T.OrthographicCamera(-13,13,13,-13,.1,74)
  sun.layers.set(1)
  sun.position.set(start.x+12,start.h+28,start.z+14)
  sun.lookAt(start.x,start.h+1,start.z);sun.updateMatrixWorld()
  const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse))
  const box=new T.Box3(),matrix=new T.Matrix4(),before=batches.map(o=>[o.visible,o.count,o.layers.mask,o.instanceMatrix.version])
  let tested=0,omitted=0,draws=0
  const result=castle.renderMasonrySun(sun,()=>{
    draws++
    for(const o of visible){
      if(!sun.layers.test(o.layers)){assert(o.visible);continue}
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,matrix);matrix.premultiply(o.matrixWorld)
        box.copy(o.geometry.boundingBox).applyMatrix4(matrix).expandByScalar(.02)
        if(frustum.intersectsBox(box)){assert(o.visible,'sun clipped a possible caster');tested++;break}
      }
      if(!o.visible)omitted++
    }
    return 'rendered'
  })
  assert.equal(result,'rendered');assert.equal(draws,1)
  assert(tested>0&&omitted>0,'sun pass must keep and omit real candidate batches')
  assert.throws(()=>castle.renderMasonrySun(sun,()=>{throw Error('probe restore')}),/probe restore/)
  assert.deepEqual(batches.map(o=>[o.visible,o.count,o.layers.mask,o.instanceMatrix.version]),before)
}
castle.update(new T.Vector3(5000,1,5000))
assert(batches.every(o=>!o.visible&&!o.count),'distant geometry still submitted')
const tex=Object.fromEntries(portraitMaps.map(key=>[key.split('-').at(-1),new T.Texture()]))
const y=createYinling(tex,kit)
scene.add(y.root)
y.root.updateMatrixWorld(true)
let triangles=0,chin=Infinity,crown=-Infinity
const soles=[],v=new T.Vector3()
y.root.traverse(obj=>{
  if(!obj.isMesh)return
  const g=obj.geometry
  for(const [name,attr] of Object.entries(g.attributes)){
    assert.equal(attr.count,g.attributes.position.count,name)
    assert(attr.array.every(Number.isFinite),name)
  }
  for(let i=0;i<g.index.count;i++)assert(g.index.array[i]<g.attributes.position.count)
  const {skinWeight:weight,skinIndex:idx,position:p}=g.attributes
  for(let i=0;i<p.count;i++){
    const h=p.getY(i)
    crown=Math.max(crown,h)
    if(obj.material.map===tex.anime){
      chin=Math.min(chin,h)
      if(h<157){
        // Stay inside the painted V of the chin, even on the underside seen from below.
        const {uv}=g.attributes,u=uv.getX(i),v=uv.getY(i)
        assert(v<.18&&Math.abs(u-.5)+.008<1.26*v,'chin UV outside the painted jaw')
      }
    }
    if(h<8.5)soles.push([obj,i,p.getX(i)<0?0:1])
    let sum=0
    for(let j=0;j<4;j++){
      assert(idx.array[i*4+j]<obj.skeleton.bones.length)
      const w=weight.array[i*4+j]
      assert(w>=0&&w<=1)
      sum+=w
    }
    assert(Math.abs(sum-1)<1e-6,'skin weights')
  }
  triangles+=g.index.count/3
})
// The reference spans about eight heads. Check the bind pose independently of camera perspective.
const heads=crown/(crown-chin)
assert(heads>7.83&&heads<8.32,'head to body ratio '+heads)
function contacts(map){
  const low=[Infinity,Infinity]
  for(const [mesh,i,side] of soles){
    mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld)
    const floor=map?map.floor(v.x,v.z,true,y.root.position.y):0
    low[side]=Math.min(low[side],v.y-floor)
  }
  return low
}
assert(contacts().every(h=>Math.abs(h)<.0015),'boot soles in idle pose')
let time=0
for(const speed of [.41,1.69,4.15]){
  const dt=speed>2?1/47:1/30
  let flight=false
  for(let k=0;k<96;k++){
    y.root.position.z+=speed*dt
    y.pose(time+=dt,dt,speed,0,0,0,()=>0)
    if(k<48)continue
    y.root.updateMatrixWorld(true)
    const low=Math.min(...contacts())
    assert(low>=-.002&&low<.06,'boot contact at '+speed+' m/s')
    if(speed<2)assert(low<.002,'support foot off floor during walk')
    if(low>.015)flight=true
  }
  assert.equal(flight,speed>2,'only the run has an airborne beat')
}
// The same flight of 28 treads in both directions, sampled from heel to toe. On a
// descent the boot rolls off its ball at the nosing, with the toe past the edge.
const stair=area.steps.find(s=>s.large&&!s.ruinRamp&&s.dz===-1)
const feet=['left foot','right foot'].map(n=>y.root.getObjectByName(n))
for(const sign of [-1,1]){
  const p=y.root.position,dt=1/60
  p.set(stair.x,sign>0?stair.h:stair.base,stair.z+(sign>0?-1:stair.length+1))
  y.root.rotation.y=sign>0?0:Math.PI
  for(let i=0;i<295;i++){
    area.walk(p,0,sign*1.69*dt)
    y.pose(time+=dt,dt,1.69,0,0,0,(x,z,tread=true)=>100*(area.floor(p.x+sign*x*.01,p.z+sign*z*.01,tread,p.y)-p.y))
    let low=Infinity
    for(const foot of feet)for(const [z,h] of [[-1.7,11],[8,10.8],[11,10.7],[14,10.7],[17,10.65],[21.73,10.61],[23.5,9.93]]){
      foot.localToWorld(v.set(0,-h,z))
      low=Math.min(low,v.y-area.floor(v.x,v.z,true,p.y))
    }
    assert(low>-.017&&low<.041,'step contact '+low)
  }
}
// Check the skinned heel edges on a turn and the knees on a sprint.
const west=area.arches.find(e=>e.stair?.dx===-1&&!e.ruinBarrier).stair
function stairPose(dt,speed,turn=0,map=area){
  const p=y.root.position,a=y.root.rotation.y,c=Math.cos(a),s=Math.sin(a)
  y.pose(time+=dt,dt,speed,turn,0,0,(x,z,tread=true)=>
    100*(map.floor(p.x+(x*c+z*s)*.01,p.z+(z*c-x*s)*.01,tread,p.y)-p.y))
  y.root.updateMatrixWorld(true)
  assert(feet.every(f=>Math.abs(f.parent.rotation.x)<145*Math.PI/180),'knee folded on stairs')
  const low=contacts(map)
  assert(Math.min(...low)>-.02,'boot through stair '+low)
  if(!speed&&dt===1)assert(Math.max(...low)<.01,'boot above stair '+low)
}
for(let i=0;i<24;i++){
  const p=y.root.position
  p.set(west.x+west.length*14.5/west.count,west.base,west.z)
  p.y=area.floor(p.x,p.z,false,west.base)
  y.root.rotation.y=i*Math.PI/12
  stairPose(1,0)
}
for(let i=0;i<45;i++){
  if(i<15){
    y.root.rotation.y+=Math.PI/15
    area.walk(y.root.position,Math.sin(y.root.rotation.y)*.36/60,Math.cos(y.root.rotation.y)*.36/60)
    stairPose(1/60,.36,1)
  }else stairPose(1/60,0)
}
assert(Math.max(...contacts(area))<.01,'boot above stair after stopping')
for(const sign of [1,-1]){
  const p=y.root.position
  const east=area.steps.find(s=>s.dx===1&&s.large&&!s.rubble&&!s.ruinRamp)
  p.set(east.x-(sign>0?east.length+.62:-.46),sign>0?east.base:east.h,east.z)
  y.root.rotation.y=sign*Math.PI/2
  stairPose(1,0)
  for(let i=0;i<110;i++){
    const speed=4.15*(1-Math.exp(-13*(i+1)/60))
    area.walk(p,sign*speed/60,0)
    stairPose(1/60,speed)
  }
}
// Stop and turn on all twenty keep flights, including the stacked burial stairs.
for(const s of keep.steps){
  const d=s.length*(s.count/2+.5)/s.count
  const p=y.root.position
  p.set(s.x-d*s.dx,s.h-.16*(s.count/2+.5),s.z-d*s.dz)
  for(let k=0;k<8;k++){
    y.root.rotation.y=s.angle+k*Math.PI/4
    stairPose(1,0,0,keep)
  }
}
console.log('Grounded boots during stair turns and stops, bounded knee flexion on wall sprints.')
y.root.position.setScalar(0);y.root.rotation.y=0
for(const pose of [{},{draw:1},{guard:1},{wind:1},{swing:1,charge:1},{follow:1},{hit:1},{dodge:1},{fall:1},{win:1},{cast:1}]){
  y.combat(2.7,pose)
  y.root.updateMatrixWorld(true)
  assert(Math.abs(Math.min(...contacts()))<.002,'combat foot contact '+JSON.stringify(pose))
  assert(y.grip.getWorldPosition(v).y>.38,'combat hand height')
  if(pose.fall)assert(y.head.getWorldPosition(v).y<1.13,'defeat pose')
}
// Brake into a reversal, accelerate out, then interrupt a stop. The supporting
// leg must shorten its step without pulling the torso down in a single frame.
y.pose(0,1,0)
const dt=1/60
let speed=0,previousHead
const lastStep=feet.map(foot=>foot.getWorldPosition(new T.Vector3()))
for(const [frames,wish,turn] of [[47,1.69,0],[15,.36,1],[51,4.15,0],[7,0,0],[39,1.69,0],[45,0,0]]){
  for(let i=0;i<frames;i++){
    speed+=(wish-speed)*(1-Math.exp(-13*dt))
    const heading=y.root.rotation.y+=turn*Math.PI/15
    y.root.position.x+=Math.sin(heading)*speed*dt
    y.root.position.z+=Math.cos(heading)*speed*dt
    y.pose(time+=dt,dt,speed,turn,0,0,()=>0,wish)
    const head=y.head.getWorldPosition(v).y
    if(previousHead!=null)assert(Math.abs(head-previousHead)<.025,'head height discontinuity')
    previousHead=head
    for(const [i,foot] of feet.entries()){
      foot.getWorldPosition(v)
      assert(lastStep[i].distanceTo(v)<.221,'foot position discontinuity')
      lastStep[i].copy(v)
    }
    assert(lastStep[0].distanceTo(lastStep[1])>.068,'boots crossed during turn')
  }
}
y.root.updateMatrixWorld(true)
assert(contacts().every(h=>Math.abs(h)<.0015),'both heels settle after braking')
console.log(heads.toFixed(2)+' heads, unit skin weights, grounded boots, '+textures.length+' local textures.')
console.log(visited.size+' reachable cells, '+routes+' door directions tested, intact walls, '+triangles+' character triangles.')
