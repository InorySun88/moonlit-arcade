import * as T from './vendor/three.js'
import {V,fade} from './geometry.js'

// The dark lining faces inwards but shares a double-sided draw with the
// collar and cords. Only cull the back of the lining, once per installed rig.
function lineSkirt(scene){
  const trim=scene.getObjectByName('Edge_Cord_shadow')
  if(!trim?.isSkinnedMesh||Array.isArray(trim.material))return
  const g=trim.geometry,{position:p,normal:n,skinIndex:j}=g.attributes
  const inside=new Uint8Array(p.count)
  for(let i=0;i<p.count;i++){
    if(p.getX(i)*n.getX(i)+p.getZ(i)*n.getZ(i)>=0)continue
    if(trim.skeleton.bones[j.getX(i)].name.startsWith('Gore_'))inside[i]=1
  }
  const index=g.index.array
  let end=index.length
  for(let i=0;i<end;){
    const a=index[i],b=index[i+1],c=index[i+2]
    if(!inside[a]||!inside[b]||!inside[c]){i+=3;continue}
    end-=3
    index.copyWithin(i,end,end+3)
    index[end]=a;index[end+1]=b;index[end+2]=c
  }
  if(end===index.length)return
  const lining=trim.material.clone()
  lining.side=T.FrontSide
  trim.material=[trim.material,lining]
  g.addGroup(0,end,0);g.addGroup(end,index.length-end,1)
  g.index.needsUpdate=true
}

// The shared drape follows the thighs. Tsubaki's narrow skirt also has to
// clear a raised toe or a trailing heel, including in her planted whip clips.
export function fitBrocade(scene){
  const hem=scene.getObjectByName('Hem')
  if(!hem)return
  const pleats=hem.children.filter(b=>/^Gore_[2-7]_/.test(b.name)).map(b=>({
    p:b.position,base:V(),upper:b.name.startsWith('Gore_2_')
  }))
  const probes=[],probe=gap=>{
    const point={at:V(),gap,weight:0}
    probes.push(point)
    return point
  }
  const legs=['Right','Left'].map((side,i)=>({
    foot:scene.getObjectByName(side+'Foot'),sign:i?1:-1,
    knee:probe(.12),shin:probe(.115),toe:probe(.14),heel:probe(.16)
  }))
  if(!pleats.length||legs.some(l=>!l.foot))return
  lineSkirt(scene)
  // Hem sits 10 cm behind the centre of the rings in the bind pose.
  const centre=.1,inverse=new T.Matrix4(),boot=new T.Matrix4(),ankle=V()
  let active=false
  return {
    // The mixer skips constant keys. Hand it back the unadjusted pose.
    restore(){
      if(active)for(const {p,base} of pleats)p.copy(base)
      active=false
    },
    fit(stride,gait=0){
      hem.updateWorldMatrix(true,false)
      inverse.copy(hem.matrixWorld).invert()
      const flight=stride?fade(stride.stairs,0,.13):0
      const descent=flight?flight*fade(-stride.climb,.1,.55):0
      const braking=stride?.wish===0&&stride.climb<0?gait:0
      for(const {foot,sign,knee,shin,toe,heel} of legs){
        foot.updateWorldMatrix(true,false)
        boot.multiplyMatrices(inverse,foot.matrixWorld)
        ankle.setFromMatrixPosition(boot)
        knee.at.setFromMatrixPosition(foot.parent.matrixWorld).applyMatrix4(inverse)
        shin.at.lerpVectors(knee.at,ankle,2/3)
        heel.at.set(-sign*.009,-.126,-.034).applyMatrix4(boot)
        toe.at.set(sign*.053,-.112,.183).applyMatrix4(boot)
        // Keep the clip's silhouette for ordinary level strides.
        knee.weight=shin.weight=toe.weight=Math.max(flight,fade(gait,0,.35)*fade(sign*knee.at.x,.17,.21))
        // The last running step can trail behind the skirt even on the landing.
        const trailing=braking?braking*fade(centre-heel.at.z,.27,.35):0
        heel.weight=Math.max(flight,trailing,fade(sign*ankle.x,.18,.25))*fade(centre-ankle.z,.06,.18)
        if(knee.weight||heel.weight)active=true
      }
      if(!active)return
      // The trailing heel can swing above the third ring on a descent.
      // Ease the next ring up behind it, widening towards the sides only
      // on high steps. The waistband and normal level strides stay put.
      const high=descent?fade(Math.max(legs[0].heel.at.y,legs[1].heel.at.y),-.375,-.255):0
      for(const {p,base,upper} of pleats){
        base.copy(p)
        const x=p.x,z=p.z-centre,rear=descent?descent*fade(.17*high-z,0,.17):0
        if(upper&&!rear)continue
        const r=Math.hypot(x,z),margin=.1*rear*high
        let push=0
        for(const {at,gap,weight} of probes){
          if(!weight)continue
          const dx=at.x-x,dz=at.z-p.z,reach=(dx*x+dz*z)/r+gap+margin
          if(reach<=push)continue
          const across=fade(Math.abs(dx*z-dz*x)/r,.32,.14)
          push=Math.max(push,reach*weight*across*fade(Math.abs(p.y-at.y),.31,.06))
        }
        const offset=Math.min(.16*(1+rear),upper?push*rear:push),scale=offset/r
        if(upper)p.y+=.2*offset
        p.x+=x*scale;p.z+=z*scale
      }
    }
  }
}

