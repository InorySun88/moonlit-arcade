// All Cards parity fingerprint. Override root with an extracted original tree
// to reproduce the checked-in expectations without importing both rule graphs.
// --print keeps the diagnostic fingerprints with the on-disk altar fields included.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const print=process.argv.includes('--print'),root=process.argv.slice(2).find(v=>v!=='--print')
const dir=resolve(root||'.','dist'),read=n=>fs.readFileSync(resolve(dir,n),'utf8')
// Compare the original catalogue even when the complete monster dictionary
// is embedded in a fight. The only other change to 01 saves is the 03 revision.
const original=(key,v)=>key==='secret_9_0'||key==='secret_8_3'?undefined:key==='cellarRevision'&&v===4?3:v
const hash=o=>createHash('sha256').update(JSON.stringify(o,original)).digest('hex')
loadTestRules(read)
const {buildMap}=await import(pathToFileURL(resolve(dir,'area.js')))
const {G,catalog,createJourney,slot}=await import(pathToFileURL(resolve(dir,'rpg.js')))
const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}
const j=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221)
// Current builds must enroll the first victory. An explicitly supplied archive
// from before the altar story still compares its unmodified save fingerprints.
const expectAltar=!root||fs.existsSync(resolve(dir,'altar-story.js'))
const checkpointContract=!root||'encounterReady' in j
const partnerChoice=!root||typeof G.partyAssists?.available==='function'
const partnerReserve=!root||typeof G.partyAssists?.reserve==='function'
const paidSequence=!root||typeof G.attackSequence==='function'
// Keep both sides of #657: durable entrance bytes and the full, ephemeral first
// battle. The former is #554's pre-startBattle save + its exact entrance marker;
// the latter matches pre-#657, except the 36 approved bow/whip card faces in #661.
const entranceHash='3c31c6f40f9a974a6590d9c5e13457d197e5f7051c89c291b3926535a20f5b6f'
const butterflyRules=typeof G.combos.commitShadow==='function'
// Only the printed arts_swarm_3 face changed between these two versions:
// cardData and catalogue diffs are empty outside that ID. Keep both exact pins.
const activeThinWing=catalog.cards.arts_swarm_3?.move?.thinWing===true
const liveFirstHash=activeThinWing?'729ec0c10121ae760bdafcc31fb357be25d073d992bc0af2acc6f273fc47390a':butterflyRules?'0c8269708641835b0c95d4d005691291fe80a9e514bbc468faf1406de455448d':paidSequence?'b223b4fee9648c817a4dd7b8cc6075eec2cc0dadafe38e55e71120aa42063520':
  'db6927315f2df7e1f48a6857ff31083e9ae1f1116726dfdc3464b4da1e7b1053'
