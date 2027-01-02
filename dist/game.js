import {storyCourtPoints} from './workshop-story-route.js'
import {frameForge,forgeClueLines} from './royal-breach.js'
import * as T from './vendor/three.js'
import {bindFullscreen} from './fullscreen.js'
import {phone,phoneRotation} from './phone-rotation.js'
import {wantsEnglish,rememberLanguage,campaignQuery} from './language.js'
import {bindTitleSave,bindRetiredSaveGate} from './save/manager.js'
import {fieldEvents} from './field.js'
import {trackFoeSheets} from './foe-sheets.js'
import {fujino} from './fujino.js'
import {plazaMeet,waitingJuzo} from './workshop-story-state.js'
import {juzo} from './juzo.js'
import {volleyCaption} from './field-post-story.js'
import {awakening} from './awakening.js'
import {ladderAxis,reachableLip,ruinLookout} from './workshop-ruins.js'
import {worldPoint,flightGuide,dropGuide} from './workshop-ruins-paths.js'
import {courtHop} from './court-impact.js'
import {leapRide} from './leap.js'
import {stairAscent,onStair} from './stair-ascent.js'
import {createJourney,saveSlot,restoreCell} from './rpg.js'
import {avenueGuide,avenueTreeRevision} from './chapter-two-route.js'
import {createDuel} from './duel.js'
import {createPlay} from './play.js'
import {bindModelQuality,behind,characterModel} from './character-model.js'
import {tierFor,standingGuests} from './character-assets.js'
import {practiceRoster,trainees} from './practice-roster.js'
import {ambience} from './sound.js'
import {bindMusicBox} from './music-box.js'
import {V,clamp,lerp,PI,cos,sin,max,min,loadTextures,loadEnemyWing,solidKit,fade} from './geometry.js'
import {createYinling,portraitMaps,reflectionBounds,explorationRunSpeed,explorationRunReach} from './yinling.js'
import {playableYinling,readYinling} from './yinling-model.js'
import {votiveAt,framePrayer,prayerLight} from './votive.js'
import {buildMap,span} from './area.js'
import {towerSite} from './avenue-plan.js'
import {birth,wallViews,wallDirections,wallLookout,wallAim,wallTarget,knowsJuzo,fujinoPost,depthLock,depthLockEn} from './outer-wall-plan.js'
import {chapelWalk} from './cellar-floor.js'
import {rise} from './tower.js'
import {regions} from './regions.js'
import {liftCar} from './lift.js'
import {atlas,floorAt,floorLabel,minimap} from './atlas.js'
import {buildCastle,worldMaps,workshopFittingHandoff,pairedFittingBoundary} from './castle.js'
import {readPainter,preloadSavedPainters} from './district-painters.js'
import {districtLoading} from './district-loading.js'
import {lighting,pipeline,atmosphere} from './light.js'

