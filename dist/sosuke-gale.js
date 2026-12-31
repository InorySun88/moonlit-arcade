import * as T from './vendor/three.js'
import {V,clamp,lerp,fade,tau} from './geometry.js'

// The insert is loaded only on demand. Each particle has a fixed birth time in
// seconds, while its emitter follows a live socket on the active quality tier.
const Q=()=>new T.Quaternion(),mat=()=>new T.Matrix4()
const ident=[1,1,1,1],Y=V(0,1,0),Z=V(0,0,1)
function curve(v,t,r=.5){
 if(typeof v==='number')return v
 if(!Array.isArray(v))return lerp(curve(v.a,t),curve(v.b,t),r)
 if(t<=v[0][0])return v[0][1]
 for(let i=1;i<v.length;i++){
  const a=v[i-1],b=v[i]
  if(t>b[0])continue
  const d=b[0]-a[0],u=(t-a[0])/d
  return lerp(a[1],b[1],u*u*(3-2*u))+d*u*(1-u)*(a[3]*(1-u)-b[2]*u)
 }
 return v.at(-1)[1]
}
function gradient(keys,t,j){
 let i=1
 while(i<keys.length&&keys[i][0]<t)i++
 if(i===keys.length)return keys[i-1][j]
 const a=keys[i-1],b=keys[i]
 return lerp(a[j],b[j],clamp((t-a[0])/(b[0]-a[0]||1)))
}
function color(c,t,r){
 if(Array.isArray(c))return c
 if(c.random)return color(c.random,r,r)
 if(c.lo){
  let a=color(c.lo,t,r),b=color(c.hi,t,r)
  return a.map((v,i)=>lerp(v,b[i],r))
 }
 return [gradient(c.rgb,t,1),gradient(c.rgb,t,2),gradient(c.rgb,t,3),gradient(c.a,t,1)]
}
const vertexShader=`
attribute vec4 fxTint,fxTile;
uniform vec4 xf,xfMask,scroll;
uniform float secs;
varying vec4 tint,st;
void main(){
  vec2 v=uv*fxTile.xy+fxTile.zw;
  tint=fxTint;
  #ifdef USE_COLOR_ALPHA
    tint*=color;
  #endif
  st=vec4(v*xf.xy+xf.zw,uv*xfMask.xy+xfMask.zw)+secs*scroll;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const fragmentShader=`
