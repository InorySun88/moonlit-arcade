// Optional: npm install --no-save --package-lock=false playwright && npx playwright install chromium
// node bench-minimap.mjs BASE_REF [pairs=7]   (or set CHROMIUM_PATH)
// Compare minimap rebuilds, not game FPS. Only dist/atlas.js differs between A/B.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium}=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist')
const [ref,pairs='7']=process.argv.slice(2),n=Number(pairs)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(n)&&n>0,'Pass BASE_REF and optionally a positive pair count')
const base=execFileSync('git',['show',ref+':dist/atlas.js'],{cwd:root})
const html=await readFile(resolve(dist,'index.html'),'utf8')
const rules=[...html.matchAll(/<script src="\.\/(rules\/[^"]+)"><\/script>/g)].map(m=>m[0]).join('')
const harness='<button id="minimap"><canvas width="360" height="360"></canvas><b></b></button>'+rules
const server=http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost'),path=resolve(dist,'.'+url.pathname)
    if(url.pathname==='/')return res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(harness)
    if(!path.startsWith(dist+sep))return res.writeHead(404).end()
    const data=url.pathname==='/atlas-base.js'?base:await readFile(path)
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
    const [{buildMap},{createJourney},a,b]=await Promise.all([
      import('./area.js'),import('./rpg.js'),import('./atlas-base.js'),import('./atlas.js')])
    const json=async f=>(await fetch(f)).json()
    const outer=buildMap(await json('./area.json')),trip=createJourney(await json('./rules/world-map.json'),outer,{},221)
    const cellar=trip.area(9),avenue=trip.area(1),lift=outer.lift.stops[1]
    // Give both variants a fresh output canvas. Repeated pixel readbacks can
    // change a browser's raster backend (including antialiasing of the arrow).
    function output(){
      const old=document.querySelector('canvas'),canvas=old.cloneNode()
      old.replaceWith(canvas)
      return canvas
    }
    const cases=[]
    function add(map,t,options={}){
      const p={x:t.x,y:t.h,z:t.z},level=t.level??t.zone.level
      cases.push({map,p,room:t.tower?-2:t.id,level,heading:.41,yaw:.19,...options})
    }
    // Walk through adjoining cells, cross a room, ride the lift, explore stairs,
    // change gates without moving, orbit the camera, and retrace a guided route.
    for(const id of [0,110,8])for(const t of outer.zones.get(id).cells.slice(0,3))add(outer,t)
    add(outer,{...lift,level:2,tower:true})
    for(const t of avenue.zones.get(7).cells.slice(0,3))add(avenue,t)
    const door=cellar.survey.devices.find(d=>d.edge&&!d.edge.bridge)
    for(const open of [false,true])add(cellar,door.edge.cell,{gate:door,open})
    for(const t of [...cellar.tiles.values()].filter(t=>t.step).slice(0,3))add(cellar,t)
    const bridge=cellar.survey.bridge
    for(const open of [false,true])add(cellar,bridge.cell,{gate:bridge.gate,open})
    const c=cases.at(-1),tree=new Map([[bridge.cell,{to:bridge.other}]])
    cases.push({...c,free:true,yaw:.92,tree},{...c,free:true,yaw:1.11,tree})
    function resetGates(){for(const c of cases)if(c.gate)c.gate.open=false}
    function draw(radar,c){
      if(c.gate)c.gate.open=c.open
      const player=c.free?{...c.p,x:c.p.x+1}:c.p
      radar(c.map,c.p,c.room,c.level,player,c.heading,c.yaw,c.tree,c.open?1:0)
    }
    const variants=[a,b]
    async function digest(canvas){
      const bytes=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
      return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes.buffer))].join('.')
    }
    const outputs=[],calls=[]
    for(const v of variants){
      resetGates()
      const canvas=output(),ctx=canvas.getContext('2d',{willReadFrequently:true})
      const radar=v.minimap(),proto=CanvasRenderingContext2D.prototype
      const fill=proto.fillRect,image=ctx.drawImage
      let ground,count=0
      proto.fillRect=function(...args){if(this.canvas.width===512)count++;return fill.apply(this,args)}
      ctx.drawImage=function(source,...args){ground=source;return image.call(this,source,...args)}
      try{
        const frames=[]
        for(const c of cases){draw(radar,c);frames.push([await digest(ground),await digest(canvas)])}
        outputs.push(frames);calls.push(count)
      }finally{proto.fillRect=fill;ctx.drawImage=image}
    }
    function measure(v){
      resetGates()
      const ctx=output().getContext('2d'),radar=v.minimap(),t=performance.now()
      for(const c of cases)draw(radar,c)
      ctx.getImageData(0,0,1,1)
      return performance.now()-t
    }
    for(const v of variants)measure(v)
    const times=[[],[]]
    for(let i=0;i<n;i++)for(const k of i%2?[1,0]:[0,1])times[k].push(measure(variants[k]))
    return {frames:cases.length,distinct:new Set(outputs[0].map(x=>x.join('/'))).size,
      mismatch:outputs[0].findIndex((frame,i)=>frame.some((hash,j)=>hash!==outputs[1][i][j])),calls,times}
  },n)
  assert.equal(out.mismatch,-1,'minimap pixel mismatch at case '+out.mismatch)
  assert(out.distinct>1&&out.calls[1]<out.calls[0],'real frames and fewer drawing commands required')
  const median=a=>{const s=[...a].sort((x,y)=>x-y);return (s[Math.floor((s.length-1)/2)]+s[Math.floor(s.length/2)])/2}
  console.log(JSON.stringify({chromium:browser.version(),base:ref,...out,medianMs:out.times.map(median)},null,2))
}finally{try{await browser?.close()}finally{server.closeAllConnections();server.close()}}
