import assert from 'node:assert/strict'
import {daggerTools} from './dagger-check-tools.mjs'
export function checkSwarm(ctx){
  const {G,arena,cards,names}=daggerTools(ctx),ids=ctx.disciplines.swarm.cards
  assert.deepEqual(Array.from(ids,id=>cards[id].name),['绯翅','蝶阵','薄翼','破茧','天际','翼展','逐影','归蝶','蝶葬','绯蝶·万灯','映轮'])
  for(const id of ids.slice(0,-1)){
    const d=cards[id],m=d.move;assert(!m.use&&!m.heat&&!m.spendBoth)
    for(const [sun,moon,expired] of [[0,0,false],[100,0,false],[0,100,false],[100,99,false],[99,100,false],[100,100,true]]){
      const q=arena([d.name],{sun,moon,heat:100,used:100});if(expired)q.b.sunTurn=null
      const raw=JSON.stringify(q.s);assert.match(G.cardReason(q.s,0),/日炎和月华/);assert(!G.playCard(q.s,0).ok);assert.equal(JSON.stringify(q.s),raw)
    }
  }
  // Carrying both stamps never substitutes for either full meter.
  for(const id of ids.slice(0,-1)){
    const d=cards[id],day=100,moon=100
    for(const [sun,night] of [[0,0],[day-1,moon],[day,moon-1]]){
      const q=arena([d.name],{sun,moon:night,heat:100,used:100})
      q.b.sunTurn=q.b.moonTurn=q.b.turn
      const snapshot=JSON.stringify(q.s)
      assert.match(G.cardReason(q.s,0),/双槽点数不足/,d.name)
      assert(!G.combos.plan(q.s,G.definition(q.s,q.hand[0]),0).lanterns)
      assert(!G.playCard(q.s,0).ok)
      assert.equal(JSON.stringify(q.s),snapshot,d.name)
    }
  }
  {
    const q=arena(['翼展'],{sun:100,moon:100,heat:100,used:100})
    q.b.sunTurn=q.b.moonTurn=q.b.turn
    const {hits,p}=q.cast(q.hand[0])
    assert.equal(hits.length,10);assert.deepEqual([p.sun,p.moon,q.b.heat,q.b.heatUsed],[100,100,100,100])
    assert(G.combos.sunlit(q.b)&&G.combos.moonlit(q.b))
  }
  {
    const q=arena(['映轮'],{heat:100,used:100}),{hits}=q.cast(q.hand[0])
    assert.deepEqual([hits.length,q.b.heat,q.b.heatUsed,q.b.sun,q.b.moon,q.b.shadowDouble],[0,100,100,25,25,true])
  }
  for(const heat of [0,100])for(const id of ids.slice(0,-1)){
    const d=cards[id],m=d.move
    const q=arena([d.name],{sun:100,moon:100,heat,used:heat});q.b.lastHits={[q.b.enemies[0].instanceId]:30}
    if(m.counter)for(const e of q.b.enemies){
      const t=q.b.monsterData[e.monsterId];(t.demoStats||t).randomSkills=[{id:'attack',name:'试招',power:1,hits:1}];e.atb=1000;delete e.plannedIntent
    }
    const {p,hits,events}=q.cast(q.hand[0])
    assert.deepEqual([p.heat,p.heatUsed,q.b.sun,q.b.moon],[heat,heat,m.counter?0:100,m.counter?0:100],d.name)
    assert.deepEqual([G.combos.sunlit(q.b),G.combos.moonlit(q.b)],Array(2).fill(!m.finish&&!m.counter))
    if(m.finish){
      const order=events.find(e=>e.type==='lanterns').order;assert.equal(order.length,10);assert(order.every(n=>cards[n].family!=='daggers'&&cards[n].move.power))
      assert(events.some(e=>e.type==='damage'&&order.includes(e.skillOrigin)));assert.equal(q.b.arm,'daggers')
    }else{
      assert.equal(hits.length,(m.chase?12:m.hits)*(m.all?2:1),d.name)
      if(m.thinWing){
        assert.equal(hits.length,6);assert(hits.every(h=>h.critical))
        assert(!m.counter&&d.guaranteedHit&&d.targetSide==='enemy')
        assert(!events.some(e=>e.type==='stance-start'||e.type==='counter-turn'||e.type==='enemy-windup'))
      }
      if(m.drain){assert(hits.every(h=>h.critical));assert.equal(q.s.hp,500+hits.reduce((n,h)=>n+Math.round(h.hp*.2),0))}
      if(m.ramp)assert.deepEqual(hits.map(h=>Math.round(h.raw)),heat?[150,180,210,240]:[125,150,175,200])
      if(m.scatter)hits.forEach((h,i)=>assert.equal(h.critical,!!i&&h.target!==hits[i-1].target))
    }
  }
  {
    const q=arena(['破茧'],{sun:100,moon:100,heat:40});q.b.enemies[0].violet=150;q.b.enemies[0].stage={id:'test',buff:{}}
    const {hits}=q.cast(q.hand[0]);assert.equal(hits[0].violet,150);assert(hits.slice(1).every(h=>h.critical))
  }
  {
    const q=arena(['蝶葬'],{sun:100,moon:100,heat:40});q.b.enemies[0].hp=q.b.hp=1
    const {hits}=q.cast(q.hand[0]);assert.equal(hits.length,10);assert(hits.slice(1).every(h=>h.overkill&&!h.hp&&!h.final));assert.equal(hits[0].raw,290);assert(q.b.hand.includes(q.hand[0]));assert(!G.combos.reason(q.s,cards[names['蝶葬']]))
  }
  {
    const q=arena(['绯蝶·万灯','绯翅','映轮'],{sun:100,moon:100,heat:0})
    const [finish,next,aux]=q.hand,{events}=q.cast(finish)
    assert.equal(events.find(e=>e.type==='lanterns').order.length,10)
    assert.deepEqual([q.b.sun,q.b.moon,!!q.b.butterflyChain,G.combos.sunlit(q.b),G.combos.moonlit(q.b)],[100,100,true,false,false])
    const frozen=JSON.stringify(q.s)
    assert.match(G.cardReason(q.s,q.b.hand.indexOf(next)),/日炎和月华/)
    assert(!G.dispatch(q.s,{type:'play',index:q.b.hand.indexOf(next)}).ok)
    assert.equal(JSON.stringify(q.s),frozen)
    q.cast(aux);assert.deepEqual([q.b.sun,q.b.moon,!!q.b.butterflyChain],[25,25,false])
  }
  {
    const q=arena(['归蝶','双曙','月牙'],{sun:100,moon:100});const [c,...returned]=q.hand
    q.b.hand=[c];q.b.discard.push(...returned);q.b.spent.push(...returned)
    const {events}=q.cast(c);assert.deepEqual(events.filter(e=>e.type==='card-recovered').map(e=>e.id).sort(),returned.sort())
    for(const id of returned)assert(q.b.hand.includes(id)&&!q.b.discard.includes(id)&&!q.b.spent.includes(id))
  }
  // The old paid counter explicitly passed guaranteedHit:true. Retain that
  // property of 薄翼 itself, not an evade bypass for ordinary butterfly cards.
  {
    const q=arena(['绯翅','薄翼'],{sun:100,moon:100,heat:100,used:100})
    q.b.enemies[0].states.push({id:'evasion',chance:1,remaining:9})
    const before=q.b.enemies[0].hp,{hits,events}=q.cast(q.hand[0])
    assert.equal(hits.length,0);assert.equal(q.b.enemies[0].hp,before)
    assert.equal(events.filter(e=>e.type==='evade'&&e.target===q.b.enemies[0].instanceId).length,4)
    const thin=q.cast(q.hand[1]);assert.equal(thin.hits.length,6)
    assert(thin.hits.every(h=>h.critical&&h.target===q.b.enemies[0].instanceId))
    assert(!thin.events.some(e=>e.type==='evade'))
  }
  // Both campaign modes: earned deck, physically drawn IDs, selected enemy, no heat
  // or guard state change. An old held guard is not a new active card payment.
  const seq=['绯翅','薄翼','破茧'],origins=seq.map(n=>names[n])
  function challenge(){
    const A=G.arsenal,s=G.newGame(71,A.chapter.mode),type=G.getContent().arsenal.groups.daggers[0]
    s.bosses[A.chapter.boss]=true;A.chapter.win(s);s.zone=1
    const gear=G.makeGear(s,1,'weapon','common',type,G.gearTemplate(1,'weapon',type).id)
    s.lv=gear.levelRequired;G.giveGear(s,gear);assert(A.arm(s,'daggers').ok)
    const deck=s.loadouts.daggers.slice()
    for(const id of origins)if(!deck.includes(id)){
      if(!s.souls.red[id])assert(G.grantCard(s,id).ok)
      const i=deck.findIndex(k=>!origins.includes(k)&&!cards[k].link)
      assert(i>=0);deck[i]=id
    }
    assert(G.dispatch(s,{type:'weaponDeck',family:'daggers',cards:deck}).ok);A.unlock(s)
    assert(G.startBattle(s,{zone:0,node:16,type:'战斗',monsters:['court_bull','court_drake']}).ok)
    const b=s.battle;b.draw.push(...b.hand.splice(0))
    const hand=origins.map(id=>A.seek(s,d=>d.origin===id));assert(hand.every(Boolean))
    return {s,b,hand}
  }
  for(const mode of ['all-cards','challenge']){
    const {s,b,hand}=mode==='challenge'?challenge():arena(seq,{sun:100,moon:100,heat:100,used:100})
    assert(G.selectEnemy(s,1).ok)
    for(const e of b.enemies){e.hp=e.maxhp=100000;e.atb=1000}
    Object.assign(b,{sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn,heat:100,heatUsed:100})
    const target=b.enemies[1].instanceId,turn=b.turn
    // A v3 legacy printed physical face must be refreshed
    // without replacing physical ids, deck contents or an already-paid guard.
    const snap=structuredClone(s),old=snap.battle,uid=hand[1],face=old.cardData[uid],legacy={...face,
      move:{heat:0,counter:115,boost:0,metric:'dodge',all:false,hits:6,school:'swarm'},mult:0,targetSide:'self',tags:['counter'],guaranteedHit:false,desc:'旧反击'}
    old.daggerCycle=3;old.cardData[uid]=legacy;old.wingGuard={card:structuredClone(legacy),hits:6,mult:1.15}
    const before=[JSON.stringify(old.hand),JSON.stringify(old.wingGuard)]
    const live=G.migrate(snap),now=G.definition(live,uid)
    assert.deepEqual([JSON.stringify(live.battle.hand),JSON.stringify(live.battle.wingGuard)],before)
    assert(now.move.thinWing&&!now.move.counter&&now.guaranteedHit&&now.targetSide==='enemy'&&now.mult===1.15)
    assert.deepEqual(Array.from(now.tags),['attack','physical'])
    for(const [k,id] of hand.entries()){
      const i=b.hand.indexOf(id),from=b.events.length
      assert(i>=0);const r=G.dispatch(s,{type:'play',index:i});assert(r.ok,r.reason)
      const events=b.events.slice(from),hits=events.filter(e=>e.type==='damage'&&e.source==='player')
      assert.equal(hits.length,k===0?4:6);assert(hits.every(h=>h.target===target));if(k===1)assert(hits.every(h=>h.critical))
      assert(!r.forcedTurn&&!b.wingGuard&&!b.isshin&&!b.awaitingCounter&&!events.some(e=>e.type==='enemy-windup'||e.type==='counter-turn'||e.type==='stance-start'))
      assert.deepEqual([b.heat,b.heatUsed,b.sun,b.moon,b.turn,!!b.butterflyChain,G.combos.sunlit(b),G.combos.moonlit(b)],[100,100,100,100,turn,true,true,true])
    }
    assert.equal(b.enemies[0].hp,100000)
    ctx.verifyPiles(s)
  }
  console.log('绯蝶：十张双满启动及无费用连发、薄翼六段主动必中必暴、双模式续连、紫盾与回收、万灯借牌、自由辅助均通过')
}
