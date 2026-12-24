import assert from 'node:assert/strict'
export default function({G,battle,cast}){
  const s=battle('spear'),b=s.battle,[foe,other]=b.enemies
  const marks=()=>[foe.spearMarks||0,other.spearMarks||0]
  cast(s,'arts_banner_3',{heat:0});cast(s,'arts_banner_3',{heat:0});assert.deepEqual(marks(),[2,0])
  // Each pulled spear hits for 85% times the number pulled: 2 marks are 2 x 170%.
  const rate=b.scale/100
  let r=cast(s,'arts_relay_9',{heat:60})
  assert.equal(r.follow.length,2);assert.deepEqual(marks(),[0,0])
  assert(Math.abs(r.p.art.strikes[0].power-170*r.p.power/r.p.base)<1e-6)
  foe.spearMarks=6;cast(s,'arts_banner_3',{heat:0});assert.equal(foe.spearMarks,6)
  // 回风: airborne targets take two more spears, and pay double when they go off.
  const air=battle('spear',{foes:1}),a=air.battle.enemies[0]
  cast(air,'weapon_spear',{heat:0});assert(a.airborne);assert.equal(a.spearMarks,3)
  r=cast(air,'arts_gale_9',{heat:70})
  assert.equal(r.follow.length,3)
  assert(Math.abs(r.p.art.strikes[0].power/(r.p.power/r.p.base)-85*3*2)<1e-6)
  // 逐狐: plants on everyone, two at a time after a change of move, and pulls the whole field.
  const fox=battle('spear'),f=fox.battle
  cast(fox,'arts_relay_1',{heat:0});cast(fox,'arts_relay_2',{heat:0})
  assert.deepEqual(f.enemies.map(e=>e.spearMarks),[3,3])
  r=cast(fox,'arts_relay_9',{heat:60})
  assert.equal(r.follow.length,6);assert(f.pulled)
  assert(cast(fox,'arts_relay_8',{heat:40}).p.boosted,'pulling counts as a change of weapon')
  // 旌歌: standards outlive the round, and all else is cleared.
  const flag=battle('spear'),v=flag.battle
  cast(flag,'arts_banner_4',{heat:20});cast(flag,'arts_banner_5',{heat:20})
  r=cast(flag,'arts_banner_1',{heat:0})
  assert.equal(r.follow.length,6);assert.equal(v.banners,3)
  assert(G.endTurn(flag).ok);assert.equal(v.banners,3);assert(v.enemies.every(e=>!e.spearMarks))
}
