import {arcadeLip} from './dist/court-impact.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import{buildMap}from'./dist/area.js'
import{wallDirections}from'./dist/outer-wall-plan.js'
import{ruinArrival,reachableLip,cutPanels}from'./dist/workshop-ruins.js'
import {slabPanels} from './dist/workshop-ruins-paths.js'
const data=JSON.parse(fs.readFileSync(new URL('./dist/area.json',import.meta.url)))
const m=buildMap(data),base=buildMap({...data,ruinedWorkshops:false})
const focus=(m,id)=>m.zones.get(id).cells[0],p=t=>({x:t.x,y:t.h,z:t.z})
const shortest=(from,to)=>{const q=wallDirections(m,to),a=[];for(let t=from;t;t=q.get(t)?.to)a.push(t);assert.equal(a.at(-1),to);return a}
const way=(from,to)=>shortest(focus(m,from),focus(m,to))
const {cart,crest}=m.curtain.ruins
for(const shortcuts of [true,false])assert(!wallDirections(m,focus(m,967),shortcuts).has(cart.trigger))
assert.equal(shortest(cart.trigger,cart.watch).length,5)
for(let dx=-3.2;dx<=3.2;dx+=.1){
 const q=p(cart.trigger);q.x+=dx
 assert(!move(q,q.x,cart.portal.z-1.2)&&q.z>cart.portal.z,'bypass beside the chart cart')
}
cart.open=true
assert(!m.clear(cart.x+cart.shift,cart.z,.29,0,cart.trigger.h),'parked trolley lost collision')
for(const sign of [-1,1]){
 const q={x:crest.x,y:crest.h,z:crest.z+3.8*sign}
 assert(move(q,crest.x,crest.z)&&Math.abs(q.y-crest.h-crest.rise)<.01,'missing bridge crown')
 assert(!move(q,crest.x+2.1,crest.z)&&q.x<=crest.x+crest.half)
 assert(move(q,crest.x,crest.z-3.8*sign)&&Math.abs(q.y-crest.h)<.01)
}
function move(P,x,z,limit=100){for(let k=0;k<limit;k++){const dx=x-P.x,dz=z-P.z,len=Math.hypot(dx,dz);if(len<.005)return true;const old=[P.x,P.z],f=Math.min(1,.115/len);m.walk(P,dx*f,dz*f,.29);if(Math.hypot(P.x-old[0],P.z-old[1])<.001)return false}return false}
const forge=m.curtain.ruins.forge
assert.deepEqual([750,780,810,840].map(start=>Array.from({length:30},(_,i)=>start+i).filter(id=>!m.zones.has(id)).length),[7,12,15,17])
const approach=shortest(focus(m,38),forge.watch)
assert.deepEqual(approach.map(t=>t.id),[38,754,754,751,751,750,763,799,791])
assert(shortest(forge.watch,forge.trigger).includes(forge.ladder.low))
for(const shortcuts of [true,false])assert(!wallDirections(m,focus(m,22),shortcuts).has(forge.trigger))
assert(!move(p(forge.trigger),forge.back.x,forge.back.z),'closed ore cart')
forge.open=true
assert(move(p(forge.trigger),forge.back.x,forge.back.z),'clear doorway')
for(const [a,b,ids,levels,before] of [[38,22,[751,755,759,761,86,798,805,87,827,830,793,801,812,818,813,88,845,840],[0,.5,1,1.5,2,1.5,1,1.5,2,2.5,3],124],[495,92,[973,977,978,974,969,970,985,987,956,957,950,944,915,907,908,906,936,941,940,910,881,875,877,886,885,922,926,924,892,37],[3,2,1,2,1,0,1,0],146]]){
 assert.equal(wallDirections(base,focus(base,b)).get(focus(base,a)).steps,before)
 const path=way(a,b),rooms=path.map(t=>t.id);let ix=-1
 for(const id of ids){ix=rooms.indexOf(id,ix+1);assert(ix>=0,'missing '+id)}
 assert.deepEqual(path.filter((t,i)=>!i||t.h!==path[i-1].h).map(t=>Math.round(t.h/4.48)/2),levels)
 for(const t of path){const d=t.ruinDrop;if(!d)continue;assert.equal(t.drop,d.low);assert(!d.low.ruinFlights?.includes(d));assert(!d.low.drop,'not a reversed drop')}
 console.log('Mandatory route',a,b,path.length-1,'distinct height sequence',levels)
}
// The landing at 879 vanished. Stair 89 hangs from 915 with no lower exit.
const stair89=map=>map.arches.filter(e=>e.stair&&e.cell.id===89).map(e=>e.other.id)
assert.deepEqual(stair89(base),[879,915])
assert.deepEqual(stair89(m),[915])
assert(!m.zones.has(879))
way(915,89)
assert(m.curtain.ruins.landmarks.map(t=>t.id).join()==='489,491,495')
for(const l of m.curtain.ruins.lifts){if(l.fixed)continue;const n=wallDirections(m,l.trigger).get(l.foot).steps;assert(n>=10);console.log(l.name,n,'→1');l.open=true;assert.equal(shortest(l.trigger,l.foot).length,2);assert.equal(shortest(l.foot,l.trigger).length,2);l.open=false}
for(const s of m.curtain.ruins.shafts){const {x,z,cells}=s;for(const t of cells.slice(1)){const pos=p(t);assert(!move(pos,x+2,z+2));assert(m.at(pos.x,pos.z,pos.y)===t);const panels=cutPanels(x,z);assert(!panels.some(([a,b,w,d])=>Math.abs(a-x-2)<=w/2&&Math.abs(b-z-2)<=d/2));const old={x:x+2,z:z+2,y:t.h};assert(move(old,x,z),'legacy egress');assert(m.clear(old.x,old.z,.29,0,old.y))}
 console.log(s.material,'true open shaft height',cells.at(-1).h-cells[0].h)}

