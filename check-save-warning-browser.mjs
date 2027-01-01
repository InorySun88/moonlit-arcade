import {checkTerminalRetry} from './check-terminal-retry-browser.mjs'
// CI: check-retired-save-webdriver.mjs --quota; also callable via check-campaign-modes.mjs --browser.
// All storage belongs to disposable
// browser contexts on the test server. Never run a storage probe against a player origin.
import assert from 'node:assert/strict'

const originalSize={width:864,height:414}
// Resize the real failed-save UI rather than testing a fabricated banner.
// Bounding boxes catch visual occlusion even when pointer-events is none.
async function clearLayout(page,mode,selectors){
  const message=await page.locator('#saveWarning').textContent()
  assert(message)
  await page.evaluate(()=>{
    window.qaNoticeChanges=0
    window.qaNoticeObserver?.disconnect()
    window.qaNoticeObserver=new MutationObserver(records=>{window.qaNoticeChanges+=records.length})
    window.qaNoticeObserver.observe(document.querySelector('#saveWarning'),{childList:true,characterData:true,subtree:true})
  })
  for(const [width,height] of [[864,414],[640,360],[568,320],[1280,720],[390,844]]){
    await page.setViewportSize({width,height})
    await page.waitForFunction(()=>Math.abs(document.querySelector('#saveWarning').getBoundingClientRect().height+8-parseFloat(document.body.style.getPropertyValue('--save-warning-space')))<2)
    const overlaps=await page.evaluate(selectors=>{
      const e=document.querySelector('#saveWarning'),r=e.getBoundingClientRect(),hits=[]
      if(!e.textContent||!e.checkVisibility())hits.push('missing real warning')
      if(r.top<0||r.left<0||r.bottom>innerHeight||r.right>innerWidth||e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1||parseFloat(getComputedStyle(e).fontSize)<12)hits.push('warning unreadable or outside screen')
      for(const el of document.querySelectorAll(selectors)){
        if(!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))continue
        const b=el.getBoundingClientRect()
        if(Math.min(r.right,b.right)-Math.max(r.left,b.left)>.5&&Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)>.5)hits.push((el.id||el.className||el.tagName)+': '+JSON.stringify(b.toJSON()))
      }
      return hits
    },selectors)
    assert.deepEqual(overlaps,[],mode+' '+width+'x'+height+' '+selectors)
  }
  await page.setViewportSize(originalSize)
  assert.equal(await page.locator('#saveWarning').textContent(),message)
  assert.equal(await page.evaluate(()=>{window.qaNoticeObserver.disconnect();return window.qaNoticeChanges}),0)
}

async function fillStorage(page,{retained,key,approach,pad,spare}){
  await page.evaluate(({retained,key,approach,pad,spare})=>{
    if(localStorage.length)throw Error('A new, empty browser context is required')
    for(const [k,v] of Object.entries(retained))localStorage.setItem(k,v)
    if(approach!==null)localStorage.setItem(key,approach)
    let lo=0,hi=8*1024*1024,quota=false
    while(lo<hi){
      const n=Math.ceil((lo+hi)/2)
      try{localStorage.setItem(pad,'x'.repeat(n));lo=n}
      catch(e){if(e.name!=='QuotaExceededError')throw e;quota=true;hi=n-1}
    }
    if(!quota||lo<spare)throw Error('Expected native storage quota')
    localStorage.setItem(pad,'x'.repeat(lo-spare))
  },{retained,key,approach,pad,spare})
}

