import * as T from './vendor/three.js'
import {PI,V,grid,join} from './geometry.js'

const sides=[-1,1],chalk=0xddd2bd,slate=0x474553,ink=0x171925,brass=0xdbad6c
const candle=new T.Color(3.6,1.41,.39),amber=new T.Color(.76,.282,.065)
const styles={
  old:{floor:0xd3c2ae,wall:0x927d72,trim:0xc8ad85,metal:0xc68d4a,wood:0x66382a,light:candle},
  tax:{floor:0xd2b9b5,wall:0x917882,trim:0xe6ccb7,metal:0xefbc64,wood:0x671931,light:new T.Color(2.6,.13,.19)},
  river:{floor:0xadcfdd,wall:0x637c86,trim:0xa1ccce,metal:0x78a8a1,wood:0x1e4c52,light:new T.Color(.27,1.64,1.85)}
}
const highHall=id=>id===1||id===14||id===94
const spring=t=>highHall(t.id)?11.8:t.id<0?9.6:Math.min(11.42,9.49+t.r*.09)
const nearWell=t=>t.open==='well'||t.open==='rift'

// Polygon fans, sloping tunnel skins and doorway reveals share one mesh per
// material. Their vertices are copied from the walk surfaces, including bends.
function masonry(){
  const points=[]
  return {
    face(a,b,c,d){
      points.push(...a,...b,...c)
      if(d)points.push(...c,...d,...a)
    },
    draw(put,mat,tint){
      if(!points.length)return
      const surface=new T.BufferGeometry()
      surface.setAttribute('position',new T.Float32BufferAttribute(points,3))
      surface.setAttribute('uv',new T.BufferAttribute(new Float32Array(points.length/3*2),2))
      surface.computeVertexNormals()
      surface.computeBoundingSphere()
      const p=surface.boundingSphere.center.clone(),radius=surface.boundingSphere.radius
      surface.translate(-p.x,-p.y,-p.z)
      put(surface,mat,p.x,p.y,p.z,1,1,1,tint,0,0,0,2*radius+400)
    }
  }
}

