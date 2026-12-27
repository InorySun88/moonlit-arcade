import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {enterCity,point} from './test-city-entry.mjs'
import * as route from './dist/chapter-two-route.js'
const fresh=()=>({zone:1,node:56,ngPlus:1,visited:{'1:68':true},cleared:{},roomWins:{},bosses:{},worldState:{receipts:{}},roomExploration:{}})
const stage=s=>s.roomExploration.chapterTwoSealRoute.step
const pairs=Object.entries(route.doors).filter(([k])=>!['keep','clock'].includes(k)).map(([,p])=>p)
for(const col of [1,2,3]){
 const s=fresh();route.install(s)
 const f='1:56:'+(col+3),t='1:48:'+col
 assert(route.walkReason(s,f,t));assert(!route.walkReason(s,t,f));assert(!route.walk(s,f,t))
 s.cleared['1:45']=true;assert(!route.walk(s,f,t));s.roomWins['1:45']=1
 assert(route.walk(s,f,t));assert.equal(stage(s),1)
 assert(route.walk(s,'1:48:9','1:49:1'));assert.equal(stage(s),2)
 assert(!route.walk(s,'1:26:6','1:158:1'))
 s.worldState.receipts.wing_1_49={status:'done'};assert(route.walk(s,'1:26:6','1:158:1'))
 s.cleared['1:158']=true;s.roomWins['1:158']=99;s.visited['1:158']=true
 assert(!route.walk(s,'1:158:7','1:40:3'));assert(!route.readyFor44(s))
 s.roomExploration.avenue158GuardDefeated=true;assert(route.walk(s,'1:158:7','1:40:3'))
 assert(!route.walk(s,'1:34:3','1:34:5'));assert(!route.readyFor44(s))
 assert(route.walk(s,'1:21:3','1:34:3'));assert(route.readyFor44(s))
 assert(!route.walk(s,'1:79:3','1:43:1'));s.bosses['1:44']=true
 assert(!route.walk(s,'1:38:1','1:43:1'));assert(route.walk(s,'1:79:3','1:43:1'));assert(route.discovered(s))
 for(const [a,b] of [[false,false],[true,false],[false,true],[true,true]]){
   Object.assign(s.roomExploration,{keepWindSeal:a,clockNeedleSeal:b,keepWindStep:99,clockNeedleStep:99,chapel:65535})
   for(const [from,to] of pairs){const grant=route.pair(s,from,to);assert.equal(grant,a&&b?(from.startsWith('3:')?null:'chapel'):'deny-seals')}
   assert.equal(route.pair(s,'1:0:1','2:1:2'),'deny-pair')
   for(const p of [route.doors.keep,route.doors.clock]){assert.equal(route.pair(s,...p),'south');route.cross(s,...p);assert.equal(route.pair(s,p[1],p[0]),'south')}
 }
 assert.equal(s.roomExploration.chapterTwoSealRoute.towerMask,3)
 assert.equal(s.bosses['0:43'],undefined)
 assert.equal(s.chapterOneCleared,undefined)
}
// Explicit new/legacy snapshots, and an old victory cannot leak into NG+.
const old=fresh();old.bosses['1:44']=true;old.visited['10:0']=true;route.install(old,true)
assert(route.discovered(old));assert(!route.hasBoth(old));assert.equal(route.pair(old,...route.doors.chapel),null);assert.equal(route.pair(old,...route.doors.keep),null) // legal old tower still uses its own bolt
old.ngPlus=2;old.roomExploration={};old.bosses={};route.install(old);assert(!route.discovered(old))
const oldHigh=fresh();oldHigh.zone=8;oldHigh.node=0;route.install(oldHigh,true);assert(route.discovered(oldHigh));assert(!route.hasBoth(oldHigh));assert(oldHigh.roomExploration.chapterTwoSealRoute.legacyTowerMask&1);
const earlyCellar=fresh();earlyCellar.zone=9;route.install(earlyCellar,true);assert(!route.discovered(earlyCellar));
const unearned=fresh();route.install(unearned);unearned.visited['2:1']=true;route.install(unearned,true);assert(!route.discovered(unearned))

