// The tide ward is one physical B1 threshold, not the ground-floor winch, the
// normal ascent, or the chest in front of it. Uses real input/collision and journeys.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {buildMap} from './dist/area.js'
import {cellarDirections} from './dist/cellar-floor.js'
import {wallDirections,wallGuide,depthLock} from './dist/outer-wall-plan.js'
import {loadTestRules} from './load-test-rules.mjs'
import {briefing} from './dist/first-battle.js'
import {altarPages,prayerPage} from './dist/altar-story.js'
const read=n=>fs.readFileSync(new URL('./dist/'+n,import.meta.url),'utf8')
const modes=['challenge','all-cards'],mode=process.argv[2]
if(!mode){
  for(const name of modes){
    const r=spawnSync(process.execPath,[process.argv[1],name],{stdio:'inherit'})
    if(r.status!==0)process.exit(r.status??1)
  }
  process.exit(0)
}
assert(modes.includes(mode))
loadTestRules(read)
const {G,createJourney,saveSlot,restoreCell}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),data=JSON.parse(read('area.json'))
const pos=t=>({x:t.x,y:t.h,z:t.z}),mem=new Map(),store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)}
const make=()=>createJourney(world,buildMap(data),store,782347,mode)
let j=make(),s=j.state,m=j.map,w=m.curtain,g=w.depthSeal
let p={...j.begin({newGame:true,teach:mode==='challenge'})},clock=0,steps=0,encounters=0
const at=(id,cell)=>cell?m.zones.get(id).cells.find(t=>t.cell===cell):m.zones.get(id).center||m.zones.get(id).cells[0]
const call=a=>{const r=j.dispatch(a);assert(r.ok,JSON.stringify(a)+': '+r.reason);return r}
function equip(){
  for(const slot of Object.keys(G.SLOT_NAMES)){
    const best=s.items.filter(i=>i.slot===slot&&!i.loan&&i.levelRequired<=s.lv&&(slot!=='weapon'||i.weaponType==='刀')).sort((a,b)=>G.gearScore(b)-G.gearScore(a))[0]
    if(best&&s.equipment[slot]!==best.uid)call({type:'equip',uid:best.uid})
  }
  const deck=[]
  for(const [key,n] of [['swallow',3],['leap',3],['thunder',3],['combo',3],['retreat',2],['isshin',1],['basic',20]]){
    const id='katana_'+key;deck.push(...Array(Math.min(n,s.souls.red[id]||0,20-deck.length)).fill(id))
  }
  if(deck.length===20&&deck.join()!==s.loadouts.katana.join())call({type:'weaponDeck',family:'katana',cards:deck})
}
function pray(){
  if(!j.prompt().includes('祈祷'))return
  assert(j.interact().rest)
  for(const slot of ['weapon','armor','offhand','head','boots','accessory']){
    const uid=s.equipment[slot];if(uid)while(j.dispatch({type:'upgrade',uid}).ok){}
  }
}
function fight(){
  if(!s.battle)return
  encounters++
  const name=s.battle.enemies.map(e=>e.monsterId).join('+'),phase=()=>s.openingLesson?.phase
  for(let t=0;s.battle&&t<100;t++){
    if(phase()==='briefing'){for(let i=1;i<=briefing.length;i++)j.lessonPage(i);continue}
    if(phase()==='assist'){
      j.introduceAssist()
      const n=s.openingLesson.step,a=j.assistBeat(n);assert(a);j.finishBeat(a.step);continue
    }
    call({type:'auto'})
  }
  if(phase()==='farewell')j.finishOpeningLesson()
  assert.equal(j.receipt?.outcome,'win',mode+' '+s.zone+':'+s.node+' '+name+' Lv'+s.lv+' '+s.atk+'/'+s.def)
  j.leave();j.enter(p,0);equip()
}
function step(t){
  const q=pos(t)
  for(let n=0;n<800;n++){
    let dx=q.x-p.x,dz=q.z-p.z,dist=Math.hypot(dx,dz);if(dist<.02)break
    const k=Math.min(1,.72/dist),old={...p}
    m.walk(p,k*dx,k*dz,.29,(x,z,from)=>j.guardBoundary(x,z,from))
    const entered=j.enter(p,0);assert.notEqual(entered?.ok,false,entered?.reason)
    const moved=Math.hypot(p.x-old.x,p.z-old.z);clock+=.44
    j.walkRisk(p,0,moved)
    if(!s.battle)j.fieldContact(p,0,clock)
    fight()
  }
  assert(Math.hypot(q.x-p.x,q.z-p.z,q.y-p.y)<.055,'blocked '+j.state.zone+':'+t.id+' from '+JSON.stringify(p)+' target '+JSON.stringify(q));steps++
}
function reach(target){
  const tree=m.survey?cellarDirections(target,false):wallDirections(m,target),here=()=>m.at(p.x,p.z,p.y)
  assert(tree.has(here()),'no route '+s.zone+':'+s.node+' → '+target.id)
  step(here())
  for(let n=0;here()!==target&&n<6000;n++){
    const t=here(),to=tree.get(t)?.to;assert(to)
    if(t.drop===to){assert(j.interact().drop===to);p=pos(to);j.enter(p,0);fight()}
    else step(to)
    if(s.safe&&s.hp<s.maxhp)pray()
  }
  assert.equal(here(),target)
}
function through(to){
  const port=j.passage();assert(port?.to===to,'closed portal '+s.zone+':'+s.node+' → '+to)
  const dest=j.area(to).ports.find(q=>q.to===s.zone&&q.room===port.dest&&q.dest===port.room)
  const q=pos(dest.cell);assert(j.travel(to,q,dest.yaw+Math.PI).ok);p=q;m=j.map;fight()
}
function operate(dev){reach(dev.trigger);assert(j.interact().ok&&dev.open,dev.name)}
function chest(id,cell){reach(at(id,cell));assert(j.interact().ok,'cache '+id);equip()}
const wing=[...m.zones.values()].filter(z=>z.barracksDepth),outside=g.trigger,inside=g.back,sole=m.arches.filter(e=>!!e.cell.zone.barracksDepth!==!!e.other.zone.barracksDepth)
assert.equal(wing.length,81);assert.deepEqual(sole,[g.edge]);assert.equal(outside.id,13);assert.equal(inside.id,663)
assert.equal(m.ports.filter(port=>port.cell.zone.barracksDepth).length,0)
assert(!wing.some(z=>z.cells.some(t=>t.mirror||t.rear||t.drop)))
assert(!g.open&&!s.regionMarks.key_wing)
const glyphDirection=wallGuide(w,outside.id,false,false,en=>en)
assert.match(glyphDirection,/tide seal/i)
// The walk renderer mounts the same cyan grille on this below-ground arch.
// Exercise its actual Three transform, not just the gate's logical open flag.
const T=await import('./dist/vendor/three.js'),{hardware}=await import('./dist/outer-wall.js')
const {solidKit}=await import('./dist/geometry.js'),{lighting}=await import('./dist/light.js')
const scene=new T.Scene(),surfaces=lighting(scene,{}).surfaces
const tick=hardware({scene,layout:m,kit:solidKit(JSON.parse(read('sculta.json'))),m:surfaces,
  cube:new T.BoxGeometry(),stage:{value:0},put(){}},g)
