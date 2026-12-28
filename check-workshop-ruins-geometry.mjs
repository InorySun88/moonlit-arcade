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
assert(!wallDirections(m,focus(m,967)).has(cart.trigger))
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
for(const [a,b,ids,levels,before] of [[38,22,[751,850,855,859,823,795,820,805,778,789,814,858,851,840],[0,1,2,3,2,1,2,1,0,1,2,3],124],[495,92,[973,977,987,956,944,915,906,936,940,910,881,875,884,922,926,924,892,37],[3,2,1,2,1,0,1,0],146]]){
 assert.equal(wallDirections(base,focus(base,b)).get(focus(base,a)).steps,before)
 const path=way(a,b),rooms=path.map(t=>t.id);let ix=-1
 for(const id of ids){ix=rooms.indexOf(id,ix+1);assert(ix>=0,'missing '+id)}
 assert.deepEqual(path.filter((t,i)=>!i||t.h!==path[i-1].h).map(t=>Math.round(t.h/8.96)),levels)
 for(const t of path){const d=t.ruinDrop;if(!d)continue;assert.equal(t.drop,d.low);assert(!d.low.ruinFlights?.includes(d));assert(!d.low.drop,'not a reversed drop')}
 console.log('Mandatory route',a,b,path.length-1,'distinct height sequence',levels)
}
assert(m.curtain.ruins.broken.some(x=>x.edge.stair),'ruin blocker occurs beyond an actual original stair')
const balcony=m.curtain.ruins.lookout,front=shortest(focus(m,38),balcony);assert(front.length<=17);assert(m.curtain.ruins.landmarks.map(t=>t.id).join()==='489,491,495')
for(const l of m.curtain.ruins.lifts){const n=wallDirections(m,l.trigger).get(l.foot).steps;assert(n>=10);console.log(l.name,n,'→1');l.open=true;assert.equal(shortest(l.trigger,l.foot).length,2);assert.equal(shortest(l.foot,l.trigger).length,2);l.open=false}
for(const s of m.curtain.ruins.shafts){const {x,z,cells}=s;for(const t of cells.slice(1)){const pos=p(t);assert(!move(pos,x+2,z+2));assert(m.at(pos.x,pos.z,pos.y)===t);const panels=cutPanels(x,z);assert(!panels.some(([a,b,w,d])=>Math.abs(a-x-2)<=w/2&&Math.abs(b-z-2)<=d/2));const old={x:x+2,z:z+2,y:t.h};assert(move(old,x,z),'legacy egress');assert(m.clear(old.x,old.z,.29,0,old.y))}
 console.log(s.material,'true open shaft height',cells.at(-1).h-cells[0].h)}

// With every workshop return released, deleting either earned guard tile must still break progression.
const rd=n=>fs.readFileSync(new URL('./dist/'+n,import.meta.url),'utf8')
const {loadTestRules}=await import('./load-test-rules.mjs');loadTestRules(rd)
const {createJourney}=await import('./dist/rpg.js')
createJourney(JSON.parse(rd('rules/world-map.json')),m,null,221,'challenge')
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
for(const office of [750,870]){
 const count=[0,0,0,0],lost=[0,0,0,0];for(const e of W.ruins.exterior)if(e.cell.id>=office&&e.cell.id<office+120)count[Math.round(e.cell.h/8.96)]++
 for(const f of W.ruins.fractures)if(f.t.id>=office&&f.t.id<office+120){const[a,b,c,d]=f.rect;lost[Math.round(f.t.h/8.96)]+=(c-a)*(d-b)}
 for(const t of m.tiles.values())if(t.id>=office&&t.id<office+120&&t.starCuts)
   lost[Math.round(t.h/8.96)]+=7.6**2-slabPanels({ ...t,ruinCuts:t.starCuts,ruinHole:false }).reduce((s,[,,w,d])=>s+w*d,0)
 assert(lost[3]>lost[2]&&lost[2]>lost[0]);console.log('exterior breaks',office,count,'additional deck loss m2',lost)
}
const star=W.ruins.starView,e=W.ruins.exterior.find(e=>e.cell===star&&e.nx===-1);assert(e);const foot=p(star);assert(!move(foot,e.x-.95,e.z,200));assert(m.at(foot.x,foot.z,foot.y)===star)

for(const g of [...W.seals,...W.ladders,...(W.observatory?.gates||[]),W.winch,W.breach])if(g&&g!==W.tree)g.open=true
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
const {flightGuide,fallPose,fallProx}=await import('./dist/workshop-ruins-paths.js')
const T=await import('./dist/vendor/three.js'),{buildCastle}=await import('./dist/castle.js'),{solidKit}=await import('./dist/geometry.js'),{lighting}=await import('./dist/light.js')
const stage=new T.Scene(),kit=solidKit(JSON.parse(fs.readFileSync(new URL('./dist/sculta.json',import.meta.url),'utf8'))),lights=lighting(stage,{}),castle=buildCastle(stage,m,kit,lights)
const {checkFloorWayfinding}=await import('./check-floor-wayfinding.mjs');checkFloorWayfinding(m,stage,castle,lights,kit)
const tf=m.curtain.ruins.flights.find(f=>f.low.id===751&&f.high.id===792)
const sample={x:-54.63,y:1.12,z:-404.70}
assert(flightGuide(tf.low,tf.high,sample).point.x>sample.x+.5,'HUD pointed back towards the first elbow')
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

for(const d of m.curtain.ruins.drops){
  const lip=fallPose(d,0),land=fallPose(d,1),q=p(d.high);
  assert(move(q,lip.x,lip.z,150),'blocked approach to drop '+d.high.id+'→'+d.low.id)
  assert(fallProx(d,q.x,q.z),'lip is not active')
  assert(m.clear(land.x,land.z,.29,0,d.low.h),'drop landing is obstructed '+d.low.id)
  const l={...land,y:d.low.h}
  assert(move(l,d.low.x,d.low.z,150),'blocked departure from drop '+d.high.id+'→'+d.low.id)
}
console.log('All authored single-direction ledges have a real collision-clear run-up, landing and departure.')
