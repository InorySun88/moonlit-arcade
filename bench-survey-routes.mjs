// Optional Playwright + Chromium. Run: node bench-survey-routes.mjs BASE_REF [pairs=7]
// Times one new guidance tree, not a rendered frame. Graphs, gates and minimap are production code.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium}=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist')
const [baseRef,pairs='7']=process.argv.slice(2),n=Number(pairs)
assert(baseRef&&!baseRef.startsWith('-')&&Number.isSafeInteger(n)&&n>0,'Pass BASE_REF [positive pair count]')
const base=execFileSync('git',['show',baseRef+':dist/cellar-floor.js'],{cwd:root})
const html=await readFile(resolve(dist,'index.html'),'utf8')
const rules=[...html.matchAll(/<script src="\.\/(rules\/[^"]+)"><\/script>/g)].map(m=>m[0]).join('')
const harness='<button id="minimap"><canvas width="360" height="360"></canvas><b></b></button>'+rules
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost'),path=resolve(dist,'.'+url.pathname)
    if(url.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(harness)
    if(!path.startsWith(dist+sep))return res.writeHead(404).end()
    const data=url.pathname==='/cellar-floor-base.js'?base:await readFile(path)
    res.writeHead(200,{'Content-Type':extname(path)==='.js'?'text/javascript; charset=utf-8':'application/json'}).end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined})
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:'+server.address().port)
  const out=await page.evaluate(async n=>{
    const [{buildMap},{createJourney},{wallDirections},{cellarDirections:base},{minimap},{districtOrder}]=await Promise.all([
      import('./area.js'),import('./rpg.js'),import('./outer-wall-plan.js'),import('./cellar-floor-base.js'),import('./atlas.js'),import('./regions.js')])
    const json=async f=>(await fetch(f)).json()
    const trip=createJourney(await json('./rules/world-map.json'),buildMap(await json('./area.json')),{},221)
    const compare=(a,b)=>{
      if(a.size!==b.size)throw Error('reachable tile count differs')
      const other=b.entries()
      for(const [cell,path] of a){
        const [key,p]=other.next().value
        if(key!==cell||p.steps!==path.steps||p.to!==path.to||p.metres!==path.metres)throw Error('route differs at '+cell.id+'/'+cell.cell)
      }
    }
    // Duplicate relaxations and equal-distance branches must retain the same arrow.
    const nodes=Array.from({length:5},(_,id)=>({id,links:[]}))
    for(const [i,j,length] of [[0,1,8],[0,2,2],[0,3,2],[3,1,3],[2,1,3],[2,4,4],[3,4,4]]){
      nodes[i].links.push({to:nodes[j],length});nodes[j].links.push({to:nodes[i],length})
    }
    const ties=wallDirections({survey:true},nodes[0])
    compare(base(nodes[0]),ties)
    if(ties.get(nodes[1]).to!==nodes[3]||ties.get(nodes[4]).to!==nodes[3])throw Error('tie order changed')
    const routes=[],cases=[],pixels=[]
    let checked=0,entries=0
    for(const {id} of districtOrder){
      const map=trip.area(id)
      if(!map.survey)continue
      const rooms=[...map.zones.values()],devices=map.survey.devices
      for(const state of [0,1,2]){
        devices.forEach((g,i)=>g.open=state===2||state===1&&i%2===0)
        const chosen=[rooms[0],rooms[Math.floor(rooms.length/2)],rooms.at(-1)]
        for(const room of chosen){
          const dest=room.center,a=base(dest),b=wallDirections(map,dest)
          compare(a,b);checked++;entries+=a.size
          if([2,9,10].includes(id)&&state===2&&room===chosen[1]){
            cases.push({id,map,dest,tiles:a.size})
            // Compare the actual yellow route overlay at a nontrivial walkable start.
            const start=[...a.keys()].find(t=>a.get(t).steps>=8&&!t.step)
            if(!start)throw Error('no eight-step route')
            async function paint(tree){
              const old=document.querySelector('canvas'),canvas=old.cloneNode()
              old.replaceWith(canvas)
              const ctx=canvas.getContext('2d',{willReadFrequently:true}),p={x:start.x,y:start.h,z:start.z}
              minimap()(map,p,start.id,start.level,p,.2,.3,tree,0)
              const hash=await crypto.subtle.digest('SHA-256',ctx.getImageData(0,0,360,360).data)
              return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')
            }
            const digest=await paint(a)
            if(digest!==await paint(b)||digest===await paint(null))throw Error('route overlay differs or missing')
            pixels.push([id,digest])
          }
        }
      }
    }
    // Each pair uses the same in-memory production tiles. Alternate order and warm both implementations.
    for(const {id,map,dest,tiles} of cases){
      const times=[[],[]]
      const run=k=>k?wallDirections(map,dest):base(dest)
      for(let i=0;i<3;i++)for(const k of [0,1])run(k)
      for(let i=0;i<n;i++)for(const k of i%2?[1,0]:[0,1]){
        const start=performance.now(),tree=run(k),ms=performance.now()-start
        if(tree.size!==tiles)throw Error('test gate state changed')
        times[k].push(ms)
      }
      const median=a=>{a=[...a].sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
      routes.push({id,tiles,ms:times.map(median),samples:times})
    }
    return {checked,entries,pixels,routes}
  },n)
  assert(out.checked>=90&&out.entries>100000&&out.routes.length===3)
  console.log(JSON.stringify({chromium:browser.version(),baseRef,n,...out},null,2))
}finally{try{await browser?.close()}finally{server.closeAllConnections();server.close()}}

