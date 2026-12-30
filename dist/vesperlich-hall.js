import * as T from './vendor/three.js'
import {archiveBooks} from './archive-panels.js'
import {sin,cos,PI,tau,join,random} from './geometry.js'

// Furnish the existing throne stage only for this duel. Reuse the archive's
// individual volumes and foil bindings, with a cool wash behind the warm rig.
export function library(scene){
  const {texture,books}=archiveBooks(),room=new T.Group(),rng=random(923)
  room.name='Vesperlich · 藏书库'
  scene.add(room)
  const wood=[],inlay=[],leaves=[]
  function plank(items,x,y,z,w,h,d){
    items.push(new T.BoxGeometry(w,h,d).translate(x,y,z))
  }
  plank(wood,0,4,-.13,6,8.8,.21)
  for(let j=0;j<=10;j++){
    plank(wood,0,j*.8,.123,6,j%5?.066:.144,.52)
    plank(inlay,0,j*.8,.399,6,j%5?.016:.035,.032)
  }
  for(const y of [.16,4.1,8.05]){
    plank(wood,0,y,.25,6,.21,.54)
    for(const dy of [-.096,.096])plank(inlay,0,y+dy,.54,6,.021,.045)
    for(let i=-8;i<=8;i++)plank(inlay,i*.347,y,.554,.056,.074,.026)
  }
  for(const x of [-2.95,0,2.95]){
    plank(wood,x,4,.241,.16,8.6,.35)
    plank(inlay,x,4,.423,.029,8.56,.025)
    for(const y of [.04,4,8])plank(inlay,x,y,.38,.29,.21,.221)
  }
  const bays=[]
  for(const side of [-1,1]){
    bays.push([side*4.18,-5.81,0,.76])
    for(const z of [-2.87,3.05,8.97])bays.push([side*6.36,z,-side*PI/2,1])
  }
  const stamp=new T.Object3D()
  function shelves(shape,material){
    const mesh=new T.InstancedMesh(shape,material,bays.length)
    for(const [i,[x,z,a,w]] of bays.entries()){
      stamp.position.set(x,.015,z);stamp.rotation.set(0,a,0);stamp.scale.set(w,1.54,1)
      stamp.updateMatrix();mesh.setMatrixAt(i,stamp.matrix)
    }
    room.add(mesh)
  }
  // Let candle light fall off as the stacks recede. Darker bindings keep hand silhouettes readable.
  const bindings=new T.MeshBasicMaterial({map:texture,color:0x645c7c,vertexColors:true})
  const {position}=books.attributes,tints=new Float32Array(position.count*3)
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const light=(.64+.36*cos(x*2.094))*(.77+.23*sin((y%.8)*3.91))*(z>.01?1:.36)
    tints.set([light*(1.24-.086*y),light*(1.08-.041*y),light*(.9+.077*y)],i*3)
  }
  books.setAttribute('color',new T.BufferAttribute(tints,3))
  shelves(books,bindings)
  shelves(join(wood),new T.MeshStandardMaterial({color:0x261727,roughness:.61}))
  shelves(join(inlay),new T.MeshStandardMaterial({color:0xb18a59,emissive:0x291227,metalness:.57}))

  // A meridian window and a slowly turning ring of open folios.
  const stars=[],segments=[]
  for(let i=0;i<185;i++)stars.push(rng()*4-2,rng()*10,-5.57)
  for(const r of [1.41,1.73,1.79])for(let i=0;i<112;i++){
    const a=tau*i/112,b=tau*(i+1)/112
    segments.push(r*sin(a),5.94+r*cos(a),-5.59,r*sin(b),5.94+r*cos(b),-5.59)
    if(r===1.73){
      const k=i%7===0?1.43:1.64
      segments.push(r*sin(a),5.94+r*cos(a),-5.59,k*sin(a),5.94+k*cos(a),-5.59)
    }
  }
  const sky=new T.Mesh(new T.PlaneGeometry(4.14,18),new T.MeshBasicMaterial({color:0x181433}))
  sky.position.set(0,6.44,-5.77);room.add(sky)
  const geo=pts=>new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3))
  room.add(new T.LineSegments(geo(segments),new T.LineBasicMaterial({color:0x886990})))
  const dust=new T.Points(geo(stars),new T.PointsMaterial({color:0xfce4ff,size:.037}))
  room.add(dust)
  for(const s of [-1,1]){
    leaves.push(new T.BoxGeometry(.29,.048,.39).translate(s*.145,0,0).rotateZ(s*.43))
    for(let i=1;i<=3;i++)leaves.push(new T.BoxGeometry(.274,.004,.381).translate(s*.137,.023,0).rotateZ(s*(.43+.113*i)))
  }
  const pages=new T.InstancedMesh(join(leaves),new T.MeshStandardMaterial({color:0xf1d39c,emissive:0x573728}),13)
  pages.frustumCulled=false
  room.add(pages)
  // Bloom the physical star itself, including the few frames just before it hits.
  const flare=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{power:{value:0},radius:{value:0}},
    vertexShader:`varying vec2 p; uniform float radius;
      void main(){
        p=position.xy;
        vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);
        v.xy+=p*radius;gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`varying vec2 p;uniform float power;
      void main(){
        float r=length(p),s=pow(max(0.,1.-r),3.);
        float rays=exp(-abs(p.x)*95.)+exp(-abs(p.y)*130.);
        vec3 col=vec3(.76,.15,1.4)*s+vec3(1.9,1.4,.84)*rays*s;
        gl_FragColor=vec4(col,power);
      }`
  }))
  flare.frustumCulled=false
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({
    color:0xffdd9b,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }),54)
  shards.frustumCulled=false
  room.add(flare,shards)
  function update(x,t,charge,death,nova,impact,aim){
    room.position.x=x
    dust.position.y=.12*sin(t)
    for(let i=0;i<pages.count;i++){
      const a=i*2.4+.16*t,r=2.97+.21*sin(i+t)-.73*charge
      stamp.position.set(r*cos(a),(.83+(i*.636)%5.1+.32*sin(2*a+t)+charge)*(1-death),-2.76+1.16*sin(a))
      stamp.rotation.set(.52+.37*cos(i+t),a+t*.29,.35*sin(a*4+t))
      stamp.scale.setScalar((.54+.19*sin(i*4))*(1+.38*charge)*(1-death))
      stamp.updateMatrix();pages.setMatrixAt(i,stamp.matrix)
    }
    pages.instanceMatrix.needsUpdate=true
    flare.visible=!!nova&&nova.scale.x>.03&&charge>.01
    if(flare.visible){
      nova.getWorldPosition(flare.position);flare.position.x-=x
      flare.material.uniforms.radius.value=2.85*nova.scale.x
      flare.material.uniforms.power.value=1.37*charge
    }
    shards.visible=!!aim&&impact>=0&&impact<1
    if(shards.visible){
      const u=impact,spread=1-(1-u)**2.5
      for(let i=0;i<shards.count;i++){
        const a=i*2.4,r=(.23+spread*(1.73+(i%11)*.205))
        stamp.position.set(aim.x-x+r*cos(a),.11+u*(1-u)*(i%3===1?8:3)+(i%4)*.087,aim.z+r*sin(a))
        stamp.rotation.set(.51-u+a%1,-a,1.1*u-.53)
        stamp.scale.set(.031,.27+sin(i)*.136,.042).multiplyScalar(1-u)
        stamp.updateMatrix();shards.setMatrixAt(i,stamp.matrix)
      }
      shards.instanceMatrix.needsUpdate=true
    }
  }
  return {update,release(){
    room.removeFromParent()
    for(const item of room.children){item.geometry.dispose();item.material.dispose();item.dispose?.()}
    texture.dispose()
  }}
}
