// Optional WebGL regression. Run with Playwright + Chromium installed.
// Generate isolated challenge saves. Continue via the shipping title screen
// so the normal camera boom can end over 494 while the player stays in B8.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {resolve,sep} from 'node:path'
import {buildMap} from './dist/area.js'
import {loadTestRules} from './load-test-rules.mjs'

const root=resolve(import.meta.dirname,'dist'),read=f=>readFileSync(resolve(root,f),'utf8')
loadTestRules(read)
const {createJourney,saveSlot}=await import('./dist/rpg.js')
const {chromium}=createRequire(import.meta.url)('playwright')
const mode='challenge',key=saveSlot(mode),world=JSON.parse(read('rules/world-map.json'))
function save(cell,east){
  const map=buildMap(JSON.parse(read('area.json'))),db=new Map()
  const run=createJourney(world,map,{getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)},1609467,mode)
  const t=map.zones.get(456).cells.find(t=>t.cell===cell)
  const p={x:t.x+(east?-1.7:1.7),y:t.h,z:t.z+(cell===2?-3.1:3.1)}
  assert(map.at(p.x,p.z,p.y)===t)
  run.begin()
  assert(run.enter(p,east?Math.PI/2:-Math.PI/2).ok)
  assert.equal(run.state.node,456)
  return db.get(key)
}
// Measure broad patches of the actual colour frame, away from the actor
// and HUD. Allow different lighting, shimmer and rasterisation across GPUs.
async function coverage({png,east,cell}){
  const img=await createImageBitmap(await (await fetch('data:image/png;base64,'+png)).blob())
  const ctx=new OffscreenCanvas(img.width,img.height).getContext('2d')
  ctx.drawImage(img,0,0)
  function fraction(x,y,w,h,match){
    const {data}=ctx.getImageData(x,y,w,h)
    let n=0
    for(let i=0;i<data.length;i+=4)if(match(data[i],data[i+1],data[i+2]))n++
    return n/(w*h)
  }
  const landmark=east?fraction(cell===2?643:733,233,68,28,(r,g,b)=>r>18&&r>2*g&&r>2*b)
    :fraction(100,145,205,32,(r,g,b)=>r>30&&r>1.3*b)
  const floor=fraction(east?790:12,323,62,14,(r,g,b)=>b>24&&b>r*1.1)
  return {landmark,floor}
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,
  args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
  for(const cell of [2,3])for(const east of [true,false]){
    const page=await browser.newPage({viewport:{width:880,height:484},deviceScaleFactor:1,reducedMotion:'reduce',locale:'zh-CN'})
    const errors=[],label='456/'+cell+(east?' east':' west')
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*',route=>{
      const url=new URL(route.request().url()),path=resolve(root,url.pathname.slice(1)||'index.html')
      return url.origin==='http://localhost'&&path.startsWith(root+sep)?route.fulfill({path}):route.abort()
    })
    await page.addInitScript(([k,v])=>localStorage.setItem(k,v),[key,save(cell,east)])
    await page.goto('http://localhost/?mode=challenge',{waitUntil:'domcontentloaded'})
    await page.waitForSelector('body.ready[data-view=title]',{timeout:120000})
    await page.locator('#quality').evaluate(q=>{q.value='0';q.dispatchEvent(new Event('input',{bubbles:true}))})
    assert(!await page.locator('#reflection').isChecked())
    await page.locator('#play').click()
    await page.waitForSelector('body[data-view=walk] #room:has-text("洗桶槽")',{timeout:120000})
    const png=(await page.screenshot()).toString('base64')
    const result=await page.evaluate(coverage,{png,east,cell})
    console.log(label,result)
    assert.deepEqual(errors,[])
    assert(result.landmark>(east?.8:.18),label+(east?' crown banner obscured':' west grating obscured'))
    assert(result.floor>.6,label+' wash channel floor obscured')
    await page.close()
  }
}finally{await browser.close()}
