// node check-fujino-guidance.mjs [--browser]
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {crossed,fujinoPost,wallDirections,wallTarget,wallGuide,knowsJuzo} from './dist/outer-wall-plan.js'
import {loadTestRules} from './load-test-rules.mjs'
import {beginWalk} from './check-wall.mjs'
import {altarPages,altarPageIndex} from './dist/altar-story.js'
import {Group,PerspectiveCamera,Vector3} from './dist/vendor/three.js'
import {juzo} from './dist/juzo.js'
import {fieldPostMeeting} from './dist/field-post-story.js'
const introCount=fieldPostMeeting.length

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney,saveSlot}=await import('./dist/rpg.js')
const {awakening,fujinoAdvice}=await import('./dist/awakening.js')
const world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const en=(en,zh)=>en,zh=(en,zh)=>zh,point=t=>({x:t.x,y:t.h,z:t.z})
// Build a real post-breach save: walk the live edges and let the campaign
// award the guard receipt, finish Fujino's dialogue and open the wall on impact.

// Drive the production portrait controller; only the DOM output is a small
// recorder. Navigation, page cues, dialogue choices and campaign saves are real.
function readPost(j,kind,t=zh){
  const fields=new Map(),controls=new Map()
  function element(key){
    if(!controls.has(key))controls.set(key,{dataset:{},textContent:'',focus(){},querySelector:s=>element(key+' '+s)})
    return controls.get(key)
  }
  const dialog={dataset:{},open:false,querySelector:element,showModal(){this.open=true},close(){this.open=false},
    toggleAttribute(k,on){if(on)fields.set(k,true);else fields.delete(k)}}
  const ends=[]
  const show=awakening(dialog,{trip:j,txt:t,release(){},endBarracks:s=>{ends.push(s);if(s==='gate')assert(j.finishBarracks('gate'))}})
  show.barracks(kind)
  const lines=[],atGate=j.state.roomExploration.gateTalk,met=!!j.state.worldState.flags.met_juzo_with_fujino
  while(dialog.open){
    const line=element('.storyText p').textContent,voice=element('.who strong').textContent
    assert(line&&voice&&!/系统行动|上下打量|stage direction/.test(line))
    if(kind!=='gate'){
      const art={重藏:'juzo',Juzo:'juzo',藤乃:'guide',Fujino:'guide',银绫:'yinling',Yinling:'yinling'}[voice]
      assert(art,'unknown post speaker '+voice)
      assert.equal(element('.postSpeaker').src,'./art/awakening/'+art+'.webp')
    }
    const scan=fields.has('data-post-scan'),party=fields.has('data-post-party')
    if(scan){assert(party);assert.equal(voice,t===zh?'重藏':'Juzo')}
    if(lines.length===5&&!met&&(kind==='listen'||kind==='breach')&&j.state.worldState.flags.fujino_companion){
      assert(scan);element('.prev').onclick()
      assert(!fields.has('data-post-scan'));element('.advance').onclick()
      assert.equal(element('.storyText p').textContent,line)
    }
    assert.equal(j.state.roomExploration.gateTalk,atGate,'text cannot operate the gate early')
    if(!met&&(kind==='listen'||kind==='breach'&&lines.length<introCount))assert(!j.state.worldState.flags.met_juzo_with_fujino,'finish only on final advance')
    lines.push({line,voice,scan});assert(lines.length<=introCount+3);element('.advance').onclick()
  }
  assert.deepEqual(ends,[kind]);return lines
}

