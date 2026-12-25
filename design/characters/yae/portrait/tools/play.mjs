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
  await click('#sequence')
  await at(0)
  for(const [clip,t] of [['CRUSH',1103],['SWEEP',1203],['RISE',1303]]){
   await click('#hit')
   assert.equal(await frame(),clip+'　F'+t)
   changed(rest,await shot(clip))
  }
  if(name==='viewer'){
   await click('[data-kind=original]')
   await loaded('original')
   await click('[data-kind=web]')
   await loaded('web')
   await click('[data-kind=portrait]')
   await loaded('portrait')
  }
  for(const [width,height,ref] of [[393,852,'calm'],[844,390,'art']]){
   await page.setViewportSize({width,height})
   await page.selectOption('#compare',ref)
   await page.locator('#reference').evaluate(e=>e.decode())
   await page.screenshot({path:path.join(out,name+'-'+ref+'.png'),animations:'disabled'})
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&
    document.querySelector('aside').getBoundingClientRect().top>=document.getElementById('surface').getBoundingClientRect().bottom-1&&
    ['#surface','#play','#seek','#compare'].every(sel=>{
     const b=document.querySelector(sel).getBoundingClientRect()
     return b.left>=0&&b.right<=innerWidth+1&&b.top>=0&&b.bottom<=innerHeight+1&&b.width*b.height>0
    })))
  }
  assert.deepEqual(errors,[])
  await page.close()
 }
 console.log(out,JSON.stringify(info))
 if(!recording)fs.writeFileSync(path.join(out,'playback.json'),JSON.stringify(info,null,2)+'\n')
}finally{await browser.close()}
