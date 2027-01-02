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
// Films made ready during the fight. Files are asked for once, steps run only while the player is
// choosing, and nothing outlives the fight. A tap never does worse than loading on the spot.
{
  const {filmStock}=await import('./dist/film-stock.js'),{supply}=await import('./dist/film-files.js')
  const {Scene,Mesh,Camera,Vector4}=await import('./dist/vendor/three.js')
  const fetched=globalThis.fetch,nav=Object.getOwnPropertyDescriptor(globalThis,'navigator'),warn=console.warn
  const settle=async()=>{for(let i=0;i<12;i++)await new Promise(setImmediate)}
  async function open({gauge=50,status=200,save=false,tap}={}){
    const log=[],s={film:'tsubaki',gauge,tier:'lite',status,foe:{id:'mob_0_0',stage:0}}
    let lost=false,taken=0
    const program=name=>({name,usedTimes:1,destroy(){log.push('destroy '+name)}}),programs=[program('field')]
    const gl={isContextLost:()=>lost}
    const renderer={info:{programs},getContext:()=>gl,getRenderTarget:()=>null,
      getScissor:v=>v.set(0,0,9,9),getScissorTest:()=>false,setScissor(){},setScissorTest(){},
      initTexture(){log.push('upload')},compile(o){log.push('compile '+o.name);const p=program(o.name);p.usedTimes=0;programs.push(p)},render(o){log.push('draw '+(o.name||'film'))}}
    globalThis.fetch=async url=>{log.push('get '+String(url).split('/').pop());return new Response('x',{status:s.status})}
    Object.defineProperty(globalThis,'navigator',{value:{connection:{saveData:save}},configurable:true})
    const reel=async(id,lens,tier)=>{
      const asked=log.length,pack=await supply('./art/'+(id==='fujino'?'fujino-oath.bin':'thorns/Flurry.bin'),{})
      if(!pack.ok)throw Error('503')
      s.again=log.length>asked
      log.push('reel '+id+' '+tier)
      const scene=new Scene(),eye=new Camera()
      for(const n of ['sky','fire']){const m=new Mesh();m.name=n;scene.add(m)}
      return {lens,show:()=>lens.render(scene,eye),film:{dispose(){log.push('scrap '+id)}}}
    }
    const stock=filmStock({renderer,tier:()=>s.tier,wanted:()=>[s.film,s.gauge],target:()=>[s.foe,{}],reel,opponent:()=>({dispose(){this.dead=true}}),
      cast:id=>{let tier=null;return {get tier(){return tier},start:async()=>{log.push('actor '+id);tier=s.tier;return s.status===200},stop(){log.push('stop '+id)}}},
      film:async(id,level,r,hero,signal,foe,combat,reel)=>{taken++;reel.foe=foe;return {draw(){assert(reel.foe===foe&&!foe.dead,'drawn with its own, living target');reel.show();return true},dispose(){}}}})
    const idle=async(n=40)=>{for(let i=0;i<n;i++){stock.tick(1/30,true);await settle()}}
    const cast=async id=>{
      const hero=stock.cast(id)
      if(!await hero.start()){hero.stop();return false}
      const take=await stock.film(id,3,renderer,hero,new AbortController().signal,{},true)
      assert(take.draw(0));return {take,hero,end(){take.dispose();hero.stop()}}
    }
    return {stock,log,s,idle,cast,programs,lose:()=>{lost=true},taken:()=>taken,count:re=>log.filter(l=>re.test(l)).length}
  }
  const warnings=[]
  try{
    console.warn=text=>warnings.push(text)
    let k=await open({gauge:45});await k.idle()
    assert.deepEqual(k.log,[],'too early to spend the download')
    k.s.gauge=50
    for(let i=0;i<9;i++){k.stock.tick(1/30,false);await settle()}
    assert.deepEqual(k.log,[],'nothing starts during an attack')
    await k.idle(12);assert.equal(k.count(/^get /),3)
    const parsed=k.count(/^actor/);for(let i=0;i<9;i++){k.stock.tick(1/30,false);await settle()}
    assert.equal(k.count(/^actor/),parsed,'an arrived file waits for the next pause')
    await k.idle(80)
    assert(k.stock.state.ready&&!k.stock.state.busy)
    assert(!k.s.again,'the loader gets the file that is already here')
    assert.deepEqual(k.log.slice(3),['actor tsubaki','reel tsubaki lite','compile sky','compile fire','draw film','draw film'])
    assert(k.programs.slice(1).every(p=>p.usedTimes===1))
    for(const use of [1,2]){const {end}=await k.cast('tsubaki');end();assert.equal(k.count(/^(get|actor|reel|scrap|stop)/),5,'use '+use+' loads nothing')}
    k.s.gauge=0;await k.idle();assert(k.stock.state.ready,'kept for the next cast of this fight')
    k.s.foe={id:'mob_0_1',stage:0};const drawn=k.count(/^draw/);await k.idle(80);assert(k.count(/^draw/)>drawn,'another kind of enemy is rehearsed too')
    k.stock.clear();await settle()
    assert.equal(k.stock.state,null);assert.equal(k.count(/^scrap/),1);assert.equal(k.count(/^stop/),1)
    assert.deepEqual(k.programs.map(p=>p.name),['field'],'programs held for the fight are released')
    // A quality or partner change throws the old set away and prepares the new one.
    k=await open();await k.idle(80);k.s.tier='full';await k.idle(80)
    assert.equal(k.stock.state.tier,'full');assert.equal(k.count(/^scrap/),1)
    k.s.film='fujino';await k.idle(80);assert.equal(k.stock.state.id,'fujino');assert.equal(k.count(/^scrap/),2)
    k.s.film=undefined;await k.idle();assert.equal(k.stock.state,null,'a lord needs no film')
    k.stock.clear()
    // Data saver loads on the tap, then keeps it. The tap overtakes an unfinished preparation.
    k=await open({save:true});await k.idle();assert.deepEqual(k.log,[])
    ;(await k.cast('tsubaki')).end();assert.equal(k.count(/^reel/),1);(await k.cast('tsubaki')).end();assert.equal(k.count(/^reel/),1);k.stock.clear()
    k=await open();await k.idle(10);(await k.cast('tsubaki')).end();assert.equal(k.count(/^get/),3);assert.equal(k.count(/^reel/),1);k.stock.clear()
    for(let n=14;n<30;n++){ // a cast in the middle of a rehearsal, which then starts over
      k=await open();await k.idle(n);const {take,end}=await k.cast('tsubaki');await settle();assert(take.draw(1));end();k.s.gauge=0
      await k.idle(80);assert(k.stock.state.ready&&!k.stock.state.busy);assert.equal(k.count(/^reel/),1);assert(k.count(/^compile/)>=2);k.stock.clear()
    }
    // Offline or 503: one silent try, the tap reports it, and a later tap recovers.
    k=await open({status:503});await k.idle(80);assert.equal(k.stock.state,null);assert.equal(k.count(/^get/),3,'no hammering')
    assert.equal(await k.cast('tsubaki'),false);assert.equal(k.stock.state,null)
    k.s.status=200;(await k.cast('tsubaki')).end();k.stock.clear()
    k=await open();await k.idle(80);k.lose();await k.idle(2);assert.equal(k.stock.state,null);k.stock.clear()
    // Cards come first. A stand-in is linked and its textures go up; leaving disposes of it at any step.
    {
      const {debut}=await import('./dist/character-model.js'),{Texture}=await import('./dist/vendor/three.js')
      const shot=name=>{const root=new Mesh();root.name=name;root.material.map=new Texture({width:4,height:4});return {root,dispose(){k.log.push('strike '+name)}}}
      debut.link=async(root,pause)=>{k.log.push('link '+root.name);await pause();k.log.push('linked '+root.name)}
      try{
        k=await open();k.stock.deck([{build:async()=>shot('蝶葬')},{heavy:true,build:async()=>null},{build:async()=>shot('薄翼')}]);await k.idle(80)
        assert.deepEqual(k.log.slice(0,7),['link 蝶葬','linked 蝶葬','upload','link 薄翼','linked 薄翼','upload','get Tsubaki-Field.glb'])
        assert(k.stock.state.ready);k.stock.clear();await settle();assert.equal(k.count(/^strike/),2)
        for(const n of [9,10,11,12]){
          k=await open({gauge:0});k.stock.deck([{build:async()=>shot('蝶葬')}]);await k.idle(n);k.stock.clear();await settle()
          assert.equal(k.count(/^link /),k.count(/^strike/));const {length}=k.log;await k.idle();assert.equal(k.log.length,length,'nothing goes on after the fight')
        }
        k=await open({save:true});k.stock.deck([{heavy:true,build:async()=>{throw Error('downloaded')}}]);await k.idle();assert(k.stock.cards.over);k.stock.clear()
      }finally{debut.link=null}
    }
    // Leaving in the middle of the download or of the build leaves nothing behind.
    for(const n of [10,13,16]){k=await open();await k.idle(n);k.stock.clear();await settle();await k.idle(0);assert.equal(k.stock.state,null);assert.equal(k.count(/^reel/),k.count(/^scrap/));assert.deepEqual(k.programs.map(p=>p.name),['field'])}
    assert(!warnings.some(text=>/预热/.test(text)),'no rehearsal may fail')
  }finally{globalThis.fetch=fetched;console.warn=warn;nav?Object.defineProperty(globalThis,'navigator',nav):delete globalThis.navigator}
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
