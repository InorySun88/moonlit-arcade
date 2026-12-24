import * as T from './vendor/three.js'
export const {sin,cos,PI,pow,sqrt,abs,max,min,exp}=Math
export const tau=2*PI, V=(...a)=>new T.Vector3(...a), clamp=(v,a=0,b=1)=>max(a,min(b,v))
export function random(seed=1126){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function fade(x,a,b){
  const t=clamp((x-a)/(b-a))
  return t*t*(3-2*t)
}
export const lerp=(a,b,f)=>a+(b-a)*f
export function sample(rows, y) {
  let i=1
  while(i<rows.length-1&&rows[i][0]<y)i++
  const a=rows[i-1],b=rows[i],p=rows[max(i-2,0)],n=rows[min(i+1,rows.length-1)]
  const h=b[0]-a[0],t=clamp((y-a[0])/h)
  return a.slice(1).map((x,j)=>{
    j++
    const k1=(b[j]-p[j])/(b[0]-p[0]), k2=(n[j]-x)/(n[0]-a[0])
    return lerp(x,b[j],t*t*(3-2*t))+h*t*(1-t)*((1-t)*k1-t*k2)
  })
}
export function grid(cols,rows,fn,wrap=false,reverse=false){
  const p=[],uv=[],idx=[],colors=[]
  for(let y=0;y<=rows;y++) for(let x=0;x<=cols;x++){
    const u=x/cols,v=y/rows,d=fn(u,v)
    p.push(d[0],d[1],d[2])
    uv.push(d[3]??u,d[4]??v)
    if(d.length>=8) colors.push(d[5],d[6],d[7])
    if(x<cols&&y<rows){
      const a=y*(cols+1)+x,b=a+cols+1
      if(reverse)idx.push(a,b,a+1,b,b+1,a+1)
      else idx.push(a,a+1,b,b,a+1,b+1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(colors.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(idx)
  g.computeVertexNormals()
  if(wrap){
    const normal=g.attributes.normal
    for(let y=0;y<=rows;y++){
      const a=y*(cols+1),n=V().fromBufferAttribute(normal,a).add(V().fromBufferAttribute(normal,a+cols)).normalize()
      for(const i of [a,a+cols])normal.setXYZ(i,n.x,n.y,n.z)
    }
  }
  return g
}
export function rings(rows,n=32,m=rows.length*3,fn=null){
  return grid(n,m,(u,v)=>{
    const y=lerp(rows[0][0],rows.at(-1)[0],v),a=(u-.5)*tau
    const [w,d=w,z=0,x=0]=sample(rows,y)
    return fn?fn(a,y,w,d,z,x,v):[x+w*sin(a),y,z+d*cos(a)]
  },true)
}
export function ellipsoid(x,y,z,w,h,d,n=16){
  return new T.SphereGeometry(1,n,Math.max(6,Math.round(n*.65))).scale(w,h,d).translate(x,y,z)
}
export function tube(points,r,n=6,segments=points.length*2,loop=false) {
  return new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p)),loop),segments,r,n,loop)
}
export function solidKit(parts){
  const kit={}
  for(const [key,[pos,index]] of Object.entries(parts)){
    const src=new T.BufferGeometry()
    src.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    src.setIndex(index)
    const g=src.toNonIndexed()
    g.computeVertexNormals()
    const uv=[],p=g.attributes.position,n=g.attributes.normal
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      const nx=abs(n.getX(i)),nz=abs(n.getZ(i))
      if(abs(n.getY(i))>max(nx,nz))uv.push(x,z)
      else uv.push(nx>nz?z:x,y)
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    kit[key]=g
  }
  return kit
}
// Pack surfaces by material for one draw per material, including the skin weights.
export function join(group){
  if(group.length===1)return group[0]
  const g=new T.BufferGeometry()
  const count=group.reduce((n,s)=>n+s.attributes.position.count,0)
  for(const [key,a] of Object.entries(group[0].attributes)){
    const data=new a.array.constructor(count*a.itemSize)
    let i=0
    for(const part of group){
      const buf=part.attributes[key].array
      data.set(buf,i)
      i+=buf.length
    }
    g.setAttribute(key,new T.BufferAttribute(data,a.itemSize))
  }
  const length=group.reduce((n,s)=>n+(s.index?.count??s.attributes.position.count),0)
  let indices=count>65535?new Uint32Array(length):new Uint16Array(length)
  let start=0,offset=0
  for(const part of group){
    const idx=part.index,n=part.attributes.position.count
    if(idx)for(let i=0;i<idx.count;i++)indices[offset++]=start+idx.array[i]
    else for(let i=0;i<n;i++)indices[offset++]=start+i
    start+=n
  }
  // Three reserves 65535 for primitive restart. Unreferenced trailing
  // vertices do not force a wider index buffer.
  if(count>65535&&indices.findLast(i=>i>=65535)===undefined)indices=new Uint16Array(indices)
  const Index=indices instanceof Uint16Array?T.Uint16BufferAttribute:T.Uint32BufferAttribute
  g.setIndex(new Index(indices.buffer,1))
  return g
}
// The first frame of every district samples these eight sheets. Uploading an
// <img> decodes it on the main thread, so hand WebGL finished pixels instead.
const firstFrame=new Set(['night','vesper','wall','slate','carving','glass','banner','velvet'])
// Same cut-off as GLTFLoader: older engines ignore or misread the bitmap options.
function bitmapDecode(agent=navigator.userAgent){
  if(typeof createImageBitmap==='undefined')return false
  const firefox=agent.match(/Firefox\/(\d+)/)
  if(firefox)return +firefox[1]>=98
  return /chrome|android/i.test(agent)||!/safari/i.test(agent)||+agent.match(/Version\/(\d+)/)?.[1]>=17
}
async function decodeAhead(map){
  const image=map.image
  try{
    // The loader has just cached this file. Never download it a second time.
    const file=await fetch(image.src,{mode:'same-origin',cache:'only-if-cached'})
    if(!file.ok)return
    // Match TextureLoader's upload state: flipped rows, straight alpha, raw colour.
    const bitmap=await createImageBitmap(await file.blob(),{imageOrientation:'flipY',premultiplyAlpha:'none',colorSpaceConversion:'none'})
    map.image=bitmap
    // Pixels live on the GPU now. Keep the compact <img> for any later upload.
    map.onUpdate=()=>{
      map.onUpdate=null
      map.image=image
      bitmap.close()
    }
  }catch{} // The <img> still works; it only decodes later.
}
// Every caster normally shares one shadow depth material. Moving from a skinned coat to a morphed face
// to a rigid clasp then makes three.js derive its program again: parameters, key array and joined string,
// for each such change in every frame. Give each kind of mesh its own, otherwise identical, material.
const shadowDepths=new Map()
Object.defineProperty(T.Mesh.prototype,'customDepthMaterial',{
  configurable:true,
  get(){
    const mat=this.material
    // three.js clones the shared material per cutout, displaced or clipped source; leave those to it.
    if(this.isBatchedMesh||Array.isArray(mat)||mat.alphaTest>0||mat.displacementMap||mat.clippingPlanes)return
    const {position,normal,color}=this.geometry.morphAttributes
    const kind=(position||normal||color||'').length*128+(position?64:0)+(normal?32:0)+(color?16:0)+
      (this.isSkinnedMesh?8:0)+(this.isInstancedMesh?4+(this.instanceColor?2:0)+(this.morphTexture?1:0):0)
    let depth=shadowDepths.get(kind)
    if(!depth)shadowDepths.set(kind,depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
    return depth
  },
  set(value){Object.defineProperty(this,'customDepthMaterial',{value,writable:true,configurable:true,enumerable:true})}
})
export async function loadTextures(files){
  const loader=new T.TextureLoader()
  const entries=await Promise.all(files.map(async file=>{
    const map=await loader.loadAsync('./textures/'+file+'.webp')
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    if(firstFrame.has(file)&&bitmapDecode())await decodeAhead(map)
    return [file.split('-').pop(),map]
  }))
  return Object.fromEntries(entries)
}
