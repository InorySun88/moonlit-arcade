// Coordinates and interpolation follow dist/geometry.js. Design cm → glTF metres once.
import * as T from '../../../../dist/vendor/three.js'
import {V,grid,join,sin,cos,tau,tube,ellipsoid,fade,lerp} from '../../../../dist/geometry.js'
export const series=(n,f,closed=false)=>Array.from({length:closed?n:n+1},(_,i)=>f(i/n,i))
export const ring=(n,f)=>series(n,t=>f(t*tau),true)
export const sq=x=>x*x,unit=(...p)=>V(...p).normalize()
export const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t))
export const uv=(a,v,start=.011,end=.485)=>[lerp(start,end,.5-.5*cos(a)),v]
export function colorAt(g,fn){
  const {position:p}=g.attributes,c=[]
  for(let i=0;i<p.count;i++){
    const rgb=fn(p.getX(i),p.getY(i),p.getZ(i),i)
    if(typeof rgb==='number')c.push(rgb,rgb,rgb)
    else c.push(...rgb)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  return g
}
export function morph(g,...targets){
  g.morphAttributes.position=targets.map(([name,target])=>{
    const data=target.attributes.position
    data.name=name
    return data
  })
  return g
}
// Cross-section sweep with a guide direction for the broad face. The frame
// is reprojected onto each tangent, so a curved lock never flattens to a card.
export function sweep(points,across,fn,n=12,k=36){
  const c=new T.CatmullRomCurve3(points.map(v=>V(...v)))
  const paths=series(k,t=>{
    const p=c.getPoint(t),d=c.getTangent(t),hint=typeof across==='function'?across(t):across
    const z=V().crossVectors(V(...hint),d).normalize()
    const x=V().crossVectors(d,z).normalize()
    return {p,x,z}
  })
  return grid(n,k,(u,t)=>{
    const {p,x,z}=paths[Math.round(t*k)]
    const [a,b,...attrs]=fn((u-.5)*tau,t,u)
    return [...p.clone().addScaledVector(x,a).addScaledVector(z,b).toArray(),...attrs]
  },true)
}
export function stretch(points,r,n=9,k=18){
  return sweep(points,[1,.27,.01],(a,t)=>[sin(a)*r(t),cos(a)*r(t)],n,k)
}
export function studio(scene,R){
  const paint=new Map(),groups=new Map()
  function finish(name,color,roughness=.57,metalness=0,map,extra={}){
    const m=new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide,...extra})
    if(map)paint.set(m,map)
    return m
  }
  const skin=finish('Peach',0xfbd3ca,.75),richSkin=finish('Blush',0xfbd3ca,.78,0,null,{vertexColors:true})
  const gold=finish('Brass',0xffc178,.3,.65),bronze=finish('Burnished',0xb57348,.4,.48),silver=finish('Silver',0xf4e9f3,.26,.75)
  const leather=finish('Cordovan',0x3c2830,.44,.13),black=finish('Ink',0x201823,.55,.07)
  const red=finish('Lacquer',0xb23230,.36,.2),cord=finish('Cord',0xb2352f,.58),ox=finish('Lining',0x681a28,.73)
  const silk=finish('Brocade',0xfff6fc,.63,.036,'silk',{vertexColors:true})
  const boot=finish('Suede',0x49353e,.51,.14,null,{vertexColors:true})
  const seam=finish('Topstitch',0x935940,.53,.12)
  function add(section,g,m,joint,parent=null){
    if(!paint.has(m))g.deleteAttribute('uv')
    if(m.vertexColors&&!g.hasAttribute('color'))colorAt(g,()=>1)
    if(!m.vertexColors)g.deleteAttribute('color')
    const {position:p,normal:n}=g.attributes,N=p.count
    for(let i=0;i<N;i++){
      if(m===richSkin&&p.getX(i)>6&&p.getY(i)>126){
        // A single tangent direction across the clavicle and the rotating upper arm.
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        const k=fade(x,6.9,11.6)*fade(y,126.4,132.42)
        const v=V().fromBufferAttribute(n,i).lerp(unit(.54*(x-12),.94*(y-130.68),z+.4),k).normalize()
        n.setXYZ(i,v.x,v.y,v.z)
      }
      if(n.getX(i)**2+n.getY(i)**2+n.getZ(i)**2<1e-7)n.setXYZ(i,0,1,0)
    }
    if(joint){
      const ids=new Uint16Array(N*4),ws=new Float32Array(N*4)
      for(let i=0;i<N;i++){
        const j=i*4,b=joint.isBone?joint:joint(p.getX(i),p.getY(i),p.getZ(i),i)
        if(b.isBone){ids[j]=b.i;ws[j]=1;continue}
        const [a,c,t,d,k=0]=b
        ws[j]=(1-t)*(1-k);ws[j+1]=t;ws[j+2]=(1-t)*k
        if(ws[j])ids[j]=a.i
        if(ws[j+1])ids[j+1]=c.i
        if(ws[j+2])ids[j+2]=d.i
      }
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4))
      g.setAttribute('skinWeight',new T.Float32BufferAttribute(ws,4))
    }
    g.scale(.01,.01,.01)
    for(const attr of g.morphAttributes.position||[])
      for(let i=0;i<attr.count;i++)attr.setXYZ(i,attr.getX(i)*.01,attr.getY(i)*.01,attr.getZ(i)*.01)
    const key=section+'_'+m.name+(g.morphAttributes.position?'_Flex':'')
    if(!groups.has(key))groups.set(key,{parent,joint,m,list:[]})
    groups.get(key).list.push(g)
  }
  function batch(){
    for(const [key,{parent,joint,m,list}] of groups){
      const g=join(list)
      if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
      if(list.length>1)for(const key of Object.keys(list[0].morphAttributes)){
        g.morphAttributes[key]=list[0].morphAttributes[key].map((a,j)=>{
          const values=new Float32Array(g.attributes.position.array.length)
          let offset=0
          for(const p of list){
            const chunk=p.morphAttributes[key][j].array
            values.set(chunk,offset);offset+=chunk.length
          }
          const merged=new T.Float32BufferAttribute(values,3)
          merged.name=a.name
          return merged
        })
      }
      const mesh=joint?new T.SkinnedMesh(g,m):new T.Mesh(g,m)
      mesh.name=key
      if(joint)mesh.bind(R.rig,new T.Matrix4())
      ;(parent||scene).add(mesh)
    }
    scene.updateMatrixWorld(true)
  }
  function layer(section){
    const put=(g,m,joint,parent)=>add(section,g,m,joint,parent)
    const line=(ps,r,m,joint,n=7,k=ps.length*2,loop=false)=>put(tube(ps.map(p=>p.slice(0,3)),r,n,k,loop),m,joint)
    const rim=(f,r,m,b,k=52)=>line(ring(k,f),r,m,b,7,k,true)
    const bead=(p,rx,ry,rz,m,b,n=12)=>put(ellipsoid(...p,rx,ry,rz,n),m,b)
    return {put,line,rim,bead}
  }
  const trunk=(x,y)=>y>131?[R.ribs,R.neck,fade(y,134,139)]:
    y>113?[R.spine,R.ribs,fade(y,113,124)]:[R.pelvis,R.spine,fade(y,101,112)]
  return {paint,finish,layer,batch,skin,richSkin,gold,bronze,silver,leather,black,red,cord,ox,silk,boot,seam,trunk}
}
