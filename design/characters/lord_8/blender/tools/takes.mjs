import {performances,capture,times} from './replay.mjs'
import {original} from './model.js'
import {role} from './role.mjs'
import {V,Q} from './source.mjs'
import {fade} from '../../../../../dist/geometry.js'

function acting(){
 const actor=original()
 function pose(name,t){
   const stage=name==='Invitation',fall=name==='Recover'
   if(name==='Display')t=.998-role.originTime+.107*Math.sin(t*Math.PI)
   const low=fall?fade(t,.128,.784)*(1-fade(t,1.26,2.011)):0
   actor.root.scale.setScalar(stage?role.stageScale:1)
   actor.pose(t+(fall?2.65:stage?0:role.originTime),0,0,0,0,low,0,'',0,null,stage?2:0,low,stage?1:0)
   actor.root.scale.setScalar(1)
   return capture(actor)
 }
 return (name,title,seconds,form='native')=>{
   const clock=times(seconds),frames=clock.map(t=>pose(name,t))
   if(form!=='native'||name==='Idle'){
     const goal=frames[0]
     for(const [i,a] of frames.entries()){
       const f=fade(clock[i],seconds-(form==='native'?.39:.194),seconds)
       if(!f)continue
       for(let k=0;k<goal.length;k++){
         if(k%11===3&&k<a.length-6){
           Q().fromArray(a,k).slerp(Q().fromArray(goal,k),f).normalize().toArray(a,k)
           k+=3
         }else a[k]+=f*(goal[k]-a[k])
       }
     }
   }
   return {name,title,seconds,form,clock,frames,beats:[],scale:name==='Invitation'?role.stageScale:1}
 }
}
export function library(quick=false){
 const act=acting()
 const actorPeriod=()=>role.duration/1.18
 const personal=[act('Idle','待机',role.duration),act('Invitation',role.signature,actorPeriod()),
   act('Walk','步行',56/60,'gait'),act('Run','跑步',40/60,'gait'),act('Recover','伏地 · 起身',2.35),act('Display',role.weapon,2,'study')]
 if(quick)return personal
 const battles=performances()
 return [...personal,...battles,...battles.filter(d=>d.linked).map(d=>({...d,name:'Kata_'+d.name,form:'kata'}))]
}
export function meta(d){
 const {frames,silver,links,clock,contacts,stroke,...rest}=d
 return rest
}
export function silver(d,k,source){
 const raw=d.silver[k]
 for(const [i,n] of d.links.entries()){
   const j=source.b[n]
   if(!j)continue
   j.position.fromArray(raw,7+7*i);j.quaternion.fromArray(raw,10+7*i).normalize()
 }
 source.b['right hand'].blade=Q().fromArray(raw,raw.length-8).normalize()
 return {at:V().fromArray(raw),facing:Q().fromArray(raw,3).normalize(),b:source.b}
}
