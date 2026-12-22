import * as T from '../../../../../dist/vendor/three.js'
// Replay the two delivered binaries against the merged walk/run and the real card resolver.
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import validator from 'gltf-validator'
import {glb,digest,file,bind,yinling,V,Q,ori,pos,rot} from './source.mjs'
import {role} from './role.mjs'
import {skeleton as rig} from './rig.mjs'
import {put} from './replay.mjs'
import {library,silver} from './takes.mjs'
import {standard} from './wield.mjs'
import {observe} from './measure.mjs'
const dir=resolve(process.argv[2]||'.'),report=resolve(process.argv[3]||join(dir,'review'))
mkdirSync(report,{recursive:true})
const {max,min,abs,hypot,PI}=Math
const mm=x=>1000*x,deg=x=>x*180/PI,trim=x=>Math.round(x*1e4)/1e4
const y=yinling(),reference=y.b,tests=library(),kata=yinling(),native=rig()
const budget=JSON.parse(read(join(dir,'budget.json')))
const hashFiles=['kata.js','duel.js','yinling.js','yinling-model.js','strikes.js','foes.js','footwork.js','magic.js','regalia.js','afterbreak.js','performances.js','knockdown.js','armory.js','wardrobe.js','face.js'].map(f=>[f,digest(file('dist/'+f))])
const source={...Object.fromEntries(hashFiles),YinlingField:y.hash,art:digest(read('../'+role.art))}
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
 return {point,update,feet,select,triangles:selectTriangles,stats:{vertices:count,triangles,components:groups.size,maxWeightError:worst,soleVertices:feet.map(f=>f.length)}}
}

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
// Reconstruct connected fingers separately on both gauntlets of each GLB.
for(const r of records)for(const [i,limb] of role.limbs.entries()){
 const side=limb[5],filter=new RegExp('^'+side+'_Grip_Nails')
 const pivot=r.b[side].bind.clone().add(V(...role.anchors[i]))
 const verts=r.mesh.select(filter),parent=new Map(verts.map(p=>[p,p]))
 function find(p){const q=parent.get(p);if(q===p)return p;const root=find(q);parent.set(p,root);return root}
 for(const [a,b,c] of r.mesh.triangles(filter)){
   parent.set(find(b),find(a));parent.set(find(c),find(a))
 }
 const groups=new Map()
 for(const p of verts){
   const lead=find(p)
   if(!groups.has(lead))groups.set(lead,[])
   groups.get(lead).push(p)
 }
 const fingers=Array.from(groups.values())
 assert.equal(fingers.length,5)
 const gaps=fingers.map(g=>trim(1000*min(...g.map(p=>{
   const arm=V().fromArray(p.P,p.j).sub(pivot)
   const {x,y}=arm
   return hypot(x,y)-role.radius
 }))))
 assert(gaps.every(d=>d>-.82&&d<1),side+' finger gap')
 r.mesh.stats[side+'GripMm']=gaps
}
const all=records[0].model.g.animations,stats=[],trace=[],hits=[],tweens=[]
const core=['pelvis','spine','ribs','neck','head'],sole=[V(0,-.11,-.017),V(0,-.106,.218)]
const scale=legs.map(({shin,foot,side})=>(shin.rest.length()+foot.rest.length())/(reference[side+' shin'].rest.length()+reference[side+' foot'].rest.length())).reduce((a,b)=>a+b)/2

