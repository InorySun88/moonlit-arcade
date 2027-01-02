// Same dispatch -> cues -> live Three.js scene as the game. A coloured afterimage is not a battle mark.
import assert from 'node:assert/strict'
import {setImmediate as yieldBetweenCases} from 'node:timers/promises'
import {Raycaster,Vector3} from './dist/vendor/three.js'
export async function checkThunderFooting({G,createJourney,world,map,scene,hero,duel,camera,practice}){
  const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  let time=0
  function run(mode,{air=false,crowd=false,wave=false,skip=false,compact=false}={}){
   const mem=new Map(),disk={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)}
   const j=createJourney(world,map,wave?disk:null,221,mode);j.begin()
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
   assert(Math.abs(end.y-old.y)<.005,'the planted combat foot does not inherit an airborne height')
   if(crowd&&!compact){
     // The old static gallery camera still contained both origins on screen,
     // yet looked through the actual enemy mesh to reach the player's torso.
     scene.updateMatrixWorld(true)
     const head=hero.head.getWorldPosition(new Vector3()),chest=head.clone().lerp(end,.43)
     const dir=chest.clone().sub(camera.position),length=dir.length()
     const ray=new Raycaster(camera.position,dir.normalize(),0,length-.06)
     const covers=ray.intersectObject(enemy,true).some(({object})=>{
       for(let o=object;o;o=o.parent)if(!o.visible)return false
       return true
     })
     assert(!covers,'a planted rear mark must be visible past the enemy mesh')
     const foeChest=mark.clone().add(new Vector3(0,1.02,0))
     for(const point of [head,chest,foeChest]){
       point.project(camera);assert(Math.abs(point.x)<.95&&Math.abs(point.y)<.95&&point.z<1,'both combatants stay on camera')
     }
   }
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
     const walk=[],enemyStart=[]
     for(let n=0;duel.locked&&n<1800;n++){
       step()
       if(clip?.kind==='turn-home')walk.push(x.position.clone())
       if(!enemyStart.length&&clip?.kind==='enemy')enemyStart.push(x.position.clone())
     }
     settle();assert(d(old,x.position)<.04,'genuine turn boundary returns to original opening mark')
     assert(d(beforeTurn,old)>1&&walk.length>10&&walk.some(p=>d(p,old)>.4&&d(p,beforeTurn)>.4),'traverses the gap before enemy actions')
     if(enemyStart.length)assert(d(enemyStart[0],old)<.04,'enemy phase starts only after return')
     assert.equal(JSON.stringify(s),resolved)
     if(crowd){
       G.selectEnemy(s,1);card(['katana_basic']);const id=b.enemies[1].instanceId
       const p=x.position.clone(),other=j.dispatch(act);assert(other.ok,other.reason)
       actual.length=0;duel.run(other.events,act);assert(d(p,x.position)<.001)
       for(let f=0;duel.locked&&f<900;f++)step()
       assert(actual.some(h=>h[1]===id),'retargeted blow goes to the other live enemy')
     }
   }
   if(wave){
     const snapshot=JSON.stringify(j.state),count=actual.length,checkpoint=[...mem.values()]
     assert(j.save());assert.deepEqual([...mem.values()],checkpoint,'live wave may not write')
     assert(checkpoint.every(v=>!JSON.parse(v).state.battle&&!JSON.parse(v).battleView))
     assert(d(end,x.position)<.055,'live after lethal travel against the departed wave')
     assert.equal(actual.length,count);assert.equal(JSON.stringify(j.state),snapshot)
   }
   if(compact)duel.switchView()
   duel.close()
   if(crowd&&!compact){
     // Begin a separate boss encounter in the SAME theatre. The old gallery
     // mark and its camera must not survive the encounter boundary.
     const j2=createJourney(world,map,null,222,mode);j2.begin();j2.state.node=26
     assert(G.startBattle(j2.state,{zone:0,node:26,type:'主Boss',roomBossId:'lord_0',monsters:['lord_0']}).ok)
     duel.begin(hud,j2);duel.skip();settle()
     assert(Math.abs(x.position.x-end.x)>50&&x.position.y===0&&x.position.z>0,'fresh arena and normal front mark')
     assert(Math.abs(camera.position.x-x.position.x)<15,'camera has left the previous arena')
     duel.close()
   }
   return rear
  }
  const rows=[run('all-cards',{air:true,crowd:true}),run('challenge',{compact:true}),run('all-cards',{wave:true}),run('challenge',{skip:true})]
  console.log('迅雷: live rear & turn, follow-up, airborne pursuits, wave/skip, both rules modes:',rows.map(x=>x.toFixed(3)).join(', '),'m')
  await yieldBetweenCases()
  // Practice reuses this theatre: a new combat object is not another turn.
  // Use its actual fixed hand and its real fresh trial, including free redeal.
  const owner=G.newGame(369,'all-cards'),drill=practice(owner,'katana')
  drill.choose('oboro')
  const quiet=new Proxy({},{get:()=>()=>{}}),step=()=>duel.update(time+=1/90,1/90)
  duel.begin(quiet,drill);duel.skip();for(let n=0;n<60;n++)step()
  const front=hero.root.position.clone()
  for(const again of [()=>drill.deal(),()=>drill.choose('oboro')]){
    // Return to the fixed hand as a player would, then move behind the dummy.
    if(!drill.state.battle.freePractice){drill.choose('oboro');duel.equipNewPractice(drill.style)}
    const b=drill.state.battle,i=b.hand.findIndex(c=>G.katana.origin(drill.state,c)==='katana_thunder')
    assert(i>=0);const act={type:'play',index:i},r=drill.dispatch(act);assert(r.ok,r.reason)
    duel.run(r.events,act);for(let n=0;duel.locked&&n<1200;n++)step()
    assert(front.distanceTo(hero.root.position)>2,'through-cut planted a different mark')
    again();assert.notEqual(drill.state.battle,b)
    const fresh=JSON.stringify(drill.state)
    duel.equipNewPractice(drill.style);for(let n=0;n<80;n++)step()
    assert(hero.root.position.distanceTo(front)<.04,'new trial/fixed hand starts on front mark')
    assert.equal(JSON.stringify(drill.state),fresh,'resetting the theatre cannot redeal or alter the new trial')
  }
  duel.close()
  await yieldBetweenCases()
  await checkThunderSkip({G,createJourney,world,map,scene,hero,duel})
}

