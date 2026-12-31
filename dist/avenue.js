import {routeGrilles} from './avenue-route-grilles.js'
import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,grid,tube,rings} from './geometry.js'
import {front} from './outer-gate.js'
import {wallFittings} from './outer-fittings.js'
import {buildVotives} from './votive.js'
import {ruby,overflow} from './cellar-decanter.js'
import {arcades} from './cellar-arcade.js'
import {inlays} from './cellar-inlay.js'
import {workshop} from './cellar-workshop.js'
import {banquet} from './cellar-banquet.js'
import {stores} from './cellar-stores.js'
import {craft} from './cellar-craft.js'
import {fittings,towerSite} from './avenue-plan.js'
import {avenueFoundations} from './avenue-foundations.js'
import {skyline,towerProfiles} from './avenue-skyline.js'
import {avenueMonuments} from './avenue-monuments.js'

const flags=[1,4,7,10,16,18,24,28,31,33]
const sides=[-1,1],iron=0x282a3d,slate=0x52566a,ash=0x939198,bone=0xe3dac9
const jade=0x32635e,blue=0x234369,wine=0x872238,gold=0xeebb73,brass=0xb37c47
const fire=new T.Color(4.6,1.61,.37),ice=new T.Color(.34,1.92,2.86),red=new T.Color(2.86,.07,.12)
const roof=z=>z.height<0?6.92:z.type.includes('Boss')?12.7:z.district===3?7.7:8.26
const tint=z=>[wine,wine,blue,jade,0x62243b,wine,blue][z.district]

// The casks come from 03. Their stamped heads, bottle labels, copper hoops
// and pressing tools continue from the wharf to the Avenue receiving rooms.
const stock={
  3:'pikes',4:'blades',6:'pikes',7:'tools',9:'vestments',10:'bolts',11:'standard',13:'strongbox',14:'pikes blades',
  23:'blades',28:'rig',30:'ledger',32:'barrels crates',45:'standard standard',54:'bolts shears',57:'vestments',
  16:'pikes',17:'score',18:'score votives',19:'taperTree',21:'score',22:'rig',24:'tools',26:'score',27:'flowers',
  31:'score books',33:'score',36:'vestments',37:'flowers',39:'leftSettle',40:'score ledger',41:'bank',47:'standard flowers',
  49:'score',50:'bolts',51:'scales',55:'cot bottles',84:'goldFire',85:'chart',
  100:'register',101:'crates',102:'forge tools',103:'strongbox',104:'spanners',106:'cot',107:'bolts',108:'rig',
  116:'register',121:'pikes',122:'blades',123:'altar',124:'blades',125:'cot',129:'rightSettle',133:'ledger',134:'bank',
  137:'taperTree',138:'tools',139:'register',141:'picks',142:'seals',143:'books',144:'register',146:'votives',147:'taperTree',
  152:'flowers',153:'leftSettle',154:'bolts',155:'oval',156:'silversmith',157:'casket',159:'vestments',160:'pans',
  161:'cordial',166:'vestments',169:'score',170:'books',173:'flowers',174:'leftSettle',175:'score',183:'planks',184:'crates',
  186:'rightSettle',187:'leftSettle',188:'windlass',192:'score',193:'casket',194:'books',195:'windowDesk',196:'votives',
  29:'cellar decanters',46:'royalFire altar',63:'vault',64:'taperTree',65:'safe',66:'crates trio',68:'barrels',
  202:'barrels scales',203:'barrels trio barrels barrels',204:'ledger cellar',206:'libation votives',207:'windlass bracedTun',
  211:'trio windlass',212:'hoops barrels',216:'cot',217:'keys',218:'bank',219:'cellar decanters',
  228:'winepress trio',230:'bracedTun',231:'spanners windlass',232:'towels',235:'rig',236:'cellar bottles',
  237:'pans trio',238:'scales',239:'china',240:'decanters',241:'bottles',242:'roseTuns',243:'trio cellar',
  244:'books',245:'cot towels',248:'votives',249:'taperTree',250:'register',251:'libation',253:'votives',
  255:'altar taperTree',256:'votives',257:'bolts',258:'standard',259:'taperTree',261:'vault',262:'seals',
  265:'crates',266:'bottles',267:'scales',
  271:'blades',274:'pikes',275:'blades',276:'forge',277:'safe',278:'cot',279:'tools',285:'seals',288:'altar',289:'blades',
  290:'ledger',291:'standard',292:'windlass',294:'royalFire',295:'keys',296:'pikes',300:'blades',301:'vault',
  303:'chart',306:'ledger',307:'votives',308:'forge',309:'tools',310:'register',311:'score',313:'silversmith',
  318:'score',319:'altar',321:'windlass',322:'spanners',323:'scales',325:'chart',326:'books',327:'chart',333:'vault',335:'ledger'
}

