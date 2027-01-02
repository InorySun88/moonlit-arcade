import assert from 'node:assert/strict'
export default function({G,battle,cast,cards,quote,initialState}){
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
  // Complete the committed volley on the corpse; only one hit is real.
  const chase=battle('bow'),c=chase.battle
  c.arrows=Array(4).fill({id:'arts_falcon_2',power:84});c.enemies[0].hp=c.hp=1
  r=cast(chase,'arts_falcon_4',{heat:20})
  assert(r.follow.every(h=>h.target===c.enemies[0].instanceId));assert(r.follow.slice(1).every(h=>h.overkill&&!h.hp&&!h.final))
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
  for(const pick of [0,1]){
    const pin=battle('bow',{style:'falcon'}),x=pin.battle
    pin.crit=0;x.hunt=x.enemies[0].instanceId;G.selectEnemy(pin,pick)
    const single=cast(pin,'arts_falcon_2',{heat:0})
    assert.match(single.p.note,pick?/^单体\d+%$/:/^单体\d+% · 必暴击$/)
    assert.deepEqual(single.main.map(h=>h.critical),[!pick])
  }
  for(const livePrey of [false,true]){
    const solo=battle('bow',{style:'falcon',foes:1}),x=solo.battle
    solo.crit=0;x.hunt=livePrey?x.enemies[0].instanceId:null
    const sweep=cast(solo,'arts_falcon_8',{heat:45})
    assert.match(sweep.p.note,livePrey?/^全体\d+% · 仅追踪目标必暴$/:/^全体\d+%$/)
    assert.deepEqual(sweep.main.map(h=>h.critical),[livePrey])
  }
  // Natural legal Lv.1 deal: the first 飞霜 has 鹰眼; repeating it loses that whole-card guarantee.
  // The targeted foe still gets its own critical; changing the cursor must not change its scope.
  const run=structuredClone(initialState)
  assert(G.dispatch(run,{type:'armWeapon',family:'bow'}).ok)
  run.checkpoint=null;run.rng=1811730
  const pure=G.arsenal.presets.falcon.filter(id=>cards[id].move)
  assert.equal(pure.length,20);assert.equal(G.arsenal.legal(run,pure,'bow'),'');run.loadouts.bow=pure
  assert(G.startBattle(run,{zone:1,node:7,type:'战斗',depth:1,roaming:true,waves:[],monsters:[{id:'mob_1_1',level:1},{id:'mob_1_9',level:1}]}).ok)
  const pack=run.battle
  assert.deepEqual([run.atk,run.maxhp,...pack.enemies.map(e=>e.hp)],[19,220,1005,1090])
  for(const [step,name] of ['寒翼','霜羽','寒翼','寒翼','飞霜','飞霜'].entries()){
    const ix=pack.hand.findIndex((id,i)=>G.definition(run,id).name===name&&!G.cardReason(run,i));assert(ix>=0,name)
    const uid=pack.hand[ix],start=pack.events.length
    if(step>=4){
      for(const target of [1,0]){
        G.selectEnemy(run,target);const rng=run.rng,p=quote(run,uid)
        const eagle=step===4&&target===0 // 鹰眼 needs the selected prey.
        assert.equal(run.rng,rng);assert.equal(!!p.bond?.crit,eagle)
        assert.match(p.note,eagle?/^全体 · 当前目标\d+% · 必暴击$/:/^全体 · 当前目标\d+% · 仅追踪目标必暴$/)
      }
    }
    assert(G.playCard(run,ix).ok)
    if(step>=4){
      const hit=pack.events.slice(start).filter(e=>e.type==='damage'&&!e.follow)
      assert.deepEqual(hit.map(e=>e.critical),[true,step===4])
      assert(hit.every(e=>Math.abs(e.raw-(step===4?38.76:34.2))<1e-6))
      assert.equal(run.rng,step===4?416263417:3916389846)
    }
  }
  // A real first arrow retains its target-specific critical. The rest are zero-cost contacts.
  const firstRaw=[]
  for(const tracked of [0,1]){
    const turn=battle('bow',{style:'falcon'}),x=turn.battle
    turn.crit=0;x.hunt=x.enemies[tracked].instanceId
    x.arrows=Array(3).fill({id:'arts_falcon_2',power:84});x.enemies[0].hp=x.hp=1
    r=cast(turn,'arts_falcon_4',{heat:20})
    assert.equal(!!r.follow[0].critical,!tracked)
    assert(r.follow.every(h=>h.target===x.enemies[0].instanceId));assert(r.follow.slice(1).every(h=>h.overkill&&!h.hp&&!h.final&&!h.raw))
    firstRaw.push(r.follow[0].raw)
  }
  assert(Math.abs(firstRaw[0]/firstRaw[1]-2.5)<1e-6)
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
  // The face quotes the selected enemy and makes the single-target lock explicit.
  for(const [pick,face,turn] of [[0,336,'本次悬箭锁定当前目标'],[1,134,'本次悬箭锁定当前目标']]){
    const aim=battle('bow',{style:'falcon'}),x=aim.battle
    aim.crit=0;x.hunt=x.enemies[0].instanceId;x.enemyIndex=pick;x.arrows=Array(3).fill({id:'arts_falcon_2',power:84})
    r=cast(aim,'arts_falcon_4',{heat:20})
    assert.match(r.p.note,new RegExp('追击 单体'+face+'%×3'+(pick?'$':'必暴$')));assert(r.p.detail.includes(turn))
    assert(r.follow.every(h=>Math.round(h.raw/aim.atk*100)===face&&h.critical===!pick))
  }
  // A critical that belongs to the finisher stays with it. Its follow-up arrows cannot turn to an untracked enemy.
  const lent=battle('bow',{style:'falcon'}),l=lent.battle
  lent.crit=0;l.hunt=l.enemies[0].instanceId;l.enemies[0].hp=l.hp=1;l.arrows=Array(3).fill({id:'arts_falcon_2',power:84})
  l.cadence=[{k:'falcon',name:'a',uid:'a',n:1},{k:'falcon',name:'b',uid:'b',n:2}]
  r=cast(lent,'arts_falcon_9',{heat:70})
  assert(r.main.some(h=>h.target!==l.hunt&&h.critical),'the finisher itself keeps its critical')
  assert.equal(r.follow.length,3);assert(r.follow.every(h=>h.target===l.hunt&&h.overkill&&!h.critical&&!h.hp))
  // A dodged finisher still lets the arrows fall, for all three schools. They leave the sky because they were shot.
  for(const [id,style] of [['arts_stars_9','stars'],['arts_falcon_9','falcon'],['arts_focus_9','focus']])for(const dodging of [1,2]){
    const gone=battle('bow',{style}),x=gone.battle
    x.arrows=[{id:'weapon_bow',power:78}]
    for(const e of x.enemies.slice(0,dodging))e.states.push({id:'evasion',chance:1,remaining:9})
    r=cast(gone,id,{heat:70})
    const missed=r.events.filter(e=>e.type==='evade'&&e.follow).length
    assert.equal(r.follow.length+missed,style==='falcon'?1:2,id);assert.equal(r.follow.length,style==='falcon'||dodging>1?0:1,id)
    assert.equal(x.arrows.length,0)
  }
  // A star-ready finisher shoots critical arrows and empties the sky.
  const last=battle('bow',{style:'stars'}),v=last.battle
  v.star=0;v.arrows=Array(2).fill({id:'weapon_bow',power:78})
  r=cast(last,'arts_stars_9',{heat:70});assert(r.follow.length===4&&r.follow.every(h=>h.critical));assert.equal(v.arrows.length,0)
}
