import * as T from './vendor/three.js'
import {fade} from './geometry.js'
import {wallFittings} from './outer-fittings.js'

// Each instance stores three camera-space rows, a tint and a sprite cell.
// Keep equal byte planes together in the gzip stream. Only expand the current frame for the GPU.
async function readShot(signal){
  const response=await fetch('./art/sakuya.bin',{signal})
  if(!response.ok)throw Error('Sakuya: '+response.status)
  const data=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  signal.throwIfAborted()
  const size=new DataView(data).getUint32(0,true)
  const shot=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size)))
  const planes=new Uint8Array(data,4+size),count=planes.length/40
  let offset=0
  for(const frame of shot.frames){
    frame.offset=offset
    const list=frame[2]
    for(let j=0;j<list.length;j+=2){
      if(!(list[j+1]>0&&list[j+1]<=shot.batches[list[j]]?.max))throw Error('Invalid effect batch')
      offset+=list[j+1]*20
    }
  }
  if(shot.frames.length!==445||offset!==count*20)throw Error('Incomplete effect frames')
  const rows=new Uint16Array(offset)
  for(let k=0;k<20;k++)for(let i=0,j=2*k*count;i<count;i++)rows[i*20+k]=planes[j+i]|planes[j+i+count]<<8
  return {...shot,rows}
}

const vertexShader=`
  attribute vec4 rowX,rowY,rowZ,rgba,tile;
  uniform vec4 xf,xfMask,scroll;
  uniform float time;
  varying vec4 tint,st;
  void main(){
    vec4 p=vec4(position,1.);
    tint=rgba;
    #ifdef USE_COLOR_ALPHA
      tint*=color;
    #endif
    st=vec4((uv*tile.xy+tile.zw)*xf.xy+xf.zw,uv*xfMask.xy+xfMask.zw)+time*scroll;
    gl_Position=projectionMatrix*vec4(dot(rowX,p),dot(rowY,p),dot(rowZ,p),1.);
  }`
const fragmentShader=`
  uniform sampler2D tex,mask;
  uniform float kind;
  varying vec4 tint,st;
  void main(){
    vec4 src=texture2D(tex,st.xy),m=texture2D(mask,st.zw);
    vec3 rgb=src.rgb*tint.rgb;
    float a=tint.a*src.a*m.r*m.a;
    if(kind>1.5){
      float v=max(src.r,max(src.g,src.b));
      rgb/=max(pow(v,.86),.001);a*=v;
    }
    if(a<.001)discard;
    if(kind==1.)rgb=1.-exp(-1.28*rgb*a);
    gl_FragColor=vec4(rgb,clamp(a,0.,1.));
  }`

