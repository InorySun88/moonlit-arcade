// 每次收获都要说清来由：密匣里的药剂、首领目标、武器熟练度。check-statue-prayer.mjs 会带上本文件。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js'),{gains,feats}=await import('./dist/satchel.js')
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

// 外墙的止水第 3 段是换武牌，击败绯月前领不到。
j=fresh('challenge');s=j.state
Object.assign(s.items.find(g=>g.uid===s.equipment.weapon),{templateId:'corridor_stillwater_blade',name:'止水'})
shows(bull(j,{stage:2,xp:20}),'止水 熟练 +12 · 32 / 45，满后得「随机热切」（需先击败绯月）');j.leave()
shows(bull(j,{stage:2,xp:45}),'止水 熟练已满，需先击败绯月，再胜一场可得「随机热切」',
  'Mastery full. Win once more after Scarlet Moon falls for 「随机热切」'.replace(/^/,'止水 '));j.leave()

// 绯月的基础碎片是 3，目标另算；画面写的数必须对得上实际入账。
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
console.log('Rewards explained: treasure potion, boss goals and fragments, mastery stages, full cards, the locked switch card, reload and old receipts.')
