// Print inspection boards from native Cycles and offline viewer stills.
import sharp from 'sharp'
import {role} from './shape.mjs'
import {join} from 'node:path'
import {readFileSync} from 'node:fs'
const [root,dest]=process.argv.slice(2)
const groups=(prefix)=>[0,1,2,3].map(v=>root+'-'+prefix+v+'.png')
const label=(w,h,t,size,color,fill)=>Buffer.from(`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="${fill}"/><text x="20" y="${Math.ceil(h*.5+size*.335)}" font-weight="500" font-family="PingFang SC, sans-serif" font-size="${size}" fill="${color}">${t}</text></svg>`)
async function board(file,title,images,labels,w,h,cols,fit='contain'){
 const bg='#f3f2f5',width=w*cols+(cols-1)*4,height=67+Math.ceil(images.length/cols)*(h+46)
 const items=[{input:label(width,63,role.cn+'     /     '+role.weapon+'      ·      '+title,26,'#fff9ee',role.ink),left:0,top:0}]
 for(const [i,image] of images.entries()){
   const left=i%cols*(w+4),top=67+Math.floor(i/cols)*(h+46)
   const input=await sharp(image).resize(w,h,{fit,background:'#dedce3'}).png().toBuffer()
   items.push({input,left,top},{input:label(w,42,labels[i],20,role.ink,bg),left,top:top+h})
 }
 await sharp({create:{width,height,channels:3,background:bg}}).composite(items).png().toFile(join(dest,file+'.png'))
}
const sides=['正面','斜侧','侧面','后背']
await board('turn','全身与专武',groups('body'),sides,480,750,4)
await board('study','面部与颅形',[...groups('face'),...groups('grey')],[...sides,...sides.map(x=>'去发灰模  ·  '+x)],462,426,4)
await board('details','头肩与持握',['bust','head','grip'].map(s=>root+'-'+s+'.png'),['全身工程','独立头肩  ·  关闭发组','惯用手  ·  握点'],578,553,3)
const data=JSON.parse(readFileSync(join(dest,'validation.json')))
const log=readFileSync(join(dest,'hits.csv'),'utf8').trim().split('\n').slice(1).map(r=>r.split(','))
const moments=log.filter(r=>r[0]===role.hero),cards=data.clips.filter(c=>c.hits)
const captions=moments.length>=3?[0,Math.floor(moments.length/2),moments.length-1].map(i=>moments[i]):[0,Math.floor(cards.length/2),cards.length-1].map(i=>log.find(r=>r[0]===cards[i].name))
await board('beats','命中拍',[1,2,3].map(n=>join(dest,'beat-'+n+'.png')),captions.map(row=>row.at(-1)+'  ·  第 '+row[3]+' 拍   /   '+row[1]+' 帧'),524,451,3)

if(role.id==='yayoi')await board('prism','万象流  ·  借势首拍  /  弥生与主线动作源',Array.from({length:6},(_,i)=>join(dest,'prism-'+i+'.png')),['刀影','弓影','枪影','双影星','锤影','鞭影'],730,354,2)