// Gameplay owns the hit point. The authored braid is in the performer's
// planted frame, so its tip needs the arena target after the root has moved.
export function guideWhip(skin){
  const bindings=new WeakMap()
  let weight=0,elapsed=0,action=null
  return {
    restore(){
      action=null;weight=elapsed=0
      bindings.get(skin.scene)?.restore()
    },
    play(t,take){
      const scene=skin.scene
      if(!take)action=null
      if(!scene)return skin.play(t,take)
      if(!bindings.has(scene)){
        const strand=braid(scene)
        bindings.set(scene,strand)
        if(strand){
          skin.sample('briar_01',0);strand.draw=strand.read()
          skin.sample('Idle',0);strand.idle=strand.read()
        }
      }
      const s=bindings.get(scene),name=take?.[0]||'Idle'
      const entered=s&&name!==s.name
      if(entered){
        // A slow frame can skip the catch. Finish it before the idle blend
        // takes its offset from the last rendered hands and cord.
        if(s.name==='Return'&&!take)skin.play(t,['Return',6.6])
        s.prev=s.name
        s.name=name
        s.start=t-elapsed
        s.from=s.read()
      }
      // A new card can arrive halfway through gathering. The previous pose
      // must come from the rendered coil before yielding to the mixer.
      s?.restore()
      // Frame one can already be 70 ms into the card. Start the blend
      // at its scheduled time so the palm is free before release.
      if(entered&&take&&elapsed>0)skin.play(s.start,[name,0])
      skin.play(t,take)
      if(!s||!s.prev||s.prev==='Return')return
      const age=t-s.start,span=take ? .12 : .2
      if(age>=0&&age<span)s.hold(s.from,take&&name!=='Return'?s.draw:s.idle,fade(age,0,span))
    },
    sample(c,take){
      action=take?c:null
      weight=0
      elapsed=take?Math.min(.12,c.age):0
      if(!take)return take
      if(c.magic){
        const at=c.span*.486
        return [take[0],c.age<=at?1.93*fade(c.age,.121,at):1.93+4.67*fade(c.age,at,c.span*.74)]
      }
      if(!c.hits?.length)return take
      let near=Infinity,first=Infinity,last=-Infinity
      for(const h of c.hits)if(!h.follow&&h.type!=='heal'){
        near=Math.min(near,Math.abs(c.age-h.at))
        first=Math.min(first,h.at)
        last=Math.max(last,h.at)
      }
      if(!Number.isFinite(first))return take
      weight=fade(near,.044,0)
      // The storm finisher can produce several direct strokes, but has one
      // authored swing. Keep the wrist extended through the additional strokes.
      if(take[0]==='storm_09'&&last>first&&c.age>first){
        const hit=take[1]-(c.age-first)
        if(c.age>=last)return [take[0],hit+c.age-last]
        let left=first,right=last
        for(const h of c.hits)if(!h.follow&&h.type!=='heal'){
          if(h.at<=c.age)left=Math.max(left,h.at)
          else right=Math.min(right,h.at)
        }
        const span=right-left
        return [take[0],hit+span*Math.sin(2*Math.PI*(c.age-left)/span)/(2*Math.PI)]
      }
      // Coil has up to seven contacts. The shortest Briar heal also ends
      // before the palm closes. Only retime recovery after the last direct hit.
      const finish=take[0]==='coil_09' ? 2.957 : take[0]==='briar_07'&&c.span<1.092 ? 1.092 : 0
      if(finish&&c.age>last&&c.span>last){
        const dt=c.age-last
        const phase=dt+(finish-c.span)*dt*fade(dt,0,.2)/(c.span-last)
        weight=fade(phase,.042,0)
        return [take[0],last+phase]
      }
      if(c.age<first&&first>.12)return [take[0],Math.max(0,take[1]-.12)*first/(first-.12)]
      return take
    },
    aim(mark){
      const scene=skin.scene
      if(!scene?.visible)return
      const s=bindings.get(scene)
      if(mark)s?.bend(mark,weight,action)
      if(s&&s.name!=='Idle'&&s.name!=='Return')s.release()
      if(s&&mark)s.settle(action)
    }
  }
}

