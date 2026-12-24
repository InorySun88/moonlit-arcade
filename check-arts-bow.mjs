import assert from 'node:assert/strict'
export default function({battle,cast,cards}){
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
  assert(r.follow.every(h=>h.critical));assert(Math.abs(r.p.art.strikes[0].hunted-r.p.art.strikes[0].power*2.5)<1e-6)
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
  // Tracking belongs to the enemy that is struck, whoever is selected.
  for(const pick of [0,1]){
    const all=battle('bow',{style:'falcon'}),x=all.battle
    all.crit=0;x.hunt=x.enemies[0].instanceId;x.enemyIndex=pick
    r=cast(all,'arts_falcon_8',{heat:45})
    assert.deepEqual(r.main.map(h=>[h.target===x.hunt,h.critical]).sort(),[[false,false],[true,true]])
  }
  // The volley is judged arrow by arrow when it turns: from the tracked enemy, and onto it.
  for(const tracked of [0,1]){
    const turn=battle('bow',{style:'falcon'}),x=turn.battle
    turn.crit=0;x.hunt=x.enemies[tracked].instanceId
    x.arrows=Array(3).fill({id:'arts_falcon_2',power:84});x.enemies[0].hp=x.hp=1
    r=cast(turn,'arts_falcon_4',{heat:20})
    assert.deepEqual(r.follow.map(h=>[h.target===x.hunt,h.critical]),tracked?[[false,false],[true,true],[true,true]]:[[true,true],[false,false],[false,false]])
    const [first,...rest]=r.follow.map(h=>h.raw)
    assert(rest.every(v=>Math.abs(v/first-(tracked?2.5:1/2.5))<1e-6),'2.5 times follows the target too')
  }
  // 逐星 fires by the state of the star, not by the label on the move.
  for(const [id,lit] of [['weapon_bow',true],['weapon_bow',false],['arts_stars_6',true],['arts_stars_6',false]]){
    const t=battle('bow',{style:'stars'}),x=t.battle
    x.star=lit?0:null;x.arrows=Array(2).fill({id:'weapon_bow',power:78})
    r=cast(t,id,{heat:0})
    const own=cards[id].move.school==='stars'
    assert.equal(r.follow.length,own&&lit?4:0,id);assert(r.follow.every(h=>h.critical))
    assert.equal(x.arrows.length,own&&lit?4:3,id)
  }
  // One arrow a card, however many of its hits land, with the whole move's base power.
  const three=battle('bow',{foes:1}),y=three.battle
  cast(three,'arts_stars_6',{heat:0});assert.deepEqual(y.arrows.map(a=>a.power),[111])
}
