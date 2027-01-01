// One B1 threshold and three entrances to a separate 1F reserve. The regular
// winch, supplies and story spine remain walkable. Uses actual game journeys.
import assert from 'node:assert/strict'
import {clearChartCart} from './check-wall.mjs'
import {passForge} from './test-royal-forge.mjs'
import {fallPose,flightGuide} from './dist/workshop-ruins-paths.js'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {buildMap} from './dist/area.js'
import {cellarDirections} from './dist/cellar-floor.js'
import {wallDirections,wallGuide,sectionOf,depthLock} from './dist/outer-wall-plan.js'
import {loadTestRules} from './load-test-rules.mjs'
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
// Keep the original unphased seal/legacy-save journey. The phased new-game
// reunion, guard and boss lock are covered by check-workshop-story.mjs.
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
    if(phase()==='guide'){assert(j.lessonAdvance(s.openingLesson.step,true));continue}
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
// A tile's layer height still selects the intended floor. The blasted plaza
// surface varies within that layer; do not compare its feet to the nominal 0m.
function reached(t,q,foot){
  const centre=q.x===t.x&&q.z===t.z&&q.y===t.h
  const y=centre&&m.curtain&&t.id===85?m.floor(q.x,q.z,false,t.h):q.y
  return Math.hypot(q.x-foot.x,q.z-foot.z,y-foot.y)<.055&&
    (!centre||m.at(foot.x,foot.z,foot.y)===t)&&m.clear(foot.x,foot.z,.29,0,foot.y)
}
function step(t,q=pos(t)){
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
  assert(reached(t,q,p),'blocked '+j.state.zone+':'+t.id+' from '+JSON.stringify(p)+' target '+JSON.stringify(q));steps++
}
function reach(target,foot){
  const tree=m.survey?cellarDirections(target,false):wallDirections(m,target),here=()=>m.at(p.x,p.z,p.y)
  assert(tree.has(here()),'no route '+s.zone+':'+s.node+' → '+target.id)
  step(here())
  for(let n=0;here()!==target&&n<6000;n++){
    const t=here(),to=tree.get(t)?.to;assert(to)
    const guide=flightGuide(t,to,p)
    if(guide)step(t,guide.point)
    else if(t.drop!==to&&t.h!==to.h&&t.x===to.x&&t.z===to.z){
      assert(j.interact().ladder===to)
      p=pos(to);j.enter(p,0);fight()
    }else if(t.drop===to){
      const d=t.ruinDrop
      if(d)step(t,fallPose(d,0))
      assert(j.interact().drop===to);p=d?fallPose(d,1):pos(to);j.enter(p,0);fight()
      step(to)
    }
    else step(to)
    if(s.safe&&s.hp<s.maxhp)pray()
  }
  assert.equal(here(),target)
  if(foot)step(target,foot)
}
function through(to){
  const port=j.passage();assert(port?.to===to,'closed portal '+s.zone+':'+s.node+' → '+to)
  const dest=j.area(to).ports.find(q=>q.to===s.zone&&q.room===port.dest&&q.dest===port.room)
  const q=pos(dest.cell);assert(j.travel(to,q,dest.yaw+Math.PI).ok);p=q;m=j.map;fight()
}
function operate(dev){reach(dev.trigger);assert(j.interact().ok&&dev.open,dev.name)}
function chest(id,cell){reach(at(id,cell));assert(j.interact().ok,'cache '+id);equip()}
const all=[...m.zones.values()],depth=all.filter(z=>z.tideWing==='depth'),reserve=all.filter(z=>z.tideWing==='reserve')
const camp=all.filter(z=>sectionOf(z)===1),outside=g.trigger,inside=g.back
const gates=w.tideSeals,upper=gates.slice(1)
assert.equal(depth.length,81);assert.equal(camp.length,66);assert.equal(reserve.length,46)
assert.deepEqual(gates.map(q=>[q.trigger.id,q.back.id]),[[13,663],[643,647],[648,649],[653,657]])
assert.deepEqual(camp.filter(z=>!z.tideWing).map(z=>z.id).sort((a,b)=>a-b),
  [5,18,38,631,632,633,634,635,636,637,638,639,641,642,643,648,652,653,656,661])
