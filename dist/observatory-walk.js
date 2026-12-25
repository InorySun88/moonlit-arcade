// First arrival crosses the galleries, not a corridor between adjacent stairs.
// Return shutters occupy existing flat doorways. They lift together as soon as
// the player reaches the stair-side hall; regular side bolts remain separate.
export const observatoryCircuits=[
  {name:'雨燕回廊',finish:968,below:91,edges:[[968,960],[972,965],[977,973]]},
  {name:'晚祷回廊',finish:933,below:90,edges:[[933,937],[938,937],[944,943],[939,945],[950,941]]},
  {name:'凝珠回廊',finish:915,below:89,edges:[[915,912],[905,909],[910,905],[917,913]]},
  {name:'子午回廊',finish:892,below:37,edges:[[892,887],[881,887],[889,887],[883,881]]}
]
export function makeObservatoryShutters(barricade){
  return observatoryCircuits.map(spec=>{
    const shutters=spec.edges.map(([a,b])=>{
      const g={name:spec.name,open:false,observatory:true,key:'observatory-'+a+'-'+b}
      const e=g.edge=barricade(g,a,b)
      if(e.h!==e.base)throw Error('Layer mismatch on observatory return door '+a+'-'+b)
      g.trigger=e.cell.id===a?e.cell:e.other
      g.back=g.trigger===e.cell?e.other:e.cell
      return g
    })
    return {...spec,shutters}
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
      const open=below||!!state.roomExploration?.wallDoors?.[g.key]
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
