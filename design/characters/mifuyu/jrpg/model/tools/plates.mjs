// All panels use the same vertical projection within a row, except the labelled detail views.
import path from 'node:path'
import fs from 'node:fs'
import sharp from 'sharp'
const dir=path.resolve(process.argv[2]),dest=path.resolve(process.argv[3]||dir)
const record=JSON.parse(fs.readFileSync(path.join(dir,'inspection.json')))
const paper='#fffdf8',ink='#452736'
async function plate(file,heading,w,h,cols,items){
 const gap=2,bar=88,caption=64,rows=Math.ceil(items.length/cols)
 const width=(w+gap)*cols-gap,height=bar+rows*(h+caption+gap)-gap
 const font='PingFang SC, Hiragino Sans GB, sans-serif'
 const labels=[]
 const text=(x,y,label,size,color,align='start')=>labels.push(
  '<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+size+'" fill="'+color+'" text-anchor="'+align+'">'+label+'</text>')
 text(36,56,'弓手　／　'+heading,36,'#fff2dc')
 text(width-35,55,'BLENDER　'+record.blender+'　·　CYCLES',25,'#f0bf97','end')
 const layers=[]
 for(const [i,[key,label]] of items.entries()){
  const col=i%cols,row=Math.floor(i/cols),left=col*(w+gap),top=bar+row*(h+caption+gap)
  let input
  if(key==='sleeve-art'){
   input=await sharp(path.join(import.meta.dirname,'../../front.png')).extract({left:0,top:284,width:423,height:908})
    .resize(w,h,{fit:'contain',background:'#fff'}).png().toBuffer()
  }else if(key==='art'){
   // Align the source origin and scale without normalising individual heights.
   const s=h/1600
   const art=await sharp(path.join(import.meta.dirname,'../../front.png')).resize({height:Math.round(1536*s)}).png().toBuffer()
   input=await sharp({create:{width:w,height:h,channels:3,background:'#fff'}})
    .composite([{input:art,left:Math.round(w/2-490*s),top:Math.round(h/2-765*s)}]).png().toBuffer()
  }else{
   const background=['wire','clay','profile'].includes(key)?'#ebedf2':'#fff'
   input=await sharp(path.join(dir,key+'.png')).flatten({background})
     .resize(w,h,{fit:'contain',background}).png().toBuffer()
  }
  layers.push({input,top,left})
  labels.push('<rect x="'+left+'" y="'+(top+h)+'" width="'+w+'" height="'+caption+'" fill="'+paper+'"/>')
  text(left+w/2,top+h+41,label,26,ink,'middle')
 }
 layers.push({input:Buffer.from('<svg width="'+width+'" height="'+height+'">'+labels.join('')+'</svg>'),left:0,top:0})
 await sharp({create:{width,height,channels:3,background:ink}}).composite(layers)
  .jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(path.join(dest,file+'.jpg'))
}
await plate('Alignment','正面设定与同尺度模型',1016,1440,3,[['art','已确认的正面设定'],['front','正交正面'],['three','右前 32°']])
await plate('Turnaround','四面检视',856,1272,4,[['front','正面'],['rside','角色右侧'],['back','背面'],['lside','角色左侧']])
await plate('Structure','头部与肩颈　·　全身母版共 '+record.quads.toLocaleString('en-US')+' 个四边面',644,684,4,
 [['face','完成材质'],['clay','灰模　·　左前'],['profile','灰模　·　左侧'],['wire','细分前的控制边'],
  ['bald','去发正面'],['neck','去发右侧'],['neckback','去发背面'],['ear','去发左侧']])
if(fs.existsSync(path.join(dir,'greet.png'))){
 await plate('Actions','动作检视',610,780,4,[['pick','取箭　·　345'],['nocking','搭弦　·　392'],['ready','满引　·　431'],['return','缓放后归筒　·　527'],
  ['stride','行走　·　150'],['sprint','奔跑　·　183'],['draw','引弓全身　·　431'],['greet','致意　·　256']])
 await plate('Sleeve','右袖开口与红衬',644,992,3,
  [['sleeve-art','正面设定局部'],['sfront','正交正面'],['sthree','右前 32°'],
   ['sside','右侧 83°'],['pickup','取箭　·　345'],['drawn','满引　·　431']])
 await plate('Details','服饰与握持',788,862,3,[['smile','闭眼与发饰'],['torso','肩颈与交领'],['grip','握柄与护腕']])
}
console.log('OUTPUT',dest)
