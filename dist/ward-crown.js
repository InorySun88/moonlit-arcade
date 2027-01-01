import * as T from './vendor/three.js'
import {PI,join,tube} from './geometry.js'
import {front} from './outer-gate.js'

const rooms=[],doors=[],landings=[],shortcuts=[],decor={}
// Read each survey from the inner wall outwards. Rows advance north,
// columns west. Repeated numbers are one open hall, with no internal door.
function survey(north,west,level,rows,register,out=rooms){
  const cells=new Map()
  for(const [i,row] of rows.entries())for(const [j,id] of row.entries()){
    if(!id)continue
    if(!cells.has(id))cells.set(id,[])
    cells.get(id).push([north+i,46-west-j])
  }
  for(const [id,name,en,type,props,h=level] of register){
    const tiles=cells.get(id),us=tiles.map(t=>t[0]),vs=tiles.map(t=>t[1])
    const u=Math.min(...us),v=Math.min(...vs),w=Math.max(...us)-u+1,d=Math.max(...vs)-v+1
    const mask=tiles.length===w*d?null:tiles.map(([a,b])=>[a-u,b-v])
    out.push([id,name,u,v,w,d,mask,type,en,h])
    if(props)decor[id]=props.split(' ')
  }
}
function path(...ids){
  for(let i=1;i<ids.length;i++)doors.push([ids[i-1],ids[i]])
}

// Royal workshops. The dry line carries a billet from the weigh-house
// to the die. The other aisle follows the water back to the armoury.
survey(51,5,0,[
  [753,753,754,754,755,755,756,756,757,758,758],
  [752,752,752,754,755,755,759,759,757,758,758],
  [750,750,751,751,751,760,760,760,761,761,762],
  [763,763,751,751,751,760,760,764,764,764,762],
  [765,765,766,751,767,767,768,768,764,769,769],
  [765,765,766,766,767,770,770,768,771,771,772],
  [773,773,774,774,774,770,770,775,775,775,772],
  [776,776,777,774,778,778,778,775,779,779,779]
],[
  [750,'交剑口','Blade Exchange','通道','spears standard'],
  [751,'王家大锻厅','Royal Trip Hammer','战斗','anvil bellows forge'],
  [752,'验银长案','Assay Table','通道','chalice bottles'],
  [753,'王铸银锭藏','Crown Bullion','宝箱'],
  [754,'秤砣间','Hanging Weights','通道','chain hook'],
  [755,'松炭库','Pine Charcoal Store','战斗','kindling kiln'],
  [756,'煤烟风道','Soot Flue','通道','chimney'],
  [757,'灰衣匠人席','Ashsmiths’ Bench','休息','bench'],
  [758,'无主铸印','The Unclaimed Die','宝箱'],
  [759,'失蜡作坊','Lost Wax Workshop','通道','waxpot seal'],
  [760,'火钳议庭','Court of Tongs','精英','brazier armor'],
  [761,'试斩场','Proofing Floor','战斗','dummy hide'],
  [762,'送丧车道','Bier Passage','通道','davit'],
  [763,'回水闸亭','Tailrace Lodge','通道','pump'],
  [764,'废刃分拣台','Rejected Steel','通道','snapped shards'],
  [765,'守炉人灯室','Furnace Keeper’s Lamp','休息','hearth lantern'],
  [766,'引泉肘管','Spring Elbow','通道','pipe gutter'],
  [767,'沉锋淬池','Quenching Pool','战斗','cistern bucket'],
  [768,'磨轮坊','Grinding Mill','通道','wheel'],
  [769,'蒙眼试剑坛','Blindfold Trial','宝箱','dummy votive'],
  [770,'鳞纹抛光室','Fishscale Polish','通道','mirror mortar'],
  [771,'剑衣绣坊','Scabbard Embroidery','通道','needlework dryer'],
  [772,'缚剑坡','Bound Blade Ramp','楼梯'],
  [773,'雨水井栏','Rain Curb','通道','well'],
  [774,'铸名回廊','Inscription Gallery','战斗','rubbing tablet'],
  [775,'象牙柄作坊','Ivory Hilts','通道','antler bench'],
  [776,'水神小祠','Well Guardian','宝箱','spring'],
  [777,'奉剑阶','Offering Steps','楼梯'],
  [778,'敕造文库','Royal Commissions','通道','scroll shelf'],
  [779,'匠首遗赠','Master Smith’s Bequest','宝箱']
])
path(750,751,752,754,755,756,757,758)
path(752,753)
path(755,759,760,751)
path(767,770,778,774,777)
path(756,759)
path(760,761,762)
path(760,764,769)
path(764,768,770,775,779)
path(767,768)
path(775,771,764)
path(751,766,765,763)
path(773,765)

path(771,772)

