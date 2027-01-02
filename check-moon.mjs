import assert from 'node:assert/strict'
import {daggerTools} from './dagger-check-tools.mjs'
export function checkMoon(ctx){
  const {G,arena,cards,names}=daggerTools(ctx),ids=ctx.disciplines.sleight.cards
  assert.deepEqual(Array.from(ids,id=>cards[id].name),['月牙','月门','破闸','月涌','反弦','闻潮','盈袖','月蚀','祭暮','月影·一滴'])
  for(const id of ids){
    const d=cards[id],m=d.move;assert(!m.heat&&m.use>0)
    for(const cold of [false,true]){
      const q=arena([d.name,'双曙'],{heat:60,used:12,sun:100,moon:cold?100:25})
      const p=G.combos.plan(q.s,G.definition(q.s,q.hand[0]),0,m.offering?[q.hand[1]]:undefined)
      assert.equal(p.price.mode,cold?'cool':'vent',d.name);assert.equal(p.price.amount,m.use);assert.equal(p.sun,100)
    }
  }
  for(const [moon,shield,end,used] of [[0,50,70,35],[75,100,70,35],[100,100,45,10]]){
    const q=arena(['月门'],{moon,heat:70,used:10}),{hits}=q.cast(q.hand[0])
    assert.deepEqual([hits.length,q.b.block,!!q.b.physicalBlocks,q.b.heat,q.b.heatUsed],[1,shield,false,end,used])
  }
  {
    const q=arena(['月牙'],{heat:20,used:10,moon:0});assert.match(G.cardReason(q.s,0),/差15%/)
    assert(!G.playCard(q.s,0).ok);assert.deepEqual([q.b.heat,q.b.heatUsed,q.b.moon],[20,10,0])
    q.b.moon=100;q.b.moonTurn=q.b.turn;q.cast(q.hand[0]);assert.deepEqual([q.b.heat,q.b.heatUsed,q.b.sun],[10,10,0])
  }
  for(const [moon,hits] of [[0,3],[30,6],[85,11],[100,11]]){
    const q=arena(['月涌'],{moon,heat:60,used:25}),r=q.cast(q.hand[0]);assert.equal(r.p.hits,hits);assert.equal(r.hits.length,hits)
    assert.deepEqual(r.p.channel.powers,[80,...Array(hits-1).fill(40)]);assert.equal(q.b.sun,0)
  }
  {
    const q=arena(['破闸'],{moon:80,heat:65,used:10}),{p,hits}=q.cast(q.hand[0])
    assert.equal(p.price.mode,'vent');assert.deepEqual(p.channel.powers,[105,26.25,26.25]);assert.equal(hits.length,3)
    assert.deepEqual([q.b.heat,q.b.heatUsed,q.b.moon],[30,30,100])
  }
  {
    const q=arena(['闻潮','月蚀'],{moon:85,heat:80,used:10,sun:25}),[t,e]=q.hand
    const a=q.cast(t);assert.equal(a.hits.length,12);assert(q.b.enemies.every(v=>v.airborne))
    const z=q.cast(e);assert.equal(z.hits.length,1);assert(z.hits[0].slamDamage>0);assert(!q.b.enemies[0].airborne&&q.b.enemies[1].airborne)
    assert.deepEqual([q.b.sun,q.b.moon,q.b.heat,q.b.heatUsed],[25,100,30,25])
  }
  {
    const q=arena(['月影·一滴'],{heat:60,used:10,sun:95,moon:25}),{p,hits}=q.cast(q.hand[0])
    assert.equal(p.channel.copies,1);assert.deepEqual(p.channel.powers,[90,120,120,90]);assert.equal(hits.length,4);assert.deepEqual([q.b.sun,q.b.moon,q.b.heatUsed],[95,35,20])
  }
  {
    const q=arena(['祭暮','双曙'],{heat:30});q.cast(q.hand[0],[q.hand[1]]);assert.deepEqual([q.b.heatUsed,q.b.moon,q.b.sun],[10,35,0])
  }
  {
    const q=arena(['盈袖','月牙','月门'],{heat:40,moon:0}),[s,c,g]=q.hand,raw=JSON.stringify(q.s)
    const prompt=G.combos.plan(q.s,G.definition(q.s,s),0,[]).prompt;assert.deepEqual([...prompt.options],[c,g])
    assert(!G.playCard(q.s,0,[c,c]).ok);assert.equal(JSON.stringify(q.s),raw)
    const {events}=q.cast(s,[c,g]);assert(events.some(e=>e.fizzle));assert.equal(events.filter(e=>e.type==='damage').length,1)
    assert.deepEqual([q.b.moon,q.b.heat,q.b.heatUsed,q.b.block],[40,40,40,0])
  }
  {
    const q=arena(['盈袖','月牙','月门'],{heat:20,used:20,moon:100}),[s,c,g]=q.hand
    const {events}=q.cast(s,[g,c]);assert(!events.some(e=>e.fizzle));assert.equal(events.filter(e=>e.type==='damage').length,2)
    assert.deepEqual([q.b.moon,q.b.heat,q.b.heatUsed,q.b.block],[100,20,20,100])
  }
  // Nested sleeves still ask for each real batch separately. A bad order must not reroll any cards.
  for(const nestedFirst of [true,false]){
    const q=arena(['盈袖','盈袖','月牙','双曙','曜石','月门','闻潮','月涌','祭晨'],{heat:60,moon:100})
    const [outer,nested,crescent,,,gate,tide,surge,offering]=q.hand
    q.b.draw.push(...q.b.hand.splice(5).reverse())
    const prefix=nestedFirst?[nested,crescent]:[crescent,nested]
    const before=JSON.stringify(q.s),preview=path=>G.combos.plan(q.s,G.definition(q.s,outer),0,path)
    assert.deepEqual([...preview([]).prompt.drawn],[gate,tide])
    assert.deepEqual([...preview(prefix).prompt.drawn],[surge,offering])
    assert(!G.playCard(q.s,0,[...prefix,gate,gate]).ok);assert.equal(JSON.stringify(q.s),before)
    const {events}=q.cast(outer,[...prefix,gate,tide])
    assert.deepEqual(events.filter(e=>e.type==='sleeve-end').map(e=>[...e.order]),[[gate,tide],prefix])
    assert.equal(q.b.moon,100)
  }
  {
    // 已开刃的通用上限仍在本回合生效，不能算进反弦的下回合上限。
    const q=arena(['反弦'],{heat:60,moon:40}),d=G.definition(q.s,q.hand[0])
    const next=G.combos.plan(q.s,d,0).heatCap
    q.b.bladeCap=100;q.b.heatCap+=100
    assert.equal(G.combos.plan(q.s,d,0).heatCap,next)
  }
  console.log('月影：十张收费方向、预报价与入场强化、护盾、蓄力砸落、逐段溢出不转槽、盈袖可支付性通过')
}
