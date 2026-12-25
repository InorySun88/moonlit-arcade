// Yinling's battle motion on the real skeleton: every card she can play in practice, on all eight
// weapons, sampled at 120 Hz. `--report` prints the measurements behind the limits.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import {solidKit,clamp,lerp,fade,PI} from './dist/geometry.js'
import {arcAt,gesture,drawLength,score} from './dist/strikes.js'
import {steps,sample,stances,mirror} from './dist/kata.js'
import parts from './dist/sculta.json' with {type:'json'}
loadTestRules(f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8'))
const {G}=await import('./dist/rpg.js')
const {practice,disciplines}=await import('./dist/practice.js')
const {cues}=await import('./dist/duel.js')
const report=process.argv.includes('--report'),runtime=process.argv.includes('--runtime')

const families=['katana','daggers','greatsword','hammer','spear','bow','whip','special']
// --runtime reuses this entire 120 Hz acceptance matrix on the actual visible
// Blender boots and equipped grips, not just the lightweight control skeleton.
async function runtimeHero(file='Yinling-Field'){
  globalThis.self??=globalThis
  // JPEG bytes and actual GPU texture decoding are checked by the runtime and browser tests.
  globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
  const {GLTFLoader}=await import('./dist/vendor/GLTFLoader.js')
  const {playableYinling}=await import('./dist/yinling-model.js')
  const buf=readFileSync(new URL('./dist/art/yinling/'+file+'.glb',import.meta.url))
  return playableYinling(await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),''))
}
const tex=Object.fromEntries(portraitMaps.map(key=>[key.split('-').at(-1),new T.Texture()]))
const hero=runtime?await runtimeHero():createYinling(tex,solidKit(parts)),scene=new T.Scene()
scene.add(hero.root);hero.root.updateMatrixWorld(true)
const soles=[[],[]],v=new T.Vector3(),tip=new T.Vector3(),bones=[]
hero.root.traverse(o=>{
  if(o.isBone)bones.push(o)
  if(!o.isSkinnedMesh||runtime&&(!o.visible||!o.layers.isEnabled(0)))return
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)<(runtime?.012:1.2))soles[p.getX(i)<0?0:1].push([o,i])
})
for(const [i,list] of soles.entries())soles[i]=list.filter((_,k)=>k%Math.ceil(list.length/90)===0)
const ground=()=>soles.map(list=>{
  let low=Infinity
  for(const [mesh,i] of list)low=Math.min(low,mesh.localToWorld(mesh.getVertexPosition(i,v)).y)
  return low
})
const blade={katana:.92,daggers:.54,greatsword:1.43,hammer:.99,spear:1.61}
const point=(family,grip=hero.grip)=>tip.set(0,0,blade[family]*100).applyMatrix4(grip.matrixWorld)

// ------------------------------------------------ stances
const seen=[]
for(const family of families){
  for(const state of [{},{guard:1},{cast:1},{cast:1,ward:true},{dodge:1},{hit:1},{draw:1},{win:1},{fall:1}]){
    hero.resetFlow();hero.root.position.set(0,0,0);hero.root.rotation.set(0,0,0)
    hero.combat(2.7,{family,...state,kata:{clip:null,key:null}});hero.root.updateMatrixWorld(true)
    const name=family+' '+JSON.stringify(state),low=ground()
    assert(Math.min(...low)>-.012&&Math.min(...low)<.012,name+' stands on the floor '+low)
    if(blade[family])assert(point(family).y>-.02,name+' weapon clears the floor '+tip.y)
    if(state.fall)assert(hero.head.getWorldPosition(v).y<1.2,name+' collapses')
    if(!Object.keys(state).length)seen.push([family,bones.map(b=>b.quaternion.clone())])
  }
}
for(const [i,[a,p]] of seen.entries())for(const [b,q] of seen.slice(i+1)){
  const apart=p.reduce((sum,x,k)=>sum+x.angleTo(q[k]),0)
  assert(apart>1.2,`${a} and ${b} stand alike (${apart.toFixed(2)})`)
}
for(const row of Object.values(stances.guard))assert.deepEqual([...mirror(mirror(row))],[...row],'mirrored twice is unchanged')

