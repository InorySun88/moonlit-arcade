import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
import {K,sample} from './dist/kata.js'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {loadTestRules} from './load-test-rules.mjs'
import assert from 'node:assert/strict'
import {buildMap} from './dist/area.js'
import * as T from './dist/vendor/three.js'
import {createFoe} from './dist/foes.js'
import {wardrobe} from './dist/wardrobe.js'
import {castellans as designs} from './dist/rules/castellans.js'
import {createYinling} from './dist/yinling.js'
import {solidKit,fade} from './dist/geometry.js'
import {checkCastle,enterCity} from './check-castle.mjs'
import {checkThunderCrossFrame} from './check-thunder-footing.mjs'
const input=file=>fs.readFileSync('dist/'+file,'utf8')
const {box,scripts}=loadTestRules(input)
const {G,X,W,catalog,createJourney,slot,hasSave,eraseSave}=await import('./dist/rpg.js')
const map=buildMap(JSON.parse(input('area.json'))),world=JSON.parse(input('rules/world-map.json'))
const storage={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
// The campaign tour deliberately fights every post it visits. Model the
// walk up to the physical guard; tile arrival alone is tested separately.
function newRun(seed=782347,memory=storage){
  const run=createJourney(world,map,memory,seed)
  for(const name of ['enter','travel']){
    const go=run[name];run[name]=(...args)=>{
      const result=go(...args),post=result?.fieldPost
      if(!post)return result
      const actor=run.guardPose(post,0)
      assert(actor,'tour: missing physical guard at '+run.state.zone+':'+post.id)
      const yaw=args.at(-1)
      assert(run.fieldContact(actor,yaw,0)?.alert)
      const opened=run.fieldContact(actor,yaw,.2)
      assert(opened?.ok,'tour: could not engage patrol '+post.id)
      return opened
    }
  }
  return run
}
// Keep the real checks and independent run construction. Let completed scenarios
// release their journeys, models and scene graphs before the castle sweep.
async function checkRpgScenarios(){
{
// Forget only this game's current slot and backup, even with another journey still open.
const other={...storage,theme:'night',removeItem(k){delete this[k]}}
const retired=['v1','v1.backup','v2','v2.backup'].map(k=>'eclipse.moonlit.rpg.'+k)
for(const key of retired)other[key]='untouched '+key
const active=newRun(783,other)
assert(!active.saved&&!hasSave(other))
active.begin({newGame:true})
other[slot+'.backup']=other[slot]
assert(newRun(1,other).saved&&other[slot+'.backup']===other[slot])
assert(hasSave(other))
eraseSave(other)
active.save()
assert(!hasSave(other)&&!newRun(783,other).saved)
assert.equal(other.theme,'night')
for(const key of retired)assert.equal(other[key],'untouched '+key)
assert.throws(()=>eraseSave({...other,[slot]:'locked',removeItem(){}}))
}
const j=newRun(),s=j.state
const tile=(id,cell=1)=>map.zones.get(id).cells.find(c=>c.cell===cell)
const go=(id,cell,run=j)=>run.enter(tile(id,cell),0)
const act=(type,index=0,run=j)=>run.dispatch({type,index})

const {cues,createDuel}=await import('./dist/duel.js')
const {face,illustration,likeness,artbookUrl}=await import('./dist/satchel.js')
assert.equal(scripts.length,13)
assert.equal(box.EclipseDemoContent.changeLog.length,0,'editor history is private')
const forks={
  'rules/combat-rules.js':'3b6c4645decb4dd3b7acd0dfbb7592a9dd94b06c68675259431c9233e719ec97',
  'rules/equipment-designs.js':'5b63f79988f7d4d67c0e22653288b5596b323d4452409230a36d0bdb212a9e4d',
  'rules/world-runtime.js':'75da664f5df125ff26375cce233d3797623b0ba7f9345141f4a09175ea72b93f',
  'rules/room-exploration.js':'1247531cccca84453e0a59bec65045405a711f786a3aa7a47dd1995897c3eec9',
  'rules/world-rules.js':'5dee514defaea379adba5728615194b979602532d40a8b9ad804b47723f5ebfd',
  'rules/soul-engine.js':'a381b0b23925d7143c68c00b40a36a392b2a32194f0585b4566f7f38e29fadc1',
  'rules/complete-combat.js':'600566f8a85cbb9df78747f45578473aaa13113f166a70be0153302416cc4734',
  'rules/katana-combat.js':'d6e26a6481555c56c27cb253c2ceedec4ddb2ab87e5399fe4636007f9a4a5b86'
}
if(fs.existsSync('../dist/soul-engine.js')){
  for(const src of scripts){
    let expected=fs.readFileSync('../dist/'+src.slice(6),'utf8')
    if(src==='rules/demo-content.js'){
      const prefix='globalThis.EclipseDemoContent = '
      const data=JSON.parse(expected.slice(prefix.length).trim().slice(0,-1))
      data.changeLog=[]
      expected=prefix+JSON.stringify(data)+';\n'
    }
    if(Object.hasOwn(forks,src)){
      // These scripts implement 3D timing and combat rules. Detect upstream changes to rebase.
      assert.equal(createHash('sha256').update(expected).digest('hex'),forks[src],src+' upstream changed')
    }else assert.equal(input(src)===expected,true,src+' differs from the original')
  }
  assert.equal(input('rules/world-map.json')===fs.readFileSync('../dist/data/world-map.json','utf8'),true)
}
const required=Object.keys(catalog.cards).filter(id=>id.startsWith('katana_')).map(k=>catalog.cards[k].move?.school==='mirror'?catalog.cards[k].art.slice(4,-5):'card_'+k)
assert.equal(catalog.revision,122)
assert.equal(required.length,37)
for(const k of [...required,...G.court.roster,...G.CORRIDOR_ENCOUNTERS.map(([id])=>id),'lord_0','secret_0_0','secret_9_0'])assert(fs.existsSync('dist/art/'+k+'.webp'),k)
for(const t of map.tiles.values())assert(t.cell&&j.room(t.id))
assert.equal(new Set(Array.from(map.tiles.values(),t=>t.id+'/'+t.cell)).size,map.tiles.size)
const first=run=>{
  run.begin()
  go(0,5,run)
  assert.equal(run.prompt(),'向圣像祈祷 · 存档')
  go(1,1,run)
  assert.equal(run.state.battle?.name,'焰心火妖')
  assert.equal(run.state.battle.kind,'boss')
  assert.equal(run.state.battle.enemies[0].rewardKind,'normal')
}
first(j)
{
// First launch and a pre-collection save, including its separate rollback inventory.
const mainCards=Object.values(catalog.cards).filter(G.arsenal.isLegal)
const legalIds=new Set(mainCards.map(d=>d.id))
assert.equal(mainCards.length,321)
assert.equal(legalIds.size,mainCards.length,'duplicate legal card ID')
assert(legalIds.has('link_reset'))
const addedArts=['arts_twilight_10','arts_swarm_11']
for(const [id,name,art] of [
  ['arts_twilight_6','曦轮','./art/card_arts_twilight_6.webp'], // renamed 急火令, same ID
  [addedArts[0],'蓄阳','./art/card_sun_strike.svg'],
  [addedArts[1],'映轮','./art/card_shadow_double.svg']
]){
  assert(legalIds.has(id),id)
  assert.equal(catalog.cards[id].name,name)
  assert.equal(face(catalog.cards[id]),art,id)
}
function collection(state){
  assert.equal(Object.keys(state.souls.red).length,320)
  assert(!Object.hasOwn(state.souls.red,'link_reset'),'reset is legal but not owned')
  for(const d of mainCards){
    if(d.id!=='link_reset')assert(state.souls.red[d.id]>=Math.max(3,d.copies||0),d.id)
    assert(fs.existsSync('dist/'+face(d)),d.id)
  }
  for(const [k,deck] of Object.entries(state.loadouts))assert.equal(G.arsenal.legal(state,deck,k),'')
}
collection(s)
assert.deepEqual([...s.deck],G.arsenal.mixed.katana)
assert.equal(s.souls.red.katana_basic,15)
// A pre-expansion save already has its loadouts: grant the two new arts even
// when the much older first-collection migration below is not needed.
const previous=JSON.parse(storage[slot])
for(const current of [previous.state,previous.state.checkpoint]){
  for(const id of addedArts)delete current.souls.red[id]
  current.souls.red.arts_twilight_6=7
}
const updated=newRun(99,{...storage,[slot]:JSON.stringify(previous)})
for(const current of [updated.state,updated.state.checkpoint]){
  collection(current)
  for(const id of addedArts)assert.equal(current.souls.red[id],3,id)
  assert.equal(current.souls.red.arts_twilight_6,7)
}
const legacy=JSON.parse(legacyBattleFixture(storage[slot],s))
for(const prev of [legacy.state,legacy.state.checkpoint]){
  delete prev.arcadeCollection
  delete prev.loadouts
  prev.deck=[...catalog.starterDeck]
  prev.souls.red={katana_basic:15,katana_combo:7,katana_swallow:1,katana_thunder:0}
  prev.souls.gray.gray_blood=1
  prev.bossCopies.boss_lord_0=2
}
const memory={...storage,[slot]:JSON.stringify(legacy)}
const migrated=newRun(99,memory)
for(const current of [migrated.state,migrated.state.checkpoint]){
  collection(current)
  assert.equal(current.souls.red.katana_combo,7)
  assert.equal(current.souls.gray.gray_blood,1)
  assert.deepEqual({...current.bossCopies},{boss_lord_0:2})
}
assert.deepEqual([...migrated.state.deck],[...s.deck])
assert.deepEqual([...migrated.state.battle.hand],[...s.battle.hand])
assert.equal(migrated.state.rng,s.rng)
migrated.begin()
const persisted=newRun(99,memory)
collection(persisted.state)
persisted.state.souls.red.monster_mob_0_0_c=1
persisted.begin()
assert.deepEqual(newRun(99,memory).state.battle.hand,persisted.state.battle.hand,'original historical battle retained without writes');
assert.equal(newRun(99,{...memory,[slot]:legacyBattleFixture(memory[slot],persisted.state)}).state.souls.red.monster_mob_0_0_c,1,'no second grant when loading a previously spent legacy collection')
assert(G.loadCheckpoint(persisted.state).ok)
collection(persisted.state)
console.log('Collection migration, saved decks and one-time grant passed.')
}
const find=(s,test)=>s.battle.hand.findIndex((id,i)=>test(G.definition(s,id),i))
const choose=(s,id)=>{
  const b=s.battle
  if(find(s,d=>d.origin===id)<0)assert(G.arsenal.seek(s,d=>d.origin===id),id)
  return find(s,d=>d.origin===id)
}
assert.deepEqual([s.hp,s.atk,s.def,s.battle.hp,s.battle.energy,s.battle.hand.length,s.deck.length],[220,19,7,186*5,0,5,24])
const normal=act('play',G.combos.hint(s))
assert(normal.ok&&normal.events.some(e=>e.type==='damage'))
assert(s.battle.heat>0&&s.battle.hp<186*5)
const beforeTurn=newRun();beforeTurn.begin();assert(beforeTurn.encounterReady&&!beforeTurn.state.battle);assert(beforeTurn.interact().ok)
assert.equal(beforeTurn.state.battle.hp,186*5);assert.equal(beforeTurn.state.battle.roomBossId,null)
for(let i=0;s.battle&&i<18;i++)assert(act('auto').ok)
assert(j.receipt.xp>0&&j.receipt.gold>0&&j.receipt.items.every(g=>g.name&&g.templateId!=='solo_katana_01'))
assert.equal(s.items.filter(g=>g.templateId==='solo_katana_01').length,1)
assert.equal(newRun().receipt.monster,'焰心火妖')
assert(!s.relics.includes('月影钥匙')&&!s.bossCopies.boss_lord_0)
j.leave()
go(1)
assert(!s.battle)
{
  const memory={getItem:storage.getItem,setItem:storage.setItem}
  const run=newRun(36,memory),s=run.state
  run.begin()
  assert(G.dispatch(s,{type:'katanaPreset',family:'katana',key:'oboro'}).ok)
  go(26,1,run)
  assert(run.interact().ok)
  const b=s.battle
  const cast=id=>{const result=act('play',choose(s,id),run);assert(result.ok,result.reason)}
  cast('katana_basic')
  cast('katana_combo')
  cast('katana_leap')
  assert.deepEqual([b.turn,b.heatCap],[1,100])
  // 归刃 requires 一闪 in the grave and ends the turn. The Book test covers that sequence.
  cast('link_style_oath')
  assert.deepEqual([b.arm,b.heatCap,b.heatUsed,b.focus],['greatsword',200,0,0])
  const record=b=>[b.arm,b.strikes,b.comboHits,b.enemies[0].airborne,b.scale,b.heat,b.heatCap,b.heatUsed,b.turn,...b.entered,...b.hand]
  assert(b.enemies[0].airborne&&b.comboHits>=4)
  const snapshot=record(b)
  assert(!('chainLeft' in b))
  assert.equal(newRun(77,memory).state.battle,null,'new slot is a checkpoint, not a saved combo');memory[slot]=legacyBattleFixture(memory[slot],s)
  assert.deepEqual(record(newRun(77,memory).state.battle),snapshot)
  const oldTimer=JSON.parse(memory[slot])
  oldTimer.state.battle.chainLeft=.001
  memory[slot]=JSON.stringify(oldTimer)
  const resumed=newRun(78,memory),loaded=resumed.state.battle
  assert(!('chainLeft' in loaded))
  assert.deepEqual(record(loaded),snapshot)
  assert.deepEqual([...loaded.piles.katana.discard],[...b.piles.katana.discard])
  resumed.begin()
  assert(act('play',G.combos.hint(resumed.state),resumed).ok)
  assert.equal(loaded.turn,1)
  assert(loaded.comboHits>b.comboHits)
  // The previous heat rules saved each card's old effect inside the battle.
  const prev=JSON.parse(legacyBattleFixture(memory[slot],resumed.state)),v=prev.state.battle
  const combo=Object.values(v.cardData).find(d=>d.origin==='katana_combo')
  combo.name='流水'
  combo.move={heat:14,power:36,hits:2}
  delete v.enemies[v.enemyIndex].airborne;v.air=2
  const oldAir=newRun(79,{...storage,[slot]:JSON.stringify(prev)}).state.battle
  assert.equal(oldAir.cardData[combo.id].name,'漩涡')
  assert(oldAir.cardData[combo.id].move.vortex&&oldAir.enemies[oldAir.enemyIndex].airborne)
  assert(!('chainLeft' in oldAir)&&!('air' in oldAir))
  assert.deepEqual(oldAir.hand,v.hand)
  const card=Object.values(v.cardData).find(d=>d.origin==='katana_sheathe')
  card.move={heat:-20}
  delete v.heatCap;delete v.heatUsed;delete v.coolingBuff
  v.heat=100
  for(const swaps of [0,1]){
    v.swaps=swaps
    const legacy=newRun(100,{...storage,[slot]:JSON.stringify(prev)}).state.battle
    assert.deepEqual([legacy.heat,legacy.heatCap,legacy.heatUsed,legacy.turn],swaps?[100,200,0,v.turn]:[100,100,0,v.turn])
    assert.deepEqual([...legacy.hand],v.hand)
    assert.equal(legacy.cardData[card.id].move.use,20)
    assert.equal(legacy.coolingBuff,0)
  }
}
// Exercise physical cards held in the action queue of a current save.
{
  const memory={getItem:storage.getItem,setItem:storage.setItem}
  const run=newRun(36,memory)
  run.begin()
  go(26,1,run);assert(run.interact().ok)
  const {state:old,...meta}=JSON.parse(legacyBattleFixture(memory[slot],run.state)),b=old.battle
  delete old.loadouts;delete old.checkpoint.loadouts;delete b.arm
  old.deck=G.arsenal.presets.focus.slice(0,20)
  b.hp=b.enemies[0].hp=373
  b.draw=old.deck.map((origin,i)=>{
    const id='art_instance_'+(i+1)
    b.cardData[id]={id,origin,cost:1}
    return id
  })
  b.hand=b.draw.splice(0,3);b.discard=b.draw.splice(0,1)
  b.technique={held:b.draw.slice(0,2)}
  memory[slot]=JSON.stringify({...meta,state:old})
  const restored=newRun(36,memory),r=restored.state.battle
  assert.equal(r.hp,373)
  assert.equal(r.arm,'bow')
  assert(!r.technique&&r.spent.includes(b.discard[0]))
  assert.equal(r.hand.length+r.draw.length+r.discard.length,restored.state.loadouts.bow.length)
  assert.deepEqual([...restored.state.preHeatDeck],old.deck)
  restored.begin()
  assert(restored.dispatch({type:'auto'}).ok)
}
{
const kit=newRun(782347,null)
kit.begin()
for(const [id,cell,item] of [[2,1,'苔原猎装'],[2,2,'旅鸦软帽'],[12,1,'麻绳缠腕'],[50,7,'止水'],[55,1,'雾隐']]){
  go(id,cell,kit)
  assert.equal(kit.prompt(),'开启宝箱')
  const loot=kit.interact().loot.items[0]
  assert.equal(loot.name,item)
  assert(!kit.prompt())
  assert(!kit.interact().ok)
}
const offhand=kit.state.items.find(i=>i.slot==='offhand')
assert(kit.dispatch({type:'equip',uid:offhand.uid}).ok)
assert(!kit.dispatch({type:'salvage',uid:offhand.uid}).ok)
assert(kit.dispatch({type:'unequip',slot:'offhand'}).ok)
assert(kit.dispatch({type:'salvage',uid:offhand.uid}).ok)
go(0,5,kit);assert.equal(kit.interact().blessing.crystals,2)
go(1,3,kit);assert(!kit.interact().ok)
assert(!kit.dispatch({type:'upgrade',uid:'gear_1'}).ok)
go(0,5,kit)
assert(kit.dispatch({type:'upgrade',uid:'gear_1'}).ok)
assert.equal(kit.state.items[0].upgrade,1)
for(const key of ['lotus','mirror','oboro']){
  assert(kit.dispatch({type:'katanaPreset',key}).ok)
  assert.equal(G.arsenal.preset(kit.state),key)
}
assert(!kit.dispatch({type:'weaponDeck',kind:'apply',cards:[]}).ok)
const custom=kit.state.deck.slice()
custom[0]='katana_lotus_spark'
assert(kit.dispatch({type:'weaponDeck',kind:'apply',cards:custom}).ok)

// Drafts, filtering and undo must never modify the equipped deck or the save.
{
  const {deckDraft,deckLibrary}=await import('./dist/deck-editor.js')
  const mem={...storage,[slot]:null},run=newRun(783,mem)
  run.begin()
  const s=run.state,initial=mem[slot],d=deckDraft(s,'katana')
  const library=opts=>deckLibrary(s,'katana',d.list,opts)
  for(const family of Object.keys(s.loadouts)){
    const draft=deckDraft(s,family),ids=deckLibrary(s,family,draft.list)
    assert.equal(ids.length,new Set(ids).size)
    assert(ids.every(id=>G.arsenal.fits(id,family)))
    assert(draft.list.every(id=>ids.includes(id)))
    assert(!draft.error&&!draft.dirty)
  }
  assert.equal(library({group:'lotus'}).length,8)
  assert.equal(library({group:'mirror'}).length,8)
  assert.equal(library({group:'mirror',kind:'finish'}).length,2)
  assert.equal(library({group:'mirror',kind:'starter'}).length,2)
  assert(!library({group:'link'}).includes('link_mirror_water'))
  assert.deepEqual(library({group:'lotus',query:'焚苑 天华'}),['katana_lotus_crown'])
  assert.deepEqual(library({group:'lotus',kind:'finish'}),['katana_lotus_crown'])
  assert.deepEqual(library({group:'link',kind:'random'}),['link_random_cold','link_random_hot'])
  for(const id of ['link_reset','link_style_lotus','soul_lord_0','katana_lotus_dew'])d.add(id)
  assert(!d.dirty&&!d.canUndo)
  const spark='katana_lotus_spark'
  d.add(spark);d.add(spark);d.add(spark)
  assert.equal(d.list.filter(k=>k===spark).length,3)
  assert.equal(library({sort:'count'})[0],spark)
  d.remove(spark,d.list.indexOf(spark))
  assert.equal(d.list[6],'katana_lotus_rain')
  d.undo()
  assert.equal(d.list[6],spark)
  d.replace([])
  assert(d.error&&!d.canRedo)
  d.undo();d.redo();d.undo()
  for(let n=0;n<6;n++)d.add('katana_basic')
  assert.equal(d.list.length,30)
  assert(!d.error)
  assert.deepEqual(s.loadouts.katana,G.arsenal.mixed.katana)
  assert.equal(mem[slot],initial)
  assert(run.dispatch({type:'weaponDeck',family:'katana',cards:d.list}).ok)
  assert(!d.dirty)
  assert.deepEqual(newRun(1,mem).state.loadouts.katana,d.list)
  d.undo()
  s.souls.red.soul_lord_0=s.souls.red.soul_lord_8=1
  d.add('soul_lord_0');d.remove('katana_basic')
  assert(d.addReason('soul_lord_8')&&!d.error)
}

// Death must restore the chosen safe room. The deployed storage envelope survives a reload.
const safe={...storage},risk=newRun(782347,safe)
risk.begin()
go(18,1,risk);assert(risk.interact().rest)
go(83,1,risk);assert.match(risk.interact().reason,/月影钥匙/)
go(44,1,risk);assert(!risk.interact().ok)
go(26,1,risk);assert(risk.interact().ok)
// This is the live Area 01 stage, not the legacy level-one weapon fixture.
assert.deepEqual([risk.state.battle.enemies[0].level,risk.state.battle.hp],[9,4529])
assert(kit.state!==risk.state)
let seen=false
for(let k=0;k<35&&risk.state.battle;k++){
  // Passing at zero heat now immediately returns control, so expose the player to a full cooldown.
  risk.state.battle.heat=100
  const r=act('endTurn',0,risk)
  assert(r.ok)
  if(cues(r.events,{type:'endTurn'},true).some(c=>c.kind==='enemy'&&c.hits.length))seen=true
}
assert(seen&&risk.state.gameOver)
const fallen=newRun(782347,safe)
assert.equal(fallen.receipt.outcome,'lose')
fallen.begin();fallen.leave()
assert.equal(fallen.state.node,18)
assert.equal(fallen.state.hp,fallen.state.maxhp)
assert.equal(map.at(fallen.place.x,fallen.place.z,fallen.place.y).id,18)
}
// Reload a partially cleared legacy room twice, with the second enemy selected.
{
  const old={getItem:storage.getItem,setItem:storage.setItem},test=newRun(2,old)
  test.begin();go(4,1,test)
  const data=JSON.parse(legacyBattleFixture(old[slot],test.state)),b=data.state.battle
  const [fallen,target]=b.enemies
  delete b.phaseVersion
  Object.assign(fallen,{monsterId:'mob_0_0',kind:'normal',hp:0,deathResolved:true})
  Object.assign(target,{monsterId:'mob_0_1',kind:'normal',hp:25,maxhp:100,lockHp:25,lockCast:{lock:true}})
  Object.assign(b,{monsterId:target.monsterId,enemyIndex:1,kind:'normal',heat:63,hp:25,maxhp:100})
  for(const id of G.court.roster)delete b.monsterData[id]
  old[slot]=JSON.stringify(data)
  const restored=newRun(2,old),live=restored.state.battle
  assert.equal(live.enemyIndex,1)
  assert.equal(live.hp,Math.round(live.maxhp/4))
  assert.equal(live.enemies[0].hp,0)
  assert.equal(live.heat,63)
  assert.deepEqual(live.hand,b.hand)
  assert.equal(live.monsterId,'court_raven')
  const e=live.enemies[1]
  assert(!('lockHp' in e)&&!('lockCast' in e)&&!e.violet&&!e.thresholdQueue.length)
  assert.equal(e.stage.hp,.4)
  assert.equal(G.court.limit(live,e).hp,.1)
  restored.begin();restored.save()
  const again=newRun(2,old).state.battle
  assert.equal(again.hp,live.hp)
  assert.equal(again.roomBossId,null)
}
const partySave={getItem:storage.getItem,setItem:storage.setItem}
const party=newRun(2,partySave)
party.begin();go(0,5,party);go(4,1,party)
const multi=party.state.battle
assert.equal(multi.enemies.length,2)
assert.notEqual(multi.enemies[0].monsterId,multi.enemies[1].monsterId)
assert(act('selectEnemy',1,party).ok)
const result=act('play',choose(party.state,'katana_basic'),party)
assert.equal(result.events.find(e=>e.type==='damage').target,multi.enemies[1].instanceId)
assert.equal(multi.enemies[0].hp,multi.enemies[0].maxhp)
// One wide strike can put both bosses in their own charging state.
G.effect(party.state,{op:'damage',targetMode:'all',mult:12},{source:'player',guaranteedHit:true})
assert(!G.afterAction(party.state).forcedTurn)
assert.equal(multi.turn,1)
assert(multi.enemies.every(e=>e.violet===Math.ceil(e.maxhp/2)&&e.hp<e.maxhp*.9&&!('lockHp' in e)))
assert.equal(multi.enemyIndex,1)
const [charging,broken]=multi.enemies
const beforeBreak=broken.hp,castHp=charging.hp
G.damageEnemy(party.state,broken.violet*1.2,'physical',{guaranteedHit:true})
G.afterAction(party.state)
assert(charging.violet&&!broken.violet&&broken.shattered)
assert.equal(charging.hp,castHp)
assert(broken.hp<beforeBreak&&multi.turn===1)
G.selectEnemy(party.state,0)
G.damageEnemy(party.state,20,'physical',{guaranteedHit:true})
assert(charging.violet>0&&charging.violet<G.court.shieldSize(charging))
party.save()
assert(!newRun(2,partySave).state.battle);const resumedPair=newRun(2,{...partySave,[slot]:legacyBattleFixture(partySave[slot],party.state)}).state.battle
assert.equal(resumedPair.enemies[0].violet,charging.violet)
assert(resumedPair.enemies[1].shattered&&resumedPair.shieldTurn===multi.turn)
const carry=act('endTurn',0,party)
assert(carry.ok&&!carry.events.some(e=>e.charged)&&charging.violet&&multi.turn===2)
const missed=G.setThreat(party.state,charging),beforeCast=party.state.hp
const expiry=act('endTurn',0,party)
assert.deepEqual(expiry.events.filter(e=>e.type==='enemy-windup'&&e.charged).map(e=>e.actor),[charging.instanceId])
assert.equal(beforeCast-party.state.hp,missed)
assert(!broken.shattered&&!charging.violet&&multi.turn===3)

// A lethal hit ends only the wave. Heat (including spent heat) stays until a real end-turn.
{
  const run=newRun(2,null),s=run.state
  run.begin();go(8,1,run)
  const b=s.battle
  b.enemies[0].hp=b.hp=1;b.heat=88;b.heatUsed=70
  const strike=act('play',choose(s,'katana_basic'),run);assert(strike.ok)
  assert.deepEqual([b.wave,b.turn,b.heat,b.heatCap,b.heatUsed],[2,1,100,100,70])
  assert.equal(b.events.filter(e=>e.type==='overheat').length,1)
  assert(!strike.events.some(e=>e.type==='cooling'||e.type==='enemy-windup'))
  assert(act('endTurn',0,run).ok)
  assert.deepEqual([b.wave,b.turn,b.heat,b.heatUsed],[2,2,0,0])
}
{
const waves=newRun(2,null)
waves.begin();go(8,1,waves)
const sequence=waves.state.battle
assert.equal(sequence.waves.length,2)
for(let n=0;waves.state.battle&&n<24;n++){
  assert(sequence.enemies.every(e=>e.reflectionOf?e.kind==='reflection'&&e.actionCount===0:e.kind==='boss'&&G.court.roster.includes(e.monsterId)&&Number.isFinite(e.rage)))
  assert(act('auto',0,waves).ok)
}
assert(sequence.allDefeated.every(e=>!e.reflectionOf))
assert.equal(sequence.wave,3)
assert.equal(waves.receipt.outcome,'win')
assert(sequence.allDefeated.every(e=>waves.state.bestiary[e.monsterId].seen>0))
console.log('Gear, checkpoints, defeat, targeting, independent purple shields, waves and saves passed.')
}
// Play through the area without changing character, enemy, deck or reward data.
const won=[],played=new Set()
function checkClips(clips){
  for(const clip of clips){
    played.add(clip.kind)
    assert(Number.isFinite(clip.span)&&clip.span>0)
    assert(clip.hits?.every(hit=>hit.at<clip.span)??true)
  }
}
// Hammer builds can clear the entire seeded tour before an opponent acts.
// The unbroken ward above guarantees a real charged attack against the player.
const releaseClips=cues(expiry.events,{type:'endTurn'},false).filter(c=>c.kind==='enemy')
assert(releaseClips.some(c=>c.release&&c.source===charging.instanceId&&
  c.hits.some(h=>h.type==='damage'&&h.target==='player')))
checkClips(releaseClips)
function resolve(){
  const b=s.battle
  for(let n=0;s.battle&&n<55;n++){
    if(!b.roomBossId)assert(b.enemies.every(e=>e.reflectionOf?e.kind==='reflection'&&e.actionCount===0:e.kind==='boss'&&G.court.roster.includes(e.monsterId)))
    // For a continuous formation, actually play the next recommended card.
    // Whole-turn Auto can choose to stop after a finisher; arrivals never
    // supply a free cooled hand. Unrelated single encounters still use Auto.
    let pick={type:'auto'}
    if(b.waves.length||b.wave>1){
      const shield=b.enemies.findIndex(e=>e.hp>0&&e.violet)
      if(shield>=0&&!b.enemies[b.enemyIndex].violet)assert(j.dispatch({type:'selectEnemy',index:shield}).ok)
      const i=G.combos.hint(s,true)
      pick=i<0?{type:'endTurn'}:{type:'play',index:i}
    }
    const a=j.dispatch(pick)
    assert(a.ok,a.reason)
    checkClips(cues(a.events,pick,!!b.roomBossId))
  }
  assert(!s.battle&&!s.gameOver,JSON.stringify({monster:b.monsterId,room:s.node,hp:s.hp,wins:won.length,turn:b.turn}))
  won.push(j.receipt.monster)
  j.leave()
}
for(const t of map.tiles.values()){
  if(t.zone.type.includes('Boss'))continue
  if(t.zone.tideWing&&!map.curtain.depthSeal.open){
    assert.equal(j.enter(t,0)?.ok,false,'early map sweep entered the sealed wing')
    continue
  }
  const res=j.enter(t,0)
  if(res)assert(res.ok,res.reason)
  if(!s.battle&&j.prompt()){
    const inspection=j.prompt().startsWith('检查')||j.prompt()==='查看水脉沉闸'||j.prompt()==='查看锁住的检修梯'
    assert.equal(j.interact().ok,!inspection,j.current().name)
  }
  if(s.battle)resolve()
}
assert(s.explorationAbilities.double_jump)
assert(won.length>=3,JSON.stringify(won))
// Wear the best usable drops before hunting the full roster.
for(const slot of Object.keys(G.SLOT_NAMES)){
  const best=s.items.filter(g=>g.slot===slot&&!g.loan&&g.levelRequired<=s.lv).sort((a,b)=>G.gearScore(b)-G.gearScore(a))[0]
  if(best&&best.uid!==s.equipment[slot])assert(j.dispatch({type:'equip',uid:best.uid}).ok)
}
// Walking the map also samples the random regional roster; jumping directly
// to each event cell above deliberately does not add travel distance.
const hunt=map.zones.get(488).cells.find(t=>t.cell===5)
for(let n=0;n<90&&(n<50||!G.court.roster.every(id=>s.bestiary[id]?.kills>0));n++){
  if(n%5===0||s.hp<s.maxhp*.8){go(18);assert(j.interact().rest)}
  j.enter(hunt,0)
  for(let step=0;!s.battle&&step<24;step++)j.walkRisk({...hunt,y:hunt.h},0,7.6)
  assert(s.battle?.encounterContext.roaming);resolve()
}
assert(G.court.roster.every(id=>s.bestiary[id]?.kills>0))
assert(!s.demoComplete&&!s.relics.includes('月影钥匙'))
assert(s.lv>1)
go(18);assert(j.interact().rest)
for(const uid of Object.values(s.equipment))if(uid)while(j.dispatch({type:'upgrade',uid}).ok){}
go(83);assert.match(j.bossReason(),/月影钥匙/);assert(!j.interact().ok&&!s.battle)
for(const id of [26,83,44,45,46]){
  go(18);assert(j.interact().rest)
  go(id);assert(j.interact().ok)
  const expected=id===26?'lord_0':id===83?'secret_0_3':'secret_0_'+(id-44)
  assert.equal(s.battle.monsterId,expected)
  resolve()
  if(id===26){
    assert(s.relics.includes('月影钥匙')&&!s.bossCopies.boss_lord_0&&!s.souls.red.soul_lord_0&&s.fragments.lord_0>0)
    assert(!s.permanent.charmUnlocked)
    const replay=newRun(782347,{...storage}),site=map.zones.get(26).bossTile
    replay.begin()
    go(26,1,replay)
    assert(replay.clearedBoss(site)&&!replay.prompt())
    go(26,site.cell,replay)
    assert(!replay.interact().ok&&replay.bossReason())
    replay.state.serverClockOffset=86400000
    assert.match(replay.prompt(),/^再次挑战/)
    assert(!replay.state.battle&&replay.interact().ok)
    assert.equal(replay.state.battle.roomBossId,'lord_0')
  }else if(id===83){
    assert.equal(s.bossCopies.boss_lord_0,1);assert.equal(s.souls.red.soul_lord_0,1)
    const contract=newRun(782347,{...storage}),body=contract.state
    contract.begin()
    assert(contract.dispatch({type:'extraDeck',id:'boss_lord_0',delta:1}).ok)
    go(44,1,contract);assert(contract.interact().ok)
    assert(G.extraReason(body,'boss_lord_0'))
    for(let i=0;i<12&&G.extraReason(body,'boss_lord_0');i++){
      const index=G.combos.hint(body)
      assert(act('play',index,contract).ok)
    }
    assert.equal(G.extraReason(body,'boss_lord_0'),'')
    const action={type:'bossCard',id:'boss_lord_0'}
    const cast=contract.dispatch(action)
    assert(cast.ok&&!contract.dispatch(action).ok)
    const stages=cues(cast.events,action,true)
    assert(stages[0].kind==='portrait'&&stages[1].hits[0].target==='unit_0')
    assert(!j.interact().ok)
  }
}
const contracts=s.bossCopies.boss_lord_0
go(83)
assert.match(j.bossReason(),/重生/);assert(!j.interact().ok)
assert.equal(contracts,1);assert.equal(s.souls.red.soul_lord_0,1)
assert(s.bestiary.secret_0_3.kills&&s.bestiary.lord_0.kills)
assert.equal(s.trials.evolution_boss_lord_0.stage,3)
for(const kind of ['strike','enemy','portrait','vanish','warning','break'])assert(played.has(kind),kind)
console.log(won.length-5+' field encounters, lord victory, independent peony duel, respawn lock and all three trials passed.')


const {opponents,availableOpponents,practice,disciplines}=await import('./dist/practice.js')
{
  const id='secret_8_3',mem={getItem:storage.getItem,setItem:storage.setItem},run=newRun(782347,mem)
  enterCity(run)
  const hall=run.area(8).zones.get(35),at=hall.bossTile
  run.state.cleared['8:35']=true // The old patrol shouldn't hide the duel.
  assert(run.travel(8,{x:at.x,y:at.h,z:at.z},0).ok)
  assert.equal(run.current().name,'羽冠执剑堂')
  assert(!run.clearedBoss(at)&&run.interact().ok)
  const s=run.state,b=s.battle,e=b.enemies[0],half=Math.round(e.maxhp/2)
  assert.equal(b.roomBossId,id)
  assert.equal(G.answerSkill(s,e).id,'makoto_cut')
  const hit=(s,fixed)=>G.damageEnemy(s,0,'physical',{source:'player',fixed})
  hit(s,2*e.maxhp);hit(s,100)
  assert.equal(e.hp,half)
  assert(G.afterAction(s).ok)
  const actor=createFoe(id,{})
  actor.id=id
  const cast=new Map([[e.instanceId,actor]])
  const clips=cues(b.events,{type:'play'},true,cast)
  assert.equal(clips.filter(c=>c.move==='Ascend').length,1)
  assert.equal(G.answerSkill(s,e).id,'makoto_wing_cut')
  run.save()
  assert(!newRun(7,mem).state.battle);mem[slot]=legacyBattleFixture(mem[slot],s) // historical phase-2 continuity, not a new midbattle write
  const loaded=newRun(7,mem),state=loaded.state,foe=state.battle.enemies[0]
  loaded.begin()
  assert.equal(foe.stage.id,'phase_2')
  assert.equal(G.bossArtPhase(state,foe),'special')
  hit(state,foe.violet)
  assert(foe.shattered&&foe.hp===half)
  assert(G.afterAction(state).ok&&loaded.dispatch({type:'endTurn'}).ok)
  assert.equal(foe.stage.form,'fury')
  assert(!state.battle.events.some(v=>v.type==='enemy-windup'&&v.skillId==='phase_2'))
  const contractInventory=()=>JSON.stringify([state.bossCopies,state.bossGrowth,state.summonOwned,state.summonDecks])
  const priorContracts=contractInventory()
  for(let i=0;state.battle&&i<30;i++)assert(loaded.dispatch({type:'auto'}).ok)
  assert.equal(loaded.receipt.outcome,'win')
  assert.equal(contractInventory(),priorContracts,'Makoto must not award or modify any summon contract')
  assert.equal(state.bestiary[id].kills,1)
  assert(!state.bosses['8:42']&&!state.trials.evolution_boss_lord_8)
  const encountered=structuredClone(state) // Published by the real victory; before the optional rematch.
  const back=loaded.leave()
  assert(loaded.enter(back,back.yaw).ok)
  assert(loaded.bossReason().includes('重生'))
  state.realWorld.bossCycles[id].readyAt=1
  assert(loaded.interact().ok&&!state.battle.enemies[0].stage)
  const fresh=newRun(73,null).state,hidden=practice(fresh)
  assert(!availableOpponents(fresh,8).includes(id))
  assert.equal(artbookUrl(fresh),'./artbook/index.html')
  hidden.match(id,'repeat',3)
  assert.notEqual(hidden.state.battle.enemies[0].monsterId,id)
  assert(!fresh.bestiary[id])
  assert(availableOpponents(encountered,8).includes(id))
  assert.equal(artbookUrl(encountered),'./artbook/index.html?duel')
  const spar=practice(encountered)
  spar.match(id,'repeat',3)
  const events=spar.dispatch({type:'endTurn'}).events
  const windup=events.find(v=>v.skillId==='phase_3'&&v.type==='enemy-windup')
  assert.equal(windup.hits,5)
  const final=cues(events,{type:'endTurn'},true,new Map([[windup.actor,actor]])).find(c=>c.move==='Eclipse')
  assert.deepEqual(final.hits.map(h=>Math.round(h.at*60)),[35,53,71,90,152])
  for(const [stage,phase,move,hits] of [[0,'charge','Plunge',2],[4,'ultimate','Eclipse',5]]){
    spar.match(id,'repeat',stage)
    const b=spar.state.battle,unit=b.enemies[0]
    b.heat=53
    for(const u of [unit,b])Object.assign(u,{bossMode:'burst',burstCount:3,burstRemaining:1,atb:1000})
    const action={type:'endTurn'},events=spar.dispatch(action).events
    const attack=cues(events,action,true,new Map([[unit.instanceId,actor]])).find(c=>c.kind==='enemy')
    assert.deepEqual([attack.move,attack.phase,attack.hits.length],[move,phase,hits])
  }
  for(const [key,p] of Object.entries(catalog.monsters[id].phases)){
    assert.equal(illustration(id,key),'./'+p.art)
    assert(fs.existsSync('dist/'+p.art))
  }
  actor.release()
}
await import('./check-rimepyre.mjs')
await import('./check-tidemaw.mjs')
await import('./check-bellwarden.mjs')
const {isPracticeRaid}=await import('./dist/rules/practice-raids.js')
const roster=opponents.flat()
// The 128 ground rigs share plates and foot contacts. Raid GLBs have their own rig checks.
const playable=new Set(roster.filter(id=>!isPracticeRaid(id))),landings=new Set(),performances=new Map()
assert.equal(new Set(roster).size,roster.length)
assert(roster.includes('raid_vesperlich')&&roster.includes('raid_rimepyre')&&roster.includes('raid_tidemaw')&&roster.includes('raid_bellwarden'))
assert.equal(playable.size,129)
assert.equal(roster.length,133)
assert.deepEqual(opponents[8].slice(0,2),['lord_8','secret_8_3'])
assert.deepEqual(opponents[9],['secret_9_0'])
assert.deepEqual(opponents[0].slice(0,2),['lord_0','secret_0_3'])
for(const image of [likeness,id=>'./designs/'+id+'.webp']){
  const hashes=new Set()
  for(const id of roster){
    const bytes=fs.readFileSync('dist/'+image(id))
    assert.equal(bytes.toString('ascii',8,12),'WEBP',id)
    const hash=createHash('sha256').update(bytes).digest('hex')
    assert(!hashes.has(hash),'duplicate boss art '+id)
    hashes.add(hash)
  }
}
const mat=Object.fromEntries(fs.readdirSync("dist/textures").map(k=>[k.replace(/\.webp$/,"").split("-").pop(),new T.Texture()]))
const regional=Object.keys(catalog.monsters).filter(id=>catalog.monsters[id].zone>0)
assert.equal(regional.length,114)
// Makoto uses authored break and recovery clips on a single skin.
// The tier tests exercise his wing, facial expressions and weapon socket.
const plated=new Set([...playable].filter(id=>id!=='secret_8_3'))
assert.equal(plated.size,128)
for(const id of [...regional.filter(id=>plated.has(id)),...G.court.roster,"mob_0_0","corridor_cc003","corridor_cc004","corridor_cc005","mob_0_1","corridor_cc007","mob_0_2","corridor_cc009","corridor_cc010","corridor_ch3007","lord_0","secret_0_0","secret_0_1","secret_0_2","secret_0_3"]){
 const m=createFoe(id,mat)
 const look=designs[id]?.key||(id.startsWith('court_')?id.slice(6):'')
 if(look)assert(Number.isInteger(wardrobe(look).tile),id)
 assert.equal(m.lordScale,/^lord_\d+$/.test(id)?3.5:id==='secret_0_3'?2.92:id==='secret_9_0'?2.56:0,id)
 assert.equal(m.root.scale.y,1,'unscaled incarnation '+id)
 if(catalog.monsters[id]?.zone>0)assert(m.style?.key,id)
 m.pose(3)
 m.root.updateMatrixWorld(true)
 const bounds=new T.Box3().setFromObject(m.root)
 const dims=bounds.getSize(new T.Vector3())
 let triangles=0,wisteria=false
 m.root.traverse(obj=>{
   if(!obj.isMesh)return
   if(obj.material.defines?.WISTERIA_SILK)wisteria=true
   for(const a of Object.values(obj.geometry.attributes))assert(a.array.every(Number.isFinite),id)
   triangles+=(obj.geometry.index?.count||obj.geometry.attributes.position.count)/3
 })
 assert.equal(wisteria,id==='secret_0_3',id+' hidden fox palette')
 assert(dims.y>1&&dims.y<3&&triangles>(catalog.monsters[id]?.bossRules?400000:15000),id)
 for(const pose of [[1,1,0,0,0],[2,0,1,0,0],[3,0,0,1,0],[4,0,0,0,.86]]){
   m.pose(...pose,0,0,id+'_pursuit',1.45)
   m.root.updateMatrixWorld(true)
   m.root.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),id))
 }
 if(playable.has(id)){
   const bone=name=>m.root.getObjectByName(name)?.getWorldPosition(new T.Vector3())
   const plates=[]
   m.root.traverse(o=>{if(o.name.startsWith('armor '))plates.push(o)})
   assert(plates.length>=6,id+' missing breakable armour')
   m.pose(1)
   const owner=plates.map(p=>p.parent)
   // In the portrait camera an oversized rigid cap can cover the face.
   for(const p of plates)if(p.parent.name.startsWith('shoulder ')){
     assert(!['lord_0','secret_0_3'].includes(id),'the fox wears hanging silk at the upper arms')
     for(const part of p.children[0].children){
       const xyz=part.geometry.attributes.position
       for(let i=0;i<xyz.count;i++)assert(Math.hypot(xyz.getX(i),xyz.getZ(i))<.15,id+' shoulder silhouette')
     }
   }
   if(id==='lord_0'||id==='secret_0_3')for(let i=-4;i<=4;i++)assert(m.root.getObjectByName('plume '+i),'missing fox tail '+i)
   const upright=bone('knee -1')
   const signature=()=>['knee -1','knee 1','wrist -1','wrist 1','elbow -1','elbow 1']
     .flatMap(name=>bone(name)?.toArray().map(n=>Math.round(n*25))||[]).join(',')
   const hat=m.root.getObjectByName('rose hat')
   const standing=m.face.localToWorld(new T.Vector3(0,163,3)).y
   // At 60 fps a flipped IK solution moves a wrist by half a metre in one frame.
   const joints=['wrist -1','wrist 1','elbow -1','elbow 1'].map(name=>m.root.getObjectByName(name))
   let previous
   for(let f=0;f<=60;f++){
     const t=f/60,q=t/2.24
     m.pose(t,fade(q,0,.33),0,0,0,0,0,'phase_2',0,null,2,fade(q,.06,.417),q)
     if(hat){
       const eyes=m.face.localToWorld(new T.Vector3(0,162.3,7))
       const brim=hat.localToWorld(new T.Vector3(0,-3.21,28))
       assert(brim.y>eyes.y+.04,id+' hat obscures gaze during collapse')
     }
     const current=joints.map(j=>j.getWorldPosition(new T.Vector3()))
     if(previous)assert(current.every((pt,i)=>pt.distanceTo(previous[i])<.12),id+' arm discontinuity')
     previous=current
   }
   for(const t of [0,1.25,3.1]){
     m.pose(t,0,0,0,0,0,0,'phase_2',0,null,2,1)
     m.root.updateMatrixWorld(true)
     const head=m.face.localToWorld(new T.Vector3(0,163,3))
     assert(head.y>.325&&head.y<standing-.26,id+' lower the head')
     assert(plates.every(p=>p.parent===m.root&&p.position.y>0&&p.visible),id+' loose plates')
     for(const s of [-1,1]){
       const knee=bone('knee '+s),foot=bone('ankle '+s)
       if(knee){
         const kneeling=Math.abs(knee.y-.064)<.004
         // Seated on one hip, the upper knee rests on the other with its shin on the floor.
         const folded=knee.y<.16&&foot.y<.07
         assert(knee.y>.059&&(kneeling||folded||Math.abs(foot.y-.096)<.005),id+' airborne leg')
       }
       assert(bone('wrist '+s).y>.016&&bone('elbow '+s).y>.044,id+' arm through floor')
     }
     if(id==='secret_0_0'){
       assert(Math.abs(bone('knee -1').y-.064)<.005&&Math.abs(bone('wrist -1').y-.022)<.005)
       assert(Math.abs(bone('ankle 1').y-.096)<.004&&bone('wrist 1').y>.41)
     }
   }
   const pose=signature()
   assert(!landings.has(pose),id+' repeats a landing')
   landings.add(pose)
   m.pose(3.1,0,0,0,0,1)
   assert.equal(signature(),pose,id+' shield break')
   // The head dips and elbows yield on defeat, but the base must stay fixed.
   const support=bone('knee -1')||bone('shoulder -1')
   m.pose(3.1,0,0,0,.49)
   assert(support.distanceTo(bone('knee -1')||bone('shoulder -1'))<.039,id+' defeat')
   assert(m.face.localToWorld(new T.Vector3(0,163,3)).y<standing-.26,id+' defeat height')
   m.pose(2,0,0,0,0,0,0,'',0,null,2)
   m.pose(2,0,0,0,0,1,0,'',0,null,2)
   assert(plates.every(p=>!p.visible),id+' debris came back on stagger')
   m.pose(2,0,0,0,0,1,0,'',0,null,3)
   assert(plates.every(p=>!p.visible),id+' armour returned after phase 2')
   const score=m.post.score
   for(const weak of [false,true]){
     const stage=weak?3:2
     const moves=weak?['rise','idle','hit','open','follow']:['rise','idle','hit','open','follow','charge','final']
     for(const key of moves){
       m.post.reset()
       const clip=key==='rise'?{kind:'rise',span:weak?1.27*score.seconds+.37:.91*score.seconds}:
         score[key]&&key!=='hit'?{kind:'enemy',stroke:score[key],impact:.49,last:.902,span:1.401}:null
       const poses=[],span=clip?.span||(key==='hit'?.97:3.1)
       for(let f=0;f<=14;f++){
         const age=f*span/14,t=1.37+age
         const frame=m.post.sample(t,stage,clip,age,weak)
         m.pose(t,0,0,0,0,0,0,'',0,null,stage,0,1,frame)
         if(!f&&key==='hit')m.post.hit(t,1.22)
         if(key==='rise'&&(!f||f===14))assert.equal(frame.low,f?0:1)
         const left=bone('knee -1'),right=bone('knee 1')
         if(left)assert(Math.min(left.y,right.y)>.05,id+' knee below floor · '+key)
         assert(joints.every(j=>j.getWorldPosition(new T.Vector3()).y>0),id+' arm below floor · '+key)
         assert(plates.every(p=>!p.visible))
         poses.push(signature())
       }
       const name=stage+' '+key
       if(!performances.has(name))performances.set(name,new Set())
       performances.get(name).add(poses.join('/'))
       const t=1.37+span,rest=m.post.sample(t,stage,null,0,weak)
       m.pose(t,0,0,0,0,0,0,'',0,null,stage,0,1,rest)
       assert.equal(poses.at(-1),signature(),id+' snap at end · '+name)
     }
   }
   m.pose(1)
   assert(plates.every((p,i)=>p.visible&&p.parent===owner[i]),id+' armour did not reset')
   if(upright)assert(upright.distanceTo(bone('knee -1'))<1e-5,id+' stance did not reset')
 }
 if(id.startsWith('secret_0_')){
   const foe={monsterId:id,violet:12,stage:{id:'phase_2'}}
   assert.equal(G.bossArtPhase({battle:{}},foe),'broken')
   foe.stage.id='phase_3'
   assert.equal(G.bossArtPhase({battle:{}},foe),'charge')
 }
 m.release()
}
assert.equal(landings.size,plated.size)
for(const [key,tracks] of performances)assert.equal(tracks.size,plated.size,'duplicate motion · '+key)
console.log(performances.size*plated.size+' post-break trajectories, both recoveries, foot clearance and returns to guard passed.')
console.log(plated.size+' distinct grounded poses, breakable plates, recovery and finite enemy transforms.')

