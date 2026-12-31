// Fresh campaigns only. No test-only inventory, enemy/HP edits, RNG overrides,
// map jumps, save reloads, mocked fights or calls into a combat's private state.
import {clearChartCart} from './check-wall.mjs'
import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {buildMap} from './dist/area.js'
import {buildCastle} from './dist/castle.js'
import {solidKit} from './dist/geometry.js'
import {lighting} from './dist/light.js'
import {passForge} from './test-royal-forge.mjs'
import {wallDirections} from './dist/outer-wall-plan.js'
import {fallPose,fallProx,worldPoint} from './dist/workshop-ruins-paths.js'
const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
const box=vm.createContext({console,structuredClone})
for(const [,file] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(file),box,{filename:file})
globalThis.SoulGame=box.SoulGame
const {G,createJourney,catalog}=await import('./dist/rpg.js')
const {disciplines}=await import('./dist/combos.js')
const {fieldEvents}=await import('./dist/field.js')
// fieldEvents' two HUD text lookups and textures are visual only in this headless run.
globalThis.document={querySelector:()=>null}
const world=JSON.parse(read('rules/world-map.json')),entry=JSON.parse(read('area.json'))
const parts=JSON.parse(read('sculta.json'))
const texture=new T.Texture(),tex=new Proxy({},{get:()=>texture})
const walkSpeed=1.69, frameSeconds=1/30
const moves=new Set(disciplines.oboro.cards)
const authored=[[2,1],[2,2],[12,1],[50,7],[55,1],[13,1],[22,3]]
// Direct, the first armoury, or the full west loop. No grinding.
const ordinary=[[],[0,1],[0,1,5,2]]
const point=t=>({x:t.x,y:t.h,z:t.z})
const count=(o,k,n=1)=>o[k]=(o[k]||0)+n
const counted=a=>a.reduce((o,k)=>(count(o,k),o),{})
function campaign(seed,kind,route){
  // No storage provider: identical journey/rewards, no disk serialization.
  const j=createJourney(world,buildMap(entry),null,seed,'challenge'),s=j.state
  const scene=new T.Scene(),kitRenderer=solidKit(parts)
  buildCastle(scene,j.map,kitRenderer,lighting(scene,{}))
  const events=fieldEvents(scene,j,kitRenderer,tex),solidColliders=j.map.blocks.length
  let p={...j.begin()},time=0,metres=0,steps=0,done=false,stopped=false,bossKit=null,restUntil=-1,training=false
  let breachStep,westApproachSteps
  let roofStep=null,eastDescentSteps=null,royalWell
  const generated={},used={},acquired={},gearUsed={},gearSeen={},chests=[],battles=[],visits=new Set()
  const kit=()=>({level:s.lv,hp:s.hp,maxhp:s.maxhp,potions:s.potions,atk:s.atk,def:s.def,deck:counted(s.loadouts.katana),
    gear:Object.fromEntries(Object.entries(s.equipment).map(([k,u])=>{const g=s.items.find(g=>g.uid===u);return [k,g?[g.templateId||g.name,g.quality,g.upgrade]:null]}))})
  const starter=kit()
  assert.deepEqual(Object.keys(starter.deck).sort(),['katana_basic','katana_combo','katana_retreat'])
  assert.equal(s.zone,0)
  const act=a=>{const r=j.dispatch(a);assert(r.ok,a.type+': '+r.reason);return r}
  const look=()=>{for(const [k,n] of Object.entries(s.souls.red))if(n)acquired[k]=Math.max(acquired[k]||0,n)
    for(const g of s.items)gearSeen[g.templateId||g.name]=true}
  // Both cohorts select equipment and rebuild using exactly the same logic.
  // Keep one light vent; omit 残心 because it can generate off-school cards.
  function pack(){
    look()
    for(const k of new Set(s.items.map(g=>g.slot))){
      let best=s.items.filter(g=>g.slot===k&&!g.loan&&g.levelRequired<=s.lv&&(k!=='weapon'||g.weaponType==='刀')).sort((a,b)=>G.gearScore(b)-G.gearScore(a))[0]
      if(training&&k==='weapon'){
        // Train both late wall blades to learn their non-switch mastery rewards.
        const lesson=[['corridor_stillwater_blade','katana_lotus_crown'],['corridor_mist_blade','katana_mirror_thousand']].find(([,id])=>!s.souls.red[id])
        if(lesson)best=s.items.find(g=>g.templateId===lesson[0]&&g.levelRequired<=s.lv)||best
      }
      if(best&&s.equipment[k]!==best.uid)act({type:'equip',uid:best.uid})
    }
    const deck=[]
    for(const key of ['swallow','leap','thunder','combo','retreat','isshin','basic']){
      const id='katana_'+key,h=key==='retreat'?2:key==='isshin'?1:3
      deck.push(...Array(Math.min(key==='basic'?20-deck.length:h,s.souls.red[id]||0)).fill(id))
    }
    if(deck.length===20&&deck.join()!==s.loadouts.katana.join())act({type:'weaponDeck',family:'katana',cards:deck})
    assert(s.loadouts.katana.every(k=>moves.has(k)&&k!=='katana_zanshin'))
  }
  function camp(){
    if(!s.safe||!j.prompt().includes('祈祷')||restUntil===s.node)return
    assert(j.interact().rest);restUntil=s.node
    for(const k of ['weapon','armor','offhand','head','boots','accessory']){
      const uid=s.equipment[k]
      if(uid)while(j.dispatch({type:'upgrade',uid}).ok){}
    }
  }
  function fight(){
    const b=s.battle
    if(!b)return
    const start=kit(),t={room:s.node,kind:b.roomBossId?'lord':b.encounterContext?.roaming?'roaming':'fixed',foes:b.enemies.map(e=>e.monsterId),
      levels:b.enemies.map(e=>e.level),hp:b.enemies.map(e=>e.maxhp),atk:b.enemies.map(e=>e.atk),startHP:s.hp}
    if(b.roomBossId==='lord_0'){
      bossKit=start
      // Observe actual enemy damage, defence cards and thresholds. Never modify the pilot.
      t.crownTelemetry={guardCards:0,shieldAbsorbed:0,evades:0,phases:0}
    }
    const chapter=!s.bosses['0:26']
    if(chapter)assert.equal(b.arm,'katana')
    let turns=0
    while(s.battle&&turns++<150){
      // This is the live Auto button, including its real boss-phase rules,
      // potion use and targeting. No replacement heuristic or battle mutation.
      const r=act({type:'auto'})
      if(!chapter)continue // The post-victory passage witness has unrestricted combat.
      for(const e of r.events){
        const c=t.crownTelemetry
        if(c){
          if(e.type==='card-start'&&e.id==='katana_retreat')c.guardCards++
          if(e.type==='damage'&&e.target==='player')c.shieldAbsorbed+=e.shield||0
          if(e.type==='evade'&&e.target==='player')c.evades++
          if(e.type==='boss-phase')c.phases++
        }
        assert.notEqual(e.type,'weapon-swap')
        if(e.type==='card-start'){
          assert(moves.has(e.id)&&s.souls.red[e.id]>0,'unearned/off-school play '+e.id)
          assert(b.arm==='katana'&&e.id!=='katana_zanshin')
          count(used,e.id)
        }
        if(e.type==='card-granted'){assert(moves.has(e.id)&&s.souls.red[e.id]>0,'unearned/off-school generation '+e.id);count(generated,e.id)}
      }
    }
    if(s.battle){t.stalled=true;t.remaining=s.battle.enemies.map(e=>e.hp);t.turns=150;t.win=false;t.endHP=s.hp;battles.push(t);stopped=true;return}
    t.turns=turns;t.endHP=s.hp;t.damageTaken=b.damageTaken;t.potions=b.potionsUsed;t.win=j.receipt?.outcome==='win';battles.push(t)
    for(const g of Object.values(start.gear))if(g)gearUsed[g.join(':')]=true
    if(!t.win){assert(s.gameOver);stopped=true;return}
    if(t.kind==='lord'){assert(s.bosses['0:26']);done=true;return}
    j.leave();const r=j.enter(p,0);assert(r?.ok!==false,r?.reason);pack()
  }
  function step(t){return stepPoint({...point(t),y:j.map.floor(t.x,t.z,false,t.h)},t)}
  function stepPoint(target,t){
    const dx=target.x-p.x,dz=target.z-p.z,dist=Math.hypot(dx,dz)
    if(dist<1e-8)return
    const n=Math.ceil(dist/(walkSpeed*frameSeconds)),dt=dist/(n*walkSpeed)
    for(let i=0;i<n&&!stopped;i++){
      const ox=p.x,oz=p.z;j.map.walk(p,dx/n,dz/n,.29,events.blocks)
      const d=Math.hypot(p.x-ox,p.z-oz);metres+=d;time+=dt
      const arrived=j.enter(p,0);assert(arrived?.ok!==false,arrived?.reason)
      if(!s.battle){const r=j.walkRisk(p,0,d);assert(r?.ok!==false,r?.reason)}
      if(!s.battle&&j.guardPost)j.fieldContact(p,0,time)
      events.update(s.battle?'duel':'walk',time,p,0)
      if(s.battle)fight()
      if(stopped)return
      if(arrived){visits.add(s.node);if(!s.safe)restUntil=-1;else camp()}
    }
    assert(Math.hypot(p.x-target.x,p.z-target.z,p.y-target.y)<.05,'blocked edge for '+t.id+'/'+t.cell+' from '+JSON.stringify(p)+' toward '+JSON.stringify(target)+' clear='+j.map.clear(target.x,target.z,.29,0,target.y)+' nearby='+JSON.stringify(j.map.blocks.filter(b=>Math.hypot(b.x-p.x,b.z-p.z)<3&&Math.abs((b.layer??0)-p.y)<9).map(b=>[b.x,b.z,b.rx,b.rz,b.layer,b.top,b.gate?.key,b.late])))
  }
  const tile=(id,cell)=>{const z=j.map.zones.get(id);assert(z,'unknown '+id);return cell==null?z.cells[0]:z.cells.find(t=>t.cell===cell)}
  function reach(t,stop){
    assert(t,'unknown target')
    const way=wallDirections(j.map,t)
    let here=j.map.at(p.x,p.z,p.y);assert(way.has(here),'unreachable '+t.id+'/'+t.cell)
    step(here)
    while(!stopped&&here!==t){
      const next=way.get(here).to
      const flight=here.ruinFlights?.find(f=>next===f.high||next===f.low)
      const ladder=j.map.curtain?.ruins?.lifts.find(g=>g.open&&(g.low===here&&g.high===next||g.high===here&&g.low===next))
      if(flight){
        const path=here===flight.low?flight.path:flight.path.slice().reverse(),a=path[0],b=path.at(-1)
        for(const [x,z,h]of [[-3.11,a[1]*.23,here.h],...path,[-3.11,b[1]*.23,next.h],[0,0,next.h]]){
          stepPoint(worldPoint(flight,x,z,h),next);if(stopped)break
        }
        if(stopped)return
        assert.equal(j.map.at(p.x,p.z,p.y),next);steps++
      }else if(here.drop===next){
        const drop=here.ruinDrop
        if(drop){stepPoint(fallPose(drop,0),here);if(stopped)return;assert(fallProx(drop,p.x,p.z))}
        assert.equal(j.interact().drop,next)
        p=drop?fallPose(drop,1):point(next);steps++
        assert(j.enter(p,0).ok)
        if(drop)step(next)
        visits.add(s.node);camp()
      }else if(ladder){
        assert.equal(j.interact().ladder,next);p=point(next);assert(j.enter(p,0).ok);steps++;visits.add(s.node);camp()
      }else if(here.mirror?.end===next){
        const gate=j.passage()
        assert(gate?.end===next&&j.travel(gate.to,point(next),gate.yaw).ok)
        p=point(next);visits.add(s.node)
      }else{step(next);steps++}
      here=next
      // Measured from the cracked wall to the far roof. A player's optional
      // Rain Curb / forecourt loop is part of this leg, not the eastern descent.
      if(kind==='normal'&&here===j.map.curtain.jump.to&&westApproachSteps==null&&breachStep!=null)
        westApproachSteps=steps-breachStep
      if(kind==='normal'){
        if(here===j.map.curtain.jump.to&&roofStep==null)roofStep=steps
        if(here===j.map.curtain.clock.trigger&&roofStep!=null&&eastDescentSteps==null)eastDescentSteps=steps-roofStep
      }
    }
    if(!stopped&&stop)stepPoint(stop,t)
    if(!stopped)camp()
  }
  function cache(a){
    reach(tile(...a));if(stopped)return
    if(j.prompt()==='开启宝箱'){const r=j.interact();assert(r.ok,r.reason);chests.push(a.join('/'));pack()}
    else assert(chests.includes(a.join('/')),'missing chest '+a+' '+j.prompt())
  }
  pack()
  // Tutorial mandatory in the walk, then branch along actual collision paths.
  reach(tile(1,1))
  const indexes=kind==='normal'?ordinary[route%3]:ordinary[2]
  for(const i of indexes)if(!stopped)cache(authored[i])
  const w=j.map.curtain
  function unlock(g){
    if(!stopped&&g===w.clock)clearChartCart(j,reach,()=>stopped)
    if(stopped)return
    reach(g.trigger)
    if(!stopped)assert(j.interact().cut&&g.open,g.name)
  }
  unlock(w.winch)
  if(!stopped)reach(w.outer.back)
  if(!stopped)assert(j.interact().talk==='gate'&&j.finishBarracks('gate'))
  if(kind==='completion'&&!stopped)reach(tile(5,7))
  if(!stopped)reach(w.breach.trigger)
  if(!stopped)assert(j.interact().talk==='breach'&&j.finishBarracks('breach'))
  breachStep=steps
  if(indexes.includes(2)){
    // #373 moved the pull, not the door. Measure both legs of this optional
    // errand against the old doorway on the same open/closed map.
    const before=steps,here=j.map.at(p.x,p.z,p.y)
    const oldApproach=wallDirections(j.map,w.royal.doorway).get(here).steps
    unlock(w.royal)
    const oldReturn=wallDirections(j.map,w.outer.trigger).get(w.royal.doorway).steps
    unlock(w.outer)
    royalWell={room:w.royal.trigger.id,extra:steps-before-oldApproach-oldReturn}
  }
  passForge(j,reach,()=>stopped)
  if(kind==='completion'&&!stopped){
    // All named first-map gear and school caches; optional landmarks and finite
    // supply caches, then local farming; never follow a postern into a later map.
    training=true;pack()
    for(const i of [3,4,6])if(!stopped)cache(authored[i])
    unlock(w.clock)
    unlock(w.tree)
    // Collect neighboring vaults together. Each opened grille can shorten
    // the next walk. Use the same walkable edges as the player's compass.
    const devices=[...w.seals.filter(g=>!g.ruinBlocked),...(w.ruins?.lifts||[])]
    const targets=new Set(devices.filter(g=>!g.open&&!j.depthReason(0,g.trigger)).map(g=>g.trigger))
    for(const [id,z] of j.map.zones){
      if(j.depthReason(0,z.cells[0]))continue // unopened tide wings belong to a later return
      const r=j.room(id)
      if(r.type!=='宝箱'||r.defaultEvents===false)continue
      const end=G.exploration.endCell(G.exploration.layout(r)),t=z.cells.find(c=>c.cell===end)
      assert(t,'missing reward tile '+id+'/'+end)
      if(!s.roomExploration.rooms['0:'+id]?.rewardClaimed)targets.add(t)
    }
    while(targets.size&&!stopped){
      const from=j.map.at(p.x,p.z,p.y)
      const t=[...targets].map(t=>[t,wallDirections(j.map,t).get(from)?.steps??Infinity]).sort((a,b)=>a[1]-b[1]).find(([,d])=>Number.isFinite(d))?.[0]
      assert(t,'remaining rewards or grilles unreachable')
      targets.delete(t)
      reach(t);if(stopped)break
      const gate=devices.find(g=>g.trigger===t&&!g.open)
      if(gate&&!gate.open){
        assert(j.interact().cut&&gate.open,gate.name)
        continue
      }
      const {id,cell:end}=t
      if(!j.record().rewardClaimed){
        const action=j.prompt()
        assert(['开启宝箱','调查'].includes(action),'unresolved fixed event '+id+'/'+end+': '+action)
        const out=j.interact();assert(out.ok,out.reason);pack()
      }
      assert(j.record().rewardClaimed,'missed room reward '+id)
      const key=[id,end].join('/')
      if(!chests.includes(key))chests.push(key)
    }
    // Bound further training: walk from a local camp and back. No battle spawn,
    // HP reset, time skip or gear/currency grant. Natural safe-room rests only.
    // Exhaust finite physical item templates, not infinitely many gear UIDs,
    // quality rolls, coins or potion copies. Distinct restricted books and the
    // two extra legal pre-boss mastery skills are checked independently below.
    const designs=['solo_katana_01','corridor_stillwater_blade','corridor_mist_blade',
      ...Object.keys(G.SLOT_NAMES).flatMap(slot=>box.EclipseEquipment.candidates(catalog,0,slot).map(g=>g.id))]
    const missing=()=>[...new Set(designs)].filter(k=>!gearSeen[k])
    const tourKills=battles.filter(b=>b.kind==='roaming').length
    for(let lap=0;lap<80&&!stopped&&(missing().length||battles.filter(b=>b.kind==='roaming').length<tourKills+12);lap++){
      reach(tile(18));if(!stopped)reach(tile(12,1));if(!stopped)reach(tile(39))
    }
    if(!stopped){
      assert.equal(missing().join(),'', 'incomplete distinct gear')
      assert.equal(Object.keys(s.chapterOneCaches).length,7)
      assert(s.permanent.prayerShrines?.length>=3&&s.souls.gray?.gray_archive,'missing statue prayer archive')
      assert(s.explorationAbilities?.double_jump,'missing first-map ability')
      for(const id of ['katana_lotus_crown','katana_mirror_thousand'])assert(s.souls.red[id],id)
    }
    training=false
  }
  if(!w.clock.open)unlock(w.clock)
  if(!stopped){reach(tile(33));if(!stopped)reach(j.map.zones.get(26).bossTile)}
  if(!stopped){pack();assert.equal(j.bossReason(),'');assert(j.interact().ok);assert.equal(s.battle.roomBossId,'lord_0');fight()}
  assert(done||stopped)
  const royalReturnGates=w.seals.filter(g=>['774-766','776-773','791-795','819-823','817-820','840-843'].includes(g.key)&&g.open).length
  const westMetrics=kind==='normal'?{westApproachSteps,royalReturnGates,chartCart:!!w.ruins?.cart.open}:{royalReturnGates}
  const result={...westMetrics,ruinsLayout:!!w.ruins,forgeReturn:!!w.ruins?.forge,ruinReturnLadders:w.ruins?.lifts.filter(g=>!g.fixed&&g.open).length??0,retiredRuinsGates:w.seals.filter(g=>g.ruinBlocked).length,seed,kind,route:route%3,win:done,steps,...(kind==='normal'?{eastDescentSteps,...(royalWell?{royalWell}:{})}:{}),metres:Math.round(metres),walkSeconds:Math.round(time),walkSpeed,solidColliders,roomCount:visits.size,
    deferredDepthChests:[...j.map.zones.values()].filter(z=>z.tideWing==='depth'&&z.type==='宝箱').map(z=>z.id),
    deferredCampChests:[...j.map.zones.values()].filter(z=>z.tideWing==='reserve'&&z.type==='宝箱').map(z=>z.id),
    shortcuts:j.map.curtain.seals.filter(g=>g.open).length,starter,chests,shrines:s.permanent.prayerShrines||[],acquired:{...acquired},gearSeen:Object.keys(gearSeen),gearUsed:Object.keys(gearUsed),used:{...used},generated:{...generated},bossKit,
    roaming:battles.filter(b=>b.kind==='roaming').length,fixed:battles.filter(b=>b.kind==='fixed').length,
    final:battles.at(-1),fail:done?null:battles.at(-1),battles:[...battles]}
  // A fresh run of the actual main route never includes a stop in Peony Court.
  assert(!s.souls.red.soul_lord_0&&!s.bossCopies.boss_lord_0&&!s.permanent.first_secret_0_3)
  assert(!G.partyAssists.roster(s).some(p=>p.id==='lord_0'))
  if(done)assert(s.bosses['0:26']&&s.relics.includes('月影钥匙')&&s.regionMarks.key_moon)
  if(done&&process.argv.includes('--witness')){
    assert.equal(kind,'completion')
    j.leave()
    // The two actual outer-wall -> Avenue entrances (front and cellar postern).
    // This occurs AFTER the measured run. Do not count it as another victory.
    for(const room of [56,534]){
      const port=j.map.ports.find(q=>q.room===room&&q.to===1);assert(port)
      done=false
      reach(port.cell)
      assert(!stopped&&j.interact().ok)
      assert.equal(j.passage(),port)
      const back=j.area(1).ports.find(q=>q.room===port.dest&&q.dest===room&&q.to===0)
      assert(j.travel(1,point(back.cell),back.yaw).ok);assert.equal(j.state.zone,1)
      assert(j.travel(0,point(port.cell),port.yaw).ok);p=point(port.cell)
    }
    result.crossedAfterLord=[56,534]
  }
  return result
}
const [kind='normal',group='tune',first='0',number='1']=process.argv.slice(2)
assert(['normal','completion'].includes(kind)&&['tune','validation'].includes(group))
const start=group==='tune'?305011:1400009
for(let i=+first;i<+first+(+number);i++){
  const seed=(start+104729*i+(kind==='completion'?700001:0))>>>0
  console.log(JSON.stringify(campaign(seed,kind,i)))
}
