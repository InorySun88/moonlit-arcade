// 每次收获都要说清来由：密匣里的药剂、首领目标、武器熟练度。check-statue-prayer.mjs 会带上本文件。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js'),{gains,feats}=await import('./dist/satchel.js')
const world=JSON.parse(read('rules/world-map.json')),area=JSON.parse(read('area.json'))
const plain=(r,lang)=>feats(r,lang).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),english=en=>en
const files=new Map(),storage={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}
const open=mode=>createJourney(world,buildMap(area),storage,221,mode)
const fresh=mode=>{files.clear();const j=open(mode);j.begin({newGame:true});return j}

let j=fresh('challenge'),s=j.state
const tile=j.map.zones.get(13).cells.find(c=>c.cell===1),potions=s.potions
j.enter({x:tile.x,y:tile.h,z:tile.z},0)
const found=j.interact()
assert(found.ok);assert.equal(s.potions,potions+1)
assert(gains(found.loot).includes('1 × 治疗药剂'),'the treasure room names its potion')

// 用真实出牌打完，只压低敌人生命；目标统计可在开战后改写。
function win(j,monsters,type,mastery,tweak){
  const s=j.state,uid=s.equipment.weapon,id=s.items.find(g=>g.uid===uid).templateId
  s.hp=s.maxhp;s.equipmentMastery={[id]:{version:2,claimed:false,...mastery}}
  assert(G.startBattle(s,{zone:0,node:16,encounterIndex:0,type,monsters}).ok)
  tweak?.(s.battle)
  for(let n=0;n<60&&s.battle;n++){
    for(const e of s.battle.enemies)if(e.hp>1){e.hp=1;e.violet=0}
    s.hp=s.maxhp
    if(!j.dispatch({type:'auto'}).ok)j.dispatch({type:'endTurn'})
  }
  assert.equal(j.receipt?.outcome,'win')
  return j.receipt
}
const bull=(j,mastery)=>win(j,['court_bull'],'战斗',mastery)
const shows=(r,zh,en)=>{assert.equal(plain(r),zh);if(en)assert.equal(plain(r,english),en)}

for(const [mode,next] of [['challenge','「落英」'],['all-cards','魂晶']]){
  j=fresh(mode)
  const first=bull(j,{stage:0,xp:0})
  shows(first,'第 1 段达成：「漩涡」已满，改得魂晶 流泉 熟练 +12 · 0 / 25，满后得'+next,
    'Stage 1 done: 「漩涡」 is full, 1 Soul Crystal instead 流泉 Mastery +12 · 0 / 25, then '+(mode==='challenge'?next:'1 Soul Crystal'))
  // 关页重开仍是同一张战报；旧战报没有这些字段，也不能报错。
  const again=open(mode);again.begin()
  assert.equal(plain(again.receipt),plain(first))
  const {mastery,targets,completedTargets,...old}=first
  shows(old,'','');j.leave()
}
j=fresh('challenge')
shows(bull(j,{stage:1,xp:0}),'流泉 熟练 +12 · 12 / 25，满后得「落英」');j.leave()
let r=bull(j,{stage:1,xp:20})
shows(r,'第 2 段达成：习得「落英」 流泉 熟练 +12 · 7 / 45，满后得「接枝」');assert(gains(r).includes('落英'));j.leave()
shows(bull(j,{stage:2,xp:40}),'第 3 段达成：习得「接枝」 流泉 熟练已满','Stage 3 done: learned 「接枝」 流泉 Mastery complete');j.leave()

// 外墙的止水第 3 段是换武牌，击败裂城兽前领不到。
j=fresh('challenge');s=j.state
Object.assign(s.items.find(g=>g.uid===s.equipment.weapon),{templateId:'corridor_stillwater_blade',name:'止水'})
shows(bull(j,{stage:2,xp:20}),'止水 熟练 +12 · 32 / 45，满后得「随机热切」（需先击败裂城兽）');j.leave()
shows(bull(j,{stage:2,xp:45}),'止水 熟练已满，需先击败裂城兽，再胜一场可得「随机热切」',
  'Mastery full. Win once more after Moonbreaker falls for 「随机热切」'.replace(/^/,'止水 '));j.leave()

// 裂城兽的基础碎片是 3，目标另算；画面写的数必须对得上实际入账。
for(const [tweak,part] of [[null,'本轮挑战 · 碎片 +7 '],[b=>{b.challengeStats.damage=81;b.potionsUsed=1},'本轮挑战 · 碎片 +4 ']]){
  j=fresh('challenge')
  j.state.realWorld.bossCycles.lord_0={number:1,readyAt:0,defeated:false,
    targets:G.getContent().monsters.lord_0.challengePool.filter(t=>['turns','damageTaken','cards'].includes(t.metric))}
  r=win(j,['lord_0'],'主Boss',{stage:3,xp:0},tweak)
  const text=plain(r);assert(text.startsWith(part),text)
  assert.equal(r.fragments.lord_0,3+Number(part.match(/\d+/)[0]))
  assert.equal((text.match(/✓/g)||[]).length,r.completedTargets.length);assert.equal(r.targets.length,4)
  if(tweak)for(const miss of ['✕ 不依赖药剂','✕ 精准防守（受伤 ≤ 80）','✓ 迅捷决斗'])assert(text.includes(miss),text)
}

