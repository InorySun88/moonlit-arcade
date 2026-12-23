import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const root=path.resolve(import.meta.dirname,'..')
const dir=fs.realpathSync(process.argv[2])
assert(dir.startsWith(path.join(root,'.qa')+path.sep))
process.chdir(dir)
const paper='#fbf7f3',ink='#402839',sub='#725763',red='#923735',gold='#af7e3e'
const line=(x,y,a,b,c)=>'<path d="M'+x+' '+y+' L'+a+' '+b+'" stroke="'+c+'" stroke-width="1.2"/>'
const text=(x,y,t,s=28,c=ink,anchor='start',ls=2,font='Songti SC, STSong, STHeiti')=>'<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+s+'" letter-spacing="'+ls+'" text-anchor="'+anchor+'" fill="'+c+'">'+t+'</text>'
const logo=(x,y)=>`<g transform="translate(${x},${y})" fill="none" stroke="${gold}" stroke-width="1.75" stroke-linecap="round">
<path d="M0 -30 Q-2 -22 -11 -24 Q-18 -26 -22 -19 Q-28 -20 -30 -12 Q-36 -7 -31 -2 Q-18 -5 -2 12 C-2 23 -9 31 -4 33"/>
<path d="M0 -30 Q2 -22 11 -24 Q18 -26 22 -19 Q28 -20 30 -12 Q36 -7 31 -2 Q18 -5 -2 12"/>
<path d="M-1 11 Q-7 -3 -29 -11 M-1 11 Q-7 -9 -22 -18 M-1 11 Q-4 -11 -11 -23 M-1 11 L0 -26 M-1 11 Q7 -3 29 -11 M-1 11 Q7 -9 22 -18 M-1 11 Q4 -11 11 -23"/>
<circle cx="-2" cy="15" r="4" fill="${red}" stroke="none"/></g>`
const draft=x=>root+'/../'+(x==='yae-front'?x:'studies/'+x)+'.png'
const rendered=x=>x+'.png'
const shot=(name,caption,sign)=>[rendered(name),caption,sign||'CYCLES']
async function panel(file,title,label,number,width,height,cols,tiles,sep=13){
 const rows=Math.ceil(tiles.length/cols)
 const top=137,margin=32,footer=73,stride=height+footer+sep
 const W=margin*2+cols*width+(cols-1)*sep,H=top+rows*stride-sep+10
 const layers=[]
 let art=logo(67,70)+text(126,94,'八重',60,ink,'start',12)+line(293,47,293,101,gold)+text(334,87,title,34,ink,'start',4)
 art+=text(W-margin-90,85,'YAE    /    '+label,23,sub,'end',3,'Georgia, Times')+line(W-margin-69,67,W-margin-69,87,gold)+text(W-margin,86,number,26,red,'end',3,'Georgia, Times')
 for(const [i,[image,title,sign,fit='cover']] of tiles.entries()){
  const left=margin+(i%cols)*(width+sep), y=top+Math.floor(i/cols)*stride
  const s=sharp(image).resize(width,height,{fit,position:'centre',background:paper})
  layers.push({input:await s.png().toBuffer(),left,top:y})
  const gy=y+height+38
  art+='<path d="M'+(left+10)+' '+(gy-10)+'l6 10-6 10-6-10z" fill="'+gold+'"/>'+text(left+31,gy+10,title,width<460?22:27,ink,'start',2)
  art+=text(left+width-6,gy+9,sign,width<460?15:21,sub,'end',1,'Helvetica Neue, sans-serif')
 }
 const overlay=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${art}</svg>`)
 layers.push({input:overlay,top:0,left:0})
 const out=sharp({create:{width:W,height:H,channels:3,background:paper}}).composite(layers)
 if(file.endsWith('.jpg'))await out.jpeg({chromaSubsampling:'4:4:4',quality:94}).toFile('review/'+file)
 else await out.png().toFile('review/'+file)
 console.log(file,W,H)
}
await panel('Comparison.png','战锤使  ·  晚钟','EVENING BELL','01',1024,1536,2,[
 [draft('yae-front'),'正面立绘','2D  /  DESIGN'],
 ['review/Yae.png','持锤待机','CYCLES  /  0001']
])

const cells=(items)=>items.flatMap(([i,title])=>[1,0].flatMap(clay=>['前','侧','后'].map((a,j)=>shot('join-'+clay+'-'+i+'-'+j,title+' · '+a,(clay?'CLAY':'CYCLES')+'  /  '+String(i).padStart(4,'0')))))
await panel('Shoulders.jpg','肩颈与腋下','SHOULDER STUDY','06',570,536,3,cells([[1,'待机'],[1088,'高举'],[1281,'蓄力']]))
await panel('Joints.jpg','换握与关节','GRIP AND FLEXION','07',570,536,3,cells([[125,'双手提锤'],[1023,'跑动屈肘'],[104,'屈膝']]))

await panel('Views.jpg','静立三视图','TURNAROUND','02',623,934,3,[...['v01-front','v02-profile','v03-back'].map((n,i)=>[draft(n),['正面','右侧','背面'][i],'2D  /  V0'+(i+1)]),...['front','profile','back'].map((n,i)=>shot('angle-'+n,['正面','右侧','背面'][i],'CYCLES  /  0621'))])
await panel('Details.jpg','眼神与发饰','PORTRAIT','03',890,890,3,[[draft('e01-calm'),'神情设定','2D  /  E01'],shot('macro-calm','平静','CYCLES  /  0621'),['review/Portrait.png','浅笑','CYCLES  /  0001']])

for(const [file,title,eng,num,items] of [
 ['Ornaments','银杏与刺绣','GINKGO','04',[['ginkgo','银杏发簪'],['ear','耳坠'],['braid','蜜栗长辫'],['brassard','黑金护臂'],['waist','朱绳腰结'],['silk','单袖与流苏']]],
 ['Hammer','曳裾与晚钟','EVENING BELL','05',[['train','银杏曳裾'],['boots','方跟长靴'],['grip','握柄'],['cap','锤尾叩击'],['bell','锤首'],['chime','钟舌']]]
])await panel(file+'.jpg',title,eng,num,706,706,3,items.map(([n,t])=>shot('macro-'+n,t,'CYCLES  /  0001')))

const labels=[[25,"初叩"],[39,"起指"],[52,"再叩"],[82,"换握"],[104,"沉膝"],[125,"提锤"],[133,"一顿"],[176,"松手"],[211,"复位"],[1459,"落掌"],[1496,"双手起锤"],[1522,"斜提"],[1701,"持锤"],[951,"持锤走"],[1027,"持锤跑"],[1923,"徒手走"],[1965,"徒手跑"],[1088,"蓄力"],[1103,"重砸"],[1203,"横扫"],[1303,"上挑"],[1321,"回转"],[1605,"收锤"],[1661,"归位"],[1693,"倚锤"]]
const rows=labels.map(([i,t])=>shot('act-'+i,t,'F'+String(i).padStart(4,'0')))
await panel('Knocks.jpg','两叩一顿','TWO KNOCKS','08',600,693,3,rows.slice(0,9))
await panel('Motion.jpg','提锤与步态','CARRY AND LOCOMOTION','09',512,591,4,rows.slice(9,17))
await panel('Combat.jpg','击发与收势','STRIKES AND RECOVERY','10',512,591,4,rows.slice(17))
const left=[[1,'左肩 · 倚锤'],[1088,'左肩 · 高举'],[1115,'左肘 · 回冲'],[1321,'左肘 · 屈曲']]
await panel('Left.jpg','左肩与肘窝 · 隐去袖辫','LEFT ARM','11',570,536,3,
 cells(left).map(([name,...rest])=>[name.replace('join-','left-'),...rest]))
