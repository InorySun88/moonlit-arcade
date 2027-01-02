import * as T from './vendor/three.js'
import {V,PI,sin,cos,fade} from './geometry.js'

// Pick contacts from the actual receipt. Each 日炎 pair shares one gauge transfer.
// Shorter plays keep the closing hit. Neither the motion nor the tail speeds up.
function channelRoutine(film,clip,day){
  const count=clip.track.beats.length,frames=clip.channel?.frames
  const paired=day&&(count>10||frames?.[2]&&frames[1].sun===frames[2].sun)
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
  function draw(f,motion){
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
    fx(frame,motion)
    if(motion){
      const kick=(finish?.053:.015)*Math.exp(-age*.42)
      cam.position.x+=kick*sin(age*2.25)
      cam.position.y+=kick*cos(age*2.46)
      cam.lookAt(focus)
    }
  }
  return {routine,draw,place,target,fixedFacing,still,height:3.63*.391,accents:(f,cam)=>accents(f,cam,target,age)}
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
