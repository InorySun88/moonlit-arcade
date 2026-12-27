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
for(const [a,b,ids,before] of [[38,22,[751,789,820,851,840],124],[495,92,[973,940,905,881,37],146]]){
 assert.equal(wallDirections(base,focus(base,b)).get(focus(base,a)).steps,before);const path=way(a,b),P=p(path[0]),rooms=path.map(t=>t.id)
 let offset=-1;for(const id of ids){offset=rooms.indexOf(id,offset+1);assert(offset>=0)}
 for(let i=1;i<path.length;i++){const f=path[i-1],t=path[i],d=f.ruinDrop
   if(d&&t===d.to){assert(!move(P,t.x,t.z),'lip must catch forward travel');assert(reachableLip(d,P.x,P.z));assert(P.y>f.h+1.20)
     Object.assign(P,ruinArrival(d));const retreat={...P};assert(!move(retreat,f.x,f.z),'cannot reverse lip');assert.equal(m.at(retreat.x,retreat.z,retreat.y),t)}
   assert(move(P,t.x,t.z),'collision '+f.id+'→'+t.id+' from '+JSON.stringify(P)+' to '+t.x+','+t.z);assert.equal(m.at(P.x,P.z,P.y),t)}
 console.log(a+'→'+b+' all '+(path.length-1)+' cells narrow movement incl ramps/lip OK')
}
for(const l of m.curtain.ruins.lifts){const n=wallDirections(m,l.trigger).get(l.foot).steps;assert(n>12);console.log(l.name,n,'→1');l.open=true;assert.equal(shortest(l.trigger,l.foot).length,2);assert.equal(shortest(l.foot,l.trigger).length,2);l.open=false}
for(const s of m.curtain.ruins.shafts){const {x,z,cells}=s;for(const t of cells.slice(1)){const pos=p(t);assert(!move(pos,x+2,z+2));assert(m.at(pos.x,pos.z,pos.y)===t);const panels=cutPanels(x,z);assert(!panels.some(([a,b,w,d])=>Math.abs(a-x-2)<=w/2&&Math.abs(b-z-2)<=d/2));const old={x:x+2,z:z+2,y:t.h};assert(move(old,x,z),'legacy egress');assert(m.clear(old.x,old.z,.29,0,old.y))}
 console.log(s.material,'true open shaft height',cells.at(-1).h-cells[0].h)}

