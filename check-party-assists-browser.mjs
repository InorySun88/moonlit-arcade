// CHROMIUM_EXECUTABLE=/path/to/chromium node check-party-assists-browser.mjs [challenge|all-cards|--fox]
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
const tmp=mkdtempSync(join(tmpdir(),'moonlit-assist-test-')),file=join(tmp,'continue.json')
const dir=fileURLToPath(new URL('.',import.meta.url)),root=join(dir,'dist')
const run=spawnSync(process.execPath,[join(dir,'check-party-assists.mjs'),mode,...(fox?[]:['--fixture',file])],{cwd:dir,stdio:'inherit',env:{...process.env,...(fox?{ASSIST_FOX_FIXTURE:file}:{})}})
assert.equal(run.status,0)
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp'}
const server=createServer((req,res)=>{
  const path=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/^\/$/,'/index.html'))
  if(!path.startsWith(root+sep)||/(\/music\/|\.(mp3|wav|ogg|m4a|mp4)$)/i.test(path))return res.writeHead(404).end()
  const stream=createReadStream(path);stream.on('error',()=>res.writeHead(404).end());stream.once('ready',()=>{res.setHeader('content-type',mime[extname(path)]||'application/octet-stream');stream.pipe(res)})
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,headless:true,args:['--mute-audio','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
  const mobile=mode==='challenge',ctx=await browser.newContext({viewport:mobile?{width:780,height:370}:{width:1040,height:600},
    hasTouch:mobile,isMobile:mobile,deviceScaleFactor:.6,reducedMotion:'reduce',serviceWorkers:'block'})
  const url='http://127.0.0.1:'+server.address().port+'/?mode='+mode
  await ctx.route('**/*',r=>{const u=new URL(r.request().url())
    // No audio catalogue or music file is needed for this combat-only test.
    // Keep the music menu disconnected; do not read it or request any media.
    if(u.origin===new URL(url).origin&&u.pathname==='/music-box.js')return r.fulfill({contentType:'text/javascript',body:'export function bindMusicBox(){return {sync(){},refresh(){},hidden(){}}}'})
    if((u.protocol==='blob:'||u.protocol==='data:')&&r.request().resourceType()==='image')return r.continue()
    return u.origin===new URL(url).origin&&!['media'].includes(r.request().resourceType())&&!/(\/music\/|\.(mp3|wav|ogg|m4a|mp4)$)/i.test(u.pathname)?r.continue():r.abort()})
  // Read-only probe after the authored duel rig and camera have updated.
  // Neither the actor, the camera, the action, nor the save is modified.
  await ctx.route('**/duel.js',async route=>{
    const res=await route.fetch(),src=await res.text(),mark='camera.updateProjectionMatrix();camera.updateMatrixWorld()'
    assert(src.includes(mark))
    await route.fulfill({response:res,body:src.replace(mark,mark+`
      if(clip.assistant){
        const f=scene.getObjectByName('Fujino'),seen=window.assistFrames??=[]
        const rig=clip.assistant==='fujino'?f?.parent.visible&&f.getObjectByName('Lionheart'):echo?.id===clip.assistant&&echo.root.visible
        if(rig&&!model.visible&&!seen.includes(clip.id))seen.push(clip.id)
      }`)})
  })
  await ctx.addInitScript(([slot,val])=>{if(location.protocol==='http:'&&!localStorage.getItem(slot))localStorage.setItem(slot,val)},[slot,readFileSync(file,'utf8')])
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('Page:',e.message)})
  p.on('response',r=>{if(r.status()>=400)console.error('Missing:',r.status(),new URL(r.url()).pathname)})
  p.on('console',m=>{if(m.type()==='error')console.error('Console:',m.text().slice(0,180))})
  p.setDefaultTimeout(60000)
  const enter=async()=>{await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('body.ready #play').waitFor()
    await p.locator('#configBtn').click();await p.selectOption('#quality','0');await p.locator('#resume').click();await p.locator('#play').click()
    await p.locator('#battle:not([hidden]) .assistDock').waitFor()}
  const read=()=>p.evaluate(slot=>{const s=JSON.parse(localStorage.getItem(slot)).state,b=s.battle;return {body:JSON.stringify([s.hp,b.turn,b.hand,b.draw,b.discard,b.excluded,b.energy,b.heat,b.heatUsed,b.comboHits]),g:b.assistCharge,hp:b.hp+(b.enemyBlock||0)+(b.enemies[b.enemyIndex]?.violet||0)}},slot)
  const btn=p.locator('[data-act=partyAssist]')
  await enter();assert.equal(await btn.getAttribute('aria-disabled'),null)
  const before=await read();assert.equal(before.g,100)
  await p.locator('.assistKit summary').click();assert((await p.locator('.assistKit').innerText()).includes(fox?'九尾焚天':'大剑·起势'));await p.locator('.assistKit summary').click()
  const box=await btn.boundingBox();assert(box.x>=0&&box.y>=0&&box.x+box.width<=p.viewportSize().width&&box.y+box.height<=p.viewportSize().height)
  // Wait for the introduction to relinquish input (a fast continue may mount
  // the HUD before the first camera beat completes).
  for(let i=0;i<38&&(await read()).g===100;i++){await btn.click();await p.waitForTimeout(250)}
  const after=await read();assert.equal(after.g,0);assert.equal(before.body,after.body);assert(after.hp<before.hp)
  await p.waitForFunction(()=>window.assistFrames?.length===3,{},{timeout:60000})
  const rendered=await p.evaluate(()=>window.assistFrames)
  assert.deepEqual(rendered,fox?['aspect_0_0','aspect_0_6','aspect_0_18']:['weapon_greatsword','arts_oath_5','tech_greatsword'])
  await enter();assert.equal((await read()).g,0);assert.equal((await read()).body,after.body);assert.equal(await btn.getAttribute('aria-disabled'),'true')
  assert.deepEqual(errors,[]);console.log(mode,fox?'Scarlet Moon':'Fujino','real title Continue -> inspect -> click support -> see all three guest animations -> reload; charge, actor, deck, turn and HP verified')
}finally{await browser?.close();await new Promise(ok=>server.close(ok));rmSync(tmp,{recursive:true,force:true})}
