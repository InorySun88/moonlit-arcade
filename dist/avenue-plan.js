import {wards,wardHalls,wardRoutes} from './avenue-wards.js'

// Local u runs north from the gate. East is v - 46, in 7.6 m cells.
// [room, u, east, columns = 1, omitted row-major slots = []]
// Each room keeps its original cell count and event IDs.
export const halls=new Set([4,6,9,11,13,14,17,18,19,23,24,32,35,36,40,42,45,47,50,51,55,57,61,62,63,...wardHalls])

// Map previews only. Cell index and bearing in degrees, clockwise from north.
// Leave the gate, bridge and tower sightlines to their existing arrival shots.
export const avenueTours={
  2:[1,73],3:[2,-14],4:[1,163],5:[1,-107],6:[1,73],7:[2,76],8:[1,-14],
  9:[0,-106],10:[0,-107],11:[1,104],12:[0,-14],13:[1,73],14:[2,-102],15:[1,73],
  16:[1,73],17:[1,76],18:[2,166],19:[1,73],21:[0,76],22:[1,-17],23:[2,163],
  24:[0,-107],25:[0,-104],26:[1,-17],27:[1,-14],28:[1,163],29:[1,163],30:[1,73],
  31:[0,-14],32:[0,-107],33:[0,73],35:[1,76],36:[2,-104],39:[1,-107],40:[1,166],
  41:[1,-17],42:[1,73],44:[1,75],45:[1,105],46:[1,-14],47:[1,-14],49:[1,44],
  50:[2,13],51:[1,166],53:[3,-104],54:[4,166],55:[2,166],57:[2,-17],59:[3,-104],
  60:[0,73],61:[3,76],62:[0,-107],63:[0,163],64:[0,-73],67:[0,-107],71:[0,-107],
  72:[1,-14],73:[1,14],74:[3,76],75:[1,166],76:[1,-17],77:[2,166],79:[3,166],
  80:[2,46],81:[1,14],82:[3,76],83:[1,14],84:[1,76],85:[3,76],86:[1,14],
  87:[3,76],88:[2,46],89:[3,-46],90:[2,46],91:[6,46],92:[2,46],93:[5,-46],
  95:[5,-46],96:[6,136],99:[6,44],100:[5,-46],101:[8,46],103:[1,-46],104:[1,-17],
  105:[2,76],106:[3,-46],107:[2,14],108:[1,73],109:[1,-6],110:[1,73],111:[0,166],
  112:[5,76],113:[3,76],114:[2,-104],115:[3,-14],116:[2,73],118:[1,-46],119:[8,76],
  120:[2,46],121:[6,-46],123:[1,76],124:[2,46],125:[6,-46],126:[0,44],127:[3,76],
  128:[3,-104],129:[7,-46],130:[2,-14],131:[0,-14],132:[2,-14],133:[1,14],134:[1,-107],
  135:[1,73],136:[3,166],138:[4,-46],139:[0,76],140:[4,-46],141:[1,14],142:[3,76],
  143:[6,136],144:[2,46],145:[7,-46],146:[5,-46],147:[11,44],148:[2,46],149:[1,46],
  150:[1,76],151:[2,46],152:[3,-14],153:[1,-44],154:[2,76],156:[0,73],157:[1,-17],
  158:[1,76],159:[1,-104],160:[2,76],161:[2,-14],162:[3,-76],163:[3,14],164:[1,76],
  165:[1,76],166:[3,166],167:[1,-14],169:[2,-14],170:[1,73],171:[1,73],172:[9,-134],
  173:[2,-14],174:[3,-13],175:[1,76],176:[1,73],177:[5,136],178:[1,-17],179:[0,166],
  180:[1,76],181:[1,73],182:[1,-6],183:[1,-14],184:[1,-17],185:[1,76],186:[1,73],
  187:[1,73],188:[1,-14],189:[1,-17],190:[1,-17],191:[1,-104],193:[0,-14],194:[1,-17],
  195:[1,73],196:[1,14],197:[1,73],198:[0,73],199:[1,-14],200:[1,73],201:[1,73],
  202:[6,-104],203:[2,76],204:[5,-46],206:[2,4],207:[1,-14],209:[1,73],210:[1,73],
  211:[1,73],212:[0,-14],213:[1,73],214:[1,73],215:[1,-107],218:[1,73],219:[1,-46],
  220:[1,73],221:[0,-107],222:[0,-17],223:[0,-104],224:[0,76],225:[0,-107],226:[0,-107],
  227:[0,-107],228:[0,-107],229:[0,-107],230:[0,-107],231:[3,-14],232:[2,46],233:[6,-46],
  234:[2,46],235:[6,46],236:[1,14],237:[5,-46],238:[1,-46],241:[1,-17],242:[1,76],
  244:[2,76],245:[2,-14],246:[0,163],247:[2,-104],248:[3,-46],249:[2,76],250:[6,136],
  252:[7,-46],253:[5,-46],254:[19,-46],256:[6,-46],259:[2,-12],260:[3,174],261:[2,-16],
  265:[4,136],266:[1,-14],267:[4,46],268:[2,-14],269:[1,-17],271:[1,-104],272:[4,-46],
  274:[1,-14],275:[1,-14],276:[1,-44],277:[6,-46],279:[16,44],281:[10,-104],282:[2,-14],
  283:[6,46],284:[1,76],285:[1,73],286:[1,-44],287:[3,-14],288:[1,76],290:[2,-14],
  291:[1,-14],292:[3,-76],293:[0,73],294:[1,76],295:[3,-72],296:[1,76],297:[1,14],
  298:[2,4],299:[7,70],301:[4,-50],302:[1,-44],303:[13,76],304:[0,72],305:[1,73],
  306:[2,-14],307:[1,76],309:[1,-17],310:[1,-17],311:[1,73],312:[1,73],313:[3,76]
}

