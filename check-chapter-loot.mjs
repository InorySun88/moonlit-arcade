// Independent fixed-placement/ownership test. The full seeded physical campaign
// runs (including roaming encounters and Lord victory) are in check-chapter-run.mjs.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {passForge} from './test-royal-forge.mjs'
import {wallDirections} from './dist/outer-wall-plan.js'

const input=file=>fs.readFileSync('dist/'+file,'utf8')
loadTestRules(input)
const {createJourney,G,W,X,catalog}=await import('./dist/rpg.js')
const {active,boss,caches,starter,switchCard}=await import('./dist/chapter-one.js')
const {disciplines}=await import('./dist/rules/katana-schools.js')
const {practice}=await import('./dist/practice.js')
const world=JSON.parse(input('rules/world-map.json'))
const store=()=>({getItem(k){return this[k]},setItem(k,v){this[k]=v}})
const newRun=(seed,storage=store(),mode='challenge')=>createJourney(world,buildMap(JSON.parse(input('area.json'))),storage,seed,mode)
const gear=s=>s.items.find(i=>i.uid===s.equipment.weapon)
const tile=(run,id,cell)=>run.map.zones.get(id).cells.find(t=>t.cell===cell)
const where=run=>{
  const p=run.place
  return run.map.at(p.x,p.z,p.y)
}
const allowed=(state,id)=>G.canAcquireCardDrop(state,id)