// The grave road lies one storey below the forges. Both descents enter
// through a straight bay. The two coffin lifts at the far end are stairs.
survey(51,5,2,[
  [780,780,781,781,782,782,783,783,783,784],
  [780,780,781,785,785,786,786,786,787,784],
  [788,788,785,785,789,789,789,786,787,790,790,790],
  [791,791,792,792,789,789,789,793,793,790,794,794],
  [791,791,795,796,796,789,797,797,798,798,794,794],
  [799,799,795,796,796,800,800,797,798,798,801],
  [802,802,802,803,803,800,804,804,805,805,801],
  [806,806,806,803,807,807,807,808,808,805,801],
  [  0,  0,809,803,807,807,807,808]
],[
  [780,'无鞘者长眠所','Tomb of the Unsheathed','宝箱'],
  [781,'铅棺作坊','Lead Coffins','通道','press coffer'],
  [782,'纳骨小拱','Arch of Bones','通道','ossuary'],
  [783,'白盐敷剑房','Salted Blades','战斗','saltvault spears'],
  [784,'无声誓坛','Vow of Silence','宝箱','votive'],
  [785,'陈尸石台','Laying Out Slab','通道','flagstone urn'],
  [786,'移灵暗道','The Bearers’ Turn','通道','torch hook'],
  [787,'哑铃绳廊','Muffled Bell Pull','通道','rope bell'],
  [788,'垂幕下阶','Pall Stair','楼梯',null],
  [789,'佩剑殉葬厅','Hall of Entombed Swords','精英','armor ossuary tattered'],
  [790,'背誓者囚龛','Oathbreaker Cells','战斗','portcullis chain'],
  [791,'吊唁人席','Mourners’ Seats','祭坛','pew'],
  [792,'枯花门','Withered Garland','休息','rose'],
  [793,'灵车侧洞','Hearse Tunnel','通道','wheel'],
  [794,'遗骨下的誓书','Oath Beneath the Bones','宝箱'],
  [795,'洗剑渠','Blade Runnel','通道','basin gutter'],
  [796,'白骨围场','Bone Enclosure','战斗','ribwall shield'],
  [797,'伴葬铠库','Funeral Armour','通道','salute armor'],
  [798,'守墓者柴屋','Sexton’s Hearth','通道','hearth kindling'],
  [799,'背棺阶','Pallbearer Steps','楼梯',null],
  [800,'墓志拓印房','Epitaph Press','通道','rubbing tablet'],
  [801,'耳语夹墙','Whispering Wall','休息','alcove censer'],
  [802,'纸灯巡廊','Paper Lantern Walk','通道','lantern'],
  [803,'铁杉葬道','Hemlock Way','休息','coffer candelabrum'],
  [804,'裂石穴','Riven Stone','通道','fracture'],
  [805,'归魂曲室','Requiem Stall','通道','organ harp'],
  [806,'封椁礼台','Closing of the Tomb','通道','thurible shrine'],
  [807,'引魂天井','Well of Souls','通道','wing stained'],
  [808,'焚香祭器库','Incense Treasury','宝箱'],
  [809,'眠者升阶','Sleepers’ Ascent','楼梯',null]
])
// Keep the Pall Stair release on a side loop past the tomb, not beside the new main aisle.
path(785,781,780,788)
path(781,782,783,784)
path(783,786,789)
path(786,787,790,794)
path(790,793,789)
path(785,792,791)
path(795,799)
path(796,789)
path(797,798,801,805,804,800,796)
path(797,804)
path(800,807,808)
path(795,802,806,809)
path(802,803,807)

