// Optional Chromium check against the repository root served over local HTTP.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const url=new URL('/design/characters/yae/demo.html',process.argv[2]||'http://127.0.0.1:8416')
assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname))
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']})
try{
  for(const touch of [false,true]){
    const page=await browser.newPage(touch?{hasTouch:true,isMobile:true,viewport:{width:844,height:390}}:{})
    // Observe the speed after map collision, as received by the real animation.
    await page.route('**/rehearsal.mjs',route=>route.fulfill({contentType:'text/javascript',body:`
      import {performer as make} from './rehearsal.mjs?original'
      export function performer(...args){
        const actor=make(...args)
        return {...actor,pose(...a){window.speed=a[2];return actor.pose(...a)}}
      }
    `}))
    await page.goto(url.href)
    await page.locator('#loading').waitFor({state:'hidden',timeout:90000})
    const move=page.locator('#move'),keys=page.keyboard
    const running=async expected=>assert.equal(await move.getAttribute('aria-pressed'),String(expected))
    const speed=target=>page.waitForFunction(v=>Math.abs(window.speed-v)<.1,target)
    if(!touch){
      await keys.down('KeyW')
      await speed(1.69)
      await keys.press('ShiftLeft')
      await running(true)
      await speed(4.15)
      await keys.press('ShiftRight')
      await running(false)
      await speed(1.69)
      await keys.up('KeyW')
      await keys.down('ShiftRight')
      await running(false)
      await keys.down('ShiftRight') // OS repeat
      await running(false)
      await keys.up('ShiftRight')
      await running(true)
      await move.click()
      await running(false)
      await keys.press('ShiftRight+Tab')
      await running(false)
    }else{
      await move.tap()
      await running(true)
      const pad=await page.locator('#stick').boundingBox()
      const point={x:pad.x+pad.width*.1,y:pad.y+pad.height/2}
      const session=await page.context().newCDPSession(page)
      await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]})
      await speed(4.15)
      await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
      await speed(0)
      await running(true)
      await page.locator('#home').tap()
      await running(false)
    }
    await page.close()
    console.log(touch?'Landscape stick and run button OK':'W, Shift taps, repeat and button OK')
  }
}finally{await browser.close()}
