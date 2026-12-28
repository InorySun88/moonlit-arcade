// 05-only: the route records footsteps in the actual Lower Keep, not atlas
// visits, boss receipts, the neighbouring altar, a cellar bolt or Area 02.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {readPainter} from './dist/district-painters.js'
import {keepColumns} from './dist/keep-shell.js'
import * as Three from './dist/vendor/three.js'
import {enterCity,point} from './test-city-entry.mjs'
import {atWindSeal,windMarks} from './dist/keep-plan.js'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney,saveSlot}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),entry=JSON.parse(read('area.json'))
const kit=solidKit(JSON.parse(read('sculta.json')))
await readPainter(10)
const modes=process.env.KEEP_RING_CHALLENGE_SAVE?['all-cards','challenge']:['all-cards']
// Verify reference, key, and layer order; a structurally plausible stale cache
// must not leak into masonry placement. All recovery cases use the old grouping.
function checkColumnFallbacks(){
  const a={i:-1,j:1},b={i:1,j:1},c={i:-1,j:1}
  const tiles=values=>new Map(values.map((t,i)=>[i,t])),cells=tiles([a,b,c]),k=255,l=257
  const good=new Map([[k,[a,c]],[l,[b]]]),grid={columns:good,first:k,span:3,count:3}
  assert.equal(keepColumns({tiles:cells,keepGrid:grid}),good)
  const cases=[
    [cells,undefined], [tiles([a,b]),grid], [tiles([b,a,c]),grid], [tiles([{...a},b,c]),grid],
    [cells,{...grid,columns:new Map([[k,[c,a]],[l,[b]]])}],
    [cells,{...grid,columns:new Map([[k,[a,c,c]],[l,[b]]])}],
    [cells,{...grid,columns:new Map([...good,[888,[]]])}],
    [cells,{...grid,columns:new Map([[l,[b]],[k,[a,c]]])}],
    [cells,{...grid,span:1}], [cells,{...grid,first:k+1}],
    [cells,{...grid,span:1e8}], [cells,{...grid,columns:new Map([[k,[a]],[l,[b]]])}]
  ]
  for(const [tiles,g] of cases){
    const actual=keepColumns({tiles,keepGrid:g}),expected=new Map()
    for(const t of tiles.values()){
      const n=t.j*256+t.i
      if(!expected.has(n))expected.set(n,[])
      expected.get(n).push(t)
    }
    assert.notEqual(actual,g?.columns)
    assert.deepEqual([...actual.keys()],[...expected.keys()])
    for(const [k,col] of expected){
      const got=actual.get(k);assert.equal(got.length,col.length)
      col.forEach((t,i)=>assert.equal(got[i],t))
    }
  }
}
checkColumnFallbacks()
function route(start,end,rooms){
  const q=[start],prev=new Map([[start,null]]),allowed=new Set(rooms)
  for(const t of q){
    if(t===end)break
    for(const {to,gate} of t.links){
      if(gate?.open===false||prev.has(to)||!allowed.has(to.id))continue
      prev.set(to,t);q.push(to)
    }
  }
  assert(prev.has(end),'no open route '+start.id+' to '+end.id)
  const reverse=[];for(let t=end;t;t=prev.get(t))reverse.push(t)
  return reverse.reverse()
}
function check(mode){
  const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
  const slot=saveSlot(mode)
  if(mode==='challenge')memory.set(slot,readFileSync(process.env.KEEP_RING_CHALLENGE_SAVE,'utf8'))
  const create=()=>createJourney(world,buildMap(entry),storage,16,mode)
  let j=create()
  if(mode==='challenge')assert(j.saved&&j.state.bosses['0:43']&&j.state.chapterOneCleared,'supply a real post-fox save')
  enterCity(j)
  // This independent regression exercises the PRE-FEATURE upper-lift route.
  // Its setup is a legacy-authorized tower fixture, not the new chapter-two
  // mainline. The new south-entry + dual-seal route is separately exercised.
  j.state.roomExploration.chapterTwoSealRoute.legacyTowerMask=1
  // Existing upper lift, operated at its top: no forced unlock of the front,
  // cellar, chapel or mirror. Getting into the tower isn't the new mechanic.
  const top=j.area(8).ports.find(p=>p.to===10),bottom=j.area(10).ports.find(p=>p.to===8)
  assert(j.travel(8,point(top.cell),0).ok)
  if(!j.passage())assert(j.interact().cut)
  assert.equal(j.passage()?.to,10);assert(j.travel(10,point(bottom.cell),0).ok)
  let map,here,position
  const key=t=>t.id+':'+t.cell,cell=(id,idx)=>map.zones.get(id).cells.find(t=>t.cell===idx)
  const current=()=>j.state.roomExploration
  const mark=()=>[current().keepWindStep??0,!!current().keepWindSeal]
  const protectedState=()=>[current().towerLifts,current().cellar,current().keep,current().chapel,current().avenueGates,current().outerWall,j.state.chapterOneCleared,JSON.stringify(j.state.regionMarks),JSON.stringify(j.state.bosses)]
  function mount(){
    map=j.map;const scene=new Three.Scene()
    assert(map.keepGrid?.columns&&keepColumns(map)===map.keepGrid.columns,'normal Keep mount must reuse navigation columns')
    map.baseBlocks??=map.blocks.length;map.blocks.length=map.baseBlocks
    buildCastle(scene,map,kit,lighting(scene,{}))
    // No made-up blocking wall or collision object has been introduced.
    assert(map.blocks.length>4000)
  }
  function locate(pos){
    position={x:pos.x,y:pos.y??pos.h,z:pos.z};here=map.at(position.x,position.z,position.y)
    assert(here)
  }
  function move(next){
    assert(here.links.some(l=>l.to===next&&l.gate?.open!==false),'missing edge '+key(here)+' '+key(next))
    const dx=next.x-position.x,dz=next.z-position.z,n=Math.ceil(Math.hypot(dx,dz)/.18)
    for(let i=0;i<n;i++)map.walk(position,dx/n,dz/n)
    assert(Math.hypot(position.x-next.x,position.z-next.z,position.y-next.h)<.07,'blocked physical edge '+key(here)+' '+key(next))
    const res=j.enter(position,0);assert.notEqual(res?.ok,false,res?.reason)
    assert(!j.state.battle&&!j.receipt,'route unexpectedly forced a fight at '+key(next));here=next
  }
  const walk=(end,rooms)=>{const p=route(here,end,rooms);p.slice(1).forEach(move);return p.length-1}
  function reload(){
    j.save(position,.5);assert(!j.error)
    const expected=key(here),before=mark(),gates=protectedState();j=create();assert(j.saved&&!j.error)
    const spawn=j.begin();mount();locate(spawn);assert.equal(key(here),expected)
    j.enter(position,.5);assert.deepEqual(mark(),before);assert.deepEqual(protectedState(),gates)
  }
  function verifyMirror(){
    assert.equal(key(here),'21:13');const p=j.passage()
    assert.equal(p.to,1);assert.equal(key(p.end),'336:1')
  }
  mount();locate(point(bottom.cell));const m=()=>map.avenuePost
  walk(m().trigger,[1,3,0]);assert.equal(key(here),'0:16')
  assert.equal(j.interact().cut,true);assert.equal(j.passage().to,1) // old bolt remains usable for retreat
  const gates=protectedState()
  const near=()=>cell(20,25),altar=()=>cell(20,39),butt=()=>cell(16,38),slope=()=>cell(19,44)
  assert(here.bolt&&near().links.some(l=>l.to===altar()));assert(altar()===map.zones.get(20).center)
  // Going straight up the old short way grants neither milestones nor seal;
  // sampling the old room centre and even Continue on the new pad don't count.
  walk(near(),[0,9,10,15,20]);assert.deepEqual(mark(),[0,false])
  assert.equal(j.prompt(),'调查听风楼铜纹');assert(j.interact().event.text.includes('碎甲扶壁'))
  reload();assert.deepEqual(mark(),[0,false])
  move(altar());const altarPrompt=j.prompt();assert(!altarPrompt.includes('铜纹'));assert(!atWindSeal(altar()))
  assert(!j.state.roomExploration.keepWindSeal)
  walk(cell(20,7),[20]);assert.equal(j.prompt(),'抽开'+here.rear.bolt+'门闩')
  assert.equal(here.rear.open,false)
  walk(m().returnCell,[20,21]);verifyMirror()
  walk(m().trigger,[21,20,15,10,9,0]);assert.equal(j.passage().to,1)
  // Recreate the ten-room accepted A route. The player can leave it, turn
  // around, revisit a mark and Continue; no step uses an injected reward.
  let length=walk(cell(15,35),[0,9,10,15])
  length+=walk(butt(),[15,16]);assert.deepEqual(mark(),[1,false]);assert(j.windGuide[1].includes('王旗'))
  reload()
  // The atlas may revisit a room, but a transfer can't supply a doorway:
  // go to the previous room and back on the map, then resume from the mark.
  const target=point(map.zones.get(15).center)
  assert(j.travel(10,target,0).ok);assert(j.travel(10,point(butt()),0).ok);locate(point(butt()))
  assert.deepEqual(mark(),[1,false])
  length+=walk(slope(),[16,17,18,19]);assert.deepEqual(mark(),[5,false]);assert(j.windGuide[1].includes('听风楼'))
  reload()
  length+=walk(near(),[19,20]);assert.deepEqual(mark(),[7,false]);assert.equal(length,111)
  if(process.env.KEEP_RING_PROOF){j.save(position,0);writeFileSync(process.env.KEEP_RING_PROOF+'/'+mode+'-at-seal.json',memory.get(slot))}
  const inventory=()=>JSON.stringify([j.state.gold,j.state.materials,j.state.relics,j.state.regionMarks,j.state.souls,j.state.bossCopies])
  const beforeReceipt=inventory();assert.equal(j.interact().ok,true);assert.deepEqual(mark(),[7,true]);assert.equal(inventory(),beforeReceipt)
  assert.equal(j.interact().ok,true);reload();assert.deepEqual(mark(),[7,true])
  assert.deepEqual(protectedState(),gates,'the keep receipt altered unrelated progression')
  assert.equal(cell(20,7).rear.open,false)
  move(altar());assert.equal(j.prompt(),altarPrompt)
  walk(m().returnCell,[20,21]);verifyMirror()
  walk(altar(),[21,20]);const retreat=walk(m().trigger,[20,15,10,9,0])
  assert.equal(retreat,44);let p=j.passage();assert.equal(p.to,1)
  const exit=p.end||j.area(p.to).ports.find(q=>q.to===10&&q.room===p.dest)?.cell;assert(exit)
  assert(j.travel(p.to,point(exit),p.yaw??0).ok);assert.equal(j.map,j.area(1))
  console.log(mode+': 111 linked steps to the new mark; altar, cellar bolt, high mirror, 44-step front exit, Continue, and repeat-safe receipt OK')
}
for(const m of modes)check(m)
assert(!atWindSeal({id:20,cell:39})&&!atWindSeal({id:20,cell:7}))
assert.equal(windMarks.length,3)
// Fresh campaign still cannot enter either tower through the optional fox bypass.
const early=createJourney(world,buildMap(entry),null,22,'challenge');early.begin()
for(const id of [10,11])assert(!early.travel(id,point(early.area(id).avenuePost.trigger),0).ok)
