import assert from 'node:assert/strict'

// Select ordinary field enemies or the Chapter I throne, equip legal 20-card
// loadouts, then play what is actually dealt. No card searches or forced hits.
export function checkWeaponPreviewScope({G,journey}){
  const cards=G.getContent().cards
  const ok=r=>assert(r?.ok,r?.reason)
  const pack=xs=>Object.entries(xs).flatMap(([id,n])=>Array(n).fill(id))
  const oath=pack({weapon_greatsword:3,arts_oath_5:3,arts_oath_3:3,arts_zenith_2:2,arts_oath_7:3,arts_lastlight_1:3,arts_oath_8:3})
  const hammer=pack({arts_forge_6:3,link_weapon_daggers:3,weapon_hammer:3,tech_hammer:3,arts_forge_4:3,arts_forge_5:3,arts_forge_7:2})
  const daggers=pack({arts_swarm_11:3,weapon_daggers:3,arts_twilight_6:3,arts_twilight_3:3,arts_twilight_4:3,arts_sleight_6:3,arts_sleight_2:2})
  function at(s,name){
    const i=s.battle.hand.findIndex((uid,i)=>{const d=G.definition(s,uid);return (d.name===name||d.origin===name)&&!G.cardReason(s,i)})
    assert(i>=0,'expected playable '+name);return i
  }
  function setup(style,seed,sequence=[],opts={}){
    const j=journey(seed);j.begin();const s=j.state,deck=opts.deck||G.arsenal.presets[style].filter(id=>cards[id].move),family=cards[deck.find(id=>cards[id].move)].family
    ok(j.dispatch({type:'armWeapon',family}));ok(j.dispatch({type:'weaponDeck',family,cards:deck}))
    if(opts.daggers)ok(j.dispatch({type:'weaponDeck',family:'daggers',cards:daggers}))
    if(opts.boss){
      const room=j.map.zones.get(43);ok(j.enter(room.bossTile||room.cells[0],0));ok(j.interact())
    }else{
      s.rng=seed
      ok(G.startBattle(s,{zone:1,node:7,type:'战斗',depth:1,roaming:true,waves:[],monsters:[{id:'mob_1_1',level:1},{id:'mob_1_9',level:1}]}))
    }
    for(const step of sequence){
      if(typeof step==='number')G.selectEnemy(s,step)
      else ok(G.playCard(s,at(s,step)))
    }
    return s
  }
  function cast(original,name,selected=0){
    const s=structuredClone(original),b=s.battle
    G.selectEnemy(s,selected)
    const i=at(s,name),d=G.definition(s,b.hand[i]),before=JSON.stringify(s)
    const p=G.combos.plan(s,d,i)
    assert.equal(JSON.stringify(s),before,'hover changed '+name+' battle state or RNG')
    const from=b.events.length,atk=G.actorAtk(s)
    ok(G.playCard(s,i))
    const hits=Array.from(b.events.slice(from)).filter(e=>e.type==='damage'&&e.skillId===d.id)
    const coeff=(enemy,follow=false)=>hits.filter(h=>h.target===b.enemies[enemy].instanceId&&!!h.follow===follow).map(h=>h.raw*100/atk)
    return {p,b,coeff,hits}
  }
  const field=1811730
  const sentry=setup('oath',1,['守门誓','狮心'],{deck:oath,boss:true})
  assert.equal(sentry.battle.block,9);assert.equal(sentry.battle.heat,34)
  function sword(s,name){
    const {p,coeff,hits}=cast(s,name),read=p.note.match(/^单体([\d.]+)%(?:×(\d+))?（防御前，假定命中）/)
    assert(read,p.note);assert.equal(Number(read[2]||1),hits.length)
    assert(coeff(0).every(a=>+a.toFixed(1)===Number(read[1])),name+' forecast must match pre-defense strike events')
    return Number(read[1])
  }
  assert.equal(sword(sentry,'守门誓'),138.6)
  const ember=setup('oath',1,['守门誓','狮心','守门誓','狮心'],{deck:oath,boss:true})
  assert.equal(sword(ember,'余烬'),99.2)
  // Isolate pre-existing, same-card and expired marks using the same held card.
  for(const [block,age,expected] of [[9,0,118.8],[0,0,118.8],[9,1,118.8],[0,1,79.2]]){
    const s=structuredClone(sentry),b=s.battle;b.block=block;b.heat=120;b.scale=50;b.enemies[0].oathChastise=b.turn-age
    assert.equal(sword(s,'守门誓'),expected)
  }
  const vuln=structuredClone(sentry);vuln.battle.enemies[0].zenithVulnerability=20
  const above=cast(vuln,'守门誓');assert.match(above.p.note,/含防后易伤的威力参考，非实际扣血/)
  assert(above.hits.every(e=>e.vulnerable===20));assert(above.coeff(0).every(n=>+n.toFixed(1)===138.6))
  const spear=setup('gale',field,['长枪·探刺','长枪·探刺','望关','望关'])
  const arc=setup('elixir',34,['赤露','金砂','琉璃杯']),forge=setup('forge',10,['锤·叩击','凝霜'])
  const dusk=seed=>setup('forge',seed,['锤·叩击','凝霜','link_weapon_daggers',1,'映轮','双曙','曦轮'],{deck:hammer,daggers:true})
  for(const [s,name,expected,n,total] of [
    [spear,'白鹤',[116,68],1],[arc,'蓝焰',[171,128],1],[forge,'炉息',[170,136],1],
    [dusk(139),'裂昼',[180,144],2],[dusk(76),'日海',[1056,845],10,true],[dusk(76),'闻潮',[78,62],1]
  ]){
    for(const selected of [0,1]){
      const {p,b,coeff}=cast(s,name,selected)
      const label=total?n+'击 · 合计'+expected[selected]+'%':expected[selected]+'%'+(n>1?'×'+n:'')
      assert.equal(p.note,'全体 · 当前目标'+label,name)
      for(const enemy of [0,1]){
        const landed=coeff(enemy);assert.equal(landed.length,n,name)
        assert.equal(Math.round(total?landed.reduce((a,x)=>a+x,0):landed[0]),expected[enemy],name)
      }
      if(name==='白鹤'){
        assert(p.detail.includes('当前目标命中后枪标+'+(selected===0?0:1)))
        assert.deepEqual(Array.from(b.enemies,e=>e.spearMarks),[6,1])
      }
    }
  }
  const partial=structuredClone(spear);partial.battle.enemies[0].spearMarks=5
  assert(cast(partial,'白鹤').p.detail.includes('命中后枪标+1'))
  const lone=structuredClone(spear);lone.battle.enemies[1].hp=0
  assert.equal(cast(lone,'白鹤').p.note,'全体116%')
  const cold=setup('twilight',2)
  assert.match(cast(cold,'裂昼').p.note,/^单体/)
  for(const [style,name,seq,primary,extra,count] of [['storm','电花',[],66,30,1],['geode','并晶',['采青'],141,42,2]]){
    const s=setup(style,field,seq)
    for(const selected of [0,1]){
      const {p,coeff}=cast(s,name,selected)
      assert.equal(p.note,'单体'+primary+'%＋全体追击 · 当前目标'+extra+'%'+(count>1?'×'+count:''))
      for(const enemy of [0,1]){
        assert.deepEqual(coeff(enemy).map(Math.round),enemy===selected?[primary]:[])
        assert.deepEqual(coeff(enemy,true).map(Math.round),Array(count).fill(extra))
      }
    }
  }
}
