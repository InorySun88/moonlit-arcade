// Everyone walks and runs through dist/locomotion.js. Measure the actual boot vertices of
// each released character against the floor, and refuse a second walk cycle in the game.
//   node check-locomotion.mjs                 the released cast
//   node check-locomotion.mjs Name.glb [gait]  try the shared movement on a new model
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {locomotion,wear,dress,flatRun,bakeGait,defineGait,gaits,readSkeleton,strideLength} from './dist/locomotion.js'
import {joints} from './dist/locomotion-data.js'
import {createYinling,explorationRunSpeed,explorationRunReach} from './dist/yinling.js'
import {nagiTravel} from './dist/nagi-travel.js'
import {hairName,playableYinling} from './dist/yinling-model.js'
import {characterModel,setModelQuality} from './dist/character-model.js'
import {shippedFiles} from './dist/character-assets.js'
import {checkGait} from './extract-gait.mjs'

globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
const read=f=>readFileSync(new URL(f,import.meta.url)),V=()=>new T.Vector3(),cm=x=>(100*x).toFixed(2)+' cm'
const packed=name=>{
  const data=JSON.parse(gunzipSync(read('dist/art/'+name+'.bin')))
  delete data.images;delete data.textures
  for(const m of data.materials)for(const k in m)if(/map$/i.test(k))delete m[k]
  return new T.ObjectLoader().parse(data)
}
async function glb(file){
  const b=typeof file==='string'?readFileSync(file):file,{scene,animations}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'')
  scene.animations=animations;return scene
}
// Real vertices on the lower edge of each boot, in the frame of the model's root.
function boots(model){
  const {bones,bind}=readSkeleton(model)
  return ['right foot','left foot'].map(side=>{
    const rows=[]
    model.traverse(m=>{
      if(!m.isSkinnedMesh)return
      const id=m.skeleton.bones.indexOf(bones[side]),{position,skinIndex,skinWeight}=m.geometry.attributes
      if(id>=0)for(let i=0;i<position.count;i++){
        let w=0;for(let k=0;k<4;k++)if(skinIndex.getComponent(i,k)===id)w+=skinWeight.getComponent(i,k)
        if(w<.98)continue
        const p=V().fromBufferAttribute(position,i).applyMatrix4(m.bindMatrix)
        if(p.y<.05)rows.push(p.sub(bind[side]))
      }
    })
    assert(rows.length>7,side+' has a sole')
    return {bone:bones[side],rows:rows.length>900?rows.filter((_,i)=>i%Math.ceil(rows.length/900)===0):rows}
  })
}
const place=({bone,rows})=>rows.map(p=>p.clone().applyMatrix4(bone.matrixWorld))
const lowest=points=>points.reduce((a,b)=>b.y<a.y?b:a).y
// Movement of the vertices that bear on the floor in two neighbouring frames.
function slip(a,b,dx,dz){
  let least=Infinity
  for(let i=0;i<a.length;i++)if(a[i].y<.0005&&b[i].y<.0005)least=Math.min(least,Math.hypot(b[i].x-a[i].x+dx,b[i].z-a[i].z+dz))
  return least
}
// Only live campaign running asks for extra reach. Measure the *actual two GLBs*:
// a faster clock alone won't pass the step-distance or ankle-excursion checks.
function campaignRun(actor,model){
  const rows=boots(model),dt=1/120
  function trial(speed,reach){
    const p=actor.root.position;p.set(0,0,0);actor.pose(0,1,0)
    let previous,phase,first,last,beats=0,low=Infinity,short=Infinity,long=-Infinity
    const slipSamples=[]
    for(let i=0;i<480;i++){
      p.z+=speed*dt;actor.pose(i*dt,dt,speed,0,0,0,()=>0,speed,reach);actor.root.updateMatrixWorld(true)
      const feet=rows.map(place),next=actor.stride.phase
      if(i>=120){
        const ankle=rows[0].bone.getWorldPosition(V()).z-p.z
        short=Math.min(short,ankle);long=Math.max(long,ankle)
        if(Math.floor(2*phase)!==Math.floor(2*next)){first??={i,z:p.z};last={i,z:p.z};beats++}
        for(let k=0;k<2;k++){
          low=Math.min(low,lowest(feet[k]))
          const s=slip(previous[k],feet[k],0,0);if(Number.isFinite(s))slipSamples.push(s)
        }
      }
      phase=next;previous=feet
    }
    assert(beats>=8&&slipSamples.length>100&&low>-.002,'both feet strike the floor, not an airborne speed-up')
    slipSamples.sort((a,b)=>a-b)
    assert(slipSamples[Math.floor(.95*slipSamples.length)]<.001,'loaded boot must not skate')
    return {extent:long-short,step:(last.z-first.z)/(beats-1),cadence:(beats-1)/((last.i-first.i)*dt)}
  }
  assert.equal(explorationRunReach(1.69),1,'ordinary walk stays unchanged')
  assert.equal(explorationRunSpeed,5.4,'campaign sprint is 30% above the original 4.15 m/s')
  assert.equal(explorationRunReach(4.8),1.08,'keep the previous run at its original reach')
  const original=trial(4.15,1),old=trial(4.8,1.08),fresh=trial(explorationRunSpeed,explorationRunReach(explorationRunSpeed))
  assert(fresh.step>original.step*1.05&&fresh.extent>original.extent*1.05&&fresh.cadence>original.cadence*1.04,
    'keep the original campaign stride/cadence gains: '+JSON.stringify({original,fresh}))
  assert(fresh.step>old.step*1.03&&fresh.extent>old.extent*1.03&&fresh.cadence>old.cadence*1.04,
    'manual run should cover more ground per step *and* turn over faster: '+JSON.stringify({old,fresh}))
}