// ------------------------------------------------ every clip
const rules=G.newGame(178,'all-cards'),clips=[]
for(const [school,d] of Object.entries(disciplines)){
  const demo=practice(rules,d.family)
  for(let index=0;index<d.cards.length;index++){
    demo.choose(school)
    const action={type:'play',index},r=demo.dispatch(action)
    if(r.ok)for(const c of cues(r.events,action,false))if(c.kind==='strike'&&!c.magic)clips.push([school,c])
  }
}
assert(clips.length>150,'the practice schools still cover her cards')
const reaches={katana:1.6,daggers:1.093,greatsword:1.83,hammer:1.514,spear:2.069,whip:2.398}
const worst={},note=(family,key,value,name)=>{
  const w=(worst[family]??={})
  if(!w[key]||value>w[key][0])w[key]=[+value.toFixed(3),name]
}
let frames=0
const pelvis=bones.find(b=>b.name==='pelvis'),sash=bones.filter(b=>/^(left|right) tail$/.test(b.name))
assert(pelvis&&sash.length===2)
for(const [school,c] of clips)for(const distance of [reaches[c.family]||0,2.9]){
  const {family}=c,name=`${school}/${c.id}${c.form?'#'+c.form:''} ${c.move}`,landing=c.ranged?2.9:reaches[family]
  const from=c.ranged?2.9:distance,first=c.impact,last=c.last,drawCut=c.move==='draw'&&family==='katana'
  if(c.form!==5){
    assert(c.track,name+' has her own motion')
    const times=c.track.keys.map(k=>k.t)
    assert(times.every((t,i)=>!i||t>times[i-1]),name+' keys run forward')
    assert(c.track.keys.every(k=>k.v.every(Number.isFinite)),name+' finite keys')
    // Damage, sound and Fujino's assist share these times.
    const plain={...c,hits:c.hits.map(h=>({...h})),track:undefined}
    score(plain)
    assert.deepEqual([c.hits.map(h=>h.at),c.impact,c.last,c.span],[plain.hits.map(h=>h.at),plain.impact,plain.last,plain.span],name+' keeps the shared timing')
    if(!c.ranged)for(const [i,t] of c.track.beats.entries())
      assert.deepEqual([...sample(c.track,t)].map(x=>+x.toFixed(6)),[...c.track.list[i].hit].map(x=>+x.toFixed(6)),name+' passes through contact')
  }
  hero.resetFlow()
  let before=null,clock=1
  const frame=(age,strike)=>{
    const arc=strike&&c.form!==5?arcAt(c,age):null,g=arc?gesture(c,age):null
    const feet=strike?steps(c,age,g):null
    const flour=(t,a,b,d,e)=>fade(t,a,b)*(1-fade(t,d,e))
    const gather=drawCut&&strike?flour(age,0,first*.284,first-.143,first-.023):0,pivot=feet?.pivot||gather
    const sheath=!strike?null:c.form===5?drawLength(age):gather?.073+.927*fade(age,first-.147,first-.045):null
    const m=hero.root;m.position.set(feet?.side||0,feet?.lift||0,-lerp(from,landing,feet?.forward||0))
    m.rotation.y=(feet?.turn||0)+(c.form===5?1.2*(feet?.pivot||0):0)
    hero.combat(clock,{family,motionPose:g,arc,sheath,feet:gather?{...feet,pivot}:feet,
      kata:{clip:strike?c:null,age,key:strike?c:null,distance:from-landing}})
    m.updateMatrixWorld(true)
    for(const b of bones)assert(Number.isFinite(b.quaternion.x+b.quaternion.w+b.position.y),name+' finite pose')
    return {feet,sheath}
  }
  for(let i=0;i<30;i++){clock+=1/120;frame(0,false)}
  for(let age=0;age<=c.span;age+=1/120,clock+=1/120){
    const {feet,sheath}=frame(age,true),low=ground(),lift=feet.lift
    frames++
    for(const tail of sash)note(family,'sash',pelvis.rotation.x+tail.rotation.x,name+' @'+age.toFixed(2))
    note(family,'sunk',-Math.min(...low),name+' @'+age.toFixed(2))
    if(!lift&&!(feet.rush*(from-landing)>1.4)&&!feet.flip)note(family,'floating',Math.min(...low),name+' @'+age.toFixed(2))
    const hands=hero.grip.getWorldPosition(new T.Vector3()).applyMatrix4(hero.root.matrixWorld.clone().invert())
    if(before)note(family,'handSpeed',hands.distanceTo(before)*120,name+' @'+age.toFixed(2))
    before=hands
    if(blade[family]&&sheath===null){
      note(family,'tipInFloor',-point(family).y,name+' @'+age.toFixed(2))
      if(family==='daggers')note(family,'tipInFloor',-point(family,hero.offhand).y,name+' off @'+age.toFixed(2))
    }
  }
  if(blade[family]&&c.form!==5)for(const [i,t] of c.track.beats.entries()){
    frame(t,true)
    const main=point(family).z
    const off=family==='daggers'?point(family,hero.offhand).z:-9
    // The mark's body is about a third of a metre deep around the origin.
    note(family,'short',-Math.max(main,off)-.17,name+' hit '+i)
  }
}
if(report)for(const [family,w] of Object.entries(worst))console.log(family,Object.entries(w).map(([k,[n,at]])=>`${k} ${n} (${at})`).join(', '))
// Metres and metres per second. Sash: how far it may rise behind her, in radians from hanging down.
const limits={sunk:.004,floating:.01,tipInFloor:0,short:0,handSpeed:22,sash:.601}
for(const [family,w] of Object.entries(worst))for(const [key,[value,name]] of Object.entries(w))
  assert(value<=limits[key],`${family} ${key} ${value} > ${limits[key]} in ${name}`)
