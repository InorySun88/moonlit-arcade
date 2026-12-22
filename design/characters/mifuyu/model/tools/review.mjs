// Real file:// sessions. No local server, browser storage or remote assets.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import sharp from 'sharp'

process.chdir(path.resolve(import.meta.dirname,'..'))
fs.mkdirSync('.qa',{recursive:true})
const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu']})
const errors=[]
async function open(name,phone=false,proof=false){
  const page=await browser.newPage({viewport:phone?{width:844,height:390}:{width:1440,height:900},
    hasTouch:phone,isMobile:phone,deviceScaleFactor:phone?2:1,offline:true,reducedMotion:'reduce'})
  page.setDefaultTimeout(20000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,240))})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,180))})
  await page.goto(pathToFileURL(name+'.html').href+(proof?'#still':''))
  await page.waitForFunction(()=>!document.getElementById('loading')||window.failed)
  assert.deepEqual(errors,[])
  assert.equal(await page.evaluate(()=>window.failed),undefined)
  assert.equal(await page.locator('#demo').isVisible(),false)
  return page
}

async function check(name,phone){
  const solo=name==='field',page=await open(name,phone)
  const prefix='.qa/offline-'+name+'-'+(phone?'phone':'desktop')+'-'
  const shot=tag=>page.screenshot({path:prefix+tag+'.jpg',quality:94})
  const press=selector=>page.locator(selector)[phone?'tap':'click']()
  const active=selector=>page.locator(selector).getAttribute('aria-pressed')
  const value=()=>page.locator('#seek').evaluate(e=>e.valueAsNumber)
  const seek=t=>page.locator('#seek').evaluate((e,t)=>{
    e.value=t
    e.dispatchEvent(new Event('input',{bubbles:true}))
  },t)
  const layout=async()=>{
    const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll('header,footer,button,input,select,canvas'))
      .filter(o=>{
        const r=o.getBoundingClientRect()
        return r.width>0&&(r.x<-.5||r.y<-.5||r.right>innerWidth+.5||r.bottom>innerHeight+.5)
      }).map(o=>o.id||o.textContent.trim()))
    assert.deepEqual(overflow,[])
  }
  await layout()
  const initial=await shot('start')
  const image=await sharp(initial).stats()
  assert(image.channels[0].stdev>38)
  assert.equal(await active('#clip button:nth-child('+(solo?3:6)+')'),'true')
  if(!solo){
    await press('#mode button:nth-child(4)')
    for(const [i,alt] of [[0,'持弓确认稿'],[1,'V02 本人右侧'],[2,'V03 背面'],[3,'V02 本人右侧'],[0,'V01 正面']]){
      await press('#angles button:nth-child('+(i+1)+')')
      await page.waitForFunction(name=>{
        const img=document.getElementById('drawing')
        return !img.hidden&&img.alt===name&&img.complete&&img.naturalWidth===1024
      },alt)
      if(i<2)await shot('reference-'+(alt.startsWith('V')?alt.slice(0,3):'armed'))
    }
    await press('#mode button:nth-child(2)')
    assert(!await page.locator('#old').isVisible())
    await press('#lod button:last-child')
    assert.equal(await active('#lod button:last-child'),'true')
    await press('#mode button:nth-child(3)')
    assert(!await page.locator('#new').isVisible())
    await press('#mode button:first-child')
    await press('#lod button:first-child')
    await press('#relax')
    assert.equal(await active('#relax'),'false')
  }
  await page.selectOption('#speed','.5')
  for(const [k,t] of [0,7.72,.21,.155,3.54,0].entries()){
    const selector='#clip button:nth-child('+(k+1)+')'
    await press(selector)
    assert.equal(await active(selector),'true')
    if(k===1){
      await page.waitForFunction(()=>document.getElementById('seek').valueAsNumber>.02)
      await press('#play')
      assert.equal(await page.locator('#play').getAttribute('aria-label'),'播放')
    }
    await seek(t)
    if(k===1||k===3)await shot(k===1?'draw':'run')
    if(k===1)assert.equal(await page.locator('#moment').textContent(),'屏息')
    if(k===3){
      await press('#prev')
      assert(Math.abs((await value())-8/60)<.001)
      await press('#next')
      assert(Math.abs((await value())-.15)<.001)
    }
  }
  for(let index=1;index<=4;index++)await page.selectOption('#lens',{index})
  await page.selectOption('#lens',{index:0})
  await press('#relax')
  assert.equal(await active('#relax'),'true')
  await press('#clay')
  assert.equal(await active('#clay'),'true')
  for(let i=1;i<=4;i++){
    const id='#angles button:nth-child('+i+')'
    await press(id)
    assert.equal(await active(id),'true')
    if(i===2)await shot('profile')
  }
  const canvas=page.locator('canvas')
  const snapshot=()=>canvas.screenshot({type:'jpeg',quality:70})
  const {x,y,width,height}=await canvas.boundingBox()
  const cx=x+width*.54,cy=y+height*.54
  const before=await snapshot()
  if(phone){
    const cdp=await page.context().newCDPSession(page)
    const touch=(type,...coords)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:coords.map(([x,y],id)=>({x,y,id}))})
    await touch('touchStart',[cx,cy])
    await touch('touchMove',[cx+131,cy+28]);await touch('touchEnd')
    const turn=await snapshot()
    assert(!turn.equals(before),'single-finger orbit')
    await touch('touchStart',[cx-39,cy],[cx+39,cy])
    await touch('touchMove',[cx-91,cy+5],[cx+109,cy-14]);await touch('touchEnd')
    assert(!(await snapshot()).equals(turn),'two-finger zoom')
    await page.setViewportSize({width:667,height:375})
    await layout()
  }else{
    await page.mouse.move(cx,cy);await page.mouse.down()
    await page.mouse.move(cx-119,cy+15,{steps:4});await page.mouse.up()
    const turn=await snapshot()
    assert(!turn.equals(before),'mouse orbit')
    await page.mouse.wheel(0,-290)
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))))
    assert(!(await snapshot()).equals(turn),'wheel zoom')
    await canvas.dblclick()
    assert.equal(await active('#angles button:first-child'),'true')
  }
  assert.deepEqual(errors,[])
  console.log(name,phone?'landscape touch':'desktop','offline, six takes, timeline, cameras and gestures passed')
  await page.close()
}
try{
  console.log('Headless Chromium',browser.version())
  if(process.argv.includes('--proofs')){
    const {proofs}=await import('./proofs.mjs')
    await proofs(process.argv.includes('--screens')?null:await open('compare',false,true))
  }else{
    for(const name of ['compare','field'])for(const mobile of [false,true])await check(name,mobile)
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
