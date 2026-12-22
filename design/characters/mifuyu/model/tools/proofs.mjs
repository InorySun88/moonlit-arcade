// The same orthographic camera, pose sampler and drawing anchors as compare.html.
import sharp from 'sharp'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {drawings} from './pages.mjs'

const checks=JSON.parse(fs.readFileSync('checks.json'))
const out=name=>'../review/blender-'+name+'.jpg'
const svg=(w,h,s)=>Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+s+'</svg>')
const rect=(w,h,c)=>'<rect width="'+w+'" height="'+h+'" fill="'+c+'"/>'
const text=(x,y,size,t,color='#f7eddc',align='middle')=>'<text x="'+x+'" y="'+y+'" font-family="Songti SC, serif" font-size="'+size+'" text-anchor="'+align+'" fill="'+color+'">'+t+'</text>'
const at=(input,left,top)=>({input,left,top})
const canvas=(width,height,background)=>sharp({create:{width,height,channels:3,background}})
async function drawing(index,w,H,{s,h,bg}){
  const [path,,head,sole,center]=drawings[index]
  const scale=H/s*(index?167.16:166.05)/(sole-head)
  const width=Math.round(1024*scale),height=Math.round(1536*scale)
  const x=Math.round(w/2-center*scale),y=Math.round(H/2+h*H/s-sole*scale)
  const left=Math.max(0,-x),top=Math.max(0,-y)
  const art=await sharp('../'+path+'.png').resize(width,height).extract({
    left,top,width:Math.min(width-left,w-x-left),height:Math.min(height-top,H-y-top)
  }).png().toBuffer()
  return canvas(w,H,'#'+bg.toString(16)).composite([at(art,x+left,y+top)]).png().toBuffer()
}
function landmarks({key,a,h,s},w,H){
  const m=key==='original'?checks.original:checks.portrait.pose,u=a*Math.PI/180
  const project=([x,y,z])=>[w/2+(x*Math.cos(u)-z*Math.sin(u))*H/s,H/2+(h-y)*H/s].join(',')
  let marks=''
  for(const i of a===-90?[0]:a===90?[1]:[0,1]){
    const ear=project(m.ears[i]),shoulder=project(m.shoulders[i])
    marks+='<polyline points="'+ear+' '+shoulder+'" fill="none" stroke="#2f6660" stroke-width="1.8" stroke-dasharray="6 5"/>'
    for(const p of [ear,shoulder])
      marks+='<circle transform="translate('+p+')" r="5.4" fill="#2c6059" stroke="#fffaf0" stroke-width="2"/>'
  }
  return svg(w,H,marks)
}
async function shot(page,options){
  const data=await page.evaluate(o=>window.studio(o),options)
  return Buffer.from(data.split(',')[1],'base64')
}

