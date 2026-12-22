// Rebuild the two Yinling GLBs from the saved master without running embedded scripts.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import validator from 'gltf-validator'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import {execFileSync} from 'node:child_process'

const here=path.dirname(fileURLToPath(import.meta.url)), main=path.resolve(here,'..')
const model=path.resolve(process.argv[2]||path.join(main,'Yinling.blend'))
const dest=process.argv[3]?path.resolve(process.argv[3]):path.join(main,'.qa','build-'+Date.now())
assert(!fs.existsSync(dest),'Use a new output directory')
assert(fs.statSync(model).isFile()&&model.endsWith('.blend'))
const tmp=fs.mkdtempDisposableSync(path.join(os.tmpdir(),'yinling-'))
try{
 execFileSync(process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender'),
   ['--background','--factory-startup','--disable-autoexec','--python-exit-code','1',model,'--python',path.join(here,'sample.py'),'--',tmp.path],
   {stdio:['ignore','inherit','inherit']})
 const cwd=process.cwd()
 process.chdir(tmp.path)
 try{await emit(JSON.parse(fs.readFileSync('native.json','utf8')))}finally{process.chdir(cwd)}
 fs.mkdirSync(path.dirname(dest),{recursive:true})
 fs.mkdirSync(dest)
 for(const f of ['Yinling.glb','Yinling-Field.glb','budget.json'])fs.copyFileSync(path.join(tmp.path,f),path.join(dest,f),fs.constants.COPYFILE_EXCL)
 console.log('Validated',dest)
}finally{tmp.remove()}