// On both rigs the grasp centre is 132.4 mm behind the ferrule in the
// right hand. Ease excess wrist bend out of the swing, retaining the roll.
const grasp=V(-.0408,-.0835,.0317).normalize(),down=V(0,-1,0),across=V()
const ease=new T.Quaternion(),straighten=new T.Quaternion()
export function steadyGrip(hand,weight){
  across.copy(grasp).applyQuaternion(hand.quaternion)
  const bend=across.angleTo(down)
  if(bend<=.55)return
  const limit=.55+.2*Math.tanh((bend-.55)*3)
  straighten.setFromUnitVectors(across,down)
  hand.quaternion.premultiply(ease.identity().slerp(straighten,weight*(1-limit/bend)))
}

// Lead with the shoulder, then unfold the casting arm. The other palm
// counterbalances only while open, yielding to the two turns on the catch.
function castWhip(scene){
  const get=n=>scene.getObjectByName(n)
  const ribs=get('Ribs'),neck=get('Neck'),arm=get('RightArm'),elbow=get('RightElbow'),hand=get('RightHand')
  const left=get('LeftArm'),lower=get('LeftElbow'),palm=get('LeftHand'),cup=get('LeftCup_Skin')
  const base=[ribs,neck,arm,elbow,hand,left,lower,palm].map(b=>({b,q:b.quaternion.clone()}))
  const q=new T.Quaternion(),r=q.clone(),old=q.clone(),local=q.clone(),dir=V(),up=V(0,1,0)
  const anchor=V(),axis=V(),ferrule=get('Lash2')
  let active=false
  function restore(){
    if(active)for(const {b,q} of base)b.quaternion.copy(q)
    active=false
  }
  function move(c,curve,start){
    if(!c||c.magic||!c.hits?.length)return
    const open=cup.morphTargetInfluences[0],free=fade(open,.15,.92)
    const guided=fade(open,.005,.13)*fade(c.age,.12,.16)
    if(!guided)return
    let lead=0,reach=0,load=0,hit=false
    for(const h of c.hits)if(!h.follow&&h.type==='damage'){
      const t=c.age-h.at
      lead=Math.max(lead,fade(t,-.225,-.072)*fade(t,.082,.001))
      reach=Math.max(reach,fade(t,-.172,-.016)*fade(t,.08,.003))
      load=Math.max(load,fade(t,-.34,-.215)*fade(t,-.098,-.205))
      hit=true
    }
    if(!hit)return
    for(const {b,q} of base)q.copy(b.quaternion)
    active=true
    const power=free*reach
    hand.worldToLocal(curve.localToWorld(anchor.copy(start.position)))
    hand.getWorldQuaternion(old)
    ribs.quaternion.multiply(q.setFromAxisAngle(up,free*(.22*lead-.12*load)))
    neck.quaternion.premultiply(q.invert()) // Keep the gaze on the original target.
    ribs.getWorldQuaternion(r).invert().multiply(scene.getWorldQuaternion(q))
    dir.set(-.27,-.27,.92).normalize().applyQuaternion(r)
    arm.quaternion.slerp(q.setFromUnitVectors(down,dir),power*.7)
    local.copy(arm.quaternion).invert().multiply(r)
    dir.set(.16,.13,.98).normalize().applyQuaternion(local)
    elbow.quaternion.slerp(q.setFromUnitVectors(down,dir),power*.7)
    hand.quaternion.copy(elbow.getWorldQuaternion(q).invert().multiply(old))
    steadyGrip(hand,guided)
    // Follow part of the torso turn with the open hand.
    r.slerp(q.identity(),.38)
    dir.set(.64,-.68,-.16-.38*lead).normalize().applyQuaternion(r)
    left.quaternion.slerp(q.setFromUnitVectors(down,dir),free)
    local.copy(left.quaternion).invert().multiply(r)
    dir.set(.56,-.21,.66-.43*reach+.2*dir.z).normalize().applyQuaternion(local)
    lower.quaternion.slerp(q.setFromUnitVectors(down,dir),free)
    palm.quaternion.slerp(q.setFromAxisAngle(dir.set(0,0,1),-2.86+.25*lead),free)
    curve.worldToLocal(hand.localToWorld(anchor))
    if(anchor.distanceToSquared(start.position)<1e-12)return
    curve.worldToLocal(ferrule.getWorldPosition(axis))
    axis.subVectors(anchor,axis)
    return anchor
  }
  // Once the last blow is clear the grip can travel toward the catching
  // hand. Do not force the wrist down over an upright forearm. The handle
  // keeps its authored orientation; the adjustment comes from the elbow.
  const fore=V(),handLine=V(),diff=V(),wanted=V(),previous=V()
  const gripWorld=q.clone(),parentWorld=q.clone()
  let after=0
  function settle(c,curve){
    if(c){
      let last=-Infinity
      if(!c.magic)for(const h of c.hits)if(!h.follow&&h.type==='damage')last=Math.max(last,h.at)
      after=Number.isFinite(last)?fade(c.age-last,.28,.435):0
    }
    if(!after)return
    const orient=scene.getWorldQuaternion(r).invert()
    elbow.getWorldQuaternion(q);fore.copy(down).applyQuaternion(q).applyQuaternion(orient)
    hand.getWorldQuaternion(gripWorld);handLine.copy(grasp).applyQuaternion(gripWorld).applyQuaternion(orient)
    const pitch=Math.atan2(fore.y,fore.z),handPitch=Math.atan2(handLine.y,handLine.z)
    // During the open-hand cross-body sweep the stock path is still inside
    // the silhouette. Lowering the elbow there would draw the fist through
    // the bodice. Yield until the catching palm is closing on its two loops.
    const closing=fade(cup.morphTargetInfluences[0],.085,.008)
    const amount=after*closing*fade(fore.y,.05,.45)*fade(fore.z,0,.22)*
      Math.min(.53,Math.max(0,(pitch-handPitch-.37)*.67))
    if(amount<.0001)return
    // A pitch about the performer's lateral axis keeps the side-to-side whip
    // silhouette: the hand moves forward and down, without rolling the handle.
    wanted.copy(fore).applyAxisAngle(dir.set(1,0,0),Math.min(amount,Math.max(0,pitch)))
    if(!active){for(const {b,q} of base)q.copy(b.quaternion);active=true}
    curve.worldToLocal(hand.getWorldPosition(previous))
    parentWorld.copy(arm.getWorldQuaternion(q)).invert().multiply(scene.getWorldQuaternion(r))
    fore.applyQuaternion(parentWorld);wanted.applyQuaternion(parentWorld)
    elbow.quaternion.premultiply(q.setFromUnitVectors(fore,wanted))
    hand.quaternion.copy(elbow.getWorldQuaternion(q).invert().multiply(gripWorld))
    return curve.worldToLocal(hand.getWorldPosition(diff)).sub(previous)
  }
  return {move,restore,axis,settle}
}

