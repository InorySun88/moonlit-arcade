import {map,halls} from './rooms.mjs'
import fs from 'node:fs'
// A room is assigned by its actual function, never ID modulo N. Empty passage/sightline is a decision, not a randomly missing prop.
export const families={
  ferrule:['FERRULE / 旌旗座','绿锈铜、暗槽、楔键',.58,.62,.075,[7,8,10,12,35,39,41,58,60,70,74,83,111,129,155,165,176,187,221,253,256,268,270,288]],
  gauge:['GAUGE / 钟形样规','烧黑陶、两道青铜规弧、轴钉',1.4,2.35,.095,[90,112,235,245,301,313]],
  hitch:['TACK / 马具系缰座','锻铁短环、旧皮垫、四枚铆钉',.69,.82,.16,[15,17,18,29,85,120,145,166,233,275,299]],
  seal:['DIE / 印模拓板','蜡红泥印、黄铜阴纹外框、登记刻槽',.78,1.06,.105,[23,30,44,51,59,93,114,188,238,274,289]],
  measure:['RULE / 校准基线','黑青石、失泽铜纵尺、银尺格',.51,1.65,.063,[50,87,95,100,101,104,106,109,110,116,117,237,240,244,248,303,306]],
  repair:['CRAMP / 旧拼石扣','浅石面、两枚燕尾锻铁扣、填缝灰',.82,1.25,.065,[19,21,28,32,64,67,73,76,80,81,123,136,154,159,160,173,184,209,224,242,249,264,273,295,309]],
  tally:['TALLY / 旗卫交班签','青铜签板、错排配额签、替换插孔',.63,1.04,.09,[4,6,16,24,26,49,61,75,82,86,119,124,138,143,146,162,177,182,232,239,257,260,265,277,280,286,292,297,302]],
  mortuary:['REGISTER / 棺位铭刻','深玄武岩、嵌银名条、单侧残铆',.57,1.12,.066,[196,197,200,203,205,207,211,215,218,219]],
  loading:['TREAD / 绞索磨轨','铁平导板、双平行磨沟、沉头螺栓',.91,1.75,.079,[14,55,57,68,88,94,105,115,118,139,164,181,192,231,247,259,282,307,311]],
  votive:['VOW / 誓仪供盘','青石与金嵌线、熄蜡、小型盛灰杯',.58,.79,.17,[2,9,34,42,69,72,121,134,147,171,180,212,225,227,229,252,269,281,308]]
}
// Five candidates rejected by independent rays into the pre-existing rendered meshes (centre + four corners).
const occupied=new Map([[4,'原门房陈设顶 +0.906m'],[143,'已有广场装饰带 +0.044m'],[155,'旗官密道地面嵌饰 +0.022m'],[219,'既有宝库陈设 +0.844m'],[268,'桥缘嵌条 +0.022m']])
const selected=new Map(Object.entries(families).flatMap(([k,v])=>v[5].map(id=>[id,k])))
const half=3.8,n=v=>Math.round(v*1000)/1000
export const proposal=[],rooms=[]
const protectedFeatures=new Map([[0,'主入口与外城交接'],[1,'时计塔接口'],[5,'圣堂前庭轴线'],[20,'主塔入口'],[37,'圣堂屋脊轮廓'],[43,'礼拜堂门面'],[45,'封印房事件'],[46,'镜影房事件'],[47,'遗忘房事件'],[48,'翼卫列像入城主景'],[52,'日轮广场中心仪式图'],[63,'藏兵室事件交互'],[71,'宽阶与三道门的受旗视野'],[96,'裂钟环庭的既有巨钟'],[103,'悬锤中心机关'],[151,'西天秤'],[152,'天平横梁'],[153,'东天秤'],[172,'王垒高处全景'],[190,'天坠绞盘通行线'],[201,'沉棺门'],[202,'悬棺阵'],[204,'葬室石棺'],[206,'无名者墓场列棺'],[208,'葬钟室核心'],[214,'垂直风井与采光'],[250,'折锋王庭远景'],[254,'双王战斗场地']])
for(const r of map.zones.values()){
 const c=r.cells,e=map.arches.filter(g=>g.cell.id===r.id||g.other.id===r.id),g=e.map(p=>[n(p.x),n(p.z),p.cell.id===r.id?p.other.id:p.cell.id,n(p.nx),n(p.nz)]),ports=map.ports.filter(p=>p.room===r.id).map(p=>[n(p.cell.x+p.nx*3.8),n(p.cell.z+p.nz*3.8),p.to])
 const kind=selected.get(r.id),family=families[kind],props=[],C=c.map(t=>[n(t.x),n(t.z),n(t.h)]),notes=[]
 const bounds=[Math.min(...C.map(t=>t[0]))-half,Math.max(...C.map(t=>t[0]))+half,Math.min(...C.map(t=>t[1]))-half,Math.max(...C.map(t=>t[1]))+half].map(n)
 let reason=protectedFeatures.get(r.id)?'保留：'+protectedFeatures.get(r.id):r.type==='楼梯'||/梯|阶|桥|梁|檐|栈|廊|道/.test(r.name)?'保留 '+r.name+' 的通路和对景；不在狭长行走面加陈设。':'保留 '+r.name+' 的现有建筑与互动焦点；让相邻节点承担细节，避免每房堆满。'
 if(kind){
  const anchors=[],[,,w,l,h]=family
  function add(x,z,rot,t){
   const cc=Math.cos(rot),ss=Math.sin(rot)
   const corners=[[-w/2,-l/2],[w/2,-l/2],[w/2,l/2],[-w/2,l/2],[0,0]].map(([a,b])=>[x+a*cc+b*ss,z-a*ss+b*cc])
   if(corners.some(([a,b])=>map.at(a,b,t.h)?.id!==r.id||Math.abs(map.floor(a,b,false,t.h)-t.h)>.025||!map.clear(a,b,.13,0,t.h)))return
   // Existing game doorway reserves its own width; 4.75 m clearance is measured to the nearest envelope, not just its centre.
   const door=Math.min(...g.concat(ports).map(([a,b])=>Math.hypot(a-x,b-z)))-Math.hypot(l,w)/2
   if(door<4.75)return
   const clearance=Math.min(...c.map(q=>Math.hypot(q.x-x,q.z-z)))-Math.hypot(l,w)/2
   if(clearance<1.48)return
   anchors.push({id:r.id,k:kind,x:n(x),z:n(z),y:n(t.h),r:n(rot),door:n(door),clearance:n(clearance)})
  }
  if(r.id===70){for(const z of [-226.55,-228,-229.45])add(-17.3,z,0,c.find(t=>t.x===-15.2&&t.z===-228));props.push(...anchors)}
  else if(r.id===90){add(85.35,-116.25,0,c.find(t=>t.x===83.6&&t.z===-114));props.push(...anchors)}
  else{
  const walls=map.walls.filter(p=>p.cell.id===r.id||p.other?.id===r.id)
  for(const e of walls){
   if(e.port||e.gate||e.stair||e.shortcut)continue
   const a=e.cell.id===r.id?1:-1,t=a===1?e.cell:e.other,nx=a*e.nx,nz=a*e.nz
   // Signed lateral offsets give an asymmetrical, worked edge rather than lining every cell up along its centre.
   for(const u of [-1.91,1.91,0])add(e.x-nx*1.18-nz*u,e.z-nz*1.18+nx*u,Math.atan2(nz,nx),t)
  }
  anchors.sort((a,b)=>Math.min(11,b.door)+b.clearance-(Math.min(11,a.door)+a.clearance)||a.x-b.x||a.z-b.z)
  if(anchors.length)props.push(anchors[0])
  }
  if(props.length)reason=family[0]+'：'+family[1]+'。保留最接近的门口和中轴。';else reason='退回留白：'+family[0]+' 在当前房体没有兼顾门缘、路中净空与水平落点的位置。'
 }
 if(occupied.has(r.id)){props.length=0;reason='保留既有饰面：'+occupied.get(r.id)+'；不叠加新配件。'}
 proposal.push(...props)
 rooms.push({id:r.id,name:r.name,type:r.type,en:r.en,C,g,ports,bounds,covered:halls.has(r.id)&&r.height>=0?6.16:null,crypt:r.id>=193&&r.id<=220,y:n(r.height),props,reason})
}
if(process.argv.includes('--emit'))fs.writeFileSync(new URL('../../dist/avenue-room-detail-points.js',import.meta.url),'// Generated from the approved room elevations: node design/avenue02/placement.mjs --emit\nexport const placements='+JSON.stringify(proposal.map(p=>[p.id,p.k,p.x,p.y,p.z,p.r]))+'\n')
