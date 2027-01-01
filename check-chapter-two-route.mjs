import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap,span} from './dist/area.js'
import {wallDirections} from './dist/outer-wall-plan.js'
import {mainRoad,avenueSurvey} from './dist/avenue-map.js'
import * as T from './dist/vendor/three.js'
import {routeGrilles} from './dist/avenue-route-grilles.js'
import {flightGuide,dropGuide} from './dist/workshop-ruins-paths.js'
import {rise} from './dist/tower.js'
import {enterCity,point} from './test-city-entry.mjs'
import * as route from './dist/chapter-two-route.js'
const fresh=()=>({zone:1,node:56,ngPlus:1,visited:{'1:68':true},cleared:{},roomWins:{},bosses:{},worldState:{receipts:{}},roomExploration:{}})
const stage=s=>s.roomExploration.chapterTwoSealRoute.step
const galleryPairs=[['2:33:23','2:117:5'],['2:34:33','2:127:5']]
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
   for(const [x,y] of galleryPairs){assert.equal(route.pair(s,x,y),'deny-pair');assert.equal(route.pair(s,y,x),'deny-pair')} // not admitted yet, even with both seals
   for(const p of [route.doors.keep,route.doors.clock]){assert.equal(route.pair(s,...p),'south');route.cross(s,...p);assert.equal(route.pair(s,p[1],p[0]),'south')}
 }
 route.cross(s,...route.doors.chapel) // the external threshold, not a gallery, records admission
 for(const [x,y] of galleryPairs){assert.equal(route.pair(s,x,y),'chapel');assert.equal(route.pair(s,y,x),'chapel')}
 assert.equal(route.pair(s,galleryPairs[0][0],galleryPairs[1][1]),'deny-pair') // never pair opposite towers
 assert.equal(s.roomExploration.chapterTwoSealRoute.towerMask,3)
 assert.equal(s.bosses['0:26'],undefined)
 assert.equal(s.chapterOneCleared,undefined)
}
// Explicit new/legacy snapshots, and an old victory cannot leak into NG+.
const old=fresh();old.bosses['1:44']=true;old.visited['10:0']=true;route.install(old,true)
assert(route.discovered(old));assert(!route.hasBoth(old));assert.equal(route.pair(old,...route.doors.chapel),null);assert.equal(route.pair(old,...route.doors.keep),null) // legal old tower still uses its own bolt
for(const [x,y] of galleryPairs){assert.equal(route.pair(old,x,y),null);assert.equal(route.pair(old,y,x),null)} // legacy uses original doors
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
const {awakening}=await import('./dist/awakening.js')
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
const playSource=read('play.js')
// Only record toast/translation output; run the real interaction with the
// actual paired south door and production campaign response in each locale.
const interactionBody=playSource.slice(playSource.indexOf('  function interact(){'),playSource.indexOf('  function fieldAction('))
const pressLocked=new Function('trip','s','hint','translate','discoveryHint','fieldPose',interactionBody+';interact()')
for(const [z,ends] of [[10,route.doors.keep],[11,route.doors.clock]]){
 const p=m.ports.find(p=>p.to===z),post=m.avenuePlan.mirrors.find(g=>g.area===z)
 assert.equal('1:'+p.cell.id+':'+p.cell.cell,ends[0]);assert.equal(p.dest,0)
 assert(!post.returnCell,'closed south door wired up its destination tower')
 // Supply the same live feet and facing as the actual createPlay binding.
 const player=point(p.cell),yaw=.73
 j.enter(player,yaw)
 const before=JSON.stringify(r)
 for(let i=0;i<2;i++){
   assert.equal(j.prompt(),'请先沿大道调查礼拜堂北扉。')
   assert.equal(j.passage(),undefined)
   assert.deepEqual(j.interact(),{ok:false,reason:'请先沿大道调查礼拜堂北扉。'})
   let toast,poseCalls=0
   pressLocked(j,s,v=>toast=v,(...a)=>a[i],route.discoveryHint,()=>{
     poseCalls++
     return {pos:player,yaw}
   })
   assert.equal(poseCalls,1)
   assert.equal(toast,['Follow the Avenue and inspect the chapel entrance first.','请先沿大道调查礼拜堂北扉。'][i])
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
assert(r.chapelEntered);assert(j.passage()?.to===1)
const admitted=JSON.stringify(r)
for(const [x,y] of galleryPairs){
 const at=key=>cell(j.map,...key.split(':').slice(1).map(Number)),origin=at(x),landing=at(y)
 const post=j.map.chapel.mirrors.find(g=>g.origin===origin)
 assert.equal(post.landing,landing)
 assert(j.enter(point(origin),0).ok)
 for(const target of [landing,origin]){
   assert.equal(j.passage()?.end,target)
   assert(!j.travel(2,point(target),0,'atlas').ok)
   assert(j.travel(2,point(target),0,'paired').ok)
   assert(!j.prompt().includes('礼拜堂北扉'))
 }
 assert(!post.open&&!post.ladder.open)
}
assert.equal(JSON.stringify(r),admitted)
j.enter(point(b),0);assert(j.travel(1,point(a),0,'paired').ok)
j.suspend()
console.log('Chapter II: 3 lanes and 6 gates, true-receipt guards, all seal combinations/paired-only travel, lower retreats and legacy/NG+ receipts passed.')

// Exercise the same Party > Chat buttons in both languages (only the DOM is
// recorded). The chapter handler must not grant a seal or advance a room.
function partyLines(j){
 const previous=globalThis.document
 function node(){
   const children=new Map()
   return {dataset:{},children:[],focus(){},setAttribute(){},showModal(){this.open=true},
     replaceChildren(...items){this.children=items},
     querySelector(k){if(!children.has(k))children.set(k,node());return children.get(k)}}
 }
 try{
   globalThis.document={createElement:node}
   return [0,1].map(lang=>{
     const txt=(...args)=>args[lang],dialog=node(),ui=awakening(dialog,{trip:j,txt,release(){}})
     assert(j.canPartyTalk);ui.party();assert(dialog.open)
     const line=dialog.querySelector('.storyText p'),intro=line.textContent
     dialog.querySelector('.chat').onclick()
     assert.equal(line.textContent,intro)
     assert.equal(dialog.querySelector('#sceneTitle').textContent,txt(j.map.area.en,j.map.area.name))
     return line.textContent
   })
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
}

function streetAtlas(mode){
 const j=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,313,mode)
 j.begin({newGame:true})
 if(mode==='challenge')j.state.bosses['0:26']=true // isolated initial district admission
 enterCity(j)
 const map=j.map,s=j.state,log=s.roomExploration,r=log.chapterTwoSealRoute
 const cell=(id,c)=>map.zones.get(id).cells.find(t=>t.cell===c)
 // Keep the stage unchanged while sampling either side of its approach. The
 // reverse tree starts at the district entrance, but its goal must be the
 // same far side the minimap gives when the player stands at the threshold.
 const handoff=(step,near,threshold,destination)=>{
   r.step=step
   const at=t=>{j.enter(point(t),0);return mainRoad(map)}
   const before=at(near);assert(!before.has(destination.id),'premature atlas destination')
   const guided=at(threshold)
   assert.equal(map.routeTarget(threshold),destination)
   assert(guided.has(destination.id),'atlas misses doorway '+threshold.id+':'+threshold.cell+' → '+destination.id+':'+destination.cell)
   assert(avenueSurvey(map,threshold.id,(_,zh)=>zh).includes('<path data-focus="'+destination.id+'" fill="#edc277"'),'area survey must paint the new goal')
   assert.equal(mainRoad(map),guided,'reopening at the same objective reuses the road')
   assert(!at(near).has(destination.id),'stepping back must not retain the next door')
   assert.equal(r.step,step)
 }
 s.cleared['1:45']=true;s.roomWins['1:45']=1
 handoff(0,cell(45,5),cell(56,5),cell(48,2))
 handoff(1,cell(48,8),cell(48,9),cell(49,1))
 s.worldState.receipts.wing_1_49={status:'done'}
 handoff(2,cell(26,5),cell(26,6),cell(158,1))
 log.avenue158GuardDefeated=true
 handoff(3,cell(158,6),cell(158,7),cell(40,3))
 j.suspend()
}
for(const mode of ['challenge','all-cards'])streetAtlas(mode)

// Exercise the production grille instances, not just a flag. Before the first
// forward crossing the same aperture is passable on one face only.
function checkAvenueGrilles(j){
 const map=j.map,log=j.state.roomExploration,r=log.chapterTwoSealRoute
 const scene=new T.Scene(),paint=routeGrilles({layout:map,scene,cube:new T.BoxGeometry(),m:{bronze:new T.MeshBasicMaterial()},stage:{value:false}})
 const matrix=new T.Matrix4(),grilles=scene.children
 assert.equal(grilles.length,2) // uprights and horizontal bands
 const check=(g,p,closed)=>{
   paint(0,p)
   for(const obj of grilles){
     let shown=false
     for(let i=0;obj.visible&&i<obj.count;i++){
       obj.getMatrixAt(i,matrix)
       if(Math.hypot(matrix.elements[12]-g.x,matrix.elements[14]-g.z)<.001)shown=true
     }
     assert.equal(shown,closed,'grille at '+g.from.id+'→'+g.to.id+' viewed from '+j.state.node)
   }
 }
 // The independently earned receipts are upstream of this presentation test.
 j.state.worldState.receipts.wing_1_49={status:'done'};log.avenue158GuardDefeated=true
 for(const [a,b,stage] of [[48,49,1],[158,40,3]]){
   const g=map.routeBars.find(g=>g.from.id===a&&g.to.id===b)
   r.step=stage
   for(const [f,t,blocked] of [[g.to,g.from,true],[g.from,g.to,false],[g.to,g.from,false],[g.from,g.to,false]]){
     const p=point(f);j.enter(p,0,true);assert.equal(j.state.node,f.id)
     assert.equal(map.routeBlocked(f,t),blocked);check(g,p,blocked)
     for(let i=0;i<32;i++){
       map.walk(p,(t.x-f.x)/32,(t.z-f.z)/32,.29,j.guardBoundary);j.enter(p,0);check(g,p,blocked)
     }
     assert.equal(map.at(p.x,p.z,p.y),blocked?f:t)
     assert.equal(r.step,blocked?stage:stage+1)
   }
 }
}

// Run the production compass over the real Avenue. Count searches (not elapsed
// time), and compare every cached arrow to a fresh reverse tree for that goal.
function streetCompass(j){
 const map=j.map,player=point(map.zones.get(56).center),game=read('game.js')
 const between=(a,b)=>{const i=game.indexOf(a),k=game.indexOf(b,i+1);assert(i>=0&&k>i);return game.slice(i,k)}
 let builds=0
 const shells={map,trip:j,player,origin:j.area(0),span,rise,flightGuide,dropGuide,avenueTreeRevision:route.avenueTreeRevision,
   wallDirections:(...args)=>{builds++;return wallDirections(...args)}}
 const guide=new Function(...Object.keys(shells),`
   const view='walk',tour=null,duel={},showRoute=true,vista=null,ride=null,yaw=0,
     direction={lastChild:{}},targetName={},txt=(_,zh)=>zh,arrivalHint=()=>{},aimGuide=()=>{};
   let trail;
   `+between('  const gates=()', "  const direction=document.createElement('button')")+
     between('  function guide(){','  function viewFromRampart(')+
     'return {guide,gates,trail:()=>trail,main:()=>{trail=null},select:target=>{trail={map,target}}}')(...Object.values(shells))
 const cell=(n,c)=>map.zones.get(n).cells.find(t=>t.cell===c),out=cell(56,5),inside=cell(48,2)
 const sample=(n,label)=>{
   const before=builds;guide.guide();assert.equal(builds-before,n,label)
   const {tree,target}=guide.trail(),expected=wallDirections(map,target)
   assert.equal(tree.size,expected.size,label)
   for(const [t,step] of expected){const got=tree.get(t);assert(got,label);assert.equal(got.to,step.to,label);assert.equal(got.steps,step.steps,label)}
 }
 const cross=(from,to,allowed)=>{
   Object.assign(player,point(from));j.enter(player,0)
   for(let i=0;i<32;i++){
     map.walk(player,(to.x-from.x)/32,(to.z-from.z)/32,.29,j.guardBoundary)
     j.enter(player,0)
   }
   assert.equal(map.at(player.x,player.z,player.y),allowed?to:from)
 }
 Object.assign(player,point(out));j.enter(player,0);sample(1,'initial target')
 const log=j.state.roomExploration,r=log.chapterTwoSealRoute
 j.state.cleared['1:45']=true;cross(out,inside,false);sample(0,'an ordinary clear did not open the gate')
 j.state.roomWins['1:45']=1;sample(1,'earned west gate')
 cross(out,inside,true);assert.equal(r.step,1);sample(1,'first crossing changes the objective')
 const openGates=guide.gates();cross(inside,out,true);sample(0,'unlocked return')
 assert.notEqual(guide.gates(),openGates,'the HUD must still receive the occupied side')
 cross(out,inside,true);sample(0,'unlocked re-entry')
 guide.select(cell(43,1));sample(1,'new manual destination')
 cross(inside,out,true);sample(0,'manual destination stays cached')
 for(const [description,change] of [
   ['new step',()=>r.step=2],['49 receipt',()=>j.state.worldState.receipts.wing_1_49={status:'done'}],
   ['158 guard',()=>log.avenue158GuardDefeated=true],['44 boss',()=>j.state.bosses['1:44']=true],
   ['wind seal',()=>log.keepWindSeal=true],['clock seal',()=>log.clockNeedleSeal=true],
   ['old 44 access',()=>r.legacy44=true],['old 158 access',()=>r.legacy158=true],
   ['legacy chapel',()=>r.legacyChapel=true]
 ]){change();sample(1,description)}
 const door=map.avenuePlan.devices.find(g=>g.bit)
 for(const flag of [true,false]){
   door.open=flag;log.avenueGates=flag?(log.avenueGates||0)|door.bit:log.avenueGates&~door.bit
   sample(1,'actual device '+flag)
 }
 // The route cache can outlive a title-screen reset, and an old character
 // behind a locked gate can leave but cannot get back in.
 j.afterErase(false);j.begin({newGame:true})
 // These upstream facts affect admission to the test district, not its gates.
 j.state.bosses['0:26']=true;enterCity(j)
 Object.assign(player,point(inside));j.enter(player,0);sample(1,'fresh gates after reset')
 cross(inside,out,true);sample(1,'one-way retreat while west gate is locked')
 cross(out,inside,false);sample(0,'reverse blocked')
 // With identical permissions, a separate run also invalidates the cached tree.
 j.afterErase(false);j.begin({newGame:true});j.state.bosses['0:26']=true;enterCity(j)
 Object.assign(player,point(out));j.enter(player,0);sample(1,'new run with unchanged gates')

 // Isolate presentation with real district/door/UI consumers and staged
 // upstream wins. Re-entering the chapel remains a valid manual destination.
 const s=j.state,flags=s.roomExploration,quest=flags.chapterTwoSealRoute
 s.worldState.flags.fujino_companion=true
 for(const [step,en,zh] of [[0,/western camp/,/西营/],[1,/Trumpeter/,/号手/],[2,/guards/,/守军/],
   [3,/Purple-Hook/,/紫钩/],[4,/Rally Shrine/,/合军歇所/],[5,/lord of the Avenue/,/大道领主/]]){
   quest.step=step
   const lines=partyLines(j);assert.match(lines[0],en);assert.match(lines[1],zh)
 }
 s.bosses['1:44']=true
 assert.deepEqual(partyLines(j),['Inspect the chapel entrance.','到礼拜堂北扉调查。'])
 quest.step=7
 assert.deepEqual(partyLines(j),['Inspect the seals in the lower Keep and Clock Tower, in either order.','分别前往主塔、时计塔下层解印，顺序不限。'])
 // Visiting both towers does not count as releasing either seal.
 for(const [z,n,guideName] of [[10,20,'windGuide'],[11,1,'needleGuide']]){
   const door=cell(n,1);j.enter(point(door),0)
   const port=j.passage();assert.equal(port?.to,z);assert(j.travel(z,point(port.end),0,'paired').ok)
   const local=j[guideName];assert(local);assert.deepEqual(partyLines(j),local)
   assert(j.travel(1,point(door),0,'paired').ok)
 }
 assert.equal(quest.towerMask,3)
 const entrance=cell(43,1)
 j.enter(point(entrance),0);assert(!j.passage());assert.match(j.interact().event.en,/Visit the lower Keep and Clock Tower/)
 for(const [keep,clock,left,right,zh] of [
   [true,false,'released','sealed','金针望台 未解'],
   [false,true,'sealed','released','听风楼 未解']]){
   flags.keepWindSeal=keep;flags.clockNeedleSeal=clock
   const lines=partyLines(j)
   assert.equal(lines[0],`Chapel seals: Listening Tower ${left} · Needle Lookout ${right}`)
   assert.match(lines[1],new RegExp(zh));assert(!quest.chapelEntered)
   j.enter(point(entrance),0);assert(!j.passage())
   assert.deepEqual(j.interact().event,{en:lines[0],text:lines[1]})
 }
 flags.keepWindSeal=flags.clockNeedleSeal=true
 assert.deepEqual(partyLines(j),['Both seals are released. Return to the chapel.','双封印已解，返回礼拜堂。'])
 assert(mainRoad(map).has(43))
 Object.assign(player,point(cell(79,3)));j.enter(player,0)
 guide.main();guide.guide();assert(guide.trail().auto);assert.equal(guide.trail().target,entrance)
 j.enter(point(entrance),0);const port=j.passage();assert.equal(port?.to,2)
 const chapelDoor=j.area(2).zones.get(1).cells.find(c=>c.cell===2)
 assert(j.travel(2,point(chapelDoor),0,'paired').ok);assert(quest.chapelEntered)
 const complete=['Both seals have been released.','两道封印均已解除。']
 assert.deepEqual(partyLines(j),complete)
 assert(j.travel(1,point(entrance),0,'paired').ok)
 j.enter(player,0);assert.deepEqual(partyLines(j),complete);assert.deepEqual(route.avenueGuide(s),complete)
 guide.guide();assert(!guide.trail(),'completed automatic arrow must not fall back to the Chapel Doors')
 assert.equal(mainRoad(map).size,0,'cached atlas must not highlight a completed objective')
 guide.select(entrance);sample(1,'manual return to the chapel is still available')
 assert.equal(guide.trail().target,entrance)
 checkAvenueGrilles(j)
 j.suspend()
}
// The cellar bypass has access to local lower-tower devices, not the
// Waterways beyond them. Use the real paired doors; only upstream Avenue
// discovery is staged in this focused test.
function lowerTowerShortcuts(j,mode){
 j.afterErase(false);j.begin({newGame:true})
 const post=j.map.curtain.postern
 assert(j.enter(point(post.trigger),0).ok);assert(j.interact().cut)
 const from=j.passage(),street=j.area(1),underBridge=street.ports.find(p=>p.to===0&&p.room===from.dest&&p.dest===from.room)
 assert(j.travel(1,point(underBridge.cell),0,'paired').ok)
 const log=j.state.roomExploration,r=log.chapterTwoSealRoute
 r.step=7
 const south=street.ports.find(p=>p.to===11)
 assert(j.enter(point(south.cell),0).ok)
 assert(j.travel(11,point(j.passage().end),0,'paired').ok)
 const water=j.map.ports.find(p=>p.to===5),lever=j.map.survey.devices.find(g=>g.trigger===water.cell)
 assert.deepEqual([water.cell.id,water.cell.cell],[2,24])
 assert.deepEqual([lever.edge.cell.id,lever.edge.other.id].sort((a,b)=>a-b),[2,95])
 assert(j.enter(point(water.cell),0).ok)
 assert.equal(lever.open,false);assert.equal(j.prompt(),lever.name)
 const bits=log.foundry||0,stage=JSON.stringify(r)
 assert(j.interact().cut);assert(lever.open);assert.equal(log.foundry,bits|lever.bit)
 assert.equal(JSON.stringify(r),stage)
 assert(!log.keepWindSeal&&!log.clockNeedleSeal&&!j.state.bosses['0:26']&&!j.state.chapterOneCleared)
 if(mode==='challenge'){
   assert.match(j.prompt(),/裂城兽/);assert(!j.interact().ok);assert(!j.passage())
   const far=j.area(5).ports.find(p=>p.to===11&&p.room===water.dest&&p.dest===water.room)
   for(const method of ['paired','atlas'])assert(!j.travel(5,point(far.cell),0,method).ok)
   assert.equal(j.state.zone,11)
 }else assert.equal(j.passage()?.to,5)

 // The same bypass can finish the Lower Keep, but its high mirror is still
 // optional. Check both the seal interaction and the guide on the landing.
 const crossDoor=(tile,dest)=>{
   assert(j.enter(point(tile),0).ok);const p=j.passage();assert.equal(p?.to,dest)
   assert(j.travel(dest,point(p.end),0,'paired').ok)
 }
 crossDoor(j.map.avenuePost.trigger,1)
 crossDoor(street.ports.find(p=>p.to===10).cell,10)
 const pad=cell(j.map,20,25),high=j.map.avenuePost.returnCell
 const mirror=['The Lower Keep seal is released. Return by the high mirror or the west stair.','主塔下层封印已解除；可经高处归镜或原路西阶返回。']
 const west=['The Lower Keep seal is released. Go back down the west stair and through the south door to the Avenue.','主塔下层封印已解除；沿原路下西阶，从南扉返回大道。']
 const hint=mode==='challenge'?west:mirror
 const loot=()=>JSON.stringify([j.state.souls,j.state.bossCopies])
 const before=loot()
 log.keepWindStep=7 // seven upstream footsteps; check-keep-ring walks them
 const checkHint=(expected,dest)=>{
   assert(j.enter(point(pad),0).ok)
   for(let n=0;n<2;n++)assert.deepEqual(j.interact().event,{en:expected[0],text:expected[1]})
   assert.deepEqual(j.windGuide,expected)
   assert(j.enter(point(high),0).ok);assert.deepEqual(j.windGuide,expected)
   assert.equal(j.passage()?.to,dest)
 }
 checkHint(hint,mode==='challenge'?undefined:1)
 crossDoor(j.map.avenuePost.trigger,1)
 const chapel=cell(street,43,1);assert(j.enter(point(chapel),0).ok)
 assert(!j.passage(),'one seal cannot open the chapel')
 log.clockNeedleSeal=true // solely the other tower's upstream receipt
 assert.equal(j.passage()?.to,2);assert.equal(loot(),before)
 assert(!j.state.bosses['0:26']&&!j.state.chapterOneCleared)
 if(mode==='challenge'){
   j.state.chapterOneCleared=true // alternate upstream outcome; the old mirror is now usable
   crossDoor(street.ports.find(p=>p.to===10).cell,10);checkHint(mirror,1)
 }
 j.suspend()
}
for(const mode of ['challenge','all-cards']){
 const comp=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,311,mode)
 comp.begin({newGame:true})
 if(mode==='challenge')comp.state.bosses['0:26']=true // only seed the prerequisite to reach this district
 enterCity(comp);streetCompass(comp);lowerTowerShortcuts(comp,mode)
}
