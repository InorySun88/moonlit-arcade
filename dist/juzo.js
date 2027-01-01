import * as T from './vendor/three.js'
import {clamp,fade} from './geometry.js'
import {stationFrusta} from './juzo-post-frusta.js'
import {rise} from './tower.js'
import {resident} from './fujino.js'
import {gaits,flatRun} from './locomotion.js'
import {breachBlast,blastLight} from './breach-blast.js'

// Pick one shot at the start. A late rig must not pop in midway through
// the off-camera volley or block the player while its group is empty.
export function juzo(layer,wall){
  const post=wall.trigger
  let mixer,clips,active,head,lookTime=0,nod=0,blast,body,shown=false,leaving=0,exitDone,exitProgress
  let cold=false,postFrusta,postModel,atOldPost=false
  const loader=resident(layer,'juzo',(model,rig)=>{
    const takes=['Carry','Volley','Unarmed'].map(name=>T.AnimationClip.findByName(model.animations,name))
    if(!model.getObjectByProperty('isMesh',true)||takes.some(clip=>!clip))throw Error('重藏模型或动作缺失')
    const previous=active?clips.indexOf(active):-1,t=active?.time
    if(mixer){mixer.stopAllAction();mixer.uncacheRoot(mixer.getRoot())}
    postFrusta?.retire();postFrusta=atOldPost?stationFrusta(model):null;postModel=atOldPost?null:model
    body=null;cold=true
    clips=takes.map(clip=>rig.clipAction(clip))
    clips[1].setLoop(T.LoopOnce,1).clampWhenFinished=true
    mixer=rig;head=model.getObjectByName('head')
    if(previous>=0){
      active=clips[previous].reset().play()
      mixer.setTime(t)
      if(head&&nod)head.rotation.x+=nod
    }
  },()=>{postFrusta?.retire();postFrusta=postModel=null;atOldPost=false;mixer=clips=active=head=body=null;lookTime=nod=leaving=0;shown=false})
  const {stand,prepare,blocks}=loader
  stand.position.set(post.x-1.28,0,post.z-.74)
  // Prepare the hidden resident in short slices while a resumed battle opens.
  function rehearse(step){
    if(!cold||!mixer||stand.visible)return
    const start=performance.now()
    for(let i=0;i<3&&cold&&performance.now()-start<2;i++)cold=step(stand)
  }
  function assist(hero,target,t){
    if(!mixer||loader.loadState!=='ready')return
    cold=false
    const mark=hero.root.position
    stand.position.set(mark.x-1.45,mark.y,mark.z-.30)
    stand.rotation.y=Math.atan2(target.x-stand.position.x,target.z-stand.position.z)
    stand.visible=true
    if(active!==clips[1]||t<.04){active?.stop();active=clips[1].reset().play()}
    mixer.setTime(t)
  }
  function afterDeparture(done,signal,progress){
    if(!shown||!mixer){done(false);return}
    exitDone=done;exitProgress=progress
    signal?.addEventListener('abort',()=>{if(exitDone===done){exitDone=null;finishDeparture()}},{once:true})
  }
  function finishDeparture(played=false){
    body=null;shown=stand.visible=false
    loader.retire()
    const done=exitDone;exitDone=exitProgress=null;done?.(played)
  }
  function clearBlast(){blast?.dispose();blast=null}
  function update(here,player,dt,shot,party=false,scan=false,motion=true,gone=false,departing=false,meeting=null){
    atOldPost=!!(here&&!gone&&!meeting&&!party&&!shot&&!scan)
    // On a saved departure, never respawn him just to replay a cut. When his
    // real rig was in the previous shot, send him through the actual opening.
    // The post and the courtyard are mutually exclusive marks of one actor.
    // Keep the ordinary proximity/tier lifetime: no second resident and no
    // loading Juzo merely because the distant story flag changed.
    if(gone&&here&&meeting){
      clearBlast()
      const d=Math.hypot(player.x-meeting.x,player.z-meeting.z),level=Math.abs(player.y-meeting.y)
      if(d<43&&level<4)prepare();else if(d>53||level>=rise)loader.retire()
      stand.position.set(meeting.x,meeting.y,meeting.z)
      shown=stand.visible=d<43&&level<4&&!!mixer&&stand.children.length>0
      if(shown){
        cold=false
        if(active!==clips[2]){active?.stop();active=clips[2].reset().play()}
        mixer.update(dt);stand.rotation.y=Math.atan2(player.x-meeting.x,player.z-meeting.z)
      }
      return
    }
    if(gone){
      clearBlast()
      if(!here||!shown||!departing||!mixer||!motion||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        finishDeparture();return
      }
      const x0=post.x-1.28,z0=post.z-.74,dx=wall.edge.x-x0,dz=wall.edge.z-1.1-z0,dist=Math.hypot(dx,dz)
      const before=leaving
      leaving=Math.min(dist,leaving+Math.min(dt,.12)*3)
      if(leaving>before)exitProgress?.(leaving)
      if(leaving>=dist){finishDeparture(true);return}
      // Matching skeleton but no baked run: use the shared gait, never a
      // different character or a sliding unanimated model.
      try{body??=flatRun(mixer.getRoot(),gaits.juzo)}
      catch{finishDeparture();return}
      if(active!==clips[0]){active?.stop();active=clips[0].reset().play()}
      mixer.update(dt);body(leaving)
      stand.position.set(x0+dx*leaving/dist,0,z0+dz*leaving/dist);stand.rotation.y=Math.atan2(dx,dz)
      stand.visible=true;return
    }
    if(leaving){leaving=0;stand.position.set(post.x-1.28,0,post.z-.74)}

    // Back from a battle: the resident always goes back to his authored mark.
    if(!here){stand.visible=false;shown=false}
    else if(!leaving)stand.position.set(post.x-1.28,0,post.z-.74)
    if(!shot)clearBlast()
    const distance=Math.hypot(player.x-post.x,player.z-post.z)
    const height=Math.abs(player.y),near=here&&height<4&&distance<43
    if(near)prepare()
    // A different floor can be directly below the post. Unsubscribe there,
    // but keep the stair lip (4 m to one full storey) and horizontal buffer warm.
    // Outside field play the same resident belongs to the pending/playing assist.
    else if(here&&!shot&&!party&&(height>=rise||distance>53))loader.retire()
    stand.visible=near&&!!mixer&&stand.children.length>0&&!shot?.offscreen
    shown=stand.visible
    if(!stand.visible)return
    if(atOldPost&&postModel){postFrusta=stationFrusta(postModel);postModel=null}
    cold=false
    const next=clips[shot?1:wall.open?2:0]
    if(active!==next){
      active?.stop()
      active=next.reset().play()
    }
    if(head&&nod)head.rotation.x-=nod
    if(shot)mixer.setTime(shot.t)
    else mixer.update(dt)
    // Fujino stands to Juzo's right. A single glance from face to feet and
    // back is layered over Carry; never modify the shared authored clip.
    lookTime=scan?Math.min(1,lookTime+dt/1.2):0
    nod=scan?(motion ? .35*Math.sin(Math.PI*lookTime)**2 : .1):0
    if(head&&nod)head.rotation.x+=nod
    stand.rotation.y=shot?2.48-.66*fade(shot.t,0,1.7):party?1.78:wall.open?1.06:2.48
  }
  function frame(cam,shot,showWall,party=false,cue=''){
    if(!shot&&['dust','look','point','depart'].includes(cue)){
      const fov=Math.max(52,2*Math.atan(1.2/cam.aspect)*180/Math.PI)
      if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
      // Stay on the floor of the post, south of the breached north wall.
      cam.position.set(post.x+.54,1.64,post.z+1.48)
      if(cue==='look')cam.lookAt(post.x-.53,1.49,post.z-1.15)
      else cam.lookAt(wall.edge.x,1.6,wall.edge.z)
      cam.updateMatrixWorld();return
    }
    if(!shot){
      // Room 637's south wall is 3.8 m from the centre and its shelving
      // projects inward to 1.98 m. Stage in the open aisle, with space for
      // the active portrait at the left even if either mesh is still loading.
      const wide=party||showWall
      const fov=wide?Math.max(50,2*Math.atan(1.3/cam.aspect)*180/Math.PI):48
      if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix()}
      if(wide){
        cam.position.set(post.x+1.6,1.83,post.z+1.8)
        cam.lookAt(post.x+.15,1.27,post.z-1.04)
      }else{
        cam.position.set(post.x+.87,1.73,post.z-1.72)
        cam.lookAt(post.x-1.28,1.35,post.z-.74)
      }
      cam.updateMatrixWorld()
      return
    }
    if(!mixer||shot?.offscreen){
      cam.position.set(post.x+.54,1.64,post.z+1.48)
      cam.lookAt(wall.edge.x,1.79,wall.edge.z)
      cam.updateMatrixWorld()
      return
    }
    const t=shot?.t||0,wide=shot?.motion?fade(t,.65,3.78):+showWall
    const impact=shot?.motion?fade(t,4.32,4.35)*fade(t,4.72,4.35):0
    cam.position.set(post.x+1.25+wide*.88,1.78+.36*wide+.047*impact*Math.sin(61*t),post.z-1.57+wide*4.46)
    cam.lookAt(post.x-1.29+1.32*wide,1.24+.05*wide,post.z-.89-wide*1.13)
    cam.updateMatrixWorld()
  }
  function volley(trip,effect,sway){
    // The system preference can change while the game is open. Snapshot it for this shot.
    const motion=sway&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const offscreen=!stand.visible,release=offscreen?3.94:4.235,impact=4.32
    function shot(dt){
      const prev=shot.t
      shot.t+=Math.min(dt,.12)
      if(offscreen){
        shot.flight=clamp((shot.t-release)/(impact-release))
        wall.aim=shot.t<impact?shot:null
      }
      if(prev<release&&shot.t>=release)effect('release')
      if(prev<impact&&shot.t>=impact&&trip.finishBarracks('breach')){effect('critical');hit=true}
      if(hit){
        blast.age=shot.t-impact
        shot.blaze=motion?blastLight(shot.t-impact):0
      }
      return shot.t>=6.6
    }
    let hit=false
    shot.t=shot.blaze=0
    shot.volley=true
    shot.motion=motion
    shot.offscreen=offscreen
    clearBlast()
    blast=breachBlast(layer,wall,motion)
    return shot
  }
  // A courtyard actor can be the very same resident, at the same apparent
  // distance and playing Unarmed. Its placement, not its name, owns this gate.
  function startPostRender(player,ordinary){
    if(atOldPost&&postFrusta&&shown&&stand.visible&&!leaving&&!exitDone&&(active===clips[0]||active===clips[2])&&
       stand.position.distanceToSquared(player)>144&&ordinary())return postFrusta.enter()
  }
  return {startPostRender,hideForInsert(){shown=stand.visible=false},bindWall(next){wall=next},blocks,update,frame,volley,afterDeparture,assist,rehearse,prepare,parkForPractice:loader.parkForPractice,get loadState(){return loader.loadState},get ready(){return loader.loadState==='ready'}}
}
