// Optional real-renderer regression (requires Playwright + Chromium):
// CHROMIUM_EXECUTABLE=/path/to/chromium node check-first-battle-browser.mjs [--touch] [--resume] [--from-turn-2]
// Optional FIRST_BATTLE_CAPTURES=/existing/directory. No player pose, cards or damage are injected.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {dirname,resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {saveSlot} from './dist/save-slots.js'
const {chromium}=createRequire(import.meta.url)('playwright')
const touch=process.argv.includes('--touch'),resume=process.argv.includes('--resume'),fromTurn2=process.argv.includes('--from-turn-2')
const mode=touch?'challenge':'all-cards',slot=saveSlot(mode),root=fileURLToPath(new URL('./dist/',import.meta.url)).replace(/\/$/,'')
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
  const context=await browser.newContext({viewport:{width:touch?740:850,height:touch?350:478},deviceScaleFactor:.55,reducedMotion:'reduce',
    hasTouch:touch,isMobile:touch,...(touch?{userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/133.0.0.0 Mobile Safari/537.36'}:{})})
  if(fromTurn2){
    // Use an ordinary saved Continue to exercise just the arena on a
    // renderer-constrained device. Do not fabricate a battle or modify HP.
    const read=f=>fs.readFileSync(resolve(root,f),'utf8')
    const {loadTestRules}=await import('./load-test-rules.mjs');loadTestRules(read)
    const {createJourney}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
    const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
    const j=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221,mode)
    const pos={...j.begin({newGame:true,teach:true})};j.enter(pos,0)
    for(let i=0;i<320&&!j.state.battle;i++){
      j.map.walk(pos,0,-.055,.29,(x,z,from)=>j.guardBoundary(x,z,from));j.enter(pos,0);j.fieldContact(pos,0,i*.02)
    }
    assert(j.state.battle);for(let i=1;i<=4;i++)j.lessonPage(i)
    assert(j.dispatch({type:'endTurn'}).ok);assert.equal(j.state.openingLesson.phase,'assist')
    await context.addInitScript(([key,value])=>{if(!localStorage.getItem(key))localStorage.setItem(key,value)},[slot,store.get(slot)])
  }
  const p=await context.newPage(),errors=[]
  p.setDefaultTimeout(120000);p.on('pageerror',e=>errors.push(e.message))
  // Observe the actual existing skinned model and sword, not a DOM stand-in.
  await p.route('**/fujino.js',async route=>{
    const res=await route.fetch(),js=await res.text(),line='swordArm.rotation.x+=backswing;swordArm.rotation.z+=sweep'
    assert(js.includes(line))
    await route.fulfill({response:res,body:js.replace(line,line+";window.sawFujinoSpar=stand.visible&&!!stand.getObjectByName('Lionheart')")})
  })
  const click=async css=>touch?p.locator(css).tap():p.locator(css).click()
  const at=async css=>p.locator(css).waitFor({state:'visible',timeout:180000})
  const raw=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),slot)
  const capture=async k=>{if(process.env.FIRST_BATTLE_CAPTURES)await p.screenshot({path:resolve(process.env.FIRST_BATTLE_CAPTURES,k+'-'+mode+'.png')})}
  const boot=async()=>{await p.goto(url,{waitUntil:'domcontentloaded'});await at('body.ready #play')}
  const reopen=async()=>{await p.goto('about:blank');await boot();await click('#play')}
  await boot();await click('#configBtn');await p.locator('#quality').selectOption('0');await click('#resume');await click('#play')
  if(!fromTurn2){
    for(let i=1;i<=13;i++){
      assert.equal((await p.locator('#awakening .storyCount').textContent()).trim(),String(i).padStart(2,'0')+'  /  13')
      await click('#awakening .advance')
    }
    assert.match(await p.locator('#awakening [role=status]').innerText(),/Flowing Spring|获得并装备流泉/)
    for(let i=1;i<=6;i++){
      assert.equal((await p.locator('#awakening .storyCount').textContent()).trim(),String(i).padStart(2,'0')+'  /  06')
      await click('#awakening .advance')
    }
    assert.match(await p.locator('#awakening .storyText p').innerText(),/enemy ahead|前面有个敌人/)
    await click('#awakening .advance');await at('#openingFoe');await capture('approach')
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
    try{await at('body.fighting #awakening[open]')}finally{await stop()}
    let save=await raw(),b=save.state.battle
    assert(save.place.z<start.place.z-13);assert.equal(b.worldEventId,'encounter_early_flow_guard')
    assert.equal(b.turn,1);assert.equal(b.enemies[0].hp,touch?186:930);assert.equal(b.arm,'katana')
    assert(await p.locator('#battle').evaluate(el=>el.inert));await p.keyboard.press('1');await p.keyboard.press('Escape')
    let locked=(await raw()).state
    assert.equal(locked.openingLesson.page,0);assert.equal(locked.battle.turn,1);assert.equal(locked.battle.cardsPlayed||0,0)
    await capture('briefing')
    // Space activates the focused modal Next button on desktop; it must not
    // pass the battle turn while the portrait still owns the input.
    if(touch)await click('#awakening .advance')
    else await p.keyboard.press('Space')
    locked=(await raw()).state
    assert.equal(locked.openingLesson.page,1);assert.equal(locked.battle.turn,1);assert.equal(locked.battle.cardsPlayed||0,0)
    assert.match(await p.locator('#awakening .storyText p').innerText(),/Heavy Attack|强攻/)
    await click('#awakening .advance')
    assert.match(await p.locator('#awakening .storyText p').innerText(),/Blade Gauge|气刃/)
    if(touch){
      await p.setViewportSize({width:350,height:740});await at('#phoneRotation[open]')
      await p.keyboard.press('ArrowRight');assert.equal((await raw()).state.openingLesson.page,2)
      await p.setViewportSize({width:740,height:350});await p.locator('#phoneRotation').waitFor({state:'hidden'})
    }
    if(resume){await reopen();await at('#awakening[open]');assert.equal((await raw()).state.openingLesson.page,2)}
    await click('#awakening .prev')
    for(let i=0;i<3;i++)await click('#awakening .advance')
    await at('#battle:not([inert]):not(.busy) #hand .card:first-child');b=(await raw()).state.battle
    const index=b.hand.findIndex(uid=>{const c=b.cardData[uid];return c?.move?.power&&!c.move.gate&&!c.move.copy&&!c.move.finish&&!c.move.use})
    assert(index>=0);const card='#hand .card[data-i="'+index+'"]'
    if(touch){await click(card);await at('#explain');assert.equal((await raw()).state.battle.cardsPlayed||0,0);await click(card)}
    else await p.keyboard.press(String(index+1))
    await at('#battle:not(.busy) #turnEnd');assert((await raw()).state.battle.cardsPlayed>0)
    console.log(mode,'walked',start.place.z-save.place.z,'metres; portrait blocked input, unrestricted turn used a real hand card')
    await click('#turnEnd')
  }
  await at('#awakening[open]');assert.equal((await raw()).state.openingLesson.phase,'assist')
  await click('#awakening .advance');await at('#allyTurn')
  await p.waitForFunction(()=>window.sawFujinoSpar&&Number(document.querySelector('#allyTurn small')?.textContent.slice(-2))>=2,null,{timeout:120000})
  await p.locator('#allyTurn .allyCard').evaluate(el=>el.decode());await capture('combo')
  if(resume){await reopen();await at('#allyTurn')}
  await at('#awakening[open]');assert.match(await p.locator('#awakening .storyText p').innerText(),/covers the basics|基本操作就到这里/)
  const victory=await raw();assert.equal(victory.state.openingLesson.phase,'farewell');assert.equal(victory.state.metrics.kills,1)
  assert(!await p.locator('#resolution').isVisible());await capture('farewell')
  await click('#awakening .advance');await at('#resolution');assert(!(await raw()).state.openingLesson)
  if(resume){await reopen();await at('#resolution');assert(!await p.locator('#awakening').isVisible())}
  assert.deepEqual(errors,[]);console.log(mode,'observed Fujino’s rig, real card art, hits, portrait, then one normal victory')
}finally{await browser.close();await new Promise(ok=>server.close(ok))}