export function cellarVault({layout,kit,m,put,box,plane,cube,arch,ring,disc,lanterns,flight}){
  const {halls,runs}=layout.vintage
  const beds={old:masonry(),river:masonry(),tax:masonry()},shell=masonry()
  const grille=join(Array.from({length:9},(_,j)=>new T.CylinderGeometry(.066,.087,.876,5).scale(.16,1,1).translate((j-4)/9,.556,0)))
  // Match the two centres of the castle's stone arch. The moulding returns
  // on both sides of the opening, so a walk back shows the same brass line.
  const fillet=join(sides.flatMap(s=>sides.map(front=>grid(16,2,(u,v)=>{
    const radius=4.05+.145*v,theta=Math.acos(.74/radius)*u
    return [s*(Math.cos(theta)*radius-.74),Math.sin(theta)*radius,front*(v===.5?.478:.394)]
  }))))
  const lead=join([
    ...sides.map(s=>new T.BoxGeometry(.027,.82,.033).translate(s*.18,.41,0)),
    ...[.177,.346,.518,.691].map(v=>new T.BoxGeometry(v>.6?1.18:1.73,.012,.033).translate(0,v,0))
  ])
  const ray=(a,b,w,d,mat,color,far=67)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2]
    const length=Math.hypot(dx,dy,dz)
    if(length<.005)return
    put(cube,mat,a[0]+dx/2,a[1]+dy/2,a[2]+dz/2,length+.015,w,d,color,
      Math.atan2(-dz,dx),0,Math.asin(dy/length),far)
  }
  function lamp(x,h,z,r,light){
    const u=Math.cos(r)*.182,v=-Math.sin(r)*.182
    put(kit.lampBell,m.bronze,x,h+.31,z,.91,1.2,.91,brass,r,0,0,39)
    put(kit.lampBell,m.bronze,x,h-.31,z,.83,.87,.83,brass,r,PI,0,33)
    put(kit.garnet,m.glow,x,h-.347,z,.167,.712,.2,light,r,0,0,89)
    for(const s of sides)box(x+s*u,h,z+s*v,.044,.66,.041,m.bronze,brass,r,31)
    if(light===candle)lanterns.push(V(x,h,z))
  }
  function rail(x,h,z,r,length,style,sky){
    if(length<.05)return
    const ux=Math.cos(r),uz=-Math.sin(r),n=Math.ceil(length/5.8),w=length/n
    box(x,h+.076,z,length+.096,.155,.42,m.edge,slate,r,164)
    box(x,h+1.015,z,length+.076,.146,.347,m.edge,style.trim,r,187)
    box(x,h+1.104,z,length+.055,.033,.267,m.bronze,style.metal,r,66)
    for(let i=0;i<n;i++){
      const a=x+(i*w-length/2)*ux,c=z+(i*w-length/2)*uz
      put(grille,m.stone,a+w*ux/2,h,c+w*uz/2,w,1,1,style.trim,r,0,0,52)
      put(kit.cornerShaft,m.edge,a,h,c,.225,1.17,.225,style.trim,r,0,0,82)
      if(!sky&&i%3===1)lamp(a,h+1.73,c,r,style.light)
    }
  }
  // Piers sit inside the thickness of the masonry. All relief below camera
  // height is flush or shallower than the character's edge clearance.
  function panel(x,y,z,r,w,height,kind,n,corridor){
    const style=styles[kind],ux=Math.cos(r),uz=-Math.sin(r)
    const face=(g,mat,s,v,d,sx,sy,sz,c,range=63,yaw=r)=>
      put(g,mat,x+ux*s-uz*d,y+v,z+uz*s+ux*d,sx,sy,sz,c,yaw,0,0,range)
    if(w<1.65)return
    const channel=kind==='river',aged=kind==='old',slender=w<4.21
    const top=height-(corridor?.82:1.13),base=corridor?2.37:1.04
    const size=Math.max(1.4,top-base),wide=Math.min(w*.323,2.74)
    if(!corridor||n%3!==1){
      const twin=!slender&&n%4===0
      for(const side of twin?sides:[0]){
        const width=twin?wide*.524:wide,step=side*wide*.67
        face(kit.ogive,m.plain,step,base,.04,width,size,.09,ink,106)
        face(kit.archivolt,m.edge,step,base,.173,width,size,.196,style.trim,96)
        if(aged&&n%3===2){
          for(const j of [-1,0,1])face(cube,m.plain,step+j*width*.41,base+.352*size,.104,width*.35,size*.694,.11,style.wood,54)
          face(kit.vineCrest,m.bronze,step,top-size*.43,.186,width*.721,size*.328,.08,style.metal)
        }else{
          const glass=channel?m.glass:aged?m.glow:m.ruby
          face(kit.slit,glass,step,base+.087,.071,width*.875,size*.937,.068,aged?amber:chalk,96)
          if(aged)face(lead,m.bronze,step,base,.096,width,size,1,style.metal,39)
          face(n%2?kit.tracery:kit.regalLight,m.edge,step,base+.077,.144,width*.93,size*.951,.082,slate,75)
          face(kit.giltRib,m.bronze,step,base,.196,width,size,.062,style.metal,47)
        }
        face(cube,m.trim,step,base,.09,width*2.21,.194,.319,style.trim,59)
      }
    }else{
      for(const s of sides)face(kit.flyer,m.edge,w*.387*s,top-2.64,.019-s*.21,w*.391,2.613,.42,style.trim,70,s<0?r:r+PI)
    }
    if(n%2===0||w>7.5){
      const side=(n%4===0?1:-1)*(slender?0:w*.373),v=2.63
      face(cube,m.bronze,side,v-.637,.29,.45,.129,.78,style.metal,47)
      lamp(x+ux*side-uz*.531,y+v,z+uz*side+ux*.531,r,n%3===0?style.light:candle)
    }
  }
  function portal(x,y,z,r,width,top,style){
    const span=width/2,scale=(top-6.89)/4.48
    put(arch,m.edge,x,y+6.89,z,span/3.35,scale,1.27,style.trim,r,0,0,137)
    put(fillet,m.bronze,x,y+6.89,z,span/3.35,scale,1.27,style.metal,r,0,0,86)
    for(const s of sides){
      const shift=s*(span+.154),a=x+Math.cos(r)*shift,c=z-Math.sin(r)*shift
      put(kit.clusteredPier,m.edge,a,y,c,.369,6.91,.443,style.trim,r,0,0,91)
      box(a,y+6.71,c,.891,.417,1.072,m.trim,chalk,r,97)
      box(a,y+6.42,c,.735,.149,.98,m.bronze,style.metal,r,67)
      box(a,y+.315,c,.786,.64,.926,m.edge,slate,r,74)
      const u=x+s*Math.sin(r)*.632,v=z+s*Math.cos(r)*.632
      put(kit.escutcheon,m.bronze,u,y+top-1.02,v,.49,1.18,.231,style.metal,s>0?r:r+PI,0,0,66)
    }
    put(style===styles.tax?kit.wineDrop:kit.garnet,m.glow,x,y+top-.792,z,.222,.797,style===styles.tax?.744:1.13,style.light,r,0,0,87)
  }

  for(const hall of halls){
    const {x,z,h,r,id,edges,kind,open}=hall
    const style=styles[kind],height=spring(hall),roof=h+height
    const rise=highHall(id)?3.2:Math.min(3.38,r*.18)
    const crown=roof+rise,large=id>=0&&r>=10
    for(const [i,e] of edges.entries()){
      const {a,b,nx,nz,angle,length,door}=e
      const pa=[a.x,h,a.z],pb=[b.x,h,b.z],foot=[a.x,h-.56,a.z],heel=[b.x,h-.56,b.z]
      beds[kind].face([x,h,z],pb,pa)
      shell.face([x,h-.56,z],foot,heel)
      shell.face(pa,foot,heel,pb)
      if(open){
        if(!door)rail(e.x,h,e.z,angle,length,style,open==='sky')
        continue
      }
      // Two slopes converge in a radial crown. Use the actual contour,
      // including small wall fragments between near-tangent exits.
      const lip=[a.x,roof,a.z],rim=[b.x,roof,b.z],apex=[x,crown,z]
      const mid=p=>[x+(p.x-x)*.68,roof+rise*.645,z+(p.z-z)*.68]
      const p=mid(a),q=mid(b)
      shell.face(lip,rim,q,p)
      shell.face(p,q,apex)
      if(length>1.3){
        ray(lip,p,.306,.24,m.edge,style.trim,76)
        ray(p,apex,.306,.24,m.edge,style.trim,76)
      }
      if(door)continue
      box(e.x+nx*.33,h+height/2,e.z+nz*.33,length+.23,height+.19,.677,m.stone,style.wall,angle,219)
      box(e.x,h+.273,e.z,length+.12,.55,.352,m.edge,slate,angle,117)
      box(e.x,roof-.371,e.z,length+.13,.512,.726,m.trim,style.trim,angle,121)
      box(e.x,roof-.773,e.z,length+.093,.111,.515,m.bronze,style.metal,angle,67)
      const count=Math.max(1,Math.round(length/(kind==='river'?6.1:8.5))),w=length/count
      for(let j=0;j<count;j++){
        const u=(j+.5)*w-length/2,a=e.x+u*nz,c=e.z-u*nx
        panel(a,h,c,angle+PI,w,height,kind,Math.abs(id*5+i+j),false)
        if(w>1.95){
          const col=a-.5*w*nz+nx*.122,row=c+.5*w*nx+nz*.122
          put(kit.clusteredPier,m.edge,col,h,row,.334,height,.347,style.trim,angle,0,0,94)
          put(kit.abacus,m.bronze,col,roof-1.26,row,.473,.59,.443,style.metal,angle,0,0,51)
        }
      }
    }
    if(open||highHall(id))continue
    if(large){
      const d=Math.min(r*.214,4.5)
      put(disc,m.seal,x,crown-rise*.46,z,d,d,1,style.wood,0,PI/2,0,79)
      put(ring,m.bronze,x,crown-rise*.46-.05,z,d,d,3.4,style.metal,0,PI/2,0,87)
    }
    const bottom=Math.max(h+8.47,crown-3.69)
    box(x,(crown+bottom)*.5,z,.092,crown-bottom,.092,m.bronze,style.metal,0,64)
    put(kit.abacus,m.bronze,x,bottom,z,.56,.37,.56,style.metal,0,0,0,54)
    lamp(x,bottom-.63,z,0,candle)
    if(large)for(let i=0;i<6;i++){
      const a=PI*i/3,u=x+1.71*Math.sin(a),v=z+1.71*Math.cos(a)
      ray([x,bottom+.23,z],[u,bottom-.09,v],.114,.099,m.bronze,style.metal,49)
      put(kit.wineDrop,m.glow,u,bottom-.831,v,.146,.761,.146,i%2?style.light:candle,a,0,0,61)
    }
  }

  // The walk, lining and transverse ribs all break at the same two landings.
  // A descending flight keeps its own uphill basis for the shared stair mesh.
  for(const run of runs){
    const {a,b,x,z,dx,dz,length,width,angle:r,open,kind,step}=run
    if(run.bridge)continue
    const half=width*.5,pad=(length-(step?.length||0))*.5
    const style=styles[kind],reach=nearWell(a)||nearWell(b)||open?283:166
    const pt=(u,y,t)=>[x+dx*t+dz*u,y,z+dz*t-dx*u]
    const floor=t=>step?a.h+(b.h-a.h)*Math.min(1,Math.max(0,(t-pad)/step.length)):a.h
    const span=width>8?2.56:2.13
    const section=Array.from({length:13},(_,i)=>{
      const theta=(i-6)*PI/12
      return [half*Math.sin(theta),7.34+span*Math.cos(theta)]
    })
    const stops=step?[0,pad,length-pad,length]:[0,length]
    if(step)flight(step)
    for(let i=1;i<stops.length;i++){
      const t=stops[i-1],u=stops[i],size=u-t
      if(size<.001)continue
      const y=floor(t),h=floor(u),[px,,pz]=pt(0,y,(t+u)*.5)
      if(!step||i!==2){
        box(px,y-.286,pz,width,.56,size,m.stone,slate,r,reach)
        put(plane,m.floor,px,y,pz,width,size,1,style.floor,r,-PI/2,0,reach)
        for(const s of sides){
          const [vx,,vz]=pt(s*(half-.59),y,(t+u)*.5)
          box(vx,y+.008,vz,.087,.012,size,m.bronze,style.metal,r,48)
          if(open){
            const [ax,,az]=pt(s*half,y,(t+u)*.5)
            rail(ax,y,az,r+PI/2,size,style,false)
          }
        }
      }
      if(open)continue
      let prev
      for(const [offset,high] of section){
        const p=pt(offset,y+high,t),q=pt(offset,h+high,u)
        if(prev)shell.face(prev[0],prev[1],q,p)
        prev=[p,q]
      }
      for(const s of sides){
        const wall=(v,lift,side=half)=>pt(s*side,floor(v)+lift,v)
        const base=wall(t,-.19),end=wall(u,-.19),lip=wall(t,7.34),rim=wall(u,7.34)
        shell.face(base,end,rim,lip)
        shell.face(wall(t,-.19,half+.55),wall(u,-.19,half+.55),wall(u,7.34,half+.55),wall(t,7.34,half+.55))
        ray(wall(t,.28),wall(u,.28),.664,.312,m.edge,slate,117)
        ray(wall(t,6.97),wall(u,6.97),.43,.501,m.trim,style.trim,112)
        ray(wall(t,6.66),wall(u,6.66),.101,.321,m.bronze,style.metal,68)
      }
    }
    // Seal only the difference between a barrel vault and its adjoining
    // fan vault. An open passage ends in a full-size cut-through arch.
    for(const [hall,t] of [[a,0],[b,length]]){
      const y=hall.h,[px,,pz]=pt(0,y,t)
      if(open&&hall.open)continue
      const top=spring(hall)
      if(!hall.open){
        if(open){
          const rise=(top-6.89)/.58
          put(kit.spandrel,m.stone,px+dx*.27,y+6.89-.48*rise,pz+dz*.27,width/2.4,rise,.54,style.wall,r,0,0,reach)
        }else{
          for(let j=1;j<section.length;j++){
            const [l,h1]=section[j-1],[u,h2]=section[j]
            shell.face(pt(l,y+h1,t),pt(u,y+h2,t),pt(u,y+top,t),pt(l,y+top,t))
          }
        }
      }
      if(!run.gate)portal(px,y,pz,r,width,open?top:7.34+span,style)
    }
    if(open)continue
    const count=Math.max(1,Math.round(length/(kind==='river'?6.49:8.23))),w=length/count
    for(let i=0;i<count;i++){
      const mid=w*(i+.5),y=floor(mid)
      if(i>0){
        const [u,v,q]=pt(0,floor(w*i),w*i)
        if(kind==='old'){
          box(u,v+7.21,q,width+.19,.52,.44,m.plain,style.wood,r,87)
          for(const s of sides)put(kit.flyer,m.edge,u+s*dz*half,v+4.47,q-s*dx*half,width*.43,2.81,.57,style.trim,s>0?r+PI:r,0,0,66)
        }else put(arch,m.edge,u,v+6.96,q,half/3.38,(span+.63)/4.42,.86,style.trim,r,0,0,79)
        for(const s of sides){
          const [a,,c]=pt(s*(half+.041),y,i*w)
          put(kit.clusteredPier,m.edge,a,v-.12,c,.231,7.24,.32,style.trim,r,0,0,86)
          box(a,v+6.79,c,.693,.42,.87,m.trim,chalk,r,68)
        }
      }
      if(w>2.46)for(const s of sides){
        const [u,,v]=pt(s*half,y,mid)
        const grade=Math.abs(floor(mid-.5*w)-floor(mid+.5*w))
        if(grade>2.6){
          // A narrow bracket stays vertical even on a steep flight.
          if((i%2===0)===(s===1)){
            box(u-s*dz*.31,y+2.89,v+s*dx*.31,.77,.149,.438,m.bronze,brass,r,45)
            lamp(u-s*dz*.571,y+3.52,v+s*dx*.571,r+PI/2,i%3===0?style.light:candle)
          }
        }else panel(u,y,v,r-s*PI/2,w,7.22-grade*.5,kind,Math.abs(a.id)*2+i+(s===1?0:1),true)
      }
    }
  }
  for(const [kind,bed] of Object.entries(beds))bed.draw(put,m.floor,styles[kind].floor)
  shell.draw(put,m.stone,0x898598)
}
