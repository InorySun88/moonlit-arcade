import * as T from './vendor/three.js'
import {PI,tau,V,sin,cos,abs,clamp,min,max,fade,lerp} from './geometry.js'
import {G,catalog,equipment,isLord} from './rpg.js'
import {inCombo} from './combos.js'
import {emblems} from './rules/resonance.js'
import {createFoe} from './foes.js'
import {reflection,mirrorParty} from './mirror-actors.js'
import {shadowPhases} from './shadow-clock.js'
import {contact,regalia,magic} from './magic.js'
import {score,arcAt,formName,choreography,closing,drawLength,gesture} from './strikes.js'
import {compose,steps,K,stances} from './kata.js'
import {direct,routineOf} from './routines.js'
import {lens,tempo,tracing,lashing} from './staging.js'
import {stagecraft} from './stagecraft.js'
import {motifs} from './motifs.js'
import {foxPace,foxFlight} from './fox-motion.js'
import {rimepyreId} from './rules/rimepyre.js'
import {thunderFooting,thunderStep,thunderFacing} from './thunder-footing.js'
import {traversal,travelPath,bodyMargin,returnPath,turnExitPath,groundSample,retreatTrack,retreatStance} from './battle-footing.js'
import {rimepyreBridge} from './rimepyre-bridge.js'
import {partnerStage} from './partner-combat-film.js'
import {partners} from './rules/partner-ultimates.js'

