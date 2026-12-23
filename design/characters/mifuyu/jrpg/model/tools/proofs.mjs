// Exercise only file:// exports, in new, offline Chromium profiles.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'

const root=path.resolve(import.meta.dirname,'..')
const dir=path.resolve(process.argv[2]||root)
const dest=path.resolve(process.argv[3]||path.join(root,'.qa','browser-'+Date.now()))
const previous=process.argv.indexOf('--previous')
if(previous>=0)assert(process.argv.includes('--movies')&&process.argv[previous+1]&&fs.statSync(process.argv[previous+1]).isFile(),
 '--previous requires --movies and the previous Draw.mp4')
fs.mkdirSync(path.dirname(dest),{recursive:true})
fs.mkdirSync(dest)
const browser=await chromium.launch({headless:true,args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:[]})
const hash=b=>createHash('sha256').update(b).digest('hex')
const report={engine:'Chromium '+browser.version(),offline:true,pages:[],sha256:{}}
for(const file of ['viewer.html','field.html'])report.sha256[file]=hash(fs.readFileSync(path.join(dir,file)))
const url=name=>pathToFileURL(path.join(dir,name+'.html')).href
async function open(name,width,height,phone){
 const page=await browser.newPage({offline:true,viewport:{width,height},isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,384))})
 page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
 await page.goto(url(name))
 await page.waitForSelector('body[data-ready="true"]',{timeout:15000})
 const click=selector=>phone?page.locator(selector).tap():page.locator(selector).click()
 const next=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const seek=p=>page.locator('#scrub').evaluate((el,f)=>{
  el.value=f
  el.dispatchEvent(new Event('input',{bubbles:true}))
 },p)
 const pixels=()=>page.locator('canvas').evaluate(el=>el.toDataURL('image/png')).then(data=>Buffer.from(data.split(',')[1],'base64'))
 return {page,errors,click,next,seek,pixels}
}

