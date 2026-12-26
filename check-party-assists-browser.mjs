// CHROMIUM_EXECUTABLE=/path/to/chromium node check-party-assists-browser.mjs [challenge|all-cards|--fox] [--hot|--cold]
// Generate an ordinary game save using the actual tutorial, altar and legal
// throne-room attacks, then Continue and press the real HUD control.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,createReadStream,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {resolve,join,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {saveSlot} from './dist/save-slots.js'
const {chromium}=createRequire(import.meta.url)('playwright')
const fox=process.argv.includes('--fox'),mode=fox||process.argv.includes('all-cards')?'all-cards':'challenge',slot=saveSlot(mode)
const cold=process.argv.includes('--cold'),hot=process.argv.includes('--hot')
assert(!(fox&&hot))
const tmp=mkdtempSync(join(tmpdir(),'moonlit-assist-test-')),file=join(tmp,'continue.json')
const dir=fileURLToPath(new URL('.',import.meta.url)),root=join(dir,'dist')
const run=spawnSync(process.execPath,[join(dir,'check-party-assists.mjs'),mode,...(fox?[]:['--fixture',file,...(hot?['--hot']:[])])],{cwd:dir,stdio:'inherit',env:{...process.env,...(fox?{ASSIST_FOX_FIXTURE:file}:{})}})
assert.equal(run.status,0)
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'}
const banned=/(^|\/)(music|audio|bgm|soundtracks?)(\/|$)|\.(mp[234]|m4[av]|wav|aac|flac|ogg|opus|webm|midi?)$/i
const server=createServer((req,res)=>{
  const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'))
  if(!path.startsWith(root+sep)||banned.test(path))return res.writeHead(404).end()
  if(path.endsWith('/music-box.css'))return res.writeHead(200,{'content-type':'text/css'}).end()
  const stream=createReadStream(path);stream.on('error',()=>res.writeHead(404).end());stream.once('ready',()=>{res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');stream.pipe(res)})
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--no-zygote','--single-process','--renderer-process-limit=1','--num-raster-threads=1','--disable-background-networking','--disable-extensions','--disable-accelerated-2d-canvas','--mute-audio','--disable-audio-output','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  const mobile=mode==='challenge',ctx=await browser.newContext({viewport:mobile?{width:844,height:390}:{width:1040,height:600},
    hasTouch:mobile,isMobile:mobile,deviceScaleFactor:.6,reducedMotion:'reduce',serviceWorkers:'block'})
  const url='http://127.0.0.1:'+server.address().port+'/?mode='+mode
  await ctx.route('**/*',r=>{const u=new URL(r.request().url())
    // No audio catalogue or music file is needed for this combat-only test.
    // Keep the music menu disconnected; do not read it or request any media.
    if(u.origin===new URL(url).origin&&u.pathname==='/music-box.js')return r.fulfill({contentType:'text/javascript',body:'export function bindMusicBox(){return {sync(){},refresh(){},hidden(){}}}'})
    if((u.protocol==='blob:'||u.protocol==='data:')&&r.request().resourceType()==='image')return r.continue()
    return u.origin===new URL(url).origin&&!['media'].includes(r.request().resourceType())&&!banned.test(u.pathname)?r.continue():r.abort()})
  // A real late/failed asset, not a test character model or a readiness flag.
  // Switching away or loading the save while waiting must not arm a future cast.
  let requests=0,firstAt=0,passFirst,passRetry
  const first=new Promise(r=>passFirst=r),retry=new Promise(r=>passRetry=r)
  if(cold||fox)await ctx.route('**/art/awakening/fujino.bin',async route=>{
    const n=++requests
    try{
      if(n===1){firstAt=Date.now();await first}
      if(cold&&n===2)return await route.fulfill({status:503,body:'fixture: unavailable'})
      if(cold&&n===3)await retry
      await route.continue()
    }catch{} // pagehide may already have cancelled this request
  })
  // Read-only probe after the authored duel rig and camera have updated.
  // Neither the actor, the camera, the action, nor the save is modified.
  await ctx.route('**/duel.js',async route=>{
    const res=await route.fetch(),src=await res.text(),mark='camera.updateProjectionMatrix();camera.updateMatrixWorld()'
    assert(src.includes(mark))
    await route.fulfill({response:res,body:src.replace(mark,mark+`
      window.assistInputOpen=active&&!locked
      if(clip.assistant){
        const f=scene.getObjectByName('Fujino'),seen=window.assistFrames??=[]
        const rig=clip.assistant==='fujino'?f?.parent.visible&&f.getObjectByName('Lionheart'):echo?.id===clip.assistant&&echo.root.visible
        if(!rig||model.visible)window.badAssistFrame=true
        if(rig&&!model.visible&&!seen.includes(clip.id))seen.push(clip.id)
      }else if(window.assistFrames?.length===3&&!locked&&model.visible&&!guide?.stand.visible&&!echo?.root.visible){
        window.assistRestored=true
      }`)})
  })
  await ctx.addInitScript(([slot,val])=>{if(location.protocol==='http:'&&!localStorage.getItem(slot))localStorage.setItem(slot,val)},[slot,readFileSync(file,'utf8')])
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('Page:',e.message)})
  p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('music-box.css')&&!(cold&&r.status()===503))console.error('Missing:',r.status(),new URL(r.url()).pathname)})
  p.on('console',m=>{if(m.type()==='error')console.error('Console:',m.text().slice(0,180))})
  p.setDefaultTimeout(60000)
  const enter=async()=>{await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('body.ready #play').waitFor()
    await p.locator('#configBtn').click();await p.selectOption('#quality','0');await p.locator('#resume').click();await p.locator('#play').click()
    await p.locator('#battle:not([hidden]) .assistDock').waitFor();await p.waitForFunction(()=>window.assistInputOpen,{},{timeout:60000})}
  const read=()=>p.evaluate(slot=>{const s=JSON.parse(localStorage.getItem(slot)).state,b=s.battle;return {body:JSON.stringify([s.hp,b.turn,b.hand,b.draw,b.discard,b.excluded,b.energy,b.heat,b.heatUsed,b.comboHits]),g:b.assistCharge,hp:b.hp+(b.enemyBlock||0)+(b.enemies[b.enemyIndex]?.violet||0),choice:s.assistChoice||'fujino',heat:b.heat,cap:b.heatCap}},slot)
  const btn=p.locator('[data-act=partyAssist]')
  const available=()=>p.waitForFunction(()=>{const x=document.querySelector('[data-act=partyAssist]');return x?.classList.contains('assistFull')&&!x.hasAttribute('aria-disabled')&&!document.getElementById('battle').classList.contains('busy')},{},{timeout:60000})
  const clickPoint=async()=>{const box=await btn.boundingBox();assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=p.viewportSize().width&&box.y+box.height<=p.viewportSize().height)
    const x=box.x+box.width/2,y=box.y+box.height/2;if(mobile)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)}
  const text=async(pattern)=>p.waitForFunction(pat=>new RegExp(pat).test(document.querySelector('[data-act=partyAssist]')?.textContent||''),pattern)
  const sameBody=(a,b)=>{for(const key of ['g','body','hp','choice'])assert.equal(a[key],b[key],key)}
  await enter()
  const before=await read();assert.equal(before.g,100)
  if(hot)assert.equal(before.heat,before.cap)
  // Read the real, accessible HUD loadout instead of inferring a guest from its damage.
  const kit=p.locator('.assistKit');await kit.locator('summary').click()
  assert((await kit.innerText()).includes(fox?'九尾焚天':'大剑·起势'))
  if(fox){
    await kit.locator('[data-assist-owner]').selectOption('fujino')
    await text('准备中|Loading');assert.equal((await read()).choice,'fujino')
    await kit.locator('[data-assist-owner]').selectOption('lord_0')
    await available();passFirst();sameBody(before,await read())
  }
  await kit.locator('summary').click()
  if(cold){
    await text('准备中|Loading');assert.equal(await btn.getAttribute('aria-disabled'),'true')
    for(let i=0;i<2;i++)await clickPoint()
    assert(firstAt)
    await p.waitForTimeout(Math.max(0,25000-(Date.now()-firstAt))) // reproduce the reviewer's network delay
    sameBody(before,await read());assert.equal(await p.evaluate(()=>window.assistFrames?.length||0),0)
    // Navigate away, including pagehide, with the first request still pending. The
    // next real Continue fails its own request. Neither may lose or spend the meter.
    await enter();passFirst()
    await text('载入失败|Load failed');sameBody(before,await read())
    await clickPoint();await text('准备中|Loading')
    await clickPoint();sameBody(before,await read())
    passRetry();await available();sameBody(before,await read()) // ready is not a queued action
    assert.equal(requests,3)
  }
  await available()
  // A second physical press must not enqueue or commit another call.
  await clickPoint();await clickPoint()
  await p.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).state.battle.assistCharge===0,slot)
  const after=await read();assert.equal(after.g,0);assert.equal(before.body,after.body);assert(after.hp<before.hp)
  await p.waitForFunction(()=>window.assistRestored,{},{timeout:60000});assert.equal(await p.evaluate(()=>!!window.badAssistFrame),false)
  const rendered=await p.evaluate(()=>window.assistFrames)
  assert.deepEqual(rendered,fox?['aspect_0_0','aspect_0_6','aspect_0_18']:['weapon_greatsword','arts_oath_5','tech_greatsword'])
  await enter();assert.equal((await read()).g,0);assert.equal((await read()).body,after.body);assert.equal(await btn.getAttribute('aria-disabled'),'true')
  assert.deepEqual(errors,[]);console.log(mode,cold?'25s delay / pagehide / failure / retry':hot?'real '+before.heat+'/'+before.cap+' overheat':'normal',fox?'Scarlet Moon':'Fujino','real title Continue -> inspect -> click support -> see all three guest animations -> reload; charge, actor, deck, turn and HP verified')
}finally{await browser?.close();await new Promise(ok=>server.close(ok));rmSync(tmp,{recursive:true,force:true})}
