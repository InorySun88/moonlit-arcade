// Exercise the real presenter, not just a geometry factory. A discarded roster or a
// partially retained roster must not inherit a template from a previous placeEnemies call.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {createFoe} from './dist/foes.js'
import {setModelQuality} from './dist/character-model.js'

export function checkPostCobras({G,make,duel,scene}){
  const snake='mob_0_0',crow='mob_0_1',gargoyle='mob_0_2'
  const meshes=root=>{const out=[];root.traverse(o=>{if(o.isMesh)out.push(o)});return out}
  const disposed=list=>{
    let n=0
    for(const item of new Set(list))item.addEventListener('dispose',()=>n++)
    return ()=>n
  }
  for(const removed of [0,1]){
    const trip=make();trip.begin()
    const s=trip.state
    assert(G.startBattle(s,{zone:0,node:637,type:'战斗',roaming:true,fieldPostAmbush:true,
      monsters:[snake,crow],waves:[[gargoyle,snake,crow],[snake,crow,gargoyle,snake]]}).ok)
    const b=s.battle
    const prior=new Set(scene.children)
    const snakes=()=>scene.children.filter(o=>!prior.has(o)&&o.isGroup&&o.getObjectByProperty('isPointLight',true)?.distance===.098*5.4)
    duel.begin(new Proxy({},{get:()=>()=>{}}),trip);duel.skip()
    const previous=[]
    for(const wave of [1,2]){
      const [old]=snakes();assert.equal(snakes().length,1)
      const gs=meshes(old).map(o=>o.geometry),freed=disposed(gs);previous.push(...gs)
      const start=b.events.length
      G.effect(s,{op:'damage',targetMode:'all',mult:1e5},{source:'player',guaranteedHit:true})
      assert.equal(b.wave,wave+1)
      const raw=JSON.stringify(s)
      duel.run(b.events.slice(start),{type:'play'});duel.skip()
      assert.equal(JSON.stringify(s),raw);assert(!old.parent);assert.equal(freed(),gs.length)
    }
    const pair=snakes();assert.equal(pair.length,2)
    const rows=pair.map(meshes),gs=rows[0].map(o=>o.geometry)
    assert(gs.length>0&&gs.every(g=>!previous.includes(g)))
    assert.equal(rows[1].length,gs.length)
    for(const [i,m] of rows[1].entries()){
      assert(m.geometry===gs[i],'second post snake rebuilt immutable geometry')
      assert(m!==rows[0][i]&&m.parent!==rows[0][i].parent&&m.material!==rows[0][i].material)
    }
    const freed=disposed(gs),matCounts=rows.map(ms=>disposed(ms.map(m=>m.material)))
    const kept=1-removed,oldEnemy=b.enemies[removed===0?0:3]
    // Target/weapon refresh changes no ownership. Then remove either sibling first.
    duel.equip('oboro');assert.deepEqual(snakes(),pair)
    b.enemies=b.enemies.filter(e=>e!==oldEnemy);duel.equip('oboro')
    assert.deepEqual(snakes(),[pair[kept]]);assert.equal(freed(),0)
    assert.equal(matCounts[removed](),new Set(rows[removed].map(m=>m.material)).size)
    assert.equal(matCounts[kept](),0)
    // An additional *single* new cobra cannot borrow from the one already in the scene.
    b.enemies.push({...oldEnemy,instanceId:'next-placement-cobra'});duel.equip('oboro')
    const added=snakes().find(o=>o!==pair[kept]);assert(added)
    assert(meshes(added).every(m=>!gs.includes(m.geometry)))
    duel.close();duel.close()
    assert.equal(freed(),new Set(gs).size)
    assert.equal(matCounts[kept](),new Set(rows[kept].map(m=>m.material)).size)
  }
  // The same two real snakes in an ordinary battle must not share.
  const ordinary=make();ordinary.begin()
  const context={zone:0,node:637,type:'战斗',roaming:true,fieldPostAmbush:true,
    monsters:[snake,crow],waves:[[gargoyle,snake,crow],[snake,crow,gargoyle,snake]]}
  assert(G.startBattle(ordinary.state,structuredClone(context)).ok)
  const ordinaryBattle=ordinary.state.battle,normalRoster=ordinaryBattle.enemies
  assert.equal(normalRoster[0].monsterId,snake)
  ordinaryBattle.encounterContext.fieldPostAmbush=false
  normalRoster.splice(1,normalRoster.length-1,{...normalRoster[0],instanceId:'ordinary-new-cobra'})
  const prior=new Set(scene.children)
  const snakes=()=>scene.children.filter(o=>!prior.has(o)&&o.isGroup&&o.getObjectByProperty('isPointLight',true)?.distance===.098*5.4)
  duel.begin(new Proxy({},{get:()=>()=>{}}),ordinary);duel.skip()
  const [a,b]=snakes();assert(a&&b)
  assert(meshes(b).every(m=>!meshes(a).some(n=>n.geometry===m.geometry)))
  duel.close()
  // One real actor plus its reflection is not a repeated model construction.
  const mirror=make();mirror.begin()
  assert(G.startBattle(mirror.state,structuredClone(context)).ok)
  mirror.state.battle.enemies.splice(1)
  duel.begin(new Proxy({},{get:()=>()=>{}}),mirror);duel.skip()
  const [owner]=snakes();assert(owner)
  const [foe]=mirror.state.battle.enemies
  mirror.state.battle.enemies.push({...foe,instanceId:'test-image',reflectionOf:foe.instanceId})
  duel.equip('oboro')
  assert.equal(snakes().length,2)
  const image=snakes().find(o=>o!==owner)
  assert(meshes(image).every((m,i)=>m.geometry===meshes(owner)[i].geometry))
  // A fresh real actor still cannot borrow from the old actor or its image.
  mirror.state.battle.enemies.push({...foe,instanceId:'test-new-cobra'})
  duel.equip('oboro')
  const added=snakes().find(o=>o!==owner&&o!==image);assert(added)
  assert(meshes(added).every(m=>!meshes(owner).some(n=>n.geometry===m.geometry)))
  duel.close()
  console.log('PASS post ambush double cobra: isolated across arrivals, both release orders, ordinary and reflection exclusions')
  for(const at of [1,2])for(const after of [false,true]){
    const trip=make();trip.begin()
    assert(G.startBattle(trip.state,structuredClone(context)).ok)
    const roster=trip.state.battle.enemies
    roster.splice(1,roster.length-1,{...roster[0],instanceId:'second-scene-cobra'})
    const add=scene.add,error=Error('injected scene attachment')
    let n=0,root,shadow,geos,mats,light,freed,matFreed,lightFreed
    try{
      scene.add=function(...nodes){
        if(nodes.length!==2||nodes[0].getObjectByProperty('isPointLight',true)?.distance!==.098*5.4)
          return add.apply(this,nodes)
        if(++n!==at)return add.apply(this,nodes)
        ;[root,shadow]=nodes
        geos=meshes(root).map(m=>m.geometry);mats=meshes(root).map(m=>m.material)
        light=root.getObjectByProperty('isPointLight',true)
        freed=disposed(geos);matFreed=disposed([...mats,shadow.material]);lightFreed=disposed([shadow.geometry])
        if(after)add.apply(this,nodes)
        throw error
      }
      assert.throws(()=>duel.begin(new Proxy({},{get:()=>()=>{}}),trip),e=>e===error)
    }finally{scene.add=add}
    assert.equal(n,at)
    assert.equal(root.parent,null);assert.equal(root.children.length,0);assert.equal(shadow.parent,null);assert.equal(light.parent,null)
    assert.equal(lightFreed(),1);assert.equal(matFreed(),new Set(mats).size+1)
    assert.equal(freed(),at===1?geos.length:0)
    duel.close()
    assert.equal(freed(),geos.length)
  }
  console.log('PASS scene attachment rollback before/after add for first/second actor')
}

