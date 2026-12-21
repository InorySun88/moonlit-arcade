import {PI,V,sin,cos,join,tube,ellipsoid} from './geometry.js'
import {front} from './outer-gate.js'
import {inlays} from './cellar-inlay.js'
import {walls} from './cellar-walls.js'
import {elevations} from './cellar-elevations.js'
import {trades} from './cellar-trades.js'

// Focal wall, aisle finish, then the north, east, south and west elevations.
// A dash leaves the through span open at either end of the suspended bridge.
const rooms=[
  null,                                  // 0 折桥门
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
].map(row=>row?.split(' '))

const compass='NESW',sides=[-1,1],gold=0xeeb866,brass=0xbd8246,iron=0x383343
const oak=0x854427,dark=0x44241e,wine=0x8b172e,teal=0x246d76,stone=0x98909a
const ice=0x9cdbea
const coldRooms=new Set([9,21,27,44,51,53,58,59,63,66,69,70,71,72,73,75,76,77,79,80,82,85])

// A fitting always belongs to one walk cell. When the footprint narrows,
// keep the complete left-to-right order on the remaining counter space.
function group(f,available){
  const row=walls[f.id][compass.indexOf(f.dir)]
  const get=i=>available.find(a=>a.dir===f.dir&&a.t.i===f.t.i+f.dz*i&&a.t.j===f.t.j+f.dx*i)
  const fit=(a,...keys)=>({t:a.t,w:a.w,keys,shift:a.pier?-1.23:0})
  const [left,mid,right]=row
  if(mid==='sluice')return [fit(f,'own')]
  if(mid==='door'||mid==='aisle'||mid==='curtain'){
    for(const s of sides){
      const t=f.t.zone.cells.find(t=>t.i===f.t.i+f.dz*s&&t.j===f.t.j+f.dx*s&&!t.step)
      const w=t?.sides.find(e=>e.door&&!e.stair&&!e.gate&&e.nx===(e.cell===t?-f.dx:f.dx)&&e.nz===(e.cell===t?-f.dz:f.dz))
      const end=get(s*2)
      if(!w||!end)continue
      const door={w,t,keys:[mid]}
      return s<0?[fit(end,left),door,fit(f,right)]:[fit(f,left),door,fit(end,right)]
    }
  }
  const a=get(-1),b=get(1)
  if(f.id===60&&f.dir==='N'&&get(-2)&&b)return [fit(get(-2),left),fit(f,mid),fit(b,right)]
  // At the cup repair shop and the filter landing the centre is a live
  // passage. Use both jambs and leave the actual opening clear.
  if(!a&&!b&&(f.id===28&&f.dir==='E'||f.id===88&&f.dir==='N')){
    if(get(2))return [fit(f,left,mid),fit(get(2),right)]
    if(get(-2))return [fit(get(-2),left),fit(f,mid,right)]
  }
  const centre=fit(f,mid)
  if(!a)centre.keys.unshift(left)
  if(!b)centre.keys.push(right)
  return [...(a?[fit(a,left)]:[]),centre,...(b?[fit(b,right)]:[])]
}

