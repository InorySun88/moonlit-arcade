import * as T from './vendor/three.js'
import {V,PI,sin,cos,fade} from './geometry.js'

const sides=[-1,1],gold=0xf8c87b,brass=0xd99545,bronze=0x9c6136
const patina=0x3b827e,steel=0x47505a,iron=0x25242b,sinew=0xd9b16c
const up=V(0,1,0)

// Two independently aimed engines share one instance buffer per fitting.
// Keep only their plinths in the static castle batches.
export function ballista({scene,layout,kit,m,put,cube,drum}){
  const batches=new Map()
  function joint(parent,x=0,y=0,z=0){
    const node=new T.Object3D()
    node.position.set(x,y,z)
    parent.add(node)
    return node
  }
  function fit(parent,g,x,y,z,w,h,d,color,yaw=0,pitch=0,roll=0){
    const node=joint(parent,x,y,z)
    node.rotation.set(pitch,yaw,roll,'YXZ')
    node.scale.set(w,h,d)
    const mat=color.isColor?m.glow:m.bronze,key=g.id+'/'+mat.id
    if(!batches.has(key))batches.set(key,{g,mat,parts:[]})
    const tint=color.isColor?color:new T.Color(color)
    batches.get(key).parts.push({node,tint})
    return node
  }

  function engine(battery){
    const {x,y,z}=battery
    put(kit.gunBase,m.edge,x,y,z,1,1,1,0x776a63,0,0,0,96)
    for(const [h,r] of [[.206,1.042],[.61,.859],[.762,.756]]){
      put(drum,m.bronze,x,y+h,z,r,.043,r,brass,0,0,0,96)
    }
    for(let j=0;j<8;j++){
      const a=j*PI/4
      put(kit.sun,m.bronze,x+.791*sin(a),y+.464,z+.791*cos(a),.181,.147,.41,gold,a,0,0,47)
    }
    const pan=new T.Group(),lamp=new T.Color()
    pan.position.set(x,y,z)
    const cradle=joint(pan,0,1.55,0),slide=joint(cradle),arms=[]
    fit(pan,drum,0,.846,0,.692,.147,.692,patina)
    fit(pan,drum,0,.924,0,.644,.052,.644,gold)
    // The muzzle stays on the projectile origin while the stock recoils
    // through its sleeve. The Sculta channel has an open trough and bore.
    fit(cradle,kit.arrowGuide,0,0,1.34,1,1,1,gold)
    fit(cradle,drum,0,0,1.776,.068,.033,.068,lamp,0,PI/2)
    fit(slide,kit.gunRail,0,0,0,1,1,1,bronze)
    fit(slide,kit.slab,0,-.238,-.282,.308,.141,2.941,patina)
    fit(slide,kit.slab,0,-.298,.492,1.795,.097,.402,brass)
    fit(slide,kit.slab,0,.281,.492,1.519,.074,.221,bronze)
    fit(slide,kit.sun,0,.268,.647,.398,.327,.61,gold)
    fit(slide,drum,0,.268,.698,.081,.058,.081,lamp,0,PI/2)
    fit(slide,kit.slab,0,-.146,-1.769,.271,.273,.324,bronze)
    fit(slide,kit.slab,0,-.146,-1.872,.291,.287,.062,brass)
    fit(slide,kit.sun,0,-.146,-1.939,.109,.101,.263,gold,PI)
    const catchPin=fit(slide,kit.slab,0,.042,-1.27,.134,.152,.147,steel)

    // Rear winch, geared endplates and a short hanging chain on each pawl.
    const winch=joint(slide,0,-.146,-1.519)
    fit(winch,kit.windlass,0,0,0,.464,.464,.833,brass,PI/2)
    for(const side of sides){
      fit(pan,kit.gunCheek,side*.365,1.55,0,1,1,1,brass,side*PI/2)
      fit(pan,kit.gunCheek,side*.383,1.541,0,.887,.952,1,patina,side*PI/2)
      fit(pan,drum,side*.338,1.55,0,.151,.436,.151,bronze,side*PI/2,PI/2)
      fit(pan,kit.sun,side*.593,1.55,0,.151,.141,.332,gold,side*PI/2)
      fit(slide,cube,side*.164,.066,-.366,.037,.034,2.386,brass)
      fit(slide,cube,side*.184,-.046,-.555,.021,.027,1.654,lamp)
      fit(winch,kit.ratchet,side*.384,0,0,.523,.523,.64,gold,side*PI/2)
      fit(winch,drum,side*.431,0,0,.135,.06,.135,patina,side*PI/2,PI/2)
      fit(winch,drum,side*.473,.077,0,.044,.084,.044,gold,side*PI/2,PI/2)
      for(let i=0;i<5;i++){
        fit(slide,kit.pawlLink,side*.269,-.336-.107*i,-1.574,1,1,1,i%2?brass:bronze,i%2*PI/2)
      }
      fit(slide,kit.grilleSpike,side*.269,-.994,-1.574,.627,.428,.627,brass)

      // Each torsion bundle is twisted between two opposing bronze caps.
      const pivot=joint(slide,side*.672,0,.493),bow=joint(pivot),bundle=joint(pivot)
      for(const sign of sides){
        const length=sign<0?.712:1
        fit(pivot,kit.capstan,0,.272*sign,0,1,length,1,brass,0,sign<0?PI:0)
        fit(pivot,drum,0,(.272+.143*length)*sign,0,.311,.039,.311,patina)
        fit(pivot,drum,0,(.272+.319*length)*sign,0,.084,.042,.084,lamp)
      }
      for(let i=0;i<10;i++){
        const a=i*PI/5
        fit(bundle,kit.skein,0,0,0,1,1,1,i%2?bronze:sinew,a)
        fit(pivot,drum,.262*sin(a),.518,.262*cos(a),.027,.048,.027,gold)
      }
      fit(bow,kit.bowArm,0,0,0,1,1,1,patina,0,0,-side*PI/2)
      for(const sign of sides){
        fit(bow,kit.bowArm,0,sign*.078,0,.476,1,.932,brass,0,0,-side*PI/2)
      }
      fit(bow,drum,side*1.424,0,-.816,.082,.246,.082,gold)
      fit(bow,drum,side*1.424,0,-.816,.062,.284,.062,iron)
      const cords=[0,1].map(()=>fit(slide,drum,0,0,0,.019,1,.019,sinew))
      arms.push({side,bow,pivot,bundle,cords})
    }

    const tip=V(),elbow=V(),end=V(),axis=V()
    function span(node,a,b){
      node.position.lerpVectors(a,b,.5)
      node.scale.y=axis.subVectors(b,a).length()
      node.quaternion.setFromUnitVectors(up,axis.normalize())
    }
    let lastYaw,lastShot,lastDrop,lastOpen,drop=battery.open?1:0
    return dt=>{
      const shot=battery.open?0:battery.recoil
      drop=battery.open?Math.min(1,drop+dt/.56):0
      if(lastYaw===battery.yaw&&lastShot===shot&&lastDrop===drop&&lastOpen===battery.open)return false
      lastYaw=battery.yaw
      lastShot=shot
      lastDrop=drop
      lastOpen=battery.open
      const slack=fade(drop,0,1)
      pan.rotation.y=battery.yaw
      cradle.rotation.x=slack*.379
      slide.position.z=-.196*shot
      winch.rotation.x=shot*3.68+slack*1.927
      catchPin.position.z=-1.27+1.462*shot
      lamp.setRGB(5.28,1.293,.112).multiplyScalar(battery.open?0:1+shot*.8)
      for(const {side,bow,pivot,bundle,cords} of arms){
        bow.rotation.set(0,-side*(.174*shot-.099*slack),-side*.573*slack,'YXZ')
        bundle.rotation.y=bow.rotation.y
        tip.set(side*1.424,.04,-.816).applyQuaternion(bow.quaternion).add(pivot.position)
        end.copy(catchPin.position)
        end.x=side*slack*1.446
        end.y-=slack*1.294
        end.z+=slack*.456
        elbow.lerpVectors(tip,end,.496)
        elbow.y-=slack*.134
        span(cords[0],tip,elbow)
        span(cords[1],elbow,end)
      }
      pan.updateMatrixWorld(true)
      return true
    }
  }
  const engines=layout.batteries.map(engine)
  for(const batch of batches.values()){
    const {g,mat,parts}=batch
    const obj=batch.obj=new T.InstancedMesh(g,mat,parts.length)
    obj.name='Avenue torsion engines'
    obj.layers.enable(1)
    obj.layers.enable(2)
    obj.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parts.forEach(({tint},i)=>obj.setColorAt(i,tint))
    if(mat===m.glow)obj.instanceColor.setUsage(T.DynamicDrawUsage)
    scene.add(obj)
  }
  function update(dt=0){
    let changed=false
    for(const orient of engines)if(orient(dt))changed=true
    if(!changed)return
    for(const {obj,mat,parts} of batches.values()){
      const lit=mat===m.glow
      parts.forEach(({node,tint},i)=>{
        obj.setMatrixAt(i,node.matrixWorld)
        if(lit)obj.setColorAt(i,tint)
      })
      obj.instanceMatrix.needsUpdate=true
      if(lit)obj.instanceColor.needsUpdate=true
      obj.computeBoundingSphere()
    }
  }
  update()
  return update
}
