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
  // A single-target pull leaves the other enemy's spears alone, even when standards strike everyone.
  const field=battle('spear'),d=field.battle,[near,far]=d.enemies
  near.spearMarks=3;far.spearMarks=5;d.banners=3
  r=cast(field,'arts_banner_9',{heat:70})
  assert.equal(r.follow.filter(h=>h.target===far.instanceId).length,3)
  assert.deepEqual([near.spearMarks||0,far.spearMarks],[0,5])
  // A dodged target keeps its spears when the blow lands on somebody else.
  near.spearMarks=far.spearMarks=2;far.states.push({id:'evasion',chance:1,remaining:9})
  cast(field,'arts_banner_8',{heat:40});assert.deepEqual([near.spearMarks||0,far.spearMarks],[0,2])
  // 逐狐 compares with the last card of any kind, so a support card between two 赤狐 counts.
  const run=battle('spear'),n=run.battle
  cast(run,'arts_relay_1',{heat:0});cast(run,'arts_relay_4',{heat:20});cast(run,'arts_relay_1',{heat:0})
  assert.deepEqual(n.enemies.map(e=>e.spearMarks),[3,3])
  cast(run,'arts_relay_1',{heat:0});assert.deepEqual(n.enemies.map(e=>e.spearMarks),[4,4])
  // 回风 reads the launch of the card itself: quote, damage and planting agree.
  const lift=battle('spear',{foes:1}),k=lift.battle,up=k.enemies[0]
  r=cast(lift,'weapon_spear',{heat:0});assert.match(r.p.detail,/枪标\+3/);assert.equal(up.spearMarks,3)
  const raw=[]
  for(const air of [false,true]){
    const t=battle('spear',{foes:1}),x=t.battle.enemies[0];x.spearMarks=3;x.airborne=air
    r=cast(t,'arts_gale_8',{heat:40});assert(x.airborne)
    assert(Math.abs(r.p.art.strikes[0].power/(r.p.power/r.p.base)-510)<1e-6);raw.push(r.follow.map(h=>h.raw/(r.p.power/r.p.base)))
  }
  assert(raw[0].every((v,i)=>Math.abs(v-raw[1][i])<1e-6))
}
