import assert from 'node:assert/strict'
export default function({battle,cast}){
  // 时轮: the third move runs twice and gives its heat back.
  const s=battle('special',{foes:1}),b=s.battle
  cast(s,'weapon_special',{heat:0});cast(s,'arts_clock_3');const heat=b.heat
  let r=cast(s,'arts_clock_7')
  assert(r.p.art.over);assert.deepEqual([r.main.length,r.follow.length],[2,2]);assert.equal(b.heat,heat);assert.equal(b.gear,0)
  // An overclocked aid doubles its shield and sand. Six sand sends 永昼 at everyone.
  const t=battle('special'),c=t.battle
  c.gear=2;cast(t,'arts_clock_4',{heat:20})
  assert.equal(c.block,Math.round(t.atk*1.6));assert.equal(c.sand,2)
  c.sand=6;c.cadence=[];r=cast(t,'arts_clock_9',{heat:70})
  assert.equal(r.p.targetMode,'all');assert.equal(c.sand,0)
  // 炼星: an overclocked flask fires all three reactions at once, and every mix heats the turn.
  const e=battle('special'),x=e.battle
  x.gear=2;const hand=()=>x.hand.length
  r=cast(e,'arts_elixir_5',{heat:20})
  assert(r.p.mix.startsWith('三重'));assert(x.block>=e.atk&&x.focus===45&&x.brew===1&&hand()>5)
  x.brew=5;r=cast(e,'arts_elixir_2',{heat:0})
  assert.equal(r.p.art.bonus,75);assert.equal(r.p.targetMode,'all')
  // 万象: every shade is a weapon. Five of them open the finisher to the whole field.
  const p=battle('special'),v=p.battle
  for(const n of [1,2,3,5])cast(p,'arts_prism_'+n,{heat:0})
  assert.equal(v.shades.length,4);v.cadence=[]
  r=cast(p,'arts_prism_9',{heat:75})
  assert.equal(r.p.targetMode,'all');assert.equal(r.p.art.bonus,100);assert.equal(r.p.base,420+160*6)
}
