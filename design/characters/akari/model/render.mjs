// Orthographic captures from the embedded GLB, using the offline viewer's own camera and lights.
import {chromium} from 'playwright'
import sharp from 'sharp'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1280,height:800},offline:true})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
async function plate(name,title,en,note,cols,h,cells){
  const w=Math.floor(4200/cols)-24,W=4320,H=248+(h+128)*Math.ceil(cells.length/cols)
  const images=[],markup=[]
  const ink='#291d25',red='#902337',muted='#725660'
  const label=(x,y,text,sz,fill=ink,anchor='start',latin=false)=>{
    const family=latin?'Baskerville, Georgia, serif':'Songti SC, Noto Serif CJK SC, serif'
    markup.push('<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-family="'+family+'" font-weight="600" font-size="'+sz+'" letter-spacing="3" fill="'+fill+'">'+text+'</text>')
  }
  const line=(x,y,width,height,color)=>markup.push('<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="'+color+'"/>')
  line(0,0,W,12,red);line(72,55,9,96,red)
  label(113,134,'双刀 · 朱里',86)
  label(656,130,'AKARI',68,red,'start',true)
  label(W/2,123,title,64,ink,'middle')
  label(W-72,83,en,37,red,'end',true)
  label(W-72,145,note,37,muted,'end')
  line(72,190,W-144,4,ink)
  for(const [i,[caption,options]] of cells.entries()){
    const x=72+(i%cols)*(w+24),y=216+Math.floor(i/cols)*(h+128)
    const png=await page.evaluate(o=>window.studio(o),{...options,w,h})
    const input=Buffer.from(png.split(',')[1],'base64')
    assert(input.length>30000)
    images.push({input,left:x,top:y})
    line(x,y+h+9,w,2,'#ddcfc9')
    label(x+13,y+h+72,en[0]+'0'+(i+1),32,red,'start',true)
    label(x+w*.5,y+h+75,caption,42,ink,'middle')
  }
  line(72,H-37,W-144,2,'#cdbbb3')
  const input=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'">'+markup.join('')+'</svg>')
  await sharp({create:{width:W,height:H,channels:3,background:'#fff'}})
    .composite([...images,{input}]).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('akari-'+name+'.jpg')
  console.log(name,W,H)
}
try{
  await page.goto(new URL('viewer.html#still',import.meta.url).href)
  await page.waitForFunction(()=>!!window.studio)
  const full={s:174,c:81}
  await plate('3d','三维全身','MODEL   /   01','平视　·　同尺度　·　靴底对齐',4,1800,[
    ['正面　·　双反握',full],['右侧　·　前脚承重',{...full,y:-90,z:9}],
    ['背面　·　双鞘',{...full,a:false,y:180}],['正面　·　空手',{...full,a:false}]
  ])
  await plate('profile','头肩与侧影','PORTRAIT   /   02','右耳黑瓷　·　左肩斜领',4,1240,[
    ['右侧　·　耳扣与后颈',{y:-90,a:false,z:-3.3,c:138,s:55.6}],
    ['斜前　·　蜜褐眼与微笑',{y:-24,t:1,a:false,c:141.4,s:48.4,z:3.4}],
    ['左侧　·　鬓发与交领',{y:79,a:false,z:-2.3,c:137.5,s:57}],
    ['俯视　·　领口与锁骨',{y:21,t:29,a:false,z:4.6,c:135.4,s:60}]
  ])
  await plate('detail','双反握与佩装','DETAIL   /   03','朝凪在右　·　夕凪在左　·　以朱里本人为准',3,916,[
    ['朝凪　·　金背与小指',{x:-3.1,c:122.3,z:36,y:-12,t:4,s:22.2}],
    ['夕凪　·　银背与小指',{x:-2.1,c:109.2,z:34,y:12,t:5,s:22.2}],
    ['空手　·　手掌与护腕',{a:false,x:-26.3,c:83.6,z:4.5,y:-67,t:2,s:27.7}],
    ['腰前　·　绳结与双穗',{a:false,c:100.5,y:13,z:8,s:33,t:4}],
    ['后腰　·　双鞘与挂带',{x:-3,y:-148,t:15,z:-12,c:84.5,s:48}],
    ['靴底　·　防滑纹与鞋跟',{x:-25.3,c:3.31,z:18.4,y:-18,s:27,t:-54}]
  ])
  const action=(time,o)=>({b:true,time,...o})
  await plate('action','刀镡合蝶','GESTURE   /   04','两片刀镡在正面合蝶　·　侧面相隔 19.8 厘米',3,931,[
    ['0.47 s　·　眯眼一笑',action(.47,{c:139.6,s:39,x:-1.5,z:8,y:-7})],
    ['0.68 s　·　右腕先动',action(.68,{c:122.7,s:78,z:11,y:-13})],
    ['1.50 s　·　合蝶正面',action(1.5,{c:102.5,s:45.5,z:36})],
    ['1.50 s　·　手腕与刀身分层',action(1.5,{c:106.4,s:47.5,y:-90,z:23})],
    ['2.35 s　·　向两侧展开',action(2.35,{c:121,s:86.2,x:-3,z:23})],
    ['3.60 s　·　双反握收势',action(3.6,{c:122.2,s:78,z:12})]
  ])
  assert.deepEqual(errors,[])
}finally{await browser.close()}
