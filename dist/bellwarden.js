import * as T from './vendor/three.js'
import {characterModel} from './character-model.js'
import {V,ellipsoid,tube,join,fade} from './geometry.js'

// Frame numbers in the authored 30 Hz takes. Resolve the bell and blade
// separately, preserving equal-time targets and the battle's hit stop.
const ram=['Ram',34,16],echo=['Echo',49,15,31],last=['LastBell',72,26,40]
const moves={
  bell_slash:['DragSlash',36,17],bell_guard:['Guard',28,11],bell_ram:ram,bell_echo:echo,
  raid_bellwarden_pursuit:ram,phase_1:['Tolling',44,21],phase_2:echo,phase_3:last,bell_burst:last
}
function score(clip){
  const [move,frames,first,second]=moves[clip.id]||moves.bell_slash
  const impact=first/30,cadence=second?(second-first)/30:.206
  for(const hit of clip.hits)hit.at=impact+Math.round((hit.at-clip.impact)/.206)*cadence
  Object.assign(clip,{move,impact,cadence,ram:move==='Ram'||move==='Echo',span:frames/30,last:clip.hits.at(-1)?.at??impact})
}

function silhouette(){
  const parts=[ellipsoid(0,1.22,0,.46,.39,.29),ellipsoid(0,1.5,.1,.16,.21,.14),
    ellipsoid(.48,1.28,.07,.29,.32,.29),tube([[-.52,.88,.14],[-.82,.51,.42],[-1.03,.07,.67]],.106)]
  for(const s of [-1,1])parts.push(
    tube([[s*.12,1.54,.13],[s*.32,1.62,.1],[s*.46,1.76,.02]],.047),
    tube([[s*.19,.98,0],[s*.3,.55,.11],[s*.38,.14,0]],.165),
    tube([[s*.37,1.31,0],[s*.56,1.04,-.06],[s*.53,.84,.17]],.136))
  const mesh=new T.Mesh(join(parts),new T.MeshStandardMaterial({color:0x25203c,emissive:0x160d21}))
  mesh.layers.enable(2)
  return mesh
}

// Radial cracks stay at the point of the sword as the giant recovers.
function cracks(){
  const points=[]
  for(let ray=0;ray<13;ray++){
    const a=ray*2.4,length=.83+.35*Math.sin(59*ray)
    let x=0,z=0
    for(let i=1;i<=5;i++){
      const angle=a+.091*Math.sin(17*ray+21*i),r=length*i/5
      const u=r*Math.cos(angle),v=r*Math.sin(angle),w=.017*(1-i/6)
      const dx=w*Math.sin(a),dz=w*Math.cos(a)
      points.push(x-dx,0,z+dz,x+dx,0,z-dz,u-dx,0,v+dz, u-dx,0,v+dz,x+dx,0,z-dz,u+dx,0,v-dz)
      x=u;z=v
    }
  }
  return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3))
}