// Sample the two actual combat cameras, including skip, phase change and release.
const vs=newRun(36,null)
vs.begin()
assert(vs.dispatch({type:'weaponDeck',cards:[...Array(15).fill('katana_basic'),...Array(3).fill('katana_combo'),'katana_leap','katana_swallow']}).ok)
go(8,1,vs) // fixed three-wave guard, not an obsolete ordinary post
const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,1.62,.035,180)
const hero=createYinling(mat,solidKit(JSON.parse(input('sculta.json'))))
scene.add(hero.root)
const sounds=[],hits=[],beats=[]
const distance={valueAsNumber:1.62}
const motion={checked:true}
const createCombat=trip=>createDuel({scene,camera,hero,tex:mat,trip,distance,world:{stages:[172,268]},motion,
  lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:s=>sounds.push(s)}})
let duel=createCombat(vs)
let tick=0
function frame(){
  const view=duel.update(tick+=1/30,1/30)
  assert(Number.isFinite(view.depth))
  assert(camera.matrixWorld.elements.every(Number.isFinite))
  return view
}
function idle(frames=300,card){
  for(let n=0;n<frames&&duel.locked;n++)frame()
  assert(!duel.locked,card);frame()
}
duel.begin({beat:c=>beats.push(c),hit:(h,p)=>{assert(p.toArray().every(Number.isFinite));hits.push(h)},boost(){},complete(){}})
assert(frame().transition>0)
idle()
assert(camera.position.z>hero.root.position.z+2.5)
assert(camera.getWorldDirection(new T.Vector3()).z<-.78)
duel.switchView();frame()
assert(Math.abs(camera.position.z-hero.root.position.z)<.12)
duel.switchView();frame()
for(let i=0;i<5;i++){
  const action={type:'play',index:choose(vs.state,'katana_basic')}
  const res=vs.dispatch(action)
  assert(res.ok);duel.run(res.events,action)
  if(i===1)duel.skip()
  if(i<3){idle();continue}
  // In portrait the grounded dash must stay in shot. The insert ends before the first debit.
  camera.aspect=.46
  const origin=hero.root.position.clone(),before=hits.length
  let furthest=origin.z,insert=false,returned=false,flashes=0
  for(let n=0;duel.locked&&n<120;n++){
    const {depth,rift}=frame()
    if(rift.w<0&&Math.abs(rift.z)<.029)flashes++
    const p=hero.root.position
    if(i===3){
      assert(!depth&&camera.position.z>5)
      assert(p.y<.01&&p.z>-1.35)
      furthest=Math.max(p.z,furthest)
    }else if(depth){
      assert(!returned&&hits.length===before)
      insert=true
    }else if(insert)returned=true
    const focus=depth?hero.grip:hero.head
    const {x,y}=focus.getWorldPosition(new T.Vector3()).project(camera)
    assert(Math.abs(x)<.88&&Math.abs(y)<.88)
  }
  assert(!duel.locked&&hero.root.position.z<1)
  if(i===3)assert(furthest-hero.root.position.z>.88)
  else assert(returned&&flashes&&hits.length===before+3)
  frame()
}
assert.deepEqual(beats.filter(c=>c.form).map(c=>c.form),[1,2,3,4,5])
assert.deepEqual(sounds.filter(s=>['slide','sheathe','rift'].includes(s)),['slide','sheathe','rift','rift','rift'])
assert.equal(beats.find(c=>c.form===4).pierce,true)
assert(vs.state.battle.hp<vs.state.battle.maxhp)
assert.equal(vs.state.battle.heat,27)
const chainState=()=>[vs.state.battle.comboHits,vs.state.battle.scale,vs.state.battle.formIndex,vs.state.battle.strikes]
assert.equal(vs.state.battle.comboHits,7)
const beforeWait=chainState()
for(let i=0;i<54;i++)duel.update(tick+=1/30,1/30,3)
assert(hero.root.position.z<1&&vs.state.battle.comboHits===7)
for(let i=0;i<23;i++)frame()
assert.deepEqual(chainState(),beforeWait)
assert(hero.root.position.z<1)
const passTurn=vs.dispatch({type:'endTurn'})
assert(passTurn.ok)
duel.run(passTurn.events,{type:'endTurn'});idle()
for(let i=0;i<15;i++)frame()
assert.deepEqual(chainState(),[0,100,0,0])
assert(Math.abs(hero.root.position.z-2.13)<.002)
duel.close()
// Fixed level-one weapon/animation benchmark: the exact legacy shield timing
// belongs to its original target, not the stronger live campaign encounter
// (covered by check-area01-crown-smoke and the real campaign cohorts).
const {openLegacyWeaponFox}=await import('./weapon-benchmark-fox.mjs')
const lord=newRun(2,null)
lord.begin();openLegacyWeaponFox(G,lord)
duel=createCombat(lord)
duel.begin({beat:c=>beats.push(c),hit:h=>hits.push(h),boost(){},complete(){}})
assert(frame().transition<0)
duel.skip()
// Healing also reaches the hit callback, so look past it to the last blow.
const lastBlow=()=>hits.findLast(h=>h.type==='damage')
for(let i=0;i<15;i++){
  const b=lord.state.battle
  if(b.enemies[0].violet&&lastBlow()?.violet)break
  const action={type:'play',index:G.combos.hint(lord.state)}
  const res=lord.dispatch(action)
  assert(res.ok);duel.run(res.events,action);idle()
}
assert(sounds.includes('seal')&&sounds.includes('deflect'))
const charge=lord.state.battle.enemies[0]
assert(charge.hp<Math.round(charge.maxhp*.9)&&charge.violet<G.court.shieldSize(charge))
assert(lastBlow().hp===0&&lastBlow().violet>0)
assert(beats.some(c=>c.kind==='warning'&&c.label.includes('90%')))
assert(charge.atb===0)
// Lastlight may legally clear all heat on the same blow that reaches the
// ward. Exercise actual cooling with a legal heating card, not fabricated heat.
if(lord.state.battle.heat===0){
  const s=lord.state,b=s.battle
  const index=b.hand.findIndex((uid,i)=>{const d=G.definition(s,uid);return d?.move&&!d.link&&!d.move.finish&&!G.cardReason(s,i)&&G.combos.plan(s,d,i).heat>0})
  assert(index>=0,'a legal heating card is available at the ward')
  const action={type:'play',index},result=lord.dispatch(action)
  assert(result.ok);duel.run(result.events,action);idle()
  assert(b.heat>0&&charge.violet>0,'the ward holds with real heat to cool')
}
const shieldWindow=lord.dispatch({type:'endTurn'})
assert(shieldWindow.ok&&!shieldWindow.events.some(e=>e.type==='enemy-windup'&&e.charged))
const shieldCooling=shieldWindow.events.filter(e=>e.type==='cooling').reduce((sum,e)=>sum+e.span,0)
assert(Number.isFinite(shieldCooling)&&shieldCooling<60)
duel.run(shieldWindow.events,{type:'endTurn'});idle(300+Math.ceil(shieldCooling*30))
assert(charge.violet>0)
const priorWard=charge.stage.id,queued=charge.thresholdQueue.slice(),turn=lord.dispatch({type:'endTurn'})
const windup=turn.events.findIndex(e=>e.type==='enemy-windup'&&e.charged&&e.skillId===priorWard)
assert(windup>=0,'the original shield fires exactly its own charged skill')
assert(shieldWindow.events.some(e=>e.type==='cooling'&&e.to===0))
assert.equal(lord.state.battle.heat,0)
duel.run(turn.events,{type:'endTurn'});idle()
// One strong multihit can cross more than the 90% threshold. The old
// ward is gone; only an actual later queued stage may install a fresh ward.
const nextWard=turn.events.slice(windup+1).find(e=>e.type==='boss-phase'&&e.actor===charge.instanceId)
if(nextWard){
  assert(queued.length>0&&nextWard.id!==priorWard)
  assert.equal(charge.stage.id,nextWard.id)
  assert.equal(charge.violet,G.court.shieldSize(charge));assert.equal(charge.violet,nextWard.violet)
}else assert.equal(charge.violet,0)
duel.close()
assert(hero.root.children[0].children.every(o=>o.layers.isEnabled(0)))
// Actual HUD effects: 天际 drains real HP before the fox raises its shield; then chain directly into 翼展.
const guard=newRun(12,null),bonuses=[],butterfly=[]
guard.begin();assert(guard.dispatch({type:'armWeapon',family:'daggers'}).ok)
assert(guard.dispatch({type:'katanaPreset',key:'swarm',family:'daggers'}).ok)
openLegacyWeaponFox(G,guard)
duel=createCombat(guard)
duel.begin({beat(){},hit(h){butterfly.push(h)},complete(){},boost:(who,id,n)=>bonuses.push([who,id,n])})
duel.skip()
assert.match(G.cardReason(guard.state,choose(guard.state,disciplines.swarm.cards[2])),/日炎和月华/)
Object.assign(guard.state.battle,{sun:100,moon:100,sunTurn:guard.state.battle.turn,moonTurn:guard.state.battle.turn,heat:60})
guard.state.hp=50
for(const id of [4,5].map(i=>disciplines.swarm.cards[i])){
  const play=act('play',choose(guard.state,id),guard)
  assert(play.ok,play.reason)
  duel.run(play.events,{type:'play'});idle()
}
assert.deepEqual([guard.state.battle.heat,guard.state.battle.heatUsed],[60,0])
assert.equal(butterfly.filter(h=>h.type==='damage').length,7)
assert.equal(butterfly.filter(h=>h.type==='heal').length,2)
assert(!bonuses.some(([,type])=>type==='charge'))
assert(bonuses.every(([,type,n])=>Number.isFinite(n)),JSON.stringify(bonuses))
duel.close()
console.log('Third-person view, first-person option, five forms, portrait framing, saved stair height, stacked buffs and phase transitions passed.')

