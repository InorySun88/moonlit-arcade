// Shared by the mandatory character tier tests and the local character checks.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {practiceRoster} from './dist/practice-roster.js'
import {createYinling} from './dist/yinling.js'

export async function checkSosukeRig(tier,thrust,sweep,crane){
  const hero=createYinling(null),{actor}=await practiceRoster(()=>hero).load('sosuke')
  actor.show()
  const scene=hero.root.getObjectByName('Cast sosuke '+tier),bone=name=>scene.getObjectByName(name)
  // Lifting the mantle exposes the top of each deltoid. Match directed
  // edges by position because the material seam duplicates its vertices.
  const {index,attributes:{position:p}}=bone('LeftBiceps').geometry
  const rim=new Map(),point=i=>[p.getX(i),p.getY(i),p.getZ(i)].join(',')
  for(let i=0;i<index.count;i++){
    const a=index.getX(i),b=index.getX(i-i%3+(i+1)%3)
    if(Math.abs(p.getX(a))<.16||Math.min(p.getY(a),p.getY(b))<1.5468)continue
    const x=point(a),y=point(b),key=x<y?x+' '+y:y+' '+x
    rim.set(key,(rim.get(key)||0)+(x<y?1:-1))
  }
  assert(rim.size>0&&[...rim.values()].every(n=>!n),'unsealed or reversed shoulder cap')
  // The rails and studs used to stay behind on the pelvis as the plate tilted.
  const trim=bone('BuckleEdge'),{position,skinIndex,skinWeight}=trim.geometry.attributes
  const names=trim.skeleton.bones.map(b=>b.name)
  assert.deepEqual(names.slice(43),['LeftMantle','RightMantle','LeftCuff','RightCuff'])
  assert.equal(new Set(names).size,47)
  const spine=trim.skeleton.bones.indexOf(bone('Spine'))
  let studs=0
  for(let i=0;i<position.count;i++){
    if(Math.abs(position.getX(i))>.072||position.getY(i)<1.13||position.getY(i)>1.19||position.getZ(i)<.143)continue
    assert([0,1,2,3].some(k=>skinIndex.getComponent(i,k)===spine&&skinWeight.getComponent(i,k)>.3),'loose waist trim')
    studs++
  }
  assert(studs>0)
  checkDescent(hero,actor,bone,tier)
  actor.drawCast(13,{})
  assert(Math.abs(bone('LeftGusset').rotation.z)<1e-6,'walk adjustment leaked into idle')
  for(const age of [0,.1])actor.drawCast(14+age,{castAction:{...thrust,id:'tech_spear',age}})
  assert(bone('LeftMantle').position.y>.05,'raised arm must lift the mantle')
  assert(bone('RightCuff').position.y>.01,'bent wrist must clear the bracer')
  checkSpear(actor,scene,bone,thrust,sweep,crane)
  actor.hide()
}

function checkSpear(actor,scene,bone,thrust,sweep,crane){
  const draw=(t,c,age,eyeView=false)=>{
    actor.drawCast(t+age,{eyeView,castAction:{...c,id:c.artId||c.id,age}})
    assert.equal(scene.visible,!eyeView)
    scene.updateWorldMatrix(true,true)
  }
  const at=(name,x=0,y=0,z=0)=>new T.Vector3(x,y,z).applyMatrix4(bone(name).matrixWorld)
  const grip=side=>at(side+'Hand',side==='Right' ? .0246 : -.0246,-.0756,.012)
  const points=()=>[at('Saikaze'),at('Saikaze',0,1),grip('Right'),grip('Left')]
  function checkGrip(t,c,side,limit,age=c.hits[0].at){
    // The hidden first-person model keeps the original clip. Compare both
    // grip centres and the point of the spear at exactly the same beat.
    draw(t,c,age,true)
    const original=points()
    for(let i=0;i<2;i++){
      draw(t,c,age)
      for(const [j,p] of points().entries())assert(p.distanceTo(original[j])<1e-5,'spear or grip drift')
      const hand=at(side+'Hand'),forearm=hand.clone().sub(at(side+'Elbow'))
      assert(forearm.angleTo(at(side+'Hand',0,-1).sub(hand))<limit*Math.PI/180,side+' wrist folded at '+age)
    }
  }
  checkGrip(14,thrust,'Right',90,.15)
  checkGrip(14,thrust,'Left',85)
  actor.drawCast(14.6,{})
  actor.drawCast(14.9,{})
  draw(15,sweep,0)
  draw(15,sweep,1/24)
  assert(bone('LeftDigits').morphTargetInfluences[0]>.5,'guide fist closed before reaching the shaft')
  draw(15,sweep,7/120)
  assert(!intersects(triangles(bone('LeftBracer')),triangles(bone('Staff'))),'shaft crossed the bracer')
  draw(15,sweep,.075)
  assert.equal(bone('LeftDigits').morphTargetInfluences[0],0)
  const axis=at('Saikaze',0,1).sub(at('Saikaze')).normalize()
  assert(grip('Left').sub(at('Saikaze')).cross(axis).length()<.01,'guide hand missed catch')
  checkGrip(15,sweep,'Right',50)
  draw(15,sweep,sweep.hits[0].at+.06)
  const elbow=at('RightElbow'),upper=elbow.clone().sub(at('RightArm'))
  assert(upper.angleTo(at('RightHand').sub(elbow))<146*Math.PI/180,'rear elbow jammed on follow-through')
  draw(15,sweep,7/12)
  const ribs=bone('Ribs'),back=at('RightElbow'),wrist=at('RightHand')
  assert(ribs.worldToLocal(back.clone()).y<ribs.worldToLocal(at('RightArm')).y,'elbow caught the mantle on the backswing')
  assert(wrist.clone().sub(back).angleTo(at('RightHand',0,-1).sub(wrist))<65*Math.PI/180,'wrist folded on the backswing')
  actor.drawCast(15.9,{})
  draw(16,crane,0)
  checkGrip(16,crane,'Right',85)
  // The hands can slide after impact but may never drag the spear with them.
  for(const age of [.5,.525,.6]){
    draw(16,crane,age,true)
    const [base,tip]=points()
    draw(16,crane,age)
    const [mount,point,rear,guide]=points(),shaft=point.clone().sub(mount).normalize()
    assert(mount.distanceTo(base)<1e-5&&point.distanceTo(tip)<1e-5,'spear drift during recovery')
    for(const hand of [rear,guide])assert(hand.sub(mount).cross(shaft).length()<.005,'hand left the returning spear')
    const biceps=triangles(bone('LeftBiceps'),(p,i)=>p.getX(i)<-.11&&p.getY(i)>1.248)
    assert(!intersects(triangles(bone('RightPalm')),biceps),'rear fist buried in the upper arm')
    const joint=at('RightElbow'),arm=joint.clone().sub(at('RightArm'))
    assert(arm.angleTo(at('RightHand').sub(joint))<150*Math.PI/180,'rear elbow folded on recovery')
  }
}

