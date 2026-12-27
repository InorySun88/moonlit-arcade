// Sample the outside of the right arm at two review cameras. Select in bind space,
// then find the supporting vertices along each arc in the moving pose.
export function armContour(frame,rest,vertex,step=2){
 const rise=frame===1281
 const rad=Math.PI/180,yaw=rad*(rise?-20:-24),pitch=rad*(rise?7:6)
 const points=[]
 for(let j=0;j<rest.length;j+=3){
  if(rest[j]>-.106||rest[j+1]<1.08)continue
  const [x,y,z]=vertex(j/3)
  const u=x*Math.cos(yaw)-z*Math.sin(yaw)
  const v=y*Math.cos(pitch)-(x*Math.sin(yaw)+z*Math.cos(yaw))*Math.sin(pitch)
  points.push({i:j/3,u,v})
 }
 const samples=[]
 function arc(from,to,select){
  const region=points.filter(({i,v})=>select(rest[3*i],rest[3*i+1],v))
  for(let a=from;a<=to;a+=step){
   const dx=-Math.cos(a*rad),dy=Math.sin(a*rad)
   let best=-Infinity,index
   for(const {i,u,v} of region){
    const d=u*dx+v*dy
    if(d>best){best=d;index=i}
   }
   if(index===undefined)throw Error('Empty arm contour at '+frame)
   samples.push({index,mm:best*1000})
  }
 }
 if(rise)arc(25,83,(_,y)=>y>1.31)
 else{
  arc(-53,-15,(_,y,h)=>y>1.337&&h>1.252)
  arc(-32,52,(x,y)=>x<-.165&&y>1.088&&y<1.22)
 }
 return samples
}


// A consistently wound indexed surface uses a directed edge at most once.
// Opposite walls can collapse onto one edge on fine embossed lines.
export function repeatedEdge(index,num){
 const edges=new Set()
 for(let i=0;i<index.length;i++){
  const id=index[i]*num+index[i%3===2?i-2:i+1]
  if(edges.has(id))return true
  edges.add(id)
 }
 return false
}

