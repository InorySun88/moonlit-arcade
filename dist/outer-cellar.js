import * as T from './vendor/three.js'
import {V,PI,tau,sin,cos,join,grid,tube,clamp} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {vaultPlan} from './outer-vault-plan.js'
import {innerShift} from './outer-belfries.js'

// Each rigid group shares one instance transform. Bake the carved pieces by
// finish so the individual rivets, chain links and stamps never need updating.
export function mechanisms({scene,moving,place}){
  const actors=[]
  // Only identical assemblies in one mounted scene share a pattern.
  // Each actor keeps its own control, visibility and transformation.
  function actor(name,x,y,z,yaw,control,range,seconds,motion,pattern){
    const buckets=pattern||new Map(),copy=buckets.size>0
    const matrix=new T.Matrix4(),local=new T.Matrix4()
    const emit=(geometry,material,u,t,v,w,h,d,tint,range,turn=0,rx=0,rz=0)=>{
      let bucket=buckets.get(tint)
      if(!bucket)buckets.set(tint,bucket=new Map())
      if(!bucket.has(material))bucket.set(material,[])
      bucket.get(material).push(geometry.clone().scale(w,h,d).rotateZ(rz).rotateX(rx).rotateY(turn).translate(u,t,v))
    }
    actors.push(()=>{
      const meshes=[]
      for(const [tint,bucket] of buckets)for(const [material,parts] of bucket){
        const g=copy?parts:join(parts)
        if(pattern&&!copy)bucket.set(material,g)
        meshes.push(moving(scene,g,material,tint,name))
      }
      if(!pattern)buckets.clear()
      let time,shown
      return (dt,pos,stage)=>{
        const visible=!stage&&(!pos||(pos.x-x)**2+(pos.y-y)**2+(pos.z-z)**2<range*range)
        if(shown!==visible){
          for(const mesh of meshes)mesh.visible=visible
          shown=visible
        }
        const t=!dt||!visible||!control.open?+control.open:clamp(time+dt/seconds)
        if(time===t)return
        time=t
        motion(local.identity(),t)
        matrix.makeRotationY(yaw).setPosition(x,y,z).multiply(local)
        for(const mesh of meshes)place(mesh,matrix)
      }
    })
    return copy?()=>{}:emit
  }
  function finish(){
    const actions=actors.map(bake=>bake())
    const animate=(dt,pos,stage)=>{for(const step of actions)step(dt,pos,stage)}
    animate(0)
    return animate
  }
  return {actor,finish}
}

const sides=[-1,1],q=PI/2,ids=new Set(vaultPlan.rooms.map(r=>r[0]))
const chalk=0xd8c7ab,stone=0xb6a494,slate=0x655d61,iron=0x393138,ink=0x190f1b
const bronze=0xa66a42,brass=0xe0ab63,gold=0xffd387,oak=0x975331,wood=0x542824
const claret=0x952036,patina=0x468e89,water=0x247e83
const amber=new T.Color(3.6,1.13,.23),teal=new T.Color(.11,1.29,1.32),ruby=new T.Color(2.82,.068,.122)
const cold=id=>id>=450&&id<=453||id===456||id>=521&&id<=527||id===540
const gilded=id=>id>=528&&id<=535
const tone=id=>cold(id)?teal:gilded(id)||id===518||id===444||id>=446&&id<=449?amber:ruby

