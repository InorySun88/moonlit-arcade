// Two enemies on the real stage. A staged card may only move the ones it hits, and only when it hits
// them. A floating bystander keeps floating, and the rules alone decide who stays on the floor.
import assert from 'node:assert/strict'
import {setImmediate as yieldBetweenCases} from 'node:timers/promises'
import {checkThunderFooting,checkThunderBowContinuation} from './check-thunder-footing.mjs'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {playableYinling} from './dist/yinling-model.js'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js'),{createDuel,cues}=await import('./dist/duel.js')
const noop=()=>{},report=process.argv.includes('--report')
globalThis.document??={querySelector:()=>null}
const world=JSON.parse(read('rules/world-map.json')),area=JSON.parse(read('area.json'))

// Only the shipped rig applies the attack's root track on top of the card's staging.
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
const glb=readFileSync(new URL('./dist/art/yinling/Yinling-Field.glb',import.meta.url))
const field=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
// One stage for every play, as in the game. A new one each time would fill the memory.
const motion={checked:true},theatre=(()=>{
  const scene=new T.Scene(),tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),hero=playableYinling(field)
  scene.add(hero.root)
  const camera=new T.PerspectiveCamera(46,1.62,.035,180)
  return {scene,hero,camera,duel:createDuel({scene,hero,tex,motion,camera,
    trip:createJourney(world,buildMap(area),null,221,'all-cards'),distance:{valueAsNumber:1.62},world:{stages:[172,268]},
    lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})}
})()

