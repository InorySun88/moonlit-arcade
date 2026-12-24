import assert from 'node:assert/strict'
export default function({battle,cast,arts}){
  const s=battle('hammer'),b=s.battle
  for(const n of [1,2,3]){
    const r=cast(s,'weapon_hammer',{heat:0})
    assert.equal(b.momentum,n);assert(!r.p.art.heavy)
  }
  // 重击 turns a single blow on everyone at 2.5 times its printed power.
  const plain=b.scale/100,r=cast(s,'weapon_hammer',{heat:0})
  assert.equal(r.p.targetMode,'all');assert.equal(new Set(r.hits.map(h=>h.target)).size,2)
  assert.equal(Math.round(r.p.power),Math.round(r.p.base*plain*2.5));assert.equal(b.momentum,0)
  // A gated blow loads two, and forge vents load one.
  cast(s,'tech_hammer',{heat:40});assert.equal(b.momentum,2)
  cast(s,'arts_forge_4',{heat:40});assert.equal(b.momentum,3)
  assert.equal(cast(s,'arts_forge_3',{heat:40}).p.art.bonus,300)
  // A miss keeps the loaded blow.
  const miss=battle('hammer',{foes:1}),m=miss.battle
  m.momentum=3;m.enemies[0].states.push({id:'evasion',chance:1,remaining:9})
  assert.equal(cast(miss,'weapon_hammer',{heat:0}).hits.length,0);assert.equal(m.momentum,3)
  // 暮钟 needs two and rings twice.
  const bell=battle('hammer',{foes:1}),c=bell.battle
  c.momentum=2
  const ring=cast(bell,'arts_bells_5',{heat:0})
  assert.equal(ring.hits.length,4);assert.equal(ring.p.art.bonus,250);assert.equal(c.momentum,0)
  // 晶脉 holds six crystals; they shoot without being spent, and 碎晶 empties them after the volley.
  const gem=battle('hammer'),g=gem.battle
  g.gems=5
  let hit=cast(gem,'arts_geode_1',{heat:0})
  assert.equal(hit.follow.length,10);assert.equal(g.gems,6)
  g.momentum=3;g.cadence=[]
  hit=cast(gem,'arts_geode_5',{heat:40})
  assert.equal(hit.follow.length,12);assert.equal(g.gems,0)
  assert.equal(arts.cap(g,{family:'hammer',move:{school:'forge'}},'gems',4),4)
}
