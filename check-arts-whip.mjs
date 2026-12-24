import assert from 'node:assert/strict'
export default function({battle,cast}){
  const thorns=e=>e.states.find(x=>x.id==='荆棘')?.stacks||0
  const s=battle('whip',{foes:1}),b=s.battle
  for(const [i,id] of ['weapon_whip','arts_briar_3','weapon_whip','arts_briar_3','weapon_whip','arts_briar_3'].entries()){
    const r=cast(s,id,{heat:0})
    assert.equal(r.follow.length,Math.min(5,i+1));assert.equal(b.cracks,Math.min(5,i+1))
    assert(Math.abs(r.p.art.strikes[0].power-.45*r.p.power)<1e-6)
  }
  assert.equal(thorns(b.enemies[0]),8)
  // Repeating the same move breaks the rhythm.
  assert.equal(cast(s,'arts_briar_3',{heat:0}).follow.length,1)
  // 荆棘: the harvest also cuts every other enemy's thorns.
  const field=battle('whip'),f=field.battle
  cast(field,'tech_whip',{heat:30});cast(field,'arts_briar_6',{heat:0})
  assert(f.enemies.every(e=>thorns(e)>=4))
  const r=cast(field,'arts_briar_7',{heat:0})
  assert.equal(new Set(r.hits.map(h=>h.target)).size,2);assert.equal(thorns(f.enemies[1]),0)
  // 回环 cracks with the last move's full power, up to 500%.
  const coil=battle('whip',{foes:1}),c=coil.battle
  c.lastBase=900
  const q=cast(coil,'arts_coil_1',{heat:0}).p
  assert(Math.abs(q.art.strikes[0].power-1.1*500*q.power/q.base)<1e-6)
  // 惊雷 strikes everyone.
  const bolt=battle('whip');cast(bolt,'arts_storm_1',{heat:0})
  assert.equal(cast(bolt,'arts_storm_3',{heat:0}).follow.length,4)
}
