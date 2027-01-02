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
      if(m.counter)assert(hits.every(h=>h.critical)&&events.some(e=>e.type==='evade'))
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
  console.log('绯蝶：十张双满启动及无费用连发、紫盾反击与回收、万灯借牌、自由辅助均通过')
}