// With every workshop return released, deleting either earned guard tile must still break progression.
const rd=n=>fs.readFileSync(new URL('./dist/'+n,import.meta.url),'utf8')
const {loadTestRules}=await import('./load-test-rules.mjs');loadTestRules(rd)
const {createJourney}=await import('./dist/rpg.js')
const journey=createJourney(JSON.parse(rd('rules/world-map.json')),m,null,221,'challenge')
const W=m.curtain;
assert(!cart.open);cart.open=true
// No fresh approach through the destroyed side gate. An older pose at
// the former edge can retreat onto the same tile, never cross the rift.
const court=m.zones.get(85).cells.filter(t=>t.ruinCuts)
assert.deepEqual(court.map(t=>t.u),[53,54,55,56,57])
const lips=[...court,...m.zones.get(89).cells]
assert(lips.every(t=>t.ruinCuts?.length===3))
for(const t of lips)for(const [a,b,c,d] of t.ruinCuts){
 const x=t.x+(a+c)/2,z=t.z+(b+d)/2
 assert(!slabPanels(t).some(([u,v,w,h])=>Math.abs(x-u)<w/2&&Math.abs(z-v)<h/2))
 assert(!move({...p(t),z},x,z))
 if(base.clear(x,z,.29,0,t.h))assert(move({x,y:t.h,z},t.x,z))
}
const {from,to,edge}=W.jump,run=p(from)
assert.equal(from.drop,to);assert(!to.drop)
assert(move(run,edge.x-.7,from.z)&&!move(run,to.x,to.z))
const upper=focus(m,967)
assert(move(p(to),upper.x,upper.z),'turn from the landing into the upper gallery')
for(const q of W.ruins.fractures){const {t,rect:[a,b,c,d],rails}=q,p0=p(t),x=t.x+(a+c)/2,z=t.z+(b+d)/2;assert(rails.length===2);assert(!move(p0,x,z,200));assert(m.at(p0.x,p0.z,p0.y)===t)}
const broken=[...m.tiles.values()].filter(t=>t.fracture)
assert(broken.length>=40)
assert(broken.some(t=>t.fracture.rim[0]<3&&t.fracture.rim[8]<3),'cracks must cross multiple bays')
for(const t of broken){
 const {nx,nz,rim}=t.fracture
 assert(rim[4]<3.5&&rim[4]>.4)
 assert(!move(p(t),t.x+nx*3.65,t.z+nz*3.65),'missing ground must stop walking '+t.id)
}
for(const office of [870]){
 const count=[0,0,0,0],lost=[0,0,0,0];for(const e of W.ruins.exterior)if(e.cell.id>=office&&e.cell.id<office+120)count[Math.round(e.cell.h/8.96)]++
 for(const f of W.ruins.fractures)if(f.t.id>=office&&f.t.id<office+120){const[a,b,c,d]=f.rect;lost[Math.round(f.t.h/8.96)]+=(c-a)*(d-b)}
 for(const t of m.tiles.values())if(t.id>=office&&t.id<office+120&&t.starCuts)
   lost[Math.round(t.h/8.96)]+=7.6**2-slabPanels({ ...t,ruinCuts:t.starCuts,ruinHole:false }).reduce((s,[,,w,d])=>s+w*d,0)
 assert(lost[3]>lost[2]&&lost[2]>lost[0]);console.log('exterior breaks',office,count,'additional deck loss m2',lost)
}
const star=W.ruins.starView,e=W.ruins.exterior.find(e=>e.cell===star&&e.nx===-1);assert(e);const foot=p(star);assert(!move(foot,e.x-.95,e.z,200));assert(m.at(foot.x,foot.z,foot.y)===star)

