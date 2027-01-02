// Run with node check-rimepyre.mjs. Model contacts and disposal use check-cast-release.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {rimepyreId as id} from './dist/rules/rimepyre.js'

const read=file=>readFileSync(new URL('dist/'+file,import.meta.url))
if(!globalThis.SoulGame)loadTestRules(file=>read(file).toString())
const {G,catalog}=await import('./dist/rpg.js')
const {opponents,practice}=await import('./dist/practice.js')
const {practiceRaidZones,isPracticeRaid}=await import('./dist/rules/practice-raids.js')
const {illustration}=await import('./dist/card-view.js')
const dragon=catalog.monsters[id]
assert.equal(dragon.zone,6)
assert.equal(opponents[6][0],'lord_6')
assert(opponents[6].includes(id))
assert.equal(opponents.flat().filter(x=>x===id).length,1)
assert(!Object.keys(catalog.monsters).includes(id))
assert.equal(catalog.monsters.lord_0.name,'裂城兽')
assert.equal(Object.keys(dragon.phases).length,7)
for(const [phase,{art}] of Object.entries(dragon.phases)){
  assert.equal(illustration(id,phase),'./'+art)
  assert.equal(read(art).toString('ascii',8,12),'WEBP')
}
assert.equal(read('art/rimepyre_sky.webp').toString('ascii',8,12),'WEBP')
const player=G.newGame(198,'all-cards'),saved=JSON.stringify(player)
const regular=structuredClone(player)
assert(G.startBattle(regular,{zone:6,type:'战斗',node:1,monsters:[{id:'lord_6',kind:'boss'}]}).ok)
assert(!(id in regular.battle.monsterData))
assert.throws(()=>practice(G.newGame(198,'challenge')),/裂城兽/)

// The shared picker must not enumerate the hidden catalogue. Opening a match
// snapshots exactly the selected raid, even when the player uses a custom deck.
assert(!isPracticeRaid('lord_0')&&!isPracticeRaid('secret_0_3')&&!isPracticeRaid('constructor'))
const family=G.arsenal.equipped(player),draft=player.loadouts[family].slice().reverse()
for(const [raidId,zone] of Object.entries(practiceRaidZones)){
  assert.equal(catalog.monsters[raidId].zone,zone)
  assert.equal(opponents[zone].filter(id=>id===raidId).length,1)
  assert.equal(opponents.flat().filter(id=>id===raidId).length,1)
  assert(!Object.keys(catalog.monsters).includes(raidId)&&!Object.keys(G.MONSTERS).includes(raidId))
  const trial=practice(player,family,draft)
  trial.match(raidId,'raid')
  trial.deal(true)
  for(let attempt=0;attempt<2;attempt++){
    const b=trial.state.battle
    assert.equal(b.enemies[0].monsterId,raidId)
    assert.equal(b.enemies[0].maxhp,catalog.monsters[raidId].hp*catalog.monsters[raidId].hpFactor)
    assert.deepEqual(Object.keys(b.monsterData).filter(isPracticeRaid),[raidId])
    assert.equal(b.sparring,'raid')
    assert(!b.freePractice&&trial.custom&&!trial.receipt)
    assert.deepEqual(trial.state.loadouts[family],draft)
    trial.match()
  }
  for(const health of ['repeat','infinite']){
    trial.match(raidId,health)
    assert.equal(trial.state.battle.sparring,health)
    assert.equal(trial.state.battle.enemies[0].monsterId,raidId)
  }
  const guest=practice(player,family,draft,{freeOnly:true})
  guest.match(raidId,'raid')
  assert.equal(guest.mode,'repeat')
  assert(guest.state.battle.freePractice&&!guest.trial)
  assert.equal(guest.state.battle.enemies[0].monsterId,raidId)
}
assert.equal(JSON.stringify(player),saved)

