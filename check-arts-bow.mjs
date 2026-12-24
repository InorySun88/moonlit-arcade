import assert from 'node:assert/strict'
export default function({battle,cast}){
  const s=battle('bow'),b=s.battle
  cast(s,'arts_falcon_2',{heat:0});cast(s,'arts_falcon_2',{heat:0});cast(s,'arts_falcon_2',{heat:0})
  assert.deepEqual(b.arrows.map(a=>a.power),[84,84,84])
  // Three arrows, 30% more for each arrow beyond the first.
  let r=cast(s,'arts_falcon_4',{heat:20})
  assert.equal(r.follow.length,3);assert.equal(b.arrows.length,0)
  assert(Math.abs(r.p.art.strikes[0].power-84*1.6*r.p.scale/100)<1e-6)
  assert(r.events.some(e=>e.type==='card-start'&&e.name==='悬箭 ×3'))
  // 霜隼: the tracked target is always critical and takes 2.5 times the volley.
  cast(s,'arts_falcon_1',{heat:0})
  r=cast(s,'arts_falcon_4',{heat:20})
  assert(r.follow.every(h=>h.critical));assert.equal(r.p.art.strikes[0].crit,true)
  // The volley turns to the next enemy instead of beating a corpse.
  const chase=battle('bow'),c=chase.battle
  c.arrows=Array(4).fill({id:'arts_falcon_2',power:84});c.enemies[0].hp=c.hp=1
  r=cast(chase,'arts_falcon_4',{heat:20})
  assert.deepEqual(r.follow.map(h=>h.target===c.enemies[0].instanceId),[true,false,false,false])
  // 逐星: a ready star rains on everyone and leaves the arrows in the sky.
  const star=battle('bow'),t=star.battle
  t.star=0;t.arrows=[{id:'weapon_bow',power:78}]
  r=cast(star,'arts_stars_7',{heat:0})
  assert.equal(r.follow.length,2);assert(r.follow.every(h=>h.critical));assert.equal(t.arrows.length,3)
  cast(star,'arts_stars_4',{heat:20});assert.equal(t.arrows.length,0)
  // 静水: one great arrow through every enemy, 25% more per arrow.
  const still=battle('bow'),w=still.battle
  w.arrows=Array(8).fill({id:'arts_focus_1',power:100})
  r=cast(still,'arts_focus_4',{heat:20})
  assert.equal(r.follow.length,2);assert(r.follow.every(h=>h.critical))
  assert(Math.abs(r.p.art.strikes[0].power-800*3.1*3)<1e-6)
}