function approachWinePostern(j,snapshot){
  const {map,state:s}=j,w=map.curtain,p={...beginWalk(j)}
  let time=0
  j.enter(p,0)
  function reach(goal){
    const way=wallDirections(map,goal)
    let at=map.at(p.x,p.z,p.y)
    assert(way.has(at),'no open route from '+at.id+' to '+goal.id)
    while(at!==goal){
      const next=way.get(at).to
      if(at.drop===next){
        assert.equal(j.interact().drop,next);Object.assign(p,point(next));assert(j.enter(p,0).ok)
      }else{
        // Stop at the actual collision/guard boundary; a fixed encounter can
        // hold the player here until contact resolves. Never jump to the next tile.
        for(let frame=0;Math.hypot(next.x-p.x,next.z-p.z)>.01;frame++){
          assert(frame<300,'blocked walking from '+at.id+' to '+next.id)
          const x=p.x,z=p.z,dx=next.x-x,dz=next.z-z,f=Math.min(1,.12/Math.hypot(dx,dz))
          map.walk(p,dx*f,dz*f,.29,j.guardBoundary);j.enter(p,0)
          if(!s.battle)j.walkRisk(p,0,Math.hypot(p.x-x,p.z-z))
          if(!s.battle)j.fieldContact(p,0,time)
          time+=.05
          if(s.battle){
            for(let turn=0;s.battle&&turn<180;turn++)assert(j.dispatch({type:'auto'}).ok)
            assert.equal(j.receipt?.outcome,'win','encounter in '+s.node);j.leave();j.enter(p,0)
          }
        }
      }
      at=map.at(p.x,p.z,p.y);assert.equal(at,next)
    }
  }
  function story(){
    for(let n=0;s.altarPromise&&!j.waitingPrayer;n++){
      assert(n<altarPages.length);assert(j.altarPage(altarPages[altarPageIndex(s.altarPromise.page)].step,1))
    }
  }
  reach(map.zones.get(1).cells.find(t=>t.cell===1));story();assert(j.waitingPrayer)
  reach(map.zones.get(0).cells[0]);assert.equal(j.interact().blessing?.crystals,2);story()
  assert(s.worldState.flags.fujino_companion)
  // Normal new game: the quest sign before meeting Juzo cannot refer to an old friend.
  assert.match(fujinoAdvice(zh,j)[1],/旧军邮站/);assert(!j.finishBarracks('listen'))
  const gateFirst=s.campaignMode==='challenge'
  function checkIntro(rows){
    assert.equal(rows.length,introCount);assert.match(rows[1].line,/宗介/);assert.match(rows[4].line,/重剑镇夜/)
    assert.equal(rows.filter(r=>r.scan).length,1);assert.match(rows[5].line,/九条.*正辰/)
    assert(rows.some(r=>r.line.includes('岩城叔叔')));assert.equal(rows[30].line,'银绫。……我叫银绫。')
    assert.deepEqual(rows.slice(31).map(r=>[r.voice,r.line]),[
      '银绫……嗯……','这名字……','嗯……','没听过。','好了好了，该干啥干啥去！','别妨碍我找人！'
    ].map(line=>['重藏',line]))
    assert(s.worldState.flags.met_juzo_with_fujino);assert(!j.finishBarracks('listen'),'no second award')
  }
  if(!gateFirst){
    reach(w.breach.trigger);assert.equal(j.interact().talk,'listen');assert.equal(j.prompt(),'与墙边的人交谈')
    checkIntro(readPost(j,'listen'))
    assert.match(j.prompt(),/重藏/);assert.equal(j.interact().talk,'listen')
    const again=readPost(j,'listen',en);assert.equal(again.length,1);assert.match(again[0].line,/winch/i);assert(!again[0].scan)
    j.save(p,0);snapshot()
  }
  reach(w.winch.trigger);assert(j.interact().cut&&w.winch.open)
  reach(w.outer.back);assert(j.clearedBoss(map.zones.get(5).bossTile))
  assert.equal(j.interact().talk,'gate');const gate=readPost(j,'gate')
  if(gateFirst){
    assert.equal(gate.length,1);assert(!s.worldState.flags.met_juzo_with_fujino)
    assert.match(fujinoAdvice(zh,j)[1],/旧军邮站/);assert.doesNotMatch(fujinoAdvice(zh,j)[1],/重藏|刚才/)
  }else{
    assert.equal(gate.length,6);assert(gate.some(r=>r.line.includes('踩我剑上'))&&gate.at(-1).line.includes('刚才遇到'))
  }
  const signAt=(id,t)=>wallGuide(w,id,false,s.roomExploration.gateTalk,t,knowsJuzo(s))
  for(const id of [5,637])for(const lang of [en,zh]){
    const hint=signAt(id,lang)
    assert.equal(/重藏|Juzo/.test(hint),!gateFirst)
    if(gateFirst)assert.match(hint,/Field Post|cracked wall|旧军邮站|裂墙/)
  }
  const risk=structuredClone(s.roomExploration.fieldRisk)
  reach(w.breach.trigger);assert.deepEqual(s.roomExploration.fieldRisk,risk,'safe return to Juzo')
  assert.equal(j.prompt(),gateFirst?'与墙边的人交谈':'告诉重藏城门的事')
  if(gateFirst){j.save(p,0);snapshot()}
  assert.equal(j.interact().talk,'breach');const breach=readPost(j,'breach')
  if(gateFirst){assert.equal(breach.length,introCount+3);checkIntro(breach.slice(0,introCount))}else assert.equal(breach.length,3)
  assert.match(breach.at(-1).line,/弩炮/);assert(!w.breach.open)
  const cues=[],shot=juzo(new Group(),w.breach).volley(j,cue=>cues.push(cue),true)
  for(let tick=1;tick<=661;tick++){
    const ended=shot(.01)
    if(tick===431)assert(!w.breach.open,'the wall is solid before impact')
    if(tick===434)assert(w.breach.open,'impact opened the wall')
    if(tick===661)assert(ended,'the cutscene ended before the walk continues')
  }
  assert.deepEqual(cues,['release','critical'])
  reach(w.breach.edge.other);reach(w.jump.to);reach(w.postern.trigger)
}
// The from-scratch production wall map includes room 641 on the far side
// of the Field Post. Projected head coordinates alone missed that solid wall.
function checkFieldPostSightlines(map){
  const post=map.curtain.breach.trigger,stage=juzo(new Group(),map.curtain.breach)
  for(const aspect of [844/390,2048/921,16/9]){
    const eye=new PerspectiveCamera(30,aspect,.12,2600)
    const heads=[[-1.28,-.74],[2.32,-1.52]].map(([x,z])=>new Vector3(post.x+x,1.63,post.z+z))
    for(const [wide,party] of [[false,false],[true,false],[true,true]]){
      stage.frame(eye,null,wide,party)
      assert.equal(map.at(eye.position.x,eye.position.z,0)?.id,637,'camera crossed into dead-letter room')
      for(const head of party?heads:[heads[0]]){
        const ndc=head.clone().project(eye)
        assert(Math.abs(ndc.x)<.92&&Math.abs(ndc.y)<.82&&ndc.z>0&&ndc.z<1,'head outside composition')
        for(let i=0;i<=32;i++){
          const p=eye.position.clone().lerp(head,i/32)
          assert(map.clear(p.x,p.z,.10,p.y,0),'staged sightline passes through a mapped wall')
        }
      }
    }
  }
}
function checkRoute(mode){
  const saved=new Map(),key=saveSlot(mode),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
  const load=()=>createJourney(world,buildMap(layout),storage,221,mode)
  const j=load(),{map,state:s}=j,w=map.curtain,gate=w.outer.back,a=j.area(1),entry=a.ports.find(p=>p.room===68)
  checkFieldPostSightlines(map)
  const visit=t=>assert(j.enter(point(t),0)?.ok)
  const back=()=>assert(j.travel(0,point(gate),0).ok)
  const cross=(port,to)=>{assert(j.passage()===port,'outbound passage');assert(j.travel(port.to,point(to.cell),to.yaw+Math.PI).ok);assert(j.passage()===to,'matching return passage')}
  const sign=(trip,reCN,reEN)=>{assert.match(fujinoAdvice(zh,trip)[1],reCN);assert.match(fujinoAdvice(en,trip)[1],reEN)}
  j.begin()
  // A pristine chapel Continue also exercises the other NPC location in the browser.
  const chapel=saved.get(key)
  let atPost;approachWinePostern(j,()=>{atPost=saved.get(key)})
  if(mode==='challenge'){
    assert(!j.interact().ok&&!w.postern.open&&!j.passage())
    assert.match(j.travelReason(1,point(entry.cell)),/绯月/)
    // Stage the final hit only. The real victory/receipt must unlock the passage;
    // never inject a chapter-clear flag to make the route possible.
    visit(map.zones.get(43).bossTile);assert(j.interact().ok&&s.battle)
    for(const e of s.battle.enemies)e.hp=1
    s.battle.hp=1
    for(let i=0;s.battle&&i<24;i++)assert(j.dispatch({type:'auto'}).ok)
    assert.equal(j.receipt?.outcome,'win');j.leave();assert(s.chapterOneCleared)
    visit(w.postern.trigger)
  }
  assert(j.interact().ok&&w.postern.open)
  const door=map.ports.find(p=>p.cell===w.postern.trigger)
  cross(door,entry)
  assert.equal(s.node,68);assert(s.roomExploration.outerWall&crossed)
  // Under the bridge, the freight stairs reach Bridle Court; its southern
  // exit leads through Washing Spring and Eagle Passage without a shield gate.
  const bridle=a.zones.get(70).center,rider=a.zones.get(44).center
  assert(wallDirections(a,bridle).has(entry.cell))
  const path=wallDirections(a,rider),rooms=[]
  for(let t=bridle;t;t=path.get(t)?.to)if(rooms.at(-1)!==t.id)rooms.push(t.id)
  assert.deepEqual(rooms,[70,53,38,44]);assert(bridle.z<rider.z)
  cross(entry,door);assert.equal(s.node,534)
  back();assert(fujinoPost(map,s)===gate,'Fujino at the visited outer gate');assert(!w.gate.open&&!w.clock.open&&!s.bosses['1:44'])
  function secret(trip){
    const {map:m,state}=trip,at=fujinoPost(m,state),goal=m.curtain.postern.trigger
    assert.equal(at.id,5);assert(wallTarget(m,state,at)===goal,'compass should lead back to the open wine postern');assert(wallDirections(m,goal).has(at))
    sign(trip,/运酒暗门.*系缰中庭.*南/,/postern.*Bridle Court.*south/i)
  }
  const raw=saved.get(key);secret(j);assert.equal(saved.get(key),raw)
  const resumed=load();assert(resumed.saved);resumed.begin();secret(resumed)
  assert(resumed.state.worldState.flags.met_juzo_with_fujino,'remember the introduction on Continue')
  // Unbarring the front gate from the Avenue does not unlock the astrologers'
  // front door. It is usable from its own landing, not from Fujino's post.
  visit(w.postern.trigger);cross(door,entry)
  const front=a.ports.find(p=>p.room===0&&p.to===0);visit(front.cell);assert(j.interact().ok&&w.gate.open)
  cross(front,map.ports.find(p=>p.cell===w.gate.trigger))
  assert(wallTarget(map,s,w.gate.trigger)===w.gate.trigger,'front entrance is usable from its landing');back();secret(j)
  visit(w.clock.trigger);assert(j.interact().ok&&w.clock.open);back()
  assert(wallDirections(map,w.gate.trigger).has(gate));assert(wallTarget(map,s,gate)===w.gate.trigger,'front entrance is now reachable from Fujino')
  sign(j,/西营或东院.*往北/,/west camp or east court.*north/i)
  const before=saved.get(key)
  // Advice after the Rider's defeat still points to the chapel, not back to the boss.
  sign({...j,state:{...s,bosses:{...s.bosses,'1:44':true}}},/礼拜堂/,/Chapel Doors/i)
  assert.equal(saved.get(key),before)
  return {mode,key,gate:raw,chapel,atPost}
}
function continuePost({mode,key,atPost}){
  // A real Continue at the post: before the introduction, the late route
  // shouldn't reveal a name. Afterwards, replaying the interaction is brief.
  const saves=new Map([[key,atPost]]),storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
  const j=createJourney(world,buildMap(layout),storage,221,mode);assert(j.saved);const pos=j.begin();assert(j.enter(pos,0).ok)
  const s=j.state,w=j.map.curtain,met=mode==='all-cards',scene=met?'listen':'breach'
  assert.equal(!!s.worldState.flags.met_juzo_with_fujino,met);assert.equal(knowsJuzo(s),met)
  assert.equal(j.barracksTalk,scene);assert.equal(/重藏/.test(j.prompt()),met)
  if(!met)assert.doesNotMatch(wallGuide(w,637,false,true,zh,knowsJuzo(s)),/重藏/)
  const rows=readPost(j,scene,en)
  if(met){assert.equal(rows.length,1);assert.match(rows[0].line,/winch/i)}
  else{
    assert.equal(rows.length,introCount+3);assert.match(rows[1].line,/Sosuke/);assert.match(rows[30].line,/My name is Yinling/);assert.match(rows[introCount-1].line,/finding him/)
    assert(knowsJuzo(s));assert.equal(readPost(j,'breach',en).length,3)
  }
  assert(!w.breach.open);j.suspend()
}
const cases=['all-cards','challenge'].map(checkRoute)
cases.forEach(continuePost)
console.log('Fujino: both modes, paired wine postern, south to the Rider, reachable front gate, Continue and chapter lock passed.')
if(process.argv.includes('--browser')||process.argv.includes('--post-browser'))await (await import('./check-fujino-guidance-browser.mjs')).checkBrowser(cases)
