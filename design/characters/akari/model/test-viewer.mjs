// Real file:// launch. No HTTP server, network, or test-only scene API.
import {chromium} from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
process.chdir(import.meta.dirname)
mkdirSync('../.qa',{recursive:true})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
console.log('Offline Chromium',browser.version())
try{
  for(const [device,width,height,touch] of [['desktop',1360,900,false],['mobile',844,390,true]]){
    const viewport={width,height},errors=[]
    const page=await browser.newPage({viewport,screen:viewport,offline:true,isMobile:touch,hasTouch:touch,
      deviceScaleFactor:touch?2:1,serviceWorkers:'block'})
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(new URL('viewer.html',import.meta.url).href)
    await page.locator('#message').waitFor({state:'detached',timeout:45000})
    assert(await page.evaluate(()=>!navigator.onLine&&!window.studio))
    const press=async id=>{
      const b=page.locator(id)
      await (touch?b.tap():b.click())
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    }
    const active=async(id,on=true)=>assert.equal(await page.locator(id).getAttribute('aria-pressed'),String(on),id)
    const capture=async label=>{
      const path='../.qa/'+device+'-'+label+'.png'
      const shot=await page.screenshot({path})
      // Only compare the central part of the figure. Changes to the buttons or clock don't count.
      const d=touch?2:1
      return sharp(shot).extract({left:Math.floor(width*d*.35),top:Math.floor(height*d*.13),
        width:Math.floor(width*d*.3),height:Math.floor(height*d*.68)}).resize(160,160).removeAlpha().raw().toBuffer()
    }
    function changed(a,b,label){
      let n=0
      for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>16)n++
      assert(n>380,device+' '+label+' did not change the image')
    }
    const panelCheck=async()=>assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('button,input')].filter(b=>{
      const {x,y,width,height}=b.getBoundingClientRect()
      return x<0||y<0||x+width>innerWidth+1||y+height>innerHeight+1||document.elementFromPoint(x+width/2,y+height/2)!==b
    }).map(b=>b.id||b.textContent)),[])
    await panelCheck()
    const view=n=>'nav button:nth-child('+n+')',baseline=await capture('viewer')
    await active('#grip')
    await press('#free');await active('#free');await active('#grip',false)
    changed(baseline,await capture('empty'),'empty')
    await press('#grip');await active('#grip')
    let last=baseline
    for(const n of [2,3,4,5,7,8,6,1]){
      await press(view(n));await active(view(n))
      const next=await capture('view'+n)
      changed(last,next,'view '+n)
      last=next
    }
    await press(view(3));await press('#mark');await active(view(3))
    assert.equal(+await page.locator('#time').inputValue(),1.5)
    await capture('side-mark')
    await press(view(1));await press('#mark');await active(view(6))
    await active('#play',false);await active('#move')
    await press('#free');await active('#free');await active(view(1))
    await press('#grip')
    const x=Math.round(width*.5),y=Math.round(height*.46)
    if(touch){
      const session=await page.context().newCDPSession(page)
      const send=(type,...xs)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:xs.map((x,id)=>({x,y,id}))})
      await send('touchStart',x);await send('touchMove',x+95);await send('touchEnd')
      const rotated=await capture('drag')
      changed(baseline,rotated,'touch rotate')
      await send('touchStart',x-50,x+50);await send('touchMove',x-94,x+94);await send('touchEnd')
      changed(rotated,await capture('zoom'),'pinch')
    }else{
      await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+126,y+28,{steps:4});await page.mouse.up()
      const rotated=await capture('drag')
      changed(baseline,rotated,'drag')
      await page.mouse.wheel(0,-290)
      await page.waitForTimeout(180)
      const zoomed=await capture('zoom')
      changed(rotated,zoomed,'wheel')
      await page.mouse.down({button:'right'});await page.mouse.move(x+10,y+61);await page.mouse.up({button:'right'})
      changed(zoomed,await capture('pan'),'pan')
      await page.mouse.dblclick(x,y);await active(view(1))
    }
    await press(view(1));await press('#spin');await active('#spin')
    await page.waitForTimeout(360)
    await press('#spin');await active('#spin',false)
    changed(baseline,await capture('spin'),'autorotate')
    await press(view(1))
    for(const [id,duration] of [['#idle',5],['#move',3.6]]){
      await press(id);await active('#play');await active(id)
      const span=await page.evaluate(async duration=>{
        const input=document.querySelector('#time'),start=performance.now()
        if(Math.abs(+input.max-duration)>.001)throw Error('timeline duration')
        let prev=0,loops=0,frames=0
        while(performance.now()-start<duration*1000+9000){
          await new Promise(requestAnimationFrame)
          const t=+input.value
          if(t!==prev)frames++
          if(t<prev)loops++
          prev=t
          if(performance.now()-start>duration*1000&&loops)break
        }
        return {loops,frames}
      },duration)
      assert(span.loops>=1&&span.frames>3)
      console.log(device,id,span)
      await press('#play');await active('#play',false)
      const at=await page.locator('#time').inputValue()
      await page.waitForTimeout(150)
      assert.equal(await page.locator('#time').inputValue(),at)
    }
    await press('#time')
    const seek=+await page.locator('#time').inputValue()
    assert(Math.abs(seek-1.8)<.1)
    await press('#mark');await press('#play');await active('#play');await active(view(1))
    await press('#play');await press('#free');await press('#idle');await active('#free');await press('#play')
    await press('#move');await active('#grip');await press('#play');await press('#mark')
    if(touch){
      await page.setViewportSize({width:740,height:360});await panelCheck();await capture('compact')
    }
    assert.deepEqual(errors,[])
    console.log(device,'8 views, hands, pause, scrub, reset and gestures passed, no external requests or errors')
    await page.close()
  }
}finally{await browser.close()}
