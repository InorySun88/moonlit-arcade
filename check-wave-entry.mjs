// Exercise the actual stage, not only its easing function. The rule engine
// resolves a whole card first; presentation must finish all contacts before the next party.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {createYinling} from './dist/yinling.js'
import {checkPostCobras} from './check-post-cobra.mjs'
import {execFileSync} from 'node:child_process'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js'),{createDuel}=await import('./dist/duel.js')
const noop=()=>{}
globalThis.document??={querySelector:()=>null}
// Keep the two explicit quality selections out of the existing fallback-only
// stage harness. Its untouched module-level default must remain null.
const faultModule=new URL('./check-post-cobra.mjs',import.meta.url).href
execFileSync(process.execPath,['--input-type=module','-e',
  'import {checkConstructionFailure} from '+JSON.stringify(faultModule)+';checkConstructionFailure()'],{stdio:'inherit'})

function exercise({post,multi,skip}){
 const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,'all-cards')
 trip.begin();const s=trip.state;G.awardXP(s,1e7)
 assert(G.dispatch(s,{type:'katanaPreset',key:'oboro',family:'katana'}).ok)
 const context={zone:0,node:post?637:8,type:'战斗',roaming:post,fieldPostAmbush:post,
   monsters:multi?[{id:'mob_0_0'},{id:'mob_0_1'}]:[{id:'mob_0_0'}],waves:[['mob_0_2','mob_0_1','mob_0_0'],['mob_0_0','mob_0_1','mob_0_2','mob_0_0']]}
 assert(G.startBattle(s,context).ok)
 const b=s.battle
 for(const e of b.enemies)e.hp=1;G.loadEnemy(s,0)
 const card=multi?'katana_swallow':'katana_basic'
 b.draw.push(...b.hand.splice(0));const ci=b.draw.findIndex(k=>G.katana.origin(s,k)===card)
 assert(ci>=0);b.hand.push(b.draw.splice(ci,1)[0]);b.heat=65
 const scene=new T.Scene(),tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),hero=createYinling(null)
 scene.add(hero.root)
 const duel=createDuel({scene,hero,trip,tex,camera:new T.PerspectiveCamera(46,1.62,.035,180),
   distance:{valueAsNumber:1.62},world:{stages:[172,268]},motion:{checked:false},
   lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
 const prior=new Set(scene.children),foes=()=>scene.children.filter(o=>!prior.has(o)&&o.isGroup&&o.getObjectByProperty('isMesh',true))
 const trace=new Map(),hits=[],banners=[],hud=new Proxy({wave(n){if(n===2)assert.deepEqual(hits,expectedHits,'all outgoing contacts precede arrival');banners.push(n)},hit(h){
   if(h.type!=='damage')return
   assert(initial.every(o=>o.parent===scene),'contact animated after old roster released');hits.push(h.target)
 }},{get:(o,k)=>o[k]??noop})
 duel.begin(hud,trip);duel.skip()
 const initial=foes(),action={type:'play',index:0},result=trip.dispatch(action)
 assert(result.ok);const waves=result.events.filter(e=>e.type==='breach-wave')
 assert.deepEqual(Array.from(waves,e=>e.units.length),[3]);assert(b.enemies.every(e=>e.hp===e.maxhp))
 const stateAfter=JSON.stringify(s),receiptAfter=JSON.stringify(trip.receipt),expectedHits=result.events.filter(e=>e.type==='damage').map(e=>e.target)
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
 assert.deepEqual(banners,[0,2])
 assert(initial.every(o=>!o.parent),'outgoing roster retained')
 assert.equal(trace.size,3,'new roster omitted or duplicated')
 if(!skip){
   assert.deepEqual(hits,expectedHits)
   for(const v of trace.values())assert(Math.max(...v)-v[0]>1,'enemy appeared at its mark')
 }
 assert.equal(JSON.stringify(s),stateAfter,'stage mutated combat, reward or RNG state')
 assert.equal(JSON.stringify(trip.receipt),receiptAfter)
 assert.equal(!!trip.receipt,false)
 duel.close()
}
exercise({post:false,multi:false,skip:false})
exercise({post:true,multi:true,skip:false})
exercise({post:true,multi:true,skip:true})
console.log('Actual staged ordinary/Juzo parties approach, completed-card contacts, skip during approach and reward/turn invariance passed.')

// Auto resolves a whole turn into several distinct, paid card clips. The UI
// must stage each next formation only after the prior card's corpse contacts.
for(const skip of [false,true]){
 const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,'all-cards')
 trip.begin();const s=trip.state;G.awardXP(s,1e7)
 assert(G.dispatch(s,{type:'katanaPreset',key:'oboro',family:'katana'}).ok)
 assert(G.startBattle(s,{zone:0,node:8,type:'战斗',monsters:['mob_0_0'],waves:[['mob_0_1'],['mob_0_2']]}).ok)
 const b=s.battle,old=b.enemies.map(e=>e.instanceId);s.atk=1e6;b.heatCap=1000
 b.draw.push(...b.hand.splice(0))
 for(const id of ['katana_combo','katana_basic','katana_swallow']){
   const i=b.draw.findIndex(k=>G.katana.origin(s,k)===id);assert(i>=0);b.hand.push(b.draw.splice(i,1)[0])
 }
 const scene=new T.Scene(),hero=createYinling(null),tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
 scene.add(hero.root)
 const duel=createDuel({scene,hero,trip,tex,camera:new T.PerspectiveCamera(46,1.62,.035,180),distance:{valueAsNumber:1.62},
   world:{stages:[172,268]},motion:{checked:false},lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
 const shown=[],expected=[],byWave=[old],waveMarks=[];let presented=1
 const hud=new Proxy({wave(n){if(n>0){presented=n;waveMarks.push(n)}},hit(h){
   if(h.type==='damage'&&h.target!=='player'){assert(byWave[presented-1].includes(h.target),'auto displayed a hit on a different formation');shown.push([h.target,h.hit,h.hp,!!h.overkill])}
 }},{get:(o,k)=>o[k]??noop})
 duel.begin(hud,trip);duel.skip()
 const action={type:'auto'},r=trip.dispatch(action);assert(r.ok)
 let ruleTargets=old,paid=0
 for(const e of r.events){
   if(e.type==='card-start'&&!e.pursuit&&!e.assist)paid++
   if(e.type==='breach-wave'){ruleTargets=e.units.map(u=>u.instanceId);byWave.push(ruleTargets)}
   if(e.type==='damage'&&e.target!=='player'){assert(ruleTargets.includes(e.target));expected.push([e.target,e.hit,e.hp,!!e.overkill])}
 }
 assert.equal(byWave.length,3);assert(paid>=3);assert(trip.receipt)
 const settled=JSON.stringify(s),receipt=JSON.stringify(trip.receipt)
 duel.run(r.events,action)
 for(let i=0;duel.locked&&i<1800;i++){
  duel.update(i/60,1/60)
  if(skip&&presented===2){duel.skip();break}
 }
 assert(!duel.locked);if(!skip){assert.deepEqual(waveMarks,[2,3]);assert.deepEqual(shown,expected)}
 assert.equal(JSON.stringify(s),settled);assert.equal(JSON.stringify(trip.receipt),receipt)
 duel.close();console.log('PASS full auto-turn multi-card sequence / skip='+skip)
 if(skip)checkPostCobras({G,duel,scene,make:()=>createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,'all-cards')})
}