export async function proofs(page){
  if(process.argv.includes('--motion'))return motion(page)
  if(process.argv.includes('--screens'))return screens()
  async function sheet(name,title,note,w,H,cols,items,opts={}){
    const rows=items.length/cols,W=cols*(w+2)-2,dy=H+53,Y=87+rows*dy+67
    const panels=[at(svg(W,87,rect(W,87,'#143432')+text(37,56,37,'美冬　／　'+title,'#fff6e4','start')
      +text(W-37,54,24,'M I F U Y U　　·　　栖 雪　　Q I X U E','#d4c6aa','end')),0,0)]
    for(let i=0;i<items.length;i++){
      const [label,view]=items[i],o={width:w,height:H,bg:0xedeaee,...opts,...view}
      const left=(i%cols)*(w+2),top=87+dy*Math.floor(i/cols)
      const src=o.ref==null?await shot(page,o):await drawing(o.ref,w,H,o)
      panels.push(at(svg(w,53,rect(w,53,'#f5f2ed')+text(w/2,36,26,label,'#203f3c')),left,top),at(src,left,top+53))
      if(o.grey)panels.push(at(landmarks(o,w,H),left,top+53))
    }
    panels.push(at(svg(W,67,rect(W,67,'#143432')+text(W/2,43,24,note)),0,Y-67))
    await canvas(W,Y,'#d6d0cf').composite(panels).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(out(name))
    console.log(out(name))
  }
  const old={key:'original'}
  await sheet('lineup','持弓确认稿与全身定姿','按发顶和靴底标定原画比例　　两版模型使用同一正交相机　　旧版没有定姿动作，取待机首帧',
    808,1254,3,[['确认原画',{ref:0}],['原版　／　待机',old],['新版　／　原画定姿',{action:5}]],
    {s:190,h:91,bg:0xd6cde3})
  const p=checks.portrait.pose
  await sheet('v02','右侧轮廓','空手站姿　　'+p.heads.toFixed(2)+' 头身　　穿衣胸背厚度　'+checks.original.percent.toFixed(2)+'%　→　'+p.percent.toFixed(2)+'%　　新版后颈上段前后差　'+(10*p.upper).toFixed(1)+' 毫米',
    675,1008,3,[['V02　／　本人右侧',{ref:2}],['原版　／　侧面修订后',old],['新版　／　近景',{}]],
    {a:-90,h:135,s:76,loose:true,bg:0xe4dfe3})
  const turns=['正面','右侧','背面','左侧']
  const views=['original','portrait'].flatMap((key,k)=>turns.map((label,i)=>[(k?'新版':'原版')+'　／　'+label,{key,a:[0,-90,180,90][i]}]))
  await sheet('turn','同尺度转面','两版共用空手站姿　　左右以美冬本人为准　　右鬓佩月梳，雪松纹在左裤脚',
    508,1044,4,views,{s:178,h:84,loose:true})
  await sheet('studies','三视设定与空手站姿','从左到右依次为正面、本人右侧与背面　　保留设定图的原始宽高比　　按发顶与靴底校准',
    570,1070,6,[1,2,3].flatMap(i=>[[drawings[i][1],{ref:i}],['新版　／　'+turns[i-1],{a:[0,-90,180][i-1]}]]),
    {s:178,h:84,loose:true})
  await sheet('head','去发头颈与肩线','圆点标出耳廓中心与肩关节　　虚线连接同侧两点　　后颈上段接近竖直，下段向肩背展开',
    562,562,4,views,{s:48,h:147,loose:true,grey:true})
  await sheet('details','衣装与栖雪','灰金发辫　　松针纹弓衣　　银色羽扣　　右髋三箭　　左掌贴合缠柄',
    644,625,3,[
      ['右鬓　／　月梳',{h:154,s:33,a:-47,loose:true,action:0}],
      ['弓衣　／　漆护胸',{h:125,s:48,a:-8}],
      ['背面　／　编发',{h:121,s:62,a:168}],
      ['辨羽　／　两白一灰',{h:102,s:41,x:-24,z:9,a:-9,action:1,t:1.74}],
      ['腰间　／　羽扣',{h:109,s:39}],
      ['左手　／　栖雪缠柄',{h:101,s:30,x:34,z:27,a:1}],
      ['护臂　／　松针纹',{h:103,s:37,x:26,z:17}],
      ['短靴　／　双扣',{h:13,s:31,x:-25,z:6,a:-34,v:7}],
      ['弓身　／　雪色骨片',{h:114,s:23,x:34,z:26,a:-6}]
    ],{action:5})
  const beats=[
    ['闭眼',1.21,{h:153,s:32,a:-6}],
    ['拂过白羽',1.74,{h:103,s:36,x:-25,z:9,a:-4}],
    ['停在灰羽',2.26,{h:103,s:36,x:-25,z:9,a:-4}],
    ['捏尾',2.97,{h:105,s:36,x:-25,z:9,a:-4}],
    ['取箭',4.29,{a:-8,x:-3}],
    ['搭弦',5.98,{a:-19,x:13,z:28}],
    ['满引',7.74,{a:39,x:19,z:8,h:143,s:84}],
    ['缓放',8.94,{a:19,x:17,z:17,h:140,s:90}],
    ['卸箭',10.59,{a:-29,x:-10,z:22}],
    ['归筒',11.16,{a:-15,x:-4}],
    ['入筒',11.79,{h:107,s:58,x:-22,a:-7}],
    ['复位',13.20,{h:127,s:110,x:4}]
  ]
  await sheet('feather','闭眼辨羽','全程使用同一支灰羽箭　　两支白羽留在筒内　　满引后带箭缓放，卸箭归筒　　全长 14 秒',
    614,488,4,beats.map(([label,t,o])=>[t.toFixed(2)+' s　'+label,{t,...o}]),{action:1,h:125,s:108})
  await sheet('gait','战斗模型步态','同侧视角，原地循环　　行走周期 56 帧，奔跑周期 40 帧　　每秒 60 帧，足底与步幅按实际速度检查',
    524,758,4,[2,3].flatMap(action=>[0,.15,.30,.45].map(f=>[
      (action===2?'行走':'奔跑')+'　／　'+Math.round(f*100)+'%',{action,t:f*(action===2?56:40)/60}
    ])),{key:'field',a:-90,h:91,s:208})
}
// Optional chat / PR loops. Always sample the actual skinned GLB, including
// the held frame and closed eyes. No interpolated stills or repeated end key.
async function motion(page){
  const bg='#143432'
  async function loop(name,frames,hz,w,H,choose){
    const dir=fs.mkdtempSync('.qa/frames-')
    const file='../review/blender-'+name+'.gif',W=2*w+2
    try{
      for(let i=0;i<frames;i++){
        const time=i/hz,parts=choose(time),layers=[]
        for(const [j,[title,o]] of parts.entries()){
          const x=j*(w+2)
          const src=await shot(page,{width:w,height:H,t:time,...o})
          layers.push(at(src,x,42),at(svg(w,42,text(w/2,28,19,title)),x,0))
        }
        await canvas(W,H+42,bg).composite(layers).png({compressionLevel:1}).toFile(dir+'/'+i+'.png')
      }
      execFileSync('ffmpeg',['-v','error','-threads','2','-framerate',String(hz),'-i',dir+'/%d.png',
        '-filter_complex_threads','2','-filter_complex','split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
        '-loop','0','-y',file])
      const info=await sharp(file,{animated:true}).metadata()
      if(info.pages!==frames||Math.abs(info.delay.reduce((a,b)=>a+b)/1000-frames/hz)>.04)throw Error(file)
      console.log(file,frames+' frames',fs.statSync(file).size+' bytes')
    }finally{fs.rmSync(dir,{recursive:true,force:true})}
  }
  // Five walks and seven runs fill the same 280 timeline frames.
  await loop('gait',70,15,332,448,time=>[2,3].map(action=>{
    const frames=action===2?56:40
    return [action===2?'行走　／　1.69 m/s':'奔跑　／　4.15 m/s',
      {key:'field',action,t:(time*60%frames)/60,h:91,s:208,a:-86}]
  }))
  const close=[
    [0,'闭眼',{h:150,s:42,a:-8}],
    [1.04,'两白一灰',{h:105,s:39,x:-25,z:9,a:-8}],
    [2.96,'取箭',{h:128,s:95,x:-11,a:-17}],
    [4.72,'搭弦',{h:132,s:86,x:2,z:24,a:-15}],
    [6.24,'满引与缓放',{h:139,s:99,x:20,z:8,a:36}],
    [9.84,'卸箭',{h:129,s:99,x:-7,a:-17}],
    [11.44,'归筒',{h:105,s:57,x:-22,z:8,a:-8}],
    [12.72,'复位',{h:136,s:76,a:-10}]
  ]
  await loop('feather',175,12.5,400,446,t=>{
    const [,label,opts]=close.findLast(([start])=>t>=start)
    return [['美冬　／　闭眼辨羽',{action:1,h:109,s:238,a:17,x:7,z:30}],[label,{action:1,...opts}]]
  })
}
// Capture sources come from studio:review (file://) and studio:play (HTTP).
async function screens(){
  const w=1050,W=2*w+2
  const panels=[at(svg(W,86,rect(W,86,'#143432')+text(36,55,36,'美冬　／　离线审核与城堡试弓','#fff6e4','start')
    +text(W-38,53,24,'CHROMIUM　　·　　桌面与横屏触控模拟','#ded1b3','end')),0,0)]
  let y=86
  for(const [device,left,right] of [
    ['桌面', ['原画定姿','offline-compare-desktop-reference-armed'],['去发对照','offline-compare-desktop-profile']],
    ['横屏', ['弓弦与搭箭','offline-compare-phone-draw'],['战斗版奔跑','offline-field-phone-run']],
    ['桌面', ['城堡移动','studio-play-run'],['逐星流','studio-play-stars']],
    ['横屏', ['霜隼流','studio-phone-falcon'],['静水流','studio-phone-focus']]
  ]){
    let h
    for(const [j,[label,path]] of [left,right].entries()){
      const {data,info}=await sharp('.qa/'+path+'.jpg').resize(w).png().toBuffer({resolveWithObject:true})
      const x=j*(w+2)
      h=info.height
      panels.push(at(svg(w,53,rect(w,53,'#f5f2ed')+text(w/2,36,25,device+'　／　'+label,'#203f3c')),x,y),at(data,x,y+53))
    }
    y+=53+h+2
  }
  await canvas(W,y,'#143432').composite(panels).jpeg({quality:91}).toFile(out('review'))
  console.log(out('review'))
}
