// Optional Playwright + Chromium. [CPU_RATE=4] node bench-corridor-catalog.mjs BASE_REF [pairs=11]
// Time just the boot-time corridor catalog installer, not downloads, rendered frames or GPU work.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium}=createRequire(import.meta.url)('playwright')
const [ref,count='11']=process.argv.slice(2),pairs=Number(count)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(pairs)&&pairs>0,'Pass BASE_REF [positive pair count]')
const cpuRate=Number(process.env.CPU_RATE||1)
assert(Number.isFinite(cpuRate)&&cpuRate>=1,'CPU_RATE must be at least 1')
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist'),module='rules/corridor-bosses.js'
const base=execFileSync('git',['show',ref+':dist/'+module],{cwd:root,encoding:'utf8'})
const head=await readFile(resolve(dist,module),'utf8')
const html=await readFile(resolve(dist,'index.html'),'utf8')
// Same classic rules and RPG module graph/order as normal startup. No renderer/ticking while timing.
const scripts=[...html.matchAll(/<script src="\.\/(rules\/[^"]+)"><\/script>/g)].map(m=>m[0]).join('')
assert(scripts.length>0&&html.includes('game.js'))
const server=http.createServer(async(req,res)=>{
  try{
    const m=/^\/(base|head)\/(.*)$/.exec(new URL(req.url,'http://localhost').pathname)
    if(!m)return res.writeHead(404).end()
    if(!m[2])return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(scripts+'<script type="module">import "./rpg.js"; window.ready=true</script>')
    const path=resolve(dist,m[2])
    if(!path.startsWith(dist+sep))return res.writeHead(404).end()
    // Static imports are evaluated first; these two marks surround only the unchanged module body boundaries.
    const body=m[2]===module?'performance.mark("catalog-start");\n'+(m[1]==='base'?base:head)+'\nperformance.mark("catalog-end");'
      :await readFile(path)
    res.writeHead(200,{'Content-Type':extname(path)==='.js'?'text/javascript; charset=utf-8':'application/octet-stream'})
    res.end(body)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-dev-shm-usage']})
  const samples={base:[],head:[]}
  let expected
  for(let i=-1;i<pairs;i++)for(const rev of i%2===0?['base','head']:['head','base']){
    const ctx=await browser.newContext()
    try{
      const page=await ctx.newPage()
      if(cpuRate!==1){const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:cpuRate})}
      await page.goto('http://127.0.0.1:'+server.address().port+'/'+rev+'/')
      await page.waitForFunction(()=>window.ready===true)
      const {ms,...actual}=await page.evaluate(async()=>{
        const ms=performance.measure('catalog','catalog-start','catalog-end').duration
        const G=window.SoulGame,{cards,monsters}=G.getContent()
        const values=[cards,monsters,G.RED,G.MONSTERS,G.court.roster]
        const bytes=new TextEncoder().encode(JSON.stringify(values))
        const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('')
        return {ms,counts:values.map(v=>Object.keys(v).length),digest}
      })
      if(!expected)expected=actual
      assert.deepEqual(actual,expected,'catalog data or insertion order changed')
      if(i>=0)samples[rev].push(ms)
    }finally{await ctx.close()}
  }
  const median=a=>{a=[...a].sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
  console.log(JSON.stringify({chromium:browser.version(),ref,pairs,cpuRate,...expected,mediansMs:[median(samples.base),median(samples.head)],samples},null,2))
}finally{try{await browser?.close()}finally{server.closeAllConnections();server.close()}}
