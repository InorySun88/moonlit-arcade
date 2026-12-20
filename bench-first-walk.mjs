// Optional: Node + Playwright, Chromium and openssl. No real user saves or external server.
// CHROMIUM_PATH=/path/to/chrome node bench-first-walk.mjs BASE_REF [pairs=3] [all|timing|check]
// If /tmp is a small RAM disk, point TMPDIR at a private directory on a regular disk.
// Cold = new browser and empty profile per run. HTTP/2, gzip text, 12 Mbit/s + 70 ms emulated RTT.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {createSecureServer} from 'node:http2'
import {tmpdir} from 'node:os'
import {join,resolve,sep,extname} from 'node:path'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'

const {chromium}=createRequire(import.meta.url)('playwright')
const [ref,pairs='3',mode='all']=process.argv.slice(2),n=Number(pairs)
assert(ref&&!ref.startsWith('-')&&Number.isInteger(n)&&n>0&&['all','timing','check'].includes(mode))
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist'),tmp=mkdtempSync(join(tmpdir(),'moonlit-first-walk-'))
const changed=new Set(['game.js','geometry.js']), cache=new Map()
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg'}
const slot='eclipse.moonlit.rpg.v3', digest=b=>createHash('sha256').update(b).digest('hex')
const med=xs=>{const s=[...xs].sort((a,b)=>a-b);return (s[(s.length-1)>>1]+s[s.length>>1])/2}
let server,held
try{
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=localhost','-keyout',join(tmp,'key'),'-out',join(tmp,'cert')],{stdio:'ignore'})
  server=createSecureServer({key:readFileSync(join(tmp,'key')),cert:readFileSync(join(tmp,'cert'))},(req,res)=>{
    const m=/^\/(timing|check|hold)\/(base|head)\/(.*)$/.exec(new URL(req.url,'https://localhost').pathname)
    if(!m){res.writeHead(404).end();return}
    const [,kind,rev,name]=m,rel=name||'index.html',file=resolve(dist,rel),type=mime[extname(rel)],key=(changed.has(rel)?rev:'shared')+(kind==='check'&&rel==='game.js'?'-probe':'')+':'+rel
    if(!file.startsWith(dist+sep)||!type){res.writeHead(404).end();return}
    if(kind==='hold'&&rel==='textures/glass.webp'){held=res;return}
    try{
      if(!cache.has(key)){
        let data=rev==='base'&&changed.has(rel)?execFileSync('git',['show',ref+':dist/'+rel],{cwd:root}):readFileSync(file)
        if(kind==='check'&&rel==='game.js'){
          const src=data.toString(),needle='  bindInput()\n  requestAnimationFrame(animate)'
          assert.equal(src.split(needle).length,2)
          // Only for deterministic parity: step the shipped draw pipeline ourselves.
          data=Buffer.from(src.replace(needle,'  bindInput()\n  window.stepFirstWalk=check=>{draw(1/60);return check&&graphics.toDataURL()}'))
        }
        const enc=/javascript|json|css|html|svg/.test(type)
        cache.set(key,{body:enc?gzipSync(data):data,enc})
      }
      const {body,enc}=cache.get(key)
      res.writeHead(200,{'Content-Type':type,'Content-Length':body.length,'Cache-Control':'public,max-age=3600',...(enc?{'Content-Encoding':'gzip'}:{})}).end(body)
    }catch{res.writeHead(404).end()}
  })
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  const origin='https://127.0.0.1:'+server.address().port
  async function run(rev,kind,saved){
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
    try{
      const context=await browser.newContext({ignoreHTTPSErrors:true,viewport:{width:390,height:730},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce',storageState:{cookies:[],origins:saved?[{origin,localStorage:[{name:slot,value:saved}]}]:[]}})
      const page=await context.newPage(),bad=[],errors=[]
      page.setDefaultTimeout(120000)
      page.on('response',r=>{if(r.status()>=400)bad.push(r.url())})
      page.on('pageerror',e=>errors.push(String(e)))
      if(kind==='timing'){
        const c=await context.newCDPSession(page)
        await c.send('Network.enable')
        await c.send('Network.emulateNetworkConditions',{offline:false,latency:70,downloadThroughput:12e6/8,uploadThroughput:1e6/8,connectionType:'cellular4g'})
        await page.addInitScript(()=>{
          const b=window.bootTiming={},raf=window.requestAnimationFrame.bind(window)
          window.requestAnimationFrame=fn=>raf(t=>{const walk=document.body?.dataset.view==='walk',result=fn(t)
            if(walk&&fn.name==='animate'&&!b.walk)b.walk=performance.now();return result})
          // Act on the same public button in the first microtask after the real ready state.
          new MutationObserver(()=>{if(!b.ready&&document.body?.classList.contains('ready')){
            b.ready=performance.now();document.getElementById('play').click()
          }}).observe(document,{subtree:true,attributes:true,attributeFilter:['class']})
        })
      }else if(kind==='check'){
        await page.addInitScript(()=>{
          let seed=21
          Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
          const native=crypto.getRandomValues.bind(crypto)
          crypto.getRandomValues=a=>a instanceof Uint32Array&&a.length===1?(a[0]=178,a):native(a)
        })
      }
      await page.goto(origin+'/'+kind+'/'+rev+'/',{waitUntil:'commit'})
      if(kind==='hold'){
        await page.waitForFunction(()=>document.body?.dataset.region==='0'&&!document.body.classList.contains('ready'))
        assert(held);assert(await page.locator('#play').evaluate(b=>!b.onclick));assert.equal(await page.evaluate(k=>localStorage.getItem(k),slot),null)
        held.writeHead(404).end();held=null
        await page.locator('#retry').waitFor({state:'visible'})
        assert(!await page.locator('body').evaluate(b=>b.classList.contains('ready')))
        assert.deepEqual(errors,[]);assert.equal(bad.length,1);assert(bad[0].endsWith('/textures/glass.webp'));return
      }
      if(kind==='timing'){
        await page.waitForFunction(()=>window.bootTiming.walk>0)
        const r=await page.evaluate(()=>({...window.bootTiming,view:document.body.dataset.view,room:document.getElementById('room').textContent}))
        assert.equal(r.view,'walk');assert.equal(r.room,'月门前厅');assert.deepEqual([errors,bad],[[],[]]);return r
      }
      await page.waitForFunction(()=>typeof window.stepFirstWalk==='function'&&document.body.classList.contains('ready'))
      const room=()=>page.locator('#room').textContent()
      const title=await page.locator('#play').innerText();assert.match(title,saved?/继续冒险/:/扮演银绫/)
      const pixels=async()=>digest(await page.evaluate(()=>window.stepFirstWalk(true)))
      const titleFrame=digest(await page.locator('#game').evaluate(c=>c.toDataURL()))
      const textures=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.includes('/textures/')).map(r=>[r.name.split('/').pop(),r.encodedBodySize]).sort())
      await page.locator('#play').click()
      assert.equal(await page.locator('body').getAttribute('data-view'),'walk');assert.equal(await room(),'月门前厅')
      const firstFrame=await pixels()
      assert.notEqual(firstFrame,titleFrame)
      const start=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).place,slot)
      await page.keyboard.down('w');for(let i=0;i<4;i++)await page.evaluate(()=>{window.stepFirstWalk()})
      await page.keyboard.up('w')
      const stored=await page.evaluate(k=>{dispatchEvent(new Event('pagehide'));return localStorage.getItem(k)},slot)
      const end=JSON.parse(stored).place
      assert(Math.hypot(end.x-start.x,end.z-start.z)>.0001,'W did not move the player')
      assert.deepEqual([bad,errors],[[],[]])
      return {titleFrame,firstFrame,textures,start,end,stored}
    }finally{await browser.close()}
  }
  if(mode!=='check'){
    const times={base:[],head:[]}
    for(let i=0;i<n;i++)for(const rev of (i%2?['head','base']:['base','head'])){
      const r=await run(rev,'timing');times[rev].push(r)
      console.log('cold',i+1,rev,Math.round(r.ready),Math.round(r.walk))
    }
    for(const k of ['ready','walk'])console.log('median ms',k,...['base','head'].map(v=>Math.round(med(times[v].map(t=>t[k])))))
  }
  if(mode!=='timing'){
    let saved
    for(const label of ['fresh','continue']){
      console.log('checking',label,'base / head')
      const a=await run('base','check',saved),b=await run('head','check',saved)
      if(saved)assert.deepEqual(a.start,JSON.parse(saved).place,'baseline did not restore the saved location')
      for(const k of ['titleFrame','firstFrame','start','end','textures'])assert.deepEqual(a[k],b[k],label+' '+k)
      console.log(label,'same title/arrival SHA-256',a.titleFrame.slice(0,12),a.firstFrame.slice(0,12),'textures',a.textures.length,'restored',a.start,'moved',a.end)
      saved=a.stored
    }
    await run('head','hold');console.log('held texture: no input/save, failed texture: retry stays on loading screen')
  }
}finally{server?.close();rmSync(tmp,{recursive:true,force:true})}
