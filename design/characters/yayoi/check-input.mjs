// Optional Playwright regression. Fulfill local files directly, with no game server.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
const root=new URL('../../../',import.meta.url)
async function open(touch){
  const p=await browser.newPage({hasTouch:touch,isMobile:touch,viewport:touch?{width:844,height:390}:{width:980,height:630}})
  await p.route('**/*',route=>{
    const path=new URL(route.request().url()).pathname
    if(!/^\/(dist|design\/characters\/yayoi)\//.test(path))return route.abort()
    return route.fulfill({path:fileURLToPath(new URL('.'+path,root))})
  })
  await p.goto('http://127.0.0.1/design/characters/yayoi/demo.html')
  await p.locator('#loading').waitFor({state:'detached',timeout:90000})
  return p
}
async function pace(page,expected){
  // Sample after movement has ticked, even if the previous frame had the same label.
  const label=await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>
    done(document.getElementById('location').textContent)))))
  assert(label.endsWith(expected),label+' should end in '+expected)
}
try{
  const p=await open(false),k=p.keyboard,button=p.locator('#run')
  const pressed=async on=>assert.equal(await button.getAttribute('aria-pressed'),String(on))
  await k.down('KeyW')
  await pace(p,'行走')
  await k.press('ShiftLeft')
  await pace(p,'奔跑')
  await pressed(true)
  await k.press('ShiftRight')
  await pace(p,'行走')
  await k.up('KeyW')
  await pressed(false)
  for(let i=0;i<3;i++)await k.down('ShiftRight')
  await pressed(false)
  await k.up('ShiftRight')
  await pressed(true)
  await k.down('KeyW')
  await pace(p,'奔跑')
  await button.click()
  await pressed(false)
  await pace(p,'行走')
  await k.up('KeyW')
  await button.click()
  await pressed(true)
  await k.press('ShiftLeft')
  await pressed(false)
  await k.down('ShiftLeft')
  await k.press('Tab')
  await k.up('ShiftLeft')
  await pressed(false)
  await k.down('ShiftLeft')
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await k.up('ShiftLeft')
  await pressed(false)
  await k.press('Space')
  await k.press('ShiftRight')
  await pressed(false)
  await k.press('Space')
  await p.close()
  console.log('W + Shift, tap before moving, repeats, button, shortcut, blur and pause passed')

  const phone=await open(true),cdp=await phone.context().newCDPSession(phone)
  const b=await phone.locator('#stick').boundingBox()
  const touch=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type,
    touchPoints:f==null?[]:[{x:b.x+b.width*f,y:b.y+b.height/2,id:1}]})
  await touch('touchStart',.24)
  await pace(phone,'行走')
  await touch('touchMove',.035)
  await pace(phone,'奔跑')
  await touch('touchMove',.28)
  await pace(phone,'行走')
  await touch('touchEnd')
  await pace(phone,'演武')
  const run=phone.locator('#run')
  assert.equal(await run.getAttribute('aria-pressed'),'false')
  await run.tap()
  await touch('touchStart',.24)
  await pace(phone,'行走')
  await touch('touchEnd')
  assert.equal(await run.getAttribute('aria-pressed'),'true')
  console.log('Landscape joystick walk, run, walk and release passed')
}finally{
  await browser.close()
}
