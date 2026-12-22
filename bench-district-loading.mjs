// Real cold browser module requests for the checked-out index versus BASE_REF.
// No WebGL/phone speed claims: stopping at the real renderer guard isolates ESM.
// npm i --no-save --package-lock=false playwright; CHROMIUM_PATH=... node bench-district-loading.mjs BASE_REF
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
const root=fileURLToPath(new URL('.',import.meta.url)),dist=resolve(root,'dist')
const ref=process.argv[2]
assert(ref&&!ref.startsWith('-'),'Provide the baseline git revision')
const git=(args)=>execFileSync('git',args,{cwd:root,maxBuffer:12e6})
const lines=(args)=>new Set(git(args).toString().trim().split('\n'))
const old=lines(['ls-tree','-r','--name-only',ref,'dist']),changed=lines(['diff','--name-only',ref,'--','dist'])
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp'}
const server=http.createServer(async(req,res)=>{
  try{
    const match=/^\/(base|head)\/(.*)$/.exec(decodeURIComponent(new URL(req.url,'http://localhost').pathname))
    if(!match)return res.writeHead(404).end()
    const [,which,name]=match,rel='dist/'+(name||'index.html'),file=resolve(root,rel)
    if(!file.startsWith(dist+sep)||(which==='base'&&!old.has(rel)))return res.writeHead(404).end()
    const data=which==='base'&&changed.has(rel)?git(['show',ref+':'+rel]):await readFile(file)
    const ext=extname(file),body=ext==='.js'?gzipSync(data,{level:6}):data
    res.writeHead(200,{'Content-Type':mime[ext]||'application/octet-stream','Content-Length':body.length,...ext==='.js'?{'Content-Encoding':'gzip'}:{},'Cache-Control':'public,max-age=3600'}).end(body)
  }catch{res.writeHead(404).end()}
})
await new Promise((yes,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',yes)})
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-webgl','--disable-dev-shm-usage']})
const painters=['avenue','chapel','archive','ballroom','tides','skybridge','clock','crown','cellar','keep-heart','keep-shell','foundry','crypt']
// Accept the original all-eager baseline or the later Avenue-only baseline.
const basePainters=old.has('dist/district-painters.js')?['avenue']:painters
const js=()=>performance.getEntriesByType('resource').filter(r=>new URL(r.name).pathname.endsWith('.js')).map(r=>[new URL(r.name).pathname.split('/').slice(2).join('/'),r.encodedBodySize,r.decodedBodySize])
const summary=(rows)=>({requests:rows.length,gzip:rows.reduce((n,r)=>n+r[1],0),raw:rows.reduce((n,r)=>n+r[2],0)})
const samples={}
try{
  for(const [i,which] of ['base','head','head','base'].entries()){
    const ctx=await browser.newContext({viewport:{width:640,height:360}})
    const page=await ctx.newPage()
    const faults=[]
    page.on('pageerror',err=>faults.push(err.message))
    page.on('response',res=>{if(res.status()>=400&&new URL(res.url()).pathname.endsWith('.js'))faults.push(res.status()+' '+res.url())})
    await page.addInitScript(()=>performance.setResourceTimingBufferSize(1500))
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+which+'/',{waitUntil:'load'})
    await page.waitForFunction(()=>!document.querySelector('#retry').hidden,null,{timeout:10000})
    assert.match(await page.locator('#loadLabel').textContent(),/WebGL 2 is unavailable/)
    const rows=await page.evaluate(js),names=rows.map(r=>r[0])
    assert.equal(new Set(names).size,rows.length,'duplicate module requests')
    assert(rows.every(r=>r[1]>0&&r[2]>0),'missing encoded resource size')
    for(const name of painters)assert.equal(names.includes(name+'.js'),which==='base'&&basePainters.includes(name),name)
    const totals=summary(rows)
    if(samples[which])assert.deepEqual(totals,samples[which])
    else samples[which]=totals
    console.log(which,JSON.stringify(totals))
    if(i===1){
      const check=await page.evaluate(async()=>{
        const {readPainter,districtPainter}=await import('./district-painters.js')
        if(readPainter(0)!==null)throw Error('Outer Wall must be ready')
        const a=readPainter(12)
        if(!a||a!==readPainter(12))throw Error('duplicate in-flight import')
        await a
        if(readPainter(12)!==null||typeof districtPainter(12).build!=='function')throw Error('warm return refetched')
        return performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.js')).map(r=>new URL(r.name).pathname.split('/').at(-1))
      })
      for(const name of painters)assert.equal(check.includes(name+'.js'),name==='crypt','loading royal crypt fetched '+name)
      const royal=summary(await page.evaluate(js))
      const all=await page.evaluate(async()=>{
        const {readPainter,districtPainter}=await import('./district-painters.js')
        const chapel=readPainter(2),avenue=readPainter(1)
        if(!chapel||!avenue||avenue!==readPainter(1))throw Error('Chapel must share the in-flight Avenue load')
        await chapel
        if(readPainter(1)||readPainter(2)||typeof districtPainter(1).skyline!=='function'||
          districtPainter(2).skyline!==districtPainter(1).skyline)throw Error('Avenue and Chapel must both be ready')
        for(let id=1;id<13;id++){
          await readPainter(id);const m=districtPainter(id)
          for(const fn of id===10?['heart','shell','finish']:['build'])if(typeof m[fn]!=='function')throw Error('Missing '+id+':'+fn)
        }
        return true
      })
      assert(all)
      console.log('royal crypt after first load',JSON.stringify(royal),'all regions visited',JSON.stringify(summary(await page.evaluate(js))))
      // Reuse the actual production panel and the same public helper in its normal ready state.
      await page.evaluate(async()=>{
        const {districtLoading}=await import('./district-loading.js')
        const loading=document.querySelector('#loading')
        document.body.classList.add('ready');loading.classList.add('settled')
        const gate=districtLoading(loading,(en)=>en), moved=[]
        window.testGate={gate,moved,read:()=>{
          const read=Promise.withResolvers();gate.wait(read.promise,()=>moved.push(true));return read
        }}
        const chart=document.querySelector('#chart');chart.showModal()
        window.oldGate=testGate.read()
      })
      const dialog=page.locator('dialog.district-loading')
      await dialog.getByRole('button',{name:'Cancel'}).click()
      await page.evaluate(()=>{window.newGate=testGate.read();oldGate.resolve()})
      assert(await dialog.isVisible(),'stale completion closed a new transition')
      assert.equal(await page.evaluate(()=>testGate.moved.length),0,'cancelled target mounted')
      await page.evaluate(()=>newGate.reject(new Error('offline fixture')))
      await dialog.getByText(/current location is unchanged/).waitFor()
      assert(await dialog.getByRole('button',{name:'Reload'}).isVisible())
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('#chart').evaluate(d=>d.open),true,'underlying atlas lost')
      await page.evaluate(()=>{const read=testGate.read();read.resolve()})
      await page.waitForFunction(()=>testGate.moved.length===1&&!testGate.gate.active)
    }
    assert.deepEqual(faults,[])
    await ctx.close()
  }
  assert(samples.head.gzip<samples.base.gzip&&samples.head.requests<samples.base.requests)
  console.log('cold script savings',JSON.stringify(Object.fromEntries(Object.keys(samples.base).map(k=>[k,samples.base[k]-samples.head[k]]))))
}finally{await browser.close();server.closeAllConnections();server.close()}
