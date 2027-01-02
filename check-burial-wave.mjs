// Use the same journey, real card dispatch, duel and shipped rig as normal combat.
// The scene graph is the contract: a released opponent must never reappear.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {GLTFLoader} from './dist/vendor/GLTFLoader.js'
import {playableYinling} from './dist/yinling-model.js'
import {buildMap} from './dist/area.js'
import {loadTestRules} from './load-test-rules.mjs'
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js'),{createDuel}=await import('./dist/duel.js')
globalThis.document??={querySelector:()=>null}
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:2,height:2,close(){}})
// Every cast used to unpack both motion tracks again, which took longer than the rest of its start.
const unpack=globalThis.atob
let unpacked=0,casts=0
globalThis.atob=text=>{unpacked++;return unpack(text)}
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json'))),noop=()=>{}
for(const file of ['Yinling-Field','Yinling']){
 const glb=readFileSync(new URL('./dist/art/yinling/'+file+'.glb',import.meta.url))
 const skin=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
 const scene=new T.Scene(),hero=playableYinling(skin)
 scene.add(hero.root)
 const camera=new T.PerspectiveCamera(46,16/9,.035,180)
 const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
 const duel=createDuel({scene,hero,tex,camera,motion:{checked:true},trip:createJourney(world,map,null,221,'all-cards'),
   distance:{valueAsNumber:16/9},world:{stages:[172,268]},lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
 for(const mirrors of [0,1,2,3,4,5])for(const how of (mirrors>=2&&mirrors<=4?['same']:['complete','skip','arrivalSkip','immediateSkip','same','early','final'])){
  const label=file+'/'+mirrors+'/'+how,transition=['complete','skip','arrivalSkip','immediateSkip'].includes(how)
  let writes=0
  const disk=new Map(),storage={getItem:k=>disk.get(k)??null,setItem:(k,v)=>{writes++;disk.set(k,v)},removeItem:k=>disk.delete(k)}
  const j=createJourney(world,map,storage,221,'all-cards')
  j.begin();const s=j.state;G.awardXP(s,1e7)
  assert(G.dispatch(s,{type:'armWeapon',family:'daggers'}).ok)
  assert(G.dispatch(s,{type:'katanaPreset',key:'swarm',family:'daggers'}).ok)
  const ctx=transition?{zone:0,node:637,type:'战斗',roaming:true,fieldPostAmbush:true,monsters:[{id:'mob_0_0'}],waves:[['mob_0_2','mob_0_1','mob_0_0']]}:
    {zone:0,node:4,type:'战斗',monsters:how==='final'?['court_thread']:['court_thread','court_tide']}
  assert(G.startBattle(s,ctx).ok);const b=s.battle,oldId=b.enemies[0].instanceId
  Object.assign(b,{heat:120,heatCap:300,sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn})
  for(const e of b.enemies)e.hp=e.maxhp=1e5
  if(how!=='same')b.enemies[0].hp=1
  G.loadEnemy(s,0)
  for(let i=0;i<mirrors;i++)G.mirror.summon(s)
  const firstHP=b.hp,otherHP=b.enemies[1]?.hp
  b.draw.push(...b.hand.splice(0))
  const ci=b.draw.findIndex(uid=>G.katana.origin(s,uid)==='arts_swarm_10')
  assert(ci>=0);b.hand.push(b.draw.splice(ci,1)[0])
  let cut,mark,baseline,incoming,oldBody,oldShade,entered=false,skipped=false
  const shown=[],roster=new Map(),frames=[]
  const signature=h=>[h.target,h.hit,h.hp,h.shadow||null,!!h.overkill]
  const hud=new Proxy({
   beat(c){if(c.kind==='strike'&&c.id==='arts_swarm_10')cut=c},
   wave(n){
    if(n!==2)return
    entered=true
    assert.equal(shown.length,expected.length,label+' no incoming formation until every contact is played')
    assert(!oldBody.parent&&!oldShade.parent,label+' the old pair is already retired at wave entry')
    const next=scene.children.filter(o=>!baseline.has(o)),bodies=next.filter(o=>o.isGroup),shades=next.filter(o=>o.isMesh)
    assert.equal(bodies.length,incoming.length);assert.equal(shades.length,incoming.length)
    incoming.forEach((u,i)=>roster.set(u.instanceId,[bodies[i],shades[i]]))
   },
   hit(h,p,pov,burial,head){
    if(h.type!=='damage')return
    shown.push(signature(h))
    frames.push(h.at)
    const pair=roster.get(h.target)
    assert(pair&&pair.every(o=>o.parent===mark),label+' frame and hit the actor actually named by the rules: '+h.target)
    const center=pair[0].getWorldPosition(new T.Vector3()),crown=new T.Vector3(),torso=head(h.target,new T.Vector3(),crown)
    assert(torso&&torso.y>center.y&&torso.y<crown.y&&Math.abs((torso.y-center.y)/(crown.y-center.y)-.54)<1e-5,label+' begins at the actual framed torso, not feet or crown')
    assert(crown&&[crown.x,crown.y,crown.z].every(Number.isFinite)&&crown.y>center.y,label+' targets the framed monster crown, not the selected index '+h.at+' center='+center.toArray()+' crown='+crown?.toArray()+' visible='+pair[0].visible)
    assert(Math.hypot(p.x-center.x,p.z-center.z)<1.5,label+' spark belongs to the framed opponent')
    if(how==='same'&&mirrors===5){
     const z=crown.clone().project(camera).z
     assert(z>=-1&&z<=1,label+' struck head remains in front even across an authored cut at '+h.at+'; z='+z)
    }
   }
  },{get:(o,k)=>o[k]??noop})
  duel.begin(hud,j);duel.skip()
  const action={type:'play',index:0},before=writes,result=j.dispatch(action)
  assert(result.ok,result.reason);assert.equal(writes,before+Number(how==='final'))
  incoming=result.events.find(e=>e.type==='breach-wave')?.units
  assert.equal(!!incoming,transition)
  const contacts=result.events.filter(h=>h.type==='damage'),expected=contacts.map(signature)
  assert.equal(expected.length,10*(mirrors+1));assert(expected.every(([id])=>id===oldId))
  if(how!=='same'){
   assert.equal(contacts.reduce((sum,h)=>sum+h.hp,0),firstHP);assert(contacts.slice(1).every(h=>h.overkill&&h.hp===0&&h.final===0&&h.shield===0))
   assert.equal(result.events.filter(e=>e.type==='enemy-death'&&e.target===oldId).length,1)
   assert(result.events.findIndex(e=>e.type==='enemy-death')>result.events.indexOf(contacts.at(-1)))
  }
  if(transition){assert(b.enemies.every(e=>e.hp===e.maxhp));assert(result.events.indexOf(incoming?result.events.find(e=>e.type==='breach-wave'):-1)>result.events.indexOf(contacts.at(-1)))}
  if(how==='early')assert.equal(b.enemies[1].hp,otherHP)
  if(how==='final')assert.equal(s.battle,null)
  const stateAfter=JSON.stringify(s),receiptAfter=JSON.stringify(j.receipt)
  const soFar=unpacked
  duel.run(result.events,action);assert(cut);await cut.loadingFilm
  assert(!casts++||unpacked===soFar,label+' unpacks the motion tracks again')
  assert(cut.film,label+' loaded the real cinematic');mark=cut.film.mark
  if(how==='same'&&mirrors===5){
   const {verifyBattleClock}=await import('./check-shadow-authored.mjs')
   verifyBattleClock(hero.root.getObjectByName('YinlingRig').parent,cut)
  }
  ;[oldBody,oldShade]=mark.children;assert(oldBody&&oldShade)
  roster.set(oldId,[oldBody,oldShade]);baseline=new Set(scene.children)
  if(how==='immediateSkip'){duel.skip();skipped=true}
  for(let f=0;duel.locked&&f<1600;f++){
   const dt=how==='same'&&mirrors===5?.085:1/60
   duel.update(f*dt,dt)
   if(how==='skip'&&shown.length>=5||how==='arrivalSkip'&&entered){duel.skip();skipped=true;break}
  }
  assert(!duel.locked,label+' releases the hand')
  assert.equal(entered,transition&&!['skip','immediateSkip'].includes(how));assert.equal(skipped,['skip','arrivalSkip','immediateSkip'].includes(how))
  assert(frames.every((at,i)=>!i||at>=frames[i-1]),label+' monotonic contact playback')
  const canon=xs=>xs.map(x=>JSON.stringify(x)).sort()
  if(!skipped||how==='arrivalSkip')assert.deepEqual(canon(shown),canon(expected),label+' presents exactly the committed hits, including zero-HP contacts')
  assert([oldBody,oldShade].every(o=>o.parent===(transition?null:scene)),label+' restore only the still-owned opponent')
  assert(!mark.parent&&!mark.children.length)
  if(how==='early')assert(!oldBody.visible&&!oldShade.visible,label+' dead same-wave unit must not visibly resurrect')
  assert.equal(JSON.stringify(s),stateAfter);assert.equal(JSON.stringify(j.receipt),receiptAfter);assert.equal(writes,before+Number(how==='final'))
  duel.close()
  assert([...roster.values()].flat().every(o=>!o.parent),label+' no foe or shadow survives close')
  console.log('PASS 蝶葬 '+label+' ('+shown.length+'/'+expected.length+' presented hits)')
 }
 const {verifyThinWing}=await import('./check-thin-wing.mjs')
 await verifyThinWing({G,createJourney,world,map,scene,duel,file})
 const {verifyOrdinaryShadows}=await import('./check-shadow-ordinary.mjs')
 verifyOrdinaryShadows({G,createJourney,world,map,scene,duel,file})
}
