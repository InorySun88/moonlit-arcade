// Exercise the actual stage, not only its easing function. The rule engine
// resolves a whole card first; presentation must visit each intermediate party.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {createYinling} from './dist/yinling.js'
import {characterAssets} from './dist/character-assets.js'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js'),{createDuel}=await import('./dist/duel.js')
const noop=()=>{}
globalThis.document??={querySelector:()=>null}

function battleStage(trip){
 const scene=new T.Scene(),tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),hero=createYinling(null)
 scene.add(hero.root)
 const duel=createDuel({scene,hero,trip,tex,camera:new T.PerspectiveCamera(46,1.62,.035,180),
   distance:{valueAsNumber:1.62},world:{stages:[172,268]},motion:{checked:false},
   lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
 const prior=new Set(scene.children),foes=()=>scene.children.filter(o=>!prior.has(o)&&o.isGroup&&o.getObjectByProperty('isMesh',true))
 return {scene,duel,prior,foes}
}

function exercise({post,multi,skip}){
 const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,'all-cards')
 trip.begin();const s=trip.state;G.awardXP(s,1e7)
 assert(G.dispatch(s,{type:'katanaPreset',key:'oboro',family:'katana'}).ok)
 const context={zone:0,node:post?637:8,type:'战斗',roaming:post,fieldPostAmbush:post,
   monsters:multi?[{id:'mob_0_0'},{id:'mob_0_1'}]:[{id:'mob_0_0'}],waves:[['mob_0_2','mob_0_1','mob_0_0'],['mob_0_0','mob_0_1','mob_0_2','mob_0_0']]}
 assert(G.startBattle(s,context).ok)
 const b=s.battle
 if(!multi){b.enemies[0].hp=b.hp=1;G.loadEnemy(s,0)}
 const card=multi?'katana_swallow':'katana_basic'
 b.draw.push(...b.hand.splice(0));const ci=b.draw.findIndex(k=>G.katana.origin(s,k)===card)
 assert(ci>=0);b.hand.push(b.draw.splice(ci,1)[0]);b.heat=65
 const {duel,foes}=battleStage(trip)
 const roster=new Map(),trace=new Map(),hits=[],banners=[],hud=new Proxy({wave(n){banners.push(n)},hit(h){
   if(h.type!=='damage'||!roster.has(h.target))return
   const [count,i]=roster.get(h.target),roots=foes();assert.equal(roots.length,count,'hit aimed at outgoing party')
   const history=trace.get(roots[i]);assert(history?.length>=3,'contact before a visible approach')
   assert(roots[i].position.z-history[0]>1,'impact on an enemy still arriving');hits.push(h.target)
 }},{get:(o,k)=>o[k]??noop})
 duel.begin(hud,trip);duel.skip()
 const initial=foes(),action={type:'play',index:0},result=trip.dispatch(action)
 assert(result.ok);const waves=result.events.filter(e=>e.type==='breach-wave')
 assert.deepEqual(Array.from(waves,e=>e.units.length),multi?[3,4]:[3])
 for(const w of waves)w.units.forEach((u,i)=>roster.set(u.instanceId,[w.units.length,i]))
 const stateAfter=JSON.stringify(s),receiptAfter=JSON.stringify(trip.receipt),expectedHits=result.events.filter(e=>e.type==='damage'&&roster.has(e.target)).map(e=>e.target)
 duel.run(result.events,action);let skipped=false
 for(let f=0;duel.locked&&f<850;f++){
   duel.update(f/60,1/60)
   if(duel.locked){assert(duel.waveHandoff);assert.equal(duel.pick(.5,.5),-1,'targeting an unseen party')}
   for(const o of foes()){
     if(initial.includes(o)||!o.visible)continue
     if(!trace.has(o))trace.set(o,[])
     trace.get(o).push(o.position.z)
   }
   if(skip&&[...trace.values()].some(v=>v.length>=6)){duel.skip();skipped=true;break}
 }
 assert(!duel.locked,'hand/results never restored');assert(!duel.waveHandoff);assert.equal(skipped,skip)
 assert.deepEqual(banners,multi&&!skip?[0,2,3]:[0,2])
 assert(initial.every(o=>!o.parent),'outgoing roster retained')
 assert.equal(trace.size,multi&&!skip?7:3,'intermediate roster omitted or duplicated')
 if(!skip){
   assert.deepEqual(hits,expectedHits)
   for(const v of trace.values())assert(Math.max(...v)-v[0]>1,'enemy appeared at its mark')
 }
 assert.equal(JSON.stringify(s),stateAfter,'stage mutated combat, reward or RNG state')
 assert.equal(JSON.stringify(trip.receipt),receiptAfter)
 assert.equal(!!trip.receipt,multi)
 duel.close()
}
exercise({post:false,multi:false,skip:false})
exercise({post:true,multi:true,skip:false})
exercise({post:true,multi:true,skip:true})
console.log('Actual staged ordinary/Juzo parties approach, multi-wave contacts, immediate skip and reward/turn invariance passed.')