// Inject in Group.add before or after real attachment, as a synchronous event
// listener could throw. A failed first build must not publish rows. A failed
// borrower must not take ownership or dispose any shared geometry.
export function checkConstructionFailure(){
  const own=(batch,tex)=>createFoe('mob_0_0',tex,undefined,{role:'battle',cobraBatch:batch})
  const add=T.Group.prototype.add,disposeGeometry=T.BufferGeometry.prototype.dispose,
    disposeMaterial=T.Material.prototype.dispose,disposeLight=T.PointLight.prototype.dispose
  const listener=Error('injected cobra attachment')
  for(const tier of [1,2]){
    setModelQuality(tier)
    const tex=new Proxy({},{get:(o,k)=>o[k]??=new T.Texture()})
    for(const borrowed of [false,true])for(const at of [1,5])for(const after of [false,true]){
      const batch={owners:0,rows:[]},a=borrowed?own(batch,tex):null
      const shared=batch.rows.map(row=>row[2]),disposals=[],freedMats=[],freedLights=[],attached=[]
      let n=0,lamp
      try{
        T.Group.prototype.add=function(...nodes){
          const [node]=nodes
          if(node?.isPointLight)lamp=node
          if(!node?.isMesh)return add.apply(this,nodes)
          attached.push(node)
          if(++n!==at)return add.apply(this,nodes)
          if(after)add.apply(this,nodes)
          throw listener
        }
        T.BufferGeometry.prototype.dispose=function(){disposals.push(this);return disposeGeometry.call(this)}
        T.Material.prototype.dispose=function(){freedMats.push(this);return disposeMaterial.call(this)}
        T.PointLight.prototype.dispose=function(){freedLights.push(this);return disposeLight.call(this)}
        assert.throws(()=>own(batch,tex),error=>error===listener)
      }finally{
        T.Group.prototype.add=add;T.BufferGeometry.prototype.dispose=disposeGeometry
        T.Material.prototype.dispose=disposeMaterial;T.PointLight.prototype.dispose=disposeLight
      }
      assert.equal(n,at);assert.equal(batch.owners,Number(borrowed))
      assert.deepEqual(batch.rows.map(row=>row[2]),shared)
      assert.equal(new Set(disposals).size,disposals.length,'geometry disposed more than once')
      assert.equal(new Set(freedMats).size,15);assert.equal(freedMats.length,15)
      assert.deepEqual(freedLights,[lamp]);assert.equal(lamp.parent,null)
      for(const node of attached){
        assert.equal(node.parent,null);assert(freedMats.includes(node.material))
        if(!borrowed)assert(disposals.includes(node.geometry))
      }
      if(borrowed)assert.equal(disposals.length,0,'failed borrower disposed live owner geometry')
      // Retry successfully, release either actor first, then release twice.
      const first=a||own(batch,tex),second=own(batch,tex),gs=batch.rows.map(row=>row[2])
      let freed=0
      for(const g of gs)g.addEventListener('dispose',()=>freed++)
      const order=after?[first,second]:[second,first]
      order[0].release();order[0].release()
      assert.equal(freed,0);assert.equal(batch.owners,1)
      order[1].pose(.4,.3,.2,.1);order[1].release();order[1].release()
      assert.equal(freed,gs.length);assert.equal(batch.owners,0);assert.equal(batch.rows.length,0)
    }
  }
  setModelQuality(2)
  console.log('PASS 16 cobra attachment exceptions: first/borrowed, before/after attach, retry and both release orders, Lite/Full')
}