// Broken Sword. Two stairs flank the great blade; the choir can be reached
// from the nave, the funeral procession or the palace garden.
survey(51,5,4,[
  [  0,  0,810,811,811,811,811,812,813,813,813],
  [  0,  0,810,810,814,814,815,812,815,813,813],
  [  0,  0,816,816,814,814,815,815,815,818,818],
  [819,819,816,820,820,820,817,821,821,822,822],
  [823,823,823,820,820,820,824,824,821,822,822],
  [825,825,823,820,820,820,824,826,826,827,827],
  [825,825,828,828,820,829,829,826,830,830,827],
  [  0,831,831,828,832,832,829,833,833,830,830],
  [  0,834,834,835,832,832,836,836,833,837,837],
  [  0,  0,  0,835,835,838,838,836,  0,837,837],
  [  0,  0,  0,  0,  0,839,839,839]
],[
  [810,'守誓人上阶','Oathkeeper Rise','楼梯'],
  [811,'青金石门廊','Lapis Porch','通道','arch shrine'],
  [812,'侍剑官上阶','Sword Bearer Rise','楼梯'],
  [813,'换袍所','Vesting Chamber','通道','screen torn'],
  [814,'膝印祷席','Worn Kneelers','休息','pew votive'],
  [815,'剑格列柱廊','Quillon Colonnade','战斗','standard salute'],
  [816,'碎刃门厅','Hall of Splinters','通道','shards window'],
  [817,'抬剑甬道','Processional Arch','通道','arch'],
  [818,'白衣司祭堂','White Sacristy','通道','scroll silverurn'],
  [819,'王旗门楼','Banner Gatehouse','通道','eagle winch'],
  [820,'断剑圣堂','Sanctuary of the Broken Sword','精英','stained wing salute'],
  [821,'残冠礼拜席','Broken Crown Oratory','祭坛','crown votive'],
  [822,'斋戒者食堂','Fasting Hall','通道','banquet chalice'],
  [823,'归乡圣母像','Lady of Homecomings','休息','candelabrum'],
  [824,'司祭宣誓处','Cantor’s Pulpit','通道','scroll pew'],
  [825,'圣油封匣','Chrism Reliquary','宝箱'],
  [826,'琴弦风箱室','Choir Bellows','通道','bellows harp'],
  [827,'玫瑰经廊','Rosary Walk','通道','rose censer'],
  [828,'渡鸦唱诗席','Raven Choir','通道','feather organ'],
  [829,'亡者唱诗席','Choir of the Departed','战斗','organ urn'],
  [830,'夜祷回廊','Nocturne Cloister','通道','vespers'],
  [831,'星火烛坊','Star Candle Workshop','通道','waxpot candelabrum'],
  [832,'无锋祭坛','Altar of the Blunt Blade','祭坛','votive spears'],
  [833,'风琴背廊','Organ Loft','通道','pipe'],
  [834,'蜡泪藏龛','Wax Tears','宝箱'],
  [835,'祓剑侧堂','Chapel of Purification','战斗','font thurible'],
  [836,'高窗抄经室','Clerestory Scriptorium','通道','scroll window'],
  [837,'离宫客席','Summer Palace Guesthouse','休息','hearth bench'],
  [838,'主教内堂','Prelate’s Parlour','通道','portrait throne'],
  [839,'被删去的圣名','The Erased Name','宝箱']
])
path(810,811,814,816,819)
path(817,815,812)
path(814,815,818,813,815)
path(815,821,822,827,830,837)
path(820,823)
path(823,825)
path(820,824,826,833,830)
path(820,828,831,834)
path(820,829,832,835,828)
path(829,836,838,839)
path(835,838)
path(833,836)

// Two shafts pierce the garden floor. The winter beds on the upper
// terrace wrap back around the fountain, with a balcony over the chapel.
survey(51,5,6,[
  [  0,  0,840,841,841,842,845,845],
  [843,843,840,841,841,844,845,845,845,845,846],
  [843,847,847,848,848,844,845,849,849,846,846],
  [850,850,847,848,851,851,851,849,849,852,852],
  [850,850,853,853,851,851,851,854,854,854,852],
  [855,855,859,856,851,851,851,857,857,858,858],
  [855,859,859,856,856,851,860,860,857,858,858],
  [861,861,862,863,863,863,866,864,864,865],
  [861,861,862,862,863,866,866,864,865,865],
  [  0,  0,867,867,867,866,868,868,868],
  [  0,  0,  0,869,869,869]
],[
  [840,'蔷薇根阶','Rose Root Steps','楼梯'],
  [841,'王后花房','Queen’s Conservatory','通道','bower trellis'],
  [842,'萤火石梯','Firefly Stair','楼梯',null],
  [843,'侍女摘花径','Handmaids’ Walk','通道','rose fan'],
  [844,'洗尘台阶','Cleansing Stair','楼梯'],
  [845,'白羽鸟苑','White Feather Aviary','战斗','cage nest perch'],
  [846,'鹞鹰台','Hawk Stand','通道','eagle feather'],
  [847,'宫人茶寮','Tea Pavilion','休息','kettle stools'],
  [848,'破镜妆阁','Cracked Looking Glass','通道','mirror shards'],
  [849,'空笼小院','Empty Cages','通道','rookery'],
  [850,'侍酒侧门','Cupbearers’ Postern','通道','chalice bottles'],
  [851,'月桂泉庭','Laurel Fountain Court','精英','spring bower'],
  [852,'引泉陶坊','Potters of the Spring','通道','urn kiln'],
  [853,'舞鞋更衣间','Dancers’ Wardrobe','通道','screen fan'],
  [854,'睡莲水渠','Lily Rill','通道','spillway basin'],
  [855,'绯藤长架','Scarlet Pergola','战斗','vineyard'],
  [856,'月影棋亭','Moon Shadow Gazebo','通道','bench stools'],
  [857,'驯鹿饮池','The Hind’s Pool','通道','antler basin'],
  [858,'鹿角猎宫','Hart Lodge','休息','hearth antler'],
  [859,'观雪轩','Snow Viewing Pavilion','楼梯','loggia'],
  [860,'冰窖石阶','Icehouse Stair','楼梯'],
  [861,'宫廷画舫厅','Painted Barge Hall','通道','portrait gallery'],
  [862,'银杏高台','Ginkgo Terrace','通道','trellis vane'],
  [863,'冬日舞榭','Winter Ballroom','战斗','harp stained'],
  [864,'霜叶花坛','Frost Garden','通道','rime bower'],
  [865,'初雪遗簪','First Snow Hairpin','宝箱',null],
  [866,'取冰吊楼','Ice Hoist','楼梯',null],
  [867,'雪中宴席','Banquet in Snow','通道','banquet silverurn'],
  [868,'石榴树下','Under the Pomegranate','祭坛','rose votive'],
  [869,'王后未寄的信','The Queen’s Unsent Letter','宝箱',null]
])

