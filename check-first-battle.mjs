// Real Candle Altar receipt, collision, ordinary cards, independent mode saves.
// Opening lesson may rearrange owned physical cards. No scripted HP, damage buff or second encounter.
import assert from 'node:assert/strict'
import {playAltarWardRoute} from './first-battle-ward-replay.mjs'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {openingEnemy,sameCard} from './dist/first-battle.js'
import {altarScript,altarTitle,altarVoices,altarManuscript,altarPages,altarPageIndex,prayerPage} from './dist/altar-story.js'
import {votiveAt} from './dist/votive.js'
import {fujinoPost} from './dist/outer-wall-plan.js'
// A Continue builds four full districts. Release each scenario's maps before
// constructing the next; otherwise laptop/CI runs retain several campaigns.
const groups=['assist-all-cards','assist-challenge','solo-all-cards','solo-challenge','guide-all-cards','guide-challenge','guide-solo','guide-custom','entry-pose','entry-pose-challenge','edges'],group=process.argv[2]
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
function approach(j,custom,arm='katana'){
  const p={...j.begin({newGame:true,teach:true})},post=j.lessonPost
  assert.equal(post.id,1);assert.equal(post.cell,1);checkAdvice(j,true)
  blade(j.state);blade(j.state.checkpoint)
  j.enter(p,0)
  if(arm!=='katana')assert(G.arsenal.arm(j.state,arm).ok)
  if(custom)assert(j.dispatch({type:'weaponDeck',family:arm,cards:custom}).ok)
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
  assert.equal(b.turn,1);assert.equal(b.fieldInitiative,undefined);assert.equal(b.arm,arm)
  assert.deepEqual({...j.state.openingLesson},{phase:'guide',step:'hp'})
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
  // Exercise the outward edge of the actual combat tile, not just the distant room exits.
  const lesson=j.map.at(pos.x,pos.z,pos.y)
  assert.equal(lesson.id,1);assert.equal(lesson.cell,1)
  const next=lesson.zone.cells.find(t=>t.cell===lesson.cell+1)
  assert(next);const pairs=[[lesson,next],...[3,2].map(id=>{
    const e=j.map.arches.find(e=>e.cell.id===1&&e.other.id===id||e.cell.id===id&&e.other.id===1)
    return e.cell.id===1?[e.cell,e.other]:[e.other,e.cell]
  })]
  const walk=(x,z,mark,legacy=false)=>{
    const dx=x-pos.x,dz=z-pos.z,d=Math.hypot(dx,dz),step=Math.min(.085,d)/(d||1)
    // Older versions let a player walk the entire length of room 1 before the reminder.
    // Recreate such a save with real map movement, then restore it under today's rule.
    j.map.walk(pos,dx*step,dz*step,.29,(x,z,p)=>legacy?j.map.at(x,z,p.y)?.id!==1:j.guardBoundary(x,z,p,mark))
    j.enter(pos,Math.PI)
  }
  for(const [inside,outside] of pairs){
    const legacy=inside!==lesson
    let probes=0,mark=(dx,dz)=>{assert((outside.x-inside.x)*dx+(outside.z-inside.z)*dz>0);probes++}
    for(let i=0;i<600&&Math.hypot(pos.x-inside.x,pos.z-inside.z)>.03;i++)walk(inside.x,inside.z,mark,legacy)
    assert.equal(probes,0);assert(Math.hypot(pos.x-inside.x,pos.z-inside.z)<.03)
    if(legacy){j.save(pos,Math.PI);j=fresh();pos={...j.place};j.enter(pos,Math.PI)}
    for(let i=0;i<120&&!probes;i++)walk(outside.x,outside.z,mark)
    assert(probes);assert.equal(j.state.node,1)
    assert.equal(j.map.at(pos.x,pos.z,pos.y).cell,inside.cell)
    if(!legacy)assert(Math.hypot(pos.x-inside.x,pos.z-inside.z)<4,'stop on the first carpet tile, before either outer arch')
    j.save(pos,Math.PI);j=fresh();pos={...j.place};j.enter(pos,Math.PI);assert(j.waitingPrayer)
    const checkpoint=JSON.stringify(j.state.checkpoint),rng=j.state.rng,materials=j.state.materials
    probes=0;for(let i=0;i<8;i++)walk(outside.x,outside.z,mark)
    assert(probes>=8);const atExit={...pos};let total=0
    for(let i=0;i<180;i++){
      const prev={...pos},d=j.prayerBackstep(pos,1/60);if(!d)break
      assert(d<=2.8/60+.0001&&Math.abs(Math.hypot(pos.x-prev.x,pos.z-prev.z)-d)<.00001)
      assert(j.map.clear(pos.x,pos.z,.29,0,pos.y)&&j.map.at(pos.x,pos.z,pos.y).id===1);total+=d
    }
    assert(total>3.4&&Math.hypot(pos.x-atExit.x,pos.z-atExit.z)>3.4)
    assert(Math.hypot(pos.x-inside.x,pos.z-inside.z)<.03);assert.equal(j.prayerBackstep(pos,1/60),0)
    assert(j.waitingPrayer);assert.equal(j.state.rng,rng);assert.equal(j.state.materials,materials)
    assert.equal(JSON.stringify(j.state.checkpoint),checkpoint);assert.equal(items(j),loot)
  }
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
  let marked=false;pos={...j.place}
  for(let i=0;i<700&&j.state.node!==3;i++)walk(j.map.zones.get(3).cells[0].x,j.map.zones.get(3).cells[0].z,()=>{marked=true})
  assert.equal(j.state.node,3,'same outward route opens after genuine prayer');assert(!marked)
  assert.equal(j.prayerBackstep(pos,1/60),0)
  console.log(mode+': near-field combat tile and two legacy exit arches, held/repeated input, unprayed Continue, physical return and normal post-prayer departure; chapter resumed before/after real chapel prayer; one checkpoint and story companion, no combat gift or replay.')
}
assert.equal(altarTitle[0],'第一章：圣像前的约定')
assert.deepEqual(altarPages.map(p=>p.step),[1,2,...Array.from({length:21},(_,n)=>n+4)])
assert.deepEqual(altarPages.at(-1).line,['藤乃加入队伍。','Fujino joins the party.'])
assert(altarPages.filter(p=>p.voice!=='join').every(p=>p.line[0]===altarScript[p.step][1]&&p.line[1]===altarScript[p.step][2]))
assert.deepEqual(altarManuscript().split('\n'),altarScript.map(([actor,line])=>altarVoices[actor][0]+'：'+line))
assert(altarScript.every(([actor,zh,en])=>altarVoices[actor]&&zh.trim()&&en.trim()))
// Existing natural-hand golden routes still run from exactly the original save.
function skipInBattleGuide(j){
  assert(j.lessonAdvance('hp',true))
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
  assert(!j.lessonAdvance('ward'))
  const cont=make(mem,mode);cont.begin()
  assert.deepEqual({...cont.state.openingLesson},{phase:'guide',step:'hp'})
  assert.equal(cont.state.battle.worldEventId,openingEnemy)
  skipInBattleGuide(cont);blade(cont.state);blade(cont.state.checkpoint)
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
    if(i!==0){
      const events=move.events.map(e=>e.source==='fujino'?{...e,source:'player'}:e)
      // Same authored card, hit clock and root travel, on the guide's own rig.
      const player=cues(events,{type:'play'},null,null,null,true).find(c=>c.kind==='strike')
      assert(swing.stage&&player.stage);assert.equal(swing.stage.routine,player.stage.routine)
      assert.deepEqual(swing.track.beats,player.track.beats)
      assert.equal(swing.family,'greatsword');assert.equal(swing.move,player.move)
      assert.deepEqual(swing.hits.map(h=>h.at),player.hits.map(h=>h.at));assert.equal(swing.span,player.span)
      if(move.id==='arts_lastlight_7'){
        assert.equal(move.hits,0);assert.equal(move.damage,0);assert(swing.magic&&swing.stage.routine.gesture)
        assert.equal(swing.last,.46);assert.equal(swing.span,.92);assert(!swing.drawSword)
      }
    }else {assert(swing.drawSword);assert(swing.entry>1&&swing.span>swing.entry);assert(!swing.track)}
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
const mirrorDeck=Object.entries({mirror_reflect:3,mirror_copy:3,mirror_split:3,mirror_dodge:2,mirror_shatter:3,mirror_thousand:3,mirror_keep:1,mirror_pass:2}).flatMap(([id,n])=>Array(n).fill(katana(id)))
// Each numeric ID names one actual dealt UID; suffixes select grave/draw UIDs,
// including duplicates with identical printed names. No hand or RNG edits.
const mirrorReplay=['4:2:2','2','5','20','18','6:7:5','19:13','13','15:7:19:2','16:2:10','5','20','1:5:6:13','2']
const soloRoutes=[
  ['all-cards',1,930,2,mirrorDeck,mirrorReplay],
  // Spend each physical 漩涡 as the chosen discard for 胧步. The starter
  // deck, original seed, target HP, red-rank opening and turn-one win stay real.
  ['challenge',14,186,3,null,'basic basic basic basic retreat:combo basic basic basic retreat:combo basic basic basic basic basic retreat:combo basic basic'.split(' ')]
]
for(const [mode,seed,hp,rank,deck,sequence] of soloRoutes){
  if(group!=='solo-'+mode)continue
  const mem=memory(),j=make(mem,mode,seed),b=approach(j,deck),s=j.state
  const opened=[...s.deck]
  assert.deepEqual([s.lv,s.atk,b.enemies[0].hp,b.enemies[0].maxhp],[1,19,hp,hp]);skipInBattleGuide(j)
  for(const move of sequence){
    const [card,copied]=move.split(':')
    const find=k=>b.hand.find(uid=>G.definition(s,uid).origin===katana(k))
    const numbers=mode==='all-cards'?move.split(':').map(n=>'art_instance_'+n):null
    const id=numbers?numbers[0]:find(card),choices=numbers?numbers.slice(1):copied?[find(copied)]:[];assert(b.hand.includes(id)&&choices.every(Boolean),move)
    assert.equal(b.turn,1);assert(s.battle)
    const res=j.dispatch({type:'play',index:b.hand.indexOf(id),...(choices.length?{choice:choices}:{})})
    assert(res.ok,res.reason)
  }
  assert.equal(b.bookRank,rank)
  if(mode==='challenge')assert.equal(b.bladeRank,0,'retired per-hit bar never charges')
  assert.equal(b.arm,'katana');assert.equal(b.swaps,0)
  assert.equal(b.events.filter(e=>e.type==='blade-open').length,rank)
  if(mode==='all-cards')assert(b.events.some(e=>e.type==='damage'&&e.shadow?.startsWith('mirror_')))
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
  skipInBattleGuide(j)
  // The earlier script used the retired 镜华 kit. These physical choices
  // keep the original seed, default Flowing Spring and both real 465-point wards.
  playAltarWardRoute(j,G)
  assert(b.events.some(e=>e.type==='boss-phase'&&e.id==='phase_1'&&e.violet===465))
  assert(j.dispatch({type:'endTurn'}).ok);assert.equal(b.turn,2)
  // The Lv1 weapon's 1.2% direct-card bonus crosses integer thresholds on
  // exactly three HP hits in this replay (8/12/43 before the equipment fix).
  const ownerHit=id=>b.events.find(e=>e.type==='damage'&&e.source==='player'&&e.skillOrigin===id&&!e.shadow)
  assert.deepEqual(['katana_combo','katana_thunder','katana_mirror_shatter'].map(id=>ownerHit(id)?.hp),[9,13,44])
  assert.equal(b.enemies[0].hp,735);assert.equal(b.enemies[0].violet||0,0)
  const owner=()=>JSON.stringify([b.turn,b.hand,b.draw,b.discard,b.excluded,b.heat,b.heatUsed,b.heatCap,b.cardsPlayed,b.bladeGauge,b.bladeRank,b.bookGauge||0,b.bookRank||0,b.refined||0,b.oboroStacks||0]),initial=owner()
  j.introduceAssist()
  let ward=false,wardPaid=0
  for(let i=0;j.state.battle&&i<20;i++){
    const m=j.assistBeat(i);assert(m);assert.equal(owner(),initial)
    if(i===1){ // Fujino's first actual attack does not inherit the owner's 1.2%.
      const hits=m.events.filter(e=>e.type==='damage'&&e.source==='fujino')
      assert.equal(hits.length,1);assert(Math.abs(hits[0].raw-15.58)<1e-9)
    }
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
// Synced images belong to the player, not the hostile roster. A real opening
// card summons one; they expire before Fujino joins and never count as kills.
if(group==='edges'){
  const j=make(memory(),'all-cards',1),b=approach(j,mirrorDeck),s=j.state
  skipInBattleGuide(j)
  for(const step of mirrorReplay.slice(0,2)){const [uid,...choice]=step.split(':').map(n=>'art_instance_'+n);const i=b.hand.indexOf(uid);assert(i>=0);assert(j.dispatch({type:'play',index:i,choice:choice.length?choice:undefined}).ok)}
  assert(b.clones.length);assert(!b.enemies.some(e=>e.reflectionOf))
  const foe=b.enemies[0];assert(j.dispatch({type:'endTurn'}).ok);assert.equal(b.clones.length,0)
  j.introduceAssist()
  while(s.battle){const move=j.assistBeat(s.openingLesson.step);assert(move);assert(move.events.filter(e=>e.type==='damage').every(e=>e.target===foe.instanceId));j.finishBeat(move.step)}
  assert.equal(j.receipt.turns,2);assert.equal(s.metrics.kills,1)
  console.log('Player mirror images expire at T1; Fujino targets only the original foe and awards exactly one kill.')
}

// New tutorial: the target is a specific owned physical card, with an actual
// discard choice where applicable. No diagnostic action edits live state.
const guidedPlay=(j,G)=>{
  const s=j.state,b=s.battle,l=s.openingLesson
  return j.dispatch({type:'play',index:b.hand.indexOf(l.uid),...(l.discard?{choice:[l.discard]}:{})})
}
for(const mode of ['challenge','all-cards']){
  if(group!=='guide-'+mode)continue
  const mem=memory();let j=make(mem,mode,221),b=approach(j),s=j.state
  const init=e=>[...e.hand,...e.draw].sort(),pool=init(b),rng=s.rng,deck=[...s.deck]
  assert(!j.lessonAdvance('card'));assert(!j.dispatch({type:'endTurn'}).ok)
  assert(j.lessonAdvance('hp'));assert.deepEqual(init(b),pool);assert.equal(s.rng,rng)
  const expected=mode==='challenge'?['katana_basic','katana_basic','katana_retreat']:['katana_basic','katana_lotus_pluck','katana_retreat','katana_lotus_blaze']
  for(const [i,id] of expected.entries()){
    const l=s.openingLesson
    assert.equal(l.step,'card');assert.equal(G.definition(s,l.uid).origin,id)
    assert.equal(G.cardReason(s,b.hand.indexOf(l.uid)),'')
    assert(!j.lessonAdvance('card')&&!j.dispatch({type:'endTurn'}).ok&&!j.dispatch({type:'auto'}).ok)
    for(const [index,uid] of b.hand.entries())if(!sameCard(G,s,uid,l.uid))assert(!j.dispatch({type:'play',index}).ok)
    if(l.discard)assert(!j.dispatch({type:'play',index:b.hand.indexOf(l.uid),choice:[l.uid]}).ok)
    assert.equal(b.cardsPlayed||0,i);const hp=b.enemies[0].hp,played=l.uid
    const res=guidedPlay(j,G);assert(res.ok,res.reason)
    assert(res.events.some(e=>e.type==='card-start'&&e.instanceId===played&&e.id===id))
    assert.equal(b.turn,1);assert(b.enemies[0].hp<=hp)
    if(i===0){
      assert(b.heat>0&&b.bookGauge>0)
      const state=JSON.stringify(s.openingLesson),receipt=JSON.stringify([b.hand,b.draw,b.discard,b.heat,b.enemies[0].hp,b.cardsPlayed])
      j=make(mem,mode);j.begin();s=j.state;b=s.battle
      assert.equal(JSON.stringify(s.openingLesson),state);assert.equal(JSON.stringify([b.hand,b.draw,b.discard,b.heat,b.enemies[0].hp,b.cardsPlayed]),receipt)
    }
  }
  assert.equal(s.openingLesson.step,'ward');const shield=mode==='challenge'?93:465
  assert.equal(b.enemies[0].violet,shield);assert(b.events.some(e=>e.type==='boss-phase'&&e.violet===shield))
  assert.equal(b.heatUsed,15);assert.deepEqual(s.deck,deck)
  j=make(mem,mode);j.begin();s=j.state;b=s.battle
  assert.equal(s.openingLesson.step,'ward');assert(j.lessonAdvance('ward'))
  assert.equal(s.openingLesson.phase,'player');assert(!j.lessonAdvance('ward'))
  assert(j.dispatch({type:'endTurn'}).ok);assert.equal(s.openingLesson.phase,'assist')
  j.introduceAssist();j.introduceAssist()
  let moves=0
  while(s.battle&&moves<24){
    const move=j.assistBeat(moves);assert(move);moves++
    assert(!j.assistBeat(moves-1));j.finishBeat(move.step)
  }
  assert(moves>1);assert.equal(s.metrics.kills,1);assert.equal(j.receipt.turns,2)
  console.log(mode+': true walking entry, ordered legal cards, live '+shield+' ward, free turn and one T2 rescue preserved across Continue.')
}
// Complete the guided sequence first, then choose all remaining cards freely.
if(group==='guide-solo'){
  const mode='challenge',mem=memory(),j=make(mem,mode,14),b=approach(j),s=j.state
  assert.equal(b.enemies[0].hp,186);assert(j.lessonAdvance('hp'))
  for(let i=0;i<3;i++){assert.equal(s.openingLesson.step,'card');assert(guidedPlay(j,G).ok)}
  assert.equal(s.openingLesson.step,'ward');assert.equal(b.enemies[0].violet,93)
  assert(j.lessonAdvance('ward'));assert.equal(s.openingLesson.phase,'player')
  const sequence='5 20:16 19 18 17 14:2 15 13 12 11 10 9 7 6'.split(' ')
  for(const action of sequence){
    const [id,pick]=action.split(':').map(x=>'art_instance_'+x),i=b.hand.indexOf(id)
    assert(i>=0&&b.turn===1&&s.battle);assert.equal(G.cardReason(s,i),'')
    const r=j.dispatch({type:'play',index:i,...(pick?{choice:[pick]}:{})});assert(r.ok,r.reason)
  }
  assert.equal(b.enemies[0].hp,0);assert.equal(s.metrics.kills,1)
  assert(!s.openingLesson&&!s.battle&&!b.events.some(e=>e.source==='fujino'))
  assert.equal(j.receipt.outcome,'win');assert.equal(j.receipt.turns,1)
  const continued=make(mem,mode);continued.begin();assert.equal(continued.receipt.turns,1)
  assert(!continued.state.openingLesson);assert.equal(continued.state.metrics.kills,1)
  console.log('Challenge: three taught cards raised the real 93 ward, then 14 free legal plays won on T1; one receipt, no guest including on Continue.')
}
// The starter hand holds several identical 胧太刀. Whichever copy a new player taps
// follows the lesson, and it ends on the same ward, heat and next steps.
if(group==='guide-custom')for(const mode of ['challenge','all-cards'])for(const seed of [221,6,14,42217,3]){
  const j=make(memory(),mode,seed),b=approach(j),s=j.state;let copies=0,choices=0
  j.lessonAdvance('hp')
  for(let n=0;s.openingLesson.step==='card';n++){
    assert(n<4);const {uid,discard}=s.openingLesson
    const index=b.hand.findLastIndex(id=>sameCard(G,s,id,uid)),pick=discard&&b.hand.findLast(id=>id!==b.hand[index]&&sameCard(G,s,id,discard))
    assert.equal(G.definition(s,b.hand[index]).name,G.definition(s,uid).name);if(b.hand[index]!==uid)copies++
    if(discard)choices=b.hand.filter(id=>id!==b.hand[index]&&sameCard(G,s,id,discard)).length
    const r=j.dispatch({type:'play',index,...(pick?{choice:[pick]}:{})});assert(r.ok,mode+' refuses an identical copy: '+r.reason)
  }
  assert.equal(s.openingLesson.step,'ward');assert.equal(b.enemies[0].violet,mode==='challenge'?93:465);assert.equal(b.heatUsed,15)
  assert.equal(b.cardsPlayed,mode==='challenge'?3:4);if(mode==='challenge')assert(copies>=2,'the check must really tap other copies')
  if(mode==='challenge'&&[42217,3].includes(seed))assert.equal(choices,seed===3?2:3,'several identical discards stay legal')
}
if(group==='guide-custom'){
  for(const arm of ['daggers','greatsword']){
    const j=make(memory(),'all-cards',6),b=approach(j,null,arm),s=j.state
    const hand=[...b.hand],draw=[...b.draw],rng=s.rng
    j.lessonAdvance('hp');assert.deepEqual([...b.hand],hand);assert.deepEqual([...b.draw],draw);assert.equal(s.rng,rng)
    for(let i=0;s.openingLesson.step==='card'&&i<3;i++){const r=guidedPlay(j,G);assert(r.ok,r.reason);assert.equal(b.arm,arm)}
    assert(['threshold','ward'].includes(s.openingLesson.step));j.lessonAdvance(s.openingLesson.step)
    assert.equal(s.openingLesson.phase,'player')
  }
  // Version migration: a pre-card page resumes on the real HUD, existing
  // unrestricted hands stay unrestricted and keep the exact cards and heat.
  const mem=memory(),j=make(mem,'challenge');approach(j)
  const slot=saveSlot('challenge'),old=JSON.parse(mem[slot]),hand=old.state.battle.hand.slice()
  old.state.openingLesson={phase:'briefing',page:2};mem[slot]=JSON.stringify(old)
  const c=make(mem,'challenge');c.begin();assert.deepEqual({...c.state.openingLesson},{phase:'guide',step:'hp'})
  assert.deepEqual([...c.state.battle.hand],hand)
  old.state.openingLesson={phase:'player'};mem[slot]=JSON.stringify(old)
  const free=make(mem,'challenge');free.begin();assert.deepEqual({...free.state.openingLesson},{phase:'player'})
  assert.deepEqual([...free.state.battle.hand],hand)
  console.log('Alternate weapons and both generations of Continue keep their legal decks and state.')
}
if(group==='entry-pose'||group==='entry-pose-challenge'){
  // Use her shipped actor, sword and real assistance cue. The CPU renderer
  // needs the authored skeleton and animation, but never samples bitmap maps.
  const {gunzipSync,gzipSync}=await import('node:zlib')
  const [T,{createYinling},{fujino},{cues}]=await Promise.all(['./dist/vendor/three.js','./dist/yinling.js','./dist/fujino.js','./dist/duel.js'].map(f=>import(f)))
  const d=JSON.parse(gunzipSync(fs.readFileSync(new URL('./dist/art/awakening/fujino.bin',import.meta.url))))
  delete d.images;delete d.textures;for(const m of d.materials)for(const k in m)if(/map$/i.test(k))delete m[k]
  const file=gzipSync(JSON.stringify(d)),requests=[],nativeFetch=globalThis.fetch
  globalThis.fetch=url=>{assert.equal(url,'./art/awakening/fujino.bin');return new Promise(done=>requests.push(done))}
  function lesson(){
    const j=make(memory(),group==='entry-pose-challenge'?'challenge':'all-cards',221),b=approach(j)
    j.lessonAdvance('hp');while(j.state.openingLesson.step==='card'){const l=j.state.openingLesson;assert(j.dispatch({type:'play',index:b.hand.indexOf(l.uid),...(l.discard?{choice:[l.discard]}:{})}).ok)}
    assert(j.lessonAdvance('ward'));assert(j.dispatch({type:'endTurn'}).ok);j.introduceAssist()
    return j
  }
  const j=lesson(),b=j.state.battle
  const move=j.assistBeat(0),clip=cues(move.events,{type:'assist'})[0];assert(clip.entry>0);assert.equal(move.before,move.hp)
  const layer=new T.Group(),button={hidden:true},actor=fujino(layer,button)
  const cold=actor.prepare();assert.equal(actor.prepare(),cold);assert.equal(actor.loadState,'loading');assert(!actor.ready)
  requests.shift()(new Response(null,{status:503}));await cold
  assert.equal(actor.loadState,'failed');assert.equal(actor.prepare(),cold);assert.equal(requests.length,0)
  const stale=actor.prepare(true);assert.equal(actor.loadState,'loading')
  layer.clear();assert.equal(actor.loadState,'idle') // previous scene's late response must not ready this scene
  const fresh=actor.prepare();requests.shift()(new Response(file));await stale;assert.equal(actor.loadState,'loading')
  requests.shift()(new Response(file));await fresh;assert(actor.ready);assert.equal(actor.loadState,'ready')
  console.log('Fujino: cold requests coalesced, failed attempt retained until retry, stale completion ignored.')
  const hero=createYinling(),target=new T.Vector3(2.05,0,0),stand=layer.children[0],model=stand.children[0],thigh=model.getObjectByName('right thigh'),sword=model.getObjectByName('Lionheart')
  const sample=t=>{actor.assist(hero,target,1.5,clip,t,t);stand.updateMatrixWorld(true);return {t,pos:stand.position.toArray(),foot:thigh.quaternion.toArray(),world:sword.getWorldPosition(new T.Vector3()).toArray()}}
  const samples=[];for(let i=0;i<=32;i++)samples.push(sample(i/32*clip.entry));samples.push(sample(clip.entry+.1))
  const first=samples[0],last=samples.at(-2),motion=new T.Quaternion().fromArray(first.foot)
  const distance=new T.Vector3().fromArray(first.pos).distanceTo(new T.Vector3().fromArray(last.pos))
  const angle=Math.max(...samples.map(s=>motion.angleTo(new T.Quaternion().fromArray(s.foot))))
  const segs=samples.slice(1).map((s,i)=>new T.Vector3().fromArray(s.pos).distanceTo(new T.Vector3().fromArray(samples[i].pos)))
  assert(distance>3.65&&distance<4.05);assert(angle>.5);assert(Math.max(...segs)<.4);assert.equal(clip.hits.length,0);assert(stand.visible&&sword.visible)
  console.log('Actual Fujino rig: '+distance.toFixed(2)+' m in '+clip.entry+' s, thigh rotates '+angle.toFixed(2)+' rad, draw has no damage or teleport.')
  // The actual next legal tutorial card, not a synthetic greatsword attack.
  j.finishBeat(move.step)
  const cut=j.assistBeat(move.step),[attack]=cues(cut.events,{type:'assist'})
  assert.equal(cut.id,'arts_oath_3');assert(attack.stage&&attack.hits[0].target===b.enemies[0].instanceId)
  // Camera preference must not switch the visible guest back to Cleave.
  const [plainView]=cues(cut.events,{type:'assist'},null,null,null,false)
  assert.equal(plainView.stage.routine,attack.stage.routine)
  const evadeEvents=cut.events.map(e=>e.type==='damage'?{type:'evade',source:e.source,target:e.target,hit:e.hit}:e)
  const [miss]=cues(evadeEvents,{type:'assist'})
  assert(miss.stage&&miss.hits.every(h=>h.type==='evade')&&miss.hits.length===attack.hits.length)
  // 烛烟 is not a made-up zero-damage strike: follow the rescue's legal
  // committed cards until the same physical support card is actually played.
  j.finishBeat(cut.step)
  let smokeMove
  while(j.state.battle&&j.state.openingLesson.phase==='assist'){
    const next=j.assistBeat(smokeMove?.step??cut.step)
    assert(next)
    smokeMove=next
    if(next.id==='arts_lastlight_7')break
    j.finishBeat(next.step)
  }
  assert.equal(smokeMove?.id,'arts_lastlight_7');assert.equal(smokeMove.hits,0)
  assert.equal(smokeMove.before,smokeMove.hp);assert.equal(smokeMove.damage,0)
  const [smoke]=cues(smokeMove.events,{type:'assist'}),[plainSmoke]=cues(smokeMove.events,{type:'assist'},null,null,null,false)
  assert(smoke.track&&smoke.stage.routine.gesture);assert.equal(smoke.stage.routine,plainSmoke.stage.routine)
  assert.equal(smoke.impact,.46);assert.equal(smoke.hits.length,0)
  const get=(root,name)=>root.getObjectByName(name)||root.getObjectByName(name.replaceAll(' ','_'))
  function bends(body,check=false){
    const pose=[]
    for(const side of ['right','left'])for(const [joint,arc] of [['shin','knee'],['elbow','elbow']]){
      const helper=get(body,side+' '+arc+' arc').quaternion
      if(check)assert(helper.angleTo(new T.Quaternion().slerp(get(body,side+' '+joint).quaternion,.5))<.001,side+' '+arc+' arc stayed in Guard')
      pose.push(...helper.toArray())
    }
    return pose
  }
  function checkSwing(guide,body,release){
    const sword=get(body,'Lionheart'),chest=get(body,'ribs')
    const readQ=()=>sword.getWorldQuaternion(new T.Quaternion())
    const relativeHilt=()=>sword.getWorldPosition(new T.Vector3()).sub(chest.getWorldPosition(new T.Vector3()))
      .applyQuaternion(guide.stand.getWorldQuaternion(new T.Quaternion()).invert())
    const at=(a,t)=>{guide.assist(hero,target,1.5,a,t,t);guide.stand.updateMatrixWorld(true)}
    const pre=.15,contact=attack.hits[0].at
    at(clip,clip.span);const drawn=readQ()
    const elbows=['right','left'].map(side=>get(body,side+' elbow'))
    const start=elbows.map(elbow=>elbow.getWorldPosition(new T.Vector3()))
    at(attack,1/60)
    assert(drawn.angleTo(readQ())<.15,'blade flipped between Draw and the thrust')
    for(const [i,elbow] of elbows.entries())
      assert(elbow.getWorldPosition(new T.Vector3()).distanceTo(start[i])<.05,'elbow jumped on the first thrust frame')
    at(attack,pre);const before=readQ()
    // Follow the actual rear wrist through the low draw, not the sleeve silhouette.
    for(const t of [contact-.30,contact-.22,contact-.18]){
      at(attack,t)
      const hand=get(body,'left hand'),w=hand.getWorldPosition(new T.Vector3())
      const fore=w.clone().sub(elbows[1].getWorldPosition(new T.Vector3()))
      const palm=hand.localToWorld(new T.Vector3(-.0167,-.0652,.0147))
      const grip=sword.worldToLocal(palm.clone())
      const reach=w.clone().sub(chest.getWorldPosition(new T.Vector3())).applyQuaternion(guide.stand.getWorldQuaternion(new T.Quaternion()).invert())
      assert(reach.z>.055,'rear wrist tucked behind the torso during the low draw')
      assert(fore.angleTo(palm.sub(w))<.82,'rear fist folds backward in the windup')
      assert(Math.hypot(grip.x,grip.z)<.001&&Math.abs(grip.y-.09)<.005,'rear palm leaves the handle in the windup')
    }
    at(attack,contact-.18)
    assert(relativeHilt().y<-.13,'the thrust must load below the chest')
    at(attack,contact);const impact=readQ()
    assert(relativeHilt().z>.41,'the hilt stayed against the chest on impact')
    assert(before.angleTo(impact)>.4,'the authored thrust changes the actual sword direction')
    for(const side of ['right','left']){
      const hand=get(body,side+' hand'),wrist=hand.getWorldPosition(new T.Vector3())
      const forearm=wrist.clone().sub(get(body,side+' elbow').getWorldPosition(new T.Vector3()))
      const palm=hand.localToWorld(new T.Vector3(side==='right'?.0167:-.0167,-.0652,.0147))
      const grip=sword.worldToLocal(palm.clone())
      assert(Math.hypot(grip.x,grip.z)<.001&&Math.abs(grip.y-(side==='right'?-.06:.08))<.013,side+' palm left the handle')
      assert(forearm.angleTo(palm.sub(wrist))<(side==='right'?.55:1),side+' wrist folded back on the thrust')
    }
    if(release){
      assert(body.visible&&!guide.stand.children[0].visible)
      bends(body,true)
      const fallback=guide.stand.children[0]
      for(const name of ['pelvis','ribs','right hand','left hand','Lionheart']){
        const a=get(body,name),b=get(fallback,name)
        assert(a.getWorldPosition(new T.Vector3()).distanceTo(b.getWorldPosition(new T.Vector3()))<.001,'tier loses '+name)
        assert(a.getWorldQuaternion(new T.Quaternion()).angleTo(b.getWorldQuaternion(new T.Quaternion()))<.001,'tier loses '+name+' rotation')
      }
    }
    at(miss,contact);assert(impact.angleTo(readQ())<.001,'evading the damage must not remove the attackers stroke')
    // Returning to an authored non-attack clip must release the procedural bones.
    at(clip,clip.entry+.33);const guard=chest.quaternion.clone()
    at(attack,contact);at(clip,clip.entry+.33)
    assert(guard.angleTo(chest.quaternion)<.001,'stale battle pose held through Draw')
  }
  function checkSmoke(guide,body,release){
    const sword=get(body,'Lionheart'),chest=get(body,'ribs'),hand=get(body,'right hand')
    const at=(a,t)=>{guide.assist(hero,target,1.5,a,t,t);guide.stand.updateMatrixWorld(true)}
    const pose=()=>[chest.quaternion.clone(),hand.quaternion.clone(),sword.getWorldQuaternion(new T.Quaternion())]
    at(smoke,0);const idle=pose()
    at(smoke,smoke.impact);const contact=pose()
    const tip=new T.Vector3(0,-1,0).applyQuaternion(contact[2]);assert(tip.y<-.3,'烛烟 points its blade toward the ground')
    // Distinguish the authored plant, not merely generic Guard or any motion.
    assert(contact[0].angleTo(idle[0])>.20&&contact[2].angleTo(idle[2])>.6)
    const legacy={...smoke};delete legacy.track;delete legacy.stage
    at(legacy,smoke.impact);const old=pose()
    assert(contact[0].angleTo(old[0])>.15&&contact[1].angleTo(old[1])>.6&&contact[2].angleTo(old[2])>1,'烛烟 still plays the old generic support gesture')
    at(smoke,smoke.impact)
    if(release){
      assert(body.visible&&!guide.stand.children[0].visible)
      bends(body,true)
      const fallback=guide.stand.children[0]
      for(const name of ['pelvis','ribs','right hand','left hand','Lionheart']){
        const a=get(body,name),b=get(fallback,name)
        assert(a.getWorldPosition(new T.Vector3()).distanceTo(b.getWorldPosition(new T.Vector3()))<.001,'smoke tier loses '+name)
        assert(a.getWorldQuaternion(new T.Quaternion()).angleTo(b.getWorldQuaternion(new T.Quaternion()))<.001,'smoke tier loses '+name+' rotation')
      }
    }
    at(smoke,smoke.span);assert(chest.quaternion.angleTo(idle[0])<.04,'烛烟 failed to recover to its authored guard')
    at(clip,clip.entry+.33);const draw=pose();at(smoke,smoke.impact);at(clip,clip.entry+.33)
    assert(chest.quaternion.angleTo(draw[0])<.001&&hand.quaternion.angleTo(draw[1])<.001,'gesture leaks through Draw')
    return contact[0]
  }
  checkSwing(actor,model,false);checkSmoke(actor,model,false)
  const {setModelQuality}=await import('./dist/character-model.js')
  globalThis.self??=globalThis
  globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
  globalThis.fetch=async(url,opts)=>{
    if(String(url).startsWith('blob:'))return nativeFetch(url,opts)
    return new Response(url==='./art/awakening/fujino.bin'?file:fs.readFileSync(url))
  }
  layer.clear()
  for(const quality of ['1','2']){
    setModelQuality(quality)
    const guide=fujino(layer,button);await guide.arrive()
    const view=guide.stand.children.find(o=>o.userData.cast)
    assert.equal(view?.userData.cast.tier,quality==='1'?'lite':'full')
    const post={id:1,x:0,h:0,z:0},camera=new T.PerspectiveCamera(46,16/9,.035,180)
    const idle=()=>guide.update(post,false,target,camera,0)
    idle()
    const rest=bends(view)
    checkSwing(guide,view,true);const smokeContact=checkSmoke(guide,view,true)
    // Finally go through the same duel.run/update presentation entry as play.js.
    const {createDuel}=await import('./dist/duel.js'),noop=()=>{},seen=[],shown=[]
    globalThis.document??={querySelector:()=>null}
    const scene=new T.Scene();scene.add(hero.root,layer)
    const trip=lesson()
    const duel=createDuel({scene,hero,guide,trip,motion:{checked:quality==='2'},distance:{valueAsNumber:1.62},
      camera,world:{stages:[172,268]},lights:{sky:{material:{uniforms:{stage:{value:0}}}}},
      audio:{effect:noop},tex:new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})})
    duel.begin(new Proxy({beat(c){seen.push(c)},hit(h){shown.push(h)}},{get:(o,k)=>o[k]??noop}));duel.skip()
    if(quality==='1')duel.switchView()
    // Replay every card, including the jumps after the ground thrust.
    const sword=get(view,'Lionheart'),tip=new T.Vector3()
    let beat=0,clock=0,closest=Infinity,sawThrust=false
    while(trip.state.battle&&trip.state.openingLesson.phase==='assist'){
      const move=trip.assistBeat(beat)
      seen.length=0;shown.length=0;duel.run(move.events,{type:'assist'})
      let visible=false
      for(let frame=0;duel.locked&&frame<800;frame++){
        duel.update(clock+=1/60,1/60)
        if(!view.visible||!guide.stand.visible||hero.root.visible)continue
        visible=true
        if(move.step===smokeMove.step)closest=Math.min(closest,get(view,'ribs').quaternion.angleTo(smokeContact))
        if(beat){
          sword.localToWorld(tip.set(0,-1.29,0)).project(camera)
          assert(Math.max(Math.abs(tip.x),Math.abs(tip.y))<1,move.id+' sword left the frame at '+frame)
        }
      }
      assert(!duel.locked&&visible,'visible model finished '+move.id)
      if(move.step===cut.step){
        sawThrust=true
        assert(seen.some(c=>c.source==='fujino'&&c.stage?.routine===attack.stage.routine))
        assert.deepEqual(shown.map(h=>[h.type,h.target,h.hp,h.violet]),attack.hits.map(h=>[h.type,h.target,h.hp,h.violet]))
      }
      if(move.step===smokeMove.step){
        assert(seen.some(c=>c.source==='fujino'&&c.stage?.routine===smoke.stage.routine));assert.equal(shown.length,0)
      }
      trip.finishBeat(move.step);beat=move.step
    }
    assert(sawThrust&&closest<.09,'missing thrust or authored no-hit gesture: '+closest)
    duel.close()
    if(quality==='2'){
      function change(q){
        const mounted=new Promise(resolve=>{
          const ready=({child})=>{guide.stand.removeEventListener('childadded',ready);resolve(child)}
          guide.stand.addEventListener('childadded',ready)
        })
        setModelQuality(q)
        if(q==='1')assert(guide.stand.children[0].visible)
        return mounted
      }
      // Drop Full while her cast is paused. The replacement must match the
      // resident before the next animation tick, then give the post its own pose.
      guide.assist(hero,target,1.5,smoke,smoke.impact,0)
      const cast=bends(view,true)
      const lite=await change('1')
      assert.equal(lite.userData.cast.tier,'lite')
      assert.deepEqual(bends(lite,true),cast)
      guide.assist(hero,target,1.5,smoke,smoke.impact,0)
      assert.deepEqual(bends(lite,true),cast)
      idle();assert.deepEqual(bends(lite),rest)
      // A mount between ticks must also restore the run before the first draw.
      for(const q of ['2','1']){
        const run=()=>guide.assist(hero,target,1.5,clip,.52,.52)
        run()
        hero.combat(.52,{})
        const hand=hero.grip.getWorldPosition(new T.Vector3())
        const next=await change(q)
        assert.equal(next.userData.cast.tier,q==='1'?'lite':'full')
        assert(hero.grip.getWorldPosition(new T.Vector3()).distanceTo(hand)<1e-6,'changing Fujino moved the player')
        const pose=()=>['right foot','right hand','Lionheart'].map(name=>{
          const bone=get(next,name)
          bone.updateWorldMatrix(true,false)
          return bone.matrixWorld.clone()
        })
        const mounted=pose()
        run()
        for(const [i,m] of pose().entries())
          assert(m.elements.every((x,k)=>Math.abs(x-mounted[i].elements[k])<1e-6),'Fujino lost her entry pose on tier '+q)
        guide.assist(hero,target,1.5,clip,clip.entry+.33,0)
        idle();assert.deepEqual(bends(next),rest)
      }
    }
    layer.clear()
  }
  console.log('Tutorial Lion Oath thrust, miss, 烛烟 ground-point gesture, recovery and real Full/Lite/field sword rigs passed.')

}
{
  // Every card played measures the hand twice at most: the old places before the panels change, the new ones in a single pass.
  const play=fs.readFileSync(new URL('./dist/play.js',import.meta.url),'utf8')
  const body=name=>{const at=play.indexOf('\n  function '+name+'(');assert(at>=0,name);return play.slice(at,play.indexOf('\n  }\n',at))}
  const [,settle]=body('drawHand').split('const after=places()')
  assert(settle&&!/offsetLeft|getBoundingClientRect/.test(settle),'no layout read between hand animations')
  const act=body('act')
  assert(act.indexOf('?places():null')>0&&act.indexOf('?places():null')<act.indexOf("classList.add('busy')"),'a play measures the hand before it touches the panels')
  assert(act.indexOf('room=measure()')<act.indexOf("classList.add('busy')"))
  assert.doesNotMatch(body('artFrame'),/client(Width|Height)/,'a flying card does not force a layout every frame')
  assert.match(play,/addEventListener\('resize',forgetRoom\)/);assert.match(play,/addEventListener\('rotationchange',forgetRoom\)/)
}
