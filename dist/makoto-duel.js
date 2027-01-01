import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {V,rings,ellipsoid,tube,join,fade} from './geometry.js'

// Each row is the move, length in frames, stopping distance and blade contacts
// in the 30 fps source. The last cut of Eclipse pauses above the target.
const cut=['Cut',50,2.13,13.5],wingCut=['WingCut',40,2.13,13.5]
const plunge=['Plunge',110,1.22,49,63],eclipse=['Eclipse',98,2.07,17.5,26.5,35.5,45,76]
const attacks={
  makoto_cut:cut,makoto_riposte:['Riposte',56,2.13,13.5,31],makoto_plunge_burst:plunge,
  makoto_wing_cut:wingCut,makoto_aerial:['Aerial',60,2.12,13.5,23.5,39.5],makoto_eclipse_burst:eclipse,
  phase_1:plunge,phase_2:['Arc',75,2.21,37],phase_3:eclipse
}
function score(clip){
  const [move,frames,reach,...contacts]=attacks[clip.id]||(clip.phase==='special'?wingCut:cut)
  const impact=contacts[0]/30
  for(const hit of clip.hits){
    const index=Math.round((hit.at-clip.impact)/.206)
    hit.at=(contacts[index]??contacts.at(-1))/30
  }
  Object.assign(clip,{move,reach,impact,last:contacts.at(-1)/30,span:frames/30,contacts})
}

// Keep a target in the hall even when neither texture set is available.
function silhouette(){
  const parts=[rings([[.1,.38,.26,-.1],[1,.16,.13,0],[1.56,.31,.15,0],[1.79,.09,.08,0]],12),
    ellipsoid(0,1.91,0,.14,.2,.15),tube([[.32,1.08,0],[1.14,.65,.51],[1.99,.32,1.08]],.019)]
  for(const side of [-1,1]){
    parts.push(ellipsoid(side*.27,1.63,0,.17,.12,.18),
      tube([[side*.29,1.61,0],[side*.34,1.3,-.057],[side*.36,1.04,.026]],.081))
  }
  const mesh=new T.Mesh(join(parts),new T.MeshStandardMaterial({color:0x242033,emissive:0x100e21}))
  mesh.layers.enable(2)
  return mesh
}

export function makotoDuel(root,read,coat,pulse,ash,temper){
  const proxy=silhouette(),blade={start:V(),end:V(),light:0}
  let hurt=-10,prior=0,wasLow=0,rising=false,breakAt=null,recoverAt=null,fallFrom=null
  root.add(proxy)
  const skin=characterModel('makoto_duel',root,on=>{
    proxy.visible=!on
    if(!on)return
    // Keep the authored reach of the AC blade when the actor changes detail.
    const scene=skin.scene
    scene.scale.setScalar(1.64/1.5)
    scene.getObjectByName('BlackWing').visible=scene.getObjectByName('LeftWing_00').scale.x>.0001
  },coat,read)
  skin.start()
  function pose(t,prep=0,lunge=0,hit=0,dead=0,stun=0,dissolve=0,move='',beat,aim,stage=0,low=0,shatter,frame,q=null){
    if(hit>prior)hurt=t
    prior=hit
    pulse.value=hit*hit
    ash.value=Math.max(dissolve,fade(dead,.72,1))
    if(low!==wasLow)rising=low<wasLow
    wasLow=low
    // Break is a complete 64-frame take: knees down at 23; back on his feet
    // at 64. The explicit rise cue owns its clock, not the already-cleared HP/shield state.
    if(move==='Recover'){
      recoverAt??=breakAt??-1
      if(recoverAt>=0){move='Break';q=recoverAt+(1-recoverAt)*(q??0)}
      else {move='Idle';q=null}
    }else recoverAt=null
    if(!dead)fallFrom=null
    if(dead){
      // Fall starts standing. Frame 32 of its 40 is the matching low posture.
      // Blend even the wing, face and cloth out of the last *visible* Break
      // sample. An ordinary standing kill still uses the entire Fall.
      if(!fallFrom&&stun&&breakAt!=null)fallFrom={name:stage>=2?'WingBreak':'Break',at:breakAt,
        start:32/40*Math.min(1,breakAt*64/23),weight:1}
      move='Fall';q=Math.min(1,dead*1.2)
      if(fallFrom){fallFrom.weight=1-fade(q,0,.24);q+=fallFrom.start*(1-q)}
    }
    else if(!move&&low>0){move='Break';q=(rising?64-36*low:23*low)/64}
    else if(!move&&t-hurt<14/30){move='Hurt';q=(t-hurt)*30/14}
    else if(!move)move='Idle'
    if(stage>=2&&['Idle','Cut','Break','Hurt','Guard','Fall'].includes(move))move='Wing'+move
    breakAt=move==='Break'||move==='WingBreak'?q:null
    temper.value=move==='Ascend'?-.8*Math.sin(Math.PI*q):stage>=2?-.27:0
    if(proxy.visible)proxy.rotation.x=.06*prep-.21*lunge+.84*dead
    skin.sample(move,t,q==null?null:Math.min(.99999,q),fallFrom)
    const scene=skin.scene
    if(!scene)return
    const wing=scene.getObjectByName('LeftWing_00').scale.x>.0001
    scene.getObjectByName('BlackWing').visible=wing
    if(q!=null&&move!=='Ascend'){
      const tip=scene.getObjectByName('BladeTip')
      tip.parent.getWorldPosition(blade.start)
      tip.getWorldPosition(blade.end)
      blade.color=move==='Eclipse'?0xffb473:wing?0xb789ff:0x81dfff
    }
  }
  return {root,pose,score,blade,height:2.17,lift:0,shade:.68,energy:0xa989ff,
    eyes(point){
      const head=skin.scene?.getObjectByName('Head')
      return head?head.localToWorld(point.set(0,.025,.075)):root.localToWorld(point.set(0,1.91,.104))
    },
    style:{key:'makoto_duel',heavy:false,ranged:false},get filmSkin(){return skin},refreshSkin:skin.refresh,
    release(){
      skin.stop()
      proxy.geometry.dispose();proxy.material.dispose()
      root.removeFromParent()
    }}
}