path(840,841)
path(848,853)
path(847,843)
path(842,844,851,848)
path(845,846,852,854,851)
path(844,845,849,854)
path(847,850,855,859,861)
path(853,851,856,853)
path(854,857,858,852)
path(851,860,866,864,865)
path(866,868,864)
path(866,867,869)
path(867,862,863,867)
path(859,862)
path(38,754)
path(765,86,799)
path(791,87,823)
path(819,88,843)
path(839,50)
path(763,750)
path(772,769)
path(777,776)
path(809,803)
path(812,813)
path(837,833)
path(842,841)
path(861,855)
landings.push(...[[757,758,52],[765,766,56],[795,799,56],[814,815,53],[823,820,56],[840,841,52],[844,845,53],[859,862,-7],[862,863,59],[864,866,59],[815,812,52],[765,86,55],[799,86,56],[791,87,54],[823,87,55],[819,88,54],[843,88,53]])
shortcuts.push([762,758,'送丧车栅'],[788,791,'帷幕暗门'],[798,793,'陪葬者铁扉'],[810,816,'守誓侧门'],
  ...[[774,766,'铸名回门'],[776,773,'水祠回门'],[791,795,'洗剑回门'],[819,823,'王旗回门'],
    [817,820,'抬剑回门'],[840,843,'花房回门']].map(([a,b,name])=>[a,b,name,undefined,true]))
// The furnace stair uses the existing east bay of the lamp room and well.
// One bay is a public water aisle; the parallel bay is the stair approach
// from the shrine. Preserve both room footprints and every saved cell ID.
// Only the three new ordinary apertures: their jambs protrude a little farther
// than the old wall. A valid v7 shoulder save can walk out but never walk back in.
export const newRoyalDoor=(a,b)=>a===780&&b===788||a===785&&b===792||a===816&&b===819
const furnaceBays=new Set([765,773,776])
export const royalBay=(a,b)=>{
  if(!a||!b||a.h!==0||b.h!==0||!furnaceBays.has(a.id)||!furnaceBays.has(b.id))return
  const u=Math.min(a.u,b.u),v=Math.min(a.v,b.v)
  if(a.u===b.u&&v===40&&u>=55&&u<=57)return 'screen'
  if(a.v===b.v&&v===41&&(u===56||u===57))return 'portal'
}
// First-ascent spine only, using stable room/cell IDs (never a whole room tag).
// Each weight preserves the corresponding old eligible walk in 7.6 m bays.
// These are distance budgets, not probability or reward modifiers. Side rooms,
// fixed fights, the return latches and a completed ascent keep their usual rules.
const royalAscent=[
  [86,6/20,
    [[754,1],[755,2,1],[756,2,1],[759,1],[760,1],[764,3],[768,1,2],[770,1,3],[778,1,2,3],[774,1,2,3],[777,1],[776,1,2],[773,2],[765,4,2]]],
  [87,4/23,
    [[799,2,1],[795,2],[802,1],[803,2,1],[807,3,2],[800,3,2],[796,3,1],[789,6,5,4,1],[786,2,1],[783,2,3],[782,1,2],[781,1],[785,2,3],[792,1,2],[791,1,2]]],
  [88,2/25,
    [[823,3,2,1,4],[820,9,8,7,4],[824,2,1],[826,2,3],[833,2,1],[830,2,1],[827,2,1],[822,3,4,2],[821,1],[815,3,4,5],[814,3,4],[816,1,2,3],[819,1,2]]],
  [22,3/28,
    [[843,3,2,1],[847,2],[850,1,3],[855,1],[859,3,2],[862,1,3,2],[863,4],[867,1],[866,4,3,2,1],[860,2],[851,7,8,5,2],[844,2,1],[842,1],[841,1,2,4],[840,2,1]]]
]
const royalPace=royalAscent.map(([,scale],i)=>{
  const completed=royalAscent.slice(i).map(([room])=>'0:'+room)
  return {scale,complete:s=>completed.some(key=>s.visited[key])}
})
export function markRoyalAscent(zones){
  for(const [i,[,,sections]] of royalAscent.entries())for(const [room,...cells] of sections){
    for(const tile of zones.get(room).cells)if(cells.includes(tile.cell))tile.zone.workshopPace=tile.workshopPace=royalPace[i]
  }
}
export const plan={rooms,doors,landings,halls:rooms.map(r=>r[0]),shortcuts,decor}