const grab=stage=>{
  const saved=JSON.parse(storage.getItem(slot))
  // Check the district revisions separately. Everything else in these
  // 01 saves must match the original byte for byte.
  if(j.map.curtain.winch){
    assert.equal(saved.wallRevision,slot==='eclipse.moonlit.rpg.v8'?5:['eclipse.moonlit.rpg.v6','eclipse.moonlit.rpg.v7','eclipse.moonlit.rpg.v8'].includes(slot)?4:3)
    saved.wallRevision=2
  }
  if(['eclipse.moonlit.rpg.v5','eclipse.moonlit.rpg.v6','eclipse.moonlit.rpg.v7','eclipse.moonlit.rpg.v8'].includes(slot))for(const at of [saved.state,saved.state.checkpoint]){
    assert.equal(at.storySaveVersion,['eclipse.moonlit.rpg.v7','eclipse.moonlit.rpg.v8'].includes(slot)?13:12)
    assert.equal(at.worldState.flags.awakening_read,true)
    at.storySaveVersion=11
  }
  if(j.area(2).chapel?.mirrors){
    assert.equal(saved.chapelRevision,1)
    delete saved.chapelRevision
  }
  if(j.map.avenue?.avenuePlan){
    assert.equal(saved.avenueRevision,1)
    delete saved.avenueRevision
  }
  if(j.map.curtain.ruins?.forge){
    assert.equal(saved.forgeRevision,1)
    delete saved.forgeRevision
  }
  if(j.map.curtain.ruins?.cart){
    assert.equal(saved.observatoryRevision,2)
    delete saved.observatoryRevision
  }
  if(catalog.monsters.secret_9_0)for(const s of [saved.state,saved.state.checkpoint])
    assert.equal(s.roomExploration.cellarRevision,4)
  // Checkpoints contain the encounter entrance, never a serialized live fight.
  // Keep support for deliberately supplied, older archived rules/fixtures.
  if(checkpointContract){
    assert.equal(saved.state.battle,null,stage+': no durable live battle')
    if(stage==='first'){
      assert.deepEqual(saved.encounterStart,{kind:'fixed',zone:0,node:1,cell:1})
      assert.equal(j.state.battle.worldEventId,'encounter_early_flow_guard')
      assert.equal(hash(j.state.battle),liveFirstHash,'first dealt hand, opponents and frozen definitions')
    }else assert.equal(saved.encounterStart,undefined,stage+': no stale fight marker')
  }
  if(print||!expectAltar)return hash(saved)
  const {receipt,state}=saved
  // #640 default skill / #655 shared reserve are the only new fields in the
  // legacy start, loot, receipt and cache snapshots. Verify before normalizing.
  for(const at of [state,state.checkpoint]){
    if(partnerChoice){assert.equal(at.assistChoice,'partner_tsubaki');delete at.assistChoice}
    if(partnerReserve){assert.equal(at.assistReserve,0);delete at.assistReserve}
  }
  if(partnerReserve&&stage==='first'&&!checkpointContract){
    assert.equal(state.battle.assistCharge,0)
    delete state.battle.assistCharge
  }
  const victory=stage==='loot',afterLeave=stage==='receipt'||stage==='cache'
  if(stage==='first'&&!checkpointContract)assert.equal(state.battle.worldEventId,'encounter_early_flow_guard')
  assert(!Object.hasOwn(state.checkpoint,'altarPromise'),stage+': checkpoint must not enroll yet')
  if(victory){
    assert.equal(receipt?.outcome,'win')
    assert.equal(receipt.altarPromise,true,'first victory must enroll the receipt')
  }else assert.equal(receipt,null,stage+': no pending receipt')
  if(afterLeave)assert.deepEqual(state.altarPromise,{page:0},stage+': expected first altar page')
  else assert(!Object.hasOwn(state,'altarPromise'),stage+': story must not start before leave')

  // Only the asserted marker is new relative to the golden save at each boundary.
  // Keep every other byte, including the receipt's actual drops and the cache state.
  if(!victory&&!afterLeave)return hash(saved)
  const comparison=structuredClone(saved)
  if(victory)delete comparison.receipt.altarPromise
  else delete comparison.state.altarPromise
  // This seed earns a full first card and one crystal. Verify the exact new
  // explanation, then compare every other byte against the original v6 goldens.
  // Keep legacy archive runs, including the position of the old receipt key.
  if(!root||Object.hasOwn(comparison.state.lastBattle||{},'mastery')){
    const asLegacy=r=>{
      assert(!Object.hasOwn(r,'masteryReward'))
      const {steps,next,nextFull,locked,progress,need,...legacy}=r.mastery
      assert.deepEqual({steps,next,nextFull,locked,progress,need},{
        steps:[{id:'katana_combo',full:true}],next:'katana_lotus_rain',nextFull:true,
        locked:false,progress:0,need:25
      })
      return Object.fromEntries(Object.entries(r).map(([k,v])=>k==='mastery'?['masteryReward',legacy]:[k,v]))
    }
    comparison.state.lastBattle=asLegacy(comparison.state.lastBattle)
    if(victory){
      comparison.receipt=asLegacy(comparison.receipt)
      assert.equal(comparison.receipt.inventory.healing_potion,0,'no potion gained from this fight')
      delete comparison.receipt.inventory.healing_potion
    }
  }
  return hash(comparison)
}
j.begin()
const snapshots={start:grab('start'),catalog:hash([catalog.cards,catalog.monsters,catalog.equipment,catalog.progression]),
  owned:hash([j.state.souls,j.state.loadouts,j.state.items,j.state.weaponTypesOwned])}
j.enter(j.map.zones.get(1).cells.find(c=>c.cell===1),0);assert(j.state.battle)
snapshots.first=grab('first')
const entry=storage.getItem(slot)
while(j.state.battle){
  assert(j.dispatch({type:'auto'}).ok)
  if(checkpointContract&&j.state.battle)assert.equal(storage.getItem(slot),entry,'an unfinished fight must retain the exact entrance')
}
assert.equal(j.receipt.outcome,'win');snapshots.loot=grab('loot')
j.leave();snapshots.receipt=grab('receipt')
j.enter(j.map.zones.get(2).cells.find(c=>c.cell===1),0);snapshots.cache=grab('cache')
const s=j.state
// Explicitly cover every region's encounter levels, lineup, stats, drops and
// mastery table, independent of an incidental first-room victory seed.
snapshots.formations=hash(Array.from({length:13},(_,zone)=>['战斗','精英','主Boss','隐藏Boss'].map(type=>
  G.court.encounter(s,{zone,node:4,depth:2,fieldCell:1,type}))))
