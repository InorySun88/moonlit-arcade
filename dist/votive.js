import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,lerp,fade,grid,rings,tube,ellipsoid,join} from './geometry.js'

export function votiveAt(zone){
  const t=zone.shrine||zone.center||zone.cells[0]
  return {x:t.x-2.1,y:t.h,z:t.z-1.45}
}

// Building a district can furnish its sanctuaries, but only beside the statue
// and towards the corners. This close to either centre line [x,z] of the tile,
// the floor stays free and a rollback point needs no scene to prove it.
const aisles={1:[4,4],2:[1.1,1.4],3:[1.8,1.8],4:[4,4],5:[1.1,1.5],6:[4,4],7:[4,4],8:[2.6,2.6],9:[.9,.9],10:[.6,1],11:[0,2],12:[1.7,1.7]}
export function openAisle(map,p){
  const tile=map.at(p.x,p.z,p.y),wide=aisles[map.area.id]
  if(!tile||!wide)return false
  const x=p.x-tile.x,z=p.z-tile.z
  return (Math.abs(x)<wide[0]||Math.abs(z)<wide[1])&&(x<-3.4||x>-.9||z<-2.7||z>-.2)
}

// The Keeper carries the last light in a broken moon. Model in frontal
// coordinates, then turn the entire casting east at each shrine.
function statue(m,far=false){
  const stone=[],wings=[],blue=[],gold=[],stars=[],fire=[]
  const gem=(x,y,z,w,h,d=w)=>new T.OctahedronGeometry().scale(w,h,d).translate(x,y,z)
  const halo=(r,d,y,z)=>new T.TorusGeometry(r,d,far?3:6,far?24:64).translate(0,y,z)
  const tier=(r,b,h,y)=>new T.CylinderGeometry(r,b,h,12).translate(0,y,0)
  blue.push(tier(.82,.91,.14,.07),tier(.58,.69,.22,.28),tier(.59,.69,.08,.46))
  gold.push(tier(.77,.82,.04,.155),tier(.7,.59,.04,.406))
  for(let i=0;i<12;i++){
    const a=i*tau/12
    gold.push(gem(0,.28,.626,.063,.114,.061).rotateY(a))
    stars.push(gem(0,.28,.674,.018,.035).rotateY(a))
  }

  // Carve the flutes through the hem, gathering them at the girdle.
  stone.push(rings([[.47,.51,.4],[.56,.47,.38],[1,.34,.29],[1.35,.285,.221],[1.64,.188,.175],
    [1.85,.262,.213],[2,.312,.163],[2.11,.104,.101],[2.25,.083,.09]],far?28:64,far?10:30,(a,y,w,d)=>{
    const fold=(.039*cos(13*a+y)+.012*sin(21*a-2*y))*(1-fade(y,.47,1.68))
    return [(w+fold)*sin(a),y,(d+fold)*cos(a)]
  }))
  gold.push(rings([[1.54,.221,.204],[1.59,.212,.195],[1.65,.202,.186]],28,4))
  const stole=(u,v)=>{
    const h=1-v
    return [(u*2-1)*(.087+.063*h),.53+v*1.029+.108*Math.abs(u*2-1)*h,.223+.236*h**1.24-.02*(2*u-1)**2]
  }
  blue.push(grid(far?4:12,far?6:16,stole))
  for(const u of [0,1])gold.push(tube(Array.from({length:12},(_,i)=>stole(u,i/11)),.009))
  for(let i=0;i<4;i++){
    const [x,y,z]=stole(.5,.126+i*.232)
    gold.push(gem(x,y,z,.048,.103,.034))
    stars.push(gem(x,y,z+.022,.018,.049,.017))
  }
  // Hood folds down the back, leaving the fitted brow and lowered eyes free.
  const veil=(u,v)=>{
    const a=(2*u-1)*(2.26+.88*v**8),r=.314-.118*v+.039*cos(a*9)*(1-v)
    return [r*sin(a),1.79+.725*v-.117*cos(a)*(1-v),-.025-r*cos(a)]
  }
  wings.push(grid(far?16:48,far?7:18,veil),ellipsoid(0,2.481,-.019,.195,.096,.201,far?8:24))
  stone.push(rings([[2.118,.014,.019,.146],[2.153,.072,.064,.11],[2.23,.125,.125,.062],
    [2.35,.132,.133,.046],[2.44,.084,.091,.032],[2.475,.003,.003,.03]],far?12:32,far?7:18),
    ellipsoid(0,2.242,.182,.017,.039,.016,10))
  blue.push(tube([[-.029,2.184,.177],[0,2.18,.181],[.029,2.184,.177]],.003))
  gold.push(gem(0,2.373,.194,.034,.073),halo(.409,.019,2.314,-.23),halo(.529,.008,2.314,-.23))
  stars.push(halo(.458,.007,2.314,-.23))
  for(let i=0;i<24;i++){
    const a=tau*i/24
    gold.push(gem(0,.53,0,.022,i%3?.056:.152).rotateZ(a).translate(0,2.314,-.23))
    if(i%3===0)stars.push(gem(0,.545,0,.013,.072).rotateZ(a).translate(0,2.314,-.208))
  }

  for(const s of [-1,1]){
    const cord=(points,r)=>tube(points.map(([x,y,z])=>[s*x,y,z]),r)
    blue.push(cord([[.021,2.264,.191],[.064,2.255,.173],[.109,2.27,.136]],.005))
    gold.push(tube(Array.from({length:22},(_,i)=>veil(s>0?1:0,i/21)),.012),
      cord([[.13,2.145,.1],[.133,2.029,.172],[0,1.827,.227]],.011),
      cord([[.11,1.604,.166],[.154,1.23,.217],[.19,.85,.304],[.324,.52,.35]],.013))
    // The mantle wraps the elbows. Its turned-up cuffs support the crescent.
    wings.push(rings([[1.06,.008,.008,.074,.4*s],[1.28,.077,.107,.09,.37*s],
      [1.62,.14,.199,.147,.319*s],[1.84,.117,.17,.05,.316*s],
      [2,.096,.131,.018,.267*s],[2.064,.012,.01,.014,.232*s]],far?8:24,far?8:21))
    stone.push(cord([[.32,1.638,.139],[.283,1.63,.294],[.132,1.682,.486]],.075),
      ellipsoid(s*.091,1.68,.513,.094,.047,.069))
    gold.push(cord([[.233,1.644,.364],[.194,1.655,.416]],.087),
      cord([[.191,2.061,.108],[.308,1.973,.152],[.423,1.856,.086],[.407,1.821,-.02]],.013),
      cord([[.32,1.988,.13],[.42,1.901,.085],[.447,1.793,.075],[.459,1.611,.116],[.421,1.354,.12],[.4,1.082,.076]],.011),
      gem(s*.433,1.83,.091,.04,.088,.06))
    stars.push(gem(s*.465,1.83,.091,.027,.053,.036))
    if(!far)for(let i=0;i<4;i++)stone.push(cord([[.123,1.663,.502+i*.022],[.076,1.66,.531+i*.022],[.017,1.682,.528+i*.022]],.012))
    gold.push(grid(far?5:12,far?9:24,(u,v)=>{
      const a=u*tau,b=v*1.88,r=.058*(1-v*v)
      return [s*(.293+r*cos(a))*sin(b),2-(.293+r*cos(a))*cos(b),.533+r*sin(a)]
    },true,s<0))
    // Each pinion has a convex ridge, swept tip and recessed trailing vane.
    for(let j=0;j<2;j++)for(let i=0;i<11;i++){
      const k=i/10
      const feather=(u,v)=>{
        const a=u*tau,taper=sin(PI*v)**.67,w=.129*taper
        const x=lerp(.214+.19*k,(1.21-.54*k*k)*(1-j*.232),v)+.134*sin(PI*v)
        const y=lerp(1.84-.15*k,3.09-2.17*k-j*(.4-.62*k),v)
        return [s*(x+w*sin(a)*(1-k*1.97)),y-w*sin(a)*sin(k*PI),
          -.116-.33*v+(.034*cos(a)+.029*cos(a)**9)*taper+.081*j+.054*k]
      }
      const layer=j?stone:wings
      layer.push(grid(far?4:10,far?6:14,feather,true,s<0))
      if(!far&&j&&i%2===0)gold.push(tube(Array.from({length:9},(_,n)=>feather(0,.14+n*.1)),.008,5))
    }
    for(const [x,h] of [[.54,.32],[.66,.19],[.43,.14]]){
      const z=Math.sqrt(.745**2-x*x)
      stone.push(new T.CylinderGeometry(.036,.042,h,10).translate(s*x,.169+h/2,z))
      fire.push(ellipsoid(s*x,.232+h,z,.022,.066,.022,9))
    }
  }
  stars.push(gem(0,1.957,.533,.07,.147),gem(0,1.957,.533,.119,.038,.041),gem(0,1.837,.231,.032,.054))
  return [
    [join(blue),m.edge,0x657790],[join(stone),m.plain,0xf3e7ce],[join(wings),m.plain,0xb3c1ce],
    [join(gold),m.bronze,0xe4b36e],[join(stars),m.glow,new T.Color(.59,3.1,4.2)],
    [join(fire),m.glow,new T.Color(6,2.5,.46)]
  ]
}
export function buildVotives({layout,m,put,lanterns,proxies}){
  const casts=statue(m)
  if(layout.chapel||layout.vintage){
    // Same feather sweeps and profile at a distance. Prayer always uses the full casting.
    const far=statue(m,true)
    for(const [i,[g]] of casts.entries()){
      g.userData.detailRange=14
      proxies.set(g,far[i][0])
    }
  }
  for(const zone of layout.zones.values()){
    if(zone.type!=='休息'&&zone.type!=='入口')continue
    const {x,y,z}=votiveAt(zone)
    for(const [g,mat,c] of casts)put(g,mat,x,y,z,1,1,1,c,PI/2)
    lanterns.push(V(x+1.42,y+1.47,z))
    layout.block(x,z,.87,.88,3.1).layer=y
  }
}

