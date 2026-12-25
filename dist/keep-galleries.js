import * as T from './vendor/three.js'
import {PI,sin,cos,V} from './geometry.js'
import {front} from './outer-gate.js'

import {centrePiece,casting} from './keep-collection.js'

// Each entry lists the focal piece, bench supplies, livery, then the four
// elevations in compass order N E S W. A final direction places the focal
// piece against that wall. Otherwise it stands on the open floor.
const wine=0x891931,jade=0x0b584e,blue=0x193a72,plum=0x632046
export const commissions=[
  ['armillary','scroll',wine,'atlas library pikes writing'], // 0 柱列门厅
  ['liftDial','chain',plum,'chains key banner gear'], // 1 升降井前
  ['royalTomb','urn',plum,'censer urns armour writing','N'], // 2 王族墓穴南门
  ['throne','helm',jade,'armour shield pikes gear'], // 3 王座厅
  ['suspended','chain',wine,'chains library gear writing'], // 4 西链座
  ['tilted','chain',jade,'lantern chains key bottles'], // 5 东链座
  ['well','scroll',blue,'lantern atlas votive chains','N'], // 6 井后回廊
  ['portcullis','chain',wine,'lock gear banner winch'], // 7 落闸室
  ['gateTower','helm',jade,'atlas bed gear pikes'], // 8 回程闸楼
  ['stairGlobe','scroll',blue,'library atlas lantern bottles'], // 9 西阶入口
  ['drum','chain',wine,'winch gear chains tools'], // 10 绞盘房
  ['oilMoon','oil',jade,'bottles casks chains urns','N'], // 11 润索油库
  ['keyGlobe','tools',plum,'lock key library tools'], // 12 锁匠暗室
  ['wireMoon','chain',blue,'chains chart winch gear'], // 13 钢缆甬道
  ['brace','helm',wine,'tools writing pikes atlas','W'], // 14 受力墙趾
  ['windShear','chain',jade,'chart pikes bed vane'], // 15 风剪台
  ['axeShield','helm',blue,'armour banner pikes tools'], // 16 碎甲扶壁
  ['royalFlag','helm',wine,'scope shield pikes chart'], // 17 王旗瞭台
  ['eaves','tools',jade,'pikes vane atlas tools'], // 18 碎石檐
  ['shard','tools',wine,'blades tools gear pikes'], // 19 断刃斜廊
  ['windOrgan','scroll',plum,'organ chimes lantern pikes','N'], // 20 听风楼
  ['needle','blades',blue,'vane chart library winch'], // 21 银针飞廊
  ['wellGlobe','helm',jade,'atlas shield writing gear'], // 22 井西看台
  ['jib','tools',wine,'chains winch gear chart'], // 23 东链悬臂
  ['boom','tools',blue,'library atlas bed gear'], // 24 悬臂机座
  ['cords','chain',jade,'winch chains pikes chart'], // 25 垂绳阁
  ['catapult','blades',wine,'shield bolts blades chart'], // 26 南侧投石口
  ['raven','scroll',plum,'library scope pikes atlas'], // 27 鸦巢顶室
  ['crownWeight','chain',wine,'chains shield chart gear'], // 28 配重房
  ['crownWheel','oil',jade,'gear library winch tools'], // 29 导轮座
  ['haulBridge','tools',blue,'winch rope chains atlas'], // 30 拖索桥
  ['reeds','tools',wine,'organ chimes bed library'], // 31 簧片房
  ['ranks','blades',jade,'armour pikes shield blades'], // 32 空甲列阵
  ['arbalest','tools',plum,'bolts chart blades winch'], // 33 弩机暗室
  ['brokenGear','blades',wine,'gear tools blades organ','N'], // 34 断齿斗室
  ['caisson','oil',blue,'lantern bottles chains library'], // 35 西侧沉箱
  ['bridgehead','helm',jade,'winch rope shield chart'], // 36 索桥桥头
  ['riftGate','chain',blue,'chains writing lantern gear'], // 37 断层吊桥
  ['gazebo','helm',plum,'vane scope pikes atlas'], // 38 北风亭
  ['southBridge','blades',blue,'rope winch pikes atlas'], // 39 断层南桥
  ['ratchet','chain',wine,'gear tools winch chart','N'], // 40 棘轮斜台
  ['vow','helm',jade,'pikes blades armour library'], // 41 受誓门
  ['solarCourt','blades',wine,'shield atlas armour writing'], // 42 北廷
  ['cloak','scroll',plum,'mantle library bed writing','N'], // 43 披风座
  ['blackPool','urn',jade,'pipes bottles lantern library'], // 44 黑水池畔
  ['effigy','helm',blue,'armour mask shield writing','N'], // 45 风化人像
  ['roll','scroll',wine,'library writing pikes votive','N'], // 46 阵亡名册
  ['feast','goblet',blue,'pikes goblets bench blades'], // 47 断矛长席
  ['floatingCrown','goblet',plum,'censer bottles library lantern','N'], // 48 空王冠
  ['boneFlag','urn',wine,'urns pikes armour atlas','N'], // 49 白骨旗楼
  ['guard','helm',wine,'armour chart pikes shield','N'], // 50 铁卫校场
  ['scythe','blades',jade,'blades tools pikes mask'], // 51 飞镰门
  ['arsenal','helm',blue,'blades bolts shield armour','N'], // 52 旧时兵器库
  ['judgement','scroll',plum,'library writing pikes urns','N'], // 53 审判石台
  ['balance','goblet',wine,'writing goblets library atlas','N'], // 54 西判席
  ['silverFace','candles',plum,'mask bottles bed lantern','N'], // 55 银面龛
  ['keepModel','blades',jade,'pikes atlas shield tools'], // 56 北廷外垒
  ['turret','blades',wine,'shield library pikes gear'], // 57 东外垒
  ['cherubs','candles',plum,'urns chart pikes votive','N'], // 58 石棺侧门
  ['nail','tools',blue,'pikes lock tools library'], // 59 藏钉房
  ['catafalque','chain',jade,'mantle bed chains writing','N'], // 60 推柩廊
  ['sealPress','tools',plum,'tools ingots chains urns'], // 61 封铅间
  ['waxMoon','candles',wine,'votive lantern urns bottles'], // 62 遗蜡房
  ['dragons','tools',blue,'tablet atlas tools mask'], // 63 石刻堂
  ['lavabo','tools',jade,'pipes bottles tools casks','N'], // 64 洗石槽
  ['incline','urn',plum,'armour winch chains rope'], // 65 运柩坡道
  ['axle','chain',wine,'tools gear winch casks'], // 66 断轴间
  ['hearse','helm',blue,'mantle chains urns cart','E'], // 67 葬车栈
  ['amphora','tools',jade,'plates bottles ingots tools','N'], // 68 镀银台
  ['capsized','oil',blue,'oars pipes bed casks'], // 69 覆舟窟
  ['cascade','chain',jade,'pipes chains valve lantern','N'], // 70 导流槽
  ['spillway','oil',jade,'pipes valve lock chains','N'], // 71 井底泄洪口
  ['capstan','oil',blue,'winch chains casks rope'], // 72 暗渠
  ['fracture','tools',jade,'valve pipes tools gear'], // 73 断水舌
  ['picks','oil',blue,'pikes tools bottles valve','W'], // 74 冰镐仓
  ['salt','urn',plum,'pipes urns bottles ingots'], // 75 盐沉池
  ['grille','helm',blue,'armour pipes chains valve','N'], // 76 铁栅长河
  ['turbine','blades',jade,'valve pikes armour winch','W'], // 77 外泄水门
  ['ribs','tools',wine,'oars rope tools casks'], // 78 残船棚
  ['quay','chain',jade,'winch chains pikes oars'], // 79 悬索码头
  ['lamps','oil',plum,'lantern bottles votive censer'], // 80 倒悬灯洞
  ['valves','chain',jade,'pipes valve bed casks'], // 81 双阀井
  ['hiddenKey','oil',blue,'pipes tablet key lantern'], // 82 井后暗道
  ['sentry','scroll',plum,'armour oars pikes writing','N'], // 83 守陵桥头
  ['stoneChest','blades',jade,'blades urns winch votive','N'], // 84 石函门廊
  ['ferry','goblet',plum,'oars goblets writing lantern'], // 85 渡船人石室
  ['upwelling','oil',blue,'pipes mask lantern bottles'], // 86 逆潮池
  ['vigil','candles',plum,'votive armour lantern writing'], // 87 守陵道
  ['seal','chain',wine,'tablet chains bed votive','N'], // 88 南封石
  ['wings','candles',jade,'armour mantle blades votive','N'], // 89 墓园门廊
  ['epitaph','scroll',blue,'tablet writing tablet library','E'], // 90 墓志长墙
  ['codex','urn',plum,'urns library writing library','N'], // 91 记名堂
  ['cot','scroll',wine,'library writing pikes casks','E'], // 92 守夜人石床
  ['scribe','tools',jade,'tools tablet writing library','N'], // 93 铭刻院
  ['ruins','urn',plum,'rubble rubble tools rubble'], // 94 弃碑堆场
  ['railCart','urn',wine,'urns gear winch cart'], // 95 铁轮滑道
  ['ossuary','urn',blue,'urns armour censer lantern'], // 96 东骨塔
  ['fallen','urn',plum,'votive blades shield blades','N'], // 97 断剑墓道
  ['pair','urn',jade,'urns censer mantle votive','N'], // 98 双棺台
  ['beacon','urn',blue,'chimes votive lantern urns','N'], // 99 提灯龛
  ['westThrone','urn',jade,'pikes armour urns shield','E'], // 100 西守陵座
  ['bells','scroll',wine,'chimes writing tablet lantern'], // 101 引魂梯
  ['crowBridge','scroll',blue,'mantle library votive urns','N'], // 102 寒鸦陵桥
  ['vortex','candles',wine,'blades votive pikes censer'], // 103 殉剑井
  ['eastThrone','chain',wine,'shield cart library armour','N'], // 104 东守陵座
  ['lion','urn',jade,'mask stoneLion urns stoneLion','N'], // 105 石狮甬道
  ['waxCrown','candles',blue,'censer votive mantle lantern','N'], // 106 白蜡祭台
  ['graveGoods','goblet',plum,'urns cart goblets writing'], // 107 陪葬室
  ['bowed','helm',plum,'armour mask mantle urns','N'], // 108 垂首列像
]