// Keep both heads and the boss footprint in frame at either zoom limit.
for(let zone=0;zone<9;zone++){
  const run=newRun(16,null)
  enterCity(run)
  // Before this feature, the front gate in all-cards opened Atlas access to
  // every lord arena, including the chapel. Model that legal legacy access
  // only for this throwaway camera fixture; never grant any boss win or seal.
  run.state.roomExploration.chapterTwoSealRoute.legacyChapel=true
  const room=Array.from(run.area(zone).zones.values()).find(r=>r.type==='主Boss')
  const {x,h:y,z}=room.cells[0]
  assert((zone===1?run.enter({x,y,z},0):run.travel(zone,{x,y,z},0)).ok&&run.interact().ok)
  assert.equal(run.state.battle.enemies[0].monsterId,'lord_'+zone)
  duel.begin({beat(){},complete(){}},run);duel.skip();frame()
  const boss=scene.children.find(o=>o.isGroup&&o.visible&&o.scale.y===(zone===0?1.72:3.5))
  assert(boss,'Missing giant in area '+zone)
  for(const aspect of [.46,1,1.6,2.16])for(const far of [.54,5.4]){
    camera.aspect=aspect
    distance.valueAsNumber=far
    frame()
    const feet=boss.position.clone().project(camera)
    // Measure the top of each silhouette. The horn tips sit well above the beast's eyes.
    const head=boss.localToWorld(zone===0?new T.Vector3(0,3.62,1.66):new T.Vector3(0,1.73,.08)).project(camera)
    const eye=zone===0?boss.localToWorld(new T.Vector3(0,2.48,2)).project(camera):head
    assert(Math.abs(eye.x)<.8&&eye.y<=head.y&&eye.y>feet.y)
    const heroHead=hero.head.getWorldPosition(new T.Vector3()).project(camera)
    assert(Math.abs(head.x)<.8&&head.y<.9&&head.y-feet.y>.68&&feet.y>-.47,'lord_'+zone+' '+[aspect,far,head.x,head.y,feet.y])
    assert(Math.abs(heroHead.x)<.8&&Math.abs(heroHead.y)<.6&&heroHead.x<head.x)
    if(aspect===1.6&&far===5.4){
      boss.updateMatrixWorld()
      assert.equal(duel.pick((1+eye.x)*.5,(1-eye.y)*.5),0)
      if(zone===0){
        // A real SkinnedMesh owns a pose-dependent sphere, unlike an ordinary mesh.
        const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-.01,0,0,.01,0,0,0,.01,0],3))
        g.setAttribute('skinIndex',new T.Uint16BufferAttribute(new Uint16Array(12),4))
        g.setAttribute('skinWeight',new T.Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0],4))
        const m=new T.SkinnedMesh(g,new T.MeshBasicMaterial()),bone=new T.Bone()
        m.add(bone);m.bind(new T.Skeleton([bone]));boss.add(m);boss.updateMatrixWorld(true)
        const mid=boss.localToWorld(new T.Vector3(0,1.81,0)).project(camera)
        const ray=T.Raycaster.prototype,intersect=ray.intersectObject
        let calls=0
        ray.intersectObject=function(...args){calls++;return intersect.apply(this,args)}
        const tap=visits=>{
          calls=0
          assert.equal(duel.pick((1+mid.x)*.5,(1-mid.y)*.5),0)
          assert.equal(calls,visits)
        }
        try{
          tap(1);assert(m.boundingSphere,'cold mesh must compute its own sphere')
          tap(0) // Sole viable target inside its ellipse; no intersections can change the winner.
          let custom=0
          m.raycast=function(...a){custom++;return T.SkinnedMesh.prototype.raycast.apply(this,a)}
          tap(1);assert.equal(custom,1);delete m.raycast
          // Don't change original raycast order even when the second target is already down.
          run.state.battle.enemies.push({instanceId:'query-only-dead',hp:0})
          try{tap(1)}finally{run.state.battle.enemies.pop()}
        }finally{
          ray.intersectObject=intersect;m.removeFromParent();m.skeleton.dispose();g.dispose();m.material.dispose()
        }
      }
    }
  }
  duel.close()
}
distance.valueAsNumber=1.62;camera.aspect=1.62
console.log('Nine giant lords, targeting and 72 camera framings passed.')

