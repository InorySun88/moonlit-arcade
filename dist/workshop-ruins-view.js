import * as T from './vendor/three.js'
import {worldPoint} from './workshop-ruins-paths.js'
import {opening,openings,ladderAxis} from './workshop-ruins.js'
import {workshopFractures} from './workshop-fractures.js'
import {observatoryCollapse} from './observatory-collapse.js'
import {front} from './outer-gate.js'
import {drawStarFrame} from './star-frame.js'
import {royalCollapse} from './royal-collapse.js'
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
  const rocks=workshopFractures(parts),cart=royalCollapse(parts,rocks)
  const damagedClock=layout.curtain.ruins.astrology!==false
  const crossing=damagedClock?observatoryCollapse(parts,rocks):()=>{}
  if(damagedClock)drawStarFrame(parts,rocks)
  const {sleeve,stud,scantling,course,bond,spall,timber,lip,chips}=rocks
  const {shafts,lifts}=layout.curtain.ruins,items=[]
  for(const shaft of shafts){
    const {x,z,cells,color,material}=shaft,{lo,hi}=opening,mid=(lo+hi)/2,w=hi-lo,top=cells.at(-1).h,bottom=cells[0].h
    for(const [i,t] of cells.entries())if(i){
      const h=t.h,forge=material==='forge',rail=forge?0x9c7054:0x709399
      const deck=front(put,x,h,z)
      for(const [u,v] of openings){
        const cross=(a,b,d)=>deck(scantling,m.fracture,(a+b)/2,.63,d,b-a,.12,.11,rail,0,0,0,100)
        for(const q of [u,v]){
          lip(front(deck,q,0,0,-Math.PI/2),lo,hi,0,forge,false)
          deck(scantling,m.fracture,q,.63,mid,w,.12,.11,rail,Math.PI/2,0,0,100)
          for(const r of [lo,hi]){
            deck(sleeve,m.fracture,q,.36,r,.14,.76,.14,rail,0,0,0,100)
            deck(stud,m.bronze,q,.75,r,.20,.20,.20,color,0,0,0,31)
          }
        }
        for(const r of [lo,hi])lip(deck,u,v,r,forge,false)
        chips(deck,(u+v)/2,.49,2.56,.53,8)
        cross(u,v,hi)
        // The clock ladder boards on the west side of the double opening.
        if(!forge&&u<0){cross(u,-2.87,lo);cross(-1.53,v,lo)}
        else if(forge&&u>0){cross(u,1.53,lo);cross(2.87,v,lo)}
        else cross(u,v,lo)
      }
    }
    // Silhouette and a repeated brass datum continue through all exposed strata.
    for(const q of [lo+.12,hi-.12])box(x+q,(top+bottom)/2+1,z+hi-.18,.12,top-bottom+2,.12,m.bronze,color,0,120)
    if(material==='forge'){
      const beam=cube.clone();beam.name='Ruins forge overhead loading beam'
      put(beam,m.edge,x+mid,top+1.20,z+mid,w+.45,.38,.41,0x8c806c,0,0,0,145)
      for(const u of [lo,hi])put(sleeve,m.fracture,x+u,top+.54,z+mid,.195,1.16,.23,0x9f7656,0,0,0,145)
      // Warm spoked hoist drum: the silhouette reads from below or across the top gantry.
      const drum=new T.TorusGeometry(.83,.12,7,30);drum.name='Ruins forge hoist drum'
      put(drum,m.glow,x+mid,top+.66,z+mid,1,1,1,0xb6743c,0,Math.PI/2,0,145)
      put(sleeve,m.bronze,x+mid,top+.92,z+mid,.19,.62,.19,color,0,0,0,145)
      for(let i=0;i<3;i++)box(x+mid,top+.65,z+mid,1.8,.10,.10,m.bronze,0xf2b577,i*Math.PI/3,145)
      box(x+mid,top*.69+.36,z+mid,.10,top*.62+.72,.1,m.bronze,color,0,145)
      box(x+mid,top*.38,z+mid,1.45,1.05,1.1,m.bronze,0xa45d39,0,145)
      // Staggered gantry silhouette belongs to the material chute, not a new exit.
      for(let n=0;n<3;n++)box(x+mid-.8+n*.55,top+.76+n*.11,z+mid+.43,.44,.22,.62,m.edge,0xb49170,0,100)
    }else{
      // A bright armillary that is actually below the player; visible through the same shaft.
      const ring=new T.TorusGeometry(.94,.085,6,32);ring.name='Ruins observatory armillary'
      for(const [angle,tilt] of [[0,.32],[1.2,.18],[.6,1.08]])put(ring,m.glow,x+mid,bottom+2.58,z+mid,1,1,1,color,angle,tilt,0,140)
      box(x+mid,bottom+1.27,z+mid,.21,2.56,.21,m.bronze,color,0,143)
      box(x+mid,top+.16,z+hi,3.57,.18,.29,m.trim,0x8f9eac,-.13,120)
    }
  }
  const w=layout.curtain.ruins
  // Geometry, floor sampling and the playtest route use identical real endpoints.
  const plank=(p,a,b,width,height,material,tint,offset=-.10,g=cube,range=90)=>{
    const A=worldPoint(p,a[0],a[1],a[2]),B=worldPoint(p,b[0],b[1],b[2]),dx=B.x-A.x,dy=B.y-A.y,dz=B.z-A.z,f=Math.hypot(dx,dz),s=Math.atan2(dy,f)
    put(g,material,(A.x+B.x)/2,(A.y+B.y)/2+offset,(A.z+B.z)/2,Math.hypot(f,dy)+.07,height,width,tint,turn(dx,dz),0,s,range)
  }
  for(const p of w.flights){
    const stone=p.kind==='slope',wood=p.kind==='beam',forge=p.w==='w'
    const metal=forge?0xe29b5f:0x70c0c5,deck=front(put,p.high.x,p.high.h,p.high.z,-p.rot*Math.PI/2)
    const cornerRise=.99*(p.path[1][2]-p.path[0][2])/(p.path[1][0]-p.path[0][0])
    // Follow the two long sides and the crosswalk of the U in flight-local
    // coordinates. Leave the upper threshold clear for the sloping tread.
    const upper=p.upperBridge
    for(const [l,z,r,d,bridge] of [[-2.72,-2.82,3.32,-.99],[-2.34,upper?.near??.97,3.32,upper?.far??2.86,upper]]){
      const start=bridge?.start??-.65,end=bridge?.end??.65,inset=bridge?.lipInset??0
      for(const edge of [z,d]){
        const rim=edge+(edge===z?-inset:inset)
        lip(deck,l,start,rim,forge,false)
        lip(deck,end,Math.abs(edge)>2?r:1.63,rim,forge,false)
      }
      if(z<0)lip(front(deck,start,0,0,-Math.PI/2),z,d,0,forge,false)
      // Re-space the original three edging stones; adding a stone here would
      // reseed every later fracture, even in unrelated rooms.
      lip(front(deck,end,0,0,-Math.PI/2),z,d,0,forge,false,bridge?3:undefined)
    }
    for(let i=1;i<p.path.length;i++){
      const a=p.path[i-1],b=p.path[i],n=Math.hypot(b[0]-a[0],b[1]-a[1]),ox=(a[1]-b[1])/n,oz=(b[0]-a[0])/n
      const on=(t,across,q=0)=>[a[0]+(b[0]-a[0])*t+ox*across,a[1]+(b[1]-a[1])*t+oz*across,a[2]+(b[2]-a[2])*t+q]
      // The inside half of the flat landing fits between the slopes. The
      // outside half wraps both turns, without a slab across the rising lane.
      const width=i===2?.965:1.93,boards=i===2?4:7
      for(const s of i===2?[-1,1]:[0]){
        const start=s*width/n,u=s*width/2
        plank(p,on(start,u),on(1-start,u),width,.21,stone?m.stone:m.edge,stone?0x998776:wood?0x866248:0xb7ac9d,-.10,cube,i===2?126:135)
        if(wood)for(let j=0;j<boards;j++){
          const v=u+width*((j+.5)/boards-.5)
          plank(p,on(start,v),on(1-start,v),width/boards-.008,.09,m.fracture,j%2?0x946647:0xbb855c,-.012,scantling)
        }
      }
      for(const side of [-1,1]){
        const u=side*.99,inset=i===2||side>0?u/n:0
        const from=i===1?0:inset,to=i===3?1:1-inset
        const rail=(a,b)=>{
          plank(p,a,b,.18,.27,m.fracture,wood?0xb48267:0x92725d,-.155,timber)
          plank(p,[a[0],a[1],a[2]+.67],[b[0],b[1],b[2]+.67],.074,.086,m.fracture,wood?0x8b6239:0x9c8975,0,scantling)
        }
        rail(on(from,u),on(to,u))
        if(i===2&&side<0)for(const t of [from,to])rail(on(t,u),on(t,0))
        const A=on(from,u,.32),B=on(to,u,.32)
        for(const t of [0,.5,1]){
          const q=worldPoint(p,A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t)
          const joint=side>0&&i>1&&t===0?cornerRise:0
          put(sleeve,m.fracture,q.x,q.y-joint/2,q.z,.10,.71+joint,.10,0x9f8565,0,0,0,95)
          put(stud,m.bronze,q.x,q.y+.39,q.z,.16,.14,.16,metal,0,0,0,26)
          if(!wood)put(spall,m.fracture,q.x,q.y-.43,q.z,.40,.34,.37,0xc0aba0,t,0,0,37)
        }
      }
      if(p.kind==='stair'&&i!==2)for(let j=0;j<20;j++){
        const f=(j+.5)/20,L=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]
        plank(p,[L[0]-.80*ox,L[1]-.80*oz,L[2]],[L[0]+.80*ox,L[1]+.80*oz,L[2]],.058,.045,m.bronze,metal,.018,cube,46)
      }
    }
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
   ...(damagedClock?[feature('Ruins sight · observatory gable',495,4.90,[[.65,2.0,.10,4.16,.45,1.66,.58],[3.86,2.0,.10,4.16,.45,1.66,-.58],[2.15,3.13,.05,.32,1.1,.36]],m.bronze,0x598e9a)]:[])]
  // Tie the tilted course and merlons to the existing side walls. All
  // bearings stay on the perimeter, with clear headroom over the stair.
  for(const t of w.landmarks){
    const p=front(put,t.x,t.h,t.z)
    if(t.id===495){
      if(!damagedClock)continue
      for(const x of [-.79,5.28]){
        p(scantling,m.fracture,x,5.65,.08,.4,.42,7.42,0x956341,0,0,0,180)
        // The north-west corner is supported by the lintel over 967.
        for(const s of [-1,1])if(s>0||x>0)p(sleeve,m.edge,x,2.82,3.64*s,.42,5.68,.44,0x8ab7b9,0,0,0,180)
      }
      continue
    }
    for(const [x,y] of t.id===489?[[1.8,2.53],[-1.1,2.33]]:[[.78,2.16],[-1.44,2.16]]){
      p(scantling,m.fracture,x,y,0,.34,.32,7.54,0x93715a,0,0,0,180)
      for(const s of [-1,1])p(bond,m.stone,x,y*.5,s*3.61,.58,y+.08,.38,0xaba8a0,0,0,0,180)
    }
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
    const brake=front(put,x+.60,g.trigger.h,z-1.10)
    if(g.ruin.material==='clock'){
      // The service ladder stows in a hood inside the stone shaft.
      const hood=front(put,x,g.high.h,z)
      hood(timber,m.fracture,0,-.28,0,3.09,.47,.58,0x735d4a)
      hood(cube,m.edge,0,-.06,0,1.53,.18,.51,0x336274)
      for(const s of [-1,1]){
        hood(sleeve,m.edge,s*.54,-1.18,0,.16,2.09,.19,0x827468)
        hood(cube,m.bronze,s*.54,-2.16,0,.25,.16,.33,g.ruin.color)
      }
    }
    brake(course,m.fracture,0,.087,0,.39,.22,.36,0xc7b7a3)
    brake(sleeve,m.fracture,0,.48,0,.218,.86,.22,0x6c6261)
    for(const y of [.25,.83])brake(sleeve,m.bronze,0,y,0,.27,.094,.26,g.ruin.color)
    brake(stud,m.bronze,0,.94,0,.32,.26,.32,g.ruin.color)
    items.push({g,x,z,d,H,group,write(open){
      const span=open?d:d*.25,k=span/d
      // Castle materials consume world-space instance matrices directly. Do not rely on
      // the mesh transform; it is deliberately absent from their vertex shader.
      parts.forEach(([w,h,depth,ox,oy,oz],i)=>group.setMatrixAt(i,matrix.makeScale(w,h*k,depth).setPosition(x+ox,H+d-span+oy*k,z+oz)))
      group.instanceMatrix.needsUpdate=true;group.computeBoundingBox();group.computeBoundingSphere()
    }})
  }
  return (dt,p)=>{
    cart(dt,p)
    crossing(dt,p)
    for(const item of items){const {g,x,z,group}=item;group.visible=!stage.value&&Math.hypot(p.x-x,p.z-z)<110
    if(item.open!==g.open){item.write(g.open);item.open=g.open}}}
}
