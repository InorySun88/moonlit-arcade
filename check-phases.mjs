import assert from 'node:assert/strict'

export function checkPhases(G,battle,play,cards,counters){
  const bosses=Object.values(G.getContent().monsters).filter(d=>d.bossRules)
  assert.equal(bosses.length,126)
  assert.equal(new Set(bosses.map(d=>JSON.stringify(d.thresholds.map(t=>t.buff)))).size,bosses.length)
  const hit=(s,n,ctx={})=>G.damageEnemy(s,n,'neutral',{guaranteedHit:true,...ctx})
  const fight=(id='lord_0',key='oboro')=>battle(key,398,1,{type:'战斗',monsters:[{id}]})
  function cross(s,line){
    const b=s.battle,e=b.enemies[0],turn=b.turn
    const at=Math.round(e.maxhp*line)
    b.hp=e.hp=at+1;b.enemyBlock=e.enemyBlock=0
    G.effect(s,{op:'damage',mult:1,hits:3},{source:'player',card:cards.katana_basic,guaranteedHit:true})
    assert(b.hp<at&&b.hp>0)
    assert(G.afterAction(s).forcedTurn)
    assert.equal(b.turn,turn+1)
    assert.equal(e.stage.hp,line)
    assert.equal(e.violet,Math.ceil(e.maxhp/2))
    assert.equal(b.shieldTurn,b.turn)
    assert.equal(e.atb,0)
    assert.equal(G.intent(s).type,'charged')
  }
  for(const d of bosses){
    const s=fight(d.id),b=s.battle,e=b.enemies[0]
    assert.equal(e.maxhp,d.hp*(d.fieldBoss?5:d.trial?6:7))
    assert.equal(new Set(d.thresholds.map(t=>t.title)).size,3)
    s.maxhp=s.hp=10000
    for(const line of [.9,.4,.1]){
      cross(s,line)
      const t=e.stage
      assert(t.bonus&&t.name&&t.power>0&&t.hits>=1&&!t.lock)
      assert.equal(G.enemySpeed(s,e),e.speed*(1+(t.buff.speed||0)/100))
      assert.equal(G.bossDefense(s),Math.round(e.def*(1+(t.buff.def||0)/100)))
      assert.equal(G.enemyAttackStat(e),e.atk*(1+(t.buff.atk||0)/100))
      // The deadline fires before an extra turn or a single tick of cooling.
      b.heat=37;b.heatUsed=16;b.block=4;b.extraTurns=1
      const start=s.hp,expected=G.chargeThreat(s,e),n=b.events.length
      assert(G.endTurn(s).ok)
      const events=b.events.slice(n)
      assert.equal(events.filter(x=>x.charged).length,1)
      assert.equal(events.filter(x=>x.type==='damage'&&x.target==='player').length,t.hits)
      assert(events.findIndex(x=>x.charged)<events.findIndex(x=>x.type==='cooling'))
      assert.equal(start-s.hp,expected-4)
      assert(!e.violet&&!e.shattered&&b.shieldTurn===undefined)
    }
    assert.equal(G.court.limit(b,e),undefined)
    assert.equal(b.events.filter(x=>x.type==='boss-phase').length,3)
    assert.equal(b.events.filter(x=>x.type==='damage'&&x.source==='player').length,9)
  }
  // One decisive hit still kills. A nonlethal hit can queue all three thresholds.
  {
    const s=fight(),b=s.battle
    hit(s,b.maxhp*2)
    G.afterAction(s)
    assert(!s.battle&&!b.events.some(x=>x.type==='boss-phase'))
  }
  {
    const s=fight(),b=s.battle,e=b.enemies[0]
    const rng=G.rng
    try{G.rng=()=>.5;hit(s,e.maxhp*.95+e.def*.5)}finally{G.rng=rng}
    const left=b.hp
    assert(left>0&&left<.1*b.maxhp)
    assert(G.afterAction(s).forcedTurn)
    for(const line of [.9,.4,.1]){
      assert.equal(e.stage.hp,line)
      assert.equal(e.hp,left)
      assert(e.violet>0)
      e.violet=1
      hit(s,1)
      const turn=b.turn
      assert(!G.afterAction(s).forcedTurn)
      assert(e.shattered&&b.turn===turn)
      assert(G.endTurn(s).ok)
      assert(!e.shattered)
    }
    assert(!e.violet&&!e.thresholdQueue.length)
    assert.equal(b.challengeStats.breaks,3)
  }
  {
    const s=fight(),b=s.battle,e=b.enemies[0]
    cross(s,.9)
    const turn=b.turn,initial=b.hp
    e.violet=5
    const fin=Object.values(cards).find(d=>d.move?.finish)
    hit(s,40,{card:fin,weaponHit:true})
    const event=b.events.findLast(v=>v.type==='damage')
    assert.equal(event.violet,5)
    assert.equal(initial-b.hp,event.postDefense-2)
    assert(e.shattered&&!e.violet)
    const normal=structuredClone(s)
    delete normal.battle.enemies[0].shattered
    assert.equal(hit(s,30),Math.round(hit(normal,30)*1.5))
    assert(!G.afterAction(s).forcedTurn&&b.turn===turn)
    assert(G.endTurn(s).ok)
    assert(!b.events.some(v=>v.charged))
  }
  for(const id of counters){
    const s=fight('lord_0',cards[id].move.school),b=s.battle
    cross(s,.9)
    b.heat=48;b.heatUsed=20
    const hp=s.hp
    play(s,id)
    assert(!b.enemies[0].violet&&!b.enemies[0].shattered)
    assert.equal(s.hp,hp)
    assert.equal(b.heat,48)
    assert.equal(b.riposte,cards[id].move.boost)
  }
  console.log('All 378 boss phases, shield deadlines, counters, overflow, vulnerability and lethal hits passed.')
}
