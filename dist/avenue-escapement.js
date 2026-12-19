import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,clamp,fade,lerp,join} from './geometry.js'

const axis=87.4,stations=[-387.6,-425.6],pivot=10.38,arm=8.8,radius=1.42
const period=6,arc=.55,angle=t=>arc*cos(t*tau/period)
const sides=[-1,1],gold=0xe8b565,brass=0xb87639,teal=0x42867c,ink=0x25373b,bone=0xded6bb
const ice=new T.Color(.23,1.71,1.42),fire=new T.Color(4.6,1.11,.12)

// The running clock belongs to the journey. Rendering and collision both sample
// the same angle, even after a pause. One contact reports at most one strike.
export function swing(device,player,dt){
  if(device.open){device.contact=false;return false}
  if(!(dt>0))return false
  const start=device.phase||0
  device.phase=(start+dt)%period
  const touching=device.contact
  device.contact=false
  if(!player||Math.abs(player.y)>.5||Math.abs(player.x-axis)>6.6)return false
  for(let i=0;i<2;i++){
    const dz=Math.max(0,Math.abs(player.z-stations[i])-.42)
    if(dz>.29)continue
    // Slice the player's 29 cm capsule at the face of the weight, then
    // project its upper end onto the arc swept during this frame.
    const reach=radius+Math.sqrt(.29*.29-dz*dz)
    const x=player.x-axis,h=pivot-(player.y||0)-1.46
    const a=(start+i*period/4)%period,b=a+dt
    const from=angle(a),to=angle(b)
    const low=b>=(a<=period/2?period/2:period*1.5)?-arc:Math.min(from,to)
    const high=b>=period?arc:Math.max(from,to)
    const nearest=clamp(Math.atan2(x,h),low,high)
    device.contact=(x-arm*sin(nearest))**2+Math.max(0,h-arm*cos(nearest))**2<=reach*reach
    return !touching&&device.contact
  }
  return false
}

