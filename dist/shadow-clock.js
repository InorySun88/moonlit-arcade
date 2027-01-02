// A visual clock for each earned image. Combat owns damage, RNG and targets;
// poses, blade trails and labels all sample the same resolved contact times.
const rhythm=[.16,.36,.52,.79,1]
export function shadowPhases(hits,span){
  const times=[...new Set(hits.map(h=>h.at).filter(Number.isFinite))].sort((a,b)=>a-b)
  let room=Math.min(.43, Math.max(0,span-(times.at(-1)??0))*.85)
  for(let i=1;i<times.length;i++)room=Math.min(room,(times[i]-times[i-1])*.86)
  return rhythm.map(r=>r*room)
}
// In 蝶葬 the two finishing cuts are only two frames apart: the same monotone
// warp preserves both cuts for every source rather than letting its second
// contact overtake its first. The authored lead camera never changes clocks.
export function burialClock(index,contacts){
  const delay=[3,6,10,15,20][index],knots=[[0,0],[29+delay,29],[90+delay*.45,90]]
  for(const c of contacts)if(c.shadowIndex===index+1&&Number.isFinite(c.sourceFrame)){
    const last=knots.at(-1)
    if(c.frame>last[0]&&c.sourceFrame>last[1])knots.push([c.frame,c.sourceFrame])
  }
  knots.push([300,300])
  return frame=>{
    const f=Math.max(0,Math.min(300,frame))
    for(let n=1;n<knots.length;n++)if(f<=knots[n][0]){
      const [t0,s0]=knots[n-1],[t1,s1]=knots[n]
      const sample=s0+(s1-s0)*(f-t0)/(t1-t0),nearest=Math.round(sample)
      // Do not let a sub-epsilon tick select the preceding authored cut.
      return Math.abs(sample-nearest)<1e-8?nearest:sample
    }
    return 300
  }
}
