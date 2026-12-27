import * as T from './vendor/three.js'
import {worldPoint} from './workshop-ruins-paths.js'
import {opening,openings,ladderAxis} from './workshop-ruins.js'
import {headwindBreak} from './workshop-fractures.js'
// Opaque slabs use the same height sampler and footprint as movement. No textures, art
// downloads, physics actor, transparent sorting, or geometry allocated inside the frame loop.
function surface(nx,nz,point){
  const a=[],uv=[],idx=[]
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){a.push(...point(i/nx,j/nz));uv.push(i/nx,j/nz)}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=j*(nx+1)+i;idx.push(k,k+nx+1,k+1,k+1,k+nx+1,k+nx+2)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return geo
}
const turn=(dx,dz)=>Math.atan2(-dz,dx)
export function ruinsFlight({put,box,cube,m},{x,z,base,h,dx,dz,length,width,kind}){
  const western=kind==='forge',rise=h-base,slant=Math.atan2(rise,length),len=Math.hypot(length,rise)
  const rot=turn(dx,dz),midX=x-dx*length/2,midZ=z-dz*length/2
  // A slab is rotated about its local transverse axis; the top is flat and continuous.
  const depth=.24,ty=Math.cos(slant)*depth*.5
  put(cube,western?m.stone:m.trim,midX+dx*Math.sin(slant)*depth*.5,(h+base)*.5-ty,midZ+dz*Math.sin(slant)*depth*.5,len+.04,depth,width,western?0x84755f:0x738ca0,rot,0,slant,110)
  const edge=western?0xaba086:0x61728a,bright=western?0xd39a5a:0x96c9ce
  for(const side of [-1,1]){
    const offset=(width*.5-.04)*side,X=midX-dz*offset,Z=midZ+dx*offset
    put(cube,m.edge,X,(base+h)*.5+.57,Z,len,.08,.11,edge,rot,0,slant,85)
    for(const t of [0,.33,.67,1])box(x-length*t*dx-dz*offset,h-t*rise+.29,z-length*t*dz+dx*offset,.12,.62,.12,m.edge,edge,0,78)
  }
  // Forge spill has uneven side blocks; observatory carries gores of a fallen pitched roof.
  for(let i=0;i<5;i++){const t=(i+.6)/5,side=i%2?1:-1,w=western?.37:.15
    put(cube,western?m.stone:m.bronze,x-dx*t*length-dz*side*(width*.5+.24),h-t*rise+.07,z-dz*t*length+dx*side*(width*.5+.24),
      western?.51:1.2,western?.17:.10,w,bright,rot,0,slant,75)}
}
export function ruinsScenery(parts){
  const {scene,layout,put,box,cube,m,stage}=parts
  const bay=parts.headwind=headwindBreak(parts)
  const {shafts,drops,lifts}=layout.curtain.ruins,items=[]
  for(const shaft of shafts){
    const {x,z,cells,color,material}=shaft,{lo,hi}=opening,mid=(lo+hi)/2,w=hi-lo,top=cells.at(-1).h,bottom=cells[0].h
    for(const [i,t] of cells.entries())if(i){
      const h=t.h,rail=material==='forge'?0x9c8676:0x718593
      for(const [u,v] of openings){
        const c=(u+v)/2
        for(const q of [u,v]){
          box(x+q,h+.63,z+mid,.11,.12,w,m.edge,rail,0,100)
          for(const r of [lo,hi])box(x+q,h+.36,z+r,.14,.76,.14,m.trim,rail,0,100)
        }
        box(x+c,h+.63,z+hi,v-u,.12,.11,m.edge,rail,0,100)
        // Leave a real shoulder-width break at the ladder mouth, not a rail to climb through.
        if(u>0){for(const [a,b] of [[u,1.53],[2.87,v]])box(x+(a+b)/2,h+.63,z+lo,b-a,.12,.11,m.edge,rail,0,100)}
        else box(x+c,h+.63,z+lo,v-u,.12,.11,m.edge,rail,0,100)
      }
    }
    // Silhouette and a repeated brass datum continue through all exposed strata.
    for(const q of [lo+.12,hi-.12])box(x+q,(top+bottom)/2+1,z+hi-.18,.12,top-bottom+2,.12,m.bronze,color,0,120)
    if(material==='forge'){
      const beam=cube.clone();beam.name='Ruins forge overhead loading beam'
      put(beam,m.edge,x+mid,top+1.20,z+mid,w+.45,.38,.41,0x8c806c,0,0,0,145)
      // Warm spoked hoist drum: the silhouette reads from below or across the top gantry.
      const drum=new T.TorusGeometry(.83,.12,7,30);drum.name='Ruins forge hoist drum'
      put(drum,m.glow,x+mid,top+.66,z+mid,1,1,1,0xb6743c,0,Math.PI/2,0,145)
      for(let i=0;i<3;i++)box(x+mid,top+.65,z+mid,1.8,.10,.10,m.bronze,0xf2b577,i*Math.PI/3,145)
      box(x+mid,top*.67,z+mid,.10,top*.61,.1,m.bronze,color,0,145)
      box(x+mid,top*.38,z+mid,1.45,1.05,1.1,m.bronze,0xa45d39,0,145)
      // Staggered gantry silhouette belongs to the material chute, not a new exit.
      for(let n=0;n<3;n++)box(x+mid-.8+n*.55,top+.76+n*.11,z+mid+.43,.44,.22,.62,m.edge,0xb49170,0,100)
    }else{
      // A bright armillary that is actually below the player; visible through the same shaft.
      const ring=new T.TorusGeometry(.94,.085,6,32);ring.name='Ruins observatory armillary'
      for(const [angle,tilt] of [[0,.32],[1.2,.18],[.6,1.08]])put(ring,m.glow,x+mid,bottom+2.58,z+mid,1,1,1,color,angle,tilt,0,140)
      box(x+mid,bottom+1.27,z+mid,.21,2.56,.21,m.bronze,color,0,135)
      box(x+mid,top+.16,z+hi,3.57,.18,.29,m.trim,0x8f9eac,-.13,120)
    }
  }
  const w=layout.curtain.ruins
  // Geometry, floor sampling and the playtest route use identical real endpoints.
  const plank=(p,a,b,width,height,material,tint,offset=-.10)=>{
    const A=worldPoint(p,a[0],a[1],a[2]),B=worldPoint(p,b[0],b[1],b[2]),dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,f=Math.hypot(dx,dz),s=Math.atan2(dy,f)
    put(cube,material,(A.x+B.x)/2,(A.y+B.y)/2+offset,(A.z+B.z)/2,Math.hypot(f,dy)+.07,height,width,tint,turn(dx,dz),0,s,135)
  }
  for(const p of w.flights){
    const stone=p.kind==='slope',wood=p.kind==='beam', tint=stone?0x998776:wood?0xab8460:0xa39b8c
    for(let i=1;i<p.path.length;i++){
      const a=p.path[i-1],b=p.path[i],n=Math.hypot(b[0]-a[0],b[1]-a[1]),ox=(a[1]-b[1])/n,oz=(b[0]-a[0])/n
      plank(p,a,b,1.93,.21,stone?m.stone:wood?m.bronze:m.trim,tint)
      for(const side of [-1,1]){
        const on=(v,q)=>[v[0]+side*ox*.99,v[1]+side*oz*.99,v[2]+q]
        plank(p,on(a,.67),on(b,.67),.074,.086,m.edge,wood?0x8b6239:0x9c8975,0)
        for(const t of [0,.5,1]){const A=on(a,.32),B=on(b,.32),q=worldPoint(p,A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t);box(q.x,q.y,q.z,.10,.66,.10,m.edge,0x9f8565,0,95)}
      }
      if(p.kind==='stair'&&i!==2)for(let j=0;j<20;j++){
        const f=(j+.5)/20,L=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]
        plank(p,[L[0]-.80*ox,L[1]-.80*oz,L[2]],[L[0]+.80*ox,L[1]+.80*oz,L[2]],.058,.045,m.edge,0xb79d77,.018)
      }
    }
  }
  for(const p of drops){
    // The full storey is broken into two short drops with a visible intermediate roof;
    // the interaction boards it and settles on it before traversing the second lip.
    const mid=p.low.h+p.delta/2,pl=(x,z,h,dx,dh,dz,tint)=>{const q=worldPoint(p,x,z,h);put(cube,m.trim,q.x,q.y,q.z,dx,dh,dz,tint,p.rot%2?Math.PI/2:0,0,0,132)}
    pl(1.79,-.61,mid-.12,1.84,.24,1.73,0xc59b6e);pl(.43,-1.56,p.high.h+.054,.17,.10,1.35,0xd7b78a)
    for(const z of [-1.45,.17])pl(2.71,z,mid+.32,.10,.66,.12,0xad9474)
    pl(2.74,-.65,mid+.66,.08,.09,1.79,0xbb9d72);pl(2.04,1.92,p.low.h+.036,1.72,.065,.24,0xccad83)
  }
  for(const {t,rails} of w.fractures){
    if(t===bay?.t)continue
    for(const q of rails){
      box(q.x,t.h+.16,q.z,2*q.rx,.31,2*q.rz,m.stone,0x877b70,0,110)
      box(q.x,t.h+1.06,q.z,2*q.rx,.10,2*q.rz,m.bronze,0x746966,0,110)
      for(const sign of [-1,1])box(q.x+(q.rx>q.rz?q.rx*.85*sign:0),t.h+.57,q.z+(q.rz>q.rx?q.rz*.85*sign:0),.14,1.08,.14,m.trim,0x8b8072,0,110)
    }
  }
  for(const q of w.broken){
    if(q===bay?.fall)continue
    const e=q.edge,c=e.nx?1:0,rot=e.angle
    box(q.x,q.h+.40,q.z,4.88,.82,1.0,m.stone,0x857b71,rot,145)
    for(let j=0;j<6;j++){let off=(j-2.5)*.72;put(cube,m.stone,q.x+e.nz*off,q.h+.95+(j%3)*.24,q.z-e.nx*off,1.12,.86,1.17,0x85808b,rot+(j%2?.23:-.22),.17,.09*j,132)}
    put(cube,m.edge,q.x,q.h+1.88,q.z,5.12,.56,.51,0x8c7359,rot,.07,.21,132)
  }
  // Give the actual distant roofs distinct ruin silhouettes, not UI icons/impostor cards.
  // Their mounts remain on 489,491,495 and are observable and approachable again later.
  const feature=(name,id,offsetY,pieces,mat,tint)=>{
    const t=w.landmarks.find(t=>t.id===id),g=cube.clone();g.name=name
    for(const [dx,dy,dz,sx,sy,sz,rz] of pieces)put(g,mat,t.x+dx,t.h+offsetY+dy,t.z+dz,sx,sy,sz,tint,0,0,rz||0,180)
    return {x:t.x+pieces[0][0],y:t.h+offsetY+pieces[0][1],z:t.z+pieces[0][2],name}
  }
  w.silhouettes=[
   feature('Ruins sight · fallen wall course',489,1.80,[[1.8,1.4,0,4.1,1.50,1.28,-.38],[-1.1,.30,0,2.4,1.25,1.52,.26]],m.stone,0xc6a991),
   feature('Ruins sight · outer gate merlon',491,2.05,[[.78,2.20,.95,1.26,4.40,1.15],[-1.44,1.47,.97,1.05,3.08,1.07],[.18,4.51,.95,2.56,.36,1.31]],m.trim,0xb3b2af),
   feature('Ruins sight · observatory gable',495,4.90,[[.65,2.0,.10,4.16,.45,1.66,.58],[3.86,2.0,.10,4.16,.45,1.66,-.58],[2.15,3.13,.05,.32,1.1,.36],[-.79,-1.86,.08,.34,5.72,.42],[5.28,-1.86,.08,.34,5.72,.42]],m.bronze,0x8ab7b9)]
  for(const g of lifts){
    const {x,z}=ladderAxis(g),d=g.high.h-g.low.h,H=g.low.h
    // One small instanced batch per ladder, not one draw call per rung.
    const count=2+Math.ceil(d/.42)-1,group=new T.InstancedMesh(cube,m.bronze,count)
    group.name='RUINS · '+g.name
    const matrix=new T.Matrix4(),parts=[],tint=new T.Color(g.ruin.color)
    const mesh=(...p)=>{group.setColorAt(parts.length,tint);parts.push(p)}
    for(const s of [-1,1])mesh(.10,d,.10,.45*s,d/2,0)
    for(let i=1;i<d/.42;i++)mesh(.90,.062,.09,0,.42*i,0)
    scene.add(group)
    box(x+.60,g.trigger.h+.56,z-1.10,.30,.9,.28,m.bronze,g.ruin.color,0,100)
    items.push({g,x,z,d,H,group,write(open){
      const span=open?d:d*.25,k=span/d
      // Castle materials consume world-space instance matrices directly. Do not rely on
      // the mesh transform; it is deliberately absent from their vertex shader.
      parts.forEach(([w,h,depth,ox,oy,oz],i)=>group.setMatrixAt(i,matrix.makeScale(w,h*k,depth).setPosition(x+ox,H+d-span+oy*k,z+oz)))
      group.instanceMatrix.needsUpdate=true;group.computeBoundingBox();group.computeBoundingSphere()
    }})
  }
  return (_dt,p)=>{for(const item of items){const {g,x,z,group}=item;group.visible=!stage.value&&Math.hypot(p.x-x,p.z-z)<110
    if(item.open!==g.open){item.write(g.open);item.open=g.open}}}
}

