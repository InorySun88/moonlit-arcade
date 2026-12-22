import * as T from './vendor/three.js'
import {PI,join,tube,grid} from './geometry.js'

const rooms=[],doors=[]
function room(id,name,en,u,east,w,d,type,h,mask=null){
  rooms.push([id,name,u,46+east,w,d,mask,type,en,h])
}
function path(...ids){
  for(let i=1;i<ids.length;i++)doors.push([ids[i-1],ids[i]])
}

room(600,'香灰门廊',"Ashen Porch",42,-5,1,2,'休息',0)
room(601,'执绋人集会厅',"Hall of Pallbearers",41,-8,2,3,'战斗',0,[[1,2],[1,1],[1,0],[0,2],[0,1]])
room(602,'卸剑处',"Peace Bonds",42,-10,1,2,'通道',0)
room(603,'辎重交接所',"Waggoners' Exchange",41,-13,2,3,'通道',0,[[1,2],[1,1],[1,0],[0,2],[0,1]])
room(604,'寄名门房',"Keeper of Names",38,-4,4,1,'通道',0)
room(605,'挽幛织坊',"Mourning Looms",41,-10,1,3,'战斗',0)
room(606,'鸟嘴医师寓所',"Physician's Lodgings",40,-13,2,1,'通道',0)
room(607,'覆面纱廊',"Veiled Ambulatory",39,-7,3,3,'通道',0,[[2,2],[1,2],[1,1],[1,0],[0,0]])
room(608,'封唇祭坛',"Altar of Sealed Lips",39,-9,2,2,'祭坛',0)
room(609,'银钉棺坊',"Silvernail Joinery",39,-12,2,3,'战斗',0,[[1,2],[1,1],[1,0],[0,2],[0,1]])
room(610,'遗孤的暖炉',"Orphans' Hearth",39,-6,1,2,'休息',0)
room(611,'送葬马厩',"Black Stables",38,-13,2,2,'通道',0)
room(612,'垂幡长街',"Street of Bowed Banners",38,-9,1,5,'战斗',0)
room(613,'鸦羽车棚',"Raven Coach House",37,-11,2,2,'通道',0,[[1,1],[1,0],[0,0]])
room(614,'洗骨泉室',"Bonewash Spring",36,-5,2,2,'战斗',0)
room(615,'南门大灵堂',"South Gate Catafalque",35,-8,3,3,'精英',0,[[2,2],[2,1],[2,0],[1,2],[1,1],[1,0],[0,1]])
room(616,'领唱席',"Precentor's Stall",37,-10,1,2,'通道',0)
room(617,'末车候廊',"Last Carriage Hall",36,-13,2,2,'通道',0)
room(618,'无字碑园',"Garden of Blank Stelae",35,-11,2,3,'战斗',0,[[1,2],[1,1],[1,0],[0,2],[0,1]])
room(619,'白蜡滴阶',"Tallow Steps",34,-5,2,2,'楼梯',0,[[1,1],[1,0],[0,0]])
room(620,'挽歌手的妆奁',"Cantor's Casket",34,-7,2,2,'宝箱',0,[[1,1],[0,1],[0,0]])
room(621,'勒马石亭',"Hitching Shrine",35,-12,1,2,'休息',0)
room(622,'辙痕坡',"Rutted Descent",34,-13,2,1,'楼梯',0)
room(623,'负棺阶',"Bier Stair",34,-8,2,1,'楼梯',0)
room(624,'驭者的空鞍',"Coachman's Empty Saddle",34,-12,1,4,'宝箱',0)
room(625,'门枢地厅',"Hall of Pivots",32,-8,2,4,'通道',0,[[1,3],[1,2],[1,1],[1,0],[0,3]])
room(626,'停柩石廊',"Bier Vault",32,-10,2,2,'精英',0)
room(627,'断轴车阵',"Broken Axles",32,-13,2,3,'休息',0,[[1,2],[1,1],[1,0],[0,2]])
room(628,'渡河钱铺',"Ferryman's Mint",31,-8,2,3,'战斗',0,[[1,2],[1,1],[1,0],[0,2]])
room(629,'归土礼拜所',"Chapel of Dust",32,-13,1,2,'宝箱',0)
room(630,'棺底夹层',"False Coffin Floor",31,-9,1,3,'宝箱',0)

