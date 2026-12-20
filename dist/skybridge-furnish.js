import {Color,Matrix4} from './vendor/three.js'
import {flower,rosette,raceme} from './skybridge-gardens.js'
import {PI,tau,sin,cos,V,grid,join,tube} from './geometry.js'
import {front} from './outer-gate.js'
import {moving,place} from './outer-east.js'

const gold=0xe4b976,brass=0xaf8150,iron=0x353349,silver=0xe6eeff,patina=0x418e89
const velvet=0x5e2859,ebony=0x382032,slate=0x50637f
const mint=new Color(.39,2.31,1.71),ice=new Color(.73,1.48,2.73)
const sides=[-1,1],q=PI/2

export function furnishBridge({scene,stage,layout,put,kit,m,cube,drum,cap,lanterns}){
  const metal=m.bronze
  const silk=grid(16,8,(u,v)=>[(u-.5)*(1-.25*v),v-.16*Math.abs(2*u-1)*(1-v),
    (.08+.08*(1-v))*sin(u*19+v*3)+.32*(1-v)**2])
  // Lamps sit directly on the parapet. Only the outward side carries silk.
  for(const {cell,other,port,x,z,h,angle} of layout.walls){
    if(port||other||cell.step||cell.zone.kind!=='span')continue
    const k=cell.i+cell.j
    if(k%2||Math.abs(cell.i+2*cell.j)%3===1||cell.id===23||cell.id===2)continue
    const p=front(put,x,h,z,angle)
    const flag=k%6===0
    p(kit.clusteredPier,metal,0,.99,0,.15,flag?6.52:1.24,.15,brass)
    p(cap,metal,0,2.14,0,.39,.48,.39,gold,0,PI)
    p(kit.garnet,m.glow,0,2.36,0,.33,1.28,.39,mint,0,0,0,124)
    p(cap,metal,0,4,0,.39,.93,.39,patina)
    for(const s of sides)p(cube,metal,s*.29,2.96,0,.057,1.27,.057,gold)
    if(flag){
      p(drum,metal,0,7.43,0,.063,3.05,.063,gold,0,0,q)
      p(silk,m.cloth,0,3.99,.16,3.17,3.44,1,new Color(.5,1.45,3.2))
      p(kit.grilleSpike,metal,0,8.47,0,1.61,1.98,1.61,gold,0,PI)
    }
    lanterns.push(V(x,h+2.84,z))
  }

  function base(p,w,d){
    p(kit.plinth,m.edge,0,0,0,w,.29,d,slate)
    p(kit.plinth,metal,0,.29,0,w*.94,.08,d*.94,brass)
  }
  // The mill uses a moving rotor, while the wind-eye ritual turns continuously.
  const vane=grid(3,7,(u,v)=>{
    const a=u*(.28+.37*v)+.63*v,r=.15+.85*v
    return [r*cos(a),r*sin(a),(.5-u)*(.41-.24*v)]
  })
  const blades=join(Array.from({length:8},(_,j)=>vane.clone().scale(1.96,1.96,1.9).rotateZ(j*tau/8)))
  const rotor=moving(scene,blades,metal,silver,'绞盘风箱')
  const axle=new Matrix4(),spin=new Matrix4()
  let phase=0
  function fan(p,id,x,y,z,angle){
    base(p,2.2,1.1)
    for(const s of sides){
      p(kit.clusteredPier,metal,1.93*s,.37,0,.18,4.51,.26,patina)
      p(cap,metal,1.93*s,5.47,0,.3,1.18,.3,brass)
      p(kit.dialRim,metal,0,2.72,s*.45,2.04,2.04,1.85,brass)
      p(cube,metal,0,2.72,s*.55,4.17,.13,.14,iron)
      p(kit.star,m.glow,0,2.72,s*.81,.32,.45,.58,mint)
    }
    p(drum,metal,0,2.72,0,.49,1.55,.49,patina,0,q)
    if(id===15)axle.makeRotationY(angle).setPosition(x,y+2.72,z)
    else p(blades,m.turn,0,2.72,0,1,1,1,gold)
    return [2.2,1.1,6.07]
  }
  function spool(p){
    base(p,2.14,1.14)
    for(const s of sides){
      p(kit.clusteredPier,metal,1.37*s,.37,0,.22,1.78,.6,slate)
      p(kit.ratchet,metal,1.82*s,1.92,0,2.64,2.64,1.73,brass,q)
      p(kit.dialRim,metal,1.07*s,1.92,0,1.03,1.03,1.43,patina,q)
      p(drum,metal,s*.74,3.22,.71,.044,2.7,.044,gold)
      p(kit.garnet,m.glow,s*.74,4.52,.71,.13,.61,.15,mint)
    }
    p(drum,metal,0,1.92,0,.21,4.17,.21,iron,0,0,q)
    for(let j=-6;j<=6;j++)p(drum,metal,j*.154,1.92,0,.77,.143,.77,j%2?brass:gold,0,0,q)
    return [2.14,1.14,5.18]
  }
  function chimes(p){
    base(p,2.35,.82)
    for(const s of sides){
      p(kit.clusteredPier,metal,s*1.99,.37,0,.16,6.12,.28,patina)
      p(cap,metal,s*1.99,7.04,0,.31,1.17,.31,gold)
    }
    p(kit.archivolt,metal,0,5.85,0,2,2,.33,gold)
    p(cube,metal,0,5.84,0,4.24,.24,.44,brass)
    for(let i=-3;i<=3;i++){
      const u=i*.55,y=1.03+.51*Math.abs(i)
      p(drum,metal,u,5.38,0,.027,1.01,.027,brass)
      p(drum,metal,u,(4.89+y)/2,0,.171,4.89-y,.171,silver)
      p(kit.lampBell,metal,u,y-.18,0,.78,1,.78,gold)
      p(kit.garnet,m.glow,u,y-.46,0,.089,.35,.146,i?mint:ice)
    }
    return [2.35,.82,7.95]
  }
  function bell(p){
    base(p,2.4,1.92)
    for(const s of sides){
      p(kit.clusteredPier,metal,s*2.06,.37,0,.24,6.97,.36,iron)
      for(const y of [1.18,5.84,7.19])p(kit.plinth,metal,s*2.06,y,0,.31,.23,.45,gold)
      p(cap,metal,s*2.06,8.19,0,.33,1.61,.33,silver)
    }
    p(drum,metal,0,6.72,0,.31,4.74,.31,gold,0,0,q)
    p(kit.lampBell,metal,0,2.15,0,5.13,14.73,5.13,patina)
    p(kit.garnet,m.glow,0,.83,0,.43,2.88,.5,mint)
    for(const [y,r] of [[2.2,1.8],[2.57,1.82],[5.88,.86]])
      p(kit.dialRim,metal,0,y,0,r,r,1.29,gold,0,q)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      p(kit.star,metal,1.32*sin(a),3.88,1.32*cos(a),.28,.74,.45,gold,a,-.22)
    }
    return [2.4,1.92,9]
  }
  function throne(p){
    base(p,2.43,2.14)
    p(kit.plinth,m.edge,0,.37,0,2.14,.35,1.91,silver)
    p(kit.plinth,m.plain,0,.72,0,1.37,.86,1.42,ebony)
    p(kit.plinth,m.plain,0,1.58,0,1.32,.27,1.47,velvet)
    p(kit.ogive,m.plain,0,1.7,-.83,1.41,6.66,.51,velvet)
    p(kit.archivolt,metal,0,1.7,-.72,1.46,6.72,.5,gold)
    p(kit.crownMark,metal,0,5.17,-.61,1.02,1.48,.12,gold)
    p(kit.garnet,m.glow,0,5.24,-.47,.26,1.03,.2,mint)
    p(kit.dialRim,metal,0,8.27,-2.16,3.41,3.41,1.54,gold)
    for(let n=0;n<22;n++){
      const a=tau*n/22
      p(kit.grilleSpike,metal,sin(a)*4.47,8.27+cos(a)*4.47,-2.15,1.61,2.15,1.4,gold,0,0,PI-a)
      p(kit.garnet,m.glow,sin(a)*3.37,8.27+cos(a)*3.37,-2.06,.13,.58,.18,mint,0,0,-a)
    }
    for(const s of sides){
      p(kit.clusteredPier,metal,s*1.38,.72,.98,.19,1.63,.22,brass)
      p(kit.plinth,metal,s*1.38,2.25,0,.27,.24,1.32,gold)
      p(kit.clusteredPier,metal,s*1.59,.72,-1.1,.25,6.35,.28,patina)
      p(cap,metal,s*1.59,8.28,-1.1,.49,2.49,.49,gold)
      for(let i=0;i<6;i++){
        const quill=[s*1.34,3.91+.46*i,-1.39-.09*i,.84,4.98+.41*i,1.16]
        const tilt=s*(.166*i-1.07)
        p(s<0?kit.leftPinion:kit.pinion,metal,...quill,silver,0,0,tilt)
        p(s<0?kit.leftRachis:kit.rachis,metal,...quill,gold,0,0,tilt)
      }
      p(kit.thorn,metal,s*1.12,1.71,1.36,.62,1.32,.17,gold,s<0?PI:0)
    }
    // A pair of living briars starts inside the dais and winds over both
    // faces of the silver wings. Leave the cushion and the centre aisle clear.
    const branch=[[1.88,.64,-.07],[1.66,2.48,-.42],[2.49,4.64,-.36],[3.36,5.98,-.58],
      [2.87,7.49,-.63],[1.53,8.64,-.32],[.79,9.47,-.13],[0,10.3,-.66]]
    for(const s of sides){
      const u=s*1.86
      p(drum,metal,u,1.17,1.46,.19,.97,.19,brass)
      for(const y of [.82,1.44])p(drum,metal,u,y,1.46,.37,.16,.37,gold)
      p(kit.basin,m.edge,u,1.46,1.46,.51,.49,.51,silver)
      p(drum,m.tide,u,1.88,1.46,.49,.054,.49,patina)
      p(kit.garnet,m.glow,u,1.87,1.46,.116,.5,.13,mint)
      for(const back of [false,true]){
        const path=branch.map(([x,y,z])=>[s*x,y,back?-2.38-z*.37:z])
        p(tube(path,.19,7,29),metal,0,0,0,1,1,1,0x82543c)
        const curl=path.map(([x,y,z],i)=>[x+.26*sin(3*i),y,z+.24*cos(i*2)])
        p(tube(curl,.097,5,32),metal,0,0,0,1,1,1,gold)
        for(const [j,[x,y,z]] of path.entries()){
          if(!j||j===path.length-1)continue
          const scale=[0,.37,.51,.84,.55,.67,.4][j],f=back?-1:1
          const a=back?PI:0
          p(rosette,m.plain,x,y,z+.15*f,scale*1.39,scale*.62,scale*1.32,0x317561,a,1.18,s*j)
          p(flower,m.plain,x,y,z+.53*f,scale*1.05,scale*.78,scale*1.09,j%2?0xd68fde:0xffd9e1,a,1.36,j)
          p(kit.garnet,m.glow,x,y-.08,z+f*(.46+scale*.48),.11,.24,.12,ice)
          p(kit.thorn,metal,x,y,z,.67,.94,.19,gold,a,0,s*1.14)
          if(j===3||j===5)p(raceme,m.plain,x+.39*s,y,z,.76,.81,1,0xe898b5,j)
        }
      }
      for(let i=0;i<5;i++){
        const t=i*.63
        p(kit.garnet,m.glow,u+.21*cos(t),.75,.16+.53*sin(t),.081,.33,.082,mint)
      }
    }
    p(kit.crownMark,metal,0,9.4,-.28,1.62,1.75,.25,gold)
    for(const u of [-1.25,0,1.25])p(kit.garnet,m.glow,u,11.05,-.18,.129,.48,.16,mint)
    return [2.43,2.14,13.6]
  }
  function rack(p){
    base(p,2.16,.79)
    for(const s of sides)p(kit.clusteredPier,metal,1.91*s,.37,-.3,.14,2.97,.21,brass)
    for(const y of [1.05,2.8])p(cube,metal,0,y,-.3,4.22,.19,.31,ebony)
    for(let i=-2;i<=2;i++){
      const x=i*.74,h=4.1-.45*Math.abs(i)
      p(drum,metal,x,.37+h/2,0,.073,h,.073,brass)
      p(kit.grilleSpike,metal,x,h+1.32,0,1.3,2,1.4,silver,0,PI)
      p(kit.escutcheon,metal,x,1.22,.31,.35,1.32,.17,i%2?iron:patina)
      p(kit.star,metal,x,2,.36,.21,.39,.37,gold)
    }
    return [2.16,.79,5.43]
  }
  function urns(p){
    base(p,2.19,1.18)
    p(kit.plinth,m.edge,0,.37,0,1.83,.57,.88,slate)
    for(const s of sides){
      p(kit.urn,metal,1.29*s,.94,0,1.73,2.21,1.73,brass)
      p(kit.urn,metal,.64*s,.94,.44,1,1.39,1,patina)
    }
    p(kit.urn,metal,0,.94,-.22,3.56,4.73,3.56,patina)
    p(kit.garnet,m.glow,0,1.42,.66,.183,.61,.08,mint)
    return [2.19,1.18,3.7]
  }
  function shrine(p){
    base(p,2.19,1.63)
    p(kit.clusteredPier,metal,0,.37,0,1.08,1.96,.93,slate)
    p(kit.plinth,metal,0,2.33,0,1.79,.24,1.24,gold)
    p(kit.garnet,m.glow,0,2.57,0,.49,3.79,.58,ice)
    for(const s of sides){
      p(s<0?kit.leftPinion:kit.pinion,metal,s*.47,2.58,0,1.21,4.22,1.1,silver)
      p(kit.thorn,metal,s*.36,2.57,.53,1.67,2.91,.26,gold,s<0?PI:0)
      p(kit.lampBell,metal,s*1.44,2.96,.84,.9,1.38,.9,brass,0,PI)
      p(kit.garnet,m.glow,s*1.44,2.92,.84,.21,.87,.23,mint)
    }
    return [2.19,1.63,6.8]
  }
  function ballast(p){
    base(p,2.18,1.06)
    for(const s of sides)p(kit.clusteredPier,metal,s*1.91,.37,0,.18,6.24,.32,patina)
    p(cube,metal,0,6.61,0,4.23,.36,.66,gold)
    for(const i of [-1,0,1]){
      const x=i*1.22,y=2.4+1.11*i
      p(drum,metal,x,(6.56+y)/2,0,.069,6.56-y,.069,silver)
      p(kit.clusteredPier,metal,x,y-.69,0,.47,1.37,.55,iron)
      for(const s of sides)p(kit.plinth,metal,x,y+s*.57-.09,0,.52,.18,.6,gold)
      p(kit.garnet,m.glow,x,y-.4,.54,.133,.78,.14,mint)
    }
    return [2.18,1.06,6.8]
  }
  const bat=join([kit.leftBatWing,kit.batWing]),hem=join([kit.leftBatHem,kit.batHem])
  function roost(p){
    base(p,2.31,1.29)
    p(kit.clusteredPier,metal,0,.37,0,.73,3.7,.76,slate)
    p(kit.plinth,metal,0,4.07,0,1.18,.34,.99,brass)
    p(kit.garnet,m.glow,0,4.41,0,.72,2.29,.71,ice)
    p(bat,metal,0,5.84,-.49,4.1,3.22,1.19,patina)
    p(hem,metal,0,5.84,-.31,4.1,3.22,1.19,gold)
    for(const s of sides)p(kit.thorn,metal,s*.17,1.11,.87,1.92,2.77,.37,gold,s<0?PI:0)
    return [2.31,1.29,7.14]
  }
  const rooms={
    5:[ballast,spool],6:[chimes,spool,spool],7:[shrine,chimes],12:[chimes,ballast],
    13:[ballast,ballast,rack],15:[fan,spool,ballast],16:[ballast,ballast,spool],
    17:[shrine,urns,urns],18:[rack,rack,rack],21:[rack,chimes,rack],
    25:[roost,urns,urns],28:[urns,rack,shrine],33:[shrine,rack,rack],36:[spool,ballast,rack],
    43:[urns,shrine,shrine,urns,urns],44:[fan,chimes,chimes],45:[shrine,bell,bell],
    42:[throne,shrine,shrine,chimes,chimes],51:[spool,rack],52:[spool,spool,urns],
    55:[urns,urns,urns],58:[urns,rack],61:[rack,shrine],63:[rack,rack,spool],64:[shrine,urns],
    67:[chimes,rack,rack],68:[urns,spool],
    73:[rack,urns],75:[rack,rack,ballast],76:[shrine,chimes],79:[roost,rack,rack],
    80:[spool,urns],81:[rack,shrine,rack],85:[rack,bell],86:[bell,chimes,chimes,shrine],
    87:[ballast,rack,rack],88:[chimes,bell,bell],91:[shrine,urns,rack],92:[spool,ballast],93:[rack,rack,roost],
    100:[chimes,chimes,ballast],101:[ballast,spool],102:[spool,spool,ballast]
  }
  for(const {id,cells,h,i,j,center} of layout.zones.values()){
    const items=rooms[id]
    if(!items)continue
    if(id===42){
      const x=center.x-3.8,z=center.z+34.2
      put(cube,m.carpet,x,h+.014,z,10.2,.024,91.2,0xa56097,0,0,0,144)
      for(const s of sides){
        put(cube,metal,x+s*5.1,h+.031,z,.14,.021,91.2,gold,0,0,0,144)
        for(let t=-5;t<=5;t++)
          put(kit.star,metal,x+s*4.46,h+.049,z+t*7.6,.48,1.23,.06,gold,0,-q,0,72)
      }
    }
    // A plinth straddles four clear bays. Every third intersection carries
    // masonry, and the start mark and lever share the central bay.
    const free=new Set(cells.filter(t=>!t.step&&t!==center).map(t=>t.i+256*t.j))
    const corners=[]
    for(const t of cells){
      if(!(t.i%3||t.j%3)||![0,1,256,257].every(d=>free.has(t.i+256*t.j+d)))continue
      corners.push({a:t.i+.5-i,b:t.j+.5-j,x:t.x+3.8,z:t.z-3.8})
    }
    const targets=[[0,1.5],[-2.5,id%3-1],[2.5,id===15?-2:id%3-1],[-2.5,3.5],[2.5,3.5]]
    for(const [n,model] of items.entries()){
      if(!corners.length)break
      const [u,v]=targets[n]
      const score=t=>Math.hypot(t.a-u,t.b-v)
      corners.sort((a,b)=>score(a)-score(b))
      const {a,b,x,z}=corners.shift()
      const angle=Math.abs(a)>Math.abs(b)?-Math.sign(a)*q:b>0?0:PI
      const emit=front(put,x,h,z,angle)
      const [rx,rz,top]=model((g,mat,x,y,z,w,H,d,c,r,ax,az)=>
        emit(g,mat,x,y,z,w,H,d,c,r,ax,az,model===throne?70:Math.max(w,H,d)<.44?27:48),id,x,h,z,angle)
      Object.assign(layout.block(x,z,rx,rz,top),{layer:h,angle})
      if(model!==rack)lanterns.push(V(x,h+2.7,z))
    }
  }
  place(rotor,axle)
  return (dt,pos)=>{
    rotor.visible=!stage.value&&(!pos||rotor.boundingSphere.center.distanceToSquared(pos)<48**2)
    if(!rotor.visible||layout.survey.devices[0].open)return
    phase+=dt*1.28
    place(rotor,spin.makeRotationZ(phase).premultiply(axle))
  }
}
