// Real rule dispatch, the shipped GLB/scene and createDuel. No renderer, fake hits or audio.
import assert from 'node:assert/strict'
import {traversal,bodyMargin,travelPath,returnPath,turnExitPath,groundSample} from './dist/battle-footing.js'
import {V} from './dist/geometry.js'
import {thunderFooting,thunderStep} from './dist/thunder-footing.js'
import {covenants} from './dist/friendships.js'
import {partnerMark,partnerPermit} from './dist/rules/partner-ultimates.js'
import {partnerFilm} from './dist/partner-films.js'
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export async function checkDuelTravel({G,createJourney,world,map,hero,duel,motion},which){
 const rows=[
  ['katana','oboro','katana_swallow','cross'],['daggers','twilight','arts_twilight_6','cross'],
  ['greatsword','lastlight','arts_lastlight_3','cross'],['hammer','bells','arts_bells_3','left'],
  ['spear','gale','tech_spear','cross'],['bow','falcon','arts_falcon_1','advance'],
  ['whip','storm','arts_storm_7','cross'],['special','prism','arts_prism_8','left'],
  ['katana','oboro','katana_retreat','back'],
  ['daggers','swarm','arts_swarm_5','cross'],['daggers','swarm','arts_swarm_10','cross'],['daggers','sleight','arts_sleight_8','cross'],['daggers','sleight','arts_sleight_2','back'],
  ['hammer','geode','arts_geode_5','advance'],['spear','relay','arts_relay_9','cross'],
  ['greatsword','oath','arts_oath_3',null],['hammer','forge','tech_hammer',null],
  ['spear','relay','arts_relay_8',null],['bow','falcon','arts_falcon_3',null],
  ['bow','focus','arts_focus_3',null],['special','clock','tech_special',null],['katana','oboro','katana_basic',null]
 ]
 let t=0
 const step=()=>duel.update(t+=1/72,1/72),settle=()=>{for(let i=0;i<24;i++)step()}
 const priorView=duel.shoulder,priorMotion=motion.checked
 for(const [family,style,id,kind] of rows)for(const mode of ['all-cards','challenge']){
  const key=mode+'/'+id
  if(which&&which!==key)continue
  let writes=0
  const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>{writes++;disk.set(k,v)},removeItem:k=>disk.delete(k)}
  const j=createJourney(world,map,storage,119,mode);j.begin()
  const s=j.state;G.awardXP(s,1e7)
  // Supply legitimate owned test copies; all later play is through the public journey.
  if(mode==='challenge'){
    s.bosses[G.arsenal.chapter.boss]=true;G.arsenal.chapter.win(s)
    for(const [npc,def] of Object.entries(covenants))if(def.family===family)(s.friendships??={})[npc]={rank:20,found:{},version:2}
    const deck=[...new Set([id,...G.arsenal.presets[style]])].filter(c=>G.arsenal.fits(c,family)).flatMap(c=>[c,c,c]).slice(0,20)
    for(const c of new Set(deck))for(let k=0;k<3;k++)G.grantCard(s,c)
    s.loadouts[family]=deck
    assert.equal(G.arsenal.legal(s,deck,family),'',key+' legal owned challenge deck')
  }
  const arm=G.dispatch(s,{type:'armWeapon',family});assert(arm.ok,key+': '+arm.reason)
  if(mode!=='challenge'){const pres=G.dispatch(s,{type:'katanaPreset',family,key:style});assert(pres.ok,key+': '+pres.reason)}
  assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']}).ok)
  const b=s.battle;b.enemies.forEach(e=>{e.hp=e.maxhp=1e6})
  b.heat=86;b.heatCap=300;s.crit=0
  G.loadEnemy(s,0)
  if(id==='arts_swarm_10'||id==='arts_swarm_5')Object.assign(b,{sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn})
  if(id==='arts_sleight_2')b.moon=85
  const choose=id=>{
   for(const pile of [b.hand,b.draw,b.discard]){const i=pile.findIndex(v=>G.katana.origin(s,v)===id)
    if(i>=0){b.hand.unshift(pile.splice(i,1)[0]);return}
   }
   assert.fail(key+' has no real '+id)
  }
  choose(id)
  if(duel.shoulder!==(mode==='all-cards'))duel.switchView()
  motion.checked=true
  const beats=[],hit=[],hud=new Proxy({beat:c=>beats.push(c),hit:h=>hit.push(h)},{get:(o,k)=>o[k]??(()=>{})})
  duel.begin(hud,j);duel.skip();settle();const home=hero.root.position.clone()
  const count=writes,a={type:'play',index:0},r=j.dispatch(a);assert(r.ok,key+': '+r.reason)
  assert.equal(writes,count,key+' live action must not save')
  const state=JSON.stringify(s),ret=j.receipt
  duel.run(r.events,a)
  if(id==='arts_swarm_10'){
    const cut=beats.find(c=>c.id===id&&c.kind==='strike')
    await cut.loadingBurial
    assert(cut.burial,key+' mounts the full shot before advancing the battle clock')
  }
  assert(flat(hero.root.position,home)<.001,key+' starts on actual boot')
  for(let i=0;duel.locked&&i<1400;i++)step()
  assert(!duel.locked);settle()
  const cue=beats.find(c=>c.ground),last=beats.findLast(c=>c.ground||c.through||c.hopTo),end=hero.root.position.clone()
  if(kind){
    assert(cue&&traversal(cue)===kind,key+' uses real ground transfer')
    assert(flat(end,last.ground?.end||last.through?.end||last.hopTo)<.048,key+' ends at last real footprint: '+beats.map(c=>[c.kind,c.id]))
    assert(flat(home,end)>.25,key+' not a wrist or weapon offset')
    assert.equal(beats.filter(c=>c.ground&&c.id===id).length,1,key+' one physical transfer, not one per hit')
  }else{
    assert(!cue&&!last,key+' an ordinary attack/weapon path is not persistent body travel')
  }
  assert.equal(JSON.stringify(s),state);assert.equal(j.receipt,ret);assert.equal(writes,count,key+' visual playback does not write progress')
  const observed=hit.filter(h=>h.type==='damage').map(h=>[h.target,h.hit,h.hp])
  assert.deepEqual(observed,r.events.filter(h=>h.type==='damage').map(h=>[h.target,h.hit,h.hp]),key+' rule hits')
  // The same mounted battle retains the real mark. Neither card animation nor
  // a live encounter save/flush may overwrite the pre-encounter checkpoint.
  const bank=[...disk.values()];assert(j.save());assert.equal(writes,count)
  assert.deepEqual([...disk.values()],bank)
  assert(bank.every(v=>!JSON.parse(v).state.battle&&!JSON.parse(v).battleView))
  assert(flat(hero.root.position,end)<.055,key+' live save cannot move an actor')
  assert.equal(JSON.stringify(s),state)
  const e={type:'endTurn'},result=j.dispatch(e);assert(result.ok);duel.run(result.events,e)
  const samples=[]
  for(let i=0;duel.locked&&i<1400;i++){step();if(beats.at(-1)?.kind==='turn-home')samples.push(hero.root.position.clone())}
  settle();assert(flat(hero.root.position,home)<.04,key+' returns before next hand')
  if(kind){assert(samples.length>5,key+' visible return after real transfer');assert(Math.max(...samples.map(p=>p.y))<.08,key+' compact low retreat, not a high jump');assert(!beats.findLast(c=>c.kind==='turn-home').name,'no skill title for movement')}
  else if(flat(home,end)<.019)assert.equal(samples.length,0,key+' no empty return at the opening mark')
  // An ordinary staged combo may still be standing at its usual contact
  // mark. It owes a normal turn-end hop if that mark has not withdrawn yet.
  duel.close()
  console.log(key,kind||'no persistent transfer (ordinary staged position)','landed',flat(home,end).toFixed(3),'m; return',samples.length,'samples; damage events',observed.length)
 }
 motion.checked=priorMotion
 if(priorView!==duel.shoulder)duel.switchView()
}
export function checkGroundRoutes(){
 const foe=(x,z,s=1)=>({home:V(x,0,z),root:{scale:{x:s}},shade:.6})
 for(const home of [172,268,460])for(const count of [1,2,3]){
  const actors=new Map([['a',foe(home,-1.35)],['b',foe(home+1.4,-1.72)],['c',foe(home-1.4,-1.7)]].slice(0,count))
  for(const start of [V(home,0,2.13),V(home-2.9,0,-3.2),V(home+2.9,0,4.8)])for(const kind of ['cross','left','advance','back']){
    const path=travelPath(kind,start,actors.get('a'),home,actors,1.55),back=returnPath(path.end,home,V(home,0,2.13),actors),exit=turnExitPath(path.end,home,V(home,0,2.13),actors,'a')
    assert(back&&exit,home+'/'+count+'/'+kind)
    for(const route of [path,back,exit]){
      const pos=V()
      for(let i=0;i<=128;i++){
        groundSample(route,i/128,pos)
        for(const a of actors.values())assert(flat(pos,a.home)>=bodyMargin(a)-.0001,'per-frame clearance')
      }
    }
  }
 }
 // Exact Full R5 observed near-body exit: the controlled side jump must
 // deliberately clear the target, not use the former 8mm collision tolerance.
 const target=foe(172,-1.35);target.shade=.62;target.key='a'
 const outboard=V(170.5190965595286,0,-3.95),opening=V(172,0,2.13),roster=new Map([['a',target]])
 const exit=turnExitPath(outboard,172,opening,roster,'a')
 assert(exit&&flat(exit.end,opening)<1e-6)
 let least=Infinity
 for(let i=0;i<=240;i++){
   const point=groundSample(exit,i/240,V()),d=flat(point,target.home)
   least=Math.min(least,d-bodyMargin(target));if(i<=36)assert(d>=flat(outboard,target.home)-.003,'launch must not run toward the target')
 }
 assert(least>.48,'visual clearance from the enemy, not a minimal tangent '+least)
 assert(turnExitPath(opening,172,opening,roster,'a').length===0,'no movement cue already on the opening mark')
 for(const id of ['weapon_bow','arts_prism_9','arts_coil_6','arts_swarm_2','arts_falcon_9','arts_relay_8','arts_oath_3','tech_hammer','arts_falcon_3','arts_focus_3','tech_special'])
  assert.equal(traversal({kind:'strike',source:'player',id}),undefined,id+' is not persistent travel')
 const borrowed={kind:'strike',source:'player',id:'katana_mirror_keep',effect:'katana_swallow'}
 assert.equal(traversal(borrowed),'cross')
 assert.equal(traversal({...borrowed,magic:true}),undefined,'copied attack without execution')
 for(const flags of [{source:'mirror_1'},{kind:'assist'},{assistant:'fujino'},{aspect:true},{pursuit:true}])
   assert.equal(traversal({...borrowed,...flags}),undefined,'other actor/virtual strike cannot move player')
 assert.equal(traversal({kind:'strike',source:'player',id:'katana_retreat',effect:'katana_retreat',magic:true}),'back','native authored retreat')
 // Packed second bodies obstruct the nominal rear footprint. Both the generic
 // path and the shipped Thunder path must use a free flank or remain safe.
 const packed=new Map([['a',foe(172,-1.35)],['b',foe(172,-2.9,2)],['c',foe(173.8,-2.4)]])
 const from=V(172,0,2.13),route=travelPath('cross',from,packed.get('a'),172,packed,1.55)
 const flash=thunderFooting(packed.get('a'),packed,172,from,1.55,.5,0)
 for(let i=0;i<=128;i++){
   const p=groundSample(route,i/128,V());for(const a of packed.values())assert(flat(p,a.home)>=bodyMargin(a)-.0001)
   const t=i/128,q=thunderStep(V(),from,flash,t,Math.min(1,t/.49))
   // Thunder crosses its own mark, never another actor's footprint.
   for(const k of ['b','c'])assert(flat(q,packed.get(k).home)>=bodyMargin(packed.get(k))-.0001,'blocked rear Thunder cannot occupy another actor')
 }
}


