// Physical presentation only. The event and its interaction stay on the original tile.
const wallFaces=new WeakMap()
const signs=[-1,1]
function fixtures(map){
  let faces=wallFaces.get(map)
  if(faces)return faces
  faces=new Map()
  function add(tile,nx,nz){
    if(!tile)return
    if(!faces.has(tile))faces.set(tile,[])
    faces.get(tile).push([nx,nz])
  }
  for(const {cell,other,nx,nz,port,exit,seal} of map.walls){
    if(port||exit||seal&&seal!==map.curtain?.mailReturn)continue
    add(cell,nx,nz);add(other,-nx,-nz)
  }
  wallFaces.set(map,faces)
  return faces
}
export function outerChestSpot(map,tile){
  const {x,z,h}=tile,faces=fixtures(map).get(tile)||[]
  // Prefer a corner against a wall, off both approach axes; ties are stable across reloads.
  const corners=signs.flatMap(dx=>signs.map(dz=>[dx,dz]))
  const shift=Math.abs(tile.u+3*tile.v)%4
  corners.push(...corners.splice(0,shift))
  const score=([dx,dz])=>faces.reduce((n,[a,b])=>n+(dx*a+dz*b>0?1:0),0)
  corners.sort((a,b)=>score(b)-score(a))
  for(const [a,b] of [[2.35,2.35],[2.75,2.1],[2.1,2.75],[1.78,2.25],[2.25,1.78],[1.65,1.65],[1.22,2.63],[2.63,1.22],[2.62,.16],[.16,2.62]]){
    for(const [dx,dz] of corners){
      const X=x+a*dx,Z=z+b*dz
      if(!map.clear(X,Z,.70,0,h))continue
      // The rotated lid and feet must fit on one level, not just the pivot.
      if(!signs.every(i=>signs.every(j=>{
        const u=X+i*.63,v=Z+j*.63
        return map.at(u,v,h)===tile&&Math.abs(map.floor(u,v,false,h)-h)<.002&&Math.abs(map.floor(u,v,true,h)-h)<.002
      })))continue
      const dist=Math.hypot(a,b),ux=a*dx/dist,uz=b*dz/dist
      const front={x:X-ux*.97,z:Z-uz*.97}
      const p={x,y:map.floor(x,z,false,h),z}
      map.walk(p,front.x-x,front.z-z)
      if(Math.hypot(p.x-front.x,p.z-front.z)>.03||Math.abs(p.y-h)>.025)continue
      return {x:X,y:h,z:Z,yaw:Math.atan2(-ux,-uz)}
    }
  }
}