// Actual production map and ordinary Journey, not a synthetic map. Only the
// upstream story evidence below is staged to isolate this consumer. Unstaged
// full route evidence (all-card + cellar-bypass, real 45/49/158/44 and both ring
// producers) belongs to the separate end-to-end release validation.
const read=p=>readFileSync(new URL('./dist/'+p,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney,G}=await import('./dist/rpg.js')
const j=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,15,'all-cards')
enterCity(j)
const m=j.map,cell=(map,n,c)=>map.zones.get(n).cells.find(t=>t.cell===c)
for(const [a,b] of [[48,49],[26,158],[158,40]])assert(m.arches.some(e=>e.cell.id===a&&e.other.id===b||e.cell.id===b&&e.other.id===a))
assert.equal(m.routeBars.length,6);assert(m.routeBars.every(g=>!g.open))
// Actual collision from each of the three lanes (the representative arch is
// only its middle lane). No pose may be advanced into room 48 before 45.
for(const c of [4,5,6]){
 const from=cell(m,56,c),to=cell(m,48,c-3),pos=point(from);j.enter(pos,0)
 for(let i=0;i<80;i++)m.walk(pos,(to.x-from.x)/80,(to.z-from.z)/80,.29,j.guardBoundary)
 assert.equal(m.at(pos.x,pos.z,pos.y).id,56)
}
const s=j.state,log=s.roomExploration,r=log.chapterTwoSealRoute
// Polling or pressing a locked, as-yet-unvisited south door must not even
// wire up the destination tower. The next block covers the real opened pair.
for(const [z,ends] of [[10,route.doors.keep],[11,route.doors.clock]]){
 const p=m.ports.find(p=>p.to===z),post=m.avenuePlan.mirrors.find(g=>g.area===z)
 assert.equal('1:'+p.cell.id+':'+p.cell.cell,ends[0]);assert.equal(p.dest,0)
 assert(!post.returnCell,'closed south door wired up its destination tower')
 j.enter(point(p.cell),0)
 const before=JSON.stringify(r)
 for(let i=0;i<2;i++){
   assert.equal(j.prompt(),'请先沿大道调查礼拜堂北扉。')
   assert.equal(j.passage(),undefined)
   assert.deepEqual(j.interact(),{ok:false,reason:'请先沿大道调查礼拜堂北扉。'})
 }
 assert.equal(JSON.stringify(r),before);assert(!post.returnCell,'closed south door wired up its destination tower')
}
r.step=7 // isolated consumer fixture, not a real upstream win
const a=cell(m,43,1),b=cell(j.area(2),1,2)
j.enter(point(a),0);assert(!j.passage());assert(!j.travel(2,point(b),0,'paired').ok)
log.keepWindSeal=true;assert(!j.passage());assert(!j.travel(2,point(b),0,'paired').ok)
for(const z of [10,11]){
 const p=m.ports.find(p=>p.to===z).cell,ends=z===10?route.doors.keep:route.doors.clock
 j.enter(point(p),0)
 const opened=j.passage(),e=j.area(z).ports.find(p=>p.to===1).cell
 assert.equal(opened?.to,z);assert.equal(opened.end,e)
 assert.equal(z+':'+e.id+':'+e.cell,ends[1]);assert(!j.travel(z,point(e),0,'atlas').ok)
 assert(j.travel(z,point(e),0,'paired').ok);assert(j.state.roomExploration.chapterTwoSealRoute.towerMask&(z===10?1:2))
 assert.equal(j.area(z).avenuePost.open,false);assert(j.passage()?.to===1)
 assert(!j.travel(1,point(p),0,'atlas').ok);assert(j.travel(1,point(p),0,'paired').ok)
}
log.clockNeedleSeal=true;j.enter(point(a),0);assert(j.passage()?.to===2)
assert(!j.travel(2,point(b),0,'atlas').ok);assert(j.travel(2,point(b),0,'paired').ok)
assert(r.chapelEntered);assert(j.passage()?.to===1);assert(j.travel(1,point(a),0,'paired').ok)
j.suspend()
console.log('Chapter II: 3 lanes and 6 gates, true-receipt guards, all seal combinations/paired-only travel, lower retreats and legacy/NG+ receipts passed.')
