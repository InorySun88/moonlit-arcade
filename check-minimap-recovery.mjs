// Optional browser regression: install playwright and Chromium as for check-field-menu.mjs.
// CHROMIUM_PATH=/path/to/chrome node check-minimap-recovery.mjs
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium}=createRequire(import.meta.url)('playwright')
const dist=resolve(fileURLToPath(new URL('./dist/',import.meta.url)))
const html=await readFile(resolve(dist,'index.html'),'utf8')
const button=html.match(/<button id="minimap"[^]*?<\/button>/)[0]
const rules=[...html.matchAll(/<script src="\.\/rules\/[^"]+"><\/script>/g)].map(m=>m[0]).join('')
const harness='<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./screen.css"><body data-view="walk">'+button+rules
const server=http.createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname
    if(pathname==='/')return res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'}).end(harness)
    const path=resolve(dist,'.'+pathname)
    if(!path.startsWith(dist+sep))return res.writeHead(404).end()
    const type={'.js':'text/javascript','.css':'text/css','.json':'application/json'}[extname(path)]
    const data=await readFile(path)
    res.writeHead(200,{'Content-Type':type||'application/octet-stream'}).end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--disable-gpu','--disable-webgl']})
  for(const dpr of [1,2]){
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:dpr})
    await page.goto('http://127.0.0.1:'+server.address().port)
    const stats=await page.evaluate(async()=>{
      const [{buildMap},{createJourney},{minimap},{wallDirections},{buildCastle},{lighting},{solidKit},T]=
        await Promise.all(['area','rpg','atlas','outer-wall-plan','castle','light','geometry','vendor/three'].map(n=>import('./'+n+'.js')))
      const json=async n=>(await fetch('./'+n+'.json')).json(),outer=buildMap(await json('area'))
      const trip=createJourney(await json('rules/world-map'),outer,null,782347),scene=new T.Scene()
      buildCastle(scene,outer,solidKit(await json('sculta')),lighting(scene,{}));trip.begin()
      const check=(ok,msg)=>{if(!ok)throw Error(msg)}
      const canvas=document.querySelector('#minimap canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
      const blit=ctx.drawImage,clear=outer.clear
      let ground,blits=0,samples=0
      ctx.drawImage=function(source,...args){ground=source;blits++;return blit.call(this,source,...args)}
      outer.clear=(...args)=>{samples++;return clear(...args)}
      const radar=minimap(trip),tile=outer.zones.get(3).cells[0],tree=wallDirections(outer,outer.curtain.breach.trigger)
      check(tile.zone.name==='断柱长廊'&&tree.get(tile).steps===21,'expected Fallen Colonnade, 21 steps to the cracked wall')
      const draw=(map,t,route=null,gate=0,yaw=0)=>{
        const p={x:t.x,z:t.z,y:t.h}
        radar(map,p,t.id,t.level??t.zone.level,p,Math.PI,yaw,route,gate)
      }
      const here=(yaw=0)=>draw(outer,tile,tree,0,yaw)
      const pixels=c=>new Uint32Array(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer)
      const same=(a,b)=>a.length===b.length&&a.every((p,i)=>p===b[i])
      const restore=c=>{
        // Resizing to its existing width gives the real browser context a blank
        // bitmap and identity state. Signal the same restoration event as the UA.
        c.width=c.width;c.dispatchEvent(new Event('contextrestored'))
      }
      here();const good=pixels(canvas),terrain=pixels(ground)
      const floor=ctx.getImageData(0,0,canvas.width,canvas.height).data
      let neighbour=0,room=0
      for(let i=0;i<floor.length;i+=4){
        if(floor[i]===66&&floor[i+1]===91&&floor[i+2]===113)neighbour++
        if(floor[i]===114&&floor[i+1]===143&&floor[i+2]===162)room++
      }
      check(neighbour>5000&&room>250,'real neighbouring terrain and current room required')
      const counts=[blits,samples];here()
      check(blits===counts[0]&&samples===counts[1],'stationary healthy frame should do no work')
      // Walking real 1F west-wing bays after a reset used to leave parallel
      // golden road segments and distant gate marks on return to the colonnade.
      restore(ground)
      for(const t of outer.zones.get(634).cells)draw(outer,t,tree)
      here()
      check(same(terrain,pixels(ground))&&same(good,pixels(canvas)),'west-wing trail leaked into the colonnade')
      restore(ground);here()
      check(same(terrain,pixels(ground))&&same(good,pixels(canvas)),'terrain did not recover while standing still')
      for(let i=1;i<60;i++)here(i) // the cells around are read over the next moving frames
      here()
      const stable=samples
      restore(canvas);here();check(same(good,pixels(canvas))&&samples===stable,'HUD-only restore should reuse healthy terrain')
      here(.9);check(!same(good,pixels(canvas))&&same(terrain,pixels(ground))&&samples===stable,'view cone must rotate independently')
      here()
      canvas.width=canvas.height=240;here()
      const centre=ctx.getImageData(120,120,1,1).data
      check(centre[0]===255&&centre[1]===218&&centre[2]===116&&samples===stable,'resized HUD must centre player without resampling')
      canvas.width=canvas.height=360;here();check(same(good,pixels(canvas)),'HUD resize round trip')
      ground.width=ground.height=256;here()
      check(ground.getContext('2d').getTransform().a===2&&pixels(ground).some(Boolean),'resized backing must use its actual scale')
      ground.width=ground.height=512;here();check(same(terrain,pixels(ground))&&same(good,pixels(canvas)),'terrain resize round trip')
      // Overlapping authored storeys must repaint their own floor, not disclose
      // the other after a restore. Also cover a different region's closed gate.
      const low=[...outer.tiles.values()].find(t=>t.above&&t.zone.level!==t.above.zone.level)
      draw(outer,low);const below=pixels(canvas)
      draw(outer,low.above);const above=pixels(canvas)
      check(!same(below,above),'stacked floors must differ')
      restore(ground);draw(outer,low.above);check(same(above,pixels(canvas)),'wrong upper storey')
      draw(outer,low);check(same(below,pixels(canvas)),'wrong lower storey')
      const post=outer.zones.get(5).bossTile
      const hasColour=(r,g,b)=>pixels(canvas).includes((0xff000000|(b<<16)|(g<<8)|r)>>>0)
      draw(outer,post)
      check(hasColour(255,116,123),'first-time champion marker missing')
      trip.state.worldState.receipts.wall_guard_5={status:'done'}
      draw(outer,post,null,1)
      check(hasColour(144,247,234)&&!hasColour(255,116,123),'replay marker missing')
      const cellar=trip.area(9),door=cellar.survey.devices.find(d=>d.edge&&!d.edge.bridge)
      draw(cellar,door.edge.cell);const closed=pixels(canvas)
      door.open=true;draw(cellar,door.edge.cell,null,1);const open=pixels(canvas)
      check(!same(closed,open),'cellar barrier must visibly open')
      restore(ground);draw(cellar,door.edge.cell,null,1);check(same(open,pixels(canvas)),'stale closed gate')
      door.open=false;draw(cellar,door.edge.cell);check(same(closed,pixels(canvas)),'stale open gate')
      here();window.checkRotation=()=>{
        here();check(same(good,pixels(canvas)),'orientation changed compass/route or floor')
        return document.querySelector('#minimap').getBoundingClientRect().width
      }
      return {dpr:devicePixelRatio,room,neighbour,portrait:window.checkRotation()}
    })
    await page.setViewportSize({width:844,height:390})
    const landscape=await page.evaluate(()=>window.checkRotation())
    assert(stats.portrait>0&&landscape>0&&stats.portrait!==landscape,'production CSS must resize the round HUD')
    console.log(JSON.stringify({...stats,landscape}))
    await page.close()
  }
}finally{try{await browser?.close()}finally{server.closeAllConnections();server.close()}}
