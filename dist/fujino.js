import * as T from './vendor/three.js'
import {V,PI,clamp,fade,sin} from './geometry.js'
import {characterModel,assistClip,behind,modelTier} from './character-model.js'
import {contact} from './magic.js'
import {arcAt,footwork,gesture} from './strikes.js'
import {steps} from './kata.js'
import {weaponArms} from './yinling.js'
import {gaits,wear,strideLength} from './locomotion.js'
import {joints as gaitJoints} from './locomotion-data.js'

// Mesh resources belong to the district. Each rig owns its skeleton and textures.
export function resident(layer,id,ready,remove,releaseView=()=>{}){
  const stand=new T.Group(),p=stand.position
  stand.visible=false
  let loading,task,state='idle',skin,shade,practiceTier=null
  // A disposable drill cannot call the post gunner. Keep his current body for
  // the return to the post, including offline; only defer upgrades, not downgrades.
  function fieldTier(){
    if(practiceTier&&modelTier==='full')return practiceTier
    if(practiceTier)practiceTier=modelTier
    return modelTier
  }
  function parkForPractice(){
    // Keep the tier the field already requested, even if it has not mounted yet.
    if(skin&&!practiceTier)practiceTier=modelTier
  }
  function resume(retry=false){
    if(practiceTier){
      practiceTier=null
      skin?.refresh() // joins a pending load, or retries a failed field upgrade
    }
    return prepare(retry)
  }
  stand.addEventListener('removed',()=>{
    loading?.abort();releaseView()
    // mount() has already collected the district geometry and materials.
    if(skin)releaseSkin(true)
    const owned=new Set()
    stand.traverse(o=>{
      if(o.skeleton)owned.add(o.skeleton)
      if(o.material)for(const v of Object.values(o.material))if(v?.isTexture)owned.add(v)
    })
    for(const r of owned)r.dispose()
    stand.clear()
    stand.visible=false
    loading=task=null;state='idle'
    remove()
  })
  function releaseSkin(district){
    globalThis.removeEventListener?.('online',reconnect)
    skin.stop(district)
    if(!district){shade?.geometry.dispose();shade?.material.dispose()}
    skin=shade=practiceTier=null
  }
  // Permanent departure and leaving the loading radius do not unload the district.
  function retire(){
    if(!skin)return
    releaseSkin(false)
    stand.removeFromParent()
  }
  function reconnect(){
    if(practiceTier&&modelTier==='full')return // retry the hidden upgrade back at the post
    if(state==='failed')prepare(true)
    else if(state==='ready')skin?.refresh()
  }
  function prepare(retry=false){
    if(task&&!(retry&&state==='failed'))return task
    state='loading'
    loading=new AbortController()
    if(stand.parent!==layer)layer.add(stand)
    return task=load(loading.signal)
  }
  async function load(signal){
    try{
      if(id==='juzo'&&modelTier){
        if(!skin)globalThis.addEventListener?.('online',reconnect)
        skin??=characterModel(id,stand,on=>{
          if(!on||signal.aborted)return
          const model=skin.scene
          ready(model,new T.AnimationMixer(model))
          shade??=contact()
          shade.scale.set(1.9,1.21,1);shade.position.y=.016
          stand.add(shade)
          state='ready'
        },undefined,undefined,fieldTier)
        await skin.start()
        if(!signal.aborted&&!skin.scene)state='failed'
        return
      }
      const r=await fetch('./art/awakening/'+id+'.bin',{signal,...behind})
      if(signal.aborted)return
      if(!r.ok)throw Error(r.status)
      const json=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json()
      if(signal.aborted)return
      const model=await new T.ObjectLoader().parseAsync(json)
      if(signal.aborted)return
      model.traverse(o=>{
        if(!o.isMesh)return
        o.layers.enable(2)
        o.frustumCulled=false
      })
      ready(model,new T.AnimationMixer(model))
      const shadow=contact()
      shadow.scale.set(1.9,1.21,1)
      shadow.position.y=.016
      stand.add(model,shadow)
      state='ready' // the actor is in this resident's stand, not merely downloaded
    }catch(error){
      // No per-frame retry storm, and never let an obsolete request change a new resident.
      if(!signal.aborted){state='failed';console.warn(id+' 模型载入失败',error)}
    }
  }
  function blocks(x,z,from){
    if(!stand.visible)return false
    const d=(x-p.x)**2+(z-p.z)**2
    return d<.55**2&&d<(from.x-p.x)**2+(from.z-p.z)**2
  }
  return {stand,prepare:resume,parkForPractice,retire,blocks,get loadState(){return state}}
}

