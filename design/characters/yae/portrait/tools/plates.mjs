import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import {panel} from './layout.mjs'

const root=path.resolve(import.meta.dirname,'..')
const dir=fs.realpathSync(process.argv[2])
assert(dir.startsWith(path.join(root,'.qa')+path.sep))
process.chdir(dir)
const draft=x=>root+'/../'+(x==='yae-front'?x:'studies/'+x)+'.png'
const rendered=x=>x+'.png'
const shot=(name,caption,sign)=>[rendered(name),caption,sign||'CYCLES']
await panel('review/Comparison.png','战锤使  ·  晚钟','EVENING BELL','01',1024,1536,2,[
 [draft('yae-front'),'正面立绘','2D  /  DESIGN'],
 ['review/Yae.png','持锤待机','CYCLES  /  0001']
])

const cells=(items)=>items.flatMap(([i,title])=>[1,0].flatMap(clay=>['前','侧','后'].map((a,j)=>shot('join-'+clay+'-'+i+'-'+j,title+' · '+(j===2&&[1214,1237].includes(i)?'后剖':a),(clay?'CLAY':'CYCLES')+'  /  '+String(i).padStart(4,'0')))))
await panel('review/Shoulders.jpg','肩颈与腋下','SHOULDER STUDY','06',570,536,3,cells([[1,'待机'],[1088,'高举'],[1281,'蓄力']]))
await panel('review/Joints.jpg','换握与关节','GRIP AND FLEXION','07',570,536,3,cells([[125,'双手提锤'],[1023,'跑动屈肘'],[104,'屈膝'],[1028,'跑动 · 左膝'],[1048,'跑动 · 右膝']]))

await panel('review/Wrists.jpg','握柄与腕背 · 斜后局部剖视','WRIST STUDY','14',570,536,3,cells([[1077,'高举 · 左腕'],[1214,'横扫 · 右腕'],[1237,'回摆 · 左腕'],
 [1293,'上挑 · 右腕峰值'],[1331,'收锤 · 左腕峰值']]))

await panel('review/Views.jpg','静立三视图','TURNAROUND','02',623,934,3,[...['v01-front','v02-profile','v03-back'].map((n,i)=>[draft(n),['正面','右侧','背面'][i],'2D  /  V0'+(i+1)]),...['front','profile','back'].map((n,i)=>shot('angle-'+n,['正面','右侧','背面'][i],'CYCLES  /  0621'))])
await panel('review/Details.jpg','眼神与发饰','PORTRAIT','03',890,890,3,[
 [draft('e01-calm'),'神情设定','2D  /  E01'],['review/Calm.png','平静','CYCLES  /  0621'],['review/Portrait.png','浅笑','CYCLES  /  0001'],
 [draft('e05-guard'),'戒备','2D  /  E05'],['review/Guard.png','蓄力','CYCLES  /  1281'],shot('face-1203','横扫','CYCLES  /  1203'),
 [draft('e08-smile'),'释然','2D  /  E08'],['review/Smile.png','闭眼笑','CYCLES  /  0202'],shot('face-216','抬眼','CYCLES  /  0216')
])

for(const [file,title,eng,num,items] of [
 ['Ornaments','银杏与刺绣','GINKGO','04',[['ginkgo','银杏发簪'],['ear','耳坠'],['braid','蜜栗长辫'],['brassard','黑金护臂'],['waist','朱绳腰结'],['silk','单袖与流苏'],['stays','交襟与腰封'],['clasp','背面绳结'],['ribbon','辫尾绸结']]],
 ['Hammer','曳裾与晚钟','EVENING BELL','05',[['train','银杏曳裾'],['boots','方跟长靴'],['grip','握柄'],['cap','锤尾叩击'],['bell','锤首'],['chime','钟舌'],['boss','柄座'],['anvil','砧面'],['reverse','锤背银杏']]]
]){
 const tiles=items.map(([n,t])=>shot('macro-'+n,t,n==='stays'?'CYCLES  /  0621':'CYCLES  /  0001'))
 if(file==='Ornaments'){
  const art=await sharp(draft('c02-sleeves')).extract({left:165,top:284,width:320,height:320}).png().toBuffer()
  tiles.push([art,'右臂环设定','2D  /  C02'],shot('study-brassard','卷草与金衬'),shot('join-0-1281-0','蓄力抬臂','CYCLES  /  1281'))
 }
 await panel('review/'+file+'.jpg',title,eng,num,706,706,3,tiles)
}