const $=id=>document.getElementById(id), body=document.body
const graphics=$('game'),prefs=$('preferences'),chart=$('chart'),liftMenu=$('liftMenu'),load=$('load')
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches, touch=matchMedia('(any-pointer: coarse)').matches
const caption=(id,s)=>$(id).textContent=s
const wrap=a=>Math.atan2(sin(a),cos(a))
const response=(dt,n)=>1-Math.exp(-dt*n)
const json=async name=>{
  const res=await fetch('./'+name+'.json')
  if(!res.ok)throw Error('Missing '+name)
  return res.json()
}
// Everything the title view samples. The other sheets start loading after it.
const titleMaps=['night','vesper','wall','slate','carving','glass','banner','velvet']
const params=new URLSearchParams(location.search)
const requested=params.get('demo')
// A standing appearance in the non-saving tour, outside the playable roster.
const standing=Object.hasOwn(standingGuests,requested)
const demo=(standing||requested!=='yinling'&&Object.hasOwn(trainees,requested))?requested:null
const guest=standing?standingGuests[demo]:trainees[demo]
const mode=params.get('mode')==='challenge'?'challenge':'all-cards'
let cn=!wantsEnglish(params)
const txt=(en,zh)=>cn?zh:en
const modeName=mode=>mode==='challenge'?txt('Challenge','闯关档'):txt('All Cards','全卡档')
function campaignURL(mode,manage=false){
  const q=campaignQuery(mode,params)
  const query=q.size?'?'+q:''
  return manage?'./save/'+query:query||'./'
}
// Stop the invisible glow without relying on discrete CSS transition support.
const loading=$('loading')
function settleLoading(e){
  if(e&&(e.target!==loading||e.pseudoElement||e.propertyName!=='opacity'&&e.propertyName!=='visibility'))return
  if(!body.classList.contains('ready')||loading.classList.contains('settled'))return
  const style=getComputedStyle(loading)
  if(style.opacity==='0'&&style.visibility==='hidden')loading.classList.add('settled')
}
loading.addEventListener('transitionend',settleLoading)
loading.addEventListener('transitioncancel',settleLoading)
function fail(error){
  console.error(error)
  caption('loadLabel',error.message?.includes('WebGL')?'WebGL 2 is unavailable. Enable hardware acceleration in this browser.':'The moon gate could not open. Please reload.')
  load.hidden=true;$('retry').hidden=false
  $('retry').onclick=()=>location.reload()
  body.classList.remove('ready')
  loading.classList.remove('settled')
}
// Existing bookmarks still resolve to the mode-scoped management page.
if(params.get('save')==='manage')location.replace(campaignURL(mode,true))
else boot().catch(fail)
async function boot(){
  // Only Sakuya's directed sequence draws 3D straight to the canvas. The field uses its own depth target.
  const renderer=new T.WebGLRenderer({canvas:graphics,powerPreference:'high-performance',alpha:false,depth:demo==='sakuya',preserveDrawingBuffer:true})
  bindModelQuality($('quality'),renderer)
  const camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.035,180)
  const scene=new T.Scene()
  load.value=14
  const sharedPortrait=portraitMaps.filter(n=>!n.startsWith('study-')||n.endsWith('-bow'))
  const lateMaps=[...worldMaps.filter(name=>name!=='wing'&&!titleMaps.includes(name)),...sharedPortrait]
  const tex={},scenery=Promise.all([loadTextures(titleMaps),
    demo?null:readYinling().catch(e=>{console.warn('银绫战斗模型读取失败，使用备用模型。',e);return null})])
  // JSON or construction can fail before this parallel download is awaited.
  scenery.catch(()=>{}) // The later await still reports a title download failure.
  // Materials keep these textures from the start; their images follow, most of
  // them while the title is up. Every way out of the title waits for them (waitForArt, waitForPainter).
  for(const file of [...titleMaps,...lateMaps]){
    const map=tex[file.split('-').pop()]=new T.Texture()
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
  }
  // The title and scenery do not use this sheet. Keep one live texture for
  // guards, bosses and battles; a slow image must not block the combat UI.
  let wing
  function warmWing(){return wing??=loadEnemyWing(tex.hide)}
  Object.defineProperty(tex,'wing',{get:warmWing})
  // The wall needs no pixels, only its plan and carvings, and those arrive first. Raise it
  // while the title's sheets and Yinling are still downloading.
  const [data,parts,source]=await Promise.all([json('area'),json('sculta'),json('rules/world-map')])
  const kit=solidKit(parts),lights=lighting(scene,tex),{U}=lights
  let origin=buildMap(data),bindPost=()=>{}
  const world={},layer=new T.Group()
  const shared=new Set([...Object.values(kit),...Object.values(lights.surfaces).flat()])
  scene.add(layer)
  const fieldAirMaterials={},beginFittings=workshopFittingHandoff()
  let map,lift,failedWorkshopMount,ride=null,customDistance=false
  function releaseParkedPracticeFrame(){
    // Exit-to-deck pauses the field renderer. Its last battle drawing can
    // otherwise keep a disposed opponent alive until the deck is closed.
    const list=renderer.renderLists.get(scene,0)
    const detached=({object})=>{
      if(!object?.parent)return false
      for(let p=object;p;p=p.parent)if(p===scene)return false
      return true
    }
    if(list.opaque.some(detached)||list.transmissive.some(detached)||list.transparent.some(detached)){
      list.init()
      list.finish()
    }
  }
  // Discard only area-owned GPU resources. Character, atlas textures and lighting stay resident.
  function disposeArea(group,held){
    const garbage=new Set()
    group.traverse(o=>{
      if(o.isInstancedMesh)garbage.add(o)
      if(o.geometry)garbage.add(o.geometry)
      if(o.material)garbage.add(o.material)
    })
    group.clear()
    for(const resource of garbage)if(!shared.has(resource)&&!held?.has(resource))resource.dispose()
    return garbage
  }
  // Used only for a rejected save inside one of the two new cache openings.
  // Rebuild the previous furnished collision offscreen; never mount it as play.
  function checkPriorCachePose(prior,p,id){
    const group=new T.Group()
    try{
      buildCastle(group,prior,kit,lights)
      return restoreCell(prior,p)?.id===id
    }finally{disposeArea(group)}
  }
  function mount(area){return mountArea(area,false)}
  function mountArea(area,impact,boundary=false){
    if(map===area&&failedWorkshopMount!==area)return
    const fittings=beginFittings(area,impact,boundary)
    let complete=false
    try{
      const garbage=disposeArea(layer,fittings?.held)
      if(map){
        // The scene has finished its frame. Drop the departing district before
        // building its replacement, without flushing the post-process scene.
        garbage.clear()
        const lastDraw=renderer.renderLists.get(scene,0)
        lastDraw.init()
        lastDraw.finish()
      }
      if(map&&!customDistance)setDistance((area.area.id<=1||area.survey)?5.4:1.62,false)
      map=area
      if(area.curtain){origin=area;bindPost(area.curtain.breach)}
      body.dataset.region=area.area.id
      camera.near=(area.area.id<=1||area.survey)?.12:.035
      camera.far=!area.area.id?2620:area.area.id===1||area.survey?1960:180
      camera.updateProjectionMatrix()
      map.baseBlocks??=map.blocks.length
      map.blocks.length=map.baseBlocks
      // Both callbacks close over the departing district's placement graph.
      world.renderMasonrySun=null
      world.update=()=>{}
      Object.assign(world,buildCastle(layer,map,kit,lights,fittings))
      atmosphere(layer,map,world,U,fieldAirMaterials)
      for(const m of Object.values(fieldAirMaterials))shared.add(m)
      lift=map.lift.stops.length&&liftCar(layer,map,kit)
      complete=true;failedWorkshopMount=null
    }finally{
      if(!complete&&(impact||boundary||fittings?.held||area.area.id===0&&area.workshopPhase!=null&&area.workshopPhase<7||failedWorkshopMount===area)){
        // A partial build may contain both transferred and new geometry.
        // Release the new resources here; the handoff owns its held set.
        disposeArea(layer,fittings?.held)
        // An impact is committed before any new decoration is built. Keep
        // the new authoritative map; a Retry must build it from scratch.
        map=failedWorkshopMount=area;lift=null
        world.renderMasonrySun=null;world.update=()=>{}
      }
      fittings?.finish(complete)
    }
  }
  let storage
  // The guest tour has no campaign storage, even when opened from a challenge title.
  if(!demo)try{
    storage=window.localStorage
  }catch{}
  let saveWarning
  // Reserve the actual wrapped banner height, not a guessed number of lines.
  // This is UI-only; leave saves and the 3D viewport/input coordinates alone.
  function reserveSaveWarning(){
    const space=saveWarning.textContent?Math.ceil(saveWarning.getBoundingClientRect().height)+8:0
    const size=space+'px'
    if(body.style.getPropertyValue('--save-warning-space')!==size)body.style.setProperty('--save-warning-space',size)
  }
  function showSaveNotice(message){
    if(demo)return // Guest tours intentionally have no campaign storage.
    const line=message?txt(...message):''
    if(!saveWarning){
      if(!line)return // A clean boot needs neither a DOM lookup nor an observer.
      saveWarning=$('saveWarning')
      if(window.ResizeObserver)new ResizeObserver(reserveSaveWarning).observe(saveWarning)
      else addEventListener('resize',reserveSaveWarning)
    }
    if(saveWarning.textContent!==line){
      saveWarning.textContent=line
      reserveSaveWarning()
    }
  }
  const saveKey=saveSlot(mode)
  const climbStairs=stairAscent()
  const trip=createJourney(source,origin,storage,crypto.getRandomValues(new Uint32Array(1))[0]||178,demo?'all-cards':mode,showSaveNotice,checkPriorCachePose,
    demo?undefined:phase=>buildMap({...data,workshopPhase:phase}),climbStairs.snapshot)
  origin=trip.area(0)
  addEventListener('storage',e=>{
    if(e.storageArea===storage&&(e.key===null||e.key===saveKey&&(!trip.saved||e.newValue===null)))location.reload()
  })
  addEventListener('pageshow',e=>{
    // Back-forward cache can otherwise resurrect an abandoned live arena without
    // reading the checkpoint. Never clear the slot or the previous result.
    if(e.persisted&&storage&&(trip.state.battle||trip.saved!==(storage.getItem(saveKey)!=null)))location.reload()
  })
  mount(origin)
  const [sheets,fieldModel]=await scenery
  for(const [name,sheet] of Object.entries(sheets)){
    const map=tex[name]
    map.image=sheet.image
    // Pass on the loader's switch from decoded pixels to the compact image.
    if(sheet.onUpdate)map.onUpdate=()=>{sheet.onUpdate();map.onUpdate=null;map.image=sheet.image}
    map.needsUpdate=true
  }
  // Her materials are now younger than the wall's. Still draw her before the stones she covers.
  fieldModel?.scene.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=-1})
  // Only the procedural fallback needs the old model's costume texture sheets.
  // Faces, pearl and bow are shared with other actors; keep those available.
  if(!demo&&!fieldModel)Object.assign(tex,await loadTextures(portraitMaps.filter(n=>!sharedPortrait.includes(n))))
  // Don't start another image wave for an attempt whose required data, wall
  // construction or title art failed. The successful title needn't await it.
  // Everybody asks for all of them at once, except a new player on the way to the opening: there
  // a few at a time, the small ones first, and none while a page still lacks its picture. Over
  // HTTP/1.1 all of them together would hold every connection, and the picture would come last.
  const newcomer=trip.awakening&&!demo&&fieldModel&&!params.has('map')
  if(newcomer)lateMaps.sort((a,b)=>b.startsWith('painting')-a.startsWith('painting'))
  // Three small ones keep a slow line busy. A fast one (over 400 bytes a millisecond so far) would
  // idle between them, so it gets the six a browser opens anyway.
  const slow=newcomer&&performance.getEntriesByType('resource').reduce((sum,e)=>sum+e.encodedBodySize,0)<400*performance.now()
  const line=[],late={loading:0,room:()=>newcomer?slow?3:6:Infinity,last(){},
    // Any other way out of the title.
    all(){late.room=()=>Infinity;late.go()},
    go(){
      while(line.length&&late.loading<late.room()){
        late.loading++
        line.shift()(()=>{late.loading--;late.go()})
      }
      if(!line.length&&late.loading<2)late.last()
    }}
  let art=loadTextures(lateMaps,()=>new Promise(start=>{line.push(start);late.go()})).then(ready=>{
    for(const [name,{image}] of Object.entries(ready)){
      tex[name].image=image
      tex[name].needsUpdate=true
    }
    art=null
  })
  // Tours, direct links and the procedural fallback draw them straight away.
  if(demo||!fieldModel||params.has('map'))await art
  else art.catch(e=>{art.failed=true;console.warn('标题之后的贴图读取失败。',e)})
  // Assets can load behind the prompt. Don't run a deep link or open a game menu over it.
  while(phoneRotation.open)await new Promise(resolve=>phoneRotation.addEventListener('close',resolve,{once:true}))
  load.value=55
  let yinling
  const roster=practiceRoster(()=>yinling??=(fieldModel?playableYinling(fieldModel):createYinling(demo?null:tex,kit)))
  const tourFighter=demo&&!standing?await roster.load(demo):null
  const hero=(tourFighter||roster.resident()).avatar
  const standModel=standing?characterModel(demo,hero.root):null
  const lion=demo==='fujino'
  const bladeTour=lion?(await import('./fujino/tour.js')).fujinoTour(standModel,hero,renderer,bladeLabels,()=>sound):
    demo==='sakuya'?(await import('./sakuya.js')).sakuyaTour(standModel,hero,renderer,{kit,slate:tex.slate},bladeLabels):null
  function bladeLabels(){
    body.classList.toggle(demo+'-film',bladeTour.playing)
    caption('demoFight',lion?txt('Greatsword ','大剑演武 ')+bladeTour.number+'/6':txt('Katana ','太刀演武 ')+bladeTour.number+'/5')
    const art=lion?txt('Lion Oath','狮誓破阵'):txt('Thousand Leaves','千叶一闪')
    caption('demoFlourish',bladeTour.playing?txt('Skip','跳过'):bladeTour.loading?txt('Loading…','加载中…'):art)
  }
  // Explicit technical tour only; no roster, campaign, encounter or save entry.
  const combatPreview=demo==='makoto'&&params.get('combatPreview')==='shared'?
    (await import('./standing-combat-preview.js')).standingCombatPreview(standModel,hero):null
  let expression=guest?.firstExpression??1,faceStart=null
  // One second per expression. Play only the authored transition, then hold the pose.
  function poseFace(){
    if(guest.firstExpression)return standModel.sample(guest.clips[expression-1],0)
    if(faceStart===null)return standModel.sample('Idle',motion.checked?time:0)
    const u=motion.checked?min(1,(time-faceStart)/.24):1
    const previous=expression===1?7:expression-2
    standModel.sample('Expressions',u===1?expression-.5:previous+.85+u*(previous===7?.15:.43))
  }
  function faceLabel(){caption('demoFace',combatPreview?combatPreview.label(txt):txt('Expression ','表情 ')+expression+'/8 · E')}
  if(standModel){
    hero.rig.visible=false
    if(guest.firstExpression)poseFace() // Apply the initial expression before the first frame.
    if(!await standModel.start()){standModel.stop();throw Error('Standing model unavailable')}
    const picker=$('quality'),buttons=[$('demoRetry'),$('qualityRetry')]
    let latest
    function status(){
      const ready=standModel.tier===tierFor(picker.value)
      for(const b of buttons){
        b.hidden=ready
        b.disabled=!!latest
        b.textContent=ready?'':latest?txt('Loading model…','模型加载中…'):txt('Model load failed · Retry','模型加载失败 · 重试')
      }
    }
    async function switchModel(){
      // Join the quality selector's request, or retry the same tier after a failure.
      const pending=latest=standModel.refresh()
      status()
      await pending
      if(latest!==pending)return
      latest=null
      status()
    }
    picker.addEventListener('input',switchModel)
    for(const b of buttons)b.onclick=switchModel
    status()
    $('demoFace').onclick=()=>{
      bladeTour?.cancel()
      if(combatPreview){combatPreview.next(time);faceLabel();wake();return}
      expression=expression%8+1
      faceStart=time
      poseFace()
      faceLabel()
    }
    addEventListener('pagehide',e=>{if(!e.persisted){bladeTour?.stop();combatPreview?.stop();standModel.stop()}})
  }
  const blessing=prayerLight(scene)
  const player=V()
  // A saved location or its KO checkpoint can be in another district. A
  // fresh/incompatible slot has no remote dependency. Prime an explicit tour
  // link here too, using the public atlas number rather than the engine ID.
  const initial=[trip.map.area.id,trip.state?.checkpoint?.zone]
  if(!standing&&/^\d+$/.test(params.get('room')||''))initial.push(regions.find(r=>r.number===params.get('map'))?.id)
  // Required title assets and the valid save are already ready. Flatten only
  // the saved districts' import discovery; the same loader still decides success.
  const releaseHints=trip.saved&&!params.has('map')?preloadSavedPainters(trip.map.area.id,trip.state.checkpoint?.zone):null
  try{await Promise.all(initial.map(readPainter))}
  finally{releaseHints?.()}
  while(phoneRotation.open)await new Promise(resolve=>phoneRotation.addEventListener('close',resolve,{once:true}))
  const regionLoading=districtLoading(loading,txt)
  let fieldTime=0
  const events=fieldEvents(scene,trip,kit,tex),foeLabel=$('openingFoe'),foePoint=V()
  const talk=$('talkFujino'),story=$('awakening'),guideNPC=fujino(layer,talk)
  const gunner=juzo(layer,origin.curtain.breach),courtyardMarks=new WeakMap()
  bindPost=next=>gunner.bindWall(next)
  let workshopCinematic=null,workshopLoading=null
  function playWorkshopCue(id,cue,done,failed,signal){
    const request=workshopLoading={skip:false}
    leaveLookout();climbStairs.cancel();gunner.hideForInsert()
    const cues=async()=>{
      try{
        const {createWorkshopCinematics}=await import('./workshop-story-cinematics.js')
        if(signal.aborted||workshopLoading!==request)return
        workshopCinematic??=createWorkshopCinematics({scene,camera,hero,guide:guideNPC,tex,getMap:()=>map})
        workshopLoading=null
        const st=trip.workshopStory
        if(st.applied&&failedWorkshopMount===trip.map){
          // Resume the authoritative landing from the committed receipt, not
          // the starting pose of an interrupted shot (possibly inside rubble).
          player.copy(trip.place);yaw=trip.place.yaw
          hero.root.position.copy(player)
          mount(trip.map);currentRoom=-1;stamp()
        }
        const ok=workshopCinematic.play(cue,{map,player,motion:motion.checked&&!matchMedia('(prefers-reduced-motion: reduce)').matches,signal,
          impactApplied:!!st.applied,juzoArrived:!!st.juzoArrived,
          onImpact(_cue,committed){
            if(!trip.workshopImpact(id,player,yaw))throw Error('剧情地形未能切换')
            // A renderer failure is no longer a failed story transaction.
            committed()
            try{mountArea(trip.map,true);currentRoom=-1;stamp()}
            catch(error){player.copy(trip.place);yaw=trip.place.yaw;throw error}
            return map
          },
          onJuzoArrived(pos){if(!trip.workshopStory.juzoArrived&&!trip.workshopJuzoArrival(pos,yaw))throw Error('重藏尚未穿过实际入口')},
          onError(error){console.warn('Workshop cinematic:',error);failed()},
          onComplete(){done()}
        })
        if(!ok)return failed()
        if(request.skip)workshopCinematic.skip()
      }catch(error){
        if(signal.aborted)return
        if(workshopLoading===request)workshopLoading=null
        console.warn('Workshop cinematic:',error);failed()
      }
    }
    signal.addEventListener('abort',()=>{if(workshopLoading===request)workshopLoading=null},{once:true})
    cues()
    wake()
    return true
  }
  function skipWorkshopCue(){
    if(workshopLoading){workshopLoading.skip=true;return true}
    return workshopCinematic?.skip()||false
  }
  function finishWorkshop(id){
    // Return control facing the open path, including after Skip.
    const target=id==='party-strike'?map.curtain.storyEntrance.cell:id==='astrology-front-strike'?map.zones.get(840).cells[0]:null
    const aim=target&&storyCourtPoints(wallDirections(map,target).get(map.at(player.x,player.z,player.y)),player)?.[0]
    const facing=aim?Math.atan2(aim.x-player.x,player.z-aim.z):null
    if(!trip.workshopContinue(id,player,facing??yaw))return false
    if(facing!==null){yaw=facing;heading=PI-yaw;pitch=-.22}
    play.fieldUI()
    return true
  }
  const atPost=()=>story.open&&story.dataset.shot==='post'
  let actorShot=null
  function playStoryAction(cue,done,signal,progress){
    if(!cue||!motion.checked||matchMedia('(prefers-reduced-motion: reduce)').matches)return false
    // Driver selection belongs to the renderer, not to a room or manuscript.
    // Scripts only declare an actor + exported clip, or a registered authored action.
    const previous=story.dataset.shot,priorCue=story.dataset.postCue
    const position=camera.position.clone(),rotation=camera.quaternion.clone(),fov=camera.fov
    const restore=()=>{
      story.dataset.shot=previous
      if(priorCue===undefined)delete story.dataset.postCue;else story.dataset.postCue=priorCue
      camera.position.copy(position);camera.quaternion.copy(rotation);camera.fov=fov
      camera.updateProjectionMatrix();camera.updateMatrixWorld()
    }
    if(cue.actor==='juzo'&&cue.action==='leave'){
      if(map!==origin||!trip.state.worldState?.flags?.field_post_juzo_departed)return false
      story.dataset.shot='post';story.dataset.postCue='depart'
      signal.addEventListener('abort',restore,{once:true})
      gunner.afterDeparture(done,signal,progress);return true
    }
    if(cue.actor!=='yinling'||typeof cue.clip!=='string'||view!=='walk'||duel.active||ride)return false
    const clip=hero.storyClip?.(cue.clip)
    if(!clip)return false
    const root=hero.root,wasVisible=root.visible,wasAt=root.position.clone(),wasFacing=root.quaternion.clone()
    actorShot={clip,done,progress}
    root.position.copy(player);root.rotation.y=heading;root.visible=true
    story.dataset.shot='actor'
    signal.addEventListener('abort',()=>{
      actorShot=null;clip.stop();root.visible=wasVisible;root.position.copy(wasAt);root.quaternion.copy(wasFacing);restore()
      hero.pose(time,0,0)
      // A parked illustrated page may be transparent. Erase the action's
      // last frame immediately with the original camera and actor placement.
      world.update(camera.position,0,camera,player.y)
      pipeline3d.render(time,player.y,0,2**Number($('ev').value),reflection.checked)
    },{once:true})
    frameStoryActor()
    return true
  }
  function frameStoryActor(){
    // Stay on the actor's current tile. Prefer the front, but do not place the
    // camera through the room's wall when she is standing beside it.
    const pivot=V(player.x,player.y+1.04,player.z)
    let best=0,angle=heading
    for(const offset of [0,.78,-.78,1.57,-1.57,Math.PI]){
      const a=heading+offset
      let n=1
      for(;n<=12;n++){
        const d=n*.23,x=pivot.x+sin(a)*d,z=pivot.z+cos(a)*d
        if(!map.clear(x,z,.17,1.3,player.y)||events.blocks(x,z,pivot))break
      }
      if(n>best){best=n;angle=a}
      if(n>12)break
    }
    const d=Math.max(.35,(best-1)*.23)
    camera.position.set(pivot.x+d*sin(angle),pivot.y+.27,pivot.z+d*cos(angle))
    camera.fov=50;camera.lookAt(pivot);camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  scene.add(hero.root)
  hero.root.traverse(o=>o.layers.enable(2))
  // The renderer has updated bone matrices before building the mirror list.
  let clipMirror,mirrorRevision
  const updateHeroMirror=scene.onBeforeRender=(renderer,scene,view)=>{
    if(view.layers.mask!==4||!hero.root.visible)return
    if(map.vintage){
      if(mirrorRevision!==hero.modelRevision){clipMirror?.(null);clipMirror=null;mirrorRevision=hero.modelRevision}
      clipMirror??=reflectionBounds(hero.root)
      clipMirror(view)
    }else if(clipMirror){
      clipMirror(null)
      clipMirror=null
    }
  }
  const ambient=new T.HemisphereLight(0xd5e8ff,0xbb7d7a,.92)
  const key=new T.DirectionalLight(0xffe1d3,1.96)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFSoftShadowMap
  key.castShadow=true
  Object.assign(key.shadow,{bias:-.00023,normalBias:.0014,intensity:.66})
  key.shadow.mapSize.set(1024,1024)
  Object.assign(key.shadow.camera,{left:-1.16,right:1.16,top:1.16,bottom:-1.16,near:.1,far:5})
  key.shadow.camera.updateProjectionMatrix()
  const rim=new T.DirectionalLight(0xa8dfff,2.1)
  const fill=new T.DirectionalLight(0x9ebfea,.77)
  const lamp=new T.PointLight(0xffb16a,0,4,2)
  const nearby=new T.PointLight(0xffad63,0,5,2)
  scene.add(nearby)
  scene.add(ambient,key,rim,fill,lamp,key.target,rim.target,fill.target)
  const pipeline3d=pipeline(renderer,scene,camera,lights,(sun,draw)=>
    world.renderMasonrySun?world.renderMasonrySun(sun,draw):draw(),updateHeroMirror)
  load.value=81
  const audio=ambience($('bgm'))
  const musicBox=$('musicBox'),music=bindMusicBox(txt,storage)
  const held=new Set()
  const isShift=code=>code==='ShiftLeft'||code==='ShiftRight'
  const motion=$('motion'),reflection=$('reflection'),quality=$('quality')
  const reflectionKey='eclipse.moonlit.wet-reflections'
  try{reflection.checked=storage?.getItem(reflectionKey)==='on'}catch{}
  const distance=$('cameraDistance'),distanceKey='eclipse.moonlit.camera.distance'
  function setDistance(value,save=true){
    if(!Number.isFinite(value))return
    distance.value=value.toFixed(2)
    distance.nextElementSibling.value=distance.valueAsNumber.toFixed(2)+' m'
    if(save){
      customDistance=true
      try{storage?.setItem(distanceKey,distance.value)}catch{}
    }
  }
  try{
    const saved=Number(storage?.getItem(distanceKey))
    if(saved>=+distance.min&&saved<=+distance.max){customDistance=true;setDistance(saved,false)}
  }catch{}
  if(!customDistance)setDistance(5.4,false)
  // 玩家自己选过就听玩家的，没选过才跟随系统的减少动态效果。
  const motionKey='eclipse.moonlit.camera.sway'
  motion.checked=!reduced
  try{const saved=storage?.getItem(motionKey);if(saved==='on'||saved==='off')motion.checked=saved==='on'}catch{}
  let entrance=null,vista=null,time=0,view='title',yaw=.72,pitch=0,heading=0,portraitDistance=.864,shoulder=.38,freeFov=52
  let look=0,nod=0,turn=0,velocity=V(),currentRoom=-1,currentFloor=1,intent=0,walkSpeed=0,light=false,sprint=false,touchSprint=false,portrait=false
  let last=performance.now(),running=true,parked,freeArea,toastTimer,quietTimer,sound=false,showingFlourish=false
  let boom=1,stairBoom=1,stairLift=0
  const stick={x:0,z:0}
  const forward=()=>V(sin(yaw),0,-cos(yaw)),right=()=>V(cos(yaw),0,sin(yaw))
  const duel=createDuel({scene,camera,hero,world,lights,tex,audio,motion,trip,distance,renderer,audible:()=>sound,guide:guideNPC,postGunner:gunner,takeCourtBoss:events.takeCourtBoss})
  let play,conversation,stopAtPrayerExit
  const titleSave=$('titleSave'),retiredDialog=$('retiredSaveGate')
  const retiredGate=bindRetiredSaveGate(retiredDialog,txt,()=>window.localStorage,()=>$('play').focus({preventScroll:true}))
  const tempest=$('tempest')
  const covered=()=>tempest.open||regionLoading.active||phoneRotation.open||story.open||titleSave.open||retiredDialog.open
  const paused=()=>covered()||musicBox.open||prefs.open||chart.open||liftMenu.open||$('satchel').open||$('sparring').open||$('practiceCharacters').open||$('mirrorChoice').open
  let tour=null
  const direct=$('direct')
  const persist=()=>{if(trip.pendingSettlement)return trip.retrySettlement();if(!failedWorkshopMount&&!workshopLoading&&!workshopCinematic?.active&&!tour&&trip.active&&view==='walk'&&!duel.active&&(!ride||ride.turnback))trip.save(player,yaw)}
  addEventListener('pagehide',persist)
  const reset=(saved,area=trip.map,boundary=false)=>{
    climbStairs.cancel()
    if(boundary)mountArea(area,false,true)
    else mount(area)
    vista=null
    yaw=saved.yaw
    const entry=map.at(saved.x,saved.z,saved.y)
    // Only a tour or jump may choose a nearby landing. Saves must be exact.
    if(saved!==trip.place&&(map.chapel||map.clock)&&entry&&!entry.step&&!map.clear(saved.x,saved.z,.29,0,saved.y)&&map.clear(entry.x,entry.z,.29,0,entry.h))
      saved={...saved,x:entry.x,y:entry.h,z:entry.z}
    const lookout=map.survey&&entry===entry?.zone.center&&map.survey.views[entry?.id]
    pitch=map.survey?(lookout&&cos(yaw-lookout[0])>.94?lookout[1]:.025):map.curtain?(entry?.zone?.grotto?.015:.095):map.area.id===1?.038:-.068
    if(entry?.id===85&&map.curtain?.story?.royal)pitch=-.22
    if(map.chapel&&entry?.id===1&&cos(yaw)>.4)pitch=.22
    if(map.area.id===1){
      if(entry?.id===0)pitch=.11
      if([1,20,43,69,70,78,80,81].includes(entry?.id)&&cos(yaw)>.4)pitch=.22
      if(entry?.zone?.district===4)pitch=-.035
      if(entry?.id===205)pitch=0
      if(entry?.id===213)pitch=-.21
      if([224,227,254,260].includes(entry?.id))pitch=.28
      if([86,87,92,93,270,302].includes(entry?.id))pitch=.19
    }
    heading=PI-yaw;shoulder=.384;boom=stairBoom=1;stairLift=0
    if(saved===trip.place)player.copy(saved)
    else if(entry&&!entry.step&&(map.keep||map.archive||map.skybridge||map.vintage||map.area.id===1&&entry.zone)&&
      !map.clear(saved.x,saved.z,.29,0,saved.y)&&map.clear(entry.x,entry.z,.29,0,entry.h))
      player.set(entry.x,entry.h,entry.z)
    else player.set(saved.x,map.floor(saved.x,saved.z,false,saved.y),saved.z)
    velocity.setScalar(0);walkSpeed=intent=turn=0;portrait=false;entrance=null
    currentRoom=-1;stamp()
  }
  // The opening covers the whole view, so read it while the late sheets arrive, then Fujino. Its own
  // pictures come first. Leaving waits for all of them, but never past the moment the opening would
  // have ended had it only begun once the sheets were in: take off the time its pictures held those
  // up, and the round trips lost in the change.
  let guideArrives=null,leaving=false
  function openEarly(){
    const opened=performance.now(),sheets=art
    leaving=false
    // Several connections share the line. A single one sends the pictures first.
    const shared=/^http\/1/.test(performance.getEntriesByType('navigation')[0]?.nextHopProtocol)
    let landed,busy=0,seen=opened,guide
    const watch=setInterval(()=>{
      if(!story.open)return clearInterval(watch)
      const now=performance.now(),pictures=conversation.unfinished()
      if(pictures&&!landed)busy+=(now-seen)*(shared?pictures/(pictures+late.loading):1)
      seen=now
      late.go()
    },50)
    late.room=()=>regionLoading.active?6:conversation.unfinished()?0:3
    late.last=()=>{
      // On a shared line she would slow the last sheets, and the player already waits for those.
      if(guide||shared&&leaving&&!landed)return
      // Behind the last sheet too, or one connection would send her first and hold up the walk.
      behind.priority='low'
      guide=guideNPC.arrive()
      if(leaving)delete behind.priority
    }
    const arrived=sheets.then(()=>{landed=performance.now();late.last();startWalk();return guide})
    guideArrives=()=>{
      const read=performance.now()-opened
      return sheets.then(()=>Promise.race([arrived,new Promise(done=>setTimeout(done,landed+read-busy-300-performance.now()))]))
    }
    arrived.then(()=>guideArrives=null,()=>{}).then(()=>delete behind.priority)
    conversation(false,true)
    late.go()
  }
  function waitForGuide(resume,cancelled){
    if(!guideArrives)return false
    if(!regionLoading.active){
      leaving=true
      delete behind.priority
      regionLoading.wait(guideArrives(),()=>{guideArrives=null;resume()},'',()=>{leaving=false;cancelled?.()})
      late.go()
    }
    return true
  }
  function startWalk(){
    if(trip.awakening&&art&&!story.open)return openEarly()
    if(trip.awakening){
      guideNPC.prepare()
      conversation()
      turned()
      return rehearseGuide(0)
    }
    resumeWalk()
  }
  // Fujino and the first enemy are first seen in the frame after the opening closes. Get her model ready
  // behind it, a little at a time, then the enemy's sheets: one for each pause in the reading.
  let readAt=0,sent=false
  const turned=()=>{readAt=performance.now();sent=false}
  for(const type of ['pointerdown','keydown','click'])story.addEventListener(type,turned,true)
  function rehearseGuide(wait){
    setTimeout(()=>{
      const sheets=trackFoeSheets(tex)
      if(!running||!story.open)return sheets.drop()
      if(document.hidden||prefs.open||renderer.getContext().isContextLost()){
        sheets.drop()
        return rehearseGuide(150)
      }
      const busy=guideNPC.dressed&&pipeline3d.rehearse(guideNPC.stand)
      const quiet=guideNPC.dressed&&!busy&&!sent&&performance.now()-readAt>=900&&!navigator.scheduling?.isInputPending?.()
      const sheet=quiet&&sheets.next()
      if(sheet?.isTexture){renderer.initTexture(sheet);sent=true}
      rehearseGuide(busy||sheet?16:150)
    },wait)
  }
  function resumeWalk(newGame=false,teach=false){
    const saved=trip.begin({newGame,teach})
    if(!trip.active)return title()
    if(map!==trip.map||yaw!==saved.yaw||!player.equals(saved))reset(saved)
    play.fieldUI()
    if(trip.state.battle||trip.receipt||trip.state.gameOver)play.begin()
    else if(!trip.encounterReady){
      if(trip.workshopPending)conversation.workshop(trip.workshopPending)
      else conversation.altar()
      play.settleDeck() // practice can end at the title instead of the editor
      if(!newGame&&trip.stairAscent&&stairAllowed()&&climbStairs.restore(map,player,trip.stairAscent)){
        heading=climbStairs.heading
      }
    }
  }
  const active=k=>held.has(k)?1:0
  function hint(text,duration=1900){
    caption('toast',text)
    $('toast').classList.add('show')
    clearTimeout(toastTimer)
    toastTimer=setTimeout(()=>$('toast').classList.remove('show'),duration)
  }
  const arrivalHint=text=>{if(!trip.guardAlerted)hint(text)}
  function wake(){
    body.classList.remove('faded')
    clearTimeout(quietTimer)
    quietTimer=setTimeout(()=>body.classList.add('faded'),5500)
  }
  const compactHUD=()=>(map.area.id<=1||map.survey)&&innerWidth<480
  function locationText(short=compactHUD()){
    const here=map.zones.get(currentRoom),district=regions[here?.outpost?.area]||map.area
    const area=view==='free'?txt('Free camera','自由镜头'):(short?'':txt('Area ','区域 '))+district.number
    caption('modeLabel',demo?(txt(guest.english||demo,guest.name)+txt(' · No save',' · 试演不存档')):area+(currentRoom===-1?'':' / '+floorLabel(currentFloor,map.curtain&&here))+(view==='free'?'':' · '+txt(district.en,district.name)))
    caption('room',currentRoom===-2?txt('Lift tower',map.area.tower):here?(cn?here.name:here.en):txt('Outer skies','外城上空'))
  }
  function stamp(short){
    const focus=view==='free'?camera.position:player
    const height=focus.y-(view==='free'?1.47:0)
    const tile=map.at(focus.x,focus.z,height)
    const id=tile?.tower?-2:tile?.id??-1
    const floor=floorAt(map,tile,focus.x,focus.z,height)??1
    $('minimap').hidden=id===-1
    if(currentRoom!==id||currentFloor!==floor){currentRoom=id;currentFloor=floor;locationText(short);wake()}
  }
  function syncSprint(){ $('run').setAttribute('aria-pressed',String(view==='free'?touchSprint:sprint)) }
  function setView(mode,short){
    if(mode!=='walk'){climbStairs.cancel();entrance=null;leaveLookout()}
    view=mode
    if(mode==='title')sprint=touchSprint
    syncSprint()
    body.dataset.view=tour&&mode==='walk'?'tour':mode
    body.classList.remove('quiet','faded')
    clearTimeout(toastTimer)
    $('toast').classList.remove('show')
    held.clear()
    velocity.set(0,0,0)
    stick.x=stick.z=0
    turn=walkSpeed=intent=0
    stamp(short)
    locationText(short)
    controls()
    wake()
  }
  function cover(){
    $('play').disabled=trip.blocked&&!trip.readFailed
    const needRetired=!demo&&retiredGate.needed
    $('play').lastElementChild.textContent=trip.readFailed?txt('Check saves','检查存档'):trip.blocked?txt('Save protected','已保护存档'):trip.cacheSaveDeletion?txt('Delete incompatible save','删除不兼容旧档'):trip.incompatible?txt('New game','开始新游戏'):
      trip.saved?txt('Continue','继续冒险'):txt('Enter as Yinling','扮演银绫')
    $('campaignModeDetail').classList.toggle('incompatible',trip.incompatible||trip.blocked||needRetired)
    caption('campaignModeDetail',trip.blocked&&!trip.readFailed?txt(...trip.saveNotice):
      needRetired?txt('Check and remove incompatible old saves before entering.','进入前须检查并删除不兼容旧档。'):
      trip.readFailed?txt('Local save could not be read. Check storage access and retry.','无法读取本机存档，请检查存储权限后重试。'):
      trip.legacyBattle?txt('Older in-battle save: this fight resumes from its original snapshot until victory or defeat. Later fights restart before combat.','旧版战斗档：本场暂从原快照继续，胜负结算后转用战前存档。'):
      trip.encounterReady?txt('Continue before the encounter, with your original resources and opponent.','继续将回到战前，保留原资源和同一场遭遇。'):
      trip.cacheSaveDeletion?txt('Workshop floor changed. You must delete this mode’s incompatible save before starting a new game. Other saves and backups are kept.','工坊地形已更新。须删除本模式不兼容的旧主档才能开始新游戏；其他存档及备份会保留。'):
      trip.replacing?txt('Incompatible save. In a new game, taking the blade or skipping replaces it.','存档不兼容。开始新游戏后，接刀或跳过开场将覆盖此档。'):
      trip.incompatible?
      txt('Old save kept. Cannot continue. Choose New game.','旧档不兼容，已保留。请选择「开始新游戏」。'):
      mode==='challenge'?txt('Start with Oboro · separate save','胧月流起步 · 独立存档'):
        txt('Full card library · separate save','完整卡库 · 独立存档'))
  }
  function leaveTour(){
    bladeTour?.stop()
    combatPreview?.hide()
    tour?.actor?.hide()
    caption('leaveTour',txt('End tour','结束参观'))
    tour=null
    $('demoFace').hidden=$('leaveTour').hidden=$('guestPractice').hidden=$('demoFight').hidden=$('demoFlourish').hidden=$('demoTempest').hidden=$('demoTrueTempest').hidden=true
  }
  function title(){
    if(demo)return location.replace(campaignURL(mode))
    if(trip.pendingSettlement&&!trip.retrySettlement()){hint(trip.error);return}
    if(trip.active&&trip.state.battle)return location.reload() // do not Continue a parked in-memory turn
    persist()
    if(duel.active)play.end()
    leaveTour()
    workshopCinematic?.dispose();workshopCinematic=null
    mount(trip.area(0))
    player.copy(birth)
    light=false
    $('fire').setAttribute('aria-pressed','false')
    portrait=false
    setView('title')
    cover()
  }
  function waitForArt(resume,cancelled){
    if(!art)return false
    if(!story.open)late.all()
    if(!regionLoading.active)regionLoading.wait(art,resume,'',cancelled)
    return true
  }
  function enter(){
    // Recheck right before each normal entry (including an art-loading resume).
    // Preview/tour routes don't enter or write a campaign.
    if(!demo){
      if(trip.blocked&&!trip.readFailed)return
      if(!retiredGate.allow(enter))return
      // A failed initial native storage read must be retried through normal boot,
      // not by starting a journey which captured an unavailable/stale store.
      if(!storage||trip.readFailed)return location.reload()
      try{trip.refreshLegacyNotice()}catch{return location.reload()}
      cover()
    }
    if(trip.blocked||(!trip.awakening||art?.failed)&&waitForArt(enter))return
    if(!trip.checkArrival(mount))return title()
    if(trip.cacheSaveDeletion){
      if(!window.confirm(txt(
        'Permanently delete this mode’s incompatible save and start a new game? Its backup, the other mode and settings are kept. Cancel stays at the title.',
        '永久删除本模式不兼容的旧主档，并开始新游戏？此档备份、另一模式及设置会保留；取消则留在标题页。')))return
      if(!trip.deleteCacheSave())return cover()
      cover()
    }
    if(trip.replacing&&!window.confirm(txt(
      'Replace this mode’s unreadable save when you take the blade or skip the opening? Backups and older saves are kept.',
      '接刀或跳过开场时将覆盖本模式无法继续的存档。旧版存档和备份会保留。确认开始新游戏？')))return
    if(motion.checked&&view==='title'&&!trip.awakening)entrance={clock:0,position:camera.position.clone(),rotation:camera.quaternion.clone(),heading,fov:camera.fov}
    yaw=0;pitch=.095;heading=PI-yaw;shoulder=.384
    portrait=false
    setView('walk',compactHUD())
    startWalk()
    if(!paused())graphics.focus({preventScroll:true})
  }
  function free(){
    if(climbStairs.active)return
    if(view==='free')return title()
    if(waitForArt(free))return
    trip.suspend()
    if(view==='title')heading=hero.root.rotation.y
    freeArea=map
    leaveTour()
    freeFov=+$('lens').value
    setView('free')
    // Space raises the camera even before the launch button loses focus.
    graphics.focus({preventScroll:true})
  }
  function closeup(figure=false){
    if(view==='free')return title()
    leaveLookout()
    entrance=null
    if(tour?.standing&&demo!=='makoto'){
      portrait=figure||portrait==='close'?'figure':'close'
      yaw=-heading
      portraitDistance=portrait==='close'?.64:3.57
    }else{
      portrait=figure||portrait==='close'?'figure':portrait==='figure'?false:'close'
      yaw=portrait?-heading-(portrait==='close'?.19:.027):PI-heading
      portraitDistance=portrait==='close'?.864:3.28
    }
    pitch=portrait?-.021:-.068
    shoulder=portrait?0:.384
    // Start the requested close-up while a long frame is still rendering.
    if(view==='walk'&&!ride&&!tour?.actor&&!tour?.standing&&!duel.active)hero.detail?.(!!portrait)
    wake()
  }
  let trail,showRoute=true
  const radar=minimap(trip)
  const gates=()=>map.curtain?map.curtain.revision:map.vintage?
    (trip.state.roomExploration?.cellar||0)|(map.vintage.home.open?8192:0):
    (trip.state.roomExploration?.[map.survey?.key||(map.chapel?'chapel':'avenueGates')]||0)+(map.routeRevision?.()||0)*65536
  const treeState=()=>map.avenuePlan?avenueTreeRevision(trip.state):gates()
  const direction=document.createElement('button')
  direction.id='wallGuide'
  direction.hidden=true
  const arrow=document.createElement('span'),targetName=document.createElement('span')
  arrow.textContent='↑'
  direction.append(arrow,targetName,' ×')
  direction.onclick=()=>{showRoute=false;trail=null;direction.hidden=true}
  body.append(direction)
  let guideBearing
  function aimGuide(bearing){
    if(bearing===guideBearing)return
    if(bearing===null)arrow.textContent='◈'
    else if(guideBearing===null)arrow.textContent='↑'
    arrow.style.transform=bearing===null?'none':'rotate('+bearing+'rad)'
    guideBearing=bearing
  }
  function guide(){
    if(trail&&trail.map!==map)trail=null
    // Arriving is not praying: hold this goal on the shrine tile and restore
    // its arrow if the player steps away, even across a saved Continue.
    const praying=map===origin&&view==='walk'&&!tour&&!!trip.waitingPrayer
    if(praying){
      const target=origin.zones.get(0).cells[0]
      if(!trail?.prayer)trail={map,target,prayer:true}
    }else if(trail?.prayer)trail=null
    if(direction.disabled!==praying){
      direction.disabled=praying
      direction.lastChild.nodeValue=praying?'':' ×'
    }
    const t=map.at(player.x,player.z,player.y)
    const hint=arrivalHint // a route arrival must not replace an active guard warning
    if((map.curtain||map.avenuePlan)&&showRoute&&(!trail||trail.auto)&&!tour&&view==='walk'){
      const target=map.avenuePlan?(map.routeTarget?map.routeTarget(t):map.zones.get(trip.state.bosses['1:44']?43:44).center):trip.lessonPost||wallTarget(map,trip.state,t)
      if(target!==trail?.target)trail=target?{map,target,auto:true}:null
    }
    if(map.vintage&&showRoute&&(!trail||trail.auto)&&!tour&&view==='walk'){
      const {pressure,tide,home,crossing}=map.vintage
      const early=(!crossing.open||!map.avenue.outerGate.open)&&trip.state.roomExploration.rooms['9:15']?.visited[tide.trigger.cell]
      const target=!t||t.zone.outpost||tide.open?null:!pressure.open?pressure.trigger:
        early&&home.open?map.ports[0].cell:tide.trigger
      if(target!==trail?.target)trail=target?{map,target,auto:true}:null
    }
    if(!trail||view!=='walk'||tour||duel.active||vista||ride){
      if(!direction.hidden)direction.hidden=true
      return
    }
    const state=treeState()
    if(state!==trail.state||map.avenuePlan&&trail.run!==trip.runGeneration){
      trail.tree=wallDirections(map,trail.target)
      trail.state=state
      trail.run=trip.runGeneration
    }
    const path=trail.tree.get(t)
    const detour=map.curtain?storyCourtPoints(path,player):null
    const hidden=detour!==null?!detour.length:!path?.to
    if(direction.hidden!==hidden)direction.hidden=hidden
    if(hidden){
      if(path&&!trail.auto&&!trail.prayer){trail=null;hint(txt('Arrived','已到达')+' · '+txt(t.zone.en,t.zone.name))}
      return
    }
    const {to,steps}=path
    if(detour){
      const aim=detour[0]
      aimGuide(Math.atan2(aim.x-player.x,player.z-aim.z)-yaw)
      let metres=0,prev=player
      for(const p of detour){metres+=Math.hypot(p.x-prev.x,p.z-prev.z);prev=p}
      const label=path.storyDetour.exit?txt('Royal gate breach','王家工坊门旁缺口'):
        path.storyDetour.meet?txt('Forecourt','广场中央'):txt('Observatory entrance','占星工坊入口')
      const tag=label+' · '+Math.round(metres)+' m'
      if(tag!==targetName.textContent)targetName.textContent=tag
      return
    }
    const segment=flightGuide(t,to,player)
    if(segment){const {flight:crossing,point:goal}=segment
      aimGuide(Math.atan2(goal.x-player.x,player.z-goal.z)-yaw)
      const tag=txt('Follow the gallery',crossing.kind==='stair'?'贴墙行走 · 双折便道':'沿断梁或斜坡行走')
      if(tag!==targetName.textContent)targetName.textContent=tag;return
    }
    if(t.drop===to||t.transfer?.to===to||t.mirror?.end===to||Math.abs(t.h-to.h)>rise+.1&&!map.survey){
      const lip=dropGuide(t,to,player)
      aimGuide(lip&&Math.hypot(lip.x-player.x,lip.z-player.z)>.12?Math.atan2(lip.x-player.x,player.z-lip.z)-yaw:null)
      const tag=t.ruinDrop?.to===to?txt('Drop to the landing below',t.ruinDrop.name):t.drop===to?txt('Drop to the roof','跳到占星工坊天台'):t.mirror?.end===to?txt('Use mirror','穿过镜门'):txt('Use ladder','使用悬梯')
      if(tag!==targetName.textContent)targetName.textContent=tag
      return
    }
    const aim=map.curtain?wallAim(player,t,to):to
    aimGuide(Math.atan2(aim.x-player.x,player.z-aim.z)-yaw)
    const z=trail.target.zone
    // The lifting bridge has a route node on each bank, none in the middle.
    const metres=path.metres==null?steps*span:trail.tree.get(to).metres+Math.hypot(to.x-player.x,to.z-player.z,to.h-player.y)
    const goal=trail.target===map.curtain?.ruins?.forge.watch?txt('Upper gallery','上层回廊'):
      trail.target===map.curtain?.breach.trigger&&trip.state.roomExploration.gateTalk&&knowsJuzo(trip.state)&&!trip.state.worldState?.flags?.field_post_juzo_departed?txt('Juzo','重藏'):
      trail.target===map.curtain?.winch.exit.other?txt('Barracks Gate','军营正门'):
      trail.target===map.curtain?.outer.back&&trail.auto?txt('Fujino','藤乃'):txt(z.en,z.name)
    const tag=goal+' · '+Math.round(metres)+' m'
    if(tag!==targetName.textContent)targetName.textContent=tag
  }
  function viewFromRampart(){
    const id=trip.state.node
    if(view!=='walk')return
    const t=map.at(player.x,player.z,player.y)
    if(t?.id!==id)return
    if(map.curtain){
      if(vista)return {label:txt('Look back','收回视线'),looking:true}
      const vistaRuin=ruinLookout(t);if(vistaRuin)return {label:txt(vistaRuin.en,vistaRuin.zh),target:vistaRuin.target}
      const shot=wallLookout(t.zone)
      if(shot)return {label:txt(shot.en,'眺望'+shot.name),target:shot.target}
      return
    }
    if(map.keep){
      if(vista)return {label:txt('Look back','收回视线'),looking:true}
      const gallery=id===0&&!t.j&&[1,2].includes(Math.abs(t.i))
      if(t!==t.zone.center&&!gallery)return
      if(gallery||id===4||id===57)return {label:txt('Chapel','回望礼拜堂'),target:{x:0,focus:196,z:-406}}
      if(id===17||id===26)return {label:txt('Spire','仰望主塔尖顶'),target:{x:-471.2,focus:1008,z:-1238}}
      if([15,21,37,39,50].includes(id))return {label:txt('Clock','眺望时计塔'),target:towerSite(map.avenue,false)}
      return
    }
    if(map.chapel&&[24,66,104].includes(id)){
      if(vista)return {label:txt('Look back','收回视线'),looking:true}
      const [name,en,x,focus,z]=wallViews[{24:232,66:410,104:494}[id]]
      return {label:txt(en,'眺望'+name),target:{x,focus,z,rose:id===104}}
    }
    if(map.vintage){
      if(vista)return {label:txt('Look back','收回视线'),looking:true}
      // Lean over the handrail. Both sights use the actual crossing, so a
      // player can trace the worker's path to the far shore from either level.
      const sight=(en,name,eye,a)=>({label:txt(en,name),target:{eye,x:a.x,z:a.z,focus:a.h+1.5,shaft:true}})
      if(id===121&&[36,37,38,42,43,44].includes(t.j)){
        const west=t.j<40
        return sight('Look down','俯瞰井底',V(t.x+(west?-3.98:3.98),t.h+1.78,t.z-.81),
          map.zones.get(west?97:9).center)
      }
      if(id===3&&t.j===34&&t.i<=-2&&t.i>=-5)
        return sight('Look up','仰望悬槽梁',V(t.x,t.h+1.77,t.z-3.4),map.zones.get(121).center)
      if(id===101&&t===t.zone.center)
        return sight('Look beneath','俯看断桥',V(t.x+4.4,t.h+1.8,t.z-2.8),map.zones.get(104).center)
    }
    if(map.vintage&&[27,30,59,131,139].includes(id)){
      const [name,en,x,focus,z]=wallViews[{27:283,30:232,59:410,131:232,139:410}[id]]
      return {label:txt(en,'眺望'+name),target:{x,focus,z}}
    }
    if(!map.avenuePlan||![78,80,81].includes(id))return
    if(vista&&(id!==78||!vista.west))return {label:txt('Look back','收回视线'),looking:true}
    const west=id!==81&&!vista
    return {label:west?txt('Throne','仰望王座'):txt('Clock','仰望钟盘'),west}
  }
  function leaveLookout(){
    if(!vista)return
    vista=null
    play.fieldUI()
  }
  const stairContext=()=>view==='walk'&&trip.active&&!tour&&!demo&&!ride&&!duel.active&&!standModel&&!atPost()&&!story.open&&!regionLoading.active
  const stairAllowed=()=>stairContext()&&!paused()&&!vista&&!portrait
  const stairLead=1.38,stairClearance=.30
  // Check the authored footprint at the player's level, not an entire stair tile.
  function flightAt(s,margin){
    const x=player.x-s.x,z=player.z-s.z,along=x*s.dx+z*s.dz
    return along>=-s.length-margin&&along<=margin&&Math.abs(x*s.dz-z*s.dx)<=s.width/2+margin&&
      Math.abs(player.y-lerp(s.h,s.base,clamp(-along/s.length)))<=.27
  }
  function atFlight(tile,margin){
    return tile?.step&&flightAt(tile.step,margin)||tile?.steps?.some(s=>flightAt(s,margin))
  }
  // Ease in over the lip, retaining the shoulder shot across short landings.
  function flightFraction(s,x,z,eye,backY){
    if(!flightAt(s,stairLead))return 1
    const grade=(s.h-s.base)/s.length,axis=x*s.dx+z*s.dz,up=axis*grade
    const px=player.x-s.x,pz=player.z-s.z,along=px*s.dx+pz*s.dz
    const across=px*s.dz-pz*s.dx,half=s.width/2,side=Math.abs(across)
    const blend=(1-fade(along,-.64,stairLead))*(1-fade(side,half-.20,half+.23))
    const room=eye-player.y-stairClearance+grade*max(0,-s.length-along-.30)
    const need=up+eye-backY
    let t=up>0&&need>room?lerp(1,room/need,blend):1
    // As the arm turns out across a low side, stay on this side of the rail
    // rather than letting it expand behind the wall and retract all at once.
    const drift=x*s.dz-z*s.dx,sign=Math.sign(drift)
    const edge=sign?(sign*half-across)/drift:1
    const run=along+edge*axis
    if(edge>0&&edge<1&&run<=0&&run>=-s.length&&half-side<.90&&flightAt(s,.28)){
      const ex=player.x+x*edge+s.dz*sign*.16,ez=player.z+z*edge-s.dx*sign*.16
      const drop=s.h+run*grade-cameraFloor(ex,ez,player.y)
      const sideways=axis<0?fade(Math.abs(drift),-.65*axis,-1.4*axis):1
      const reserve=sideways*(1-fade(half-side,.45,.90))*fade(drop,.22,.58)
      t=min(t,lerp(1,edge,reserve))
    }
    return t
  }
  function stairFraction(tile,x,z,eye,backY){
    if(tile?.step)return flightFraction(tile.step,x,z,eye,backY)
    let t=1
    if(tile?.steps)for(const s of tile.steps)t=min(t,flightFraction(s,x,z,eye,backY))
    return t
  }
  // Anticipate the solid deck just outside a stair rail before the camera reaches it.
  function ledgeHeight(s,x,z,shoulder,face){
    if(!flightAt(s,.29))return -Infinity
    const px=x-s.x,pz=z-s.z,along=px*s.dx+pz*s.dz,across=px*s.dz-pz*s.dx
    const gap=s.width/2-Math.abs(across)
    if(gap>.92||gap<-.08||along>0||along<-s.length)return -Infinity
    const margin=(gap+.08)*Math.sign(across),tx=x+s.dz*margin,tz=z-s.dx*margin
    if(!map.at(tx,tz,player.y))return -Infinity
    const plane=lerp(s.h,s.base,-along/s.length)
    const rise=max(0,map.floor(tx,tz,false,player.y)-plane)
    const level=plane+stairClearance+rise*(1-fade(gap,.04,.92))
    if(shoulder===undefined)return level
    // Keep the shoulders in view until solid ground is immediately beside the lens.
    return min(level,lerp(shoulder,face,1-fade(gap,.02,.20)))
  }
  function sideHeight(tile,x,z,shoulder,face){
    if(tile?.step)return ledgeHeight(tile.step,x,z,shoulder,face)
    let y=-Infinity
    if(tile?.steps)for(const s of tile.steps)y=max(y,ledgeHeight(s,x,z,shoulder,face))
    return y
  }
  function cameraFloor(x,z,y){
    return map.at(x,z,y)?map.floor(x,z,false,y):-Infinity
  }
  function frameStair(dt,here,front,rear,onFlight,pivot,sway,elevation){
    const back=camera.position,eye=player.y+1.69+sway
    const x=back.x-player.x,z=back.z-player.z
    let t=min(stairFraction(here,x,z,eye,back.y),stairFraction(front,x,z,eye,back.y),stairFraction(rear,x,z,eye,back.y))
    const framing=onFlight||t<1
    if(!framing&&stairBoom>=.999&&stairLift<=.001){stairBoom=1;stairLift=0;return}
    const side=(cx,cz,h,a)=>max(sideHeight(here,cx,cz,h,a),sideHeight(front,cx,cz,h,a),sideHeight(rear,cx,cz,h,a))
    if(framing){
      // Leave enough room for the upper body as the arm clears a raised side deck.
      const tx=player.x+x*t,tz=player.z+z*t
      const rise=max(cameraFloor(tx,tz,player.y)+stairClearance,side(tx,tz))-lerp(eye,back.y,t)
      t=min(1,t+.9*clamp(rise-.045)/max(.15,Math.hypot(x,z)))
    }
    // Settle the distance in both directions; fit() still enforces real obstacles immediately.
    stairBoom=lerp(stairBoom,t,response(dt,t<stairBoom?12:6))
    const depth=max(0,z*cos(yaw)-x*sin(yaw))
    const screen=Math.tan(camera.fov*PI/360)
    // Translate the boom, not the chosen angle. A nearby ledge may only
    // lift the view within its lower screen edge, including at narrow FOV.
    const lowerRay=p=>depth*Math.tan(min(1.50,Math.atan(p*screen)-elevation))
    const shoulders=lowerRay(.90),face=lowerRay(.98)
    const height=(u,h,ray)=>max(lerp(eye,back.y,u),player.y+h+sway+ray*u)
    const clear=(x,y,z)=>map.clear(x,z,.24,y-player.y,player.y)&&!events.blocks(x,z,pivot)
    const cutaway=!clear(back.x,back.y,back.z)
    function fit(u){
      const px=player.x+x*u,pz=player.z+z*u,baseY=lerp(eye,back.y,u)
      const floor=cameraFloor(px,pz,player.y)+stairClearance
      const crown=height(u,1.66,face),shoulder=height(u,1.40,shoulders)
      // Predict a raised side deck at this candidate only; don't carry a lift
      // computed for another, blocked position to the final camera.
      const solid=max(0,floor-baseY)
      const target=framing?max(solid,side(px,pz,shoulder,crown)-baseY):0
      const lift=lerp(stairLift,target,response(dt,target>stairLift?20:6))
      let y=min(crown,baseY+min(lift,stairLift+7.2*dt))
      // A high floor is not permission to teleport above it. If it can't be
      // cleared this frame, find a nearer legal position instead.
      if(framing&&floor<=baseY+stairLift+12.6*max(dt,1/60))y=max(y,floor)
      const above=cameraFloor(px,pz,y+.28)
      const cap=above>floor?min(crown,above-stairClearance):crown
      y=min(y,cap)
      if(y<floor-1e-6)return false
      if(!cutaway&&!clear(px,y,pz)){
        // Clear low rails without crossing them or collapsing the boom.
        let lo=y,hi=min(cap,y+.36)
        const raisedCap=cameraFloor(px,pz,hi+.28)
        if(raisedCap>floor)hi=min(hi,raisedCap-stairClearance)
        if(hi<=lo||!clear(px,hi,pz))return false
        for(let i=0;i<4;i++){
          const mid=(hi+lo)*.5
          if(clear(px,mid,pz))hi=mid;else lo=mid
        }
        y=hi
      }
      stairLift=max(0,y-baseY)
      back.set(px,y,pz)
      return true
    }
    if(!fit(stairBoom)){
      // Find the closest valid radius without crossing the ordinary boom limit.
      const width=Math.hypot(x,z),at=stairBoom*width
      for(let delta=.08;delta<width;delta+=.08){
        if(at-delta>.4&&fit((at-delta)/width)){stairBoom=(at-delta)/width;break}
        if(at+delta<=width&&fit((at+delta)/width)){stairBoom=(at+delta)/width;break}
      }
    }
  }
  function frameCamera(dt){
    if(view!=='walk'||portrait||vista){stairBoom=1;stairLift=0}
    const aspect=camera.aspect, mobile=aspect<=.91
    const bob=motion.checked?1:0
    let elevation
    if(view==='title'){
      yaw=(mobile?.735:.798)+.014*sin(time*.23)*bob
      pitch=mobile?-.153:-.114
      const distance=mobile?1.224:.885
      const lateral=mobile?-.012:-.286*min(aspect/1.65,1.36)
      camera.fov=mobile?49:40
      camera.position.copy(player).addScaledVector(forward(),-distance).addScaledVector(right(),lateral)
      camera.position.y=mobile?1.603:1.622+.005*sin(time*.46)*bob
      heading=-yaw-(mobile?.39:.792)
      look=.156
    }else if(view==='walk'){
      const dist=portrait?portraitDistance:distance.valueAsNumber
      const t=clamp((dist-.67)/1.1)
      const baseline=lerp(lerp(1.603,1.249,t),.914,fade(dist,1.66,3.07))
      const radius=dist*(mobile?(portrait==='close'?1.24:portrait?1.056:1.26):1)
      const sway=bob*hero.bob
      const fwd=forward(),side=right()
      const offset=shoulder*min(1,aspect*.59)*min(1,dist/1.33)
      const liftView=(map.area.id<=1||map.survey)&&!portrait?.32*fade(dist,.68,1.57):0
      const pivot=V(player.x,player.y+baseline+sway+liftView,player.z)
      if(tour?.actor&&portrait)pivot.y-=.092
      if(tour?.standing&&portrait)pivot.y+=demo==='sakuya'?(touch?.068:.025)*(1-fade(dist,.9,2.6)):lerp(.15,.05,fade(dist,.95,2.6))
      const arrival=map.area.id===1&&!portrait?fade(player.z,-39,5)*fade(cos(yaw),.64,.96)*fade(dist,1.24,3.7):0
      camera.fov=portrait?36:+$('lens').value+arrival*(mobile?2:1)
      // Let the broken deck, both lamps and the suspended bottle share
      // the arrival frame. Ease back to the selected lens on the first flight.
      if(map.vintage&&!portrait){
        const sill=map.ports[0].cell
        const reveal=fade(Math.hypot(player.x-sill.x,player.z-sill.z,player.y-sill.h),29,5)*fade(dist,1.6,4.8)
        camera.fov+=reveal*14
        pivot.y+=reveal*1.28
      }
      if((map.keep||map.clock||map.avenuePlan||map.chapel||map.vintage)&&!portrait&&aspect<1)camera.fov+=min(21,(1-aspect)*40)
      // Look up from shoulder height without lowering the camera into the floor.
      elevation=portrait?pitch:min(upperPitch(),pitch+arrival*(mobile?.147:.12)+events.tilt(player,yaw,radius,camera.fov))
      let arm=(map.area.id<=1||map.survey)&&!portrait?min(pitch,.046):pitch
      const grade=(dx,dz)=>(groundOffset(dx,dz,false)-groundOffset(-dx,-dz,false))/.5
      const cut=U.cutaway.value.set(grade(.25,0),.65,grade(0,.25))
      const ramp=-cut.dot(fwd)
      const here=!portrait&&map.at(player.x,player.z,player.y)
      const dx=fwd.x*stairLead,dz=fwd.z*stairLead
      const front=!portrait&&map.at(player.x+dx,player.z+dz,player.y),rear=!portrait&&map.at(player.x-dx,player.z-dz,player.y)
      const stairs=atFlight(here,.28)||atFlight(front,.28)||atFlight(rear,.28)
      if(ramp>0&&!stairs){
        const adjustment=max(0,arm+Math.atan(ramp))*(1-fade(pitch,.15,.64))
        arm-=adjustment
        elevation-=adjustment
      }
      const ideal=pivot.clone().addScaledVector(fwd,-radius*cos(arm)).addScaledVector(side,offset)
      ideal.y-=radius*sin(arm)
      const path=ideal.clone().sub(pivot),test=V()
      let amount=1
      for(let j=1;j<=44;j++){
        test.copy(pivot).addScaledVector(path,j/44)
        if(events.blocks(test.x,test.z,pivot)||!map.clear(test.x,test.z,.24,test.y-player.y-.78*(1-j/44),player.y)||
          map.at(test.x,test.z,player.y)&&test.y<map.floor(test.x,test.z,false,player.y)+.24){
          // Inside this radius the foreground gives way instead of pushing through the hair.
          amount=(j-1)/44
          cut.y+=2.55*(1-fade(radius*amount,3.55,4.8))
          amount=min(1,max(amount,3.55/radius))
          break
        }
      }
      boom=dt&&motion.checked?lerp(boom,amount,response(dt,amount<boom?19:7)):amount
      amount=max(boom,min(1,3.55/radius))
      if(map.curtain&&!portrait&&aspect<1)camera.fov+=min(21,(1-aspect)*40)*(1-fade(radius*amount,3.55,6.7))
      camera.position.copy(pivot).addScaledVector(path,amount)
      camera.position.y-=liftView*(1-fade(radius*amount,3.55,5.4))
      if(!portrait&&!vista)frameStair(dt,here,front,rear,stairs,pivot,sway,elevation)
      // Both portrait modes can be zoomed. Ease out at full length or in profile.
      let gaze=clamp(wrap(PI-yaw-heading),-.38,.38)*.49,tilt=0
      if(portrait){
        const facing=wrap(-yaw-heading)
        const follow=(1-fade(Math.abs(facing),.72,1.58))*(1-fade(dist,1.26,2.43))
        const down=Math.atan2(player.y+1.622-camera.position.y,max(.24,radius*amount*cos(pitch)))
        tilt=follow*clamp(.69*down,-.34,.546)
        gaze=lerp(.085,.49*facing,follow)
      }
      nod=lerp(nod,tilt,response(dt,11))
      look=lerp(look,gaze,response(dt,portrait?8:3.8))
    }else camera.fov=freeFov
    camera.rotation.order='YXZ'
    camera.rotation.set(elevation??pitch,-yaw,0,'YXZ')
    if(vista){
      camera.position.copy(player)
      camera.position.y+=1.68
      // The masonry sill is three metres beyond the centre of the tile.
      // Lean over that sill for a wider view of the street below.
      if(vista.eye)camera.position.copy(vista.eye)
      if(vista.ledge)camera.position.set(0,player.y+1.68,-451.2)
      // Look between the two lower petals. At the parapet the ribs hide the avenue.
      if(vista.rose)camera.position.set(0,player.y+1.68,-330.5)
      camera.fov=vista.ruin?(mobile?54:46):vista.shaft?(mobile?69:54):vista.ledge?(mobile?48:42):min(camera.fov,mobile?32:26)
      camera.lookAt(vista.x,vista.focus,vista.z)
    }
    if(entrance){
      entrance.clock+=dt
      const u=fade(entrance.clock,0,.71)
      camera.position.lerp(entrance.position,1-u)
      camera.quaternion.slerp(entrance.rotation,1-u)
      camera.fov=lerp(entrance.fov,camera.fov,u)
      if(u===1)entrance=null
    }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    hero.root.visible=!vista&&(view==='title'||camera.position.distanceTo(V(player.x,player.y+1.47,player.z))>.283)
  }
  const upperPitch=()=>view!=='walk'?1.42:(map.area.id<=1||map.survey)?1.51:.74
  const blocksStep=(x,z,from,onPrayer)=>events.blocks(x,z,from)||guideNPC.blocks(x,z,from)||gunner.blocks(x,z,from)||!tour&&trip.guardBoundary(x,z,from,onPrayer)
  const campaignFoot=()=>view==='walk'&&trip.active&&!tour&&!demo&&!ride&&!duel.active&&hero===yinling
  function move(dt){
    if(!dt)return
    walkSpeed=intent=0
    if(view==='title')return
    const turnKey=active('ArrowRight')-active('ArrowLeft')
    yaw+=turnKey*dt*1.58
    pitch=clamp(pitch+(active('ArrowUp')-active('ArrowDown'))*dt*1.1,-1.384,upperPitch())
    if(view==='walk'&&!tour&&trip.encounterReady)return 0 // look freely; progression resumes only at the reserved encounter
    if(standModel&&view==='walk'&&(!bladeTour||bladeTour.busy))return
    const run=view==='walk'?sprint:touchSprint||held.has('ShiftLeft')||held.has('ShiftRight')
    const v=active('KeyW')-active('KeyS')-stick.z, h=active('KeyD')-active('KeyA')+stick.x
    // Translation and facing belong to the current flight until its true exit
    // landing. The camera still consumes all of its normal independent input.
    if(climbStairs.active){
      if(!stairContext()||!climbStairs.matches(map,player))climbStairs.cancel()
      else if(paused())return 0
      else{
        let prayerExit=false
        const mark=()=>{prayerExit=true}
        const stair=climbStairs.advance(dt,map,player,(x,z,p)=>blocksStep(x,z,p,trip.waitingPrayer?mark:undefined))
        if(stair){
          heading=stair.heading;turn=0;velocity.setScalar(0)
          walkSpeed=intent=stair.speed
          if(prayerExit)stopAtPrayerExit()
          return stair.metres
        }
      }
    }
    if(v||h||turnKey||active('ArrowUp')||active('ArrowDown')){
      entrance=null
      leaveLookout()
    }
    if(view==='walk'&&(v||h)){
      if(portrait){portrait=false;shoulder=.384;pitch=-.068;yaw=PI-heading}
      // Leave a skyward arrival shot on the first step, keeping manually adjusted views.
      else if(map.survey&&pitch===map.survey.views[currentRoom]?.[1]&&pitch>=camera.fov*PI/360)pitch=.025
    }
    const travel=forward().multiplyScalar(v*(view==='free'?cos(pitch):1)).addScaledVector(right(),h)
    if(view==='free')travel.y=v*sin(pitch)+active('KeyE')-active('KeyQ')+active('Space')-active('KeyC')
    // Only the campaign player runs faster. Keep the authored pace on stair treads.
    const runSpeed=run&&campaignFoot()?lerp(explorationRunSpeed,4.15,hero.stride.stairs):4.15
    travel.clampLength(0,1).multiplyScalar(view==='free'?(run?14:4.5):(run?runSpeed:1.69))
    // Brake into a sharp pivot, then drive out along the new heading.
    if(view==='walk'&&(v||h)){
      const angle=Math.abs(wrap(Math.atan2(travel.x,travel.z)-heading))
      travel.multiplyScalar(1-.81*fade(angle,.73,2.58))
    }
    climbStairs.observe(map,player,travel)
    velocity.lerp(travel,response(dt,view==='free'?10:13))
    if(velocity.lengthSq()<.0001)velocity.set(0,0,0)
    if(view==='free'){
      const p=camera.position.addScaledVector(velocity,dt)
      const avenue=(map.area.id<=1||map.survey)
      p.z=clamp(p.z,-(map.bounds.w+map.bounds.u+(avenue?12:3))*span,47)
      // The duel room occupies the southeast corner off the castle map.
      const east=avenue?(p.z> -39?135:(map.bounds.v+map.bounds.d-41)*span):46
      p.x=clamp(p.x,(map.bounds.v-51)*span,east)
      p.y=clamp(p.y,map.floor(p.x,p.z,false,p.y)+.11,map.crown?1100:avenue?775:64)
    }else{
      if(currentRoom===85&&map.curtain?.ruins&&(v||h)&&stairAllowed()){
        const hop=courtHop(map,player,travel,blocksStep)
        if(hop){
          ride=hop;heading=hop.heading;velocity.setScalar(0);turn=walkSpeed=intent=0
          body.classList.add('riding')
          return 0
        }
      }
      const a=player.clone()
      // The map probes both axes and may split one real input into many substeps.
      // Only a rejected component the player is actively pushing qualifies (not coasting into a wall).
      let prayerExit=false
      if(!tour&&(v||h)&&trip.waitingPrayer){
        const mark=(dx,dz)=>{if(dx*travel.x+dz*travel.z>0)prayerExit=true}
        map.walk(player,velocity.x*dt,velocity.z*dt,.29,(x,z,p)=>blocksStep(x,z,p,mark))
      }else map.walk(player,velocity.x*dt,velocity.z*dt,.29,blocksStep)
      const moved=Math.hypot(player.x-a.x,player.z-a.z)
      walkSpeed=dt?moved/dt:0
      intent=travel.length()
      // Let the eyes lead on a reversal, but face the actual path when sliding along a wall.
      const blocked=Math.hypot(player.x-a.x-velocity.x*dt,player.z-a.z-velocity.z*dt)>.13*dt
      const target=blocked?Math.atan2(player.x-a.x,player.z-a.z):Math.atan2(travel.x,travel.z)
      const delta=intent>.032&&walkSpeed>.021?wrap(target-heading):0
      const pivot=clamp(response(dt,16)*delta,-13.2*dt,13.2*dt)
      heading+=pivot
      turn=lerp(turn,dt?clamp(pivot/(dt*7.7),-1,1):0,response(dt,12.5))
      if(!blocked&&stairAllowed()&&climbStairs.begin(map,player,a,travel)){
        heading=climbStairs.heading
        velocity.setScalar(0);turn=0
      }
      if(a.distanceToSquared(player)<.0000002)velocity.setScalar(0)
      if(prayerExit)stopAtPrayerExit()
      return moved // includes braking after key/stick release; excludes blocked motion, rides and camera drift
    }
  }
  // Neither the boots nor the camera should follow the void beyond a raised bridge.
  function groundOffset(dx,dz,tread){
    const h=map.floor(player.x+dx,player.z+dz,tread,player.y)-player.y
    if(tread==='raw')return h // the gait looks for walls itself
    // Look a full stride ahead on the steepest flights.
    return Math.abs(h)<max(.8,1.25*Math.hypot(dx,dz))?h:0
  }
  function support(x,z,tread=true){
    const a=hero.root.rotation.y
    return 100*groundOffset((x*cos(a)+z*sin(a))*.01,(z*cos(a)-x*sin(a))*.01,tread)
  }
  let forgeShot=null,forgeRedraw=false
  function beginForge(){
    if(forgeShot||!trip.canObserveForge(player))return false
    const c=map.curtain.ruins.forge,saved={eye:camera.position.clone(),rotation:camera.quaternion.clone(),fov:camera.fov,visible:hero.root.visible}
    const shot=forgeShot={c,saved,at:null,shown:false,
      from:{eye:V(player.x,player.y+1.63,player.z),rotation:saved.rotation.clone(),fov:saved.fov}}
    // Cut from the exploration camera to her actual eye on the landing.
    // Start the pan there (not inside the rear chase camera or in room 773).
    camera.position.copy(shot.from.eye)
    camera.lookAt(c.watch.x+.65,c.watch.h+2.12,c.watch.z-3.55)
    camera.updateMatrixWorld();shot.from.rotation.copy(camera.quaternion)
    hero.root.visible=false
    conversation.forge(forgeClueLines,()=>{
      shot.at=performance.now();showForge(!motion.checked||reduced)
      // Wake even if the first page parked the frame loop (the shot name
      // stays the same between pages).
      story.dataset.forgePan='true'
    },()=>{
      if(!shot.shown){showForge(true);return false}
      return true
    })
    return true
  }
  function showForge(snap=false){
    const shot=forgeShot;if(!shot)return
    if(phoneRotation.open||document.hidden){forgeRedraw=true;return}
    forgeRedraw=false
    if(shot.at!==null){
      const t=snap||shot.shown?1:fade(performance.now()-shot.at,0,830)
      frameForge(shot.c,camera,shot.from,t)
      hero.root.visible=false
      world.update(camera.position,0,camera,player.y)
      pipeline3d.render(time,player.y,0,2**Number($('ev').value),reflection.checked)
      if(t===1&&!shot.shown)shot.shown=trip.observeForge(player,yaw,camera)
    }else{
      world.update(camera.position,0,camera,player.y)
      pipeline3d.render(time,player.y,0,2**Number($('ev').value),reflection.checked)
    }
  }
  // A resize while the phone is turned or the tab hidden can clear the
  // canvas while the dialogue is parked. Restore a still page once when
  // permitted; a live pan will draw naturally through its existing RAF.
  function repaintForge(){
    if(forgeRedraw&&forgeShot&&story.open&&!phoneRotation.open&&!document.hidden&&
        (forgeShot.at===null||forgeShot.shown))showForge()
  }
  function exitForge(){
    if(!forgeShot)return
    const s=forgeShot.saved;forgeShot=null;forgeRedraw=false;delete story.dataset.forgePan
    camera.position.copy(s.eye);camera.quaternion.copy(s.rotation);camera.fov=s.fov
    camera.updateProjectionMatrix();camera.updateMatrixWorld();hero.root.visible=s.visible
  }
  let altarTurn=null
  function lookAtAltar(start=false){
    // Pan the real chapel camera, not the player. The settled shot is still
    // redrawn on resize, but the dialogue doesn't keep the world ticking.
    const now=performance.now()
    if(start)altarTurn=motion.checked&&!reduced?now:null
    const at=votiveAt(origin.zones.get(0))
    framePrayer(camera,at,0)
    if(altarTurn!==null){
      const t=fade(now-altarTurn,0,650)
      camera.rotateY(-.56*(1-t))
      camera.updateMatrixWorld()
      if(t===1)altarTurn=null
    }
    world.update(camera.position,0,camera,at.y)
    pipeline3d.render(time,at.y,0,2**Number($('ev').value),reflection.checked)
  }
  // A carried-over vintage mirror clip must run and clear before a pass is eligible for omission.
  const ordinaryGroundWalk=()=>map===origin&&view==='walk'&&trip.active&&hero.root.visible&&!clipMirror&&!demo&&!tour&&!ride&&!entrance&&!portrait&&!vista&&!duel.active&&!atPost()&&!paused()
  function drawingFlourish(){
    if(showingFlourish&&!duel.active&&walkSpeed>.035)duel.stopFlourish()
    showingFlourish=duel.renderFlourish(renderer,time)
    body.classList.toggle('flurry',showingFlourish)
    return showingFlourish
  }
  function draw(dt,elapsed=dt){
    if(story.open&&story.dataset.shot==='workshop'&&story.hasAttribute('data-scene-action')){
      time+=dt
      events.update('story',time,player,yaw,audio.effect)
      workshopCinematic?.tick(elapsed)
      U.hero.value.copy(player)
      world.update(camera.position,dt,camera,player.y)
      pipeline3d.render(time,player.y,0,2**Number($('ev').value),reflection.checked)
      return
    }
    if(bladeTour?.film(dt)||duel.drawPartner(elapsed)||duel.drawRescue(elapsed))return
    if(climbStairs.active&&(!stairContext()||!climbStairs.matches(map,player)))climbStairs.cancel()
    if(actorShot&&story.open){
      const shot=actorShot,finished=shot.clip.tick(elapsed,shot.progress)
      world.update(camera.position,0,camera,player.y)
      pipeline3d.render(time,player.y,0,2**Number($('ev').value),reflection.checked)
      if(finished)shot.done()
      return
    }
    if(story.open&&forgeShot)return showForge()
    if(story.open&&story.dataset.shot==='votive')return lookAtAltar()
    time+=dt
    if(!duel.active){
      let footDistance=0,stairFrame=false
      if(ride){
        const done=ride(elapsed,player,camera)
        if(!ride.turnback)walkSpeed=intent=ride.leap?.speed||0
        if(ride.courtMetres){
          frameCamera(dt)
          if(done){
            footDistance=ride.courtMetres
            ride=null;body.classList.remove('riding')
          }
        }else if(done&&ride.turnback){
          const finish=ride.turnback
          ride=null;body.classList.remove('riding')
          finish()
        }else if(done&&ride.volley){
          caption('ballistaCue','')
          ride=null;body.classList.remove('riding')
          yaw=0;heading=PI;pitch=-.068
          play.fieldUI()
          if(map.curtain.breach.open)conversation.barracks('after')
        }else if(done&&ride.prayer){
          const {message,notice}=ride.prayer
          ride=null
          body.classList.remove('riding')
          frameCamera(dt)
          conversation.altar(notice)
          if(!story.open)hint(message) // a modal would cover the field toast
        }else if(done){
          const {landing,up,drop,leap}=ride
          ride=null;body.classList.remove('riding')
          entrance={clock:0,position:camera.position.clone(),rotation:camera.quaternion.clone(),heading,fov:camera.fov}
          yaw=0;heading=PI;pitch=-.068;currentRoom=-1
          if(drop){
            yaw=leap.view;heading=leap.heading
            hint(drop.zone.name)
          }else if(landing){
            yaw=map.chapel?Math.sign(landing.x)*(up?1:-1)*PI/2:up===!!map.avenuePlan?PI:0
            heading=PI-yaw
            hint(landing.zone.name)
          }else hint(map.area.tower+' · '+(1+Math.round(player.y/rise))+'F')
        }
      }else if(!atPost()){
        stairFrame=view==='walk'&&(climbStairs.active||onStair(map,player))
        footDistance=move(dt)||0
        stairFrame||=view==='walk'&&(climbStairs.active||onStair(map,player))
        frameCamera(dt)
      }
      if(!ride&&!atPost()){
        stamp()
        if(view==='walk'&&!tour&&trip.active&&!trip.encounterReady){
          // Random risk only: entering a room, quest gates and visible scripted
          // enemies keep the normal route. Do not clear stored/accumulated risk.
          play.walk(player,yaw,!stairFrame&&!vista&&!paused()?footDistance:0)
          if(!ride&&!vista&&!paused()&&!duel.active&&trip.state.node===791&&beginForge())return showForge()
          if(trip.state.node===493&&map.curtain?.ruins&&!vista&&!paused()&&!duel.active&&
            trip.observeStarBridge(player,yaw,camera))play.fieldUI(true)
          if(!ride&&!vista&&!paused()&&dt>0&&!duel.active){
            const opened=trip.fieldContact(player,yaw,fieldTime+=dt)
            if(opened?.alert){
              warmWing()
              hint(txt('Encounter ahead','即将遭遇战斗'))
            }
            if(opened?.ok){events.retireLesson();play.begin()}
          }
        }
        if(view==='walk'&&!tour&&trip.landing)lift.dock(player.y)
      }
      hero.root.position.copy(player)
    }
    const volley=ride?.volley?ride:null,staged=volley||atPost()
    const postParty=!volley&&staged&&story.hasAttribute('data-post-party')
    if(staged){
      walkSpeed=0
      if(volley?.offscreen){
        const line=volleyCaption(volley,map.curtain.breach.open,txt)
        if($('ballistaCue').textContent!==line)caption('ballistaCue',line)
      }
      gunner.frame(camera,volley,story.hasAttribute('data-wide'),postParty,atPost()&&story.dataset.postCue)
      hero.root.visible=false
    }
    guide()
    if(view!=='walk'||ride||staged||vista||duel.active)U.cutaway.value.y=0
    const firstFoe=events.update(duel.active?'duel':tour?'tour':ride?.prayer||vista&&(map.curtain||map.vintage)?'lookout':view,time,player,yaw,audio.effect)
    if(firstFoe){
      foePoint.copy(firstFoe.root.position);foePoint.y+=firstFoe.height+.18;foePoint.project(camera)
      foeLabel.hidden=Math.abs(foePoint.z)>1||Math.abs(foePoint.x)>.92||Math.abs(foePoint.y)>.82
      if(!foeLabel.hidden){
        foeLabel.style.left=(foePoint.x+1)*50+'%';foeLabel.style.top=(1-foePoint.y)*50+'%'
      }
    }else if(!foeLabel.hidden)foeLabel.hidden=true
    let water=0
    if(map.chapel&&view==='walk'&&!duel.active){
      const pool=map.chapel.basin,well=map.zones.get(87)
      const near=(x,y,z)=>1-fade(Math.hypot(player.x-x,player.y-y,player.z-z),14,52)
      water=max(near(pool.x,pool.y,pool.z),near(well.x+7.6,well.h+6,well.z-11),
        player.z> -800?.42*fade(31.36-player.y,0,22.4):0)
    }
    audio.water(water)
    const barracks=!demo&&!tour?.actor&&map===origin&&view!=='title'&&!duel.active&&!vista
    const courtWait=barracks&&!tour&&!duel.active&&!atPost()&&waitingJuzo(trip.workshopStory,trip.state)
    let meeting=courtWait?courtyardMarks.get(map):null
    if(courtWait&&!meeting){
      meeting={x:plazaMeet.x,y:map.floor(plazaMeet.x,plazaMeet.z,false,0),z:plazaMeet.z}
      courtyardMarks.set(map,meeting)
    }
    gunner.update(barracks,player,dt,volley,postParty,postParty&&story.hasAttribute('data-post-scan'),motion.checked,
      !!trip.state.worldState?.flags?.field_post_juzo_departed,atPost()&&story.dataset.postCue==='depart',meeting)
    const post=staged&&(postParty||trip.state.roomExploration.gateTalk)?map.curtain.breach.trigger:
      barracks&&!ride?fujinoPost(map,trip.state):null
    const leading=barracks&&!tour&&view==='walk'&&currentRoom===85&&map.workshopPhase===6&&!story.open&&!trip.workshopPending
    guideNPC.update(post?.id===currentRoom?post:null,!staged&&!tour&&view==='walk'&&!portrait,player,camera,dt,
      view==='walk'&&!duel.active&&!staged&&!ride&&!vista&&!trip.awakening,leading?map:null)
    if(duel.active){
      const arena=duel.update(time,dt,play.speed)
      const p=duel.position
      U.hero.value.copy(p);U.torch.value=0
      key.position.copy(p).add(V(.84,2.39,1.47))
      rim.position.copy(p).add(V(-1.79,1.29,-1.1))
      fill.position.copy(p).add(V(-2.04,.87,.63))
      for(const l of [key,fill,rim])l.target.position.copy(p)
      key.target.position.y+=.91
      lamp.position.copy(p).add(V(.24,1.71,.37));lamp.intensity=.12
      if(arena.giant){
        nearby.position.set(arena.x+1.92,5.77,.28)
        nearby.color.setHex(0xffc1ac);nearby.intensity=8.3
      }else{
        nearby.position.set(arena.x+2.52,1.97,-.21)
        nearby.color.setHex(arena.lord?0xff4145:0xffbd91);nearby.intensity=arena.lord?2.17:.83
      }
      world.update(camera.position,dt)
      // A resumed Field Post battle can reach the assist before Juzo has had a visible frame.
      if(trip.state.battle?.fieldPostAssist==='pending')gunner.rehearse(pipeline3d.rehearse)
      if(!drawingFlourish())pipeline3d.render(time,0,arena.depth,2**Number($('ev').value),reflection.checked,arena.transition,arena.rift)
      duel.rehearseGarden(pipeline3d.rehearse)
      return
    }
    nearby.color.setHex(0xffad63)
    hero.root.rotation.y=heading+(entrance?wrap(entrance.heading-heading)*(1-fade(entrance.clock,0,.68)):0)
    const onFoot=view==='walk'&&(!ride||!!ride.turnback)&&!staged
    const tilt=onFoot?nod:view==='title'?.018:0
    const local=onFoot||view==='free'&&map===freeArea
    if(view==='free'&&!local)hero.root.visible=false
    // The title and normal play use Field, including every combat view. The
    // close-up camera can request Portrait without delaying input or battle.
    hero.detail?.(!!portrait&&onFoot&&hero.root.visible&&hero.rig.visible,false)
    if(standModel){
      if(combatPreview&&tour?.standing){
        poseFace();combatPreview.draw(time,motion.checked)
        const label=combatPreview.label(txt)
        if($('demoFace').textContent!==label)caption('demoFace',label)
      }
      else if(bladeTour){
        hero.pose(time,dt,walkSpeed,turn,look,tilt,local?support:null,walkSpeed?intent:0)
        if(!bladeTour.pose(time,dt,walkSpeed))poseFace()
      }
    }
    else if(hero.pose(time,dt,walkSpeed,turn,look,tilt,local?support:null,walkSpeed?intent:0,campaignFoot()?explorationRunReach(walkSpeed):1))audio.step()
    tour?.actor?.walk(time,dt,walkSpeed)
    if(ride?.prayer)hero.pray(ride.t)
    if(ride?.landing)hero.climb(player.y-ride.base,ride.grip)
    if(ride?.courtMetres&&ride.pose)hero.leap(ride.pose)
    if(ride?.leap)hero.leap(ride.leap.pose)
    if((onFoot&&!vista||view==='free')&&currentRoom!==-1){
      radar(map,onFoot?player:camera.position,currentRoom,currentFloor,local?player:null,
        hero.root.rotation.y,-camera.rotation.y,direction.hidden?null:trail.tree,gates())
    }
    const pos=camera.position
    U.hero.value.copy(player)
    U.torch.value=light?1:0
    U.torchPos.value.copy(pos)
    camera.getWorldDirection(U.torchDir.value)
    key.position.copy(player).addScaledVector(right(),-.92).addScaledVector(forward(),-1.34)
    key.position.y+=2.08
    rim.position.copy(player).addScaledVector(forward(),1.72).addScaledVector(right(),.68)
    rim.position.y+=.82
    fill.position.copy(player).addScaledVector(right(),1.92).addScaledVector(forward(),-.44)
    fill.position.y+=.84
    for(const l of [key,fill,rim])l.target.position.copy(player)
    key.target.position.y+=1.08
    lamp.position.copy(player).addScaledVector(right(),-.46).addScaledVector(forward(),-.33)
    lamp.position.y+=1.38
    lamp.intensity=light?.74:.08
    const height=view==='free'?map.floor(pos.x,pos.z,false,pos.y-1.47):player.y
    world.update(pos,dt,camera,height)
    const nearest=U.lamps.value.reduce((a,b)=>a.distanceToSquared(player)<b.distanceToSquared(player)?a:b)
    nearby.position.lerp(nearest,dt?response(dt,6.4):1)
    nearby.intensity=1.49*min(1,nearest.distanceToSquared(player)*.57)*(1+.08*sin(9.67*time))
    if(staged){
      const {x,z}=map.curtain.breach.trigger
      nearby.position.set(x+.2,2.21,z-1.59)
      const blaze=volley?.blaze||0
      nearby.intensity=3.5+35*blaze
      if(blaze){
        // The torch uniform is set again every frame; borrow it to light the stone.
        U.torch.value=max(U.torch.value,7*blaze)
        U.torchPos.value.set(x+.12,1.6,map.curtain.breach.edge.z+1.3)
      }
    }else if(ride?.prayer){
      nearby.position.copy(player).add(V(-.76,1,.29))
      nearby.color.setHex(0x78daff)
      nearby.intensity=.23+1.51*blessing(player,ride.t)
    }
    const focus=view==='title'||(portrait&&onFoot)?pos.distanceTo(V(player.x,player.y+(portrait==='figure'?.97:1.6),player.z)):0
    if(!drawingFlourish()){
      const restore=gunner.startPostRender(player,ordinaryGroundWalk)
      try{pipeline3d.render(time,height,focus,2**Number($('ev').value),reflection.checked,0,null,ordinaryGroundWalk)}
      finally{restore?.()} // no flags leak into a later aid, story, close-up or cached repaint
    }
  }
  function animate(now){
    if(!running)return
    const elapsed=last===null?1/60:Math.max(0,(now-last)*.001)
    last=now
    if(!moving()&&!turning())return park()
    // Fit a new window size before drawing it, so the observer below has nothing left to draw again.
    if(resized&&!document.hidden){resized=false;pipeline3d.resize()}
    if(!document.hidden)moving()?draw(Math.min(elapsed,.07),elapsed):forgeShot?showForge():lookAtAltar()
    requestAnimationFrame(animate)
  }
  let resized=false
  const moving=()=>!paused()||(atPost()||story.open&&(story.dataset.shot==='actor'||story.dataset.shot==='workshop'&&story.hasAttribute('data-scene-action')))&&!phoneRotation.open
  const turning=()=>!phoneRotation.open&&story.open&&(story.dataset.shot==='votive'&&altarTurn!==null||forgeShot?.at!=null&&!forgeShot.shown)
  function park(){
    if(showingFlourish)duel.pauseFlourish()
    // This already-queued frame drew nothing: the world stands still behind a
    // dialog. Ask for no more until it moves. Inputs and resize draw synchronously.
    const watch=parked=new MutationObserver(()=>{
      if(!moving()&&!turning())return
      watch.disconnect()
      parked=null
      last=null // an idle page's next frame can be stamped before this moment; count it as one frame
      requestAnimationFrame(animate)
    })
    // Every pause is a dialog. A story can also change its shot while open.
    for(const panel of document.querySelectorAll('dialog'))watch.observe(panel,{attributeFilter:['open','data-shot','data-scene-action','data-forge-pan']})
  }
  function controls(){
    $('portrait').hidden=view==='free'
    if(standModel){
      $('stick').hidden=$('run').hidden=view==='walk'&&!bladeTour
      faceLabel()
    }
    const toggle=$('switch')
    toggle.title=view==='free'?txt('Back to title (V)','返回标题 (V)'):txt('Free camera (V)','自由镜头 (V)')
    toggle.setAttribute('aria-label',toggle.title)
    const keys=view==='title'?[['W A S D','Move','移动'],['mouse','Look','环视'],['Shift','Toggle run','切换走跑'],['Esc','Settings','设置']]:
      view==='free'?[['W A S D','Fly','飞行'],['Q E','Height','升降'],['V','Title','返回标题'],['H','Hide UI','隐藏界面']]:
      standModel?[...(bladeTour?[['W A S D','Walk','行走'],['Shift','Toggle run','切换走跑']]:[]),['mouse','Orbit','环视'],['P','Portrait','人物视角'],['E',lion?'Greatsword':combatPreview?'Shared motion test':'Expression',lion?'大剑演武':combatPreview?'共通动作测试':'表情'],['H','Hide UI','隐藏界面']]:
      [['W A S D','Walk','行走'],['Shift','Toggle run','切换走跑'],['V','Free camera','自由镜头'],['P','Portrait','人物视角'],['H','Hide UI','隐藏界面']]
    $('hints').innerHTML=touch?'<span>'+txt('Drag to look · Pinch to zoom','拖动环视 · 双指缩放')+'</span>':keys.map(([code,en,zh])=>'<span>'+(code==='mouse'?'<svg><use href="#mouse"/></svg>':code.split(' ').map(k=>'<kbd>'+k+'</kbd>').join(''))+txt(en,zh)+'</span>').join('')
  }
  function bindInput(){
    const pointers=new Map()
    let lastPinch=0
    function release(){
      held.clear()
      velocity.setScalar(0)
      walkSpeed=intent=turn=0
      stick.x=stick.z=0
      $('stick').firstElementChild.style.transform=''
      pointers.clear()
      lastPinch=0
    }
    phoneRotation.addEventListener('rotationchange',()=>{
      if(!parked)last=performance.now()
      if(phoneRotation.open){regionLoading.close();release()}
      else repaintForge()
    })
    function open(d,initialRegion){
      if(ride||paused()&&!(d===musicBox&&prefs.open&&!musicBox.open))return
      release()
      body.classList.remove('quiet')
      $('restart').hidden=view==='title'
      $('manageSave').hidden=view!=='title'
      caption('resume',view==='title'?txt('Done','完成'):txt('Resume','继续'))
      if(d===chart){
        late.all()
        drawMap(initialRegion)
        return true
      }
      d.showModal()
      if(d===musicBox)music.refresh()
    }
    if(phone)bindTitleSave($('manageSave'),prefs,titleSave,legacy=>{trip.afterErase(legacy);cover()})
    const display=bindFullscreen(txt,release)
    const altarTile=()=>origin.zones.get(0).cells[0]
    function guideToAltar(){
      const target=altarTile()
      trail={map:origin,target,prayer:true}
      if(map.at(player.x,player.z,player.y)!==target)yaw=Math.atan2(target.x-player.x,player.z-target.z)
      pitch=-.068;portrait=false;entrance=null
      play.fieldUI()
    }
    let stickPointer=null
    stopAtPrayerExit=()=>{
      if(!trip.waitingPrayer||ride||paused())return
      trip.save(player,yaw)
      // A finger held through this modal must not re-steer on its next pointermove.
      const pad=$('stick')
      if(stickPointer!==null&&pad.hasPointerCapture(stickPointer))pad.releasePointerCapture(stickPointer)
      conversation.prayerReminder(()=>{
        release();body.classList.add('riding')
        ride=(elapsed)=>{
          const dt=min(elapsed,.07)
          if(!dt)return false
          const x=player.x,z=player.z,metres=trip.prayerBackstep(player,dt,blocksStep)
          if(metres<.00001)return true // done, or safely stopped by a physical obstacle
          walkSpeed=intent=metres/dt
          heading+=wrap(Math.atan2(player.x-x,player.z-z)-heading)*response(dt,16)
          frameCamera(dt)
          return false
        }
        ride.turnback=()=>{
          release();guideToAltar();heading=PI-yaw
          trip.save(player,yaw)
        }
      })
    }
    function endBarracks(scene){
      if(scene==='gate')trip.finishBarracks('gate')
      if(scene==='recovery'&&trip.finishBarracks(scene))return conversation.barracks('token')
      if(scene==='token')trip.finishBarracks(scene)
      if(scene==='after'&&trip.finishBarracks('after',player,yaw)&&trip.state.battle)return play.begin()
      if(!ride&&(scene==='breach'&&trip.finishBarracks('volley')||scene==='volley'&&trip.barracksTalk==='volley')){
        leaveLookout()
        portrait=false;entrance=null
        body.classList.add('riding')
        ride=gunner.volley(trip,audio.effect,motion.checked)
      }
      play.fieldUI()
    }
    conversation=awakening(story,{trip,txt,touch,release,resumeWalk:teach=>resumeWalk(true,teach),hint,effect:audio.effect,lookAtAltar,guideToAltar,endBarracks,playAction:playStoryAction,waitForArt,waitForGuide,playWorkshopCue,skipWorkshopCue,finishWorkshop})
    talk.onclick=()=>{
      if(view!=='walk'||tour||talk.hidden||paused()||!fujinoPost(map,trip.state))return
      if(trip.barracksTalk==='gate')conversation.barracks('gate')
      else conversation()
    }
    story.onclose=()=>{if(!story.open)exitForge();wake();if(!paused()&&!duel.active){play?.fieldUI();graphics.focus({preventScroll:true})}}
    play=createPlay({trip,duel,camera,roster,releaseParkedPracticeFrame,release,reset,hint,pass,viewFromRampart,pickFloor,crossBridge,climbLadder,dropToRoof,pray,coach:conversation,
      fieldPose:()=>({pos:player,yaw}),fieldLocked:()=>climbStairs.active,partyTalk:()=>{if(view==='walk'&&!tour&&!ride&&!vista&&!duel.active&&!paused())conversation.party()},preferences:()=>open(prefs),sound:audioToggle,effect:audio.effect,translate:txt})
    for(const modal of [prefs,musicBox,chart,liftMenu,tempest,$('satchel'),$('sparring'),$('practiceCharacters')]){
      // Input was cleared on entry. The close event can arrive after a fresh movement key.
      // The roster restores focus inside the battle instead of sending it to the canvas.
      modal.onclose=()=>{wake();if(modal.id!=='practiceCharacters'&&!paused())graphics.focus({preventScroll:true})}
      modal.addEventListener('click',e=>{
        const r=modal.getBoundingClientRect()
        if(e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))modal.close()
      })
    }
    chart.addEventListener('close',()=>{
      // A queued close may arrive after the atlas was reopened. Each new atlas
      // otherwise rebuilds these controls from the current room and gates.
      if(chart.open)return
      for(const id of ['regions','rooms','landmarks','floors','routes','roomPicker','survey'])$(id).replaceChildren()
      $('roomPicker').onchange=null
      $('survey').onclick=$('survey').onkeydown=null
    })
    function localize(short){
      document.documentElement.lang=cn?'zh-CN':'en'
      showSaveNotice(trip.saveNotice)
      talk.lastElementChild.textContent=txt('Talk to Fujino','与藤乃交谈')
      foeLabel.textContent=txt('Ember Spirit','焰心火妖')
      caption('demoFight',demo&&demo!=='akari'?txt('Practice · E','演武 · E'):txt('Daggers · E','双刀演武 · E'))
      caption('demoFlourish',demo==='tsubaki'?txt('Thorn Flurry',tourFighter.actor.gesture):txt('Butterfly','刀镡合蝶'))
      caption('demoTempest',txt('Stormcross','岚影十字'))
      caption('demoTrueTempest',txt('True Stormcross','真·岚影十字'))
      if(bladeTour)bladeLabels()
      caption('guestPractice',txt('Whip practice','返棘 · 试招')+(touch?'':' (E)'))
      caption('leaveTour',demo?txt('End demo','退出试演'):tour?.actor?txt('Exit demo','退出演示'):txt('End tour','结束参观'))
      direct.nextElementSibling.textContent=txt('Map teleport · Tour without saving','点图传送 · 仅参观，不存档')
      caption('language',txt('中文','EN'))
      cover()
      caption('subtitle',txt('YINLING   ·   CARD RPG','银绫　·　卡牌冒险'))
      $('fly').lastElementChild.textContent=txt('Free camera','自由镜头')
      caption('settingsTitle',txt('Camera & light','镜头与光影'))
      caption('restart',txt('Title screen','返回标题'))
      caption('manageSave',txt('Manage save','管理存档')+' · '+modeName(mode))
      $('manageSave').href=campaignURL(mode,true)
      $('campaignModes').setAttribute('aria-label',txt('Campaign mode','冒险模式'))
      for(const [id,value] of [['modeAll','all-cards'],['modeChallenge','challenge']]){
        caption(id,modeName(value))
        $(id).href=campaignURL(value)
        if(mode===value)$(id).setAttribute('aria-current','true')
        else $(id).removeAttribute('aria-current')
      }
      caption('chartTitle',txt('Outer Wall','外墙'))
      const legend=txt('Open map (M) · Gold arrow shows facing, blue fan shows view, red marks barriers','打开地图 (M) · 金箭头指示角色朝向，蓝扇面指示镜头方向，红色表示封锁')
      $('minimap').title=legend
      $('minimap').setAttribute('aria-label',legend)
      caption('help',touch?txt('Use the left stick to move. Drag the scene to look and pinch to zoom. Your follow distance is saved across battles. Tap once in the overview to show the floor, then tap a room to tour without saving. Untick map teleport for directions. The eye button cycles through close-up, full figure and follow views. Tap the orbit button for the free camera and again to return to the title. Use + and − to change height. Tap a card to read it. Tap again or swipe up to play it.','左侧摇杆移动，拖动环视，双指缩放，镜头距离自动保存。全览点房间定位楼层，分层点房间传送参观，不影响存档。取消勾选后按冒险进度指路。点楼层可定位升降梯。轻触眼睛图标切换特写、全身和跟随视角。点轨道图标进入自由镜头，用 ＋ 和 − 调整高度，再点轨道图标返回标题。战斗中可切换主观与第三人称视角，轻触看牌，再点一次或上滑出牌。'):txt('Tap Shift to switch between walking and running. Drag or use the arrow keys to look around. Scroll to zoom. Your follow distance is saved across battles. V opens the free camera. Press V again to return to the title. P cycles through close-up, full figure and follow views. M opens the map. Click a room in the overview to show its floor, then click a room to tour without saving. Untick it for directions. E interacts or calls a lift. G uses a lookout, gate or bridge. B opens equipment and J opens your deck. In battle V switches between first and third person. Play cards with 1–9. Space ends a turn or skips an animation. F lights the lantern. U opens the Music Box. O toggles sound effects. K saves a photo. H hides controls.','轻按 Shift 切换行走和奔跑。拖动或用方向键环视，滚轮缩放，镜头距离自动保存，战斗结束后沿用。V 进入自由镜头，再按 V 返回标题。P 切换特写、全身与跟随视角，M 地图，全览点房间定位楼层，分层点房间传送参观，不影响存档。取消勾选后按冒险进度指路。E 调查或乘梯，G 眺望、走连桥或跨区，B 装备，J 牌组。战斗时 V 切换主观与第三人称，1–9 出牌，Tab 切换目标，空格结束回合或跳过演出。F 提灯，U 音乐盒，O 音效，K 保存照片，H 隐藏界面。'))
      $('help').prepend(legend+txt('. Teal arrows lead up, orange arrows lead down. The double arrow marks a lift. ','。青色向上，橙色向下，双箭头标记升降梯。'))
      const labels=[['Quality','画质'],['Exposure','曝光'],['Field of view','视角'],['Camera distance','镜头距离'],['Ground reflections','地面反射'],['Camera sway','镜头晃动']]
      document.querySelectorAll('.setting label').forEach((el,i)=>el.textContent=txt(...labels[i]))
      Array.from(quality.options).forEach((el,i)=>el.textContent=cn?['流畅','均衡','电影'][i]:['Performance','Balanced','Cinematic'][i])
      for(const [id,zh] of Object.entries({atlas:'区域地图 (M)',still:'保存照片 (K)',musicBtn:'音乐盒 (U)',sound:'音效 (O)',configBtn:'设置 (Esc)',portrait:'特写 / 全身 / 跟随 (P)',fire:'提灯 (F)',up:'上升',down:'下降',run:'奔跑'})){
        const b=$(id)
        b.dataset.en??=b.getAttribute('aria-label')
        b.title=txt(b.dataset.en,zh)
        b.setAttribute('aria-label',b.title)
      }
      display.sync()
      music.sync()
      controls();locationText(short)
    }
    $('guestPractice').onclick=$('demoFight').onclick=()=>{
      if(bladeTour){release();closeup(true);bladeTour.attack();return}
      if(tourFighter&&tour&&!duel.active&&!paused())play.demonstrate(tourFighter)
    }
    $('demoTempest').onclick=$('demoTrueTempest').onclick=async e=>{
      if(demo!=='akari'||!tour||duel.active||paused())return
      const evolved=e.currentTarget===$('demoTrueTempest')
      open(tempest)
      if(!tempest.open)return
      const controller=new AbortController(),status=tempest.querySelector('[role=status]')
      tempest.addEventListener('close',()=>controller.abort(),{once:true})
      caption('tempestTitle',evolved?txt('Akari · True Stormcross','朱里 · 真·岚影十字'):txt('Akari · Stormcross','朱里 · 岚影十字'))
      tempest.querySelector('[type=submit]').textContent=txt('Close','关闭')
      status.textContent=txt('Loading…','载入中…')
      try{
        const {perform}=await import('./akari-tempest.js')
        if(!controller.signal.aborted)await perform(tempest,controller.signal,txt,evolved)
      }catch(error){
        if(controller.signal.aborted)return
        status.textContent=txt('Could not load. Close to retry.','载入失败，请关闭后重试。')
        console.warn('Stormcross',error)
      }
    }
    graphics.addEventListener('pointerdown',()=>{
      if(showingFlourish)duel.stopFlourish()
    })
    $('demoFlourish').onclick=()=>{
      release()
      if(bladeTour){
        bladeTour.perform().catch(e=>{console.warn(e);hint(txt('Unable to play. Try again.','演出读取失败，请重试。'))})
        graphics.focus({preventScroll:true})
        return
      }
      if(demo==='tsubaki')tourFighter.actor.flourish()
      else {closeup(true);tour.actor.flourish()}
      graphics.focus({preventScroll:true})
    }
    // Touring moves the avatar and camera only. Keep the campaign and its
    // checkpoint on the original map even when touring from the title.
    $('leaveTour').onclick=()=>{
      release()
      if(tour.title)return title()
      const back=tour
      leaveTour()
      reset(back)
      pitch=back.pitch;heading=back.heading
      setView('walk')
      play.fieldUI()
    }
    const preview=()=>view==='free'||!!tour||view==='title'||direct.checked
    function waitForPainter(area,resume){
      if(regionLoading.active)return true
      const read=art||readPainter(area.area.id)
      if(!read)return false
      release()
      // A cancelled trip must allow choosing the same room again.
      if(chart.open)$('roomPicker').value=''
      regionLoading.wait(read,resume)
      return true
    }
    function go(area,pos,facing,name,method='atlas'){
      if(climbStairs.active){hint(txt('Finish this stair first.','先走完这段楼梯。'));return}
      const visit=chart.open&&preview()
      const walking=chart.open&&(map.chapel||area.chapel?'礼拜堂':map.vintage||area.vintage?'北窖':'')
      // A tour launched from a campaign may not jump behind its tide seal. The
      // title's non-saving model viewer remains independent of campaign progress.
      const activeTour=visit&&view==='walk'&&!tour?.title&&trip.active
      const lock=activeTour?trip.depthReason(area.area.id,area.at(pos.x,pos.z,pos.y)):''
      const why=visit?lock:trip.travelReason(area.area.id,pos,method)||(walking?walking+'请步行或从相连的门通过':'')
      const reason=why===depthLock?txt(depthLockEn,depthLock):why
      if(reason){
        const t=area.at(pos.x,pos.z,pos.y)
        if(area===map&&(map.area.id<=1||map.survey)&&view==='walk'&&t&&!t.tower){
          if(map.curtain||map.avenuePlan||map.chapel||map.vintage){
            const tree=map.chapel?chapelWalk(t):wallDirections(map,t)
            if(!tree.has(map.at(player.x,player.z,player.y))){
              if(chart.open)$('mapNote').textContent=reason
              else hint(reason)
              return
            }
            trail={map,target:t,tree,state:treeState(),run:trip.runGeneration}
          }else trail={map,target:t}
          release()
          if(chart.open)chart.close()
          hint('已标出步行方向　·　点箭头取消')
        }else if(chart.open)$('mapNote').textContent=reason
        else hint(reason)
        return
      }
      if(waitForPainter(area,()=>go(area,pos,facing,name,method)))return
      trail=null
      release()
      if(chart.open)chart.close()
      if(view==='free'){
        mount(area);camera.position.set(pos.x,pos.y+1.98,pos.z)
        yaw=facing;pitch=area.survey?area.survey.views[area.at(pos.x,pos.z,pos.y)?.id]?.[1]??0:-.06
        currentRoom=-1
        stamp()
      }else if(visit){
        tour??={title:view==='title',x:player.x,y:player.y,z:player.z,yaw,pitch,heading}
        $('leaveTour').hidden=false
        reset({...pos,yaw:facing},area)
        setView('walk')
      }else{
        const boundary=method==='paired'&&!demo&&!tour&&view==='walk'&&map===trip.map&&
          (map.area.id===0&&map.workshopPhase===7&&area.area.id===1||
           map.area.id===1&&area.area.id===0&&area.workshopPhase===7)&&
          pairedFittingBoundary(map,area,trip.passage(),pos)
        const result=trip.travel(area.area.id,pos,facing,method)
        if(!result?.ok)return hint(result?.reason||'无法前往')
        const arrived=()=>{
          if(trip.state.battle)play.begin()
          else play.fieldUI()
        }
        if(boundary){
          // Travel already committed the destination, risk and receipts. A
          // renderer Retry can rebuild, never cross the gate a second time.
          const rebuild=handoff=>{
            try{reset(trip.place,trip.map,handoff)}
            catch(error){
              failedWorkshopMount=trip.map
              player.copy(trip.place);yaw=trip.place.yaw
              hero.root.position.copy(player)
              throw error
            }
          }
          try{rebuild(true)}
          catch(error){
            console.warn('Paired district mount:',error)
            regionLoading.recover(()=>{
              rebuild(false)
            },()=>{
              arrived()
              if(trip.current().type!=='主Boss')hint(name)
            })
            return
          }
        }else reset({...pos,yaw:facing})
        arrived()
      }
      if(visit||trip.current().type!=='主Boss')hint(name)
    }
    function jump(area,zone,cell,aim){
      const entry=!cell&&zone.id===0
      if(!cell&&area.survey){
        cell=area.ports.find(p=>p.room===zone.id)?.cell||zone.center
        aim=area.survey.views[zone.id]?.[0]??0
      }
      if(!cell&&area.curtain){
        const device=area.curtain.devices.find(g=>!g.ruinBlocked&&g.trigger.id===zone.id)
        cell=device?.trigger
        if(cell)aim=device?.outward?Math.atan2(device.back.x-cell.x,cell.z-device.back.z):zone.id===534?-PI/2:0
        else if(!preview()&&zone.caches)cell=zone.caches.find(trip.unopened)
        else if(zone.type==='休息')aim=-PI/2
      }
      if(!cell&&area.avenuePlan){
        const latch=area.avenuePlan.seals.find(g=>g.a===zone.id)
        const rise=zone.type==='楼梯'&&zone.cells.find(t=>t.steps?.some(s=>s.base===t.h))
        cell=latch?.trigger||zone.cells.find(t=>t.mirror)||zone.shrine||rise||zone.center
        if(latch)aim=Math.atan2(latch.back.x-cell.x,cell.z-latch.back.z)
        else if(rise){
          const step=rise.steps.find(s=>s.base===rise.h)
          aim=Math.atan2(step.dx,-step.dz)
        }else if([80,81].includes(zone.id)){
          const tower=towerSite(area,zone.id===80)
          aim=Math.atan2(tower.x-cell.x,cell.z-tower.z)
        }else if(zone.id===86||zone.id===87)aim=zone.id===86?-PI/2:PI/2
        else if(zone.id===270||zone.id===302||zone.id===92||zone.id===93)aim=PI
        else if(zone.shrine&&!entry)aim=-PI/2
        else if([205,224,260].includes(zone.id))aim=-PI/2
        else if([213,227,254].includes(zone.id))aim=PI/2
        else if(zone.district===0||[45,46,47,78,172].includes(zone.id))aim=0
        else if(chart.open&&preview()&&!area.ports.some(p=>p.room===zone.id)){
          // The furnishing pass sets this room's tour bearing.
          if(waitForPainter(area,()=>jump(area,zone,null,aim)))return
          mount(area)
          if(zone.fittingYaw!=null)aim=zone.fittingYaw-.26
        }
      }
      cell??=zone.cells[0]
      if(zone.type==='主Boss'&&zone.w>2&&cell===zone.cells[0])cell=zone.cells.at(-1-zone.d)
      const gate=area.arches.find(a=>a.cell===cell||a.other===cell)
      const target=zone.focus||zone.cells.at(-1)
      let facing=target!==cell?Math.atan2(target.x-cell.x,cell.z-target.z):
        gate?Math.atan2(gate.nx,-gate.nz)+(gate.cell===cell?0:PI):0
      if(!area.area.id&&entry){cell=zone.cells[0];facing=0}
      if(area.area.id&&entry){cell=zone.cells.find(c=>c.x===0&&c.z===7.6)||cell;facing=0}
      const port=area.ports.find(p=>p.room===zone.id)
      if(port&&!entry)facing=port.yaw
      if(aim!=null)facing=aim
      go(area,{x:cell.x,y:cell.h,z:cell.z},facing,cn?zone.name:zone.en)
    }
    function pass(){
      const port=trip.passage()
      if(!port){
        const shot=viewFromRampart()
        if(!shot)return
        if(motion.checked)entrance={clock:0,position:camera.position.clone(),rotation:camera.quaternion.clone(),heading,fov:camera.fov}
        vista=shot.target||(shot.west==null?null:{...towerSite(map,shot.west),west:shot.west})
        play.fieldUI()
        return
      }
      if(port.end){
        const {x,z,h:y}=port.end
        audio.effect('boon')
        const pin=trail
        go(trip.area(port.to),{x,z,y},port.yaw,txt(port.en,port.name),'paired')
        if(pin?.map===map){
          const tower=port.end.zone.outpost
          const cache=pin.auto&&map.curtain&&tower?.landing===port.end&&map.zones.get(tower.reward).caches.find(trip.unopened)
          trail=cache?{map,target:cache,returnTo:tower.origin}:pin.returnTo===port.end?null:pin
        }
        return
      }
      const next=trip.area(port.to),end=next.ports.find(p=>p.room===port.dest&&p.to===map.area.id&&p.dest===port.room)
      const {x,z,h:y}=end.cell
      const south=port.room===534&&port.to===1
      go(next,{x,z,y},south?PI:wrap(end.yaw+PI),cn?port.name||next.area.name:port.en||next.area.en,'paired')
    }
    function goLift(area,level){
      const s=area.lift.stops[level-1]
      go(area,{x:s.x,y:s.h,z:s.z},0,area.area.tower+' · '+level+'F')
    }
    function crossBridge(){
      const stop=trip.bridge
      if(trip.landing)go(map,{x:stop.exit,y:stop.h,z:12.77},0,stop.name+' · '+stop.level+'F')
      else goLift(map,stop.level)
    }
    function pray(at,message,notice){
      if(ride)return
      const start=player.clone(),facing=heading,animate=motion.checked
      leaveLookout()
      entrance=null
      hero.root.visible=true
      body.classList.add('riding')
      let age=0
      // Use the lift input lock. Stage the shot at the cell centre without
      // advancing exploration or writing the staged position to the save.
      ride=(dt,p,cam)=>{
        age+=Math.min(dt,.25)
        if(age>=(animate?3.32:1.1)){
          blessing(p,0)
          p.copy(start)
          heading=facing
          release()
          return true
        }
        const t=animate?age:1.77
        if(ride.t<1.14&&t>=1.14)audio.effect('boon')
        ride.t=t
        p.set(at.x+2.1,at.y,at.z)
        heading=facing+wrap(-PI/2-facing)*fade(t,0,.43)
        framePrayer(cam,at,t)
      }
      ride.prayer={message,notice}
      ride.t=0
    }
    function dropToRoof(to){
      if(ride)return
      release()
      leaveLookout()
      const here=map.at(player.x,player.z,player.y)?.ruinDrop,ruin=here?.to===to?here:null
      if(ruin&&!reachableLip(ruin,player.x,player.z)){hint(txt('Walk up to the broken lip first.','先走到斜面尽头的断口。'));return}
      portrait=false;entrance=null;hero.root.visible=true;body.classList.add('riding')
      const leap=leapRide({player,heading,camera,to,ruin,edge:map.curtain.jump.edge.x,map})
      ride=dt=>{
        const done=leap(motion.checked?dt:Infinity)
        heading=leap.heading
        if(leap.landed)audio.step()
        return done
      }
      ride.leap=leap;ride.drop=to
    }
    function climbLadder(to){
      if(ride)return
      release()
      const start=player.clone(),up=to.h>start.y
      const ru=map.curtain?.ruins?.lifts.find(g=>g.open&&(g.high===to||g.low===to)&&
        (map.at(start.x,start.z,start.y)===g.high||map.at(start.x,start.z,start.y)===g.low))
      if(ru){
        const a=ladderAxis(ru),dest={x:to.x,y:to.h,z:to.z},distance=Math.abs(to.h-start.y),duration=1.6+distance/3.3
        let time=0;heading=0;portrait=false;entrance=null;hero.root.visible=true;body.classList.add('riding')
        ride=(dt,p,cam)=>{time+=motion.checked?dt:duration;const t=clamp(time/duration),
          walk=fade(t,0,.14),board=fade(t,.14,.23),on=fade(t,.23,.76),off=fade(t,.76,.86),land=fade(t,.86,1)
          const sx=lerp(start.x,a.nearX,walk),sz=lerp(start.z,a.nearZ,walk)
          p.set(lerp(lerp(sx,a.x,board),dest.x,land),lerp(start.y,dest.y,on),lerp(lerp(lerp(sz,a.z,board),a.nearZ,off),dest.z,land))
          ride.grip=board*(1-off);cam.position.set(p.x-.98,p.y+1.6,p.z-1.52)
          cam.lookAt(p.x,p.y+.8,p.z);cam.updateMatrixWorld();return t>=1}
        ride.base=ru.low.h;ride.up=up;ride.landing=to;return
      }
      const side=map.curtain||map.vintage?1:-1
      const rail=to.z+side*(up?4.64:-2.96)
      heading=side===1?PI:0;portrait=false;entrance=null
      body.classList.add('riding')
      let t=0
      ride=(dt,p,cam)=>{
        t+=motion.checked?dt:6
        const on=fade(t,0,.55),off=fade(t,4.95,5.5)
        ride.grip=fade(t,.24,.55)*fade(t,5.26,4.95)
        p.set(lerp(start.x,to.x,on),lerp(start.y,to.h,clamp((t-.55)/4.4)),lerp(lerp(start.z,rail,on),to.z,off))
        cam.position.set(p.x+side*1.46,p.y+2.11,p.z+side*4.85)
        cam.lookAt(p.x,p.y+1.36,p.z)
        cam.updateMatrixWorld()
        return t>=5.5
      }
      hero.root.visible=true
      ride.base=min(start.y,to.h)
      ride.up=up
      ride.landing=to
    }
    function pickFloor(){
      if(!trip.landing)return
      const {area}=map
      $('towerTitle').textContent=txt(area.en+' lift',area.tower)
      const list=$('towerFloors')
      list.replaceChildren()
      for(const stop of map.lift.stops.slice().reverse()){
        const b=document.createElement('button')
        b.disabled=stop.level===trip.landing
        b.textContent=stop.level+'F　'+txt('Landing '+stop.level,stop.name)+(b.disabled?txt(' · Here',' · 当前'):'')
        b.onclick=()=>{
          liftMenu.close()
          heading=0;portrait=false
          if(!motion.checked)return goLift(map,stop.level)
          ride=lift.ride(trip.landing,stop.level,player.clone())
          body.classList.add('riding')
        }
        list.append(b)
      }
      open(liftMenu)
    }
    let adventurePreview
    direct.onchange=()=>{
      adventurePreview=direct.checked
      const tab=$('regions').querySelector('[aria-pressed=true]')
      const overview=!$('survey').hidden
      tab.click()
      if(overview)$('landmarks').querySelector('[aria-controls=survey]')?.click()
    }
    function pin(kind){
      if(kind==='road'){
        showRoute=true
        trail=null
      }else{
        const t=map.at(player.x,player.z,player.y)
        let target,best=Infinity
        for(const [c,route] of wallDirections(map,t)){
          if(c!==(c.zone.shrine||c.zone.cells[0])||!['入口','休息'].includes(c.zone.type))continue
          // Reverse routes include the one-way escape FROM the depths.
          if(map.curtain&&trip.depthReason(0,c))continue
          const d=route.metres??route.steps
          if(d<best){target=c;best=d}
        }
        if(!target)return
        trail={map,target}
      }
      release()
      chart.close()
      const searching=kind==='road'&&map.curtain&&!trip.lessonPost&&!wallTarget(map,trip.state)
      const completed=kind==='road'&&map.avenuePlan&&map.routeTarget?.(map.at(player.x,player.z,player.y))===null
      hint(completed?txt(...avenueGuide(trip.state)):searching?txt('Explore the barracks','四处探索军营'):txt('Follow the arrow · Tap to cancel','沿箭头前进　·　点箭头取消'))
    }
    function drawMap(initialRegion){
      direct.disabled=view!=='walk'||!!tour
      direct.checked=direct.disabled||(adventurePreview??(!!map.area.id&&!map.chapel&&!map.vintage))
      atlas({trip,map,currentRoom,currentFloor,txt,jump,goLift,preview,pin,initialRegion},()=>chart.showModal())
    }
    function switchLight(){
      light=!light
      $('fire').setAttribute('aria-pressed',String(light))
      hint(light?txt('Lantern lit','已点亮提灯'):txt('Lantern off','已熄灭提灯'))
    }
    async function audioToggle(){
      try{
        sound=await audio.toggle()
        $('sound').setAttribute('aria-pressed',String(sound))
        $('sound').querySelector('use').setAttribute('href',sound?'#audio-on':'#audio-off')
      }catch{hint(txt('Sound unavailable','声音不可用'))}
    }
    function still(){
      graphics.toBlob(blob=>{
        if(!blob)return hint(txt('Photo unavailable','未能保存照片'))
        const a=document.createElement('a')
        a.download=(standModel?guest.english+'-':tour?.actor?'Akari-':'Yinling-')+new Date().toISOString().replace(/[:.]/g,'-')+'.png'
        a.href=URL.createObjectURL(blob)
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),3000)
      })
    }
    function zoom(amount){
      if(view==='title')return
      if(view==='free')freeFov=clamp(freeFov+amount*32,22,90)
      else if(portrait&&!duel.active)portraitDistance=clamp(portraitDistance*Math.exp(amount),.54,5.4)
      else setDistance(distance.valueAsNumber*Math.exp(amount))
    }
    $('configBtn').onclick=()=>open(prefs)
    $('musicBtn').onclick=$('musicSetting').onclick=()=>open(musicBox)
    $('atlas').onclick=$('minimap').onclick=()=>open(chart)
    $('sound').onclick=audioToggle
    $('still').onclick=still
    $('language').onclick=()=>{cn=!cn;rememberLanguage(!cn,params);localize(compactHUD())}
    $('fire').onclick=switchLight
    // The touch button has always selected one pace for walking and flying.
    $('run').onclick=()=>{sprint=touchSprint=!(view==='free'?touchSprint:sprint);syncSprint()}
    for(const id of ['up','down']){
      const code=id==='up'?'KeyE':'KeyQ'
      $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);held.add(code)}
      $(id).onlostpointercapture=()=>held.delete(code)
    }
    for(const input of prefs.querySelectorAll('input,select'))input.oninput=()=>{
      if(input.id==='quality')pipeline3d.resize(+input.value)
      if(input.id==='ev')input.nextElementSibling.value=input.value+' EV'
      if(input===reflection)try{storage?.setItem(reflectionKey,reflection.checked?'on':'off')}catch{}
      if(input===motion)try{storage?.setItem(motionKey,motion.checked?'on':'off')}catch{}
      if(input===distance)setDistance(distance.valueAsNumber)
      if(input.id==='lens'){freeFov=+input.value;input.nextElementSibling.value=input.value+'°'}
      reflection.disabled=+quality.value===0
      key.shadow.intensity=reflection.disabled?0:.66
      draw(0)
    }
    const paceTapAllowed=e=>view==='walk'&&!ride&&!duel.active&&!paused()&&!document.hidden&&
      !e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.isComposing&&!e.target.isContentEditable&&
      !e.target.closest?.('input,textarea,select,[role="textbox"]')
    window.addEventListener('keydown',e=>{
      if(covered())return
      // A Shift shortcut (e.g. fullscreen or reverse Tab) is not a pace tap.
      // Allow movement keys during the press so changing pace never interrupts a stride.
      if(view==='walk'&&e.shiftKey&&!isShift(e.code)&&!/^Key[WASD]$|^Arrow/.test(e.code)){
        held.delete('ShiftLeft');held.delete('ShiftRight')
      }
      if(e.ctrlKey||e.metaKey||e.altKey||ride)return
      if(e.code==='KeyU'){
        e.preventDefault()
        if(!e.repeat)musicBox.open?musicBox.close():open(musicBox)
        return
      }
      if(paused()){
        if(e.code==='KeyM'&&chart.open)chart.close()
        return
      }
      if(e.code==='KeyF'&&e.shiftKey){e.preventDefault();if(!e.repeat)display.toggle();return}
      if(e.target.id==='full'&&(e.code==='Enter'||e.code==='Space'))return
      if(tour&&(demo||tour.actor)&&!duel.active&&e.code==='KeyE'){
        if(!e.repeat)$(standModel&&!lion?'demoFace':demo==='tsubaki'?'guestPractice':'demoFight').click()
        e.preventDefault();return
      }
      if(view==='walk'&&(!tour||duel.active)&&play.key(e)){e.preventDefault();return}
      if(e.code==='KeyT'&&!e.repeat&&!talk.hidden){talk.click();return}
      if(duel.active&&e.code!=='KeyK')return
      if(e.code==='Escape'){e.preventDefault();open(prefs);return}
      if(e.repeat)return
      if(e.code==='KeyO'){audioToggle();return}
      if((e.code==='Enter'||e.code==='Space')&&e.target.closest?.('button,a,input,select,textarea'))return
      if(view==='title'){
        if(e.code==='KeyM'){open(chart);return}
        if(e.code==='KeyV'){free();return}
        if(!['Enter','Space','KeyW','KeyS','KeyA','KeyD'].includes(e.code))return
        e.preventDefault()
        if((trip.incompatible||trip.blocked)&&!(!demo&&retiredGate.needed&&(e.code==='Enter'||e.code==='Space')))
          return $('play').focus({preventScroll:true})
        enter()
        if(paused())return
      }
      const command={KeyH:()=>body.classList.toggle('quiet'),KeyF:switchLight,KeyM:()=>open(chart),KeyP:closeup,KeyV:free,KeyK:still,KeyR:()=>{
        entrance=null;yaw=PI-heading;pitch=-.06;portrait=false;shoulder=.384
        if(view==='free'){
          freeFov=+$('lens').value
          camera.position.copy(player).addScaledVector(forward(),-2.48)
          camera.position.y+=1.68
        }
      }}
      if(command[e.code]){command[e.code]();e.preventDefault();return}
      if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()
      if(view==='walk'&&isShift(e.code)&&!paceTapAllowed(e))return
      held.add(e.code)
    })
    window.addEventListener('keyup',e=>{
      // A matching down/up completes one tap; blur, dialogs and view changes clear held.
      if(held.delete(e.code)&&isShift(e.code)&&paceTapAllowed(e)){sprint=!sprint;syncSprint()}
    })
    window.addEventListener('blur',release)
    document.addEventListener('visibilitychange',()=>{persist();release();if(document.hidden&&showingFlourish)duel.pauseFlourish();audio.pause(document.hidden);music.hidden(document.hidden);if(!parked)last=performance.now();if(!document.hidden)repaintForge()})
    const arena=$('battle')
    graphics.onwheel=arena.onwheel=e=>{
      if(ride||paused()||duel.active&&(duel.shoulder||e.target.closest('button,select,#hand')))return
      e.preventDefault()
      zoom(clamp(e.deltaY*.0013,-.25,.25))
    }
    graphics.onpointerdown=arena.onpointerdown=e=>{
      if(ride||paused()||view==='title'||duel.active&&(duel.shoulder||e.pointerType!=='touch'||e.target.closest('button,select,#hand')))return
      if(e.pointerType==='touch'&&body.classList.contains('quiet'))body.classList.remove('quiet')
      e.currentTarget.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      wake()
    }
    graphics.onpointermove=arena.onpointermove=e=>{
      const p=pointers.get(e.pointerId)
      if(!p||ride||paused())return
      entrance=null
      leaveLookout()
      const x=e.clientX-p.x,y=e.clientY-p.y
      p.x=e.clientX;p.y=e.clientY
      if(pointers.size===2){
        const [a,b]=[...pointers.values()],d=max(1,Math.hypot(a.x-b.x,a.y-b.y))
        if(lastPinch)zoom(Math.log(lastPinch/d))
        lastPinch=d
      }else if(!duel.active){
        const speed=e.pointerType==='touch'?.0055:.0042
        yaw+=x*speed
        pitch=clamp(pitch-y*speed,-1.384,upperPitch())
      }
    }
    graphics.onlostpointercapture=arena.onlostpointercapture=e=>{pointers.delete(e.pointerId);lastPinch=0}
    graphics.oncontextmenu=e=>e.preventDefault()
    const pad=$('stick')
    function steer(e){
      const r=pad.getBoundingClientRect()
      const x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2,m=max(32,Math.hypot(x,z))
      stick.x=x/m;stick.z=z/m
      pad.firstElementChild.style.transform='translate('+stick.x*32+'px,'+stick.z*32+'px)'
    }
    pad.onpointerdown=e=>{if(ride||paused())return;pad.setPointerCapture(e.pointerId);stickPointer=e.pointerId;steer(e)}
    pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))steer(e)}
    pad.onlostpointercapture=()=>{stickPointer=null;stick.x=stick.z=0;pad.firstElementChild.style.transform=''}
    localize()
    const params=new URLSearchParams(location.search),district=params.get('map')
    if(district&&!standModel){
      // Atlas numbers are public URL identifiers, not the internal region IDs.
      const target=regions.find(r=>r.number===district)
      if(!open(chart,target?.id))return
      // Use the same unsaved title tour as the room picker.
      const room=params.get('room')
      if(target&&/^\d+$/.test(room)){
        const area=trip.area(target.id),zone=area.zones.get(+room)
        if(zone)return jump(area,zone)
      }
      $('landmarks').querySelector('[aria-controls=survey]')?.click()
    }
  }
  if(demo){
    tour={title:true,standing,actor:tourFighter?.actor.show?tourFighter.actor:null}
    tour.actor?.show()
    $('leaveTour').hidden=false
    if(standModel)$('demoFace').hidden=lion
    else if(demo==='tsubaki')$('guestPractice').hidden=$('demoFlourish').hidden=false
    else { $('demoFight').hidden=false;$('demoFlourish').hidden=!tour.actor?.flourish }
    $('demoTempest').hidden=$('demoTrueTempest').hidden=demo!=='akari'
    if(bladeTour)$('demoFight').hidden=$('demoFlourish').hidden=false
    player.copy(birth)
    heading=PI;yaw=-PI;pitch=-.025
    portrait='figure';portraitDistance=3.57;shoulder=0
    setDistance(3.6,false)
    setView('walk')
  }else title()
  draw(0)
  load.value=100
  body.classList.add('ready')
  settleLoading() // Covers a disabled or absent fade.
  $('play').onclick=enter
  $('fly').onclick=$('switch').onclick=free
  $('portrait').onclick=()=>closeup()
  $('resume').onclick=()=>prefs.close()
  $('restart').onclick=()=>{prefs.close();title()}
  // Even a zero-time frame enters the spawn tile and saves after the handover.
  const resize=()=>{
    resized=false
    if(!pipeline3d.resize())return
    if(story.open&&forgeShot)showForge() // resizing clears the otherwise paused canvas
    else if(story.open&&story.dataset.shot==='votive')lookAtAltar()
    else if(!covered())draw(0)
  }
  if(window.ResizeObserver)new ResizeObserver(resize).observe(graphics)
  else window.addEventListener('resize',resize)
  window.addEventListener('resize',()=>resized=true)
  bindInput()
  requestAnimationFrame(animate)
}
