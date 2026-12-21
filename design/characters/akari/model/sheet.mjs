// Compose the print plate from the original, unmodified studies. All dimensions are pixels.
import sharp from 'sharp'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
process.chdir(import.meta.dirname)
const W=10488,H=6098, ink='#2c1e27', red='#952738', gold='#b68149',muted='#68525c'
const art=[],markup=[]
const rect=(x,y,w,h,c)=>markup.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'"/>')
const line=(x,y,w,h=3)=>rect(x,y,w,h,'#d4c6bf')
const label=(x,y,s,sz,color=ink,anchor='start',family='Songti SC, Noto Serif CJK SC, serif',weight=500,space=0)=>{
  assert(!/[<&]/.test(s))
  markup.push(`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${sz}" font-family="${family}" fill="${color}" font-weight="${weight}" letter-spacing="${space}">${s}</text>`)
}
const roman=(x,y,s,sz,c=red,a='start',sp=3)=>label(x,y,s,sz,c,a,'Baskerville, Georgia, serif',600,sp)
function heading(x,y,w,n,title,en,note){
  line(x,y+54,w);rect(x,y+49,144,10,red)
  roman(x+4,y,n,73);label(x+155,y-7,'◆',36,gold)
  label(x+232,y,title,80,ink,'start',undefined,600,8)
  roman(x+292+title.length*88,y-3,en,51,red,'start',6)
  label(x+w-10,y-4,note,48,muted,'end')
}
const views=[
 ['v01-front','正面','Front'],['v02-profile','右侧面','Right profile'],['v03-back','背面','Back']]
const costume=[
 ['c01-bodice','提花交领','Brocade wrap'],['c02-bracers','双扣护腕','Bracers'],
 ['c03-tails','朱漆燕尾与短裤','Split tails and shorts'],['c04-boots','过膝软靴','Soft leather boots']]
const expressions=[
 ['e01-grin','挑衅','Grin'],['e02-calm','平静','Calm'],['e03-wink','眨眼','Wink'],['e04-focused','凝神','Focus'],
 ['e05-startled','惊讶','Surprise'],['e06-irritated','恼怒','Irritation'],['e07-hurt','吃痛','Pain'],['e08-laugh','大笑','Laughter']]
const details=[
 ['a01-sheaths','双空鞘','Scabbards'],['a02-cuff','黑瓷耳扣','Porcelain hoop'],['a03-knot','绳结与双穗','Knot and tassels'],
 ['a04-sling','交叉挂带','Belt harness'],['a05-tsuba','半蝶刀镡','Wing guards'],['a06-wrap','菱卷与柄头','Grips and caps']]
