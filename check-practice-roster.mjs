// CPU-only: the shipped registry, real rules and transitions; no browser, no media fetch.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {practiceRoster,latestChoice,trainees} from './dist/practice-roster.js'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,catalog}=await import('./dist/rpg.js'),{practiceRound,disciplines}=await import('./dist/practice.js')
const {createJourney,saveSlot}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
const newGame=(mode='all-cards',saves=new Map())=>{
  const storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
  const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,178,mode)
  trip.begin({newGame:true})
  return trip
}
assert.deepEqual(Object.keys(trainees),['yinling','akari','tsubaki'])
let loads=0
const hero={name:'default rig'},akari={name:'朱里',family:'daggers'},whip={guest:{name:'椿',family:'whip',style:'coil'}}
const roster=practiceRoster(()=>hero,async h=>{assert.equal(h,hero);loads++;return akari},async()=>{loads++;return whip})
assert.equal(loads,0)
const silver=roster.resident();assert.equal(silver.avatar,hero);assert.equal(loads,0)
const [a,t]=await Promise.all([roster.load('akari'),roster.load('tsubaki')])
assert.equal(a.avatar,hero);assert.equal(t.avatar,whip);assert(t.actor.freeOnly)
assert.equal(await roster.load('akari'),a);assert.equal(await roster.load('tsubaki'),t);assert.equal(loads,2)
await assert.rejects(roster.load('juzo'));await assert.rejects(roster.load('toString'))
// Out-of-order, cancelled, failed-then-retried loads never replace the active character.
let finishA,finishB,failed=0
const applied=[],late=latestChoice(id=>new Promise(resolve=>{if(id==='a')finishA=resolve;else finishB=resolve}))
const first=late.select('a',v=>applied.push(v),()=>failed++),last=late.select('b',v=>applied.push(v),()=>failed++)
finishB('b');await last;finishA('a');await first;assert.deepEqual(applied,['b'])
const abandoned=late.select('a',v=>applied.push(v),()=>failed++);late.cancel();finishA('a');await abandoned
assert.deepEqual(applied,['b']);assert.equal(failed,0)
let n=0
const retried=practiceRoster(()=>hero,async()=>{if(!n++)throw Error('offline');return akari})
await assert.rejects(retried.load('akari'));assert.equal((await retried.load('akari')).actor,akari);assert.equal(n,2)
const storage=new Map(),normal=newGame('all-cards',storage),challenge=newGame('challenge',storage)
const snapshots=JSON.stringify([...storage]),original=JSON.stringify(normal.state),locked=JSON.stringify(challenge.state)
assert(storage.has(saveSlot('all-cards'))&&storage.has(saveSlot('challenge')))
const family='katana',draft=normal.state.loadouts[family].slice(),session={family,draft,fighter:silver}
assert.throws(()=>practiceRound(challenge.state,session,silver),/击败绯月/)
let round=practiceRound(normal.state,session,silver)
assert.equal(round.avatar,hero);assert.equal(round.actor,null)
round.choose('lotus');round.match('lord_0','repeat',1)
round=practiceRound(normal.state,session,a,round,194)
assert.equal(round.actor,a.actor);assert.equal(round.state.battle.arm,'daggers')
assert.equal(round.state.battle.enemies[0].monsterId,'lord_0');assert.equal(round.startPhase,1)
for(const [key,s] of Object.entries(disciplines).filter(([,v])=>v.family==='daggers')){
  round.choose(key);assert.equal(round.style,key);assert(s.cards.every(c=>round.state.battle.hand.includes(c)))
}
round.choose('twilight');const b=round.state.battle
assert(round.dispatch({type:'play',index:0}).ok);assert(b.heat||b.sun)
round.deal(false);assert(!round.state.loadouts.daggers.some(id=>catalog.cards[id].link))
session.fighter=a
round=practiceRound(normal.state,session,t,round,197);assert.equal(round.actor.name,'椿');assert.equal(round.style,'coil')
const w=round.state.battle;assert.equal(w.arm,'whip');assert.equal(w.heat,0);assert.equal(w.sun||0,0);assert.equal(w.damageDealt,0)
for(const [key,s] of Object.entries(disciplines).filter(([,v])=>v.family==='whip')){
  round.choose(key);assert.deepEqual(Array.from(round.state.battle.hand),Array.from(s.cards))
}
round.choose('oboro');assert.equal(round.state.battle.arm,'whip')
const lastSchool=round.style;session.fighter=t
round=practiceRound(normal.state,session,t,round,201);assert.equal(round.style,lastSchool)
round=practiceRound(normal.state,session,silver,round);assert.equal(round.actor,null);assert.equal(round.state.battle.arm,'katana')
assert.deepEqual(normal.state.loadouts.katana,draft);assert.equal(JSON.stringify(normal.state),original)
assert.equal(JSON.stringify(challenge.state),locked);assert.equal(JSON.stringify([...storage]),snapshots)
console.log('PASS: 3 shipped characters, six restricted guest schools, independent drafts/HP/heat, retry/opponent, stale and failed loads; both fresh save slots unchanged.')
