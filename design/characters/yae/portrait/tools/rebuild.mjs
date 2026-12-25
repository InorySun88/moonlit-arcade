// Yae · reuse #153's native Blender sampler, meshoptimizer and glTF packing pipeline.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {weave} from './weave.mjs'
import validator from 'gltf-validator'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import {Quaternion,Vector3} from 'three'
import {execFileSync} from 'node:child_process'

const here=path.dirname(fileURLToPath(import.meta.url)), main=path.resolve(here,'..')

const sampleOnly=process.argv[2]==='--sample',audit=process.argv[2]==='--audit',plates=process.argv[2]==='--plates'
const surfaces=process.argv[2]==='--surfaces'
const model=path.resolve(!surfaces && !sampleOnly && !audit && !plates && process.argv[2] || path.join(main,'Yae.blend'))
const dest=path.resolve(process.argv[sampleOnly?4:3] || path.join(main,'.qa',(audit?'audit-':surfaces?'surfaces-':plates?'plates-':'build-')+Date.now()))
const scratch=path.join(main,'.qa')+path.sep
assert(model===path.join(main,'Yae.blend')&&dest.startsWith(scratch))
if(sampleOnly)assert(fs.realpathSync(process.argv[3]).startsWith(scratch))
assert(!fs.existsSync(dest),'Use a new output directory')
fs.mkdirSync(scratch,{recursive:true})
assert(fs.realpathSync(path.dirname(dest))===path.join(main,'.qa'))
fs.mkdirSync(dest)
const tmp=fs.mkdtempDisposableSync(path.join(dest,'.yae-'))
try {
 const dir=sampleOnly?path.resolve(process.argv[3]):path.join(tmp.path,'native')
 if(!sampleOnly){
  assert(fs.statSync(model).isFile()&&model.endsWith('.blend'))
  if(surfaces)execFileSync(process.execPath,[path.join(main,'verify.mjs'),main,'',tmp.path],{stdio:'inherit'})
  else if(!plates&&!audit)fs.mkdirSync(dir)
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
  const logFile=path.join(dest,'build.log')
  const log=fs.openSync(logFile,'wx')
  const script=path.join(here,audit?'contact.py':surfaces?'surfaces.py':plates?'plates.py':'sample.py')
  const output=surfaces?tmp.path:audit?path.join(dest,'contacts.json'):plates?path.join(dest,'frames'):dir
  console.log('Blender log',logFile)
  try {
   execFileSync(process.env.BLENDER||(process.platform==='darwin'?'/Applications/Blender.app/Contents/MacOS/Blender':'blender'),
    ['--background','--factory-startup','--disable-autoexec','--threads','4','--python-exit-code','1',
     model,'--python-expr',
     "import bpy, os; assert bpy.app.background and bpy.context.scene.name=='Yae • Evening Bell | Portrait' and bpy.utils.user_resource('CONFIG')==os.environ['BLENDER_USER_CONFIG']; print('Yae',os.getpid(),bpy.app.version_string,bpy.data.filepath,bpy.app.tempdir,flush=True)",
     '--python',script,'--',output],{env,stdio:['ignore',log,log]})
  } finally {fs.closeSync(log)}
 }
 if(surfaces){
  fs.renameSync(path.join(tmp.path,'surfaces.json'),path.join(dest,'surfaces.json'))
 }else if(plates){
  const frames=path.join(dest,'frames')
  execFileSync(process.execPath,[path.join(here,'plates.mjs'),frames],{stdio:'inherit'})
  fs.renameSync(path.join(frames,'review'),path.join(dest,'review'))
 }else if(audit){
  const {frames,pairs}=JSON.parse(fs.readFileSync(path.join(dest,'contacts.json')))
  console.log('Checked',frames,'frames,',Object.keys(pairs).length,'pairs.')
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

 // Collapsing twisted fibres independently leaves floating chips. Follow the
 // mean centre of each group of three strands, keeping its skin and Line key.
 function cord(name,p,n){
  const belt=name==='Obijime | Coral twists',pin=name==='Ginkgo | Braided knot'
  const edge=name==='Silk | Gilt edging',laces=name==='Stays | Laces'
  if(!belt&&!pin&&!edge&&!laces&&!name.endsWith('Obijime | Knot'))return
  const section=edge?[[140,24,1.49],[140,24,1.49]]:laces?Array(14).fill([20,2,1.92]):belt?[[378,34,6.45],[378,34,6.45],[378,34,5.89]]
   :pin?[[156,13,2.69],[105,6,2.37],[156,13,2.69],[105,6,2.37]]
   :[[122,14,5.3],[120,6,3.65],[122,14,5.3],[120,6,3.65],[69,4,5.43],[69,4,5.43]]
  const strands=edge||laces?1:pin?3:2,sides=belt?4:3
  const q=strands!==2?p:attr(base.meshes.find(m=>m.name===(belt?'Obijime | Oxblood twists':name+' twist')).primitives[0].attributes.POSITION)
  const up=belt?new Vector3(0,1,0):new Vector3(0,0,1)
  const index=[]
  let first=0
  for(const [rings,steps,mm] of section){
   const size=steps+(belt?0:1)
   const slot=k=>first+7*Math.round(k*(rings-(belt?0:1))/steps)
   const path=Array.from({length:size},(_,k)=>{
    const a=slot(k),b=pin?a+14*rings:a-first/2,mid=new Vector3()
    for(const [src,start] of strands===1?[[p,a]]:[[p,a],[p,a+7*rings],[q,b]])
     for(let j=0;j<7;j++)mid.add(new Vector3().fromArray(src,3*(j+start)))
    mid.multiplyScalar(strands===1?1/7:1/21)
    if(belt||edge)mid.addScaledVector(new Vector3(mid.x,0,mid.z).normalize(),belt?.00121:.00128)
    return mid
   })
   for(let k=0;k<size;k++){
    const next=(k+1)%size,prev=(k+size-1)%size
    const t=new Vector3().subVectors(path[belt||k+1<size?next:k],path[belt||k?prev:0]).normalize()
    const v=new Vector3().crossVectors(t,up).normalize(),u=new Vector3().crossVectors(v,t)
    for(let s=0;s<sides;s++){
     const a=slot(k),b=slot(next),r=(s+1)%sides,angle=2*Math.PI*s/sides
     const normal=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
     normal.toArray(n,3*(a+s))
     path[k].clone().addScaledVector(normal,mm*.001).toArray(p,3*(a+s))
     if(k<steps)index.push(a+s,a+r,b+r,a+s,b+r,b+s)
    }
   }
   first+=rings*7*strands
  }
  assert.equal(first*3,p.length,name)
  return new Uint32Array(index)
 }
 // A chord through two points on the curved inner palm can enter the stave.
 // Fit only the affected vertices of the closed-hand corrective to the tangent.
 function fitGrip(index,p,closed,keys,targets){
  const R=.02065
  for(const s of [-1,1]){
   const delta=targets[keys.indexOf(s>0?'Grip.L':'Grip.R')]
   const head=bones[boneId(s>0?'left_hand':'right_hand')].head
   const cx=head[0]-s*.0385,cy=head[1]-.0605
   for(let k=0;k<index.length;k++){
    const i=3*index[k],j=3*index[k%3===2?k-2:k+1]
    if(s*p[i]<0||s*p[j]<0||p[i+1]>.91||p[j+1]>.91)continue
    const u=closed[j]-closed[i],v=closed[j+1]-closed[i+1]
    const t=Math.min(1,Math.max(0,((cx-closed[i])*u+(cy-closed[i+1])*v)/(u*u+v*v+1e-15)))
    const x=closed[i]+t*u-cx,y=closed[i+1]+t*v-cy,r=Math.hypot(x,y)
    if(r>=R)continue
    assert(r>R-.0016,'Insufficient palm resolution')
    for(const a of [i,j]){
     closed[a]+=x*(R/r-1)
     closed[a+1]+=y*(R/r-1)
     delta[a]=closed[a]-p[a]
     delta[a+1]=closed[a+1]-p[a+1]
    }
   }
  }
 }
 const mat=id=>rig.materials[Object.keys(rig.materials).find(name=>Number(name.slice(0,2))===id)]
 const labels=new Map(Object.keys(rig.materials).map(k=>[+k.slice(0,2),k.split(' | ')[1]]))
 function batch(name,id,web,moving){
  assert(labels.has(id),name)
  // A matte finish keeps the dark cavity from mirroring the floor at grazing angles.
  if(/^Bell . Bell(Back|Reveal)$/.test(name))id=2
  if(web){
   if([5,6,16,24,25].includes(id))id=moving?6:5
   if(id===4)id=5
   if(/Brassard . Brocade|Ribbon band|Ankle belt/.test(name))id=13
   if(/^(Train . (Evening|Cochineal|Back|Red damask)|Flounce . (Alabaster|Scarlet)|Sleeve . (Plum|Lining))$/.test(name))id=23
   if(id===22)id=10
   if(id===18||id===20)id=21
  }
  return [labels.get(id),id]
 }
 // The budget follows silhouettes and articulation. Values are target triangles per part.
 const webBudget=[
  [/^Skin /,7036],[/^Face /,2900],[/^Eyes .*Glints/,56],[/^Eyes .*Lashes/,152],[/^Eyes /,78],
  [/^Ear .*Helix/,86],[/^Ear /,0],[/^Earring .*Openwork/,98],[/^Earring .*Garnet/,34],[/^Earring /,46],
  [/^Hand .*Fingers/,66],[/^Hand /,21],
  [/^Crown .*Roots/,282],[/^Crown .*Occipital/,1000],[/^Crown .*Waterfall/,378],[/^Crown /,195],
  [/^Fringe .*Sweep/,418],[/^Fringe .*Part/,180],[/^Fringe .*Pencilled/,352],[/^Fringe /,0],
  [/^Temple .*Nape/,148],[/^Temple /,435],[/^Veil .*Light threads/,136],[/^Veil /,0],
  [/^Plait .*Strand/,416],[/^Plait .*Nape/,290],[/^Plait /,0],[/^Braid .*Shoulder/,388],[/^Braid /,148],
  [/^Ribbon .*Gold/,0],[/^Ribbon /,135],[/^Ginkgo .*leaves/,344],[/^Ginkgo .*knot/,288],
  [/^Ginkgo .*Twin/,52],[/^Ginkgo .*Bead/,35],[/^Ginkgo /,0],
  [/^Bell .*Anvil/,254],[/^Bell .*Clapper/,166],[/^Bell .*Chasing/,0],[/^Bell .*Walnut/,64],
  [/^Bell .*Ginkgo/,124],[/^Bell .*Turning/,0],[/^Bell .*Veins/,0],[/^Bell .*Links/,46],
  [/^Bell .*BellWindow/,263],[/^Bell .*BellReveal/,114],[/^Bell .*(TapCap|Crown|Socket)/,187],[/^Bell .*Pivot/,18],[/^Bell /,36],
  [/^(left|right) . (Smoke silk)/,678],[/Thigh/,272],[/Cordovan/,618],[/Outsole/,161],
  [/Stacked heel/,78],[/Heel tip/,66],[/Heel band|Buckles|Boot stars|Garter pins/,32],[/Gilded flutes|Garter tracery/,0],
  [/Metal welt/,70],[/Ribbon band|Ankle belt/,72],[/Stocking strap|Roll-over|Welt/,32],[/^(left|right) /,0],
  [/^Brassard .*Tracery/,0],[/^Brassard .*Brocade/,102],[/^Brassard /,40],
  [/^Train .*(Ginkgo|Vines)/,0],[/^Train .*Evening/,844],[/^Train .*Cochineal/,507],
  [/^Train .*Back$/,317],[/^Train .*Red damask/,242],[/^Train .*Ivory/,151],[/^Train .*Bound/,62],[/^Train /,0],
  [/^Silk .*Ivory wrap/,596],[/^Silk .*Crossed/,271],[/^Silk .*Gilt edging/,288],[/^Silk .*Edge/,64],[/^Silk /,0],
  [/^Stays .*Damascene/,373],[/^Stays .*Raised/,0],[/^Stays .*Laces/,252],[/^Stays /,31],
  [/^Lining /,52],[/^Sash .*Folded/,229],[/^Sash /,0],
  [/^Pleats .*Damask/,583],[/^Pleats .*Petticoat/,372],[/^Pleats .*Return/,92],[/^Pleats /,0],
  [/^Flounce .*Alabaster/,323],[/^Flounce .*Scarlet/,242],[/^Flounce .*Ruffled/,153],[/^Flounce /,0],
  [/^Sleeve .*Plum/,987],[/^Sleeve .*Lining/,450],[/^Sleeve .*Cinnabar/,194],[/^Sleeve .*Ginkgo/,0],
  [/^Sleeve .*(Vines|Facing)/,0],[/^Sleeve .*(Selvedge|Top fold)/,79],[/^Sleeve /,0],
  [/^Obijime .*Coral/,816],[/^Obijime .*Oxblood/,0],[/^Obijime .*Knot$/,227],[/^Obijime .*Ginkgo clasp/,143],[/^Obijime .*Beads/,66],
  [/^Obijime .*Clasps/,48],[/^Obijime /,0],[/^Reverse .*Knot$/,113],[/^Reverse .*Ginkgo clasp/,74],[/^Reverse .*Beads/,49],
  [/Threads/,0],[/Finial/,61],[/Cinnabar/,88],[/^Reverse /,0]]
 // Retain the characteristic face, open fingers and engraved ginkgo rays at close range.
 const fraction=[
  [/^Face /,.449],[/^Eyes /,.82],[/^Skin /,1],[/^Hand /,.76],
  [/^Ear /,.258],[/^Temple /,.375],[/^Crown /,.116],[/^Veil /,.393],[/^Fringe /,.251],
  [/^Plait .*Twist|^Plait .*wisps/,.437],[/^Plait /,.248],[/^Braid /,.219],[/^Ribbon /,.268],
  [/^Bell . (Bell|.*Inner|.*Outer|.*Collar|.*Frieze)/,1],[/^Bell . (TapCap|Crown|.*Anvil)/,.815],
  [/^Bell .*Walnut/,.079],[/^Bell /,.308],[/^Ginkgo|^Earring/,.386],
  [/^Silk /,.284],[/^Sleeve /,.312],[/^Flounce /,.227],
  [/^Train .*Ginkgo|^Train .*Goldwork|^Train .*Vines/,.407],[/^Train /,.191],
  [/^Pleats /,.274],[/Thigh|Smoke silk|Cordovan/,.256],
  [/^Obijime|^Reverse|^Near silk|^Far silk/,.237],[/.*/,.218]]
 const ranges={}
 const output={master:{objects:Object.keys(rig.items).length,faces:rig.cage,quads:rig.quads,
                       triangles:rig.subdiv,samples:Object.keys(rig.anim).length,fps:rig.fps,takes:rig.clips}}
 async function pack(file,type){
  const web=type==='web'
  const atlas=web?await weave():null
  const doc={asset:{version:'2.0',generator:'Blender 5.2.2 / Yae · Moonlit Arcade'},scene:0,scenes:[{name:'Yae',nodes:[0]}],nodes:[],skins:[],accessors:[],buffers:[],bufferViews:[],materials:[],meshes:[],animations:[],images:[],textures:[],samplers:[{wrapS:33071,wrapT:33071},{wrapS:33648,wrapT:33648}]}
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
    assert(n===3)
    const ids=[],values=[]
    for(let k=0;k<arr.length;k+=3)if(arr[k]||arr[k+1]||arr[k+2]){
     ids.push(k/3)
     values.push(arr[k],arr[k+1],arr[k+2])
    }
    if(!ids.length){ids.push(0);values.push(0,0,0)}
    if(ids.length*14+192<arr.byteLength)attr.sparse={count:ids.length,indices:{componentType:count<65536?5123:5125,bufferView:raw((count<65536?Uint16Array:Uint32Array).from(ids))},values:{bufferView:raw(Float32Array.from(values))}}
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
   const at=rig.anim[1].pose[i],node={name,translation:at.slice(0,3),rotation:unit(at.slice(3,7))}
   if(children.length)node.children=children
   doc.nodes.push(node)
  }
  const inv=bones.flatMap(b=>[1,0,0,0,0,1,0,0,0,0,1,0,...b.head.map(x=>-x),1])
  doc.skins.push({name:'Yae',skeleton:0,joints:bones.map((_,i)=>i),inverseBindMatrices:add(new Float32Array(inv),'MAT4')})
  for(const mesh of base.meshes.toSorted((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
   const name=mesh.name,p=mesh.primitives[0],id=+rig.items[name].slice(0,2)
   assert.equal(mesh.primitives.length,1)
   const [bin,reference]=batch(name,id,web,p.targets?.length)
   const limit=(web?webBudget:fraction).find(([re])=>re.test(name))
   assert(limit,name)
   const f=web?(/^Bell . (Bell(Back|Shell)|.*(Collar|Inner|Outer|Frieze))/.test(name)?1:limit[1]/rig.control[name]):limit[1]
   if(!f)continue
   const data=Object.fromEntries(Object.entries(p.attributes).map(([k,i])=>[k,attr(i)]))
   if(web&&id===13){
    assert(data.TEXCOORD_1,name)
    data.TEXCOORD_0=data.TEXCOORD_1
   }
   delete data.TEXCOORD_1
   if(!mat(reference).texture)delete data.TEXCOORD_0
   if(web&&data.TEXCOORD_0)data.TEXCOORD_0=atlas.remap(name,data.TEXCOORD_0)
   const {POSITION:pos,NORMAL:norm,TEXCOORD_0:uv}=data
   const woven=web&&cord(name,pos,norm)
   let index=woven||attr(p.indices).slice()
   const count=pos.length/3

   const keys=mesh.extras?.targetNames||[]
   // Blender may emit a few nanometres of roundoff on stationary shape keys.
   const targets=keys.map((key,k)=>attr(p.targets[k].POSITION).map(v=>Math.abs(v)<1e-7?0:v))
   const face=id===1,skin=name.startsWith('Skin |'),bell=name.startsWith('Bell |')
   // Left/right correctives operate on disjoint vertices. Pair them only for
   // meshoptimizer's error metric, keeping the actual targets independent.
   const metric=new Map()
   keys.forEach((name,k)=>{
    const key=name.replace(/[.][LR]$/,'')
    const prev=metric.get(key)
    metric.set(key,prev?targets[k].map((v,i)=>v+prev[i]):targets[k])
   })
   const deltas=[...metric.values()]
   const stride=6+deltas.length*3,feat=new Float32Array(count*stride),lock=new Uint8Array(count)
   assert(stride<=32,name)
   for(let i=0;i<count;i++){
    const k=i*stride, x=Math.abs(pos[i*3]),y=pos[i*3+1],z=pos[i*3+2]
    for(let j=0;j<3;j++)feat[k+j]=norm[i*3+j]
    if(uv)for(let j=0;j<2;j++)feat[k+3+j]=uv[i*2+j]
    for(let j=i*4;j<i*4+4;j++)feat[k+5]+=data.WEIGHTS_0[j]*(jointTable[data.JOINTS_0[j]]%7)
    deltas.forEach((a,j)=>feat.set(a.subarray(i*3,i*3+3),k+6+3*j))
    if(!web&&face&&z>.05&&((x<.0021&&y<1.638)||(x<.059&&y>1.595&&y<1.622&&x>.009)||(x<.021&&Math.abs(y-1.566)<.009)))lock[i]=1
    if(bell&&(y<.001||y>1.183&&(!web||name.endsWith('TapCap'))))lock[i]=1
    if(web&&skin&&pos[i*3]<0&&Math.abs(x-.132)<.0062&&Math.abs(y-1.349)<.0085&&z>-.0207&&z<.0203)lock[i]=1
    if(!web&&skin&&(y<.956||Math.abs(y-1.148)<.023))lock[i]=1
    if(!web&&y<.001&&/(Outsole|Heel tip)/.test(name))lock[i]=1
   }
   if(f<1&&!woven){
    const target=3*Math.max(12,Math.round(rig.control[name]*f))
    const tex=face?(web?.063:.17):bell?.049:.015
    const w=face?.022:.0052,joint=skin?.164:.019,shape=skin?4.67:face?2:.164
    const flags=face?[]:skin?(web?['RegularizeLight']:['RegularizeLight','LockBorder']):['Permissive']
    const weights=[w,w,w,tex,tex,joint,...deltas.flatMap(()=>Array(3).fill(shape))]
    // Reduce in the most curved hand pose, preserving the open pose as a feature.
    const pose=web&&(skin?metric.get('Grip'):/^Train . (Back|Red damask)$/.test(name)&&metric.get('Ease'))
    const closed=pose?pos.map((v,i)=>v+pose[i]):pos
    ;[index]=reduce.simplifyWithAttributes(index,closed,3,feat,stride,weights,lock,
       Math.min(target,index.length),web?.21:.041,flags)
    if(web&&skin)fitGrip(index,pos,closed,keys,targets)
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
   const geo={name,id,index,n,color:mat(reference===13?13:id).color.map((v,c)=>v*rig.ranges[name][c])}
   for(const key of Object.keys(data))geo[key]=compact(data[key],key==='TEXCOORD_0'?2:key==='POSITION'||key==='NORMAL'?3:4)

   // Reserve clearances where long edges can cut across bends after reduction.
   if(web){
    const p=geo.POSITION
    for(let i=0;i<p.length;i+=3){
     const x=p[i],y=p[i+1],z=p[i+2]
     if(name==='Obijime | Knot')p[i]-=.0032*Math.max(0,Math.min(1,(x-.075)/.036))
     if(name.endsWith(' | Thigh')){
      // Taper only the end hidden inside the petticoat.
      const shrink=.255*Math.max(0,Math.min(1,(y-.881)/.072))
      p[i]-=shrink*(x-Math.sign(x)*.0815)
      p[i+2]-=shrink*z
     }
     if(name==='Plait | Nape bridge'||name==='Braid | Shoulder sweep'){
      const lift=Math.max(0,1-Math.abs(y-1.472)/.088)
      p[i]+=.0057*lift
      p[i+1]+=.0087*lift
     }
    }
   }
   // Normalise tiny triangles and authored split normals after compaction.
   for(let j=0;j<n*3;j+=3){
    const a=geo.NORMAL,l=Math.hypot(a[j],a[j+1],a[j+2])
    if(l<1e-6)a.set([0,1,0],j)
    else for(let c=j;c<j+3;c++)a[c]/=l
   }
   geo.targets=Object.fromEntries(keys.map((key,k)=>[key,compact(targets[k],3)]))
   geo.normals=Object.fromEntries(keys.flatMap((key,k)=>{
    const normal=p.targets[k].NORMAL
    if(normal===undefined)return []
    const values=compact(attr(normal),3)
    for(let j=0;j<values.length;j+=3)if(Math.hypot(values[j],values[j+1],values[j+2])<.003)values.fill(0,j,j+3)
    return [[key,values]]
   }))
   if(!batches.has(bin))batches.set(bin,{reference,items:[]})
   batches.get(bin).items.push(geo)
   vertices+=n;tris+=index.length/3
   if(bell)weapon+=index.length/3

  }


  for(const [name,{reference,items}] of batches){
   const m=mat(reference),n=items.reduce((s,g)=>s+g.n,0),ni=items.reduce((s,g)=>s+g.index.length,0)
   // A shared boost keeps bright glints neutral when more than one area uses an atlas.
   const boost=({7:1.19,8:1.145,23:1.145,15:1.31})[reference]??1
   const scale=m.color.map((_,i)=>m.texture?boost:Math.min(1,Math.max(...items.map(g=>g.color[i]))))
   const paint={baseColorFactor:[...scale.map(v=>Math.min(v,1)),m.alpha],roughnessFactor:reference===2?.815:m.rough,metallicFactor:m.metal}
   // MSAA can mix a back face into the silhouette of a bent shoulder.
   const material={name,doubleSided:name!=='Complexion'&&name!=='Freckles'&&!(web&&reference===23),pbrMetallicRoughness:paint}
   if(m.texture){
    if(!images.has(m.texture)){
     const tex=m.texture
     const limit=web?({1:864,7:896})[reference]||1024
      :reference===1?1560:reference===7?1296:1536
     const image=sharp(atlas?.images.get(tex)??tex).resize({height:limit,withoutEnlargement:true}).removeAlpha()
     if(reference===7)image.modulate({saturation:.769})
     // Return excess linear tint to the texture before storing bounded vertex colours.
     image.linear(boost**(1/2.2),0)
     const result=await image.jpeg({quality:web?(reference===1?94:88):reference===1?99:96,chromaSubsampling:'4:4:4'}).toBuffer({resolveWithObject:true})
     texels+=result.info.width*result.info.height
     const source=doc.images.push({bufferView:raw(result.data),mimeType:'image/jpeg',name:tex.split('.')[0]})-1
     images.set(m.texture,doc.textures.push({sampler:reference===7?1:0,source})-1)
    }
    paint.baseColorTexture={index:images.get(m.texture)}
   }
   if(m.em&&m.texture){
    material.emissiveFactor=scale.map(k=>Math.min(1,m.em*k*.625))
    material.emissiveTexture=paint.baseColorTexture
   }
   if(name==='Freckles'){
    paint.baseColorFactor=[.749,.751,.769,1]
    material.emissiveFactor=[.319,.315,.292]
   }
   if(name==='Catchlight')material.emissiveFactor=[1,.908,.764]
   const primitive={attributes:{},material:doc.materials.push(material)-1}
   const mesh={name,primitives:[primitive]},index=n<65535?new Uint16Array(ni):new Uint32Array(ni)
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
      tint[p+s]=s===3?255:Math.min(255,Math.round(255*(g.color[s]/(scale[s]))*g.COLOR_0[k+s]/65535))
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
    a.TEXCOORD_0=web&&uv.every(t=>t>=0&&t<=1)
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
    mesh.weights=names.map((k,c)=>rig.anim[1].shapes[sources[c]][k])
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
    // Share reduced time grids across tracks. Keep the hammer, hands, legs and their
    // ancestors at full precision, and preserve the tapping poses.
    if(web&&!constant&&(path==='weights'||path==='rotation'&&(node===12||node===13||node>=20&&node<32||node===33))){
     const tolerance=path==='weights'?.0002:.0001
     for(const step of [16,8,4,2]){
      const keys=frames.flatMap((_,i)=>!i||i===frames.length-1||i%step===0||(name==='TwoKnocks'&&[24,38,51,124,132].includes(i))?[i]:[])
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
    if(!bone.parent||['pelvis','EveningBell','braid','tassels','left_pleat','right_pleat','left_arm','right_arm','left_deltoid','right_deltoid'].includes(bone.name))channel(j,'translation','VEC3',frames.flatMap(f=>f.pose[j].slice(0,3)))
    if(bone.name==='EveningBell')channel(j,'scale','VEC3',frames.flatMap(f=>Array(3).fill(f.pose[j][7])))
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
  assert.equal(images.size,7)
  assert.equal(doc.animations.length,rig.clips.length)
  const summary={file,vertices,triangles:tris,weapon,body:tris-weapon,primitives:batches.size,bytes:glb.length,maps:images.size,texels,bones:bones.length,actions:doc.animations.map(a=>a.name),errors:issues.numErrors,warnings:issues.numWarnings}

  console.log(file,vertices,'vertices',tris,'triangles',batches.size,'batches',glb.length,'bytes')
  if(issues.numErrors||issues.numWarnings)console.error(issues.messages.slice(0,6))
  assert.equal(issues.numErrors+issues.numWarnings,0)
  fs.writeFileSync(path.join(dest,file),glb,{flag:'wx'})
  output[type]=summary
 }
 await pack('Yae.glb','portrait')
 await pack('Yae-Web.glb','web')
 fs.mkdirSync(path.join(dest,'review'))
 fs.writeFileSync(path.join(dest,'review/ranges.json'),JSON.stringify(ranges)+'\n',{flag:'wx'})
 fs.writeFileSync(path.join(dest,'budget.json'),JSON.stringify(output,null,2)+'\n',{flag:'wx'})
}
function unit(v){const norm=Math.hypot(...v);return v.map(x=>x/norm)}