// Ground-level rooms form two continuous street fronts. Cut the doors from
// the very edges used by collision, including the flights below street level.
function precinct(parts,service){
  const {layout,m,kit:k,box,put,cube,cap,drum,disc,ring,arch,lanterns,candles}=parts
  const bake=wallFittings({...parts,packJoinery:true}),bays=new Map()
  const build=parts.workshopFittings?.bind(bake,parts.proxies)??bake
  // The receiving rooms use only part of the cellar's arcade set. Resolve each
  // model in the shared workshop when placing its first bay, still during build.
  const vaultWall=arcades({
    make:(name,build)=>()=>service.make(name,build),
    draw:(p,model,...placement)=>service.draw(p,model(),...placement)
  })
  const brocade=new Set([29,46,63,64,206,218,239,240,249,251,255,258,259,261])
  const column=(p,x,y,z,r,h)=>{
    p(k.clusteredPier,m.edge,x,y,z,r,h,r,ash,0,0,0,58)
    p(k.abacus,m.edge,x,y,z,r*1.3,.41,r*1.3,bone)
    p(k.abacus,m.bronze,x,y+h-.25,z,r*1.32,.22,r*1.32,brass)
  }
  function flame(p,s,y,light){
    p(k.lampBell,m.bronze,s,y,.76,.84,.83,.84,brass)
    p(k.garnet,m.glow,s,y+.175,.76,.121,.492,.121,light)
    p(cube,m.bronze,s,y+.028,.528,.12,.094,.67,gold)
  }
  function door(e){
    const {angle,x,z,h,cell,other,gate}=e,p=front(put,x,h,z,angle)
    if(e.promenade)return
    const a=cell.zone,b=other.zone
    if(e.stair){
      // Step the ceiling with the stairs. Close the gap between consecutive
      // vaults without placing a wall across the rising half of a tread.
      if(a.district===4||b.district===4||a.inside&&b.inside){
        const low=roof(cell.h<other.h?a:b)-4.48,high=roof(cell.h>other.h?a:b)
        p(cube,m.stone,0,(low+high)/2,0,7.63,high-low+.13,.47,slate)
        p(cube,m.edge,0,low,0,7.63,.33,.69,ash)
        for(const s of sides){
          p(cube,m.stone,s*2.99,low/2-2,0,1.67,low+4,.56,slate)
          column(p,s*2.17,-3.22,0,.27,low+3.19)
          for(const face of sides)flame(front(put,x,h,z,angle+(face<0?PI:0)),s*2.19,.16,fire)
        }
      }
      return
    }
    const enclosed=a.inside||b.inside
    if(!enclosed&&!gate&&a.district===b.district)return
    const top=Math.max(a.inside?roof(a):0,b.inside?roof(b):0)
    // The opening is 4.2 m clear between the fluted piers.
    for(const s of sides){
      if(enclosed)p(cube,m.stone,s*3.04,top*.5,0,1.57,top,.73,slate,0,0,0,96)
      column(p,s*2.35,0,0,.34,4.48)
      for(const face of sides){
        const q=front(put,x,h,z,angle+(face>0?0:PI))
        q(cube,m.trim,s*2.35,.38,.16,1.01,.63,.81,bone)
        q(cube,m.bronze,s*2.35,.735,.16,.98,.08,.88,gold)
        flame(q,s*2.36,2.06,gate?ice:fire)
      }
    }
    if(enclosed){
      p(k.spandrel,m.stone,0,4.18,.34,2.32,2.49,.7,slate,0,0,0,98)
      p(cube,m.stone,0,(top+6.7)/2,0,4.67,top-6.64,.7,slate,0,0,0,98)
    }
    p(arch,m.edge,0,4.24,0,.705,.68,1.42,bone)
    for(const f of sides){
      const q=front(put,x,h,z,angle+(f>0?0:PI))
      q(k.escutcheon,m.bronze,0,5.6,.61,.46,.93,.13,gold)
      q(k.garnet,m.glow,0,5.86,.66,.109,.36,.109,gate?ice:fire)
      q(cube,m.bronze,0,.026,.28,4.46,.045,.064,gold)
    }
    if(enclosed)lanterns.push(V(x,h+2.6,z))
  }
  for(const e of layout.arches)door(e)
  const isLadder=e=>layout.avenuePlan.ladders.some(g=>
    e.cell===g.foot&&e.nz===1||e.cell===g.trigger&&e.nz===-1)
  for(const e of layout.walls){
    const {h,x,z,base,angle,cell,other,port,nx,nz}=e
    if(isLadder(e)||port&&port.room!==68)continue
    const a=cell.zone,b=other?.zone,p=front(put,x,h,z,angle)
    if(port){
      // A sealed, glazed door at the same height as the 01 barrel wharf.
      p(cube,m.stone,0,3.53,0,7.6,7.1,.65,iron)
      p(k.ogive,m.ruby,0,0,.52,2.33,6.23,.21,bone)
      p(k.archivolt,m.edge,0,0,.69,2.39,6.29,.32,bone)
      p(k.giltRib,m.bronze,0,0,.79,2.27,6.23,.2,gold)
      p(k.vineCrest,m.bronze,0,1.94,.87,1.09,1.54,.16,gold)
      for(const s of sides)flame(p,s*2.55,1.9,fire)
      continue
    }
    // Only the gallery edges inside the shaft are open to the three storeys.
    const well=Math.abs(x+30.4)<=11.41&&Math.abs(z+136.8)<=11.41
    const vault=a.district===4&&!well
    const top=Math.max(a.inside||vault?a.height+roof(a):h+1.08,b?.inside?b.height+roof(b):h+1.08)
    const high=a.inside||b?.inside||vault
    // Over a sword pit or bell crypt, end the wall at the floor slab.
    const support=!other&&base===0?(cell.overpass?2.5:4.8):.62
    const H=top-base+support
    box(x,top-H/2,z,7.61,H,high?.72:.52,m.stone,high?slate:ash,angle,high?132:88)
    if(high){
      p(cube,m.edge,0,top-h-.23,0,7.62,.386,.94,bone,0,0,0,108)
      p(cube,m.bronze,0,top-h-.53,0,7.6,.083,.848,brass,0,0,0,72)
    }else{
      p(cube,m.edge,0,.998,0,7.62,.209,.716,bone,0,0,0,101)
      p(cube,m.bronze,0,.824,0,7.61,.061,.61,brass)
      if(a.district===3&&cell.h>=17.9&&cell.h<19){
        for(const s of [-1,0,1]){
          p(cube,m.stone,s*2.53,1.43,0,1.14,.81,.69,ash,0,0,0,150)
          p(cube,m.edge,s*2.53,1.87,0,1.27,.15,.81,bone,0,0,0,146)
        }
      }
    }
    for(const [t,sign] of [[cell,1],[other,-1]]){
      if(!t||t.cut)continue
      const r=angle+(sign>0?0:PI),q=front(put,x,t.h,z,r),zone=t.zone
      if(high){
        const H=top-t.h,sill=t.h<0?.81:1.58
        column(q,-3.39,0,.37,.32,H-.42)
        q(cube,m.trim,0,.36,.394,7.61,.69,.18,ash)
        q(cube,m.bronze,0,.718,.479,7.61,.078,.11,brass)
        if(zone.district===4&&zone.inside&&H>=6.8){
          // Receiving rooms are lower than 03's vaults. Compress the ribs,
          // but keep the width, floor line and bottle racks at the same scale.
          const fit=(g,m,x,y,z,w,h,d,...args)=>q(g,m,x,y*.76,z,w,h*.76,d,...args)
          const rich=brocade.has(t.id),deep=t.h<-36
          const style=rich?(nz?(deep?'choir':'rose'):'royal'):
            deep?'banner':nz?'panels':'lancets'
          vaultWall(fit,style,25,0xffffff,nz===0,null,rich||deep)
        }else if(H>5.8){
          const lit=(t.u+2*t.v+t.id)%3!==0,rich=t.id%4===0||zone.type.includes('Boss')
          q(k.ogive,lit?(zone.district===2||zone.district===6?m.glass:m.ruby):m.plain,0,sill,.414,1.48,H-1-sill,.1,lit?bone:iron,0,0,0,67)
          q(k.archivolt,m.edge,0,sill,.533,1.54,H-1-sill,.19,ash,0,0,0,65)
          q(k.giltRib,m.bronze,0,sill,.574,1.47,H-1-sill,.1,brass)
          if(lit)q(rich?k.regalLight:k.tracery,m.edge,0,sill,.51,1.46,H-1-sill,.095,bone,0,0,0,68)
          if(rich)for(const s of sides)q(k.pennon,m.cloth,s*2.64,H-4.25,.53,.59,3.53,.49,tint(zone))
          if(!lit)flame(q,2.73,1.77,t.h<0?fire:ice)
        }
      }
      if((zone.type==='隐藏Boss'||zone.id===172)&&nz*sign===-1)continue
      if(!(fittings[t.id]||stock[t.id])||t.mirror||t.bolt||t.returnMirror||t.steps||t===zone.shrine)continue
      if(!bays.has(t.id))bays.set(t.id,[])
      bays.get(t.id).push({x,z,r,t,nx:-nx*sign,nz:-nz*sign})
    }
  }
  for(const a of layout.zones.values()){
    const {id,cells,inside,height:y,d,w}=a
    const x=cells[0].x+3.8*(d-1),z=cells[0].z-3.8*(w-1)
    if(inside){
      const h=roof(a)
      box(x,y+h,z,7.6*d,.49,7.6*w,m.stone,slate,0,126)
      box(x,y+h+.193,z,7.6*d+.15,.291,7.6*w+.15,m.edge,tint(a),0,130)
      // A vaulted canopy follows the long axis. The bindings sit above the camera.
      const north=w===d&&cells[0].steps?!!cells[0].steps[0].dz:w>=d
      const len=north?w:d,width=north?d:w
      for(let i=0;i<len;i++){
        const u=(i-(len-1)/2)*7.6
        const e=front(put,x+(north?0:u),y,z+(north?u:0),north?0:PI/2)
        e(arch,m.edge,0,h-2.55,0,width*.986,.55,1.11,ash)
        for(const side of sides)e(cube,m.bronze,side*width*3.31,h-1.62,0,.15,3.27,.15,brass)
      }
      if(cells.length>=4){
        put(drum,m.bronze,x,y+h-1.46,z,.06,2.94,.06,brass)
        put(ring,m.bronze,x,y+h-2.78,z,1.62,1.62,1.32,brass,0,PI/2)
        for(let j=0;j<8;j++)put(k.garnet,m.glow,x+1.612*sin(j*PI/4),y+h-2.89,z+1.612*cos(j*PI/4),.074,.33,.074,y<0?fire:ice)
        lanterns.push(V(x,y+3.64,z))
      }
      if(y===0&&cells.length>=5&&Math.abs(x)>65&&id%3===0){
        const H=9+id%5,c=tint(a)
        put(drum,m.stone,x,y+h+H*.5,z,4.12,H,4.12,ash,0,0,0,212)
        put(drum,m.edge,x,y+h+H,z,4.57,.75,4.57,bone,0,0,0,212)
        put(cap,m.edge,x,y+h+H+6,z,4.83,12,4.83,c,0,0,0,275)
        put(k.spire,m.bronze,x,y+h+H+11.4,z,1.21,2.61,1.21,gold,0,0,0,207)
      }
    }
    if(y>0&&a.district<4&&(id<78||id===79||id>95&&id<=178||id===182)){
      // The lower flight occupies one storey. Masonry fills the void below
      // it, except at the organ loft and where the street passes under 5F.
      const top=y-(cells.some(t=>t.cut)?4.85:.37)
      if(top>0)box(x,(top-4.7)/2,z,7.6*d-.07,top+4.7,7.6*w-.07,m.stone,slate,0,208)
    }else if(y>=0&&!cells.some(t=>t.cut)){
      box(x,y-1.45,z,7.6*d-.06,2.1,7.6*w-.06,m.stone,slate,0,167)
    }
    if(a.shrine){
      const t=a.shrine
      put(disc,m.seal,t.x,t.h+.016,t.z,2.31,2.31,1,bone,0,-PI/2)
      candles(t.x-2.48,t.h,t.z+.56,6,.26)
    }
    const list=bays.get(id)
    if(!list)continue
    const own=(fittings[id]||[]).slice(0,list.length)
    const extra=stock[id]?.split(' ')||[]
    const count=Math.min(own.length+extra.length,list.length)
    for(let i=0;i<count;i++){
      const {x,z,r,t,nx,nz}=list[(Math.floor(i*list.length/count)+id)%list.length]
      // Title tours look at the actual first fitting, even when a later
      // doorway changes which stretch of wall is available.
      if(i===0)a.fittingYaw=Math.atan2(x-a.center.x,a.center.z-z)
      let size,scale
      if(i<own.length){
        const item=build(own[i])
        size=item.size
        scale=Math.min(1.5,4.59/size.x,4.36/size.y,2.14/size.z)
        const p=front(put,x,t.h,z,r),d=.62+size.z*scale*.5
        for(const {g,mat,tint} of item.meshes)p(g,mat,0,0,d,scale,scale,scale,tint,0,0,0,28)
        if(item.light)lanterns.push(V(x+nx*d,t.h+item.light.y*scale,z+nz*d))
      }else{
        const key=extra[i-own.length],g=service.make(key,stores[key]||banquet[key]||craft[key])
        if(!g.boundingBox)g.computeBoundingBox()
        size=g.boundingBox.getSize(V())
        const mid=g.boundingBox.getCenter(V()),lo=g.boundingBox.min
        scale=Math.min(1.35,5.36/size.x,4.77/size.y,2.14/size.z)
        service.draw(front(put,x,t.h,z,r),g,-mid.x*scale,-lo.y*scale,.62-lo.z*scale,scale,scale,scale,27)
        if(y<0)lanterns.push(V(x+nx*2,t.h+2.83,z+nz*2))
      }
      const d=.62+size.z*scale*.5
      layout.block(x+nx*d,z+nz*d,(nz?size.x:size.z)*scale*.46,(nx?size.x:size.z)*scale*.46,size.y*scale).layer=t.h
    }
  }
}