const floors=[
  [
    // The south procession, crossing and chapel approach.
    [0,0,-1,3],[56,1,-1,3],[12,3,-1,3],[48,4,-1,3,[0]],[58,4,-1],
    [52,7,-1,3],[34,10,-1,3],[53,11,-1,3,[7,8]],
    [2,14,-1],[5,13,0],[16,13,1],[38,16,-1,3],[43,42,0],
    // The west road turns north. The east road ends at the clock tower.
    [54,7,-4,3,[2,6]],[57,7,-7,3,[0,6]],[40,10,-5,4],
    [27,8,-10,3],[7,9,-10],[20,156,-62],
    [49,7,2,3,[2,8]],[50,7,5,3,[0,6]],[3,10,3,4],[8,8,8,2],[1,124,50],
    [46,14,-2],[47,12,-11],[4,1,2,2],[19,1,4,2],[6,2,6,2],
    [17,2,5],[18,4,5,2,[1,4]],[45,4,7],
    [65,3,-3,2],[66,10,2]
  ],
  [
    // Separate terraces above the southwest and northeast flanks.
    [10,1,-3,2],[9,0,-4,2],[13,2,-4,2],[14,3,-5,2],[15,5,-4],[11,5,-5],
    [22,11,6,2],[55,10,8,2,[1]],[37,15,2]
  ],
  [[28,12,6,2],[31,15,3,2],[51,12,3,3,[0,3]],[21,2,-6],[23,0,-7,3],[24,1,-7,2],[25,4,-7,2],[26,6,-7,2]],
  [
    [29,13,6,2],[30,15,5,2],[32,0,-9,2],[35,1,-9],[42,3,-10,2],[36,4,-10,2],
    [44,3,-11],[39,5,-11],[41,6,-10,2],[33,5,-8]
  ],
  [[59,0,-13,3],[60,2,-11],[62,2,-13],[61,3,-13,2],[63,2,-12],[64,5,-13,2]]
]

const routes=[
  ...wardRoutes,
  [0,56,12,48,52,34,53,5,38],[58,48],[53,2,38],[5,16],
  [52,54,40,57,27,7], // west detour through 40
  [52,49,3,50,8], // east detour through 3
  [56,10,9],[10,13,14,15,11,14],[14,21,24,23,32,35,42,36,41,39,44,60,59,62,61,64],
  [21,25,26,33,36],[60,63],[2,46],[7,47],[56,4,19,17,18,45],[17,6],
  // Two flanks leave the entrance before the shield wall. Both work with shut gates.
  [11,57],[40,34],[15,54],[14,65,12],[3,66,34],[18,50],[3,22,28,29,30,31,37,38],[22,55],[31,51,28],[29,51]
]

// Offset right-angle flights by one bay to leave a full landing at the bend.
// [rooms, shared row for east/west flights or column for north/south flights]
export const landings=[[51,29,14],[30,80,6],[111,112,8],[116,115,16],[246,247,13]]

// Short-span arch bridges keep a thin deck above the buttresses.
export const ribBridges=new Set([94,98,102,107,122,127,137,142,148,150,152,234,240,245,249,263,268,276,278,282,287,290,298,300,302,307,310])

// Separate 3D scenes need explicit opposite faces. The campaign file retains its legacy 2D coordinates.
export const avenueGates=[
  {room:0,u:0,v:46,nx:0,nz:1,to:0,dest:56,back:[56,46]},
  {room:43,u:42,v:46,nx:0,nz:-1,to:2,dest:1,back:[43,46]},
  {room:20,u:157,v:-16,nx:0,nz:-1,to:10,dest:0,back:[158,-16],name:'主塔下层',en:'Lower Keep'},
  {room:1,u:124,v:96,nx:0,nz:-1,to:11,dest:0,back:[125,96],name:'时计塔下层',en:'Lower Clock Tower'},
  {room:68,u:21,v:46,nx:1,nz:0,to:0,dest:534,back:[78,47],name:'猩红酒窖',en:'Scarlet Cellar'}
]