const labels=[[25,"初叩"],[39,"起指"],[52,"再叩"],[82,"换握"],[104,"沉膝"],[125,"提锤"],[133,"一顿"],[176,"松手"],[211,"复位"],[1459,"落掌"],[1496,"双手起锤"],[1522,"斜提"],[1701,"持锤"],[951,"持锤走"],[1027,"持锤跑"],[1923,"徒手走"],[1965,"徒手跑"],[1088,"蓄力"],[1103,"重砸"],[1203,"横扫"],[1303,"上挑"],[1321,"回转"],[1605,"收锤"],[1661,"归位"],[1693,"倚锤"]]
const rows=labels.map(([i,t])=>shot('act-'+i,t,'F'+String(i).padStart(4,'0')))
const swing=[[142,'铜舌 · 正摆'],[163,'铜舌 · 反摆'],[194,'铜舌 · 归中']].map(([i,t])=>shot('act-'+i,t,'F0'+i))
await panel('review/Knocks.jpg','两叩一顿','TWO KNOCKS','08',600,693,3,[...rows.slice(0,9),...swing])
await panel('review/Motion.jpg','提锤与步态','CARRY AND LOCOMOTION','09',512,591,4,rows.slice(9,17))
await panel('review/Combat.jpg','击发与收势','STRIKES AND RECOVERY','10',512,591,4,rows.slice(17))
const left=[[1,'左肩 · 倚锤'],[1088,'左肩 · 高举'],[1281,'左肩 · 蓄力'],[1115,'左肘 · 回冲'],[1321,'左肘 · 屈曲']]
await panel('review/Left.jpg','左肩与肘窝 · 隐去袖辫','LEFT ARM','11',570,536,3,
 cells(left).map(([name,...rest])=>[name.replace('join-','left-'),...rest]))

const folds=[['front','前襟与腰结','0001'],['sleeve','垂袖与指尖','0621'],['run','跑动翻边','1034'],['sweep','横扫起褶','1189'],['back','右后衬边','1461']]
await panel('review/Folds.jpg','单袖与层叠裙摆','FABRIC STUDY','17',616,590,5,
 ['CYCLES','CLAY'].flatMap((type,i)=>folds.map(([key,label,frame])=>shot('fold-'+key+'-'+i,label,type+'  /  '+frame))))

const grip=[['strike','顿地前','0131.5'],['fall','重砸','1099.5'],['arc','横扫','1207.5'],['rise','上挑','1305.375']]
await panel('review/Grip.jpg','挥动中的双手握柄','GRIP IN MOTION','18',660,660,4,
 ['CYCLES','CLAY'].flatMap((type,i)=>grip.map(([key,label,frame])=>shot('held-'+key+'-'+i,label,type+'  /  '+frame))))

const stride=[[621,'静立 · 腿环'],[1028,'持锤跑 · 提膝'],[1107,'重砸 · 沉胯'],[1188,'横扫 · 转身']]
await panel('review/Stride.jpg','腿环与裙下活动范围','STRIDE','19',676,566,4,
 ['CYCLES','CLAY'].flatMap((type,i)=>stride.map(([frame,label])=>shot('stride-'+frame+'-'+i,label,type+'  /  '+String(frame).padStart(4,'0')))))

const studies=[
 ['a01-ginkgo','银杏簪','双簪脚与朱穗'],['a02-earrings','石榴石耳坠','镂空花心'],
 ['a03-braid','蜜栗色长辫','三股辫与绸结'],['a04-obi','腰绳','银杏扣与垂穗'],
 ['a05-bands','腿环','腿环与吊带'],['a06-cap','柄尾','铜帽与叶纹'],
 ['c01-bodice','交襟','裹胸与束腰'],['c02-sleeves','袖与护臂','左袖与右臂环'],
 ['c03-skirt','斜襟裙','前褶与曳裾'],['c04-boots','方跟长靴','靴面与方扣'],
 ['a07-head','锤首拆解','铜框、钟舌与砧面'],['w01-evening-bell','晚钟','正面、侧面与背面']
]
await panel('review/Studies.jpg','分件设定与实渲','COMPONENT STUDIES','16',562,562,4,
 studies.flatMap(([file,title,detail])=>{
  const id=file.slice(0,3)
  return [[draft(file),title,'2D  /  '+id.toUpperCase(),'contain'],shot('study-'+id,detail)]
 }))
