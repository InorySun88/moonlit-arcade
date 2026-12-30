import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {rubbleTraversal,supportRubble} from './dist/rubble-hops.js'
// Extend the existing workshop geometry gate; do not spin up another CI job.
export function checkRubbleHops(map,scene,castle,T){
 const paths=map.curtain.ruins.flights.filter(f=>f.rubble),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0)
 assert.deepEqual(paths.map(f=>[f.low.id,f.low.cell,f.high.id,f.high.cell]),[[786,4,815,3],[906,2,936,3]]);
 let tested=0,rays=0,landed=0
 for(const f of paths){const r=f.rubble,delta=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),at=(p,u=0,v=0)=>({x:p.x+r.dx*u-r.dz*v,y:p.h,z:p.z+r.dz*u+r.dx*v})
   assert.equal(r.pads.length,8);assert(Math.abs(r.length-5.20)<1e-6&&Math.abs(r.rise-4.48)<1e-6)
   const p0=r.pads[0];castle.update(new T.Vector3(p0.x,p0.h+1,p0.z),1/60);scene.updateMatrixWorld(true)
   const top=[],mx=new T.Matrix4();scene.traverseVisible(o=>{if(!o.isInstancedMesh||o.geometry.name!=='Broken masonry · load-bearing chipped stone')return
     for(let i=0;i<o.count;i++){o.getMatrixAt(i,mx);mx.premultiply(o.matrixWorld);if(Math.hypot(mx.elements[12]-p0.x,mx.elements[14]-p0.z)>r.length+2)continue;const single=new T.Mesh(o.geometry,o.material);single.matrixWorld.copy(mx);top.push(single)}})
   assert(top.length>0,'missing visible load-bearing stones');
   for(const pad of r.pads)for(const u of [-.16,0,.16])for(const v of [-.48,0,.48]){const q=at(pad,u,v);assert.equal(supportRubble(r,q.x,q.z,q.y),pad.h);ray.set(new T.Vector3(q.x,q.y+.10,q.z),down);ray.near=0;ray.far=.16;const hit=ray.intersectObjects(top,false)[0];assert(hit&&Math.abs(hit.point.y-q.y)<.001,'collision vs actual triangle '+[f.low.id,pad.j,u,v,hit?.point.y]);rays++}
   const dir=d=>({x:r.dx*d,z:r.dz*d});for(const p of r.pads)for(const d of [-1,1]){if(!r.pads[p.j+d])continue
     // Each physically legal footprint in a dense grid of lateral, near- and far-lip inputs must launch. No unreachable edge trapping an honest player.
     for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const q=at(p,p.l/2*i/5,(p.w/2-.29)*j/4);if(!map.clear(q.x,q.z,.29,0,q.y))continue;assert(rubbleTraversal().begin(map,q,dir(d)),[f.low.id,p.j,d,i,j]);tested++}}
   const q=at(p0),h=rubbleTraversal();assert(!h.begin(map,q,{x:r.dz,z:-r.dx}));assert(!h.begin(map,q,dir(1),()=>true));assert.deepEqual(q,at(p0));
   let obstruction=0;assert(!h.begin(map,q,dir(1),()=>++obstruction===31));assert(!h.active);assert.deepEqual(q,at(p0),'guard certificate failed open');
   const ground=at(p0);for(let i=0;i<65;i++)map.walk(ground,r.dx*.07,r.dz*.07,.29);assert.equal(ground.y,p0.h,'smooth ramp resurfaced');assert(delta(ground,p0)<.70);
   for(const rate of [30,60])for(const [start,end] of [[0,7],[7,0]]){const dirn=Math.sign(end-start),q=at(r.pads[start]),h=rubbleTraversal();for(let i=start;i!==end;i+=dirn){const a=r.pads[i],b=r.pads[i+dirn];assert(h.begin(map,q,dir(dirn)));let peak=-Infinity,n=0,contacts=0,planted=0;while(h.active&&n++<rate*2){const res=h.advance(1/rate,map,q);peak=Math.max(peak,q.y);if(res.landed)contacts++;if(Math.abs(q.y-b.h)<1e-7&&delta(q,b)<1e-6)planted++;if(h.active&&h.pose.u>.05&&h.pose.u<.9){assert(!h.begin(map,q,dir(-dirn)),'turned around mid-air');assert.deepEqual(res.contact,at(a),'airborne point must not replace stable save support')}}assert.equal(contacts,1);assert(peak>Math.max(a.h,b.h)+.25);assert(planted>=Math.floor(.1*rate));assert.deepEqual(q,at(b));landed++}}
   // On a middle support a single press commits only one hop; without more
   // intent there is no automatic movement and either direction remains valid.
   const rest=at(r.pads[3]);assert(!h.begin(map,rest,null));assert(!h.active);assert(h.begin(map,rest,dir(-1)));h.cancel();assert(!h.active)
 }
 console.log('Rubble hops:',tested,'legal takeoffs;',rays,'raycast support samples;',landed,'actual landings, both directions at 30/60 Hz; stopped, reversed, blocked with no implicit move.')
}

