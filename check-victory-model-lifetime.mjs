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

// A field opponent and its battle copy can coexist. Count starts at the real
// asset reader; stall only the network, so rapid changes and retirement are deterministic.
{
  const [{fieldEvents},{solidKit},{setModelQuality},{createFoe},{shippedFiles}]=await Promise.all([
    import('./dist/field.js'),import('./dist/geometry.js'),import('./dist/character-model.js'),
    import('./dist/foes.js'),import('./dist/character-assets.js')])
  const scene=new T.Scene(),tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
  const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,'all-cards')
  const pt=trip.begin({newGame:true,teach:true});trip.enter(pt,0)
  const field=fieldEvents(scene,trip,solidKit(JSON.parse(read('sculta.json'))),tex)
  const view=name=>field.update(name,1.25,pt,0),id='court_ember'
  const first=tier=>shippedFiles(id,tier)[0],requests=[],native=globalThis.fetch
  globalThis.fetch=(url,{signal})=>{
    requests.push(url.pathname.split('/').at(-1))
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))
  }
  let battle
  try{
    setModelQuality('1');const fieldActor=view('walk')
    assert(fieldActor?.root.visible);assert.deepEqual(requests.splice(0),[first('lite')])
    view('title');assert(!fieldActor.root.visible)
    for(const v of ['2','1','2'])setModelQuality(v)
    assert.deepEqual(requests,[],'the hidden field must not start any intermediate quality read')
    view('walk');view('walk')
    assert(fieldActor.root.visible);assert.deepEqual(requests.splice(0),[first('full')])
    view('duel');battle=createFoe(id,tex)
    assert.deepEqual(requests.splice(0),[first('full')],'normal battle warm-up still runs')
    setModelQuality('1')
    assert.deepEqual(requests.splice(0),[first('lite')],'the battle copy alone follows quality')
    battle.release();battle=null;trip.skipOpeningLesson();field.retireLesson();view('walk')
    await new Promise(resolve=>setImmediate(resolve))
    assert(!fieldActor.root.parent);assert.deepEqual(requests,[],'a retired field waiter must not resume')

    const tile=trip.map.zones.get(26).bossTile,spot={x:tile.x,y:tile.h,z:tile.z}
    trip.state.cleared['0:26']=true // an ordinary fight in an old save
    trip.enter(spot,0);assert(!trip.clearedBoss(tile))
    const hero=createYinling(null),duel=createDuel({scene,hero,trip,tex,takeCourtBoss:field.takeCourtBoss,
      camera:new T.PerspectiveCamera(46,1.62,.035,180),distance:{valueAsNumber:1.62},
      world:{stages:[172,268,364]},motion:{checked:true},lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
    setModelQuality('2');field.update('walk',1.25,spot,0)
    const body=scene.children.at(-1)
    assert(trip.interact().ok&&trip.state.battle.roomBossId==='lord_0')
    duel.begin(hud,trip);field.update('duel',1.26,spot,0)
    assert(body.visible&&body.parent===scene&&Math.abs(body.position.x-364)<3)
    assert.deepEqual(requests.splice(0),[shippedFiles('moonbreaker','full')[0]],'carry one pending rig into combat')
    setModelQuality('1')
    assert.deepEqual(requests.splice(0),[shippedFiles('moonbreaker','lite')[0]],'the arena owns quality changes')
    duel.close();assert(!body.parent)
  }finally{
    battle?.release()
    trip.skipOpeningLesson();field.retireLesson();trip.suspend();globalThis.fetch=native
  }
}
console.log('Hidden field foes defer quality reads; the battle copy and first visible restore each load once.')

// The Avenue Rider and Chapel Bishop each have separate field and duel actors. Use the production path, not
// a second createFoe alone, so a disconnected scope cannot silently pass.
{
  const [{fieldEvents},{solidKit},{enterCity,point},{setModelQuality}]=await Promise.all([
    import('./dist/field.js'),import('./dist/geometry.js'),import('./test-city-entry.mjs'),import('./dist/character-model.js')])
  const native=globalThis.fetch,tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
  const starts=[]
  const stalled=(url,{signal})=>{
    if(/\/(?:Rider|Bishop)(?:-Field)?\.glb$/.test(url.pathname))starts.push([url.pathname,signal])
    return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))
  }
  const list=root=>{const a=[];for(const part of root.children)if(!part.userData.cast)part.traverse(m=>{if(m.geometry)a.push(m.geometry)});return a}
  const core=(g,key)=>key==='index'?g.index:g.attributes[key]
  globalThis.fetch=stalled
  for(const [area,name] of [[1,'Rider'],[2,'Bishop']])for(const mode of ['all-cards','challenge'])for(const value of ['1','2']){
    starts.length=0
    const scene=new T.Scene(),hero=createYinling(null)
    const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),null,221,mode)
    if(mode==='challenge'){
      trip.begin({newGame:true});trip.state.chapterOneCleared=true
      assert(trip.enter(point(trip.map.curtain.gate.trigger),0).ok);assert(trip.interact().ok)
      assert(trip.travel(1,point(trip.area(1).ports[0].cell),0).ok)
    }else enterCity(trip)
    const s=trip.state,log=s.roomExploration
    if(area===1){
      s.cleared['1:45']=true;s.roomWins['1:45']=1;s.worldState.receipts.wing_1_49={status:'done'}
      log.avenue158GuardDefeated=true;log.chapterTwoSealRoute.step=5
    }else{
      // Isolate the consumer with the upstream receipts; use the real paired chapel entrance.
      log.chapterTwoSealRoute.step=7;log.chapterTwoSealRoute.towerMask=3
      log.keepWindSeal=log.clockNeedleSeal=true
      trip.enter(point(trip.map.ports.find(p=>p.to===2).cell),0)
      const door=trip.area(2).ports.find(p=>p.to===1)
      assert.equal(trip.passage()?.to,2);assert(trip.travel(2,point(door.cell),0,'paired').ok)
    }
    const spot=point(trip.map.zones.get(44).bossTile)
    trip.enter(spot,0);assert.equal(trip.current().id,44);assert.equal(trip.bossReason(),'')
    setModelQuality(value);scene.add(hero.root)
    const field=fieldEvents(scene,trip,solidKit(JSON.parse(read('sculta.json'))),tex)
    const duel=createDuel({scene,hero,trip,tex,camera:new T.PerspectiveCamera(46,1.62,.035,180),
      distance:{valueAsNumber:1.62},world:{stages:[172,268]},motion:{checked:true},
      lights:{sky:{material:{uniforms:{stage:{value:0}}}}},audio:{effect:noop}})
    const actorAdded=before=>{const roots=scene.children.filter(r=>!before.has(r)&&r.isGroup&&r.children[0]?.isGroup);assert.equal(roots.length,1);return roots[0]}
    try{
      const start=new Set(scene.children);field.update('walk',1.25,spot,0);const f=actorAdded(start)
      assert(f?.visible);const before=new Set(scene.children)
      assert(trip.interact(spot,0).ok);assert.equal(s.battle.enemies[0].monsterId,'lord_'+area)
      duel.begin(hud,trip);duel.skip();field.update('duel',1.25,spot,0)
      const b=actorAdded(before)
      assert(!f.visible&&b?.visible)
      assert.equal(starts.length,1,name+': field and battle must share the ongoing source read')
      assert(starts[0][0].endsWith('/'+name+(value==='1'?'-Field.glb':'.glb')))
      const a=list(f),z=list(b)
      assert.equal(a.length,z.length)
      let saved=0
      for(let i=0;i<a.length;i++){
        assert.notEqual(a[i],z[i])
        for(const key of ['index',...Object.keys(a[i].attributes)]){
          const p=core(a[i],key),q=core(z[i],key)
          if(!p){assert(!q);continue}
          assert.notEqual(p,q,'each renderer attribute has its own lifetime')
          if(key==='index'||key==='uv'){
            assert.equal(p.array,q.array);saved+=p.array.byteLength
          }else assert.notEqual(p.array.buffer,q.array.buffer)
        }
      }
      assert(saved>0,'the actual field-to-duel path must save CPU buffers')
      let disposed=0;for(const g of a)g.addEventListener('dispose',()=>disposed++)
      while(G.partyAssists.pending(s))assert(trip.dispatch({type:'partyAssist',id:'juzo'}).ok)
      for(const enemy of s.battle.enemies)enemy.hp=1
      G._internals.loadEnemy(s,0)
      const action={type:'auto'},result=trip.dispatch(action)
      assert.equal(trip.receipt?.outcome,'win')
      duel.run(result.events,action);duel.skip();duel.close()
      assert.equal(disposed,0,'retiring the battle must preserve the field geometry')
      assert(!starts[0][1].aborted,'the hidden field still owns its pending source read')
      trip.leave();trip.enter(spot,0);field.update('walk',1.26,spot,0)
      assert.equal(disposed,a.length,'the field still disposes its own geometry when retired')
      assert(starts[0][1].aborted,'the last owner retiring cancels the pending source read')
    }finally{
      duel.close();trip.suspend();globalThis.fetch=native
    }
    globalThis.fetch=stalled
  }
  globalThis.fetch=native
}
console.log('Avenue Rider and Chapel Bishop field and battle keep independent geometry and mutable pose attributes; only identical static CPU arrays are reused.')

