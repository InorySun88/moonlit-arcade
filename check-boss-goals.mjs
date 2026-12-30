// 首领目标必须做得到，清单要写明条件。check-retired-gameplay.mjs 会带上本文件。
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
if(!globalThis.SoulGame)loadTestRules(read)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js'),{goals}=await import('./dist/satchel.js')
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
    const beforeFight=clone(s);beforeFight.rng=seed*7919
    assert.deepEqual(clone(G.cycleFor(beforeFight,'lord_0').targets).map(t=>t.id),want)
    assert.equal(beforeFight.rng,dice.rng,'learning Steal must preserve the old random stream')
    const got=clone(lord(s,seed*7919)).slice(1).map(t=>t.id);assert.deepEqual(got,want);taught+=got.some(id=>/steal/.test(id))
  }
  assert(taught>20)
  // 旧存档里已经抽到偷盗、还没赢过：下次开战只换掉这一项。
  const kept=[pool.find(t=>t.metric==='turns'),pool.find(steals),pool.find(t=>t.metric==='cards')]
  let s=start();s.realWorld.bossCycles.lord_0={number:1,targets:clone(kept),readyAt:0,defeated:false}
  s.rng=5;const oneDraw={rng:s.rng};G.rng(oneDraw)
  const migrated=clone(G.cycleFor(s,'lord_0').targets);assert.equal(s.rng,oneDraw.rng)
  assert.deepEqual(clone(G.cycleFor(s,'lord_0').targets),migrated);assert.equal(s.rng,oneDraw.rng)
  const got=lord(s,5).slice(1);assert.equal(got.length,3);assert(!got.some(steals));assert.deepEqual(clone(got).slice(0,2),[kept[0],kept[2]])
  // 已经开打的那场不变，打完按原清单结算。
  s=start();lord(s,5);s.realWorld.bossCycles.lord_0.targets=clone(kept);s.battle.challengeTargets=[s.battle.challengeTargets[0],...clone(kept)]
  s=G.migrate(clone(s));assert.deepEqual(clone(s.battle.challengeTargets).slice(1),kept)
  const e=s.battle.enemies[0];e.thresholdDone=e.thresholdDone.concat('phase_1','phase_2','phase_3');s.battle.challengeStats.cards=8
  s.battle.hp=e.hp=1;G.damageEnemy(s,9999,'neutral',{guaranteedHit:true});G.afterAction(s)
  assert.equal(s.lastBattle?.outcome,'win');assert.deepEqual(clone(s.realWorld.bossCycles.lord_0.targets),clone(kept));assert(!s.lastBattle.completedTargets.includes('lord_0_steal'))
}