function braid(scene){
  const curve=scene.getObjectByName('KaeritogeCurve')
  if(!curve)return
  const joints=curve.children.filter(b=>/^Lash\d+$/.test(b.name)&&+b.name.slice(4)>=3)
    .sort((a,b)=>+a.name.slice(4)-(+b.name.slice(4)))
  const sparse=joints.some(b=>b.scale.y===.5)
  const rows=joints.filter(b=>!sparse||b.scale.y===.5).map(b=>({
    b,id:+b.name.slice(4),u:(+b.name.slice(4)-3)/157,p:V(),axis:V(),q:new T.Quaternion(),wave:V(),base:V(),line:V()
  }))
  const n=rows.length-1
  const stop=rows.findIndex(r=>r.id===46),end=rows[stop]
  if(!end||rows[0].u!==0||rows[n].u!==1)return
  const d=V(),e=V(),goal=V(),before=V(),after=V(),turn=new T.Quaternion()
  let active=false
  function length(scale){
    let sum=0
    for(let i=0;i<=n;i++){
      const r=rows[i]
      r.line.copy(r.base).addScaledVector(r.wave,scale)
      if(i)sum+=r.line.distanceTo(rows[i-1].line)
    }
    return sum
  }
  const coil=gather(scene,rows,end,sparse),stroke=castWhip(scene)
  function bend(mark,mix,c,from,to,t){
    const anchor=c&&stroke.move(c,curve,rows[0].b)
    if(!anchor&&!mix&&!from)return
    let rest=0
    for(let i=0;i<=n;i++){
      const {p,q,b}=rows[i]
      p.copy(b.position);q.copy(b.quaternion)
      if(i)rest+=p.distanceTo(rows[i-1].p)
      rows[i].arc=rest
    }
    // Preserve the first four stations rigidly at the ferrule. Keep the
    // animated deviations from the chord and solve their amplitude for length.
    if(from){
      coil.write(from,to,t)
      rest=from.length+(to.length-from.length)*t
      rows[0].b.position.copy(rows[0].base)
    }else{
      const a=rows[0].p,tip=rows[n].p,origin=anchor||a
      goal.lerpVectors(tip,curve.worldToLocal(e.copy(mark)),mix)
      d.subVectors(tip,a)
      e.subVectors(goal,origin).clampLength(0,rest-.0001)
      goal.addVectors(origin,e)
      turn.setFromUnitVectors(before.copy(d).normalize(),after.copy(e).normalize())
      for(const r of rows){
        r.wave.subVectors(r.p,a).addScaledVector(d,-r.u).applyQuaternion(turn)
        r.base.lerpVectors(origin,goal,r.u)
        // Leave the ferrule along its new axis before rejoining the wave.
        if(anchor&&r.id<11){
          const k=fade(r.id,11,4)
          r.base.lerp(e.copy(origin).addScaledVector(stroke.axis,r.id-3),k)
          r.wave.multiplyScalar(1-k)
        }
      }
      if(anchor){
        const joint=rows[0].b
        joint.position.copy(anchor)
        before.set(0,1,0).applyQuaternion(joint.quaternion)
        joint.quaternion.premultiply(turn.setFromUnitVectors(before,stroke.axis.normalize()))
      }
      for(const r of rows)r.f=(1-mix)*r.arc/rest+mix*r.u
      rest+=(3.81031847*157/160-rest)*Math.sqrt(mix)
    }
    let lo=from?-.7:0,hi=1
    while(hi<8&&length(hi)<rest)hi*=2
    for(let k=0;k<15;k++){
      const s=(lo+hi)/2
      if(length(s)<rest)lo=s
      else hi=s
    }
    const size=length((lo+hi)/2)
    let j=1,at=0
    for(let i=1;i<=n;i++){
      const {b,f:u}=rows[i]
      if(from){b.position.copy(rows[i].line);continue}
      let step=rows[j].line.distanceTo(rows[j-1].line)
      while(at+step<u*size&&j<n){at+=step;j++;step=rows[j].line.distanceTo(rows[j-1].line)}
      b.position.lerpVectors(rows[j-1].line,rows[j].line,(size*u-at)/Math.max(1e-9,step))
      // Re-spacing Lite's sparse controls cuts across the returning loops.
      // Preserve their shape past the outlet once the tip is free.
      if(anchor&&sparse)b.position.lerp(rows[i].line,(1-mix)*fade(rows[i].id,12,23))
    }
    for(let i=1;i<=n;i++){
      const prev=rows[i-1],next=rows[Math.min(i+1,n)]
      before.subVectors(next.p,prev.p).normalize()
      after.subVectors(next.b.position,prev.b.position).normalize()
      if(from&&rows[i].id>=52){
        before.set(0,1,0).applyQuaternion(rows[i].q)
        after.copy(rows[i].tangent)
      }
      rows[i].b.quaternion.premultiply(turn.setFromUnitVectors(before,after)).normalize()
    }
    active=true
  }
  // Return the precise mixer output before sampling again. The mixer skips
  // unchanged joints, including those at an action's final frame.
  function restore(){
    stroke.restore()
    if(!active)return
    for(const {p,q,b} of rows){b.position.copy(p);b.quaternion.copy(q)}
    active=false
  }
  const solve=separate(rows,sparse)
  function remember(){
    if(active)return
    for(const {b,p,q} of rows){p.copy(b.position);q.copy(b.quaternion)}
    active=true
  }
  // Component of the free length leaving the handle. Carry the ferrule
  // rigidly; the two turns held in the left palm and the tip do not move.
  function settle(c){
    const shift=stroke.settle(c,curve)
    if(!shift)return
    remember()
    // The first free length ends at the turn held by the left hand. Keep
    // its length as the outlet moves, without shifting either captured turn.
    const first=rows[0].b.position
    let length=0
    for(let i=0;i<=stop;i++){
      const r=rows[i]
      r.line.copy(r.b.position)
      if(i)length+=r.line.distanceTo(rows[i-1].line)
      const w=fade(r.id,46,5),u=(r.id-3)/43
      r.base.copy(r.line).addScaledVector(shift,w)
      r.wave.subVectors(r.line,e.lerpVectors(first,end.b.position,u))
        .multiplyScalar(fade(r.id,5,16)*fade(r.id,46,37))
    }
    function span(scale){
      let length=0
      for(let i=0;i<=stop;i++){
        const r=rows[i]
        r.b.position.copy(r.base).addScaledVector(r.wave,scale)
        if(i)length+=r.b.position.distanceTo(rows[i-1].b.position)
      }
      return length
    }
    let low=-.68,high=.85
    for(let i=0;i<9;i++){
      const mid=(low+high)/2
      if(span(mid)<length)low=mid;else high=mid
    }
    span((low+high)/2)
    for(let i=1;i<stop;i++){
      const prev=rows[i-1],next=rows[i+1],r=rows[i]
      before.subVectors(next.line,prev.line).normalize()
      after.subVectors(next.b.position,prev.b.position).normalize()
      r.b.quaternion.premultiply(turn.setFromUnitVectors(before,after))
    }
  }
  return {bend,restore,settle,release:()=>solve(remember),read:coil.read,hold:(a,b,t)=>bend(null,0,null,a,b,t)}
}

