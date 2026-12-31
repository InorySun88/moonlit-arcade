// Optional real game + Chromium test: CHROMIUM_PATH=/path/to/chromium
// node check-fujino-guidance.mjs --browser (requires Playwright)
// --post-browser: actual Field Post artwork. --grille-browser: signed-game
// progression fixtures, both exploration orders, and the separate outer gate.
import assert from 'node:assert/strict'
import {createReadStream} from 'node:fs'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

// Inspect the rendered portrait layer, not the story data: keep the speaker
// zoom and the gate-sigh transform free to animate independently.
async function assertMirrored(img,expected){
  const rotate=await img.evaluate(el=>getComputedStyle(el).rotate)
  assert.equal(rotate,expected?'y 180deg':'none',await img.getAttribute('data-pose')+' portrait orientation')
}

async function checkPostPose(story,id){
  const img=story.locator('[data-pose="'+id+'"]')
  await img.waitFor()
  assert((await img.evaluate(async el=>{await el.decode();return el.currentSrc})).endsWith('/'+id+'.webp'))
  await assertMirrored(img,id==='yinling-pain'||id==='yinling')
  const box=await img.boundingBox(),stage=await story.locator('.storyArt').boundingBox()
  assert(box.x>=stage.x&&box.x+box.width<=stage.x+stage.width+1,'keep both hands on screen')
  if(id==='fujino-point'){
    const juzo=story.locator('.postSpeaker')
    await juzo.waitFor()
    const bow=await juzo.boundingBox()
    assert(bow.x+bow.width<=box.x+1,'Juzo’s ballista must not cover the gesture')
  }
  if(id==='yinling-pain'||id==='yinling'){
    assert(Math.abs(box.y-stage.y)<1&&box.height>stage.height,'crop the original portrait at the dialogue rail')
    assert(box.x+box.width/2>stage.x+stage.width/2,'Yinling faces Juzo from the right')
  }
  return box
}

// The Field Post and workshop both put Yinling on the right. Resume every
// workshop line she speaks through the same renderer and artwork as Continue.
// Only the saved page and completed insert are supplied; CSS determines facing.
async function checkWorkshopPortraits(page,url){
  // Test the dialogue surface alone, on a fresh game document; the completed
  // post-breach cutscene in the previous test must not race this fixture.
  await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(url+'/?save=manage&lang=zh')
  const rows=await page.evaluate(async()=>{
    const {awakening}=await import('./awakening.js')
    const {workshopScenes,workshopBeforeCue}=await import('./workshop-story-scenes.js')
    const dialog=document.querySelector('#awakening'),trip={},result=[]
    const ui=awakening(dialog,{trip,txt:(en,zh)=>zh,release(){}})
    for(const [id,pages] of Object.entries(workshopScenes)){
      for(const [i,[voice,text,,cue]] of pages.entries()){
        if(voice!=='yinling')continue
        trip.workshopPending=id
        trip.workshopStory={pending:id,page:i,cueDone:workshopBeforeCue.has(cue)?-1:i}
        if(!ui.workshop(id))throw Error('Workshop page did not open: '+id+':'+i)
        const img=dialog.querySelector('.yinling')
        await img.decode()
        const stage=dialog.querySelector('.storyArt').getBoundingClientRect(),box=img.getBoundingClientRect()
        result.push({id,i,text,line:dialog.querySelector('.storyText p').textContent,
          visible:box.width>0&&box.height>0,slot:(box.x+box.width/2-stage.x)/stage.width,
          pose:img.dataset.pose,rotate:getComputedStyle(img).rotate})
        ui.closePortrait()
      }
    }
    return result
  })
  assert(rows.length>0,'workshop has a hero portrait')
  for(const {id,i,text,line,visible,slot,pose,rotate} of rows){
    const label=id+' page '+(i+1)
    assert.equal(line,text,label);assert.equal(pose,'yinling',label)
    assert(visible&&slot>.5&&slot<1,label+' in the right slot')
    assert.equal(rotate,'y 180deg',label+' faces back into the scene')
  }
}