room(631,'归营验印所',"Counterseal Lodge",43,-6,1,3,'通道',0)
room(632,'退伍者食堂',"Veterans' Mess",44,-5,1,2,'休息',0)
room(633,'抚恤金柜台',"Widows' Counter",45,-5,2,2,'通道',0,[[1,1],[1,0],[0,1]])
room(634,'缺席者小堂',"Chapel of the Absent",47,-5,2,3,'祭坛',0,[[0,0],[0,1],[0,2],[1,0],[1,1]])
room(635,'剪徽厅',"Hall of Shorn Crests",46,-8,2,3,'通道',0,[[1,2],[1,1],[1,0],[0,2]])
room(636,'退旗窄梯',"Retiring Stair",48,-6,2,1,'楼梯',0)
room(637,'旧军邮站',"Field Post",49,-9,1,3,'休息',0)
room(638,'点烽游廊',"Beacon Walk",48,-12,2,3,'通道',0,[[1,2],[1,1],[1,0],[0,1]])
room(639,'百夫长的欠饷',"Centurion's Arrears",49,-14,1,2,'宝箱',0)
room(640,'狼烟楼',"Tower of Smoke",49,-17,1,3,'战斗',0)
room(641,'死信间',"Dead Letters",48,-8,1,2,'宝箱',0)
room(642,'擂鼓阶',"Drummers' Stair",47,-10,2,2,'楼梯',0,[[1,1],[1,0],[0,1]])
room(643,'传令桥',"Dispatch Bridge",48,-14,1,3,'通道',0)
room(644,'黑箭弩台',"Black Bolt Battery",48,-17,1,2,'战斗',0)
room(645,'追猎阶',"Chase Stair",47,-18,2,1,'楼梯',0)
room(646,'空甲点兵场',"Muster of Empty Suits",46,-14,2,4,'精英',0,[[1,3],[1,2],[1,1],[1,0],[0,3],[0,2],[0,1]])
room(647,'放弦坡',"Bowstring Ramp",47,-15,2,1,'楼梯',0)
room(648,'折枪演武厅',"Broken Lance Hall",46,-9,1,3,'通道',0)
room(649,'磨刀巷',"Honing Alley",45,-10,3,1,'战斗',0)
room(650,'拒马工棚',"Cheval de Frise",45,-16,3,3,'通道',0,[[2,0],[1,2],[1,1],[1,0],[0,2]])
room(651,'军犬训场',"Warhound Run",45,-18,3,2,'通道',0,[[2,1],[1,1],[1,0],[0,1],[0,0]])
room(652,'薪饷案牍房',"Paymaster's Ledger",45,-6,1,2,'通道',0)
room(653,'逃兵审判庭',"Court of Deserters",44,-9,2,3,'精英',0,[[1,2],[1,1],[1,0],[0,1]])
room(654,'百盾横廊',"Hall of a Hundred Shields",45,-13,1,3,'战斗',0)
room(655,'溃兵宿舍',"Dormitory of the Routed",44,-16,2,2,'休息',0,[[1,1],[1,0],[0,1]])
room(656,'旧伤诊所',"Scar Ward",44,-7,1,2,'通道',0)
room(657,'冷炊营厨',"Cold Kitchens",44,-10,1,2,'通道',0)
room(658,'车轮修铺',"Wheelwright's Bay",43,-12,2,2,'通道',0)
room(659,'皮甲晾房',"Curing Loft",44,-14,1,2,'通道',0)
room(660,'马蹄铁铺',"Farrier's Smithy",44,-18,1,3,'战斗',0)
room(661,'缝入绷带的信',"Letter in the Linen",43,-8,1,2,'宝箱',0)
room(662,'酸面包窖',"Sourdough Pantry",43,-10,1,2,'通道',0)
room(663,'鞍匠背廊',"Saddler's Walk",43,-8,1,2,'通道',-2)
room(664,'橡木岗亭',"Oak Sentry Box",43,-10,1,2,'休息',-2)
room(665,'倒毙的战马',"Fallen Chargers",42,-12,2,2,'战斗',-2)
room(666,'送骑旧关',"Cavalry Postern",42,-10,1,3,'通道',-2)