const {checkDuelTravel,checkGroundRoutes,checkBorrowedFooting,checkBowTransfer,checkThunderRetargetClearance,checkLiveSettlementFooting,checkOpeningActionLens}=await import('./check-duel-footing.mjs')
checkGroundRoutes()
const footingOpts={G,createJourney,world,map:buildMap(area),...theatre,motion}
if(process.argv.includes('--footing')){
  // One mode/card argument also allows a complete matrix in small isolated processes.
  const key=process.argv[process.argv.indexOf('--footing')+1]
  if(key?.includes('/mirror-'))checkBorrowedFooting(footingOpts,key)
  else if(key?.includes('/bow-from-'))checkBowTransfer(footingOpts,key)
  else if(key?.includes('/retarget-clear-'))checkThunderRetargetClearance(footingOpts,key)
  else if(key?.includes('/settlement-'))checkLiveSettlementFooting(footingOpts,key)
  else if(key?.startsWith('camera/'))checkOpeningActionLens(footingOpts,(await import('./dist/practice.js')).practice,key)
  else await checkDuelTravel(footingOpts,key)
  process.exit(0)
}
// `as`: the rules play one card and the stage shows another. Some finishers only follow others.
async function play(family,school,card,air,as,opts={}){
  const trip=createJourney(world,buildMap(area),null,221,'all-cards')
  trip.begin();const s=trip.state;G.awardXP(s,1e7)
  assert(G.dispatch(s,{type:'armWeapon',family}).ok)
  assert(G.dispatch(s,{type:'katanaPreset',key:school,family}).ok,school)
  assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:opts.monsters||['court_thread','court_tide']}).ok)
  const b=s.battle
  for(const e of b.enemies){e.hp=e.maxhp=1e6;e.airborne=air}
  G.loadEnemy(s,0)
  function hand(...cards){
    b.draw.push(...b.hand.splice(0))
    for(const id of cards){
      const i=b.draw.findIndex(k=>G.katana.origin(s,k)===id)
      assert(i>=0,id+' is in the deck');b.hand.push(b.draw.splice(i,1)[0])
    }
  }
  Object.assign(b,{heat:120,heatCap:300,sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn})
  const {scene,hero,duel}=theatre
  motion.checked=opts.motion!==false
  const prior=new Set(scene.children)
  // Observe the real presentation boundary, not the routine's predicted target list.
  const probe=opts.probe,shown=[],observed=[],each=v=>b.enemies.map(()=>v),lowDuring=each(Infinity),beforeContact=each(Infinity)
  const ids=b.enemies.map(e=>e.instanceId),contacts=new Set()
  // How far each enemy is moved before this card has hurt it: for the whole card if it dodges.
  const hurt=new Set(),pushed=each(0),lifted=each(-1),tilted=each(0)
  let hurtAt=Infinity,aftermath=0
  const signature=h=>[h.type,h.target,h.hit,h.hp||0,h.shield||0,h.violet||0,!!h.slam]
  let clip=null,frames=0
  duel.begin(new Proxy({beat(c){clip=c},hit(h){
    if(h.type==='damage'&&h.target)shown.push(h.target)
    if(h.target&&clip?.kind==='strike')opts.seen?.(h,ids.indexOf(h.target))
    if(h.type==='damage'&&(h.hp>0||h.shield>0||h.violet>0)){hurt.add(h.target);hurtAt=clock}
    if(probe&&clip?.kind==='strike'&&clip.id===probe.id){
      observed.push(signature(h))
      if(h.type==='damage'&&h.hit===probe.last)contacts.add(h.target)
    }
  }},{get:(o,k)=>o[k]??noop}),trip);duel.skip()
  if(opts.firstPerson)duel.switchView()
  const parts=o=>{let n=0;o.traverse(()=>n++);return n}
  const roots=scene.children.filter(o=>!prior.has(o)&&o.isGroup).sort((a,b)=>parts(b)-parts(a)).slice(0,b.enemies.length).sort((a,b)=>scene.children.indexOf(a)-scene.children.indexOf(b))
  let clock=0
  const step=()=>duel.update(clock+=1/120,1/120)
  assert.equal(roots.length,b.enemies.length,'every enemy model is on stage')
  const settle=()=>{for(let i=0;i<180;i++)step()}
  settle()
  const action={type:'play',index:0}
  if(opts.pick)G.selectEnemy(s,opts.pick)
  if(opts.launchBoth){
    for(const [i,id] of ids.entries()){
      G.selectEnemy(s,i);hand('arts_zenith_1')
      const launched=trip.dispatch(action)
      assert(launched.ok&&launched.events.some(e=>e.type==='damage'&&e.launch&&e.target===id),'晨星 must launch '+id)
      duel.run(launched.events,action)
      for(let frame=0;duel.locked&&frame<2400;frame++)step()
      assert(!duel.locked);settle()
    }
    G.selectEnemy(s,0);shown.length=0
  }
  for(const i of [opts.evade??[]].flat())b.enemies[i].states.push({id:'evasion',chance:1,remaining:2})
  hand(card,...(opts.extra||[]))
  if(opts.fullBrew)b.brew=5 // Fully mixed elixir cards reach every enemy.
  const start=roots.map(o=>o.position.y),result=trip.dispatch(action)
  assert(result.ok,card+' '+result.reason)
  // One blow turned into a dodge.
  if(opts.turn)result.events=result.events.map(h=>h.type==='damage'&&opts.turn(h,ids.indexOf(h.target))?{...h,type:'evade',hp:0,shield:0,violet:0}:h)
  // Hit first, dodged from then on.
  if(opts.dodgeAfter)result.events=result.events.map(h=>h.type==='damage'&&h.hit>opts.dodgeAfter?{...h,type:'evade',hp:0,shield:0,violet:0}:h)
  const hit=b.enemies.map(e=>result.events.some(h=>h.type==='damage'&&h.target===e.instanceId))
  const rules=JSON.stringify(s)
  duel.run(as?result.events.map(e=>e.id===card?{...e,id:as}:e):result.events,action)
  const low=each(9),early=each(9),from=roots.map(o=>o.position.clone());let first=null
  hurt.clear();hurtAt=Infinity
  for(let i=0;duel.locked&&i<2400;i++){
    if(clip?.loadingFilm){
      await clip.loadingFilm
      assert(clip.film,card+' loads its cinematic')
    }
    const watching=probe&&clip?.kind==='strike'&&clip.id===probe.id
    step();opts.each?.(scene,roots)
    if(watching){
      frames++
      for(const [k,o] of roots.entries()){
        lowDuring[k]=Math.min(lowDuring[k],o.position.y)
        if(!contacts.has(ids[k]))beforeContact[k]=Math.min(beforeContact[k],o.position.y)
      }
    }
    // Any real recoil is over by then: whatever still moves her was no hit.
    if(clock-hurtAt>.8)aftermath=Math.max(aftermath,Math.hypot(roots[0].position.x-from[0].x,roots[0].position.z-from[0].z))
    for(const [k,o] of roots.entries()){
      if(!hurt.has(ids[k])){
        pushed[k]=Math.max(pushed[k],Math.hypot(o.position.x-from[k].x,o.position.z-from[k].z))
        lifted[k]=Math.max(lifted[k],o.position.y-from[k].y)
        tilted[k]=Math.max(tilted[k],Math.abs(o.rotation.x)+Math.abs(o.rotation.z))
      }
      low[k]=Math.min(low[k],o.position.y)
      if(!first)early[k]=Math.min(early[k],o.position.y)
    }
    if(clip?.kind==='strike'&&clip.cursor>0)first??=clip.id
  }
  assert(!duel.locked,card+' ends')
  assert.deepEqual(shown.sort(),result.events.filter(h=>h.type==='damage'&&h.target).map(h=>h.target).sort(),card+' shows each damage once, on its own target')
  assert.equal(JSON.stringify(s),rules,card+' is only a picture of what the rules decided')
  for(let i=0;i<180;i++)step()
  const end=roots.map(o=>o.position.y),floats=b.enemies.map(e=>!!e.airborne)
  if(opts.firstPerson)duel.switchView()
  duel.close()
  if(probe){
    let watch=false
    const expected=[]
    for(const h of result.events){
      if(h.type==='card-start')watch=h.id===probe.id
      if(watch&&['damage','evade','miss','dodge'].includes(h.type))expected.push(signature(h))
    }
    assert(frames>20&&expected.length,probe.id+' must actually play')
    assert.deepEqual(observed,expected,probe.id+' must show the original targets, order, HP, shields and slams')
  }
  return {start,low,early,end,hit,floats,observed,lowDuring,beforeContact,ids,pushed,lifted,tilted,aftermath}
}
// Let canceled model loads finish after a closed case, not during simulated frames or linked moves.

