// World metres. A post lives inside its authored cell; its path is a visible
// patrol, not the trigger volume for the entire tile. No campaign RNG is used.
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
      if(!best||length>best.length)best={x:x-a*dx,z:z-a*dz,dx,dz,length,phase}
      if(length>=stride*2-.02)return best
    }
  }
  // Dense scenery can block the middle of a post. Try every remaining
  // walkable half-metre patch instead of resurrecting a tile-wide trigger.
  if(!best)for(let ox=-3.25;ox<=3.25;ox+=.5)for(let oz=-3.25;oz<=3.25;oz+=.5){
    const x=post.x+ox,z=post.z+oz
    if(floorAt(map,post,x,z,.32)!=null)return {x,z,dx:1,dz:0,length:0,phase}
  }
  return best
}
export function patrolPose(map,post,lane,time){
  if(!lane)return
  const {x,z,dx,dz,length,phase}=lane
  const u=(time*.92+phase*.47)%(2*length||1),forward=u<length
  const d=length?(forward?u:2*length-u):0,px=x+dx*d,pz=z+dz*d
  return {x:px,y:map.floor(px,pz,false,post.h),z:pz,yaw:Math.atan2(forward?dx:-dx,forward?dz:-dz)}
}
export function fieldInitiative(map,player,guard,yaw,strike){
  if(!guard)return
  const dx=guard.x-player.x,dz=guard.z-player.z,d=Math.hypot(dx,dz)
  if(d>(strike?reach:body)||Math.abs(guard.y-player.y)>.5)return
  // Same height at both ends isn't enough: a wall or a gap can lie between.
  const n=Math.max(1,Math.ceil(d/.12))
  for(let i=0;i<=n;i++){
    const f=i/n,x=player.x+dx*f,z=player.z+dz*f,y=player.y+(guard.y-player.y)*f
    if(!map.at(x,z,y)||!map.clear(x,z,.1,0,y)||Math.abs(map.floor(x,z,false,y)-y)>.35)return
  }
  if(strike&&(d<.01||(dx*Math.sin(yaw)-dz*Math.cos(yaw))/d>=.5))return 'player'
  if(d<=body)return 'enemy'
}
