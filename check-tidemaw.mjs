// node check-tidemaw.mjs — the practice room on a real All Cards save.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {loadTestRules} from './load-test-rules.mjs'
const read=f=>readFileSync(new URL('dist/'+f,import.meta.url),'utf8')
if(!globalThis.SoulGame)loadTestRules(read)
const {createJourney,G,catalog}=await import('./dist/rpg.js')
const {opponents,practice}=await import('./dist/practice.js')
const {cues}=await import('./dist/duel.js')
const id='raid_tidemaw',foe=catalog.monsters[id]
assert(foe.raid&&foe.zone===5&&foe.name==='沉渊巨妖')
assert.equal(opponents[5][0],'lord_5')
assert.equal(opponents[0][0],'lord_0')
assert.equal(opponents.flat().filter(v=>v===id).length,1)
assert(!G.CORRIDOR_ENCOUNTERS.some(([key])=>key===id))
assert(!Object.keys(catalog.monsters).includes(id)&&!Object.keys(G.MONSTERS).includes(id))
const images=Object.values(foe.phases).map(p=>p.art)
assert.equal(new Set(images).size,7)
for(const file of images)assert.equal(readFileSync(new URL('dist/'+file,import.meta.url)).toString('ascii',8,12),'WEBP')
const map=buildMap(JSON.parse(read('area.json'))),world=JSON.parse(read('rules/world-map.json'))
const end={type:'endTurn'}
for(const [seed,outcome] of [[127,'win'],[150,'lose']]){
  const memory=new Map(),storage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
  const journey=createJourney(world,map,storage,seed)
  journey.begin({newGame:true})
  const prior=JSON.stringify(journey.state),slots=structuredClone(memory)
  const run=practice(journey.state,'katana')
  // Illegal raid selection downgrades via the shared picker. Probe it in a
  // separate fixture, so that the original deterministic raid seed is unchanged.
  const ordinary=practice(journey.state,'katana')
  ordinary.match('lord_5','raid',0)
  assert.equal(ordinary.state.battle.sparring,'repeat')
  run.match(id,'raid',0)
  const {state:s}=run,b=s.battle,e=b.enemies[0]
  assert.equal(e.maxhp,8190);assert(!b.freePractice)
  assert.equal(b.enemies.length,1)
  const events=[]
  for(let i=0;i<200&&!run.receipt;i++){
    const index=G.combos.hint(s)
    const batch=run.dispatch(index<0?end:{type:'play',index})
    assert(batch.ok,batch.reason);events.push(...batch.events)
  }
  assert.equal(run.receipt?.outcome,outcome)
  assert.equal(run.receipt.raid,true);assert.equal(run.receipt.zone,5)
  assert.equal(outcome==='win'?e.hp:s.hp,0)
  assert(!run.dispatch(end).ok)
  assert(events.some(v=>v.type==='shield-break'))
  assert(events.some(v=>v.type==='boss-rise'))
  if(outcome==='win'){
    assert.equal(run.receipt.damageDealt,e.maxhp)
    assert.deepEqual(events.filter(v=>v.type==='boss-phase').map(v=>v.id),['phase_1','phase_2','phase_3'])
    assert.deepEqual(events.filter(v=>v.charged).map(v=>v.skillId),['phase_1'])
  }
  run.match()
  assert(!run.receipt);assert.equal(run.state.hp,run.state.maxhp);assert.equal(run.state.battle.hp,e.maxhp)
  for(const n of [1,2,3]){
    run.match(id,'raid',n)
    const target=run.state.battle.enemies[0]
    assert.equal(target.violet,4095)
    assert.equal(run.opening.id,'phase_'+n)
    const batch=run.dispatch(end)
    assert(batch.ok)
    const windup=batch.events.find(x=>x.charged)
    assert.equal(windup.skillId,'phase_'+n)
    assert.equal(windup.name,['卷锚重摔','双腕绞潮','沉船涡眼'][n-1])
    const clips=cues(batch.events,end,true,new Map([[target.instanceId,{id,raid:true}]]))
    assert.equal(clips.find(c=>c.kind==='portrait').phase,['charge','special','ultimate'][n-1])
    assert.equal(clips.find(c=>c.kind==='enemy').hits.length,n===2?2:1)
  }
  run.choose('oboro')
  assert.equal(run.state.battle.sparring,'repeat')
  assert(run.state.battle.freePractice)
  assert.equal(JSON.stringify(journey.state),prior)
  assert.deepEqual(memory,slots)
  const reloaded=createJourney(world,map,storage,228)
  assert(reloaded.saved&&!reloaded.state.battle&&!reloaded.receipt)
  assert(!reloaded.state.bestiary[id])
  console.log(id,outcome,b.turn,'turns ·',events.filter(x=>x.type==='shield-break').length,'breaks · retry and save isolation passed')
}