const grille=scene.getObjectByName('Outer Wall · 潮纹封印'),matrix=new T.Matrix4()
function grilleHeight(){tick(0,pos(outside));assert(grille.visible);grille.getMatrixAt(0,matrix);return matrix.elements[13]}
assert.equal(grille.material,surfaces.glow);assert(Math.abs(grilleHeight()-outside.h)<.001)
const early=()=>{
  const tree=wallDirections(m,inside);assert(!tree.has(outside));assert(wallDirections(m,outside).has(inside))
  for(const z of wing)assert.equal(j.depthReason(0,z.cells[0]),depthLock)
  assert.equal(j.travelReason(0,pos(inside)),depthLock);assert(!j.travel(0,pos(inside),0).ok)
  const old=[s.node,s.rng,s.visited['0:663']];assert(!j.enter(pos(inside),0).ok);assert.deepEqual([s.node,s.rng,s.visited['0:663']],old)
}
early();equip();j.enter(p,0);reach(at(1,1))
// Finish the actual altar teaching, including its walk back and prayer.
if(s.altarPromise){
  for(const page of altarPages){
    const {step:i}=page
    if(j.waitingPrayer){reach(m.zones.get(0).cells[0]);pray()}
    assert(j.altarPage(i,1),'altar page '+i);if(i===prayerPage)assert(j.waitingPrayer)
  }
}
chest(2,1);chest(2,2);chest(13,1);assert.equal(s.node,13)
assert(/潮纹/.test(j.prompt()));assert.equal(j.interact().event.text,depthLock)
for(const offset of [-1.55,0,1.55])for(const speed of [1.69,4.15,40]){
  const q=pos(outside);q.x+=offset
  for(let i=0;i<Math.ceil(12/speed*30);i++)m.walk(q,0,speed/30)
  assert.equal(m.at(q.x,q.z,q.y),outside)
}
const outward=pos(inside);m.walk(outward,outside.x-inside.x,outside.z-inside.z);assert.equal(m.at(outward.x,outward.z,outward.y),outside)
assert.equal(m.clear(g.edge.x,g.edge.z,.29,0,g.edge.h),false)
assert.equal(restoreCell(m,{x:g.edge.x,y:g.edge.h,z:g.edge.z+.10}),inside)
assert.equal(restoreCell(m,{x:g.edge.x,y:g.edge.h,z:g.edge.z-.10}),outside)
// Check real unrestricted ancient records and both sides of an old threshold pose;
// no new save key, migration reset, or permanent early permission.
const key=saveSlot(mode),live=mem.get(key),old=JSON.parse(live)
for(const t of [inside,outside]){
  const saved=structuredClone(old);saved.state.node=t.id;saved.state.visited['0:663']=true
  saved.place={x:g.edge.x,y:t.h,z:g.edge.z+(t===inside?.10:-.10),yaw:.72}
  mem.set(key,JSON.stringify(saved))
  const legacy=make(),restored=legacy.begin(),wall=legacy.map.curtain,gate=wall.depthSeal
  assert(legacy.saved&&!legacy.incompatible&&!gate.open);assert.deepEqual(restored,saved.place)
  const q={...restored};legacy.enter(q,0);legacy.map.walk(q,0,-2);legacy.enter(q,0)
  assert.equal(legacy.state.node,13);assert.equal(legacy.travelReason(0,pos(gate.back)),depthLock)
  legacy.map.walk(q,0,5);assert.equal(legacy.map.at(q.x,q.z,q.y).id,13)
  assert.equal(legacy.state.items.length,saved.state.items.length);legacy.suspend()
}
mem.set(key,live)
early();chest(12,1);reach(at(84));reach(at(18));pray()
assert(!g.open&&!w.winch.open&&!w.breach.open)
console.log(mode+': opening chest and stairs usable; 81 rooms, one sealed arch; old saves can leave.')
// The independent route to the real mark takes neither the sealed room nor an
// atlas jump. Use the normal winch, guard, Juzo, workshops, lord, city and sluices.
reach(w.breach.trigger);operate(w.winch);reach(w.outer.back)
assert(j.interact().talk==='gate'&&j.finishBarracks('gate'))
reach(w.breach.trigger);assert(j.interact().talk==='breach'&&j.finishBarracks('breach'))
operate(w.royal);operate(w.outer);operate(w.clock);operate(w.tree)
reach(at(33));pray();reach(at(43));assert(j.interact().ok);fight()
assert(s.bosses['0:43']&&!g.open);operate(w.gate);through(1)
reach(m.ports.find(q=>q.to===0&&q.dest===56).cell);through(0)
operate(w.postern);operate(w.sluice);through(9)
operate(m.vintage.pressure);operate(m.vintage.tide);through(5)
reach(m.zones.get(52).center)
assert.equal(j.current().type,'主Boss');assert(!s.regionMarks.key_wing&&!g.open)
assert(j.interact().ok);assert.equal(s.battle.roomBossId,'lord_5')
const lordHP=s.battle.enemies[0].maxhp;fight()
assert(s.bosses['5:52']&&s.regionMarks.key_wing&&g.open)
assert(Math.abs(grilleHeight()-(outside.h+5.8))<.001)
console.log(mode+': reached 5:52 on foot, defeated lord_5 at '+lordHP+' HP and received key_wing.')
assert(!wing.some(z=>s.visited['0:'+z.id]))
// Return via actual ports: the northern cellar disallows interdistrict map jumps.
reach(m.ports.find(q=>q.to===9).cell);through(9);reach(m.ports.find(q=>q.to===0).cell);through(0)
assert.equal(j.travelReason(0,pos(outside)),'');assert(j.travel(0,pos(outside),0).ok);p=pos(outside)
for(const t of [inside,outside,inside])reach(t)
assert(s.visited['0:663']&&j.prompt()!=='查看潮纹封印')
const c=make();assert(c.saved&&!c.incompatible&&c.map.curtain.depthSeal.open)
assert(c.state.bosses['5:52']&&c.state.regionMarks.key_wing);c.begin()
assert(!mem.has(saveSlot(mode==='challenge'?'all-cards':'challenge')))
// A subsequent cycle keeps the legitimately earned region mark even after its
// per-cycle boss receipts reset. A different campaign slot gains nothing.
const shrine=c.map.zones.get(0).cells[0];assert(c.travel(0,pos(shrine),0).ok);assert(c.interact().prayer)
assert(c.dispatch({type:'newCycle'}).ok);assert(!c.state.bosses['5:52']&&c.state.regionMarks.key_wing&&c.map.curtain.depthSeal.open)
console.log(mode+': '+steps+' route steps, '+encounters+' live wins, full-HP lord_5 ('+lordHP+'); mark, return and Continue OK.')
