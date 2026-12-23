// Yae · reuse #153's native Blender sampler, meshoptimizer and glTF packing pipeline.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import sharp from 'sharp'
import {weave} from './weave.mjs'
import {armContour,repeatedEdge} from './geometry.mjs'
import validator from 'gltf-validator'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'
import {Quaternion,Vector3,Matrix4,Line3} from 'three'
import {execFileSync} from 'node:child_process'

const here=path.dirname(fileURLToPath(import.meta.url)), main=path.resolve(here,'..')

const film=process.argv[2]==='--film',plates=film||process.argv[2]==='--plates'
const sampleOnly=process.argv[2]==='--sample',audit=process.argv[2]==='--audit'
const surfaces=process.argv[2]==='--surfaces'
const model=path.resolve(!surfaces && !sampleOnly && !audit && !plates && process.argv[2] || path.join(main,'Yae.blend'))
const dest=path.resolve(process.argv[sampleOnly?4:3] || path.join(main,'.qa',(audit?'audit-':surfaces?'surfaces-':film?'film-':plates?'plates-':'build-')+Date.now()))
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
 const framesDir=path.join(dest,'frames')
 let plan
 if(film){
  const {timeline}=await import('./reel.mjs')
  const {master:{takes}}=JSON.parse(fs.readFileSync(path.join(main,'budget.json')))
  plan=timeline(takes,60)
  fs.writeFileSync(path.join(dest,'timeline.json'),JSON.stringify(plan))
 }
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
  const script=path.join(here,audit?'contact.py':surfaces?'surfaces.py':film?'studio.py':plates?'plates.py':'sample.py')
  const output=surfaces?tmp.path:audit?path.join(dest,'contacts.json'):plates?framesDir:dir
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
 }else if(film){
  const {encode}=await import('./reel.mjs')
  const source=(_,i)=>path.join(framesDir,String(i).padStart(4,'0')+'.png')
  await encode(plan,'CYCLES',source,path.join(dest,'Yae-Cycles.mp4'))
 }else if(plates){
  execFileSync(process.execPath,[path.join(here,'plates.mjs'),framesDir],{stdio:'inherit'})
  fs.renameSync(path.join(framesDir,'review'),path.join(dest,'review'))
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
 // A constant offset in one clip can still differ from bind pose. Retain
 // the track in every clip so switching out of Quiet also restores it.
 const translated=bones.map((bone,j)=>!bone.parent||Object.values(rig.anim).some(f=>
  f.pose[j].slice(0,3).some((x,k)=>Math.abs(x-rig.anim[1].pose[j][k])>=1e-6)))
 const boneId=n=>bones.findIndex(b=>b.name===n)
 const jointTable=base.skins[0].joints.map(i=>boneId(base.nodes[i].name))
 assert(jointTable.every(id=>id>=0)&&new Set(jointTable).size===bones.length)

 // Sample the original face rings in order. Keeping the complete strip into the
 // mouth prevents a collapsed lip edge from crossing a closing smile.
 function faceGrid(p){
  const first=236*253
  assert.equal(p.length/3,first+31*11)
  const faces=[],rings=[]
  const rows=(ids,steps)=>{
   const half=steps.concat([43,52,63,76,90,104])
   const cols=[0,...half.map(u=>118-u).reverse(),118,...half.map(u=>118+u),236]
   for(const row of ids)rings.push({row,cols})
  }
  const cap=[6,12,19,26,33]
  rows([0,6,14,22,30],cap)
  rows([36,42,47,51,53,54,57,62,68,75],[2,4,6,8,10,12,14,16,20,25,30,36])
  rows([83,91,96,100,104,109,116,122],[2,4,6,9,14,20,27,34])
  rows([130,136,141,147,154,161,168,173,177,182,188,194],[3,6,8,10,13,16,19,22,25,28,31,34,38])
  rows([201,211,224,236,245,250,252],cap)
  for(let k=1;k<rings.length;k++){
   const {row,cols:l}=rings[k-1],{row:next,cols:h}=rings[k]
   let i=0,j=0
   while(i+1<l.length||j+1<h.length){
    const a=row*236+l[i]%236,b=next*236+h[j]%236
    const lower=l[i]+l[i+1],upper=h[j]+h[j+1]
    const col=Math.min(l[i],h[j])
    const skip=row===53&&col>=102&&col<134
    if(j+1===h.length||lower<upper||lower===upper&&lower<236){
     const c=row*236+l[++i]%236
     if(!skip)faces.push(a,c,b)
    }else{
     const c=next*236+h[++j]%236
     if(!skip)faces.push(a,c,b)
    }
   }
  }
  const lip=(r,i)=>r===-1?53*236+i+102:r===11?54*236+i+102:first+31*r+i-1
  const layers=[-1,1,3,5,7,9,11]
  for(let k=1;k<layers.length;k++){
   const u=layers[k-1],v=layers[k]
   for(let i=2;i<30;i+=2)faces.push(lip(u,i),lip(u,i+2),lip(v,i),lip(u,i+2),lip(v,i+2),lip(v,i))
   for(const i of [2,30]){
    const x=i===2?0:32
    const a=lip(u,i),b=lip(v,i),c=lip(k<=3?-1:11,x)
    faces.push(...(x?[c,b,a]:[c,a,b]))
    if(k===3)faces.push(...(x?[c,lip(11,x),b]:[c,b,lip(11,x)]))
   }
  }
  return new Uint32Array(faces)
 }
 function legRings(name,p,web){
  // Keep complete rings at the knee and beneath both edges of the garter.
  // End the web stocking two rings inside the band to hide its polygonal rim.
  const upper=name.endsWith(' | Thigh'),width=upper?68:74
  const last=upper?29:65
  const rows=web?(upper?[0,4,8,12,16,19,24,29]:
   [0,5,9,12,15,17,18,19,20,21,22,23,24,26,28,31,37,46,55,63]):spaced(last,last)
  const sides=web?(upper?16:19):width,faces=[]
  assert.equal(p.length/3,upper?8024:19388,name)
  for(let j=1;j<rows.length;j++)for(let k=0;k<sides;k++){
   const a=Math.round(k*width/sides),b=Math.round((k+1)*width/sides)%width
   const l=width*rows[j-1],h=width*rows[j]
   faces.push(l+a,l+b,h+b,l+a,h+b,h+a)
  }
  return new Uint32Array(faces)
 }
 // Reduce paired cloth panels on the same rows and columns. Independent edge
 // collapses let the facing show through the outer fabric on deep folds.
 function panelGrid(name,uv,columns,rows,horizontal,vertical,flip,swap=false){
  const x=Number(swap),y=1-x
  let lo=Infinity,hi=-Infinity
  for(let i=y;i<uv.length;i+=2){
   lo=Math.min(lo,uv[i])
   hi=Math.max(hi,uv[i])
  }
  const sleeve=name==='Sleeve | Plum'||name==='Sleeve | Lining'
  const grid=new Map(vertical.map(v=>[v,[]]))
  for(let i=0;i<uv.length/2;i++){
   const r=Math.round(rows*(uv[2*i+y]-lo)/(hi-lo))
   grid.get(r)?.push(i)
  }
  const faces=[]
  let last
  for(const line of grid.values()){
   const delta=(a,b)=>uv[2*a+x]-uv[2*b+x]
   line.sort(delta)
   // Split normals at a crease can create two GLB vertices for one pattern point.
   const row=line.filter((i,k)=>!k||delta(i,line[k-1])>1e-5)
   assert.equal(row.length,columns+1,name)
   if(last)for(let j=1;j<horizontal.length;j++){
    const a=horizontal[j-1],b=horizontal[j]
    // Follow the twist of the hanging cuff. Both layers use matching diagonals.
    if(sleeve&&(horizontal===webCuff?[0,14,27,159,173,190,215].includes(a):a>=204))faces.push(last[a],last[b],row[a],last[b],row[b],row[a])
    else faces.push(last[a],last[b],row[b],last[a],row[b],row[a])
   }
   last=row
  }
  if(flip)faces.reverse()
  return new Uint32Array(faces)
 }
 function spaced(end,count){
  return Array.from({length:count+1},(_,i)=>Math.round(end*i/count))
 }
 // Share cuff samples on both sides of the red lining, including its turned edge.
 // All three layers, including the return, must share the same columns.
 const webCuff=[0,14,27,41,53,57,61,65,69,73,78,82,92,102,115,129,142,159,173,190,206,215,224]
 // The brocade and turned gold lining meet on two 32-sided rings.
 const bandRims=[new Map(),new Map()]
 // Preserve full cross sections on individual strands, wirework and embroidery.
 // On thin tubes an edge collapse can join opposite walls into a single edge.
 function ringSections(source,f,name){
  const faces=[]
  let first=0
  for(let i=0;i<source.length;){
   const a=source[i],b=source[i+5],width=Math.abs(a-b),flip=a>b
   assert(Math.min(a,b)===first&&width>=3,name+' at '+i)
   const cols=source[i+(width-1)*6+1]===a?width:width-1
   let rows=0,end
   while(source[i+(flip?5:0)]===first+rows*width){
    end=source[i+(flip?0:5)]
    rows++
    i+=cols*6
    assert(end===first||end===first+rows*width,name)
    if(end===first)break
   }
   const height=rows+Number(end!==first)
   const ratio=Math.sqrt(f)
   const nx=Math.min(cols,Math.max(4,Math.round(cols*ratio)))
   const ny=cols<width?rows:Math.min(rows,Math.max(height===rows?7:3,Math.round(rows*ratio)))
   const across=spaced(cols,nx),along=spaced(rows,ny)
   const at=(u,v)=>first+(u%width)+(v%height)*width
   for(let j=1;j<=ny;j++)for(let k=1;k<=nx;k++){
    const a=at(across[k-1],along[j-1]),b=at(across[k],along[j-1])
    const c=at(across[k],along[j]),d=at(across[k-1],along[j])
    if(flip)faces.push(d,c,b,d,b,a)
    else faces.push(a,b,c,a,c,d)
   }
   first+=width*height
  }
  return new Uint32Array(faces)
 }
 function topology(name,p,n,uv,web){
  if(!web&&name==='Train | Ivory ruffle')return panelGrid(name,uv,62,254,spaced(62,14),spaced(254,92),false)
  const cuff=web?webCuff:spaced(224,112)
  if(web&&name==='Bell | Walnut'){
   // Keep the entire grip round. Long irregular diagonals can cut several
   // millimetres into the wood between fingers even with perfect tracking.
   assert.equal(p.length,3*143*101)
   const [x,,z]=bones[boneId('EveningBell')].head,r=p[2]-z
   const sides=31,top=142*101,index=[]
   for(let i=0;i<sides;i++){
    const a=2*Math.PI*i/sides,s=Math.sin(a),c=Math.cos(a),j=(i+1)%sides
    for(const k of [i,top+i]){
     p[3*k]=x+r*s
     p[3*k+2]=z+r*c
     n.set([s,0,c],3*k)
     uv.set([.5+.5*s,k<top?1:1-3.46],2*k)
    }
    index.push(i,j,top+j,i,top+j,top+i)
   }
   return Uint32Array.from(index)
  }
  if(name==='Bell | Clapper'){
   // Follow complete lathe rings and close both ends under the suspension links.
   const rows=web?[0,5,9,13,18,24,30,34,37,46]:spaced(46,46)
   const sides=web?12:28,index=[]
   assert.equal(p.length/3,10416)
   p[2]=(p[2]+p[3*28+2])/2
   n.set([0,-1,0],0)
   for(let t=0;t<sides;t++){
    const a=Math.round(t*56/sides),b=Math.round((t+1)%sides*56/sides)
    for(let k=1;k<rows.length;k++){
     const i=56*rows[k-1],j=56*rows[k]
     if(k===1)index.push(0,j+b,j+a)
     else index.push(i+a,i+b,j+b,i+a,j+b,j+a)
    }
    const top=56*rows.at(-1)
    if(a&&b)index.push(top,top+a,top+b)
   }
   return Uint32Array.from(index)
  }
  if(web&&(name==='Bell | BellWindow'||name==='Bell | BellReveal')){
   // Select complete arch sections instead of collapsing the two jambs independently.
   // Blender splits the flat normals at the edge of each of the chased bevels.
   const rim=name.endsWith('Window'),sections=new Map(),faces=[]
   const profile=rim?[7197,7196,7029,6773,6244,6144,5748,5749]:[5798,5741,5740]
   for(const r of profile)sections.set(r,new Map())
   for(let i=0;i<p.length;i+=3){
    const x=p[i]+.371,y=p[i+1],z=p[i+2]-.206
    let r=Math.round(1e5*(y>.14?Math.hypot(x,y-.14):Math.max(Math.abs(x),.1043-y)))
    if(r===7197&&z>.08)r--
    if(r===5741&&z<0)r--
    if(!sections.has(r)||r===5741&&z<.05)continue
    if(y>.05&&y<.13999&&Math.abs(y-.0769)>1e-5)continue
    const a=Math.atan2(y-.14,x)+(x<0&&y<.14?2*Math.PI:0)
    const arc=sections.get(r),key=Math.round(1000*a)
    if(!arc.has(key))arc.set(key,[])
    arc.get(key).push(i/3)
   }
   const rows=Array.from(sections.values(),arc=>{
    const line=[...arc].sort(([a],[b])=>a-b).map(([,v])=>v)
    assert.equal(line.length,rim?61:43)
    const corner=rim?2:1
    return line.filter((_,i)=>i<corner||i>=line.length-corner||(i-corner)%4===0)
   })
   if(rim)rows.push(rows[0])
   const point=i=>new Vector3().fromArray(p,i*3)
   for(let k=1;k<rows.length;k++)for(let i=0;i<rows[k].length;i++){
    const j=(i+1)%rows[k].length
    const quad=[rows[k-1][i],rows[k-1][j],rows[k][j],rows[k][i]]
    const origin=point(quad[0][0])
    const normal=point(quad[1][0]).sub(origin).cross(point(quad[3][0]).sub(origin))
    const score=i=>normal.dot(new Vector3().fromArray(n,i*3))
    const [a,b,c,d]=quad.map(ids=>ids.reduce((u,v)=>score(u)>=score(v)?u:v))
    faces.push(a,b,c,a,c,d)
   }
   return Uint32Array.from(faces)
  }
  if(web&&name==='Bell | Links'){
   // Keep both closed, interlocked rings. Skip the thin decorative wires.
   const faces=[]
   function vertex(ring,i,j){
    return (26*ring+Math.round((i%8)*26/8))*8+2*(j%4)
   }
   for(let r=0;r<2;r++)for(let i=0;i<8;i++)for(let j=0;j<4;j++){
    const a=vertex(r,i,j),b=vertex(r,i,j+1),c=vertex(r,i+1,j+1),d=vertex(r,i+1,j)
    faces.push(a,b,c,a,c,d)
   }
   return Uint32Array.from(faces)
  }
  if(web&&(name==='Bell | Crown'||name==='Bell | TapCap')){
   // Preserve the rolled edges and a flat tapping plane. The fitting below
   // mirrors half a leaf from A06 at each of its five centres.
   const crown=name==='Bell | Crown',index=[]
   const stride=crown?112:162,sides=crown?20:18,rows=crown?[0,3,7,10,14,16]:[0,6,33,36,40]
   const heights=[1,.937,.784,.428,.077,0]
   const cap=(crown?17:43)*stride,last=rows.at(-1)*stride
   assert.equal(p.length/3,cap+2)
   for(let j=0;j<sides;j++){
    const a=Math.round(j*stride/sides),b=Math.round((j+1)%sides*stride/sides)
    const u=1-Math.abs(2-j%4)/2
    for(const [k,row] of rows.entries()){
     const i=row*stride
     if(crown){
      // Follow the curvature of the painted gold rims in the source swatch.
      const offset=k<3?.09*u*u:.042*u+.02*u*u
      uv.set([u,Math.max(0,heights[k]-offset)],2*(i+a))
     }
     if(k){
      const prev=rows[k-1]*stride
      index.push(prev+a,prev+b,i+b,prev+a,i+b,i+a)
     }
    }
    index.push(a,cap,b,last+b,cap+1,last+a)
   }
   return Uint32Array.from(index)
  }
  if(name==='Brassard | Brocade'){
   const index=panelGrid(name,uv,224,46,spaced(224,web?32:112),web?[0,46]:spaced(46,12),true)
   if(web)for(const i of new Set(index)){
    const j=3*i,k=Math.round(uv[2*i]*224)%224,edge=Math.round(uv[2*i+1])
    const a=k*Math.PI/112
    p[j]+=.00042*Math.cos(a)
    p[j+2]+=.00042*Math.sin(a)
    bandRims[edge].set(k,p.slice(j,j+3))
   }
   return index
  }
  if(web&&name==='Brassard | Gilt return'){
   const faces=[]
   for(const [end,rim,inner] of [[1,4,9],[0,59,54]]){
    assert.equal(bandRims[end].size,32)
    for(let i=0;i<224;i+=7){
     const j=(i+7)%224,a=rim*224,b=inner*224
     p.set(bandRims[end].get((i+56)%224),3*(a+i))
     if(end)faces.push(b+i,b+j,a+j,b+i,a+j,a+i)
     else faces.push(a+i,a+j,b+j,a+i,b+j,b+i)
    }
   }
   return Uint32Array.from(faces)
  }
  if(name.endsWith(' | Smoke silk')||name.endsWith(' | Thigh'))return legRings(name,p,web)
  if(!web&&name.endsWith(' | Ribbon band'))return panelGrid(name,uv,176,20,spaced(176,88),spaced(20,5),false)
  if(web&&name==='Sash | Folded silk'){
   return panelGrid(name,uv,346,54,spaced(346,34),[0,31,46,51],true)
  }
  const outer=name==='Flounce | Alabaster',inner=name==='Flounce | Scarlet',red=name==='Flounce | Ruffled red lining'
  if(outer||inner||red){
   const hem=red?38:74
   const across=spaced(624,web?36:312)
   // Spend the extra columns under the clasp, where the cloth rolls under her left hand.
   if(web){
    across.splice(0,8,0,6,14,21,32,44,55,71)
    // Sample the return just past its crest so the red lining stays under the ivory ruffle.
    across[24]=421
   }
   const rows=web?(red?[0,19,38]:[0,11,20,38,74]):spaced(hem,hem/2)
   return panelGrid(name,uv,624,hem,across,rows,inner,true)
  }
  if(name==='Pleats | Damask'||name==='Pleats | Petticoat'){
   const tucked=name.endsWith('Petticoat')
   const rows=web?[0,28,42,51,64]:spaced(64,16)
   if(tucked)rows.push(...(web?[70]:[66,68,70]))
   return panelGrid(name,uv,606,tucked?70:64,spaced(606,web?54:202),rows,true)
  }
  if(name==='Train | Back'||name==='Train | Red damask'){
   return panelGrid(name,uv,282,88,spaced(282,web?28:94),web?[0,27,52,70,81,88]:spaced(88,30),name.endsWith('Red damask'))
  }
  if(name==='Sleeve | Plum'||name==='Sleeve | Lining'){
   // The lining starts halfway down the sleeve. Match the lower rings at the wrist.
   const outer=name.endsWith('Plum')
   const upper=web?[0,8,15,22,28,34,40,47,54,60,68]:spaced(74,28).slice(0,-1)
   const lower=web?[74,85,95,109,116,119,123,129,134,141,145,148]:spaced(74,40).map(i=>74+i)
   const rows=outer?[...upper,...lower]:lower.map(i=>2*i-148)
   return panelGrid(name,uv,224,148,cuff,rows,outer)
  }
  if(name==='Sleeve | Cinnabar fold'){
   return panelGrid(name,uv,224,20,cuff,web?[0,3,8,14,20]:spaced(20,10),false,true)
  }
  if(!web){
   if(name==='Train | Evening'||name==='Train | Cochineal'){
    // Retain every sample at the curled front edge and pointed red return.
    const across=spaced(548,548).filter(i=>i%3===0||i===548||i<=27||i>=378&&i<=438)
    const rows=spaced(254,254).filter(i=>i%3===0||i>=228||i>=81&&i<=108)
    return panelGrid(name,uv,548,254,across,rows,name.endsWith('Evening'))
   }
   return
  }
  if(name==='Expression | Smile'){
   // Keep the eight incisal edges symmetric even when the mouth is open.
   assert.equal(p.length/3,8*99+43*20)
   const out=[]
   function patch(start,width,cols,rows){
    for(let j=1;j<rows.length;j++)for(let i=1;i<cols.length;i++){
     const a=start+rows[j-1]*width,b=start+rows[j]*width,u=cols[i-1],v=cols[i]
     out.push(a+u,a+v,b+v,a+u,b+v,b+u)
    }
   }
   for(let t=0;t<8;t++){
    const cols=t%4===0?[0,2,5,8,10]:[0,5,10]
    patch(t*99,11,t<4?cols.reverse():cols,[0,1,8])
   }
   patch(792,43,[0,6,13,19,23,29,36,42],[0,6,10,14,16,19])
   return Uint32Array.from(out)
  }
  if(name==='Ribbon | Folded silk'){
   // Keep the edge of the bow continuous so the fine gilt border stays
   // visible at the folds. The centre knot uses the plain silk swatch.
   assert.equal(p.length/3,6234)
   const faces=[]
   for(const base of [0,1225,2450,3675,4900]){
    const knot=base===4900,loop=base%2450===0&&!knot
    const width=knot?46:49,across=spaced(knot?46:48,knot?6:loop?9:8)
    const rows=spaced(knot?28:24,loop?3:2)
    const side=[]
    let last
    for(const row of rows){
     const line=across.map(col=>base+row*width+col%width)
     for(const i of line)uv.set([knot?.5:row/24,.5],2*i)
     if(last)for(let j=1;j<line.length;j++)side.push(last[j-1],last[j],line[j],last[j-1],line[j],line[j-1])
     last=line
    }
    faces.push(...(base===2450||base===3675?side.reverse():side))
   }
   return Uint32Array.from(faces)
  }
  if(name==='Ginkgo | Folded leaves'){
   // Keep the semicircular edge of each fan and sample the poles more sparsely.
   const index=[]
   assert.equal(p.length,3*5*25*111)
   for(let k=0;k<5;k++){
    let previous
    for(const [row,count] of [[0,3],[8,7],[17,13],[24,26]]){
     const cols=row===24?[0,4,7,12,16,18,24,27,30,36,40,43,50,55,60,65,69,73,78,82,85,90,96,100,103,106,110]:spaced(110,count)
     const line=cols.map(i=>111*(25*k+row)+i)
     if(previous){
      let i=0,j=0
      while(i<count||j+1<previous.length){
       const next=(i+.5)*(previous.length-1)<=(j+.5)*count
       if(next)index.push(line[i],line[i+1],previous[j])
       else index.push(line[i],previous[j+1],previous[j])
       if(next)i++
       else j++
      }
     }
     previous=line
    }
   }
   return new Uint32Array(index)
  }
  // Split at the largest deviation from the chord to keep curled tips smooth.
  function hairRows(first,size,stride,a,b,bends){
   assert(bends<size&&first+size*stride<=p.length/3,name)
   const line=Array.from({length:size},(_,i)=>{
    const offset=(first+i*stride)*3
    return new Vector3().fromArray(p,offset+a*3).lerp(new Vector3().fromArray(p,offset+b*3),.5)
   })
   const samples=[0,size-1],nearest=new Vector3()
   while(samples.length<=bends){
    let best=-1,insert
    for(let k=1;k<samples.length;k++){
     const lo=samples[k-1],hi=samples[k],segment=new Line3(line[lo],line[hi])
     for(let i=lo+1;i<hi;i++){
      const d=segment.closestPointToPoint(line[i],true,nearest).distanceToSquared(line[i])
      if(d>best){best=d;insert=[k,0,i]}
     }
    }
    samples.splice(...insert)
   }
   return {line,samples}
  }

  // Sample both edges of a fine strip, or a full section where it turns in profile.
  const wire=[]
  function band(start,width,rows,angles,tip=false){
   const sides=angles.length===2?1:angles.length
   for(let j=1;j<rows.length;j++){
    const a=start+width*rows[j-1],b=start+width*rows[j]
    for(let t=0;t<sides;t++){
     const u=angles[t],v=angles[(t+1)%angles.length]
     if(tip&&j===rows.length-1)wire.push(a+u,a+v,b)
     else wire.push(a+u,a+v,b+v,a+u,b+v,b+u)
    }
   }
  }
  if(/^Eyes . (Lashes|Lower)/.test(name)){
   // Keep the lash line continuous through a blink and taper every separate lash.
   const top=name.includes('Lashes'),left=name.endsWith('left')
   assert.equal(p.length/3,top?1104:1044)
   band(0,6,spaced(53,top?13:12),top?[1,2,4,5]:[1,5])
   for(let i=324;i<p.length/3;i+=60)band(i,6,[0,4,9],top===left?[2,5]:[1,4],true)
   return Uint32Array.from(wire)
  }
  if(name.endsWith(' | Buckles')){
   assert.equal(p.length/3,1534)
   for(const base of [0,767]){
    band(base,9,[0,5,19,24,36,41,55,60,0],[2,7])
    band(base+648,7,[0,16],[2,5])
   }
   return Uint32Array.from(wire)
  }
  if(name==='Stays | Boning'||name==='Stays | Rosettes'){
   if(name.endsWith('Boning')){
    assert.equal(p.length/3,476)
    for(const start of [0,238])band(start,7,spaced(33,5),[2,5])
   }else{
    // Two long filigrees run down the centre of the brocade.
    assert.equal(p.length/3,3474)
    band(3150,6,spaced(26,6),[1,5])
    band(3312,6,spaced(26,7),[1,5],true)
   }
   return Uint32Array.from(wire)
  }
  if(name.startsWith('Temple | Ringlets')){
   // Three curls per cheek. Keep the ridge and one flyaway along each curl.
   assert.equal(p.length/3,9144)
   for(const [i,bends] of [15,24,12].entries()){
    const at=3048*i
    band(at,30,hairRows(at,68,30,8,22,bends).samples,[6,15,24],true)
    const strand=at+2040
    band(strand,9,hairRows(strand,56,9,2,7,[12,21,8][i]).samples,[2,7])
   }
   return Uint32Array.from(wire)
  }
  // Keep a ridge on each broad lock. Close the fringe underneath. The rear
  // layers sit on the scalp. Zeros skip hidden locks and the last row is a tip.
  const back={
   'Crown | Occipital flow':[63,Array.from({length:19},(_,i)=>i>=5&&i<14?8:7)],
   'Temple | Nape':[43,[8,8,0,8,0,8]],
   'Braid | Behind the ear':[58,[10,0,0,10,0,9]],
   'Crown | Waterfall':[72,[8,8,0,8,8,8,8,0,8,8]],
   'Crown | Diagonal sweep':[49,[7,0,0,7,0,0,7]],
   'Veil | Interlace':[52,[12,12,11,11],52*30+4*47*9]
  }[name]
  if(back||name.startsWith('Fringe | ')){
   const center=name==='Fringe | Part',thin=name.endsWith('Pencilled layers')
   const [rows,bends,stride=30*rows]=back||[thin?63:55,thin?[10,9,8,6,8,8,5,4]:center?[15,15]:[11,11,12,11,11,10]]
   assert.equal(p.length,3*stride*bends.length)
   const sides=back?[8,15,22]:[6,15,24],normals=[11,15,19],index=[]
   for(const [part,steps] of bends.entries()){
    if(!steps)continue
    const first=part*stride
    const {samples}=hairRows(first,rows,30,8,22,steps)
    let prev
    for(const sample of samples){
     const at=first+30*sample
     for(let j=0;j<sides.length;j++){
      const a=sides[j],b=sides[(j+1)%sides.length],v=at+normals[j]
      n.set(n.subarray(3*v,3*v+3),3*(at+a))
      if(back&&j===2)continue
      if(sample===rows-1)index.push(prev+a,prev+b,at+15)
      else if(sample)index.push(prev+a,prev+b,at+b,prev+a,at+b,at+a)
     }
     prev=at
    }
   }
   return Uint32Array.from(index)
  }
  const tail=name==='Ribbon | Free ends'
  if(tail||name.startsWith('Veil | ')||name==='Plait | Loosened wisps'){
   // A closed tube simplified to two vertices across loses entire locks.
   // Follow opposite edges of the original rings to the tapered tip.
   const [steps,rows,locks,inset,pitch]={
    'Ribbon | Free ends':[13,63,[0,1,2,3,4,6,7,8],-.1,2430],
    'Veil | Tendrils windward':[[15,17,17,14,25,19,19],80,[0,3,6,9,14,19,22],.152],
    'Veil | Lace fringe':[10,50,[0,1,2,3,4],.073,138*9],
    'Veil | Light threads':[11,52,[1,2,4,5,6,8]],
    'Veil | Tendrils right':[13,54,[0,2,4,10]],
    'Veil | Tendrils left':[13,54,[0]],
    'Veil | Nape tendrils':[22,54,[0,3,4],.297],
    'Plait | Loosened wisps':[11,59,[0,3,5,10,12,14,17,22,24,27],.08]
   }[name]
   const index=[]
   for(const [i,part] of locks.entries()){
    // Alternate side strands so the curl also reads in profile.
    const yaw=part===1||part===4?-5:part===3||part===6?5:0
    const [stride,a,b,u,v]=tail?[30,7+yaw,22+yaw,12+yaw,18+yaw]:[9,2,7,4,5]
    const first=part*(pitch||rows*stride),size=tail&&part===8?65:rows
    const thin=inset??(part===0||part===6?.35:.15)
    const bends=Array.isArray(steps)?steps[i]:steps
    let prev
    const {line,samples}=hairRows(first,size,stride,a,b,bends)
    for(const row of samples){
     const at=first+row*stride
     for(const [edge,center] of [[a,u],[b,v]]){
      n.set(n.subarray(3*(at+center),3*(at+center+1)),3*(at+edge))
      const i=3*(at+edge)
      new Vector3().fromArray(p,i).lerp(line[row],thin).toArray(p,i)
     }
     if(row)index.push(prev+a,prev+b,at+b,prev+a,at+b,at+a)
     prev=at
    }
   }
   return new Uint32Array(index)
  }
  if(name.endsWith('Obijime | Beads')||name.endsWith('Obijime | Clasps')||name.startsWith('Ginkgo | Bead ')||name.startsWith('Earring | ')||
     name==='Ginkgo | Twin pins'||name.startsWith('Tassel ')&&name.endsWith(' | Finial')){
   // Sample the poles and equator of each gold bead. Reducing the whole string
   // as a single mesh otherwise drops the smallest ones from the cord.
   const faces=[]
   function gem(start,width,height,sides){
    const rim=i=>start+width*Math.floor(height/2)+Math.round(i*width/sides)%width
    for(let i=0;i<sides;i++)faces.push(start,rim(i+1),rim(i),start+width*height,rim(i),rim(i+1))
   }
   if(name.endsWith('Obijime | Beads')){
    assert.equal(p.length/3,789)
    for(let i=0;i<4;i++)band(i*156,6,[0,6,13,19,0],[0,3])
    gem(624,15,10,4)
    const set=wire.concat(faces)
    return Uint32Array.from(name.startsWith('Reverse')?set.reverse():set)
   }
   if(name.endsWith(' | Finial')){
    // Both milled rims of the tassel cap sit on the same axis.
    assert.equal(p.length/3,532)
    const rim=i=>283+6*Math.round(i*21/6)%126
    for(let i=0;i<6;i++){
     const a=rim(i),b=rim(i+1)
     faces.push(140,b,a,a,b,b+126,a,b+126,a+126,126,a+126,b+126)
    }
    return Uint32Array.from(faces)
   }
   if(name==='Ginkgo | Twin pins'){
    assert.equal(p.length/3,1323)
    for(let i=0;i<5;i++)gem(217*i,14,9,4)
    for(const i of [140,357,574,791,1008,1085,1204]){
     const j=i+(i<1085?70:112)
     faces.push(i,i+3,j+3,i,j+3,j)
    }
    return Uint32Array.from(faces)
   }
   if(name.startsWith('Ginkgo | Bead ')||name.startsWith('Earring | Garnet')){
    // The hard facets split each vertex between several faces. Select the
    // same latitude rings all the way around the moving drop.
    const byPoint=new Map()
    for(let i=0;i<p.length;i+=3)byPoint.set(p.subarray(i,i+3).join(),i/3)
    const ring=[...byPoint.values()]
    if(name.startsWith('Ginkgo')){
     assert.equal(ring.length,13*18)
     gem(0,18,12,9)
    }else{
     assert.equal(ring.length,98)
     for(let i=0;i<12;i+=2){
      const j=(i+2)%12
      faces.push(96,12+j,12+i,97,60+i,60+j)
      for(const row of [12,36])faces.push(row+i,row+j,row+j+24,row+i,row+j+24,row+i+24)
     }
    }
    return Uint32Array.from(faces,i=>ring[i])
   }
   if(name.startsWith('Earring | Petals')){
    assert.equal(p.length/3,884)
    // Four small, folded petals. Preserve the tips and the raised ridge
    // between matching wires on the two sides of each petal.
    for(const i of [140,218,452,530]){
     const center=i+2,tip=i+74,a=i+38,b=a+156,peak=i+39
     const point=k=>new Vector3().fromArray(p,3*k)
     const mid=point(a).lerp(point(b),.5)
     mid.z+=.00085
     mid.toArray(p,3*peak)
     point(center).lerp(point(tip),1.23).toArray(p,3*tip)
     const edge=[center,a,tip,b]
     if(point(a).sub(mid).cross(point(tip).sub(mid)).z<0)edge.reverse()
     for(let j=0;j<4;j++){
      const k=edge[j],normal=point(k).sub(mid)
      normal.z=.003
      normal.normalize().toArray(n,3*k)
      faces.push(k,edge[(j+1)%4],peak)
     }
     n.set([0,0,1],3*peak)
    }
    for(const k of [764,804,844])faces.push(k,k+2,k+36)
    return Uint32Array.from(faces)
   }
   if(name.startsWith('Earring | Openwork')){
    assert.equal(p.length/3,3662)
    // Use a continuous tube around the central opening. The four corners
    // disappear when simplifying the small wires in a single pass.
    const contour=[1003,1035,1067,1075,1107,1139,2131,2099,2091,2059]
    function link(a,b){
     for(let i=0;i<3;i++){
      const j=(i+1)%3
      faces.push(a+i,a+j,b+j,a+i,b+j,b+i)
     }
    }
    const center=i=>new Vector3().fromArray(p,3*i).lerp(new Vector3().fromArray(p,3*(i+4)),.5)
    const loop=contour.map(center)
    for(let i=0;i<loop.length;i++){
     const a=contour[i],next=(i+1)%loop.length,prev=(i+loop.length-1)%loop.length
     const dir=loop[next].clone().sub(loop[prev]).normalize()
     const normal=new Vector3(dir.y,-dir.x,0).normalize()
     for(let j=0;j<3;j++){
      const theta=j*2*Math.PI/3
      const radial=normal.clone().multiplyScalar(Math.sin(theta))
      radial.z=Math.cos(theta)
      radial.toArray(n,3*(a+j))
      loop[i].clone().addScaledVector(radial,.00113).toArray(p,3*(a+j))
     }
     link(a,contour[next])
    }
    // Earpin, stud, centre setting and links on either side of the frame.
    gem(91,14,9,4)
    gem(2495,14,9,4)
    gem(2775,14,9,3)
    for(const k of [2915,3104,3293])faces.push(k,k+4,k+112)
    for(const [a,b] of [[28,84],[231,285],[339,393]]){
     for(const [k,dy] of [[a,.00139],[b,-.00263]]){
      const top=new Vector3().fromArray(p,3*(k+3)).lerp(new Vector3().fromArray(p,3*k),.5)
      top.y+=dy
      for(let j=0;j<3;j++){
       const angle=j*2*Math.PI/3,normal=new Vector3(Math.sin(angle),0,Math.cos(angle))
       top.clone().addScaledVector(normal,a===28?.00053:.00108).toArray(p,3*(k+j))
       normal.toArray(n,3*(k+j))
      }
     }
     link(a,b)
    }
    return Uint32Array.from(faces)
   }
   assert.equal(p.length/3,6188,name)
   for(const row of [0,2488])for(let i=0;i<9;i++)gem(row+322+i*187,17,10,name.startsWith('Reverse ')?3:4)
   gem(4976,21,13,6)
   if(name.startsWith('Reverse '))faces.reverse()
   return new Uint32Array(faces)
  }
  if(name.includes(' | Stocking strap ')){
   assert.equal(p.length/3,200,name)
   // Keep both edges of each strap level with the moving thigh rings.
   const faces=[]
   for(const i of [0,50,100,150]){
    const j=Math.min(i+50,190)
    faces.push(i,i+9,j+9,i,j+9,j)
   }
   return Uint32Array.from(faces)
  }
  if(name.endsWith(' | Garter pins')){
   // Retain the eight pointed facets on both faces of A05.
   assert.equal(p.length/3,542,name)
   // The front post runs from the strap into the centre of the star.
   const out=[2,5,45]
   for(const a of [350,446])for(let i=0;i<8;i++)out.push(a+40,a+16+(i+1)%8,a+16+i)
   return Uint32Array.from(out)
  }
  if(name.endsWith(' | Garter tracery')){
   // Extend the prongs beyond the top and bottom edges of the embroidery UV.
   assert.equal(p.length/3,8000,name)
   const out=[]
   for(const start of [0,2000,4000,6000]){
    const side=start<4000?1:-1
    for(const a of [start,start+49]){
     const b=a+42
     for(const k of [a+2,a+5,b+2,b+5]){
      p[3*k+2]+=.0018*side
      if(a===start&&k<b)p[3*k+1]-=.0054
     }
     out.push(a+2,a+5,b+5,a+2,b+5,b+2)
    }
    for(const [s,e] of [[0,10],[10,17],[17,24]]){
     const a=start+98+7*s,b=start+98+7*e
     out.push(a,a+3,b+3,a,b+3,b)
    }
    const tip=start+1148
    out.push(tip,tip+56,tip+168)
   }
   return Uint32Array.from(out)
  }
  if(name.endsWith(' | Ribbon band')){
   // Both edges follow the stocking. Independent collapses could cut across a thigh.
   const edges=[[],[]],faces=[]
   for(let i=0;i<p.length/3;i++){
    const t=Math.round(uv[i*2+1])
    if(Math.abs(t-uv[i*2+1])<1e-4)edges[t][Math.round(176*uv[i*2])]=i
   }
   for(let j=0;j<=32;j++){
    const col=Math.round(j*176/32),a=edges[0][col],b=edges[1][col]
    assert(Number.isInteger(a)&&Number.isInteger(b),name)
    for(const i of [a,b])for(let k=3*i;k<3*i+3;k++)p[k]+=.0017*n[k]
    if(j){
     const prev=Math.round((j-1)*176/32),c=edges[0][prev],d=edges[1][prev]
     faces.push(c,a,b,c,b,d)
    }
   }
   return new Uint32Array(faces)
  }
  if(name==='Face | Cheek & profile')return faceGrid(p)
  if(name.endsWith(' | Cinnabar')){
   // Keep the hard hem between the flared body and the underside of each tassel.
   const [width,rows]=name.startsWith('Tassel')?[48,16]:[89,24]
   const count=p.length/3,faces=[]
   assert.equal(count,width*(rows+7),name)
   for(let k=0;k<12;k++){
    const a=Math.round(k*width/12),b=Math.round((k+1)*width/12)%width
    let j=0
    for(const ring of [rows/4,rows*5/8,rows]){
     const h=ring*width
     faces.push(h+a,h+b,j+b,h+a,j+b,j+a)
     j=h
    }
    faces.push(j+width+a,j+width+b,count-1)
   }
   return new Uint32Array(faces)
  }
  // Collapsing twisted fibres independently leaves floating chips. Follow the
  // mean centre of each group of three strands, keeping its skin and Line key.
  const belt=name==='Obijime | Coral twists',pin=name==='Ginkgo | Braided knot'
  const edge=name==='Silk | Gilt edging',laces=name==='Stays | Laces'
  if(!belt&&!pin&&!edge&&!laces&&!name.endsWith('Obijime | Knot'))return
  const section=edge?[[140,24,1.49],[140,24,1.49]]:laces?Array(14).fill([20,1,1.92]):belt?[[864,30,6.31],[864,30,6.31],[864,30,5.81]]
   :pin?[[156,13,2.69],[105,6,2.37],[156,13,2.69],[105,6,2.37]]
   :[[122,14,5.3],[120,6,3.65],[122,14,5.3],[120,6,3.65],[69,4,5.43],[69,4,5.43]]
  const strands=edge||laces?1:pin||belt?3:2,sides=3,width=belt?10:7
  const q=strands!==2?p:attr(base.meshes.find(m=>m.name===name+' twist').primitives[0].attributes.POSITION)
  const up=belt?new Vector3(0,1,0):new Vector3(0,0,1)
  const index=[]
  let first=0
  for(const [rings,steps,mm] of section){
   const size=steps+(belt?0:1)
   const slot=k=>first+width*Math.round(k*(rings-(belt?0:1))/steps)
   const path=Array.from({length:size},(_,k)=>{
    const a=slot(k),b=strands===3?a+2*width*rings:a-first/2,mid=new Vector3()
    for(const [src,start] of strands===1?[[p,a]]:[[p,a],[p,a+width*rings],[q,b]])
     for(let j=0;j<width;j++)mid.add(new Vector3().fromArray(src,3*(j+start)))
    mid.multiplyScalar(1/(width*(strands===1?1:3)))
    if(belt||edge)mid.addScaledVector(new Vector3(mid.x,0,mid.z).normalize(),belt?.00121:.00128)
    return mid
   })
   for(let k=0;k<size;k++){
    const next=(k+1)%size,prev=(k+size-1)%size
    const t=new Vector3().subVectors(path[belt||k+1<size?next:k],path[belt||k?prev:0]).normalize()
    const v=new Vector3().crossVectors(t,up).normalize(),u=new Vector3().crossVectors(v,t)
    for(let s=0;s<sides;s++){
     const a=slot(k),b=slot(next),r=(s+1)%sides,angle=2*Math.PI*s/(belt?4:sides)
     // The inner half lies against the sash. Wrap the exposed top,
     // front and bottom across six mirrored repeats of the weave.
     if(belt)uv.set([1-Math.abs(k%10-5)/5,s/2],(a+s)*2)
     const normal=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle))
     normal.toArray(n,3*(a+s))
     path[k].clone().addScaledVector(normal,mm*.001).toArray(p,3*(a+s))
     if(k<steps)index.push(a+s,a+r,b+r,a+s,b+r,b+s)
    }
   }
   first+=rings*width*strands
  }
  assert.equal(first*3,p.length,name)
  return new Uint32Array(index)
 }
 // The back of the armpit closes during the sweep. Use the skin in motion as
 // an error metric so the simplified links follow the flexing crease.
 function motionGeometry(frame,name,data,keys,targets){
  const {pose,shapes}=rig.anim[frame]
  const matrix=[]
  for(const [j,b] of bones.entries()){
   const v=pose[j]
   const local=new Matrix4().compose(new Vector3().fromArray(v),new Quaternion().fromArray(v,3).normalize(),new Vector3().setScalar(v[7]))
   if(b.parent)local.premultiply(matrix[boneId(b.parent)])
   matrix.push(local)
  }
  const skin=jointTable.map(j=>matrix[j].clone().multiply(new Matrix4().makeTranslation(...bones[j].head.map(x=>-x))))
  const p=data.POSITION.slice(),src=new Vector3(),point=new Vector3(),dst=new Vector3()
  for(const [i,k] of keys.entries()){
   const t=shapes[name][k]
   if(t)for(let j=0;j<p.length;j++)p[j]+=targets[i][j]*t
  }
  for(let i=0;i<p.length/3;i++){
   src.fromArray(p,i*3)
   dst.set(0,0,0)
   for(let j=i*4;j<i*4+4;j++)if(data.WEIGHTS_0[j])dst.addScaledVector(point.copy(src).applyMatrix4(skin[data.JOINTS_0[j]]),data.WEIGHTS_0[j])
   dst.toArray(p,i*3)
  }
  return p
 }
 // A chord through two points on the curved inner palm can enter the stave.
 // Fit only the affected vertices of the closed-hand corrective to the tangent.
 function fitGrip(index,p,closed,keys,targets){
  const R=.02070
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
   if(name==='Obijime | Coral twists'||name==='Ribbon | Folded silk')id=9
   if(name==='Bell | Crown'||name==='Ginkgo | Folded leaves')id=15
   if(/Brassard . Brocade|Ribbon band|Ankle belt/.test(name))id=13
   if(/^(Train . (Evening|Cochineal|Back|Red damask)|Flounce . (Alabaster|Scarlet)|Sleeve . (Plum|Lining))$/.test(name))id=23
   if(id===22)id=10
   if(id===18||id===20)id=21
  }
  return [labels.get(id),id]
 }
 // Triangle targets for each web part. For the regular rings above these
 // document the actual topology used in place of the simplifier.
 const webBudget=[
  [/^Skin /,7154],[/^Face /,2878],[/^Expression /,150],[/^Eyes .*Glints/,56],[/^Eyes .*Lashes/,143],[/^Eyes .*Lower/,60],[/^Eyes /,78],
  [/^Ear .*Helix/,86],[/^Ear /,0],[/^Earring .*Openwork/,103],[/^Earring .*Garnet/,36],[/^Earring /,19],
  [/^Hand .*Fingers/,66],[/^Hand /,21],
  [/^Crown .*Roots/,92],[/^Crown .*Occipital/,530],[/^Crown .*Waterfall/,240],[/^Crown .*Diagonal/,78],
  [/^Crown /,195],
  [/^Fringe .*Sweep/,378],[/^Fringe .*Part/,174],[/^Fringe .*Pencilled/,324],[/^Fringe /,0],
  [/^Temple .*Nape/,120],[/^Temple /,379],
  [/^Veil .*Interlace/,176],[/^Veil .*Tendrils windward/,252],[/^Veil .*Lace fringe/,100],[/^Veil .*Light threads/,132],
  [/^Veil .*Tendrils right/,104],[/^Veil .*Tendrils left/,26],[/^Veil .*Nape tendrils/,132],[/^Veil /,0],
  [/^Plait .*Strand/,416],[/^Plait .*Nape/,290],[/^Plait .*Loosened/,220],[/^Plait /,0],[/^Braid .*Shoulder/,388],[/^Braid /,110],
  [/^Ribbon .*Gold/,0],[/^Ribbon .*Free ends/,208],[/^Ribbon /,196],[/^Ginkgo .*leaves/,345],[/^Ginkgo .*knot/,228],
  [/^Ginkgo .*Twin/,54],[/^Ginkgo .*Bead/,18],[/^Ginkgo /,0],
  [/^Bell .*Chasing/,0],[/^Bell .*Anvil/,254],[/^Bell .*Clapper/,214],[/^Bell .*Walnut/,62],
  [/^Bell .*Ginkgo/,60],[/^Bell .*Turning/,0],[/^Bell .*Veins/,0],[/^Bell .*Links/,128],
  [/^Bell .*BellWindow/,304],[/^Bell .*BellReveal/,52],[/^Bell .*TapCap/,180],[/^Bell .*Crown/,240],[/^Bell .*Socket/,187],[/^Bell .*Pivot/,18],[/^Bell /,36],
  [/^(left|right) . (Smoke silk)/,722],[/Thigh/,224],[/Cordovan/,618],[/Outsole/,161],
  [/Stacked heel/,78],[/Heel tip/,66],[/Buckles/,36],[/Heel band|Boot stars/,32],[/Garter pins/,17],[/Garter tracery/,44],[/Gilded flutes/,0],
  [/Metal welt/,70],[/Ribbon band/,64],[/Ankle belt/,72],[/Stocking strap/,8],[/Roll-over|Welt/,32],[/^(left|right) /,0],
  [/^Brassard .*Brocade/,64],[/^Brassard .*Gilt return/,128],[/^Brassard /,0],
  [/^Train .*Evening/,793],
  [/^Train .*(Back|Red damask)$/,280],[/^Train .*Ivory/,151],[/^Train /,0],
  [/^Silk .*Ivory wrap/,596],[/^Silk .*Crossed/,271],[/^Silk .*Gilt edging/,288],[/^Silk .*Edge/,64],[/^Silk /,0],
  [/^Stays .*Damascene/,373],[/^Stays .*Raised/,0],[/^Stays .*Laces/,84],[/^Stays .*Boning/,20],[/^Stays .*Rosettes/,25],[/^Stays /,31],
  [/^Lining /,52],[/^Sash .*Folded/,204],[/^Sash /,0],
  [/^Pleats .*Damask/,432],[/^Pleats .*Petticoat/,540],[/^Pleats .*Return/,92],[/^Pleats /,0],
  [/^Flounce .*Alabaster/,288],[/^Flounce .*Ruffled/,144],[/^Flounce /,0],
  [/^Sleeve .*Plum/,968],[/^Sleeve .*Lining/,484],[/^Sleeve .*Cinnabar/,176],[/^Sleeve .*Ginkgo/,0],
  [/^Sleeve .*(Vines|Facing)/,0],[/^Sleeve .*Selvedge/,82],[/^Sleeve .*Top fold/,79],[/^Sleeve /,0],
  [/^Obijime .*Coral/,540],[/^Obijime .*Oxblood/,0],[/^Obijime .*Knot$/,288],[/^Obijime .*Ginkgo clasp/,143],[/^Obijime .*Beads/,40],
  [/^Obijime .*Clasps/,156],[/^Obijime /,0],[/^Reverse .*Knot$/,288],[/^Reverse .*Ginkgo clasp/,74],[/^Reverse .*Beads/,40],[/^Reverse .*Clasps/,120],
  [/Threads/,0],[/^Tassel .*Finial/,24],[/Finial/,61],[/Cinnabar/,84],[/^Reverse /,0]]
 // Retain the characteristic face, open fingers and engraved ginkgo rays at close range.
 const fraction=[
  [/^Face /,1],[/^Expression /,1],[/^Eyes /,1],[/^Skin /,1],[/^Hand /,.76],
  [/^Ear /,.258],[/^Temple /,.375],[/^Crown /,.116],[/^Veil /,.393],[/^Fringe /,.251],
  [/^Plait .*Twist|^Plait .*wisps/,.437],[/^Plait /,.248],[/^Braid /,.219],[/^Ribbon /,.268],
  [/^Bell . (Bell|Links|.*Inner|.*Outer|.*Collar|.*Frieze)/,1],[/^Bell . (TapCap|Crown|.*Anvil)/,.815],
  [/^Bell .*Walnut/,.079],[/^Bell /,.308],[/^Ginkgo|^Earring/,.386],
  [/^Brassard .*Tracery/,1],[/^Brassard .*Studs/,1],[/^Sash . Edge/,1],
  [/^Silk /,.284],[/^Sleeve /,.312],[/^Flounce /,.227],
  [/^Train .*Ginkgo|^Train .*Goldwork|^Train .*Vines/,.407],[/^Train /,.191],
  [/^Pleats /,.274],[/Stocking strap/,1],[/Thigh|Smoke silk|Cordovan/,.256],
  [/^Obijime|^Reverse|^Near silk|^Far silk/,.237],[/.*/,.218]]
 const ranges={}
 const output={master:{objects:Object.keys(rig.items).length,faces:rig.cage,quads:rig.quads,
                       triangles:rig.subdiv,samples:Object.keys(rig.anim).length,fps:rig.fps,takes:rig.clips}}
 async function pack(file,type){
  const web=type==='web'
  const atlas=web?await weave():null
  if(web){
   // Unroll the 89-column waist tassel. The four quarters of each
   // twelve-sided fringe share this strip. Leave the corner white for knots.
   const silk=base.meshes.find(m=>m.name==='Near silk | Cinnabar')
   const dye=attr(silk.primitives[0].attributes.COLOR_0)
   assert.equal(dye.length,89*31*4)
   const strip=Buffer.alloc(128*4,255)
   for(let y=0;y<4;y++){
    const row=89*(4+6*y)
    let total=0
    for(let x=0;x<89;x++)total+=dye[4*(row+x)]
    for(let x=0;x<89;x++){
     const gain=89*dye[4*(row+x)]/total
     strip[128*y+23+x]=Math.min(255,Math.round(218*gain))
    }
   }
   const bytes=await sharp(strip,{raw:{width:128,height:4,channels:1}}).png().toBuffer()
   atlas.images.set('threads.png',bytes)
   // The untextured red previously used only reflected light in the viewer.
   Object.assign(mat(11),{texture:'threads.png',em:0})
  }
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
  const tracks=new Map()
  function add(arr,type,target,minmax=false,normalized=undefined,morph=false){
   const n=sizes[type],count=arr.length/n,componentType=+Object.keys(formats).find(k=>arr instanceof formats[k])
   assert(componentType&&Number.isInteger(count)&&count>0&&arr.every(Number.isFinite))
   const attr={componentType,count,type,normalized}
   // Reuse byte-identical time grids and tracks across clips without rounding poses.
   if(web&&target===undefined&&type!=='MAT4'){
    const key=type+minmax+Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength).toString('base64')
    if(tracks.has(key))return tracks.get(key)
    tracks.set(key,doc.accessors.length)
   }
   // Sparse morph deltas and web weight tracks keep every nonzero float intact.
   if(morph||web&&target===undefined&&type==='SCALAR'&&!minmax){
    assert(n===1||n===3)
    const ids=[],values=[]
    for(let k=0;k<arr.length;k+=n)if(arr[k]||n===3&&(arr[k+1]||arr[k+2])){
     ids.push(k/n)
     for(let i=0;i<n;i++)values.push(arr[k+i])
    }
    if(!ids.length){ids.push(0);values.push(...Array(n).fill(0))}
    const small=count<65536
    if(ids.length*(n*4+(small?2:4))+192<arr.byteLength)attr.sparse={
     count:ids.length,indices:{componentType:small?5123:5125,bufferView:raw((small?Uint16Array:Uint32Array).from(ids))},
     values:{bufferView:raw(Float32Array.from(values))}
    }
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
   const crown=web&&name==='Bell | Crown'
   const fan=web&&name==='Ginkgo | Folded leaves'
   if(fan)data.TEXCOORD_0=Float32Array.from({length:data.POSITION.length*2/3},(_,i)=>
    i%2?Math.floor(i/222)%25/24:Math.floor(i/2)%111/110)
   const bow=web&&name==='Ribbon | Folded silk'
   if(crown||bow||web&&name==='Obijime | Coral twists')data.TEXCOORD_0=new Float32Array(data.POSITION.length/3*2)
   if(web&&reference===11&&name.endsWith(' | Cinnabar')){
    const [width,rows]=name.startsWith('Tassel')?[48,16]:[89,24]
    assert(data.POSITION.length>=3*(rows+1)*width,name)
    const uv=new Float32Array(2*data.POSITION.length/3)
    for(let i=0;i<(rows+1)*width;i++){
     const angle=Math.round(i%width*12/width)
     uv[2*i]=(23.5+88*(1-Math.abs(angle%6-3)/3))/128
     uv[2*i+1]=(.5+3*Math.floor(i/width)/rows)/4
    }
    data.TEXCOORD_0=uv
   }
   const pattern=data.TEXCOORD_0
   if(!mat(reference).texture)delete data.TEXCOORD_0
   const texture=data.TEXCOORD_0
   const {POSITION:pos,NORMAL:norm}=data
   const custom=topology(name,pos,norm,pattern,web)
   if(web&&texture)data.TEXCOORD_0=atlas.remap(name,texture)
   const uv=data.TEXCOORD_0
   let index=custom||attr(p.indices).slice()
   // The socket and crown have engraved swatches. Keep the larger rear leaf in relief.
   if(web&&name==='Bell | Ginkgo')index=index.filter(i=>pos[3*i+1]<.22)
   if(web&&name==='Bell | BellBack'){
    // Only the face looking into the chamber is visible inside the solid casing.
    const z=Math.max(...pos.filter((_,i)=>i%3===2))
    index=index.filter((_,i)=>{
     const k=i-i%3
     return pos[3*index[k]+2]===z&&pos[3*index[k+1]+2]===z&&pos[3*index[k+2]+2]===z
    })
   }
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
   const sweep=web&&skin&&motionGeometry(1207,name,data,keys,targets)
   const arm=sweep&&motionGeometry(1224,name,data,keys,targets)
   for(let i=0;i<count;i++){
    const k=i*stride, x=Math.abs(pos[i*3]),y=pos[i*3+1],z=pos[i*3+2]
    // In a deep cross-body swing, the two bent poses describe the crease better
    // than a static normal and a joint ID. Keep the original shape deltas as well.
    if(sweep){
     feat.set(arm.subarray(i*3,i*3+3),k)
     feat.set(sweep.subarray(i*3,i*3+3),k+3)
    }else{
     for(let j=0;j<3;j++)feat[k+j]=norm[i*3+j]
     if(uv)for(let j=0;j<2;j++)feat[k+3+j]=uv[i*2+j]
     for(let j=i*4;j<i*4+4;j++)feat[k+5]+=data.WEIGHTS_0[j]*(jointTable[data.JOINTS_0[j]]%7)
    }
    deltas.forEach((a,j)=>feat.set(a.subarray(i*3,i*3+3),k+6+3*j))
    if(bell&&(y<.001||!web&&y>1.183))lock[i]=1
    // Keep the front edge from cutting across its own rolled seam on a stride.
    if(web&&name==='Train | Evening'){
     const u=texture[i*2],row=Math.round(texture[i*2+1]*254)
     if(u<.00601&&row>=78&&row<=133&&row%6===0)lock[i]=1
     // Keep the convex fold above the petticoat's turn on both running strides.
     if(row===76&&Math.abs(u-.07089)<.0001)lock[i]=1
    }
    if(web&&skin&&pos[i*3]>0){
     // Preserve the folds at the elbow and between the tapping fingers.
     if(Math.hypot(x-.1747,y-1.149,z+.0251)<.0058||Math.hypot(x-.24781,y-.81693,z-.02771)<.00155)lock[i]=1
    }
    if(web&&skin&&pos[i*3]<0){
     // Support the compressed rear crease. Without this row a long diagonal
     // can fold under the three short edges on the back of the deltoid.
     if(Math.hypot(x-.1534,y-1.3515,z+.0469)<.004)lock[i]=1
     // The wrist and elbow fold fastest between samples on the downswing.
     if(Math.hypot(x-.25422,y-.88914,z-.02823)<.0025)lock[i]=1
     if(Math.hypot(x-.18075,y-1.15688,z+.03664)<.003)lock[i]=1
     if(Math.hypot(x-.2302,y-1.136,z+.0157)<.0045)lock[i]=1
     if(Math.abs(x-.2486)<.00676&&Math.abs(y-.881)<.00545&&z>.027)lock[i]=1
     if(Math.abs(x-.20)<.00723&&Math.abs(y-1.169)<.00705&&z>.007)lock[i]=1
    }
    if(!web&&skin&&(y<.956||Math.abs(y-1.148)<.023))lock[i]=1
    if(!web&&y<.001&&/(Outsole|Heel tip)/.test(name))lock[i]=1
   }
   if(web&&skin){
    // Preserve the upper-arm cross-section where the band meets the shoulder.
    const ring=[],joint=boneId('right_arm')
    for(let i=0;i<count;i++)if(jointTable[data.JOINTS_0[4*i]]===joint){
     const a=Math.atan2((pos[3*i+2]+.00745)*.832,pos[3*i]+.16764)
     if(Math.abs(pos[3*i+1]-1.33365+.00421*Math.cos(a))<.00029)ring.push([a,i])
    }
    assert.equal(ring.length,128)
    ring.sort(([a],[b])=>a-b)
    for(let i=0;i<128;i+=4)lock[ring[i][1]]=1
    for(const frame of [1281,1088]){
     const pose=motionGeometry(frame,name,data,keys,targets)
     const at=i=>pose.subarray(3*i,3*i+3)
     for(const {index} of armContour(frame,pos,at))lock[index]=1
    }
   }
   if(f<1&&!custom){
    const target=3*Math.max(12,Math.round(rig.control[name]*f))
    // At the curled hem a single long edge can pull the gilt border through a leaf.
    const brocade=web&&name==='Train | Evening'
    const tex=brocade?9.4:face?(web?.063:.17):bell?.049:.015
    const pleats=web&&/^(Flounce|Pleats) /.test(name)
    const w=face?.022:.0052,joint=pleats?.26:.019,shape=skin?4.67:face?2:pleats?3.12:brocade?.054:.164
    const flags=face?[]:skin?(web?['RegularizeLight']:['RegularizeLight','LockBorder']):['Permissive']
    if(brocade)flags.push('RegularizeLight')
    const weights=[w,w,w,tex,tex,joint,...deltas.flatMap(()=>Array(3).fill(shape))]
    if(sweep)weights.fill(3.2,0,6)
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
   if(!web&&!custom&&f<1&&(name.endsWith(' | Garter tracery')||repeatedEdge(index,count))){
    index=ringSections(attr(p.indices),f,name)
   }
   const [remap,n]=reduce.compactMesh(index)
   assert(n&&index.length>0,name)
   const compact=(a,s)=>{
    const res=new a.constructor(n*s)
    for(let i=0;i<remap.length;i++)if(remap[i]<n)for(let c=0;c<s;c++)res[remap[i]*s+c]=a[i*s+c]
    return res
   }
   const tint=mat(fan||reference===13?reference:id).color
   const color=bow?mat(reference).color.map(x=>x*2.75)
    :crown?mat(reference).color:tint.map((v,c)=>v*rig.ranges[name][c])
   if(web&&name.endsWith(' | Cinnabar'))for(let k=0;k<3;k++)color[k]*=1.29
   if(web&&name.startsWith('Veil | '))for(let k=0;k<3;k++)color[k]*=name==='Veil | Interlace'?1.12:1.31
   // The plate is 11 cm behind the lip. Bake the chamber shadow into its
   // vertex tint so the open-room environment does not light the back wall.
   if(name==='Bell | BellBack')for(let k=0;k<3;k++)color[k]*=.095
   if(name==='Bell | BellReveal'){color[0]*=.63;color[1]*=.57;color[2]*=.54}
   if(name==='Bell | Clapper'){color[1]*=.75;color[2]*=.67}
   const geo={name,id,index,n,color}
   for(const key of Object.keys(data))geo[key]=compact(data[key],key==='TEXCOORD_0'?2:key==='POSITION'||key==='NORMAL'?3:4)

   // Sample the lip seam for the inner fold. Sampling a patch of skin here
   // also lights the open mouth through the face's emissive map.
   if(name==='Face | Cheek & profile'){
    const outer=236*253
    assert(count===outer+31*11)
    for(let i=outer;i<count;i++){
     const j=remap[i]
     if(j>=n)continue
     const k=(53*236+103+(i-outer)%31)*2
     geo.TEXCOORD_0.set(uv.subarray(k,k+2),2*j)
    }
   }
   if(name==='Expression | Smile'){
    assert(count===8*99+43*20)
    for(let i=8*99;i<count;i++)if(remap[i]<n){
     const k=remap[i]*4
     geo.COLOR_0[k]*=.674
     geo.COLOR_0[k+1]*=.736
     geo.COLOR_0[k+2]*=.728
    }
   }

   // Reserve clearances where long edges can cut across bends after reduction.
   if(web){
    const p=geo.POSITION
    for(let i=0;i<p.length;i+=3){
     const x=p[i],y=p[i+1],z=p[i+2]
     if(name==='Obijime | Ginkgo clasp')p[i+1]+=0.0028*Math.max(0,Math.min(1,(.043-x)/.044))
     if(name==='Obijime | Knot')p[i+2]+=.0037*Math.max(0,Math.min(1,(y-.991)/.033))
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
   if(web&&(name==='Train | Evening'||name==='Flounce | Alabaster')){
    // Single sheet with two single-sided finishes. Identical weights and
    // reverse winding keep both swatches together on the narrow folds.
    const train=name.startsWith('Train')
    const lining=train?'Train | Cochineal':'Flounce | Scarlet'
    const pattern=compact(texture,2).map((x,i)=>i%2?x:.756+.234*(train?(x-.006)/.485:(x-.506)/.235))
    const dye=+rig.items[lining].slice(0,2)
    const invert=a=>a.map(v=>-v)
    const back={...geo,name:lining,id:dye,index:index.slice().reverse(),
     color:mat(dye).color.map((v,c)=>v*rig.ranges[lining][c]),
     TEXCOORD_0:atlas.remap(lining,pattern),NORMAL:invert(geo.NORMAL),
     normals:Object.fromEntries(Object.entries(geo.normals).map(([k,v])=>[k,invert(v)]))}
    batches.get(bin).items.push(back)
    vertices+=n;tris+=index.length/3
   }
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
     images.set(m.texture,doc.textures.push({sampler:reference===7||web&&reference===14?1:0,source})-1)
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
    // GLB players use spherical interpolation. Blender interpolates the four
    // components before normalization. Limit the arc on fast turns.
    if(path==='rotation'&&input===time&&!constant){
     const times=[0],key=data.slice(0,4)
     for(let i=4;i<data.length;i+=4){
      let dot=0
      for(let j=i;j<i+4;j++)dot+=data[j]*data[j-4]
      const angle=2*Math.acos(Math.min(1,dot))
      const count=Math.max(1,Math.ceil(angle/(Math.PI/30))) // at most 6 degrees per step
      for(let j=1;j<count;j++){
       times.push((i/4-1+j/count)/rig.fps)
       Quaternion.slerpFlat(q,0,data,i-4,data,i,j/count)
       key.push(...q)
      }
      times.push(i/(4*rig.fps))
      key.push(...data.slice(i,i+4))
     }
     if(key.length>data.length){
      input=add(Float32Array.from(times),'SCALAR',undefined,true)
      data=key
     }
    }
    const sampler=anim.samplers.push({input,output:add(new Float32Array(data),type)})-1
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
    const keys=rig.splines[bone.name]
    const bell=bone.name==='EveningBell'
    if(keys&&frames.some((_,i)=>keys[first+i])){
     // Blender 5.2's GLB importer replaces cubic tangents with automatic handles.
     // Sample the wrist, sole and bell curves before export so both players agree.
     const knots=frames.flatMap((_,i)=>bell||!i||i===last-first||keys[first+i]?[i]:[])
     const times=[0],points=frames[0].pose[j].slice(0,3)
     const tolerance=bone.name.endsWith('_foot')?5e-7:3e-6 // metres
     for(let k=1;k<knots.length;k++){
      const a=knots[k-1],b=knots[k],dt=(b-a)/rig.fps
      const p=frames[a].pose[j],q=frames[b].pose[j]
      const delta=q.slice(0,3).map((x,i)=>x-p[i])
      const tangent=t=>t?t.map(x=>x*dt):bell?delta:[0,0,0]
      const left=tangent(keys[first+a]?.[1]),right=tangent(keys[first+b]?.[0])
      // Linear error on a span of width h is bounded by max |p''| * h²/8.
      // For a cubic, the maximum is at an endpoint.
      const curvature=(l,r)=>Math.hypot(...delta.map((x,i)=>6*x-4*l[i]-2*r[i]))
      const peak=Math.max(curvature(left,right),curvature(right,left))
      const count=Math.max(1,Math.ceil(Math.sqrt(peak/(8*tolerance))))
      for(let s=1;s<=count;s++){
       const u=s/count,v=1-u
       times.push((a+u*(b-a))/rig.fps)
       for(let i=0;i<3;i++)points.push(p[i]+delta[i]*u*u*(1+2*v)+u*v*(v*left[i]-u*right[i]))
      }
     }
     channel(j,'translation','VEC3',points,add(Float32Array.from(times),'SCALAR',undefined,true))
    }else if(translated[j]){
     channel(j,'translation','VEC3',frames.flatMap(f=>f.pose[j].slice(0,3)))
    }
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
  assert.equal(images.size,web?8:7)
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
