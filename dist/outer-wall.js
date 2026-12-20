import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,join} from './geometry.js'
import {outerGate,front} from './outer-gate.js'
import {outerWest} from './outer-west.js'
import {outerEast} from './outer-east.js'

export function buildOuterWall(parts){
  masonry(parts)
  watchRooms(parts)
  const actions=[outerGate(parts),outerWest(parts),outerEast(parts)]
  return (dt,pos)=>{for(const animate of actions)animate(dt,pos)}
}
const sides=[-1,1],ice=0xd7d8d7,rock=0x9498aa,ash=0x767786,basalt=0x424352
const tin=0x6e7480,gold=0xd0a569,iron=0x343239,ink=0x182031,wine=0x742b3d
const ember=new T.Color(2.8,1.24,.38),blue=new T.Color(.46,.99,1.51)
const indoor=t=>t&&(t.zone.inside||t.zone.grotto)
const height=t=>t.h+(t.zone.grotto?9.2:[33,43,83,218,329,351,513].includes(t.id)?15.2:9.62)
const endWall=e=>e.cell.id===501&&e.nx===1||e.cell.id===509&&e.nx===-1
const axial=new Set([0,1,3,5,7,8,16,26,35,36,97,98,99,100,107,108,109,110])
// Position along the room's south-to-north rows, then the exposed face.
// These are physical bays, independent of the story event numbering.
const fixtures={4:'3W',11:'1S',12:'4E',13:'1W',17:'2E',18:'3N',19:'2S',23:'1S',25:'5N',27:'6N',
  28:'2E',34:'6E',39:'5N',45:'2N',46:'2N',50:'2S',82:'1N',122:'6N'}
const bay=({cell,nx,nz})=>(cell.zone.cells.indexOf(cell)+1)+(nx?(nx>0?'E':'W'):nz>0?'S':'N')

