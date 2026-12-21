// Optional real-browser side of check-friendships.mjs --browser. Fixtures come
// from legal chest, boss and hand-in journeys. The default boots the entire game.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createServer} from 'node:http'
import {createRequire} from 'node:module'
import {resolve,extname,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

async function checkLayout(p,touch){
  const panel=p.locator('#friendship'),body=panel.locator('.bondBody')
  assert.equal(await panel.locator('li').count(),20)
  for(const [width,height] of touch?[[1162,525],[740,350],[640,320]]:[[1162,525],[1366,768]]){
    await p.setViewportSize({width,height});console.log('Check oath layout',width,height)
    await p.evaluate(()=>document.fonts.ready)
    const bounds=await panel.evaluate(m=>{
      const rect=e=>{const {x,y,width,height,bottom,right}=e.getBoundingClientRect();return {x,y,width,height,bottom,right}}
      const el=q=>m.querySelector(q),action=el('.bondBack'),a=rect(action),body=el('.bondBody')
      return {view:rect(m),title:rect(el('h2')),rank:rect(el('.bondRank')),held:rect(el('.bondHand')),body:rect(body),
        note:rect(el('[role=status]')),actions:rect(el('.bondActions')),back:a,offer:rect(el('.bondOffer')),
        hits:document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)===action,
        width:body.scrollWidth-body.clientWidth,overflow:body.scrollHeight-body.clientHeight}
    })
    const {view,title,rank,held,body:b,note,actions,back,offer}=bounds
    if(process.env.BOND_DEBUG)console.log('Oath geometry',width,height,JSON.stringify(bounds))
    assert(view.x>=0&&view.y>=0&&view.right<=width+1&&view.bottom<=height+1)
    assert(title.bottom<=rank.y+1&&rank.bottom<=held.y+1&&held.bottom<=b.y+1)
    assert(b.bottom<=(note.height?note.y:actions.y)+1&&(!note.height||note.bottom<=actions.y+1))
    assert(back.y>=actions.y&&back.bottom<=view.bottom&&back.height>=44&&offer.height>=44&&bounds.hits)
    assert(Math.abs(title.x-rank.x)<2&&Math.abs(title.x-b.x)<2&&bounds.width<2)
    assert.equal(await p.locator('#awakening[open] .talkChoices').isVisible(),true)
    if(height<=525)assert(bounds.overflow>0)
    if(process.env.BOND_SCREEN_DIR&&width===1162)await p.screenshot({scale:'css',path:resolve(process.env.BOND_SCREEN_DIR,(touch?'zh':'en')+'-1162x525.png')})
    if(!bounds.overflow)continue
    await body.focus()
    if(touch){
      const cdp=await p.context().newCDPSession(p),x=Math.round(b.x+b.width/2),top=Math.ceil(b.y+8),y=Math.floor(b.bottom-8)
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
      for(const pos of [.2,.4,.6,.8,1])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:Math.round(y-(y-top)*pos)}]})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()
    }else await p.keyboard.press('End')
    await p.waitForFunction(()=>document.querySelector('.bondBody').scrollTop>0)
    const at=await panel.locator('.bondBack').boundingBox();assert(Math.abs(at.y-back.y)<1)
    await body.evaluate(el=>el.scrollTo(0,0))
  }
}

