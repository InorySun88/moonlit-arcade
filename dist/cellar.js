import * as T from './vendor/three.js'
import {PI,cos,sin,fade,V} from './geometry.js'
import {moving,place} from './outer-east.js'
import {mechanisms} from './outer-cellar.js'
import {hardware} from './outer-wall.js'
import {buildVotives} from './votive.js'
import {rift} from './cellar-rift.js'
import {cellarVault} from './cellar-vault.js'
import {decanter} from './cellar-decanter.js'
import {furnish} from './cellar-furnish.js'
import {fittings} from './cellar-islands.js'
import {workshop} from './cellar-workshop.js'

const brass=0xc79352,gold=0xf3cb82,iron=0x344052,stone=0xbbb3aa
const ruby=new T.Color(3.8,.13,.23),ice=new T.Color(.16,1.74,1.86)
export function buildCellar(parts){
  const {scene,layout,put,m,kit,cube,drum,ring,disc,stage,lanterns}=parts
  const {actor,finish}=mechanisms({scene,moving,place})
  const service=workshop(parts)
  const lightSlate=cellarVault(parts,service)
  buildVotives(parts)
  const lifts=layout.vintage.ladders.map(g=>hardware(parts,g)),marks=[]
  furnish(parts,service)
  const pour=decanter(parts),lower=rift(parts,service)
  function seal(t,c){
    for(const r of [1.21,1.39])put(ring,service.underfoot(m.glow),t.x,t.h+.032,t.z,r,r,.51,c,0,-PI/2)
    put(kit.star,service.underfoot(m.bronze),t.x,t.h+.029,t.z,.98,1,.087,gold,0,-PI/2)
    put(disc,m.seal,t.x,t.h+.012,t.z,1.18,1.18,1,c,0,-PI/2)
  }
  for(const id of [27,30,59,131,139])seal(layout.zones.get(id).center,ice)
  const portcullis=new Map(),handwheel=new Map()
  function grille({x,z,base:y,angle:r,port,stair},g){
    const p=(geo,mat,u,h,v,w,a,d,c)=>put(geo,mat,x+cos(r)*u+sin(r)*v,y+h,z+cos(r)*v-sin(r)*u,w,a,d,c,r,0,0,81)
    // The diverter gate spans the whole stair. Its jambs must follow
    // the side walls instead of narrowing the first tread to door width.
    const jamb=stair?3.574:2.99,width=stair?.184:.68
    for(const s of [-1,1]){
      p(kit.clusteredPier,m.edge,s*jamb,0,0,width,6.21,.71,stone)
      for(const h of [.31,1.28,4,5.71])p(kit.abacus,m.bronze,s*jamb,h,0,stair?.227:.78,.27,.82,brass)
      for(const face of [-1,1])p(kit.garnet,m.glow,s*(jamb-.04),1.85,face*.76,stair?.115:.21,.68,.2,ice)
    }
    p(kit.archivolt,m.edge,0,3.9,0,stair?3.49:2.81,3.56,.61,stone)
    p(kit.giltRib,m.bronze,0,3.9,0,stair?3.42:2.74,3.55,.71,gold)
    p(cube,m.stone,0,13.24,0,7.62,14,.62,iron)
    for(const s of [-1,1])p(cube,m.stone,s*(stair?3.621:3.31),3.14,0,stair?.389:1.04,6.32,.64,iron)
    if(port){
      p(cube,m.stone,0,10,-1.1,7.63,21,.39,iron)
      p(kit.ogive,m.plain,0,0,-.86,3.1,7.5,.16,0x10253c)
      for(const a of [1.25,1.53])p(ring,m.glow,0,2.42,-.58,a,a,.94,ice)
      p(kit.moon,m.bronze,0,2.42,-.32,1.12,1.12,.98,gold)
      seal(port.cell,ice)
      if(g===layout.vintage.tide){
        // The drop, road and crown light independently. The matching
        // prompt spells out precisely which conditions remain.
        const {pressure,crossing}=layout.vintage,dim=new T.Color(brass)
        const front=new T.Matrix4().makeRotationY(r).setPosition(x,y,z)
        for(const [i,condition] of [pressure,crossing,layout.avenue.outerGate].entries()){
          const u=(i-1)*1.15
          p(disc,m.plain,u,5.61,.74,.54,.54,1,iron)
          p(ring,m.bronze,u,5.61,.79,.53,.53,1.62,gold)
          // An unlit badge and its lit face never need to be drawn together.
          const mark=moving(scene,[kit.wineDrop,kit.star,kit.crownMark][i],m.bronze,brass,'逆潮闸 · 印记')
          const y0=i===1?5.61:5.23
          const local=new T.Matrix4().makeScale(.288,i===1?.3:.76,.04).setPosition(u,y0,.81)
          place(mark,local.premultiply(front))
          marks.push(pos=>{
            mark.visible=!stage.value&&(!pos||(pos.x-x)**2+(pos.y-y)**2+(pos.z-z)**2<42**2)
            if(!mark.visible||condition.open===(mark.material===m.glow))return
            mark.material=condition.open?m.glow:m.bronze
            mark.setColorAt(0,condition.open?ice:dim)
            mark.instanceColor.needsUpdate=true
          })
        }
      }
    }
    if(!g)return
    const bar=actor(g.name,x,y,z,r,g,93,1.38,(mat,t)=>mat.makeTranslation(0,5.34*fade(t,0,1),0),stair?null:portcullis)
    for(let i=-6;i<=6;i++){
      const a=i*(stair?.521:.38),h=6.42-.29*Math.abs(i)
      bar(cube,m.bronze,a,h/2,0,.113,h,.17,iron)
      bar(kit.grilleSpike,m.bronze,a,.02,0,1.46,1.28,1.44,brass)
      for(const v of [-.16,.16])bar(kit.garnet,m.bronze,a,3.49,v,.084,.18,.11,gold)
    }
    for(const h of [1.21,3.49,4.36])bar(cube,m.bronze,0,h,0,stair?6.95:4.91,.16,.24,brass)
    for(const s of [-1,1]){
      bar(ring,m.bronze,0,2.47,s*.18,.87,.87,1.31,gold)
      bar(kit.wineDrop,m.glow,0,1.92,s*.29,.35,1.12,.31,ruby)
    }
  }
  const {devices,tide}=layout.vintage
  for(const wall of layout.walls)if(wall.port)grille({...wall,angle:wall.angle+PI},wall.port.room===15?tide:null)
  for(const g of devices){
    if(g.edge&&!g.edge.bridge)grille(g.edge,g)
    if(g===tide)continue
    seal(g.trigger,ice)
    const {x:a,z:b,h}=g.trigger
    const x=a+2.1,z=b+2.1
    layout.block(x,z,.91,.68,2.31).layer=h
    const dial=service.make('fitting dial',fittings.dial)
    put(dial,service.material,x,h,z,1,1,1,0xffffff,0,0,0,26)
    put(kit.abacus,m.edge,x,h,z,.84,.33,.82,stone)
    put(drum,m.bronze,x,h+.84,z,.36,1.5,.36,brass)
    put(drum,m.bronze,x,h+1.36,z,.79,.37,.79,iron,0,PI/2)
    lanterns.push(V(x,h+1.6,z+.57))
    const wheel=actor(g.name,x,h+1.36,z+.29,0,g,58,1.27,(mat,t)=>mat.makeRotationZ(-PI*1.54*fade(t,0,1)),handwheel)
    for(const r of [.71,.82])wheel(ring,m.bronze,0,0,0,r,r,2.47,gold)
    wheel(kit.garnet,m.glow,0,-.182,.09,.22,.42,.23,ruby)
    wheel(cube,m.bronze,.081,.209,-.817,.059,.694,.048,brass,40,0,0,-.37)
    wheel(drum,m.bronze,0,0,-.853,.117,.124,.117,gold,40,0,PI/2)
    wheel(kit.garnet,m.glow,0,-.071,-.908,.056,.142,.051,ruby)
    for(let i=0;i<5;i++){
      const r=i*2*PI/5
      wheel(cube,m.bronze,.37*sin(r),.37*cos(r),0,.09,.82,.12,brass,40,0,0,-r)
      wheel(kit.vineCrest,m.bronze,.79*sin(r),.79*cos(r),.025,.17,.32,.13,gold,40,0,0,-r)
    }
    wheel(drum,m.bronze,0,.81,.17,.089,.48,.089,gold,40,0,PI/2)
  }
  lightSlate()
  const move=finish()
  return (dt,pos)=>{
    move(dt,pos,stage.value);pour(dt,pos);lower(dt,pos)
    for(const lift of lifts)lift(dt,pos)
    for(const update of marks)update(pos)
  }
}