for(const g of [...W.seals,...W.ladders,...(W.observatory?.gates||[]),W.winch,W.breach,forge])if(g&&g!==W.tree)g.open=true
W.tree.open=false
for(const [id,from,exit] of [[840,38,22],[37,495,92]]){
 const post=m.zones.get(id).bossTile,t=focus(m,from);
 assert(post&&post.id===id,'guard fixture missing');
 const M={...m,arches:m.arches.filter(e=>e.cell!==post&&e.other!==post),at(x,z,h){let s=m.at(x,z,h);return s===post?undefined:s}}
 assert(wallDirections(m,focus(m,exit)).has(t),'positive control: exit is reachable');
 for(const end of [focus(m,exit),W.tree.trigger,W.sluice.trigger,focus(m,43)]){
   assert(!wallDirections(M,end).has(t),'guard can be bypassed with side routes open: '+id+'→'+end.id)
 }
}
console.log('No alternate branch / released return ladder bypasses either original guard.')

// Actual UI guide must point along each physically reachable elbow, including the
// instant the nearest deck changes half way up/down. The original reproducible
// HUD failure was a valid uphill pose pointing back toward the lower entry.
const {flightGuide,fallPose,fallProx,worldPoint}=await import('./dist/workshop-ruins-paths.js')
const T=await import('./dist/vendor/three.js'),{buildCastle}=await import('./dist/castle.js'),{solidKit}=await import('./dist/geometry.js'),{lighting}=await import('./dist/light.js')
const carving=new T.Texture() // Enable the live TEXTURED path without a WebGL upload.
const stage=new T.Scene(),kit=solidKit(JSON.parse(fs.readFileSync(new URL('./dist/sculta.json',import.meta.url),'utf8'))),lights=lighting(stage,{carving}),castle=buildCastle(stage,m,kit,lights)
// Check the narrow cut and the actual moving mesh, not just its walk blocker.
// The follow camera stays 5 m behind the player for the entire approach.
{
  const g=W.lensReturn,{x,z,base}=g.edge,view=new T.Vector3(x,base+1.4,z+5)
  const feet=lights.U.hero.value,previousFeet=feet.clone(),old=g.open
  const bars=stage.getObjectByName('Outer Wall · '+g.name),ray=new T.Raycaster()
  const set=(open,dz,height=0)=>{
    g.open=open;feet.set(x,base+height,z+dz);castle.update(view);stage.updateMatrixWorld(true)
  }
  const hit=(u,y,sign)=>{
    ray.set(new T.Vector3(x+u,base+y,z+.72*sign),new T.Vector3(0,0,-sign))
    ray.near=0;ray.far=1.44
    return ray.intersectObjects(stage.children.filter(o=>o.visible&&(o===bars||o.name==='Castle masonry')),false).length>0
  }
  set(false,1);assert(bars.visible&&hit(.03,1.18,1))
  set(true,1);assert(!bars.visible)
  for(const sign of [-1,1]){
    for(const [u,y] of [[-.30,.45],[.28,1.65],[-.24,2.12]])assert(!hit(u,y,sign),'overlay in black-box aperture')
    assert(hit(1.08,1.35,sign)&&hit(0,2.65,sign),'old masonry pier and lintel must remain')
  }
  set(true,-.28);assert(!bars.visible,'finish passing before closing')
  set(true,-.42);assert(!bars.visible,'do not lower the grille across the departing body')
  // Cold Continue has no preceding opening animation. At the very first
  // nonzero dt the permitted body is already inside the shutter throat.
  for(const dz of [.08,-.28]){
    set(false,1.5);g.open=true;feet.set(x,base,z+dz)
    castle.update(view,1/60);stage.updateMatrixWorld(true)
    assert(!bars.visible,'cold passage must not animate bars through the body '+dz)
  }
  set(false,1.5);g.open=true;feet.set(x,base,z+1.5)
  castle.update(view,1/60);assert(bars.visible,'retain the normal raising animation on a safe approach')
  set(true,-1.17);assert(!bars.visible,'body still passing until it clears the porch setback')
  set(true,-1.3);assert(bars.visible,'porch approach stops before the leaf can rise')
  set(true,.9);assert(!bars.visible)
  set(true,.9,8.96);assert(bars.visible,'other floor cannot raise grille')
  g.open=old;feet.copy(previousFeet);castle.update(view)
}
// The brass nosing and the masonry riser formerly occupied the same plane
// on both Royal Forge sun stairs. Probe actual submitted triangles, not the
// recipe: a moving camera can otherwise alternate between the two colours.
{
  const stairs=m.arches.filter(e=>e.stair?.sunStair)
  assert.deepEqual(stairs.map(e=>[e.cell.id,e.other.id].sort((a,b)=>a-b).join(':')).sort(),['87:805','87:827'])
  const matrix=new T.Matrix4(),ray=new T.Raycaster()
  ray.far=.13
  for(const {stair:s} of stairs){
    const tread=s.length/s.count,local=[]
    castle.update(new T.Vector3(s.x-s.dx*s.length/2,(s.h+s.base)/2,s.z-s.dz*s.length/2))
    stage.updateMatrixWorld(true)
    stage.traverseVisible(batch=>{
      if(!batch.isInstancedMesh||![lights.surfaces.bronze,lights.surfaces.edge].includes(batch.material))return
      for(let i=0;i<batch.count;i++){
        batch.getMatrixAt(i,matrix);matrix.premultiply(batch.matrixWorld)
        const v=matrix.elements,along=(s.x-v[12])*s.dx+(s.z-v[14])*s.dz,across=(v[12]-s.x)*s.dz-(v[14]-s.z)*s.dx
        if(Math.abs(across)>.02||along<-.02||along>s.length+.02||v[13]<s.base||v[13]>s.h)continue
        const piece=new T.Mesh(batch.geometry,batch.material)
        piece.matrixWorld.copy(matrix);local.push(piece)
      }
    })
    ray.ray.direction.set(s.dx,0,s.dz)
    assert.equal(s.count,28)
    for(let i=0;i<s.count;i++)for(const side of [-s.width*.4,0,s.width*.4]){
      const run=s.length-i*tread+.08
      ray.ray.origin.set(s.x-run*s.dx+side*s.dz,s.base+.16*i+.127,s.z-run*s.dz-side*s.dx)
      const hits=ray.intersectObjects(local,false)
      const brass=hits.find(h=>h.object.material===lights.surfaces.bronze)
      const stone=hits.find(h=>h.object.material===lights.surfaces.edge)
      assert(brass&&stone,'missing physical brass or backing on tread '+i)
      const gap=stone.distance-brass.distance
      assert(gap>=.002&&gap<=.005,'brass must stand a few mm proud of its riser; tread '+i+' gap '+gap)
    }
  }
}
// The 899→922 return arm rises beneath the surviving Hall crossing. Probe
// the actual near-LOD stone *and* its fractured trim; the 2F walkway also
// has to remain traversable. Testing only the stair's centre misses the trim.
{
  const flight=m.curtain.ruins.flights.find(f=>f.low.id===899&&f.high.id===922)
  const t=flight.high,ray=new T.Raycaster(),up=new T.Vector3(0,1,0),near=[]
  const mat=new T.Matrix4(),bounds=new T.Box3(),sample=new T.Vector3()
  const shaft=new T.Box3(new T.Vector3(t.x-3.48,t.h-1.5,t.z-2.39),new T.Vector3(t.x+1.10,t.h+.45,t.z+1.55))
  castle.update(new T.Vector3(t.x-1.9,t.h-1.8,t.z-.6));stage.updateMatrixWorld(true)
  for(const batch of stage.children.filter(o=>o.visible&&o.isInstancedMesh)){
    const g=batch.geometry;g.computeBoundingBox()
    for(let i=0;i<batch.count;i++){
      batch.getMatrixAt(i,mat);mat.premultiply(batch.matrixWorld)
      if(!bounds.copy(g.boundingBox).applyMatrix4(mat).intersectsBox(shaft))continue
      const piece=new T.Mesh(g,batch.material);piece.matrixWorld.copy(mat);near.push(piece)
    }
  }
  assert(near.length,'expected real stone, treads and masonry at the crossing')
  for(const side of [-.875,-.55,0,.55,.875])for(const along of [-1.02,-.86,-.65,-.53,-.385,-.29,0,.29,.62]){
    const z=t.z+along,x=t.x-1.90+side
    const rise=flight.path[2],end=flight.path[3],hint=rise[2]+(along-rise[0])*(end[2]-rise[2])/(end[0]-rise[0])
    const h=m.floor(x,z,false,hint);assert(Math.abs(h-hint)<.001,'probe left the real upper run')
    ray.set(sample.set(x,h+.80,z),up);ray.far=2.1
    const underside=ray.intersectObjects(near,false)[0]?.point.y??Infinity
    assert(underside-h>1.85,'headroom below stone or broken trim: '+[side,along,underside-h])
    if(along===0)assert(underside<t.h,'upper crossing missing over stairs')
  }
  // At the rightmost legal lane the outer sleeve of the shipped Field
  // model sweeps another 24cm to the side, 1.22m above its bearing point.
  // An unmoved decorative lip intersects it even after widening the hole.
  const x=t.x-1.90+.875,z=t.z-1.586,h=m.floor(x,z,false,t.h-.99)
  ray.set(sample.set(x+.24,h+.85,z+.008),up);ray.far=.46
  assert(!ray.intersectObjects(near,false).length,'right sleeve brushes the chipped rim')
  // Turning and strafe cases: the actual Field hair/outer hand can sweep
  // past the bearing point and above the upper wearing surface. The old
  // thick left and right shoulders still intersected it; simply thinning
  // those pieces would leave a top-face crossing. Check the entire local
  // vertical sweep at the two sides, not only a centreline head probe.
  const deckStone=near.filter(o=>o.material===lights.surfaces.floor||o.material===lights.surfaces.stone||o.geometry.name.startsWith('Fracture · '))
  for(const across of [-3.32,-3.25,-.60,-.51])for(const along of [-1.58,-1.34,-1.05,-.77]) {
    const x=t.x+across,z=t.z+along
    ray.set(sample.set(x,t.h-.57,z),up);ray.far=.86
    assert(!ray.intersectObjects(deckStone,false).length,'turning hair or hand crosses upper shoulder '+[across,along])
    assert(!m.clear(x,z,.05,0,t.h),'visible opening must not have invisible upper support')
  }
  // Both sides of the central north run still sit on sound stone. The
  // opposite lower-run opening starts at +.99, so its walking spine has
  // at least 1.30m continuous width; no implicit phantom floor.
  for(const along of [-2.25,-1.68,-.86])for(const across of [-.39,-.19,.01,.21,.41,.61,.81,.94]){
    const x=t.x+across,z=t.z+along
    assert(m.clear(x,z,.02,0,t.h),'north spine unsupported at '+[across,along])
    ray.set(sample.set(x,t.h-.7,z),up);ray.far=.72
    assert(ray.intersectObjects(deckStone,false).length,'north spine has invisible support '+[across,along])
  }
  for(const across of [-.11,.65])for(const dir of [-1,1]){
    const a={x:t.x+across,y:t.h,z:t.z+(dir===1?-2.15:.30)}
    assert(move(a,a.x,t.z+(dir===1?.30:-2.15))&&Math.abs(a.y-t.h)<.001,'north spine passage failed '+[across,dir])
  }
  // Both axes of the old walking route, including near its upper edge. No
  // lifted floor, deleted bridge, teleport or one-sided exit to buy clearance.
  for(const axis of ['x','z'])for(const off of [-.29,0,.26])for(const dir of [-1,1]){
    const a={x:t.x,y:t.h,z:t.z},b={...a},across=axis==='x'?'z':'x'
    a[axis]-=dir*2.68;b[axis]+=dir*2.68;a[across]+=off;b[across]+=off
    assert(move(a,b.x,b.z)&&Math.abs(a.y-t.h)<.001,'upper crosswalk lost '+[axis,off,dir])
  }
}
// The ground-floor 899/895 shutter is directly beneath the west aisle of
// Glassblower's Hall (922:4 -> 922:3). An open shortcut must never look like
// a closed upstairs gate. Sample the actual moving iron and brass, not a stub.
{
  const gate=m.curtain.seals.find(g=>g.key==='899-895'),e=gate.edge
  const [upper,other]=[gate.trigger.above,gate.back.above]
  assert.deepEqual([upper.id,upper.cell,other.id,other.cell],[922,4,922,3])
  const meshes=stage.children.filter(o=>o.name==='Outer Wall · '+gate.name)
  assert.equal(meshes.length,2,'measure both rods and crossbars')
  const pose=new T.Vector3(upper.x,upper.h,upper.z),mat=new T.Matrix4(),bounds=new T.Box3()
  const extrema=dt=>{
    castle.update(pose,dt)
    let lo=Infinity,hi=-Infinity
    for(const o of meshes){
      assert(o.visible);o.getMatrixAt(0,mat);o.geometry.computeBoundingBox()
      bounds.copy(o.geometry.boundingBox).applyMatrix4(mat)
      lo=Math.min(lo,bounds.min.y);hi=Math.max(hi,bounds.max.y)
    }
    return [lo,hi]
  }
  const original=gate.open;gate.open=false;extrema(0)
  for(const open of [false,true,false]){
    gate.open=open
    for(let i=0;i<24;i++){
      const [lo,hi]=extrema(1/60)
      assert(hi<upper.h-.55,'lower grille sticks through the 2F slab')
      if(i===23)assert(open?lo>e.base+5.7:Math.abs(lo-e.base)<.001)
    }
    assert.equal(m.clear(e.x,e.z,.29,0,e.base),open,'lower doorway follows its bolt')
    assert(move(p(upper),other.x,other.z)&&move(p(other),upper.x,upper.z),'2F aisle must stay open both ways')
  }
  gate.open=original;extrema(0)
}
const {checkFloorWayfinding}=await import('./check-floor-wayfinding.mjs');checkFloorWayfinding(m,stage,castle,lights,kit)
const tf=m.curtain.ruins.flights.find(f=>f.low.id===786&&f.high.id===815)
const sample=worldPoint(tf,-1.43,-1.90,tf.low.h+1.12)
assert(flightGuide(tf.low,tf.high,sample).point.z<sample.z-.5,'HUD pointed back towards the first elbow')
for(const f of m.curtain.ruins.flights)for(const [from,to]of [[f.low,f.high],[f.high,f.low]]){
  let q={x:from.x,y:from.h,z:from.z},n=0
  while(Math.hypot(q.x-to.x,q.z-to.z,q.y-to.h)>.05&&n++<650){
    const floor=m.at(q.x,q.z,q.y),next=floor===from?to:{x:to.x+7.6,z:to.z,id:-1,h:to.h}
    const target=flightGuide(floor,next,q)?.point||{x:to.x,z:to.z}
    const dx=target.x-q.x,dz=target.z-q.z,L=Math.hypot(dx,dz),scale=Math.min(1,.10/(L||1))
    m.walk(q,dx*scale,dz*scale)
  }
  assert(Math.hypot(q.x-to.x,q.z-to.z,q.y-to.h)<.05,'Compass stuck on flight '+from.id+'→'+to.id+' at '+JSON.stringify(q))
}
console.log('All real switchbacks steer both directions from each foot, through the mid-deck and along the elbows.')

