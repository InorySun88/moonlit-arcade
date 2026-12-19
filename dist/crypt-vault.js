import * as T from './vendor/three.js'
import {PI,V,grid,join,cos,sin} from './geometry.js'
import {rise} from './tower.js'
import {east,north} from './crypt-plan.js'

const bay=7.6,half=3.8,signs=[-1,1]
const iron=0x38374a,gold=0xe7b571,pearl=0xd4dded,green=new T.Color(.21,2.66,1.58)
const style={
  crown:{height:48,wall:0x74778a,floor:0x969fb0},
  ferry:{height:28,wall:0x626477,floor:0x869eac},
  burial:{height:14,wall:0x85849a,floor:0xa5a7bc},
  hoist:{height:19,wall:0x797483,floor:0x9b9099},
  choir:{height:23,wall:0x9295a8,floor:0xbec5ce},
  well:{height:17,wall:0x657d90,floor:0x9eb4be},
  root:{height:26,wall:0x636479,floor:0x8a899e},
  silt:{height:12,wall:0x526579,floor:0x73909b}
}

// One quarter bay. The stone shell and the projecting ribs share an impost.
function groin(){
  const arch=u=>Math.sqrt(u*(1.54-.54*u))
  const shell=grid(5,5,(u,v)=>[bay*(u-.5),arch(Math.max(u,v)),bay*(v-.5)])
  const rib=grid(7,2,(u,v)=>{
    const a=bay*(u*u-.5),d=(v-.5)*.5
    return [a+d,arch(u*u)-.081+Math.abs(d)*.27,a-d]
  })
  const cross=grid(7,2,(u,v)=>[bay*(u*u-.5),arch(u*u)-.068+v*.062,-half+v*.22])
  return {shell,ribs:join([rib,cross,cross.clone().rotateY(-PI/2).scale(-1,1,1)])}
}

