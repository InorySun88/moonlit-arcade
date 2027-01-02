// Print inspection boards from native Cycles and offline viewer stills.
import sharp from 'sharp'
import {role} from './role.mjs'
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
await board('turn','全身与专武',groups('body'),sides,775,632,2)
await board('study','面部与颅形',[...groups('face'),...groups('grey')],[...sides,...sides.map(x=>'去发灰模 · '+x)],462,430,4)
await board('details','头肩与持握',['plateface','head','platehand','spark'].map(s=>root+'-'+s+'.png'),['头肩 · 托火','独立头肩 · 发组隐藏','右手 · 扇轴','左手 · 狐火'],609,521,2)
const log=JSON.parse(readFileSync(join(dest,'validation.json')))
const source=log.cards.filter(c=>c.form==='enemy'&&c.beats.length)
const choices=[source[0],source.at(-1),log.cards.find(c=>c.name===role.hero),log.cards.filter(c=>c.linked).sort((a,b)=>b.beats.length-a.beats.length)[0]||source.find(c=>c.name==='peony_kiss')].filter(Boolean)
await board('beats','命中拍',choices.map((_,i)=>join(dest,'beat-'+(i+1)+'.png')),choices.map(c=>(c.linked?'移植':'本尊')+' · '+c.title+'   /   '+Number((c.beats[0]*60).toFixed(2))+' 帧'),770,390,2)
await board('plate','托火与折扇',[root+'-plate.png',root+'-bust.png'],['设定图姿势 · 全身','人形待机 · 半身'],817,811,2)
