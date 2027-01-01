// Optional WebGL check: CHROMIUM_PATH=/path/to/chromium node check-stair-continue-browser.mjs.
// It earns disposable saves. Alternatively SEEDS may supply {key,bytes,top} records
// named {challenge,all-cards}-{0,1}.json, saved facing uphill at the start of
// 805:3→87:1 or 200:1→32:4. Use disposable fixture saves, never a player profile.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const seeds=process.env.SEEDS?null:await (await import('./test-stair-continue.mjs')).earnStairContinueSeeds()
const dir=path.resolve(process.env.DIST||'dist'),types={js:'text/javascript',json:'application/json',html:'text/html',css:'text/css',webp:'image/webp',png:'image/png',svg:'image/svg+xml'}
const media=s=>/\.(mp3|mp4|ogg|wav|m4a|flac|mid|midi|opus|aac|webm)(\.|$)/i.test(s)
const instrument=`  globalThis.stairQA={
 state(){return {view,active:climbStairs.active,feet:player.toArray(),yaw,hop:climbStairs.pose?.sequence,
   area:trip.map.area.id,room:trip.state.node,rng:trip.state.rng,risk:JSON.stringify(trip.state.roomExploration.fieldRisk),battle:!!trip.state.battle,paused:paused()}},
 tick(n,hz,untilTop=false){const render=pipeline3d.render;let frames=0
   try{for(;frames<n&&(!untilTop||climbStairs.active);frames++){pipeline3d.render=()=>{};draw(1/hz,1/hz)}}
   finally{pipeline3d.render=render}draw(0,0);return frames}}
  function animate(now){if(globalThis.qaHold&&view==='walk'&&trip.active&&!paused()){last=now;requestAnimationFrame(animate);return}`
const srv=http.createServer((req,res)=>{
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html'
 if(name==='_blank'){res.setHeader('Content-Type','text/html');return res.end('<title>QA save reload</title>')}
 const file=path.resolve(dir,name)
 if(!file.startsWith(dir+path.sep)||media(name)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',types[path.extname(name).slice(1)]||'application/octet-stream')
 if(name==='game.js'){const code=fs.readFileSync(file,'utf8');assert(code.includes('  function animate(now){'));return res.end(code.replace('  function animate(now){',instrument))}
 fs.createReadStream(file).pipe(res)
})
await new Promise(ok=>srv.listen(0,'127.0.0.1',ok))
const origin='http://127.0.0.1:'+srv.address().port
try{
 for(const mode of ['challenge','all-cards'])for(const area of [0,1]){
  const {key,bytes,top}=seeds?.get(mode+'-'+area)??JSON.parse(fs.readFileSync(path.join(process.env.SEEDS,mode+'-'+area+'.json')))
  const profile=fs.mkdtempSync(path.join(tmpdir(),'eclipse-stair-isolated-'))
  let ctx,page
  async function launch(){
   ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_PATH||undefined,
    ignoreDefaultArgs:['--disable-dev-shm-usage'],args:['--mute-audio','--js-flags=--max-old-space-size=720','--disable-gpu-shader-disk-cache','--disable-gpu-watchdog','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--num-raster-threads=2','--renderer-process-limit=1'],
    viewport:{width:640,height:360},reducedMotion:'reduce',locale:'zh-CN'})
   page=ctx.pages()[0]||await ctx.newPage();page.setDefaultTimeout(90000);page.on('pageerror',e=>console.error(e))
   await ctx.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin&&!media(u.pathname)?r.continue():r.abort()})
   await page.addInitScript(()=>{globalThis.qaHold=true})
  }
  try{
   await launch()
   const idle=()=>page.goto(origin+'/_blank',{waitUntil:'domcontentloaded'})
   const state=()=>page.evaluate(()=>stairQA.state()),tick=(n,hz,untilTop=false)=>page.evaluate(([n,h,t])=>stairQA.tick(n,h,t),[n,hz,untilTop])
   const enter=async()=>{await page.goto(origin+'/?mode='+mode,{waitUntil:'domcontentloaded'});await page.waitForSelector('body.ready');await page.locator('#play').click()
    await page.waitForFunction(z=>globalThis.stairQA?.state().view==='walk'&&stairQA.state().area===z,area)}
   await idle();await page.evaluate(([k,b])=>localStorage.setItem(k,b),[key,bytes]);await enter()
   assert(!(await state()).active)
   const hz=mode==='challenge'?60:30
   await page.keyboard.down('w');await tick(.6*hz,hz);await page.keyboard.up('w')
   const mid=await state();assert(mid.active&&mid.feet[1]<top-.2&&!mid.battle,'initial ascent '+JSON.stringify(mid))
   // Navigating to a fresh document lets the browser fire native pagehide;
   // no synthetic save click, storage edit, or same-instance resume.
   await idle();const saved=JSON.parse(await page.evaluate(k=>localStorage.getItem(k),key))
   assert(saved.stairAscent);assert.deepEqual([saved.place.x,saved.place.y,saved.place.z],mid.feet)
   console.log(mode,'chapter',area+1,'native pagehide',mid.feet)
   // Keep only the temporary on-disk profile. A new browser process cannot
   // retain the previous renderer, controller, map or buffered input.
   await ctx.close();ctx=null;await launch()
   await enter();const back=await state();assert(back.active,'cold ascent '+JSON.stringify(back));assert.deepEqual(back.feet,mid.feet);assert.equal(back.yaw,mid.yaw);assert.equal(back.hop,mid.hop)
   const style=mode==='challenge'?'reverse':area?'rapid':'none'
   if(style==='reverse'){await page.keyboard.down('s');await tick(.3*hz,hz);await page.keyboard.up('s')}
   if(style==='rapid'){for(const k of ['a','d','s','a','d','s']){await page.keyboard.down(k);await tick(2,hz);await page.keyboard.up(k)}}
   if(style==='none')await tick(.3*hz,hz)
   const moved=await state();assert(moved.feet[1]>mid.feet[1],style+' stopped or reversed the ascent')
   await tick(4*hz,hz,true);const landed=await state()
   assert(!landed.active&&!landed.battle&&Math.abs(landed.feet[1]-top)<.001);assert.equal(landed.risk,mid.risk);assert.equal(landed.rng,mid.rng)
   await idle();const done=JSON.parse(await page.evaluate(k=>localStorage.getItem(k),key));assert(!done.stairAscent)
   console.log(JSON.stringify({mode,chapter:area+1,hz,style,mid:mid.feet,restored:back.feet,afterInput:moved.feet,landed:landed.feet,rngUnchanged:true,riskUnchanged:true}))
  }finally{try{await ctx?.close()}finally{fs.rmSync(profile,{recursive:true,force:true})}}
 }
}finally{await new Promise(ok=>srv.close(ok))}