async function emit(rig){

 await reduce.ready
 const source=fs.readFileSync('native.glb'),end=20+source.readUInt32LE(12),base=JSON.parse(source.toString('utf8',20,end))
 const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},formats={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
 function attr(i){
  const a=base.accessors[i],view=base.bufferViews[a.bufferView],F=formats[a.componentType]
  assert(F&&!view.byteStride&&!a.sparse)
  return new F(source.buffer,source.byteOffset+end+8+(view.byteOffset||0)+(a.byteOffset||0),a.count*sizes[a.type])
 }
 const bones=rig.bones.toSpliced(31,0,{name:'katana',parent:'right hand',head:[-17.84,88.78,3.28]})
 const boneId=n=>bones.findIndex(b=>b.name===n)
 const jointTable=base.skins[0].joints.map(i=>boneId(base.nodes[i].name))
 assert(jointTable.every(id=>id>=0)&&new Set(jointTable).size===bones.length)
 const zero=[0,0,0]
 const local=bones.map(b=>b.head.map((v,i)=>(v-(bones[boneId(b.parent)]?.head||zero)[i])*.01))
 const mat=(i)=>Object.values(rig.materials).find((_,k)=>Number(Object.keys(rig.materials)[k].slice(0,2))===i)
 const groups=[
  ['Portrait',1,[1,27]],['Skin',2,[2,24]],['Eyes_Lips',3,[3,28,29]],['Catchlight',23,[23]],['Silver',4,[4,5,6]],
  ['Satin',8,[8]],['Linen',9,[9]],['Pearls',10,[10,7]],
  ['Lacquer',11,[11]],['Sleeve',12,[12]],['Skirt',13,[13,30,31]],
  ['Leather',20,[14,18,20,21,22]],['Enamel',15,[15]],['Gold',16,[16,17]],['Boots',19,[19]]]
 function batch(name,id){
  if(/^(Katana|Tsuka|Tsuba)/.test(name))return /Katana/.test(name)?['Steel',25]:['Hilt',16]
  if(/^Hand.*(fingers|nails)\.L$/.test(name))return ['Grip_L',2]
  return groups.find(r=>r[2].includes(id))
 }
 const fraction=[
  [/^Face /,.48,.235],[/^Auricles/,.355,.184],[/^Eyes .*waterline|^Mouth/,1,1],[/^Eyes .*sclera/,.69,.39],[/^Eyes .*ruby/,.87,.61],[/^Eyes/,1,.66],[/^Lashes/,.94,.52],
  [/^Fringe/,.362,.141],[/^Single/,.53,.264],[/^Temple/,.43,.201],[/^Crown/,.194,.099],[/^Flyaways/,.099,0],[/^Fall .*under/,.118,.054],[/^Fall/,.247,.119],
  [/^Boots .*stacked/,.283,.143],[/^Collar .*ruff/,.182,.081],[/^Clasp/,.387,.218],[/^Gilding .*bezels/,.252,.13],[/^Gilding|^Hip .*chain|^Garters .*edge/,.219,.102],
  [/^(Bodice|Boots|Train).*(seam|piping|lacing)/,.192,.081],
  [/^Stocking/,.844,.524],[/^Torso/,.847,.454],[/^(Torso|Hand|Thigh|Stocking)/,.64,.334],[/^Bodice .*front/,.52,.27],
  [/^Tsuka .*handle/,.778,.596],[/^Tsu/,.224,.098],[/^Katana/,.77,.461],[/^Garnets|^Enamel/,.583,.261],
  [/^Sleeve .*shirred/,.299,.141],[/^Pleats .*gored/,.293,.157],
  [/^Train .*outer|^Train .*crimson/,.46,.226],[/^Boot .*cuff/,.632,.363],
  [/.*/,.39,.192]]
 const output={}
 async function pack(file,far){
  const doc={asset:{version:'2.0',generator:'Blender 5.2.2 / Yinling · Moonlit Arcade'},scene:0,scenes:[{name:'Yinling',nodes:[0]}],nodes:[],skins:[],accessors:[],buffers:[],bufferViews:[],materials:[],meshes:[],animations:[],images:[],textures:[],samplers:[{wrapS:33071,wrapT:33071},{wrapS:33648,wrapT:33648}]}
  const parts=[],batches=new Map(),images=new Map(),animated=[]
  let offset=0,vertices=0,tris=0,weapon=0,texels=0
  function raw(arr,target){
   const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(-b.length)&3
   const index=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target})-1
   parts.push(b,Buffer.alloc(pad))
   offset+=b.length+pad;return index
  }
  function add(arr,type,target,minmax=false,normalized=undefined,morph=false){
   const n=sizes[type],count=arr.length/n,componentType=+Object.keys(formats).find(k=>arr instanceof formats[k])
   assert(componentType&&Number.isInteger(count)&&count>0&&arr.every(Number.isFinite))
   const attr={componentType,count,type,normalized}
   // Standard glTF sparse morphs leave unchanged points implicit. Deltas keep full precision.
   if(morph){
    assert(n===3&&count<65536)
    const ids=[],values=[]
    for(let k=0;k<arr.length;k+=3)if(arr[k]||arr[k+1]||arr[k+2]){
     ids.push(k/3)
     values.push(arr[k],arr[k+1],arr[k+2])
    }
    if(ids.length&&ids.length*14+192<arr.byteLength)attr.sparse={count:ids.length,indices:{componentType:5123,bufferView:raw(Uint16Array.from(ids))},values:{bufferView:raw(Float32Array.from(values))}}
   }
   if(!attr.sparse)attr.bufferView=raw(arr,target)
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
   if(i===31)node.scale=[.0001,.0001,.0001]
   doc.nodes.push(node)
  }
  const inv=bones.flatMap(b=>[1,0,0,0,0,1,0,0,0,0,1,0,...b.head.map(x=>-.01*x),1])
  doc.skins.push({name:'Yinling',skeleton:0,joints:bones.map((_,i)=>i),inverseBindMatrices:add(new Float32Array(inv),'MAT4')})
  const linings={}
  for(const mesh of base.meshes.toSorted((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
   const name=mesh.name,p=mesh.primitives[0],id=+rig.items[name].slice(0,2)
   assert.equal(mesh.primitives.length,1)
   assert(batch(name,id),'Unmapped material '+name)
   const [bin,reference]=batch(name,id)
   const f=fraction.find(t=>t[0].test(name))[far?2:1]
   if(!f)continue
   const data=Object.fromEntries(Object.entries(p.attributes).map(([k,i])=>[k,attr(i)]))
   const {POSITION:pos,NORMAL:norm,TEXCOORD_0:uv}=data
   let index=attr(p.indices).slice()
   const count=pos.length/3
   // Soften broad cheek lighting while leaving the waterline, brow, and lip normals intact.
   if(name.startsWith('Face |')){
    const smooth=norm.slice(),sum=new Float32Array(norm.length),degree=new Uint32Array(count)
    for(const id of index)degree[id]+=2
    for(let step=0;step<7;step++){
     sum.fill(0)
     for(let i=0;i<index.length;i+=3){
      const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
      for(let j=0;j<3;j++){
       sum[a+j]+=smooth[b+j]+smooth[c+j]
       sum[b+j]+=smooth[c+j]+smooth[a+j]
       sum[c+j]+=smooth[a+j]+smooth[b+j]
      }
     }
     for(let i=0;i<smooth.length;i++)smooth[i]=.39*smooth[i]+.61*sum[i]/Math.max(1,degree[Math.floor(i/3)])
    }
    for(let i=0;i<count;i++){
     const j=3*i,x=Math.abs(pos[j])/1.024,y=(pos[j+1]-1.64321)/1.024+1.654,z=(pos[j+2]-.02049)/1.024-.0144
     const r=.87*Math.min(1,Math.max(0,(y-1.575)/.025),Math.max(0,(1.625-y)/.019),Math.max(0,(z-.014)/.032))*(.48+.52*Math.min(1,x/.01))
     for(let t=j;t<j+3;t++)norm[t]+=r*(smooth[t]-norm[t])
     const f=Math.hypot(norm[j],norm[j+1],norm[j+2])
     for(let t=j;t<j+3;t++)norm[t]/=f
    }
   }
   // The bind pose alone cannot describe a bent joint or curled fingers.
   const bend=/^Stocking|^Sleeve .*elbow/.test(name),digits=name.startsWith('Hand | fingers')
   const loose=digits?attr(p.targets[mesh.extras.targetNames.indexOf('Loose')].POSITION):null
   const stride=digits?8:bend?7:5,feat=new Float32Array(count*stride),lock=new Uint8Array(count)
   for(let i=0;i<count;i++){
     const j0=i*stride
     for(let j=0;j<3;j++)feat[j0+j]=norm[i*3+j]
     for(let j=0;j<2;j++)feat[j0+3+j]=uv[i*2+j]
     if(bend)for(let k=4*i;k<4*i+4;k++){
      const joint=jointTable[data.JOINTS_0[k]]
      if(joint>=56)feat[j0+5]+=data.WEIGHTS_0[k]
      else if([6,9,15,18].includes(joint))feat[j0+6]+=data.WEIGHTS_0[k]
     }
     if(digits)for(let j=0;j<3;j++)feat[j0+5+j]=loose[3*i+j]
     if(name.startsWith('Gilding | bezels')&&pos[i*3+1]>.425&&pos[i*3+1]<.511&&pos[i*3+2]>.068&&i%3===0)lock[i]=1
     // Retain the boot profile sampled for heel strike and toe-off.
    if(name.startsWith('Boots | stacked')&&Math.abs(Math.abs(pos[i*3])-.0827)<.00029&&pos[i*3+1]<.011)lock[i]=1
    if(id===16&&name.startsWith('Gilding')&&pos[i*3+1]>1.399&&pos[i*3+2]>.015&&(!far||i%2===0))lock[i]=1
    if((name.startsWith('Bodice | ridged')||name.startsWith('Bodice | gilt'))&&pos[i*3+1]>1.399&&pos[i*3+2]>.02&&(!far||i%2===0))lock[i]=1
    if(id===1||name.startsWith('Face |')){
     const x=Math.abs(pos[3*i])/1.024,y=(pos[3*i+1]-1.64321)/1.024+1.654,z=(pos[3*i+2]-.02049)/1.024-.0144
     if(name.startsWith('Face |')&&((x<.00015&&y<1.637&&z>.047)||(z>.021&&x>.01&&x<.065&&y>1.641&&y<1.653)))lock[i]=1
     if(id===1&&z>.026&&((y>1.621&&y<1.646&&x<.064)||(Math.abs(y-1.579)<.004&&x<.021)))lock[i]=1
    }
   }
   // The two thin faces of the coat must collapse along the same edges.
   const outside=name.startsWith('Train | outer'),lining=name.startsWith('Train | crimson')
   const side=name.slice(-1)
   if(outside){
    const inner=linings[side]
    assert(inner&&count>inner.count)
    assert(index.slice(0,inner.length).every(i=>i<inner.count))
    assert(inner.pos.every((x,i)=>Math.abs(x-pos[i])<.002))
    index=index.slice(inner.length)
    assert(index.every(i=>i>=inner.count))
   }
   if(lining){
    for(let i=0;i<count;i++){
     if(i%19===0||i%19===18||i<19)lock[i]=1
    }
   }
   if(f<1){
    const target=3*Math.max(12,Math.round((rig.control?.[name]??index.length/3)*f))
    const w=name.startsWith('Face |')?.014:far?.0032:.00555
    ;[index]=reduce.simplifyWithAttributes(index,pos,3,feat,stride,[w,w,w,...(name.startsWith('Face |')?[.095,.095]:[.003,.003]),...(digits?[9,9,9]:bend?[.188,.128]:[])],lock,Math.min(target,index.length),far?.069:.022,name.startsWith('Face |')?[]:['Permissive'])
   }
   if(lining)linings[side]={index:index.slice().reverse(),count,length:attr(p.indices).length,pos}
   if(outside)index=new index.constructor([...linings[side].index,...index])
   // A thin tube can collapse to coincident front and back triangles.
   // Keep only one copy. Hair is closed and uses backface culling.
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
   const geo={name,id,index,n,color:mat(id).color.map(c=>id===4?c*1.157:id===5?c*1.187:c)}
   const keys=mesh.extras?.targetNames||[]
   for(const key of Object.keys(data))geo[key]=compact(data[key],key==='TEXCOORD_0'?2:key==='POSITION'||key==='NORMAL'?3:4)
   // Blend crown normals with a continuous ellipsoid to keep the drawn highlight
   // stable across adjacent strands. Leave the silhouette and UVs untouched.
   if(/^Fringe|^Crown|^Single|^Temple|^Fall/.test(name)){
    const N=geo.NORMAL,P=geo.POSITION
    for(let j=0;j<P.length;j+=3){
     const x=P[j],h=P[j+1],z=P[j+2]
     let u=x*1.151,v=Math.max(-.011,(h-1.636)*.73),w=z-.0227
     const L=Math.hypot(u,v,w)
     if(!L)continue
     u/=L;v/=L;w/=L
     const f=name.startsWith('Fall')?.742*Math.min(1,Math.max(0,(h-1.426)/.122)):
      (name.startsWith('Crown')?.833:.641)*Math.min(1,Math.max(0,(h-1.476)/.117))
     const a=N[j]*(1-f)+u*f,b=N[j+1]*(1-f)+v*f,c=N[j+2]*(1-f)+w*f
     const d=Math.hypot(a,b,c)
     if(d>.0001){N[j]=a/d;N[j+1]=b/d;N[j+2]=c/d}
    }
   }
   geo.targets=Object.fromEntries(keys.map((key,k)=>[key,compact(attr(p.targets[k].POSITION),3)]))
   if(!batches.has(bin))batches.set(bin,{reference,items:[]})
   batches.get(bin).items.push(geo)
   vertices+=n;tris+=index.length/3
   if(bin==='Hilt'||bin==='Steel')weapon+=index.length/3

  }


  for(const [name,{reference,items}] of batches){
   const m=mat(reference),n=items.reduce((s,g)=>s+g.n,0),ni=items.reduce((s,g)=>s+g.index.length,0)
   const scale=m.color.map((_,i)=>Math.max(...items.map(g=>g.color[i])))
   const paint={baseColorFactor:[...scale,1],roughnessFactor:m.rough,metallicFactor:m.metal}
   const material={name,doubleSided:name!=='Silver',pbrMetallicRoughness:paint}
   if(m.texture){
    if(!images.has(m.texture)){
     const tex=m.texture
     const result=await sharp(tex).resize({width:reference===1?(far?768:1254):reference===4?(far?512:1024):reference===11?(far?512:720):(far?384:720),withoutEnlargement:true}).jpeg({quality:reference===1?(far?91:97):far?85:93,chromaSubsampling:'4:4:4'}).toBuffer({resolveWithObject:true})
     texels+=result.info.width*result.info.height
     const source=doc.images.push({bufferView:raw(result.data),mimeType:'image/jpeg',name})-1
     images.set(m.texture,doc.textures.push({sampler:reference===4?1:0,source})-1)
    }
    paint.baseColorTexture={index:images.get(m.texture)}
   }
   if(m.em&&name!=='Silver'){
    material.emissiveFactor=scale.map(k=>m.em*k*.69)
    if(m.texture)material.emissiveTexture=paint.baseColorTexture
   }
   if(name==='Skirt'){
    paint.metallicFactor=0;paint.roughnessFactor=.63
   }
   if(name==='Gold'){material.emissiveFactor=[.094,.055,.017];paint.metallicFactor=.49;paint.roughnessFactor=.366}
   if(name==='Silver'){paint.roughnessFactor=.59;material.emissiveFactor=[.037,.021,.035];material.emissiveTexture=paint.baseColorTexture}
   if(name==='Portrait'){
    paint.baseColorFactor=[.604,.574,.614,1]
    material.emissiveFactor=[.571,.529,.532]
   }
   if(name==='Catchlight'){
    material.alphaMode='BLEND'
    material.doubleSided=false
    paint.baseColorFactor=[.35,.35,.35,1]
    material.emissiveFactor=[.665,.665,.665]
   }
   if(name==='Enamel')paint.metallicFactor=.24
   if(name==='Hilt'){paint.metallicFactor=.411}
   const primitive={attributes:{},material:doc.materials.push(material)-1}
   const mesh={name,primitives:[primitive]},index=new Uint16Array(ni)
   assert(n<65535)
   const joints=new Uint8Array(n*4),weight=new Uint16Array(n*4),tint=new Uint8Array(n*4)
   let cur=0,cursor=0
   for(const g of items){
    for(const k of g.index)index[cursor++]=k+cur
    for(let j=0;j<g.n;j++){
     const p=(j+cur)*4,k=j*4
     let left=65535
     for(let s=0;s<4;s++){
      const w=Math.min(left,Math.round(65535*g.WEIGHTS_0[k+s]))
      weight[p+s]=w;left-=w
      if(w)joints[p+s]=jointTable[g.JOINTS_0[k+s]]
      tint[p+s]=s===3?255:Math.round(255*(g.color[s]/scale[s])*g.COLOR_0[k+s]/65535)
     }
     if(name==='Catchlight')tint[p+3]=Math.round(255*.695*(g.TEXCOORD_0[j*2]/.475)**.72)
     if(g.id===27){
      const dx=Math.abs(1254*g.TEXCOORD_0[2*j]-627),dy=1254*g.TEXCOORD_0[2*j+1]
      const f=Math.max(0,Math.min(1,(71-Math.hypot(dx-241,dy-609))/17))
      for(let s=0;s<3;s++)tint[p+s]=Math.round(tint[p+s]*(.89-[.61,.79,.72][s]*f*f*(3-2*f)))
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
   if(m.texture)a.TEXCOORD_0=add(concat(2,g=>g.TEXCOORD_0),'VEC2',34962)
   a.COLOR_0=add(tint,'VEC4',34962,false,true)
   a.JOINTS_0=add(joints,'VEC4',34962)
   a.WEIGHTS_0=add(weight,'VEC4',34962,false,true)
   primitive.indices=add(index,'SCALAR',34963)
   const names=[...new Set(items.flatMap(o=>Object.keys(o.targets)))]
   if(names.length){
    mesh.extras={targetNames:names};mesh.weights=names.map(()=>0)
    primitive.targets=names.map(k=>({POSITION:add(concat(3,g=>g.targets[k]),'VEC3',34962,true,undefined,true)}))
    animated.push({node:doc.nodes.length,names,sources:names.map(k=>items.find(o=>o.targets[k]).name)})
   }
   doc.scenes[0].nodes.push(doc.nodes.length)
   doc.nodes.push({name,mesh:doc.meshes.push(mesh)-1,skin:0})
  }
  for(const [name,first,last] of rig.clips){
   const frames=Array.from({length:Math.max(2,1+last-first)},(_,i)=>rig.anim[Math.min(first+i,last)])
   const anim={name,samplers:[],channels:[]}
   const time=add(Float32Array.from(frames,(_,i)=>i/rig.fps),'SCALAR',undefined,true)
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
    channel(boneId(rig.bones[j].name),'rotation','VEC4',q)
    if([0,11,20,23].includes(j))channel(j,'translation','VEC3',frames.flatMap(f=>f.pose[j].slice(0,3).map(v=>.01*v)))
   }
   channel(31,'scale','VEC3',frames.flatMap(()=>Array(3).fill(name==='Katana'?1:.0001)))
   for(const {node,names,sources} of animated){
    channel(node,'weights','SCALAR',frames.flatMap(f=>names.map((k,c)=>f.shapes[sources[c]][k])))
   }
   doc.animations.push(anim)
  }
  doc.buffers.push({byteLength:offset})
  const str=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([str,Buffer.alloc(-str.length&3,32)])
  const header=(...args)=>Buffer.from(new Uint32Array(args).buffer)
  const glb=Buffer.concat([header(0x46546c67,2,28+json.length+offset,json.length,0x4e4f534a),json,header(offset,0x004e4942),...parts])
  const {issues}=await validator.validateBytes(new Uint8Array(glb),{maxIssues:128})
  assert.equal(batches.size,18)
  assert.equal(images.size,8)
  assert.equal(doc.animations.length,6)
  const summary={file,vertices,triangles:tris,weapon,body:tris-weapon,primitives:batches.size,bodyPrimitives:batches.size-2,bytes:glb.length,maps:images.size,texels,bones:bones.length,actions:doc.animations.map(a=>a.name),errors:issues.numErrors,warnings:issues.numWarnings}
  console.log(summary)
  assert.equal(issues.numErrors+issues.numWarnings,0)
  fs.writeFileSync(file,glb)

  output[far?'field':'portrait']=summary
 }
 await pack('Yinling.glb',false)
 await pack('Yinling-Field.glb',true)
 fs.writeFileSync('budget.json',JSON.stringify(output,null,2))

}