// These are unedited old saves, seed 1, immediately after an actual Scarlet Moon
// victory in each mode before Steal is learned. Only move the clock, not the
// won cycle, combat stats, receipts, inventory, or deterministic RNG.
function checkSettledCycle(mode){
  const saved=JSON.parse(gunzipSync(fs.readFileSync(new URL('./design/qa/scarlet-moon-cooldown-'+mode+'.json.gz',import.meta.url))))
  const cycle=s=>s.realWorld.bossCycles.lord_0, won=cycle(saved.state)
  const rewards=s=>JSON.stringify([s.fragments,s.gold,s.xp,s.lv,s.items,s.materials,s.souls,s.equipmentMastery,s.permanent,s.lastBattle])
  assert(won.defeated&&won.targets.some(steals)&&!saved.state.permanent.stealUnlocked)
  // The historical v6 remains separate; prove rejection of the original.
  const oldKey=saveSlot(mode).replace('.v8','.v6'),original=JSON.stringify(saved)
  const contents=new Map([[oldKey,original]])
  const rejected=createJourney(world,map,{getItem:k=>contents.get(k)??null,setItem:()=>assert.fail('old saved fight must not be rewritten')},1,mode)
  assert(rejected.incompatible&&!rejected.saved);assert.equal(contents.get(oldKey),original)
  // Test-fixture setup only, to retain the independent boss cooldown check.
  assert.equal(saved.wallRevision,4);saved.wallRevision=5;for(const at of [saved.state,saved.state.checkpoint])at.storySaveVersion=13
  contents.set(saveSlot(mode),JSON.stringify(saved))
  const storage={getItem:k=>contents.get(k)??null,setItem:(k,v)=>contents.set(k,v)}
  const resume=()=>{const j=createJourney(world,map,storage,1,mode);assert(j.saved&&!j.incompatible);j.begin();return j}
  const frozen=(s,balance)=>{
    assert.deepEqual(clone(cycle(s)),won,'viewing a defeated cycle must not rewrite its targets')
    assert.equal(s.rng,saved.state.rng,'reading a cooldown must not draw a random number')
    assert.equal(rewards(s),balance,'no second settlement or change to the win record')
  }
  let j=resume(),s=j.state
  // Migration keeps the actual player's old Feiyue rewards. Do not infer any
  // additional contract/assist from the new chapter marker or a saved bestiary.
  const fox=a=>[a.bossCopies.boss_lord_0,a.souls.red.soul_lord_0,a.summonOwned.boss_lord_0,a.bossGrowth.boss_lord_0]
  assert.deepEqual(clone(fox(s)),clone(fox(saved.state)))
  assert(G.partyAssists.roster(s).some(p=>p.id==='lord_0'))
  const balance=rewards(s),setRemaining=ms=>{s.serverClockOffset=won.readyAt-Date.now()-ms}
  assert.deepEqual(clone(j.receipt),saved.receipt)
  setRemaining(120000)
  for(let i=0;i<2;i++){
    assert.equal(s.node,43);assert.equal(j.bossReason(),'')
    assert(s.bosses['0:26']&&!s.bosses['0:43']&&G.cycleFor(s,'lord_0').defeated)
    frozen(s,balance)
    assert.deepEqual(clone(j.receipt),saved.receipt)
  }
  j.leave()
  const stored=JSON.parse(storage.getItem(saveSlot(mode)))
  assert.equal(stored.receipt,null)
  assert.deepEqual(cycle(stored.state),won);assert.equal(stored.state.rng,saved.state.rng)
  j=resume();s=j.state;assert.equal(j.receipt,null);frozen(s,balance)
  const tile=j.map.zones.get(26).bossTile,pos={x:tile.x,y:tile.h,z:tile.z}
  for(let i=0;i<2;i++){
    assert(j.enter(pos,0)?.ok)
    assert.match(j.bossReason(),/重生还需 .* 秒/)
    assert.equal(j.interact().ok,false);assert(!s.battle);frozen(s,balance)
    j=resume();s=j.state;frozen(s,balance)
  }
  // The first read at/after expiry is the existing lazy respawn boundary.
  // It draws exactly once; reading it again, saving and entering the rematch
  // must reuse those new goals. Merely opening the round awards nothing.
  setRemaining(-1)
  const dice={rng:s.rng},eligible=pool.filter(t=>!steals(t)),next=[]
  for(let i=0;i<3;i++)next.push(eligible.splice(Math.floor(G.rng(dice)*eligible.length),1)[0])
  assert.equal(j.bossReason(),'')
  const fresh=clone(cycle(s));assert.equal(fresh.number,won.number+1)
  assert.equal(fresh.defeated,false);assert.deepEqual(fresh.targets,next);assert.equal(s.rng,dice.rng)
  assert.equal(rewards(s),balance)
  assert.equal(j.bossReason(),'');j.save();j=resume();s=j.state
  assert.deepEqual(clone(cycle(s)),fresh);assert.equal(s.rng,dice.rng);assert.equal(rewards(s),balance)
  assert(j.enter(pos,0)?.ok);assert(j.interact().ok);assert.equal(s.battle.roomBossId,'lord_0')
  assert.equal(G.court.pursuit(s.battle.enemies[0],1).power,.72,'rematch keeps full pursuit damage')
  assert.deepEqual(clone(s.battle.challengeTargets).slice(1),next);assert.deepEqual(clone(cycle(s)),fresh)
  assert.deepEqual(clone(s.fragments),saved.state.fragments)
}
for(const mode of ['all-cards','challenge'])checkSettledCycle(mode)
// Existing rewards remain intact above. A new payout must be the actual
// hidden encounter: not the retired throne, a stale drop table, or practice.
const source=(id,node,roomKind,snapshot,extra)=>G.forms.winSource({roomBossId:id,zone:0,node,roomKind,monsterData:{[id]:snapshot},...extra},id)?.id
const oldFox={name:'九尾妖姬·绯月',bossCard:'boss_lord_0'},beast={name:'裂城兽',bossCard:'boss_lord_0'},hidden={name:'绯月·九尾花魁'}
assert.equal(source('lord_0',43,'boss',oldFox),undefined)
assert.equal(source('lord_0',43,'boss',beast),undefined);assert.equal(source('lord_0',26,'boss',beast),undefined)
assert.equal(source('secret_0_3',83,'hidden',hidden),'soul_lord_0')
for(const override of [{freePractice:true},{sparring:true},{zone:1},{roomBossId:'lord_0'}])
  assert.equal(source('secret_0_3',83,'hidden',hidden,override),undefined)


const board=(stat,more)=>goals({turn:3,challengeStats:{cards:0,damage:0,steals:0,breaks:0,...stat},challengeTargets:[{id:'n',name:'不依赖药剂',metric:'noPotion',fragments:1},...pool],...more}).split('</p>').map(l=>l.replace('<p>',''))
assert.deepEqual(board({}).slice(0,6),['✓ 不依赖药剂　本场不用药剂　·　碎片 × 1','✓ 迅捷决斗　回合 ≤ 12，现在 3　·　碎片 × 2','✓ 精准防守　受伤 ≤ 80，现在 0　·　碎片 × 2',
  '○ 刀光连协　出牌 ≥ 8，现在 0　·　碎片 × 2','○ 破甲取材　偷盗 ≥ 1，现在 0　·　碎片 × 3','○ 击破魔甲　破盾或爆甲 ≥ 1，现在 0　·　碎片 × 2'])
assert.deepEqual(board({cards:8,damage:81,steals:1,breaks:1},{turn:13,potionsUsed:1}).slice(0,6).map(l=>l[0]).join(''),'✕✕✕✓✓✓')
console.log('Boss goals: nothing impossible before Steal is learned, same draws afterwards, saved fights and settled cooldowns untouched, one respawn, rules spelled out.')