// The Eagle has an empty centre: street below, open crown walk above.
// The hanging brass badge is visible looking south from the chapel.
function eagle({put,kit:k,cube,cap,m,arch,drum,ring}){
  const h=17.92
  put(ring,m.bronze,0,h+.019,-152,3.05,3.05,.52,gold,0,PI/2)
  put(k.star,m.bronze,0,h+.027,-152,1.21,2.79,.31,gold,0,-PI/2)
  for(const s of sides){
    const p=front(put,0,0,-152+3.76*s,s>0?0:PI)
    p(arch,m.edge,0,9.6,0,1.34,1.74,1.48,bone,0,0,0,361)
    p(k.spandrel,m.stone,0,9.54,.06,4.19,6.64,.82,slate,0,0,0,352)
    for(const j of sides){
      p(k.clusteredPier,m.edge,4.66*j,0,0,.68,16.56,.73,bone,0,0,0,234)
      p(cube,m.stone,j*10.1,8.7,0,10.31,17.4,1.28,slate,0,0,0,240)
      for(const x of [7.3,12.28]){
        p(k.ogive,m.glass,j*x,.83,.834,2.04,13.54,.28,bone,0,0,0,197)
        p(k.tracery,m.edge,j*x,.83,1,2.04,13.54,.195,bone,0,0,0,185)
      }
      for(let i=0;i<3;i++){
        const x=j*(15.2+i*13.54)
        p(k.clusteredPier,m.stone,x,-5,0,1.78,h+4.47,1.98,ash,0,0,0,266)
        const stair=s<0&&i===1
        p(arch,m.edge,x+6.77*j,7.68,0,1.89,stair?1.32:2.13,1.48,bone,0,0,0,301)
        p(k.spandrel,m.stone,x+6.77*j,7.61,0,5.93,stair?5.07:8.18,1,slate,0,0,0,249)
      }
      // Piers sit beyond each lip so one can cross the bridge uninterrupted.
      p(k.clusteredPier,m.stone,8.5*j,h,.87,.832,11.7,1,bone,0,0,0,340)
      p(k.pinnacle,m.edge,8.5*j,h+11,.87,1.42,9.86,1.45,slate,0,0,0,340)
      p(k.pennon,m.cloth,8.5*j,h+2.27,1.89,1.5,8.92,.75,s*j<0?wine:blue,0,0,0,227)
    }
    p(arch,m.edge,0,26.67,1,2.51,2.36,1.24,bone,0,0,0,340)
    // Leave two notches in the north cornice for the flights to Bridle Court.
    for(const [x,w] of s>0?[[0,113.81]]:[[0,71.88],[-48.49,16.8],[48.49,16.8]]){
      p(cube,m.edge,x,h-.46,0,w,1.04,1.68,ash,0,0,0,344)
      p(cube,m.bronze,x,h-1.07,.51,w,.24,.78,gold,0,0,0,344)
    }
    p(k.crownMark,m.bronze,0,15.13,.99,1.91,1.91,.21,gold,0,0,0,188)
    p(ring,m.bronze,0,35.45,1.02,4.92,4.92,2.42,gold,0,0,0,376)
    p(k.sun,m.glow,0,35.45,1.11,1.68,2.09,.27,fire,0,0,0,376)
    p(k.crownMark,m.bronze,0,38.12,1.03,2.42,2.21,.42,gold,0,0,0,376)
    p(k.garnet,m.glow,0,38.46,1.11,.26,1.32,.23,fire,0,0,0,376)
    for(const j of sides)for(let i=0;i<5;i++){
      p(j<0?k.leftPinion:k.pinion,m.bronze,j*1.41,34.4-i*.38,1.09-i*.15,1.12,11.9-i*.77,1.51,i%2?jade:gold,0,0,-j*(.89+i*.153),378)
    }
  }
  // The two parapets rest on paired arcades above the armoury and theatre.
  for(const s of sides){
    for(const face of sides){
      const p=front(put,53.2*s,0,-102.6,PI/2*face)
      const side=3.27
      p(cube,m.edge,0,15.4,side,106.4,.57,1.28,bone,0,0,0,207)
      p(cube,m.bronze,0,15.75,side,106.4,.17,1.35,gold,0,0,0,164)
      for(let i=0;i<8;i++){
        const u=15.2*i-53.2,foot=-face*u>=(s<0?36:22)?8:-5
        p(k.clusteredPier,m.stone,u,foot,side,1.09,15.36-foot,1.09,ash,0,0,0,197)
        p(k.abacus,m.edge,u,10.24,side,1.28,.67,1.28,bone,0,0,0,190)
        if(i===7)continue
        p(arch,m.edge,u+7.6,10.64,side,2.06,1.21,1.41,bone,0,0,0,193)
        p(k.spandrel,m.stone,u+7.6,10.55,side+.38,6.61,4.73,.81,slate,0,0,0,186)
        p(k.escutcheon,m.bronze,u+7.6,14.02,side+.56,.47,.99,.17,gold)
      }
    }
    // Carry both upper landings down to the roof of the hall below.
    put(cube,m.stone,s*57,16.29,-45.6,14.67,16.16,6.95,slate,0,0,0,188)
    for(const y of [9.2,16.88,24.41])put(cube,m.edge,s*57,y,-45.6,15.39,.68,7.79,ash,0,0,0,214)
    for(const dx of [-5.01,0,5.01]){
      const p=front(put,s*57+dx,0,-49.17,PI)
      p(k.ogive,m.glass,0,17.48,.16,1.51,6.18,.13,bone)
      p(k.tracery,m.edge,0,17.48,.37,1.53,6.18,.18,bone)
    }
  }
}