// Both figures stay within one floor cell. Move closer along the line
// between them in portrait so that the raised hands still read in profile.
export function framePrayer(camera,{x,y,z},t){
  const narrow=fade(camera.aspect,1.24,.43),push=fade(t,0,1.78)*fade(t,3.32,2.29)
  camera.position.set(x+3.36+1.06*narrow-.28*push,y+1.34+.18*narrow-.16*push,z+2.96-.92*narrow-.25*push)
  camera.lookAt(x+1.16+.098*narrow,y+1.36-.112*push-.224*narrow,z+.07)
  camera.fov=Math.atan(Math.max(.64,(.678-.156*narrow)/camera.aspect))*360/PI
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export function prayerLight(scene){
  const mat=new T.MeshBasicMaterial({color:new T.Color(.63,2.2,3.4),transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const parts=[.64,.76].map(r=>new T.TorusGeometry(r,.005,5,64))
  for(let i=0;i<12;i++)parts.push(new T.OctahedronGeometry().scale(.027,i%3?.056:.142,.01).translate(0,.7,0).rotateZ(i*tau/12))
  const circle=new T.Mesh(join(parts).rotateX(-PI/2),mat)
  const dust=new T.InstancedMesh(new T.OctahedronGeometry(),mat,64)
  dust.frustumCulled=false
  const matrix=new T.Matrix4()
  scene.add(circle,dust)
  circle.visible=dust.visible=false
  return (p,t)=>{
    const q=fade(t,.92,1.47)*fade(t,2.94,2.17)
    circle.visible=dust.visible=q>0
    if(!q)return 0
    mat.opacity=q*.78
    circle.position.copy(p).y+=.042
    circle.rotation.y=t*.54
    circle.scale.setScalar(.43+.57*q)
    for(let i=0;i<dust.count;i++){
      const v=(i*.618+t*.63)%1,a=i*3.71+t*.94,r=.64+.091*cos(i)-v*.36
      const size=(.005+.007*sin(i)**2)*sin(PI*v)
      matrix.makeScale(size,3*size,size)
      if(i<40)matrix.setPosition(p.x+r*cos(a),p.y+1.61*v,p.z+r*sin(a))
      else if(i<56){
        // A strand of sparks falls from the moon into the joined hands.
        const curl=.118*sin(PI*v)
        matrix.setPosition(p.x-1.567+1.22*v,p.y+1.96-1.166*v+curl*(1+cos(a)),p.z+curl*sin(a))
      }else{
        // Eight points break away from the halo as she lifts her head.
        const angle=i*PI/4+.33*t,spread=fade(t,1.56,2.64),radius=.458+spread*.39
        const d=.023*q*(1-.58*spread)
        matrix.makeScale(d,2*d,d)
        matrix.setPosition(p.x-2.28+.17*spread,p.y+2.314+radius*sin(angle),p.z+radius*cos(angle))
      }
      dust.setMatrixAt(i,matrix)
    }
    dust.instanceMatrix.needsUpdate=true
    return q
  }
}