// Commit actual rules once, then compare normal playback against skipping at
// the start, in the outgoing hit, and after the next party has started entering.
export async function checkThunderSkip({G,createJourney,world,map,scene,hero,duel}){
  function exercise(mode,kind,at){
    const wave=kind==='wave',retarget=kind==='retarget'
    const j=createJourney(world,map,null,221,mode);j.begin();const s=j.state
    G.awardXP(s,1e7);s.souls.red.katana_thunder=3
    s.loadouts.katana=(mode==='challenge'?s.loadouts.katana:G.arsenal.presets.oboro).slice()
    while(s.loadouts.katana.filter(id=>id==='katana_thunder').length<3){
      const i=s.loadouts.katana.indexOf('katana_basic');assert(i>=0);s.loadouts.katana[i]='katana_thunder'
    }
    G.arsenal.refresh(s)
    const encounter=G.startBattle(s,{zone:0,node:4,type:'战斗',
      monsters:wave?['court_thread']:['court_thread','court_tide'],...(wave?{waves:[['court_thread','court_tide']]}:{})})
    assert(encounter.ok,encounter.reason)
    const b=s.battle;for(const e of b.enemies){e.hp=e.maxhp=wave?1:20000;e.airborne=kind==='air-chain'}
    G.loadEnemy(s,0);Object.assign(b,{heat:70,heatCap:300});s.crit=0
    const hand=(...ids)=>{
      b.draw.push(...b.hand.splice(0))
      for(const id of ids){const k=b.draw.findIndex(v=>G.katana.origin(s,v)===id);assert(k>=0);b.hand.push(b.draw.splice(k,1)[0])}
    }
    const pre=new Set(scene.children),roots=()=>scene.children.filter(o=>!pre.has(o)&&o.isGroup&&o.getObjectByProperty('isMesh',true))
    const hits=[],waves=[],completed=[]
    const hud=new Proxy({beat:c=>{if(c.kind==='strike'&&c.id==='katana_thunder'&&c.stage){assert.equal(c.impact,.53);assert.equal(c.span,.95)}},hit:h=>{if(h.type==='damage')hits.push([h.source,h.target,h.hp,h.hit])},wave:n=>waves.push(n),complete:()=>completed.push(1)},{get:(o,k)=>o[k]??(()=>{})})
    duel.begin(hud,j);duel.skip()
    let t=0;const step=()=>duel.update(t+=1/90,1/90),settle=()=>{for(let k=0;k<80;k++)step()}
    settle()
    const old=roots(),origin=hero.root.position.clone()
    const take=()=>({position:hero.root.position.clone(),yaw:hero.root.rotation.y})
    const act=(a,skipAt)=>{
      const r=j.dispatch(a);assert(r.ok,r.reason)
      hits.length=0
      const state=JSON.stringify(s),receipt=JSON.stringify(j.receipt),count=completed.length
      const expected=r.events.filter(h=>h.type==='damage').map(h=>[h.source,h.target,h.hp,h.hit])
      duel.run(r.events,a)
      for(let k=0;duel.locked&&k<12000;k++){
        if(k===skipAt){duel.skip();break}
        step()
      }
      assert(!duel.locked);assert(!duel.waveHandoff)
      assert.equal(completed.length-count,1)
      if(skipAt===undefined)assert.deepEqual(hits,expected)
      else assert.deepEqual(hits,expected.slice(0,hits.length),'skip cannot deliver the same hit twice')
      assert.equal(JSON.stringify(s),state);assert.equal(JSON.stringify(j.receipt),receipt)
      settle()
      return r
    }
    const play={type:'play',index:0},turn={type:'endTurn'}
    let target
    if(wave){
      hand('katana_basic','katana_thunder')
      const outgoing=b.enemies[0].instanceId,heldThunder=b.hand[1]
      const r=act(play,at),arrivals=r.events.filter(e=>e.type==='breach-wave')
      assert.equal(arrivals.length,1)
      target=arrivals[0].units[0].instanceId
      // A finished paid attack does not borrow a new wave as its follow-up
      // target. The not-yet-started physical Thunder card stays in hand.
      const contacts=r.events.filter(e=>e.type==='damage')
      assert(contacts.length&&contacts.every(e=>e.target===outgoing))
      assert.equal(contacts.reduce((sum,e)=>sum+e.hp,0),1)
      assert(r.events.indexOf(contacts.at(-1))<r.events.indexOf(arrivals[0]))
      assert(!r.events.some(e=>e.type==='card-start'&&e.id==='katana_thunder'))
      assert(b.hand.includes(heldThunder),'uncommitted pursuit must not consume the held card')
      assert(b.enemies.every(e=>e.hp===e.maxhp),'the incoming party remains untouched')
      assert.equal(b.wave,2);assert(old.every(o=>!o.parent),'released outgoing roster')
      assert(roots().length===2,'one installed copy per incoming unit')
      assert.equal(new Set(waves.filter(n=>n>0)).size,waves.filter(n=>n>0).length,'no duplicate wave banner')
      // Only a separate, legal play of that physical Thunder may enter the
      // new enemy's rear mark. Check the same path whether either clip is skipped.
      const index=b.hand.indexOf(heldThunder);assert.equal(G.cardReason(s,index),'')
      const next=act({type:'play',index},at)
      const cast=next.events.find(e=>e.type==='card-start'&&e.id==='katana_thunder')
      assert(cast?.instanceId===heldThunder&&!cast.bookTrigger&&cast.targets.includes(target))
      assert(next.events.some(e=>e.type==='damage'&&e.target===target&&e.hp>0))
      assert(next.events.filter(e=>e.type==='damage').every(e=>e.target===target))
      assert(old.every(o=>!o.parent),'separate Thunder cannot revive the old actors')
      assert(hero.root.position.z<roots()[0].position.z-.2,'skip must preserve rear, not front')
    }else if(retarget){
      hand('katana_thunder');act(play)
      G.selectEnemy(s,1);target=b.enemies[1].instanceId
      hand('katana_basic');const r=act(play,at)
      assert(r.events.some(e=>e.type==='damage'&&e.target===target),'new target is a live hit')
    }else{
      target=b.enemies[0].instanceId
      hand('katana_basic','katana_thunder');const r=act(play,at)
      assert(r.events.filter(e=>e.type==='card-start'&&e.id==='katana_thunder'&&e.bookTrigger==='迅雷追击'&&e.targets.includes(target)).length>=(kind==='air-chain'?2:1))
    }
    const end=take(),afterAction=JSON.stringify(s)
    // A real hand stays mounted; the player can replay this encounter from
    // its pre-battle save, never cold-resume these already-spent cards.
    settle()
    assert(end.position.distanceTo(hero.root.position)<.055,'live '+mode+'/'+kind+': '+end.position.distanceTo(hero.root.position)+' m')
    act(turn)
    const afterTurn=take()
    assert(origin.distanceTo(afterTurn.position)<.04,'retargeted chain returns only on the actual turn boundary')
    hand('katana_basic')
    const nextOrigin=take(),next=j.dispatch(play);assert(next.ok)
    duel.run(next.events,play)
    assert(hero.root.position.distanceTo(nextOrigin.position)<1e-6,'next real strike begins from held mark')
    duel.skip();duel.close()
    return {end,afterTurn,afterAction,target,initial:origin}
  }
  for(const mode of ['all-cards','challenge'])for(const kind of ['wave','retarget','chained','air-chain']){
    await yieldBetweenCases()
    const normal=exercise(mode,kind,undefined)
    for(const at of kind==='retarget'?[0,25]:[0,25,120]){
      await yieldBetweenCases()
      const skipped=exercise(mode,kind,at),d=normal.end.position.distanceTo(skipped.end.position)
      assert.equal(skipped.target,normal.target);assert.equal(skipped.afterAction,normal.afterAction)
      assert(d<.04,'normal/skip anchor differs ('+mode+'/'+kind+'/'+at+'): '+d)
      assert(Math.cos(normal.end.yaw-skipped.end.yaw)>.998,'normal/skip facing differs')
      assert(normal.afterTurn.position.distanceTo(skipped.afterTurn.position)<.04)
    }
    console.log(mode,kind,'正常播放、跳过、敌回合下一刀一致')
  }
}