export function bellwarden(read,coat,pulse,ash,temper){
  const root=new T.Group(),proxy=silhouette()
  root.add(proxy)
  let fire,hurt=-1,previous=0,wasLow=0,stand=-10
  const skin=characterModel('raid_bellwarden',root,on=>{proxy.visible=!on},mat=>{
    coat(mat)
    if(mat.name==='Fire')fire=mat
  },read)
  const blade={family:'greatsword',start:V(),end:V(),power:0}
  const light=(geometry,color)=>{
    const m=new T.Mesh(geometry,new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending}))
    m.visible=false;m.layers.enable(2)
    root.add(m)
    return m
  }
  const rings=[.966,.988,.993].map(inner=>light(new T.RingGeometry(inner,1,80),0xffc356))
  const fissure=light(cracks(),0xff6928),point=V()
  const bone=(name,out)=>skin.scene?.getObjectByName(name)?.getWorldPosition(out)
  skin.start()
  function pose(t,prep,lunge,hit=0,dead=0,stun,dissolve=0,move='',beat,aim,stage=0,low=0,shatter,frame,q=null){
    if(hit>previous)hurt=t
    pulse.value=hit*hit;ash.value=Math.max(dissolve,fade(dead,.76,1))
    // A phase change can release the entire shield in one tick. Preserve the rise.
    if(low<wasLow&&wasLow>=.99&&low<.99)stand=t
    if(move||low>wasLow||hit>previous)stand=-10
    previous=hit
    wasLow=low
    if(dead){move='Fall';q=dead*1.18}
    else if(t-stand<32/30){move='Recover';q=(38+(t-stand)*30)/70}
    else if(low>0&&!move){move='Recover';q=25*low/70}
    else if(!move&&t-hurt<.7){move='Hurt';q=(t-hurt)/.7}
    const energy=move==='LastBell'?fade(q,.05,.39)*(1-fade(q,.6,.93)):move==='Kindle'?Math.sin(Math.PI*q):0
    temper.value=(stage>=2?.25:0)+energy*.68
    if(fire)fire.emissiveIntensity=(1.36+.23*Math.cos(t*4)+4.2*energy)*(1-dead)
    if(proxy.visible)proxy.rotation.x=.1*(prep||0)-.2*(lunge||0)+.36*dead
    skin.sample(move||'Idle',t,q==null?null:Math.min(.99999,q))
    blade.power=0
    for(const ring of rings)ring.visible=false
    fissure.visible=false
  }
  function perform(clip,t,fx,audio){
    const {move,impact}=clip,age=t-impact
    const slash=move==='DragSlash'?17:move==='Echo'?31:move==='LastBell'?40:0
    const dt=t-slash/30
    if(slash&&dt>-.22&&dt<.135&&bone('Blade',blade.start)&&bone('SwordTip',blade.end))
      blade.power=.94*fade(dt,-.22,-.08)*(1-fade(dt,.02,.135))
    if(move==='Guard'||move==='DragSlash'||age<0)return
    if(!clip.tolled){
      clip.tolled=true
      audio.effect('toll')
      if(!bone('Toll',point))root.localToWorld(point.set(.47,1.33,.51))
      fx.bang(point,0xffb238,true,'ward')
      root.worldToLocal(point)
      for(const ring of rings){
        ring.position.copy(point)
        ring.rotation.x=.6
      }
    }
    for(const [i,ring] of rings.entries()){
      const f=(age-.058*i)/.49
      ring.visible=f>=0&&f<1
      if(!ring.visible)continue
      ring.scale.setScalar(.19+f*(move==='LastBell'?1.53:1.14))
      ring.material.opacity=(1-f)**1.8
    }
    if(move!=='LastBell'||dt<0)return
    if(!clip.cracked){
      clip.cracked=true
      if(!bone('SwordTip',point))root.localToWorld(point.set(0,0,1.72))
      point.y=.062
      fx.bang(point,0xff961e,true,'floor');fx.shock(point,0xffce68,true)
      fissure.position.copy(root.worldToLocal(point))
      audio.effect('collapse')
      return true
    }
    fissure.visible=true
    fissure.scale.setScalar(.12+1.6*fade(dt,0,.23))
    fissure.material.opacity=1-fade(dt,.37,.95)
  }
  return {root,pose,score,blade,perform,warning:'Kindle',setback:1.72,lordScale:3.08,height:1.83,lift:0,shade:.52,energy:0xff8822,
    eyeLevel:.063,reach:3.43,
    approach({ram,impact},t){
      return ram?fade(t,impact*.45,impact)*(1-fade(t,impact+.045,impact+.43)):0
    },
    frameGiant(pos,target,clip,t,narrow,entry){
      const rear=clip.move==='LastBell'?fade(t,.23,.92)*(1-fade(t,1.195,1.5)):0
      const slam=clip.move==='LastBell'?fade(t,1.16,1.37)*(1-fade(t,1.74,2.35)):0
      const lift=.95-.36*narrow
      target.x+=1.48*rear*(1-narrow)
      target.y+=1.08*rear-lift-.66*slam
      pos.y+=.58*slam-.22
      pos.sub(target).multiplyScalar(.78+.16*narrow+.22*rear+.08*entry).add(target)
    },
    eyes(p){return bone('Head',p)||root.localToWorld(p.set(0,1.44,.15))},
    style:{key:'bellwarden',heavy:true,ranged:false},get filmSkin(){return skin},refreshSkin:skin.refresh,
    release(){
      skin.stop();fire=null
      for(const part of [proxy,fissure,...rings]){part.material.dispose();part.geometry.dispose()}
      root.removeFromParent()
    }}
}
