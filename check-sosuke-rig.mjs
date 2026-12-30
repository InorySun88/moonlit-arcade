// Shared by the mandatory character tier tests and the local character checks.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {practiceRoster} from './dist/practice-roster.js'
import {createYinling} from './dist/yinling.js'

export async function checkSosukeRig(tier,thrust,sweep,crane,banner){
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
  checkHighCatch(actor,scene,bone,crane,[sweep,banner])
  await checkPlayedCatch(actor,scene,bone)
  await checkCrossRecovery(tier)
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

// A lone sweep still catches at .075 (above). After a high recovery the very
// same shaft is crossing the head at that beat: intercept it in front instead.
// Play the real cues through the production mixer, including its frame of idle.
function checkHighCatch(actor,scene,bone,previous,sweeps){
  const at=(n,x=0,y=0,z=0)=>new T.Vector3(x,y,z).applyMatrix4(bone(n).matrixWorld)
  const worldQ=()=>bone('LeftHand').getWorldQuaternion(new T.Quaternion())
  // Ignore shared elbow seams: test only disjoint skin strongly bound to
  // the upper arm vs the forearm. A wrist-only fix can fold them together.
  const skin=bone('LeftBiceps'),{skinIndex,skinWeight}=skin.geometry.attributes
  const region=name=>{
    const id=skin.skeleton.bones.indexOf(bone(name))
    return (_,i)=>[0,1,2,3].some(k=>skinIndex.getComponent(i,k)===id&&skinWeight.getComponent(i,k)>.75)
  }
  const upper=region('LeftArm'),fore=region('LeftElbow')
  const draw=(clock,c,age)=>actor.drawCast(clock,{castAction:{...c,id:c.artId||c.id,age}})
  let time=20
  for(const next of sweeps){
    for(let i=0;i<30;i++)actor.drawCast(time+=1/60,{})
    for(let i=0;i<=Math.ceil(previous.span*60);i++)draw(time+=1/60,previous,Math.min(i/60,previous.span))
    actor.drawCast(time+=1/60,{})
    let before=null
    for(let f=0;f<=28;f++){
      const age=f/240
      draw(time+1/60+age,next,age)
      scene.updateWorldMatrix(true,true)
      const q=worldQ(),grip=at('LeftHand',-.0246,-.0756,.012),base=at('Saikaze')
      const gap=grip.sub(base).cross(at('Saikaze',0,1).sub(base).normalize()).length()
      if(f===18)assert(gap>.05,'guide followed the high shaft through the head')
      if(f>=25)assert(gap<.01,'guide hand missed the return of the spear')
      if(f===14||f===16){
        assert(!intersects(triangles(skin,upper),triangles(skin,fore)),'guide forearm cuts the upper arm')
      }
      if(f>=12&&f<=17){
        const e=at('LeftElbow')
        assert(e.clone().sub(at('LeftArm')).angleTo(at('LeftHand').sub(e))<115*Math.PI/180,
          'guide elbow folded its inner skin before the shaft returned')
      }
      if(f>=12&&before)assert(before.angleTo(q)<.37,'guide hand snapped round before the catch')
      before=q
      if(![16,18,20,22].includes(f))continue
      const h=at('LeftHand'),forearm=h.clone().sub(at('LeftElbow'))
      assert(forearm.angleTo(at('LeftHand',0,-1).sub(h))<Math.PI*.46,'folded guide wrist during a high hand-off')
      const hand=['LeftPalm','LeftDigits','LeftNails'].flatMap(n=>triangles(bone(n)))
      for(const part of ['LeftBracer','Jinbaori','Profile','Staff']){
        assert(!intersects(hand,triangles(bone(part))),'guide hand cuts '+part+' before catching the spear')
      }
    }
    time+=1
  }
}

// These are consecutive plays in one live hand, not two fresh practice rounds.
// The mixer starts a sweep from the last card's pose. Testing each card from
// idle missed a hand crossing the coat and a subtler fold inside the elbow.
async function checkPlayedCatch(actor,scene,bone){
  const [{G},{practice},{cues}]=await Promise.all([
    import('./dist/rpg.js'),import('./dist/practice.js'),import('./dist/duel.js')])
  const at=(name,x=0,y=0,z=0)=>new T.Vector3(x,y,z).applyMatrix4(bone(name).matrixWorld)
  const skin=bone('LeftBiceps'),{skinIndex,skinWeight}=skin.geometry.attributes
  const region=name=>{
    const id=skin.skeleton.bones.indexOf(bone(name))
    return (_,i)=>[0,1,2,3].some(k=>skinIndex.getComponent(i,k)===id&&skinWeight.getComponent(i,k)>.75)
  }
  const upper=region('LeftArm'),fore=region('LeftElbow')
  let clock=80
  for(const [school,before,after,high,otherPart,beat,rate] of [
    ['relay',8,7,false],['banner',7,2,false],['banner',8,2,false],
    ['relay',6,7,true],['banner',1,2,true],
    ['gale',8,'weapon_spear',false,'LeftBracer',[80],60],['banner',4,7,false,'RightPalm',[48],60],
    ['gale',4,'tech_spear',false,'Filigree',[36],240],
    ['relay',9,6,false,'Staff',[76],240],['banner',9,1,false,'Staff',[76],240],
    ['relay',9,9,false,'Staff',[96],240],['gale','weapon_spear',3,false,'Ferrule',[92],240]
  ]){
    const trial=practice(G.newGame(178,'all-cards'),'spear',undefined,actor)
    trial.choose(school)
    function play(i){
      const id=typeof i==='string'?i:'arts_'+school+'_'+i
      const action={type:'play',index:trial.state.battle.hand.indexOf(id)}
      const result=trial.dispatch(action)
      assert(result.ok,'not a legal play: '+id)
      const strike=cues(result.events,action,false,undefined,{family:'spear'}).find(x=>x.kind==='strike')
      assert.equal(strike.artId||strike.id,id)
      return {...strike,id}
    }
    for(let f=0;f<30;f++)actor.drawCast(clock+=1/60,{})
    const prev=play(before)
    for(let f=0;f<=Math.ceil(prev.span*60);f++){
      actor.drawCast(clock+=1/60,{castAction:{...prev,age:Math.min(f/60,prev.span)}})
    }
    actor.drawCast(clock+=1/60,{})
    const next=play(after),start=clock+1/60
    const hz=rate||960,probes=beat||(high?[84,88,89,90,91,92,93,96,99]:[64])
    for(let f=0;f<=Math.round(100*hz/960);f++){
      const age=f/hz
      actor.drawCast(start+age,{castAction:{...next,age}})
      if(!probes.includes(f*960/hz))continue
      scene.updateWorldMatrix(true,true)
      const h=at('LeftHand'),e=at('LeftElbow'),lower=h.clone().sub(e)
      const label=school+' '+before+'→'+after+' @ '+age.toFixed(6)
      const guide=()=>['LeftPalm','LeftDigits','LeftNails'].flatMap(n=>triangles(bone(n)))
      if(otherPart){
        assert(!intersects(guide(),triangles(bone(otherPart))),label+': transferred hand cuts '+otherPart)
        continue
      }
      assert(lower.angleTo(at('LeftHand',0,-1).sub(h))<(high?85:40)*Math.PI/180,label+': folded guide wrist')
      assert(!intersects(triangles(skin,upper),triangles(skin,fore)),label+': inner elbow intersects')
      if(high){
        // This one return can wait to 103ms; neither the shaft nor its hit
        // is delayed. The hand must have met it, at a natural elbow, by now.
        if(f===99){
          const base=at('Saikaze'),shaft=at('Saikaze',0,1).sub(base).normalize()
          assert(at('LeftHand',-.0246,-.0756,.012).sub(base).cross(shaft).length()<.005,label+': late grip')
        }
        continue
      }
      const hand=guide()
      for(const name of ['Jinbaori','LeftLining','LeftBracer','Staff'])
        assert(!intersects(hand,triangles(bone(name))),label+': guide hand crossed '+name)
    }
    clock=start+.5
  }
}

// The rear fist can remain perfectly on its grip while the *other* forearm
// rolls through it. Cover the entire shared recovery family after legal plays,
// not just the particular card that first exposed the crossing.
async function checkCrossRecovery(tier){
  const hero=createYinling(null),{actor}=await practiceRoster(()=>hero).load('sosuke')
  actor.show()
  const scene=hero.root.getObjectByName('Cast sosuke '+tier),bone=name=>scene.getObjectByName(name)
  const [{G},{disciplines,practice},{cues}]=await Promise.all([
    import('./dist/rpg.js'),import('./dist/practice.js'),import('./dist/duel.js')])
  const skin=bone('LeftBiceps'),{skinIndex,skinWeight}=skin.geometry.attributes
  const region=name=>{
    const id=skin.skeleton.bones.indexOf(bone(name))
    return (_,i)=>[0,1,2,3].some(k=>skinIndex.getComponent(i,k)===id&&skinWeight.getComponent(i,k)>.75)
  }
  const upper=region('LeftArm'),fore=region('LeftElbow')
  const at=(name,x=0,y=0,z=0)=>new T.Vector3(x,y,z).applyMatrix4(bone(name).matrixWorld)
  const hand=()=>['RightPalm','RightDigits','RightNails'].flatMap(n=>triangles(bone(n)))
  let clock=180
  function begin(school,before,after){
    const trial=practice(G.newGame(178,'all-cards'),'spear',undefined,actor)
    trial.choose(school)
    const play=id=>{
      const action={type:'play',index:trial.state.battle.hand.indexOf(id)}
      const result=trial.dispatch(action)
      assert(result.ok,'not a legal play: '+id)
      const strike=cues(result.events,action,false,undefined,{family:'spear'}).find(x=>x.kind==='strike')
      assert.equal(strike.artId||strike.id,id)
      return {...strike,id}
    }
    for(let f=0;f<30;f++)actor.drawCast(clock+=1/60,{})
    const prev=play(before)
    for(let f=0;f<=Math.ceil(prev.span*60);f++)
      actor.drawCast(clock+=1/60,{castAction:{...prev,age:Math.min(f/60,prev.span)}})
    actor.drawCast(clock+=1/60,{})
    return play(after)
  }
  let checked=0
  for(const [school,after,long] of [
    ['gale','arts_gale_8',true],['banner','arts_banner_7',true],
    ['banner','arts_banner_8',true],['gale','tech_spear',false],['relay','arts_relay_8',false]
  ]){
    for(const before of disciplines[school].cards){
      const next=begin(school,before,after),start=clock+1/60
      for(let f=0;f<=Math.ceil(next.span*60);f++){
        const age=Math.min(f/60,next.span)
        actor.drawCast(start+age,{castAction:{...next,age}})
        if(!(long?[34,35,36,37,40,41]:[34,35]).includes(f))continue
        hero.root.updateMatrixWorld(true)
        const label=before+'→'+after+' @ '+age.toFixed(6)
        const rear=hand()
        const opposite=long&&f<40?fore:upper
        assert(!intersects(rear,triangles(skin,opposite)),label+': rear hand cuts opposite arm')
        if(long&&f<=36)assert(!intersects(rear,triangles(bone('Filigree'))),label+': rear hand cuts chest trim')
      }
      clock=start+next.span+.2;checked++
    }
  }
  assert.equal(checked,45,'all legal shared recoveries exercised')
  for(const [school,before,after,frame,parts] of [
    ['gale','arts_gale_7','arts_gale_8',12,['Jinbaori','LeftInnerFacing']],
    ['gale','tech_spear','arts_gale_8',13,['LeftInnerFacing']],
    ['banner','arts_banner_2','arts_banner_7',21,['Crown']],
    ['relay','arts_relay_6','arts_relay_7',13,['Jinbaori','BuckleEdge']],
    ['relay','arts_relay_6','arts_relay_7',14,['Jinbaori']],
    ['relay','arts_relay_6','arts_relay_7',15,['LeftInnerFacing']],
    ['banner','arts_banner_1','arts_banner_2',13,['Jinbaori','BuckleEdge']],
    ['banner','arts_banner_1','arts_banner_2',14,['Jinbaori']],
    ['banner','arts_banner_1','arts_banner_2',15,['LeftInnerFacing']],
    ['relay','arts_relay_1','arts_relay_7',19,['BuckleEdge','Binding']],
    ['relay','arts_relay_3','arts_relay_7',20,['BuckleEdge']]
  ]){
    const next=begin(school,before,after),start=clock+1/60
    for(let f=0;f<=frame;f++)actor.drawCast(start+f/240,{castAction:{...next,age:f/240}})
    hero.root.updateMatrixWorld(true)
    const rear=hand(),label=before+'→'+after+' @ '+(frame/240).toFixed(6)
    for(const part of parts)assert(!intersects(rear,triangles(bone(part))),label+': rear hand cuts '+part)
    // Finish the animation before beginning the next independent practice run.
    for(let f=frame+1;f<=Math.ceil(next.span*240);f++){
      const age=Math.min(f/240,next.span)
      actor.drawCast(start+age,{castAction:{...next,age}})
    }
    clock=start+next.span+.2
  }
  // The high return also sweeps past the rear cuff and waist before
  // the free hand can meet the shaft. These interior samples are between
  // rendered 240Hz frames; all were clear in the original runtime pose.
  for(const [school,before,after]of [
    ['relay','arts_relay_6','arts_relay_7'],['banner','arts_banner_1','arts_banner_2']
  ]){
    const next=begin(school,before,after),start=clock+1/60
    for(let f=0;f<=Math.ceil(next.span*960);f++){
      const age=Math.min(f/960,next.span)
      actor.drawCast(start+age,{castAction:{...next,age}})
      if(f<50||f>61)continue
      hero.root.updateMatrixWorld(true)
      const rear=hand(),parts=[]
      if(f<=58)parts.push('Jinbaori')
      if(f>=53&&f<=55)parts.push('LeftBracer')
      if(f===59&&tier==='full')parts.push('BuckleEdge')
      if(f===60)parts.push('Crossbelts','LeftInnerFacing')
      if(f===61)parts.push('LeftBrocade')
      for(const part of parts)
        assert(!intersects(rear,triangles(bone(part))),before+'→'+after+' @ '+age.toFixed(6)+': rear hand cuts '+part)
    }
    clock=start+next.span+.2
  }
  actor.hide()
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
