import * as T from './vendor/three.js'
import {PI,V,sin,cos,fade} from './geometry.js'
import {createFoe} from './foes.js'
import {isLord,enemyId} from './rpg.js'
import {contact} from './magic.js'

export function fieldEvents(scene,map,trip,kit,tex){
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
  for(const y of [.052,.39])block(box,precious,0,y,0,1.01,.056,.584)
  cover.position.set(0,.444,-.282)
  const lid=(x,width,r,m)=>part(cover,new T.CylinderGeometry(r,r,width,20,1,false,-PI*.5,PI).rotateZ(PI/2).rotateX(-PI/2),m,x,0,.282)
  lid(0,.981,.282,wood)
  for(const s of [-1,1])for(const d of [.276,.462]){
    lid(d*s,.058,.294,precious)
    block(box,precious,d*s,.207,0,.058,.371,.585)
    for(const y of [.109,.332])part(box,new T.SphereGeometry(.014,8,6),warm,d*s,y,.294)
  }
  block(box,precious,0,.35,.304,.147,.197,.061)
  part(box,new T.OctahedronGeometry(.058),warm,0,.357,.342)
  part(token,kit.star.clone().scale(.078,.178,.088),warm,0,0,0)
  part(token,new T.TorusGeometry(.134,.006,5,30),precious,0,0,0)
  const beam=new T.PointLight(0xffac42,1,3.67,1.6)
  gifts.add(beam)
  let lord=null,previous=null,opened=false,hideAt=0,placement=V()
  let revision=-1,checkTime=0,reason='',chest=false
  const findSpot=(tile,player,yaw)=>{
    const p=V()
    for(const a of [.38,-.38,.08,.89,-.91,1.72,2.61]){
      p.set(player.x+2.29*sin(yaw+a),0,player.z-2.29*cos(yaw+a))
      if(map.at(p.x,p.z)!==tile||!map.clear(p.x,p.z,.57))continue
      placement.set(p.x,map.floor(p.x,p.z),p.z)
      return
    }
    placement.set(tile.x,tile.h,tile.z)
  }
  function update(view,t,player,yaw){
    const active=view==='walk'
    const tile=map.at(player.x,player.z,player.y)
    if(!trip.active||!active||!tile||tile.tower){
      gifts.visible=false
      if(lord)lord.root.visible=false
      return
    }
    const room=trip.current()
    if(tile!==previous){
      previous=tile
      const isBoss=isLord(room)
      if(lord&&(!isBoss||lord.node!==tile.id)){
        lord.release();lord=null
      }
      if(isBoss&&!lord){
        lord=createFoe(enemyId(room),tex)
        lord.node=tile.id
        scene.add(lord.root)
      }
      if(isBoss){
        const f=tile.zone.focus
        placement.set(f.x+1.28,tile.h,f.z+2.68)
      }else if(trip.prompt()==='开启宝箱'){
        findSpot(tile,player,yaw)
        box.rotation.y=PI-yaw
      }
      opened=false;hideAt=0
    }
    if(revision!==trip.revision||lord&&t>=checkTime){
      revision=trip.revision;checkTime=t+1
      chest=!lord&&trip.prompt()==='开启宝箱'
      reason=lord?trip.bossReason():''
      if(lord){
        const text=document.querySelector('#journey .guide')
        if(text&&!trip.error)text.textContent=reason
      }
    }
    if(chest)opened=true
    else if(opened){
      hideAt=t
      opened=false
    }
    const opening=hideAt?fade(t-hideAt,0,.54):0
    const visible=lord?!reason:chest||hideAt&&t-hideAt<1.91
    gifts.visible=!!visible
    if(lord)lord.root.visible=!!visible
    if(!visible)return
    gifts.position.copy(placement)
    shade.position.set(0,.017,0)
    shade.scale.set(lord?2.41:1.96,1.55,1)
    box.visible=token.visible=!!(!lord)
    if(lord){
      lord.root.position.copy(placement)
      lord.root.rotation.y=Math.atan2(player.x-placement.x,player.z-placement.z)
      lord.pose(t)
      beam.position.set(0,1.11,.47)
      beam.color.setHex(lord.energy)
      beam.intensity=.244+.141*sin(t*2.17)
    }else{
      token.position.set(0,1.07+.051*sin(t*2.65)+.54*opening,0)
      token.rotation.y=t*1.61
      token.scale.setScalar(1-fade(opening,.64,1))
      cover.rotation.x=-opening*1.81
      beam.position.set(0,.59,.19);beam.color.setHex(0xffad4a)
      beam.intensity=.39+.085*sin(t*2.14)+1.17*sin(opening*PI)
      box.scale.setScalar(hideAt?1-fade(t-hideAt,1.51,1.91):1)
    }
  }
  gifts.visible=false
  return update
}
