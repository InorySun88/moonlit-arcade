import assert from 'node:assert/strict'
import {AnimationMixer,Box3,Triangle} from '../../../../dist/vendor/three.js'
import {V} from '../../../../dist/geometry.js'
import {duration,rigFor,gripHeight,grip,ringRadii} from './motion.js'
// In a plane of constant depth, a rotating triangle sweeps a radial interval.
// Test the full 360 degrees, including the back of the dial and the moving star.
function checkRace(staff,outer,star){
  const slices=new Map()
  function section(mesh,kind,offset=0){
    const {attributes:{position},index}=mesh.geometry
    const points=Array.from({length:position.count},(_,i)=>{
      const v=V().fromBufferAttribute(position,i)
      v.y-=offset
      return v.multiplyScalar(1000)
    })
    for(let i=0;i<index.count;i+=3){
      const tri=[0,1,2].map(k=>points[index.getX(i+k)])
      const first=Math.ceil(Math.min(...tri.map(v=>v.z))*10)
      const last=Math.floor(Math.max(...tri.map(v=>v.z))*10)
      for(let j=first;j<=last;j++){
        const cut=[]
        for(let k=0;k<3;k++){
          const a=tri[k],b=tri[(k+1)%3]
          const t=a.z===b.z?(j/10===a.z?0:-1):(j/10-a.z)/(b.z-a.z)
          if(t>=0&&t<=1)cut.push(a.clone().lerp(b,t))
        }
        if(cut.length<2)continue
        if(!slices.has(j))slices.set(j,{roller:Infinity,base:Infinity,dial:0,rim:0})
        const s=slices.get(j),[u,v]=cut
        if(offset){
          const dx=v.x-u.x,dy=v.y-u.y
          const t=Math.max(0,Math.min(1,-(u.x*dx+u.y*dy)/(dx*dx+dy*dy||1)))
          s[kind]=Math.min(s[kind],Math.hypot(u.x+t*dx,u.y+t*dy))
        }else for(const p of cut)s[kind]=Math.max(s[kind],Math.hypot(p.x,p.y))
      }
    }
  }
  for(const m of staff.children)if(m.isMesh)section(m,m.name.startsWith('Roller')?'roller':'base',outer.position.y)
  for(const m of [...outer.children,...star.children])if(m.isMesh)section(m,m.name.startsWith('Outer')?'rim':'dial')
  const gap=(a,b)=>Math.min(...Array.from(slices.values(),s=>s[a]-s[b]))
  const roller=gap('roller','rim'),stud=gap('roller','dial'),arm=gap('base','dial')
  console.log('Sweep at 0.1 mm depth intervals (mm)',{roller,stud,arm})
  assert(roller>=0&&roller<.05&&stud>.15&&arm>.5,'astrolabe clearance')
}

