import {lensPorchSetback,lensPorchHalf,diningSetback} from './return-shutters.js'
import * as T from './vendor/three.js'
import {PI,V,join,fade,clamp} from './geometry.js'
import {outerGate,front} from './outer-gate.js'
import {moving,place} from './outer-east.js'
import {observatoryGrilles} from './observatory-grilles.js'
import {wallFittings} from './outer-fittings.js'
import {armsReserve} from './outer-arms.js'
import {buildWineVault} from './outer-cellar.js'
import {buildNave} from './outer-nave.js'
import {buildApproach} from './outer-approach.js'
import {storyBuildingScenery} from './workshop-story-building-damage.js'
import {storyFrontScenery} from './workshop-story-terrain.js'
import {innerGateCourts} from './outer-gate-courts.js'
import {buildVotives} from './votive.js'
import {belfries} from './outer-belfries.js'
import {plan as westWing,buildWing as buildWest} from './ward-west.js'
import {plan as crownWing,buildWing as buildCrown} from './ward-crown.js'
import {plan as clockWing,buildWing as buildClock} from './ward-clock.js'

const sides=[-1,1],slate=0x47485e,ash=0x85899b,silver=0xceced1,iron=0x323340
const gold=0xdca461,ink=0x15233c,wine=0x812438
const warm=new T.Color(3.1,1.29,.36),cold=new T.Color(.42,1.4,1.91)

export function buildOuterWall(parts){
  const {layout}=parts
  const {winch,breach}=layout.curtain
  stonework(parts)
  if(layout.curtain.story){storyFrontScenery(parts);storyBuildingScenery(parts)}
  buildWest(parts)
  buildCrown(parts)
  buildClock(parts)
  armsReserve(parts)
  buildVotives(parts)
  if(layout.curtain.ruins)innerGateCourts(parts)
  const actions=[observatoryGrilles(parts),outerGate(parts),buildApproach(parts),buildNave(parts),buildWineVault(parts),
    hardware(parts,winch,winch.exit),hardware(parts,winch,winch.west),...layout.curtain.devices
    .filter(g=>g!==layout.curtain.ruins?.forge&&!g.ruin&&!g.ruinBlocked&&(g.foot||g.edge&&g!==layout.curtain.tree&&g!==breach)).map(g=>hardware(parts,g))].filter(Boolean)
  return (dt,pos)=>{for(const tick of actions)tick(dt,pos)}
}