function march(parts,{underfoot}){
  const {m,kit:k,put,box,plane,drum,ring,disc,cube,lanterns,candles,roses}=parts
  const flat=(g,mat,x,y,z,w,d,c,r=0,far=121)=>put(g,underfoot(mat),x,y,z,w,d,g===k.star?.21:1,c,r,-PI/2,0,far)
  // The bronze shields close the street below the chapel sightline.
  for(let i=-5;i<=5;i++){
    const face=front(put,1.94*i,0,-7.6*7.5)
    face(k.escutcheon,m.bronze,0,.46,.38,.83,1.94,.18,gold)
    face(k.escutcheon,m.edge,0,.58,.44,.74,1.75,.18,iron)
    face(k.star,m.bronze,0,1.55,.56,.26,.47,.08,gold)
  }
  // Match the two wing banners at the first fork and the return gates.
  flat(plane,m.carpet,0,.007,-116.12,3.64,255,wine,0,285)
  for(const s of sides){
    for(const u of [2,8]){
      const z=7.6*(1-u)
      flat(plane,m.carpet,s*6.6,.026,z,9.5,2.32,s<0?wine:blue)
      for(const t of sides)flat(plane,m.bronze,s*6.6,.033,z+t*1.09,9.5,.095,gold)
      for(let i=3;i<=10;i+=2)flat(k.star,m.glow,s*i,.041,z,.39,.21,s<0?fire:ice)
    }
    for(const [x,w,c] of [[1.82,.16,gold],[1.98,.033,bone],[2.23,.085,brass]])
      flat(plane,m.bronze,x*s,.014,-116.12,w,255,c,0,283)
    for(let i=0;i<=32;i++){
      const z=-7.6*i
      flat(k.star,m.bronze,s*2.23,.022,z,.218,.42,gold)
      flat(k.star,m.glow,s*1.8,.024,z,.072,.108,fire)
    }
    // The pool is shallow enough to wade, with a cutout for each side door.
    for(const [i,n] of [[3,5],[7,3],[15,4]]){
      const z=7.6*(1-i-(n-1)/2)
      flat(plane,m.tide,s*7.69,.012,z,6.37,7.6*n-.66,0x48817a,0,129)
      for(const t of sides){
        box(s*7.69,.08,z+t*(3.8*n-.34),6.48,.16,.28,m.edge,bone)
        box(s*7.69+3.19*t,.08,z,.29,.16,7.6*n-.39,m.edge,bone)
      }
    }
    for(const u of flags){
      const x=10.74*s,z=7.6*(1-u)+1.81
      const p=front(put,x,0,z,-s*.52)
      const c=s<0?0xff8876:0x8acfff
      p(drum,m.edge,0,.89,0,.61,1.78,.61,slate,0,0,0,105)
      p(cube,m.bronze,0,7.3,-.09,.133,14.6,.133,gold,0,0,0,151)
      p(k.pinnacle,m.bronze,0,14.46,0,.31,1.46,.32,gold,0,0,0,162)
      p(cube,m.bronze,0,13.35,0,3.28,.148,.15,gold,0,0,0,157)
      p(k.pennon,m.cloth,0,4.13,.06,1.37,9.15,.63,c,0,0,0,164)
      p(s<0?k.crownMark:k.dialRim,m.bronze,0,s<0?8.28:9.26,.17,.96,s<0?1.66:1.07,.15,gold,0,0,0,134)
      p(k.star,m.bronze,0,6.88,.17,.23,.86,.17,gold,0,0,0,125)
      for(const j of sides){
        p(cube,m.bronze,1.18*j,9.51,.151,.043,7.52,.041,brass,0,0,0,129)
        if(s>0)p(cube,m.bronze,.17*j,9.59,.195,.086,j<0?.6:.91,.067,gold,0,0,-j*.55,124)
      }
      p(k.garnet,m.glow,0,1.49,0,.28,1.51,.28,s<0?fire:ice)
      lanterns.push(V(x,2.19,z))
    }
    // The seven landings follow the windows of the chapel. Their low
    // relief stays outside the crossing from the tread to the prayer bay.
    for(let i=0;i<7;i++){
      const x=s*7.6,h=i*4.48,z=-7.6*(32.5+i)
      const p=front(put,x,h,z)
      p(k.ogive,i%2?m.glass:m.ruby,0,.32,.39,1.36,3.72,.09,bone)
      p(k.archivolt,m.edge,0,.31,.43,1.37,3.75,.33,ash)
      p(k.giltRib,m.bronze,0,.33,.55,1.41,3.88,.11,gold)
      p(k.sun,m.bronze,0,1.99,.61,.76,.76,.18,gold)
      p(k.star,m.glow,0,2.02,.68,.19,.54,.112,i%2?ice:fire)
      for(const v of sides){
        p(k.vineCrest,m.bronze,2.34*v,1.06,.36,.53,1.92,.097,brass,0,0,-v*.51)
        candles(x+v*1.46,h,z+.96,4,.2,true)
      }
      roses(x,h+.013,z+1.27,.72,12)
    }
    for(const i of [0,2,4,6]){
      const x=s*10.53,h=(i+1)*4.48,z=-7.6*(33+i)
      put(k.pinnacle,m.edge,x,h+1,z,1.27,8,1.27,bone,0,0,0,176)
      put(k.garnet,m.glow,x,h+4.42,z,.24,1.87,.24,fire)
      candles(x-s*1.2,h,z+.22,7,.38,true)
    }
    for(const x of [2.8,5.2,8.7,11.7,14.8]){
      candles(x*s,31.36,-304.49,11,.47,true)
      roses(x*s,31.39,-304.41,1.43,18)
    }
  }
  for(const u of [2,9,17]){
    const z=7.6*(1-u),r=u===17?3.38:1.53
    flat(disc,m.seal,0,.025,z,r,r,bone)
    flat(ring,m.bronze,0,.024,z,r,r,gold)
    for(let i=0;i<12;i++)flat(k.star,m.bronze,r*1.14*sin(i*PI/6),.039,z+r*1.14*cos(i*PI/6),.091,.218,gold,-i*PI/6)
  }
  // The paired swords stand on the two banks outside the riding lane.
  for(const s of sides){
    const p=front(put,9.51*s,0,-126.2,-s*.36)
    p(k.brokenBlade,m.bronze,0,1.58,0,5,11,.47,gold,0,0,-s*.083,146)
    p(k.bladeTip,m.bronze,-.059*s,.89,.01,5,11,.47,gold,0,0,-s*.083,146)
    p(cube,m.edge,s*.37,6.17,.091,.37,8.53,.11,bone,0,0,-s*.083,145)
    p(cube,m.bronze,0,3.02,.12,4.44,.38,.54,gold,0,0,0,145)
    p(k.sun,m.bronze,0,3,.52,1.02,1.02,.66,brass,0,0,0,145)
    p(k.star,m.glow,0,3,.57,.29,.65,.27,fire,0,0,0,114)
    p(drum,m.bronze,0,1.01,0,.86,2,.86,slate)
    p(ring,m.bronze,0,1.18,0,1.88,1.89,1,gold)
    for(const h of [.19,1.73,1.95])p(drum,m.bronze,0,h,0,.99,.13,.99,gold)
    p(k.crownMark,m.bronze,0,.54,.96,.57,.82,.19,gold)
    p(drum,m.glow,0,1.54,.04,.33,1.09,.47,fire)
  }
  avenueMonuments(parts)
}

