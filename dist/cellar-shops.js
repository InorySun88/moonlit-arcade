import {PI,V,sin,cos,join,tube,ellipsoid} from './geometry.js'
import {front} from './outer-gate.js'
import {trades} from './cellar-trades.js'

// Focal wall, aisle finish, then the north, east, south and west elevations.
// A dash leaves the through span open at either end of the suspended bridge.
const rooms=[
  'S track cask tools hoist chart',       // 0 沉闸背面
  'E velvet wine feast seat fire',        // 1 百味厅
  'N brass scale cask wine still',        // 2 酒税长桌
  'E brass tide hoist wine rope',         // 3 井沿栈道
  'W velvet wine still cask robe',        // 4 红衣廊
  'N moon flute tools chart timber',      // 5 短笛龛
  'W deck - screw - hoist',               // 6 悬梁桥
  'N velvet chart scope wine hoist',      // 7 断桥哨
  'W edge cask still wine screw',         // 8 榨汁间
  'E wave spiral tide cask wine',         // 9 蜿蜒水舌
  'E moon cask cup wine tide',            // 10 洗杯架
  'N velvet blood tank cask still',       // 11 红髓坛
  'N brass fire chart seat tools',        // 12 回声炉
  'E edge wine tank pipes cask',          // 13 放气室
  'W moon jaw cask rope ribs',            // 14 鲸骨码头
  'N brass hoist chart wine tools',       // 15 逆潮闸
  'E edge cask chart wine fire',          // 16 旧值房
  'E brass cask hoist wine timber',       // 17 南断桁
  'E brass cask wick wax still',          // 18 白烛壁
  'W velvet seal jars wine tank',         // 19 醋窖
  'E moon wine wax tools still',          // 20 白蜡廊
  'N brass fire wick seat wax',           // 21 冻蜡炉
  'N edge wick tank wine tools',          // 22 换芯室
  'N moon resin still chart timber',      // 23 松脂坊
  'E brass cask smoke timber tank',       // 24 熏桶坪
  'N brass fire cask wine timber',        // 25 焙桶竖炉
  'E moon wine robe seal chart',          // 26 风帽
  'N brass fissure tools wine cask',      // 27 圣堂裂口
  'N moon cup tools seal cask',           // 28 残盏架
  'E velvet seat rope wine hoist',        // 29 牵索房
  'E edge timber hoist tools hoop',       // 30 箍梁井
  'N velvet seal wax chart still',        // 31 封蜡圣龛
  'N edge hoop cask wine timber',         // 32 长箍梁
  'E velvet cask nails tools fire',       // 33 沉钉堆
  'W moon wine still seal timber',        // 34 木髓室
  'E brass tools screw cask saw',         // 35 制桶场
  'N moon chart rule wine fire',          // 36 炭笔台
  'N edge ribs tools wine still',         // 37 鸦骨井
  'N brass fire chart cask screw',        // 38 金箔炉
  'E moon seal wine cask screw',          // 39 年份廊
  'W brass chart scale scope rule',       // 40 王室标尺
  'W edge seal cask wine taps',           // 41 支酒台
  'N velvet seat cask seal tank',         // 42 王酿库
  'E velvet tank seal wine cask',         // 43 密封室
  'N velvet frost cask tools tide',       // 44 雪藏台
  'W moon cask screw wine crown',         // 45 折冠坊
  'N velvet blood tank cup cask',         // 46 献酒廊
  'N brass cup scale wine cask',          // 47 抬杯坛
  'S brass wine tools hoist rope',        // 48 北岸绞盘
  'E brass seal keys cask fire',          // 49 铁封龛
  'E edge still trays seat sieve',        // 50 曲霉室
  'N moon jars hoist cask screw',         // 51 沉没酒坛
  'E brass cask pipes screw wine',        // 52 倒液管
  'E wave rope wheel cask chart',         // 53 桥下水洞
  'W velvet tank wick wine funnel',       // 54 滤渣窟
  'E brass wine salt jars cask',          // 55 青盐坪
  'E edge cask blades tools fire',        // 56 焰舌
  'N edge fire still cask screw',         // 57 炽铜炉
  'S moon wine tide tank chart',          // 58 冷却塔
  'N brass fan bellows cask scope',       // 59 东风井
  'E brass chart still cask wine',        // 60 分馏槽
  'W edge wine seat chart still',         // 61 蒸馏器
  'N edge tank wine tools cask',          // 62 沸酒坛
  'N brass coil tank chart cask',         // 63 冷凝环
  'N velvet crane tank wine cask',        // 64 汲酒臂
  'N brass dragon still wine hoop',       // 65 青铜龙口
  'N moon tank wine cask sieve',          // 66 深滤床
  'E edge wine sand seat sieve',          // 67 滤砂堤
  'W edge wine still coal ribs',          // 68 骨炭池
  'E moon cask tank screw tools',         // 69 排酸塔
  'W ice wine rope cask blades',          // 70 冰裂栈道
  'E brass wine prism cask tools',        // 71 斜虹管
  'N moon siphon still wine tools',       // 72 虹吸井
  'E wave tank tide wine cask',           // 73 沉水柱
  'N moon jars screw wine sieve',         // 74 酒泥坛
  'E track cask crane seat blades',       // 75 割冰井
  'N brass frost chart cask tools',       // 76 断冰台
  'W moon frost cask tide blades',        // 77 冰窖
  'E edge seal keys timber screw',        // 78 封存室
  'E brass hoist frost wine blades',      // 79 裂冰塔
  'N brass icefall coil cask tools',      // 80 冰瀑檐
  'E moon wine fish tide cask',           // 81 盐鱼栈
  'N edge wheel flute seat tank',         // 82 潮声室
  'N moon hoist still cask hoop',         // 83 穿桶井
  'N velvet hoist rope cask scope',       // 84 盲井
  'E wave wine tide tank cask',           // 85 引流道
  'E velvet screw salt wine tank',        // 86 酒石洞
  'E edge wine funnel cask sieve',        // 87 漏斗底
  'W brass seal tank cask sieve',         // 88 滤网
  'N brass hoist tank cask screw',        // 89 瓶塞井
  'W brass cask tools wine timber',       // 90 腐木梁
  'E track wine cask tools tank',         // 91 陈酿大库
  'N moon seal funnel wine cask',         // 92 沉桶底
  'W brass tools sieve smoke coal',       // 93 炭灰道
  'N moon hoist cask wine screw',         // 94 吊桶塔
  'W track hoist tools rope cask',        // 95 卸桶坡
  'N velvet chart still cask screw',      // 96 验酒台
  'N moon blood cask wine still',         // 97 血泉
  'W moon wine blades tools saw',         // 98 锯齿厅
  'N moon seal cask wine keys',           // 99 血窖暗门
  'W edge wine screw cask taps',          // 100 封瓶廊
].map(row=>row.split(' '))

