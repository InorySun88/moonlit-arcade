import {legacyBattleFixture} from './test-legacy-battle-fixture.mjs'
// Optional real-renderer regression (requires Playwright + Chromium):
// CHROMIUM_EXECUTABLE=/path/to/chromium node check-first-battle-browser.mjs [--touch] [--resume] [--at-contact | --from-turn-2 | --chapter-only] [--solo] [--lesson-only]
// Optional FIRST_BATTLE_CAPTURES=/existing/directory. No player pose, cards or damage are injected.
import assert from 'node:assert/strict'
import {playAltarWardRoute} from './first-battle-ward-replay.mjs'
import {createServer} from 'node:http'
import {dirname,resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {saveSlot} from './dist/save-slots.js'
import {altarTitle,altarScript,altarVoices,altarPages,prayerPage,statueCue} from './dist/altar-story.js'
import {standingPortrait} from './dist/story-portraits.js'
const {chromium}=createRequire(import.meta.url)('playwright')
const touch=process.argv.includes('--touch'),resume=process.argv.includes('--resume'),fromTurn2=process.argv.includes('--from-turn-2')
const chapterOnly=process.argv.includes('--chapter-only'),solo=process.argv.includes('--solo'),lessonOnly=process.argv.includes('--lesson-only')
const atContact=process.argv.includes('--at-contact'),secondWard=fromTurn2&&!touch&&!chapterOnly
// Seed 42217 deals three identical cards that the taught 胧步 may discard; 221 deals only one.
const severalDiscards=atContact&&touch&&!solo
const mode=touch||solo?'challenge':'all-cards',slot=saveSlot(mode),root=fileURLToPath(new URL('./dist/',import.meta.url)).replace(/\/$/,'')
const mime={'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png'}
const server=createServer((req,res)=>{
  const path=resolve(root,'.'+(new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html')))
  if(!path.startsWith(root+sep))return res.writeHead(403).end()
  const file=fs.createReadStream(path)
  file.on('error',()=>res.writeHead(404).end())
  file.once('ready',()=>{res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');file.pipe(res)})
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const executablePath=process.env.CHROMIUM_EXECUTABLE,url='http://127.0.0.1:'+server.address().port+'/?mode='+mode+(touch?'':'&lang=en')
const browser=await chromium.launch({executablePath,headless:true,env:{...process.env,...(executablePath?{LD_LIBRARY_PATH:dirname(executablePath)+':'+(process.env.LD_LIBRARY_PATH||'')}:{})},
  args:['--disable-dev-shm-usage','--disk-cache-size=8388608','--num-raster-threads=1','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
  const context=await browser.newContext({viewport:{width:touch?740:850,height:touch?350:478},deviceScaleFactor:.55,reducedMotion:touch?'reduce':'no-preference',
    hasTouch:touch,isMobile:touch,...(touch?{userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/133.0.0.0 Mobile Safari/537.36'}:{})})
  if(atContact||fromTurn2||chapterOnly){
    // Use an ordinary saved Continue to exercise just the arena on a
    // renderer-constrained device. Do not fabricate a battle or modify HP.
    const read=f=>fs.readFileSync(resolve(root,f),'utf8')
    const {loadTestRules}=await import('./load-test-rules.mjs');loadTestRules(read)
    const {createJourney,G}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
    const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
    const j=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,secondWard?6:severalDiscards?42217:221,mode)
    const pos={...j.begin({newGame:true,teach:true})};j.enter(pos,0)
    for(let i=0;i<320&&!j.state.battle;i++){
      j.map.walk(pos,0,-.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(pos,0);j.fieldContact(pos,0,i*.02)
    }
    assert.equal(j.state.battle?.worldEventId,'encounter_early_flow_guard');assert.equal(j.state.openingLesson.step,'hp')
    if(!atContact){
    assert(j.lessonAdvance('hp',true)) // Replay the original, unchanged free-hand golden route.
    // Break the first ward so the second one opens during the guest's combo.
    if(secondWard)playAltarWardRoute(j,G)
    assert(j.dispatch({type:'endTurn'}).ok);assert.equal(j.state.openingLesson.phase,'assist')
    if(chapterOnly){
      j.introduceAssist()
      while(j.state.battle){const m=j.assistBeat(j.state.openingLesson.step);assert(m);j.finishBeat(m.step)}
      j.finishOpeningLesson();assert(j.receipt.altarPromise)
    }
    }
    await context.addInitScript(([key,value])=>{if(location.protocol==='http:'&&!localStorage.getItem(key))localStorage.setItem(key,value)},[slot,!atContact&&!chapterOnly&&j.state.battle?legacyBattleFixture(store.get(slot),j.state):store.get(slot)])
  }
  let p;const errors=[]
  async function newPage(){
    p=await context.newPage()
    p.on('crash',()=>console.error(mode,'renderer crashed'));p.setDefaultTimeout(120000);p.on('pageerror',e=>errors.push(e.message))
  }
  await newPage()
  // Inspect the rendered joints after the duel has posed both characters.
  await context.route('**/duel.js',async route=>{
    const res=await route.fetch(),js=await res.text(),line='camera.updateProjectionMatrix();camera.updateMatrixWorld()'
    assert(js.includes(line))
    await route.fulfill({response:res,body:js.replace(line,line+`
    if(clip.ally){
      const guest=scene.getObjectByName('Fujino'),blade=guest?.getObjectByName('Lionheart')
      if(guest?.parent.visible&&blade){
        const tip=blade.localToWorld(V(0,-1.29,0)),grip=blade.getWorldPosition(V())
        const palm=guest.getObjectByName('left hand').localToWorld(V(.0652,-.0167,.0147))
        const rise=tip.y-grip.y
        tip.project(camera)
        const leg=guest.getObjectByName('right thigh')
        ;(window.fujinoFrames??=[]).push({id:clip.id,hit:clip.cursor,rise,arriving:!!clip.entry&&age<clip.entry,x:guest.parent.position.x,leg:leg.quaternion.toArray(),edge:Math.max(Math.abs(tip.x),Math.abs(tip.y)),
          height:guest.getObjectByName('pelvis').position.y,gap:palm.distanceTo(blade.localToWorld(V(0,.08,0)))})
      }
    }`)})
  })
  await context.route('**/fujino/film.js',async route=>{
    const res=await route.fetch(),js=await res.text(),line='sparks(frame)'
    assert(js.includes(line))
    await route.fulfill({response:res,body:js.replace(line,line+`
      if(opponent){
        const body=opponent.scene,point=body.getObjectByName('Spine').getWorldPosition(V()).project(camera)
        ;(window.rescueFrames??=[]).push({time:seconds,z:body.parent.position.z,
          hit:i===strike,flying:i>strike&&i<wallHit,wall:i>=touch,
          body:body.name,visible:body.parent.visible&&Math.abs(point.x)<1&&Math.abs(point.y)<1&&Math.abs(point.z)<1})
      }`)})
  })
  if(secondWard)await context.route('**/play.js',async route=>{
    const res=await route.fetch(),js=await res.text(),line='const move=trip.assistBeat(s.openingLesson.step)'
    assert(js.includes(line))
    await route.fulfill({response:res,body:js.replace(line,line+`
      if(move?.events.some(e=>e.type==='boss-phase'&&e.id==='phase_2'))window.sawWard=true`)})
  })
  // Observe the camera sent to the renderer and the physical statue's position
  // in the image. The probe never changes the camera, scene or save.
  await context.route('**/game.js',async route=>{
    const res=await route.fetch(),js=await res.text(),line="pipeline3d.render(time,at.y,0,2**Number($('ev').value),reflection.checked)"
    assert(js.includes(line))
    const tick='function animate(now){',game=js.replace(tick,'window.readFirstBattle=()=>({state:trip.state,receipt:trip.receipt});'+tick+`if(typeof window.lessonObserve==='function')window.lessonObserve({view,hidden:document.hidden,paused:paused(),player:[player.x,player.y,player.z],yaw,held:[...held],stick:[stick.x,stick.z],sprint,ui:document.querySelector('dialog[open]')?.id||null,duel:duel.active,locked:duel.locked,step:trip.state?.openingLesson?.step,phase:trip.state?.openingLesson?.phase,hp:trip.state?.battle?.enemies?.[0]?.hp});`)
    await route.fulfill({response:res,body:game.replace(line,line+";(window.altarFrames??=[]).push({q:camera.quaternion.toArray(),target:V(at.x,at.y+1.9,at.z).project(camera).toArray(),settled:altarTurn===null})")})
  })
  const click=async css=>touch?p.locator(css).tap():p.locator(css).click()
  const at=async css=>p.locator(css).waitFor({state:'visible',timeout:180000})
  const raw=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)
  const live=()=>p.evaluate(()=>JSON.parse(JSON.stringify(window.readFirstBattle())))
  const capture=async k=>{if(process.env.FIRST_BATTLE_CAPTURES&&(!lessonOnly||!['approach','before-fight-chat','farewell'].includes(k)))await p.screenshot({path:resolve(process.env.FIRST_BATTLE_CAPTURES,k+'-'+mode+'.png')})}
  const fujinoName=touch?'藤乃':'Fujino'
  const checkFujino=async()=>assert.equal((await p.locator('#awakening .who').innerText()).trim(),fujinoName)
  const boot=async()=>{await p.goto(url,{waitUntil:'domcontentloaded'});await at('body.ready #play')}
  const reopen=async()=>{await p.close();await newPage();await boot();await click('#play')}
  await boot();await click('#configBtn');await p.locator('#quality').selectOption('0');await click('#resume');await click('#play')
  if(atContact)await click('#journey [data-act=interact]')
  if(!fromTurn2&&!chapterOnly){
    if(!atContact){
    for(let i=1;i<=13;i++){
      if(i===2)await checkFujino()
      assert.equal((await p.locator('#awakening .storyCount').textContent()).trim(),String(i).padStart(2,'0')+'  /  13')
      await click('#awakening .advance')
    }
    assert.match(await p.locator('#awakening [role=status]').innerText(),/Flowing Spring|获得并装备流泉/)
    for(let i=1;i<=5;i++){
      if(i===1)assert.equal((await p.locator('#awakening .who').innerText()).trim(),'','the equipment receipt is a system action, not dialogue')
      else await checkFujino()
      if(i===3){
        const line=await p.locator('#awakening .storyText p').innerText()
        assert.match(line,/enemy at the Candle Altar|烛火祭坛，走近那里的敌人/)
        assert.doesNotMatch(line,/Barracks Ascent|军营地梯/)
        assert.match(await p.locator('#awakening .lessonArt').innerText(),/Barracks Ascent|军营地梯/)
      }
      assert.equal((await p.locator('#awakening .storyCount').textContent()).trim(),String(i).padStart(2,'0')+'  /  05')
      await click('#awakening .advance')
    }
    assert.match(await p.locator('#awakening .storyText p').innerText(),/enemy ahead|前面有个敌人/)
    await click('#awakening .advance');await at('#openingFoe');await capture('approach')
    const checkAdvice=async()=>{
      await at('#talkFujino');await click('#talkFujino')
      assert.match(await p.locator('#awakening .storyText p').innerText(),/enemy ahead|前面有个敌人/)
      await click('#awakening .chat')
      assert.equal(await p.locator('#sceneTitle').innerText(),touch?'试试身手':'Face the enemy')
      assert.match(await p.locator('#awakening .storyText p').innerText(),/enemy ahead|前面有个敌人/)
      await checkFujino();await capture('before-fight-chat')
      await click('#awakening .advance')
      await p.waitForFunction(()=>/Candle Altar|烛火祭坛/.test(document.querySelector('#wallGuide').textContent))
      assert.equal((await raw()).state.openingLesson.phase,'approach')
    }
    if(!lessonOnly){await checkAdvice();if(resume){await reopen();await checkAdvice()}}
    const start=await raw();assert(!start.state.battle)
    let stop
    if(touch){
      const c=await context.newCDPSession(p),r=await p.locator('#stick').boundingBox(),pt={x:r.x+r.width/2,y:r.y+r.height/2}
      await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
      await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...pt,y:pt.y-42}]})
      stop=async()=>{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach()}
    }else{
      await p.keyboard.press('Shift');await p.keyboard.down('w');stop=()=>p.keyboard.up('w')
    }
    try{await at('body.fighting #battleLesson[data-step=hp]')}finally{await stop()}
    assert((await raw()).place.z<start.place.z-13)
    }
    await at('body.fighting #battleLesson[data-step=hp]')
    const save=await live(),b=save.state.battle
    assert.equal(b.worldEventId,'encounter_early_flow_guard')
    assert.equal(b.turn,1);assert.equal(b.enemies[0].hp,touch?186:930);assert.equal(b.arm,'katana')
    assert(!await p.locator('#awakening[open]').count(),'fight stays visible instead of a portrait modal')
    assert.equal(await p.locator('[data-hp].lessonTarget').count(),2)
    await capture('battle-hp')
    await p.keyboard.press('1');await p.keyboard.press('Space')
    assert.equal((await live()).state.battle.cardsPlayed||0,0)
    // The combat camera can still be completing the opening pan.
    await click('#battleLesson [data-act=guideNext]')
    await at('#battleLesson[data-step=card]');const expect=mode==='challenge'?3:4
    let checkedRestart=false
    for(let i=0;i<expect;i++){
      const l=(await live()).state.openingLesson,card='#hand [data-id="'+l.uid+'"]';let gone
      await at(card+'.lessonTarget');assert(await p.locator('.heatGauge.lessonTarget').count())
      // Only the taught card glows; the ordinary recommendation must not point elsewhere.
      const face=await p.locator(card).getAttribute('data-name'),mark=()=>p.locator('#hand .recommended .linkMark').allInnerTexts()
      assert.deepEqual(await mark(),[touch?'出这张':'Play this'])
      const other=await p.locator('#hand .card:not([data-name="'+face+'"])').first().getAttribute('data-i')
      await p.keyboard.press(String(+other+1));assert.equal((await live()).state.battle.cardsPlayed||0,i)
      const [said,step]=await Promise.all(['#combatMessage','#battleLesson'].map(css=>p.locator(css).boundingBox()))
      assert(said.y+said.height<=step.y,'the refusal covers the step')
      if(i===1&&touch){
        await p.setViewportSize({width:350,height:740});await at('#phoneRotation[open]')
        assert.equal((await live()).state.openingLesson.uid,l.uid)
        await p.setViewportSize({width:740,height:350});await p.locator('#phoneRotation').waitFor({state:'hidden'})
      }
      if(i===1&&resume&&!checkedRestart){
        checkedRestart=true;const checkpoint=await raw();assert(checkpoint.encounterStart&&!checkpoint.state.battle);await reopen()
        await at('#journey [data-act=interact]');assert.deepEqual(await raw(),checkpoint);await click('#journey [data-act=interact]')
        await at('#battleLesson[data-step=hp]');const opening=(await live()).state.battle;assert.deepEqual(opening.hand,b.hand);assert.equal(opening.cardsPlayed||0,0)
        await click('#battleLesson [data-act=guideNext]');await at('#battleLesson[data-step=card]');i=-1;continue
      }
      // A touch player may tap any identical copy; it says to tap once more.
      const last=p.locator('#hand [data-name="'+face+'"]').last(),used=touch?await last.getAttribute('data-id'):l.uid
      // Exactly one card carries the frame, the badge and the spoken hint: the one the player picked.
      const taught=()=>p.locator('#hand .card').evaluateAll(all=>all.flatMap(el=>{
        const word=['出这张','再点一次','Play this','Tap again'].find(w=>el.getAttribute('aria-label').includes(w))
        return word||el.classList.contains('lessonTarget')?[[el.dataset.id,el.classList.contains('lessonTarget'),word]]:[]
      }))
      assert.deepEqual(await taught(),[[l.uid,true,touch?'出这张':'Play this']])
      if(touch){
        await last.tap();await at('#explain');assert.deepEqual(await mark(),['再点一次'])
        assert.deepEqual(await taught(),[[used,true,'再点一次']]);await last.tap()
      }else await click(card)
      if(l.discard){
        await at('#mirrorChoice[open]')
        // Every copy of the named card in the real hand can be discarded, and nothing else can.
        const b=(await live()).state.battle,rest=b.hand.filter(id=>id!==used),same=id=>['origin','name'].every(k=>b.cardData[id][k]===b.cardData[l.discard][k])
        const open=await p.locator('#mirrorOptions [data-choice]').evaluateAll(all=>all.map(el=>!el.disabled))
        assert.deepEqual(open,rest.map(same));if(severalDiscards)assert.equal(open.filter(Boolean).length,3)
        gone=rest.findLast(same);await click('#mirrorOptions [data-choice="'+rest.indexOf(gone)+'"]')
      }
      await p.waitForFunction(n=>{const box=document.querySelector('#battleLesson'),el=document.querySelector('#battle');return !el.classList.contains('busy')&&!box.hidden&&(+box.dataset.played||0)===n},i+1)
      const after=(await live()).state.battle;assert.equal(after.cardsPlayed,i+1)
      if(gone)assert(after.discard.includes(gone)&&!after.hand.includes(gone),'the option tapped is the one discarded')
    }
    await at('#battleLesson[data-step=ward]');await capture('live-purple')
    let st=(await live()).state;const ward=st.battle.enemies[0].violet
    assert(ward>0);assert.equal(await p.locator('.violetGauge.lessonTarget').getAttribute('aria-valuenow'),String(ward))
    await click('#battleLesson [data-act=guideNext]');assert.equal((await live()).state.openingLesson.phase,'player')
    assert(!await p.locator('#battleLesson').isVisible())
    if(solo){
      assert.equal(mode,'challenge')
      for(let i=0;i<32;i++){
        st=(await live()).state;if(!st.battle)break
        const b=st.battle,available=await p.locator('#hand .card:not(.locked)').evaluateAll(nodes=>nodes.map(el=>el.dataset.id))
        const book=id=>b.cardData[id]?.move?.book
        const id=(b.bookGauge>=100&&available.find(id=>book(id)==='step'))||available.find(id=>book(id)==='basic')||available.find(id=>book(id)==='step')||available.find(id=>book(id)==='vortex')
        assert(id,'no valid follow-up card on surviving enemy')
        const card='#hand [data-id="'+id+'"]',pick=b.hand.find(x=>x!==id&&book(x)==='vortex')||b.hand.find(x=>x!==id)
        await click(card);if(touch)await click(card)
        if(['step','vortex'].includes(book(id))&&pick){
          const choices=b.hand.filter(x=>x!==id);await click('#mirrorOptions [data-choice="'+choices.indexOf(pick)+'"]')
        }
        await p.waitForFunction(()=>!document.querySelector('#battle').classList.contains('busy'))
      }
      await at('#resolution');const victory=await live();assert.equal(victory.receipt.turns,1);assert.equal(victory.state.metrics.kills,1)
      assert(!victory.state.openingLesson&&!await p.locator('#allyTurn').isVisible());await capture('solo-turn-one')
    }else{
      await click('#turnEnd')
    }
  }
  if(!chapterOnly&&!solo){
  await at('#awakening[open]');assert.equal((await live()).state.openingLesson.phase,'assist')
  await checkFujino()
  await click('#awakening .advance')
  let sawWard=false
  if(!touch){
    await p.waitForFunction(()=>window.rescueFrames?.at(-1)?.time>2.4)
    assert(!await p.locator('#allyTurn').isVisible()&&!await p.locator('#battle').isVisible())
    assert.equal(await p.evaluate(()=>window.rescueFrames[0].time),0)
    await capture('combo')
    if(resume&&(await live()).state.openingLesson.phase==='assist'){
      sawWard=await p.evaluate(()=>window.sawWard)
      const disk=await raw();assert(disk.encounterStart&&!disk.state.battle||fromTurn2&&disk.state.battle,'a playing film never replaces the encounter checkpoint or original legacy snapshot')
    }
  }else{
    await at('#allyTurn')
    assert.equal(await p.locator('#allyTurn small').innerText(),fujinoName)
    assert.equal(await p.locator('#turn b').textContent(),'02')
    await p.waitForFunction(()=>window.fujinoFrames?.some(f=>f.id==='arts_oath_3'&&f.hit),null,{timeout:120000})
    assert(Number((await p.locator('#allyTurn b').textContent()).slice(0,2))>=2)
    const frames=await p.evaluate(()=>window.fujinoFrames)
    const draw=frames.filter(f=>f.id==='link_style_oath'),cut=frames.filter(f=>f.id==='arts_oath_3')
    const entrance=draw.filter(f=>f.arriving),drawn=draw.filter(f=>!f.arriving)
    assert(entrance.length>=2&&Math.max(...entrance.map(f=>f.x))-Math.min(...entrance.map(f=>f.x))>1.1,'she crosses the floor before drawing')
    assert(entrance.some(f=>f.leg.some((q,i)=>Math.abs(q-entrance[0].leg[i])>.07)),'the existing rig actually runs')
    assert(draw.some(f=>f.rise< -1.2)&&drawn[0]?.rise< -1.05&&drawn.some(f=>Math.abs(f.rise)<.5)&&draw.at(-1).rise>.65,'point down → level → raised guard')
    assert(cut.every(f=>f.gap<.013),'off hand stays on Lionheart')
    assert(Math.max(...cut.map(f=>f.height))-Math.min(...cut.map(f=>f.height))>.15,'step into the rising cut')
    await p.locator('#allyTurn .allyCard').evaluate(el=>el.decode());await capture('combo')
    if(resume){const disk=await raw();assert(disk.encounterStart&&!disk.state.battle||fromTurn2&&disk.state.battle)}
  }
  await at('#awakening[open]');assert.match(await p.locator('#awakening .storyText p').innerText(),/covers the basics|基本操作就到这里/)
  if(touch){
    const followThrough=await p.evaluate(()=>window.fujinoFrames)
    assert(followThrough.filter(f=>!f.arriving).every(f=>f.edge<1),'blade stays in frame through phase changes and recovery')
  }else{
    const frames=await p.evaluate(()=>window.rescueFrames)
    assert(frames.every(f=>f.body.startsWith('Cast court_ember ')))
    const hit=frames.find(f=>f.hit&&f.visible)
    assert(hit&&frames.some(f=>f.flying&&f.visible&&f.z>hit.z))
    assert(frames.some(f=>f.wall&&f.visible&&f.z>hit.z+13))
    if(secondWard)assert(sawWard||await p.evaluate(()=>window.sawWard))
  }
  const victory=await raw();assert.equal(victory.state.openingLesson.phase,'farewell');assert.equal(victory.state.metrics.kills,1)
  assert(!await p.locator('#resolution').isVisible());await capture('farewell')
  await click('#awakening .advance');await at('#resolution');assert(!(await raw()).state.openingLesson)
  if(resume){await reopen();await at('#resolution');assert(!await p.locator('#awakening').isVisible())}
  console.log(mode,'observed Fujino’s reinforcement, farewell and one normal victory')
  }
  await at('#resolution')
  const prize=await raw(),balance=x=>JSON.stringify([x.state.metrics.kills,x.state.gold,x.state.xp,x.state.items,x.state.loadouts,x.state.souls])
  assert(prize.receipt.altarPromise)
  assert.equal(await p.locator('#resolution h2').innerText(),touch?'胜利':'Victory')
  await capture('victory')
  if(lessonOnly){console.log(mode+': '+(atContact?'real NEW/contact save resumed in Chromium':'NEW via rendered walking')+', HUD marks, fixed cards, ward and '+(solo?'solo win':'physical reinforcement')+' verified.');assert.deepEqual(errors,[])}
  if(!lessonOnly){
  await click('#resolution [data-act=continue]');await at('#awakening[open]')
  const checkPage=async (i,earned=false)=>{
    const [who,zh,en]=altarScript[i]
    assert.equal(await p.locator('#sceneTitle').innerText(),altarTitle[touch?0:1])
    const kind=who==='prayer'?(touch?'提示':'Hint'):who==='join'?(touch?'队伍':'Party'):''
    const name=kind?'':altarVoices[who][touch?0:1]
    assert.equal((await p.locator('#awakening .who').textContent()).trim(),name)
    assert.equal(await p.locator('#awakening .storyKind').textContent(),kind)
    const notice=p.locator('#awakening .storyNotice')
    assert.equal(await notice.innerText(),earned?(touch?'魂晶 +2':'Soul Crystals +2'):'')
    if(earned)assert(await notice.isVisible())
    assert.equal(await p.locator('#awakening .storyText p').innerText(),who==='join'?(touch?'藤乃加入队伍。':'Fujino joins the party.'):touch?zh:en)
    assert.equal(await p.locator('#awakening .storyCount').textContent(),String(altarPages.findIndex(p=>p.step===i)+1).padStart(2,'0')+'  /  23')
    const saved=(await raw()).state.altarPromise.page
    assert(saved===i||saved===0&&i===1||saved===3&&i===4,'save must keep its original script ID')
    const box=await p.locator('#awakening .advance').boundingBox(),viewport=p.viewportSize()
    assert(box.y>=0&&box.y+box.height<=viewport.height+1)
    if(i>statueCue&&i<=prayerPage){
      const frame=p.locator('#awakening')
      assert.equal(await frame.getAttribute('data-shot'),'votive')
      if(who==='fujino')await frame.locator('.storyArt .fujino').evaluate(img=>img.decode())
      const visible=await frame.locator('.storyArt img').evaluateAll(imgs=>imgs
        .filter(img=>img.checkVisibility({opacityProperty:true,visibilityProperty:true}))
        .map(img=>{const r=img.getBoundingClientRect();return {name:img.className,file:img.currentSrc.split('/').pop(),
          decoded:img.naturalWidth>0,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}}))
      if(who==='prayer')assert.deepEqual(visible,[],'system hint has no portrait or painted backdrop')
      else{
        assert.equal(who,'fujino');assert.deepEqual(visible.map(v=>v.name),['fujino'])
        const [face]=visible;assert(face.decoded);assert.equal(face.file,standingPortrait(who)+'.webp')
        const [header,caption]=await Promise.all([frame.locator('.sceneTop').boundingBox(),frame.locator('.storyBox').boundingBox()])
        const stage=await frame.locator('.storyArt').boundingBox(),bottom=Math.min(face.bottom,stage.y+stage.height)
        assert(face.width>viewport.width*.12&&bottom-face.top>viewport.height*.18,'readable speaking portrait')
        assert(face.left>viewport.width*.57&&face.right<=viewport.width+1,'keep the live statue clear')
        assert(face.top>=header.y+header.height-1&&bottom<=caption.y+1,'clip standing art before the title and line')
      }
    }
  }
  for(const {step:i} of altarPages){
    if(i>prayerPage)break
    await checkPage(i)
    if(resume&&i===statueCue+2){await reopen();await at('#awakening[open]');await checkPage(i)}
    if(i===prayerPage){
      await click('#awakening .prev');await checkPage(i-1)
      await click('#awakening .advance');await checkPage(i)
    }
    if(i===1)assert(await p.locator('#awakening .prev').isDisabled())
    if(i===2){assert.equal(await p.locator('#awakening').getAttribute('data-shot'),'pair');await capture('before-turn')}
    if(i===4){
      assert.equal(await p.locator('#awakening').getAttribute('data-shot'),'votive')
      await p.waitForFunction(()=>window.altarFrames?.at(-1)?.settled)
      const frames=await p.evaluate(()=>window.altarFrames),last=frames.at(-1)
      assert(last.target.every(v=>Math.abs(v)<1),'real statue is inside the camera frustum')
      if(touch)assert(frames.every(f=>f.settled),'reduced motion cuts directly to the statue')
      else{
        assert(frames.length>=2&&!frames[0].settled)
        assert(Math.abs(frames[0].target[0]-last.target[0])>.2,'camera pans to the statue')
        assert.notDeepEqual(frames[0].q,last.q)
      }
      await capture('statue')
      await click('#awakening .prev');await checkPage(2)
      await click('#awakening .advance');await checkPage(4)
      if(touch){
        await p.setViewportSize({width:350,height:740});await at('#phoneRotation[open]')
        await p.setViewportSize({width:740,height:350});await p.locator('#phoneRotation').waitFor({state:'hidden'})
        await p.waitForFunction(()=>{
          const c=document.createElement('canvas');c.width=32;c.height=16
          const ctx=c.getContext('2d');ctx.drawImage(document.querySelector('#game'),0,0,32,16)
          const pix=ctx.getImageData(0,0,32,16).data,colors=new Set()
          for(let k=0;k<pix.length;k+=4)colors.add((pix[k]<<16)|(pix[k+1]<<8)|pix[k+2])
          return colors.size>20
        })
        await checkPage(i);await capture('statue-restored')
      }
    }
    await click('#awakening .advance')
  }
  assert((await raw()).state.altarPromise.walk);const firstZ=(await raw()).place.z
  if(resume){await reopen();assert(!await p.locator('#awakening').isVisible());assert((await raw()).state.altarPromise.walk)}
  // Tail-first on the carpet: W / stick up faces the statue, S / stick down
  // walks toward the exit. Observe ordinary player input and disk saves only.
  const holdOut=async()=>{
    if(!touch){await p.keyboard.down('s');return ()=>p.keyboard.up('s')}
    const c=await context.newCDPSession(p),r=await p.locator('#stick').boundingBox(),pt={x:r.x+r.width/2,y:r.y+r.height/2,id:1}
    await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
    await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...pt,y:pt.y+42}]})
    return async()=>{await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach()}
  }
  const remind='#awakening[open][data-speaker=fujino]',startState=await raw()
  if(await p.locator('#run').getAttribute('aria-pressed')==='false'){
    if(touch)await click('#run');else await p.keyboard.press('Shift')
  }
  let retreat
  for(let i=resume?0:1;i<2;i++){
    await p.evaluate(()=>{window.exitDialogs=0;new MutationObserver(records=>{
      for(const r of records)if(r.attributeName==='open'&&r.oldValue===null)window.exitDialogs++
    }).observe(document.querySelector('#awakening'),{attributes:true,attributeOldValue:true,attributeFilter:['open']})})
    const stopOut=await holdOut()
    try{
      await at(remind)
      const stopped=await raw()
      assert.equal(stopped.state.node,1);assert(stopped.state.altarPromise.walk)
      assert.equal(stopped.state.roomExploration.rooms['0:1'].position,prize.state.roomExploration.rooms['0:1'].position,
        'Fujino must call out at the combat tile, before reaching the junction or exit')
      const outward=firstZ-stopped.place.z
      assert(outward>.5&&outward<7.6,'stop within one tile of the actual battle, only after walking away')
      assert.equal(await p.locator(remind+' .who strong').innerText(),fujinoName)
      assert.equal(await p.locator(remind+' .storyText p').innerText(),altarScript[4][touch?1:2])
      assert.equal(await p.locator(remind+' .advance').innerText(),touch?'返回圣像':'Back to the statue')
      await p.waitForFunction(()=>{const f=document.querySelector('#awakening .fujino');return f.naturalWidth>0&&f.checkVisibility({opacityProperty:true,visibilityProperty:true})})
      assert.equal(await p.evaluate(()=>window.exitDialogs),1)
      assert.equal(balance(stopped),balance(startState));assert.equal(stopped.state.materials,startState.state.materials)
      assert.deepEqual(stopped.state.checkpoint,startState.state.checkpoint)
      if(i===1){
        await capture('fujino-turnback')
        if(touch)await stopOut() // release the held stick before tapping the real dialog button
        await click(remind+' .advance')
        await p.waitForFunction(([k,z])=>{const d=JSON.parse(localStorage.getItem(k));return !document.querySelector('#awakening').open&&!document.body.classList.contains('riding')&&d.place.z>z+3},[slot,stopped.place.z])
        const back=await raw();assert.equal(back.state.node,1);assert(back.state.altarPromise.walk)
        assert.deepEqual(back.state.checkpoint,startState.state.checkpoint);assert.equal(balance(back),balance(stopped))
        assert.equal(await p.evaluate(()=>window.exitDialogs),1)
        retreat={from:stopped.place,to:back.place,metres:Math.hypot(back.place.x-stopped.place.x,back.place.z-stopped.place.z)}
        await capture('returned-to-carpet')
      }
    }finally{if(!touch||i===0)await stopOut()}
    if(i===0){
      await reopen();assert(!await p.locator('#awakening').isVisible());assert((await raw()).state.altarPromise.walk)
    }
  }
  console.log(mode,'genuine exit input and return',JSON.stringify(retreat))
  console.log(mode,'six visible pages read; walking to the statue from',firstZ)
  const prayerPrompt=()=>p.locator('#journey [data-act=interact]').filter({hasText:/Pray|祈祷/})
  let stop
  if(touch){
    const session=await context.newCDPSession(p),r=await p.locator('#stick').boundingBox(),pt={x:r.x+r.width/2,y:r.y+r.height/2}
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]})
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...pt,y:pt.y-42}]})
    stop=async()=>{await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}).catch(()=>{});await session.detach().catch(()=>{})}
  }else{await p.keyboard.down('w');stop=()=>p.keyboard.up('w')}
  try{await prayerPrompt().waitFor({state:'visible',timeout:120000})}finally{await stop()}
  assert((await raw()).place.z>firstZ+3)
  console.log(mode,'real field prayer is available at',(await raw()).place.z)
  const shrineGuide=()=>p.locator('#wallGuide').evaluate(e=>({hidden:e.hidden,locked:e.disabled}))
  await p.waitForFunction(()=>document.querySelector('#wallGuide').hidden&&document.querySelector('#wallGuide').disabled)
  if(resume){
    await reopen();await prayerPrompt().waitFor({state:'visible'})
    await p.waitForFunction(()=>document.querySelector('#wallGuide').hidden&&document.querySelector('#wallGuide').disabled)
    // Leave the physical shrine tile, then return. The normal gate target must
    // not replace the chapter objective until the player actually prays.
    await p.keyboard.down('s')
    try{await p.waitForFunction(()=>{const d=document.querySelector('#wallGuide');return !d.hidden&&d.disabled&&/沉钟葬堂|Fallen Bell/.test(d.textContent)})}
    finally{await p.keyboard.up('s')}
    await p.keyboard.down('w')
    try{await prayerPrompt().waitFor({state:'visible'})}finally{await p.keyboard.up('w')}
    await p.waitForFunction(()=>document.querySelector('#wallGuide').hidden&&document.querySelector('#wallGuide').disabled)
  }
  assert.deepEqual(await shrineGuide(),{hidden:true,locked:true})
  const beforePrayer=(await raw()).state
  if(touch)await prayerPrompt().tap();else await p.keyboard.press('e')
  await at('#awakening[open]');const prayer=await raw()
  assert.equal(prayer.state.materials,beforePrayer.materials+2);assert.equal(prayer.state.gold,beforePrayer.gold)
  assert.deepEqual(prayer.state.permanent.prayerShrines,['0:0']);assert.equal(prayer.state.checkpoint.materials,prayer.state.materials)
  assert.equal(prayer.state.hp,prayer.state.maxhp);assert.equal(prayer.state.checkpoint.node,0)
  assert.equal(prayer.state.checkpoint.altarPromise.page,prayerPage+1)
  for(let i=prayerPage+1;i<altarScript.length;i++){
    if(resume&&i===prayerPage+3){await reopen();await at('#awakening[open]')}
    await checkPage(i,i===prayerPage+1)
    if(i===prayerPage+1){
      assert(await p.locator('#awakening .prev').isDisabled())
      await p.keyboard.press('e');await checkPage(i,true)
      assert.deepEqual((await raw()).state.checkpoint,prayer.state.checkpoint)
    }
    if(i===prayerPage+2){
      await click('#awakening .prev');await checkPage(prayerPage+1) // earned once, not a line of the script
      await click('#awakening .advance');await checkPage(i)
    }
    if(i===altarScript.length-1){
      assert.equal(await p.locator('#awakening').getAttribute('data-shot'),'join')
      assert(!((await raw()).state.worldState.flags.fujino_companion))
      await capture('join')
    }
    await click('#awakening .advance')
  }
  assert(!await p.locator('#awakening').isVisible());const joined=await raw()
  assert(joined.state.worldState.flags.fujino_companion);assert(!joined.state.altarPromise)
  await p.waitForFunction(()=>!document.querySelector('#wallGuide').disabled)
  assert.equal(balance(joined),balance(prize));assert.deepEqual(errors,[])
  const stopDepart=await holdOut()
  try{
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.node===3,slot,{timeout:120000})
    const outside=await raw();assert(!outside.state.altarPromise&&!await p.locator('#awakening').isVisible())
    assert.equal(outside.state.metrics.kills,prize.state.metrics.kills);assert.equal(outside.state.materials,prayer.state.materials)
    await capture('departed-after-prayer');console.log(mode,'same exit now reached:',outside.state.node,JSON.stringify(outside.place))
  }finally{await stopDepart()}
  console.log(mode,'read all '+altarPages.length+' player pages; walked to the real statue, prayed and joined with unchanged one-fight loot.')
  }
}finally{await browser.close();await new Promise(ok=>server.close(ok))}
