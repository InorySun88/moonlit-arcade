import * as T from './vendor/three.js'
import {PI,V,grid,join,cos,sin} from './geometry.js'
import {rise} from './tower.js'
import {orders,dyes,channels,pools} from './crypt-offerings.js'
import {east,north} from './crypt-plan.js'

const bay=7.6,half=3.8,signs=[-1,1]
const iron=0x38374a,gold=0xe7b571,pearl=0xd4dded,green=new T.Color(.21,2.66,1.58)
const flame=new T.Color(4.82,1.55,.27),ice=new T.Color(.24,1.59,2.53)
const style={
  crown:{height:48,wall:0x74778a,floor:0x969fb0},
  ferry:{height:28,wall:0x626477,floor:0x869eac},
  burial:{height:14,wall:0xa295ab,floor:0xc3b8c7},
  hoist:{height:19,wall:0xb3937c,floor:0xb7aeae},
  choir:{height:23,wall:0x9295a8,floor:0xbec5ce},
  well:{height:17,wall:0x657d90,floor:0x9eb4be},
  root:{height:26,wall:0x94848c,floor:0xb0a1a3},
  silt:{height:12,wall:0x829a9f,floor:0x98b1bb}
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

export function buildVault({layout,kit,m,cube,plane,drum,ring,put,box,lanterns}){
  const {shell,ribs}=groin()
  const tear=new T.OctahedronGeometry()
  const inlay=join([0,1,2,3].flatMap(i=>[
    plane.clone().scale(5.298,.062,1).rotateZ(-PI/4).translate(1.9,1.9,0).rotateZ(i*PI/2),
    plane.clone().scale(.349,.342,1).rotateZ(PI/4).translate(3.619,0,0).rotateZ(i*PI/2)
  ]))
  const grate=join(Array.from({length:13},(_,j)=>new T.BoxGeometry(.055,1,.068).translate((j-6)*.56,.5,0)))
  const shoal=grid(34,2,(u,v)=>{
    const a=2*PI*u,r=v*(.855+.083*cos(3*a)+.079*sin(7*a)+.054*cos(11*a))
    return [r*cos(a),0,r*sin(a)]
  },true)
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
  function lamp(x,y,z,r,tint=green){
    put(tear,m.glow,x,y,z,.249,.575,.249,tint,r,0,0,89)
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
      put(kit.clusteredPier,m.edge,a,h,b,1.55,5.68,1.55,0xa292a3,0,0,0,113)
      for(const y of [1.161,4.869])put(drum,m.bronze,a,h+y,b,1.579,.112,1.579,gold,0,0,0,62)
      for(const s of signs){
        put(kit.giltRib,m.bronze,a+s*1.558,h+1.223,b,.529,3.619,.233,gold,s*PI/2,0,0,53)
        put(kit.star,m.bronze,a+s*1.597,h+3.052,b,.346,.781,.171,gold,s*PI/2,0,0,53)
      }
      put(kit.abacus,m.bronze,a,h+5.31,b,w,.44,w,gold,PI/8,0,0,74)
    }
    const side=(t.i+t.j)%4?1:-1
    box(a,h+2.38,b+side*w,.16,.14,.8,m.bronze,gold,0,46)
    lamp(a,h+2.98,b+side*(w+.19),0,side<0?green:flame)
    if(side>0){
      lanterns.push(V(a,h+2.83,b+side*(w+.61)))
      put(kit.pennon,m.plain,a,h+3.82,b+w*.83,.68,3.629,.464,dyes[t.zone.kind],0,0,0,68)
      put(kit.star,m.bronze,a,h+5.72,b+w*.87,.368,.687,.44,gold,0,0,0,54)
      box(a,h+7.43,b+w*.84,1.553,.119,.148,m.bronze,gold,0,52)
    }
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
  // Each suspension starts on a clear aisle tile, never over a display.
  // Chains finish inside the local groin, even under an overlapping stair.
  function pendant(t,H){
    const {x,h,z,zone:{kind}}=t
    const y=h+Math.min(H*.49,kind==='choir'?8.2:6.64)
    const stem=H+h-y
    const art=orders[t.id][t.i===t.zone.i?t.j>t.zone.j?0:2:t.i>t.zone.i?1:3]
    const wheel=['book','banner','pipes','urn','lamp'].includes(art),works=['gear','chain','spear','oar'].includes(art)
    const tint=wheel||works?flame:kind==='well'?ice:green
    put(drum,m.bronze,x,y+stem*.5,z,.173,stem,.173,gold,0,0,0,81)
    if(wheel){
      for(const r of [1.37,1.7])put(ring,m.bronze,x,y,z,r,r,2.21,gold,0,PI/2,0,75)
      for(let i=0;i<8;i++){
        const a=i*PI/4,u=x+1.53*sin(a),v=z+1.53*cos(a)
        put(drum,m.plain,u,y+.26,v,.098,.612,.098,pearl,0,0,0,47)
        put(tear,m.glow,u,y+.71,v,.119,.265,.119,flame,0,0,0,77)
        if(i%2)continue
        box(u,y,v,.14,.139,.674,m.bronze,gold,a,61)
        put(cube,m.bronze,x+.747*sin(a),y+1.12,z+.747*cos(a),.09,2.764,.079,gold,a,-.597,0,63)
      }
    }else if(works){
      put(kit.ratchet,m.bronze,x,y+.98,z,3.144,3.144,3.255,gold,t.i%2?0:PI/2,0,0,43)
      for(const s of signs)box(x,y+.98,z+s*.244,2.711,.151,.106,m.bronze,gold,0,51)
    }else{
      put(ring,m.bronze,x,y-.26,z,1.157,1.38,1.02,gold,t.i%2?0:PI/2,0,0,69)
      put(kit.pinnacle,m.bronze,x,y+.51,z,.422,1.42,.426,gold,0,0,0,65)
      const r=t.i%2?0:PI/2
      for(const s of signs)put(kit.star,m.bronze,x+cos(r)*s*1.11,y-.26,z-sin(r)*s*1.11,.212,.397,.32,gold,r,0,0,42)
    }
    put(kit.lampBell,m.bronze,x,y+.056,z,2.104,2.119,2.16,gold,0,0,0,62)
    put(kit.garnet,m.glow,x,y-1.296,z,.411,1.437,.481,tint,0,0,0,74)
    lanterns.push(V(x,y-1.28,z))
  }
  function pavement(t){
    const {x,h,z,i,j,zone}=t,{kind}=zone,{floor,wall}=style[kind]
    const near=Math.max(Math.abs(i-zone.i),Math.abs(j-zone.j))
    const tidal=[80,81,82,89,93,100,101].includes(t.id)
    put(plane,m.floor,x,h,z,bay,bay,1,floor,0,-PI/2,0,kind==='ferry'?244:kind==='crown'?214:146)
    if(tidal&&sin(1.13*i+j*2.133)>.49){
      // Drift follows the current across tile boundaries but stays inside
      // the chamber at banks, flight landings and the rims of the well.
      const bank=[1,-1,256,-256,257,-257,255,-255].some(d=>!stacks.get(key(t)+d)?.some(c=>c.id===t.id&&!c.step))
      const length=bank?3.34:t.id===100?9.6:6.97
      put(shoal,m.floor,x,h+.002,z,length,1,length*(.48+.113*sin(i*9)),t.id===100?0xffdbac:0xafa798,.52+.282*cos(j+i),0,0,77)
    }
    const basin=pools[t.id]?.some(([a,b,w,d])=>Math.abs(zone.i+a-i)*bay<w+half&&Math.abs(zone.j+b-j)*bay<d+half)
    if(!tidal&&!basin&&i!==zone.i&&j!==zone.j&&(near<4||i%2===j%2))
      put(inlay,m.bronze,x,h+.005,z,1,1,1,0x957657,0,-PI/2,0,53)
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
    if(![30,35,68,98].includes(t.id)&&H>10.5&&(
      i===zone.i&&Math.abs(j-zone.j)===2||j===zone.j&&Math.abs(i-zone.i)===3
    ))pendant(t,H)
    // Recessed drain covers run down the centre of the wet galleries.
    if(channels.has(t.id)&&i===zone.i){
      put(plane,m.tide,x,h+.009,z,.82,bay,1,0x126779,0,-PI/2,0,76)
      put(grate,m.bronze,x+.46,h+.035,z,1,.92,1,iron,PI/2,-PI/2,0,44)
      for(const s of signs)box(x+s*.46,h+.032,z,.1,.061,bay,m.bronze,gold,0,62)
    }else if(i===zone.i||j===zone.j){
      const dir=i===zone.i
      for(const s of signs)box(x+(dir?1.73*s:0),h+.012,z+(dir?0:1.73*s),.064,.021,bay,m.bronze,gold,dir?0:PI/2,64)
    }
  }
  function wallFace(e,t,s,fitted){
    const p=face(e,s),H=top(t),{kind}=t.zone
    const n=Math.abs(5*t.i+7*t.j+11*t.id)
    const dir=e.z<t.z?0:e.x>t.x?1:e.z>t.z?2:3
    const motif=orders[t.id][dir]
    const crown=kind==='crown',choir=kind==='choir',wet=kind==='well'||kind==='silt'
    const lit=crown||choir&&fitted||(!e.other||choir)&&n%3===0,wide=crown||choir||kind==='root'
    const y=H*(crown?.29:.145),rise=.69*H,w=wide?2.46:1.72
    p(cube,m.plain,0,.59,.324,7.61,1.19,.229,iron,90)
    p(cube,m.bronze,0,.217,.449,7.61,.066,.067,gold,57)
    p(cube,m.trim,0,1.18,.417,7.61,.189,.221,pearl,82)
    p(cube,m.edge,0,H*.764,.342,7.61,.514,.45,pearl,110)
    p(kit.clusteredPier,m.edge,-3.41,0,.305,.364,H*.77,.374,pearl,96)
    p(kit.abacus,m.bronze,-3.41,H*.764-.47,.317,.423,.453,.416,gold,51)
    const range=kind==='ferry'?230:crown?193:82
    p(kit.ogive,lit?m.glass:m.plain,0,y,.326,w,rise,.037,lit?pearl:iron,range)
    p(kit.archivolt,m.edge,0,y,.533,w,rise,.27,pearl,range)
    p(kit.giltRib,m.bronze,0,y,.569,w,rise,.05,gold,crown?121:34)
    p(cube,m.edge,0,y-.07,.415,w*2.32,.169,.447,pearl,range)
    if(lit)p(kit.regalLight,m.edge,0,y,.412,w,rise,.093,iron,crown?158:48)
    else if(choir&&!fitted&&n%3===2){
      // The high choir has ranks of stopped pipes between the rose windows.
      // All seven feet rest on the same wind chest above the wall sill.
      p(cube,m.edge,0,y+.39,.593,4.62,.82,.579,iron,75)
      for(const v of [.08,.79,2.19])p(cube,m.bronze,0,y+v,.849,4.69,.134,.132,gold,71)
      for(let i=-3;i<=3;i++){
        const h=rise*(.763-.104*Math.abs(i)),a=i*.614
        p(drum,m.plain,a,y+.78+h*.5,.57,.237,h,.24,pearl,77)
        p(drum,m.bronze,a,y+.729+h,.57,.266,.218,.269,gold,61)
        p(cube,m.plain,a,y+1.766,.794,.278,.238,.057,iron,42)
      }
      p(kit.crownMark,m.bronze,0,y+.11,.913,.769,.543,.112,gold,58)
    }
    else if(!fitted&&n%3===1){
      const emblem=motif==='seal'||motif==='gear'?kit.sun:motif==='lamp'||motif==='urn'?kit.moon:kit.star
      const len=Math.min(choir?11.27:7.37,rise*.67),width=choir?1.78:1.24
      p(kit.pennon,m.bronze,0,y+.56,.411,width,len,.479,gold,74)
      p(kit.pennon,m.plain,0,y+.78,.462,width-.077,len-.22,.339,choir&&n%2?0x87294e:dyes[kind],74)
      p(emblem,m.bronze,0,y+len*.64,.53,width*.515,width*.619,.51,gold,68)
      p(cube,m.bronze,0,y+len+.566,.518,width*2+.332,.113,.172,gold,52)
      for(const d of signs)p(kit.garnet,m.glow,d*(width+.109),y+len+.47,.516,.091,.266,.12,flame,46)
      if(choir){
        p(kit.dialRim,m.bronze,0,y+len*.64,.551,1.312,1.312,1.19,gold,68)
        p(kit.crownMark,m.bronze,0,y+len*.79,.566,.917,.848,.068,gold,75)
        for(const d of signs)p(kit.star,m.bronze,d*.718,y+len*.36,.573,.273,.497,.316,gold,54)
      }
    }else if(wet&&!fitted){
      for(let i=-2;i<=2;i++){
        const H=rise*(.764-.084*Math.abs(i))
        p(cube,m.bronze,.613*i,y+.5*H,.445,.079,H,.143,gold,56)
        p(kit.grilleSpike,m.bronze,.613*i,y+H,.445,1.124,.946,1.14,gold,48)
      }
      p(cube,m.bronze,0,y+.257*rise,.498,3.404,.128,.152,gold,51)
      p(kit.escutcheon,m.plain,0,y+.257*rise-1.11,.573,.847,1.932,.045,dyes[kind],48)
      p(motif==='fish'||motif==='oar'?kit.moon:kit.star,m.bronze,0,y+.257*rise,.617,.549,.557,.438,gold,49)
    }else if(!fitted){
      p(kit.escutcheon,m.bronze,0,y+.21*rise,.444,1.05,2.41,.085,gold,59)
      p(kit.escutcheon,m.plain,0,y+.21*rise+.13,.486,.959,2.169,.054,dyes[kind],59)
      p(kit.crownMark,m.bronze,0,y+.21*rise+.91,.533,.624,.85,.079,gold,55)
      p(kit.garnet,m.glow,0,y+.21*rise+.422,.569,.118,.432,.094,green,51)
    }
    if(crown&&!fitted){
      p(kit.ogive,m.plain,0,1.48,.348,2.77,11,.06,iron,121)
      p(kit.archivolt,m.edge,0,1.48,.561,2.77,11,.282,pearl,121)
      p(kit.giltRib,m.bronze,0,1.48,.593,2.79,11,.12,gold,101)
      p(kit.pennon,m.bronze,0,2.28,.617,1.72,7.29,.94,gold,132)
      p(kit.pennon,m.plain,0,2.51,.679,1.63,7,.94,n%2?0x952440:0x243a65,132)
      p(cube,m.bronze,0,9.52,.714,3.94,.14,.18,gold,108)
      if(n%2)p(kit.crownMark,m.bronze,0,5.7,.787,1.04,1.43,.11,gold,118)
      else p(kit.moon,m.bronze,0,6.17,.781,.928,.939,.67,gold,109)
      for(const d of signs)p(kit.star,m.bronze,d*.731,4.66,.799,.211,.344,.46,gold,76)
    }
    if(n%4===1&&!crown&&!fitted){
      for(const d of signs){
        p(kit.urn,m.bronze,d*2.647,1.269,.554,1.207,1.384,1.162,gold,32)
        p(tear,m.glow,d*2.647,2.286,.554,.159,.394,.166,flame,55)
      }
    }
    if(n%3===0||crown){
      p(cube,m.bronze,-3.41,2.14,.655,.17,.159,.684,gold,55)
      lamp(e.x+s*(.923*e.nx-3.41*e.nz),e.h+2.749,e.z+s*(.923*e.nz+3.41*e.nx),e.angle,n%2?green:flame)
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
  // Wait until the real posts, levers, furniture and both faces of every
  // cabinet have been located. A fitted bay needs no overlapping wall urns.
  return fitted=>{
    for(const e of layout.walls){
      if(e.port||e.open||e.cell.step)continue
      const occupied=fitted.get(e)
      wallFace(e,e.cell,-1,occupied?.has(e.cell))
      if(e.other)wallFace(e,e.other,1,occupied?.has(e.other))
    }
  }
}
