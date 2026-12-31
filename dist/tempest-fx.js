import * as T from './vendor/three.js'
import {V,fade,grid} from './geometry.js'

const vertexShader=`
attribute vec4 fxTint,fxTile;
uniform vec4 xf,maskUV,scroll;
uniform float seconds;
varying vec4 tint,st;
void main(){
 tint=fxTint;
 #ifdef USE_COLOR_ALPHA
 tint*=color;
 #endif
 vec2 v=uv*fxTile.xy+fxTile.zw;
 st=vec4(v*xf.xy+xf.zw,uv*maskUV.xy+maskUV.zw)+seconds*scroll;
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
   c/=max(pow(k,.86),.001);alpha*=k;
 }
 if(alpha<.001)discard;
 if(kind>.5&&kind<1.5)c=1.-exp(-1.28*c*gain*alpha);else c*=gain;
 gl_FragColor=vec4(c,clamp(alpha,0.,1.));
}`
export const bytes=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt(0))

// Particle transforms and colour are sampled at 60 Hz. Reuse one draw per surface,
// including when the timeline skips backwards across an emission or a camera cut.
export async function flares(scene,d,release){
 const loader=new T.TextureLoader(),wrap=[T.RepeatWrapping,T.ClampToEdgeWrapping,T.MirroredRepeatWrapping]
 const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
 white.needsUpdate=true;release.push(white)
 const images=await Promise.all(d.images.map(async ([u,v,webp])=>{
  const pic=await loader.loadAsync('data:image/webp;base64,'+webp)
  pic.wrapS=wrap[u];pic.wrapT=wrap[v];release.push(pic)
  return pic
 }))
 const seconds={value:0},slots=[0,1,2,4,5,6,8,9,10,12,13,14]
 const batches=d.batches.map(b=>{
  const uniforms={seconds,tex:{value:images[b.tex]||white},mask:{value:images[b.mask]||white}}
  for(const k of ['gain','kind','density','tone','xf','maskUV','scroll'])uniforms[k]={value:b[k]}
  const [xyz,uv,color,indices]=d.shapes[b.geom],g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(color)g.setAttribute('color',new T.Float32BufferAttribute(color,4))
  g.setIndex(indices)
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,transparent:true,depthWrite:false,
   depthTest:b.depthTest,vertexColors:!!color,side:T.DoubleSide,forceSinglePass:true,
   blending:b.kind===1?T.CustomBlending:T.NormalBlending,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor})
  const offsets=b.offsets,count=offsets.at(-1),size=Math.max(...offsets.slice(1).map((v,i)=>v-offsets[i]))
  const keys=new Uint16Array(bytes(b.keys).buffer)
  const mesh=new T.InstancedMesh(g,material,size)
  mesh.frustumCulled=false;mesh.renderOrder=b.order;scene.add(mesh);release.push(mesh)
  const tint=new T.InstancedBufferAttribute(new Float32Array(size*4),4)
  const tile=new T.InstancedBufferAttribute(new Float32Array(size*4),4)
  g.setAttribute('fxTint',tint);g.setAttribute('fxTile',tile)
  for(const a of [tint,tile,mesh.instanceMatrix])a.setUsage(T.DynamicDrawUsage)
  const value=(i,k)=>T.DataUtils.fromHalfFloat(keys[k*count+i])
  function update(frame){
   const t=frame-b.first,n=offsets[t+1]-offsets[t]
   mesh.visible=n>0
   if(!mesh.visible)return
   mesh.count=n
   for(let j=0;j<n;j++){
    const i=offsets[t]+j
    for(let k=0;k<12;k++)mesh.instanceMatrix.array[j*16+slots[k]]=value(i,k)
    for(let k=0;k<4;k++){
     tint.array[j*4+k]=value(i,12+k)
     tile.array[j*4+k]=value(i,16+k)
    }
   }
   mesh.instanceMatrix.needsUpdate=tint.needsUpdate=tile.needsUpdate=true
  }
  // Three caches the first bounding sphere for transparent depth sorting. Seed it at
  // emission so a seek and uninterrupted playback composite equal-order layers alike.
  update(b.first+offsets.findIndex(n=>n>0)-1)
  mesh.computeBoundingSphere()
  return update
 })
 const glow=wakes(scene,d)
 return f=>{
  seconds.value=f/30
  const frame=Math.round(f*2)
  for(const batch of batches)batch(frame)
  glow(frame)
 }
}

function wakes(scene,d){
 const steps=18,previous=V(),tip=V(),next=V()
 const ribbons=d.shutter.map((rows,i)=>{
  const strength={value:0}
  const mesh=new T.Mesh(grid(1,steps,()=>[0,0,0]),new T.ShaderMaterial({
   transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{strength,hue:{value:new T.Color(i?0xd9b9ff:0xffcea3)}},
   vertexShader:'varying vec2 st; void main(){ st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
   fragmentShader:`varying vec2 st;uniform vec3 hue;uniform float strength;
    void main(){
     float z=st.x,t=1.-st.y,near=exp(-abs(z-.947)*36.),line=exp(-abs(z-.77)*84.);
     vec3 col=hue*(.26*z*z+.72*near+.32*line+.07*z*(1.+cos(z*78.)))+vec3(1.,.75,.55)*near*.67;
     gl_FragColor=vec4(col,strength*t*t*(1.-smoothstep(.95,1.,z)));
    }`
  }))
  mesh.frustumCulled=false;mesh.renderOrder=9;scene.add(mesh)
  const p=mesh.geometry.attributes.position
  return (frame,range)=>{
   mesh.visible=!!range
   if(!range)return
   const first=Math.max(range[0],d.breaks.findLast(k=>2*k<=frame)??0)*2
   let speed=0
   for(let j=0;j<=steps;j++){
    const t=Math.max(first,frame-6*j/steps),k=Math.floor(t),a=rows[k],b=rows[k+1]||a
    tip.fromArray(a).lerp(next.fromArray(b),t-k)
    p.setXYZ(j*2,tip.x,tip.y,tip.z)
    const l=t-k
    tip.set(a[3]+l*(b[3]-a[3]),a[4]+l*(b[4]-a[4]),a[5]+l*(b[5]-a[5]))
    p.setXYZ(j*2+1,tip.x,tip.y,tip.z)
    if(j)speed+=tip.distanceTo(previous)
    previous.copy(tip)
   }
   strength.value=.89*fade(speed,.17,.78)*fade(frame/2,range[1],range[1]-3)
   p.needsUpdate=true
  }
 })
 return frame=>{
  const range=d.live.find(([a,b])=>frame>=a*2&&frame<b*2)
  for(const ribbon of ribbons)ribbon(frame,range)
 }
}