const weapon=['w01-nagi','朝凪与夕凪　·　正、侧、背','Asanagi and Yūnagi']
const palette=[['朱铜发',523,94],['蜜褐瞳',486,198],['炭黑提花',337,295],['朱漆燕尾',338,751],['朝凪金',477,337],['夕凪银',688,516]]
// Use pixels from the approved, armed front only, x rightward and y downward from upper left.
const {data:p,info}=await sharp('../akari-front.png').toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true})
assert.equal(info.width,1024);assert.equal(info.height,1536)
for(const row of palette){
  const [,x,y]=row,offset=(y*info.width+x)*3
  row.push('#'+p.toString('hex',offset,offset+3).toUpperCase())
}
async function cell([id,title,en],x,y,w,h,turn=false){
  const file='../studies/'+id+'.png',caption=213
  let obj=sharp(file)
  if(turn){
    const {data:d,info:{width,height}}=await obj.clone().removeAlpha().raw().toBuffer({resolveWithObject:true})
    let top=height,last=0
    for(let j=0;j<height;j++){
      let dark=0
      for(let i=0;i<width;i++)if(d[3*(j*width+i)+1]<196)dark++
      if(dark>4){top=Math.min(top,j);last=j}
    }
    assert(last-top>height*.83)
    obj=obj.extract({left:0,width,top,height:last-top+1})
  }
  const {data:input,info:box}=await obj.resize(Math.round(w-54),h-caption-48,{fit:'inside',kernel:'lanczos3'}).png().toBuffer({resolveWithObject:true})
  art.push({input,left:Math.round(x+(w-box.width)*.5),top:Math.round(y+(h-caption-box.height)*.5)})
  const b=y+h-caption,c=x+w*.5
  line(x+29,b,w-58)
  roman(x+44,b+76,id.slice(0,3).toUpperCase(),37)
  label(c,b+91,title,59,ink,'middle',undefined,600,4)
  roman(c,b+159,en,43,muted,'middle',1)
}
async function row(items,x,y,width,h,turn=false){
  const w=width/items.length
  for(const [i,it] of items.entries()){
    if(i)line(x+i*w,y+28,2,h-75)
    await cell(it,x+i*w,y,w,h,turn)
  }
}
rect(0,0,W,24,red);rect(96,80,15,225,red)
label(156,268,'双刀 · 朱里',184,ink,'start',undefined,700,6)
roman(1380,249,'AKARI',132,red,'start',20)
label(W/2,173,'月 蚀 迷 城',88,ink,'middle',undefined,600,9)
roman(W/2,279,'ECLIPSE  SAGA',53,red,'middle',11)
roman(W-100,162,'CHARACTER   DESIGN     /     AKARI',58,ink,'end',8)
label(W-100,277,'角色原画与分件　　/　　22  STUDIES',56,muted,'end')
rect(96,363,W-192,6,ink)
heading(96,500,3800,'01','三视图','TURNAROUND','空手　·　同尺度')
heading(4000,500,6392,'02','服装分解','COSTUME','右耳佩黑瓷，斜领露出左锁骨')
line(3947,416,3,2072)
await row(views,96,575,3800,1916,true)
await row(costume,4000,575,6392,1916)
rect(96,2496,W-192,4,ink)
heading(96,2625,W-192,'03','表情设定','EXPRESSIONS','蜜褐眼　·　右侧唇角上挑，露出一颗小虎牙')
await row(expressions,96,2696,W-192,1510)
rect(96,4213,W-192,4,ink)
heading(96,4342,W-192,'04','配饰与专武','EQUIPMENT','双反握　·　朝凪在右，夕凪在左　·　左右均以朱里本人为准')
await row(details,96,4422,6840,1503)
line(6936,4447,2,1405)
await cell(weapon,6936,4422,2240,1503)
const px=9210
rect(px,4450,1182,1428,'#faf6f3')
label(px+73,4570,'色彩基准',72,ink,'start',undefined,600,5)
roman(px+75,4649,'PALETTE    /    sRGB',44)
for(const [j,[name,,,hex]] of palette.entries()){
  const y=4718+175*j
  rect(px+74,y,254,128,hex)
  label(px+371,y+83,name,50)
  roman(px+1105,y+82,hex,45,muted,'end',1)
}
label(px+75,5832,'取自确认版持武正面原图',40,muted)
rect(96,5944,W-192,4,ink)
label(106,6045,'朱里　·　25 岁　·　162 厘米　　　　她总爱抢先半拍。对手刚摆好架势，她已经笑了。',51,muted)
roman(W-100,6042,'AKARI    /    ASANAGI  +  YŪNAGI',46,red,'end',6)
const overlay=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${markup.join('')}</svg>`)
assert.equal(art.length,22)
const png='../akari-sheet.png'
await sharp({create:{width:W,height:H,channels:3,background:'#fff'}}).composite([...art,{input:overlay}]).removeAlpha().png({compressionLevel:7}).toFile(png)
await sharp(png).resize(4200,2442,{fit:'fill'}).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('../akari-sheet.jpg')
await writeFile('../palette.json',JSON.stringify(palette,null,2)+'\n')
console.log(W,H,art.length,palette)