const gold=0xf4bc67,brass=0x9b592e,silver=0xb6cadd,ink=0x252636,oak=0x6f3621,wax=0xffe7b1
const sides=[-1,1],q=PI/2
const fire=new T.Color(6,1.74,.22),aqua=new T.Color(.1,2.24,2.73)
const aisles={
  7:'chainDrum',8:'trestle',9:'writing chart',10:'chainDrum winch',11:'casks bottles',12:'anvil lock',
  13:'chainDrum',14:'anvil',15:'vane',16:'trestle armour',17:'standard shield',18:'rubble staves',
  19:'trestle rubble',20:'organ chimes',21:'vane',23:'chainDrum',24:'tools',25:'staves',
  26:'bolts trestle',27:'writing scope',28:'chainDrum gear',29:'tools gear',30:'rope',31:'chimes writing',
  32:'sentinel sentinel',33:'bolts trestle',34:'anvil gear',35:'casks',36:'chainDrum',
  38:'standard scope',39:'staves rope',40:'chainDrum gear',41:'pikes',43:'mantle prayer',44:'pipes',
  45:'rubble mask',
  46:'writing prayer',47:'bench goblets',48:'prayer votive',49:'pikes urns',50:'sentinel sentinel',
  51:'trestle blades',52:'armour blades',53:'writing sentinel',54:'prayer writing',55:'prayer mask',
  56:'trestle shield',57:'pikes',58:'bier urns',59:'anvil',60:'bier cart',61:'ingots anvil',
  62:'prayer votive',63:'tablet mask',64:'staves',65:'chainDrum bier',66:'anvil',
  67:'cart bier',68:'anvil plates',69:'oars casks',70:'pipes',71:'valve',72:'rope chainDrum',
  73:'rubble tools',74:'trestle casks',75:'casks bottles',76:'chains',77:'chainDrum valve',78:'rope staves',
  79:'oars rope',80:'lantern votive',81:'valve pipes',82:'lantern',83:'sentinel pikes',84:'bier blades',
  85:'oars goblets',86:'pipes',87:'sentinel sentinel',
  88:'stoneBier stoneBier stoneBier',89:'votive sentinel',90:'writing tablet',91:'writing writing',92:'bench writing',
  93:'bench anvil',94:'rubble rubble',95:'cart chainDrum',96:'urns bier',97:'blades prayer',
  98:'bier urns',99:'prayer lantern',100:'sentinel sentinel',101:'chimes',102:'votive prayer',
  103:'blades votive',104:'sentinel sentinel',105:'stoneLion stoneLion',106:'prayer votive',
  107:'goblets bier',108:'sentinel sentinel'
}
const celestial=new Set([0,1,4,5,6,9,12,13,15,17,20,21,22,27,31,38,42,44,48,53,54,62,68,96,103])
const workshops=new Set([7,8,10,11,14,18,23,24,25,26,28,29,30,33,34,35,36,39,40,52,59,60,61,64,65,66,67,94,95])
const armoury=new Set(['blades','armour','pikes','bolts','shield'])
const transmission=new Set(['gear','winch','valve','chains','rope','pipes','lock','key'])
// Neighbouring bays form pairs such as a shield wall with plate armour,
// a wall chart with the draftsman's table, or a berth with a bedside lamp.
const companions={
  atlas:'writing',library:'writing',chart:'bench',scope:'atlas',vane:'chart',
  pikes:'shield',shield:'armour',armour:'blades',blades:'pikes',bolts:'tools',
  key:'lock',lock:'key',valve:'pipes',pipes:'valve',chains:'winch',rope:'tools',
  winch:'rope',bottles:'casks',casks:'bottles',gear:'chainDrum',bed:'lantern',
  goblets:'plates',writing:'tablet',oars:'rope',cart:'urns',urns:'votive',
  tablet:'writing',censer:'votive',mask:'mantle',votive:'censer',rubble:'rubble',
  chimes:'organ',organ:'chimes',mantle:'mask',tools:'anvil'
}
const furnishings={chain:'chainDrum',urn:'bier',oil:'staves',tools:'anvil',blades:'trestle',candles:'prayer'}

