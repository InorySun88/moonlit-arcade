// Optional browser regression (does not add a dependency to the game):
// npm install --no-save --package-lock=false playwright
// npx playwright install chromium
// node check-field-menu.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium}=createRequire(import.meta.url)('playwright')
const dist=fileURLToPath(new URL('./dist/',import.meta.url))
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'}
const server=http.createServer(async(req,res)=>{
  let path,ext
  try{
    const url=new URL(req.url,'http://127.0.0.1')
    path=resolve(dist,'.'+decodeURI(url.pathname==='/'?'/index.html':url.pathname))
    if(!path.startsWith(dist.endsWith(sep)?dist:dist+sep))return res.writeHead(404).end()
    ext=extname(path)
    const data=await fs.readFile(path)
    res.writeHead(200,{'Content-Type':mime[ext]||'application/octet-stream'}).end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',ok)})
let browser
try{
  browser=await chromium.launch({headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
  for(const [width,height,mobile] of [[320,568,true],[375,812,true],[1280,800,false]])for(const lang of ['en','zh-CN']){
    const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
    const page=await ctx.newPage()
    const url='http://127.0.0.1:'+server.address().port
    const tap=async(x,y)=>mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y)
    try{
      await page.goto(url)
      await page.waitForFunction(()=>document.body.classList.contains('ready'),null,{timeout:45_000})
      if(await page.locator('html').getAttribute('lang')!==lang) await page.locator('#language').click()
      assert.equal(await page.locator('html').getAttribute('lang'),lang)
      await page.locator('#play').click()
      const room=lang==='en'?'Moon Gate':'月门前厅'
      await page.waitForFunction(room=>document.querySelector('#room').textContent===room,room,{timeout:10_000})
      const positions=await page.evaluate(()=>{
        const $$=s=>document.querySelector(s),controls=$$('#journey .fieldMenu')
        const [attack,equipment,deck,gold]=controls.children,map=$$('#minimap'),guide=$$('#journey .guide')
        const rect=el=>el.getBoundingClientRect()
        const point=el=>{const r=rect(el);return {x:r.x+r.width/2,y:r.y+r.height/2}}
        const overlap=(a,b)=>{
          a=rect(a);b=rect(b)
          return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))
        }
        const rows=[attack,equipment,deck,gold].map(point)
        const deckCenter=point(deck),mapCenter=point(map)
        const deckHit=document.elementFromPoint(deckCenter.x,deckCenter.y)?.closest('button')===deck
        const mapHit=document.elementFromPoint(mapCenter.x,mapCenter.y)?.closest('button')===map
        const text=guide.textContent
        if(!text)guide.textContent='Guidance / 方向提示'
        const guideBelow=rect(guide).top>=Math.max(rect(deck).bottom,rect(gold).bottom)
        guide.textContent=text
        return {rows,deckCenter,mapCenter,deckHit,mapHit,guideBelow,deckText:deck.textContent,goldText:gold.textContent,goldVisible:gold.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&rect(gold).width>0,
          overlaps:[attack,equipment,deck,gold].map(el=>overlap(el,map))}
      })
      const label=`${width}×${height} ${lang}`
      assert.match(positions.deckText,lang==='en'?/Deck/:/牌组/)
      assert.deepEqual(positions.overlaps,[0,0,0,0],label+' overlaps minimap')
      assert(positions.deckHit&&positions.mapHit,label+' controls do not own their hit targets')
      assert(positions.goldVisible&&/^\d+ G$/.test(positions.goldText),label+' gold not visible')
      const [a,e,d,g]=positions.rows
      if(mobile)assert(Math.abs(a.y-e.y)<2&&Math.abs(d.y-g.y)<2&&d.y>a.y&&positions.guideBelow,label+' portrait rows/guide')
      else assert([e,d,g].every(p=>Math.abs(p.y-a.y)<2),label+' desktop menu is no longer inline')
      await tap(positions.deckCenter.x,positions.deckCenter.y)
      await page.waitForFunction(()=>document.querySelector('#satchel').open,null,{timeout:5000})
      assert(!await page.locator('#chart').evaluate(el=>el.open))
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.querySelector('#satchel').open,null,{timeout:5000})
      await tap(positions.mapCenter.x,positions.mapCenter.y)
      await page.waitForFunction(()=>document.querySelector('#chart').open,null,{timeout:5000})
      assert(!await page.locator('#satchel').evaluate(el=>el.open))
      console.log(label,positions.goldText,'Deck → satchel; minimap → chart; overlap 0 px²')
    }finally{await ctx.close()}
  }
}finally{
  await browser?.close()
  await new Promise(ok=>server.close(ok))
}