// Same-tab Settings → title → Continue is a different code path from reload.
// Verify a fresh deal, rather than accidentally resuming a parked turn.
export async function checkCheckpointMenu(page,key,pre,enter){
  const hp=page.locator('body.fighting #battleLesson[data-step=hp]')
  await hp.waitFor();await page.locator('#battleLesson [data-act=guideNext]').click()
  await page.locator('#battleLesson[data-step=card]').waitFor()
  const durable=()=>page.evaluate(k=>localStorage.getItem(k),key)
  assert.equal(await durable(),pre)
  await page.locator('#arenaTools [data-act=settings]').click();await page.locator('#restart').click()
  await page.locator('body.ready[data-view=title] #play').waitFor()
  await enter();const restart=page.locator('#journey [data-act=interact]')
  await restart.waitFor();assert(!await page.locator('body.fighting').count());assert.equal(await durable(),pre)
  await restart.click();await hp.waitFor();assert.equal(await durable(),pre)
}
export const quotaFixturePath='/quota-fixture'
export async function checkBattleSaveNotice(browser,url,run,saveSlot,{serverRoutes=false,quotaShard='both'}={}){
  assert(['both','challenge','all-cards'].includes(quotaShard),'Unknown quota shard')
  const fixtures={},completed=[]
  // Walk two real new games up to the tutorial encounter; no hand, HP, battle or save injected into game code.
  for(const mode of ['challenge','all-cards']){
    const key=saveSlot(mode),store=new Map()
    const journey=run(mode,221,{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)})
    const p={...journey.begin({newGame:true,teach:true})};journey.enter(p,0)
    let approach
    for(let i=0;i<310&&!journey.state.battle;i++){
      journey.map.walk(p,0,-.055,.29,(x,z,from)=>journey.guardBoundary(x,z,from))
      journey.enter(p,0);journey.fieldContact(p,0,51+i*.02)
      if(i===236){assert(!journey.state.battle&&journey.save(p,0));approach=store.get(key)}
    }
    assert(approach);assert.equal(journey.state.battle?.worldEventId,'encounter_early_flow_guard')
    fixtures[mode]={approach,battle:store.get(key)};journey.suspend()
  }

  // Archive values are generated fixtures in protected v6 main/backup slots.
  // Unlike the 12 explicitly retired slots, these are excluded from the new
  // consent screen; quota still fails with unrelated retained data. v8 must
  // neither discard these bytes nor change them to make room.
  const retained={'eclipse.moonlit.camera.distance':'5','eclipse.moonlit.wet-reflections':'off'}
  for(const [mode,{battle,approach}] of Object.entries(fixtures)){
    const old=saveSlot(mode).replace('.v8','.v6')
    retained[old]=battle;retained[old+'.backup']=approach
  }
  // Cross-mode v6 originals/backups and both preferences must be present even in a single-mode run.
  const archives=['challenge','all-cards'].flatMap(m=>{
    const k=saveSlot(m).replace('.v8','.v6');return [k,k+'.backup']
  })
  for(const k of [...archives,'eclipse.moonlit.camera.distance','eclipse.moonlit.wet-reflections']){
    assert(typeof retained[k]==='string'&&retained[k].length>0,'Missing protected quota fixture: '+k)
  }
  for(const [mode,{approach}] of Object.entries(fixtures)){
    if(quotaShard!=='both'&&quotaShard!==mode)continue // both v6 archives above remain part of every scenario
    const ctx=await browser.newContext({viewport:{width:864,height:414},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'})
    try{
      const page=await ctx.newPage(),key=saveSlot(mode),pad='qa.save-notice.temporary-space'
      const errors=[];page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(120000)
      // Delegate to the native storage method. Observe only this campaign slot, never invent an exception.
      await page.addInitScript(key=>{
        window.qaSave={last:null,errors:[],startFail:0}
        const write=Storage.prototype.setItem
        Storage.prototype.setItem=function(k,v){
          const watched=k===key&&this===localStorage
          try{const result=write.call(this,k,v);if(watched)qaSave.last=v;return result}
          catch(e){if(watched){qaSave.errors.push(e.name);if(JSON.parse(v).encounterStart)qaSave.startFail++}throw e}
        }
      },key)
      if(!serverRoutes)await page.route('**'+quotaFixturePath,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Fresh save-test origin</title>'}))
      await page.goto(url+quotaFixturePath)
      await fillStorage(page,{retained,key,approach,pad,spare:65536})

      const zh=mode==='challenge',warning=page.locator('#saveWarning'),keyState=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key)
      const preserved=async()=>assert(await page.evaluate(archive=>Object.entries(archive).every(([k,v])=>localStorage.getItem(k)===v),retained))
      const enter=async()=>{await page.locator('body.ready #play').click();await page.waitForFunction(()=>document.body.dataset.view==='walk')}
      const refused=async()=>{
        // Leave enough room to boot normally; exhaust only our own synthetic
        // pad on the field, so a genuinely larger prebattle write is refused.
        await page.evaluate(k=>{
          const base=localStorage.getItem(k);let lo=0,hi=131072
          while(lo<hi){const n=Math.ceil((lo+hi)/2);try{localStorage.setItem(k,base+'x'.repeat(n));lo=n}catch(e){if(e.name!=='QuotaExceededError')throw e;hi=n-1}}
          localStorage.setItem(k,base+'x'.repeat(lo))
        },pad)
        await page.keyboard.down('w')
        try{await page.waitForFunction(()=>qaSave.startFail>0)}finally{await page.keyboard.up('w')}
        await warning.waitFor()
        assert.match(await warning.innerText(),zh?/空间不足.*原档已保留/:/Storage is full.*previous save is unchanged/)
        assert(!await page.locator('body.fighting').count(),'entering a fight without a durable checkpoint')
        assert.equal(await warning.evaluate(e=>getComputedStyle(e).pointerEvents),'none')
        assert.equal(await warning.getAttribute('role'),'status');assert.equal(await warning.getAttribute('aria-atomic'),'true')
        assert(await page.evaluate(k=>qaSave.errors.includes('QuotaExceededError')&&!!localStorage.getItem(k)&&!JSON.parse(localStorage.getItem(k)).encounterStart,key))
        assert(!(await keyState()).battle);await preserved()
      }
      await page.goto(url+'/?mode='+mode+'&lang='+(zh?'zh':'en'),{waitUntil:'domcontentloaded'})
      await enter();await refused()
      await clearLayout(page,mode,'#top .place,#top nav button,#journey .file,#journey .fieldMenu button,#journey .guide,#minimap,#wallGuide,#touch #stick,#touch button,#quick button,#journey .prompt')
      await page.locator('#configBtn').click();await page.locator('#restart').click()
      await page.locator('body.ready[data-view=title] #play').waitFor()
      assert(await warning.isVisible())
      await clearLayout(page,mode,'#top .brand,#top nav button,#title h1,#campaignModes,#campaignModeDetail,#play,#fly,#language')
      // A second cold refusal must not create a midbattle save or override
      // any unaffected slot. Free only our padding and retry the real entry.
      await page.evaluate(k=>localStorage.setItem(k,localStorage.getItem(k).slice(0,-65536)),pad)
      await page.reload({waitUntil:'domcontentloaded'});await enter();await refused()
      await page.evaluate(k=>localStorage.removeItem(k),pad)
      await page.keyboard.down('w')
      try{await page.locator('body.fighting #battleLesson[data-step=hp]').waitFor()}finally{await page.keyboard.up('w')}
      const pre=await page.evaluate(k=>localStorage.getItem(k),key)
      assert(JSON.parse(pre).encounterStart?.kind==='fixed'&&!JSON.parse(pre).state.battle)
      await page.waitForFunction(()=>!document.querySelector('#saveWarning').textContent&&document.body.style.getPropertyValue('--save-warning-space')==='0px')
      await page.locator('#battleLesson [data-act=guideNext]').click();await page.locator('#battleLesson[data-step=card]').waitFor()
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),pre);await preserved()
      await page.reload({waitUntil:'domcontentloaded'});await enter()
      assert(!await page.locator('body.fighting').count())
      await page.locator('#journey [data-act=interact]').click();await page.locator('body.fighting #battleLesson[data-step=hp]').waitFor()
      assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),pre);await preserved()
      await checkCheckpointMenu(page,key,pre,enter);await preserved()
      assert.deepEqual(errors,[])
      console.log(mode+': real native quota blocks entry, previous save survives, retry stores only the prebattle checkpoint; actual cold Continue restarts the untouched tutorial.')
    }finally{await ctx.close()}
    await checkTerminalRetry(browser,url,run,saveSlot,mode,mode==='challenge'?'win':'lose',{serverRoutes})
    completed.push(mode) // the browser assertions and cleanup both succeeded
  }
  if(quotaShard==='challenge')return completed
  // A newly started campaign can also fail its very first exploration save.
  // Use a separate disposable origin context; no deletion or fake exception.
  const mode='all-cards',ctx=await browser.newContext({viewport:originalSize,isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'})
  try{
    const page=await ctx.newPage(),key=saveSlot(mode),pad='qa.save-notice.temporary-space'
    page.setDefaultTimeout(120000)
    if(!serverRoutes)await page.route('**'+quotaFixturePath,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Fresh save-test origin</title>'}))
    await page.goto(url+quotaFixturePath)
    await fillStorage(page,{retained,key,approach:null,pad,spare:0})
    await page.goto(url+'/?mode='+mode+'&lang=en',{waitUntil:'domcontentloaded'})
    await page.locator('body.ready #play').click()
    await page.locator('#awakening .skip').click()
    await page.locator('body[data-view=walk] #journey .file').waitFor()
    const warning=page.locator('#saveWarning')
    await warning.waitFor()
    assert.match(await warning.innerText(),/Storage is full.*Latest progress not saved.*Keep this page open/)
    assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null)
    await clearLayout(page,mode,'#top .place,#top nav button,#journey .file,#journey .fieldMenu button,#journey .guide,#minimap,#wallGuide,#touch #stick,#touch button,#quick button,#journey .prompt')
    assert(await page.evaluate(archive=>Object.entries(archive).every(([k,v])=>localStorage.getItem(k)===v),retained))
    console.log('New campaign: real quota failure retains all archive keys and keeps the exploration warning clear of controls.')
  }finally{await ctx.close()}
  completed.push('first-failure')
  return completed
}
