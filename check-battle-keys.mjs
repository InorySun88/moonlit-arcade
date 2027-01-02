// Keys that landed a moment too late must not decide a fight. Imported by check-weapon-gauges.mjs.
// Runs the real key handler and the real rules; only the page and the stage are stand-ins.
import assert from 'node:assert/strict'
import fs from 'node:fs'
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
  function fight(prepare,{seed=221,mode='challenge',start,english=false}={}){
    ids.clear()
    const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,seed,mode)
    trip.begin({newGame:true});const s=trip.state
    if(start)start(s)
    else assert(G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:['court_ember','court_ember']}).ok)
    prepare?.(s)
    let ui,left=0
    const duel={active:false,locked:false,nextForm:'壹式',
      begin(x){ui=x;this.active=this.locked=true},run(){this.locked=true},skip(){if(this.locked)this.finish()},
      finish(){this.locked=false;ui.complete()},close(){this.active=this.locked=false}}
    const leave=trip.leave.bind(trip);trip.leave=()=>{left++;return leave()}
    const play=createPlay({trip,duel,roster:{},release(){},reset(){},hint(){},coach:{altar(){}},viewFromRampart(){},effect(){},translate:(en,zh)=>english?en:zh})
    play.begin()
    const button=name=>Object.assign(element(name),{tagName:'BUTTON'})
    return {s,duel,button,left:()=>left,wait:ms=>{now+=ms},turn:()=>s.battle.turn,auto:()=>byId('arenaTools').querySelector('[data-act=auto]').textContent==='停止托管',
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
  console.log('Battle keys: steering into a fight, tapping through a scene and Tab focus no longer act for the player.')
}finally{for(const k in kept)kept[k]?Object.defineProperty(globalThis,k,kept[k]):delete globalThis[k]}
