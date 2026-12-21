// All Cards parity fingerprint. Override root with an extracted original tree
// to reproduce the checked-in expectations without importing both rule graphs.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const dir=resolve(process.argv.slice(2).find(v=>v!=='--print')||'.','dist'),read=n=>fs.readFileSync(resolve(dir,n),'utf8')
// Compare the original catalogue even when the complete monster dictionary
// is embedded in a fight. The only other change to 01 saves is the 03 revision.
const original=(key,v)=>key==='secret_9_0'?undefined:key==='cellarRevision'&&v===4?3:v
const hash=o=>createHash('sha256').update(JSON.stringify(o,original)).digest('hex')
loadTestRules(read)
const {buildMap}=await import(pathToFileURL(resolve(dir,'area.js')))
const {G,catalog,createJourney,slot}=await import(pathToFileURL(resolve(dir,'rpg.js')))
const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}
const j=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221)
const grab=()=>{
  const saved=JSON.parse(storage.getItem(slot))
  // Check the district revisions separately. Everything else in these
  // 01 saves must match the original byte for byte.
  if(j.area(2).chapel?.mirrors){
    assert.equal(saved.chapelRevision,1)
    delete saved.chapelRevision
  }
  if(j.map.avenue?.avenuePlan){
    assert.equal(saved.avenueRevision,1)
    delete saved.avenueRevision
  }
  if(catalog.monsters.secret_9_0)for(const s of [saved.state,saved.state.checkpoint])
    assert.equal(s.roomExploration.cellarRevision,4)
  return hash(saved)
}
j.begin()
const snapshots={start:grab(),catalog:hash([catalog.cards,catalog.monsters,catalog.equipment,catalog.progression]),
  owned:hash([j.state.souls,j.state.loadouts,j.state.items,j.state.weaponTypesOwned])}
j.enter(j.map.zones.get(1).cells.find(c=>c.cell===1),0);assert(j.state.battle)
snapshots.first=grab()
while(j.state.battle)assert(j.dispatch({type:'auto'}).ok)
assert.equal(j.receipt.outcome,'win');snapshots.loot=grab();j.leave();snapshots.receipt=grab()
j.enter(j.map.zones.get(2).cells.find(c=>c.cell===1),0);snapshots.cache=grab()
const s=j.state
// Explicitly cover every region's encounter levels, lineup, stats, drops and
// mastery table, independent of an incidental first-room victory seed.
snapshots.formations=hash(Array.from({length:13},(_,zone)=>['战斗','精英','主Boss','隐藏Boss'].map(type=>
  G.court.encounter(s,{zone,node:4,depth:2,fieldCell:1,type}))))
j.enter(j.map.zones.get(43).cells[0],0);assert(j.interact().ok)
const boss=j.state.battle
snapshots.boss=hash({id:boss.roomBossId,level:boss.level,enemies:boss.enemies,monsters:boss.monsterData,waves:boss.waves})
if(process.argv.includes('--print'))console.log(JSON.stringify(snapshots))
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
  if(catalog.cards.arts_swarm_1?.move?.spendBoth){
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
  assert.deepEqual(snapshots,expected)
  console.log('All Cards: five save snapshots, catalog, library, 52 encounters and first lord verified.')
}
