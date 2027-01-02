import {practicePose} from './character-model.js'
import {Vector3,Vector4,Box3} from './vendor/three.js'

// Skip the middle of the flight between matching views of the airborne target.
const shortFlight=[589,609]

// Inclusive display frames in the shipped, retargeted films. Keep the source
// clocks intact (including hit stops). Cuts enter an existing camera change.
const films={
  tsubaki:{
    fps:30,
    takes:[
      [[126,225,1.25],[475,691,1.3]],
      [[78,225,1],[347,691,1.1]],
      [[0,691,1]]
    ],
    // Each projectile starts a new hit reaction. Keep the approved gallery
    // contact markers intact; combat Lv3 also settles landing and the final
    // blast as separate hits during this same film.
    contacts:[
      [188,'slash','light'],[204,'kick','heavy'],
      ...[285,292,296,300,303,310,317,322,326,329,332,337].map(f=>[f,'swordWave','light']),
      [363,'slash','light'],[373,'slash','light'],[381,'slash','light'],[389,'slash','heavy'],
      [403,'slash','heavy'],[422,'slash','light'],[431,'slash','light'],[443,'slash','light'],
      [460,'thrust','heavy'],[533,'cleave','heavy']
    ]
  },
  fujino:{
    fps:60,
    takes:[
      // Lv1 cuts from the fifth contact's follow-through to the launch.
      // Lv2 retains the full charge and all three swings. Both stop on
      // the planted sword, before the portrait cut and wall engraving.
      [[0,388,1.75],[564,579,1],[580,shortFlight[0]-1,1.65],[shortFlight[1],715,1.65]],
      [[0,715,1]],
      [[0,855,1]]
    ],
    contacts:[
      [139,'rise','heavy'],[195,'drop','heavy'],[241,'slash','light'],
      [285,'drop','heavy'],[366,'rise','heavy'],[531,'sweep','light'],
      [548,'sweep','light'],[572,'launch','heavy']
    ]
  }
}

export function partnerFilm(id,level,combat=false){
  if(!Object.hasOwn(films,id)||!Number.isInteger(level)||level<1||level>3)
    throw new RangeError('Unknown partner film')
  const {fps,takes,contacts}=films[id]
  const activeContacts=combat&&id==='tsubaki'&&level===3
    ?[...contacts,[637,'groundImpact','heavy'],[660,'finishBlast','heavy']]:contacts
  const cues=[]
  let duration=0
  const segments=takes[level-1].map(([first,last,speed])=>{
    const start=duration,rate=fps*speed
    for(const [frame,move,strength] of activeContacts)if(frame>=first&&frame<=last)
      cues.push({frame,move,strength,at:start+(frame-first)/rate})
    duration+=(last-first+1)/rate
    return {first,last,speed,start,end:duration}
  })
  function frameAt(seconds){
    if(!(seconds>=0&&seconds<duration))return null
    const s=segments.find(row=>seconds<row.end)
    return Math.min(s.last,s.first+Math.floor((seconds-s.start)*fps*s.speed+1e-7))
  }
  return {fps,segments,cues,duration,frameAt}
}

// Both films accept the same loaded character skin, or a battle actor
// containing that skin. A bare root cannot supply Idle and recoil.
function checkSkin(skin){
  if(!skin?.scene?.isObject3D||!skin.scene.parent||typeof skin.sample!=='function'||typeof skin.reel!=='function')
    throw new TypeError('Expected a mounted character skin with scene, sample and reel')
}
function borrow(skin,clip){
  const actor=skin.scene
  const sampler=clip&&skin.filmSampler?.(clip)
  return {skin:sampler||skin,actor,draw(render){
    checkSkin(skin)
    if(skin.scene!==actor)throw new Error('Partner film actor changed')
    const parent=actor.parent,index=parent.children.indexOf(actor),visible=actor.visible
    const restore=practicePose(actor)
    try{
      actor.visible=true
      return render()
    }finally{
      sampler?.reset()
      restore()
      actor.visible=visible
      if(actor.parent!==parent)parent.add(actor)
      const current=parent.children.indexOf(actor)
      if(current!==index){
        parent.children.splice(current,1)
        parent.children.splice(index,0,actor)
      }
      actor.updateWorldMatrix(true,true)
    }
  }}
}