function masonry({layout,put,box,kit,m,plane,arch,cube,cap,lanterns}){
  const railPosts=new Set()
  const bars=join(Array.from({length:9},(_,j)=>new T.BoxGeometry(.12,.81,.11).translate((j-4)*.76,.55,0)))
  const balusters=join(Array.from({length:9},(_,j)=>kit.rail.clone().scale(.86,1,.86).translate((j-4)*.76,.14,0)))
  const roof=new T.ConeGeometry(1,1,4).rotateY(PI/4)
  const lantern=(x,y,z,r,hot)=>{
    box(x,y-.048,z,.45,.07,.41,m.bronze,gold,r,32)
    put(kit.lampBell,m.bronze,x,y+.51,z,.68,.81,.68,gold,r,0,0,32)
    put(kit.garnet,m.glow,x,y,z,.113,.49,.17,hot,r,0,0,66)
    for(const a of sides)for(const b of sides)box(x+a*.17,y+.24,z+b*.17,.032,.51,.032,m.bronze,iron,r,21)
    lanterns.push(V(x,y+.32,z))
  }
  // At stacked edges a cross-vault carries the deck above the lower route.
  // Only drop masonry through empty air, never through a second walk mesh.
  const clearance=e=>{
    const {u,v}=e.cell
    let y=-106
    for(const [n,k] of [[u,v],[u-e.nz,v+e.nx]]){
      for(let t=layout.tiles.get(n+','+k);t;t=t.above)
        // The Veined Ledge has an open-sided, 19 m high vault beneath
        // the pavilion. Its crown carries the deck above it.
        if(t.h<e.base-.1)y=Math.max(y,indoor(t)?height(t):t.h+(t.id===313?19.4:8.1))
    }
    return y
  }
  function parapet(e,n){
    const {x,h:y,z,angle:r,cell,nz,nx}=e
    // A gallery parapet can back onto the cornice of the hall below it.
    e.block[nx?'rx':'rz']=.48
    const view=cell.id===494&&nz===-1&&Math.abs(x)<1
    const heavy=!view&&!cell.zone.span&&!axial.has(cell.id)&&cell.id!==329&&(n%4===0||cell.id>=488)
    box(x,y+(heavy?.34:.092),z,7.6,heavy?.69:.203,.54,m.stone,ash,r,167)
    const top=view?.69:1
    box(x,y+top,z,7.62,.15,.46,m.edge,ice,r,143)
    box(x,y+top+.09,z,7.6,.039,.315,m.bronze,tin,r,46)
    if(heavy){
      for(const a of [-2.5,0,2.5])box(x+a*nz,y+.83,z-a*nx,1.16,.46,.43,m.trim,rock,r,95)
    }else{
      put(cell.zone.span?bars:balusters,m.stone,x,y,z,1,top,1,rock,r,0,0,cell.zone.span?61:29)
    }
    for(const sign of sides){
      const u=x+sign*nz*3.8,v=z-sign*nx*3.8,k=[Math.round(u*10),Math.round(y*10),Math.round(v*10)].join()
      if(railPosts.has(k))continue
      railPosts.add(k)
      layout.block(u,v,.324,.324,1.27).layer=y
      box(u,y+.57,v,.545,1.15,.545,m.stone,rock,r,122)
      box(u,y+1.139,v,.653,.116,.653,m.edge,ice,r,86)
      if(cell.id===468||!axial.has(cell.id)&&n%6===2)lantern(u,y+1.21,v,r,cell.zone.grotto||cell.zone.span&&cell.h>22?blue:ember)
      else if(heavy)put(kit.pinnacle,m.edge,u,y+1.19,v,.287,.537,.287,rock,r,0,0,60)
    }
  }
  function roomWall(e,n){
    const {x,z,base,h,angle:r,nx,nz,cell,other}=e
    const crown=Math.max(indoor(cell)?height(cell):h,indoor(other)?height(other):h)
    const grotto=cell.zone.grotto||other?.zone.grotto
    const inner=indoor(cell)?1:-1,phi=inner===1?r:r+PI
    // Include the reveals, lamp brackets and sills, not just the wall core.
    e.block[nx?'rx':'rz']=.921
    e.block.top=crown-base
    const face=(g,mat,a,y,depth,w,b,d,c,range=47,dir=inner)=>{
      put(g,mat,x+a*cos(phi)-depth*dir*nx,y,z-a*sin(phi)-depth*dir*nz,w,b,d,c,dir===1?r:r+PI,0,0,range)
    }
    box(x,(base+crown)*.5,z,7.62,crown-base,.78,m.stone,grotto?0x686671:rock,r,386)
    for(const y of [base+.29,crown-.29])box(x,y,z,7.63,.58,.944,m.trim,ash,r,130)
    if(!other&&(cell.id===2||fixtures[cell.id]===bay(e)))return
    if(grotto){
      for(const a of sides)face(kit.counterfort,m.stone,a*3.24,base,.28,.56,crown-base,.47,basalt,71)
      if(n%3===1)lantern(x-nx*inner*.67,h+1.78,z-nz*inner*.67,r,ember)
      return
    }
    const spring=height(inner===1?cell:other)-8.75
    for(const dir of other?[inner,-inner]:[inner]){
      if((dir===1?cell:other)?.id===2)continue
      const y=dir===inner?spring:h+.75
      const w=n%3===0?1.96:1.34
      const dark=n%5===3||cell.id===29
      if(dark&&dir===inner){
        face(cube,m.bronze,0,y+3.61,.43,3.81,5.2,.11,gold,61,dir)
        face(plane,m.artworks[n%4],0,y+3.61,.51,3.59,4.96,1,ice,57,dir)
      }else{
        face(kit.ogive,m.plain,0,y,.432,w,6.74,.06,ink,138,dir)
        face(kit.slit,n%5===2?m.ruby:m.glass,0,y+.18,.466,w*.91,6.2,.052,ice,113,dir)
        face(kit.tracery,m.edge,0,y,.62,w,6.74,.18,rock,71,dir)
        face(kit.archivolt,m.edge,0,y,.68,w,6.74,.3,ice,108,dir)
        face(kit.giltRib,m.bronze,0,y,.72,w,6.74,.075,gold,47,dir)
        face(cube,m.edge,0,y,.49,w*2+.47,.24,.62,ice,72,dir)
      }
    }
    for(const a of sides)face(kit.clusteredPier,m.stone,a*3.55,base,.32,.298,crown-base,.31,ash,110)
    if(n%3===0)lantern(x-nx*inner*.68+2.65*cos(phi),h+1.36,z-nz*inner*.68-2.65*sin(phi),r,ember)
  }
  for(const e of layout.walls){
    const {x,h,z,base,nx,nz,angle:r,cell,other,seal}=e
    const n=Math.abs(cell.id*3+cell.v+cell.u*7+nx+2*nz)
    const press=cell.id===329&&Math.abs(x+3.8*nx-440.8)<.1&&Math.abs(z+3.8*nz+159.6)<.1
    if(seal||e.port||e.exit||endWall(e)||cell.id===480&&nz===-1)continue
    if(h>base)box(x,.5*(base+h)-.24,z,7.61,h-base,.75,m.stone,ash,r,122)
    if(!other&&cell.id<488){
      const low=clearance(e),span=cell.zone.span||cell.id===283
      const foot=Math.max(low,span?h-1.72:Math.min(-36,h-38))
      const d=Math.max(.65,h-foot)
      box(x,h-.41-d*.5,z,7.62,d,.84,m.stone,basalt,r,341)
      box(x,h-.47,z,7.68,.513,1.12,m.edge,rock,r,210)
      if(d>13){
        box(x+nz*3.38,h-d*.5,z-nx*3.38,1.09,d,1.64,m.edge,ash,r,299)
        put(arch,m.stone,x,h-6.91,z,.881,1.39,1.59,ash,r,0,0,125)
        if(n%3!==2)put(kit.slit,m.glow,x+nx*.472,h-9.32,z+nz*.472,.27,3.9,.05,n%4===1?blue:ember,r+PI,0,0,183)
      }
    }
    if(press){
      e.block.top=1.15
      parapet(e,n)
    }else if(indoor(cell)||indoor(other))roomWall(e,n)
    else parapet(e,n)
  }
  // No arch over long exposed runs. Short gateposts frame a change of route;
  // a vaulted mouth announces entry into a hall, even at the head of stairs.
  for(const {cell,other,x,z,nx,nz,angle:r,h,base,stair,gate} of layout.arches){
    if(gate)continue
    const hall=indoor(cell)||indoor(other)
    const y=stair?(h+base)*.5:base
    const spring=hall?h+4.16:y+.96
    if(stair&&hall&&base<0){
      const width=(7.6-stair.width)/2
      for(const s of sides){
        const a=(7.6-width)*s*.5
        box(x+nz*a,y,z-nx*a,width,h-base,.731,m.stone,ash,r,122)
      }
    }
    for(const sign of sides){
      const u=x+2.985*nz*sign,v=z-2.985*nx*sign
      const crown=hall?.653:.48
      put(kit.clusteredPier,m.stone,u,y,v,crown,spring-y,crown,ash,r,0,0,113)
      box(u,spring,v,crown*2+.22,.226,crown*2+.12,m.edge,ice,r,124)
      box(u,y+.193,v,crown*2+.17,.386,crown*2+.17,m.edge,rock,r,104)
      if(hall){
        box(u,spring-.239,v,crown*2+.071,.124,crown*2+.042,m.bronze,gold,r,57)
        if(sign>0&&!stair){
          lantern(u-nx*.81,y+1.8,v-nz*.81,r,ember)
          layout.block(u-nx*.81,v-nz*.81,.234,.234,2.67).layer=y
        }
      }else if(!axial.has(cell.id)&&!axial.has(other.id)){
        put(kit.grilleSpike,m.bronze,u,spring+.101,v,1.16,.95,1.16,gold,r,0,0,43)
      }
    }
    if(hall){
      const top=Math.max(indoor(cell)?height(cell):h,indoor(other)?height(other):h,spring+4.13)
      put(arch,m.edge,x,spring,z,.91,.943,1.19,ice,r,0,0,123)
      put(kit.spandrel,m.stone,x-nx*.42,spring,z-nz*.42,3.18,4.02,.84,rock,r,0,0,149)
      if(top>spring+4)box(x,(top+spring+4)*.5,z,7.615,top-spring-4,.87,m.stone,ash,r,139)
    }
  }
  for(const zone of layout.zones.values()){
    const {cells,id,w,d}=zone
    if(!indoor(cells[0]))continue
    const y=height(cells[0]),wide=cells.length===w*d
    const vault=zone.grotto?basalt:ash
    const x=(zone.v-46+(d-1)*.5)*7.6,z=(1-zone.u-(w-1)*.5)*7.6
    if(wide)box(x,y,z,d*7.6+.67,.521,w*7.6+.67,m.stone,vault,0,294)
    else for(const t of cells)box(t.x,y,t.z,7.68,.52,7.68,m.stone,vault,0,256)
    for(const t of cells){
      for(const k of [-1,1]){
        put(cube,m.edge,t.x,y-.28,t.z,10.72,.314,.23,rock,PI*.25*k,0,0,51)
      }
      put(kit.abacus,m.bronze,t.x,y-.62,t.z,.386,.357,.386,gold,0,0,0,38)
    }
    if(zone.grotto||!wide||[218,229,233,234,238,247,248,269].includes(id))continue
    const heightLimit=Math.min(...cells.map(t=>t.above?t.above.h-y-1:45))
    const lift=Math.min(3+Math.min(d,w)*1.31,heightLimit)
    if(lift>.5){
      put(roof,m.edge,x,y+lift*.5,z,5.52*d,lift,5.52*w,id%3===0?0x482a41:0x283049,0,0,0,416)
      if(heightLimit-lift>.1)put(kit.pinnacle,m.bronze,x,y+lift-.11,z,.48,Math.min(3.75,heightLimit-lift),.48,gold,0,0,0,206)
    }
  }
}

