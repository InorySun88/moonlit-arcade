import {Color,RingGeometry,OctahedronGeometry,CylinderGeometry,TorusGeometry} from './vendor/three.js'
import {V,PI,sin,cos,tube} from './geometry.js'
import {front} from './outer-gate.js'

// Fine metal stock needs to remain with the fittings it suspends at 20–40 m.
// The general purpose castle drum drops sub-16 cm cylinders beyond 19 m.
export function clockShapes(){
  return {
    spindle:new CylinderGeometry(1,1,1,7),
    link:new TorusGeometry(.37,.1,4,12).scale(1,1.6,1),
    point:new OctahedronGeometry(),
    rim:new RingGeometry(.956,1,48),
    hoop:new TorusGeometry(1,.029,5,32),
    plume:tube([[0,0,0],[.038,.27,-.19],[.09,.39,-.58],[.128,.24,-.87],[.141,-.044,-1.03]],.088,6,9)
  }
}

// Wall bays in N/E/S/W order, then the main aisle's heading and its freestanding pieces.
// A + suffix adds an emblem over the cabinet.
// The third column sets the arrangement relative to that heading.
// The last list is for the more distant wings, in order of available space.
// A dash keeps narrow landings free. Open edges use the nearest solid return or parapet.
export const commissions=[
  ['chain+moon weight dial lamp','E hoist lamp'], // 0 放梯厅
  ['pendulum dial bell chain','W chime chime lamp lamp','pair'], // 1 摆钟前庭
  ['spear+eclipse spheres spear folio','N lances lances spring spring bench locker sentry sentry shield shield','pair','sentry spring banner locker'], // 2 双簧护卫
  ['roller+eclipse gear roller banner','N mill mill gear winch bench bench rack spares crates','opposed','rack winch mill'], // 3 铜带碾坊
  ['flask+orbit basin gauge folio','N measure drip drip lamp glass scale urns ledger','altar','drip glass scale'], // 4 量水盘
  ['bell dial bell+clock lamp','E belfry belfry chime chime lamp lamp','pair'], // 5 报时门厅
  ['pipe+moon tool folio reeds','N reeds bench bench pipe chime scale ledger spares','workroom','reeds toolcart chime scale'], // 6 簧片验音室
  ['flask+moon weight basin+clock flask','N float float drip winch drip scale lamp urns crates','opposed','float glass bench'], // 7 铜浮子廊
  ['sun+eclipse spheres folio reading','N gnomon orrery drip lamp lens chart mirror ledger prism','altar','scope chart lens gnomon'], // 8 日晷台
  ['gear train train gear','S train rack gear bench rack gear gear gear crates spares','workroom','rack bench gear spares'], // 9 齿轮库
  ['drums chain drums+clock gear','N hoist winch gear weight bench lamp crates spares','opposed'], // 10 上链台
  ['moon banner lamp dial','N midnight chime lamp lamp','altar'], // 11 零刻长阶
  ['barrels roller reading+clock coil','S spring winch gear bench spring rack spares crates','opposed','spring'], // 12 西卷簧阶
  ['flywheel+clock spear gear flywheel','N flywheel flywheel guards gear gear rack lamp sentry shield spares','pair','guards winch flywheel gear'], // 13 飞轮护廊
  ['flywheel tool gear spear','E train flywheel bench gear mill rack guards lamp spares crates','aisle','train mill bench gear'], // 14 铜轮护廊
  ['banner bunk reading folio','N bunk cot cot hearth locker bench blankets brazier','workroom','bunk locker hearth'], // 15 废匠营房
  ['pendulum+eclipse gauge reading folio','E reverse scale clocks pendulum lamp ledger prism','aisle','scale'], // 16 逆摆刻度
  ['gear chain flywheel+clock tool','N driver train gear weight gear bench lamp spares crates','opposed','gear winch rack'], // 17 黑铁引轮
  ['weight+clock chain lamp gear','N ballast ballast winch lamp drip chest crates urns','pair','winch ballast lamp'], // 18 配重暗阶
  ['condenser+clock pipe condenser basin','N cooler cooler drip rack rack lamp gear urns crates','aisle','cooler measure drip'], // 19 冷凝管库
  ['folio tool tool+clock reading','N files bench bench rack mill toolcart locker lamp ledger spares','aisle','toolcart repair bench rack'], // 20 修锉台
  ['bell+clock reading folio carillon','N striker chime chime winch gear clockface chime spares brazier','aisle','gear chime striker lamp'], // 21 敲钟机室
  ['spear+clock spheres chest spear','N armor guards guards sentry locker locker winch shield shield','aisle','armor locker guards banner'], // 22 链甲督卫
  ['banner chest mirror+moon banner','N robe robe mirror bench locker lamp blankets crates','pair','robe mirror locker bench'], // 23 更衣壁龛
  ['dial+orbit chain reading','-'], // 24 东回梯
  ['lamp+clock flames reading flames','N oil lamp lamp bench cot hearth brazier blankets','workroom','oil'], // 25 煤灯间
  ['bell carillon+clock cage carillon','N clapper chime bench chime gear spares ledger','aisle'], // 26 铜舌枢纽
  ['gear+clock flywheel gear+orbit train','S differential gear gear winch bench train rack lamp spares spares','opposed','train gear rack'], // 27 差动齿箱
  ['hand+eclipse star folio reading','N minute lamp lamp orrery clocks chart bench prism prism','altar','orrery minute lens chart prism'], // 28 分针祭台
  ['needle needle needle+clock tool','S needles needles needles bench locker rack lamp ledger crates','opposed','needles locker bench rack'], // 29 点刻针库
  ['coil barrels barrels+clock gear','N coil winch winch lamp bench gear crates spares','opposed','spring winch'], // 30 回卷梯
  ['chain weight roller+clock','-'], // 31 吊索梯
  ['dial wing chest spear','E wings guards guards cage armor armor sentry shield prism','aisle','armor wings guards cage wings sentry banner'], // 32 铜翅禁卫
  ['carillon folio spheres+clock chest','N echo chime chime reeds gear lamp bench brazier ledger','altar','chime reeds bench echo'], // 33 复鸣座
  ['gear reeds+eclipse tool folio','E pluck reeds bench bench spring chime spares ledger','opposed','pluck rack bench reeds'], // 34 拨簧座
  ['pipe vane spheres reeds','N windpipe vane vane chime lamp cot urns brazier','aisle','vane lamp windpipe reeds'], // 35 风啸檐角
  ['carillon+eclipse banner vane folio','N carillon chime chime vane lamp vane lamp prism prism','aisle','vane carillon lamp chime vane'], // 36 报时天桥
  ['vane+wing wing moon+clock lamp','-'], // 37 浮庭长桥门
  ['roller condenser reading+clock gear','-'], // 38 西轴梯
  ['wing+clock chest moon+wing folio','N raven cage locker cage lamp rack crates brazier','aisle','cage raven locker lamp'], // 39 黑羽匣
  ['lens+moon reading spheres+clock folio','N ruler lens chart bench orrery lens ledger prism','workroom','chart orrery bench ruler'], // 40 恒星尺
  ['basin gauge atlas lamp','N waterclock drip cot lamp bench shade urns blankets','workroom','glass lamp waterclock'], // 41 昼漏歇台
  ['spear+clock wing atlas folio','N blackguard sentry wings vane vane cage sentry guards shield shield','aisle','vane armor cage raven guards banner'], // 42 黑羽巡哨
  ['eclipse banner mirror folio','N eclipse mirror mirror orrery lens lamp cage prism brazier','altar','mirror eclipse orrery lamp'], // 43 覆月护栏
  ['crown+clock spheres banner+moon folio','N throne chime chime guards guards gear gear eclipse lamp lamp prism prism','altar','banner guards chime crown chime guards banner'], // 44 永夜表盘
  ['dial+seal chain spheres reading','N seal gear gear orrery lamp lamp brazier brazier','altar','gear orrery hourglass lamp'], // 45 秘仪·封印
  ['mirror+moon spheres folio lamp','N mirror mirror orrery orrery lamp lens chart prism prism','pair','orrery shade mirror chart lamp prism'], // 46 秘仪·镜影
  ['cage+clock moon chain folio','N oblivion cage cage locker orrery lamp lamp prism crates','altar','cage locker hourglass eclipse lamp hourglass'], // 47 秘仪·遗忘
  ['hand+eclipse dial gear star','N minute gear lamp'], // 48 小指针台
  ['gear+clock flywheel gear train','N shaft liftgear gear gear liftgear winch lamp gear spares crates','aisle','liftgear gear winch rack shaft bench shaft'], // 49 齿轮竖井
  ['coil barrels gear+clock chain','E spring spring bench coil winch bench crates spares','opposed','spring'], // 50 发条井
  ['cage+clock wing chest folio','N aviary cage cage cage cage lamp wings bench crates ledger','aisle','cage lamp bench raven wings cage'], // 51 铜鸟笼
  ['chain weight weight+clock drums','N weight weight winch gear winch liftgear lamp spares brazier','pair','winch gear ballast'], // 52 配重井
  ['lamp dial banner+clock lens','S bed clocks locker chart lamp bench cot ledger blankets','workroom','locker lamp clocks bench'], // 53 监钟人卧室
  ['folio reading dial+orbit bell','S lag clocks chime hourglass ledger crates','workroom','lag'], // 54 迟到者楼梯
  ['basin+moon pipe atlas gauge','N waterclock drip drip measure lamp urns urns','altar','drip'], // 55 滴漏井
  ['chest+clock chest chest bell+moon','S lockers locker locker chime locker bench lamp crates ledger','opposed','locker chime robe bench'], // 56 报时员储柜
  ['pendulum+orbit dial reading folio','N pendulum clocks clocks cot bench lamp clockface ledger brazier','workroom','clocks pendulum cot lamp'], // 57 慢钟室
  ['weight pendulum chain gear','N ballast weight','opposed'], // 58 摆锤底座
  ['tool dial tool+clock reading','E repair bench bench clocks rack gear toolcart ledger spares','aisle','clocks repair bench'], // 59 修表铺
  ['lamp flames chest+clock flames','N camp oil oil cot cot pendulum blankets brazier','workroom','cot lamp hearth'], // 60 钟摆营地
  ['star+clock gear reading spheres','N zodiac orrery lens lamp gear chart bench ledger prism','altar','lens chart orrery clockface'], // 61 天文齿盘
  ['spheres atlas dial+orbit atlas','S almanac chart chart orrery lens prism ledger','aisle','almanac'], // 62 星历前廊
  ['spear+clock sun banner+eclipse moon','N twins guards guards sentry vane orrery lamp sentry shield shield','altar','guards banner vane armor chime'], // 63 昼夜卫所
  ['lens+eclipse star+clock mirror lens','N scope lens lens chart chart mirror orrery lamp prism ledger','altar','scope orrery chart mirror prism'], // 64 观星内庭
  ['spear+orbit spear chest spear+clock','N starlance armor sentry guards bench gear locker orrery shield prism','altar','armor chart bench guards locker'], // 65 天文齿盘·藏兵室
  ['flames sun reading+moon lamp','N dawn lamp lamp orrery lamp chime mirror lamp brazier prism','altar','lamp mirror dawn orrery prism'], // 66 拂晓灯龛
  ['pendulum+eclipse dial reading spheres','N counterflow pendulum winch gear clocks gear prism spares','altar','pendulum clocks winch'], // 67 逆流摆廊
  ['fork+eclipse gear folio+moon weight','E escapefork lamp lamp gear liftgear gear brazier brazier','workroom','gear bench liftgear forkbench lamp'], // 68 擒纵层
  ['fork spear+clock fork spear','N forkguard guards gear sentry armor winch locker shield spares','altar','armor guards gear locker'], // 69 叉齿卫所
  ['dial+orbit mirror folio lamp','N reverse mirror pendulum clocks lamp bench hourglass ledger prism','workroom','mirror bench clocks hourglass'], // 70 逆流密道
  ['folio spear+clock chest pendulum','E amber armor sentry pendulum guards locker bench prism shield','altar','guards pendulum armor locker'], // 71 逆流摆廊·藏兵室
  ['lamp gear flames+eclipse gear','N brokengear lamp lamp gear bench cot winch brazier blankets','workroom','bench cot gear lamp spares'], // 72 残齿灯龛
  ['carillon+eclipse sun moon reading','N corona chime chime orrery clockface lamp brazier brazier','altar','chime banner clockface corona chime'], // 73 日蚀钟室
  ['eclipse moon dial+clock reading','N shadow mirror mirror eclipse chart orrery prism ledger','altar','eclipse mirror chart'], // 74 蚀影前廊
  ['spear+eclipse spear chest spear','N sunglave armor sentry guards lamp orrery chime prism shield','aisle','armor guards orrery chime'], // 75 食时卫所
  ['sun+moon spheres mirror folio','N copper orrery orrery lamp lamp mill gear mirror prism prism','altar','mill mirror chart lamp orrery gear chart'], // 76 赤铜内庭
  ['spear+clock eclipse chest spear','N eclipselance chime chime guards locker eclipse armor sentry shield brazier','aisle','armor chime guards banner chime guards eclipse'], // 77 日蚀钟室·藏兵室
  ['flames+clock bell sun lamp','N embers lamp lamp chime eclipse hearth lamp brazier brazier','altar','chime lamp hearth eclipse brazier hearth lamp'], // 78 余焰灯龛
  ['carillon+eclipse moon+clock chain banner','N nightbell chime vane chime lamp clockface prism ledger','altar','chime vane lamp clockface'], // 79 子夜升阶
  ['dial moon star lamp','N midnight clockface vane lamp lamp chart ledger prism','altar','clockface lamp chart'], // 80 子夜前廊
  ['spear+moon moon spear banner','N moonlance guards guards sentry armor lamp chime vane prism shield','aisle','guards vane armor banner chime'], // 81 子夜卫所
  ['dial chest+clock mirror needle','E secret locker locker clocks mirror hourglass lamp crates ledger','workroom','mirror locker clocks lens lamp'], // 82 子夜密道
  ['spear+moon crown chest spear','N darklance armor sentry guards locker crown lamp cage shield prism','altar','banner armor cage guards armor guards'], // 83 子夜之巅·藏兵室
  ['moon vane lens star','N crescent lens lamp mirror vane cot brazier blankets','altar','lens vane lamp cot mirror'], // 84 子夜露台
  ['ruler needle dial bell','E ruler chime','opposed'], // 85 分秒栈道
  ['brake fork chain weight','N brake gear winch forkbench lamp spares crates','workroom','brake gear toolcart'], // 86 停锤棘爪
  ['basin gauge pipe chest','N filter filter measure cooler drip drip glass urns urns','pair','filter glass drip measure'], // 87 河砂滤床
  ['gauge+clock gear pipe basin','N valve drip gear drip gear lamp urns spares','altar','gear valve drip'], // 88 放水栓
  ['pendulum chain weight banner','N pendulum ballast winch gear winch lamp brazier crates','aisle','winch ballast lamp gear'], // 89 跨摆梁
  ['condenser basin pipe gauge','N channel drip drip cooler lamp vane urns urns','workroom','cooler drip vane lamp channel filter glass lamp cooler'], // 90 覆雪引水槽
  ['chain pendulum fork drums','N latch winch lamp gear bench spares crates','altar','winch latch'], // 91 摆架闩
  ['drums+clock chain weight gear','N spool winch gear gear winch bench crates spares','workroom','winch gear rack'], // 92 回梯卷筒
  ['dial+clock bell needle tool','N master clocks clocks bench chime bench orrery gear lamp ledger ledger','aisle','clocks bench clockface lamp chime orrery repair clocks chime'], // 93 授时室
  ['star lens+orbit atlas gear','N orbit orrery lens chart lens chime prism ledger','altar','chart orrery lens chart orrery'], // 94 星轨廊
  ['lens+clock vane star moon','N scope lens vane lens orrery chart mirror ledger prism','altar','scope vane mirror chart lamp'], // 95 巡星露台
  ['hand+wing roller wing chain','N loom loom vane winch gear lamp rack crates crates','pair','rack loom winch vane gear'], // 96 飞梭檐道
  ['drop gauge fork gear','N drop needle winch gear forkbench lamp rack spares ledger','aisle','needles gear forkbench lamp winch'], // 97 落针台
  ['vane wing vane banner','N wind vane vane wings lamp chime bench shield prism','altar','vane chime wings lamp bench'], // 98 背风风标
  ['wing+clock banner wing bell','N swallow swallow vane vane chime chime lamp lamp prism prism','pair','vane wings lamp chime banner'], // 99 双头燕尾檐
  ['shard gear needle chain','N needle tip gear gear needles liftgear winch lamp bench spares crates','opposed','needles gear winch rack bench vane needles'], // 100 断针长廊
  ['vane hand gear moon','W west vane gear needle lamp gear prism spares','altar','vane lens gear'], // 101 西风针座
  ['sun+orbit mirror gauge star','N etching chart mirror orrery lamp ledger prism','altar','chart mirror bench'], // 102 蚀刻天台
  ['vane hand gear sun','E east vane gear needle lamp gear winch spares prism','altar','gear vane lamp winch'], // 103 东风针座
  ['gear star cage+roses wing','N roses gear gear cage lamp cage bench gear orrery prism brazier','altar','cage gear chart wings orrery lamp roses'], // 104 秒轮花架
  ['moon lens moon mirror','N crescent scope mirror lamp lamp bench orrery lens ledger prism','altar','chart cot lens lamp'], // 105 残月观台
  ['mirror dial lens star','N calibrate scope clocks lens lens orrery chart lamp ledger prism','workroom','lens orrery bench clocks mirror'], // 106 校时铜镜
  ['spear crown banner lamp','N royalguard armor armor sentry chime lamp banner shield brazier','aisle','banner armor guards chime'], // 107 王座西阶
  ['banner crown+clock spear bell','N standard guards guards sentry chime lamp banner brazier shield','aisle','guards banner chime'], // 108 王座东阶
  ['dial crown moon needle','N blank hourglass lamp clockface crown prism ledger','opposed','hourglass clockface'], // 109 无分之顶
  ['crown+star pendulum crown star','N crown pendulum pendulum orrery lamp guards chime brazier brazier','altar','orrery pendulum banner chime'], // 110 逆时冠冕
]

