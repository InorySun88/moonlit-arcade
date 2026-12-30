// 迅雷 is a through-cut, not a lunge with a reversible model offset. Choose a real
// mark once, outside the target's footprint. All points are in the duel stage.
import {V,fade} from './geometry.js'
const angle=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const radius=a=>a.surface??(a.id==='lord_0'?2.45:Math.max(.38,(a.shade||.6)*(a.root.scale.x||1)))
const tilts=[0,.25,-.25,.5,-.5,.76,-.76,1,-1,1.22,-1.22,1.48,-1.48,1.66,-1.66]
export function thunderFooting(victim,actors,home,start,reach,first,facing){
  const mark=victim.home,body=radius(victim),enter=angle(start,mark),face=facing??victim.root.rotation.y
  // The shared stage's column ring is narrower than the visible floor. The two
  // special encounter stages have open ground extending past the normal back wall.
  const nearWall=home===460?-10:-4.38,halfWidth=home===460?4.38:3.43
  const legal=(x,z)=>Math.abs(x-home)<=halfWidth&&z>=nearWall&&z<=5.25
  const other=[...actors.values()].filter(a=>a!==victim&&!a.gone)
  const free=(x,z)=>legal(x,z)&&other.every(a=>Math.hypot(x-a.home.x,z-a.home.z)>radius(a)+.26)
  const range=Math.max(body+.46,reach),gap=start.distanceTo(mark)
  // Do not wind back to the front if the caster already entered from a flank.
  const entry=start.clone().lerp(mark,Math.max(0,1-range/Math.max(.001,gap)))
  const end=V(),control=V()
  let found=false
  search: for(const tilt of tilts)for(const r of [range,Math.max(body+.34,range*.78)]){
    const rear=face+Math.PI+tilt
    end.set(mark.x+r*Math.sin(rear),0,mark.z+r*Math.cos(rear))
    if(!free(end.x,end.z))continue
    for(const bias of [1,-1,0]){
      // Bent flash path skirts the body; no old-position blink at the end.
      const side=Math.min(1.3,.35+body)*bias
      control.set((entry.x+end.x)*.5+side*Math.cos(enter),0,(entry.z+end.z)*.5-side*Math.sin(enter))
      let ok=true
      for(let i=1;i<10;i++){
        const q=i/10,p=1-q
        if(!free(p*p*entry.x+2*p*q*control.x+q*q*end.x,p*p*entry.z+2*p*q*control.z+q*q*end.z)){ok=false;break}
      }
      if(ok){found=true;break search}
    }
  }
  // An enclosed flank must not put her inside a fighter or through a wall.
  if(!found){end.copy(start);entry.copy(start);control.copy(start)}
  return {entry,end,control,enter,turn:arc(enter,angle(end,mark)),first}
}
export function thunderStep(out,start,path,t,forward){
  const {entry,end,control,first}=path,u=fade(t,first-.01,first+.072),v=1-u
  if(t<first-.01)return out.lerpVectors(start,entry,Math.max(forward,fade(t,first-.07,first-.01)))
  out.set(v*v*entry.x+2*u*v*control.x+u*u*end.x,0,v*v*entry.z+2*u*v*control.z+u*u*end.z)
  return out
}
export const thunderFacing=(path,t)=>path.enter+path.turn*fade(t,path.first+.072,path.first+.30)