// The same funeral is staged in three ways. Every display hugs the rear
// wall. Leave the centre and both side entries clear for a circling camera.
function rites({layout,put,box,m,kit:k,cube,plane,drum,disc,ring,candles,roses,lanterns},{underfoot}){
  const velvet=grid(48,8,(u,v)=>{
    const d=sin(PI*u),fold=.15*cos(16*PI*u)
    return [2*u-1,v-.27*d*(1-v),fold-.36*d,2*u,v]
  })
  const fringe=tube(Array.from({length:41},(_,i)=>{
    const u=i/40
    return V(2*u-1,-.27*sin(PI*u),.15*cos(16*PI*u)-.36*sin(PI*u)+.01)
  }),.016,5,54)
  const chalice=rings([[0,.9],[.067,.89],[.19,.21],[.4,.18],[.45,.27],[.54,.21],[.61,.39],[.81,.92],[1,1]],24,22)
  for(const id of [45,46,47,172]){
    const room=layout.zones.get(id),{x,h:y}=room.center
    const z=room.cells.at(-1).z-3.8,p=front(put,x,y,z)
    const vault=id===46,stage=id===47||id===172
    const H=11.88,colour=id===47?0x663780:0xac1736
    const mid=z+room.w*3.8
    // A carpet and an inlaid disc mark the challenge point.
    if(id!==172){
      put(plane,underfoot(m.carpet),x,y+.017,mid,5.17,21.1,1,colour,0,-PI/2,0,42)
      put(disc,underfoot(m.seal),x,y+.034,mid,4.15,4.15,1,bone,0,-PI/2,0,46)
      for(const r of [4.16,4.51])put(ring,m.bronze,x,y+.05,mid,r,r,.81,gold,0,PI/2)
      for(const side of sides){
        p(cube,m.bronze,side*2.52,.025,11.4,.08,.025,21.2,gold)
        for(const i of [3,6,16.8,19.8])candles(x+side*3.07,y,z+i,6,.38,true)
      }
    }
    if(vault){
      for(const i of [-1,0,1]){
        const a=6.7*i,W=i?1:1.41,h=i?2.75:3.69
        p(drum,m.stone,a,.68,1.73,1.31,1.36,1.29,iron)
        for(const t of [.16,1.21,1.39])p(drum,m.bronze,a,t,1.73,1.32,.14,1.28,brass)
        p(chalice,m.bronze,a,1.45,1.73,W,h,W,brass)
        for(const [level,width] of [[1,1.03],[.94,1],[.44,.3],[.07,.88]]){
          p(drum,m.bronze,a,1.45+level*h,1.73,width*W,.106,width*W,gold)
        }
        p(disc,m.glow,a,1.513+h,1.73,.91*W,.91*W,1,i?fire:red,0,-PI/2)
        p(k.wineDrop,m.glow,a,1.72+h,1.72,.23,.84,.23,i?fire:red)
        for(let j=-2;j<=2;j++){
          const q=j*PI/6
          p(k.garnet,m.glow,a+.93*W*sin(q),1.45+h*.81,1.73+.93*W*cos(q),.104,.42,.126,i?fire:red,q)
        }
        p(k.garnet,m.glow,a,.38,3.03,.122,.64,.1,i?fire:red)
        p(ring,m.bronze,a,2.36+h*.36,.96,2.22,2.36,2.3,gold)
        for(const side of sides){
          p(k.pennon,m.cloth,a+side*2.31,1.33,1.21,.72,4.84,.33,wine)
          candles(x+a+side*1.72,y,z+2.56,8,.26,true)
        }
        layout.block(x+a,z+1.66,1.38,1.43,5.58).layer=y
      }
      continue
    }
    p(cube,m.bronze,0,H-1.09,2.42,22.4,.21,.21,gold)
    for(const side of sides){
      p(k.clusteredPier,m.edge,side*10.69,0,2.25,.58,H-1,.61,ash)
      p(k.abacus,m.bronze,side*10.69,H-1.26,2.25,.81,.43,.81,gold)
      p(drum,m.bronze,side*.82,H-2.38,1.41,.051,2.31,.052,brass)
    }
    for(const sign of sides){
      for(const b of [2.7,8.1]){
        const a=b*sign
        p(velvet,m.plain,a,H-3.26,2.32,2.75,2.12,1.25,colour)
        p(fringe,m.bronze,a,H-3.26,2.32,2.75,2.12,1.26,gold)
        p(k.garnet,m.bronze,a+sign*2.66,H-4.66,2.33,.131,1.47,.132,gold)
      }
      for(const a of [4.36,9.58]){
        p(k.pennon,m.plain,a*sign,.97,1.36,1.03,H-2.12,1.2,colour)
        p(stage?k.moon:k.crownMark,m.bronze,a*sign,5.6,1.47,.69,1.17,.18,gold)
        p(k.star,m.glow,a*sign,4.38,1.52,.084,.47,.04,stage?ice:fire)
        if(id!==172)candles(x+a*sign,y,z+2.67,10,.37,true)
      }
      if(stage){
        // Two ranks of open pipes, each with a speaking mouth and lip.
        const a=sign*(id===172?7.29:6.92)
        p(cube,m.edge,a,.57,1.48,4,1.14,2.11,iron)
        p(cube,m.bronze,a,1.2,1.48,4.12,.17,2.16,brass)
        for(let i=-4;i<=4;i++){
          const h=6.5-.76*Math.abs(i),u=a+i*.39
          p(drum,m.bronze,u,1.28+h/2,1.67,.18,h,.18,i%2?bone:gold)
          p(cube,m.plain,u,2+i*.1,1.849,.23,.3,.04,iron)
          for(const t of [1.86+i*.1,h+1.21])p(drum,m.bronze,u,t,1.67,.21,.1,.21,brass)
        }
        layout.block(x+a,z+1.48,2.08,1.16,7.56).layer=y
        for(const j of [0,1,2,3])
          p(k.star,m.glow,sign*(1.42+.58*j),6.08+.81*sin(j*2),1.88,.095,.29,.18,ice)
      }
      if(id===45){
        for(let i=0;i<6;i++){
          const offset=sign*(1.09+.193*i)
          const roll=-sign*(.76+.124*i)
          p(sign<0?k.leftPinion:k.pinion,m.bronze,offset,5.32-i*.36,1.62-.098*i,.84,6.72-.34*i,1.83,i%2?iron:0x485269,0,0,roll)
          p(sign<0?k.leftRachis:k.rachis,m.bronze,offset,5.32-i*.36,1.67-.098*i,.84,6.72-.34*i,1.83,brass,0,0,roll)
        }
        p(k.garnet,m.glow,sign*.57,5.26,2.87,.26,.32,.19,red,0,0,-sign*.32)
      }
    }
    if(id===45){
      p(ring,m.bronze,0,5.73,1.47,3.01,3.01,2.9,gold)
      p(k.escutcheon,m.bronze,0,2.42,1.87,1.87,4.45,.45,brass)
      p(k.escutcheon,m.bronze,0,2.69,2.02,1.69,4.09,.45,iron)
      p(k.helm,m.bronze,0,5.33,1.95,1.05,1.48,.61,iron)
      for(const height of [1.29,2.31,3.26])p(k.garnet,m.glow,0,height,2.53,.19,.67,.14,red)
      p(k.ravenBill,m.bronze,0,4.68,2.83,.76,.67,1.16,gold,0,.62)
      p(k.crownMark,m.bronze,0,6.35,2.53,1.36,1.36,.32,gold)
      for(const a of [-1,0,1])p(k.garnet,m.glow,a*.77,6.86,2.6,.099,.45,.053,fire)
    }else{
      p(ring,m.bronze,0,6.21,1.42,1.94,1.94,2.13,gold)
      p(k.moon,m.glow,0,6.21,1.54,1.23,1.23,.27,ice)
      if(id===47)for(const a of [-.6,.6])roses(x+a,y,z+2.76,1.88,27)
    }
    lanterns.push(V(x,y+4.29,z+3.9))
  }
  // The orchestra pit passes under the timber gallery. End the piers on the
  // two sides of the walkway, leaving the whole audience stair free.
  for(const x of [125.4,163.4])for(const z of [-125.4,-133]){
    put(k.clusteredPier,m.stone,x,-8.96,z,.72,16.26,.75,ash)
    put(k.abacus,m.bronze,x,5.97,z,.94,.67,.94,gold)
  }
  for(const z of [-125.4,-133])box(144.4,6.13,z,39.61,.86,.84,m.edge,iron,0,148)
}

