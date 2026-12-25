import * as T from '../../../../../dist/vendor/three.js'
export const role={"name":"Sosuke","cn":"宗介","id":"sosuke","weapon":"裁风","family":"spear","core":["Pelvis","Spine","Ribs","Neck","Head"],"limbs":[["RightThigh","RightShin","RightFoot","RightArm","RightElbow","RightHand"],["LeftThigh","LeftShin","LeftFoot","LeftArm","LeftElbow","LeftHand"]],"face":"Profile","skin":"Throat","chin":1.626,"eye":1.708,"portrait":1.706,"base":1.424,"height":1.89,"hero":"gale_09","signature":"滑枪收穗","grip":["Saikaze"],"tip":[0,1.066,0],"bottom":[0,-1.19,0],"ink":"#283d65","accent":"#51838a","art":"sosuke-front-jrpg.png","sheet":"sosuke-sheet.png","type":"长枪","tagline":"回风流 · 滑枪收穗","gaze":1.127,"frame":2.45,"artFrame":[2.35,1.567],"clipWidth":1.79}
import {V,Q,rot,ori,pos} from './source.mjs'
import {fade,sample,clamp,lerp} from '../../../../../dist/geometry.js'
const {sin,cos,PI,exp,max,min,abs}=Math
const Y=V(0,1,0),Z=V(0,0,1),down=V(0,-1,0)
const bell=(a,w)=>exp(-(a*a)/(w*w))
export const palm=s=>V(-s*.0246,-.0756,.012)
const restRoll=rot(PI/2)
function relax(m,v,side='Left'){
 for(const k of ['Palm','Digits','Nails'])m[side+k][0]=v
}
function walkCoat(b,legs,hip,phase,run){
 const pelvis=ori(hip),inv=pelvis.clone().invert(),front=V(0,0,1).applyQuaternion(pelvis)
 const yaw=rot(0,Math.atan2(front.x,front.z)),level=yaw.clone().invert()
 const up=inv.clone().multiply(yaw)
 for(const l of legs){
   const {s,shin,foot}=l,k=pos(shin).sub(pos(hip)).applyQuaternion(level),f=pos(foot).sub(pos(hip)).applyQuaternion(level)
   const width=max(.014,s*k.x-.064,s*f.x-.105),prefix=s<0?'Right':'Left'
   const lift=max(0,1.01-hip.position.y)
   const gusset=b[prefix+'Gusset']
   const knee=hip.worldToLocal(pos(shin)),kick=fade(knee.z,.215,.421)
   gusset.position.add(V(s*(.013+max(0,s*knee.x-.087)*.92+.145*kick),.054*kick,.011+max(0,knee.z-.08)*.34))
   for(const back of [0,1])for(const tail of [0,1]){
     const j=b[prefix+(back?'Train':tail?'':'Skirt')+(tail?'Hem':'')]
     const z=back?min(-.011,k.z-.068,f.z*(tail?1:.74)-.04):max(.008,k.z-.009,f.z*(tail?.8:.6)+.019)
     const over=tail?.034+.04*sin(phase+s):0
     const delta=V(s*(width+tail*(.034+.008*sin(phase+s))+back*.063*fade(legs[1-l.i].foot.getWorldPosition(V()).y,.16,.30)),lift*(tail?1.09:.59)+abs(z)*(tail?.27:.068),z-(back?over+(run?.088:.017):0))
     j.position.copy(j.rest).add(delta).applyQuaternion(up)
     j.quaternion.copy(up)
   }
 }
}
// Parallel transport around the forearm keeps the glove stable when IK passes through a straight elbow.
const previous=new Map()
function stabilize(leg,orient,t){
 const {elbow,hand,arm}=leg
 const q=ori(hand),ref=previous.get(leg),axis=hand.rest.clone().normalize()
 const bend=pos(hand).sub(pos(elbow)).normalize()
 let twist=ori(elbow)
 if(t&&ref){
   twist=Q().setFromUnitVectors(ref.axis,bend).multiply(ref.twist)
   const minimal=Q().setFromUnitVectors(axis.applyQuaternion(q),bend).multiply(q)
   const f=twist.angleTo(minimal)
   twist.slerp(minimal,min(.21,.085/max(.0001,f)))
 }
 orient(elbow,twist);orient(hand,q)
 previous.set(leg,{axis:bend,twist})
}
function streamers(b,orient,phase,run,attack,idle){
 for(let i=0;i<2;i++)for(let k=0;k<6;k++){
   const p=phase-.54*k+i*.79
   const dir=V(-.63+.58*i+.48*cos(p*.63-1.86)+.17*sin(p*.54),-1,(run?-1.76:attack?-.49:idle?.08:-.77)+.21*sin(p))
   if(idle)dir.set(-.88+.437*i+.78*fade(k,2,5)+.13*cos(p),-1,.12+.15*sin(p))
   const q=Q().setFromUnitVectors(down,dir.normalize()).multiply(rot(0,.43*sin(p),0))
   orient(b['Ribbon'+i+k],q)
 }
}
export function finish({b,legs,hip,world,t,run,phase,morph,c,src,orient,arm,solve,original,name,adjust}){
 const [r,l]=legs,staff=b.Saikaze,cycle=2*PI,still=name==='Idle'
 const f=original?t*cycle/(still?4:5.4):c?t*6:phase*cycle
 const hold=(q,shift)=>{
   staff.position.copy(palm(-1)).addScaledVector(Z,shift)
   staff.quaternion.copy(restRoll)
   orient(r.hand,q)
 }
 const grip=(right,q,d,shift,other,otherQ,release=0)=>{
   const A=palm(-1).applyQuaternion(q),B=palm(1).applyQuaternion(otherQ)
   const axis=Z.clone().applyQuaternion(q)
   const rel=axis.multiplyScalar(d).sub(B).add(A)
   const target=right.clone().sub(A)
   const open=other?.clone().sub(target)
   if(open)rel.lerp(open,release)
   // Intersect both reach spheres by translating the CONTACT pair as a unit.
   for(let n=0;n<18;n++)for(const [i,j] of legs.entries()){
     const center=pos(j.arm)
     if(i)center.sub(rel)
     const a=j.elbow.rest.length(),b=j.hand.rest.length()
     target.sub(center).clampLength(abs(a-b)+.0001,a+b-.00055).add(center)
   }
   const pole=j=>src?adjust.poles[j.i]:V(j.s<0?.11:2.85,-.48,j.s<0?-.25:.59).lerp(V(j.s*.95,-.69,-.73),1-release)
   const elbow=pole(r)
   if(original&&name==='Tassels'){
     const shift=.46*bell(t-1.428,.23)+.32*bell(t-1.75,.15)+.92*bell(t-2.51,.145)
     elbow.applyAxisAngle(target.clone().sub(pos(r.arm)).normalize(),-shift)
   }
   const err1=arm(r,target,q,elbow),err2=arm(l,target.clone().add(rel),otherQ,pole(l))
   hold(q,shift)
   return max(err1,err2)
 }
 let error=0
 if(original){
   const u=still?0:t,breath=sin(f),turn=fade(u,.35,1.39)*fade(u,4.92,3.7),push=fade(u,1.69,1.98)*fade(u,2.78,2.24),groom=fade(u,2.45,3.34)*fade(u,4.52,3.72)
   hip.position.add(V(-.011*breath-.037*turn,.003*breath-.062*turn,.114*push))
   hip.rotation.y=-.38*turn+.27*push
   b.Spine.rotation.set(.015*breath+.254*push,-.167*turn+.133*push,.011*breath)
   b.Ribs.rotation.set(.008*cos(f)+.042*push,-.115*turn+.22*push,0)
   b.Neck.rotation.set(.035+.08*groom,.22*turn+.11*groom,0)
   b.Head.rotation.set(.028*sin(f)+.088*groom,.23*turn-.019*sin(f),-.02*breath)
   for(const j of legs){
     const s=j.s,front=s===1
     const to=V(s*(.153+.073*turn),.105+(front?.063*(bell(u-1,.205)+bell(u-4.39,.244)):0),-.007+(front?.265:-.131)*turn)
     solve(j.thigh,j.shin,j.foot,to,V(s*.15,0,1),rot(0,s*.178-.32*turn))
   }
   const span=fade(u,.14,1.17)*fade(u,5.28,4.13)
   const [x,y,z,pitch,yaw,roll,d,shift]=sample([
     [0,-.38,1.19,.293,PI/2,0,0,.23,0],[.29,-.38,1.19,.293,PI/2,0,0,.23,0],
     [.71,-.362,1.32,.345,1.013,.58,.39,.243,.012],[1.29,-.28,1.243,.176,.233,.614,-.21,.372,.23],
     [1.67,-.288,1.205,.053,.103,.601,-.16,.474,.35],[2,-.224,1.274,.397,.143,.29,.23,.226,.506],
     [2.22,-.248,1.274,.397,.141,.294,-.069,.226,.506],[2.8,-.338,1.237,.205,.15,.729,-.52,.387,.248],
     [3.29,-.329,1.25,.141,.116,.93,.49,.566,-.052],[3.76,-.309,1.22,.14,.098,.91,.37,.526,-.035],
     [4.19,-.318,1.276,.119,.458,.694,.51,.304,.044],[4.68,-.376,1.236,.333,1.164,.39,.19,.23,.014],
     [5.11,-.38,1.19,.293,PI/2,0,0,.23,0],[5.4,-.38,1.19,.293,PI/2,0,0,.23,0]],u)
   const rollBack=.94*fade(u,2.87,3.33)*fade(u,4.47,3.89)
   const q=rot(-pitch,yaw,roll-.92*(1-span)+1.09*bell(u-2.499,.185)-rollBack)
   const ql=q.clone().multiply(rot(0,0,2.91+rollBack+.95*fade(u,.9,1.23)*fade(u,3.23,2.87)))
   const release=1-fade(u,.43,1.29)*fade(u,4.99,4.16)
   const other=V(-.143-.007*sin(f),1.195+.003*breath,.239+.104*span)
   const rub=rot(-PI/2,-.19,-PI/2+.054)
   ql.slerp(rub,release)
   error=grip(V(x,max(y,1.19-shift-(1-sin(pitch))*1.19),z),q,d,shift,other,ql,release)
   relax(morph,clamp(release+.28*groom))
   morph.Profile=[max(bell(u-3.68,.063),bell(t-1.46,.071)),.22+.71*push,.48*groom]
 }else if(c){
   const {distance,right}=spearPose(hip,r,l)
   const qr=adjust.turn.clone().multiply(r.srcHand).multiply(rot(0,0,adjust.roll[0])),ql=adjust.turn.clone().multiply(l.srcHand).multiply(rot(0,0,adjust.roll[1]))
   error=grip(right.add(adjust.delta).addScaledVector(Z.clone().applyQuaternion(qr),adjust.slide),qr,distance,.559-adjust.slide,null,ql)
   morph.Profile[1]=.44+.56*clamp(src.feet.strike||0)
 }else{
   const q=rot(-.184+.049*sin(f),.077+.344*fade(pos(r.hand).z,.124,.41),-1.59)
   hold(q,.192)
   relax(morph,.86)
 }
 if(c)for(const l of legs)stabilize(l,orient,t)
 walkCoat(b,legs,hip,f,run)
 for(const s of [-1,1])b[(s<0?'Right':'Left')+'Nape'].rotation.set(.035*sin(f)+.18*(run?1:0),.014*s,.026*sin(f+s))
 streamers(b,orient,f,run,c,original)
 return error
}