// Sample after duel.update because the HUD reports damage before the frame's final pose.
for(const air of [true,false]){
  const hits=[],heights=[],times=air?[440,740,1000,1300,1680]:[440,820]
  const r=await play('katana','oboro','katana_combo',air,null,{
    monsters:['court_thread'],probe:{id:'katana_combo',last:times.length},
    seen(h){if(h.type==='damage')hits.push({frame:heights.length,at:Math.round(h.at*1000)})},
    each(){heights.push(theatre.hero.root.position.y)}
  })
  assert.deepEqual(hits.map(h=>h.at),times,'漩涡 hit clock')
  assert.equal(r.start[0]>1,air,'漩涡 target starts at the requested height')
  if(air)assert(r.lowDuring[0]>1,'漩涡 target stays airborne')
  const valid=y=>air?y>.75&&y<.9:Math.abs(y)<.01
  for(const {frame,at} of hits)assert(valid(heights[frame]),'漩涡 at '+at+' ms: root y='+heights[frame])
  assert(heights.slice(hits[0].frame,hits.at(-1).frame+1).every(valid),'漩涡 keeps its height between blows')
  assert(Math.abs(heights.at(-1))<.01,'漩涡 ends on the ground')
  if(report)console.log('漩涡',air?'air':'ground',hits.map(h=>heights[h.frame].toFixed(3)))
  await yieldBetweenCases()
}

// Molten Gold paints the ground at every target even if all four fit in one rules beat.
// Observe the first visible frame: a three-slot ring would overwrite an earlier target before drawing.
for(const motion of [true,false]){
  let cracks,coverage
  const r=await play('special','elixir','arts_elixir_8',false,null,{motion,fullBrew:true,
    monsters:['mob_0_0','mob_0_1','mob_0_2','mob_0_0'],probe:{id:'arts_elixir_8',last:1},
    each(scene,roots){
      if(coverage)return
      if(!cracks){cracks=[];scene.traverse(o=>{if(o.name==='crack')cracks.push(o)})}
      const active=cracks.filter(o=>o.visible)
      if(!active.length)return
      coverage=roots.map(r=>active.filter(o=>Math.hypot(o.position.x-r.position.x,o.position.z-r.position.z)<.4&&Math.abs(o.position.y-.026)<.001).length)
    }})
  assert.equal(new Set(r.observed.map(h=>h[1])).size,4,'流金 reaches all four combatants')
  assert.deepEqual(coverage,[1,1,1,1],'流金 needs a separate first-frame floor crack at every target')
  await yieldBetweenCases()
}