function libations({layout,m,kit:k,cube,plane,put,box,drum,disc,arch,ring,lanterns},service){
  const {floor,underfoot}=inlays(service)
  for(const a of layout.zones.values()){
    if(a.district!==4||!a.inside||a.id===46)continue
    const funeral=a.height<-36,press=a.height<-22&&!funeral
    const cloth=funeral||a.shrine||[64,206,218,239,240].includes(a.id)
    if(!cloth&&!press)continue
    const across=a.d>a.w
    for(const t of a.cells){
      if(t.cut||(across?t.u!==a.center.u:t.v!==a.center.v))continue
      const p=front(put,t.x,t.h,t.z,across?PI/2:0)
      if(cloth)p(plane,underfoot(m.carpet),0,.009,0,5.86,7.6,1,funeral?0x650e2a:wine,0,-PI/2,0,36)
      floor((g,m,...args)=>p(g,underfoot(m),...args),0,cloth?'velvet':'wave',t===a.center&&!a.shrine,false,false)
    }
  }
  // Red and gold freight rails lead between the intake, well and north exit.
  for(const id of [202,203,205,29,206,207,208,66]){
    const a=layout.zones.get(id)
    for(const t of a.cells){
      if(t.cut)continue
      const cross=id===206||id===207||id===66
      if(cross?t.u!==22:t.v!==44)continue
      const p=front(put,t.x,t.h,t.z,cross?PI/2:0)
      for(const s of sides){
        p(cube,underfoot(m.bronze),s*.85,.04,0,.09,.077,7.6,gold)
        for(let i=-2;i<=2;i++)p(cube,underfoot(m.trim),s*.855,.025,i*1.5,.38,.056,.29,ash)
      }
    }
  }
  const x=-30.4,z=-136.8
  const p=front(put,x,-40.32,z)
  // The same liquid and ribs as 03. See the feed from B3, the fill line
  // from B6 and the spout and receiving tray from B9.
  p(cube,m.stone,0,34.15,0,38.08,.63,38.08,iron)
  p(k.winePan,m.edge,0,1.33,0,10.91,4.71,10.91,ash)
  p(disc,m.tide,0,1.24,0,10.47,10.47,1,red,0,-PI/2)
  const glass=ruby(m.tide,40.32-10.4-.49*22)
  p(k.carafe,glass,0,10.4,0,.277,.49,.277,bone)
  const jet=grid(12,11,(u,v)=>{
    const a=tau*u,r=.18+.25/(1+9*v)
    return [sin(a)*r,9.7-v*8.51,cos(a)*r,u,Math.sqrt(v)]
  },true)
  p(jet,overflow(m.tide),0,0,0,1,1,1,red)
  const band=new T.CylinderGeometry(1,1,1,32)
  for(const [h,r,d] of [[.98,11,.35],[9.99,.64,.82],[10.6,.83,.33],[19.12,4.21,.39],[23.11,4.25,.45],
    [29.2,1.47,.59],[32.3,1.46,4.4],[30.77,1.75,.32],[33.36,2.68,.91]]){
    p(band,m.bronze,0,h,0,r,d,r,brass)
    p(ring,m.bronze,0,h+d/2,0,r,r,1.14,gold,0,PI/2)
  }
  for(let i=0;i<16;i++){
    const a=tau*i/16,f=front(put,x,-40.32,z,a)
    f(k.carafeRib,m.bronze,0,10.4,0,.278,.49,.278,gold)
    for(const y of [19.12,23.11]){
      f(k.sun,m.bronze,0,y,4.29,.39,.41,.37,gold)
      f(k.garnet,m.glow,0,y-.11,4.33,.075,.23,.09,fire)
    }
    f(k.vineCrest,m.bronze,0,23.34,4.18,.71,1.74,.23,brass,0,-.29)
    if(i%4)continue
    f(drum,m.bronze,0,28.36,4.18,.163,11.32,.163,brass)
    f(k.garnet,m.glow,0,27.93,4.18,.31,1.63,.29,red)
    f(k.clusteredPier,m.stone,6.79,-3.11,6.79,1.11,37,1.11,slate)
    for(const y of [3.41,16.85,30.29]){
      f(arch,m.edge,0,y,6.79,1.98,.85,1.13,ash)
      f(k.vineCrest,m.bronze,0,y+1.26,7.36,1.41,2.27,.1,gold)
      for(const s of sides){
        f(k.lampBell,m.bronze,6.78*s,y-.71,7.98,1.9,1.63,1.98,brass)
        f(k.garnet,m.glow,6.78*s,y-.25,7.98,.18,.86,.17,fire)
      }
    }
  }
  for(const t of layout.tiles.values()){
    if(t.zone.district!==4||t.zone.inside)continue
    const dx=t.x-x,dz=t.z-z
    const well=Math.max(Math.abs(dx),Math.abs(dz))<=15.3
    if(!well)box(t.x,t.h+6.92,t.z,7.63,.49,7.63,m.stone,iron)
    if(well&&Math.abs(dx)>14.9&&Math.abs(dz)<10){
      const a=front(put,t.x-Math.sign(dx)*3.59,t.h,t.z,dx>0?PI/2:-PI/2)
      a(arch,m.edge,0,3.4,0,1.06,.78,1.11,ash)
      for(const side of sides){
        a(k.clusteredPier,m.stone,side*3.42,0,0,.271,3.58,.271,ash)
        a(k.lampBell,m.bronze,side*3.1,2.34,.11,1,1,1,gold)
        a(k.garnet,m.glow,side*3.1,2.58,.11,.096,.45,.09,fire)
      }
      lanterns.push(V(t.x,t.h+2.66,t.z))
    }
  }
}