export function check(scene,bones,animations){
  let triangles=0,draws=0,skinned=0
  scene.traverse(m=>{
    if(!m.isMesh)return
    const g=m.geometry,N=g.attributes.position.count
    triangles+=g.index.count/3;draws++
    for(const a of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()])
      assert(a.count===N&&a.array.every(Number.isFinite),m.name+' vertices')
    assert(g.index.array.every(i=>i<N),m.name+' index')
    if(!m.isSkinnedMesh)return
    skinned+=N
    const {skinWeight:w,skinIndex:b}=g.attributes
    for(let i=0;i<N;i++){
      let sum=0
      for(let j=i*4;j<i*4+4;j++){
        assert(b.array[j]<bones.length&&w.array[j]>=0,m.name+' joint')
        sum+=w.array[j]
      }
      assert(Math.abs(sum-1)<1e-5,m.name+' weights')
    }
  })
  const r=rigFor(scene),{ReverseSand:staff,IndexStar,Outer}=r.entries
  assert.equal(staff.parent,r.limbs[0].hand)
  checkRace(staff,Outer,IndexStar)
  const mixer=new AnimationMixer(scene),p=V(),anchor=staff.getWorldPosition(V())
  // Evaluate the morphed finger vertices in their wrist frame. They are rigidly
  // attached to that joint throughout both clips, including interpolated frames.
  const pads=r.limbs.map(l=>Array.from({length:l.digits.geometry.attributes.position.count},(_,i)=>
    l.hand.worldToLocal(l.digits.getVertexPosition(i,V()).applyMatrix4(l.digits.matrixWorld))))
  const [right,left]=r.limbs,n=pads[0].length/5,skin=Array(5).fill(1)
  for(const [i,v] of pads[0].entries()){
    staff.worldToLocal(right.hand.localToWorld(p.copy(v)))
    const j=Math.floor(i/n)
    skin[j]=Math.min(skin[j],Math.hypot(p.x,p.z)-.0126)
  }
  assert(skin.every(x=>x>-.0002&&x<.0005),'right hand / handle')
  const star=[]
  for(const node of IndexStar.children){
    const {attributes,index}=node.geometry
    for(let i=0;i<index.count;i+=3)star.push(new Triangle(...[0,1,2].map(j=>
      V().fromBufferAttribute(attributes.position,index.getX(i+j)))))
  }
  const metrics={drift:0,shoe:0,tail:0,tap:1,correct:1,release:1,gripMax:Math.max(...skin)}
  const closest=V(),fingertip=pads[1].slice(n*3,n*4)
  for(let i=1;i<3;i++)assert(ringRadii[i-1]-ringRadii[i]>.013)
  const rest=[Outer,r.entries.Middle,r.entries.Inner,IndexStar].map(o=>o.quaternion.clone())
  for(const [i,clip] of animations.entries()){
    const action=mixer.clipAction(clip).play()
    for(let frame=0;frame<=Math.round(60*duration);frame++){
      const t=frame/60
      mixer.setTime(t);scene.updateMatrixWorld(true)
      metrics.drift=Math.max(metrics.drift,staff.getWorldPosition(p).distanceTo(anchor))
      assert(staff.position.distanceTo(grip)<1e-7)
      metrics.tail=Math.max(metrics.tail,Math.abs(staff.localToWorld(p.set(0,-gripHeight,0)).y-.0012))
      for(const {foot} of r.limbs){
        const h=foot.localToWorld(p.set(0,-.088,0)).y
        metrics.shoe=Math.max(metrics.shoe,Math.abs(h))
      }
      if(i){
        if(t>=.49&&t<=.632){
          let gap=1
          for(const v of fingertip){
            Outer.worldToLocal(left.hand.localToWorld(p.copy(v)))
            gap=Math.min(gap,Math.max(Math.hypot(p.x,p.y)-ringRadii[0]-.0034,Math.abs(p.z)-.0033))
          }
          assert(Math.abs(gap)<.00045,'rim contact '+t)
          metrics.tap=Math.min(metrics.tap,Math.abs(gap))
        }
        if(t>=4.25&&t<=4.7){
          let gap=1
          for(const v of fingertip){
            IndexStar.worldToLocal(left.hand.localToWorld(p.copy(v)))
            if(p.x>.128)continue
            for(const tri of star)gap=Math.min(gap,tri.closestPointToPoint(p,closest).distanceTo(p))
          }
          assert(gap<.0005,'slider contact '+t)
          metrics.correct=Math.min(metrics.correct,gap)
        }
        if(t>=.94&&t<=3.3){
          const center=left.hand.worldToLocal(Outer.getWorldPosition(p))
          // Enclose the entire moving assembly, including the eccentric index star.
          for(const v of pads[1])metrics.release=Math.min(metrics.release,v.distanceTo(center)-.126)
        }
        if(t>5.5)for(const [j,o] of [Outer,r.entries.Middle,r.entries.Inner,IndexStar].entries())
          assert(o.quaternion.angleTo(rest[j])<.001,'index at loop')
      }
    }
    action.stop()
  }
  console.log({joints:bones.length,triangles,draws,skinned},'60 Hz (mm)',Object.fromEntries(Object.entries(metrics).map(([k,v])=>[k,(1000*v).toFixed(3)])))
  assert(metrics.drift<.00025&&metrics.tail<.0004&&metrics.shoe<.0002)
  assert(metrics.tap<.00045&&metrics.correct<.0005&&metrics.release>.008)
  r.idle(0)
  const bounds=new Box3().setFromObject(scene,true)
  assert(bounds.max.y>1.5&&bounds.max.y<1.53&&bounds.min.y>-.0001)
}

