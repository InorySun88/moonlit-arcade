import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
// Actual first-chapter encounter opening and untouched saved RNG. Fixed coordinates
// below select a fixture site; the chapter cohort separately walks each full route.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {fieldFoeLevel} from './dist/chapter-enemy-levels.js'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney,saveSlot,G}=await import('./dist/rpg.js')
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json')))
const point=t=>({x:t.x,z:t.z,y:t.h}),ok=r=>assert(r?.ok,r?.reason)
const mem=()=>({d:new Map(),setItem(k,v){this.d.set(k,v)},getItem(k){return this.d.get(k)??null}})
const open=(mode,seed=115,data=null)=>createJourney(world,map,data,seed,mode)
const shot=s=>Array.from(s.battle.enemies,e=>[e.monsterId,e.level,e.maxhp,e.atk,e.def,e.rewardKind,e.kind])
const encounters=s=>Array.from(s.logs).filter(line=>line.startsWith('⚔ 遭遇'))
const encounterLine=e=>`⚔ 遭遇${e.name} Lv.${e.level}，${e.maxhp} HP。`
function guard(j,id){
  const z=map.zones.get(id),t=z.bossTile||j.patrol(0,z)
  const p=point(t);j.enter(p,0);j.enter(p,0)
  if(!j.state.battle){const f=j.guardPose(t),g={x:f.x,y:t.h,z:f.z};j.fieldContact(g,0,0);if(!j.state.battle)ok(j.fieldContact(g,0,.21))}
  return t
}
function walk(j,id){
  const z=map.zones.get(id),t=z.cells[0],p=point(t)
  j.enter(p,0)
  for(let i=0;i<3000&&!j.state.battle;i++){
    const {x,z}=p;j.map.walk(p,(i%20<10?1:-1)*.125,0)
    j.enter(p,0);const r=j.walkRisk(p,0,Math.hypot(p.x-x,p.z-z));assert(r?.ok!==false,r?.reason)
  }
  assert(j.state.battle?.encounterContext.roaming,'no real roaming fight at '+id)
}
const tile=id=>map.zones.get(id).cells[0]
for(const [site,want] of [[638,[1,1,2]],[751,[2,2,3]],[842,[2,3,4]],[875,[4,5,6]],[488,[4,5,6]]]){
  assert.deepEqual([0,.5,.875].map(roamingRoll=>fieldFoeLevel(tile(site),{roamingRoll})),want)
  for(const [i,roll] of [[0,.4999],[1,.87499],[2,.99999]])assert.equal(fieldFoeLevel(tile(site),{roamingRoll:roll}),want[i])
}
for(const mode of ['challenge','all-cards']){
  const {state:s}=open(mode)
  for(const id of [5,840,37]){
    const data=mem(),j=open(mode,127,data);j.begin();if(mode==='all-cards')ok(j.dispatch({type:'armWeapon',family:'greatsword'}))
    guard(j,id);const b=j.state.battle,e=b.enemies[0],cfg=b.monsterData[e.monsterId].demoStats
    const stats=G._internals.monsterStats(cfg,5,e.kind)
    assert.equal(e.level,5);assert.deepEqual([e.maxhp,e.atk,e.def],[stats.maxhp,stats.atk,stats.def])
    assert(e.maxhp>G._internals.monsterStats(cfg,1,e.kind).maxhp);assert.equal(e.rewardKind,'elite')
    assert.equal(b.level,e.level)
    assert.equal(encounters(j.state).length,1)
    const r=open(mode,127,data);r.begin();assert(!r.state.battle&&r.encounterReady);ok(r.interact());assert.deepEqual(shot(r.state),shot(j.state));assert.equal(r.state.rng,j.state.rng)
  }
  // Existing battles own a baked snapshot. Save/Continue a real enemy
  // opened through the original ungraded context; never rewrite old foes.
  const oldStore=mem(),old=open(mode,159,oldStore);old.begin()
  ok(G.startBattle(old.state,{zone:0,node:5,type:'战斗',monsters:[{id:'court_bull',rewardKind:'elite'}],waves:[]}))
  assert.equal(old.state.battle.enemies[0].level,1)
  const historical=shot(old.state);assert(old.save());oldStore.setItem(saveSlot(mode),legacyBattleFixture(oldStore.getItem(saveSlot(mode)),old.state));const resumed=open(mode,159,oldStore);resumed.begin()
  assert.deepEqual(shot(resumed.state),historical)
  // A real field squad rolls one map grade for both front and escort.
  const pair=open(mode,159);pair.begin()
  ok(G.startBattle(pair.state,{zone:0,node:5,type:'战斗',fieldLevel:5,encounterIndex:1,waves:[]}))
  assert.deepEqual(Array.from(pair.state.battle.enemies,e=>[e.level,!!e.escort]),[[5,false],[5,true]])
  const first=open(mode);first.begin();first.enter(point(tile(1)),0);assert.equal(first.state.battle.level,1)
  const crownStore=mem(),lord=open(mode,115,crownStore);lord.begin();lord.enter(point(map.zones.get(26).bossTile),0);ok(lord.interact())
  const b=lord.state.battle,lead=b.enemies[0],want=mode==='challenge'?2588:4529
  assert.deepEqual([b.level,b.maxhp,lead.level,lead.maxhp],[9,want,9,want])
  // Only the actual first-expedition field crown gets the phase-overhaul attack factor.
  assert.equal(lead.atk,mode==='challenge'?24:27)
  assert.equal(b.atk,lead.atk)
  const lines=[encounterLine(lead)]
  assert.deepEqual(encounters(lord.state),lines)
  // The field interaction writes only the prebattle checkpoint. Restart must neither
  // recompute the encounter message nor append another one to the journal.
  const saved=JSON.parse(crownStore.getItem(saveSlot(mode))).state
  assert.deepEqual(encounters(saved),[]);assert.equal(saved.battle,null)
  const again=open(mode,115,crownStore);again.begin();assert(again.encounterReady);ok(again.interact())
  assert.deepEqual(encounters(again.state),lines)
  assert.equal(again.state.battle.enemies[0].maxhp,want)
  for(const e of [lead,again.state.battle.enemies[0]])
    assert.equal(G.court.pursuit(e,1).power,mode==='challenge'?.66:.72)
  const training=G.court.encounter(s,{zone:0,node:1,type:'战斗',practiceFamily:'katana',waves:[],monsters:[{id:'court_bull'}]})
  assert(!Object.hasOwn(training,'fieldLevel'))
  const later=G.court.encounter(s,{zone:1,node:7,depth:0,type:'战斗'});assert(!Object.hasOwn(later,'fieldLevel'))
}
let seen=new Set()
for(let i=0;i<16;i++){
  const seed=901+104729*i,data=mem(),j=open('all-cards',seed,data);j.begin();walk(j,875)
  assert.deepEqual(j.state.battle.enemies.length,1);const e=j.state.battle.enemies[0];seen.add(e.level)
  assert([4,5,6].includes(e.level));assert.equal(e.rewardKind,'normal')
  const replay=open('all-cards',seed);replay.begin();walk(replay,875)
  assert.deepEqual(shot(j.state),shot(replay.state));assert.equal(j.state.rng,replay.state.rng)
  const resume=open('all-cards',seed,data);resume.begin();assert(resume.encounterReady);ok(resume.interact())
  assert.deepEqual(shot(resume.state),shot(j.state));assert.equal(resume.state.rng,j.state.rng)
}
assert.deepEqual([...seen].sort(),[4,5,6])
console.log('Area01: true HP/ATK/DEF by field rank; guards 5, unchanged lesson 1 / strengthened lord 9, real late roaming 4/5/6, crown journal matches saved target in both modes, deterministic reload OK')
