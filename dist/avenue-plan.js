// Local u runs north from the gate. East is v - 46, in 7.6 m cells.
// [room, u, east, columns = 1, omitted row-major slots = []]
// Each room keeps its original cell count and event IDs.
export const halls=new Set([4,6,9,11,13,14,17,18,19,23,24,32,35,36,40,42,45,47,50,51,55,57,61,62,63])
const floors=[
  [
    // The south procession, crossing and chapel approach.
    [0,0,-1,3],[56,1,-1,3],[12,3,-1,3],[48,4,-1,3,[0]],[58,4,-1],
    [52,7,-1,3],[34,10,-1,3],[53,11,-1,3,[7,8]],
    [2,14,-1],[5,13,0],[16,13,1],[38,16,-1,3],[43,17,0],
    // The west road turns north. The east road ends at the clock tower.
    [54,7,-4,3,[2,6]],[57,7,-7,3,[0,6]],[40,10,-5,4],
    [27,8,-10,3],[7,9,-10],[20,13,-10],
    [49,7,2,3,[2,8]],[50,7,5,3,[0,6]],[3,10,3,4],[8,8,8,2],[1,8,10],
    [46,14,-2],[47,12,-11],[4,1,2,2],[19,1,4,2],[6,2,6,2],
    [17,2,5],[18,4,5,2,[1,4]],[45,4,7],
    [65,3,-3,2],[66,10,2]
  ],
  [
    // Separate terraces above the southwest and northeast flanks.
    [10,1,-3,2],[9,0,-4,2],[13,2,-4,2],[14,3,-5,2],[15,5,-4],[11,5,-5],
    [22,11,6,2],[55,10,8,2,[1]],[28,12,6,2],[29,13,6,2],
    [30,15,5,2],[31,15,3,2],[51,12,3,3,[0,3]],[37,15,2]
  ],
  [[21,2,-6],[23,0,-7,3],[24,1,-7,2],[25,4,-7,2],[26,6,-7,2]],
  [
    [32,0,-9,2],[35,1,-9],[42,3,-10,2],[36,4,-10,2],
    [44,3,-11],[39,5,-11],[41,6,-10,2],[33,5,-8]
  ],
  [[59,0,-13,3],[60,2,-11],[62,2,-13],[61,3,-13,2],[63,2,-12],[64,5,-13,2]]
]

const routes=[
  [0,56,12,48,52,34,53,5,38,43],[58,48],[53,2,38],[5,16],
  [52,54,40,57,27,7,20], // west detour through 40
  [52,49,3,50,8,1], // east detour through 3
  [56,10,9],[10,13,14,15,11,14],[14,21,24,23,32,35,42,36,41,39,44,60,59,62,61,64],
  [21,25,26,33,36],[60,63],[2,46],[7,47],[56,4,19,17,18,45],[17,6],
  // Two flanks leave the entrance before the shield wall. Both work with shut gates.
  [11,57],[40,34],[15,54],[14,65,12],[3,66,34],[18,50],[3,22,28,29,30,31,37,38],[22,55],[31,51,28],[29,51]
]

// Separate 3D scenes need explicit opposite faces. The campaign file retains its legacy 2D coordinates.
export const avenueGates=[
  {room:0,u:0,v:46,nx:0,nz:1,to:0,dest:8,back:[23,46]},
  {room:43,u:17,v:46,nx:0,nz:-1,to:2,dest:1,back:[10,47]},
  {room:20,u:14,v:36,nx:-1,nz:0,to:8,dest:0,back:[2,46],name:'主塔下层',en:'Lower Keep'},
  {room:1,u:8,v:56,nx:1,nz:0,to:7,dest:0,back:[1,46],name:'时计塔下层',en:'Lower Clock Tower'}
]

export const avenueShortcuts=[-1,1].map(side=>({
  side,x:side*34.2,z:-53.2,bit:side<0?1:2,name:side<0?'西翼':'东翼',
  a:side<0?54:49,b:side<0?57:50,
  trigger:{room:side<0?54:49,u:7,v:46+3*side,x:side*22.8,z:-45.6}
}))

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
      rooms[id]=[id,r.name,u,46+east,size/columns,columns,mask,r.type,r.en,level]
    }
  }
  const doors=routes.flatMap(path=>path.slice(1).map((b,i)=>[path[i],b]))
  return {rooms,doors}
}
