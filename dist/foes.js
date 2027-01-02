import * as T from './vendor/three.js'
import {gardenVine} from './garden-vine.js'
import {V,PI,tau,sin,cos,max,min,abs,lerp,fade,grid,join,tube,rings,ellipsoid,random,vertexNormals,Spline} from './geometry.js'
import {filigree} from './hizuki-gold.js'
import {scarletHair} from './hizuki-hair.js'
import {scarletHead} from './hizuki.js'
import {sculptHead} from './face.js'
import {dressHair} from './hair.js'
import {fingers} from './yinling.js'
import {castellans} from './rules/castellans.js'
import {regalia} from './regalia.js'
import {vestments} from './vestments.js'
import {fanDance,foxFur,foldingFan} from './fox.js'
import {vesperlich} from './vesperlich.js'
import {moonbreaker} from './moonbreaker.js'
import {rimepyre} from './rimepyre.js'
import {tidemaw} from './tidemaw.js'
import {bellwarden} from './bellwarden.js'
import {makotoDuel} from './makoto-duel.js'
import {foxMotion} from './fox-motion.js'
import {textiles} from './atelier.js'
import {wardrobe} from './wardrobe.js'
import {afterBreak} from './afterbreak.js'
import {footwork} from './footwork.js'
import {briarWitch} from './briar.js'
import {armor,hipPlate} from './armor.js'
import {characterAssets} from './character-assets.js'
import {characterModel,modelTier,watchModelQuality} from './character-model.js'
import {landingFor,knockdown} from './knockdown.js'

const sides=[-1,1],clothRotation=new T.Quaternion()
// Reuse an articulated silhouette for a related character. Hair, ornaments,
// garments and the stage choreography remain specific to her portrait.
const shapes={
  keeper:'bone',kestrel:'harpy',tabby:'tiger',garnet:'oni',telson:'scorpion',bridle:'kelpie',lapis:'beetle',aegis:'gorgon',rook:'raven',
  damask:'fencer',amnesty:'gorgon',chorister:'raven',vesper:'ash',chime:'volt',automata:'horologe',reliquary:'bishop',lunette:'moth',
  parchment:'dancer',herbarium:'rose',origami:'shrine',kaolin:'china',mycelia:'spore',cinder:'ash',folio:'weaver',palimpsest:'oracle',
  kagura:'fox',stella:'dancer',claret:'fencer',sirocco:'sand',nocturne:'dream',sakura:'cat',seamstress:'shears',brimstone:'butterfly',
  nerissa:'tide',hoarfrost:'glaive',prism:'fencer',sluice:'knight',calyx:'bone',ruby:'fencer',rime:'wolf',tempest:'volt',
  myrtle:'rose',hyacinth:'dream',amber:'bee',viper:'gorgon',basilisk:'python',nymphaea:'lotus',forsythia:'seal',laurel:'dancer',
  pendulum:'bishop',minuet:'maid',escapement:'knight',foundry:'oni',pincer:'mantis',solstice:'shrine',auger:'imp',midnight:'rider',
  bison:'axe',breaker:'coral',umbra:'ash',wyrm:'drake',solar:'knight',regent:'tiger',edict:'seal',horizon:'oracle'
}
// Aura, outer robe, lining and hair match the ten corridor portraits.
const courtColors={
  ember: [0xff6c12,0x772b1c,0x2e101c,0xd45523],
  thread:[0xd64d79,0x8e1537,0x321522,0xeadfee],
  tide:  [0x48d7ff,0x18458e,0x1e2f60,0x2d5787],
  frost: [0xb3e9ff,0xe8f1ff,0x4762ac,0xd3dbfb],
  raven: [0x6899ff,0x1a2040,0x821329,0x17152c],
  moth:  [0xf3abfb,0xe5cef8,0xb18ac9,0xe4c1f3],
  bull:  [0xffad33,0x755438,0x2a1c21,0x5b3524],
  gear:  [0x2bedff,0x79162c,0x291322,0x9b1c37],
  grove: [0x63ff76,0x638d28,0x0d3d29,0xa3cf56],
  drake: [0xb04bff,0x653298,0x20132e,0x592488]
}
// A tapered tube following an arbitrary spine. Transport its cross section so the UV seam stays on the back.
function sweep(points,n=10,steps=points.length*4,depth=1,repeat=1){
  const spline=new Spline(points.map(([x,y,z])=>V(x,y,z)))
  const frames=spline.computeFrenetFrames(steps,false)
  const rows=Array.from({length:steps+1},(_,i)=>spline.getPointAt(i/steps))
  const stops=spline.getLengths(points.length-1)
  let k=1
  return grid(n,steps,(u,v)=>{
    const q=v*stops.at(-1)
    while(k<points.length-1&&stops[k]<q)k++
    const t=(q-stops[k-1])/(stops[k]-stops[k-1])
    const r=lerp(points[k-1][3],points[k][3],t)
    const j=Math.round(v*steps)
    const p=rows[j].clone().addScaledVector(frames.normals[j],-r*cos(tau*u)).addScaledVector(frames.binormals[j],r*depth*sin(tau*u))
    return [...p.toArray(),u,v*repeat]
  },true)
}
// In the boss room a hidden field view and a duel can coexist. Generate
// just one set of replacement surfaces, then keep each view's live pose.
const views=new Set()
let worker,unwatch
function followScarlet(meshes,full,fit){
  const view={meshes,full,fit}
  if(!views.size)unwatch=watchModelQuality(resizeScarlet)
  views.add(view)
  return ()=>{
    views.delete(view)
    if(views.size)return
    unwatch()
    worker?.terminate();worker=null
  }
}
function resizeScarlet(){
  worker?.terminate();worker=null
  const full=modelTier!=='lite'
  if([...views].every(view=>view.full===full))return
  function install(groups){
    for(const view of views){
      if(view.full===full)continue
      const {meshes}=view
      if(groups.length!==meshes.length||groups.some(({name,attributes},i)=>
        name!==meshes[i].material.name||!!attributes.skinIndex!==!!meshes[i].isSkinnedMesh))
        throw Error('Mismatched Scarlet Moon groups')
      for(const [i,{index,attributes}] of groups.entries()){
        const m=meshes[i]
        // Fixed topology includes the knee rings driven by footwork.
        if(m.geometry.attributes.position.count===attributes.position.count)continue
        const next=new T.BufferGeometry()
        if(index)next.setIndex(new T.BufferAttribute(index.array,1))
        for(const [key,a] of Object.entries(attributes)){
          // The train settles against the floor independently in each view.
          const copy=key==='position'&&m.parent.name.endsWith('train')
          next.setAttribute(key,new T.BufferAttribute(copy?a.array.slice():a.array,a.itemSize,a.normalized))
        }
        m.geometry.dispose()
        m.geometry=next
        if(m.isSkinnedMesh)m.boundingSphere=null
      }
      view.fit()
      view.full=full
    }
  }
  const local=()=>install(scarletSurfaces(full))
  if(typeof Worker==='undefined')return local()
  try{worker=new Worker(new URL('./hizuki-worker.js',import.meta.url),{type:'module'})}
  catch{return local()}
  const task=worker
  task.onmessage=e=>{
    if(task!==worker)return
    worker=null
    install(e.data)
  }
  task.onerror=()=>{
    if(task!==worker)return
    task.terminate();worker=null
    local()
  }
  task.postMessage(full)
}
export function scarletSurfaces(full){
  const placeholder=new T.Texture()
  return assemble('lord_0',new Proxy({},{get:()=>placeholder}),full,true)
}

// One live exploration owner per scene and audited room boss; no cross-map pool.
const fieldRiders=new WeakMap(),fieldBishops=new WeakMap()

function riderAttribute(a){
  return a?.isBufferAttribute&&!a.isInstancedBufferAttribute&&ArrayBuffer.isView(a.array)&&
    a.array.buffer instanceof ArrayBuffer&&a.array.byteOffset===0&&a.array.byteLength===a.array.buffer.byteLength
}
function sameRiderLayout(a,b){
  return a.array.constructor===b.array.constructor&&a.count===b.count&&a.itemSize===b.itemSize&&
    a.normalized===b.normalized&&a.gpuType===b.gpuType
}
function staticSlot(a,uv){
  return a.version===0&&a.usage===T.StaticDrawUsage&&!a.normalized&&
    (uv?a.itemSize===2&&a.array instanceof Float32Array:a.itemSize===1&&(a.array instanceof Uint16Array||a.array instanceof Uint32Array))
}
// Compare bits, including signed zero in UVs. Uint16 indices may have a final half-word.
function identical(a,b){
  const n=Math.floor(a.byteLength/4),x=new Uint32Array(a.buffer,0,n),y=new Uint32Array(b.buffer,0,n)
  for(let i=0;i<n;i++)if(x[i]!==y[i])return false
  return !(a.byteLength%4)||a[a.length-1]===b[b.length-1]
}

function pairFallbackArrays(field,battle){
  if(field.length!==battle.length)return
  const edits=[],seen=new Set()
  for(let i=0;i<field.length;i++){
    const left=field[i],right=battle[i],a=left.geometry,b=right.geometry
    // An unaudited skin/morph, grouped mesh or changed attribute layout opts the entire pair out.
    if(left.type!=='Mesh'||right.type!=='Mesh'||a===b||a.type!==b.type||a.groups.length||b.groups.length||
      a.drawRange.start!==b.drawRange.start||a.drawRange.count!==b.drawRange.count||
      Object.keys(a.morphAttributes).length||Object.keys(b.morphAttributes).length||!!a.index!==!!b.index)return
    const keys=Object.keys(a.attributes)
    if(keys.length!==Object.keys(b.attributes).length||Object.hasOwn(a.attributes,'index')||!a.attributes.position||!a.attributes.uv)return
    for(const key of a.index?[...keys,'index']:keys){
      const index=key==='index',uv=key==='uv',p=index?a.index:a.attributes[key],q=index?b.index:b.attributes[key]
      if(!riderAttribute(p)||!riderAttribute(q)||!sameRiderLayout(p,q))return
      // Fail closed for overlapping views or any buffer also used by a mutable
      // attribute in either model. Posed positions and normals are never shared.
      const x=p.array.buffer,y=q.array.buffer
      if(x===y||seen.has(x)||seen.has(y))return
      seen.add(x);seen.add(y)
      if(!index&&!uv)continue
      if(!staticSlot(p,uv)||!staticSlot(q,uv)||!identical(p.array,q.array))return
      edits.push([q,p.array])
    }
  }
  // Validate every mesh before installing anything; the GLB is not in these builder lists.
  for(const [attr,array] of edits)attr.array=array
}

