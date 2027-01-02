import * as T from './vendor/three.js'
import {V,PI,sin,cos,fade} from './geometry.js'

// Pick contacts from the actual paid plan. 日炎 can double a snapshot
// segment even at a partial gauge after switching weapons. Equal gauge
// frames no longer identify a pair: neither attack spends or transfers slots.
// Shorter plays keep the closing hit. Neither the motion nor the tail speeds up.
function channelRoutine(film,clip,day){
  const count=clip.track.beats.length,copies=clip.channel?.copies
  const paired=day&&copies===2
  if(copies!==1&&!paired||paired&&count%2)throw Error('双刀付费段数不符')
  const priority=day?[294,114,181,156,260,147,194,254,171,121]:[314,61,157,294,115,282,129,305,101,285]
  const chosen=priority.slice(0,paired?Math.ceil(count/2):count).sort((a,b)=>a-b)
  const end=chosen.at(-1),times=paired?chosen.flatMap(f=>f===end?[f-3,f]:[f,f+3]).slice(-count):chosen
  if(times.length!==count)throw Error('双刀演出与攻击段数不符')
  return {family:'daggers',film,aerial:true,tail:((day?311:345)-end)/30,
    beats:times.map((frame,i)=>({frame,gap:0,shake:0,stop:0,plain:true,arc:null,knock:null,s:'nagi',left:!!(i%2)}))}
}

export function sunMoon({root,body,cam,focus,data,pose,grips,steel,effects},clip,film){
  const day=film==='Chilian',routine=channelRoutine(film,clip,day)
  root.name=day?'银绫 · 日影赤练':'银绫 · 月影一滴'
  const fx=effects(),target=V(),fixedFacing=new T.Quaternion()
  const still=day?[[7.84,3.18,1.16],[0,1.07,-.44],33]:[[9.45,3.68,1.16],[0,2.63,0],45]
  const faces=[],keys=['Blink','Resolve','Up','Breath']
  body.traverse(o=>{
    if(!o.morphTargetDictionary)return
    const grip=o.morphTargetDictionary.Grip
    if(grip!=null)o.morphTargetInfluences[grip]=1
    for(const [i,key] of keys.entries()){
      const index=o.morphTargetDictionary[key]
      if(index!=null)faces.push([o.morphTargetInfluences,index,i])
    }
  })
  for(const g of grips)g.scale.setScalar(.00494)
  let charge,wings
  if(!day){
    charge=steel.clone()
    grips[0].traverse(o=>{if(o.material===steel)o.material=charge})
    wings=new T.InstancedMesh(data.shapes[data.wing],new T.MeshStandardMaterial({
      color:0x95e7ff,emissive:0x265591,metalness:.32,roughness:.24,side:T.DoubleSide}),data.wingMax)
    wings.frustumCulled=false
    root.add(wings)
  }
  const echoes=echoCast(root,data,clip,cam,target)
  const accents=impacts(root,day,clip),tilt=new T.Quaternion(),right=V(1,0,0)
  let frame,age,finish
  function place(f){
    frame=data.frames[Math.min(data.frames.length-1,Math.round(2*f))]
    const path=frame[5],last=clip.hits.findLast(h=>h.at*30<=f+1e-7&&h.type==='damage')
    age=last?Math.max(0,f-last.at*30):1e3
    finish=last===clip.hits.at(-1)
    const reaction=fade(age,0,1.8)*fade(age,finish?22:11,3)
    target.fromArray(path)
    target.z+=(day?1:-1)*reaction*(finish?.14:.047)
    fixedFacing.fromArray(path,3).normalize().premultiply(tilt.setFromAxisAngle(right,-reaction*.052))
  }
  function draw(f,motion,gallery){
    pose(frame)
    const [,,,,hands,,enchanted,metal,morph]=frame
    for(const [values,index,i] of faces)values[index]=morph[i]
    for(const [i,g] of grips.entries()){
      g.visible=!!hands[i]
      if(!g.visible)continue
      g.position.fromArray(hands[i])
      g.quaternion.fromArray(hands[i],3).normalize()
    }
    if(wings){
      charge.emissive.setHex(enchanted?0x238cc4:0)
      wings.count=metal.length/16
      wings.instanceMatrix.array.set(metal)
      wings.instanceMatrix.needsUpdate=true
    }
    let zoom=1
    if(motion){
      // Make room for the flanks around a paid contact without speeding up the shot.
      if(echoes.count){
        const weight=fade(closest(f,clip.impacts),22,8),crowd=echoes.count>2
        zoom+=weight*Math.max(0,(crowd?5.35:4.35)/cam.position.distanceTo(focus)-1)
        cam.position.lerp(focus,1-zoom)
        if(crowd){cam.position.y+=weight*.42;focus.y+=weight*.42}
        cam.position.y=Math.max(.32,cam.position.y)
      }
      // The lunar pullback also crosses the opposite row of gallery banners.
      if(gallery&&cam.position.x< -5.55){
        const k=(focus.x+5.55)/(focus.x-cam.position.x)
        cam.position.lerp(focus,1-k)
        cam.fov=360/PI*Math.atan(Math.tan(cam.fov*PI/360)/k)
      }
      const kick=(finish?.053:.015)*Math.exp(-age*.42)
      cam.position.x+=kick*sin(age*2.25)
      cam.position.y+=kick*cos(age*2.46)
      cam.lookAt(focus)
    }
    fx(frame,motion,cam.position,zoom)
  }
  // Both fixed aspect ratios need an eye inside the gallery pillars at ±4.55.
  // The open court retains the original wide view.
  const galleryStill=day?[[5.55,2.57,.69],[0,1.07,-.20],49]:[[5.65,2.12,.68],[0,1.53,0],83,1]
  return {routine,draw,place,target,fixedFacing,still,galleryStill,height:3.63*.391,
    ...echoes,accents:(f,cam)=>accents(f,cam,target,age)}
}