// Exercise the real equipment, cards and motion clocks against a throwaway opponent.
for(const id of ['lord_0','secret_0_0','secret_0_1','secret_0_2']){
  const art=new Set(Object.keys(catalog.monsters[id].phases).map(phase=>illustration(id,phase)))
  assert.equal(art.size,7)
  for(const path of art)assert(fs.existsSync('dist/'+path),path)
}
const releaseArt=catalog.monsters.lord_0.thresholds.map(skill=>{
  const e={type:'enemy-windup',name:skill.name,actor:'lord',skillId:skill.id,charged:true,artPhase:'ultimate'}
  return cues([e],{type:'endTurn'},true,new Map([['lord',{id:'lord_0'}]])).find(c=>c.kind==='portrait').phase
})
assert.deepEqual(Array.from(releaseArt),['charge','special','ultimate'])
assert.equal(illustration('lord_0'),'./art/moonbreaker.webp')
assert.equal(likeness('lord_0'),'./portraits/moonbreaker.webp')
assert.equal(likeness('lord_0',true),'./portraits/lord_0.webp')
for(const id of ['boss_lord_0','soul_lord_0','summon_lord_0_1'])
  assert.equal(face(catalog.cards[id]),'./art/lord_0.webp','Scarlet Moon keeps her contract and assist')
