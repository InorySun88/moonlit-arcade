// Exercise the real transfer event and presentation clock; no new damage or aim events.
import assert from 'node:assert/strict'
import {setImmediate as yieldBetweenCases} from 'node:timers/promises'
export async function checkBowSwap({G,cues,createJourney,world,buildMap,area,theatre,motion,noop}){
  const {scene,hero,camera,duel}=theatre
  const families=['katana','daggers','greatsword','hammer','spear','whip','special']
  const cue=(from,to,id='link_weapon_bow',event=true)=>cues([{type:'card-start',id,name:id,source:'player',targetSide:'self',targets:[]},
    ...event?[{type:'weapon-swap',from,to,text:'换装'}]:[]],{type:'play'},false).find(c=>c.kind==='strike')
  for(const [i,from] of families.entries()){
    const s=G.newGame(221,'all-cards'),id=['link_weapon_bow','link_random_cold','link_random_hot'][i%3]
    G.awardXP(s,1e7);assert(G.arsenal.arm(s,from).ok)
    const deck=s.loadouts[from]
    if(!deck.includes(id))deck[deck.length-1]=id
    const opened=G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread']})
    assert(opened.ok,opened.reason)
    const b=s.battle;b.entered=families.filter(k=>k!==from) // only ranged slot left in this cycle
    const uid=b.hand.find(k=>G.katana.origin(s,k)===id)||G.arsenal.seek(s,d=>d.origin===id)
    assert(uid);const action={type:'play',index:b.hand.indexOf(uid)},at=b.events.length,r=G.dispatch(s,action)
    assert(r.ok,r.reason);const batch=b.events.slice(at)
    assert(batch.some(e=>e.type==='weapon-swap'&&e.from===from&&e.to==='bow'))
    const c=cues(batch,action,false).find(c=>c.switchTo)
    assert.equal(c.switchTo,'bow');assert(c.magic);assert.equal(c.hits.length,0)
  }
  assert(!cue('bow','bow').switchTo)
  assert(!cue('daggers','bow','arts_falcon_2',false).switchTo,'borrowed bow attack is not a transfer')
  const view=duel.shoulder,priorMotion=motion.checked,runs=[]
  for(const [mode,fps,shoulder,pick,skip,preference,reduced=false] of [
    ['all-cards',60,true,0,false,'on'],
    ['challenge',30,false,1,false,'on'],
    ['all-cards',60,false,0,false,'off'],
    ['challenge',60,false,1,false,null,true],
    ['all-cards',120,true,1,true,'on']]){
    // game.js supplies this effective setting: explicit off/on overrides the system default.
    motion.checked=preference==='on'||(preference==null&&!reduced)
    const trip=createJourney(world,buildMap(area),null,221,mode);trip.begin()
    const s=trip.state;G.awardXP(s,1e7)
    if(mode==='challenge'){s.bosses[G.arsenal.chapter.boss]=true;G.arsenal.chapter.win(s);s.zone=1}
    assert(G.dispatch(s,{type:'armWeapon',family:'katana'}).ok)
    const decks={katana:[...G.arsenal.presets.oboro.slice(0,-2),'link_weapon_bow','katana_basic'],bow:[...G.arsenal.presets.falcon]}
    if(mode==='challenge'){
      decks.katana=[...Array(14).fill('katana_basic'),...Array(3).fill('katana_combo'),...Array(3).fill('link_weapon_bow')]
      decks.bow=['weapon_bow',...Array.from({length:6},(_,i)=>'arts_falcon_'+(i+1))].flatMap(id=>[id,id,id]).slice(0,20)
    }
    for(const [family,cards] of Object.entries(decks)){
      if(mode==='challenge')for(const id of new Set(cards)){
        const n=cards.filter(x=>x===id).length
        for(let i=(s.souls.red[id]||0);i<n;i++)G.grantCard(s,id)
      }
      assert.equal(G.arsenal.legal(s,cards,family),'',mode+': legal deck '+family)
      s.loadouts[family]=cards
    }
    const opened=G.startBattle(s,{zone:0,node:4,type:'战斗',monsters:['court_thread','court_tide']})
    assert(opened.ok,opened.reason);const b=s.battle
    for(const e of b.enemies)e.hp=e.maxhp=1e6
    G.loadEnemy(s,pick);G.selectEnemy(s,pick)
    const key=b.enemies[pick].instanceId,hits=[],clips=[],prior=new Set(scene.children),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
    let clock=0
    const step=()=>duel.update(clock+=1/fps,1/fps),cast=(id,skipIt=false)=>{
      let uid
      for(const pile of [b.hand,b.draw,b.discard]){
        const i=pile.findIndex(k=>G.katana.origin(s,k)===id)
        if(i>=0){uid=pile.splice(i,1)[0];break}
      }
      assert(uid,'owned and in pile: '+id);b.hand.unshift(uid)
      const action={type:'play',index:0},r=trip.dispatch(action);assert(r.ok,r.reason)
      const state=JSON.stringify(s),at=clips.length
      duel.run(r.events,action);let peak=0,eyes=[]
      for(let i=0;duel.locked&&i<fps*12;i++){
        if(skipIt&&i===4)duel.skip()
        step();peak=Math.max(peak,hero.root.position.y)
        if(duel.locked&&clips.at(-1)?.hopTo)eyes.push(camera.position.y)
      }
      assert(!duel.locked);assert.equal(JSON.stringify(s),state,'presentation may not mutate battle')
      return {peak,r,eyes,clips:clips.slice(at)}
    }
    if(duel.shoulder!==shoulder)duel.switchView()
    duel.begin(new Proxy({beat:c=>clips.push(c),hit:h=>hits.push(h)},{get:(o,k)=>o[k]??noop}),trip);duel.skip()
    for(let i=0;i<fps;i++)step()
    const origin=hero.root.position.clone(),roots=scene.children.filter(o=>!prior.has(o)&&o.isGroup&&Math.abs(o.position.x-172)<2&&o.position.z<0)
    assert.equal(roots.length,2,'observe actual standing foes on the stage')
    cast('katana_basic')
    const from=hero.root.position.clone(),foe=roots[pick]
    const switched=cast('link_weapon_bow',skip),entry=switched.clips.find(c=>c.switchTo==='bow')
    assert.equal(entry?.hopMark,key);assert.equal(b.arm,'bow');assert(flat(from,entry.hopFrom)<.04)
    assert(switched.r.events.some(e=>e.type==='weapon-swap'&&e.from==='katana'&&e.to==='bow'))
    assert(!switched.r.events.some(e=>e.type==='damage'));assert.equal(entry.hits.length,0)
    if(!skip){
      assert(switched.peak>.3,'both locomotion and elevation are visible')
      if(!shoulder){
        assert(switched.eyes.length>7,'sample the real first-person camera through take-off and landing')
        const lo=Math.min(...switched.eyes),hi=Math.max(...switched.eyes)
        if(!motion.checked)assert(Math.abs(lo-1.477)<.001&&Math.abs(hi-1.477)<.001,
          `${mode}/${preference||'reduced default'}: camera shake is off, actor still jumps but eye height must not bob (${lo}–${hi})`)
        else assert(hi>1.75,'explicit motion on preserves the original camera hop')
      }
    }
    const mark=foe.position,fromGap=flat(entry.hopFrom,mark),toGap=flat(entry.hopTo,mark)
    assert(toGap>fromGap+.72&&toGap>=3.4,'open real range, away from the selected opponent')
    assert(flat(entry.hopTo,origin)>.35,'do not return to the original base');assert(flat(hero.root.position,entry.hopTo)<.04)
    const priorHits=hits.length,shot=cast('arts_falcon_2'),attack=shot.clips.find(c=>c.kind==='strike')
    assert(!attack.hopTo&&!attack.switchTo);assert(attack.hits.filter(h=>h.target===key).length)
    for(const h of hits.slice(priorHits))if(h.type==='damage')assert.equal(h.target,key)
    assert(flat(hero.root.position,entry.hopTo)<.04,'ordinary shot stays planted at new range')
    const launched=attack.stage?.quiver?.find(m=>m.origin)
    if(launched)assert(flat(launched.origin,entry.hopTo)<1.8,'the drawn bow, not the abandoned near stance, is the launch origin')
    const steady=hero.root.position.clone()
    for(let i=0;i<fps;i++)step()
    assert(flat(hero.root.position,steady)<.04,'no second retreat after landing')
    runs.push([mode,shoulder?'TP':'FP',fps,skip?'skip':'normal',preference||(reduced?'reduced default':'default'),fromGap,toGap,switched.peak,attack.hits[0].at,...(switched.eyes.length?[Math.min(...switched.eyes),Math.max(...switched.eyes)]:[])])
    if(shoulder&&!skip){
      // The solved-event boundary can outlive its selected unit. Never focus a dead slot
      // or send an extra projectile; if the new wave has no viable stage target, simply equip.
      const transferEvents=switched.r.events,turn={type:'play',index:0},roll=()=>{
        const start=clips.length;duel.run(transferEvents,turn)
        for(let i=0;duel.locked&&i<fps*2;i++)step()
        assert(!duel.locked);return clips.slice(start).find(c=>c.switchTo==='bow')
      }
      for(let i=0;i<3;i++)roll()
      const there=hero.root.position.clone(),again=roll()
      assert(flat(there,again.hopTo)<.01&&flat(again.hopTo,again.hopPeak)>.4,'at range: visible impulse, no creeping')
      b.enemies[pick].hp=0
      assert.equal(roll().hopMark,b.enemies[1-pick].instanceId)
      b.enemies[1-pick].hp=0
      const here=hero.root.position.clone(),none=roll()
      assert(!none.hopTo&&none.hits.length===0&&flat(here,hero.root.position)<.05)
    }
    duel.close()
    await yieldBetweenCases()
  }
  if(duel.shoulder!==view)duel.switchView();motion.checked=priorMotion
  if(process.argv.includes('--report'))console.log('switch → bow before draw:',runs)
}
