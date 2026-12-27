import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {mirrorParty} from './dist/mirror-actors.js'
export function checkBlade({G,battle,play,index,verifyPiles}){
  const data=G.getContent().cards
  const rank=(b,n,g=0)=>Object.assign(b,{bookRank:n,bookGauge:g})
  const card=(s,id)=>G.definition(s,s.battle.hand[index(s,id)])
  const clean=s=>s.battle.hand.forEach(uid=>assert(!G.definition(s,uid).aspect))
  // No accidental independent pricing; using/previewing an invalid physical card
  // must preserve both heat counters, HP, hands, RNG, rank and gauge.
  for(const [stage,next] of [[0,1],[1,2],[2,3],[3,3]]){
    const s=battle('oboro'),b=s.battle,id='katana_retreat',d=card(s,id)
    b.draw.push(...b.hand.filter(uid=>G.definition(s,uid).move?.pursuit))
    b.hand=b.hand.filter(uid=>!G.definition(s,uid).move?.pursuit)
    b.bookRank=stage;b.bookGauge=[100,100,150,200][stage];b.heat=72;b.heatUsed=60;b.heatCap=200;b.swaps=1
    let before=JSON.stringify(s)
    assert.match(G.cardReason(s,b.hand.indexOf(d.id)),/排热/)
    assert(!G.playCard(s,b.hand.indexOf(d.id)).ok);assert.equal(JSON.stringify(s),before)
    b.heatUsed=45;before=JSON.stringify(s)
    const p=G.combos.plan(s,d,b.hand.indexOf(d.id))
    assert(p.blade.open);assert.equal(p.blade.rank,next)
    assert.equal(JSON.stringify(s),before)
    play(s,id)
    assert.deepEqual([b.bookRank,b.bookGauge,b.heat,b.heatUsed,b.heatCap,b.bladeCap,b.refined],[next,25,0,0,200+[0,100,150,200][next],[0,100,150,200][next],1])
    assert.equal(b.events.filter(e=>e.type==='blade-open').length,1)
    b.sparring='infinite';assert(G.endTurn(s).ok)
    assert.deepEqual([b.bookRank,b.bookGauge,b.heatCap,b.bladeCap,b.refined],[next,25,100,0,0])
    verifyPiles(s)
  }
  {
    const s=battle('mirror'),b=s.battle;G.mirror.summon(s)
    rank(b,0,75);b.heat=70
    const id='katana_mirror_split',from=b.events.length
    play(s,id)
    assert(!b.events.slice(from).some(e=>e.type==='blade-open'))
    assert.deepEqual([b.bookRank,b.bookGauge,b.heat,b.heatUsed],[0,100,70,25])
    play(s,id)
    assert.deepEqual([b.bookRank,b.heat,b.heatUsed,b.heatCap],[1,0,0,200])
    const hits=b.events.filter(e=>e.type==='damage'&&e.skillOrigin===id)
    assert.equal(hits.filter(h=>h.shadow).length,12)
    assert.equal(b.bookGauge,25,'same card uses the new stage; mirror hits cannot recharge')
  }
  for(const protection of ['dodge','guard','violet','partial','airborne']){
    const s=battle('mirror'),b=s.battle,e=b.enemies[0]
    b.sparring='infinite'
    if(protection==='dodge')e.states.push({id:'evasion',chance:1,remaining:1})
    if(protection==='guard')e.enemyBlock=b.enemyBlock=1e6
    if(protection==='violet'){e.violet=1e6;e.stage={id:'test_ward',buff:{atk:0,def:0}}}
    if(protection==='partial')e.enemyBlock=b.enemyBlock=1
    if(protection==='airborne')e.airborne=true
    const d=card(s,'katana_mirror_reflect'),ctx={source:'player',card:d,weaponHit:true}
    G.damageEnemy(s,500,'physical',ctx)
    assert.equal(b.bookGauge,0,protection+' is damage, not a card activation')
    const prior=b.bookGauge
    for(const extra of [{shadow:'image'},{borrowed:true},{dot:true},{clone:{}},{source:'equipment'}])
      G.damageEnemy(s,200,'physical',{...ctx,...extra})
    assert.equal(b.bookGauge,prior)
  }
  for(const n of [0,1,2,3])for(const prior of [0,4,13]){
    const s=battle('oboro'),b=s.battle;b.bookRank=n;b.oboroStacks=Math.min(10,prior);b.cardsPlayed=99;b.sparring='infinite'
    const id='katana_basic',d=card(s,id),before=JSON.stringify(s)
    const p=G.combos.plan(s,d,b.hand.indexOf(d.id));assert.equal(JSON.stringify(s),before)
    assert.equal(p.blade.bonus,Math.min(10,prior+1)*n*12)
    play(s,id)
    const h=b.events.find(e=>e.type==='damage'&&e.skillId===d.id)
    assert(Math.abs(h.raw-s.atk*.78*(1+p.blade.bonus/100)*(1+s.card))<1e-7)
  }
  for(const n of [1,2,3])for(const health of [301,300,299]){
    const s=battle('lotus'),b=s.battle;b.bookRank=n;b.sparring='infinite'
    s.maxhp=1000;s.hp=health;b.block=500
    const id='katana_lotus_graft',d=card(s,id),p=G.combos.plan(s,d,b.hand.indexOf(d.id))
    assert.equal(p.blade.bonus,125*n)
    assert.equal(p.blade.hpFee,health>300?40*n:0)
    play(s,id)
    const hits=b.events.filter(e=>e.type==='damage'&&e.skillId===d.id)
    assert.equal(hits.length,1)
    assert(Math.abs(hits[0].raw-s.atk*.81*(1+1.25*n)*(1+s.card))<1e-7)
    assert.equal(b.block,500,'native HP fees bypass shields')
    assert.equal(s.hp,health+(health>300?-40*n:Math.round(hits[0].hp*.2*n)))
    assert.equal(b.events.filter(e=>e.type==='life-cost').length,Number(health>300))
    assert.equal(b.events.filter(e=>e.type==='heal'&&e.amount>0).length,Number(health<=300))
  }
  {
    // Exactly 30% stays in the absorption branch even when hit one heals above
    // the boundary. Violet absorption is never life damage.
    const s=battle('lotus'),b=s.battle,e=b.enemies[0];b.bookRank=2;s.maxhp=1000;s.hp=300
    s.atk=200;b.sparring='infinite';b.heat=45;b.draw.push(...b.hand.splice(0));for(const id of b.draw.splice(0,3)){b.discard.push(id);b.spent.push(id)}
    play(s,'katana_lotus_link')
    const hits=b.events.filter(e=>e.type==='damage'&&e.skillOrigin==='katana_lotus_link')
    assert.equal(hits.length,3);assert.equal(s.hp,300+hits.reduce((v,h)=>v+Math.round(h.hp*.4),0))
    assert(!b.events.some(e=>e.type==='life-cost'))
    s.hp=300;e.violet=1e6;e.stage={id:'test_ward',buff:{atk:0,def:0}};play(s,'katana_lotus_graft');assert.equal(s.hp,300)
  }
  for(const n of [0,1,2,3]){
    const s=battle('mirror'),b=s.battle;rank(b,n);b.sparring='infinite'
    G.mirror.summon(s);b.heat=25
    const id='katana_mirror_split';play(s,id)
    const hits=b.events.filter(e=>e.type==='damage'&&e.skillOrigin===id),main=hits.filter(e=>!e.shadow),images=hits.filter(e=>e.shadow)
    assert.equal(main.length,2);assert.equal(images.length,Math.min(5,n+2)*main.length)
    for(const h of main)assert(images.filter(e=>e.hit===h.hit).every(e=>e.hp===Math.round(h.final*.8)))
    assert.equal(b.bookGauge,25);assert.equal(b.cardsPlayed,1)
    assert.equal(b.clones.length,Math.min(5,n+2),'earned images persist through this turn')
    const start=b.events.length;play(s,'katana_mirror_reflect')
    assert(!b.events.slice(start).some(e=>e.type==='mirror-repeat'||e.skillOrigin===id))
  }
  {
    const s=battle('oboro'),b=s.battle
    rank(b,3,75);play(s,'link_random_cold')
    assert.deepEqual([b.bookRank,b.bookGauge],[0,0])
    const d=card(s,G.arsenal.mixed[b.arm].find(id=>data[id].move?.power))
    G.damageEnemy(s,100,'physical',{source:'player',card:d,weaponHit:true})
    assert.equal(b.bookGauge,0);clean(s)
  }
  {
    const s=battle('mirror'),b=s.battle
    rank(b,2,75);b.heat=84;b.heatUsed=10
    const order=JSON.stringify([b.hand,b.draw,b.discard,b.excluded]),uid=b.hand.find(id=>G.definition(s,id).move)
    const load=s=>G.migrate(JSON.parse(JSON.stringify(s)))
    const stable=load(s).battle
    assert.deepEqual([stable.bookRank,stable.bookGauge,stable.heat,stable.heatUsed],[2,75,84,10])
    delete b.mirrorBookVersion;delete b.bladeVersion;delete b.bookRank;delete b.bookGauge
    b.cardData[uid].desc='obsolete';b.mirrorLast={card:b.cardData[uid]}
    const restored=load(s),old=restored.battle
    assert.deepEqual([old.bookRank,old.bookGauge,old.heat,old.heatUsed],[0,0,84,10])
    assert.match(old.cardData[uid].desc,/气刃/);assert(!old.mirrorLast)
    assert.equal(JSON.stringify([old.hand,old.draw,old.discard,old.excluded]),order)
    verifyPiles(restored);verifyPiles(load(restored))
  }
  {
    // Three resident technique mirrors plus three red-stage images must all
    // occupy distinct finite world positions, including actors not in sync.
    const scene=new T.Scene(),root=new T.Group(),hero={root,combat(){}},blade={family:'katana'}
    const party=mirrorParty(scene,hero,blade),ids=['resident1','resident2','resident3','spirit1','spirit2','spirit3']
    party.set(ids)
    for(const sync of [ids,ids.slice(3)]){
      party.draw(1,.4,{sync,span:1},0,false,false,{feet:{forward:.2}})
      assert.equal(scene.children.length,6)
      const points=scene.children.map(o=>[o.position.x,o.position.z].join(','))
      assert.equal(new Set(points).size,6)
      for(const obj of scene.children)assert([...obj.position.toArray(),...obj.quaternion.toArray()].every(Number.isFinite))
    }
    party.set(ids.slice(0,3));assert.deepEqual(scene.children.map(o=>o.name),ids.slice(0,3))
    party.clear();assert.equal(scene.children.length,0)
  }
  console.log('Katana: four ranks, fee ordering, activation-only shared gauge, per-card scaling, 30% split, synchronous mirrors, swaps and saves passed.')
}