// The physical 留影 UID and actual effect differ. Play the true two-step
// choice, never a fabricated card-start. One caster may have several mirrors,
// but only the actual caster transfers on an effective through-cut.
export function checkBorrowedFooting({G,createJourney,world,map,hero,duel,motion},key){
  const [mode,which]=key.split('/'),withShadows=which==='mirror-shadows',borrowBow=which==='mirror-bow',effect=borrowBow?'weapon_bow':which==='mirror-thunder'?'katana_thunder':'katana_swallow',fail=which==='mirror-fizzle'
  const j=createJourney(world,map,null,371,mode);j.begin();const s=j.state
  G.awardXP(s,1e7)
  if(mode==='challenge'){
    s.bosses[G.arsenal.chapter.boss]=true;G.arsenal.chapter.win(s)
    for(const [npc,def] of Object.entries(covenants))if(def.family==='katana')(s.friendships??={})[npc]={rank:20,found:{},version:2}
  }
  const ids=['katana_mirror_keep',borrowBow?'katana_combo':effect,'katana_basic','katana_mirror_split',...G.arsenal.presets.mirror]
  const deck=[...new Set(ids)].flatMap(id=>[id,id,id]).slice(0,20)
  if(mode==='challenge')for(const id of new Set(deck))for(let i=0;i<3;i++)G.grantCard(s,id)
  const armed=G.dispatch(s,{type:'armWeapon',family:'katana'});assert(armed.ok,armed.reason)
  assert.equal(G.arsenal.legal(s,deck,'katana'),'')
  s.loadouts.katana=deck
  assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']}).ok)
  const b=s.battle;b.enemies.forEach(e=>{e.hp=e.maxhp=1e6});G.loadEnemy(s,0)
  b.heat=fail?55:110;b.heatCap=300;s.crit=0
  const take=id=>{
    for(const pile of [b.hand,b.draw,b.discard]){const i=pile.findIndex(uid=>G.katana.origin(s,uid)===id);if(i>=0){const uid=pile.splice(i,1)[0];b.hand.unshift(uid);return uid}}
    assert.fail('actual deck has no '+id)
  }
  const oldView=duel.shoulder,oldMotion=motion.checked
  if(duel.shoulder!==(mode==='all-cards'))duel.switchView()
  motion.checked=true
  let t=0,clip,beats=[]
  const step=()=>duel.update(t+=1/72,1/72),settle=()=>{for(let i=0;i<60;i++)step()}
  const hud=new Proxy({beat:c=>{clip=c;beats.push(c)}},{get:(o,k)=>o[k]??(()=>{})})
  duel.begin(hud,j);duel.skip();settle();const home=hero.root.position.clone()
  const play=(uid,choice)=>{
    beats=[]
    const index=b.hand.indexOf(uid);assert(index>=0)
    const action={type:'play',index,choice},r=j.dispatch(action);assert(r.ok,r.reason)
    const snapshot=JSON.stringify(s)
    duel.run(r.events,action)
    for(let i=0;duel.locked&&i<1400;i++)step()
    assert(!duel.locked);settle();assert.equal(JSON.stringify(s),snapshot)
    return {events:r.events,beats:[...beats]}
  }
  if(withShadows){
    const split=play(take('katana_mirror_split')),body=split.beats.filter(c=>c.ground||c.through||c.hopTo)
    assert(split.events.some(e=>e.type==='mirror-born')&&split.events.some(e=>e.type==='damage'&&e.shadow),'actual clone and its damage')
    assert.equal(body.length,1,'real mirror repetition has only one player footprint')
  }
  const beforeChoice=hero.root.position.clone()
  // Only a rule-generated temporary foreign card goes into this test hand;
  // the owner's legal katana deck is never edited to contain a bow card.
  if(borrowBow)G.effect(s,{op:'generate',id:effect})
  const source=take(effect),uid=take('katana_mirror_keep')
  const choice=play(uid,[source])
  assert(choice.events.some(e=>e.type==='mirror-face'&&e.uid===uid&&e.face===effect))
  assert(!choice.beats.some(c=>c.ground||c.through||c.hopTo)&&flat(hero.root.position,beforeChoice)<.04,'first 留影 is the gesture, not the selected payload')
  const plan=G.combos.plan(s,G.definition(s,uid),b.hand.indexOf(uid))
  assert.equal(!!plan.fizzle,fail,'real copied effect gate')
  const cast=play(uid),event=cast.events.find(e=>e.type==='card-start'&&e.instanceId===uid)
  assert.equal(event.id,'katana_mirror_keep');assert.equal(event.effectId,effect)
  const transfer=cast.beats.filter(c=>c.kind==='strike'&&(c.ground||c.through||c.hopTo))
  const hit=cast.events.filter(e=>e.type==='damage'&&!e.shadow&&e.target!=='player')
  if(fail){assert(!hit.length&&!transfer.length&&flat(hero.root.position,home)<.04,'non-executing copied payload has no foot travel')}
  else if(borrowBow){
    assert(hit.length&&!transfer.length&&!cast.events.some(e=>e.type==='weapon-swap')&&b.arm==='katana','borrowed bow shot is not a genuine bow switch')
    assert(!cast.beats.some(c=>c.switchTo||c.hopTo),'no phantom backhop')
  }else{
    assert(hit.length&&transfer.length===1,'one body transfer even for multiple targets/hits')
    assert.equal(transfer[0].id,'katana_mirror_keep');assert.equal(transfer[0].effect,effect)
    assert(effect==='katana_thunder'?transfer[0].through:transfer[0].ground)
    assert(flat(hero.root.position,transfer[0].ground?.end||transfer[0].through.end)<.05)
    assert(flat(hero.root.position,home)>1)
    const turn={type:'endTurn'},r=j.dispatch(turn);assert(r.ok)
    duel.run(r.events,turn);for(let i=0;duel.locked&&i<1400;i++)step();settle()
    assert(flat(hero.root.position,home)<.04,'copied real attack returns at handoff')
  }
  duel.close();if(duel.shoulder!==oldView)duel.switchView();motion.checked=oldMotion
  console.log(key,'actual 留影 effect',effect,'real hits',hit.length,'physical transfers',transfer.length)
}


