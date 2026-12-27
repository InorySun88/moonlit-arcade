import './check-story-actions.mjs'
// node check-fujino-guidance.mjs [--browser]
import assert from 'node:assert/strict'
import {checkRoyalCircuitCampaign} from './check-royal-floor-circuits.mjs'
import {createHash} from 'node:crypto'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import {buildMap} from './dist/area.js'
import {mainRoad} from './dist/avenue-map.js'
import {crossed,fujinoPost,wallDirections,wallTarget,wallGuide,knowsJuzo} from './dist/outer-wall-plan.js'
import {loadTestRules} from './load-test-rules.mjs'
import {beginWalk} from './check-wall.mjs'
import {altarPages,altarPageIndex} from './dist/altar-story.js'
import {AnimationClip,BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,Vector3} from './dist/vendor/three.js'
import {juzo} from './dist/juzo.js'
import {fieldPostMeeting,returnToPost,volleyCaption} from './dist/field-post-story.js'
const introCount=fieldPostMeeting.length,returnCount=17
const manuscriptHash=lines=>createHash('sha256').update(lines.map(r=>r.voice+'：'+r.line).join('\n')).digest('hex')
// Pinned to the saved Chinese manuscripts, including Inory’s Fujino speaker
// correction on the recognition line. Independent of the runtime arrays.
const gateHash='f03803e8b50af46dac7e7846d1256da2020e04089e7f4d17b2387f13533361dd',
  returnHash='57169c366bf5b583b359508e026ca5e869107c11d609796bc34e6e3c20632844',
  afterHash='63c4c48c286149b09571a7c77c91eb6676e171ed8b1de4e341570ff0bc440cf6',
  recoveryHash='4198c63ff4e88274242b88d6012416035819023d361237f2e403ba299e263f4d',tokenHash='12142c074b2bdbb78b914c4100b5c0fdcee1976c1cdf7a2c8cd651b56a82edea'
assert.equal(returnToPost.length,returnCount)

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney,saveSlot}=await import('./dist/rpg.js')
const {awakening,fujinoAdvice}=await import('./dist/awakening.js')
const {cues:combatCues}=await import('./dist/duel.js')
const {storyPortrait,portraitLines,standingPortrait}=await import('./dist/story-portraits.js')
const world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
const en=(en,zh)=>en,zh=(en,zh)=>zh,point=t=>({x:t.x,y:t.h,z:t.z})
// Build a real post-breach save: walk the live edges and let the campaign
// award the guard receipt, finish Fujino's dialogue and open the wall on impact.

// Both halves of the altar chapter run through the actual portrait controller.
// The route calls this only after walking/fighting, then after a real prayer.
function readAltar(j){
  const controls=new Map()
  function element(key){
    if(!controls.has(key))controls.set(key,{dataset:{},textContent:'',focus(){},querySelector:s=>element(key+' '+s)})
    return controls.get(key)
  }
  const dialog={dataset:{},open:false,querySelector:element,showModal(){this.open=true},close(){this.open=false},toggleAttribute(){}}
  const steps=[],first=altarPageIndex(j.state.altarPromise.page)
  let finishClip
  const show=awakening(dialog,{trip:j,txt:zh,release(){},lookAtAltar(){},guideToAltar(){},
    playAction:(cue,done)=>{assert.deepEqual(cue,{actor:'yinling',clip:'Glimpse'});finishClip=done}})
  show.altar(first?'魂晶 +2':'')
  while(dialog.open){
    const i=altarPageIndex(j.state.altarPromise.page),page=altarPages[i]
    assert.equal(dialog.dataset.speaker,page.voice)
    assert.equal(element('.storyText p').textContent,page.line[0])
    const system={prayer:'提示',join:'队伍'}[page.voice]
    assert.equal(element('.who strong').textContent,system?'':page.voice==='yinling'?'银绫':'藤乃')
    assert.equal(element('.storyKind').textContent,system||'')
    assert.equal(element('.storyNotice').textContent,first&&i===first?'魂晶 +2':'')
    assert.equal(element('.who').hidden,!!system)
    assert.equal(element('.storyCount').textContent,String(i+1).padStart(2,'0')+'  /  23')
    assert.equal(element('.fujino').src,'./art/awakening/'+(page.voice==='join'?'welcome':'guide')+'.webp')
    assert.equal(element('.yinling').src,'./art/awakening/yinling.webp')
    if(page.step>=4&&page.step<=7)assert.equal(dialog.dataset.shot,'votive')
    if(i===14){
      element('.prev').onclick();assert.equal(element('.storyCount').textContent,'14  /  23')
      element('.advance').onclick();assert.equal(element('.storyText p').textContent,page.line[0])
      assert.equal(element('.fujino').src,'./art/awakening/guide.webp')
    }
    steps.push(i);assert(steps.length<=23)
    if(i===0){
      // Opt in on a different script for this test only; don't rewrite the manuscript.
      const target=altarPages[1]
      try{
        target.actions=[{actor:'yinling',clip:'Glimpse'}]
        element('.advance').onclick();assert(finishClip)
        assert.equal(j.state.altarPromise.page,target.step)
        element('.advance').onclick();element('.prev').onclick()
        assert.equal(j.state.altarPromise.page,target.step)
        element('.skip').onclick();finishClip() // late signal never advances a second time
        assert.equal(dialog.dataset.sceneAction,undefined)
        assert.equal(element('.storyText p').textContent,target.line[0])
      }finally{delete target.actions}
    }else element('.advance').onclick()
  }
  assert.deepEqual(steps,Array.from({length:first===0?6:17},(_,k)=>first+k))
}
// Drive the production portrait controller; only the DOM output is a small
// recorder. Navigation, page cues, dialogue choices and campaign saves are real.
function readPost(j,kind,t=zh,onDeparture=()=>{}){
  const fields=new Map(),controls=new Map()
  function element(key){
    if(!controls.has(key))controls.set(key,{dataset:{},textContent:'',focus(){},querySelector:s=>element(key+' '+s)})
    return controls.get(key)
  }
  const dialog={dataset:{},open:false,querySelector:element,showModal(){this.open=true},close(){this.open=false},
    toggleAttribute(k,on){if(on)fields.set(k,true);else fields.delete(k)}}
  const ends=[],sounds=[];let finishExit
  const show=awakening(dialog,{trip:j,txt:t,release(){},playAction:(cue,done)=>{assert.deepEqual(cue,{actor:'juzo',action:'leave'});finishExit=done},effect:cue=>sounds.push(cue),endBarracks:s=>{
    ends.push(s)
    if(s==='breach')assert(j.finishBarracks('volley'))
    if(['gate','after','recovery','token'].includes(s))assert(j.finishBarracks(s))
  }})
  show.barracks(kind)
  const lines=[],atGate=j.state.roomExploration.gateTalk,heard=j.state.roomExploration.heardGatePursuit,met=!!j.state.worldState.flags.met_juzo_with_fujino
  while(dialog.open){
    const line=element('.storyText p').textContent,voice=element('.who strong').textContent
    // Check the complete speaker rail. Never put an author cue in the line,
    // the status receipt, or the accessible story UI, even on a resumed page.
    assert.equal(element('.who span').textContent,'')
    assert.equal(element('.storyNotice').textContent,dialog.dataset.speaker==='help'?t('Assist token received: Fujino.','获得助战令：藤乃。'):'')
    if(dialog.dataset.sceneAction!==undefined){
      assert.equal(kind,'recovery');assert(finishExit)
      assert.equal(j.state.roomExploration.fieldPostPage,18,'destination committed before the action')
      onDeparture() // The previous content remains inert and obscured until the rig finishes.
      element('.advance').onclick();element('.prev').onclick();assert.notEqual(dialog.dataset.sceneAction,undefined)
      const done=finishExit;finishExit=null;done()
      assert.equal(dialog.dataset.speaker,'fujino');assert.equal(element('.storyText p').textContent,'我们也进去调查吧。')
      continue
    }
    const help=dialog.dataset.speaker==='help'
    assert.equal(element('.who').hidden,help)
    if(help)assert.equal(voice,'')
    assert.equal(element('.storyKind').textContent,help?t('Assist guide','助战说明'):'')
    assert(line&&(help||voice)&&!/系统行动|上下打量|演出提示|弩炮演出|stage direction/.test(line))
    if(kind==='gate'&&line==='哦哦哦！真不愧是小凝！'){
      assert.equal(voice,'藤乃');assert.equal(dialog.dataset.speaker,'fujino')
      assert.equal(element('.fujino').src,'./art/awakening/guide.webp');assert(!element('.gateGuest').src)
    }
    if(kind!=='gate'&&dialog.dataset.speaker!=='help'){
      const who={重藏:'juzo',Juzo:'juzo',藤乃:'fujino',Fujino:'fujino',银绫:'yinling',Yinling:'yinling'}[voice]
      assert(who,'unknown post speaker '+voice)
      if(!fields.has('data-post-away'))assert.equal(element('.postSpeaker').src,'./art/awakening/juzo-standing.webp','Juzo never changes sides')
      const withFujino=fields.has('data-post-with-fujino')
      if(who==='fujino')assert(withFujino,'Fujino must be present on her lines')
      const pose=line===t('What’s back there?','这后面是哪里？')?'fujino-point':
        line===t('Let’s go inside and have a look, too.','我们也进去调查吧。')?'fujino-shrug':'guide'
      const hero=line===t('…My head… I can’t remember…!','……头……想不起来……！')?'yinling-pain':'yinling'
      if(who==='yinling'||fields.has('data-post-away'))assert.equal(element('.yinling').src,'./art/awakening/'+hero+'.webp')
      if(withFujino)assert.equal(element('.fujino').src,'./art/awakening/'+pose+'.webp')
      if(pose!=='guide'||hero!=='yinling')assert(existsSync(new URL('dist/art/awakening/'+(who==='yinling'?hero:pose)+'.webp',import.meta.url)))
      if(!met&&j.state.worldState.flags.fujino_companion&&(kind==='listen'||kind==='breach')&&lines.length<introCount){
        assert.equal(withFujino,lines.length>=2,'fujino enters on her first line (page 3)')
        if(lines.length===1)assert.equal(element('.fujino').src,'./art/awakening/guide.webp','next pose preloaded, but party flag remains false')
        if(lines.length===19||lines.length===29)assert.equal(element('.yinling').src,'./art/awakening/yinling.webp','preload the right slot before Yinling speaks')
      }
      if(!j.state.worldState.flags.fujino_companion&&who!=='fujino')assert(!withFujino,'no spurious companion in solo route')
    }
    if(kind==='recovery'&&fields.has('data-post-away'))assert.equal(j.prompt(),'与藤乃交谈','a departed NPC must not remain the interaction target')
    const scan=fields.has('data-post-scan'),party=fields.has('data-post-party')
    if(scan){assert(party);assert.equal(voice,t===zh?'重藏':'Juzo')}
    if(lines.length===5&&!met&&(kind==='listen'||kind==='breach')&&j.state.worldState.flags.fujino_companion){
      assert(scan);element('.prev').onclick()
      assert(!fields.has('data-post-scan'));element('.advance').onclick()
      assert.equal(element('.storyText p').textContent,line)
    }
    assert.equal(j.state.roomExploration.gateTalk,atGate,'text cannot operate the gate early')
    assert.equal(j.state.roomExploration.heardGatePursuit,heard,'only a completed gate scene grants the clue')
    if(!met&&(kind==='listen'||kind==='breach'&&lines.length<introCount))assert(!j.state.worldState.flags.met_juzo_with_fujino,'finish only on final advance')
    const sigh=fields.has('data-gate-sigh')
    // Back/Next must restore the same reaction and portrait, without replaying the sound.
    if(kind==='gate'&&(sigh||line==='哦哦哦！真不愧是小凝！'||sounds.length===1&&lines.length===5)){
      const speaker=dialog.dataset.speaker
      element('.prev').onclick();element('.advance').onclick()
      assert.equal(dialog.dataset.speaker,speaker);assert.equal(element('.storyText p').textContent,line)
      assert.equal(fields.has('data-gate-sigh'),sigh)
    }
    lines.push({line,voice,scan,sigh});assert(lines.length<=introCount+returnCount);element('.advance').onclick()
  }
  assert.deepEqual(ends,[kind])
  if(kind==='gate')assert.deepEqual(sounds,lines.some(r=>r.sigh)?['gatePursuit','gateSigh']:['gatePursuit'])
  else assert.deepEqual(sounds,[])
  return lines
}