// Exercise the decimated mesh with the game's unmodified rules, source pose
// and per-hit clock. No renderer or campaign storage is needed for this pass.
export async function checkField(model){
  const {readFileSync}=await import('node:fs')
  const {loadTestRules}=await import('../../../../load-test-rules.mjs')
  const read=name=>readFileSync(new URL('../../../../dist/'+name,import.meta.url),'utf8')
  const {scripts}=loadTestRules(read)
  const demo=readFileSync(new URL('../demo.html',import.meta.url),'utf8')
  assert.deepEqual([...demo.matchAll(/<script src="\.\/(rules\/[^"]+)"/g)].map(m=>m[1]),scripts)
  const {Group,Euler,Quaternion}=await import('../../../../dist/vendor/three.js')
  const {buildMap}=await import('../../../../dist/area.js')
  const {createJourney}=await import('../../../../dist/rpg.js')
  const {practice,disciplines}=await import('../../../../dist/practice.js')
  const {cues}=await import('../../../../dist/duel.js')
  const {puppeteer,bootSole}=await import('../field.js')
  const {solidKit}=await import('../../../../dist/geometry.js')
  const json=name=>JSON.parse(read(name+'.json'))
  const map=buildMap(json('area')),journey=createJourney(json('rules/world-map'),map,null,913721)
  const saved=JSON.stringify(journey.state),room=practice(journey.state,'special')
  const root=new Group(),rig=rigFor(model),{ReverseSand:staff,head,StarCore}=rig.entries
  root.add(model)
  const actor=puppeteer(model,solidKit(json('sculta')))
  const dt=1/60,p=V(),q=new Quaternion(),angle=new Euler()
  let time=0,skills=0,hits=0,minTail=1,minBoot=1,minHead=1
  function frame(speed,c=null,t=0){
    root.position.z+=dt*speed
    actor.frame(time,dt,speed,0,null,c,t)
    time+=dt
    minTail=Math.min(minTail,staff.localToWorld(p.set(0,-1,0)).y)
    minHead=Math.min(minHead,head.localToWorld(p.set(0,.08,.02)).distanceTo(StarCore.getWorldPosition(V())))
    assert(staff.position.distanceTo(grip)<1e-5)
    const knees=rig.limbs.map(l=>rig.relative(l.shin))
    assert(knees[0].x<knees[1].x&&knees.every(v=>v.y<rig.entries.pelvis.position.y-.031),'knee direction '+c?.id)
    for(const {foot} of rig.limbs){
      const {x}=angle.setFromQuaternion(foot.getWorldQuaternion(q),'YXZ')
      const sole=foot.getWorldPosition(p).y-bootSole(Math.cos(x),Math.sin(x))
      minBoot=Math.min(minBoot,sole)
    }
    for(const node of Object.values(rig.entries))if(node.isBone)
      assert(Math.abs(node.quaternion.lengthSq()-1)<1e-5,(c?.id||'walk')+' '+node.name)
  }
  for(const speed of [0,1.39,3.49,0])for(let i=0;i<90;i++)frame(speed)
  for(const d of Object.values(disciplines).filter(d=>d.family==='special')){
    room.choose(d.id)
    for(const [index,id] of d.cards.entries()){
      const action={type:'play',index},result=room.dispatch(action)
      assert(result.ok,id)
      const clip=cues(result.events,action).find(c=>c.kind==='strike')
      assert.equal(clip.id,id)
      assert(clip.hits.every(h=>h.at>0&&h.at<clip.span))
      for(let k=0;k<=Math.ceil(clip.span/dt);k++)frame(0,clip,Math.min(clip.span,k*dt))
      skills++;hits+=clip.hits.length
    }
  }
  console.log('Practice 60 Hz',{skills,hits,minTail,minBoot,minHead})
  assert.equal(skills,27)
  assert(minBoot>-.002&&minTail>.016&&minHead>.267)
  assert.equal(JSON.stringify(journey.state),saved)
}
