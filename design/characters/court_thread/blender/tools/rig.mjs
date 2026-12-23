import {V,Q,bind,pos,ori} from './source.mjs'
import {original} from './model.js'
import {role} from './role.mjs'
import {fade} from '../../../../../dist/geometry.js'
import assert from 'node:assert/strict'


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
 }
 dictionary.set(joints[45],'RightLoom')
 dictionary.set(joints[46],'LeftLoom')
 const prop=root.getObjectByName('prop')
 if(prop)dictionary.set(prop,role.grip[0])
 for(const [i,o] of joints.entries()){
   if(rest.has(o))continue
   const parent=o.parent,k=unit.get(parent)
   assert(k&&o.scale.x>.00001,o.name+' rest axis')
   const p=rest.get(parent).clone().addScaledVector(o.position,k)
   const isCap=parent===face&&Math.abs(o.position.x)<.0001
   const n=dictionary.get(o)||(o.name?o.name.replace('cloak','Cloak').replace('left train','RightTrain').replace('right train','LeftTrain').replace('plume ','Tail_').replace('armor ','Plate_').replaceAll(' ','_'):
    isCap?(o.position.z<0?'Mane':'Fringe'):parent===face&&o.position.y>170?prefix(o.position.x)+'Ear':
    parent===torso&&o.position.y>1?'Skirt':parent===breast&&Math.abs(o.position.y-.546)<1e-6?'Wisp':'Trim_'+i.toString().padStart(2,'0'))
   const par=dictionary.get(parent)
   unit.set(o,k*o.scale.x);rest.set(o,p);dictionary.set(o,n)
   add(n,par,p)
   mapped.set(n,{o,i,k,scale:o.scale.clone(),offset:p.clone().sub(V(...bones[record[par]].head)).addScaledVector(o.position,-k)})
 }
 for(const {side} of folds)for(let i=1;i<16;i+=2){
   const n=prefix(side)
   add(n+'Flex'+i,n+'Thigh',V(...bones[record[n+'Knee']].head))
 }
 for(const side of [-1,1]){
   const n=prefix(side)+'Train'
   if(record[n]!=null)add(n+'Hem',n,V(.395*side,.088,-.631))
 }
 if(record.Cloak!=null)add('CloakHem','Cloak',V(0,.35,-.511))
 for(const [i,n] of ['Right','Left'].entries()){
   const at=V(...bones[record[n+'Loom']].head)
   for(const [j,v] of role.pins.entries())add(n+'Pin'+j,n+'Loom',at.clone().add(V(...v)).add(V(i?-.149:.149,0,0)))
   add(n+'Doll',n+'Loom',at.clone().add(V(0,-.397,.01)))
   for(const [j,h] of ['Head','Arm_R','Arm_L','Leg_R','Leg_L'].entries()){
     add(n+'Doll_'+h,n+'Doll',at.clone().add([V(0,-.383,.01),V(-.037,-.411,.01),V(.037,-.411,.01),V(-.021,-.488,.01),V(.021,-.488,.01)][j]))
   }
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
   b.Head.position.set(neck.position.x,neck.position.y+hc-nc+.068,neck.position.z)
   for(const [n,{o,k,offset,scale}] of mapped){
     const j=b[n]
     j.position.copy(o.position).multiplyScalar(k).add(offset)
     j.quaternion.copy(o.quaternion)
     if(o.visible)j.scale.copy(o.scale).divide(scale)
     else j.scale.setScalar(.00001)
   }
 }
 function flex(){
   for(const {side} of folds){
     const n=prefix(side)
     for(let i=1;i<16;i+=2)b[n+'Flex'+i].quaternion.identity().slerp(b[n+'Knee'].quaternion,fade(i,15,1))
   }
 }
 return {bones,record,b,actor,unit,rest,dictionary,apply,flex,mapped}
}