// The Lv3 cut before a target is chosen. One reel serves every cast of a fight;
// its owner disposes of it, not the takes.
export async function partnerReel(id,renderer,tier,signal){
  let foe
  const victim={get scene(){return foe.scene},sample:(...a)=>foe.sample(...a),reel:(...a)=>foe.reel(...a)}
  const film=id==='fujino'
    ?await (await import('./fujino/film.js')).lionOath(renderer,signal,victim)
    :await (await import('./tsubaki-flurry.js')).thornFlurry(tier==='lite',true,signal,false)
  return {film,aim(skin){foe=skin}}
}

// Presentation only. The caller owns playback time and settlement. All loans
// end synchronously on each draw, even if the caller skips or aborts mid-shot.
export async function loadPartnerFilm(id,level,renderer,skin,signal,foe,combat=false,reel){
  const take=partnerFilm(id,level,combat),lion=id==='fujino'
  signal.throwIfAborted()
  checkSkin(skin)
  if(skin.scene.userData.cast?.id!==id)throw new TypeError('Wrong partner skin')
  const enemy=foe?.skin??foe
  if(enemy!=null){
    checkSkin(enemy)
    let hasMesh=false
    enemy.scene.traverse(o=>{
      if(!o.isMesh)return
      hasMesh=true
      if(lion&&!(foe?.combatBody?[].concat(o.material).every(m=>m?.emissive?.isColor||m?.isMeshBasicMaterial&&m.color?.isColor):o.material?.emissive?.isColor))throw new TypeError('Unsupported opponent material')
    })
    if(!hasMesh)throw new TypeError('Missing opponent mesh')
    if(enemy.scene.getObjectById(skin.scene.id)||skin.scene.getObjectById(enemy.scene.id))
      throw new TypeError('Partner and target must be separate actors')
  }
  if(foe?.height!==undefined&&(!Number.isFinite(foe.height)||foe.height<=0))
    throw new TypeError('Invalid target height')
  const hero=borrow(skin,lion?'Oathbreaker':null)
  const rival=enemy==null?null:borrow(enemy,'Idle')
  let target
  if(rival&&!lion){
    const height=foe.height??new Box3().setFromObject(rival.actor,true).getSize(new Vector3()).y
    if(!Number.isFinite(height)||height<=0)throw new TypeError('Invalid target height')
    target={root:rival.actor,height,reaction:rival.skin,combatBody:foe?.combatBody===true}
  }
  reel?.aim(rival?.skin)
  const film=reel?reel.film:lion
    ?await (await import('./fujino/film.js')).lionOath(renderer,signal,rival?.skin,{withLion:level===3,flightCut:level===1?shortFlight:null})
    :await (await import('./tsubaki-flurry.js')).thornFlurry(skin.tier==='lite',!!target,signal,false)
  let closed=false,drawing=false
  function dispose(){
    if(closed)return
    closed=true
    signal.removeEventListener('abort',dispose)
    if(!drawing&&!reel)film.dispose()
  }
  if(signal.aborted){dispose();signal.throwIfAborted()}
  signal.addEventListener('abort',dispose,{once:true})
  const viewport=new Vector4()
  return {...take,dispose,draw(seconds,motion=true){
    const frame=take.frameAt(seconds)
    if(closed||drawing||frame===null)return false
    const output=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel()
    renderer.getViewport(viewport)
    function render(){
      if(lion)return film.draw(hero.skin,frame/take.fps,false,motion)
      film.render(renderer,hero.actor,target,frame,motion)
      return true
    }
    drawing=true
    try{
      return hero.draw(()=>rival?rival.draw(render):render())
    }finally{
      drawing=false
      renderer.setRenderTarget(output,face,mip)
      renderer.setViewport(viewport)
      if(closed&&!reel)film.dispose()
    }
  }}
}
