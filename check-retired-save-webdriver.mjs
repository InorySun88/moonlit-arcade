// CI-only native browser adapter for the existing retired-save matrix.
// Requires the hosted runner's PREINSTALLED Chrome + matching ChromeDriver.
// No dependency installation, external media fetch, or player profile.
import assert from 'node:assert/strict'
import http from 'node:http'
import {spawn,spawnSync} from 'node:child_process'
import {appendFileSync,createReadStream,readFileSync,realpathSync,statSync} from 'node:fs'
import {resolve,sep,extname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as sleep} from 'node:timers/promises'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {checkRetiredSaveEntry,retiredSaveGameSource,retiredSavePeerPath} from './check-retired-saves.mjs'
import {checkBattleSaveNotice,quotaFixturePath} from './check-save-warning-browser.mjs'

const args=process.argv.slice(2)
assert(args.length===0||(args.length===1&&['--check-static','--quota','--quota=challenge','--quota=all-cards'].includes(args[0])),'Unknown native browser gate arguments')
const quotaOnly=args[0]?.startsWith('--quota')??false
const quotaShard=args[0]?.split('=')[1]??'both'

const dist=realpathSync(fileURLToPath(new URL('./dist',import.meta.url)))
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css',
  '.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg',
  '.woff2':'font/woff2','.glb':'model/gltf-binary'}