const compass='NESW',sides=[-1,1],gold=0xeeb866,brass=0xbd8246,iron=0x383343
const oak=0x854427,dark=0x44241e,wine=0x8b172e,teal=0x246d76,stone=0x98909a
const ice=0x9cdbea
const coldRooms=new Set([9,21,27,44,51,53,58,59,63,66,69,70,71,72,73,75,76,77,78,79,80,82,85])

// Select a free bay on the correct side of each irregular footprint. An
// interior partition has two faces, and a shared edge can belong to either.
export function shopFaces(layout){
  const faces=new Map(),walls=new Set(layout.walls)
  const controls=new Set(layout.vintage.devices.map(g=>g.trigger))
  const {bridge}=layout.vintage
  for(const zone of layout.zones.values()){
    const {id}=zone,[focus,,...models]=rooms[id],candidates=[]
    // Keep the arrival bay clear, including the camera arm behind the player.
    for(const t of zone.cells)if(t!==zone.center&&!t.step&&!controls.has(t))for(const w of t.sides){
      if(!walls.has(w)||w.stair||w.port||w.open==='rack')continue
      // The drawbridge pier and counterweight also occupy part of the
      // neighbouring railing bay on both banks.
      if(w.open==='rift'&&w.nz&&Math.abs(w.x-bridge.x)<bridge.width*1.5&&
        (t.j===bridge.cell.j||t.j===bridge.other.j))continue
      const sign=w.cell===t?-1:1,dx=w.nx*sign,dz=w.nz*sign
      const dir=dx?(dx>0?'W':'E'):(dz>0?'N':'S')
      const back=t.links.some(({to})=>to.id===id&&!to.step&&to.i===t.i+dx&&to.j===t.j-dz)
      const along=Math.abs((t.i-zone.i)*dz+(t.j-zone.j)*dx)
      const dist=Math.hypot(t.i-zone.i,t.j-zone.j)
      // The vintage register and the royal chair terminate the long aisles.
      const axial=dir===focus&&(id===39||id===42)
      const score=dist+along*(axial?8:.6)+(w.open?9:0)+(back?0:6)
      candidates.push({id,x:w.x,z:w.z,h:t.h,dir,dx,dz,score,w,t,back})
    }
    const reserved=new Set()
    candidates.sort((a,b)=>a.score-b.score)
    for(const dir of focus+compass.replace(focus,'')){
      const model=models[compass.indexOf(dir)]
      if(model==='-')continue
      const matched=candidates.filter(q=>q.dir===dir&&!reserved.has(q.t))
      // A pair of windlasses flank the south and north passage grilles.
      const pair=dir===focus&&(id===0||id===15)
      for(const [n,f] of matched.slice(0,pair?2:1).entries()){
        reserved.add(f.t)
        if(!faces.has(f.w))faces.set(f.w,new Map())
        // The mobile camera sits up to 6.8 m behind the arrival cell.
        const primary=dir===focus&&!n
        const range=primary?Math.max(44,Math.ceil(Math.hypot(f.x-zone.x,f.z-zone.z)+7)):27
        faces.get(f.w).set(f.t,{...f,primary,model,range})
      }
    }
  }
  return faces
}

