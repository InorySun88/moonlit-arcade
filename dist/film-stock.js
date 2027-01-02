import * as T from './vendor/three.js'
import {characterModel,modelTier,debut} from './character-model.js'
import {shippedFiles} from './character-assets.js'
import {partnerOpponent} from './partner-opponent.js'
import {bring,forget} from './film-files.js'

// Films get ready while the player still chooses cards, and stay ready until the fight ends.
// Files are only fetched once the gauge is this full: an assist is then about ten attacks away.
const AHEAD=50
const reels={tsubaki:['thorns/Flurry.bin','cast/ThornGallery.glb'],fujino:['fujino-oath.bin']}
const stageLayer=7
const thrifty=()=>!!globalThis.navigator?.connection?.saveData

export function filmStock({renderer,wanted,target,tier=()=>modelTier,
  cast=id=>characterModel(id,new T.Group()),opponent=partnerOpponent,
  reel=async(...args)=>(await import('./partner-films.js')).partnerReel(...args),
  film=async(...args)=>(await import('./partner-films.js')).loadPartnerFilm(...args)}){
  let entry=null,still=0,refused='',shots=null
  const held=new Set(),waiting=[]
  // One step a frame, and only while the fight waits for the player.
  const calm=()=>new Promise(done=>waiting.push(done))
  const wake=()=>{while(waiting.length)waiting.shift()()}
  // Three deletes a program with its last material. Hold what was linked ahead until the fight ends.
  function keeping(work){
    const before=new Set(renderer.info.programs)
    try{return work()}finally{
      for(const p of renderer.info.programs)if(!before.has(p)&&!held.has(p)){held.add(p);p.usedTimes++}
    }
  }
  function release(){
    const programs=renderer?.info?.programs
    for(const p of held){
      const i=programs?.indexOf(p)??-1
      if(i<0||--p.usedTimes)continue
      programs[i]=programs.at(-1);programs.pop();p.destroy()
    }
    held.clear()
  }
  function drop(e=entry){
    if(!e||e.gone)return
    e.gone=true
    if(entry===e)entry=null
    e.controller.abort();forget()
    e.hero.stop()
    e.loaded.then(r=>r.film.dispose(),()=>{})
    wake()
  }
  function open(id,rush){
    const e=entry={id,tier:tier(),hero:cast(id),controller:new AbortController(),rush,known:new Set()}
    // The film is drawn through this lens, so that a rehearsal meets the very scene, lights and buffers of the cut.
    e.lens=new Proxy(renderer,{get:(o,k)=>k==='render'&&e.instead||o[k],set:(o,k,v)=>{o[k]=v;return true}})
    const arrived=(async()=>{
      if(rush)return
      await Promise.all([...shippedFiles(id,e.tier).map(f=>'cast/'+f),...reels[id]].map(f=>bring(f,{priority:'low'})))
      if(!e.rush)await calm()
      if(e.gone)throw e.controller.signal.reason
    })()
    e.acted=arrived.then(async()=>{
      if(!await e.hero.start()||e.gone||e.hero.tier!==e.tier)throw Error('演员未就绪')
      if(!e.rush)await calm()
    })
    // Nobody reads cards once the cast is called: then both arrive side by side.
    e.loaded=(rush?arrived:e.acted).then(()=>reel(id,e.lens,e.tier,e.controller.signal))
    e.done=Promise.all([e.acted,e.loaded]).then(()=>{e.ready=true},error=>{
      if(e.gone)return
      refused=id+e.tier
      if(!e.rush)console.warn('伙伴演出预载失败，施放时重试',error)
      drop(e)
    })
    return e
  }
  // Go through the meshes of the first frame until the time is up, or a program has to be linked.
  function rehearse(e,take,seen,each){
    const {programs}=renderer.info,count=programs.length
    let until=0,left=false
    e.instead=(scene,camera)=>{
      const fresh=[]
      scene.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine)&&o.material&&!seen.has(o))fresh.push(o)})
      for(const o of fresh){
        const now=performance.now()
        if(until&&(now>until||programs.length>count)){left=true;return}
        until||=now+6
        seen.add(o);each(o,scene,camera)
      }
    }
    try{keeping(()=>take.draw(0,false))}finally{e.instead=null}
    return left
  }
  function compile(o,scene,camera){renderer.compile(o,camera,scene)}
  // Draw one mesh off the picture: its buffers and textures go up, and its programs get their first use.
  const nothing=new T.Vector4(),area=new T.Vector4()
  function expose(o,scene,camera){
    const output=renderer.getRenderTarget(),lit=[o],path=[],{mask}=camera.layers,culled=o.frustumCulled
    scene.traverse(l=>{if(l.isLight)lit.push(l)})
    for(let p=o;p;p=p.parent){path.push([p,p.visible]);p.visible=true}
    const cut=output?(area.copy(output.scissor),output.scissorTest):(renderer.getScissor(area),renderer.getScissorTest())
    const crop=(box,on)=>{
      if(output){output.scissor.copy(box);output.scissorTest=on;renderer.setRenderTarget(output)}
      else{renderer.setScissor(box);renderer.setScissorTest(on)}
    }
    crop(nothing,true)
    for(const l of lit)l.layers.enable(stageLayer)
    camera.layers.set(stageLayer);o.frustumCulled=false
    try{renderer.render(scene,camera)}finally{
      camera.layers.mask=mask;o.frustumCulled=culled
      for(const l of lit)l.layers.disable(stageLayer)
      for(const [p,on] of path)p.visible=on
      crop(area,cut)
    }
  }
  async function prepare(e,kind,actor,unit){
    // A cast takes the film over and aims it at its own target: what is left waits for the next pause.
    const own=e.pass={},busy=()=>!e.gone&&e.pass===own
    const foe=opponent(actor,unit,e.id)
    let take
    try{
      take=await film(e.id,3,e.lens,e.hero,e.controller.signal,foe,true,await e.loaded)
      for(const each of [compile,expose])for(let left=true,seen=new Set();left&&busy();){
        const {programs}=renderer.info,count=programs.length
        left=rehearse(e,take,seen,each)
        // Give the driver time to link before the next one. Only the second round asks for the result.
        for(let i=programs.length>count?3:1;i--;)await calm()
      }
      if(busy())e.known.add(kind)
    }finally{take?.dispose();foe.dispose()}
  }
  // Films of single cards play in the battle's own scene, so the game can link a stand-in for them.
  async function rehearseDeck(films,own){
    const over=Symbol(),step=async()=>{await calm();if(shots!==own)throw over}
    try{for(const {heavy,build} of films){
      if(heavy&&thrifty())continue
      await step()
      const shot=await build()
      if(!shot)continue
      if(shots!==own)return shot.dispose()
      own.add(shot)
      await debut.link?.(shot.root,step)
      const maps=new Set()
      shot.root.traverse(o=>{for(const m of [o.material||[]].flat())for(const v of [...Object.values(m),...Object.values(m.uniforms||{}).map(u=>u.value)])if(v?.isTexture&&v.image)maps.add(v)})
      for(const map of maps){
        renderer.initTexture(map)
        await step()
      }
    }}catch(error){if(error!==over)console.warn('出牌演出预热失败',error)}
    finally{own.over=true}
  }
  function match(id){return entry&&!entry.gone&&entry.id===id&&entry.tier===tier()?entry:null}
  return {
    cast(id){
      let e=match(id)
      if(!e){drop();e=open(id,true)}
      e.rush=true;e.pass=null;refused='';wake()
      return {start:()=>e.done.then(()=>!!e.ready),get tier(){return e.hero.tier},stop(){e.rush=false}}
    },
    async film(id,level,_,hero,signal,foe,combat){
      const e=match(id)
      if(!e?.ready)throw Error('伙伴演出已更换')
      const take=await film(id,level,renderer,e.hero,signal,foe,combat,await e.loaded)
      let broken=false
      return {...take,draw(...args){
        broken=true
        const shown=take.draw(...args)
        broken=false
        return shown
      },dispose(){take.dispose();if(broken)drop(e)}}
    },
    // The films this deck can play: {build: async () => shot, heavy: it has a download of its own}.
    deck(films){
      shots=new Set()
      rehearseDeck(films,shots)
    },
    // Once a frame. `idle`: the player is choosing and nothing plays.
    tick(dt,idle){
      if(!renderer)return
      if(renderer.getContext().isContextLost()){drop();held.clear();return}
      const [id,gauge]=wanted()
      if(entry&&!entry.rush&&(entry.tier!==tier()||id!==entry.id))drop()
      still=idle?still+dt:0
      if(still<.3)return
      // The cards in this deck come before the assist: one download and one step at a time.
      if(waiting.length)return waiting.shift()()
      if(shots&&!shots.over)return
      if(id&&!entry&&gauge>=AHEAD&&refused!==id+tier()&&!thrifty())open(id,false)
      const e=entry
      if(!e?.ready||e.rush||e.busy)return
      const [actor,unit]=target()||[],kind=actor&&actor.id+'/'+actor.stage
      if(!kind||e.known.has(kind))return
      e.busy=prepare(e,kind,actor,unit).catch(error=>{
        e.known.add(kind)
        if(!e.gone)console.warn('伙伴演出预热失败',error)
      }).finally(()=>{e.busy=null})
    },
    clear(){
      const old=shots
      shots=null;refused='';still=0
      drop();release();wake()
      if(old)for(const shot of old)shot.dispose()
    },
    get state(){return entry&&{id:entry.id,tier:entry.tier,ready:!!entry.ready,busy:!!entry.busy,held:held.size}},
    get cards(){return shots&&{built:shots.size,over:!!shots.over}}
  }
}
