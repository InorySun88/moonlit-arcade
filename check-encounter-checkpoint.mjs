// Drive createJourney through shipped field entrances, not a fabricated live
// battle. Independent test groups release bulky chapter maps between modes.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const modes=['challenge','all-cards']
if(!process.argv[2]){
  for(const m of modes)for(const test of ['lesson','guard','legacy','opening']){
    const r=spawnSync(process.execPath,[process.argv[1],m,test],{stdio:'inherit'});if(r.error)throw r.error;if(r.status!==0)process.exit(r.status??1)
  }
  process.exit(0)
}
const [mode,test]=process.argv.slice(2),input=f=>fs.readFileSync('dist/'+f,'utf8')
loadTestRules(input)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js')
const layout=JSON.parse(input('area.json')),world=JSON.parse(input('rules/world-map.json')),slot=saveSlot(mode)
let writes=0,fails=0,unwritable=false,failTerminal=false,bank=new Map()
const memory={getItem:k=>bank.get(k)??null,setItem(k,v){
  assert.equal(k,slot)
  if(unwritable||failTerminal&&JSON.parse(v).receipt?.outcome==='lose'){fails++;throw new DOMException('test quota','QuotaExceededError')}
  bank.set(k,v);writes++
}}
const make=()=>createJourney(world,buildMap(layout),memory,221,mode)
const text=()=>bank.get(slot),data=()=>JSON.parse(text()),feet=t=>({x:t.x,y:t.h??t.y,z:t.z})
const plain=o=>JSON.parse(JSON.stringify(o))
const record=s=>plain([s.rng,s.hp,s.potions,s.gold,s.xp,s.assistReserve,s.materials,s.items,s.souls,s.metrics])
const opening=j=>{const b=j.state.battle;return plain([record(j.state),j.state.openingLesson,b.turn,b.wave,b.fieldInitiative,b.arm,b.hand,b.draw,b.discard,b.assistCharge,b.enemies.map(x=>[x.monsterId,x.instanceId,x.hp,x.atk])])}
const reload=()=>{const n=make();assert(n.saved&&!n.blocked&&!n.incompatible);n.begin();return n}
function challengeFromCheck(snapshot,begin,action){
  const count=writes,n=reload()
  assert(!n.state.battle&&n.encounterReady&&!n.legacyBattle)
  assert.equal(n.prompt(),'重新开始这场战斗')
  assert.deepEqual(n.place,snapshot.place)
  assert.deepEqual(record(n.state),record(snapshot.state))
  assert(n.guardBoundary(n.place.x+.05,n.place.z,n.place))
  assert.match(n.travelReason(0,n.place),/战前/)
  assert(!n.dispatch({type:'endTurn'}).ok)
  assert(n.save(n.place,0));assert.equal(writes,count)
  const ok=n.interact();assert(ok.ok,ok.reason);assert(!n.encounterReady)
  assert.deepEqual(opening(n),begin)
  if(action)action(n)
  return n
}
let j=make(),p={...j.begin({newGame:true,teach:true})};j.enter(p,0)
if(test==='lesson'||test==='legacy'){
  let contact=false,preWrites
  for(let i=0;i<340&&!contact;i++){
    j.map.walk(p,0,-.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(p,0)
    const was=text(),oldRng=j.state.rng,resources=record(j.state)
    unwritable=true
    const r=j.fieldContact(p,0,100+i*.02)
    if(r&&r.ok===false){
      assert.equal(text(),was);assert(!j.state.battle);assert.equal(j.state.rng,oldRng);assert.deepEqual(record(j.state),resources)
      assert.match(j.error,/原档已保留/);contact=true
      // A smaller field flush could fit despite the rejected checkpoint. It
      // must not mask the refusal on this tile, including the title/pagehide.
      unwritable=false;const heldWrites=writes
      assert.equal(j.save(p,0),false);assert.equal(j.save(p,0,true),false)
      assert.equal(writes,heldWrites);assert.equal(text(),was);assert.match(j.error,/原档已保留/)
      const tile=j.map.at(p.x,p.z,p.y),back={...p}
      for(let k=0;k<180&&j.map.at(back.x,back.z,back.y)===tile;k++){
        j.map.walk(back,0,.075,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(back,0)
      }
      assert.notEqual(j.map.at(back.x,back.z,back.y),tile)
      assert(j.save(back,.43));assert(writes>heldWrites);assert(!j.error)
      assert.equal(data().place.yaw,.43);assert(!data().encounterStart&&!data().state.battle)
      for(let k=0;k<200&&Math.abs(back.z-p.z)>.002;k++){
        const dz=p.z-back.z;j.map.walk(back,0,Math.sign(dz)*Math.min(.06,Math.abs(dz)),.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(back,0)
      }
      assert.equal(j.map.at(back.x,back.z,back.y),tile)
      assert(j.save(p,0));preWrites=writes;assert.equal(j.save(p,0,true),undefined);assert.equal(writes,preWrites);
      const result=j.fieldContact(p,0,100+i*.02);assert(result.ok,result.reason)
    }else unwritable=false
  }
  assert(contact,'reached the physical first encounter')
  assert.equal(writes,preWrites+1);const disk=text(),snapshot=data(),start=opening(j)
  // A real 500 ms walk autosave was queued immediately before entry.
  await new Promise(done=>setTimeout(done,620));assert.equal(text(),disk);assert.equal(writes,preWrites+1)
  assert.equal(snapshot.encounterStart.kind,'fixed');assert(!snapshot.state.battle);assert.equal(snapshot.state.openingLesson.phase,'approach')
  assert(j.lessonAdvance('hp',true));assert(j.dispatch({type:'endTurn'}).ok);j.introduceAssist()
  const move=j.assistBeat(0);assert(move);j.finishBeat(move.step)
  const oldState=structuredClone(j.state)
  assert(j.save());assert.equal(text(),disk);assert.equal(writes,preWrites+1)
  j.suspend()
  if(test==='legacy'){
    // A saved v8 mid-turn fixture, created only by the old-format writer in this test.
    // Merge the old uncompressed transient combat fields into the normally packed
    // snapshot (keep its independent room compression dictionary and shrine).
    const packed=plain(snapshot);delete packed.encounterStart
    const {roomExploration,checkpoint,...transient}=oldState
    Object.assign(packed.state,transient);bank.set(slot,JSON.stringify(packed))
    const old=text(),count=writes;j=reload();assert(j.legacyBattle&&j.state.battle&&!j.encounterReady)
    const l=j.state.openingLesson;assert.equal(l.phase,'assist');assert.equal(l.step,move.step)
    const next=j.assistBeat(l.step);assert(next);j.finishBeat(next.step);j.save()
    assert.equal(text(),old);assert.equal(writes,count)
    j=reload();assert.equal(j.state.openingLesson.step,move.step);assert.equal(text(),old)
  }else{
    j=challengeFromCheck(snapshot,start)
    assert(j.lessonAdvance('hp',true));assert(j.dispatch({type:'endTurn'}).ok);j.introduceAssist()
  }
  // Storage fault on the real finishing hit: freeze the exact won receipt in
  // memory; the durable previous checkpoint (or legacy slot) is not overwritten.
  const prior=text(),n=writes;unwritable=true
  while(j.state.battle){const beat=j.assistBeat(j.state.openingLesson.step);assert(beat);if(j.state.battle)j.finishBeat(beat.step)}
  assert(j.pendingSettlement&&j.receipt?.outcome==='win')
  assert.equal(text(),prior);assert.equal(writes,n);assert(!j.retrySettlement())
  const closed=record(j.state),r=plain(j.receipt)
  assert.deepEqual(j.leave(),j.place);assert.deepEqual(record(j.state),closed)
  const last=j.state.openingLesson.pending.step
  for(let k=0;k<3;k++){assert(!j.retrySettlement(last));assert.equal(j.state.openingLesson.phase,'lastHit');assert.equal(text(),prior);assert.deepEqual(record(j.state),closed)}
  j.acknowledgeTerminalPresentation(last);unwritable=false;assert(test==='lesson'?j.retrySettlement():j.retrySettlement(last));assert.equal(writes,n+1);j.finishBeat(last);assert(j.retrySettlement(last));assert.equal(writes,n+1)
  assert.equal(data().state.openingLesson.phase,'farewell');assert(!data().encounterStart&&!data().state.battle);assert.equal(data().receipt.outcome,'win')
  j=reload();assert(!j.legacyBattle&&!j.encounterReady&&j.receipt.outcome==='win')
  assert.deepEqual(record(j.state),closed);assert.deepEqual(plain(j.receipt),r)
}else if(test==='guard'||test==='opening'){
  j.state.chapterOneCleared=true
  assert(j.enter(feet(j.map.curtain.gate.trigger),0).ok&&j.interact().ok)
  assert(j.travel(1,feet(j.area(1).ports[0].cell),0).ok)
  const z=j.map.zones.get(69),tile=z.cells.find(t=>t.cell===j.room(69,1).endCell)
  j.enter(feet(tile),0)
  const guard={...j.guardPose(tile),y:tile.h};j.fieldContact(guard,0,0)
  if(test==='opening'){
    // Normal enemy initiative through physical contact with the authored
    // guard. Fixture starts with 1 HP; don't manufacture a loss or dispatch
    // any card/end-turn that might accidentally perform terminal persistence.
    j.state.hp=1;failTerminal=true;const before=writes
    assert(j.fieldContact(guard,0,3).ok);assert(j.state.gameOver&&!j.state.battle,JSON.stringify([j.state.hp,j.state.battle?.events?.slice(-5)]))
    assert(j.pendingSettlement&&j.receipt.outcome==='lose');assert.equal(writes,before+1);assert.equal(fails,1)
    assert.equal(data().encounterStart.initiative,'enemy');assert.equal(data().state.hp,1)
    const actual=record(j.state),receipt=plain(j.receipt);failTerminal=false;assert(j.retrySettlement());assert(j.retrySettlement());assert.equal(writes,before+2)
    assert(data().state.gameOver&&!data().state.battle&&!data().encounterStart);j=reload();assert.deepEqual(record(j.state),actual);assert.deepEqual(plain(j.receipt),receipt)
    console.log('PASS',mode,'lethal fieldOpening: two writes, no dispatched action, one failed terminal write and exactly one settlement retry');process.exit(0)
  }
  assert(j.fieldContact(guard,0,3).ok);assert.equal(j.state.battle.fieldInitiative,'enemy')
  const disk=text(),snapshot=data(),start=opening(j),n=writes;assert.equal(snapshot.encounterStart.initiative,'enemy')
  assert(!snapshot.state.battle);assert(j.dispatch({type:'endTurn'}).ok)
  assert(j.save());assert.equal(text(),disk);assert.equal(writes,n);j.suspend()
  j=challengeFromCheck(snapshot,start)
  // Do not tune the foe or set anyone's HP. Play at most one legal action
  // per turn and pass with heat, exposing this fresh character to enemy turns.
  unwritable=true
  for(let n=0;n<220&&j.state.battle;n++){
    const b=j.state.battle,i=b.hand.findIndex((id,i)=>!G.cardReason(j.state,i)&&G.definition(j.state,id)?.heat>0)
    if(i>=0)assert(j.dispatch({type:'play',index:i}).ok)
    if(j.state.battle)assert(j.dispatch({type:'endTurn'}).ok)
  }
  assert(j.state.gameOver&&j.receipt?.outcome==='lose'&&j.pendingSettlement,JSON.stringify({gameOver:j.state.gameOver,outcome:j.receipt?.outcome,pending:j.pendingSettlement,error:j.error,turn:j.state.battle?.turn,hp:j.state.hp,enemy:j.state.battle?.monsterId,enemyHp:j.state.battle?.hp,failedWrites:fails}))
  assert(!j.retrySettlement());assert.equal(text(),disk)
  const late=record(j.state),loss=plain(j.receipt),shrine=plain(j.state.checkpoint)
  unwritable=false;const w=writes;assert(j.retrySettlement());assert(j.retrySettlement());assert.equal(writes,w+1)
  assert.equal(data().receipt.outcome,'lose');assert(!data().encounterStart&&!data().state.battle)
  j=reload();assert(!j.encounterReady&&j.state.gameOver);assert.deepEqual(record(j.state),late);assert.deepEqual(plain(j.receipt),loss)
  j.leave();assert(!j.state.gameOver&&!j.receipt);const after=record(j.state),pos=plain(j.place)
  assert.deepEqual(pos,data().checkpoint);assert.deepEqual([j.state.zone,j.state.node],[shrine.zone,shrine.node])
  j=reload();assert(!j.receipt&&!j.state.battle&&!j.state.gameOver);assert.deepEqual(record(j.state),after)
}
assert(fails>0);assert.equal([...bank.keys()].join(','),slot)
console.log('PASS',mode,test,'real battle boundary, recovery and exactly-once terminal. Writes:',writes,'failed writes:',fails)
