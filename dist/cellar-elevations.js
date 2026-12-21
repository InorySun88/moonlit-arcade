import {V,PI} from './geometry.js'
import {front} from './outer-gate.js'
import {sides,wood,metal,stone,cloth,glass,fire,rime} from './cellar-workshop.js'
import {arcades} from './cellar-arcade.js'
import {banquet,teaTray} from './cellar-banquet.js'
import {stores} from './cellar-stores.js'
import {craft} from './cellar-craft.js'
import {vintner} from './cellar-vintner.js'
import {walls} from './cellar-walls.js'

const stock={...banquet,...stores,...craft,...vintner}
const ceremonial=['seal','cup','blood','robe','crown','flute','seat','scale','feast','rule','keys','wick','siphon']
const windows=['cellar','cordial','jars','barrels','trays','icebox','resonators','wickBath','rig','vats','decanters','tuns','corks','waxwork','fishrack','cot']
const brocade=['trio','roseTuns','bracedTun','oval','standard','vault','seals','altar','flowers','goblets','royalFire','casket','strongbox','safe']
const panel=['pans','hams','books','ledger','register','flasks','tools','press','blades','racks','bottles','winepress','pikes']
const glazing=new Set('8S 18S 21S 24N 86S 29N 29E 29W 33N 34N 35E 36E 40S 42N 44N 50S 51N 52N 55N 61N 63N 67N 69S 70N 75N 79N 82N 82S 83N 88N 91N 96N'.split(' '))
function style(f,key,cold){
  if(key==='votives'&&f.id===98)return 'royal'
  if(key==='own'&&f.id===94)return 'lancets'
  if(key==='windowDesk'||key==='votives')return 'rose'
  if(key==='standard'||key==='crest')return 'panels'
  if(key==='own'){
    if(ceremonial.includes(f.model))return 'royal'
    if(cold||['chart','scope','still','tide','wax','wine','jaw'].includes(f.model))return 'lancets'
    if(['fire','smoke','dragon','icefall'].includes(f.model))return 'stone'
    return f.primary?'banner':'panels'
  }
  if(key==='hearth'||key==='forge')return 'stone'
  if(windows.includes(key))return 'lancets'
  if(brocade.includes(key))return 'royal'
  if(panel.includes(key))return 'panels'
  return 'banner'
}
function contents(f,key,cold){
  if(f.id!==1&&f.id!==12&&key.endsWith('Settle'))return key.replace('Settle','Salon')
  if(key==='tools'){
    if([18,20,21,22,23,31].includes(f.id))return 'shears'
    if([10,11,41,47,60,61,64,66,81].includes(f.id))return 'ladles'
    if([43,49,56,78,98,99].includes(f.id))return 'keys'
    if([44,70,75,76,77,79,80].includes(f.id))return 'picks'
    if(cold||['still','tank','coil','tide','wheel','crane','bellows','hoist','siphon','funnel','pipes','sand'].includes(f.model))return 'spanners'
  }
  // A concept opening on a solid map edge is a marked cabinet, never a
  // false doorway. At a shaft the open truss replaces the stone surround.
  if(key==='aisle'||key==='door')return cold?'crest':'standard'
  if(key==='span')return 'windlass'
  return key
}

// Where two walls meet, give the main machine the larger share of the bay.
// Methods use the same origin as a full bay, at the foot of its back wall.
function arrange(keys){
  if(keys.length===1)return [[keys[0],0,1,1]]
  // The west catwalk at the drawbridge has a single wide open span.
  if(keys.length===3)return [[keys[0],-2.361,.268,.746],[keys[1],0,.662,.968],[keys[2],2.361,.268,.746]]
  if(keys[0]==='lees'||keys[0]==='own')return [[keys[0],-.696,.714,.944],[keys[1],1.828,.265,.648]]
  if(keys[1]==='own'||keys[1]==='draught')return [[keys[0],-1.828,.265,.648],[keys[1],.696,.714,.944]]
  const left=keys[0]!=='tools'
  return left?[[keys[0],-.901,.631,.886],[keys[1],1.619,.346,.651]]:
    [[keys[0],-1.619,.346,.651],[keys[1],.901,.631,.886]]
}

