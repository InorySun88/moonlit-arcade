// Standalone read-only CPU measurement. Run from repo root: node --max-old-space-size=640 check-workshop-ruins-exposure.mjs
// No network, GPU, browser, game source edits, final review, or save writes.
// Counts equal-area 7.6m survey bays; each upper and lower deck separate. Does not
// measure gaze, chest notice or every pixel. Free32 is not a valid passing main view.
// Source of occlusion is the material/geometry placements on THIS map, with opaque closed gates;
// excludes sky/arena, tiny detail and translucent glass. Camera is a grounded eye-height proxy, not
// the free editor. Floor/middle-room rays are in the actual default FOV, not projected from a minimap.
// Only reads authored map, painter, rules and Sculta geometries. Never requests textures or audio.
import fs from 'node:fs';import path from 'node:path';import{pathToFileURL} from'node:url';
import {buildMap}from'./dist/area.js';import{wallDirections}from'./dist/outer-wall-plan.js';import{unsupported,worldPoint}from'./dist/workshop-ruins-paths.js';import{ruinLookout}from'./dist/workshop-ruins.js';
const m=buildMap({...JSON.parse(fs.readFileSync('dist/area.json')),ruinedWorkshops:true}),r=m.curtain.ruins,at=id=>m.zones.get(id).cells[0],id=t=>t.h+';'+t.u+','+t.v,wing=t=>t&&t.id>=750&&t.id<990?t.id<870?'W':'E':'X',runs=[];
for(const [s,a,b] of [['W',38,22],['E',495,92]]){
const start=at(a),target=at(b),seq=[start]
function follow(end){
 const route=wallDirections(m,end)
 while(seq.at(-1)!==end){
  const next=route.get(seq.at(-1))?.to
  if(!next)throw Error('FAIL route to '+end.id)
  seq.push(next)
 }
}
if(s==='W'){follow(r.forge.watch);follow(r.forge.release.trigger);r.forge.release.open=r.forge.open=true}
else{follow(r.cart.watch);follow(r.cart.trigger);r.cart.open=true}
follow(target)
const d=wallDirections(m,target)
const cells=[...m.zones.values()].filter(z=>wing(z)===s).flatMap(z=>z.cells),w=new Set(seq.filter(t=>wing(t)===s)),far=[];
const extras=[];for (const z of m.zones.values()){if(wing(z)!==s||z.type!=='宝箱')continue;const startV=Math.min(...z.cells.map(t=>t.v));const getEnd=()=>[...z.cells].sort((a,b)=>a.v-b.v||((a.v-startV)%2?b.u-a.u:a.u-b.u)).at(-1);const t=getEnd(),toTreasure=wallDirections(m,t),total=(toTreasure.get(start)?.steps??Infinity)+(d.get(t)?.steps??Infinity),cost=total-d.get(start).steps;const opt=Number.isFinite(cost)?cost:'unreachable';extras.push([z.id+':'+(z.cells.indexOf(t)+1),opt]);}
const tt=Array.from(cells).reduce((o,t)=>{const e=d.get(t);if(e)o[wing(t)]=(o[wing(t)]||0)+1;return o},{});console.log('CAND',s,'len',seq.length,'unique',w.size,'N',cells.length,'W floors', [0,8.96,17.92,26.88].map(h=>[...w].filter(t=>Math.abs(t.h-h)<.1).length),'can return destination',tt,'chests',JSON.stringify(extras));runs.push({s,seq,w,cells});}
import {loadTestRules} from './load-test-rules.mjs';loadTestRules(n=>fs.readFileSync('dist/'+n,'utf8'));const{createJourney}=await import('./dist/rpg.js');const j=createJourney(JSON.parse(fs.readFileSync('dist/rules/world-map.json')),m,null,8125,'challenge');r.forge.open=r.cart.open=true;for(const {seq,cells,s,w} of runs){const start=seq[0],finish=seq.at(-1),dir=wallDirections(m,finish),base=dir.get(start).steps,farRaw=new Set(),shortRaw=new Set(),mediumRaw=new Set(),data=[],byRoom=new Map(),route=(st,goal,dirs)=>{const x=[];for(let t=st;t&&x.length<1200;t=dirs.get(t)?.to){x.push(t);if(t===goal)break}return x};const allOpt=new Map();let noReach=0;for(const t of cells){let a=wallDirections(m,t).get(start)?.steps,b=dir.get(t)?.steps;allOpt.set(t,(a??1e3)+(b??1e3)-base);if(a===undefined||b===undefined)noReach++;}let deep=0;for(let [t,d] of allOpt){if(d>=8&&d<999)deep++;}
for(const z of m.zones.values()){if(wing(z)!==s||z.type!=='宝箱')continue;for(const t of z.caches){const df=wallDirections(m,t),d=(df.get(start)?.steps??1e3)+(dir.get(t)?.steps??1e3)-base;if(d===0||d>999)continue;const along=route(start,t,df).concat(route(t,finish,dir));const set=d>=8?farRaw:d<=4?shortRaw:mediumRaw;for(const n of along)if(allOpt.get(n)>0&&wing(n)===s&&!w.has(n))set.add(n);data.push([t.id,t.cell,d]);}}
const overlap=[...farRaw].filter(t=>shortRaw.has(t)||mediumRaw.has(t)).length;const deepCore=[...farRaw].filter(t=>!shortRaw.has(t)&&!mediumRaw.has(t)).length;console.log('DETOUR',s,{g:base,unreachable:noReach,farFar:farRaw.size,uniqueFar:deepCore,sharedTastePaths:overlap,short:shortRaw.size,med:mediumRaw.size,allSpursAt8:deep},data);}
import * as T from './dist/vendor/three.js';
import {lighting}from'./dist/light.js';import{solidKit}from'./dist/geometry.js';
const kit=solidKit(JSON.parse(fs.readFileSync('dist/sculta.json')));
const scene=new T.Scene(),lights=lighting(scene,{});
const srcpath=path.resolve('dist/castle.js'), dpath=pathToFileURL(path.dirname(srcpath)+'/').href;
let src=fs.readFileSync(srcpath,'utf8').replace(/from '\.\//g,"from '"+dpath);
const marker='const a=Math.floor(x/cellSize),b=Math.floor(z/cellSize)';
if(!src.includes(marker))throw Error('changed castle instrumentation');
src=src.replace(marker,"if(!arena)globalThis.capture(g,mat,x,y,z,w,h,d,rot,rx,rz,range,g===cube,city); return; "+marker);
const cap=new Map(), counts={total:0,boxes:0}, groups=new Map(), grid=7.6,opaqueSources=[];
const worldBox=new T.Box3(),matrix=new T.Matrix4(),rotator=new T.Euler(0,0,0,'YXZ'),qu=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3();
const group=(x,z)=>Math.floor(x/grid)+','+Math.floor(z/grid); 
const stRange=[-123,124,-470,-344];
globalThis.capture=(g,mat,x,y,z,w,h,d,rot,rx,rz,far,cube,city)=>{
  if(city||!g||(!w||!h||!d)||x<stRange[0]||x>stRange[1]||z<stRange[2]||z>stRange[3]||y< -1||y>39)return;
  counts.total++; 
  if(!g.boundingBox)g.computeBoundingBox();
  matrix.compose(pos.set(x,y,z),qu.setFromEuler(rotator.set(rx,rot,rz)),scale.set(w,h,d));
  worldBox.copy(g.boundingBox).applyMatrix4(matrix);
  const mi=worldBox.min,ma=worldBox.max; 
  let dx=ma.x-mi.x,dy=ma.y-mi.y,dz=ma.z-mi.z;
  const dimensions=[dx,dy,dz].sort((a,b)=>b-a);
  if(dimensions[0]<.39||dimensions[1]<.09||!Number.isFinite(dx+dy+dz))return;
  if(cube)counts.boxes++;
  const index=opaqueSources.length,box=[mi.x,mi.y,mi.z,ma.x,ma.y,ma.z];
  const det=matrix.determinant();if(Math.abs(det)<1e-10)return;
  opaqueSources.push({box,cube:cube||g.type==='BoxGeometry',g,inv:matrix.clone().invert(),isFloor:mat===lights.surfaces.floor,isGlass:mat.transparent||mat===lights.surfaces.glass,far,isFlatLow:dy<.04});
  for(let a=Math.floor(mi.x/grid);a<=Math.floor(ma.x/grid);a++)for(let b=Math.floor(mi.z/grid);b<=Math.floor(ma.z/grid);b++){const k=a+','+b;let arr=groups.get(k);if(!arr)groups.set(k,arr=[]);arr.push(index)}
};
const instrumented=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));instrumented.buildCastle(scene,m,kit,lights);
console.log('Captured',counts,opaqueSources.length,'bins',groups.size,'rss',Math.round(process.memoryUsage().rss/1e6));

