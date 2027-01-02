// Exercise the real presenter, not just a geometry factory. A discarded roster or a
// partially retained roster must not inherit a template from a previous placeEnemies call.
import assert from 'node:assert/strict'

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
  console.log('PASS post ambush double cobra: isolated across arrivals, per-actor materials, both release orders')
}