// A pair of lancet ribs carries the axle on either side of the free arm.
// The two cables climb from the east pinnacles to the same high brake.
function frames({kit,put,box,m,plane,ring,drum,cap,lanterns},base){
  const shape=new T.Shape()
  shape.moveTo(-8.57,5.46).bezierCurveTo(-8.48,10.4,-4.74,12.47,0,15.35)
    .bezierCurveTo(4.74,12.47,8.48,10.4,8.57,5.46).lineTo(7.73,5.46)
    .bezierCurveTo(7.4,9.92,4.16,11.68,0,14.37)
    .bezierCurveTo(-4.16,11.68,-7.4,9.92,-7.73,5.46).closePath()
  const rib=new T.ExtrudeGeometry(shape,{depth:.33,curveSegments:12,bevelSegments:1,bevelSize:.055,bevelThickness:.061}).translate(0,0,-.165)
  const bead=join(sides.map(s=>new T.TubeGeometry(new T.CubicBezierCurve3(
    V(s*8.35,5.46,0),V(s*8.19,10.28,0),V(s*4.61,12.28,0),V(0,15.13,0)),16,.094,6)))
  // Fine drum fittings are culled at 19 m. These wires have a 45 m span.
  const rope=new T.CylinderGeometry(1,1,1,7)
  function cable(x,y,z,u,v,w){
    const a=u-x,b=v-y,c=w-z
    put(rope,m.bronze,(x+u)/2,(y+v)/2,(z+w)/2,.083,Math.hypot(a,b,c),.083,gold,
      Math.atan2(a,c),Math.atan2(Math.hypot(a,c),b),0,98)
  }
  for(const z of stations){
    for(const s of sides){
      const x=axis+8.62*s
      box(x,4.77,z,1.38,14.8,2.02,m.stone,ink,0,124)
      for(const h of [.68,5.68,10.12,12.1]){
        put(kit.slab,m.edge,x,h,z,2.02,.54,2.54,bone,0,0,0,104)
        box(x,h+.35,z,1.89,.17,2.38,m.bronze,gold,0,108)
      }
      put(kit.spire,m.bronze,x,12.41,z,2.14,2.29,2.14,teal,0,0,0,132)
      put(kit.grilleSpike,m.bronze,x,16.04,z,1.86,2.76,1.86,gold,0,0,0,117)
      for(const f of sides){
        const v=z+f*1.08
        box(x,5.71,v,.58,9.62,.43,m.bronze,teal,0,94)
        put(kit.spire,m.bronze,x,10.47,v,1.2,1.26,1.2,gold,0,0,0,101)
        box(x,3.36,v+.237*f,.15,3.79,.082,m.glow,ice,0,72)
        put(kit.star,m.bronze,x,7.98,v+.228*f,.51,1.24,1.6,gold,0,0,0,76)
        put(ring,m.bronze,axis+s*4.61,10.21,z+f*1.18,.666,.666,2.4,gold,0,0,0,88)
        put(kit.star,m.bronze,axis+s*4.61,10.21,z+f*1.21,.69,1.064,1.3,gold,0,0,0,88)
      }
      // Two opposed catch shoes receive the outstretched weights.
      put(kit.slab,m.bronze,x-s*.76,4.47,z,.41,1.69,1.49,brass,0,0,0,89)
      for(const f of sides)box(x-s*.99,4.47,z+f*.64,.76,1.16,.21,m.bronze,teal,0,72)
      lanterns.push(V(x-s*1.19,2.65,z))
      put(rib,m.edge,axis,0,z+s*.86,1,1,1,bone,0,0,0,137)
      put(rib,m.bronze,axis,1.91,z+s*.86,.977,.71,1.36,teal,0,0,0,113)
      put(bead,m.bronze,axis,0,z+s*1.108,1,1,1,gold,0,0,0,108)
      put(kit.ratchet,m.bronze,axis,pivot,z+s*1.09,4.71,4.71,2.43,brass,0,0,0,107)
      put(ring,m.bronze,axis,pivot,z+s*1.28,1.66,1.66,2.41,gold,0,0,0,95)
      put(ring,m.glow,axis,pivot,z+s*1.3,1.36,1.36,1,ice,0,0,0,93)
      for(let j=0;j<12;j++){
        const a=j*PI/6
        put(kit.slab,m.bronze,axis+1.47*sin(a),pivot+1.47*cos(a),z+s*1.31,
          j%3?.082:.16,j%3?.22:.43,.11,gold,0,0,-a,68)
      }
      put(kit.spire,m.bronze,axis,14.76,z+s*.87,1.44,1.11,1.44,gold,0,0,0,111)
      put(kit.jewel,m.glow,axis,13.61,z+s*.87,.53,.71,.74,ice)
      // Dark calibrated sill. The turquoise ends stand outside the strike.
      box(axis,.031,z+1.07*s,12.5,.047,.078,m.bronze,gold,0,69)
      box(axis+6.61*s,.031,z,.64,.047,2.28,m.bronze,teal,0,79)
      for(const d of sides)box(axis+6.61*s,.065,z+d*.76,.38,.016,.19,m.glow,ice,0,76)
      for(let j=-12;j<=12;j++){
        const long=j%3===0
        box(axis+j*.5,.06,z+s*(long?.83:.94),long?.106:.057,.018,long?.39:.17,m.bronze,long?gold:brass,0,56)
      }
    }
    put(plane,m.edge,axis,.048,z,12.58,2.21,1,ink,0,-PI/2,0,79)
    put(drum,m.bronze,axis,pivot,z,1.21,2.59,1.21,ink,0,PI/2,0,99)
    put(drum,m.bronze,axis,pivot,z,.41,3.16,.41,gold,0,PI/2,0,93)
    put(kit.slab,m.bronze,axis,14.78,z,.97,.62,2.39,teal,0,0,0,117)
    put(cap,m.bronze,axis,16.63,z,.42,3.68,.42,brass,0,0,0,126)
    let x=axis+9.34,y=12.35,v=z
    for(let i=1;i<=6;i++){
      const t=i/6,u=lerp(axis+9.34,base.x-.54,t),h=lerp(12.35,20.9,t)-(z===stations[0]?10:6)*t*(1-t)
      const w=lerp(z,base.z+(z===stations[0]?.18:-.18),t)
      cable(x,y,v,u,h,w)
      x=u;y=h;v=w
    }
    put(kit.windlass,m.bronze,axis+9.34,12.35,z,1.86,1.86,1.76,brass,0,0,0,89)
  }
}

