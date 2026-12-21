import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import sharp from 'sharp'
import assert from 'node:assert/strict'

process.chdir(import.meta.dirname)
// width, height, yaw, centre height, vertical span, pitch, centre X,
// pose (idle 1, unarmed -1, Feather 0), centre Z, backdrop, seconds.
const camera={
  front:[910,1480,0,89.2,195,0,5,0,0,0xefebf0,0],
  side:[910,1480,-90,89.2,195,0,0,0,4.5,0xefebf0,0],
  back:[910,1480,180,89.2,195,0,5,0,0,0xefebf0,0],
  profileRight:[960,1440,-90,132,78,0,0,-1,0,0xefebf0,0],
  profileFront:[960,1440,0,132,78,0,0,-1,0,0xefebf0,0],
  profileLeft:[960,1440,90,132,78,0,0,-1,0,0xefebf0,0],
  head:[940,850,-12,148.8,47.8,0,0,0,0,0xefebf0,0],
  temple:[940,850,-62,149,48,3,-1,0,-2,0xefebf0,0],
  plait:[940,850,163,135.8,73,3,0,0,-5,0xefebf0,0],
  glove:[940,850,-32,102.6,32,2,-26,0,11,0xefebf0,2.248],
  mid:[940,850,25,110,37,7,0,0,6,0xefebf0,0],
  grip:[940,850,39,147.6,30.5,1,65,0,24,0xefebf0,7.69],
  sense:[850,800,-3,105,39,11,-21,0,11,0xefebf0,1.21],
  grey:[850,800,-21,125,99,5,-9,0,4,0xefebf0,2.24],
  extract:[850,800,-14,121,113,0,-15,0,6,0xefebf0,4.289],
  turn:[850,800,6,131,109,3,-7,0,6,0xefebf0,5.08],
  nock:[850,800,-27,130,89,12,9,0,21,0xefebf0,6],
  full:[850,800,56,147,49,4,14,0,11,0xefebf0,7.69],
  ease:[850,800,10,131,129,3,18,0,14,0xefebf0,9.18],
  return:[850,800,-20,116,112,1,-15,0,6,0xefebf0,11.67],
  end:[850,800,22,117,132,1,7,0,5,0xefebf0,13.96],
  loose:[910,1370,0,85,185,0,0,-1,0,0xefebf0,2.45],
  solo:[910,1370,-10,106,228,0,17,0,6,0xefebf0,7.77],
  carry:[910,1370,-137,90,197,0,0,1,0,0xefebf0,0],
}
const browser=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu']})
try{
  fs.mkdirSync('.qa',{recursive:true})
  if(process.argv[2]==='check'){
    for(const phone of [false,true])await checkViewer(browser,phone)
  }else{
    const page=await browser.newPage({viewport:{width:1200,height:850},offline:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    await page.goto(pathToFileURL('viewer.html').href+'#still',{waitUntil:'load'})
    await page.waitForFunction(()=>window.studio||window.failed)
    assert.deepEqual(errors,[])
    const shots=process.argv.slice(2)
    for(const id of shots.length?shots:Object.keys(camera)){
      const [key,...args]=id.split(',')
      const view=args.length?args.map(Number):camera[key]
      assert(view&&/^[a-zA-Z0-9-]+$/.test(key),key)
      const data=await page.evaluate(v=>window.studio(...v),view)
      await sharp(Buffer.from(data.split(',')[1],'base64')).png().toFile('.qa/'+key+'.png')
    }
    assert.deepEqual(errors,[])
    if(!shots.length)await proofs()
    console.log('Offline camera check passed.')
  }
}finally{await browser.close()}

async function checkViewer(browser,phone){
  const id=phone?'mobile':'desktop'
  const width=phone?844:1366,height=phone?390:856
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:phone?1.5:1,hasTouch:phone,isMobile:phone,offline:true})
  const errors=[],requests=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  page.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())})
  await page.goto(pathToFileURL('viewer.html').href)
  await page.waitForFunction(()=>!document.getElementById('msg')||window.failed)
  assert.deepEqual(errors,[])
  const press=async selector=>{
    const b=page.locator(selector)
    if(phone)await b.tap()
    else await b.click()
  }
  const shot=tag=>page.screenshot({path:'.qa/'+id+'-'+tag+'.jpg',quality:91})
  const read=()=>page.locator('#seek').evaluate(o=>o.valueAsNumber)
  const state=selector=>page.locator(selector).getAttribute('aria-pressed')
  assert.equal(await page.locator('#field').isVisible(),false)
  if(await page.locator('#play').textContent()==='暂停')await press('#play')
  await shot('armed')
  await press('#bare')
  assert.equal(await state('#bare'),'true')
  await shot('bare')
  for(const [i,side] of [[5,'right'],[6,'left']]){
    const id='nav button:nth-child('+i+')'
    await press(id)
    assert.equal(await state(id),'true')
    assert.equal(await state('#bare'),'true')
    await shot(side)
  }
  await press('#armed')
  for(let i=1;i<=8;i++)await press('nav button:nth-child('+i+')')
  await press('nav button:first-child')
  const cx=width/2,cy=height*.41
  const hash=()=>page.locator('canvas').screenshot({type:'jpeg',quality:64}).then(b=>b.toString('base64').slice(-30000))
  const original=await hash()
  if(phone){
    const session=await page.context().newCDPSession(page)
    const send=(type,...coords)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:coords.map(([x,y],id)=>({x,y,id}))})
    await send('touchStart',[cx,cy]);await send('touchMove',[cx+130,cy+30]);await send('touchEnd')
    const rotated=await hash()
    assert.notEqual(rotated,original)
    await send('touchStart',[cx-45,cy],[cx+45,cy])
    await send('touchMove',[cx-115,cy-18],[cx+115,cy+5]);await send('touchEnd')
    assert.notEqual(await hash(),rotated)
  }else{
    await page.mouse.move(cx,cy);await page.mouse.down();await page.mouse.move(cx+155,cy+33,{steps:5});await page.mouse.up()
    const rotated=await hash()
    assert.notEqual(rotated,original)
    await page.mouse.wheel(0,-310)
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
    assert.notEqual(await hash(),rotated)
  }
  await shot('zoom')
  await press('#spin');assert.equal(await state('#spin'),'true');await press('#spin')
  await press('#feather')
  assert.equal(await state('#feather'),'true')
  // Watch a complete real-time loop, including the controlled return to the case.
  await page.waitForFunction(()=>+document.querySelector('#seek').value>7.45)
  await shot('draw')
  await page.waitForFunction(()=>+document.querySelector('#seek').value>13.45)
  await page.waitForFunction(()=>+document.querySelector('#seek').value<1)
  await press('#play')
  const t=await read()
  await page.locator('#seek').evaluate(o=>{o.value=2.21;o.dispatchEvent(new Event('input'))})
  assert.notEqual(t,await read());assert.equal(await page.locator('#moment').textContent(),'辨灰羽')
  await press('#idle')
  assert.equal(await state('#idle'),'true')
  await press('#bare')
  assert.equal(await state('#feather'),'false')
  assert.deepEqual(requests,[])
  assert.deepEqual(errors,[])
  await page.close()
  console.log(id,width,height,'offline, controls, rotate, zoom, scrub, full Feather loop passed')
}

