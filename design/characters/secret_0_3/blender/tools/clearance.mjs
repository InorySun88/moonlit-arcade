// Test the actual skin from the fan's local frame. The central axis and all hit times
// stay fixed. Close the pleats only as far as the nearest point requires.
import * as T from '../../../../../dist/vendor/three.js'
import {V,Q,rot} from './source.mjs'
const {sin,cos,min,max,hypot,abs,asin,atan2,PI}=Math
export function fitFan(b,bones,parts,record){
 const order=bones.map(t=>b[t.name]),bind=order.map(j=>new T.Matrix4().makeTranslation(...j.bind.toArray().map(x=>-x)))
 const m=order.map(()=>new T.Matrix4())
 const obstacles=[],fur=[],train=[]
 for(const p of parts){
   if(/^(Grip|Fan|Foxfire)/.test(p.name))continue
   const tail=p.name.startsWith('Tail_')
   const step=tail?7:/Hair/.test(p.name)?21:/Porcelain|Inner|Palm/.test(p.name)?5:11
   const list=tail?fur:obstacles
   for(let i=0;i<p.xyz.length/3;i+=step){
     const point=V().fromArray(p.xyz,i*3)
     const a=p.joints[i*4],c=p.joints[i*4+1],w=p.weights[i*4+1]
     list.push({point,a:m[a],c:m[c],w,id:a})
   }
   // The wide strokes brush the hem, so that sheet is also kept at full detail.
   if(/Train/.test(p.name))for(let i=0;i<p.xyz.length/3;i+=2){
     const a=p.joints[i*4],c=p.joints[i*4+1]
     train.push({point:V().fromArray(p.xyz,i*3),a:m[a],c:m[c],w:p.weights[i*4+1],id:a})
   }
 }
 const q=V(),p=V(),rel=new T.Matrix4(),level=new Map()
 function set(v){
   p.copy(v.point).applyMatrix4(v.a)
   if(v.w)p.lerp(q.copy(v.point).applyMatrix4(v.c),v.w)
 }
 function frame(display,wide=false){
   b.Origin.updateMatrixWorld(true)
   if(b['Tail_-4']&&b.Pelvis.getWorldPosition(q).y<.945){
     level.clear()
     for(const j of order.keys())m[j].multiplyMatrices(order[j].matrixWorld,bind[j])
     for(const v of fur){
       set(v)
       if(p.y<.014){
         const name=order[v.id].name.split('_').slice(0,2).join('_')
         level.set(name,max(level.get(name)||0,.014-p.y))
       }
     }
     for(const [n,h] of level)b[n].position.add(V(0,h,0).applyQuaternion(b.Pelvis.getWorldQuaternion(Q()).invert()))
   }
   rel.copy(b.Fan.matrixWorld).invert()
   for(const j of order.keys())m[j].multiplyMatrices(rel,order[j].matrixWorld).multiply(bind[j])
   let cap=1.23-b.Leaf_18.rotation.z
   for(const v of wide?[...obstacles,...train]:obstacles){
     set(v)
     if(p.y<-.022||p.y>.325||p.z<(display?-.012:-.022)||p.z>(display?.015:.029)||abs(p.x)>.317)continue
     const r=hypot(p.x,p.y)
     if(r>.318||r<.007)continue
     cap=min(cap,abs(atan2(p.x,p.y))-asin(min(1,.015/r)))
   }
   return max(.112,cap)
 }
 // Lead the collision by a few frames and open more slowly after it.
 function sweep(poses,clock,cap){
   const last=cap.length-1
   for(let i=1;i<=last;i++)cap[i]=min(cap[i],cap[i-1]+5.3*(clock[i]-clock[i-1]))
   for(let i=last-1;i>=0;i--)cap[i]=min(cap[i],cap[i+1]+5.7*(clock[i+1]-clock[i]))
   for(const [i,value] of cap.entries()){
     for(let j=0;j<=18;j++){
       const turn=(j-9)*(1.23-value)/9
       rot(0,0,turn).toArray(poses,10*(i*bones.length+record['Leaf_'+j])+3)
     }
   }
 }
 // Her own strokes swing the outer tails into the floor and the inner ones into the fan.
 // Find the smallest turn at the root that clears each: up for the floor, back for the fan.
 const plumes=[...new Set(fur.map(v=>order[v.id].name.split('_').slice(0,2).join('_')))]
 const hairs=new Map(plumes.map(n=>[n,fur.filter(v=>order[v.id].name===n||order[v.id].name.startsWith(n+'_'))]))
 function curl(n){
   for(const [end,share] of [['_Curl',.179],['_Tip',.198]])b[n+end].quaternion.identity().slerp(b[n].quaternion,share)
 }
 function raise(n,k){
   if(!k)return
   const o=b[n],up=V(0,1,-.35).normalize().applyQuaternion(o.parent.getWorldQuaternion(Q()).invert())
   const dir=b[n+'_Curl'].rest.clone().applyQuaternion(o.quaternion).normalize(),axis=V().crossVectors(dir,up)
   if(axis.lengthSq()>1e-6)o.quaternion.premultiply(Q().setFromAxisAngle(axis.normalize(),min(k,dir.angleTo(up))))
   curl(n)
 }
 function lift(){
   b.Origin.updateMatrixWorld(true)
   rel.copy(b.Fan.matrixWorld).invert()
   const open=1.23-b.Leaf_18.rotation.z+.05
   return plumes.map(n=>{
     const o=b[n],q0=o.quaternion.clone(),list=hairs.get(n),ids=[n,n+'_Curl',n+'_Tip'].map(k=>record[k])
     function hit(k){
       o.quaternion.copy(q0);curl(n);raise(n,k)
       o.updateMatrixWorld(true)
       for(const j of ids)m[j].multiplyMatrices(order[j].matrixWorld,bind[j])
       let fan=0
       for(const v of list){
         set(v)
         if(p.y<.012)return 1
         p.applyMatrix4(rel)
         const r=hypot(p.x,p.y)
         if(abs(p.z-.002)<.034&&r<.322&&(r<.05||abs(atan2(p.x,p.y))<open))fan=2
       }
       return fan
     }
     const why=hit(0)
     let k=0
     if(why)for(const turn of why===1?[1]:[-1,1]){
       for(k=.05*turn;abs(k)<.9&&hit(k);)k+=.05*turn
       if(abs(k)<.9)break
     }
     o.quaternion.copy(q0);curl(n)
     return k
   })
 }
 // The tassel is thrown along the leaf, or off to its side, whenever hanging straight would cross her.
 const flung=[V(.11,1,.324).normalize(),V(-1,.05,.42).normalize()]
 function swing(k,way=0){
   const o=b.FanCord,dir=V(0,-1,0).applyQuaternion(o.quaternion)
   const axis=V().crossVectors(dir,flung[way]).normalize()
   o.quaternion.setFromUnitVectors(V(0,-1,0),dir.clone().applyAxisAngle(axis,min(k,dir.angleTo(flung[way]))))
 }
 function dangle(way){
   b.Origin.updateMatrixWorld(true)
   const o=b.FanCord,q0=o.quaternion.clone(),at=o.getWorldPosition(V()),near=[]
   for(const j of order.keys())m[j].multiplyMatrices(order[j].matrixWorld,bind[j])
   for(const v of [...obstacles,...fur,...train]){
     set(v)
     if(p.distanceTo(at)<.32)near.push(p.clone())
   }
   let best=0,most=-1
   for(let k=0;k<3.1;k+=.1){
     o.quaternion.copy(q0);swing(k,way);o.updateMatrixWorld(true)
     const inv=o.matrixWorld.clone().invert()
     let room=.05
     for(const v of near){
       const {x,y,z}=p.copy(v).applyMatrix4(inv)
       if(y>.03||y<-.27||abs(x)>.08||abs(z)>.09)continue
       const h=min(1,max(0,(-y-.104)/.104)),r=h>0?.012+.009*h:y<-.027&&y>-.069?.022:.012
       room=min(room,max(y,-y-.217,hypot(x-.013*sin(3*h)*h,z-.017*h)-r))
     }
     if(room>most+.0005){most=room;best=k}
     if(room>.006)break
   }
   o.quaternion.copy(q0)
   return [best,most]
 }
 // Reach the full turn on time, and glide into and out of it.
 function ease(rows,clock){
   const reach=.1,part=s=>{
     const pick=v=>max(0,v*s)
     const peak=rows.map((r,i)=>r.map((_,j)=>max(...rows.map((o,l)=>abs(clock[l]-clock[i])<=reach?pick(o[j]):0))))
     return rows.map((r,i)=>r.map((_,j)=>{
       let sum=0,n=0
       for(const [l,o] of peak.entries()){
         const w=max(0,1-abs(clock[l]-clock[i])/reach)
         sum+=w*o[j];n+=w
       }
       return s*sum/n
     }))
   }
   const up=part(1),back=part(-1)
   return rows.map((r,i)=>r.map((_,j)=>up[i][j]+back[i][j]))
 }
 return {dangle,swing,frame,sweep,lift,ease,raise:row=>row.forEach((k,i)=>raise(plumes[i],k))}
}


