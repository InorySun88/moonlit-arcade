// A real room-45 field and duel, including the two independently deforming knees.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {createYinling} from './dist/yinling.js'
import {setModelQuality} from './dist/character-model.js'
import {enterCity,point} from './test-city-entry.mjs'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney,G}=await import('./dist/rpg.js'),{fieldEvents}=await import('./dist/field.js'),{createDuel}=await import('./dist/duel.js')
const {createFoe}=await import('./dist/foes.js')
const json=name=>JSON.parse(read(name)),noop=()=>{},hud=new Proxy({},{get:()=>noop})
globalThis.document??={querySelector:()=>null}
const textures=()=>new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
const meshes=root=>{const result=[];root.traverse(m=>{if(m.isMesh)result.push(m)});return result}
const bytes=g=>[g.index,...Object.values(g.attributes)].reduce((sum,a)=>sum+a.array.byteLength,0)
for(const mode of ['challenge','all-cards'])for(const quality of ['1','2']){
  setModelQuality(quality)
  const trip=createJourney(json('rules/world-map.json'),buildMap(json('area.json')),null,221,mode)
  if(mode==='challenge'){
    trip.begin({newGame:true});trip.state.chapterOneCleared=true
    assert(trip.enter(point(trip.map.curtain.gate.trigger),0).ok);assert(trip.interact().ok)
    assert(trip.travel(1,point(trip.area(1).ports[0].cell),0).ok)
  }else enterCity(trip)
  const tile=trip.map.zones.get(45).bossTile,spot=point(tile),s=trip.state
  assert(trip.enter(spot,0).ok);assert.equal(trip.bossReason(),'')
  const scene=new T.Scene(),hero=createYinling(null),tex=textures()
  scene.add(hero.root)
  const field=fieldEvents(scene,trip,solidKit(json('sculta.json')),tex)
  const duel=createDuel({scene,hero,trip,tex,camera:new T.PerspectiveCamera(46,1.62,.035,180),
    distance:{valueAsNumber:1.62},world:{stages:[172,268]},motion:{checked:true},
    lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
  const added=before=>{const roots=scene.children.filter(x=>!before.has(x)&&x.isGroup&&x.children[0]?.isGroup);assert.equal(roots.length,1);return roots[0]}
  const beforeField=new Set(scene.children);field.update('walk',0,spot,0);const f=added(beforeField)
  const beforeDuel=new Set(scene.children)
  assert(trip.interact().ok);assert.equal(s.battle.enemies[0].monsterId,'secret_1_0')
  duel.begin(hud,trip);duel.skip();field.update('duel',1,spot,0)
  const b=added(beforeDuel),left=meshes(f),right=meshes(b)
  assert(!f.visible&&b.visible);assert.equal(left.length,right.length)
  const shared=new Set(),privateLeft=new Set(),privateRight=new Set()
  for(const [i,p] of left.entries()){
    const q=right[i];assert.notEqual(p,q);assert.notEqual(p.material,q.material)
    if(p.geometry===q.geometry)shared.add(p.geometry)
    else{privateLeft.add(p.geometry);privateRight.add(q.geometry)}
  }
  assert([...shared].reduce((n,g)=>n+bytes(g),0)>10*1024*1024,'meaningful static buffers must actually be shared')
  assert(privateLeft.size>=2&&privateRight.size===privateLeft.size,'dynamic knees keep their own complete geometry')
  const version=m=>m.geometry.attributes.position.version
  const idle=left.map(version),initial=right.map(version)
  for(let i=0;i<4;i++)duel.update(2+i/30,1/30)
  assert.deepEqual(left.map(version),idle,'battle poses must not write even one hidden field buffer')
  const changing=right.filter((m,i)=>version(m)>initial[i])
  assert(changing.length>=2&&changing.every(m=>privateRight.has(m.geometry)),'real pose writes remain actor-local')
  const events=new Map()
  for(const g of [...shared,...privateLeft,...privateRight])g.addEventListener('dispose',()=>events.set(g,(events.get(g)||0)+1))
  const released=(set,times)=>{for(const g of set)assert.equal(events.get(g)||0,times)}
  while(G.partyAssists.pending(s))assert(trip.dispatch({type:'partyAssist',id:'juzo'}).ok)
  for(const enemy of s.battle.enemies)enemy.hp=1
  G._internals.loadEnemy(s,0);const action={type:'auto'},r=trip.dispatch(action)
  assert(r.ok);assert.equal(trip.receipt?.outcome,'win');duel.run(r.events,action);duel.skip()
  const retireField=()=>{trip.leave();trip.enter(spot,0);field.update('walk',2,spot,0);assert(!f.parent)}
  if(quality==='1'){
    duel.close();released(shared,0);released(privateRight,1);released(privateLeft,0);retireField()
  }else{
    retireField();released(shared,0);released(privateLeft,1);released(privateRight,0);duel.close()
  }
  released(shared,1);released(privateLeft,1);released(privateRight,1);trip.suspend()
}
// Changed data or wrong field scope must not lend an unrelated surface.
{
  setModelQuality('2')
  const scene=new T.Scene(),tex=textures(),trip={map:{area:{id:1}},current:()=>({id:45})}
  const make=(role,overrides={})=>createFoe('secret_1_0',tex,undefined,{scene,trip,role,...overrides})
  const field=make('field'),fg=meshes(field.root).map(m=>m.geometry),source=new Set(fg)
  const noSharing=actor=>{assert(meshes(actor.root).every(m=>!source.has(m.geometry)));actor.release()}
  const first=make('battle'),index=meshes(first.root).findIndex((m,i)=>m.geometry===fg[i]);assert(index>=0);first.release()
  const pos=fg[index].attributes.position.array;pos[0]+=1
  const changed=make('battle');assert.notEqual(meshes(changed.root)[index].geometry,fg[index]);changed.release()
  noSharing(make('battle',{trip:{...trip}}));noSharing(make('battle',{scene:new T.Scene()}))
  const map=trip.map;trip.map={area:{id:1}};noSharing(make('battle'));trip.map=map
  const spot=trip.current;trip.current=()=>({id:44});noSharing(make('battle'));trip.current=spot
  noSharing(createFoe('secret_1_0',textures(),undefined,{scene,trip,role:'battle'}))
  setModelQuality('1');noSharing(make('battle'));setModelQuality('2')
  field.release();field.release();noSharing(make('battle'))
}
console.log('Room 45 leases immutable merged batches only, with independent actors and last-owner disposal in both orders.')
