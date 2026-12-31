// Both cases use the live rules, 150F hall interaction, duel director and shipped Lite
// skin. Decode geometry/animation normally; a Node test does not need the texture pixels.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'
import {enterCity,point} from './test-city-entry.mjs'
import {createYinling} from './dist/yinling.js'
import {setModelQuality} from './dist/character-model.js'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney,G}=await import('./dist/rpg.js'),{createDuel}=await import('./dist/duel.js')
const world=JSON.parse(read('rules/world-map.json')),map=buildMap(JSON.parse(read('area.json'))),noop=()=>{}
const original={fetch:globalThis.fetch,bitmap:globalThis.createImageBitmap,self:globalThis.self}
globalThis.self??=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
globalThis.fetch=(url,...rest)=>String(url).startsWith('file:')?
  Promise.resolve(new Response(readFileSync(new URL(url)))):original.fetch(url,...rest)
setModelQuality(1)
try{
  for(const kill of [false,true]){
    const trip=createJourney(world,map,null,234)
    enterCity(trip)
    assert(trip.travel(8,point(trip.area(8).zones.get(35).bossTile),0).ok&&trip.interact().ok)
    const s=trip.state,e=s.battle.enemies[0],hit=fixed=>G.damageEnemy(s,0,'physical',{source:'player',fixed})
    assert.equal(s.battle.roomBossId,'secret_8_3')
    hit(e.maxhp*2);assert(G.afterAction(s).ok)
    hit(e.violet);assert(G.afterAction(s).ok&&e.shattered)
    if(kill){
      assert(trip.dispatch({type:'endTurn'}).ok)
      hit(e.hp-Math.ceil(e.maxhp*.1)+1);assert(G.afterAction(s).ok&&e.stage.id==='phase_3')
      hit(e.violet);assert(G.afterAction(s).ok&&e.shattered)
      hit(e.hp-1);assert(G.afterAction(s).ok&&e.hp===1)
    }
    const scene=new T.Scene(),hero=createYinling(null),p=new T.Vector3()
    scene.add(hero.root)
    const duel=createDuel({trip,scene,hero,camera:new T.PerspectiveCamera(48,16/9,.035,180),motion:{checked:true},
      tex:new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),world:{stages:[172,268]},distance:{valueAsNumber:1.62},
      lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
    let cue='',t=0,hits=0,peak=0,prev,low=Infinity,high=-Infinity,n=0
    duel.begin(new Proxy({beat(c){cue=c.kind},hit(h){if(h.type==='damage'&&h.target===e.instanceId&&h.hp===1)hits++}},{get:(o,k)=>o[k]??noop}),trip)
    let skin
    for(const deadline=Date.now()+15000;!skin;){
      assert(Date.now()<deadline,'150F runtime skin must load');await new Promise(done=>setTimeout(done,5))
      skin=scene.getObjectByName('Cast makoto_duel lite')
    }
    const head=skin.getObjectByName('Head'),y=()=>head.getWorldPosition(p).y,step=()=>duel.update(t+=1/60,1/60)
    for(let f=0;f<1000&&duel.locked;f++)step()
    step();prev=y();assert(!duel.locked&&prev<1.2,'150F boss starts this action on one knee')
    const action={type:kill?'auto':'endTurn'},result=trip.dispatch(action)
    assert(result.ok);duel.run(result.events,action)
    for(let f=0;f<1600&&duel.locked;f++){
      step();const now=y()
      if(cue===(kill?'vanish':'rise')&&skin.parent?.visible){
        n++;peak=Math.max(peak,Math.abs(now-prev));low=Math.min(low,now);high=Math.max(high,now)
      }
      prev=now
    }
    assert(!duel.locked&&n>15)
    assert(peak<.13,'150F '+(kill?'knockout':'recovery')+' head jumped '+peak+' m in one frame')
    if(kill){assert.equal(trip.receipt.outcome,'win');assert.equal(hits,1);assert(high<1.25,'a kneeling defeat must not stand first')}
    else{assert.equal(e.hp,Math.round(e.maxhp/2));assert(high-low>1&&high>2,'the boss actually gets back up')}
    duel.close()
  }
}finally{
  globalThis.fetch=original.fetch;globalThis.createImageBitmap=original.bitmap;globalThis.self=original.self
}
console.log('150F shield-break recovery and kneeling knockout: continuous skin, hit and outcome passed.')
