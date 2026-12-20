// World metres. Keep the clear strip reserved by the room designs, but station
// the field model in its middle. Placement and field initiative never roll RNG.
const body=.68, reach=1.65, stride=1.8
function floorAt(map,post,x,z,r){
  if(map.at(x,z,post.h)!==post||!map.clear(x,z,r,0,post.h))return
  const y=map.floor(x,z,false,post.h)
  if(Math.abs(y-post.h)<.5)return y
}
export function patrolLane(map,post){
  const phase=(post.id*17+post.cell*7)%23,dirs=phase%2?[[1,0],[0,1]]:[[0,1],[1,0]]
  let best
  for(const [ox,oz] of [[0,0],[.85,0],[-.85,0],[0,.85],[0,-.85],[1.3,1.3],[-1.3,-1.3],[1.3,-1.3],[-1.3,1.3]]){
    const x=post.x+ox,z=post.z+oz
    if(floorAt(map,post,x,z,.32)==null)continue
    for(const [dx,dz] of dirs){
      const end=sign=>{
        let d=0
        while(d+.15<=stride+.001&&floorAt(map,post,x+(d+.15)*sign*dx,z+(d+.15)*sign*dz,.32)!=null)d+=.15
        return d
      }
      const a=end(-1),b=end(1),length=a+b
      if(!best||length>best.length)best={x:x-a*dx,z:z-a*dz,dx,dz,length}
      if(length>=stride*2-.02)return best
    }
  }
  // Dense scenery can block the middle of a post. Try every remaining
  // walkable half-metre patch for a safe stationary position.
  if(!best)for(let ox=-3.25;ox<=3.25;ox+=.5)for(let oz=-3.25;oz<=3.25;oz+=.5){
    const x=post.x+ox,z=post.z+oz
    if(floorAt(map,post,x,z,.32)!=null)return {x,z,dx:1,dz:0,length:0}
  }
  return best
}
export function patrolPose(map,post,lane){
  if(!lane)return
  const {dx,dz,length}=lane,x=lane.x+dx*length/2,z=lane.z+dz*length/2
  return {x,y:map.floor(x,z,false,post.h),z,yaw:Math.atan2(dx,dz)}
}

// A guard watches its authored walkable cell, not a disc around the model.
// Inspect the live map at eye level for sight, at ground level for a strike.
// This keeps doors/walls, gaps, stacked galleries and real stair treads distinct.
function clearLine(map,player,guard,eye,post){
  const dx=guard.x-player.x,dz=guard.z-player.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12))
  for(let i=0;i<=n;i++){
    const f=i/n,x=player.x+dx*f,z=player.z+dz*f,y=player.y+(guard.y-player.y)*f
    const tile=map.at(x,z,y)
    if(!tile||post&&tile!==post||!map.clear(x,z,.1,eye,y)||
      Math.abs(map.floor(x,z,false,y)-y)>(eye||.35))return false
  }
  return true
}
export function inGuardZone(map,post,player,guard){
  if(!guard||map.at(player.x,player.z,player.y)!==post||
    Math.abs(map.floor(player.x,player.z,false,player.y)-player.y)>.35||
    !map.clear(player.x,player.z,.29,0,player.y))return false
  return clearLine(map,player,guard,1.3,post)
}
export function fieldInitiative(map,player,guard,yaw,strike){
  if(!guard)return
  const dx=guard.x-player.x,dz=guard.z-player.z,d=Math.hypot(dx,dz)
  if(d>(strike?reach:body)||Math.abs(guard.y-player.y)>.5||!clearLine(map,player,guard,0))return
  if(strike&&(d<.01||(dx*Math.sin(yaw)-dz*Math.cos(yaw))/d>=.5))return 'player'
  if(d<=body)return 'enemy'
}