const endpoint=t=>t.id+':'+(t.zone.cells.indexOf(t)+1)
const expectedDrops=['987:1→956:1','944:2→915:3','940:4→910:6','910:3→881:3',
  '924:1→892:2','865:1→830:3','927:1→898:2']
if(m.curtain.ruins.clockFrame)expectedDrops.push('930:1→910:1')
assert.deepEqual(m.curtain.ruins.drops.map(d=>endpoint(d.high)+'→'+endpoint(d.low)).sort(),expectedDrops.sort())
for(const d of m.curtain.ruins.drops){
  const lip=fallPose(d,0),land=fallPose(d,1),q=p(d.high);
  assert(move(q,lip.x,lip.z,150),'blocked approach to drop '+d.high.id+'→'+d.low.id)
  assert(fallProx(d,q.x,q.z),'lip is not active')
  assert(m.clear(land.x,land.z,.29,0,d.low.h),'drop landing is obstructed '+d.low.id)
  const l={...land,y:d.low.h}
  assert(move(l,d.low.x,d.low.z,150),'blocked departure from drop '+d.high.id+'→'+d.low.id)
}
console.log('All authored single-direction ledges have a real collision-clear run-up, landing and departure.')

// At the north-bank interaction, a held sprint used to enter the moving
// trunk. Use the real player resolver and the actual instanced trunk pose;
// ordinary routing and camera rays must not inherit this transient hold.
{
  const tree=W.tree,foot=p(tree.trigger),eye=new T.Vector3(),matrix=new T.Matrix4()
  const trunk=stage.getObjectByName('Outer Wall · '+tree.name),dt=1/30
  assert(trunk?.isInstancedMesh)
  const tick=dt=>{castle.update(eye.set(foot.x,1.68,foot.z),dt);trunk.getMatrixAt(0,matrix)}
  const walk=dz=>m.walk(foot,0,dz,.29,journey.guardBoundary)
  tree.open=false;tick(0)
  walk(tree.back.z-foot.z)
  const shore=foot.z
  assert(shore>tree.trigger.z&&shore<tree.edge.z)
  tree.open=true // ordinary interaction and save/reload are covered in the two-mode route
  assert(m.clear(tree.edge.x,tree.edge.z,.29,0,foot.y)&&m.clear(tree.edge.x,tree.edge.z,.24,1.3,foot.y))
  assert(wallDirections(m,tree.back).get(tree.trigger)?.to===tree.back)
  let sampled=0
  for(let i=0;i<32;i++){
    const raised=matrix.elements[5]>.001
    walk(4.15*dt)
    if(raised){sampled++;assert(Math.abs(foot.z-shore)<.12,'entered the falling oak before its trunk was level')}
    tick(dt)
  }
  assert(sampled>20&&Math.abs(matrix.elements[5])<.001,'oak did not finish its existing fall')
  walk(tree.back.z-foot.z);assert.equal(m.at(foot.x,foot.z,foot.y),tree.back)
  walk(tree.trigger.z-foot.z);assert.equal(m.at(foot.x,foot.z,foot.y),tree.trigger)
  tree.open=false;tick(0)
}

