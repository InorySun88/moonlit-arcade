import assert from 'node:assert/strict'

// Exercise the normal walk/field/weapon/Continue paths. Set only the obsolete
// ordinary encounter record when testing an older save; never award our receipt.
export function checkAvenueGuard({G,make,newMemory,enterCity,pos}){
  const event='avenue_158_guard',foe='mob_1_6'
  const credits=s=>[s.bosses['1:44'],s.bosses['0:26'],s.regionMarks.key_moon,s.chapterOneCleared,
    s.demoComplete,s.relics.includes('月影钥匙'),s.bossCopies.boss_lord_0,s.fragments.lord_0,
    s.grayUnlockedSlots,s.permanent.stealUnlocked,JSON.stringify(s.regionMarks)]
  const finish=(j,lose=false)=>{
    for(let i=0;j.state.battle&&i<300;i++){
      let action={type:lose?'endTurn':'auto'}
      if(lose&&j.state.battle.heat<30){const k=j.state.battle.hand.findIndex((id,n)=>!G.cardReason(j.state,n)&&G.definition(j.state,id)?.heat>0);if(k>=0)action={type:'play',index:k}}
      assert(j.dispatch(action).ok)
    }
    assert.equal(j.receipt?.outcome,lose?'lose':'win')
  }
  const store=newMemory(),j=make(store,'all-cards');enterCity(j)
  const room=j.map.zones.get(158),tile=c=>room.cells.find(t=>t.cell===c),center=tile(5),p=pos(tile(4)),s=j.state
  // This guard-only fixture models an old visit to the pre-existing room.
  // Its ordinary-clear and false-win negative tests remain unchanged; the
  // new integrated route separately proves arrival through the new door.
  s.roomExploration.chapterTwoSealRoute.legacy158=true
  const base=credits(s)
  const collateral=j.map.zones.get(7).cells[0];j.enter(pos(collateral),0)
  assert(G.startBattle(s,{zone:1,node:7,fieldCell:collateral.cell,type:'战斗',roaming:true,monsters:[{id:foe}],waves:[]}).ok)
  finish(j);assert(!s.roomExploration.avenue158GuardDefeated);assert(!s.worldState.receipts[event]);j.leave()
  j.enter(pos(j.map.zones.get(9).cells.find(t=>t.cell===4)),0);assert(j.interact().rest);j.enter(p,0)
  // Same opponent in an unrelated ordinary fight is not this sentinel. This
  // uses the real combat/death/loot pipeline, deliberately at the same room.
  assert(G.startBattle(s,{zone:1,node:158,fieldCell:4,type:'战斗',roaming:true,monsters:[{id:foe}],waves:[]}).ok)
  finish(j);assert(!s.roomExploration.avenue158GuardDefeated);assert(!s.worldState.receipts[event]);j.leave();j.enter(p,0)
  s.cleared['1:158']=true;j.record().events[5]={kind:'encounter',status:'done',position:5,monsters:[{id:'mob_1_0'}]}
  j.record().visited[5]=true
  assert.equal(j.patrol(1,room),center);assert.equal(j.sentryId(center),foe)
  assert(j.enter(pos(tile(1)),0).ok);assert(!s.roomExploration.avenue158GuardDefeated) // can back away
  assert(j.enter(p,0).ok);assert(j.save(p,0))
  const walk=(j,p,center)=>{
    for(let i=0;i<80&&!j.state.battle;i++){
      const dx=center.x-p.x,dz=center.z-p.z,f=Math.min(1,.15/(Math.hypot(dx,dz)||1))
      j.map.walk(p,dx*f,dz*f,.29,j.guardBoundary);const r=j.enter(p,.3);assert(r?.ok!==false,r?.reason)
    }
    const b=j.state.battle;assert.equal(b?.worldEventId,event);assert.equal(b.encounterContext.fieldCell,5)
    assert.equal(b.roomKind,'elite');assert.equal(b.roomBossId,null);assert.equal(b.enemies.length,1)
    assert.equal(b.enemies[0].monsterId,foe);assert.equal(b.enemies[0].name,'紫钩守军长');assert.equal(b.enemies[0].rewardKind,'elite')
    assert.equal(j.state.worldState.receipts[event].status,'pending');assert(!j.state.roomExploration.avenue158GuardDefeated)
  }
  walk(j,p,center);assert(!G.victory(s).victory);assert(!s.roomExploration.avenue158GuardDefeated)
  const pending={...store},lost=make({...pending},'all-cards');lost.begin();assert(lost.encounterReady&&!lost.state.battle);assert(lost.interact().ok);finish(lost,true)
  assert(!lost.state.roomExploration.avenue158GuardDefeated);lost.leave();assert(!lost.state.roomExploration.avenue158GuardDefeated);lost.suspend()
  const replayStore={...pending},run=make(replayStore,'all-cards');run.begin();assert(run.encounterReady&&!run.state.battle);assert(run.interact().ok);assert.equal(run.state.battle.worldEventId,event)
  assert(!run.state.roomExploration.avenue158GuardDefeated);assert.equal(run.state.worldState.receipts[event].status,'pending')
  finish(run);const w=run.state;assert.equal(w.roomExploration.avenue158GuardDefeated,true);assert.equal(w.worldState.receipts[event].status,'done')
  assert(run.receipt.xp>0&&run.receipt.gold>0);assert.deepEqual(credits(w),base)
  assert.equal(run.patrol(1,run.map.zones.get(158)),undefined)
  const once=[w.metrics.kills,w.bestiary[foe].kills,w.roomWins['1:158'],w.gold,w.xp],at=run.leave();run.enter(at,0);assert(run.save(at,0));run.suspend()
  const done=make(replayStore,'all-cards'),back=done.begin();done.enter(back,0);done.enter(pos(tile(4)),0);done.enter(pos(center),0)
  assert(!done.state.battle);assert.equal(done.state.roomExploration.avenue158GuardDefeated,true);assert.equal(done.state.worldState.receipts[event].status,'done')
  const q=done.state;assert.deepEqual([q.metrics.kills,q.bestiary[foe].kills,q.roomWins['1:158'],q.gold,q.xp],once);assert.deepEqual(credits(q),base)
  done.suspend();j.suspend()
  console.log('Avenue 158: real centre contact, legacy clear, same foe roaming, loss, Continue, unique victory and no duplicate/chapter rewards.')
}