room(667,'聆风亭',"Wind Pavilion",49,-15,1,2,'休息',-2)
room(668,'猎月祭坛',"Altar of the Hunter's Moon",49,-17,1,2,'祭坛',-2)
room(669,'染血的猎冠',"Bloodied Hunting Crown",49,-20,1,3,'宝箱',-2)
room(670,'鹰使栈桥',"Falconer's Bridge",48,-14,1,2,'通道',-2)
room(671,'覆网鹰庭',"Netted Mews",47,-16,2,2,'战斗',-2)
room(672,'金隼巢房',"Gilded Eyrie",47,-21,2,4,'通道',-2)
room(673,'放犬阶',"Kennel Steps",46,-14,2,2,'楼梯',-2,[[1,1],[1,0],[0,1]])
room(674,'落羽阶',"Moult Stair",47,-17,2,1,'楼梯',-2)
room(675,'白鹿遗角',"White Hart's Tines",46,-15,1,2,'宝箱',-2)
room(676,'观猎包厢',"Royal Hunting Boxes",46,-20,1,5,'通道',-2)
room(677,'投饵坡',"Bait Chute",45,-21,2,1,'楼梯',-2)
room(678,'双锁獒舍',"Twin Clasp Kennels",44,-15,2,3,'通道',-2,[[1,2],[1,1],[1,0],[0,2],[0,1]])
room(679,'鹿王兽馆',"Hall of the Hart King",43,-18,3,3,'精英',-2)
room(680,'兽医药库',"Beast Ward Dispensary",44,-20,2,2,'战斗',-2,[[1,1],[1,0],[0,1]])
room(681,'开笼绞盘',"Cage Windlass",43,-15,2,1,'战斗',-2)
room(682,'剥皮作坊',"Flaying Shed",43,-21,2,2,'通道',-2)
room(683,'铁链长凳',"Leash Bench",43,-14,1,2,'通道',-2)
room(684,'盐水沟',"Brine Channel",42,-19,2,1,'通道',-2)
room(685,'训兽棍架',"Keeper's Cudgels",42,-15,1,3,'通道',-2)
room(686,'兽骨陈列室',"Gallery of Bones",42,-17,1,2,'战斗',-2)
room(687,'称肉秤房',"Butcher's Scales",41,-18,2,1,'通道',-2)
room(688,'林官小屋',"Forester's Lodge",42,-21,1,2,'休息',-2)
room(689,'驯笛排练厅',"Pipers' Rehearsal",41,-14,1,2,'通道',-2)
room(690,'困兽围栏',"Riven Paddock",41,-17,1,3,'战斗',-2)
room(691,'干肉烟室',"Smokehouse",41,-20,1,2,'通道',-2)
room(692,'病马隔舍',"Quarantine Stalls",40,-10,2,3,'战斗',-2,[[1,2],[1,1],[1,0],[0,0]])
room(693,'芦苇草垛',"Reed Store",41,-12,1,2,'通道',-2)
room(694,'蹄印供所',"Hoofprint Shrine",39,-9,2,2,'祭坛',-2)
room(695,'马夫洗槽',"Grooms' Trough",40,-13,1,3,'通道',-2)
room(696,'猎宴分肉厅',"Carvers' Hall",39,-16,2,3,'战斗',-2,[[1,2],[1,1],[1,0],[0,1],[0,0]])
room(697,'卸角作坊',"Horncutters",39,-17,2,1,'通道',-2)
room(698,'巡林人火塘',"Ranger's Fire",39,-12,1,3,'通道',-2)
room(699,'象牙赌桌',"Ivory Gaming Tables",38,-14,2,2,'精英',-2)
room(700,'骨胶熬坊',"Glue Boilers",38,-9,1,2,'通道',-2)
room(701,'鸣角验猎厅',"Hall of the Hunt Call",38,-12,1,3,'战斗',-2)
room(702,'骨雕商铺',"Scrimshaw Arcade",38,-17,1,3,'通道',-2)
room(703,'兽腹中的指环',"Ring of the Devoured",37,-16,1,2,'宝箱',-2)