function loops(name,model,gait){
  const rows=boots(model),baked=bakeGait(model,gait),body=wear(createYinling(),model,gait),report=[]
  for(const [take,run] of [['Walk',0],['Run',1]]){
    const {speed,seconds,travel,frames}=baked[take],n=frames.length-1
    assert.deepEqual(frames[0],frames[n],name+' '+take+' closes its loop')
    assert(Math.abs(travel/seconds-speed)<1e-9,name+' '+take+' keeps the game speed')
    let previous,low=Infinity,high=0,slide=0,air=0,bearing=0
    for(let i=0;i<=n;i++){
      body.at(run,i/n);model.updateMatrixWorld(true)
      const now=rows.map(place),y=now.map(lowest)
      low=Math.min(low,...y);high=Math.max(high,Math.min(...y));if(Math.min(...y)>.012)air++
      if(previous)for(const k of [0,1]){const s=slip(previous[k],now[k],0,travel/n);if(s<Infinity){slide=Math.max(slide,s);bearing++}}
      previous=now
    }
    assert(bearing>n*(run?.3:.9),`${name} ${take}: only ${bearing} bearing samples in ${n} frames`)
    assert(low>-.004,`${name} ${take}: a boot sinks ${cm(-low)}`)
    assert(slide<.002,`${name} ${take}: a bearing boot slides ${cm(slide)} in 1/120 s`)
    if(run)assert(air>0,name+' leaves the ground when running')
    else assert(high<.006,`${name}: both boots are ${cm(high)} off the floor while walking`)
    report.push(`${take} ${travel.toFixed(2)} m / ${seconds.toFixed(2)} s, sink ${cm(Math.max(0,-low))}, slide ${cm(slide)}`)
  }
  console.log(`${name}: leg ${(100*body.scale).toFixed(0)}% of Yinling. ${report.join('; ')}`)
}
// A body with her own root and idle, or a released GLB on the hero's solver as in the game.
function plain(model,gait){
  const {root,pose,bones}=locomotion(model,gait)
  return {root,pose,bones}
}
async function released(id,file,gait,wanted=()=>true){
  const driver=createYinling(null),scene=await glb(file),{root}=driver
  const skin=characterModel(id,root,()=>{},()=>{},async()=>({scene,animations:scene.animations.filter(wanted)}))
  setModelQuality('1');assert(await skin.start())
  const stride=dress(skin,driver,gait,undefined,id==='akari'?nagiTravel:undefined),{bones}=readSkeleton(scene)
  return {root,bones,skin,stride,model:scene,pose(t,dt,speed,...rest){driver.pose(t,dt,speed,...rest);stride.walk(t,dt,speed)}}
}
// Starts, stops, turns and a flight of stairs through the actual controller.
function live(name,actor,model){
  const {root}=actor,rows=boots(model),dt=1/60
  const tread=.27,n=16,line=z=>Math.min(n,Math.max(0,z/tread)),floor=z=>Math.min(n,Math.max(0,Math.ceil(z/tread-1e-9)))*.16
  let time=0,v=0,last,sunk=0,jump=0,twitch=0,where='',held
  const tour=[[0,.5,0],[1.69,2,0],[0,.7,0],[4.15,1.5,0],[1.69,1,.6],[0,.5,0],[4.15,1.2,-.7],[0,.8,0]]
  const watched=['pelvis','head','right foot','left foot','right hand','left hand']
  // A clear boot is not enough on the descent. Track the metal at the base of Reverse Sand.
  const staff=model.getObjectByName('ReverseSand'),tip=[],point=V()
  if(staff){
    model.traverse(m=>{
      if(!m.isSkinnedMesh)return
      const index=m.skeleton.bones.indexOf(staff),{position,skinIndex,skinWeight}=m.geometry.attributes
      if(index<0)return
      for(let i=0;i<position.count;i++)if(position.getY(i)<.05&&skinIndex.getX(i)===index&&skinWeight.getX(i)>.98)
        tip.push(V().fromBufferAttribute(position,i).applyMatrix4(m.bindMatrix).applyMatrix4(m.skeleton.boneInverses[index]))
    })
    assert(tip.length,name+' has a staff tip')
  }
  function run(tour,ground,height,limit){
    for(const [wish,seconds,turn] of tour)for(let i=0;i<seconds*60;i++){
      v+=(wish-v)*(1-Math.exp(-13*dt));root.rotation.y+=turn*dt*2.4
      root.position.x+=Math.sin(root.rotation.y)*v*dt;root.position.z+=Math.cos(root.rotation.y)*v*dt
      root.position.y=ground?line(root.position.z)*.16:0
      const y=root.position.y,z=root.position.z,c=Math.cos(root.rotation.y),s=Math.sin(root.rotation.y)
      actor.pose(time+=dt,dt,v,turn,0,0,(a,b,t=true)=>ground?100*((t?floor:q=>line(q)*.16)(z+(b*c-a*s)*.01)-y):0,wish)
      root.updateMatrixWorld(true)
      for(const {bone,rows:r} of rows){
        for(const p of r){const q=p.clone().applyMatrix4(bone.matrixWorld);sunk=Math.max(sunk,height(q.z)-q.y)}
      }
      for(const p of tip){
        point.copy(p).applyMatrix4(staff.matrixWorld)
        assert(point.y>=height(point.z)-1e-5,name+' staff clips the floor at '+time.toFixed(3)+' s')
      }
      const now=watched.map(k=>root.worldToLocal(actor.bones[k].getWorldPosition(V())))
      if(last)now.forEach((p,k)=>{jump=Math.max(jump,p.distanceTo(last[k])/(k<2?.09:.42))})
      const turns=watched.map(k=>actor.bones[k].quaternion.clone())
      if(held)turns.forEach((q,k)=>{const a=q.angleTo(held[k]);if(a>twitch){twitch=a;where=watched[k]+' at '+time.toFixed(2)+' s'}})
      assert(now.every(p=>Number.isFinite(p.x+p.y+p.z)))
      last=now;held=turns
    }
    assert(sunk<limit,`${name}: boot ${cm(sunk)} into the ${ground?'stairs':'floor'}`)
    assert(jump<1,name+': the pose jumps between frames')
    assert(twitch<(actor.skin?.9:1.5),`${name}: ${where} turns ${twitch.toFixed(2)} rad in one frame`)
  }
  run(tour,false,()=>0,.012);const flat=sunk
  root.position.set(0,0,-1.5);root.rotation.y=0;v=0;last=held=null;sunk=0
  run([[0,.4,0],[1.69,3.6,0]],true,floor,.055)
  if(staff){
    root.position.set(0,.16*n,n*tread+1.5);root.rotation.y=Math.PI;v=0;last=held=null
    run([[0,.4,0],[1.69,4.6,0]],true,floor,.020)
    root.rotation.y=0
  }
  console.log(`${name}: starts, stops and turns within ${cm(flat)}, stairs within ${cm(sunk)}`)
}
// Idle, a card, then the walk again must leave each clip exactly as authored, and both hands
// must keep their distance from the weapon that the walk clip gives them.
function handover(name,{model,skin,stride,bones,root,pose}){
  const loose=bones.pelvis.parent.children.filter(o=>o.isBone&&o!==bones.pelvis),all=[]
  model.traverse(o=>{if(o.isBone)all.push(o)})
  const state=()=>all.map(o=>[...o.position.toArray(),...o.quaternion.toArray()])
  root.position.set(0,0,0);skin.sample('Idle',.4);const idle=state()
  const grips=()=>{model.updateMatrixWorld(true);return loose.flatMap(o=>['right hand','left hand'].map(k=>o.worldToLocal(bones[k].getWorldPosition(V()))))}
  for(const speed of [1.69,4.15]){
    // A swinging hand must leave the sheathed blade fixed to its own hanger.
    const blades=model.getObjectByName('Asanagi')?['Asanagi','Yunagi'].map(k=>model.getObjectByName(k)):[]
    const seated=()=>blades.map((blade,i)=>model.getObjectByName(i?'LeftHanger':'RightHanger').worldToLocal(blade.getWorldPosition(V())))
    let sockets
    for(let i=0;i<150;i++){
      pose(i/60,1/60,speed,0,0,0,()=>0,speed)
      if(blades.length&&i>=95){
        sockets??=seated()
        seated().forEach((p,j)=>assert(p.distanceTo(sockets[j])<1e-5,name+' moving blade inside sheath'))
      }
    }
    const now=grips(),{phase}=stride.body.clock,clip=speed<2?'Walk':'Run'
    skin.sample(clip,0,phase)
    if(loose.length)grips().forEach((p,i)=>assert(p.distanceTo(now[i])<.012,`${name} ${clip}: a hand is ${cm(p.distanceTo(now[i]))} off the weapon`))
    skin.sample('Idle',.4)
    state().forEach((row,i)=>row.forEach((x,k)=>assert(Math.abs(x-idle[i][k])<1e-5,name+': '+all[i].name+' keeps a trace of the walk')))
  }
}