async function check(name,width,height,phone){
 const {page,errors,click,next,seek,pixels}=await open(name,width,height,phone)
 const shot=async file=>{
  await next()
  await page.screenshot({path:path.join(dest,file+'.jpg'),quality:94})
 }
 const where=name+'-'+width
 const layout=await page.evaluate(()=>{
  const screen=document.documentElement
  const boxes=[...document.querySelectorAll('button,input')].map(e=>e.getBoundingClientRect()).filter(r=>r.width>0)
  return [screen.scrollWidth-innerWidth,screen.scrollHeight-innerHeight,boxes.filter(r=>r.right>innerWidth+.01||r.top<0||r.bottom>innerHeight+.01).length]
 })
 assert.deepEqual(layout,[0,0,0],where+' controls')
 if(name==='field'){
  // Switch during playback. At .58, #153 maps Walk to .40 of Run before advancing.
  await seek(.58)
  const phase=await page.evaluate(async()=>{
   document.querySelector('#play').click()
   document.querySelector('[data-clip=Run]').click()
   await new Promise(requestAnimationFrame)
   const f=Number(document.querySelector('#scrub').value)
   document.querySelector('[data-clip=Walk]').click()
   return f
  })
  assert(phase>=.399&&phase<.55,where+' phase reset '+phase)
  await seek(.12)
  await next()
  const interrupted=hash(await pixels())
  await click('#reset')
  await seek(.12)
  await next()
  assert.equal(hash(await pixels()),interrupted,where+' retained partial action weight')
 }
 await shot(where)
 const full=await pixels()
 assert(full.length>8000)
 if(name==='viewer'){
  await click('[data-view=face]')
  await shot(where+'-face')
  const styled=hash(await pixels())
  await click('#hair');await next()
  const skull=await pixels()
  assert.notEqual(hash(skull),styled,where+' hair did not hide')
  await click('#hair');await next()
  assert.equal(hash(await pixels()),styled,where+' hair did not return')
  await click('[data-view=hand]')
  await shot(where+'-grip')
  await click('[data-view=sleeve]')
  await shot(where+'-sleeve')
  const cuff=hash(await pixels())
  await click('[data-clip=Draw]')
  await seek(120/270)
  await shot(where+'-sleeve-draw')
  assert.notEqual(hash(await pixels()),cuff,where+' frozen sleeve')
  await click('[data-clip=Lineup]')
  await click('[data-view=body]')
  await click('#compare')
 }
 for(const angle of [-90,180,90,0])await click('[data-angle="'+angle+'"]')
 for(const key of ['Lineup','Idle','Greet','Walk','Run','Draw']){
  await click('[data-clip="'+key+'"]')
  if(key==='Lineup')continue
  await seek(.27)
  const a=hash(await pixels())
  await seek(.5)
  assert.notEqual(a,hash(await pixels()),where+' frozen '+key)
 }
 await shot(where+'-draw')
 if(name==='viewer'){
  await click('[data-tier=field]');await next()
  assert.equal(await page.locator('#scrub').inputValue(),'0.5')
  await click('[data-tier=both]')
  await shot(where+'-both')
  assert.equal(await page.locator('#scrub').inputValue(),'0.5')
  const leftAndRight=async()=>{
   const frame=sharp(await pixels()),{width,height}=await frame.metadata(),w=Math.floor(width/2)
   return Promise.all([0,width-w].map(left=>frame.clone().extract({left,top:0,width:w,height}).png().toBuffer().then(hash)))
  }
  const halves=await leftAndRight()
  assert.notEqual(...halves)
  await seek(.18)
  const changed=await leftAndRight()
  for(let k=0;k<2;k++)assert.notEqual(changed[k],halves[k])
  await click('#compare');await next()
  assert.equal(await page.locator('[data-tier=portrait]').getAttribute('aria-pressed'),'true')
  assert(await page.locator('aside').isVisible())
 }
 await seek(1);await seek(.25)
 const frame=hash(await pixels())
 await click('#play');await page.waitForTimeout(320);await click('#play')
 assert.notEqual(frame,hash(await pixels()),where+' failed to resume')
 await click('#rate')
 for(const button of ['wire','spin']){
  await click('#'+button);await next()
  assert.equal(await page.locator('#'+button).getAttribute('aria-pressed'),'true')
  await click('#'+button)
 }
 await click('#reset')
 assert.deepEqual(errors,[])
 report.pages.push({page:name+'.html',width,height,touchSimulation:phone,overflow:layout[0],failures:errors})
 console.log('CHECK browser',where,'OK')
 await page.close()
}
const frameFile=(key,i)=>path.join(dest,key,String(i).padStart(3,'0')+'.png')
function label(clip,source,width){
 const text=source?'银绫':'弓手'
 const caption=clip==='Walk'?'行走　1.69 m/s':'奔跑　4.15 m/s'
 const ink=source?'#ffe5c1':'#793041'
 return [{left:0,top:0,input:Buffer.from(`<svg width="${width}" height="58">
  <g fill="${ink}" font-family="PingFang SC, Hiragino Sans GB, sans-serif">
   <text x="26" y="42" font-size="25">${text}</text>
   <text x="${width-26}" y="42" text-anchor="end" font-size="21">${caption}</text>
  </g></svg>`)}]
}
async function movie(name,clip,frames,angle,width,height){
 const {page,errors,click,next,seek,pixels}=await open(name,1280,800,false)
 await page.addStyleTag({content:'header,footer,aside,#options,.legend,#meter{display:none!important}main{width:'+width+'px;height:'+height+'px;flex:none}'})
 await clickOnHiddenControls(page,clip,angle)
 await next()
 const folder=path.join(dest,clip)
 fs.mkdirSync(folder)
 for(let i=0;i<frames;i++){
  await seek(i/frames)
  const frame=sharp(await pixels()).resize(width,height)
  // Translucent ground lines can touch the border. The actual model must fit.
  const alpha=await frame.clone().extractChannel('alpha').raw().toBuffer()
  for(let j=0;j<width;j++)assert(Math.max(alpha[j],alpha.at(-1-j))<120,clip+' top/bottom '+i)
  for(let j=0;j<alpha.length;j+=width)assert(Math.max(alpha[j],alpha[j+width-1])<120,clip+' left/right '+i)
  frame.flatten({background:'#fffcf8'})
  if(name==='field')frame.composite(label(clip,false,width))
  await frame.png().toFile(frameFile(clip,i))
 }
 assert.deepEqual(errors,[])
 await page.close()
}
// Record #153 itself, including its own camera, lighting and playback code.
async function yinling(clip,frames,width,height){
 const page=await browser.newPage({offline:true,viewport:{width:1280,height:980}})
 await page.goto(pathToFileURL(path.resolve(root,'../../../yinling/model/field.html')).href)
 await page.waitForSelector('body.ready')
 await page.addStyleTag({content:'#viewport{width:'+width+'px;height:'+height+'px}.stat,.heading{display:none}'})
 await page.locator('[data-key="clip"][data-val="'+(clip==='Walk'?2:3)+'"]').click()
 const name='Yinling-'+clip
 fs.mkdirSync(path.join(dest,name))
 const viewport=page.locator('#viewport')
 for(let i=0;i<frames;i++){
  await page.locator('#seek').evaluate((el,f)=>{el.value=f;el.dispatchEvent(new Event('input',{bubbles:true}))},i/frames)
  await page.evaluate(()=>new Promise(requestAnimationFrame))
  const pic=await viewport.screenshot()
  // A fractional header height may give the locator one extra row.
  await sharp(pic).extract({left:0,top:0,width,height}).composite(label(clip,true,width)).png().toFile(frameFile(name,i))
 }
 await page.close()
}
async function clickOnHiddenControls(page,clip,angle){
 await page.evaluate(([name,degree])=>{
  document.querySelector('[data-clip="'+name+'"]').click()
  if(degree!=null)document.querySelector('[data-angle="'+degree+'"]').click()
 },[clip,angle])
}
try{
 for(const [w,h,phone] of [[1440,932,false],[844,390,true],[667,375,true]]){
  for(const file of ['viewer','field'])await check(file,w,h,phone)
 }
 fs.writeFileSync(path.join(dest,'browser.json'),JSON.stringify(report,null,2)+'\n')
 if(process.argv.includes('--movies')){
  // All frame pixels are from the skinned GLBs rendered by the offline viewer.
  const w=864,h=720
  for(const [clip,frames] of [['Walk',56],['Run',40]]){
   await movie('field',clip,frames,null,w,h)
   await yinling(clip,frames,w,h)
  }
  const stills=['Yinling-Walk','Walk','Yinling-Run','Run'].map((key,i)=>({
   input:frameFile(key,i<2?18:4),left:(i%2)*w,top:i<2?0:h+2}))
  await sharp({create:{width:w*2,height:h*2+2,channels:3,background:'#88656b'}}).composite(stills)
   .jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(path.join(dest,'Gait.jpg'))
  const encode=(name,args)=>execFileSync('ffmpeg',['-v','error','-nostdin',...args,'-c:v','libx264','-preset','medium',
   '-threads','3','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',name+'.mp4'],{cwd:dest,stdio:'inherit'})
  // 5 walks and 7 runs both take 280 frames. No retiming.
  const input=key=>['-stream_loop',key.endsWith('Walk')?'4':'6','-framerate','60','-i',key+'/%03d.png']
  encode('Gait',[...input('Walk'),...input('Run'),'-filter_complex','[0:v][1:v]hstack'])
  encode('Yinling',[...input('Yinling-Walk'),...input('Walk'),...input('Yinling-Run'),...input('Run'),
    '-filter_complex','[0:v][1:v]hstack[w];[2:v][3:v]hstack[r];[w][r]concat=n=2:v=1:a=0'])
  await movie('viewer','Draw',216,0,792,960)
  encode('Draw',['-framerate','24','-i','Draw/%03d.png'])
  if(previous>=0){
   // Both Draw recordings use the same 792 × 960 projection. Keep one crop and the original frame times.
   const title=Buffer.from(`<svg width="952" height="52"><rect width="952" height="52" fill="#452736"/>
    <g font-family="PingFang SC, Hiragino Sans GB, sans-serif" fill="#fff2dc" font-size="22">
     <text x="22" y="34">上一版右袖</text><text x="498" y="34">新版右袖</text>
     <text x="928" y="34" font-size="16" fill="#edc2a6" text-anchor="end">引弓　·　同帧对照</text>
    </g></svg>`)
   await sharp(title).png().toFile(path.join(dest,'title.png'))
   encode('Sleeve',['-i',path.resolve(process.argv[previous+1]),'-i','Draw.mp4','-i','title.png','-filter_complex',
    '[0:v]crop=476:654:0:144[a];[1:v]crop=476:654:0:144[b];[a][b]hstack=shortest=1,drawbox=475:0:2:ih:0xA28778:t=fill,pad=iw:ih+52:0:52[v];[v][2:v]overlay=0:0'])
  }
 }
 console.log('VERIFIED',dest)
}finally{await browser.close()}
