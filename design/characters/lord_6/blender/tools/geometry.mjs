import {fingers} from '../../../../../dist/yinling.js'
import * as T from '../../../../../dist/vendor/three.js'
import {fade,clamp,grid} from '../../../../../dist/geometry.js'
import fs from 'node:fs'
import sharp from 'sharp'
import {join} from 'node:path'
import {file,V} from './source.mjs'
import {role} from './role.mjs'
import {shape,faceKeys} from './sculpt.mjs'
import {detail} from './ornament.mjs'
import {skeleton} from './rig.mjs'
import assert from 'node:assert/strict'
const {abs,sin,max,min}=Math
function materialName(m){
 if(m.map?.name==='muses'||m.map?.name==='faces')return 'Portrait'
 if(m.map?.name==='jacquard')return m.metalness>.4?'Plate':'Velvet'
 if(m.map?.name==='anime')return 'Ear'
 if(m.map?.name==='pearl')return m.vertexColors?'SilkHair':'Silk'
 if(m.vertexColors)return 'Nails'
 if(m.isMeshBasicMaterial)return 'Spirit'
 return ({f7bc65:'Gilt',ffe4c3:'Ivory',ffd8cb:'Porcelain',a1704c:'Bark','302033':'Lacquer','2f1019':'Lashes',
   c20a2b:'Crimson','4a0319':'Wine',cee5fd:'Silver','27edff':'Ice','930819':'Velvet'})[m.color.getHexString()]||'Glaze'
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
     if(k==='Plate')color.setRGB(.88,.87,1)
   }else if(m.map){
     tex=m.map.name+'.png'
     if(!materials.some(a=>a.tex===tex))await sharp(file('dist/textures/'+m.map.name+'.webp')).png().toFile(join(dir,tex))
   }
   if(k==='SilkHair'){
     color.lerp(new T.Color(0xe68287),.317)
     if(m.transparent)alpha=.38
   }
   if(k==='Porcelain'||k==='Nails')color.set(0xffccbc)
   if(k==='Portrait'){color.setRGB(.614,.457,.386);glow=[.457,.316,.279]}
   if(k==='Gilt')color.set(0xeebf77)
   if(k==='Silver')color.set(0xdfddec)
   if(k==='Silk')color.lerp(new T.Color(0xec8198),.466)
   if(i===1)color.set(0x66763c)
   if(i===5)color.setRGB(.571,.618,.611)
   if(k==='Spirit'){color.set(0x79cdff);glow=[.22,.594,1]}
   materials.push({name,color:color.toArray().map(c=>min(1,c)),metal:m.metalness||0,
     rough:k==='SilkHair'?.427:m.roughness||.48,tex,alpha,glow})
 }
 const parts=[]
 const below=(o,target)=>{for(let a=o;a;a=a.parent)if(a===target)return true;return false}
 const p=V()
 for(const [i,o] of actor.meshes.entries()){
   const parent=o.parent,n=dictionary.get(parent),g=o.geometry,a=g.attributes,m=o.material,idx=record[n],k=unit.get(parent),at=rest.get(parent)
   const head=below(parent,actor.face),mat=actor.materials.indexOf(m),material=materialName(m)
   const slot=(a.fibre||head&&m.transparent||head&&material==='SilkHair')?'Hair':head?(parent===actor.face&&i<=98?'Face':'Ornament'):
     n===role.grip[0]?'Weapon':[64,65,68].includes(i)?'Leg':n==='Bloom'||n.startsWith('Sepal_')?'Robe':n.endsWith('Hand')?'Grip':
     /Foot|Knee|Thigh|Patella/.test(n)?'Leg':/Arm|Elbow/.test(n)?'Arm':
     n==='Ribs'||n==='Wisp'?'Body':n==='Skirt'||n.endsWith('Train')?'Robe':n==='Cloak'?'Cloak':'Ornament'
   const group=head?(slot==='Hair'||slot==='Ornament'?'02 Hair':'01 Portrait'):
     ['Body','Arm','Grip'].includes(slot)?'03 Body':slot==='Leg'?'06 Roots':
     slot==='Cloak'?'07 Cloak':slot==='Weapon'?'08 '+role.weapon:'04 Costume'
   const label=slot==='Leg'?'Root':slot==='Hair'?n+'_Hair':slot==='Grip'?n+'_Grip':slot==='Leg'||slot==='Arm'||slot==='Robe'?n:slot
   const name=o===actor.faceMesh?role.face:label+'_'+material+'_'+String(i).padStart(3,'0')
   const count=a.position.count,tri=g.index?Uint32Array.from(g.index.array):Uint32Array.from({length:count},(_,j)=>j)
   const xyz=new Float32Array(count*3),uv=a.uv?.array.slice(),rgb=a.color?.array.slice()
   const weights=new Float32Array(count*4),joints=new Uint16Array(count*4)
   const part={name,mat,group,xyz,tri,uv,rgb,joints,weights,shapes:{}}
   if(a.blinkOffset)part.shapes={Blink_R:new Float32Array(xyz.length),Blink_L:new Float32Array(xyz.length)}
   const unitScale=rig.mapped.get(n)?.scale||V(1,1,1)
   const two=(j,a,z,w)=>{if(a===z)w=0;joints[4*j]=record[a];weights[4*j]=1-w;joints[4*j+1]=record[z];weights[4*j+1]=w}
   // Assign a whole connected root to a leg, including tendrils that cross the centre line.
   const owner=[]
   if(slot==='Leg'){
     const parent=Array.from({length:count},(_,j)=>j)
     const root=i=>parent[i]===i?i:(parent[i]=root(parent[i]))
     for(let k=0;k<tri.length;k+=3)for(let j=1;j<=2;j++)parent[root(tri[k+j])]=root(tri[k])
     const sums=new Float64Array(count)
     for(let j=0;j<count;j++)sums[root(j)]+=a.position.getX(j)
     for(let j=0;j<count;j++)owner[j]=sums[root(j)]<0?-1:1
   }
   for(let j=0;j<count;j++){
     p.fromBufferAttribute(a.position,j).multiply(unitScale).multiplyScalar(k).add(at)
     let [x,y,z]=shape(n,p.x,p.y,p.z,b[n].bind,slot,material,i,owner[j])
     if(slot==='Grip'&&/Nails|Porcelain/.test(material)){
       // Seat all five fingertips on the wrapped handle, with a small soft contact allowance.
       const [ax,ay]=role.anchors[+(n==='LeftHand')],dx=x-at.x-ax,dy=y-at.y-ay
       const r=Math.hypot(dx,dy)
       if(r<role.radius+.005&&r>0){
         const t=Math.max(role.radius-.0008,r)
         x+=dx*(t/r-1);y+=dy*(t/r-1)
       }
     }
     xyz.set([x,y,z],j*3)
     if(uv){
       uv[j*2+1]=1-uv[j*2+1]
       if(m.map?.name==='jacquard')uv[j*2]=clamp(uv[j*2]/(n.endsWith('Train')?1.91:n==='Cloak'?2:1),.001,.999)
     }
     if(rgb&&a.fibre){
       const u=a.fibre.getX(j),v=a.fibre.getY(j),r=a.fibre.getZ(j)
       const strand=.968+.097*sin(u*35+r+sin(v*7))+.082*sin(83*u+v*6)+.093*fade(v,.4,.94)
       for(let c=0;c<3;c++)rgb[j*3+c]=clamp(rgb[j*3+c]*strand)
     }
     joints[4*j]=idx;weights[4*j]=1
     if(slot==='Leg'){
       const k=owner[j]<0?'Right':'Left'
       if(y<.172)two(j,k+'Foot',k+'Knee',fade(y,.079,.166))
       else if(y<.649)two(j,k+'Knee',k+'Thigh',fade(y,.445,.62))
       else two(j,k+'Thigh','Pelvis',fade(y,.846,1.014))
     }
     if(n==='Bloom'&&slot==='Robe'&&y<.403)two(j,n,'Hem',fade(y,.403,.094))
     if(n==='Cloak'&&y<1.18)two(j,'Cloak','CloakHem',fade(y,1.18,.147))
     if(n.endsWith('Patella')&&count===731){
       const s=n.slice(0,-7),r=Math.floor(j/43)
       const flex=t=>t<=1?s+'Knee':t>=15?s+'Thigh':s+'Flex'+t
       if(r%2)joints[j*4]=record[flex(r)]
       else two(j,flex(r-1),flex(r+1),.5)
     }
     if(n==='Ribs'){
       if(y<1.32)two(j,'Spine','Ribs',fade(y,1.126,1.32))
     }
     if(n.endsWith('Train')&&y<.38){
       const end=n+'Hem'
       two(j,n,end,fade(y,.38,.047))
     }
     assert(weights[4*j+1]===0||joints[4*j]!==joints[4*j+1],name+' duplicate group')
     if(a.blinkOffset)for(let h=0;h<3;h++)part.shapes[x<0?'Blink_R':'Blink_L'][3*j+h]=k*a.blinkOffset.array[3*j+h]
   }
   if(i===129||i===111){
     const s=i===129?1:-1
     const open=fingers(s,s*19.51,false).translate(-s*19.51,-95.3,-2.94).scale(.01,.01,.01).attributes.position
     assert.equal(open.count,count)
     const release=new Float32Array(xyz.length)
     for(let j=0;j<count;j++){
       const finger=Math.floor(j/475),t=fade(-open.getY(j),.071,.148)
       const v=V().fromBufferAttribute(open,j)
       if(finger<4){
         v.x-=s*.015*t*t*(1-.24*abs(finger-1))
         v.z+=t*(finger-1.5)*.006
       }
       v.add(at).sub(V().fromArray(xyz,3*j)).toArray(release,3*j)
     }
     part.shapes={[s<0?'Release_R':'Release_L']:release}
   }
   if(o===actor.faceMesh)part.shapes=faceKeys(g,xyz,uv)
   assert(xyz.every(Number.isFinite)&&idx!=null,name)
   assert(!parts.some(p=>p.name===name))
   parts.push(part)
 }

 detail({parts,materials,b,record})
 return {...rig,parts,materials}
}