function watchRooms({layout,put,box,kit,m,plane,cube,drum,disc,ring,cap,arch,lanterns,candles,roses,chandelier,flame}){
  const metal=m.bronze,ruby=new T.Color(2.86,.094,.071)
  function side(e){
    const {x,h,z,angle}=e
    return front(put,x,h,z,angle)
  }
  // Each refuge occupies the last solid bay of its hall. Neither the fire
  // nor the candles are placed on a treasure or an arrival cell.
  function alcove(e,id){
    const {x,h,z,nx,nz,angle:r}=e,p=side(e)
    const western=[4,12,23,25,27,50].includes(id)
    const rest=e.cell.zone.type==='休息',chapel=id===11,mirror=id===45||id===46
    const tint=chapel||western||id===45?blue:ruby
    const w=rest?2.43:2.84,deep=rest||chapel?1.58:1.06
    e.block[nx?'rx':'rz']=deep
    p(kit.ogive,m.plain,0,.18,.463,w,8.32,.27,ink)
    p(kit.archivolt,m.edge,0,.21,.704,w,8.32,.39,ice)
    p(kit.giltRib,metal,0,.21,.742,w,8.32,.084,gold)
    for(const s of sides){
      p(kit.clusteredPier,m.stone,3.161*s,0,.385,.421,8.99,.444,rock)
      p(kit.abacus,metal,3.161*s,3.37,.514,.456,.328,.435,gold)
    }
    if(rest||chapel){
      const cool=chapel||id===28||id===39
      const color=cool?blue:ember
      p(cube,m.edge,0,.26,.817,4.31,.51,1.421,rock)
      p(cube,m.trim,0,.596,.854,4.17,.24,1.32,ice)
      for(const s of sides){
        const a=1.72*s
        p(kit.pennon,m.cloth,2.668*s,4.1,.662,.492,4.95,.831,cool?0x1e4057:wine)
        p(kit.urn,metal,a,.684,.912,1,1.31,1,gold)
        candles(x+a*cos(r)-nx*1.004,h+1.41,z-a*sin(r)-nz*1.004,4,.18)
        p(kit.thorn,metal,s*.18,4.12,s<0?.539:.72,1.533,2.51,.163,gold,s<0?PI:0)
      }
      p(ring,metal,0,4.246,.715,1.31,1.31,1,gold)
      p(kit.moon,m.glow,0,4.246,.729,1,1,.41,color)
      p(kit.garnet,m.glow,.41,3.58,.761,.221,1.522,.14,ember)
      if(chapel){
        p(kit.reredos,m.trim,0,.63,.716,1.31,.933,.68,ash)
        p(kit.ogive,m.glass,0,.831,.898,.761,2.11,.096,ice)
        p(kit.giltRib,metal,0,.831,.917,.78,2.11,.093,gold)
        p(kit.star,m.glow,0,1.843,.934,.213,.453,.179,blue)
        candles(x-1.32*nx,h+.729,z-1.32*nz,11,.31)
      }else{
        p(kit.ogive,m.plain,0,.72,.567,1.41,2.55,.049,0x070b15)
        p(kit.archivolt,m.trim,0,.71,.786,1.46,2.633,.29,ice)
        for(const s of sides)p(drum,m.edge,0,.848,1.042+s*.074,.121,1.81,.121,iron,0,0,PI/2+s*.226)
        for(let i=-5;i<=5;i++){
          const u=i*.193
          p(kit.grilleSpike,metal,u,.68,1.418,.66,1.2,.62,gold)
          const size=.584-.29*Math.abs(u)+.141*sin(i*2.64+id)
          p(flame,m.flame,u,.894+size,1.072,.171,size,.196,cool?blue:ruby,0,0,u*.221,57)
        }
        p(cube,metal,0,1.014,1.419,2.178,.061,.054,gold)
        lanterns.push(V(x-1.66*nx,h+1.24,z-1.66*nz))
      }
      roses(x-2.43*nx,h,z-2.43*nz,1.64,28)
      if(!chapel&&id!==82)put(plane,m.carpet,x-3.87*nx,h+.012,z-3.87*nz,3.56,4.83,1,cool?0xabc5ff:0xffddcb,r,-PI/2,0,49)
    }else if(mirror){
      // Intact silver mirror and its blackened counterpart face the trials.
      p(disc,id===45?m.glass:m.plain,0,3.69,.532,2.024,3.58,1,id===45?ice:iron)
      for(let k=0;k<3;k++)p(ring,k%2?m.edge:metal,0,3.69,.611,2.041+.123*k,3.58+.087*k,1,k%2?ash:gold)
      for(let i=0;i<16;i++){
        const a=i*PI/8
        p(kit.garnet,m.glow,2.267*sin(a),3.642+3.822*cos(a),.71,.123,.266,.099,tint,0,0,-a)
      }
      p(kit.moon,metal,0,3.78,.627,1.168,1.168,.37,gold,0,0,id===46?PI:0)
      p(kit.star,m.glow,id===46?-.346:.346,3.87,.713,.403,.883,.227,tint)
      for(const s of sides)p(kit.pennon,m.cloth,2.303*s,1.42,.816,.416,6.93,.99,id===45?ash:wine)
    }else if(id===13){
      // Three separate niches behind the star relic, chain lock and tapers.
      // Shorter side arches leave the upper tracery of the old vault intact.
      for(let j=-1;j<=1;j++){
        const u=1.682*j,top=j?4.13:5.483
        p(kit.ogive,m.trim,u,.119,.586,.832,top,.142,basalt)
        p(kit.ogive,j?m.plain:m.ruby,u,.202,.609,.709,top-.223,.107,j?ink:ice)
        p(kit.giltRib,metal,u,.181,.673,.782,top-.097,.127,gold)
        p(kit.star,metal,u,top-.671,.718,.228,.373,.083,gold)
        for(const s of sides)p(kit.clusteredPier,m.edge,u+.768*s,0,.689,.068,top*.669,.097,ash)
      }
      for(const s of sides){
        p(kit.pennon,m.cloth,s*1.781,4.182,.74,.394,1.961,.426,wine)
        p(kit.garnet,metal,s*1.782,4.772,.807,.113,.412,.093,gold)
      }
      p(kit.moon,metal,0,6.492,.697,.611,.614,.168,ice,0,0,.687)
    }else if(id===19){
      // Folded lacquer panels spread out from the pin opposite the secret screen.
      for(let i=-5;i<=5;i++){
        const a=i*.25
        p(kit.escutcheon,m.plain,0,2.74,.597,.431,2.681,.096,i%2?wine:0x22384f,0,0,a)
        p(cube,metal,-1.59*sin(a),2.74+1.59*cos(a),.647,.047,3.27,.077,gold,0,0,a)
        p(kit.moon,metal,-2.332*sin(a),2.74+2.332*cos(a),.663,.165,.171,.71,ice,0,0,a)
      }
      p(kit.garnet,m.glow,0,2.454,.807,.252,.61,.168,ruby)
      p(kit.pennon,m.plain,0,.45,.514,.36,2.21,.441,wine)
    }else{
      // Lower racks are stripped of blades. The royal watch kept its swords.
      const bare=id===23,regal=id===25||id===34
      for(const b of [.44,1.318,2.56])p(cube,metal,0,b,.585,5.013,.152,.221,gold)
      for(let i=-4;i<=4;i++){
        if(!i)continue
        const u=i*.549
        p(cube,m.edge,u,2.37,.69,.071,3.764,.093,ash)
        p(kit.brokenBlade,metal,u,3.69,.817,.986,1.694,.156,gold)
        if(!bare&&(regal||i%3))p(kit.bladeTip,m.edge,u,3.69,.821,.986,1.694,.133,ice)
        p(kit.ferrule,metal,u,2.551,.695,.23,.34,.22,gold)
      }
      for(const i of [-1,0,1]){
        const u=i*1.571,v=Math.abs(i)*.47
        p(kit.escutcheon,metal,u,.673+v,.919,.641,1.678,.192,gold)
        p(kit.escutcheon,m.plain,u,.731+v,.946,.578,1.532,.096,western?0x293950:wine)
        p(kit.moon,metal,u,1.674+v,.979,.414,.413,.38,ice)
        p(kit.star,m.glow,u+.153,1.717+v,.982,.092,.151,.117,tint)
      }
      p(kit.pennon,m.plain,0,3.391,.537,.911,3.413,.67,western?0x333f51:wine)
      p(regal?kit.crownMark:kit.sun,metal,0,5.087,.848,.708,.631,.166,gold)
      if(id===122)for(const s of sides)p(kit.batWing,m.trim,s*.521,6.01,.81,1.72,1.3,.58,wine,s<0?PI:0)
    }
  }
  for(const e of layout.walls){
    const {cell:t,other,port,exit,nx,nz,x,h,z}=e,id=t.id
    if(other||port||exit||e.seal||id>129&&id!==510&&id!==502)continue
    if(fixtures[id]===bay(e)){
      e.alcove=true
      alcove(e,id)
    }

    if(id===42&&nx===1){
      // The old garden landing has no gate. A broken trellis runs into air.
      const p=side(e)
      for(const s of sides){
        const top=s>0?8.31:4.16
        p(kit.clusteredPier,m.stone,s*2.87,0,-.515,.521,top,.647,ash,0,0,0,183)
        for(const level of [.5,top-1,top-.32])p(kit.abacus,m.edge,2.87*s,level,-.522,.648,.374,.798,ice)
        p(kit.brokenBlade,m.trim,2.87*s,top,-.152,1.978,s>0?5.71:1.78,.426,ice,0,0,s*.272)
        for(let k=0;k<8;k++){
          p(kit.moonLeaf,k%3?m.edge:metal,2.8*s,k*.406,-.284,.67,1.148,.124,k%3?0x506373:gold,k%2?PI:0,0,s*.19)
        }
      }
      p(kit.volute,metal,2.87,6.38,-.327,2.16,2.31,.316,gold,PI)
      p(drum,metal,1.21,6.46,-.358,.041,2.453,.041,gold)
      p(kit.halfMoon,m.glow,.61,4.36,-.212,1.01,1.03,.097,blue)
      roses(t.x+2.11,h,t.z,1.38,33)
    }
    if(id===510&&bay(e)==='2S'){
      const p=side(e)
      p(kit.ogive,m.edge,0,-.43,.043,2.94,12.82,.935,basalt,0,0,0,246)
      p(kit.giltRib,metal,0,-.43,.153,2.765,12.38,.125,gold,0,0,0,172)
      p(kit.ogive,m.plain,0,.34,.119,2.52,10.84,.072,ink)
      p(ring,metal,0,6.128,.203,2.121,2.121,.761,gold)
      p(disc,m.ruby,0,6.128,.214,1.947,1.947,1,wine)
      p(disc,m.plain,-.111,6.23,.258,1.77,1.77,1,ink)
      for(let i=0;i<12;i++){
        const a=tau*i/12
        p(kit.garnet,m.glow,2.111*sin(a),5.94+2.119*cos(a),.273,.103,.423,.088,i%3?ember:ruby,0,0,-a)
      }
      for(const a of [-1,0,1])p(kit.garnet,metal,.741*a,1.19,.269,.118,3.11-.74*Math.abs(a),.199,gold)
      candles(x,h+.15,z-1.012,18,.767)
      box(x,h+.05,z-1.012,2.51,.152,1.26,m.edge,rock)
      layout.block(x,z-1.012,1.256,.643,1.12).layer=h
    }
    if(id===502&&nz===-1){
      const p=side(e)
      p(cube,metal,0,1.37,-.397,7.612,.192,.854,gold)
      for(const s of sides){
        p(kit.counterfort,m.stone,s*2.91,-2.31,-.274,.54,7.44,.59,ash)
        p(kit.ravenBill,metal,2.91*s,3.819,-.322,.97,.931,1.02,gold)
        p(kit.pinnacle,m.edge,2.91*s,4.96,-.395,.62,4.627,.61,ice)
        for(let i=0;i<4;i++)p(kit.garnet,m.tide,2.91*s,3.239-i*.713,1.156,.061,.573,.068,blue)
        p(kit.basin,metal,2.91*s,0,1.156,.51,.81,.51,gold)
        layout.block(x+2.91*s,z+1.156,.621,.621,1).layer=h
      }
      p(kit.pennon,m.plain,0,2.245,-.616,1.081,5.541,.679,0x286378)
      p(cube,m.edge,0,7.785,-.571,6.19,.362,.477,ice)
      p(kit.star,metal,0,5.81,-.536,.862,1.24,.082,gold)
      p(arch,m.edge,0,4.761,-.663,.89,.767,.835,ice)
    }
    // The west screens conceal the approach. The copper scoops and long
    // red ropes on the other bank run up to a single bell over the blood trough.
    if([30,87,88,94,95,101,102,104,105,115,117,119,123,124,125,128,129].includes(id)){
      const p=side(e)
      const red=[94,95,115,123,124,125].includes(id)
      const dark=[101,102,117,119].includes(id)
      const bird=[87,88,128,129].includes(id)
      const water=[30,104,105].includes(id)
      const tall=bird?9.21:dark?6.84:water?5.782:8.47
      const shade=red?wine:bird?0x28242e:0x253852
      const q=tall-.14
      const mat=red?metal:m.edge
      p(kit.cornerShaft,m.stone,3.55,-.63,-.183,.424,tall+.62,.473,ash,0,0,0,167)
      for(const b of [1.3,q-.292])p(kit.abacus,mat,3.55,b,-.191,.58,.44,.598,red?gold:ice)
      p(cube,m.edge,0,tall,-.314,7.64,.53,.728,rock,0,0,0,168)
      if(dark){
        p(kit.spandrel,m.stone,0,3.367,-.472,3.839,3.34,.782,basalt,0,0,0,136)
        p(arch,m.edge,0,3.223,-.163,1.083,.811,1.142,ash,0,0,0,147)
        if(id===119||id===117&&nx<0){
          p(kit.pennon,m.cloth,.1,id===119?1.32:3.69,.146,id===119?3.32:1.78,id===119?5.74:3.27,.73,shade)
          p(kit.pennon,m.plain,-2.69,2.73,.078,.475,4.35,.88,wine)
          p(kit.grilleSpike,metal,.106,q-1.06,.407,.926,2.74,.924,gold,0,0,PI)
        }else if(t.u%2){
          p(kit.ogive,m.plain,0,1.08,-.522,2.67,5.31,.35,ink)
          for(const s of sides)p(kit.slit,m.glow,.759*s,1.997,-.413,.159,2.247,.091,id===102?blue:ember)
        }
      }else if(bird){
        p(kit.ogive,m.trim,0,0,-.276,3.46,9.774,1.123,basalt)
        p(kit.archivolt,m.edge,0,0,-.034,3.39,9.89,.555,ash)
        p(kit.ravenBill,metal,0,5.129,.081,1.25,1.217,1.26,gold)
        for(const s of sides)for(let i=0;i<4;i++){
          const f=s<0?kit.leftPinion:kit.pinion
          p(f,m.edge,.67*s,5.27-i*.71,.017,.681,2.75,.342,i%2?ash:rock,0,0,-s*(.41+.321*i))
        }
        p(kit.pennon,m.cloth,0,1.12,-.026,.722,3.97,.91,shade)
        p(kit.garnet,m.glow,0,2.23,.168,.202,1.331,.129,blue)
        p(kit.pinnacle,m.edge,3.55,q,-.121,.827,5.331,.91,ice,0,0,0,167)
      }else if(water){
        const long=id===105
        p(kit.ratchet,metal,0,4.028,-.459,long?3.69:1.98,long?3.69:1.98,1.898,gold)
        p(drum,m.edge,0,4.028,-.748,.229,2.11,.229,rock,0,PI/2)
        for(const s of sides){
          const u=s*(long?1.38:.718)
          p(drum,metal,u,-.561,-.618,.063,9.24,.063,iron)
          for(const y of [1.71,2.63])p(drum,metal,u,y,-.619,.211,.296,.211,gold)
        }
        if(long)p(kit.spire,metal,3.554,tall,-.183,.911,1.722,.911,gold)
      }else{
        const rope=id===125||id===124
        p(kit.lancetHood,m.edge,0,4.312,-.331,3.848,4.15,.551,rock)
        p(cube,metal,0,q+.45,-.271,7.73,.16,.612,gold,0,0,0,148)
        p(kit.pinnacle,m.edge,3.55,q,-.184,.689,id===95?8.3:3.168,.722,ice,0,0,0,158)
        if(rope){
          for(const s of sides)p(drum,m.plain,1.262*s,4.625,-.106,.067,7.488,.067,wine)
          p(kit.pennon,m.plain,0,3.186,-.322,1.17,5.11,.612,wine)
          p(kit.lampBell,metal,0,5.023,.056,2.66,3.76,2.66,gold)
          p(kit.garnet,m.glow,0,4.318,.18,.23,1.12,.186,ruby)
        }else if(id===123||id===94||id===115){
          const color=id===123?0x7c232f:0x4d2828
          for(const s of sides){
            p(drum,metal,2.49*s,3.53,-.477,.306,9.613,.306,color)
            for(const y of [1.79,4.917,7.862])p(drum,metal,2.49*s,y,-.48,.47,.191,.47,gold)
          }
          p(kit.pennon,m.cloth,0,2.289,-.313,1.53,6.01,.727,wine)
          p(kit.urn,metal,0,4.61,.03,2.678,3.25,1.89,gold)
          p(kit.garnet,m.glow,0,4.628,.534,.143,.53,.115,ruby)
          p(kit.moonLeaf,metal,-1.721,2.47,-.121,1.207,2.02,.183,gold)
        }
      }
    }
  }
  const prayer=layout.zones.get(11)
  chandelier(-19,prayer.height+4.516,3.8,1.121)
  // The four stair returns in the prayer chapel leave a level cross
  // between them. Blue wool ends before the first riser in each direction.
  for(const r of [0,PI/2]){
    const aisle=front(put,-19,prayer.height,3.8,r)
    aisle(plane,m.plain,0,r?.018:.014,0,2.124,13.224,1,0x14284b,0,-PI/2,0,41)
    for(const s of sides){
      for(const k of sides){
        aisle(cube,m.bronze,s*.927,.022,k*3.821,.047,.007,5.571,gold)
        aisle(cube,m.bronze,s*.861,.022,k*3.821,.013,.007,5.571,gold)
      }
      for(let j=0;j<4;j++)aisle(kit.star,m.bronze,0,.036,s*(1.96+j*1.397),.138,.263,.053,ice,0,-PI/2)
    }
    if(!r){
      aisle(ring,m.bronze,0,.026,0,.889,.889,1,gold,0,-PI/2)
      aisle(kit.moon,m.bronze,0,.037,0,.568,.568,.037,gold,-.69,-PI/2)
    }
  }
  // A second, narrow stone arcade rides above the wall recesses. Its
  // support corbels and balustrade are above the doors and sight lines.
  for(const s of sides){
    const walk=front(put,-41.8+s*7.6,0,-190,-s*PI/2)
    walk(cube,m.stone,0,5.79,.937,22.53,.326,1.129,ash)
    walk(cube,m.edge,0,5.617,.96,22.541,.184,1.231,ice)
    walk(cube,metal,0,5.475,.949,22.531,.056,1.16,gold)
    walk(cube,m.edge,0,6.846,1.211,22.527,.147,.197,rock)
    for(let i=-16;i<=16;i++)walk(kit.rail,m.stone,i*.684,5.947,1.211,.594,1.059,.594,ash)
    for(let j=-2;j<=2;j++){
      const x=j*4.421
      walk(kit.archivolt,m.edge,x,7.12,1.19,2.187,2.051,.181,ice)
      walk(kit.giltRib,metal,x,7.107,1.237,2.186,2.047,.047,gold)
      for(const k of sides){
        walk(kit.clusteredPier,m.stone,x+k*2.122,5.965,1.156,.13,1.793,.16,ash)
        walk(kit.volute,metal,x+k*1.273,4.696,1.427,.989,.751,.097,gold,k<0?PI:0)
      }
    }
  }
  for(const id of [15,29,34,39,122]){
    const z=layout.zones.get(id)
    for(const t of z.cells){
      if(t.cut)continue
      const x=t.x,y=t.h,v=t.z
      if(id===29){
        roses(x,y,v,2.51,44)
        put(kit.altar,m.stone,x+1.27,y,v+2.19,.708,.436,.708,rock)
        candles(x+1.27,y+.517,v+2.19,6,.336)
        layout.block(x+1.27,v+2.19,.558,.558,1.01).layer=y
      }
      if(id===15||id===39||id===34&&t===z.cells[4]||id===122&&t===z.cells[2]){
        chandelier(x,y+4.31+(t.u%2)*.61,v,id===34?1.72:.872)
      }
    }
  }
  const bell=layout.zones.get(124).cells[4]
  const b=front(put,bell.x,bell.h,bell.z)
  for(const a of [0,PI/2]){
    b(cube,m.edge,0,8.39,0,.466,.718,23.48,ash,a)
    b(cube,metal,0,7.982,0,.461,.096,23.22,gold,a)
  }
  for(const s of sides){
    b(cube,m.plain,3.874*s,7.229,0,.244,.242,23.389,wine)
    b(drum,metal,1.26*s,6.93,0,.092,2.67,.092,gold)
    b(kit.volute,metal,1.26*s,6.33,0,1.99,1.76,.41,gold,s<0?PI:0)
  }
  b(kit.lampBell,metal,0,4.023,0,6.975,8.63,6.975,gold,0,0,0,153)
  b(drum,metal,0,6.615,0,.642,2.98,.642,iron)
  for(const l of [4.09,4.283])b(ring,metal,0,l,0,2.473,2.473,1,gold,PI/2,PI/2)
  b(kit.garnet,m.glow,0,3.11,0,.402,1.72,.55,ruby)
  for(let i=0;i<13;i++){
    const a=tau*i/13
    b(kit.garnet,metal,2.05*sin(a),4.48,2.05*cos(a),.212,.655,.491,wine,a)
  }
  put(disc,m.seal,bell.x,.015,bell.z,3.218,3.218,1,wine,0,-PI/2,0,63)
  for(const t of layout.zones.get(125).cells){
    for(const s of sides){
      box(t.x+s*3.54,t.h+7.23,t.z,.129,.129,7.63,m.plain,wine)
      box(t.x+s*1.47,t.h+.017,t.z,.081,.022,7.61,metal,gold)
    }
    put(plane,m.carpet,t.x,t.h+.012,t.z,2.84,7.6,1,0xe8a48e,0,-PI/2,0,89)
    put(ring,metal,t.x,t.h+.026,t.z,.668,.668,1,gold,0,-PI/2,0,43)
    put(kit.moon,metal,t.x,t.h+.037,t.z,.453,.453,.069,gold,.793,-PI/2,0,34)
    for(const s of sides)put(kit.star,metal,t.x,t.h+.037,t.z+1.131*s,.163,.353,.024,gold,0,-PI/2,0,32)
  }
}