export function stations(layout,zone){
  const candidates=[]
  for(const t of zone.cells){
    if(t.step||layout.survey.devices.some(g=>g.trigger===t))continue
    for(const e of t.sides){
      if(e.door||e.port||e.gate||e.stair)continue
      const sign=e.cell===t?1:-1,dx=sign*e.nx,dz=sign*e.nz
      // Keep sightlines to the great pendulum and the exposed hands.
      if(zone.id===105&&dx<0||zone.id===48&&dz>0)continue
      if(Math.abs(e.x-380)<21&&Math.abs(e.z+1037.4)<24&&t.h<310)continue
      candidates.push({t,e,dx,dz})
    }
  }
  const chosen=[]
  for(const [i,model] of commissions[zone.id][0].split(' ').entries()){
    const target=i*PI/2
    let best,high=-Infinity
    for(const c of candidates){
      const {t,e,dx,dz}=c
      if(chosen.some(p=>p.t===t))continue
      const spread=Math.min(30,...chosen.map(p=>Math.hypot(e.x-p.e.x,e.z-p.e.z)))
      const distance=Math.hypot(e.x-zone.x,e.z-zone.z)
      const score=(t===zone.center?-57:0)+147*(dx*sin(target)-dz*cos(target))+spread*.48-distance
      if(score>high){high=score;best=c}
    }
    if(best)chosen.push({...best,model})
  }
  return chosen
}

