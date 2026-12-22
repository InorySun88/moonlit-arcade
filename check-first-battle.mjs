// Real Candle Altar receipt, collision, ordinary cards, independent mode saves.
// No forced hand, scripted HP, damage buff, map teleport or second encounter.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {openingEnemy,briefing} from './dist/first-battle.js'
import {altarScript,altarTitle,altarVoices,altarManuscript,altarPages,altarPageIndex,prayerPage} from './dist/altar-story.js'
import {votiveAt} from './dist/votive.js'
import {fujinoPost} from './dist/outer-wall-plan.js'
// A Continue builds four full districts. Release each scenario's maps before
// constructing the next; otherwise laptop/CI runs retain several campaigns.
const groups=['assist-all-cards','assist-challenge','solo-all-cards','solo-challenge','edges'],group=process.argv[2]
if(!group){
  for(const name of groups){
    const sub=spawnSync(process.execPath,[...process.execArgv,process.argv[1],name],{stdio:'inherit'})
    if(sub.error)throw sub.error
    if(sub.status!==0)process.exit(sub.status??1)
  }
  process.exit(0)
}
assert(groups.includes(group),'Unknown first-battle check group: '+group)
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney,saveSlot,flowBlade}=await import('./dist/rpg.js')
const source=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const {fujinoAdvice}=await import('./dist/awakening.js')
function checkAdvice(trip,first){
  for(const english of [false,true]){
    const [goal,line]=fujinoAdvice((en,zh)=>english?en:zh,trip)
    assert.equal(goal,first?(english?'Face the enemy':'试试身手'):(english?'Enter the city':'进城'))
    assert.match(line,first?/enemy ahead|前面有个敌人/:/outer gate|外城门/)
  }
}
const memory=()=>({getItem(k){return this[k]??null},setItem(k,v){this[k]=v}})
const make=(store,mode,seed=221)=>createJourney(source,buildMap(layout),store,seed,mode)
function blade(s){
  const found=s.items.filter(g=>g.templateId===flowBlade)
  assert.equal(found.length,1)
  assert.equal(found[0].uid,s.equipment.weapon)
}
function approach(j,custom){
  const p={...j.begin({newGame:true,teach:true})},post=j.lessonPost
  assert.equal(post.id,1);assert.equal(post.cell,1);checkAdvice(j,true)
  blade(j.state);blade(j.state.checkpoint)
  j.enter(p,0)
  if(custom)assert(j.dispatch({type:'weaponDeck',family:'katana',cards:custom}).ok)
  let crossed=false
  for(let i=0;i<310&&!j.state.battle;i++){
    j.map.walk(p,0,-.055,.29,(x,z,from)=>j.guardBoundary(x,z,from))
    j.enter(p,0)
    if(!crossed&&j.guardPost===post){
      crossed=true
      assert(!j.state.battle,'not the old automatic tile-entry fight')
      assert(!j.interact().ok)
      for(const time of [1,4,50])assert(!j.fieldContact(p,0,time),'waiting outside reach cannot open the fight')
    }
    j.fieldContact(p,0,51+i*.02)
  }
  const b=j.state.battle
  assert(crossed&&p.z< -302&&p.z> -305);assert.equal(b.worldEventId,openingEnemy)
  assert.deepEqual(Array.from(b.enemies,u=>u.monsterId),['court_ember'])
  assert.equal(b.turn,1);assert.equal(b.fieldInitiative,undefined);assert.equal(b.arm,'katana')
  assert.deepEqual(j.state.openingLesson,{phase:'briefing',page:0})
  assert(!j.lessonPost);return b
}
function followAltarStory(j,mem,mode){
  const slot=saveSlot(mode),fresh=()=>{const c=make(mem,mode);c.begin();return c}
  const items=x=>JSON.stringify([x.state.gold,x.state.xp,x.state.metrics.kills,x.state.items,x.state.loadouts,x.state.souls])
  assert.equal(j.receipt.altarPromise,true);const loot=items(j),shrine=j.map.zones.get(0).cells[0]
  // A pre-update result may have completed this same encounter, but has no enrollment.
  const legacy=memory(),old=JSON.parse(mem[slot]);delete old.receipt.altarPromise;legacy[slot]=JSON.stringify(old)
  const c=make(legacy,mode);c.begin();c.leave();assert(!c.state.altarPromise)
  let pos={...j.leave()};j.enter(pos,pos.yaw);assert.deepEqual(j.state.altarPromise,{page:0})
  assert(!j.altarPage(1,2)&&!j.altarPage(1,-1))
  // Old-format direction IDs must resume without healing, moving or paying again.
  const oldCue=JSON.parse(mem[slot]),cue=mode==='challenge'?0:3,store=memory()
  oldCue.state.altarPromise={page:cue};store[slot]=JSON.stringify(oldCue)
  const resumed=make(store,mode);resumed.begin()
  assert.equal(resumed.state.altarPromise.page,cue);assert(!resumed.waitingPrayer)
  assert.equal(altarPages[altarPageIndex(cue)].step,cue+1)
  assert.deepEqual(resumed.place,oldCue.place);assert.equal(items(resumed),loot)
  assert.equal(resumed.state.hp,j.state.hp);assert.equal(JSON.stringify(resumed.state.checkpoint),JSON.stringify(j.state.checkpoint))
  assert(resumed.altarPage(cue+1,1));assert.equal(resumed.state.altarPromise.page,cue+2)
  for(const {step} of altarPages){
    if(step===prayerPage)break
    assert.equal(altarPages[altarPageIndex(j.state.altarPromise.page)].step,step)
    if(step===4){
      assert(!j.altarPage(2,1));assert(j.altarPage(4,-1))
      assert.equal(j.state.altarPromise.page,2);assert(j.altarPage(2,1))
    }
    assert(j.altarPage(step,1))
  }
  assert(j.altarPage(prayerPage,-1));j=fresh();assert.equal(j.state.altarPromise.page,prayerPage-1)
  assert(j.altarPage(prayerPage-1,1));assert(j.altarPage(prayerPage,1));assert(j.waitingPrayer)
  assert(!j.altarPage(prayerPage,1)&&!j.altarPage(prayerPage,-1))
  j=fresh();pos={...j.place};j.enter(pos,pos.yaw);assert(j.waitingPrayer)
  // Asking Fujino during the physical walk must not reveal the later gate.
  for(const english of [false,true])assert.deepEqual(fujinoAdvice((en,zh)=>english?en:zh,j),
    [english?'Pray at the statue':'向圣像祈祷',altarScript[prayerPage][english?2:1]])
  const checkpoint=JSON.stringify(j.state.checkpoint),beforeZ=pos.z
  assert(!j.interact().prayer);assert.equal(JSON.stringify(j.state.checkpoint),checkpoint)
  for(let n=0;n<600&&!j.prompt().includes('祈祷');n++){
    j.map.walk(pos,0,.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(pos,Math.PI)
  }
  assert(pos.z>beforeZ+3);assert(j.prompt().includes('祈祷'));assert.equal(j.state.node,0)
  assert(!j.altarPage(prayerPage,1));const blessing=j.interact()
  assert(blessing.rest);assert.deepEqual(blessing.prayer,votiveAt(shrine.zone))
  assert.equal(j.state.hp,j.state.maxhp);assert.equal(j.state.checkpoint.hp,j.state.maxhp)
  assert.equal(j.state.checkpoint.node,0);assert.equal(j.state.checkpoint.altarPromise.page,prayerPage+1)
  const stored=JSON.parse(mem[slot]);assert.deepEqual(stored.checkpoint,stored.place)
  j=fresh();assert(!j.waitingPrayer);assert(!j.altarPage(prayerPage+1,-1))
  assert(!j.altarPage(prayerPage,1));assert(!j.state.worldState.flags.fujino_companion)
  for(let i=prayerPage+1;i<altarScript.length;i++){
    assert.equal(j.state.altarPromise.page,i);assert(j.altarPage(i,1))
    if(i===prayerPage+5)j=fresh()
  }
  assert(!j.state.altarPromise);assert(j.state.worldState.flags.fujino_companion)
  assert(!j.state.checkpoint.altarPromise);assert(j.state.checkpoint.worldState.flags.fujino_companion)
  assert(!j.altarPage(altarScript.length-1,1));assert.equal(fujinoPost(j.map,j.state).id,5)
  j=fresh();assert(!j.state.altarPromise&&!j.state.battle&&!j.receipt);assert.equal(j.state.metrics.kills,1)
  j.enter(j.place,j.place.yaw)
  checkAdvice(j,false) // After the join she can give the normal gate directions.
  assert(j.interact().prayer,'the same statue still accepts an ordinary prayer')
  assert(!j.state.altarPromise&&!j.state.checkpoint.altarPromise)
  assert.equal(items(j),loot,'chapter cannot pay for the altar or give a weapon again')
  console.log(mode+': chapter resumed before/after real chapel prayer; one checkpoint and story companion, no combat gift or replay.')
}
assert.equal(altarTitle[0],'第一章：圣像前的约定')
assert.deepEqual(altarPages.map(p=>p.step),[1,2,...Array.from({length:21},(_,n)=>n+4)])
assert.deepEqual(altarPages.at(-1).line,['藤乃加入队伍。','Fujino joins the party.'])
assert(altarPages.filter(p=>p.voice!=='join').every(p=>p.line[0]===altarScript[p.step][1]&&p.line[1]===altarScript[p.step][2]))
assert.deepEqual(altarManuscript().split('\n'),altarScript.map(([actor,line])=>altarVoices[actor][0]+'：'+line))
assert(altarScript.every(([actor,zh,en])=>altarVoices[actor]&&zh.trim()&&en.trim()))
function readPages(j){
  let first=j.state.openingLesson.page
  for(let i=first+1;i<=briefing.length;i++)j.lessonPage(i)
  assert.equal(j.state.openingLesson.phase,'player')
}
// The marker belongs to a real actor on the furnished, walkable physical map.
// No marker/model in a tour or after opting out, no texture fetch on other posts.
if(group==='edges'){
  const [{Scene,Texture},{solidKit},{lighting},{buildCastle},{fieldEvents}]=await Promise.all([
    './dist/vendor/three.js','./dist/geometry.js','./dist/light.js','./dist/castle.js','./dist/field.js'
  ].map(p=>import(p)))
  const j=make(memory(),'all-cards'),kit=solidKit(JSON.parse(read('sculta.json'))),stage=new Scene()
  buildCastle(stage,j.map,kit,lighting(stage,{}))
  const scene=new Scene(),tex=new Proxy({},{get:(o,k)=>o[k]??(o[k]=new Texture())})
  const field=fieldEvents(scene,j,kit,tex),player=j.begin({newGame:true,teach:true})
  j.enter(player,0)
  const actor=field.update('walk',.1,player,0),post=j.lessonPost
  assert.equal(actor.id,'court_ember');assert(actor.root.visible&&actor.root.children.length)
  assert(!Object.hasOwn(tex,'wing'),'the Ember field actor must not request an unused texture')
  const stand=j.guardPose(post)
  assert(Math.abs(stand.x-post.x)>1&&j.map.clear(stand.x,stand.z,.4,0,stand.y))
  assert.deepEqual(actor.root.position.toArray().filter((_,i)=>i!==1),[stand.x,stand.z])
  assert.equal(field.update('walk',2,player,0),actor)
  assert(!field.update('tour',3,player,0)&&!actor.root.visible)
  assert.equal(field.update('walk',4,player,0),actor)
  j.skipOpeningLesson()
  assert(!field.update('walk',5,player,0));assert(!scene.children.includes(actor.root))
  // Walk into the real altar trigger, then release the field copy before the
  // battle UI builds its actor. The last rendered field frame cannot retain it.
  const next=createJourney(source,j.map,memory(),221,'all-cards'),p={...next.begin({newGame:true,teach:true})}
  next.enter(p,0)
  const layers=fieldEvents(scene,next,kit,tex),walkFoe=layers.update('walk',.1,p,0)
  let disposed=0
  walkFoe.root.traverse(o=>o.geometry?.addEventListener('dispose',()=>disposed++))
  for(let i=0;i<310&&!next.state.battle;i++){
    next.map.walk(p,0,-.055,.29,(x,z,from)=>next.guardBoundary(x,z,from));next.enter(p,0);next.fieldContact(p,0,i*.02)
  }
  assert.equal(next.state.battle.worldEventId,openingEnemy)
  layers.retireLesson()
  assert(!scene.children.includes(walkFoe.root));assert(disposed>0)
  const n=disposed;assert(!layers.update('duel',.2,p,0));assert.equal(disposed,n)
}
for(const mode of ['all-cards','challenge']){
  if(group!=='assist-'+mode)continue
  const mem=memory(),j=make(mem,mode),b=approach(j)
  const {cues}=await import('./dist/duel.js')
  assert.equal(b.enemies[0].hp,mode==='challenge'?186:930)
  const hand=[...b.hand]
  for(const a of [{type:'play',index:0},{type:'auto'},{type:'endTurn'},{type:'potion'}])assert(!j.dispatch(a).ok)
  assert.equal(b.turn,1);assert.deepEqual([...b.hand],hand);assert.equal(b.heat,0)
  j.lessonPage(briefing.length);assert.equal(j.state.openingLesson.page,0)
  j.lessonPage(1);j.lessonPage(2)
  const cont=make(mem,mode)
  cont.begin();assert.equal(cont.state.openingLesson.page,2);assert.equal(cont.state.battle.worldEventId,openingEnemy)
  cont.lessonPage(1);readPages(cont);blade(cont.state);blade(cont.state.checkpoint)
  assert.deepEqual(Array.from(cont.state.battle.hand),hand)
  const resumed=make(mem,mode);resumed.begin();assert.equal(resumed.state.openingLesson.phase,'player')
  assert(resumed.dispatch({type:'endTurn'}).ok)
  assert.equal(resumed.state.battle.turn,2);assert.equal(resumed.state.battle.enemies[0].hp,mode==='challenge'?186:930)
  assert.equal(resumed.state.openingLesson.phase,'assist');assert(!resumed.dispatch({type:'auto'}).ok)
  // A physical move commits once before its cue, including when the device is
  // closed between the last impact, the portrait and the ordinary result.
  const own=c=>JSON.stringify([c.state.deck,c.state.loadouts,c.state.equipment.weapon,c.state.souls.red,c.state.weaponMastery['大剑']])
  let alive=resumed,beforeOwn=own(alive),actors=[],startHp=alive.state.battle.enemies[0].hp,seenShield=false
  const boot=()=>{const next=make(mem,mode);next.begin();return next}
  assert(!alive.assistBeat(0));alive.introduceAssist()
  for(let i=0;i<16&&alive.state.battle;i++){
    const enemy=alive.state.battle.enemies[0],identity=enemy.instanceId,move=alive.assistBeat(i)
    assert(move);assert.equal(move.before,startHp);startHp=move.hp
    actors.push(move.id)
    assert.equal(move.step,i+1)
    const open=move.events.find(e=>e.type==='card-start')
    assert.equal(open.source,'fujino');assert.equal(open.id,move.id)
    const [swing,...rest]=cues(move.events,{type:'assist'})
    assert.equal(swing.kind,'assist');assert(rest.every(c=>c.ally))
    assert.equal(swing.hits.length,move.hits)
    if(move.hits){
      const events=move.events.map(e=>e.source==='fujino'?{...e,source:'player'}:e)
      const player=cues(events,{type:'play'}).find(c=>c.kind==='strike')
      assert.equal(swing.family,'greatsword');assert.equal(swing.move,player.move)
      assert.deepEqual(swing.hits.map(h=>h.at),player.hits.map(h=>h.at))
    }else assert.equal(swing.drawSword,i===0)
    assert(move.events.filter(e=>e.type==='damage').every(e=>e.source==='fujino'&&e.target===identity))
    assert.equal(move.damage,move.events.filter(e=>e.type==='damage').reduce((n,e)=>n+e.hp,0))
    assert.equal(move.hp,move.before-move.damage);if(move.shield)seenShield=true
    assert(!alive.assistBeat(i),'cannot double-commit a move')
    if(i===2||!alive.state.battle){
      const slot=JSON.parse(mem[saveSlot(mode)]);assert.equal(slot.state.openingLesson.pending.step,move.step)
      const original=alive;alive=boot()
      assert.deepEqual(JSON.parse(JSON.stringify(alive.state.openingLesson.pending)),JSON.parse(JSON.stringify(move)))
      assert(!alive.assistBeat(i),'no duplicate charge after Continue')
      assert.equal(alive.state.metrics.kills,original.state.metrics.kills)
    }
    if(alive.state.battle){
      assert.equal(alive.state.battle.turn,2);assert.equal(alive.state.battle.arm,'katana')
      assert.equal(own(alive),beforeOwn);assert.equal(alive.state.battle.enemies[0].instanceId,identity)
      assert(!alive.dispatch({type:'play',index:0}).ok)
    }else{
      assert.equal(alive.state.openingLesson.phase,'lastHit')
      assert.equal(alive.receipt.outcome,'win');assert.equal(alive.receipt.turns,2)
      assert(alive.receipt.damageDealt>0);assert.equal(alive.state.metrics.kills,1)
      assert.equal(alive.state.worldState.receipts[openingEnemy].status,'done')
      alive.leave();assert(alive.receipt,'normal result is held until her closing line')
    }
    alive.finishBeat(-1);assert.equal(alive.state.openingLesson.pending.step,i+1);alive.finishBeat(i+1)
  }
  assert.equal(startHp,0);assert(seenShield)
  assert.equal(actors[0],'link_style_oath');assert.equal(actors[1],'arts_oath_3');assert(new Set(actors.slice(1)).size>=4)
  assert.equal(alive.state.openingLesson.phase,'farewell');assert(!alive.state.checkpoint.openingLesson)
  assert.equal(boot().state.openingLesson.phase,'farewell');alive.finishOpeningLesson()
  const resumedWin=boot();assert(!resumedWin.state.openingLesson);assert.equal(resumedWin.receipt.outcome,'win')
  if(mode==='challenge'){assert(!resumedWin.state.loadouts.greatsword?.length);assert(!resumedWin.state.weaponMastery['大剑'])}
  followAltarStory(resumedWin,mem,mode)
  blade(resumedWin.state)
  console.log(mode,'Fujino’s Lv1 turns real cards against the full-HP enemy and its shield:',actors.join(' → '),'one victory, no player weapon transfer.')
  assert(!mem[saveSlot(mode==='challenge'?'all-cards':'challenge')])
  // Opt-outs persist into both live and rollback data. A Continue never enrolls
  // an established save, and the original altar fight starts with its normal hand.
  for(const skip of ['opening','lessons']){
    const m=memory(),old=make(m,mode)
    old.begin({newGame:true,teach:skip==='lessons'})
    if(skip==='lessons')old.skipOpeningLesson()
    checkAdvice(old,false)
    const c=make(m,mode);c.begin({teach:true});assert(!c.lessonPost)
    assert(!c.state.openingLesson&&!c.state.checkpoint.openingLesson);blade(c.state)
    const t=c.map.zones.get(1).cells[0];c.enter({x:t.x,y:t.h,z:t.z},0)
    assert.equal(c.state.battle.worldEventId,openingEnemy);assert(c.dispatch({type:'endTurn'}).ok)
    assert(!c.state.openingLesson)
  }
  console.log(mode+': walked from the handover to one neutral altar contact; briefing lock, resumed lesson/free turn, natural full-HP T2, opt-outs and slot isolation passed.')
}
// Continue at the edge of the visible enemy's tile. Do not expose the generic
// Engage button during the first frame, before the walking loop re-arms it.
if(group==='edges'){
  const mem=memory(),j=make(mem,'challenge'),p={...j.begin({newGame:true,teach:true})}
  j.enter(p,0)
  while(!j.guardPost){
    j.map.walk(p,0,-.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(p,0)
  }
  assert(!j.state.battle)
  const c=make(mem,'challenge'),pos=c.begin()
  assert.equal(c.prompt(),'');assert(!c.interact().ok)
  c.enter(pos,pos.yaw);assert(c.guardPost===c.lessonPost);assert(!c.fieldContact(pos,pos.yaw,40))
}
// Real first-turn wins in both modes: ordinary room approach and natural
// draw at level 1 with unmodified Flowing Spring, armor, stats and RNG.
// All Cards can edit an owned deck; Challenge uses its default deck.
const katana=k=>'katana_'+k
const mirrorDeck=Object.entries({mirror_reflect:3,mirror_copy:3,mirror_split:3,
  mirror_thousand:3,mirror_shatter:3,lotus_rain:3,combo:2}).flatMap(([id,n])=>Array(n).fill(katana(id)))
const soloRoutes=[
  ['all-cards',1,930,2,mirrorDeck,['mirror_copy:mirror_thousand','mirror_split','mirror_copy:mirror_split','mirror_thousand','mirror_shatter']],
  // Spend each physical 漩涡 as the chosen discard for 胧步. The starter
  // deck, original seed, target HP, red-rank opening and turn-one win stay real.
  ['challenge',14,186,3,null,'basic basic basic basic retreat:combo basic basic basic retreat:combo basic basic basic basic basic retreat:combo basic basic'.split(' ')]
]
for(const [mode,seed,hp,rank,deck,sequence] of soloRoutes){
  if(group!=='solo-'+mode)continue
  const mem=memory(),j=make(mem,mode,seed),b=approach(j,deck),s=j.state
  const opened=[...s.deck]
  assert.deepEqual([s.lv,s.atk,b.enemies[0].hp,b.enemies[0].maxhp],[1,19,hp,hp]);readPages(j)
  for(const move of sequence){
    const [card,copied]=move.split(':')
    const find=k=>b.hand.find(uid=>G.definition(s,uid).origin===katana(k))
    const id=find(card),choice=copied&&find(copied);assert(id&&(!copied||choice),move)
    assert.equal(b.turn,1);assert(s.battle)
    const res=j.dispatch({type:'play',index:b.hand.indexOf(id),...(choice?{choice:[choice]}:{})})
    assert(res.ok,res.reason)
  }
  assert.equal(mode==='challenge'?b.bookRank:b.bladeRank,rank)
  if(mode==='challenge')assert.equal(b.bladeRank,0,'the starter must not charge Mirror')
  assert.equal(b.arm,'katana');assert.equal(b.swaps,0)
  assert.equal(b.events.filter(e=>e.type==='blade-open').length,rank)
  if(mode==='all-cards')assert(b.events.some(e=>e.type==='damage'&&e.shadow?.startsWith('blade_image_')))
  assert(!b.events.some(e=>e.source==='fujino'));assert.equal(b.turn,1);assert(!s.battle)
  assert.equal(j.receipt.outcome,'win');assert.equal(j.receipt.turns,1)
  assert.equal(s.worldState.receipts[openingEnemy].status,'done')
  assert(!s.openingLesson&&!s.checkpoint.openingLesson);assert.equal(s.metrics.kills,1)
  const continued=make(mem,mode,seed);continued.begin()
  assert.equal(continued.receipt.outcome,'win');assert(!continued.state.openingLesson)
  followAltarStory(continued,mem,mode)
  assert(!continued.state.battle&&!continued.lessonPost);assert.equal(continued.state.metrics.kills,1)
  blade(continued.state);assert.deepEqual([...continued.state.deck],opened)
  console.log(mode+': level-one Flowing Spring defeated the full '+hp+'-HP spirit in turn one with '+sequence.length+' legal cards and '+rank+' sharpenings. No assist, farewell or second reward.')
}
// A natural T1 can break the first ward. Fujino's follow-through then crosses
// the 40% threshold non-lethally; show the real second ward inside this guest
// window without burning the player's second hand or moving the kill to T3.
if(group==='edges'){
  const mode='all-cards',seed=6,mem=memory()
  let j=make(mem,mode,seed),b=approach(j)
  readPages(j)
  // The former replay tried to cast 天华 from hand. These physical choices
  // keep the original seed, exact 738 HP and both real 465-point wards.
  const handId=name=>b.hand.find(uid=>G.definition(j.state,uid).origin===(name.startsWith('link_')?name:katana(name)))
  for(const move of ['basic','combo:link_style_oath','mirror_thousand','retreat:mirror_reflect','mirror_shatter','mirror_copy:swallow','mirror_split','lotus_graft','leap','lotus_rain']){
    const [card,send]=move.split(':'),uid=handId(card),choice=send&&handId(send)
    assert(uid&&(!send||choice),move);assert(j.dispatch({type:'play',index:b.hand.indexOf(uid),choice:choice?[choice]:undefined}).ok,move)
  }
  assert(b.events.some(e=>e.type==='boss-phase'&&e.id==='phase_1'&&e.violet===465))
  assert(j.dispatch({type:'endTurn'}).ok);assert.equal(b.turn,2)
  assert.equal(b.enemies[0].hp,738);assert.equal(b.enemies[0].violet||0,0)
  const owner=()=>JSON.stringify([b.turn,b.hand,b.draw,b.discard,b.excluded,b.heat,b.heatUsed,b.heatCap,b.cardsPlayed,b.bladeGauge,b.bladeRank,b.bookGauge||0,b.bookRank||0,b.refined||0,b.oboroStacks||0]),initial=owner()
  j.introduceAssist()
  let ward=false,wardPaid=0
  for(let i=0;j.state.battle&&i<20;i++){
    const m=j.assistBeat(i);assert(m);assert.equal(owner(),initial)
    assert(m.events.filter(e=>e.type==='card-start'||e.type==='damage'||e.type==='enemy-death').every(e=>e.turn===2))
    if(ward)wardPaid+=m.shield
    const phase=m.events.find(e=>e.type==='boss-phase')
    if(phase){
      assert.equal(phase.id,'phase_2');assert.equal(phase.violet,465);assert.equal(phase.turn,2)
      assert(b.enemies[0].hp>0);assert.equal(b.enemies[0].violet,465);ward=true
      j=make(mem,mode,seed);j.begin();b=j.state.battle
      assert.equal(owner(),initial);assert.equal(b.enemies[0].violet,465)
      assert(!j.assistBeat(i),'resume cannot pay for the threshold hit again')
    }
    j.finishBeat(m.step)
  }
  assert(ward);assert.equal(wardPaid,465);assert.equal(j.receipt.turns,2)
  assert.equal(j.receipt.outcome,'win');assert.equal(j.state.metrics.kills,1)
  assert.equal(j.state.openingLesson.phase,'farewell')
  console.log('A natural turn-one shield break forced a real second 465-point ward during Fujino’s T2. The owner’s turn, hand and heat never advanced; the guest paid for the ward and won on T2 across Continue.')
}
// These are ordinary player-owned mirror images, NOT extra scripted monsters.
// Select an image before ending T1; Fujino must target the original, and must
// neither award image kills nor require deletion of the player's mirror build.
if(group==='edges'){
  const j=make(memory(),'all-cards',7),b=approach(j),s=j.state
  readPages(j)
  for(let i=0;i<7&&b.turn===1;i++){
    const legal=b.hand.map((uid,k)=>[k,G.definition(s,uid)]).filter(([k,d])=>!d.link&&!d.mantle&&!d.move.copy&&!d.move.sleeve&&!d.move.keep&&!G.cardReason(s,k))
    assert(j.dispatch({type:'play',index:legal[(7+i*9)%legal.length][0]}).ok)
  }
  assert(b.enemies.some(e=>e.reflectionOf))
  const foe=b.enemies[0],copy=b.enemies.find(e=>e.reflectionOf===foe.instanceId)
  if(b.turn===1){assert(j.dispatch({type:'selectEnemy',index:b.enemies.indexOf(copy)}).ok);assert(j.dispatch({type:'endTurn'}).ok)}
  j.introduceAssist()
  while(s.battle){const move=j.assistBeat(s.openingLesson.step);assert(move);assert(move.events.filter(e=>e.type==='damage').every(e=>e.target===foe.instanceId));j.finishBeat(move.step)}
  assert.equal(j.receipt.turns,2);assert.equal(s.metrics.kills,1)
  console.log('Player-created mirror targets survive across T1; only the real altar foe is targeted and rewarded.')
}
