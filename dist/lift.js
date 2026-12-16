import * as T from './vendor/three.js'
import {V,PI,tau,cos,sin,fade,lerp,join} from './geometry.js'

// The platform, character, overhead pulley and counterweight share a single travel curve.
export function liftCar(scene,map,kit){
  const {x,z,stops}=map.lift,roof=stops.at(-1).h+4.28
  const car=new T.Group()
  scene.add(car)
  function mesh(parent,geometry,material){
    const o=new T.Mesh(geometry,material)
    parent.add(o);o.layers.enable(2)
    return o
  }
  const bronze=new T.MeshStandardMaterial({color:0xe7ad54,roughness:.29,metalness:.68,emissive:0x291510})
  const iron=new T.MeshStandardMaterial({color:0x44333c,roughness:.37,metalness:.47})
  const lit=new T.MeshBasicMaterial({color:map.area.color})
  const hoop=(r,y,w)=>new T.TorusGeometry(r,w,6,48).rotateX(PI/2).translate(0,y,0)
  const bar=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
  const gold=[hoop(1.61,-.01,.06),hoop(.93,.012,.025)],seal=[hoop(1.24,.01,.015)]
  const base=[bar(0,-.14,0,3.69,.28,4.02),bar(0,-.38,0,3.46,.24,3.84)]
  for(let i=0;i<12;i++){
    const a=i*tau/12
    gold.push(kit.star.clone().scale(.089,.194,.18).rotateX(-PI/2).rotateY(a).translate(1.423*sin(a),.022,1.423*cos(a)))
    seal.push(bar(0,.008,.5,.038,.024,.79).rotateY(a))
  }
  for(const s of [-1,1]){
    for(const v of [-1,1]){
      gold.push(bar(1.57*s,1.55,1.56*v,.081,3.1,.081))
      base.push(kit.spire.clone().scale(.42,.56,.42).translate(1.57*s,.9,1.56*v))
    }
    for(let j=0;j<7;j++)gold.push(kit.rail.clone().translate(1.57*s,.04,.41*(j-3)))
    gold.push(bar(1.57*s,.889,0,.127,.124,3.28),bar(0,3.09,1.56*s,3.27,.112,.147))
    seal.push(bar(1.57*s,3.08,0,.059,.064,3.15),bar(1.73*s,-.291,0,.052,.051,3.84))
  }
  mesh(car,join(base),iron)
  mesh(car,join(gold),bronze)
  mesh(car,join(seal),lit)
  const wheel=mesh(scene,join([hoop(.71,0,.059),hoop(.55,0,.028),...Array.from({length:6},(_,i)=>bar(0,0,0,1.37,.13,.061).rotateY(PI*i/6))]),bronze)
  wheel.position.set(x,roof,z);wheel.rotation.x=PI/2
  const weight=mesh(scene,join([bar(0,0,0,.7,2,.61),...[-1,1].map(s=>bar(0,s*.69,0,.84,.14,.74))]),iron)
  function dock(y){
    car.position.set(x,y,z)
    weight.position.set(x+2.87,roof-y-2,z)
    wheel.rotation.y=-y/.71
  }
  dock(0)
  return {dock,ride(from,to,start){
    // The apron is not walkable until the summoned lift is aligned.
    const a=stops[from-1],b=stops[to-1],launch=V(x,a.h,z),end=V(x,b.h,b.z)
    const duration=1.3+Math.abs(b.h-a.h)*.101
    let time=0
    return (dt,player,camera)=>{
      time+=dt
      const board=fade(time,0,.82),climb=fade(time,.82,.82+duration),leave=fade(time,.82+duration,1.59+duration)
      const y=lerp(a.h,b.h,climb)
      dock(y)
      player.copy(start).lerp(launch,board).setY(y).lerp(end,leave)
      const angle=.06+.19*sin(climb*PI),radius=camera.aspect<1?6.8:5.4
      camera.position.set(x+sin(angle)*radius,y+2.21+.44*board,z+cos(angle)*radius)
      camera.lookAt(player.x,player.y+1.03,player.z)
      camera.fov=49
      camera.updateProjectionMatrix();camera.updateMatrixWorld()
      return leave===1
    }
  }}
}
