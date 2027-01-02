// Actual equipped 胧太刀 and shipped GLB through createDuel. In particular,
// the fifth 168-damage echo used to pop after its actor had already vanished.
import assert from 'node:assert/strict'
import {Vector3} from './dist/vendor/three.js'
export function verifyOrdinaryShadows({G,createJourney,world,map,scene,duel,file}){
 for(let n=0;n<=5;n++){
  const j=createJourney(world,map,null,379,'all-cards');j.begin()
  const s=j.state;s.zone=0;s.node=637;G.awardXP(s,1e7)
  assert(G.dispatch(s,{type:'armWeapon',family:'katana'}).ok)
  assert(G.dispatch(s,{type:'katanaPreset',family:'katana',key:'oboro'}).ok)
  assert(G.startBattle(s,{zone:0,node:637,type:'战斗',roaming:true,monsters:[{id:'mob_0_0'},{id:'mob_0_1'}]}).ok)
  const b=s.battle;for(const e of b.enemies)e.hp=e.maxhp=25000
  G.loadEnemy(s,0);for(let i=0;i<n;i++)G.mirror.summon(s)
  Object.assign(b,{heat:120,heatCap:300,sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn})
  b.draw.push(...b.hand.splice(0))
  const ix=b.draw.findIndex(u=>G.definition(s,u)?.name.includes('胧太刀'))
  assert(ix>=0,'real equipped 胧太刀');b.hand.push(b.draw.splice(ix,1)[0])
  const hits=[],clips=[]
  const hud=new Proxy({beat:c=>{if(c.kind==='strike')clips.push(c)},hit(h,p,pov,burial,center){
    if(h.type!=='damage'||h.target==='player')return
    assert(center(h.target,new Vector3(),new Vector3()),'ordinary target has a real body anchor')
    if(h.shadow){
      const actor=scene.getObjectByName(h.shadow)
      assert(actor?.visible,'every ordinary clone is present on its own paid contact: '+file+'/'+n+' at '+h.at)
      assert(actor.children.length>0,'shipped actor, not an invisible receipt')
    }
    hits.push(h)
  }},{get:(o,k)=>o[k]??(()=>{})})
  duel.begin(hud,j);duel.skip()
  const action={type:'play',index:0},result=j.dispatch(action);assert(result.ok,result.reason)
  const expected=result.events.filter(h=>h.type==='damage'&&h.target!=='player')
  duel.run(result.events,action)
  for(let f=0;duel.locked&&f<1800;f++)duel.update(f/120,1/120)
  assert(!duel.locked&&hits.length===expected.length&&hits.length===n+1)
  assert.equal(new Set(hits.map(h=>h.at)).size,n+1)
  assert.deepEqual(hits.map(h=>[h.target,h.shadow??null,h.hp]),expected.map(h=>[h.target,h.shadow??null,h.hp]))
  assert(clips.every(c=>hits.at(-1).at<c.span),'no lengthening or post-clip contacts')
  console.log('PASS ordinary '+file+' / '+n+' visible source(s) at '+hits.map(h=>h.at.toFixed(3)).join(','))
  duel.close()
 }
}