const trackCube=new T.BoxGeometry(); const trackedGates=new Set();
for(const g of [...(m.curtain?.seals||[]),...(m.curtain?.observatory||[]).flatMap(v=>v.shutters||[])]){const e=g.edge;if(g.open||!e||trackedGates.has(e))continue;trackedGates.add(e);const y=e.base+2.5;globalThis.capture(trackCube,lights.surfaces.stone,e.x,y,e.z,e.nx?.24:4.56,5,e.nx?4.56:.24,0,0,0,130,true,false);}
console.log('Opaque closed-gate conservative policy',trackedGates.size);
const vec3=(x,y,z)=>[x,y,z];
let casts=0,checks=0,hitBVH=0,sid=0;const stamp=new Int32Array(opaqueSources.length),treeMap=new Map();
function box(o,d,b,lo=0.001,hi=.997){for(let i=0;i<3;i++){const u=d[i],p=o[i];if(Math.abs(u)<1e-10){if(p<b[i]-1e-7||p>b[i+3]+1e-7)return false;continue;}let a=(b[i]-p)/u,c=(b[i+3]-p)/u;if(a>c){let v=a;a=c;c=v}lo=Math.max(lo,a);hi=Math.min(hi,c);if(lo>hi)return false}return true;}
function tree(g){if(treeMap.has(g))return treeMap.get(g);const a=g.attributes.position,ia=g.index?.array,tris=[],verts=[];const coord=(j,x)=>x===0?a.getX(j):x===1?a.getY(j):a.getZ(j);const count=ia?ia.length:a.count;
for(let i=0;i<count-2;i+=3){const p=[],b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let k=0;k<3;k++)for(let j=0;j<3;j++){const v=coord(ia?ia[i+k]:i+k,j);p.push(v);b[j]=Math.min(b[j],v);b[3+j]=Math.max(b[j+3],v)}tris.push({p,b});}
function build(arr){const b=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];for(let t of arr)for(let j=0;j<3;j++){b[j]=Math.min(b[j],t.b[j]);b[3+j]=Math.max(b[3+j],t.b[3+j])}if(arr.length<=12)return {b,a:arr};let ax=0;for(let j=1;j<3;j++)if(b[j+3]-b[j]>b[ax+3]-b[ax])ax=j;arr.sort((t,v)=>(t.b[ax]+t.b[ax+3])-(v.b[ax]+v.b[ax+3]));const m=arr.length>>1;return {b,l:build(arr.slice(0,m)),r:build(arr.slice(m))};}
const out=build(tris);treeMap.set(g,out);return out;}
function tri(o,d,a){const ax=a[0],ay=a[1],az=a[2],ex=a[3]-ax,ey=a[4]-ay,ez=a[5]-az,fx=a[6]-ax,fy=a[7]-ay,fz=a[8]-az;
let px=d[1]*fz-d[2]*fy,py=d[2]*fx-d[0]*fz,pz=d[0]*fy-d[1]*fx;let det=ex*px+ey*py+ez*pz;if(Math.abs(det)<1e-10)return false;let sx=o[0]-ax,sy=o[1]-ay,sz=o[2]-az;let u=(sx*px+sy*py+sz*pz)/det;if(u<0||u>1)return false;let qx=sy*ez-sz*ey,qy=sz*ex-sx*ez,qz=sx*ey-sy*ex,v=(d[0]*qx+d[1]*qy+d[2]*qz)/det;if(v<0||u+v>1)return false;const t=(fx*qx+fy*qy+fz*qz)/det;return t>.001&&t<.997}
function treeHit(node,o,d){if(!box(o,d,node.b))return false;if(node.a){for(let t of node.a)if(tri(o,d,t.p))return true;return false}return treeHit(node.l,o,d)||treeHit(node.r,o,d)}
function clear(a,b,level){casts++;sid++;const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];let i=Math.floor(a[0]/grid),k=Math.floor(a[2]/grid),ex=Math.floor(b[0]/grid),ez=Math.floor(b[2]/grid),sx=Math.sign(d[0]),sz=Math.sign(d[2]),tx=sx?((sx>0?(i+1):i)*grid-a[0])/d[0]:Infinity,tz=sz?((sz>0?(k+1):k)*grid-a[2])/d[2]:Infinity,stepx=sx?grid/Math.abs(d[0]):Infinity,stepz=sz?grid/Math.abs(d[2]):Infinity;
for(let j=0;j<72;j++){const bin=groups.get(i+','+k)||[];
for(let idx of bin){if(stamp[idx]===sid)continue;stamp[idx]=sid;const s=opaqueSources[idx];if(s.isGlass||s.isFlatLow&&!s.isFloor||level==='box'&&!s.cube)continue;if(!box(a,d,s.box))continue;checks++;const e=s.inv.elements,lo=[0,0,0],dl=[0,0,0];for(let t=0;t<3;t++){lo[t]=e[t]*a[0]+e[4+t]*a[1]+e[8+t]*a[2]+e[12+t];dl[t]=e[t]*d[0]+e[4+t]*d[1]+e[8+t]*d[2];}
const lb=s.g.boundingBox, local=[lb.min.x,lb.min.y,lb.min.z,lb.max.x,lb.max.y,lb.max.z];if(!box(lo,dl,local))continue;if(s.cube)return false;hitBVH++;if(treeHit(tree(s.g),lo,dl))return false;
}if(i===ex&&k===ez)break;if(tx<=tz){i+=sx;tx+=stepx}else{k+=sz;tz+=stepz}}
return true;}