export async function browserCheck(cases){
  const {chromium}=createRequire(import.meta.url)('playwright')
  const root=fileURLToPath(new URL('./dist/',import.meta.url))
  const mime={'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml'}
  const server=createServer((req,res)=>{
    const file=resolve(root,'.'+new URL(req.url,'http://localhost').pathname.replace(/\/$/,'/index.html'))
    if(!file.startsWith(resolve(root)+sep))return res.writeHead(403).end()
    const stream=fs.createReadStream(file);stream.on('error',()=>res.writeHead(404).end())
    stream.once('ready',()=>{res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');stream.pipe(res)})
  })
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  const addr='http://127.0.0.1:'+server.address().port
  let browser
  try{
    browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
      ignoreDefaultArgs:['--disable-dev-shm-usage'],args:['--disable-gpu-shader-disk-cache','--media-cache-size=65536','--enable-webgl','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disk-cache-size=4194304','--num-raster-threads=1']})
    for(const [mode,touch] of [['challenge',true],['all-cards',false]]){
      if(process.env.BOND_BROWSER_MODE&&mode!==process.env.BOND_BROWSER_MODE)continue
      const ctx=await browser.newContext({viewport:touch?{width:740,height:350}:{width:850,height:478},isMobile:touch,hasTouch:touch,
        deviceScaleFactor:.5,reducedMotion:'reduce',...(touch?{userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0 Mobile Safari/537.36'}:{})})
      const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(35000)
      p.on('crash',()=>console.error('Chromium renderer crashed',mode))
      p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
      const click=async q=>{
        // A projected NPC button moves by subpixels every frame. Hit-test the
        // live control and send real pointer input rather than waiting for two
        // identical animation frames or dispatching a synthetic DOM click.
        console.log(mode,'→',q)
        if(q==='#resume')await p.locator(q).scrollIntoViewIfNeeded()
        const point=await p.waitForFunction(q=>{
          const e=document.querySelector(q);if(!e||e.disabled||e.hidden)return
          const b=e.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
          if(b.width&&b.height&&e.contains(document.elementFromPoint(x,y)))return {x,y}
        },q,{polling:125})
        const {x,y}=await point.jsonValue();await point.dispose()
        if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
      },ready=()=>p.waitForSelector('body.ready')
      // Low-memory machines can exercise the production Journey, talk menu and
      // oath dialog without allocating the 3D scene. The default also verifies
      // the actual title's Continue and the projected, nearby NPC button.
      const dialogOnly=process.env.BOND_DIALOG_ONLY==='1'
      if(dialogOnly)await p.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',body:`
        import {createJourney} from './rpg.js'
        import {buildMap} from './area.js'
        import {awakening} from './awakening.js'
        const q=id=>document.getElementById(id),json=url=>fetch(url).then(r=>r.json())
        const trip=createJourney(await json('./rules/world-map.json'),buildMap(await json('./area.json')),localStorage,221,${JSON.stringify(mode)})
        if(!trip.saved||trip.incompatible)throw Error('Missing compatible Continue')
        document.documentElement.lang=${JSON.stringify(touch?'zh-CN':'en')}
        const txt=(en,zh)=>${touch} ? zh : en,nop=()=>{}
        const talk=awakening(q('awakening'),{trip,txt,touch:${touch},release:nop,resumeWalk:nop,hint:nop,effect:nop,lookAtAltar:nop,guideToAltar:nop})
        document.body.classList.add('ready');q('loading').classList.add('settled')
        q('play').onclick=()=>{trip.begin();document.body.dataset.view='walk';talk()}
      `}))
      const game=addr+'/?mode='+mode+(touch?'':'&lang=en')
      const {key,raw}=cases.find(v=>v.mode===mode)
      if(!dialogOnly){
        // Keep the new-game rescue, empty wallet, clue and nearby-NPC entry
        // coverage. A separate, legitimately banked Continue follows below.
        await p.goto(game,{waitUntil:'domcontentloaded'});await ready()
        await click('#configBtn');await p.locator('#quality').selectOption('0');await click('#resume');await click('#play')
        await p.locator('#awakening[open] .rescue').evaluate(img=>img.decode())
        assert(!(await p.locator('#awakening .talkChoices').isVisible()));await click('#awakening .skip')
        await click('#talkFujino');await click('#awakening .friendship')
        assert(await p.locator('.bondOffer').isDisabled());assert.match(await p.locator('.bondClue').textContent(),/藏兵侧室|Arms Reserve/)
        await click('.bondBack');await click('#awakening .skip')
      }
      // Load the real field save at a neutral same-origin page before the title.
      // The game is unmodified and this is an isolated test storage context.
      await p.goto(addr+'/moon.svg');await p.evaluate(([k,r])=>localStorage.setItem(k,r),[key,raw])
      await p.goto(game,{waitUntil:'domcontentloaded'});await ready()
      if(!dialogOnly){
        await click('#configBtn');await p.locator('#quality').selectOption('0');await click('#resume')
        assert.match(await p.locator('#play').textContent(),/Continue|继续冒险/)
      }
      await click('#play')
      const panel='#friendship[open]'
      if(!dialogOnly){
        if(process.env.BOND_DEBUG)console.log('Full scene after Continue:',await p.evaluate(()=>({
          view:document.body.dataset.view,classes:document.body.className,title:document.querySelector('#play').textContent,
          detail:document.querySelector('#campaignModeDetail').textContent,open:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),
          npc:document.querySelector('#talkFujino').outerHTML,room:document.querySelector('#room')?.textContent,active:document.activeElement?.id})))
        await click('#talkFujino')
      }
      await click('#awakening .friendship');await p.waitForSelector(panel)
      assert.match(await p.locator('.bondRank').textContent(),/0\/20/);assert(await p.locator('.bondOffer').isEnabled())
      assert.equal(await p.locator('.bondBack').evaluate(el=>el===document.activeElement),true)
      const rows=await p.locator('.bondList li').allTextContents()
      assert.match(rows[4],/基础大剑|Basic greatsword/);assert.match(rows[4],/基础卡组|basic deck/);assert.match(rows[9],/天阶|Sky Steps/);assert.match(rows[19],/月门狮心|Moon-Gate Lionheart/)
      await checkLayout(p,touch)
      const saved=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.friendships.fujino.rank,key)
      for(let level=1;level<=20;level++){
        await click('.bondOffer');assert.equal(await saved(),level)
        assert.match(await p.locator('.bondRank').textContent(),new RegExp(level+'/20'))
        assert.match(await p.locator('#friendship [role=status]').textContent(),/回礼：|Gift: /)
        assert(await p.locator('.bondOffer').isDisabled())
        if(level===1){
          // Three actions plus a live gift receipt fit at the narrowest touch
          // size; the scrollable rewards never push the active action offscreen.
          const box=await p.locator('.bondNext').boundingBox(),note=await p.locator('#friendship [role=status]').boundingBox()
          assert(box&&note&&box.y>=note.y+note.height-1&&box.y+box.height<=p.viewportSize().height)
        }
        if(level===20)assert(await p.locator('.bondOffer').isHidden())
        else if([4,5,10,15].includes(level)){
          if(touch)await click('.bondBack')
          else{await p.keyboard.press('Escape');await p.waitForSelector(panel,{state:'hidden'})}
          assert(await p.locator('#awakening .talkChoices').isVisible());await click('#awakening .friendship')
        }else await click('.bondNext')
        assert.equal(await saved(),level)
      }
      await click('.bondBack')
      await click('#awakening .chat');await click('#awakening .prev');await click('#awakening .tutorial')
      assert(await p.locator('#awakening .lesson').isVisible());await click('#awakening .skip')
      assert.deepEqual(errors,[]);await ctx.close()
      console.log(mode+': '+(dialogOnly?'focused Journey/talk integration':'full title/Continue + nearby NPC')+', scrolling oath, hand-ins, reopening, chat and tutorial OK')
    }
  }finally{await browser?.close();server.closeAllConnections();await new Promise(ok=>server.close(ok))}
}