// The player walks along cell centres. Trace the longer unbroken aisle through
// the arrival point, ending at the actual landings, not the bounding rectangle.
function aisles({layout,put,kit:k,m,cube,plane,drum,disc,chandelier,flame,cap},shaft){
  const board=join(Array.from({length:16},(_,i)=>cube.clone().scale(4.2,.04,.46).translate(0,.014,(i-7.5)*.475)))
  const cleats=join(Array.from({length:9},(_,i)=>cube.clone().scale(2.84,.02,.18).translate(0,.017,(i-4)*7.6/9)))
  const rib=tube([[0,0,0],[.821,-.178,0],[1.362,-.547,.151],[1.629,-1.331,.054],[1.342,-2.416,.212],[.887,-2.879,.383]],.091,6,17)
  for(const zone of layout.zones.values()){
    const {id,center,h}=zone,[,finish]=rooms[id]
    function strip(axis){
      const result=[center]
      for(const s of sides){
        let p=center
        for(;;){
          const next=p.links.find(({to})=>to.id===id&&!to.step&&to[axis]===p[axis]+s)
          if(!next)break
          p=next.to
          result.push(p)
        }
      }
      return result
    }
    const across=strip('i'),along=strip('j')
    const cross=across.length>along.length*1.22,aisle=cross?across:along
    const trim=coldRooms.has(id)?ice:gold
    for(const t of aisle){
      const {x,z}=t,offset=cross?t.i-zone.i:t.j-zone.j
      const p=front(put,x,h,z,cross?PI/2:0)
      const protectedFloor=t===center&&(zone.type==='休息'||[27,30,59].includes(id))||layout.vintage.devices.some(g=>g.trigger===t)||t.sides.some(w=>w.port)
      if(id===91)continue // The main cask road already has rails and drains.
      if(finish==='deck'){
        p(board,m.plain,0,0,0,1,1,1,offset%2?oak:0x643625)
        for(const s of sides)p(cube,m.bronze,s*1.88,.041,0,.106,.021,7.6,brass)
      }else if(finish==='track'){
        if(protectedFloor)continue
        p(cleats,m.plain,0,0,0,1,1,1,dark)
        for(const s of sides){
          p(cube,m.plain,s*.97,.032,0,.21,.046,7.6,dark)
          p(cube,m.bronze,s*.97,.061,0,.1,.018,7.6,brass)
        }
      }else if(finish==='wave'){
        for(const s of sides){
          p(cube,m.plain,s*1.76,.04,0,.24,.022,7.6,iron)
          p(cube,m.bronze,s*1.76,.056,0,.063,.016,7.6,teal)
        }
      }else{
        const velvet=finish==='velvet',width=velvet?1.59:2.02
        if(velvet&&!protectedFloor)p(plane,m.carpet,0,.015,0,width*2,7.6,1,0xf69b83,0,-PI/2)
        for(const s of sides){
          if(finish==='edge')p(plane,m.carpet,s*2.29,.014,0,.78,7.6,1,0xc97669,0,-PI/2)
          for(const u of [width-.21,width-.13])p(cube,m.bronze,s*u,.024,0,.031,.009,7.6,trim)
          p(k.star,m.bronze,s*(width-.17),.033,0,.168,.27,.052,trim,0,-PI/2,0,38)
        }
        if(!protectedFloor&&offset%3===0){
          const crest=finish==='velvet'||finish==='moon'
          if(!crest){
            p(k.star,m.bronze,0,.034,0,.688,.994,.049,trim,0,-PI/2,0,39)
            for(const s of sides)p(k.moonLeaf,m.bronze,s*.312,.033,0,.583,.765,.034,brass,0,-PI/2,s*PI/2,31)
          }else{
            p(k.dialRim,m.bronze,0,.029,0,1.02,1.02,.1,brass,0,-PI/2,0,32)
            p(k.moon,m.bronze,0,.032,0,.69,.69,.054,trim,0,-PI/2,.85,32)
            p(k.star,m.bronze,.19,.034,-.12,.15,.29,.05,trim,0,-PI/2,0,32)
            for(const s of sides)p(k.vineCrest,m.bronze,0,.033,s*1.05,.49,.98,.036,brass,0,-PI/2,s>0?PI:0,24)
          }
        }
        if(finish==='ice'){
          p(plane,m.edge,0,.014,0,3.45,7.6,1,ice,0,-PI/2)
          for(let j=0;j<7;j++)p(cube,m.glow,.64*sin(j*4),.024,j-3,.032,.008,1.6,0x619da7,j%2?.78:-.82,0,0,32)
        }
      }
      if(t.open)continue
      const station=Math.abs(offset)%3===0
      if(station&&id!==63){
        const textile=finish==='velvet'||id===1||id===2
        const freezes=[44,70,75,76,77,78,79,80,81].includes(id)
        const wineTrade=[5,8,10,18,20,22,28,39,41,46,50,96,99,100].includes(id)
        const copper=[12,13,19,21,25,38,52,56,57,58,60,61,62,64,66,69,71,72,87].includes(id)
        if(textile)chandelier(x,h+5.74,z,1.26)
        const beam=textile||freezes||wineTrade||copper||id===14||id===37||id===68
        if(beam){
          p(cube,m.plain,0,6.886,0,7.754,.321,.333,dark,0,0,0,64)
          for(const s of sides){
            const u=s*3.246
            p(shaft,m.bronze,u,8.728,0,.061,3.749,.061,brass,0,0,0,64)
            p(cube,m.bronze,u,6.887,0,.237,.418,.411,brass)
            p(cube,m.plain,s*2.666,7.471,0,.179,1.711,.209,oak,0,0,s*.764,55)
            if(textile){
              p(k.pennon,m.cloth,u,2.921,0,.566,3.858,1.043,coldRooms.has(id)?teal:wine,0,0,0,52)
              for(const yaw of [0,PI])p(k.crownMark,m.bronze,u,5.628,yaw?-.191:.064,.308,.301,.047,gold,yaw,0,0,31)
            }else if(freezes){
              for(let j=0;j<6;j++){
                const a=s*(3.507-.317*j),l=1.103+.683*cos(j*4.871+offset)
                p(cap,m.bronze,a,6.76-l/2,0,.197,l,.212,j%2?ice:0x5797b3,0,PI,0,36)
              }
            }else if(copper){
              const u=s*2.652
              p(drum,m.bronze,u,5.879,0,.268,2.081,.268,brass)
              for(const y of [5.029,6.323])p(drum,m.bronze,u,y,0,.351,.112,.343,iron)
              p(k.lampBell,m.bronze,u,4.471,0,1.817,1.621,1.817,brass,0,0,0,30)
              p(disc,m.glow,u,4.462,0,.524,.524,1,coldRooms.has(id)?ice:0xffb958,0,PI/2,0,39)
            }else if(wineTrade){
              p(cube,m.plain,u,4.773,0,.987,.132,.59,oak)
              for(const v of sides)p(shaft,m.bronze,u+.446*v,5.831,0,.023,2.091,.023,brass,0,0,0,43)
              for(let j=-1;j<=1;j++){
                p(drum,m.plain,u+j*.268,5.023,0,.072,.389,.072,0xffdba4,0,0,0,23)
                p(flame,m.glow,u+j*.268,5.323,0,.06,.144,.061,0xffd974,0,0,0,30)
              }
            }
          }
        }
      }else if(Math.abs(offset)%3===1){
        p(shaft,m.bronze,0,8.23,0,.033,4.88,.033,iron,0,0,0,54)
        p(k.lampBell,m.bronze,0,5.68,0,1.87,1.29,1.87,brass,0,0,0,34)
        p(disc,m.glow,0,5.665,0,.49,.49,1,coldRooms.has(id)?ice:0xffb363,0,PI/2,0,54)
        p(k.garnet,m.glow,0,5.31,0,.13,.39,.13,0xffc37a,0,0,0,31)
      }
      if(id===14&&!offset){
        // A suspended whale skeleton, with paired ribs tapering aft from
        // the head. The keel and the tips clear the player's normal camera.
        const bone=0xe6ccb2
        p(drum,m.plain,0,6.327,0,.173,11.412,.172,bone,0,PI/2)
        for(const s of sides)p(shaft,m.bronze,0,8.886,4.62*s,.049,5.124,.049,brass,0,0,0,79)
        for(let j=0;j<13;j++){
          const l=1.082-.042*j,v=4.6-j*.772
          p(drum,m.plain,0,6.321,v,.276*l,.293,.271*l,bone,0,PI/2)
          for(const s of sides)p(rib,m.plain,0,6.323,v,l,l,1,bone,s<0?PI:0)
        }
        // The split lower jaw and the eye sockets read in silhouette when
        // approaching along the aisle. Leave the underside of the skull open.
        const skull=join(sides.flatMap(s=>[
          ellipsoid(s*.31,.022,5.183,.59,.539,.654,10),
          tube([[0,.23,5.13],[.756*s,.167,5.691],[.55*s,-.046,6.646],[.112*s,-.347,7.523]],.167),
          tube([[.707*s,.085,5.044],[1.114*s,-.624,5.59],[.791*s,-1.078,6.69],[.071*s,-.771,7.521]],.128),
          tube([[.742*s,.029,5.121],[.946*s,.204,5.592],[1.072*s,-.191,5.933],[.968*s,-.571,5.605]],.112,6,10,true),
          tube([[0,.031,-5.114],[.613*s,.11,-5.628],[1.746*s,.173,-6.461],[.761*s,.219,-6.356],[0,.169,-6.041]],.093),
          tube([[0,.071,-5.566],[.542*s,.177,-5.903],[1.14*s,.201,-6.377]],.057)
        ]))
        p(skull,m.plain,0,6.327,0,1,1,1,bone)
        for(const s of sides)for(let j=0;j<8;j++){
          const u=j/7
          p(cap,m.plain,s*(1.043-.599*u),5.584-.204*u,5.941+1.062*u,.067,.389,.057,bone,0,0,0,29)
        }
      }
    }
  }

  // The condenser's annular feed and the bridge gantries span the walking
  // line overhead. Their supports bear on the vault and the existing rails.
  const condenser=layout.zones.get(63)
  const p=front(put,condenser.x,condenser.h,condenser.z)
  for(const r of [2.45,2.72,2.94])p(k.dialRim,r===2.72?m.glow:m.bronze,0,5.46,0,r,r,2,r===2.72?0x61ebeb:brass,0,PI/2)
  for(let i=0;i<8;i++){
    const a=i*PI/4,u=2.72*sin(a),v=2.72*cos(a)
    p(shaft,m.bronze,u,7.94,v,.052,5.03,.052,brass,0,0,0,64)
    p(k.ferrule,m.bronze,u,5.46,v,.19,.69,.19,gold,a,PI/2)
    p(k.wineDrop,m.glow,u,4.98,v,.08,.32,.08,ice,0,0,0,25)
  }
  const bridge=layout.zones.get(6)
  for(const t of bridge.cells)if([72,85].includes(t.j)){
    const gate=front(put,t.x,t.h,t.z)
    gate(cube,m.plain,0,6.47,0,7.54,.48,.46,dark)
    for(const s of sides){
      gate(cube,m.plain,s*3.67,3.61,0,.24,5.81,.29,oak)
      gate(cube,m.plain,s*2.98,5.62,0,.19,1.92,.22,oak,0,0,s*.78)
      gate(k.dialRim,m.bronze,s*2.41,6.06,0,.51,.51,2.16,brass)
      for(const y of [1.24,4.72,6.29])gate(cube,m.bronze,s*3.67,y,0,.31,.23,.48,brass)
    }
  }
}


