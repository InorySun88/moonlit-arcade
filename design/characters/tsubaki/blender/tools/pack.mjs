// Core GLB writer, reduced meshes and integer weight packing adapted from #153.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import validator from 'gltf-validator'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import {createHash} from 'node:crypto'
const [dir,dest]=process.argv.slice(2).map(x=>path.resolve(x))
const get=n=>fs.readFileSync(path.join(dir,n))
const rig=JSON.parse(get('record.json')),buf=get('data.bin')
const {bones,clips,role,parts,materials}=rig
const data=([at,n],type=Float32Array)=>new type(buf.buffer,buf.byteOffset+at,n)
const local=bones.map(b=>b.head.map((x,j)=>x-(bones.find(p=>p.name===b.parent)?.head[j]??0)))
const out={}
await reduce.ready
function reduceMesh(p,far){
 const {name}=p
 const xyz=data(p.xyz),norm=data(p.normal),uv=p.uv&&data(p.uv),rgb=p.rgb&&data(p.rgb)
 const W=data(p.weights),J=data(p.joints,Uint16Array),src=data(p.tri,Uint32Array)
 const morph=Object.entries(p.shapes).map(([n,v])=>[n,data(v)])
 const count=xyz.length/3,face=p.name===role.face,eyes=/Eye|Lid|LashLine|Lip|Cornea|Iris/.test(name)
 const finger=/Hand|Grip|Digits|Palm|Thumb|Cup|Knuckle/.test(name)
 const line=/Crest|Scroll|Wire|Filigree|Binding|Gill|Braid|Thread|Trim|Lace|Cord|Edge|Quill|Lattice|Frost|Embroider|Chased/.test(name)
 const ratio=eyes||/RightGrip|LeftCup|Kaeritoge_(Gilt|Oxblood)/.test(name)||count<69?1:face?(far?.286:.636):finger?(far?.275:.62):name==='Kaeritoge_Lash'?(far?.25:.714):line?(far?.19:.373):p.group.startsWith('02')?(far?.092:.282):far?.143:.389
 const stride=7+(finger&&morph.length?3:0)
 const feat=new Float32Array(stride*count),lock=new Uint8Array(count)
 for(let i=0;i<count;i++){
   const j=i*3,k=i*stride,x=xyz[j],y=xyz[j+1],z=xyz[j+2]
   for(let a=0;a<3;a++)feat[k+a]=norm[j+a]
   if(uv){feat[k+3]=uv[2*i];feat[k+4]=uv[2*i+1]}
   for(let a=4*i;a<4*i+4;a++){
     feat[k+5]+=W[a]*Math.cos(J[a]*2.09);feat[k+6]+=W[a]*Math.sin(J[a]*2.09)
   }
   if(stride===10)feat.set(morph[0][1].subarray(j,j+3),k+7)
   if(y<.068||face&&z>.034&&(Math.abs(y-role.eye)<.011&&Math.abs(x)<.06||Math.abs(x)<.012&&y<role.eye))lock[i]=1
 }
 let tri=src.slice()
 if(ratio<1){
   const w=face?.015:far?.003:.006,tex=face?.108:.009
   const attr=[w,w,w,tex,tex,.068,.068,...(stride===10?[2,2,2]:[])]
   ;[tri]=reduce.simplifyWithAttributes(tri,xyz,3,feat,stride,attr,lock,Math.max(36,3*Math.round(tri.length/3*ratio)),far?.063:.024,face?[]:['Permissive'])
 }
 if(!tri.length)tri=src // thin closed cords may collapse at once
 const seen=new Set()
 let n=0
 for(let j=0;j<tri.length;j+=3){
   const a=tri[j],b=tri[j+1],c=tri[j+2],lo=Math.min(a,b,c),hi=Math.max(a,b,c)
   const key=(count*lo+a+b+c-lo-hi)*count+hi
   if(a===b||a===c||b===c||seen.has(key))continue
   seen.add(key);tri[n++]=a;tri[n++]=b;tri[n++]=c
 }
 tri=tri.subarray(0,n)
 assert(n>0,name)
 // Keep the authored five finger blocks addressable in both LODs.
 if(/^RightGrip|^LeftCup/.test(name))return {name,size:count,tri,xyz,n:norm,uv,rgb,J,W,morph}
 const [remap,size]=reduce.compactMesh(tri)
 function compact(a,k){
   if(!a)return
   const v=new a.constructor(size*k)
   for(let i=0;i<remap.length;i++)if(remap[i]<size)for(let j=0;j<k;j++)v[remap[i]*k+j]=a[i*k+j]
   return v
 }
 return {name,size,tri,xyz:compact(xyz,3),n:compact(norm,3),uv:compact(uv,2),rgb:compact(rgb,3),
   J:compact(J,4),W:compact(W,4),morph:morph.map(([n,m])=>[n,compact(m,3)])}
}
async function emit(far){
 const file=role.name+(far?'-Field':'')+'.glb'
 const doc={asset:{version:'2.0',generator:'Blender 5.2.2 · Moonlit Arcade / '+role.name},scene:0,scenes:[{name:role.name,nodes:[0]}],nodes:[],skins:[],accessors:[],buffers:[],bufferViews:[],materials:[],meshes:[],animations:[],images:[],textures:[],samplers:[{wrapS:10497,wrapT:10497}]}
 const chunks=[],batches=new Map(),texture=new Map(),animated=[]
 let offset=0,vertices=0,triangles=0,texels=0,weapon=0
 function raw(arr,target){
   const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(-b.length)&3
   const index=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target})-1
   chunks.push(b,Buffer.alloc(pad));offset+=b.length+pad
   return index
 }
 function acc(arr,type,target,bounds=false,normalized){
   const n=({SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16})[type],count=arr.length/n
   const componentType=arr instanceof Uint8Array?5121:arr instanceof Uint16Array?5123:arr instanceof Uint32Array?5125:5126
   assert(Number.isInteger(count)&&count>0&&arr.every(Number.isFinite))
   const row={bufferView:raw(arr,target),type,count,componentType,normalized}
   if(bounds){
     const lo=Array(n).fill(Infinity),hi=Array(n).fill(-Infinity)
     for(let i=0;i<arr.length;i++){const j=i%n;lo[j]=Math.min(lo[j],arr[i]);hi[j]=Math.max(hi[j],arr[i])}
     row.min=lo;row.max=hi
   }
   return doc.accessors.push(row)-1
 }
 for(const [i,b] of bones.entries()){
    const children=bones.flatMap((j,k)=>j.parent===b.name?[k]:[])
    doc.nodes.push({name:b.name,translation:local[i],children:children.length?children:undefined})
 }
 const inv=bones.flatMap(b=>[1,0,0,0,0,1,0,0,0,0,1,0,...b.head.map(x=>-x),1])
 doc.skins.push({name:role.name,skeleton:0,joints:bones.map((_,i)=>i),inverseBindMatrices:acc(Float32Array.from(inv),'MAT4')})
 for(const m of materials){
   const paint={baseColorFactor:[...m.color.map(v=>Math.min(1,v)),1],roughnessFactor:m.rough,metallicFactor:m.metal}
   const surface={name:m.name,pbrMetallicRoughness:paint,doubleSided:true}
   if(m.tex){
     if(!texture.has(m.tex)){
       const portrait=/face|skin|eye|portrait/i.test(m.tex)
       const r=await sharp(get(m.tex)).resize({width:portrait?(far?768:1536):far?512:1024,withoutEnlargement:true})
         .jpeg({quality:portrait?(far?91:97):far?85:95,chromaSubsampling:'4:4:4'}).toBuffer({resolveWithObject:true})
       texels+=r.info.width*r.info.height
       const source=doc.images.push({bufferView:raw(r.data),mimeType:'image/jpeg',name:m.tex})-1
       texture.set(m.tex,doc.textures.push({sampler:0,source})-1)
     }
     paint.baseColorTexture={index:texture.get(m.tex)}
   }
   doc.materials.push(surface)
 }
 for(const p of parts){
   const key=p.group+':'+p.mat+(Object.keys(p.shapes).length?':'+p.name:'')
   if(!batches.has(key))batches.set(key,{mat:p.mat,group:p.group,items:[]})
   batches.get(key).items.push(reduceMesh(p,far))
 }
 for(const {mat,group,items} of batches.values()){
   const n=items.reduce((a,p)=>a+p.size,0),ni=items.reduce((a,p)=>a+p.tri.length,0)
   const index=n<65535?new Uint16Array(ni):new Uint32Array(ni)
   const joints=bones.length<255?new Uint8Array(n*4):new Uint16Array(n*4),weights=new Uint16Array(n*4)
   const xyz=new Float32Array(n*3),normal=new Float32Array(n*3),uv=new Float32Array(n*2)
   const tint=new Uint8Array(n*4).fill(255),pieces=[]
   let cur=0,cursor=0
   for(const g of items){
     pieces.push([g.name,cur,g.size])
     xyz.set(g.xyz,cur*3);if(g.uv)uv.set(g.uv,cur*2)
     for(const k of g.tri)index[cursor++]=k+cur
     for(let j=0;j<g.size;j++){
       const at=(cur+j)*4,k=j*4
       const norm=Math.hypot(g.n[j*3],g.n[j*3+1],g.n[j*3+2])
       for(let s=0;s<3;s++){
         normal[(cur+j)*3+s]=norm>1e-7?g.n[j*3+s]/norm:+(s===1)
         if(g.rgb)tint[at+s]=Math.round(255*Math.min(1,Math.max(0,g.rgb[3*j+s])))
       }
       let sum=0,big=0
       for(let s=0;s<4;s++){
         const w=Math.round(65535*g.W[k+s])
         if(w)joints[at+s]=g.J[k+s]
         weights[at+s]=w;sum+=w
         if(w>weights[at+big])big=s
       }
       assert(Math.abs(sum-65535)<12)
       weights[at+big]+=65535-sum
     }
     cur+=g.size
   }
   const attributes={POSITION:acc(xyz,'VEC3',34962,true),NORMAL:acc(normal,'VEC3',34962),
     JOINTS_0:acc(joints,'VEC4',34962),WEIGHTS_0:acc(weights,'VEC4',34962,false,true)}
   if(materials[mat].tex)attributes.TEXCOORD_0=acc(uv,'VEC2',34962)
   if(items.some(o=>o.rgb))attributes.COLOR_0=acc(tint,'VEC4',34962,false,true)
   const name=items[0].name,primitive={attributes,indices:acc(index,'SCALAR',34963),material:mat}
   const mesh={name,primitives:[primitive],extras:{group,pieces}}
   const node=doc.nodes.length
   if(items[0].morph.length){
     const targets=items[0].morph
     mesh.extras.targetNames=targets.map(([k])=>k)
     mesh.weights=Array(targets.length).fill(0)
     primitive.targets=targets.map(([,delta])=>({POSITION:acc(delta,'VEC3',34962,true)}))
     animated.push([node,name])
   }
   doc.scenes[0].nodes.push(node)
   doc.nodes.push({name,mesh:doc.meshes.push(mesh)-1,skin:0,extras:{group}})
   vertices+=n;triangles+=ni/3
   if(group.startsWith('08'))weapon+=ni/3
 }
 for(const {name,pose,clock,morph,frames,soft,softClock,...meta} of clips){
   const time=data(clock),motion=data(pose)
   assert.equal(frames,time.length)
   const input=acc(time,'SCALAR',undefined,true)
   const a={name,channels:[],samplers:[],extras:meta}
   const strand=data(soft),extraTime=data(softClock),alt=extraTime.length===frames?input:acc(extraTime,'SCALAR',undefined,true)
   function track(node,path,type,v,clockId=input){
     const sampler=a.samplers.push({input:clockId,output:acc(v,type),interpolation:'LINEAR'})-1
     a.channels.push({sampler,target:{node,path}})
   }
   for(const i of bones.keys()){
     const q=new Float32Array(frames*4),p=new Float32Array(frames*3)
     for(let k=0;k<frames;k++){
       const at=7*(k*bones.length+i)
       p.set(motion.subarray(at,at+3),k*3)
       q.set(motion.subarray(at+3,at+7),k*4)
     }
     if(q.some((v,j)=>Math.abs(v-(j%4===3?1:0))>1e-7))track(i,'rotation','VEC4',q)
     if(/^Lash\d+$/.test(bones[i].name)&&+bones[i].name.slice(4)>2){
       const a=+bones[i].name.slice(4)-3,samples=new Float32Array(extraTime.length*3)
       for(let k=0;k<extraTime.length;k++)for(let j=0;j<3;j++)samples[k*3+j]=strand[(k*158+a)*3+j]
       track(i,'translation','VEC3',samples,alt)
     }else if(p.some((v,j)=>Math.abs(v-local[i][j%3])>1e-7))track(i,'translation','VEC3',p)
   }
   for(const [node,n] of animated)track(node,'weights','SCALAR',data(morph[n]))
   doc.animations.push(a)
 }
 doc.buffers.push({byteLength:offset})
 const str=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([str,Buffer.alloc(-str.length&3,32)])
 const header=(...args)=>Buffer.from(new Uint32Array(args).buffer)
 const glb=Buffer.concat([header(0x46546c67,2,28+json.length+offset,json.length,0x4e4f534a),json,header(offset,0x004e4942),...chunks])
 const {issues}=await validator.validateBytes(glb,{maxIssues:256})
 if(issues.numWarnings+issues.numErrors)console.log(issues.messages.filter(m=>m.severity<2).slice(0,6))
 const result={file,vertices,triangles,weapon,primitives:batches.size,bytes:glb.length,maps:texture.size,texels,bones:bones.length,clips:clips.length,
   samples:clips.reduce((n,c)=>n+c.frames,0),errors:issues.numErrors,warnings:issues.numWarnings,sha256:createHash('sha256').update(glb).digest('hex')}
 console.log(result)
 assert.equal(issues.numWarnings+issues.numErrors,0)
 fs.writeFileSync(path.join(dest,file),glb,{flag:'wx'})
 out[far?'field':'portrait']=result
}
fs.mkdirSync(dest,{recursive:true})
await emit(false);await emit(true)
fs.writeFileSync(path.join(dest,'budget.json'),JSON.stringify(out,null,2)+'\n',{flag:'wx'})
