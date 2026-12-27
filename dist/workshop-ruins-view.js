import * as T from './vendor/three.js'
import {opening,openings,ladderAxis,lipLevel} from './workshop-ruins.js'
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
export function ruinsScenery({scene,layout,put,box,cube,m,stage}){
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
  for(const d of drops){
    const {from,dx,dz,edge}=d
    // Sample world X/Z (not a rendered fake incline over a flat collision plane).
    const x0=Math.min(edge.x,edge.x-6*dx)-(dz?2:0),z0=Math.min(edge.z,edge.z-6*dz)-(dx?2:0),w=dx?6:4,l=dz?6:4
    const g=surface(20,20,(u,v)=>[u*w,lipLevel(d,x0+u*w,z0+v*l)-from.h+.011,v*l])
    put(g,m.stone,x0,from.h,z0,1,1,1,d.material==='forge'?0xa69b85:0x849aa3,0,0,0,110)
    const r=turn(dx,dz)
    box(edge.x-.24*dx,from.h+d.height-.06,edge.z-.24*dz,.25,.18,1.25,m.trim,0xc9a675,r,100)
    box(edge.x,from.h+.55,edge.z,.18,1.1,2.45,m.stone,0x8f877e,r,100)
    const t=d.to
    for(const s of [-1,1])box(edge.x+dx*1.75-s*dz*1.22,t.h+.012,edge.z+dz*1.75+s*dx*1.22,.67,.055,.13,m.trim,0xdfbe86,r,75)
  }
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

