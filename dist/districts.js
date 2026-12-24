import * as keep from './keep-plan.js'
import * as foundry from './foundry-plan.js'
import * as tides from './tides-plan.js'
import * as crypt from './crypt-plan.js'
import * as archive from './archive-plan.js'
import * as ballroom from './ballroom-plan.js'
import * as clock from './clock-plan.js'
import * as skybridge from './skybridge-plan.js'
import * as crown from './crown-plan.js'

// Keys are stable save fields. IDs follow the event engine, not atlas order.
export const districts=new Map([
  [10,{key:'keep',plan:{...keep,east:-62,north:157,
    ports:[[0,-62,157,0,0,1],[1,-62,161,0,0,-1],[2,-62,222,-18,0,-1]],
    openPair:(a,b)=>a.id!==0&&b.id!==0&&a.zone.kind==='core'&&b.zone.kind==='core',
    guard:{room:3,device:1,text:'卸下王座配重，一名王座卫兵赶往配重房。'}}}],
  [11,{key:'foundry',plan:foundry}],
  [5,{key:'tides',plan:tides}],
  [12,{key:'crypt',plan:crypt}],
  [3,{key:'archive',plan:archive}],
  [4,{key:'ballroom',plan:ballroom}],
  [7,{key:'clock',plan:clock}],
  [6,{key:'skybridge',plan:skybridge}],
  [8,{key:'crown',plan:crown}]
])

// Only the room sizes are needed to compile events. Defer navigation meshes
// and collision data until a player enters a district or opens its map.
// A few footprints overlap, so stamp each tile with its room and count it once.
const plot=new Uint16Array(65536)
let room=0
for(const spec of districts.values()){
  spec.sizes=spec.plan.sites.map(({footprint})=>{
    let size=0
    room++
    for(const [x,y,a,b] of footprint)
      for(let j=y;j<=b;j++)for(let i=x;i<=a;i++){
        const k=j*256+i&65535
        if(plot[k]!==room){plot[k]=room;size++}
      }
    return size
  })
  for(const {id,x,y,X,Y} of spec.plan.stairs)spec.sizes[id]+=1+Math.abs(x-X)+Math.abs(y-Y)
}

// Avenue and cellar thresholds are already authored on their respective plans.
export const thresholds=[
  [2,20,3,10],[3,1,4,39],[4,18,7,5],[7,37,6,1],[6,29,8,26],
  [10,1,8,0],[11,1,7,0],[10,2,12,0],[11,2,5,50],[5,51,12,1]
]
