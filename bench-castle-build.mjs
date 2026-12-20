// npm install --no-save --package-lock=false playwright && npx playwright install chromium
// node bench-castle-build.mjs BASE_REF [REPEATS=3]  (optional CHROMIUM_PATH)
// A/B changes only dist/castle.js. Measures CPU district construction, not GPU FPS.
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
const [ref,repeats='3']=process.argv.slice(2),n=Number(repeats)
assert(ref&&!ref.startsWith('-')&&Number.isInteger(n)&&n>0,'Pass BASE_REF and optionally a positive repeat count')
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
      for(const a of [o.instanceMatrix,o.instanceColor]){
        const length=o.count*a.itemSize
        out.set(a.array.subarray(0,length),i);i+=length
      }
    }
    return {submitMs,calls,triangles,active,batches:meshes.length,
      matrices:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',out.buffer))).join(','),
      image:renderer.domElement.toDataURL(),pose:[...player.toArray(),...camera.position.toArray(),camera.fov]}
  }`)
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
    res.writeHead(200,{'Content-Type':mime[extname(f)]||'application/octet-stream'});res.end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
let browser
try{
  console.log('base',ref,'runs per scene and variant',n)
  const samples={},expected=new Map()
  for(const [width,height,mobile] of [[375,812,true],[960,540,false]]){
    for(const rev of (mobile?['base','head']:['head','base'])){
      // Different processes: a driver's retained render targets and shader caches
      // from A must not affect B or exhaust the software GPU between contexts.
      browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
        args:['--disable-dev-shm-usage','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
      console.log(rev,width,'Chromium',browser.version())
      const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
      try{
        const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page)
        const errors=[];page.on('pageerror',e=>errors.push(e.message))
        await page.goto('http://127.0.0.1:'+server.address().port+'/'+rev+ '/',{waitUntil:'domcontentloaded'})
        await page.waitForFunction(()=>typeof window.surveyFrame==='function',null,{timeout:180000})
        for(let run=0;run<n;run++)for(const [number,region,room] of [['05',10,42],['06',11,0]]){
          if(!await page.locator('#chart').evaluate(el=>el.open))await page.keyboard.press('m')
          if(await page.locator('#regions [aria-pressed=true]').getAttribute('data-region')!==String(region))
            await page.locator('#regions [data-region="'+region+'"]').dispatchEvent('click')
          await page.locator('#roomPicker').selectOption(String(room),{force:true})
          assert.equal(await page.locator('body').getAttribute('data-region'),String(region))
          assert(!await page.locator('#leaveTour').isHidden())
          const ms=await page.evaluate(()=>window.surveyBuildMs),steps=[]
          // Hold forward for two simulation ticks in each scene; also compare the initial idle view.
          for(const step of (run===0?[0,1,2]:[0])){
            if(step===1)await page.keyboard.down('w')
            const r=await page.evaluate(f=>window.surveyFrame(f),run===0)
            steps.push(r.submitMs)
            if(run===0){
              const {submitMs,image,...rest}=r
              const signature={...rest,pixels:hash(image)}
              const key=[width,number,step].join('/')
              if(expected.has(key))assert.deepEqual(signature,expected.get(key),key+' render changed')
              else expected.set(key,signature)
              if(step===0)console.log(rev,key,rest.active,'visible instances;',rest.calls,'GL calls;',rest.triangles,'triangles;',signature.pixels.slice(0,12))
            }
          }
          await page.keyboard.up('w')
          await cdp.send('HeapProfiler.collectGarbage')
          const heap=await cdp.send('Runtime.getHeapUsage')
          const row=samples[[width,number,rev].join('/')]??={build:[],heapMiB:[],backingMiB:[],submit:[]}
          row.build.push(ms);row.heapMiB.push(heap.usedSize/1048576)
          row.backingMiB.push(heap.backingStorageSize/1048576);row.submit.push(...steps)
          console.log(rev,width,number,run+1,'build ms / heap + backing MiB:',ms.toFixed(1),row.heapMiB.at(-1).toFixed(1),row.backingMiB.at(-1).toFixed(1))
        }
        assert.deepEqual(errors,[])
      }finally{await browser.close();browser=null}
    }
  }
  const median=a=>{a=[...a].sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
  for(const [name,row] of Object.entries(samples))console.log(name,Object.fromEntries(Object.entries(row).map(([k,v])=>[k,Number(median(v).toFixed(1))])))
  console.log('All matched: pose, ordered float32 matrices/colors, draws, triangles and canvas pixels.')
}finally{await browser?.close();server.closeAllConnections();server.close()}