// The outer edge of each voussoir meets the stone above the opening.
// Both faces are visible on the stair, including the return up the wall.
function masonry(){
  const blocks=[],liner=[]
  for(let i=0;i<13;i++){
    const a=(i+.024)*PI/13,b=(i+.976)*PI/13,k=i===6?.9:1
    const shape=new T.Shape().moveTo(k*cos(a),k*sin(a)).lineTo(k*cos(b),k*sin(b))
      .lineTo(1.28*cos(b),1.28*sin(b)).lineTo(1.28*cos(a),1.28*sin(a)).closePath()
    const d=i===6?1.51:i%2?1.14:1.23
    blocks.push(new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,-d/2))
    for(const s of sides)liner.push(grid(1,1,(u,v)=>{
      const t=a+u*(b-a),r=1.115+v*.043
      return [r*cos(t),r*sin(t),s*(d*.5+.01)]
    }))
  }
  const fill=grid(26,1,(u,v)=>[1.06*cos(u*PI),v?1.36:1.06*sin(u*PI),0])
  // A groin vault, with four raised ribs meeting at a bronze boss.
  const arc=t=>Math.sqrt(Math.max(0,1-t*t))
  const ceiling=grid(10,10,(u,v)=>[7.61*(u-.5),3.7+3.22*arc(Math.min(Math.abs(u*2-1),Math.abs(v*2-1))),7.61*(v-.5)])
  const ribs=join(sides.flatMap(s=>sides.map(t=>grid(9,2,(u,v)=>{
    const theta=u*q,x=3.8*sin(theta),lip=v-.5
    return [s*(x+lip*.31),3.51+3.22*cos(theta)+.55*Math.abs(lip),t*(x-lip*.31)]
  }))))
  return {voussoirs:join(blocks),liner:join(liner),fill,ceiling,ribs}
}

