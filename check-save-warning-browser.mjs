// Called by check-campaign-modes.mjs --browser. All storage belongs to disposable
// browser contexts on the test server. Never run a storage probe against a player origin.
import assert from 'node:assert/strict'

export async function checkBattleSaveNotice(browser,url,run,saveSlot){
  const fixtures={}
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

  // Archive values are generated fixtures. v8 must neither read their contents
  // to make room nor change them; same data in two isolated modes exercises both keys.
  const retained={'eclipse.moonlit.camera.distance':'5','eclipse.moonlit.wet-reflections':'off'}
  for(const [mode,{battle,approach}] of Object.entries(fixtures)){
    const old=saveSlot(mode).replace('.v8','.v7')
    retained[old]=battle;retained['workshop-ruins-preview-v2:'+old]=approach
  }
  for(const [mode,{approach}] of Object.entries(fixtures)){
    const ctx=await browser.newContext({viewport:{width:864,height:414},deviceScaleFactor:1,reducedMotion:'reduce'})
    try{
      const page=await ctx.newPage(),key=saveSlot(mode),pad='qa.save-notice.temporary-space'
      const errors=[];page.on('pageerror',e=>errors.push(e.message))
      page.setDefaultTimeout(120000)
      // Delegate to the native storage method. Observe only this campaign slot, never invent an exception.
      await page.addInitScript(key=>{
        window.qaSave={last:null,errors:[]}
        const write=Storage.prototype.setItem
        Storage.prototype.setItem=function(k,v){
          const watched=k===key&&this===localStorage
          try{const result=write.call(this,k,v);if(watched)qaSave.last=v;return result}
          catch(e){if(watched)qaSave.errors.push(e.name);throw e}
        }
      },key)
      await page.route('**/quota-fixture',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Fresh save-test origin</title>'}))
      await page.goto(url+'/quota-fixture')
      await page.evaluate(({retained,key,approach,pad})=>{
        if(localStorage.length)throw Error('A new, empty browser context is required')
        for(const [k,v] of Object.entries(retained))localStorage.setItem(k,v)
        localStorage.setItem(key,approach)
        let lo=0,hi=8*1024*1024,quota=false
        while(lo<hi){
          const n=Math.ceil((lo+hi)/2)
          try{localStorage.setItem(pad,'x'.repeat(n));lo=n}
          catch(e){if(e.name!=='QuotaExceededError')throw e;quota=true;hi=n-1}
        }
        if(!quota||lo<65536)throw Error('Expected native storage quota with spare room')
        localStorage.setItem(pad,'x'.repeat(lo-65536))
      },{retained,key,approach,pad})

      const zh=mode==='challenge',warning=page.locator('#saveWarning'),keyState=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key)
      const preserved=async()=>assert(await page.evaluate(archive=>Object.entries(archive).every(([k,v])=>localStorage.getItem(k)===v),retained))
      const enter=async()=>{await page.locator('body.ready #play').click();await page.waitForFunction(()=>document.body.dataset.view==='walk')}
      const fight=async()=>{
        await page.keyboard.down('w')
        try{await page.locator('body.fighting #battleLesson[data-step=hp]').waitFor()}finally{await page.keyboard.up('w')}
        await warning.waitFor()
        assert.match(await warning.innerText(),zh?/空间不足.*原档已保留/:/Storage is full.*previous save is unchanged/)
        assert.equal(await page.locator('#journey').isVisible(),false)
        assert.equal(await warning.evaluate(e=>getComputedStyle(e).pointerEvents),'none')
        assert(await page.evaluate(k=>qaSave.errors.includes('QuotaExceededError')&&qaSave.last===localStorage.getItem(k),key))
        assert(!(await keyState()).battle);await preserved()
      }
      await page.goto(url+'/?mode='+mode+'&lang='+(zh?'zh':'en'),{waitUntil:'domcontentloaded'})
      await enter();assert.equal(await warning.textContent(),'');await fight()
      // Continue recovers the previous exploration, not the unsaved fight.
      await page.reload({waitUntil:'domcontentloaded'});await enter()
      assert(!await page.locator('body.fighting').count());assert(!(await keyState()).battle)
      assert.equal(await warning.textContent(),'');await fight()
      // Free ONLY synthetic pad bytes. That alone isn't a successful save.
      await page.evaluate(k=>localStorage.removeItem(k),pad);assert(await warning.isVisible())
      await page.locator('#battleLesson [data-act=guideNext]').click()
      await page.locator('#battleLesson[data-step=card]').waitFor()
      await page.waitForFunction(()=>!document.querySelector('#saveWarning').textContent)
      assert.equal((await keyState()).battle.turn,1);await preserved()
      await page.reload({waitUntil:'domcontentloaded'});await enter()
      await page.locator('body.fighting #battleLesson[data-step=card]').waitFor()
      assert.equal((await keyState()).battle.turn,1);assert.equal(await warning.textContent(),'');await preserved()
      assert.deepEqual(errors,[])
      console.log(mode+': native quota warning visible in tutorial battle, last good Continue and successful retry verified.')
    }finally{await ctx.close()}
  }
}