// A nearly straight IK elbow can transfer half a revolution of roll in one
// key. Transport the local axes first. Redistribute only the excess twist,
// then undo it in each child so the cuff, wrist position and fan stay put.
export function unwind(bones,record,sides,poses,clock){
 const offset=(i,j)=>(bones.length*i+j)*10
 function capSpeed(turns,rate=22){
   const smooth=turns.slice()
   for(let r=0;r<24;r++)for(let i=1;i<smooth.length;i++){
     const v=smooth[i]-smooth[i-1],limit=rate*(clock[i]-clock[i-1])
     const over=.5*(v-max(-limit,min(v,limit)))
     smooth[i]-=over;smooth[i-1]+=over
   }
   return smooth
 }
 // A singular pole can also flip the actual elbow while the wrist keeps moving
 // smoothly. Limit the swivel around the shoulder-to-wrist line, not the stroke.
 const read=(i,j)=>Q().fromArray(poses,offset(i,j)+3).normalize()
 const write=(i,j,q)=>q.toArray(poses,offset(i,j)+3)
 for(const side of sides){
   const [a,e,h]=side.slice(3).map(n=>record[n])
   const p=V().fromArray(poses,offset(0,e)),w=V().fromArray(poses,offset(0,h))
   const data=[],swivel=[]
   for(let i=0;i<clock.length;i++){
     const upper=read(i,a),lower=upper.clone().multiply(read(i,e))
     const arm=p.clone().applyQuaternion(upper)
     const axis=w.clone().applyQuaternion(lower).add(arm).normalize()
     const pole=arm.projectOnPlane(axis).normalize()
     const last=data.at(-1)
     if(!last)swivel.push(0)
     else{
       const prev=last.pole.clone().applyQuaternion(Q().setFromUnitVectors(last.axis,axis))
       swivel.push(swivel.at(-1)+atan2(axis.dot(V().crossVectors(prev,pole)),prev.dot(pole)))
     }
     data.push({axis,pole,upper,lower,palm:lower.clone().multiply(read(i,h))})
   }
   const smooth=capSpeed(swivel,31)
   // Spread an isolated palm reversal over its approach. Never change the
   // target hand position. Only the very fast change in facing is eased.
   const target=data.map(x=>x.palm.clone())
   const trim=record[side[3].replace(/Arm$/,'Sleeve')]
   for(const [i,row] of data.entries()){
     const correction=Q().setFromAxisAngle(row.axis,smooth[i]-swivel[i])
     const top=correction.clone().multiply(row.upper)
     write(i,a,top)
     write(i,h,correction.clone().multiply(row.lower).invert().multiply(target[i]))
     if(trim!=null)write(i,trim,top.clone().invert().multiply(row.upper).multiply(read(i,trim)))
   }
 }
 for(const side of sides)for(const parent of [3,4]){
   const j=record[side[parent]],end=record[side[parent+1]]
   const children=bones.flatMap((b,k)=>b.parent===side[parent]?[k]:[])
   const axis=V().fromArray(poses,offset(0,end)).normalize()
   let previous
   const turns=[]
   for(let i=0;i<clock.length;i++){
     const q=Q().fromArray(poses,offset(i,j)+3).normalize()
     if(!previous)turns.push(0)
     else{
       const from=axis.clone().applyQuaternion(previous),to=axis.clone().applyQuaternion(q)
       const d=Q().setFromUnitVectors(from,to).multiply(previous).invert().multiply(q)
       let a=2*atan2(d.x*axis.x+d.y*axis.y+d.z*axis.z,d.w)
       if(a>PI)a-=2*PI
       if(a< -PI)a+=2*PI
       turns.push(turns.at(-1)+a)
     }
     previous=q
   }
   const smooth=capSpeed(turns)
   for(const [i,value] of smooth.entries()){
     if(abs(value-turns[i])<1e-7)continue
     const c=Q().setFromAxisAngle(axis,value-turns[i]),k=offset(i,j)
     Q().fromArray(poses,k+3).multiply(c).toArray(poses,k+3)
     c.invert()
     for(const h of children){
       const l=offset(i,h)
       Q().fromArray(poses,l+3).premultiply(c).toArray(poses,l+3)
       if(h!==end)V().fromArray(poses,l).applyQuaternion(c).toArray(poses,l)
     }
   }
 }
}