// The post-first route permits asking again both before and after opening
// the winch, until the party hears the pursuit at the outer gate.
function postTrial(j){
  const A=G.partyAssists,s=j.state,b=s.battle
  assert.equal(A.active(s).id,'juzo');assert.equal(A.value(b),A.MAX)
  assert(!A.roster(s).some(p=>p.id==='juzo'||p.id==='fujino'))
  const owner=()=>JSON.stringify([b.hand,b.draw,b.discard,b.excluded,b.turn,b.heat,b.comboHits,b.scale,b.cardsPlayed,s.assistChoice,s.assistBuilds])
  const before=owner()
  for(const a of [{type:'auto'},{type:'endTurn'},{type:'play',index:0},{type:'potion'},
    {type:'partyAssist',id:'fujino'},{type:'assistConfig',id:'juzo'}])assert(!j.dispatch(a).ok,a.type)
  assert.equal(owner(),before)
  assert(G.cardReason(s,0));const res=j.dispatch({type:'partyAssist',id:'juzo'});assert(res.ok,res.reason)
  const shots=res.events.filter(e=>e.type==='card-start'&&e.assist==='juzo');assert.equal(shots.length,1)
  const clip=combatCues(res.events,{type:'partyAssist'},false).find(c=>c.assistant==='juzo')
  assert(clip&&clip.ranged&&clip.kind==='assist');assert.equal(clip.id,'field_post_cover');assert.equal(clip.hits.length,1)
  assert.equal(A.value(b),0);assert.equal(owner(),before)
  assert(!j.dispatch({type:'partyAssist',id:'juzo'}).ok);assert.equal(b.fieldPostAssist,'used')
}
function clearAmbush(j,snapshot=()=>{}){
  const s=j.state,b=s.battle,initial=s.metrics.kills
  assert(b.encounterContext?.fieldPostAmbush)
  assert.deepEqual([b.enemies.length,...b.waves.map(w=>w.length)],[2,3,4])
  snapshot('trial');postTrial(j);snapshot('spentTrial')
  for(let n=0;s.battle&&n<100;n++)assert(j.dispatch({type:'auto'}).ok)
  assert.equal(j.receipt?.outcome,'win');assert.equal(s.metrics.kills,initial+9)
  assert(!j.finishBarracks('after'),'a full clear cannot start a second ambush')
  snapshot('victory')
  assert(!j.barracksTalk,'leave the real reward screen first')
  const place=j.leave();j.enter(place,place.yaw)
  assert.equal(j.barracksTalk,'recovery')
  const post=readPost(j,'recovery',zh,()=>snapshot('departure'));assert.equal(manuscriptHash(post),recoveryHash)
  assert.equal(post.at(-1).line,'城里……有你在意的人，不是吗？')
  assert(s.worldState.flags.field_post_juzo_departed)
  assert(!G.partyAssists.active(s));assert(!G.partyAssists.roster(s).length)
  assert.equal(j.barracksTalk,'token')
  const aid=readPost(j,'token');assert.equal(manuscriptHash(aid.slice(0,2)),tokenHash)
  assert.equal(aid[2].voice,'');assert(s.worldState.flags.fujino_assist_token)
  assert(!j.barracksTalk);assert(!j.finishBarracks('token'));assert.equal(s.metrics.kills,initial+9)
  assert.deepEqual(G.partyAssists.roster(s).map(p=>p.id),['fujino']);snapshot('assistReady')
}
function checkJuzoRepeat(j,t){
  assert(!j.state.roomExploration.heardGatePursuit)
  assert.equal(j.interact().talk,'listen')
  assert.deepEqual(readPost(j,'listen',t),[{
    voice:t('Juzo','重藏'),line:t('Let me get on with finding him!','别妨碍我找人！'),scan:false,sigh:false
  }])
}

