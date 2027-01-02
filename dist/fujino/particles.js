import * as T from '../vendor/three.js'
import {supply} from '../film-files.js'

// Header, texture bytes, then 20 half-floats per particle in separate byte planes.
// Only the current frame is uploaded. Three's interleaved attributes share one buffer per draw.
export const readOath=signal=>readParticles(new URL('../art/fujino-oath.bin',import.meta.url),846,signal)

export async function readParticles(url,length,signal){
  const response=await supply(url,{signal})
  if(!response.ok)throw Error(url.pathname+' '+response.status)
  const bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  signal.throwIfAborted()
  let ptr=4+new DataView(bytes.buffer).getUint32(0,true)
  const data=JSON.parse(new TextDecoder().decode(bytes.subarray(4,ptr)))
  const loader=new T.TextureLoader()
  const maps=await Promise.all(data.images.map(async ([size,u,v,flip,space])=>{
    const url=size&&URL.createObjectURL(new Blob([bytes.subarray(ptr,ptr+size)],{type:bytes[ptr]===137?'image/png':'image/webp'}))
    ptr+=size
    try{
      const t=url?await loader.loadAsync(url):new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
      t.wrapS=u;t.wrapT=v;t.flipY=flip;t.colorSpace=space;t.needsUpdate=true
      return t
    }finally{if(url)URL.revokeObjectURL(url)}
  }))
  signal.throwIfAborted()
  const count=(bytes.length-ptr)/40
  let total=0
  for(const frame of data.frames){
    frame.start=total
    const list=frame[2]
    for(let i=0;i<list.length;i+=2){
      const n=list[i+1]
      if(!(n>0&&n<=data.batches[list[i]]?.max))throw Error('粒子数量异常')
      total+=n*20
    }
  }
  if(data.frames.length!==length||total!==count*20)throw Error('演出数据不完整')
  const rows=new Uint16Array(total)
  for(let k=0;k<20;k++)for(let n=0,i=ptr+k*count*2;n<count;n++,i++)rows[n*20+k]=bytes[i]|bytes[i+count]<<8
  const shapes=data.shapes.map(([p,uv,color,index,normal,joints,weights])=>{
    const g=new T.BufferGeometry().setIndex(index)
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if(color)g.setAttribute('color',new T.Float32BufferAttribute(color,4))
    if(normal)g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    if(joints)g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
    if(weights)g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
    return g
  })
  return {...data,maps,shapes,rows}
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
  uniform float kind,gain;
  uniform bool gold;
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
    if(gold){
      float v=max(rgb.r,max(rgb.g,rgb.b));
      rgb=v*vec3(1.22,.57,.059)+v*min(1.,v)*vec3(.074,.211,.158);
    }
    rgb*=gain;
    if(kind==1.)rgb=1.-exp(-1.28*rgb*a);
    gl_FragColor=vec4(rgb,clamp(a,0.,1.));
  }`

export function particles(scene,{shapes,maps,batches,rows},material){
  const time={value:0},visible=[]
  const parts=batches.map(b=>{
    const base=shapes[b.g],g=new T.InstancedBufferGeometry().setIndex(base.index)
    g.attributes={...base.attributes}
    const buffer=new T.InstancedInterleavedBuffer(new Uint16Array(b.max*20),20).setUsage(T.DynamicDrawUsage)
    buffer.isFloat16BufferAttribute=true
    for(const [i,k] of ['rowX','rowY','rowZ','rgba','tile'].entries())g.setAttribute(k,new T.InterleavedBufferAttribute(buffer,4,i*4))
    const m=material?material(b):new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{time,gold:{value:b.gold},kind:{value:b.kind},gain:{value:b.gain},tex:{value:maps[b.main]},
      mask:{value:maps[b.mask]},xf:{value:b.xf},xfMask:{value:b.xfMask},scroll:{value:b.scroll}},
      transparent:true,depthWrite:false,depthTest:b.depth,vertexColors:!!g.attributes.color,side:T.DoubleSide,forceSinglePass:true,
      blending:b.kind===1?T.CustomBlending:T.NormalBlending,blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor})
    const mesh=new T.Mesh(g,m)
    mesh.visible=mesh.frustumCulled=false;mesh.renderOrder=b.order
    scene.add(mesh)
    return {mesh,buffer}
  })
  return frame=>{
    const draws=frame[2]
    let at=frame.start
    time.value=frame[3]/30
    for(const mesh of visible)mesh.visible=false
    visible.length=0
    for(let i=0;i<draws.length;i+=2){
      const {mesh,buffer}=parts[draws[i]],count=draws[i+1]
      buffer.array.set(rows.subarray(at,at+count*20));at+=count*20
      buffer.needsUpdate=true;mesh.geometry.instanceCount=count
      mesh.visible=true;visible.push(mesh)
    }
  }
}