// Station 59 on the idle and 67 on a throw both rest in the same palm.
// Interpolate corresponding turns in hand space, then return to equal lengths.
function gather(scene,rows,end,sparse){
  const curve=scene.getObjectByName('KaeritogeCurve'),left=scene.getObjectByName('LeftHand'),right=scene.getObjectByName('RightHand')
  const L=new T.Matrix4(),R=new T.Matrix4(),inv=new T.Matrix4(),local=V(),tmp=V(),next=V(),dir=V()
  function hands(){
    curve.updateWorldMatrix(true,false);left.updateWorldMatrix(true,false);right.updateWorldMatrix(true,false)
    inv.copy(curve.matrixWorld).invert()
    L.multiplyMatrices(inv,left.matrixWorld);R.multiplyMatrices(inv,right.matrixWorld)
  }
  function read(){
    hands()
    L.invert();R.invert()
    const points=rows.map(({b,id})=>({
      id,l:b.position.clone().applyMatrix4(L),r:b.position.clone().applyMatrix4(R),
      dl:V(0,1,0).applyQuaternion(b.quaternion).transformDirection(L),
      dr:V(0,1,0).applyQuaternion(b.quaternion).transformDirection(R)
    }))
    function close(from,to){
      let best=1,at=from
      for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i]
        if(b.id<from||a.id>to)continue
        tmp.subVectors(b.l,a.l)
        const u=T.MathUtils.clamp(-a.l.dot(tmp)/tmp.lengthSq(),0,1)
        const d=tmp.multiplyScalar(u).add(a.l).lengthSq()
        if(d<best){best=d;at=a.id+(b.id-a.id)*u}
      }
      return at
    }
    return {points,length:points.slice(1).reduce((a,p,i)=>a+p.l.distanceTo(points[i].l),0),knots:[3,close(50,80),close(86,116),137,160]}
  }
  function lookup(out,{points},loc,direction){
    let j=1
    while(j+1<points.length&&points[j].id<loc)j++
    const a=points[j-1],b=points[j],u=(loc-a.id)/(b.id-a.id)
    direction.lerpVectors(a.dl,b.dl,u).transformDirection(L)
    const k=u*u*(3-2*u),len=(b.id-a.id)*.02381449*.5,h=len*(2*u-k)
    out.lerpVectors(a.r,b.r,k).addScaledVector(a.dr,(1-k)*h).addScaledVector(b.dr,k*(h-len)).applyMatrix4(R)
    tmp.lerpVectors(a.l,b.l,k).addScaledVector(a.dl,(1-k)*h).addScaledVector(b.dl,k*(h-len)).applyMatrix4(L)
    return out.lerp(tmp,fade(loc,9,49))
  }
  function write(from,to,t){
    hands()
    const knots=from.knots.map((a,i)=>a+(to.knots[i]-a)*t)
    const lift=sparse ? .0095*Math.sin(Math.PI*Math.sqrt(t)/(Math.sqrt(t)+Math.sqrt(1-t))) : 0
    let i=1
    for(const r of rows){
      while(i<4&&knots[i]<r.id)i++
      const u=(r.id-knots[i-1])/(knots[i]-knots[i-1])
      const at=({knots:k})=>k[i-1]+(k[i]-k[i-1])*u
      r.tangent??=V()
      lookup(r.base,from,at(from),r.tangent).lerp(lookup(next,to,at(to),dir),t)
      r.tangent.lerp(dir,t).normalize()
      if(lift&&r.id>46&&r.id<122){
        r.base.addScaledVector(local.set(.25,0,1).transformDirection(L),lift*fade(r.id,46,57)*fade(r.id,122,107))
      }
      r.wave.set(0,0,0)
    }
    for(const r of rows){
      if(r.id>=end.id)break
      const u=(r.id-3)/(end.id-3)
      r.wave.subVectors(r.base,local.lerpVectors(rows[0].base,end.base,u)).multiplyScalar(Math.sin(Math.PI*u))
    }
  }
  return {read,write}
}

