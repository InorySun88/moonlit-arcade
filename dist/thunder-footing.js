// 迅雷 is a through-cut, not a lunge with a reversible model offset. Choose a real
// mark once, outside the target's footprint. All points are in the duel stage.
import {V,fade} from './geometry.js'
import {returnPath,groundSample} from './battle-footing.js'
const angle=(a,b)=>Math.atan2(a.x-b.x,a.z-b.z)
const arc=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const radius=a=>a.surface??(a.id==='lord_0'?2.45:Math.max(.38,(a.shade||.6)*(a.root.scale.x||1)))
const tilts=[0,.25,-.25,.5,-.5,.76,-.76,1,-1,1.22,-1.22,1.48,-1.48,1.66,-1.66]
// Continuous clearance of a quadratic flash. Each chord is tested against
// the entire obstacle disk, plus the exact maximum interpolation error of a
// quadratic between its sampled endpoints; checking isolated points alone
// can miss a secondary foe crossing between two samples.
function clearFlash(entry,control,end,other,legal){
  if(!legal(entry.x,entry.z)||!legal(control.x,control.z)||!legal(end.x,end.z))return false
  const n=24,error=Math.hypot(entry.x-2*control.x+end.x,entry.z-2*control.z+end.z)/(4*n*n)
  let ax=entry.x,az=entry.z
  for(let i=1;i<=n;i++){
    const q=i/n,p=1-q,bx=p*p*entry.x+2*p*q*control.x+q*q*end.x,bz=p*p*entry.z+2*p*q*control.z+q*q*end.z
    const dx=bx-ax,dz=bz-az,dd=dx*dx+dz*dz
    for(const actor of other){
      const x=actor.home.x-ax,z=actor.home.z-az,u=dd?Math.max(0,Math.min(1,(x*dx+z*dz)/dd)):0
      if(Math.hypot(x-u*dx,z-u*dz)<radius(actor)+.26+error)return false
    }
    ax=bx;az=bz
  }
  return true
}
export function thunderFooting(victim,actors,home,start,reach,first,facing){
  const mark=victim.home,body=radius(victim),originAngle=angle(start,mark),face=facing??victim.root.rotation.y
  // The shared stage's column ring is narrower than the visible floor. The two
  // special encounter stages have open ground extending past the normal back wall.
  const nearWall=home===460?-10:-4.38,halfWidth=home===460?4.38:3.43
  const legal=(x,z)=>Math.abs(x-home)<=halfWidth&&z>=nearWall&&z<=5.25
  const other=[...actors.values()].filter(a=>a!==victim&&!a.gone)
  const free=(x,z)=>legal(x,z)&&other.every(a=>Math.hypot(x-a.home.x,z-a.home.z)>radius(a)+.26)
  const range=Math.max(body+.46,reach),gap=start.distanceTo(mark)
  // Preserve the existing direct entry on clear stages. After a true side
  // displacement and retarget, the old start-to-entry line can cross a third
  // body. Route the full approach around all living fighters before the hit,
  // including the entry itself. Only the selected target may be crossed.
  const original=start.clone().lerp(mark,Math.max(0,1-range/Math.max(.001,gap)))
  const entry=V(),end=V(),control=V()
  let enter=originAngle,entryPath=null,found=false
  search: for(const offset of [0,.25,-.25,.5,-.5,.76,-.76,1,-1,1.22,-1.22,1.48,-1.48]){
    const approach=originAngle+offset
    if(offset)entry.set(mark.x+range*Math.sin(approach),0,mark.z+range*Math.cos(approach))
    else entry.copy(original)
    if(!free(entry.x,entry.z))continue
    const path=returnPath(start,home,entry,actors,.28,true)
    if(!path)continue
    for(const tilt of tilts)for(const r of [range,Math.max(body+.34,range*.78)]){
      const rear=face+Math.PI+tilt
      end.set(mark.x+r*Math.sin(rear),0,mark.z+r*Math.cos(rear))
      if(!free(end.x,end.z))continue
      for(const bias of [1,-1,0]){
        // Preserve the original through-cut arc whenever both complete
        // pieces are clear. Otherwise try another valid shoulder/side.
        const side=Math.min(1.3,.35+body)*bias
        control.set((entry.x+end.x)*.5+side*Math.cos(approach),0,(entry.z+end.z)*.5-side*Math.sin(approach))
        if(clearFlash(entry,control,end,other,legal)){
          enter=approach;entryPath=path;found=true;break search
        }
      }
    }
  }
  // An enclosed flank is not permission to occupy another fighter or snap
  // back to the encounter origin. Stay on the current legal mark instead.
  if(!found){end.copy(start);entry.copy(start);control.copy(start)}
  return {entry,end,control,entryPath,enter,turn:arc(enter,angle(end,mark)),first}
}
export function thunderStep(out,start,path,t,forward){
  const {entry,end,control,entryPath,first}=path,u=fade(t,first-.01,first+.072),v=1-u
  if(t<first-.01){
    const progress=Math.min(1,Math.max(forward,fade(t,first-.07,first-.01)))
    return entryPath?groundSample(entryPath,progress,out):out.lerpVectors(start,entry,progress)
  }
  out.set(v*v*entry.x+2*u*v*control.x+u*u*end.x,0,v*v*entry.z+2*u*v*control.z+u*u*end.z)
  return out
}
export const thunderFacing=(path,t)=>path.enter+path.turn*fade(t,path.first+.072,path.first+.30)