export function elevations(parts,faces,build,coldRooms,kit,paving){
  const {layout,m,put,lanterns}=parts
  const arcade=arcades(kit)
  const installed=new Map(),machines=new Map()
  const draw=(p,key,x,w,h,far,tint)=>kit.draw(p,kit.make(key,stock[key]),x,0,0,w,h,1,far,tint)
  function install(f,{t,w,keys,shift=0}){
    const {id,dx,dz,h}=f
    const x=w.x+shift,z=w.z
    const p=front(put,x,h,z,Math.atan2(dx,dz))
    const cold=coldRooms.has(id)
    const tint=cold?0xb3d8ff:t.zone.kind==='river'?0xd8ebe4:0xffffff
    const far=f.range
    if(w.door){
      arcade(p,keys[0]==='curtain'?'curtain':'door',far,tint)
      return
    }
    installed.set(t,{w,draw(){
      const centre=t===f.t
      const key=keys.includes('own')?'own':keys[Math.floor(keys.length/2)]
      const wide=keys.length===3
      const chapel=!centre&&f.dir==='N'&&[11,31,38,46,47,92,97].includes(id)
      const backing=w.open?'rail':chapel?'choir':centre&&glazing.has(id+f.dir)?'rose':style(f,key,cold)
      const trim=backing==='royal'||backing==='stone'||backing==='rose'?null:
        [44,70,75,76,77,79,80].includes(id)?'ice':
        ['pipes','tide','still','tank','siphon','sieve','flasks','valves','vats','coils','basin','cordial'].includes(key==='own'?f.model:key)?'pipe':
        ['wine','racks','barrels','goblets','taps','flask'].includes(key==='own'?f.model:key)?'vials':null
      arcade(p,backing,far,tint,centre,id===1?null:trim,[1,2,4,5,10,11,16,18,28,31,38,39,40,41,42,43,45,46,47,49,96,97,99,100].includes(id),wide)
      if(!w.open&&!t.sides.some(e=>e.port||e.door)&&id!==91&&id!==1)paving.apron(p)
      let height=0
      for(const [role,u,k,sy] of arrange(keys)){
        const item=contents(f,role,cold)
        if(item==='own'){
          // Assemble before scaling. This keeps diagonal rods meeting their
          // pivots on narrow bays. Water keeps its time uniforms, and the
          // packed hearth uses the same flame gradient as the banquet hall.
          if(f.model==='smoke')for(const s of sides)kit.steam(p,u+s*.97*k,sy*5.14,1.747,1.442,0xc6a49b)
          if(f.model==='tank'){
            if(id===24)for(const s of sides)kit.steam(p,u+s*1.124*k,sy*4.602,2.36,1.573,0xdec9ae)
            if(id===58)for(const s of sides)kit.steam(p,u+s*1.057*k,sy*4.368,2.029,1.344,0x92e9f8)
            if(id===62)kit.steam(p,u,sy*6.693,1.448,1.211,0xf6dcc2)
          }
          const pieces=[]
          build(f,(g,mat,a,b,d,wa,hb,dd,c,yaw,rx,rz,range)=>{
            if(mat===m.glow||mat===m.tide){
              p(g,mat,u+k*a,sy*b,d,k*wa,sy*hb,dd,c,yaw,rx,rz,range)
            }else{
              const finish=mat===m.plain?(c===0xf0dcba?0:c===0x941633||c===0x5a0f22?cloth:wood):
                mat===m.flame?fire:c===0x8ce0ff?rime:mat===m.bronze?metal:mat===m.glass?glass:stone
              pieces.push([g,a,b,d,wa,hb,dd,c,finish,rz,rx,yaw])
            }
          })
          if(pieces.some(a=>a[8]===fire))lanterns.push(V(x+dx*1.834+dz*u,h+sy*1.073,z+dz*1.834-dx*u))
          const key=pieces.map(([g,...v])=>[g.id,...v].join(',')).join('/')
          if(!machines.has(key)){
            const mesh=kit.make(machines.size+' '+f.model,({part})=>{
              for(const args of pieces)part(...args)
            })
            mesh.computeBoundingBox()
            machines.set(key,mesh)
          }
          const mesh=machines.get(key)
          height=Math.max(height,mesh.boundingBox.max.y*sy)
          kit.draw(p,mesh,u,0,0,k,sy,1,far,tint)
        }else{
          if(item==='hearth')for(const s of sides)kit.steam(p,u+s*1.252*k,sy*1.943,1.247,.833,0xf9dab4)
          const mesh=kit.make(item,stock[item])
          if(!mesh.boundingBox)mesh.computeBoundingBox()
          height=Math.max(height,mesh.boundingBox.max.y*sy)
          kit.draw(p,mesh,u,0,0,k,sy,1,far,tint)
          if(['hearth','royalFire','forge','altar','taperTree','goldFire','libation','silversmith'].includes(item))lanterns.push(V(x+dx*1.813+dz*u,h+sy*2.147,z+dz*1.813-dx*u))
        }
      }
      for(const s of sides)lanterns.push(V(x+dx*1.81+dz*2.714*s,h+3.169,z+dz*1.81-dx*2.714*s))
      const width=wide?3.08:2.52
      const block=layout.block(x+dx*1.02,z+dz*1.02,dx?.81:width,dx?width:.81,height)
      block.layer=h
      block.fitting=keys.join(' ')
      if(keys.length===1&&(key==='leftSettle'||key==='rightSettle')){
        const u=key==='leftSettle'?-.358:.358
        kit.draw(p,kit.make('tea tray',teaTray),u,0,2.239,1,1,1,far)
        const seat=layout.block(x+dx*2.239+dz*u,z+dz*2.239-dx*u,dx?.361:.848,dx?.848:.361,1.578)
        seat.layer=h
        seat.restTable=true
      }
    }})
  }
  const framed=new Set()
  for(const wall of faces.values())for(const f of wall.values())for(const bay of f.bays){
    install(f,bay)
    if(bay.w.door)framed.add(bay.t)
  }
  // Read the main hall from its broken weighbridge to the tailrace.
  // These are actual wall bays, with the same depth and collision as the shops.
  const bays=[
    [0,-3,0,'S','windlass'],[0,3,0,'S','hoops'],
    [108,-2,2,'W','standard'],[109,-5,1,'W','libation'],[109,-5,2,'W','leftSalon'],
    [109,-5,3,'W','goblets'],[109,-5,4,'W','libation'],[109,-3,2,'E','seals'],
    [106,-2,16,'N','votives'],[106,2,16,'N','altar'],
    [110,-1,18,'W','watercourse'],[110,1,18,'E','jars'],[110,-1,21,'W','basin'],[110,2,20,'N','tuns'],
    [111,5,19,'E','strongbox'],[111,5,20,'E','goblets'],[111,5,21,'E','safe'],
    [112,-5,2,'W','crates'],[112,-5,5,'W','rig'],[113,5,2,'E','register'],[113,5,5,'E','scales'],
    [114,-5,9,'W','votives'],[115,5,9,'E','resonators'],
    [120,-1,28,'W','racks'],[120,1,28,'E','flasks'],[120,-1,31,'W','trays'],[120,2,31,'E','funnels'],
    [122,-1,49,'W','bells'],[122,1,49,'E','votives'],
    [123,0,52,'E','harvest'],[123,-1,54,'W','grapes'],[123,0,56,'E','press'],[123,2,58,'E','sacks'],
    [124,-12,69,'W','cot'],[124,-12,70,'W','pikes'],[124,-9,72,'E','tools'],
    [125,13,89,'W','forge'],[125,17,89,'E','windlass'],[125,20,87,'E','coils'],[125,23,90,'E','valves'],
    [126,-2,111,'S','wickBath'],[126,2,111,'S','resonators'],[126,3,112,'E','prisms'],
    [128,-81,131,'W','bottles'],[128,-80,132,'N','oval'],[129,-80,130,'E','votives'],
    [130,-80,129,'S','libation'],[132,-77,129,'E','rig'],[132,-77,130,'E','bolts'],
    [133,-79,129,'S','standard'],[134,-77,125,'E','goblets'],[134,-78,125,'W','register'],
    [136,44,87,'E','watercourse'],[136,43,88,'N','resonators'],[137,43,86,'W','bells'],
    [138,43,85,'S','score'],[140,40,86,'W','scales'],[141,42,85,'S','flutes'],
    [142,36,85,'W','blanks'],[142,36,84,'W','bells']
  ]
  for(const [id,i,j,dir,key] of bays){
    const t=layout.zones.get(id).cells.find(q=>q.i===i&&q.j===j)
    const [dx,dz]={E:[-1,0],W:[1,0],N:[0,1],S:[0,-1]}[dir]
    const w=t.sides.find(e=>!e.open&&!e.door&&!e.port&&e.nx*dx+e.nz*dz===(t===e.cell?-1:1))
    if(!w)throw Error('Missing cellar bay '+id+'/'+dir)
    install({id,t,h:t.h,dx,dz,dir,range:36},{t,w,keys:[key]})
  }
  // The sampling and screening galleries both continue between the
  // cabinets. A suspended arch marks the turn without inserting a gate.
  for(const id of [60,88]){
    const t=layout.zones.get(id).cells.find(t=>t.i===(id===60?43:17)&&t.j===(id===60?67:48))
    arcade(front(put,t.x,t.h,t.z-3.8),'passage',39)
  }
  for(const w of layout.walls)if(w.port)
    arcade(front(put,w.x,w.h,w.z,w.angle+PI),'sluice',51)
  for(const w of layout.arches)if(!w.bridge&&!w.stair&&!w.gate&&!w.span){
    for(const s of sides){
      const t=s<0?w.cell:w.other
      if(!t||framed.has(t))continue
      arcade(front(put,w.x,t.h,w.z,w.angle+(s<0?PI:0)),t.open?'quay':'door',t.open?38:25,coldRooms.has(t.id)?0xbbd6ff:0xffffff)
    }
  }

  // The bridge has no north or south walls. Small stores sit either side
  // of its two real gantries, outside the through route.
  for(const t of layout.zones.get(6).cells)if(t.j===72||t.j===85){
    const north=t.j===85,dir=north?1:-1
    const p=front(put,t.x,t.h,t.z,north?0:PI)
    const row=walls[6][north?0:2]
    arcade(p,'span',43)
    arcade(front(put,t.x,t.h,t.z,north?PI:0),'span',43)
    for(const s of sides){
      const key=row[s+1]
      draw(p,key,s*2.786,.297,.421,24,0xffffff)
      const block=layout.block(t.x+s*dir*2.786,t.z+dir*1.024,.748,.81,2.051)
      block.layer=t.h
      block.fitting=key
    }
  }
  // On the longer runs use the stock from the two wings of that wall.
  // Keep door jambs and the first step on either side of a control bare.
  const {devices}=layout.vintage,busy=new Set(installed.keys())
  function service(w,t){
    if(w.open||w.stair||t.mirror||t.rear)return
    const {id,i,j,h}=t,{x,z}=w,cold=coldRooms.has(id)
    const yaw=w.angle+(w.cell===t?PI:0)
    const p=front(put,x,h,z,yaw)
    const tint=cold?0xbbd6ff:0xffffff
    arcade(p,'rib',Math.max(33,Math.min(63,Math.hypot(x-t.zone.x,z-t.zone.z)+5)),tint)
    if(t.open){
      // Dress the masonry on the bank without roofing over the well
      // or placing a cabinet across the narrow path beside the rail.
      arcade(p,(i+j)%2?'sign':'vent',36,tint)
      return
    }
    if(busy.has(t)||t===t.zone.center||t.sides.some(e=>e.door||e.port||e.stair))return
    if(devices.some(g=>g.trigger.id===id&&Math.hypot(g.trigger.x-t.x,g.trigger.z-t.z)<8))return
    const sign=w.cell===t?-1:1,dx=sign*w.nx,dz=sign*w.nz
    const dir=dx?(dx>0?3:1):(dz>0?0:2)
    const n=Math.abs((dx?j:i)+id*3+dir)
    if(!walls[id]||!id||n%3===1||id===91&&n%3)return
    const role=walls[id][dir][n%3]
    const supply=role==='own'||role==='leftSettle'||role==='rightSettle'?['trio','crates','ledger'][n%3]:
      role==='cellar'||role==='bottles'?'flasks':role==='racks'?'trio':role
    const item=contents({id},supply,cold)
    const mesh=kit.make(item,stock[item])
    if(!mesh.boundingBox)mesh.computeBoundingBox()
    kit.draw(p,mesh,0,0,.147,.78,.737,.671,32,tint)
    arcade(p,n%2?'sign':'vent',32,tint)
    lanterns.push(V(x+dx*1.243,h+3.701,z+dz*1.243))
    busy.add(t)
    const block=layout.block(x+dx*.846,z+dz*.846,dx?.55:1.986,dx?1.986:.55,.737*mesh.boundingBox.max.y)
    block.layer=h
    block.stock=item
    return true
  }
  return (w,t)=>{
    const bay=installed.get(t)
    if(bay?.w!==w)return service(w,t)
    bay.draw()
    return true
  }
}