// Image decoding cannot be aborted by TextureLoader. An already retired generation
// disposes each late result on arrival, without waiting for the other decoders.
function shotResources(){
  const owned=new Set()
  let retired=false
  return {
    own(value){if(retired)value.dispose();else owned.add(value);return value},
    dispose(){
      if(retired)return
      retired=true
      for(const value of owned)value.dispose()
      owned.clear()
    }
  }
}
async function loadMaps(images,signal,own){
  const loader=new T.TextureLoader()
  let maps=new Array(images.length),abort
  const canceled=new Promise((_,reject)=>{abort=()=>reject(signal.reason)})
  signal.addEventListener('abort',abort,{once:true})
  try{
    const jobs=images.map(async ([url,u,v],i)=>{
      const t=url?await loader.loadAsync(url):new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
      t.wrapS=u;t.wrapT=v;t.needsUpdate=true
      own(t);if(maps)maps[i]=t
    })
    await Promise.race([Promise.all(jobs),canceled])
    signal.throwIfAborted()
    return maps
  }finally{
    // A stalled image must not pin the other decoded images after a cancel/error.
    maps=null;signal.removeEventListener('abort',abort)
  }
}
export async function thousandLeaves(renderer,stage,signal){
  const shot=await readShot(signal)
  signal.throwIfAborted()
  const {own,dispose}=shotResources()
  try{
    const maps=await loadMaps(shot.images,signal,own)
    signal.throwIfAborted()
    return {draw:buildShot(renderer,stage,shot,maps,own),dispose}
  }catch(error){
    dispose();throw error
  }
}
function buildShot(renderer,{kit,slate},{shapes,batches,frames,rows},maps,own){
  const time={value:0}
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,16/9,.01,1200)
  // Only the meshes we build here, not the borrowed actor or the floor's slate.
  const add=o=>{
    if(o.isMesh){own(o.geometry);own(o.material)}
    scene.add(o);return o
  }
  const surfaces=shapes.map(([p,uv,col,index])=>{
    const g=new T.BufferGeometry().setIndex(index)
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if(col)g.setAttribute('color',new T.Float32BufferAttribute(col,4))
    return g
  })
  const parts=batches.map(b=>{
    const base=surfaces[b.g],g=new T.InstancedBufferGeometry().setIndex(base.index)
    g.attributes={...base.attributes}
    const buffer=new T.InstancedInterleavedBuffer(new Float32Array(b.max*20),20).setUsage(T.DynamicDrawUsage)
    for(const [i,k] of ['rowX','rowY','rowZ','rgba','tile'].entries())g.setAttribute(k,new T.InterleavedBufferAttribute(buffer,4,i*4))
    const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{time,kind:{value:b.kind},tex:{value:maps[b.main]},
      mask:{value:maps[b.mask]},xf:{value:b.xf},xfMask:{value:b.xfMask},scroll:{value:b.scroll}},
      transparent:true,depthWrite:false,depthTest:b.depth,vertexColors:!!g.attributes.color,side:T.DoubleSide,forceSinglePass:true,
      blending:b.kind===1?T.CustomBlending:T.NormalBlending,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor})
    const mesh=add(new T.Mesh(g,m))
    mesh.visible=mesh.frustumCulled=false;mesh.renderOrder=b.order
    return {mesh,buffer}
  })
  scene.background=new T.Color(0x101224)
  add(new T.HemisphereLight(0xfff7fe,0xcfc8ef,2.08))
  add(new T.DirectionalLight(0xfff3e1,1.82)).position.set(-3,5,4)
  add(new T.DirectionalLight(0xaacbff,1.52)).position.set(3,4,-4)
  const hit=add(new T.PointLight(0xffc575,0,8))
  hit.position.set(-.65,1.4,2.18)
  const floor=add(new T.Mesh(new T.PlaneGeometry(40,40),new T.ShaderMaterial({
    uniforms:{stone:{value:slate},stance:{value:new T.Vector2()},glint:{value:0}},
    vertexShader:`varying vec2 at;
      void main(){at=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec2 stance;uniform sampler2D stone;uniform float glint;varying vec2 at;
      void main(){
        float a=length((at-stance)*vec2(.95,1.15)),b=length(at-vec2(0.,2.95));
        vec3 rgb=sqrt(texture2D(stone,fract(at*.3+.125)).rgb)*vec3(.49,.47,.66);
        rgb+=vec3(1.,.62,.21)*glint*.48*exp(-b*b*.58);
        rgb*=1.-.85*exp(-4.*a*a)-.91*exp(-4.*b*b);
        gl_FragColor=vec4(mix(rgb,vec3(.063,.071,.141),smoothstep(2.,7.,length(at-vec2(0.,1.5)))),1.);
      }`
  })))
  floor.rotation.x=-Math.PI/2
  const target=wallFittings({kit,m:{enamel:{}},cube:new T.BoxGeometry(),drum:new T.CylinderGeometry(1,1,1,10)})('dummy')
  const post=add(new T.Mesh(target.meshes[0].g,new T.MeshStandardMaterial({vertexColors:true})))
  post.position.z=2.95;post.rotation.y=-2.35;post.scale.setScalar(.56)
  const flash=add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,depthTest:false,uniforms:{alpha:{value:0}},
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform float alpha;void main(){gl_FragColor=vec4(1.,1.,1.,alpha);}'
  })))
  flash.renderOrder=3000;flash.frustumCulled=false
  const size=new T.Vector2(),visible=[]
  function draw(skin,seconds){
    const f=Math.floor(seconds*30)
    if(f>=frames.length)return false
    const frame=frames[f],draws=frame[2]
    let offset=frame.offset
    time.value=f/30
    camera.position.fromArray(frame[0]);camera.quaternion.fromArray(frame[1])
    for(const mesh of visible)mesh.visible=false
    visible.length=0
    for(let i=0;i<draws.length;i+=2){
      const {mesh,buffer}=parts[draws[i]],count=draws[i+1]
      for(let j=0;j<count*20;j++)buffer.array[j]=T.DataUtils.fromHalfFloat(rows[offset++])
      buffer.needsUpdate=true;mesh.geometry.instanceCount=count
      mesh.visible=true;visible.push(mesh)
    }
    flash.visible=f>365&&f<380
    flash.material.uniforms.alpha.value=fade(f,365,370)*(1-fade(f,375,380))
    floor.visible=post.visible=f>=375
    hit.intensity=10*Math.exp(-(((f-400)/6)**2))
    post.rotation.x=-.16*fade(f,400,403)*(1-fade(f,403,421))
    // Borrow only the current tier for this draw. Its mixer and lifetime stay with the tour.
    const actor=skin.scene,parent=actor.parent
    const {x:w,y:h}=renderer.getSize(size),width=Math.min(w,h*camera.aspect),height=width/camera.aspect
    skin.sample('ThousandLeaves',time.value)
    if(floor.visible){
      const {x,z}=actor.getObjectByName('Hips').position
      floor.material.uniforms.stance.value.set(x,z)
      floor.material.uniforms.glint.value=hit.intensity/10
    }
    scene.add(actor)
    try{
      renderer.setViewport((w-width)/2,(h-height)/2,width,height)
      renderer.render(scene,camera)
    }finally{
      parent.add(actor)
      renderer.setViewport(0,0,w,h)
      const list=renderer.renderLists.get(scene,0)
      list.init();list.finish()
    }
    return true
  }
  return draw
}
