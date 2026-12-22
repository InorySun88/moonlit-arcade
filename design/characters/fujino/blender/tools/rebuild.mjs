// Fujino · reuse #153's native Blender sampler, meshoptimizer and glTF packing pipeline.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {Quaternion} from 'three'
import validator from 'gltf-validator'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import {execFileSync} from 'node:child_process'

const here=path.dirname(fileURLToPath(import.meta.url)), main=path.resolve(here,'..')

const sampleOnly=process.argv[2]==='--sample',audit=process.argv[2]==='--audit'
const check=process.argv[2]==='--check'
const custom=!sampleOnly&&!audit&&!check&&process.argv[2]
const model=path.resolve(custom||path.join(main,'Fujino.blend'))
const dest=path.resolve(process.argv[sampleOnly?4:3] || path.join(main,'.qa',(audit?'audit-':'build-')+Date.now()))
assert(!fs.existsSync(dest),'Use a new output directory')
fs.mkdirSync(dest,{recursive:true})
const tmp=fs.mkdtempDisposableSync(path.join(dest,'.fujino-'))
try {
 const dir=sampleOnly?path.resolve(process.argv[3]):path.join(tmp.path,'native')
 if(!sampleOnly){
  assert(fs.statSync(model).isFile()&&model.endsWith('.blend'))
  fs.mkdirSync(dir)
  const env={...process.env,PYTHONDONTWRITEBYTECODE:'1'}
  for(const [key,suffix] of Object.entries({
   HOME:'home',TMPDIR:'tmp',TEMP:'tmp',TMP:'tmp',XDG_CONFIG_HOME:'config',XDG_CACHE_HOME:'cache',
   XDG_DATA_HOME:'data',BLENDER_USER_RESOURCES:'user',BLENDER_USER_CONFIG:'user/config',
   BLENDER_USER_DATAFILES:'user/datafiles',BLENDER_USER_SCRIPTS:'user/scripts',
   BLENDER_USER_EXTENSIONS:'user/extensions',BLENDER_USER_CACHE:'cache'
  })){
   env[key]=path.join(tmp.path,suffix)
   fs.mkdirSync(env[key],{recursive:true})
  }
  // Repair the merged #169 master on a fresh copy. Other .blend files are already edited.
  const scripts=['contact.py']
  if(model===path.join(main,'Fujino.blend')){
   if(!env.FUJINO_PYTHON&&env.VIRTUAL_ENV)env.FUJINO_PYTHON=path.join(env.VIRTUAL_ENV,'bin','python')
   assert(env.FUJINO_PYTHON,'Activate the venv with NumPy, SciPy and PyTorch or set FUJINO_PYTHON')
   scripts.unshift('repair.py')
  }
  if(!audit)scripts.push('sample.py')
  const logFile=path.join(dest,'build.log')
  const log=fs.openSync(logFile,'wx')
  console.log('Blender log',logFile)
  try {
   execFileSync(process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender'),
    ['--background','--factory-startup','--disable-autoexec','--threads','4','--python-exit-code','1',
     model,'--python-expr',
     "import bpy, os; assert bpy.app.background and bpy.context.scene.name=='Fujino • Lion Oath' and bpy.utils.user_resource('CONFIG')==os.environ['BLENDER_USER_CONFIG']; print('Fujino',os.getpid(),bpy.app.version_string,bpy.data.filepath,bpy.app.tempdir,flush=True)",
     ...scripts.flatMap(file=>['--python',path.join(here,file)]),
     '--',path.join(dest,'contacts.json'),dir],{env,stdio:['ignore',log,log]})
  } finally {fs.closeSync(log)}
 }
 if(audit){
  const {frames,pairs,leftWrist}=JSON.parse(fs.readFileSync(path.join(dest,'contacts.json')))
  console.log('Checked',frames,'frames,',Object.keys(pairs).length,'pairs.',leftWrist)
 }else{
  const cwd=process.cwd()
  process.chdir(dir)
  try {await emit(JSON.parse(fs.readFileSync('native.json','utf8')))}finally{process.chdir(cwd)}
  if(!sampleOnly){
   execFileSync(process.execPath,[path.join(here,'offline.mjs'),dest],{stdio:'inherit'})
   execFileSync(process.execPath,[path.join(main,'verify.mjs'),dest,path.join(dest,'validation.json')],{stdio:'inherit'})
  }
 }
 console.log('Validated',dest)
} finally {tmp.remove()}

