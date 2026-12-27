// Keep a campaign opponent for its last animation and first reward frame, then
// release its own model once. The art is real; only the near-death HP is staged.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {createYinling} from './dist/yinling.js'

const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js')
const {createDuel}=await import('./dist/duel.js')
const noop=()=>{},hud=new Proxy({},{get:()=>noop})
globalThis.document={querySelector:()=>null}

function stage(){
  const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,'all-cards')
  trip.begin()
  const s=trip.state
  const context={zone:0,node:637,type:'战斗',roaming:true,fieldPostAmbush:true,monsters:[{id:'mob_0_0'}],waves:[]}
  assert(G.startBattle(s,context).ok)
  const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),scene=new T.Scene(),hero=createYinling(null)
  scene.add(hero.root)
  const duel=createDuel({scene,hero,trip,tex,camera:new T.PerspectiveCamera(46,1.62,.035,180),
    distance:{valueAsNumber:1.62},world:{stages:[172,268]},motion:{checked:true},
    lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
  const prior=new Set(scene.children)
  duel.begin(hud,trip);duel.skip()
  const foes=scene.children.filter(o=>!prior.has(o)&&o.isGroup&&o.getObjectByProperty('isMesh',true))
  assert.equal(foes.length,1)
  const geos=new Set()
  foes[0].traverse(o=>{if(o.geometry)geos.add(o.geometry)})
  assert(geos.size>1)
  let disposed=0,sharedTexturesDisposed=0
  for(const g of geos)g.addEventListener('dispose',()=>disposed++)
  for(const tx of Object.values(tex))tx.addEventListener('dispose',()=>sharedTexturesDisposed++)
  function victory(){
    while(G.partyAssists.pending(s))assert(trip.dispatch({type:'partyAssist',id:'juzo'}).ok)
    // One ordinary legal auto hand is enough after setting up the last hit.
    const b=s.battle
    for(const e of b.enemies)e.hp=1
    G._internals.loadEnemy(s,0)
    const action={type:'auto'},r=trip.dispatch(action)
    assert(r.ok);assert.equal(trip.receipt?.outcome,'win');duel.run(r.events,action)
    assert.equal(disposed,0,'the rule receipt alone does not end the animation')
    duel.skip();assert(!duel.locked);assert(!foes[0].visible)
    assert.equal(disposed,0,'show the first result before releasing geometry')
  }
  function defeat(){
    s.hp=1
    for(let i=0;s.battle&&i<20;i++){
      // Stage a spent hand and a ready enemy; run the usual defeat dispatch.
      s.battle.heat=90;s.battle.enemies[0].atb=1000
      const a=G.partyAssists.pending(s)?{type:'partyAssist',id:'juzo'}:{type:'endTurn'}
      const r=trip.dispatch(a);assert(r.ok);duel.run(r.events,a);duel.skip()
    }
    assert.equal(trip.receipt?.outcome,'lose')
  }
  return {trip,duel,foe:foes[0],geos,victory,defeat,get disposed(){return disposed},get shared(){return sharedTexturesDisposed}}
}
for(const immediate of [false,true]){
  const a=stage();a.victory()
  const receipt=JSON.stringify(a.trip.receipt)
  a.duel.update(0,1/60)
  assert.equal(a.disposed,0)
  if(!immediate){
    a.duel.update(1/60,1/60);a.duel.update(2/60,1/60)
    assert.equal(a.disposed,a.geos.size)
    assert.equal(a.foe.children.length,0)
    assert.equal(JSON.stringify(a.trip.receipt),receipt)
  }
  a.trip.leave();a.duel.close()
  assert.equal(a.disposed,a.geos.size,'Continue must release each geometry exactly once')
  assert.equal(a.shared,0,'shared field atlases must survive')
}
{
  const a=stage();a.defeat()
  for(let i=0;i<8;i++)a.duel.update(i/60,1/60)
  assert(a.foe.visible,'preserve the enemy in the defeat shot')
  assert.equal(a.disposed,0)
  a.trip.leave();a.duel.close()
  assert.equal(a.disposed,a.geos.size);assert.equal(a.shared,0)
}
console.log('Victory retires only hidden foes after the reward appears; defeat and immediate Continue retain their normal lifetimes.')
