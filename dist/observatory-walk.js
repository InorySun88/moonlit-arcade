// First arrival crosses the galleries, not a corridor between adjacent stairs.
// Return shutters occupy existing flat doorways. They lift together as soon as
// the player reaches the stair-side hall; regular side bolts remain separate.
export const observatoryCircuits=[
  {name:'雨燕回廊',finish:968,below:91,edges:[[968,960],[972,965],[977,973]]},
  {name:'晚祷回廊',finish:933,below:90,edges:[[933,937],[938,937],[944,943],[939,945],[950,941]]},
  {name:'凝珠回廊',finish:915,below:89,edges:[[915,912],[905,909],[910,905],[917,913]]},
  {name:'子午回廊',finish:892,below:37,edges:[[892,887],[881,887],[889,887],[883,881]]}
]
// Each mask names the actual cells on an equal-shortest first descent (bit i
// indexes zone.cells[i]); side rooms and off-route cells are never discounted.
// Old/new eligible metres per floor on the same direct walk: 5/32, 3/20,
// 3/36 and 9/21 bays. No change to encounter teams, experience or RNG rolls.
const approach=[
  [960,5/32,[3,2,0,0,0,3,2,3,1,6,14,1,0,15,7,3,1,0,7,0,3,0,3,15,7,7,3,0,30,7]],
  [930,3/20,[0,0,0,6,3,0,0,2,1,1,63,3,2,1,0,0,0,1,6,15,3,3,1,3,0,0,0,0,0,0]],
  [900,3/36,[7,3,2,0,0,6,3,3,5,1,31,3,1,0,1,3,0,109,3,0,0,1,28,0,0,1,1,0,3,3]],
  [870,9/21,[16,0,0,0,0,5,0,0,0,1,1,3,1,3,7,1,0,3,3,0,1,0,2,12,3,3,0,0,0,0]]
]
const descentLandings=[91,90,89,92]
export function makeObservatoryShutters(barricade,zones){
  return observatoryCircuits.map((spec,i)=>{
    const [first,scale,masks]=approach[i]
    const landings=descentLandings.slice(i).map(id=>'0:'+id)
    const pace={scale,complete:s=>!!s.roomExploration?.wallDoors?.['92-26']||landings.some(k=>s.visited[k])}
    for(const [j,mask] of masks.entries())if(mask){
      const z=zones.get(first+j)
      if(!z)continue
      z.workshopPace=pace
      z.cells.forEach((t,bit)=>{if(mask&(1<<bit))t.workshopPace=pace})
    }
    const edges=spec.edges.filter(([a,b])=>zones.has(a)&&zones.has(b))
    const shutters=edges.map(([a,b])=>{
      const g={name:spec.name,open:false,observatory:true,key:'observatory-'+a+'-'+b}
      const e=g.edge=barricade(g,a,b)
      if(e.h!==e.base)throw Error('Layer mismatch on observatory return door '+a+'-'+b)
      g.trigger=e.cell.id===a?e.cell:e.other
      g.back=g.trigger===e.cell?e.other:e.cell
      return g
    })
    return {...spec,edges,shutters}
  })
}
// A v7 save that already reached the descent or opened the ground-floor front
// door keeps the old return passages. No relocation, save reset, or new quest.
export function syncObservatory(w,state){
  let below=!!(state.roomExploration?.wallDoors?.[w.clock.key]||state.visited?.['0:92'])
  let changed=false
  for(let i=w.observatory.length-1;i>=0;i--){
    const circuit=w.observatory[i],seen=state.visited||{}
    below=below||!!seen['0:'+circuit.finish]||!!seen['0:'+circuit.below]
    for(const g of circuit.shutters){
      const open=!g.ruinBlocked&&(g.ruinSheared||below||!!state.roomExploration?.wallDoors?.[g.key])
      if(g.open!==open){g.open=open;changed=true}
    }
  }
  if(changed)w.revision++
}

// Old v7 saves can be made while crossing an arch that is now a grille.
// Only reopen that exact former aperture. Never move a pose, change floors,
// repair an unrelated invalid save or open the whole floor from the near side.
export function retainObservatoryPassage(w,state,p){
  if(state.zone!==0||!(state.node>=870&&state.node<990)||!p||!Number.isFinite(p.y))return
  for(const {shutters} of w.observatory)for(const g of shutters){
    const e=g.edge
    if((state.node!==e.cell.id&&state.node!==e.other.id)||Math.abs(p.y-e.base)>.001)continue
    const x=p.x-e.x,z=p.z-e.z
    if(Math.abs(x*e.nx+z*e.nz)>=.52||Math.abs(x*e.nz-z*e.nx)>=1.83)continue
    if(g.open)continue
    ;(state.roomExploration.wallDoors??={})[g.key]=true
  }
}
