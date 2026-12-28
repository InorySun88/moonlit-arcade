// Fittings carried off the hip. The shared gait owns the clock, torso, legs,
// skirt drape, and the mapping of a footprint to a measured outsole.
import * as T from './vendor/three.js'

// A new walk after combat uses the same subclips and mixer bindings.
const layers=new WeakMap()
export function nagiTravel(model,clips,mixer,under){
  if(!['Idle','Walk','Run','Draw','Sheathe'].every(k=>clips.has(k))||!model.getObjectByName('RightHanger'))return
  const arms=/^(Asanagi|Yunagi|(?:Right|Left)(?:Arm|Forearm|Hand|Clavicle|Fold|Swing|Flex|Radius|Carpal(?:Mid|Base)?|Hilt|Heel|Deltoid|Flounce|Palm_[^.]+))\./
  const bodies=[],hands=[]
  for(const name of ['Idle','Walk','Run','Draw','Sheathe']){
    const clip=clips.get(name)
    const play=held=>{
      if(!layers.has(clip))layers.set(clip,new Map())
      const options=layers.get(clip)
      if(!options.has(held))options.set(held,new T.AnimationClip(name,clip.duration,clip.tracks.filter(k=>arms.test(k.name)===held)))
      const action=mixer.clipAction(options.get(held))
      action.play();action.paused=true;action.weight=0
      return action
    }
    if(bodies.length<3)bodies.push(play(false))
    hands.push(play(true))
  }
  const at=(action,amount,u)=>{action.weight=amount;action.time=u*action.getClip().duration}
  const ease=(v,a,b)=>T.MathUtils.smoothstep(v,a,b)
  const hips=model.getObjectByName('Pelvis'),spine=model.getObjectByName('Spine'),chest=model.getObjectByName('Chest')
  const folds=hips.children.filter(o=>o.isBone&&o.name.startsWith('Gore_')).map(o=>[o,o.position.clone()])
  const knot=model.getObjectByName('BowHinge'),thigh=model.getObjectByName('LeftThigh'),shin=model.getObjectByName('LeftShin')
  const knees=['Right','Left'].map(s=>[model.getObjectByName(s+'Patella'),model.getObjectByName(s+'Shin')]).filter(([a,b])=>a&&b)
  const crossbar=new T.Vector3(1,0,0)
  const blades=['Asanagi','Yunagi'].map(k=>model.getObjectByName(k))
  const hangers=['RightHanger','LeftHanger'].map(k=>model.getObjectByName(k))
  const shoulders=['RightClavicle','LeftClavicle','RightDeltoid','LeftDeltoid'].map(k=>model.getObjectByName(k))
  const sample=key=>clips.get('Draw').tracks.find(a=>a.name===key)?.createInterpolant()
  const upper=sample('Spine.quaternion'),thorax=sample('Chest.quaternion'),rib=sample('Chest.position')
  const G=new T.Matrix4(),F=new T.Matrix4(),P=new T.Matrix4(),S=new T.Matrix4()
  const seatShift=[new T.Matrix4(),new T.Matrix4()],swing=new T.Matrix4(),reach=new T.Matrix4()
  const p=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(),one=new T.Vector3(1,1,1)
  // A sheathed dagger is rigid relative to the pelvis even while the hand swings.
  const seats=[
    new T.Matrix4().compose(new T.Vector3(-.16506075,.10629662,-.01062211),new T.Quaternion(-.0318972,.3582888,-.92938999,-.08274031).normalize(),one),
    new T.Matrix4().compose(new T.Vector3(.16506076,.10629659,-.01062211),new T.Quaternion(.92938997,.08274031,.0318972,-.35828883).normalize(),one)]
  for(const bone of [...shoulders,...blades,...hangers])under.push({bone,p:bone.position.clone(),q:bone.quaternion.clone()})
  let u=1,last
  return {bodies,weight(t,w,r,phase){
    const move=w+r>.025,dt=last===undefined?1/60:Math.min(.07,Math.max(0,t-last))
    if(last===undefined&&w+r>.6)u=0
    last=t
    u=T.MathUtils.clamp(u+dt*(move?-1:1)/.75,0,1)
    const carry=1-ease(u,0,.098),idle=ease(u,.91,1),dash=w+r>0?r/(w+r):0
    at(hands[0],idle,t/hands[0].getClip().duration%1)
    at(hands[1],carry*(1-dash),phase)
    at(hands[2],carry*dash,phase)
    at(hands[3],move?0:1-idle-carry,u)
    at(hands[4],move?1-idle-carry:0,1-u)
  },place({stairs=0,speed=0,climb=0}){
    // Keep the ends of the short pleats clear of the belt on high steps.
    for(const [o,{x,y,z}] of folds){
      const edge=o.position,front=ease(edge.y,.005,.087)*ease(z,.028,.078)
      edge.z+=front*Math.max(0,z+(y<-.06?.064:.003)-edge.z)
      edge.y+=front*(y<-.06?.006:.002)
      edge.x+=Math.sign(x)*ease(Math.abs(x),.111,.166)*ease(z,.017,.046)*.006
    }
    // The driver can raise a knee further than the reference clip on stairs.
    // Use its solved angle for the ribbon on the left of the belt.
    if(knot&&shin&&thigh){
      p.copy(shin.position).applyQuaternion(thigh.quaternion)
      knot.quaternion.setFromAxisAngle(crossbar,-.95*Math.max(0,Math.atan2(p.z,-p.y)-.446))
    }
    // The common foot solver may have adjusted the bend after sampling.
    for(const [cap,lower] of knees)cap.quaternion.identity().slerp(lower.quaternion,.5)
    if(u===1)return
    const hold=ease(u,.022,.107)*(1-ease(u,.56,.99))
    // Tip around the hangers, with blade and hand in the same frame.
    const open=1-ease(u,.50,.91)
    const rise=stairs*ease(speed+.23*climb,2.26,3.28)*(1-ease(u,.24,.404))
    swing.makeRotationX(.161*open+.049*rise)
    for(let i=0;i<2;i++){
      const hook=hangers[i]
      const anchor=p.copy(hook.position).applyMatrix4(swing)
      hook.position.x+=(i?1:-1)*((.012+.008*ease(u,.05,.16))*open+.003*rise)
      hook.position.y+=.016*rise
      hook.position.z-=.013*open+.005*rise
      hook.quaternion.premultiply(q.setFromRotationMatrix(swing))
      seatShift[i].copy(swing).setPosition(p.subVectors(hook.position,anchor))
    }
    if(hold){
      // Match the authored shoulder sockets in hip space while reaching for
      // the guards. Both hands pass from the sheaths to the shared torso.
      const at=u*clips.get('Draw').duration
      spine.updateMatrix();chest.updateMatrix()
      G.multiplyMatrices(spine.matrix,chest.matrix).invert()
      F.compose(spine.position,q.fromArray(upper.evaluate(at)),one)
      P.compose(rib?p.fromArray(rib.evaluate(at)):chest.position,q.fromArray(thorax.evaluate(at)),one)
      F.multiply(P)
      for(let i=0;i<shoulders.length;i++){
        const bone=shoulders[i]
        reach.multiplyMatrices(G,seatShift[i%2]).multiply(F)
        bone.updateMatrix();P.multiplyMatrices(reach,bone.matrix).decompose(p,q,scale)
        const mix=i<2?hold:hold*.43
        bone.position.lerp(p,mix);bone.quaternion.slerp(q,mix)
        if(i>=2){
          const lift=hold*ease(u,.092,.28)*(1-ease(u,.461,.69))
          bone.position.y+=.013*lift
          bone.position.z+=.009*lift
        }
      }
    }
    if(u>.21)return
    for(const [i,blade] of blades.entries()){
      blade.parent.updateWorldMatrix(true,false)
      S.copy(blade.parent.matrixWorld).invert().multiply(hips.matrixWorld).multiply(seatShift[i]).multiply(seats[i])
      S.decompose(blade.position,blade.quaternion,scale)
    }
  }}
}