// Work on the posed meshes, including the Relax shape of the fingers.
// A box can overlap both layers even when the hand is clear of the cloth.
function triangles(mesh,include){
  const {index,attributes:{position}}=mesh.geometry
  const pts=Array.from({length:position.count},(_,i)=>mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld))
  const faces=[]
  for(let i=0;i<index.count;i+=3){
    if(include&&![0,1,2].every(k=>include(position,index.getX(i+k))))continue
    const p=[pts[index.getX(i)],pts[index.getX(i+1)],pts[index.getX(i+2)]]
    faces.push({p,box:new T.Box3().setFromPoints(p)})
  }
  return faces
}
function intersects(hand,cloth){
  const ray=new T.Ray(),hit=new T.Vector3()
  function pierces(p,[a,b,c]){
    for(let i=0;i<3;i++){
      const start=p[i],end=p[(i+1)%3]
      ray.origin.copy(start);ray.direction.subVectors(end,start)
      if(ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceToSquared(start)<ray.direction.lengthSq())return true
    }
    return false
  }
  const bounds=new T.Box3()
  for(const f of hand)bounds.union(f.box)
  return cloth.some(f=>bounds.intersectsBox(f.box)&&hand.some(g=>g.box.intersectsBox(f.box)&&(pierces(f.p,g.p)||pierces(g.p,f.p))))
}

function checkDescent(hero,actor,bone,tier){
  const {root}=hero,fold=bone('LeftGusset'),dt=1/60,tread=.271,n=32
  let peak=0,tucked=false,time=0
  // Keep the stride clock running through the approach. Release movement at 141.
  for(const [dir,target] of [[0,1.69],[0,4.15],[1,2.2],[-1,2.2]]){
    root.position.set(0,0,dir<0?n*tread+.45:0)
    root.rotation.y=dir<0?Math.PI:0
    const ramp=z=>dir?Math.max(0,Math.min(n,z/tread)):0
    let speed=0
    for(let i=0;i<180;i++){
      const wish=i>=10&&i<=140?target:0
      speed+=(wish-speed)*(1-Math.exp(-13*dt))
      root.position.z+=(dir||1)*speed*dt
      const z=root.position.z,y=root.position.y=ramp(z)*.16
      const ground=(x,d,step=true)=>{
        const h=ramp(z+dir*d*.01)
        return 100*((step?Math.ceil(h-1e-9):h)*.16-y)
      }
      hero.pose(time+=dt,dt,speed,0,0,0,ground,wish)
      actor.walk(time,dt,speed)
      peak=Math.max(peak,fold.rotation.z)
      if(fold.rotation.z<-.005)tucked=true
      if(dir!==-1||i<144||i>145)continue
      root.updateMatrixWorld(true)
      const fingers=triangles(bone('LeftDigits'))
      for(const layer of ['Jinbaori','LeftLining']){
        const cloth=triangles(bone(layer))
        assert(!intersects(fingers,cloth),tier+' LeftDigits cuts '+layer+' on descent frame '+i)
        if(layer==='LeftLining')assert(!intersects(triangles(bone('LeftTrousers')),cloth),tier+' knee cuts lining on descent frame '+i)
      }
    }
  }
  assert(peak>.05&&peak<.2,'coat should open for the knee without accumulating offsets')
  assert(tucked,'upper fold must tuck back as the leg comes down')
}
