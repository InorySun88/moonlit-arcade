// Fast ownership/LOD regression for the one-mount workshop transfer.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {buildCastle,pairedFittingBoundary,pairedFittingKeys,workshopFittingHandoff} from './dist/castle.js'
import {buildMap} from './dist/area.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {readPainter} from './dist/district-painters.js'
import {loadTestRules} from './load-test-rules.mjs'
import {readFileSync} from 'node:fs'
import {districtLoading} from './dist/district-loading.js'
import {wallFittings} from './dist/outer-fittings.js'

const begin=workshopFittingHandoff(),map=(workshopPhase,id=0)=>({area:{id},workshopPhase})
const solid=new T.BoxGeometry(),drum=new T.CylinderGeometry(1,1,1,24),m={enamel:{},glow:{}}
const fresh=()=>new Map([[drum,new T.CylinderGeometry(1,1,1,6)]])
const fitting=(tx,proxies)=>tx.bind(wallFittings({kit:{star:solid,escutcheon:solid},m,proxies,cube:solid,drum,cap:solid,plane:solid,disc:solid},true),proxies)
const events=new Map()
function watch(g){if(!events.has(g)){events.set(g,0);g.addEventListener('dispose',()=>events.set(g,events.get(g)+1))}return g}
function geometries(record,pr){return record.meshes.flatMap(({g})=>[g,pr.get(g)].filter(Boolean).map(watch))}
const initial=begin(map(0)),p0=fresh(),get=fitting(initial,p0),kept=get('stool'),removed=get('damp')
const old=geometries(kept,p0),drop=geometries(removed,p0)
assert(old.length>kept.meshes.length&&drop.length>0)
initial.finish(true)
const change=begin(map(1),true),p1=fresh()
assert.deepEqual(new Set([...old,...drop]),change.held)
assert.strictEqual(fitting(change,p1)('stool'),kept)
assert.deepEqual(geometries(kept,p1),old,'near/far GPU models are returned in the right slots')
change.finish(true)
assert(!change.held,'settled painter cannot retain departed meshes')
for(const g of old)assert.equal(events.get(g),0)
for(const g of drop)assert.equal(events.get(g),1)
const failed=begin(map(5),true),p2=fresh()
assert.strictEqual(fitting(failed,p2)('stool'),kept)
failed.finish(false)
for(const g of old)assert.equal(events.get(g),1,'failed mount frees even already-claimed geometry')
const reload=begin(map(1)),p3=fresh(),newModel=fitting(reload,p3)('stool')
assert.notStrictEqual(newModel,kept,'Continue after failure builds fresh')
reload.finish(true)
const cold=begin(map(undefined,1),false)
assert(!cold.held,'ordinary district exit uses normal disposal');cold.finish(true)
const back=begin(map(1),false),p4=fresh()
assert.notStrictEqual(fitting(back,p4)('stool'),newModel,'return to the region cannot reuse a departed GPU object')
back.finish(true)
assert.equal(begin(map(undefined),false),null,'legacy/tour layout has no story cache')
const finished=begin(map(7),false)
assert(!finished.held,'entering the final phase without impact is cold');finished.finish(true)
assert.equal(begin(map(undefined,2)),null,'an unsupported district has no idle pool')

