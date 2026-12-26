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
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader']})
  for(const [width,height,mobile] of [[320,568,true],[375,812,true],[667,375,true],[844,390,true],[1280,800,false]])for(const lang of ['en','zh-CN']){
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
      await page.locator('#awakening .skip').click()
      const room=lang==='en'?'Chapel of the Fallen Bell':'沉钟葬堂'
      await page.waitForFunction(room=>document.querySelector('#room').textContent===room,room,{timeout:10_000})
      const positions=await page.evaluate(()=>{
        const $$=s=>document.querySelector(s),controls=$$('#journey .fieldMenu')
        const [equipment,deck,gold]=controls.children,map=$$('#minimap'),guide=$$('#journey .guide')
        const rect=el=>el.getBoundingClientRect()
        const point=el=>{const r=rect(el);return {x:r.x+r.width/2,y:r.y+r.height/2}}
        const overlap=(a,b)=>{
          a=rect(a);b=rect(b)
          return Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))
        }
        const rows=[equipment,deck,gold].map(point)
        const deckCenter=point(deck),mapCenter=point(map)
        const deckHit=document.elementFromPoint(deckCenter.x,deckCenter.y)?.closest('button')===deck
        const mapHit=document.elementFromPoint(mapCenter.x,mapCenter.y)?.closest('button')===map
        const text=guide.textContent
        if(!text)guide.textContent='Guidance / 方向提示'
        const guideBelow=rect(guide).top>=Math.max(rect(deck).bottom,rect(gold).bottom)
        guide.textContent=text
        return {rows,deckCenter,mapCenter,deckHit,mapHit,guideBelow,deckText:deck.textContent,goldText:gold.textContent,goldVisible:gold.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&rect(gold).width>0,
          overlaps:[equipment,deck,gold].map(el=>overlap(el,map))}
      })
      assert.equal(await page.locator('#journey [data-act=attack]').count(),0)
      const label=`${width}×${height} ${lang}`
      const risk=page.locator('#journey .fieldRisk')
      assert.equal(await risk.innerText(),lang==='en'?'Roaming: None':'随机遇敌：无')
      assert(await risk.isVisible())
      assert.match(positions.deckText,lang==='en'?/Deck/:/牌组/)
      assert.deepEqual(positions.overlaps,[0,0,0],label+' overlaps minimap')
      assert(positions.deckHit&&positions.mapHit,label+' controls do not own their hit targets')
      assert(positions.goldVisible&&/^\d+ G$/.test(positions.goldText),label+' gold not visible')
      const [e,d,g]=positions.rows
      if(height>width)assert(Math.abs(e.y-d.y)<2&&g.y>e.y&&positions.guideBelow,label+' portrait rows/guide')
      else assert([d,g].every(p=>Math.abs(p.y-e.y)<2),label+' landscape menu is no longer inline')
      const [riskBox,menuBox]=await Promise.all([risk,page.locator('#journey .fieldMenu')].map(l=>l.boundingBox()))
      assert(riskBox.y+riskBox.height<=menuBox.y,label+' roaming risk sits under the menu buttons')
      await tap(positions.deckCenter.x,positions.deckCenter.y)
      await page.waitForFunction(()=>document.querySelector('#satchel').open,null,{timeout:5000})
      assert(!await page.locator('#chart').evaluate(el=>el.open))
      await page.keyboard.press('Escape')
      await page.waitForFunction(()=>!document.querySelector('#satchel').open,null,{timeout:5000})
      await tap(positions.mapCenter.x,positions.mapCenter.y)
      await page.waitForFunction(()=>document.querySelector('#chart').open,null,{timeout:5000})
      assert(!await page.locator('#satchel').evaluate(el=>el.open))
      if(width>height){
        // The drawing itself must be on screen when the map opens, with the player's room in it.
        const seen=await page.evaluate(()=>{
          const chart=document.querySelector('#chart').getBoundingClientRect(),map=document.querySelector('#chart .map-scroll').getBoundingClientRect()
          const r=document.querySelector('#rooms .here').getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
          return {share:(Math.min(map.bottom,chart.bottom)-map.top)/chart.height,here:!!document.elementFromPoint(x,y)?.closest('#rooms .here')}
        })
        assert(seen.share>.4&&seen.here,label+' map opens below the fold: '+JSON.stringify(seen))
      }
      console.log(label,positions.goldText,'Deck → satchel; minimap → chart; overlap 0 px²')
    }finally{await ctx.close()}
  }
  // Phones are held sideways: the next step must be readable there, in the player's
  // language, and leave the map, the arrow, the buttons and the stick alone.
  for(const [width,height] of [[667,375],[844,390]])for(const lang of ['en','zh-CN']){
    const ctx=await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true,locale:lang}),page=await ctx.newPage()
    try{
      await page.goto('http://127.0.0.1:'+server.address().port+(lang==='en'?'/?lang=en':'/'))
      await page.waitForSelector('body.ready',{timeout:45_000})
      await page.locator('#play').click();await page.locator('#awakening .skip').click()
      await page.waitForSelector('#wallGuide:not([hidden])',{timeout:20_000})
      const label=`${width}×${height} ${lang}`,guide=page.locator('#journey .guide')
      assert(await guide.isVisible(),label+' next step is hidden')
      assert.match(await guide.textContent(),lang==='en'?/^Follow the golden line/:/^沿金线向北/)
      const covered=await page.evaluate(line=>{
        const guide=document.querySelector('#journey .guide');guide.textContent=line
        const a=guide.getBoundingClientRect()
        return [...document.querySelectorAll('#minimap,#wallGuide,#stick,#top button,#journey button,.fieldRisk,.fieldMenu>span,#talkFujino')].filter(el=>{
          const b=el.getBoundingClientRect()
          return el.checkVisibility()&&Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top)
        }).map(el=>el.id||el.className||el.dataset.act)
      },lang==='en'?'Return along the carpet to the white-winged statue and choose Pray · Save.':'沿红毯返回白翼圣像，走近后选择「祈祷存档」。')
      assert.deepEqual(covered,[],label+' longest line covers controls')
      console.log(label,'next step visible, covers nothing')
    }finally{await ctx.close()}
  }
  // Load an ordinary campaign save near the encounter threshold, not a duel
  // debug mode. All decisive inputs below go to the production game page.
  const {execFileSync}=await import('node:child_process')
  const fixture=String.raw`import fs from 'node:fs/promises'; import {resolve} from 'node:path'; const dist='./dist'; const {default:vm}=await import('node:vm')
  const box=vm.createContext({console,structuredClone}),read=f=>fs.readFile(resolve(dist,f),'utf8')
  for(const [,src] of (await read('index.html')).matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(await read(src),box)
  globalThis.SoulGame=box.SoulGame
  const {createJourney,slot:saved}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
  const m=buildMap(JSON.parse(await read('area.json'))),memory=new Map()
  const j=createJourney(JSON.parse(await read('rules/world-map.json')),m,{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)},221)
  j.begin();const t=m.zones.get(26).cells.find(c=>c.cell===5),p={x:t.x,y:t.h,z:t.z}
  j.enter(p,0);j.walkRisk(p,0,.1)
  const r=j.state.roomExploration.fieldRisk;j.walkRisk(p,0,r.target-r.distance-.28)
  j.save(p,0)
    process.stdout.write(JSON.stringify([saved,memory.get(saved)]))`
  const [saved,encoded]=JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',fixture],{cwd:resolve(dist,'..'),maxBuffer:4*1024*1024}))
  const page=await browser.newPage({viewport:{width:375,height:640},deviceScaleFactor:1,reducedMotion:'reduce'})
  // Browser-only probe: tick the production movement loop with keyboard and
  // thumbstick state, then release. Never expose a runtime API in the game.
  await page.route('**/game.js',async route=>{
    const response=await route.fetch(),source=await response.text()
    const marker='  function move(dt){'
    assert(source.includes(marker))
    const probe=`  window.checkFieldCoast=()=>{
      const origin=player.clone(),originalBlock=events.blocks,facing=heading,results=[]
      for(const input of ['keyboard','touch','wall']){
        player.copy(origin);velocity.setScalar(0);heading=facing
        if(input==='wall')events.blocks=()=>true
        if(input==='keyboard')held.add('KeyW');else stick.z=-1
        let total=0,coast=0,maxError=0
        for(let i=0;i<12;i++){
          if(i===4){held.delete('KeyW');stick.z=0}
          const old=player.clone(),counted=move(1/60)||0
          const actual=Math.hypot(player.x-old.x,player.z-old.z)
          total+=actual;if(i>=4)coast+=actual
          maxError=Math.max(maxError,Math.abs(counted-actual))
        }
        results.push({input,total,coast,maxError});events.blocks=originalBlock
      }
      player.copy(origin);velocity.setScalar(0);heading=facing
      return results
    }\n`
    await route.fulfill({response,body:source.replace(marker,probe+marker)})
  })
  await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[saved,encoded])
  const url='http://127.0.0.1:'+server.address().port
  await page.goto(url);await page.waitForSelector('body.ready',{timeout:90_000})
  await page.locator('#play').click()
  await page.waitForSelector('.fieldRisk[data-risk="high"]')
  for(const {input,total,coast,maxError} of await page.evaluate(()=>window.checkFieldCoast())){
    assert.equal(maxError,0,input+' credited distance differs from actual steps')
    if(input==='wall')assert.equal(total,0);else assert(coast>0,input+' must physically coast after release')
  }
  await page.keyboard.press('ArrowRight');await page.keyboard.press('x')
  await page.locator('#minimap').click();await page.waitForSelector('#chart[open]')
  await page.keyboard.press('w');await page.keyboard.press('m')
  await page.waitForSelector('#chart:not([open])',{state:'attached'})
  assert(!await page.locator('body').evaluate(el=>el.classList.contains('fighting')))
  await page.keyboard.down('w')
  try{await page.waitForSelector('body.fighting',{timeout:150_000})}finally{await page.keyboard.up('w')}
  const battle=await page.evaluate(slot=>JSON.parse(localStorage.getItem(slot)).state.battle,saved)
  assert(battle?.encounterContext.roaming&&!battle.worldEventId&&!battle.fieldInitiative)
  await page.close()
  console.log('Actual game entry: loaded high risk, idle/turn/unused X/chart were free; W triggered a neutral roaming battle.')
}finally{
  await browser?.close()
  await new Promise(ok=>server.close(ok))
}