// Fail closed if another map, another build tier, or an edited/dynamic static
// channel arrives. Match the whole pair before installing any of its arrays.
{
  const [{createFoe},{setModelQuality}]=await Promise.all([import('./dist/foes.js'),import('./dist/character-model.js')])
  for(const area of [1,2]){
    const scene=new T.Scene(),tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()}),trip={map:{area:{id:area}},current:()=>({id:44})}
    const hold=(_id,_q,signal)=>new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason),{once:true}))
    const make=(role,ctx=trip,stage=scene,sheet=tex)=>createFoe('lord_'+area,sheet,hold,{scene:stage,trip:ctx,role})
    const uvs=root=>{const out=[];root.children[0].traverse(o=>{if(o.geometry)out.push(o.geometry.attributes.uv)});return out}
    setModelQuality('2');const field=make('field'),source=uvs(field.root),last=source.at(-1)
    const known=new Set(source.map(a=>a.array))
    const miss=(label,...ctx)=>{const b=make('battle',...ctx);try{
      assert(uvs(b.root).every(a=>!known.has(a.array)),label)
    }finally{b.release()}}
    let retired=false
    try{
      const value=last.array[0];last.array[0]=1+value
      miss('changed UVs cannot partially share');last.array[0]=value
      last.setUsage(T.DynamicDrawUsage);miss('a dynamic UV opts the actor out');last.setUsage(T.StaticDrawUsage)
      miss('different journey',{...trip});trip.map.area.id=3-area;miss('different area');trip.map.area.id=area
      const map=trip.map;trip.map={area:{id:area}};miss('different map');trip.map=map
      miss('different scene',trip,new T.Scene());miss('missing scene',trip,null);miss('different texture atlas',trip,scene,Object.create(tex))
      const room=trip.current;trip.current=()=>({id:45});miss('different room');trip.current=room
      setModelQuality('1');miss('different build tier')
      setModelQuality('2')
      // A retiring exploration copy must not unregister a newer owner on the same scene.
      const next=make('field')
      for(const a of uvs(next.root))known.add(a.array)
      try{
        field.release();retired=true
        const b=make('battle')
        try{assert.equal(uvs(b.root)[0].array,uvs(next.root)[0].array)}finally{b.release()}
      }finally{next.release()}
    }finally{if(!retired)field.release()}
    miss('no stale arrays after field retirement')
  }
}

// Part of the mandatory victory/lifetime check, not an optional profiling script.
await import('./check-rider-source.mjs')

await import('./check-room45-batches.mjs')