for(const anim of all){
 const {name,extras}=anim,samples=records[0].model.data(anim.samplers[0].input)
 const d=tests.find(c=>c.name===name),gait=d.form==='gait',attack=d.form==='kata'
 assert.deepEqual(extras.beats,d.beats)
 const clock=Float32Array.from(d.clock)
 assert(samples.length===clock.length+extras.supportKeys&&clock.every(t=>samples.some(v=>abs(t-v)<1e-5)))
 assert(abs(clock.at(-1)-d.seconds)<1e-5)
 if(gait)assert.equal(clock.length,name==='Walk'?57:41)
 if(d.card){
   assert.equal(extras.card,d.card)
   assert.equal(d.keys,extras.keys)
   if(attack){assert(d.linked&&d.family===role.family&&d.keys>=7);assert.equal(d.family,extras.family)}
   for(const t of d.beats){
     assert(clock.some(s=>abs(t-s)<1e-6))
     assert(d.contacts.some(s=>abs(t-s)<1e-6))
   }
 }
 const moves=records.map(({model})=>model.motion(name))
 const boneChanges={},ranges={},frameOf={},lastQ=[],fit=[[],[]],rows=[]
 const maxVal=(k,v,t)=>{if(!(k in ranges)||ranges[k]<v){ranges[k]=v;frameOf[k]=t}}
 const minVal=(k,v,t)=>{if(!(k in ranges)||ranges[k]>v){ranges[k]=v;frameOf[k]=t}}
 let air=0
 for(const [i,t] of clock.entries()){
   const row={clip:name,f:trim(t*60),sec:trim(t),beat:extras.beats.findIndex(n=>abs(n-t)<.00005)+1}
   function add(key,v,mode='max'){
     assert(Number.isFinite(v),name+' '+key+' '+t)
     row[key]=trim(mode==='min'?min(row[key]??Infinity,v):max(row[key]??-Infinity,v))
     ;(mode==='min'?minVal:maxVal)(key,v,row.f)
   }
   const low=[]
   for(const [k,{b:r,mesh}] of records.entries()){
     const morph={}
     for(const o of Object.values(r)){o.position.copy(o.rest);o.quaternion.identity();o.scale.setScalar(1)}
     moves[k](t,r,morph)
     mesh.update(r,morph)
     if(k)for(const j of joints){
       const a=b[j.name],c=r[j.name]
       assert(a.position.distanceToSquared(c.position)<1e-13&&a.scale.distanceToSquared(c.scale)<1e-13&&abs(a.quaternion.dot(c.quaternion))>.999999)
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
   const src=attack?silver(d,i,kata):null
   put(native.actor,d.frames[i]);native.apply();native.flex()
   if(!gait&&!attack&&d.form!=='study'){
     let shift=0,angle=0
     for(const {name:n} of joints){
       if(!native.mapped.has(n)&&!role.core.includes(n))continue
       const o=native.b[n],fresh=b[n]
       const mmPos=mm(fresh.position.distanceTo(o.position)),angleDeg=deg(fresh.quaternion.angleTo(o.quaternion.clone().normalize()))
       if(mmPos>.05||angleDeg>.02){
         const diff=boneChanges[n]??={mm:0,deg:0}
         diff.mm=trim(max(diff.mm,mmPos));diff.deg=trim(max(diff.deg,angleDeg))
       }
       shift=max(shift,mm(fresh.position.distanceTo(o.position)))
       angle=max(angle,deg(fresh.quaternion.angleTo(o.quaternion.clone().normalize())))
     }
     add('originalMm',shift);add('originalDeg',angle)
     for(const [i,n] of ['RightRing','LeftRing'].entries()){
       const map=o=>o.localToWorld(V(i?.2975:-.2975,0,.009))
       const delta=mm(map(native.b[n]).distanceTo(map(b[n])))
       add('tipErrorMm',delta);add(n+'Mm',delta)
     }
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
     const inverse=Q()
     const orient=n=>inverse.clone().multiply(ori(actor[n]))
     const local=n=>pos(actor[n]).sub(pos(actor.pelvis)).applyQuaternion(inverse)
     for(const [i,n] of core.entries())add(n+'Deg',deg(b[role.core[i]].quaternion.angleTo(actor[n].quaternion.clone().normalize())))
     const targetHip=actor.pelvis.position.clone().multiplyScalar(1).sub(reference.pelvis.bind).multiplyScalar(scale).add(hip.bind)
     add('hipXZmm',mm(hypot(hip.position.x-targetHip.x,hip.position.z-targetHip.z)))
     add('hipHeightMm',mm(abs(hip.position.y-targetHip.y)))
     if(src){
       add('rootMm',mm(pos(root).distanceTo(src.at)))
       for(const [i,n] of ['Right','Left'].entries()){
         const {center,q}=standard(actor,i)
         const goal=V(0,0,.54).applyQuaternion(q).add(center).applyQuaternion(src.facing).add(src.at)
         const blade=b[n+'Dagger']
         const actual=blade.localToWorld(V(...role.auxTip))
         const original=actor[n.toLowerCase()+' hand'].localToWorld(V(i?-.0167:.0167,-.0652,.5547)).applyQuaternion(src.facing).add(src.at)
         const ray=V(0,0,1).applyQuaternion(q).applyQuaternion(src.facing)
         add('weaponTargetMm',mm(actual.distanceTo(goal)))
         add('silverEndMm',mm(actual.distanceTo(original)))
         add(n+'EndMm',mm(actual.distanceTo(original)))
         add('lateralMm',mm(actual.clone().sub(goal).projectOnPlane(ray).length()))
         add('axisDeg',deg(V(0,0,1).applyQuaternion(ori(blade)).angleTo(ray)))
       }
       add('turnDeg',deg(ori(root).angleTo(src.facing)))
     }
     const facing=ori(root).invert()
     const floor=[]
     for(const l of legs){
       const {side,i,arm,elbow,hand,thigh,shin,foot}=l
       for(const [label,j,k,n] of [['hip',thigh,shin,'thigh'],['knee',shin,foot,'shin'],['shoulder',arm,elbow,'arm'],['elbow',elbow,hand,'elbow']]){
         const u=pos(k).sub(pos(j)).applyQuaternion(facing)
         const v=V().copy(actor[side+' '+({thigh:'shin',shin:'foot',arm:'elbow',elbow:'hand'})[n]].rest).applyQuaternion(orient(side+' '+n))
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
 // Inspect the interpolated geometry as well as the exact 60 Hz poses.
 if(d.form!=='study')for(let i=1;i<clock.length;i++){
   const rapid=rows[i].rightWristStepDeg>8||rows[i].leftWristStepDeg>9||
     min(rows[i].minBladeMm,rows[i-1].minBladeMm)<4
   const samplesInside=samples.filter(t=>t>clock[i-1]+.00001&&t<clock[i]-.00001)
   const instants=new Set((rapid?[.25,.5,.75]:[.5]).map(k=>clock[i-1]+(clock[i]-clock[i-1])*k))
   for(const at of samplesInside)if([...instants].every(t=>abs(t-at)>1e-6))instants.add(at)
   for(const t of [...instants].sort((a,b)=>a-b)){
     const out={clip:name,f:trim(t*60)}
     for(const [tier,r] of records.entries()){
       const morph={}
       for(const o of Object.values(r.b)){o.position.copy(o.rest);o.quaternion.identity();o.scale.setScalar(1)}
       moves[tier](t,r.b,morph)
       r.mesh.update(r.b,morph)
       const add=(key,v)=>{
         assert(Number.isFinite(v))
         if(key.startsWith('min')){
           const k=(tier?'field_':'near_')+key
           out[k]=min(out[k]??Infinity,trim(v))
         }
       }
       observe({add,legs,hip,head,b,root,records:[r],gait,name,t,hit:0})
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
 const result={name,boneChanges,supportKeys:extras.supportKeys,title:d.title,form:d.form,frames:clock.length,hits:extras.beats.length,air,slide,
   extrema:Object.fromEntries(Object.entries(ranges).map(([k,v])=>[k,trim(v)])),frameOf}
 stats.push(result)
 if(process.env.DEBUG_POSES)console.log(name,JSON.stringify(result.extrema))
}
assert.equal(tests.length,all.length)
assert.equal(hits.length,tests.reduce((s,x)=>s+x.beats.length,0))
const cards=tests.filter(t=>t.card&&t.form!=='kata').map(d=>({name:d.name,title:d.title,form:d.form,linked:d.linked,seconds:d.seconds,beats:d.beats,contacts:d.contacts,keys:d.keys,move:d.move,family:d.family}))
const summary={source,role,frames:trace.length,bones:joints.length,scale,identicalKeys:true,
  geometry:records.map(x=>x.mesh.stats),cards,triggers:cards.length,hits:cards.reduce((s,d)=>s+d.beats.length,0),totalBeats:hits.length,interpolatedSamples:tweens.length,clips:stats}
const csv=rows=>{
 const keys=[...new Set(rows.flatMap(r=>Object.keys(r)))]
 return keys.join(',')+'\n'+rows.map(r=>keys.map(k=>r[k]??'').join(',')).join('\n')+'\n'
}
write(join(report,'validation.json'),JSON.stringify(summary,null,2)+'\n')
write(join(report,'frames.csv'),csv(trace));write(join(report,'hits.csv'),csv(hits))
write(join(report,'interpolation.csv'),csv(tweens))
for(const tier of ['near','field']){
  const vals=Object.keys(tweens[0]).filter(k=>k.startsWith(tier))
  console.log('Interpolated',tier,tweens.length,JSON.stringify(Object.fromEntries(vals.map(k=>[k,min(...tweens.map(x=>x[k]??Infinity))]))))
}
for(const g of ['Walk','Run','kata','all']){
 const picked=stats.filter(v=>g==='all'||(g==='kata'?v.form==='kata':v.name===g)),table={}
 for(const {extrema} of picked)for(const [k,v] of Object.entries(extrema)){
   if(/^min/.test(k))table[k]=min(v,table[k]??Infinity)
   else table[k]=max(v,table[k]??-Infinity)
 }
 console.log(g,picked.reduce((a,c)=>a+c.frames,0),JSON.stringify(table))
 if(g==='Walk'||g==='Run')assert(table.supportMm<2.1&&table.hipXZmm<.05&&max(table.leftAnkleDeg,table.rightAnkleDeg)<.08)
 if(g==='kata'&&picked.length)assert(table.rootMm<.05&&table.turnDeg<.03)
 for(const key of core)if(key+'Deg' in table)assert(table[key+'Deg']<.04)
}

for(const k of ['minBladeMm','minHemMm','minSilkBodyMm','minSilkGroundMm','minBladeGroundMm','minGripMarginMm','minAxisMarginMm','minSoleMm']){
 const floor=k==='minSoleMm'?-1:k==='minAxisMarginMm'?role.radius*1000-2:0
 for(const r of trace)if(!k.startsWith('minSilk')||!r.clip.startsWith('Kata_'))assert(r[k]>floor,`${r.clip} ${r.f} ${k} ${r[k]}`)
 for(const r of tweens)for(const tier of ['near','field'])if(!k.startsWith('minSilk')||!r.clip.startsWith('Kata_'))assert(r[tier+'_'+k]>floor,`${r.clip} ${r.f} ${tier} ${k} ${r[tier+'_'+k]}`)
}
for(const r of trace){
 assert(r.axisMm<.5,`grip ${r.clip} ${r.f}`)
 assert(max(r.rightWristStepDeg??0,r.leftWristStepDeg??0)<80,`wrist ${r.clip} ${r.f}`)
}
for(const r of hits)assert(r.clip.startsWith('Kata_')?r.lateralMm<.1 && r.weaponTargetMm<.1 && r.silverEndMm<.1 && r.axisDeg<.05:r.tipErrorMm<.1,`impact ${r.clip} ${r.f}`)
console.log('Verified',role.cn,stats.length,'clips',trace.length,'frames',tweens.length,'interpolated poses',cards.length,'triggers',hits.length,'beats')