room(704,'兽脂库',"Tallow Storehouse",39,-19,2,2,'通道',-2)
room(705,'封蜡师秘柜',"Waxwright's Cabinet",40,-21,1,2,'宝箱',-2)
room(706,'脱模作坊',"Lost Wax Shop",39,-21,1,2,'通道',-2)
room(707,'风箱排廊',"Bellows Gallery",38,-21,1,4,'战斗',-2)
room(708,'熔骨门',"Bone Ash Gate",37,-10,1,3,'通道',-2)
room(709,'打碎的圣像',"Broken Effigies",37,-12,1,2,'战斗',-2)
room(710,'量锡天平',"Tin Scales",37,-14,1,2,'通道',-2)
room(711,'鼓风渠',"Draught Channel",37,-19,1,3,'通道',-2)
room(712,'铸纹拓本室',"Book of Bell Rubbings",37,-21,1,2,'宝箱',-2)
room(713,'熄炉门厅',"Banked Furnace",34,-9,3,2,'通道',-2,[[2,1],[2,0],[1,1],[0,1]])
room(714,'守炉人床铺',"Stoker's Bunk",36,-11,1,2,'休息',-2)
room(715,'熔钟大炉',"Bell Furnace",35,-15,2,4,'精英',-2,[[1,3],[1,2],[1,1],[1,0],[0,3],[0,2]])
room(716,'熔渣堆场',"Slag Yard",36,-18,1,3,'战斗',-2)
room(717,'拨火长杆库',"Poker Gallery",35,-21,2,3,'通道',-2,[[1,2],[1,1],[1,0],[0,1]])
room(718,'矿样陈列台',"Assay Bench",35,-11,1,2,'通道',-2)
room(719,'浮灰风道',"Ash Flue",34,-16,2,2,'通道',-2)
room(720,'取火祭台',"Altar of First Fire",34,-18,2,2,'祭坛',-2)
room(721,'溅火阶',"Spark Stair",34,-21,2,1,'楼梯',-2)
room(722,'铜锭滑道',"Ingot Slide",34,-9,2,1,'楼梯',-2)
room(723,'黑砂筛房',"Black Sand Sieve",34,-13,1,4,'战斗',-2)
room(724,'浇口长阶',"Sprue Steps",34,-14,2,1,'楼梯',-2)
room(725,'余烬坡',"Cinder Ramp",34,-19,2,1,'楼梯',-2)
room(726,'冷锭水槽',"Quenching Baths",32,-9,2,2,'通道',-2)
room(727,'砂模斜阶',"Flask Ramp",32,-13,2,3,'楼梯',-2,[[1,2],[1,1],[1,0],[0,0]])
room(728,'赤铜浇道',"Molten Runner",33,-17,1,4,'通道',-2)
room(729,'接火井廊',"Spill Pit",33,-19,1,2,'通道',-2)
room(730,'试音铁砧',"Tuning Anvils",32,-21,3,2,'通道',-2,[[2,1],[1,1],[1,0],[0,1],[0,0]])
room(731,'沉砂暗渠',"Settling Duct",32,-12,2,3,'战斗',-2,[[1,2],[0,2],[0,1],[0,0]])
room(732,'倒悬母钟',"Mother Bell Inverted",31,-16,2,3,'精英',-2)
room(733,'调音师隔间',"Tuner's Booth",32,-19,1,3,'休息',-2)
room(734,'汲水踏车',"Treadwheel",31,-10,1,2,'战斗',-2)
room(735,'裂钟废场',"Broken Castings",31,-13,1,3,'通道',-2)
room(736,'回声测廊',"Echo Gauge",31,-19,1,3,'战斗',-2)
room(737,'失聪者默坛',"Altar of Silence",31,-21,1,2,'祭坛',-2)
room(738,'拾荒人洞屋',"Ragpicker's Burrow",30,-12,1,3,'休息',-2)
room(739,'钟舌吊架',"Clapper Hoist",30,-15,1,3,'通道',-2)
room(740,'震纹石室',"Resonance Chamber",29,-17,2,2,'通道',-2)
room(741,'鸣丧人席位',"Kneller's Seat",30,-20,1,3,'战斗',-2)
room(742,'铜渣中的金叶',"Gold Leaf in the Dross",29,-12,1,2,'宝箱',-2)
room(743,'不响的铃心',"Mute Chime",29,-15,1,2,'宝箱',-2)

// The same cortege can be followed above ground or underneath the gate.
path(600,601,602,603,606,611,617,622,627,626,625,619,614)
path(610,607,601)
path(602,605,608,612,607)
path(605,609,611,613,612,615,623,625,628,626)
path(609,603)
path(610,604,614,612)
path(610,612,616,618,621,617)
path(614,615,618)
path(615,620)
path(621,624)
path(628,630)
path(627,629)

// Below the battery the two barrack blocks divide at the muster ground.
path(602,662,657,653,652,633,632,631,656,653,648,649,646,654,658,657)
path(603,658)
path(656,661)
path(632,656)
path(633,634,635,648)
path(635,652)
path(635,636,637,638,643,647,644,645,651,660,655,650,646)
path(638,642,648)
path(642,641)
path(643,639)
path(644,640,647,650)
path(654,659)
path(663,664,666,665)
path(659,655)

// The high falconry overlooks the kennels. Both lead back into the trophy hall.
path(670,667,668,671,674,676,679,678,673,670)
path(668,669)
path(671,670)
path(674,672,677,682,680,679)
path(676,675)
path(678,683,685,686,679,681,683)
path(685,689,693,692,694,700,701,698,695,693)
path(685,665)
path(686,690,696,695)
path(692,698)
path(682,688,691,687,679)
path(688,684,680)
path(687,690)
path(696,697,702,699,701)
path(699,696)
path(702,703)

