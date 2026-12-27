// Regression through the actual field entry, passages, interaction and Continue.
// CLOCK_RING_CHALLENGE_SAVE optionally exercises an earned, post-Scarlet-Moon challenge save.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from '../../dist/vendor/three.js'
import {loadTestRules} from '../../load-test-rules.mjs'
import {buildMap} from '../../dist/area.js'
import {buildCastle} from '../../dist/castle.js'
import {solidKit} from '../../dist/geometry.js'
import {lighting} from '../../dist/light.js'
import {readPainter} from '../../dist/district-painters.js'
import {enterCity,point} from '../../test-city-entry.mjs'
import {atNeedleSeal} from '../../dist/foundry-plan.js'
const read=f=>fs.readFileSync(new URL('../../dist/'+f,import.meta.url),'utf8')
if(!globalThis.SoulGame)loadTestRules(read)
const {createJourney,saveSlot}=await import('../../dist/rpg.js')
const data=f=>JSON.parse(read(f)),world=data('rules/world-map.json'),entry=data('area.json'),kit=solidKit(data('sculta.json'))
await readPainter(10)
await readPainter(11)
const modes=process.env.CLOCK_RING_CHALLENGE_SAVE?['all-cards','challenge']:['all-cards']
const key=t=>t.id+':'+t.cell
function way(start,goal,seq,external){
  assert.equal(start.id,seq[0]);assert.equal(goal.id,seq.at(-1))
  const root={tile:start,phase:0},q=[root],prev=new Map([[root,null]]),seen=new Set([key(start)+':0'])
  for(const cur of q){
    const {tile,phase}=cur
    if(tile===goal&&phase===seq.length-1){
      const out=[];for(let n=cur;prev.get(n);n=prev.get(n))out.push(n.tile)
      return out.reverse()
    }
    for(const {to,gate} of tile.links){
      const h=to.id===tile.id?phase:to.id===seq[phase+1]?phase+1:-1,k=key(to)+':'+h
      if(h<0||gate?.open===false||seen.has(k)||external.has(to)&&to!==goal&&to!==start)continue
      const n={tile:to,phase:h};q.push(n);prev.set(n,cur);seen.add(k)
    }
  }
  throw Error('No open route from '+key(start)+' to '+key(goal)+' via '+seq)
}
function check(mode){
  const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},slot=saveSlot(mode)
  if(mode==='challenge')store.set(slot,fs.readFileSync(process.env.CLOCK_RING_CHALLENGE_SAVE,'utf8'))
  const create=()=>createJourney(world,buildMap(entry),storage,16,mode)
  let j=create(),m,at,pos,external,total=0
  if(mode==='challenge')assert(j.saved&&j.state.chapterOneCleared&&j.state.bosses['0:43'])
  const log=()=>j.state.roomExploration,mark=()=>[log().clockNeedleStep??0,log().clockNeedleSeal===true]
  const protectedState=()=>JSON.stringify([log().towerLifts,log().avenueGates,log().cellar,log().chapel,log().outerWall,log().keepWindStep,log().keepWindSeal,j.state.bosses,j.state.regionMarks,j.state.chapterOneCleared])
  const inventory=()=>JSON.stringify([j.state.items,j.state.gold,j.state.souls,j.state.bossCopies,j.state.relics])
  const cell=(id,c)=>m.zones.get(id).cells.find(t=>t.cell===c)
  function locate(p){pos={x:p.x,y:p.y??p.h,z:p.z};at=m.at(pos.x,pos.z,pos.y);assert(at)}
  function mount(p){
    m=j.map;assert((m.foundry&&m.area.id===11)||(m.keep&&m.area.id===10))
    const scene=new T.Scene;m.baseBlocks??=m.blocks.length;m.blocks.length=m.baseBlocks
    buildCastle(scene,m,kit,lighting(scene,{}));assert(m.blocks.length>2000)
    external=new Set([...m.ports.map(p=>p.cell),...[...m.tiles.values()].filter(t=>t.mirror||t.bolt||t.rear)])
    locate(p)
  }
  function move(next){
    assert(at.links.some(l=>l.to===next&&l.gate?.open!==false),'not an open link')
    const dx=next.x-pos.x,dz=next.z-pos.z,n=Math.ceil(Math.hypot(dx,dz)/.23)
    for(let k=0;k<n;k++)m.walk(pos,dx/n,dz/n)
    assert(Math.hypot(pos.x-next.x,pos.y-next.h,pos.z-next.z)<.06,'blocked '+key(at)+'→'+key(next))
    assert(m.at(pos.x,pos.z,pos.y)===next)
    const result=j.enter(pos,.2);assert.notEqual(result?.ok,false,result?.reason)
    assert(!j.state.battle&&!j.receipt,'unexpected fixed fight at '+key(next))
    at=next;total++
  }
  const go=(r,c,seq)=>{const path=way(at,cell(r,c),seq,external);path.forEach(move);return path.length}
  function reload(old=false){
    j.save(pos,.2);assert(!j.error)
    const prev=mark(),expected=key(at),gates=protectedState()
    if(old){const v=JSON.parse(store.get(slot));for(const s of [v.state,v.state.checkpoint]){
      delete s.roomExploration.clockNeedleStep;delete s.roomExploration.clockNeedleSeal
    }store.set(slot,JSON.stringify(v))}
    j=create();assert(j.saved&&!j.error);mount(j.begin());assert.equal(key(at),expected)
    j.enter(pos,.2);assert.deepEqual(mark(),old?[0,false]:prev);assert.equal(protectedState(),gates)
  }
  function saveProof(name){
    if(process.env.CLOCK_RING_PROOF){j.save(pos,.2);fs.writeFileSync(process.env.CLOCK_RING_PROOF+'/'+mode+'-'+name+'.json',store.get(slot))}
  }
  enterCity(j)
  // Complete 05 on this same genuine save before 06, with a failed atlas
  // attempt at a neighboring first mark. A real landing then persists it.
  const keepTop=j.area(8).ports.find(p=>p.to===10),keepBottom=j.area(10).ports.find(p=>p.to===8)
  assert(j.travel(8,point(keepTop.cell),0).ok)
  if(!j.passage())assert(j.interact().cut)
  // A newly lowered old lift is not discovery of the new lower-tower route.
  assert(!j.passage()&&!j.travel(10,point(keepBottom.cell),0,'paired').ok)
  // These two ring-producer regressions exercise the formerly lawful upper
  // lift access and independent old latches. Retain that legacy fixture,
  // without any fabricated seals, and earn both marks with the real walks below.
  j.state.roomExploration.chapterTwoSealRoute.legacyTowerMask=3
  assert(j.passage()?.to===10)
  assert(j.travel(10,point(keepBottom.cell),0).ok);mount(point(keepBottom.cell))
  go(0,16,[1,3,0]);assert(j.interact().cut)
  go(15,35,[0,9,10,15])
  const butt=cell(16,38),beforeButt=butt.links.find(l=>l.to.id===16&&l.gate?.open!==false).to
  go(beforeButt.id,beforeButt.cell,[15,16])
  assert.equal(log().keepWindStep??0,0)
  assert(j.travel(10,point(butt),0).ok);locate(point(butt));assert.equal(log().keepWindStep??0,0)
  move(beforeButt);move(butt)
  const persisted=()=>JSON.parse(store.get(slot)).state.roomExploration
  assert.equal(persisted().keepWindStep,1);assert.deepEqual(mark(),[0,false])
  go(19,44,[16,17,18,19]);assert.equal(persisted().keepWindStep,5)
  go(20,25,[19,20]);assert.equal(persisted().keepWindStep,7)
  assert(j.interact().ok&&persisted().keepWindSeal);assert.deepEqual(mark(),[0,false])
  reload();assert.equal(log().keepWindSeal,true)
  go(0,16,[20,15,10,9,0]);assert.equal(j.passage().to,1)
  // The south postern leads to the separate Sword Tower outpost. Return via
  // the actual original lift to avoid an illegal cross-outpost atlas jump.
  go(keepBottom.cell.id,keepBottom.cell.cell,[0,3,1])
  assert.equal(j.passage().to,8);assert(j.travel(8,point(keepTop.cell),0).ok)
  total=0
  // Use the existing upper lift with the original access and lower it from above.
  const top=j.area(7).ports.find(p=>p.to===11),bot=j.area(11).ports.find(p=>p.to===7)
  assert(j.travel(7,point(top.cell),0).ok)
  if(!j.passage())assert(j.interact().cut)
  assert.equal(j.passage().to,11);assert(j.travel(11,point(bot.cell),0).ok);mount(point(bot.cell))
  go(0,18,[1,0]);assert.equal(at,m.avenuePost.trigger);assert(j.interact().cut);assert.equal(j.passage().to,1)
  const gates=protectedState()
  // Early east ascent and reversed west loop still permit a retreat. No seal
  // for inspecting the pad, walking on the old altar or reaching the high mirror.
  go(38,45,[0,16,37,38]);assert.deepEqual(mark(),[0,false])
  assert.equal(j.prompt(),'调查金针封纹');assert(j.interact().event.text.includes('砝码库'));reload()
  assert(cell(38,50)===m.zones.get(38).center&&!atNeedleSeal(cell(38,50)));move(cell(38,50))
  const legacyAltar=j.prompt();assert(!legacyAltar.includes('封纹'));assert(!mark()[1])
  go(26,70,[38,39,26]);assert.equal(j.passage().to,1);assert.equal(j.passage().end.id,337)
  go(0,18,[26,10,7,0]);assert.equal(j.passage().to,1);assert.deepEqual(mark(),[0,false])
  // Even an adjacent atlas jump from the marked door does not count as a physical crossing.
  go(0,30,[0]);assert(j.travel(11,point(cell(7,16)),0).ok);locate(point(cell(7,16)))
  assert.deepEqual(mark(),[0,false]);go(0,18,[7,0])
  // Build an authentic open-winch old save for this migration test: operate
  // the actual mechanism. Removing only newly introduced optional fields
  // recreates a pre-feature log without fabricating gate bits, loot or unlocks.
  let len=go(9,39,[0,7,8,9]);assert.equal(len,36);assert.deepEqual(mark(),[4,false])
  saveProof('winch')
  assert.equal(j.prompt(),'绞起西侧配重')
  const opening=j.interact();assert(opening.cut)
  assert.deepEqual(opening.event,{text:'绞起西侧配重，近路已通。',en:'The western counterweight is raised. The shortcut is open.'})
  assert.deepEqual(mark(),[5,false])
  const oldBit=log()[m.survey.key];assert(m.survey.devices.find(g=>g.trigger===at).open)
  if(mode==='all-cards'){
    reload(true);assert.deepEqual(mark(),[0,false]);assert.equal(log()[m.survey.key],oldBit)
    go(0,18,[9,8,7,0]);assert.equal(j.passage().to,1)
    len=go(9,39,[0,7,8,9]);assert.deepEqual(mark(),[4,false]);assert.equal(j.prompt(),'查看西侧配重')
    saveProof('old-winch')
    const items=inventory(),again=j.interact();assert(again.ok&&!again.cut);assert(again.event.en.includes('winch side gate'));assert.equal(inventory(),items)
    assert.deepEqual(mark(),[5,false]);assert.equal(log()[m.survey.key],oldBit)
  }
  reload();len+=go(5,31,[9,5]);assert.deepEqual(mark(),[7,false]);assert.equal(persisted().clockNeedleStep,7);assert(j.needleGuide[1].includes('引火前庭'))
  len+=go(37,26,[5,4,16,37]);assert.deepEqual(mark(),[11,false]);reload()
  len+=go(38,45,[37,38]);assert.deepEqual(mark(),[13,false]);assert.equal(len,95)
  saveProof('before');assert(j.needleGuide[1].includes('调查'))
  const loot=inventory();assert.equal(j.prompt(),'调查金针封纹');assert(j.interact().event.text.includes('已解除'))
  assert.deepEqual(mark(),[13,true]);assert(j.interact().event.text.includes('已解除'));assert.equal(inventory(),loot)
  reload();assert.deepEqual(mark(),[13,true]);saveProof('after')
  move(cell(38,50));assert.equal(j.prompt(),legacyAltar)
  const back=go(0,18,[38,39,26,10,7,0]);assert.equal(back,52)
  assert.equal(len+1+back,148);assert.equal(protectedState(),gates);assert.equal(log()[m.survey.key],oldBit)
  const door=j.passage();assert.equal(door.to,1);const dest=door.end||j.area(1).ports.find(p=>p.to===11&&p.room===door.dest).cell
  assert(j.travel(1,point(dest),door.yaw??0).ok);assert(!j.needleGuide)
  assert.equal(persisted().keepWindSeal,true);assert.equal(persisted().clockNeedleSeal,true)
  console.log(mode+': 148 linked steps via the real winch and east/west stairs. Old altar, high return mirror, door, Continue and repeat-safe separate seal passed; '+total+' physical links tested.')
}
for(const mode of modes)check(mode)