// True non-bow -> bow transfer, from all seven actual source slots. A normal
// arrow while bow is already armed has no second weapon-swap cue.
export function checkBowTransfer({G,createJourney,world,map,hero,duel,motion},key){
  const [mode,spec]=key.split('/'),family=spec.slice('bow-from-'.length),style={katana:'oboro',daggers:'twilight',greatsword:'oath',hammer:'forge',spear:'gale',whip:'storm',special:'clock'}[family]
  assert(style)
  const j=createJourney(world,map,null,221,mode);j.begin();const s=j.state;G.awardXP(s,1e7)
  if(mode==='challenge'){
    s.bosses[G.arsenal.chapter.boss]=true;G.arsenal.chapter.win(s);s.zone=1
    for(const [npc,def] of Object.entries(covenants))if(def.family===family||def.family==='bow')(s.friendships??={})[npc]={rank:20,found:{},version:2}
  }
  const basic=family==='katana'?'katana_basic':'weapon_'+family
  // Reuse legitimate owned cards and actual link instance.
  for(const [arm,id,preset] of [[family,basic,style],['bow','weapon_bow','falcon']]){
    const ids=[id,...(arm===family?['link_weapon_bow']:[]),...G.arsenal.presets[preset]]
    const deck=[...new Set(ids)].filter(x=>G.arsenal.fits(x,arm)).flatMap(x=>[x,x,x]).slice(0,20)
    if(mode==='challenge')for(const x of new Set(deck))for(let i=0;i<3;i++)G.grantCard(s,x)
    assert.equal(G.arsenal.legal(s,deck,arm),'',arm+' legal real transfer deck')
    s.loadouts[arm]=deck
  }
  const armed=G.dispatch(s,{type:'armWeapon',family});assert(armed.ok,armed.reason)
  assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']}).ok)
  const b=s.battle;b.enemies.forEach(e=>{e.hp=e.maxhp=1e6});G.loadEnemy(s,0);G.selectEnemy(s,0)
  Object.assign(b,{heat:70,heatCap:300});s.crit=0
  const oldView=duel.shoulder,oldMotion=motion.checked
  if(duel.shoulder!==(mode==='all-cards'))duel.switchView();motion.checked=true
  let time=0,beats=[]
  const step=()=>duel.update(time+=1/72,1/72),settle=()=>{for(let i=0;i<55;i++)step()}
  duel.begin(new Proxy({beat:c=>beats.push(c)},{get:(o,k)=>o[k]??(()=>{})}),j);duel.skip();settle()
  const start=hero.root.position.clone()
  const cast=id=>{
    for(const pile of [b.hand,b.draw,b.discard]){
      const i=pile.findIndex(x=>G.katana.origin(s,x)===id)
      if(i<0)continue
      b.hand.unshift(pile.splice(i,1)[0]);break
    }
    assert.equal(G.katana.origin(s,b.hand[0]),id)
    const from=hero.root.position.clone(),a={type:'play',index:0},r=j.dispatch(a);assert(r.ok,id+': '+r.reason);beats=[]
    const resolved=JSON.stringify(s)
    duel.run(r.events,a);for(let i=0;duel.locked&&i<1400;i++)step()
    assert(!duel.locked&&JSON.stringify(s)===resolved);settle()
    return {from,end:hero.root.position.clone(),events:r.events,beats:[...beats]}
  }
  cast(basic)
  const swap=cast('link_weapon_bow'),hop=swap.beats.filter(c=>c.switchTo==='bow')
  assert.equal(hop.length,1);assert.equal(b.arm,'bow')
  assert(swap.events.some(e=>e.type==='weapon-swap'&&e.from===family&&e.to==='bow'))
  assert(hop[0].hopTo&&flat(hop[0].hopFrom,swap.from)<.001&&flat(hop[0].hopTo,swap.end)<.05)
  assert(!swap.events.some(e=>e.type==='damage'))
  const shot=cast('weapon_bow')
  assert(shot.events.some(e=>e.type==='damage'))
  assert(!shot.beats.some(c=>c.hopTo||c.switchTo));assert(flat(shot.from,shot.end)<.05)
  const a={type:'endTurn'},r=j.dispatch(a);assert(r.ok);duel.run(r.events,a)
  for(let i=0;duel.locked&&i<1400;i++)step();settle()
  assert(flat(hero.root.position,start)<.04)
  duel.close();if(duel.shoulder!==oldView)duel.switchView();motion.checked=oldMotion
  console.log(key,'actual bow switch once, held range for arrow, no repeated hop, end turn home; hop',flat(hop[0].hopFrom,hop[0].hopTo).toFixed(3),'m')
}


