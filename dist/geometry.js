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
  const h=b[0]-a[0],t=clamp((y-a[0])/h),f=t*t*(3-2*t),e=h*t*(1-t),pb=b[0]-p[0],na=n[0]-a[0],out=[]
  for(let j=1;j<a.length;j++){
    const x=a[j],k1=(b[j]-p[j])/pb,k2=(n[j]-x)/na
    out.push(lerp(x,b[j],f)+e*((1-t)*k1-t*k2))
  }
  return out
}
// BufferGeometry.computeVertexNormals for an indexed Float32 mesh, without a
// Vector3 round trip per corner. Sums round to Float32 at each step, as there.
export function vertexNormals(g){
  const p=g.attributes.position.array,index=g.index.array
  if(!g.attributes.normal)g.setAttribute('normal',new T.BufferAttribute(new Float32Array(p.length),3))
  const attribute=g.attributes.normal,n=attribute.array
  n.fill(0)
  for(let i=0;i<index.length;i+=3){
    const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,bx=p[b],by=p[b+1],bz=p[b+2]
    const ux=p[c]-bx,uy=p[c+1]-by,uz=p[c+2]-bz,vx=p[a]-bx,vy=p[a+1]-by,vz=p[a+2]-bz
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    n[a]+=x;n[a+1]+=y;n[a+2]+=z
    n[b]+=x;n[b+1]+=y;n[b+2]+=z
    n[c]+=x;n[c+1]+=y;n[c+2]+=z
  }
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2],scale=1/(sqrt(x*x+y*y+z*z)||1)
    n[i]=x*scale;n[i+1]=y*scale;n[i+2]=z*scale
  }
  attribute.needsUpdate=true
}
function surface(position,normal,uv,index){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(position,3))
  if(normal)g.setAttribute('normal',new T.BufferAttribute(normal,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(new T.BufferAttribute(index,1))
  return g
}
export function grid(cols,rows,fn,wrap=false,reverse=false){
  const count=(cols+1)*(rows+1),p=new Float32Array(count*3),uv=new Float32Array(count*2),colors=[]
  const idx=new (count>65535?Uint32Array:Uint16Array)(cols*rows*6)
  let i=0,k=0
  for(let y=0;y<=rows;y++) for(let x=0;x<=cols;x++,i++){
    const u=x/cols,v=y/rows,d=fn(u,v)
    p[i*3]=d[0];p[i*3+1]=d[1];p[i*3+2]=d[2]
    uv[i*2]=d[3]??u;uv[i*2+1]=d[4]??v
    if(d.length>=8) colors.push(d[5],d[6],d[7])
    if(x<cols&&y<rows){
      const b=i+cols+1
      idx[k++]=i
      if(reverse){idx[k++]=b;idx[k++]=i+1;idx[k++]=b;idx[k++]=b+1;idx[k++]=i+1}
      else{idx[k++]=i+1;idx[k++]=b;idx[k++]=b;idx[k++]=i+1;idx[k++]=b+1}
    }
  }
  const g=surface(p,null,uv,idx)
  if(colors.length)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  vertexNormals(g)
  if(wrap){
    const n=g.attributes.normal.array
    for(let y=0;y<=rows;y++){
      const a=y*(cols+1)*3,b=a+cols*3,nx=n[a]+n[b],ny=n[a+1]+n[b+1],nz=n[a+2]+n[b+2]
      const scale=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
      n[a]=n[b]=nx*scale;n[a+1]=n[b+1]=ny*scale;n[a+2]=n[b+2]=nz*scale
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
// CatmullRomCurve3 solves its cubic again for every point, and one tube asks for
// hundreds. Solve each span once. The points must not move after the first read.
export class Spline extends T.CatmullRomCurve3{
  spans=[]
  getPoint(t,out=V()){
    const n=this.points.length,s=(n-(this.closed?0:1))*t
    let k=Math.floor(s),f=s-k
    if(this.closed)k%=n
    else if(f===0&&k===n-1){k=n-2;f=1}
    const c=this.spans[k]??=this.solve(k),f2=f*f,f3=f2*f
    return out.set(c[0]+c[1]*f+c[2]*f2+c[3]*f3,c[4]+c[5]*f+c[6]*f2+c[7]*f3,c[8]+c[9]*f+c[10]*f2+c[11]*f3)
  }
  solve(k){
    const q=this.points,n=q.length,b=q[k],c=q[(k+1)%n],past=(m,l)=>V().subVectors(m,l).add(m)
    const d=this.closed||k+2<n?q[(k+2)%n]:past(q[n-1],q[n-2])
    // Three keeps both outer points of a single span in one vector: the last one wins.
    const a=this.closed||k>0?q[(k-1+n)%n]:n===2?d:past(q[0],q[1])
    const even=this.curveType==='catmullrom',power=this.curveType==='chordal'?.5:.25,out=[]
    let ab=pow(a.distanceToSquared(b),power),bc=pow(b.distanceToSquared(c),power),cd=pow(c.distanceToSquared(d),power)
    if(bc<1e-4)bc=1
    if(ab<1e-4)ab=bc
    if(cd<1e-4)cd=bc
    for(const e of ['x','y','z']){
      const w=a[e],x=b[e],y=c[e],z=d[e]
      const l=even?this.tension*(y-w):((x-w)/ab-(y-w)/(ab+bc)+(y-x)/bc)*bc
      const r=even?this.tension*(z-x):((y-x)/bc-(z-x)/(bc+cd)+(z-y)/cd)*bc
      out.push(x,l,-3*x+3*y-2*l-r,2*x-2*y+l+r)
    }
    return out
  }
}
// The same vertices as TubeGeometry, written straight into their final buffers.
export function tube(points,r=1,n=6,segments=points.length*2,loop=false) {
  const curve=new Spline(points.map(p=>V(...p)),loop),frames=curve.computeFrenetFrames(segments,loop)
  const row=n+1,count=(segments+1)*row,c=V(),turn=[]
  const p=new Float32Array(count*3),normal=new Float32Array(count*3),uv=new Float32Array(count*2)
  const idx=new (count>65535?Uint32Array:Uint16Array)(segments*n*6)
  for(let x=0;x<=n;x++){const a=x/n*PI*2;turn.push(sin(a),-cos(a))}
  let i=0,k=0
  for(let y=0;y<=segments;y++){
    const j=loop&&y===segments?0:y,a=frames.normals[j],b=frames.binormals[j]
    curve.getPointAt(j/segments,c)
    for(let x=0;x<=n;x++,i++){
      const s=turn[x*2],o=turn[x*2+1]
      let nx=o*a.x+s*b.x,ny=o*a.y+s*b.y,nz=o*a.z+s*b.z
      const scale=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
      nx*=scale;ny*=scale;nz*=scale
      normal[i*3]=nx;normal[i*3+1]=ny;normal[i*3+2]=nz
      p[i*3]=c.x+r*nx;p[i*3+1]=c.y+r*ny;p[i*3+2]=c.z+r*nz
      uv[i*2]=y/segments;uv[i*2+1]=x/n
      if(x<n&&y<segments){
        const d=i+row
        idx[k++]=i;idx[k++]=d;idx[k++]=i+1;idx[k++]=d;idx[k++]=d+1;idx[k++]=i+1
      }
    }
  }
  return surface(p,normal,uv,idx)
}
export function solidKit(parts,keepIndexedDepth=false){
  const kit={}
  for(const [key,[pos,index]] of Object.entries(parts)){
    const src=new T.BufferGeometry()
    src.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    src.setIndex(index)
    const g=src.toNonIndexed()
    if(keepIndexedDepth){
      // Shading needs split normals/UVs. A solid depth-only pass needs only the
      // original shared positions and winding, with identical rendered facets.
      g.indexedDepth=src
      g.addEventListener('dispose',()=>src.dispose())
    }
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
    if(idx){
      const from=idx.array
      for(let i=0;i<idx.count;i++)indices[offset++]=start+from[i]
    }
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
    // Unmapped draws must not reuse the sampler of a retired textured caster.
    const key=kind*2+Number(!!mat.map)
    let depth=shadowDepths.get(key)
    if(!depth)shadowDepths.set(key,depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}))
    return depth
  },
  set(value){Object.defineProperty(this,'customDepthMaterial',{value,writable:true,configurable:true,enumerable:true})}
})
// `turn` holds each file back until it may start, and is told when that file is done.
export async function loadTextures(files,turn){
  const loader=new T.TextureLoader()
  const entries=await Promise.all(files.map(async file=>{
    const done=turn&&await turn()
    const map=await loader.loadAsync('./textures/'+file+'.webp').finally(done)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    if(firstFrame.has(file)&&bitmapDecode())await decodeAhead(map)
    return [file.split('-').pop(),map]
  }))
  return Object.fromEntries(entries)
}

// The separate handle lets existing enemy materials pick up the real wing after
// a slow download. Until then both maps sample the exact same hide pixels.
export function loadEnemyWing(hide){
  const wing=new T.Texture()
  wing.colorSpace=T.SRGBColorSpace
  wing.anisotropy=4
  wing.wrapS=wing.wrapT=T.RepeatWrapping
  // Mark a fresh handle before borrowing the source; do not dirty a resident hide.
  wing.needsUpdate=true
  wing.source=hide.source
  loadTextures(['wing']).then(({wing:ready})=>{
    // Unlink while the old source is still set. Other materials may still use it.
    wing.dispose()
    wing.source=ready.source
    wing.needsUpdate=true
  }).catch(()=>console.warn('Enemy wing texture unavailable; using the hide texture.'))
  return wing
}
