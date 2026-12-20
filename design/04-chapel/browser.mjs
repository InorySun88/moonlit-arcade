import {readFile,writeFile,mkdir} from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import {slot} from '../../dist/save-slots.js'
// Use the saves written by CHAPEL_PROOF=.qa/proof node check-chapel-walk.mjs.
// CHAPEL_V4_PROOF may point at the matching run's pre-remodel main saves.
// Feed a fixed delta to the real game loop. All interactions use browser inputs.
const {chromium,devices}=await import(process.env.PLAYWRIGHT_CORE||'playwright')
const gallery=['entry','entry:phone','prayer','prayer:phone','avenue','room-20','room-7','room-98','lord',
  'room-24','room-66','room-104','room-71','room-87','gate-82','gate-82:phone','gate-94','gate-99',
  ...['foot','locked','bolt','high','ladder'].flatMap(key=>[key+'-117',key+'-127']),'ladder-117:phone']
if(process.env.CHAPEL_V4_PROOF)gallery.push('v4-ordinary','v4-rain','v4-rope:phone','v4-checkpoint','v4-battle','v4-loot','v4-invalid')
function instrument(){
  window.step=({n=1,dt=.05})=>{
    for(let i=0;i<n;i++)if(!paused())draw(dt)
    const {x,y,z}=player
    return {
      area:map.area.id,node:trip.state.node,point:[x,y,z],yaw,pitch,heading,view,tour:!!tour,
      shrine:map.at(x,z,y)?.zone?.shrine?.cell,prayer:ride?.prayer,t:ride?.t,ladder:ride?.landing?.id,
      prompt:trip.prompt(),next:trip.passage()?.to,look:!!vista,gate:trip.state.roomExploration?.chapel,
      battle:duel.active,trail:trail?.target?.id,body:document.body.dataset.view,
      guide:direction.hidden?null:targetName.textContent,room:document.getElementById('room').textContent,
      sound:window.water?.(),motion:motion.checked
    }
  }
  window.ready=()=>!regionLoading.active&&(map.area.id!==2||['masters','bronze','glass','standards'].every(name=>layer.children.some(o=>o.material?.name===name&&o.material.uniforms?.pattern?.value?.image?.width>1)))
}
const root=path.resolve('dist'),dir='.qa/live'
await mkdir(dir,{recursive:true})
const src=await readFile(path.join(root,'game.js'),'utf8')
const tail=src.lastIndexOf('requestAnimationFrame(animate)')
assert(tail>0)
const output=src.slice(0,tail)+';('+instrument+')()\n}'
const sound=(await readFile(path.join(root,'sound.js'),'utf8')).replace('  return {\n    async toggle()',`  window.water=()=>({on,flow,gain:stream?.gain.value,status:ctx?.state})
  return {
    async toggle()`)
