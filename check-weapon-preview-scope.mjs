import assert from 'node:assert/strict'
import {handDetail} from './dist/spear-mark-preview.js'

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
    const p=G.combos.plan(s,d,i),quote=JSON.stringify(p),detail=handDetail(b,d,p)
    assert.equal(JSON.stringify(p),quote,'display mutated quote for '+name)
    assert.equal(JSON.stringify(s),before,'hover changed '+name+' battle state or RNG')
    const from=b.events.length,atk=G.actorAtk(s)
    ok(G.playCard(s,i))
    const hits=Array.from(b.events.slice(from)).filter(e=>e.type==='damage'&&e.skillId===d.id)
    const coeff=(enemy,follow=false)=>hits.filter(h=>h.target===b.enemies[enemy].instanceId&&!!h.follow===follow).map(h=>h.raw*100/atk)
    return {p,b,coeff,hits,detail}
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
  // Actual field movement, natural draw, two 探刺 and a capped selected target.
  // Each 逐狐 light attack must describe the *spread* independently of its single main hit.
  const feet=t=>({x:t.x,y:t.h,z:t.z})
  function relayField(seed,deck){
    const j=journey(seed);j.begin()
    ok(j.dispatch({type:'armWeapon',family:'spear'}));ok(j.dispatch({type:'weaponDeck',family:'spear',cards:deck}))
    ok(j.enter(feet(j.map.curtain.gate.trigger),0));ok(j.interact());ok(j.travel(1,feet(j.area(1).ports[0].cell),0))
    const tile=j.map.zones.get(7).cells.at(-1),pos=feet(tile)
    ok(j.enter(pos,0))
    for(let step=0;step<2500&&!j.state.battle;step++){
      const x=pos.x,z=pos.z,dx=x>=tile.x+.8?-.125:x<=tile.x-.8?.125:((step>>4)%2?-.125:.125)
      j.map.walk(pos,dx,0);j.enter(pos,0);j.walkRisk(pos,0,Math.hypot(pos.x-x,pos.z-z))
    }
    assert(j.state.battle?.encounterContext.roaming)
    for(let n=0;n<2;n++)ok(j.dispatch({type:'play',index:at(j.state,'weapon_spear')}))
    assert.deepEqual(Array.from(j.state.battle.enemies,e=>e.spearMarks||0),[6,0])
    return j.state
  }
  const relayDeck=pack({weapon_spear:3,arts_gale_3:3,arts_gale_6:3,arts_gale_7:3,arts_relay_1:3,arts_relay_2:3,arts_relay_6:2})
  const relay=relayField(10,relayDeck)
  function checkSpread(s,id,selected){
    const enemies=s.battle.enemies,{p,b,coeff,detail:shown}=cast(s,id,selected),before=enemies.map(e=>e.spearMarks||0)
    const peers=enemies.map((e,i)=>[e,i]).filter(([e,i])=>e.hp>0&&i!==selected)
    const actual=i=>(b.enemies[i].spearMarks||0)-before[i]
    assert.equal(p.targetMode,'single');assert(coeff(selected).length>0)
    for(const [e,i] of peers){assert.equal(coeff(i).length,0);assert.equal(b.enemies[i].hp,e.hp)}
    const detail=peers.length?'命中后，存活敌人枪标：'+['当前目标+'+actual(selected),...peers.map(([e,i])=>(i+1)+'号'+e.name+'+'+actual(i))].join('、'):
      '命中后若目标存活，枪标+'+actual(selected)
    assert.equal(shown.split(' · ')[0],detail)
    return Array.from(b.enemies,(_,i)=>actual(i))
  }
  const red='arts_relay_1'
  for(const selected of [0,1])assert.deepEqual(checkSpread(relay,red,selected),[0,2])
  for(const n of [2,3,6,7]){
    const id='arts_relay_'+n,deck=pack({weapon_spear:3,arts_gale_3:3,arts_gale_6:3,arts_gale_7:3,arts_relay_4:3,arts_relay_5:2,[id]:3})
    const r=relayField(35,deck);for(const selected of [0,1])assert.deepEqual(checkSpread(r,id,selected),[0,2])
  }
  // Isolate cap boundaries, a dead slot, three live units (including duplicate names) and no peers.
  const many=structuredClone(relay),units=many.battle.enemies
  units.push({...structuredClone(units[1]),instanceId:'extra-live',spearMarks:4},{...structuredClone(units[1]),instanceId:'extra-dead',hp:0,spearMarks:3})
  units[1].spearMarks=5
  for(const selected of [0,1,2])assert.deepEqual(checkSpread(many,red,selected),[0,1,2,0])
  units[1].spearMarks=units[2].spearMarks=6;assert.deepEqual(checkSpread(many,red,1),[0,0,0,0])
  units[1].hp=units[2].hp=0;units[0].spearMarks=5;assert.deepEqual(checkSpread(many,red,0),[1,0,0,0])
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
