// Optional real-browser side of check-friendships.mjs --browser. Fixtures come
// from that test's real chest, boss, and hand-in journeys; no game code is patched.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

export async function browserCheck(cases){
  const {chromium}=createRequire(import.meta.url)('playwright')
  const root=fileURLToPath(new URL('./dist/',import.meta.url))
  const mime={'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'}
  const server=createServer((req,res)=>{
    const file=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'))
    if(!file.startsWith(resolve(root)+sep))return res.writeHead(403).end()
    const stream=fs.createReadStream(file);stream.on('error',()=>res.writeHead(404).end())
    stream.once('ready',()=>{res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');stream.pipe(res)})
  })
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  const addr='http://127.0.0.1:'+server.address().port
  let browser
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
      args:['--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disk-cache-size=4194304','--num-raster-threads=1']})
    for(const [mode,touch] of [['challenge',true],['all-cards',false]]){
      if(process.env.BOND_BROWSER_MODE&&mode!==process.env.BOND_BROWSER_MODE)continue
      const ctx=await browser.newContext({viewport:touch?{width:740,height:350}:{width:850,height:478},isMobile:touch,hasTouch:touch,
        deviceScaleFactor:.5,reducedMotion:'reduce',...(touch?{userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0 Mobile Safari/537.36'}:{})})
      const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(50000)
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,180))})
      const click=async q=>{console.log(mode,'→',q);await p.locator(q)[touch?'tap':'click']()},ready=()=>p.waitForSelector('body.ready')
      await p.goto(addr+'/?mode='+mode+(touch?'':'&lang=en'),{waitUntil:'domcontentloaded'});await ready()
      await click('#configBtn');await p.locator('#quality').selectOption('0');await click('#resume')
      await click('#play')
      await p.locator('#awakening[open] .rescue').evaluate(el=>el.decode())
      assert.equal(await p.locator('#awakening .talkChoices').isVisible(),false)
      await click('#awakening .skip')
      const panel='#friendship[open]',open=async()=>{await click('#talkFujino');await click('#awakening .friendship');await p.waitForSelector(panel)}
      await open();assert.match(await p.locator('.bondRank').textContent(),/0\/3/);assert(await p.locator('.bondOffer').isDisabled())
      assert.match(await p.locator('.bondClue').textContent(),/藏兵侧室|Arms Reserve/)
      await click('.bondBack')
      await click('#awakening .chat');await click('#awakening .prev');await click('#awakening .tutorial')
      assert(await p.locator('#awakening .lesson').isVisible());await click('#awakening .skip')
      for(const {stage,key,raw} of cases.filter(v=>v.mode===mode)){
        // Navigate away before writing the fixture: pagehide intentionally saves
        // the active game and must never overwrite the next scenario's progress.
        await p.goto(addr+'/moon.svg');await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[key,raw])
        await p.goto(addr+'/?mode='+mode+(touch?'':'&lang=en'),{waitUntil:'domcontentloaded'});await ready();await click('#play');await open()
        assert.match(await p.locator('.bondRank').textContent(),new RegExp(stage+'/3'));assert(await p.locator('.bondOffer').isEnabled())
        const box=await p.locator('.bondOffer').boundingBox()
        assert(box&&box.width>=42&&box.height>=40&&box.y+box.height<=p.viewportSize().height)
        await click('.bondOffer');assert.match(await p.locator('.bondRank').textContent(),new RegExp((stage+1)+'/3'))
        assert.match(await p.locator('#friendship [role=status]').textContent(),/藤乃回礼|Fujino’s gift/)
        assert(await p.locator('.bondOffer').isDisabled())
        assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.friendships.fujino.rank,key),stage+1)
        await click('.bondBack');assert(await p.locator('#awakening .talkChoices').isVisible());await click('#awakening .skip')
      }
      assert.deepEqual(errors,[]);await ctx.close()
      console.log(mode+': '+(touch?'740×350 touch':'850×478 desktop')+' WebGL title → prologue → nearby Fujino → oath controls, all 3 gifts, saved ranks, chat and tutorial OK')
    }
  }finally{await browser?.close();server.closeAllConnections();await new Promise(ok=>server.close(ok))}
}
