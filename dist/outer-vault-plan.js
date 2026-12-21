import {innerShift} from './outer-belfries.js'
// The observatory mouth and both north exits share the same datum.
const rooms=[],doors=[],landings=[]
function room(id,name,en,u,east,h,w=1,d=1,type='通道',mask=null){
  rooms.push([id,name,u+innerShift,46+east,w,d,mask,type,en,h])
}
function route(...ids){
  for(let i=1;i<ids.length;i++)doors.push([ids[i-1],ids[i]])
}

room(439,'卸桶阶','Dray Stair',41,3,-1)
room(440,'湿石阶','Damp Steps',41,4,-2)
room(441,'红泥阶','Red Clay Steps',41,5,-3)
room(442,'初榨池','First Press',41,6,-4,2,2)
// Enter Twin Cups facing the deep stair, one bay before the west return.
room(443,'封蜡廊','Wax Gallery',43,7,-4,3,2,'通道',[[0,0],[1,0],[2,0],[2,1]])
landings.push([443,445,8])
room(444,'窖主私藏','Private Reserve',44,8,-4,1,1,'宝箱')
room(445,'双盏厅','Twin Cups',46,7,-4,3,2)
room(446,'空桶坡','Empty Casks',47,6,-3)
room(447,'绞绳阶','Hauling Stair',47,5,-2)
room(448,'透风梯','Breezeway',47,4,-1)
room(449,'运桶侧门','Coopers’ Postern',45,3,0,3,1,'休息')
route(37,439,440,441,442,443,445,446,447,448,449)
route(443,444)

// Both aisles look into the screw press through its cage. The west aisle
// passes the casks, the east follows the wash drain to the same refuge.
room(450,'汲水阶','Well Stair',49,8,-5)
room(451,'滴岩阶','Seep Stair',50,8,-6)
room(452,'青锈阶','Verdigris Stair',51,8,-7)
room(453,'涌泉口','Spring Head',52,8,-8)
room(454,'压榨坊','Press House',53,6,-8,2,3)
room(455,'陈酿架','Aging Racks',55,6,-8,4)
room(456,'洗桶槽','Wash Channel',55,8,-8,4,1,'宝箱')
room(457,'分酒台','Racking Bench',59,6,-8,1,3)
room(518,'守窖人炉边','Cellar Hearth',60,6,-8,2,2,'休息')
room(519,'烛泪廊','Tallow Walk',62,6,-8,3)
room(520,'鹰与血爵','Eagle and Chalice',65,5,-8,3,2)
route(445,450,451,452,453,454,455,457,518,519,520)
route(454,456,457)
landings.push([457,518,7])

// The watercourse bends west to the original southern gate of district 03.
room(521,'溢流阶','Spillway',66,4,-9)
room(522,'冷泉底','Cold Spring',66,3,-10)
room(523,'沉杯廊','Sunken Cups',67,2,-10,4,2)
room(524,'渗水渡','Seeping Ford',70,0,-10,1,2)
room(525,'红泉祭室','Claret Spring',71,-1,-10,3,2,'祭坛')
room(526,'水轮间','Wheel Pit',74,-3,-10,3,3)
room(527,'水脉沉闸','Waterworks Seal',77,-3,-10,5)
room(540,'水轮暗柜','Wheelwright’s Cache',75,-4,-10,1,1,'宝箱')
route(520,521,522,523,524,525,526,527)
route(526,540)
landings.push([525,526,-1])

// The toll stair climbs to the opposite side of the Avenue's Eagle Gate.
room(528,'税吏阶','Toll Stair',68,6,-7)
room(529,'铜印坡','Bronze Seal',69,6,-6)
room(530,'鹰爪梯','Talon Stair',70,6,-5)
room(531,'羽纹阶','Feather Stair',71,6,-4)
room(532,'照金台','Gilded Landing',72,6,-3)
room(533,'鹰纹税库','Eagle Treasury',73,5,-3,5,2)
room(534,'鹰门桥下·运酒暗门','Eagle Postern',78,1,-3,1,5)
room(535,'金箔封坛','Gilt Reserve',75,7,-3,1,1,'宝箱')
route(520,528,529,530,531,532,533,534)
route(533,535)

export const vaultPlan={rooms,doors,landings,posts:{}}
