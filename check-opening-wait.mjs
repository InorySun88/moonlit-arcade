import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {stairAscent} from './dist/stair-ascent.js'
import {Vector3} from './dist/vendor/three.js'
import {workshopFittingHandoff} from './dist/castle.js'
import {loadTestRules} from './load-test-rules.mjs'

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js'),{awakening}=await import('./dist/awakening.js'),{districtLoading}=await import('./dist/district-loading.js')
const world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
// A recovered post-line workshop shot must return to Next, including its
// callback. Re-run the actual portrait control flow without DOM assets.
{
  const {workshopScenes,workshopBeforeCue}=await import('./dist/workshop-story-scenes.js')
  const source=read('awakening.js'),from=source.indexOf('  function workshop(id){'),to=source.indexOf('  function altar(',from)
  assert(from>=0&&to>from)
  const factory=new Function('trip','workshopScenes','workshopBeforeCue',`
    const dialog={open:false,dataset:{}},span={textContent:''},next={disabled:false,querySelector:()=>span,focus(){}},skip={hidden:true,querySelector:()=>({})},calls=[]
    const txt=en=>en,number=String,release=()=>{},finishWorkshop=()=>true,closePortrait=()=>{dialog.open=false}
    let workshopCue=null,workshopScene=null,card
    const portrait=({advance,nextLabel})=>{card={advance};span.textContent=nextLabel;dialog.open=true;next.disabled=false}
    const playWorkshopCue=(id,cue,done,failed)=>{calls.push({id,cue,done,failed});return true}
    `+source.slice(from,to)+`return {open:workshop,calls,next,span,advance:()=>card.advance()}`)
  const st={pending:'direct-road-strike',page:0},trip={workshopStory:st,get workshopPending(){return st.pending},workshopCueDone(id,page){assert.equal(id,st.pending);assert.equal(page,st.page);st.cueDone=page;return true},workshopPage(id,from,to){assert.equal(id,st.pending);assert.equal(from,st.page);st.page=to;return true}}
  const w=factory(trip,workshopScenes,workshopBeforeCue);assert(w.open(st.pending));assert.equal(w.calls[0].cue,'show-first-impact')
  st.applied=true;w.calls[0].failed();assert.equal(w.span.textContent,'Retry action');w.advance();assert.equal(w.calls.length,2)
  assert.equal(w.calls[1].cue,'show-first-impact');w.calls[1].done();assert.equal(st.cueDone,0);assert.equal(w.span.textContent,'Next')
  w.advance();assert.equal(st.page,1);assert.equal(w.calls.length,3);assert.equal(w.calls[2].cue,'distant-duel')
}
// A new player may open the opening before the title's late sheets arrive. It must keep its page,
// give the world the download when the player wants to leave, and never leave before the wait ends.
{
  const pictures=['.chapel','.rescue','.carry','.yinling','.fujino'],fields=new Map();let arrived=false
  const get=k=>{
    if(!fields.has(k))fields.set(k,{dataset:{},textContent:'',style:{},children:[],get complete(){return arrived||!pictures.includes(k)||!this.src},focus(){},setAttribute(){},
      removeAttribute(n){delete this[n]},replaceChildren(){},querySelector:s=>get(k+' '+s)})
    return fields.get(k)
  }
  let onClose,probes=0
  const closes=[]
  const dialog={dataset:{},open:false,showModal(){this.open=true},addEventListener(name,fn){if(name==='close')onClose=fn},
    close(){this.open=false;closes.push(onClose)},querySelector:get,querySelectorAll:()=>pictures.map(get)}
  const made=[],asked=new Set(),img=()=>{const el={setAttribute(){},removeAttribute(){this.at=''},get complete(){probes++;return arrived},set src(v){asked.add(this.at=v)},get src(){return this.at}};made.push(el);return el}
  const {document:page}=globalThis;globalThis.document={createElement:tag=>tag==='img'?img():{setAttribute(){}}}
  const j=createJourney(world,buildMap(layout),{getItem:()=>null,setItem(){},removeItem(){}},221,'all-cards');let sheets=true,guide=true,resume,cancel,taken=0
  const wait=on=>(next,cancelled)=>on()&&(resume=next,cancel=cancelled,true)
  const talk=awakening(dialog,{trip:j,txt:(en,zh)=>zh,release(){},effect(){},hint(){},resumeWalk(){taken++;j.begin({newGame:true,teach:true})},
    waitForArt:wait(()=>sheets),waitForGuide:wait(()=>guide)})
  try{
    talk(false,true);assert(dialog.open);assert.equal(get('.rescue').fetchPriority,'high');assert(!get('.fujino').src,'one picture on the first page')
    assert.equal(talk.unfinished(),1);assert.equal(asked.size,0,'this page has its picture first')
    // Native close is queued. A true close must drop pending work, but a stale event
    // must not drop the new session's lookahead, even before its first image loads.
    dialog.close();closes.shift()();arrived=true;talk.unfinished()
    assert.equal(made.length,0,'closing discarded the queued next-page image')
    arrived=false;talk(false,true);dialog.close();talk(false,true);closes.shift()()
    arrived=true;talk.unfinished();assert.equal(asked.size,1,'the reopened opening keeps its own lookahead');arrived=false
    get('.advance').onclick();arrived=true;talk.unfinished();assert(get('.chapel').src&&get('.fujino').src,'the first shared shot, two pages ahead');arrived=false;const line=get('.storyText p').textContent
    talk();assert.equal(get('.storyText p').textContent,line,'arriving sheets must not restart the opening')
    get('.skip').onclick();assert(dialog.open);assert.equal(taken,0);assert(!get('.rescue').src&&made.every(el=>!el.src),'unfinished pictures yield to the world')
    cancel();assert(get('.rescue').src&&get('.chapel').src&&get('.fujino').src,'a cancelled wait asks for them again')
    for(let i=0;;i++){
      assert(i<20)
      arrived=true;talk.unfinished()
      const before=new Set([...asked,...pictures.map(k=>get(k).src)]);get('.advance').onclick()
      if(resume.name.includes('advance'))break
      const shot=dialog.dataset.shot
      for(const k of shot==='pair'?['.chapel','.yinling','.fujino']:['.'+shot])assert(before.has(get(k).src),'asked for a page ahead: '+get(k).src)
    }
    assert([...asked].some(src=>!src.includes('awakening')),'the first lesson too')
    assert.equal(taken,0,'the blade waits for the sheets');sheets=false;resume();assert.equal(taken,1);assert.equal(dialog.dataset.shot,'lesson')
    get('.skip').onclick();assert(dialog.open,'Fujino may still be on her way');guide=false;resume();assert(!dialog.open)
    assert(made.some(el=>el.src),'completed lookahead existed when leaving')
    const poses=pictures.map(k=>get(k).src)
    closes.shift()();probes=0;talk.unfinished()
    assert.equal(probes,0,'closed intro no longer retains completed offstage images')
    assert.deepEqual(pictures.map(k=>get(k).src),poses,'closing leaves the shared stage intact')
  }finally{globalThis.document=page}
  // Cancelled in the real panel: the player stays on this page, so its picture comes back by itself,
  // and the abandoned wait may finish later without leaving, saving or drawing the sword.
  for(const [way,lost] of [['skip'],['skip',true],['blade']]){
    const nodes=()=>{
      const made=new Map(),node=k=>{
        if(!made.has(k))made.set(k,{dataset:{},textContent:'',style:{},children:[],complete:true,open:false,classList:{add(){},remove(){}},focus(){},setAttribute(){},removeAttribute(n){delete this[n]},
          replaceChildren(){},before(){},after(){},append(){},remove(){},showModal(){this.open=true},close(){this.open=false},querySelector:x=>node(k+' '+x),querySelectorAll:()=>pictures.map(x=>node(k+' '+x))})
        return made.get(k)
      }
      return node
    }
    const node=nodes(),made=[],story=node('story'),art=k=>node('story '+k),saves=[],effects=[];let land,lose,began=0
    const {document:page,addEventListener:listen}=globalThis
    globalThis.document={createElement:tag=>(made.push(node(tag+made.length)),made.at(-1)),createComment:()=>node('marker'),body:node('body')};globalThis.addEventListener=()=>{}
    try{
      const panel=districtLoading(node('loading'),(en,zh)=>zh),[host,cancel]=made,sheets=new Promise((ok,bad)=>{land=ok;lose=bad})
      const j=createJourney(world,buildMap(layout),{getItem:()=>null,setItem:(...x)=>saves.push(x),removeItem(){}},221,'all-cards')
      const wait=(resume,cancelled)=>{if(!panel.active)panel.wait(sheets,resume,'',cancelled);return true}
      const talk=awakening(story,{trip:j,txt:(en,zh)=>zh,release(){},effect:x=>effects.push(x),hint(){},resumeWalk(){began++;j.begin({newGame:true,teach:true})},waitForArt:wait,waitForGuide:wait})
      talk(false,true);if(way==='blade')while(!/接过流泉/.test(art('.advance span').textContent))art('.advance').onclick()
      const shot=way==='blade'?['.yinling','.fujino']:['.rescue'],before=shot.map(k=>art(k).src),count=art('.storyCount').textContent,line=art('.storyText p').textContent,saved=saves.length
      assert(before.every(Boolean));for(const k of shot)art(k).complete=false
      art(way==='blade'?'.advance':'.skip').onclick();assert(host.open);assert(shot.every(k=>!art(k).src),'unfinished pictures yield')
      if(lost){lose(Error('lost'));await new Promise(setImmediate);assert(host.open)}
      cancel.onclick();assert(!host.open&&story.open)
      assert.deepEqual(shot.map(k=>art(k).src),before,'the same page asks for its own pictures again')
      land();await new Promise(setImmediate)
      assert(story.open&&!host.open);assert.equal(art('.storyCount').textContent,count);assert.equal(art('.storyText p').textContent,line)
      assert.deepEqual([began,saves.length,effects.length],[0,saved,0],'an abandoned wait does nothing')
    }finally{globalThis.document=page;globalThis.addEventListener=listen}
  }
  // The wait itself: until her model is in, or as long after the sheets as the player had been reading.
  const source=read('game.js')
  const from=source.indexOf('  let guideArrives=null'),to=source.indexOf('  function startWalk(){',from);assert(from>0&&to>from)
  const stage=given=>{
    const all={art:null,late:{go(){}},behind:{},performance:{now:()=>0,getEntriesByType:()=>[]},setTimeout(){},setInterval(){},clearInterval(){},guideNPC:{arrive(){}},startWalk(){},story:{open:true},
      conversation:Object.assign(()=>{},{unfinished:()=>false}),regionLoading:{},...given}
    return new Function(...Object.keys(all),source.slice(from,to)+';return [openEarly,waitForGuide]')(...Object.values(all))
  }
  // [read for, pictures busy for, model needs, wait after the sheets]
  for(const [read,busy,model,expected] of [[520,0,4000,220],[500,180,4000,20],[900,100,4000,500],[900,100,60,60],[900,0,0,0],[900,0,1e9,600]]){
    let land,now=0;const timers=[],turn=()=>new Promise(setImmediate);let tick
    const clock=async t=>{while(now<t){now++;if(now%5===0)tick?.()};for(const x of timers.filter(x=>x.at<=t))x.go();await turn()}
    const later=(go,ms)=>timers.push({at:now+ms,go}),art=new Promise(r=>land=r),behind={},talk=Object.assign(()=>{},{unfinished:()=>+(now<=busy)})
    const [openEarly,waitForGuide]=stage({art,behind,performance:{now:()=>now,getEntriesByType:()=>[{nextHopProtocol:'h2'}]},setTimeout:later,guideNPC:{arrive:()=>new Promise(r=>later(r,model))},conversation:talk,
      late:{go(){}},regionLoading:{wait:(p,go)=>p.then(go)},setInterval:f=>{tick=f}})
    let left=null;openEarly();await clock(read);assert(waitForGuide(()=>left=now))
    await clock(1000);assert.equal(left,null);land();await turn();await turn()
    for(let t=1000;left===null&&t<2600;t+=5)await clock(t)
    assert(Math.abs(left-1000-expected)<=5,'left '+(left-1000)+' ms after the sheets, not '+expected)
  }
  // Lost sheets must reach the panel with its Reload button, not strand the player or leave without them.
  {
    let lose,shown,left=false;const art=new Promise((_,bad)=>lose=bad)
    const [openEarly,waitForGuide]=stage({art,startWalk:()=>assert.fail('no sheets, no walk'),regionLoading:{wait:(p,go)=>{shown=p.then(go,()=>'reload')}}})
    openEarly();assert(waitForGuide(()=>left=true));lose(Error('lost'));assert.equal(await shown,'reload');assert(!left);assert(waitForGuide(()=>{}),'still held on a second try')
  }
  // The real start of the game, for each way in. `on` holds the sheets already asked for, in order.
  const parts={vm:source.slice(source.indexOf('  const sharedPortrait='),source.indexOf('  // Assets can load behind')),
    wait:source.slice(source.indexOf('  function waitForArt('),source.indexOf('  function closeup(')),
    chart:source.slice(source.indexOf('    function open(d,initialRegion){'),source.indexOf("    if(phone)bindTitleSave("))}
  assert(Object.values(parts).every(x=>x.length>200))
  const names=['sky','sigil','hide','brocade','faces','muses','jacquard','wing','painting0','painting1','painting2','painting3','triumph','westview','eastview','anime']
  const old=[...names.filter(n=>n!=='sky'&&n!=='wing'),'pearl'],settled=()=>new Promise(setImmediate)
  async function title({awakening=true,demo=null,search='',model=true,rate=200,stairLock=false}={}){
    const on=[],panel={active:false,wait(p,go){this.active=true;p.then(go,()=>{})}},opened=[]
    // This slice now owns its controller before createJourney. Give it the
    // same genuine instance that the free-camera gate will read below.
    const stair=stairAscent()
    let finishStair=()=>{}
    if(stairLock){
      const map=buildMap(layout),s=map.steps.find(s=>Math.abs(s.x+98.8)<1e-6&&Math.abs(s.z+426.12)<1e-6)
      assert(s)
      const before=new Vector3(s.x-.93*s.length*s.dx,s.base+.07*(s.h-s.base),s.z-.93*s.length*s.dz),p=before.clone()
      map.walk(p,.035*s.dx,.035*s.dz,.29)
      assert(stair.begin(map,p,before,new Vector3(s.dx,0,s.dz))&&stair.active)
      finishStair=()=>{
        for(let n=0;n<300&&stair.active;n++)stair.advance(1/60,map,p,()=>false)
        assert(!stair.active&&Math.abs(p.y-s.h)<.001,'fixture reaches the actual top')
      }
    }
    const all={workshopFittingHandoff,titleMaps:['sky'],worldMaps:names,portraitMaps:['pearl'],demo,params:new URLSearchParams(search),mode:'all-cards',saveSlot:()=>0,stairAscent:()=>stair,
      createJourney:(_rules,origin,_storage,_seed,_mode,_notice,_prior,_factory,snapshot)=>{
        assert.equal(snapshot,stair.snapshot,'journey uses the same controller as free-camera guard')
        return {awakening,suspend(){},area:id=>{assert.equal(id,0);return origin}}
      },
      readYinling:async()=>model?{scene:{traverse(){}}}:null,json:async()=>({}),solidKit:()=>({}),lighting:()=>({surfaces:{}}),buildMap:()=>({area:{id:1},blocks:[],lift:{stops:[]}}),buildCastle:()=>({}),
      atmosphere(){},T:{Texture:class{},Group:class{traverse(){}clear(){}}},scene:{add(){}},camera:{updateProjectionMatrix(){}},body:{dataset:{},classList:{remove(){}}},window:{},crypto:{getRandomValues:x=>x},addEventListener(){},console:{warn(){}},
      loadTextures:async(files,turn)=>Object.fromEntries(await Promise.all(files.map(async n=>{
        if(!files.includes('sky')){const done=await turn?.();await new Promise((ok,bad)=>on.push({n,ok,bad})).finally(done)}
        return [n,{image:n}]}))),
      regionLoading:panel,story:{open:false},view:'title',leaveTour(){},setView:v=>opened.push(v),performance:{now:()=>1e4,getEntriesByType:()=>[{encodedBodySize:rate*1e4}]},graphics:{focus(){}},$:()=>({value:1}),hero:{root:{rotation:{}}},heading:0,freeArea:0,freeFov:0,
      ride:null,paused:()=>false,musicBox:{},prefs:{},release(){},caption(){},txt:x=>x,chart:{},drawMap:()=>opened.push('chart')}
    const boot=new Function(...Object.keys(all),'return (async()=>{'+parts.vm.replace(/await art\n/,'void art.catch(()=>{})\n')+parts.wait+parts.chart+';return {late,free,map:()=>open(chart),again:()=>waitForArt(()=>{}),lost:()=>art.failed}})()')
    const ways=await boot(...Object.values(all));await settled()
    return {on,opened,panel,...ways,climbStairs:stair,finishStair,asked:()=>on.map(x=>x.n)}
  }
  for(const [who,how] of Object.entries({'continue, a reload included':{awakening:false},'a guest tour':{demo:'akari'},'a link to a district':{search:'map=3'},'the fallback model':{model:false}})){
    const t=await title(how);assert.deepEqual(t.asked(),old,who+' asks for every sheet at once, in the old order')
  }
  {
    const t=await title();assert.deepEqual(t.asked(),['painting0','painting1','painting2'],'a new player still at the title')
    assert.equal((await title({rate:800})).on.length,6,'as many as a browser opens, on a fast line')
    t.free();await settled();assert.equal(t.on.length,old.length,'free camera');assert(t.panel.active)
    for(const x of t.on)x.ok();await settled();await settled();assert.deepEqual(t.opened,['free'])
    const locked=await title({stairLock:true}),initial=locked.asked()
    locked.free();await settled();assert.deepEqual(locked.asked(),initial,'free-camera entry must not escape the active staircase');assert(!locked.panel.active&&!locked.opened.length)
    locked.finishStair();assert(!locked.climbStairs.active);locked.free();await settled();assert.equal(locked.on.length,old.length,'once landed, free camera still opens the loading path')
    for(const x of locked.on)x.ok();await settled();await settled();assert.deepEqual(locked.opened,['free'])
    const map=await title();map.map();await settled();assert.equal(map.on.length,old.length,'the atlas, before a district is chosen')
    const lost=await title();lost.on[0].bad(Error('lost'));await settled();assert(lost.lost());lost.again();await settled();assert.equal(lost.on.length,old.length,'after an error')
  }
  // The line of late sheets: three at a time, none while a picture is missing, Fujino beside the last one.
  {
    const cut=source.indexOf('  const newcomer='),end=source.indexOf('  let art=loadTextures(lateMaps',cut);assert(cut>0&&end>cut)
    const {late,line}=new Function('trip','demo','fieldModel','params','lateMaps','performance',source.slice(cut,end)+';return {late,line}')({awakening:true},null,{},new URLSearchParams,[],{now:()=>1,getEntriesByType:()=>[]}),going=[];let missing=true,guides=0
    const ask=n=>{for(let i=0;i<n;i++)line.push(done=>going.push(done));late.go()}
    ask(12);assert.equal(going.length,3,'the title starts them')
    const behind={},regionLoading={active:false,wait(){this.active=true}},[openEarly,waitForGuide]=stage({art:new Promise(()=>{}),late,behind,regionLoading,
      conversation:Object.assign(()=>{},{unfinished:()=>missing}),guideNPC:{arrive(){guides++;assert.equal(behind.priority,'low','her files come after the pictures');return Promise.resolve()}}})
    openEarly();for(const done of going.slice())done();assert.equal(going.length,3,'the picture goes first')
    missing=false;late.go();assert.equal(going.length,6)
    missing=true;regionLoading.active=true;going[3]();assert.equal(going.length,10,'every connection for a player who waits')
    regionLoading.active=missing=false;for(const done of going.slice(4,10))done();assert.equal(going.length,12);assert.equal(guides,0)
    going[10]();assert.equal(guides,1,'beside the last sheet');going[11]();assert.equal(guides,1)
    waitForGuide(()=>{});assert(!('priority' in behind),'nobody is reading now')
    late.last=()=>{};openEarly();regionLoading.active=false;waitForGuide(()=>{});late.last();assert.equal(guides,2,'still behind the last sheet');assert(!('priority' in behind))
    const alone=stage({art:new Promise(()=>{}),late,behind,performance:{now:()=>0,getEntriesByType:()=>[{nextHopProtocol:'http/1.1'}]},regionLoading:{wait(){}},guideNPC:{arrive(){guides++;return Promise.resolve()}}})
    alone[0]();guides=0;alone[1](()=>{});late.last();assert.equal(guides,0,'over HTTP/1.1 the last sheets keep the line to themselves for a player who waits')
  }
}
console.log('PASS: the opening is readable while the late sheets arrive, and leaving it waits no longer than before.')
