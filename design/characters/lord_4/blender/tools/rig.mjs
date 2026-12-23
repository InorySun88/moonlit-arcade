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
 const names={18:'RightRing',19:'RightSilk0',26:'LeftRing',27:'LeftSilk0'}
 for(const [i,n] of Object.entries(names))dictionary.set(joints[i],n)
 for(const [i,o] of joints.entries()){
   if(rest.has(o))continue
   const parent=o.parent,k=unit.get(parent)
   assert(k&&o.scale.x>.00001,o.name+' rest axis')
   const p=rest.get(parent).clone().addScaledVector(o.position,k)
   const isCap=parent===face&&Math.abs(o.position.x)<.0001
   const n=dictionary.get(o)||(o.name?o.name.replace('cloak','Cloak').replace('left train','RightTrain').replace('right train','LeftTrain').replace('plume ','Tail_').replace('armor ','Plate_').replaceAll(' ','_'):
    isCap?(o.position.z<0?'Mane':'Fringe'):parent===face&&o.position.y>170?prefix(o.position.x)+'Ear':
    parent===torso&&o.position.y>1&&o.position.z===0?'Skirt':parent===torso&&o.position.z>.4?'Seal':parent===breast&&Math.abs(o.position.y-.546)<1e-6?'Wisp':'Trim_'+i.toString().padStart(2,'0'))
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
 for(const n of ['Left','Right']){
   const side=n==='Left'?1:-1
   const attach=V(...bones[record[n+'Ring']].head)
   bones[record[n+'Silk0']].head=attach.clone().add(V(.289*side,0,0)).toArray()
   add(n+'Dagger',n+'Hand',V(...bones[record[n+'Hand']].head).add(V(...role.anchors[+(side===1)])))
   for(let i=1;i<=role.segments;i++)add(n+'Silk'+i,n+'Ring',attach.clone().add(V(.289*side,-.079*i,0)))
   const p=V(...bones[record[n+'Arm']].head)
   add(n+'Veil',n+'Arm',p.add(V(0,-.131,0)))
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
