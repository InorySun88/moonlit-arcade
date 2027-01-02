// Same-turn manual card transitions on the actual shipped rig and native rules. No GPU or audio.
import assert from 'node:assert/strict'
import {setImmediate as yieldBetweenCases} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {playableYinling} from './dist/yinling-model.js'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js'),{createDuel,cues}=await import('./dist/duel.js')
const noop=()=>{},report=process.argv.includes('--report')
globalThis.document??={querySelector:()=>null}
const world=JSON.parse(read('rules/world-map.json')),area=JSON.parse(read('area.json'))

// Only the shipped rig applies the attack's root track on top of the card's staging.
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
const glb=readFileSync(new URL('./dist/art/yinling/Yinling-Field.glb',import.meta.url))
const field=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
// One stage for every play, as in the game. A new one each time would fill the memory.
const motion={checked:true},theatre=(()=>{
  const scene=new T.Scene(),tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),hero=playableYinling(field)
  scene.add(hero.root)
  const camera=new T.PerspectiveCamera(46,1.62,.035,180)
  return {scene,hero,camera,duel:createDuel({scene,hero,tex,motion,camera,
    trip:createJourney(world,buildMap(area),null,221,'all-cards'),distance:{valueAsNumber:1.62},world:{stages:[172,268]},
    lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})}
})()