export function buildVault({layout,kit,m,cube,plane,drum,put,box,lanterns}){
  const {shell,ribs}=groin()
  const tear=new T.OctahedronGeometry()
  const grate=join(Array.from({length:13},(_,j)=>new T.BoxGeometry(.055,1,.068).translate((j-6)*.56,.5,0)))
  const stacks=new Map(),heights=new Map()
  const key=t=>t.i+256*t.j
  for(const t of layout.tiles.values()){
    if(!stacks.has(key(t)))stacks.set(key(t),[])
    stacks.get(key(t)).push(t)
  }
  for(const col of stacks.values())for(const t of col){
    if(t.step)continue
    let height=heights.get(t.id)??style[t.zone.kind].height
    for(const q of col)if(q.h>t.h)height=Math.min(height,q.h-t.h-(q.step?3.64:1.1))
    heights.set(t.id,height)
  }
  const top=t=>t&&!t.step?heights.get(t.id):0
  function face({x,z,h,angle},s=1){
    const r=angle+(s<0?PI:0),c=cos(r),a=sin(r)
    return (g,mat,u,y,v,w,H,d,color,range=65,rot=0)=>
      put(g,mat,x+u*c+v*a,h+y,z-u*a+v*c,w,H,d,color,r+rot,0,0,range)
  }
  function lamp(x,y,z,r){
    put(tear,m.glow,x,y,z,.249,.575,.249,green,r,0,0,89)
    put(kit.lampBell,m.bronze,x,y+.299,z,.91,1.19,.91,gold,r,0,0,29)
    put(kit.lampBell,m.bronze,x,y-.319,z,.91,.89,.91,gold,r,PI,0,29)
    for(const s of signs)box(x+s*.26*cos(r),y,z-s*.26*sin(r),.046,.79,.059,m.bronze,gold,r,38)
  }

  function pillar(t,H){
    const {x,h,z,id}=t
    const k=key(t)
    if(![1,256,257].every(n=>stacks.get(k+n)?.some(q=>q.id===id&&!q.step)))return
    const a=x+half,b=z-half,root=t.zone.kind==='root',w=root?1.72:1.13
    layout.block(a,b,w,w,H).layer=h
    put(kit.clusteredPier,m.edge,a,h,b,.73*w,H,.73*w,style[t.zone.kind].wall,0,0,0,99)
    for(const y of [0,H-1.1]){
      put(kit.abacus,m.edge,a,h+y,b,w,1.11,w,pearl,PI/8,0,0,58)
      put(drum,m.bronze,a,h+y+.693,b,w+.02,.122,w+.02,gold,0,0,0,55)
    }
    if(root){
      put(kit.clusteredPier,m.stone,a,h,b,1.55,5.68,1.55,iron,0,0,0,113)
      put(kit.abacus,m.bronze,a,h+5.31,b,w,.44,w,gold,PI/8,0,0,74)
    }
    const side=(t.i+t.j)%4?1:-1
    box(a,h+2.38,b+side*w,.16,.14,.8,m.bronze,gold,0,46)
    lamp(a,h+2.98,b+side*(w+.19),0)
  }
  // The well shifts one bay east and two south between the vault and
  // street level. Horizontal courses stay level along the sloping walls.
  function lightwell(){
    const room=layout.zones.get(35)
    const x=room.x+bay,z=room.z+2*bay,h=room.h+top(room.center),r=1.5*bay
    const sides=[]
    for(const s of signs){
      sides.push(new T.BoxGeometry(3*bay+.8,1,.82).translate(0,.5,r*s))
      sides.push(new T.BoxGeometry(.82,1,3*bay+.8).translate(r*s,.5,0))
      for(const d of signs){
        const a=x+s*r,b=z+d*r
        layout.block(a,b,.97,.97,23).layer=room.h
        put(kit.clusteredPier,m.edge,a,room.h,b,.76,18.1,.76,pearl,0,0,0,103)
        put(kit.abacus,m.bronze,a,room.h+17,b,.985,1.46,.985,gold,PI/8,0,0,85)
      }
    }
    const shaft=join(sides).applyMatrix4(new T.Matrix4().set(
      1,bay,0,0, 0,-h,0,0, 0,2*bay,1,0, 0,0,0,1))
    put(shaft,m.stone,x,h,z,1,1,1,style.choir.wall,0,0,0,143)
    for(const s of signs)for(const d of [0,1]){
      const edge=(u,v,y,H,D,mat,color)=>box(x+u+(1-d)*r*s,y,z+v+d*r*s,
        3*bay+.64,H,D,mat,color,d?0:PI/2,136)
      edge(0,0,h-2.41,5.49,.98,m.edge,iron)
      edge(0,0,h-4.92,.54,1.48,m.trim,pearl)
      edge(0,0,h-5.25,.159,1.56,m.bronze,gold)
      for(let k=0;k<=4;k++){
        const u=bay*k/4
        edge(u,2*u,h*(1-k/4),.49,1.47,m.edge,pearl)
        edge(u,2*u,h*(1-k/4)-.29,.122,1.55,m.bronze,gold)
      }
    }
  }
  function pavement(t){
    const {x,h,z,i,j,zone}=t,{kind}=zone,{floor,wall}=style[kind]
    put(plane,m.floor,x,h,z,bay,bay,1,floor,0,-PI/2,0,kind==='ferry'?244:kind==='crown'?214:146)
    if(kind==='crown'||kind==='ferry')return
    if(t.id===35&&i>=-46&&i<=-44&&j>=25&&j<=27)return
    const H=top(t),lift=Math.min(.287*H,6.7),spring=H-lift
    const r=i%2?(j%2?PI/2:0):(j%2?PI:-PI/2)
    box(x,h+H+.19,z,bay,.38,bay,m.stone,iron,0,129)
    put(shell,m.stone,x,h+spring,z,1.001,lift,1.001,wall,r,0,0,81)
    put(ribs,m.edge,x,h+spring,z,1,lift,1,pearl,r,0,0,60)
    if(!(i%2||j%2)&&!(t.id===35&&j===24&&i===-44))pillar(t,spring)
    if(i%2&&j%2){
      put(kit.star,m.bronze,x+half,h+H-.48,z-half,.722,.722,.93,gold,0,PI/2,0,42)
      put(tear,m.glow,x+half,h+H-.53,z-half,.113,.349,.113,green,0,0,0,65)
    }
    // Recessed drain covers run down the centre of the wet galleries.
    if((kind==='well'||kind==='silt')&&i===zone.i){
      put(plane,m.tide,x,h+.009,z,.82,bay,1,0x126779,0,-PI/2,0,76)
      put(grate,m.bronze,x+.46,h+.035,z,1,.92,1,iron,PI/2,-PI/2,0,44)
      for(const s of signs)box(x+s*.46,h+.032,z,.1,.061,bay,m.bronze,gold,0,62)
    }else if(i===zone.i||j===zone.j){
      const dir=i===zone.i
      for(const s of signs)box(x+(dir?1.73*s:0),h+.012,z+(dir?0:1.73*s),.064,.021,bay,m.bronze,gold,dir?0:PI/2,64)
    }
  }
  function wallFace(e,t,s){
    const p=face(e,s),H=top(t),{kind}=t.zone
    const n=Math.abs(3*t.i+7*t.j+11*t.id)
    const crown=kind==='crown',royal=crown||kind==='choir',wet=kind==='well'||kind==='silt'
    const lit=royal||(!e.other&&n%3===0),wide=royal||kind==='root'
    const y=H*(crown?.29:.145),rise=.69*H,w=wide?2.46:1.72
    p(cube,m.edge,0,.59,.324,7.61,1.19,.229,iron,90)
    p(cube,m.trim,0,1.18,.417,7.61,.189,.221,pearl,82)
    p(cube,m.edge,0,H*.764,.342,7.61,.514,.45,pearl,110)
    p(kit.clusteredPier,m.edge,-3.41,0,.305,.364,H*.77,.374,pearl,96)
    p(kit.abacus,m.bronze,-3.41,H*.764-.47,.317,.423,.453,.416,gold,51)
    const range=kind==='ferry'?230:crown?193:82
    p(kit.ogive,lit?m.glass:m.plain,0,y,.326,w,rise,.037,lit?pearl:iron,range)
    p(kit.archivolt,m.edge,0,y,.533,w,rise,.27,pearl,range)
    p(kit.giltRib,m.bronze,0,y,.569,w,rise,.05,gold,crown?121:34)
    p(cube,m.edge,0,y-.07,.415,w*2.32,.169,.447,pearl,range)
    if(royal||lit)p(kit.regalLight,m.edge,0,y,.412,w,rise,.093,iron,crown?158:37)
    else if(wet){
      for(const a of [-.84,0,.84])p(cube,m.bronze,a,y+.29*rise,.417,.074,.58*rise,.098,gold,44)
    }else{
      p(kit.escutcheon,m.edge,0,y+.21*rise,.444,1.05,2.41,.153,pearl,51)
      p(kit.crownMark,m.bronze,0,y+.21*rise+.91,.49,.624,.85,.079,gold,46)
    }
    if(crown){
      p(kit.ogive,m.plain,0,1.48,.348,2.77,11,.06,iron,121)
      p(kit.archivolt,m.edge,0,1.48,.561,2.77,11,.282,pearl,121)
      p(kit.pennon,m.plain,0,2.51,.623,1.63,7,.94,0x6c223e,132)
      p(kit.crownMark,m.bronze,0,5.7,.751,1.04,1.43,.11,gold,118)
    }
    if(n%3===0||crown){
      p(cube,m.bronze,-3.41,2.14,.655,.17,.159,.684,gold,55)
      lamp(e.x+s*(.923*e.nx-3.41*e.nz),e.h+2.749,e.z+s*(.923*e.nz+3.41*e.nx),e.angle)
    }
  }

  function railing(e){
    const p=face(e)
    e.open='crypt'
    p(cube,m.edge,0,-.29,0,7.61,.84,.59,iron,156)
    p(cube,m.edge,0,1.004,0,7.61,.169,.291,pearl,143)
    p(cube,m.bronze,0,1.104,0,7.62,.047,.243,gold,94)
    p(grate,m.bronze,0,0,0,1,1,1,gold,71)
    for(const s of signs){
      p(kit.clusteredPier,m.edge,s*3.67,0,0,.158,1.16,.157,pearl)
      p(kit.pinnacle,m.bronze,s*3.67,1.15,0,.15,.387,.15,gold,45)
      p(kit.escutcheon,m.bronze,0,.139,.147*s,.52,.82,.198,gold,65,s<0?PI:0)
      p(tear,m.glow,0,.56,.182*s,.138,.228,.083,green,81)
    }
  }
  // Openings cut into the well drum only at real galleries. The same
  // falling streams are visible from the coping, the bridge and the sump.
  const shaft=(i,j)=>i>=14&&i<=17&&j>=10&&j<=15
  function cistern(){
    const x=(east+15.5)*bay,z=-(north+12.5)*bay,y=-34*rise-2.24,roof=-18*rise+18
    box(x,roof+.45,z,4*bay,.96,6*bay,m.stone,iron,0,176)
    put(plane,m.tide,x,y,z,4*bay,6*bay,1,0x107e90,0,-PI/2,0,163)
    for(const s of signs)for(const d of signs){
      const a=x+s*12.9,b=z+d*20.5
      put(kit.clusteredPier,m.edge,a,y,b,1.45,roof-y,1.45,pearl,0,0,0,169)
      for(const k of [18,26,34]){
        put(kit.abacus,m.edge,a,-k*rise-1.08,b,1.95,1.76,1.95,iron,0,0,0,152)
        put(drum,m.bronze,a,-k*rise+.134,b,2.01,.24,2.01,gold,0,0,0,151)
      }
    }
    for(const [nx,nz] of [[1,0],[0,1],[-1,0],[0,-1]]){
      for(let u=nx?-2.5:-1.5;u<=(nx?2.5:1.5);u++){
        const i=15.5-2.5*nx+u*nz,j=12.5+3.5*nz+u*nx
        const p=face({x:(east+i)*bay+half*nx,h:0,z:-(north+j)*bay+half*nz,angle:Math.atan2(nx,nz)})
        let bottom=y-.5
        for(const k of [34,26,18]){
          const t=stacks.get(i+j*256)?.find(t=>t.b===k&&!t.step)
          if(!t)continue
          p(cube,m.stone,0,(t.h+bottom)/2,0,7.63,t.h-bottom,.56,style.well.wall,164)
          p(cube,m.trim,0,t.h-.96,.339,7.64,.62,.464,pearl,150)
          const H=Math.min(t.id===98&&i>=15&&i<=16?16:11,top(t)-1)
          p(kit.spandrel,m.stone,0,t.h,.358,3.17,H,.72,style.well.wall,127)
          p(kit.archivolt,m.edge,0,t.h,.551,3.11,H,1.11,pearl,128)
          p(kit.giltRib,m.bronze,0,t.h,.598,3.11,H,.06,gold,75)
          bottom=t.h+H*1.064
        }
        p(cube,m.stone,0,(roof+bottom)/2,0,7.63,roof-bottom+.15,.56,style.well.wall,170)
      }
    }
    const halo=new T.TorusGeometry(1,.031,5,32)
    for(const k of [18,26,34]){
      const h=-k*rise+4
      put(halo,m.bronze,x,h,z,6,6,8,gold,0,PI/2,0,127)
      put(halo,m.glow,x,h+.4,z,6,6,2,green,0,PI/2,0,126)
      for(const d of signs){
        box(x,h,z+d*14.47,.554,.654,17.15,m.bronze,gold,0,144)
        put(kit.pinnacle,m.bronze,x,h,z+d*6,.78,3.17,.78,gold,0,0,0,103)
      }
    }
    for(let n=0;n<8;n++){
      const a=n*PI/4,u=x+6*sin(a),v=z+6*cos(a)
      put(drum,m.tide,u,(roof+y)*.5,v,.31,roof-y,.31,0x4e9aad,a,0,0,149)
      put(halo,m.tide,u,y+.044,v,1.41,1.41,1.24,pearl,a,PI/2,0,71)
    }
    put(drum,m.bronze,x,roof-20,z,.19,40,.19,gold,0,0,0,131)
    put(kit.lampBell,m.bronze,x,roof-41,z,10.6,11,10.6,gold,0,0,0,135)
    put(kit.wineDrop,m.glow,x,roof-57,z,2.7,16,2.7,green,0,0,0,135)
  }

  function wall(e){
    const {cell:t,other:q,nx,nz}=e
    if(t.step)return
    if(!q&&(shaft(t.i+nx,t.j-nz)||t.zone.kind==='ferry'&&t.j===-27&&nz===1&&t.i>=-7&&t.i<=10)){
      railing(e)
      return
    }
    const H=Math.max(top(t),top(q))+.36
    const p=face(e)
    p(cube,m.stone,0,H/2-.094,0,7.612,H+.188,.57,style[t.zone.kind].wall,H>27||t.id===64||q?.id===64?285:151)
    wallFace(e,t,-1)
    if(q)wallFace(e,q,1)
  }

  function portal(e){
    const {cell:t,other:q,x,z,h,nx,nz}=e,p=face(e)
    const H=Math.max(top(t),top(q))+.4,stone=style[t.zone.kind].wall
    const peak=Math.min(H*.79,10.6)
    const lintel=e.gate||e.port?11.98:e.stair?7.26:peak*1.062
    if(H>lintel)p(cube,m.stone,0,(H+lintel)/2,0,7.635,H-lintel,.65,stone,214)
    if(e.gate||e.port)return
    if(e.stair){
      p(cube,m.trim,0,7.28,0,7.64,.416,.94,pearl,97)
      p(kit.archivolt,m.edge,0,0,.472,3.57,7.37,.946,pearl,115)
      return
    }
    p(kit.spandrel,m.stone,0,0,.356,3.17,peak,.712,stone,167)
    p(kit.archivolt,m.edge,0,0,.56,2.71,peak,1.12,pearl,138)
    for(const s of signs){
      p(kit.clusteredPier,m.edge,s*3.16,0,0,.622,.54*peak,.644,pearl,124)
      p(kit.abacus,m.edge,s*3.16,0,0,.656,.722,.659,iron,64)
      p(kit.abacus,m.bronze,s*3.16,.48*peak,0,.659,.418,.658,gold,62)
      p(kit.giltRib,m.bronze,0,0,.59*s,2.71,peak,.054,gold,66,s<0?PI:0)
      for(const f of signs){
        const a=x+3.16*s*nz+f*.855*nx,b=z-3.16*s*nx+f*.855*nz
        p(cube,m.bronze,s*3.16,2.214,f*.673,.141,.12,.426,gold,53)
        lamp(a,h+2.76,b,e.angle)
        lanterns.push(V(a,h+2.16,b))
      }
    }
  }
  // The soffit runs parallel to the flight. Separately close the upper
  // and lower landings, including stairs with no room change at the sill.
  function stair(t){
    const {step:s,x,h,z}=t,r=s.angle
    const slope=Math.atan2(s.h-s.base,s.length)
    const stone=style[t.zone.kind].wall
    put(cube,m.stone,x,h+7.56,z,7.67,.625,bay/cos(slope)+.13,stone,r,-slope,0,108)
    for(const d of signs){
      const a=x+half*d*s.dz,b=z-half*d*s.dx
      box(a,h+3.49,b,.512,12.64,7.611,m.stone,stone,r,104)
      put(cube,m.edge,a,h+5.98,b,.91,.52,bay/cos(slope)+.038,pearl,r,-slope,0,71)
      put(cube,m.bronze,a,h+5.69,b,.96,.09,bay/cos(slope)+.038,gold,r,-slope,0,46)
    }
    if((t.i+t.j)%2===0){
      put(kit.archivolt,m.edge,x+.561*s.dx,h,z+.561*s.dz,3.56,7.3,1.09,pearl,r,0,0,71)
      lamp(x+3.315*s.dz,h+2.92,z-3.315*s.dx,r)
    }
    for(const {to:q} of t.links)if(!q.step&&q.id===t.id){
      portal({cell:q,x:(x+q.x)/2,h:q.h,z:(z+q.z)/2,angle:r,stair:s})
    }
  }
  for(const t of layout.tiles.values())if(t.step)stair(t)
  else pavement(t)
  for(const e of layout.walls)if(e.port)portal(e)
  else wall(e)
  for(const e of layout.arches)portal(e)
  cistern()
  lightwell()
}