const selections=new WeakMap()
export function observe({add,legs,b,hip,root,records,gait,src,name,t,hit}){
 const S=b.Saikaze,tip=S.localToWorld(V(...role.tip)),rear=S.localToWorld(V(...role.bottom))
 const axis=tip.clone().sub(rear).normalize(),grip=legs.map(l=>l.hand.localToWorld(palm(l.s)))
 const along=p=>p.clone().sub(rear).dot(axis)
 const radial=p=>p.distanceTo(rear.clone().addScaledVector(axis,clamp(along(p),0,2.256)))
 add('lengthMm',1000*abs(tip.distanceTo(rear)-2.256))
 add('minTipMm',1000*tip.y,'min')
 add('minRearMm',1000*rear.y,'min')
 add('rightGripMm',1000*radial(grip[0]))
 if(src||name==='Tassels'&&t>1.29&&t<4.16)add('leftGripMm',1000*radial(grip[1]))
 if(src){
   const r=src.b['right hand'],q=ori(r),h=pos(r).add(V(.0167,-.0652,.0147).applyQuaternion(q))
   const dir=V(0,0,1).applyQuaternion(q)
   add('spearAngleDeg',axis.angleTo(dir)*180/PI)
   add('tipOffsetMm',1000*tip.clone().sub(pos(hip)).distanceTo(h.addScaledVector(dir,1.625).sub(pos(src.b.pelvis))))
 }
 const r=records[0].mesh
 if(!selections.has(r))selections.set(r,{
   cloth:r.select(/Haori|Lining|WhiteBorders|WindScrolls|Jinbaori|Shoulder|Kimono|Cuff|Biceps|Trousers|Throat|Profile|Crown|Nape|Revers|NeckLocks|Brocade|Sash|Boot|Collar|Bracer|Wrap|Brass|FrostFeather|ObsidianSilver/,1),
   right:r.select(/^RightDigits/),left:r.select(/^LeftDigits/),bracer:r.select(/^RightBracer|^RightWrap/,2),
   hem:r.select(/Lining$/,1),hair:r.select(/NeckLocks$/,5)
 })
 const g=selections.get(r),v=V(),d=V(),m=V()
 function dist(p){
   m.subVectors(p,rear)
   return m.addScaledVector(axis,-clamp(m.dot(axis),0,2.256)).lengthSq()
 }
 let nearest=Infinity
 let piece,u,whereAt
 for(const a of g.cloth){
   const d=dist(r.point(a,v))
   if(d<nearest){nearest=d;piece=a.piece;u=along(v);whereAt=V().fromArray(a.P,a.j)}
 }
 if(process.env.DEBUG_CONTACT&&nearest<.0136**2)console.log('risk',piece,name,Math.round(t*60),u.toFixed(2),whereAt.toArray().map(x=>Math.round(100*x)).join("/"),hit)
 add('minBodyShaftMm',1000*(Math.sqrt(nearest)-.0136),'min')
 if(nearest<.0136**2)add('shaftRisk',1)
 if(name==='Idle'||hit||gait||name==='Tassels'){
   for(const label of ['right','left']){
     if(label==='left'&&!src)continue
     let gap=.01
     for(const a of g[label])gap=min(gap,dist(r.point(a,v)))
     add('min'+label+'DigitMm',(Math.sqrt(gap)-.0136)*1000,'min')
   }
 }
 if(name==='Idle'&&Math.round(t*60)%6===0){
   let near=Infinity
   const pts=g.bracer.map(a=>r.point(a,V()))
   for(const a of g.left){
     r.point(a,v)
     for(const p of pts)near=min(near,p.distanceToSquared(v))
   }
   add('touchMm',1000*Math.sqrt(near))
 }
 let nearestLeg=Infinity,low=Infinity,where
 for(const leg of legs){
   const line=new T.Line3(pos(leg.thigh),pos(leg.shin)),shin=new T.Line3(pos(leg.shin),pos(leg.foot))
   for(const a of g.hem){
     r.point(a,v)
     low=min(low,v.y)
     for(const segment of [line,shin]){
       const u=segment.closestPointToPointParameter(v,true),p=segment.at(u,d)
       const radius=segment===line?lerp(.078,.053,u):.049
       if(segment===line&&u<.16)continue
       const delta=p.distanceTo(v)-radius
       if(delta<nearestLeg){
         nearestLeg=delta
         if(process.env.DEBUG_LINING){
           const X=V().fromArray(a.P,a.j)
           where=[leg.s,a.piece,segment===line?'thigh':'shin',u,...X.toArray(),...hip.worldToLocal(v.clone()).toArray(),...hip.worldToLocal(p.clone()).toArray()]
         }
       }
     }
   }
 }
 if(process.env.DEBUG_LINING&&nearestLeg<-.005)console.log('hem',name,Math.round(t*60),Math.round(nearestLeg*1000),where.slice(0,3).join('/'),where.slice(3).map(x=>Math.round(x*100)).join('/'))
 add('minHemFloorMm',low*1000,'min')
 add('minLegLiningMm',nearestLeg*1000,'min')
}
// Pivot about the reference tip. Only adjust right-hand position and wrist axis when a
// wide shoulder or the rigid rear of this spear crosses the source motion.
function spearPose(hip,r,l){
 const reference=j=>j.srcWrist.clone().add(V(-j.s*.0167,-.0652,.0147).applyQuaternion(j.srcHand))
 const R=reference(r),L=reference(l),axis=Z.clone().applyQuaternion(r.srcHand)
 return {axis,right:pos(hip).add(R),distance:L.sub(R).dot(axis)}
}
export function candidates({b,hip,legs,src,t,c,parts}){
 const [r,l]=legs,{axis,right,distance}=spearPose(hip,r,l)
 const tangent=V(axis.z,0,-axis.x).normalize(),vertical=V().crossVectors(axis,tangent).normalize()
 const obstacles=[]
 function sphere(x,r){obstacles.push([x,r+.019])}
 for(const j of [hip,b.Spine,b.Ribs]){
   const p=pos(j)
   for(const sign of [-1,1])sphere(p.clone().add(V(sign*.068,.026,0).applyQuaternion(ori(j))),j===b.Ribs?.124:.113)
 }
 for(const sign of [-1,1]){
   sphere(b.Ribs.localToWorld(V(.046*sign,.12,0)),.135)
   sphere(b.Ribs.localToWorld(V(.137*sign,.117,0)),.095)
   sphere(b.Ribs.localToWorld(V(.199*sign,.163,0)),.088)
   sphere(b.Ribs.localToWorld(V(.087*sign,-.077,0)),.127)
   sphere(hip.localToWorld(V(.078*sign,.106,0)),.131)
   sphere(hip.localToWorld(V(.148*sign,.026,.026)),.091)
   sphere(hip.localToWorld(V(.128*sign,.038,.106)),.084)
   sphere(hip.localToWorld(V(.114*sign,.089,.111)),.079)
   sphere(hip.localToWorld(V(.208*sign,-.094,-.096)),.089)
   sphere(b.Ribs.localToWorld(V(.144*sign,-.04,.028)),.079)
   sphere(b.Ribs.localToWorld(V(.233*sign,.164,.033)),.086)
   sphere(b.Spine.localToWorld(V(.116*sign,.027,-.015)),.096)
   sphere(b.Spine.localToWorld(V(.119*sign,.012,.027)),.089)
   sphere(b.Spine.localToWorld(V(.14*sign,.038,.052)),.052)
 }
 sphere(pos(b.Neck),.119)
 for(const [y,radius] of [[.021,.089],[.11,.119]])sphere(b.Head.localToWorld(V(0,y,0)),radius)
 for(const leg of legs){
   sphere(pos(leg.arm),.092)
   sphere(b.Ribs.localToWorld(V(leg.s*.162,.04,.096)),.053)
   sphere(b.Ribs.localToWorld(V(leg.s*.19,.082,.1)),.052)
   sphere(b.Ribs.localToWorld(V(leg.s*.207,.097,-.092)),.051)
   sphere(pos(leg.thigh),.103)
   sphere(hip.localToWorld(V(leg.s*.196,-.072,-.078)),.109)
   sphere(pos(leg.thigh).lerp(pos(leg.shin),.41),.086)
   sphere(pos(leg.thigh).lerp(pos(leg.shin),.78),.071)
 }
 // Avoid the moving inner panels in a held crouch and the ferrule grazing the tail.
 walkCoat(b,legs,hip,6*t,false)
 b.Origin.updateMatrixWorld(true)
 const bones=Object.values(b)
 const mats=bones.map(j=>new T.Matrix4().makeTranslation(-j.bind.x,-j.bind.y,-j.bind.z).premultiply(j.matrixWorld))
 const copy=V()
 for(const p of parts.filter(x=>/Haori$/.test(x.name))){
   for(let row=21;row<36;row+=3)for(let col=0;col<31;col+=3){
     const i=row*36+col,v=V().fromArray(p.xyz,i*3),q=V()
     for(let k=i*4;k<i*4+4;k++)if(p.weights[k])q.addScaledVector(copy.copy(v).applyMatrix4(mats[p.joints[k]]),p.weights[k])
     sphere(q,row>27?.055:.061)
   }
 }
 const reach=r.hand.rest.length()+r.elbow.rest.length()-.001
 const minReach=abs(r.hand.rest.length()-r.elbow.rest.length())+.019
 const shoulders=legs.map(j=>pos(j.arm))
 const list=[],v=V()
 // The counter-sweep changes sides. Keep the tip on track and bring the ferrule over the crown.
 const reverse=['sweep','spin','wheel'].includes(c.move)&&t<c.track.beats[0]
 const phase=t/c.track.beats[0],base=pos(hip)
 // Keep the left shoulder trim outside the descending shaft during a full spin.
 const switchTime=c.move==='sweep'?.252:.26, u=(phase-switchTime)/(c.move==='sweep'?.361:.39)
 const lift=reverse&&abs(u)<1?cos(u*1.571)**2:0
 for(let i=-8;i<=8;i++)for(let j=-6;j<=(lift?22:6);j++){
   const x=i*.041,z=j*.041
   const aim=axis.clone().addScaledVector(tangent,-x/1.625).addScaledVector(vertical,-z/1.625).normalize()
   const delta=axis.clone().sub(aim).multiplyScalar(1.625)
   const turn=Q().setFromUnitVectors(axis,aim)
   const qR=turn.clone().multiply(r.srcHand),qL=turn.clone().multiply(l.srcHand)
   const start=right.clone().add(delta)
   const centers=[shoulders[0].clone().add(palm(-1).applyQuaternion(qR)),shoulders[1].clone().add(palm(1).applyQuaternion(qL)).addScaledVector(aim,-distance)]
   let lo=-.21,hi=.21
   for(const p of centers){
     const f=v.subVectors(p,start).dot(aim)
     const radius=Math.sqrt(max(0,reach*reach-v.lengthSq()+f*f))
     lo=max(lo,f-radius);hi=min(hi,f+radius)
   }
   const slide=lo<=hi?clamp(0,lo,hi):clamp((lo+hi)*.5,-.21,.21)
   start.addScaledVector(aim,slide)
   for(let k=0;k<3;k++)for(const p of centers)start.sub(p).clampLength(minReach,reach).add(p)
   start.addScaledVector(aim,-slide)
   const tipCost=start.clone().sub(right).distanceToSquared(delta)
   let penalty=0
   for(const [p,rad] of obstacles){
     v.subVectors(p,start)
     const u=clamp(v.dot(aim),-.631,1.625)
     const d2=v.addScaledVector(aim,-u).lengthSq()
     if(d2<rad*rad)penalty+=(rad-Math.sqrt(d2))**2
   }
   penalty+=min(0,start.y+min(-.631*aim.y,1.625*aim.y)+src.at.y-.055)**2
   if(reverse){
     const off=(start.x-base.x)*aim.z-(start.z-base.z)*aim.x
     penalty+=2*(off-(u>0&&c.move!=='sweep'?.297:.263)*clamp(u*2.04,-1,1))**2+.62*min(0,start.y-base.y-.184-lift*.805)**2
   }
   const cost=delta.lengthSq()+1.08*max(0,delta.x)**2+2.41*max(0,delta.y)**2+42*tipCost+.91*slide*slide+740*penalty
   list.push({x,z,cost,delta,turn,slide})
 }
 list.sort((a,b)=>a.cost-b.cost)
 const set=list.slice(0,96)
 set.arms=legs.map((leg,i)=>({
   s:leg.s,start:shoulders[i],A:leg.elbow.rest.length(),B:leg.hand.rest.length(),q:leg.srcHand.clone(),
   target:pos(leg.elbow)
 }))
 set.reference={right,axis,distance,obstacles,swivel:reverse||['dive','plunge'].includes(c.move)}
 return set
}
export function plan(frames){
 for(let i=1;i<frames.length;i++){
   for(const state of frames[i]){
     let best=Infinity
     for(const p of frames[i-1]){
       const e=p.cost+14*((p.x-state.x)**2+(p.z-state.z)**2+.59*(p.slide-state.slide)**2)
       if(e<best){best=e;state.parent=p}
     }
     state.cost+=best
   }
 }
 const out=[]
 let target=frames.at(-1).reduce((a,b)=>a.cost<b.cost?a:b)
 for(let i=frames.length-1;i>=0;i--){
   out[i]={delta:target.delta,turn:target.turn,slide:target.slide}
   target=target.parent
 }
 const smooth=out.map((a,i)=>{
   const delta=a.delta.clone(),turn=a.turn.clone()
   for(const d of [-1,1]){
     const n=out[clamp(i+d,0,out.length-1)]
     const weight=.138*(1-fade(n.delta.distanceTo(a.delta),.064,.182))
     delta.addScaledVector(n.delta,weight).addScaledVector(a.delta,-weight)
     turn.slerp(n.turn,weight)
   }
   const slide=(a.slide*2+out[max(i-1,0)].slide+out[min(out.length-1,i+1)].slide)*.25
   return {delta,turn,slide,poles:[],roll:[]}
 })
 // Elbow circles are sampled in shoulder space. Choose a continuous swivel for each arm.
 for(const side of [0,1]){
   let states=[]
   for(const [i,frame] of frames.entries()){
     const {start,A,B,s,q,target}=frame.arms[side]
     const {right,axis,distance,obstacles}=frame.reference
     const {turn,delta}=smooth[i]
     const dir=axis.clone().applyQuaternion(turn),contact=right.clone().add(delta).addScaledVector(dir,smooth[i].slide)
     const anchors=frame.arms.map(({start,q,s},j)=>start.clone().add(palm(s).applyQuaternion(q).applyQuaternion(turn)).addScaledVector(dir,-j*distance))
     for(let k=0;k<12;k++)for(const p of anchors)contact.sub(p).clampLength(abs(A-B)+.0001,A+B-.00055).add(p)
     const next=[]
     for(const roll of (side?[0,-.45,.45,-.92,.92,-1.43,1.43,-1.76,1.76]:frame.reference.swivel?[0,-.385,.385,-.79,.79,-1.21,1.21,-1.56,1.56]:[0])){
     const wristRotation=q.clone().multiply(rot(0,0,roll))
     const end=contact.clone().addScaledVector(dir,side*distance).sub(palm(s).applyQuaternion(wristRotation).applyQuaternion(turn))
     const u=end.clone().sub(start),d=u.length()
     const along=(A*A-B*B+d*d)/(2*d),rad=Math.sqrt(max(0,A*A-along*along))
     u.normalize()
     const outward=V(s,-1,-.75),norm=outward.clone().projectOnPlane(u)
     if(norm.length()<.01)norm.copy(Y).projectOnPlane(u)
     norm.normalize()
     const toward=V(),turnAxis=V(0,-1,0).applyQuaternion(wristRotation).applyQuaternion(turn)
     for(let step=0;step<44;step++){
       const pole=norm.clone().applyAxisAngle(u,step*PI/22)
       const elbow=start.clone().addScaledVector(u,along).addScaledVector(pole,rad)
       const vector=end.clone().sub(elbow).normalize()
       let cost=(side?.036:.21)*roll*roll+270*max(0,d-A-B+.0008)**2+1.04*elbow.distanceToSquared(target)+.043*(1-pole.dot(norm))*min(1,rad/.18)+.178*max(0,elbow.y-start.y)+.092*max(0,-.17-vector.dot(turnAxis))
       for(const [p,r] of obstacles.slice(0,6))cost+=12*min(0,elbow.distanceTo(p)-r-.035)**2
       const radial=[]
       for(const pt of [elbow,elbow.clone().lerp(start,.27),elbow.clone().lerp(start,.52),elbow.clone().lerp(start,.77),elbow.clone().lerp(end,.31),elbow.clone().lerp(end,.52),elbow.clone().lerp(end,.728),elbow.clone().lerp(end,.892)]){
         toward.subVectors(pt,contact).projectOnPlane(dir)
         radial.push(toward.clone())
         cost+=1100*min(0,toward.length()-(pt.distanceTo(end)<.095?.083:.102))**2
       }
       const a={elbow,vector,pole,cost,roll,radial}
       if(states.length){
         let best=Infinity
         for(const p of states){
           let e=p.cost+(side?2:1.19)*(roll-p.roll)**2+3.48*p.elbow.distanceToSquared(elbow)+.56*p.vector.distanceToSquared(vector)+8.7*max(0,p.vector.distanceToSquared(vector)-.095)
           if(e>=best)continue
           for(let j=0;j<radial.length;j++){
             const m=p.radial[j],n=radial[j],k=m.dot(n)
             if(k<.007) e+=1700*max(0,(j==7?.073:.086)-Math.sqrt(max(0,(m.lengthSq()+n.lengthSq()+2*k)*.25)))**2
           }
           if(e<best){best=e;a.last=p}
         }
         a.cost+=best
       }
       next.push(a)
     }
     }
     next.sort((a,b)=>a.cost-b.cost)
     states=next.slice(0,84)
   }
   let best=states.reduce((a,b)=>a.cost<b.cost?a:b)
   for(let i=smooth.length-1;i>=0;i--){smooth[i].poles.push(best.pole);smooth[i].roll.push(best.roll);best=best.last}
 }
 for(const hand of [0,1]){
 const rolls=smooth.map(a=>a.roll[hand])
 for(let i=0;i<smooth.length;i++)smooth[i].roll[hand]=.48*rolls[i]+.26*(rolls[max(i-1,0)]+rolls[min(i+1,smooth.length-1)])
 }
 return smooth
}