export function shopFaces(layout){
  const faces=new Map(),solid=new Set(layout.walls)
  const controls=new Set(layout.vintage.devices.map(g=>g.trigger))
  const {bridge}=layout.vintage
  for(const zone of layout.zones.values()){
    if(!rooms[zone.id])continue
    const {id}=zone,[focus,,...models]=rooms[id],candidates=[]
    for(const t of zone.cells)if(t!==zone.center&&!t.step&&!controls.has(t))for(const w of t.sides){
      if(!solid.has(w)||w.stair||w.port||w.open==='rack')continue
      // Offset the rigging display to clear the lifting bridge's pivot.
      const pier=id===17&&t.i===-1&&t.j===75&&w.nz
      if(!pier&&w.open==='rift'&&w.nz&&Math.abs(w.x-bridge.x)<bridge.width*1.5&&
        (t.j===bridge.cell.j||t.j===bridge.other.j))continue
      const sign=w.cell===t?-1:1,dx=w.nx*sign,dz=w.nz*sign
      const dir=dx?(dx>0?'W':'E'):(dz>0?'N':'S')
      const back=t.links.some(({to})=>to.id===id&&!to.step&&to.i===t.i+dx&&to.j===t.j-dz)
      const along=Math.abs((t.i-zone.i)*dz+(t.j-zone.j)*dx)
      const dist=Math.hypot(t.i-zone.i,t.j-zone.j)
      const axial=dir===focus&&(id===39||id===42)
      const kitchen=id===1&&(dir==='N'&&t.i===-13&&t.j===0||dir==='E'&&t.i===-10&&t.j===-4)
      // Leave the inside corner free for the shorter return wall.
      if(id===93&&dir==='W'&&t.j===61)continue
      const corner=dir==='E'&&(id===54&&t.j===55||id===60&&t.j===65)
      const score=(kitchen||corner?-100:0)+dist+along*(axial?8:.6)+(w.open?9:0)+(back?0:6)
      candidates.push({id,x:w.x,z:w.z,h:t.h,dir,dx,dz,score,w,t,back,pier})
    }
    const reserved=new Set()
    // First give the hero piece its sightline, then allow the free walls to
    // use the longest contiguous run left. Never consume the last available
    // bay of a perpendicular side at a corner.
    const dirs=focus+compass.replace(focus,'')
    const fixed=[0,1,6,7,9,14,15,17,27,30,39,40,42,48,53,59,63,65,73,75,84,85,91,97,100].includes(id)
    for(const dir of dirs){
      const model=models[compass.indexOf(dir)]
      if(model==='-')continue
      const matched=candidates.filter(q=>q.dir===dir&&!reserved.has(q.t))
      const rest=dirs.slice(dirs.indexOf(dir)+1).split('').filter(c=>models[compass.indexOf(c)]!=='-')
      const future=rest.map(c=>candidates.filter(q=>q.dir===c&&!reserved.has(q.t)))
      const available=matched.filter(f=>future.every(set=>set.some(other=>f.t!==other.t)))
      for(const f of available){
        f.bays=group(f,available)
        if(dir!==focus||!fixed){
          f.score-=f.bays.length*8+(f.bays.some(a=>a.w.door)?12:0)
        }
      }
      available.sort((a,b)=>a.score-b.score)
      const pair=dir===focus&&id===15
      for(const [n,f] of available.slice(0,pair?2:1).entries()){
        if(!faces.has(f.w))faces.set(f.w,new Map())
        const primary=dir===focus&&!n
        const range=Math.max(primary?48:40,Math.ceil(Math.max(...f.bays.map(({w})=>Math.hypot(w.x-zone.x,w.z-zone.z)))+7))
        Object.assign(f,{primary,model,range})
        for(const a of f.bays)if(!a.w.door)reserved.add(a.t)
        faces.get(f.w).set(f.t,f)
      }
    }
  }
  return faces
}