// After the strike. Same coordinates as the surveys above, with west on the
// left as seen from the breach. Voids create no tiles, rooms or map pins.
// The three old half-landings now bear on the west piers. Two remnants of
// the side aisle (793 and 812) carry the descent and second ascent.
const survivors=[]
const remnants=[
  [
    [758,758,757,756,756,755,755,754,754,753,753],
    [758,758,757,759,759,755,755,754,752,752,752],
    [762,761,761,760,760,760,755,751,751,750,750],
    [762,  0,764,764,760,760,  0,751,751,763,763],
    [769,769,764,  0,  0,  0,  0,  0,  0,765,765],
    [772,771,771,  0,  0,  0,  0,  0,  0,765,765],
    [772,775,  0,  0,  0,  0,  0,  0,  0,773,773],
    [779,779,779,  0,  0,  0,  0,  0,  0,776,776]
  ],[
    [  0,784,783,783,783,782,782,781,781,780,780],
    [  0,784,787,786,786,786,785,785,781,780,780],
    [  0,  0,787,786,789,789,  0,  0,  0,788,788],
    [  0,  0,790,794,  0,  0,  0,  0,  0,799,799],
    [801,798,  0,  0,  0,  0,  0,  0,  0,791,791],
    [801,798],
    [793,805],
    [  0,805,805]
  ],[
    [813,813,813,811,811,811,811,811,810],
    [813,813,  0,  0,815,814,814,810,810],
    [818,818,815,815,815,814],
    [812,822],
    [  0,822],
    [  0,827,827],
    [  0,830],
    [830,830],
    [837,837,  0,836],
    [837,837,836,836,838,838,835,835],
    [  0,  0,  0,839,839,839]
  ],[
    [  0,  0,  0,845,845,842,841,841,840],
    [846,  0,  0,845,845,844,841,841,840,843,843],
    [846,846,846,846,  0,  0,  0,843,843,843,843],
    [852,852],
    [852],
    [858,858],
    [858,858],
    [  0,865],
    [  0,865,865],
    [  0,  0,868,868,868,867,867,867],
    [  0,  0,  0,  0,  0,869,869,869]
  ]
]
for(const [i,rows] of remnants.entries()){
  const ids=new Set(rows.flat())
  const labels=rooms.filter(([id])=>ids.has(id)).map(([id,name,,,,,,type,en])=>
    [id,name,en,type,null,id===793||id===812?3:2*i])
  survey(51,5,i*2,rows.map(row=>[...row,...Array(11-row.length).fill(0)].reverse()),labels,survivors)
}
export function forgeLanding(r){
  const spot={86:[54,32],87:[57,33],88:[52,33]}[r[0]]
  return spot?[r[0],r[1],...spot,1,1,null,...r.slice(7)]:r
}
const passages=[
  [38,754,751,750,763,765,773,776],[754,752,753],[799,791],
  [751,755,759,756,757,758],[759,757,761],[760,761,762,769,772,779,775,771,764,760],
  [755,756],[759,760],[761,86,798,805,87,827,830,793,801,812,818,813,88,845,842,841,840],
  [787,790,794],[787,786,789],[786,783,784],[783,782,781,780,788],[781,785],
  [818,815,814,811,810],[827,822],[830,837,836,838,835],[838,839,50],[836,839],
  [845,846,852,858,865,868,867,869],[842,844,845],[841,843]
]
export const ruinedCrown={rooms:survivors,halls:survivors.map(r=>r[0]),decor,
  doors:passages.flatMap(p=>p.slice(1).map((b,i)=>[p[i],b])),
  landings:[[750,763,-6],[763,765,-6],[765,773,-6],[757,761,-13],[841,840,52],[841,843,-8],[827,830,-14]],
  shortcuts:shortcuts.filter(([a])=>a===762||a===840)}

// The rear shrine was sheared off with the first impact. The surviving side
// niche bends off the west side of the rain curb, away from the shear;
// keep both historic room-cell identities, particularly the one chest at :2.
export const shrineFallCrown={...ruinedCrown,
  rooms:survivors.map(r=>r[0]===776?[...r.slice(0,2),57,39,2,1,null,...r.slice(7)]:r),
  landings:[...ruinedCrown.landings,[773,776,57]]}

