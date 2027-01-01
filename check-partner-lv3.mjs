// CPU contracts: shipped rule engine, deterministic real encounters, real
// campaign progress/Continues and failure paths. First-draw GPU proof is
// separate in check-partner-combat-browser.mjs; the fake draw below is not one.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {partnerFilm} from './dist/partner-films.js'
import {partners,partnerMark,partnerPermit} from './dist/rules/partner-ultimates.js'
import {partnerStage} from './dist/partner-combat-film.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js'),A=G.partyAssists,js=JSON.stringify
const fresh=(mode,p,{def=5,hp=1000,atk=24,enemy='mob_0_0',count=2,waves=[],evade=false,shield=false}={})=>{
  const s=G.newGame(12345,mode)
  const u={id:enemy,kind:'normal',level:1}
  assert(G.startBattle(s,{zone:0,node:17,type:'战斗',monsters:Array.from({length:count},()=>u),fieldPostAmbush:true,waves}).ok)
  const b=s.battle,e=b.enemies[0]
  Object.assign(s,{atk,crit:.04,rng:12345,assistChoice:'partner_'+p})
  b.hp=e.hp=hp;b.maxhp=e.maxhp=1000;b.def=e.def=def;b.enemyBlock=e.enemyBlock=shield?3:0
  if(shield){e.violet=15;e.stage={id:'phase_1',buff:{}}}
  if(evade)e.states.push({id:'evasion',remaining:8,chance:.45})
  b.assistCharge=100;s.roomExploration.wallDoors??={};s.roomExploration.wallDoors.breach=true
  return {s,b,e,id:'partner_'+p}
}
const meta=p=>({...partnerFilm(p,3,true),draw:()=>true})
const permit=(s,id)=>partnerPermit(partnerMark(s,id),meta(partners[id].film))
const owner=(s,b)=>JSON.stringify([s.deck,s.loadouts,s.hp,b.hand,b.draw,b.discard,b.excluded,b.energy,b.heat,b.heatUsed,b.scale,b.turn,b.comboHits])
const cast=({s,b,e,id})=>{
 const aTarget=e.instanceId,a={type:'partyAssist',id,permit:permit(s,id)},n=b.events.length,before=owner(s,b)
 assert(G.dispatch(s,a).ok);assert(!G.dispatch(s,a).ok)
 if(b===s.battle&&b.wave===1)assert.equal(owner(s,b),before)
 assert.equal(A.value(b),0)
 const all=b.events.slice(n),hits=all.filter(e=>e.partnerAt!=null)
 assert.equal(all.filter(e=>e.type==='partner-start').length,1);assert(hits.length)
 assert(hits.every(e=>e.target===aTarget&&e.source==='assist:'+id));return {all,hits,d:hits.reduce((n,e)=>n+(e.hp||0),0)}
}
const expected={tsubaki:[6,10,2,2,1,2,1,2,1,1,2,1,2,3,3,4,4,7,6,4,4,5,9,20,74,119],
 fujino:[41,50,20,43,31,21,23,79]}
