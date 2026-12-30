// Run with node check-rimepyre.mjs. Model contacts and disposal use check-cast-release.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {rimepyreId as id} from './dist/rules/rimepyre.js'

const read=file=>readFileSync(new URL('dist/'+file,import.meta.url))
if(!globalThis.SoulGame)loadTestRules(file=>read(file).toString())
const {G,catalog}=await import('./dist/rpg.js')
const {opponents,practice}=await import('./dist/practice.js')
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
  assert(!round.state.battle)
  assert(!round.dispatch({type:'endTurn'}).ok)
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
