import * as T from '../../../../../dist/vendor/three.js'
// Replay the two delivered binaries against the merged walk/run and the real card resolver.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import {glb,digest,file,bind,yinling,deck,performer,V,Q,ori,pos,rot} from './source.mjs'
import {role,observe} from './shape.mjs'
const dir=resolve(process.argv[2]||'.'),report=resolve(process.argv[3]||join(dir,'review'))
mkdirSync(report,{recursive:true})
const {max,min,abs,hypot,PI}=Math
const mm=x=>1000*x,deg=x=>x*180/PI,trim=x=>Math.round(x*1e4)/1e4
const y=yinling(),reference=y.b,tests=deck(role.family)
const budget=JSON.parse(read(join(dir,'budget.json')))
const hashFiles=['kata.js','duel.js','yinling.js','yinling-model.js','strikes.js','armory.js','magic.js'].map(f=>[f,digest(file('dist/'+f))])
const source={...Object.fromEntries(hashFiles),YinlingField:y.hash,original:digest(read('../'+role.original))}
function skeleton({g,parents,skeleton}){
 return g.skins[0].joints.map(i=>({name:g.nodes[i].name,parent:g.nodes[parents[i]]?.name||null,head:skeleton[g.nodes[i].name].toArray()}))
}
function mapVerts(model,bones){
 const {g,data}=model,feet=[[],[]],groups=new Map(),faces=new Map()
 const foot=role.limbs.map(row=>bones.findIndex(e=>e.name===row[2]))
 let count=0,triangles=0,worst=0
 const matrices=bones.map(()=>new T.Matrix4())
 const inv=bones.map(r=>new T.Matrix4().makeTranslation(...r.head.map(k=>-k)))
 for(const mesh of g.meshes){
   const p=mesh.primitives[0],a=p.attributes
   const P=data(a.POSITION),J=data(a.JOINTS_0),W=data(a.WEIGHTS_0),I=data(p.indices)
   const deltas=(p.targets||[]).map(t=>data(t.POSITION))
   assert(P.every(Number.isFinite)&&I.every(n=>n*3<P.length))
   count+=P.length/3;triangles+=I.length/3
   for(const [name,start,n] of mesh.extras.pieces){
     assert(!groups.has(name))
     const list=[]
     groups.set(name,list)
     faces.set(name,{I,start,n})
     for(let i=start;i<start+n;i++){
       const k=4*i,j=3*i,w=W[k]+W[k+1]+W[k+2]+W[k+3]
       worst=max(worst,abs(w-1))
       assert(worst<.0001&&J[k]<bones.length)
       const v={i,j,k,P,J,W,deltas,name:mesh.name,piece:name}
       list.push(v)
       if(P[j+1]<.068){
         const side=foot.indexOf(J[k])
         if(side>=0&&W[k]>.55)feet[side].push(v)
       }
     }
   }
 }
 assert(feet.every(g=>g.length>6))
 const a=V(),t=V()
 let values
 function update(b,morph){
   values=morph
   b.Origin.updateMatrixWorld(true)
   bones.forEach((r,i)=>matrices[i].multiplyMatrices(b[r.name].matrixWorld,inv[i]))
 }
 function point({j,k,P,J,W,deltas,name},v){
   const w=values[name]
   a.fromArray(P,j)
   for(let i=0;i<deltas.length;i++)if(w?.[i])a.addScaledVector(t.fromArray(deltas[i],j),w[i])
   v.set(0,0,0)
   for(let i=k;i<k+4;i++)if(W[i])v.addScaledVector(t.copy(a).applyMatrix4(matrices[J[i]]),W[i])
   return v
 }
 function select(pattern,step=1){
   const pts=[]
   for(const [name,list] of groups)if(pattern.test(name))for(let i=0;i<list.length;i+=step)pts.push(list[i])
   return pts
 }
 function selectTriangles(pattern){
   const triangles=[]
   for(const [name,list] of groups)if(pattern.test(name)){
     const {I,start,n}=faces.get(name)
     for(let k=0;k<I.length;k+=3)if(I[k]>=start&&I[k]<start+n)
       triangles.push([list[I[k]-start],list[I[k+1]-start],list[I[k+2]-start]])
   }
   return triangles
 }
 return {matrices,point,update,feet,select,triangles:selectTriangles,stats:{vertices:count,triangles,components:groups.size,maxWeightError:worst,soleVertices:feet.map(f=>f.length)}}
}
const original=glb(read('../'+role.original))
const records=[]
for(const tier of ['portrait','field']){
 const spec=budget[tier],buffer=read(join(dir,spec.file)),model=glb(buffer)
 assert.equal(digest(buffer),spec.sha256)
 const {issues}=await validator.validateBytes(buffer,{maxIssues:128})
 assert.equal(issues.numErrors+issues.numWarnings,0)
 const joints=skeleton(model),b=bind(joints),mesh=mapVerts(model,joints)
 assert.equal(mesh.stats.triangles,spec.triangles)
 const {g,data}=model
 assert.equal(g.skins.length,1)
 assert(g.images.length===spec.maps&&g.images.every(im=>im.bufferView!=null&&!im.uri))
 const curves=g.animations.map(a=>[a.name,a.extras,a.channels.map(c=>{
   const s=a.samplers[c.sampler]
   return [c.target.node,c.target.path,...[s.input,s.output].map(i=>{const v=data(i);return digest(Buffer.from(v.buffer,v.byteOffset,v.byteLength))})]
 })])
 records.push({model,joints,b,mesh,curves})
}
assert.deepEqual(records[0].joints,records[1].joints)
assert.deepEqual(records[0].curves,records[1].curves)
const [{joints,b}]=records
const root=b.Origin,hip=b[role.core[0]],head=b[role.core[4]]
const legs=role.limbs.map(([thigh,shin,foot,arm,elbow,hand],i)=>({thigh:b[thigh],shin:b[shin],foot:b[foot],arm:b[arm],elbow:b[elbow],hand:b[hand],i,s:i?1:-1,side:i?'left':'right'}))
const all=records[0].model.g.animations,stats=[],trace=[],hits=[],tweens=[]
const core=['pelvis','spine','ribs','neck','head'],sole=[V(0,-.11,-.017),V(0,-.106,.218)]
const scale=legs.map(({shin,foot,side})=>(shin.rest.length()+foot.rest.length())/(reference[side+' shin'].rest.length()+reference[side+' foot'].rest.length())).reduce((a,b)=>a+b)/2