for(const mode of ['challenge','all-cards'])for(const p of ['tsubaki','fujino']){
  for(const [kind,opts] of Object.entries({base:{},armour:{def:200},tiny:{atk:1,def:7},evade:{evade:true},ward:{shield:true},crush:{enemy:'mob_0_2'},early:{hp:3},wave:{hp:3,count:1,waves:[[{id:'mob_0_0',kind:'normal',level:1}]]}})){
    const row=fresh(mode,p,opts),{s,b,e}=row
    const other=b.enemies[1],oldHp=other?.hp,oldKills=s.metrics.kills
    const {all,hits,d}=cast(row),short=['early','wave'].includes(kind),ts=p==='tsubaki'
    assert.deepEqual(Array.from(hits,e=>e.partnerAt),meta(p).cues.slice(0,short?1:undefined).map(c=>c.at))
    assert.deepEqual([...new Set(hits.map(e=>e.partnerGroup))],short?[1]:[1,2,3,4,5])
    if(kind==='base')assert.deepEqual(Array.from(hits,e=>e.hp),expected[p])
    if(kind==='armour')assert(hits.every(e=>e.final===0))
    if(kind==='tiny'){assert.equal(d,2);assert.equal(hits.filter(e=>e.hp===1).length,2);assert.equal(hits.findIndex(e=>e.hp===1),ts?23:2)}
    if(kind==='evade')assert.equal(d,ts?235:112)
    if(kind==='ward'){assert.equal(d,ts?416:424);assert.equal(hits.findIndex(e=>e.violetLeft===0),ts?1:0);assert.equal(all.filter(e=>e.type==='shield-break').length,1)}
    if(kind==='crush'){
      assert.equal(d,ts?242:253);assert.equal(e.castHits,2)
      assert.equal(e.states.filter(s=>s.id==='stun').length,1)
      assert.equal(all.filter(e=>e.type==='cast-interrupted').length,1)
      assert.equal(all.slice(0,all.findIndex(e=>e.type==='cast-interrupted')).filter(e=>e.partnerAt!=null).length,3)
    }
    if(short){
      assert.equal(d,3);assert.equal(s.metrics.kills,oldKills)
      assert.equal(all.filter(e=>e.type==='breach-wave').length,kind==='wave'?1:0)
      assert.equal(other?other.hp:b.enemies[0].hp,other?oldHp:28)
    }
    assert.equal(s.rng,short?71072467:kind==='evade'?2560230508:3364893915)
  }
  // Model 1200% using the player's *current* effective ATK once. The
  // hand-card-specific stat must not amplify a guest's attack. A permit
  // reserved before a buff is applied must use the buff at commitment.
  const buffed=fresh(mode,p),clean=fresh(mode,p,{atk:48})
  const buffPermit=permit(buffed.s,buffed.id),nBuff=buffed.b.events.length
  Object.assign(buffed.b,{obsidian:25,lotusAttack:25,sunAttack:{percent:50,until:buffed.b.turn}})
  buffed.s.card=3
  assert.equal(G.actorAtk(buffed.s),48)
  assert(G.dispatch(buffed.s,{type:'partyAssist',id:buffed.id,permit:buffPermit}).ok)
  const power=buffed.b.events.slice(nBuff).filter(e=>e.partnerAt!=null)
  const control=cast(clean).hits
  assert.deepEqual(power.map(e=>[e.raw,e.hp,e.critical]),control.map(e=>[e.raw,e.hp,e.critical]))
  assert(Math.abs(power.reduce((sum,e)=>sum+e.raw,0)-48*12)<1e-8)
  assert.equal(buffed.s.rng,clean.s.rng)
  const expired=fresh(mode,p);expired.b.sunAttack={percent:100,until:expired.b.turn-1}
  const original=cast(expired).hits
  assert.deepEqual(original.map(e=>e.hp),expected[p])
  assert(Math.abs(original.reduce((sum,e)=>sum+e.raw,0)-24*12)<1e-8)
  if(p==='tsubaki'){
    // Both terminal cues are independent HP settlements but share group five.
    assert.deepEqual(power.slice(-2).map(e=>[meta(p).frameAt(e.partnerAt),Math.round(e.raw*10),e.partnerGroup]),[[637,1440,5],[660,2304,5]])
    assert(power.slice(-2).every(e=>e.hp>0))
    // A killing landing must not hit the new wave or its sibling target.
    const landing=fresh(mode,p,{hp:150,count:1,waves:[[{id:'mob_0_0',kind:'normal',level:1}]]})
    const landed=cast(landing)
    assert.equal(meta(p).frameAt(landed.hits.at(-1).partnerAt),637)
    assert.equal(landed.d,150);assert.notEqual(landing.b.enemies[0],landing.e)
    assert.equal(landing.b.enemies[0].hp,28)
    assert.equal(landing.s.rng,3364893915)
    const guard=fresh(mode,p);guard.b.enemyBlock=guard.e.enemyBlock=10000
    const absorbed=cast(guard).hits.slice(-2)
    assert.deepEqual(absorbed.map(e=>[meta(p).frameAt(e.partnerAt),e.hp,e.shield]),[[637,0,74],[660,0,119]])
  }
  // Lock to the selected instance even when both units have the same template.
  const twin=fresh(mode,p),first=twin.e,oldHP=first.hp
  assert(G.selectEnemy(twin.s,1).ok);twin.e=twin.b.enemies[1]
  twin.b.hp=twin.e.hp=twin.b.maxhp=twin.e.maxhp=1000;twin.b.def=twin.e.def=5
  const direct=cast(twin);assert(direct.hits.every(h=>h.target===twin.e.instanceId));assert.equal(first.hp,oldHP)
  const wing=fresh(mode,p,{enemy:'secret_8_3',hp:510,count:1}),locked=cast(wing)
  assert.equal(locked.d,10);assert.equal(wing.e.hp,500);assert.equal(wing.e.violet,500)
  assert.equal(locked.all.filter(a=>a.type==='boss-phase').length,1);assert.equal(wing.e.stage.id,'phase_2')
  const win=fresh(mode,p,{hp:3,count:1}),xp=win.s.xp,bounty=cast(win)
  assert(!win.s.battle);assert.equal(win.s.xp-xp,11);assert.equal(win.s.metrics.kills,1)
  assert.equal(win.s.rng,3908547000);assert.equal(bounty.hits.length,1);assert.equal(bounty.d,3)
  // A shared bank is transferred into a real ordinary battle, consumed by
  // a lethal first contact, and cannot be spent again in the next battle.
  const bank=G.newGame(12345,mode),ordinary={zone:0,node:17,type:'战斗',monsters:['mob_0_0']}
  bank.assistReserve=100;bank.roomExploration.wallDoors??={};bank.roomExploration.wallDoors.breach=true
  bank.assistChoice='partner_'+p
  assert(G.startBattle(bank,ordinary).ok)
  assert.equal(bank.assistReserve,0);assert.equal(A.value(bank.battle),100)
  const victim=bank.battle.enemies[0];victim.hp=bank.battle.hp=1
  const last=cast({s:bank,b:bank.battle,e:victim,id:bank.assistChoice})
  assert.equal(last.d,1);assert.equal(last.hits.length,1);assert(!bank.battle)
  assert.equal(A.reserve(bank),0)
  assert(G.startBattle(bank,{...ordinary,node:18}).ok)
  assert.equal(A.value(bank.battle),0);assert.equal(A.reserve(bank),0)

  // Legacy mirror refund belongs to the mirror, not leftover partner hits.
  const mirror=fresh(mode,p),body=mirror.e,ghost=mirror.b.enemies[1]
  Object.assign(ghost,{reflectionOf:body.instanceId,hp:6,maxhp:6,loss:0,turnsLeft:2});G.selectEnemy(mirror.s,1)
  mirror.e=ghost;const reflected=cast(mirror)
  assert.equal(reflected.hits.length,1);assert.equal(reflected.d,6)
  const refund=reflected.all.filter(x=>x.refund);assert.equal(refund.length,1)
  assert.equal(refund[0].source,'player');assert.equal(refund[0].target,body.instanceId);assert.equal(refund[0].hp,1)
  assert.equal(mirror.b.enemies.includes(ghost),false)
  const {s,b,e,id}=fresh(mode,p),capture=()=>js([s.rng,b.hp,A.value(b),b.events.length,s.metrics.kills])
  let snap=capture();assert(!G.dispatch(s,{type:'partyAssist',id}).ok);assert.equal(capture(),snap)
  const wrong=meta(p);wrong.cues=[...wrong.cues].reverse()
  assert.equal(partnerPermit(partnerMark(s,id),wrong),undefined)
  if(p==='tsubaki')assert.equal(partnerPermit(partnerMark(s,id),{...partnerFilm(p,3),draw:()=>true}),undefined)
  assert.equal(capture(),snap)

  const foreign=fresh(mode,p),foreignBefore=owner(foreign.s,foreign.b)
  assert(!G.dispatch(foreign.s,{type:'partyAssist',id,permit:permit(s,id)}).ok)
  assert.equal(owner(foreign.s,foreign.b),foreignBefore);assert.equal(A.value(foreign.b),100);assert.equal(foreign.s.rng,12345)
  const token=permit(s,id);assert(G.selectEnemy(s,1).ok)
  snap=capture();assert(!G.dispatch(s,{type:'partyAssist',id,permit:token}).ok);assert.equal(capture(),snap)
}
// Prepare races: replace model/owner/target/gauge, abort, dispose, retry,
// context loss or throw on the first draw. Never use an actorless/deferred cast.
for(const issue of ['asset','stale','first','context','release','success']){
  const {s,b,e,id}=fresh('challenge','tsubaki')
  let unblock,lost=false,drawn=0,stopped=0,dead=0,disposed=0,shown=0
  const ready=new Promise(r=>unblock=r),unit={id:e.monsterId,key:e.instanceId}
  const before=JSON.stringify([s.rng,b.hp,A.value(b),b.events.length])
  const cut=partnerStage({renderer:{getContext:()=>({isContextLost:()=>lost})},state:()=>s,actor:()=>unit,
    eligible:k=>!A.reason(s,k),changed(){},motion:()=>false,tier:()=> 'lite',cast:()=>({start:()=>ready,tier:'lite',stop(){stopped++}}),
    opponent:()=>({same:()=>true,dispose(){dead++}}),film:async()=>({...meta('tsubaki'),
      draw(){drawn++;if(issue==='first')throw Error('expected injected failure');return true},dispose(){disposed++}})})
  const pending=cut.prepare(id);assert.equal(cut.status(id),'loading')
  if(issue==='context')lost=true
  if(issue==='stale')G.selectEnemy(s,1)
  if(issue==='release')cut.drop()
  unblock(issue!=='asset')
  const t=await pending
  if(issue!=='success'){
    assert.equal(t,undefined);assert.equal(s.rng,12345);assert.equal(A.value(b),100);assert.equal(e.hp,1000)
    assert.equal(stopped,1);if(issue!=='stale')assert.equal(JSON.stringify([s.rng,b.hp,A.value(b),b.events.length]),before)
  }else{
    assert(cut.ready(t));assert.equal(drawn,1);const n=b.events.length;assert(G.dispatch(s,{type:'partyAssist',id,permit:t}).ok)
    assert(cut.play(t,b.events.slice(n)));assert(!cut.play(t,b.events.slice(n)))
    const after=JSON.stringify([s.rng,b.hp,A.value(b),b.events.length])
    for(let i=0;i<28;i++)assert(cut.draw(3,()=>shown++))
    assert.equal(shown,26);cut.drop();assert.equal(dead,1);assert.equal(stopped,1);assert.equal(disposed,1)
    assert.equal(JSON.stringify([s.rng,b.hp,A.value(b),b.events.length]),after)
  }
}
const {makeFujinoAssistCases}=await import('./test-fujino-guidance.mjs')
const world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
// Drive the same satchel tab/change handler as the player; the small dialog
// records its DOM output. The campaign, unlocks, storage and battles are real.
const {createSatchel}=await import('./dist/satchel.js')
function fieldKit(j){
  const previous=globalThis.document,feedback={},listeners=new Map()
  const menu={open:false,classList:{toggle(){}},replaceChildren(){},showModal(){this.open=true},
    addEventListener:(k,cb)=>listeners.set(k,cb),querySelector:q=>q==='#feedback'?feedback:null}
  try{
    globalThis.document={getElementById:()=>menu}
    createSatchel(j,()=>{})('gear')
    assert.match(menu.innerHTML,/data-do="tab assist"/)
    menu.onclick({target:{closest:()=>({dataset:{do:'tab assist'}})}})
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous}
  return {menu,feedback,equip:id=>listeners.get('change')({target:{matches:()=>true,dataset:{},value:id}}),
    selected:()=>menu.innerHTML.match(/<select data-field-assist-owner>[\s\S]*?<option value="([^"]+)" selected>/)?.[1]}
}
for(const c of makeFujinoAssistCases()){
  const first=createJourney(world,buildMap(layout),null,221,c.mode);first.begin({newGame:true})
  const newKit=fieldKit(first)
  assert.equal(newKit.selected(),'partner_tsubaki');assert.match(newKit.menu.innerHTML,/重藏破墙后/)
  assert(!newKit.menu.innerHTML.includes('value="partner_fujino"'))
  assert.equal(first.state.battle,null);first.suspend()
  for(const [stage,breach,token] of [['beforeImpact',false,false],['afterImpact',true,false],['trial',true,false],['spentTrial',true,false],['victory',true,false],['departure',true,false],['assistReady',true,true]]){
    const mem=new Map([[c.key,c[stage]]]),store={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)}
    const j=createJourney(world,buildMap(layout),store,221,c.mode);j.begin()
    const s=j.state;assert.equal(!!s.roomExploration.wallDoors.breach,breach)
    assert.equal(!!s.worldState.flags.fujino_assist_token,token)
    assert.equal(A.available(s).some(p=>p.id==='partner_fujino'),breach)
    assert.equal(A.active(s).id,['trial','spentTrial'].includes(stage)?'juzo':'partner_tsubaki')
    if(['beforeImpact','afterImpact','assistReady'].includes(stage)){
      const panel=fieldKit(j)
      assert.equal(panel.menu.innerHTML.includes('value="partner_fujino"'),breach)
      assert.equal(panel.menu.innerHTML.includes('value="fujino"'),token)
      assert(!panel.menu.innerHTML.includes('value="juzo"'))
    }
    if(stage==='trial'||stage==='spentTrial')assert.equal(A.value(s.battle),stage==='trial'?100:0)
    j.suspend()
  }
  // A real old save had no explicit assistChoice: preserve its inherited
  // legacy token/selection rather than replacing it when it resumes.
  const old=JSON.parse(c.assistReady);delete old.state.assistChoice
  const mem=new Map([[c.key,JSON.stringify(old)]])
  let fault=false,writes=0
  const store={getItem:k=>mem.get(k)??null,setItem(k,v){if(fault)throw Object.assign(Error('full'),{name:'QuotaExceededError'});mem.set(k,v);writes++}}
  const load=()=>createJourney(world,buildMap(layout),store,221,c.mode)
  let j=load();j.begin();assert.equal(A.active(j.state).id,'fujino')
  const panel=fieldKit(j),unchanged=()=>js([j.state.rng,j.state.souls,j.state.gold,j.state.items,j.state.deck,j.state.assistBuilds,j.state.cardRewards])
  const inventory=unchanged(),disk=mem.get(c.key)
  assert.equal(panel.selected(),'fujino')
  fault=true;panel.equip('partner_fujino');fault=false
  assert.equal(panel.selected(),'fujino');assert.equal(mem.get(c.key),disk);assert.notEqual(panel.feedback.textContent,'助战配置已保存。')
  const startWrites=writes;panel.equip('partner_fujino')
  assert.equal(writes,startWrites+1);assert.equal(panel.selected(),'partner_fujino')
  assert.equal(panel.feedback.textContent,'助战配置已保存。');assert.equal(unchanged(),inventory)
  assert.equal(JSON.parse(mem.get(c.key)).state.assistChoice,'partner_fujino')
  j.suspend();j=load();j.begin();assert.equal(fieldKit(j).selected(),'partner_fujino')
  const tile=j.map.zones.get(26).bossTile;j.enter(tile,0);assert(j.interact().ok)
  while(A.value(j.state.battle)<100){const i=G.combos.hint(j.state,true);assert(j.dispatch(i>=0?{type:'play',index:i}:{type:'endTurn'}).ok)}
  const before=mem.get(c.key),state=j.state,raw=s=>JSON.stringify([s.rng,s.hp,s.battle.hp,s.battle.assistCharge,s.metrics.kills,s.battle.hand,s.battle.heatUsed,s.battle.events])
  const initial=raw(state),w=writes,token=permit(state,'partner_fujino');fault=true
  assert(j.dispatch({type:'partyAssist',id:'partner_fujino',permit:token}).ok)
  assert.equal(writes,w);assert.equal(mem.get(c.key),before);assert.notEqual(raw(j.state),initial)
  assert(!j.dispatch({type:'partyAssist',id:'partner_fujino',permit:token}).ok);fault=false
  j.suspend();j=load();j.begin();assert(j.encounterReady&&!j.state.battle)
  assert.equal(A.active(j.state).id,'partner_fujino');assert(j.interact().ok)
  assert.equal(A.value(j.state.battle),JSON.parse(before).state.assistReserve)
  assert.equal(j.state.battle.turn,1);assert(!j.state.battle.events.some(e=>e.type==='partner-start'));j.suspend()
}
console.log('PASS: two modes, both Lv3s, locked selected instance/wave, real cue clock, five shared windows, no min-1, guarded/costless preflight, old/new Continue and transactional save.')
