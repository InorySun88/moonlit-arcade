import {displays,floors} from './tides-displays.js'
import * as T from './vendor/three.js'
import {PI,cos,sin,tube,grid,join,V} from './geometry.js'
import {front} from './outer-gate.js'

const gold=0xf6b457,bronze=0xb46034,jade=0x208581,iron=0x273043,oak=0x8f452a,
  ivory=0xffdfa0,slate=0x485571,silver=0xb7c8df,ink=0x121529,wine=0xac1731
const fire=new T.Color(4,1.39,.28),water=new T.Color(.16,2.5,1.92),violet=new T.Color(1.7,.56,3)
const both=[-1,1]
const livery={wheel:wine,sluice:0x9b2033,ferry:0x78325a,river:0x147579,silt:0xa04522,
  funeral:0x6f214a,vesper:0x432872,drain:0x145c70,canal:0x2655a3}

// Local +Z faces the aisle. Exhibits stand at four-bay intersections.
export function workshops({layout,kit:k,m,put,cube,plane,drum,cap,ring,disc,lanterns,candles,chandelier},height){
  const metal=m.bronze
  const gem=new T.OctahedronGeometry()
  const orb=new T.SphereGeometry(1,12,8)
  const hoop=new T.TorusGeometry(1,.071,6,28)
  const spectrum=new T.TorusGeometry(1,.044,5,24,PI)
  const arc=new T.TorusGeometry(1,.105,6,24,4.49)
  const sextant=arc.clone().rotateZ(2.44)
  const bolt=tube([[.26,2,0],[-.14,1.14,0],[.21,1.14,0],[-.16,0,0]],.041,4,10)
  const eddy=tube(Array.from({length:10},(_,j)=>{
    const a=j*.38,w=1.21-j*.104
    return [w*sin(a),j*.14,w*cos(a)]
  }),.09,6,16)
  const skirt=grid(40,6,(u,v)=>{
    const a=2*PI*u,w=(1-v*.66)*(.97+.086*cos(12*a))
    return [w*sin(a),v,w*cos(a)]
  },true)
  const ribbon=tube(Array.from({length:16},(_,i)=>[sin(i*.49),i/15,cos(i*.49)]),.089,4,16)
  const page=grid(7,3,(u,v)=>[u-.5,v-.5,.5*sin(PI*u)+.18*v])
  const fang=tube([[0,0,0],[.61,.23,0],[.99,1,0],[.91,1.79,0],[.48,2.3,0]],.105)
  const hook=tube([[0,0,0],[-.06,-.46,0],[-.53,-.87,0],[-.44,-1.24,0],[-.05,-1.42,0],[.29,-1.31,0],[.42,-.97,0]],.124,7,21)
  const horn=new T.LatheGeometry([[.138,0],[.144,.27],[.23,.61],[.441,.941],[.82,1.13],[1,1.19],[1,1.25],[.81,1.18],[.39,.984],[.181,.63],[.094,.25]].map(a=>new T.Vector2(...a)),20)
  const bell=new T.LatheGeometry([[.86,0],[.98,.08],[.99,.16],[.76,.33],[.64,.64],[.54,1.27],[.38,1.46],[0,1.56]].map(a=>new T.Vector2(...a)),20)
  const silk=grid(15,4,(u,v)=>[u-.5,v-.16*(1-v)*(1-Math.abs(2*u-1)),.06*sin(6*PI*u+v)])
  const sail=grid(9,9,(u,v)=>[(u-.5)*(1-.46*v),v,.41*sin(PI*v)+.05*sin(u*PI*8)])
  const hull=grid(22,8,(u,v)=>[1.87*(2*u-1),.62*(2*u-1)**4+.78*(2*v-1)**2,(2*v-1)*.91*sin(PI*u)],false,true)
  const gunwale=tube(Array.from({length:17},(_,i)=>[1.87*(i/8-1),.62*(i/8-1)**4+.78,.91*sin(PI*i/16)]),.065)
  const elbow=tube([[0,0,0],[0,.84,0],[.14,1.16,0],[.49,1.4,0],[1.23,1.4,0]],.281,9)
  const stream=grid(6,9,(u,v)=>[(u-.5)*(1+.29*v),-v*v,v+.061*sin(u*11+v*3)])
  const fin=grid(12,5,(u,v)=>[u,.82*u+(v-.51)*sin(PI*u)**.73*.87,.13*sin(v*PI)+.17*u*u])
  const finEdge=tube(Array.from({length:11},(_,i)=>[i*.1,.082*i+.49*sin(i*.1*PI)**.73*.87,.0017*i*i]),.037)
  // A tapering caudal peduncle, a paired horizontal fluke and a pleated throat
  // are shared by the specimen on the bridge and the breaching mist whale.
  const flank=(a,b)=>grid(18,22,(u,t)=>{
    const r=.733*Math.sqrt(1-(1-t)**14)*(1-.89*t*t),v=a+u*(b-a)
    return [-1.77+3*t,.13+.37*t**4+r*cos(v),r*.853*sin(v)]
  })
  const back=join([flank(-1.91,1.91),...both.flatMap(s=>[
    grid(13,5,(u,v)=>[1.14+.417*u+.57*(v-.28)*sin(PI*u),.42+.23*u*u+.063*sin(v*PI),1.09*s*u]),
    grid(13,5,(u,v)=>[-.51+1.13*u+.58*(v-.5)*sin(PI*u),-.074-.63*u+.096*sin(v*PI),(.39+.87*u)*s])
  ])])
  const throat=flank(1.91,2*PI-1.91)
  const pupils=join(both.map(s=>orb.clone().scale(.09,.09,.09).translate(-.983,.116,.611*s)))
  const creases=join(both.flatMap(s=>[
    tube([[-1.73,.011,0],[-1.55,-.049,s*.46],[-1.08,-.101,.57*s],[-.69,-.02,.55*s]],.029,5),
    ...[.36,.66,.94].map(q=>tube([[-1.54,-.317,.289*q*s],[-1.18,-.564+.28*q*q,.46*q*s],[-.43,-.489+.19*q*q,.43*q*s]],.017,4,7))
  ]))
  const stem=new T.CylinderGeometry(.31,.78,1,12).translate(0,.5,0)
  const trunk=tube([[-1.53,.46,.11],[-.63,.72,0],[.7,.8,-.32],[1.57,.64,.12]],.46,9)
  const rose=join(Array.from({length:8},(_,i)=>{
    const g=new T.ConeGeometry(.27,i%2?1.19:1.85,4)
    return g.translate(0,i%2?.73:1.06,0).rotateZ(i*PI/4).scale(1,1,.03)
  }))
  const web=join([-1,1].flatMap(side=>Array.from({length:17},(_,i)=>{
    const a=(i-8)*.31
    const lo=Math.max(-1.42,a-1.41),hi=Math.min(1.42,a+1.41)
    return tube(Array.from({length:5},(_,j)=>{
      const u=lo+(hi-lo)*j/4,v=side*(u-a)
      return [u,v,.36*(1-(u/1.42)**2)*(1-(v/1.41)**2)]
    }),.024,4,5)
  })))
  const bars=join(Array.from({length:13},(_,i)=>cube.clone().scale(.05,2.8,.045).translate((i-6)*.25,0,0)))
  const ticks=join(Array.from({length:32},(_,i)=>cube.clone().scale(.034,i%4?.12:.26,.045).translate(0,1.52,0).rotateZ(i*PI/16)))
  const chain=join(Array.from({length:9},(_,i)=>new T.TorusGeometry(.1,.024,4,8).scale(.74,1.43,1).rotateY(i%2?1.28:0).translate(0,.23*i,0)))
  // Each run follows a chain of bay corners. The middle of every span is a
  // walkable crossing. Keep the raised finish below the 41 mm furniture base.
  const bridge=join(Array.from({length:11},(_,i)=>cube.clone().scale(.142,.012,1).translate(i*.238-1.19,0,0)))
  const boards=join(Array.from({length:8},(_,i)=>cube.clone().scale(.113,.011,1).translate(i*.125-.4375,0,0)))
  const pins=join(both.flatMap(s=>Array.from({length:8},(_,i)=>drum.clone().scale(.016,.009,.016).translate(i*.125-.4375,0,.415*s))))
  const surfaces={
    W:[m.tide,0x1a8072,2.27],I:[m.edge,0x72d4e4,2.19],V:[m.carpet,new T.Color(3.26,2.61,4.69),2.2],
    M:[m.edge,0x393956,1.96],T:[m.plain,0x361810,2.14]
  }
  function courses({id,center:t,kind}){
    const middle=kind==='river'?-23:kind==='ferry'||kind==='wheel'?0:Infinity
    const under=new Map()
    for(const run of floors[id].split(' | ')){
      const [style,...path]=run.split(' ')
      const [surface,tint,width]=surfaces[style]
      const narrow=path.some((u,i)=>i%2===0&&Math.abs(t.i-middle+u/2)<1)
      const w=narrow?1.51:width,span=7.6-2*w
      const rim=style==='I'?silver:style==='M'?bronze:gold
      const fabric=style==='V'
      const cells=new Map()
      function node(u,v){
        const key=u+','+v
        if(!cells.has(key)){
          cells.set(key,{x:t.x+u*3.8,z:t.z-v*3.8,open:new Set()})
          under.set(key,style)
        }
        return cells.get(key)
      }
      function pave(p,length,link){
        p(plane,surface,0,.012,0,length,2*w,1,tint,0,-PI/2,0,77)
        if(style==='T'){
          p(boards,m.plain,0,.018,0,length,1,2*w,0x895337,0,0,0,58)
          p(pins,metal,0,.027,0,length,1,2*w,gold,0,0,0,31)
          for(const s of both)p(cube,metal,0,.026,s*(w-.38),length,.009,.086,bronze,0,0,0,51)
        }
        if(style==='M')for(const s of both){
          p(cube,metal,0,.019,s*.97,length,.014,.273,bronze,0,0,0,56)
          p(cube,metal,0,.026,s*.97,length,.009,.076,gold,0,0,0,49)
        }
        if(link){
          if(style==='W'){
            p(bridge,metal,0,.019,0,1,1,2*w,iron,0,0,0,58)
            for(const s of both)p(cube,metal,1.29*s,.024,0,.086,.016,2*w,gold,0,0,0,54)
          }else if(fabric||style==='I'){
            p(fabric?k.moon:k.star,metal,0,.018,0,.717,.748,.019,rim,0,-PI/2,0,46)
            p(ring,metal,0,.021,0,.96,.96,.085,rim,0,-PI/2,0,49)
          }else if(style==='M'){
            p(k.ratchet,metal,0,.026,0,1.59,1.59,.069,gold,0,-PI/2,0,41)
          }
        }
      }
      function rail(p,a,x,z,length){
        p(cube,metal,x,.023,z,length,.017,.108,rim,a,0,0,66)
        p(cube,metal,x-.16*sin(a),.022,z-.16*cos(a),length,.013,.042,bronze,a,0,0,48)
      }
      let u=+path[0],v=+path[1]
      for(let j=2;j<path.length;j+=2){
        const dx=Math.sign(path[j]-u)*2,dy=Math.sign(path[j+1]-v)*2
        const side=dx?(dx>0?1:3):(dy>0?0:2)
        const n=(Math.abs(path[j]-u)+Math.abs(path[j+1]-v))/2
        for(let step=0;step<n;step++){
          const a=node(u,v)
          u+=dx;v+=dy
          const b=node(u,v)
          a.open.add(side);b.open.add((side+2)%4)
          const p=front(put,(a.x+b.x)/2,t.h,(a.z+b.z)/2,dx?0:PI/2)
          pave(p,span,true)
          for(const s of both)rail(p,s>0?0:PI,0,s*w,span)
        }
      }
      for(const {x,z,open} of cells.values()){
        const p=front(put,x,t.h,z)
        pave(p,2*w,false)
        for(let i=0;i<4;i++){
          if(open.has(i))continue
          const a=(2-i)*PI/2
          rail(p,a,w*sin(a),w*cos(a),2*w+.073)
          if(fabric)p(k.star,metal,(w-.456)*sin(a),.023,(w-.456)*cos(a),.19,.269,.043,gold,a,-PI/2,0,41)
        }
      }
    }
    return under
  }
  // Trace the accessible door landings in this room only. The fabric and brass
  // edging remain on the flat tiles. Never bridge a pool or drape a stair.
  function aisle(zone){
    const {center:t,cells,type,kind}=zone
    const parent=new Map([[t,null]]),crossings=new Map()
    for(const [q] of parent)for(const {to} of q.links){
      if(to.zone===zone&&!to.step&&!parent.has(to))parent.set(to,q)
    }
    function arm(a,b){
      if(!crossings.has(a))crossings.set(a,new Set())
      crossings.get(a).add(Math.atan2(b.i-a.i,b.j-a.j))
    }
    for(const q of cells){
      if(!parent.has(q))continue
      const exits=q.links.filter(({to})=>to.step||to.zone!==zone)
      const port=q.sides.find(e=>e.port)
      if(!exits.length&&!port)continue
      for(const {to} of exits)arm(q,to)
      if(port)arm(q,{i:q.i+port.nx,j:q.j-port.nz})
      for(let a=q,b=parent.get(a);b;a=b,b=parent.get(b)){
        arm(a,b)
        arm(b,a)
      }
    }
    const devotional=kind==='funeral'||kind==='vesper'||type==='祭坛'||type==='休息'||type.includes('Boss')
    const shade=devotional?new T.Color(4.2,3.13,6.24):kind==='silt'?new T.Color(1.78,1.37,.86):kind==='canal'?new T.Color(.78,1.43,1.68):kind==='sluice'?new T.Color(1.64,1.21,1.07):new T.Color(.81,1.46,1.24)
    const surface=devotional?m.carpet:m.edge
    for(const [q,directions] of crossings){
      const {x,h,z}=q
      put(plane,surface,x,h+.003,z,2.46,2.46,1,shade,0,-PI/2,0,58)
      for(let j=-1;j<3;j++){
        const a=j*PI/2,s=sin(a),c=cos(a)
        if(!directions.has(a)){
          if(q!==t)put(cube,metal,x+1.17*s,h+.006,z-1.17*c,2.37,.004,.048,bronze,-a,0,0,39)
          continue
        }
        put(plane,surface,x+2.515*s,h+.003,z-2.515*c,2.46,2.57,1,shade,-a,-PI/2,0,58)
        for(const side of both){
          put(cube,metal,x+2.515*s+side*1.17*c,h+.006,z-2.515*c+side*1.17*s,.045,.004,2.57,gold,-a,0,0,46)
          put(cube,metal,x+2.515*s+side*.991*c,h+.006,z-2.515*c+side*.991*s,.019,.004,2.57,bronze,-a,0,0,34)
          put(k.star,metal,x+2.515*s+side*1.08*c,h+.009,z-2.515*c+side*1.08*s,.129,.213,.012,ivory,-a,-PI/2,0,29)
        }
      }
      if(q!==t&&directions.size>2)put(k.star,metal,x,h+.008,z,.48,.48,.048,gold,0,-PI/2,0,42)
    }
  }
  function compass({x,h,z,zone:{type,kind}},accent){
    const p=front(put,x,h+.026,z)
    p(disc,m.seal,0,.009,0,2.33,2.33,1,ivory,0,-PI/2,0,52)
    for(const r of [1.32,2.13,2.29])p(ring,metal,0,.013,0,r,r,.051,gold,0,-PI/2,0,43)
    p(ticks,metal,0,.01,0,1.24,1.24,.062,ivory,0,-PI/2,0,30)
    if(type==='祭坛'||type.includes('Boss')){
      p(k.moon,metal,0,.012,0,1.74,1.74,.027,gold,0,-PI/2,0,40)
      p(k.star,metal,.77,.014,0,.57,.57,.031,ivory,0,-PI/2,0,40)
    }else if(type==='宝箱'){
      p(k.ratchet,metal,0,.012,0,3.81,3.81,.034,bronze,0,-PI/2,0,37)
      p(rose,metal,0,.014,0,.59,.59,.09,gold,0,-PI/2,0,40)
    }else if(kind==='vesper'||kind==='funeral'||type==='休息'){
      for(let j=0;j<8;j++){
        const a=j*PI/4
        p(k.escutcheon,metal,1.65*sin(a),.011,1.65*cos(a),.31,1.19,.004,gold,a,-PI/2,0,36)
      }
    }else p(rose,metal,0,.012,0,1,1,.19,gold,0,-PI/2,0,40)
    p(disc,m.plain,0,.015,0,.43,.43,1,accent,0,-PI/2,0,30)
    p(k.moon,metal,0,.017,0,.36,.36,.019,ivory,0,-PI/2,0,30)
  }
  const wetPieces=new Set(['grotto','pure','twin','spill','cascade','foundation','well','ebb','jet','pool','mist','fall','court','veil','frost','ice','gaugepool','mirror','moonwell','rainbow','krill','tail','fishlight','jelly','breach','aquagate','cage','pearl','maelstrom','thunder','prism','divide','drip','cistern','shards','organ','overflow','split'])
  const prayer=new Set(['moon','moonboat','gown','incense','sunk','resonator','wick','bouquet','canopy','shrine','seal','forgotten','vigil','pall','urn','tomb','padlock','bier','votive','codex','slippers','urntower'])
  // Flush surrounds tie the display to the paving without adding a step.
  function surround(type,x,y,z,r,main,ground){
    const p=front(put,x,y,z,r)
    const wet=wetPieces.has(type),devotional=prayer.has(type)
    if(ground&&!main&&!wet&&!devotional){
      if(ground==='W'){
        p(plane,m.edge,0,.031,0,4.36,3.11,1,0x506779,0,-PI/2,0,51)
        for(const s of both)p(cube,metal,0,.036,s*1.54,4.41,.008,.079,gold,0,0,0,43)
      }
      return
    }
    if(wet||devotional||main){
      const w=main?2.98:2.59
      p(disc,m.seal,0,.031,0,w,w,1,devotional?ivory:silver,0,-PI/2,0,46)
      if(wet)p(disc,m.tide,0,.035,0,w-.281,w-.281,1,0x216b65,0,-PI/2,0,52)
      else if(devotional)p(disc,m.carpet,0,.034,0,w-.151,w-.151,1,new T.Color(2.67,2.39,5.42),0,-PI/2,0,44)
      for(const a of [w-.315,w])p(ring,metal,0,.039,0,a,a,.104,gold,0,-PI/2,0,41)
      if(main){
        p(ticks,metal,0,.041,0,1.811,1.811,.111,ivory,0,-PI/2,0,31)
        for(let i=0;i<8;i++){
          const a=i*PI/4
          p(k.star,metal,2.53*sin(a),.044,2.53*cos(a),.169,.282,.026,gold,a,-PI/2,0,33)
        }
      }
    }else{
      p(plane,m.trim,0,.031,0,5.24,4.19,1,new T.Color(1.78,1.13,.789),0,-PI/2,0,51)
      p(plane,m.edge,0,.034,0,4.61,3.58,1,0x84675a,0,-PI/2,0,47)
      for(const s of both){
        p(cube,metal,0,.037,1.947*s,4.97,.008,.084,gold,0,0,0,37)
        p(cube,metal,s*2.461,.037,0,.081,.008,3.927,gold,0,0,0,37)
        for(const j of both)p(k.star,metal,s*2.448,.043,1.94*j,.212,.215,.026,ivory,0,-PI/2,0,28)
      }
    }
  }
  // Measure each design once in its own frame. A narrow bench must leave
  // more room behind it than a circular font, even after a quarter turn.
  const sizes=new Map(),transform=new T.Matrix4(),angles=new T.Euler(0,0,0,'YXZ'),extent=new T.Box3()
  function model(type,x,y,z,r,accent,lit){
    const place=front(put,x,y,z,r)
    const local=sizes.has(type)?place:(g,mat,a,b,c,w,h,d,tint,rot=0,rx=0,rz=0,range)=>{
      place(g,mat,a,b,c,w,h,d,tint,rot,rx,rz,range)
      transform.makeRotationFromEuler(angles.set(rx,rot,rz)).scale(V(w,h,d)).setPosition(a,b,c)
      sizes.get(type).union(extent.copy(g.boundingBox).applyMatrix4(transform))
    }
    if(local!==place)sizes.set(type,new T.Box3())
    const p=(g,mat,a,b,c,w,h,d,color,rz=0,rx=0,range=42)=>local(g,mat,a,b,c,w,h,d,color,0,rx,rz,range)
    const bar=(a,b,c,w,h,d,color=gold,rz=0,mat=metal)=>p(cube,mat,a,b,c,w,h,d,color,rz)
    const round=(a,b,c,w,h,color,mat=metal)=>p(drum,mat,a,b,c,w,h,w,color)
    const rim=(a,b,c,w,color=gold)=>p(hoop,metal,a,b,c,w,w,.9,color)
    function light(a,b,c,color=fire){
      round(a,b,c,.26,.12,gold)
      p(gem,m.glow,a,b+.44,c,.24,.43,.24,color,0,0,68)
      p(cap,metal,a,b+.96,c,.35,.42,.35,gold)
      for(const s of both)bar(a+.24*s,b+.43,c,.034,.83,.04,bronze)
      lanterns.push(V(x+a*cos(r)+c*sin(r),y+b+.44,z-a*sin(r)+c*cos(r)))
    }
    function rail(a,h,c){
      bar(a,h/2,c,.23,h,.25,oak,0,m.plain)
      for(const b of [.21,h-.24])bar(a,b,c,.31,.17,.33,gold)
      p(cap,metal,a,h+.26,c,.24,.56,.24,gold)
    }
    function drumWheel(a,b,c,w){
      p(drum,metal,a,b,c,w,.61,w,jade,0,PI/2)
      p(k.ratchet,metal,a,b,c+.34,w*2.97,w*2.97,1.67,bronze)
      rim(a,b,c+.48,w)
      for(let i=0;i<4;i++)bar(a,b,c+.5,.093,1.9*w,.11,gold,i*PI/4)
      p(drum,metal,a,b,c+.55,.24,.4,.24,gold,0,PI/2)
      p(gem,m.glow,a,b,c+.8,.134,.134,.13,lit)
    }
    function cetacean(b,tilt,roll){
      for(const [part,surface,tint] of [[back,m.plain,0x4584a6],[throat,m.plain,0xdef6df],[pupils,m.plain,ink],[creases,metal,bronze]])
        p(part,surface,0,b,0,1,1,1,tint,tilt,roll)
    }
    function table(h=1.17){
      for(const s of both)for(const j of both)rail(1.48*s,h-.51,j*.54)
      for(const s of both)bar(s*1.48,h*.43,0,.19,.16,1.26,bronze)
      bar(0,h*.43,0,3.08,.17,.27,bronze)
      bar(0,h-.18,0,3.55,.31,1.6,oak,0,m.plain)
      bar(0,h-.18,.81,3.62,.055,.04)
      for(const s of both)bar(1.52*s,h-.16,0,.12,.34,1.67)
    }
    function shrine(){
      for(const [h,w,c] of [[.12,1.9,slate],[.34,1.71,gold],[.53,1.58,iron]])round(0,h,0,w,.21,c)
    }
    function standard(a,b,c,w,h,color=accent){
      bar(a,b+h,c,w+.24,.09,.13)
      p(silk,m.plain,a,b,c,w,h,1,color)
      p(k.moon,metal,a,b+h*.59,c+.09,w*.31,w*.31,.35,gold)
      for(const s of both)bar(a+s*w*.45,b+h/2,c+.065,.026,h,.025)
    }
    function jars(b,c,n){
      for(let i=0;i<n;i++){
        const a=(i-(n-1)/2)*.51,h=i%2?.013:.017
        p(k.carafe,m.glass,a,b,c,.013,h,.013,i%2?jade:0x774d96)
        round(a,b+41*h,c,.094,.089,gold)
      }
    }
    switch(type){
      case 'thunder':case 'maelstrom':case 'gown':case 'slippers':case 'codex':{
        const blue=type==='thunder'||type==='maelstrom'
        const fabric=type==='gown'?0x19182c:blue?0x08255c:0x54206b
        shrine()
        round(0,.71,0,1.44,.158,fabric,m.plain)
        round(0,1.08,0,.84,.68,bronze)
        round(0,1.42,0,1.27,.18,gold)
        round(0,1.54,0,1.23,.084,blue?jade:fabric,blue?m.tide:m.plain)
        for(const s of both){
          rail(s*1.37,4.91,-.91)
          light(s*1.17,.72,.91,blue?water:violet)
          for(const b of [1.61,3.74,4.62])round(s*1.37,b,-.91,.24,.122,gold)
        }
        p(k.archivolt,metal,0,3.51,-.74,1.38,2.34,.25,gold)
        p(k.ogive,m.plain,0,1.49,-.99,1.36,4.28,.11,fabric)
        if(type==='thunder'){
          for(const s of both){
            p(stream,m.tide,.89*s,4.72,-.68,.51,3.16,.88,0x6bdaef)
            p(bolt,m.glow,s*.86,2.59,-.18,1.34,.803,.88,water)
            p(bolt,m.glow,s*.54,2.97,.16,.77,.76,.81,0xa5d8ff)
            local(hoop,metal,0,2.94,.11,1.52,.78,1.13,gold,0,1.03,s*.59)
          }
          rim(0,4.13,.11,.59)
          p(hoop,metal,0,4.13,.11,.45,.45,.62,gold)
          round(0,2.61,.11,.113,2.08,gold)
          for(const b of [1.89,2.21,3.42])bar(.27,b,.11,.53,.16,.17,ivory)
        }else if(type==='maelstrom'){
          for(let i=0;i<5;i++){
            const a=i*PI*.4
            local(eddy,m.tide,0,1.6,0,1.12,1.27,1.12,0x57d6eb,a)
            local(eddy,metal,0,1.57,0,1.19,1.19,1.19,gold,a)
          }
          round(0,2.97,0,.078,2.83,silver)
          for(let i=-1;i<=1;i++)p(gem,metal,i*.39,4.29-.21*Math.abs(i),0,.119,.81,.12,silver,-i*.23)
          rim(0,4.24,-.41,.89)
          bar(0,3.67,0,.97,.131,.164,gold)
        }else if(type==='gown'){
          round(0,3.06,0,.074,2.91,bronze)
          p(skirt,m.plain,0,1.58,0,.92,1.54,.93,0xe31942)
          p(skirt,metal,0,1.62,0,.93,.11,.94,gold)
          p(k.cuirass,metal,0,3.09,0,.19,.194,.19,0xe82941)
          for(const b of [3.11,3.28])round(0,b,0,.414,.071,gold)
          for(const s of both){
            p(orb,m.plain,s*.48,3.93,0,.27,.26,.29,0xe83153)
            bar(.194*s,3.79,.29,.057,.74,.043,gold,-.416*s)
            bar(.636*s,3.57,0,.226,.81,.321,wine,.218*s,m.plain)
            bar(.736*s,3.17,0,.276,.108,.342,gold,.218*s)
            bar(.53*s,2.34,.49,.046,1.39,.034,gold,s*.381)
            p(k.star,metal,.523*s,3.94,.281,.175,.149,.29,ivory)
          }
          p(gem,m.glow,0,3.84,.35,.109,.171,.11,0xff707a)
          for(let j=0;j<7;j++){
            const a=.6*cos(j*1.98),b=2.24+.39*sin(j*1.98)
            p(orb,m.plain,a,b,.65,.17,.16,.15,0xff7b9a)
            p(k.star,metal,a,b,.83,.12,.14,.09,gold)
          }
          bar(0,4.81,-.76,.11,.13,.56)
          p(k.moon,metal,0,4.81,-.52,.52,.53,.48,gold)
        }else if(type==='slippers'){
          for(const s of both){
            const a=s*.47
            p(orb,m.plain,a,1.97,.18,.38,.289,.91,0xc779ef,0,.21)
            p(orb,metal,a,1.776,.18,.38,.101,.94,gold,0,.21)
            round(a,1.791,-.4,.071,.471,gold)
            p(orb,m.plain,a,2.164,-.16,.238,.137,.44,ink,0,.21)
            p(k.star,metal,a,1.928,1.032,.174,.19,.32,gold)
            for(const j of [0,PI])local(ribbon,m.plain,a,2.04,-.24,.24,1.56,.26,0xbb74d9,j)
            p(bolt,m.glow,s*.79,2.59,-.56,.94,1.21,.78,violet)
          }
          p(k.moon,metal,0,4.39,-.51,.81,.82,.49,gold)
        }else{
          for(const s of both){
            const a=s*.72
            bar(a,2.19,.11,1.61,1.26,.29,oak,s*.16,m.plain)
            bar(a,2.26,.29,1.48,1.17,.16,ivory,s*.16,m.plain)
            for(let i=0;i<6;i++)bar(a,1.93+i*.131,.39,1.12-.084*(i%2),.032,.043,bronze,s*.16)
            for(let j=0;j<5;j++){
              const a=(j+.5)*.238*s,u=1.14*sin(a),b=2.53+1.14*cos(a)
              p(page,m.plain,u,b,-.22+j*.052,.486,2.29,.19,j%2?0xe6ba69:ivory,-a)
              p(gem,metal,u*1.77,2.53+2.04*cos(a),.05,.073,.19,.059,gold,-a)
            }
          }
          for(const s of both){
            p(k.star,metal,1.3*s,2.68,.399,.117,.127,.29,gold)
            p(k.moon,metal,.51*s,2.29,.413,.187,.19,.37,wine)
          }
          bar(0,2.22,.43,.089,1.43,.053,wine)
          bar(0,4.99,-.69,.12,.1,.76)
          p(k.star,metal,0,4.99,-.3,.38,.48,.33,gold)
        }
        break
      }

      case 'bouquet':{
        shrine()
        for(const [a,b,c,w] of [[0,3.92,-.36,.82],[1,2.54,0,.59],[-1,2.54,0,.59],[0,1.58,.97,.51]]){
          round(a,.32+b*.5,c,.15,b-.63,bronze)
          for(const y of [.68,b-.79,b-.36])round(a,y,c,.25,.14,gold)
          p(k.basin,metal,a,b-.51,c,w,.59,w,gold)
          for(let j=0;j<9;j++){
            const x=a+.71*w*sin(j*PI/4),z=c+.71*w*cos(j*PI/4)
            const length=j===8?1.09:.46+.16*(j%3)
            round(j===8?a:x,b+length/2-.06,j===8?c:z,.102,length,ivory,m.plain)
            p(gem,m.glow,j===8?a:x,b+length+.04,j===8?c:z,.087,.21,.087,fire)
          }
          lanterns.push(V(x+a*cos(r)+c*sin(r),y+b+.77,z-a*sin(r)+c*cos(r)))
        }
        break
      }
      case 'overflow':case 'divide':{
        shrine()
        const fork=type==='divide'
        round(0,.71,0,1.57,.16,0x3dcbbe,m.tide)
        for(const s of both){
          const u=s*1.21
          round(u,1.71,-.75,.41,2.44,jade)
          for(const h of [.79,1.22,2.66])round(u,h,-.75,.47,.15,gold)
          const angle=fork?s*PI/2:0
          local(elbow,metal,u,2.81,-.75,.86,.91,.86,bronze,-PI/2-angle)
          const a=fork?u-s*1.07:u,c=fork?-.75:.32
          local(drum,metal,a,4.09,c,.36,.25,.36,gold,-angle,PI/2)
          p(stream,m.tide,a,4.11,c,.57,3.34,1.15,0x6bcfe7)
          light(u,.64,.79)
        }
        round(0,1.36,.52,.31,1.41,bronze)
        drumWheel(0,fork?2.06:1.49,.51,fork?.94:.73)
        if(!fork)for(const s of both)local(fang,m.tide,0,.72,0,1.26,1.34,1,silver,s*PI*.14)
        break
      }
      case 'aquagate':case 'cage':case 'prism':{
        shrine()
        const open=type==='cage',gate=type==='aquagate'
        round(0,.74,0,1.47,.22,jade)
        round(0,.88,0,1.39,.087,0x5bccda,m.tide)
        for(const s of both){
          rail(1.51*s,4.33,-.4)
          light(1.29*s,.59,1.04)
          p(k.garnet,metal,s*1.51,4.28,-.4,.27,1.15,.27,gold)
        }
        p(k.archivolt,metal,0,3.51,-.39,1.46,2.27,.21,gold)
        if(gate){
          p(k.ogive,m.glass,0,.83,-.46,1.38,4.79,.13,0x44ddc4)
          p(k.tracery,metal,0,.83,-.31,1.37,4.73,.2,gold)
          p(bars,metal,0,2.11,-.22,.86,.92,1,bronze)
          for(const s of both)for(let i=0;i<3;i++)
            p(gem,m.glow,s*(1.12+.22*i),1.68+.5*i,.32,.29,.98+.42*i,.28,water,-.11*s)
          drumWheel(0,2.66,-.24,.76)
        }else{
          round(0,1.21,0,1,.63,bronze)
          round(0,1.54,0,1.16,.12,gold)
          p(gem,metal,0,2.97,0,.8,1.66,.8,open?0x4ccf96:0x76aaff)
          p(gem,m.glow,0,2.96,.32,.47,1.38,.52,open?water:0x4297ff)
          for(const s of both)p(gem,m.plain,.202*s,3.37,.54,.076,.914,.133,0xbbfaff,s*.249)
          if(open){
            round(0,4.56,0,1.06,.13,gold)
            p(cap,metal,0,5.06,0,1.16,.99,1.16,jade)
            for(let j=0;j<10;j++)round(.98*sin(j*.2*PI),3,cos(j*.2*PI),.039,3.1,gold)
          }else{
            for(const s of both){
              local(hoop,metal,0,3,0,1.51,1.34,1.42,gold,0,.69,.58*s)
              p(gem,metal,s*1.19,2.31,0,.19,1.26,.23,silver,-.3*s)
            }
            p(k.star,metal,0,4.99,-.19,.41,.58,.21,gold)
          }
        }
        break
      }
      case 'veil':case 'rainbow':case 'moonwell':case 'shards':{
        shrine()
        const veil=type==='veil'||type==='rainbow'
        round(0,.782,0,1.56,.33,bronze)
        round(0,.972,0,1.48,.081,jade,m.tide)
        for(const s of both){
          const a=s*1.51
          rail(a,4.32,-.46)
          for(const b of [1.19,3.93])round(a,b,-.46,.2,.16,gold)
          light(a,1.78,-.08,veil?water:fire)
        }
        p(k.archivolt,metal,0,3.52,-.47,1.51,2.41,.19,gold)
        if(veil){
          bar(0,4.28,-.43,3.22,.23,.42)
          for(let j=-5;j<=5;j++){
            const a=j*.244
            p(stream,m.tide,a,4.22,-.41,.275,3.19,.73+.19*cos(j*2),j%2?silver:0x6dbcce)
            p(gem,m.glow,a,1.26+.19*cos(j),.49,.151,.42,.14,0xb1ddf7)
          }
          if(type==='rainbow'){
            const bands=[0xc867fb,0x7a7aff,0x5291ff,0x26f1cc,0xefd759,0xff944f,0xfc505e]
            for(let i=0;i<7;i++)p(spectrum,m.glow,0,2.31,.76,1.08+.086*i,1.43+.093*i,.72,bands[i])
            p(gem,metal,0,2,.91,.44,.98,.49,ivory)
          }else{
            p(k.moon,metal,0,4.89,-.37,.68,.68,.19,gold)
            for(const s of both){
              p(chain,metal,s*.93,2.83,.22,.81,.84,.82,gold)
              bar(s*.93,4.34,-.12,.1,.09,.78)
              p(orb,m.glow,s*.93,2.72,.22,.217,.217,.217,0xbdedff)
            }
          }
        }else if(type==='moonwell'){
          rim(0,3.21,0,1.55)
          p(ticks,metal,0,3.21,.04,1.07,1.07,.82,ivory)
          p(disc,m.tide,0,3.21,-.02,1.54,1.53,1,0x7bc6cc)
          p(disc,m.glow,0,3.35,.08,.85,.85,1,0xd7eeff)
          p(k.moon,metal,0,3.27,.14,1.03,1.03,.15,gold)
          p(k.basin,metal,0,1.24,0,.86,.68,.82,bronze)
          for(const s of both)local(fang,m.tide,0,.96,0,1.33,.42,.95,silver,s*.8)
          p(hoop,m.glow,0,1.06,.55,.76,.41,.42,0x8ee6ff,0,PI/2)
        }else{
          p(orb,m.plain,0,1.87,0,.82,.82,.82,0xd3e7f1)
          for(const s of both)p(bolt,metal,s*.13,1.39,.74,.78,.44,1,gold,s*.37)
          for(let i=0;i<3;i++){
            const a=i*PI*2/3+.71
            const X=1.17*cos(a),Y=3.64+1.19*sin(a)
            p(k.moon,metal,X,Y,.02,.58,.7,.59,gold,a-PI)
            p(gem,metal,-X,.94+(Y-2.38)*.32,.63,.28,.59,.33,silver,-a)
            p(chain,metal,X,5.14,-.12,.57,(5.14-Y)/1.83,.81,bronze,PI)
            bar(X,Y,-.053,.115,.16,.35)
            bar(X,5.14,-.21,.12,.12,.38)
          }
          for(const s of both)p(gem,metal,s*.84,1.57,.12,.32,1.09,.33,0xb9ceff,-s*.41)
          bar(0,5.14,-.32,2.47,.116,.19)
        }
        break
      }
      case 'breach':{
        shrine()
        round(0,.76,0,1.51,.27,jade,m.tide)
        p(k.moon,metal,.22,1.86,-.42,.98,1.17,1.15,gold,-.67)
        for(let i=0;i<6;i++){
          const a=i*PI/3
          local(fang,m.tide,0,.89,0,1.32,.89,1,0x6fceeb,a)
          p(gem,m.glow,1.24*cos(a),1.09,1.24*sin(a),.12,.29,.12,water)
        }
        cetacean(3.21,-.985,.255)
        for(const s of both){
          p(stream,m.tide,.26*s-.11,3.32,-.22,.164,2.44,.81,0x82baed)
          p(orb,m.tide,s*.72,1.11,.512,.44,.26,.36,0xd6fffa)
        }
        p(hoop,metal,0,3.28,-.46,1.87,1.87,.91,gold)
        break
      }
      case 'score':case 'organ':{
        if(type==='score'){
          table()
          round(0,1.65,0,.14,1.15,bronze)
          p(cube,m.plain,0,2.17,.08,2.01,1.29,.14,oak,0,-.49)
          for(const s of both){
            p(cube,m.plain,s*.479,2.21,.17,.93,1.19,.081,ivory,0,-.49)
            light(1.44*s,1.16,0)
            for(let j=0;j<6;j++){
              const b=1.93+j*.124,c=.44-.065*j
              bar(s*.479,b,c,.84,.016,.024,iron)
              p(orb,m.plain,s*.479+.23*cos(j*2.7+s),b,c+.039,.062,.043,.032,ink)
            }
          }
        }else{
          table(.98)
          for(const s of both)rail(1.74*s,5.01,-.61)
          bar(0,2.46,-.6,3.54,.22,.29)
          for(let j=-5;j<=5;j++){
            const a=j*.289,b=5.43-.33*Math.abs(j)
            round(a,(b+1)/2,-.41,.121,b-1,gold)
            for(const h of [b-.12,b-.89,1.21])round(a,h,-.41,.144,.159,bronze)
            bar(a,b-.51,-.287,.151,.29,.049,ink)
            if(j%2===0){
              p(k.basin,metal,a,1,.29,.338,.54,.37,gold)
              p(stream,m.tide,a,2.38,-.37,.163,.99,.67,0x71bad1)
            }else{
              p(bell,metal,a,2.27,-.11,.213,.34,.21,bronze)
              p(orb,metal,a,2.266,-.11,.091,.091,.091,gold)
            }
          }
          for(let i=-8;i<=8;i++){
            bar(i*.168,1.11,.77,.152,.176,.411,ivory)
            if(i%3)bar(i*.168+.077,1.19,.691,.069,.167,.282,ink)
          }
        }
        break
      }
      case 'frost':case 'gaugepool':case 'orrery':case 'sextant':{
        shrine()
        const frost=type==='frost',tide=type==='gaugepool'
        round(0,.711,0,1.54,.16,bronze)
        round(0,.83,0,1.46,.12,jade,m.tide)
        if(frost){
          for(let i=0;i<8;i++){
            const a=i*PI/4,u=1.3*sin(a),v=1.3*cos(a)
            p(gem,metal,u,1.87,v,.47,1.57,.47,0x7eb8ee,-.22*sin(a),.23*cos(a))
            p(gem,m.glow,.8*u,1.74,.8*v,.19,1.12,.16,0x7399ff)
            round(u,4.09,v,.076,.79,ivory)
            p(gem,m.glow,u,4.63,v,.084,.21,.08,fire)
            if(i%2===0)round(u,2.41,v,.059,3.26,gold)
          }
          for(const b of [3.84,3.99])p(hoop,metal,0,b,0,1.34,1.34,1.3,gold,0,PI/2)
          round(0,1.39,0,.384,1.25,bronze)
          p(gem,m.glow,0,2.83,0,.55,1.31,.57,0x6dacff)
        }else if(tide){
          for(const [h,w] of [[.93,1.24],[1.37,1.01],[1.81,.77]]){
            round(0,h+.19,0,w,.38,bronze)
            round(0,h+.37,0,w+.063,.06,gold)
            round(0,h+.411,0,w,.071,0x8ee1c3,m.tide)
            for(const s of both)p(stream,m.tide,s*w*.37,h+.46,w*.92,w*.57,.56,.33,silver)
          }
          p(k.moon,metal,0,3.58,0,1.54,1.56,1.14,gold)
          round(0,3.56,-.21,.057,2.58,bronze)
          for(let i=-4;i<=4;i++)bar(.096,3.61+i*.24,-.21,i%2?.31:.52,.053,.083)
          p(orb,m.glow,0,4.69,-.21,.24,.24,.24,water)
          for(const s of both)light(s*1.38,.66,.69)
        }else{
          round(0,1.66,0,.283,1.54,bronze)
          for(const b of [.96,1.44,2.24])round(0,b,0,.48,.17,gold)
          if(type==='orrery'){
            p(orb,metal,0,3.21,0,.87,.87,.87,ivory)
            p(orb,m.plain,0,3.23,-.08,.927,.927,.93,0x1f3d61)
            for(let i=0;i<4;i++){
              const a=i*PI/4,b=i%2?.81:.32
              local(hoop,metal,0,3.21,0,1.43,1.43,.97,gold,a,b)
              p(orb,metal,1.43*cos(a),3.21,-1.43*sin(a),.239,.239,.239,i%2?jade:bronze)
            }
            p(k.moon,metal,0,3.21,.94,.61,.61,1,gold)
          }else{
            p(sextant,metal,0,3.46,0,1.62,1.62,.92,gold)
            p(ticks,metal,0,3.46,.019,1,1,.96,ivory,.21)
            p(disc,m.plain,0,3.46,-.17,1.57,1.57,1,0x193557)
            bar(0,3.46,.031,.083,3.26,.122,gold,.61)
            p(drum,metal,0,3.48,.41,.231,3.53,.238,bronze,-.976)
            for(const s of both){
              p(drum,metal,1.37*s,3.48+.92*s,.41,.291,.26,.291,gold,-.976)
              p(drum,m.glass,1.51*s,3.48+1.02*s,.41,.23,.17,.231,0x499ca5,-.976)
            }
          }
          light(-1.24,.68,.86)
        }
        break
      }
      case 'horns':{
        table()
        for(const s of both){
          const a=s*.888,b=s>0?3.54:2.76
          round(a,(b+1.15)*.5,-.55,.164,b-1.1,jade)
          for(const y of [1.29,b-.83,b])round(a,y,-.55,.209,.157,gold)
          p(hoop,metal,a,1.92,-.338,.424,.424,1.1,gold)
          p(drum,metal,a,b,-.31,.138,.57,.139,bronze,0,PI/2)
          p(horn,metal,a,b,-.19,.84,1.1,.84,gold,0,PI/2-.21)
          rim(a,b+.28,1.16,.837)
          p(disc,m.plain,a,b+.038,.058,.153,.156,1,ink)
          p(k.urn,metal,a,1.14,.41,.91,.86,.91,gold)
        }
        bar(0,1.21,.31,.96,.04,.69,ivory,0,m.plain)
        for(let i=-5;i<=5;i++)bar(.081*i,1.239,.31,.024,.016,.17+.36*Math.abs(sin(i)),bronze)
        break
      }
      case 'sheared':{
        table()
        for(const s of both){
          bar(s*.924,2.04,-.54,.23,2.46,.39,oak,s*.61,m.plain)
          bar(s*1.36,1.32,0,.27,.312,1.51)
        }
        p(drum,metal,0,2.93,-.1,.408,1.46,.41,bronze,0,PI/2)
        p(arc,metal,0,2.94,0,1.42,1.42,1.91,jade,2.26)
        rim(0,2.93,.48,.45)
        for(let j=0;j<15;j++){
          const a=j*.317+2.25
          bar(1.51*cos(a),2.94+1.51*sin(a),0,.28,.36,.41,j%3?bronze:gold,a-PI/2)
          if(j%3===0)bar(.86*cos(a),2.94+.86*sin(a),0,1.13,.16,.23,gold,a)
        }
        for(let j=-2;j<=2;j++)bar(.42*j,1.31,.5,.23,.29,.32,bronze,j*.15)
        bar(.98,1.627,.405,1.58,.179,.18,oak,-.141)
        bar(.31,1.69,.4,.3,.76,.31,silver,-.141)
        break
      }
      case 'palanquin':case 'tribute':case 'ebony':case 'splinter':case 'vigil':{
        const black=type==='ebony',silk=type==='palanquin'||type==='vigil',split=type==='splinter'
        const planks=black?ink:silk?0x73132e:oak
        for(const s of both){
          bar(s*.98,.42,0,.29,.84,2.04,oak,0,m.plain)
          bar(s*.98,.65,0,.36,.17,2.07,gold)
          for(const j of both)bar(s*.97,.57,j*.76,.25,1.12,.27,bronze)
        }
        bar(0,.14,0,3.96,.28,.49,bronze)
        p(hull,m.plain,0,.81,0,1.06,1.47,1.31,planks)
        for(const s of both){
          local(gunwale,metal,0,.81,0,1.06,1.47,1.31,gold,s<0?PI:0)
          local(gunwale,metal,0,.93,0,1.04,.64,1.12,bronze,s<0?PI:0)
          for(let i=-4;i<=4;i++){
            const a=.361*i
            bar(a,1.71+.446*(i/4)**4,s*(1.043-.67*(i/4)**2),.074,.64,.089,gold)
          }
        }
        bar(0,1.75,0,2.9,.21,1.73,planks,0,m.plain)
        if(silk){
          for(const s of both)for(const j of both){
            const a=s*1.17,c=j*.66
            round(a,2.61,c,.057,1.83,gold)
            p(cap,metal,a,3.61,c,.144,.49,.144,gold)
            p(orb,m.glow,a,2.92,c,.133,.261,.132,lit)
          }
          for(const s of both)p(cube,m.plain,0,3.53,s*.53,2.87,.152,1.31,planks,0,.463*s)
          bar(0,3.852,0,3.24,.115,.126,gold)
          for(const s of both){
            p(k.archivolt,metal,0,2.51,.67*s,1.17,.81,.164,gold)
            p(k.pennon,m.plain,s*.71,2.13,-.71,.41,.97,.16,accent)
            p(k.moon,metal,s*.71,2.71,-.61,.261,.28,.23,gold)
          }
          if(type==='vigil'){
            p(k.moon,metal,0,2.54,0,.68,.61,.76,gold)
            candles(x,y+1.86,z,11,.51)
          }else{
            bar(0,2.13,0,1.81,.53,.84,bronze)
            for(const s of both)bar(.58*s,2.14,0,.103,.61,.88,gold)
          }
        }else if(black){
          for(const s of both){
            bar(s*1.73,2.43,0,.174,1.64,.18,ink,-s*.232)
            light(s*1.89,3.13,0)
          }
          for(let i=-2;i<=2;i++)bar(i*.5,1.962,0,.136,.24,1.97-.18*i*i,bronze)
          for(const s of both)p(chain,metal,s*.71,1.21,1.02,.74,.52,.87,gold)
        }else if(split){
          round(-.54,2.19,0,.219,1.36,oak,m.plain)
          for(let j=-2;j<=2;j++)p(gem,m.plain,-.54+.093*j,2.78,0,.065,.39+.23*cos(5*j),.18,0xc48451,-.13*j)
          p(drum,m.plain,.51,3.02,-.49,.197,3.19,.193,oak,-.694)
          bar(.64,3.38,-.51,2.74,.152,.171,bronze,.26)
          p(chain,metal,1.27,1.63,-.46,.79,1.07,.74,gold)
          for(const s of both)p(k.pennon,m.plain,s*.89,1.83,-.41,.39,1.52,.43,accent,.18*s)
        }else{
          for(let j=-1;j<=1;j++){
            const a=j*.88,b=j?2.23:3.04
            bar(a,b,0,.84,.746,.99,oak,0,m.plain)
            bar(a,b+.33,0,.877,.126,1.03,gold)
            for(const s of both)bar(a+s*.247,b,0,.063,.781,1.04,bronze)
            bar(a,b,.55,.205,.28,.073,ivory)
            for(let i=-1;i<=1;i++)round(a+.24*i,b+.49,0,.114,.206+.091*i*i,gold)
          }
          bar(0,2.238,0,.86,.76,1,bronze)
          for(const s of both)light(1.61*s,2.32,0)
        }
        break
      }
      case 'padlock':case 'urntower':{
        bar(0,.241,0,3.71,.48,1.73,slate)
        for(const s of both){
          rail(1.54*s,4.89,-.34)
          light(1.41*s,.49,.47)
          standard(1.16*s,2.33,-.31,.62,2.41,accent)
        }
        bar(0,4.73,-.31,3.23,.19,.24)
        if(type==='padlock'){
          p(bars,metal,0,2.57,-.38,.92,1.48,1.33,silver)
          for(const h of [1.04,3.99])bar(0,h,-.15,2.92,.164,.22)
          for(const s of both)bar(0,2.56,0,.154,4.34,.16,bronze,s*.626)
          rim(0,2.89,.19,.73)
          bar(0,2.121,.33,1.99,1.31,.46,iron)
          for(const b of [1.56,2.68])bar(0,b,.59,2.07,.111,.12,gold)
          p(drum,metal,0,2.22,.64,.152,.09,.154,gold,0,PI/2)
          bar(0,2.03,.691,.15,.38,.069,gold)
        }else{
          for(const [h,w] of [[.52,1.26],[1.52,.84],[2.52,.49]]){
            bar(0,h+.4,0,w*2,.81,1.38,iron)
            bar(0,h+.89,0,w*2+.17,.17,1.41,gold)
            if(h===2.52)p(k.urn,metal,0,h+.98,0,1.83,2.33,1.8,gold)
            else for(const s of both)p(k.urn,metal,s*(w-.17),h+.97,0,.86,1.47,.83,bronze)
          }
        }
        break
      }
      case 'loom':{
        for(const s of both){
          rail(s*1.66,4.53,-.39)
          bar(s*1.66,.179,0,.34,.35,2.41,oak)
          p(cube,m.plain,s*1.66,1.09,.24,.18,2.27,.24,oak,0,-.57)
          bar(s*1.66,1.71,.25,.26,.24,1.64,bronze)
        }
        for(const [b,c] of [[4.32,-.39],[1.62,.91]]){
          p(drum,metal,0,b,c,.217,3.74,.217,gold,PI/2)
          p(drum,m.plain,0,b,c,.254,2.74,.254,accent,PI/2)
        }
        for(let j=-13;j<=13;j++)p(cube,metal,.1*j,2.96,.26,.019,2.99,.024,j%3?ivory:gold,0,-.45)
        p(cube,m.plain,0,2.16,.769,2.74,1.61,.079,accent,0,-.45)
        for(const s of both)p(cube,metal,s*1.24,2.16,.82,.047,1.62,.063,gold,0,-.45)
        p(k.moon,metal,0,2.23,.824,.423,.417,.226,gold,0,-.45)
        for(const b of [2.91,3.07])bar(0,b,.51,3.29,.12,.14,oak)
        p(gem,metal,-.36,3.193,.53,.72,.083,.17,gold)
        break
      }
      case 'foundation':{
        for(const [b,w,h,d,color] of [[.17,3.98,.34,3.39,iron],[.41,3.82,.15,3.21,bronze],[.7,3.61,.57,2.98,slate]]){
          bar(0,b,0,w,h,d,color,0,color===slate?m.stone:metal)
        }
        bar(0,.981,.23,3.41,.116,2.29,jade,0,m.tide)
        for(let i=-1;i<=1;i++){
          const a=i*1.06
          bar(a,2.46,-.84,1,2.98,.614,iron,0,m.stone)
          p(k.archivolt,metal,a,2.46,-.53,.47,.84,.187,gold)
          p(k.ogive,m.plain,a,1.04,-.52,.407,2.17,.139,ink)
          p(stream,m.tide,a,2.62,-.44,.691,1.55,1.41,0x5ac3c4)
          p(bars,metal,a,2.01,-.315,.283,.76,.94,bronze)
          p(hoop,m.tide,a,1.09,1,.454,.261,.64,silver,0,PI/2)
        }
        for(let i=0;i<4;i++){
          const a=(i-1.5)*1.06
          round(a,2.738,-.53,.122,3.65,jade)
          for(const b of [1.06,2.48,3.39,4.095])round(a,b,-.53,.183,.123,gold)
          p(cap,metal,a,4.707,-.53,.226,.598,.223,gold)
        }
        for(const b of [3.45,3.82])bar(0,b,-.422,3.48,.145,.23,gold)
        p(drum,metal,0,4.09,-.851,.17,3.87,.171,bronze,PI/2)
        drumWheel(1.14,3.9,-.421,.68)
        break
      }
      case 'court':{
        shrine()
        for(const [b,w] of [[.65,1.58],[1.94,1.012],[3.23,.66]]){
          round(0,b+.27,0,w,.57,jade)
          round(0,b+.56,0,w+.035,.12,gold)
          round(0,b+.63,0,w-.052,.049,0x85dce2,m.tide)
          round(0,b+.98,0,w*.31,.749,bronze)
          if(b>.7)for(let i=0;i<8;i++)
            local(stream,m.tide,0,b+.69,0,w*.404,1.31,b>3?.94:1.44,0x84d4e1,i*PI/4)
        }
        p(k.moon,metal,0,4.88,0,.91,.89,.78,gold,-.38)
        p(orb,m.glow,.229,4.821,.15,.304,.31,.316,water)
        for(let i=0;i<8;i++){
          const a=PI*i/4
          p(gem,m.glow,1.37*cos(a),1.31,1.37*sin(a),.12,.28,.12,0x96ddd6)
        }
        break
      }
      case 'saltcell':{
        shrine()
        round(0,.74,0,1.58,.23,iron)
        round(0,.92,0,1.53,.17,gold)
        round(0,1.36,0,1.41,.71,bronze)
        p(k.basin,metal,0,1.63,0,1.19,1.02,1.19,gold)
        for(let i=0;i<19;i++){
          const a=i*2.4,w=.26*Math.sqrt(i)
          p(gem,m.plain,w*cos(a),2.76-.49*w,w*sin(a),.392,.62,.31,ivory,a*.27)
        }
        for(let i=0;i<10;i++){
          const a=i*PI/5
          round(1.41*sin(a),1.29,1.41*cos(a),.051,.69,gold)
        }
        for(const s of both){
          rail(s*1.51,5.17,-.62)
          standard(.916*s,2.95,-.61,1.07,2,0x983128)
          light(1.38*s,.81,.86)
        }
        bar(0,5,-.63,3.46,.171,.19,gold)
        p(k.crownMark,metal,0,3.86,-.51,.72,1.16,.26,gold)
        break
      }
      case 'chalk':case 'tools':case 'hammer':case 'shelfcase':case 'press':case 'spearcase':{
        table()
        for(let i=-2;i<=2;i++)bar(0,1.18,.29*i,3.49,.041,.277,i%2?0x70331f:oak,0,m.plain)
        if(type==='press'){
          for(const s of both)rail(1.19*s,3.27,0)
          bar(0,3.11,0,2.88,.25,.38,oak)
          bar(0,1.48,0,2.14,.24,1.21,iron)
          bar(0,2.14,0,1.93,.32,1.29,gold)
          round(0,2.91,0,.173,1.44,bronze)
          for(let j=0;j<3;j++)round(0,2.47+.17*j,0,.23,.069,gold)
          bar(0,3.63,0,2.31,.16,.16,gold)
        }else if(type==='shelfcase'){
          for(const s of both)rail(1.58*s,3.26,-.38)
          for(let j=0;j<3;j++){
            const b=1.24+j*.86
            bar(0,b,-.19,3.19,.12,.74,oak)
            for(let i=-2;i<=2;i++){
              const a=i*.57,H=i%2?.39:.54
              round(a,b+.06+H/2,-.19,.206,H,i%2?jade:bronze)
              round(a,b+.13+H,-.19,.17,.14,gold)
              bar(a,b+.31,.014,.19,.19,.029,ivory)
            }
          }
          light(1.31,1.21,.56)
        }else if(type==='chalk'){
          bar(0,1.236,0,1.89,.051,1.14,ivory)
          for(const s of both)p(drum,m.plain,.95*s,1.28,0,.084,1.31,.084,ivory,0,PI/2)
          p(rose,metal,-.21,1.29,0,.234,.234,.21,bronze,0,-PI/2)
          p(hoop,metal,-.21,1.28,0,.39,.39,.31,bronze,0,PI/2)
          light(-1.39,1.21,0)
          p(k.urn,metal,1.34,1.2,.32,.94,.73,.95,ink)
          p(k.pinionFace,metal,1.34,1.58,.32,.15,.24,.18,ivory,-.62)
          round(.38,.42,1.43,.17,.84,oak)
          for(const b of [.11,.79])round(.38,b,1.43,.4,.14,bronze)
          round(.38,.91,1.43,.44,.17,accent)
        }else if(type==='spearcase'){
          for(const s of both)rail(1.49*s,2.78,0)
          for(const b of [1.58,2.09,2.61]){
            bar(0,b,0,3.34,.096,.101,oak)
            p(gem,metal,-1.52,b,0,.44,.16,.08,silver)
            bar(1.37,b,0,.16,.14,.15)
          }
        }else{
          for(const s of both){
            p(drum,m.plain,-.61,1.28,s*.37,.062,1.59,.062,oak,s*PI/2)
            bar(-1.16,1.39,s*.37,.31,.29,.64,slate)
          }
          if(type==='hammer'){
            bar(.64,1.48,0,1.04,.55,.74,iron)
            bar(.64,1.84,0,1.56,.22,.82,silver)
            p(cap,metal,1.51,1.81,0,.21,.63,.21,silver,-PI/2)
          }else{
            for(let i=0;i<4;i++)p(hoop,metal,.51,1.24+.12*i,0,.38,.38,.81,i%2?bronze:gold,0,PI/2)
            light(1.37,1.21,0)
          }
        }
        break
      }
      case 'pistons':case 'mill':case 'gauge':case 'gearstand':case 'rustygear':case 'chainjack':{
        bar(0,.19,0,3.87,.38,1.84,slate,0,m.edge)
        bar(0,.42,0,3.72,.14,1.82,bronze)
        if(type==='mill'||type==='gauge'){
          for(const s of both)rail(1.53*s,3.32,-.42)
          bar(0,3.17,-.44,3.52,.24,.23,bronze)
          bar(0,.7,.09,3.18,.47,1.56,jade)
          bar(0,.96,.09,2.94,.08,1.41,0x50bbba,0,m.tide)
          if(type==='mill')for(const a of [-.93,0,.93]){
            p(drum,metal,a,2.74,-.32,.34,.51,.34,bronze,0,PI/2)
            rim(a,2.74,-.07,.31)
            p(stream,m.tide,a,2.74,0,.48,1.77,.64,0x72c9ce)
          }else{
            for(let j=0;j<9;j++)bar(-1.12+j*.28,1.86+.47*sin(j)*.5,-.36,.21,1.81+.47*sin(j),.19,j%2?bronze:gold)
            bar(0,2,-.14,.18,.19,.71,gold)
            drumWheel(0,2,.19,.61)
          }
        }else if(type==='pistons'){
          for(const a of [-1.17,0,1.17]){
            round(a,1.67,0,.44,2.46,jade)
            for(const b of [.66,1.02,2.76])round(a,b,0,.512,.14,gold)
            round(a,3.51,0,.19,1.39,silver)
            p(gem,m.glow,a,1.85,.43,.091,.51,.14,lit)
          }
          bar(0,4.17,0,3.29,.34,.57,bronze)
        }else if(type==='chainjack'){
          for(const s of both){
            rail(s*1.34,4.72,0)
            p(chain,metal,s*1.09,1.27,0,1.39,1.69,1.27,gold)
          }
          bar(0,4.46,0,3.11,.27,.31,oak)
          bar(0,1.29,0,2.51,.31,1.13,bronze)
          bar(0,3.91,-.17,.23,1.22,.29,bronze)
          drumWheel(0,3.41,0,.81)
        }else{
          bar(0,1.36,0,.56,1.86,.56,oak)
          for(const s of both)bar(s*.72,1.24,0,.17,2.01,.31,bronze,s*.69)
          if(type==='gearstand')drumWheel(0,2.26,0,1.36)
          else{
            p(arc,metal,0,2.32,.41,1.44,1.44,1.24,bronze,.41)
            for(let j=0;j<14;j++){
              const a=.46+.34*j
              bar(1.48*cos(a),2.32+1.48*sin(a),.43,.32,.16,.36,bronze,a)
              if(!(j%3))bar(.68*cos(a),2.32+.68*sin(a),.39,1.42,.119,.16,gold,a)
            }
            p(drum,metal,0,2.32,.42,.34,.59,.34,jade,0,PI/2)
          }
        }
        break
      }
      case 'pew':case 'bench':case 'banner':case 'chimes':case 'lampstand':case 'urns':case 'candles':case 'cheststand':{
        if(type==='bench'||type==='pew'){
          for(const s of both){
            bar(s*1.57,.61,0,.21,1.21,1.04,oak)
            bar(s*1.57,.13,0,.37,.23,1.26,bronze)
            bar(s*1.57,1.24,0,.29,.11,1.19,gold)
          }
          bar(0,.59,0,3.18,.21,.94,oak,0,m.plain)
          bar(0,.76,0,2.94,.17,.82,accent,0,m.plain)
          if(type==='pew'){
            bar(0,1.18,-.48,3.39,1.21,.17,oak)
            bar(0,1.79,-.48,3.61,.13,.27,gold)
            for(const a of [-1,0,1])p(k.escutcheon,metal,a,.99,-.32,.31,.71,.12,gold)
          }
        }else if(type==='banner'||type==='chimes'){
          for(const s of both){
            rail(1.46*s,5.88,0)
            bar(1.46*s,.26,0,.76,.52,1.41,slate)
          }
          bar(0,5.62,0,3.68,.154,.23,gold)
          if(type==='banner'){
            standard(0,1.76,0,2.63,3.79)
            for(const s of both)light(1.46*s,.53,.46,lit)
          }else for(const a of [-.94,0,.94]){
            const b=2.38+.76*Math.abs(a)
            p(chain,metal,a,b+.69,0,1,(4.86-b)/1.83,1,gold)
            p(bell,metal,a,b,0,.43,.51,.43,bronze)
            p(gem,m.glow,a,b-.09,0,.124,.21,.13,lit)
          }
        }else if(type==='lampstand'){
          for(const s of both){
            round(s*.66,1.67,0,.16,3.33,bronze)
            round(s*.66,.27,0,.48,.54,slate)
            bar(s*.66,3.17,0,1.06,.14,.17,gold)
            for(const j of both)light(s*.66+.39*j,3.26,0,fire)
          }
        }else{
          bar(0,.52,0,3.54,1.04,1.29,slate,0,m.edge)
          for(const b of [.17,1.04])bar(0,b,0,3.68,.13,1.41,gold)
          if(type==='urns')for(const a of [-1.19,0,1.19]){
            p(k.urn,metal,a,1.11,0,1.96,2.71,1.91,a?jade:bronze)
            round(a,2.69,0,.31,.088,gold)
          }
          if(type==='candles')for(const a of [-1.21,0,1.21]){
            p(k.urn,metal,a,1.11,0,1.31,1.44,1.31,gold)
            candles(x+a*cos(r),y+1.94,z-a*sin(r),4,.19)
          }
          if(type==='cheststand'){
            for(const s of both)light(s*1.24,1.11,0,lit)
            p(k.basin,metal,0,1.12,0,.74,.91,.74,gold)
            p(gem,m.glow,0,2.47,0,.44,.78,.43,lit)
            rim(0,2.51,0,1.01)
          }
        }
        break
      }
      case 'stores':case 'ore':case 'netbox':case 'cart':{
        const base=type==='cart'?.89:0
        for(const s of both){
          if(type==='cart'){
            p(drum,metal,0,.69,1.07*s,.68,.19,.68,bronze,0,PI/2)
            rim(0,.69,1.16*s,.64)
            for(let i=0;i<3;i++)bar(0,.69,1.19*s,.084,1.23,.097,gold,i*PI/3)
            bar(0,1.07,s*.38,3.93,.16,.14,oak)
          }
          for(let j=0;j<4;j++)bar(0,base+.19+j*.29,s*.86,2.74,.271,.13,j%2?oak:ink,0,m.plain)
          for(const j of both)bar(s*1.29,base+.61,j*.87,.16,1.24,.19,bronze)
          bar(s*1.29,base+.61,0,.16,1.12,1.66,oak,0,m.plain)
        }
        bar(0,base+1.02,0,2.51,.17,1.67,oak)
        if(type==='netbox'){
          for(const s of both)p(bars,m.plain,0,1.21,.91,.62,.57,.58,ivory,s*.54)
          for(let i=0;i<4;i++)p(hoop,m.plain,0,1.2+i*.12,0,.63,.63,1.24,ivory,0,PI/2)
        }else if(type==='stores'){
          bar(0,1.24,0,2.81,.19,1.94,oak)
          for(const s of both)bar(s*1.09,1.36,0,.16,.09,1.93,bronze)
          bar(0,.62,.96,.13,2.64,.11,bronze,1.17)
          light(.87,1.34,0)
        }else for(let i=-2;i<=2;i++){
          p(gem,metal,.44*i,base+1.24,.29*cos(i*3),.43,.54+.16*cos(i),.51,i%2?gold:slate,i*.31)
        }
        break
      }
      case 'mooring':case 'capstan':case 'anchor':case 'reeds':case 'shell':case 'oars':{
        if(type==='mooring'||type==='capstan'){
          round(0,.21,0,1.38,.42,slate)
          round(0,.97,0,.72,1.13,bronze)
          round(0,1.63,0,1.01,.23,gold)
          if(type==='capstan')for(let j=0;j<3;j++)local(cube,metal,0,1.49,0,3.74,.14,.16,oak,j*PI/3)
          else for(let j=0;j<6;j++)p(hoop,m.plain,0,.56+.16*j,0,.78,.78,1.31,j%2?ivory:0xdeab76,0,PI/2)
          light(0,1.79,0)
        }else if(type==='anchor'||type==='oars'){
          for(const s of both){
            rail(1.42*s,3.13,-.35)
            bar(1.42*s,.19,-.35,.68,.38,1.74,slate)
          }
          for(const b of [.74,2.93])bar(0,b,-.28,3.33,.23,.19,oak)
          if(type==='anchor'){
            rim(0,3.76,0,.44)
            round(0,1.84,0,.14,3.22,bronze)
            bar(0,2.87,0,2.21,.19,.22,gold)
            for(const s of both){
              local(fang,metal,0,.46,0,1.46,.54,1.66,bronze,s<0?PI:0)
              p(gem,metal,s*1.37,1.43,0,.21,.49,.16,gold,s*.36)
            }
          }else for(let i=-2;i<=2;i++){
            round(.56*i,1.59,0,.067,3.03,oak)
            p(gem,m.plain,.56*i,3.47,0,.24,.96,.097,i%2?accent:bronze)
            round(.56*i,2.89,0,.11,.17,gold)
          }
        }else{
          round(0,.32,0,1.37,.64,jade)
          round(0,.67,0,1.46,.14,gold)
          round(0,.77,0,1.28,.12,0x49bfb3,m.tide)
          if(type==='reeds')for(let i=-4;i<=4;i++){
            const a=.23*i,b=1.51+.48*cos(i*3)
            bar(a,.79+b/2,.31*sin(i),.07,b,.084,jade,-a*.37)
            p(gem,m.glow,a+b*.17*a,b+.78,.31*sin(i),.11,.29,.12,lit)
          }else{
            for(let i=-3;i<=3;i++)p(gem,metal,.38*i,1.62-.04*i*i,-.37,.31,1.12,.16,ivory,-i*.32)
            p(orb,metal,0,1.39,.37,.53,.53,.53,silver)
            rim(0,1.39,.37,.66)
          }
        }
        break
      }

      case 'bollard':case 'survey':case 'cistern':case 'pure':case 'drip':case 'sluicewheel':{
        shrine()
        round(0,.73,0,1.43,.19,0x2b9b8e,m.tide)
        if(type==='pure'||type==='drip'){
          if(type==='pure'){
            p(k.moon,metal,0,1.04,0,1.34,1.34,4,gold,.18,-PI/2)
            p(k.moon,metal,0,3.18,-.58,1.55,1.54,.59,gold,.29)
            p(ticks,metal,0,3.18,-.61,1.1,1.1,1.14,ivory)
            rim(0,3.18,-.62,1.714)
            for(const s of both)round(.89*s,1.42,-.62,.148,1.63,jade)
            for(let j=0;j<3;j++){
              const b=1.64+.76*j,w=1.01-.24*j
              p(k.basin,metal,0,b-.58,0,w,.65,w,bronze)
              round(0,b,0,1.14*w,.07,0x54d0ca,m.tide)
              for(let i=0;i<4;i++)local(stream,m.tide,0,b,0,.41,.76,w*1.19,0x6ad2d4,i*PI/2+j*.6)
            }
            round(0,2.1,0,.146,2.57,gold)
            p(gem,m.glow,0,3.62,0,.27,.61,.28,water)
          }else{
            round(0,2.73,-1.07,.29,4.19,jade)
            for(const b of [1.21,3.71,4.73])round(0,b,-1.07,.38,.18,bronze)
            p(drum,metal,0,4.68,-.48,.26,1.57,.26,bronze,0,PI/2)
            round(0,4.51,.19,.29,.53,gold)
            // A pivoted brass scale frames the drip and its catch basin.
            for(const s of both){
              round(s*1.25,2.17,-.44,.073,2.79,bronze)
              round(s*1.25,1.15,-.44,.212,.65,jade)
              p(chain,metal,s*1.26,2.34,-.44,.77,.642,.77,gold)
              p(gem,m.glow,s*1.25,2.11,-.44,.168,.31,.19,water)
            }
            rim(0,3.37,-.41,1.27)
            p(ticks,metal,0,3.37,-.41,.91,.91,.94,ivory)
            p(k.basin,metal,0,.83,.19,.71,.61,.71,gold)
            round(0,1.45,.19,.75,.06,jade,m.tide)
            for(let i=0;i<6;i++)p(gem,m.glow,0,4.16-.069*(i+1)**2,.19,.129,.132+.024*i,.145,water)
            for(const w of [.21,.38,.62])p(hoop,m.tide,0,1.496,.19,w,w,.43,silver,0,PI/2)
          }
        }else if(type==='sluicewheel'){
          for(let i=-1;i<=1;i++){
            bar(i*.87,1.88,0,.78,2.17,.29,iron)
            p(stream,m.tide,i*.87,2.01,.15,.55,1.21,.93,0x6adbcc)
          }
          bar(0,2.16,0,3.47,.22,.56,gold)
          for(const s of both){
            rail(1.46*s,2.92,0)
            light(1.46*s,3,0)
          }
          drumWheel(0,3.24,0,1.18)
          for(const s of both){
            local(elbow,metal,1.29*s,2.17,-.49,1.057,1.784,.981,jade,s>0?PI:0)
            for(const b of [2.94,3.51])round(s*1.29,b,-.49,.324,.173,gold)
          }
          p(spectrum,metal,0,3.21,.23,1.623,1.621,1.19,gold)
          p(k.moon,metal,0,4.829,-.122,.36,.39,.44,gold)
        }else{
          round(0,1.13,0,.97,.79,jade)
          round(0,1.49,0,1.16,.19,gold)
          if(type==='bollard'){
            round(0,2.26,0,.65,1.53,bronze)
            for(let j=0;j<6;j++)p(hoop,m.plain,0,1.71+j*.147,0,.71,.71,1.07,ivory,0,PI/2)
            round(0,2.86,0,1.03,.23,gold)
            for(let i=0;i<4;i++){
              const a=i*PI/2
              local(cube,metal,1.07*sin(a),2.72,1.07*cos(a),.194,.176,1.51,bronze,a)
              round(1.49*sin(a),2.74,1.49*cos(a),.13,.46,gold)
              local(chain,metal,1.49*sin(a),1.12,1.49*cos(a),1.26,.834,1.22,gold,a)
            }
            light(0,3.04,0)
          }else{
            round(0,2.04,0,.152,1.28,gold)
            for(let i=0;i<3;i++)local(hoop,metal,0,3.07,0,1.39,1.39,.97,i?gold:bronze,i*PI/3,.53+i*.32)
            p(orb,metal,0,3.07,0,.87,.87,.87,jade)
            for(const s of both)p(hoop,metal,0,3.07+s*.37,0,.79,.79,.54,gold,0,PI/2)
            p(k.moon,metal,0,3.07,.93,.37,.37,.34,gold)
            if(type==='cistern'){
              for(let i=0;i<5;i++){
                const a=i*PI*.4
                local(stream,m.tide,0,1.63,0,.31,.82,1.39,0x72decc,a)
                p(k.archivolt,metal,(i-2)*.704,3.61,-.894,.327,.763,.251,gold)
                p(stream,m.tide,(i-2)*.704,3.79,-.894,.447,2.977,.72,0x68acb2)
              }
              for(const s of both)rail(1.68*s,4.47,-.91)
              for(const b of [3.53,4.34])bar(0,b,-.91,3.73,.19,.317,bronze)
            }
          }
        }
        break
      }
      case 'backgate':case 'lock':{
        for(const s of both){
          round(1.44*s,2.13,0,.31,4.21,type==='lock'?jade:bronze)
          for(const b of [.27,1.61,3.49,4.14])round(1.44*s,b,0,.42,.14,gold)
          light(1.44*s,4.3,0)
          p(chain,metal,s*.98,1.44,.36,1.26,1.55,1.38,bronze)
        }
        bar(0,.11,0,3.84,.22,1.64,slate)
        bar(0,4.17,0,3.62,.26,.46,oak)
        p(bars,metal,0,2.08,0,.91,1.36,1.43,silver)
        for(const b of [.56,2.02,3.41])bar(0,b,.09,2.82,.137,.21,bronze)
        if(type==='backgate'){
          for(const s of both){
            drumWheel(.69*s,1.93,.36,.56)
            p(drum,metal,.67*s,3.33,.33,.243,.52,.243,bronze,0,PI/2)
            p(chain,metal,.67*s,2.47,.51,.81,.462,.86,gold)
          }
          bar(0,1,.292,2.81,.163,.151,gold)
          for(let j=-3;j<=3;j++)p(cap,metal,.371*j,.644,.291,.11,.69,.112,bronze,PI)
          bar(0,3.04,.34,2.78,.17,.16,gold,.24)
        }else{
          rim(0,2.97,.36,.72)
          bar(0,1.94,.47,1.91,1.39,.81,gold)
          p(disc,m.plain,0,2.08,.89,.24,.24,1,ink)
          bar(0,1.83,.88,.19,.61,.08,ink)
        }
        break
      }
      case 'sacks':case 'cot':case 'lampstone':{
        if(type==='cot'){
          for(const s of both){
            bar(0,.48,s*.86,3.69,.23,.19,oak)
            for(const j of both)rail(j*1.67,.71,s*.86)
          }
          bar(0,.69,0,3.36,.35,1.67,0xc79b71,0,m.plain)
          bar(.31,.91,0,2.14,.17,1.74,jade,0,m.plain)
          for(const a of [-.62,1.23])bar(a,.99,0,.052,.051,1.79,gold)
          p(orb,m.plain,-1.14,1.01,0,.44,.17,.76,ivory)
          light(1.49,.87,-.59)
          for(const s of both){
            rail(s*1.63,3.47,-.816)
            bar(1.38*s,3.19,-.793,.112,.851,.117,gold,s*.74)
          }
          bar(0,3.43,-.803,3.51,.24,.22,oak)
          p(silk,m.plain,0,1.82,-.729,2.89,1.58,1,0x166279)
          p(k.moon,metal,0,2.64,-.61,.551,.55,.26,gold)
          for(let i=-1;i<=1;i++)bar(i*.51,.63,.856,.39,.47,.121,0x347585,0,m.plain)
          p(drum,m.plain,1.099,1.19,.122,.191,.94,.191,0xca906a,0,PI/2)
          for(const s of both)p(hoop,metal,1.099,1.19,.122+.312*s,.192,.192,.54,bronze)
        }else if(type==='sacks'){
          bar(0,.16,0,3.84,.32,2.26,oak)
          for(const s of both){
            rail(s*1.54,4.53,-.811)
            bar(s*1.17,4,-.81,.131,1.08,.136,bronze,s*.71)
            light(s*1.54,.34,.811)
          }
          bar(0,4.51,-.81,3.53,.26,.24,oak)
          bar(.77,4.46,-.27,.137,.18,1.31,bronze)
          p(chain,metal,.77,3.592,.22,.96,.472,.91,gold)
          p(orb,m.plain,.77,3.117,.22,.504,.52,.561,0xa97246)
          p(hoop,metal,.77,3.518,.22,.324,.324,1,gold,0,PI/2)
          p(hoop,metal,.77,3.067,.22,.507,.561,.83,ivory,0,PI/2)
          for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
            const a=(i+j/2-1)*1.18,b=.84+j*.88
            p(orb,m.plain,a,b,0,.62,.58,.78,j===1?0xb17c45:0xd8bc82)
            round(a,b+.52,0,.196,.22,bronze)
            p(cap,m.plain,a,b+.72,0,.28,.27,.28,ivory,PI)
            p(k.star,metal,a,b,.79,.17,.21,.24,bronze)
          }
        }else{
          for(let j=0;j<5;j++){
            const a=.16*j
            local(k.slab,m.edge,0,.28+j*.49,0,3.17,.46,1.73,j%2?slate:silver,a)
            for(const s of both){
              local(cube,metal,.842*s*sin(a),.29+j*.49,.842*s*cos(a),2.86,.103,.145,j%2?bronze:gold,a)
              for(const v of [-1,0,1])local(gem,metal,.898*s*sin(a)+v*cos(a),.29+j*.49,.898*s*cos(a)-v*sin(a),.098,.19,.094,ivory,a)
            }
          }
          light(-.93,2.51,0)
          light(.93,2.51,0)
        }
        break
      }

      case 'fishlight':{
        shrine()
        round(0,.7,0,1.47,.11,0x26847e,m.tide)
        for(const s of both){
          rail(s*1.26,4.49,-.12)
          p(chain,metal,s*.85,2.52,-.12,1,.91,1,gold)
          p(k.basin,metal,s*.85,2.12,-.12,.48,.55,.49,gold)
          light(s*.85,2.56,-.12)
          p(orb,metal,s*.63,1.14,.64,.53,.23,.21,bronze,s*.24)
          p(gem,metal,s*1.27,1.26,.62,.28,.32,.12,gold)
          p(gem,m.glow,s*.32,1.23,.79,.058,.056,.06,lit)
        }
        bar(0,4.29,-.12,3.3,.13,.16,gold)
        p(hoop,metal,0,1.84,0,.62,.62,.91,bronze,0,PI/2)
        p(gem,m.glow,0,2.09,.18,.29,.93,.26,fire)
        break
      }
      case 'lead':{
        bar(0,.16,0,3.86,.32,1.59,slate)
        for(const j of [-1,0,1]){
          const a=1.19*j,b=j?0:.33
          for(const s of both){
            round(a+s*.23,.99,0,.16,1.43,iron)
            bar(a+s*.23,.498,.12,.345,.35,.69,bronze)
            round(a+s*.23,.76,0,.194,.144,gold)
            p(orb,metal,a+s*.43,2.57,0,.21,.312,.311,bronze)
            round(a+s*.448,1.65,0,.184,.21,gold)
            round(a+s*.448,1.47,0,.141,.234,iron)
            bar(a+.178*s,2.16,.31,.078,.94,.064,gold,s*.31)
            p(ribbon,metal,a+s*.33,2.29,-.19,.141,.94+b,.16,bronze)
          }
          p(k.cuirass,metal,a,1.46,0,.21,.24,.25,slate)
          p(k.star,metal,a,2.29,.368,.124,.153,.17,ivory)
          round(a,2.79,0,.24,.61,bronze)
          round(a,3.63+b,0,.267,.124,gold)
          for(const s of both)p(drum,metal,a+s*.45,3.13+b,0,.148,.19,.148,gold,PI/2)
          p(orb,metal,a,3.14+b,0,.49,.54,.51,bronze)
          p(drum,metal,a,3.17+b,.45,.26,.18,.26,gold,0,PI/2)
          p(disc,m.glow,a,3.17+b,.56,.21,.21,1,lit)
          p(bars,metal,a,3.17+b,.58,.131,.137,.72,iron)
          for(const y of [1.47,2.71])round(a,y,0,.48,.094,gold)
          for(const s of both)round(a+.45*s,2.06,0,.132,1.15,slate)
        }
        break
      }

      case 'rocker':case 'counterweight':case 'pipe':case 'twin':case 'chute':case 'spill':case 'split':case 'outfall':case 'rust':case 'crypt':case 'cascade':{
        // A common sill carries either the mill linkage, the outfall troughs or a gate.
        bar(0,.16,0,3.91,.32,3.17,slate,0,m.edge)
        bar(0,.36,0,3.84,.12,3.09,bronze)
        for(const s of both){
          for(const j of both){
            const a=1.68*s,c=1.26*j
            round(a,.71,c,.19,.62,gold)
            if(type!=='counterweight'||j<0)p(k.garnet,m.glow,a,1,c,.089,.31,.105,lit)
          }
          bar(s*1.68,.56,0,.16,.29,2.53,jade)
        }
        if(type==='rocker'||type==='counterweight'||type==='pipe'){
          for(const s of both){
            const b=type==='counterweight'?4.53:3.68+s*.61
            round(s*1.27,1.29,0,.47,1.67,jade)
            for(const j of [.64,1.81,2.11])round(s*1.27,j,0,.51,.13,gold)
            if(type==='pipe'){
              local(elbow,metal,s*1.27,2.14,0,.97,1.23+s*.21,1.13,bronze,s>0?PI:0)
              round(s*.49,3.91+s*.29,0,.33,.17,gold)
            }else{
              round(s*1.26,(b+1.83)/2,0,.13,b-1.83,silver)
              p(drum,metal,s*1.26,b,.08,.26,.57,.26,gold,0,PI/2)
            }
          }
          if(type==='counterweight'){
            // The axle and both hanging stones must read separately from the door.
            p(drum,metal,0,4.53,.074,.58,2.67,.58,bronze,PI/2)
            for(let j=-4;j<=4;j++)local(hoop,metal,.213*j,4.53,.074,.614,.614,1.36,gold,PI/2)
            for(const s of both){
              rail(s*1.58,5.47,-.51)
              const a=.583*s,b=3.021+s*.194
              for(const side of both){
                const low=b+.57,high=4.55
                p(chain,metal,a+side*.269,low,.66,.88,(high-low)/2,.88,gold)
              }
              bar(a,b,.61,1.016,1.24,.74,slate,0,m.edge)
              for(const j of both){
                bar(a,b+.49*j,.61,1.075,.109,.8,gold)
                bar(a+j*.37,b,1.029,.096,1.23,.107,bronze)
              }
              p(k.star,metal,a,b,1.027,.249,.312,.29,gold)
              light(s*1.68,1.056,1.26)
            }
            bar(0,5.41,-.47,3.73,.34,.29,oak)
            bar(0,1.041,1.157,2.45,1.28,.119,wine,0,m.plain)
            for(const s of both){
              bar(1.184*s,1.041,1.231,.063,1.28,.042)
              bar(0,1.041+.59*s,1.231,2.4,.056,.042)
              for(const j of both)bar(s*.491+j*.103,1.045,1.232,.035,.4,.032,gold,j*.54)
              p(k.basin,metal,s*.491,.698,1.242,.215,.142,.208,gold)
            }
            bar(0,1.032,1.24,.066,.866,.064)
            bar(0,1.216,1.24,1.237,.065,.068)
            p(gem,metal,0,1.49,1.24,.097,.119,.056,ivory)
            local(drum,metal,1.551,4.53,.074,.53,.17,.53,jade,0,0,PI/2)
            local(hoop,metal,1.658,4.53,.074,.519,.519,1.25,gold,PI/2)
            for(let i=0;i<4;i++)local(cube,metal,1.694,4.53,.074,.058,.972,.057,gold,0,PI*i/4)
          }else if(type==='rocker'){
            bar(0,3.68,0,3.95,.38,.44,oak,.451,m.plain)
            bar(0,3.68,.24,3.89,.08,.05,gold,.451)
            bar(0,2.15,0,.53,3.41,.64,jade)
            drumWheel(0,2.31,.53,1.04)
          }else{
            bar(0,3.91,0,.72,.63,.52,bronze)
            drumWheel(0,2.9,.29,.81)
          }
        }else if(type==='rust'||type==='crypt'){
          const stain=type==='rust'?0x9a3f1b:slate
          for(const s of both){
            round(s*1.53,2.61,-.76,.29,4.52,stain)
            for(const b of [.71,2.18,4.79])round(s*1.53,b,-.76,.37,.18,gold)
            p(chain,metal,s*1.37,1.11,-.29,1.17,1.96,1.27,bronze)
            light(s*1.54,4.91,-.76)
          }
          bar(0,4.61,-.76,3.21,.53,.61,stain)
          p(bars,metal,0,2.39,-.68,1.01,1.34,2.61,stain)
          for(const b of [.84,1.46,3.67])bar(0,b,-.53,3.09,.17,.14,bronze)
          if(type==='crypt'){
            bar(0,2.86,-.38,1.93,3.28,.16,0x631942,0,m.plain)
            p(k.crownMark,metal,0,3.73,-.229,.61,.57,.25,gold)
            for(const s of both){
              p(chain,metal,-1.32*s,1.41,.01,.93,1.54,.89,gold,s*-.41)
              bar(s*1.18,.936,.67,.49,1.17,.51,slate)
              light(s*1.18,1.53,.67,violet)
            }
            rim(0,2.77,-.12,.96)
            p(k.moon,m.glow,0,2.77,.058,.688,.703,.34,water)
          }else drumWheel(.17,2.76,-.21,1.17)
          round(0,.72,.65,.81,.63,jade)
          round(0,1.09,.65,.91,.17,gold)
          p(hoop,metal,0,1.25,.65,.59,.59,1.31,gold,0,PI/2)
          p(gem,m.glow,0,1.24,.65,.32,.21,.32,lit)
        }else{
          const sand=type==='chute',n=type==='twin'||type==='split'?2:type==='outfall'?4:3
          const w=3.21/n
          for(let i=0;i<n;i++){
            const a=w*(i-(n-1)/2),b=type==='cascade'?3.44-.61*i:sand?2.47:3.41
            bar(a,.57,0,w-.12,.31,2.61,iron)
            bar(a,.73,0,w-.17,.069,2.32,sand?ivory:jade,0,sand?m.edge:m.tide)
            for(const s of both)bar(a+s*w*.46,.65,0,.087,.46,2.73,gold)
            if(sand){
              p(cube,m.plain,a,1.63,-.2,w-.21,.16,2.79,0xd9a470,0,.696)
              for(const s of both)p(cube,metal,a+s*w*.41,1.74,-.2,.084,.36,2.86,bronze,0,.696)
              for(let j=0;j<4;j++)p(gem,m.stone,a+.15*sin(j*5),.942+j*.52,.881-j*.6,.161,.161,.212,ivory)
            }else{
              const radius=w*.38
              p(drum,metal,a,b,-.88,radius,.92,radius,bronze,0,PI/2)
              rim(a,b,-.41,radius)
              p(stream,m.tide,a,b,-.34,w*.66,b-.73,.94,0x81eade)
              p(hoop,m.tide,a,.81,.61,w*.36,.49,.84,silver,0,PI/2)
            }
            bar(a,(b+.46)/2,-1.23,w-.17,b-.46,.24,jade)
          }
          bar(0,4.07,-1.19,3.51,.31,.41,oak)
          for(const s of both){
            rail(s*1.55,4.41,-1.19)
            light(s*1.55,4.47,-1.19)
          }
          if(type==='twin'){
            for(const s of both){
              local(elbow,metal,s*.763,4.09,-1.17,.62,.712,.64,jade,s>0?PI:0)
              p(drum,metal,s*.774,1.87,.09,.46,2.25,.467,bronze)
              for(const h of [.822,1.19,2.664,2.978])round(s*.774,h,.08,.55,.147,gold)
              p(bars,metal,s*.774,1.931,.594,.34,.724,.94,gold)
              p(drum,metal,s*.774,3.636,-.495,.146,.617,.151,gold,0,PI/2)
            }
          }else if(type==='spill'){
            for(const s of both){
              local(elbow,metal,s*1.07,4.02,-1.17,.89,1.13,1.04,jade,s>0?PI:0)
              round(1.07*s,4.4,-1.17,.295,.154,gold)
              p(chain,metal,.82*s,1.07,.87,1,1.43,1,bronze)
              p(drum,metal,.82*s,3.69,-.02,.092,1.93,.092,bronze,0,PI/2)
            }
            drumWheel(0,4.79,-.79,.71)
          }else if(type==='outfall'){
            for(const s of both)drumWheel(s*.84,4.61,-.73,.583)
            p(bars,metal,0,1.11,.91,1.13,.23,.95,bronze)
          }else if(type==='split'){
            p(bars,metal,0,1.21,.91,1.13,.31,.95,gold)
            for(const s of both){
              local(elbow,metal,s*1.21,4.19,-1.21,.96,.68,.84,jade,s>0?PI:0)
              round(s*1.21,4.59,-1.21,.291,.15,gold)
            }
            drumWheel(0,4.33,-.67,.67)
          }else if(sand)for(let j=-1;j<=1;j++)drumWheel(j*1.07,3.14,-.82,.39)
          else drumWheel(0,4.57,-.79,.77)
        }
        break
      }
      case 'jaw':case 'keel':case 'dragon':case 'tail':case 'fins':case 'scales':case 'krill':{
        shrine()
        round(0,.7,0,1.47,.12,0x4dd9d2,m.tide)
        if(type==='tail'||type==='fins'){
          for(const s of both){
            local(fin,metal,0,2.44,0,1.87,1.77,1.24,0x498c92,s>0?0:PI)
            local(finEdge,metal,0,2.44,0,1.87,1.77,1.24,gold,s>0?0:PI)
          }
          if(type==='tail'){
            p(stem,metal,0,.69,0,.89,1.82,.73,jade)
            for(let i=0;i<7;i++)local(stream,m.tide,0,2.39,0,.23,1.66,1.27,0x91d9cd,i*PI*2/7)
          }else{
            round(0,2.28,0,.11,3.32,bronze)
            p(gem,m.glow,0,4.06,0,.147,.34,.15,lit)
            for(const s of both)local(fin,metal,0,1.34,0,1.37,1.23,.94,silver,s>0?0:PI)
          }
        }else if(type==='scales'){
          for(let j=0;j<5;j++)for(let i=-2;i<=2;i++){
            const a=.51*i+(j%2?.13:-.13),b=1.18+.53*j,c=.24-.17*a*a
            p(k.escutcheon,metal,a,b,c,.29,.83,.07,gold)
            p(k.escutcheon,metal,a,b+.084,c+.02,.242,.73,.059,(j+i)%2?jade:silver)
          }
          for(const s of both){
            rail(1.43*s,4.21,-.46)
            light(1.19*s,.69,.94)
          }
          bar(0,3.99,-.21,2.96,.26,.48,gold)
          p(k.moon,metal,0,4.6,0,.63,.64,.49,gold)
        }else if(type==='krill'){
          rim(0,2.52,-.39,1.72)
          p(ticks,metal,0,2.52,-.42,1.067,1.067,1,bronze)
          for(const s of both){
            round(s*1.23,1.36,-.39,.121,1.37,jade)
            light(s*1.19,.74,.61)
          }
          for(let i=0;i<9;i++){
            const b=3.23-.076*i*i+.29*i,a=(i-4)*.36,w=.42-.025*i
            p(orb,metal,a,b,0,w,w*1.19,w,i%2?0xff6532:0xac2c1a)
            local(hoop,metal,a,b,.01,w*1.05,w*1.22,1,gold,PI/2,0,0,33)
            if(i<7)for(const s of both)local(fang,metal,a,b,0,.44,.59,.47,bronze,s*1.23,PI)
          }
          for(const s of both){
            p(gem,m.glow,-1.52,3.39,.32*s,.147,.15,.15,fire)
            local(fang,metal,-1.42,3.47,.16*s,.61,.86,.31,gold,.43*s)
          }
          for(let i=0;i<5;i++)p(gem,m.glow,.58*cos(i*2.51),1.04,1.09*sin(i*2.51),.12,.36,.12,lit)
        }else{
          const dragon=type==='dragon'||type==='keel'
          for(let j=-3;j<=3;j++){
            const a=.439*j,h=1.34-.062*j*j
            p(orb,metal,a,1.59+.07*j,0,.32,.31,.33,ivory)
            for(const s of both)local(fang,metal,a,1.41+.07*j,0,h*.91,h,1.21,ivory,s*PI/2)
          }
          for(const s of both){
            round(1.19*s,1.19,0,.097,1.04,gold)
            p(orb,metal,-1.34,1.88,s*.35,.59,.49,.37,ivory)
            p(orb,m.plain,-1.53,1.95,s*.64,.17,.18,.12,ink)
            if(dragon){
              local(fang,metal,-1.27,2.13,s*.35,.57,.76,.81,gold,s*.55)
              p(gem,metal,-1.781,1.69,s*.274,.352,.226,.304,ivory,.4)
              p(gem,m.glow,-1.543,1.95,s*.761,.102,.088,.074,water)
            }
            else local(fang,metal,-1.18,1.48,.23*s,.53,1.08,.71,silver,s*1.46)
          }
          light(.96,.66,1)
          if(type==='keel'){
            p(hoop,metal,0,2.72,-1.19,1.32,1.44,1.42,gold)
            for(const s of both){
              rail(1.28*s,4.87,-1.27)
              standard(s*.97,2.37,-1.21,.76,2.51)
            }
            bar(0,4.81,-1.29,3.06,.24,.29,bronze)
            p(k.crownMark,metal,0,3.87,-1.17,.81,1.14,.18,gold)
          }
        }
        break
      }
      case 'rift':case 'drill':case 'drift':case 'broken':case 'crane':case 'sled':case 'shipyard':case 'cradle':{
        for(const s of both){
          bar(0,.16,s*.79,3.83,.32,.31,oak,0,m.plain)
          bar(s*1.31,.41,0,.35,.27,2.41,bronze)
          for(const j of both)round(s*1.31,.58,j*.79,.116,.14,gold)
        }
        if(type==='broken'){
          // The split sheave has torn free of its timber cradle.
          for(const s of both){
            bar(-1.39,1.77,s*.74,.31,2.87,.33,oak,.087,m.plain)
            bar(.09,2.93,s*.74,3.54,.31,.29,oak,-.34,m.plain)
            bar(1.07,1.37,s*.74,.24,2.04,.23,oak,-.19,m.plain)
            bar(-1.47,2.94,s*.74,.43,.21,.44,gold)
            bar(-1.57,3.58,s*.74,.43,.21,.44,gold)
            bar(-.89,1.73,s*.74,.22,2.47,.22,bronze,-.42)
            p(gem,m.plain,1.15,2.44,s*.74,.114,.46,.109,oak,-.39)
            bar(.36,.679,s*.78,1.96,.147,.165)
            bar(.49,1.62,s*.78,1.93,.126,.12,bronze,-.29)
            for(let i=-2;i<=2;i++)bar(.49+.38*i,1.16-.056*i,s*.78,.084,.92-.11*i,.084,iron,-.12)
          }
          bar(-1.19,3.69,0,.23,.21,1.87,gold)
          p(chain,metal,-.74,1.27,.89,1.17,1.39,1.13,bronze,.18)
          for(let j=0;j<4;j++)p(hoop,m.plain,.29,.71+.14*j,-.11,.69,.69,1.43,ivory,0,PI/2)
          drumWheel(-.99,2.84,.83,.57)
          p(arc,metal,.79,1.42,.83,.78,.78,1.21,bronze,1.51)
          for(let j=0;j<3;j++)bar(.89,1.4,.84,.082,1.48,.09,gold,.99*j)
          light(-1.04,.64,-.19)
        }else if(type==='crane'||type==='shipyard'){
          for(const s of both){
            bar(-1.11,2.41,s*.76,.31,4.53,.27,oak,0,m.plain)
            bar(-.34,3.76,s*.76,.22,2.6,.19,bronze,-.72)
            bar(0,4.67,s*.76,3.83,.29,.23,oak,.16,m.plain)
            for(const b of [.9,2.11,4.46])bar(-1.11,b,s*.76,.41,.139,.38,gold)
          }
          bar(1.49,4.93,0,.28,.29,1.89)
          drumWheel(-1.11,2.36,.82,.72)
          if(type==='shipyard'){
            p(hull,m.plain,.09,1.42,0,.89,1,.87,oak)
            for(const s of both){
              bar(.25*s,4.55,0,.169,.13,1.73,bronze)
              bar(.25*s,3.98,0,.051,1.19,.06,gold)
              light(.25*s,2.61,0)
              local(gunwale,metal,.09,1.42,0,.89,1,.87,gold,s<0?PI:0)
              p(chain,metal,s*1.23,2.34,0,1,1.19+s*.12,1,gold)
              light(s*1.14,2.42,.17)
            }
          }else{
            p(drum,metal,1.38,4.95,0,.351,1.57,.351,bronze,0,PI/2)
            for(const s of both)p(chain,metal,1.32,2.66,s*.26,1.17,1.22,1.21,gold)
            round(1.32,2.63,0,.33,.47,jade)
            for(const b of [2.39,2.87])round(1.32,b,0,.357,.1,gold)
            p(hook,metal,1.32,2.4,0,1.04,1.15,1.27,silver)
            p(gem,metal,1.75,1.33,0,.126,.37,.137,silver)
            light(-1.11,3.64,.76)
          }
        }else if(type==='drill'){
          for(const s of both){
            bar(-.89,1.31,.72*s,.55,2.13,.34,jade)
            drumWheel(.96,1.08,s*.62,.63)
          }
          p(drum,metal,-.76,2.49,0,.65,1.83,.65,bronze,-1.83)
          p(cap,metal,.92,2.03,0,.57,2.01,.57,silver,-1.83)
          for(const a of [-1.43,-.27])p(drum,metal,a,2.29-a*.265,0,.719,.173,.719,gold,-1.83)
          const bit=tube(Array.from({length:49},(_,j)=>{
            const t=j/48,w=.587-.54*t
            return [1.87*t,w*cos(31*t),w*sin(31*t)]
          }),.087,5,82)
          p(bit,metal,.025,2.27,0,1,1,1,gold,-.26)
          p(drum,metal,-.89,3.34,0,.22,1.01,.22,jade)
          light(-.89,3.89,0)
        }else if(type==='drift'){
          p(trunk,m.plain,0,.6,0,1,1,1,oak)
          for(let i=0;i<6;i++){
            const a=i*PI/3
            local(fang,m.plain,.53*sin(a),1.31,.04,1.24, .399+.328*(i%3),1,0xa7643b,a,0,-.17)
            p(gem,m.plain,.83*sin(a),1.34,.77*cos(a),.13,.26,.12,0x638444)
          }
          for(const s of both){
            local(fang,m.plain,.39*s,1.47,0,.55,.78,1.27,oak,s>0?0:PI,0,-.48)
            local(fang,metal,.39*s,1.47,.11,.55,.78,.36,gold,s>0?0:PI,0,-.48)
            light(s*1.32,.52,.97)
          }
        }else if(type==='rift'){
          bar(0,.54,0,3.47,.12,1.42,jade,0,m.tide)
          for(const s of both)for(let j=-2;j<=2;j++){
            const w=.41+.18*cos(3*j+s)
            p(gem,metal,j*.68,.72,s*.67,.46,w,.38,j%2?slate:silver,s*.36)
            if(!(j%2))p(gem,m.glow,j*.68,.63,s*.36,.067,w,.07,lit)
          }
          rail(1.47,3.22,-.86)
          drumWheel(1.24,2.48,-.56,.49)
          bar(.24,2.57,-.97,2.86,.16,.26,oak,.36)
          p(chain,metal,-.83,.83,-.94,1,.69,1,bronze)
          light(-.83,.72,-.94)
        }else{
          p(hull,m.plain,0,.57,0,1,1,1,oak)
          for(const s of both)local(gunwale,metal,0,.57,0,1,1,1,gold,s<0?PI:0)
          for(let i=-3;i<=3;i++){
            const a=i*.46,b=1.31-.086*i*i
            if(type==='cradle')for(const s of both)local(fang,metal,a,.61,0,b,.83*b,.89,bronze,s*PI/2)
            else bar(a,1.23,0,.13,.12,1.08*b,oak)
          }
          if(type==='sled'){
            for(const s of both)rail(s*1.65,2.7,.61)
            bar(0,2.46,.61,3.56,.27,.27)
            drumWheel(-.91,2.31,.71,.69)
          }
        }
        break
      }
      case 'resonator':case 'diving':case 'sunk':case 'hourglass':case 'firecage':case 'incense':case 'canopy':case 'grotto':case 'forgotten':{
        shrine()
        const bellRoom=type==='sunk'||type==='diving',heated=type==='firecage'||type==='incense'
        if(!heated)round(0,.71,0,1.45,.17,0x44a29f,m.tide)
        if(type==='resonator'){
          for(const s of both){
            rail(s*1.41,5.1,-.27)
            light(s*1.17,.67,.81,violet)
          }
          bar(0,4.97,-.26,3.26,.27,.23)
          p(bell,metal,0,2.54,-.27,1.34,1.57,1.26,bronze)
          for(const [b,w] of [[2.79,1.31],[3.31,1.02],[4.51,.685]])round(0,b,-.27,w,.088,gold)
          p(drum,metal,0,2.78,-.27,1.06,.15,1.06,ink)
          round(0,2.26,-.27,.104,1.31,gold)
          p(orb,metal,0,1.49,-.27,.41,.42,.43,bronze)
          for(let j=0;j<3;j++)p(hoop,m.glow,0,1.13+j*.37,-.27,1.09-.193*j,1.09-.193*j,.49,violet,0,PI/2)
          p(k.moon,metal,0,3.88,.66,.41,.438,.53,gold)
        }else if(bellRoom){
          round(-1.29,2.95,-.53,.16,4.84,jade)
          bar(.01,5.31,-.53,3.15,.27,.34,gold)
          bar(-.65,4.75,-.52,.14,1.54,.16,bronze,-.86)
          p(chain,metal,.1,3.71,-.53,1.62,.91,1.63,gold)
          bar(.1,3.79,-.19,.16,.14,.77,gold)
          p(bell,metal,0,.93,0,1.39,1.77,1.39,type==='sunk'?jade:bronze,-.13)
          for(const [b,w] of [[1.16,1.38],[1.74,1.04],[3.13,.81]])p(drum,metal,(b-.93)*.13,b,0,w,.11,w,gold,-.13)
          for(let j=-1;j<=1;j++){
            p(drum,metal,.18+j*.6,2.28,j?.77:.956,.216,.14,.216,gold,0,PI/2)
            p(disc,m.glow,.18+j*.6,2.28,j?.85:1.036,.16,.16,.17,lit)
          }
          light(.97,.71,1.07)
        }else if(type==='hourglass'){
          round(0,.94,0,1.21,.41,bronze)
          for(const s of both){
            round(s*1.04,2.82,0,.107,3.67,gold)
            for(const b of [1.21,2.93,4.57])round(s*1.04,b,0,.183,.14,bronze)
            p(cap,metal,0,2.91+s*.84,0,.94,1.71,.94,0xd59744,s>0?PI:0)
            p(hoop,metal,0,2.91+s*1.46,0,.81,.81,.79,ivory,0,PI/2)
          }
          for(let j=0;j<6;j++)p(orb,m.glow,0,2.62+j*.114,.217,.055,.064,.055,fire)
          for(const s of both){
            bar(s*.98,2.91,.11,.32,.072,.11,bronze)
            p(k.star,metal,s*.98,2.91,.18,.129,.174,.21,ivory)
            for(let j=0;j<7;j++)round(s*1.04,1.41+j*.47,0,.134,.064,ivory)
          }
          p(gem,m.glow,0,2.91,0,.084,.751,.087,fire)
          round(0,4.71,0,1.22,.26,gold)
          p(cap,metal,0,5.23,0,1.21,.94,1.21,bronze)
          p(k.moon,metal,0,5.61,0,.42,.43,.41,gold)
        }else if(heated){
          round(0,1.06,0,.76,.86,bronze)
          p(k.basin,metal,0,1.47,0,1.06,.95,1.06,gold)
          for(let i=0;i<10;i++){
            const a=i*PI/5
            round(1.06*cos(a),3.04,1.06*sin(a),.054,1.94,gold)
            p(gem,m.glow,.61*cos(a),2.48,.61*sin(a),.17,.34+.21*(i%3),.16,type==='incense'?violet:fire)
          }
          p(gem,m.glow,0,2.71,0,.52,1.14,.51,type==='incense'?violet:fire)
          p(cap,metal,0,4.34,0,1.24,.83,1.24,bronze)
          lanterns.push(V(x,y+2.92,z))
        }else if(type==='grotto'){
          for(let j=0;j<11;j++){
            const a=j*.589,u=1.36*sin(a),v=1.36*cos(a),rise=1.06-.74*cos(a)
            p(gem,m.edge,u,.72+rise*.651,v,.51,rise,.49,j%2?slate:silver,-.17*sin(a))
            p(gem,m.glow,.85*u,.96,.85*v,.142,.21,.15,water)
          }
          for(let j=0;j<7;j++){
            const a=j*PI*2/7
            local(fang,m.tide,0,.81,0,1.17,1.29,1.23,0x5aecd2,a)
            p(gem,m.tide,.291*cos(a),3.17,.291*sin(a),.218,1.314+.58*cos(2*a),.218,silver)
          }
          p(k.archivolt,metal,0,1.9,-.87,1.22,2.79,.31,gold)
          for(const s of both)round(1.16*s,1.69,-.87,.206,2.17,jade)
          p(k.moon,metal,0,4.16,-.81,.381,.43,.51,ivory)
        }else if(type==='canopy'){
          for(const s of both)for(const j of both){
            const a=1.11*s,c=1.11*j
            round(a,2.36,c,.134,3.82,jade)
            for(const b of [.74,3.19,4.21])round(a,b,c,.21,.21,gold)
            if(j>0)p(k.garnet,m.glow,a,2.24,c+.19,.11,.53,.13,lit)
          }
          for(let i=0;i<4;i++){
            const a=i*PI/2
            local(k.archivolt,metal,1.14*sin(a),3.09,1.14*cos(a),1.13,1.52,.29,gold,a)
            local(stream,m.tide,.29*sin(a),3.41,.29*cos(a),.55,2.61,.82,0x58daca,a)
          }
          round(0,4.72,0,1.74,.27,bronze)
          p(cap,metal,0,5.37,0,1.77,1.21,1.77,jade)
          for(let i=0;i<12;i++){
            const a=i*PI/6
            local(cube,metal,.887*sin(a),5.39,.887*cos(a),.052,.067,2.121,gold,a,.617)
            local(k.garnet,m.glow,1.745*sin(a),4.576,1.745*cos(a),.068,.233,.102,i%3?water:violet,a)
          }
          p(gem,metal,0,6.017,0,.133,.339,.133,gold)
          p(k.basin,metal,0,2.93,0,.59,.72,.59,gold)
          round(0,1.91,0,.31,2.58,jade)
          p(gem,m.glow,0,3.82,0,.26,.62,.26,lit)
        }else{
          for(const s of both){
            rail(s*1.46,4.09,-.56)
            light(s*1.24,.75,.81)
          }
          p(k.archivolt,metal,0,1.39,-.42,1.49,3.88,.31,gold)
          p(k.ogive,m.plain,0,1.39,-.49,1.37,3.75,.13,0x532155)
          for(let i=0;i<9;i++){
            const a=2*PI*i/9
            p(gem,metal,.81*cos(a),3+1.21*sin(a),-.27,.34,.71,.09,i%2?silver:slate,a+.23)
          }
          p(hoop,metal,0,2.91,-.13,1.13,1.71,1.43,gold)
          p(gem,m.glow,0,2.79,-.08,.18,.34,.19,violet)
        }
        break
      }
      case 'moonboat':case 'fireboat':case 'medicine':case 'upturned':case 'bier':{
        const overturned=type==='upturned'||type==='bier'
        if(overturned){
          if(type==='bier'){
            for(const s of both){
              rail(s*1.47,4.14,.59)
              rail(s*1.47,4.14,-.59)
              light(1.47*s,2.15,.961)
              p(silk,m.plain,s*1.119,1.42,.74,.707,2.77,.57,0x72102b,.057*s)
              for(const b of [2.57,3.93])bar(s*1.12,b,.813,.76,.094,.083,gold)
              p(k.moon,metal,s*1.14,3.28,.823,.274,.299,.31,ivory)
            }
            bar(0,4.11,0,3.59,.157,1.87,gold)
            for(const s of both)p(cube,m.plain,0,4.47,s*.42,3.36,.127,1.09,0x6d182a,0,s*.626)
            bar(0,4.822,0,3.53,.173,.17,gold)
            p(k.star,metal,0,3.95,.98,.37,.48,.54,gold)
          }else{
            for(const s of both){
              rail(1.47*s,2.83,-.16)
              light(1.42*s,1.71,.18)
            }
            p(hull,m.plain,0,3.98,0,1,1.47,1.32,oak,0,PI)
            for(const s of both)local(gunwale,metal,0,3.98,0,1,1.47,1.32,gold,s<0?PI:0,PI)
            for(let i=-2;i<=2;i++){
              const a=i*.603
              bar(a,3.83-.09*i*i,0,.078,.127,.646,bronze)
              for(const s of both)p(cube,metal,a,3.287-.042*i*i,s*(.72-.082*i*i),.084,1.55-.154*i*i,.091,gold,0,-s*.726)
            }
          }
          bar(0,.37,0,3.37,.73,1.64,slate)
          bar(0,.91,0,3.51,.31,1.81,gold)
          bar(0,1.29,0,3.09,.55,1.48,iron)
          bar(0,1.63,0,3.23,.19,1.59,bronze)
          standard(0,1.77,-.36,2.93,type==='bier'?2.231:1.32,type==='bier'?wine:accent)
          if(type==='bier'){
            bar(0,1.93,.03,2.71,.43,.9,ink)
            bar(0,2.19,.03,2.77,.097,1.01,silver)
            for(const s of both)bar(.94*s,1.969,.03,.126,.58,1.07,gold)
            p(k.moon,metal,0,1.92,.51,.186,.189,.18,gold)
          }else candles(x,y+1.73,z,11,.71)
        }else{
          bar(0,.13,0,3.91,.25,2.14,slate)
          bar(0,.31,0,3.79,.13,2.07,gold)
          bar(0,.39,0,3.64,.07,1.96,0x15877d,0,m.tide)
          p(hull,m.plain,0,.43,0,1,1.21,1.12,oak)
          for(const s of both){
            local(gunwale,metal,0,.43,0,1,1.21,1.12,gold,s<0?PI:0)
            light(s*1.55,1.67,0,type==='moonboat'?violet:fire)
          }
          bar(0,1.21,0,2.6,.13,1.43,oak)
          if(type==='medicine'){
            for(const s of both)for(const j of both)rail(s*1.12,3.04,j*.62)
            bar(0,2.06,-.54,2.37,1.69,.15,iron)
            for(const b of [1.31,2.12]){
              bar(0,b,0,2.31,.11,.94,oak)
              jars(b+.057,.21,4)
            }
            for(const s of both)p(cube,metal,0,3.27,s*.46,2.74,.19,1.27,jade,0,s*.53)
            bar(0,3.61,0,2.96,.14,.16,gold)
            standard(0,2.29,.78,.73,.69,wine)
            bar(0,2.65,.94,.57,.61,.11,0x84381b)
            bar(0,2.65,1.014,.39,.105,.065,ivory)
            bar(0,2.65,1.012,.105,.39,.065,ivory)
            for(let j=-4;j<=4;j++){
              const a=j*.284
              for(const s of both)p(cube,metal,a,3.36,s*.46,.037,.081,1.27,gold,0,s*.53)
            }
          }else{
            p(k.basin,metal,0,1.29,0,.66,.71,.65,gold)
            if(type==='moonboat')p(k.moon,metal,0,2.96,0,1.13,1.16,1.48,gold,.4)
            else{
              p(gem,m.glow,0,2.11,0,.52,1.22,.51,fire)
              for(const s of both){
                rail(.96*s,3.54,-.5)
                rail(.96*s,3.54,.5)
                p(spectrum,metal,0,3.42,s*.54,1.01,1.13,1.31,gold)
                for(let i=-2;i<=2;i++){
                  const a=i*PI/6
                  bar(sin(a),3.42+1.105*cos(a),0,.082,.07,1.14,bronze)
                }
              }
              standard(0,2.06,-.47,1.89,1.41,wine)
              p(k.moon,metal,0,3.81,.54,.43,.44,.48,gold)
            }
          }
        }
        break
      }

      case 'brake':case 'pump':case 'filter':case 'valve':case 'axle':{
        shrine()
        for(const s of both){
          const a=1.24*s
          round(a,2,0,.34,2.83,jade)
          for(const b of [.83,2.71,3.36])round(a,b,0,.42,.16,gold)
          light(a,3.51,0,lit)
          if(type==='brake'){
            local(fang,metal,0,1,.42,1.28,1.59,1.86,gold,s<0?PI:0)
            local(fang,metal,0,1,-.37,1.28,1.59,1.86,bronze,s<0?PI:0)
            for(const h of [1.47,3.62])bar(s*1.034,h,0,.156,.196,1.03,bronze)
            bar(s*.61,4.56,.42,.32,.57,.43,silver,s*.51)
            p(drum,metal,a,2.27,.52,.31,.74,.31,bronze,0,PI/2)
          }
          if(type==='pump')round(a,4.57,-.31,.14,2.56,silver)
          if(type==='filter'&&s>0)p(bars,metal,0,2,.68,.78,.9,1,gold)
        }
        bar(0,1.22,0,2.63,.65,.55,iron)
        if(type==='pump')bar(0,5.44,-.29,3.28,.33,.33,bronze,.17)
        if(type==='axle')p(drum,metal,0,2.17,0,.51,3.74,.51,silver,PI/2)
        if(type==='filter'){
          bar(0,2,.53,2.33,2.33,.13,jade,0,m.tide)
          bar(0,3.22,.59,2.62,.17,.18)
        }else drumWheel(0,2.21,.49,type==='brake'?.84:1.1)
        break
      }
      case 'windlass':case 'winch':case 'hook':case 'net':case 'gate':case 'scale':case 'bell':case 'tongue':{
        const h=type==='bell'?5.24:4.48
        for(const s of both){
          rail(s*1.6,h,0)
          bar(s*1.6,.16,0,.54,.32,1.93,iron)
          bar(s*1.22,h-.54,0,.17,1.21,.21,bronze,-s*.74)
          bar(s*1.6,1.17,.19,.18,.14,.57,gold)
          light(s*1.6,1.23,.37)
        }
        bar(0,h-.11,0,3.87,.3,.42,oak,0,m.plain)
        if(type==='hook'||type==='winch'||type==='windlass'){
          p(drum,metal,0,2.25,0,.51,3.83,.51,bronze,PI/2)
          for(let i=-5;i<=5;i++)local(hoop,metal,i*.18,2.25,0,.56,.56,1.12,ivory,PI/2)
          for(const s of both)local(k.ratchet,metal,s*1.19,2.25,0,2.85,2.85,1.68,gold,PI/2)
          if(type==='hook'){
            bar(0,4.293,.401,.19,.145,.911,gold)
            p(chain,metal,0,1.63,.77,1,1.36,1,gold)
            p(fang,metal,0,1.71,.77,.55,.52,1,silver,PI)
          }else if(type==='windlass'){
            for(const i of both){
              round(i*.823,1.13,.67,.051,1.98,iron)
              bar(i*.823,.24,.6,.91,.49,.89,bronze)
              for(const b of [.16,.38])bar(i*.823,b,.61,.99,.053,.97,gold)
            }
            p(arc,metal,0,4.19,0,1.11,1.16,.81,gold,-.672)
            p(k.moon,metal,0,4.94,.03,.39,.41,.57,gold)
            for(const i of both)p(gem,metal,i*1.57,4.81,.013,.161,.59,.16,silver)
          }else{
            bar(0,3.64,-.12,.23,1.61,.29,bronze)
            drumWheel(0,3.47,.25,.55)
          }
        }else if(type==='net'||type==='gate'){
          if(type==='net'){
            p(web,metal,0,2.59,.071,1,1,1,ivory)
            for(const b of [1.17,4.02])bar(0,b,0,3.32,.118,.177,oak)
            for(let j=-3;j<=3;j++){
              p(orb,metal,j*.411,3.94,.11,.142,.131,.126,gold)
              p(orb,metal,j*.411,1.139,.092,.101,.185,.103,iron)
            }
            p(drum,metal,0,.693,-.34,.35,3.62,.35,bronze,PI/2)
            for(let j=-5;j<=5;j++)local(hoop,metal,j*.207,.693,-.34,.387,.387,1.16,ivory,PI/2)
          }else{
            p(bars,metal,0,2.29,0,.89,1,.72,silver,PI/2)
            p(bars,metal,0,2.29,0,.93,1.44,1.45,silver)
            drumWheel(0,2.23,.23,.71)
          }
        }else if(type==='scale'){
          bar(0,3.29,0,2.74,.14,.13,gold,.11)
          bar(0,3.31,0,.13,2.19,.13)
          for(const s of both){
            p(chain,metal,s*1.16,1.82+s*.13,0,1,.8,1,gold)
            p(k.basin,metal,s*1.16,1.37+s*.13,0,.47,.48,.47,gold)
          }
          table(.97)
          for(let i=-3;i<4;i++)round(.31*i,1.09,0,.14,.23,gold)
        }else{
          p(chain,metal,0,3.46,0,1,.81,1,gold)
          if(type==='bell'){
            p(bell,metal,0,1.56,0,1.33,1.53,1.33,bronze)
            for(const [b,w] of [[1.76,1.33],[2.16,1.05],[3.32,.76]])round(0,b,0,w,.084,gold)
            p(orb,metal,0,1.39,0,.31,.42,.31,gold)
            p(k.moon,metal,0,2.74,.91,.45,.45,.35,gold)
            for(let j=0;j<12;j++){
              const a=j*PI/6
              local(k.star,metal,.934*sin(a),2.24,.934*cos(a),.119,.15,.51,gold,a)
              round(1.21*sin(a),1.91,1.21*cos(a),.076,.27,bronze)
            }
          }else{
            p(hoop,metal,0,3.187,0,1.22,1.21,1.39,gold)
            p(bell,metal,0,3.22,-.41,1.03,.74,1.03,bronze)
            p(cube,metal,0,2.057,.624,1.345,.377,3.416,iron,0,.864)
            p(cube,metal,0,2.199,.767,1.126,.141,3.28,bronze,0,.864)
            p(orb,metal,0,.898,1.653,.664,.228,.57,bronze,0,.864)
            p(k.moon,metal,0,2.379,.819,.412,.383,.44,gold,0,-.707)
            for(const s of both)p(cube,metal,s*.671,2.144,.708,.101,.257,3.467,gold,0,.864)
            bar(0,.229,0,3.62,.461,2.721,slate)
            bar(0,.543,0,3.54,.168,2.62,gold)
          }
        }
        break
      }
      case 'chart':case 'books':case 'apothecary':case 'ticket':case 'ledger':case 'cloth':case 'boots':{
        table()
        for(const s of both)rail(1.58*s,3.94,-.57)
        bar(0,3.87,-.54,3.36,.22,.37)
        bar(0,2.48,-.63,3.12,2.61,.13,iron)
        if(type==='chart'||type==='ticket'||type==='ledger'){
          bar(0,2.63,-.51,2.63,1.99,.09,ivory,0,m.plain)
          for(const s of both)bar(0,2.63+s,-.42,2.86,.11,.16)
          if(type==='ticket'){
            for(const s of both){
              p(silk,m.plain,1.28*s,1.81,-.123,.58,1.92,.61,wine)
              p(k.star,metal,1.28*s,3.46,-.071,.111,.161,.1,gold)
            }
            p(k.archivolt,metal,0,3.319,-.23,1.63,1.49,.28,gold)
            p(k.crownMark,metal,0,4.163,-.161,.37,.49,.31,gold)
            p(bars,metal,0,2.84,-.19,.95,.66,1,bronze)
            bar(0,1.89,-.18,3.18,.14,.17)
            bar(0,3.71,-.27,.15,.17,.78,gold)
            standard(0,2.46,.02,1.16,1.27)
          }else if(type==='ledger'){
            for(let i=0;i<7;i++)bar(0,1.94+.23*i,-.43,2.13,.037,.031,bronze)
            for(const s of both)bar(s*.64,2.62,-.43,.034,1.72,.031,bronze)
            for(let j=-2;j<=2;j++){
              bar(-.82,2.742+j*.23,-.4,.226,.059,.046,ink)
              bar(-.139,2.742+j*.23,-.4,.57+j*.11,.041,.026,j===1?wine:iron)
              p(gem,metal,.762+j*.037,2.742+j*.23,-.383,.057,.079,.024,j===1?wine:jade)
            }
            for(const s of both){
              round(s*1.48,2.53,-.309,.079,2.16,jade)
              for(let j=0;j<8;j++)round(s*1.48,1.881+.19*j,-.309,.103,.047,gold)
            }
          }else{
            p(rose,metal,-.38,2.65,-.4,.41,.41,1,bronze)
            rim(-.38,2.65,-.36,.74,bronze)
            for(let i=0;i<4;i++)bar(.79,2.23+i*.21,-.39,.62,.046,.05,ink)
          }
          bar(0,1.204,.28,1.38,.055,.73,ivory)
          for(const s of both)p(drum,m.plain,.69*s,1.27,.28,.098,.91,.098,ivory,0,PI/2)
          light(-1.32,1.17,.22)
          p(k.urn,metal,1.19,1.17,.28,.91,.81,.91,jade)
        }else{
          for(let j=0;j<3;j++){
            const b=1.17+.89*j
            bar(0,b,-.19,3.11,.097,.83,oak,0,m.plain)
            if(type==='apothecary')jars(b+.05,-.17,5)
            else if(type==='boots')for(let i=-2;i<=2;i++){
              bar(.55*i,b+.36,-.16,.28,.65,.36,i%2?oak:0x345670)
              bar(.55*i,b+.16,.14,.32,.22,.62,i%2?oak:ink)
              bar(.55*i,b+.51,.037,.29,.08,.07)
              bar(.55*i,b+.09,.14,.35,.052,.65,bronze)
              bar(.55*i,b+.648,-.16,.292,.067,.368,gold)
              p(gem,metal,.55*i,b+.387,.054,.062,.104,.053,ivory)
            }
            else if(type==='cloth')for(let i=-2;i<=2;i++)
              p(drum,m.plain,i*.56,b+.34,.12,.244,1.14,.244,[accent,ivory,jade][(i+j+3)%3],0,PI/2)
            else for(let i=-4;i<=4;i++){
              const H=.49+.08*((i*i+j)%4)
              bar(i*.31,b+.05+H/2,-.12,.26,H,.54,[accent,jade,oak][(i+j+6)%3],0,m.plain)
              bar(i*.31,b+.19,.16,.24,.042,.03)
            }
          }
          light(0,3.99,-.52)
        }
        break
      }
      case 'furnace':case 'brazier':case 'wick':case 'shrine':case 'seal':case 'mirror':case 'pearl':case 'moon':{
        shrine()
        if(type==='furnace'){
          round(0,1.81,0,1.24,2.4,iron)
          p(cap,metal,0,3.89,0,1.41,1.99,1.41,bronze)
          round(0,4.83,0,.36,1.65,jade)
          for(const b of [.96,2.81,3.06])round(0,b,0,1.31,.14,gold)
          p(disc,m.glow,0,1.88,1.26,.73,.73,1,fire)
          rim(0,1.88,1.29,.77)
          p(bars,metal,0,1.88,1.32,.38,.41,1,iron)
          light(-1.42,.64,.69)
        }else if(type==='wick'||type==='brazier'){
          const base=type==='wick'?2.17:1.44
          round(0,(base+.65)*.5,0,.61,base-.6,jade)
          for(const h of [.76,base-.07])round(0,h,0,.78,.169,gold)
          p(k.basin,metal,0,base,0,1.09,1,1.09,bronze)
          for(let j=-2;j<=2;j++){
            const h=1.49-.38*Math.abs(j)
            if(type==='wick')round(.36*j,3+h/2,0,.14,h,ivory)
            p(gem,m.glow,.36*j,base+.83+(type==='wick'?h+.2:0),0,.21,type==='wick'?.27:h,.29,fire)
          }
          if(type==='brazier'){
            for(let j=0;j<12;j++){
              const a=j*PI/6
              p(gem,m.glow,.891*cos(a),base+.994,.891*sin(a),.14,.679+.18*cos(j*3),.166,fire)
              round(1.225*cos(a),base+.84,1.225*sin(a),.042,.594,gold)
              local(k.moonLeaf,metal,.69*cos(a),base-.13,.69*sin(a),.24,1.19,.27,gold,PI/2-a,.57)
            }
            for(const b of [base+.78,base+1.061])p(hoop,metal,0,b,0,1.242,1.242,.91,gold,0,PI/2)
          }
          lanterns.push(V(x,y+base+1.21,z))
        }else{
          for(const s of both){
            rail(s*1.41,4.28,-.41)
            light(s*1.22,.66,.83,lit)
          }
          bar(0,4.04,-.39,3.08,.23,.39)
          p(k.basin,metal,0,.64,0,.81,.87,.81,gold)
          rim(0,2.72,0,1.33)
          p(ticks,metal,0,2.72,0,.78,.78,1,gold)
          if(type==='mirror'){
            p(disc,m.tide,0,2.72,0,1.15,1.15,1,0x96c7ce)
            p(k.archivolt,metal,0,3.36,-.24,1.43,1.79,.21,gold)
            for(const s of both){
              p(silk,m.plain,s*1.18,1.56,-.19,.67,2.46,.91,0x62155c,-.076*s)
              bar(s*1.31,2.57,-.071,.66,.11,.14,gold)
            }
            p(k.star,metal,0,4.57,-.21,.33,.53,.42,ivory)
          }
          else if(type==='pearl'){
            p(orb,m.plain,0,2.58,0,.89,.89,.89,ivory)
            p(orb,m.glow,-.294,2.921,.772,.124,.176,.089,0xeffaff)
            for(const s of both)local(hoop,metal,0,2.58,0,1.36,1.26,1.21,gold,0,.87,s*.54)
          }
          else if(type==='seal'){
            p(rose,metal,0,2.72,0,.59,.59,1,silver)
            for(const s of both){
              bar(0,2.65,.19,.15,3.66,.13,bronze,s*.83)
              p(chain,metal,1.35*s,1.42,.29,1.14,1.92,1.08,gold,s*.83)
            }
            p(drum,metal,0,2.66,.412,.382,.14,.382,wine,0,PI/2)
            p(k.crownMark,metal,0,2.69,.5,.228,.29,.24,gold)
          }else{
            p(k.moon,metal,0,2.72,0,1.08,1.08,1,gold)
            p(gem,m.glow,.34,2.72,.08,.32,.52,.32,lit)
            if(type==='shrine')standard(0,1,-.41,2.28,3)
          }
        }
        break
      }
      case 'ebb':case 'well':case 'fall':case 'jet':case 'mist':case 'pool':case 'ice':case 'crystal':{
        shrine()
        round(0,.81,0,1.45,.49,jade)
        round(0,1.06,0,1.53,.13,gold)
        round(0,1.14,0,1.36,.045,0x48dacc,m.tide)
        if(type==='ice'||type==='crystal'){
          for(let i=-3;i<=3;i++){
            const a=i*.39,w=2.19-.42*Math.abs(i)
            const hue=type==='ice'?(i%2?0x9dcfea:0x61b4c4):(i%2?0xeda890:0xffdfca)
            p(gem,metal,a,1.32+w*.61,.38*cos(4*i),.52,w,.53,hue,-a*.42)
            p(gem,m.plain,a,1.43+w*.68,.38*cos(4*i)+.297,.091,w*.471,.227,ivory,-a*.42)
            p(gem,m.glow,a,1.33,.86,.13,w*.31,.17,lit)
          }
        }else if(type==='jet'||type==='pool'){
          round(0,2.12,0,.27,1.98,bronze)
          p(k.basin,metal,0,2.41,0,.72,.82,.72,gold)
          for(let i=0;i<8;i++){
            const a=i*PI/4
            local(fang,m.tide,0,1.09,0,1.22,.86,1.19,0x53cdcb,a)
          }
          if(type==='jet')p(gem,m.glow,0,3.21,0,.31,1.34,.31,water)
        }else{
          for(const s of both){
            rail(1.37*s,4.47,0)
            light(1.37*s,2.27,.34,lit)
          }
          bar(0,4.36,0,3.16,.24,.43)
          if(type==='well'||type==='ebb'){
            p(chain,metal,0,1.76,0,1,1.35,1,gold)
            p(k.urn,metal,0,1.22,0,1.76,1.27,1.76,bronze)
            if(type==='ebb'){
              round(0,1.171,0,1.267,.037,0x031125,m.plain)
              for(let i=0;i<4;i++)p(hoop,metal,0,1.193,0,.44+.257*i,.44+.257*i,.398,i===3?gold:jade,0,PI/2)
              p(drum,metal,0,4.21,0,.31,2.57,.31,bronze,PI/2)
              for(let i=-3;i<=3;i++)local(hoop,metal,.158*i,4.21,0,.34,.34,.64,ivory,PI/2)
              drumWheel(1.09,4.17,.19,.51)
              bar(-.84,2.67,.243,.36,3.12,.111,ivory)
              for(let j=0;j<=12;j++)bar(-.87,1.29+j*.226,.31,j%3?.17:.33,.035,.032,bronze)
            }else drumWheel(0,4.1,0,.57)
          }else if(type==='mist'){
            p(arc,metal,0,3.69,0,1.34,1.54,.81,gold,-.666)
            for(let j=-4;j<=4;j++){
              p(stream,m.tide,.24*j,4.26,-.23,.268,3.16,.611+.126*cos(j),silver)
              p(orb,m.tide,.244*j,1.29,.31,.29,.19+.166*cos(2*j),.29,ivory)
            }
            p(k.moon,metal,0,3.26,.39,.72,.74,.48,ivory)
          }else for(let j=-2;j<=2;j++)p(silk,m.tide,.42*j,1.14,.3*cos(j),.51,3.12,1.2,jade)
        }
        break
      }
      case 'clothboat':case 'sail':case 'ferry':case 'hull':case 'keelpress':case 'vertebra':case 'ribs':case 'wreck':case 'mast':case 'whale':{
        table(.96)
        if(type==='whale'){
          cetacean(2.21,.021,-.326)
          for(const s of both){
            round(.624*s,1.48,0,.083,1.11,gold)
            round(.624*s,1.03,0,.209,.12,bronze)
          }
          bar(0,1.09,0,2.53,.171,.64,ink)
          p(k.moon,metal,0,1.176,.361,.224,.213,.34,gold)
          light(-1.43,.98,.52,lit)
        }else if(type==='keelpress'){
          for(const s of both){
            rail(s*1.57,4.74,-.52)
            p(chain,metal,s*1.21,2.31,-.32,1.17,1.24,1.16,gold)
            for(const v of [-.41,.27,.91]){
              local(fang,m.plain,0,.93,v,1.45,1.26,.76,oak,s>0?0:PI)
              bar(1.14*s,2.31,v,.34,.195,.41,bronze)
            }
          }
          bar(0,4.61,-.51,3.82,.3,.31,oak)
          bar(0,1.04,.27,.29,.22,1.84,gold)
          bar(0,4.17,.22,.31,.23,1.89,bronze)
          drumWheel(0,4.38,-.24,.634)
        }else if(type==='vertebra'){
          for(let i=-2;i<=2;i++){
            const a=.624*i,b=1.64+.11*i
            p(orb,metal,a,b,0,.43,.47,.54,ivory)
            for(const s of both){
              p(gem,metal,a+s*.11,b+.32,s*.68,.197,.31,.658,silver,-.17,.29*s)
              if(i===0)local(fang,metal,.13*s,b+.162,0,.54,1.11,.58,ivory,s>0?0:PI)
            }
            round(a,1.27,0,.066,.69,gold)
          }
          light(-1.46,1.01,.67)
        }else if(type==='ribs'){
          for(let j=-2;j<=2;j++){
            const a=.64*j
            for(const s of both)local(fang,metal,a,.97,0,1.46-.1*j*j,1.59-.13*j*j,1.38,ivory,s*PI/2)
          }
          bar(0,1.1,0,3.58,.37,.28,oak)
        }else{
          for(const s of both){
            bar(1.07*s,1.129,0,.21,.37,1.73,bronze)
            for(const j of both)bar(1.07*s,1.321,.64*j,.172,.49,.19,gold)
          }
          p(hull,m.plain,0,.99,0,1,1,1,type==='wreck'?ink:oak)
          for(const s of both)local(gunwale,metal,0,.99,0,1,1,1,gold,s<0?PI:0)
          for(let i=-2;i<=2;i++)bar(i*.53,1.66,0,.19,.13,1.59-.18*i*i,bronze)
          if(type!=='hull'){
            const wreck=type==='wreck'||type==='mast'
            bar(0,2.98,0,.17,3.76,.17,oak,wreck?.53:0)
            if(wreck){
              for(const s of both){
                bar(s*1.14,2.329,0,.129,1.754,.17,oak,s*.36)
                p(gem,m.plain,s*.872,3.129,0,.116,.561,.13,0xd1986c,s*.294)
              }
              p(cube,m.plain,0,2.68,.122,2.29,.13,.18,oak,0,.48)
            }else{
              bar(0,4.46,0,2.94,.12,.12)
              p(sail,m.plain,0,2,.08,2.57,2.44,1,type==='sail'?ink:accent)
              p(k.moon,metal,0,3.21,.58,.56,.56,.47,gold)
              for(const s of both){
                bar(s*.821,3.23,-.13,.043,3.36,.044,ivory,s*.52)
                p(k.star,metal,s*.76,2.51,.483,.117,.161,.18,gold)
              }
              if(type==='sail'){
                bar(0,1.78,.29,1.29,.524,.566,iron)
                for(const s of both)bar(s*.42,1.78,.29,.135,.57,.62,gold)
                bar(0,1.96,.6,1.32,.064,.063,gold)
                p(k.star,metal,0,1.82,.624,.129,.122,.17,gold)
              }else if(type==='clothboat'){
                bar(.69,4.91,-.18,1.73,.097,.11,bronze)
                p(sail,m.plain,.69,3.51,-.27,1.56,1.39,1,0xb05ab3)
              }
            }
          }
          for(const s of both)light(s*1.58,2,0,type==='wreck'?fire:lit)
        }
        break
      }
      case 'fogguard':case 'whiteguard':case 'scaleguard':case 'moonguard':case 'guard':case 'spears':case 'harpoon':case 'fork':case 'blade':case 'key':case 'pick':case 'armor':{
        for(const s of both){
          rail(s*1.62,4.52,-.59)
          bar(s*1.58,1.03,-.31,.14,.14,.67,gold)
          light(s*1.58,1.1,.02)
          standard(s*1.14,1.22,-.52,.77,3.05)
        }
        for(const b of [.31,1.89,4.27])bar(0,b,-.57,3.27,.21,.24,oak)
        bar(0,.2,0,3.72,.38,1.53,iron)
        if(['armor','guard','fogguard','whiteguard','scaleguard','moonguard'].includes(type)){
          const white=type==='whiteguard'||type==='fogguard',fish=type==='scaleguard'
          const plate=fish?0x419889:white?0xd6e7f9:silver
          const cloth=white?0x30599b:fish?0x084442:accent
          const shield=type!=='armor'&&!fish
          for(const s of both){
            const a=.294*s
            round(a,1.21,0,.151,1.55,iron,m.plain)
            p(k.helm,metal,a,.405,.129,.147,.21,.262,plate)
            p(k.gorget,metal,a,.64,0,.131,.424,.129,plate)
            p(k.helm,metal,a,1.238,.093,.166,.23,.176,iron,0,PI/2)
            p(drum,metal,a,1.655,0,.177,.657,.192,plate)
            p(k.escutcheon,metal,a,1.586,.242,.216,.584,.117,gold)
            p(k.escutcheon,m.plain,a,1.626,.267,.182,.512,.095,cloth)
            for(const b of [.68,1.16,1.55])p(k.binding,metal,a,b,0,.19,.048,.221,gold)
            p(drum,metal,s*.501,2.946,0,.171,.461,.167,iron,PI/2)
            round(s*.749,2.339,0,.139,1.04,iron)
            for(const b of [2.837,3.026]){
              p(k.pauldron,metal,s*.667,b,0,.195,.195,.224,plate,.27*s)
              p(k.binding,metal,s*.667,b,0,.275,.046,.369,gold,.27*s)
            }
            p(k.gorget,metal,s*.749,2.029,.068,.115,.36,.119,plate)
            p(k.binding,metal,s*.749,2.42,.056,.195,.062,.186,gold)
            p(k.helm,metal,s*.749,2.076,.08,.108,.257,.137,iron,PI)
          }
          round(0,3.29,0,.239,.82,ink,m.plain)
          p(k.binding,metal,0,1.799,0,.467,.224,.41,iron)
          for(const [g,b,color] of [[k.cuirass,1.78,plate],[k.fauld,2.11,iron],[k.breastplate,2.39,plate],
            [k.gorget,2.91,gold],[k.helm,3.663,plate],[k.cheek,3.32,iron],[k.visorLip,3.32,gold],[k.visorSlit,3.631,ink]])
            p(g,metal,0,b,0,.221,.221,.221,color)
          for(const [b,w] of [[1.81,.475],[2.13,.414],[2.42,.456],[3.32,.345],[3.665,.307]])
            p(k.binding,metal,0,b,.029,w,.042,w*.94,gold)
          p(k.visorSlit,m.plain,0,3.602,.031,.231,.413,.228,ink)
          local(k.crest,metal,0,3.669,0,.248,.251,.274,white?silver:gold,PI/2)
          p(k.moon,metal,0,2.772,.51,.18,.18,.18,gold)
          if(fish)for(let i=0;i<4;i++)for(let j=-2;j<=2;j++){
            const a=j*.168+.037*(i%2)
            p(k.escutcheon,metal,a,2.15+.16*i,.43-.22*Math.abs(a)+.016*i,.098,.246,.082,i%2?jade:plate)
          }
          if(type==='whiteguard'){
            for(const s of both)for(let j=0;j<4;j++)
              p(k.moonLeaf,metal,s*(.719+.136*j),2.98-.159*j,-.22,.294,1.32-j*.206,.281,ivory,-s*(.47+.183*j))
            standard(0,1.32,-.48,1.53,2.83,0x235b91)
          }
          if(type==='moonguard'){
            rim(0,3.39,-.47,1.34)
            p(ticks,metal,0,3.39,-.45,.96,.96,.8,gold)
            p(arc,m.glow,0,3.39,-.35,1.17,1.17,.71,violet,-.68)
          }
          if(shield){
            p(drum,m.plain,-.46,1.72,.63,.849,.21,.849,cloth,0,PI/2)
            rim(-.46,1.72,.768,.824)
            p(k.moon,metal,-.46,1.72,.83,.65,.65,.51,white?ivory:gold)
            if(type==='fogguard'){
              for(const s of both){
                for(let j=0;j<4;j++){
                  const a=(.94+j*.257)*s
                  p(gem,m.tide,a,1.946-j*.29,-.14,.237,1.72-j*.34,.26,silver,-s*.173)
                }
                p(gem,m.glow,1.49*s,3.24,-.37,.161,.57,.14,water)
                local(fang,metal,s*.25,3.71,.08,.43,.47,.39,silver,s>0?0:PI)
              }
              p(rose,metal,-.46,1.72,.912,.34,.34,.611,ivory)
            }else if(white)for(let i=0;i<3;i++)p(arc,metal,-.38,1.37+.19*i,.881,.316,.127,.379,silver)
            round(.84,2.023,.25,.064,3.22,bronze)
            p(gem,metal,.84,3.82,.25,.119,.629,.138,silver)
            if(type==='moonguard')p(k.moon,metal,.84,3.73,.32,.357,.561,.69,gold)
          }
        }else for(let i=-2;i<=2;i++){
          const a=.57*i,b=3.37-.22*Math.abs(i)
          round(a,b/2+.19,0,.069,b-.34,bronze)
          round(a,b-.36,0,.12,.27,gold)
          if(type==='key'){
            rim(a,b,0,.23)
            bar(a+.11,.67,0,.21,.39,.12)
          }else if(type==='pick'){
            p(gem,metal,a,b,0,.29,.11,.15,silver,.12)
          }else if(type==='blade'){
            p(k.moon,metal,a,b,0,.31,.69,1.3,silver)
          }else{
            p(gem,metal,a,b,0,.14,.67,.12,silver)
            if(type==='fork'||type==='harpoon')for(const s of both)
              p(gem,metal,a+s*.144,b-.26,0,.074,.39,.067,gold,s*(type==='fork'?-.27:.37))
          }
        }
        break
      }
      case 'tomb':case 'urn':case 'pall':case 'votive':case 'jelly':case 'lantern':{
        if(type==='tomb'){
          for(const [h,w,d,c] of [[.23,3.81,1.91,slate],[.85,3.45,1.64,iron],[1.43,3.71,1.84,silver]])
            bar(0,h,0,w,.36+(c===iron?.61:0),d,c)
          for(const s of both){
            bar(s*1.08,.94,0,.17,1.54,1.92)
            for(const b of [.62,1.21])p(gem,metal,s*1.08,b,.985,.073,.073,.071,ivory)
            rail(s*1.51,4.26,-.79)
            p(chain,metal,s*1.08,1.63,.03,.94,1.38,.92,gold)
            bar(s*1.08,4.23,-.33,.17,.17,1.11)
            p(drum,metal,s*1.08,4.17,.073,.231,.26,.231,bronze,0,PI/2)
          }
          bar(0,4.19,-.79,3.39,.29,.28,oak)
          p(k.escutcheon,metal,0,2.89,-.73,.66,1.43,.104,silver)
          p(k.star,metal,0,3.46,-.693,.29,.34,.24,gold)
          p(k.moon,metal,0,.87,.86,.46,.46,.37,gold)
          candles(x,y+1.63,z,7,.51)
        }else if(type==='urn'||type==='votive'){
          table()
          for(let j=-1;j<=1;j++){
            if(type==='urn')p(k.urn,metal,j,1.17,0,1.89,2.87,1.89,j?bronze:gold)
            else candles(x+j*cos(r),y+1.17,z-j*sin(r),9,.39,true)
          }
          for(const s of both)rail(s*1.54,4.64,-.63)
          standard(0,2.31,-.61,2.98,2.14)
        }else if(type==='pall'){
          for(const s of both){
            rail(s*1.31,5.47,0)
            standard(s*.86,1.69,0,1.29,3.57)
            bar(s*1.31,.24,0,.97,.48,1.25,slate)
            light(s*1.33,.52,.45)
          }
          bar(0,5.23,0,3.61,.18,.21)
          p(rose,metal,0,5.23,.16,.407,.41,.26,gold)
          p(drum,metal,0,5.23,.21,.249,.121,.249,bronze,0,PI/2)
          p(chain,metal,0,3.37,.061,.83,.931,1.13,gold)
          p(k.garnet,m.glow,0,2.89,.039,.124,.53,.13,lit)
        }else{
          shrine()
          round(0,1.51,0,.29,1.87,gold)
          p(k.basin,metal,0,2.17,0,1.25,.82,1.25,bronze)
          if(type==='jelly'){
            // Scalloped bell with radial canals and alternating oral arms.
            const hood=grid(48,9,(u,v)=>{
              const a=2*PI*u,w=1.37*cos(v*1.56)*(.96+.057*sin(12*a))
              return [w*cos(a),.94*sin(v*1.56)-.091*(1-v)*cos(12*a),w*sin(a)]
            },true,true)
            p(hood,metal,0,4.04,0,1,1,1,0x7a98d5)
            p(orb,m.glow,0,3.976,0,1.127,.213,1.127,0x928acc)
            for(let i=0;i<12;i++){
              const a=i*PI/6,u=.82*sin(a),v=.82*cos(a)
              local(ribbon,i%3?m.tide:m.glow,u,1.76+.33*(i%3),v,.174,2.22-.33*(i%3),.164,i%3?0x93e9f5:0x77d8da,a)
              if(i<6)local(spectrum,metal,0,4.08,0,1.32,.919,.61,i%2?ivory:gold,a)
              p(gem,m.glow,u*1.41,3.989,v*1.41,.087,.176,.087,0xffcfa3)
            }
          }else{
            p(gem,m.glow,0,3.46,0,.76,1.12,.76,lit)
            p(cap,metal,0,4.85,0,1.17,1.29,1.17,gold)
            for(const s of both)for(const j of both)round(s*.59,3.52,j*.59,.075,1.66,gold)
          }
          lanterns.push(V(x,y+3.63,z))
        }
        break
      }
      case 'rope':case 'cargo':case 'manifest':case 'timber':case 'salt':case 'coin':case 'cask':{
        if(type==='timber'){
          for(let j=0;j<4;j++)for(let i=0;i<4-j;i++){
            const b=.38+j*.64,c=(i+j/2-1.5)*.73
            p(drum,m.plain,0,b,c,.38,3.82,.38,j%2?0x753727:oak,PI/2)
            for(const s of both){
              p(drum,m.plain,s*1.923,b,c,.324,.034,.324,0xd58f58,PI/2)
              if((j+i)%2===0)local(hoop,metal,s*1.944,b,c,.184,.178,.28,bronze,PI/2)
            }
          }
          for(const s of both)for(const j of both)
            p(cube,metal,s*1.236,1.34,j*.81,.146,3.065,.074,gold,0,-.5*j)
          for(const s of both)bar(s*1.19,.21,0,.17,.42,3.03,bronze)
        }else if(type==='rope'||type==='cask'){
          for(const s of both){
            const a=s*.92
            round(a,1,0,.79,2,type==='rope'?jade:oak)
            for(const b of [.19,1.89,2.05])round(a,b,0,.88,.15,gold)
            if(type==='rope')for(let j=0;j<6;j++)p(hoop,metal,a,.43+j*.21,0,.84,.84,1.73,ivory,0,PI/2)
            light(a,2.14,0)
          }
        }else{
          for(let i=-1;i<=1;i++){
            const a=i*.96,b=i?.57:1.73
            bar(a,b,0,1.84,1.13,1.61,oak,0,m.plain)
            for(const s of both){
              bar(a+s*.59,b,0,.12,1.19,1.68,bronze)
              for(const v of [-.36,0,.36])bar(a,b+v,.813*s,1.83,.034,.03,ink)
              bar(a,b,.842*s,1.36,.113,.069,bronze,s*.686)
              for(const dx of [-.59,.59])for(const dy of [-.41,.41])p(gem,metal,a+dx,b+dy,.856*s,.056,.056,.056,gold)
            }
            if(type==='coin')for(let j=-2;j<=2;j++)round(a+j*.29,b+.72,0,.136,.22+.073*j*j,gold)
            if(type==='salt')for(let j=-1;j<=1;j++)p(gem,m.edge,a+.35*j,b+.77,0,.41,.34,.46,ivory)
          }
          if(type==='manifest'){
            // Hoist, suspended balance and consignment tags on the stranded load.
            for(const s of both){
              const a=s*1.57
              bar(a,2.94,-.59,.25,3.68,.23,oak,0,m.plain)
              bar(s*1.187,4.18,-.59,.169,1.279,.159,bronze,s*.73)
              for(const b of [1.26,3.77,4.58])bar(a,b,-.59,.316,.118,.32,gold)
              bar(s*.96,.593,.898,.233,.968,.053,jade,0,m.plain)
              p(k.escutcheon,metal,.96*s,.353,.948,.245,.462,.079,gold)
              p(k.star,m.plain,.96*s,.637,.98,.146,.171,.027,wine)
              light(s*1.347,1.15,.189)
            }
            bar(0,4.78,-.59,3.68,.224,.202,oak,0,m.plain)
            bar(0,4.78,-.28,.186,.199,.809,gold)
            p(chain,metal,0,3.79,.082,1.12,.513,.91,gold)
            rim(0,3.829,.082,.172)
            bar(0,3.654,.08,2.183,.097,.117,gold,-.093)
            for(const s of both){
              const a=.966*s,b=3.65-.09*s
              for(const k of both)bar(a+k*.153,b-.358,.08,.038,.791,.042,gold,k*.401)
              p(k.basin,metal,a,b-.918,.08,.362,.228,.38,bronze)
              round(a,b-.679,.08,.389,.053,gold)
              if(s>0)for(let i=0;i<3;i++)round(a,b-.608+.084*i,.08,.168,.084,gold)
            }
            bar(0,1.719,.896,.799,.693,.053,ivory,0,m.plain)
            for(let i=0;i<5;i++)bar(-.079,1.953-.094*i,.927,.467-.071*(i%3),.032,.018,ink)
            p(drum,m.plain,.23,1.499,.953,.131,.086,.131,wine,0,PI/2)
            p(k.moon,metal,.23,1.499,1.011,.079,.079,.043,gold)
          }
        }
        break
      }
      default:throw Error('Unknown waterway display '+type)
    }
  }
  for(const zone of layout.zones.values()){
    const {id,kind,center:t}=zone
    const accent=livery[kind],lit=kind==='funeral'||kind==='vesper'||kind==='ferry'?violet:water
    const hall=kind==='wheel'||kind==='river'||kind==='ferry'
    if(!hall)aisle(zone)
    const under=courses(zone)
    if(!hall||t.i!==(kind==='river'?-23:0))compass(t,accent)
    if(!hall&&![55,82,86,98].includes(id)&&['祭坛','休息','宝箱','隐藏Boss'].includes(zone.type)){
      const y=t.h+Math.min(6.71,height[id]-3.38)
      chandelier(t.x,y,t.z,1.21)
      if(height[id]>12.8)put(drum,metal,t.x,(height[id]+t.h+y+5.68)/2,t.z,.075,height[id]+t.h-y-5.64,.075,gold)
    }
    // The two side caches of the counterweight armoury occupy the next cells
    // after the centre in the exploration map. Keep their inlays flush.
    if(id===7)for(const q of zone.cells.slice(t.cell,t.cell+2)){
      const p=front(put,q.x,q.h+.029,q.z),boots=q.cell===t.cell+1
      p(disc,m.plain,0,0,0,1.38,1.38,1,boots?wine:jade,0,-PI/2)
      for(const r of [1.33,1.41])p(ring,metal,0,.004,0,r,r,.056,gold,0,-PI/2,0,52)
      for(const s of both){
        if(boots){
          p(cube,metal,s*.371,.009,-.18,.414,.005,.99,gold)
          p(cube,metal,s*.371,.012,.298,.47,.006,.13,bronze)
          p(disc,metal,s*.371,.01,.632,.261,.389,1,ivory,0,-PI/2)
        }else{
          const a=s*.71
          p(cube,metal,-s*.126,.009+s*.002,-.146,.131,.005,1.72,ivory,a)
          p(cube,metal,s*.405,.012,.477,.64,.006,.114,gold,a)
          p(cube,metal,s*.567,.01,.666,.14,.006,.391,bronze,a)
        }
      }
    }
    const plan=displays[id]
    for(let i=1;i<plan.length;i++){
      const [type,u,v,degrees]=plan[i].split(' '),x=t.x+3.8*u,z=t.z-3.8*v,r=degrees*PI/180
      surround(type,x,t.h,z,r,i===1,under.get(u+","+v))
      model(type,x,t.h+.041,z,r,accent,lit)
      const {min,max}=sizes.get(type)
      const dx=(min.x+max.x)/2,dz=(min.z+max.z)/2
      const block=layout.block(x+dx*cos(r)+dz*sin(r),z-dx*sin(r)+dz*cos(r),(max.x-min.x)/2,(max.z-min.z)/2,max.y+.041)
      block.layer=t.h
      block.angle=r
    }
  }
}
