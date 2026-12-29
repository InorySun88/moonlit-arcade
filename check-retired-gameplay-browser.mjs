// Optional: CHROMIUM_PATH=/path/to/chromium node check-retired-gameplay.mjs --browser
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {resolve,sep,extname} from 'node:path'
export async function checkBrowser(fixtures){
 const {chromium}=createRequire(import.meta.url)('playwright')
 const dist=fileURLToPath(new URL('./dist',import.meta.url))
 const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),f=resolve(dist,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)))
  if(!f.startsWith(dist+sep))return res.writeHead(404).end()
  const s=fs.createReadStream(f);s.on('error',()=>res.writeHead(404).end());s.on('ready',()=>{res.setHeader('Content-Type',mime[extname(f)]||'application/octet-stream');s.pipe(res)})
 })
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
 let browser
 try{
  const origin='http://127.0.0.1:'+server.address().port
  for(const fixture of fixtures){
   browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']})

   const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,reducedMotion:'reduce'})
   const errors=[];page.on('pageerror',e=>errors.push(e.message))
   page.setDefaultTimeout(90_000)
   // UI-only regression: retain the production title, scene/state initialization
   // and all DOM/input handlers. Skip GPU compositing and continuous idle redraw
   // so four profiles can be exercised with a software renderer. No FPS or
   // pixel-rendering claim is made by this check.
   await page.route('**/game.js',async route=>{
    const response=await route.fetch(),source=await response.text(),idle='if(!document.hidden&&!paused())draw('
    assert.equal(source.split(idle).length,2)
    assert.equal(source.split('pipeline3d.render(').length,3)
    await route.fulfill({response,body:source.replace(idle,'if(duel.active&&!document.hidden&&!paused())draw(').replaceAll('pipeline3d.render(','void(')})
   })
   await page.addInitScript(({key,raw})=>{localStorage.setItem(key,raw)},fixture)
   await page.goto(origin+'/?mode='+fixture.mode,{waitUntil:'domcontentloaded',timeout:120_000})
   await page.waitForFunction(()=>document.body.classList.contains('ready'))
   await page.locator('#play').click()
   if(fixture.battle){
    const bar=page.locator('#remedies')
    await bar.locator('[data-act="steal"]').waitFor({state:'visible'})
    assert.equal(await bar.locator('[data-act="charm"]').count(),0)
    const steal=bar.locator('[data-act="steal"]')
    if(fixture.mode==='challenge'){
     assert(await steal.isEnabled());await steal.click()
     await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.battle?.aux?.steal,fixture.key)
    }else{
     assert.equal(await steal.getAttribute('aria-disabled'),'true')
     assert.match(await steal.getAttribute('title'),/破盾|破甲/)
     assert(await bar.locator('[data-act="draw"]').isEnabled())
    }
   }else{
    await page.locator('[data-act="gear"]').first().waitFor({state:'visible'})
    await page.keyboard.press('b')
    const menu=page.locator('#satchel[open]');await menu.waitFor()
    assert.equal(await menu.locator('[data-do^="smith "],[data-do^="forge "]').count(),0)
    await menu.locator('[data-do="upgrade '+fixture.weapon+'"]').click()
    await menu.locator('[data-do="tab bag"]').click()
    const text=await menu.innerText()
    assert.match(text,/偷盗突破素材/);assert.match(text,/残月战利品/)
    assert.doesNotMatch(text,/魅惑|通用绿卡/);assert.equal(await menu.locator('[data-do="exchange lord_0 common"]').count(),0)
    await menu.locator('[data-do="upgradeSkill steal"]').click()
    const s=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,fixture.key)
    assert.equal(s.items.find(x=>x.uid===fixture.weapon).upgrade,1);assert.equal(s.materials,7)
    assert.equal(s.skillGrowth.steal.level,2);assert.equal(s.souls.green.green_steal,3)
    // A retained settle callback can keep the entire detached editor alive.
    // Only keep a WeakRef in the probe; the dialog may hold a draft, not its view.
    await menu.locator('[data-do="tab deck"]').click()
    const editor=await page.evaluateHandle(()=>new WeakRef(document.querySelector('#deckEditor')))
    await menu.locator('[data-do="tab bag"]').click()
    const cdp=await page.context().newCDPSession(page)
    try{
     await cdp.send('HeapProfiler.collectGarbage')
     assert(await editor.evaluate(ref=>!ref.deref()),'detached deck editor still rooted from the bag')
    }finally{await editor.dispose();await cdp.detach()}
    await menu.locator('[data-do="close"]').click()
    await page.waitForFunction(()=>{const d=document.querySelector('#satchel');return !d.open&&!d.childElementCount})
    assert.equal(await page.evaluate(()=>document.activeElement.id),'game')
   }
   assert.deepEqual(errors,[]);await browser.close();browser=null
   console.log('Chromium',fixture.mode,fixture.battle?'battle HUD / Steal':'inventory / statue upgrade / dedicated materials')
  }
 }finally{await browser?.close();await new Promise(ok=>server.close(ok))}
}
