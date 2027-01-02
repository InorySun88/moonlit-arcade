// Keys that landed a moment too late must not decide a fight. Imported by check-weapon-gauges.mjs.
// Runs the real key handler and the real rules; only the page and the stage are stand-ins.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'

const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js')
let now=1e4
const ids=new Map()
function element(id=''){
  const found=new Map(),heard={},names=new Set()
  const el={id,heard,innerHTML:'',textContent:'',className:'',title:'',dataset:{},hidden:false,open:false,children:[],elements:{},tagName:'DIV',
    style:{setProperty(){},removeProperty(){}},isConnected:true,offsetLeft:0,
    classList:{add:k=>names.add(k),remove:(...a)=>a.forEach(k=>names.delete(k)),contains:k=>names.has(k),replace:()=>false,
      toggle(k,on=!names.has(k)){on?names.add(k):names.delete(k);return on}},
    querySelector(sel){if(!found.has(sel))found.set(sel,element(sel));return found.get(sel)},
    querySelectorAll:()=>[],closest:()=>null,matches:()=>false,contains:()=>false,focus(){},setAttribute(){},getAttribute:()=>'false',
    replaceChildren(){el.children=[]},append(){},prepend(){},before(){},remove(){},insertBefore(){},insertAdjacentHTML(){},animate(){},getAnimations:()=>[],
    getBoundingClientRect:()=>({x:0,y:0,width:0,height:0}),scrollHeight:0,clientHeight:0,
    addEventListener:(type,f)=>(heard[type]??=[]).push(f),showModal(){el.open=true},close(){el.open=false}}
  Object.defineProperty(el,'lastElementChild',{get:()=>el.querySelector(':last')})
  Object.defineProperty(el,'firstElementChild',{get:()=>el.querySelector(':first')})
  return el
}
const byId=id=>{if(!ids.has(id))ids.set(id,element(id));return ids.get(id)}
const globals={performance:{now:()=>now},document:{getElementById:byId,createElement:()=>element(),querySelector:()=>null,body:element('body'),hidden:false},
  window:{addEventListener(){}},addEventListener(){},matchMedia:()=>({matches:true}),innerWidth:1280,Image:class{},
  getComputedStyle:()=>({bottom:'0'}),setTimeout:()=>0,clearTimeout(){}}
