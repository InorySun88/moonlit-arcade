import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import {panel} from './layout.mjs'
// Each entry is a shot in master-frame units with its camera and playback rate.
const shots=[
 ['Idle','倚锤',150,-9,2,0,1.552,.426,.051],
 ['TwoKnocks','两叩一顿',300,0,1,0,.864,1.92,.135],
 ['TwoKnocks','指尖回看',64,-15,11,-.318,1.206,.314,.297,.5],
 ['Lift','双手提锤',120,-27,6,-.075,.865,1.998,.165],
 ['Walk','持锤走',112,-62,2,-.063,.859,1.922,.033],
 ['Run','持锤跑',120,-69,2,-.083,.863,1.922,.034],
 ['Carry','持锤待机',106,-12,4,-.105,.869,1.957,.117],
 ['Crush','重砸',90,49,7,-.104,1.241,2.79,.308],
 ['Sweep','横扫',90,-49,17,.047,.881,2.421,.646],
 ['Rise','挑锤',90,-60,5,.117,1.219,2.767,.59],
 ['Recover','收势',132,-32,5,-.068,.866,2.032,.171],
 ['Walk Free','徒手走',112,-65,3,0,.866,1.956,0],
 ['Run Free','徒手跑',120,61,2,.018,.859,1.939,-.056],
 ['Quiet','静立 · 环绕',300,0,1,0,.868,1.916,0],
]

export function timeline(takes,fps){
 assert(fps===30||fps===60)
 const frames=[]
 for(const [id,caption,length,y,t,x,c,s,z,speed=1] of shots){
  const [,a,b]=takes.find(([name])=>name===id)
  const step=60/fps*speed,n=length/step
  assert(Number.isInteger(n))
  for(let k=0;k<n;k++){
   const p=k/n,fr=(k*step)%(b-a)
   const yaw=y+(id==='Quiet'?360:id==='Idle'?15:0)*(3-2*p)*p*p
   frames.push({id,caption,p,fr,absolute:fr+a,yaw,c,s,t,x,z})
  }
 }
 assert.equal(frames.length,985*fps/30)
 return frames
}

export async function encode(plan,tag,source,movie){
 const fps=tag==='CYCLES'?60:30
 const size=fps===60?1200:960,barHeight=size/10
 const tmp=fs.mkdtempDisposableSync(path.join(path.dirname(movie),'stills-'))
 try{
  const chapters=[';FFMETADATA1']
  for(const [i,shot] of plan.entries()){
   const {id,p,absolute,caption}=shot
   if(p===0){
    console.log(tag,caption,i)
    const end=plan.findIndex((next,j)=>j>i&&next.p===0)
    chapters.push('[CHAPTER]','TIMEBASE=1/'+fps,'START='+i,'END='+(end<0?plan.length:end),'title='+caption)
   }
   const bytes=await source(shot,i)
   const number=String(Math.floor(absolute)).padStart(4,'0')+(absolute%1?'.5':'')
   const bar=Buffer.from(`<svg width="${size}" height="${barHeight}" viewBox="0 0 960 96" xmlns="http://www.w3.org/2000/svg">
     <path fill="#fbf7f3" d="M0 0H960V96H0Z"/>
     <path stroke="#dcc9b1" stroke-width="4" d="M0 2H960"/><path stroke="#a16e32" stroke-width="4" d="M0 2H${960*p}"/>
     <text x="37" y="62" fill="#3f2636" font-size="37" font-family="Songti SC,STSong,STHeiti" letter-spacing="7">八重</text>
     <path stroke="#be9261" d="M149 32V71"/>
     <text x="185" y="61" fill="#763339" font-family="Songti SC, STSong, STHeiti" font-size="30" letter-spacing="3">${caption}</text>
     <text x="793" y="58" text-anchor="end" fill="#734f5c" font-family="Georgia" font-size="17" letter-spacing="2">${tag}  /  ${id.toUpperCase()}</text>
     <path stroke="#be9261" d="M820 37V62"/>
     <text x="921" y="59" text-anchor="end" fill="#95433d" font-family="Menlo" font-size="21">F${number}</text>
     </svg>`)
   const dest=path.join(tmp.path,String(i).padStart(4,'0')+'.png')
   await sharp(bytes).extend({bottom:barHeight,background:'#fbf7f3'}).composite([{input:bar,gravity:'south'}]).png({compressionLevel:1}).toFile(dest)
  }
  const meta=path.join(tmp.path,'chapters.txt')
  fs.writeFileSync(meta,chapters.join('\n')+'\n')
  execFileSync('ffmpeg',['-hide_banner','-v','error','-nostdin','-n','-framerate',String(fps),'-i',path.join(tmp.path,'%04d.png'),
   '-i',meta,'-map','0:v:0','-map_chapters','1','-c:v','libx264','-threads','5','-crf','16','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
   '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart','-an',movie],{stdio:'inherit'})
  const {streams,chapters:cuts}=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v','-count_frames','-show_chapters',
   '-show_entries','stream=width,height,nb_read_frames,r_frame_rate','-of','json',movie]))
  assert.deepEqual(streams,[{width:size,height:size+barHeight,r_frame_rate:fps+'/1',nb_read_frames:String(plan.length)}])
  assert.deepEqual(cuts.map(c=>c.tags.title),shots.map(s=>s[1]))
  const starts=plan.flatMap((s,i)=>s.p===0?[i]:[])
  assert(cuts.every((c,i)=>Math.abs(c.start_time*fps-starts[i])<.05))
 }finally{tmp.remove()}
}