uniform sampler2D tex,mask;
uniform vec4 tone;
uniform float gain,kind,density;
varying vec4 tint,st;
void main(){
  vec4 rgb=texture2D(tex,st.xy),a=texture2D(mask,st.zw);
  vec3 c=rgb.rgb*tint.rgb*tone.rgb;
  float alpha=tint.a*rgb.a*tone.a*a.r*a.a*density;
  if(kind>1.5){
    float k=max(max(rgb.r,rgb.g),rgb.b);
    c/=max(pow(k,.86),.001);
    alpha*=k;
  }
  if(alpha<.001)discard;
  if(kind>.5&&kind<1.5)c=1.-exp(-1.28*c*gain*max(.0,alpha));
  else c*=gain;
  // Cool the particle light only. Preserve the warm stage and the white-hot tip.
  c=max(c,vec3(0.));
  float peak=max(c.r,max(c.g,c.b)),low=min(c.r,min(c.g,c.b));
  float mid=c.r+c.g+c.b-peak-low;
  c=vec3(.025*peak+.87*low,.15*peak+.56*mid+.24*low,1.07*peak);
  // The battle target is linear and will be tone mapped after the particles blend.
  c=kind>.5&&kind<1.5?c*(.22+1.02*c):c*c;
  gl_FragColor=vec4(c,clamp(alpha,0.,1.));
}`

function surface(s,images,white,seconds){
  const uniforms={tex:{value:images[s.map]||white},mask:{value:images[s.mask]||white},secs:seconds}
  for(const k of ['xf','xfMask','scroll','tone'])uniforms[k]={value:new T.Vector4(...s[k])}
  for(const k of ['gain','kind','density'])uniforms[k]={value:s[k]}
  return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,
    depthWrite:false,depthTest:s.depth,vertexColors:true,side:T.DoubleSide,forceSinglePass:true,
    blending:s.add?T.CustomBlending:T.NormalBlending,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor})
}

function batch(g,material,order,count){
  const b=new T.BufferGeometry()
  b.setAttribute('position',new T.Float32BufferAttribute(g.p,3))
  if(g.uv)b.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2))
  if(g.col)b.setAttribute('color',new T.Float32BufferAttribute(g.col,4))
  b.setIndex(g.idx)
  for(const name of ['fxTint','fxTile']){
    const attr=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
    b.setAttribute(name,attr)
    if(name==='fxTile')for(let i=0;i<count;i++)attr.setXYZW(i,1,1,0,0)
  }
  const m=new T.InstancedMesh(b,material,count)
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false;m.renderOrder=order;m.visible=false
  return m
}

const orig=V(),basis=Q(),unit=V(),loc=V(),p=V(),dir=V(),q=Q(),size=V(),vel=V(),aux=V(),right=V(),up=V(),toward=V(),spin=Q(),rot=new T.Euler(),matrix=mat()

function emit({mesh,ps,sparks,count},frame,transform,cam){
  const t=frame*(ps.speedup||1)/30,uv=ps.uv
  const {fxTint:tint,fxTile:tile}=mesh.geometry.attributes
  transform.decompose(orig,basis,unit)
  if(!Number.isFinite(basis.w)||unit.lengthSq()<.000001)return
  const end=mesh.count+count
  for(let j=sparks.length-1;j>=0&&mesh.count<end;j--){
    const a=sparks[j],age=t-a.birth
    if(age<-.00001||age>=a.life)continue
    const u=clamp(age/a.life),r=a.r
    const sample=v=>curve(v,u,r)
    const c=ps.cc?color(ps.cc,u,a.k):ident
    const alpha=c[3]*a.col[3]
    if(alpha<.002)continue
    // A spark left behind by a moving boot or spear keeps its birth transform.
    if(ps.world)(a.world??=transform.clone()).decompose(orig,basis,unit)
    const sx=a.size[0],sy=a.size[1]??sx,sz=a.size[2]??sx
    const sc=ps.sc,sc0=sc?sample(sc[0]):1
    size.set(sx*sc0,sy*(sc?.[1]!=null?sample(sc[1]):sc0),sz*(sc?.[2]!=null?sample(sc[2]):sc0)).multiply(unit)
    if(Math.abs(size.x)<.000001||Math.abs(size.y)<.000001)continue
    loc.copy(a.p);dir.copy(a.d)
    let speed=a.speed,distance=speed*age
    if(ps.limit){
     const lim=Math.abs(sample(ps.limit[0])),k=ps.limit[1]*35
     if(k>0&&lim<Math.abs(speed)){
      const cap=Math.sign(speed)*lim
      distance=cap*age+(speed-cap)*(1-Math.exp(-k*age))/k
      speed=cap+(speed-cap)*Math.exp(-k*age)
     }
    }
    const v=ps.velocity
    if(v){
     const mult=sample(v[4])
     vel.set(-sample(v[0]),sample(v[1]),sample(v[2]))
     if(v[8])vel.applyQuaternion(spin.copy(basis).invert())
     vel.addScaledVector(aux.copy(loc).normalize(),curve(v[3],u*.55,r))
     distance*=mult
     loc.addScaledVector(vel,age*mult)
     const x=sample(v[5]),y=-sample(v[6]),z=-sample(v[7])
     if(x||y||z){
      rot.set(x*age*tau,y*age*tau,z*age*tau,'YXZ')
      loc.applyEuler(rot);dir.applyEuler(rot)
     }
    }else vel.set(0,0,0)
    loc.addScaledVector(dir,distance)
    vel.addScaledVector(dir,speed)
    if(ps.noise){
     const [amp,freq,scroll]=ps.noise,h=sample(amp)*age*.35,b=age*(freq*8+scroll)+r*71
     loc.x+=Math.sin(b)*h;loc.y+=Math.cos(b*.91)*h;loc.z+=Math.cos(b*1.91)*h
    }
    p.copy(loc).multiply(unit).applyQuaternion(basis).add(orig)
    vel.multiply(unit).applyQuaternion(basis)
    if(ps.gravity){const g=sample(ps.gravity)*-9.81;p.y+=.5*g*age*age;vel.y+=g*age}
    if(ps.mode===1){
     toward.set(0,0,1).applyQuaternion(cam.quaternion)
     up.copy(vel)
     if(up.lengthSq()<1e-9)up.copy(dir).applyQuaternion(basis)
     up.addScaledVector(toward,-up.dot(toward)).normalize()
     right.crossVectors(up,toward).normalize()
     q.setFromRotationMatrix(matrix.makeBasis(right,up,toward))
     const h=ps.stretch[0]*size.y+ps.stretch[1]*vel.length()
     size.y=h;size.z=1
    }else if(ps.mode===2)q.setFromAxisAngle(V(1,0,0),-Math.PI*.5)
    else if(ps.mode===3)q.setFromAxisAngle(Y,Math.atan2(cam.position.x-p.x,cam.position.z-p.z))
    else if(ps.align===2)q.copy(basis)
    else if(ps.align===1)q.identity()
    else if(ps.align===3)q.setFromRotationMatrix(matrix.lookAt(cam.position,p,Y))
    else if(ps.align===4&&vel.lengthSq()>.00001)q.setFromUnitVectors(Z,vel.normalize())
    else q.copy(cam.quaternion)
    if(a.spin)q.multiply(a.spin)
    const rc=ps.rc
    const angle=i=>(a.rot[i-(3-a.rot.length)]||0)+age*(rc?.[i-(3-rc.length)]!=null?curve(rc[i-(3-rc.length)],u*.5,r):0)
    q.multiply(spin.setFromEuler(rot.set(angle(0),-angle(1),-angle(2),'YXZ')))
    if(ps.pivot){
     aux.set(-ps.pivot[0],ps.pivot[1],ps.pivot[2]).multiply(size)
     p.add(aux.applyQuaternion(q))
    }
    if(uv){
     const [nx,ny,track,start,cycles,mode,row,randomRow]=uv
     const index=Math.floor((curve(track,(u*cycles)%1,r)+curve(start,0,a.k))*(mode?nx:nx*ny)+.0001)
     const iy=mode?(randomRow?Math.floor(a.k*ny):row):Math.floor(index/nx)%ny
     tile.setXYZW(mesh.count,1/nx,1/ny,(index%nx)/nx,1-(iy+1)/ny)
    }
    mesh.setMatrixAt(mesh.count,matrix.compose(p,q,size))
    tint.setXYZW(mesh.count,c[0]*a.col[0],c[1]*a.col[1],c[2]*a.col[2],alpha)
    mesh.count++
  }
}

// Only the first mesh.count instances will be drawn. A culled or skipped
// render can leave a pending range, so replace it rather than accumulating it.
function uploadVisible(attribute,count){
  attribute.clearUpdateRanges()
  if(count<attribute.count)attribute.addUpdateRange(0,count*attribute.itemSize)
  attribute.needsUpdate=true
}

function effectLayer(data,textures){
  const layer=new T.Group(),white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
  layer.name='GaleBurst'
  white.needsUpdate=true
  const seconds={value:0},materials=data.surfaces.map(s=>surface(s,textures,white,seconds))
  // Group only equal render orders, so the ribbons retain their layering in front of the blast.
  const groups=new Map()
  for(const {systems} of data.layers)for(const s of systems){
    const key=[s.shape,s.style,s.order,!!s.ps.uv].join('/')
    if(!groups.has(key))groups.set(key,{capacity:0,systems:[]})
    const g=groups.get(key)
    g.capacity+=s.count;g.systems.push(s)
  }
  for(const {capacity,systems} of groups.values()){
    const {shape,style,order}=systems[0]
    const mesh=batch(data.shapes[shape],materials[style],order,capacity)
    // The grouping key separates animated tile UVs from fixed (1,1,0,0) UVs.
    mesh.userData.animatedTile=!!systems[0].ps.uv
    layer.add(mesh)
    for(const s of systems){
      s.mesh=mesh
      s.local=mat().fromArray(s.local)
      s.sparks=s.sparks.map(([birth,life,p,d,size,rot,speed,col,spin,r,k])=>({
        birth,life,p:V(...p),d:V(...d),size,rot,speed,col,spin:spin&&Q().fromArray(spin),r,k
      }))
    }
  }
  const transform=mat(),events=data.layers
  function draw(frame,body,camera){
    seconds.value=frame/30
    for(const m of layer.children)m.count=0
    for(const {anchor,systems,frame:start} of events){
      if(frame<start)continue
      let base
      for(const s of systems)if(frame>=s.start&&frame<s.end){
        base??=anchor?body.getObjectByName(anchor):body
        transform.multiplyMatrices(base.matrixWorld,s.local)
        if(!anchor)transform.elements[13]+=.024 // clear the slightly raised seal in the ring
        emit(s,frame-s.start,transform,camera)
      }
    }
    for(const m of layer.children){
      m.visible=m.count>0
      if(!m.visible)continue
      const {fxTint,fxTile}=m.geometry.attributes
      uploadVisible(m.instanceMatrix,m.count)
      uploadVisible(fxTint,m.count)
      if(m.userData.animatedTile)uploadVisible(fxTile,m.count)
    }
  }
  function dispose(){
    layer.removeFromParent()
    for(const m of layer.children){m.geometry.dispose();m.dispose()}
    for(const m of materials)m.dispose()
    for(const t of textures)t.dispose()
    white.dispose()
  }
  return {layer,draw,dispose}
}

export async function galeBurst(skin,signal){
  const lens=()=>skin.scene?.getObjectByName('GaleLens')
  if(!skin.has('GaleBurst')||!lens())throw Error('GaleBurst is unavailable')
  const {seconds,mark,beats}=lens().userData
  const response=await fetch('./art/sosuke-gale.bin',{signal})
  if(!response.ok)throw Error('GaleBurst '+response.status)
  const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json()
  signal.throwIfAborted()
  const loader=new T.TextureLoader(),wrap=[T.RepeatWrapping,T.ClampToEdgeWrapping,T.MirroredRepeatWrapping]
  const textures=await Promise.all(data.images.map(async ([u,v,pixels])=>{
    const t=await loader.loadAsync('data:image/webp;base64,'+pixels)
    t.wrapS=wrap[u];t.wrapT=wrap[v]
    return t
  }))
  signal.throwIfAborted()
  const fx=effectLayer(data,textures),hips=V(),fly=V(),insertLens=new T.Vector2(),blur=data.blur
  let last=-1,view,near
  return {span:seconds,mark,layer:fx.layer,dispose(){
    fx.dispose()
    if(view){delete view.userData.insertLens;view.near=near;view.updateProjectionMatrix()}
  },draw(age,camera,shadow,point,motion){
    if(!view){view=camera;near=view.near;view.userData.insertLens=insertLens}
    camera.near=near
    const shot=lens(),body=skin.scene
    if(!shot)return
    skin.visible(true)
    skin.sample('GaleBurst',age,Math.min(.99999,age/seconds))
    body.updateWorldMatrix(true,true)
    hips.setFromMatrixPosition(body.getObjectByName('Pelvis').matrixWorld)
    shadow.position.set(hips.x,.008,hips.z)
    const frame=age*30
    insertLens.set(0,0)
    if(motion){
      for(const [start,end,strength] of blur)if(frame>=start&&frame<end)
        insertLens.x=strength*Math.sin(Math.PI*(frame-start)/(end-start))
      insertLens.y=.84*fade(frame,seconds*30-8,seconds*30)
      shot.getWorldPosition(camera.position);shot.getWorldQuaternion(camera.quaternion)
      // Dolly in on the last ascent, widening the lens to keep the whole shockwave.
      const wide=fade(frame,264,268)
      camera.position.lerp(fly.lerpVectors(hips,point,.5),.62*wide)
      camera.position.y+=.54*wide
      camera.fov=2*Math.atan(Math.tan(shot.fov*Math.PI/360)*(1+.87*wide)*Math.max(1.13,shot.aspect/camera.aspect))*180/Math.PI
      // Keep foreground pillars out of wide shots without clipping the spear or burst.
      fly.set(0,0,-1).applyQuaternion(camera.quaternion)
      const depth=v=>fly.dot(v)-fly.dot(camera.position)
      const subject=frame<83?depth(hips):Math.min(depth(hips),depth(point))
      camera.near=Math.max(near,(subject-2.1)*.87)
    }else{
      camera.position.set(4.8,2.2,-2.4)
      body.localToWorld(camera.position)
      camera.lookAt(body.localToWorld(fly.set(0,1,1.6)))
      camera.fov=2*Math.atan(Math.max(.42,.76/camera.aspect))*180/Math.PI
    }
    fx.draw(frame,body,camera)
    const hit=beats.some(t=>last<t&&age>=t)
    last=age
    return hit
  }}
}