async function proofs(){
  fs.mkdirSync('../review',{recursive:true})
  // All tiles come directly from the viewer or a playtest. No retouching.
  async function board(file,title,cols,ids,captions,w,h){
    const keys=ids.split(' '),labels=captions.split(' ')
    assert.equal(keys.length,labels.length)
    const paths=keys.map(id=>'.qa/'+id+(id in camera?'.png':'.jpg'))
    if(paths.some(p=>!fs.existsSync(p))){
      console.log('No '+file+' screenshots yet. Run the browser checks first.');return
    }
    const pad=36,gap=16,top=146,band=85
    const width=2*pad+(w+gap)*cols-gap,height=top+(h+band)*Math.ceil(keys.length/cols)+9
    const tiles=[],text=[]
    const label=(x,y,size,str,align='start',c='#193e3b')=>{
      text.push('<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="'+align+'" font-size="'+size+'" font-family="Songti SC,Noto Serif CJK SC,serif" font-weight="600">'+str+'</text>')
    }
    label(pad,95,64,'美冬　·　'+title)
    label(width-pad,91,36,'月 蚀 迷 城　　 /　　 M I F U Y U', 'end','#766354')
    for(const [i,path] of paths.entries()){
      const left=pad+i%cols*(w+gap),y=top+Math.floor(i/cols)*(h+band)
      const input=await sharp(path).resize(w,h,{fit:'contain',background:'#efebf0'}).png().toBuffer()
      tiles.push({input,left,top:y})
      label(left+w/2,y+h+53,36,labels[i],'middle')
    }
    const overlay='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'">'+
      '<path fill="#1f514a" d="M0 0H'+width+'V10H0Z"/>'+text.join('')+'</svg>'
    await sharp({create:{width,height,channels:3,background:'#fdfcf9'}})
      .composite([...tiles,{input:Buffer.from(overlay)}]).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('../review/'+file+'.jpg')
  }
  await board('turnaround','持弓三视图',3,'front side back','正面 右侧面 背面',910,1480)
  await board('profile','空手肩背与胸廓',3,'profileRight profileFront profileLeft','本人右侧 正面 本人左侧',960,1440)
  await board('details','头肩与握持',3,'head temple plait glove mid grip',
    '浅茶瞳与刘海 月梳与碧坠 低辫与背带 右手辨羽 双羽腰扣 左手握弓',940,850)
  await board('feather','闭眼辨羽',3,'sense grey extract turn nock full ease return end',
    '1.21s　拂过白羽 2.24s　停在灰羽 4.29s　箭尖离筒 5.08s　转身送箭 6.00s　箭尾搭弦 7.69s　引至面侧 9.18s　缓收弓弦 11.67s　沿原路归筒 13.96s　回到初姿',850,800)
  await board('poses','栖雪',3,'loose solo carry','空手待机 满引屏息 持弓背侧',910,1370)
  await board('viewer','离线查看器',2,'desktop-armed desktop-bare desktop-draw desktop-zoom',
    '持弓 空手 闭眼辨羽 鼠标旋转与缩放',1366,856)
  await board('demo','城堡与演武场',2,'play-walk play-run play-duel play-stars play-falcon play-focus',
    '城堡步行 城堡奔跑 演武场选招 逐星流　·　三星 霜隼流　·　飞霜 静水流　·　静水·天眼',1280,780)
  await board('chain','逐星流连招',2,'play-chain1 play-chain2 play-chain3 play-chain4 play-chain5 play-chain6',
    '弓·引弦　起手 弓·引弦　满引 弓·引弦　离弦 星环　衔接 弓·流星　追击 连招收势',1280,780)
  await board('mobile','手机横屏模拟',2,'mobile-bare mobile-draw mobile-zoom phone-run phone-duel phone-focus',
    '离线空手 离线满引 双指缩放 触屏奔跑 流派选招 静水流',1266,585)
}
