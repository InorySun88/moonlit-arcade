import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
// Real story flags, battle, title-Continue serialization and legal combat cards.
// No support ids, gauge, charge-awarding hits or party rewards fabricated.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {altarPages,prayerPage} from './dist/altar-story.js'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js')
const {cues,shouldWarmGuide}=await import('./dist/duel.js')
const {practice}=await import('./dist/practice.js')
const A=G.partyAssists,world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const stash=()=>({getItem(k){return this[k]??null},setItem(k,v){this[k]=v}})
const story=(mode,mem)=>createJourney(world,buildMap(layout),mem,221,mode)
const resume=(mode,mem)=>{const j=story(mode,mem);j.begin();return j}
const list=s=>A.roster(s).map(p=>p.id)
const checkNoAssist=j=>assert(!j.dispatch({type:'partyAssist',id:'fujino'}).ok)
function join(mode,mem){
  const j=story(mode,mem),pos={...j.begin({newGame:true,teach:true})};j.enter(pos,0)
  assert.deepEqual(list(j.state),[])
  assert.equal(A.configure(j.state,'lord_0').ok,false)
  for(let i=0;i<320&&!j.state.battle;i++){
    j.map.walk(pos,0,-.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(pos,0);j.fieldContact(pos,0,i*.02)
  }
  assert.equal(j.state.battle.worldEventId,'encounter_early_flow_guard');checkNoAssist(j)
  assert(shouldWarmGuide(j.state,true),'the real opening lesson warms its guide without a token')
  assert(!shouldWarmGuide(j.state,false))
  assert(j.lessonAdvance('hp',true));assert(j.dispatch({type:'endTurn'}).ok);j.introduceAssist()
  while(j.state.battle){const beat=j.assistBeat(j.state.openingLesson.step);assert(beat);j.finishBeat(beat.step)}
  j.finishOpeningLesson();assert(j.receipt.altarPromise);assert.deepEqual(list(j.state),[])
  const place={...j.leave()};j.enter(place,place.yaw)
  for(const {step} of altarPages.filter(x=>x.step<=prayerPage))assert(j.altarPage(step,1))
  for(let i=0;i<600&&!j.prompt().includes('祈祷');i++){
    j.map.walk(place,0,.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(place,Math.PI)
  }
  assert(j.interact().prayer)
  for(const {step} of altarPages.filter(x=>x.step>prayerPage))assert(j.altarPage(step,1))
  assert.deepEqual(list(j.state),[],'prayer still recruits the companion, not her assist token')
  assert(j.state.worldState.flags.fujino_companion)
  return j
}
const copy=val=>JSON.stringify(val)
const owner=s=>{const b=s.battle;return copy([s.loadouts,s.deck,s.hp,s.souls.red,b.arm,b.hand,b.draw,b.discard,b.excluded,
  b.spent,b.turn,b.heat,b.heatCap,b.heatUsed,b.scale,b.block,b.energy,b.comboHits,b.focus,b.bookRank,b.bookGauge,b.clones,b.piles])}
function cast(j,id){
  const s=j.state,b=s.battle,before=owner(s),foe=b.enemies[b.enemyIndex],hp=foe.hp
  const res=j.dispatch({type:'partyAssist',id})
  assert(res.ok,res.reason);assert(A.value(b)===0);assert(!j.dispatch({type:'partyAssist',id}).ok)
  const hits=res.events.filter(e=>e.type==='damage'&&e.source==='assist:'+id)
  assert(hits.length&&hits.every(e=>e.target&&e.skillId))
  const starts=res.events.filter(e=>e.type==='card-start'&&e.assist===id)
  assert.deepEqual(starts.map(e=>e.id),A.build(s,A.profiles[id]).slice(0,starts.length))
  const clips=cues(res.events,{type:'partyAssist'},true)
  assert.equal(clips.filter(c=>c.assistant===id).length,starts.length)
  assert(clips.some(c=>id==='fujino'?c.kind==='assist'&&c.ally:c.aspect===id))
  if(s.battle&&s.battle.wave===b.wave){assert.equal(owner(s),before);assert(foe.hp<hp||hits.some(h=>h.violet>0||h.shield>0))}
  return starts.length
}
function finishWithFujino(j){
  const s=j.state
  for(let n=0;s.battle&&s.battle.turn<=40&&n<600;n++){
    // Use actual earned potions proactively before the risky boss turn,
    // then the live Auto policy between manual assists. A whole-card lock
    // changes the seeded prior route; don't assume Auto alone guarantees victory.
    const b=s.battle
    if(s.potions&&!b.potionUsed&&s.hp<s.maxhp*.7&&!G.combos.overheated(b)){assert(j.dispatch({type:'potion'}).ok);continue}
    const ready=A.value(b)===100
    const a=ready?{type:'partyAssist',id:'fujino'}:{type:'auto'}
    const r=j.dispatch(a);assert(r.ok,r.reason)
  }
  assert(!s.battle);assert.equal(s.lastBattle?.outcome,'win')
}
// No special access to the charge meter: use the current legal hand. Copy
// choices use the same resolver as Auto; end-turn does not empty the gauge.
function fill(j){
  let n=0
  while(j.state.battle&&A.value(j.state.battle)<A.MAX&&n++<65){
    const b=j.state.battle,old=A.value(b),i=G.combos.hint(j.state,true)
    const a=i<0?{type:'endTurn'}:{type:'play',index:i}
    const r=j.dispatch(a);assert(r.ok,JSON.stringify([a,r.reason]))
    const after=A.value(b);assert(after>=old&&after<=Math.min(A.MAX,old+A.perAttack))
  }
  assert(j.state.battle&&A.value(j.state.battle)===A.MAX,'never reached full gauge')
}
// Derive both overheat repros from the same earned full meter. No state or
// random stream is edited; the dispatches below are the actual player's cards.
function heatCheck(mode,mem){
  const key=saveSlot(mode),bank=stash();bank[key]=mem[key]
  const j=resume(mode,bank),s=j.state,b=s.battle
  // Play on until the hand also holds a card the heat lock stops; which cards are left depends on the deal.
  const locked=()=>b.hand.findIndex((id,i)=>G.cardReason(s,i)===G.combos.heatLock)
  for(let n=0;n<45&&s.battle===b&&!(G.combos.overheated(b)&&locked()>=0);n++){
    const playable=b.hand.map((id,i)=>({i,c:G.definition(s,id)})).filter(x=>!G.cardReason(s,x.i)&&!x.c.link)
    playable.sort((a,z)=>(z.c.move?.heat||0)-(a.c.move?.heat||0)||a.c.id.localeCompare(z.c.id))
    const r=j.dispatch(playable.length?{type:'play',index:playable[0].i}:{type:'endTurn'})
    assert(r.ok,r.reason)
  }
  assert(s.battle===b&&G.combos.overheated(b)&&A.value(b)===A.MAX,mode+' did not reach legal overheat')
  const before=owner(s),saved=legacyBattleFixture(bank[key],s)
  assert.equal(A.reason(s,'fujino'),'')
  // Ordinary non-venting cards and items still obey heat; neither may spend the assist.
  const at=locked()
  assert(at>=0);assert.equal(j.dispatch({type:'play',index:at}).reason,G.combos.heatLock)
  assert.equal(j.dispatch({type:'potion'}).reason,G.combos.heatLock)
  assert.equal(j.dispatch({type:'assistConfig',id:'lord_0'}).ok,false)
  assert(j.dispatch({type:'assistConfig',id:'fujino',cards:A.build(s,A.profiles.fujino)}).ok)
  assert.equal(owner(s),before);assert.equal(cast(j,'fujino'),3)
  console.log(mode,'real full heat '+b.heat+'/'+b.heatCap+'; configuration and three guest beats, one spend, ordinary heat locks preserved')
  return saved
}
const storyCases=(await import('./test-fujino-guidance.mjs')).makeFujinoAssistCases()
const modeArg=process.argv.find(x=>x==='challenge'||x==='all-cards')
for(const mode of modeArg?[modeArg]:['challenge','all-cards']){
  const mem=stash(),key=saveSlot(mode);join(mode,mem)
  mem[key]=storyCases.find(c=>c.mode===mode).assistReady
  let j=resume(mode,mem),s=j.state
  assert.deepEqual(list(s),['fujino'],'earned the token by reading chapter 02')
  assert(!shouldWarmGuide(s,true),'no live battle to prewarm')
  assert(j.dispatch({type:'assistConfig',id:'fujino'}).ok,'select the original, earned three-beat assist');
  if(mode==='all-cards'){
    const before=copy(s),round=practice(s)
    const check=()=>{
      const copy=round.state
      assert.deepEqual(list(copy),['fujino'])
      assert(copy.battle.sparring)
      assert.equal(A.reason(copy,'fujino'),'当前不能发动助战')
      assert(!shouldWarmGuide(copy,false),'never prewarm the hidden campaign guide in practice')
    }
    check()
    round.deal();check()
    round.deal(true);check()
    round.match('court_frost','repeat');check()
    round.choose(round.style);check()
    assert.equal(copy(s),before,'the practice round is disposable')
  }
  const p=A.profiles.fujino,chosen=['weapon_greatsword','arts_oath_5','tech_greatsword']
  assert.deepEqual(A.build(s,p),chosen);assert(A.valid(s,p,chosen))
  for(const ids of [[],chosen.slice(1),chosen.slice().reverse(),['weapon_greatsword','arts_zenith_1','tech_greatsword'],
    ['weapon_greatsword','arts_oath_8','tech_greatsword'],[...chosen,chosen[0]]])assert(!A.configure(s,p.id,ids).ok)
  // Step onto the actual courtyard challenge. The route's map movement is
  // skipped here, not its fight/loot logic or ward/return rules.
  j.enter(j.map.zones.get(83).bossTile,0);assert.match(j.bossReason(),/月影钥匙/);assert(!j.interact().ok&&!s.battle)
  const tile=j.map.zones.get(26).bossTile;j.enter(tile,0)
  const carried=A.reserve(s)
  assert.equal(j.bossReason(),'');assert(j.interact().ok,j.prompt());assert.equal(s.battle.roomBossId,'lord_0');assert.equal(A.value(s.battle),carried)
  if(carried<A.MAX)checkNoAssist(j)
  assert(shouldWarmGuide(s,true),'ordinary earned assist still prewarms from cold')
  assert(!shouldWarmGuide(s,false))
  fill(j);let b=s.battle,body=owner(s),charge=b.assistCharge
  const disk=mem[key],restart=resume(mode,mem);assert(restart.encounterReady&&!restart.state.battle);assert(restart.interact().ok)
  assert.equal(A.value(restart.state.battle),carried);fill(restart);assert.equal(A.value(restart.state.battle),charge);assert.equal(owner(restart.state),body);restart.suspend()
  const legacy=stash();legacy[key]=legacyBattleFixture(disk,s)
  const heated=heatCheck(mode,legacy)
  if(process.argv.includes('--fixture')){
    const f=process.argv[process.argv.indexOf('--fixture')+1]
    writeFileSync(f,process.argv.includes('--hot')?heated:legacy[key]);console.log(mode,'saved genuine full gauge, title Continue fixture');continue
  }
  assert.equal(cast(j,p.id),3)
  const after=owner(s);assert.equal(A.value(j.state.battle),0);assert.equal(owner(j.state),after);assert.equal(mem[key],disk)
  const spent=stash();spent[key]=legacyBattleFixture(disk,s);const old=resume(mode,spent)
  assert(old.legacyBattle);assert.equal(A.value(old.state.battle),0);assert.equal(owner(old.state),after);old.suspend()
  // Auto may earn charge, but never spends the meter or opts into an ally.
  const auto=j.dispatch({type:'auto'});assert(auto.ok)
  assert(!auto.events.some(e=>e.assist||e.type==='transform'))
  s=j.state
  if(mode==='all-cards'){
    // This is a real campaign story save, with its earned level and meter.
    // Count actual victory, not an arbitrary 150 individual button presses or
    // a stale lastBattle receipt while the live crown is still fighting.
    finishWithFujino(j)
    assert(s.bosses['0:26'])
    assert(!s.souls.red.soul_lord_0&&!s.bossCopies.boss_lord_0)
    assert.deepEqual(list(s),['fujino']);assert(!s.bestiary.secret_0_3?.kills)
    j.leave();j=resume(mode,mem);s=j.state;assert.deepEqual(list(s),['fujino'])
    const next=j.map.zones.get(83).bossTile;j.enter(next,0)
    assert.equal(j.bossReason(),'');assert(j.interact().ok);assert.equal(s.battle.roomBossId,'secret_0_3')
    assert(!A.configure(s,'lord_0').ok)
    finishWithFujino(j)
    assert.equal(s.souls.red.soul_lord_0,1);assert.equal(s.bossCopies.boss_lord_0,1)
    assert.deepEqual(list(s),['fujino','lord_0'])
    j.leave()
    const trialTile=j.map.zones.get(44).bossTile;j.enter(trialTile,0)
    assert.equal(j.bossReason(),'');assert(j.interact().ok)
    assert(j.dispatch({type:'assistConfig',id:'lord_0'}).ok);assert.equal(A.active(s).id,'lord_0')
    assert(!j.dispatch({type:'assistConfig',id:'lord_7'}).ok)
    const writer=mem.setItem,mounted=mem[key]
    mem.setItem=()=>{throw new DOMException('test-only write refusal','QuotaExceededError')}
    try{
      // In-battle configuration changes are live only. Restore the selection
      // for the following fox proof; disk remains the unedited prebattle state.
      assert(j.dispatch({type:'assistConfig',id:'fujino',cards:chosen}).ok)
      assert.equal(s.assistChoice,'fujino');assert(j.dispatch({type:'assistConfig',id:'lord_0'}).ok);assert.equal(mem[key],mounted)
    }finally{mem.setItem=writer}
    fill(j);const sealed=s.souls.red.soul_lord_0
    if(process.env.ASSIST_FOX_FIXTURE)writeFileSync(process.env.ASSIST_FOX_FIXTURE,legacyBattleFixture(mem[key],s))
    // Branch the genuinely earned fox/full-gauge trial. Find a legal final
    // cast by replaying ordinary attacks (not by reducing an enemy's HP).
    // A final-action spend must bank zero and never reappear next battle.
    const clone=at=>G.migrate(JSON.parse(copy(at))),proof=clone(s)
    let carryProof=false
    for(let n=0;n<500&&proof.battle;n++){
      const b=proof.battle,e=b.enemies[b.enemyIndex]
      if(A.reserve(proof)===100&&e.hp<=250&&b.enemies.filter(e=>e.hp>0).length===1&&!b.waves.length){
        const q=clone(proof)
        assert(G.dispatch(q,{type:'partyAssist',id:'lord_0'}).ok)
        if(!q.battle&&q.lastBattle?.outcome==='win'){
          assert.equal(A.reserve(q),0)
          assert(G.startBattle(q,{zone:0,node:17,type:'战斗',monsters:[{id:'mob_0_0',kind:'normal',level:1}],fieldLevel:1,waves:[]}).ok)
          assert.equal(A.reserve(q),0);carryProof=true;break
        }
      }
      if(proof.potions&&proof.hp<proof.maxhp*.7&&!G.combos.overheated(b))assert(G.dispatch(proof,{type:'potion'}).ok)
      const i=G.combos.hint(proof,true);assert(G.dispatch(proof,i>=0?{type:'play',index:i}:{type:'endTurn'}).ok)
    }
    assert(carryProof,'real unlocked lord assist ends the encounter and the next encounter inherits zero')
    assert.equal(cast(j,'lord_0'),3);assert.equal(s.souls.red.soul_lord_0,sealed)
    assert(!s.battle?.morph);assert.equal(A.active(s).id,'lord_0')
    // Before this PR, souls could still be equipped; a mid-form save stored
    // its untouched physical body piles under morph.saved. Migrate once,
    // preserve its chosen deck, occupied slots and inventory, and remain playable.
    const old=structuredClone(s),b=old.battle,soul='soul_lord_0'
    const bh=b.hand.slice(),bd=b.draw.slice(),uid=bh[0],retired=G.definition(old,uid).origin
    const pos=old.loadouts.katana.indexOf(retired);assert(pos>=0)
    const original=old.loadouts.katana.slice();old.loadouts.katana[pos]=soul
    b.cardData[uid]={...G.getContent().cards[soul],id:uid,origin:soul}
    b.morph={owner:'lord_0',charges:2,attacks:1,step:0,saved:{hand:bh,draw:bd,discard:b.discard,excluded:b.excluded,spent:b.spent}}
    b.hand=['aspect_0_0'];b.draw=['aspect_0_1'];b.discard=[];b.excluded=[];b.spent=[]
    delete old.assistSchema
    const inventory=copy([old.souls,old.bossCopies,old.summonOwned,old.extraDeck])
    const migrated=G.migrate(old)
    assert.equal(copy([migrated.souls,migrated.bossCopies,migrated.summonOwned,migrated.extraDeck]),inventory)
    assert(!migrated.battle.morph);assert.deepEqual(Array.from(migrated.battle.hand),bh);assert.deepEqual(Array.from(migrated.battle.draw),bd)
    assert(!G.definition(migrated,uid).mantle);assert(!migrated.loadouts.katana.includes(soul))
    assert.equal(migrated.loadouts.katana.length,original.length)
    assert.deepEqual(Array.from(migrated.loadouts.katana).filter((_,i)=>i!==pos),original.filter((_,i)=>i!==pos))
    assert(!G.arsenal.legal(migrated,migrated.loadouts.katana,'katana'));assert(list(migrated).includes('lord_0'))
    const afterMigrate=owner(migrated);assert.equal(owner(G.migrate(migrated)),afterMigrate)
    console.log('Moonbreaker gives no fox; actual Peony Court win unlocks soul and contract, then selected fox assist in a separate trial; old active form migrated idempotently.')
  }
  // Unit-only entitlement and loadout checks. These do not mint progress in
  // the playable scenario or give a first-run player any extra cards.
  const probe=structuredClone(j.state),kernel=A.profiles.fujino
  probe.friendships??={};probe.friendships.fujino={rank:15}
  for(const id of ['arts_oath_8','arts_oath_9'])delete probe.souls.red[id]
  assert(!A.valid(probe,kernel,['weapon_greatsword','arts_oath_8','arts_oath_9']))
  probe.souls.red.arts_oath_8=probe.souls.red.arts_oath_9=1
  const late=['weapon_greatsword','arts_oath_8','arts_oath_9']
  assert(A.configure(probe,'fujino',late).ok);assert.deepEqual(A.build(probe,kernel),late)
  assert(!A.configure(probe,'fujino',[late[0],late[2],late[1]]).ok)
  assert(!A.configure(probe,'fujino',[late[0],late[1],late[1]]).ok)
  probe.friendships.fujino.rank=0;assert.deepEqual(A.build(probe,kernel),chosen)
  console.log(mode,'actual altar recruitment and Field Post token, throne battle, legal charge, fixed three moves, auto and two Continues passed')
}