// Bake each moving assembly into one mesh per finish, shared by both gates.
function casting(){
  const pieces=[]
  return {
    add(g,x,y,z,w,h=w,d=w,roll=0,pitch=0){
      pieces.push(g.clone().scale(w,h,d).rotateX(pitch).rotateZ(roll).translate(x,y,z))
    },
    finish:()=>join(pieces)
  }
}
function weights({kit,cube,drum,ring}){
  const green=casting(),gilt=casting(),lamp=casting()
  const rim=new T.CylinderGeometry(1,1,1,40)
  const inset=new T.RingGeometry(.521,.57,36)
  const sand=new T.ConeGeometry(1,1,8)
  green.add(rim,0,-arm,0,radius,.69,radius,0,PI/2)
  gilt.add(rim,0,-arm,0,radius+.012,.21,radius+.012,0,PI/2)
  for(const s of sides){
    green.add(kit.slab,s*.267,-3.95,0,.193,7.51,.29,-s*.022)
    gilt.add(cube,s*.385,-4.01,0,.047,7.45,.201,-s*.022)
    gilt.add(ring,0,-arm,s*.357,1.31,1.31,1.64)
    lamp.add(ring,0,-arm,s*.364,1,1,1.3)
    gilt.add(inset,0,-arm,s*.367,1)
    // A winged hourglass, in relief on both faces of the weight.
    for(const f of sides){
      gilt.add(kit.slab,0,-arm+.37*f,.389*s,.643,.089,.083)
      lamp.add(sand,0,-arm+.17*f,.38*s,.188,.321,.057,f>0?PI:0)
      for(const d of sides){
        gilt.add(cube,d*.14,-arm+.17*f,.389*s,.044,.425,.08,-d*f*.57)
        gilt.add(kit.sunRay,d*.508,-arm+.164*f,.375*s,.378,.59,.54,(d<0?PI:0)+d*f*.49)
      }
    }
    for(const f of sides){
      gilt.add(kit.star,0,-arm+.76*f,.375*s,.096,.22,.53)
      gilt.add(kit.star,.755*f,-arm,.373*s,.218,.116,.38)
    }
    // The short hand on the outside of the bearing follows the long one.
    gilt.add(kit.slab,0,-.83,s*1.419,.17,1.54,.103)
    lamp.add(kit.star,0,-1.59,s*1.433,.22,.49,1)
    for(let j=0;j<12;j++){
      const a=j*PI/6
      gilt.add(cube,1.17*sin(a),-arm+1.17*cos(a),s*.37,j%3?.064:.12,.167,.065,-a)
    }
  }
  for(const h of [1.12,3.61,4.67,7.18])gilt.add(kit.slab,0,-h,0,.94,.161,.44)
  lamp.add(kit.jewel,0,-4.14,0,.27,.42,.42)
  for(const h of [2.31,5.93])gilt.add(kit.star,0,-h,0,.427,1.28,2)
  return [green.finish(),gilt.finish(),lamp.finish()]
}

function brake({kit,m,put,box,drum,cube,ring,lanterns},{x,z,rx,rz}){
  const y=17.92
  put(kit.slab,m.edge,x,y+.16,z,rx*2,.32,rz*2,bone)
  put(kit.slab,m.bronze,x,y+.59,z,1.047,.86,1.16,teal)
  put(kit.windlass,m.bronze,x-.54,y+2.98,z,1.2,1.2,1.24,teal)
  put(drum,m.bronze,x,y+1,z,.227,1.46,.227,gold,0,PI/2)
  for(const s of sides){
    box(x-.54,y+1.67,z+s*.648,.213,2.74,.139,m.bronze,ink)
    put(drum,m.bronze,x-.54,y+2.98,z+s*.61,.25,.26,.25,gold,0,PI/2)
    put(kit.star,m.bronze,x-.54,y+2.98,z+s*.754,.212,.213,.426,teal)
    put(kit.ratchet,m.bronze,x,y+1,z+s*.54,1.54,1.54,1.6,brass)
    put(drum,m.bronze,x,y+1,z+s*.654,.457,.062,.457,ink,0,PI/2)
    put(ring,m.bronze,x,y+1,z+s*.696,.455,.455,1.12,gold)
    put(kit.star,m.bronze,x,y+1,z+s*.748,.401,.401,.56,gold)
  }
  box(x+.54,y+.69,z,.086,.087,1.14,m.bronze,gold)
  put(ring,m.bronze,x,y+.045,z,1.29,1.29,1,gold,0,-PI/2)
  lanterns.push(V(x+.34,y+1.69,z))
  const bar=casting(),signal=casting()
  for(const f of sides){
    bar.add(cube,0,.593,.271*f,.13,1.26,.111)
    bar.add(kit.slab,0,1.237,.374*f,.236,.306,.16)
  }
  bar.add(drum,0,1.24,0,.156,.82,.156,0,PI/2)
  signal.add(drum,0,1.24,0,.169,.57,.169,0,PI/2)
  signal.add(kit.jewel,0,.78,0,.24,.256,.38)
  return [bar.finish(),signal.finish()]
}