// Read the real cinematic buffers, skipping only browser image decoding.
const savedFetch=globalThis.fetch,savedTexture=T.TextureLoader.prototype.loadAsync
globalThis.fetch=async(url,opts)=>String(url).endsWith('.bin')?new Response(readFileSync(url)):savedFetch(url,opts)
T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
const cards=[['katana','oboro','katana_swallow'],['katana','lotus','katana_lotus_pluck','katana_lotus_crown'],['katana','lotus','katana_lotus_pluck','katana_mirror_shatter'],['katana','lotus','katana_lotus_pluck','katana_mirror_thousand'],
  ['greatsword','oath','arts_oath_9'],['greatsword','zenith','arts_zenith_9'],['greatsword','zenith','arts_zenith_7'],['greatsword','lastlight','arts_lastlight_9'],
  ['hammer','bells','arts_bells_9'],['spear','banner','arts_banner_9'],['daggers','twilight','arts_twilight_9'],['daggers','sleight','arts_sleight_9'],['bow','focus','arts_focus_9'],['whip','coil','arts_coil_9'],['special','clock','arts_clock_9']]
let bystanders=0,slams=0,played=0
for(const [family,school,rule,as] of cards)for(const air of [true,false]){
  if(!air&&/zenith_[67]/.test(rule))continue
  const card=as||rule,r=await play(family,school,rule,air,as)
  played++
  const row=x=>x.map(v=>+v.toFixed(3))
  if(report)console.log(card,air?'floating':'standing','hit',r.hit.join(),'start',row(r.start).join(),'before the first hit',row(r.early).join(),'lowest',row(r.low).join(),'end',row(r.end).join(),'rules',r.floats.join())
  for(const k of [0,1]){
    const name=card+(air?' floating':' standing')+' enemy '+k
    if(air){
      assert(r.start[k]>1,name+' starts in the air')
      assert(r.early[k]>.85,name+' sinks before the first blow')
      if(!r.hit[k]){bystanders++;assert(r.low[k]>.95,name+' was not hit and still came down')}
    }else assert(r.low[k]>-.01,name+' goes through the floor')
    if(!air&&!r.hit[k])assert(r.end[k]<.05,name+' was not hit and still left the floor')
    if(r.floats[k]){assert(r.end[k]>1,name+' floats by the rules');assert(r.low[k]>.55,name+' was not slammed and still came to the floor')}
    else {assert(r.end[k]<.05,name+' stands by the rules');if(air)slams++}
  }
  await yieldBetweenCases()
}
globalThis.fetch=savedFetch
T.TextureLoader.prototype.loadAsync=savedTexture
assert(bystanders>3,'some cards hit one of the two')
assert(slams>0,'a real slam lands')
console.log(`Staged cards: ${played} plays, ${bystanders} floating bystanders untouched, ${slams} slammed to the floor by the rules.`)

// Two real launches, then three AoE passes. No part of any evaded pass may drive B
// down; A's last, successful contact still has its own dip (never in the wind-up).
for(const options of [{},{motion:false},{firstPerson:true}]){
  const r=await play('greatsword','zenith','arts_zenith_8',false,null,
    {launchBoth:true,evade:1,probe:{id:'arts_zenith_8',last:3},...options})
  const [a,b]=r.ids
  assert.deepEqual(r.observed.map(h=>h.slice(0,3)),[1,2,3].flatMap(i=>[['damage',a,i],['evade',b,i]]))
  assert(r.floats.every(Boolean)&&r.end.every(y=>y>1),'流火雨 does not slam either enemy')
  assert(r.lowDuring[1]>1.07,'流火雨: three evades must keep B at full float height: '+r.lowDuring[1])
  if(!options.firstPerson){
    assert(r.lowDuring[0]<.90&&r.lowDuring[0]>.55,'流火雨: landed finisher dips A without grounding it')
    assert(r.beforeContact[0]>(options.motion===false?1.119:1.07),'流火雨: no wind-up dip before A’s final hit: '+r.beforeContact[0])
  }
  if(report)console.log('流火雨: 3 hits + 3 evades',options,'before final contact',r.beforeContact,'lowest',r.lowDuring)
  await yieldBetweenCases()
}