// A physical rear mark is not a second retreat destination. The approved real
// bow swap can replace it with a further firing mark and another real weapon
// swap can then begin its own attack there, including when the hop is skipped.
export async function checkThunderBowContinuation({G,createJourney,world,map,scene,hero,duel,camera,motion}){
  const priorView=duel.shoulder,priorMotion=motion.checked,flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  for(const mode of ['all-cards','challenge'])for(const skip of [false,true]){
    const j=createJourney(world,map,null,221,mode);j.begin();const s=j.state
    G.awardXP(s,1e7)
    if(mode==='challenge'){s.bosses[G.arsenal.chapter.boss]=true;G.arsenal.chapter.win(s);s.zone=1}
    assert(G.dispatch(s,{type:'armWeapon',family:'katana'}).ok)
    const decks={
      katana:[...G.arsenal.presets.oboro.slice(0,-2),'link_weapon_bow','katana_basic'],
      bow:[...G.arsenal.presets.falcon.slice(0,-1),'link_weapon_spear'],spear:[...G.arsenal.presets.gale]
    }
    if(mode==='challenge'){
      decks.katana=[...Array(11).fill('katana_basic'),...Array(3).fill('katana_combo'),...Array(3).fill('katana_thunder'),...Array(3).fill('link_weapon_bow')]
      decks.bow=['weapon_bow',...Array.from({length:5},(_,i)=>'arts_falcon_'+(i+1))].flatMap(id=>[id,id,id]).concat('link_weapon_spear','link_weapon_spear')
      decks.spear=['weapon_spear','tech_spear',...Array.from({length:5},(_,i)=>'arts_gale_'+(i+3))].flatMap(id=>[id,id,id]).slice(0,20)
    }
    for(const [family,cards] of Object.entries(decks)){
      if(mode==='challenge')for(const id of new Set(cards)){
        for(let n=s.souls.red[id]||0;n<cards.filter(c=>c===id).length;n++)G.grantCard(s,id)
      }
      assert.equal(G.arsenal.legal(s,cards,family),'',mode+' legal '+family)
      s.loadouts[family]=cards
    }
    assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']}).ok)
    const b=s.battle,key=b.enemies[0].instanceId,pre=new Set(scene.children),clips=[],seen=[]
    for(const e of b.enemies)e.hp=e.maxhp=1e6
    G.loadEnemy(s,0);G.selectEnemy(s,0);Object.assign(b,{heat:70,heatCap:300});s.crit=0
    const shoulder=mode==='all-cards',enabled=shoulder
    if(duel.shoulder!==shoulder)duel.switchView()
    motion.checked=enabled
    duel.begin(new Proxy({beat:c=>clips.push(c),hit:h=>seen.push(h)},{get:(o,k)=>o[k]??(()=>{})}),j);duel.skip()
    let t=0;const step=()=>duel.update(t+=1/60,1/60)
    const settle=()=>{for(let i=0;i<55;i++)step()}
    settle()
    const spawn=hero.root.position.clone(),targets=scene.children.filter(o=>!pre.has(o)&&o.isGroup&&o.getObjectByProperty('isMesh',true)),foe=targets[0]
    assert(targets.length===2)
    const cast=(id,skipAt)=>{
      let action={type:'endTurn'}
      if(id){
        let uid
        for(const p of [b.hand,b.draw,b.discard]){const i=p.findIndex(k=>G.katana.origin(s,k)===id);if(i>=0){uid=p.splice(i,1)[0];break}}
        assert(uid,'actual owned card '+id);b.hand.unshift(uid);action={type:'play',index:0}
      }
      const r=j.dispatch(action);assert(r.ok,r.reason)
      const state=JSON.stringify(s),start=clips.length,from=hero.root.position.clone(),n=seen.length
      duel.run(r.events,action)
      assert(flat(from,hero.root.position)<.001,'actual next cue starts at held footing')
      const eyes=[];let peak=0
      for(let i=0;duel.locked&&i<1200;i++){
        if(skipAt===i){duel.skip();break}
        step();peak=Math.max(peak,hero.root.position.y)
        if(clips.at(-1)?.hopTo)eyes.push(camera.position.y)
      }
      assert(!duel.locked);assert.equal(JSON.stringify(s),state)
      if(skipAt!==undefined){
        const sig=h=>[h.source,h.target,h.hp,h.hit]
        assert.deepEqual(seen.slice(n).filter(h=>h.type==='damage').map(sig),r.events.filter(h=>h.type==='damage').slice(0,seen.slice(n).filter(h=>h.type==='damage').length).map(sig))
      }
      settle();return {real:r,clips:clips.slice(start),from,end:hero.root.position.clone(),eyes,peak}
    }
    const first=cast('katana_thunder')
    assert(first.end.z<foe.position.z-.2,'retain actual rear before weapon switch')
    const swap=cast('link_weapon_bow',skip?4:undefined),hop=swap.clips.find(c=>c.switchTo==='bow')
    assert(hop&&hop.hopMark===key&&hop.hopTo&&hop.hopFrom)
    assert(flat(first.end,hop.hopFrom)<.001)
    assert(flat(hop.hopTo,foe.position)>flat(hop.hopFrom,foe.position)+.72)
    assert(Math.abs(hop.hopTo.x-172)<=3.05+.001&&hop.hopTo.z>=-3.95-.001&&hop.hopTo.z<=5.85+.001)
    assert(flat(swap.end,hop.hopTo)<.04&&b.arm==='bow')
    assert(!swap.real.events.some(e=>e.type==='damage'))
    if(!skip){
      assert(swap.peak>.3)
      if(!enabled){assert(swap.eyes.length>7);assert(swap.eyes.every(y=>Math.abs(y-1.477)<.001),'motion-off first person must not bob')}
    }
    const arrow=cast('arts_falcon_2')
    assert(arrow.real.events.some(e=>e.type==='damage'&&e.target===key)&&flat(arrow.end,hop.hopTo)<.04)
    const cool=cast()
    assert(flat(cool.end,spawn)<.04,'only the real turn end clears ranged mark')
    const away=cast('link_weapon_spear',skip?4:undefined)
    assert.equal(b.arm,'spear');assert(flat(away.from,spawn)<.04)
    assert(flat(away.end,spawn)<.04,'leaving bow must not return to former Thunder mark')
    const next=cast('weapon_spear')
    assert(flat(next.from,away.end)<.04)
    assert(next.real.events.some(e=>e.type==='damage'&&e.target===key))
    const nextCool=cast()
    assert(flat(nextCool.end,spawn)<.04,'melee and bow both return to the actual opening mark')
    duel.close()
    console.log(mode,skip?'skip':'normal','Thunder → bow backhop → arrow → spear → cooldown, actual mark held',flat(hop.hopFrom,hop.hopTo).toFixed(3)+' m')
    await yieldBetweenCases()
  }
  if(duel.shoulder!==priorView)duel.switchView()
  motion.checked=priorMotion
}

