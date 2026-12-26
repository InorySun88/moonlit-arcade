import {V,Q,bind,pos,ori} from './source.mjs'
import {original} from './model.js'
import {role} from './role.mjs'
import {fade} from '../../../../../dist/geometry.js'
import assert from 'node:assert/strict'

import {plume} from './sculpt.mjs'
const prefix=s=>s<0?'Right':'Left'
export function skeleton(){
 const actor=original(),{root,face,hand,joints}=actor,neck=face.parent,breast=neck.parent,torso=breast.parent
 const hipY=root.getObjectByName('hip -1')?.position.y??.954
 const hc=breast.position.y,nc=neck.position.y+hc
 const dictionary=new Map([[root,'Origin'],[torso,'Pelvis'],[breast,'Ribs'],[neck,'Head'],[face,'Head']])
 const bones=[],record={},mapped=new Map(),folds=[]
 function add(name,parent,p){
   assert(record[name]==null&&(!parent||record[parent]!=null),name)
   record[name]=bones.length
   bones.push({name,parent,head:p.toArray()})
 }
 add('Origin',null,V());add('Pelvis','Origin',V(0,hipY,0))
 add('Spine','Pelvis',V(0,hc,0));add('Ribs','Spine',V(0,hc+.286,0))
 add('Neck','Ribs',V(0,nc-.068,0));add('Head','Neck',V(0,nc,0))
 const rest=new Map([[root,V()],[torso,V()],[breast,breast.position.clone()],[neck,V(0,nc,0)],[face,V(0,nc,0).addScaledVector(face.position,neck.scale.x)]])
 const unit=new Map([[root,1],[torso,1],[breast,1],[neck,neck.scale.x],[face,neck.scale.x]])
 for(const side of [-1,1]){
   const group=['hip','knee','ankle','shoulder','elbow','wrist'].map(n=>root.getObjectByName(n+' '+side))
   for(const [k,o] of group.entries())if(o)dictionary.set(o,role.limbs[+(side===1)][k])
   const [thigh,knee,,arm,,palm]=group
   const fold=thigh?.children.find(o=>o.isGroup&&o!==knee&&o.position.distanceTo(knee.position)<.001)
   if(fold){dictionary.set(fold,prefix(side)+'Patella');folds.push({side,fold})}
   for(const child of palm.children.filter(o=>o.isGroup)){
     if(child===hand.children.find(o=>o.isGroup))dictionary.set(child,'Fan')
     else dictionary.set(child,'Foxfire')
   }
   const tie=arm.children.find(o=>o.isGroup&&o!==group[4])
   if(tie)dictionary.set(tie,prefix(side)+'Sleeve')
 }
 for(const [i,o] of joints.entries()){
   if(rest.has(o))continue
   const parent=o.parent,k=unit.get(parent)
   assert(k&&Math.abs(o.scale.x-o.scale.y)<1e-6&&Math.abs(o.scale.z-o.scale.x)<1e-6,o.name+' rest axis')
   const p=rest.get(parent).clone().addScaledVector(o.position,k)
   const isCap=parent===face&&Math.abs(o.position.x)<.0001
   const n=dictionary.get(o)||(o.name?o.name.replace('left train','RightTrain').replace('right train','LeftTrain').replace('plume ','Tail_').replace('armor ','Plate_').replaceAll(' ','_'):
    isCap?(o.position.z<0?'Mane':'Fringe'):parent===face&&o.position.y>170?prefix(o.position.x)+'Ear':
    parent===torso&&o.position.y>1?'Skirt':'Trim_'+i.toString().padStart(2,'0'))
   const par=dictionary.get(parent)
   unit.set(o,k*o.scale.x);rest.set(o,p);dictionary.set(o,n)
   add(n,par,p)
   mapped.set(n,{o,i,k,scale:o.scale.x,offset:p.clone().sub(V(...bones[record[par]].head)).addScaledVector(o.position,-k)})
 }
 for(const {side} of folds)for(let i=1;i<16;i+=2){
   const n=prefix(side)
   add(n+'Flex'+i,n+'Thigh',V(...bones[record[n+'Knee']].head))
 }
 for(const side of [-1,1]){
   const n=prefix(side)+'Train'
   if(record[n]!=null)add(n+'Hem',n,V(.395*side,.088,-.631))
 }
 const tails=[]
 for(const [n,{o}] of mapped)if(n.startsWith('Tail_')){
   const line=plume(n,rest.get(o))
   add(n+'_Curl',n,line.getPointAt(.394));add(n+'_Tip',n+'_Curl',line.getPointAt(.751))
   tails.push(n)
 }
 if(record.Fan!=null){
   const center=V(...bones[record.Fan].head)
   add('FanCord','Fan',center.clone().add(V(0,0,.024)))
   for(let i=0;i<=18;i++)add('Leaf_'+i,'Fan',center)
 }
 const b=bind(bones)
 function apply(){
   b.Origin.position.copy(root.position);b.Origin.quaternion.copy(root.quaternion)
   b.Pelvis.position.set(0,hipY,0).applyQuaternion(torso.quaternion).add(torso.position)
   b.Pelvis.quaternion.copy(torso.quaternion)
   b.Spine.position.copy(breast.position).sub(V(0,hipY,0))
   b.Spine.quaternion.copy(breast.quaternion)
   b.Ribs.quaternion.identity();b.Neck.quaternion.identity()
   b.Head.quaternion.copy(neck.quaternion)
   for(const [n,{o,k,offset,scale}] of mapped){
     const j=b[n]
     j.position.copy(o.position).multiplyScalar(k).add(offset)
     j.quaternion.copy(o.quaternion)
     if(o.visible)j.scale.copy(o.scale).multiplyScalar(1/scale)
     else j.scale.setScalar(.00001)
   }
   // The game squeezes the open leaf to shut it. The master has 19 real ribs to turn instead.
   b.Fan.userData.open=Math.max(0,(b.Fan.scale.x-.13)/.87)
   b.Fan.scale.setScalar(1)
 }
 function flex(){
   for(const n of tails){
     b[n+'_Curl'].quaternion.identity().slerp(b[n].quaternion,.179)
     b[n+'_Tip'].quaternion.identity().slerp(b[n].quaternion,.198)
   }
   for(const {side} of folds){
     const n=prefix(side)
     for(let i=1;i<16;i+=2)b[n+'Flex'+i].quaternion.identity().slerp(b[n+'Knee'].quaternion,fade(i,15,1))
   }
 }
 return {bones,record,b,actor,unit,rest,dictionary,apply,flex,mapped}
}