const sides=[-1,1],quarter=PI/2
const brass=0xba7850,gold=0xffd080,steel=0xb8c9e3,iron=0x393243,ivory=0xe7d9cb,obsidian=0x25263b
const ember=new T.Color(4.6,.74,.11),lilac=new T.Color(1.29,.63,2.57)
const frost=new T.Color(.36,1.87,3),jade=new T.Color(.29,2.08,.98)

export function buildWing({layout,put,kit:k,m,cube,drum,disc,ring}){
  // The centres of the four crossing bays lie between the walking axes.
  // Position from actual cells so the carvings follow the floor datum.
  function crossing(id,u,west,rx,rz){
    const {x,z,h}=layout.zones.get(id).cells.find(t=>t.u===u&&t.v===46-west)
    layout.block(x-3.8,z-3.8,rx,rz,8.9).layer=h
    return front(near,x-3.8,h,z-3.8)
  }
  function near(g,mat,x,y,z,w,h,d,c,r,rx,rz){
    put(g,mat,x,y,z,w,h,d,c,r,rx,rz,32)
  }

  // Read the destination on the right jamb: crossed hammers, a barrow,
  // a split sword or a laurel. The gate and chest have separate heraldry.
  const leaf=new T.OctahedronGeometry(1)
  const badges=[
    join(sides.flatMap(s=>[cube.clone().scale(.07,.83,.057).rotateZ(s*.62),
      cube.clone().scale(.42,.18,.094).translate(0,.36,0).rotateZ(s*.62)])),
    join([cube.clone().scale(.89,.12,.073).translate(0,-.31,0),
      ...[-1,0,1].map(i=>leaf.clone().scale(.12,i?.39:.49,.081).translate(.28*i,i?-.06:.05,0))]),
    join([k.brokenBlade.clone().scale(.89,.91,.09).translate(0,-.38,.09),
      k.bladeTip.clone().scale(.89,.91,.09).translate(.06,-.26,.09),
      cube.clone().scale(.69,.078,.1).translate(0,-.285,.04)]),
    join(sides.flatMap(s=>[-1,0,1].map(i=>leaf.clone().scale(.12,.27,.08)
      .rotateZ(-s*.75).translate(s*(.21-i*i*.038),.29*i,0))))
  ]
  const hues=[ember,lilac,frost,jade]
  const relics={753:k.crownMark,758:k.ratchet,779:badges[0],780:badges[2],794:k.moon,
    808:k.urn,825:k.wineDrop,834:k.star,839:k.sun,865:k.vineCrest,869:k.pinion}
  for(const {x,z,angle,cell,other,base,stair} of layout.arches){
    if(stair||cell.id<750||cell.id>869||other.id<750||other.id>869)continue
    for(const [dest,r] of [[other,angle],[cell,angle+PI]]){
      const j=Math.floor((dest.id-750)/30)
      if(relics[dest.id]){
        // Frame the heirloom on the far wall. Leave the whole floor free
        // for the physical chest, including its lid and the opening pose.
        const dx=dest.x-x,dz=dest.z-z
        let end=dest,next
        while((next=layout.at(end.x+2*dx,end.z+2*dz,end.h))?.id===dest.id)end=next
        const p=front(near,end.x+dx,base,end.z+dz,r)
        p(k.ogive,j===0?m.ruby:m.glass,0,.54,.46,2.33,8.31,.043,ivory)
        p(k.archivolt,m.edge,0,.54,.59,2.33,8.31,.14,steel)
        p(k.giltRib,m.bronze,0,.54,.63,2.33,8.31,.06,gold)
        p(disc,m.plain,0,4.17,.69,1.63,1.63,1,obsidian)
        for(const w of [1.47,1.67])p(ring,m.bronze,0,4.17,.73,w,w,1.51,gold)
        const glyph=relics[dest.id]
        if(!glyph.boundingBox)glyph.computeBoundingBox()
        const {min,max}=glyph.boundingBox,scale=2.04/Math.max(max.x-min.x,max.y-min.y)
        p(glyph,m.glow,-(min.x+max.x)*scale/2,4.17-(min.y+max.y)*scale/2,.94,scale,scale,.16,hues[j])
        continue
      }
      const p=front(near,x,base,z,r)
      p(k.escutcheon,m.bronze,2.98,1.19,.69,.41,1.07,.102,gold)
      p(k.escutcheon,m.plain,2.98,1.26,.708,.356,.949,.075,obsidian)
      p(badges[j],m.glow,2.98,1.79,.739,.541,.59,.473,hues[j])
    }
  }

  // The ram is caught halfway through a strike. Four guides continue
  // through the crosshead to the ceiling and frame the strip of hot steel.
  const ram=crossing(751,53,7,2.46,1.73)
  ram(k.plinth,m.edge,0,0,0,2.44,.37,1.7,iron)
  ram(k.plinth,m.bronze,0,.36,0,2.32,.11,1.59,brass)
  ram(k.slab,m.bronze,0,1.08,0,2.39,1.24,1.66,iron)
  ram(k.slab,m.bronze,0,1.79,0,2.95,.34,1.94,steel)
  ram(cube,m.glow,0,2.06,0,3.34,.2,.43,ember)
  ram(k.slab,m.bronze,0,4.48,0,2.65,2.99,1.95,iron)
  for(const s of sides){
    for(const a of sides){
      ram(k.clusteredPier,m.bronze,s*1.92,.45,a*1.22,.22,9,.22,brass)
      for(const y of [.56,5.42,8.74])ram(drum,m.bronze,s*1.92,y,a*1.22,.32,.22,.32,gold)
    }
    for(const y of [1.12,4.49]){
      const rot=s<0?PI:0,b=s*(y<2?.84:.99)
      ram(k.ratchet,m.bronze,0,y,b,y<2?1.14:2.68,y<2?1.14:2.68,1.2,brass,rot)
      ram(k.crownMark,m.glow,0,y-.19,b+s*.09,.37,.44,.068,ember,rot)
    }
    ram(k.slab,m.bronze,1.93*s,5.79,0,.71,.52,3.09,steel)
  }
  ram(k.slab,m.bronze,0,5.78,0,4.19,.42,2.16,brass)
  ram(drum,m.bronze,0,7.63,0,.75,3.72,.75,iron)
  for(const y of [3.12,5.32,5.99])ram(cube,m.bronze,0,y,0,2.77,.16,2.02,gold)
  for(let i=0;i<8;i++)ram(drum,m.bronze,0,6.27+i*.412,0,.85,.134,.85,brass)

  // Trial of the smiths. One pan carries a billet, the other a crown.
  const scale=crossing(760,53,10,2.66,1.12)
  scale(k.plinth,m.edge,0,0,0,1.09,.45,1.06,obsidian)
  scale(k.clusteredPier,m.bronze,0,.43,0,.256,5.47,.27,brass)
  scale(k.slab,m.bronze,0,5.42,0,4.36,.16,.19,gold,0,0,.214)
  scale(k.garnet,m.glow,0,5.94,0,.24,.83,.26,ember)
  for(const s of sides){
    const y=3.41+s*.42,x=1.93*s
    scale(k.basin,m.bronze,x,y-.27,0,.568,.394,.568,brass)
    for(const a of sides)scale(drum,m.bronze,x+.29*a,y+1.03,0,.035,2.079,.035,gold,0,0,.282*a)
    if(s<0)scale(k.slab,m.bronze,x,y+.16,0,.88,.29,.409,steel)
    else scale(k.crownMark,m.glow,x,y+.09,0,.562,.61,.15,ember)
  }

  if(layout.curtain?.ruins)return // The tombs, censer, blade and garden fell into the breach.

  // Paired tombs. Three blades have been driven through each
  // basalt lid; only the visors remain above the foot of the tomb.
  for(const w of [23,24]){
    const t=crossing(789,53,w-14,1.66,2.39)
    t(k.plinth,m.edge,0,0,0,1.57,.38,2.34,obsidian)
    t(k.plinth,m.edge,0,.37,0,1.28,.96,2.07,iron)
    t(k.plinth,m.bronze,0,1.29,0,1.37,.08,2.13,brass)
    t(k.plinth,m.edge,0,1.37,0,1.42,.21,2.19,obsidian)
    t(k.helm,m.bronze,0,2.11,1.24,.51,.51,.56,steel)
    t(k.visorLip,m.bronze,0,1.72,1.24,.51,.51,.56,brass)
    t(k.visorSlit,m.glow,0,2.09,1.24,.51,.51,.56,lilac)
    for(const s of sides){
      t(k.escutcheon,m.bronze,0,.35,s*2.16,.53,1.03,.12,brass,s>0?0:PI)
      t(k.star,m.glow,0,.87,s*2.18,.22,.39,.21,lilac,s>0?0:PI)
    }
    for(const i of [-1,0,1]){
      const y=i?3.68:5.02,a=i*.85
      t(leaf,m.bronze,a,(y+1.15)*.5,-.91,.23,(y-1.15)*.5,.13,steel)
      t(cube,m.bronze,a,y,-.91,.787,.12,.16,gold)
      t(drum,m.bronze,a,y+.31,-.91,.077,.65,.077,iron)
      t(leaf,m.glow,a,y+.71,-.91,.113,.19,.113,lilac)
    }
  }

  const censer=crossing(807,58,9,1.59,1.59)
  censer(k.plinth,m.edge,0,0,0,1.55,.43,1.55,obsidian)
  censer(k.clusteredPier,m.edge,0,.43,0,.81,1.56,.81,iron)
  censer(k.abacus,m.bronze,0,1.98,0,1.24,.37,1.24,gold)
  censer(k.urn,m.edge,0,2.35,0,4,4,4,ivory)
  for(const s of sides){
    censer(s>0?k.pinion:k.leftPinion,m.bronze,s*.53,3.64,0,1.3,3.53,.76,gold)
    censer(k.garnet,m.glow,0,4.36,s*.1,.25,2.61,.29,lilac)
  }

  // An illuminated fracture between the sword and its tip, visible from
  // both choir doors. The halo goes behind the blade, the guard in front.
  const blade=crossing(820,55,8,2.28,2.28)
  for(const [y,w,h,c] of [[0,2.26,.23,obsidian],[.22,1.99,.34,steel],[.55,1.8,.11,gold],[.66,1.44,.73,iron],[1.38,1.58,.17,ivory]]){
    blade(drum,m.edge,0,y+h/2,0,w,h,w,c)
  }
  blade(drum,m.bronze,0,2.13,0,.18,1.24,.18,brass)
  for(let i=0;i<7;i++)blade(drum,m.bronze,0,1.67+.15*i,0,.211,.047,.211,gold)
  const quillon=tube([[-2.04,3.3,0],[-1.36,2.72,0],[0,2.79,0],[1.36,2.72,0],[2.04,3.3,0]],.126)
  blade(quillon,m.bronze,0,0,0,1,1,1,gold)
  for(const s of sides){
    const angle=s<0?PI:0
    blade(k.brokenBlade,m.bronze,0,2.76,.154*s,4.34,5.91,.155,ivory,angle)
    blade(k.bladeTip,m.bronze,.12,3.44,.12*s,4.34,5.91,.13,steel,angle)
    blade(k.star,m.glow,0,6.59,.177*s,.13,.69,.18,frost,angle)
    blade(k.crownMark,m.bronze,0,2.47,.24*s,1.11,.91,.18,gold,angle)
    blade(k.garnet,m.glow,0,2.46,.34*s,.19,.71,.16,frost)
    blade(ring,m.bronze,0,6.31,s*.61,2.29,2.29,1.77,gold,0,.21*s)
    blade(ring,m.bronze,0,6.31,s*.61,2.09,2.09,1.33,brass,0,.21*s)
    for(let i=0;i<7;i++)blade(s>0?k.pinion:k.leftPinion,m.edge,s*.31,2.13-.12*i,0,
      .713,2.45-.22*i,.25,i%2?steel:ivory,0,0,-s*(.27+i*.14))
  }

  // Curving bronze branches and water jets share one casting per motif.
  const pool=crossing(851,54,9,2.55,2.55)
  const branches=[],leaves=[],jets=[]
  for(let i=0;i<8;i++){
    const a=i*PI/4,y=i%2?4.29:5.77
    branches.push(tube([[0,1.11,0],[.41,2.87,.42],[1.64,y-.77,.33],[2.19,y,0]],.084,5,9).rotateY(a))
    jets.push(tube([[0,3.34,0],[.84,3.69,0],[1.43,2.72,0],[1.66,1.14,0]],.033,5,11).rotateY(a+PI/8))
    for(let j=0;j<4;j++)for(const sign of sides)leaves.push(leaf.clone().scale(.18,.48,.081)
      .rotateX(sign*.94).rotateZ(-.53).translate(1.55+j*.253,y-.68+j*.29,.31*sign).rotateY(a))
  }
  pool(k.plinth,m.edge,0,0,0,2.54,.26,2.54,obsidian)
  pool(k.basin,m.edge,0,.22,0,2.04,1.25,2.04,ivory)
  pool(disc,m.tide,0,1.27,0,2.04,2.04,1,0x59ccd5,0,-quarter)
  pool(ring,m.bronze,0,1.38,0,2.37,2.37,2,gold,0,quarter)
  pool(k.clusteredPier,m.bronze,0,1.18,0,.31,5.4,.31,brass)
  pool(join(branches),m.bronze,0,0,0,1,1,1,gold)
  pool(join(leaves),m.plain,0,0,0,1,1,1,0x38a385)
  pool(join(jets),m.glow,0,0,0,1,1,1,jade)
  pool(k.garnet,m.glow,0,6.13,0,.49,1.71,.49,jade)
  for(let i=0;i<3;i++)pool(ring,m.bronze,0,6.91,0,1.14,1.14,1.46,gold,PI*i/3,.29)
}