const rest={kind:'idle',span:Infinity}
// Both 301-sample tracks are only needed when she fights with daggers.
let burialAsset
function prepareBurial(){
  return burialAsset??=import('./burial.js').catch(error=>{
    burialAsset=null
    console.warn('蝶葬演出载入失败',error)
    return null
  })
}
const contractId=id=>id?.startsWith('boss_')?id.slice(5):''
const summonedBy=id=>contractId(catalog.cards[id]?.summonOwner)
const special=/^boss_|swallow|raikiri|leap|senba|gesshoku|mumyo|oborozuki|danchou|isshin|_crown|_blaze|_dawn|_moon|thunder/
const flourish=(q,a,b,c,d)=>fade(q,a,b)*(1-fade(q,c,d))
const spell=/cc003|cc005|cc010|cc007|ch3007|lord|secret|court_(ember|thread|tide|frost|moth|gear|grove)/
const blue=0x80e5ff,gold=0xffc365,red=0xff244b,violet=0xb278ff
const heroPoint=V(0,0,2.13)
const impactDepth=h=>h.violet>0?.81:.21
const weaponColors={daggers:0xff638c,greatsword:0xffd78a,hammer:0xff7b3a,spear:0x69ffdc,bow:0x89dfff,whip:0xff5688,special:0xc3a0ff}
// A disposable practice journey cannot call a party assist. Keep its hidden
// model cold; the actual campaign battle retains the normal prewarm/retry.
export function shouldWarmGuide(s,campaignBattle){
  return campaignBattle&&!!s.battle&&(!!s.openingLesson||G.partyAssists.roster(s).some(p=>p.id==='fujino'))
}
export function skillTint(id,style=catalog.cards[id]?.move?.school,family=catalog.arsenal.styles[style]?.family||catalog.cards[id]?.link?.family){
  const soul=G.forms.skills[id]?.aspect||catalog.cards[id]?.mantle
  if(soul)return G.forms.byBoss[soul].tone
  if((style||catalog.cards[id]?.link?.style)==='oboro')return 0x65dcff
  if((style||catalog.cards[id]?.link?.style)==='twilight')return 0xffcb4f
  if((style||catalog.cards[id]?.link?.style)==='sleight')return 0x91c1ff
  if((style||catalog.cards[id]?.link?.style)==='swarm')return 0xff60ac
  if(style==='mirror'||id==='link_mirror_water')return 0xba94ff
  if(id.startsWith('monster_'))return id.endsWith('_r')?0xe986ff:0x60e8ff
  return emblems[style||catalog.cards[id]?.link?.style]?.[1]||weaponColors[family]||(/lotus|boss_/.test(id)?0xff526d:/mirror/.test(id)?0xae94ff:
    /basic|leap|swallow/.test(id)?0xff369d:/thunder/.test(id)?0x998bff:/zanshin|sheathe/.test(id)?gold:blue)
}
const buffColors={charge:gold,shield:blue,counter:0xffc95a,mirror:0xbba4ff,lotusSeeds:0xff89aa,lotusLayers:0xff365c,attack_up:0xff9d41,evasion:0x80fae8,slow:0x9181ff,bleed:red,stun:gold}
const buffsOf=b=>{
  if(!b)return {}
  const states=u=>Object.fromEntries((u.states||[]).filter(st=>st.remaining>0).map(st=>[st.id,st.remaining]))
  const buffs={player:{shield:b.block||b.physicalBlocks,counter:+!!(b.isshin||b.wingGuard),charge:b.focus,evasion:(b.evades||0)+(b.phantomEvades||0),...states(b)}}
  for(const e of b.enemies)buffs[e.instanceId]={shield:e.enemyBlock,lotusSeeds:e.lotusSeeds||0,lotusLayers:e.lotusLayers||0,...states(e)}
  return buffs
}
const activeColor=values=>{
  for(const k in values)if(values[k]&&buffColors[k])return buffColors[k]
}
const enemyLayout=[
  [[0,0,-1.35]],
  [[-1.052,0,-1.035],[1.049,0,-1.582]],
  [[0,0,-.733],[-1.32,0,-1.713],[1.32,0,-1.728]],
  [[-.76,0,-.79],[.76,0,-.94],[-1.59,0,-2.12],[1.59,0,-2.14]]
]
// Presentation only: the rules already resolved the new wave and its targets.
// Lanes approach from the rear of the arena; the prior roster is not retained.
const entryDuration=.62,entryStagger=.055
const waveTime=count=>entryDuration+Math.max(0,count-1)*entryStagger
const waveStep=(elapsed,lane)=>Math.min(1,Math.max(0,(elapsed-lane*entryStagger)/entryDuration))
function stageArrival(a,center){
  const q=a.entryQ,back=(1-q)*(1-q)*(1+.65*q)
  const side=Math.sign(a.home.x-center)||(a.entryLane%2?1:-1)
  a.root.position.z-=1.72*back
  a.root.position.x+=side*.28*back
  if(a.lift>0||a.style?.flying)a.root.position.y+=.28*back
  else if(a.id==='mob_0_0')a.root.position.x+=side*.085*Math.sin(3*Math.PI*q)*Math.sin(Math.PI*q)
}
// Score each already-committed presentation event separately. Never reroll a
// hit or apply damage here, including zero-HP visual follow-through.
function mirrorBeats(c){
  const echo=c.repeat
  if(echo){
    c.label='复现 · '+echo.name+' ×'+echo.clones.length
    echo.hits=c.shadows?.filter(h=>h.shadow===echo.clones[0])||[]
    choreography(echo,catalog.cards[echo.id]||G.forms.skills[echo.id],catalog.arsenal.styles)
    if(echo.hits.length){score(echo);compose(echo)}
    else echo.span=c.span
  }
  const burial=c.stage?.routine.burial&&c.sync
  if(c.sync)c.label='追击 · 分身 ×'+c.sync.length
  if(!c.shadows)return
  const scoreHits=(c.sync?c:echo)?.hits||[],ids=c.sync||echo?.clones||[]
  const scale=!c.sync&&echo?.span?c.span/echo.span:1
  const phases=c.shadowPhases=shadowPhases(scoreHits.map(h=>({at:h.at*scale})),c.span)
  const byHit=new Map()
  for(const h of scoreHits){
    const key=h.target+'/'+h.hit
    if(!byHit.has(key))byHit.set(key,[])
    byHit.get(key).push(h)
  }
  const ordinals=new Map()
  const shadows=c.shadows.map(hit=>{
    const key=hit.target+'/'+hit.hit,sourceKey=key+'/'+hit.shadow
    const n=ordinals.get(sourceKey)||0
    if(hit.shadow)ordinals.set(sourceKey,n+1)
    const row=byHit.get(key),wave=row&&row[Math.min(n,row.length-1)]
    const index=ids.indexOf(hit.shadow),shadowIndex=index+1
    let at=hit.refund?c.last:wave?wave.at*scale:c.impact
    if(burial&&wave&&shadowIndex){
      const {echoStart,echoGap}=c.stage.marks[wave.step].b
      at=(echoStart+index*echoGap)/30
    }else if(shadowIndex)at=Math.min(c.span,at+phases[index])
    return {...hit,at,step:wave?.step,shadowIndex,sourceFrame:burial&&wave?Math.round(wave.at*30):undefined}
  })
  c.impacts=[...c.hits.map(h=>({...h,volley:true})),...shadows].sort((a,b)=>a.at-b.at)
  // Only these counters are presentation-ordered; HP/shield/target remain the
  // values in each original event. A real simultaneous multi-target contact
  // stays on the same timestamp.
  let combo
  const wards=new Map()
  for(const h of c.impacts){
    if(h.combo!=null){combo??=h.combo;h.combo=combo++}
    if(h.violet){
      h.violetLeft=(wards.get(h.target)??h.violetLeft+h.violet)-h.violet
      wards.set(h.target,h.violetLeft)
    }
  }
}
// Keep event order and per-hit damage. The engine may replace the battle on the last hit.
const riseSpan=(form,seconds=1)=>form==='dying'?1.27*seconds+.37:.91*seconds
// staged: whether she plays her full routines. First person keeps the plain strokes.
export function cues(events,action,lord,actors,guest,staged=true){
  const clips=[]
  function add(kind,name,source,id,target){
    const c={kind,name,source,id,target,hits:[],falls:[],gains:[]}
    clips.push(c);return c
  }
  let c
  if(action.type==='potion')c=add('strike','回复药','player','potion','player')
  for(const e of events){
    if(e.type==='card-start'){
      if(e.assist==='juzo'){
        c=add('assist',e.name,e.source,e.id,e.targets?.[0])
        c.assistant='juzo';c.ranged=true;c.heavy=true;c.tint=gold
        continue
      }
      const ally=e.source==='fujino'||e.assist==='fujino'
      c=add(ally?'assist':'strike',e.name,e.assist?e.source:ally?'fujino':'player',e.id,e.targets?.[0])
      if(e.assist){c.assistant=e.assist;c.ally=ally}
      const effect=e.effectId||e.id
      if(effect==='katana_basic')c.form=e.form||1
      const d=catalog.cards[effect]||G.forms.skills[effect]
      c.id=c.effect=effect
      choreography(c,d,catalog.arsenal.styles)
      // 万灯 borrows attacks, never the other weapon or its grip.
      if(guest&&c.family!==guest.family)guest.borrow?.(c)
      c.id=e.id
      if(e.effectId)c.label='复制 · '+d.name
      c.aspect=d?.aspect||d?.mantle
      c.awakening=!!d?.mantle
      c.kit=d?.link?'swap':d?.move?'aid':null
      c.tint=skillTint(e.id,c.style,c.family)
      c.instance=e.instanceId
      c.self=e.targetSide==='self'
      c.artId=e.artId||e.id
      c.launch=e.launch
      c.pursuit=e.pursuit
      c.air=e.air>0
      c.hot=e.heat>=50
      const legacyWing=e.forced&&e.id==='arts_swarm_3'&&e.name.endsWith('反击')
      c.counter=e.forced&&(catalog.cards[e.id]?.move?.counter||legacyWing&&115)
      if(c.counter)c.label=(legacyWing||catalog.cards[e.id].move.metric==='dodge'?'闪避反击':catalog.cards[e.id].move.metric==='heat'?'反击':'防反')+(e.bonus?' +'+e.bonus+'%':'')+' · 抢回合'
      else if(c.pursuit)c.label='自动追击 · 不升温'
      else if(c.launch&&!c.self)c.label='挑空'
      else if(e.slam){
        // A practice character still swings her own clip, only later.
        if(guest){const own={...c,hits:[{hit:1}]};score(own);c.lands=own.impact}
        c.label='蓄力砸落';c.move='plunge';c.dive=true
      }
      else if(c.air&&d?.move?.slam)c.label='砸落'
      else if(c.air&&!c.self)c.label='空中追击'
      c.all=e.targetMode==='all'
    }else if(e.type==='mirror-born'&&c){
      ;(c.born??=[]).push(e.clone)
    }else if(e.type==='mirror-lost'&&c){
      ;(c.lost??=[]).push(e.clone)
    }else if(e.type==='mirror-repeat'&&c){
      c.repeat??={id:e.card,name:e.name,form:e.form,clones:[]}
      c.repeat.clones.push(e.clone)
    }else if(e.type==='mirror-sync'&&c){
      c.sync=e.clones
    }else if(e.type==='reflection-born'&&c){
      ;(c.images??=[]).push(e)
    }else if(e.type==='transform'&&c){
      c.label=e.text
    }else if(e.type==='weapon-swap'&&c){
      c.self=true
      c.family=e.to
      if(c.kind==='strike'&&c.source==='player'&&e.from&&e.from!==e.to)c.switchTo=e.to // only an actual transfer, never a borrowed bow attack
      c.transfer=e.pass?violet:e.reset?0xe5a2ff:e.hot?0xff8138:0x79efff
      c.tint=weaponColors[e.to]||blue
      c.label=e.text
    }else if(e.type==='overheat'||e.type==='lotus-return'){
      if(c)c.label=e.text
    }else if(e.type==='cooling'){
      c=null
      const interval=add('cooling','')
      interval.thermal=e
      interval.span=e.span
    }else if(e.type==='technique-finish'&&c&&c.id===e.id){
      c.technique=e.text
      c.channel=e.channel
      c.ultimate=true
    }else if(e.type==='school-combo'&&c){
      c.enhanced=e.boosted
      if(e.fizzle)c.label=e.text
      if(e.channel)c.channel=e.channel
      if(e.bond){c.bond=e.bond;c.rank=e.rank}
      if(c.id==='katana_swallow'&&e.boosted)c.artId='katana_great_swallow'
    }else if(e.type==='stance-start'&&c){
      c.stance=e.text
    }else if(e.type==='enemy-windup'||e.type==='enemy-support'){
      c=add('enemy',e.name,e.actor,e.skillId,e.target);c.phase=e.artPhase;c.turn=e.turn
      if(e.charged){
        c.release=true;c.label='紫盾未破 · 蓄力释放'
        // The rules tag all three releases as ultimates. Match each cut to its own attack.
        const actor=actors?.get(e.actor)
        if(actor?.id==='lord_0'||actor?.windup||actor?.id==='raid_tidemaw'||actor?.id==='raid_bellwarden')
          c.phase=({phase_1:'charge',phase_2:'special',phase_3:actor.windup?'burst_ultimate':'ultimate'})[c.id]||c.phase
      }
      if(e.answer)c.label='抢攻 · 紫盾减四分之一'
      if(e.heat>0)c.thermal=e
      if(e.combo>1)c.label='追击 · 第'+e.combo+'击'+(e.added?' · 热量+'+e.added+'%':'')
    }else if(e.type==='damage'||e.type==='heal'||e.type==='dodge'||e.type==='miss'||e.type==='evade'||e.type==='parry'){
      if(!c||e.source&&e.source!==c.source&&e.type==='damage'&&e.source!==c.id)c=add('status',e.skillOrigin==='bleed'?'流血':'',e.source,e.skillOrigin,e.target)
      if(e.shadow||e.refund)(c.shadows??=[]).push(e)
      else c.hits.push(e.type==='heal'&&!e.target?{...e,target:'player'}:e)
    }else if(e.type==='monster-skill-effect'&&e.op==='heal'&&e.applied&&c){
      c.hits.push({type:'heal',target:e.target,amount:e.applied,source:e.actor})
    }else if(e.type==='monster-skill-effect'&&c){
      if(e.applied)c.gains.push({key:e.target,id:e.op,n:e.applied})
    }else if(e.type==='boss-rise'&&e.form!=='last'){
      c=add('rise',e.title,e.actor,e.id,e.actor)
      c.condition=e.form;c.bonus=e.bonus
      c.span=riseSpan(e.form,actors?.get(e.actor)?.post?.score.seconds)
      c.label=e.form==='dying'?'破盾 · 攻击与速度回落':'战破 · 起身'
      c.tint=e.form==='dying'?0x96c6dd:0xff5e46
    }else if(e.type==='boss-phase'){
      c=add('warning',e.name,e.actor,e.id,e.actor)
      c.phase=e.artPhase||'charge';c.rupture=e.id==='phase_2';c.fromPhase=c.rupture?null:'special';c.shield=e.violet
      if(actors?.get(e.actor)?.id===rimepyreId){
        c.fromPhase=e.id==='phase_3'?'burst':null
        if(e.id==='phase_3')c.phase='ultimate'
      }else if(actors?.get(e.actor)?.id==='secret_8_3'){
        c.fromPhase=null
        if(c.rupture)c.move='Ascend'
      }
      c.label=Math.round(100*e.hp)+'% 转阶 · '+e.title
      c.bonus=e.bonus;c.answer=e.answer;c.continuesTurn=e.continuesTurn
    }else if(e.type==='shield-break'){
      // Keep subsequent hits on the same strike. The barrier shatters on contact.
      const x=add('break','破盾 · 虚弱',e.actor,e.skill,e.actor)
      const actor=actors?.get(e.actor)
      if(actor?.illustrate||actor?.id===rimepyreId)x.phase='broken'
      x.broken=true;x.label='蓄力打断 · 本回合易伤 +'+e.bonus+'%'
    }else if(e.type==='down'||e.type==='cast-interrupted'){
      const interrupted=e.type!=='down'
      // A break may be emitted between hits of the same card. Finish that card first.
      // Knockdown records the monster template, while the stage uses the struck instance.
      const source=e.type==='down'?c?.hits?.at(-1)?.target||e.actor:e.actor||c?.hits?.at(-1)?.target
      const last=clips.at(-1)
      if(last?.kind==='break'&&last.source===source)last.name='打断 · 失衡'
      else add('break',interrupted?'打断施法':'失衡倒地',source,e.skill,source)
      if(e.armor)clips.at(-1).phase='broken'
    }else if(e.type==='card-played'&&c&&c.id===e.id&&e.variant){
      c.name=c.artId==='katana_great_swallow'?catalog.cards[c.artId].name:e.variant
    }else if(e.type==='enemy-death'){
      if(!c)c=add('status','',null,null,e.target)
      c.falls.push(e.target)
    }else if(e.type==='enemy-decision')c=null
  }
  if(!clips.length){
    const name={potion:'回复药',steal:'盗取',dismissSummon:'解除召唤',bossCard:'契约召唤'}[action.type]
    if(name)add('strike',name,'player',action.type,'player')
    else if(action.type==='endTurn'||action.type==='auto')add('turn','回合交替')
  }
  const out=[]
  for(const clip of clips){
    const {id,kind,hits,source,falls,name}=clip
    if(kind==='assist'){
      if(clip.assistant==='juzo'){
        // Match the existing scene's Volley clip. Its single committed
        // support hit is shown at the authored impact, not as a sword move.
        clip.span=6.6;clip.impact=clip.last=4.32
        clip.hits=hits.map(h=>({...h,at:clip.impact,step:0}))
      }else{
        if(hits.length)score(clip)
        else{clip.drawSword=!!catalog.cards[id]?.link;clip.entry=clip.drawSword?1.12:0;clip.span=clip.entry+.92}
        // First battle plays every actual greatsword card, including gestures
        // with no damage event. Keep the original entry and teaching draw.
        // She is visible even with the player's first-person combat camera.
        if(action.type==='assist'&&source==='fujino'&&!clip.assistant&&clip.family==='greatsword'&&!clip.drawSword){
          if(!hits.length){clip.magic=true;clip.impact=clip.last=.258}
          direct(clip)
        }
      }
      out.push(clip);if(falls.length)out.push({kind:'vanish',falls,span:.72});continue
    }
    if(kind==='cooling'||kind==='rise'){out.push(clip);continue}
    if(kind==='warning'||kind==='break'){
      if(kind==='break'&&out.at(-1)?.falls?.includes(source))continue
      clip.span=clip.move==='Ascend'?68/30:clip.rupture?2.24:kind==='warning'?1.318:.82
      out.push(clip)
      continue
    }
    const strike=kind==='strike',enemy=kind==='enemy'
    clip.magic=strike&&(!!contractId(id)||!!summonedBy(id)||!hits.some(h=>h.type==='damage'&&h.target!=='player'||['miss','evade','dodge'].includes(h.type)))
    clip.special=strike&&!clip.pursuit&&(clip.awakening||clip.ultimate||special.test(id))||enemy&&!clip.thermal?.added&&!(clip.thermal?.combo>1)&&(/burst|phase_|_limit|ulti/.test(id)||/burst|ultimate/.test(clip.phase)||lord&&clip.turn===1)
    if(enemy)actors?.get(source)?.illustrate?.(clip)
    if(clip.special&&!(id==='katana_isshin'&&clip.magic)){
      out.push({kind:'portrait',name,id,source,aspect:clip.aspect,awakening:clip.awakening,artId:clip.artId,phase:clip.phase,tint:clip.tint,technique:clip.technique,span:clip.technique?.82:.64})
    }
    if(strike&&!clip.magic){
      score(clip)
      if(!guest){
        const routine=routineOf(clip)
        if(routine?.film==='Chilian'||routine?.film==='Yidi')clip.paidFilm=routine.film
        // The fallback must be the field routine in shoulder view and the
        // original first-person weapon routine in first person. Neither is
        // replaced by the cinematic until the asset actually mounts.
        if(!staged&&clip.paidFilm||!direct(clip,staged,routine))compose(clip)
      }
    }
    else{
      clip.impact=kind==='status'?.047:(contractId(id)||summonedBy(id)) ? .566:clip.stance||id==='katana_sheathe'?.382:strike?.258:.522
      let k=0
      for(const [j,h] of hits.entries()){
        if(j&&(!h.hit||h.hit!==hits[j-1].hit||h.target===hits[j-1].target))k++
        hits[j]={...h,at:clip.impact+k*(strike?.151:.206)}
      }
      clip.last=hits.at(-1)?.at||clip.impact
      clip.span=kind==='turn'?.29:clip.last+(kind==='status'?.304:enemy?.516:.273)
    }
    if(enemy)actors?.get(source)?.score?.(clip)
    if(clip.magic&&!guest&&staged)direct(clip)
    if(clip.repeat||clip.sync||clip.shadows)mirrorBeats(clip)
    out.push(clip)
    if(falls.length)out.push({kind:'vanish',falls,span:1.27})
  }
  // Keep the guest in her guard through a phase change, stagger or death.
  if(action.type==='assist')for(const clip of out)clip.ally=true
  return out
}
function readyToDefer(node,solo){
  if(node.raycast!==T.Object3D.prototype.raycast){
    const mesh=T.Mesh.prototype,skin=solo&&node.constructor===T.SkinnedMesh
    const proto=skin?T.SkinnedMesh.prototype:mesh
    // A warmed stock skinned mesh has no raycast side effects. Its sphere belongs
    // to the mesh, not the geometry. Keep cold, overridden and multi-target paths.
    if((!skin&&node.constructor!==T.Mesh)||node.raycast!==proto.raycast||node.getVertexPosition!==proto.getVertexPosition||
      node._computeIntersections!==mesh._computeIntersections||(skin&&node.applyBoneTransform!==proto.applyBoneTransform)||
      !(skin?node.boundingSphere:node.geometry.boundingSphere))return false
  }
  for(const child of node.children)if(!readyToDefer(child,solo))return false
  return true
}
export function createDuel({scene,camera,hero,world,lights,tex,audio,motion,trip:campaign,distance,guide,postGunner,takeCourtBoss,renderer,audible}){
  let trip=campaign,bridge
  const resident=hero,weapons=new WeakMap(),clones=new Set()
  function weaponFor(fighter){
    if(fighter.weapon)return fighter.weapon
    if(!weapons.has(fighter))weapons.set(fighter,regalia(fighter.grip,fighter.offhand,scene))
    return weapons.get(fighter)
  }
  let blade=weaponFor(hero),party=mirrorParty(scene,hero,blade)
  const fx=magic(scene,blade),stagefx=stagecraft(fx.effects),shadow=contact()
  function renderFlourish(renderer,time){
    if(!(hero.flourishTime>=0))return false
    const foe=active?actors.get(s().battle?.enemies[selected]?.instanceId):null
    return hero.renderFlourish(renderer,foe,motion.checked,audio,time)
  }
  function fighter(next){
    if(next===hero)return
    if(hero!==resident)hero.root.removeFromParent()
    resident.root.visible=next===resident
    hero=next
    if(hero!==resident){scene.add(hero.root);hero.root.traverse(o=>o.layers.enable(2))}
    blade=weaponFor(hero);fx.useWeapon(blade)
    party=mirrorParty(scene,hero,blade)
  }
  scene.add(shadow);shadow.visible=false
  const selector=new T.Group()
  const aura=new T.MeshBasicMaterial({color:0xffcd86,transparent:true,opacity:.82,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending})
  for(const r of [.76,.855])selector.add(new T.Mesh(new T.RingGeometry(r,r+.022,64),aura))
  for(let i=0;i<4;i++){
    const a=i*PI/2,m=new T.Mesh(new T.OctahedronGeometry(.079).scale(.91,2.43,1),aura)
    m.position.set(sin(a)*.879,cos(a)*.879,0);m.rotation.z=-a;selector.add(m)
  }
  selector.rotation.x=-PI/2;selector.visible=false;scene.add(selector)
  let echo,watchedGuide,watchedPost,failedSpirit=''
  const actors=new Map(),stage=lights.sky.material.uniforms.stage
  const pos=V(),target=V(),point=V(),dir=V(),from=V(),to=V(),focus=V()
  const rift=new T.Vector4()
  let queue=[],clip=rest,age=0,clock=0,freeze=0,shake=0,home=0,lord=false,fieldBoss=false,locked=false
  let outcome='',weapon=blue,active=false,ui=null,selected=0,readyAt=0
  let shoulder=true,buffs={},glow={},rangeShot=0
  const basePoint=V(),anchor=V(),start=V(),landing=V(),contactPoint=V()
  const carried=()=>s().battle?.arm||G.arsenal.equipped(s())
  function equip(style){
    const family=style?(catalog.arsenal.styles[style]?.family||'katana'):carried()
    if(family==='daggers'&&!trip.actor)prepareBurial()
    blade.equip(family,emblems[style]?.[1]||weaponColors[family]||weapon)
    poise=null;latched=false
    if(style&&active&&actors.size)placeEnemies()
  }
  let retreat=0,stance=0,poise=null,latched=false
  const s=()=>trip.state
  const partnersFilm=partnerStage({renderer,state:s,actor:id=>actors.get(id),
    eligible:id=>active&&!locked&&trip===campaign&&!G.partyAssists.reason(s(),id),
    changed:()=>{if(active)ui.assistChanged?.()},motion:()=>motion.checked&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches})
  function finishPartner(){
    const events=clip.after
    partnersFilm.drop();clip=rest;locked=false;age=0;ui.partnerView(false)
    run(events,{type:'partnerReturn'})
  }
  function drawPartner(dt){
    if(clip.kind!=='partner')return false
    if(partnersFilm.draw(dt,ui.partnerHit))return true
    finishPartner();return false
  }
  function releaseActor(a){
    a.release()
    a.shadow.geometry.dispose();a.shadow.material.dispose();a.shadow.removeFromParent()
    actors.delete(a.key)
  }
  function clearActors(again){
    for(const a of actors.values()){
      // The next match restarts the clock. Reuse the rig, never the last hit, lift or turn.
      if(again==='lord_6'&&a.id===again&&!a.image){
        const {id,key,home,shadow}=a
        a.root.position.copy(home)
        actors.set(key,Object.assign(a.restart(),{id,key,home,shadow}))
      }else releaseActor(a)
    }
    clones.clear();party.clear()
    echo?.release();echo=null;failedSpirit=''
  }
  function dress(spirit){
    if(spirit&&spirit!==echo?.id){
      echo?.release();echo=null
      echo=createFoe(spirit,tex,undefined,'guest')
      echo.root.visible=false
      echo.id=spirit
      scene.add(echo.root)
    }
  }
  function rehearseGarden(rehearse){
    if(echo?.id!=='lord_6'||echo.root.visible)return
    const cast=echo.root.children.find(o=>o.userData.cast)
    if(cast&&echo.warmed!==cast.id&&!rehearse(echo.root))echo.warmed=cast.id
  }
  function assistState(id){
    if(Object.hasOwn(partners,id))return partnersFilm.status(id)
    if(id==='juzo')return postGunner?.loadState||'failed'
    return id==='fujino'?(guide?.loadState||'failed'):failedSpirit===id?'failed':'ready'
  }
  function warmGuide(retry=false){
    if(!guide)return
    // A ready field body can be parked between rooms. Wake its chosen quality for the queued assist.
    const task=guide.prepare(retry)
    if(guide.ready||!task||task===watchedGuide)return
    watchedGuide=task
    // Model completion only refreshes the current control. Never enqueue a cast:
    // selection, turn, or even the entire journey may have changed meanwhile.
    task.then(()=>{if(active&&watchedGuide===task)ui.assistChanged?.()})
  }
  function prepareAssist(id){
    if(id==='juzo'){
      const state=assistState(id)
      if(state==='idle'||state==='loading'){
        const task=postGunner?.prepare()
        if(task&&task!==watchedPost){
          watchedPost=task;task.then(()=>{if(active&&watchedPost===task)ui.assistChanged?.()})
        }
      }
      // If loading actually fails, use the author's permitted neutral caption
      // instead of locking the campaign or displaying a different actor.
      return assistState(id)==='failed'?'ready':assistState(id)
    }
    if(id==='fujino'){
      warmGuide(assistState(id)==='failed')
      return assistState(id)
    }
    // Lords are synchronous authored rigs. Instantiate the exact selected one
    // before committing damage; first() reuses it for all three beats.
    try{dress(id);failedSpirit=''}catch(error){failedSpirit=id;console.warn('助战模型载入失败',error)}
    return assistState(id)
  }
  function aspect(){
    return clip.aspect||(!locked||clip.kind==='intro'||clip.kind==='veil'?s().battle?.morph?.owner:null)
  }
  function placeImage(key,parent,n){
    const owner=actors.get(parent)
    if(!owner)return
    let a=actors.get(key)
    if(!a){
      a=reflection(owner)
      Object.assign(a,{id:owner.id,key,shadow:contact(),home:V(),down:0,kneel:0,stage:0,
        riseAt:-10,fallAt:-10,releaseAt:-1,sealAt:-1,blockAt:-1})
      a.root.name=key
      scene.add(a.root,a.shadow);actors.set(key,a)
    }
    // Real enemies keep their footing. The smaller, cyan images fill the flanks.
    const crowd=s().battle?.enemies.filter(e=>e.hp>0&&!e.reflectionOf).length>1
    const columns=crowd?2:3,side=n%2?1:-1,lane=Math.floor(n/2)%columns,row=Math.floor(n/(2*columns))
    a.home.set(home+side*((crowd?2.16:1.28)+.87*lane),0,-1.45+.34*lane-.72*row)
    a.root.position.copy(a.home)
    a.root.scale.setScalar(min(.68,1.24/a.height))
    a.shadow.scale.set(1.38,1.06,1)
    a.root.visible=a.shadow.visible=!a.hiddenForCut
    return a
  }
  // Rule results arrive before animation. Keep tiny arrival rosters until their
  // first visible impact, including when a single card clears the final wave.
  const arrivals=new Map()
  let entry=null,waveHandoff=false
  function showArrival(target){
    const wave=arrivals.get(target)
    if(!wave||entry)return
    const units=wave.units
    for(const u of units)arrivals.delete(u.instanceId)
    placeEnemies(units)
    ui.wave?.(wave.wave)
    entry={time:0,span:waveTime(units.length),members:units.map(u=>actors.get(u.instanceId))}
    for(const [i,a] of entry.members.entries()){
      a.entryLane=i;a.entryQ=0
      // first() may be called after the last pose update of this frame. Never
      // expose the freshly allocated model at its final mark for that frame.
      stageArrival(a,home)
      a.shadow.visible=false
      a.pose(clock,0,0,0,0,0,1)
    }
  }
  function advanceEntry(dt){
    if(!entry)return
    entry.time+=dt
    for(const [i,a] of entry.members.entries())a.entryQ=waveStep(entry.time,i)
    if(entry.time>=entry.span){
      for(const a of entry.members){a.entryQ=null;if(!a.gone&&!a.hiddenForCut)a.shadow.visible=true}
      entry=null
    }
  }
  function forgetEntries(){
    arrivals.clear()
    if(entry)for(const a of entry.members)a.entryQ=null
    entry=null
  }
  // A mid-phase practice round skips the usual veil. Keep the new opponent
  // offstage while her meshes load, then attach that same actor on frame one.
  function prepareGarden(){
    const current=[...actors.values()].find(a=>a.id==='lord_6'&&!a.image)
    const prepared=current?null:createFoe('lord_6',tex)
    return {prepared,ready:(current||prepared).refreshSkin()}
  }
  function placeEnemies(incoming,prepared){
    const b=incoming?{...s().battle,enemies:incoming,enemyIndex:0}:s().battle
    if(!b)return
    if(!incoming){
      if(b.wave<=1&&actors.size&&!b.enemies.some(e=>actors.has(e.instanceId)))clearActors()
      buffs=buffsOf(b)
      clones.clear()
      for(const c of b.clones||[])clones.add(c.id)
      party.set([...clones])
    }
    let count=0,newCobras=0
    const post=b.encounterContext?.fieldPostAmbush
    for(const e of b.enemies)if(!e.reflectionOf){
      count++
      if(post&&e.monsterId==='mob_0_0'&&actors.get(e.instanceId)?.id!==e.monsterId)newCobras++
    }
    // Only fresh actors in this arrival share shapes; no lease carries to the next roster.
    const cobraBatch=newCobras>1?{rows:[],owners:0}:null
    const line=enemyLayout[min(incoming||b.waves?.length||b.wave>1?3:2,count-1)]
    let imageIndex=0
    for(const [i,e] of b.enemies.entries()){
      if(e.reflectionOf){
        const a=placeImage(e.instanceId,e.reflectionOf,imageIndex++)
        if(a)a.airborne=!!e.airborne
        continue
      }
      let a=actors.get(e.instanceId)
      if(a?.id!==e.monsterId){
        if(a){a.release();a.shadow.removeFromParent()}
        const ready=e.monsterId==='lord_6'?prepared:e.monsterId==='lord_0'&&trip===campaign&&takeCourtBoss?.()
        const shared=e.monsterId==='mob_0_0'&&cobraBatch
        a=ready||createFoe(e.monsterId,tex,undefined,{scene,home,surfaces:lights.surfaces,trip,role:'battle',cobraBatch:shared})
        a.id=e.monsterId;a.key=e.instanceId
        try{
          a.shadow=contact()
          scene.add(a.root,a.shadow)
        }catch(error){
          // A returned cobra whose scene attachment failed is not a live owner.
          if(shared){
            a.release()
            const nodes=[]
            a.root.traverse(node=>nodes.push(node))
            for(const node of nodes.reverse()){
              if(node.isPointLight)node.dispose()
              node.removeFromParent()
            }
            if(a.shadow){a.shadow.geometry.dispose();a.shadow.material.dispose();a.shadow.removeFromParent()}
          }
          throw error
        }
        actors.set(e.instanceId,a)
        a.home=V(...(line[i]||[1+i*.41,0,-1.96]))
        a.home.x+=home
        if(lord)a.home.z-=a.setback??(a.id==='lord_0'||a.id==='raid_tidemaw'?1.92:.295)
        a.root.position.copy(a.home)
      }
      a.down=e.bossMode==='down'||e.shattered?1:0
      a.stage=Number(e.stage?.id?.at(-1))||0
      a.condition=e.stage?.form
      a.sealed=!!e.violet
      const kneel=a.down||+(!a.warning&&a.id!=='raid_tidemaw'&&a.id!=='secret_8_3'&&a.sealed&&a.stage===2)
      if(kneel||a.gone||!a.kneel||a.condition)a.riseAt=-10
      else if(a.kneel===1)a.riseAt=clock
      a.kneel=kneel
      a.fallAt=-10
      a.airborne=!!e.airborne
      a.integrity=(e.violet||0)/G.court.shieldSize(e)
      a.sealAt??=-1;a.blockAt??=-1;a.releaseAt=-1
      a.gone=e.hp<=0;a.hiddenForCut=false
      a.root.visible=a.shadow.visible=!a.gone
      const scale=a.lordScale||(count>2?.686:count===2?.826:lord?1.057:1)
      a.root.scale.setScalar(scale)
      a.shadow.position.copy(a.home);a.shadow.position.y=.011
      a.shadow.scale.set(3.1*a.shade*scale,2.36*a.shade*scale,1)
    }
    for(const a of actors.values())if(!b.enemies.some(e=>e.instanceId===a.key))releaseActor(a)
    selected=b.enemyIndex
    if(!incoming)dress(b.morph?.owner||contractId(b.summon?.id))
  }
  let planted=null,presentationTurn=null
  // This flag and the blend own only the visible pose between manually played
  // cards. Anchor, planted marks and the approved turn-exit track stay separate.
  let manualBatch=null,previousManual=null,enterPose=false,poseBlend=null
  const sameManual=(a,b)=>!!a&&!!b&&a.battle===b.battle&&a.turn===b.turn&&a.wave===b.wave
  function clearPoseBlend(){hero.clearCombatPose?.();poseBlend=null}
  function resetManual(){manualBatch=previousManual=null;enterPose=false;clearPoseBlend()}
  function resetFooting(){
    resetManual()
    planted=null;presentationTurn=s().battle?.turn??null
    hero.root.position.copy(basePoint);anchor.copy(basePoint)
    retreat=stance=0;bowHold=false;poise=null
    lensAt.live=false;lensAt.clip=null
  }
  // A real trial/redeal replaces the practice battle without closing its stage.
  // Never call this on a new card, enemy turn, target selection or breach wave.
  function equipNewPractice(style){
    if(active&&trip.style)resetFooting()
    equip(style)
  }
  function approach(c,roster=actors){
    const victim=roster.get(c.hits[0]?.target)||roster.get(c.target)
    retreat=0
    start.copy(anchor)
    if(!victim){landing.copy(start);return}
    const mark=victim.home
    c.near=start.distanceTo(mark)<(victim.lordScale?3.25:2.3)
    // Keep the lines of sight between the two fighters clear from the fixed camera.
    const side=roster.size===2?(mark.x>home?-.55:.636):
      roster.size===3&&mark.x!==home?(mark.x>home?-.164:.218):-.57
    if(c.ranged){
      if(c.all){
        const ids=new Set(c.hits.filter(h=>h.type==='damage').map(h=>h.target))
        c.marks=[]
        for(const a of roster.values())if(ids.has(a.key))c.marks.push(a.root.position.clone().add(V(0,a.height*a.root.scale.x*.618,0)))
      }
      // close: this shot opens hand to hand, so she has to get all the way there first.
      if(!c.stage?.routine.close){landing.copy(start);return}
    }
    const reach=c.ranged?c.stage.routine.close:hero.weapon?.reach||trip.actor?.reach||({daggers:1.093,greatsword:1.83,hammer:1.514,spear:2.069,whip:2.398})[c.family]
    const radius=(victim.surface??(victim.id==='lord_0'?2.45:victim.lordScale?(victim.sealed?1.81:.94):lord?.154:0))+(reach||(c.form===4||c.form===5?1.29:c.form===2?1.54:c.form===3?1.748:1.607))
    landing.set(mark.x+side*radius,0,mark.z+Math.sqrt(1-side*side)*radius)
    if((c.effect||c.id)==='katana_thunder'&&c.source==='player'&&c.family==='katana'&&!aspect()&&!trip.actor){
      const first=c.stage?.marks[0].at??c.impact
      c.through=thunderFooting(victim,roster,home,start,radius,first,victim.thunderFacing)
      landing.copy(c.through.end)
    }else if(planted){
      // Carry the planted side into the next real melee action, including a
      // retarget. Its attack must not start by running through the victim.
      const dx=start.x-mark.x,dz=start.z-mark.z,n=Math.hypot(dx,dz)
      landing.copy(start)
      if(n>radius)landing.lerp(mark,1-radius/n)
    }
    if(c.form===5&&c.near)landing.copy(start)
    if(planted&&!c.through&&start.distanceToSquared(landing)>.0001){
      c.approachPath=returnPath(start,home,landing,roster)
      if(!c.approachPath)landing.copy(start)
    }
  }
  // A swap already owns its own beat. Land during it, before the next card draws, without adding
  // a rule event, a shot or time to the combo. Keep that footing until another actual transfer.
  let bowHold=false
  function stageBowSwap(c,targetOverride,roster=actors){
    bowHold=false
    if(c.switchTo!=='bow')return
    const units=roster===actors?s().battle?.enemies:null
    const live=a=>a&&!a.gone&&(!units||units.some(u=>u.instanceId===a.key&&u.hp>0))
    const picked=roster.get(targetOverride)||roster.get(units?.[s().battle?.enemyIndex]?.instanceId)
    const foe=live(picked)?picked:[...roster.values()].find(live)
    if(!foe)return
    retreat=0;bowHold=true
    const mark=foe.entryQ!=null?foe.home:foe.root.position,dx=anchor.x-mark.x,dz=anchor.z-mark.z,d=Math.hypot(dx,dz)
    const yaw=d>.001?Math.atan2(dx,dz):hero.root.rotation.y+PI
    // The ordinary opening marks define a comfortable shot. Large bodies need that clearance
    // from their near surface, not from the centre. Cap repeat switches at this distance + .55.
    const gap=heroPoint.z-enemyLayout[0][0][2]+(foe.surface??(foe.id==='lord_0'?2.45:foe.lordScale ? .94 : 0))
    const wanted=max(.48,gap-d),keep=clamp((gap+.55-d)/wanted)
    c.hopFrom=anchor.clone();c.hopPeak=anchor.clone()
    // Choose a legal backwards lane, preferring the radial line. No fixed "front" point:
    // near a wall a diagonal can gain separation without pulling her through the target.
    let best=-1
    for(const angle of [0,PI/6,-PI/6,PI/3,-PI/3,PI/2,-PI/2]){
      const x=clamp(anchor.x+wanted*sin(yaw+angle),home-3.05,home+3.05)
      const z=clamp(anchor.z+wanted*cos(yaw+angle),-3.95,5.85)
      const sx=x-anchor.x,sz=z-anchor.z,len=sx*sx+sz*sz
      if(!len||dx*sx+dz*sz<-.0001)continue
      let clear=true
      for(const a of roster.values())if(a!==foe&&live(a)){
        const at=a.root.position,rx=at.x-anchor.x,rz=at.z-anchor.z
        const u=clamp((rx*sx+rz*sz)/len),block=(a.surface??.49*a.root.scale.x)+.22
        if(Math.hypot(rx-u*sx,rz-u*sz)<min(block,Math.hypot(rx,rz))-.0001){clear=false;break}
      }
      const gain=Math.hypot(x-mark.x,z-mark.z)-d
      if(clear&&gain>best){best=gain;c.hopPeak.set(x,0,z)}
    }
    c.hopTo=anchor.clone().lerp(c.hopPeak,keep)
    c.hopMark=foe.key
  }
  function prepareStrike(c,roster=actors,targetOverride){
    if(!c.magic)approach(c,roster)
    const kind=traversal(c)
    // At the comfortable bow mark an authored range-adjustment hop can still
    // play; the next shot never repeatedly backs off through the rear wall.
    if(!kind||c.through||aspect()||trip.actor||bowHold&&c.family==='bow'&&kind==='back')return
    const b=s().battle,foe=roster.get(c.hits?.find(h=>roster.has(h.target))?.target)||
      roster.get(c.target)||roster.get(targetOverride)||roster.get(b?.enemies?.[b.enemyIndex]?.instanceId)||[...roster.values()].find(a=>!a.gone)
    if(!foe)return
    start.copy(anchor);retreat=0
    const distance=bodyMargin(foe)+({daggers:.43,bow:1.16,spear:1.14,hammer:.79,greatsword:.94,whip:1.04,special:.91}[c.family]??.74)
    c.ground=travelPath(kind,start,foe,home,roster,distance)
    const first=c.impact??.4,last=c.last??first
    c.groundAt=[Math.max(0,Math.min(first,c.span*.5)*.18),Math.max(.14,Math.min(c.span*.9,last+.075))]
    if(c.ground.entry!=null&&last>first+.1)c.contactAt=Math.max(c.groundAt[0]+.005,first-.018)
    c.groundTarget=foe.key
  }
  function beginReturn(c){
    retreat=0
    const b=s().battle,target=b?.enemies[b.enemyIndex]?.instanceId
    c.path=turnExitPath(anchor,home,basePoint,actors,target)
    if(!c.path||c.path.length<.019)return false
    c.span=clamp(.22+c.path.length/8.2,.28,1.12)
    const a=actors.get(target)||[...actors.values()].find(a=>!a.gone&&!a.image),mark=a?.home||V(home,0,-1.35),guard=stances.guard[blade.family]||stances.guard.katana
    const boots=['r','l'].map(k=>({x:guard[K[k+'x']],z:guard[K[k+'z']],pitch:guard[K[k+'p']],yaw:guard[K[k+'w']]}))
    c.retreatTrack=retreatTrack(c.path,mark,hero.root.rotation.y,hero.footprints||[],boots,shoulder)
    // A drawn/charged previous pose yields to the same weapon's combat guard.
    latched=false;poise=null
    return true
  }
  function finishReturn(){
    // The opening mark is only restored after travelling the full visible path.
    anchor.copy(basePoint);planted=null;bowHold=false;retreat=stance=0
    latched=false;poise=null
  }
  function withdraw(){
    if(retreat||anchor.distanceToSquared(planted||basePoint)<.0001)return
    start.copy(anchor)
    retreat=.379
  }
  // Share only the films actually queued in this battle.
  const films=new Map()
  function prepareFilm(name){
    if(!films.has(name)){
      const source=(name==='ThinWing'?import('./thin-wing.js').then(m=>m.loadThinWing()):import('./dagger-clips.js').then(m=>m.loadDaggerClip(name))).catch(error=>{
        if(films.get(name)===source)films.delete(name)
        console.warn('双刀演出载入失败',name,error)
        return null
      })
      films.set(name,source)
    }
    return films.get(name)
  }
  function startVisibleCarry(c){
    if(c.kind!=='strike'||c.source!=='player'||c.aspect||c.ally||c.assistant||hero.guest||trip.actor||waveHandoff)return
    const hits=(c.impacts||c.hits||[]).map(h=>h.at).filter(Number.isFinite)
    const span=Math.min(.125,Math.min(c.span,c.impact??Infinity,...hits)-.033)
    if(span>0&&hero.carryCombatPose?.(span))poseBlend={clip:c,span,yaw:hero.root.rotation.y,last:hero.root.rotation.y}
  }
  function first(){
    clearPoseBlend()
    if(clip.film){
      clip.film.dispose()
      hero.root.visible=shadow.visible=true
    }
    if(clip.lost){
      for(const id of clip.lost)clones.delete(id)
      party.set([...clones])
    }
    clip.preview?.dispose()
    if(clip.detail)ui.insert?.(false)
    if(clip.kind==='strike'){
      poise=clip.ready
      latched=clip.form===5
    }
    // A lethal last hit may have no later cue addressing the next party.
    // Present it before restoring the hand (or displaying the result).
    if(arrivals.size&&(!queue.length||queue[0].kind==='end'))
      queue.unshift({kind:'arrival',target:arrivals.keys().next().value,span:.001})
    if(!queue.length){
      const b=s().battle
      previousManual=manualBatch&&!waveHandoff&&hero.root.visible&&b&&sameManual(manualBatch,{battle:b,turn:b.turn,wave:b.wave})?manualBatch:null
      manualBatch=null;enterPose=false
      waveHandoff=false;locked=false;clip=rest;age=0
      outcome=trip.receipt?.outcome||''
      placeEnemies()
      if(trip===campaign&&outcome==='win'&&!s().battle&&!trip.receipt.altarPromise&&actors.size)rewardFrames=2
      if(!inCombo(s().battle)&&!outcome&&!bowHold)withdraw()
      ui.complete()
      return
    }
    clip=queue.shift();age=0;clip.cursor=0;clip.spent=false
    if(clip.kind==='turn-home'&&!beginReturn(clip)){if(clip.path)finishReturn();first();return}
    showArrival(clip.hits?.[0]?.target||clip.target)
    if(clip.kind==='enemy')showArrival(clip.source)
    if(clip.kind==='strike'&&clip.family){
      if(clip.family!==blade.family)poise=null
      blade.equip(clip.family,clip.tint)
    }
    if(clip.born||clip.sync||clip.repeat){
      for(const id of [...clip.born||[],...clip.sync||[],...clip.repeat?.clones||[]])clones.add(id)
      party.set([...clones])
    }
    if(clip.images){
      let n=[...actors.values()].filter(a=>a.image).length
      for(const e of clip.images)placeImage(e.target,e.parent,n++)
    }
    // A late choice may arrive while the idle recovery is still settling.
    // Freeze that recovery at its *current* anchor before a new manual cue.
    const wing=clip.stage?.routine.thinWing,name=clip.paidFilm||(wing?'ThinWing':null),film=name||clip.stage?.routine.burial
    const paidCut=!!clip.paidFilm||!!wing
    if(enterPose&&clip.kind==='strike'&&clip.source==='player'&&(!film||paidCut))retreat=0
    if(clip.switchTo)stageBowSwap(clip)
    if(clip.kind==='strike')prepareStrike(clip)
    if(film){
      // A dedicated cinematic uses a separate displayed rig/mark. Do not carry
      // an unshown field-rig pose into that shot, or out to the next card.
      if(!paidCut){manualBatch=null;enterPose=false}
      const rig=hero.root.getObjectByName('YinlingRig')?.parent
      const foe=actors.get(clip.hits[0]?.target)
      if(rig&&foe){
        const take=clip,carryIfMissing=paidCut&&enterPose
        if(carryIfMissing){take.waitAtPose=true;enterPose=false}
        const source=name?prepareFilm(name):prepareBurial()
        take.loadingFilm=Promise.all([source,import('./dagger-film.js')]).then(([asset,{stageFilm}])=>{
          if(clip!==take||!asset)return
          const shot=name?asset(rig,foe,take):asset.createBattleBurial(rig,take)
          // Keep the original field animation and its clock intact on a failed load.
          if(shot.routine){
            direct(take,true,shot.routine)
            if(take.shadows)mirrorBeats(take)
            prepareStrike(take)
          }
          take.film=stageFilm(scene,shot,foe,home,home===world.stages[2],world.stages.slice(0,2).includes(home))
          if(paidCut){
            manualBatch=null
            // Lend only the earned, participating images. The native lead stays hidden.
            shot.bindEchoes?.(party)
            if(take.paidFilm)ui.channelView?.()
          }
        }).catch(error=>console.warn('演出不可用，使用双刀基础动作',error)).finally(()=>{
          take.loadingFilm=null
          if(carryIfMissing&&clip===take&&!take.film)startVisibleCarry(take)
        })
      }
    }
    if(enterPose){enterPose=false;startVisibleCarry(clip)}
    if(['enemy','turn','warning','rise','cooling'].includes(clip.kind)){
      if(!planted&&!bowHold)withdraw()
      // A same-turn shield is a cue, not a landing. Keep each staged actor's
      // own launch/slam state; later hits in this batch may still change it.
      if(!clip.continuesTurn)for(const a of actors.values())a.airborne=false
      clip.turnEnd=true
    }
    const spirit=aspect()||contractId(clip.id)||summonedBy(clip.id)||contractId(s().battle?.summon?.id)
    dress(spirit)
    if(clip.kind==='warning'||clip.kind==='break'){
      const a=actors.get(clip.source)
      const warning=clip.kind==='warning'
      if(a){
        clip.tint=warning||clip.broken?violet:a.energy
        if(warning){
          a.stage=Number(clip.id?.at(-1))||0
          a.condition=null
          if(a.stage>=2&&buffs[a.key])buffs[a.key].shield=0
          if(a.kneel&&(a.down||!clip.rupture))a.riseAt=clock
          a.sealed=true;a.integrity=1;a.sealAt=a.blockAt=clock;a.down=0
        }
        point.copy(warning&&a.airborne?a.root.position:a.home);point.y+=a.height*a.root.scale.y*.58
        fx.bang(point,warning?violet:gold,true,warning?'ward':false)
        if(!warning){a.recoil=clock+.395;shake=.042}
      }
      audio.effect(warning?'seal':'critical')
    }
    const actor=actors.get(clip.source)
    if(clip.kind==='rise'){
      const weak=clip.condition==='dying'
      if(actor){
        actor.down=actor.integrity=0;actor.sealed=false;actor.riseAt=actor.releaseAt=-10
        actor.condition=clip.condition
        actor.post?.reset()
        delete glow[actor.key]
        if(buffs[actor.key]){
          buffs[actor.key].shield=0
          if(weak)delete buffs[actor.key].attack_up
        }
        audio.effect(weak?'slide':'sweep')
      }
    }
    if(clip.kind==='enemy'&&actor?.stage>=2&&actor.post){
      const performance=actor.post.score
      const alternate=catalog.monsters[actor.id].randomSkills?.[1]?.id
      clip.stroke=clip.id==='phase_3'||/burst|ulti|_limit/.test(clip.id)?performance.final:
        clip.release?performance.charge:clip.id===alternate||clip.id?.endsWith('_pursuit')?performance.follow:performance.open
      if(clip.id==='phase_3')actor.condition='last'
      const pace=actor.condition==='dying'?1.31:actor.condition==='fury'?.82:.93
      clip.impact*=pace;clip.last*=pace;clip.span*=pace;clip.cadence=.206*pace
      for(const h of clip.hits)h.at*=pace
    }
    if(clip.kind==='enemy'&&actor?.motion&&actor.stage<2){
      const pace=foxPace(actor.id,clip.id)
      clip.impact*=pace;clip.last*=pace;clip.span*=pace;clip.cadence=.206*pace
      for(const h of clip.hits)h.at*=pace
    }
    if(actor?.down&&clip.kind==='enemy'){
      actor.down=0;actor.riseAt=clock
    }
    ui.beat(clip,actor?.id,motion.checked)
    if(clip.kind==='strike'){
      if(clip.bond){
        // Smaller in a staged attack, where it would cover the wind-up.
        const size=clip.stage?.45:1
        point.copy(hero.root.position);point.y+=.81
        fx.flourish(point,clip.style,clip.tint,1,true,.82,size)
        if(clip.rank===2)fx.flourish(point,clip.style,clip.tint,-1,true,-.82,size)
      }
      if(clip.stance)boost('player','counter',1)
      if(clip.counter)boost('player','counter',1,true)
    }
    if(clip.kind==='enemy'&&buffs[clip.source]?.attack_up)boost(clip.source,'attack_up',1,true)
    if(clip.kind==='veil')audio.effect(lord||fieldBoss?'seal':'swish')
    if(clip.kind==='portrait'||clip.kind==='intro')audio.effect('cut')
    if(clip.kind==='end')audio.effect(clip.outcome)
    if(clip.kind==='vanish')audio.effect('vanish')
  }
  function boost(key,id,n,used=false){
    const color=buffColors[id]||blue
    const sameBeat=glow[key]?.start===clock
    glow[key]={color,start:clock}
    ui.boost(key,id,n,used,color)
    if(!used&&!sameBeat)audio.effect('boon')
  }
  // Load only after the opening enemy has survived the player's turn, during the warning.
  let rescue
  async function prepareRescue(){
    if(!renderer||!motion.checked||trip!==campaign||rescue||!active)return
    const foe=[...actors.values()].find(a=>a.id==='court_ember'&&!a.image&&!a.gone)
    if(!foe?.skin||!guide)return
    const job=rescue={controller:new AbortController(),foe}
    const {signal}=job.controller
    try{
      const [{lionOath}]=await Promise.all([import('./fujino/film.js'),guide.arrive(),foe.refreshSkin()])
      if(signal.aborted)return
      if(!guide.skin?.scene||!foe.skin.scene){job.failed=true;return}
      job.shot=await lionOath(renderer,signal,foe.skin)
      if(signal.aborted)job.shot.dispose()
    }catch(error){
      if(!signal.aborted){job.failed=true;console.warn('狮誓破阵读取失败',error)}
    }
  }
  function stopRescue(){
    if(!rescue)return
    rescue.controller.abort()
    rescue.shot?.dispose()
    rescue=null
    if(clip.kind==='rescue'&&clip.started)ui.rescueView(false)
  }
  function drawRescue(dt){
    if(clip.kind!=='rescue')return false
    const {shot,foe,failed}=rescue
    if(!failed&&!shot&&performance.now()<clip.deadline)return true
    if(clip.lastDrawn){skip();return false}
    if(shot&&!clip.started){
      // A saved, pending card already paid for its impact. Resume on that pose.
      // Exclude time spent waiting for the portrait or the film assets.
      clip.cursor=Math.min(shot.impacts.length-1,s().openingLesson.step-1)
      age=shot.impacts[clip.cursor-1]||0
    }else if(clip.started)age+=dt
    let drawn=false,at=0
    try{
      if(shot&&guide.skin?.scene&&foe.skin.scene){
        // Use elapsed time, not the movement simulation's capped frame step.
        // Catch up without stepping over any sword contact, wall strike or
        // closing image. A stalled device must never present the next card
        // until this card's contact has been sampled.
        const contact=shot.impacts[clip.cursor]??shot.closing[clip.closing||0]
        at=Math.min(age,contact)
        drawn=shot.draw(guide.skin,at,audible?.())
      }
    }catch(error){console.warn('狮誓破阵播放中断',error)}
    if(!drawn){
      if(clip.started)skip()
      else{
        const {events,action}=clip
        stopRescue();clip=rest;locked=false
        run(events,action)
      }
      return false
    }
    if(!clip.started){clip.started=true;ui.rescueView(true)}
    if(at>=shot.impacts[clip.cursor])ui.rescueHit(++clip.cursor===shot.impacts.length)
    else if(clip.cursor===shot.impacts.length&&at>=shot.closing[clip.closing||0]){
      clip.closing=(clip.closing||0)+1
      if(clip.closing===shot.closing.length)clip.lastDrawn=true
    }
    return true
  }
  function previewBurst(preview){
    if(!active||locked||!trip.style||outcome)return false
    scene.add(preview.layer)
    clip={kind:'preview',detail:true,span:preview.span,preview}
    resetManual()
    locked=true;age=0;ui.insert?.(true)
    return true
  }
  function run(events,action,manualCard=null){
    if(locked)return
    clearPoseBlend()
    enterPose=sameManual(previousManual,manualCard)
    previousManual=null;manualBatch=manualCard
    hero.stopFlourish?.()
    if(action.type==='partyAssist'&&action.permit&&partnersFilm.play(action.permit,events)){
      locked=true;age=0;clip={kind:'partner',after:events.filter(e=>e.type!=='partner-start'&&e.partnerAt==null)}
      ui.partnerView(true);return
    }
    partnersFilm.cancelPrepared()
    if(rescue&&action.type==='assist'){
      locked=true;age=0;clip={kind:'rescue',events,action,deadline:performance.now()+12000}
      return
    }
    forgetEntries()
    // A new input takes the target's actual settled facing, not a previous queue.
    for(const a of actors.values())delete a.thunderFacing
    for(const e of events)if(e.type==='breach-wave')for(const u of e.units)arrivals.set(u.instanceId,e)
    waveHandoff=arrivals.size>0
    if(waveHandoff)ui.wave?.(0)
    queue=cues(events,action,lord,actors,trip.actor,shoulder&&!s().battle?.morph&&!s().battle?.summon)
    for(const c of queue){const name=c.paidFilm||(c.stage?.routine.thinWing?'ThinWing':null);if(name)prepareFilm(name)}
    // Load the garden actor during the card that opens her slot. This never
    // spends the charge, queues a cast or changes the action clock.
    const b=s().battle,A=G.partyAssists
    if(echo?.id==='lord_6'&&(action.type==='partyAssist'&&action.id==='lord_6'||
        action.type==='bossCard'&&action.id==='boss_lord_6'))echo.refreshSkin()
    if(!echo&&trip===campaign&&b&&!b.summon&&!b.morph&&action.type==='play'&&
        (A.value(b)===A.MAX&&A.active(s())?.id==='lord_6'||
         s().extraDeck?.includes('boss_lord_6')&&!G.extraReason(s(),'boss_lord_6')))dress('lord_6')
    // A later stagger can also end during an enemy turn without a phase change.
    for(const e of s().battle?.enemies||[]){
      const a=actors.get(e.instanceId)
      if(!a?.down||a.stage<2||!e.hp||e.shattered||e.violet||e.bossMode==='down')continue
      if(queue.some(c=>c.source===a.key&&c.kind==='rise'))continue
      const index=queue.findIndex(c=>c.source===a.key&&['portrait','enemy'].includes(c.kind))
      queue.splice(index<0?queue.length:index,0,{kind:'rise',source:a.key,target:a.key,condition:a.condition,id:e.stage?.id,span:riseSpan(a.condition,a.post?.score.seconds)})
    }
    const next=buffsOf(s().battle)
    for(const key in next){
      for(const [id,n] of Object.entries(next[key])){
        const gain=n-(buffs[key]?.[id]||0)
        if(!(gain>0)||id==='counter')continue
        if(queue.some(c=>c.gains?.some(g=>g.key===key&&g.id===id)))continue
        const c=queue.findLast(c=>c.kind==='strike'&&(key==='player'||id==='lotusSeeds'||id==='lotusLayers'||c.target===key))
        c?.gains.push({key,id,n:gain})
      }
    }
    // One real hand-off, not one per card, target, wave or same-turn shield.
    // Auto can put several player strikes before this enemy phase in one batch.
    const enemyCue=c=>c.kind==='enemy'||c.kind==='cooling'||c.kind==='turn'||
      c.kind==='portrait'&&actors.has(c.source)||c.kind==='warning'&&!c.continuesTurn||c.kind==='rise'&&!c.continuesTurn
    const turnChanged=b&&presentationTurn!=null&&b.turn!==presentationTurn
    if(action.type==='endTurn'||turnChanged||!b&&queue.some(c=>c.kind==='enemy')){
      const index=queue.findIndex(enemyCue)
      queue.splice(index<0?queue.length:index,0,{kind:'turn-home'})
    }
    if(b)presentationTurn=b.turn
    // A forced hand-off/arrival never becomes the predecessor of a later card.
    if(waveHandoff||!b||queue.some(c=>enemyCue(c)||c.kind==='turn-home'))manualBatch=null
    if(trip.receipt&&action.type!=='assist')queue.push({kind:'end',outcome:trip.receipt.outcome,span:trip.receipt.outcome==='lose'?1.56:1.07})
    if(!queue.length&&!arrivals.size){resetManual();placeEnemies();ui.complete();return}
    locked=true;first()
  }
  function pick(x,y){
    const b=active&&s().battle
    if(!b||waveHandoff)return -1
    const nx=x*2-1,ny=1-y*2,hit=new T.Raycaster()
    hit.setFromCamera(new T.Vector2(nx,ny),camera)
    const actor=e=>{
      const a=actors.get(e.instanceId)
      return !a||!a.root.visible||e.hp<=0?null:a
    }
    const ellipse=a=>{
      const size=a.height*a.root.scale.x
      const base=a.root.position.clone().project(camera)
      const top=a.root.position.clone().add(V(0,size,0)).project(camera)
      const w=max(.087,(top.y-base.y)*max(.38,a.shade*.835)/camera.aspect)
      const dx=(nx-(base.x+top.x)*.5)/w,dy=(ny-(base.y+top.y)*.5)/((top.y-base.y)*.552)
      return dx*dx+dy*dy
    }
    let best=1,defer=-1
    for(const [i,e] of b.enemies.entries()){
      const a=actor(e)
      if(!a)continue
      const score=ellipse(a)
      if(score<best){best=score;defer=i}
    }
    // Three's first Mesh.raycast can capture bounds of a moving boot fold. Cold
    // geometry and nonstandard raycasts must run in the original enemy/mesh order.
    if(defer>=0)for(const e of b.enemies){
      const a=actor(e)
      if(a&&!readyToDefer(a.root,b.enemies.length===1)){defer=-1;break}
    }
    let index=defer,distance=Infinity
    best=1
    for(const [i,e] of b.enemies.entries()){
      const a=actor(e)
      if(!a||i===defer)continue
      const nearest=hit.intersectObject(a.root,true)[0]
      if(nearest&&nearest.distance<distance){distance=nearest.distance;index=i}
      if(defer<0&&distance===Infinity){
        const score=ellipse(a)
        if(score<best){best=score;index=i}
      }
    }
    // Without a competing mesh hit, the ellipse winner wins even if its own mesh misses.
    if(defer>=0&&distance<Infinity){
      const nearest=hit.intersectObject(actors.get(b.enemies[defer].instanceId).root,true)[0]
      if(nearest&&(nearest.distance<distance||nearest.distance===distance&&defer<index))return defer
    }
    return index
  }
  function begin(hud,journey=campaign,prepared){
    if(active)return
    hero.stopFlourish?.()
    trip=journey
    fighter(trip.avatar||resident)
    active=true;ui=hud;outcome=trip.receipt?.outcome||''
    lord=isLord(trip.current())
    stage.value=lord?2:1
    home=world.stages[2]&&s().battle?.roomBossId==='lord_0'?world.stages[2]:world.stages[+lord]
    if(s().battle?.monsterId===rimepyreId&&lights.surfaces){
      bridge=rimepyreBridge(scene,lights.surfaces)
      home=bridge.x
      stage.value=1
    }
    const arena=catalog.monsters[s().battle?.enemies[0]?.monsterId]?.arenaX
    if(arena){home=arena;stage.value=1}
    clock=age=shake=freeze=rangeShot=0
    glow={}
    readyAt=0
    const name=equipment(s(),'weapon')?.name
    weapon=name==='雾隐'?0xca90fe:name==='止水'?0x76b4ff:blue
    blade.apply(weapon)
    equip(trip.style)
    hero.root.visible=shadow.visible=fx.effects.visible=true
    basePoint.copy(heroPoint);basePoint.x+=home
    if(hero.weapon)basePoint.z+=Math.max(0,hero.weapon.reach-3)
    if(trip.current().type==='主Boss'||arena)basePoint.x-=1.41
    resetFooting()
    shadow.scale.set(1.81,.935,1)
    fx.clear();stagefx.clear();stagefx.prime();placeEnemies(null,prepared)
    const b=s().battle
    lights.waveLanterns=!!b?.encounterContext?.fieldPostAmbush
    const lead=b?.enemies[b.enemyIndex]
    if(shouldWarmGuide(s(),trip===campaign))warmGuide()
    else if(trip!==campaign)guide?.parkForPractice?.()
    if(G.partyAssists.pending(s()))prepareAssist('juzo')
    else if(trip!==campaign)postGunner?.parkForPractice?.()
    fieldBoss=!trip.style&&!!catalog.monsters[lead?.monsterId]?.fieldBoss
    queue=outcome?[]:[{kind:'intro',name:b.name,span:1.097,source:lord||fieldBoss?lead.instanceId:null,
      phase:lord||fieldBoss?G.bossArtPhase(s(),lead):null,tint:actors.get(lead?.instanceId)?.energy}]
    if(trip.opening)queue=cues([trip.opening],{type:'practice'},lord,actors)
    else if(!outcome&&motion.checked)queue.unshift({kind:'veil',span:lord?.426:.319})
    locked=true;first()
  }
  function close(nextOpponent){
    resetManual()
    partnersFilm.drop()
    if(clip.kind==='partner')ui.partnerView(false)
    hero.stopFlourish?.()
    stopRescue()
    clip.film?.dispose()
    films.clear()
    clip.preview?.dispose()
    const again=trip.style&&nextOpponent
    bridge?.release();bridge=null
    rewardFrames=0
    lights.waveLanterns=false
    forgetEntries()
    waveHandoff=false;watchedGuide=watchedPost=null;active=locked=false;stage.value=0;queue=[];clip=rest;age=0;outcome=''
    trip.actor?.sheathe?.()
    trip=campaign
    hero.firstPerson(false)
    hero.root.visible=true
    clearActors(again);fx.clear();stagefx.clear()
    blade.hide()
    fighter(resident)
    fx.effects.visible=shadow.visible=selector.visible=false
  }
  function finishMark(c){
    if(c.kind==='turn-home'){if(c.path)finishReturn();return}
    if(c.ground||c.through||c.hopTo){
      anchor.copy(c.ground?.end||c.through?.end||c.hopTo);(planted??=V()).copy(anchor)
    }else if(planted&&c.kind==='strike'&&!c.magic)planted.copy(anchor)
    if(c.kind==='strike'&&!c.magic&&queue.some(next=>(next.effect||next.id)==='katana_thunder'&&next.source==='player'&&next.family==='katana'&&!next.magic)){
      // A following through-cut uses the physical mark of the finished strike.
      // Recoil, pose lag and a skipped frame cannot rotate its chosen destination.
      // New wave actors have no prior mark and retain their authored arrival facing.
      for(const a of actors.values()){
        const angle=Math.atan2(anchor.x-a.home.x,anchor.z-a.home.z)
        a.thunderFacing=a.id==='lord_0'||a.id==='raid_tidemaw'||a.id==='secret_8_3'||a.approach||a.windup?angle:
          a.lordScale ? .374*angle+.23:angle+(lord?-.087:0)
      }
    }
  }
  function skipArrival(target){
    const wave=arrivals.get(target)
    if(!wave)return
    // Install the same roster and homes first() would use, but skip its
    // arrival animation and HUD banner. Rules already resolved all contacts.
    if(entry)for(const a of entry.members)a.entryQ=null
    entry=null
    for(const u of wave.units)arrivals.delete(u.instanceId)
    placeEnemies(wave.units)
  }
  function skipThunderMarks(){
    if(!(planted||clip.ground||clip.through||clip.hopTo||clip.kind==='turn-home'||queue.some(c=>traversal(c)||c.switchTo==='bow'||c.kind==='turn-home'||(c.effect||c.id)==='katana_thunder'&&c.family==='katana')))return false
    function settle(c,started){
      if(!started){
        skipArrival(c.hits?.[0]?.target||c.target)
        if(c.kind==='enemy')skipArrival(c.source)
        if(c.kind==='strike'&&c.family){
          poise=c.ready;blade.equip(c.family,c.tint)
        }
        if(c.switchTo)stageBowSwap(c)
        if(c.kind==='strike')prepareStrike(c)
      }
      if(c.kind==='turn-home'){if(!started)beginReturn(c);if(c.path)finishReturn();return}
      if(c.ground)anchor.copy(c.ground.end)
      else if(c.hopTo)anchor.copy(c.hopTo)
      else if(c.kind==='strike'&&!c.magic){
        if(!c.through){
          const arc=c.form===5?null:arcAt(c,c.span)
          const feet=steps(c,c.span,arc?gesture(c,c.span):null)
          if(c.approachPath)groundSample(c.approachPath,feet.forward,anchor)
          else anchor.lerpVectors(start,landing,feet.forward)
        }
      }
      // A single cue can finish the old roster and hit the next one too.
      // Advance the presentation roster in contact order before recording the
      // final facing, just as normal playback does before it finishes the cue.
      for(const h of (c.impacts||c.hits||[]).slice(started?c.cursor||0:0))
        skipArrival(h.target)
      if(c.ground||c.hopTo||c.kind==='strike'&&!c.magic){
        finishMark(c)
        stance=c.hopTo?0:.32*min(1,anchor.distanceTo(basePoint)*1.5)
      }
    }
    settle(clip,true)
    while(queue.length)settle(queue.shift(),false)
    return true
  }
  function skip(){
    if(!locked)return
    // Skip commits the actual approved endpoint, not a never-shown pose.
    resetManual()
    if(clip.kind==='partner'){finishPartner();return}
    if(clip.kind==='rescue'){
      if(clip.started&&clip.cursor<rescue.shot.impacts.length)ui.rescueHit(true)
      stopRescue()
    }
    const resolved=skipThunderMarks()
    if(!resolved){
      if(clip.hopTo)anchor.copy(clip.hopTo)
      // A skip can cross an insert before the transfer beat even starts.
      const transfer=queue.findLast(c=>c.switchTo)
      if(transfer){stageBowSwap(transfer);if(transfer.hopTo)anchor.copy(transfer.hopTo)}
    }
    forgetEntries()
    for(const a of actors.values())if(trip.receipt?.outcome==='win')a.shadow.visible=a.root.visible=false
    if(!resolved&&inCombo(s().battle)){
      const finalStrike=queue.findLast(c=>c.kind==='strike'&&!c.magic)
      if(finalStrike){approach(finalStrike);poise=finalStrike.ready;blade.equip(finalStrike.family,finalStrike.tint)}
      if(finalStrike||clip.kind==='strike'&&!clip.magic){anchor.copy(landing);stance=.32}
    }
    for(const a of actors.values())a.post?.reset()
    queue=[];glow={};shake=freeze=0;fx.clear();stagefx.clear();first()
  }
  let rewardFrames=0
  // The result camera still needs each combatant’s position, size and shadow.
  // Only their invisible battle model has finished; the field actor and shared
  // materials/textures retain their own lifetimes. Never touch a temporary cut.
  function retireRewardModels(){
    if(!active||locked||outcome!=='win'||trip!==campaign||s().battle||!trip.receipt||trip.receipt.altarPromise)return
    for(const a of actors.values())if(a.root.visible||a.shadow.visible||a.hiddenForCut)return
    for(const [key,a] of actors){
      if(a.retired)continue
      const {root,shadow,home,id,height,shade,energy,lordScale,sealed,hoverY,image}=a
      a.release()
      root.clear();scene.add(root)
      actors.set(key,{key,root,shadow,home,id,height,shade,energy,lordScale,sealed,hoverY,image,gone:true,retired:true,
        release:()=>root.removeFromParent()})
    }
  }
  const lensAt={live:false,clip:null,since:-9,pos:V(),target:V(),from:V(),to:V(),fov:42,wide:42}
  const rearWidePos=V(),rearWideTarget=V(),rearHead=V(),rearScreen=V(),rearLocal=V(),rearBoots=[V(),V()]
  // A wider lens cannot see through the foe. After a through-cut, frame the pair
  // from the player's current flank. Use stage space (not a turned or airborne
  // model's local axes); no extra rays against the animated meshes per frame.
  const flankPos=V(),flankAim=V()
  function flankView(foe,through,phase,pulse=0){
    if(!foe||(!planted&&!through))return 0
    const mark=foe.root.position,h=hero.root.position
    const dx=h.x-mark.x,dz=h.z-mark.z,d=Math.hypot(dx,dz)
    if(d<.3)return 0
    const nx=dx/d,nz=dz/d,bx=basePoint.x-mark.x,bz=basePoint.z-mark.z
    const weight=fade((bx*nx+bz*nz)/Math.max(.01,Math.hypot(bx,bz)),.64,.08)*
      (!planted&&through?fade(phase,through.first+.035,through.first+.31):1)
    if(!weight)return 0
    const size=foe.height*foe.root.scale.x,big=!!foe.lordScale
    flankAim.set(lerp(mark.x,h.x,.51),max(.86+.34*h.y,mark.y*.65+size*.32),lerp(mark.z,h.z,.51))
    // Prefer the same lateral screen direction as the opening wide view. The
    // ordinary gallery ends at the pillars; the crescent court has more room.
    const side=(home+2.6-flankAim.x)*-nz+(5.3-flankAim.z)*nx>=0?1:-1
    const open=home===world.stages[2],back=(big?9.9:4.85)*(1-.05*pulse),extent=open?9.1:3.45
    flankPos.set(clamp(flankAim.x+back*(.68*nx-.73*nz*side),home-extent,home+extent),
      flankAim.y+(big?1.02:.79),clamp(flankAim.z+back*(.68*nz+.73*nx*side),open?-6.15:-4.12,open?8.45:6.2))
    const distance=flankPos.distanceTo(flankAim)
    const halfHeight=max(.87,h.y+1.65-flankAim.y,mark.y+size-flankAim.y,flankAim.y-min(h.y,mark.y)-.28)+.24
    const halfWidth=d*.53+min(2.3,foe.shade*foe.root.scale.x)*.68+.21
    const fov=Math.atan(max(.42,halfHeight/max(1,distance-min(1.65,size*.22))/.82,halfWidth/(camera.aspect*distance)*1.12))*360/PI
    pos.lerp(flankPos,weight);target.lerp(flankAim,weight);camera.fov=lerp(camera.fov,fov,weight)
    return weight
  }
  function rearFrame(wideFov,flankWeight,margin=flankWeight?.88:.82,fullBody=false){
    // A through-cut's new mark can put an authored close camera on the wrong
    // side of the heroine. Keep its original position/roll if a wider lens
    // fits; only fall toward the existing wide shot if that lens is too tight.
    hero.head.getWorldPosition(rearHead)
    const focusPoints=[rearHead]
    if(fullBody){
      // A compact retreat uses the actual grounded boots, not a fixed jump
      // height. Keep the complete body visible for the footwork; an authored
      // attack may still deliberately use its original close-up.
      const yaw=hero.root.rotation.y,c=cos(yaw),s=sin(yaw),p=hero.root.position
      for(const [i,boot] of rearBoots.entries()){
        const f=hero.footprints?.[i],x=(f?.x||0)*.01,z=(f?.z||0)*.01
        boot.set(p.x+c*x+s*z,p.y+(f?.lift||0)*.01,p.z-s*x+c*z);focusPoints.push(boot)
      }
    }
    const measure=()=>{
      let ratio=1
      for(const [i,focus] of focusPoints.entries()){
        rearLocal.copy(focus).applyMatrix4(camera.matrixWorldInverse)
        if(rearLocal.z>=-camera.near)return 180
        rearScreen.copy(focus).project(camera)
        ratio=max(ratio,abs(rearScreen.x)/margin,abs(rearScreen.y)/(i?.72:margin))
      }
      return Math.atan(Math.tan(camera.fov*PI/360)*ratio)*360/PI
    }
    let need=measure()
    if(need<=camera.fov+1e-6)return false
    // The flank fits the two roots, but a subsequent leap or a multi-target
    // strike can carry the actual head outside that envelope, especially while
    // the flank is blending with an authored shot. Keep its direction and roll.
    if(flankWeight&&need<=115){
      camera.fov=need;camera.updateProjectionMatrix()
      return true
    }
    if(need>80){
      const blend=fade(need,80,103)
      pos.lerp(rearWidePos,blend);target.lerp(rearWideTarget,blend)
      camera.position.copy(pos);camera.lookAt(target)
      camera.fov=lerp(camera.fov,wideFov,blend)
      camera.updateProjectionMatrix();camera.updateMatrixWorld()
      need=measure()
      if(need>89){
        pos.copy(rearWidePos);target.copy(rearWideTarget)
        camera.position.copy(pos);camera.lookAt(target);camera.fov=wideFov
        camera.updateProjectionMatrix();camera.updateMatrixWorld()
        need=measure()
      }
    }
    if(need>camera.fov){camera.fov=min(100,need);camera.updateProjectionMatrix()}
    return true
  }
  // The mark gives way along the blow, by the weight of the weapon.
  function strikeMark(a,beat,where,facing,staged){
    const {knock,dir:[dx,dy],b}=beat,mass=a.style?.heavy?.55:1
    if(knock&&motion.checked){
      a.struckAt=clock
      const side=-dx*.42,push=knock.push*mass
      a.jolt={at:clock,push:max(.001,Math.abs(push)),wasX:a.jolt?.ox||0,wasZ:a.jolt?.oz||0,x:push*(-sin(facing)+side*cos(facing)),z:push*(-cos(facing)-side*sin(facing)),
        pop:knock.pop+(dy>.6?.05:0),tilt:knock.tilt*mass,bank:.5*knock.tilt*mass*-dx,hold:knock.hold??.05,span:knock.span??(knock.push>.25?.62:.36)}
      // The body bends the way the blow runs. twist: the shoulders follow the edge across.
      a.bend={at:clock,power:clamp(knock.tilt*mass*3.6,.35,1),tilt:min(.8,knock.tilt*mass*2),x:a.jolt.x/a.jolt.push,z:a.jolt.z/a.jolt.push,twist:-dx*min(.5,.22+knock.tilt),span:.34+min(.6,knock.tilt*mass*1.1)+(knock.hold||0)}
    }
    if(b.plain)return
    const m=motifs[clip.style],big=clip.ultimate&&beat===staged.marks.at(-1)
    stagefx.play('burst',where,clip.tint||gold,{size:big?1.9:clip.heavy?1.15:clip.family==='daggers'?.62:.86,life:big?.46:.28})
    if(m)stagefx.scatter(where,m.color,{shape:m.shape,second:m.second,n:big?46:clip.family==='daggers'?5:11,speed:big?5.2:3,size:m.size*(big?1.3:1),
      life:big?1.2:.8,fall:m.fall,rise:.5,swirl:m.swirl})
  }
  // Snaps into the bend, hangs there, and comes back a little past upright.
  function bent(a){
    const j=a.bend,u=j?clock-j.at:9
    if(!j||u>j.span||a.down){a.bend=null;return null}
    const v=u/j.span,w=(fade(u,0,.045)*(1-fade(v,.3,.86))-.12*sin(PI*fade(v,.72,1)))*(a.lordScale?.55:1)
    const c=cos(a.root.rotation.y),q=sin(a.root.rotation.y)
    return {power:max(0,w)*j.power,back:-w*j.tilt*(j.x*q+j.z*c),side:w*j.tilt*(j.x*c-j.z*q),twist:w*j.twist,late:fade(u,.02,.1)*1.25}
  }
  // Where an effect belongs. Points are read after the body and the blade have moved.
  const spot=V(),fly=V()
  function playStage(stage,facing){
    while(stage.cursor<stage.fx.length&&stage.fx[stage.cursor].at<=age){
      const {name,o,mark}=stage.fx[stage.cursor++]
      let foeAt=actors.get(clip.hits?.[0]?.target||clip.target)
      // landed: only if this beat really hurt someone, and on whoever that was.
      const struck=o.landed&&(stage.landed||[]).filter(h=>h.hit===stage.marks[mark]?.hit).map(h=>h.key)
      if(struck&&!struck.length)continue
      const other=struck&&!struck.includes(foeAt?.key)&&actors.get(struck[0])
      if(other)foeAt=other
      if(o.on==='hero'){spot.copy(hero.root.position);spot.y+=o.y??1}
      else if(o.on==='feet'){spot.copy(hero.root.position);spot.y=.03+(o.y||0)}
      else if(o.on==='tip')spot.copy(blade.end)
      else if(o.on==='off')spot.copy(blade.second.end)
      else if(o.on==='hilt')spot.copy(blade.start)
      else if(o.on==='hand')hero.offhand?.getWorldPosition(spot)
      else if(o.on==='floor'){spot.copy(contactPoint);spot.y=.03+(o.y||0)}
      else {spot.copy(contactPoint);spot.y+=o.y||0}
      if(other){spot.x+=other.root.position.x-contactPoint.x;spot.z+=other.root.position.z-contactPoint.z}
      // all: the same effect on every enemy the card reaches. floor: from the ground under each, however
      // high they float. What only shows on a hit is shared out, so nobody's pieces push out another's.
      const share=struck?min(1,1.3/struck.length):1,pieces=share<1?{...o,n:Math.ceil((o.n||10)*share)}:o
      if(o.on==='all')for(const key of new Set(struck||clip.hits.map(h=>h.target))){
        const a=actors.get(key)
        if(!a||a===foeAt)continue
        point.copy(a.root.position);point.y=(o.floor?.03:point.y+a.height*a.root.scale.y*.6)+(o.y||0)
        if(name==='scatter')stagefx.scatter(point,o.color??motifs[clip.style]?.color??clip.tint,{...motifs[clip.style],...pieces})
        else stagefx.play(name,point,o.color??clip.tint??gold,{...o,face:facing+PI+(o.face||0)})
      }
      if(o.on==='all'&&o.floor)spot.y=.03+(o.y||0)
      const c=cos(facing),q=sin(facing)
      if(o.x||o.z){spot.x+=(o.x||0)*c-(o.z||0)*q;spot.z-=(o.x||0)*q+(o.z||0)*c}
      const color=o.color??(o.tone==='second'?motifs[clip.style]?.second:null)??(clip.tint||gold)
      if(name==='shake'){shake=max(shake,(o.size??.03)*(motion.checked?1:0));continue}
      if(name==='sound'){audio.effect(o.play);continue}
      if(name==='tap'){
        // A touch between two blows: sparks and a flinch, no number. Only on whoever the last blow
        // really hurt: not before the first hit, and not after a dodge.
        if(!foeAt||!stage.reeling?.get(foeAt.key))continue
        fx.bang(spot,color)
        strikeMark(foeAt,{knock:{push:.05,pop:0,tilt:.07,...o.knock},dir:[o.dx??1,0],b:{plain:true}},spot,facing,stage)
        continue
      }
      const options={...pieces,face:o.face===null?undefined:facing+PI+(o.face||0)}
      if(name==='lance')options.line=(o.line?V(o.line[0]*c-o.line[2]*q,o.line[1],-o.line[0]*q-o.line[2]*c):blade.end.clone().sub(blade.start)).normalize()
      if(o.away){options.fly=V(-q*o.away,o.lift||0,-c*o.away)}
      if(name==='beam'&&o.dir&&o.at)options.dir=(({x,y,z})=>[x,y,z])(contactPoint.clone().sub(spot).normalize())
      else if(name==='beam'&&o.dir)options.dir=[o.dir[0]*c-o.dir[2]*q,o.dir[1],-o.dir[0]*q-o.dir[2]*c]
      if(o.ride)options.hub=hero.root.position
      if(o.to)options.goal=contactPoint.clone().add(fly.set(o.to[0]*c-o.to[2]*q,o.to[1],-o.to[0]*q-o.to[2]*c))
      if(name==='scatter'){
        const m=motifs[clip.style]||{}
        if(o.along)options.along=fly.set(o.along[0]*c-o.along[2]*q,o.along[1],-o.along[0]*q-o.along[2]*c).clone()
        stagefx.scatter(spot,o.color??m.color??color,{shape:m.shape,second:m.second,size:m.size,fall:m.fall,...options})
      }else{
        if((name==='ring'||name==='sigil')&&o.face===undefined)options.face=undefined
        if(!motion.checked&&name==='rush')continue
        stagefx.play(name,spot,color,options)
      }
    }
  }
  // Resolve in the current actor roster, never from the selected enemy index
  // or from the attack VFX point. localToWorld includes the cinematic mark,
  // actor scale, recoil and elevation (including for non-humanoid enemies).
  const headScale=V(),footAt=V()
  function damageCenter(id,out,crown){
    const a=actors.get(id)
    if(!a||a.gone||!a.root.visible||!a.root.parent)return null
    // A rig exposing a true head marker follows the animated head. The
    // authored height is the corresponding crown for procedural creatures.
    if(typeof a.eyes==='function'||a.face?.isObject3D){
      // Some imported rigs put their face origin at the mesh's feet. Use the
      // actual eye/face coordinate shared with their authored camera shot.
      if(typeof a.eyes==='function')a.eyes(out)
      else a.face.localToWorld(out.set(0,163,3))
      out.y+=.19*a.root.getWorldScale(headScale).y
    }else a.root.localToWorld(out.set(0,a.height+.07,0))
    // Follow the real framed actor, not the screen centre: the middle of
    // its current silhouette comes from its animated crown and world-space foot.
    crown?.copy(out)
    return out.lerp(a.root.getWorldPosition(footAt),.46)
  }
  let lastView
  function update(t,dt,speed=1){
    // Do not overwrite the last *displayed* hand/arm pose with frame zero while
    // an optional cut is being fetched. A failed cut starts its normal blend here.
    if(clip.waitAtPose&&clip.loadingFilm&&lastView)return lastView
    // Present the reward first. An immediate Continue uses close() as usual.
    if(rewardFrames&&!--rewardFrames)retireRewardModels()
    let delta=clip.loadingFilm?0:dt*speed
    const staged=clip.kind==='strike'&&clip.stage||null
    const film=clip.paidFilm?clip.film:staged?.routine.burial||staged?.routine.thinWing
    if(staged&&motion.checked)delta*=tempo(clip,age)
    // Shield impacts must not pause a continuous shot.
    if(film)freeze=0
    if(freeze>0){
      const pause=min(delta,freeze)
      freeze-=pause
      delta-=.924*pause
    }
    // At normal speed show the exact contact pose even on a slow frame.
    // Time already spent after contact counts towards hit stop.
    const impacts=clip.impacts||clip.hits
    const nextImpact=impacts?.[clip.cursor]
    // An automatic turn may contain separate cards on different waves. Start
    // the approach after the outgoing card and keep the defensive wait until
    // the recipient has reached its mark. Never replay a paid action.
    if(arrivals.size&&nextImpact)showArrival(nextImpact.target)
    const wait=entry?max(0,entry.span-entry.time):0
    const contactAt=clip.kind==='strike'&&!clip.magic||clip.kind==='assist'||clip.kind==='enemy'?nextImpact?.at:0
    const step=entry&&nextImpact?min(delta,max(0,nextImpact.at-age)+max(0,delta-wait)):delta
    const overrun=!film&&speed<=1&&contactAt>age?max(0,age+step-contactAt):0
    if(overrun)delta-=overrun
    advanceEntry(delta)
    clock+=delta;age=overrun?contactAt:age+step
    // Repeated 1/30 s updates can land a fraction of a nanosecond short of the hit.
    if(contactAt>age&&contactAt-age<1e-9)age=contactAt
    if(film&&clip.span-age<1e-9)age=clip.span
    const k=clip.kind,span=clip.span,q=clamp(age/span)
    if(k==='cooling')ui.cooling?.(lerp(clip.thermal.from,clip.thermal.to,q))
    const portrait=k==='portrait',isMe=clip.source==='player'||!!clip.assistant,attack=k==='strike',enemy=k==='enemy'
    const contract=contractId(clip.id)
    const morph=aspect(),summon=morph||summonedBy(clip.id)||contractId(s().battle?.summon?.id)
    const magic=clip.magic,evade=attack&&clip.id?.includes('retreat')
    const ending=k==='end'?clip.outcome:outcome
    const endQ=k==='end'?fade(q,.01,.974):1
    const win=ending==='win'?endQ:0,fall=ending==='lose'?endQ:0
    const intro=k==='intro'?1-fade(q,.18,1):0
    // The guest switches off a selected mirror even on her untargeted opener.
    if((!locked||clip.ally)&&s().battle)selected=s().battle.enemyIndex
    // Keep the physical strike path and frame the actual cinematic recipient.
    // A completed card owns this actor even after its health has reached zero.
    const filmTarget=clip.film&&(nextImpact?.target||impacts?.at(-1)?.target)
    const targetId=filmTarget||clip.groundTarget||clip.hits?.[0]?.target||clip.hopMark||clip.target
    const foe=actors.get(targetId)||actors.get(s().battle?.enemies?.[selected]?.instanceId)||actors.values().next().value
    if(clip.film)clip.film.frame(foe)
    const cover=clip.assistant==='juzo'&&foe,ally=clip.ally&&foe&&guide?.ready
    const source=actors.get(clip.source)
    const firstAt=clip.impact||.41,lastAt=clip.last||.42
    const strike=attack&&!magic,spin=strike&&clip.spin
    const thrust=clip.form===4,finish=clip.form===5,impactX=thrust?0:-.043
    const arc=strike&&!finish?arcAt(clip,age):null
    const motionPose=arc?gesture(clip,age):null
    const feet=strike||staged?steps(clip,age,motionPose,trip.actor?null:hero):null
    if(arc)arc.aim=clamp(((foe?.height||1.84)*(foe?.root.scale.x||1)*.609+(foe?.hoverY||0)-1.125-feet.lift)*.83,-.89,foe?.airborne ? .55 : .21)
    if(motionPose)Object.assign(motionPose,{aim:arc.aim,x:arc.x,y:arc.y,reach:arc.reach})
    const t0=age-firstAt,t1=age-lastAt
    // Alternate the swing on each beat of a flurry, in sync with the hit timestamps.
    const beat=enemy&&(source?.style||source?.motion)?min(max(0,t0),max(0,lastAt-firstAt))/(clip.cadence||.206):0
    const wind=(feet?.wind??(portrait&&isMe?.29*sin(PI*q):0))*(clip.ranged?.19:1)
    const ownDraw=!!clip.stage?.go.sheath
    const stanceCast=attack&&magic&&!ownDraw&&/katana_(sheathe|isshin|zanshin)/.test(clip.id)
    const drawCut=strike&&!ownDraw&&clip.move==='draw'&&clip.family==='katana'
    const gather=drawCut?flourish(age,0,firstAt*.284,firstAt-.143,firstAt-.023):0
    let retained=0
    if(latched){
      if(attack||enemy||portrait||retreat||ending){
        const u=retreat?.379-retreat:age
        retained=1-fade(u,0,retreat?.241:.153)
        if(!retained)latched=false
      }else retained=1
    }
    const bowStep=clip.hopTo?clamp((q-.08)/.72):0
    const bowAir=bowStep>0&&bowStep<1?4*bowStep*(1-bowStep):0
    const exitStep=k==='turn-home'?clamp((q-.04)/.88):0
    const hop=max(feet?.air||0,bowAir),pivot=feet?.pivot||max(retained,gather,stanceCast?flourish(q,0,.41,.66,1):0)
    if(clip.hopTo){
      anchor.lerpVectors(clip.hopFrom,clip.hopTo,fade(bowStep,0,1))
      // Already at maximum range: still make a visible retreat and absorb it on landing;
      // repeatedly cycling weapons must not walk the player off the far edge of the arena.
      const recoil=16*bowStep*bowStep*(1-bowStep)*(1-bowStep)
      anchor.addScaledVector(dir.subVectors(clip.hopPeak,clip.hopTo),recoil)
      stance=0
    }else if(k==='turn-home'){
      groundSample(clip.path,fade(exitStep,0,1),anchor);stance=0
    }else if(clip.ground){
      const u=clip.contactAt==null?fade(age,...clip.groundAt):age<clip.contactAt?
        clip.ground.entry*fade(age,clip.groundAt[0],clip.contactAt):clip.ground.entry+(1-clip.ground.entry)*fade(age,clip.contactAt,clip.groundAt[1])
      groundSample(clip.ground,u,anchor)
      stance=.32*min(1,anchor.distanceTo(basePoint)*1.5)
    }else if(retreat){
      retreat=max(0,retreat-delta)
      const u=1-retreat/.379
      anchor.lerpVectors(start,planted||basePoint,fade(u,0,1))
      stance=.32*(1-fade(u,0,1))
    }else if(strike){
      if(clip.through)thunderStep(anchor,start,clip.through,age,feet.forward)
      else if(clip.approachPath)groundSample(clip.approachPath,feet.forward,anchor)
      else anchor.lerpVectors(start,landing,feet.forward)
      stance=.32*min(1,anchor.distanceTo(basePoint)*1.5)
    }
    const spring=retreat?sin(PI*retreat/.379):0
    const charge=lerp(stance,1,arc?feet.forward*max(arc.weight,feet.sink)*(clip.ranged?.211:1):0)
    const sheath=finish?drawLength(age):gather?.073+.927*fade(age,firstAt-.147,firstAt-.045):ownDraw&&feet?.pivot?feet.drawn:stanceCast||retained?1-pivot:null
    const slash=clip.ranged?0:arc?.reach||0
    const follow=arc?flourish(t1,-.021,.11,.148,span-lastAt):0
    const cast=attack&&magic&&!staged?flourish(q,0,.32,.58,1):0
    const evadeHit=enemy&&clip.hits.some(h=>['dodge','miss','evade'].includes(h.type))
    const dodge=evade?flourish(q,.382,.642,.69,1):evadeHit?flourish(q,.153,.41,.611,1):0
    const lunge=enemy?flourish(age,.201,.497,lastAt+.071,span):0
    const prep=k==='warning'?flourish(q,0,.33,.74,1):enemy?flourish(age,.01,.263,.297,.52):0
    const ward=clip.move==='guard'||clip.move==='ward'||/ward|veil|isshin|sheathe/.test(clip.id)
    const guard=enemy&&(clip.hits||[]).some(h=>h.shield>0||h.type==='parry')||attack&&ward&&magic&&!staged?flourish(q,.18,.37,.74,1):0
    const drift=motion.checked?1:0,model=hero.root,r=camera.aspect
    const narrow=1-fade(r,.48,1.31),mobile=r<.94
    const rising=k==='rise'&&source
    const riseCut=rising&&source.post&&motion.checked&&!ally
    const landingCut=clip.rupture&&motion.checked&&!ally&&source
    const cutIn=portrait&&motion.checked
    // The equipped fifth form draws before the three cuts and closes after them.
    const drawTimes=feet?.strikeDraw
    const detail=finish&&motion.checked&&age>=closing.turn&&age<(drawTimes?.[1]??closing.wide)
    if(finish&&!!clip.detail!==detail){clip.detail=detail;ui.insert?.(detail)}
    const solo=detail||cutIn&&isMe
    for(const a of actors.values()){
      const hide=solo||ally&&a.image||clip.film&&a!==foe
      if(hide&&a.root.visible){a.hiddenForCut=true;a.root.visible=a.shadow.visible=false}
      if(!hide&&a.hiddenForCut){a.hiddenForCut=false;a.root.visible=a.shadow.visible=!a.gone}
    }
    const wide=clip.preview||hero.flourishTime>=0||shoulder||staged||ally||cover||morph||contract||thrust||finish||retained||stanceCast||drawCut||strike&&(clip.special||spin||clip.dive)&&motion.checked
    const pov=!ending&&!cutIn&&!wide&&!landingCut&&!riseCut
    hero.firstPerson(pov)
    if(motionPose)motionPose.eyeView=pov
    const mark=clip.hopTo?foe?.root.position:foe?.home
    const dx=(mark?.x??home)-home
    const facing=clip.through?thunderFacing(clip.through,age):Math.atan2(anchor.x-(mark?.x??home),anchor.z-(mark?.z??-1.35))
    // The planted leg drives the last part of the lunge even at melee range.
    const reach=feet?.brace||0
    const load=staged?0:(thrust?.84:clip.pierce?.48:drawCut?.414:clip.heavy?.237:clip.near?.107:.177)*wind+
      .38*dodge+(feet?.slip||0)-(clip.pierce?.149:clip.heavy?.077:.043)*reach
    const sidestep=(clip.ground?0:feet?.side||0)*(hero.sideStep??trip.actor?.sideStep??1)
    model.position.copy(anchor)
    // A caster keeps an arm's length from the mark, wherever the last card left her.
    const ahead=clip.ground?0:staged&&clip.ranged&&mark?min(feet?.ahead||0,max(0,abs(mark.z-model.position.z)-1.15)):feet?.ahead||0
    model.position.x+=sin(facing)*(load-ahead)-(finish||retained?.154*pivot:0)+cos(facing)*sidestep
    model.position.z+=cos(facing)*(load-ahead)-sin(facing)*sidestep
    // Both fighters shiver while a heavy contact is held.
    const shiver=freeze>.02&&drift?min(.02,freeze*.16)*sin(t*151):0
    model.position.x+=.45*shiver
    // The through-cut already owns a continuous ground route. Do not add
    // the authored local horizontal root again, beside a nearby second foe.
    // Bone/weapon poses and the full vertical motion/impact clock are intact.
    if(clip.through){model.position.x=anchor.x;model.position.z=anchor.z}
    const exit=k==='turn-home'?retreatStance(clip.retreatTrack,fade(exitStep,0,1),model.position):null
    model.position.y=(feet?.lift||0)+.091*dodge+.116*spring+.36*bowAir+(exit?.lift||0)
    model.rotation.y=lerp(PI+facing+(pov?0:.194*(1-charge)),.438,finish||retained?pivot:0)+(feet?.turn||0)
    if(exit)model.rotation.y=exit.yaw
    if(cutIn&&isMe)model.rotation.y=.905
    if(ending)model.rotation.y=.604-.166*retained
    // Rotate into the new target from the last visible direction, without
    // changing the tested path or any later strike/contact/turn-home pose.
    if(poseBlend){
      if(poseBlend.clip!==clip||age>=poseBlend.span||exit||cutIn||ending)clearPoseBlend()
      else{
        const raw=model.rotation.y,last=poseBlend.last
        poseBlend.last=last+Math.atan2(sin(raw-last),cos(raw-last))
        model.rotation.y=lerp(poseBlend.yaw,poseBlend.last,fade(age,0,poseBlend.span))
      }
    }
    model.visible=(!summon||!!contract)&&!landingCut&&!riseCut&&!ally
    shadow.visible=!landingCut&&!riseCut&&!ally
    if(clip.film)model.visible=shadow.visible=false
    let vine=null
    if(echo){
      echo.root.visible=(!!contract||!!summon&&!pov)&&!landingCut&&!riseCut&&!ally
      if(contract){
        echo.root.position.set(home-1.08,.08,.43)
        echo.root.rotation.y=portrait?.67:2.29
        const garden=attack&&echo.id==='lord_6'
        echo.pose(clock,portrait?.46:flourish(q,0,.28,.34,.53),attack?flourish(q,.28,.56,.69,1):0,0,0,0,attack&&!summon?fade(q,.6,1):0,
          garden?clip.id:'',0,null,0,0,1,null,garden?q:null)
      }else if(summon){
        echo.root.position.copy(model.position)
        if(echo.style?.flying)echo.root.position.y+=.174+.047*sin(clock*2.7)
        echo.root.rotation.y=model.rotation.y
        const strike=attack?flourish(age,.207,firstAt-.045,lastAt+.049,span):0
        if(strike&&foe&&!morph&&!echo.style?.ranged){
          const reach=echo.root.position.distanceTo(foe.home)
          echo.root.position.lerp(foe.home,strike*max(0,1-(foe.lordScale?2.14:1.25)/max(.01,reach)))
        }
        const garden=echo.id==='lord_6'
        const closeup=garden&&portrait&&morph
        const whip=closeup||garden&&attack&&clip.family==='whip'&&clip.track
        const single=whip&&clip.id==='aspect_6_18'&&firstAt===lastAt
        if(closeup&&cutIn)echo.root.rotation.y=.49
        const take=whip?'Kata_'+clip.id+(single?'_single':''):clip.id||''
        const t=closeup?.119*sin(PI*q):whip?age:clock
        const follow=echo.pose(t,attack?flourish(q,0,.24,.32,.57):0,strike,0,fall,0,0,
          take,0,null,0,0,1,null,garden&&attack&&!whip?q:null)
        if(follow&&echo.root.visible)vine={gardenVine:follow,reach:arc?.reach,weight:arc?.weight}
      }
    }
    let highestLift=0
    for(const a of actors.values()){
      if(!a.root.visible)continue
      const dx=model.position.x-a.home.x,dz=model.position.z-a.home.z
      const moving=source===a&&enemy
      const falling=k==='vanish'&&clip.falls.includes(a.key)
      const dropping=a===source&&k==='break'
      const m=a.frame=a.stage>=2&&!(a===source&&clip.rupture)?
        a.post?.sample(clock,a.stage,source===a?clip:null,age,a.condition==='dying'):null
      if(m)m.sealed=a.sealed
      const strike=a.motion?.sample(moving?clip:null,age,a.stage,model.position)
      const charging=a.stage===2&&a.sealed&&!a.warning&&!a.windup&&a.id!=='raid_tidemaw'&&a.id!=='secret_8_3'
      const brace=charging?(a===source&&k==='warning'?fade(q,.06,.417):1):0
      const stagger=a.down?fade(clock-a.fallAt,0,.41):dropping?fade(q,.02,.57):0
      a.kneel=max(brace,stagger,m?.low||0,1-fade(clock-a.riseAt,0,.344),falling?fade(q,.015,.389):0)
      if(falling)a.airborne=false
      if(a.airborne)a.kneel=0
      const makoto=a.id==='secret_8_3'
      const beast=a.id==='lord_0'||!!a.approach||!!a.windup||a.id==='raid_tidemaw'
      const rush=makoto&&moving&&clip.reach?flourish(age,firstAt*.38,firstAt,lastAt+.09,span):moving&&a.approach?a.approach(clip,age):beast&&moving?clip.stationary||clip.reach===0||clip.move==='Guard'||clip.move==='Sunder'?0:flourish(age,firstAt*.48,firstAt,lastAt+.064,span):
        moving&&!(a.style?.ranged??spell.test(a.id))?(m?.rush??lunge):0
      const reach=makoto&&moving&&clip.reach?clip.reach+(pov&&clip.move==='Plunge'?.61:0):a.approach?a.reach:a.id==='raid_tidemaw'?clip.reach||4.23:a.windup?(clip.reach||0)*a.lordScale:beast?4.23:a.lordScale?3.09:(pov?1.256:1.028)+(a.style?.heavy ? .206:0)
      const advance=rush*max(0,1-reach/max(.001,Math.hypot(dx,dz)))
      a.root.position.copy(a.home)
      a.root.position.x+=dx*advance
      a.root.position.z+=dz*advance
      if(a.style?.flying){
        a.root.position.y=(1-a.kneel)*(.13+.061*sin(clock*2.8+a.home.x)+(moving ? .26*prep-.094*lunge:0))
        a.root.rotation.z=moving ? .178*prep-.121*lunge:0
      }else if(a.style)a.root.rotation.z=0
      if(m){
        const scale=a.root.scale.x,turn=Math.atan2(dx,dz),weight=scale*(1-a.kneel)
        const shift=m.shift,back=m.retreat
        a.root.position.x+=weight*(shift*cos(turn)-back*sin(turn))
        a.root.position.z-=weight*(shift*sin(turn)+back*cos(turn))
        if(m.dying&&a.style?.flying)a.root.position.y*=.21
        a.root.position.y+=m.jump*scale
        if(rising===a&&!clip.spent&&q>(m.dying?.43:.51)){
          clip.spent=true
          point.copy(a.home);point.y=.057
          if(m.dying){
            fx.bang(point,0x98afbf,false,'floor')
          }else{
            fx.shock(point,red,true)
            point.y=.94*scale;fx.bang(point,0xff803b,true)
            shake=.025
          }
        }
      }else if(moving&&a.style&&!beast&&!(makoto&&clip.reach)){
        const lean=(a.style.heavy ? .065:.214)*(prep-lunge)*(clip.id?.endsWith('_pursuit')?-1:1)
        a.root.position.x+=lean
        a.root.position.z-=prep*(a.style.heavy ? .166:.086)+sin(beat*PI)**2*.119
      }
      // Keep the model above its ground shadow until the same target lands in combat.
      const contact=staged?.driven?.get(a.key),u=contact==null?-1:age-contact
      const down=u>0?.36*fade(u,0,.09)*(1-fade(u,.34,.7)):0
      const lift=a.airborne?((lord ? .78 : 1.12)+drift*.043*sin(clock*4.3))*(1-down):0
      a.hoverY=lerp(a.hoverY||0,lift,1-Math.exp(-delta*(down?40:a.airborne?12:19)))
      a.root.position.y+=a.hoverY
      highestLift=max(highestLift,a.hoverY)
      const angle=ally&&a===foe?-.94:Math.atan2(dx,dz)
      a.root.rotation.y=beast||makoto?angle:a.lordScale?lerp(.374*angle+.23,angle,moving&&a.chant?flourish(q,0,.16,.73,1):rush):angle-.132*intro+(lord?-.087:0)
      if(m)a.root.rotation.y+=m.turn
      // She turns after a target that has gone past her, and not before the blow is over.
      if(!strike&&!m){
        const want=a.root.rotation.y,gap=Math.atan2(sin(want-(a.yaw??want)),cos(want-(a.yaw??want)))
        a.yaw=Math.abs(gap)<.02||!motion.checked||!(staged||a.turning)?want:a.yaw+gap*(1-Math.exp(-delta*(staged&&clock-(a.struckAt??-9)<.26?.8:8)))
        a.turning=a.yaw!==want;a.root.rotation.y=a.yaw
      }
      if(strike){
        a.root.rotation.y=lerp(a.root.rotation.y,angle,strike.aim)+strike.turn
        a.root.position.y+=strike.jump*a.root.scale.x
        if(strike.landed&&!clip.landed){
          clip.landed=true
          point.copy(a.home);point.y=.05
          fx.shock(point,a.energy,true);shake=max(shake,.034*drift)
          audio.effect('sweep')
        }
      }
      if(a.entryQ!=null){
        stageArrival(a,home)
        a.shadow.visible=!a.hiddenForCut&&a.entryQ>.08
      }
      a.shadow.position.copy(a.root.position);a.shadow.position.y=.009
    }
    // A struck body goes with the blow and comes back. Giants only shudder.
    for(const a of actors.values()){
      const j=a.jolt
      if(!j||!a.root.visible)continue
      const u=clock-j.at
      if(u>j.span){a.jolt=null;a.root.rotation.x=a.root.rotation.z=0;continue}
      const w=u<.06?u/.06:1-fade(u,.06+j.hold,j.span),size=a.lordScale?.35:1
      // A second blow takes the body over from wherever the first one had carried it.
      const kept=max(0,1-u/.06)
      j.ox=j.x*w+j.wasX*kept;j.oz=j.z*w+j.wasZ*kept
      a.root.position.x+=(j.ox+shiver)*size;a.root.position.z+=j.oz*size
      // Nobody is pushed through the floor, and a blow alone doesn't end a float.
      const y=a.root.position.y,least=a.airborne?Math.min(a.hoverY,lord?.45:.64):0
      a.root.position.y=max(min(y,least),y+(a.airborne?j.pop*(j.pop>0?2.4:1)*sin(PI*clamp(u/j.span)):j.pop*w*size))
      const c=cos(a.root.rotation.y),q=sin(a.root.rotation.y),lean=w*size*(1-(a.kneel||0))
      a.root.rotation.x=-lean*.7*j.tilt*(j.x*q+j.z*c)/max(.001,j.push);a.root.rotation.z=lean*.7*j.tilt*(j.x*c-j.z*q)/max(.001,j.push)+lean*j.bank
    }
    // Aim a melee swing at the front leg (or the shell), a projectile at the chest.
    contactPoint.copy(foe?.root.position||model.position)
    const giant=foe?.lordScale
    if(giant){
      const close=strike&&!clip.ranged,angle=facing
      const surface=foe.surface??(foe.id==='lord_0'?2.48:foe.sealed?(close?1.83:2.49):close?.84:.56)
      contactPoint.x+=sin(angle)*surface;contactPoint.z+=cos(angle)*surface
      contactPoint.y+=close?1.32+model.position.y:foe.height*giant*(staged?.44:.618)
    }else contactPoint.y+=(foe?.height||1.84)*(foe?.root.scale.x||1)*.618
    if(cover)postGunner?.assist(hero,foe.home,age)
    else if(ally)guide.assist(hero,foe.home,contactPoint.y,clip,age,clock)
    let pending
    if(clip.gains?.length&&age>=firstAt&&!clip.applied){
      clip.applied=true
      for(const {key,id,n} of clip.gains)boost(key,id,n)
    }
    if(clip.hits){
      if(clip.release&&source?.sealed&&age>=(source.chant?.12:firstAt-(source.id==='raid_tidemaw'?.49:source.windup?.48:.22))){
        source.sealed=false;source.releaseAt=clock
        if(source.kneel)source.riseAt=clock
      }
      if(arc||k==='assist'){
        const next=impacts[clip.cursor]
        if(next&&age>=next.at-(clip.stage?.quiver?.find(m=>m.hit===next.step)?.travel||clip.travel||.119)&&clip.swish!==next.step){
          clip.swish=next.step;audio.effect(clip.ranged?'release':clip.heavy?'sweep':'swish')
        }
      }
      while(!entry&&clip.cursor<impacts.length&&impacts[clip.cursor].at<=age){
        // Never display a contact before its recipient has actually arrived.
        // Keep this defensive guard even for older or scripted event streams.
        if(arrivals.has(impacts[clip.cursor].target))break
        const h=impacts[clip.cursor++]
        const a=actors.get(h.target)
        const friendly=h.target==='player'||!a
        const heal=h.type==='heal',miss=h.type==='miss'||h.type==='dodge'||h.type==='evade'
        const parry=h.type==='parry'
        if(a&&h.launch)a.airborne=true
        if(a&&h.slam){a.airborne=false;a.hoverY=0;if(!staged)fx.shock(a.home,gold,true)}
        const blocked=a&&h.violet>0
        const heavy=clip.special||h.critical||thrust||clip.heavy||finish&&h.step===2
        const color=h.shadow?violet:h.refund?blue:blocked?violet:heal?0x69ffbb:miss?0xffffff:parry||h.shield&&!h.hp?blue:enemy?source?.energy||red:finish?0x9eeeff:clip.tint||gold
        const obj=friendly?model:a.root
        if(a?.lordScale&&a===foe)point.copy(contactPoint)
        else {
          point.copy(obj.position)
          point.y+=friendly?(pov?1.216:1.084):a.height*.618*a.root.scale.x
          point.z+=friendly?(pov?-1.13:-.11):impactDepth(h)
        }
        point.x+=friendly?(pov?.109:.037):finish?[-.34,.29,.04][h.step]||0:impactX
        if(clip.film&&a?.root.parent===clip.film.mark)point.applyMatrix4(clip.film.mark.matrixWorld)
        if(blocked){
          a.blockAt=clock;shake=.016;freeze=.037
          if(a.frame&&!h.hp)a.post.hit(clock,.38)
          a.integrity*=h.violetLeft/(h.violetLeft+h.violet)
          if(!h.violetLeft){
            a.sealed=false;a.releaseAt=clock;a.down=1
            a.fallAt=a.kneel>.9?-10:clock
            fx.flourish(point,'mirror',violet,1,false)
            fx.shock(point,violet,true)
            shake=.052;freeze=.081
          }
        }
        const beat=staged&&!friendly&&!h.shadow&&!h.refund?staged.marks.find(m=>m.hit===h.step):null
        if(beat&&!h.follow&&(miss||h.type==='damage'))(staged.reeling??=new Map()).set(a.key,!miss&&(h.hp>0||h.shield>0||h.violet>0||h.overkill))
        // Start the dip on the delivered hit only. A real slam already grounded this
        // actor above; misses, healing, zero effect and follow-up echoes cannot drive it.
        if(beat&&!h.follow&&h.type==='damage'&&(h.hp>0||h.shield>0||h.violet>0||h.overkill)){
          if(beat.drives&&a.airborne)(staged.driven??=new Map()).set(a.key,age)
          staged.landed=[...staged.landed||[],{key:a.key,hit:beat.hit}]
          strikeMark(a,beat,point,facing,staged)
        }
        if(h.shield>0)boost(h.target,'shield',h.shield,true)
        if(miss&&buffs[h.target]?.evasion)boost(h.target,'evasion',1,true)
        if(k==='status'&&buffs[h.target]?.[h.skillId])boost(h.target,h.skillId,h.hp,true)
        if(h.shadow||h.refund){
          point.y+=.29
          if(!clip.film||h.refund||staged?.routine.thinWing)fx.flourish(point,'mirror',color,-1,true,h.angle,.8)
        }else if(!miss&&!(clip.film&&(staged?.routine.film||staged?.routine.thinWing))){
          fx.bang(point,beat?.b.tint??color,heavy,heal?'floor':parry||h.shield?'ward':false)
          if(!parry&&!heal&&!clip.pierce&&!finish&&k!=='status'&&!blocked&&!beat){
            const draw=!clip.ranged&&!(enemy&&(source?.style?.ranged??spell.test(source?.id)))&&!!h.hp
            const scale=enemy?1:pov?.93:clip.ultimate?1.86:clip.heavy||clip.counter?1.56:clip.family==='daggers'?1.084:1.312
            fx.flourish(point,enemy?source?.style?.key||source?.id:clip.id,color,enemy?-1:1,draw,h.angle,scale)
          }
          if((h.hp||h.violet)&&(clip.heavy||clip.ultimate||clip.dive||clip.counter||enemy&&source?.style?.heavy)){
            const tone=clip.hot?0xff933d:color
            if(clip.heavy&&!beat&&arc?.slope<-.59&&!blocked)clip.slam={at:h.at,color:tone}
            else if(!beat)fx.shock(point,tone,clip.ultimate)
          }
        }
        if(!heal&&!miss&&(h.hp||h.overkill)){
          if(friendly)readyAt=clock+.32
          else{
            a.recoil=clock+.311
            if(a.frame)a.post.hit(clock,heavy?1.22:1)
          }
          shake=beat?.b.shake??(heavy?.034:.014)
          freeze=beat?.b.stop??(clip.heavy?.104:heavy?.078:finish?.027:clip.family==='daggers'?.024:.041)
        }
        if(enemy&&source?.id==='secret_8_3'&&h.hp&&h.at===lastAt&&(clip.move==='Eclipse'||clip.move==='Plunge')){
          const final=clip.move==='Eclipse'
          fx.shock(point,final?gold:source.energy,true)
          if(final&&drift)stagefx.scatter(point,0x392851,{shape:'feather',second:0xbdaaff,n:19,speed:4.1,size:.14,swirl:1.4,rise:.64,fall:1.8,life:1.26})
          shake=max(shake,.048);freeze=max(freeze,.10)
        }
        if(!h.shadow&&!h.refund&&clip.move!=='Sunder'&&!clip.surge){
          const blast=clip.move==='Crossfire'&&h.at>firstAt
          audio.effect(parry?'guard':miss?'swish':heal?'heal':blast?'collapse':blocked?h.violetLeft?'deflect':'rift':finish?'rift':heavy?'critical':h.shield?'guard':'hit')
        }
        pending??=[]
        if(clip.channel&&h.hit&&!h.shadow&&!h.refund&&!h.follow)ui.channel?.(clip.channel,h.hit)
        pending.push([h,point.clone()])
      }
      if(enemy&&clip.move==='Inversion'&&!clip.cracked&&age>=firstAt){
        clip.cracked=true
        point.copy(model.position);point.y=.068;point.z-=pov?1.13:.11
        fx.shock(point,source.energy,true);fx.bang(point,gold,true,'floor')
        audio.effect('rift');shake=.064;freeze=.132
      }
      if(enemy&&clip.surge&&!clip.cracked&&age>=firstAt){
        clip.cracked=true
        audio.effect('collapse')
        point.copy(model.position);point.y=.1
        fx.bang(point,source.energy,true,'floor')
        shake=.059;freeze=.106
      }
      if(enemy&&clip.move==='Sunder'&&!clip.cracked&&age>=firstAt){
        clip.cracked=true
        trip.map?.curtain?.court?.strike()
        audio.effect('collapse')
        point.set(home,.06,.15)
        fx.shock(point,gold,true);fx.bang(point,source.energy,true,'floor')
        shake=.065;freeze=.118
      }
      if(!clip.spent&&age>=firstAt-.121){
        clip.spent=true
        if(magic&&clip.id!=='potion'||enemy&&!clip.hits.length){
          point.copy(source?.root.position||model.position);point.y+=.962*(source?.lordScale||1)
          if(!enemy&&pov){point.z-=1.175;point.y+=.217}
          const color=enemy?source?.energy||red:clip.transfer||clip.tint||blue
          fx.bang(point,color,true,ward?'ward':'floor')
          if(clip.transfer||clip.awakening){
            fx.shock(point,color,false)
            fx.flourish(point,clip.id,color,1,true,.78)
            fx.flourish(point,clip.id,clip.awakening?gold:clip.tint,-1,true,-.78)
          }else fx.flourish(point,enemy?source?.style?.key||source?.id:clip.id,color,1,false)
          audio.effect(clip.awakening?'seal':clip.transfer?'sheathe':'heal')
        }
      }
    }
    // Move only the garden lash to the spark location. A second beat may land past a broken ward.
    if(vine&&attack&&foe&&clip.hits.length){
      contactPoint.x+=impactX
      if(!giant){
        const a=clip.hits[0],b=clip.hits.at(-1)
        contactPoint.z+=a.at<b.at?lerp(impactDepth(a),impactDepth(b),fade(age,a.at,b.at)):impactDepth(a)
      }
    }
    if(overrun)freeze=max(0,freeze-overrun)
    const aimAt=actors.get(s().battle?.enemies[s().battle?.enemyIndex]?.instanceId)
    selector.visible=!!(!waveHandoff&&aimAt?.root.visible&&(!locked||inCombo(s().battle)||ui.canBuffer?.())&&!cutIn&&!detail&&s().battle.enemies.filter(e=>e.hp>0).length>1)
    if(selector.visible){
      selector.position.copy(aimAt.home);selector.position.y=.037
      selector.scale.setScalar(max(.416,aimAt.shade*1.22))
      selector.rotation.z=clock*.5
      aura.opacity=.61+.26*cos(clock*4.1)
    }
    const recoil=clamp((readyAt-clock)/.32)
    if(!exit)model.position.z+=.146*recoil
    const ready=attack&&age>=firstAt?clip.ready:poise
    const hold=ready?min(1,stance/.32)*(1-(arc?.weight??max(cast,pivot)))*(1-win-fall):0
    const drive=clamp(slash+.87*wind+.8*cast+.3*intro+.56*charge)
    const pose={family:blade.family,motionPose,ward,wind,swing:slash,follow,guard,rise:hop,dodge,hit:recoil,fall,win,cast,draw:intro,hop,charge,eyeView:pov,narrow,multi:actors.size>1,arc,sheath,feet:spring||stanceCast||retained||gather?{...feet,spring,pivot}:feet,thrust,ready,hold}
    if(!hero.guest&&!trip.actor)pose.kata={clip:strike||staged?clip:null,age,key:clip,distance:start.distanceTo(landing),crouch:stanceCast&&/isshin/.test(clip.id)}
    if(clones.size&&!clip.sync)party.draw(clock,age,clip,home,solo||!model.visible,pov,pose,staged&&contactPoint)
    if(trip.actor)pose.castAction=attack&&clip.source==='player'?{id:clip.artId||clip.id,move:clip.move,magic,age,span,hits:clip.hits,lands:clip.lands}:null
    // Brief planted back/side steps, still in the family's guard. No high
    // leap or label. The checked route owns all horizontal root travel.
    if(exit){pose.retreatFeet=exit.boots;pose.retreatWeight=exit.weight;pose.retreatBend=exit.bend;pose.guard=.21*exit.weight}
    hero.combat(clock,pose)
    if(trip.actor?.combat){
      if(locked||!trip.actor.previewGesture?.(clock,dt))trip.actor.combat(clock,pose,blade,contactPoint,k==='veil'?0:k==='intro'?q:1)
    }else blade.pose(clock,drive,fall,sheath,pivot,vine||motionPose,contactPoint,pose.trick,pose.offTrick,staged&&lashing(clip,age))
    if(staged)playStage(staged,facing)
    if(clip.preview){
      model.rotation.y=PI+facing
      model.position.copy(foe?.home||contactPoint).setY(0)
      model.translateZ(-clip.preview.mark)
    }else trip.actor?.drawCast?.(clock,pose)
    if(clones.size&&clip.sync)party.draw(clock,age,clip,home,solo||!model.visible,pov,pose,staged&&contactPoint)
    // Follow the head of a descending blow to the floor, after the body hit.
    if(clip.slam&&(blade.end.y<.41||age>clip.slam.at+.117)){
      point.lerpVectors(blade.start,blade.end,clip.family==='hammer'?.56:1)
      point.y=.057
      fx.shock(point,clip.slam.color,clip.ultimate)
      fx.bang(point,clip.slam.color)
      shake=.037
      clip.slam=null
    }
    if(finish&&age>(drawTimes?.[0]??.382)&&!clip.drawing){clip.drawing=true;audio.effect('slide')}
    if(finish&&age>=(drawTimes?.[3]??closing.click)&&!clip.closed){
      clip.closed=true
      audio.effect('sheathe')
      fx.bang(blade.start,0xbbeaff,false,'click')
    }
    if(clip.pierce&&!staged&&motionPose&&motionPose.step!==clip.pierced&&motionPose.offset>=-.063){
      clip.pierced=motionPose.step
      fx.thrust(clip.form===4?weapon:clip.tint)
    }
    if(thrust&&!pov&&age>.203&&!clip.charged){
      clip.charged=true
      audio.effect('cut')
      fx.bang(blade.start,weapon,false,'click')
    }
    shadow.position.copy(model.position);shadow.position.y=.008
    for(const a of actors.values()){
      if(!a.root.visible)continue
      const dying=k==='vanish'&&clip.falls.includes(a.key)
      const acting=a===source&&(enemy||k==='warning')
      const impact=a===foe&&hero.flourishTime>=0?hero.flourishTime*30:-1
      const struck=impact<0?clamp(((a.recoil||0)-clock)/.311):
        max(0,...(hero.flourishHits||[]).map(f=>fade(impact,f-1,f+2)*fade(impact,f+11,f+2)))
      a.reel?.(bent(a))
      if(!a.frame)a.root.position.z-=struck*.194*(1-a.kneel)
      let death=dying?fade(q,.02,.981):0
      if(ending==='win')death=1
      const fracture=a===source&&clip.rupture?q:1
      const brace=a.id==='lord_6'&&acting&&k==='warning'&&a.stage===2
      const rise=rising===a&&(a.chant||a.id==='secret_8_3')
      const move=acting&&a.id==='secret_8_3'?clip.move||'Guard':acting&&a.score?(k==='warning'?a.chant||a.windup||a.warning||'Roar':clip.move):brace||rise?'Recover':acting&&clip.id||''
      if(acting&&a.chant){
        point.copy(model.position);point.y+=pov?1.216:1.084;point.z-=pov?1.13:.11
      }
      if(k==='intro'&&a.id==='raid_tidemaw')a.root.position.y-=4.23*(1-fade(q,.018,.76))
      a.pose(clock+(a.key.endsWith('1')?2.62:0),acting?prep:0,acting?lunge:0,struck,death,a.down&&a.kneel,a.entryQ==null?0:1-fade(a.entryQ,0,.24),move,acting?beat:0,
        acting&&a.chant?point:(acting||a.windup)&&a.lordScale&&!a.style?.ranged?model.position:null,a.stage,a.kneel,fracture,a.frame,brace?.128/2.35:acting||rise?q:null,a.entryQ)
      if(acting&&enemy&&a.perform?.(clip,age,fx,audio)){shake=.073;freeze=.121}
      if(acting&&a.id==='secret_8_3'&&clip.move==='Ascend'&&!clip.unfurled&&age>=19/30){
        clip.unfurled=true
        a.root.localToWorld(point.set(.15,1.69,-.17))
        if(drift)stagefx.scatter(point,0x655396,{shape:'feather',second:0xc5b7ff,n:29,speed:3.8,size:.16,swirl:1.7,rise:.56,fall:1.4,life:1.74})
        audio.effect('sweep')
      }
      if(death>.84)a.shadow.visible=false
      if(death>=1)a.root.visible=false
      else if(dying&&q>.524&&!clip.spent){
        point.copy(a.home);point.y+=.481
        fx.bang(point,a.energy,true,'floor')
        clip.spent=true
      }
    }
    const count=actors.size,mirrors=clones.size>0||!!s().battle?.enemies.some(e=>e.reflectionOf)
    fx.barrier(actors.values(),clock,source?.id==='secret_8_3'&&clip.move==='Ascend'&&q<.86?source:null)
    let slot=0
    function showAura(key,obj){
      const g=glow[key],pulse=g?clamp(1-(clock-g.start)/.79):0
      const tint=pulse?g.color:activeColor(buffs[key])
      fx.aura(slot++,obj.position,clock,obj.visible&&!cutIn&&!ending&&!detail&&tint,pulse,key==='player'&&pov)
    }
    showAura('player',model)
    for(const a of actors.values())showAura(a.key,a.root)
    const pan=sin(clock*.319)*.026*drift
    const actor=source&&enemy?source:foe
    const near=attack?charge:enemy?lunge:stance
    const punch=near*drift
    const heading=actor?.root.position
    const ranged=blade.family==='bow'||blade.family==='special'
    rangeShot=lerp(rangeShot,ranged?1:0,1-Math.exp(-dt*8.3))
    // Keep the active creature at eye level and frame both flanks in portrait.
    const width=count>2?2.34:count>1?1.97:lord?1.21:1.09
    const base=Math.max(.454,width/(3.52*r))
    let depth=0
    if(ally){
      // A side view keeps both hands clear of Yinling in either camera mode.
      const jump=clip.dive?flourish(age,0,firstAt*.35,firstAt*.72,firstAt+.08):0
      const high=drift?max(jump,highestLift*.6):1
      pos.set(home-1,1.44,4.12+2.12*high)
      target.set(home-1,1.3+.57*high,foe.home.z+.2)
      camera.fov=Math.atan(max(.389,.5/r))*360/PI
    }else if(hero.guest&&!pov&&count===1&&!giant){
      // Frame the two actors side-on, leaving the lower quarter clear for the hand.
      const high=max(model.position.y,highestLift*.6),windup=arc?flourish(age,0,firstAt*.41,firstAt*.84,firstAt+.12):0
      const spread=drift?windup*(spin?.171:.067)+.099*high:.237
      const across=drift?.63+(spin?.48:.085)*windup:1.11
      target.lerpVectors(model.position,foe.home,.49-(spin?.124*windup:0))
      target.y=.79+.58*high+.16*windup
      pos.copy(target).add(V(5.21,1.03,1.27))
      camera.fov=Math.atan(max(.361+spread,across/r))*360/PI
    }else if(pov){
      const fov=Math.atan(min(base,1.29))*360/PI
      const shift=enemy?(heading?.x-home||0)*lunge:dx*min(1,charge*3.2)
      pos.copy(model.position)
      pos.x+=.026+pan*.3-.128*dodge
      pos.z-=.058+.071*wind
      // The new backhop moves the fighter in both settings, but must not add eye-height bob
      // when camera motion is off. Keep every pre-existing (non-transfer) hop term intact.
      const cameraHop=drift?hop:(feet?.air||0)
      pos.y=1.477+.011*sin(clock*2.72)*drift+.042*cameraHop-.083*wind-.096*dodge+.033*recoil+.046*intro
      if(exit)pos.y+=exit.lift*drift
      target.set(home+shift,.781+.208*narrow+.108*intro+((actor?.height||1.76)*.655-.624)*punch,
        heading?.z??-1.35)
      if(bowHold&&!enemy&&heading){
        pos.y+=.32*bowAir*drift
        target.x=heading.x
      }
      const close=mark?1-fade(anchor.distanceTo(mark),1.25,2.63):0
      camera.fov=max(lerp(fov,86,close),fov+(15.7*charge+12.4*lunge-2.42*intro)*drift)
      if(giant){
        target.y=pos.y+(foe.eyeLevel??.32)*pos.distanceTo(heading)
        camera.fov=99+13*close+9*narrow
        if(clip.move==='Inversion'&&drift){
          const lift=flourish(age,.14,.88,1.16,1.46),slam=flourish(age,1.1,firstAt,1.68,2.29)
          pos.z+=.54*slam
          target.y+=1.09*lift-.94*slam
          target.x=lerp(target.x,pos.x,.44*slam)
          camera.fov+=8*lift+13*slam
        }
      }
    }else if(bridge){
      camera.fov=bridge.frame(pos,target,r,drift*intro,clip,drift*age,distance?.valueAsNumber)
    }else if(giant){
      // Low horizon. Keep the crown above the HUD and the player clear of the cards.
      const entry=drift*intro
      const stillBell=!drift&&enemy&&source===foe&&foe.id==='raid_bellwarden'&&clip.move==='LastBell'
      const stillTide=!drift&&enemy&&source===foe&&foe.id==='raid_tidemaw'&&clip.move==='Maelstrom'
      pos.set(home+3.18-1.76*narrow-.39*entry,.971-.31*entry,6.96+1.26*narrow-.71*entry)
      target.set(home-.84+.13*narrow,1.79+.48*narrow+.38*entry,0)
      if(foe.eyes){
        const rear=clip.surge?stillTide?0:flourish(age,.09,.96,1.58,2.34):clip.move==='Sunder'?flourish(age,0,.66,1.02,1.61):clip.move==='Inversion'?flourish(age,.14,.87,1.28,1.82):0
        pos.y+=.87;pos.z+=1.08+1.21*rear
        target.y+=.31+1.34*rear
        foe.frameArena?.(pos,target,rear,locked,drift?dt:0)
      }
      foe.frameGiant?.(pos,target,clip,stillBell?0:age,narrow,entry)
      camera.fov=61+max(0,1/r-1)*8+3*entry
      if(stillBell||stillTide){
        // The stationary attack needs room for the raised blade / tentacles.
        // Widen gently before the first hit, hold through contact, then restore
        // the ordinary view before the next action. Never widen a whole phase.
        const halfTan=stillBell?max(.98,.44/r):.65/r
        const wideFov=max(camera.fov,Math.atan(halfTan)*360/PI)
        camera.fov=lerp(camera.fov,wideFov,flourish(age,0,.64,span-.50,span))
      }
      if(hero.guest){
        // Frame the returning whip independently of the field zoom.
        pos.sub(target).multiplyScalar(1.11).add(target)
        camera.fov=max(camera.fov,Math.atan(1.08/r)*360/PI)
      }else if(distance)pos.sub(target).multiplyScalar(1+.055*(distance.valueAsNumber-1.62)).add(target)
    }else if(trip.actor&&count===1&&!lord){
      // Stay inside the ring of columns. Keep the draw and the two knife hands in profile.
      const approach=drift*clamp((basePoint.z-anchor.z)/2.8)
      pos.set(home+3.25,1.4+.41*approach,-.23+1.36*approach)
      target.set(home-.12,.86+.36*model.position.y,.37-1.44*approach)
      camera.fov=Math.atan(max(.485-.058*approach+.054*model.position.y,.724/r))*360/PI
      if(distance)camera.fov+=3*(distance.valueAsNumber-1.62)
    }else{
      // Apply the follow preference with a smaller range so both sides stay in the frame.
      const high=strike&&(clip.vault||clip.dive||clip.heavy||motionPose?.raised||clip.arcs.some(([,y])=>Math.abs(y)>1))
      const frame=!drift?1:high?flourish(age,0,firstAt-.085,lastAt+.248,span):0
      // Open the shooting side so the drawn string and the releasing
      // shoulder are legible. Leave the two-target and portrait lanes clear.
      const profile=drift&&count===1?(1-narrow)*rangeShot:0
      const side=mirrors?1.15:count===2?.062:2.748-narrow*1.481+.837*profile
      pos.set(home+side,2.346+.268*narrow-.593*profile,5.26+.93*narrow+(count===2?.648*(1-narrow):0)-.434*profile)
      if(mirrors){pos.y=3.36+.32*narrow;pos.z=5.87+.86*narrow}
      const offset=!drift?.19*narrow:0
      const spread=drift&&(spin||clip.id==='katana_thunder')?flourish(age,0,.11,lastAt+.187,span):0
      const across=(mirrors?.435:count>2?.411:count>1?.373:.339)+.069*frame+.063*spread
      target.set(home-(count===2?0:.273)+.027*narrow+offset+.162*profile,.768+.036*narrow+frame*.521+.161*profile,.064+.226*profile)
      if(mirrors)target.x=home
      if(arc&&drift&&count===1&&!thrust&&!mirrors){
        const push=(1-.82*narrow)*(.046*wind+(clip.ultimate?.124:clip.heavy?.086:.061)*reach)
        if(clip.dive)target.y+=.42*feet.lift
        else if(clip.heavy)target.y+=.177*wind
        pos.y-=.397*reach+.136*wind
        pos.sub(target).multiplyScalar(1-push).add(target)
      }
      if(distance)pos.sub(target).multiplyScalar(1+.085*(distance.valueAsNumber-1.62)).add(target)
      camera.fov=Math.atan(max(.377+frame*.058,across/r))*360/PI
    }
    if(enemy&&source?.id==='secret_8_3'&&!ally){
      // Leave room for the raised blade, then follow the last cut back down.
      const rise=clip.move==='Eclipse'?flourish(age,1.47,2,2.24,2.61):
        clip.move==='Arc'?.32*flourish(age,0,.68,.92,1.32):
        clip.move==='Aerial'?.27*flourish(age,.11,.72,1.06,1.49):0
      if(pov){
        // Follow the dive without pulling the camera behind the player's arms.
        const dive=clip.move==='Plunge'?flourish(age,1.09,1.66,2.28,2.78):0
        target.y=1.62+(.92*rise-.56*dive)*drift
        camera.fov=max(camera.fov,71+13*lunge)+12*rise
      }else{
        target.y+=rise*1.68*drift
        camera.fov+=rise*12
      }
    }
    if(!ally)target.y+=pov?(actor?.hoverY||0)*.87:highestLift*.52
    const safeActionLens=strike&&!pov&&!detail&&!cutIn&&!landingCut&&!riseCut&&!ending
    const realRearShot=!!planted&&safeActionLens
    // The first true ground transfer has not planted its mark yet, but its
    // authored camera may already follow the foe. The same can happen in a
    // conventional staged attack whose local pose moves the head (e.g. 星弓).
    // Keep the original shot unless the actual head nears its framing edge.
    // Dedicated boss, story, guest and close-up cameras retain their lens.
    const firstGroundShot=!planted&&!!clip.ground&&safeActionLens
    const ordinaryStageLens=!planted&&!!staged&&!!drift&&safeActionLens&&
      !ally&&!cover&&!bridge&&!foe?.frameArena&&!foe?.frameGiant&&!clip.preview&&!hero.guest
    const rearWideFov=camera.fov
    const exitLens=k==='turn-home'&&!pov&&!ally&&!bridge&&!giant&&!hero.guest
    if(realRearShot||firstGroundShot||ordinaryStageLens||exitLens){rearWidePos.copy(pos);rearWideTarget.copy(target)}
    if(detail){
      const macro=age>=closing.detail
      focus.lerpVectors(blade.start,blade.joint,drawTimes?.16:.5)
      if(!macro){
        hero.head.getWorldPosition(point)
        const push=fade(age,closing.turn,closing.detail)
        focus.lerp(point,.523)
        dir.set(-.612+.23*push,.125,.928).normalize()
        pos.copy(dir).multiplyScalar(max(1.964-.14*push,1.791/r))
        camera.fov=32
      }else{
        // Match cut from the lowered eyes to the brass lips. Push in across the pause.
        const push=fade(age,closing.detail,closing.wide)
        dir.set(-.391-.232*push,.114-.056*push,.871).normalize()
        const width=(mobile?.416:.584)+.62*sheath-(mobile?.112:.147)*push
        pos.copy(dir).multiplyScalar(max(.568,width/(.525*r)))
        camera.fov=29.5
      }
      pos.applyQuaternion(model.quaternion).add(focus)
      target.copy(focus)
      depth=pos.distanceTo(focus)
    }else if(cutIn){
      const who=morph||contract?echo.root:source?.root||model
      if(isMe&&!contract&&!morph){
        ;(trip.actor?.head||hero.head).getWorldPosition(focus)
        focus.y+=.068
        dir.set(.75+q*.141,.142,.801-q*.119).normalize()
      }else if(who===source?.root&&source.eyes){
        source.eyes(focus)
        const a=who.rotation.y+.42-.26*q
        dir.set(sin(a),-.12,cos(a)).multiplyScalar(4.5)
      }else if(who===source?.root&&source.lordScale){
        source.face.localToWorld(focus.set(0,163,3))
        const a=who.rotation.y-.31+.16*q
        dir.set(sin(a),-.32,cos(a)).normalize().multiplyScalar(source.lordScale)
      }else{
        focus.copy(who.position);focus.y+=1.624*who.scale.y
        dir.set((morph?.92:contract?1:-1)*(.226+.19*q),.084,.981).normalize()
      }
      const bossCut=morph||contract||!isMe
      pos.copy(focus).addScaledVector(dir,(mobile?1.34:bossCut?1.14:.948)-.114*q)
      target.copy(focus)
      target.y-=bossCut&&!mobile?.029:.111
      target.x+=mobile?.004:bossCut?.216:.142
      depth=pos.distanceTo(focus)
      camera.fov=31.47
    }else if(riseCut){
      const scale=source.root.scale.x,weak=source.condition==='dying'
      const up=1-source.kneel
      source.face.localToWorld(focus.set(0,163,3))
      const eye=(focus.y-source.root.position.y)/scale
      const side=source.post.score.lead
      const azimuth=source.root.rotation.y-(source.frame?.turn||0)+side*(weak?.51-.28*q:.27+.36*q)
      const back=max(3.27,eye*2.19,1.86/r)+(mobile?.32:.19)
      target.copy(focus).lerp(source.root.position,.30)
      target.y+=.052*scale
      dir.set(sin(azimuth)*back,weak?.83-.32*up:.42-.79*up,cos(azimuth)*back)
      // Keep the orbit inside the two colonnades, including the 3.5x lords.
      const sideX=clamp(target.x-home+dir.x*scale,-2.48,2.48)
      const run=home+sideX-target.x
      pos.set(home+sideX,target.y+dir.y*scale,target.z+Math.sqrt(max(.01,(back*scale)**2-run**2)))
      depth=pos.distanceTo(focus)
      camera.fov=36
    }else if(landingCut&&clip.move==='Ascend'){
      // Pull away from the eyes as the left wing unfurls opposite the cape.
      const spread=fade(q,.04,.448),lift=flourish(q,.23,.51,.66,1),scale=source.root.scale.x
      source.root.localToWorld(target.set(.32*spread,1.77-.41*spread+.7*lift,.06))
      const width=(.76+2.09*spread)/r
      const distance=max(3.47+3.14*spread,min(9.2,width/.315))
      dir.set(-.47+1.69*q,-.17-.48*spread,distance).multiplyScalar(scale).applyQuaternion(source.root.quaternion)
      pos.copy(target).add(dir)
      depth=pos.distanceTo(target)
      camera.fov=max(35,Math.atan(width/distance)*360/PI)
    }else if(landingCut){
      const push=fade(q,.532,.996),sink=source.kneel
      if(source.eyes)source.eyes(focus)
      else source.face.localToWorld(focus.set(0,163,3))
      // Keep the landing in frame before pushing in to the eyes; scale with the giant.
      const scale=source.root.scale.x,eye=(focus.y-source.root.position.y)/scale
      const lateral=mobile?0:.39-.17*push
      const distance=max(3.05,eye*2.18,2.54/r)
      dir.set(-.309*(1-q)+lateral,.32+.132*sink-.128*push,distance-(mobile?.39:.66)*push)
      pos.copy(focus).add(dir.multiplyScalar(scale).applyQuaternion(source.root.quaternion))
      const offset=source.root.worldToLocal(dir.copy(focus)).x
      target.copy(focus).add(dir.set(lateral-offset*(mobile?.73:.38),-min(.408,eye*.354)+.103*push,-.104).multiplyScalar(scale).applyQuaternion(source.root.quaternion))
      depth=pos.distanceTo(focus)
      camera.fov=31.47
    }else if(ending){
      const blend=k==='end'?fade(q,0,.73):1
      const y=win?1.289:.768
      target.copy(model.position);target.x+=mobile?0:.48*min(r/1.45,1.26);target.y+=y-(mobile?.352:.083)
      pos.copy(model.position);pos.x+=mobile?.14:.793;pos.y+=win?1.42:.886;pos.z+=(mobile?2.49:2.07)+.827*(1-blend)*drift
      depth=blend===1?pos.distanceTo(focus.copy(model.position).add(V(0,y+.174,0))):0
      camera.fov=38
    }
    const shot=staged&&drift&&!ally&&!detail?lens(clip,age):null
    if(shot){
      // Keep the take-off, landing and opponent together instead of the old wrist close-up.
      if(clip.hopTo){shot.at=.42;shot.dist=max(3.95,shot.dist);shot.fov=max(52,shot.fov);shot.up=.03}
      const big=giant?clip.ranged?2.05:1.62:1,crowd=count>1||mirrors
      // A floating mark and a heroine on the floor both stay in the picture. An archer's own close-up stays hers.
      const hung=(foe?.hoverY||0)>.1&&!giant?foe.root.position.y-model.position.y:0
      const hers=clip.ranged?clamp((shot.at-.05)/.03):1,apart=Math.abs(hung)*hers
      const held=giant?0:fade(max(foe?.hoverY||0,staged.routine.whole?model.position.y:0),.1,.7)*hers
      const aimAt=lerp(shot.at,.45,min(.6,.55*apart))
      focus.copy(model.position);focus.y+=1.02+.12*(1-aimAt)
      point.copy(foe?.root.position||focus);point.y+=(foe?.height||1.8)*(foe?.root.scale.x||1)*(giant?.42:.54)
      focus.lerp(point,aimAt*(giant?.8:1));focus.y+=shot.up+(.5-aimAt)*.95*apart*Math.sign(hung)
      const yaw=(clip.through?.enter??facing)+shot.yaw*(crowd?.72:1)
      let back=shot.dist*big*max(1,1.42/r)*(crowd?1.12:1)
      dir.set(sin(yaw)*cos(shot.pitch),sin(shot.pitch),cos(yaw)*cos(shot.pitch))
      if(held){
        // How far back until the mark's head and feet and hers are all inside the frame.
        const tall=Math.tan(shot.fov*PI/360)*.9,high=(foe.height||1.8)*(foe.root.scale.x||1);let need=back
        for(const [o,y] of [[foe.root,0],[foe.root,high],[model,0],[model,1.75]]){
          const x=o.position.x-focus.x,z=o.position.z-focus.z,h=o.position.y+y-focus.y
          const deep=x*dir.x+h*dir.y+z*dir.z,up=h*cos(shot.pitch)-(x*sin(yaw)+z*cos(yaw))*sin(shot.pitch),side=x*cos(yaw)-z*sin(yaw)
          need=max(need,deep+max(up>0?up/(tall-.05):-up/tall,(abs(side)+.25)/(tall*max(1,r))))
        }
        back=lerp(back,min(need,back+3.4),held)
      }
      from.copy(focus).addScaledVector(dir,back)
      const wall=[from.x,from.z]
      // Stay inside the ring of columns, above the floor.
      from.x=clamp(from.x,home-3.5,home+3.5);from.z=clamp(from.z,-4.4,6.4);from.y=max(.24,from.y)
      // Where a column stops the lens, it opens wider instead.
      const cut=held?Math.hypot(wall[0]-from.x,wall[1]-from.z):0,wide=cut>.01?min(74,Math.atan(Math.tan(shot.fov*PI/360)*back/max(1,back-cut))*360/PI):shot.fov
      to.set(cos(yaw),0,-sin(yaw)).multiplyScalar(shot.shift)
      // The hand of cards covers the bottom of the frame: keep the fight above it.
      const w=shot.w;focus.add(to);focus.y-=back*.085*(1-.6*held)
      pos.lerp(from.add(to),w);target.lerp(focus,w);camera.fov=lerp(camera.fov,lerp(shot.fov,max(shot.fov,wide),held)+max(0,1.42/r-1)*9,w)
    }
    // Keep this side through normal follow-ups and enemy turns. Their original
    // hero-front camera may land inside the opponent when played from behind.
    // Dedicated story/raid shots, first person and close-up inserts keep their lens.
    const flankWeight=!pov&&!detail&&!cutIn&&!landingCut&&!riseCut&&!ending&&!ally&&!cover&&
      !bridge&&!foe?.frameArena&&!foe?.frameGiant&&!clip.preview&&!hero.guest?
      flankView(foe,clip.through,age,shot?.w||0):0
    // A cut between two cards is never a jump: the lens keeps moving from where it was.
    if(lensAt.live&&clip.kind!=='portrait'){
      if(lensAt.clip!==clip){lensAt.from.copy(lensAt.pos);lensAt.to.copy(lensAt.target);lensAt.wide=lensAt.fov;lensAt.since=clock;lensAt.clip=clip}
      const left=1-fade(clock,lensAt.since,lensAt.since+.2)
      if(left>0){pos.lerp(lensAt.from,left);target.lerp(lensAt.to,left);camera.fov=lerp(camera.fov,lensAt.wide,left)}
    }
    lensAt.live=!!shot||lensAt.live&&clock-lensAt.since<.2&&k!=='portrait'
    lensAt.pos.copy(pos);lensAt.target.copy(target);lensAt.fov=camera.fov
    if(!shot&&!lensAt.live)lensAt.clip=null
    if(shake>.001){
      pos.x+=sin(t*154)*shake*drift;pos.y+=cos(t*134)*shake*.8*drift
      shake*=Math.exp(-17*dt)
    }
    camera.position.copy(pos);camera.lookAt(target)
    if(detail)camera.rotateZ(age>=closing.detail?.117:.042)
    else if(cutIn)camera.rotateZ((isMe?-1:1)*(.097-.034*q))
    else if(landingCut)camera.rotateZ(.037-.059*q)
    else if(shot)camera.rotateZ(shot.roll*shot.w)
    else if(arc&&drift&&!giant){
      const bank=pov?-.034*arc.x*arc.weight:(.026*wind-.018*reach)*(clip.heavy||clip.dive?1:spin?-.81:0)
      camera.rotateZ(bank)
    }
    if(clip.preview?.draw(age,camera,shadow,contactPoint,motion.checked)&&foe)foe.recoil=clock+.311
    // first() restores the normal actors before this frame reaches the renderer.
    if(clip.film&&age<span)depth=clip.film.draw(age,camera,motion.checked,pending)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    const earlyFrame=firstGroundShot||ordinaryStageLens&&!!shot
    if(!clip.film&&(realRearShot||earlyFrame||exitLens)&&rearFrame(rearWideFov,flankWeight,(earlyFrame||exitLens) ? .875 : undefined,exitLens)){
      lensAt.pos.copy(camera.position);lensAt.target.copy(target);lensAt.fov=camera.fov
    }
    // Sample the same clock as the pose, including hit stop, pause and battle speed.
    if(locked&&ui.artFrame){
      if(attack&&age<=firstAt+delta){
        if(clip.self){
          point.copy(model.position);point.y+=1.18
          if(pov)point.z-=1.12
        }else point.copy(contactPoint)
        point.project(camera)
      }
      ui.artFrame(q,clamp(age/min(.39,firstAt)),point)
    }
    rift.w=0
    if(finish&&(detail||clip.hits[0].type==='damage'&&t0>-.09)){
      if(detail){
        point.copy(blade.joint).lerp(blade.start,1-fade(age,.51,closing.pause))
      }else point.copy(contactPoint)
      point.project(camera)
      rift.set((point.x+1)*.5,(point.y+1)*.5,detail?age-closing.click:t0,detail?-1:drift?1:.24)
    }
    // The paid routine owns its HUD even if its visual asset failed to load.
    if(pending)for(const [hit,p] of pending)ui.hit(hit,p,pov,!!(film||clip.paidFilm),damageCenter,clock,Math.max(0,Math.min(delta,age-hit.at)))
    ui.numberFrame?.(damageCenter,clock)
    if(clip.family==='special'&&motionPose&&foe){
      // A staged beat may tint its comet, throw it higher (loft) or do without one.
      const comet=staged?.marks.find(m=>m.hit===motionPose.step)?.b.comet
      fx.cast(camera,comet?.on==='hand'?hero.offhand.getWorldPosition(from):blade.end,contactPoint,comet===false?0:motionPose.flight,comet?.color??clip.tint,clip.ultimate||clip.id.startsWith('monster_')?1:0,comet?.loft)
    }else if((contract||summon&&echo?.style?.ranged)&&attack&&foe&&echo&&!clip.self){
      if(vine)from.copy(blade.start)
      else echo.hand.getWorldPosition(from)
      to.copy(contactPoint)
      fx.cast(camera,from,to,(age-.23)/(firstAt-.23),echo.energy,echo.style?.orbit??1,echo.style?.arc)
    }else if(enemy&&source&&!source.chant&&clip.hits.some(h=>h.type!=='heal')&&((source.style?.ranged??spell.test(source.id))||source.lordScale&&source.style?.key==='dancer')){
      const hand=source.motion?.state.weight?source.motion.state.hand:source.hand
      if(hand)hand.getWorldPosition(from)
      else{from.copy(source.root.position);from.y+=1.289}
      to.copy(model.position);to.y+=pov?1.246:1.068
      if(pov)to.z-=1.081
      const swirl=source.style?.orbit??(lord?source.id==='lord_0'?1:-1:0)
      const launch=source.motion&&source.stage<2?firstAt-foxFlight:.233
      const flight=t0<=0?(age-launch)/(firstAt-launch):t1<0?beat%1:1
      fx.cast(camera,from,to,flight,source.energy,swirl,source.style?.arc)
    }else fx.cast(camera,from,to,0,0)
    let lit=0
    if(arc&&!clip.pierce&&!clip.ranged&&gather<.31&&t1<.168){
      if(t0>-(clip.heavy?.213:.153))lit=1
      else if(drift&&!pov&&age>.08&&(spin||clip.dive))lit=.48
    }
    // The lash draws its own light.
    if(staged)lit=clip.film||blade.family==='whip'?0:tracing(clip,age)
    const edge=enemy&&source?.blade
    if(edge&&source.id==='secret_8_3'){
      edge.light=0
      for(const f of clip.contacts??[])edge.light=max(edge.light,flourish(age,f/30-.19,f/30-.045,f/30+.034,f/30+.14))
      if(!edge.end.lengthSq())edge.light=0
    }
    fx.update(delta,camera,lit*(staged?.86:1),clip.tint||weapon,motionPose,staged?1-.6*fade(age,span-.3,span):0,edge)
    stagefx.update(delta,camera)
    if(locked&&!entry&&age>=span&&!arrivals.has(impacts?.[clip.cursor]?.target)){
      finishMark(clip)
      first()
    }
    const wipe=k==='veil'?.5*q:k==='intro'&&age<.373?.5+.5*age/.373:0
    return lastView={depth,lord,giant,x:home,rift,transition:motion.checked?(lord?-wipe:wipe):0}
  }
  return {get position(){return hero.root.position},get nextForm(){return formName(s().battle?.formIndex||0)},get shoulder(){return shoulder},switchView(){shoulder=!shoulder},get active(){return active},get locked(){return locked},get waveHandoff(){return waveHandoff},assistState,prepareAssist,partnersFilm,drawPartner,prepareGarden,rehearseGarden,prepareRescue,drawRescue,equip,equipNewPractice,begin,renderFlourish,pauseFlourish:()=>hero.pauseFlourish?.(),stopFlourish:()=>hero.stopFlourish?.(),update,run,previewBurst,skip,close,pick}
}
