import * as T from './vendor/three.js'
import {defineGait,wear} from './locomotion.js'

// Only the non-saving technical tour uses these shared body-driver exercises.
// The test has no weapon, card, damage, enemy, authored attack or encounter.
// Flat-stage, rehearsable motion demonstrates whether a particular skin can
// follow the common body solver before a boss and its choreography are defined.
const modes=[
  {en:'Stance',zh:'待机',duration:2,still:0,pose:()=>({})},
  {en:'Shallow wind-up / swing',zh:'轻蓄势／挥击',duration:2.4,still:1,pose:t=>{
    // A full wind-up lowers the long coat through the floor. Keep only a
    // shallow rehearsal until authored coat clearance is available.
    const wind=.05*triangle(t,.1,.65,1),strike=triangle(t,.65,1,1.5),follow=triangle(t,1,1.35,2.1)
    return {wind,cut:strike,swing:strike,follow}
  }},
  {en:'Hit reaction',zh:'受击',duration:1.5,still:.4,pose:t=>({hit:triangle(t,.12,.4,1.15)})}
  // Full down/recovery is intentionally not offered: this coat needs its own
  // clearance choreography (see #432). A stance test is not a boss attack.
]
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const triangle=(t,start,peak,end)=>t<=peak?smooth((t-start)/(peak-start)):smooth((end-t)/(end-peak))
export function sharedPreviewPose(index,age,animated){
  const m=modes[index]
  return m.pose(animated?Math.max(0,age)%m.duration:m.still)
}
const gait=defineGait('standing combat preview',{groundBoots:true})
export function standingCombatPreview(skin,driver){
  let selected=0,started=0,scene,fit,plate,failed=false
  const rest=new T.Vector3(),aim=new T.Vector3(),swing=new T.Quaternion()
  // These are diagnostic markers at the existing hand bones, not invented
  // weapon anchors. Keep them separate from the disposable tier model.
  const markers=new T.Group(),point=new T.Vector3()
  const geometry=new T.SphereGeometry(.022,10,8)
  const hands=['right hand','left hand'].map((name,i)=>{
    const dot=new T.Mesh(geometry,new T.MeshBasicMaterial({color:i?0x00ddff:0xffcd40,depthTest:false,depthWrite:false}))
    dot.name='Shared motion test · '+name;dot.renderOrder=100;markers.add(dot);return {name,dot}
  })
  markers.visible=false;driver.root.add(markers)
  function fitCurrent(){
    const current=skin.scene
    if(scene!==current){
      scene=current;fit=null;failed=false
      plate=scene?.getObjectByName('Pauldron')
      if(scene)try{fit=wear(driver,scene,gait,{clips:true})}
      catch(error){failed=true;console.warn('Shared motion test unavailable:',error)}
    }
    return fit
  }
  return {
    next(t){selected=(selected+1)%modes.length;started=t},
    label(txt){
      return txt('TECH TEST · ','技术测试 · ')+
        (failed?txt('Rig unsupported','骨架不兼容'):txt(modes[selected].en,modes[selected].zh))+' · E'
    },
    draw(t,animated){
      const body=fitCurrent()
      markers.visible=!!body
      if(!body)return false
      const age=t-started,clock=animated?Math.max(0,age)%modes[selected].duration:0
      const pose=sharedPreviewPose(selected,age,animated)
      driver.combat(clock,pose)
      body.fight()
      // Makoto's rigid plates and upper arm share a socket on the clavicle.
      // Follow the lift without forearm twist, sliding clear of the collar.
      if(plate){
        const arm=body.bones['left arm']
        rest.copy(body.bones['left elbow'].position).normalize()
        aim.copy(rest).applyQuaternion(arm.quaternion)
        swing.setFromUnitVectors(rest,aim)
        plate.quaternion.identity().slerp(swing,.86)
        const lift=point.crossVectors(rest,aim).length()
        plate.position.copy(arm.position).addScaledVector(aim,.07*lift)
        plate.position.x+=.03*lift
        // The driver rolls a weapon through the cut. Makoto is unarmed.
        // Keep the fist in line with the forearm through the follow-through.
        if(pose.cut||pose.follow)body.bones['right hand'].quaternion.slerp(swing.identity(),Math.min(1,pose.cut+pose.follow))
      }
      scene.updateWorldMatrix(true,true)
      for(const {name,dot} of hands){
        body.bones[name].getWorldPosition(point)
        markers.worldToLocal(point);dot.position.copy(point)
      }
      return true
    },
    hide(){markers.visible=false},
    stop(){markers.removeFromParent();geometry.dispose();for(const {dot} of hands)dot.material.dispose();scene=fit=plate=null}
  }
}