function linkRoomFallback(id,{scene,trip,role},tex,full,meshes){
  const area=trip?.map?.area?.id
  const owners=id==='lord_1'&&area===1?fieldRiders:id==='lord_2'&&area===2?fieldBishops:null
  if(!owners||!scene?.isScene||trip.current?.()?.id!==44)return
  if(role==='field'){
    const record={trip,map:trip.map,tex,full,meshes}
    owners.set(scene,record)
    return ()=>{if(owners.get(scene)===record)owners.delete(scene)}
  }
  const field=owners.get(scene)
  if(role==='battle'&&field?.trip===trip&&field.map===trip.map&&field.tex===tex&&field.full===full)pairFallbackArrays(field.meshes,meshes)
}

// The room-45 field actor stays mounted during its duel. Only join()'s fresh,
// deep-copied, unskinned multi-part batches may be leased: a singleton can
// still be animated via its producer's reference (notably the two knee folds).
const field45Batches=new WeakMap()
function equalBatch(a,b){
  if(a.type!=='BufferGeometry'||b.type!==a.type||a.groups.length||b.groups.length||
    a.drawRange.start!==b.drawRange.start||a.drawRange.count!==b.drawRange.count||
    Object.keys(a.morphAttributes).length||Object.keys(b.morphAttributes).length)return false
  const keys=Object.keys(a.attributes)
  if(keys.length!==Object.keys(b.attributes).length||!a.index||!b.index)return false
  return [null,...keys].every(key=>{
    const p=key===null?a.index:a.attributes[key],q=key===null?b.index:b.attributes[key]
    return riderAttribute(p)&&riderAttribute(q)&&sameRiderLayout(p,q)&&
      p.usage===T.StaticDrawUsage&&q.usage===p.usage&&p.version===0&&q.version===0&&
      (p.array instanceof Float32Array||p.array instanceof Uint16Array||p.array instanceof Uint32Array)&&
      identical(p.array,q.array)
  })
}
function room45Batches({scene,trip,role},tex,full){
  if(!scene||trip?.map?.area?.id!==1||trip.current?.()?.id!==45)return
  const field=role==='field'
  const record=field?{trip,map:trip.map,tex,full,slots:new Map()}:field45Batches.get(scene)
  if(field)field45Batches.set(scene,record)
  else if(role!=='battle'||!record||record.trip!==trip||record.map!==trip.map||record.tex!==tex||record.full!==full)return
  const held=new Map()
  return {
    take(slot,geometry){
      let lease
      if(field)record.slots.set(slot,lease={geometry,owners:0})
      else{
        lease=record.slots.get(slot)
        if(!lease||!equalBatch(lease.geometry,geometry))return geometry
        // The fresh join has not been mounted, uploaded or exposed to an animation.
      }
      lease.owners++
      held.set(lease.geometry,lease)
      return lease.geometry
    },
    release(meshes){
      if(field){
        if(field45Batches.get(scene)===record)field45Batches.delete(scene)
        record.slots.clear()
      }
      for(const {geometry} of meshes){
        const lease=held.get(geometry)
        if(!lease||--lease.owners===0)geometry.dispose()
      }
      held.clear()
    }
  }
}

