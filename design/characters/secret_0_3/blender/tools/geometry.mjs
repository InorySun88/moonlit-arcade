import * as T from '../../../../../dist/vendor/three.js'
import {fade,clamp,grid} from '../../../../../dist/geometry.js'
import fs from 'node:fs'
import sharp from 'sharp'
import {join} from 'node:path'
import {file,V} from './source.mjs'
import {role} from './role.mjs'
import {shape,faceKeys,comb,train} from './sculpt.mjs'
import {skeleton} from './rig.mjs'
import assert from 'node:assert/strict'
const {abs,sin,max,min}=Math
function materialName(m){
 if(m.map?.name==='muses'||m.map?.name==='faces')return 'Portrait'
 if(m.map?.name==='brocade')return 'Brocade'
 if(m.map?.name==='anime')return 'Ear'
 if(m.map?.name==='pearl')return m.vertexColors?'SilkHair':m.roughness===.624?'Plume':'Copper'
 if(m.vertexColors)return 'Nails'
 if(m.isMeshBasicMaterial)return 'Flame'
 return ({f7bc65:'Gilt',ffe4c3:'Ivory',ffccba:'Porcelain','302033':'Lacquer','2f1019':'Lashes',
   c20a2b:'Crimson','4a0319':'Wine',ff3989:'Spinel','930819':'Velvet'})[m.color.getHexString()]||'Glaze'
}
export async function geometry(dir,cache){
 const rig=skeleton(),{actor,record,b,unit,rest,dictionary}=rig
 const baked=JSON.parse(fs.readFileSync(join(cache,'maps.json')))
 const materials=[]
 for(const [i,m] of actor.materials.entries()){
   const k=materialName(m),name='M'+i+'_'+k,color=m.color.clone()
   let tex=baked[i],alpha=m.transparent?m.opacity:1,glow=m.emissive?.toArray()
   if(tex){
     fs.copyFileSync(join(cache,tex),join(dir,tex));color.set(0xffffff)
     if(k==='Brocade')color.set(0xf2e3ed)
   }else if(m.map){
     tex=m.map.name+'.png'
     if(!materials.some(a=>a.tex===tex))await sharp(file('dist/textures/'+m.map.name+'.webp')).png().toFile(join(dir,tex))
   }
   if(k==='SilkHair'){
     color.multiply(new T.Color(1.038,.947,.722))
     if(m.transparent)alpha=.38
   }
   if(k==='Porcelain'||k==='Nails')color.set(0xffd3c5)
   if(k==='Portrait'){color.multiplyScalar(.595);glow=[.457,.455,.445]}
   if(k==='Gilt')color.set(0xf3b755)
   if(k==='Flame')glow=[1,.21,.349]
   materials.push({name,color:color.toArray().map(c=>min(1,c)),metal:m.metalness||0,
     rough:k==='SilkHair'?.427:m.roughness||.48,tex,alpha,glow})
 }
 const parts=[]
 const below=(o,target)=>{for(let a=o;a;a=a.parent)if(a===target)return true;return false}
 const p=V()
 for(const [i,o] of actor.meshes.entries()){
   const parent=o.parent,n=dictionary.get(parent),g=o.geometry,a=g.attributes,m=o.material,idx=record[n],k=unit.get(parent),at=rest.get(parent)
   const head=below(parent,actor.face),mat=actor.materials.indexOf(m),material=materialName(m)
   const slot=a.fibre||head&&m.transparent?'Hair':head?parent===actor.face?'Face':n.endsWith('Ear')?'Ear':'Ornament':
     n==='Fan'?'Fan':n==='Foxfire'?'Foxfire':n.startsWith('Tail_')?'Tail':
     below(parent,actor.hand)?'Grip':/Hand$/.test(n)?'Palm':
     /Foot|Knee|Thigh|Patella/.test(n)?'Leg':/Arm|Elbow/.test(n)?'Arm':
     ['RightSleeve','LeftSleeve'].some(x=>below(parent,rig.mapped.get(x)?.o))?'Silk':
     n==='Ribs'?'Body':n==='Skirt'||n.endsWith('Train')?'Robe':'Ornament'
   const group=head?(slot==='Hair'||slot==='Ornament'?'02 Hair':'01 Portrait'):
     slot==='Body'||slot==='Arm'||slot==='Grip'||slot==='Palm'?'03 Body':slot==='Leg'?'06 Boots':
     slot==='Tail'?'07 Tails':slot==='Silk'?'05 Sleeves':slot==='Fan'||slot==='Foxfire'?'08 '+role.weapon:'04 Costume'
   const label=slot==='Hair'?n+'_'+slot:slot==='Tail'||slot==='Leg'||slot==='Arm'||slot==='Robe'?n:slot
   const name=o===actor.faceMesh?role.face:label+'_'+material+'_'+String(i).padStart(3,'0')
   const count=a.position.count,tri=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:count},(_,j)=>j)
   const xyz=new Float32Array(count*3),uv=a.uv?.array.slice(),rgb=a.color?.array.slice()
   const weights=new Float32Array(count*4),joints=new Uint16Array(count*4)
   const part={name,mat,group,xyz,tri,uv,rgb,joints,weights,shapes:{}}
   if(a.blinkOffset)part.shapes={Blink_R:new Float32Array(xyz.length),Blink_L:new Float32Array(xyz.length)}
   const fur=slot==='Tail'?comb(n,at,a.position):null
   const two=(j,a,z,w)=>{if(a===z)w=0;joints[4*j]=record[a];weights[4*j]=1-w;joints[4*j+1]=record[z];weights[4*j+1]=w}
   for(let j=0;j<count;j++){
     p.fromBufferAttribute(a.position,j).multiplyScalar(k).add(at)
     const [x,y,z]=fur?p.fromArray(fur.out,j*3):/Train$|^Trim_(41|44)$/.test(n)?train(n,p,a,j):shape(n,p.x,p.y,p.z,b[n].bind,slot,material)
     xyz.set([x,y,z],j*3)
     if(uv){
       uv[j*2+1]=1-uv[j*2+1]
       if(n.endsWith('Train')&&j<2688&&(count===4438||count===2688))uv[2*j]/=1.91
       if(m.map&&m.map.name!=='pearl')uv[j*2]=clamp(uv[j*2],.001,.999)
     }
     if(rgb&&a.fibre){
       const u=a.fibre.getX(j),v=a.fibre.getY(j),r=a.fibre.getZ(j)
       const strand=.968+.097*sin(u*35+r+sin(v*7))+.082*sin(83*u+v*6)+.093*fade(v,.4,.94)
       for(let c=0;c<3;c++)rgb[j*3+c]=clamp(rgb[j*3+c]*strand)
     }
     joints[4*j]=idx;weights[4*j]=1
     if(n==='Fringe'&&x>0&&p.y<1.554)two(j,'Fringe','Ribs',fade(p.y,1.554,1.433))
     if(n==='Fan'&&count!==247){
       const v=clamp(9+18/2.46*Math.atan2(x-at.x,y-at.y),0,18)
       // Keep each lacquer stick rigid, including its applied metal and gems.
       if(count===1862)joints[4*j]=record['Leaf_'+Math.floor(j/98)]
       else if(count===6171&&j>=3423){
         const k=j-3423
         if(k<2501){
           const block=Math.floor(k/262)
           joints[4*j]=record['Leaf_'+(block*2+Number(k%262>=143))]
         }
       }else two(j,'Leaf_'+Math.floor(v),'Leaf_'+Math.ceil(v),v%1)
     }
     if(fur){
       if(fur.vs[j]<.548)two(j,n,n+'_Curl',fade(fur.vs[j],.072,.548))
       else two(j,n+'_Curl',n+'_Tip',fade(fur.vs[j],.548,.978))
     }
     if(n.endsWith('Patella')&&count===731){
       const s=n.slice(0,-7),r=Math.floor(j/43)
       const flex=t=>t<=1?s+'Knee':t>=15?s+'Thigh':s+'Flex'+t
       if(r%2)joints[j*4]=record[flex(r)]
       else two(j,flex(r-1),flex(r+1),.5)
     }
     if(n==='Ribs'){
       if(y<1.32)two(j,'Spine','Ribs',fade(y,1.126,1.32))
       if(y>1.526&&abs(x)<.068)two(j,'Neck','Head',fade(y,1.526,1.584))
       else if(y>1.445&&abs(x)<.106)two(j,'Ribs','Neck',fade(y,1.445,1.538)*fade(abs(x),.106,.038))
     }
     if(n.endsWith('Train')&&y<.38){
       const end=n+'Hem'
       two(j,n,end,fade(y,.38,.047))
     }
     assert(weights[4*j+1]===0||joints[4*j]!==joints[4*j+1],name+' duplicate group')
     if(a.blinkOffset)for(let h=0;h<3;h++)part.shapes[x<0?'Blink_R':'Blink_L'][3*j+h]=k*a.blinkOffset.array[3*j+h]
   }
   if(o===actor.faceMesh)part.shapes=faceKeys(g,xyz,uv)
   assert(xyz.every(Number.isFinite)&&idx!=null,name)
   assert(!parts.some(p=>p.name===name))
   parts.push(part)
 }
 // Two gathered undersleeves, ending inside the original armbands and wrist bands.
 for(const [i,side] of ['Right','Left'].entries()){
   const s=i?1:-1,a=side+'Arm',e=side+'Elbow',mat=parts.find(p=>p.name.startsWith('Silk_Brocade_06')&&p.xyz.length===1628*3).mat
   const g=grid(48,58,(u,v)=>{
     const t=2*Math.PI*u,y=.919+.376*v,k=fade(y,1.13,1.297)
     const seam=sin(v*Math.PI)**.33
     const flute=seam*(.0031*sin(11*t+4*v)+.0037*sin(19*v+2*sin(t*3))+.0027*sin(37*v-3*t))
     const radius=.026+.023*v+(.015+.009*sin(Math.PI*v))*seam+flute
     return [s*(.167-.013*k)+radius*sin(t),y+.006*seam*sin(6*t),.004+radius*Math.cos(t),u,.11+.71*v]
   },true)
   const xyz=g.attributes.position.array,uv=g.attributes.uv.array,joints=new Uint16Array(xyz.length/3*4),weights=new Float32Array(joints.length)
   for(let j=0;j<xyz.length/3;j++){
     const w=fade(xyz[j*3+1],1.046,1.183)
     joints[j*4]=record[e];joints[j*4+1]=record[a];weights[j*4]=1-w;weights[j*4+1]=w;uv[j*2+1]=1-uv[j*2+1]
   }
   parts.push({name:side+'_InnerSilk',group:'05 Sleeves',mat,xyz,uv,joints,weights,tri:Uint32Array.from(g.index.array),shapes:{}})
 }
 // Hand-tied tassel, separated by material. The mounting pin turns with the fan.
 function jewel(name,bone,color,paths){
   const xyz=[],tri=[],weights=[],joints=[]
   for(const [u,v,fn] of paths){
     const g=grid(u,v,fn),base=xyz.length/3,points=g.attributes.position
     for(let i=0;i<points.count;i++){
       p.fromBufferAttribute(points,i).add(b[bone].bind)
       xyz.push(p.x,p.y,p.z);joints.push(record[bone],0,0,0);weights.push(1,0,0,0)
     }
     for(const j of g.index.array)tri.push(base+j)
   }
   parts.push({name,group:'08 '+role.weapon,mat:materials.findIndex(m=>m.name.endsWith('_'+color)),
     xyz:Float32Array.from(xyz),tri:Uint32Array.from(tri),weights:Float32Array.from(weights),joints:Uint16Array.from(joints),shapes:{}})
 }
 const tau=Math.PI*2,pearl=(y,r,h,x=0)=>[16,13,(u,v)=>[x+r*sin(v*Math.PI)*sin(u*tau),y+h*Math.cos(v*Math.PI),r*sin(v*Math.PI)*Math.cos(u*tau)]]
 jewel('FanPin','Fan','Gilt',[[16,4,(u,v)=>[.0041*sin(tau*u),.0041*Math.cos(tau*u),.011+v*.014]]])
 jewel('FanCord_Gold','FanCord','Gilt',[[9,16,(u,v)=>[.0016*sin(tau*u),-.114*v,.0016*Math.cos(tau*u)]],
   pearl(-.003,.007,.006),pearl(-.033,.009,.004),pearl(-.061,.009,.004),pearl(-.099,.013,.012),
   ...Array.from({length:6},(_,i)=>[8,37,(u,v)=>{
      const a=tau*v,c=tau*i/6,r=.007*sin(a)+.0012*sin(tau*u)
      return [.013*sin(c)+r*sin(c)+.005*Math.cos(a)*Math.cos(c),-.048+.013*Math.cos(c)+r*Math.cos(c)-.005*Math.cos(a)*sin(c),.0012*Math.cos(tau*u)]
   }])])
 jewel('FanCord_Ivory','FanCord','Ivory',[pearl(-.018,.006,.007),pearl(-.075,.007,.009)])
 jewel('FanCord_Ruby','FanCord','Crimson',[pearl(-.048,.011,.012),pearl(-.087,.005,.004),
   ...Array.from({length:21},(_,i)=>[7,23,(u,v)=>{
     const a=i*2.4+.286*v,r=(.006+.011*v)*(.54+.46*sin(i*1.3)**2)+.0028*sin(tau*u)
     return [r*sin(a)+.013*sin(3*v)*v,-.104-(.104+.008*sin(i*1.542))*v,r*Math.cos(a)+.0028*Math.cos(tau*u)+.017*v]
   }])])
 return {...rig,parts,materials}
}