// A living postal battle may carry a body into the next party, never the
// battle unit or the old contact shadow. Ordinary reinforcements stay fresh.
function liveHandoff(post,mode,wantReuse=post&&!Object.hasOwn(characterAssets,'mob_0_0')){
 const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,mode)
 trip.begin()
 const s=trip.state;G.awardXP(s,1e7)
 assert(G.startBattle(s,{zone:0,node:post?637:8,type:'战斗',roaming:true,fieldPostAmbush:post,
   monsters:[{id:'mob_0_0'}],waves:[['mob_0_2','mob_0_1','mob_0_0']]}).ok)
 const b=s.battle,unit=b.enemies[0];unit.hp=b.hp=1;G.loadEnemy(s,0)
 const hand=[...b.hand.splice(0),...b.draw.splice(0)]
 const i=hand.findIndex(k=>G.katana.origin(s,k)==='katana_basic');assert(i>=0)
 b.hand.push(hand.splice(i,1)[0]);b.draw.push(...hand)
 const {scene,duel,prior,foes:party}=battleStage(trip)
 const observed=new Map()
 function observe(branch){
  branch.traverse(o=>{if(o.isMesh)for(const item of [o.geometry,...[o.material].flat()]){
   if(!observed.has(item)){observed.set(item,0);item.addEventListener('dispose',()=>observed.set(item,observed.get(item)+1))}
  }})
 }
 let entry,banners=0
 const hud=new Proxy({wave(n){if(n===2){entry=party();++banners;entry.forEach(observe)}}},{get:(o,k)=>o[k]??noop})
 duel.begin(hud,trip);duel.skip()
 const [first]=party(),oldShadow=scene.children.find(o=>!prior.has(o)&&o.isMesh)
 assert(first&&oldShadow);observe(first);observe(oldShadow)
 const op={type:'play',index:0},result=trip.dispatch(op);assert(result.ok)
 const wave=result.events.find(e=>e.type==='breach-wave');assert.equal(wave.units.length,3)
 assert(wave.units.every(u=>u.instanceId!==unit.instanceId))
 const stateAfter=JSON.stringify(s)
 duel.run(result.events,op)
 for(let f=0;duel.locked&&f<850;f++)duel.update(f/60,1/60)
 assert(!duel.locked);assert.equal(banners,1);assert.equal(entry.length,3)
 assert.equal(entry[2]===first,wantReuse,'only the same procedural species in a living postal encounter restarts')
 assert.equal(oldShadow.parent,null);assert.equal(observed.get(oldShadow.geometry),1);assert.equal(observed.get(oldShadow.material),1)
 assert.equal(JSON.stringify(s),stateAfter)
 duel.close()
 assert(entry.every(o=>!o.parent));assert([...observed.values()].every(count=>count===1),'retired and retained resources each release exactly once')
}
for(const mode of ['challenge','all-cards']){liveHandoff(true,mode);liveHandoff(false,mode)}
// A future cast export must take the normal path, even before its GLB is ready.
// The rig exists but no test quality is selected, so this loads no asset.
const oldAsset=characterAssets.mob_0_0
try{
 characterAssets.mob_0_0='PostalFixture'
 liveHandoff(true,'all-cards',false)
}finally{if(oldAsset==null)delete characterAssets.mob_0_0;else characterAssets.mob_0_0=oldAsset}
console.log('Postal wave rigs alone restart with new unit IDs and contact shadows; both modes and cleanup passed.')
