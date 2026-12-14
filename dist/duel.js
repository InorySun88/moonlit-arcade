import * as T from './vendor/three.js'
import {PI,tau,V,sin,cos,clamp,min,max,fade,lerp} from './geometry.js'
import {catalog,equipment,isLord} from './rpg.js'
import {createFoe} from './foes.js'
import {contact,regalia,magic} from './magic.js'

const rest={kind:'idle',span:Infinity}
const special=/^boss_|swallow|raikiri|leap|senba|gesshoku|mumyo|oborozuki|danchou|isshin|_crown|_blaze|_dawn|_moon|thunder/
const flourish=(q,a,b,c,d)=>fade(q,a,b)*(1-fade(q,c,d))
const spell=/cc003|cc005|cc010|cc007|ch3007|lord|secret/
const blue=0x80e5ff,gold=0xffc365,red=0xff244b
const heroPoint=V(-1.22,0,.28)
const colorOf=id=>/lotus|boss_lord/.test(id)?0xff5779:/mirror/.test(id)?0xaf97ff:/thunder|isshin/.test(id)?gold:blue
const enemyLayout=[
  [[1.29,0,-.11]],
  [[.79,0,.44],[1.936,0,-.61]],
  [[.544,0,-.61],[1.407,0,.56],[2.16,0,-1.09]]
]
// Keep event order and per-hit damage. The engine may replace the battle on the last hit.
export function cues(events,action,lord){
  const clips=[]
  function add(kind,name,source,id,target){
    const c={kind,name,source,id,target,hits:[],falls:[]}
    clips.push(c);return c
  }
  let c
  if(action.type==='potion')c=add('strike','回复药','player','potion','player')
  for(const e of events){
    if(e.type==='card-start'){
      c=add('strike',e.name,'player',e.id,e.targets?.[0])
      c.automatic=e.automatic
    }else if(e.type==='enemy-windup'||e.type==='enemy-support'){
      c=add('enemy',e.name,e.actor,e.skillId,e.target);c.phase=e.artPhase;c.turn=e.turn
    }else if(e.type==='damage'||e.type==='heal'||e.type==='dodge'||e.type==='miss'||e.type==='evade'){
      if(!c||e.source&&e.source!==c.source&&e.type==='damage'&&e.source!==c.id)c=add('status',e.skillOrigin==='bleed'?'流血':'',e.source,e.skillOrigin,e.target)
      c.hits.push(e.type==='heal'&&!e.target?{...e,target:'player'}:e)
    }else if(e.type==='monster-skill-effect'&&e.op==='heal'&&e.applied&&c){
      c.hits.push({type:'heal',target:e.target,amount:e.applied,source:e.actor})
    }else if(e.type==='bloodlimit-warning'){
      c=add('warning','蓄力',e.actor,e.id,e.targetId)
    }else if(e.type==='down'||e.type==='cast-interrupted'||e.type==='bloodlimit-interrupted'){
      const interrupted=e.type!=='down'
      const source=c?.hits?.at(-1)?.target||e.actor
      if(c?.kind==='break')c.name='打断 · 失衡'
      else c=add('break',interrupted?'打断施法':'失衡倒地',source,e.skill,source)
    }else if(e.type==='card-played'&&c&&e.variant)c.name=e.variant
    else if(e.type==='enemy-death'){
      if(!c)c=add('status','',null,null,e.target)
      c.falls.push(e.target)
    }else if(e.type==='enemy-decision')c=null
  }
  if(!clips.length){
    const name={potion:'回复药',charm:'魅惑',steal:'盗取',dismissSummon:'解除召唤',bossCard:'契约召唤'}[action.type]
    if(name)add('strike',name,'player',action.type,'player')
    else if(action.type==='endTurn'||action.type==='auto')add('turn','回合交替')
  }
  const out=[]
  for(const clip of clips){
    const {id,kind,hits,source,falls,name}=clip
    if(kind==='warning'||kind==='break'){
      clip.span=kind==='warning'?1.06:.744
      out.push(clip)
      continue
    }
    const strike=kind==='strike',enemy=kind==='enemy'
    clip.magic=strike&&(id==='boss_lord_0'||!hits.some(h=>h.type==='damage'&&h.target!=='player'||['miss','evade','dodge'].includes(h.type)))
    clip.special=strike&&special.test(id)||enemy&&lord&&(/burst|bloodlimit|ulti/.test(id)||/burst|ultimate/.test(clip.phase)||clip.turn===1)
    if(clip.special)out.push({kind:'portrait',name,id,source,span:.792})
    const impact=kind==='status'?.047:id==='boss_lord_0'?.566:strike?.357:.522
    let k=0
    for(const [j,h] of hits.entries()){
      if(j&&(!h.hit||h.hit!==hits[j-1].hit||h.target===hits[j-1].target))k++
      hits[j]={...h,at:impact+k*(strike?.151:.206)}
    }
    clip.impact=impact
    clip.last=hits.at(-1)?.at||impact
    clip.span=kind==='turn'?.29:clip.last+(kind==='status'?.304:enemy?.516:.438)
    out.push(clip)
    if(falls.length)out.push({kind:'vanish',falls,span:.848})
  }
  return out
}
export function createDuel({scene,camera,hero,world,lights,tex,audio,motion,trip}){
  const blade=regalia(hero.grip),fx=magic(scene,blade),shadow=contact()
  scene.add(shadow);shadow.visible=false
  const selector=new T.Group()
  const aura=new T.MeshBasicMaterial({color:0xffcd86,transparent:true,opacity:.82,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  for(const r of [.76,.855])selector.add(new T.Mesh(new T.RingGeometry(r,r+.022,64),aura))
  for(let i=0;i<4;i++){
    const a=i*PI/2,m=new T.Mesh(new T.OctahedronGeometry(.079).scale(.91,2.43,1),aura)
    m.position.set(sin(a)*.879,cos(a)*.879,0);m.rotation.z=-a;selector.add(m)
  }
  selector.rotation.x=-PI/2;selector.visible=false;scene.add(selector)
  let echo
  const actors=new Map(),stage=lights.sky.material.uniforms.stage
  const pos=V(),target=V(),aim=V(),point=V(),dir=V(),from=V(),to=V(),focus=V()
  let queue=[],clip=rest,age=0,clock=0,freeze=0,shake=0,home=0,lord=false,locked=false
  let outcome='',weapon=blue,active=false,ui=null,selected=0,readyAt=0
  const s=()=>trip.state
  function clearActors(){
    for(const a of actors.values()){
      a.release()
      a.shadow.geometry.dispose();a.shadow.material.dispose();a.shadow.removeFromParent()
    }
    actors.clear()
    echo?.release();echo=null
  }
  function placeEnemies(){
    const b=s().battle
    if(!b)return
    const line=enemyLayout[min(2,b.enemies.length-1)]
    for(const [i,e] of b.enemies.entries()){
      let a=actors.get(e.instanceId)
      if(a?.id!==e.monsterId){
        if(a){a.release();a.shadow.removeFromParent()}
        a=createFoe(e.monsterId,tex)
        a.id=e.monsterId;a.key=e.instanceId;a.shadow=contact()
        scene.add(a.root,a.shadow);actors.set(e.instanceId,a)
        a.home=V(...(line[i]||[1+i*.41,0,-1.96]))
        a.home.x+=home
        a.root.position.copy(a.home)
      }
      a.down=e.bossMode==='down'?1:0
      a.gone=e.hp<=0
      a.root.visible=a.shadow.visible=!a.gone
      const scale=b.enemies.length>2?.686:b.enemies.length===2?.826:lord?1.057:1
      a.root.scale.setScalar(scale)
      a.shadow.position.copy(a.home);a.shadow.position.y=.011
      a.shadow.scale.set(3.1*a.shade*scale,2.36*a.shade*scale,1)
    }
    for(const a of actors.values())if(!b.enemies.some(e=>e.instanceId===a.key))a.root.visible=a.shadow.visible=false
    selected=b.enemyIndex
  }
  function first(){
    if(!queue.length){
      locked=false;clip=rest;age=0
      outcome=trip.receipt?.outcome||''
      placeEnemies()
      ui.complete()
      return
    }
    clip=queue.shift();age=0;clip.cursor=0;clip.spent=false
    if(clip.id==='boss_lord_0'&&!echo){
      echo=createFoe('lord_0',tex)
      echo.root.rotation.y=.67
      echo.root.position.set(home-.31,.04,-.72)
      scene.add(echo.root)
    }
    if(clip.kind==='warning'||clip.kind==='break'){
      const a=actors.get(clip.source)
      const warning=clip.kind==='warning'
      if(a){
        const skill=catalog.monsters[a.id]?.thresholds?.find(d=>d.id===clip.id)
        if(warning&&skill)clip.name=skill.name
        point.copy(a.home);point.y+=a.height*.58
        fx.bang(point,warning?a.energy:gold,true,warning?'ward':false)
        if(!warning){a.recoil=clock+.395;shake=.042}
      }
      audio.effect(warning?'cut':'critical')
    }
    ui.beat(clip)
    if(clip.kind==='portrait'||clip.kind==='intro')audio.effect('cut')
    if(clip.kind==='end')audio.effect(clip.outcome)
    if(clip.kind==='vanish')audio.effect('vanish')
  }
  function run(events,action){
    if(locked)return
    queue=cues(events,action,lord)
    if(trip.receipt)queue.push({kind:'end',outcome:trip.receipt.outcome,span:trip.receipt.outcome==='lose'?1.56:1.07})
    if(!queue.length){placeEnemies();ui.complete();return}
    locked=true;first()
  }
  function pick(x,y){
    if(!active||locked||!s().battle)return -1
    const hit=new T.Raycaster()
    hit.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera)
    let best=1,index=-1,distance=Infinity
    for(const [i,e] of s().battle.enemies.entries()){
      const a=actors.get(e.instanceId)
      if(!a||!a.root.visible||e.hp<=0)continue
      const nearest=hit.intersectObject(a.root,true)[0]
      if(nearest&&nearest.distance<distance){distance=nearest.distance;index=i}
      if(distance<Infinity)continue
      const size=a.height*a.root.scale.x
      const base=a.root.position.clone().project(camera)
      const top=a.root.position.clone().add(V(0,size,0)).project(camera)
      const w=max(.087,(top.y-base.y)*max(.38,a.shade*.835)/camera.aspect)
      const dx=(x*2-1-(base.x+top.x)*.5)/w,dy=(1-y*2-(base.y+top.y)*.5)/((top.y-base.y)*.552)
      const score=dx*dx+dy*dy
      if(score<best){best=score;index=i}
    }
    return index
  }
  function begin(hud){
    if(active)return
    active=true;ui=hud;outcome=trip.receipt?.outcome||''
    lord=isLord(trip.current())
    stage.value=lord?2:1
    home=world.stages[+lord]
    clock=age=shake=freeze=0
    readyAt=0
    const name=equipment(s(),'weapon')?.name
    weapon=name==='生锈的刀'?0xffbe71:name==='雾隐'?0xca90fe:name==='止水'?0x76b4ff:blue
    blade.apply(weapon)
    hero.root.visible=shadow.visible=fx.effects.visible=true
    hero.root.position.copy(heroPoint);hero.root.position.x+=home
    shadow.scale.set(1.81,.935,1)
    fx.clear();placeEnemies()
    queue=outcome?[]:[{kind:'intro',name:s().battle.name,span:1.214}]
    locked=true;first()
  }
  function close(){
    active=locked=false;stage.value=0;queue=[];clip=rest;age=0;outcome=''
    clearActors();fx.clear()
    fx.effects.visible=shadow.visible=blade.root.visible=selector.visible=false
  }
  function skip(){
    if(!locked)return
    for(const a of actors.values())if(trip.receipt?.outcome==='win')a.shadow.visible=a.root.visible=false
    queue=[];fx.clear();first()
  }
  function update(t,dt,speed=1){
    let delta=dt*speed
    if(freeze>0){freeze-=delta;delta*=.124}
    clock+=delta;age+=delta
    const k=clip.kind,span=clip.span,q=clamp(age/span)
    const portrait=k==='portrait',isMe=clip.source==='player',attack=k==='strike',enemy=k==='enemy'
    const contract=clip.id==='boss_lord_0'
    const magic=clip.magic,evade=attack&&clip.id?.includes('retreat')
    const ending=k==='end'?clip.outcome:outcome
    const endQ=k==='end'?fade(q,.01,.974):1
    const win=ending==='win'?endQ:0,fall=ending==='lose'?endQ:0
    const intro=k==='intro'?1-fade(q,.18,1):0
    const targetId=clip.hits?.[0]?.target||clip.target
    const foe=actors.get(targetId)||actors.get(s().battle?.enemies?.[selected]?.instanceId)||actors.values().next().value
    const source=actors.get(clip.source)
    const firstAt=clip.impact||.41,lastAt=clip.last||.42
    const strike=attack&&!magic,spin=strike&&/swallow|lotus_rain|mirror_ripple|mirror_dawn|getsuri|senba/.test(clip.id)
    const lift=strike&&/leap|thunder|lotus_blaze|lotus_crown|mirror_twin/.test(clip.id)
    const t0=age-firstAt,t1=age-lastAt
    const wind=strike?flourish(t0,-.361,-.184,-.142,-.004):portrait&&isMe?.413:0
    const charge=strike?flourish(age,.092,firstAt-.019,lastAt+.057,span):0
    const hop=lift?flourish(t0,-.174,.013,.07,.324):0
    let slash=0
    if(strike)for(const h of clip.hits)slash=max(slash,flourish(age-h.at,-.136,-.015,.009,.159))
    const follow=strike?flourish(t1,-.021,.11,.148,.43):0
    const cast=attack&&magic?flourish(q,0,.32,.58,1):0
    const evadeHit=enemy&&clip.hits.some(h=>['dodge','miss','evade'].includes(h.type))
    const dodge=evade?flourish(q,.382,.642,.69,1):evadeHit?flourish(q,.153,.41,.611,1):0
    const lunge=enemy?flourish(age,.201,.497,lastAt+.071,span):0
    const prep=k==='warning'?flourish(q,0,.33,.74,1):enemy?flourish(age,.01,.263,.297,.52):0
    const ward=/ward|veil|isshin|sheathe/.test(clip.id)
    const guard=enemy&&(clip.hits||[]).some(h=>h.shield>0)||attack&&ward?flourish(q,.18,.37,.74,1):0
    if(echo){
      echo.root.visible=contract
      if(contract)echo.pose(clock,portrait?.46:flourish(q,0,.28,.34,.53),attack?flourish(q,.28,.56,.69,1):0,0,0,0,attack?fade(q,.6,1):0)
    }
    const drift=motion.checked?1:0,model=hero.root
    const lean=portrait&&isMe?.18:0
    const reach=foe?max(.4,foe.home.x-home-heroPoint.x-(lord?1.12:1.21)):1.1
    model.position.set(home+heroPoint.x+reach*charge-.186*wind-.296*dodge,.358*hop+.091*dodge,.28+((foe?.home.z??0)-.28)*charge*.89)
    const look=foe?Math.atan2(foe.home.x-model.position.x,foe.home.z-model.position.z):1.46
    model.rotation.y=lerp(1.085,look-.26,charge)-.109*wind-.496*follow-.31*intro-.424*win-.48*fall-lean
    if(spin)model.rotation.y-=tau*fade(q,.136,.86)
    for(const a of actors.values()){
      if(!a.root.visible)continue
      const doing=source===a&&enemy
      const ranged=spell.test(a.id)
      const rushing=doing&&!ranged?lunge:0
      a.root.position.lerpVectors(a.home,model.position,rushing*(a.id==='mob_0_0'?.588:.677))
      a.root.rotation.y=(lord?-.597:a.id==='mob_0_0'?-.811:-.954)-.342*rushing+.174*(k==='intro'?intro:0)
      a.shadow.position.copy(a.root.position);a.shadow.position.y=.009
    }
    if(clip.hits){
      while(clip.cursor<clip.hits.length&&clip.hits[clip.cursor].at<=age){
        const h=clip.hits[clip.cursor++],a=actors.get(h.target)
        const friendly=h.target==='player'||!a
        const heal=h.type==='heal',miss=h.type==='miss'||h.type==='dodge'||h.type==='evade'
        const heavy=clip.special||h.critical
        const color=heal?0x69ffbb:miss?0xffffff:h.shield&&!h.hp?blue:enemy?source?.energy||red:clip.special?colorOf(clip.id):gold
        const obj=friendly?model:a.root
        point.copy(obj.position)
        point.x+=friendly?.063:-.138
        point.y+=friendly?1.084:a.height*.618*a.root.scale.x
        point.z+=.135
        if(!miss){
          fx.bang(point,color,heavy,heal?'floor':h.shield?'ward':false)
          if(!heal&&k!=='status')fx.flourish(point,enemy?source?.id:clip.id,enemy?red:colorOf(clip.id),enemy?-1:1)
        }
        if(!heal&&!miss&&h.hp){
          if(friendly)readyAt=clock+.32
          else a.recoil=clock+.311
          shake=heavy?.064:.023
          freeze=heavy?.078:.041
        }
        audio.effect(heal?'heal':heavy?'critical':'hit')
        ui.hit(h,point,color)
      }
      if(!clip.spent&&age>=firstAt-.121){
        clip.spent=true
        if(strike)audio.effect('swish')
        if(magic&&clip.id!=='potion'||enemy&&!clip.hits.length){
          point.copy(source?.root.position||model.position);point.y+=.962
          fx.bang(point,enemy?source?.energy||red:colorOf(clip.id),true,ward?'ward':'floor')
          fx.flourish(point,enemy?source?.id:clip.id,blue,1,false)
          audio.effect('heal')
        }
      }
    }
    const aimAt=actors.get(s().battle?.enemies[s().battle?.enemyIndex]?.instanceId)
    selector.visible=!!(aimAt?.root.visible&&!locked&&s().battle.enemies.filter(e=>e.hp>0).length>1)
    if(selector.visible){
      selector.position.copy(aimAt.home);selector.position.y=.037
      selector.scale.setScalar(max(.416,aimAt.shade*1.22))
      selector.rotation.z=clock*.5
      aura.opacity=.61+.26*cos(clock*4.1)
    }
    const recoil=clamp((readyAt-clock)/.32)
    model.position.x-=.146*recoil
    const drive=clamp(slash+.87*wind+.8*cast+.3*intro+.56*charge)
    const cut=strike&&clip.hits.length>1?sin((t0+.081)*PI/.151)*charge:0
    hero.combat(clock,{wind,cut,swing:slash,follow,guard,rise:hop,dodge,hit:recoil,fall,win,cast,draw:intro,hop,charge})
    blade.pose(clock,drive,fall)
    shadow.position.copy(model.position);shadow.position.y=.008
    for(const a of actors.values()){
      if(!a.root.visible)continue
      const dying=k==='vanish'&&clip.falls.includes(a.key)
      const acting=a===source&&(enemy||k==='warning')
      const struck=clamp(((a.recoil||0)-clock)/.311)
      a.root.position.x+=struck*.194
      let death=dying?fade(q,.02,.981):0
      if(ending==='win')death=1
      const slump=clip.kind==='break'&&a===source?fade(q,0,.53):a.down
      a.pose(clock+(a.key.endsWith('1')?2.62:0),acting?prep:0,acting?lunge:0,struck,death,slump)
      if(death>.84)a.shadow.visible=false
      if(death>=1)a.root.visible=false
      else if(dying&&q>.524&&!clip.spent){
        point.copy(a.home);point.y+=.481
        fx.bang(point,a.energy,true,'floor')
        clip.spent=true
      }
    }
    const r=camera.aspect,mobile=r<.94
    const space=(actors.size>1?5.51:lord?5.22:4.88)
    const fov=mobile?46:36.2
    const range=max(space,(actors.size>1?2.969:2.326)/(Math.tan(fov*PI/360)*r))
    const cx=home+(actors.size>1?.394:lord?.131:.052)
    const pan=sin(clock*.319)*.077*drift
    const height=.683-(range-space)*.048
    const press=charge*.41+.278*lunge
    pos.set(cx+.116+pan+.31*wind,1.608+.027*sin(clock*.721)*drift+.117*charge+.5*intro,range-(press+.615*intro)*drift)
    target.set(cx+.235*charge-.122*lunge,height+hop*.211+.103*charge-.079*intro,0)
    camera.fov=fov
    let depth=0
    if(portrait&&motion.checked){
      const who=contract?echo.root:source?.root||model
      if(isMe&&!contract){
        hero.head.getWorldPosition(focus)
        focus.y+=.068
        dir.set(.75+q*.141,.142,.801-q*.119).normalize()
      }else{
        focus.copy(who.position);focus.y+=1.624*who.scale.y
        dir.set((contract?1:-1)*(.41+.31*q),.084,.981).normalize()
      }
      pos.copy(focus).addScaledVector(dir,(mobile?1.34:.948)-.114*q)
      target.copy(focus)
      target.y-=.111
      target.x+=(isMe?1:-1)*(mobile?.011:.142)
      depth=pos.distanceTo(focus)
      camera.fov=31.47
    }else if(ending){
      const blend=k==='end'?fade(q,0,.73):1
      const y=win?1.289:.768
      aim.copy(model.position);aim.x+=mobile?0:.48*min(r/1.45,1.26);aim.y+=y-(mobile?.352:.083)
      target.lerp(aim,blend)
      dir.copy(model.position);dir.x+=mobile?.14:.793;dir.y+=win?1.42:.886;dir.z+=mobile?2.49:2.07
      pos.lerp(dir,blend)
      depth=blend===1?pos.distanceTo(model.position.clone().add(V(0,y+.174,0))):0
      camera.fov=lerp(fov,38,blend)
    }
    if(shake>.001){
      pos.x+=sin(t*154)*shake*drift;pos.y+=cos(t*134)*shake*.8*drift
      shake*=Math.exp(-17*dt)
    }
    camera.position.copy(pos);camera.lookAt(target)
    if(portrait&&motion.checked)camera.rotateZ((isMe?-1:1)*(.097-.034*q))
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    if(contract&&attack&&foe){
      from.copy(echo.root.position);from.y+=1.28
      to.copy(foe.home);to.y+=foe.height*.622
      fx.cast(camera,from,to,(age-.23)/.337,echo.energy)
    }else if(enemy&&source&&clip.hits.some(h=>h.type!=='heal')&&spell.test(source.id)){
      from.copy(source.root.position);from.y+=1.289
      to.copy(model.position);to.y+=1.068
      fx.cast(camera,from,to,(age-.233)/.297,source.energy)
    }else fx.cast(camera,from,to,0,0)
    fx.update(delta,camera,strike&&(wind>.63||charge>.26),clip.special?colorOf(clip.id):weapon)
    if(locked&&age>=span)first()
    return {depth,lord,x:home}
  }
  return {get active(){return active},get locked(){return locked},begin,update,run,skip,close,pick}
}