// A loop can pass another one between two authored samples. Check the *skinned*
// cord, including the cubic spans between Lite controls, while it is free.
function separate(rows,sparse){
  const ray=new T.Ray(),edge=new T.Line3(),p=V(),q=V(),normal=V()
  const tube=Array.from({length:161},(_,i)=>{
    const u=i/160
    return {v:V(),r:.01046*(1.083-.593*u-.362*fade(u,.947,1))}
  })
  const slots=[]
  if(sparse)for(let j=1;j<rows.length;j++){
    const a=rows[j-1],b=rows[j],n=b.id-a.id
    for(let i=0;i<n;i++){
      const u=i/n,k=Math.round(255*u*u*(3-2*u))/255,h=(2*u-k)*n
      slots.push({a,b,k,out:tube[a.id+i].v,m:.011907245*(1-k)*h,w:.011907245*k*(h-n)})
    }
  }
  function locate(){
    if(!sparse){
      for(const r of rows)tube[r.id].v=r.b.position
      return
    }
    for(const r of rows)r.axis.set(0,1,0).applyQuaternion(r.b.quaternion)
    for(const {a,b,k,out,m,w} of slots){
      out.lerpVectors(a.b.position,b.b.position,k).addScaledVector(a.axis,m).addScaledVector(b.axis,w)
    }
    tube[160].v.copy(rows.at(-1).b.position)
  }
  return function release(save){
    for(let pass=0;pass<8;pass++){
      locate()
      let worst=0,x,y
      for(let i=3;i<157;i++){
        const a=tube[i].v,b=tube[i+1].v
        ray.origin.copy(a);ray.direction.subVectors(b,a)
        const len=ray.direction.lengthSq()
        ray.direction.normalize()
        for(let j=i+3;j<160;j++){
          const c=tube[j].v,d=tube[j+1].v
          if(a.distanceToSquared(c)>.0064)continue
          ray.distanceSqToSegment(c,d,p,q)
          if(p.distanceToSquared(a)>len){p.copy(b);edge.set(c,d).closestPointToPoint(b,true,q)}
          const delta=tube[i].r+tube[j].r+.0018-p.distanceTo(q)
          if(delta<=worst)continue
          worst=delta;x=i+.5;y=j+.5;normal.subVectors(p,q).normalize()
        }
      }
      if(worst<.0002)break
      if(!pass)save()
      const width=Math.min(9,(y-x)*.73)
      for(const r of rows)if(r.id>4&&r.id<160){
        const push=fade(Math.abs(x-r.id),width,1)-fade(Math.abs(y-r.id),width,1)
        r.b.position.addScaledVector(normal,.58*worst*push)
      }
    }
  }
}
