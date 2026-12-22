// Dual glTF export following #153. Meshopt runs at build time only.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import validator from 'gltf-validator'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'

export async function pack(temp,dest){
 const read=file=>fs.readFileSync(path.join(temp,file))
 const save=(file,bytes)=>fs.writeFileSync(path.join(dest,file),bytes)
 const rig=JSON.parse(read('native.json'))
 await reduce.ready
 const source=read('native.glb'),end=20+source.readUInt32LE(12),base=JSON.parse(source.toString('utf8',20,end))
 const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},formats={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
 function attr(i){
  const a=base.accessors[i],view=base.bufferViews[a.bufferView],F=formats[a.componentType]
  assert(F&&!view.byteStride&&!a.sparse)
  return new F(source.buffer,source.byteOffset+end+8+(view.byteOffset||0)+(a.byteOffset||0),a.count*sizes[a.type])
 }
 const {bones}=rig
 const boneId=n=>bones.findIndex(b=>b.name===n)
 const jointTable=base.skins[0].joints.map(i=>boneId(base.nodes[i].name))
 assert(jointTable.every(id=>id>=0)&&new Set(jointTable).size===bones.length)
 const zero=[0,0,0]
 const local=bones.map(b=>b.head.map((v,i)=>(v-(bones[boneId(b.parent)]?.head||zero)[i])))

 // Keep UV boundaries, separate lids and bow visibility, and group small adornments.
 function group(cat,mat,part){
  if(mat==='Expression')return part
  if(mat==='Damask')return cat==='bow'?'BowArt':cat==='case'?'CaseArt':'Embroidery'
  if(cat==='bow')return 'BowFrame'
  if(cat==='head'||cat==='skin')return cat==='head'?'Ears':'Body'
  return cat[0].toUpperCase()+cat.slice(1)
 }
 const fraction=[
  // Preserve the facing and its shell together. Reducing either independently
  // cuts across the inside of the wrist on a bent arm.
  [/^Open sleeve \||^Vermilion (lining|return) \|/,1,1],
  [/^Face /,.415,.162],[/^Eyelids|^String\.|^Sole\.|^Heel\./,1,1],
  [/^Finger|^Thumb|^Palm|^Binding /,.704,.424],
  [/^Pony|^Temple|^Fringe/,.494,.192],[/^Hairlines|^Combed|^Striations/,.147,.057],
  [/^Loop |^Silk loop|^Top loop|^Side loop|^Headband|^Pendant|^Light band|^Cabochon/,.59,.269],
  [/^Shoulder/,.742,.344],[/^Stocking|^Leg\./,.742,.23],
  [/^Crossed wrap/,.283,.117],[/^Swallow pleats/,.67,.346],[/^Batiste/,.67,.19],[/^Gather /,.327,.118],
  [/^Limb\.|^Wing\.|^Stream\.[RL] /,.738,.33],
  [/^Lapel|^Eyelets|^Cinch|^Boot seams|^Etching/,.131,.066],[/.*/,.327,.148]
 ]
 const output={}
 async function emit(file,far){
  const doc={asset:{version:'2.0',generator:'Blender '+rig.version+' / Moonlit Arcade'},scene:0,
   scenes:[{name:'Archer',nodes:[0]}],nodes:[],skins:[],accessors:[],buffers:[],bufferViews:[],materials:[],
   meshes:[],animations:[],images:[],textures:[],samplers:[{wrapS:33071,wrapT:33071}],extensionsUsed:['KHR_materials_unlit']}
  const parts=[],batches=new Map(),images=new Map()
  let offset=0,vertices=0,tris=0,weapon=0,texels=0
  function raw(arr,target){
   const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(-b.length)&3
   const index=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target})-1
   parts.push(b,Buffer.alloc(pad))
   offset+=b.length+pad;return index
  }
  function add(arr,type,target,minmax=false,normalized=undefined){
   const n=sizes[type],count=arr.length/n,componentType=+Object.keys(formats).find(k=>arr instanceof formats[k])
   assert(componentType&&Number.isInteger(count)&&count>0&&arr.every(Number.isFinite))
   const attr={componentType,count,type,normalized}
   attr.bufferView=raw(arr,target)
   if(minmax){
    const lo=Array(n).fill(Infinity),hi=Array(n).fill(-Infinity)
    for(let i=0;i<arr.length;i++){const j=i%n;lo[j]=Math.min(lo[j],arr[i]);hi[j]=Math.max(hi[j],arr[i])}
    Object.assign(attr,{min:lo,max:hi})
   }
   return doc.accessors.push(attr)-1
  }
  for(let i=0;i<bones.length;i++){
   const name=bones[i].name,children=bones.flatMap((b,j)=>b.parent===name?[j]:[])
   const node={name,translation:local[i]}
   if(children.length)node.children=children
   doc.nodes.push(node)
  }
  const inv=bones.flatMap(b=>[1,0,0,0,0,1,0,0,0,0,1,0,...b.head.map(x=>-x),1])
  doc.skins.push({name:'Archer',skeleton:0,joints:bones.map((_,i)=>i),inverseBindMatrices:add(new Float32Array(inv),'MAT4')})

  let eyelids
  for(const mesh of base.meshes.toSorted((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
   const {name}=mesh,p=mesh.primitives[0]
   assert.equal(mesh.primitives.length,1)
   const [cat,mat,part]=rig.assets[name],bin=group(cat,mat,part)
   const f=fraction.find(t=>t[0].test(name))[far?2:1]
   const data=Object.fromEntries(Object.entries(p.attributes).map(([k,i])=>[k,attr(i)]))
   const {POSITION:pos,NORMAL:norm,TEXCOORD_0:uv}=data
   let index=attr(p.indices).slice()
   const count=pos.length/3

   const mapped=['Expression','Damask'].includes(mat)
   if(f<1){
    // Retain the silhouette at knees/elbows and seams over printed cloth.
    const stride=6,feat=new Float32Array(count*stride),lock=new Uint8Array(count)
    for(let i=0;i<count;i++){
     feat.set(norm.subarray(i*3,i*3+3),i*stride)
     if(mapped)feat.set(uv.subarray(i*2,i*2+2),i*stride+3)
     for(let j=4*i;j<4*i+4;j++){
      const bone=bones[jointTable[data.JOINTS_0[j]]].name
      if(/^(Shin|Forearm|Pony\.[24]|Sleeve\.2|Pleats\.Front)/.test(bone))feat[i*stride+5]+=data.WEIGHTS_0[j]
     }
     if(part==='Face'&&pos[i*3+2]>.07&&pos[i*3+1]>1.46&&pos[i*3+1]<1.52&&
         (Math.abs(pos[i*3])<.009||(!far&&i%7===0)))lock[i]=1
    }
    const target=3*Math.max(16,Math.round(rig.control[name]*f))
    const w=part==='Face'?.013:far?.003:.005,v=part==='Face'?.09:mapped?.027:0
    ;[index]=reduce.simplifyWithAttributes(index,pos,3,feat,stride,[w,w,w,v,v,.083],
         lock,Math.min(target,index.length),far?.082:.031,part==='Face'?[]:['Permissive'])
   }
   // A thin tube can collapse to coincident front and back triangles.
   // Keep only one copy.
   const seen=new Set()
   let cursor=index.length
   for(let i=index.length-3;i>=0;i-=3){
    const a=index[i],b=index[i+1],c=index[i+2],lo=Math.min(a,b,c),hi=Math.max(a,b,c)
    const code=(lo*count+(a+b+c-lo-hi))*count+hi
    assert(Number.isSafeInteger(code)&&a!==b&&a!==c&&b!==c)
    if(!seen.has(code)){
     seen.add(code)
     cursor-=3
     index[cursor]=a;index[cursor+1]=b;index[cursor+2]=c
    }
   }
   index=index.subarray(cursor)
   const [remap,n]=reduce.compactMesh(index)
   assert(n&&index.length>0,name)
   const compact=(a,s)=>{
    const res=new a.constructor(n*s)
    for(let i=0;i<remap.length;i++)if(remap[i]<n)for(let c=0;c<s;c++)res[remap[i]*s+c]=a[i*s+c]
    return res
   }

   const geo={name,index,n}
   for(const key of Object.keys(data))geo[key]=compact(data[key],key==='TEXCOORD_0'?2:key==='POSITION'||key==='NORMAL'?3:4)
   if(p.targets){
    assert.deepEqual(mesh.extras.targetNames,['Blink'])
    geo.blink=compact(attr(p.targets[0].POSITION),3)
   }
   if(!batches.has(bin))batches.set(bin,{texture:mapped?mat:null,items:[]})
   const batch=batches.get(bin)
   assert.equal(batch.texture,mapped?mat:null)
   batch.items.push(geo)
   vertices+=n
   tris+=index.length/3
   if(cat==='bow')weapon+=index.length/3
  }
  for(const [name,{texture,items}] of batches){
   const n=items.reduce((s,g)=>s+g.n,0),ni=items.reduce((s,g)=>s+g.index.length,0)
   const paint={metallicFactor:0,roughnessFactor:.76}
   const material={name,doubleSided:true,pbrMetallicRoughness:paint,extensions:{KHR_materials_unlit:{}}}
   if(texture){
    if(!images.has(texture)){
     const face=texture==='Expression'
     const pic=sharp(read(texture+'.png')).resize({width:face?(far?640:1024):(far?1024:1792)})
     const encoded=face?pic.png():pic.jpeg({quality:far?90:96,chromaSubsampling:'4:4:4'})
     const {data,info}=await encoded.toBuffer({resolveWithObject:true})
     texels+=info.width*info.height
     const source=doc.images.push({bufferView:raw(data),mimeType:'image/'+info.format,name:texture})-1
     images.set(texture,doc.textures.push({sampler:0,source})-1)
    }
    paint.baseColorTexture={index:images.get(texture)}
   }
   const ranges={}
   const primitive={attributes:{},material:doc.materials.push(material)-1}
   const mesh={name,primitives:[primitive],extras:{ranges}},index=new Uint16Array(ni)
   assert(n<65535)
   const joints=new Uint8Array(n*4),weight=new Uint16Array(n*4),tint=new Uint8Array(n*4)
   let cur=0,cursor=0
   for(const g of items){
    ranges[g.name]=[cur,g.n,cursor,g.index.length]
    for(const k of g.index)index[cursor++]=k+cur
    for(let j=0;j<g.n;j++){
     const p=(j+cur)*4,k=j*4
     let left=65535
     for(let s=0;s<4;s++){
      const w=Math.min(left,Math.round(65535*g.WEIGHTS_0[k+s]))
      weight[p+s]=w;left-=w
      if(w)joints[p+s]=jointTable[g.JOINTS_0[k+s]]
      tint[p+s]=s===3?255:Math.round(g.COLOR_0[k+s]/257)
     }
     weight[p]+=left
     assert(Math.abs(left)<4)
    }
    cur+=g.n
   }
   function concat(s,read){
    const arr=new Float32Array(n*s)
    let p=0
    for(const g of items){const a=read(g);if(a)arr.set(a,p);p+=g.n*s}
    return arr
   }
   const a=primitive.attributes
   a.POSITION=add(concat(3,g=>g.POSITION),'VEC3',34962,true)
   a.NORMAL=add(concat(3,g=>g.NORMAL),'VEC3',34962)
   if(texture)a.TEXCOORD_0=add(concat(2,g=>g.TEXCOORD_0),'VEC2',34962)
   a.COLOR_0=add(tint,'VEC4',34962,false,true)
   a.JOINTS_0=add(joints,'VEC4',34962)
   a.WEIGHTS_0=add(weight,'VEC4',34962,false,true)
   primitive.indices=add(index,'SCALAR',34963)

   if(name==='Eyelids'){
    mesh.extras.targetNames=['Blink']
    mesh.weights=[0]
    primitive.targets=[{POSITION:add(concat(3,g=>g.blink),'VEC3',34962,true)}]
    eyelids=doc.nodes.length
   }
   doc.scenes[0].nodes.push(doc.nodes.length)
   doc.nodes.push({name,mesh:doc.meshes.push(mesh)-1,skin:0})
  }
  for(const [name,first,last] of rig.clips){
   const frames=rig.anim[name]
   const anim={name,samplers:[],channels:[]}
   const time=add(Float32Array.from(frames,(_,i)=>i*(last-first)/((frames.length-1)*rig.fps)),'SCALAR',undefined,true)
   function channel(node,path,type,values){
    const sampler=anim.samplers.push({input:time,output:add(new Float32Array(values),type),interpolation:'LINEAR'})-1
    anim.channels.push({sampler,target:{node,path}})
   }
   for(let j=0;j<rig.bones.length;j++){
    let prev
    const q=frames.flatMap(f=>{
     const v=f.pose[j].slice(3),d=Math.hypot(...v)
     let flip=prev&&v.reduce((t,k,c)=>t+prev[c]*k,0)<0?-1:1
     prev=v.map(k=>flip*k/d)
     return prev
    })

    if(vary(q,4))channel(j,'rotation','VEC4',q)
    const location=frames.flatMap(f=>f.pose[j].slice(0,3))
    if(vary(location,3,local[j])||j===1)channel(j,'translation','VEC3',location)
   }
   if(rig.stride[name])anim.extras=rig.stride[name]
   channel(eyelids,'weights','SCALAR',frames.map(f=>f.blink))
   doc.animations.push(anim)
  }
  doc.buffers.push({byteLength:offset})
  const str=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([str,Buffer.alloc(-str.length&3,32)])
  const header=(...args)=>Buffer.from(new Uint32Array(args).buffer)
  const glb=Buffer.concat([header(0x46546c67,2,28+json.length+offset,json.length,0x4e4f534a),json,header(offset,0x004e4942),...parts])
  const {issues}=await validator.validateBytes(new Uint8Array(glb),{maxIssues:128})

  assert.equal(images.size,2)
  if(issues.numErrors+issues.numWarnings)console.error(issues.messages.slice(0,6))
  assert.equal(issues.numErrors+issues.numWarnings,0)
  const summary={file,vertices,triangles:tris,weapon,primitives:batches.size,bytes:glb.length,maps:images.size,
   texels,bones:bones.length,actions:doc.animations.map(a=>a.name),errors:issues.numErrors,warnings:issues.numWarnings}
  console.log('GLB',JSON.stringify(summary))
  save(file,glb)
  output[far?'field':'portrait']=summary
 }
 function vary(samples,n,base=[0,0,0,1]){
  return samples.some((v,i)=>Math.abs(v-base[i%n])>2e-5)
 }
 await emit('Archer.glb',false)
 await emit('Archer-Field.glb',true)
 save('budget.json',JSON.stringify(output,null,2)+'\n')
}
