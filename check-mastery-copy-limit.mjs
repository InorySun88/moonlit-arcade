// Mastery is a collection award: compare actual owned copies (not the active
// deck) with the same copy limit the deck editor uses. Exercise real purchase,
// equip, kills, receipts and Continue; neither learning nor overflow auto-equips.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
if(!globalThis.SoulGame?.arsenal)loadTestRules(read)
const {G,catalog,createJourney,saveSlot}=await import('./dist/rpg.js')
const {feats}=await import('./dist/satchel.js')
const world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const families=['hammer','spear','bow','whip','special']
const routes=[['solo_katana_12','katana_basic',2],...families.flatMap(k=>[
  ['relic_'+k+'_1','weapon_'+k,1],['relic_'+k+'_13','weapon_'+k,2]])]
const ok=r=>assert(r.ok,r.reason)
const feet=t=>({x:t.x,y:t.h,z:t.z})
const go=(j,t)=>{const r=j.enter(feet(t),0);assert.notEqual(r?.ok,false,r?.reason)}
const finish=j=>{
  for(let n=0;j.state.battle&&n<150;n++)ok(j.dispatch({type:'auto'}))
  const r=j.receipt;assert.equal(r?.outcome,'win');j.leave();return r
}
for(const mode of ['challenge','all-cards']){
  const mem=new Map(),key=saveSlot(mode),db={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)}
  const open=()=>createJourney(world,buildMap(layout),db,221,mode)
  let j=open();j.begin();const s=j.state
  // Seed only level/budget to avoid grinding to the Lv.34 shop in every CI.
  G.awardXP(s,G.xpThreshold(34));s.gold+=5000
  go(j,j.map.zones.get(26).bossTile);ok(j.interact());finish(j)
  const door=j.map.ports.find(p=>p.to===1&&p.room===56);go(j,door.cell)
  if(!j.passage())ok(j.interact())
  const passage=j.passage(),landing=j.area(1).ports.find(p=>p.to===0&&p.room===passage.dest&&p.dest===passage.room)
  ok(j.travel(1,feet(landing.cell),0))
  const shop=j.map.zones.get(0).cells[0],owned=id=>s.souls.red[id]||0
  const equip=gear=>ok(j.dispatch({type:'equip',uid:s.items.find(g=>g.templateId===gear).uid}))
  const battle=()=>{
    ok(G.startBattle(s,{zone:1,node:16,type:'战斗',monsters:['court_bull']}))
    assert(s.battle.enemies.every(e=>e.hp===e.maxhp&&e.hp>1))
    return finish(j)
  }
  function checkStage(gear,id,stage,before){
    const cap=G.deckRules.deckCopyLimit(catalog.cards[id]),full=before>=cap
    assert.equal(catalog.equipment[gear].mastery.shifts[stage-1],id)
    assert.equal(G.nextMasteryPrize(s,id).nextFull,full)
    const decks=JSON.stringify(s.loadouts),name=catalog.cards[id].name
    for(let n=0;n<8;n++){
      const crystals=s.materials,r=battle(),m=r.mastery
      assert.equal(m?.equipmentId,gear)
      if(m.next===id){assert.equal(m.nextFull,full);assert(feats(r).includes(full?'魂晶':'「'+name+'」'))}
      const step=m.steps.find(v=>v.id===id)
      if(!step){assert.equal(owned(id),before);continue}
      assert.equal(step.full,full);assert.equal(m.stageAfter,stage)
      assert.equal(owned(id),before+Number(!full))
      assert.equal(s.materials-crystals,Number(full))
      assert.equal(JSON.stringify(s.loadouts),decks)
      const drops=r.drops.filter(d=>d.id===id)
      assert.equal(drops.length,Number(!full))
      if(!full){assert.equal(drops[0].amount,1);assert(drops[0].sources.some(x=>x.type==='equipment_mastery'&&x.equipmentId===gear&&x.stage===stage))}
      assert(feats(r).includes(full?'「'+name+'」已满，改得魂晶':'习得「'+name+'」'))
      return
    }
    assert.fail('mastery stage not earned: '+gear+'/'+stage)
  }
  for(const [gear,id,stage] of routes){
    go(j,shop);ok(j.dispatch({type:'buyEquipment',id:gear}));equip(gear)
    const start=owned(id),limit=id==='katana_basic'?15:6
    assert.equal(G.deckRules.deckCopyLimit(catalog.cards[id]),limit)
    // Challenge starts katana at 14 and other families at 3. The second
    // weapon earns one more copy; All Cards starts at the real cap.
    const expected=id==='katana_basic'?14:stage===1?3:4
    assert.equal(start,mode==='challenge'?expected:limit)
    checkStage(gear,id,stage,start)
  }
  if(mode==='all-cards')continue
  // Boundary fixtures (including over-cap old inventory). Ordinary cards
  // still cap at 3, reset at 1. The predicate must never trim existing stock.
  const reset='thorn_weapon_katana'
  G.giveGear(s,G.makeGear(s,3,'weapon','common','刀',reset))
  for(const [gear,id,stage,cap] of [[reset,'link_reset',3,1],['solo_katana_01','katana_lotus_rain',2,3],
    ['relic_hammer_1','weapon_hammer',1,6],['solo_katana_12','katana_basic',2,15]]){
    equip(gear)
    assert.equal(G.deckRules.deckCopyLimit(catalog.cards[id]),cap)
    for(const held of [cap-1,cap,cap+1]){
      s.souls.red[id]=held
      s.equipmentMastery[gear]={version:2,stage:stage-1,xp:[12,25,45][stage-1]-1,claimed:false}
      checkStage(gear,id,stage,held)
    }
  }
  // Model an old v7 receipt with an already-claimed full track: no way to
  // distinguish its old false overflow. Loading or winning must not repay it.
  const gear='relic_hammer_1',id='weapon_hammer';equip(gear)
  s.souls.red[id]=3;s.equipmentMastery[gear]={version:2,stage:3,xp:0,claimed:true}
  j.save();const previous=JSON.parse(mem.get(key)).state
  j=open();assert(j.saved&&!j.incompatible);j.begin()
  assert.equal(j.state.souls.red[id],3);assert.equal(j.state.materials,previous.materials)
  assert.deepEqual(JSON.parse(JSON.stringify(j.state.equipmentMastery)),previous.equipmentMastery)
  ok(G.startBattle(j.state,{zone:1,node:16,type:'战斗',monsters:['court_bull']}))
  const old=finish(j);assert.equal(old.mastery,null);assert(!old.drops.some(d=>d.id===id))
  assert.equal(j.state.souls.red[id],3);assert.equal(j.state.materials,previous.materials)
}
console.log('Mastery: 11 gear/stage routes in both modes, limits 1/3/6/15, exact and excess stock, receipt and v7 no-repay.')