// The tallow shop and the horn market both supply the foundry.
path(691,704,706,707,711,716,715,710,709,708,700)
path(697,704,705)
path(702,711)
path(699,710)
path(708,713,714,709)
path(714,718,723,727,735,732,728,724,715,718)
path(713,722,726,731,735)
path(726,734,738,739,732)
path(738,742)
path(739,743)
path(716,717,712)
path(717,721,730,737,736,733,729,725,717)
path(719,720,716)
path(719,715)
path(730,733,732)
path(728,729)
path(736,741,740,739)

const decor={
  600:['silverurn','censer'],601:['torn','votive','urn'],602:['spears','shield'],603:['wheel','rope','bench'],
  604:['rubbing','tablet'],605:['loom','needlework','torn'],606:['bottles','feather'],607:['screen','censer'],
  608:['seal','candelabrum'],609:['anvil','coffer','bench'],610:['hearth'],611:['hide','bucket'],
  612:['tattered','thurible'],613:['wheel','feather'],614:['spring','basin'],615:['votive','pew','silverurn'],
  616:['harp','stool'],617:['wheel','lantern'],618:['tablet','rose','flagstone'],620:['mirror','harp'],
  621:['lantern'],624:['hide','hook'],625:['portcullis','winch','chain'],626:['urn','shutter'],
  627:['snapped','wheel','fallen'],628:['chalice','coffer'],629:['ossuary','censer'],630:['silverurn','rose'],
  631:['shield','seal'],632:['hearth','banquet'],633:['bench','coffer'],634:['salute','votive'],635:['pennant','torn'],
  637:['shelf','lantern'],638:['signal','brazier'],639:['coffer','command'],640:['chimney','windsock'],641:['rubbing','shelf'],
  643:['vane','eagle'],644:['arrow','rigging'],646:['armor','shield','standard'],648:['dummy','spears'],
  649:['anvil','wheel'],650:['barricade','spears'],651:['fang','chain'],652:['chart','bench'],653:['throne','seal','snapped'],
  654:['shield','standard'],655:['tent','torn','armor'],656:['bottles','screen'],657:['kettle','kindling'],658:['wheel','hook'],
  659:['dryer','hide'],660:['anvil','forge','bellows'],661:['needlework','bottles'],662:['cask','kiln'],663:['hide','stool'],
  664:['watch'],665:['rib','hide'],666:['portcullis','signal'],
  667:['windsock','telescope'],668:['crescent','chalice'],669:['crown','feather'],670:['perch','signal'],
  671:['nest','feather'],672:['eagle','perch','nest'],675:['antler','bower'],676:['horn','pennant'],
  678:['chain','fang','cage'],679:['antler','trellis','horn'],680:['mortar','bottles'],681:['winch','chain'],
  682:['hide','hook','dryer'],683:['bench','snapped'],684:['spillway','saltvault'],685:['dummy','cage'],686:['ribwall','talon'],
  687:['hook','chain'],688:['hearth','antler'],689:['pipe','stools'],690:['barricade','beast'],691:['chimney','hook'],
  692:['shutter','basin'],693:['kindling','rope'],694:['shrine','horn'],695:['bucket','cistern'],696:['banquet','chalice','fang'],
  697:['antler','bench'],698:['hearth','stool'],699:['coffer','stools','chalice'],700:['kettle','rib'],701:['horn','standard'],
  702:['fang','shelf'],703:['rib','crystal'],
  704:['cask','waxpot'],705:['seal','waxpot'],706:['press','kiln'],707:['bellows','pipe'],708:['ribwall','brazier'],
  709:['wing','shards'],710:['bench','hourglass'],711:['pipe','flywheel'],712:['rubbing','bell'],
  713:['shutter','anvil'],714:['hearth'],715:['bellows','forge','davit'],716:['ruin','brazier'],717:['spears','torch'],
  718:['crystal','mortar'],719:['gutter','chimney'],720:['brazier','candelabrum'],723:['press','funnel'],
  726:['pump','cistern'],728:['gutter','forge'],729:['well','hook'],730:['anvil','bell'],731:['spillway','damp'],
  732:['chain','bell','snapped'],733:['pipe','stool'],734:['wheel','pump'],735:['fracture','shards'],736:['organ','pipe'],
  737:['votive','bell'],738:['kindling','tent'],739:['davit','chain'],740:['rubbing','organ'],741:['pew','bell'],
  742:['coffer','shards'],743:['crystal','bell']
}
path(13,663)
path(18,634)
path(637,38)
const landings=[[601,607,-6],[612,615,-7],[615,623,-8],[642,648,-9],[645,651,-18],[646,654,-12],[673,678,-13],[674,676,-17],[679,686,-17],[724,715,-14],[18,634,47]]
const shortcuts=[[604,600,"寄名簿侧门"]]
// Ordinary archways past the useful camp facilities. Each pair points from
// the early camp into the same reserve; the winch still opens its own grilles.
const reserveDoors=[[643,647],[648,649],[653,657]]
function roomsBeyondReserveDoors(){
  const links=new Map()
  for(const [a,b] of [...doors,...shortcuts]){
    if(reserveDoors.some(([x,y])=>x===a&&y===b||x===b&&y===a))continue
    if(!links.has(a))links.set(a,[])
    if(!links.has(b))links.set(b,[])
    links.get(a).push(b);links.get(b).push(a)
  }
  const wing=new Set([reserveDoors[0][1]])
  for(const a of wing)for(const b of links.get(a)||[])wing.add(b)
  return wing
}
export const plan={rooms,doors,landings,halls:rooms.map(r=>r[0]),shortcuts,decor,reserveDoors,reserve:roomsBeyondReserveDoors()}