const browser=await chromium.launch({args:['--mute-audio',...process.platform==='darwin'?['--use-angle=metal','--enable-gpu']:[]]})
try{
  for(const opt of process.argv.length>2?process.argv.slice(2):gallery){
    assert(gallery.includes(opt),'Unknown check '+opt)
    const [tag,device]=opt.split(':'),mobile=!!device
    const viewport=mobile?{width:844,height:390}:{width:1280,height:800}
    const page=await browser.newPage({...mobile?devices['iPhone 13 landscape']:{},viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:'no-preference'})
    if(mobile)assert.match(await page.evaluate(()=>navigator.userAgent),/iPhone/)
    const errors=[]
    page.on('pageerror',err=>{errors.push(err.message);console.error(err.stack.slice(0,600))})
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
    await page.route('**/*',route=>{
      const u=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(u.pathname))
      if(u.origin!=='http://chapel.local'||!file.startsWith(root+path.sep))return route.abort()
      const body=u.pathname==='/game.js'?output:u.pathname==='/sound.js'?sound:null
      return route.fulfill(body?{body,contentType:'text/javascript'}:{path:file})
    })
    const legacy=tag.startsWith('v4-'),invalid=tag==='v4-invalid'
    const folder=legacy?process.env.CHAPEL_V4_PROOF:process.env.CHAPEL_PROOF||'.qa/proof'
    const input=await readFile(path.join(folder,(invalid?'v4-rope':tag)+'.json'),'utf8')
    const original=JSON.parse(input)
    if(invalid)original.state.checkpoint.node=777
    const raw=invalid?JSON.stringify(original):input
    await page.addInitScript(([k,v])=>{
      if(!localStorage.getItem(k)){
        localStorage.setItem(k,v)
        localStorage.setItem(k.replace('.v4','.v3'),'retired')
        localStorage.setItem(k+'.challenge','separate')
      }
    },[slot,raw])
    const key=async name=>page.keyboard.press(name)
    async function hold(keys,n){
      for(const k of keys)await page.keyboard.down(k)
      await advance(n)
      for(const k of keys)await page.keyboard.up(k)
    }
    const advance=async(n=1,dt=.05)=>page.evaluate(o=>window.step(o),{n,dt})
    const ready=()=>page.waitForFunction(()=>window.ready(),null,{timeout:30000})
    const snap=async(name=tag,frames=1)=>{
      const s=await advance(frames)
      assert(!s.tour&&s.body==='walk'&&s.view==='walk',JSON.stringify(s))
      const file=dir+'/'+name+(device?'-'+device:'')
      await page.screenshot({path:file+'.jpg',type:'jpeg',quality:89})
      await writeFile(file+'.json',JSON.stringify(s))
      console.log(name,device||'wide',s.area,s.node,s.prompt,s.gate,s.next,s.sound?.flow)
      return s
    }
    await page.goto('http://chapel.local/index.html',{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.step,null,{timeout:60000})
    const readSave=key=>page.evaluate(k=>localStorage.getItem(k),key)
    assert.equal(await readSave(slot),raw)
    if(legacy)await page.locator('#loading').waitFor({state:'hidden'})
    if(invalid){
      assert(await page.locator('#play').isDisabled())
      assert.match(await page.locator('#campaignModeDetail').innerText(),/原档已保留/)
      await key('w')
      await page.screenshot({path:dir+'/'+tag+'.jpg',type:'jpeg',quality:89})
      await page.reload({waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>window.step)
      assert.equal(await readSave(slot),raw)
      assert.equal(await readSave(slot+'.backup'),null)
      assert.deepEqual(errors,[])
      await page.close()
      console.log(tag,'kept intact')
      continue
    }
    if(legacy){
      const detail=await page.locator('#campaignModeDetail').innerText()
      assert.equal(detail.includes('原房间'),['v4-rain','v4-rope','v4-checkpoint'].includes(tag))
      assert.match(await page.locator('#play').innerText(),/继续冒险/)
      if(tag==='v4-rope')await page.screenshot({path:dir+'/v4-notice-phone.jpg',type:'jpeg',quality:89})
    }
    await page.locator('#play').click()
    await ready()
    const s=await snap(tag,17)
    if(mobile&&tag==='entry'){
      await page.setViewportSize({width:390,height:844})
      await page.waitForFunction(()=>document.getElementById('phoneRotation').open)
      await page.screenshot({path:dir+'/rotate-phone.jpg',type:'jpeg',quality:89})
      await hold(['w'],45)
      assert.deepEqual((await advance()).point,s.point)
      await page.setViewportSize(viewport)
      await page.waitForFunction(()=>!document.getElementById('phoneRotation').open)
      assert.deepEqual((await advance()).point,s.point)
    }
    assert.equal(s.area,original.state.zone)
    assert.equal(s.node,original.state.node)
    if(legacy){
      const first=JSON.parse(await readSave(slot))
      assert.equal(first.chapelRevision,1)
      assert.equal(first.wallRevision,2)
      assert.equal(first.state.checkpoint.node,original.state.checkpoint.node)
      assert.equal(first.state.lv,original.state.lv)
      assert.equal(s.battle,tag==='v4-battle')
      if(tag==='v4-rope')assert.match(s.prompt,/切断钟索/)
      if(tag==='v4-checkpoint')assert(Math.abs(first.checkpoint.z+501.6)<.001)
      await page.reload({waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>window.step)
      assert(!(await page.locator('#campaignModeDetail').innerText()).includes('原房间'))
      await page.locator('#play').click()
      await ready()
      const next=await advance(10)
      assert.deepEqual(next.point,s.point)
      assert.equal(next.battle,s.battle)
      assert.equal(await readSave(slot+'.backup'),tag==='v4-ordinary'?null:raw)
      assert.equal(await readSave(slot+'.challenge'),'separate')
      assert.equal(await readSave(slot.replace('.v4','.v3')),'retired')
    }else if(tag==='prayer'){
      assert.match(s.prompt,/祈祷/)
      if(device)await page.locator('button.prompt[data-act=interact]').tap()
      else await key('e')
      const knee=await snap('kneel',35)
      assert(knee.prayer&&Math.sin(knee.heading)<-.9999)
      const end=await snap('saved',34)
      assert(!end.prayer)
      assert.deepEqual(end.point,s.point)
      const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),slot)
      assert.equal(saved.state.checkpoint.node,0)
      assert.equal(saved.state.checkpoint.zone,2)
      assert.deepEqual([saved.checkpoint.x,saved.checkpoint.y,saved.checkpoint.z],s.point)
      await page.reload({waitUntil:'domcontentloaded'})
      await page.waitForFunction(()=>window.step)
      await page.locator('#play').click()
      await ready()
      const again=await snap('reloaded',16)
      assert.deepEqual(again.point,s.point)
      assert.match(again.prompt,/祈祷/)
    }else if(tag==='lord'){
      assert.match(s.prompt,/挑战/)
      await hold(['ArrowRight','ArrowUp'],9)
      await snap('bridge-from-below',3)
      await hold(['ArrowLeft','ArrowDown'],9)
      await hold(['w'],105)
      const stopped=await snap('contact',8)
      const dz=stopped.point[2]-s.point[2]+7.6-.64
      assert(dz>0&&Math.abs(Math.hypot(.43,dz)-2.24)<.12)
      assert.match(stopped.prompt,/挑战/)
    }else if(tag==='entry'){
      await key('m')
      const direct=page.locator('#direct')
      assert(!await direct.isChecked())
      const sheets=page.locator('#floors [data-level]'),seen=new Set(),overlaps=[]
      for(const tab of await sheets.all()){
        const level=await tab.getAttribute('data-level')
        if(level==='null')continue
        await tab.click()
        const rows=await page.evaluate(()=>[...document.querySelectorAll('#rooms button[data-room]:not([hidden])')].map(b=>{
          const {left,top,right,bottom}=b.getBoundingClientRect()
          return {id:+b.dataset.room,left,top,right,bottom}
        }))
        for(const a of rows){
          seen.add(a.id)
          for(const b of rows)if(a.id<b.id&&Math.min(a.right,b.right)-Math.max(a.left,b.left)>3&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>3)overlaps.push([a.id,b.id])
        }
      }
      console.log('floors',await sheets.count(),'rooms',seen.size,'overlaps',overlaps.length,JSON.stringify(overlaps.slice(0,12)))
      assert.equal(seen.size,137)
      assert.equal(await sheets.count(),11)
      assert.deepEqual(overlaps,[])
      await page.locator('#landmarks [aria-controls=survey]').click()
      await snap('overview')
      if(mobile){
        for(const size of [{width:568,height:320},{width:736,height:414},viewport]){
          await page.setViewportSize(size)
          const box=await page.locator('#survey svg').boundingBox()
          assert(box.y>=0&&box.y+box.height<=size.height&&box.x>=0&&box.x+box.width<=size.width)
          const back=await page.locator('#survey button').boundingBox()
          assert(back.x+back.width<box.x&&back.y+back.height<size.height)
        }
        await page.locator('#survey [data-focus="87"] rect').tap()
        assert(await page.locator('#survey').isHidden())
        assert(await page.locator('#rooms button[data-room="87"]').isVisible())
        await page.locator('#landmarks [aria-controls=survey]').tap()
      }
      await page.locator('#survey button').first().click()
      await page.locator('#landmarks button').filter({hasText:'最近圣像'}).click()
      const guided=await snap('guide')
      assert.equal(guided.trail,0)
      assert.deepEqual(guided.point,s.point)
      await hold(['w'],178)
      const moved=await snap('arrival',9)
      assert.equal(moved.node,0)
      assert.match(moved.prompt,/祈祷/)
    }else if(tag==='avenue'||tag==='room-20'){
      if(tag==='avenue'){
        // At the physical north gate, a failed module must leave the old
        // scene and both saves intact. Reload before retrying the same URL.
        const modal=page.locator('dialog.district-loading[open]')
        const before=await readSave(slot)
        await page.route('**/chapel.js',route=>route.fulfill({
          contentType:'text/javascript',body:"throw Error('Chapel load fixture')"
        }),{times:1})
        await key('g')
        await modal.locator('#retry').waitFor({state:'visible'})
        assert.equal(await readSave(slot),before)
        assert.deepEqual((await advance(30)).point,s.point)
        await Promise.all([page.waitForEvent('domcontentloaded'),modal.locator('#retry').click()])
        await page.waitForFunction(()=>window.step)
        assert.equal(await readSave(slot+'.challenge'),'separate')
        await page.locator('#play').click()
        await ready()
        assert.deepEqual((await advance(17)).point,s.point)
        const pending=Promise.withResolvers(),saved=await readSave(slot)
        await page.route('**/chapel.js',route=>pending.resolve(route),{times:1})
        await key('g')
        await modal.waitFor({state:'visible'})
        await key('Escape')
        await modal.waitFor({state:'hidden'})
        await (await pending.promise).fulfill({path:path.join(root,'chapel.js')})
        await page.waitForFunction(async()=>!(await import('./district-painters.js')).readPainter(2))
        assert.deepEqual((await advance(10)).point,s.point)
        assert.equal(await readSave(slot),saved)
      }
      await key('g')
      await ready()
      const a=await snap('through-'+tag,8)
      assert.equal(a.area,tag==='avenue'?2:3)
      await key('g')
      await ready()
      const b=await snap('back-'+tag,6)
      assert.equal(b.area,s.area)
      assert.equal(b.node,s.node)
    }else if(/^gate-/.test(tag)){
      const id=+tag.slice(5),bit={82:1,94:4,99:32}[id]
      assert.equal(s.gate&bit,0)
      await key('e')
      const open=await snap('open-'+id,32)
      assert(open.gate&bit)
      await hold(['w'],60)
      const far=await snap('past-'+id,7)
      assert.equal(far.node,{82:83,94:6,99:20}[id])
    }else if(tag.startsWith('locked-')||tag.startsWith('foot-')){
      assert(!s.next)
      await key('e')
      const locked=await snap('tried-'+tag,5)
      assert.equal(locked.node,s.node)
      assert.equal(locked.gate,s.gate)
      assert(!locked.next&&!locked.ladder)
    }else if(tag.startsWith('bolt-')){
      assert.match(s.prompt,/抽开/)
      await key('e')
      const opened=await snap('open-'+tag,25)
      assert.equal(opened.next,2)
      await key('g')
      await ready()
      const back=await snap('return-'+tag,10)
      assert.equal(back.area,2)
      assert.equal(back.next,s.area)
      await key('g')
      await ready()
      const again=await snap('back-'+tag,12)
      assert.equal(again.area,s.area)
      assert.equal(again.node,s.node)
    }else if(tag.startsWith('high-')){
      assert.equal(s.next,2)
      await key('g')
      await ready()
      const top=await snap('return-'+tag,30)
      assert.equal(top.node,s.area===10?113:116)
      assert.equal(top.yaw,(s.area===10?1:-1)*Math.PI/2)
      await hold(['w'],60)
      const handle=await snap('walk-'+tag,6)
      assert.match(handle.prompt,/放下/)
    }else if(tag.startsWith('ladder-')){
      assert.match(s.prompt,/放下/)
      await key('e')
      const open=await snap('open-'+tag,40)
      assert.match(open.prompt,/下行/)
      await key('e')
      const ride=await snap('ride-'+tag,53)
      assert.equal(ride.ladder,s.node-1)
      const end=await snap('down-'+tag,78)
      assert.equal(end.node,s.node-1)
      assert.match(end.prompt,/上行/)
      await key('e')
      const up=await snap('up-'+tag,128)
      assert.equal(up.node,s.node)
      assert.equal(end.yaw,Math.sign(-s.point[0])*Math.PI/2)
      assert.equal(up.yaw,-end.yaw)
    }else if(['room-24','room-66','room-104'].includes(tag)){
      await key('g')
      const eye=await snap('vista-'+s.node,17)
      assert(eye.look)
      await key('g')
      assert(!(await advance(17)).look)
    }else if(['room-87','room-71'].includes(tag)){
      await key('o')
      await page.waitForFunction(()=>window.water().on)
      await advance(3)
      await page.waitForFunction(()=>window.water().gain>.02)
      const flow=await snap('sound-'+s.node,10)
      assert(flow.sound.gain>0&&flow.sound.flow>.2)
      await key('o')
      await page.waitForFunction(()=>!window.water().on)
      assert.equal((await advance()).sound.flow,0)
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
}finally{await browser.close()}
