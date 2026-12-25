import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {role} from './shape.mjs'
const [base,task='test']=process.argv.slice(2),dir=resolve(base||'.'),review=join(dir,'review')
fs.mkdirSync(review,{recursive:true})
const mac=process.platform==='darwin'&&!process.env.SOFTWARE_GL
const gpu=mac?['--use-angle=metal','--enable-gpu']:['--enable-unsafe-swiftshader','--use-angle=swiftshader']
const browser=await chromium.launch({headless:true,args:[...gpu,'--disable-background-timer-throttling']})
try{
const context=await browser.newContext({offline:true,viewport:{width:1600,height:964},locale:'zh-CN',deviceScaleFactor:1})
const page=await context.newPage(),errors=[],requests=[]
page.on('console',m=>{if(['error','warning'].includes(m.type))console.log(m.type(),m.text().slice(0,313));if(m.type()==='error')errors.push(m.text())})
page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
await page.goto(pathToFileURL(join(dir,'viewer.html')).href)
await page.waitForFunction(()=>window.studio||document.querySelector('#busy').textContent.includes('失败'),null,{timeout:60000})
assert(await page.evaluate(()=>!!window.studio),await page.locator('#busy').textContent())
const clips=await page.evaluate(()=>studio.clips)
console.log('Loaded',role.name,clips.length)
const take=o=>page.evaluate(o=>studio.take(o),o),state=()=>page.evaluate(()=>studio.state())
const shot=async (file,o,stage=false)=>{
 if(o)await take(o)
 const path=join(review,file+'.png')
 if(stage)await page.locator('#canvas').screenshot({path})
 else await page.screenshot({path})
}
const all=[...(role.original?['legacy']:[]),'near','field','reference'],only=['near']
const initial=clips[0].name,signature=clips[1].name,hero=clips.find(c=>c.name===role.hero)||clips.filter(c=>c.beats.length).sort((a,b)=>b.beats.length-a.beats.length)[0]
if(task==='test'||task==='all'){
 await shot('viewer')
 const pixels=()=>page.evaluate(()=>document.querySelector('#canvas').toDataURL())
 await take({name:initial,t:0,show:all})
 const opening=await pixels()
 await page.locator('#clip').selectOption('Walk')
 await page.click('#next');assert(Math.abs((await state()).time-1/60)<.0001)
 await page.click('#prev');assert.equal((await state()).time,0)
 await page.selectOption('#speed','.25')
 await page.click('#play')
 await page.waitForFunction(()=>studio.state().time>.033)
 await page.click('#play');assert(!(await state()).playing)
 await page.selectOption('#clip',hero.name)
 for(const hit of hero.beats){
   await page.click('#impact');assert(Math.abs((await state()).time-hit)<.00006)
 }
 await page.click('#grey');assert((await state()).grey)
 await page.click('#path');assert((await state()).path)
 await page.click('[data-y="90"]');assert.equal((await state()).yaw,90)
 await page.click('#reset')
 await page.click('#showArt');assert(await page.isVisible('dialog'));await page.click('dialog button')
 if(role.sheet){await page.click('#sheet');assert(await page.isVisible('dialog'));await page.click('dialog button')}
 for(const clip of clips){
   await take({name:clip.name,t:clip.beats[0]??clip.seconds*.35,show:all,angle:38,focus:'wide'})
   const s=await state();assert.equal(s.name,clip.name);assert(s.draws>0)
 }
 await take({name:initial,t:0,show:all})
 assert(await pixels()===opening,'attack to idle must restore frame zero')
 console.log('Verified exact return to idle across all model panels')
 await page.setViewportSize({width:915,height:412})
 await shot('landscape',{name:'Run',show:['near','field','reference'],angle:65,t:.217})
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.body.scrollHeight<=innerHeight+2))
 await page.setViewportSize({width:1600,height:964})
 console.log('Offline desktop and landscape passed',errors,requests)
}
if(task==='quick'){
 await shot('viewer')
 await shot('walk',{show:all,name:'Walk',t:17/60,angle:75})
 await shot('run',{show:all,name:'Run',t:23/60,angle:70})
 await shot('hit',{show:['near','reference'],name:hero.name,t:hero.beats[0],angle:55,focus:'wide'})
}
if(task==='pose'){
 const config=JSON.parse(process.argv[4])
 await page.setViewportSize(config.size||{width:1000,height:923})
 for(const [i,c] of config.frames.entries())await shot((config.prefix||'pose')+i,{show:['near'],...c},true)
}
if(['media','all','stills'].includes(task)){
 await page.setViewportSize({width:1696,height:990})
 const impact=hero.beats[Math.floor(hero.beats.length/2)]
 const attack=role.family==='spear'?{angle:-55,focus:'wide',zoom:1.12,pan:[.25,-.36]}:{angle:-42,focus:'wide',zoom:1.12,pan:[.18,-.4]}
 if(role.id==='yayoi')Object.assign(attack,{angle:-44,focus:'fit',pan:[0,.026],zoom:.946})
 const cards=clips.filter(c=>c.beats.length),signatureTime=role.gestureTime??clips[1].seconds*.69
 for(const [key,show,name,t,options] of [
   ['front',['art',...(role.original?['legacy']:[]),'near','field'],initial,0,{}],
   ['walk',['near','field','reference'],'Walk',17/60,{angle:41,tilt:2}],
   ['run',['near','field','reference'],'Run',23/60,{angle:72,tilt:2}],
   ['contact',['near','field','reference'],'Walk',28/60,{angle:75,tilt:4,focus:'foot'}],
   ['hold',['near','field'],initial,0,{focus:'hand',angle:-32,tilt:12,zoom:1.1}],
   ['guide',['near','field'],...(role.id==='yayoi'?[signature,signatureTime,{focus:'left',angle:-11,tilt:8,zoom:.96,pan:[-.055,.076]}]:[hero.name,impact,{focus:'left',angle:-25,tilt:22,zoom:.86}])],
   ['profile',['near','field'],initial,0,{focus:'head',angle:61,grey:true}],
   ['gesture',['near','field'],signature,signatureTime,role.id==='yayoi'?{angle:-15,tilt:6,focus:'blade',pan:[.143,-.012],zoom:1.18}:{angle:-31,tilt:8,zoom:1.08}],
   ['impact',['near','reference'],hero.name,impact,{...attack,path:true}],
   ['hero-hit',['near','field','reference'],hero.name,hero.beats[0],{...attack,zoom:role.id==='yayoi'?.99:1.41}],
   ['archive',['art',...all],'Walk',25/60,{angle:14}],
 ])await shot(key,{show,name,t,...options})
 await page.setViewportSize({width:920,height:892})
 const moments=[hero.beats[0],impact,hero.beats.at(-1)]
 for(const [i,t] of moments.entries()){
   const clip=hero.beats.length>=3?hero:cards[[0,Math.floor(cards.length/2),cards.length-1][i]]
   await shot('beat-'+(i+1),{name:clip.name,t:clip===hero?t:clip.beats[0],show:only,...attack,angle:[-50,-34,28][i],zoom:role.id==='yayoi'?.991:1.59},true)
 }
}
if(role.id==='yayoi'&&['stills','all','media'].includes(task)){
 await page.setViewportSize({width:1320,height:822})
 for(const [i,no] of [1,2,3,5,6,7].entries()){
   const clip=clips.find(c=>c.name==='prism_0'+no)
   await shot('prism-'+i,{show:['near','reference'],name:clip.name,t:clip.beats[0],angle:[17,15,31,28,-48,-17][i],
     focus:'fit',zoom:[.94,.89,.77,.99,.82,.71][i]},true)
 }
}
if(['film','all','media'].includes(task)){
 const {spawn}=await import('node:child_process')
 const {once}=await import('node:events')
 // Deterministic 60 Hz. Feed actual offline WebGL frames, independent of screen capture speed.
 await page.setViewportSize({width:1280,height:720})
 await page.addStyleTag({content:'header,nav,footer,#labels{display:none}main{height:720px;width:1280px;border:none}'})
 const enc=spawn('ffmpeg',['-nostdin','-loglevel','error','-n','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-threads','4','-preset','fast','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',join(review,'motion.mp4')],{stdio:['pipe','ignore','inherit']})
 const finished=once(enc,'exit')
 let count=0
 try{
   const names={near:role.cn+'  /  近景',field:role.cn+'  /  战斗',legacy:'原版网格',reference:'银绫  /  动作源'}
   const pair=['near','reference'],triple=['near','field','reference']
   const showcase=role.original?['legacy','near']:['near','field']
   const clipList=[
     [initial,showcase,90,0,'待机 · '+role.weapon,{zoom:.96}],
     ['Walk',triple,112,30,'步行   56 帧 × 2',{tilt:2}],
     ['Run',triple,120,58,'跑步   40 帧 × 3',{tilt:2,zoom:role.id==='yayoi'?1:1.19}],
     ['Walk',pair,112,76,'支撑脚 · 半速',{focus:'foot',tilt:5},.5],
     [signature,only,Math.round(clips[1].seconds*60),role.id==='yayoi'?-9:-27,role.signature,role.id==='yayoi'?{tilt:5,focus:'blade',pan:[.128,-.043],zoom:1.05}:{tilt:4,zoom:.94}],
     [hero.name,pair,Math.ceil(hero.seconds*60),-43,hero.title+' · '+hero.beats.length+' 拍',role.id==='yayoi'?{pan:[0,0],zoom:.954}:{focus:'wide',zoom:1.34,pan:[.21,-.31]}],
     [hero.name,only,Math.ceil(hero.seconds*120),-53,hero.title+' · 半速',role.id==='yayoi'?{pan:[0,.049],zoom:.928,path:true}:{focus:'wide',zoom:1.15,pan:[.4,-.31]},.5],
     [initial,['near','field'],72,-10,'握点 · '+role.weapon,{focus:'hand',tilt:14,zoom:1.05}]
   ]
   await page.evaluate(({role,names})=>{
     const context=document.createElement('canvas');context.width=1280;context.height=720
     const c=context.getContext('2d'),canvas=document.querySelector('#canvas')
     window.capture=(t,n,label,show,fraction,hit)=>{
       studio.at(t)
       const bg=c.createLinearGradient(0,0,0,720);bg.addColorStop(0,'#e3e2ee');bg.addColorStop(.76,'#f2f1f5');bg.addColorStop(1,'#d8d6df')
       c.fillStyle=bg;c.fillRect(0,0,1280,720);c.drawImage(canvas,0,0,1280,720)
       c.fillStyle=role.ink;c.fillRect(0,0,1280,42)
       c.textAlign='left';c.font='600 18px sans-serif';c.fillStyle='#fff6e6'
       c.fillText('月蚀迷城    /    '+role.cn+'     ·     '+label,24,28)
       c.textAlign='right';c.font='16px monospace';c.fillText('F '+String(n).padStart(3,'0')+'   ·   60 fps',1254,28)
       const width=1280/show.length
       for(const [i,id] of show.entries()){
         c.fillStyle='#30325030';if(i)c.fillRect(i*width,42,1,676)
         c.fillStyle=role.ink;c.textAlign='left';c.font='600 15px sans-serif'
         c.fillText(names[id],i*width+19,70)
       }
       if(hit>0){
         c.fillStyle='#a34824';c.fillRect(1122,637,132,51)
         c.textAlign='center';c.fillStyle='#ffefe3';c.font='600 19px sans-serif';c.fillText('命中  '+hit,1188,670)
       }
       c.fillStyle=role.ink;c.fillRect(0,716,1280,4)
       c.fillStyle='#deac62';c.fillRect(0,716,1280*fraction,4)
       return context.toDataURL('image/jpeg',.952).split(',')[1]
     }
   },{role,names})
   for(const [name,show,n,angle,label,options,rate=1] of clipList){
     const clip=clips.find(c=>c.name===name)
     await take({name,show,angle,...options})
     for(let i=0;i<n;i++){
       const t=(i/60*rate)%clip.seconds
       const k=clip.beats.findIndex(t0=>t>=t0-.007&&t<t0+.088*rate)+1
       const buf=Buffer.from(await page.evaluate(params=>capture(...params),[t,Math.round(t*60),label,show,(i+1)/n,k]),'base64')
       if(!enc.stdin.write(buf))await once(enc.stdin,'drain')
       count++
     }
     console.log('Video',name,n,count)
   }
 }finally{enc.stdin.end()}
 const [exit]=await finished
 assert.equal(exit,0)
 console.log('Rendered',count,'60 fps frames')
}

assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
}finally{await browser.close()}