function readGrille(j,kind){
  const fields=new Map(),get=k=>{
    if(!fields.has(k))fields.set(k,{dataset:{},textContent:'',focus(){},querySelector:s=>get(k+' '+s)})
    return fields.get(k)
  }
  for(const t of [zh,en]){
    const dialog={dataset:{},open:false,showModal(){this.open=true},close(){this.open=false},querySelector:get}
    const ui=awakening(dialog,{trip:j,txt:t,release(){}})
    ui.grilleHint(kind)
    assert(dialog.open);assert.equal(dialog.dataset.shot,'grille');assert.equal(dialog.dataset.speaker,'yinling')
    assert.equal(get('.who strong').textContent,t('Yinling','银绫'))
    assert.equal(get('.yinling').src,'./art/awakening/yinling.webp');assert(!get('.fujino').src)
    assert.equal(get('.storyText p').textContent,kind==='grille'?
      t('The iron gate is shut… There must be a mechanism nearby that opens it.','铁门关着……这附近应该有能打开它的机关吧？'):
      t('There’s a mechanism here. What happens if I move it?','这里有个机关。动一下，会发生什么呢？'))
    get('.advance').onclick();assert(!dialog.open);assert(!j.map.curtain.winch.open)
  }
}
function walkFrom(j,start){
  const {map,state:s}=j,p={...start},discoveries=[]
  function step(dx,dz){
    map.walk(p,dx,dz,.29,j.guardBoundary)
    const res=j.enter(p,0)
    if(res?.grilleHint)discoveries.push(res.grilleHint)
  }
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
          step(dx*f,dz*f)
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
  return {p,reach,step,discoveries}
}