let deniedAudio=0
const rejectedPaths=new Set()
const audioPath=path=>/\.(?:mp3|ogg|opus|m4a|wav|flac|aac)$/i.test(path)
function noteRejected(reason,path){
  // No query strings, payloads, external URLs, real filesystem paths or audio names.
  const label=audioPath(path)?'<audio denied>':/^\/[\w./-]{1,180}$/.test(path)&&!path.includes('..')?path:'<path omitted>'
  const key=reason+' '+label
  if(rejectedPaths.size<40&&!rejectedPaths.has(key)){rejectedPaths.add(key);console.warn('Fixture HTTP',key)}
}
export function allowedVisualPath(path){
  // The title statically imports this exact text-only song catalog (IDs, display
  // titles/styles, lengths and cover paths). It contains neither music nor audio.
  if(path==='/music/tracks.js')return true
  // All other music/audio paths remain forbidden. Only local game source,
  // visual assets and the two known scene-model bundles follow.
  if(/(?:^|\/)(?:music|audio|sfx|sounds)(?:\/|$)/i.test(path))return false
  if(Object.hasOwn(types,extname(path).toLowerCase()))return true
  return /^\/art\/[\w/-]+\.glb\.gz\.[12]$/i.test(path)
    || /^\/art\/awakening\/(?:fujino|juzo)\.bin$/.test(path)
}
function checkFixtureSources(){
  const html=readFileSync(resolve(dist,'index.html'),'utf8')
  // check-title-imports already validates this production preload list against
  // the full parsed module closure (including GLTFLoader). Check that the test
  // server actually serves every one, plus the title's direct/classic scripts.
  const list=html.match(/const modules=`([^`]+)`/)?.[1]
  assert(list,'Missing production module list')
  const names=new Set([...list.trim().split(/\s+/).map(name=>name+'.js'),
    ...Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g),m=>m[1])])
  for(const name of names){
    const url=new URL(name,'http://127.0.0.1/')
    assert.equal(url.origin,'http://127.0.0.1','Non-local title script')
    assert(allowedVisualPath(url.pathname),'Fixture blocks required title script '+url.pathname)
    const file=realpathSync(resolve(dist,'.'+url.pathname))
    assert(file.startsWith(dist+sep)&&statSync(file).isFile(),'Missing required title script '+url.pathname)
  }
  console.log('Static fixture title scripts allowed:',names.size)
}
const server=http.createServer((req,res)=>{
  let requested=''
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)
    requested=pathname
    if(pathname===retiredSavePeerPath||pathname===quotaFixturePath)return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html><title>Fresh storage test origin</title>')
    const path=pathname.endsWith('/')?pathname+'index.html':pathname
    requested=path
    if(!allowedVisualPath(path)){
      if(audioPath(path))deniedAudio++
      noteRejected('404 denied',path);return res.writeHead(404).end()
    }
    const file=realpathSync(resolve(dist,'.'+path))
    if(!file.startsWith(dist+sep)||!statSync(file).isFile()){
      noteRejected('404 non-file or outside fixture',path);return res.writeHead(404).end()
    }
    const type=types[extname(file).toLowerCase()]||'application/octet-stream'
    if(path==='/game.js'&&!quotaOnly)return res.writeHead(200,{'Content-Type':type}).end(retiredSaveGameSource(readFileSync(file,'utf8')))
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'})
    createReadStream(file).on('error',()=>{noteRejected('stream failure',path);res.destroy()}).pipe(res)
  }catch(error){
    if(error.code==='ENOENT'){noteRejected('404 missing',requested);return res.writeHead(404).end()}
    noteRejected('500 fixture error',requested);res.writeHead(500).end()
  }
})
const listen=s=>new Promise((ok,no)=>{s.once('error',no);s.listen(0,'127.0.0.1',ok)})
const close=s=>new Promise(ok=>s.close(ok))
const until=async(fn,timeout=120_000)=>{
  const end=Date.now()+timeout
  let error
  do{try{const value=await fn();if(value)return value}catch(e){error=e}await sleep(100)}while(Date.now()<end)
  throw Error('Browser wait timed out'+(error?': '+error.message:''))
}
const chrome=process.env.CHROME_BIN||'google-chrome'
const driverPath=process.env.CHROMEWEBDRIVER
const driver=driverPath?(statSync(driverPath).isDirectory()?join(driverPath,'chromedriver'):driverPath):'chromedriver'
function version(bin){
  const r=spawnSync(bin,['--version'],{encoding:'utf8'})
  assert.equal(r.status,0,'Required PREINSTALLED binary unavailable: '+bin)
  console.log(r.stdout.trim())
  const major=r.stdout.match(/\b(\d+)\.\d+\./)?.[1]
  assert(major,'Could not read preinstalled browser/driver version')
  return major
}

const W3C='element-6066-11e4-a52e-4f735466cecf'
const keyCode={Enter:'\uE007',Escape:'\uE00C',Space:'\uE00D'}
class DriverBrowser{
  constructor(base){this.base=base}
  async request(method,path,body){
    const r=await fetch(this.base+path,{method,headers:body===undefined?{}:{'Content-Type':'application/json'},
      body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(185_000)})
    const {value}=await r.json()
    if(!r.ok||value?.error)throw Error('WebDriver '+method+' '+path+': '+(value?.message||r.status))
    return value
  }
  async newContext({viewport,isMobile,hasTouch,deviceScaleFactor}){
    const {width,height}=viewport
    const args=['--headless=new','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader',
      '--use-gl=angle','--use-angle=swiftshader','--mute-audio','--no-first-run','--no-default-browser-check',
      '--disable-background-networking','--disable-component-update','--disable-sync',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--window-size='+width+','+height]
    const options={args}
    if(process.env.CHROME_BIN)options.binary=chrome
    if(isMobile)options.mobileEmulation={deviceMetrics:{width,height,pixelRatio:deviceScaleFactor||1,touch:!!hasTouch,mobile:true}}
    const session=await this.request('POST','/session',{capabilities:{alwaysMatch:{browserName:'chrome',pageLoadStrategy:'eager',
      'goog:chromeOptions':options}}})
    const context=new DriverContext(this,session.sessionId,{width,height,isMobile,hasTouch})
    await context.command('POST','/timeouts',{implicit:0,pageLoad:150_000,script:120_000})
    return context
  }
}
class DriverContext{
  constructor(browser,id,viewport){this.browser=browser;this.id=id;this.viewport=viewport;this.pages=[];this.selected=null}
  command(method,path,body){return this.browser.request(method,'/session/'+this.id+path,body)}
  async select(handle){
    if(this.selected!==handle){await this.command('POST','/window',{handle});this.selected=handle}
  }
  async newPage(){
    const handle=this.pages.length?(await this.command('POST','/window/new',{type:'tab'})).handle:await this.command('GET','/window')
    const page=new DriverPage(this,handle);this.pages.push(page)
    await this.select(handle)
    if(this.viewport.isMobile){
      const {width,height,hasTouch}=this.viewport
      await page.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true,
        screenOrientation:{type:'landscapePrimary',angle:90}})
      await page.cdp('Emulation.setTouchEmulationEnabled',{enabled:!!hasTouch,maxTouchPoints:5})
    }else{
      const {width,height}=this.viewport
      await page.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
    }
    await page.cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]})
    await page.addInitScript(()=>{
      window.__retiredBrowserErrors=[]
      window.__retiredBrowserDiagnostics=[]
      const pathOf=value=>{
        try{
          const url=new URL(value,location.href)
          if(url.protocol!=='http:'||!['127.0.0.1','localhost'].includes(url.hostname))return '<non-local URL omitted>'
          const path=url.pathname.replace(/:\d+:\d+$/,'')
          if(/\.(?:mp3|ogg|opus|m4a|wav|flac|aac)$/i.test(path))return '<audio omitted>'
          return /^\/[\w./-]{1,180}$/.test(path)&&!path.includes('..')?path:'<path omitted>'
        }catch{return '<URL omitted>'}
      }
      const short=value=>{
        if(typeof value!=='string')return '<non-text detail omitted>'
        const text=value.replace(/(?:https?|file|blob|data):[^\s)]+/g,pathOf)
        if(/\{\s*"|\[\s*"|[a-z0-9+/=_-]{64,}/i.test(text))return '<structured detail omitted>'
        return text.slice(0,180)
      }
      const record=(kind,value,source='',line=0)=>{
        const list=window.__retiredBrowserDiagnostics
        if(list.length<30)list.push({kind,message:short(value),source:source?pathOf(source):'',line})
      }
      addEventListener('error',e=>{
        if(e instanceof ErrorEvent){
          window.__retiredBrowserErrors.push(e.message)
          record('error',e.message,e.filename,e.lineno)
        }else{
          const source=e.target?.src||e.target?.href
          if(source)record('resource error','load failed',source)
        }
      },true)
      addEventListener('unhandledrejection',e=>{
        window.__retiredBrowserErrors.push(String(e.reason))
        record('unhandled rejection',e.reason instanceof Error?e.reason.message:String(e.reason),
          e.reason?.stack?.match(/https?:\/\/[^\s)]+/)?.[0])
      })
      for(const kind of ['error','warn']){
        const original=console[kind].bind(console)
        console[kind]=(...args)=>{
          for(const value of args.slice(0,3))
            record('console.'+kind,value instanceof Error?value.name+': '+value.message:typeof value==='string'?value:'<object omitted>',
              value instanceof Error?value.stack?.match(/https?:\/\/[^\s)]+/)?.[0]:'')
          original(...args)
        }
      }
    })
    return page
  }
  async close(){
    let errors=[]
    try{for(const page of this.pages){await page.drain();errors.push(...page.errors)}}
    finally{await this.command('DELETE','')}
    assert.deepEqual(errors,[],'Uncaught browser errors in isolated fixture')
  }
}
class DriverPage{
  constructor(context,handle){
    this.context=context;this.handle=handle;this.timeout=120_000;this.errors=[];this.listeners=[]
    const keyboard=async(key,types)=>{
      const value=keyCode[key]||key
      await this.command('POST','/actions',{actions:[{type:'key',id:'native-keyboard',actions:types.map(type=>({type,value}))}]})
      await this.drain()
    }
    this.keyboard={press:key=>keyboard(key,['keyDown','keyUp']),down:key=>keyboard(key,['keyDown']),up:key=>keyboard(key,['keyUp'])}
  }
  async command(method,path,body){await this.context.select(this.handle);return this.context.command(method,path,body)}
  cdp(cmd,params){return this.command('POST','/goog/cdp/execute',{cmd,params})}
  setDefaultTimeout(timeout){this.timeout=timeout}
  on(name,fn){assert.equal(name,'pageerror');this.listeners.push(fn)}
  addInitScript(fn,arg){return this.cdp('Page.addScriptToEvaluateOnNewDocument',{source:'('+fn.toString()+')('+JSON.stringify(arg??null)+')'})}
  raw(fn,arg){return this.command('POST','/execute/sync',{script:'return ('+fn.toString()+')(arguments[0])',args:[arg??null]})}
  async drain(){
    const errors=await this.raw(()=>window.__retiredBrowserErrors?.splice(0)||[])
    for(const message of errors){this.errors.push(message);for(const listener of this.listeners)listener(Error(message))}
  }
  async evaluate(fn,arg){const value=await this.raw(fn,arg);await this.drain();return value}
  async goto(url){await this.drain();await this.command('POST','/url',{url});await this.drain()}
  async reload(){await this.drain();await this.command('POST','/refresh',{});await this.drain()}
  async setViewportSize({width,height}){
    const mobile=this.context.viewport.isMobile
    await this.cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile,
      ...(mobile?{screenOrientation:{type:width>height?'landscapePrimary':'portraitPrimary',angle:width>height?90:0}}:{})})
    await this.drain()
  }
  async diagnose(reason){
    try{
      const result=await this.raw(()=>({
        readyState:document.readyState,bodyReady:document.body?.classList.contains('ready')??false,
        view:document.body?.dataset.view||'',loadLabel:document.getElementById('loadLabel')?.textContent?.slice(0,150),
        progress:document.getElementById('load')?.value,retryVisible:document.getElementById('retry')?.hidden===false,
        diagnostics:window.__retiredBrowserDiagnostics||[]
      }))
      console.error('Isolated browser diagnostic '+reason,JSON.stringify(result))
    }catch{console.error('Isolated browser diagnostic unavailable')}
  }
  async waitForFunction(fn,arg,options){
    try{return await until(()=>this.evaluate(fn,arg),options?.timeout??this.timeout)}
    catch(error){await this.diagnose('waitForFunction');throw error}
  }
  locator(selector){
    const p=this,query=(operation,arg)=>p.evaluate(({selector,arg,operation})=>{
      const el=document.querySelector(selector)
      if(operation==='visible')return !!el&&el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})
      if(operation==='attribute')return el?.getAttribute(arg)??null
      if(operation==='text')return el?.innerText??null
      if(operation==='content')return el?.textContent??null
      if(operation==='focus'){el.focus();return document.activeElement===el}
      if(operation==='box'){
        if(!el)return null
        const r=el.getBoundingClientRect()
        return {x:r.x,y:r.y,width:r.width,height:r.height}
      }
      throw Error('Unknown native locator operation')
    },{selector,arg,operation})
    const visible=()=>query('visible')
    const element=async()=>{
      try{return await until(async()=>{
        if(!await visible())return false
        const value=await p.command('POST','/element',{using:'css selector',value:selector})
        return value[W3C]
      },p.timeout)}
      catch(error){await p.diagnose('locate '+selector);throw error}
    }
    const click=async touch=>{
      const id=await element()
      if(touch)await p.command('POST','/actions',{actions:[{type:'pointer',id:'native-touch',parameters:{pointerType:'touch'},actions:[
        {type:'pointerMove',duration:0,origin:{[W3C]:id},x:0,y:0},{type:'pointerDown',button:0},{type:'pointerUp',button:0}]}]})
      else await p.command('POST','/element/'+id+'/click',{})
      await p.drain()
    }
    return {
      click:()=>click(false),tap:()=>click(true),focus:async()=>{await element();assert(await query('focus'))},
      isVisible:visible,isHidden:async()=>!await visible(),
      waitFor:async({state}={state:'visible'})=>{
        assert.equal(state,'visible')
        try{return await until(visible,p.timeout)}catch(error){await p.diagnose('visible '+selector);throw error}
      },
      count:()=>p.evaluate(s=>document.querySelectorAll(s).length,selector),
      getAttribute:key=>query('attribute',key),
      innerText:()=>query('text'),textContent:()=>query('content'),
      evaluate:async fn=>{await element();const value=await p.command('POST','/execute/sync',{
        script:'return ('+fn.toString()+')(document.querySelector(arguments[0]))',args:[selector]});await p.drain();return value},
      boundingBox:()=>query('box')
    }
  }
}

async function main(){
  checkFixtureSources()
  assert.equal(version(chrome),version(driver),'Preinstalled Chrome/ChromeDriver major versions mismatch')
  const read=file=>readFileSync(resolve(dist,file),'utf8')
  loadTestRules(read)
  const {createJourney,saveSlot}=await import('./dist/rpg.js')
  const world=JSON.parse(read('rules/world-map.json')),data=JSON.parse(read('area.json'))
  const run=(mode,seed,store)=>createJourney(world,buildMap(data),store,seed,mode)
  const samples={}
  if(!quotaOnly)for(const [mode,seed,yaw] of [['all-cards',221,.15],['challenge',421,.45]]){
    const memory=new Map(),store={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)}
    const journey=run(mode,seed,store)
    journey.begin()
    const tile=journey.map.zones.get(0).cells[0]
    journey.enter({x:tile.x,y:tile.h,z:tile.z},yaw);assert(journey.interact().rest)
    samples[mode]=memory.get(saveSlot(mode));assert(samples[mode]);journey.suspend()
  }
  await listen(server)
  const portProbe=http.createServer();await listen(portProbe);const port=portProbe.address().port;await close(portProbe)
  const child=spawn(driver,['--port='+port,'--allowed-ips=127.0.0.1'],{stdio:['ignore','ignore','pipe']})
  let driverError
  child.on('error',error=>driverError=error)
  child.stderr.on('data',chunk=>process.stderr.write(chunk))
  const base='http://127.0.0.1:'+port,url='http://127.0.0.1:'+server.address().port
  try{
    await until(async()=>{if(driverError)throw driverError;return (await fetch(base+'/status',{signal:AbortSignal.timeout(1000)})).ok},10_000)
    const browser=new DriverBrowser(base)
    if(quotaOnly){
      const completed=await checkBattleSaveNotice(browser,url,run,saveSlot,{serverRoutes:true,quotaShard})
      const expected=quotaShard==='both'?['challenge','all-cards','first-failure']:quotaShard==='challenge'?['challenge']:['all-cards','first-failure']
      assert.deepEqual(completed,expected,'Missing or duplicate native quota browser scenario')
      assert.equal(deniedAudio,0,'Unexpected audio request')
      console.log('Completed native quota cases:',completed.join(','))
      if(process.env.GITHUB_OUTPUT)appendFileSync(process.env.GITHUB_OUTPUT,'cases='+completed.join(',')+'\n')
    }else await checkRetiredSaveEntry(browser,url,saveSlot,samples,{serverRoutes:true})
    console.log(quotaOnly?'Native Chrome quota warning/recovery passed':'Native Chrome browser gate: both modes passed','; denied audio requests:',deniedAudio)
  }finally{child.kill();await close(server)}
}

if(process.argv.includes('--check-static')){
  for(const p of ['/index.html','/dist/game.js','/music/tracks.js','/art/yinling/Yinling.glb.gz.1','/art/awakening/fujino.bin','/textures/night.webp'])assert(allowedVisualPath(p))
  for(const p of ['/music/B02.mp3','/audio/a.wav','/sound.mp3','/art/not-a-scene.bin','/random.gz','/music/catalog.json','/music/other.js','/music/tracks.js.mp3'])assert(!allowedVisualPath(p))
  checkFixtureSources()
  // Probe the actual local server: text metadata is served; a synthetic audio
  // path is rejected before opening any file. No media bytes are accessed.
  await listen(server)
  try{
    const local='http://127.0.0.1:'+server.address().port
    const catalog=await fetch(local+'/music/tracks.js')
    assert.equal(catalog.status,200)
    assert.match(catalog.headers.get('content-type'),/^text\/javascript/)
    assert.equal(await catalog.text(),readFileSync(resolve(dist,'music/tracks.js'),'utf8'))
    const blocked=await fetch(local+'/music/__fixture_denied_audio__.mp3')
    assert.equal(blocked.status,404);assert.equal(deniedAudio,1)
  }finally{await close(server)}
  const original=readFileSync(resolve(dist,'game.js'),'utf8'),instrumented=retiredSaveGameSource(original)
  assert(instrumented.includes('window.starts=0')&&!instrumented.endsWith('requestAnimationFrame(animate)\n}'))
  console.log('Static browser fixture routes/instrumentation passed (no browser was run)')
}else await main()