const kept={}
for(const k in globals){kept[k]=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value:globals[k],configurable:true,writable:true})}
try{
  const {createPlay}=await import('./dist/play.js')
  function fight(prepare,{seed=221,mode='challenge',start,english=false,storage=null,entered=null}={}){
    ids.clear()
    const trip=entered||createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,seed,mode)
    if(!entered)trip.begin({newGame:true});const s=trip.state
    if(start)start(s,trip)
    else if(!entered)assert(G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:['court_ember','court_ember']}).ok)
    prepare?.(s)
    let ui,left=0
    const duel={active:false,locked:false,nextForm:'壹式',manual:null,
      begin(x){ui=x;this.active=this.locked=true},run(events,action,manual){this.manual=manual;this.locked=true},skip(){if(this.locked)this.finish()},
      finish(){this.locked=false;ui.complete()},close(){this.active=this.locked=false}}
    const leave=trip.leave.bind(trip);trip.leave=()=>{left++;return leave()}
    const play=createPlay({trip,duel,roster:{},release(){},reset(){},hint(){},coach:{altar(){}},viewFromRampart(){},effect(){},translate:(en,zh)=>english?en:zh})
    play.begin()
    const button=name=>Object.assign(element(name),{tagName:'BUTTON'})
    return {s,trip,play,duel,button,left:()=>left,wait:ms=>{now+=ms},turn:()=>s.battle.turn,auto:()=>byId('arenaTools').querySelector('[data-act=auto]').textContent==='停止托管',
      said:()=>byId('combatMessage').hidden?'':byId('combatMessage').textContent,
      focus(target,byKeyboard){target.matches=sel=>byKeyboard&&(target.id!=='turnEnd'||!sel.includes(':not(#turnEnd)'));for(const f of byId('battle').heard.focusin||[])f({target})},
      point(target){for(const g of byId('battle').heard.pointerdown||[])g({target})},
      press:(code,target=element(),repeat=false,lag=0)=>play.key({code,target,repeat,timeStamp:now-lag}),
      strike(){const i=s.battle.hand.findIndex((id,i)=>G.definition(s,id).move?.power&&!G.cardReason(s,i));assert(i>=0,'no attack in hand');play.key({code:'Digit'+(i+1),target:element()})}}
  }

  // Changing targets must update both the selected foe and the live HUD. It
  // need not detach unrelated controls unless the old path would reset focus.
  for(const mode of ['challenge','all-cards']){
    const f=fight(null,{mode});f.duel.finish()
    const b=f.s.battle,first=b.enemyIndex,turn=byId('turn'),tools=byId('arenaTools')
    const writes=new Map()
    for(const el of [turn,tools,byId('adversaries')]){
      let html=el.innerHTML;writes.set(el,0)
      Object.defineProperty(el,'innerHTML',{get:()=>html,set(v){writes.set(el,writes.get(el)+1);html=v}})
    }
    const initial=turn.innerHTML
    f.press('Tab');assert.notEqual(b.enemyIndex,first)
    assert(writes.get(byId('adversaries'))>0,'the new target must be painted')
    assert.equal(writes.get(turn),0);assert.equal(writes.get(tools),0)
    // Do not trust a cached string after an intermediate cue has modified real markup.
    turn.innerHTML='<em>incoming wave</em>';f.press('Tab')
    assert.equal(b.enemyIndex,first);assert.equal(turn.innerHTML,initial)
    // A focused control used to be replaced on retarget. Do not change where Space goes.
    document.activeElement={closest:sel=>sel.includes('#arenaTools')?tools:null}
    try{f.press('Tab');assert.equal(writes.get(tools),1,'must take the normal repaint path')}
    finally{delete document.activeElement}
  }

  // Read the recommendation strip itself, not the independent hand-card forecast.
  for(const [seed,recipe,trail,name,fee,refund] of [
    [1,'mixed',['弓影','赤露'],'怀表',20,true],
    [44,'mixed',['丹火','金砂'],'摆钟',10,true],
    [7,'clock',['时差','秘械·点火','怀表'],'怀表',20,false],
    [18,'clock',['秒针','时差','摆钟'],'摆钟',10,false]
  ])for(const english of [false,true]){
    const f=fight(null,{seed,mode:'all-cards',english,start(s){
      assert(G.dispatch(s,{type:'armWeapon',family:'special'}).ok)
      assert(G.dispatch(s,{type:'katanaPreset',family:'special',key:recipe}).ok)
      assert(G.startBattle(s,{zone:0,node:43,type:'主Boss'}).ok)
      for(const name of trail){
        const i=s.battle.hand.findIndex((uid,i)=>G.definition(s,uid).name===name&&!G.cardReason(s,i))
        assert(i>=0&&G.playCard(s,i).ok,'legal setup: '+name)
      }
    }})
    f.duel.finish()
    const s=f.s,b=s.battle,i=G.combos.hint(s),line=byId('comboGuide')
    assert(!line.hidden&&line.innerHTML.includes('<em>建议 '+name+'</em>'),line.innerHTML)
    assert.equal(G.definition(s,b.hand[i]).name,name)
    const charge=b.heatUsed,tip=line.innerHTML
    f.press('Digit'+(i+1));f.duel.finish()
    const net=b.heatUsed-charge
    assert.equal(net,refund?0:fee)
    const cue=refund?(english?'Vent '+fee+'% · Overclock refund · net '+net+'%':'排热 '+fee+'% · 超频返还，净排热 '+net+'%'):'排热 '+fee+'%'
    assert(tip.includes('<span>'+cue+'</span>'),tip)
  }

  // The steering key is still under the finger when a fight opens.
  let f=fight();f.press('KeyA');assert(!f.auto(),'A pressed while the encounter opens must not hand the fight over')
  f.duel.finish();f.press('KeyA');assert(f.auto(),'A still starts auto once the fight is open')
  f.press('KeyA');assert(!f.auto(),'and stops it')

  // Space skips the scene; the next tap of the same burst must not end the turn.
  f=fight();f.duel.finish();f.wait(900);f.strike();assert(f.duel.locked);f.wait(200)
  f.press('Space');assert(!f.duel.locked,'Space skips')
  for(let i=0;i<4;i++){f.wait(180);f.press('Space');assert.equal(f.turn(),1,'tap '+(i+2)+' ended the turn')}
  assert.match(f.said(),/再按一次/)
  f.wait(500);f.press('Space');assert.equal(f.turn(),2,'a deliberate Space ends the turn')
  // Too late to skip: the scene had just ended by itself.
  f.duel.finish();f.wait(120);f.press('Space');assert.equal(f.turn(),2);f.wait(450);f.press('Space');assert.equal(f.turn(),3)
  f.duel.finish();f.wait(260);f.press('Space');assert.equal(f.turn(),4,'a quarter of a second after the scene is enough')
  // A tap queued behind a frozen frame counts from when it was pressed.
  f.duel.finish();f.wait(900);f.press('Space',undefined,false,800);assert.equal(f.turn(),4)
  // Never locked out, however fast the tapping.
  f.duel.finish();let taps=0;while(f.turn()===4&&taps<30){f.wait(100);f.press('Space');taps++}
  assert(taps<=11,'steady tapping still ends the turn within about a second')
  // End Turn behaves the same from its own button, with either key.
  const end=byId('turnEnd');end.tagName='BUTTON'
  f.duel.finish();f.wait(100);f.focus(end,true);const at=f.turn();f.press('Enter',end);assert.equal(f.turn(),at);f.wait(700);f.press('Enter',end);assert.equal(f.turn(),at+1)
  // Nothing left to play: skip and end stays a double tap.
  f.duel.finish();f.wait(900);f.s.battle.discard.push(...f.s.battle.hand.splice(0));f.press('Tab');assert(byId('turnEnd').classList.contains('needed'),'fixture still has a playable card')
  const last=f.turn();f.duel.run();f.press('Space');f.wait(120);f.press('Space');assert.equal(f.turn(),last+1)

  // A held key acts once.
  f=fight();f.duel.finish();f.wait(900);f.press('Space');f.duel.finish();f.wait(900)
  for(let i=0;i<20;i++){f.wait(40);f.press('Space',undefined,true)}
  assert.equal(f.turn(),2)

  // Space presses the control reached with Tab, and still ends the turn after a mouse click.
  f=fight();f.duel.finish();f.wait(900);const deck=f.button('draw')
  f.focus(deck,true);assert.equal(f.press('Space',deck),false,'left to the browser, which presses the button');assert.equal(f.turn(),1)
  f.focus(deck,false);f.press('Space',deck);assert.equal(f.turn(),2)
  // Clicking the button that Tab already reached moves no focus, so no second focusin arrives.
  f=fight();f.duel.finish();f.wait(900);const auto=f.button('auto')
  f.focus(auto,true);f.point(auto)
  assert.notEqual(f.press('Space',auto),false,'the clicked button must not be pressed again');assert.equal(f.turn(),2);assert(!f.auto())
  f.duel.finish();f.wait(900);f.focus(auto,true);assert.equal(f.press('Space',auto),false,'Tab counts again after the click')

  // The result stays up through the burst that skipped the last blow, won or lost.
  for(const lose of [false,true]){
    f=fight(s=>{if(lose){s.hp=1;s.battle.heat=95}else for(const e of [s.battle,...s.battle.enemies])e.hp=1}) // the battle carries the marked foe's HP
    f.duel.finish()
    for(let i=0;i<8;i++){
      f.wait(900);if(lose)f.press('Space');else f.strike()
      f.wait(200);f.press('Space');if(!byId('resolution').hidden)break
    }
    assert(!byId('resolution').hidden,'fixture has no result')
    f.wait(150);f.press('Space');f.wait(150);f.press('Enter');assert.equal(f.left(),0,(lose?'defeat':'victory')+' closed before it could be read')
    f.wait(700);f.press('Space');assert.equal(f.left(),1)
  }
  // One-slot intent survives a reordered hand, not an invalid target or turn.
  const snapshot=f=>createHash('sha256').update(JSON.stringify(f.s)).digest('hex'),eventCards=f=>f.s.battle.events.filter(e=>e.type==='card-start')
  const tap=(f,i)=>f.press('Digit'+((i+1)%10)),plain=(f,power=false)=>f.s.battle.hand.flatMap((id,i)=>{
    const c=G.definition(f.s,id)
    return i<10&&!G.cardReason(f.s,i)&&(!power||c.move?.power)&&!G.combos.great.chooses(c.move)&&!G.mirror.needs(c.move)&&!G.book.chooses(c.move)&&!c.move?.sleeve?[i]:[]
  })
  const startLink=(mode,lead)=>{
    const f=fight(s=>{for(const e of s.battle.enemies)e.hp=e.maxhp=1e5;G.loadEnemy(s,0)},{seed:221,mode})
    f.duel.finish();tap(f,lead)
    assert(f.duel.locked&&byId('battle').classList.contains('linking'),'preselect after '+mode+' lead '+lead)
    assert.equal(f.duel.manual.battle,f.s.battle,'manual presentation link only')
    return f
  }
  for(const [mode,lead] of [['challenge',2],['all-cards',0]]){
    f=startLink(mode,lead)
    const choices=plain(f).slice(-2),id=f.s.battle.hand[choices[1]],before=snapshot(f),n=eventCards(f).length
    assert(choices.length>=2)
    for(const i of choices)tap(f,i)
    assert.equal(snapshot(f),before,'queue must not pay, draw, hit, or roll RNG')
    f.s.battle.hand.unshift(f.s.battle.hand.pop())
    f.duel.finish();assert.equal(eventCards(f).length,n+1)
    assert.equal(eventCards(f).at(-1).instanceId,id,'not the old slot')
    f.duel.finish();const result=snapshot(f)
    const manual=startLink(mode,lead);manual.duel.finish();manual.s.battle.hand.unshift(manual.s.battle.hand.pop())
    tap(manual,manual.s.battle.hand.indexOf(id));manual.duel.finish()
    assert.equal(snapshot(manual),result,'same seed, actual card, whole state and RNG')
    f=startLink(mode,lead);const i=plain(f).at(-1),saved=snapshot(f)
    tap(f,i);tap(f,i);f.duel.finish();assert.equal(snapshot(f),saved,'repeat cancels')
    f=startLink(mode,lead);const j=plain(f).at(-1),snap=snapshot(f)
    tap(f,j);f.press('Escape');f.duel.finish();assert.equal(snapshot(f),snap,'Escape cancels')
    f=startLink(mode,lead);const k=plain(f).at(-1),early=snapshot(f)
    f.wait(120000);assert.equal(snapshot(f),early,'no timer-driven dispatch')
    f.duel.finish();f.wait(120000);tap(f,k);assert(f.duel.locked,'late choice stays playable')
  }
  for(const cause of ['turn','wave','new-battle','card','duplicate','heat','target']){
    f=startLink('challenge',2)
    // Ordinary selected single target, not a randomly targeted or self card.
    const b=f.s.battle,i=plain(f,true).find(i=>{const c=G.definition(f.s,b.hand[i]);return c.targetSide==='enemy'&&c.targetMode==='single'&&!c.move?.scatter}),id=b.hand[i]
    assert(i>=0,cause);tap(f,i)
    if(cause==='turn')b.turn++
    if(cause==='wave')b.wave++
    if(cause==='new-battle')f.s.battle={...b}
    if(cause==='card')b.discard.push(...b.hand.splice(i,1))
    if(cause==='duplicate')b.hand.push(id)
    if(cause==='heat'){b.heat=b.heatCap;b.heatUsed=b.heatCap;assert(G.cardReason(f.s,i))}
    if(cause==='target'){f.press('Tab');assert.equal(b.enemyIndex,1)}
    const before=snapshot(f);f.duel.finish()
    assert.equal(snapshot(f),before,'stale '+cause+' cannot run a card or spend RNG')
    assert(!f.duel.locked);assert(f.said(),'visible cancellation for '+cause)
  }
  // Skipping one cue releases exactly one accepted next card. The same key
  // burst cannot pay for the hand or end the round through that new cue.
  f=startLink('challenge',2);const next=plain(f).at(-1),n=eventCards(f).length;tap(f,next)
  f.press('Space');assert(f.duel.locked&&eventCards(f).length===n+1);f.press('Space');assert(!f.duel.locked)
  f.wait(120);f.press('Space');assert.equal(f.turn(),1);assert.equal(eventCards(f).length,n+1)
  // A true wave change can stay in the same rule turn; the entrance animation
  // must still own input. Do not use comboHits or the turn alone to decide.
  const arrivalFight=()=>fight(s=>{const b=s.battle;b.enemies[0].hp=1;G.loadEnemy(s,0)},{seed:221,start(s){
    assert(G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:['court_ember'],waves:[['court_ember','court_ember']]}).ok)
  }})
  f=arrivalFight();f.duel.finish();f.strike();assert.equal(f.s.battle.wave,2);assert.equal(f.turn(),1)
  assert(!byId('battle').classList.contains('linking'),'arrival does not buffer')
  const beforeArrival=snapshot(f),afterIndex=plain(f).at(-1);assert(afterIndex!==undefined);tap(f,afterIndex);assert.equal(snapshot(f),beforeArrival)
  f.duel.finish();const arrivalResult=snapshot(f),arrivalControl=arrivalFight();arrivalControl.duel.finish();arrivalControl.strike();arrivalControl.duel.finish();assert.equal(snapshot(arrivalControl),arrivalResult)
  // A real hand-choice card queued after a normal move. The dialog captures
  // the physical UID; the selected discard is paid only on an accepted replay.
  function choiceFight(){
    return fight(null,{mode:'all-cards',seed:221,start(s){
      assert(G.dispatch(s,{type:'armWeapon',family:'katana'}).ok)
      assert(G.dispatch(s,{type:'katanaPreset',family:'katana',key:'oboro'}).ok)
      assert(G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:['court_bull','court_ember']}).ok)
      const b=s.battle;b.draw.push(...b.hand.splice(0));b.heat=0
      for(const key of ['basic','zanshin','combo','retreat','thunder'])assert(G.arsenal.seek(s,c=>c.origin==='katana_'+key),key)
      for(const e of b.enemies)e.hp=e.maxhp=1e5;G.loadEnemy(s,0)
    }})
  }
  for(const stale of [false,true]){
    f=choiceFight();f.duel.finish();tap(f,0);const b=f.s.battle
    const i=b.hand.findIndex(id=>G.katana.origin(f.s,id)==='katana_zanshin'),card=G.definition(f.s,b.hand[i]),pick=G.book.selection(f.s,card),discard=pick.options.find(id=>b.hand.includes(id)),choice=pick.options.indexOf(discard)
    assert(choice>=0);const before=snapshot(f);tap(f,i)
    assert(byId('mirrorChoice').open);assert.equal(snapshot(f),before)
    const option={dataset:{choice:String(choice)}}
    byId('mirrorOptions').onclick({target:{closest:()=>option},detail:0})
    assert(!byId('mirrorChoice').open);assert.equal(snapshot(f),before,'choice does not pay until cue ends')
    if(stale){b.excluded.push(...b.hand.splice(b.hand.indexOf(discard),1));const saved=snapshot(f);f.duel.finish();assert.equal(snapshot(f),saved);assert(f.said())}
    else{
      f.duel.finish();assert(f.duel.locked);f.duel.finish();const result=snapshot(f)
      const manual=choiceFight();manual.duel.finish();tap(manual,0);manual.duel.finish();tap(manual,i)
      byId('mirrorOptions').onclick({target:{closest:()=>option},detail:0});manual.duel.finish()
      assert.equal(snapshot(manual),result,'same choice, same real result and RNG')
    }
  }
  // Actual #657 field entry and reserved checkpoint. The UI's one-slot
  // intent must not survive refreshing/closing the encounter or a terminal retry.
  for(const mode of ['challenge','all-cards']){
    const store=new Map(),track={writes:0,attempts:0,refuse:false}
    const storage={getItem:k=>store.get(k)??null,setItem(k,v){track.attempts++;if(track.refuse)throw new DOMException('test quota','QuotaExceededError');track.writes++;store.set(k,v)}}
    let opening
    const opened=j=>{
      const b=j.state.battle
      return JSON.stringify([j.state.rng,j.state.hp,j.state.potions,j.state.gold,j.state.assistReserve,b.turn,b.wave,b.heat,b.hand,b.draw,b.enemies.map(e=>[e.instanceId,e.hp])])
    }
    const fieldStart=(s,j)=>{
      const p={...j.place};j.enter(p,0)
      for(let n=0;n<350&&!s.battle;n++){
        j.map.walk(p,0,-.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(p,0);j.fieldContact(p,0,n*.02)
      }
      assert(s.battle,'real first encounter');opening=opened(j)
      for(const e of s.battle.enemies)e.hp=e.maxhp=1e5;G.loadEnemy(s,0)
    }
    f=fight(null,{mode,storage,start:fieldStart});f.duel.finish()
    const disk=[...store.values()],writes=track.writes,attempts=track.attempts
    assert(disk.length===1&&JSON.parse(disk[0]).encounterStart&&!JSON.parse(disk[0]).state.battle)
    const lead=plain(f,true)[0];assert(lead!==undefined,'physical playable first attack '+mode);tap(f,lead);assert(f.duel.locked&&byId('battle').classList.contains('linking'),JSON.stringify({mode,locked:f.duel.locked,phase:f.s.openingLesson?.phase,turn:f.s.battle?.turn,events:f.s.battle?.events.slice(-12).map(e=>e.type),pending:f.trip.pendingSettlement,assist:G.partyAssists.pending(f.s),said:f.said()}))
    const next=plain(f,true).at(-1);assert(next!==undefined);tap(f,next)
    assert.equal(track.attempts,attempts);assert.deepEqual([...store.values()],disk)
    f.play.end();f.trip.suspend()
    const reload=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221,mode)
    reload.begin();assert(reload.encounterReady&&!reload.state.battle)
    assert(reload.interact().ok);assert.equal(opened(reload),opening,'same original combat, no buffered input persisted')
    assert.equal(track.attempts,attempts);assert.equal(track.writes,writes)
    // New UI after a cold Continue. Even if the same physical IDs are dealt,
    // there is no pending old-session action to release at its intro boundary.
    f=fight(null,{mode,entered:reload});const fresh=snapshot(f);f.duel.finish();assert.equal(snapshot(f),fresh)
    const b=f.s.battle;for(const e of b.enemies)e.hp=e.maxhp=1e5;G.loadEnemy(f.s,0)
    tap(f,lead);assert(f.duel.locked)
    const second=plain(f,true).at(-1);assert(second!==undefined)
    for(const e of b.enemies)e.hp=1;G.loadEnemy(f.s,b.enemyIndex)
    const before=snapshot(f);tap(f,second);assert.equal(snapshot(f),before)
    // Only the next eligible manual action is dispatched. It wins, and the
    // failed terminal write must retain the result without rerunning the card.
    track.refuse=true;f.duel.finish();assert(f.duel.locked);assert(f.trip.pendingSettlement&&f.trip.receipt.outcome==='win')
    f.duel.finish();assert(!f.duel.locked);assert.match(byId('resolution').innerHTML,/战果尚未保存/)
    const terminal=snapshot(f),result=JSON.stringify(f.trip.receipt),terminalAttempts=track.attempts
    for(const k of ['Digit1','Space','KeyA','Digit2'])f.press(k)
    assert.equal(snapshot(f),terminal);assert.equal(track.attempts,terminalAttempts)
    const retry=()=>byId('battle').onclick({target:{closest:sel=>sel==='[data-act]'?{dataset:{act:'retrySettlement'}}:null}})
    retry();assert(f.trip.pendingSettlement);assert.equal(snapshot(f),terminal);assert.equal(track.attempts,terminalAttempts+1)
    track.refuse=false;retry();assert(!f.trip.pendingSettlement);assert.equal(snapshot(f),terminal);assert.equal(JSON.stringify(f.trip.receipt),result)
    const done=track.attempts;retry();assert.equal(track.attempts,done);assert.equal(track.writes,writes+1)
    const saved=JSON.parse([...store.values()][0]);assert(saved.receipt.outcome==='win'&&!saved.state.battle&&!saved.encounterStart)
    f.play.end();f.trip.suspend()
  }
  console.log('Next-card intent: no time limit; swap and attack, replace/cancel, physical copies, seven stale cases, explicit discard and parity passed.')
  console.log('Battle keys: steering into a fight, tapping through a scene and Tab focus no longer act for the player.')
}finally{for(const k in kept)kept[k]?Object.defineProperty(globalThis,k,kept[k]):delete globalThis[k]}