// Gate the exact production predicates in both modes, including unsaved title
// tours (trip.active is false), in-game tours, and forbidden previews.
const source=readFileSync(new URL('./dist/game.js',import.meta.url),'utf8'),names=['stairContext','stairAllowed','rubbleTour','rubbleContext','rubbleAllowed']
const declarations=names.map(n=>{const line=source.match(new RegExp('^  const '+n+'=.*$', 'm'));assert(line,n);return line[0]})
function movementGates(changes={}){
 const state={view:'walk',trip:{active:false},tour:{title:true},demo:null,ride:null,duel:{active:false},standModel:false,atPost:()=>false,story:{open:false},regionLoading:{active:false},paused:()=>false,vista:null,portrait:false,...changes}
 return vm.runInNewContext(declarations.join(';\n')+';\n[stairAllowed(),rubbleAllowed(),rubbleContext()]',state)
}
for(const active of [false,true]){
 const trip={active}
 for(const title of [false,true]){
   const visit={trip,tour:{title}}
   assert.deepEqual([...movementGates(visit)],[false,true,true],'a true map tour may use rubble, not automatic stairs')
   for(const forbidden of [{view:'free'},{view:'title'},{demo:'sakuya'},{ride:{}},{duel:{active:true}},{standModel:true},{atPost:()=>true},{story:{open:true}},{regionLoading:{active:true}},{tour:{title,actor:{}}},{tour:{title,standing:true}}]){
      assert.deepEqual([...movementGates({...visit,...forbidden})],[false,false,false])
   }
   for(const suspended of [{paused:()=>true},{vista:{}},{portrait:true}])assert.deepEqual([...movementGates({...visit,...suspended})],[false,false,true])
 }
 assert.deepEqual([...movementGates({trip,tour:null})],[active,active,active])
}
assert(source.includes('if(rubbleAllowed()&&rubbleWalk.begin('),'map-tour predicate not connected to launch')
assert(source.includes('if(rubbleWalk.active&&(!rubbleContext()||!rubbleWalk.matches('),'active hops discarded in tour')
assert(source.includes('if(rubbleWalk.pose&&rubbleContext())'),'tour renders a grounded walk pose during the hop')
assert(source.includes("if(mode!=='walk'){climbStairs.cancel();rubbleWalk.cancel();"),'leaving tour mid-hop must synchronously cancel')
assert(source.includes("if(!tour&&trip.active&&view==='walk'"),'tour cannot persist a campaign checkpoint')
assert(source.includes("if(view==='walk'&&!tour&&trip.active){"),'tour cannot enter campaign risk or scripted guards')
console.log('Rubble tour gates: unsaved and active campaign maps, suspended/forbidden contexts, exit cancellation, campaign-write/encounter boundaries.')