assert.equal(illustration('lord_0','ultimate',true),'./art/lord_0_ultimate.webp')
const forms=new Set(Array.from({length:5},(_,i)=>face(catalog.cards.katana_basic,i+1)))
assert.equal(forms.size,5)
for(const path of forms)assert(fs.existsSync('dist/'+path),path)
const field=newRun(73,null)
field.begin()
const savedBefore=JSON.stringify(field.state)
const pick=(drill,id)=>({type:'play',index:drill.state.battle.hand.findIndex(card=>G.katana.origin(drill.state,card)===id)})
// A long wait, camera changes and skipping a launch must leave the same target in the air.
for(const [id,minimum,skip] of [['court_bull',1,false],['lord_0',.7,true]]){
  const drill=practice(field.state)
  drill.match(id,'infinite',0)
  const b=drill.state.battle,original=new Set(scene.children)
  duel.begin({beat(){},hit(){},boost(){},complete(){}},drill)
  duel.skip();frame()
  const foe=scene.children.find(o=>!original.has(o)&&o.visible&&o.isGroup)
  // 升月 needs 20% heat, so open with two grounded cuts.
  for(const id of ['katana_basic','katana_combo']){
    const cut=pick(drill,id),res=drill.dispatch(cut)
    assert(res.ok&&!b.enemies[0].airborne,id)
    duel.run(res.events,cut);idle()
  }
  const launch=pick(drill,'katana_leap'),result=drill.dispatch(launch)
  assert(result.ok&&b.enemies[0].airborne,result.reason)
  duel.run(result.events,launch)
  if(skip)duel.skip()
  idle()
  const before=[b.comboHits,b.scale,b.heat,b.turn]
  for(const aspect of [.46,1.62]){
    camera.aspect=aspect
    for(let n=0;n<90;n++)frame()
    assert(foe.position.y>minimum&&b.enemies[0].airborne,id)
    assert.deepEqual([b.comboHits,b.scale,b.heat,b.turn],before)
    const head=foe.localToWorld(new T.Vector3(0,1.73,.08)).project(camera)
    assert(Math.abs(head.x)<.9&&Math.abs(head.y)<.9,id+' outside frame')
    duel.switchView()
  }
  if(id==='lord_0'){
    // Turn the endless drill into a real HP crossing, without manufacturing
    // a phase event. The previously launched target should never touch down
    // during the shield cue, even though the normal turn end below lands it.
    const e=b.enemies[0]
    b.sparring='repeat';b.hp=e.hp=Math.ceil(e.maxhp*.9)+1
    const cut=pick(drill,'katana_basic'),t=b.turn,result=drill.dispatch(cut)
    assert(result.ok&&result.events.some(x=>x.type==='boss-phase'&&x.id==='phase_1'))
    assert(e.airborne&&e.violet&&b.turn===t)
    const resolved=[e.hp,e.violet,b.turn,b.heat,b.comboHits,drill.state.rng]
    duel.run(result.events,cut)
    for(let n=0;duel.locked&&n<360;n++){
      frame()
      assert(foe.position.y>minimum,'the same-turn shield grounded an airborne boss')
    }
    assert(!duel.locked)
    assert.deepEqual([e.hp,e.violet,b.turn,b.heat,b.comboHits,drill.state.rng],resolved)
  }
  const turn=drill.dispatch({type:'endTurn'})
  assert(turn.ok&&!b.enemies[0].airborne&&!b.comboHits)
  duel.run(turn.events,{type:'endTurn'});idle()
  for(let n=0;n<15;n++)frame()
  assert(foe.position.y<.01,id+' still airborne')
  duel.close()
}
for(const id of roster){
  const player=structuredClone(field.state)
  if(id==='secret_8_3')player.bestiary[id]={seen:1,kills:0,misses:0}
  const drill=practice(player)
  drill.match(id,'repeat',2)
  const b=drill.state.battle,e=b.enemies[0]
  assert.equal(b.enemies.length,1)
  assert.equal(e.monsterId,id)
  assert.equal(e.name,catalog.monsters[id].name)
  assert.equal(drill.opening?.id,'phase_2')
  assert.equal(e.violet,G.court.shieldSize(e))
  assert.equal(e.hp,Math.round(e.maxhp*(id==='secret_8_3'?.5:.4)))
  assert.equal(drill.current().type==='主Boss',id.startsWith('lord_')||id==='raid_vesperlich'||id==='raid_bellwarden')
  for(const stage of [4,5]){
    drill.match(id,'infinite',stage)
    const unit=drill.state.battle.enemies[0]
    assert(!unit.violet&&!unit.enemyBlock&&!unit.shattered)
    assert.equal(unit.stage.form,stage===4?'fury':'dying')
    assert.equal(drill.opening.type,'boss-rise')
    const hp=unit.hp
    drill.state.battle.heat=100
    const reply=drill.dispatch({type:'endTurn'})
    assert(reply.ok&&reply.events.some(v=>v.type==='enemy-windup'||v.type==='enemy-support'))
    assert.equal(reply.events.filter(v=>v.type==='enemy-decision').length,1)
    assert.equal(unit.hp,hp)
    assert.equal(drill.state.battle.heat,0)
    assert(!unit.enemyBlock&&!unit.violet)
  }
}
// Keep the counter exercise independent of the number and order of rivals.
const drill=practice(field.state)
for(const mode of ['repeat','infinite']){
  drill.match('court_frost',mode,0)
  const b=drill.state.battle,e=b.enemies[0]
  b.hp=e.hp=1
  const {events}=drill.dispatch(pick(drill,'katana_basic'))
  assert.equal(events.some(e=>e.type==='enemy-death'),mode==='repeat')
  assert(!events.some(e=>e.type==='boss-phase'))
  assert.equal(b.hp>0,mode==='infinite')
  assert(!drill.state.lastBattle)
  if(mode==='infinite')assert(b.hp===1&&b.comboHits>0&&b.damageDealt>1)
}
for(const phase of [0,1,2,3]){
  drill.match('secret_0_0','infinite',phase)
  const b=drill.state.battle,e=b.enemies[0],hp=e.hp,turn=b.turn
  // Heat stays at its cap in free practice, so 升月 and 燕返 can repeat after a short opening.
  for(const id of ['basic','combo','leap','leap'])assert(drill.dispatch(pick(drill,'katana_'+id)).ok,id)
  for(let i=0;i<44;i++){
    assert(drill.dispatch(pick(drill,'katana_leap')).ok&&e.airborne)
    assert(drill.dispatch(pick(drill,'katana_swallow')).ok&&e.airborne)
  }
  assert.equal(e.hp,hp)
  assert.equal(b.turn,turn)
  assert.equal(e.violet||0,0)
  assert(b.comboHits>100&&b.damageDealt>e.maxhp,'endless opponent cut a combo short')
}
// A lethal charge in the heat trial must still reach cooldown and the next draw.
drill.match('lord_8','repeat',2)
drill.deal()
{
  const s=drill.state,b=s.battle,turn=b.turn
  s.hp=1
  b.heat=b.heatCap=500
  assert(drill.dispatch({type:'endTurn'}).ok)
  assert(s.hp===s.maxhp&&b.turn>turn&&b.hand.length&&b.heat===0)
}
drill.choose(drill.style)
drill.match('court_frost','infinite',0)
{
  drill.choose('mirror')
  const s=drill.state,b=s.battle
  const where=k=>b.hand.findIndex(uid=>G.katana.origin(s,uid)==='katana_mirror_'+k)
  assert(drill.dispatch({type:'play',index:where('reflect')}).ok)
  assert(drill.dispatch({type:'play',index:where('copy'),choice:[b.hand[where('dodge')],G.mirror.done]}).ok)
  assert(drill.dispatch({type:'play',index:where('split')}).ok)
  const uid=b.draw.find(id=>G.definition(s,id).move?.school==='mirror')
  assert(uid);assert(drill.dispatch({type:'play',index:where('pass'),choice:[uid]}).ok)
  assert(!drill.trial&&b.arm==='katana'&&b.hand.includes(uid)&&!b.draw.includes(uid))
  assert.deepEqual([b.heat,b.heatUsed,b.heatCap,b.swaps],[45,45,100,0])
}
const weapons=new Set(),skills=new Set()
camera.aspect=1.6
duel=createCombat(field)
const portraits=new Set()
const grips={spear:[-22,60,161],hammer:[-22,1,82],greatsword:[-22,1,143]}
let strike
duel.begin({beat(c){
  strike=c.kind==='strike'&&!c.magic?c:null
  if(c.kind==='strike')weapons.add(c.family)
  if(c.kind==='portrait')portraits.add(c.artId)
},artFrame(q,t,p){
  assert(q>=0&&q<=1&&t>=0&&t<=1)
  assert(p.toArray().every(Number.isFinite))
  if(!strike)return
  const {x,y}=hero.head.getWorldPosition(new T.Vector3()).project(camera)
  assert(Math.max(Math.abs(x),Math.abs(y))<.9,strike.id+' outside frame')
  // A routine may let go with the left hand or twirl the weapon out of the line of the grip.
  const row=strike.stage&&sample(strike.track,q*strike.span),free=row&&['solo','spin','choke'].some(k=>row[K[k]])
  if(grips[strike.family]&&!free){
    // Staged, the spear is also held in the middle, like a staff.
    const [near,far,length]=strike.stage&&strike.family==='spear'?[-20,161,161]:grips[strike.family]
    const handle=z=>hero.grip.localToWorld(new T.Vector3(1.67,-6.52,1.47+z))
    const palm=hero.offhand.localToWorld(new T.Vector3(-1.67,-6.52,1.47))
    // The hand may slide along the shaft, but must stay on it.
    const butt=handle(0),shaft=handle(1).sub(butt),along=palm.clone().sub(butt).dot(shaft)/shaft.lengthSq()
    assert(along>near&&along<far,strike.id+' offhand slid off the grip')
    assert(palm.distanceTo(handle(along))<.013,strike.id+' offhand')
    assert(handle(length).y>=0,strike.id+' below arena')
  }
},hit(h,p){assert(p.toArray().every(Number.isFinite))},boost(){},complete(){}},drill)
duel.skip()
for(const [style,d] of Object.entries(disciplines)){
  drill.choose(style)
  // choose() replaces the battle, as in the actual style picker.
  duel.equipNewPractice(style)
  if(style==='lotus')assert.match(G.cardReason(drill.state,d.cards.indexOf('katana_lotus_veil')),/需排热15%/)
  for(const [index,id] of d.cards.entries()){
    assert(fs.existsSync('dist/'+face(G.definition(drill.state,id))),id)
    if(['oboro','lotus'].includes(style)){
      // An earlier chase can exile the next demo card. Start each animation
      // with its own real hand; check-katana-book covers multi-card sequences.
      drill.choose(style);duel.equipNewPractice(style)
      const b=drill.state.battle,d=G.definition(drill.state,id),fee=d.move.use||0
      b.heat=Math.min(b.heatCap,Math.max(b.heat,d.gate||0,b.heatUsed+fee))
      if(b.heat-b.heatUsed<fee)b.heatUsed=0
      if(id==='katana_isshin')b.bookGauge=100,b.refined=1 // The counter spends one 炼气.
      const buried={katana_sheathe:'katana_isshin',katana_lotus_link:'katana_lotus_spark'}[id]
      if(buried){
        const at=pick(drill,buried).index
        assert(at>=0,buried+' missing from practice hand')
        b.discard.push(...b.hand.splice(at,1))
      }
      const slot=pick(drill,id).index
      assert(slot>=0,id+' missing from practice hand')
      // 天华 plays only when 焚苑 sends it from the hand.
      if(id!=='katana_lotus_crown')assert.equal(G.cardReason(drill.state,slot),'',id)
      else assert.match(G.cardReason(drill.state,slot),/焚苑/)
    }
    // Isolate each greatsword animation, as for the other schools with real
    // heat rules in practice. Actual eligibility is covered by check-greatsword.
    if(['oath','zenith','lastlight'].includes(style)){
      drill.choose(style);duel.equipNewPractice(style)
      drill.state.battle.heat=style==='lastlight'&&catalog.cards[id].move.trueRelease?200:75
      if(catalog.cards[id].move.airOnly){
        const b=drill.state.battle
        assert.match(G.cardReason(drill.state,index),/浮空/)
        b.enemies[b.enemyIndex].airborne=true // isolate the eligible pose; real two-card launch/slam is in check-greatsword
      }
    }
    if(style==='mirror'){
      drill.choose(style);duel.equipNewPractice(style)
      const b=drill.state.battle
      b.heat=50
      if(index<3)G.mirror.summon(drill.state)
    }
    if(style==='swarm'){
      drill.choose(style);duel.equipNewPractice(style)
      if(catalog.cards[id].move.chase)drill.state.battle.lastHits={[drill.state.battle.enemies[0].instanceId]:3}
    }
    if(style==='sleight'){
      drill.choose(style);duel.equipNewPractice(style)
      Object.assign(drill.state.battle,{heat:50,moon:85})
    }
    if(style==='twilight'){
      drill.choose(style);duel.equipNewPractice(style)
      const m=catalog.cards[id].move
      Object.assign(drill.state.battle,{heat:50,sun:m.sea?100:75,sunTurn:m.sea?drill.state.battle.turn:null,block:m.fence?50:0})
    }
    if(id==='katana_isshin'){
      // Preview one real attack: Frost can also choose to shield itself.
      const b=drill.state.battle,data=b.monsterData[b.monsterId],cfg=data.demoStats||data
      const pool=cfg.randomSkills,attack=pool.find(move=>move.enabled!==false&&move.power>0)
      assert(attack,'Isshin practice needs an attacking move')
      cfg.randomSkills=[attack]
      try{assert.equal(G.intent(drill.state).customSkill?.id,attack.id)}
      finally{cfg.randomSkills=pool}
    }
    const played=id==='katana_lotus_crown'?'katana_lotus_blaze':id
    const action=['oboro','lotus','mirror'].includes(style)?pick(drill,played):{type:'play',index},result=drill.dispatch(action)
    assert(result.ok,id+' '+result.reason)
    if(played!==id)assert(result.events.some(e=>e.type==='damage'&&e.skillOrigin===id&&e.final>0),id)
    assert(!result.events.some(e=>e.type==='cast-interrupted'))
    if(id==='katana_isshin'){
      const foe=drill.state.battle.enemies[0].instanceId
      assert(result.events.some(e=>e.type==='enemy-windup'&&e.actor===foe&&e.target==='player'))
      assert(result.events.some(e=>e.type==='evade'&&e.source===foe&&e.target==='player'))
      assert(result.events.some(e=>e.type==='card-start'&&e.id===id&&e.forced&&e.targets.includes(foe)))
      assert(result.events.some(e=>e.type==='damage'&&e.skillOrigin===id&&e.target===foe&&e.final>0))
    }
    duel.run(result.events,action)
    // A single input can legally play several actual cards (焚苑 → 天华,
    // 送墓追击, etc.). Give each bounded cast its own playback budget, while
    // retaining the short watchdog for an ordinary single animation.
    const playedCards=result.events.filter(e=>e.type==='card-start').length
    const frames=catalog.cards[id].move.finish==='lanterns'?1500:Math.min(1500,300*Math.max(1,playedCards))
    idle(frames,id)
    for(const hand of [hero.grip,hero.offhand]){
      hand.updateWorldMatrix(true,false)
      assert(hand.matrixWorld.elements.every(Number.isFinite),id)
    }
    skills.add(id)
  }
}
assert(portraits.has('katana_swallow')&&!portraits.has('katana_great_swallow'),'燕返 no longer has an airborne form')
drill.choose('twilight')
const sunHand=disciplines.twilight.cards
for(const index of [0,0,7,3])assert(drill.dispatch({type:'play',index}).ok)
const sunBattle=drill.state.battle
assert.deepEqual([sunBattle.heat,sunBattle.heatUsed,sunBattle.sun],[95,0,100])
assert(!G.combos.sunlit(sunBattle),'日海 loses both status stamps after its doubled hits; full raw meter stays')
assert(drill.dispatch({type:'endTurn'}).ok)
assert(!G.combos.sunlit(sunBattle)&&sunBattle.sun===100)
assert.deepEqual([...sunBattle.hand],[...sunHand])
drill.choose('oboro');duel.equipNewPractice(drill.style)
drill.state.battle.heat=65
const grounded=pick(drill,'katana_swallow'),flat=drill.dispatch(grounded)
assert(flat.ok,flat.reason)
duel.run(flat.events,grounded);idle()
duel.close()
assert.equal(weapons.size,8)
assert.equal(skills.size,218)
for(const id of skills)if(catalog.cards[id].move.finish)assert(portraits.has(id),id)
assert.equal(new Set([...skills].map(id=>face(catalog.cards[id]))).size,218)
assert.equal(JSON.stringify(field.state),savedBefore)
console.log('All 218 skills and 24 finisher portraits rendered without changing the campaign.')
checkThunderCrossFrame({G,createJourney,world,map,hero,duel,camera,motion})