// All freestanding works sit at the intersection of four open bays. The
// central lines of both aisles stay clear even alongside the coach poles.
export function buildWing({layout,put,kit:k,m,cube,drum,cap,ring,disc}){
  const sides=[-1,1],half=PI/2,brass=0xad7042,gilt=0xffcd7e,iron=0x373349
  const bone=0xe9ddc2,verdigris=0x356268,wine=0x772138,indigo=0x20375c
  const honey=new T.Color(3.2,1.3,.22),fire=new T.Color(4.4,.62,.058),jade=new T.Color(.23,2.07,1.58)
  function stand(id,north,west,w,d,height){
    const t=layout.zones.get(id).cells.find(c=>c.u===north&&c.v===46-west)
    const x=t.x-3.8,z=t.z-3.8
    layout.block(x,z,w,d,height).layer=t.h
    return (g,mat,a,b,c,sx,sy,sz,color,yaw=0,rx=0,rz=0)=>
      put(g,mat,x+a,t.h+b,z+c,sx,sy,sz,color,yaw,rx,rz,32)
  }
  const profile=rows=>new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),28)
  const shroud=grid(20,7,(u,v)=>[u-.5,v+.19*(1-v)*Math.abs(2*u-1),.037*Math.sin(26*u-2*v)])
  // Recognisable silhouettes above the four cross-aisles. The bronze
  // crossbars spring from the ceiling bosses and stop short of both walls.
  for(const id of [612,654,676,728])for(const t of layout.zones.get(id).cells){
    if(t.steps)continue
    const {x,h,z}=t
    put(drum,m.bronze,x,h+8.19,z,.063,2.1,.063,brass,0,0,0,24)
    put(cube,m.bronze,x,h+7.14,z,.11,.15,5.14,gilt,0,0,0,26)
    for(const s of sides){
      const b=z+s*1.64
      if(id===612){
        put(shroud,m.cloth,x,h+3.64,b,1.34,3.52,1.21,wine,s*half,0,0,26)
      }else if(id===654){
        for(const q of sides){
          put(k.escutcheon,m.bronze,x+.1*q,h+4.94,b,.8,2.2,.1,brass,q*half,0,0,26)
          put(k.star,m.glow,x+.124*q,h+6.27,b,.32,.53,.22,honey,q*half,0,0,26)
        }
      }else if(id===676){
        put(k.batWing,m.bronze,x,h+6.51,z+s*.21,2.2,1.51,.84,gilt,-s*half,0,0,26)
      }else{
        put(drum,m.bronze,x,h+6.49,b,.055,1.31,.055,brass,0,0,0,24)
        put(k.lampBell,m.bronze,x,h+5.16,b,1.87,2.53,1.87,verdigris,0,0,0,26)
        put(k.garnet,m.glow,x,h+4.62,b,.17,.74,.21,fire,0,0,0,26)
      }
    }
  }

  const yoke=stand(601,41,6,1.22,1.22,5.9)
  yoke(k.plinth,m.edge,0,0,0,1.21,.45,1.21,iron)
  yoke(k.clusteredPier,m.edge,0,.44,0,.51,2.92,.51,bone)
  yoke(k.abacus,m.bronze,0,3.29,0,1,.47,1,gilt)
  yoke(k.garnet,m.glow,0,3.76,0,.48,1.48,.6,honey)
  yoke(cap,m.bronze,0,5.61,0,1.09,.84,1.09,brass)
  for(const s of sides){
    yoke(k.pennon,m.plain,0,.57,s*.62,.64,2.7,.27,wine,s>0?0:PI)
    yoke(k.moon,m.bronze,0,2.12,s*.71,.41,.41,.48,gilt,s>0?0:PI,0,.77)
    for(const q of sides)yoke(drum,m.bronze,s*.59,4.52,q*.59,.046,1.57,.046,gilt)
  }

  // The pall bears the missing guard's heraldry. No effigy lies beneath it.
  const bier=stand(615,36,7,1.33,2.47,2.95)
  bier(k.plinth,m.edge,0,0,0,1.23,.32,2.03,iron)
  bier(cube,m.plain,0,.64,0,1.61,.66,3.34,indigo)
  bier(k.abacus,m.bronze,0,.91,0,1.07,.32,1.95,brass)
  bier(cube,m.edge,0,1.53,0,1.76,.64,3.48,iron)
  bier(cube,m.bronze,0,1.87,0,1.86,.11,3.64,gilt)
  bier(cube,m.plain,0,1.96,0,1.94,.095,3.73,wine)
  bier(k.escutcheon,m.bronze,0,2.05,.96,.71,1.95,.043,gilt,0,-half)
  bier(k.crownMark,m.plain,0,2.064,.34,.47,.62,.012,indigo,0,-half)
  for(const s of sides){
    bier(shroud,m.cloth,s,1.04,0,3.7,.97,1.8,wine,s*half)
    bier(drum,m.bronze,1.13*s,1,0,.081,4.92,.081,gilt,0,half)
    for(const q of sides){
      bier(drum,m.bronze,1.12*s,1.43,1.8*q,.077,2.21,.077,brass)
      bier(k.garnet,m.glow,1.12*s,2.53,1.8*q,.099,.46,.12,honey)
    }
  }

  // An empty ring of shields closes around the one surviving standard.
  const muster=stand(646,46,12,2.1,2.1,7.7)
  muster(drum,m.edge,0,.2,0,2.1,.4,2.1,iron)
  muster(drum,m.bronze,0,3.7,0,.128,7.38,.128,brass)
  muster(k.grilleSpike,m.bronze,0,7.1,0,1.4,1.94,1.4,gilt)
  muster(cube,m.bronze,0,6.92,0,3.84,.096,.11,gilt)
  for(const s of sides){
    muster(shroud,m.cloth,0,2.84,.29*s,3.19,4.07,2.8,indigo,s===1?0:PI)
    muster(k.crownMark,m.bronze,0,4.81,.48*s,1.09,1.22,.16,gilt,s===1?0:PI)
  }
  for(let i=0;i<10;i++){
    const a=i*PI/5,x=Math.sin(a),z=Math.cos(a)
    muster(drum,m.bronze,x*1.42,2.3,z*1.42,.045,3.89,.045,brass)
    muster(k.grilleSpike,m.bronze,x*1.42,4.19,z*1.42,.93,1.24,.93,gilt)
    muster(k.escutcheon,m.bronze,x*1.62,.39,z*1.62,.49,1.75,.13,gilt,a)
    muster(k.escutcheon,m.plain,x*1.64,.51,z*1.64,.43,1.57,.061,i%2?indigo:wine,a)
    muster(k.star,m.bronze,x*1.68,1.44,z*1.68,.29,.42,.23,bone,a)
  }

  // The cage splits at the base, facing south towards the abandoned perches.
  const cage=stand(671,47,15,1.97,1.97,6.75)
  cage(drum,m.edge,0,.33,0,1.94,.66,1.94,iron)
  const ribs=[]
  for(let i=0;i<16;i++){
    const gap=i===0||i===1
    ribs.push(tube([[gap?1.36:1.79,gap?2.48:.6,0],[1.79,3.25,0],[1.62,4.91,0],[.92,5.71,0],[0,6,0]],.052,5)
      .rotateY(i*PI/8-half))
  }
  cage(join(ribs),m.bronze,0,0,0,1,1,1,brass)
  for(const y of [.66,3.36,4.24])cage(ring,m.bronze,0,y,0,1.79,1.79,3.16,gilt,0,half)
  cage(k.link,m.bronze,0,6.34,0,.77,.68,1,gilt)
  cage(drum,m.bronze,0,2.16,0,.079,2.57,.079,gilt,0,0,half)
  for(const s of sides)cage(drum,m.bronze,1.17*s,3.74,0,.027,3.15,.027,brass)

  // Ivory trophy above a verdigris basin. Branches widen only above head level.
  const hart=stand(679,44,17,2.19,2.19,7.6)
  hart(k.plinth,m.edge,0,0,0,2.16,.26,2.16,iron)
  hart(k.basin,m.bronze,0,.24,0,1.72,1.23,1.72,verdigris)
  hart(disc,m.tide,0,1.29,0,1.76,1.76,1,0x70c8c2,0,-half)
  hart(k.pinnacle,m.bronze,0,1.04,0,.74,3.26,.73,gilt)
  hart(ring,m.bronze,0,4.47,-.62,2.31,2.31,2.26,gilt)
  hart(k.garnet,m.edge,0,2.76,.29,.87,2.57,1.12,bone)
  hart(k.garnet,m.bronze,0,2.66,.82,.37,1.41,.56,brass)
  const tines=[]
  for(const s of sides){
    hart(k.garnet,m.glow,.52*s,3.91,.87,.136,.43,.19,jade,0,0,-s*.54)
    hart(k.garnet,m.bronze,.62*s,4.39,0,.27,1.36,.61,gilt,0,0,-s*1.02)
    tines.push(tube([[.41*s,4.5,0],[1.51*s,5.19,-.17],[2.98*s,5.77,-.1],[3.84*s,6.91,.3]],.142,7))
    for(const [x,y,h] of [[1.06,5,1.53],[1.93,5.31,2.4],[2.84,5.74,1.71],[3.53,6.3,.98]]){
      tines.push(tube([[x*s,y,-.11],[(x-.12)*s,y+.4*h,.11],[(x+.27)*s,y+h,.35]],.082,6))
      tines.push(cap.clone().scale(.089,.51,.089).rotateZ(-s*.32).translate((x+.35)*s,y+h+.23,.35))
    }
  }
  hart(join(tines),m.edge,0,0,0,1,1,1,bone)

  // The two vessels share their lip diameter. Follow the orange throat
  // down the casting stair to find the bell turned mouth upwards.
  const furnace=stand(715,35,12,2.29,2.29,9.55)
  furnace(profile([[2.2,0],[2.2,.62],[1.94,1.05],[1.94,2.1],[2.21,2.38],[2.1,2.54],
    [1.82,2.49],[1.67,2],[1.67,1.44]]),m.edge,0,0,0,1,1,1,iron)
  furnace(disc,m.glow,0,2.16,0,1.78,1.78,1,fire,0,-half)
  furnace(profile([[2.21,4.98],[2.21,5.26],[.91,6.84],[.91,9.56]]),m.bronze,0,0,0,1,1,1,brass)
  for(const [y,r] of [[.58,2.18],[1.06,1.94],[2.44,2.17],[5.14,2.21],[6.88,.91],[8.51,.91]])
    furnace(ring,m.bronze,0,y,0,r,r,3.42,gilt,0,half)
  for(let i=0;i<12;i++){
    const x=Math.cos(i*PI/6),z=Math.sin(i*PI/6)
    furnace(k.garnet,m.glow,x*1.93,1.14,z*1.93,.153,.91,.16,fire)
    furnace(k.garnet,m.glow,x*1.04,2.05,z*1.04,.18,1.79+.71*Math.sin(i*7),.21,i%2?honey:fire)
    if(i%3===0)furnace(drum,m.bronze,x*2,3.77,z*2,.124,2.86,.124,brass)
  }
  const bell=stand(732,31,15,2.26,2.26,4.33)
  bell(drum,m.edge,0,.19,0,1.56,.38,1.56,iron)
  bell(profile([[.6,.38],[1.27,.76],[1.43,1.12],[1.54,2.49],[1.91,3.53],[2.24,3.91],
    [2.21,4.04],[2,4.04],[1.71,3.68],[1.37,2.42],[1.24,1.21],[.89,.87],[0,.87]]),m.bronze,0,0,0,1,1,1,verdigris)
  for(const [y,r] of [[.75,1.27],[1.11,1.43],[2.46,1.54],[3.51,1.91],[3.99,2.21]])
    bell(ring,m.bronze,0,y,0,r,r,2.56,gilt,0,half)
  for(let i=0;i<12;i++){
    const a=i*PI/6
    bell(k.star,m.bronze,1.51*Math.sin(a),1.78,1.51*Math.cos(a),.32,.55,.64,gilt,a,.082)
  }
  bell(drum,m.bronze,0,7.31,0,.106,4.51,.106,brass)
  bell(k.garnet,m.glow,0,4.56,0,.46,1.31,.61,honey)
}