function approachWinePostern(j,snapshot){
  const {map,state:s}=j,w=map.curtain,{p,reach,step,discoveries}=walkFrom(j,beginWalk(j))
  const signAt=(id,t)=>wallGuide(w,id,false,s.roomExploration.gateTalk,t,knowsJuzo(s))
  // The line under the menu speaks the player's language in every room; the two belfries and ladders use their own names.
  const named=new Set([...w.mirrors.flatMap(g=>[g.door,g.door+1]),...w.ladders.map(g=>g.foot.id)])
  function readSigns(stage){
    for(const z of map.zones.values())if(!named.has(z.id)){
      const line=signAt(z.id,en)
      assert.equal(!!line,!!signAt(z.id,zh))
      assert.doesNotMatch(line||'',/[\u3000-\u9fff]/,stage+' '+z.id+' '+z.en)
    }
  }
  readSigns('start')
  assert.equal(fujinoPost(map,s),map.zones.get(0).cells[0]);assert(!j.canPartyTalk)
  function story(){if(s.altarPromise&&!j.waitingPrayer)readAltar(j)}
  reach(map.zones.get(1).cells.find(t=>t.cell===1));story();assert(j.waitingPrayer)
  reach(map.zones.get(0).cells[0]);assert.equal(j.interact().blessing?.crystals,2);story()
  assert(s.worldState.flags.fujino_companion);assert(j.canPartyTalk)
  assert.equal(fujinoPost(map,s),w.outer.back,'companion no longer waits in the birth chapel')
  assert(!s.worldState.flags.fujino_assist_token,'optional chat is not a combat unlock')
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
  // This grid is also the only through-route to the mechanism: passing its
  // centre is not inspecting the east aperture. Only a real approach counts.
  const edge=w.winch.exit
  assert.deepEqual([edge.cell.id,edge.cell.cell,w.winch.trigger.id,w.winch.trigger.cell],[18,2,642,1])
  reach(edge.cell);assert.deepEqual(discoveries,[])
  assert(mainRoad(map).has(637)&&!mainRoad(map).has(642),'gold road reaches the Field Post without revealing the winch')
  if(!gateFirst){
    for(let n=0;n<16;n++)step(.1,0)
    assert.deepEqual(discoveries,[]);j.save(p,Math.PI/2);snapshot('beforeGrille')
    for(let n=0;n<19;n++)step(.1,0)
    assert.deepEqual(discoveries,['grille']);readGrille(j,'grille')
    j.save(p,Math.PI/2);snapshot('afterHint')
    assert(!j.interact().cut&&!w.winch.open)
    for(let n=0;n<35;n++)step(-.1,0)
    for(let n=0;n<35;n++)step(.1,0)
    assert.deepEqual(discoveries,['grille'],'reapproach must not replay')
    for(let n=0;n<35;n++)step(-.1,0)
    reach(w.breach.trigger);assert.equal(j.interact().talk,'listen');assert.equal(j.prompt(),'与墙边的人交谈')
    checkIntro(readPost(j,'listen'))
    assert.match(j.prompt(),/重藏/);assert(!w.winch.open);checkJuzoRepeat(j,zh)
    j.save(p,0);snapshot()
  }
  // Walk to the last legal approach cell. Capture a real position just shy
  // of the boundary facing the wheel, for the browser's trusted forward input.
  const mechanism=w.winch.trigger,route=wallDirections(map,mechanism)
  let last=map.at(p.x,p.z,p.y)
  while(route.get(last)?.to!==mechanism){last=route.get(last)?.to;assert(last)}
  reach(last)
  const dx=mechanism.x-last.x,dz=mechanism.z-last.z,len=Math.hypot(dx,dz),yaw=Math.atan2(dx,-dz)
  for(let i=0;i<30;i++)step(dx/len*.1,dz/len*.1)
  assert.equal(map.at(p.x,p.z,p.y),last)
  j.save(p,yaw);snapshot('beforeMechanism')
  reach(mechanism)
  assert.deepEqual(discoveries,[gateFirst?'mechanism':'grille'])
  if(gateFirst){readGrille(j,'mechanism');j.save(p,0);snapshot('afterHint')}
  assert.equal(wallTarget(map,s),null);for(const t of [zh,en])assert.doesNotMatch(fujinoAdvice(t,j).join(' '),/擂鼓|绞盘|西走|Drum|winch/i)
  assert.equal(j.prompt(),'扳动机关');assert(!w.winch.open)
  const opened=j.interact()
  assert(opened.cut&&w.winch.open);assert.deepEqual(opened.event,{text:'某处的门开了。',en:'Somewhere, a gate opened.'})
  assert(!j.interact().cut,'no repeat opened notice')
  j.save(p,0);snapshot('afterOpen')
  reach(edge.cell);for(let n=0;n<26;n++)step(.1,0)
  assert.deepEqual(discoveries,[gateFirst?'mechanism':'grille'],'no closed-door prompt after opening')
  for(let n=0;n<26;n++)step(-.1,0)
  readSigns('winch')
  reach(w.outer.back);assert(j.clearedBoss(map.zones.get(5).bossTile))
  j.save(p,0);snapshot('gate')
  assert.equal(fujinoPost(map,s),w.outer.back,'keep her until the real closed-gate meeting')
  assert(j.canPartyTalk);assert(!s.roomExploration.heardGatePursuit)
  assert.equal(j.interact().talk,'gate');const gate=readPost(j,'gate')
  assert.equal(fujinoPost(map,s),null);assert(j.canPartyTalk)

  assert.deepEqual(gate.slice(5,8).map(r=>r.voice),['不明身份','不明身份','不明身份'])
  assert.match(gate[7].line,/宗介/);assert.notEqual(j.barracksTalk,'gate','completed gate cannot repeat')
  assert(s.roomExploration.heardGatePursuit,'the party heard the shout in this game')
  if(gateFirst){
    assert.equal(gate.length,8);assert(!s.worldState.flags.met_juzo_with_fujino)
    assert(!gate.some(r=>/岩城|刚才遇到|小凝/.test(r.line)))
    assert.match(fujinoAdvice(zh,j)[1],/旧军邮站/);assert.doesNotMatch(fujinoAdvice(zh,j)[1],/重藏|刚才/)
  }else{
    assert.equal(gate.length,17);assert.equal(manuscriptHash(gate.slice(1)),gateHash)
    assert.deepEqual(fujinoAdvice(zh,j),['回去找重藏','快去找大叔吧！'])
    assert.deepEqual(fujinoAdvice(en,j),['Back to Juzo','Come on, let’s go find the old man!'])
    assert.equal(gate.filter(r=>r.sigh).length,1);assert.match(gate.find(r=>r.sigh).line,/岩城前辈/)
    assert.equal(gate.find(r=>r.line==='哦哦哦！真不愧是小凝！').voice,'藤乃');assert(!gate.some(r=>r.voice==='朱里'))
  }
  readSigns('gate')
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
  if(gateFirst){assert.equal(breach.length,introCount+returnCount);checkIntro(breach.slice(0,introCount))}else assert.equal(breach.length,returnCount)
  assert.equal(manuscriptHash(breach.slice(-returnCount)),returnHash)
  assert.match(breach.at(-1).line,/弩炮/);assert(!w.breach.open)
  assert.equal(j.barracksTalk,'volley');snapshot('beforeImpact')
  const cues=[],shot=juzo(new Group(),w.breach).volley(j,cue=>cues.push(cue),true)
  const subtitles=[]
  assert.equal(volleyCaption({offscreen:false,t:3},false,zh),'','visible rig needs no fallback caption')
  for(let tick=1;tick<=661;tick++){
    const ended=shot(.01),subtitle=volleyCaption(shot,w.breach.open,zh)
    if(subtitles.at(-1)!==subtitle)subtitles.push(subtitle)
    if(tick===431)assert(!w.breach.open,'the wall is solid before impact')
    if(tick===434){assert(w.breach.open,'impact opened the wall');assert.equal(j.barracksTalk,'after');snapshot('afterImpact')}
    if(tick===661)assert(ended,'the cutscene ended before the walk continues')
  }
  assert.deepEqual(cues,['release','critical'])
  assert.deepEqual(subtitles,['重藏拉紧弩弦','重藏瞄准墙缝','弩炮发射！','北墙崩塌'])
  assert.equal(manuscriptHash(readPost(j,'after')),afterHash)
  assert(!j.barracksTalk&&!j.finishBarracks('breach'),'no second shot on revisiting or double-clicking')
  assert(j.state.battle?.encounterContext.fieldPostAmbush,'last page must open the ambush')
  assert(!j.canPartyTalk);assert.equal(j.offer('fujino',0,true).reason,'away')
  clearAmbush(j,snapshot);assert(j.canPartyTalk)

  // The outer gate is still barred, but Juzo has nothing left to say.
  assert(!w.outer.open);assert.match(signAt(5,zh),/北墙缺口/);assert.match(signAt(5,en),/breach/);readSigns('breach')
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
// Juzo is linked, uploaded and drawn a few steps a frame, but only while walls hide him.
async function checkJuzoArrival(){
  const model=new Group(),map=buildMap(layout),{breach}=map.curtain,{x,z}=breach.trigger,mark={x:x-1.28,z:z-.74}
  model.add(new Mesh(new BoxGeometry(),new MeshBasicMaterial()))
  model.animations=['Carry','Volley','Unarmed'].map(name=>new AnimationClip(name,1,[]))
  const packed=gzipSync(JSON.stringify(model.toJSON())),fetch=globalThis.fetch,clock=performance.now
  // On the way in behind two walls, back out of range, and a continued save beside him.
  const spot=(id,near)=>[...map.zones.get(id).cells].sort((a,b)=>Math.hypot(a.x-near[0],a.z-near[1])-Math.hypot(b.x-near[0],b.z-near[1]))[0]
  const place=t=>({x:t.x,y:t.h,z:t.z}),hidden=place(spot(634,[-38,-350])),beside=place(breach.trigger),out={x:x+60,y:0,z}
  const distance=p=>Math.hypot(p.x-mark.x,p.z-mark.z);assert(distance(hidden)>20&&distance(hidden)<43)
  let left=20,steps=0,time=0,cost=0,actor,stand
  const step=root=>{
    assert(root.parent===stand&&stand.visible&&!root.visible)
    if(root!==stand.children[0])return false // his contact shadow
    steps++;time+=cost
    if(left!==left)throw Error('step')
    return left>0&&left-->0
  }
  const drawn=()=>!!stand?.visible&&stand.children.every(o=>o.visible)
  // Returns the steps of this frame and whether he is drawn.
  const at=(pos,{shot,here=true,party=false,gone=false,departing=false,eye=pos,walking=true}={})=>{
    const before=steps,cam={position:{x:eye.x,y:eye.y+1.8,z:eye.z}}
    actor.update(here,pos,.016,shot,party,false,true,gone,departing,step,map,walking&&cam)
    return [steps-before,drawn()]
  }
  // Preparing him may only delay a picture nobody can see. From the first frame after loading he blocks
  // the way, and the volley and his departure are staged with him in view.
  const present=()=>{
    assert(stand.visible);assert(actor.blocks(mark.x+.3,mark.z,{x:mark.x+2,z:mark.z}),'walked into him')
    assert.equal(actor.volley({finishBarracks:()=>true},()=>{},true).offscreen,false,'the volley left his view')
    let exit;actor.afterDeparture(played=>exit=played);assert.equal(exit,undefined,'his departure was dropped')
  }
  const load=async()=>{
    const layer=new Group();actor=juzo(layer,breach);left=0;at(hidden);stand=layer.children[0]
    while(!stand.children.length)await new Promise(r=>setTimeout(r))
    left=20
  }
  globalThis.fetch=async()=>new Response(packed);performance.now=()=>time
  try{
    await load();assert.deepEqual(at(hidden),[3,false]);present();assert.deepEqual(at(hidden),[3,false]);present()
    while(!at(hidden)[1]);assert.deepEqual([at(hidden),at(beside)],[[0,true],[0,true]],'asked again although he is ready')
    // A continued save facing him, nobody moving or talking: drawn with his first frame, as ever.
    await load();assert.deepEqual(at(beside),[0,true],'he popped up in front of the player');present()
    // Where nothing can be prepared the map is not searched for lines to him, and he is drawn at once.
    await load();const {at:tile,clear}=map;let scans=0
    map.at=(...a)=>{scans++;return tile(...a)};map.clear=(...a)=>{scans++;return clear(...a)}
    const without=()=>actor.update(true,hidden,.016,undefined,false,false,true,false,false,undefined,map,{position:{...hidden,y:1.8}})
    try{
      without();assert.equal(scans,0,'looked for him although nothing can be prepared');assert(drawn());present()
      at(out);without();assert.equal(scans,0);assert(drawn())
      at(out);assert.deepEqual(at(hidden),[3,false]);assert(scans>0)
    }finally{Object.assign(map,{at:tile,clear})}
    // The same from every place with a free line to him, and in every room next to his.
    let open=0
    for(const zone of map.zones.values())for(const t of zone.cells){
      const p=place(t),d=distance(p);if(Math.abs(t.h)>=4||d>42)continue
      let clear=true;for(let s=.3;clear&&s<d-.3;s+=.1){const X=p.x+(mark.x-p.x)*s/d,Z=p.z+(mark.z-p.z)*s/d;clear=!!map.at(X,Z,0)&&map.clear(X,Z,.04,1.4,0)}
      if(!clear&&d>=20)continue
      if(clear&&d>=20)open++
      await load();assert.deepEqual(at(p),[0,true],'unseen in view, room '+t.id)
    }
    assert(open,'no far line of sight was tested')
    // Coming into view, by the player or only by the camera, ends the preparation on the spot.
    await load();at(hidden);assert.deepEqual(at(beside),[0,true])
    await load();at(hidden);assert.deepEqual(at(hidden,{eye:beside}),[0,true])
    await load();at(hidden);assert.deepEqual(at(hidden,{walking:false}),[0,true])
    // On stage, firing or leaving he is drawn at once as well.
    await load();at(hidden);const shot=actor.volley({finishBarracks:()=>true},()=>{},true);assert.deepEqual(at(hidden,{shot}),[0,true])
    await load();at(hidden);assert.deepEqual(at(hidden,{party:true}),[0,true])
    await load();at(hidden);actor.frame(new PerspectiveCamera(),null,false);assert.deepEqual(at(hidden),[0,true])
    await load();at(hidden);at(beside,{gone:true,departing:true});assert(stand.children.every(o=>o.visible),'he would leave unseen')
    // Fighting beside the player in a battle that began before he was ready, and back from it.
    await load();at(hidden);at(beside,{here:false});actor.assist({root:{position:new Vector3(x,0,z)}},{x:x+3,z},.5);assert(drawn());assert.deepEqual(at(beside),[0,true])
    // A new quality needs new programs. He is never taken away for that while the player stays
    // around, only when he was out of range in between.
    left=1e3;assert.deepEqual([at(hidden),at(hidden)],[[0,true],[0,true]])
    at(out);assert.deepEqual(at(beside),[0,true]);at(out);assert.deepEqual(at(hidden),[3,false])
    cost=4;assert.deepEqual(at(hidden),[1,false],'more work after a slow step in the same frame');cost=0
    // A slow visibility check counts against this same frame. Never stack GPU setup on top of it.
    at(out);left=10
    const tileAt=map.at
    map.at=(...args)=>{time+=4;return tileAt(...args)}
    try{assert.deepEqual(at(hidden),[0,false],'started GPU work after visibility checks exhausted the frame');present()}finally{map.at=tileAt}
    assert.deepEqual(at(hidden),[3,false],'did not resume when the next frame had time')
    // The model and contact shadow are siblings. Finishing the model's scan must not
    // start work for the shadow if the shared frame budget has already been consumed.
    await load()
    const seen=[],beginning=time
    let charged=false
    map.at=(...args)=>{if(!charged){time+=2.9;charged=true}return tileAt(...args)}
    const camera={position:{...hidden,y:hidden.y+1.8}}
    const tick=()=>{
      actor.update(true,hidden,.016,undefined,false,false,true,false,false,root=>{
        seen.push([root===stand.children[0]?'model':'contact-shadow',+(time-beginning).toFixed(2)])
        time+=.2;return false
      },map,camera)
    }
    try{tick();assert.deepEqual(seen,[['model',2.9]],'started contact shadow after the model exhausted the frame');assert(!drawn(),'deferred contact shadow was mistaken for completion')}
    finally{map.at=tileAt}
    tick();assert.deepEqual(seen,[['model',2.9],['model',3.1],['contact-shadow',3.3]]);assert(drawn(),'both siblings completed but actor stayed hidden')
    tick();assert.equal(seen.length,3)
    // Completing the *last* sibling may cross the budget without deferring any other work.
    await load();seen.length=0
    const second=time
    charged=false
    map.at=(...args)=>{if(!charged){time+=2.7;charged=true}return tileAt(...args)}
    try{tick();assert(drawn(),'last completed sibling must not defer the picture');assert.equal(+(time-second).toFixed(2),3.1)}
    finally{map.at=tileAt}
    // Optional work: he still turns up if a link never finishes or a step fails.
    at(out);left=Infinity;let frames=1;while(!at(hidden)[1])assert(++frames<=601)
    at(out);left=NaN;const warn=console.warn;let warned=0;console.warn=()=>warned++
    try{assert(at(hidden)[1]);at(hidden)}finally{console.warn=warn}
    assert.equal(warned,1)
  }finally{globalThis.fetch=fetch;performance.now=clock}
}
await checkJuzoArrival()
// The opening and Field Post share a speaker rail, never a second text label.
// Test the complete label during actual page changes, not just its bold name.
function checkOpeningNames(j){
  const node=()=>{
    const nodes=new Map()
    return {dataset:{},children:[],focus(){},setAttribute(){},showModal(){},replaceChildren(...c){this.children=c},
      querySelector(k){if(!nodes.has(k))nodes.set(k,node());return nodes.get(k)}}
  }
  const prev=globalThis.document
  try{
    globalThis.document={createElement:node}
    for(const t of [zh,en]){
      const dialog=node(),get=k=>dialog.querySelector(k)
      awakening(dialog,{trip:j,txt:t,release(){}})()
      for(const [i,who] of ['yinling','fujino','yinling'].entries()){
        if(i)get('.advance').onclick()
        assert.equal(dialog.dataset.speaker,who)
        assert.equal(get('.who strong').textContent,who==='yinling'?t('Yinling','银绫'):t('Fujino','藤乃'))
        assert.equal(get('.who span').textContent,'','opening speaker names have no second-language suffix')
      }
    }
  }finally{if(prev===undefined)delete globalThis.document;else globalThis.document=prev}
}
// Branch a real, pre-fox travel save, so winning here cannot change the
// path the rest of this campaign test is checking.
function checkRavenWarlord(mode,key,raw){
  const saves=new Map([[key,raw]]),storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
  const load=()=>createJourney(world,buildMap(layout),storage,221,mode)
  let j=load()
  assert(j.saved)
  const start=j.begin(),m=j.map
  assert.equal(j.state.zone,1)
  const walk=walkFrom(j,start)
  walk.reach(m.zones.get(9).cells.find(t=>t.cell===4))
  assert(j.interact().rest)
  const target=m.zones.get(45).bossTile
  assert.equal(target.cell,5)
  walk.reach(target)
  const fox=s=>[!!s.bosses['0:43'],!!s.chapterOneCleared,!!s.demoComplete,
    !!s.regionMarks.key_moon,s.relics.includes('月影钥匙'),s.bossCopies.boss_lord_0||0,
    s.bestiary.lord_0?.kills||0,s.fragments.lord_0||0]
  const untouched=[false,false,false,false,false,0,0,0]
  assert.deepEqual(fox(j.state),untouched)
  assert(!j.state.cleared['1:45']);assert(!j.state.relics.includes('深渊刻印'))
  assert.equal(j.bossReason(),'')
  assert(j.interact().ok)
  assert.equal(j.state.battle.monsterId,'secret_1_0')
  assert(!j.state.cleared['1:45'],'starting is not winning')
  const weapons=[...j.state.weaponTypesOwned],abilities={...j.state.explorationAbilities}
  // This route arrives with the hand/RNG actually earned from the preceding
  // encounters. Use the party assist earned on the way when its gauge is full.
  for(let n=0;j.state.battle&&n<180;n++){
    const role=G.partyAssists.active(j.state)?.id
    const a=role&&!G.partyAssists.reason(j.state,role)?{type:'partyAssist',id:role}:{type:'auto'}
    assert(j.dispatch(a).ok)
  }
  assert.equal(j.receipt?.outcome,'win')
  const after=s=>{
    assert(s.cleared['1:45']);assert.deepEqual(fox(s),untouched)
    assert.equal(s.relics.filter(x=>x==='深渊刻印').length,1)
    assert.equal(s.bossCopies.boss_secret_1_0,1)
    assert.deepEqual([...s.weaponTypesOwned],weapons);assert.deepEqual({...s.explorationAbilities},abilities)
  }
  after(j.state)
  const place=j.leave();j.enter(place,0);j.save(place,0);j.suspend()
  j=load();assert(j.saved);j.enter(j.begin(),0);after(j.state)
  assert(!j.interact().ok,'existing boss respawn timer survives Continue');after(j.state)
  // The same first-secret archetype still requires its Moon Key elsewhere.
  const choir=G.world.get().zones[2].rooms.find(r=>r.type==='隐藏Boss'&&r.secretIndex===0&&r.legacyGate!==false)
  assert(choir);assert.equal(G.world.legacyGate(j.state,2,choir),'需要月影钥匙')
  j.suspend()
}
function checkRoute(mode){
  const saved=new Map(),key=saveSlot(mode),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
  const load=()=>createJourney(world,buildMap(layout),storage,221,mode)
  const j=load(),{map,state:s}=j,w=map.curtain,gate=w.outer.back,a=j.area(1),entry=a.ports.find(p=>p.room===68)
  checkOpeningNames(j)
  checkFieldPostSightlines(map)
  const visit=t=>assert(j.enter(point(t),0)?.ok)
  const back=()=>assert(j.travel(0,point(gate),0).ok)
  const cross=(port,to)=>{assert(j.passage()===port,'outbound passage');assert(j.travel(port.to,point(to.cell),to.yaw+Math.PI).ok);assert(j.passage()===to,'matching return passage')}
  const sign=(trip,reCN,reEN)=>{assert.match(fujinoAdvice(zh,trip)[1],reCN);assert.match(fujinoAdvice(en,trip)[1],reEN)}
  j.begin()
  // A pristine chapel Continue also exercises the other NPC location in the browser.
  const chapel=saved.get(key)
  const grilleSaves={}
  let atPost,atGate,beforeImpact,afterImpact,victory,departure,trial,spentTrial,assistReady;approachWinePostern(j,kind=>{
    if(['beforeGrille','beforeMechanism','afterHint','afterOpen'].includes(kind)){grilleSaves[kind]=saved.get(key);return}
    if(kind==='beforeImpact')beforeImpact=saved.get(key)
    else if(kind==='afterImpact')afterImpact=saved.get(key)
    else if(kind==='victory')victory=saved.get(key)
    else if(kind==='departure')departure=saved.get(key)
    else if(kind==='trial')trial=saved.get(key)
    else if(kind==='spentTrial')spentTrial=saved.get(key)
    else if(kind==='assistReady')assistReady=saved.get(key)
    else if(kind==='gate')atGate=saved.get(key)
    else atPost=saved.get(key)
  })
  assert(!s.bosses['0:43']&&!s.chapterOneCleared&&!w.postern.open&&!j.passage())
  assert(!j.travel(1,point(entry.cell),0).ok)
  assert(j.interact().ok&&w.postern.open)
  assert(!(s.roomExploration.outerWall&crossed),'opening the postern is not an Avenue visit')
  assert(!j.travel(1,point(a.ports[0].cell),0).ok,'must use the paired landing')
  assert(!s.visited['1:68']&&!(s.roomExploration.outerWall&crossed))
  const door=map.ports.find(p=>p.cell===w.postern.trigger)
  cross(door,entry)
  assert.equal(s.node,68);assert(s.roomExploration.outerWall&crossed)
  if(mode==='challenge')checkRavenWarlord(mode,key,saved.get(key))
  // Under the bridge, the freight stairs reach Bridle Court; its southern
  // exit leads through Washing Spring and Eagle Passage without a shield gate.
  const bridle=a.zones.get(70).center,rider=a.zones.get(44).center
  assert(wallDirections(a,bridle).has(entry.cell))
  // The original under-bridge corridor still exists geometrically, but a
  // fresh new mainline must NOT lead directly to the Rider before the required
  // wing victories. Check the actual current guide and its reachable target.
  assert(!wallDirections(a,rider).has(bridle),'premature Rider route is locked')
  const objective=a.routeTarget(bridle);assert.equal(objective.id,45)
  assert(wallDirections(a,objective).has(bridle),'guide must reach the Raven-Banner chief from the postern route')
  const path=wallDirections(a,rider,false),rooms=[] // raw original corridor, not new admission
  for(let t=bridle;t;t=path.get(t)?.to)if(rooms.at(-1)!==t.id)rooms.push(t.id)
  assert.deepEqual(rooms,[70,53,38,44]);assert(bridle.z<rider.z)
  cross(entry,door);assert.equal(s.node,534)
  back();assert.equal(fujinoPost(map,s),null,'finished gate resident must not respawn');assert(j.canPartyTalk);assert(!w.gate.open&&!w.clock.open&&!s.bosses['1:44'])
  function secret(trip){
    const {map:m,state}=trip,at=m.curtain.outer.back,goal=m.curtain.postern.trigger
    assert.equal(fujinoPost(m,state),null);assert(trip.canPartyTalk);assert.equal(at.id,5);assert(wallTarget(m,state,at)===goal,'compass should lead back to the open wine postern');assert(wallDirections(m,goal).has(at))
    sign(trip,/运酒暗门.*系缰中庭.*南/,/postern.*Bridle Court.*south/i)
  }
  const raw=saved.get(key);secret(j);assert.equal(saved.get(key),raw)
  const resumed=load();assert(resumed.saved);resumed.begin();secret(resumed)
  assert(resumed.state.worldState.flags.met_juzo_with_fujino,'remember the introduction on Continue')
  // Unbarring the front gate from the Avenue does not unlock the astrologers'
  // front door. It is usable from its own landing, not from Fujino's post.
  visit(w.postern.trigger);cross(door,entry)
  const front=a.ports.find(p=>p.room===0&&p.to===0),kills=s.metrics.kills
  walkFrom(j,point(entry.cell)).reach(front.cell)
  assert(s.metrics.kills>kills,'legitimate Avenue encounters remain playable before the fox victory')
  assert(j.interact().ok&&w.gate.open)
  const outside=map.ports.find(p=>p.cell===w.gate.trigger)
  cross(front,outside);cross(outside,front)
  if(mode==='all-cards')checkRavenWarlord(mode,key,saved.get(key))
  cross(front,outside)
  assert(!s.bosses['0:43']&&!s.chapterOneCleared&&!s.bossCopies.boss_lord_0&&!s.bestiary.lord_0?.kills&&
    !s.regionMarks.key_moon&&!s.relics.includes('月影钥匙'),'no fox victory, key, card or chapter clear')
  if(mode==='challenge')assert(!G.arsenal.arm(s,'daggers').ok,'bypass is not a weapon unlock')
  assert(wallTarget(map,s,w.gate.trigger)===w.gate.trigger,'front entrance is usable from its landing');back();secret(j)
  visit(w.clock.trigger);assert(j.interact().ok&&w.clock.open);back()
  assert(wallDirections(map,w.gate.trigger).has(gate));assert(wallTarget(map,s,gate)===w.gate.trigger,'front entrance is now reachable from Fujino')
  sign(j,/西营或东院.*往北/,/west camp or east court.*north/i)
  const before=saved.get(key)
  // Advice after the Rider's defeat still points to the chapel, not back to the boss.
  sign({...j,state:{...s,bosses:{...s.bosses,'1:44':true}}},/礼拜堂/,/Chapel Doors/i)
  assert.equal(saved.get(key),before)
  return {mode,key,gate:raw,chapel,atPost,atGate,beforeImpact,afterImpact,victory,departure,trial,spentTrial,assistReady,grilleSaves}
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
  if(met){
    assert(!w.winch.open);checkJuzoRepeat(j,en)
    const {p,reach}=walkFrom(j,pos)
    reach(w.winch.trigger);assert(j.interact().cut&&w.winch.open)
    reach(w.breach.trigger);checkJuzoRepeat(j,zh)
    j.save(p,0)
    const resumed=createJourney(world,buildMap(layout),storage,221,mode);assert(resumed.saved)
    assert(resumed.enter(resumed.begin(),0).ok&&resumed.map.curtain.winch.open)
    checkJuzoRepeat(resumed,en);resumed.suspend()
  }else{
    const rows=readPost(j,scene,en)
    assert.equal(rows.length,introCount+returnCount);assert.match(rows[1].line,/Sosuke/);assert.match(rows[30].line,/My name is Yinling/);assert.match(rows[introCount-1].line,/finding him/)
    assert(knowsJuzo(s));assert.equal(j.barracksTalk,'volley');assert.deepEqual(readPost(j,'volley',en),[])
  }
  assert(!w.breach.open);j.suspend()
}
// Captured on signed #168 by walking both original routes, reading every gate
// page (6 post-first / 1 gate-first; neither contains the pursuit), and saving
// normally at the gate, in the gatehouse, at the post, and after the old breach.
// No story flag, room, receipt or position is constructed by the upgrade test.
const oldGate=JSON.parse(gunzipSync(readFileSync(new URL('./design/qa/field-post-legacy-gate.json.gz',import.meta.url))))
assert.equal(oldGate.source,'92096e960453ed7f8be5206233015d4d2cf236d9')
// Legacy production saves remain in their separate original slot. Opening
// the new title or attempting Continue must never deserialize or rewrite them.
for(const [mode,slots] of Object.entries(oldGate.saves))for(const raw of Object.values(slots)){
  if(typeof raw!=='string')continue
  const key=saveSlot(mode),old=key.replace('.v7','.v6'),other=saveSlot(mode==='challenge'?'all-cards':'challenge')
  for(const older of [[[old,raw]],[[old+'.backup',raw]],[[old,raw],[old+'.backup',raw]]]){
    const files=new Map([...older,[other,'other current save'],[other+'.backup','other current backup']]),before=new Map(files)
    const storage={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}
    const j=createJourney(world,buildMap(layout),storage,221,mode)
    assert(j.incompatible&&!j.saved&&!j.replacing);j.begin();j.save()
    assert.deepEqual(files,before,'old title/Continue is inert')
    const pos=j.begin({newGame:true,teach:false});assert(j.enter(pos,0).ok)
    assert(files.has(key),'new run writes only v7')
    for(const [k,v] of before)assert.equal(files.get(k),v)
    j.suspend()
  }
}
console.log('Old signed saves: incompatible and preserved, both modes and backups.')

// Reuse the story suite's legally earned post-ambush save. No map warps,
// invented flags, combat shortcuts or special collision path.
function checkRoyalWorksLoop({mode,key,assistReady}){
  const saves=new Map([[key,assistReady]])
  const storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
  const load=()=>createJourney(world,buildMap(layout),storage,221,mode),j=load(),s=j.state,m=j.map,w=m.curtain,g=w.royal
  const {p,reach:walk}=walkFrom(j,j.begin())
  const inside=g.doorway,outside=g.back,lever=g.trigger
  assert.deepEqual([inside.id,outside.id,lever.id,g.key],[750,85,773,'750-85'])
  assert(w.breach.open&&!g.open)
  assert(!m.clear(g.edge.x,g.edge.z,.29,0,inside.h))
  const entry=m.arches.flatMap(e=>e.cell.id===38&&e.other.id===754?[e.other]:e.other.id===38&&e.cell.id===754?[e.cell]:[])[0]
  const route=(a,b)=>{
    const path=wallDirections(m,b),tiles=[a]
    while(tiles.at(-1)!==b){const next=path.get(tiles.at(-1))?.to;assert(next,'no route to '+b.id);tiles.push(next)}
    return tiles
  }
  const outward=route(entry,lever),back=route(lever,inside)
  assert.equal(route(entry,inside).length-1,5)
  assert.equal(outward.length+back.length-2,13)
  assert([...outward,...back].every(t=>t.id>=750&&t.id<780))
  assert(!wallDirections(m,outside).has(inside))
  const rooms=path=>path.map(t=>t.id).filter((id,i,a)=>!i||id!==a[i-1])
  assert.deepEqual(rooms(outward),[754,752,751,766,765,773])
  assert.deepEqual(rooms(back),[773,765,763,750])
  walk(entry)
  const doorFirst=mode==='all-cards'
  if(doorFirst){
    walk(inside);assert.equal(j.prompt(),'查看工坊正门')
    const inspect=j.interact();assert(inspect.ok&&!inspect.cut);assert.match(inspect.event.text,/附近.*机关/)
    assert(!g.open);const atDoor={...p};m.walk(atDoor,outside.x-p.x,outside.z-p.z)
    assert.equal(m.at(atDoor.x,atDoor.z,atDoor.y),inside)
  }
  walk(lever);assert.equal(j.prompt(),'扳动机关')
  const message=j.interact();assert(message.ok&&message.cut);assert.equal(message.event.text,'某处的门开了。')
  assert.equal(s.roomExploration.wallDoors['750-85'],true)
  assert(!w.outer.open&&!w.clock.open&&!w.tree.open)
  assert(m.clear(g.edge.x,g.edge.z,.29,0,inside.h))
  walk(inside);walk(outside)
  j.save(p,0)
  const restored=load(),v=restored.begin(),g2=restored.map.curtain.royal
  assert.equal(restored.map.at(v.x,v.z,v.y).id,85);assert(g2.open)
  const reenter={...v};restored.map.walk(reenter,inside.x-v.x,inside.z-v.z)
  assert.equal(restored.map.at(reenter.x,reenter.z,reenter.y),g2.doorway)
}

export const storyCases=['all-cards','challenge'].map(checkRoute)
for(const c of storyCases){
  const {mode,key}=c,saves=new Map([[key,c.assistReady]]),storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
  const load=()=>createJourney(world,buildMap(layout),storage,221,mode)
  const j=load(),pos=j.begin(),{map,state:s}=j,w=map.curtain,{p,reach}=walkFrom(j,pos)
  const snapshot=k=>{c[k]=saves.get(key);const again=load(),p=again.begin();assert(again.enter(p,p.yaw).ok)
    assert.equal(fujinoPost(again.map,again.state),null);assert(again.canPartyTalk)
    assert(!again.barracksTalk&&again.state.worldState.flags.field_post_juzo_departed&&again.state.worldState.flags.fujino_assist_token)}
  // Walk the return shortcut from the correct side. Both old posts must now
  // stay empty, while talking with the party does not restart the gate or the battle.
  reach(w.royal.trigger);assert(j.interact().ok&&w.royal.open)
  reach(w.outer.trigger);assert(j.interact().ok&&w.outer.open)
  reach(w.outer.back);assert.equal(fujinoPost(map,s),null);assert(j.canPartyTalk)
  assert(!j.barracksTalk&&!j.finishBarracks('gate'));j.save(p,0);snapshot('outerOpen')
  reach(map.zones.get(0).cells[0]);assert.equal(fujinoPost(map,s),null);assert(j.canPartyTalk)
  j.save(p,0);snapshot('birthReturn')
  j.suspend()
}
const cases=storyCases
for(const c of cases){
  checkRoyalWorksLoop(c)
  checkRoyalCircuitCampaign(c,{loadTrip:(storage,mode)=>createJourney(world,buildMap(layout),storage,221,mode),walkFrom})
}
for(const {mode,key,trial,spentTrial} of cases){
  for(const [raw,spent] of [[trial,false],[spentTrial,true]]){
    assert(raw);const files=new Map([[key,raw]]),storage={getItem:k=>files.get(k)??null,setItem:(k,v)=>files.set(k,v)}
    const j=createJourney(world,buildMap(layout),storage,221,mode);assert(j.saved);j.begin()
    const s=j.state,b=s.battle,A=G.partyAssists
    assert.equal(A.active(s).id,'juzo');assert.equal(A.value(b),spent?0:100)
    if(spent)assert(!j.dispatch({type:'partyAssist',id:'juzo'}).ok)
    else postTrial(j)
    j.suspend()
  }
}

// Simulate closing the tab while Juzo is still walking out, not afterwards.
for(const {mode,key,departure} of cases){
  assert(departure)
  const saves=new Map([[key,departure]]),storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
  const j=createJourney(world,buildMap(layout),storage,221,mode)
  const pos=j.begin();assert(j.enter(pos,pos.yaw).ok)
  assert.equal(j.barracksTalk,'recovery');assert(j.state.worldState.flags.field_post_juzo_departed)
  assert(!j.state.worldState.flags.fujino_assist_token)
  const tail=readPost(j,'recovery',zh,()=>assert.fail('a committed departure cannot play again on Continue'))
  assert.deepEqual(tail.map(x=>x.line),['我们也进去调查吧。','城里……有你在意的人，不是吗？'])
  assert.equal(j.barracksTalk,'token');readPost(j,'token')
  assert(j.state.worldState.flags.fujino_assist_token);assert(!j.finishBarracks('token'))
  j.suspend()
}
for(const {mode,key,grilleSaves} of cases){
  const first=mode==='all-cards'?'grille':'mechanism'
  for(const [stage,raw] of Object.entries(grilleSaves)){
    const saves=new Map([[key,raw]]),storage={getItem:k=>saves.get(k)??null,setItem:(k,v)=>saves.set(k,v)}
    const j=createJourney(world,buildMap(layout),storage,221,mode);assert(j.saved)
    const pos=j.begin(),res=j.enter(pos,pos.yaw)
    assert(res?.ok&&!res.grilleHint,stage+': Continue must not reopen a seen line')
    const isKnown=stage==='afterHint'||stage==='afterOpen'||stage==='beforeMechanism'&&first==='grille'
    assert.equal(j.state.roomExploration.barracksDiscovery,isKnown?first:undefined)
    assert.equal(j.map.curtain.winch.open,stage==='afterOpen');j.suspend()
  }
}
cases.forEach(continuePost)
for(const {mode,key,beforeImpact,afterImpact} of cases)for(const [raw,stage] of [[beforeImpact,'volley'],[afterImpact,'after']]){
  const saved=new Map([[key,raw]]),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
  const resume=()=>{const j=createJourney(world,buildMap(layout),storage,221,mode);assert(j.saved);const p=j.begin();assert(j.enter(p,0).ok);return j}
  const j=resume(),w=j.map.curtain;assert.equal(j.interact().talk,stage);assert.equal(w.breach.open,stage==='after')
  if(stage==='volley'){
    assert.deepEqual(readPost(j,'volley'),[],'Continue skips the completed 17 lines')
    const sounds=[],shot=juzo(new Group(),w.breach).volley(j,v=>sounds.push(v),true)
    for(let i=0;i<431;i++)shot(.01)
    assert(!w.breach.open)
    for(let i=431;i<662;i++)shot(.01)
    assert.deepEqual(sounds,['release','critical']);assert(w.breach.open)
  }
  assert.equal(j.barracksTalk,'after');assert(!j.finishBarracks('breach'),'cannot fire twice after impact')
  assert.equal(manuscriptHash(readPost(j,'after')),afterHash)
  assert(j.state.battle?.encounterContext.fieldPostAmbush);j.suspend()
  const done=createJourney(world,buildMap(layout),storage,221,mode);done.begin()
  assert(done.map.curtain.breach.open);assert.equal(done.barracksTalk,undefined,'no repeated aftermath on Continue')
  assert.deepEqual([done.state.battle.wave,done.state.battle.enemies.length,...done.state.battle.waves.map(w=>w.length)],[1,2,3,4])
  done.suspend()
}
// Reproduce the reviewed failures from the real post-impact save. Pick only
// physical cards already in hand; do not patch the deal, HP or unlocks.
for(const [family,style,plays] of [
  ['whip','briar',[['weapon_whip',1],['arts_briar_7',0]]],
  ['spear','relay',[['arts_relay_1',0],['arts_relay_2',1],['arts_relay_7',1],['arts_relay_8',1],['arts_relay_9',1],['arts_relay_2',2],['arts_relay_9',0]]]
]){
  const {key,mode}=cases.find(c=>c.mode==='all-cards')
  // Real post-impact save captured from signed 124ac066 by walking the original route.
  // Higher-rank earlier guards legitimately advance the live RNG differently;
  // keep this exact two-weapon hand regression reproducible without inventing
  // cards, forcing a draw, rewinding RNG or depending on upstream enemy damage.
  const afterImpact=gunzipSync(readFileSync(new URL('./design/qa/area01-pre-ranks-post-impact.json.gz',import.meta.url))).toString()
  const saved=new Map([[key,afterImpact]]),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)}
  const resume=()=>{const j=createJourney(world,buildMap(layout),storage,221,mode);j.begin();return j}
  let j=createJourney(world,buildMap(layout),storage,221,mode);const pos=j.begin();assert(j.enter(pos,pos.yaw).ok)
  assert(j.dispatch({type:'armWeapon',family}).ok)
  assert(j.dispatch({type:'katanaPreset',family,key:style}).ok)
  assert(!j.finishBarracks('after'),'a saved first page cannot launch the ambush')
  // Isolate the original wave regression from the new mandatory support
  // hit. Use the same real route's encounterContext but ordinary battle
  // rules, not the story dispatcher which adds the tutorial once.
  const actual=JSON.parse(cases.find(c=>c.mode==='all-cards').trial).state.battle.encounterContext
  // This section replays one exact hand. The champion fights earlier on the
  // route consume RNG, so pin the state the hand was recorded with.
  j.state.rng=3163346189
  assert(G.startBattle(j.state,structuredClone(actual)).ok);assert(j.save())
  const firstKills=j.state.metrics.kills
  for(const [n,[id,target]] of plays.entries()){
    const last=n===plays.length-1
    if(last)j=resume() // Continue from the legal hand before the killing move.
    const b=j.state.battle
    if(target!==b.enemyIndex)assert(j.dispatch({type:'selectEnemy',index:target}).ok)
    const index=b.hand.findIndex(k=>G.katana.origin(j.state,k)===id)
    assert(index>=0,id);assert.equal(G.cardReason(j.state,index),'')
    if(last&&family==='whip')assert(b.enemies[1].states.some(s=>s.id==='荆棘'&&s.stacks===2))
    if(last&&family==='spear')assert.deepEqual(Array.from(b.enemies,e=>[e.hp,e.spearMarks||0]),[[30,2],[0,0],[31,2]])
    const wave=b.wave,from=b.events.length
    assert(j.dispatch({type:'play',index}).ok)
    if(last){
      assert.equal(b.turn,1);assert.equal(b.wave,wave+1);assert.equal(j.state.metrics.kills,firstKills)
      const events=b.events.slice(from),arrival=events.findIndex(e=>e.type==='breach-wave')
      assert(arrival>0&&events.slice(0,arrival).some(e=>e.type==='damage'&&e.follow))
      assert(!events.slice(arrival+1).some(e=>e.type==='damage'),'no leftover thorn harvest or bound spears hit the next wave')
      assert(b.enemies.every(e=>e.hp===e.maxhp&&!e.spearMarks&&!e.states.length))
      if(family==='spear')assert(b.pulled,'the real detonation still counts as a weapon switch')
      const next=resume().state.battle
      assert.deepEqual([next.wave,next.heat,next.comboHits,...next.hand],[b.wave,b.heat,b.comboHits,...b.hand])
    }
  }
}
// Sample the actual shipped one-piece rig used in the scene and in the
// temporary support. No texture/model fabrication, no second character.
{
  const modelJSON=JSON.parse(gunzipSync(readFileSync(new URL('./dist/art/awakening/juzo.bin',import.meta.url))))
  delete modelJSON.images;delete modelJSON.textures
  for(const m of modelJSON.materials)for(const key in m)if(/map$/i.test(key))delete m[key]
  const bytes=gzipSync(JSON.stringify(modelJSON)),fetch=globalThis.fetch
  const wall=buildMap(layout).curtain.breach,layer=new Group(),actor=juzo(layer,wall)
  globalThis.fetch=async url=>{assert.equal(url,'./art/awakening/juzo.bin');return new Response(bytes)}
  try{
    await actor.prepare();assert(actor.ready)
    const stand=layer.children[0],body=stand.children[0],head=body.getObjectByName('head')
    const {createYinling}=await import('./dist/yinling.js'),hero=createYinling()
    hero.root.position.set(5,0,5)
    const target=new Vector3(6,0,2),owner=hero.root.position.toArray()
    actor.assist(hero,target,0);stand.updateMatrixWorld(true);const before=head.quaternion.clone()
    const positions=[],deltas=[]
    for(let i=1;i<=66;i++){actor.assist(hero,target,i/10);stand.updateMatrixWorld(true);positions.push(stand.position.toArray());deltas.push(before.angleTo(head.quaternion))}
    assert(stand.visible&&positions.every(v=>v.every(Number.isFinite)))
    assert(deltas.some(v=>v>.05),'reuses a real pose-changing Volley clip')
    assert.deepEqual(hero.root.position.toArray(),owner,'never drives the player model')
    wall.open=true;const at=new Vector3(wall.trigger.x,0,wall.trigger.z)
    actor.update(true,at,.1,null,false,false,true,false,false);assert(stand.visible)
    let finished=false,progress=0;actor.afterDeparture(played=>finished=played,undefined,()=>progress++)
    actor.update(true,at,0,null,false,false,true,true,true);assert.equal(progress,0,'a paused frame cannot keep a stalled action alive')
    const start=stand.position.clone()
    let path=0
    for(let i=0;i<100&&!finished;i++){
      actor.update(true,at,.05,null,false,false,true,true,true);path=Math.max(path,start.distanceTo(stand.position))
    }
    assert(finished&&progress>1&&path>1&&!stand.visible,'real rig leaves toward actual breach, then releases the turn to dialogue')
    actor.update(true,at,.15,null,false,false,true,true,false);assert(!stand.visible,'non-replayable saved departure')
    console.log('Juzo packed runtime actor: Volley visibly changes pose; shared gait leaves via actual wall gap.')
  }finally{globalThis.fetch=fetch;layer.clear()}
}
console.log('Fujino: both modes, paired wine postern, south to the Rider, reachable front gate, Continue and pre-boss postern passed.')
// Every expression cue names a real story line and a shipped picture. Rewording
// a line without its cue would silently fall back to the calm face.
{
  const script=['awakening','field-post-story','field-post-chapters','altar-story'].map(f=>read(f+'.js')).join('\n')
  for(const [who,line] of portraitLines){
    assert(['"','\''].some(q=>script.includes(q+who+q+','+q+line+q)),'no such line: '+who+' '+line)
    assert(existsSync(new URL('dist/art/awakening/'+storyPortrait(who,line)+'.webp',import.meta.url)),line)
  }
  assert.equal(new Set(portraitLines.map(String)).size,portraitLines.length,'one face per line')
  for(const id of ['juzo-calm','fujino-calm','yinling'])assert(existsSync(new URL('dist/art/awakening/'+id+'.webp',import.meta.url)))
  // Half-body references are the shipped standing art, not regenerated studies.
  for(const [who,id] of Object.entries({juzo:'juzo-standing',fujino:'guide',akari:'akari-standing',yinling:'yinling'})){
    assert.equal(standingPortrait(who),id);assert(existsSync(new URL('dist/art/awakening/'+id+'.webp',import.meta.url)))
  }
  assert.equal(standingPortrait('unknown'),undefined)
  assert.equal(storyPortrait('fujino','好险，好险……'),'fujino-relief','retain the planned smile for future half-body art')
}

// The Continue mark breathes for as long as a line is being read. Only opacity
// (or a transform) runs on the compositor. A drop-shadow is painted every frame.
{
  const css=read('awakening.css'),looped=[...css.matchAll(/animation:([\w-]+)[^;}]*infinite/g)].map(m=>m[1])
  assert.equal(looped.length,3)
  for(const name of looped){
    const frames=css.match(new RegExp('@keyframes '+name+'\\{((?:[^{}]*\\{[^{}]*\\})+)'))?.[1]
    assert(frames,name+' is defined beside the dialogue')
    for(const [,prop] of frames.matchAll(/([\w-]+):/g))assert(['opacity','transform','scale','animation-timing-function'].includes(prop),name+' animates '+prop)
  }
  // The global reduced-motion rule (*) does not reach pseudo-elements.
  const still=css.slice(0,css.indexOf('.advance i::before')).lastIndexOf('@media')
  assert(css.startsWith('@media(prefers-reduced-motion:no-preference)',still))
}

if(['--browser','--post-browser','--gate-browser','--grille-browser','--post-resume','--post-trial','--legacy-post-browser'].some(flag=>process.argv.includes(flag)))await (await import('./check-fujino-guidance-browser.mjs')).checkBrowser(cases,oldGate.saves)
