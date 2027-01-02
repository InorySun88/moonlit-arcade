import assert from 'node:assert/strict'
import {face,illustration} from './dist/satchel.js'
import {clauses} from './dist/card-view.js'
import {cues} from './dist/duel.js'
import {relicArt} from './dist/relic-art.js'
import {sigils} from './dist/sigils.js'
import {emblems,benefit} from './dist/rules/resonance.js'
import {common as bookCommon} from './dist/rules/katana-book-data.js'
import fs from 'node:fs'

export function checkExpansion({G,world,battle,base,zones,verifyPiles,play,index,disciplines,cardRule}){
  const {equipment,cards,monsters}=G.getContent(),{collection,sources}=G.relics,A=G.arsenal
  const win=s=>{
    const b=s.battle
    b.hp=0
    for(const e of b.enemies)e.hp=0
    assert(G.afterAction(s).victory)
    assert(!s.lastBattle.drops?.some(item=>item.id?.startsWith('monster_')))
  }
  const schools=Object.keys(disciplines)
  assert.equal(new Set(schools.map(k=>sigils[k])).size,24)
  // The hand and its panel lead with a card's own effect; the shared rules keep every word.
  const printed=Object.values(cards).filter(c=>/^① /.test(c.desc||''))
  assert(printed.length>=52)
  for(const c of printed){
    const [own,shared]=clauses(c)
    assert(own.length>1&&!/[①②③]/.test(own),c.name+' own effect')
    assert.equal(shared+'\n③ '+own,c.desc,c.name+' shared rules')
  }
  assert.deepEqual(clauses({desc:'单体83%。抽1张。'}),['单体83%。抽1张。',''])
  for(const k of schools){
    if(['oboro','lotus','mirror','twilight','sleight','swarm'].includes(k)){
      assert(!emblems[k])
      for(const id of disciplines[k].cards){
        const d=cards[id]
        assert.equal(cardRule(d).chain,'')
        if(['twilight','sleight','swarm'].includes(k)){
          const [common,school,card]=d.desc.split('\n')
          assert.match(common,/① .*各100点封顶.*换武清槽.*状态仍到本回合结束/)
          assert.equal(school,'② '+disciplines[k].rule)
          assert.match(school,k==='twilight'?/升温.*日影/:k==='sleight'?/排热.*月影/:/均为100.*日炎、月华同时生效.*映轮不是绯蝶牌/)
          assert.match(card,d.move.shadowDouble?/^③ 双刀自由辅助/:/^③ .+/)
          continue
        }
        if(['oboro','lotus','mirror'].includes(k)){
          // Every native card must print both actual rules, not just three decorative bullets.
          const lines=d.desc.split('\n')
          assert.deepEqual(lines.map(l=>l[0]),['①','②','③'],id)
          assert.equal(lines[0],'① '+(k==='mirror'?G.combos.spirit.commonRule:bookCommon),id+' common card text')
          assert(lines[1].includes(G.combos.spirit.schoolRule[k]),id+' school card text')
          assert(lines[2].length>5,id+' technique text')
          continue
        }
      }
      continue
    }
    const s=battle(k,725,2),b=s.battle
    const basics=disciplines[k].cards.filter(id=>cards[id].move.power&&!cards[id].gate).slice(0,3)
    assert.equal(basics.length,3)
    for(const [rank,id] of basics.entries()){
      assert(sigils[k]&&cardRule(cards[id]).chain.includes(emblems[k][0]),k)
      const i=index(s,id),d=G.definition(s,b.hand[i]),p=G.combos.plan(s,d,i)
      assert.equal(p.bond?.n||0,rank,id)
      if(rank)assert(benefit(p.bond),id)
      play(s,id)
      const e=b.events.findLast(x=>x.type==='school-combo')
      assert.equal(e.rank||0,rank,id)
      if(rank)assert(cues(b.events,{type:'card'},false).some(c=>c.rank===rank&&c.tint===emblems[k][1]),id)
      // index() may fetch the card on top of a full hand; a full hand cannot take one more back.
      if(rank&&k==='coil')assert(b.hand.includes(p.bond.prior)||b.hand.length>=A.ceiling(s))
      if(rank&&k==='gale')assert.equal(p.targetMode,'all')
      assert(b.heat===p.heat&&b.scale===p.scale,id)
    }
    verifyPiles(s)
    assert(G.endTurn(s).ok&&!b.cadence.length)
  }
  // Reworked schools can still alternate without the retired resonance bonuses.
  const mix=battle('katana',121,1,null,s=>s.loadouts.katana.push('katana_combo'))
  for(const [id,n] of [['katana_basic',0],['katana_lotus_spark',0],['katana_combo',0],['katana_lotus_rain',0],['katana_combo',0]]){
    assert.equal(G.combos.resonance(mix.battle,cards[id])?.n||0,n,id)
    play(mix,id)
  }
  verifyPiles(mix)
  const bridge=battle('katana',121)
  play(bridge,'katana_mirror_reflect')
  play(bridge,'katana_lotus_spark')
  assert(!G.combos.resonance(bridge.battle,cards.katana_mirror_split))
  play(bridge,'katana_mirror_split')
  assert(!bridge.battle.events.findLast(e=>e.type==='school-combo').rank)
  verifyPiles(bridge)
  const healed=battle('lotus',121),hb=healed.battle
  // A low-life white-blade hit now heals through Blood Stance, not removed seed counters.
  hb.bookRank=1;healed.hp=Math.floor(healed.maxhp*.3)
  const from=hb.events.length,prior=healed.hp
  play(healed,'katana_lotus_graft')
  assert(healed.hp>prior,'white Blood Stance must lifesteal on a real attack')
  const strike=cues(hb.events.slice(from),{type:'play'},false).find(c=>c.kind==='strike')
  assert.deepEqual(strike.hits.map(h=>[h.type,h.step]),[['damage',0],['heal',0]])
  const profiles=Object.values(G.forms.byBoss)
  assert.equal(profiles.length,9)
  assert.equal(Object.keys(G.forms.skills).length,180)
  for(const f of profiles){
    const region=Object.values(monsters).filter(m=>m.zone===f.n&&m.bossRules)
    const sideDuel=f.n===0||f.n===8
    assert.equal(region.length,sideDuel?15:14)
    assert.equal(region.filter(m=>m.fieldBoss).length,10)
    assert.equal(new Set(region.map(m=>illustration(m.id))).size,f.n&&!sideDuel?12:13)
    const ctx=f.n===0?{zone:0,node:83,type:'隐藏Boss',secretIndex:3}:
      {zone:f.n,node:world.zones[f.n].rooms.find(r=>r.type==='主Boss').id,type:'主Boss'}
    const old=battle(f.family,128,1,ctx)
    assert(!old.souls.red[f.id])
    win(old)
    assert.equal(old.souls.red[f.id],1)
    const contract='boss_'+f.owner
    assert(old.bossCopies[contract])
    if(f.n!==0)delete old.souls.red[f.id] // only the original other-lord migration reconstructs missing souls
    const restored=G.migrate(structuredClone(old))
    assert.equal(restored.souls.red[f.id],1)
    assert.equal(restored.bossCopies[contract],old.bossCopies[contract])
    // A first victory unlocks this fixed support regardless of equipped arm.
    // The 20 legacy assets remain catalogued; no soul occupies a player slot.
    const profile=G.partyAssists.profiles[f.owner]
    assert(G.partyAssists.roster(restored).includes(profile))
    assert.equal(new Set(f.deck.map(id=>G.forms.skills[id].name)).size,20)
    assert.equal(new Set(f.deck.map(id=>face(G.forms.skills[id]))).size,20)
    assert(G.partyAssists.valid(restored,profile,G.partyAssists.build(restored,profile)))
    for(const k of Object.keys(collection))assert(!A.fits(f.id,k))
    assert(A.legal(restored,[...restored.loadouts[f.family],f.id],f.family))
    for(const id of f.deck)assert(fs.existsSync('dist/'+face(G.forms.skills[id])))
  }
  const seen=new Set(),images=new Set()
  const unlocked=structuredClone(base.state)
  Object.assign(unlocked,{zone:8,lv:80,safe:true,gold:10000,bosses:{'0:43':true},visited:Object.fromEntries(world.zones.map(z=>[z.id+':0',true]))})
  for(const [k,ids] of Object.entries(collection)){
    assert.equal(new Set(ids).size,k==='katana'?19:20)
    for(const id of ids){
      const s=structuredClone(unlocked),t=equipment[id]
      const a={type:'forge',id},before=s.gold
      assert(!G.dispatch(s,a).ok,id)
      // Use the existing gear-award path, not the removed crafting action.
      const g=G.makeGear(s,t.minTier,'weapon','common',t.weaponType,id)
      G.giveGear(s,g)
      images.add(relicArt(k,t.icon))
      assert.equal(g.templateId,id)
      assert.equal(s.gold,before)
      assert(G.dispatch(s,{type:'equip',uid:g.uid}).ok)
      assert(G.startBattle(s,{zone:0,node:44,type:'隐藏Boss',secretIndex:0}).ok)
      assert.equal(s.battle.arm,k)
      const grants=s.battle.masteryWeapon.mastery.shifts
      assert.equal(new Set(grants).size,3)
      for(const cid of grants)s.souls.red[cid]=0
      win(s)
      assert(!G.forms.souls.some(cid=>s.souls.red[cid]))
      for(const cid of grants){
        assert(s.souls.red[cid]&&sources[cid].includes(id),id+' / '+cid)
        seen.add(cid)
      }
    }
  }
  assert.equal(images.size,159)
  const transferable=A.base.filter(id=>cards[id].link||cards[id].move)
  assert.equal(transferable.length,253)
  const directlyGranted=transferable.filter(id=>cards[id].move?.sunStrike||cards[id].move?.shadowDouble)
  assert.equal(directlyGranted.length,2)
  assert(directlyGranted.every(id=>base.state.souls.red[id]===3))
  const sun=directlyGranted.find(id=>cards[id].move?.sunStrike),wheel=directlyGranted.find(id=>cards[id].move?.shadowDouble)
  assert.deepEqual(Array.from(sources[sun]),['relic_daggers_1','relic_daggers_4','relic_daggers_7'])
  assert(!sources[wheel])
  assert.equal(seen.size,251)
  assert(transferable.filter(id=>!directlyGranted.includes(id)).every(id=>seen.has(id)))
  const patrol=battle('katana')
  for(const id of A.base)if(id.startsWith('monster_'))delete patrol.souls.red[id]
  win(patrol)
  assert(!Object.keys(patrol.souls.red).some(id=>/^(soul_lord|monster)_/.test(id)))
  const full=structuredClone(unlocked)
  while(full.items.length<G.gearCapacity)full.items.push({...full.items[0],uid:'capacity_'+full.items.length})
  assert(!G.dispatch(full,{type:'forge',id:'relic_bow_1'}).ok&&full.gold===unlocked.gold)
  console.log('Oboro, Lotus, Mirror, Sunshadow, Moonshadow and Scarlet Swarm rules, 18 school chains, 127 encounters, 159 weapons, 251 mastery rewards, 9 boss assists and 180 archived exclusive skills passed.')
}
