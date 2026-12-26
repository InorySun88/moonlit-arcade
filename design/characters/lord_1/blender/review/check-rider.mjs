// Exercise a real enemy turn in a disposable journey. Match the seven moves to both shipped exports.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from '../../../../../load-test-rules.mjs'
import {buildMap} from '../../../../../dist/area.js'
import {modelFile} from '../../../../../dist/character-assets.js'
const file=path=>readFileSync(new URL('../../../../../dist/'+path,import.meta.url))
loadTestRules(f=>file(f).toString())
const {G,catalog,createJourney}=await import('../../../../../dist/rpg.js')
const {cues}=await import('../../../../../dist/duel.js')

const world=JSON.parse(file('rules/world-map.json'))
const journey=createJourney(world,buildMap(JSON.parse(file('area.json'))),null,309)
journey.begin()
const id='lord_1',boss=catalog.monsters[id],zone=boss.zone
const room=world.zones[zone].rooms.find(r=>r.type==='主Boss')
const regular=[...boss.randomSkills.filter(s=>s.enabled!==false),G.court.pursuit({monsterId:id},1)]
const special=[boss.burstSkill,...boss.thresholds]
const expected=new Set([...regular,...special].map(s=>s.id)),reached=new Set()
const exportsByTier=['full','lite'].map(tier=>{
  const src=file('art/cast/'+modelFile(id,tier))
  const doc=JSON.parse(src.toString('utf8',20,20+src.readUInt32LE(12)))
  assert.equal(doc.skins[0].joints.length,70)
  assert.deepEqual(doc.meshes.find(m=>m.name==='Rider_Face').extras.targetNames,['Blink_R','Blink_L','Smile','Focus'])
  return doc.animations
})

function exercise(seed,move){
  const s=structuredClone(journey.state)
  assert(G.dispatch(s,{type:'armWeapon',family:'katana'}).ok)
  s.rng=seed
  assert(G.startBattle(s,{zone,node:room.id,type:'主Boss',encounterIndex:0}).ok)
  const b=s.battle,e=b.enemies[0]
  assert.equal(e.monsterId,id)
  s.hp=s.maxhp=100000
  b.heat=25;e.atb=1000;b.playerATB=0
  if(move===boss.burstSkill)G._internals.enterBossBurst(s)
  else if(move){
    G.court.charge(e,structuredClone(move))
    b.shieldTurn=b.turn;e.violet=G.court.shieldSize(e)
    e.thresholdDone=boss.thresholds.slice(0,boss.thresholds.indexOf(move)+1).map(o=>o.id)
    G._internals.loadEnemy(s,0)
  }
  const from=b.events.length
  assert(G.endTurn(s).ok)
  for(const c of cues(b.events.slice(from),{type:'endTurn'},true)){
    if(c.kind!=='enemy'||!expected.has(c.id)||reached.has(c.id))continue
    for(const animations of exportsByTier){
      const clip=animations.find(a=>a.name===c.id)
      assert(clip?.channels.length,c.id)
      const {beats,seconds}=clip.extras
      assert.equal(c.hits.length,beats.length,c.id)
      // duel.js scales span and contacts together when the boss changes pace.
      c.hits.forEach((hit,i)=>assert(Math.abs(hit.at/c.span-beats[i]/seconds)<1e-6,c.id))
    }
    reached.add(c.id)
  }
}
for(let seed=20;seed<125&&!regular.every(m=>reached.has(m.id));seed++)exercise(seed)
for(const move of special)exercise(21,move)
assert.deepEqual(reached,expected)
console.log('Rider · both tiers matched',reached.size,'enemy cues, including impact timing.')