// This finisher cannot be played from hand. Have 焚苑 actually discard 天华 at
// nonlethal HP and with heat room, instead of substituting its ID on another card.
for(const evade of [0,null]){
  const r=await play('katana','lotus','katana_lotus_blaze',true,null,
    {extra:['katana_lotus_crown'],evade,motion:false,probe:{id:'katana_lotus_crown',last:1}})
  const [a]=r.ids
  assert.deepEqual(r.observed.map(h=>h.slice(0,3)),[[evade==null?'damage':'evade',a,1]])
  assert(r.floats.every(Boolean)&&r.end.every(y=>y>1),'天华 does not slam A or B')
  assert(r.beforeContact[0]>1.119&&r.lowDuring[1]>1.119,'天华: first contact only, and never the bystander')
  if(evade==null)assert(r.lowDuring[0]<.9&&r.lowDuring[0]>.55,'天华: successful hit still dips A')
  else assert(r.lowDuring[0]>1.119,'天华: no-contact A must remain at full float height: '+r.lowDuring[0])
  if(report)console.log('焚苑 → 天华',evade==null?'hit':'evade','before contact',r.beforeContact,'lowest',r.lowDuring)
  await yieldBetweenCases()
}

// A great bell comes down over everyone. It breaks on whoever its last stroke hurts, and only there.
// The four are the third wave behind the wall the player blows open in the first area.
const wave=['mob_0_0','mob_0_1','mob_0_2','mob_0_0']
for(const [monsters,evade,air] of [[null,[0,1],true],[null,0,true],[null,1,true],[null,null,true],[wave,null,false],[wave,[1,2],false],[wave,[0],true]]){
  // Pieces round each enemy in the frame its bell breaks, how high they are, and the bells just before.
  let near=null,height=[],bells=[],stood=[]
  const r=await play('hammer','bells','arts_bells_9',air,null,{monsters,evade,each(scene,roots){
    if(near)return
    const now=roots.map(()=>0),tall=roots.map(()=>0),here=roots.map(()=>null)
    const closest=(x,z)=>roots.map((e,k)=>[Math.hypot(e.position.x-x,e.position.z-z),k]).sort((a,b)=>a[0]-b[0])[0][1]
    scene.traverse(o=>{
      if(!o.visible)return
      if(o.name==='bell')here[closest(o.position.x,o.position.z)]=o.position.y
      const {spin,where}=o.geometry?.attributes||{}
      if(spin&&where)for(let i=0;i<o.geometry.instanceCount;i++)if(spin.getZ(i)===4){
        const k=closest(where.getX(i),where.getZ(i))
        now[k]++;tall[k]+=where.getY(i)
      }
    })
    if(now.some(Boolean)){near=now;height=tall.map((y,k)=>y/now[k]);bells=stood}
    else stood=here
  }})
  const dodged=[evade??[]].flat()
  if(report)console.log('暮钟·大祷',r.hit.length,'enemies, evade',evade,'pieces',near,'height',height,'bells',bells)
  if(r.hit.every(x=>!x)){
    assert.equal(near,null,'nobody is hurt, no bell breaks')
    await yieldBetweenCases()
    continue
  }
  for(const [k,hit] of r.hit.entries()){
    const name=`大祷, ${r.hit.length} enemies, enemy ${k}`
    assert.equal(hit,!dodged.includes(k),name)
    assert(bells[k]!=null&&Math.abs(bells[k]-bells[0])<.02,name+' stands under a bell on the ground')
    // In a crowd a few pieces already fly past the neighbour, so there the sum below decides.
    if(!hit){if(!monsters)assert.equal(near[k],0,name+' dodged and its bell broke')}
    else {
      assert(near[k]>=5,name+': its bell breaks in the very frame of the blow, '+near[k])
      assert(Math.abs(height[k]-height.find(Number.isFinite))<.35,name+': the pieces start where the others do, '+height)
    }
  }
  // Every broken bell sheds the same share. One more bell would show as one share more.
  const broken=r.hit.filter(Boolean).length
  assert.equal(near.reduce((a,b)=>a+b),broken*Math.ceil(22*Math.min(1,1.3/broken)),'only the bells over the ones who were hit break')
  await yieldBetweenCases()
}

