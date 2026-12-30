// Real chest/offer/upgrade/lord rewards → actual fatal attack → Continue →
// Return. No injected HP, heat, inventory or forced win/defeat.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fujinoPost} from './dist/outer-wall-plan.js'
import {status} from './dist/friendships.js'
import {gains} from './dist/satchel.js'
import {saveSlot} from './dist/save-slots.js'
// Shared test setup: earn the live first-chapter target level with the actual
// fixed reward caches, guards and bounded native roaming. This is not a level-one
// weapon benchmark and does not edit enemy HP, player HP, RNG or the rewards.
export function prepareRankedCrown({G,j,home,go,chest}){
  const s=j.state
  for(const [r,c] of [[12,1],[50,7],[2,2],[55,1],[13,1],[22,3]])chest(r,c)
  go(home);assert(j.dispatch({type:'autoBuild'}).ok)
  const deck=[]
  for(const [key,limit] of [['swallow',3],['leap',3],['thunder',3],['combo',3],['retreat',2],['isshin',1],['basic',20]]){
    const id='katana_'+key;deck.push(...Array(Math.min(s.souls.red[id]||0,limit,20-deck.length)).fill(id))
  }
  assert(j.dispatch({type:'weaponDeck',family:'katana',cards:deck}).ok)
  for(const id of Object.values(s.equipment))while(j.dispatch({type:'upgrade',uid:id}).ok){}
  trainRankedCrown({j,home,go})
}
// The live crown is a late fight, not the historical level-one weapon dummy.
// Earn its recommended level through real guard fights after lawful gear and
// deck preparation, without interfering with a caller's collected offerings.
export function trainRankedCrown({j,home,go}){
  const s=j.state
  for(const id of [5,840]){
    go(home);assert(j.interact().rest)
    const tile=j.map.zones.get(id).bossTile,feet={x:tile.x,y:tile.h,z:tile.z}
    if(j.clearedBoss(tile))continue // a caller's real story clear already paid for this guard
    go(tile);j.fieldContact(feet,0,0);if(!s.battle)assert(j.fieldContact(feet,0,3)?.ok)
    assert(s.battle);for(let n=0;s.battle&&n<150;n++)assert(j.dispatch({type:'auto'}).ok)
    assert.equal(j.receipt?.outcome,'win');j.leave()
  }
  // This fixture must reach the post-victory rollback checks with legitimately
  // earned gear and training. The separate fixed 96+24 campaign cohort still
  // tests the untrained route and the current crown difficulty.
  for(let k=0;s.lv<5&&k<12;k++){
    go(home);assert(j.interact().rest)
    const tile=j.map.zones.get(875).cells[0],pos={x:tile.x,y:tile.h,z:tile.z};go(tile)
    for(let m=0;m<3000&&!s.battle;m++){
      const {x,z}=pos;j.map.walk(pos,(m%20<10?1:-1)*.125,0);j.enter(pos,0)
      j.walkRisk(pos,0,Math.hypot(pos.x-x,pos.z-z))
    }
    assert(s.battle?.encounterContext.roaming)
    for(let n=0;s.battle&&n<150;n++)assert(j.dispatch({type:'auto'}).ok)
    assert.equal(j.receipt?.outcome,'win');j.leave()
  }
  assert(s.lv>=5);go(home);assert(j.interact().rest)
}
export function checkCheckpointLoss({G,make,newMemory}){
  // The loss list is longest here. Its button stays on screen however little of the list fits.
  const css=readFileSync(new URL('./dist/battle.css',import.meta.url),'utf8')
  assert.match(css,/#resolution\{[^}]*overflow:auto/);assert.match(css,/#resolution \.primary\{position:sticky;bottom:0/)
  assert.match(css,/@media\(max-height:340px\) and \(orientation:landscape\)\{\n  #battle #resolution\{/)
  for(const mode of ['all-cards','challenge']){
    const db=newMemory(),key=saveSlot(mode),j=make(db,mode),s=j.state,limited=mode==='challenge'
    j.begin()
    const go=t=>j.enter({x:t.x,y:t.h,z:t.z},0)
    const chest=(id,cell)=>{
      go(j.map.zones.get(id).cells.find(t=>t.cell===cell))
      assert.equal(j.prompt(),'开启宝箱');const r=j.interact();assert(r.ok);return r.loot
    }
    const home=fujinoPost(j.map,s)
    if(!limited){go(home);assert(j.interact().rest)}
    // Both saves have a real starting weapon at the checkpoint. An upgrade is
    // not another item and its spent gold/crystal must not appear as a loss.
    const uid=s.equipment.weapon,blade=s.items.find(g=>g.uid===uid)
    if(!limited)assert(j.dispatch({type:'upgrade',uid}).ok)
    const armor=chest(2,1)
    assert.deepEqual(armor.seals,['fujino']);assert.equal(armor.items[0].templateId,'solo_armor_01')
    assert.equal(status(s,'fujino').held,1)
    let summons=[],win
    if(limited){
      prepareRankedCrown({G,j,home,go,chest})
      go(j.map.zones.get(26).bossTile);assert(j.interact().ok);assert.equal(s.battle.roomBossId,'lord_0')
      for(let i=0;s.battle&&i<150;i++)assert(j.dispatch({type:'auto'}).ok)
      win=j.receipt;assert.equal(win.outcome,'win');j.leave()
      assert(!s.summonOwned.boss_lord_0&&!s.souls.red.soul_lord_0)
      // Only the optional fight owns these five card stacks, not the chapter crown.
      go(j.map.zones.get(83).bossTile);assert(j.interact().ok);assert.equal(s.battle.roomBossId,'secret_0_3')
      for(let i=0;s.battle&&i<150;i++)assert(j.dispatch({type:'auto'}).ok)
      assert.equal(j.receipt.outcome,'win');j.leave()
      summons=Object.entries(s.summonOwned.boss_lord_0)
      assert.equal(summons.length,5);assert(summons.every(([,n])=>n===3))
      assert(win.unlocks.includes('区域印记 · 月影通行')&&win.unlocks.includes('灰卡槽位 0 → 1'))
      go(fujinoPost(j.map,s))
      // A spent offering is not still in the bag. Only the newly earned
      // friendship rank and its reward should be reported.
      assert(j.offer('fujino',0).ok)
      for(const [slot,held] of Object.entries(s.equipment))if(slot!=='weapon'&&held)assert(j.dispatch({type:'unequip',slot}).ok)
      assert(j.dispatch({type:'equip',uid}).ok)
    }
    const post=j.map.zones.get(37).bossTile,point={x:post.x,y:post.h,z:post.z}
    go(post);assert(j.fieldContact(point,0,0)?.alert&&j.fieldContact(point,0,3)?.ok)
    for(let i=0;s.battle&&i<100;i++){
      const b=s.battle
      // 开过盾就只出一张牌、留着热量挨打，确保这场会输。
      for(let n=0;n<(b.enemies.some(e=>e.stage)?1:6)&&s.battle===b&&!b.enemies.some(e=>e.violet);n++){
        const candidates=b.hand.map((id,index)=>({index,card:G.definition(s,id)}))
          .filter(({index,card})=>!G.cardReason(s,index)&&!card.move?.finish)
          .map(o=>({...o,heat:G.combos.plan(s,o.card,o.index)?.heat-b.heat})).filter(o=>o.heat>0).sort((a,b)=>b.heat-a.heat)
        if(!candidates.length)break
        assert(j.dispatch({type:'play',index:candidates[0].index}).ok)
      }
      if(s.battle)assert(j.dispatch({type:'endTurn'}).ok)
    }
    assert.equal(j.receipt?.outcome,'lose')
    const snapshot=JSON.stringify(s),bytes=db.getItem(key),b=j.setback(),labels=gains(b.loot)
    assert.equal(JSON.stringify(s),snapshot);assert.equal(db.getItem(key),bytes)
    if(limited){
      for(const [id,n] of summons)assert(b.loot.cards.some(card=>card.id===id&&card.owner==='boss_lord_0'&&card.amount===n))
      const mark='区域印记 · 月影通行'
      assert(labels.includes(mark)&&labels.includes('灰卡槽位 2 → 0'))
      assert(!labels.some(s=>s.includes('狮纹徽片'))&&labels.includes('藤乃好感 1 → 0'))
      for(const d of win.drops.filter(d=>d.kind==='gold'||d.kind==='material'))assert(b.loot.cards.some(card=>card.id===d.id&&card.amount===d.amount))
      assert.equal(b.loot.cards.length,new Set(b.loot.cards.map(c=>(c.owner||'')+':'+c.id)).size)
    }else{
      assert(labels.includes('狮纹徽片 × 1 · 交给藤乃')&&labels.includes(armor.items[0].name))
      assert(labels.includes(blade.name+'强化 +1 → +0'));assert.equal(b.loot.gold,0);assert.equal(b.loot.materials,0)
      assert(!b.loot.items.some(g=>g.uid===uid))
    }
    const restored=make(db,mode);restored.begin();assert.equal(restored.receipt?.outcome,'lose')
    assert.deepEqual(gains(restored.setback().loot),labels)
    const c=structuredClone(s.checkpoint),cooldown=JSON.stringify(restored.state.realWorld)
    assert.deepEqual(restored.leave(),JSON.parse(bytes).checkpoint)
    const end=restored.state
    for(const field of ['souls','items','bossCopies','summonOwned','regionMarks','grayUnlockedSlots','fragments','equipmentMastery','relics','lv','xp','gold','materials','potions'])
      assert.deepEqual(JSON.parse(JSON.stringify(end[field])),c[field],field)
    // Independent inventory oracle, computed *after* the actual return. It
    // neither flattens different owners together nor reads the victory log.
    function stacks(st){
      const m=new Map(),add=(id,n,owner='')=>{const k=owner+':'+id;m.set(k,(m.get(k)||0)+n)}
      for(const table of [...Object.values(st.souls),st.bossCopies])for(const [id,n] of Object.entries(table))add(id,n)
      for(const [owner,table] of Object.entries(st.summonOwned))for(const [id,n] of Object.entries(table))add(id,n,owner)
      return m
    }
    const atDeath=stacks(s),atReturn=stacks(end),lost=[...atDeath].map(([k,n])=>[k,n-(atReturn.get(k)||0)]).filter(([,n])=>n>0).sort()
    assert.deepEqual(b.loot.cards.map(c=>[(c.owner||'')+':'+c.id,c.amount]).sort(),lost)
    const kept=new Set(end.items.map(g=>g.uid))
    assert.deepEqual(b.loot.items.map(g=>g.uid).sort(),Array.from(s.items).filter(g=>!kept.has(g.uid)).map(g=>g.uid).sort())
    for(const field of ['gold','materials'])assert.equal(b.loot[field],Math.max(0,s[field]-end[field]))
    assert.equal(b.xp,Math.max(0,s.xp-end.xp));assert.equal(b.level,end.lv)
    assert.equal(status(end,'fujino').held,status(c,'fujino').held);assert.equal(status(end,'fujino').rank,status(c,'fujino').rank)
    assert.equal(JSON.stringify(end.realWorld),cooldown);assert.deepEqual(gains(restored.setback().loot),[])
    console.log(mode+': real rollback matched '+labels.length+' receipt entries before and after reload.')
  }
}