// Unlike style selection, these are one real battle and legal switches. The
// planted rear mark must persist, even when its blended camera has to fit a
// different weapon's actual airborne pose (including the narrow phone lens).
export function checkThunderCrossFrame({G,createJourney,world,map,hero,duel,camera,motion}){
  const previous={aspect:camera.aspect,motion:motion.checked,shoulder:duel.shoulder}
  if(!duel.shoulder)duel.switchView()
  motion.checked=true
  for(const [aspect,launch] of [[1.6,false],[.46,true]]){
    camera.aspect=aspect
    const j=createJourney(world,map,null,221,'all-cards');j.begin()
    const s=j.state;G.awardXP(s,1e7)
    assert(G.dispatch(s,{type:'armWeapon',family:'katana'}).ok)
    for(const [family,style] of [['katana','oboro'],['daggers','swarm']]){
      const deck=G.arsenal.presets[style].slice()
      assert.equal(G.arsenal.legal(s,deck,family),'')
      s.loadouts[family]=deck
    }
    assert(G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']}).ok)
    const b=s.battle
    for(const e of b.enemies)e.hp=e.maxhp=1e7
    G.loadEnemy(s,0);Object.assign(b,{heat:70,heatCap:300});s.crit=0
    let clip,samples=0,peak=0,following=false,t=0
    const head=new Vector3(),step=()=>duel.update(t+=1/60,1/60)
    duel.begin(new Proxy({beat:c=>clip=c,artFrame(){
      if(!following||clip?.kind!=='strike'||clip.magic)return
      hero.head.getWorldPosition(head).project(camera)
      const edge=Math.max(Math.abs(head.x),Math.abs(head.y))
      assert(edge<.9&&head.z<1,clip.id+' outside frame after real Thunder ('+aspect+'): '+edge)
      samples++;peak=Math.max(peak,edge)
    }},{get:(o,k)=>o[k]??(()=>{})}),j);duel.skip()
    const settle=()=>{for(let n=0;n<80;n++)step()}
    const cast=id=>{
      let uid
      for(const pile of [b.hand,b.draw,b.discard]){
        const i=pile.findIndex(k=>G.katana.origin(s,k)===id)
        if(i>=0){uid=pile.splice(i,1)[0];break}
      }
      assert(uid,'real card '+id);b.hand.unshift(uid)
      const action={type:'play',index:0},result=j.dispatch(action);assert(result.ok,id+' '+result.reason)
      assert.equal(s.battle,b,'not a fresh trial')
      const state=JSON.stringify(s),from=hero.root.position.clone()
      duel.run(result.events,action)
      assert(hero.root.position.distanceTo(from)<.001,'same-battle cue starts at its held foot')
      for(let i=0;duel.locked&&i<1800;i++)step()
      assert(!duel.locked,id);assert.equal(JSON.stringify(s),state)
      settle()
    }
    settle()
    const initial=hero.root.position.clone()
    cast('katana_thunder');following=true
    const rear=hero.root.position.clone()
    assert(rear.z<initial.z-3&&rear.y===initial.y)
    if(launch){cast('katana_leap');assert(b.enemies[0].airborne)}
    G.selectEnemy(s,1)
    const beforeSwap=hero.root.position.clone()
    cast('link_weapon_daggers')
    assert.equal(b.arm,'daggers');assert(hero.root.position.distanceTo(beforeSwap)<.04)
    // Give the demonstration's actual double-gauge prerequisites; settlement
    // and its random target routing still go through the real card rules.
    Object.assign(b,{sun:100,moon:100,sunTurn:b.turn,moonTurn:b.turn})
    cast('arts_swarm_2')
    assert(samples>100,'actual sampled follow-up frames')
    console.log('Same-battle Thunder / '+(launch?'lift / ':'')+'retarget / daggers at '+aspect+': '+samples+' frames, peak head edge '+peak.toFixed(3))
    duel.close()
  }
  camera.aspect=previous.aspect;motion.checked=previous.motion
  if(duel.shoulder!==previous.shoulder)duel.switchView()
}