const gold=0xffcc77,brass=0xc27837,walnut=0x632b22,silver=0xc9d8ea,iron=0x302939
const ruby=new Color(4,.13,.26),ice=new Color(.34,1.65,3.8),lavender=new Color(1.51,.94,3.45),fire=new Color(4.5,1.55,.27),pair=[-1,1],q=PI/2
const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
export function dialFace({m,cube,disc,rim,point},p,id,x,y,z,r,color,light,reverse=false,blank=false){
  // Light enamel needs dark ink on the small calibration and cabinet dials.
  const bar=(u,v,w,a,b,d,c,angle)=>p(cube,m.bronze,u,v,w,a,b,d,color===silver?iron:c,0,0,angle)
  p(disc,m.plain,x,y,z,r,r,1,color)
  p(rim,m.bronze,x,y,z+.021,r,r,1,gold)
  p(rim,m.bronze,x,y,z+.029,r*.79,r*.79,1,brass)
  if(!blank)for(let i=0;i<12;i++){
    const a=i*PI/6
    if(r<1.53){
      bar(x+.884*r*sin(a),y+.884*r*cos(a),z+.048,r*(i%3?.029:.061),r*.151,.054,i%3?gold:silver,-a)
      continue
    }
    const numeral=hours[reverse?(12-i)%12:i]
    let offset=-[...numeral].reduce((n,c)=>n+(c==='I'?.048:.094),0)/2
    for(const ch of numeral){
      const w=ch==='I'?.048:.094
      for(const s of ch==='I'?[0]:pair){
        const u=offset+w/2+(ch==='V'?s*.023:0)
        bar(x+r*(.888*sin(a)+u*cos(a)),y+r*(.888*cos(a)-u*sin(a)),z+.048,r*.017,r*.148,.029,gold,-a-s*.31)
      }
      offset+=w
    }
  }
  const hand=(angle,len,c)=>{
    const a=angle*(reverse?-1:1)
    bar(x+sin(a)*len*.42,y+cos(a)*len*.42,z+.099,len*.065,len*1.16,.049,c,-a)
  }
  hand(id===80?0:(id%12)*PI/6+.27,.54*r,gold)
  if(!blank)hand(id===80?.025:1.78+id*.58,.79*r,silver)
  p(point,m.glow,x,y,z+.18,.062*r,.114*r,.062*r,light)
}

export function enamel({id,kind}){
  if([2,6,12,19,20,23,30,33,38,40,41,45,50,54,59,61,62,64,65,66,68,69,72,86,92,93,96,98,101,108].includes(id))return 0x172958
  if([4,7,8,36,42,43,46,90,95,102].includes(id))return 0x11646b
  if([15,21,27,32,44,51,53,56,67,71,73,75,76,77,78,100,107,110].includes(id))return 0x861937
  return ({water:0x154065,works:0x58354c,nave:0x891331,crown:0x512050,roof:0x292352,loft:0x273663})[kind]??0x192449
}