// The keep already has galleries, lift chains, bridge leaves and village-sized
// workshops. Use the intersections of four slabs and the solid sides of bays.
// The two centre lines of every slab are reserved for the walk graph.
export function galleries({layout,put,kit:k,m,cube,drum,disc,plane,lanterns,hull,flame,overhead}){
  const ring=new T.TorusGeometry(1,.029,4,28)
  const prism=new T.OctahedronGeometry(),globe=new T.SphereGeometry(1,12,9)
  const cast=casting()
  const loop=new T.TorusGeometry(1,.119,4,10)
  // A single instanced pass softens the join to the reflective stone.
  const shadow=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){
        p=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      void main(){
        gl_FragColor=vec4(.005,.003,.011,.69*(1.-smoothstep(.28,1.,length(p))));
      }`
  })
  const occupied=new Map(),edges=new Map(),dressed=new Map()
  for(const b of layout.blocks){
    if(!occupied.has(b.layer))occupied.set(b.layer,[])
    occupied.get(b.layer).push(b)
  }
  for(const e of layout.walls){
    if(e.port||e.stair)continue
    for(const t of [e.cell,e.other]){
      if(!t||t.step)continue
      const a=e.angle+(e.cell===t?PI:0)
      const side=Math.round(8-a/q)%4
      if((t.mirror||t.bolt)&&side===2)continue
      // Leave the avenue rose and all three sightlines through the shaft open.
      if(!t.id&&side===2&&Math.abs(t.i)<=2)continue
      if(t.j===6&&(t.id===22&&side===1||t.id===23&&side===3||t.id===71&&side===3))continue
      if(!edges.has(t.id))edges.set(t.id,[])
      edges.get(t.id).push({x:e.x+sin(a)*1.56,z:e.z+cos(a)*1.56,a,t,side,open:e.open==='sky'})
    }
  }
  for(const zone of layout.zones.values()){
    const {id,h,cells}=zone
    const [theme,stock,color,facades,anchor]=commissions[id]
    const elevations=facades.split(' ')
    const lamp=zone.kind==='drain'||zone.kind==='tomb'||[4,6,22,35,37,38,39,44].includes(id)?aqua:fire
    const trigger=layout.survey.devices.find(g=>g.id===id)?.trigger
    const valid=t=>!t.step&&t!==trigger&&!t.sides.some(e=>e.gate||e.port)
    const bays=new Set(cells.filter(valid).map(t=>t.i+t.j*256))
    const corners=[]
    for(const t of cells){
      if(overhead.has(t)||![0,1,256,257].every(n=>bays.has(t.i+t.j*256+n)))continue
      const x=t.x+3.8,z=t.z-3.8,u=zone.x-x,v=zone.z-z
      const a=Math.abs(u)>Math.abs(v)+.01?Math.sign(u)*q:v>0?0:PI
      corners.push({x,z,a,t})
    }
    const busy=occupied.get(h)||[]
    // The bottoms of the two suspended weights travel through this volume.
    // They do not have permanent collision boxes in keep-heart.
    if(id===28)for(const s of sides)busy.push({x:zone.x+11.4*s,z:zone.z-11.4,rx:3.4,rz:3.4})
    const used=[],fitsByPool=new WeakMap()
    // The piers and wall openings stay fixed while we dress this room.
    // Share their clearance tests, but keep the original candidate order for ties.
    function choose(pool,w,d,side,target){
      let variants=fitsByPool.get(pool)
      if(!variants)fitsByPool.set(pool,variants=new Map())
      const key=w+':'+d+':'+(side??'')
      let fits=variants.get(key)
      if(!fits){
        fits=[]
        for(const site of pool){
          const {x,z,a,t}=site
          if(!valid(t)||side!=null&&side!==site.side)continue
          if(id>6&&t===zone.center&&pool===walls)continue
          const horizontal=Math.abs(sin(a))>.5
          const rx=horizontal?d:w,rz=horizontal?w:d
          if(busy.some(b=>Math.abs(x-b.x)<rx+Math.max(b.rx,b.rz)+.2&&Math.abs(z-b.z)<rz+Math.max(b.rx,b.rz)+.2))continue
          fits.push({site,gap:32,checked:0})
        }
        variants.set(key,fits)
      }
      let best,score=-Infinity
      // Stage freestanding pieces in the first two bays ahead of the visitor.
      // Preserve the shaft, bridge and tower lookouts on their own axes.
      const lead=!used.length&&pool===corners&&id>6&&Math.abs(layout.survey.views[id]?.[0]||0)<.32
        ?trigger?14:7:0
      for(const fit of fits){
        const {site}=fit,{x,z,a}=site
        // Seats already selected never move. Only newer ones can reduce the gap.
        while(fit.checked<used.length&&fit.gap>=7){
          const p=used[fit.checked++]
          fit.gap=Math.min(fit.gap,Math.hypot(x-p.x,z-p.z))
        }
        const gap=fit.gap
        if(gap<7)continue
        const dx=zone.x-x,dz=zone.z-z
        let value=target?-Math.hypot(x-target.x,z-target.z):gap-Math.hypot(dx,dz-lead)*.22
        if(!used.length&&side!=null)value+=9*(dx*sin(a)+dz*cos(a))/Math.hypot(dx,dz)
        if(value>score){best=site;score=value}
      }
      if(best)used.push(best)
      return best
    }
    const walls=edges.get(id)||[]
    const scale=id<7?1:anchor?1.15:cells.length>=85?1.29:1.17
    const niche=anchor&&choose(walls,2.23*scale,.95*scale,'NESW'.indexOf(anchor))
    const main=niche||choose(corners,2.23*scale,1.24*scale)||choose(walls,2.23*scale,.95*scale)
    if(!main)throw Error('No clearance for keep display '+id)
    display(main,theme,true,scale)
    // Add a matching bay on either side of long, otherwise bare elevations.
    // Open courts and the lift galleries intentionally have missing walls.
    for(let j=0;j<4;j++){
      const count=walls.filter(p=>p.side===j).length
      for(let n=0;n<Math.min(4,Math.ceil(count/4));n++){
        // Corner buttresses leave just over three metres for the cabinets
        // beside the central shaft. Fit the entire piece between the piers.
        let site=choose(walls,2.24,.93,j)
        const scale=site?1:.68
        if(!site&&!n)site=choose(walls,2.24*scale,.93*scale,j)
        if(!site)break
        const pair=id===99&&j===1?'bed':companions[elevations[j]]||'cabinet'
        display(site,[elevations[j],pair,elevations[(j+2)%4],'standard'][n],false,scale,n===0)
      }
    }
    const ranks=aisles[id]?.split(' ')
    const axis=id===58?PI:id===90||anchor==='W'?q:anchor==='E'?-q:0
    // Leave the chain well and the long views across the chasm unobstructed.
    const spacing=id<=6||id===22||id===37||id===42?18:11
    for(let i=0;i<Math.floor(cells.length/spacing);i++){
      // Paired ranks face across the aisle. A pier can displace a stand
      // along the row, but never into the walking lane or onto a stair.
      const rank=ranks?.[i>>1]
      if(rank){
        const s=i%2?1:-1,u=cos(axis),v=sin(axis)
        const tomb=rank==='stoneBier'
        const breadth=s*(tomb?11.4:anchor&&i<2?3.8:11.4),depth=tomb?11.4-15.2*(i>>1):i<2?11.4:19
        const line=corners.filter(p=>{
          const dx=p.x-zone.x,dz=p.z-zone.z
          const across=(u*dx-v*dz)*s
          return across>0&&(tomb?across<20:across<12&&-v*dx-u*dz>0)
        }).map(p=>({...p,a:tomb?axis:axis-s*q}))
        const position=choose(line,2.24,.93,null,{x:zone.x+u*breadth-v*depth,z:zone.z-v*breadth-u*depth})
        if(position){display(position,rank);continue}
      }
      const site=choose(corners,2.24,.93)
      if(!site)break
      const tools=furnishings[stock]||'bench'
      const side=(i>>1)%4
      display(site,i%2?elevations[side]:i%4?companions[elevations[side]]||'bench':tools)
    }

    function display({x,z,a,side,open,t},model,principal=false,scale=1,featured=false){
      if(side!=null)dressed.set(t,(dressed.get(t)||0)|1<<side)
      const top=principal?(id===4||id===5?7.85:anchor?6.78:6.08):featured?(open?5.65:7.2):
        model==='stoneBier'?1.49:model==='bench'?2.74:4.65
      const block=layout.block(x,z,(principal?2.23:2.24)*scale,(principal?(side==null?1.24:.95):.93)*scale,top*scale)
      Object.assign(block,{layer:h,angle:a,gallery:id,principal,model,side})
      const emit=front(put,x,h,z,a)
      const range=principal?Math.max(53,Math.hypot(x-zone.x,z-zone.z)+10):32
      const p=(g,mat,u,y,v,w,H,d,c,r=0,rx=0,rz=0)=>
        emit(g,mat,u*scale,y*scale,v*scale,w*scale,H*scale,d*scale,c,r,rx,rz,Math.max(w,H,d)<.34?18:range)
      const bar=(u,y,v,w,H,d,c=gold,rz=0)=>p(cube,c===oak||c===ink||c===color||c===wax?m.plain:m.bronze,u,y,v,w,H,d,c,0,0,rz)
      const gem=(u,y,v,r,H,c=lamp)=>p(prism,m.glow,u,y+H/2,v,r,H/2,r,c)
      const hoop=(u,y,v,r,c=gold,rX=0)=>p(ring,m.bronze,u,y,v,r,r,2.1,c,0,rX)
      const coin=(u,y,v,r,c)=>p(disc,c===0x151624||c===ink?m.plain:m.bronze,u,y,v,r,r,1,c)
      function candle(u,y,v,H){
        p(drum,m.plain,u,y+H/2,v,.054,H,.054,wax)
        p(flame,m.flame,u,y+H+.086,v,.052,.117,.052,0xff8b31)
      }
      function chain(u,y,v,n){
        for(let i=0;i<n;i++)p(loop,m.bronze,u,y+i*.36,v,.15,.235,.22,i%2?brass:gold,i%2?q:0)
      }
      function pennant(u,y,w,H,c=color,v=-.42){
        bar(u,y+H,v,w*2+.24,.082,.11)
        p(k.pennon,m.bronze,u,y,v,w,H,.54,gold)
        p(k.pennon,m.plain,u,y+.11,v+.036,w-.055,H-.12,.54,c)
        p(k.moon,m.bronze,u,y+H*.61,v+.103,w*.63,w*.63,.26,gold,0,0,.74)
        p(k.star,m.bronze,u,y+H*.36,v+.103,.11,.19,.3,silver)
      }
      function blade(u,y,v,H){
        bar(u,y+.29,v,.086,.58,.091,oak)
        bar(u,y+.58,v,.49,.097,.15)
        p(k.brokenBlade,m.bronze,u,y+.59,v,.7,H,.14,silver)
        p(k.bladeTip,m.bronze,u,y+.59,v,.7,H,.14,gold)
        gem(u,y,v+.06,.084,.18)
      }
      function helm(u,y,v,r){
        p(k.helm,m.bronze,u,y+.77*r,v,r,r,r,silver)
        p(k.cheek,m.bronze,u,y,v,r,r,r,ink)
        p(k.visorLip,m.bronze,u,y,v,r,r,r,gold)
        p(k.visorSlit,m.glow,u,y+.706*r,v+.099*r,r,r,r,lamp)
        p(k.crest,m.plain,u,y+1.83*r,v,r,1.32*r,r,color,q)
      }
      function shield(u,y,v,r){
        p(k.escutcheon,m.bronze,u,y-r*1.2,v,r,r*2.4,.13,gold)
        p(k.escutcheon,m.plain,u,y-r*1.08,v+.04,r*.89,r*2.21,.081,color)
        p(k.moon,m.bronze,u,y+.32*r,v+.09,r*.52,r*.52,.25,gold,0,0,.75)
        p(k.star,m.bronze,u,y-.46*r,v+.09,r*.15,r*.28,.3,silver)
      }
      function wheel(u,y,v,r,c=gold){
        hoop(u,y,v,r,c)
        for(let i=0;i<5;i++)bar(u,y,v,r*1.97,r*.086,.112,c,i*PI/5)
        p(drum,m.bronze,u,y,v,r*.21,.29,r*.21,brass,0,q)
        coin(u,y,v+.15,r*.12,silver)
      }
      function cargo(type,u,y,v){
        switch(type){
          case 'chain':
            for(let i=0;i<4;i++)p(loop,m.bronze,u,y+.046+i*.094,v,.35,.33,.35,i%2?gold:brass,0,q)
            break
          case 'scroll':
            for(let i=0;i<5;i++)bar(u,y+i*.09+.05,v,.74,.08,.44,i%2?wax:color)
            p(drum,m.plain,u,y+.55,v,.091,.89,.091,wax,0,0,q)
            break
          case 'tools':
            bar(u,y+.08,v,.91,.126,.14,oak,.07)
            bar(u+.29,y+.18,v,.27,.32,.48,silver)
            break
          case 'helm':
            helm(u,y,v,.246)
            break
          case 'flowers':
            p(k.urn,m.bronze,u,y,v,1.06,1.08,1.06,brass)
            for(let i=-2;i<=2;i++){
              const h=.68-.082*Math.abs(i)
              const x=u+i*.158,b=y+.55+h,z=v+.049*(i%2)
              const shade=id===91||id===107?0xb56fc1:wax
              p(cube,m.plain,u+i*.079,y+.55+h*.5,v,.029,Math.hypot(i*.158,h),.034,jade,0,0,-Math.atan2(.158*i,h))
              p(prism,m.plain,u+i*.131,b-.17,z,.053,.16,.044,jade,0,0,-.733*Math.sign(i))
              for(let j=0;j<5;j++){
                const a=j*PI*.4+i
                p(prism,m.plain,x+.075*sin(a),b+.075*cos(a),z+.023,.067,.117,.055,shade,0,0,-a)
              }
              coin(x,b,z+.068,.048,gold)
            }
            break
          case 'blades':
            for(let i=-1;i<=1;i++)blade(u+i*.35,y,v,.55)
            break
          case 'candles':
            for(let i=-2;i<=2;i++)candle(u+i*.175,y,v,.75-.17*Math.abs(i))
            break
          case 'oil':case 'goblet':case 'urn':
            for(const s of sides){
              const b=u+s*.29
              if(type==='oil'){
                p(drum,m.bronze,b,y+.25,v,.183,.48,.183,s>0?jade:blue)
                p(drum,m.bronze,b,y+.58,v,.078,.22,.078,gold)
              }else if(type==='goblet')p(k.cup,m.bronze,b,y,v,1.28,1.19,1.28,gold)
              else p(k.urn,m.bronze,b,y,v,1.08,1.34,1.08,s>0?brass:silver)
            }
            break
        }
      }
      // Keep the work light in front of the brass to avoid specular burn.
      // Only the watercourses and the lift retain the cold shaft lighting.
      function illuminate(u,y,v,taper){
        const light=V(x+(sin(a)*v+cos(a)*u)*scale,h+y*scale,z+(cos(a)*v-sin(a)*u)*scale)
        light.taper=taper
        lanterns.push(light)
      }
      const warm=zone.kind!=='drain'&&![1,4,5,6,22,23].includes(id)||model==='votive'||model==='writing'
      if(!featured)illuminate(principal?-.79:.56,principal?3.12:2.34,principal?1.94:1.47,warm)
      p(plane,shadow,0,principal?.104:.047,0,6.32,principal?3.858:2.91,1,ink,0,-q)
      if(principal&&anchor){
        // The high backs of the shrines interrupt the glass at the sill,
        // leaving the clerestory visible over the carved pediment.
        if(!open){
          p(k.ogive,m.carpet,0,.216,-.82,2.096,6.184,.13,id===106?blue:color)
          p(k.archivolt,m.edge,0,.214,-.724,2.133,6.194,.164,ink)
          p(k.giltRib,m.bronze,0,.223,-.695,2.179,6.187,.066,gold)
        }
        for(const s of sides){
          const u=2.307*s
          if(open)bar(u*.888,3.067,-.792,.157,6.117,.176,brass)
          bar(open?u*.888:u,5.943,-.786,.127,.128,.698,brass)
          bar(u,5.946,-.48,.854,.091,.131,gold)
          p(k.pennon,m.bronze,u,2.513,-.464,.319,3.452,.276,gold)
          p(k.pennon,m.plain,u,2.636,-.442,.271,3.326,.269,id===106?wax:color)
          for(const y of [3.434,4.954])p(k.star,m.bronze,u,y,-.395,.122,.262,.24,gold)
        }
        if(open)bar(0,6.127,-.784,4.246,.139,.179)
        else p(k.star,m.bronze,0,5.896,-.784,.161,.291,.876,gold)
      }
      // Dress the principal bay of each elevation from sill to arch. The
      // exposed parapets have open frames so the skyline stays visible.
      if(featured){
        const arms=armoury.has(model),drive=transmission.has(model)
        const tint=id===106?wax:color
        const altar=['votive','censer','urns','mask','stoneLion','tablet','mantle'].includes(model)
        if(!open&&drive){
          bar(0,2.948,-.717,4.231,5.814,.19,ink)
          for(const y of [1.142,4.057,5.91])bar(0,y,-.577,4.548,.211,.191,oak)
          for(const s of sides){
            bar(s*2.176,3.114,-.544,.196,6.182,.193,oak)
            bar(s*1.597,5.332,-.539,.185,1.638,.196,brass,s*.83)
            for(const y of [.241,1.196,4.058,5.837])bar(s*2.172,y,-.531,.276,.148,.257,gold)
          }
        }else if(!open){
          p(k.ogive,m.carpet,0,.18,-.707,2.234,6.673,.111,tint)
          p(k.archivolt,m.edge,0,.162,-.653,2.248,6.754,.23,silver)
          p(k.giltRib,m.bronze,0,.155,-.564,2.228,6.682,.061,gold)
          if(altar){
            p(k.trefoil,m.bronze,0,.095,-.564,1.531,6.727,.063,brass)
            for(const s of sides){
              p(k.clusteredPier,m.edge,s*1.978,.137,-.177,.196,4.119,.222,silver)
              p(k.pinnacle,m.bronze,s*1.978,4.243,-.186,.211,1.334,.245,gold)
              for(const h of [.14,3.993])bar(s*1.975,h,-.18,.438,.236,.536,brass)
            }
          }else if(arms){
            for(const s of sides){
              bar(s*1.821,2.681,-.525,.066,4.796,.121,gold)
              p(k.lancetHood,m.bronze,s*1.817,4.749,-.398,.314,.668,.183,brass)
            }
          }else{
            p(k.giltRib,m.bronze,0,.446,-.521,2.034,6.066,.039,brass)
            for(const s of sides)p(cast.swag,m.bronze,1.097*s,4.748,-.417,.959,.681,.562,gold,0,0,-s*.589)
          }
        }else if(drive||model==='chart'||model==='scope'||model==='vane'||model==='atlas'){
          // Open working platforms leave a clear view through their rigging.
          bar(0,5.541,-.538,4.261,.127,.151,brass)
          p(cast.swag,m.bronze,0,4.299,-.543,1.967,1.221,.732,gold)
          for(const s of sides){
            bar(s*1.376,4.751,-.532,.128,1.69,.123,oak,-s*.737)
            p(k.pinnacle,m.bronze,1.944*s,5.487,-.554,.139,.53,.137,gold)
          }
        }else{
          bar(0,5.511,-.564,4.111,.161,.184,brass)
          p(k.pennon,m.plain,0,4.034,-.521,1.829,1.47,.432,tint)
          for(const s of sides)bar(s*1.806,4.923,-.473,.09,1.139,.064)
        }
        for(const s of sides){
          const x=2.602*s
          if(open)bar(1.944*s,2.738,-.564,.143,5.476,.137,oak)
          else{
            bar(x,5.621,-.945,.12,.144,.904,brass)
            bar(x,5.621,-.522,.987,.081,.146)
            p(k.pennon,m.plain,x,2.972,-.5,.396,2.653,.637,tint)
            p(k.star,m.bronze,x,4.618,-.418,.178,.312,.211,gold)
          }
          bar(1.994*s,2.634,-.162,.123,.124,1.121,brass)
          p(drum,m.bronze,1.994*s,2.736,.319,.182,.131,.182,gold)
          candle(1.994*s,2.789,.319,.527)
          illuminate(1.788*s,3.141,.946,true)
        }
        const badge=open?4.851:5.121
        if(open)bar(0,5.152,-.549,.079,.771,.097)
        bar(0,badge,-.521,.088,.144,.481,brass)
        if(model==='shield'||model==='bed'||model==='mantle'){
          p(k.crownMark,m.bronze,0,badge-.453,-.38,.814,.849,.112,gold)
          for(const s of sides)p(k.star,m.bronze,s*1.021,badge-.177,-.413,.11,.204,.2,silver)
        }else if(arms){
          for(let i=-1;i<=1;i++)shield(.931*i,4.746,-.424,i?.342:.414)
          if(!open)p(k.moon,m.bronze,0,5.796,-.526,.477,.477,.243,gold,0,0,.793)
        }else if(model==='chains'||model==='lock'||model==='key'||model==='rope'){
          for(let i=-2;i<=2;i++)p(k.pawlLink,m.bronze,i*.398,badge-.127*cos(i),-.401,4.867,4.07,1.94,i%2?gold:silver,0,0,q-.272*sin(i))
          for(const s of sides)bar(s*1.106,badge+.284,-.411,.049,.633,.083)
        }else if(drive){
          for(const s of sides)bar(.619*s,badge-.521,-.427,.043,1.126,.064)
          wheel(0,badge,-.37,.662)
        }else if(model==='library'||model==='writing'){
          bar(0,badge-.125,-.403,1.616,.828,.163,oak)
          for(const s of sides){
            bar(s*.36,badge-.103,-.306,.694,.724,.056,wax,-s*.112)
            for(let j=0;j<4;j++)bar(s*.36,badge-.286+j*.136,-.272,.437-.068*(j%2),.038,.032,brass,-s*.112)
          }
          p(k.pinion,m.bronze,.517,badge-.308,-.25,.338,.945,.11,gold,0,0,-.511)
        }else if(model==='scope'||model==='vane'||model==='atlas'){
          hoop(0,badge,-.373,.557)
          for(const s of sides)p(ring,m.bronze,0,badge,-.376,1.057,.298,1.18,s>0?gold:silver,0,0,.312*s)
          p(k.star,m.bronze,0,badge,-.318,.286,.395,.324,gold)
        }else if(model==='chimes'||model==='lantern'||model==='votive'||model==='censer'){
          for(const s of sides)p(s>0?k.pinion:k.leftPinion,m.bronze,s*.193,badge-.452,-.329,.246,1.165,.17,silver,0,0,-s*.789)
          gem(0,badge-.448,-.292,.166,.973)
        }else if(model==='urns'||model==='mask'||model==='tablet'||model==='rubble'){
          for(let i=-2;i<=2;i++){
            const y=badge-.219*sin(i*1.143)
            p(k.star,m.bronze,i*.485,y,-.281,i?.133:.269,i?.23:.391,.279,gold)
            if(i<2)bar(i*.485+.242,y-.106*cos(i*1.143+.57),-.329,.547,.049,.046,silver,-.434*cos(i*1.143+.57))
          }
        }else{
          p(k.moon,m.bronze,0,open?4.803:5.139,-.476,.621,.621,.39,gold,0,0,.789)
          for(const s of sides)for(let i=1;i<=3;i++)
            p(k.star,m.bronze,i*.454*s,4.614+sin(i*1.63)*.206,-.402,.091,.177,.152,silver)
        }
      }
      if(principal||model==='sentinel'||model==='stoneLion'){
        if(principal&&celestial.has(id)){
          const v=side==null?.46:1.336
          p(disc,m.seal,0,.071,v,2.778,2.701,1,id===44?jade:0xccab89,0,-q)
          for(const r of [2.478,2.78])p(ring,m.bronze,0,.086,v,r,r,.554,gold,0,-q)
          for(let i=0;i<12;i++){
            const a=i*PI/6
            p(k.star,m.bronze,2.609*sin(a),.091,v+2.609*cos(a),.089,i%3?.124:.264,.14,silver,a,-q)
          }
        }else if(principal&&workshops.has(id)){
          p(plane,m.edge,0,.059,.379,5.143,3.167,1,ink,0,-q)
          for(const s of sides){
            bar(s*2.437,.073,.38,.14,.016,3.17,brass)
            bar(0,.071,.38+s*1.49,5.13,.019,.109,gold)
            for(const t of [-1,0,1])p(drum,m.bronze,s*2.437,.096,.381+t*1.391,.076,.051,.076,silver)
          }
        }else if(principal&&zone.kind!=='drain'&&id!==3&&id!==37){
          const back=side==null?1.94:1.06,front=3.26
          p(plane,m.carpet,0,.062,(front-back)/2,5.53,front+back,1,color,0,-q)
          for(const s of sides){
            for(const u of [2.51,2.66])bar(s*u,.073,(front-back)/2,.042,.014,front+back)
            bar(0,.075,s>0?front-.13:-back+.13,5.34,.015,.045)
            for(const t of [-1,0,1])p(k.star,m.bronze,s*(1.86+t*.42),.083,2.46,.116,.18,.21,gold,0,-q)
          }
          if(zone.kind==='tomb')p(k.moon,m.bronze,0,.093,2.269,.561,.561,.22,gold,.74,-q)
          else p(k.crownMark,m.bronze,0,.081,2.94,.67,.88,.014,gold,0,-q)
        }
        centrePiece({p,bar,gem,hoop,coin,candle,chain,pennant,blade,helm,shield,wheel,cargo,k,m,cube,ring,drum,disc,globe,hull,color,lamp,angle:a,workshop:workshops.has(id),...cast},model)
        return
      }

      // Low pieces break up the ranks without hiding the far door.
      if(model==='stoneBier'){
        for(const [y,w,H,d] of [[.02,2.197,.264,.909],[.284,1.948,.708,.761],[.992,2.099,.177,.872],[1.169,1.94,.134,.73]])
          p(k.plinth,m.edge,0,y,0,w,H,d,H>.5?ink:silver)
        for(const s of sides){
          bar(s*1.497,.676,0,.164,.924,1.589,brass)
          bar(0,1.318,s*.659,3.723,.031,.056,gold)
          for(const t of sides)coin(s*1.499,.656,t*.806,.164,silver)
        }
        p(k.moon,m.bronze,0,1.328,0,.496,.496,.188,gold,.788,-q)
        for(const s of sides)p(k.star,m.bronze,s*1.294,1.337,0,.127,.209,.24,brass,0,-q)
        return
      }
      if(model==='chainDrum'||model==='staves'||model==='trestle'){
        for(const s of sides){
          bar(s*1.427,.132,0,.349,.264,1.688,ink)
          for(const d of sides)p(cube,m.plain,s*1.427,.576,d*.378,.186,1.226,.183,oak,0,-d*.628)
        }
        if(model==='staves'||model==='trestle'){
          for(let j=0;j<5;j++){
            const u=.117*sin(id+j),v=(j-2)*.19
            p(drum,m.plain,u,.803+.072*Math.abs(j-2),v,.096,3.75,.096,oak,0,0,q)
            if(model==='trestle')p(k.grilleSpike,m.bronze,u+1.71,.903,v,1.116,.79,1.232,silver,0,0,-q)
          }
          for(const s of sides)p(loop,m.bronze,s*.897,.93,0,.201,.573,.366,brass,q)
        }else{
          p(drum,m.plain,0,1.039,0,.472,3.86,.472,oak,0,0,q)
          for(let i=-6;i<=6;i++)p(drum,m.bronze,i*.169,1.039,0,.559,.121,.559,i%2?brass:silver,0,0,q)
          for(const s of sides)p(drum,m.bronze,s*1.202,1.039,0,.718,.122,.718,gold,0,0,q)
          chain(.111,.177,.572,4)
        }
        return
      }
      if(model==='anvil'){
        for(const s of sides){
          bar(s*1.196,.448,0,1.221,.896,1.261,oak)
          for(const y of [.142,.78])bar(s*1.196,y,0,1.271,.108,1.298,brass)
        }
        bar(0,.977,0,4.278,.162,1.387,oak)
        for(const [w,h,y] of [[1.376,.162,1.139],[.874,.432,1.431],[1.822,.331,1.812]])bar(-.413,y,0,w,h,.693,ink)
        p(k.grilleSpike,m.bronze,.428,1.83,0,.981,1.157,1.43,silver,0,0,-q)
        cargo('tools',-.526,1.977,0)
        for(let i=0;i<3;i++)bar(1.496,1.157+i*.202,.111,.822,.191,.493,i===1?brass:silver)
        return
      }
      if(model==='bier'||model==='prayer'){
        bar(0,.214,0,4.318,.428,1.647,ink)
        bar(0,.628,0,4.112,.451,1.457,model==='bier'?silver:oak)
        bar(0,.889,0,4.243,.094,1.609,brass)
        bar(0,.96,0,1.304,.073,1.659,color)
        for(const s of sides){
          bar(0,.633,s*.798,1.298,.723,.069,color)
          p(k.star,m.bronze,0,.568,s*.839,.124,.219,.2,gold,s===1?0:PI)
          if(model==='bier'){
            p(k.urn,m.bronze,s*1.347,.958,0,1.588,2.092,1.522,gold)
            candle(s*1.865,.939,.34,.546)
          }else cargo('candles',s*1.271,.939,.056)
        }
        if(model==='prayer')cargo('flowers',0,1,0)
        else cargo('scroll',0,1,0)
        return
      }

      const desk=model==='writing'||model==='bench'
      // Timber tables, carved masonry cupboards and low chests have different
      // silhouettes along sight lines, even in the large unroofed courts.
      if(desk){
        for(const s of sides)for(const d of sides){
          bar(s*1.73,.54,d*.51,.18,1.08,.19,oak)
          bar(s*1.73,.12,d*.51,.24,.19,.24,brass)
        }
        bar(0,.34,0,3.72,.12,1.15,oak)
        bar(0,1.14,0,4.21,.21,1.48,oak)
        for(const s of sides)bar(0,1.13,s*.74,4.21,.077,.038)
        if(id===106){
          bar(0,1.261,0,4.256,.086,1.507,wax)
          for(const s of sides)for(let i=-4;i<=4;i++){
            const d=.57+.124*cos(i*1.339)
            bar(i*.469,1.27-d*.5,.765*s,.469,d,.058,wax)
            bar(i*.469,1.321-d,.765*s,.469,.045,.076)
          }
        }
        cargo(id>=89&&id<=91||id===106||id===107?'flowers':stock,-1.36,id===106?1.31:1.25,.04)
        if(model==='writing'){
          if(featured){
            // The scribe keeps dry copies above the fresh scroll and ink.
            bar(0,3.943,-.311,3.461,.139,.136,oak)
            for(let i=-1;i<=1;i++){
              const y=3.183+.211*Math.abs(i),x=i*1.069
              bar(x,y,-.259,.824,1.073,.081,wax)
              for(const s of sides)p(drum,m.bronze,x,y+s*.526,-.237,.067,.932,.067,brass,0,0,q)
              if(!i)bar(x,3.824,-.256,.078,.293,.132,brass)
              for(let j=0;j<5;j++)bar(x,y+.289-j*.103,-.211,.584-.076*((i+j+id)%3),.041,.034,oak)
              coin(x+.203,y-.341,-.185,.109,wine)
            }
          }
          bar(0,1.27,.04,1.44,.025,.84,wax)
          for(const s of sides)p(drum,m.plain,.74*s,1.344,.041,.094,1.12,.094,wax,0,q)
          for(let i=0;i<6;i++)bar(0,1.29,.11*i-.26,.94-i*.086,.017,.018,oak)
          p(drum,m.bronze,1.04,1.4,.25,.12,.29,.12,ink)
          p(k.pinion,m.plain,1.04,1.54,.23,.27,.71,.21,silver)
          cargo('candles',1.61,1.25,-.36)
        }else{
          cargo('scroll',1.28,1.25,0)
          cargo('tools',0,1.25,.24)
          candle(.69,1.25,-.34,.54)
        }
        return
      }
      if(model==='rubble'){
        bar(0,.199,0,4.279,.398,1.518,ink)
        const fallen=id===94&&side===3,shrine=id===94&&side===0
        for(let i=-2;i<=2;i++){
          const tilt=fallen?-i*.61:shrine?-i*.071:i*.132
          const H=fallen?3.083-.789*Math.abs(i):shrine?3.623-.973*Math.abs(i):i?2.11+.38*(i%2):3.621
          const u=fallen?i*.224:i*.834
          p(k.ogive,m.edge,u,.39,.056*i,.406,H,.316,i%2?0x66657d:silver,0,0,tilt)
          p(k.giltRib,m.bronze,u,.39,.056*i+.014,.404,H,.049,brass,0,0,tilt)
          if(shrine&&!i){
            p(k.archivolt,m.bronze,0,.39,.133,.481,H,.153,gold)
            p(k.moon,m.bronze,0,2.832,.177,.265,.266,.182,brass,0,0,.679)
          }
          for(let j=0;j<4;j++){
            const y=.597+j*.169
            bar(u-y*sin(tilt),.39+y*cos(tilt),.056*i+.023,.382+.16*(j%2),.042,.06,ink,tilt)
          }
        }
        for(const s of sides){
          bar(s*1.19,.502,.48,1.04,.19,.434,silver)
          if(fallen){
            cargo('scroll',s*1.27,.607,.444)
            p(k.urn,m.bronze,s*1.871,.41,.168,1.163,1.44,1.133,gold)
          }else candle(1.909*s,.4,.386,.76)
        }
        return
      }
      if(model==='bed'){
        bar(0,.52,0,4.11,.62,1.58,oak)
        bar(0,.94,.03,3.79,.26,1.48,color)
        bar(-.82,1.11,.03,1.08,.18,1.49,wine)
        p(drum,m.carpet,1.49,1.21,0,.26,1.39,.26,wax,0,q)
        for(const s of sides){
          bar(s*2,.88,0,.18,1.76,1.62,oak)
          bar(s*2,1.76,0,.22,.08,1.66,gold)
          for(const t of sides)bar(s*1.91,.16,t*.62,.23,.32,.23,brass)
        }
        bar(0,2.39,-.7,4.13,2.47,.14,ink)
        p(k.ogive,m.carpet,0,1.39,-.58,2,3,.24,color)
        p(k.archivolt,m.bronze,0,1.39,-.52,2,3,.21,gold)
        p(k.moon,m.bronze,0,2.91,-.41,.54,.54,.47,gold,0,0,.79)
        return
      }
      if(model==='standard'||model==='banner'){
        const crypt=zone.kind==='tomb'
        for(const s of sides){
          bar(s*1.52,1.87,-.38,.19,3.74,.22,crypt?silver:oak)
          for(const y of [.26,2.31,3.53])bar(s*1.52,y,-.38,.28,.16,.31,gold)
          bar(s*1.48,.47,.07,1.17,.94,1.28,ink)
          bar(s*1.48,.94,.07,1.24,.13,1.34,brass)
          cargo(stock,s*1.48,1.01,.26)
          candle(s*1.97,1.01,.39,.84)
        }
        bar(0,3.73,-.43,3.86,.2,.24,brass)
        pennant(0,.36,.93,3.26)
        return
      }
      if(model==='casks'||model==='cart'||model==='winch'){
        for(const s of sides){
          bar(s*1.73,.45,0,.27,.9,1.41,oak)
          bar(s*1.73,.42,0,.31,.19,1.47,brass)
        }
        bar(0,.86,0,4.18,.21,1.53,oak)
        if(model==='casks'){
          for(let i=-1;i<=1;i++){
            p(drum,m.plain,i*1.36,1.85,0,.62,1.78,.62,oak)
            for(const y of [1.06,1.48,2.26,2.63])p(drum,m.bronze,i*1.36,y,0,.65,.102,.65,brass)
            coin(i*1.36,1.89,.627,.12,gold)
          }
        }else if(model==='cart'){
          for(const s of sides)wheel(s*1.28,.69,.75,.64)
          bar(0,1.43,0,3.28,.97,1.31,ink)
          bar(0,1.98,0,3.57,.18,1.43,gold)
          bar(0,2.19,0,3.34,.24,1.3,color)
          for(const s of sides)bar(s*1.09,1.67,0,.16,1.39,1.41,brass)
        }else{
          p(drum,m.plain,0,1.96,0,.57,3.77,.57,oak,0,0,q)
          for(let i=-5;i<=5;i++)p(drum,m.bronze,i*.178,1.96,0,.64,.136,.64,i%2?brass:gold,0,0,q)
          for(const s of sides){
            bar(s*1.5,1.43,0,.29,1.33,.75,ink)
            p(drum,m.bronze,s*1.43,1.96,0,.81,.16,.81,gold,0,0,q)
          }
        }
        return
      }

      // Relief and shelves all sit on a plinth, with room for small hand tools.
      const lower=model==='armour'||model==='pikes'||model==='blades'||model==='oars'
      const base=lower?.42:1.16
      bar(0,base/2,0,3.98,base,1.26,zone.kind==='tomb'?ink:oak)
      bar(0,.103,0,4.23,.18,1.37,brass)
      bar(0,base,0,4.21,.14,1.42,gold)
      if(!lower)for(const u of [-1.29,0,1.29]){
        bar(u,.58,.63,1.18,.79,.086,ink)
        if(transmission.has(model)){
          for(const s of sides){
            bar(u,.58+s*.157,.684,1.071,.268,.048,oak)
            bar(u,.58+s*.157,.72,.412,.046,.082,gold)
          }
        }else if(zone.kind==='tomb'){
          bar(u,.58,.69,1.07,.68,.06,brass)
          bar(u,.58,.727,.975,.57,.048,ink)
          for(let i=-1;i<=1;i++)bar(u,.58+i*.123,.758,.613-.17*cos(i*3+u),.04,.032,silver)
        }else{
          bar(u,.58,.69,1.07,.68,.06,color)
          p(k.star,m.bronze,u,.58,.735,.126,.22,.39,gold)
        }
      }
      if(side==null)for(const s of sides){
        bar(s*1.173,base*.5,-.644,.12,base,.066,brass)
        bar(1.984*s,base*.47,0,.061,.071,1.253,gold)
      }
      for(const s of sides){
        bar(s*1.97,2,-.51,.165,4,.16,oak)
        bar(s*1.97,3.79,-.51,.22,.14,.22,gold)
        if(!lower)candle(s*1.88,1.24,.49,.58)
      }
      bar(0,3.99,-.51,4.32,.19,.31,brass)
      switch(model){
        case 'armour':
          p(k.plinth,m.edge,0,.5,0,.94,.35,.57,silver)
          p(k.fauld,m.bronze,0,1.74,0,.29,.29,.29,gold)
          p(k.breastplate,m.bronze,0,2.11,0,.31,.32,.29,silver)
          p(k.gorget,m.bronze,0,2.803,0,.32,.291,.32,brass)
          p(k.crownMark,m.bronze,0,2.436,.655,.324,.264,.219,gold)
          for(const s of sides){
            const x=s*.318
            bar(x,1.323,0,.38,1.072,.521,ink)
            bar(x,1.124,0,.397,.531,.573,silver)
            bar(x,.929,.137,.441,.197,.832,silver)
            p(globe,m.bronze,x,1.453,.258,.22,.236,.136,brass)
            p(k.pauldron,m.bronze,s*.84,2.46,0,.28,.28,.28,color)
            bar(s*.918,2.224,.074,.367,.62,.497,brass,s*.085)
            bar(s*.879,1.965,.247,.341,.633,.39,silver,-s*.303)
            p(globe,m.bronze,s*.795,1.663,.356,.189,.217,.169,ink)
            blade(s*1.47,.51,0,2.45)
          }
          helm(0,2.97,-.02,.34)
          break
        case 'bolts':
          for(let i=-1;i<=1;i++){
            const u=i*1.218
            p(drum,m.plain,u,1.756,.016,.422,1.044,.413,oak)
            for(const y of [1.31,2.216])p(drum,m.bronze,u,y,.016,.45,.121,.44,gold)
            for(let j=-1;j<=1;j++){
              const x=u+j*.24,head=3.359-.257*Math.abs(j)-.191*Math.abs(i)
              bar(x,1.096+head*.5,.01,.079,head-2.167,.068,oak)
              p(k.grilleSpike,m.bronze,x,head-.066,.01,.901,1.171,1.02,silver)
              bar(x,2.373,.01,.102,.11,.091,gold)
            }
            p(k.star,m.bronze,u,1.724,.472,.144,.23,.226,gold)
          }
          break
        case 'pikes':case 'blades':case 'oars':
          bar(0,1.57,-.15,3.89,.21,.26,oak)
          for(let i=-3;i<=3;i++){
            const u=.51*i
            if(model==='blades'&&(id===103||id===97&&side===1)){
              const a=-i*.144,x=.154*i
              bar(x,.877,.052,.108,.81,.127,wine,a)
              bar(x-.37*sin(a),1.215,.052,.337,.077,.18,gold,a)
              for(const g of [k.brokenBlade,k.bladeTip])
                p(g,m.bronze,x-.37*sin(a),1.215,.06,.811,2.53,.167,silver,0,0,a)
            }else if(model==='blades')blade(u,.52,.053,2.64-.26*Math.abs(i))
            else{
              const head=3.32-.156*Math.abs(i)
              bar(u,(base+head)/2,.08,.068,head-base,.08,oak)
              if(model==='oars'){
                bar(u,3.37,.08,.29,.93,.131,oak)
                bar(u,3.6,.08,.31,.091,.144,gold)
              }else{
                p(k.grilleSpike,m.bronze,u,head-.06,.08,1.2,1.3,1.01,silver)
                bar(u,head-.18,.08,.13,.19,.13,gold)
                if(model==='pikes')p(k.pennon,m.plain,u+.13,1.92,.11,.13,1.17,.28,color)
              }
            }
          }
          break
        case 'shield':
          bar(0,2.52,-.271,3.93,.24,.583,oak)
          for(let i=-1;i<=1;i++)shield(i*1.23,2.57,.061,i?.54:.65)
          break
        case 'library':case 'lock':case 'ingots':case 'plates':case 'urns':case 'bottles':case 'tablet':
          bar(0,2.6,-.54,3.84,2.74,.14,ink)
          if(id===95&&model==='urns')for(let i=-4;i<=4;i++)
            p(k.pennon,m.plain,i*.434,3.42+.023*i*i,.33,.237,.584-.023*i*i,.313,wine)
          const folios=model==='library'&&id===91&&side===3
          for(let row=0;row<3;row++){
            const y=1.27+row*.88
            bar(0,y-.063,-.084,3.59,.106,.82,oak)
            if(folios){
              for(let i=-1;i<=1;i++){
                for(let j=0;j<5;j++)bar(i*1.146+sin(j+row)*.064,y+j*.146+.072,-.043,.991,.137,.538,[plum,wax,oak,brass,blue][(i+row+j+2)%5])
                bar(i*1.146,y+.362,.253,.117,.741,.039,gold)
              }
            }else if(model==='library')for(let i=-6;i<=6;i++){
              const c=[color,oak,wine,blue,brass][(i+8+row)%5]
              bar(i*.26,y+.31,-.07,.22,.59+.063*((row+i+8)%4),.48,c)
              bar(i*.26,y+.14,.19,.184,.034,.042,gold)
            }
            if(model==='plates')for(let i=-2;i<=2;i++){
              coin(i*.653,y+.37,.043,.31,silver)
              hoop(i*.653,y+.37,.061,.26,brass)
            }
            if(model==='lock'||model==='ingots')for(let i=-2;i<=2;i++){
              bar(i*.68,y+.32,-.06,.624,.62,.56,model==='lock'?oak:silver)
              bar(i*.68,y+.32,.26,.18,.21,.09,gold)
            }
            if(model==='tablet')for(let i=-1;i<=1;i++){
              if(id===90&&side===0){
                p(k.ogive,m.edge,i*1.12,y,0,.506,.856,.142,0x87899e)
                p(k.archivolt,m.bronze,i*1.12,y,.083,.51,.862,.131,gold)
                p(k.star,m.bronze,i*1.12,y+.643,.145,.081,.096,.11,gold)
              }else bar(i*1.12,y+.37,0,1,.73,.18,silver)
              for(let l=0;l<4;l++)bar(i*1.12,y+.26+.102*l,.11,.53+.16*(l%2),.032,.063,id===90&&side===0?silver:ink)
            }
            if(model==='urns'||model==='bottles')for(let i=-1;i<=1;i++)cargo(model==='urns'?'urn':'oil',i*1.09,y,-.08)
          }
          break
        case 'gear':case 'valve':case 'chains':case 'key':case 'rope':
          if(model==='chains'||model==='key'){
            for(const s of sides)chain(s*1.33,1.52,-.3,7)
            if(model==='key'){
              hoop(0,3.2,-.22,.64)
              bar(0,1.99,-.22,.14,1.38,.154)
              for(const y of [1.48,1.88])bar(.27,y,-.22,.58,.133,.18)
              bar(0,3.88,-.22,.15,.28,.17,brass)
            }else{
              bar(0,2.46,-.32,.37,2.52,.29,oak)
              wheel(0,2.59,0,.85)
            }
          }else if(model==='rope'){
            for(const u of [-1,0,1]){
              bar(u,3.51,-.22,.127,.94,.17,oak)
              for(const j of [0,1,2])p(loop,m.bronze,u,2.82,j*.136,.42,.95,.61,j===1?brass:gold)
            }
          }else{
            bar(0,2.56,-.38,3.97,.36,.29,oak)
            if(model==='valve'){
              for(const s of sides){
                p(drum,m.bronze,s*.82,2.65,-.197,.119,.394,.119,brass,0,q)
                wheel(s*.82,2.65,0,.73,s>0?gold:silver)
              }
            }else{
              p(k.ratchet,m.bronze,0,2.6,-.12,2.86,2.86,2.18,brass)
              wheel(0,2.6,.09,.84)
            }
          }
          break
        case 'organ':case 'pipes':
          bar(0,2.03,-.24,3.96,.22,.28,oak)
          for(let i=-4;i<=4;i++){
            const u=i*.39,H=model==='organ'?2.97-Math.abs(i)*.42:2.12+.44*(i%2)
            p(drum,m.bronze,u,1.23+H*.5,0,.14,H,.14,model==='organ'?gold:brass)
            p(drum,m.bronze,u,1.19+H,0,.18,.12,.18,silver)
            bar(u,1.37+H*.5,.14,.096,.21,.032,ink)
          }
          break
        case 'chart':case 'atlas':
          bar(0,2.67,-.304,3.56,2.21,.24,gold)
          bar(0,2.67,-.139,3.44,2.08,.104,model==='chart'?wax:blue)
          for(const s of sides)bar(s*1.6,2.28,-.43,.17,2.13,.18,oak)
          if(model==='atlas'){
            for(const r of [.43,.864])hoop(0,2.69,-.028,r)
            p(k.star,m.bronze,0,2.69,.034,.72,.84,.5,gold)
            for(const s of sides)p(k.moon,m.bronze,s*1.24,2.69,.046,.31,.31,.26,silver,0,0,.63)
            for(let j=0;j<12;j++){
              const a=j*PI/6
              bar(.797*sin(a),2.69+.797*cos(a),-.033,.035,j%3?.134:.292,.044,gold,-a)
            }
          }else{
            // Each parchment depicts this room, in the same north-up orientation as the map.
            const ix=cells.map(t=>t.i),jz=cells.map(t=>t.j)
            const L=Math.min(...ix),B=Math.min(...jz),W=Math.max(...ix)-L+1,H=Math.max(...jz)-B+1
            const unit=Math.min(2.29/W,1.691/H),x=-.211-unit*(L+W/2-.5),y=2.69-unit*(B+H/2-.5)
            for(const [l,b,r,t] of zone.footprint){
              const u=x+unit*(l+r)/2,v=y+unit*(b+t)/2,w=unit*(r-l+1),d=unit*(t-b+1)
              bar(u,v,-.051,w,d,.024,ink)
              bar(u,v,-.038,w-.054,d-.054,.023,brass)
            }
            for(const t of cells)if(t.step)bar(x+unit*t.i,y+unit*t.j,-.019,.061,.061,.039,gold)
            for(const t of cells)if(t.links.some(e=>e.to.id!==id)||t.sides.some(e=>e.port))
              bar(x+unit*t.i,y+unit*t.j,-.018,.113,.113,.033,wine,.785)
            p(k.star,m.bronze,x+zone.i*unit,y+zone.j*unit,.039,.127,.14,.053,gold)
            hoop(1.283,3.296,-.042,.251,brass)
            p(k.star,m.bronze,1.283,3.296,.044,.181,.327,.121,ink)
            for(let j=0;j<3;j++)bar(1.235,2.124+.11*j,-.042,.46-j*.081,.041,.039,brass)
          }
          cargo('scroll',-.99,1.24,.32)
          break
        case 'vane':case 'scope':
          for(const s of sides)bar(.53*s,2.05,-.11,.157,1.94,.18,brass,s*.61)
          if(model==='scope'){
            p(drum,m.bronze,0,3,-.085,.25,2.67,.25,brass,0,0,-1.24)
            for(const i of [-1,0,1])p(drum,m.bronze,i*1.23,3+i*.416,-.085,.35+.09*i,.19,.35+.09*i,gold,0,0,-1.24)
          }else{
            bar(0,2.69,-.18,.19,2.69,.2,gold)
            bar(0,3.27,0,2.91,.07,.11,gold)
            p(k.grilleSpike,m.bronze,1.12,3.27,0,1.69,1.38,1.3,silver,0,0,-q)
            p(k.pinion,m.bronze,-1.06,3.28,0,.44,.79,.57,silver,0,0,1.03)
            p(k.star,m.bronze,0,3.27,.14,.51,.51,.52,gold)
          }
          break
        case 'votive':case 'censer':case 'lantern':case 'chimes':
          if(model==='votive'||model==='censer'){
            bar(0,1.67,-.22,2.84,.85,.58,ink)
            for(let i=-2;i<=2;i++)candle(i*.57,2.11,-.22,.78-.17*Math.abs(i))
            if(model==='censer')p(k.urn,m.bronze,0,1.22,.347,1.18,2.29,1.17,gold)
            else cargo('candles',0,1.24,.39)
            for(const s of sides)cargo('candles',1.14*s,1.24,.39)
            p(k.moon,m.bronze,0,3.31,-.419,.59,.59,.6,gold,0,0,.79)
          }else for(const i of [-1,0,1]){
            const u=i*1.17,y=2.26+Math.abs(i)*.37
            bar(u,(y+4.02)*.5,-.32,.071,4.02-y,.09)
            p(k.lampBell,m.bronze,u,y+.18,-.32,1.19,1.72,1.19,gold)
            if(model==='lantern')p(k.lampBell,m.bronze,u,y-.39,-.32,1.14,1.16,1.14,brass,0,PI)
            gem(u,y-.38,-.31,.154,.62,model==='lantern'?aqua:fire)
          }
          break
        case 'mask':
          for(let i=-1;i<=1;i++){
            const u=i*1.18
            p(k.ogive,m.plain,u,1.29,-.32,.55,2.61,.25,color)
            p(k.archivolt,m.bronze,u,1.29,-.29,.57,2.64,.22,gold)
            bar(u,1.91,-.04,.21,1.32,.21,brass)
            helm(u,2.22,0,.37)
          }
          break
        case 'mantle':
          for(let i=-1;i<=1;i++){
            bar(i*1.19,3.76,-.42,.1,.52,.097)
            pennant(i*1.19,1.39,.47,2.23,id===106?wax:i===0?color:i>0?plum:wine)
          }
          break
        case 'goblets':case 'tools':case 'cabinet':
          for(const s of sides)pennant(s*1.56,1.48,.39,2.18)
          bar(0,2.46,-.14,2.43,.11,.85,oak)
          for(const s of sides)cargo(model==='goblets'?'goblet':stock,s*.61,2.52,-.07)
          for(const i of [-1,0,1])cargo(i===0?stock:i<0?'tools':'scroll',i*1.09,1.24,.1)
          if(model==='tools')for(let i=-1;i<=1;i++){
            const u=i*.72
            bar(u,3.41,.32,.091,.97,.08,oak)
            bar(u,3.74,.32,.41,.22,.15,silver)
          }
          break
        default:throw Error('Unknown keep station '+model)
      }
    }
  }
  return dressed
}