export function buildAvenue(parts){
  skyline({...parts,approach:true})
  avenueFoundations(parts)
  eagle(parts)
  const service=workshop(parts)
  // Receiving walls stop at 25 m and stock at 27 m, before the Avenue's
  // 28 m relief LOD. Don't register an unreachable scene batch for either.
  // Long-range floor inlays below still use the original workshop and its LODs.
  function closeModel(name,build){
    const model=service.make(name,build)
    parts.proxies?.delete(model)
    return model
  }
  precinct(parts,{make:closeModel,draw:service.draw})
  march(parts,service)
  rites(parts,service)
  libations(parts,service)
  buildVotives(parts)
  return routeGrilles(parts)
}

// Use the same 3D coordinates when looking south from 04. Interiors,
// collisions, appliances and point lights belong only to the active district.
export function avenueBackdrop(parts){
  const {m,cube,plane,layout:{avenue:layout}}=parts
  function put(g,mat,x,y,z,w=1,h=w,d=w,c,r,rx,rz,range=39){
    parts.put(g,mat,x,y,z,w,h,d,c,r,rx,rz,Math.max(453,range))
  }
  const box=(x,y,z,w,h,d,mat=m.stone,c,r,far)=>put(cube,mat,x,y,z,w,h,d,c,r,0,0,far)
  const distant={...parts,layout,put,box}
  // The full nave already surrounds the observer. Build only the tower
  // silhouettes, the Eagle and the two rows of colours that lead to it.
  towerProfiles(distant,towerSite(layout,true),towerSite(layout,false))
  eagle(distant)
  put(plane,m.carpet,0,.025,-116.12,3.64,255,1,wine,0,-PI/2)
  for(const s of sides){
    put(plane,m.bronze,1.82*s,.045,-116.12,.21,255,1,gold,0,-PI/2)
    for(const u of flags){
      const x=10.74*s,z=7.6*(1-u)+1.81
      box(x,7.3,z,.16,14.6,.16,m.bronze,gold)
      put(parts.kit.pennon,m.cloth,x,4.13,z,1.37,9.15,.63,s<0?0xff8876:0x8acfff,-s*.52)
    }
  }
  for(const a of layout.zones.values()){
    if(a.height<0||a.district>3)continue
    const x=a.cells[0].x+3.8*(a.d-1),z=a.cells[0].z-3.8*(a.w-1)
    const top=a.height+(a.inside?roof(a):0),depth=a.inside?roof(a)+2:2
    box(x,top-depth/2,z,a.d*7.6,depth,a.w*7.6,m.stone,ash,0,422)
    if(a.inside)box(x,top+.19,z,a.d*7.6+.15,.29,a.w*7.6+.15,m.edge,tint(a))
    else put(plane,m.floor,x,top+.01,z,a.d*7.6,a.w*7.6,1,bone,0,-PI/2)
  }
}