async function emit(rig){

 await reduce.ready
 const source=fs.readFileSync('native.glb'),end=20+source.readUInt32LE(12),base=JSON.parse(source.toString('utf8',20,end))
 const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},formats={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
 function attr(i){
  const a=base.accessors[i],view=base.bufferViews[a.bufferView],F=formats[a.componentType]
  assert(F&&!view.byteStride&&!a.sparse)
  return new F(source.buffer,source.byteOffset+end+8+(view.byteOffset||0)+(a.byteOffset||0),a.count*sizes[a.type])
 }
 const bones=rig.bones
 const boneId=n=>bones.findIndex(b=>b.name===n)
 const jointTable=base.skins[0].joints.map(i=>boneId(base.nodes[i].name))
 assert(jointTable.every(id=>id>=0)&&new Set(jointTable).size===bones.length)

 const mat=id=>rig.materials[Object.keys(rig.materials).find(name=>Number(name.slice(0,2))===id)]
 const groups=[
  ['Portrait',9,[9,10]],['Porcelain',17,[17,25]],['Garnet',12,[12]],['Lens',13,[13]],
  ['Wisteria',15,[15]],['Gold',1,[1,2,14,23,35]],['Violet',8,[3,4,8,22]],
  ['Details',16,[7,11,16,28,30,33]],['Amber',6,[6]],['Silk',18,[18,19,20]],
  ['Choker',21,[21]],['Lion',5,[5]],['Armor',24,[24]],['Sleeve',26,[26]],
  ['Brocade',27,[27]],['Hosiery',29,[29]],['Boots',31,[31]],['Kimono',32,[32]],['Obi',34,[34]]]
 function batch(name,id,web,deforms){
  if(name.startsWith('Greatsword'))return id===0||id===5?['Blade',0]:['Hilt',1]
  const group=groups.find(r=>r[2].includes(id))
  assert(group,'Unmapped material '+name)
  if(web){
   if([21,34].includes(id))return ['Silk',18]
   if(id===32)return ['Brocade',27]
   // Prevent unanimated hardware and flowers from inheriting 12-target morph textures.
   if(!deforms&&['Gold','Garnet','Violet'].includes(group[0]))return ['Metal',1]
   if(!deforms&&['Details','Hosiery'].includes(group[0]))return ['Trim',16]
  }
  return group
 }
 // Keep hand seals, facial features and the sword tip while thinning the many small trims.
 const fraction=[
  [/^Portrait . Amber/,.28,.113],[/^Portrait .*Eyelashes|^Portrait .*Light/,.84,.5],[/^Portrait/,.172,.074],
  [/^Spectacles .*Lens/,.065,.037],[/^Spectacles/,.49,.277],
  [/^Sword arm . Finger lames/,.674,.405],[/^Wisps . Bangs/,.488,.321],[/^Temple . Forelocks/,.52,.265],
  [/^Crown/,.066,.031],[/^Fringe/,.16,.078],[/^Temple/,.39,.174],[/^Wisps/,.423,.206],
  [/^Cascade hem/,.479,.241],[/^Cascade|^Ribbons/,.541,.267],
  [/^Greatsword .*Knight/,.465,.244],[/^Greatsword .*Lion/,.138,.089],[/^Greatsword/,.083,.042],
  [/^Neckline .*Porcelain/,.172,.089],[/^Neckline .*Crossed/,.179,.087],[/^Neckline .*lace/,.34,.162],
  [/^Lion armour . (Scroll|Rivets)/,.366,.239],[/^Oath clasp /,.439,.25],
  [/^Lion armour .*Lion/,.211,.122],[/^Lion armour/,.081,.046],
  [/^Kanzashi .*Wisteria/,.407,.254],[/^Kanzashi .*Sun gold/,.346,.236],[/^Kanzashi/,.177,.092],[/^Pendulum/,.314,.161],
  [/^Sword arm . Phalanges/,.38,.224],[/^Left arm . Porcelain/,.28,.165],[/^(Sword|Left) arm/,.183,.091],
  [/^Hosiery/,.168,.093],[/^Heeled boots/,.091,.045],[/^Pleated skirt/,.183,.102],
  [/^Flutter/,.739,.447],[/^Train . Wisteria/,.37,.155],[/^Train .*Kimono/,.142,.086],
  [/^Train/,.078,.036],[/^Obi .*Obi|^Obi .*Woven/,.243,.135],[/.*/,.118,.061]]
 // Web keeps the hand, face, and contact surfaces dense. Spend fewer vertices on
 // fine strands, piping and decorative hardware than on the character silhouette.
 const webRatio=[
  [/^Portrait|^Spectacles|^Left arm . Porcelain|^Neckline . Porcelain/,.89],
  [/^Hanging sleeve|^Pendulum . Cut/,1],[/^Flutter|^Train . Kimono|^Pleated skirt . Kimono|^Heeled boots . Sabatons/,.91],
  [/^Greatsword/,.61],[/^Lion armour . Lion/,.82],
  [/^(Crown|Fringe|Temple)/,.91],[/^Wisps/,.72],[/^Cascade \|/,.89],[/^(Cascade hem|Ribbons)/,.62],
  [/^Kanzashi . Wisteria/,.69],[/^Kanzashi|^Pendulum|^Oath clasp|^Tassels|gold|highlight|piping|lace/i,.54],
  [/.*/,.74]]
 const ranges={}
 const output={master:{objects:Object.keys(rig.items).length,faces:rig.cage,quads:rig.quads,
                       triangles:rig.subdiv,samples:Object.keys(rig.anim).length,fps:rig.fps,takes:rig.clips}}
 async function pack(file,type){
  const far=type!=='portrait',web=type==='web'
  const doc={asset:{version:'2.0',generator:'Blender 5.2.2 / Fujino · Moonlit Arcade'},scene:0,scenes:[{name:'Fujino',nodes:[0]}],nodes:[],skins:[],accessors:[],buffers:[],bufferViews:[],materials:[],meshes:[],animations:[],images:[],textures:[],samplers:[{wrapS:33071,wrapT:33071},{wrapS:33648,wrapT:33648}]}
  const sections=ranges[file]={}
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
    if(!ids.length){ids.push(0);values.push(0,0,0)}
    if(ids.length*14+192<arr.byteLength)attr.sparse={count:ids.length,indices:{componentType:5123,bufferView:raw(Uint16Array.from(ids))},values:{bufferView:raw(Float32Array.from(values))}}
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
   const at=rig.anim[86].pose[i],node={name,translation:at.slice(0,3),rotation:unit(at.slice(3,7))}
   if(children.length)node.children=children
   doc.nodes.push(node)
  }
  const inv=bones.flatMap(b=>[1,0,0,0,0,1,0,0,0,0,1,0,...b.head.map(x=>-x),1])
  doc.skins.push({name:'Fujino',skeleton:0,joints:bones.map((_,i)=>i),inverseBindMatrices:add(new Float32Array(inv),'MAT4')})
  for(const mesh of base.meshes.toSorted((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
   const name=mesh.name,p=mesh.primitives[0],id=+rig.items[name].slice(0,2)
   assert.equal(mesh.primitives.length,1)
   const [bin,reference]=batch(name,id,web,p.targets?.length)
   const f=fraction.find(t=>t[0].test(name))[far?2:1]
   if(!f)continue
   const data=Object.fromEntries(Object.entries(p.attributes).map(([k,i])=>[k,attr(i)]))
   const {POSITION:pos,NORMAL:norm,TEXCOORD_0:uv}=data
   let index=attr(p.indices).slice()
   const count=pos.length/3

   const keys=mesh.extras?.targetNames||[]
   // Blender may emit a few nanometres of roundoff on stationary shape keys.
   const targets=keys.map((key,k)=>attr(p.targets[k].POSITION).map(v=>Math.abs(v)<1e-7?0:v))
   const face=id===9,blade=id===0
   const stride=6+targets.length*3,feat=new Float32Array(count*stride),lock=new Uint8Array(count)
   for(let i=0;i<count;i++){
    const k=i*stride, x=Math.abs(pos[i*3]),y=pos[i*3+1],z=pos[i*3+2]
    for(let j=0;j<3;j++)feat[k+j]=norm[i*3+j]
    if(uv)for(let j=0;j<2;j++)feat[k+3+j]=uv[i*2+j]
    for(let j=i*4;j<i*4+4;j++)feat[k+5]+=data.WEIGHTS_0[j]*(jointTable[data.JOINTS_0[j]]%7)
    targets.forEach((a,j)=>feat.set(a.subarray(i*3,i*3+3),k+6+3*j))
    if(face&&z>.073&&((x<.001&&y<1.636)||(x<.059&&y>1.611&&y<1.636&&x>.014)||(x<.022&&Math.abs(y-1.566)<.006)))lock[i]=1
    if((blade&&y<-.375)||(bin==='Hilt'&&y>1.103))lock[i]=1
    if(id===31&&y<.004&&Math.abs(x-.101)<.003)lock[i]=1
    if(id===17){
     // Both halves of the 44-point joins hidden inside the sleeves must keep the same vertices.
     if(x>.135&&(Math.abs(y-1.30361)<.0001||Math.abs(y-1.30429)<.0001))lock[i]=1
     if(name.startsWith('Left arm')&&y<.83)lock[i]=1
    }
   }
   if(f<1){
    const keep=/^(Portrait|Spectacles|Left arm|Sword arm|Flutter|Greatsword .*Knight)/.test(name)
    const ratio=web?webRatio.find(([re])=>re.test(name))[1]:1
    const target=3*Math.max(web?8:12,Math.round(rig.control[name]*f*ratio*(keep?1:far?.64:.91)))
    const tex=face?.193:blade?.049:.013
    let w=face?.023:far?.0033:.0052,joint=.019,shape=id===26||id>=27?.089:.61
    let flags=face?[]:['Permissive']
    // Preserve the tightest shoulder, finger and elbow bends at each budget.
    // Long, thin triangles can fold through the skin during these motions.
    if(far&&name==='Sword arm | Phalanges')flags=['RegularizeLight']
    if(id===17){
     flags=['Regularize']
     if(name==='Neckline | Porcelain'){
      // The arm-to-rib transition must survive reduction at every budget.
      shape={portrait:24,field:36,web:48}[type]
      joint={portrait:.019,field:.03,web:.025}[type]
      if(type!=='field')flags=['RegularizeLight']
     }else if(name==='Left arm | Porcelain')shape=3
     else if(name==='Sword arm | Porcelain'){w=.01;joint=2}
    }
    const weights=[w,w,w,tex,tex,joint,...targets.flatMap(()=>Array(3).fill(shape))]
    // Give the tight ponytail bend above the head more of the simplification budget.
    const metric=far&&name.startsWith('Cascade |')?pos.map((v,i)=>i%3===1&&v>1.71?v+2*(v-1.71):v):pos
    ;[index]=reduce.simplifyWithAttributes(index,metric,3,feat,stride,weights,lock,
       Math.min(target,index.length),far?.096:.041,flags)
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
   const geo={name,id,index,n,color:web&&id===12?[.264,.008,.023]:mat(id).color}
   for(const key of Object.keys(data))geo[key]=compact(data[key],key==='TEXCOORD_0'?2:key==='POSITION'||key==='NORMAL'?3:4)

   // Normalise tiny triangles and authored split normals after compaction.
   for(let j=0;j<n*3;j+=3){
    const a=geo.NORMAL,l=Math.hypot(a[j],a[j+1],a[j+2])
    if(l<1e-6)a.set([0,1,0],j)
    else for(let c=j;c<j+3;c++)a[c]/=l
   }
   geo.targets=Object.fromEntries(keys.map((key,k)=>[key,compact(targets[k],3)]))
   geo.normals=Object.fromEntries(keys.flatMap((key,k)=>{
    const normal=p.targets[k].NORMAL
    if(normal===undefined||!['Grip.R','Grip.L','Catch.R','Catch.L','Touch','Bell','Reach','Bend','Fold','Salute','Blink'].includes(key)&&id!==17)return []
    const values=compact(attr(normal),3)
    for(let j=0;j<values.length;j+=3)if(Math.hypot(values[j],values[j+1],values[j+2])<.003)values.fill(0,j,j+3)
    return [[key,values]]
   }))
   if(!batches.has(bin))batches.set(bin,{reference,items:[]})
   batches.get(bin).items.push(geo)
   vertices+=n;tris+=index.length/3
   if(bin==='Hilt'||bin==='Blade')weapon+=index.length/3

  }


  // The two cloth atlases share compatible finishes and non-repeating UVs.
  // Copy edge pixels into the gutter so the mipmaps do not bleed across tiles.
  async function atlas(items,height){
   let width=0
   const tiles=new Map(),layers=[]
   for(const g of items){
    const file=mat(g.id).texture
    if(tiles.has(file))continue
    const {data,info}=await sharp(file).resize({height}).extend({top:4,bottom:4,left:4,right:4,extendWith:'copy'}).png().toBuffer({resolveWithObject:true})
    layers.push({input:data,left:width,top:0})
    tiles.set(file,{x:width+4,w:info.width-8})
    width+=info.width
   }
   for(const g of items){
    const tile=tiles.get(mat(g.id).texture),uv=g.TEXCOORD_0
    assert(uv.every(v=>v>=0&&v<=1))
    for(let i=0;i<uv.length;i+=2){
     uv[i]=(tile.x+tile.w*uv[i])/width
     uv[i+1]=(4+height*uv[i+1])/(height+8)
    }
   }
   return sharp({create:{width,height:height+8,channels:3,background:'#432341'}}).composite(layers)
  }
  for(const [name,{reference,items}] of batches){
   const m=mat(reference),n=items.reduce((s,g)=>s+g.n,0),ni=items.reduce((s,g)=>s+g.index.length,0)
   const scale=m.color.map((_,i)=>Math.max(...items.map(g=>g.color[i])))
   const paint={baseColorFactor:[...scale,m.alpha],roughnessFactor:m.rough,metallicFactor:m.metal}
   // MSAA can mix a back face into the silhouette of a bent shoulder.
   const material={name,doubleSided:name!=='Lens'&&name!=='Porcelain',pbrMetallicRoughness:paint}
   if(m.texture){
    if(!images.has(m.texture)){
     const tex=m.texture
     const limit=reference===9?(far?896:1254):reference===15?(far?576:1080):
                 tex.startsWith('a07')?(far?1100:1800):(far?608:1000)
     const height=web?({9:736,15:640,18:320,27:416,31:320}[reference]??(tex.startsWith('a07')?768:448)):limit
     const image=web&&(reference===18||reference===27)?await atlas(items,height):sharp(tex).resize({height,withoutEnlargement:true})
     const result=await image.jpeg({quality:reference===9?(far?93:98):far?85:93,chromaSubsampling:'4:4:4'}).toBuffer({resolveWithObject:true})
     texels+=result.info.width*result.info.height
     const source=doc.images.push({bufferView:raw(result.data),mimeType:'image/jpeg',name:tex.split('.')[0]})-1
     images.set(m.texture,doc.textures.push({sampler:reference===15?1:0,source})-1)
    }
    paint.baseColorTexture={index:images.get(m.texture)}
   }
   if(m.em&&m.texture){
    material.emissiveFactor=scale.map(k=>Math.min(1,m.em*k*.625))
    material.emissiveTexture=paint.baseColorTexture
   }
   if(name==='Portrait'){
    paint.baseColorFactor=[.667,.666,.674,1]
    material.emissiveFactor=[.418,.406,.404]
   }
   if(name==='Lens'){material.alphaMode='BLEND';paint.baseColorFactor[3]=.035}
   if(name==='Amber')material.emissiveFactor=[.9,.327,.024]
   if(name==='Garnet')paint.baseColorFactor=[.264,.008,.023,1]
   if(name==='Gold'||name==='Metal')paint.roughnessFactor=.353
   if(name==='Hilt')paint.metallicFactor=.439
   if(name==='Wisteria')paint.roughnessFactor=.617
   const primitive={attributes:{},material:doc.materials.push(material)-1}
   const mesh={name,primitives:[primitive]},index=new Uint16Array(ni)
   assert(n<65535)
   const joints=new Uint8Array(n*4),weight=new Uint16Array(n*4),tint=new Uint8Array(n*4)
   let cur=0,cursor=0
   for(const g of items){
    // Preserve the source part boundaries for surface checks on the merged draw calls.
    sections[g.name]=[name,cursor,g.index.length,cur,g.n]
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
   if(m.texture){
    const uv=concat(2,g=>g.TEXCOORD_0)
    a.TEXCOORD_0=web&&uv.every(v=>v>=0&&v<=1)
     ?add(Uint16Array.from(uv,v=>Math.round(v*65535)),'VEC2',34962,false,true)
     :add(uv,'VEC2',34962)
   }
   a.COLOR_0=add(tint,'VEC4',34962,false,true)
   a.JOINTS_0=add(joints,'VEC4',34962)
   a.WEIGHTS_0=add(weight,'VEC4',34962,false,true)
   primitive.indices=add(index,'SCALAR',34963)
   const names=[...new Set(items.flatMap(o=>Object.keys(o.targets)))]
   if(names.length){
    const sources=names.map(k=>items.find(o=>o.targets[k]).name)
    mesh.extras={targetNames:names}
    mesh.weights=names.map((k,c)=>rig.anim[86].shapes[sources[c]][k])
    const deform=items.some(g=>Object.keys(g.normals).length)
    primitive.targets=names.map(k=>{
     const morph={POSITION:add(concat(3,g=>g.targets[k]),'VEC3',34962,true,undefined,true)}
     if(deform)morph.NORMAL=add(concat(3,g=>g.normals[k]),'VEC3',34962,false,undefined,true)
     return morph
    })
    animated.push({node:doc.nodes.length,names,sources})
   }
   doc.scenes[0].nodes.push(doc.nodes.length)
   doc.nodes.push({name,mesh:doc.meshes.push(mesh)-1,skin:0})
  }
  for(const [name,first,last] of rig.clips){
   const frames=Array.from({length:Math.max(2,1+last-first)},(_,i)=>rig.anim[Math.min(first+i,last)])
   const anim={name,samplers:[],channels:[]}
   const time=add(Float32Array.from(frames,(_,i)=>i/rig.fps),'SCALAR',undefined,true)
   const ends=add(new Float32Array([0,(last-first)/rig.fps]),'SCALAR',undefined,true)
   const times=new Map()
   const q=new Float32Array(4)
   function channel(node,path,type,values,grid=time){
    const width=values.length/doc.accessors[grid].count
    const constant=values.every((k,i)=>Math.abs(k-values[i%width])<1e-6)
    let data=constant?values.slice(0,2*width):values,input=constant?ends:grid
    // Share reduced time grids across tracks. Keep the sword, hands and their
    // ancestors at full precision, and keep the opening pose on its original key.
    if(web&&!constant&&(path==='weights'||path==='rotation'&&node>=11&&(node<14||node>19)&&node!==boneId('Lionheart'))){
     const tolerance=path==='weights'?.0002:.0001
     for(const step of [16,8,4,2]){
      const keys=frames.flatMap((_,i)=>!i||i===frames.length-1||i%step===0||first+i===86?[i]:[])
      if(!keys.every((b,j)=>{
       if(!j)return true
       const a=keys[j-1]
       for(let i=a+1;i<b;i++){
        const t=(i-a)/(b-a)
        if(path==='rotation')Quaternion.slerpFlat(q,0,values,a*4,values,b*4,t)
        for(let c=0;c<width;c++){
         const v=path==='rotation'?q[c]:values[a*width+c]*(1-t)+values[b*width+c]*t
         if(Math.abs(v-values[i*width+c])>tolerance)return false
        }
       }
       return true
      }))continue
      if(!times.has(step))times.set(step,add(Float32Array.from(keys,i=>i/rig.fps),'SCALAR',undefined,true))
      input=times.get(step)
      data=keys.flatMap(i=>values.slice(i*width,(i+1)*width))
      break
     }
    }
    const sampler=anim.samplers.push({input,output:add(new Float32Array(data),type),interpolation:'LINEAR'})-1
    anim.channels.push({sampler,target:{node,path}})
   }
   for(const [j,bone] of bones.entries()){
    let prev
    const q=frames.flatMap(f=>{
     const v=unit(f.pose[j].slice(3,7))
     if(prev&&v.reduce((s,x,i)=>s+x*prev[i],0)<0)for(let c=0;c<4;c++)v[c]*=-1
     return prev=v
    })
    channel(j,'rotation','VEC4',q)
    if(bone.name==='Lionheart'&&frames.some(f=>f.hiltHalf)){
     // Keep the extra translation keys while the point is planted.
     const at=frames.flatMap((f,i)=>f.hiltHalf?[i,i+.5]:[i])
     const grid=add(Float32Array.from(at,i=>i/rig.fps),'SCALAR',undefined,true)
     const xyz=frames.flatMap(f=>f.pose[j].slice(0,3).concat(f.hiltHalf||[]))
     channel(j,'translation','VEC3',xyz,grid)
    }else if(!bone.parent||bone.name==='Lionheart')channel(j,'translation','VEC3',frames.flatMap(f=>f.pose[j].slice(0,3)))
    if(bone.name==='Lionheart')channel(j,'scale','VEC3',frames.flatMap(f=>Array(3).fill(f.pose[j][7])))
   }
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
  assert.equal(images.size,web?7:10)
  assert.equal(doc.animations.length,rig.clips.length)
  const summary={file,vertices,triangles:tris,weapon,body:tris-weapon,primitives:batches.size,bodyPrimitives:batches.size-2,bytes:glb.length,maps:images.size,texels,bones:bones.length,actions:doc.animations.map(a=>a.name),errors:issues.numErrors,warnings:issues.numWarnings}

  console.log(file,vertices,'vertices',tris,'triangles',batches.size,'batches',glb.length,'bytes')
  if(issues.numErrors||issues.numWarnings)console.error(issues.messages.slice(0,6))
  assert.equal(issues.numErrors+issues.numWarnings,0)
  fs.writeFileSync(path.join(dest,file),glb,{flag:'wx'})
  if(check)assert(glb.equals(fs.readFileSync(path.join(main,file))),file+' differs from the rebuilt model')
  output[type]=summary
 }
 await pack('Fujino.glb','portrait')
 await pack('Fujino-Field.glb','field')
 await pack('Fujino-Web.glb','web')
 fs.mkdirSync(path.join(dest,'review'))
 fs.writeFileSync(path.join(dest,'review/ranges.json'),JSON.stringify(ranges)+'\n',{flag:'wx'})
 fs.writeFileSync(path.join(dest,'budget.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx'})
}
function unit(v){const norm=Math.hypot(...v);return v.map(x=>x/norm)}