export async function record(page,tier,budget,out){
 const file=budget[tier].file.replace('.glb','.mp4')
 await encode(timeline(budget.master.takes,30),tier.toUpperCase(),async({id,fr,yaw,c,s,t,x,z})=>{
  const src=await page.evaluate(args=>window.studio(...args),[tier,id,fr,960,960,yaw,c,s,t,x,z])
  assert(src.startsWith('data:image/png;base64,'))
  return Buffer.from(src.slice(22),'base64')
 },path.join(out,file))
 await capture(page,tier,out)
}

// The original and portrait use viewer.html. Capture combat detail from web.html itself.
const views={
 brocadeQ:['Quiet',0,844,812,13,.415,.522,5,.27,.017],
 bellSilk45:['TwoKnocks',0,687,900,9,.884,.279,2,.112,.17],
 band:['Quiet',0,800,760,-27,.818,.181,-6,-.09,.04],
 drape:['Quiet',0,828,889,7,.9044,.524,5,.242,.03],
 front:['TwoKnocks',0,800,1200,1.632,.8342995,1.81621,1.377,-.0983986,-.07],
 hair:['TwoKnocks',0,746,746,-4,1.554,.42,1,0,.097],
 nape:['Quiet',0,740,740,180,1.548,.411,0,0,-.013],
 plait:['TwoKnocks',0,836,830,4,1.281,.559,4,.198,.205],
 pin:['Quiet',0,787,787,18,1.642,.159,1,.101,.07],
 gem:['Quiet',0,770,770,-8,1.523,.093,2,-.067,.043],
 bow:['TwoKnocks',0,790,790,1,1.024,.32,2,.291,.192],
 belt:['Quiet',0,768,768,-52,1.066,.235,7,-.089,.079],
 cuff:['Run',23,804,800,42,.8915,.347,-9,.4053,.0714],
 backFold:['Lift',30,804,800,-119,.8782,.414,5,-.25,-.0396],
 raised:['Crush',27,808,796,-23,1.37,.322,5,-.14,-.05],
 shoulder:['Rise',20,808,796,-19,1.12,.33,8,-.15,.08],
 bodice:['Quiet',0,800,884,-6,1.205,.645,4,0,.094],
 skirt:['Quiet',0,856,888,12,.772,.728,5,.023,.065],
 foot:['Quiet',0,778,798,31,.236,.536,6,0,.038],
 sleeve:['TwoKnocks',0,800,903,33,.977,.693,6,.16,.093],
 hand:['TwoKnocks',124,784,780,-8,1.071,.415,5,-.307,.268],
 cap:['TwoKnocks',24,768,768,1,1.147,.177,6,-.3343,.293],
 chime:['TwoKnocks',141,768,768,2,.12,.239,1.6,-.3343,.384],
 hammer:['TwoKnocks',0,880,718,-22,.124,.439,9,-.32,.302],
 blink:['TwoKnocks',131,750,750,-26,1.481,.31,-12,-.154,.143],
 closed:['TwoKnocks',201,750,750,-3,1.57,.316,0,-.026,.083],
 laughing:['TwoKnocks',215,750,750,-2,1.573,.31,2,-.015,.066],
 focus:['Rise',20,750,750,-28,1.263,.387,-12,.006,.211],
}
async function capture(page,tier,out){
 const file=(id,key)=>path.join(out,id+'-'+key+'.png')
 for(const id of tier==='portrait'?['original','portrait']:['web']){
  for(const [key,camera] of Object.entries(views)){
   if(id==='original'&&!['front','hair'].includes(key))continue
   const png=await page.evaluate(args=>window.studio(...args),[id,...camera])
   assert(png.startsWith('data:image/png;base64,'))
   fs.writeFileSync(file(id,key),Buffer.from(png.slice(22),'base64'))
  }
 }
 // Use the actual comparison controls so both tiers follow the F621 camera.
 const expressions=[['Calm','e01-calm','平静','0621'],['Guard','e05-guard','戒备','1281'],['Smile','e08-smile','闭眼笑','0202']]
 for(const [title,,,frame] of expressions){
  await page.selectOption('#compare',title.toLowerCase())
  assert((await page.locator('#action').textContent()).endsWith('F'+frame))
  const png=await page.locator('canvas').evaluate(c=>c.toDataURL())
  await sharp(Buffer.from(png.slice(22),'base64')).flatten({background:'#fff'}).png().toFile(file(tier,title))
 }
 if(tier!=='web')return
 const sizes=JSON.parse(await page.locator('#budget').textContent())
 const lineup=[]
 for(const [id,label] of [['original','旧版八重'],['portrait','新版近景'],['web','新版网页']]){
  const hero=await sharp(file(id,'front')).resize(720,1080).png().toBuffer()
  const face=await sharp(file(id,'hair')).resize(720,720).png().toBuffer()
  const data=await sharp({create:{width:720,height:1813,channels:3,background:'#fbf7f3'}})
   .composite([{input:hero,top:0,left:0},{input:face,top:1093,left:0}]).png().toBuffer()
  lineup.push([data,label,sizes[id].triangles.toLocaleString('en-US')+' TRI'])
 }
 await panel(path.join(out,'Levels.jpg'),'同机位对照','OFFLINE WEBGL','12',720,1813,3,lineup)
 const pairs=shots=>shots.flatMap(([key,title])=>['portrait','web'].map(id=>[file(id,key),title,id.toUpperCase()]))
 await panel(path.join(out,'Web.jpg'),'近景与网页细节','MODEL DETAIL','13',603,590,4,pairs([
  ['nape','后颈交织'],['plait','左肩长辫'],
  ['pin','银杏簪'],['gem','四瓣耳坠'],['bow','辫梢与金边'],['belt','六股腰绳'],
  ['bodice','护臂与交襟'],['skirt','带结与朱穗'],['foot','靴面金线'],['sleeve','袖缘与侧辫'],['hand','双手换握'],['hammer','晚钟内膛'],
  ['cap','初叩 · 0025'],['chime','铜舌 · 0142'],
  ['raised','高举 · 1088'],['shoulder','蓄力 · 1281'],
  ['drape','垂袖与绸结'],['brocadeQ','银杏曳裾'],['band','腿环金饰'],['bellSilk45','朱穗与结珠'],
  ['cuff','左袖翻边 · 1034'],['backFold','后衬 · 1461']]))
 const root=path.resolve(import.meta.dirname,'..')
 await panel(path.join(out,'Lineup.jpg'),'晚钟 · 持锤同姿对照','EVENING BELL','20',728,1092,4,[
  [path.resolve(root,'../yae-front.png'),'正面立绘','2D  /  DESIGN'],
  [path.join(root,'review/Yae.png'),'母版','CYCLES  /  0001'],
  ...['portrait','web'].map(id=>[file(id,'front'),id==='portrait'?'近景':'网页',sizes[id].triangles.toLocaleString('en-US')+' TRI'])
 ])
 const portraits=expressions.flatMap(([title,art,caption,frame])=>[
  [path.resolve(root,'../studies',art+'.png'),caption,'2D  /  '+art.slice(0,3).toUpperCase()],
  [path.join(root,'review',title+'.png'),'母版','CYCLES  /  '+frame],
  [file('portrait',title),'近景','PORTRAIT  /  '+frame],[file('web',title),'网页','WEB  /  '+frame]
 ])
 await panel(path.join(out,'Expressions.jpg'),'表情与眼睑','EXPRESSION','15',624,624,4,[
  ...portraits,...pairs([['blink','闭眼 · 0132'],['closed','笑弧 · 0202'],['laughing','睁眼 · 0216'],['focus','蓄力 · 1281']])
 ])
}
