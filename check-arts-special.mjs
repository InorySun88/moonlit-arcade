import assert from 'node:assert/strict'
export default function({G,battle,cast,give,quote,arts}){
  // 时轮: the third move runs twice and gives its heat back.
  const s=battle('special',{foes:1}),b=s.battle
  cast(s,'weapon_special',{heat:0});cast(s,'arts_clock_3');const heat=b.heat
  let r=cast(s,'arts_clock_7')
  assert(r.p.art.over);assert.deepEqual([r.main.length,r.follow.length],[2,2]);assert.equal(b.heat,heat);assert.equal(b.gear,0)
  // Real hands: the detail must match the amount still spent AFTER the clock's refund,
  // including a partial balance from a previous card and the regular unrefunded aids.
  for(const [seed,sequence,refund,spent,next] of [
    [1,['刻痕','时差','怀表'],true,0,'秘械·回流'],
    [2,['秒针','时差','摆钟'],true,0,'秘械·回流'],
    [2,['秒针','时差','摆钟','时差','怀表','怀表'],true,20,'秘械·回流'],
    [2,['秒针','时差','时差','秘械·点火','怀表','摆钟'],true,20,'秘械·回流'],
    [1,['刻痕','时差','秘械·回流','刻痕','怀表'],false,20,'沙海'],
    [2,['秒针','时差','时差','秘械·回流','时差','秘械·点火','摆钟'],false,10,'时轮·永昼']
  ]){
    const live=G.newGame(seed,'all-cards')
    assert(G.dispatch(live,{type:'armWeapon',family:'special'}).ok)
    assert(G.dispatch(live,{type:'katanaPreset',family:'special',key:'clock'}).ok)
    assert(G.startBattle(live,{zone:0,node:43,type:'主Boss'}).ok)
    const z=live.battle,held=name=>{
      const i=z.hand.findIndex((id,i)=>G.definition(live,id).name===name&&!G.cardReason(live,i))
      assert(i>=0,name+' must be legally dealt and playable');return i
    }
    for(const name of sequence.slice(0,-1))assert(G.playCard(live,held(name)).ok)
    const i=held(sequence.at(-1)),p=quote(live,z.hand[i]),before=[z.heat,z.heatUsed]
    assert.equal(p.art.refund,refund)
    assert(G.playCard(live,i).ok)
    assert.equal(z.heatUsed,spent)
    assert.equal(z.heat,before[0]);if(refund)assert.equal(z.heatUsed,before[1])
    const strong=4*Math.floor(spent/10),finish=2*strong
    assert(p.detail.includes('排热后强攻+'+strong+'% · 终结+'+finish+'%'),p.detail)
    const uid=z.hand[held(next)]
    assert.equal(quote(live,uid).bonus,G.definition(live,uid).move.finish?finish:strong)
  }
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
  // Overclocked finishers repeat every hit at its own strength, and 时轮 takes no heat for it.
  for(const [id,school] of [['arts_clock_9','clock'],['arts_elixir_9','elixir']]){
    const f=battle('special',{foes:1,style:school}),z=f.battle
    Object.assign(z,{gear:2,heat:69,heatUsed:school==='elixir'?0:20,tint:null})
    const used=z.heatUsed
    r=cast(f,id)
    assert(r.p.art.over);assert(r.main.length>1);assert.equal(r.follow.length,r.main.length)
    for(const run of [r.main,r.follow])run.forEach((h,i)=>assert(Math.abs(h.raw/r.main[0].raw-(i?.25:1))<1e-6,id+' hit '+i))
    if(school==='clock'){
      assert.deepEqual([r.p.heat,z.heat,z.heatUsed],[69,69,used]);assert(!r.p.overheat)
      assert(cast(f,'weapon_special').main.length,'the turn goes on')
    }else assert(z.heatUsed>used)
  }
  // A real opening puts the held channel just below a quarter-point rounding boundary.
  // An identical replay must show the same percentage, rounded only after the per-hit split.
  {
    const live=G.newGame(1,'all-cards')
    assert(G.dispatch(live,{type:'armWeapon',family:'special'}).ok)
    assert(G.dispatch(live,{type:'katanaPreset',family:'special',key:'clock'}).ok)
    assert(G.startBattle(live,{zone:0,node:43,type:'主Boss'}).ok)
    for(const id of ['arts_clock_3','arts_clock_6','arts_clock_3','tech_special','arts_clock_8','arts_clock_9']){
      const b=live.battle,i=b.hand.findIndex(uid=>G.definition(live,uid).origin===id)
      assert(i>=0&&!G.cardReason(live,i),id+' must be legally dealt')
      const p=quote(live,b.hand[i]),at=b.events.length,atk=G.actorAtk(live)
      assert(G.playCard(live,i).ok)
      if(id!=='arts_clock_9')continue
      assert(p.art.over&&p.channel&&!p.channel.full&&p.hits===2)
      const faces=p.note.split('＋').map(part=>Array.from(part.matchAll(/(\d+)%/g),m=>Number(m[1])))
      const impacts=b.events.slice(at).filter(e=>e.type==='damage')
      for(const [k,follow] of [false,true].entries()){
        const actual=impacts.filter(e=>!!e.follow===follow).map(e=>Math.round(100*e.raw/atk))
        assert.deepEqual(faces[k],actual,'round each actual channel hit once, including its replay')
      }
    }
  }
  // 拟形 counts eight at most: number, bonus, status line, repeats and a reloaded fight.
  let deep=battle('special',{style:'prism'}),g=deep.battle
  g.shades=[2,3,4,5,6,7,8].map(n=>'arts_prism_'+n)
  const eighth=quote(deep,give(deep,'arts_prism_1')).art;assert.equal(eighth.bonus,160)
  cast(deep,'arts_prism_1',{heat:0});assert.equal(g.shades.length,8);assert.match(arts.readout(g),/拟形 8$/)
  for(const id of ['arts_prism_9','arts_prism_1'])for(const over of [false,true]){
    g=deep.battle;g.gear=over?2:0;g.heat=70
    const uid=give(deep,id);deep=structuredClone(deep);g=deep.battle
    assert.equal(quote(deep,uid).art.bonus,over?260:160)
    g.hand=g.hand.filter(x=>x!==uid)
  }
  g.gear=0;cast(deep,'arts_prism_9',{heat:70});assert.equal(g.shades.length,8);assert.match(arts.readout(g),/拟形 8$/)
  // The second run is a whole new attempt: it comes even when every hit of the first is dodged.
  for(const chance of [.5,1])for(let seed=1;seed<=12;seed++){
    const f=battle('special',{seed:seed*7919,style:'prism'}),z=f.battle
    z.gear=2;for(const e of z.enemies)e.states.push({id:'evasion',chance,remaining:9})
    r=cast(f,'arts_prism_5',{heat:0})
    const tries=r.events.filter(e=>(e.type==='evade'&&e.target!=='player'||e.type==='damage')&&e.follow)
    assert.equal(tries.length,r.p.hits);assert.equal(z.gear,0)
  }
}