export function createFoe(id,tex,readModel,usage){
  // Standalone portraits start at full detail. The game binds the player's
  // setting before it creates the first encounter.
  const roomSource=usage&&typeof usage==='object'?usage:undefined
  const batch=id==='mob_0_0'&&roomSource?.cobraBatch
  if(!batch)return assemble(id,tex,modelTier!=='lite',false,readModel,roomSource?undefined:usage,roomSource)
  // Build privately before publishing a template or taking ownership. A mesh
  // attachment (even an event thrown after add) must not leave a phantom owner.
  const build={borrowed:!!batch.rows.length,materials:new Set(),joined:new Set(),lights:[]}
  try{
    const a=assemble(id,tex,modelTier!=='lite',false,readModel,undefined,roomSource,build)
    if(!build.borrowed)batch.rows=build.rows
    batch.owners++
    return a
  }catch(error){
    // None of this actor's borrowed shapes belong to the rollback.
    if(!build.borrowed){
      for(const set of build.batches?.values()||[])for(const geos of set.values())
        for(const g of geos)build.joined.add(g)
      for(const g of build.joined)g.dispose()
    }
    for(const mat of build.materials)mat.dispose()
    for(const light of build.lights)light.dispose()
    const nodes=[]
    build.root?.traverse(node=>nodes.push(node))
    for(const node of nodes.reverse())node.removeFromParent()
    throw error
  }finally{
    // The live actor closes over assemble; do not retain the construction staging.
    build.batches?.clear()
    build.joined.clear();build.materials.clear();build.lights.length=0
    build.root=build.batches=build.rows=null
  }
}
function assemble(id,tex,full,remesh,readModel,usage,roomSource,cobraBuild){
  const guest=usage==='guest'&&id==='lord_6'
  let fallback
  const scarlet=id==='lord_0'
  const pulse={value:0},ash={value:0},temper={value:0}
  if(id==='raid_vesperlich')return vesperlich(new T.Group(),readModel,battleMaterial,pulse,ash,temper,roomSource?.scene)
  if(id==='raid_tidemaw')return tidemaw(new T.Group(),readModel,battleMaterial,pulse,ash,temper,roomSource)
  if(id==='raid_bellwarden')return bellwarden(readModel,battleMaterial,pulse,ash,temper)
  // Scarlet Moon still owns her summon, art tour and the side hall.
  if(scarlet&&roomSource)return moonbreaker(new T.Group(),roomSource,readModel,battleMaterial,pulse,ash,temper)
  if(id==='raid_rimepyre')return rimepyre(new T.Group(),readModel,battleMaterial,pulse,ash,temper)
  if(id==='secret_8_3')return makotoDuel(new T.Group(),readModel,battleMaterial,pulse,ash,temper)
  for(const key of ['hide','wing','brocade','pearl']){
    // The lazy wing sheet is unused by Ember and Scarlet Moon.
    if(key==='wing'&&(id==='court_ember'||scarlet))continue
    const map=tex[key]
    if(map.wrapT===T.RepeatWrapping&&map.wrapS===T.RepeatWrapping)continue
    map.wrapS=map.wrapT=T.RepeatWrapping;map.needsUpdate=true
  }
  const root=new T.Group(), animations=[], batches=new Map(),rand=random(912)
  if(cobraBuild){cobraBuild.root=root;cobraBuild.batches=batches}
  const sharedSheetIndices=new WeakSet()
  const keeper=id==='secret_9_0'
  const trial=!keeper&&id.startsWith('secret_')?+id.at(-1):-1
  const design=keeper?{key:'keeper',slot:1,zone:9,colors:[0xff365b,0xa31235,0x310f27,0xffdaac]}:
    castellans[trial<0?id:'secret_'+id.split('_')[1]+'_0']
  const aspect=design?.key||(id.startsWith('court_')?id.slice(6):''),look=design?.colors||courtColors[aspect]
  const traits=design?.motifs||[]
  const has=key=>traits.includes(key)
  const is=(...keys)=>keys.includes(aspect)||keys.includes(shapes[aspect])
  const peony=id==='secret_0_3',fox=scarlet||peony
  const secret=!peony&&id.startsWith('secret_0_'),lord=fox||secret||!!look
  const doll=id==='corridor_cc003',witch=id==='corridor_cc005',elf=id==='corridor_cc010',song=id==='corridor_ch3007'
  const crow=id==='mob_0_1',gargoyle=id==='mob_0_2',wolf=id==='corridor_cc009',moth=id==='corridor_cc007'
  const snake=id==='mob_0_0',spider=id==='corridor_cc004'
  const energy=design&&trial>=0?[0xff6982,0x36ebef,0xb486ff][trial]:look?look[0]:peony?0xff3989:fox?0xff3846:secret?[0xff1355,0x32e4ff,0xb079fe][+id.at(-1)]:snake?0xff870e:witch?0x2fe6bb:elf?0x8ee257:spider?0xff2931:0xb691ff
  const ownMaterial=mat=>{cobraBuild?.materials.add(mat);return mat}
  const material=(color,map=null,metalness=.08,roughness=.58,emissive=0)=>ownMaterial(new T.MeshStandardMaterial({
    color,map,metalness,roughness,emissive,side:T.DoubleSide
  }))
  const gold=material(0xf7bc65,null,.69,.29,0x281303), darkGold=material(0xa1704c,tex.carving,.51,.38)
  const ivory=material(0xffe4c3), ink=material(0x10091b),blood=material(0x620a23)
  const black=material(0x302033,null,.39,.24), scales=material(0xf7dffe,tex.hide,.17,.49)
  const iris=material(energy,null,.31,.18,energy)
  const light=ownMaterial(new T.MeshBasicMaterial({color:energy,side:T.DoubleSide}))
  light.color.multiplyScalar(2.9)
  const core=ownMaterial(new T.MeshBasicMaterial({color:new T.Color(4.1,2.47,1.02),side:T.DoubleSide}))
  const plumage=scarlet?null:material(has('wings')?(is('rook','chorister')?0x26152d:is('wyrm','auger')?0xc32639:is('brimstone','automata')?0xf4a339:is('amber','lunette')?0xfffaff:look[1]):design?(is('imp')?0xff2535:is('butterfly','horologe')?0xffbc28:is('beetle')?0x447bef:0xfff4ed):aspect==='raven'?0x253956:aspect==='moth'?0xffecfa:aspect==='drake'?0xa04bcc:0xc7aeed,look&&aspect!=='raven'?tex.pearl:tex.wing,.22,.48,aspect==='raven'?0x071429:0), stone=material(0x897d92,tex.wall,.12,.77)
  if(trial>0&&design&&has('wings')){
    plumage.color.set(trial===1?0x5897bd:0x58345d)
    if(aspect==='rook')plumage.color.multiplyScalar(.32)
  }
  if(aspect==='kestrel')plumage.color.set(0x951537)
  function joint(parent,x=0,y=0,z=0){
    const j=new T.Group();parent.add(j);j.position.set(x,y,z);return j
  }
  const torso=joint(root)
  function add(group,m,g){
    if(!batches.has(group))batches.set(group,new Map())
    const list=batches.get(group)
    if(!list.has(m))list.set(m,[])
    list.get(m).push(g)
  }
  const ball=(group,m,x,y,z,w,h=w,d=w,n=18)=>add(group,m,ellipsoid(x,y,z,w,h,d,n))
  const rod=(group,m,r,...p)=>add(group,m,tube(p,r,7))
  const horn=(group,m,...p)=>add(group,m,sweep(p))
  const loop=(group,m,x,y,z,r,w=.008,rx=0,ry=0)=>add(group,m,new T.TorusGeometry(r,w,6,40).rotateX(rx).rotateY(ry).translate(x,y,z))
  const gem=(group,m,x,y,z,r,h=1)=>add(group,m,new T.OctahedronGeometry(r).scale(1,h,.77).translate(x,y,z))
  function trail(group,m,fn,r=.006,n=30){
    if(!scarlet)return add(group,m,tube(Array.from({length:n+1},(_,i)=>fn(i/n)),r,6,n))
    const k=n===216?(full?72:36):max(4,Math.round(n*(full?.337:.199)))
    add(group,m,filigree(fn,r,k,full&&r>.002?4:3))
  }
  const beads=(group,m,fn,r=.005,n=24)=>{for(let i=0;i<=n;i++)ball(group,m,...fn(i/n),r,r,r,8)}
  const lordScale=id.startsWith('lord_')?3.5:peony?2.92:keeper?2.56:0
  let height=1.53,shade=.52,lift=0,hand,style,face,bindArms,conformSkirt,stancePose,rosePose,downPose,fracture,post,drapePose,motion
  function lanternOrnaments(o){
    ball(o,light,0,0,0,.64,.83,.64)
    ball(o,core,0,0,.23,.43,.55,.49)
    for(let i=0;i<8;i++){
      const a=i*tau/8
      trail(o,gold,t=>[cos(a+t*.9)*sin(t*PI)*.85,2*t-1,sin(a+t*.9)*sin(t*PI)*.85],.053,14)
    }
    for(const v of [-1,1]){
      loop(o,gold,0,v*.56,0,.681,.051,PI/2)
      gem(o,gold,0,v*.976,0,.273,1.53)
    }
    gem(o,iris,0,-1.42,0,.126,1.88)
  }
  function lantern(parent,x,y,z,r,draw=true){
    const o=joint(parent,x,y,z)
    o.scale.setScalar(r)
    if(draw)lanternOrnaments(o)
    const l=new T.PointLight(energy,r*2.18,r*5.4,1.79)
    cobraBuild?.lights.push(l)
    o.add(l)
    animations.push((t,p,a)=>{o.rotation.y=t*.4;o.rotation.z=.14*sin(t*3.72)+.27*a;l.intensity=r*(1.9+.36*sin(t*8.4)+a*3)})
    return o
  }
  const cobraBatch=cobraBuild?roomSource.cobraBatch:null
  let cobraSlots
  function cobra(){
    height=1.65;shade=.74
    const chest=joint(torso,0,.391,-.13)
    const throat=material(0x81525d,tex.hide,.33,.46,0x26121a)
    const hood=material(0x881940,tex.hide,.2,.56,0x16000c)
    const lamp=lantern(chest,0,.422,.388,.098,false)
    const head=joint(chest,0,1.162,.209),jaw=joint(head,0,-.064,.037)
    const brow=material(0xffc789,tex.hide,.45,.33)
    const eyes=sides.map(s=>{
      const eye=joint(head,s*.134,.016,.213)
      eye.rotation.set(0,s*.77,s*.36,'YXZ')
      return eye
    })
    animations.push((t,p,a,h,d)=>{
      chest.rotation.set(.028*sin(2*t)-.49*p+.82*a-.27*h+1.42*d,.091*sin(t*1.3),.088*sin(1.71*t)+.38*d+.21*h)
      head.rotation.set(.096+.065*sin(3*t)+.25*p-.46*a+.36*d,.08*sin(t*2),.056*cos(t*2.3))
      jaw.rotation.x=.195+.081*sin(t*4)+.57*p+.44*a+.22*h
    })
    if(cobraBatch){
      const parts=[root,chest,lamp,head,jaw,...eyes]
      const mats=[scales,throat,hood,darkGold,gold,light,core,iris,blood,ink,brow,ivory]
      if(cobraBuild.borrowed){
        // These are immutable joined buffers, not another actor's joints, lights or materials.
        for(const [p,m,g] of cobraBatch.rows)add(parts[p],mats[m],g)
        return
      }
      cobraSlots={parts,mats}
    }
    const path=[]
    for(let i=0;i<=40;i++){
      const v=i/40,a=v*3.8*PI+.48,r=.88-v*.56
      path.push([cos(a)*r,.031+.149*fade(v,0,.21)+.082*v+.03*sin(a),sin(a)*r-.12,.014+.156*fade(v,0,.31)])
    }
    path.push([-.08,.35,-.09,.176],[.012,.52,-.172,.174])
    add(root,scales,sweep(path,28,170,1,7))
    const coils=Array.from({length:29},(_,i)=>{
      const a=i*PI/14,span=.486-.229*i/28
      return [span*sin(a),.235+.166*i/28,span*cos(a)-.207,.153]
    })
    add(root,scales,sweep(coils,24,89,1,3))
    const bone=[[0,.158,.172,0],[.26,.161,.153,.09],[.47,.143,.168,.167],[.74,.178,.162,.127],
      [.941,.221,.19,.088],[1.14,.197,.144,.153],[1.241,.137,.127,.235]]
    add(chest,scales,rings(bone,36,45,(a,y,w,d,z)=>[w*sin(a),y,z+d*cos(a),a/tau+.5,y*1.7]))
    add(chest,throat,grid(26,57,(u,v)=>{
      const a=(u-.5)*1.73,y=.06+1.1*v,z=.082+.081*sin(5.12*y-.842)+.13*fade(y,.82,1.21)
      return [.181*sin(a),y,z+(.176+.004*sin(y*94))*cos(a)]
    }))
    for(let i=0;i<15;i++){
      const y=.26+.053*i,z=.084+.081*sin(5.12*y-.842)+.13*fade(y,.82,1.21)
      trail(chest,darkGold,t=>[.184*sin((t-.5)*1.63),y+.02*abs(t-.5),z+.177*cos((t-.5)*1.63)],.0051,14)
    }
    for(const s of sides){
      function fin(u,v,back=0){
        const span=sin(PI*v)**.64
        return [s*(.108+.427*span*u*(.54+.74*v)),.492+.735*v+.046*span*u,
          .114-.193*span*u+.082*span*sin(u*PI)+.013*sin(v*31)*u+back]
      }
      for(const b of [0,-.039])add(chest,b?scales:hood,grid(27,40,(u,v)=>[...fin(u,v,b),u,v],false,s<0))
      for(let i=0;i<7;i++){
        const v=.16+i*.114
        trail(chest,darkGold,t=>fin(t,v+.076*t,.013),.0081)
        const p=fin(.971,v+.066)
        horn(chest,gold,[p[0]*.91,p[1]-.044,p[2],.023],[p[0],p[1],p[2],.02],[p[0]+s*.052,p[1]-.051,p[2]-.048,.0001])
      }
      trail(chest,gold,t=>fin(1,t),.016)
      trail(chest,gold,t=>fin(.926,t),.005)
      trail(chest,scales,t=>fin(.83,t,.008),.029)
      const chain=t=>[s*.196*t,.523+.23*t**1.82,.371-.134*t*t]
      beads(chest,gold,chain,.011,21)
      trail(chest,gold,chain,.0048)
    }
    lanternOrnaments(lamp)
    add(head,scales,rings([[-.081,.066,.054,.202],[-.062,.135,.189,.139],[-.032,.162,.233,.105],[.045,.178,.216,.066],
      [.091,.161,.163,.022],[.143,.088,.124,.003],[.154,.012,.01,.001]],40,32))
    ball(head,blood,0,-.062,.167,.133,.024,.17)
    ball(jaw,scales,0,-.021,.116,.134,.047,.183)
    ball(jaw,blood,0,.009,.126,.123,.024,.168)
    for(const [i,s] of sides.entries()){
      const eye=eyes[i]
      ball(eye,ink,0,0,0,.078,.045,.017)
      ball(eye,light,0,0,.01,.054,.025,.015)
      ball(eye,ink,0,0,.023,.006,.022,.004)
      ball(eye,core,-.018,.009,.026,.006)
      horn(head,brow,[s*.054,.015,.299,.014],[s*.155,.067,.194,.034],[s*.207,.095,.048,.048],[s*.284,.18,-.172,.001])
      rod(head,gold,.009,[s*.048,-.066,.31],[s*.132,-.05,.249],[s*.176,-.034,.117],[s*.211,.028,-.017])
      rod(jaw,darkGold,.009,[0,-.029,.296],[s*.101,-.028,.222],[s*.136,-.011,.104])
      horn(head,ivory,[s*.081,-.051,.27,.02],[s*.083,-.109,.267,.015],[s*.074,-.163,.238,.0003])
      for(let j=0;j<4;j++)horn(jaw,ivory,[s*.11,.007,.23-.039*j,.009],[s*.106,.04,.216-.039*j,.0002])
      horn(jaw,blood,[0,.01,.239,.013],[0,.003,.377,.009],[s*.032,.025,.431,.0004])
      horn(head,gold,[s*.038,.062,.248,.006],[s*.104,.129,.077,.017],[s*.141,.161,-.076,.012],[s*.168,.23,-.179,.0001])
    }
    gem(head,gold,0,.081,.217,.058,1.1);gem(head,light,0,.104,.235,.039,1.22)
  }

  function lady(){
    const outfit=wardrobe(secret?'briar':fox?'moonfox':doll?'china':witch?'bishop':elf?'kestrel':song?'bone':aspect,trial)
    const landing=lord&&landingFor(outfit.key,trial)
    const lower=outfit.boots?torso:joint(torso)
    height=lord?1.91:1.76
    const cloth=material(outfit.outer??(look?look[1]:secret?0x251324:fox?0xf2c2b9:witch?0x33898c:elf?0x7fb76e:song?0xe5dbff:0x977ec3),
      look&&!['thread','ember'].includes(aspect)?tex.pearl:lord?tex.brocade:elf?tex.carving:tex.wing,.12,.56)
    const velvet=material(outfit.inside??(look?look[2]:secret?0x590421:fox?0x930819:elf?0x183932:witch?0x073044:0x312034),null,.12,.64)
    const satin=material(outfit.color??(look?look[3]:secret?0xc90b32:peony?0x992633:fox?0x813025:elf?0x4d3021:doll?0x201624:0x201631),tex.pearl,.14,.39)
    const idSeed=Array.from(trial>0?id:aspect||id).reduce((v,c)=>Math.imul(v,31)+c.charCodeAt(0)|0,47)>>>0
    const materials=textiles({tex,look:outfit,material,cloth,velvet,gold,ivory,black})
    const {skin}=materials
    if(is('coral'))materials.roseScale=materials.scales(is('breaker')?0x2c657b:0xdc5e72)
    if(is('drake','gorgon','tempest'))materials.roseScale=materials.scales(cloth.color)
    if(secret&&trial>0){
      const mirror=trial===1
      materials.crimson.color.set(mirror?0xb5dff2:0x922882)
      materials.crimson.emissive.set(mirror?0x0e242c:0x210418)
      materials.wine.color.set(mirror?0x214659:0x3a1238)
    }
    const bone=song||aspect==='frost'?ivory:gold,flower=look?cloth:lord?blood:velvet
    const breast=joint(torso,0,1.02,0)
    const neck=joint(breast,0,.521,0)
    const irisTone=is('dancer','maid','aegis','gorgon','python','kelpie','basilisk','oni')?0xd7821b:
      is('fox','hyacinth','laurel')?0xc42645:is('frost','shrine','lotus')?0x754599:energy
    const eyes={value:V(),iris:fox?null:new T.Color(irisTone),slit:is('cat','tiger','python','gorgon','mantis')},expression={value:V()}
    neck.scale.setScalar(outfit.build==='slim'?.01148:outfit.build==='tall'?.01074:.01108)
    const head=joint(neck,0,-156,.02)
    face=head
    head.name='face'
    if(scarlet)scarletHead({head,add,tex,eyes,expression,full,remesh})
    else sculptHead({tex,head,eyes,expression,tile:outfit.tile,add(g,m){
      if(lord){
        const p=g.attributes.position
        for(let i=0;i<p.count;i++){
          const x=p.getX(i),y=p.getY(i),cheek=fade(y,166,156)
          const jaw=fox?-.024:(idSeed%7-3)*.014,tilt=fox?.039:((idSeed>>>3)%5-2)*.021
          p.setXYZ(i,x*(1+jaw*cheek),y+(abs(x)-3)*tilt*fade(y,159,162)*fade(y,167,164),p.getZ(i))
        }
        vertexNormals(g)
      }else if(m.map)m.color.set(elf?0xffe0bd:0xdfd9fe)
      add(head,m,g)
    }})
    const hair=joint(head,0,161,-8),front=joint(head,0,166,1)
    const cut=outfit.hair
    const color=satin.color.clone(),accent=color.clone().lerp(new T.Color(energy),.36)
    if(scarlet)scarletHair({head,hair,front,add,full})
    else dressHair({tex,head,hair,front,sharedSheetIndices,rand:random(idSeed),court:{color,accent,hair:cut,part:fox?0:idSeed%2?1:-1,length:peony?46:secret?34:11+idSeed%28,fringe:outfit.fringe,wind:secret||fox||is('rose','dream','queen','garnet','hyacinth','claret','palimpsest','damask')},
      add(g,m,part){
        if(part!==head)g.translate(-part.position.x,-part.position.y,-part.position.z)
        add(part,m,g)
      }})
    const digits=material(skin.color,null,.04,.65)
    digits.vertexColors=true
    for(const s of sides){
      if(elf||is('tiger','wolf','cat','queen','imp','bishop','kelpie','coral')){
        const pointed=elf||is('queen','imp','bishop','coral')
        const ear=joint(head,s*6.13,pointed?163:173,-2)
        ear.rotation.z=-s*(pointed?1.3:.39)
        if(design)ear.scale.setScalar(is('wolf','cat')?.81:is('tiger')?.49:.61)
        add(ear,design?satin:skin,rings([[-2,2.83,2.93,0],[2.4,3.67,2.43,-.11],[7,1.83,1.52,-1.28],[12,.033,.026,-2]],24))
        add(ear,ivory,rings([[.2,1.36,.77,1.91],[2.3,2.23,.41,2.13],[6,1.12,.31,.78],[10,.016,.016,-.97]],18))
        for(let j=0;j<5;j++)horn(ear,skin,[j*.69-1.38,1.3,2.3,.49],[j*.81-1.46,3+rand()*1.61,2.94,.01])
      }
      if(!fox&&!secret&&(has('flowers')||!lord)){
        const px=s*9.88,py=168.73,pz=-3.72
        for(let m=0;m<7;m++)add(head,flower,ellipsoid(0,1,0,.77,1.67,.32,10).rotateZ(m*tau/7).rotateY(.71*s).translate(px,py,pz))
        ball(head,bone,px+s*.36,py,pz+.65,.63)
        for(let k=0;k<2;k++){
          const length=11+k*4
          beads(head,gold,t=>[s*(8.01+1.23*k+sin(t*2)),166-t*length,pz+t*1.8],.224,14)
          gem(head,iris,s*(8.91+1.23*k),166-length,pz+1.8,.63,2.47)
        }
      }
    }
    const tiara=fox||has('crown')||is('queen','bishop','tide','oracle','lotus','frost','knight','gear','horologe','seal','wolf')
    if(doll){
      for(let i=0;i<5;i++)horn(head,black,[-4+i*.47,162-i,5.03,.061],[-3.77+i*.45,161.67-i,5.74,.06],[-3.91+i*.51,161.36-i,6.43,.023])
    }
    const armed=is('ember','bull','gear','grove','drake','raven','tide','frost')
    const arms=[],fanSide=fox?-1:1
    for(const s of sides){
      const arm=joint(breast,s*(outfit.build==='strong'?.151:.14),.403,.004),elbow=joint(arm,secret?0:s*.027,-.293,0),palm=joint(elbow,0,-.24,0)
      const main=s===fanSide
      if(main)hand=palm
      arms.push({s,arm,elbow,palm})
      arm.name='shoulder '+s;elbow.name='elbow '+s;palm.name='wrist '+s
      if(scarlet)continue
      add(palm,skin,rings([[-.084,.008,.019,.008],[-.073,.016,.032,.005],[-.052,.019,.035,0],[-.027,.018,.029,0],[.008,.023,.026,0]],25,20))
      ball(palm,skin,0,-.003,0,.023,.028,.0248,19)
      const held=!(is('minuet','amnesty','mantis','nymphaea','prism','tempest','nerissa','lapis','hyacinth','laurel','auger','pendulum','wyrm')||aspect==='volt'||aspect==='ash'||is('maid')&&!main)&&(armed||main&&!is('thread','moth','dream','oracle','lotus','seal')||
        is('axe','glaive','scorpion','knight','rider','bone','dream','cat','maid','china','imp','kelpie','python','coral','rose','volt','horologe','oni','ash'))
      const palmDown=!main&&(s<0?landing?.right:landing?.left)==='floor'
      const handMesh=fingers(s,s*19.51,held&&!palmDown).translate(-s*19.51,-95.3,-2.94).scale(.01,.01,.01)
      if(!held&&!palmDown){
        const p=handMesh.attributes.position
        for(let i=0;i<4*19*25;i++){
          const finger=Math.floor(i/(19*25)),t=max(0,-p.getY(i)-.073)/.069
          const curl=t*t*(1-.26*abs(finger-1))
          p.setXYZ(i,p.getX(i)-s*.019*curl,p.getY(i)+.019*curl*t,p.getZ(i)+.004*t*(finger-1.5))
        }
        vertexNormals(handMesh)
      }
      if(palmDown){
        const p=handMesh.attributes.position
        for(let i=0;i<p.count;i++){
          const t=fade(-p.getY(i),.065,.151)
          p.setXYZ(i,p.getX(i)-.009*t,p.getY(i),p.getZ(i)*(1+.88*t))
        }
        vertexNormals(handMesh)
      }
      add(palm,digits,handMesh)
      loop(palm,gold,0,-.015,0,.027,.003,PI/2)
      gem(palm,iris,.019*s,-.048,0,.007,1.72)
      if(has('fan')&&main||has('fox')){
        arms.at(-1).fan=foldingFan({joint,add,trail,gem,ball,black,...materials},palm)
      }else if(elf&&main){
        const crescent=joint(palm,0,-.091,0)
        trail(crescent,gold,t=>[.012*sin(4*t*PI),-.46*sin(t*PI)*.44,.51*cos(t*PI)],.014)
        rod(crescent,iris,.002,[0,0,-.51],[0,-.06,0],[0,0,.51])
        for(const k of sides)horn(crescent,cloth,[0,-.15,k*.19,.042],[0,-.13,k*.38,.031],[0,-.15,k*.459,.001])
      }
      if(!fox&&!design&&!armed)animations.push((t,p,a,h,d)=>{
        arm.rotation.set(-.219-.181*+main+.08*sin(1.34*t+s)-.543*p-.891*a+.336*d-h*.35,-s*(.33+.35*+main-.394*p),s*(.341+.118*+main+.066*cos(t*1.78)+p*.78+a*.12-.175*d))
        elbow.rotation.set(-.854-.992*+main-.142*sin(t*2+s)+.82*a+.6*d,.39*s,-s*.21)
        if(look){
          arm.rotation.z+=s*(aspect==='thread'||aspect==='moth'?.59:aspect==='bull'||aspect==='drake'?.18:.35)*(1-a)
          elbow.rotation.x+=(aspect==='bull'||aspect==='drake'?.72:.18)*(1-a)
          if(aspect==='thread'){
            arm.rotation.set(-.27-.46*p-.79*a+.41*d,-s*.17,s*(.97+.13*sin(t*2+s)+.44*p-.66*a))
            elbow.rotation.set(-1.58-.13*cos(t*1.72+s)+.72*a,-s*.38,s*(.45+.16*p))
          }
        }
        palm.rotation.set(-.312+.137*cos(2*t+s)+.39*a,-s*.15,aspect==='thread'?s*.67:0)
      })
    }
    const tailoring={wings:[],scarlet,full,peony,expression,lower,landing,tex,tiara,head,breast,torso,neck,hair,front,eyes,arms,seed:idSeed,trial,look:outfit,material,add,ball,gem,horn,loop,trail,beads,joint,animations,cloth,velvet,gold,darkGold,black,ivory,iris,light,core,...materials}
    fracture=armor(tailoring)
    vestments(tailoring)
    bindArms=tailoring.bindArms
    if(landing&&!outfit.boots)for(const s of sides)hipPlate(tailoring,torso,s,false)
    stancePose=footwork(tailoring)
    conformSkirt=tailoring.conformSkirt
    if(secret||has('hat'))rosePose=briarWitch(tailoring)
    if(look){
      shade=.62
      if(has('wings')||is('moth','raven','drake','imp','butterfly','harpy','beetle','horologe'))wings(torso,1.28,tailoring)
      if(has('horns')||!traits.length&&is('ember','bull','drake','gear','imp','oni','dream'))for(const s of sides){
        const wide=is('bull','bison','foundry'),red=is('oni','sluice')&&!wide
        const x=wide?21:is('sluice','wyrm')?17:13,tip=is('garnet')?18:is('nocturne','hyacinth')?8:x-3
        horn(head,red?tailoring.crimson:wide?gold:black,[s*6,171,-1,2.44],[s*(x*.746),176,-3,1.86],[s*x,181,-5,1.23],[s*tip,wide?188:187,-6,.02])
        horn(head,wide?darkGold:gold,[s*7,171,1,.48],[s*(x*.746),176,-1,.376],[s*x,181,-3.7,.193],[s*tip,wide?188:187,-6,.02])
        for(let j=0;j<(red?3:1);j++){
          loop(head,gold,s*(x*.746+.51*j),176+j,-3-j*.37,1.93-.117*j,.168,PI/2)
        }
      }
      if(aspect==='ember'){
        const sun=joint(torso,0,1.41,-.34)
        loop(sun,gold,0,0,0,.544,.0057)
        loop(sun,velvet,0,0,0,.527,.0036)
        for(let i=0;i<17;i++){
          const a=i*tau/17,tip=(i%2?.097:.213)
          const flame=(u,v)=>{
            const b=a+.224*v+.046*sin(v*7)+.128*(u-.5)*sin(v*PI)**.632,r=.538+tip*v
            return [r*sin(b),r*cos(b),.063*sin(v*4+i),u,v]
          }
          add(sun,i%3?materials.crimson:iris,grid(8,23,flame))
          trail(sun,gold,t=>flame(.99,t),.0024,25)
          trail(sun,iris,t=>flame(.317,t*.688),.0032,19)
          gem(sun,gold,.544*sin(a),.544*cos(a),0,.014,1.71)
        }
        animations.push((t,p,a,h,d,move,beat,aim,low)=>{
          sun.rotation.z=t*.31+p*.41+a*1.18
          sun.scale.setScalar(1+.036*sin(t*3)+.14*p-.38*d-.116*low)
        })
      }
      if(aspect==='thread')for(const s of sides){
        const puppet=joint(torso,s*.58,1.86,-.096)
        for(const k of sides)rod(puppet,gold,.025,[-.249,0,k*.12],[.249,0,-k*.12])
        for(let j=-2;j<=2;j++){
          const x=j*.118,y=-.81-.15*cos(j*2.59),z=.102*sin(j*2)
          rod(puppet,iris,.0038,[x,0,z],[x-s*.149,y,z],[x*.69,-.26,-z])
          horn(puppet,ivory,[x-s*.149,y-.32,z,.001],[x-s*.149,y-.052,z,.024],[x-s*.149,y,z,.007])
          gem(puppet,blood,x-s*.149,y,z,.043)
        }
        animations.push((t,p,a,h,d,move,beat,aim,low)=>{puppet.position.y=1.83+.071*sin(t*2+s)+.16*p-.46*d+.198*low
          puppet.rotation.set(-.88*a,.29*sin(t+s),s*(.12+.12*cos(t*2)-p*.4+a*.28))})
      }
      if(is('tide')){
        const sea=materials.scales(design?cloth.color:0x427bc9)
        add(lower,sea,sweep([[0,1.08,0,.163],[0,.86,0,.198],[.1,.53,-.034,.152],[.072,.24,.011,.128],[-.26,.104,-.042,.1],[-.624,.169,-.195,.073],[-.819,.433,-.226,.046]],39,78,1,2.19))
        const fin=joint(lower,-.819,.433,-.226)
        for(const s of sides){
          const lobe=joint(fin)
          // A forked trailing edge with radiating veins. The fin folds
          // progressively from the narrow peduncle as she turns.
          const web=(u,v)=>{
            const edge=v*(1-.123*sin(PI*u)**.5+.038*sin(u*21))
            const width=.022+(u-.5)*(.43*sin(PI*edge*.94)**.6+.076*edge)
            const x=-.18*edge+s*(.301*edge**1.32+width-.046*sin(edge*PI))
            return [x,edge*(.599-.262*u-.12*s)+.097*sin(PI*edge),
              .111*sin(edge*4.87)+.064*(u-.5)+.016*cos(25*u)*v,u,1-v]
          }
          add(lobe,materials.silk,grid(49,42,web))
          for(let j=0;j<=8;j++)trail(lobe,j%4?sea:ivory,t=>web(j/8,t),j%4?.00187:.0037,27)
          for(const v of [.96,1])trail(lobe,v===1?materials.metal:iris,t=>web(t,v),.0021,47)
          animations.push((t,p,a)=>lobe.rotation.set(s*.173*sin(2*t+.51)+.218*a,s*.13*cos(2*t),s*(.18*p-.226*a)+.084*cos(2.28*t-.499)))
          for(let j=0;j<3;j++){
            const feather=(u,v)=>[s*(6+11*v+.85*sin(PI*v)*cos(PI*u)),163+j*2+v*(2.3+j*3)+3.22*sin(v*PI)*u,-1-5.69*v+1.09*cos(PI*u)]
            add(head,sea,grid(9,18,feather))
            trail(head,materials.metal,t=>feather(.034,t),.09,18)
            gem(head,ivory,...feather(.046,.66),.42,1.24)
          }
          const hip=(u,v)=>[s*(.131+.206*sin(v*2.15)+.097*u*sin(PI*v)),1.037-v*(.364+.116*u)+.051*sin(v*4),
            .108-.314*v+.031*sin(u*16)*sin(v*PI)-.108*u,u,v]
          add(lower,materials.lining,grid(23,24,hip))
          for(let j=0;j<5;j++)trail(lower,j?sea:materials.metal,t=>hip(j/4,t),.0025,24)
        }
        animations.push((t,p,a)=>fin.rotation.set(.17*cos(2*t),.29*sin(t*2),.14*sin(t*2.28)+.24*p-.32*a))
      }
      if(is('frost','prism','hoarfrost'))for(const s of sides){
        const shards=joint(torso,s*.2,.71,-.26)
        shards.scale.setScalar(.57)
        for(let j=0;j<7;j++){
          const r=j*.206+.12,x=sin(r),y=cos(r),l=(j%2?.58:.93)-j*.059
          add(shards,j%2?cloth:velvet,new T.OctahedronGeometry(1).scale(.093,l,.102).rotateZ(-s*r).translate(s*x*.54,y*.54,j*.024))
          rod(shards,iris,.007,[s*x*.54,y*.54,j*.024+.106],[s*x*(.54+l),y*(.54+l),j*.024])
        }
        animations.push((t,p,a,h,d,move,beat,aim,low)=>{
          shards.rotation.z=s*(.059*sin(1.8*t)+.24*p-.28*a-.53*d+.213*low)
          shards.position.y=.71+.044*sin(2.1*t+s)+.493*low
        })
      }
      if(is('moth'))for(const s of sides){
        horn(head,gold,[s*4,174,-3,1],[s*10,186,-2,.52],[s*17,192,1,.22])
        gem(head,iris,s*17,192,1,1.33,2)
      }
      if(is('raven'))for(const s of sides){
        for(let i=0;i<5;i++)horn(head,plumage,[s*6,169,-3,.71],[s*(12+i),174-i*2,-6,1.65],[s*(14+i*2),185-i*3,-12,.02])
      }
      if(is('gear','horologe','minuet','seamstress','foundry'))for(const s of sides)for(const j of [0,1]){
        const high=is('horologe')
        const cog=joint(torso,s*(j?.611:high?.31:.382),j?1.015:high?1.716:1.526,-.466)
        cog.scale.setScalar((j?.38:.651)*(high?1:.83))
        for(const r of [.084,.129,.342,.389,.408])loop(cog,gold,0,0,0,r,.0084)
        for(let i=0;i<24;i++){
          const q=i*tau/24,x=cos(q),y=sin(q)
          add(cog,gold,new T.BoxGeometry(.054,.045,.051).rotateZ(q).translate(x*.423,y*.423,0))
          if(i%3===0)rod(cog,gold,.013,[0,0,0],[x*.34,y*.34,0])
          else gem(cog,iris,.372*x,.372*y,.014,.009)
        }
        gem(cog,iris,0,0,0,.097)
        animations.push((t,p,a,h,d,move,beat,aim,low)=>{
          cog.rotation.z=s*(j?-1.6:1)*(t*.31+p*.71+a*1.71)
          if(j)cog.position.y=1.015+.101*low
        })
      }
      if(aspect==='grove'){
        // Flowering branches and two long vines replace the solid wreath.
        for(const s of sides){
          const stalk=t=>[s*(6+15*t+2*sin(3*t)),173+14*t+2.36*sin(t*5),-2-8*t]
          horn(head,darkGold,...Array.from({length:10},(_,i)=>[...stalk(i/9),1.48-.154*i]))
          for(let j=1;j<8;j++){
            const [x,y,z]=stalk(j/9),k=j%2?1:-1
            horn(head,velvet,[x,y,z,.24],[x+s*1.84,y+2*k,z+1,.88],[x+s*4.58,y+4.72*k,z+3,.007])
            ball(head,ivory,x,y,z+1,.574)
          }
          const vine=joint(torso,s*.118,1.048,-.101)
          const path=t=>[s*(.037+.251*t+.052*sin(9*t)),-.93*t,.127*sin(t*5)+.157*t]
          trail(vine,velvet,path,.012,29)
          for(let j=1;j<13;j++){
            const [x,y,z]=path(j/14),k=j%2?s:-s
            horn(vine,j%3?cloth:gold,[x,y,z,.004],[x+.067*k,y-.022,z+.042,.024],
              [x+.137*k,y-.102,z+.059,.001])
          }
          animations.push((t,p,a,h,d,move,beat,aim,low)=>{
            vine.rotation.z=s*(.113+.046*cos(t*1.87+s)+.33*a)
            vine.scale.y=1-.78*low
          })
        }
      }
      if(is('drake','imp','coral')){
        const tail=joint(torso,0,.68,-.184)
        const fin=is('coral'),cloth=tailoring.roseScale||velvet
        const spine=[[0,0,0,.101],[.181,-.218,-.31,.084],[.596,-.436,-.278,.047],[.811,-.324,-.103,.026],[.837,-.144,.082,.012]]
        add(tail,cloth,sweep(spine,19,61))
        for(let k=-2;k<=2;k++){
          const plume=(u,v)=>{
            const w=(u-.5)*.055*sin(v*PI)**.69,a=k*.38+.337*sin(v*4.8)
            return [.837+.175*v*sin(a)+w*cos(a),-.144+.23*v*cos(a)-w*sin(a),.082+v*.108+.009*sin(PI*u)]
          }
          add(tail,is('breaker')?tailoring.crimson:fin?satin:cloth,grid(8,21,plume))
          trail(tail,gold,t=>plume(.45,t),.00162,23)
        }
        for(let j=0;j<3;j++)loop(tail,gold,.834-.004*j,-.153-.021*j,.079-.024*j,.018+.003*j,.003,2.31)
        gem(tail,iris,.842,-.163,.091,.012,1.88)
        animations.push((t,p,a,h,d,move,beat,aim,low)=>{
          tail.position.y=.68+.34*low
          tail.rotation.set(lerp(.17*sin(t),.716,low),.44*cos(t*1.77)+p*.48-.71*a,.079*sin(t*1.83)+.416*low)
        })
      }
    }
    if(fox||has('fox'))foxFur(tailoring,sweep,satin,fox)
    else if(witch||song){
      const mirror=joint(torso,0,1.14,-.19)
      for(let k=0;k<2;k++)add(mirror,bone,new T.TorusGeometry(.512+k*.022,.009,7,72).scale(.91,1.52,1))
      if(witch)ball(mirror,material(0x416887,tex.glass,.6,.21),0,0,-.06,.46,.779,.04,32)
      for(let i=0;i<18;i++){
        const a=i*tau/18,x=.48*cos(a),y=.79*sin(a)
        gem(mirror,i%3?iris:bone,x,y,0,.035,2)
        horn(mirror,bone,[x,y,-.016,.026],[x*1.16,y*1.16,-.011,.013],[x*1.18-.17*y,y*1.18+.17*x,.021,.0001])
      }
      animations.push((t,p,a,h,d)=>mirror.rotation.set(.18*cos(t),.51*sin(t*.83)+p*.36,.09*sin(t*.5)+a*.56+d*.74))
    }
    animations.push((t,p,a,h,d)=>{
      breast.rotation.set(.031*sin(t*1.87)-.19*p+.241*a-.28*h+.72*d,-.27+.07*sin(t*1.32)-.57*p+.71*a,.049*sin(t)+.18*h+.12*d)
      neck.rotation.set(.091+.04*sin(t*2)+.13*p-.14*a+.28*d,.381+.15*cos(t*.9)-.15*a,.056+.057*sin(t))
      hair.rotation.set(.074*sin(t*1.34)+.29*a+.26*h-.32*d,.042*sin(t*1.61)+p*.29-a*.17,.036*cos(t*1.73)+.119*a)
      front.rotation.set(-.038-.047*sin(t*1.71)-.18*a-.14*p,-.076*cos(t*1.23),.032*cos(t*1.8))
      const blink=fade(abs((t+idSeed%17*.11)%4.68-3.48),.13,.019)
      eyes.value.set(4.1*sin(t*.92)-.86,1.9*a-.48+(root.scale.y>1.5?4:0),max(d,blink))
      const smile=is('cat','tiger','dream','dancer','fencer','queen','fox','shears','chorister','butterfly')
      const proud=is('rider','knight','bull','gorgon','oni','bishop','raven','volt')
      const aside=fade(cos((t+idSeed%11)*.897),.54,.99)
      if(!fox){
        eyes.value.x+=aside*(idSeed%2?8.3:-7.1)
        neck.rotation.z+=.032*aside*(proud?-1:1)
      }
      expression.value.set(fox?.32+.24*sin(1.17*t):smile?.72+.21*aside:proud?.11+.24*aside:.29+.31*aside,0,max(h,p*.71,a))
    })
    // Incline the giant toward the challenger. Allied incarnations use the original rig.
    if(lordScale)animations.push((t,p,a,h,d)=>{
      if(root.scale.y>1.5)neck.rotation.x+=(.33-.14*a)*(1-d)
    })
    if(fox){
      drapePose=fanDance(tailoring)
      motion=tailoring.motion=foxMotion(tailoring,id)
    }
    else if(arms[0].veil)drapePose=(t,p,a,low)=>{
      for(const {arm,veil,s} of arms){
        veil.rotation.set(.21+.152*sin(t*1.82+s)+.55*a,-s*.17,s*(.184+.156*sin(t*1.5+s)+.233*p))
        veil.quaternion.premultiply(clothRotation.copy(arm.quaternion).invert())
        veil.scale.y=1-.77*low
      }
    }
    if(has('fan')){
      const cloth=drapePose,offset=new T.Quaternion(),angle=new T.Euler()
      drapePose=(t,p,a,low)=>{
        cloth?.(t,p,a,low)
        for(const {fan,s,arm,elbow,palm} of arms)if(fan){
          const arc=t*(is('kagura')?2.22:1.31)+s*1.73
          angle.set(.21+.141*cos(arc)+.31*low,.13*sin(arc)+s*.18,
            -s*(.91+.42*sin(arc)+.62*a-1.19*p+.32*low))
          // Keep the fold plane facing the audience as the elbow turns.
          fan.quaternion.copy(torso.quaternion).multiply(breast.quaternion)
            .multiply(arm.quaternion).multiply(elbow.quaternion).multiply(palm.quaternion)
            .invert().multiply(offset.setFromEuler(angle))
        }
      }
    }
    let prop
    if(design||armed){
      const profile=design||{key:aspect,slot:Object.keys(courtColors).indexOf(aspect),zone:0}
      const rig=regalia({...tailoring,design:profile,satin,is,has,rod,sweep})
      if(design)style=rig
      prop=rig.prop
      if(rig.balance){
        const drape=drapePose
        drapePose=(t,p,a,low,stage)=>{drape?.(t,p,a,low,stage);rig.balance(t,p,a,low)}
      }
      if(is('weaver','python','rose','mantis','scorpion','tide'))shade=.82
    }
    if(landing){
      downPose=knockdown(tailoring,prop)
      post=afterBreak(tailoring,prop)
    }
  }

  function weave(){
    shade=.71;height=1.11
    const belly=joint(torso,0,.658,-.287)
    ball(belly,scales,0,0,0,.41,.413,.47,32)
    ball(belly,black,0,-.034,.396,.344,.284,.318,30)
    ball(belly,blood,0,-.016,.574,.245,.206,.177)
    const spots=[[.072,.053,.75,.055],[.183,.016,.687,.039],[.131,.137,.662,.029],[.243,.121,.603,.021]]
    for(const s of sides){
      for(const [x,y,z,r] of spots){
        ball(belly,gold,s*x,y,z,r*1.27)
        ball(belly,light,s*x,y,z+.017,r)
        ball(belly,core,s*x-.014,y+.019,z+r,.009)
      }
      horn(belly,black,[s*.105,-.064,.671,.067],[s*.122,-.161,.773,.047],[s*.073,-.31,.804,.0001])
      for(let j=0;j<4;j++){
        const leg=joint(belly,s*.272,-.12,.35-j*.161)
        const d=(1.55-j)*.376,a=s*(.354+.191*sin(j*PI/3)),h=.34+.147*sin(j*PI/3)
        const kn=joint(leg,a,h,d)
        horn(leg,scales,[0,0,0,.096],[a*.4,h*.63,d*.41,.055],[a,h,d,.048])
        horn(kn,black,[0,0,0,.061],[s*.135,-.273,d*.19,.069],[s*.169,-h-.202,d*.31,.038],[s*.107,-h-.535,d*.39,.0002])
        horn(kn,gold,[0,0,.011,.036],[s*.107,.034,.008,.021],[s*.16,.096,0,.0003])
        ball(kn,gold,0,0,0,.062)
        for(let i=0;i<5;i++)gem(kn,gold,s*.155,-.27-i*.068,d*.24+.042,.022,1.7)
        animations.push((t,p,a,h,d)=>{
          leg.rotation.z=s*(.061*sin(t*2.41+j)+.37*h+.67*d+.51*p*(1-j*.34)-.61*a)+(j%2?1:-1)*.21*entryStride
          kn.rotation.x=.08*cos(t*2+j)-.91*d-.74*a*(1-j*.46)
        })
      }
      for(let j=0;j<4;j++)trail(belly,gold,t=>[s*(.384-.032*j)*sin(PI*t),.367*cos(PI*t),.201-.079*j+.054*sin(5*t)],.009)
    }
    gem(belly,iris,0,.194,.67,.034,1.36)
    animations.push((t,p,a,h,d)=>{
      belly.position.y=.63+.031*sin(t*3)-p*.17+.253*a-.27*d
      belly.rotation.x=.043*cos(t*2.61)-.13*p+.39*a-.65*d
    })
  }
  function wings(parent,y,c={ivory,metal:gold,velvet:ink}){
    const crow=id==='mob_0_1'||is('raven','harpy','horologe'),moth=id==='corridor_cc007'||is('moth','butterfly','beetle','bee')
    const membrane=gargoyle?stone:plumage
    for(const s of sides){
      const wing=joint(parent,s*.092,y,look?-.177:-.062)
      if(look){
        wing.scale.setScalar(is('horologe')?.944:is('rook')?.89:.83)
        c.wings.push({s,wing})
      }
      if(crow){
        const gilt=is('horologe'),quill=gilt?gold:plumage
        // Layer the coverts over long swept primaries. A folded wrist is higher
        // than either the shoulder or the feather tips, even in silhouette.
        horn(wing,quill,[0,0,0,.046],[s*.246,.451,-.083,.062],
          [s*.533,.752,-.131,.076],[s*.783,.794,-.063,.018])
        for(let row=0;row<3;row++)for(let j=0;j<14;j++){
          const t=j/13,l=(.623+.32*sin(t*PI))*(1-row*.316)
          const x=.121+.582*t,y=.1+.668*t*(2-t)
          const feather=(a,v)=>{
            const w=(.098-.014*row)*sin(PI*v)**.61*(1-.13*v)
            const axis=.28+.86*t+.121*row-.364*v
            const rib=cos(a)*w
            return [s*(x+l*v*sin(axis)+rib*cos(axis)),y-l*v*cos(axis)+rib*sin(axis),
              .039*row-.147*sin(t*PI)+.031*sin(a)*sin(PI*v)-.166*v+.157*v*v,
              a/tau*.24+j*.131,v]
          }
          add(wing,gilt&&row!==1?gold:plumage,grid(11,21,(u,v)=>feather(u*tau,v),true))
          trail(wing,gilt?darkGold:trial===1?iris:row===2?darkGold:black,t=>feather(PI*.5,t*.92),.0031,20)
          if(gilt||trial===1)trail(wing,gilt?gold:iris,t=>feather(.19,t),.0027,23)
        }
        if(gilt)for(let i=0;i<6;i++){
          const t=i/5
          loop(wing,gold,s*(.177+.478*t),.227+.523*t*(2-t),-.07,.061,.011)
          ball(wing,darkGold,s*(.177+.478*t),.227+.523*t*(2-t),-.07,.038)
        }
      }else if(moth){
        for(let j=0;j<2;j++){
          const angle=j?-.46:.657,ax=s*(j?.46:.583),ay=j?-.15:.41
          const shape=(a,t,offset=0)=>{
            const x=(j?.51:.661)*cos(a)*t*(1+.117*sin(a*7)),y=.264*sin(a)*t
            return [ax+s*(x*cos(angle)-y*sin(angle)),ay+x*sin(angle)+y*cos(angle),.055*sin(a*5)*t-.107*t*t+offset]
          }
          add(wing,plumage,grid(72,15,(u,v)=>[...shape(u*tau,v),.5+.51*v*cos(u*tau),.5+.51*v*sin(u*tau)],true))
          for(const v of [.77,.91,1])trail(wing,v===.77?iris:gold,t=>shape(t*tau,v,.008),.0068,74)
          for(let k=0;k<11;k++)trail(wing,darkGold,t=>shape(k*tau/11,t,.011),.005)
          if(is('bee','beetle'))continue
          for(let i=0;i<6;i++){
            const p=shape(i*.94,.841,.038)
            ball(wing,c.ivory,...p,.015,.023,.011,8)
          }
          const [x0,y0,z0]=shape(j?-.57:.24,.47,.035)
          const r=j?.063:.088
          ball(wing,c.metal,x0,y0,z0,r,r,.019)
          ball(wing,c.velvet,x0,y0,z0+.008,r*.81,r*.81,.018)
          gem(wing,iris,x0,y0,z0+.027,r*.46,1.28)
        }
        if(!is('bee','beetle'))for(let k=0;k<2;k++){
          const stream=(u,v)=>{
            const w=(u-.5)*(.064+.053*sin(PI*v*3))*(1-v**4)
            return [s*(.581+.091*k+.11*sin(6*v)+.143*v+w),-.185-(k?.49:.76)*v,
              -.062-.114*v+.067*sin(5*v)+w,u,v]
          }
          add(wing,plumage,grid(8,24,stream))
          trail(wing,c.metal,t=>stream(.039,t),.003,24)
        }
      }else{
        const top=[s*.47,.627,-.13]
        horn(wing,stone,[0,0,0,.073],[...top,.038],[s*.87,.529,-.19,.012],[s*1.16,.283,-.29,.001])
        for(let j=0;j<5;j++){
          const tip=(t)=>[s*(.42+.7*t),-.354+.62*t*t,-.48+.078*t]
          if(look||j!==3)add(wing,membrane,grid(18,18,(u,v)=>{
            const p=tip((u+j)/5)
            return [lerp(top[0],p[0],v)+s*.069*sin(v*PI),lerp(top[1],p[1],v)+.128*v*sin(PI*u),
              lerp(top[2],p[2],v)-.069*sin(u*PI)*v,u,v]
          }))
          const edge=tip(j/5)
          horn(wing,look?c.velvet:stone,[...top,.027],[lerp(top[0],edge[0],.5)+s*.069,lerp(top[1],edge[1],.5),lerp(top[2],edge[2],.5),.014],
            [...edge,.003],[edge[0],edge[1]-.058,edge[2],.001])
        }
      }
      animations.push((t,p,a,h,d,move,beatIndex,aim,low)=>{
        const beat=sin(t*(moth?9.16:crow?5.78:2.36)*(look?.54:1)+.28)
        wing.rotation.set(-.22*beat+.31*h+.87*d,s*(-.228+.5*beat-.51*p+.61*a),s*(beat*(crow?.234:.177)+.34*p-.491*a-.914*d))
        if(look&&low){
          const close=s===c.landing.lead
          wing.rotation.x=lerp(wing.rotation.x,.19+.09*beat,low)
          wing.rotation.y=lerp(wing.rotation.y,s*(close?.77:.286),low)
          wing.rotation.z=lerp(wing.rotation.z,s*(close?.025:.399),low)
        }
      })
    }
  }
  function avian(){
    height=1.67;shade=.39;lift=.363
    wings(torso,1.168)
    const body=joint(torso,0,.987,0),head=joint(body,0,.254,.125)
    ball(body,plumage,0,0,-.079,.221,.321,.237,28)
    for(let j=0;j<7;j++)horn(body,plumage,[0,-.096,-.153,.102],[(j-3)*.048,-.21,-.346,.081],[(j-3)*.092,-.471,-.713,.009])
    ball(head,plumage,0,.017,0,.164,.157,.165,30)
    for(const s of sides){
      ball(head,ink,s*.11,.056,.098,.065,.047,.05)
      ball(head,light,s*.113,.06,.13,.039,.024,.032)
      ball(head,core,s*.129,.062,.15,.011,.009,.011)
      horn(head,gold,[s*.048,.047,.162,.011],[s*.131,.091,.105,.012],[s*.194,.128,-.011,.001])
      if(moth){
        horn(head,gold,[s*.031,.091,0,.022],[s*.136,.307,.101,.009],[s*.289,.383,.106,.002])
        ball(head,light,s*.279,.383,.106,.029)
        for(let j=0;j<3;j++)horn(body,black,[s*.071,-.071+j*.114,.13,.018],[s*.278,.028+j*.072,.164,.02],[s*.391,-.09+j*.056,.228,.002])
      }else{
        horn(body,black,[s*.099,-.17,0,.051],[s*.141,-.289,0,.026],[s*.139,-.424,.061,.022])
        for(let j=-1;j<=1;j++)horn(body,ivory,[s*.14,-.4,.062,.019],[s*.146+j*.035,-.456,.134,.014],[s*.146+j*.049,-.493,.114,.001])
        for(let j=0;j<6;j++)horn(body,plumage,[s*.086,.146,.107,.042],[s*.163,.049,.083-j*.041,.061],[s*.307,.103-j*.061,-.05-j*.036,.001])
      }
    }
    if(crow){
      horn(head,black,[0,0,.094,.094],[0,-.021,.231,.072],[0,-.047,.319,.047],[0,-.103,.381,.001])
      const jaw=joint(head,0,-.041,.096)
      horn(jaw,black,[0,-.016,0,.051],[0,-.032,.098,.046],[0,-.024,.234,.001])
      animations.push((t,p,a)=>jaw.rotation.x=.175+.57*p+.32*a)
      for(let i=-2;i<=2;i++){
        const x=i*.082,y=.063+abs(i)*.044
        ball(body,darkGold,x,y,.197,.049,.061,.052)
        loop(body,gold,x,y-.043,.197,.052,.009,1.57)
      }
    }
    lantern(body,0,-.028,.228,.061)
    animations.push((t,p,a,h,d)=>{
      torso.position.y=.091*sin(t*4.27)+p*.18-.678*d
      torso.rotation.x=.081*cos(t*3.8)-p*.23+a*.716+h*.28+1.3*d
      head.rotation.set(.026*sin(t*4.73)+.31*a,.17*cos(t*2.37),h*.49)
    })
  }
  function beast(){
    shade=.69;height=gargoyle?1.83:1.24
    const fur=wolf?plumage:stone
    const body=joint(torso,0,wolf?.728:.898,0),head=joint(body,0,wolf?.258:.443,wolf?.438:.211)
    if(gargoyle)wings(body,.322)
    ball(body,fur,0,-.047,-.197,.294,.346,wolf?.522:.28,27)
    ball(body,fur,0,.113,.097,gargoyle?.421:.363,.42,.389,33)
    ball(head,fur,0,.005,0,.216,.221,.251,32)
    ball(head,fur,0,-.026,.213,.133,.104,.223)
    ball(head,black,0,-.017,.427,.094,.063,.052)
    const jaw=joint(head,0,-.093,.079)
    ball(jaw,blood,0,-.022,.165,.112,.064,.174)
    ball(jaw,fur,0,-.057,.165,.109,.054,.169)
    for(const s of sides){
      if(wolf){
        horn(head,fur,[s*.161,.118,-.068,.112],[s*.217,.259,-.12,.058],[s*.229,.394,-.137,.0001])
        horn(head,ink,[s*.16,.157,.026,.061],[s*.211,.346,-.079,.004])
      }else horn(head,darkGold,[s*.127,.096,0,.115],[s*.268,.237,-.079,.084],[s*.224,.348,-.281,.059],[s*.081,.294,-.423,.001])
      for(let k=0;k<9;k++){
        const t=k/9
        horn(head,fur,[s*.088,.099-t*.162,-.112,.127],[s*.218,.103-t*.279,-.129-t*.092,.107],[s*(.35-.033*t),.173-.52*t,-.361+t*.146,.0001])
      }
      ball(head,ink,s*.124,.036,.16,.085,.044,.061)
      ball(head,light,s*.124,.036,.201,.051,.023,.029)
      horn(head,black,[s*.049,.052,.222,.018],[s*.126,.085,.193,.043],[s*.218,.142,.076,.012])
      for(let k=0;k<6;k++){
        const z=.168+.037*k,h=k===4?.106:.049
        horn(head,ivory,[s*.091,-.076,z,.016],[s*.097,-.076-h,z-.016,.0001])
        horn(jaw,ivory,[s*.09,-.014,z-.072,.014],[s*.093,.034,z-.067,.001])
      }
      for(const front of [false,true]){
        const leg=joint(body,s*(front?.232:.213),front?.113:-.036,front?.213:-.418)
        const foot=joint(leg,s*.064,front?-.758:-.614,front?.214:-.081)
        const p=foot.position
        horn(leg,fur,[0,0,0,.177],[s*.064,-.287,front?0:-.046,.149],[s*.047,-.46,front?.074:-.142,.082],[...p.toArray(),.07])
        ball(foot,fur,0,0,.054,.114,.091,.161)
        for(let k=-1;k<=1;k++)horn(foot,ivory,[.072*k,0,.134,.031],[.085*k,-.049,.228,.001])
        if(front)loop(leg,darkGold,s*.059,-.514,.089,.091,.021,PI*.5)
        animations.push((t,pre,a,h,d)=>{
          leg.rotation.x=(front?-.04*abs(sin(t*2.13))-.78*pre-.41*a-.531*h+.668*d:.09*sin(t*1.34)+.31*a+.87*d)+s*(front?1:-1)*.47*entryStride
        })
      }
    }
    for(let j=0;j<16;j++)loop(body,gold,.294*sin(j*tau/16),.229-.184*cos(j*tau/16),.155+.319*cos(j*tau/16),.054,.013,(j%2)*1.26,j*tau/16)
    gem(body,iris,0,.019,.476,.056,1.62)
    if(wolf)horn(body,plumage,[0,0,-.557,.069],[.123,.141,-.863,.112],[.279,.274,-1.059,.116],[.378,.406,-1.218,.003])
    animations.push((t,p,a,h,d)=>{
      body.rotation.set(-.033*sin(t*2.81)+.35*p-.29*a-.54*h,.108*cos(t*1.19),.14*h+1.47*d)
      body.position.y=(wolf?.728:.826)+.021*sin(t*2.81)-.151*p+.143*a-.391*d
      head.rotation.set(.088*sin(t*1.38)-.42*p+.23*a-.21*h+.43*d,.106*cos(t*1.91),.26*h)
      jaw.rotation.x=.22+.048*sin(t*4.79)+.677*p+.229*a
    })
  }
  // A garden assist needs the move profile immediately. Build the procedural
  // backup only if the cast actually begins without the GLB.
  if(guest){
    style=regalia({design,is,has,styleOnly:true})
    height=1.91;shade=.82
  }
  else if(snake)cobra()
  else if(spider)weave()
  else if(crow||moth)avian()
  else if(gargoyle||wolf)beast()
  else lady()
  const materials=new Set(),meshes=[],bound=[]
  const batches45=id==='secret_1_0'&&roomSource?room45Batches(roomSource,tex,full):null
  for(const [part,set] of batches)for(const [mat,geos] of set){
    // join copies grouped indices but forwards a singleton as-is. Never lend
    // shared temporary topology to a mutable mounted mesh (or remesh output).
    if(geos.length===1&&sharedSheetIndices.has(geos[0].index))
      geos[0].setIndex(geos[0].index.clone())
    const g=join(geos)
    if(cobraBuild&&!cobraBuild.borrowed)cobraBuild.joined.add(g)
    const rig=geos[0].hizukiRig||part.bindHem?.(g)
    if(remesh){
      meshes.push({name:mat.name,index:g.index,attributes:g.attributes})
      continue
    }
    const geometry=batches45&&!rig&&geos.length>1?batches45.take(meshes.length,g):g
    const mesh=rig?new T.SkinnedMesh(geometry,mat):new T.Mesh(geometry,mat)
    if(rig){
      const bones=rig.joints,bind=new T.Skeleton(bones,rig.inverses)
      mesh.bind(bind,new T.Matrix4());bound.push(bind)
    }
    mesh.layers.enable(2);mesh.castShadow=!mat.isMeshBasicMaterial;mesh.receiveShadow=true
    part.add(mesh);materials.add(mat);meshes.push(mesh)
  }
  // Merged inputs can be collected now; live singleton outputs are held by the meshes.
  // A failed shared build also needs the still-private input buffers for rollback.
  if(!cobraBuild)batches.clear()
  if(cobraSlots){
    cobraBuild.rows=meshes.map(mesh=>[cobraSlots.parts.indexOf(mesh.parent),cobraSlots.mats.indexOf(mesh.material),mesh.geometry])
    cobraSlots=null
  }
  if(remesh)return meshes
  const off=scarlet?followScarlet(meshes,full,conformSkirt):
    roomSource&&(id==='lord_1'||id==='lord_2')?linkRoomFallback(id,roomSource,tex,full,meshes):null
  function battleMaterial(mat){
    const compile=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    mat.customProgramCacheKey=()=>key+'-wraith'
    mat.onBeforeCompile=(s,r)=>{
      compile.call(mat,s,r)
      s.uniforms.wound=pulse;s.uniforms.ash=ash;s.uniforms.temper=temper
      s.fragmentShader='uniform float wound,ash,temper;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        if(ash>0.){
          float k=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(k<ash)discard;
          if(k<ash+.06)outgoingLight+=vec3(3.6,.74,.26);
        }
        float rim=${mat.isMeshBasicMaterial?'0.':'1.-abs(dot(normalize(vViewPosition),normal))'};
        if(temper>0.)outgoingLight+=vec3(1.4,.053,.016)*temper*rim*rim*rim;
        if(temper<0.)outgoingLight=mix(outgoingLight,vec3(.73,.83,.94)*dot(outgoingLight,vec3(.21,.72,.07)),-temper*.46);
        outgoingLight+=wound*(outgoingLight*1.53+vec3(1.,.36,.145)*(.143+.972*rim*rim));
        #include <opaque_fragment>`)
    }
  }
  for(const mat of materials)battleMaterial(mat)
  // The CPU opponent continues to own hit targets, aim, stage logic and physics.
  // The GLB is a sibling, in the same metre-scale frame as the procedural body.
  const skin=usage!=='fallback'&&Object.hasOwn(characterAssets,id)?characterModel(id,root,on=>{
    torso.visible=!on
    if(on&&fallback){fallback.release();fallback=null}
  },battleMaterial,readModel):null
  skin?.start()
  let previousLow=0,standingUp=false,entryStride=0
  // How a staged blow bends the body: {power,back,side,twist,late}, or null. Set every frame.
  let blow=null
  function pose(t,p=0,a=0,h=0,d=0,stun=0,dissolve=0,move='',beat=0,aim=null,stage=0,ward=0,shatter=1,frame=stage>=2&&shatter>=1?post?.sample(t,stage):null,progress=null,entry=null){
    entryStride=entry==null?0:sin(tau*entry*1.5)*sin(PI*entry)
    if(guest&&!skin?.scene){
      if(!fallback){
        fallback=assemble(id,tex,modelTier!=='lite',false,undefined,'fallback')
        root.add(fallback.root)
      }
      return fallback.pose(...arguments)
    }
    pulse.value=h*h
    if(blow)h=max(h,blow.power)
    ash.value=max(dissolve,fade(d,.53,1))
    const low=downPose?max(ward,fade(d,0,.49),stun,frame?.low||0):0
    temper.value=frame?(1-low)*(1-d)*(frame.dying?-frame.exhausted:.39+.12*sin(6*t)+.27*frame.push):0
    p*=1-low
    // Her own choreography replaces the shared wind-up and lunge.
    const acting=motion?.state.weight||0
    p*=1-acting;a*=1-acting
    motion?.rest()
    const drop=downPose?0:min(1,d+.42*stun)
    if(!wolf&&!gargoyle&&!crow&&!moth&&!spider){
      torso.rotation.z=(snake?.1:.031)*sin(1.13*t)-drop*(snake?.66:1.38)
      torso.position.y=snake?-.17*d:-.066*drop
      if(!snake)torso.position.y+=.012*cos(2.1*t)+.012-.061*p
    }
    // Tails, hanging cloth and orbiting ornaments need clearance as the hips drop.
    const tuck=frame?lerp(low,1,min(.59,frame.sink*1.85)):low
    for(const animate of animations)animate(t,p,a,h,drop,move,beat,aim,tuck)
    if(face){
      const power=frame?.dying?.09:stage===1?.27:stage===2?.72:stage===3?1:0
      const accent=1+.085*power+.063*p
      iris.emissiveIntensity=accent+.18*power*(1+sin(t*4))
      light.color.set(energy).multiplyScalar(2.9*accent)
    }
    stancePose?.(t,p,a,h,drop,low,stage,frame,entryStride)
    motion?.apply(t,low)
    if(frame)post.pose(t,frame,low)
    rosePose?.(t,p,a,h,drop,low,stage,frame)
    downPose?.(t,low,h,d,frame)
    drapePose?.(t,p,a,low,stage)
    bindArms?.(low);conformSkirt?.()
    fracture?.(stage>=2?shatter:fade(d,.006,.71),stage>2?0:low)
    if(skin){
      // Recover is the approved 2.35s down-and-up take. Map gameplay depth to each
      // half instead of restarting the clip (or accumulating a rotation on recovery).
      if(Math.abs(low-previousLow)>.0001)standingUp=low<previousLow
      previousLow=low
      const garden=id==='lord_6'&&skin.scene?gardenVine(skin.scene):null
      garden?.reset()
      if(low<=.001&&entry!=null){
        // Use the actor's own approved locomotion when present. End on
        // natural idle rather than snapping from a stride on the last step.
        const weight=1-fade(entry,.65,1),run=skin.has('Run')?weight*(1-fade(entry,0,.65)):0
        skin.stride(t,entry*1.5%1,weight-run,run,[])
      }
      else {
        const vine=garden&&low<=.001&&move?.startsWith('Kata_aspect_6_')&&skin.has(move)
        const name=low>.001?'Recover':move||(frame&&!frame.dying?'Invitation':'Idle')
        const at=low>.001?(standingUp?2.011-.751*low:.128+.656*low)/2.35:move?progress:null
        if(garden)garden.sample(skin,name,t,at)
        else skin.sample(name,t,at)
        if(vine){garden.mount();return garden.follow}
      }
      if(blow&&low<.05&&d<.05&&entry==null)skin.reel(blow.back,blow.side,blow.twist,blow.late)
    }
  }
  let cobraReleased=false
  function release(){
    if(batches45?.released||cobraReleased)return
    if(cobraBatch)cobraReleased=true
    if(batches45)batches45.released=true
    fallback?.release()
    off?.()
    skin?.stop()
    for(const skeleton of bound)skeleton.dispose()
    if(batches45)batches45.release(meshes)
    else if(!cobraBatch||--cobraBatch.owners===0){
      for(const mesh of meshes)mesh.geometry.dispose()
      if(cobraBatch)cobraBatch.rows.length=0
    }
    for(const mat of materials)mat.dispose()
    root.removeFromParent()
  }
  function restart(){
    root.rotation.set(0,0,0)
    blow=null;previousLow=0;standingUp=false
    post?.reset()
    if(skin?.scene)gardenVine(skin.scene)?.reset(true)
    pose(0)
    return actor()
  }
  function actor(){
    return {root,pose,reel(b){blow=b},post,motion,height,lift,shade,energy,release,style,face,lordScale,
      refreshSkin:skin?.refresh,restart,get skin(){return skin},
      get hand(){return id==='lord_6'&&skin?.scene?.getObjectByName('Stem')||fallback?.hand||hand}}
  }
  return actor()
}
