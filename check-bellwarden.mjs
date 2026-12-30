// Exercise the real independent practice instance; never synthesize a win or mutate the live save.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
if(!globalThis.SoulGame)loadTestRules(f=>readFileSync(new URL('dist/'+f,import.meta.url),'utf8'))
const {G,catalog}=await import('./dist/rpg.js')
const {opponents,practice}=await import('./dist/practice.js')
const id='raid_bellwarden',def=catalog.monsters[id],raw=G.MONSTERS[id]
assert.deepEqual(opponents[1].slice(0,4),['lord_1',id,'mob_1_0','mob_1_1'])
assert(!Object.keys(catalog.monsters).includes(id)&&!Object.keys(G.MONSTERS).includes(id))
assert.equal(raw.demoStats,def);assert.equal(raw.family,G.MONSTERS.lord_0.family)
assert.deepEqual([def.hp,def.hpFactor,def.atk,def.def,def.speed,def.levelScaling,def.kind,def.weakness,def.resist],
  [680,7,14,6,91,.12,'monster','light','dark'])
{
  const raid=practice(G.newGame(1,'all-cards'));raid.match(id,'raid',0)
  const {enemies:[e]}=raid.state.battle
  assert.equal(e.level,1);assert.equal(e.maxhp,4760);assert.equal(e.hp,e.maxhp)
  assert.equal(raid.current().type,'主Boss') // Original offset stage and the giant's authored framing.
}
// Let real cards interrupt the three bells, then let an unanswered last bell through.
for(const [seed,phase,expected] of [[3,0,'win'],[1,3,'lose']]){
  const hero=G.newGame(seed,'all-cards'),saved=JSON.stringify(hero),raid=practice(hero)
  raid.choose('oboro')
  raid.match('raid_bellwarden','raid',phase)
  const s=raid.state,b=s.battle,end={type:'endTurn'}
  assert(opponents[1].includes(b.monsterId)&&raid.trial&&!b.freePractice)
  let breaks=0
  for(let n=0;n<110&&!raid.receipt;n++){
    const hint=phase?-1:G.combos.hint(s)
    const index=hint>=0?hint:b.hand.findIndex((_,i)=>!G.cardReason(s,i))
    const result=raid.dispatch(index<0||phase&&(!n||b.cardsPlayed)?end:{type:'play',index})
    assert(result.ok)
    breaks+=result.events.filter(e=>e.type==='shield-break').length
    if(!n&&phase){
      const hits=result.events.filter(e=>e.type==='damage'&&e.skillId==='phase_3')
      assert.equal(hits.length,2)
      assert.equal(s.hp,s.maxhp-hits[0].hp-hits[1].hp)
    }
  }
  assert.equal(raid.receipt?.outcome,expected)
  assert.equal(raid.receipt.raid,true);assert.equal(raid.receipt.zone,1)
  assert.equal(raid.receipt.monster,'熔钟铁巨人')
  assert.equal(raid.receipt.breaks,breaks)
  const settled=raid.receipt
  if(!phase)assert.equal(breaks,3)
  assert(!raid.dispatch(end).ok);assert.equal(raid.receipt,settled)
  raid.match()
  assert(!raid.receipt&&raid.state.hp===hero.maxhp&&raid.startPhase===phase)
  assert.equal(JSON.stringify(hero),saved)
}
console.log('Bellwarden: paid deck, interruptions, double impact, win, defeat, retry and campaign isolation passed.')