export function clockDetails(parts,baysByRoom){
  const {layout,put,kit:k,cube,drum,disc,ring,plane,m,lanterns,candles,spindle,link,rim,point}=parts
  const fillet=new RingGeometry(.983,1,72)
  const metal=m.bronze
  for(const zone of layout.zones.values()){
    const {id,kind,center:{x,z,h}}=zone
    const cloth=enamel(zone)
    const light=kind==='water'||kind==='roof'||id===0?ice:[44,45,46,47,77,83,110].includes(id)?lavender:fire
    // The compass lies below the game's gate and encounter marks.
    const floor=front(put,x,h,z)
    const close=zone.center.sides.length>0
    const sanctuary=zone.type==='休息'||[20,23,53,56,59].includes(id)
    const observatory=[8,28,40,46,61,62,64,94,95,102,105,106].includes(id)
    const watch=[11,16,26,33,54,57,67,70,80,93,109].includes(id)
    const armory=/卫|哨|藏兵/.test(zone.name)
    const works=[3,9,10,12,13,14,17,27,30,34,38,49,50,52,68,72,86,91,92,104].includes(id)
    const water=kind==='water'||id===90
    const solar=[43,44,45,66,73,74,76,78,110].includes(id)
    const r=close?3.18:kind==='nave'||zone.cells.length<42?4.13:zone.type.includes('Boss')?8.41:
      sanctuary?3.79:works?5.33:armory?5.91:observatory?7.17:watch?6.12:water?5.88:6.53
    const border=water||kind==='loft'?silver:gold
    const ink=water?0x335776:works?0x674531:solar?0x5d3344:0x3c4363
    const ringAt=(radius,color=border,u=0,v=0)=>floor(fillet,metal,u,.042,v,radius,radius,1,color,0,-q,0,58)
    const spoke=(a,d,w,len,c)=>floor(cube,metal,d*sin(a),.047,d*cos(a),w,.012,len,c,a,0,0,44)
    if(sanctuary){
      floor(plane,m.carpet,0,.026,0,r*2.54,r*2.54,1,cloth,0,-q,0,49)
      for(const i of [0,1,2,3]){
        const a=i*q
        for(const b of [1.159,1.22])floor(cube,metal,r*b*sin(a),.033,r*b*cos(a),2*b*r,.01,.056,gold,a,0,0,43)
        floor(k.star,metal,1.37*r*sin(a+.785),.04,1.37*r*cos(a+.785),.53,.59,.04,gold,a,-q,0,43)
      }
    }
    floor(disc,m.edge,0,.038,0,r,r,1,ink,0,-q,0,59)
    for(const d of [1,.963,.787,.761])ringAt(r*d)
    const ticks=watch?60:works?36:24
    for(let i=0;i<ticks;i++){
      const a=i*PI*2/ticks
      if(i%(ticks/12))spoke(a,r*.866,.041,r*.099,brass)
      else if(works||watch)spoke(a,r*.867,r*(works?.097:.033),r*.156,gold)
      else floor(k.star,i===id%12*ticks/12?m.glow:metal,r*.872*sin(a),.051,r*.872*cos(a),r*.037,r*.072,.014,gold,a,-q,0,41)
    }
    if(observatory){
      // Off-axis meridians and seven separate points of the wandering stars.
      for(let i=0;i<3;i++){
        const a=2*PI*i/3+id*.41
        ringAt(r*.49,i===1?brass:gold,r*.234*sin(a),r*.234*cos(a))
      }
      for(let i=0;i<7;i++){
        const a=(id+i*3.17)*.697,d=r*(.35+.047*i)
        floor(disc,metal,d*sin(a),.053,d*cos(a),r*.036,r*.036,1,i%2?gold:silver,0,-q,0,39)
      }
    }else if(watch){
      for(let j=0;j<12;j++)spoke(j*PI/6,r*.669,r*(j%3?.014:.029),r*.137,border)
      for(const [a,d] of [[id===80?0:(id%12)*PI/6,r*.414],[id===80?.03:(id%5)*PI*.4,r*.693]]){
        if(id===109&&d>r*.5)continue
        spoke(a,-d*.4,r*.041,d*1.17,gold)
        floor(point,metal,-d*sin(a),.053,-d*cos(a),r*.071,r*.112,.009,gold,a,-q,0,44)
      }
    }else if(works){
      ringAt(r*.64)
      ringAt(r*.584)
      const arms=id%2?5:8
      for(let i=0;i<arms;i++){
        const a=(i+.5)*2*PI/arms
        spoke(a,r*.392,r*.079,r*.43,gold)
        ringAt(r*.054,gold,r*.699*sin(a),r*.699*cos(a))
      }
    }else{
      const n=solar?24:water?6:armory?4:id===24||id===99?12:8
      ringAt(r*(armory?.486:.412))
      for(let i=0;i<n;i++){
        const a=i*2*PI/n,d=r*(i%2?.291:.365)
        floor(point,metal,d*sin(a),.05,d*cos(a),r*(solar?.031:.059),d,.009,i%2?brass:border,a,-q,0,51)
        if(water)ringAt(r*.119,gold,r*.536*sin(a+PI/6),r*.536*cos(a+PI/6))
        else if(armory){
          const u=a+PI/4
          floor(k.escutcheon,metal,.686*r*sin(u),.051,.686*r*cos(u),r*.104,r*.242,.014,gold,u,-q,0,43)
          floor(k.star,m.plain,.539*r*sin(u),.056,.539*r*cos(u),r*.058,r*.058,.011,cloth,u,-q,0,34)
        }
      }
    }
    ringAt(r*.186)
    if(!zone.center.sides.some(e=>e.port)&&!layout.survey.devices.some(g=>g.trigger===zone.center)&&
      !['休息','宝箱','祭坛'].includes(zone.type)){
      floor(disc,m.plain,0,.061,0,r*.168,r*.168,1,cloth,0,-q,0,41)
      const crest=zone.type.includes('Boss')?k.crownMark:kind==='roof'||armory?k.moon:water||observatory?k.star:k.sun
      floor(crest,metal,0,.065,0,r*.109,r*.109,.012,gold,0,-q,0,39)
    }
    if(zone.type==='宝箱'){
      // The gear store has two additional scripted chests beyond the centre.
      // The live event still owns the box, its lid, pickup and disappearance.
      const cells=id===9?zone.cells.filter(t=>t===zone.center||t.cell===56||t.cell===57):[zone.center]
      for(const t of cells){
        const side=commissions[id][1][0]
        const angle=t!==zone.center?(t.cell===56?PI:0):id===9?-q:-'NESW'.indexOf(side)*q
        const offset=t!==zone.center||[19,29,39,53,56,65,77,83].includes(id)?1:-1
        const X=t.x+offset*2.46*cos(angle)-2.56*sin(angle),Z=t.z-offset*2.46*sin(angle)-2.56*cos(angle)
        t.clockStand={x:X,y:t.h+.916,z:Z,yaw:angle}
        Object.assign(layout.block(X,Z,1.01,.866,1.95),{angle,layer:t.h,stand:t.cell})
        const p=front(put,X,t.h,Z,angle)
        p(k.plinth,m.edge,0,.056,0,1.01,.13,.86,iron)
        p(k.plinth,metal,0,.186,0,.971,.062,.82,brass)
        p(k.plinth,m.plain,0,.248,0,.88,.44,.752,cloth)
        p(k.plinth,metal,0,.688,0,.92,.075,.788,gold)
        p(k.plinth,m.edge,0,.763,0,.975,.153,.819,iron)
        for(const u of pair){
          p(k.clusteredPier,metal,u*.839,.223,.71,.082,.512,.08,brass)
          p(k.star,metal,u*.577,.484,.758,.089,.121,.068,gold)
          p(spindle,metal,u*.762,1.133,-.415,.067,.45,.067,gold)
          p(k.lampBell,metal,u*.762,1.414,-.415,.61,.594,.61,brass,0,PI)
          p(k.garnet,m.glow,u*.762,1.394,-.415,.107,.383,.115,id===65||id===83?ice:fire)
        }
        // Heraldry on the four armoury stands matches the associated relic.
        if(id===83){
          for(let i=0;i<9;i++){
            const a=i*PI/4.5
            p(point,metal,.124*sin(a),.487+.112*cos(a),.809,.047,.101,.031,i%2?gold:brass,0,0,-a)
          }
          p(k.garnet,m.glow,0,.412,.844,.063,.156,.049,fire)
        }else if(id===77){
          p(k.lampBell,metal,0,.385,.809,.587,.882,.286,gold)
          p(point,metal,0,.366,.842,.063,.069,.052,gold)
        }else if(id===71)p(k.garnet,metal,0,.294,.811,.147,.361,.118,gold)
        else p(id===65?k.star:k.sun,metal,0,.491,.811,.203,.175,.146,gold)
        lanterns.push(V(X,t.h+1.76,Z))
      }
    }
    for(const {t,e,dx,dz,model:design} of baysByRoom.get(id)){
      const [model,crest]=design.split('+')
      const angle=Math.atan2(-dx,-dz),X=e.x-dx*1.14,Z=e.z-dz*1.14
      const emit=front(put,X,t.h,Z,angle)
      if(t!==zone.center&&Math.hypot(X-x,Z-z)>r+3.91){
        emit(plane,m.carpet,0,.043,2.64,3.82,3.67,1,cloth,0,-q,0,37)
        for(const s of pair)emit(cube,metal,1.74*s,.052,2.64,.064,.014,3.67,gold,0,0,0,30)
        emit(k.star,metal,0,.068,3.47,.62,.72,.027,gold,0,-q,0,24)
      }
      const p=(g,mat,u,y,v,w,H,d,c,r=0,rx=0,rz=0)=>emit(g,mat,u,y,v,w,H,d,c,r,rx,rz,Math.max(w,H,d)<.32?28:48)
      const box=(u,y,v,w,H,d,c=brass,rz=0)=>p(cube,metal,u,y,v,w,H,d,c,0,0,rz)
      const jewel=(u,y,v,w,H)=>p(k.garnet,m.glow,u,y,v,w,H,w,light)
      // The little oil cups share the inverted bell of the standing lamps.
      const cup=(u,y,v,r,h,c=gold)=>p(k.lampBell,metal,u,y+h,v,r*2.85,h*3.09,r*2.85,c,0,PI)
      const wheel=(u,y,v,r)=>p(k.ratchet,metal,u,y,v,r,r,1.17,brass)
      const circle=(u,y,v,r,c=gold)=>p(rim,metal,u,y,v,r,r,1,c)
      const rod=(u,y,v,r,H,c)=>p(spindle,metal,u,y,v,r,H,r,c)
      Object.assign(layout.block(X,Z,2.65,.79,5.6),{angle,layer:t.h})
      p(k.plinth,m.edge,0,0,0,2.64,.24,.78,iron)
      const sky=e.open==='sky'
      if(sky){
        for(const s of pair){
          p(k.clusteredPier,m.edge,2.35*s,0,-.46,.232,6.23,.24,0x98a5bd)
          for(const y of [.35,1.14,5.94])p(k.abacus,metal,s*2.35,y,-.46,.29,.21,.28,brass)
          p(k.pinnacle,m.edge,s*2.35,6.14,-.46,.36,2.37,.31,iron)
          p(k.garnet,metal,2.35*s,8.42,-.46,.074,.43,.087,gold)
          box(2.35*s,3.51,-.18,.066,4.69,.083,gold)
          cup(s*2.35,3.087,.084,.219,.209)
          jewel(s*2.35,3.24,.084,.118,.459)
        }
        p(k.archivolt,m.edge,0,6.11,-.31,2.35,3.39,.39,silver)
        p(k.giltRib,metal,0,6.11,-.264,2.35,3.38,.076,gold)
        p(k.star,m.glow,0,9.284,-.228,.201,.329,.21,light)
        if(!crest){
          // Twin lancets under an open rose window.
          for(const s of pair){
            p(k.archivolt,metal,s*1.163,6.08,-.35,1.161,1.597,.158,brass)
            p(k.giltRib,metal,s*1.163,6.081,-.31,1.161,1.593,.09,gold)
          }
          box(0,7.122,-.421,.066,2.124,.124,gold)
          circle(0,8.231,-.291,.687)
          p(k.star,metal,0,8.22,-.253,.37,.62,.16,gold)
          jewel(0,7.994,-.12,.125,.413)
        }
      }
      for(const s of pair){
        const u=s*(sky?2.11:2.69)
        const v=sky?-.15:-.32
        const y=sky?6.12:kind==='water'?7.2:kind==='nave'||kind==='crown'?11.27:8.19
        const length=sky?2.47:y-3.49
        box(u,y,v,1.04,.09,.14,gold)
        if(!sky)box(u,y,-.59,.14,.135,.66,brass)
        p(k.pennon,metal,u,y-length,v,.43,length,.49,gold)
        p(k.pennon,m.plain,u,y-length+.14,v+.034,.379,length-.17,.44,cloth)
        p(kind==='crown'?k.crownMark:kind==='works'?k.star:k.moon,metal,u,y-length*.41,v+.073,.236,.269,.14,gold,0,0,kind==='roof'?.71:0)
        p(k.star,metal,u,y-length*.72,v+.079,.108,.18,.15,gold)
        if(!sky){
          for(const h of [y-.456,y-length*.591])box(u,h,v+.063,.684,.049,.073,brass)
          box(u,2.87,-.461,.14,.153,.759,brass)
          cup(u,2.86,-.176,.289,.207,brass)
          p(point,m.glow,u,3.249,-.176,.105,.283,.11,fire)
        }
      }
      const clock=['dial','mirror','sun','moon','star','lens','eclipse'].includes(model)
      const industrial=['roller','coil','gear','tool','chain','weight','fork','pipe','gauge','basin',
        'drums','barrels','flywheel','train','brake','condenser','flask','drop','reeds'].includes(model)
      const tall=['banner','spear','wing','crown','chain','pipe','fork','pendulum','reeds','drop','carillon'].includes(model)
      const top=tall?5.38:4.46
      const face=(x,y,z,r)=>dialFace(parts,p,id,x,y,z,r,id===109?0x0b0c19:0x162347,light,
        [16,44,67,70,110].includes(id),id===109)
      function eclipse(u,y,v,r){
        p(disc,m.glow,u,y,v,r,r,1,id===43?lavender:fire)
        p(disc,m.plain,u+r*.132,y+r*.109,v+.013,r*.939,r*.939,1,0x120f1b)
        p(rim,metal,u,y,v+.037,r*1.075,r*1.075,1,gold)
      }
      function flower(u,y,v,r){
        for(let i=0;i<8;i++){
          const a=PI*i/4
          p(point,metal,u+r*.57*sin(a),y+r*.57*cos(a),v,.213*r,.493*r,.07,i%2?0xa82236:gold,0,0,-a)
        }
        p(point,m.glow,u,y,v+.08,.26*r,.3*r,.08,ruby)
      }
      if(crest){
        const high=kind==='nave'||kind==='crown'
        const y=sky?6.95:kind==='water'?6.86:high?8.92:7.49
        const r=sky?1.19:kind==='water'?1.21:high?2.39:1.67
        const v=sky?-.25:-.377
        if(sky)box(0,8.2,-.39,.089,2.39,.179,brass)
        else for(const s of pair)box(s*r*.625,y,v-.213,.18,.18,.44,iron)
        if(crest==='clock')face(0,y,v,r)
        else if(crest==='eclipse')eclipse(0,y,v,r*.918)
        else{
          p(disc,m.plain,0,y,v,r,r,1,0x131633)
          p(rim,metal,0,y,v+.02,r,r,1,gold)
          if(crest==='wing'){
            for(const s of pair)p(s>0?k.pinion:k.leftPinion,metal,0,y-r*.38,v+.074,r*.45,r*.97,.32,gold,0,0,-s*.41)
          }else if(crest==='seal'){
            for(const s of pair){
              const a=q*.5*s
              for(let i=-6;i<=6;i++)p(link,metal,.091*i*r*s,y+.091*i*r,v+.111+.058*s,.134*r,.121*r,.12,gold,i*q,0,a)
            }
            p(k.escutcheon,metal,0,y-r*.35,v+.243,.36*r,.75*r,.131,gold)
            p(point,m.plain,0,y,v+.261,.169*r,.261*r,.14,cloth)
          }else if(crest==='orbit'){
            for(const s of [-1,0,1])p(rim,metal,0,y,v+.061,.911*r,.377*r,1,gold,0,0,s*PI/3)
            p(k.star,m.glow,0,y,v+.11,.22*r,.31*r,.13,ice)
          }else if(crest==='roses'){
            flower(0,y,v+.089,.69*r)
            for(const s of pair)flower(s*r*.856,y+.38,v+.089,.31*r)
          }else{
            p(k[crest],metal,0,y,v+.062,.683*r,.7*r,.25,gold)
            for(let i=0;i<8;i++)p(k.star,m.glow,.823*r*sin(i*PI/4),y+.823*r*cos(i*PI/4),v+.083,.097,.143,.09,light)
          }
        }
      }
      if(clock){
        // A waist-high stone altar under a freestanding lunette.
        p(k.altar,m.edge,0,.24,0,1.6,1.03,.68,silver)
        p(k.archivolt,m.edge,0,2.73,-.27,1.79,2.68,.35,iron)
        p(k.giltRib,metal,0,2.73,-.24,1.77,2.67,.09,gold)
        for(const s of pair){
          p(k.clusteredPier,m.edge,s*1.79,.24,-.38,.23,2.55,.28,silver)
          box(s*.53,4.34,-.21,1.24,.08,.17,brass,-s*.58)
        }
        // A pendant hangs from the keystone and touches the dial housing.
        rod(0,4.72,-.19,.071,1.12,brass)
        p(k.star,metal,0,4.66,.013,.33,.496,.197,gold)
        jewel(0,4.52,.075,.071,.259)
      }else if(industrial){
        for(const s of pair){
          box(s*1.63,.73,0,.39,1.04,1.23,iron)
          box(s*1.04,.73,.44,2.31,.15,.16,brass,s*.41)
          wheel(s*1.63,.73,.64,.86)
        }
        box(0,1.18,0,4.98,.23,1.28,iron)
        box(0,1.25,.66,4.97,.049,.05,gold)
      }else{
        p(cube,m.plain,0,.76,0,4.79,1.06,1.13,walnut)
        for(const y of [.29,1.24])box(0,y,0,4.98,.13,1.24,brass)
        for(let j=-2;j<=2;j++){
          p(cube,m.plain,j*.9,.77,.58,.83,.71,.07,cloth)
          p(k.escutcheon,metal,j*.9,.71,.66,.115,.26,.05,gold)
        }
      }
      const gantry=['chain','weight','pendulum','bell','cage','lamp','banner','fork','spear','carillon','drop'].includes(model)
      for(const s of pair){
        const u=s*2.17
        if(gantry){
          p(k.clusteredPier,metal,u,1.3,-.26,.14,top-1.3,.17,industrial?iron:brass)
          p(k.pinnacle,metal,u,top,-.26,.21,.72,.22,gold)
          box(u*.81,top-.37,-.27,1.1,.13,.18,brass,s*.81)
        }
        if(clock)p(k.clusteredPier,metal,u,.24,.31,.13,1.06,.18,brass)
        rod(u,1.64,.37,.09,.68,brass)
        cup(u,1.92,.37,.29,.26)
        jewel(u,2.095,.37,.147,.79)
        for(const d of pair)p(point,m.glow,u+d*.152,2.327,.4,.084,.273,.091,light,0,0,-d*.33)
        if(s===1)lanterns.push(V(X+u*cos(angle)-dx*.37,t.h+2.51,Z-u*sin(angle)-dz*.37))
        if(!sky&&s===-1){
          const cx=X+u*cos(angle),cz=Z-u*sin(angle)
          // The small wax lights stand on the front lip, clear of the cabinet.
          box(u,1.283,.581,.654,.107,.383,brass)
          candles(cx-dx*.606,t.h+1.341,cz-dz*.606,3,.106)
        }
      }
      if(gantry)box(0,top,-.26,4.58,.14,.23,gold)
      if(tall&&gantry&&!['banner','carillon','drop'].includes(model)){
        for(const s of pair){
          p(k.pennon,m.plain,s*1.42,1.89,-.36,.59,top-1.89,1,cloth)
          p(model==='fork'?k.star:model==='spear'&&[75,77].includes(id)?k.sun:k.moon,metal,s*1.42,3.74,-.21,.34,.44,.14,gold)
        }
      }
      switch(model){
        case 'folio': case 'bunk': case 'reading': case 'atlas': {
          const reading=model==='reading',bunk=model==='bunk',folio=model==='folio'
          const H=reading?2.94:folio?5.15:4.86
          p(cube,m.plain,0,(H+1.3)/2,-.35,3.81,H-1.3,.17,walnut)
          for(const s of pair){
            p(k.clusteredPier,metal,s*1.839,1.29,-.05,.124,H-1.28,.279,brass)
            p(k.pinnacle,metal,s*1.839,H,-.05,.148,.61,.165,gold)
            if(!bunk)box(s*.978,H+.296,-.29,2.091,.136,.154,brass,-s*.318)
          }
          box(0,H,-.06,4.16,.149,.82,brass)
          if(folio||bunk){
            const books=[0x77213b,0x2f4a64,0x713922,0xa95328,0x345554,0x3c2144]
            const rows=bunk?2:4
            for(let j=0;j<rows;j++){
              const y=1.34+(H-1.34)*j/rows
              box(0,y,.019,3.81,.11,1.05,brass)
              if(bunk){
                p(k.slab,m.plain,0,y+.19,.015,3.55,.26,.927,0xecce98)
                p(k.slab,m.plain,-.44,y+.311,.074,2.63,.091,1.024,cloth)
                p(k.slab,m.plain,1.336,y+.412,.043,.651,.213,.749,0xffefc6)
                for(const s of pair)box(s*1.51,y+.35,.529,.076,.64,.079,walnut)
                box(0,y+.66,.529,3.187,.079,.079,gold)
              }else for(let i=-6;i<=6;i++){
                const h=.53+.049*((id+j*3+i*i)%7),u=i*.263
                p(cube,m.plain,u,y+.063+h*.5,.066,.234,h,.571,books[(id+6+i+3*j+i*i)%6])
                box(u,y+.065+h*.714,.356,.202,.046,.018,gold)
                if(i%3===0)box(u,y+.179,.356,.193,.039,.018,brass)
              }
            }
            if(folio){
              for(const s of pair)box(.906*s,H/2+.663,.382,.078,H-1.3,.073,brass)
              p(k.moon,metal,0,H+.31,-.016,.207,.229,.24,gold)
            }
          }else if(reading){
            for(const s of pair){
              p(k.slab,m.plain,.73*s,2.139,.127,1.521,1.583,.103,0x841c2a,.123*s,-.28)
              p(k.slab,m.plain,.738*s,2.17,.191,1.421,1.439,.078,0xffdb9b,.123*s,-.28)
              for(let i=-3;i<=3;i++){
                const y=2.19+i*.142
                p(cube,m.plain,s*.69,y,.254-(y-2.19)*.291,i%3?1.033:.79,.03,.027,walnut,.123*s,-.28)
              }
              rod(s*1.589,1.81,.14,.149,1,0xd99952)
              rod(s*1.589,2.317,.14,.177,.103,gold)
            }
            box(0,1.387,.408,3.09,.127,.23,gold)
            p(k.star,metal,0,3.237,.038,.271,.341,.18,gold)
          }else{
            p(cube,m.plain,0,3.077,-.186,3.6,3.48,.172,0x162246)
            for(const r of [.421,.969,1.461])p(fillet,metal,0,3.071,-.081,r,r,1,gold)
            for(let i=0;i<18;i++){
              const a=2.4*i+.13*id,r=.19+.069*i
              p(k.star,m.glow,r*sin(a),3.071+r*cos(a),-.065,i%3?.061:.114,i%3?.11:.159,.1,i%3?ice:fire)
            }
            p(k.moon,metal,0,3.07,.033,.337,.34,.27,gold)
          }
          break
        }
        case 'spheres':
          rod(0,2.897,0,.068,3.181,brass)
          for(const y of [1.381,1.673,4.371])rod(0,y,0,.389,.146,gold)
          p(disc,metal,0,3.059,.085,.39,.39,1,brass)
          p(k.sun,m.glow,0,3.059,.111,.351,.37,.24,fire)
          for(const s of [-1,0,1]){
            const angle=s*1.13+id*.21
            p(ring,metal,0,3.059,0,1.411,.767,1,gold,.304*s,.34,angle)
            p(point,m.glow,1.39*cos(angle),3.059+1.39*sin(angle),.057,.11,.13,.111,ice)
          }
          circle(0,3.059,0,1.534)
          for(const d of pair){
            rod(d*1.54,2.193,0,.081,1.794,brass)
            wheel(d*1.54,3.059,.116,.492)
          }
          break
        case 'drums': case 'barrels': {
          const wind=model==='drums'
          for(const s of pair){
            box(1.737*s,2.76,-.24,.274,2.93,.53,iron)
            p(k.pinnacle,metal,1.737*s,4.17,-.24,.205,.868,.222,brass)
          }
          for(const y of [2.016,3.521]){
            p(spindle,metal,0,y,0,.473,3.56,.473,wind?iron:0xc96d39,0,0,q)
            for(const s of pair){
              p(spindle,metal,s*1.42,y,0,.634,.146,.634,gold,0,0,q)
              wheel(1.754*s,y,.234,1.106)
            }
            if(wind){
              for(let j=-9;j<=9;j++)p(spindle,metal,j*.139,y,0,.512,.084,.512,0x89563e,0,0,q)
            }else for(let j=-2;j<=2;j++){
              p(spindle,metal,j*.551,y,0,.533,.131,.523,gold,0,0,q)
              box(j*.551,y,.549,.116,.173,.09,iron)
            }
          }
          break
        }
        case 'flywheel': case 'train': case 'brake': {
          const train=model==='train',steel=id===17||model==='brake'
          const spokes=train?6:8
          for(const j of train?[-1,0,1]:[0]){
            const u=j*1.321,y=train?(j?2.26:3.57):3.018,r=train?(j?.687:1.016):1.648
            const hub=steel?iron:brass
            rod(u,(y+1.31)/2,-.309,.121,y-1.31,hub)
            p(ring,metal,u,y,0,r,r,1.77,hub)
            circle(u,y,.081,r*.863)
            for(let i=0;i<spokes;i++){
              const a=2*PI*i/spokes+j*.177
              box(u+.52*r*sin(a),y+.52*r*cos(a),.019,.099*r,.97*r,.103,steel?silver:brass,-a)
            }
            for(let i=0;i<spokes*3;i++){
              const a=2*PI*i/(spokes*3)
              box(u+r*sin(a),y+r*cos(a),.021,.112*r,.171*r,.152,hub,-a)
            }
            wheel(u,y,.15,r*.863)
            jewel(u,y-.157,.222,.091,.293)
          }
          if(model==='brake'){
            box(1.246,3.893,.306,.246,2.43,.271,gold,-.474)
            box(1.559,4.904,.31,.666,.242,.283,brass)
            circle(.732,2.84,.503,.205)
          }
          break
        }
        case 'chain': case 'weight': case 'pendulum':
          for(let j=-1;j<=1;j++){
            const u=j*1.13,y=2.17+((id+j+3)%3)*.34
            if(model==='pendulum'&&j)continue
            wheel(u,top-.41,.04,1.08)
            rod(u,(top+y)/2,.14,.036,top-y,iron)
            for(let n=0;n<9;n++)p(link,metal,u,y+(top-y-.41)*n/8,.14,.19,(top-y-.41)/10,.18,gold,n*q)
            if(model==='pendulum'){
              p(disc,metal,u,y,.29,.82,.82,1,brass)
              circle(u,y,.32,.79)
              p(k.sun,metal,u,y,.41,.52,.52,.27,gold)
            }else{
              rod(u,y,.17,.32,1.12,model==='weight'?iron:brass)
              for(const s of pair)rod(u,y+s*.47,.17,.35,.11,gold)
            }
          }
          break
        case 'hand': case 'shard': case 'ruler': {
          const broken=model==='shard'
          for(const s of pair){
            rod(s*1.711,2.141,-.22,.108,1.7,brass)
            p(k.pinnacle,metal,s*1.711,2.923,-.22,.177,.758,.17,gold)
          }
          box(0,2.49,-.172,3.548,1.831,.156,iron)
          for(const y of [1.617,3.387])box(0,y,-.091,3.45,.088,.124,gold)
          for(let i=-12;i<=12;i++){
            const H=i%5?.243:.368
            box(i*.131,3.31-H/2,.016,.037,H,.069,i%5?brass:silver)
          }
          if(broken){
            box(-.643,2.5,.082,2.067,.174,.152,brass)
            for(const j of [-1,0,1])p(point,metal,.404+.06*j,2.516+j*.057,.09,.189,.033,.064,silver)
            box(.888,1.901,.158,1.114,.16,.147,brass,.356)
            p(point,metal,1.437,2.113,.156,.336,.2,.143,gold,0,0,.356)
          }else{
            box(0,2.477,.092,3.183,.116,.134,brass)
            for(const d of pair){
              if(id===101&&d>0||id===103&&d<0)continue
              p(point,metal,d*1.43,2.477,.135,.398,.287,.16,gold)
            }
          }
          wheel(-.707,2.491,.246,1.18)
          jewel(-.707,2.316,.344,.12,.317)
          break
        }
        case 'drop':
          for(let i=-2;i<=2;i++){
            const y=1.737+.279*Math.abs(i),u=i*.679
            rod(u,(y+top)/2,0,.071,top-y,silver)
            rod(u,top-.44,0,.186,.877,brass)
            p(k.grilleSpike,metal,u,y+.164,0,1.063,.923,1.055,gold,0,0,PI)
            circle(u,1.507,.111,.181)
          }
          break
        case 'fork':
          if(id===68||id===91){
            rod(0,1.877,0,.196,1.193,iron)
            box(0,2.417,0,2.408,.37,.463,brass)
            for(const s of pair){
              box(s*1.077,3.678,0,.269,2.819,.331,silver)
              box(s*1.077,4.716,0,.382,.251,.43,gold)
              jewel(s*1.077,4.851,0,.137,.427)
            }
            wheel(0,2.47,.231,1.443)
            break
          }
          // fall through to the rack of smaller forks
        case 'spear': case 'needle': case 'tool': {
          const spear=model==='spear',dark=id===83||id===42
          const goldTip=id===75||id===77||id===65||id===71
          box(0,1.35,0,3.7,.14,.49,walnut)
          for(let j=-3;j<=3;j++){
            const u=j*.48,H=top-2.12-Math.abs(j)*.23
            rod(u,1.3+H/2,.09,.047,H,model==='tool'?walnut:brass)
            rod(u,1.55,.09,.079,.47,iron)
            if(model==='tool'){
              if(j%2)box(u,H+1.3,.11,.35,.16,.21,silver,j*.16)
              else{
                box(u,H+1.49,.11,.169,.68,.11,silver)
                for(let i=0;i<5;i++)box(u,H+1.33+i*.092,.166,.161,.029,.022,iron,.37)
              }
            }else if(model==='fork'){
              box(u,H+1.3,.1,.31,.09,.1,gold)
              for(const s of pair)box(u+s*.13,H+1.51,.1,.055,.49,.1,silver)
            }else{
              p(point,metal,u,H+1.49,.09,spear?.127:.046,spear?.49:.712,.076,dark?iron:silver)
              if(spear){
                const crest=id===65?k.star:id===75||id===77?k.sun:id===81||id===63?k.moon:k.grilleSpike
                p(crest,metal,u,H+1.39,.19,.196,.29,.24,goldTip?gold:silver)
                if(id===83)flower(u,H+1.329,.24,.211)
                else if(id===77)p(disc,m.plain,u,H+1.396,.239,.139,.139,1,iron)
                else if(id===71)p(point,m.glow,u,H+1.362,.214,.082,.167,.063,fire)
                if(!j||j%2){
                  p(k.pennon,metal,u+.099,H+.29,.143,.144,.982,.18,gold,0,0,.095)
                  p(k.pennon,m.plain,u+.099,H+.36,.164,.104,.871,.18,id===32?0xad1a36:cloth,0,0,.095)
                }
              }
            }
          }
          box(0,1.93,.22,3.64,.09,.19,gold)
          if(spear){
            if(dx)for(const s of pair){
              p(spindle,metal,0,2.44,.327,.056,3.46,.056,brass,0,0,q+s*.46)
              p(point,metal,s*1.56,3.216,.334,.43,.14,.106,silver,0,0,s*.46)
            }
            for(const j of [-1,0,1]){
              const u=j*1.11
              p(k.escutcheon,metal,u,1.51,.434,.478,1.12,.087,gold)
              p(k.escutcheon,m.plain,u,1.579,.463,.41,1,.086,dark?iron:cloth)
              p(id===65?k.star:goldTip?k.sun:id===107||id===108?k.crownMark:k.moon,metal,u,2.12,.521,.24,.249,.119,gold)
            }
          }
          break
        }
        case 'flask':
          for(let j=-2;j<=2;j++){
            const u=j*.741,H=3.267-.36*Math.abs(j)
            rod(u,1.315+H/2,0,.252,H,0x143957)
            for(const y of [1.47,1.294+H])rod(u,y,0,.303,.12,gold)
            p(spindle,m.glow,u,1.516+H*.338,.213,.127,H*.679,.072,ice)
            for(let n=0;n<9;n++)box(u,1.643+n*H*.093,.302,n%3?.113:.239,.027,.029,gold)
            p(k.lampBell,metal,u,H+1.331,0,.836,1.087,.819,brass)
          }
          break
        case 'condenser':
          for(const s of pair){
            rod(s*1.657,2.869,-.21,.142,3.163,brass)
            wheel(s*1.657,2.67,.097,1.041)
          }
          for(let i=0;i<6;i++){
            const y=1.721+i*.509
            p(spindle,metal,0,y,-.146,.184,3.361,.184,id===90?silver:0x367689,0,0,q)
            for(const s of pair)p(spindle,metal,1.421*s,y,-.146,.228,.174,.218,gold,0,0,q)
            if(id===90&&i%2===1){
              p(spindle,m.edge,0,y+.163,.014,.13,3.384,.123,0xe6fcff,0,0,q)
              for(let j=-4;j<=4;j++)p(k.grilleSpike,m.glow,j*.336,y+.141,.096,.52,.521+.41*cos(i+j),.65,ice,0,0,PI)
            }
          }
          break
        case 'reeds': case 'pipe':
          if(model==='reeds'){
            for(let j=-5;j<=5;j++){
              const H=3.66-Math.abs(j)*.199
              rod(j*.341,1.31+H/2,-.291,.132,H,silver)
              rod(j*.341,1.291+H,-.291,.149,.131,gold)
              box(j*.341,1.134+H,-.149,.115,.194,.037,iron)
            }
            for(const s of pair){
              box(s*1.041,2.181,.218,1.898,.191,.391,brass)
              p(k.pinion,metal,s*1.84,2.187,.11,.21,.533,.28,gold)
            }
          }
          for(let j=-3;j<=3;j++){
            const u=j*.5,H=top-(model==='reeds'?2.379:1.69)-Math.abs(j)*.41
            rod(u,1.31+H/2,0,.196,H,kind==='water'?0x276284:brass)
            for(const y of [1.44,1.2+H])rod(u,y,0,.223,.11,gold)
            box(u,1.58,.2,.16,.16,.04,iron)
          }
          if(kind==='water'){
            p(spindle,metal,0,2.12,.27,.136,3.72,.136,0x276284,0,0,q)
            for(const j of [-1,0,1]){
              wheel(j*1.25,2.12,.473,.97)
              circle(j*1.25,2.12,.533,.332)
            }
          }
          break
        case 'roller':
          for(const s of pair){
            box(1.69*s,2.66,-.22,.23,2.74,.48,iron)
            p(k.pinnacle,metal,1.69*s,4,-.22,.23,.79,.23,brass)
          }
          for(let j=0;j<3;j++){
            const y=1.83+.91*j
            p(spindle,metal,0,y,0,.411,3.34,.411,j===1?0xec9966:brass,0,0,q)
            for(const s of pair){
              p(spindle,metal,1.37*s,y,0,.426,.146,.426,gold,0,0,q)
              wheel(1.68*s,y,.383,1.054)
              rod(1.68*s,y,.521,.07,.159,iron)
            }
          }
          box(0,2.294,.317,1.41,.067,.847,0xe5894c)
          break
        case 'gauge': {
          for(const j of [-1,0,1]){
            const u=j*1.18,y=j?3.44:4.19,r=j?.53:.748
            rod(u,(1.3+y)/2,-.19,.151,y-1.3,iron)
            p(spindle,m.glow,u,(1.33+y-r)/2,.053,.072,y-r-1.33,.072,ice)
            for(let n=0;n<7;n++)box(u-.14,1.54+n*.191,.106,n%3?.143:.256,.038,.063,gold)
            p(disc,m.plain,u,y,.11,r,r,1,0xfce5b2)
            circle(u,y,.122,r)
            for(let n=-4;n<=4;n++)box(u+r*.79*sin(n*.56),y+r*.79*cos(n*.56),.15,.037,.126,.034,iron,-n*.56)
            const a=(id%4-1)*.47+j*.83
            box(u+.29*r*sin(a),y+.29*r*cos(a),.198,.051,r*.78,.061,iron,-a)
            p(point,metal,u,y,.24,.098,.098,.083,brass)
            wheel(u,1.83,.223,.66)
          }
          break
        }
        case 'basin':
          for(const s of pair){
            rod(s*1.5,2.86,-.26,.131,3.17,0x246383)
            for(const y of [1.57,3.61,4.39])rod(s*1.5,y,-.26,.184,.17,gold)
            wheel(s*1.5,2.73,.11,1.12)
          }
          p(spindle,metal,0,4.38,-.26,.143,3.1,.143,0x246383,0,0,q)
          p(k.basin,metal,0,1.32,.021,1.247,.851,.581,brass)
          p(disc,m.tide,0,2.063,.021,1.39,.677,1,ice,0,-q)
          for(let j=-1;j<=1;j++){
            const u=j*.712,y=3.89-Math.abs(j)*.63
            rod(u,(4.39+y)/2,-.26,.096,4.39-y,gold)
            p(k.lampBell,metal,u,y-.19,-.236,.72,.78,.71,brass)
            p(spindle,m.glow,u,(y+1.91)/2,-.211,.03,y-2.11,.037,ice)
            p(k.dialRim,m.glow,u,2.07,-.21,.228,.201,.068,ice,0,-q)
          }
          break
        case 'flames':
          for(let i=0;i<3;i++){
            const y=1.39+i*.847,v=.414-i*.394
            box(0,y,v,3.84-i*.627,.174,.431,brass)
            if(i)for(const s of pair)box((1.743-i*.31)*s,y-.419,v+.203,.101,.941,.168,gold)
            for(let j=i-3;j<=3-i;j++){
              const u=j*.547,H=.299+(j*j+i)%3*.078
              cup(u,y+.078,v,.184,.129)
              p(spindle,m.plain,u,y+.187+H/2,v,.087,H,.087,0xffdea7)
              p(point,m.glow,u,y+.308+H,v,.097,.221,.091,fire)
            }
          }
          break
        case 'carillon':
          for(let j=-2;j<=2;j++){
            const u=j*.777,y=1.866+Math.abs(j)*.831,r=j?.893:1.493
            rod(u,(top+y)/2,-.17,.051,top-y,gold)
            p(k.lampBell,metal,u,y,-.129,r,3*r,r,brass)
            circle(u,y+r,-.071,r*.131)
            rod(u,y-.079,-.097,.103,.26,iron)
            p(point,m.glow,u,y-.164,-.109,.131,.141,.131,fire)
          }
          break
        case 'bell': case 'lamp': case 'cage':
          for(let j=-1;j<=1;j++){
            const u=j*1.23,y=2.44+Math.abs(j)*.49
            rod(u,(top+y)/2,0,.052,top-y,gold)
            if(model==='bell'){
              p(k.lampBell,metal,u,y-.38,0,1.48,3.43,1.48,brass)
              jewel(u,y-.73,0,.12,.53)
            }else{
              for(const v of [y-1,y+1])rod(u,v,0,.51,.14,gold)
              for(let n=0;n<8;n++)rod(u+.46*sin(n*PI/4),y,.46*cos(n*PI/4),.036,2,brass)
              if(model==='lamp')jewel(u,y-.81,0,.33,1.62)
              else{
                rod(u,y-.46,0,.037,.881,gold)
                p(k.garnet,metal,u,y-.077,0,.114,.341,.135,gold)
                for(const s of pair)p(s>0?k.pinion:k.leftPinion,metal,u,y,0,.299,.556,.37,silver)
              }
            }
          }
          break
        case 'chest': case 'banner':
          for(let j=-1;j<=1;j++){
            const u=j*1.24
            if(model==='banner'){
              p(k.pennon,m.plain,u,1.67,.04,.55,3.6,1,j?cloth:0x88172d)
              p(k.star,metal,u,3.62,.21,.36,.65,.23,gold)
            }else{
              p(cube,m.plain,u,2.78,0,1.17,2.93,.86,walnut)
              for(const y of [1.36,2.22,3.15,4.17])box(u,y,0,1.19,.112,.96,brass)
              for(const y of [1.79,2.68,3.66]){
                p(cube,m.plain,u,y,.44,1.071,.749,.062,cloth)
                for(const s of pair)box(u+s*.476,y,.491,.08,.746,.069,brass)
                p(k.escutcheon,metal,u,y-.17,.528,.172,.411,.116,gold)
                circle(u,y,.577,.128)
              }
            }
          }
          break
        case 'coil': case 'gear':
          for(const j of [-1,0,1]){
            const u=j*1.17,y=j?2.22:3.06
            wheel(u,y,0,j?1.49:2.18)
            for(let n=0;n<(model==='coil'?5:1);n++)circle(u,y,.13,(j?.5:.79)-n*.093)
            rod(u,(y+1.3)/2,-.26,.068,y-1.3,iron)
            jewel(u,y-.18,.19,.11,.36)
          }
          break
        case 'wing': case 'vane': case 'crown': {
          const vane=model==='vane',crown=model==='crown'
          rod(0,(top+1.3)/2,0,.091,top-1.3,gold)
          if(vane){
            box(0,3.93,0,3.44,.089,.19,gold)
            p(point,metal,1.62,3.93,.09,.51,.25,.123,gold)
          }
          for(const s of pair){
            if(vane){
              box(-1.51,3.93+s*.181,.07,.764,.242,.136,brass,-s*.51)
              p(k.pennon,m.plain,s*1.33,2.23,.03,.366,1.68,.31,cloth)
              p(k.moon,metal,s*1.33,3.18,.17,.229,.234,.168,gold)
            }else for(let j=0;j<4;j++){
              const shade=id===39||id===42?iron:id===32?0xd38046:silver
              const a=-s*(.52+j*.296),h=(crown?1.89:2.73)-j*.247
              p(s>0?k.pinion:k.leftPinion,metal,s*.116,2.77-j*.151,.035+j*.049,.238,h,.166,j%2?brass:shade,0,0,a)
              p(s>0?k.rachis:k.leftRachis,metal,s*.116,2.77-j*.151,.096+j*.049,.228,h,.113,gold,0,0,a)
            }
          }
          if(crown){
            if(id===110)for(let i=-2;i<=2;i++)p(point,m.glow,i*.61,4.82-Math.abs(i)*.32,.243,.13,.272,.104,ruby)
            box(0,3.29,.237,2.89,.187,.19,brass)
            for(let j=-2;j<=2;j++)p(k.pinnacle,metal,j*.61,3.31,.233,.274,1.64-Math.abs(j)*.32,.27,gold)
          }
          circle(0,2.65,.292,.723)
          p(k.sun,metal,0,2.65,.33,.541,.541,.24,gold)
          jewel(0,2.38,.41,.168,.593)
          break
        }
        default:{
          box(0,1.39,-.24,2.63,.2,.51,brass)
          if(model==='dial'){
            face(0,2.87,0,1.48)
            break
          }
          if(model==='eclipse'){
            eclipse(0,2.87,.026,1.346)
            break
          }
          p(disc,model==='mirror'?m.glass:m.plain,0,2.87,-.17,1.48,1.48,1,model==='mirror'?silver:cloth)
          circle(0,2.87,0,1.46)
          circle(0,2.87,0,1.19)
          for(let j=0;j<12;j++){
            const a=j*PI/6
            box(1.31*sin(a),2.87+1.31*cos(a),.04,.059,.219,.068,gold,-a)
          }
          if(model==='mirror'&&id===106)for(const s of pair)face(s*1.53,3.36,.263,.557)
          if(model==='lens'){
            rod(0,2.31,.21,.073,2,gold)
            p(drum,metal,0,3.22,.25,.27,2.98,.27,brass,0,0,1.16)
            p(drum,metal,-1.24,3.76,.25,.36,.34,.36,gold,0,0,1.16)
          }else if(model!=='mirror')p(k[model],metal,0,2.87,.14,.94,1.05,.28,id===102?0xcf6330:gold)
        }
      }
    }
  }
}