// In a closed chamber the horizontal sightlines of the camera and its floor
// reflection coincide. Keep the complete chamber, plus a cone through each
// arch. Open shafts, stairs and overhead inspection keep the usual frustum.
export function cellarSight(layout){
  const rooms=new Map()
  for(const z of layout.zones.values()){
    if(z.cells.some(t=>t.open||t.step))continue
    const x=z.cells.map(t=>t.x),v=z.cells.map(t=>t.z)
    rooms.set(z,{left:Math.min(...x)-4,right:Math.max(...x)+4,
      back:Math.min(...v)-4,front:Math.max(...v)+4,doors:[]})
  }
  for(const e of layout.arches)for(const side of [1,-1]){
    const r=rooms.get((side===1?e.cell:e.other).zone)
    if(r)r.doors.push({x:e.x,z:e.z,nx:side*e.nx,nz:side*e.nz})
  }
  return (eye,plane)=>{
    const t=layout.at(eye.x,eye.z,plane),room=rooms.get(t?.zone)
    if(!room||Math.abs(plane-t.h)>.02||eye.y>plane+7||eye.y<plane)return
    for(const d of room.doors){
      const x=d.x-eye.x,z=d.z-eye.z,u=x*d.nz-z*d.nx
      d.dist=x*d.nx+z*d.nz
      if(Math.abs(d.dist)<1.3)return
      // A whole bay is wider than an arch. Extra clearance absorbs the
      // sub-metre movement that reuses the previous instance prefix.
      d.lo=(u-5)/d.dist;d.hi=(u+5)/d.dist
      d.a=Math.hypot(1,d.lo);d.b=Math.hypot(1,d.hi)
    }
    return (x,z,r)=>{
      if(x+r>room.left&&x-r<room.right&&z+r>room.back&&z-r<room.front)return true
      x-=eye.x;z-=eye.z
      for(const d of room.doors){
        const depth=x*d.nx+z*d.nz
        if(d.dist<0||depth+r<d.dist)continue
        const u=x*d.nz-z*d.nx
        if(u>=depth*d.lo-r*d.a&&u<=depth*d.hi+r*d.b)return true
      }
      return false
    }
  }
}
