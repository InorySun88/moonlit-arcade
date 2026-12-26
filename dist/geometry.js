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
// While `hollow` is set nothing is sculpted: the surfaces come from an earlier build of the
// same body, and only its joints, materials and movement are made again.
export const sculpt={hollow:false}
// Stands in for every surface of a hollow build. It has no vertices and never changes.
class Hollow extends T.BufferGeometry{
  setAttribute(){return this}
  setIndex(){return this}
  applyMatrix4(){return this}
  computeVertexNormals(){}
  toNonIndexed(){return this}
  clone(){return this}
}
export const hollow=new Hollow()
for(const [name,n] of [['position',3],['normal',3],['uv',2],['color',3]])hollow.attributes[name]=new T.BufferAttribute(new Float32Array(0),n)
hollow.index=new T.BufferAttribute(new Uint16Array(0),1)
hollow.userData.grid=[0,0]
Object.freeze(hollow.attributes)
export function grid(cols,rows,fn,wrap=false,reverse=false){
  if(sculpt.hollow)return hollow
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
  g.userData.grid=[cols,rows]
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
  if(sculpt.hollow)return hollow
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
  if(sculpt.hollow)return hollow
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
  const g=surface(p,normal,uv,idx)
  g.userData.grid=[n,segments]
  return g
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
// Three's swept primitives use the same row-major vertex order as grid().
function lattice(g){
  if(g.userData.grid)return g.userData.grid
  const q=g.parameters
  switch(g.type){
    // Beads are authored at the least that still reads as round.
    case 'SphereGeometry':return q.widthSegments>8?[q.widthSegments,q.heightSegments]:null
    case 'TorusGeometry':return [q.tubularSegments,q.radialSegments]
  }
}
const patch=new T.Triangle(),edge=new T.Line3(),spot=new T.Vector3(),near=new T.Vector3()
// Drop whole rows and columns that lie on the straight line between their neighbours.
// Every removed vertex stays within `gap` (local units) of its line, and every point of the
// sculpture, inside its triangles too, within twice that of the result. The survivors keep the
// normals, colours and texture coordinates of the full sculpture.
// `pin` marks lines that a vertex shader moves on its own, `live` a surface that poses reshape.
export function thin(g,gap,bend=.97,drift=.035){
  if(g.userData.live||g===hollow)return g
  const size=lattice(g),position=g.attributes.position,count=position.count
  if(!(gap>0)||!size||!g.index||count!==(size[0]+1)*(size[1]+1))return g
  const [cols,rows]=size,stride=cols+1,P=position.array,N=g.attributes.normal.array,pin=g.userData.pin
  const F=g.attributes.fibre?.array,U=F||g.attributes.uv?.array,us=F?3:2,C=g.attributes.color?.array
  const limit=gap*gap,wide=(gap*9)**2
  // Can the span a..b stand in for line k, at every crossing line that is still in use?
  function flat(a,b,k,step,cross,others){
    for(const o of others){
      const i=3*(a*step+o*cross),j=3*(b*step+o*cross),m=3*(k*step+o*cross)
      const dx=P[j]-P[i],dy=P[j+1]-P[i+1],dz=P[j+2]-P[i+2],x=P[m]-P[i],y=P[m+1]-P[i+1],z=P[m+2]-P[i+2]
      const span=dx*dx+dy*dy+dz*dz
      const t=span>1e-14?max(0,min(1,(x*dx+y*dy+z*dz)/span)):(k-a)/(b-a)
      const ex=x-t*dx,ey=y-t*dy,ez=z-t*dz
      if(ex*ex+ey*ey+ez*ez>limit)return false
      // Shading and texture only matter once the span covers a few pixels.
      if(span<wide)continue
      const nx=N[i]+t*(N[j]-N[i]),ny=N[i+1]+t*(N[j+1]-N[i+1]),nz=N[i+2]+t*(N[j+2]-N[i+2]),l=sqrt(nx*nx+ny*ny+nz*nz)
      if(nx*N[m]+ny*N[m+1]+nz*N[m+2]<bend*l)return false
      if(U){
        const p=i/3*us,q=j/3*us,r=m/3*us
        for(let c=0;c<2;c++)if(abs(U[p+c]+t*(U[q+c]-U[p+c])-U[r+c])>drift)return false
      }
      if(C)for(let c=0;c<3;c++)if(abs(C[i+c]+t*(C[j+c]-C[i+c])-C[m+c])>.045)return false
    }
    return true
  }
  // Two triangles cross a twisted patch on one diagonal; the sculpture runs midway between both.
  function level(a,b,step,cross,others){
    for(let n=1;n<others.length;n++){
      const o=others[n-1]*cross,u=others[n]*cross,i=3*(a*step+o),j=3*(b*step+o),k=3*(a*step+u),m=3*(b*step+u)
      const x=P[i]-P[j]-P[k]+P[m],y=P[i+1]-P[j+1]-P[k+1]+P[m+1],z=P[i+2]-P[j+2]-P[k+2]+P[m+2]
      if(x*x+y*y+z*z>16*limit)return false
    }
    return true
  }
  function reduce(n,step,cross,others,keep){
    // Never fold a closed section flat: a third of the way round is the longest span.
    let closed=true
    for(const o of others){
      const i=3*o*cross,j=i+3*n*step
      if(abs(P[i]-P[j])+abs(P[i+1]-P[j+1])+abs(P[i+2]-P[j+2])>1e-5){closed=false;break}
    }
    const longest=closed?Math.ceil(n/3):n,out=[0]
    for(let a=0;a<n;){
      let b=a+1
      grow:while(b<n&&b-a<longest&&!keep?.(b)){
        for(let k=a+1;k<=b;k++)if(!flat(a,b+1,k,step,cross,others))break grow
        if(!level(a,b+1,step,cross,others))break
        b++
      }
      out.push(a=b)
    }
    return out
  }
  // Which diagonal the sculpture cuts its squares along, and the winding of its triangles.
  const I=g.index.array,at=i=>[I[i]%stride,Math.floor(I[i]/stride)]
  const [a,b,c]=[at(0),at(1),at(2)],flip=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>0
  const slant=[a,b,c].some(p=>[a,b,c].some(q=>q[0]===p[0]+1&&q[1]===p[1]+1))
  // Lay the sculpture over the two flat triangles that replace the patch x0..x1, y0..y1. Both
  // are flat between the points visited here (corners, and crossings of an edge with the new
  // diagonal), and the distance to a triangle is convex, so no point in between can be further
  // off. Returns the worst one beyond 2*gap.
  function stray(x0,x1,y0,y1){
    if(slant)[x0,x1]=[x1,x0]
    const way=x1>x0?1:-1,m=abs(x1-x0),n=y1-y0,A=3*(y0*stride+x0),B=3*(y0*stride+x1),C=3*(y1*stride+x0),D=3*(y1*stride+x1)
    function along(p,q,k){
      const x=P[q]-P[p],y=P[q+1]-P[p+1],z=P[q+2]-P[p+2],l=x*x+y*y+z*z
      return l>1e-14?max(0,min(1,((P[k]-P[p])*x+(P[k+1]-P[p+1])*y+(P[k+2]-P[p+2])*z)/l)):-1
    }
    // Where each corner of the sculpture belongs on the patch, across and down.
    const U=new Float64Array((m+1)*(n+1)),W=new Float64Array(U.length),pick=(a,b,f)=>a<0?b<0?f:b:b<0?a:null
    const across=[],down=[]
    for(let i=0;i<=m;i++){const p=along(A,B,A+3*way*i),q=along(C,D,C+3*way*i),one=pick(p,q,i/m);across.push(one??p,one??q)}
    for(let j=0;j<=n;j++){const o=3*stride*j,p=along(A,C,A+o),q=along(B,D,B+o),one=pick(p,q,j/n);down.push(one??p,one??q)}
    for(let j=0,k=0;j<=n;j++)for(let i=0;i<=m;i++,k++){
      const f=i/m,h=j/n
      U[k]=across[2*i]+h*(across[2*i+1]-across[2*i]);W[k]=down[2*j]+f*(down[2*j+1]-down[2*j])
    }
    // Where an edge crosses, the new surface bends by at most half of this twist.
    const wx=P[A]-P[B]-P[C]+P[D],wy=P[A+1]-P[B+1]-P[C+1]+P[D+1],wz=P[A+2]-P[B+2]-P[C+2]+P[D+2]
    const room=2*sqrt(limit)-sqrt(wx*wx+wy*wy+wz*wz)/2
    let far=0
    for(let j=0;j<=n;j++)for(let i=0,k=A+3*stride*j,e=j*(m+1);i<=m;i++,k+=3*way,e++){
      const low=U[e]+W[e]<=1,o=low?A:D,p=low?U[e]:1-W[e],q=low?W[e]:1-U[e],l=1-p-q
      const dx=P[k]-l*P[o]-p*P[B]-q*P[C],dy=P[k+1]-l*P[o+1]-p*P[B+1]-q*P[C+1],dz=P[k+2]-l*P[o+2]-p*P[B+2]-q*P[C+2]
      const d=dx*dx+dy*dy+dz*dz
      if(d>far)far=d
    }
    if(room>0&&far<=room*room)return
    let most=4.0001*limit,worst=null
    function visit(x,y,z,s,t,i,j,crossing){
      const o=s+t<=1?A:D,p=s+t<=1?s:1-t,q=s+t<=1?t:1-s,l=1-p-q
      const dx=x-l*P[o]-p*P[B]-q*P[C],dy=y-l*P[o+1]-p*P[B+1]-q*P[C+1],dz=z-l*P[o+2]-p*P[B+2]-q*P[C+2]
      let d=dx*dx+dy*dy+dz*dz
      if(d<=most)return
      // It may only have slid along the surface: ask for the nearest point instead.
      spot.set(x,y,z);patch.b.fromArray(P,B);patch.c.fromArray(P,C)
      if(crossing)edge.set(patch.b,patch.c).closestPointToPoint(spot,true,near)
      else patch.a.fromArray(P,o),patch.closestPointToPoint(spot,near)
      d=near.distanceToSquared(spot)
      if(!(d<=most)){most=d>=0?d:Infinity;worst=[x0+way*i,y0+j]}
    }
    for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
      const k=A+3*(way*i+stride*j),c=j*(m+1)+i,side=U[c]+W[c]-1
      visit(P[k],P[k+1],P[k+2],U[c],W[c],i,j)
      for(let e=0;e<3;e++){
        // Along the row, along the column, and the sculpture's own diagonal.
        const di=e===0?1:e===1?0:-1,dj=e?1:0
        if(i+di>m||i+di<0||j+dj>n)continue
        const r=c+di+dj*(m+1),far=U[r]+W[r]-1
        if(side*far>=0)continue
        const f=side/(side-far),q=k+3*(way*di+stride*dj)
        visit(P[k]+f*(P[q]-P[k]),P[k+1]+f*(P[q+1]-P[k+1]),P[k+2]+f*(P[q+2]-P[k+2]),U[c]+f*(U[r]-U[c]),W[c]+f*(W[r]-W[c]),f<.5?i:i+di,f<.5?j:j+dj,true)
      }
    }
    return worst&&{at:worst,off:most}
  }
  const all=n=>Array.from({length:n+1},(_,i)=>i)
  const ys=reduce(rows,stride,1,all(cols),pin?.row),xs=reduce(cols,1,stride,ys,pin?.column)
  // Put lines back until every patch holds. A patch of one square is the sculpture itself.
  const good=new Set()
  for(let again=true;again;){
    again=false
    const more=[new Set(),new Set()]
    for(let j=1;j<ys.length;j++){
      let worst=null
      for(let i=1;i<xs.length;i++){
        if(xs[i]-xs[i-1]===1&&ys[j]-ys[j-1]===1)continue
        const key=((xs[i-1]*stride+xs[i])*(rows+1)+ys[j-1])*(rows+1)+ys[j]
        if(good.has(key))continue
        const bad=stray(xs[i-1],xs[i],ys[j-1],ys[j])
        if(!bad)good.add(key)
        else if(!(worst?.off>=bad.off))worst={...bad,x:[xs[i-1],xs[i]]}
      }
      if(!worst)continue
      const [x,y]=worst.at,[left,right]=worst.x,top=ys[j-1],end=ys[j]
      const column=x>left&&x<right,row=y>top&&y<end
      // The line through the worst point, or the shorter of the two when both would do.
      if(row!==column?row:end-top>1&&!(right-left>1&&ys.length<xs.length))more[1].add(min(max(y,top+1),end-1))
      else more[0].add(min(max(x,left+1),right-1))
      again=true
    }
    for(const x of more[0])xs.push(x)
    for(const y of more[1])ys.push(y)
    xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b)
  }
  if(ys.length>rows&&xs.length>cols)return g
  const w=xs.length,h=ys.length,out=new T.BufferGeometry()
  for(const [key,{array:src,itemSize:n}] of Object.entries(g.attributes)){
    const data=new src.constructor(w*h*n)
    for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++)for(let i=(ys[y]*stride+xs[x])*n,end=i+n;i<end;)data[k++]=src[i++]
    out.setAttribute(key,new T.BufferAttribute(data,n))
  }
  const Q=out.attributes.position.array,index=new (w*h>65535?Uint32Array:Uint16Array)(6*(w-1)*(h-1))
  let n=0
  function face(i,j,k){
    const a=3*i,b=3*j,c=3*k,x=Q[a],y=Q[a+1],z=Q[a+2],u=Q[b],v=Q[b+1],r=Q[b+2],p=Q[c],q=Q[c+1],s=Q[c+2]
    // A pole: this side of the square has no length.
    if(x===u&&y===v&&z===r||u===p&&v===q&&r===s||x===p&&y===q&&z===s)return
    index[n++]=i;index[n++]=flip?j:k;index[n++]=flip?k:j
  }
  for(let y=0;y<h-1;y++)for(let x=0;x<w-1;x++){
    const i=y*w+x
    if(slant){face(i,i+1,i+w+1);face(i,i+w+1,i+w)}
    else{face(i,i+1,i+w);face(i+w,i+1,i+w+1)}
  }
  if(!n)return g
  out.setIndex(new T.BufferAttribute(index.slice(0,n),1))
  return out
}
// Pack surfaces by material for one draw per material, including the skin weights.
export function join(group){
  if(group.length===1)return group[0]
  if(sculpt.hollow)return hollow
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