export function fujino(layer,button){
  const mark=V()
  const runFits=new WeakMap()
  // At her post she only breathes. three.js measures each mesh in its first frame there; with room
  // for the whole idle, the view, the shadow and the wet ground each skip what they cannot see.
  // The centres still sort the draws, so they stay. An assist moves too far to be measured.
  const sway=.15,measured=new WeakSet()
  let body=[]
  function cullable(on){
    if(!on)body=body.filter(o=>o.boundingSphere)
    for(const o of body){
      if(on&&!o.boundingSphere)continue
      if(on&&!measured.has(o)){measured.add(o);o.boundingSphere.radius+=sway}
      o.frustumCulled=on
    }
  }
  let mixer,head,turn=0,site,fighter,skin,dressing,refitRun
  // Across rooms keep the current body. Lower presets still release Full immediately; a
  // higher preset waits until her next post, scene or support call. Never refetch per step.
  let offPost=false,retainedTier=null
  function quality(){
    if(!offPost||modelTier!=='full')retainedTier=modelTier
    return retainedTier
  }
  // The saved tier is the field's last request, not just its mounted body: a
  // legitimate Full already decoding may finish; an arena-only upgrade may not start.
  function parkForPractice(){offPost=true}
  function reconnect(){if(!offPost&&skin)dressing=skin.refresh()}
  function wake(){
    if(!offPost)return
    offPost=false
    if(skin)dressing=skin.refresh()
  }
  const loader=resident(layer,'fujino',(model,rig)=>{
    if(!model.animations.length||!['head','pelvis','Lionheart','right arm','left arm','right elbow','left elbow','right hand','left hand'].every(k=>model.getObjectByName(k)))throw Error('藤乃助战骨架不完整')
    head=model.getObjectByName('head')
    mixer=rig
    skin=characterModel('fujino',stand,on=>{
      model.visible=!on;body=[]
      if(refitRun&&skin.scene)refitRun(skin.scene)
      else fighter?.refit(skin.scene)
      skin.scene?.traverse(o=>{if(o.isSkinnedMesh)body.push(o)})
    },undefined,undefined,quality)
    globalThis.addEventListener?.('online',reconnect)
    dressing=skin.start()
    mixer.clipAction(model.animations[0]).play()
  },()=>{
    button.hidden=true
    mixer=head=site=fighter=dressing=retainedTier=refitRun=null;turn=0;offPost=false
  },()=>{
    globalThis.removeEventListener?.('online',reconnect)
    skin?.stop();skin=null
  })
  const {stand,blocks}=loader,p=stand.position
  function prepare(retry=false){wake();return loader.prepare(retry)}
  function update(post,near,player,camera,dt,exploring=true){
    stand.visible=!!post&&!!mixer
    if(!post){
      if(exploring)offPost=true
      if(!button.hidden)button.hidden=true
      return
    }
    refitRun=null
    fighter?.releasePose()
    if(post!==site){
      fighter?.restore();fighter=null
      site=post
      const gate=post.id===5,wall=post.id===637
      p.set(post.x+(wall?2.32:gate?1.65:1.39),post.h,post.z-(wall?1.52:gate?1.35:2.55))
      stand.rotation.y=wall?-1.36:gate?-.76:-.50
    }
    prepare()
    const x=player.x-p.x,z=player.z-p.z
    if(mixer){
      head.rotation.y-=turn
      mixer.update(dt);skin?.sample('Lion Oath',mixer.time);cullable(true)
      const target=clamp(Math.atan2(x,z)-stand.rotation.y,-.55,.55)
      turn=T.MathUtils.damp(turn,near?target:0,4,dt)
      head.rotation.y+=turn
    }
    mark.copy(p);mark.y+=2.03
    mark.project(camera)
    const hidden=!near||x*x+z*z>20||mark.z< -1||mark.z>1||Math.abs(mark.x)>.97||mark.y>.72||mark.y<-.91
    if(button.hidden!==hidden)button.hidden=hidden
    if(!hidden){
      button.style.setProperty('--x',(mark.x+1)*50+'%')
      button.style.setProperty('--y',(1-mark.y)*50+'%')
    }
  }
  function assist(hero,target,height,clip,t,clock){
    wake()
    site=null;button.hidden=true;stand.visible=true;cullable(false)
    if(!fighter){
      head.rotation.y-=turn;turn=0
      fighter=lionheart(stand,hero)
    }
    fighter.releasePose()
    mixer.setTime(clock) // Keep her blink, tassels and sleeve moving under the combat pose.
    // The first support card is her real, non-damaging sword draw. First run
    // onto its mark using the shared gait; never teleport beside the target.
    const arrival=clip.entry||0
    if(t<arrival){
      const u=clamp(t/arrival),travel=3.8*u,rest=3.8-travel
      const dx=2.39,dz=-.4,len=Math.hypot(dx,dz)
      stand.position.set(target.x-dx-rest*dx/len,target.y,target.z-dz-rest*dz/len)
      stand.rotation.y=Math.atan2(dx,dz)
      const sample=(model,released)=>{
        if(!model)return
        let body=runFits.get(model)
        if(!body){body=wear(hero,model,gaits.fujino,{clips:released});runFits.set(model,body)}
        const phase=travel/(strideLength(1)*body.stride)
        if(released)skin.stride(clock,phase%1,0,1,body.driven)
        body.at(1,phase)
      }
      sample(stand.children[0],false);sample(skin?.scene,true)
      // A tier can arrive between ticks, after the duel has posed the player.
      // The shared gait writes to her skeleton, so return it exactly as found.
      refitRun=view=>{
        const saved=gaitJoints.map(name=>{
          const b=hero.rig.getObjectByName(name)
          return [b,b.position.clone(),b.quaternion.clone()]
        })
        try{sample(view,true)}
        finally{for(const [b,p,q] of saved){b.position.copy(p);b.quaternion.copy(q)}}
      }
      return
    }
    refitRun=null
    // A Continue at the draw restarts presentation, not the committed card.
    const at=t-arrival
    // The release and the field fallback use the same authored body and
    // Lionheart grip. The unlisted bones keep her own blink and cloth.
    if(clip.track){
      skin?.sample('Guard',clock)
      fighter.pose(target,height,clip,at,clock,skin?.scene)
      return
    }
    fighter.pose(target,height,clip,at,clock)
    const take=clip.drawSword?'Draw':clip.kind==='vanish'?'Recover':clip.hits?.length?assistClip(clip.move):'Guard'
    skin?.sample(take,clock,Math.min(1,at/(clip.span-arrival)))
  }
  // Her final model, or the first one if that is all there is.
  const arrive=async()=>{await prepare();await dressing}
  return {stand,prepare,arrive,parkForPractice,update,blocks,assist,get loadState(){return loader.loadState},get ready(){return loader.loadState==='ready'},get dressed(){return !!skin?.scene}}
}

