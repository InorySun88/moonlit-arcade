import fs from 'node:fs'
import assert from 'node:assert/strict'
import{buildMap}from'./dist/area.js'
import{wallDirections}from'./dist/outer-wall-plan.js'
import{ruinArrival,reachableLip,cutPanels}from'./dist/workshop-ruins.js'
const data=JSON.parse(fs.readFileSync(new URL('./dist/area.json',import.meta.url)))
const m=buildMap({...data,ruinedWorkshops:true}),base=buildMap(data)
const focus=(m,id)=>m.zones.get(id).cells[0],p=t=>({x:t.x,y:t.h,z:t.z})
const shortest=(from,to)=>{const q=wallDirections(m,to),a=[];for(let t=from;t;t=q.get(t)?.to)a.push(t);assert.equal(a.at(-1),to);return a}
const way=(from,to)=>shortest(focus(m,from),focus(m,to))
function move(P,x,z,limit=100){for(let k=0;k<limit;k++){const dx=x-P.x,dz=z-P.z,len=Math.hypot(dx,dz);if(len<.005)return true;const old=[P.x,P.z],f=Math.min(1,.115/len);m.walk(P,dx*f,dz*f,.29);if(Math.hypot(P.x-old[0],P.z-old[1])<.001)return false}return false}
for(const [a,b,ids,levels,before] of [[38,22,[751,850,855,859,823,795,820,805,778,789,814,858,851,840],[0,1,2,3,2,1,2,1,0,1,2,3],124],[495,92,[973,977,987,956,944,915,906,936,940,937,910,881,922,892,37],[3,2,1,2,1,0,1,0],146]]){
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
