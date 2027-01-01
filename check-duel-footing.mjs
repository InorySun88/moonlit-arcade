// Real rule dispatch, the shipped GLB/scene and createDuel. No renderer, fake hits or audio.
import assert from 'node:assert/strict'
import {traversal,bodyMargin,travelPath,returnPath,groundSample} from './dist/battle-footing.js'
import {V} from './dist/geometry.js'
import {thunderFooting,thunderStep} from './dist/thunder-footing.js'
import {covenants} from './dist/friendships.js'
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function checkDuelTravel({G,createJourney,world,map,hero,duel,motion},which){
 const rows=[
  ['katana','oboro','katana_swallow','cross'],['daggers','twilight','arts_twilight_6','cross'],
  ['greatsword','lastlight','arts_lastlight_3','cross'],['hammer','bells','arts_bells_3','left'],
  ['spear','gale','tech_spear','cross'],['bow','falcon','arts_falcon_1','advance'],
  ['whip','storm','arts_storm_7','cross'],['special','prism','arts_prism_8','left'],
  ['katana','oboro','katana_retreat','back'],
  ['daggers','swarm','arts_swarm_5','cross'],['daggers','swarm','arts_swarm_10','cross'],['daggers','sleight','arts_sleight_8','cross'],
  ['hammer','geode','arts_geode_5','advance'],['spear','relay','arts_relay_9','cross'],
  ['greatsword','oath','arts_oath_3',null],['hammer','forge','tech_hammer',null],
  ['spear','relay','arts_relay_8',null],['bow','falcon','arts_falcon_3',null],
  ['bow','focus','arts_focus_3',null],['special','clock','tech_special',null]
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
  assert.equal(writes,count+1,key+' action performs its normal single save')
  const state=JSON.stringify(s),ret=j.receipt
  duel.run(r.events,a)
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
  assert.equal(JSON.stringify(s),state);assert.equal(j.receipt,ret);assert.equal(writes,count+1,key+' visual playback does not write progress')
  const observed=hit.filter(h=>h.type==='damage').map(h=>[h.target,h.hit,h.hp])
  assert.deepEqual(observed,r.events.filter(h=>h.type==='damage').map(h=>[h.target,h.hit,h.hp]),key+' rule hits')
  // Same-turn cold stage re-entry, without re-running the action or changing the hand.
  duel.close();const hits=hit.length,cold=createJourney(world,map,storage,119,mode);cold.begin()
  assert(cold.state.battle,key+' actual saved battle reopened');duel.begin(hud,cold);duel.skip();settle()
  assert(flat(hero.root.position,kind?end:home)<.055,key+' cold Continue: '+flat(hero.root.position,kind?end:home))
  assert.equal(hit.length,hits);assert.equal(JSON.stringify(s),state)
  const e={type:'endTurn'},result=cold.dispatch(e);assert(result.ok);duel.run(result.events,e)
  const samples=[]
  for(let i=0;duel.locked&&i<1400;i++){step();if(beats.at(-1)?.kind==='turn-home')samples.push(hero.root.position.clone())}
  settle();assert(flat(hero.root.position,home)<.04,key+' returns before next hand')
  assert(kind?samples.length>5:samples.length===0,key+' visible return only after real transfer')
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
    const path=travelPath(kind,start,actors.get('a'),home,actors,1.55),back=returnPath(path.end,home,V(home,0,2.13),actors)
    assert(back,home+'/'+kind)
    for(const route of [path,back]){
      const pos=V()
      for(let i=0;i<=128;i++){
        groundSample(route,i/128,pos)
        for(const a of actors.values())assert(flat(pos,a.home)>=bodyMargin(a)-.0001,'per-frame clearance')
      }
    }
  }
 }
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
// endpoint) using the pre-play saved actor roster and the ordinary rule/UI
// cue stream. A third party may never be crossed by the approach or the flash.
export function checkThunderRetargetClearance({G,createJourney,world,map,hero,duel,motion},key){
  const [mode,scenario]=key.split('/'),count=Number(scenario.at(-1)),viewBefore=duel.shoulder,motionBefore=motion.checked
  assert(count===2||count===3)
  const data=new Map(),disk={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}
  let j=createJourney(world,map,disk,881,mode);j.begin();let s=j.state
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
  duel.begin(hud,j);duel.skip();settle()
  if(!duel.shoulder)duel.switchView();motion.checked=true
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
  const readView=()=>[...data.values()].map(v=>JSON.parse(v)).find(v=>v.battleView)?.battleView
  const check=(p,skip,view)=>{
    for(const r of view.rows){
      const [id,model,x,z,face,scale,shade,surface]=r
      if(id===skip)continue
      const radius=(surface??(model==='lord_0'?2.45:Math.max(.38,(shade||.6)*scale)))+.21
      const gap=Math.hypot(p.x-view.home-x,p.z-z)-radius
      minGap=Math.min(minGap,gap)
      assert(gap>=-.00001,key+' actual body intersects '+id+' by '+(-gap)+'m')
    }
  }
  const through=play({type:'play',index:0},c=>{
    if(!c?.through||c.effect!=='katana_thunder')return
    roster??=readView()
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
  const digest=()=>JSON.stringify([s.rng,s.hp,b.turn,b.wave,b.arm,b.heat,b.heatUsed,b.heatCap,b.hand,b.draw,b.discard,b.excluded,b.enemies.map(e=>[e.instanceId,e.hp,e.airborne]),b.events.map(e=>[e.type,e.id,e.skillId,e.target,e.hp,e.hit])])
  const retained=hero.root.position.clone(),state=digest()
  duel.close();j=createJourney(world,map,disk,881,mode);j.begin()
  s=j.state;b=s.battle;assert(b&&digest()===state,'real serialized combat Continue leaves rule facts unchanged')
  duel.begin(hud,j);duel.skip();settle()
  assert(flat(hero.root.position,retained)<.055,'cold real footing follows exact blocked-cross path')
  let returnSamples=0,returnView,handedOff=false
  const back=play({type:'endTurn'},c=>{
    if(c?.kind==='turn-home'){
      returnView??=roster
      check(hero.root.position,null,returnView);returnSamples++
    }else if(!handedOff&&(c?.kind==='enemy'||c?.kind==='cooling')){handedOff=true;assert(flat(hero.root.position,original)<.09,'an enemy cue starts only from home')}
  })
  assert(returnSamples>10&&flat(back.end,original)<.04,'actual natural turn return')
  console.log(key,'120Hz actual approach+flash',samples,'samples, min gap',travelGap.toFixed(6)+'m; returned',returnSamples,'samples')
  duel.close();if(duel.shoulder!==viewBefore)duel.switchView();motion.checked=motionBefore
}