for(const anim of all){
 const {name,extras}=anim,clock=records[0].model.data(anim.samplers[0].input)
 const gait=name==='Walk'||name==='Run',attack=tests.clips.find(x=>x.name===name)
 if(gait)assert.equal(clock.length,name==='Walk'?57:41)
 if(attack){
   assert.equal(attack.c.id,extras.card)
   assert.deepEqual(attack.c.track.beats,extras.beats)
   assert(attack.c.track.keys.length===extras.keys)
   assert(abs(clock.at(-1)-attack.c.span)<1e-6)
   for(const beat of extras.beats)assert(clock.some(t=>abs(t-beat)<.00005))
 }
 const sourceFrame=attack&&performer(attack.c.family)
 const prior=!gait&&!attack&&original.motion(name),old=prior&&bind(joints.map(j=>/^Lash[012]$/.test(j.name)?{...j,parent:"KaeritogeCurve"}:j))
 const moves=records.map(({model})=>model.motion(name))
 const ranges={},frameOf={},lastQ=[],fit=[[],[]],rows=[]
 const maxVal=(k,v,t)=>{if(!(k in ranges)||ranges[k]<v){ranges[k]=v;frameOf[k]=t}}
 const minVal=(k,v,t)=>{if(!(k in ranges)||ranges[k]>v){ranges[k]=v;frameOf[k]=t}}
 let air=0
 for(const [i,t] of clock.entries()){
   const row={clip:name,f:trim(t*60),sec:trim(t),beat:extras.beats.findIndex(n=>abs(n-t)<.00005)+1}
   function add(key,v,mode='max'){
     assert(Number.isFinite(v),name+' '+key+' '+t)
     row[key]=trim(v)
     ;(mode==='min'?minVal:maxVal)(key,v,row.f)
   }
   const low=[]
   let blend
   for(const [k,{b:r,mesh}] of records.entries()){
     const morph={}
     for(const o of Object.values(r)){o.position.copy(o.rest);o.quaternion.identity()}
     moves[k](t,r,morph)
     mesh.update(r,morph)
     if(!k)blend=morph
     if(k)for(const j of joints){
       const a=b[j.name],c=r[j.name]
       assert(a.position.distanceToSquared(c.position)<1e-13&&abs(a.quaternion.dot(c.quaternion))>.999999)
     }
     const pt=V()
     for(const [side,group] of mesh.feet.entries()){
       let bottom=Infinity
       for(const v of group)bottom=min(bottom,mesh.point(v,pt).y)
       if(!k)low[side]=bottom
       else add('tierSole'+side+'Mm',mm(abs(low[side]-bottom)))
       minVal('minSoleMm',mm(bottom),row.f)
     }
   }
   const src=attack?sourceFrame(attack.c,t):null
   if(prior){
     const shapes={}
     for(const n of original.g.nodes)if(old[n.name]&&n.rotation)old[n.name].quaternion.fromArray(n.rotation)
     prior(t,old,shapes)
     let shift=0,angle=0
     for(const n of original.g.nodes)if(n.mesh==null){
       const o=old[n.name],fresh=b[n.name]
       shift=max(shift,mm(pos(fresh).distanceTo(pos(o))))
       angle=max(angle,deg(ori(fresh).angleTo(ori(o))))
     }
     add('originalMm',shift);add('originalDeg',angle)
     let expression=0
     for(const [part,weights] of Object.entries(shapes)){
       assert.equal(blend[part].length,weights.length)
       for(const [k,z] of weights.entries())expression=max(expression,abs(z-blend[part][k]))
     }
     add('expressionDelta',expression)
     assert(expression<.0001)
   }
   if(gait)y[name](t,reference)
   const actor=src?.b||reference
   row.rightMm=trim(low[0]*1000);row.leftMm=trim(low[1]*1000)
   if(min(...low)>.01)air++
   for(const leg of legs){
     const {i:s,hand}=leg,q=hand.quaternion.clone()
     if(lastQ[s])add(leg.side+'WristStepDeg',deg(lastQ[s].angleTo(q)))
     lastQ[s]=q
   }
   if(gait||src){
     const inverse=src?src.facing.clone().invert():Q()
     const orient=n=>inverse.clone().multiply(ori(actor[n]))
     const local=n=>pos(actor[n]).sub(pos(actor.pelvis)).applyQuaternion(inverse)
     for(const [i,n] of core.entries())add(n+'Deg',deg(b[role.core[i]].quaternion.angleTo(actor[n].quaternion.clone().normalize())))
     const targetHip=actor.pelvis.position.clone().multiplyScalar(src?.01:1).sub(reference.pelvis.bind).multiplyScalar(scale).add(hip.bind)
     add('hipXZmm',mm(hypot(hip.position.x-targetHip.x,hip.position.z-targetHip.z)))
     add('hipHeightMm',mm(abs(hip.position.y-targetHip.y)))
     if(src){
       add('rootMm',mm(pos(root).distanceTo(src.at)))
       add('turnDeg',deg(ori(root).angleTo(src.facing)))
     }
     const facing=ori(root).invert()
     const floor=[]
     for(const l of legs){
       const {side,i,arm,elbow,hand,thigh,shin,foot}=l
       for(const [label,j,k,n] of [['hip',thigh,shin,'thigh'],['knee',shin,foot,'shin'],['shoulder',arm,elbow,'arm'],['elbow',elbow,hand,'elbow']]){
         const u=pos(k).sub(pos(j)).applyQuaternion(facing)
         const v=V().copy(reference[side+' '+({thigh:'shin',shin:'foot',arm:'elbow',elbow:'hand'})[n]].rest).applyQuaternion(orient(side+' '+n))
         add(side+'_'+label+'DirDeg',deg(u.angleTo(v)))
       }
       const ref=orient(side+' foot').multiply(rot(0,role.bootYaw?.[i]||0))
       add(side+'AnkleDeg',deg(facing.clone().multiply(ori(foot)).angleTo(ref)))
       add(side+'HandDeg',deg(facing.clone().multiply(ori(hand)).angleTo(orient(side+' hand'))))
       const p=pos(hand).sub(pos(hip)).applyQuaternion(facing).sub(local(side+' hand'))
       add(side+'WristOffsetMm',mm(p.length()))
       if(gait){
         const base=actor[side+' foot']
         const h=min(...sole.map(u=>base.localToWorld(u.clone()).y))
         floor.push(max(0,h-.003))
         const support=h<.011&&low[i]<.014
         fit[i].push({t,support,z:pos(foot).z,source:pos(base).z})
       }
     }
     if(gait){
       add('supportMm',mm(abs(min(...low)-min(...floor))))
       add('leftSoleMm',mm(abs(low[1]-floor[1])))
       add('rightSoleMm',mm(abs(low[0]-floor[0])))
     }
   }
   observe({add,scale,legs,hip,head,b,root,records,gait,src,name,t,extra:extras,hit:row.beat})
   if(row.beat)hits.push({...row,card:extras.card,title:extras.title})
   rows.push(row);trace.push(row)
 }
 // Check every auxiliary translation key, its neighbours and fast turns between them.
 const station=anim.channels.find(z=>records[0].model.g.nodes[z.target.node].name==='Lash160'&&z.target.path==='translation')
 const aux=records[0].model.data(anim.samplers[station.sampler].input)
 assert(clock.every(t=>aux.includes(t)))
 if(gait||attack)for(let i=1;i<clock.length;i++){
   const inner=Array.from(aux).filter(t=>t>clock[i-1]&&t<clock[i])
   const grid=[clock[i-1],...inner,clock[i]]
   const inspect=inner.concat(grid.slice(1).flatMap((x,j)=>[.25,.5,.75].map(q=>grid[j]+q*(x-grid[j]))))
   for(const t of inspect.sort((a,b)=>a-b)){
     const out={clip:name,f:trim(t*60),key:+inner.includes(t)}
     for(const [tier,r] of records.entries()){
       const morph={}
       for(const o of Object.values(r.b)){o.position.copy(o.rest);o.quaternion.identity()}
       moves[tier](t,r.b,morph)
       r.mesh.update(r.b,morph)
       const add=(key,v)=>{
         assert(Number.isFinite(v))
         if(key.startsWith('min')||/^seat|length/.test(key))out[(tier?'field_':'near_')+key]=trim(v)
       }
       observe({add,legs,hip,head,b,root,records:[r],gait,subframe:true,extra:extras,name,t,hit:0})
     }
     tweens.push(out)
   }
 }
 const slide=[]
 if(gait)for(const track of fit){
   const values=[]
   for(let j=1;j<track.length;j++){
     const a=track[j-1],v=track[j]
     if(a.support&&v.support)values.push([v.z-a.z,v.source-a.source])
   }
   assert(values.length>1)
   const speed=-60*values.reduce((s,k)=>s+k[1],0)/values.length
   const stats=(i,m)=>values.map(v=>1000*abs(v[i]+m*speed/60))
   slide.push({intervals:values.length,sourceMps:trim(speed),scaledMps:trim(speed*scale),
     sourcePeakMm:trim(max(...stats(1,1))),peakMm:trim(max(...stats(0,scale))),meanMm:trim(stats(0,scale).reduce((a,b)=>a+b)/values.length)})
 }
 const result={name,frames:clock.length,braidFrames:aux.length,hits:extras.beats.length,air,slide,
   extrema:Object.fromEntries(Object.entries(ranges).map(([k,v])=>[k,trim(v)])),frameOf}
 stats.push(result)
 if(process.env.DEBUG_POSES)console.log(name,JSON.stringify(result.extrema))
}
assert.equal(tests.clips.length,all.filter(a=>a.extras.card).length)
assert.equal(hits.length,tests.clips.reduce((s,x)=>s+x.c.track.beats.length,0))
const summary={source,role,frames:trace.length,bones:joints.length,scale,identicalKeys:true,
  geometry:records.map(x=>x.mesh.stats),cards:tests.cards,attacks:tests.clips.length,hits:hits.length,clips:stats}