// Both the crown and the carved base stand behind the playable gate.
export function towerSite(layout,west){
  const {x,z}=layout.ports.find(p=>p.room===(west?20:1)).cell
  return {x,z:z-(west?52.4:44.4),threshold:z-3.8,focus:west?744:452,summit:west?1008:556}
}

export const avenueShortcuts=[-1,1].map(side=>({
  side,x:side*34.2,z:-53.2,bit:side<0?1:2,name:side<0?'西翼':'东翼',
  a:side<0?54:49,b:side<0?57:50,
  trigger:{room:side<0?54:49,u:7,v:46+3*side,x:side*22.8,z:-45.6}
}))

// A postern is barred from the street. The scaffold leads to its rear horn.
avenueShortcuts.push({side:1,x:-79.8,z:-121.6,bit:64,name:'外堡',a:118,b:73,
  trigger:{room:118,u:16,v:35,x:-83.6,z:-114}})

avenueShortcuts.push({side:1,x:-345.8,z:-1018.4,bit:128,name:'铁王',a:280,b:279,
  trigger:{room:280,u:136,v:-1,x:-357.2,z:-1026}})

// Three cells share a receipt. A formation fights once, whichever lane was entered.
export const formations=[
  {room:48,u:5,cells:[3,4,5],id:'avenue_vanguard',name:'先锋盾阵',guards:[9,5]},
  {room:52,u:8,cells:[4,5,6],id:'wing_1_52',name:'日轮禁卫',guards:[2,6]}
]
export function muster(nodes){
  for(const f of formations){
    const r=nodes[f.room]
    r.events=r.events.filter(e=>e.id!==f.id)
    for(const cell of f.cells)r.events.push({
      cell,id:f.id,name:f.name,type:'encounter',trigger:'cell_enter',once:true,chance:1,
      monsters:f.guards.map(n=>({id:'mob_1_'+n,kind:'normal'}))
    })
  }
}

// The inner leaf of each bridge occupies one otherwise empty moat cell.
export function batteries(){
  return formations.map((f,i)=>{
    const side=i?1:-1
    return {
      side,bit:i?8:4,name:i?'东弩':'西弩',room:i?22:15,cell:i?2:1,
      x:i?50.85:-28.05,y:4.48,z:i?-73.95:-28.45,
      yaw:i?-1.2:1.25,recoil:0,formation:f,open:false,
      phase:i?2.2:0,turn:0,line:i?-53.2:-15.2,lane:0,
      bridge:i?66:65,u:i?10:3,v:46+side*2
    }
  })
}

// The marked lane stays fixed through wind-up and flight. Walking out always works.
export const releaseTime=2.15,impactTime=2.85
export function volley(map,player,dt){
  let hit
  for(const g of map.batteries){
    if(g.open)continue
    const prev=g.phase
    g.phase+=dt
    if(g.phase>=4.8){
      g.phase-=4.8
      g.lane=[0,7.6*g.side,-7.6*g.side][++g.turn%3]
    }
    g.yaw=Math.atan2(g.lane-g.x,g.line-g.z)
    g.recoil=Math.max(0,1-Math.abs(g.phase-releaseTime)*3.8)
    if(prev<impactTime&&g.phase>=impactTime&&player&&Math.abs(player.y)<.1&&
       Math.abs(player.x-g.lane)<3.62&&Math.abs(player.z-g.line)<10.85)hit=g
  }
  return hit
}

export function avenueRoad(cell){
  if(!cell||cell.h!==0)return false
  const east=Math.abs(cell.v-46)
  return east<=1&&cell.u<=16||east<=7&&cell.u>=7&&cell.u<=9
}

export function avenuePlan(nodes){
  const rooms=[]
  for(const [level,deck] of floors.entries()){
    for(const [id,u,east,columns=1,holes=[]] of deck){
      const r=nodes[id],size=r.cells.length+holes.length
      const mask=[]
      for(let i=0;i<size;i++)if(!holes.includes(i))mask.push([Math.floor(i/columns),i%columns])
      rooms[id]=[id,r.name,u,46+east,size/columns,columns,mask,r.type,r.en,id===43?7:level]
    }
  }
  for(const [id,u,east,w,d,floor] of wards){
    const r=nodes[id]
    rooms[id]=[id,r.name,u,46+east,w,d,null,r.type,r.en,floor-1]
  }
  const doors=routes.flatMap(path=>path.slice(1).map((b,i)=>[path[i],b]))
  return {rooms,doors}
}