const starting={katana_basic:14,katana_combo:3,katana_retreat:3}
const counts=[]
for(const seed of [14,221,4027]){
  const memory=store(),run=newRun(seed,memory),s=run.state
  assert(active(s))
  assert.equal(s.lv,1)
  assert(run.awakening&&!gear(s))
  run.begin()
  assert.equal(gear(s).templateId,'solo_katana_01')
  assert.equal(gear(s.checkpoint).templateId,'solo_katana_01')
  assert.deepEqual(s.souls.red,starting)
  assert.deepEqual(s.deck,starter)
  assert(s.deck.every(id=>catalog.cards[id].tier==='基础'&&catalog.cards[id].schoolId==='oboro'))
  assert.deepEqual(Object.keys(s.loadouts).filter(k=>s.loadouts[k].length),['katana'])
  assert(!G.arsenal.legal(s,s.deck,'katana'))
  assert(!G.arsenal.arm(s,'daggers').ok)
  assert(!run.dispatch({type:'unequip',slot:'weapon'}).ok)
  assert(!G.unlockWeapon(s,'双匕首').ok)
  assert.throws(()=>practice(s),/裂城兽/)
  assert(!run.dispatch({type:'buyWeapon',id:'weapon_daggers'}).ok)
  assert(!run.dispatch({type:'buy',what:'weapon'}).ok)
  assert(!run.dispatch({type:'forge',id:'weapon_daggers'}).ok)
  assert(!run.dispatch({type:'steal'}).ok)
  assert(!G.startBattle(s,{zone:1,node:1,type:'战斗',encounterIndex:0}).ok)
  assert(!run.dispatch({type:'weaponDeck',family:'daggers',cards:G.arsenal.presets.twilight}).ok)
  assert(!run.dispatch({type:'katanaPreset',family:'katana',key:'mixed'}).ok)
  assert(!run.dispatch({type:'katanaPreset',family:'katana',key:'lotus'}).ok)
  assert.match(run.travelReason(1,{x:0,y:0,z:0}),/裂城兽/)
  assert(run.travelReason(9,run.area(9).ports[0].cell),'不得跳过地下道')
  for(const p of run.map.ports){
    assert.match(W.rawTravelReason(s,'0:'+p.room,p.to+':'+p.dest),/裂城兽/)
    assert.match(W.travelReason(s,'0:'+p.room,p.to+':'+p.dest),/裂城兽/)
    assert(!X.travel(s,p.to,p.dest).ok)
  }

  for(const d of Object.values(catalog.cards).filter(switchCard)){
    assert(!allowed(s,d.id),d.id)
    assert(!G.grantCard(s,d.id).ok,d.id)
    assert(!G.addSoul(s,d.id).ok,d.id)
    if(!d.generatedOnly)assert.equal(W.grant(s,{kind:'card',id:d.id,amount:1}),false,d.id)
    assert(G.arsenal.legal(s,[...s.deck.slice(1),d.id],'katana'),d.id)
  }

  const start=where(run)
  assert(!wallDirections(run.map,start).has(run.map.curtain.breach.edge.other))
  const cart=run.map.curtain.ruins.forge
  assert(wallDirections(run.map,cart.watch,false).has(start))
  passForge(run,(t,p)=>run.enter(p||{x:t.x,y:t.h,z:t.z},0))
  const receipts=[]
  for(const [key,cache] of Object.entries(caches)){
    const [room,explicit]=key.split(':').map(Number)
    const cell=explicit||X.endCell(X.layout(run.room(room)))
    const at=tile(run,room,cell)
    // This reverse tree must end at the chest. A fallen ledge can make the trip one-way.
    assert(wallDirections(run.map,at,false).has(start),'unreachable without optional shortcuts: '+key)
    assert(!run.enter(at,0)?.items?.length,'entry gave chest loot: '+key)
    assert.equal(run.prompt(),'开启宝箱')
    const result=run.interact()
    assert(result.ok)
    assert.deepEqual(result.loot.cards.filter(r=>r.source?.type==='chapter_one_chest').map(r=>r.id),cache.cards)
    if(room===13){
      assert.equal(run.prompt(),'查看潮纹封印') // the only remaining interaction is a read-only clue
      const before=JSON.stringify([s.souls,s.items,s.gold]);assert(!run.interact().loot)
      assert.equal(JSON.stringify([s.souls,s.items,s.gold]),before)
    }else{
      assert.equal(run.prompt(),'')
      assert.equal(run.interact().ok,false)
    }
    receipts.push({room,cell,cards:cache.cards.map(id=>catalog.cards[id].name),gear:result.loot.items.map(g=>g.name)})
  }
  counts.push(Object.fromEntries(['oboro','lotus','mirror'].map(k=>[k,disciplines[k].cards.filter(id=>s.souls.red[id]).length])))
  assert.equal(s.items.find(g=>g.templateId==='corridor_stillwater_blade').stats.atk,9)
  assert.equal(s.items.find(g=>g.templateId==='corridor_mist_blade').stats.atk,12)
  assert.equal(s.items.find(g=>g.templateId==='solo_armor_01').stats.def,5)
  assert.deepEqual(new Set(s.items.map(g=>g.slot)),new Set(Object.keys(G.SLOT_NAMES)))
  assert(!Object.keys(s.souls.red).some(id=>switchCard(catalog.cards[id])))
  const nearGate=run.map.ports.find(p=>p.to===1&&p.room===56)
  const gate=run.map.curtain.gate
  run.enter(nearGate.cell,0)
  assert(!run.passage())
  assert.match(run.prompt(),/裂城兽/)
  assert(!run.interact().ok)
  assert(!gate.open)
  const wall=run.map.curtain
  assert(run.enter(wall.postern.trigger,0)?.ok)
  assert.match(run.prompt(),/拉开运酒暗门/)
  assert(run.interact().ok&&wall.postern.open&&run.passage()?.room===534)
  assert(!run.state.visited['1:68']&&!run.state.chapterOneCleared)
  assert(!run.travel(1,run.area(1).ports[0].cell,0).ok)
  assert(run.enter(wall.sluice.trigger,0)?.ok)
  assert.match(run.prompt(),/裂城兽/)
  assert(!run.interact().ok&&!wall.sluice.open&&!run.passage())
  assert(!run.travel(9,run.area(9).ports[0].cell,0).ok)
  assert(!run.travel(1,run.area(1).ports[0].cell,0).ok)
  for(const g of wall.seals){
    if(g.ruinBlocked){
      assert(g.edge.ruinBarrier&&!g.open)
    }else if(g===wall.royal){
      // passForge physically operated this same Rain Curb release; it is not a second loot event.
      assert(g.open);assert(run.enter(g.trigger,0)?.ok);assert.notEqual(run.prompt(),'扳动机关')
    }else if(g===wall.lensReturn){
      assert(run.enter(g.trigger,0)?.ok);assert(!run.prompt().includes(g.name)&&!g.open)
    }else if(g===wall.mailReturn){
      assert(run.enter(g.trigger,0)?.ok);assert.notEqual(run.prompt(),'抽开邮袋侧闸的内闩')
      assert(!g.open) // room-centre inspection is not an operation from the bolt
    }else if(g.trigger.id===604){
      assert.equal(g.back.id,600)
      assert(!run.enter(g.trigger,0).ok&&!g.open) // Name Register lies wholly behind the tide ward.
    }else{
      assert(run.enter(g.trigger,0)?.ok)
      const result=run.interact()
      if(g.ruinBlocked)assert(!result.ok&&!g.open,g.name)
      else assert(result.ok&&g.open,g.name)
    }
  }
  const red=JSON.parse(JSON.stringify(s.souls.red))
  const resumed=newRun(seed+1,memory)
  assert.deepEqual(JSON.parse(JSON.stringify(resumed.state.souls.red)),red)
  assert(active(resumed.state));assert(active(resumed.state.checkpoint))
  assert.equal(Object.keys(resumed.state.chapterOneCaches).length,7)
  assert(!G.loadCheckpoint(resumed.state).reason)
  assert.deepEqual({...resumed.state.souls.red},starting)
  if(seed===14)console.table(receipts.map(r=>({...r,cards:r.cards.join('、'),gear:r.gear.join('、')})))

  // Unit-only guard checks: level and arbitrary other boss flags do not lift the cap.
  // The full runs assert actual Chapter 1 completion through a real victory.
  const lockProbe=structuredClone(s)
  lockProbe.lv=8;lockProbe.bosses['0:83']=true
  G.arsenal.unlock(lockProbe)
  assert(active(lockProbe));assert(!lockProbe.souls.red.link_reset)
  lockProbe.bosses[boss]=true
  G.arsenal.chapter.win(lockProbe);G.arsenal.unlock(lockProbe)
  assert(!active(lockProbe));assert.equal(lockProbe.souls.red.link_reset,1)
  lockProbe.bosses={} // New Game+ shouldn't re-lock a completed save.
  assert(!active(lockProbe))
  assert(!G.arsenal.arm(lockProbe,'daggers').ok)
  const equip=G.gearTemplate(1,'weapon','双匕首')
  lockProbe.zone=1
  const dropped=G.makeGear(lockProbe,1,'weapon','common','双匕首',equip.id)
  G.giveGear(lockProbe,dropped)
  assert(lockProbe.items.some(g=>g.uid===dropped.uid))
  assert(G.dispatch(lockProbe,{type:'equip',uid:dropped.uid}).ok)
  const family=G.arsenal.equipped(lockProbe)
  assert.notEqual(family,'katana')
  assert.equal(G.arsenal.legal(lockProbe,lockProbe.loadouts[family],family),'')
  assert.equal(lockProbe.souls.red.link_weapon_daggers,1)
  assert.equal(lockProbe.souls.red.link_weapon_katana,1)
  assert.equal(Object.entries(lockProbe.loadouts).filter(([,cards])=>cards.length).length,2)
}
assert.deepEqual(counts,Array(3).fill({oboro:9,lotus:5,mirror:5}))