// Keep the service runs on the perimeter. The two bays beside a principal
// fitting follow that trade, with shorter runs on the longer side walls.
function serviceBays({layout,put,kit:k,m,cube,drum,flame,lanterns},faces){
  const main=new Map(),busy=new Set(layout.vintage.devices.map(g=>g.trigger))
  for(const wall of faces.values())for(const f of wall.values()){
    if(f.primary)main.set(f.id,f)
    busy.add(f.t)
  }
  const caskHead=join(sides.map(s=>drum.clone().scale(.715,.871,.715).rotateX(PI/2).translate(s*.811,.884,0)))
  const caskBand=join(sides.map(s=>drum.clone().scale(.746,.092,.746).rotateX(PI/2).translate(s*.811,.884,.36)))
  const lamps=join(Array.from({length:7},(_,j)=>drum.clone().scale(.059,.34+.081*(j%3),.059).translate((j-3)*.33,.19+.041*(j%3),0)))
  const bottles=join(Array.from({length:7},(_,j)=>[
    drum.clone().scale(.117,.418,.117).translate((j-3)*.342,.217,0),
    drum.clone().scale(.052,.216,.052).translate((j-3)*.342,.51,0)
  ]).flat())
  const iceStore=join(Array.from({length:4},(_,j)=>k.slab.clone().scale(.718,.471,.68).translate((j-1.5)*.739,.238,0)))
  const oakEnds=join(Array.from({length:4},(_,j)=>cube.clone().scale(3.12-.122*(j%2),.19,.78).translate(0,.118+j*.205,0)))
  const shelves=join([-.48,.49].map(y=>cube.clone().scale(3.257,.121,.857).translate(0,y,0)))
  const bales=join(sides.map(s=>cube.clone().scale(.196,1.832,.861).translate(1.596*s,.98,0)))
  const panel=join(Array.from({length:6},(_,j)=>cube.clone().scale(.513,1.668,.127).translate((j-2.5)*.521,.971,0)))
  const tally=join(Array.from({length:7},(_,j)=>cube.clone().scale(.142,.163,.028).translate((j-3)*.342,.25,.118)))
  const {devices}=layout.vintage
  return (w,t)=>{
    if(w.open||w.stair||w.port||busy.has(t)||t.step||t===t.zone.center||t.sides.some(e=>e.door||e.port))return
    const {id,i,j,h}=t,f=main.get(id)
    const sign=w.cell===t?-1:1,dx=w.nx*sign,dz=w.nz*sign
    const along=(i-f.t.i)*dz+(j-f.t.j)*dx
    const adjacent=dx===f.dx&&dz===f.dz&&Math.abs(along)===1&&(dx?w.x===f.x:w.z===f.z)
    const n=Math.abs((dx?j:i)+3*id+dx+dz)
    if(!adjacent&&(n%4||id===91||t.open))return
    if(devices.some(g=>g.trigger.id===id&&Math.hypot(g.trigger.x-t.x,g.trigger.z-t.z)<8))return
    busy.add(t)
    const {x,z}=w,u=adjacent?-Math.sign(along)*.738:0
    const p=front(put,x,h,z,Math.atan2(dx,dz))
    const trim=coldRooms.has(id)?ice:gold
    const flank=adjacent?f.model:rooms[id][dx?(dx<0?3:5):dz>0?2:4]
    const candle=['wax','wick','cup','seal','blood','crown','keys','flute'].includes(flank)
    const tools=['tools','timber','hoop','nails','screw','blades','saw','hoist','rope','crane','fan','bellows'].includes(flank)
    const pipes=['tank','still','pipes','tide','wheel','siphon','coil','funnel','sieve','dragon','prism'].includes(flank)
    const frozen=['frost','icefall','fish'].includes(flank)||tools&&coldRooms.has(id)
    const cloth=flank==='robe'||flank==='seat'
    const stock=flank==='cask'||flank==='smoke'||flank==='jars'||flank==='ribs'
    const far=adjacent?Math.max(48,f.range):36
    const part=(g,mat,a,b,c,tint,d=far)=>p(g,mat,u+a,b,c,1,1,1,tint,0,0,0,d)
    const wood=(a,b,c,W,H,D,tint=oak)=>p(cube,m.plain,u+a,b,c,W,H,D,tint,0,0,0,far)
    p(k.slab,m.edge,u,.094,.842,3.912,.193,1.056,stone,0,0,0,far)
    if(stock){
      for(const y of [.138,1.752]){
        wood(0,y,.846,3.66,.18,.982,dark)
        part(caskHead,m.plain,0,y,.85,oak)
        part(caskBand,m.bronze,0,y,.85,brass)
        for(const s of sides)p(k.crownMark,m.bronze,u+s*.811,y+.911,1.302,.24,.207,.04,gold,0,0,0,24)
      }
      part(bales,m.plain,0,.11,.819,dark)
      part(bales,m.plain,0,1.713,.819,dark)
      wood(0,3.392,.866,3.73,.165,1.016)
    }else if(pipes){
      for(let i=-2;i<=2;i++){
        const h=3.02-.364*Math.abs(i)
        p(drum,m.bronze,u+i*.569,.193+h/2,.826,.203,h,.217,i%2?brass:iron,0,0,0,far)
        for(const y of [.397,h+.051])p(drum,m.bronze,u+i*.569,y,.826,.25,.142,.252,trim,0,0,0,26)
      }
      for(const y of [.693,1.411])wood(0,y,1.077,3.344,.157,.147,dark)
    }else if(tools||frozen){
      for(let i=0;i<(frozen?3:2);i++)part(frozen?iceStore:oakEnds,frozen?m.edge:m.plain,0,.202+(frozen?.489:.829)*i,.832,frozen?ice:i?oak:dark)
      for(const s of sides)wood(s*1.112,.957,.828,.157,1.601,.842,iron)
    }else{
      part(bales,m.plain,0,.132,.807,dark)
      part(panel,m.plain,0,.162,.539,dark)
      part(shelves,m.plain,0,.719,.841,oak)
      wood(0,2.058,.836,3.599,.169,.982)
      if(cloth){
        for(const i of [-1,0,1]){
          p(k.pennon,m.cloth,u+i*.978,.36,1.016,.423,1.704,.671,wine,0,0,0,far)
          p(k.star,m.bronze,u+i*.978,1.342,1.104,.122,.254,.121,trim,0,0,0,32)
        }
      }else for(const y of [.304,1.284]){
        // Keep the stock visible for as long as the shelves at the end of an aisle.
        part(candle?lamps:bottles,candle?m.plain:m.bronze,0,y,.929,candle?0xffedce:y<1?wine:0x317363)
        if(!candle)part(tally,m.plain,0,y,.929,0xecd4ac,21)
        else for(let j=-3;j<=3;j++)p(flame,m.glow,u+j*.33,y+.461+.081*((j+3)%3),.929,.033,.078,.036,0xffba56,0,0,0,24)
      }
    }
    const height=stock||pipes?3.58:2.251
    p(k.giltRib,m.bronze,u,.26,.541,2.139,5.797,.11,brass,0,0,0,far)
    if(adjacent){
      p(k.slit,m.glass,u,height,.364,.911,5.821-height,.035,ice,0,0,0,53)
      p(k.tracery,m.edge,u,height,.408,.957,5.821-height,.064,stone,0,0,0,32)
    }else{
      p(k.pennon,m.cloth,u,height,.594,.544,5.584-height,.573,coldRooms.has(id)?teal:wine,0,0,0,far)
      p(k.crownMark,m.bronze,u,4.643,.656,.272,.26,.062,trim,0,0,0,29)
    }
    const s=along<0?1:-1
    wood(2.261*s,2.913,.731,.159,.166,.879)
    p(k.lampBell,m.bronze,u+s*2.261,2.619,1.021,1.072,.821,1.062,brass,0,0,0,24)
    p(flame,m.glow,u+s*2.261,2.385,1.021,.132,.309,.134,coldRooms.has(id)?0x7adcff:0xffc16f,0,0,0,42)
    lanterns.push(V(x+dx*1.212+dz*(u+s*2.261),h+2.481,z+dz*1.212-dx*(u+s*2.261)))
    layout.block(x+dx*.846+dz*u,z+dz*.846-dx*u,dx?.55:1.986,dx?1.986:.55,height).layer=h
    return true
  }
}