// Include latched shortcuts as well as all ordinary arches. No existing latch,
// mirror, cross-area port, drop, ladder or grate crosses either sealed boundary.
for(const [name,expected] of [['depth',[g]],['reserve',upper]]){
  const part=z=>z?.tideWing===name
  const crossing=[...m.arches,...w.seals.map(l=>l.edge)].filter(e=>part(e.cell.zone)!==part(e.other.zone))
  assert.equal(crossing.length,expected.length);assert(expected.every(l=>crossing.includes(l.edge)&&l.edge.gate===l))
  assert(!m.ports.some(q=>part(q.cell.zone))&&!w.ladders.some(q=>part(q.foot.zone)||part(q.trigger.zone)))
  assert(!all.filter(part).some(z=>z.cells.some(t=>t.mirror||t.rear||t.drop)))
}
assert(!s.regionMarks.key_wing&&gates.every(q=>!q.open))
// This real B1 arch lies exactly below the Dispatch Bridge's 1F ward. No wall
// or direction hint from the upper arch may leak down into an old deep-wing save.
const stacked=m.arches.find(e=>[670,671].includes(e.cell.id)&&[670,671].includes(e.other.id))
assert.equal(stacked.x,upper[0].edge.x);assert.equal(stacked.z,upper[0].edge.z)
assert.equal(stacked.h+8.96,upper[0].edge.h)
for(const [a,b] of [[stacked.cell,stacked.other],[stacked.other,stacked.cell]]){
  const q=pos(a);assert(m.clear(stacked.x,stacked.z,.29,0,q.y))
  m.walk(q,b.x-a.x,b.z-a.z);assert.equal(m.at(q.x,q.z,q.y),b)
  assert(!a.tideSeal)
}
// Use the walk renderer's actual material, transform and registered tick per arch.
const T=await import('./dist/vendor/three.js'),{hardware}=await import('./dist/outer-wall.js')
const {solidKit}=await import('./dist/geometry.js'),{lighting}=await import('./dist/light.js')
const kit=solidKit(JSON.parse(read('sculta.json'))),matrix=new T.Matrix4(),cube=new T.BoxGeometry()
const models=gates.map(q=>{
  const scene=new T.Scene(),surfaces=lighting(scene,{}).surfaces
  const tick=hardware({scene,layout:m,kit,m:surfaces,cube,stage:{value:0},put(){}},q)
  const grille=scene.getObjectByName('Outer Wall · 潮纹封印');assert.equal(grille.material,surfaces.glow)
  return ()=>{tick(0,pos(q.trigger));assert(grille.visible);grille.getMatrixAt(0,matrix)
    assert(Math.hypot(matrix.elements[12]-q.edge.x,matrix.elements[14]-q.edge.z)<.001)
    assert(Math.abs(matrix.elements[13]-q.trigger.h-(q.open?5.8:0))<.001)}
})
function campCount(){
  const foyer=at(18)
  return camp.filter(z=>wallDirections(m,z.cells[0]).has(foyer)).length
}
const early=()=>{
  for(const q of gates){
    assert(!q.open)
    assert(!wallDirections(m,q.back).has(q.trigger)&&wallDirections(m,q.trigger).has(q.back))
    assert.equal(j.travelReason(0,pos(q.back)),depthLock);assert(!j.travel(0,pos(q.back),0).ok)
    const key='0:'+q.back.id,old=[s.node,s.rng,s.visited[key]]
    assert(!j.enter(pos(q.back),0).ok);assert.deepEqual([s.node,s.rng,s.visited[key]],old)
  }
  for(const z of [...depth,...reserve])assert.equal(j.depthReason(0,z.cells[0]),depthLock)
  for(const check of models)check()
}
// The target is a real walkable plaza cell; a floating actor must still fail.
const plaza=at(85,16),centre=pos(plaza),ground=m.floor(centre.x,centre.z,false,plaza.h)
assert(reached(plaza,centre,{...centre,y:ground}))
assert(!reached(plaza,centre,{...centre,y:ground+.056}),'a 5.6cm height error exceeds the original 5.5cm limit')
assert.equal(campCount(),16)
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
for(const gate of gates){
  const {trigger:a,back:b,edge:e,outward:n}=gate
  assert.match(wallGuide(w,a.id,false,false,en=>en),/tide seal/i)
  for(const offset of [-1.55,0,1.55])for(const speed of [1.69,4.15,40]){
    const q=pos(a);q.x+=offset*n.z;q.z+=offset*n.x
    for(let i=0;i<Math.ceil(12/speed*30);i++)m.walk(q,-n.x*speed/30,-n.z*speed/30)
    assert.equal(m.at(q.x,q.z,q.y),a)
    assert(!reached(b,pos(b),q),'walking into a sealed arch must not count as reaching the far tile')
  }
  const out=pos(b);m.walk(out,a.x-b.x,a.z-b.z);assert.equal(m.at(out.x,out.z,out.y),a)
  assert.equal(m.clear(e.x,e.z,.29,0,e.h),false)
  const face={x:e.x,y:e.h,z:e.z}
  assert(!reached(a,face,face),'even exact coordinates inside the closed grate are not a valid arrival')
  for(const [t,sign] of [[a,1],[b,-1]]){
    const place={x:e.x+sign*.10*n.x,y:t.h,z:e.z+sign*.10*n.z,yaw:.72}
    assert.equal(restoreCell(m,place),t)
  }
}
early();chest(12,1);reach(at(84));reach(at(18));pray()
assert(!g.open&&!w.winch.open&&!w.breach.open)
console.log(mode+': B1 81 rooms / 1 arch; 1F 46 rooms / 3 arches. No early route or atlas jump; only the actual Wing opens them.')
// The independent route to the real mark takes neither the sealed room nor an
// atlas jump. Use the normal winch, guard, Juzo, workshops, lord, city and sluices.
reach(w.breach.trigger);operate(w.winch);assert.equal(campCount(),19);early()
for(const q of upper){
  reach(q.trigger);assert.equal(j.prompt(),'查看潮纹封印')
  const old=[s.rng,s.gold,s.items.length]
  assert.equal(j.interact().event.text,depthLock);assert.deepEqual([s.rng,s.gold,s.items.length],old)
  assert(gates.every(ward=>!ward.open))
}
reach(w.outer.back)
assert(j.interact().talk==='gate'&&j.finishBarracks('gate'))
reach(w.breach.trigger);assert(j.interact().talk==='breach'&&j.finishBarracks('breach'))
assert.equal(campCount(),20)
operate(w.royal);operate(w.outer);passForge(j,reach);chest(22,3)
clearChartCart(j,reach);operate(w.clock);operate(w.tree)
reach(at(33));pray();reach(j.map.zones.get(26).bossTile);assert(j.interact().ok);fight()
assert(s.bosses['0:26']&&!g.open);operate(w.gate);through(1)
// Once the inner gate is open even All Cards' broad atlas return must not admit the reserve.
for(const {back} of gates)assert.equal(j.travelReason(0,pos(back)),depthLock)
reach(m.ports.find(q=>q.to===0&&q.dest===56).cell);through(0)
operate(w.postern);operate(w.sluice);through(9)
operate(m.vintage.pressure);operate(m.vintage.tide);through(5)
reach(m.zones.get(52).center)
assert.equal(j.current().type,'主Boss');assert(!s.regionMarks.key_wing&&!g.open)
assert(j.interact().ok);assert.equal(s.battle.roomBossId,'lord_5')
const lordHP=s.battle.enemies[0].maxhp;fight()
assert(s.bosses['5:52']&&s.regionMarks.key_wing&&g.open)
assert(gates.every(q=>q.open));for(const check of models)check()
console.log(mode+': reached 5:52 on foot, defeated lord_5 at '+lordHP+' HP and received key_wing.')
assert(![...depth,...reserve].some(z=>s.visited['0:'+z.id]))
// Return via actual ports: the northern cellar disallows interdistrict map jumps.
reach(m.ports.find(q=>q.to===9).cell);through(9);reach(m.ports.find(q=>q.to===0).cell);through(0)
assert.equal(j.travelReason(0,pos(outside)),'');assert(j.travel(0,pos(outside),0).ok);p=pos(outside)
for(const t of [inside,outside,inside])reach(t)
assert(s.visited['0:663']&&j.prompt()!=='查看潮纹封印')
reach(outside)
for(const q of upper){reach(q.trigger);step(q.back);step(q.trigger);step(q.back)}
assert.equal(campCount(),66)
const latch=w.seals.find(q=>q.trigger.id===604&&q.back.id===600);assert(!latch.open);operate(latch)
for(const id of [620,624,629,630]){
  const z=m.zones.get(id);reach(z.caches[0]);assert.equal(j.prompt(),'开启宝箱')
  assert(j.interact().loot.items.length&&j.record().rewardClaimed);assert(!j.interact().loot?.items?.length)
  equip()
}
const c=make();assert(c.saved&&!c.incompatible&&c.map.curtain.tideSeals.every(q=>q.open))
assert(c.map.curtain.seals.find(q=>q.trigger.id===604).open)
assert(c.state.bosses['5:52']&&c.state.regionMarks.key_wing);c.begin()
assert(!mem.has(saveSlot(mode==='challenge'?'all-cards':'challenge')))
// A subsequent cycle keeps the legitimately earned region mark even after its
// per-cycle boss receipts reset. A different campaign slot gains nothing.
const shrine=c.map.zones.get(0).cells[0];assert(c.travel(0,pos(shrine),0).ok);assert(c.interact().prayer)
assert(c.dispatch({type:'newCycle'}).ok);assert(!c.state.bosses['5:52']&&c.state.regionMarks.key_wing&&c.map.curtain.tideSeals.every(q=>q.open))
console.log(mode+': '+steps+' route steps, '+encounters+' live wins, full-HP lord_5 ('+lordHP+'); mark, return and Continue OK.')