const csv=rows=>{
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))]
 return keys.join(',')+'\n'+rows.map(r=>keys.map(k=>r[k]??'').join(',')).join('\n')+'\n'
}
write(join(report,'validation.json'),JSON.stringify(summary,null,2)+'\n')
write(join(report,'frames.csv'),csv(trace));write(join(report,'hits.csv'),csv(hits))
write(join(report,'interpolation.csv'),csv(tweens))
for(const tier of ['near','field']){
  const vals=[...new Set(tweens.flatMap(r=>Object.keys(r)))].filter(k=>k.startsWith(tier))
  console.log('Interpolated',tier,tweens.length,JSON.stringify(Object.fromEntries(vals.map(k=>[k,(/seat|length/.test(k)?max:min)(...tweens.map(x=>x[k]).filter(Number.isFinite))]))))
}
for(const g of ['Walk','Run','kata','all']){
 const picked=stats.filter(v=>g==='all'||(g==='kata'?v.hits:v.name===g)),table={}
 for(const {extrema} of picked)for(const [k,v] of Object.entries(extrema)){
   if(/^min/.test(k))table[k]=min(v,table[k]??Infinity)
   else table[k]=max(v,table[k]??-Infinity)
 }
 console.log(g,picked.reduce((a,c)=>a+c.frames,0),JSON.stringify(table))
 if(g==='Walk'||g==='Run')assert(table.supportMm<2.1&&table.hipXZmm<.05&&max(table.leftAnkleDeg,table.rightAnkleDeg)<.08)
 if(g==='kata')assert(table.rootMm<.05&&table.turnDeg<.03)
 for(const key of core)if(key+'Deg' in table)assert(table[key+'Deg']<.04)
}
const peak=(rows,k)=>max(...rows.map(r=>r[k]??0))
for(const [k,limit] of Object.entries({padMm:1.2,seatMm:.16,originalMm:.02,originalDeg:.018,rightWristStepDeg:66,leftWristStepDeg:66})){
  assert(trace.some(row=>k in row)&&peak(trace,k)<limit,k+' '+peak(trace,k))
}
assert(peak(hits,'strikeMm')<.5&&peak(hits,'tipDeltaMm')<.5)
for(const side of ['right','left']){
  for(const joint of ['shoulder','elbow'])assert(peak(hits,side+'_'+joint+'DirDeg')<.02)
  assert(peak(trace.filter(r=>r.clip==='Walk'||r.clip==='Run'),side+'_shoulderDirDeg')<15)
}
assert(trace.every(r=>min(r.minKneeMm,r.minShinMm,r.minThighMm)>0))
for(const [field,limit] of Object.entries({minSelfMm:0,minCordFloorMm:0,minBudMm:0,minArmMm:0,minPalmMm:-.5,minBootMm:0,minSkirtMm:0,minHeadMm:0,minBodyMm:0})){
  assert(trace.every(r=>r[field]>limit),field)
  for(const tier of ['near_','field_'])assert(tweens.every(r=>r[tier+field]>limit),tier+field)
}
assert(peak(trace,'lengthErrorMm')<70)
for(const tier of ['near_','field_']){
  assert(peak(tweens,tier+'lengthErrorMm')<90)
  assert(peak(tweens,tier+'seatMm')<.02)
}
assert.equal(tweens.length,stats.slice(2).reduce((s,c)=>s+4*c.braidFrames-c.frames-3,0))
assert(trace.every(r=>max(r.tierSole0Mm,r.tierSole1Mm)<.1))
console.log('Validated',role.name,tests.clips.length,'kata sequences',hits.length,'beats',trace.length,'sample times')