// Reduced motion still frames only the two real stationary giant wind-ups.
// The idle view, ordinary cards, guarding and the first frenzy turn keep
// their original composition. Widen only within the actual special clip.
{
  const defaults={aspect:camera.aspect,motion:motion.checked,shoulder:duel.shoulder}
  for(const [id,move,hitCount,frenzyAt] of [['raid_tidemaw','Maelstrom',1,92],['raid_bellwarden','LastBell',2,68]])
    for(const [aspect,enabled,kind,hz] of [[1.6,false,'special',60],[1.6,true,'special',60],[393/851,false,'special',30],[393/851,true,'special',30],
      [393/851,false,'frenzy',60],[1.6,false,'card',60],[393/851,false,'card',30],[393/851,false,'enterFrenzy',60]]){
      const frenzy=kind==='frenzy'||kind==='enterFrenzy'
      const raid=practice(G.newGame(frenzy?27:413,'all-cards')),end={type:'endTurn'}
      raid.match(id,'raid',frenzy?0:3)
      let action=end
      if(frenzy){
        // Reach the real frenzy with cards/rules; do not set battle flags.
        for(let n=0;n<frenzyAt;n++){
          const ix=G.combos.hint(raid.state),pick=ix>=0&&n%3!==2?{type:'play',index:ix}:end
          if(kind==='enterFrenzy'){
            const trial=structuredClone(raid.state)
            if(pick.type==='play')G.playCard(trial,pick.index);else G.endTurn(trial)
            if(trial.battle?.bossMode==='burst'&&raid.state.battle?.bossMode!=='burst'){action=pick;break}
          }
          assert(raid.dispatch(pick).ok)
        }
        assert.equal(raid.state.battle.bossMode==='burst',kind==='frenzy')
        assert.notEqual(raid.state.battle.enemies[0].stage?.id,'phase_3')
      }else assert.equal(raid.opening.id,'phase_3')
      if(kind==='card'){
        const attack=raid.state.battle.hand.findIndex((u,i)=>!G.cardReason(raid.state,i)&&['attack','strike'].includes(G.definition(raid.state,u)?.kind))
        const ix=attack>=0?attack:raid.state.battle.hand.findIndex((_,i)=>!G.cardReason(raid.state,i))
        assert(ix>=0);action={type:'play',index:ix}
      }
      camera.aspect=aspect;motion.checked=enabled
      if(!duel.shoulder)duel.switchView()
      let clip,samples=0,first,facing,travel=0,angle=0,hits=0,ordinary=0,clock=0
      const fovs=[],contactFovs=[]
      const advance=()=>duel.update(clock+=1/hz,1/hz)
      duel.begin({beat:c=>{clip=c},hit:h=>{if(clip?.move===move&&h.type==='damage'){hits++;contactFovs.push(camera.fov)}},boost(){},complete(){}},raid)
      duel.skip();for(let i=0;i<hz;i++)advance()
      const baseFov=61+Math.max(0,1/aspect-1)*8
      assert(Math.abs(camera.fov-baseFov)<1e-6,move+' changed ordinary idle FOV')
      const reply=raid.dispatch(action);assert(reply.ok)
      if(kind==='enterFrenzy')assert.equal(raid.state.battle.bossMode,'burst')
      duel.run(reply.events,action)
      for(let i=0;i<1000&&duel.locked;i++){
        const before=clip;advance()
        if(before!==clip||!duel.locked)continue
        if(clip?.kind!=='enemy'||clip.move!==move){
          if(!enabled&&clip?.kind!=='end')assert(Math.abs(camera.fov-baseFov)<1e-6,clip?.move+' changed non-special FOV')
          ordinary++;continue
        }
        first??=camera.position.clone();facing??=camera.quaternion.clone()
        travel=Math.max(travel,first.distanceTo(camera.position))
        angle=Math.max(angle,facing.angleTo(camera.quaternion))
        fovs.push(camera.fov);samples++
      }
      assert(!duel.locked);advance()
      if(!raid.receipt)assert(Math.abs(camera.fov-baseFov)<1e-6,move+' did not restore idle FOV')
      if(kind==='special'||kind==='frenzy'){
        assert(samples>hz*2&&hits===hitCount,move+' played through wind-up and recovery')
        if(enabled)assert(travel>.8,move+' still has the authored moving shot')
        else{
          assert(travel<1e-6&&angle<1e-6,move+' moved the reduced-motion camera')
          const peak=Math.max(...fovs),steps=[baseFov,...fovs,baseFov]
          assert(steps.every((f,i)=>!i||Math.abs(f-steps[i-1])<5),move+' cut abruptly between fields of view')
          assert(contactFovs.every(f=>Math.abs(f-peak)<1e-6),move+' zoomed through actual impacts')
          const wide=id==='raid_bellwarden'||aspect<1
          assert(wide?peak>baseFov+10:peak===baseFov,move+' did not fit the appropriate aspect')
        }
      }else assert(samples===0&&ordinary>0,move+' expected an ordinary action')
      duel.close()
    }
  camera.aspect=defaults.aspect;motion.checked=defaults.motion
  if(duel.shoulder!==defaults.shoulder)duel.switchView()
}



}
await checkRpgScenarios()
checkCastle(newRun,world,slot,G)