const all=newRun(221,store(),'all-cards')
const baseline=all.state.souls.red
assert(!active(all.state))
assert(Object.keys(baseline).length>100)
assert(G.arsenal.arm(all.state,'daggers').ok)
all.begin()
all.enter(tile(all,2,1),0)
const original=all.interact()
assert.deepEqual({...original.loot.items[0].stats},{def:3,maxhp:20})
assert.equal(original.loot.cards.filter(c=>c.source?.type==='chapter_one_chest').length,0)

// The cache beyond the forge guard contains Split. Its image lasts one turn.
for(const mode of ['challenge','all-cards']){
  const run=newRun(19,store(),mode),s=run.state,mirror='katana_mirror_split',water='link_mirror_water'
  run.begin()
  run.enter(tile(run,22,X.endCell(X.layout(run.room(22)))),0)
  assert(run.interact().ok)
  assert(s.souls.red[mirror]>0)
  assert(run.dispatch({type:'weaponDeck',family:'katana',cards:[mirror,...starter.slice(1)]}).ok)
  assert(G.startBattle(s,{zone:0,node:43,type:'主Boss'}).ok)
  const b=s.battle,uid=origin=>b.hand.find(id=>G.katana.origin(s,id)===origin)||G.arsenal.seek(s,d=>d.origin===origin)
  b.heat=25
  assert(G.playCard(s,b.hand.indexOf(uid(mirror))).ok)
  assert.equal(b.clones.length,1)
  assert(G.playCard(s,b.hand.indexOf(uid('katana_basic'))).ok)
  assert.equal(b.clones.length,1)
  assert(G.dispatch(s,{type:'endTurn'}).ok)
  assert(b.events.some(e=>e.type==='mirror-lost'&&e.reason==='turn-end'))
  assert.equal(b.clones.length,0)
  G.effect(s,{op:'generate',id:water,mirrorReward:true})
  assert.equal(b.hand.some(id=>G.katana.origin(s,id)===water),mode==='all-cards')
}
console.log('Fixed Chapter 1 coverage independent of seeds: Oboro 9/9, Crimson Lotus 5/8, Mirror 5/8; all slots; save recovery; no pre-clear swaps.')