const act=(round,index=-1)=>{
  const result=round.dispatch(index<0?{type:'endTurn'}:{type:'play',index})
  assert(result.ok,result.reason)
  return result.events
}
// Selecting any pending phase, then leaving its shield intact, must hit twice.
for(const phase of [1,2,3]){
  const round=practice(player)
  round.match(id,'raid',phase)
  const s=round.state,b=s.battle,unit=b.enemies[0]
  assert.equal(b.monsterData[id].name,dragon.name)
  assert.notEqual(b.monsterData[id].demoStats,dragon)
  assert.equal(unit.violet,G.court.shieldSize(unit))
  assert.equal(round.opening.id,'phase_'+phase)
  const hp=s.hp,events=act(round)
  const release=events.find(e=>e.charged&&e.type==='enemy-windup')
  assert.equal(release.name,dragon.thresholds[phase-1].name)
  const damage=events.filter(e=>e.type==='damage'&&e.skillId===release.skillId)
  assert.equal(damage.length,2)
  assert.equal(s.hp,hp-damage[0].hp-damage[1].hp)
  assert(!unit.violet&&s.hp<hp)
}
for(const [phase,form,hp] of [[4,'fury',1764],[5,'dying',441]]){
  const round=practice(player)
  round.match(id,'raid',phase)
  const foe=round.state.battle.enemies[0]
  assert.equal(foe.stage.form,form)
  assert.equal(foe.hp,hp)
  assert.equal(foe.violet,0)
  assert.equal(round.opening.type,'boss-rise')
}
const originalChange=G.onRealWorldChange
let realWorldWrites=0
G.onRealWorldChange=()=>realWorldWrites++
for(const goal of ['win','lose']){
  const round=practice(player)
  round.match(id,'raid',0)
  let breaks=0,turns=0
  for(let n=0;!round.receipt&&n<220;n++){
    const s=round.state,b=s.battle
    let i=goal==='win'?G.combos.hint(s):b.hand.findIndex((uid,k)=>!G.cardReason(s,k)&&!G.definition(s,uid).link&&G.definition(s,uid).move?.heat>0)
    // Exercise a reproducible winning player route on the same seed. The boss
    // test proves settlement and interruptions, not that auto must always win.
    if(goal==='win'&&n===0){
      i=b.hand.findIndex((uid,k)=>G.definition(s,uid).origin==='link_style_oath'&&!G.cardReason(s,k))
      assert(i>=0,'legal hot switch to 狮誓 in the opening hand')
    }
    if(i<0)i=b.hand.findIndex((_,k)=>!G.cardReason(s,k))
    const events=act(round,goal==='lose'&&n%2?-1:i)
    if(events.some(e=>e.type==='shield-break')){
      breaks++
      assert(!events.some(e=>e.charged))
      if(s.battle)assert(!s.battle.enemies[0].violet)
    }
    turns=b.turn
  }
  assert.equal(round.receipt?.outcome,goal)
  // Match the shared raid contract: the final battle frame remains for the
  // result screen. The receipt seals it; no controls can replay its last turn.
  assert.equal(round.receipt.raid,true)
  assert.equal(round.receipt.zone,6)
  assert.equal(round.state.battle.sparring,'raid')
  assert.equal(round.receipt.breaks,round.state.battle.challengeStats.breaks)
  assert.equal(round.receipt.turns,turns)
  assert.equal(round.state.battle.hp===0,goal==='win')
  const settled=JSON.stringify([round.state,round.receipt])
  for(const action of [{type:'endTurn'},{type:'play',index:0},{type:'selectEnemy',index:0}]){
    assert(!round.dispatch(action).ok)
    assert.equal(JSON.stringify([round.state,round.receipt]),settled)
  }
  assert.deepEqual(round.state.lastBattle,player.lastBattle)
  assert.equal(round.state.gameOver,player.gameOver)
  for(const key of ['deaths','kills'])assert.equal(round.state.metrics[key],player.metrics[key])
  for(const key of ['roomWins','cleared','realWorld','fragments'])assert.equal(JSON.stringify(round.state[key]),JSON.stringify(player[key]))
  if(goal==='win'){
    assert(breaks>0)
    assert.equal(round.receipt.damageDealt,dragon.hp*dragon.hpFactor)
  }else assert.equal(round.state.hp,0)
  round.match()
  assert(!round.receipt&&round.state.hp===player.maxhp&&round.state.battle.turn===1)
  assert.equal(round.mode,'raid')
  round.match('lord_6','raid')
  assert.equal(round.state.battle.sparring,'repeat')
  assert.equal(JSON.stringify(player),saved)
  console.log(goal,turns,'turns,',breaks,'interrupts, retry OK')
}
G.onRealWorldChange=originalChange
assert.equal(realWorldWrites,0)
console.log('PASS: isolated raid, 3 charges, 7 portraits, no save, lord or cooldown changes.')