// This save was earned by walking a new game, then taking the gate-first
// route back to the post. No teleport or injected campaign flag is needed.
async function checkPostPortraits(browser,url,{mode,key,atPost}){
  const {fieldPostMeeting,returnToPost}=await import('./dist/field-post-story.js')
  const {standingPortrait}=await import('./dist/story-portraits.js')
  const ctx=await browser.newContext({viewport:{width:1024,height:460},deviceScaleFactor:.5,isMobile:true,hasTouch:true,locale:'zh-CN'})
  try{
    const p=await ctx.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000)
    await p.goto(url+'/moon.svg');await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,atPost])
    await p.goto(url+'/?mode='+mode,{waitUntil:'domcontentloaded'})
    await p.waitForSelector('body.ready',{timeout:150000});await p.locator('#play').click()
    await p.locator('#journey [data-act=interact]').first().click()
    const story=p.locator('#awakening[open][data-shot=post]'),art=story.locator('.postSpeaker')
    const checkPortraits=async(voice,withFujino)=>{
      await art.waitFor({state:'visible'});const src=await art.evaluate(async e=>{await e.decode();return e.currentSrc})
      assert(src.endsWith('/'+standingPortrait('juzo')+'.webp'))
      await assertMirrored(art,true)
      const right=story.locator(voice==='yinling'?'.yinling':'.fujino'),other=story.locator(voice==='yinling'?'.fujino':'.yinling')
      assert.equal(await other.isVisible(),false);assert.equal(await right.isVisible(),voice==='yinling'||withFujino)
      if(voice==='yinling'||withFujino){
        assert((await right.evaluate(async e=>{await e.decode();return e.currentSrc})).endsWith('/'+standingPortrait(voice==='yinling'?'yinling':'fujino')+'.webp'))
        await assertMirrored(right,voice==='yinling')
        const box=await right.boundingBox(),stage=await story.locator('.storyArt').boundingBox(),left=await art.boundingBox()
        assert(left.x+left.width*.55<stage.width*.5&&box.x+box.width*.5>stage.width*.5,'fixed left/right anchor')
      }
    }
    async function check(index){
      const [voice,zh,,cue]=fieldPostMeeting[index]
      assert.equal(await story.getAttribute('data-speaker'),voice)
      assert.equal(await story.locator('.storyText p').textContent(),zh)
      assert.equal(await story.evaluate(e=>e.hasAttribute('data-post-scan')),cue==='appraise')
      await checkPortraits(voice,index>=2)
      if(index===1){
        const ally=story.locator('.fujino');assert(!await ally.isVisible())
        assert((await ally.evaluate(async e=>{await e.decode();return e.currentSrc})).endsWith('/guide.webp'))
      }
      if(index===19||index===29){
        const hero=story.locator('.yinling');assert(!await hero.isVisible())
        assert((await hero.evaluate(async e=>{await e.decode();return e.currentSrc})).endsWith('/yinling.webp'))
      }
    }
    for(let i=0;i<fieldPostMeeting.length;i++){
      await check(i)
      if(i===2){await story.locator('.prev').click();await check(1);await story.locator('.advance').click();await check(2)}
      await story.locator('.advance').click()
    }
    for(const [voice,zh] of returnToPost){
      assert.equal(await story.getAttribute('data-speaker'),voice)
      assert.equal(await story.locator('.storyText p').textContent(),zh)
      await checkPortraits(voice,true)
      await story.locator('.advance').click()
    }
    assert.equal(await story.count(),0,'the ballista follows the last spoken line')
    await checkWorkshopPortraits(p,url)
    assert.deepEqual(errors,[]);console.log('Field Post: illustrated speakers, stage cue, Back and gate-first handoff passed.')
  }finally{await ctx.close()}
}
// Both saves came from the same actual new-game journey, either after the final
// line but before the shot, or after impact but before closing the aftermath.
async function checkPostContinue(browser,url,{mode,key,beforeImpact,afterImpact}){
  const ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:.5,isMobile:true,hasTouch:true,locale:'zh-CN'})
  try{
    const p=await ctx.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000)
    for(const [raw,stage] of [[beforeImpact,'volley'],[afterImpact,'after']]){
      await p.goto(url+'/moon.svg');await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,raw])
      await p.goto(url+'/?mode='+mode,{waitUntil:'domcontentloaded'})
      await p.waitForSelector('body.ready',{timeout:150000})
      // Use the game's normal Performance setting for the software-GPU smoke.
      // The animation still advances on real rendered frames, not a test clock.
      await p.locator('#quality').evaluate(select=>{select.value='0';select.dispatchEvent(new Event('input'))})
      await p.locator('#play').click()
      if(stage==='volley'){
        await p.waitForSelector('body.riding')
        assert.equal(await p.locator('#awakening[open]').count(),0,'17 spoken lines stay completed')
      }
      const story=p.locator('#awakening[open][data-shot=post]')
      await story.waitFor({timeout:300000})
      const {postChapters}=await import('./dist/field-post-chapters.js')
      for(const [i,[speaker,zh,,cue]] of postChapters.after.entries()){
        assert.equal(await story.getAttribute('data-speaker'),speaker)
        assert.equal((await story.locator('.who').textContent()).trim(),{yinling:'银绫',fujino:'藤乃',juzo:'重藏'}[speaker])
        assert.equal(await story.locator('.storyNotice').textContent(),'')
        assert.equal(await story.locator('.storyText p').textContent(),zh)
        assert.equal(await story.getAttribute('data-post-cue'),cue||'')
        if(cue==='point'){
          await checkPostPose(story,'fujino-point')
          await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready')
          await p.locator('#play').click();await story.waitFor()
          assert.equal(await story.locator('.storyText p').textContent(),zh)
          await checkPostPose(story,'fujino-point')
          await story.locator('.prev').click();await checkPostPose(story,'guide')
          await story.locator('.advance').click();await checkPostPose(story,'fujino-point')
          assert.equal(await story.locator('.storyText p').textContent(),zh)
        }
        if(i===postChapters.after.length-1)assert.match(await story.locator('.advance').innerText(),/迎战/)
        await story.locator('.advance').click()
      }
      await p.waitForSelector('body.fighting #adversaries button')
      const opening=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,key)
      assert.equal(opening.roomExploration.fieldPostPhase,undefined)
      assert.deepEqual([opening.battle.turn,opening.battle.enemies.length,...opening.battle.waves.map(w=>w.length)],[1,2,3,4])
      assert.equal(await story.count(),0)
      const meter=p.locator('.assistDock[data-owner=juzo] [role=meter]')
      await meter.waitFor()
      assert.equal(await meter.getAttribute('aria-valuenow'),'100')
      assert.equal(opening.battle.fieldPostAssist,'pending')
    }
    assert.deepEqual(errors,[]);console.log('Field Post: title Continue before/after impact resumes automatically without repeating the dialogue or breach.')
  }finally{await ctx.close()}
}
// Start from the actual battle handoff produced by the two full story routes,
// so the UI acceptance does not rerun the lengthy wall animation twice.
async function checkPostTrial(browser,url,{mode,key,trial}){
  const ctx=await browser.newContext({viewport:mode==='challenge'?{width:844,height:390}:{width:1100,height:600},
    deviceScaleFactor:.5,isMobile:mode==='challenge',hasTouch:mode==='challenge',locale:'zh-CN'})
  try{
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(60000)
    await p.goto(url+'/moon.svg');await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,trial])
    await p.goto(url+'/?mode='+mode,{waitUntil:'domcontentloaded'})
    await p.waitForSelector('body.ready',{timeout:150000});await p.locator('#play').click()
    const opening=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key)
    const A=p.locator('.assistDock[data-owner=juzo]'),btn=A.locator('[data-act=partyAssist]')
    await A.waitFor()
    assert.equal(await A.locator('[role=meter]').getAttribute('aria-valuenow'),'100')
    assert.equal(await A.locator('select').count(),0)
    assert.match(await A.innerText(),/重藏.*临时助战/s)
    // Reload BEFORE spending; still a mandatory demonstration, not a reset.
    await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready',{timeout:150000})
    const quality=mode==='challenge'?'0':'2'
    await p.locator('#quality').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},quality)
    await p.locator('#play').click();await A.waitFor()
    await p.waitForFunction(()=>{const b=document.querySelector('.assistDock[data-owner=juzo] [data-act=partyAssist]');return b?.classList.contains('assistFull')&&!b.hasAttribute('aria-disabled')&&!document.querySelector('#battle').classList.contains('busy')},null,{timeout:90000})
    assert.equal(await A.locator('[role=meter]').getAttribute('aria-valuenow'),'100')
    assert.equal(await A.locator('.assistAvailability').textContent(),'','normal run must load the actual Juzo rig before charging')
    const files=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>r.name.split('/').pop())
      .filter(n=>/^(?:juzo\.bin|Juzo(?:-Field)?\.glb)$/.test(n)))
    assert.deepEqual(files,[quality==='2'?'Juzo.glb':'Juzo-Field.glb'],'one requested body for the actual assist')
    await btn.click()
    await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.battle?.fieldPostAssist==='used',key)
    const paid=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key)
    assert.equal(paid.battle.assistCharge,0)
    assert.equal(paid.battle.turn,1)
    assert(!paid.worldState.flags.fujino_assist_token)
    assert.equal(paid.assistChoice,opening.assistChoice)
    assert.equal(paid.battle.events.filter(ev=>ev.type==='card-start'&&ev.assist==='juzo').length,1)
    await p.locator('.postAssistPortrait').waitFor({timeout:90000})
    assert((await p.locator('.postAssistPortrait').getAttribute('src')).endsWith('/juzo-standing.webp'))
    // Check actual completion, not just a committed action on disk.
    await p.waitForFunction(()=>!document.getElementById('battle').classList.contains('busy'),null,{timeout:120000})
    // Continue after that one paid presentation, never award a second hit.
    await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready',{timeout:150000})
    await p.locator('#play').click();await A.waitFor()
    assert.equal(await A.locator('[role=meter]').getAttribute('aria-valuenow'),'0')
    assert.equal(await btn.getAttribute('aria-disabled'),'true')
    assert.match(await A.innerText(),/继续当前回合/)
    assert.deepEqual(errors,[])
    console.log(mode+': actual Juzo rig, full forced gauge, one support, normal continuation and spent Continue.')
  }finally{await ctx.close()}
}
// Real campaign dispatch created this victory receipt; the player must dismiss
// the normal reward screen before the rest of chapter 01 and then chapter 02.
async function checkPostVictory(browser,url,{mode,key,victory}){
  const {postChapters}=await import('./dist/field-post-chapters.js')
  const ctx=await browser.newContext({viewport:mode==='challenge'?{width:844,height:390}:{width:1100,height:600},deviceScaleFactor:.6,
    hasTouch:mode==='challenge',locale:'zh-CN',reducedMotion:mode==='challenge'?'reduce':'no-preference'})
  try{
    const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
    p.setDefaultTimeout(60000)
    await p.goto(url+'/moon.svg');await p.evaluate(([k,raw])=>localStorage.setItem(k,raw),[key,victory])
    const start=async()=>{await p.goto(url+'/?mode='+mode,{waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready');await p.locator('#play').click()}
    await start()
    const story=p.locator('#awakening[open][data-shot=post]')
    assert(!await story.count());await p.locator('#resolution button').click()
    for(const scene of ['recovery','token']){
      for(const [i,[who,zh,,cue]] of postChapters[scene].entries()){
        await story.waitFor()
        // A dialogue-only reader skips no authored beats. Allow the actual,
        // existing gunner to cross the breach before Fujino's line appears.
        await p.waitForFunction(text=>document.querySelector('#awakening[open] .storyText p')?.textContent===text,zh)
        assert.equal(await story.getAttribute('data-speaker'),who)
        assert.equal((await story.locator('.who').textContent()).trim(),{yinling:'银绫',fujino:'藤乃',juzo:'重藏',help:''}[who])
        assert.equal(await story.locator('.storyNotice').textContent(),cue==='grant'?'获得助战令：藤乃。':'')
        if(cue==='depart')assert.equal(await story.getAttribute('data-post-cue'),'shrug')
        assert.equal(await story.locator('.storyText p').textContent(),zh)
        if(cue==='pain'||cue==='depart'||cue==='grant'){
          const pose=cue==='pain'?'yinling-pain':cue==='depart'?'fujino-shrug':null
          const before=pose&&await checkPostPose(story,pose)
          await start();await story.waitFor()
          assert.equal(await story.locator('.storyText p').textContent(),zh)
          if(pose)await checkPostPose(story,pose)
          if(cue==='pain'){
            await story.locator('.prev').click()
            assert.deepEqual(await checkPostPose(story,'yinling'),before,'hold framing between original half-body portraits')
            await story.locator('.advance').click();await checkPostPose(story,pose)
          }
          if(cue!=='pain')assert(!await story.locator('.prev').isEnabled(),'a committed exit or token cannot rewind')
        }
        if(postChapters[scene][i-1]?.[3]==='depart'){
          await story.locator('.prev').click();await checkPostPose(story,'fujino-shrug')
          assert(!await story.locator('.postSpeaker').isVisible(),'Back must not bring Juzo back')
          await story.locator('.advance').click();await checkPostPose(story,'guide')
          assert.equal(await story.locator('.storyText p').textContent(),zh)
        }
        if(scene==='token'||cue==='depart'){
          assert(!await story.locator('.postSpeaker').isVisible())
          if(who==='fujino'){
            assert(await story.locator('.fujino').isVisible()&&await story.locator('.yinling').isVisible())
            await assertMirrored(story.locator('.yinling'),false) // back on the left after Juzo leaves
            await assertMirrored(story.locator('.fujino'),false)
          }
        }
        await story.locator('.advance').click()
      }
    }
    await start()
    assert(!await story.count());assert(!await p.locator('#resolution button:visible').count())
    const saved=await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key)
    assert(saved.worldState.flags.field_post_juzo_departed&&saved.worldState.flags.fujino_assist_token)
    assert(!saved.roomExploration.fieldPostPhase);assert.deepEqual(errors,[])
    console.log(mode+': title → victory → both chapters, real portraits, persisted page and no duplicate token.')
  }finally{await ctx.close()}
}
// Enter through the actual title Continue with a save earned on the walking route.
async function checkGateScene(browser,url,{mode,key,atGate}){
  const ctx=await browser.newContext({viewport:{width:1024,height:460},deviceScaleFactor:.5,isMobile:true,hasTouch:true,locale:'zh-CN'})
  try{
    const p=await ctx.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(45000)
    await p.goto(url+'/moon.svg');await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,atGate])
    await p.goto(url+'/?mode='+mode,{waitUntil:'domcontentloaded'})
    await p.waitForSelector('body.ready',{timeout:150000});await p.locator('#play').click()
    await p.locator('#journey [data-act=interact]').first().click()
    const story=p.locator('#awakening[open][data-shot=gate]'),guest=story.locator('.gateGuest')
    await story.waitFor();assert.equal(await guest.getAttribute('src'),null,'the retired guest must not be requested')
    const speakers=[],cues=[]
    while(await story.count()){
      const who=await story.getAttribute('data-speaker')
      speakers.push(who)
      if(who==='unknown'){
        await p.waitForFunction(()=>getComputedStyle(document.querySelector('.storyArt .fujino')).opacity==='0')
        assert.equal(await story.locator('.who strong').textContent(),'不明身份')
      }
      if(await story.evaluate(e=>e.hasAttribute('data-gate-sigh')))cues.push(who)
      if((await story.locator('.storyText p').textContent())==='哦哦哦！真不愧是小凝！'){
        assert.equal(who,'fujino');assert.equal(await story.locator('.who strong').textContent(),'藤乃')
        assert(await story.locator('.fujino').evaluate(async e=>{await e.decode();return e.currentSrc.endsWith('/guide.webp')&&e.naturalWidth>0&&getComputedStyle(e).opacity!=='0'}))
        await assertMirrored(story.locator('.yinling'),false);await assertMirrored(story.locator('.fujino'),false)
        assert(!await guest.isVisible());await story.locator('.prev').click();await story.locator('.advance').click()
        assert.equal(await story.getAttribute('data-speaker'),'fujino');assert(!await guest.isVisible())
      }
      assert(speakers.length<=17)
      await story.locator('.advance').click()
    }
    assert.equal(speakers.length,mode==='challenge'?8:17);assert.equal(speakers.filter(id=>id==='unknown').length,3)
    assert(!speakers.includes('akari'));assert.deepEqual(cues,mode==='challenge'?[]:['fujino'])
    assert.deepEqual(errors,[])
  }finally{await ctx.close()}
}
// Old #168 saves must stay untouched in the previous namespace, including
// the lone backup case. Continue now requires explicit new-game handover.
async function checkLegacyGateTitle(browser,url,{mode,key},slots){
  for(const stage of ['gate','post']){
    const ctx=await browser.newContext({viewport:{width:844,height:390},deviceScaleFactor:.5,isMobile:true,hasTouch:true,locale:'zh-CN'})
    try{
      const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
      const old=key.replace('.v8','.v6')+(stage==='post'?'.backup':'')
      await p.goto(url+'/moon.svg')
      await p.evaluate(([k,v])=>localStorage.setItem(k,v),[old,slots[stage]])
      await p.goto(url+'/?mode='+mode,{waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready',{timeout:150000})
      assert.match(await p.locator('#play').innerText(),/开始新游戏/)
      assert.match(await p.locator('#campaignModeDetail').innerText(),/旧档不兼容/)
      await p.locator('#play').click()
      const story=p.locator('#awakening[open]');await story.waitFor()
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),key),null)
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),old),slots[stage])
      await story.locator('.skip').click()
      await p.waitForFunction(k=>!!localStorage.getItem(k),key)
      assert.equal(await p.evaluate(k=>localStorage.getItem(k),old),slots[stage])
      await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('body.ready',{timeout:150000})
      assert.match(await p.locator('#play').innerText(),/继续冒险/)
      assert.deepEqual(errors,[])
    }finally{await ctx.close()}
  }
  console.log(mode+': old post/gate primary/backup held until explicit new-game handover; fresh Continue passed.')
}
async function checkBarracksDiscovery(browser,url,{mode,key,grilleSaves}){
  const door=mode==='all-cards',lang=door?'zh':'en'
  const ctx=await browser.newContext({viewport:door?{width:1280,height:720}:{width:844,height:390},deviceScaleFactor:.5,
    isMobile:!door,hasTouch:!door,reducedMotion:'reduce',locale:door?'zh-CN':'en-US'})
  try{
    const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(60000)
    p.on('pageerror',e=>errors.push(e.message))
    const story=p.locator('#awakening[open][data-shot=grille]'),act=p.locator('#journey [data-act=interact]').first()
    async function begin(raw){
      await p.goto(url+'/moon.svg')
      await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,raw])
      await p.goto(url+'/?mode='+mode+'&lang='+lang,{waitUntil:'domcontentloaded'})
      await p.waitForSelector('body.ready',{timeout:150000})
      await p.locator('#quality').evaluate(e=>{e.value='0';e.dispatchEvent(new Event('input'))})
      assert.match(await p.locator('#play').innerText(),/继续冒险|Continue/);await p.locator('#play').click()
    }
    await begin(door?grilleSaves.beforeGrille:grilleSaves.beforeMechanism)
    assert.equal(await story.count(),0)
    await p.keyboard.down('w')
    try{await story.waitFor()}finally{await p.keyboard.up('w')}
    assert.equal(await story.getAttribute('data-speaker'),'yinling')
    assert.equal(await story.locator('.who strong').textContent(),door?'银绫':'Yinling')
    assert.equal(await story.locator('.storyText p').textContent(),door?
      '铁门关着……这附近应该有能打开它的机关吧？':'There’s a mechanism here. What happens if I move it?')
    const hero=story.locator('.yinling')
    assert(await hero.isVisible());await assertMirrored(hero,true);assert(await hero.evaluate(async e=>{await e.decode();return e.currentSrc.endsWith('/yinling.webp')&&e.naturalWidth>0}))
    assert(!await story.locator('.fujino').isVisible());assert(!await story.locator('.postSpeaker').isVisible())
    await story.locator('.advance').click()
    assert(!await story.count())
    if(door)await begin(grilleSaves.beforeMechanism)
    if(door)await p.keyboard.down('w')
    try{await act.filter({hasText:door?'扳动机关':'Operate the mechanism'}).waitFor()}finally{if(door)await p.keyboard.up('w')}
    assert(!await story.count()&&!await p.locator('#awakening[open]').count(),'second sighting is not a second dialogue')
    if(door)await p.keyboard.press('e');else await act.tap()
    await p.waitForFunction(zh=>document.querySelector('#toast').textContent===(zh?'某处的门开了。':'Somewhere, a gate opened.'),door)
    assert(!await story.count())
    const live=await p.evaluate(k=>localStorage.getItem(k),key)
    assert.equal(JSON.parse(live).state.roomExploration.wallDoors.barracks,true)
    await begin(live)
    assert(!await story.count());assert.equal(await act.filter({hasText:door?'扳动机关':'Operate the mechanism'}).count(),0)
    assert.deepEqual(errors,[])
    console.log(mode+': trusted movement, Yinling standing art, single line, system opening notice and reopened Continue passed.')
  }finally{await ctx.close()}
}
export async function checkBrowser(cases,oldSaves){
  const {chromium}=createRequire(import.meta.url)('playwright'),root=fileURLToPath(new URL('./dist',import.meta.url))
  const mime={'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}
  const server=createServer((req,res)=>{
    const f=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'))
    if(!f.startsWith(root+sep))return res.writeHead(403).end()
    const data=createReadStream(f);data.on('error',()=>res.writeHead(404).end())
    data.once('open',()=>{res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');data.pipe(res)})
  })
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  const url='http://127.0.0.1:'+server.address().port
  let browser
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
      args:['--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle='+(process.platform==='darwin'?'metal':'swiftshader'),'--disable-dev-shm-usage']})
    if(process.argv.includes('--legacy-post-browser')){
      for(const c of cases)await checkLegacyGateTitle(browser,url,c,oldSaves[c.mode]);return
    }
    if(process.argv.includes('--grille-browser')){
      for(const c of cases)await checkBarracksDiscovery(browser,url,c)
      for(const c of cases)await checkGateScene(browser,url,c)
      return
    }
    if(process.argv.includes('--gate-browser')){
      for(const c of cases)await checkGateScene(browser,url,c)
      return
    }
    if(process.argv.includes('--post-trial')){
      for(const c of cases)await checkPostTrial(browser,url,c);return
    }
    if(process.argv.includes('--post-resume')){
      await checkPostContinue(browser,url,cases.find(c=>c.mode==='challenge'))
      for(const c of cases)await checkPostVictory(browser,url,c);return
    }
    if(process.argv.includes('--post-browser')){
      await checkPostPortraits(browser,url,cases.find(c=>c.mode==='challenge'));return
    }
    for(const [i,{mode,key,gate,chapel,outerOpen}] of cases.entries()){
      const ctx=await browser.newContext({viewport:{width:844,height:450},deviceScaleFactor:.5,reducedMotion:'reduce'})
      try{
        const p=await ctx.newPage(),errors=[],other=cases[1-i].key
        p.setDefaultTimeout(45000);p.on('pageerror',e=>errors.push(e.message))
        // Hold just the next game animation callback, not browser painting,
        // pointer hit-testing, map selection, player state or input handlers.
        await p.addInitScript(()=>{
          const raf=window.requestAnimationFrame.bind(window)
          window.framesDrawn=0;window.holdGameFrame=false
          window.requestAnimationFrame=f=>f.name!=='animate'?raf(f):raf(function frame(t){
            if(window.holdGameFrame)return raf(frame)
            window.framesDrawn++;f(t)
          })
        })
        await p.goto(url+'/moon.svg')
        await p.evaluate(([key,raw,other])=>{
          localStorage.setItem(key,raw);localStorage.setItem(key+'.backup','prior backup')
          localStorage.setItem(other,'other mode');localStorage.setItem(other+'.backup','other mode backup')
        },[key,chapel,other])
        const readSave=()=>p.evaluate(keys=>keys.map(k=>localStorage.getItem(k)),[key,key+'.backup',other,other+'.backup'])
        await p.goto(url+'/?mode='+mode,{waitUntil:'domcontentloaded'})
        await p.waitForSelector('body.ready',{timeout:150000})
        assert.match(await p.locator('#play').innerText(),/Continue|继续冒险/)
        await p.locator('#play').click()
        const talk=p.locator('#talkFujino'),story=p.locator('#awakening'),chart=p.locator('#chart')
        const dialogOpen=()=>story.evaluate(e=>e.open)
        await talk.evaluate(e=>{
          if(typeof e.onclick!=='function')throw new Error('Expected the bound Fujino button')
          window.fujinoClicks=[]
          // Observe after the existing handler, without substituting for it.
          e.addEventListener('click',ev=>{
            if(ev.isTrusted)window.fujinoClicks.push({
              target:ev.target.closest('button')?.id,view:document.body.dataset.view,
              detail:ev.detail,opened:document.querySelector('#awakening').open,
            })
          })
        })
        const clicks=()=>p.evaluate(()=>window.fujinoClicks)
        const clickTalk=async()=>{
          const point=await p.waitForFunction(()=>{
            const e=document.querySelector('#talkFujino'),b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
            if(!e.hidden&&b.width&&e.contains(document.elementFromPoint(x,y)))return {x,y}
          },null,{polling:100})
          try{const {x,y}=await point.jsonValue();await p.mouse.click(x,y)}
          finally{await point.dispose()}
        }
        await clickTalk()
        assert.deepEqual(await clicks(),[{target:'talkFujino',view:'walk',detail:1,opened:true}],
          'control: a trusted click on the real button opens dialogue while walking')
        assert(await story.locator('.talkChoices').isVisible());await story.locator('.chat').click()
        assert((await story.locator('.storyText p').innerText()).length>0)
        await story.locator('.advance').click()
        await p.keyboard.press('t');assert(await story.locator('.talkChoices').isVisible());await story.locator('.skip').click()
        await p.keyboard.press('m');await p.locator('#direct').uncheck()
        await chart.getByRole('button',{name:'主线指路',exact:true}).click()
        await p.waitForFunction(()=>!document.querySelector('#wallGuide').hidden)
        await p.keyboard.press('m');await p.locator('#direct').check()
        const land=p.locator('#landmarks button').filter({hasText:/外墙城门|外城门/}).first()
        const frames=await p.evaluate(()=>{holdGameFrame=true;return framesDrawn}),before=await readSave()
        assert.equal(await talk.getAttribute('hidden'),null)
        const stale=await talk.boundingBox();assert(stale,'button still laid out before travel')
        await land.click();if(await chart.isVisible())await land.click()
        assert.equal(await p.locator('body').getAttribute('data-view'),'tour')
        assert.match(await p.locator('#room').textContent(),/外墙城门|外城门/)
        assert.equal(await talk.getAttribute('hidden'),null,'old button still has the pre-tour frame state')
        await p.keyboard.press('t')
        assert.equal(await dialogOpen(),false,'T cannot start dialogue before the first tour frame')
        const count=(await clicks()).length
        assert.equal(await talk.evaluate(e=>getComputedStyle(e).display),'none')
        await p.mouse.click(stale.x+stale.width/2,stale.y+stale.height/2)
        assert.equal((await clicks()).length,count,'the normal CSS keeps the button from receiving clicks')
        assert.equal(await dialogOpen(),false)
        // Remove just the synchronous CSS shield. Keep the old button, the
        // paused game frame and the real tour and input handlers untouched.
        const reveal=await p.addStyleTag({content:'body[data-view=tour] #talkFujino:not([hidden]){display:block!important}'})
        try{
          await clickTalk()
          assert.deepEqual((await clicks()).slice(count),[{target:'talkFujino',view:'tour',detail:1,opened:false}],
            'trusted click must reach the stale button, and the tour handler must reject it')
          assert.equal(await dialogOpen(),false)
        }finally{await reveal.evaluate(style=>style.remove())}
        assert.equal(await talk.evaluate(e=>getComputedStyle(e).display),'none','normal CSS restored')
        assert.equal(await p.evaluate(()=>framesDrawn),frames)
        assert.equal(await p.locator('body').getAttribute('data-view'),'tour');assert.deepEqual(await readSave(),before)
        await p.locator('#leaveTour').click();assert.equal(await p.locator('body').getAttribute('data-view'),'walk')
        assert.deepEqual(await readSave(),before);await p.evaluate(()=>{holdGameFrame=false})
        await p.keyboard.press('t');assert(await story.locator('.talkChoices').isVisible());assert.deepEqual(errors,[])
        // A completed gate no longer provides a world-side actor, action or map pin.
        // Party replaces its optional services, not its mandatory first encounter.
        for(const [raw,open] of [[outerOpen,true],[gate,false]]){
          await p.goto(url+'/moon.svg');await p.evaluate(([k,v])=>localStorage.setItem(k,v),[key,raw])
          await p.goto(url+'/?mode='+mode+'&lang=zh',{waitUntil:'domcontentloaded'})
          await p.waitForSelector('body.ready',{timeout:150000});await p.locator('#play').click()
          const party=p.locator('#journey [data-act=party]');await party.waitFor();assert(await talk.isHidden())
          await party.click();assert.equal(await story.locator('#sceneTitle').innerText(),'队伍 · 藤乃')
          await story.locator('.friendship').click();assert(await p.locator('#friendship[open]').isVisible())
          await p.locator('.bondBack').click();await story.locator('.chat').click()
          if(!open)assert.match(await story.locator('.storyText p').innerText(),/系缰中庭.*南/)
          await story.locator('.advance').click();await p.keyboard.press('m');await chart.waitFor()
          assert.equal(await p.locator('#landmarks button').filter({hasText:/藤乃/}).count(),0)
          await p.locator('#direct').uncheck();await chart.getByRole('button',{name:'主线指路',exact:true}).click()
          if(!open)await p.waitForFunction(()=>document.querySelector('#wallGuide').textContent.includes('运酒暗门'))
        }
        assert.deepEqual(errors,[])
        console.log(mode+': party replaced completed gate without stale marker; native T and pointer at Fujino, map destination, pre-draw tour inputs and unaltered save passed.')
      }finally{await ctx.close()}
    }
  }finally{await browser?.close();await new Promise(ok=>server.close(ok))}
}
