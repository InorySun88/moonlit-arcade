// 首领目标必须做得到，清单要写明条件。check-retired-gameplay.mjs 会带上本文件。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
if(!globalThis.SoulGame)loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js'),{goals}=await import('./dist/satchel.js')
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json'))),clone=x=>JSON.parse(JSON.stringify(x))
const pool=JSON.parse(JSON.stringify(G.getContent().monsters.lord_0.challengePool)),steals=t=>t.metric==='steals'
function lord(s,seed,ctx={type:'主Boss',node:43}){
  s.battle=null;s.rng=seed
  const r=G.startBattle(s,{zone:0,encounterIndex:0,...ctx});assert(r.ok,r.reason)
  return s.battle.challengeTargets
}
for(const mode of ['challenge','all-cards']){
  const j=createJourney(world,map,null,221,mode);j.begin({newGame:true})
  const base=clone(j.state),start=()=>clone(base)
  let taught=0
  for(let seed=1;seed<60;seed++){
    for(const ctx of [undefined,{type:'隐藏Boss',node:43,secretIndex:0}]){
      const got=lord(start(),seed*7919,ctx)
      assert.equal(new Set(got.map(t=>t.id)).size,4)
      assert(!got.some(steals),'no goal needs the skill that a second lord teaches')
    }
    // 学会偷盗后，抽法和随机数消耗与以前相同。
    const s=start();s.permanent.stealUnlocked=true
    const old=clone(pool),dice={rng:seed*7919},want=[]
    while(want.length<3)want.push(old.splice(Math.floor(G.rng(dice)*old.length),1)[0].id)
    const got=clone(lord(s,seed*7919)).slice(1).map(t=>t.id);assert.deepEqual(got,want);taught+=got.some(id=>/steal/.test(id))
  }
  assert(taught>20)
  // 旧存档里已经抽到偷盗、还没赢过：下次开战只换掉这一项。
  const kept=[pool.find(t=>t.metric==='turns'),pool.find(steals),pool.find(t=>t.metric==='cards')]
  let s=start();s.realWorld.bossCycles.lord_0={number:1,targets:clone(kept),readyAt:0,defeated:false}
  const got=lord(s,5).slice(1);assert.equal(got.length,3);assert(!got.some(steals));assert.deepEqual(clone(got).slice(0,2),[kept[0],kept[2]])
  // 已经开打的那场不变，打完按原清单结算。
  s=start();lord(s,5);s.realWorld.bossCycles.lord_0.targets=clone(kept);s.battle.challengeTargets=[s.battle.challengeTargets[0],...clone(kept)]
  s=G.migrate(clone(s));assert.deepEqual(clone(s.battle.challengeTargets).slice(1),kept)
  const e=s.battle.enemies[0];e.thresholdDone=e.thresholdDone.concat('phase_1','phase_2','phase_3');s.battle.challengeStats.cards=8
  s.battle.hp=e.hp=1;G.damageEnemy(s,9999,'neutral',{guaranteedHit:true});G.afterAction(s)
  assert.equal(s.lastBattle?.outcome,'win');assert.deepEqual(clone(s.realWorld.bossCycles.lord_0.targets),clone(kept));assert(!s.lastBattle.completedTargets.includes('lord_0_steal'))
}
const board=(stat,more)=>goals({turn:3,challengeStats:{cards:0,damage:0,steals:0,breaks:0,...stat},challengeTargets:[{id:'n',name:'不依赖药剂',metric:'noPotion',fragments:1},...pool],...more}).split('</p>').map(l=>l.replace('<p>',''))
assert.deepEqual(board({}).slice(0,6),['✓ 不依赖药剂　本场不用药剂　·　碎片 × 1','✓ 迅捷决斗　回合 ≤ 12，现在 3　·　碎片 × 2','✓ 精准防守　受伤 ≤ 80，现在 0　·　碎片 × 2',
  '○ 刀光连协　出牌 ≥ 8，现在 0　·　碎片 × 2','○ 破甲取材　偷盗 ≥ 1，现在 0　·　碎片 × 3','○ 击破魔甲　破盾或爆甲 ≥ 1，现在 0　·　碎片 × 2'])
assert.deepEqual(board({cards:8,damage:81,steals:1,breaks:1},{turn:13,potionsUsed:1}).slice(0,6).map(l=>l[0]).join(''),'✕✕✕✓✓✓')
console.log('Boss goals: nothing impossible before Steal is learned, same draws afterwards, saved fights untouched, rules spelled out.')
