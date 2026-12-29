import * as T from './vendor/three.js'
import {PI,V,sin,cos,fade} from './geometry.js'
import {createFoe} from './foes.js'
import {readCharacterModel} from './character-model.js'
import {trackFoeSheets} from './foe-sheets.js'
import {isLord,enemyId} from './rpg.js'
import {contact} from './magic.js'
import {outerChestSpot} from './outer-chests.js'
import {outerChestViews} from './outer-chest-view.js'

export function fieldEvents(scene,trip,kit,tex){
  let map=trip.map
  const warmSheets=trackFoeSheets(tex)
  const gifts=new T.Group(),box=new T.Group(),cover=new T.Group(),token=new T.Group()
  const shade=contact()
  scene.add(gifts)
  gifts.add(box,token,shade);box.add(cover)
  const precious=new T.MeshStandardMaterial({color:0xf0bd71,roughness:.28,metalness:.71,emissive:0x391807})
  const wood=new T.MeshStandardMaterial({color:0x8c1522,roughness:.42,metalness:.39,map:tex.brocade})
  const warm=new T.MeshBasicMaterial({color:new T.Color(3.1,1.61,.31)})
  function part(node,g,m,x,y,z){
    const obj=new T.Mesh(g,m)
    obj.position.set(x,y,z);node.add(obj);obj.layers.enable(2)
    return obj
  }
  const block=(node,m,x,y,z,w,h,d)=>part(node,new T.BoxGeometry(w,h,d),m,x,y,z)
  block(box,wood,0,.221,0,.982,.427,.561)
  block(box,warm,0,.447,0,.941,.021,.559)
  // These shapes belong to this prop; each fitting keeps its own mesh and transform.
  const rim=new T.BoxGeometry(1.01,.056,.584)
  for(const y of [.052,.39])part(box,rim,precious,0,y,0)
  cover.position.set(0,.444,-.282)
  const arch=(width,r)=>new T.CylinderGeometry(r,r,width,20,1,false,-PI*.5,PI).rotateZ(PI/2).rotateX(-PI/2)
  part(cover,arch(.981,.282),wood,0,0,.282)
  const band=arch(.058,.294),strap=new T.BoxGeometry(.058,.371,.585),stud=new T.SphereGeometry(.014,8,6)
  for(const s of [-1,1])for(const d of [.276,.462]){
    part(cover,band,precious,d*s,0,.282)
    part(box,strap,precious,d*s,.207,0)
    for(const y of [.109,.332])part(box,stud,warm,d*s,y,.294)
  }
  block(box,precious,0,.35,.304,.147,.197,.061)
  part(box,new T.OctahedronGeometry(.058),warm,0,.357,.342)
  part(token,kit.star.clone().scale(.078,.178,.088),warm,0,0,0)
  part(token,new T.TorusGeometry(.134,.006,5,30),precious,0,0,0)
  const beam=new T.PointLight(0xffac42,1,3.67,1.6)
  gifts.add(beam)
  const outer=outerChestViews(scene,box)
  let lord=null,champion=null,shownLesson=null,previous=null,opened=false,hideAt=0,placement=V()
  let revision=-1,checkTime=0,reason='',chest=false
  // Only the field copy waits behind the title or the duel. The live battle actor
  // is separate. Leave tier choice, loaded-body lifetime and fallback to characterModel.
  let holdModel=false,resumeModel=null
  function readFieldModel(id,tier,signal){
    if(!holdModel)return readCharacterModel(id,tier,signal)
    return new Promise((resolve,reject)=>{
      const abort=()=>{resumeModel=null;reject(signal.reason)}
      if(signal.aborted){abort();return}
      signal.addEventListener('abort',abort,{once:true})
      resumeModel=()=>{
        resumeModel=null;signal.removeEventListener('abort',abort)
        resolve(readCharacterModel(id,tier,signal))
      }
    })
  }
  const findSpot=(tile,player,yaw)=>{
    const stand=tile.chapelStand||tile.clockStand
    if(stand){
      placement.copy(stand)
      box.rotation.y=stand.yaw||0
      return
    }
    if(map.area.id===0){
      const spot=outerChestSpot(map,tile)
      if(spot){
        placement.set(spot.x,spot.y,spot.z)
        box.rotation.y=spot.yaw
        return
      }
    }
    box.rotation.y=PI-yaw
    const p=V()
    for(const a of [.38,-.38,.08,.89,-.91,1.72,2.61]){
      p.set(player.x+2.29*sin(yaw+a),0,player.z-2.29*cos(yaw+a))
      if(map.at(p.x,p.z,tile.h)!==tile||!map.clear(p.x,p.z,.57,0,tile.h))continue
      placement.set(p.x,map.floor(p.x,p.z,false,tile.h),p.z)
      return
    }
    placement.set(tile.x,tile.h,tile.z)
  }
  // Ordinary posts remain invisible. The opted-in Candle Altar lesson below
  // is a single authored exception, not a marker for patrols in general.
  function nearbyChampion(tile){
    if(trip.guardPost===tile&&tile.zone.champion)return tile
    for(const post of map.bossSites||[]){
      if(!post.zone.champion||Math.hypot(post.x-tile.x,post.z-tile.z)>16||trip.clearedBoss(post))continue
      if(post.zone!==tile.zone&&!map.arches.some(e=>e.cell===tile&&e.other.zone===post.zone||
        e.other===tile&&e.cell.zone===post.zone))continue
      if(map.clear((post.x+tile.x)*.5,(post.z+tile.z)*.5,.2,1.29,tile.h))return post
    }
  }
  // The arena owns a different actor. Release the consumed field-only model
  // before creating it; an opt-out also releases, but a map tour only hides it.
  function retireLesson(){
    if(!shownLesson||trip.lessonPost)return
    lord?.release();lord=shownLesson=previous=null;gifts.visible=false
  }
  // Move the loaded rig into the arena, including any in-flight quality change.
  function takeCourtBoss(){
    if(lord?.id!=='lord_0'||map!==trip.map)return
    const actor=lord
    lord=previous=null;gifts.visible=false
    return actor
  }
  function update(view,t,player,yaw,effect){
    retireLesson()
    map=trip.map
    const active=view==='walk'
    const tile=map.at(player.x,player.z,player.y)
    if(!trip.active||!active||!tile||tile.tower){
      outer.hide();gifts.visible=false
      previous=null
      // The arena builds a separate body. Do not hold two sets of skins on a quality switch.
      if((lord?.id==='lord_6'||lord?.id==='lord_0')&&(view==='duel'||view==='title')){
        lord.release()
        lord=null
      }else if(lord){
        lord.root.visible=false
        if(view==='title'||view==='duel')holdModel=true
      }
      return
    }
    warmSheets()
    outer.update(map,tile,player,trip)
    const room=trip.current()
    const post=trip.lessonPost,lesson=post&&(tile.id===0||tile===post)?post:null
    if(tile!==previous||lesson!==shownLesson||tile.zone.champion&&trip.guardPost===tile&&champion!==tile){
      previous=tile;shownLesson=lesson
      const isBoss=isLord(room)&&!trip.clearedBoss(tile)
      if(map.curtain?.court?.intact&&trip.state.bosses['0:26'])map.curtain.court.settle()
      const loot=trip.prompt()==='开启宝箱'
      champion=!isLord(room)&&!loot&&nearbyChampion(tile)
      const id=isBoss?enemyId(room):lesson?trip.sentryId(lesson):champion?champion.zone.champion.id:null
      if(lord&&lord.id!==id){
        lord.release();lord=null
      }
      if(id&&!lord){
        holdModel=false
        lord=createFoe(id,tex,id==='lord_0'?undefined:readFieldModel,{scene,trip,role:'field'})
        lord.id=id
        if(lord.lordScale)lord.root.scale.setScalar(lord.lordScale)
        scene.add(lord.root)
      }
      if(isBoss){
        const f=tile.zone.focus
        if(id==='lord_0')placement.set(f.x-3.35,tile.h,f.z-2.84)
        else if(lord.lordScale)placement.set(f.x+.43,tile.h,f.z+(map.area.id ? .64:2.87))
        else placement.set(f.x+(map.area.id ? .33 : 1.28),tile.h,f.z+(map.area.id ? -1.62 : 2.68))
      }else if(champion){
        placement.set(champion.x,champion.h,champion.z)
      }
      opened=false;hideAt=0;revision=-1
    }
    if(revision!==trip.revision||isLord(room)&&t>=checkTime){
      revision=trip.revision;checkTime=t+1
      chest=!lord&&trip.prompt()==='开启宝箱'
      reason=isLord(room)?trip.bossReason():''
      if(isLord(room)){
        const wait=document.querySelector('#journey .respawn')
        if(wait&&reason)wait.querySelector('i').textContent=reason.match(/\d+/)
        else wait?.remove()
        const challenge=document.querySelector('#journey [data-act="interact"]')
        if(challenge)challenge.hidden=!!reason||!trip.prompt()
      }
    }
    if(chest&&!opened){
      findSpot(tile,player,yaw)
      opened=true
    }else if(!chest&&opened){
      hideAt=t
      opened=false
    }
    const opening=hideAt?fade(t-hideAt,0,.54):0
    const visible=lord?!reason:chest||hideAt&&t-hideAt<1.91
    gifts.visible=!!visible
    if(lord){
      lord.root.visible=!!visible
      if(visible&&holdModel){holdModel=false;resumeModel?.()}
    }
    if(!visible)return
    const guard=lesson?trip.guardPose(lesson):champion&&trip.guardPose(champion)
    if(guard)placement.set(guard.x,guard.y,guard.z)
    gifts.position.copy(placement)
    shade.position.set(0,.017,0)
    shade.scale.set(lord?2.41:1.96,1.55,1).multiplyScalar(lord?.lordScale||1)
    box.visible=token.visible=!!(!lord)
    if(lord){
      lord.root.position.copy(placement)
      if(lord.style?.flying)lord.root.position.y+=.161+(guard?0:.063*sin(2*t))
      lord.root.rotation.y=guard?guard.yaw:Math.atan2(player.x-placement.x,player.z-placement.z)
      if(lord.fieldPose)lord.fieldPose(t,cos(yaw+lord.root.rotation.y)>.68,effect)
      else lord.pose(t)
      const scale=lord.lordScale||1
      beam.position.set(0,1.11*scale,.47*scale)
      beam.color.setHex(lord.energy)
      beam.intensity=(.244+.141*sin(t*2.17))*scale
    }else{
      token.position.set(0,1.07+.051*sin(t*2.65)+.54*opening,0)
      token.rotation.y=t*1.61
      token.scale.setScalar(1-fade(opening,.64,1))
      cover.rotation.x=-opening*1.81
      beam.position.set(0,.59,.19);beam.color.setHex(0xffad4a)
      beam.intensity=.39+.085*sin(t*2.14)+1.17*sin(opening*PI)
      box.scale.setScalar(hideAt?1-fade(t-hideAt,1.51,1.91):1)
    }
    if(lesson)return lord
  }
  // Allow old saves inside a new footprint to move outward. The footprint vanishes on defeat.
  const giant=()=>lord?.lordScale&&lord.root.visible&&map===trip.map
  function blocks(x,z,from){
    if(!giant())return false
    const d=(x-placement.x)**2+(z-placement.z)**2
    return d<(lord.id==='lord_0'?3.18:2.24)**2&&d<(from.x-placement.x)**2+(from.z-placement.z)**2
  }
  function tilt(player,yaw,radius,fov){
    if(!giant())return 0
    const x=placement.x-player.x,z=placement.z-player.z,d=Math.hypot(x,z)
    const facing=(x*sin(yaw)-z*cos(yaw))/Math.max(.01,d)
    const gaze=Math.atan2(lord.lordScale*(lord.id==='lord_0'?3.01:1.62)-1.36,d+radius)
    return fade(facing,.58,.94)*Math.max(0,.068+gaze-fov*PI/720)
  }
  gifts.visible=false
  return {update,retireLesson,takeCourtBoss,blocks,tilt}
}