// Preserve every original key. Supplement only spans where local quaternion
// interpolation pulls the guide hand off the rigid shaft.
export function inbetween(times,plan,frame){
 const stamps=[],controls=[]
 let prev
 for(const [i,t] of times.entries()){
   const ctx=frame(t),adj=plan[i]
   finish({...ctx,adjust:adj})
   const bones=Object.values(ctx.b),pose=bones.map(o=>[o.position.clone(),o.quaternion.clone()])
   if(i){
     for(const [j,bone] of bones.entries()){
       bone.position.lerp(prev[j][0],.5)
       bone.quaternion.slerp(prev[j][1],.5)
     }
     const [r,l]=ctx.legs,axis=Z.clone().applyQuaternion(ori(r.hand))
     const gap=l.hand.localToWorld(palm(1)).sub(r.hand.localToWorld(palm(-1))).projectOnPlane(axis).length()
     const divisions=min(6,Math.ceil(Math.sqrt(gap/.0012)))
     for(let j=1;j<divisions;j++){
       const a=plan[i-1],f=j/divisions
       stamps.push(lerp(times[i-1],t,f))
       controls.push({
         turn:a.turn.clone().slerp(adj.turn,f),delta:a.delta.clone().lerp(adj.delta,f),slide:lerp(a.slide,adj.slide,f),
         poles:a.poles.map((p,k)=>p.clone().lerp(adj.poles[k],f)),roll:a.roll.map((v,k)=>lerp(v,adj.roll[k],f))
       })
     }
   }
   stamps.push(t);controls.push(adj);prev=pose
 }
 times.splice(0,times.length,...stamps)
 return controls
}