const quant=(v,j=1)=>+v.toFixed(j);
function eyesFor(seq){let cams=[];function add(x,h,z,dx,dy,dz,note){const n=Math.hypot(dx,dy,dz)||1;cams.push({o:[x,h,z],f:[dx/n,dy/n,dz/n],note});}
for(let i=0;i<seq.length;i++){const t=seq[i],p=seq[i-1],n=seq[i+1];
const choose=[p&&[t.x-p.x,t.z-p.z],n&&[n.x-t.x,n.z-t.z]].filter(q=>q&&Math.hypot(...q)>.01);
for(const q of choose){const [dx,dz]=q,mag=Math.hypot(dx,dz);add(t.x,t.h+1.62,t.z,dx/mag,-.12,dz/mag,'walk');}
if(n&&Math.abs(n.h-t.h)<.1&&t.id!==38&&wing(t)!=='X'){let dx=n.x-t.x,dz=n.z-t.z,mag=Math.hypot(dx,dz);if(mag>0)add((t.x+n.x)/2,t.h+1.62,(t.z+n.z)/2,dx/mag,-.12,dz/mag,'mid');}
if(n&&Math.abs(n.h-t.h)>.1){const fl=r.flights.find(p=>p.low===t&&p.high===n||p.high===t&&p.low===n)||r.drops.find(d=>d.from===t&&d.to===n);if(fl){const way=fl.low===t&&fl.kind!=='drop'?fl.path:fl.kind==='drop'?fl.path:[...fl.path].reverse();
const ns=way.map(q=>worldPoint(fl,...q));for(let j=0;j<ns.length-1;j++){const a=ns[j],b=ns[j+1],size=Math.hypot(b.x-a.x,b.z-a.z)||1;add(a.x,a.y+1.62,a.z,(b.x-a.x)/size,(b.y-a.y)*.18/size,(b.z-a.z)/size,'transition');}}}
if(t===r.forge.watch)add(t.x,t.h+1.62,t.z,-1,.10,-.08,'stair')
const v=ruinLookout(t)?.target;if(v?.eye)add(v.eye.x,v.eye.y,v.eye.z,v.x-v.eye.x,v.focus-v.eye.y,v.z-v.eye.z,'vista');
}return cams;}
function inside(o,f,b,limit,any){const d=b.map((x,i)=>x-o[i]),l=Math.hypot(...d);
if(l<.45||l>limit)return false;if(any)return true;const forward=f[0]*d[0]+f[1]*d[1]+f[2]*d[2];if(forward<=0)return false;const flat=Math.hypot(f[0],f[2])||1;const lat=(-f[2]*d[0]+f[0]*d[2])/flat;const y=(d[1]-f[1]*forward)/flat;const a=Math.tan(24*Math.PI/180);return Math.abs(y)<=a*forward&&Math.abs(lat)<=a*16/9*forward;
}
const sqs=[[-1.7,-1.7,.28],[1.7,1.7,.28],[0,0,.86],[-1.7,1.7,1.26],[1.7,-1.7,1.26]];
function floorHere(t,x,z){if(m.at(x,z,t.h)!==t||unsupported(t,x,z,t.h))return false;const y=m.floor(x,z,false,t.h);if(!Number.isFinite(y)||Math.abs(y-t.h)>1.6)return false;
const dx=x-t.x,dz=z-t.z;if(t.ruinCuts?.some(([a,b,c,d])=>dx>a&&dx<c&&dz>b&&dz<d))return false;if(t.ruinHole&&dz>.55&&dz<3.48&&Math.abs(dx)>.55&&Math.abs(dx)<3.48)return false;return y;}
for(const {s,seq,cells,w} of runs){const cameras=eyesFor(seq);let optionalFull=[];for(const mode of ['direct24','direct32','look30','look45','free32']){const any=mode==='free32',lim=mode==='direct24'?24:32, method='mesh';const a=(mode==='look30'?30:mode==='look45'?45:0)*Math.PI/180;const rotated=cameras.flatMap(c=> (a&&c.note!=='vista'?[-a,0,a]:[0]).map(v=>!v?c:({...c,f:[c.f[0]*Math.cos(v)+c.f[2]*Math.sin(v),c.f[1],c.f[2]*Math.cos(v)-c.f[0]*Math.sin(v)]})));let same=0,between=0;const set=new Map();const counts=[0,0,0,0];for(const t of cells){if(w.has(t))continue;let best=0,hadCross=false,seen=false;
const samples=sqs.map(([dx,dz,dy])=>{const x=t.x+dx,z=t.z+dz,y=floorHere(t,x,z);return y===false?null:[x,y+dy,z]});for(const cam of rotated){if(Math.hypot(cam.o[0]-t.x,cam.o[1]-t.h-.85,cam.o[2]-t.z)>lim+1.9)continue;let tally=0,foot=0;for(let j=0;j<samples.length;j++){const b=samples[j];if(!b||!inside(cam.o,cam.f,b,lim,any)||!clear(cam.o,b,method))continue;tally++;if(j<2)foot++;if(tally>=3&&foot)break;}
if(tally>=3&&foot){const sameLevel=Math.abs((cam.o[1]-1.62)-t.h)<3.1;if(sameLevel){same++;seen=true;break;}hadCross=true;}}
if(!seen&&hadCross){seen=true;between++}if(seen){set.set(id(t),true);counts[Math.round(t.h/8.96)]++}}
if(s==='E'&&mode==='look30'){
  const coverage=(w.size+set.size)/cells.length
  if(coverage<.7||coverage>.8)throw Error('Observatory first-pass coverage outside 70–80%: '+coverage)
}
console.log('LOS',s,mode,cameras.length,'floorCountsVonly',counts,'same',same,'crossOnly',between,'W',w.size,'WV',w.size+set.size,'of',cells.length,'pct',quant(100*(w.size+set.size)/cells.length));}
}
console.log('RAYS',casts,checks,hitBVH,'mem',process.memoryUsage().rss,'trees',treeMap.size);