// Both ends of a ladder are solid rooms. The brake is on the upper landing.
// Moving the instances never changes the static wall collision on either lip.
export function hardware({scene,kit,m,cube,layout,stage,actorFeet,put},g,edge=g.edge){
  // A person-sized return shutter, not the full-width garrison portcullis.
  // Ironwork fits the passage at rest and disappears inside its own lintel.
  if(g.piers&&g.clearance){
    const {x,z,base}=edge,h=g.clearance,w=g.half*2,dining=g===layout.curtain?.diningReturn
    const bar=(u,y,v,a,b,c)=>cube.clone().scale(a,b,c).translate(u,y,v)
    const ironwork=Array.from({length:6},(_,i)=>bar((i/5-.5)*(w-.1),h/2,0,.07,h,.10))
    for(const v of [.19,1.18,h-.15])ironwork.push(bar(0,v,0,w,.10,.14))
    // This heavier sliding bolt is only visible/reachable on the chest side.
    ironwork.push(bar(w*.30,1.18,.12,.58,.13,.13),bar(w*.16,1.09,.19,.09,.21,.10))
    // A patched maintenance leaf, not another bright full-height gate. The
    // opaque lower plates and recessed bolt face the dining room (west).
    if(dining){
      ironwork.push(bar(-w*.245,h*.49,0,w*.50,h*.93,.09),bar(w*.248,h*.5,-.014,w*.49,h*.92,.09))
      ironwork.push(bar(0,.64,.102,w*.91,.08,.058))
    }
    const grille=moving(scene,join(ironwork),m.bronze,iron,g.name)
    const transform=new T.Matrix4();let t
    return (dt,p)=>{
      const near=!stage.value&&Math.hypot(p.x-x,p.y-base,p.z-z)<70
      // The chest-side push opens the black-box grille; it falls shut behind
      // the avatar. Looking at it from the porch never opens it from outside.
      const foot=actorFeet?.value,dz=foot?foot.z-z:Infinity
      const raised=g.open&&(!g.oneWay||near&&foot&&Math.abs(foot.y-base)<.54&&
        Math.abs(foot.x-x)<lensPorchHalf&&dz> -lensPorchSetback&&dz<2.85)
      // A cold Continue can already be inside either half of the legitimate
      // passage. Do not run the lifting animation through that loaded body.
      // A fast chest-side approach also gets a clear opening before contact.
      const aboard=raised&&(g.oneWay&&Math.abs(dz)<lensPorchSetback||
        dining&&foot&&Math.abs(foot.y-base)<.54&&Math.abs(foot.x-x)<diningSetback&&Math.abs(dz)<g.half+1)
      const next=t==null||!dt||!near||aboard?+raised:clamp(t+(raised?dt:-dt)/.28)
      grille.visible=near&&next<1
      if(t!==next){t=next;place(grille,transform.makeRotationY(dining?-PI/2:0).setPosition(x,base+(h+.02)*fade(t,0,1),z))}
    }
  }
  const ladder=g.foot,low=ladder||g.trigger,travel=ladder?g.trigger.h-low.h:5.8
  const side=ladder&&g.trigger.z>low.z?1:-1
  const {x,z,angle}=ladder?{x:low.x,z:low.z+side*3.36,angle:side===1?PI:0}:edge
  const bar=(x,y,w,h,d)=>cube.clone().scale(w,h,d).translate(x,y,0)
  const rods=[],bands=[],grilleHeight=5.22
  if(ladder){
    for(const s of sides){
      rods.push(bar(.62*s,4.86,.138,9.72,.19))
      for(const h of [.21,4.43,8.89,9.52])bands.push(bar(.62*s,h,.197,.13,.24))
      put(kit.grilleSpike,m.bronze,x+s*.97,g.trigger.h,z+side*.5,.86,1.17,.86,gold)
    }
    for(let i=1;i<=25;i++)bands.push(bar(0,i*.35,1.18,.079,.13))
    // The two outer-wall high landings cover the top of their stone backing.
    // Shorten it from the top only; its foot, the rungs and collision stay put.
    const backingHeight=travel-(g.backingTopInset??0)
    put(cube,m.stone,x,low.h+backingHeight/2,z+side*.73,7.6,backingHeight,.8,slate)
    for(let i=0;i<6;i++)put(cube,m.trim,x,low.h+i*1.48,z+side*.285,7.56,.18,.12,ash)
    const crest=x<0?kit.crownMark:kit.dialRim
    const face=front(put,x,low.h,z,angle)
    for(const s of sides){
      face(kit.clusteredPier,m.edge,s*2.91,0,-.18,.42,travel+.48,.44,ash)
      face(kit.pinnacle,m.edge,s*2.91,travel+.48,-.18,.52,2.06,.56,silver)
      face(kit.pennon,m.plain,s*1.79,5.44,-.13,.64,2.74,.19,x<0?wine:ink)
      face(crest,m.bronze,s*1.79,6.64,.05,.42,.56,.08,gold)
      for(const h of [.47,4.58,travel+.29])
        face(cube,m.bronze,s*2.91,h,-.18,1,.18,.98,gold)
    }
    face(cube,m.trim,0,travel-.23,-.53,7.64,.39,.97,ash)
    face(cube,m.bronze,0,travel-.49,-.33,7.64,.09,.58,gold)
    face(cube,m.edge,1.27,travel+.51,-.99,.41,1.15,.43,slate)
    face(kit.ratchet,m.bronze,1.27,travel+1.02,-.76,.8,.8,.67,gold)
    for(const sign of sides){
      face(kit.ratchet,m.bronze,sign*1.78,2.34,0,.61,.61,.31,gold)
      face(kit.garnet,m.glow,sign*1.78,2.34,.179,.116,.32,.11,x<0?warm:cold)
      face(cube,m.bronze,sign*1.78,5.63,-.062,.058,6.5,.082,gold)
    }
    layout.block(x,z,.79,.19,travel).layer=low.h
  }else{
    for(let i=-6;i<=6;i++){
      rods.push(bar(i*.344,grilleHeight/2,.137,grilleHeight,.18))
      bands.push(kit.grilleSpike.clone().scale(.79,.82,.79).translate(i*.344,4.61,0))
    }
    for(const h of [.34,1.72,3.74,4.69])bands.push(bar(0,h,4.51,.17,.23))
    if(g!==layout.curtain?.winch&&!(g===layout.curtain?.royal&&layout.curtain?.ruins?.forge)){
      const mount=low===edge.cell||low===edge.other?edge:layout.arches.find(e=>!e.stair&&(e.cell===low||e.other===low))
      const p=front(put,mount.x,low.h,mount.z,mount.angle+(mount.cell===low?0:PI))
      // Seat the open-air lock on the forecourt-facing bevel of the tall jamb. A wide plate
      // square to the gate peeks around the shaft when the player walks past Fujino.
      const outer=mount===layout.curtain?.outer.edge
      const [u,y,d,w,h,depth,yaw]=outer?[-3.59,1.55,.448,.20,.86,.078,-.45]:[2.92,.85,.84,.43,1.26,.21,0]
      p(kit.escutcheon,m.bronze,u,y,d,w,h,depth,gold,yaw)
      const scale=outer?.68:1
      const fitting=(shape,mat,dy,offset,sx,sy,sz,color)=>p(shape,mat,u+Math.sin(yaw)*offset*scale,
        y+dy,d+Math.cos(yaw)*offset*scale,sx*scale,sy*scale,sz*scale,color,yaw)
      fitting(kit.eyelet,m.bronze,.444*h,.04,1.33,1.36,1.8,gold)
      fitting(kit.garnet,m.glow,.643*h,.06,.071,.24,.09,cold)
    }
  }
  const ward=!!g.outward
  const base=moving(scene,join(rods),ward?m.glow:m.bronze,ward?cold:iron,g.name)
  const trim=moving(scene,join(bands),m.bronze,gold,g.name)
  const matrix=new T.Matrix4().makeRotationY(angle)
  // A raised portcullis stays in its own lintel. Without this pocket the
  // 899/895 shutter sticks 2.06 m through the continuous aisle of room 922.
  // Open-air gates, luminous wards and ladders retain their original motion.
  const pocket=!ladder&&!ward?Math.min(edge.cell.above?.h??Infinity,edge.other?.above?.h??Infinity)-low.h-.65:Infinity
  const folds=pocket<travel+grilleHeight?new T.Vector3(1,1,1):null
  let t
  return (dt,pos)=>{
    const visible=!stage.value&&Math.hypot(pos.x-x,pos.y-low.h,pos.z-z)<81
    base.visible=trim.visible=visible
    const target=+g.open
    const next=t==null||!dt||!visible?target:clamp(t+(target?1:-1)*dt/(ladder?1.1:.36))
    if(t===next)return
    t=next
    const open=fade(t,0,1)
    if(ladder){
      // The folded tail hangs in sight, above the character's reach.
      const gap=2.85*(1-open)
      matrix.makeScale(1,1-gap/travel,1).setPosition(x,low.h+gap,z)
    }else if(folds){
      const lifted=Math.min(travel,Math.max(0,pocket-.8))*open
      folds.y=clamp((pocket-lifted)/grilleHeight)
      matrix.makeRotationY(angle).scale(folds).setPosition(x,low.h+lifted,z)
    }else matrix.setPosition(x,low.h+travel*open,z)
    place(base,matrix);place(trim,matrix)
  }
}

