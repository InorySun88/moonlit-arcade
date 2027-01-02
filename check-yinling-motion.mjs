// Yinling's battle motion on the real skeleton: every card she can play in practice, on all eight
// weapons, sampled at 120 Hz. `--report` prints the measurements behind the limits.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import {solidKit,clamp,lerp,fade,PI} from './dist/geometry.js'
import {arcAt,gesture,drawLength,score} from './dist/strikes.js'
import {K,steps,sample,stances,mirror} from './dist/kata.js'
import parts from './dist/sculta.json' with {type:'json'}
loadTestRules(f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8'))
const {G}=await import('./dist/rpg.js')
const {practice,disciplines}=await import('./dist/practice.js')
const {cues}=await import('./dist/duel.js')
const only=process.argv.find(a=>a.startsWith('--weapon='))?.slice(9) // one weapon, without the rest of the cast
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
// Both callers have updated the full pose already. Reuse that frame's mesh matrix
// rather than asking localToWorld to update the same parents for every sole vertex.
const ground=()=>soles.map(list=>{
  let low=Infinity
  for(const [mesh,i] of list)low=Math.min(low,mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).y)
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
  if(only&&d.family!==only&&school!=='prism')continue
  const demo=practice(rules,d.family)
  for(let index=0;index<d.cards.length;index++){
    demo.choose(school)
    const action={type:'play',index}
    let r=demo.dispatch(action)
    if(!r.ok){
      // Heavy cards and finishers ask for heat first.
      demo.choose(school)
      Object.assign(demo.state.battle,{heat:92,heatUsed:0,heatCap:200,sun:100,moon:100})
      r=demo.dispatch(action)
    }
    if(r.ok)for(const c of cues(r.events,action,false))if(c.kind==='strike'&&!c.magic)clips.push([school,c])
  }
}
assert(only||clips.length>150,'the practice schools still cover her cards')
// The opening practice hand misses later forms, airborne finishers and most gauge counts.
// Pass those events through the same scoring and staging as an actual play.
if(runtime){
  const add=(name,count)=>{
    const [id,suffix]=name.split('#'),air=suffix==='air'
    const events=[{type:'card-start',id,name:id,targets:['mark'],form:Number(suffix)||0,air,slam:air&&id==='arts_sleight_8'},
      ...Array.from({length:count},(_,i)=>({type:'damage',source:'player',target:'mark',hit:i+1,final:100}))]
    const c=cues(events,{type:'play'},false).find(c=>c.kind==='strike')
    assert.equal(steps(c,c.impact,null,hero).strikeClip,name,name+' × '+count)
    clips.push([count+' hits',c])
  }
  for(let form=2;form<=5;form++)add('katana_basic#'+form,form===5?3:1)
  add('katana_combo#air',5);add('arts_sleight_8#air',1)
  const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
  for(const [name,counts] of Object.entries({
    'katana_lotus_rain#multi':[2,4],katana_mirror_thousand:range(2,6),
    'arts_sleight_3#extra':range(2,50),'arts_sleight_4#extra':range(4,11),
    arts_twilight_4:[10],arts_twilight_6:[6],arts_twilight_9:[...range(2,10),12,14,16,18],
    arts_sleight_6:[6],arts_sleight_9:range(2,9)
  }))for(const n of counts)add(name,n)
}
const played=new Set()
if(!only||only==='daggers'){
  const [,c]=clips.find(([,c])=>c.id==='arts_swarm_10')
  assert(c.stage.routine.burial)
  assert.equal(c.span,10)
  assert.deepEqual(c.hits.map(h=>Math.round(h.at*30)),[113,126,142,155,165,174,182,191,240,242])
  let echoes
  for(let n=1;n<=5;n++){
    const demo=practice(rules,'daggers'),action={type:'play',index:disciplines.swarm.cards.indexOf(c.id)}
    demo.choose('swarm')
    Object.assign(demo.state.battle,{sun:100,moon:100})
    let ward=n===4?9999:0
    if(ward)Object.assign(demo.state.battle.enemies[0],{violet:ward,stage:{id:'test',buff:{}}})
    for(let i=0;i<n;i++)G.mirror.summon(demo.state)
    const r=demo.dispatch(action)
    assert(r.ok,r.reason)
    const sync=cues(r.events,action,false).find(clip=>clip.id===c.id)
    assert.equal(sync.span,c.span)
    const hits=sync.impacts
    assert.deepEqual(sync.hits.map(h=>h.at),c.hits.map(h=>h.at))
    assert.equal(hits.length,10*(1+n))
    for(const [i,h] of hits.entries()){
      assert.equal(h.combo,i+1)
      if(ward)assert.equal(h.violetLeft,ward-=h.violet)
      if(i)assert(Math.round(h.at*30)>Math.round(hits[i-1].at*30),'separate damage numbers on the 30 fps clock')
    }
    for(const lead of sync.hits){
      const row=hits.filter(h=>h.step===lead.step)
      assert.deepEqual(row.map(h=>h.shadowIndex||0),Array.from({length:n+1},(_,i)=>i))
      assert(row.slice(1).every(h=>h.final===Math.round(lead.final*.8)))
    }
    echoes=hits.filter(h=>h.shadowIndex).map(h=>({frame:Math.round(h.at*30),step:h.step,shadowIndex:h.shadowIndex}))
  }
  if(runtime){
    const {createBurial}=await import('./dist/burial.js')
    const {default:data}=await import('./dist/burial-motion.js')
    const shot=createBurial(hero.root.getObjectByName('YinlingRig').parent,undefined,5,echoes)
    const traces=[data.lead,data.twin].map(track=>new Float32Array(Uint8Array.from(atob(track[2]),c=>c.charCodeAt(0)).buffer))
    for(let f=0;f<=300;f++){
      shot.draw(f,{copies:1})
      for(const [n,actor] of [shot.heroine,shot.ghosts[0]].entries())if(actor.root.visible)
        for(const [hand,grip] of actor.grips.entries())
          assert(grip.position.distanceTo(v.fromArray(traces[n],18*f+hand*6))<.0001,'蝶葬 blade trace matches hand at '+f)
    }
    for(let f=0;f<=300;f++){
      shot.draw(f,{copies:5})
      for(const image of shot.ghosts)if(image.root.visible)
        for(const [hand,grip] of image.grips.entries())
          assert(grip.position.distanceTo(v.fromArray(image.trace,18*f+hand*6))<.0001,'shadow blade matches hand at '+f)
    }
    shot.draw(48,{copies:0})
    assert(shot.ghosts.every(g=>!g.root.visible&&g.grips.every(h=>!h.visible)))
    // The full shot replaces the old, shorter GLB take for this card.
    assert(!steps(c,c.impact,null,hero).strikeClip)
    played.add(c.id)
    shot.dispose()
  }
}
const reaches={katana:1.6,daggers:1.093,greatsword:1.83,hammer:1.514,spear:2.069,whip:2.398}
const grips={spear:[-20,162],hammer:[-20,84],greatsword:[-20,145]}
const worst={},note=(family,key,value,name)=>{
  const w=(worst[family]??={})
  if(!w[key]||value>w[key][0])w[key]=[+value.toFixed(3),name]
}
let frames=0
for(const [school,c] of clips)if(!only||c.family===only)for(const distance of [reaches[c.family]||0,2.9]){
  const {family}=c,name=`${school}/${c.id}${c.form?'#'+c.form:''} ${c.move}`,landing=c.ranged?2.9:reaches[family]
  const from=c.ranged?2.9:distance,first=c.impact,last=c.last,drawCut=c.move==='draw'&&family==='katana'&&!c.stage?.go.sheath
  if(c.form!==5){
    assert(c.track,name+' has her own motion')
    const times=c.track.keys.map(k=>k.t)
    assert(times.every((t,i)=>!i||t>times[i-1]),name+' keys run forward')
    assert(c.track.keys.every(k=>k.v.every(Number.isFinite)),name+' finite keys')
    // Damage, sound and Fujino's assist share these times.
    const plain={...c,hits:c.hits.map(h=>({...h})),track:undefined}
    score(plain)
    if(c.stage){
      // A routine may move a hit in time. It never adds, drops, reorders or renumbers one.
      assert.deepEqual(c.hits.map(h=>[h.type,h.target,h.hit]),plain.hits.map(h=>[h.type,h.target,h.hit]),name+' keeps the rules\' hits')
      assert(c.hits.every((h,i)=>h.at>0&&(!i||h.at>=c.hits[i-1].at)),name+' hits land in order')
      assert(c.impact===c.hits[0].at&&c.last===c.hits.at(-1).at&&c.span>c.last,name+' ends after its last hit')
      // 薄翼 now plays the already-authored seven-second #666 cut as an
      // ordinary active card. Pin that exact duration and all six authored
      // contact ticks, rather than loosening the normal motion time budget.
      if(c.id==='arts_swarm_3'){
        assert(c.stage.routine.thinWing&&!c.counter,name+' active ThinWing film')
        assert.equal(c.span,7,name+' retains original film duration')
        assert.deepEqual(c.hits.map(h=>Math.round(h.at*60)),[66,79,132,183,309,384],name+' retains exact six contacts')
      }else{
        assert(!c.stage.routine.thinWing,name+' only ThinWing owns the dedicated cut')
        assert(c.span<=(c.stage.routine.burial?10:c.ultimate?5.2:c.stage.marks.length>1?3.2:1.75),name+' takes too long '+c.span)
      }
      for(const [k,rows] of [...Object.entries(c.stage.go),...Object.entries(c.stage.cam)])
        assert(rows.every(([t,v],i)=>Number.isFinite(t+v)&&(!i||t>=rows[i-1][0])),name+' channel '+k)
      for(const t of [0,c.span]){
        const f=steps(c,t),turns=x=>Math.abs(x/(2*PI)-Math.round(x/(2*PI)))
        assert(f.lift<.001&&Math.abs(f.ahead)<.001&&Math.abs(f.side)<.001&&turns(f.turn)+turns(f.flip)+turns(f.roll)<.001,name+' starts and ends on her mark')
      }
    }else assert.deepEqual([c.hits.map(h=>h.at),c.impact,c.last,c.span],[plain.hits.map(h=>h.at),plain.impact,plain.last,plain.span],name+' keeps the shared timing')
    if(!c.ranged)for(const [i,t] of c.track.beats.entries())if(c.track.list[i].wind)
      assert.deepEqual([...sample(c.track,t)].map(x=>+x.toFixed(6)),[...c.track.list[i].hit].map(x=>+x.toFixed(6)),name+' passes through contact')
  }
  hero.resetFlow()
  let before=null,clock=1
  const frame=(age,strike)=>{
    const arc=strike&&c.form!==5?arcAt(c,age):null,g=arc?gesture(c,age):null
    const feet=strike?steps(c,age,g,hero):null
    if(feet?.strikeClip)played.add(feet.strikeClip)
    const flour=(t,a,b,d,e)=>fade(t,a,b)*(1-fade(t,d,e))
    const gather=drawCut&&strike?flour(age,0,first*.284,first-.143,first-.023):0,pivot=feet?.pivot||gather
    const sheath=!strike?null:c.form===5?drawLength(age):gather?.073+.927*fade(age,first-.147,first-.045):feet?.pivot?feet.drawn:null
    const m=hero.root;m.position.set(-(feet?.side||0),feet?.lift||0,-lerp(from,landing,feet?.forward||0)+(feet?.ahead||0))
    m.rotation.y=(feet?.turn||0)+(c.form===5?1.2*(feet?.pivot||0):0)
    const p={family,motionPose:g,arc,sheath,feet:gather?{...feet,pivot}:feet,
      kata:{clip:strike?c:null,age,key:strike?c:null,distance:from-landing}}
    hero.combat(clock,p)
    m.updateMatrixWorld(true)
    for(const b of bones)assert(Number.isFinite(b.quaternion.x+b.quaternion.w+b.position.y),name+' finite pose')
    return {feet,sheath,p}
  }
  for(let i=0;i<30;i++){clock+=1/120;frame(0,false)}
  for(let age=0;age<=c.span;age+=1/120,clock+=1/120){
    const {feet,sheath}=frame(age,true),low=ground(),lift=feet.lift
    frames++
    note(family,'sunk',-Math.min(...low),name+' @'+age.toFixed(2))
    if(!lift&&!(feet.rush*(from-landing)>1.4)&&!feet.flip&&!feet.roll)note(family,'floating',Math.min(...low),name+' @'+age.toFixed(2))
    const hands=hero.grip.getWorldPosition(new T.Vector3()).applyMatrix4(hero.root.matrixWorld.clone().invert())
    if(before)note(family,'handSpeed',hands.distanceTo(before)*120,name+' @'+age.toFixed(2))
    before=hands
    if(grips[family]&&!sample(c.track,age)[K.solo]){
      // The left palm may slide along the haft, but stays on it.
      const [near,far]=grips[family],on=hero.offhand.localToWorld(new T.Vector3(-1.67,-6.52,1.47))
      const {z}=hero.grip.worldToLocal(on)
      note(family,'slip',Math.max(near-z,z-far)/100,name+' @'+age.toFixed(2))
    }
    if(blade[family]&&sheath===null){
      note(family,'tipInFloor',-point(family).y,name+' @'+age.toFixed(2))
      if(family==='daggers')note(family,'tipInFloor',-point(family,hero.offhand).y,name+' off @'+age.toFixed(2))
    }
  }
  if(blade[family]&&(c.form!==5||runtime))for(const [i,t] of (c.track?.beats??c.hits.map(h=>h.at)).entries()){
    const {wind,hit}=c.track?.list[i]??{}
    // A cut that shows late, while she stands still, has no edge to measure.
    if(c.form!==5&&(!wind||['ax','ay','az'].every(k=>Math.abs(wind[K[k]]-hit[K[k]])<1)))continue
    const {p}=frame(t,true),far=hero.root.position.z>0?-1:1
    // A thrown blade reaches as far as it has flown.
    const main=far*(point(family).z+(p.trick?.z||0))
    const off=family==='daggers'?far*(point(family,hero.offhand).z+(p.offTrick?.z||0)):-9
    // The mark's body is about a third of a metre deep around the origin.
    note(family,'short',-Math.max(main,off)-.17,name+' hit '+i)
    // Nor may it pass beside the mark. Either knife will do.
    const beside=(grip,flown)=>Math.abs(point(family,grip).x+(flown?.x||0))
    note(family,'beside',Math.min(beside(hero.grip,p.trick),family==='daggers'?beside(hero.offhand,p.offTrick):9),name+' hit '+i)
  }
}
if(report)for(const [family,w] of Object.entries(worst))console.log(family,Object.entries(w).map(([k,[n,at]])=>`${k} ${n} (${at})`).join(', '))
// Metres and metres per second.
const limits={sunk:.004,floating:.01,tipInFloor:0,short:0,beside:.56,handSpeed:22,slip:0}
for(const [family,w] of Object.entries(worst))for(const [key,[value,name]] of Object.entries(w))
  assert(value<=limits[key],`${family} ${key} ${value} > ${limits[key]} in ${name}`)
if(only){console.log('PASS '+only+': '+clips.filter(([,c])=>c.family===only).length+' clips');process.exit(0)}
if(runtime)assert.equal(played.size,47,'all equipped strikes reached in practice')
assert.deepEqual(Object.keys(worst).sort(),[...families].sort(),'every weapon was played')
console.log(`Yinling's ${runtime?'Blender body':'procedural body'} motion: ${clips.length} clips, ${frames} frames, 8 weapons. Boots grounded, weapons clear of the floor, every cut arrives.`)

// ------------------------------------------------ hair
// The procedural driver keeps its standing hair, even when the model moves.
async function fixedHair(label,make,joint){
  const still=await make(),moving=await make(),floor=()=>0,flight=(x,z)=>Math.max(0,moving.root.position.z*100+z)*.6-moving.root.position.y*100
  const locks=h=>{const found=[];h.rig.traverse(o=>{if(o.isBone&&joint(o))found.push(o)});return found}
  const a=locks(still),b=locks(moving)
  assert(a.length>0,label+' has her hair joints');assert.equal(a.length,b.length)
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
for(const file of ['Yinling-Field','Yinling']){
  const actor=await runtimeHero(file),at=name=>actor.rig.getObjectByName(name),point=new T.Vector3()
  const joints=['Root_Hair','WaveMid','WaveLock2','WaveR2','WaveL2','BowKnot','HemR1','HemL1','HemR6','HemL6']
  const y=name=>at(name).getWorldPosition(point).y
  function pose(t,speed){
    actor.pose(t,1/60,speed)
    return Object.fromEntries(joints.map(n=>[n,at(n).quaternion.clone()]))
  }
  const idle=pose(0,0)
  for(const [speed,frames] of [[1.69,56],[4.15,40]]){
    for(let i=0;i<120;i++)actor.pose(i/60,1/60,speed)
    const cycle=Array.from({length:frames},(_,i)=>{
      const row=pose(2+i/60,speed)
      // The rear camera should see the bow above all three sets of locks.
      if(speed===4.15)assert(y('BowKnot')-Math.max(y('WaveLock2'),y('WaveR2'),y('WaveL2'))>.09,file+' hair hides bow')
      return row
    })
    for(const n of joints)
      assert(cycle.some(row=>row[n].angleTo(cycle[0][n])>.025),file+' frozen '+n+' at '+speed)
    if(speed===4.15){
      assert(cycle.some(row=>row.WaveR2.angleTo(row.WaveL2)>.2),file+' side locks move in unison')
      assert(cycle.some(row=>row.HemR6.angleTo(row.HemL6)>.2),file+' panels move in unison')
    }
  }
  for(let i=1;i<180;i++)actor.pose(i/60,1/60,0)
  const rest=pose(3,0)
  for(const n of joints)assert(rest[n].angleTo(idle[n])<.001,file+' did not settle '+n)
}
assert((await fixedHair('procedural',async()=>createYinling(null),o=>hairName.test(o.name))).joints>=9)
console.log('Yinling’s locks and skirt follow her stride and settle at rest. Shared hair stays independent.')
// The rest of the cast borrows this walk.
if(!runtime)await import('./check-locomotion.mjs')