// Review #654: a real retained left-hand sidestep, then a different target on
// the right. Inspect the whole actual GLB model root (not merely the planned
// endpoint) using the actual mounted actor roster and the ordinary rule/UI
// cue stream. A third party may never be crossed by the approach or the flash.
export function checkThunderRetargetClearance({G,createJourney,world,map,scene,hero,duel,motion,camera},key){
  const [mode,scenario,screen,view]=key.split('/'),count=Number(scenario.at(-1)),viewBefore=duel.shoulder,motionBefore=motion.checked,aspectBefore=camera.aspect
  if(screen==='narrow'){camera.aspect=.46;camera.updateProjectionMatrix()}
  assert(count===2||count===3)
  const data=new Map(),disk={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
  let j=createJourney(world,map,disk,881,mode);j.begin();let s=j.state
  const checkpoint=[...data.values()]
  G.awardXP(s,1e7)
  if(mode==='challenge'){
    s.bosses[G.arsenal.chapter.boss]=true;G.arsenal.chapter.win(s)
    for(const [npc,def] of Object.entries(covenants))if(def.family==='katana')(s.friendships??={})[npc]={rank:20,found:{},version:2}
  }
  const ids=['katana_mirror_dodge','katana_thunder','katana_basic','katana_combo','katana_retreat','katana_leap','katana_zanshin','katana_sheathe','katana_isshin','katana_swallow']
  const deck=ids.flatMap((id,i)=>i===1?[id]:[id,id,id]).slice(0,20)
  if(mode==='challenge')for(const id of new Set(deck))for(let i=0;i<3;i++)G.grantCard(s,id)
  assert.equal(G.arsenal.legal(s,deck,'katana'),'');s.loadouts.katana=deck
  assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide','court_ember'].slice(0,count)}).ok)
  let b=s.battle
  b.enemies.forEach(e=>{e.hp=e.maxhp=1e6});G.loadEnemy(s,0);Object.assign(b,{heat:90,heatCap:300});s.crit=0
  const take=id=>{
    for(const pile of [b.hand,b.draw,b.discard]){
      const i=pile.findIndex(uid=>G.katana.origin(s,uid)===id)
      if(i>=0){b.hand.unshift(pile.splice(i,1)[0]);return}
    }
    assert.fail('actual owned '+id)
  }
  let time=0,active,beats=[],seen=[]
  const tick=()=>duel.update(time+=1/120,1/120),settle=()=>{for(let i=0;i<60;i++)tick()}
  const hud=new Proxy({beat:c=>{active=c;beats.push(c)},hit:h=>{if(h.type==='damage')seen.push([h.skillId,h.target,h.hit,h.hp])}},{get:(o,k)=>o[k]??(()=>{})})
  const pre=new Set(scene.children)
  duel.begin(hud,j);duel.skip();settle()
  const roots=scene.children.filter(o=>!pre.has(o)&&o.isGroup&&o.getObjectByProperty('isMesh',true))
  assert.equal(roots.length,count,'actual actors installed')
  if(duel.shoulder!==(view!=='first'))duel.switchView();motion.checked=true
  const original=hero.root.position.clone()
  const play=(act,record)=>{
    beats=[];seen=[]
    const res=j.dispatch(act);assert(res.ok,res.reason)
    const state=JSON.stringify(s),from=hero.root.position.clone()
    duel.run(res.events,act)
    assert(flat(hero.root.position,from)<.001,'starts on real retained mark')
    for(let i=0;duel.locked&&i<2000;i++){tick();record?.(active)}
    assert(!duel.locked)
    settle();assert.equal(JSON.stringify(s),state)
    if(act.type==='play')assert.deepEqual(seen,res.events.filter(h=>h.type==='damage').map(h=>[h.skillId,h.target,h.hit,h.hp]))
    return {res,beats:[...beats],from,end:hero.root.position.clone()}
  }
  // Keep the sole physical Thunder in hand, so auto grave pursuit cannot use it first.
  take('katana_thunder');take('katana_mirror_dodge')
  assert(j.dispatch({type:'selectEnemy',index:count===3?1:0}).ok)
  const turnOne=play({type:'play',index:0})
  assert(flat(turnOne.end,original)>.4&&turnOne.beats.some(c=>c.ground),'true sidestep')
  assert(j.dispatch({type:'selectEnemy',index:count===3?2:1}).ok);take('katana_thunder')
  let roster,samples=0,minGap=Infinity,target
  // Actual scene roots, same fixed homes and authored actor shadings of
  // these three opponents. Do not add a persistence/debug API for the QA.
  const rosterAtStart=b.enemies.map((e,i)=>({id:e.instanceId,mark:roots[i].position.clone(),
    radius:Math.max(.38,(e.monsterId==='court_tide'?.82:.62)*roots[i].scale.x)+.21}))
  const check=(p,skip,view)=>{
    for(const {id,mark,radius} of view){
      if(id===skip)continue
      const gap=flat(p,mark)-radius
      minGap=Math.min(minGap,gap)
      assert(gap>=-.00001,key+' actual body intersects '+id+' by '+(-gap)+'m')
    }
  }
  const through=play({type:'play',index:0},c=>{
    if(!c?.through||c.effect!=='katana_thunder')return
    roster??=rosterAtStart
    assert(roster,'actual pre-play presentation roster');target=c.hits.find(h=>h.target&&h.target!=='player')?.target
    assert(target);assert(c.through.entryPath,'legal complete approach as well as flash')
    check(hero.root.position,target,roster);samples++
  })
  assert(samples>40&&through.beats.some(c=>c.through)&&flat(through.end,turnOne.end)>1)
  assert(flat(through.end,through.beats.find(c=>c.through).through.end)<.045,'real through-cut holds its own endpoint')
  const travelGap=minGap
  const from=hero.root.position.clone();take('katana_basic')
  const follow=play({type:'play',index:0})
  assert(flat(from,follow.from)<.001&&flat(follow.end,original)>1,'ordinary follow-up retains the actual side')
  assert(j.save());assert.deepEqual([...data.values()],checkpoint,'no live checkpoint write')
  assert(checkpoint.every(v=>!JSON.parse(v).state.battle&&!JSON.parse(v).battleView))
  assert(flat(hero.root.position,follow.end)<.055,'live follow-up retains the mark')
  let returnSamples=0,returnView,handedOff=false,maxY=0,minReturnGap=Infinity,edge=0,plantFrames=0,maxFootLift=0,lockDelta=0,actualLockDelta=0,actualLockFrames=0,soleFrames=0,soleLow=Infinity,soleHigh=-Infinity,facingMax=0,bodyEdge=0
  const lastFeet=[null,null],bootBones=[hero.root.getObjectByName('RightFoot'),hero.root.getObjectByName('LeftFoot')]
  assert(bootBones.every(Boolean),'shipped GLB foot bones must exist')
  const bootMesh=hero.root.getObjectByName('Boots'),vertices=bootMesh?.geometry?.attributes?.position
  assert(bootMesh?.isSkinnedMesh&&vertices,'actual skinned boot sole geometry')
  const soles=[[],[]]
  for(let i=0;i<vertices.count;i++)if(vertices.getY(i)<.065)soles[vertices.getX(i)<0?0:1].push(i)
  assert(soles.every(a=>a.length>20),'both model boot soles')
  const soleAt=j=>{let y=Infinity;for(const i of soles[j]){
    const p=V().fromBufferAttribute(vertices,i);bootMesh.applyBoneTransform(i,p);bootMesh.localToWorld(p);y=Math.min(y,p.y)
  }return y}
  const fromReturn=hero.root.position.clone(),earlyDistances=[]
  const back=play({type:'endTurn'},c=>{
    if(c?.kind==='turn-home'){
      returnView??=roster
      check(hero.root.position,null,returnView);returnSamples++
      assert(!c.name,'turn transfer never publishes a skill banner')
      maxY=Math.max(maxY,hero.root.position.y)
      const yaw=hero.root.rotation.y,cs=Math.cos(yaw),sn=Math.sin(yaw),root=hero.root.position
      hero.root.updateMatrixWorld(true)
      for(const [i,f] of hero.footprints.entries()){
        const lift=root.y+f.lift*.01,at=V(root.x+(cs*f.x+sn*f.z)*.01,0,root.z+(cs*f.z-sn*f.x)*.01),actual=bootBones[i]?.getWorldPosition(V()),planted=Math.abs(lift)<.001
        maxFootLift=Math.max(maxFootLift,lift)
        assert(lift>=-.001&&lift<.12,'boots stay low and above the floor')
        if(planted){plantFrames++;if(returnSamples%3===0){const y=soleAt(i);soleFrames++;soleLow=Math.min(soleLow,y);soleHigh=Math.max(soleHigh,y)};const prev=lastFeet[i];if(prev?.plant){lockDelta=Math.max(lockDelta,flat(at,prev.at));if(actual&&prev.actual){actualLockFrames++;actualLockDelta=Math.max(actualLockDelta,actual.distanceTo(prev.actual))}}}
        lastFeet[i]={plant:planted,at,actual}
      }
      const selectedMark=returnView.find(row=>row.id===target).mark
      earlyDistances.push(flat(hero.root.position,selectedMark)-flat(fromReturn,selectedMark))
      if(returnSamples>15){const toward=Math.PI+Math.atan2(root.x-selectedMark.x,root.z-selectedMark.z),difference=hero.root.rotation.y-toward;facingMax=Math.max(facingMax,Math.abs(Math.atan2(Math.sin(difference),Math.cos(difference))))}
      for(let i=0;i<roots.length;i++){
        const gap=flat(hero.root.position,roots[i].position)-returnView[i].radius
        minReturnGap=Math.min(minReturnGap,gap);assert(gap>=-.00001,'actual moving actor avoided during retreat')
      }
      if(view!=='first'){
        const p=hero.head.getWorldPosition(V()).project(camera)
        edge=Math.max(edge,Math.abs(p.x),Math.abs(p.y));assert(edge<.9,'retreat should remain framed')
        for(const boot of bootBones){const q=boot.getWorldPosition(V()).project(camera);bodyEdge=Math.max(bodyEdge,Math.abs(q.x),Math.abs(q.y))}
        assert(bodyEdge<.9,'actual feet also stay in frame '+bodyEdge)
      }
    }else if(!handedOff&&(c?.kind==='enemy'||c?.kind==='cooling')){handedOff=true;assert(flat(hero.root.position,original)<.09,'an enemy cue starts only from home')}
  })
  assert(returnSamples>10&&flat(back.end,original)<.04,'actual natural turn return')
  assert(maxY<.08&&Math.min(...earlyDistances.slice(0,Math.max(4,Math.floor(returnSamples*.15))))>=-.004,'step laterally away rather than run toward the target')
  assert(plantFrames>=returnSamples*.55&&maxFootLift>.035&&lockDelta<.004,'real repeating low swing and fixed support prints '+[plantFrames,maxFootLift,lockDelta])
  assert(actualLockFrames>returnSamples*.25&&actualLockDelta<.075,'actual GLB planted boot should not slide '+[actualLockFrames,actualLockDelta])
  assert(minReturnGap>.12,'adequate visual clearance, not a tangent '+minReturnGap)
  assert(soleFrames>16&&soleLow>-.035&&soleHigh<.035,'actual skinned boot soles on floor '+[soleFrames,soleLow,soleHigh])
  assert(facingMax<.35,'keep facing the enemy rather than turn to run '+facingMax)
  console.log(key,'120Hz actual approach+flash',samples,'samples, min gap',travelGap.toFixed(6)+'m; returned',returnSamples,'samples; root height',maxY.toFixed(3),'m; max foot lift',maxFootLift.toFixed(3),'m, planted frames',plantFrames,'foot lock',lockDelta.toFixed(5),'m, actual GLB lock',actualLockDelta.toFixed(5),'m over',actualLockFrames,'samples, minimum actual return gap',minReturnGap.toFixed(3),'m, head edge',edge.toFixed(3),'actual sole range',soleLow.toFixed(4),soleHigh.toFixed(4),'m in',soleFrames,'samples, facing',facingMax.toFixed(3),'body edge',bodyEdge.toFixed(3))
  duel.close();if(duel.shoulder!==viewBefore)duel.switchView();motion.checked=motionBefore
  camera.aspect=aspectBefore;camera.updateProjectionMatrix()
}


// #657 owns persistence. A live action can never fail because the disk is
// full, because it must not attempt a write. In this deterministic staged
// fixture, a full-gauge companion kills the outgoing wave after a sidestep;
// a real subsequent card/turn ends the battle. A rejected terminal write
// retains the already-settled outcome and its once-played presentation.
export function checkLiveSettlementFooting({G,createJourney,world,map,hero,duel,motion},key){
  const [mode,scenario]=key.split('/'),loss=scenario==='settlement-loss'
  const priorView=duel.shoulder,priorMotion=motion.checked
  let failure=false,writes=0,attempts=0,t=0
  const data=new Map(),disk={getItem:k=>data.get(k)??null,setItem(k,v){
    attempts++;if(failure)throw Object.assign(Error('full'),{name:'QuotaExceededError'})
    writes++;data.set(k,v)
  },removeItem:k=>data.delete(k)}
  const j=createJourney(world,map,disk,881,mode);j.begin();const s=j.state
  G.awardXP(s,1e7)
  if(mode==='challenge'){
    s.bosses[G.arsenal.chapter.boss]=true;G.arsenal.chapter.win(s)
    for(const [npc,def] of Object.entries(covenants))if(def.family==='katana')(s.friendships??={})[npc]={rank:20,found:{},version:2}
  }
  const ids=['katana_mirror_dodge','katana_thunder','katana_basic','katana_combo','katana_retreat','katana_leap','katana_zanshin','katana_sheathe','katana_isshin','katana_swallow']
  const deck=ids.flatMap((id,i)=>i===1?[id]:[id,id,id]).slice(0,20)
  if(mode==='challenge')for(const id of new Set(deck))for(let i=0;i<3;i++)G.grantCard(s,id)
  assert.equal(G.arsenal.legal(s,deck,'katana'),'');s.loadouts.katana=deck
  if(!s.souls.red.link_reset)G.grantCard(s,'link_reset')
  assert(j.save());const pre=[...data.values()]
  assert(pre.every(v=>!JSON.parse(v).state.battle&&!JSON.parse(v).battleView))
  const n=writes,a=attempts
  assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread'],waves:[['court_tide']]}).ok)
  const b=s.battle
  b.enemies[0].hp=b.enemies[0].maxhp=1e6;G.loadEnemy(s,0);Object.assign(b,{heat:90,heatCap:300});s.crit=0
  const take=id=>{
    for(const pile of [b.hand,b.draw,b.discard]){
      const i=pile.findIndex(uid=>G.katana.origin(s,uid)===id)
      if(i>=0){b.hand.unshift(pile.splice(i,1)[0]);return}
    }
    assert.fail('actual owned '+id)
  }
  const tick=()=>duel.update(t+=1/120,1/120),settle=()=>{for(let i=0;i<60;i++)tick()}
  const beats=[],hits=[],hud=new Proxy({beat:c=>beats.push(c),hit:h=>hits.push(h)},{get:(o,k)=>o[k]??(()=>{})})
  motion.checked=true;duel.begin(hud,j);duel.skip();settle()
  if(!duel.shoulder)duel.switchView()
  const home=hero.root.position.clone()
  take('katana_thunder');take('katana_mirror_dodge')
  const show=(r,act)=>{
    assert(r.ok,r.reason);const before=JSON.stringify(s),start=hero.root.position.clone()
    duel.run(r.events,act);assert(flat(hero.root.position,start)<.001,'no immediate position reset')
    for(let i=0;duel.locked&&i<3000;i++)tick()
    assert(!duel.locked);settle();assert.equal(JSON.stringify(s),before)
  }
  failure=true
  const play={type:'play',index:0};show(j.dispatch(play),play)
  const dodge=hero.root.position.clone();assert(flat(dodge,home)>.4)
  b.enemies[0].hp=b.hp=1;b.assistCharge=100;s.assistChoice='partner_tsubaki'
  const mark=()=>partnerMark(s,'partner_tsubaki'),film={...partnerFilm('tsubaki',3,true),draw:()=>true}
  const staleMark=mark(),token=partnerPermit(mark(),film),stale=partnerPermit(staleMark,film)
  assert(token&&stale)
  const cast={type:'partyAssist',id:'partner_tsubaki',permit:token}
  const r=j.dispatch(cast);assert(r.ok&&r.events.some(e=>e.type==='partner-start')&&r.events.some(e=>e.type==='breach-wave'))
  assert.equal(s.battle,b,'same active encounter object')
  assert.equal(b.wave,2);assert.equal(b.assistCharge,0)
  // Only the native scene's rule cue path is tested here; the approved film
  // and real resource preflight have their own #655 browser and CPU gates.
  show(r,cast)
  assert(flat(hero.root.position,dodge)<.04,'partner and incoming wave preserve the player mark')
  assert(!staleMark.live(s))
  // An otherwise-full meter still does not allow a consumed or old-wave permit.
  const gauge=b.assistCharge;b.assistCharge=100
  assert(!j.dispatch({...cast,permit:token}).ok)
  assert(!j.dispatch({...cast,permit:stale}).ok)
  assert.equal(b.assistCharge,100);b.assistCharge=gauge
  const held=hero.root.position.clone()
  assert(j.save());assert.equal(writes,n);assert.equal(attempts,a,'no live write even while storage is full')
  assert.deepEqual([...data.values()],pre)
  let terminal,act
  if(loss){
    s.hp=1;s.def=0
    for(const foe of b.enemies)foe.atk=10000
    act={type:'endTurn'}
    terminal=j.dispatch(act)
  }else{
    b.enemies[0].hp=b.hp=1
    take('katana_thunder');act=play;terminal=j.dispatch(act)
  }
  assert(terminal.ok);assert(!s.battle&&j.pendingSettlement&&j.receipt?.outcome===(loss?'lose':'win'))
  assert.equal(writes,n);assert.equal(attempts,a+1,'exactly one rejected terminal write')
  assert.deepEqual([...data.values()],pre)
  const prevBeats=beats.length
  show(terminal,act)
  if(loss)assert(beats.slice(prevBeats).some(c=>c.kind==='turn-home')&&flat(hero.root.position,home)<.04,'return on actual terminal enemy turn')
  else assert(flat(hero.root.position,held)>1,'the last through-cut was staged from retained mark')
  const finished=JSON.stringify(s),receipt=JSON.stringify(j.receipt),paid=hits.length,visible=beats.length
  assert(!j.retrySettlement());assert.equal(attempts,a+2);assert.deepEqual([...data.values()],pre)
  assert.equal(JSON.stringify(s),finished);assert.equal(JSON.stringify(j.receipt),receipt)
  failure=false;assert(j.retrySettlement());assert(j.retrySettlement());assert.equal(writes,n+1);assert.equal(attempts,a+3)
  assert.equal(JSON.stringify(s),finished);assert.equal(JSON.stringify(j.receipt),receipt)
  assert.equal(hits.length,paid);assert.equal(beats.length,visible,'retry does not replay the finished motion')
  const saved=JSON.parse([...data.values()][0])
  assert.equal(saved.receipt.outcome,loss?'lose':'win')
  assert(!saved.state.battle&&!saved.encounterStart&&!saved.battleView)
  console.log(key,'live companion/wave and stale permit pass; zero active saves; terminal retry once without replay')
  duel.close();if(duel.shoulder!==priorView)duel.switchView();motion.checked=priorMotion
}

// CI's procedural hero found 碎月 before its real crossing had planted the
// landing. Also exercise the shipped GLB at both camera shapes and actual
// playback clocks, including the ordinary authored 星弓 sequence whose head
// can slip outside the lens without any lasting ground transfer.
export function checkOpeningActionLens({G,createJourney,world,map,hero,duel,camera,motion},practice,key){
  const [_,rate,shape]=key.split('/'),hz=Number(rate),aspect=shape==='narrow'?.46:1.6
  const oldAspect=camera.aspect,oldView=duel.shoulder,oldMotion=motion.checked
  camera.aspect=aspect;motion.checked=true;if(!duel.shoulder)duel.switchView()
  const j=createJourney(world,map,null,73,'all-cards');j.begin();const owner=JSON.stringify(j.state)
  const drill=practice(j.state);drill.match('court_frost','infinite',0)
  let active,time=0,peak=0,samples=0,land
  const tick=()=>duel.update(time+=1/hz,1/hz),settle=()=>{for(let k=0;k<hz;k++)tick()}
  const frame=V(),hud=new Proxy({beat:c=>{active=c.kind==='strike'&&!c.magic?c:null},artFrame(){
    if(!active)return
    hero.head.getWorldPosition(frame).project(camera)
    const edge=Math.max(Math.abs(frame.x),Math.abs(frame.y));peak=Math.max(peak,edge);samples++
    assert(edge<.9&&frame.z<1,active.id+' actual GLB out of frame: '+edge)
    if(active.id==='katana_mirror_shatter'&&active.ground)land=active.ground.end.clone()
  }},{get:(o,k)=>o[k]??(()=>{})})
  drill.choose('mirror');duel.begin(hud,drill);duel.skip();settle()
  const start=hero.root.position.clone(),b=drill.state.battle;b.heat=50
  const play=(id,slot)=>{
    const action={type:'play',index:slot??drill.state.battle.hand.findIndex(uid=>G.katana.origin(drill.state,uid)===id)}
    const r=drill.dispatch(action);assert(r.ok,id+' '+r.reason)
    const resolved=JSON.stringify(drill.state),from=hero.root.position.clone()
    duel.run(r.events,action);assert(flat(from,hero.root.position)<.001)
    for(let k=0;k<hz*50&&duel.locked;k++)tick()
    assert(!duel.locked,id);settle();assert.equal(JSON.stringify(drill.state),resolved)
  }
  if(G.arsenal.presets.mirror.indexOf('katana_mirror_shatter')<3)G.mirror.summon(drill.state)
  play('katana_mirror_shatter');assert(land&&flat(land,hero.root.position)<.05&&flat(start,land)>1)
  const mirrorPeak=peak,mirrorSamples=samples
  // The real style selector starts another practice battle and clears footing.
  drill.choose('stars');duel.equipNewPractice('stars');settle()
  const starsStart=hero.root.position.clone();assert(flat(starsStart,start)<.05)
  const ids=drill.state.battle.hand.map(uid=>G.katana.origin(drill.state,uid))
  const six=ids.indexOf('arts_stars_6');assert(six>=0)
  peak=0;samples=0
  for(let i=0;i<=six;i++)play(ids[i],i)
  assert(flat(hero.root.position,starsStart)<.05,'ordinary action did not plant a new mark')
  assert.equal(JSON.stringify(j.state),owner);assert(mirrorSamples>20&&samples>20)
  console.log(key,'shipped GLB mirror',mirrorSamples,'frames peak',mirrorPeak.toFixed(3),'stars',samples,'frames peak',peak.toFixed(3))
  duel.close();camera.aspect=oldAspect;motion.checked=oldMotion;if(duel.shoulder!==oldView)duel.switchView()
}