const closest=(f,hits)=>hits.reduce((d,h)=>Math.min(d,Math.abs(f-30*h.at)),Infinity)

// Use the same source frame as each delayed contact. The existing mirror owns
// its body, bones, purple materials and two swords; no second rig, particle
// pack or attack receipt is created. Restore the borrowed
// nodes on a normal finish, skip and battle exit alike.
function echoCast(stage,data,clip,cam,target){
  const active=[],turn=new T.Quaternion(),up=V(0,1,0),hip=V(),offset=V(),side=V()
  function bindEchoes(party){
    const ids=clip.sync||[],actors=ids.length?party.filmCast(ids):[]
    for(const [i,a] of actors.entries()){
      const contacts=clip.impacts.filter(h=>h.shadow===ids[i]&&!h.refund)
      if(!a||!contacts.length)continue
      const owner=a.root,rig=owner.getObjectByName('YinlingRig'),body=rig?.parent
      if(!body)continue
      const bones=data.names.map(n=>rig.getObjectByName(n))
      if(bones.some(n=>!n))continue
      // A hero can have switched to daggers since this image was summoned.
      a.pose()
      const hands=['RightWeapon','LeftWeapon'].map(n=>rig.getObjectByName(n)?.getObjectByName('Yinling · daggers'))
      const restore=[owner.position.clone(),owner.quaternion.clone(),owner.scale.clone(),owner.visible],borrowed=[]
      for(const node of [body,...hands])if(node){
        borrowed.push([node,node.parent,node.position.clone(),node.quaternion.clone(),node.scale.clone(),node.visible])
        owner.add(node);node.position.set(0,0,0);node.quaternion.identity()
      }
      body.scale.setScalar(1/data.scale)
      rig.position.set(0,0,0);rig.quaternion.identity()
      const skeleton=body.children.find(o=>o.isSkinnedMesh)?.skeleton
      skeleton?.pose()
      // Stretch a unit diagonal from this image's blade to the moving mark.
      const thread=new T.Line(new T.BufferGeometry().setFromPoints([V(),V(1,1,1)]),
        new T.LineBasicMaterial({color:0xb699ff,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
      thread.visible=false
      stage.add(thread)
      active.push({i,a,owner,body,bones,hands,borrowed,restore,contacts,thread,phase:clip.shadowPhases[i]})
    }
  }
  function drawEchoes(age,pending){
    if(!active.length)return
    side.set(1,0,0).applyQuaternion(cam.quaternion).setY(0).normalize()
    for(const {i,owner,body,bones,hands,contacts,thread,phase} of active){
      thread.visible=false
      if(!owner.parent)continue
      // A tick can cross both the throw and 一滴's disappearance. Display
      // the consumed contact's authored pose once, then resume the phase clock.
      const landed=pending?.findLast(([h])=>h.shadow===owner.name&&!h.refund)?.[0]
      const at=landed?.at??age,gap=closest(at*30,contacts)
      const sample=data.frames[Math.max(0,Math.round((at-phase)*60))],joints=sample[0]
      owner.visible=gap<10&&!!joints
      if(!owner.visible)continue
      // Fan out on either side of the framed target. Keep the leading pair
      // clear of the hero and stagger up to three more in the second row.
      const scale=(i<2?.8:.69)*fade(gap,10,6),sign=i%2?1:-1
      hip.fromArray(joints).multiplyScalar(1/data.scale).setY(0)
      offset.fromArray(sample[5]).sub(hip)
      const along=Math.max(0,-sign*offset.dot(side))
      turn.setFromAxisAngle(up,Math.atan2(-sign*side.x,-sign*side.z)-Math.atan2(offset.x,offset.z))
      const height=i===4?1.29:i>=2?.86:.52*fade(along,.3,1.3)
      const flank=i===4?.19:sign*((i<2?1.1:.86)+along*.74)
      owner.position.copy(target).setY(height).addScaledVector(side,flank).addScaledVector(hip.applyQuaternion(turn),-scale)
      owner.quaternion.copy(stage.quaternion).multiply(turn)
      owner.scale.copy(stage.scale).multiplyScalar(scale)
      body.visible=true;bones[0].position.fromArray(joints)
      for(const [k,b] of bones.entries())b.quaternion.fromArray(joints,3+k*4).normalize()
      for(const [k,g] of hands.entries())if(g){
        const hand=sample[4][k];g.visible=!!hand
        if(hand){g.position.fromArray(hand);g.quaternion.fromArray(hand,3).normalize();g.scale.setScalar(.00494)}
      }
      const hit=landed||contacts.findLast(h=>h.at<=age),blade=hit&&hands[hit.step%2]
      if(blade?.visible&&(at-hit.at)*30<5){
        thread.visible=true
        thread.position.copy(blade.position).multiplyScalar(scale).applyQuaternion(turn).add(owner.position)
        thread.scale.subVectors(target,thread.position)
        thread.scale.y+=.73
        thread.material.opacity=.85*fade((at-hit.at)*30,5,0)
      }
      stage.localToWorld(owner.position)
      owner.updateMatrixWorld(true)
    }
  }
  function releaseEchoes(){
    for(const {a,owner,borrowed,restore:[pos,rot,scale,shown]} of active){
      for(const [node,parent,p,q,s,visible] of borrowed){
        parent.add(node);node.position.copy(p);node.quaternion.copy(q);node.scale.copy(s);node.visible=visible
      }
      a.pose();owner.position.copy(pos);owner.quaternion.copy(rot);owner.scale.copy(scale);owner.visible=shown;owner.updateMatrixWorld(true)
    }
    active.length=0
  }
  return {bindEchoes,drawEchoes,releaseEchoes,get count(){return active.length}}
}

// Only the hits the combat system delivered can light a new slash.
function impacts(root,day,clip){
  const light=new T.PointLight(day?0xff7b32:0x4daeff,0,2.8,2),chest=V(),toward=V()
  root.add(light)
  // Four overlapping ten-frame slashes plus the longer finisher.
  const cuts=Array.from({length:5},()=>{
    const ring=new T.Mesh(new T.RingGeometry(.97,1,56),new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false}))
    ring.rotation.x=-PI/2
    const line=new T.Mesh(new T.PlaneGeometry(2,.24),new T.ShaderMaterial({
      uniforms:{ink:{value:new T.Color()},age:{value:0}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
      vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`varying vec2 v;uniform vec3 ink;uniform float age;
        void main(){
          float x=v.x*2.-1.,k=1.-x*x,d=abs(v.y-.5-.14*x*x);
          float core=exp(-d*92.),glow=exp(-d*12.);
          gl_FragColor=vec4(vec3(1.,.91,.77)*core+ink*(glow+.1),k*(core+glow)*(1.-age));
        }`}))
    const debris=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    debris.frustumCulled=false
    debris.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(6*19),3))
    root.add(line,ring,debris)
    return {line,ring,debris}
  })
  return (f,cam,target,age)=>{
    chest.copy(target);chest.y+=.73
    toward.subVectors(cam.position,chest).normalize()
    light.position.copy(chest).addScaledVector(toward,.71)
    light.intensity=2.45*Math.exp(-age*.51)
    let n=0
    for(let i=clip.hits.length-1;i>=0&&n<cuts.length;i--){
      const h=clip.hits[i],last=i===clip.hits.length-1,u=(f-h.at*30)/(last?19:10)
      if(u>=1)break
      if(u<0||h.type!=='damage')continue
      const {line,ring,debris}=cuts[n++],boost=Math.sqrt((clip.channel?.powers[h.hit-1]??60)/60)
      const color=day?(i%2?0xffb336:0xff4521):i%2?0x94deff:0x44f5ef
      line.visible=debris.visible=true
      line.position.copy(chest).addScaledVector(toward,.64)
      line.position.y+=sin(2.9*i)*.18
      line.quaternion.copy(cam.quaternion)
      line.rotateZ((i%2?1:-1)*(.37+.52*(i%5)/4))
      line.material.uniforms.ink.value.setHex(color)
      line.material.uniforms.age.value=Math.sqrt(u)
      line.scale.setScalar((last?1.49:.83)*boost*(.39+.77*fade(u,0,.23)))
      ring.visible=target.y<.18
      ring.position.copy(target);ring.position.y=.025
      ring.material.color.setHex(color)
      ring.material.opacity=(1-u)**2*(last?.84:.33)
      ring.scale.setScalar((last?2.35:.84)*Math.sqrt(u))
      const p=debris.geometry.attributes.position
      debris.material.color.setHex(color);debris.material.opacity=(1-u)**1.7
      debris.position.copy(line.position)
      for(let z=0;z<19;z++){
        const q=z*15.43+i*1.29,r=boost*(.5+.5*sin(13.16*z+i))*(last?1.22:.84)
        for(let e=0;e<2;e++){
          const t=Math.max(0,u-.086*e),d=r*(.08+Math.sqrt(t))
          p.setXYZ(z*2+e,d*cos(q),d*sin(q)-.47*t*t,d*sin(q*7))
        }
      }
      p.needsUpdate=true
    }
    for(;n<cuts.length;n++){
      const {line,ring,debris}=cuts[n]
      line.visible=ring.visible=debris.visible=false
    }
    root.updateMatrixWorld(true)
  }
}