// The old empty-rift fixture in check-outer-details exercises the intact plan.
// Probe the culled batches and real walker of the current campaign here.
{
  const tree=W.tree
  tree.open=false
  castle.update(new T.Vector3(-12,12,-429),0)
  stage.updateMatrixWorld(true)
  const drawn=stage.children.filter(o=>o.visible&&o.isInstancedMesh&&(o.layers.mask&1))
  for(const obj of drawn)obj.computeBoundingSphere()
  const terrain=drawn.filter(o=>o.geometry.name.startsWith('Court · '))
  // ORNAMENT samples UV directly. A missing attribute silently binds (0,0)
  // in WebGL, so check the rendered batch, including its thin bevel faces.
  const trim=terrain.find(o=>o.geometry.name==='Court · trim')
  assert(trim?.material.defines.ORNAMENT&&trim.material.defines.TEXTURED)
  assert.equal(trim.material.uniforms.pattern.value,carving)
  const {position,uv}=trim.geometry.attributes
  assert(uv?.itemSize===2&&uv.count===position.count,'Court trim needs one UV pair per vertex')
  for(let i=0;i<position.count;i+=3){
    const u=uv.getX(i),v=uv.getY(i)
    const area=(uv.getX(i+1)-u)*(uv.getY(i+2)-v)-(uv.getY(i+1)-v)*(uv.getX(i+2)-u)
    assert(Number.isFinite(area)&&Math.abs(area)>1e-8,'collapsed carving UV on face '+i/3)
  }
  const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
  function height(x,z,meshes=terrain){
    ray.set(new T.Vector3(x,48,z),down)
    ray.far=88
    return ray.intersectObjects(meshes,false)[0]?.point.y
  }
  const bay=m.zones.get(85).cells.find(t=>t.cell===16)
  const bayHeight=height(bay.x,bay.z)
  assert(Math.abs(bayHeight+2.07)<.001&&Math.abs(m.floor(bay.x,bay.z,false,bay.h)-bayHeight)<.001,'85/16 sunken paving and footing')
  // Sweep the full strip, including both interfaces and the old slot ends.
  for(let i=0;i<13;i++)for(let j=0;j<43;j++){
    const x=-34.19+7.58*i/12,z=-436.99+37.98*j/42
    assert(height(x,z)>-4.5&&!m.at(x,z,0),'foundation gap or shortcut '+[x,z])
  }
  for(let u=54;u<=58;u++){
    const z=(1-u)*7.6
    for(const x of [-33.7,-32,-30.4,-28,-26.9]){
      assert(height(x,z)>-4.5,'open foundation at '+[x,z])
      assert(!m.at(x,z,0),'foundation became a shortcut')
    }
    const q={x:-22.8,z,y:m.floor(-22.8,z,false,0)}
    m.walk(q,-10,0)
    assert(q.x>-26.6,'walked through west parapet')
  }
  // Sample the former gold coping and merlons in the actual draw list.
  // The fallen courses still mark the collision edge, with clear gaps above.
  let low=0,high=0
  for(let i=0;i<76;i++){
    const z=-436.75+i*.5,y=height(-26.71,z,drawn)
    if(y<.69)low++
    if(y>1)high++
    assert(height(-27.1,z)>-.1,'missing visible rubble at '+z)
    assert(!m.clear(-26.55,z,.29,0,0),'open plaza boundary at '+z)
  }
  assert(low>=24&&high>=6,'lost broken parapet silhouette')
  const middle=height(-13,-448.4)
  assert(middle<-8&&middle>-12)
  for(const x of [-22,-14,-8,0,6]){
    assert(height(x,-448.4)<-2)
    for(const z of [-459.7,-437.1])assert(height(x,z)>-1)
    for(const [z,dir] of [[-433.2,-1],[-463.6,1]]){
      if(!m.at(x,z,0))continue
      const q={x,z,y:m.floor(x,z,false,0)}
      m.walk(q,0,dir*31,.29,journey.guardBoundary)
      assert(dir===1?q.z<=-459.8:q.z>=-437,'walked onto closed crossing')
    }
  }
  for(let x=-10;x<=10;x++)for(const sign of [-1,1]){
    const z=sign===1?-463.6:-433.2,q={x,z,y:m.floor(x,z,false,0)}
    m.walk(q,0,32*sign,.29,journey.guardBoundary)
    assert(sign===1?q.z<=-459.8:q.z>=-437,'closed bank '+[x,z])
  }
  const lips=[]
  for(const x of [-30,-22,-14,-8,0,5]){
    let z=-437.1
    while(z>-451&&height(x,z)>-1.5)z-=.25
    assert(z>-451)
    lips.push(z)
  }
  assert(Math.max(...lips)-Math.min(...lips)>1.5,'parallel scarp')
  // The shot must now pass through the former wall, with masonry still at
  // the sill. A broken facade in front of an intact box fails both cuts.
  const eye=new T.Vector3(30.4,15.1,-402.8),aim=new T.Vector3(-33.81,6.05,-416.93)
  ray.set(eye,aim.clone().sub(eye).normalize())
  ray.far=eye.distanceTo(aim)+.7
  assert(!ray.intersectObjects(drawn,false).some(h=>h.point.x<-33),'765/4 still intact')
  assert(height(-35,-418,drawn)<5&&height(-40,-418,drawn)<5&&
    height(-40.5,-418,drawn)>8,'cut back roof and surviving support')
  ray.set(new T.Vector3(-32,1,-418),new T.Vector3(-1,0,0))
  ray.far=2
  assert(ray.intersectObjects(terrain,false).length,'missing sill')
  // Sight through the missing outer courses; preserve the lower wall
  // collision, 791's load-bearing deck and the two surviving room floors.
  for(const [id,z] of [[765,-410.4],[765,-418],[773,-425.6]]){
    ray.set(new T.Vector3(-32,5,z),new T.Vector3(-1,0,0))
    ray.far=3
    assert(!ray.intersectObjects(drawn,false).length,'restored wall box '+z)
    const q={x:-38,y:0,z}
    assert.equal(m.at(q.x,z,0).id,id)
    assert(m.clear(q.x,z,.29,0,0))
    m.walk(q,7.6,0)
    assert(q.x<-34.2,'breach became a doorway '+z)
    if(z===-410.4){
      assert.equal(m.at(-38,z,8.96).id,791)
      assert.equal(m.floor(-38,z,false,8.96),8.96)
    }else{
      assert(height(-35,z,drawn)<5,'intact eave '+z)
      assert(Math.abs(height(-38,z,drawn))<.01,'occupied floor lost or covered '+z)
    }
  }
  for(const x of [-45.6,-38])assert.notEqual(m.at(x,-433.2,0)?.id,776,'lost ground cannot stay beneath its replacement rubble')
  // Only the approaches stay at grade. The former centre line now crosses the bowl.
  for(const t of [W.royal.back,W.outer.trigger,W.tree.back,m.at(0,-433.2,0)])
    assert(Math.abs(m.floor(t.x,t.z,false,t.h)-t.h)<.001,'moved a threshold')
  assert(m.floor(0,-418,false,0)<-7)
  for(let x=-2.5;x<=2.5;x+=.5){
    const q={x,z:-433.2,y:m.floor(x,-433.2,false,0)}
    m.walk(q,0,47,.29,journey.guardBoundary)
    assert(q.z<-418,'straight through central fracture at '+x)
  }
  const paving=terrain.filter(o=>/paving|spall|plates|scour/.test(o.geometry.name))
  for(const x of [-45.6,-38])assert.equal(height(x,-433.2,paving),undefined,'no phantom paving over the two lost bays')
  // Follow both collapsed strips through every bay, excluding the existing
  // fracture and observatory notch panels, which keep their own geometry.
  for(const west of [true,false]){
    let low=0,high=0,count=0
    for(let j=0;j<(west?24:56);j++)for(let i=0;i<(west?16:7);i++){
      const x=(west?-49.4:11.4)+.95*(i+.37),z=-437+.95*(j+.62)
      if(west ? !m.at(x,z,0)?.courtDeck : x>=arcadeLip(58-(j>>3)))continue
      const y=m.floor(x,z,false,0)
      assert(Math.abs(y-height(x,z,paving))<.001,'split slab contact '+[x,z])
      low=Math.min(low,y);high=Math.max(high,y)
      if(Math.abs(y)>.25)count++
    }
    assert(count>70&&low<(west?-.95:-2.5)&&high>.45)
  }
  let min=0,max=0,damaged=0,deep=0
  for(let j=0;j<56;j++)for(let i=0;i<40;i++){
    const x=-26.6+(i+.32)*.95,z=-437+(j+.73)*.95
    const y=m.floor(x,z,false,0)
    min=Math.min(min,y);max=Math.max(max,y)
    if(Math.abs(y)>=.2)damaged++
    if(y<=-.4)deep++
    assert(Math.abs(y-height(x,z,paving))<.001,'shoe height '+[x,z,y])
  }
  assert(min<-8&&max>.15)
  assert(damaged>540&&deep>225,"court damage shrank to isolated pits")
  tree.open=true
  castle.update(new T.Vector3(0,2,-451),0)
  for(const s of [-1,1])for(const z of [-456,-448.4,-440.8]){
    assert(m.clear(s*1.069,z,.29,0,0))
    assert(!m.clear(s*1.071,z,.29,0,0))
  }
  tree.open=false
  console.log('Court floor range',min,max,'bowl',middle,'south lip',lips)
}
