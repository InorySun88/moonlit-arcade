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
assert.deepEqual(Object.keys(trainees),['yinling','akari','tsubaki','sosuke','yayoi','yae'])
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
assert.throws(()=>practiceRound(challenge.state,session,silver),/击败裂城兽/)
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

// Keep animation batches across later actions, opponent changes, retries and exits.
{
  const {practice}=await import('./dist/practice.js')
  const player=G.newGame(29,'all-cards'),trial=practice(player,'katana')
  trial.choose('mirror');trial.match('lord_0','infinite');trial.deal()
  const live=trial.state.battle,reference=structuredClone(trial.state),all=reference.battle
  const start=live.turn,animation=[]
  function apply(action){
    const at=all.events.length,turn=all.turn
    const expected=G.dispatch(reference,action),got=trial.dispatch(action)
    assert.equal(got.ok,expected.ok)
    if(!got.ok)return
    if(all.turn!==turn)reference.hp=reference.maxhp
    const events=JSON.stringify(all.events.slice(at))
    assert.equal(JSON.stringify(got.events),events)
    if(got.events.length)animation.push([got.events,events])
    assert(live.events.length<=128)
  }
  while(live.turn<start+32){
    const turn=live.turn
    for(let m=0;m<3&&live.turn===turn&&live.hand.length;m++){
      const index=(turn-start+2*m)%live.hand.length
      if(!G.definition(trial.state,live.hand[index]).link)apply({type:'play',index})
    }
    if(live.turn===turn)apply({type:'endTurn'})
    assert(live.turn>turn)
  }
  assert(all.events.length>128)
  const checkReference=()=>{
    // Compare the real-card run before and after the synthetic transport stress.
    assert.equal(JSON.stringify(live.events),JSON.stringify(all.events.slice(-live.events.length)))
    assert.equal(JSON.stringify(trial.state.logs),JSON.stringify(reference.logs))
    assert.equal(JSON.stringify({...live,events:null}),JSON.stringify({...all,events:null}))
  }
  checkReference()
  // Drive a real dispatch past the history limit without depending on card balance.
  // Each marker is harmless, distinguishable, and expires at this endTurn.
  const prefix='roster-batch-',markers=Array.from({length:129},(_,i)=>prefix+i)
  for(const b of [live,all]){
    const queue=b.triggerQueue??=[]
    for(const id of markers)queue.push({action:{op:'state',target:'player',id,duration:1},ctx:{}})
  }
  apply({type:'endTurn'})
  const batch=animation.at(-1)[0]
  assert.deepEqual(Array.from(batch.filter(e=>e.type==='state'&&e.state.startsWith(prefix)),e=>e.state),markers)
  assert.equal(live.events.length,64,'retain exactly the diagnostic tail after a long dispatch')
  assert(!live.states.some(st=>st.id.startsWith(prefix)),'temporary transport markers must expire')
  assert(animation.some(([events])=>events.length>128),'include a single action larger than the retained buffer')
  checkReference()
  trial.match('court_ember','repeat',1)
  assert.notEqual(trial.state.battle,live);assert.equal(trial.opening.type,'boss-phase')
  trial.choose('oboro');assert(trial.state.battle.freePractice)
  trial.dispatch({type:'endTurn'});assert.equal(trial.state.battle.events.length,0)
  const reopened=practice(player,'katana');assert.notEqual(reopened.state,trial.state)
  for(const [events,body] of animation)assert.equal(JSON.stringify(events),body)
}

assert.deepEqual(normal.state.loadouts.katana,draft);assert.equal(JSON.stringify(normal.state),original)
assert.equal(JSON.stringify(challenge.state),locked);assert.equal(JSON.stringify([...storage]),snapshots)
console.log('PASS: 6 roster entries; legacy fighter transitions, six restricted guest schools, independent drafts/HP/heat, retry/opponent, stale and failed loads; both fresh save slots unchanged.')