// Sample Yinling's pose before the duel poses her own body, just like a mirror
// attacker. Keep Fujino's bone lengths, her armour and her real wrist attachment.
function lionheart(stand,hero){
  const [model,shadow]=stand.children,find=name=>model.getObjectByName(name)
  const hips=find('pelvis'),sourceHips=hero.root.getObjectByName('pelvis'),sword=find('Lionheart'),joints=[]
  model.traverse(b=>{
    if(!b.isBone)return
    const source=hero.root.getObjectByName(b.name)
    if(source)joints.push({b,source,idle:b.quaternion.clone(),arm:/ (arm|elbow|hand)$/.test(b.name)})
  })
  const arms=['right','left'].map((side,i)=>({s:i?1:-1,arm:find(side+' arm'),elbow:find(side+' elbow'),hand:find(side+' hand')}))
  const {weaponHands,reachHand,wristAt,wrist:gripRotation}=weaponArms(stand,hips,arms,1,1.235)
  const rest=hips.position.clone(),grip=sword.position.clone(),down=sword.quaternion.clone()
  // The field sword points down its local -Y, the combat grip points along +Z.
  const raised=new T.Quaternion().setFromAxisAngle(V(1,0,0),-PI/2)
  const planted=sword.getWorldQuaternion(new T.Quaternion()).premultiply(stand.quaternion.clone().invert())
  const wrist=new T.Quaternion(),aim=new T.Quaternion()
  const toWrist=()=>arms[0].hand.getWorldQuaternion(wrist).invert().multiply(stand.quaternion)
  // Both game exports use the field rig, but GLTFLoader sanitises spaces in
  // node names. Keep translations/bind lengths on each body; only the pelvis
  // and the sword travel. Restore the mixer's values before sampling again.
  const fitted=new WeakMap(),swordAxis=V(1,0,0),offset=V(),basis=new T.Quaternion()
  let covered
  function releasePose(){
    if(!covered)return
    for(const {to,q,p} of covered){to.quaternion.copy(q);if(p)to.position.copy(p)}
    covered=null;model.rotation.set(0,0,0);model.position.set(0,0,0)
  }
  function showPose(view){
    covered=[]
    if(!view)return
    let links=fitted.get(view)
    if(!links){
      links=[{from:model,to:view},...[...joints.map(j=>j.b),sword].map(from=>({from,to:view.getObjectByName(from.name.replaceAll(' ','_'))}))]
        .filter(l=>l.to).map(l=>({...l,q:new T.Quaternion(),p:[model,hips,sword].includes(l.from)?V():null}))
      // Only the releases have these skinning helpers. Their clips bisect the
      // bend, but Guard no longer matches the limbs solved for a tutorial card.
      for(const side of ['right','left'])for(const [joint,arc] of [['shin','knee'],['elbow','elbow']]){
        const from=find(side+' '+joint),to=view.getObjectByName(side+'_'+arc+'_arc')
        if(from&&to)links.push({from,to,q:new T.Quaternion(),bend:true})
      }
      fitted.set(view,links)
    }
    for(const {from,to,q,p,bend} of links){
      q.copy(to.quaternion)
      if(bend)to.quaternion.identity().slerp(from.quaternion,.5)
      else to.quaternion.copy(from.quaternion)
      if(p){p.copy(to.position);to.position.copy(from.position)}
    }
    covered=links
  }
  // A tier can finish loading between two calls to assist, even while paused.
  function refit(view){if(covered&&covered[0]?.to!==view)showPose(view)}
  function restore(){
    releasePose()
    for(const {b,idle} of joints)b.quaternion.copy(idle)
    hips.position.copy(rest);sword.position.copy(grip);sword.quaternion.copy(down)
    shadow.position.y=.016
  }
  function pose(target,height,c,t,clock,view){
    const attack=c.kind==='assist'&&c.hits.length
    const arc=attack?arcAt(c,t):null,g=arc&&gesture(c,t)
    const feet=c.track?steps(c,t,g):arc&&footwork(c,t,g),lift=feet?.lift||0,wind=feet?.wind||0
    const ready=c.drawSword?fade(t,.06,.82):c.kind==='vanish'?1-fade(t,.04,c.span):1
    const stance=fade(ready,0,1)
    const cast=c.kind==='assist'&&!attack&&!c.drawSword&&!c.track?sin(PI*clamp(t/c.span))**2:0
    const drive=arc?feet.forward*Math.max(arc.weight,feet.sink):0
    const follow=arc?fade(t,c.last-.021,c.last+.11)*(1-fade(t,c.last+.148,c.span)):0
    if(g)Object.assign(g,{x:arc.x,y:arc.y,reach:arc.reach,aim:clamp((height-1.125-lift)*.9,-.89,1.08)})
    const distance=1.93+.23*wind-.31*drive+.46*(1-ready)
    stand.position.set(target.x-distance,target.y+lift,target.z+.4)
    const heading=Math.atan2(distance,-.4)
    stand.rotation.y=heading+(feet?.turn||0)
    if(c.track){
      stand.position.x+=Math.sin(heading)*feet.ahead+Math.cos(heading)*feet.side
      stand.position.z+=Math.cos(heading)*feet.ahead-Math.sin(heading)*feet.side
    }
    shadow.position.y=.016-lift
    const swing={family:'greatsword',motionPose:g,arc,feet,wind,follow,cast,
      swing:arc?.reach||0,hop:feet?.air||0,charge:.26+.74*drive}
    if(c.track){if(arc)arc.aim=g.aim;swing.kata={clip:c,age:t,ghost:true}}
    hero.combat(clock,swing)
    for(const {b,source,idle,arm} of joints)if(!arm)b.quaternion.slerpQuaternions(idle,source.quaternion,stance)
    hips.position.copy(sourceHips.position).multiplyScalar(.01).lerp(rest,1-stance)
    if(c.track){
      // Use the actual authored hand targets, not the old attack category.
      // Solve them with her arm lengths before applying the routine's root flip.
      basis.copy(hero.rig.getWorldQuaternion(aim)).invert()
      for(const [i,hand] of [hero.grip,hero.offhand].entries()){
        hero.rig.worldToLocal(hand.getWorldPosition(wristAt)).multiplyScalar(.01)
        gripRotation.copy(basis).multiply(hand.getWorldQuaternion(aim));reachHand(arms[i],1)
      }
    }else weaponHands('greatsword',g,cast+.5*sin(PI*ready),0,0,0,false)
    sword.quaternion.copy(raised)
    if(ready<1){
      // Lift the point in character space while the hands change grip.
      aim.copy(toWrist()).invert().multiply(raised)
      aim.slerp(planted,1-ready)
      for(const {b,idle,arm} of joints)if(arm)b.quaternion.slerp(idle,1-stance)
      sword.quaternion.multiplyQuaternions(toWrist(),aim)
    }
    // Slide the gauntlet towards the guard to leave room for the second hand.
    sword.position.copy(grip);sword.position.z-=.056*fade(ready,.32,1)
    if(c.track){
      model.quaternion.copy(hero.rig.quaternion)
      model.position.copy(hips.position).sub(offset.copy(hips.position).applyQuaternion(model.quaternion))
      if(swing.trick){
        const {spin,x,y,z,choke}=swing.trick
        // Her blade points along local -Y; the generic game weapon points +Z.
        sword.quaternion.premultiply(aim.setFromAxisAngle(swordAxis,spin))
        sword.translateY(choke)
        offset.set(x,y,z).applyQuaternion(stand.getWorldQuaternion(aim)).add(sword.getWorldPosition(wristAt))
        sword.position.copy(sword.parent.worldToLocal(offset))
      }
      showPose(view)
    }
  }
  return {pose,restore,releasePose,refit}
}
