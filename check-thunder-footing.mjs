// Same dispatch -> cues -> live Three.js scene as the game. A coloured afterimage is not a battle mark.
import assert from 'node:assert/strict'
export function checkThunderFooting({G,createJourney,world,map,scene,hero,duel}){
  const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  let time=0
  function run(mode,{air=false,crowd=false,wave=false,skip=false,compact=false}={}){
   const j=createJourney(world,map,null,221,mode);j.begin()
   const s=j.state
   G.awardXP(s,1e7)
   // Give this fixture the actual book; the challenge runtime does not normally
   // own late equipment or all of its cards at the beginning of a new save.
   s.loadouts.katana=(mode==='challenge'?s.loadouts.katana:G.arsenal.presets.oboro).slice()
   s.souls.red.katana_thunder=3
   while(s.loadouts.katana.filter(id=>id==='katana_thunder').length<3){
     const i=s.loadouts.katana.indexOf('katana_basic');assert(i>=0);s.loadouts.katana[i]='katana_thunder'
   }
   G.arsenal.refresh(s)
   const fight=G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:crowd?['court_thread','court_tide']:['court_thread'],
     ...(wave?{waves:[['mob_0_2','mob_0_1','mob_0_0']]}:{})});assert(fight.ok,fight.reason)
   const b=s.battle,markEnemy=b.enemies[0]
   markEnemy.hp=markEnemy.maxhp=wave?1:20000;markEnemy.airborne=false
   G.loadEnemy(s,0)
   Object.assign(b,{heat:70,heatCap:300});s.crit=0
   const card=n=>{
     b.draw.push(...b.hand.splice(0))
     for(const c of n){
       const i=b.draw.findIndex(id=>G.katana.origin(s,id)===c)
       assert(i>=0,c+' is a genuine drawable '+mode+' card');b.hand.push(b.draw.splice(i,1)[0])
     }
   }
   const pre=new Set(scene.children),actual=[],x=hero.root
   let clip
   const hud=new Proxy({beat(c){clip=c;if(c.id==='katana_thunder'&&c.stage){assert.equal(c.impact,.53);assert.equal(c.span,.95)}},hit(h){if(h.type==='damage')actual.push([h.source,h.target,h.hp,h.hit,h.at])}},{get:(o,k)=>o[k]??(()=>{})})
   duel.begin(hud,j);duel.skip()
   if(compact)duel.switchView()
   const roots=scene.children.filter(o=>!pre.has(o)&&o.isGroup&&o.getObjectByProperty('isMesh',true))
   assert(roots.length===b.enemies.length,'actual enemies installed')
   const step=()=>duel.update(time+=1/90,1/90)
   const settle=(n=80)=>{for(let t=0;t<n;t++)step()}
   settle()
   const enemy=roots[0],mark=enemy.position.clone(),old=x.position.clone(),yaw=enemy.rotation.y
   card(['katana_thunder'])
   const act={type:'play',index:0},answer=j.dispatch(act);assert(answer.ok,answer.reason)
   const state=JSON.stringify(s),signature=h=>[h.source,h.target,h.hp,h.hit],expect=answer.events.filter(h=>h.type==='damage').map(signature)
   duel.run(answer.events,act)
    for(let f=0;duel.locked&&f<900;f++){
     if(skip&&f===8)duel.skip()
     else step()
   }
   assert(!duel.locked);const finish=x.position.clone();settle()
   const end=x.position.clone(),rear=(end.x-mark.x)*Math.sin(yaw)+(end.z-mark.z)*Math.cos(yaw)
   assert(rear<-.20,'stays behind the original facing instead of retracting ('+rear+')')
   assert(d(old,end)>1.0,'position really changed')
   assert(d(finish,end)<.25||skip,'no return on handoff to idle')
   const dy=Math.atan2(mark.x-end.x,mark.z-end.z)-x.rotation.y
   if(!wave)assert(Math.cos(dy)>.975,'the body turned to face its target')
   if(wave){
     assert.equal(s.battle.wave,2,'real kill must load next wave');assert(!duel.waveHandoff)
     for(const o of scene.children)if(!pre.has(o)&&o.isGroup&&o.getObjectByProperty('isMesh',true))assert(d(end,o.position)>.55,'arrival cannot materialize inside the player')
   }
   assert.equal(JSON.stringify(s),state,'rendering changes no combat rules or RNG')
   if(!skip)assert.deepEqual(actual.map(h=>h.slice(0,4)),expect)
   if(!wave){
     actual.length=0
     markEnemy.airborne=air
     // Pick a known legal hand from the game's distinct physical copies.
     card(['katana_basic','katana_thunder'])
     const next=j.dispatch(act);assert(next.ok,next.reason)
     const st=JSON.stringify(s)
     duel.run(next.events,act)
     assert(d(x.position,end)<.001,'next real attack starts at the planted mark')
     const openingSide=[]
     for(let n=0;duel.locked&&n<1400;n++){
       step()
       if(clip?.id==='katana_basic')openingSide.push((x.position.x-mark.x)*Math.sin(yaw)+(x.position.z-mark.z)*Math.cos(yaw))
     }
     assert(openingSide.length>8&&Math.max(...openingSide)<0,'next melee comes from behind')
     const automatic=next.events.filter(e=>e.type==='card-start'&&e.id==='katana_thunder'&&e.bookTrigger==='迅雷追击')
     assert(automatic.length>=(air?2:1),'real drawn/airborne-reserve 迅雷 auto-pursuits were played')
     assert.equal(JSON.stringify(s),st)
     assert.deepEqual(actual.map(h=>h.slice(0,4)),next.events.filter(h=>h.type==='damage').map(signature))
     const beforeTurn=x.position.clone()
     const turn=j.dispatch({type:'endTurn'});assert(turn.ok)
     const resolved=JSON.stringify(s);duel.run(turn.events,{type:'endTurn'})
     for(let n=0;duel.locked&&n<1800;n++)step()
     settle();assert(d(beforeTurn,x.position)<.27,'cooling/enemy turn does not send her to the old spawn')
     assert.equal(JSON.stringify(s),resolved)
     if(crowd){
       G.selectEnemy(s,1);card(['katana_basic']);const id=b.enemies[1].instanceId
       const p=x.position.clone(),other=j.dispatch(act);assert(other.ok,other.reason)
       actual.length=0;duel.run(other.events,act);assert(d(p,x.position)<.001)
       for(let f=0;duel.locked&&f<900;f++)step()
       assert(actual.some(h=>h[1]===id),'retargeted blow goes to the other live enemy')
     }
   }
   if(compact)duel.switchView()
   duel.close()
   return rear
  }
  const rows=[run('all-cards',{air:true,crowd:true}),run('challenge',{compact:true}),run('all-cards',{wave:true}),run('challenge',{skip:true})]
  console.log('迅雷: live rear & turn, follow-up, airborne pursuits, wave/skip, both rules modes:',rows.map(x=>x.toFixed(3)).join(', '),'m')
}