assert.deepEqual(Object.keys(worst).sort(),[...families].sort(),'every weapon was played')
console.log(`Yinling's ${runtime?'Blender body':'procedural body'} motion: ${clips.length} clips, ${frames} frames, 8 weapons. Boots grounded, weapons clear of the floor, every cut arrives.`)

// ------------------------------------------------ hair
// Her hair keeps its standing shape on the move: every joint matches a second Yinling who stands
// still at the same moment. Running may only tip the whole of it by one constant angle.
async function fixedHair(label,make,joint){
  const still=await make(),moving=await make(),floor=()=>0,flight=(x,z)=>Math.max(0,moving.root.position.z*100+z)*.6-moving.root.position.y*100
  const locks=h=>{const found=[];h.rig.traverse(o=>{if(o.isBone&&joint(o))found.push(o)});return found}
  const a=locks(still),b=locks(moving)
  assert(a.length>=9,label+' has her hair joints');assert.equal(a.length,b.length)
  const name=o=>o.userData.name||o.name
  let t=0,v=0,tipped=0
  for(const [take,wish,seconds,turn,ground] of [['stand',0,.6,0],['walk',1.69,1.5,0],['run',4.15,1.8,0],['turn',4.15,.8,.8],
    ['stop',0,.8,0],['turn on the spot',0,.6,.7],['start',4.15,.4,0],['stairs',1.69,1.5,0,flight],['stop',0,1.5,0]]){
    for(let i=0;i<seconds*60;i++){
      t+=1/60;v+=(wish-v)*(1-Math.exp(-13/60))
      moving.root.position.z+=v/60;moving.root.position.y=ground?Math.max(0,moving.root.position.z)*.6:0
      still.pose(t,1/60,0,0,0,0,floor,0);moving.pose(t,1/60,v,turn,0,0,ground||floor,wish)
      for(const [k,o] of b.entries()){
        const apart=o.quaternion.angleTo(a[k].quaternion)
        if(name(o)==='nape'){assert(apart<=.2001,label+' '+take+' tips her hair '+apart);if(take==='run'&&i>60)tipped=Math.max(tipped,Math.abs(apart-.2))}
        else assert(apart<.001,`${label} ${take}: ${name(o)} leaves its standing shape by ${apart}`)
      }
    }
    if(take==='stop')moving.root.position.set(0,0,0)
  }
  return {joints:a.length,tipped}
}
const {hairName}=await import('./dist/yinling-model.js')
const model=o=>hairName.test(o.userData.name||'') // the export's own bones, not the solver's
for(const file of ['Yinling-Field','Yinling']){
  const {joints,tipped}=await fixedHair(file,()=>runtimeHero(file),model)
  assert(joints===19&&tipped<.01,file+' hair sways in a steady run '+tipped)
}
await fixedHair('procedural',async()=>createYinling(null),o=>hairName.test(o.name))
console.log('Hair keeps its standing shape through walk, run, turns, stops and stairs.')