const {checkBowSwap}=await import('./check-bow-swap-staging.mjs')
await checkBowSwap({G,cues,createJourney,world,buildMap,area,theatre,motion,noop})

// 霜羽 opens with the bow itself. Its limb reaches the body at the first hit, whoever she picked.
const corner=new T.Vector3()
const solid=m=>m.isMesh&&![m.material].flat().some(x=>x.transparent||x.isShaderMaterial)
function skin(root,most){
  const out=[]
  root.traverseVisible(m=>{
    if(!solid(m))return
    const n=m.geometry.attributes.position.count,step=Math.max(1,Math.floor(n/most))
    for(let i=0;i<n;i+=step)out.push(m.getVertexPosition(i,corner).clone().applyMatrix4(m.matrixWorld))
  })
  return out
}
// An X separation squared is a lower bound on Three.js's distanceToSquared.
// Sort only this frame's body samples, then skip points that cannot improve the minimum.
function closestGapSq(bow,body,bestSq){
  const finite=p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z)
  assert(bow.length&&body.length&&bow.every(finite)&&body.every(finite),'霜羽: expected finite bow and body samples')
  body.sort((a,b)=>a.x-b.x)
  for(const a of bow){
    let lo=0,hi=body.length
    while(lo<hi){
      const mid=lo+Math.floor((hi-lo)/2),dx=a.x-body[mid].x
      if(dx>0&&dx*dx>bestSq)lo=mid+1
      else hi=mid
    }
    for(let i=lo;i<body.length;i++){
      const b=body[i],dx=b.x-a.x
      if(dx>0&&dx*dx>bestSq)break
      bestSq=Math.min(bestSq,a.distanceToSquared(b))
    }
  }
  return bestSq
}
for(const air of [false,true])for(const pick of [0,1]){
  let frame=0,gapSq=9*9
  await play('bow','falcon','arts_falcon_3',air,null,{pick,each(scene,roots){
    // The first hit lands 0.46 s in.
    if(++frame<54||frame>56)return
    scene.updateMatrixWorld(true)
    let bow;scene.traverse(o=>{if(/· bow$/.test(o.name))bow=o})
    const body=skin(roots[pick],2500)
    gapSq=closestGapSq(skin(bow,1200),body,gapSq)
  }})
  const gap=Math.sqrt(gapSq)
  if(report)console.log('霜羽',air?'floating':'standing','enemy',pick,'bow to body',gap)
  assert(gap<.06,'霜羽: the bow does not reach '+(air?'floating':'standing')+' enemy '+pick+': '+gap)
  await yieldBetweenCases()
}

// These routines touch the mark between their real blows. Nobody is pushed or lifted before this card
// has hurt them, and whoever dodges all of it is left alone.
const touches=[['hammer','forge','arts_forge_9'],['hammer','bells','arts_bells_9'],['hammer','geode','arts_geode_9'],
  ['spear','relay','arts_relay_2'],['spear','relay','arts_relay_7'],['whip','briar','arts_briar_3'],['whip','briar','arts_briar_8'],
  ['whip','briar','arts_briar_9'],['whip','coil','arts_coil_8'],['whip','coil','arts_coil_9'],['special','clock','arts_clock_3'],
  ['special','prism','arts_prism_9'],['greatsword','oath','arts_oath_9'],['katana','oboro','katana_swallow']]
let dodges=0
for(const [family,school,card] of touches)for(const [air,evade] of [[true,[0,1]],[true,0],[false,null]]){
  const r=await play(family,school,card,air,null,{evade})
  for(const k of [0,1]){
    const name=card+(air?' floating':' standing')+' enemy '+k+(r.hit[k]?'':', not hurt')
    if(report)console.log(name,'pushed',r.pushed[k].toFixed(4),'lifted',r.lifted[k].toFixed(3),'tilted',r.tilted[k].toFixed(4))
    assert(r.pushed[k]<.005,name+' is pushed without a hit: '+r.pushed[k])
    assert(r.lifted[k]<(air?.1:.01),name+' is lifted without a hit: '+r.lifted[k])
    assert(r.tilted[k]<.005,name+' leans without a hit: '+r.tilted[k])
    if(!r.hit[k])dodges++
  }
  await yieldBetweenCases()
}
for(const [family,school,card] of [['hammer','forge','arts_forge_9'],['hammer','geode','arts_geode_9']]){
  const r=await play(family,school,card,true,null,{dodgeAfter:3})
  if(report)console.log(card,'hit three times, then dodges: moved later',r.aftermath)
  assert(r.hit[0]&&r.aftermath<.005,card+' pushes an enemy that dodges after three hits: '+r.aftermath)
  await yieldBetweenCases()
}
assert(dodges>=touches.length*2,'both enemies dodge whole cards')
console.log(`Touches between blows: ${touches.length} cards, ${dodges} enemies who were not hurt stayed where they were.`)

