// npm install --no-save --package-lock=false playwright && npx playwright install chromium
// node bench-map-entry.mjs BASE_REF [cold-warm|views] [REPEATS=3] (optional CHROMIUM_PATH).
// Local fixture; real WebGL, game code and controls. Fixed steps, 375x812 emulation,
// DPR 0.5 and Performance quality leave headroom for a software GPU. Not phone FPS.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium}=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist')
const [ref,mode='views',repeats='3']=process.argv.slice(2),n=Number(repeats)
assert(ref&&!ref.startsWith('-')&&['views','cold-warm'].includes(mode)&&Number.isInteger(n)&&n>0,'Pass BASE_REF and optionally a positive repeat count')
const base=execFileSync('git',['show',ref+':dist/castle.js'],{cwd:root,maxBuffer:2e6})
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png'}
const hash=s=>createHash('sha256').update(s).digest('hex')
function probe(source){
  function replace(needle,value){
    assert.equal(source.split(needle).length,2,'missing/nonunique bench hook: '+needle)
    source=source.replace(needle,value)
  }
  replace('Object.assign(world,buildCastle(layer,map,kit,lights))',`
    const startBuild=performance.now()
    Object.assign(world,buildCastle(layer,map,kit,lights))
    window.surveyBuildMs=performance.now()-startBuild`)
  // Run the unmodified draw pipeline at fixed timesteps, not at the emulated GPU's rate.
  // Only the initial animation scheduler is replaced. Boot and tour use normal game UI.
  replace('  bindInput()\n  requestAnimationFrame(animate)',`  bindInput()
  const inputAt=performance.now()
  window.releaseGPU=()=>renderer.forceContextLoss()
  window.drainGPU=()=>renderer.getContext().finish()
  window.probeEntry=()=>{
    const start=performance.now()
    $('play').click()
    document.querySelector('#awakening[open] .skip')?.click()
    const before=player.toArray()
    window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))
    move(1/60)
    window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))
    const after=player.toArray(),end=performance.now()
    return {titleMs:inputAt,inputFrameMs:end-start,firstMoveMs:inputAt+end-start,buildMs:window.surveyBuildMs,before,after}
  }
  window.surveyFrame=async fingerprint=>{
    renderer.info.autoReset=false
    renderer.info.reset()
    const start=performance.now()
    draw(1/60)
    const submitMs=performance.now()-start
    const {calls,triangles}=renderer.info.render
    if(!fingerprint)return {submitMs,calls,triangles}
    const meshes=layer.children.filter(o=>o.isInstancedMesh&&o.name==='Castle masonry')
    const active=meshes.reduce((n,o)=>n+o.count,0),out=new Float32Array(meshes.length+active*19)
    let i=0
    for(const o of meshes){
      out[i++]=o.count
      if(!o.count)continue
      for(const a of [o.instanceMatrix,o.instanceColor]){
        const length=o.count*a.itemSize
        out.set(a.array.subarray(0,length),i);i+=length
      }
    }
    return {submitMs,calls,triangles,active,batches:meshes.length,
      matrices:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',out.buffer))).join(','),
      capacity:meshes.reduce((n,o)=>n+o.instanceMatrix.count,0),pixels:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(renderer.domElement.toDataURL())))).join(','),pose:[...player.toArray(),...camera.position.toArray(),camera.fov]}
  }`)
  replace('  title()\n  draw(0)', "  quality.value='0';pipeline3d.resize(0);reflection.checked=false\n  title()\n  draw(0)")
  if(mode==='views')replace('if(window.ResizeObserver)new ResizeObserver(resize).observe(graphics)','if(false)void resize')
  return source
}
const game=probe(await readFile(resolve(dist,'game.js'),'utf8'))
const server=http.createServer(async(req,res)=>{
  try{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
    const match=/^\/(base|head)\/(.*)$/.exec(pathname)
    if(!match)return res.writeHead(404).end()
    const f=resolve(dist,match[2]||'index.html')
    if(!f.startsWith(dist+sep))return res.writeHead(404).end()
    const data=match[2]==='game.js'?game:match[1]==='base'&&match[2]==='castle.js'?base:await readFile(f)
    res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream','Cache-Control':'public,max-age=3600'});res.end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
let browser
try{
  console.log('base',ref,'mode',mode,'paired runs',mode==='views'?1:n)
  const outer=[[0,0],[0,8],[0,494],[1,0],[1,9],[1,43]],chapel=[[2,24],[2,66],[2,104]]
  const groups=mode==='views'?[chapel,outer]:[[]]
  const expected=new Map(),width=375,height=812
  for(const rooms of groups)for(let run=0;run<(mode==='views'?1:n);run++)for(const rev of (run%2?['head','base']:['base','head'])){
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--in-process-gpu','--num-raster-threads=1','--disable-gpu-watchdog','--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:0.5,isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page),errors=[];page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      performance.setResourceTimingBufferSize(2000)
      Object.defineProperty(Crypto.prototype,'getRandomValues',{value:a=>{a.fill(221);return a}})
      window.gpuBufferBytes=0
      const original=WebGL2RenderingContext.prototype.bufferData
      WebGL2RenderingContext.prototype.bufferData=function(target,data,...args){
        window.gpuBufferBytes+=typeof data==='number'?data:data?.byteLength||0
        return original.call(this,target,data,...args)
      }
    })
    for(const cache of mode==='views'?['cold']:['cold','warm']){
      if(cache==='warm'){await page.evaluate(()=>window.releaseGPU());await page.goto('about:blank')}
      await page.goto('http://127.0.0.1:'+server.address().port+'/'+rev+'/',{waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>typeof window.surveyFrame==='function',null,{timeout:180000})
      if(mode==='cold-warm'){
        const result=await page.evaluate(()=>{
          const resources=performance.getEntriesByType('resource').reduce((m,r)=>{
            const ext=r.name.split('.').at(-1),v=m[ext]??=[0,0,0];v[0]++;v[1]+=r.encodedBodySize;v[2]+=r.transferSize;return m
          },{})
          return {...window.probeEntry(),gpuBytes:window.gpuBufferBytes,resources}
        })
        assert.notDeepEqual(result.before,result.after,'W must move at the first actual game movement tick')
        console.log(JSON.stringify({rev,run,cache,...result}))
      }else {
        await page.locator('#play').dispatchEvent('click')
        await page.evaluate(()=>document.querySelector('#awakening[open] .skip')?.click())
      }
    }
    if(mode==='cold-warm'){assert.deepEqual(errors,[]);await browser.close();browser=null;continue}
    for(const [region,room] of rooms){
      await page.evaluate(()=>window.drainGPU())
      if(!await page.locator('#chart').evaluate(el=>el.open))await page.keyboard.press('m')
      if(await page.locator('#regions [aria-pressed=true]').getAttribute('data-region')!==String(region))await page.locator('#regions [data-region="'+region+'"]').dispatchEvent('click')
      await page.locator('#roomPicker').selectOption(String(room),{force:true})
      assert.equal(await page.locator('body').getAttribute('data-region'),String(region))
      await cdp.send('HeapProfiler.collectGarbage')
      const r=await page.evaluate(async()=>({...(await window.surveyFrame(true)),buildMs:window.surveyBuildMs}));const {pixels,matrices,...out}=r;console.log('pose',rev,region,room,JSON.stringify({...out,pixels:hash(pixels).slice(0,12),matrices:hash(matrices).slice(0,12)}))
      const fingerprint=JSON.stringify({pixels,matrices,active:r.active,pose:r.pose,triangles:r.triangles,calls:r.calls})
      if(rev==='head')assert.equal(fingerprint,expected.get(region+'/'+room),'scene changed '+region+'/'+room)
      else expected.set(region+'/'+room,fingerprint)
    }
    assert.deepEqual(errors,[]);await browser.close();browser=null
  }
}finally{await browser?.close();server.closeAllConnections();server.close()}