export function shops(parts){
  const {layout,put,kit:k,m,cube,drum,lanterns}=parts
  // The castle drops small pins at 19 m. Long stays and streams must
  // remain attached to their beams, buckets and spouts across the aisle.
  const shaft=drum.clone()
  const faces=shopFaces(layout),build=trades(parts,shaft)
  const service=serviceBays(parts,faces)
  aisles(parts,shaft)
  const landing=layout.zones.get(65).cells.find(t=>!t.step&&t.links.some(l=>l.to.id===65&&l.to.step))
  build({model:'guardian',primary:true},front(put,landing.x,landing.h,landing.z-3.8))
  lanterns.push(V(landing.x,landing.h+5.1,landing.z-1.31))
  return (w,t)=>{
    const f=faces.get(w)?.get(t)
    if(!f)return service(w,t)
    const {id,x,h,z,dx,dz,primary,model,range}=f
    const r=Math.atan2(dx,dz),p=front(put,x,h,z,r)
    const cold=coldRooms.has(id)
    const trim=cold?ice:gold,cloth=cold?teal:wine
    const ceremonial=['seal','cup','blood','robe','crown','flute','seat','scale','feast','rule'].includes(model)
    const works=['crane','hoist','screw','smoke','blades','saw','timber','tools','nails','hoop','rope','cask','bellows'].includes(model)
    const flags=ceremonial||primary&&[0,15,20,39,41,47,65,78,91,97,99,100].includes(id)
    if(!w.open){
      // A tall niche, with carved mouldings kept in front of the actual masonry.
      if(flags)p(k.ogive,m.plain,0,.22,.334,3.14,7.6,.034,cold?0x284751:0x4c2130,0,0,0,Math.max(61,range))
      p(k.archivolt,m.edge,0,.22,.53,3.11,7.53,.24,stone,0,0,0,Math.max(66,range))
      p(k.giltRib,m.bronze,0,.22,.56,3.07,7.49,.09,brass,0,0,0,Math.max(54,range))
      const glass=cold||['chart','scale','seat','still','feast','tide','wax','flute','wine','taps','cup','jaw'].includes(model)
      if(glass){
        for(const s of sides){
          const u=1.63*s
          p(k.slit,m.glass,u,3.17,.371,.7,3.59,.024,ice,0,0,0,Math.max(49,range))
          p(k.tracery,m.edge,u,3.17,.405,.743,3.6,.04,stone,0,0,0,26)
          p(k.archivolt,m.edge,u,3.17,.47,.76,3.61,.12,stone,0,0,0,Math.max(43,range))
        }
      }
      if(flags){
        p(k.moon,m.bronze,0,6.49,.433,.53,.53,.13,trim,0,0,.79,48)
        p(k.star,m.bronze,.156,6.57,.476,.105,.19,.125,trim,0,0,0,35)
        p(k.vineCrest,m.bronze,0,5.38,.42,.76,.69,.036,brass,0,0,0,33)
      }
      if(works){
        p(cube,m.plain,0,5.193,.842,6.027,.249,.339,dark)
        for(const s of sides){
          p(cube,m.plain,s*2.331,4.579,.754,.211,1.771,.246,oak,0,0,s*.764)
          p(cube,m.bronze,s*2.716,5.197,.842,.239,.297,.373,brass)
        }
      }else if(!flags){
        p(k.slit,m.glass,0,4.739,.397,.666,2.481,.027,ice,0,0,0,48)
        p(k.tracery,m.edge,0,4.739,.427,.671,2.503,.038,stone,0,0,0,32)
        p(k.giltRib,m.bronze,0,4.739,.473,.69,2.477,.047,brass,0,0,0,33)
      }
      for(const s of sides){
        const u=2.86*s
        p(k.clusteredPier,m.edge,u,0,.52,.22,5.48,.23,stone,0,0,0,49)
        for(const y of [.17,4.97,5.32])p(cube,m.bronze,u,y+.073,.52,.535,.141,.546,brass,0,0,0,33)
        if(flags){
          p(cube,m.bronze,u,5.3,.81,1.03,.078,.083,gold)
          p(k.pennon,m.bronze,u,2.06,.787,.443,3.24,.43,brass,0,0,0,39)
          p(k.pennon,m.cloth,u,2.18,.82,.387,3.12,.43,cloth,0,0,0,56)
          p(k.star,m.bronze,u,3.47,.87,.129,.244,.17,trim,0,0,0,34)
          p(k.crownMark,m.bronze,u,4.14,.856,.235,.28,.044,trim,0,0,0,31)
        }
      }
      if(primary){
        p(shaft,m.bronze,0,8.43,1.83,.037,4.34,.037,iron,0,0,0,Math.max(46,range))
        p(k.lampBell,m.bronze,0,5.99,1.83,1.77,1.39,1.77,brass,0,0,0,Math.max(39,range))
        p(k.garnet,m.glow,0,5.71,1.83,.26,.43,.23,0xffdb85,0,0,0,Math.max(46,range))
      }
    }
    const height=build(f,p)
    for(const s of sides){
      const u=2.25*s,y=ceremonial?3.64:works?2.827:2.47
      p(cube,m.bronze,u,y+.34,1.06,.106,.107,.79,brass,0,0,0,35)
      p(k.lampBell,m.bronze,u,y+.14,1.39,.72,.72,.72,brass,0,0,0,38)
      p(k.garnet,m.glow,u,y-.27,1.39,.149,.44,.15,cold?0x61e4fe:0xffb449,0,0,0,Math.max(44,range))
      p(drum,m.bronze,u,y-.27,1.39,.213,.068,.213,brass,0,0,0,28)
      for(const j of sides)p(drum,m.bronze,u+j*.165,y-.04,1.39,.021,.448,.021,iron,0,0,0,22)
      if(primary||s===1)lanterns.push(V(x+dx*1.58+dz*u,h+y,z+dz*1.58-dx*u))
    }
    layout.block(x+dx*1.02,z+dz*1.02,dx?.81:2.52,dx?2.52:.81,height).layer=h
    return true
  }
}