export function buildWineVault({scene,stage,layout,put,m,kit,cube,drum,disc,flame,lanterns,candles}){
  const {voussoirs,liner,fill,ceiling,ribs}=masonry(),metal=m.bronze
  const ring=new T.TorusGeometry(1,.044,4,24)
  const hoop=new T.RingGeometry(.975,1,32)
  const rod=new T.CylinderGeometry(1,1,1,8,1,true)
  const lathe=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),16)
  const lamp=join([
    ...sides.map(s=>new T.CylinderGeometry(.238,.24,.07,6).translate(0,s*.277,0)),
    ...Array.from({length:6},(_,i)=>new T.BoxGeometry(.033,.57,.033).translate(.201*cos(i*PI/3),0,.201*sin(i*PI/3))),
    new T.ConeGeometry(.26,.22,6).translate(0,.4,0)
  ])
  function light(p,x,y,z,hue=amber){
    if(z)p(cube,metal,x,y-.29,z-.184,.213,.124,.57,bronze,0,0,0,27)
    p(lamp,metal,x,y,z,1,1,1,brass,0,0,0,30)
    p(drum,m.glow,x,y,z,.163,.493,.163,hue,0,0,0,57)
    if(hue===amber)p.light(x,y,z)
  }
  // Enclosed halls need much shorter sight lines than exterior façades.
  const furnish=(g,mat,x,y,z,w,h,d,c,ry,rx,rz,far)=>put(g,mat,x,y,z,w,h,d,c,ry,rx,rz,Math.min(far,42))
  function frame(x,y,z,r=0){
    const p=front(furnish,x,y,z,r),a=cos(r),b=sin(r)
    p.light=(u,h,v)=>lanterns.push(V(x+a*u+b*v,y+h,z+a*v-b*u))
    p.foot=(w,d)=>layout.block(x+b*d/2,z+a*d/2,Math.abs(a*w)+Math.abs(b*d/2),Math.abs(b*w)+Math.abs(a*d/2),4).layer=y
    return p
  }
  const head=new T.ShapeGeometry(new T.Shape().moveTo(-.14,.2).lineTo(-.13,.471)
    .quadraticCurveTo(.014,.644,.188,.496).quadraticCurveTo(.386,.478,.314,.319)
    .lineTo(.127,.38).lineTo(.162,.193).closePath())
  function crest(p,y,z,hue,k=1){
    p(disc,m.plain,0,y,z,.68*k,.68*k,1,hue===teal?0x123b40:hue===ruby?0x540f1d:wood)
    p(ring,metal,0,y,z+.021,.7*k,.7*k,1.36,brass)
    if(hue===amber){
      for(const s of sides)p(s>0?kit.pinion:kit.leftPinion,metal,s*.162*k,y-.235*k,z+.068,.777*k,.421*k,.129*k,brass,0,0,s*.588)
      p(head,metal,0,y+.039*k,z+.213,k,k,1,chalk)
      p(disc,m.plain,.084*k,y+.514*k,z+.223,.039*k,.039*k,1,ink)
      p(kit.escutcheon,metal,0,y-.47*k,z+.105,.24*k,.79*k,.067,brass)
      p(kit.star,m.glow,0,y-.021*k,z+.139,.13*k,.24*k,.115,hue)
    }else{
      p(kit.wineDrop,metal,0,y-.434*k,z+.092,.253*k,.921*k,.1,gold)
      p(kit.wineDrop,m.glow,0,y-.376*k,z+.173,.194*k,.779*k,.087,hue)
      p(kit.star,metal,0,y-.119*k,z+.282,.094*k,.187*k,.086,brass)
      for(const s of sides)p(kit.vineCrest,metal,s*.369*k,y-.271*k,z+.082,.18*k,.56*k,.046,gold,0,0,-s*.51)
    }
  }
  function portal(p,stair,hue){
    const spring=stair?2.52:3.07,rise=stair?1.58:1.99
    for(const s of sides){
      const a=s*3.02
      p(cube,m.stone,a,spring*.5,0,1.59,spring,.822,slate)
      p(kit.clusteredPier,m.edge,a,0,0,.74,spring,.616,stone)
      for(const y of [.22,spring-.19]){
        p(kit.slab,m.edge,a,y,0,1.64,.39,1.32,chalk)
        p(cube,metal,a,y,0,1.656,.074,1.334,bronze,0,0,0,40)
      }
      for(const f of sides)p(kit.star,m.glow,a,1.71,f*.636,.135,.364,.092,hue,0,0,0,54)
    }
    p(fill,m.stone,0,spring,0,2.12,rise,1,slate)
    p(voussoirs,m.edge,0,spring,0,2.19,rise,1,chalk,0,0,0,78)
    p(liner,metal,0,spring,0,2.19,rise,1,brass,0,0,0,39)
    const top=stair?9.38:7.18,bottom=spring+rise*1.175
    p(cube,m.stone,0,(bottom+top)*.5,0,7.62,top-bottom,.72,slate)
    for(const s of sides)p(cube,m.stone,s*3.02,spring+rise*.625,0,1.58,rise*1.25,.71,slate)
  }
  for(const {cell,other,x,z,base,h,angle,stair} of layout.arches){
    if(!ids.has(cell.id)&&!ids.has(other.id))continue
    const p=frame(x,(base+h)*.5,z,angle)
    const hue=other.zone.type==='宝箱'||cell.zone.type==='宝箱'?amber:tone(cell.id===445||cell.id===520?other.id:cell.id)
    portal(p,stair,hue)
    if(!stair)light(p,0,5.24,.948,hue)
    else{
      const r=angle+(h===cell.h?0:PI),upper=frame(x,h,z,r)
      if(cell.id===37)upper(cube,m.stone,0,8.39,0,7.622,2.51,.722,slate)
      crest(upper,3.016,.485,hue,1.154)
      for(const s of sides)light(upper,s*2.695,1.565,.70,hue)
    }
  }

  const drain=join(Array.from({length:15},(_,i)=>cube.clone().scale(.602,.025,.092).translate(0,0,(i-7)*.507)))
  for(const id of ids){
    const zone=layout.zones.get(id)
    const {cells}=zone
    for(const t of cells){
      const {x,h,z,u,v}=t
      put(ceiling,m.stone,x,h,z,1,1,1,cold(id)?0x61747d:0x807171,0,0,0,112)
      put(ribs,m.edge,x,h,z,1,1,1,stone,0,0,0,53)
      put(kit.plinth,metal,x,h+6.44,z,.355,.367,.355,bronze,PI/4,0,0,46)
      if(!t.steps&&(u+v)%2===0){
        const p=frame(x,h,z,PI/4)
        p(drum,metal,0,5.682,0,.034,1.64,.034,brass)
        p(ring,metal,0,4.893,0,.782,.781,1.948,bronze,0,q)
        for(const s of sides){
          p(cube,metal,s*.384,5.255,0,.063,1.021,.067,brass,0,0,s*.823)
          light(p,s*.769,4.643,0)
        }
      }
      // Shallow return channels under matching cast-iron covers.
      if(id===456||id===527||id===523&&v===49){
        for(const s of sides){
          const a=x+s*1.527
          put(cube,m.tide,a,h+.018,z,.57,.024,7.598,water,0,0,0,42)
          put(drain,metal,a,h+.057,z,1,1,1,iron,0,0,0,29)
          for(const d of sides)put(cube,metal,a+d*.304,h+.044,z,.067,.072,7.6,patina,0,0,0,36)
        }
      }
      // One shared pier per four tiles, outside every centreline.
      if(u>zone.u&&v>zone.v){
        const a=x-3.8,b=z+3.8
        put(kit.clusteredPier,m.edge,a,h,b,.456,3.89,.456,stone)
        for(const y of [0,3.24]){
          put(kit.plinth,m.edge,a,h+y,b,.694,.52,.694,chalk)
          put(drum,metal,a,h+y+.53,b,.564,.108,.564,brass)
        }
        put(kit.abacus,m.edge,a,h+3.72,b,.905,.652,.905,chalk)
        put(kit.abacus,metal,a,h+2.958,b,.532,.195,.532,brass)
        if(id===518||id===526||id===520){
          candles(a,h+.486,b+.89,6,.154)
          put(kit.slab,m.edge,a,h+.418,b+.89,.593,.123,.62,chalk)
          layout.block(a,b+.89,.299,.324,.77).layer=h
        }
        layout.block(a,b,.694,.694,4).layer=h
      }
    }
  }

  // Tapered oak staves with forged hoops and individual end-grain boards.
  const barrel=lathe([[1,-.23],[1.12,.28],[1.15,.85],[1.08,1.31],[1,1.69],[.92,1.69],[.92,1.53]]).rotateX(q)
  const boards=join(Array.from({length:9},(_,i)=>{
    const x=(i-4)*.202
    return new T.BoxGeometry(.192,2*Math.sqrt(.889-x*x),.11).translate(x,0,1.553)
  }))
  const bands=join([.51,1.36,1.61].map((z,i)=>
    new T.CylinderGeometry([1.16,1.088,1.039][i],[1.16,1.112,1.063][i],.12,16,1,true).rotateX(q).translate(0,0,z)))
  const tap=tube([[0,0,1.58],[0,0,1.91],[0,-.034,2],[0,-.167,2.027]],.061,6,6)
  function cask(p,x,y,k,flow=false){
    p(barrel,m.plain,x,y,0,k,k,k,wood,0,0,0,54)
    p(boards,m.plain,x,y,0,k,k,k,oak,0,0,0,41)
    p(bands,metal,x,y,0,k,k,k,bronze,0,0,0,41)
    p(disc,m.plain,x,y,1.481*k,.982*k,.982*k,1,ink,0,0,0,53)
    p(ring,metal,x,y,1.702*k,.962*k,.962*k,k,brass,0,0,0,50)
    p(kit.crownMark,metal,x,y+.061*k,1.65*k,.458*k,.376*k,.038*k,gold,0,0,0,29)
    if(!flow)return
    const h=y-.372*k
    p(tap,metal,x,h,0,k,k,k,brass)
    p(drum,metal,x,h,1.655*k,.159*k,.164*k,.159*k,gold,0,q)
    p(cube,metal,x,h+.155*k,1.913*k,.34*k,.052*k,.077*k,brass)
    p(rod,m.tide,x,(h-.16*k+.08)*.5,2.027*k,.045,h-.16*k-.08,.045,claret)
    p(disc,m.tide,x,.075,2.022*k,.644,.471,1,claret,0,-q)
  }
  function rack(p,big){
    const k=big?1.274:.77
    for(const s of sides){
      const x=s*(big?1.714:2.114)
      p(kit.slab,m.edge,x,1.959,.982,.248,3.894,1.113,oak)
      p(cube,m.plain,x,1.953,1.535,.136,3.888,.059,wood)
      light(p,x,2.58,1.844)
      for(const y of [.47,2.139,3.583])p(kit.slab,metal,x,y,1.14,.319,.183,1.053,brass)
    }
    if(big){
      cask(p,0,1.941,k,true)
      for(const s of sides)p(cube,m.plain,s*.999,.412,1.31,.617,.816,1.589,oak,0,0,s*.23)
      p.foot(1.957,2.64)
    }else{
      for(const y of [.29,2.185]){
        p(cube,m.plain,0,y,1.021,4.61,.165,1.004,oak)
        for(const s of sides)cask(p,s*.965,y+.976,k)
      }
      p.foot(2.378,1.85)
    }
  }
  // The screw is visible through the barred central well from both aisles.
  const screw=grid(130,1,(u,v)=>[.32*cos(13*tau*u),2.89*u+.113*v,.32*sin(13*tau*u)])
  const press=lathe([[1.08,.13],[1.48,.27],[1.58,1.08],[1.66,1.217],[1.55,1.26],[1.44,1.062]])
  const wheel=join([
    new T.TorusGeometry(1.72,.14,6,32),new T.TorusGeometry(1.41,.066,5,32),
    ...Array.from({length:6},(_,i)=>new T.BoxGeometry(.132,3.535,.166).rotateZ(i*PI/6)),
    ...Array.from({length:12},(_,i)=>new T.BoxGeometry(.491,.4,.523).translate(0,1.9,0).rotateZ(i*PI/6))
  ])
  function pressHouse(){
    const c=layout.zones.get(455).cells
    const p=frame(c[0].x+7.6,c[0].h,(c[0].z+c.at(-1).z)/2)
    for(const s of sides){
      const z=s*7.6
      p(press,m.plain,0,0,z,1.21,1.33,1.21,oak)
      p(disc,m.tide,0,1.65,z,1.897,1.897,1,claret,0,-q)
      for(const y of [.36,1.43,1.68])p(drum,metal,0,y,z,y<1?1.83:2.05,.14,y<1?1.83:2.05,bronze)
      p(rod,metal,0,3.64,z,.27,3.95,.27,iron)
      p(screw,metal,0,2.39,z,1,1,1,brass)
      p(drum,m.plain,0,2.08,z,1.415,.42,1.415,wood)
      p(drum,metal,0,2.34,z,1.445,.156,1.445,gold)
      p(cube,m.plain,0,4.46,z,5.61,.578,.843,oak)
      for(const t of sides){
        p(cube,m.plain,t*2.35,2.59,z,.474,5.18,.652,wood)
        for(const y of [.38,1.588,4.449])p(kit.slab,metal,t*2.35,y,z,.569,.261,.751,brass)
        light(p,t*2.36,2.85,z+s*.722)
      }
    }
    p(drum,metal,0,3,0,.33,17,.33,bronze,0,q)
    for(const s of sides)p(wheel,m.turn,0,3,s*1.276,1.26,1.26,1.16,patina,s>0?0:PI)
    p(disc,m.tide,0,.08,0,3.8,15.2,1,claret,0,-q)
    p(cube,m.stone,0,-.31,0,7.61,.632,30.42,slate)
    p(cube,m.stone,0,6.29,0,7.6,.36,30.4,slate)
  }
  pressHouse()

  const spout=tube([[0,0,0],[0,0,.629],[0,-.133,1.017],[0,-.57,1.147]],.205,8,9)
  const font=lathe([[1.11,.067],[1.289,.384],[1.347,.743],[1.424,.797],[1.401,.889],[1.212,.889],[1.144,.747]])
  function spring(p,hue){
    const tint=hue===ruby?claret:water
    p(disc,m.plain,0,2.969,.485,1.686,1.686,1,ink)
    p(ring,metal,0,2.969,.521,1.64,1.64,1.862,patina)
    p(wheel,m.turn,0,2.969,.715,.69,.69,.623,bronze)
    p(spout,metal,0,2.969,.779,1,1,1,brass)
    p(drum,metal,0,2.436,1.924,.244,.096,.244,gold)
    p(rod,m.tide,0,1.599,1.916,.115,1.657,.116,tint)
    p(font,m.edge,0,0,1.654,1.21,1,.872,chalk)
    p(drum,metal,0,.649,1.656,1.611,.104,1.16,bronze)
    p(disc,m.tide,0,.852,1.66,1.504,1.065,1,tint,0,-q)
    for(const r of [.231,.43,.644])p(hoop,m.glow,0,.871,1.935,r,r,1,hue,0,-q,0,22)
    p.foot(1.73,2.911)
  }

  function hearth(p){
    p(kit.ogive,m.plain,0,.17,.56,2.21,3.71,.102,ink)
    p(kit.archivolt,m.edge,0,.17,.91,2.18,3.71,.533,chalk)
    p(kit.giltRib,metal,0,.17,.973,2.18,3.71,.162,gold)
    p(kit.slab,m.edge,0,.161,1.143,5.31,.322,1.687,slate)
    for(let i=-5;i<=5;i++){
      const h=.84+.343*sin(i*1.78)-.077*Math.abs(i)
      p(flame,m.flame,i*.277,.268+h,1.13,.317,h,.311,claret,0,0,0,22)
      p(kit.grilleSpike,metal,i*.277,.368,1.729,.756,1.632,.776,bronze)
      p(rod,m.plain,i*.299,.472,1.079,.139,1.068,.139,wood,0,q)
    }
    p(cube,metal,0,.656,1.782,3.28,.093,.081,iron)
    p.light(0,1.42,1.823)
    p.foot(2.655,2)
    crest(p,3.041,1.032,amber,.879)
  }
  // Raise the two existing transfer grilles with their campaign flags.
  // A recessed glass panel remains behind each district boundary.
  const {actor,finish}=mechanisms({scene,moving,place})
  function gate(p,id,{x,h,z,angle}){
    const hue=tone(id),door=id===527?layout.curtain.sluice:layout.curtain.postern
    const leaf=actor(door.name,x,h,z,angle,door,63,1.25,(matrix,t)=>{
      const lift=t*t*(3-2*t)
      matrix.makeTranslation(0,4.91*lift,-.633*lift)
    })
    portal(p,false,hue)
    p(cube,m.plain,0,2.811,-1.142,7.62,5.781,.194,ink)
    for(const s of sides)p(cube,m.stone,s*2.616,2.701,-.679,.814,5.421,.913,stone)
    p(kit.ogive,id===527?m.ruby:m.glass,0,.013,-.987,2.31,5.131,.174,chalk)
    for(let i=-5;i<=5;i++){
      const x=i*.389,h=5.23-.043*i*i
      leaf(cube,metal,x,h*.5,.023,.108,h,.208,iron)
      leaf(kit.grilleSpike,metal,x,.14,.113,.97,1.943,1,brass)
    }
    for(const y of [.43,1.983,3.372]){
      leaf(cube,metal,0,y,.153,4.519,.177,.171,bronze)
      for(const s of sides)leaf(kit.star,metal,s*1.861,y,.256,.112,.182,.2,gold)
    }
    crest((g,m,x,y,z,w,h,d,c,r,rx,rz)=>leaf(g,m,x,y,z,w,h,d,c,63,r,rx,rz),2.69,.42,hue,2.18)
    for(const s of sides)light(p,s*2.71,2.328,.845)
    p.foot(3.8,.792)
    // The stepping seal marks the transition cell itself.
    p(disc,m.seal,0,.019,3.8,1.22,1.22,1,brass,0,-q)
    for(const r of [1.24,1.42])p(hoop,m.glow,0,.027,3.8,r,r,1,hue,0,-q)
  }
  const grate=join(Array.from({length:12},(_,i)=>cube.clone().scale(.072,5.3,.122).translate((i-5.5)*.528,2.61,0)))
  const curtain=grid(16,4,(u,v)=>[u-.5,v-(1-v)*.21*Math.sin(PI*u),.093*sin(u*21+v)])
  function banner(p,hue){
    p(curtain,m.cloth,0,1.388,.692,2.068,3.221,1,hue===teal?patina:claret,0,0,0,46)
    p(drum,metal,0,4.59,.684,.084,2.909,.084,brass,0,0,q,32)
    crest(p,2.944,.817,hue,1.148)
  }
  // Bottles and wax votives share a trestle, leaving the facing aisle open.
  const bottle=lathe([[.153,0],[.157,.4],[.13,.51],[.065,.571],[.056,.862],[.081,.886]])
  const bunch=join(Array.from({length:5},(_,i)=>bottle.clone().translate((i-2)*.361,0,.083*cos(i*3))))
  function trestle(p,wax){
    p(kit.slab,m.edge,0,1.074,1.012,4.816,.201,1.253,stone)
    for(const s of sides){
      p(kit.plinth,m.edge,s*1.812,0,1.012,.33,.985,.403,slate)
      p(kit.slab,metal,s*1.812,.823,1.012,.772,.118,.86,brass)
      light(p,1.999*s,1.529,1.012)
    }
    if(wax){
      for(let i=-4;i<=4;i++){
        const a=i*.301,h=.566+.312*cos(i*3.524)
        p(drum,m.plain,a,1.177+h/2,1.161,.112,h,.112,chalk,0,0,0,22)
        p(flame,m.glow,a,1.239+h,1.161,.062,.124,.061,amber)
      }
      p.light(0,1.983,1.161)
      p(kit.moon,metal,0,3.27,.581,.916,.917,.529,gold,0,0,.73)
    }else{
      for(const s of sides){
        p(bunch,metal,s*.916,1.177,.93,.954,.917,.954,s<0?patina:claret,0,0,0,23)
        for(let i=-2;i<=2;i++)p(drum,m.plain,s*.916+i*.344,1.995,.93+.083*cos((i+2)*3),.061,.128,.062,oak,0,0,0,17)
        p(kit.cup,metal,s*.511,1.176,1.411,.769,.778,.769,brass)
      }
      banner(p,ruby)
    }
    p.foot(2.408,1.658)
  }
  // Hanging roots between the wet joints, cut short above the pipe collars.
  const roots=join(Array.from({length:9},(_,i)=>grid(1,5,(u,v)=>[
    (i-4)*.149+(u-.5)*.123*(1-v)+.086*sin(i+v*6),-v*(.92+.644*cos(i*4)),.086*sin(i*7+v*4)
  ])))
  function grating(p){
    p(grate,metal,0,0,0,1,1,1,iron,0,0,0,59)
    for(const s of sides){
      p(cube,m.edge,s*3.426,2.662,0,.882,5.714,.964,stone)
      p(cube,metal,0,2.26+s*1.367,.069,6.184,.11,.121,brass)
    }
    p(cube,m.stone,0,6.013,0,7.62,2.121,.961,slate)
    p(cube,m.edge,0,.166,0,7.62,.339,.893,stone)
  }
  for(const e of layout.walls){
    const {x,z,base,h,nx,nz,angle,cell,other,block}=e
    if(e.seal||!ids.has(cell.id)&&!ids.has(other?.id))continue
    const a=ids.has(cell.id)?cell:other
    const {id,v}=a
    const p=frame(x,a.h,z,angle+(a===cell?0:PI))
    if(e.port){
      gate(p,id,e)
      continue
    }
    block[nx?'rx':'rz']=.791
    if(id===455&&nx===1||id===456&&nx===-1||v===53&&(id===454&&nz===-1||id===457&&nz===1)){
      grating(p)
      continue
    }
    const high=h+7.128
    put(cube,m.stone,x,(base+high)*.5,z,7.601,high-base,.894,cold(id)?0x788b91:0xa38d81,angle,0,0,112)
    for(const t of [cell,other]){
      if(!ids.has(t?.id))continue
      const sign=t===cell?1:-1,f=t===a?p:frame(x,t.h,z,angle+PI)
      const {id,v}=t,u=t.u-innerShift,k=u+v*7+nx*3+nz
      const side=nx*sign>0?'E':nx*sign<0?'W':nz*sign>0?'S':'N'
      const hue=tone(id)
      f(cube,m.edge,0,.296,.524,7.59,.589,.439,slate,0,0,0,61)
      f(cube,m.trim,0,4.647,.471,7.592,.381,.299,stone,0,0,0,48)
      for(const s of sides){
        f(kit.clusteredPier,m.edge,s*3.413,0,.418,.326,4.782,.318,stone,0,0,0,52)
        f(kit.plinth,metal,s*3.41,3.514,.411,.387,.17,.366,bronze,0,0,0,31)
      }
      if(cold(id)&&k%3===1)
        f(roots,m.plain,2.277,4.605,.723,1,1,1,.5+sin(k)>0?0x697845:0x476557,0,0,0,26)
      if(t.steps&&id!==453){
        if(k%2===0){
          f(cube,metal,0,2.728,.693,.081,.087,.563,bronze)
          light(f,0,2.282,.916)
        }else banner(f,hue)
        continue
      }
      if(id===518&&u===60&&side==='W')continue
      if(id===442&&side==='E'&&u===41)rack(f,true)
      else if(id===519&&side==='W'||id===523&&side==='W'&&u%2)trestle(f,true)
      else if(id===457&&nx||id===533&&side==='W'&&u%2===0||id===442&&side==='S'&&v===52)trestle(f,false)
      else if((id===443||id===455||id===533)&&side==='W')rack(f,false)
      else if(id===518&&u===61&&side==='N')hearth(f)
      else if(id===453&&side==='E'||id===456&&side==='E'&&u%2||id===523&&side==='N'||id===525&&side==='E'&&u===72||id===527&&side==='E'&&u===79)spring(f,id===525?ruby:teal)
      else if(id===526&&side==='E'&&u===75){
        f(disc,m.plain,0,2.772,.509,2.63,2.63,1,ink)
        f(wheel,m.turn,0,2.772,.871,1.257,1.257,1.22,patina)
        f(kit.ratchet,m.turn,0,2.772,1.371,2.643,2.643,1.285,brass)
        f(drum,metal,0,2.772,1.363,.32,.73,.32,bronze,0,q)
        for(const s of sides){
          const d=s*1.43
          f(spout,metal,d,5.386,.39,1,1,1,brass)
          f(drum,metal,d,4.817,1.537,.252,.176,.252,gold)
          f(rod,m.tide,d,2.41,1.537,.124,4.827,.153,water)
          f(disc,m.tide,d,.087,1.537,1.08,.826,1,water,0,-q)
          for(const r of [.34,.57,.81])f(hoop,m.glow,d,.097,1.537,r,r*.793,1,teal,0,-q)
        }
        f.foot(2.644,1.68)
      }else if(t.zone.type==='宝箱'){
        if(!nz){
          f(kit.ogive,m.plain,0,.092,.477,1.98,4.417,.087,wood)
          f(kit.archivolt,m.edge,0,.091,.685,1.98,4.417,.277,chalk)
          f(kit.giltRib,metal,0,.091,.708,1.98,4.417,.087,brass)
          for(const r of [1.068,1.19])f(hoop,metal,0,2.345,.536,r,r,1,brass)
          f(kit.crownMark,metal,0,2.079,.641,.723,.836,.152,gold)
          f(kit.star,m.glow,0,1.813,.706,.119,.183,.076,amber)
        }
        for(const s of sides)light(f,s*2.318,2.058,.77)
      }else if(id===520&&side==='N'||id===445&&side==='W'||id===534&&side==='N'||k%4===0){
        banner(f,id===520||id===445?amber:hue)
      }else{
        light(f,0,1.793,.772)
        if(cold(id)||id===525){
          f(drum,metal,0,3.99,.682,.167,7.597,.167,patina,0,0,q,55)
          for(const s of sides)f(drum,metal,s*2.162,3.99,.682,.23,.191,.23,brass,0,0,q,34)
        }
      }
    }
  }
  const move=finish()
  return (dt,pos)=>move(dt,pos,stage.value)
}