// The whip may lie on the floor but never sinks into it, however wildly the line jumps.
for(const card of ['arts_storm_9','arts_coil_9'])for(const motion of [true,false]){
  let deepest=9,drawn=0
  await play('whip',card.split('_')[1],card,true,null,{evade:1,motion,each(scene){
    scene.traverse(o=>{
      if(o.name!=='whip line'||!o.visible)return
      drawn++
      const p=o.geometry.attributes.position
      for(let i=0;i<p.count;i++)deepest=Math.min(deepest,p.getY(i))
    })
  }})
  if(report)console.log(card,'lowest point of the line',deepest)
  assert(drawn>60&&deepest>0,card+' the line goes through the floor: '+deepest)
  await yieldBetweenCases()
}

// 深渊 hauls its mark up just before the last blow. Dodging the blow before that is enough to stay out of it.
{
  let now=0,dodged=0,again=0,top=0,dive=0
  await play('whip','coil','arts_coil_9',true,null,{turn:(h,k)=>k===0&&h.hit===11,
    seen(h,k){if(k)return;if(h.type==='evade')dodged=now;else if(dodged&&h.type==='damage')again||=now},
    each(scene,roots){
      now+=1/120
      const y=roots[0].position.y
      if(!dodged)dive=Math.max(dive,y)
      // The recoil of the tenth blow has half a second to settle.
      else if(!again&&now-dodged>.5)top=Math.max(top,y)
    }})
  if(report)console.log('深渊, eleventh blow dodged',{dodged,again,dive,top})
  assert(dodged&&again>dodged+1&&dive>1.3,'深渊 lifts A, misses once and hits again')
  assert(top>1&&top<1.2,'深渊 lifts an enemy that has just dodged: '+top)
  await yieldBetweenCases()
}

// Reuse this stage rather than load a second copy of the cast in CI.
await checkThunderFooting({G,createJourney,world,map:buildMap(area),...theatre,practice:(await import('./dist/practice.js')).practice})

await checkThunderBowContinuation({G,createJourney,world,map:buildMap(area),...theatre,motion})

// Outside the katana suite, exercise a physical flank and a through-cut in the default gate.
await checkDuelTravel(footingOpts,'all-cards/arts_lastlight_3')
await yieldBetweenCases()
await checkDuelTravel(footingOpts,'challenge/arts_bells_3')
await yieldBetweenCases()
await checkDuelTravel(footingOpts,'all-cards/arts_swarm_10')
await yieldBetweenCases()

// Effective borrowed attacks and rejected copies have different physical semantics.
checkBorrowedFooting(footingOpts,'challenge/mirror-swallow')
await yieldBetweenCases()
checkBorrowedFooting(footingOpts,'all-cards/mirror-fizzle')
await yieldBetweenCases()

checkThunderRetargetClearance(footingOpts,'all-cards/retarget-clear-3')
await yieldBetweenCases()
checkThunderRetargetClearance(footingOpts,'challenge/retarget-clear-2/narrow')
await yieldBetweenCases()

checkLiveSettlementFooting(footingOpts,'all-cards/settlement-win')
await yieldBetweenCases()
checkLiveSettlementFooting(footingOpts,'challenge/settlement-loss')
await yieldBetweenCases()

checkOpeningActionLens(footingOpts,(await import('./dist/practice.js')).practice,'camera/30/wide')
await yieldBetweenCases()
checkOpeningActionLens(footingOpts,(await import('./dist/practice.js')).practice,'camera/120/narrow')
await yieldBetweenCases()