const decor={
  ...belfries.decor,...westWing.decor,...crownWing.decor,...clockWing.decor,
  4:['shield','armor','spears','tattered','brazier'],9:['votive','lantern'],12:['coffer','chart','shelf','candelabrum'],
  13:['reliquary','seal'],44:['seal','blackseal','wing'],45:['mirror','screen','shards'],
  46:['portrait','torn','harp'],83:['throne','rose','bower','fan'],84:['rubbing','perch'],
  85:['cask','bottles'],37:['cask','hook'],38:['bottles','lantern'],50:['armor','anvil','forge','salute'],
  490:['anvil','forge','brazier'],92:['regulator','hourglass','flywheel','sunclock'],
  39:['bell','bench','vane'],510:['sphere','sunclock','crystal']
}

function stonework(parts){
  const {layout,put,box,kit:k,m,cube,arch,plane,lanterns}=parts
  const royal=t=>layout.curtain.ruins&&t.id>=750&&t.id<870
  // The observatory slab starts 8.40 m above the lower paving.
  const observatory=t=>layout.curtain.ruins&&layout.curtain.ruins.astrology!==false&&t.id>=870&&t.id<990
  const height=t=>t.h+(royal(t)?8.42:observatory(t)?8.44:
    t.id===43?14.5:t.h<0||t.id>=600&&t.id<990||t.id>=86&&t.id<=91?8.04:9.6)
  const bake=wallFittings(parts,true),used=new Map()
  const fitting=parts.workshopFittings?.bind(bake,parts.proxies)??bake
  const spandrel=new T.Shape().moveTo(-3.81,0).lineTo(-2.28,0)
    .quadraticCurveTo(-2.28,1.56,0,2.66).quadraticCurveTo(2.28,1.56,2.28,0)
    .lineTo(3.81,0).lineTo(3.81,2.86).lineTo(-3.81,2.86).closePath()
  const haunch=new T.ExtrudeGeometry(spandrel,{depth:.87,bevelEnabled:false,curveSegments:12}).translate(0,0,-.435)
  function dress(t,nx,nz,r,tall=1,late=false,bay=1){
    // The switchbacks turn against the rebuilt walls. Keep furniture off
    // the landings and the approach to the narrow sighting window.
    if(royal(t)&&(t.ruinRoom||t.ruinGlimpse||t.ruinShaft||t.fracture||[751,755,763,799,791,827].includes(t.id)))return
    const choices=decor[t.id]
    // Keep the elbows, the drop landings and the inspection ladder clear.
    if(t.id>=870&&(t.ruinRoom||t.ruinShaft||t.ruinBrokenDeck))return
    if(!choices||t.mirror||t.rear||t.steps||t.id===37&&nz===1||t.zone.type==='休息'&&t.zone.cells[0]===t)return
    const n=used.get(t.id)||0
    used.set(t.id,n+1)
    const key=choices[n%choices.length]
    const {meshes,size,light}=fitting(key)
    const s=Math.min(t.id>=600?1.12:1.5,3.66/size.x,5.8/size.y,1.44/size.z)
    const d=size.z*s*.5,w=size.x*s*.5,h=size.y*s
    const x=t.x+nx*(3.26-d),z=t.z+nz*(3.26-d)
    for(const {g,mat,tint} of meshes)put(g,mat,x,t.h,z,s,s,s,tint,r,0,0,32)
    Object.assign(layout.block(x,z,nx?d:w,nx?w:d,h),{layer:t.h,late})
    if(light)lanterns.push(V(x,t.h+light.y*s,z))
    const p=front(put,t.x+3.8*nx,t.h,t.z+3.8*nz,r)
    const boss=t.zone.type==='隐藏Boss',barracks=t.id>=600&&t.id<750
    const works=t.id>=750&&t.id<870,clock=t.id>=870&&t.id<990
    const blind=t.h<0||!boss&&t.id>=600&&(n+t.id)%3!==0
    const frame=clock?0x68a5a7:works?0xc1a0a7:barracks?0xb69978:ash
    p(k.ogive,m.plain,0,.34,.418,2.49*bay,7.84*tall,.06,ink)
    if(blind){
      p(k.ogive,m.stone,0,.48,.469,2.18*bay,7.31*tall,.04,frame)
      const mark=barracks?k.escutcheon:works?k.crownMark:k.dialRim
      p(mark,m.bronze,0,5.3*tall,.59,.77,1.12,.14,gold)
      p(k.garnet,m.glow,0,5.4*tall,.79,.097,.53,.06,clock?cold:warm)
    }else{
      p(k.slit,boss||barracks||works?m.ruby:m.glass,0,.63,.451,2.2*bay,7.27*tall,.04,silver)
      p(k.tracery,m.edge,0,.53,.58,2.36*bay,7.41*tall,.14,frame)
    }
    p(k.archivolt,m.edge,0,.34,.644,2.49*bay,7.84*tall,.23,silver)
    p(k.giltRib,m.bronze,0,.34,.67,2.49*bay,7.84*tall,.079,gold)
    for(const a of sides)p(k.clusteredPier,m.edge,a*3.53,0,.43,.27,8.84*tall,.27,ash)
  }
  // Only a neighbouring floor can cap a room. The observatory's indoor
  // stairs and sight wells end under a roof unless the shell is broken.
  const tornBay=t=>royal(t)&&t.v===41&&(t.id===765&&t.u===56||t.id===773||t.id===776)
  const roof=t=>!tornBay(t)&&!t.ruinRoof&&!t.ruinBalcony&&
    (!t.above||(royal(t)||observatory(t))&&t.above.h-t.h>9)&&
    (observatory(t)||!t.ruinShaft&&!t.ruinRoom)
  for(const zone of layout.zones.values()){
    if(zone.grotto||!zone.inside)continue
    const {x,z}=zone.cells[0],top=height(zone.cells[0]),range=observatory(zone)?190:104
    const midX=(zone.v-46+(zone.d-1)/2)*7.6,midZ=(1-zone.u-(zone.w-1)/2)*7.6
    // Where two floors coincide, the cut slab above is already the ceiling.
    if(zone.cells.length===zone.w*zone.d&&zone.cells.every(roof))
      box(midX,top+.23,midZ,7.6*zone.d+.76,.46,7.6*zone.w+.76,m.stone,slate,0,range)
    else for(const t of zone.cells)if(roof(t))
      box(t.x,top+.23,t.z,8.36,.46,8.36,m.stone,slate,0,range)
    if(!decor[zone.id])continue
    for(const t of zone.cells){
      if(tornBay(t)||t.above?.cut||t.ruinShaft||t.ruinRoof)continue
      const cuts=t.above?.ruinCuts
      // Each diagonal reaches only as far as the first missing slab at either end.
      for(const a of sides){
        let lo=-5.36/Math.SQRT2,hi=-lo
        if(cuts)for(const [x,z,u,v] of cuts){
          const left=Math.max(x,a<0?z:-v),right=Math.min(u,a<0?v:-z)
          if(right<=left)continue
          if(left>0)hi=Math.min(hi,left)
          else lo=Math.max(lo,right)
        }
        const shift=(lo+hi)/2
        box(t.x+shift,top-.13,t.z-a*shift,(hi-lo)*Math.SQRT2,.26,.25,m.trim,ash,PI*.25*a,33)
      }
      put(k.abacus,m.bronze,t.x,top-.49,t.z,.44,.43,.44,gold)
    }
    if(zone.type==='隐藏Boss'){
      put(plane,m.seal,x,zone.height+.025,z-3.8,6.6,6.6,1,wine,0,-PI/2)
      parts.roses(x,zone.height,z-3.8,3.4,58)
    }
  }
  function portal({x,z,nx,nz,angle:r,cell,other,h,base,stair,seal}){
    const y=stair?(h+base)*.5:base
    const hall=cell.zone.inside||other.zone.inside
    const spring=y+(hall?2.86:1.16)
    for(const a of sides){
      const u=x+a*nz*2.985,v=z-a*nx*2.985
      put(k.clusteredPier,m.edge,u,y,v,.626,spring-y,.62,ash,r)
      for(const b of [y+.14,spring-.21]){
        box(u,b,v,1.46,.31,1.19,m.trim,silver,r,60)
        box(u,b+.168,v,1.42,.045,1.22,m.bronze,gold,r)
      }
      if(!hall)put(k.pinnacle,m.edge,u,spring,v,.38,1.33,.38,silver,r)
    }
    if(!hall)return
    const top=stair&&cell.above&&other.above?base+(observatory(cell)?8.44:8.04):
      Math.max(cell.zone.inside?height(cell):h,other.zone.inside?height(other):h,spring+2.86)
    put(haunch,m.stone,x,spring,z,1,1,1,ash,r,0,0,108)
    for(const a of sides)box(x+nz*a*3.047,(spring+y)*.5,z-nx*a*3.047,1.521,spring-y,.85,m.stone,ash,r)
    box(x,(spring+2.86+top)/2,z,7.62,top-spring-2.85,.86,m.stone,ash,r,118)
    for(const a of sides){
      const p=front(put,x,spring,z,r+(a===1?0:PI))
      p(arch,m.edge,0,0,.43,.707,.71,.52,silver)
      p(arch,m.bronze,0,0,.57,.747,.74,.19,gold,0,0,0,48)
      const dest=a===1?other:cell
      const loot=dest.zone.type==='宝箱',boss=dest.zone.type.includes('Boss')
      if(loot||boss||seal){
        const tone=seal?cold:loot?warm:new T.Color(2.86,.12,.13)
        p(k.escutcheon,m.bronze,0,2.09,.67,.664,1.56,.119,gold)
        p(k.escutcheon,m.plain,0,2.17,.71,.561,1.36,.09,ink)
        p(boss?k.moon:seal?k.garnet:k.star,m.glow,0,seal?2.41:2.94,.78,.31,seal?.96:.37,.088,tone)
      }
    }
  }
  for(const e of layout.arches)if(!e.storyFacade&&!e.openHall&&!e.storyRubble&&!e.storyHallRubble&&!e.cell.zone.grotto&&!e.other.zone.grotto&&e.cell.id!==38&&e.other.id!==38&&!e.stair?.rubble&&!e.stair?.ruinRamp&&!e.stair?.sunStair&&e!==layout.curtain.ruins?.forge.edge&&!e.ruinDrop&&
    (!e.ruinBarrier||royal(e.cell)&&!e.stair))portal(e)
  for(const e of layout.walls){
    const {x,z,cell,other,nx,nz,h,base,angle:r}=e
    if(e.storyMissingCap||e.storyFacade||e.storyHallRubble||e.starFrameMouth||e.drop||cell.log||other?.log||!other&&(cell.id===85&&nz===-1||cell.id===26&&nz===1))continue
    if(!other&&cell.id===5){
      // Only the south road and the eastern apron read as through streets.
      // Mark their five existing collision edges with low stone, not new blocks.
      const south=nz===1&&cell.u===47&&(cell.v===45||cell.v===46)
      const east=nx===1&&cell.v===46&&cell.u>=47&&cell.u<=49
      if(south||east){
        const p=front(put,x,h,z,r)
        // Both returns butt into one corner pier rather than overlapping.
        const corner=cell.u===47&&cell.v===46?(east?1:-1):0
        const span=7.60-Math.abs(corner)*.78/2,mid=-corner*.78/4
        p(cube,m.stone,mid,.38,0,span,.76,.66,ash,0,0,0,65)
        for(let i=0;i<4;i++){
          const worn=i===(cell.u+cell.v+(east?1:0))%4,rise=worn?.075:.18
          p(cube,worn?m.stone:m.trim,mid+(i-1.5)*span/4,.76+rise/2,0,span/4-.015,rise,worn?.67:.77,worn?ash:silver,0,0,0,65)
        }
        if(corner===1){
          p(cube,m.stone,3.80,.41,0,.78,.82,.78,ash,0,0,0,65)
          p(cube,m.trim,3.80,.905,0,.81,.17,.81,silver,0,0,0,65)
        }
      }
      continue
    }
    if(e.ruinWindow||e.starArcade||e.starScar||e.forgeReleaseView)continue // The ruins supply the masonry and guards.
    if(e.seal?.clearance&&e.seal.piers){
      const g=e.seal,top=Math.min(height(cell),height(other)),y=base+g.clearance
      for(const [l,r] of g.piers){
        const mid=(l+r)/2,cx=nx?x:mid,cz=nx?mid:z
        box(cx,(base+top)/2,cz,r-l,top-base,.78,m.stone,ash,e.angle,130)
        box(cx,base+.19,cz,r-l,.4,.94,m.trim,slate,e.angle,69)
      }
      const slot=g.edge,w=g.half*2
      box(slot.x,(y+top)/2,slot.z,w,top-y,.78,m.stone,ash,e.angle,130)
      box(slot.x,y+.11,slot.z,w+.12,.22,.91,m.trim,silver,e.angle,69)
      box(x,top-.26,z,7.62,.4,.94,m.trim,slate,e.angle,69)
      // Retain the central shelf/rubbing on both sides, their collision and
      // the original furnishing order; the door is offset rather than centred.
      // A full-width stone/glass overlay would still cut through the
      // opening despite clear collision. Keep its centre, narrow just this bay.
      if(g===layout.curtain.diningReturn){
        // Weathered, mismatched jamb stones sit OUTSIDE the 1.50 m opening.
        const lintel=front(put,slot.x,base,slot.z,r)
        for(const side of sides)for(let i=0;i<5;i++)
          lintel(cube,i%3?m.stone:m.trim,side*(g.half+.15),.24+i*.46,0,
            .27+(i%2)*.045,.438,.87+(i%3)*.036,i%2?slate:ash,0,0,side*.025*(i%3),69)
        lintel(cube,m.edge,-.12,g.clearance+.27,0,1.71,.19,.98,ash,0,0,-.028,69)
        lintel(k.escutcheon,m.bronze,-.03,g.clearance+.53,.495,.19,.30,.082,gold,0,0,0,35)
      }
      const bay=g.oneWay ? .52 : .61
      dress(cell,nx,nz,r,1,false,bay);dress(other,-nx,-nz,r+PI,1,false,bay)
      continue
    }
    if(e.seal){portal(e);continue}
    if(cell.zone.grotto||other?.zone.grotto||e.port)continue
    const high=layout.curtain.ladders.some(g=>!g.ruin&&(g.trigger===cell&&nz===1||g.foot===cell&&nz===-1))
    if(high)continue
    if(layout.curtain.story?.royal&&!other&&nz===-1&&
      (cell.id===489||cell.id===22&&cell.u===50&&cell.v===40)){
      // This exposed flank follows the real 22-to-489 grade. Its rubble
      // apron is furnished by storyFrontScenery; do not hide it behind an
      // intact horizontal skirt or a decorative row of merlons.
      continue
    }
    if(!other){
      // Short skirts above the wine cellar never pierce its ceiling.
      const drop=cell.overpass?.5:cell.zone.span?3.44:3.8
      box(x,h-drop/2-.16,z,7.61,drop,.81,m.stone,slate,r,144)
      box(x,h-.28,z,7.64,.42,1.08,m.trim,ash,r,86)
    }
    // The stepped eastern shell includes the exposed ends of the cross walls.
    if(tornBay(cell)&&(nx===1&&!other||nz===-1))continue
    // Ground-floor breach below 791. Its playable upper slab stays intact.
    if(royal(cell)&&cell.id===765&&cell.v===41&&cell.u===55&&nx===1&&!other)continue
    if(cell.zone.inside||other?.zone.inside){
      // Where a flight crosses this line overhead, wall and window end under its treads.
      const over=other&&layout.arches.find(a=>a.stair&&a.base>base&&a.base-base<9&&Math.abs(a.x-x)+Math.abs(a.z-z)<.01)
      const top=over?(over.base+over.h)*.5-.3:other&&cell.above&&other.above?Math.min(height(cell),height(other)):
        Math.max(cell.zone.inside?height(cell):h,other?.zone.inside?height(other):h)
      box(x,(base+top)/2,z,7.62,top-base,.78,m.stone,ash,r,130)
      if(over)for(const a of sides)box(x+a*nz*2.85,top+.15,z+a*nx*2.85,1.93,.3,.78,m.stone,ash,r,130)
      for(const y of over?[base+.19]:[base+.19,top-.26])box(x,y,z,7.62,.4,.94,m.trim,slate,r,69)
      const tall=t=>over?Math.min(1,(top-t.h)/8.84):1
      // The new West Wing dividers have a narrow bay on one side; keep it
      // free of fittings. Keep the existing lower stair guards and their trim.
      if(!e.block?.late||e.late){
        dress(cell,nx,nz,r,tall(cell),e.late)
        if(other)dress(other,-nx,-nz,r+PI,tall(other),e.late)
      }
      continue
    }
    // The shattered west parapet is in the court mesh. Keep its collision edges.
    if(layout.curtain.ruins&&!other&&cell.id===85&&nx===-1&&cell.v===43&&cell.u>=54&&cell.u<=58)continue
    const wall=cell.id>=488,west=cell.x<0
    const p=front(put,x,h,z,r)
    p(cube,m.stone,0,.285,0,7.63,.57,.69,ash)
    p(cube,m.trim,0,.64,0,7.63,.17,.787,silver)
    p(cube,m.bronze,0,.75,0,7.6,.04,.62,gold)
    for(const a of [-2.88,0,2.88]){
      p(cube,m.edge,a,.984,0,1.26,.58,.66,ash)
      p(cube,m.trim,a,1.31,0,1.34,.126,.73,silver)
    }
    if(!wall||other)continue
    const accent=west?warm:cold
    if((cell.u+nx)%3===0){
      p(k.clusteredPier,m.stone,0,1.36,0,.234,2.23,.234,slate)
      p(k.pennon,m.plain,0,2.3,.17,.43,1.53,.227,west?wine:ink)
      p(west?k.crownMark:k.dialRim,m.bronze,0,2.94,.25,.27,.32,.121,gold)
      p(k.garnet,m.glow,0,3.58,0,.107,.696,.13,accent)
    }else{
      p(k.lampBell,m.bronze,0,1.89,0,.72,.82,.72,gold)
      p(k.garnet,m.glow,0,1.36,0,.15,.58,.15,accent)
      lanterns.push(V(x,h+1.59,z))
    }
  }
  // Reuse the actual interior carvings on the outboard observation
  // platforms and under 494, beyond the walkable edges.
  if(layout.curtain.ruins)for(const [key,x,y,z,s,yaw] of [
    ['armillary',24.74,22.4,-402.8,1.23,-PI/2],['bench',25.18,.01,-395.2,1.35,-PI/2],
    ['shelf',25.53,.01,-387.6,1.4,-PI/2],['chart',47.54,.35,-463.6,1.51,-PI/2],
    ['bottles',47.9,.35,-471.2,1.32,-PI/2],['cask',47.8,.35,-478.8,1.44,-PI/2],
    ['bench',47.73,.35,-486.4,1.43,-PI/2],['shelf',45.6,.35,-453.47,1.49,PI],
    ['chart',38,.35,-454.1,1.36,PI],['cask',38.73,0,-458.28,1.24,PI+.31]
  ])for(const {g,mat,tint} of fitting(key).meshes)put(g,mat,x,y,z,s,s,s,tint,yaw,0,0,y>.4?133:78)
  for(const {x,z,h} of layout.zones.get(56).cells){
    put(plane,m.carpet,x,h+.011,z,3.92,7.61,1,0xfffffd,0,-PI/2)
    for(const a of sides)box(x+1.91*a,h+.019,z,.047,.013,7.6,m.bronze,gold)
  }
}