// Authoritative, fully furnished canonical wall/Avenue. This test guards the
// allowlist against future fitting edits, including the packed joinery branch.
const read=f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney,restoreCell}=await import('./dist/rpg.js'),data=JSON.parse(read('area.json'))
const j=createJourney(JSON.parse(read('rules/world-map.json')),buildMap({...data,workshopPhase:7}),null,321,'challenge')
const a=j.map,b=j.area(1),kit=solidKit(JSON.parse(read('sculta.json'))),scene=new T.Scene(),lights=lighting(scene,{carving:new T.Texture()})
await readPainter(1)
function models(layout) {
  const recipes=new Map(),layer=new T.Group()
  let bindings=0
  buildCastle(layer,layout,kit,lights,{bind(bake,proxies){
    bindings++
    return key=>{
      const model=bake(key)
      if(!recipes.has(key))recipes.set(key,{model,lods:model.meshes.map(({g})=>proxies.get(g))})
      return model
    }
  }})
  assert.equal(bindings,1,'only the main furnishing painter may share recipes')
  return {recipes,layer}
}
const outer=models(a),avenue=models(b)
function attribute(g){return g&&[g.array,g.itemSize,g.normalized,g.usage,g.gpuType]}
function sameGeometry(x,y){
  assert.equal(!!x,!!y)
  if(!x)return
  assert.equal(x.type,y.type);assert.deepEqual(x.drawRange,y.drawRange);assert.deepEqual(x.groups,y.groups)
  assert.deepEqual(x.userData,y.userData);assert.deepEqual(Object.keys(x.attributes),Object.keys(y.attributes))
  for(const k of Object.keys(x.attributes))assert.deepEqual(attribute(x.attributes[k]),attribute(y.attributes[k]))
  assert.deepEqual(attribute(x.index),attribute(y.index))
  for(const g of [x,y]){g.computeBoundingBox();g.computeBoundingSphere()}
  assert.deepEqual(x.boundingBox,y.boundingBox);assert.deepEqual(x.boundingSphere,y.boundingSphere)
}
for(const key of pairedFittingKeys){
  const x=outer.recipes.get(key),y=avenue.recipes.get(key)
  assert(x&&y,'matching real recipe '+key)
  assert.deepEqual(x.model.size,y.model.size)
  assert.deepEqual(x.model.light,y.model.light)
  assert.equal(x.model.meshes.length,y.model.meshes.length)
  for(let i=0;i<x.model.meshes.length;i++){
    const u=x.model.meshes[i],v=y.model.meshes[i]
    assert.strictEqual(u.mat,v.mat)
    assert.deepEqual(u.tint,v.tint)
    sameGeometry(u.g,v.g);sameGeometry(x.lods[i],y.lods[i])
  }
}
for(const [wa,av] of [[56,0],[534,68]]){
  for(const [source,dest,room,other] of [[a,b,wa,av],[b,a,av,wa]]){
    const port=source.ports.find(p=>p.room===room&&p.dest===other&&p.to===dest.area.id)
    const landing=dest.ports.find(p=>p.room===other&&p.dest===room&&p.to===source.area.id).cell
    const pos={x:landing.x,y:landing.h,z:landing.z}
    assert(pairedFittingBoundary(source,dest,port,pos))
    assert(pairedFittingBoundary(source,dest,{...port,end:landing},pos),'resolved real south door')
    assert(!pairedFittingBoundary(source,dest,{...port,high:true},pos))
    assert(!pairedFittingBoundary(source,dest,{...port,cell:{}},pos))
    assert(!pairedFittingBoundary(source,dest,port,{...pos,x:pos.x+9999}))
    const legacy={...a,workshopPhase:undefined}
    assert(!pairedFittingBoundary(source===a?legacy:source,dest===a?legacy:dest,port,pos))
    assert(restoreCell(dest,pos)===landing)
    assert(!restoreCell(dest,{x:port.cell.x,y:port.cell.h,z:port.cell.z}),'old live position not recoverable on new map')
  }
}
for(const port of [...a.ports,...b.ports].filter(p=>p.high||p.room===527)){
  assert(!pairedFittingBoundary(port.to===0?b:a,port.to===0?a:b,port,{x:0,y:0,z:0}),'unmeasured links must stay cold')
}
// A shared recipe transfers both directions, while a non-shared recipe stays
// owned only by its own scene. A departure to a non-paired area discards it.
const beginPair=workshopFittingHandoff(),initialPair=beginPair(map(7))
const pA=fresh(),fA=fitting(initialPair,pA),sharedRecipe=fA('bench'),privateRecipe=fA('stool')
const keep=geometries(sharedRecipe,pA),discard=geometries(privateRecipe,pA)
initialPair.finish(true)
const first=beginPair(map(undefined,1),false,true),pB=fresh()
assert.deepEqual(first.held,new Set(keep));assert.strictEqual(fitting(first,pB)('bench'),sharedRecipe)
assert(discard.every(g=>!first.held.has(g)));first.finish(true)
const second=beginPair(map(7),false,true),pC=fresh()
assert.deepEqual(second.held,new Set(keep));assert.strictEqual(fitting(second,pC)('bench'),sharedRecipe)
second.finish(false);assert(keep.every(g=>events.get(g)===1))
const again=beginPair(map(7),false,true)
assert(!again.held,'retry after failure cannot resurrect disposed geometry')
again.finish(true);assert.equal(beginPair(map(undefined,2)),null)
const afterExit=beginPair(map(undefined,1),false,true)
assert(!afterExit.held,'return after an unsupported district cannot reuse departed geometry')
afterExit.finish(true)

// The committed transition retry panel never permits cancellation or BFCache
// restoration into an empty scene; it retries the render without a second trip.
{
  const made=[],listeners={},node=()=>({textContent:'',hidden:false,open:false,className:'',classList:{add(){}},setAttribute(){},removeAttribute(){},before(){},after(){},append(){},remove(){},focus(){},showModal(){this.open=true},close(){this.open=false}})
  const loading=node(),progress=node(),label=node(),retry=node()
  loading.querySelector=k=>({progress,p:label,button:retry})[k]
  const priorDoc=globalThis.document,priorListen=globalThis.addEventListener,priorWarn=console.warn
  globalThis.document={createElement:()=>{const n=node();made.push(n);return n},createComment:node,body:node()}
  globalThis.addEventListener=(name,fn)=>listeners[name]=fn
  console.warn=()=>{}
  try{
    const panel=districtLoading(loading,(_,zh)=>zh),[host,cancel]=made
    let attempts=0,arrivals=0
    panel.recover(()=>{if(++attempts===1)throw Error('injected cold mount fault')},()=>arrivals++)
    assert(host.open&&panel.active&&cancel.hidden)
    cancel.onclick();host.oncancel({preventDefault(){}});panel.close();listeners.pagehide({persisted:true})
    assert(host.open&&panel.active&&arrivals===0)
    retry.onclick();assert(host.open&&panel.active&&arrivals===0&&attempts===1)
    retry.onclick();assert(!host.open&&!panel.active&&arrivals===1&&attempts===2&&!cancel.hidden)
  }finally{globalThis.document=priorDoc;globalThis.addEventListener=priorListen;console.warn=priorWarn}
}
console.log('98 exact wall/Avenue near+relief recipes; four physical port directions, unsupported links, ownership and committed retry verified')
