// Adapt the continuous switch in Yinling's #153 field.html to the archer's
// named joints. Phase is always expressed in cycles of the selected clip.
import {Vector3,Quaternion,MathUtils} from 'three'

export const offset=.18
export function advance(s,target,dt){
 const previous=s.weight,k=11.475,err=previous-target
 const v=s.velocity+k*err,decay=Math.exp(-k*dt)
 s.weight=target+(err+v*dt)*decay
 s.velocity=(s.velocity-v*k*dt)*decay
 s.lag.forEach((w,i)=>{s.lag[i]=MathUtils.damp(w,s.weight,1/(.018+.012*i),dt)})
 return dt*MathUtils.lerp(60/56,60/40,(previous+s.weight)/2)
}

function bootPads(model,bone){
 const mesh=model.getObjectByName('Boots'),pads=[]
 for(const [name,[start,count]] of Object.entries(mesh.userData.ranges)){
  if(!/^(Sole|Heel)\./.test(name)||name[5]!==bone.name.at(-1))continue
  for(let i=start;i<start+count;i++)pads.push(bone.worldToLocal(mesh.getVertexPosition(i,new Vector3())))
 }
 return pads
}

function ground(foot,pads){
 // A weighted average of two planted poses can sink through the ground.
 // Lift only the penetrating foot with the original two-link knee solution.
 foot.updateWorldMatrix(true,false)
 const m=foot.matrixWorld.elements
 let low=Infinity
 for(const p of pads)low=Math.min(low,m[13]+p.x*m[1]+p.y*m[5]+p.z*m[9])
 if(low>=.00042)return
 const shin=foot.parent,thigh=shin.parent
 const pos=b=>new Vector3().setFromMatrixPosition(b.matrixWorld)
 const q=b=>new Quaternion().setFromRotationMatrix(b.matrixWorld)
 const a=pos(shin).sub(pos(thigh)),b=pos(foot).sub(pos(shin))
 const axis=a.clone().add(b)
 axis.y+=.00042-low
 const d=axis.length(),length=(a.lengthSq()-b.lengthSq()+d*d)/(2*d)
 axis.normalize()
 const u=a.clone().projectOnPlane(axis).setLength(Math.sqrt(Math.max(0,a.lengthSq()-length*length))).addScaledVector(axis,length)
 const v=axis.multiplyScalar(d).sub(u)
 const turn=(from,to,bone)=>new Quaternion().setFromUnitVectors(from.normalize(),to.normalize()).multiply(q(bone))
 const qa=turn(a,u,thigh),qb=turn(b,v,shin)
 thigh.quaternion.copy(q(thigh.parent).invert().multiply(qa))
 shin.quaternion.copy(qa.invert().multiply(qb))
 foot.quaternion.copy(qb.invert().multiply(q(foot)))
}

export function prepare(model,bones,walk,run){
 const feet=[bones.FootR,bones.FootL].map(b=>[b,bootPads(model,b)])
 const layers=[['Pony1','Jade','PleatsL','PleatsR','PleatsFront','PleatsBack'],
               ['Pony2','TrailL1','TrailR1'],['Pony3','TrailL2','TrailR2','Sleeve2'],
               ['Pony4','TrailL3','TrailR3','Sleeve3']]
 const tails=layers.flatMap((list,i)=>list.map(name=>[bones[name],i,...[walk,run].map(c=>
   c.tracks.find(t=>t.name===name+'.quaternion').createInterpolant())]))
 const temp=new Quaternion()
 return (s,t1,t2)=>{
  for(const [bone,i,a,b] of tails){
   bone.quaternion.fromArray(a.evaluate(t1)).slerp(temp.fromArray(b.evaluate(t2)),s.lag[i])
  }
  for(const [foot,pads] of feet)ground(foot,pads)
 }
}