const {covenants}=await import('./dist/friendships.js')
const {duel:d,hero,camera}=theatre,rig=field.scene
const bones=['Hips','RightShoulder','RightArm','RightForeArm','RightHand','LeftShoulder','LeftArm','LeftForeArm','LeftHand','LeftFoot','RightFoot'].map(name=>rig.getObjectByName(name))
assert(bones.every(Boolean))
let shownAge=0,shownKey=null,carryStarts=0
const combat=hero.combat,carry=hero.carryCombatPose
hero.combat=(t,p)=>{shownAge=p.kata?.age??0;shownKey=p.kata?.key;combat(t,p)}
hero.carryCombatPose=span=>{const ok=carry(span);if(ok)carryStarts++;return ok}
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const dq=(a,b)=>Math.min(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z,a.w-b.w),Math.hypot(a.x+b.x,a.y+b.y,a.z+b.z,a.w+b.w))
const signature=()=>{
  rig.updateWorldMatrix(true,true)
  return {root:hero.root.position.clone(),yaw:hero.root.rotation.y,qs:bones.map(b=>b.quaternion.clone()),ps:bones.map(b=>b.position.clone()),
    wrists:[4,8].map(i=>bones[i].getWorldPosition(new T.Vector3())),boots:[9,10].map(i=>bones[i].getWorldPosition(new T.Vector3())),
    footprints:JSON.stringify(hero.footprints),camera:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov}
}
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))
const delta=(a,b)=>({wristCM:a.wrists.map((k,i)=>100*k.distanceTo(b.wrists[i])),jointDeg:Math.max(...a.qs.map((q,i)=>q.clone().normalize().angleTo(b.qs[i].clone().normalize())))*180/Math.PI})
const comparable=(a,b)=>{
  assert(a.root.distanceTo(b.root)<1e-6,'approved ground path unchanged')
  assert(angle(a.yaw,b.yaw)<1e-6,'approved heading after cutoff unchanged')
  a.qs.forEach((q,i)=>assert(dq(q,b.qs[i])<1e-6,'approved bone '+bones[i].name+' unchanged'))
  a.ps.forEach((p,i)=>assert(p.distanceTo(b.ps[i])<1e-6,'approved translation '+bones[i].name+' unchanged'))
}
function battle(mode,swap=false){
  let writes=0;const bank=new Map(),memory={getItem:k=>bank.get(k)??null,setItem(k,v){writes++;bank.set(k,v)}}
  const j=createJourney(world,buildMap(area),memory,221,mode);j.begin({newGame:true})
  const s=j.state;G.awardXP(s,1e7)
  if(mode==='challenge'){
    s.bosses[G.arsenal.chapter.boss]=true;G.arsenal.chapter.win(s)
    if(swap)s.zone=1
    for(const [npc,def] of Object.entries(covenants))if(def.family==='katana'||swap&&def.family==='bow')(s.friendships??={})[npc]={rank:20,found:{},version:2}
  }
  if(mode==='challenge'||swap){
    const ids=['katana_swallow','katana_basic',...(swap?['link_weapon_bow']:[]),'katana_retreat','katana_combo','katana_leap','katana_zanshin','katana_sheathe','katana_isshin']
    const decks={katana:ids.flatMap(c=>[c,c,c]).slice(0,20),...(swap?{bow:[...new Set(['weapon_bow',...G.arsenal.presets.falcon])].flatMap(c=>[c,c,c]).slice(0,20)}:{})}
    for(const [family,deck] of Object.entries(decks)){
      if(mode==='challenge')for(const id of new Set(deck))for(let n=0;n<3;n++)G.grantCard(s,id)
      assert.equal(G.arsenal.legal(s,deck,family),'');s.loadouts[family]=deck
    }
  }
  assert(G.dispatch(s,{type:'armWeapon',family:'katana'}).ok)
  if(mode==='all-cards'&&!swap)assert(G.dispatch(s,{type:'katanaPreset',family:'katana',key:'oboro'}).ok)
  assert(j.save());const checkpoint=[...bank.values()],count=writes
  assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']}).ok)
  const b=s.battle;b.enemies.forEach(e=>e.hp=e.maxhp=1e6);G.loadEnemy(s,0);b.heat=86;b.heatCap=300;s.crit=0
  b.draw.push(...b.hand.splice(0))
  for(const id of ['katana_swallow',swap?'link_weapon_bow':'katana_basic']){
    const i=b.draw.findIndex(uid=>G.katana.origin(s,uid)===id);assert(i>=0,'real owned '+id);b.hand.push(b.draw.splice(i,1)[0])
  }
  return {j,s,b,checkSave(){assert.equal(writes,count);assert.deepEqual([...bank.values()],checkpoint);assert(j.save());assert.equal(writes,count)}}
}
function series(mode,linked,wait,wide,skipPrevious=false,swap=false){
  const {j,s,b,checkSave}=battle(mode,swap)
  let frame=0,part=0,boundary=null,issued=false,finished=false,firstCue=null,source=null,swapCue,shotFrom;const contacts=[],beats=[],samples=[],returns=[]
  if(d.shoulder!==wide)d.switchView()
  const initialCarries=carryStarts
  function send(id){
    const index=b.hand.findIndex(uid=>G.katana.origin(s,uid)===id),a={type:'play',index},context={battle:b,turn:b.turn,wave:b.wave}
    assert(index>=0,id+' still in hand');assert.equal(G.cardReason(s,index),'',id+' legal')
    const r=j.dispatch(a);assert(r.ok,r.reason);const origin=hero.root.position.clone()
    d.run(r.events,a,linked?context:null);assert(flat(hero.root.position,origin)<.0001,'run never resets the standing mark')
  }
  function second(){issued=true;part=2;source=signature();send(swap?'link_weapon_bow':'katana_basic')}
  const hud=new Proxy({beat(c){beats.push([part,frame,c.kind,c.id,c.form,c.span]);if(part===2&&!firstCue&&c.kind==='strike')firstCue=c;if(c.switchTo==='bow')swapCue=c},hit:h=>contacts.push([part,frame,h]),complete(){
    if(part===1){boundary=frame;if(!wait)second()}
    else if(part===2&&swap){
      part=3;shotFrom=hero.root.position.clone();assert.equal(b.arm,'bow');assert(swapCue?.hopTo&&flat(swapCue.hopTo,shotFrom)<.05)
      const uid=b.hand.find((id,i)=>G.definition(s,id).move?.power&&!G.cardReason(s,i))
      assert(uid,'real bow hand after link');send(G.katana.origin(s,uid))
    }
    else if(part===(swap?3:2)){part=4;const a={type:'endTurn'},r=j.dispatch(a);assert(r.ok,r.reason);d.run(r.events,a)}
    else if(part===4)finished=true
  }},{get:(o,k)=>o[k]??noop})
  d.begin(hud,j);d.skip();while(frame<40)d.update(++frame/60,1/60)
  const home=hero.root.position.clone();part=1;send('katana_swallow')
  for(let n=0;n<2500&&!finished;n++){
    d.update(++frame/60,1/60)
    if(skipPrevious&&part===1&&n===6)d.skip()
    if(boundary!==null&&!issued&&frame>=boundary+wait)second()
    // The renderer has set the exact pose age, including hit stop.
    if(firstCue&&shownKey===firstCue)samples.push([shownAge,signature()])
    if(shownKey?.kind==='turn-home')returns.push(signature())
  }
  assert(finished&&firstCue&&samples.length>10,'native scene finished '+JSON.stringify({mode,part,frame,finished,samples:samples.length,beats,shown:shownKey?.kind}))
  if(!skipPrevious)assert(flat(home,source.root)>.25,'new strike starts at carried real side, not base point')
  assert(returns.length>10&&flat(home,hero.root.position)<.055,'real low R7 return')
  assert(returns.every(x=>x.root.y<.08),'no high return leap')
  assert.equal(beats.filter(x=>x[2]==='turn-home').length,1)
  assert.equal(carryStarts-initialCarries,linked&&!skipPrevious?(swap?2:1):0,'one per new manual choice; never on skip or turn-home')
  if(swap){assert(swapCue&&shotFrom);assert(flat(swapCue.hopFrom,swapCue.hopTo)>.1);assert.equal(beats.filter(c=>c[2]==='strike'&&c[3]==='link_weapon_bow').length,1)}
  checkSave();const result=JSON.stringify(s);d.close();j.suspend()
  return {beats,contacts,samples,returns,source,result}
}
for(const mode of ['challenge','all-cards'])for(const wide of [true,false])for(const wait of [0,75]){
  const a=series(mode,false,wait,wide);await yieldBetweenCases();const b=series(mode,true,wait,wide);await yieldBetweenCases()
  assert.equal(a.result,b.result,'identical actual rules and RNG');assert.deepEqual(a.beats,b.beats);assert.deepEqual(a.contacts,b.contacts)
  assert.equal(a.samples.length,b.samples.length)
  const window=Math.min(.125,a.samples.at(-1)[0]-.033)
  for(let i=0;i<a.samples.length;i++){
    const [at,x]=a.samples[i],[bt,y]=b.samples[i];assert.equal(at,bt);assert(x.root.distanceTo(y.root)<1e-6)
    if(at>=window+1e-8)comparable(x,y)
  }
  assert.equal(a.returns.length,b.returns.length)
  for(let i=0;i<a.returns.length;i++){
    const x=a.returns[i],y=b.returns[i];comparable(x,y)
    assert.equal(x.footprints,y.footprints,'R7 support footprints unchanged')
    assert(x.camera.distanceTo(y.camera)<1e-6&&dq(x.rotation,y.rotation)<1e-6&&Math.abs(x.fov-y.fov)<1e-6,'R7 framing unchanged')
  }
  const da=delta(a.source,a.samples[0][1]),db=delta(b.source,b.samples[0][1]);assert(db.jointDeg<da.jointDeg,'actual first posture is smoother')
  console.log(mode,wide?'wide':'first-person',wait?'waited 1.25s':'direct',JSON.stringify({firstBaseline:da,firstCarry:db,returnFrames:b.returns.length,contacts:b.contacts.length,allStateExact:true}))
}
for(const mode of ['challenge','all-cards']){const a=series(mode,false,0,true,true);await yieldBetweenCases();const b=series(mode,true,0,true,true);await yieldBetweenCases();assert.equal(a.result,b.result);assert.deepEqual(a.contacts,b.contacts);assert.deepEqual(a.beats,b.beats)}
for(const mode of ['challenge','all-cards']){
  const a=series(mode,false,0,true,false,true);await yieldBetweenCases();const b=series(mode,true,0,true,false,true);await yieldBetweenCases()
  assert.equal(a.result,b.result);assert.deepEqual(a.contacts,b.contacts);assert.deepEqual(a.beats,b.beats)
  assert.equal(a.returns.length,b.returns.length)
  a.returns.forEach((x,i)=>{const y=b.returns[i];comparable(x,y);assert.equal(x.footprints,y.footprints);assert(x.camera.distanceTo(y.camera)<1e-6&&dq(x.rotation,y.rotation)<1e-6&&Math.abs(x.fov-y.fov)<1e-6)})
  console.log(mode,'actual bow link/shot and low backstep fully resolved; no extra hit, hop or save')
}
// The newly shipped dedicated 蝶葬 film owns a separate visible rig. Even a
// legal preselected/manual neighbor cannot use its hidden field pose as a
// predecessor. Native rules and the individual #663 shadow numbers still run.
{
  const j=createJourney(world,buildMap(area),null,221,'all-cards');j.begin()
  const s=j.state;G.awardXP(s,1e7)
  assert(G.dispatch(s,{type:'armWeapon',family:'daggers'}).ok)
  assert(G.dispatch(s,{type:'katanaPreset',family:'daggers',key:'swarm'}).ok)
  assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']}).ok)
  const b=s.battle;b.enemies.forEach(e=>e.hp=e.maxhp=1e6);G.loadEnemy(s,0)
  Object.assign(b,{heat:95,heatCap:300,sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn});G.mirror.summon(s)
  b.draw.push(...b.hand.splice(0));const ids=['weapon_daggers','arts_swarm_10','weapon_daggers']
  for(const id of ids){const index=b.draw.findIndex(u=>G.katana.origin(s,u)===id);assert(index>=0);b.hand.push(b.draw.splice(index,1)[0])}
  let cut,frame=0,contacts=[],expected=[],centers=0,numberFrames=0;const startCarry=carryStarts
  const canonical=h=>[h.target,h.hit,h.shadow??null,h.hp,h.shield??0,h.violet??0]
  const hud=new Proxy({beat(c){if(c.kind==='strike'&&c.id===ids[1])cut=c},hit(h,p,pov,burial,center){
    if(h.type!=='damage'||h.target==='player')return
    contacts.push(canonical(h));if(burial||h.shadow){assert(center(h.target,new T.Vector3(),new T.Vector3()),'same actor owns the visible number anchor');centers++}
  },numberFrame(center){assert.equal(typeof center,'function');numberFrames++}},{get:(o,k)=>o[k]??noop})
  d.begin(hud,j);d.skip()
  for(const id of ids){
    const index=b.hand.findIndex(u=>G.katana.origin(s,u)===id),a={type:'play',index},manual={battle:b,turn:b.turn,wave:b.wave}
    assert(index>=0&&G.cardReason(s,index)==='',id+' native card stays legal')
    const r=j.dispatch(a);assert(r.ok,r.reason);expected.push(...r.events.filter(h=>h.type==='damage'&&h.target!=='player').map(canonical))
    d.run(r.events,a,manual)
    if(id===ids[1]){assert(cut?.loadingBurial,'actual dedicated film loading');await cut.loadingBurial;assert(cut.burial,'actual dedicated rig active')}
    for(let f=0;d.locked&&f<1800;f++)d.update(++frame/60,1/60)
    assert(!d.locked,'manual cinematic/ordinary hand releases exactly once')
  }
  assert.equal(carryStarts,startCarry,'never carry a hidden field pose into or out of the dedicated film')
  assert(centers>=10&&numberFrames>300,'new separate shadow contacts still resolve at real recipient marks')
  assert.deepEqual(contacts.map(x=>JSON.stringify(x)).sort(),expected.map(x=>JSON.stringify(x)).sort(),'exact original paid contacts, no additional settlement')
  d.close();j.suspend()
  console.log('Native 蝶葬 manual boundary: actual separate rig, no hidden-pose blend, all original paid/anchored contacts preserved.')
}
console.log('Native manual carry: both modes, immediate/late choice, Skip, switch to bow, exact contact/rules/save and R7 backstep parity.')