export function escapement(parts){
  const {scene,layout,m,cube,disc}=parts
  const {base}=layout.escapement
  frames(parts,base)
  function batch(geo,mat,n,color,name){
    const o=new T.InstancedMesh(geo,mat,n)
    o.name=name
    if(color){
      o.layers.enable(2)
      const tint=new T.Color(color)
      for(let i=0;i<n;i++)o.setColorAt(i,tint)
    }
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(o)
    return o
  }
  const moving=weights(parts).map((g,i)=>batch(g,i===2?m.glow:m.bronze,2,[teal,gold,fire][i],'Clock pendulums'))
  const lever=brake(parts,base).map((g,i)=>batch(g,i?m.glow:m.bronze,1,i?fire:gold,'Twin brake'))
  const shade=batch(disc,new T.MeshBasicMaterial({color:0xbe2413,transparent:true,opacity:.58,depthWrite:false}),2,null,'Sweep shadow')
  const mark=casting(),rails=casting()
  for(const s of sides){
    for(let j=0;j<2;j++)mark.add(cube,.27-j*.47,s*.24,0,.16,.667,.02,s*.75)
    for(let j=0;j<8;j++)rails.add(cube,(j-3.5)*1.5,0,s*1.145,1.34,.026,.134)
  }
  const ahead=batch(mark.finish(),m.glow,2,fire,'Half-second lead')
  // At close range in portrait view the bob can leave the viewport entirely.
  // The whole threshold brightens before a central sweep, then fades behind it.
  const warning=batch(rails.finish(),m.glow,2,fire,'Sweep countdown')
  const pose=new T.Object3D(),light=new T.Color()
  const rows=[...moving,...lever,shade,ahead,warning]
  for(const row of rows)row.boundingSphere=row.count===1?
    new T.Sphere(V(base.x,19,base.z),2):new T.Sphere(V(axis,5,(stations[0]+stations[1])/2),23)
  for(let i=0;i<2;i++)warning.setMatrixAt(i,pose.matrix.makeTranslation(axis,.067,stations[i]))
  let lastPhase,lastLock,lock=layout.escapement.open?1:0
  function update(dt){
    const {phase=0,open}=layout.escapement
    lock=open?clamp(lock+dt/.88):0
    if(phase===lastPhase&&lock===lastLock)return
    lastPhase=phase;lastLock=lock
    const latched=fade(lock,0,1)
    shade.visible=ahead.visible=warning.visible=!open
    for(let i=0;i<2;i++){
      const t=phase+i*period/4,r=lerp(angle(t),i?.84:-.84,latched)
      pose.position.set(axis,pivot,stations[i])
      pose.scale.setScalar(1)
      pose.rotation.set(0,0,r)
      pose.updateMatrix()
      for(let j=0;j<3;j++)moving[j].setMatrixAt(i,pose.matrix)
      light.copy(fire).multiplyScalar(1-.7*Math.abs(r)/arc).lerp(ice,latched)
      moving[2].setColorAt(i,light)
      if(open)continue
      const x=arm*sin(r),future=arm*sin(angle(t+.55))
      pose.position.set(axis+x,.077,stations[i])
      pose.rotation.set(-PI/2,0,0)
      pose.scale.set(1.65,.71,1)
      pose.updateMatrix()
      shade.setMatrixAt(i,pose.matrix)
      pose.position.set(axis+future,.094,stations[i])
      pose.rotation.z=future>x?0:PI
      pose.scale.setScalar(1)
      pose.updateMatrix()
      ahead.setMatrixAt(i,pose.matrix)
      ahead.setColorAt(i,light.copy(fire).multiplyScalar(.42+.41*Math.abs(future-x)))
      const pulse=1-fade(Math.abs(angle(t+.23)),.12,.46)
      warning.setColorAt(i,light.setRGB(.57+4.2*pulse,.14+.22*pulse,.025))
    }
    pose.position.set(base.x,18.92,base.z)
    pose.rotation.set(0,0,lerp(-.67,.72,fade(lock,0,.49)))
    pose.scale.setScalar(1)
    pose.updateMatrix()
    for(let j=0;j<2;j++)lever[j].setMatrixAt(0,pose.matrix)
    lever[1].setColorAt(0,open?ice:fire)
    for(let j=0;j<rows.length;j++)if(rows[j]!==warning)rows[j].instanceMatrix.needsUpdate=true
    warning.instanceColor.needsUpdate=true
    moving[2].instanceColor.needsUpdate=lever[1].instanceColor.needsUpdate=ahead.instanceColor.needsUpdate=true
  }
  update(0)
  return update
}