const lord=[...j.map.zones.values()].find(r=>r.type==='主Boss')
j.enter(lord.cells[0],0);assert(j.interact().ok)
const boss=j.state.battle
snapshots.boss=hash({id:boss.roomBossId,level:boss.level,enemies:boss.enemies,monsters:boss.monsterData,waves:boss.waves})
if(print)console.log(JSON.stringify(snapshots))
else{
  const expected=JSON.parse(fs.readFileSync(new URL('./design/qa/chapter-one-all-cards-main.json',import.meta.url),'utf8'))
  // The chapel changes the spawn, starting inventory and weapon catalog.
  // Keep the 52 formations and lord pinned to the original main fixtures.
  if(j.map.curtain.mirrors){
    const saves=JSON.parse(fs.readFileSync(new URL('./design/qa/chapter-one-outer-wall.json',import.meta.url),'utf8'))
    for(const k of ['start','catalog','owned','first','loot','receipt','cache'])expected[k]=saves[k]
  }
  // The retired configuration changes save fields and the first lord's frozen
  // reward catalog. Keep the original inventory and 52 formations pinned.
  if(!catalog.cards.green_common)Object.assign(expected,JSON.parse(fs.readFileSync(
    new URL('./design/qa/chapter-one-skill-retirement.json',import.meta.url),'utf8')))
  // Only the revised weapon card descriptions and their first-battle snapshot changed.
  if(G.combos.hasShadowGauges)Object.assign(expected,JSON.parse(fs.readFileSync(
    new URL('./design/qa/active-weapon-gauges.json',import.meta.url),'utf8')))
  // The dual-blade rework changes the card catalogue, frozen card definitions
  // and heat help, not existing save progression, formations or boss behaviour.
  if(butterflyRules||catalog.cards.arts_swarm_1?.move?.spendBoth){
    const blades=JSON.parse(fs.readFileSync(new URL('./design/qa/chapter-one-dual-blades.json',import.meta.url),'utf8'))
    for(const k of ['catalog','first','loot','receipt','cache'])expected[k]=blades[k]
  }
  // Greatsword card faces change the first fight's embedded definitions.
  // Its earlier seeded victory also advances the loot and later boss-intent rolls.
  if(catalog.cards.arts_lastlight_9?.move?.trueRelease){
    const sword=JSON.parse(fs.readFileSync(new URL('./design/qa/chapter-one-greatsword.json',import.meta.url),'utf8'))
    for(const k of ['catalog','first','loot','receipt','cache','boss'])expected[k]=sword[k]
  }
  // Katana changes the catalog and results of the opening fight, not the
  // starting profile, the encounter formations, or the full first-lord snapshot.
  if(G.combos.spirit&&j.map.curtain.mirrors){
    const spirit=JSON.parse(fs.readFileSync(new URL('./design/qa/katana-spirit-all-cards.json',import.meta.url),'utf8'))
    assert.deepEqual(Object.keys(spirit),['catalog','first','loot','receipt','cache'])
    Object.assign(expected,spirit)
  }
  // The released Oboro/Lotus Book changes the catalogue and first fight's
  // frozen cards, reward/intent RNG, and subsequent saves. Keep the starting
  // profile, inventory and all 52 encounter formations pinned to their prior fixture.
  if(G.book&&['eclipse.moonlit.rpg.v6','eclipse.moonlit.rpg.v7','eclipse.moonlit.rpg.v8'].includes(slot)){
    const book=JSON.parse(fs.readFileSync(new URL('./design/qa/chapter-one-katana-book-v6.json',import.meta.url),'utf8'))
    assert.deepEqual(Object.keys(book),['catalog','first','loot','receipt','cache','boss'])
    Object.assign(expected,book)
  }
  // Oath/Zenith definitions and legal sword choices change this exact seeded
  // fight, its rewards, and the ensuing lord intent, not the 52 formations.
  if(catalog.cards.arts_oath_9?.move?.sword==='king'&&['eclipse.moonlit.rpg.v6','eclipse.moonlit.rpg.v7','eclipse.moonlit.rpg.v8'].includes(slot)){
    const sword=JSON.parse(fs.readFileSync(new URL('./design/qa/chapter-one-greatsword-book-v6.json',import.meta.url),'utf8'))
    assert.deepEqual(Object.keys(sword),['catalog','first','loot','receipt','cache','boss'])
    Object.assign(expected,sword)
  }
  // The five weapons outside the katana, greatsword and dual blades gained printed
  // rules. Only the catalogue and the first fight's frozen card faces may change.
  if(G.arts?.books.hammer){
    const arts=JSON.parse(fs.readFileSync(new URL('./design/qa/weapon-arts-cards.json',import.meta.url),'utf8'))
    assert.deepEqual(Object.keys(arts),['catalog','first'])
    Object.assign(expected,arts)
  }
  // The previous goldens already predate e2b6a891. Pin that main build's start,
  // inventory, loot, receipt and cache. Only the catalogue, frozen first fight
  // and new lord differ from main. Keep the 52 formations on their original pin.
  if(lord.id===26)Object.assign(expected,JSON.parse(fs.readFileSync(
    new URL('./design/qa/chapter-one-moonbreaker.json',import.meta.url),'utf8')))
  if(checkpointContract)expected.first=entranceHash
  // #661 corrected only the printed bow/whip target rules, not their values.
  if(activeThinWing)expected.catalog='9ddef27977431eb2abf6c3a6fa0e0ccf6c32c28e2175258581cc34e1cd1019ec'
  else if(butterflyRules)expected.catalog='c4291e55250c66a1a66cefb273c681e58b7696c8188e746f44484954b86359aa'
  else if(paidSequence)expected.catalog='6908e366f58bc55050435a61d1b9b02992f36b4f9cccb4d12ca8ca8b00170ecd'
  assert.deepEqual(snapshots,expected)
  console.log('All Cards: five save snapshots, catalog, library, 52 encounters and first lord verified.')
}
