// A ready, unpaused element can still be silent with frozen time when the gain graph is suspended.
// Uses a fresh Chromium context, real MP3 and native AudioContext, not the system volume.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright')
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url))
const index=read('index.html').toString(),clip=read('music/C01.mp3'),prefix=64*1024
const markup=re=>{const m=index.match(re);assert.ok(m);return m[0]}
const html='<!doctype html><meta charset=utf-8>'+
  markup(/<button id="musicBtn"[^]*?<\/button>/)+markup(/<button id="musicSetting"[^]*?<\/button>/)+
  markup(/<audio id="bgm"[^]*?<\/dialog>/)+
  `<script type="module">import {bindMusicBox} from './music-box.js'
  const m=bindMusicBox(en=>en,localStorage);m.sync()
  musicBtn.onclick=()=>{musicBox.showModal();m.refresh()}</script>`
const jobs=[]
const server=createServer((req,res)=>{
  res.setHeader('Cache-Control','no-store')
  if(req.url==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html)
  if(req.url==='/music/C01.mp3'){
    jobs.push(res)
    res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':clip.length})
    res.write(clip.subarray(0,prefix));return
  }
  if(req.url==='/music-box.js'||req.url==='/music/tracks.js')
    return res.writeHead(200,{'Content-Type':'application/javascript'}).end(read(req.url.slice(1)))
  res.writeHead(204).end()
})
let browser
try{
  await new Promise(r=>server.listen(0,'127.0.0.1',r))
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
    args:['--mute-audio','--disable-gpu','--autoplay-policy=document-user-activation-required']})
  const page=await browser.newPage()
  page.setDefaultTimeout(12000)
  await page.addInitScript(()=>{
    Object.defineProperty(HTMLMediaElement.prototype,'volume',{configurable:true,get:()=>1,set(){}})
    const Native=AudioContext
    window.AudioContext=class extends Native{constructor(...args){super(...args);window.graph=this}}
    window.consumed=0
    const blob=Response.prototype.blob
    Response.prototype.blob=function(){
      if(!this.url.endsWith('/music/C01.mp3'))return blob.call(this)
      const meter=new TransformStream({transform(b,out){window.consumed+=b.byteLength;out.enqueue(b)}})
      return blob.call(new Response(this.body.pipeThrough(meter),{headers:this.headers}))
    }
  })
  await page.goto('http://127.0.0.1:'+server.address().port+'/')
  await page.waitForFunction(()=>!!musicBtn.onclick)
  const click=id=>page.locator('#music'+id).click()
  await click('Btn');await page.locator('#musicSearch').fill('C01');await click('Play')
  await page.waitForFunction(bytes=>window.consumed===bytes&&window.graph?.state==='running',prefix)
  for(const nav of ['Next','Prev']){
    await page.evaluate(async()=>{await window.graph.suspend();bgm.currentTime=9})
    assert.deepEqual(await page.evaluate(()=>[window.graph.state,bgm.readyState,bgm.getAttribute('src')]),['suspended',0,null])
    await click(nav)
    await page.waitForFunction(()=>window.graph.state==='running',null,{timeout:8000})
    assert.deepEqual(await page.evaluate(()=>[bgm.currentTime,bgm.paused,window.consumed]),[0,true,prefix])
    assert.equal(jobs.length,1,'do not refetch an incomplete single-track selection')
  }
  jobs[0].end(clip.subarray(prefix))
  await page.waitForFunction(()=>window.graph.state==='running'&&!bgm.paused&&!bgm.error&&bgm.currentTime>.1)
  const start=await page.evaluate(()=>bgm.currentTime)
  await page.waitForFunction(t=>bgm.currentTime>t+.1&&window.graph.state==='running',start)
  assert.equal(await page.evaluate(()=>window.consumed),clip.length)
  assert.equal(jobs.length,1)
  console.log('Native mobile volume route: two trusted skips woke the suspended graph, one MP3, playback clock advanced')
}finally{
  if(browser)await browser.close()
  server.closeAllConnections()
  if(server.listening)await new Promise(r=>server.close(r))
}