// ------------------------------------------------ sash
// Skin the real sash and hair of both exports. Seen from behind, a sash tail that lies over her
// hair has come out through the locks. A few vertices may touch the tips; it must still stream.
async function sashBelowHair(file){
  const hero=await runtimeHero(file),find=name=>{let out;hero.root.getObjectByName('Yinling playable model').traverse(o=>{if(o.userData.name===name||o.name===name)out=o});return out}
  const owned=wanted=>{
    const list=[]
    hero.rig.traverse(o=>{
      if(!o.isSkinnedMesh||!o.visible||!o.layers.isEnabled(0))return
      const {skinIndex:joint,skinWeight:weight}=o.geometry.attributes
      for(let i=0;i<joint.count;i++){
        let sum=0
        for(let j=0;j<4;j++)if(wanted.test(o.skeleton.bones[joint.getComponent(i,j)].userData.name))sum+=weight.getComponent(i,j)
        if(sum>.5)list.push([o,i])
      }
    })
    return list
  }
  const locks=owned(/^(nape|hair|ends|lock\.\d|(left|right) (curls|lock\.\d|wisp))$/),tails=owned(/^(left|right) (tail|tip|silk\.\d|flounce)$/)
  assert(locks.length>1000&&tails.length>500,file+' has her hair and her sash')
  const back=new Map(),cell=()=>Math.round(v.x/.02)*1000+Math.round(v.y/.02),found={}
  const place=([mesh,i])=>hero.root.worldToLocal(mesh.localToWorld(mesh.getVertexPosition(i,v)))
  let t=0,speed=0
  for(const [take,wish,seconds,turn,slope] of [['stand',0,.5,0,0],['walk',1.69,2,0,0],['walk to run',4.15,.5,0,0],['run',4.15,1.6,0,0],
    ['turn',4.15,.8,.8,0],['turn back',4.15,.8,-.8,0],['run to walk',1.69,.5,0,0],['stop',0,.6,0,0],['stairs up',4.15,1.2,0,.6],['stop',0,.6,0,0],['stairs down',4.15,1.2,0,-.6]]){
    hero.root.position.set(0,0,0)
    for(let i=0;i<seconds*60;i++){
      t+=1/60;speed+=(wish-speed)*(1-Math.exp(-13/60))
      const {position}=hero.root;position.z+=speed/60;position.y=position.z*slope
      hero.pose(t,1/60,speed,turn,0,0,slope?(x,z)=>(position.z*100+z)*slope-position.y*100:()=>0,wish)
      if(i%4)continue
      hero.root.updateMatrixWorld(true);back.clear()
      for(const lock of locks){place(lock);back.set(cell(),Math.min(back.get(cell())??9,v.z))}
      let through=0
      for(const tail of tails){place(tail);if(v.z<(back.get(cell())??-9))through++}
      const row=found[take]??={through:0,trail:9}
      row.through=Math.max(row.through,through/tails.length)
      for(const side of ['left','right'])row.trail=Math.min(row.trail,-hero.root.worldToLocal(find(side+' silk.6').getWorldPosition(v)).z)
    }
  }
  if(report)console.log(file,Object.entries(found).map(([k,r])=>`${k} ${(r.through*100).toFixed(1)}% through, ${r.trail.toFixed(2)} m behind`).join('; '))
  for(const [take,{through}] of Object.entries(found))assert(through<=.03,`${file} ${take}: ${(through*100).toFixed(1)}% of her sash comes out through her hair`)
  assert(found.run.trail>.4,file+' sash still streams behind her in a run '+found.run.trail)
}
for(const file of ['Yinling-Field','Yinling'])await sashBelowHair(file)
console.log('Her sash streams below her hair, on both models.')
// The rest of the cast borrows this walk.
if(!runtime)await import('./check-locomotion.mjs')
