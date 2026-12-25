// Exercise the controls offline. Only the optional recording pass uses the still camera.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {createHash} from 'node:crypto'

const root=path.resolve(import.meta.dirname,'..')
const recording=process.argv.includes('--reels')
const base=fs.realpathSync(process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:root)
assert(base===root||base.startsWith(path.join(root,'.qa')+path.sep))
fs.mkdirSync(path.join(root,'.qa'),{recursive:true})
const out=fs.mkdtempSync(path.join(root,recording?'.qa/reels-':'.qa/playback-'))
const budget=JSON.parse(fs.readFileSync(path.join(base,'budget.json')))
const args=process.platform==='darwin'?['--use-gl=angle','--use-angle=metal']:['--enable-unsafe-swiftshader']
const browser=await chromium.launch({headless:true,args,env:{...process.env,HOME:out,TMPDIR:out}})
const info={chromium:browser.version(),network:false,pages:{}}
try{
 for(const [name,kind] of [['viewer','portrait'],['web','web']]){
  const errors=[]
  const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:1320,height:894}})
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const click=sel=>page.locator(sel).click()
  const pick=clip=>click('[data-take="'+clip+'"]')
  const at=frame=>page.evaluate(frame=>{
   const bar=document.getElementById('seek')
   bar.value=frame
   bar.dispatchEvent(new Event('input'))
  },frame)
  const loaded=id=>page.waitForFunction(id=>document.getElementById('msg').hidden&&
    document.querySelector('[data-kind="'+id+'"]')?.getAttribute('aria-pressed')==='true',id,{timeout:90000})
  const frame=()=>page.locator('#action').textContent()
  const shot=async k=>{
   const img=await page.locator('canvas').screenshot({path:path.join(out,name+'-'+k+'.png')})
   return sharp(img).resize(160,120,{fit:'cover'}).removeAlpha().raw().toBuffer()
  }
  function changed(a,b){
   let n=0
   for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>18)n++
   assert(n>330,'The canvas did not update.')
  }
  // Capture WebGL allocations while the first model is mounted, before any tier swap.
  if(!recording)await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype,allocate=gl.texStorage3D
   let bytes=0
   gl.texStorage3D=function(target,levels,format,width,height,depth){
    if(target===this.TEXTURE_2D_ARRAY&&format===this.RGBA32F&&levels===1)bytes+=width*height*depth*16
    return allocate.apply(this,arguments)
   }
   window.endMorphProbe=()=>{gl.texStorage3D=allocate;return bytes}
  })
  await page.goto(pathToFileURL(path.join(base,name+'.html')).href+(recording?'#still':''),{timeout:90000})
  await loaded(kind)
  if(recording){
   const {record}=await import('./reel.mjs')
   await page.waitForFunction(()=>!navigator.onLine&&!!window.studio)
   await record(page,kind,budget,out)
   assert.deepEqual(errors,[])
   await page.close()
   continue
  }
  assert(await page.evaluate(()=>!navigator.onLine&&!window.studio))
  const renderer=await page.evaluate(()=>{
   const gl=document.querySelector('canvas').getContext('webgl2')
   const ext=gl.getExtension('WEBGL_debug_renderer_info')
   return gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
  })
  const file=budget[kind].file
  const sha256=createHash('sha256').update(fs.readFileSync(path.join(base,file))).digest('hex')
  const playback=info.pages[name]={file,sha256,renderer,frames:[],errors}
  // Count the indexed draws during a real redraw. The ground is one quad in
  // the default framebuffer, with the directional shadow in its own pass.
  const {counts,memory}=await page.evaluate(()=>{
   const gl=document.querySelector('canvas').getContext('webgl2')
   const draw=gl.drawElements,counts={visible:0,triangles:0,shadow:0}
   const buffers=new Set(),memory={mesh:0,morph:window.endMorphProbe(),maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE)}
   const limit=gl.getParameter(gl.MAX_VERTEX_ATTRIBS)
   function measureModel(){
    const index=gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING)
    if(!buffers.has(index)){
     buffers.add(index)
     memory.mesh+=gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE)
    }
    const bound=gl.getParameter(gl.ARRAY_BUFFER_BINDING)
    for(let i=0;i<limit;i++){
     if(!gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_ENABLED))continue
     const buffer=gl.getVertexAttrib(i,gl.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING)
     if(buffers.has(buffer))continue
     buffers.add(buffer)
     gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
     memory.mesh+=gl.getBufferParameter(gl.ARRAY_BUFFER,gl.BUFFER_SIZE)
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,bound)
   }
   gl.drawElements=function(mode,count,type,offset){
    if(mode===gl.TRIANGLES){
     if(gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING))counts.shadow++
     else{counts.visible++;counts.triangles+=count/3;if(count>6)measureModel()}
    }
    draw.call(this,mode,count,type,offset)
   }
   try{document.getElementById('seek').dispatchEvent(new Event('input'))}
   finally{gl.drawElements=draw}
   return {counts,memory}
  })
  playback.draws=counts
  playback.allocations=memory
  assert(memory.mesh>0&&memory.morph>0)
  assert.equal(playback.draws.visible,budget[kind].primitives+1)
  assert.equal(playback.draws.triangles,budget[kind].triangles+2)
  assert(playback.draws.shadow>0)
  const rest=await shot('rest')
  for(const t of [25,52,133]){
   await click('#hit')
   assert.equal(await frame(),'TWOKNOCKS　F'+String(t).padStart(4,'0'))
  }
  changed(rest,await shot('settle'))
  await click('[data-shot=arm]')
  const color=await shot('arm')
  await click('#clay')
  changed(color,await shot('clay'))
  await click('#clay')
  for(const [clip,first,last] of budget.master.takes){
   await pick(clip)
   await page.waitForFunction(()=>+document.getElementById('seek').value>1)
   const time=({Crush:42,Sweep:42,Rise:42,TwoKnocks:24,Lift:64})[clip]??Math.round((last-first)*.357)
   await at(time)
   assert.equal(await frame(),clip.toUpperCase()+'　F'+String(first+time).padStart(4,'0'))
   playback.frames.push(first+time)
  }
  // Track indexed redraws with distinct playhead values for a full loop after warmup.
  // This measures the browser's submission rate, not GPU completion or phone performance.
  playback.loops=[]
  for(const [width,height] of [[1320,894],[393,852]]){
   await page.setViewportSize({width,height})
   await click('#sequence')
   const {sequence,...loop}=await page.evaluate(async()=>{
    const gl=document.querySelector('canvas').getContext('webgl2')
    const seek=document.getElementById('seek'),action=document.getElementById('action')
    const draw=gl.drawElements,start=performance.now(),sequence=[],times=[]
    let drew=false,prev=-1,wraps=0
    gl.drawElements=function(...args){drew=true;return draw.apply(this,args)}
    try{
     while(wraps<2){
      await new Promise(requestAnimationFrame)
      const now=performance.now(),pos=Number(seek.value)
      if(now-start>120000)throw Error('Playback did not loop twice')
      const changed=drew&&pos!==prev
      drew=false
      if(!changed)continue
      if(pos<prev)wraps++
      prev=pos
      if(!wraps)continue
      times.push(now)
      const label=action.textContent.split('　')[0]
      if(sequence.at(-1)!==label)sequence.push(label)
     }
    }finally{gl.drawElements=draw}
    const gaps=times.slice(1).map((t,i)=>t-times[i]).sort((a,b)=>a-b)
    return {sequence,viewport:[innerWidth,innerHeight],canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],
     intervals:gaps.length,ms:times.at(-1)-times[0],p95ms:gaps[Math.floor(gaps.length*.95)],maxMs:gaps.at(-1)}
   })
   assert.deepEqual(sequence,['LIFT','CARRY','CRUSH','SWEEP','RISE','RECOVER','LIFT'])
   assert.deepEqual(loop.viewport,[width,height])
   assert(loop.intervals>0&&loop.ms>0&&loop.maxMs>=loop.p95ms)
   playback.sequence=sequence
   playback.loops.push(loop)
  }
  await page.setViewportSize({width:1320,height:894})
  await at(0)
  for(const [clip,t] of [['CRUSH',1103],['SWEEP',1203],['RISE',1303]]){
   await click('#hit')
   assert.equal(await frame(),clip+'　F'+t)
   changed(rest,await shot(clip))
  }
  playback.markers=await page.locator('#marker option').evaluateAll(options=>options.slice(1).map(o=>+o.value))
  for(const f of playback.markers){
   const [clip,first]=budget.master.takes.find(([,a,b])=>f>=a&&f<=b)
   await page.selectOption('#marker',String(f))
   assert.equal(await frame(),clip.toUpperCase()+'　F'+String(f).padStart(4,'0'))
   assert.equal(await page.getAttribute('#play','aria-pressed'),'false')
   changed(rest,await shot('f'+f))
   if(f%1){
    assert.equal(+(await page.inputValue('#seek')),f-first)
    await click('#next')
    assert.equal(await frame(),clip.toUpperCase()+'　F'+String(Math.ceil(f)).padStart(4,'0'))
    await page.keyboard.press('ArrowLeft')
    assert.equal(await frame(),clip.toUpperCase()+'　F'+String(Math.floor(f)).padStart(4,'0'))
   }
  }
  await page.selectOption('#marker','1281')
  await click('#clay')
  await shot('shoulder')
  await click('#clay')
  await page.keyboard.press('ArrowRight')
  assert.equal(await frame(),'RISE　F1282')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await frame(),'RISE　F1281')
  if(name==='viewer'){
   await click('[data-kind=web]')
   await loaded('web')
   assert.equal(await frame(),'RISE　F1281')
   await click('[data-kind=original]')
   await loaded('original')
   assert(await page.isDisabled('#marker'))
   await click('[data-kind=web]')
   await loaded('web')
   await click('[data-kind=portrait]')
   await loaded('portrait')
  }
  playback.expressions={}
  let previous
  for(const [ref,pose] of [['calm','QUIET　F0621'],['guard','RISE　F1281'],['smile','TWOKNOCKS　F0202']]){
   await page.selectOption('#compare',ref)
   await page.locator('#reference').evaluate(e=>e.decode())
   assert.equal(await frame(),pose)
   assert.equal(await page.getAttribute('[data-shot=face]','aria-pressed'),'true')
   assert.equal(await page.getAttribute('#play','aria-pressed'),'false')
   const face=await shot('face-'+ref)
   if(previous)changed(previous,face)
   previous=face
   playback.expressions[ref]=pose
  }
  playback.viewports=[]
  for(const [width,height,ref] of [[320,644,'front'],[393,852,'calm'],[844,390,'art']]){
   await page.setViewportSize({width,height})
   await page.selectOption('#compare',ref)
   await page.locator('#reference').evaluate(e=>e.decode())
   await page.screenshot({path:path.join(out,name+'-'+ref+'.png'),animations:'disabled'})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    document.querySelector('aside').scrollWidth<=document.querySelector('aside').clientWidth+1&&
    document.querySelector('aside').getBoundingClientRect().top>=document.getElementById('surface').getBoundingClientRect().bottom-1&&
    ['#surface','#play','#seek','#compare','#marker','#speed'].every(sel=>{
     const b=document.querySelector(sel).getBoundingClientRect()
     return b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1&&b.width*b.height>0
    })))
   if(ref==='calm'&&name==='viewer'){
    for(const [id,label] of [['original','IDLE'],['portrait','QUIET　F0621']]){
     await click('[data-kind='+id+']')
     await loaded(id)
     assert.equal(await frame(),label)
     assert.equal(await page.getAttribute('[data-shot=face]','aria-pressed'),'true')
    }
   }
   // Exercise a three-digit time and its fractional part with the hit button visible.
   await page.selectOption('#compare','art')
   await at(271.875)
   assert.equal(await frame(),'TWOKNOCKS　F272.875')
   assert(await page.evaluate(()=>['#controls','#frame'].every(sel=>{
    const box=document.querySelector(sel)
    return box.scrollWidth<=box.clientWidth+1
   })))
   if(width===393){
    // F138, after the hammer lands. At 33 degrees the hem used to reach
    // the right edge of the model pane on a narrow comparison view.
    await at(137)
    const canvas=page.locator('canvas'),b=await canvas.boundingBox()
    const x=b.x+.8*b.width,y=b.y+.55*b.height
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x-92,y,{steps:5})
    await page.mouse.up()
    const shot=await canvas.screenshot({path:path.join(out,name+'-orbit.png')})
    const {width:w,height:h}=await sharp(shot).metadata()
    const edge=await sharp(shot).extract({left:w-3,width:3,top:Math.floor(h*.35),height:Math.floor(h*.4)}).png().toBuffer()
    assert((await sharp(edge).stats()).channels.slice(0,3).every(c=>c.min>150),'F138 hem cropped')
   }
   playback.viewports.push([width,height])
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
 console.log(out,JSON.stringify(info))
 if(!recording)fs.writeFileSync(path.join(out,'playback.json'),JSON.stringify(info,null,2)+'\n')
}finally{await browser.close()}
