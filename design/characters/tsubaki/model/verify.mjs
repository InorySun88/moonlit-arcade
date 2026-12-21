// Re-open the exported bytes so the checks include glTF channel binding,
// inverse bind matrices, quantisation and the interpolation between baked keys.
import assert from 'node:assert/strict'
import {radius,lashLength,count,stations,pathAt} from './lash.mjs'
import {pose} from './motion.mjs'
import {centre,d,outlet,grip} from './hands.mjs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import fs from 'node:fs'
process.chdir(import.meta.dirname)
const file=fs.readFileSync('Tsubaki.glb')
// No DOM image decoder in Node. The offline browser test decodes all maps.
const loader=new GLTFLoader().register(()=>({name:'MeshOnly',loadTexture:()=>Promise.resolve(new T.Texture())}))
const {scene,animations}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')
const find=name=>scene.getObjectByName(name),mixer=new T.AnimationMixer(scene)
const V=()=>new T.Vector3(),tmp=V(),dir=V(),start=V(),tri=new T.Triangle(),ray=new T.Ray()
const {min,max,abs,sqrt}=Math
const right=find('RightHand'),joints=Array.from({length:count+1},(_,i)=>find('Lash'+i))
const pos=joints.map(V),r=pos.map((_,i)=>radius(i/count)*1.046)
const lookup=new Map(),subjects=[]
scene.updateMatrixWorld(true)
// Probe the imported bind surfaces, independent of the viewer lighting.
// A single convex rib cage or a flat wrap would erase both paired profiles.
function front(name){
  const {geometry,material}=find(name),surface=new T.Mesh(geometry,material)
  const probe=new T.Raycaster(V(),new T.Vector3(0,0,-1))
  return (x,y)=>{
    probe.ray.origin.set(x/100,y/100,.35)
    const [hit]=probe.intersectObject(surface,false)
    assert(hit&&hit.point.z>0,name+' front at '+[x,y])
    return 100*hit.point.z
  }
}
const bodyFront=front('Figure_Complexion'),bodice=front('Wrap_Bodice'),lining=front('Wrap_Lining')
for(const s of [-1,1]){
  assert(bodyFront(s*3,145)-bodyFront(0,145)>2,'upper chest contour')
  assert(bodice(s*6,139)-bodice(0,139)>1,'draped front contour')
  assert(lining(s*10.95,149.3)>bodyFront(s*10.95,149.3),'collar clearance')
}
scene.traverse(m=>{
  if(!m.isSkinnedMesh||m.name.startsWith('Kaeritoge_'))return
  const p=Array.from({length:m.geometry.attributes.position.count},V)
  const group=/^LeftCup/.test(m.name)?'palm':/Sleeve|Wrist|RightGrip/.test(m.name)?'arm':
    /Boot/.test(m.name)?'boots':/Coiffure|Chignon|Scalp|Temples|Fray|Stud|Pins|Pollen|Filaments|Ear|Teardrop|Winter|Face|Lid/.test(m.name)?'head':
    /Skirt|Turnback|Legs|Keeper/.test(m.name)?'skirt':'body'
  const obj={m,p,bounds:new T.Box3(),group}
  lookup.set(m.name,obj)
  subjects.push(obj)
})
// The long edge can pass beside a triangle without going near any vertex.
const point=V(),hit=V(),rayP=V(),other=new T.Line3()
let segLength2,segEnd
function segmentSq(a,b){
  const k=ray.distanceSqToSegment(a,b,rayP,point)
  if(rayP.distanceToSquared(ray.origin)<=segLength2)return k
  return other.set(a,b).closestPointToPoint(segEnd,true,point).distanceToSquared(segEnd)
}
function setSegment(i){
  start.copy(pos[i])
  segEnd=pos[i+1]
  dir.subVectors(segEnd,start)
  segLength2=dir.lengthSq()
  ray.set(start,dir.normalize())
}
function separation(){
  let gap=1
  for(let i=0;i<count;i++){
    setSegment(i)
    for(let j=i+3;j<count;j++){
      if(pos[i].distanceToSquared(pos[j])>64)continue
      gap=min(gap,sqrt(segmentSq(pos[j],pos[j+1]))-r[i]-r[j])
    }
  }
  return gap
}
function triangleGap(a,b,c,end){
  if(ray.intersectTriangle(a,b,c,false,hit)&&start.distanceToSquared(hit)<=segLength2)return 0
  tri.set(a,b,c)
  return sqrt(min(tri.closestPointToPoint(start,point).distanceToSquared(start),
    tri.closestPointToPoint(end,point).distanceToSquared(end),
    segmentSq(a,b),segmentSq(b,c),segmentSq(c,a)))
}
function skin({m,p,bounds}){
  bounds.makeEmpty()
  for(let i=0;i<p.length;i++){
    m.getVertexPosition(i,p[i]).applyMatrix4(m.matrixWorld).multiplyScalar(100)
    bounds.expandByPoint(p[i])
  }
  assert(Number.isFinite(bounds.min.x+bounds.min.y+bounds.min.z),m.name)
}
const box=new T.Box3(),tb=new T.Box3()
function clearance({m,p,bounds},limit){
  const index=m.geometry.index.array
  let result=limit
  for(let i=0;i<count;i++){
    const end=pos[i+1]
    start.copy(pos[i])
    box.makeEmpty().expandByPoint(start).expandByPoint(end).expandByScalar(r[i]+limit)
    if(!box.intersectsBox(bounds))continue
    setSegment(i)
    for(let j=0;j<index.length;j+=3){
      const a=p[index[j]],b=p[index[j+1]],c=p[index[j+2]]
      tb.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
      if(!tb.intersectsBox(box))continue
      const gap=triangleGap(a,b,c,end)-r[i]
      result=min(gap,result)
    }
  }
  return result
}
const soleNames=['RightBoot','LeftBoot'].flatMap(n=>[n+'_Sole',n+'_Umber'])
const rightGrip=lookup.get('RightGrip_Skin')
const ferrule=find('Kaeritoge_Gilt'),socket=[]
for(let i=0;i<ferrule.geometry.attributes.position.count;i++){
  const p=right.worldToLocal(ferrule.getVertexPosition(i,V())).multiplyScalar(100)
  if(p.distanceTo(outlet)<.01)socket.push(i)
}
assert(socket.length,'missing centre of outlet')
// The whole rigid flower, including outer petals, fits in a measured sphere.
const budCenter=grip(-7),bud=V()
let bound=0
for(const name of ['Gilt','Light_gold','Antique_gold']){
  const m=find('Kaeritoge_'+name)
  for(let i=0;i<m.geometry.attributes.position.count;i++){
    const p=right.worldToLocal(m.getVertexPosition(i,tmp)).multiplyScalar(100)
    if(dir.subVectors(p,centre).dot(d)<-5.24)bound=max(bound,p.distanceTo(budCenter))
  }
}
function cuffGap({m,p}){
  const idx=m.geometry.index.array
  let gap=1
  for(let i=0;i<idx.length;i+=3){
    tri.set(p[idx[i]],p[idx[i+1]],p[idx[i+2]])
    gap=min(gap,tri.closestPointToPoint(bud,point).distanceTo(bud)-bound)
  }
  return gap
}
function grasp(){
  // Palm, wrist pad and five separate elliptical sweeps in hands.mjs.
  const fingers=Array(5).fill(Infinity)
  for(let i=1367;i<rightGrip.p.length;i++){
    const f=Math.floor((i-1367)/312)
    const q=right.worldToLocal(tmp.copy(rightGrip.p[i]).multiplyScalar(.01)).multiplyScalar(100).sub(centre)
    const along=q.dot(d)
    fingers[f]=min(fingers[f],q.addScaledVector(d,-along).length())
  }
  return fingers
}
function inspect(clip){
  const action=mixer.clipAction(clip)
  action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play()
  const fps=60,N=Math.round(clip.duration*fps),peak=[.16,.41,.69,.966].map(f=>({index:Math.round(f*count),best:0,time:0}))
  let minArc=Infinity,maxArc=0,root=0,low=Infinity,sole=0,digits=[Infinity,0],yaw=0,loop=0
  const gap={self:1,cuff:1},first=[],hand=[],watch=clip.name==='Return'
  const initial=soleNames.map(()=>[])
  for(let frame=0;frame<=N;frame++){
    const t=frame/fps
    mixer.setTime(t)
    scene.updateMatrixWorld(true)
    let arc=0
    for(let i=0;i<=count;i++){
      joints[i].getWorldPosition(pos[i]).multiplyScalar(100)
      low=min(low,pos[i].y-r[i])
      if(i)arc+=pos[i].distanceTo(pos[i-1])
      if(!frame)first.push(pos[i].clone())
      if(frame===N)loop=max(loop,first[i].distanceTo(pos[i]))
    }
    gap.self=min(gap.self,separation())
    minArc=min(minArc,arc);maxArc=max(maxArc,arc)
    root=max(root,ferrule.getVertexPosition(socket[0],tmp).multiplyScalar(100).distanceTo(pos[0]))
    const axis=tmp.copy(d).transformDirection(right.matrixWorld)
    yaw=max(yaw,axis.angleTo(dir.subVectors(pos[1],pos[0])))
    if(watch&&t>.85&&t<2.86){
      // Compare with the same unpulsed guide. Remove tangential sliding.
      const nominal=stations(pathAt(pose(t,true),t,0))
      for(const k of peak){
        const i=k.index,tangent=dir.subVectors(nominal[i+1],nominal[i-1]).normalize()
        const dz=tmp.subVectors(pos[i],nominal[i]).projectOnPlane(tangent).z
        if(dz>k.best){k.best=dz;k.time=t}
      }
    }
    right.localToWorld(bud.copy(budCenter).multiplyScalar(.01)).multiplyScalar(100)
    let contact=2
    for(const o of subjects){
      skin(o)
      const g=o.group
      if(/^(RightSleeve|Wrist)/.test(o.m.name))gap.cuff=min(gap.cuff,cuffGap(o))
      const delta=clearance(o,g==='palm'?2:1)
      if(g==='palm')contact=min(contact,delta)
      gap[g]=min(gap[g]??Infinity,delta)
    }
    if(!watch||t<=.24||t>=4.22)hand.push(contact)
    const tips=grasp()
    digits=[min(digits[0],...tips),max(digits[1],...tips)]
    soleNames.forEach((name,i)=>{
      const obj=lookup.get(name)
      sole=max(sole,abs(obj.bounds.min.y))
      if(!frame)initial[i]=obj.p.map(v=>v.clone())
      else for(let k=0;k<obj.p.length;k++)sole=max(sole,initial[i][k].distanceTo(obj.p[k]))
    })
  }
  action.stop()
  const results={clip:clip.name,frames:N+1,cm:[minArc,maxArc],nominal:lashLength,root,axisDeg:yaw*180/Math.PI,low,
    drift:sole,loop,digits,hand:[min(...hand),max(...hand)],gap,peak:watch?peak:undefined}
  console.log(JSON.stringify(results,(_,x)=>typeof x==='number'?+x.toFixed(6):x))
  return results
}
assert.deepEqual(animations.map(c=>c.name),['Idle','Return'])
for(const clip of animations){
  const {cm,root,axisDeg,low,drift,loop,digits,hand,gap,peak}=inspect(clip)
  assert(cm[0]>lashLength*.995&&cm[1]<lashLength*1.005,'lash length')
  assert(root<.03&&axisDeg<.1,'socket')
  assert(low>0&&drift<.001&&loop<.001,'ground / loop')
  assert(digits[0]>1.19&&digits[1]<1.36,'grip radius')
  assert(hand[0]>-.09&&hand[1]<.17,'coil contact')
  // A 1 cm broad-phase clearance is reported as 1 even if the gap is larger.
  for(const [name,distance] of Object.entries(gap))assert(distance>=(name==='palm'?-.09:0),name)
  if(peak)for(let i=0;i<peak.length;i++){
    assert(peak[i].best>10,'wave collapsed')
    if(i)assert(peak[i].time>peak[i-1].time+.1,'wave propagation')
  }
}