// The player walks along cell centres. Trace the longer unbroken aisle through
// the arrival point, ending at the actual landings, not the bounding rectangle.
function aisles({layout,put,kit:k,m,cube,plane,drum,disc,chandelier,flame,cap},shaft,paving){
  function tile(x,y,z,angle=0){
    const emit=front(put,x,y,z,angle)
    return (g,mat,u,v,...rest)=>emit(g,v<=.15?paving.underfoot(mat):mat,u,v,...rest)
  }
  const cleats=join(Array.from({length:9},(_,i)=>cube.clone().scale(2.84,.02,.18).translate(0,.017,(i-4)*7.6/9)))
  const rib=tube([[0,0,0],[.821,-.178,0],[1.362,-.547,.151],[1.629,-1.331,.054],[1.342,-2.416,.212],[.887,-2.879,.383]],.091,6,17)
  for(const zone of layout.zones.values()){
    const {id,center,h}=zone
    if(!rooms[id]){
      for(const t of zone.cells){
        if(t.step||t.mirror||t.rear||t.ladder||t.sides.some(w=>w.port))continue
        const deck=id===101||id===121
        if(!deck&&t!==center&&!t.open)continue
        const medal=t===center&&(zone.type==='休息'||zone.type==='宝箱'||id===109||id>=127)
        paving.floor(tile(t.x,h,t.z),id,deck?'deck':'brass',medal,zone.type==='休息',id===126||id>=135)
      }
      continue
    }
    const [,finish]=rooms[id]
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
    const cross=across.length>along.length*1.22&&id!==42&&id!==2,aisle=cross?across:along
    const trim=coldRooms.has(id)?ice:gold
    for(const t of aisle){
      const {x,z}=t,offset=cross?t.i-zone.i:t.j-zone.j
      const p=tile(x,h,z,cross?PI/2:0)
      const protectedFloor=t===center&&(zone.type==='休息'||[27,30,59].includes(id))||layout.vintage.devices.some(g=>g.trigger===t)||t.sides.some(w=>w.port)
      if(id===91){
        if(t===center)paving.floor(p,id,finish,true,false,false)
        continue
      }
      paving.floor(p,id,finish,!offset,protectedFloor,coldRooms.has(id))
      if(finish==='deck'){
        if([72,85].includes(t.j)){
          p(plane,m.carpet,0,.055,0,3.372,4.627,1,0xe99881,0,-PI/2)
          for(const s of sides){
            p(cube,m.bronze,1.577*s,.067,0,.041,.009,4.541,brass)
            p(cube,m.bronze,0,.067,2.227*s,3.136,.009,.039,brass)
            p(k.vineCrest,m.bronze,0,.073,s*.39,.746,1.112,.03,gold,0,-PI/2,s<0?0:PI)
          }
        }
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
        const velvet=finish==='velvet',width=velvet?2.89:2.317
        if(velvet&&!protectedFloor)p(plane,m.carpet,0,.015,0,width*2,7.6,1,0xf69b83,0,-PI/2)
        for(const s of sides){
          if(finish==='edge')p(plane,m.carpet,s*2.76,.014,0,1.44,7.6,1,0xc97669,0,-PI/2)
          for(const u of [width-.21,width-.13])p(cube,m.bronze,s*u,.024,0,.031,.009,7.6,trim)
          p(k.star,m.bronze,s*(width-.17),.033,0,.168,.27,.052,trim,0,-PI/2,0,38)
        }
        if(!protectedFloor&&offset&&offset%3===0){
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
      }
      if(t.open)continue
      const station=Math.abs(offset)%3===0
      if(station&&id!==63){
        const textile=finish==='velvet'||id===1||id===2
        const freezes=[44,70,75,76,77,79,80].includes(id)
        const wineTrade=[5,8,10,18,20,22,28,39,41,46,50,78,81,96,99,100].includes(id)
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
              p(drum,m.bronze,u,6.392,0,.217,1.125,.217,brass)
              for(const y of [6.096,6.635])p(drum,m.bronze,u,y,0,.291,.108,.292,iron)
              p(k.lampBell,m.bronze,u,5.539,0,1.431,1.483,1.431,brass,0,0,0,30)
              p(disc,m.glow,u,5.536,0,.411,.411,1,coldRooms.has(id)?ice:0xffb958,0,PI/2,0,39)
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
      }else if(Math.abs(offset)%3===1&&!t.sides.some(e=>e.nx&&cross||e.nz&&!cross)){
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

  // Continuous runners under the two rows of long counting tables.
  const tax=layout.zones.get(2)
  for(const s of sides){
    const p=tile(tax.x+(s-.5)*7.6,tax.h,tax.z+3.8)
    p(plane,m.carpet,0,.013,0,5.128,21.982,1,0xe99788,0,-PI/2)
    for(const v of sides){
      for(const x of [2.176,2.411])p(cube,m.bronze,v*x,.024,0,.043,.012,21.381,brass)
      p(cube,m.bronze,0,.024,v*10.697,4.879,.013,.047,brass)
      p(k.vineCrest,m.bronze,0,.036,v*9.831,.478,.694,.03,gold,0,-PI/2,v<0?0:PI)
    }
  }
  // The north serving line and the tied-back south door meet the original
  // east-west carpet at the dining tables. Keep the rest seal uncovered.
  for(const t of layout.zones.get(1).cells){
    const i=t.i+15,row=t.j+10
    if(row<5||row>10)continue
    if(row===8){
      if(i===-7){
        const p=tile(t.x,t.h,t.z,PI/2)
        for(const s of sides){
          p(k.vineCrest,m.bronze,0,.034,s*.59,.822,1.106,.031,gold,0,-PI/2,s<0?0:PI)
          for(const u of sides){
            p(k.volute,m.bronze,u*.571,.038,.498*s,.528,.639,.031,brass,0,-PI/2,.751*u*s+(s<0?PI:0))
            p(k.star,m.bronze,u*1.516,.041,s*1.361,.137,.227,.031,gold,0,-PI/2)
          }
        }
        p(k.crownMark,m.bronze,0,.043,.062,.414,.341,.03,gold,0,-PI/2,PI)
      }
      if(i!==1&&i!==2)continue
      const p=tile(t.x,t.h,t.z),s=i===1?1:-1
      p(plane,m.carpet,0,.02,s*3.265,3.53,1.07,1,0xfdb194,0,-PI/2)
      for(const u of sides)p(cube,m.bronze,u*1.627,.032,s*3.265,.077,.016,1.07,gold)
      continue
    }
    if(i!==(row<8?1:2))continue
    const p=tile(t.x,t.h,t.z)
    p(plane,m.carpet,0,.021,0,3.53,7.6,1,0xfdb194,0,-PI/2)
    for(const s of sides){
      for(const x of [1.566,1.666])p(cube,m.bronze,s*x,.029,0,.041,.007,7.601,gold)
      for(let j=-4;j<=4;j++){
        const z=j*.833
        p(k.star,m.bronze,s*1.477,.036,z,.086,.157,.027,brass,0,-PI/2,.217*j,32)
      }
      p(k.vineCrest,m.bronze,0,.034,s*.833,.496,.757,.03,brass,0,-PI/2,s<0?0:PI)
      for(const k2 of sides){
        p(k.volute,m.bronze,.493*k2,.037,.51*s,.388,.553,.026,brass,0,-PI/2,.78*k2*s+(s<0?PI:0),37)
        p(k.moonLeaf,m.bronze,.888*k2,.036,.842*s,.268,.527,.031,gold,0,-PI/2,k2*s*.984,37)
      }
    }
    p(k.dialRim,m.bronze,0,.035,0,.497,.497,.061,brass,0,-PI/2)
    p(k.star,m.bronze,0,.038,0,.374,.432,.034,gold,0,-PI/2)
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
    for(const a of [0,PI]){
      const arch=front(put,t.x,t.h,t.z,a)
      arch(k.pennon,m.cloth,0,4.753,.278,.981,1.809,.451,wine)
      arch(k.moon,m.bronze,0,5.931,.457,.468,.468,.042,gold,0,0,.916,58)
      arch(k.vineCrest,m.bronze,0,5.213,.477,.206,.298,.041,gold,0,0,0,49)
      for(const s of sides){
        arch(cube,m.bronze,1.972*s,6.48,.268,2.856,.083,.059,brass)
        for(let j=0;j<4;j++)arch(k.moonLeaf,m.bronze,s*(1.22+j*.468),6.476,.337,.136,.189,.043,gold,0,0,s*.622,41)
        arch(k.lampBell,m.bronze,2.356*s,4.794,.289,.939,.991,.927,brass)
        arch(k.garnet,m.glow,2.356*s,4.57,.292,.132,.41,.127,0xffb96b)
        arch(shaft,m.bronze,2.356*s,5.676,.303,.026,1.211,.026,brass)
      }
    }
    for(const s of sides){
      gate(cube,m.plain,s*3.67,3.61,0,.24,5.81,.29,oak)
      gate(cube,m.plain,s*2.98,5.62,0,.19,1.92,.22,oak,0,0,s*.78)
      gate(k.dialRim,m.bronze,s*2.41,6.06,0,.51,.51,2.16,brass)
      for(const y of [1.24,4.72,6.29])gate(cube,m.bronze,s*3.67,y,0,.31,.23,.48,brass)
    }
  }
}


export function shops(parts,furniture){
  const {layout,put,drum,lanterns}=parts
  // The castle drops small pins at 19 m. Long stays and streams must
  // remain attached to their beams, buckets and spouts across the aisle.
  const shaft=drum.clone()
  const faces=shopFaces(layout),build=trades(parts,shaft)
  const paving=inlays(furniture)
  const fit=elevations(parts,faces,build,coldRooms,furniture,paving)
  aisles(parts,shaft,paving)
  const landing=layout.zones.get(65).cells.find(t=>!t.step&&t.links.some(l=>l.to.id===65&&l.to.step))
  build({model:'guardian',primary:true},front(put,landing.x,landing.h,landing.z-3.8))
  lanterns.push(V(landing.x,landing.h+5.1,landing.z-1.31))
  return fit
}