const [file,setting]=process.argv.slice(2).filter(a=>!a.startsWith('--'))
if(file){
  const gait=setting?gaits[setting]:defineGait('new model'),label=file.split('/').at(-1)
  assert(gait,'Unknown gait '+setting+'. Known: '+Object.keys(gaits).join(', '))
  loops(label,await glb(file),gait)
  const body=await glb(file);live(label,plain(body,gait),body)
}else{
  checkGait()
  for(const file of ['Yinling-Field','Yinling']){
    const bytes=read('dist/art/yinling/'+file+'.glb')
    loops(file,await glb(bytes),gaits.yinling)
    const model=await glb(bytes)
    const actor=playableYinling({scene:model,animations:model.animations})
    live(file,{...actor,bones:readSkeleton(model).bones},model)
    campaignRun(actor,model)
  }
  assert(!joints.some(name=>hairName.test(name)),'hair belongs to each model, never to the shared walk')
  assert(Math.abs(strideLength(0)-1.5773)<.001&&Math.abs(strideLength(1)-2.7667)<.001)
  assert.throws(()=>defineGait('x',{speed:2}),/unknown gait setting/)
  assert.throws(()=>defineGait('x',{stride:3}),/outside/)
  assert.throws(()=>defineGait('x',{hold:['both']}),/hold lists/)
  // The older bodies stand in while a GLB loads, or if it cannot be read.
  for(const name of ['akari','tsubaki']){loops(name,packed(name),gaits[name]);const body=packed(name);live(name,plain(body,gaits[name]),body)}
  // Keep the legacy check and exercise the same exit on both shipped GLBs.
  function postExit(model,tier){
    const mixer=new T.AnimationMixer(model),run=flatRun(model,gaits.juzo),rows=boots(model)
    // The Full mesh packs the trouser stitching into the same material as the coat trim.
    const seam=[],edge=model.getObjectByName('Tunic_Dark_edge')
    if(tier==='full'){
      const {bones,bind}=readSkeleton(model),{position}=edge.geometry.attributes
      for(let i=0;i<position.count;i++){
        const p=V().fromBufferAttribute(position,i)
        if(Math.abs(p.x)<.235||p.y<.81||p.y>.88||p.z<.015||p.z>.025)continue
        const leg=p.x>0?'left thigh':'right thigh'
        seam.push({i,bone:bones[leg],offset:p.sub(bind[leg])})
      }
      assert(seam.length>=23,'missing upper trouser stitches')
    }
    mixer.clipAction(model.animations.find(a=>a.name==='Carry')).play()
    for(let i=0;i<130;i++){
      mixer.update(1/60);run(i*3/60);model.updateMatrixWorld(true)
      assert(rows.map(place).map(lowest).every(y=>Number.isFinite(y)&&y>-.004),'Juzo stays above the Field Post floor')
      for(const {i:vertex,bone,offset} of seam)
        assert(edge.getVertexPosition(vertex,V()).applyMatrix4(edge.matrixWorld).distanceTo(offset.clone().applyMatrix4(bone.matrixWorld))<.001,
          'Juzo trouser stitch follows the coat instead of the leg on exit, frame '+i)
    }
  }
  loops('juzo field-post floor',packed('awakening/juzo'),gaits.juzo)
  postExit(packed('awakening/juzo'))
  for(const id of Object.keys(gaits).filter(id=>id!=='yinling'))for(const tier of ['lite','full']){
    const parts=shippedFiles(id,tier).map(f=>read('dist/art/cast/'+f)),name=id+' '+tier
    const bytes=parts.length>1?gunzipSync(Buffer.concat(parts)):parts[0]
    loops(name,await glb(bytes),gaits[id])
    if(id==='juzo'){
      postExit(await glb(bytes),tier)
      const body=await glb(bytes)
      live(name,plain(body,gaits.juzo),body)
      continue
    }
    const actor=await released(id,bytes,gaits[id])
    live(name,actor,actor.model);handover(name,actor)
    actor.stride.stop();actor.skin.stop()
  }
  // A new model needs neither clip: legs, torso and free arms come from the shared walk.
  {
    const body=read('dist/art/cast/Sosuke-Field.glb'),actor=await released('sosuke',body,gaits.sosuke,a=>!/^(Walk|Run)$/.test(a.name))
    assert(!actor.skin.has('Walk'));live('sosuke without a walk clip',actor,actor.model);actor.skin.stop()
  }
  await import('./check-cast-release.mjs')
  // One source of movement. A new character registers in `gaits`; she does not bring legs.
  const drivers=new Set(['yinling.js','yinling-model.js','locomotion.js','game.js'])
  for(const f of readdirSync(new URL('dist/',import.meta.url)).filter(f=>f.endsWith('.js'))){
    const text=read('dist/'+f).toString()
    if(!drivers.has(f))assert(!/\bcreateYinling\s*\(/.test(text),f+' drives its own copy of the solver. Use locomotion() or wear()')
    // Released GLBs still contain a baked walk. Only dress() may fall back to it.
    if(!['locomotion.js','character-model.js'].includes(f))assert(!/\bgaitClip\b/.test(text),f+' plays the baked walk. Use dress()')
    if(f!=='yinling-model.js')assert(!/clipAction\([^)]*['"](Walk|Run)/.test(text),f+' plays its own walk. Use locomotion(), wear() or dress()')
  }
  console.log('PASS: one walk, one run, one solver. Boots measured on real vertices, both quality tiers.')
}