// An unedited Challenge Continue at the actual throne, recorded by walking seed
// 221, opening Stillwater Armoury's chest, fighting and praying along the west
// loop. Replay real enemy HP and the production victory path, not a staged kill.
{
  const mode='challenge',key=saveSlot(mode),gear='corridor_stillwater_blade',next='link_random_hot'
  files.clear()
  const original=gunzipSync(fs.readFileSync(new URL('./design/qa/stillwater-before-scarlet-moon-v6.json.gz',import.meta.url))).toString()
  const oldKey=key.replace('.v8','.v6')
  files.set(oldKey,original);const rejected=open(mode)
  assert(rejected.incompatible&&!rejected.saved);assert.equal(files.get(oldKey),original)
  // Regression fixture only: adapt the already-earned boss and mastery state
  // to the current test generation to exercise reward rules independently
  // from story. Production code never upgrades this old save.
  const snapshot=JSON.parse(original);assert.equal(snapshot.wallRevision,4);snapshot.wallRevision=5;for(const at of [snapshot.state,snapshot.state.checkpoint])at.storySaveVersion=13
  files.set(key,JSON.stringify(snapshot))
  const resume=()=>{const j=open(mode);assert(j.saved&&!j.incompatible);j.begin();return j}
  const balance=s=>JSON.stringify([s.rng,s.gold,s.xp,s.lv,s.potions,s.materials,s.souls,s.fragments,s.items,s.equipmentMastery])
  const finish=j=>{
    for(let i=0;j.state.battle&&i<100;i++)assert(j.dispatch({type:'auto'}).ok)
    assert.equal(j.receipt?.outcome,'win');return j.receipt
  }
  let trip=resume()
  const s=trip.state,src=s.items.find(g=>g.uid===s.equipment.weapon)
  assert.equal(src.templateId,gear);assert(s.chapterOneCaches.gear_chest_corridor_stillwater_blade)
  assert.equal(s.equipmentMastery[gear].stage,2);assert.equal(s.equipmentMastery[gear].xp,45)
  assert.equal(G.chapterOne.cardAllowed(s,G.definition(s,next)),false)
  const count=s.souls.red[next]||0
  assert(trip.enter(trip.map.zones.get(26).bossTile,0).ok);assert.equal(trip.bossReason(),'')
  assert(trip.interact().ok)
  const lord=s.battle.enemies.find(e=>e.monsterId==='lord_0');assert(lord.hp===lord.maxhp&&lord.hp>1)
  const receipt=finish(trip),m=receipt.mastery
  assert.equal(s.chapterOneCleared,true);assert.equal(G.chapterOne.cardAllowed(s,G.definition(s,next)),true)
  assert.equal(m.next,next);assert.equal(m.progress,m.need);assert(!m.steps.length)
  assert.equal(s.souls.red[next]||0,count,'the unlocking win itself cannot pay the mastery prize')
  assert.equal(s.lastBattle.mastery.locked,false);assert.equal(m.locked,false)
  assert(plain(receipt).endsWith('止水 熟练已满，再胜一场可得「随机热切」'))
  assert(plain(receipt,english).endsWith('止水 Mastery full. Win once more for 「随机热切」'))
  const after=balance(s)
  trip=resume()
  assert.equal(plain(trip.receipt),plain(receipt));assert.equal(plain(trip.receipt,english),plain(receipt,english))
  assert.equal(balance(trip.state),after);trip.leave();assert.equal(balance(trip.state),after)
  // Revisit an already-cleared map guardian. Only winning this next real fight pays once.
  const guard=trip.map.zones.get(5).bossTile
  assert(trip.clearedBoss(guard))
  assert(trip.travel(0,{x:guard.x,y:guard.h,z:guard.z},0).ok)
  assert.match(trip.prompt(),/再次挑战/);assert(trip.interact().ok)
  assert(trip.state.battle.enemies.every(e=>e.hp===e.maxhp&&e.hp>1))
  const paid=finish(trip)
  assert(paid.mastery.steps.some(step=>step.id===next&&!step.full))
  assert.equal(trip.state.souls.red[next],count+1);assert.equal(trip.state.equipmentMastery[gear].stage,3)
  const settled=balance(trip.state);trip=resume()
  assert.equal(plain(trip.receipt),plain(paid));trip.leave();assert.equal(balance(trip.state),settled)
}

console.log('Rewards explained: treasure potion, boss goals and fragments, mastery stages, full cards, locked and newly unlocked switch mastery, next eligible victory, reload and old receipts.')

await import('./check-mastery-copy-limit.mjs')
await import('./check-sun-mastery.mjs')
