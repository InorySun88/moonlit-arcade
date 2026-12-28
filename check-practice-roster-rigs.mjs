// CPU integration: the production loaders parse both released assets and switch the
// actual Three scene, rig, weapon and combat camera. No GPU/texture rendering claimed.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from './dist/vendor/three.js'
import {solidKit} from './dist/geometry.js'
import {createYinling,portraitMaps} from './dist/yinling.js'
import {buildMap} from './dist/area.js'
import {loadTestRules} from './load-test-rules.mjs'
import {practiceRoster} from './dist/practice-roster.js'
const file=n=>readFileSync('dist/'+n),read=n=>file(n).toString()
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js')
const {practiceRound,disciplines}=await import('./dist/practice.js')
const {createDuel}=await import('./dist/duel.js')
const {createHash}=await import('node:crypto')
const blobs={'akari.bin':'d20aad8250a0de4009e7da7ad470dd653eaa1a2b','tsubaki.bin':'a6940d7340afffcb228b01f71174ed82278ec619'}
const fetched=[]
globalThis.fetch=async url=>{
  const n=url.replace('./art/','');assert(Object.hasOwn(blobs,n))
  const bytes=file('art/'+n)
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),blobs[n]);fetched.push(n)
  return new Response(bytes)
}
T.ObjectLoader.prototype.parseImagesAsync=async images=>Object.fromEntries(images.map(a=>[a.uuid,new T.Source({data:new Uint8Array([255,255,255,255]),width:1,height:1})]))
const textures=Object.fromEntries(portraitMaps.map(k=>[k.split('-').at(-1),new T.Texture()]))
const silver=createYinling(textures,solidKit(JSON.parse(read('sculta.json'))))
const roster=practiceRoster(()=>silver),scene=new T.Scene(),camera=new T.PerspectiveCamera(48,844/390,.035,180)
scene.add(silver.root)
const state=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),undefined,782,'all-cards')
state.begin({newGame:true});const before=JSON.stringify(state.state),family=G.arsenal.equipped(state.state)
const session={family,draft:state.state.loadouts[family],fighter:roster.resident()}
const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
const duel=createDuel({scene,camera,hero:silver,world:{stages:[172,268]},tex,trip:state,lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect(){}},motion:{checked:true}})
const hud={beat(){},hit(){},boost(){},complete(){},insert(){},artFrame(){},cooling(){},channel(){}}
let time=0,frames=0,round,prior=roster.resident(),guest,butterfly
const next=()=>{const v=duel.update(time+=1/60,1/60);assert(Number.isFinite(v.depth));assert(camera.matrixWorld.elements.every(Number.isFinite));frames++}
function settle(){let i=0;while(duel.locked&&i++<700)next();assert(!duel.locked);next()}
assert.deepEqual(fetched,[])
for(const id of ['yinling','akari','tsubaki','akari','yinling']){
  const fighter=await roster.load(id),upcoming=practiceRound(state.state,session,fighter,round,108)
  if(round){duel.close();prior.actor?.hide?.()}
  fighter.actor?.show?.();session.fighter=fighter;round=upcoming;duel.begin(hud,round);settle()
  assert.equal(duel.position,fighter.avatar.root.position)
  assert.equal(fighter.avatar.root.parent,scene)
  if(id==='akari'){
    butterfly=fighter.actor;assert.equal(butterfly.model.parent,silver.root);assert(!silver.rig.visible)
    butterfly.flourish();next();assert(butterfly.previewGesture(time,1/60))
  }else{assert(silver.rig.visible);if(butterfly)assert.equal(butterfly.model.parent,null)}
  if(id==='tsubaki'){
    guest=fighter.avatar;assert.equal(guest.guest.name,'椿');assert.equal(guest.weapon.family,'whip')
    assert(!silver.root.visible);assert(guest.root.layers.isEnabled(2))
    // The .bin fallback used to put the skirt inside the right thigh at rest in practice.
    guest.root.updateMatrixWorld(true)
    const part=n=>guest.root.getObjectByName(n),at=n=>part(n).getWorldPosition(new T.Vector3())
    const mid=at('RightKnee').lerp(at('RightThigh'),.5)
    const ray=new T.Raycaster(mid,new T.Vector3(0,0,1).transformDirection(part('Tsubaki').matrixWorld))
    const depth=n=>ray.intersectObject(part(n),false)[0]?.distance
    assert(depth('skirt_Brocade')>depth('body_Skin'),'Tsubaki fallback thigh through skirt')
  }else{assert(silver.root.visible);if(guest)assert.equal(guest.root.parent,null)}
  for(const school of fighter.actor?Object.keys(disciplines).filter(s=>disciplines[s].family===fighter.actor.family):[round.style]){
    round.choose(school);duel.equip(school)
    const action={type:'play',index:0},e=round.dispatch(action);assert(e.ok,school)
    duel.run(e.events,action);settle()
  }
  prior=fighter
}
duel.close();prior.actor?.hide?.()
assert(!duel.active&&!duel.locked&&silver.root.visible&&silver.rig.visible)
assert.equal(guest.root.parent,null);assert.equal(butterfly.model.parent,null)
assert.deepEqual(fetched,['akari.bin','tsubaki.bin']);assert.equal(JSON.stringify(state.state),before)
console.log('PASS real production roster loaders, 3 native fighters, 6 guest schools, gesture, finite camera, clean scene return; '+frames+' simulated frames (CPU, no WebGL).')
