import {workshopScenes} from './workshop-story-scenes.js'
// Persisted authored Chapter 01 order. Pure progression only; scene playback,
// terrain, encounter and save writers remain explicit integration boundaries.
// Never derive this state from a cleared lord, a visited cell or breach.open.
export const phases=Object.freeze({
  intact:0, royalFall:1, rescued:2, royalExit:3, plazaSeen:4, roadLost:5,
  separated:6, frontLost:7, wallGuard:8, wallWon:9
})
const transitions=Object.freeze([
  {id:'royal-fall',from:0,to:1,site:[754,1]},
  {id:'juzo-rescue',from:1,to:2,site:[752,1]},
  {id:'royal-exit',from:2,to:3},
  {id:'plaza-sighting',from:3,to:4,site:[85,14]},
  {id:'direct-road-strike',from:4,to:5,scene:true},
  {id:'party-strike',from:5,to:6},
  {id:'astrology-front-strike',from:6,to:7,needsJuzo:true},
  {id:'wall-guard-before',from:7,to:8,site:[840,1]},
  {id:'wall-guard-dialogue',from:8,to:9,site:[840,1],victory:'wall_guard_840'}
].map(t=>Object.freeze(t)))
const byId=new Map(transitions.map(t=>[t.id,t]))
const optional='wall-duel'
export const version=1
const validPhase=n=>Number.isInteger(n)&&n>=phases.intact&&n<=phases.wallWon
export const newWorkshopStory=()=>({version,phase:phases.intact})
export function readWorkshopStory(log){
  const s=log?.outerWorkshopStory
  if(!s)return null
  if(s.version!==version||!validPhase(s.phase)||
     s.watch!=null&&(s.watch!==true||s.phase!==phases.wallWon)||
     s.juzoArrived!=null&&(s.juzoArrived!==true||workshopPhase(s)<phases.separated)||
     s.phase>=phases.frontLost&&!s.juzoArrived||
     s.pending&&(!Number.isSafeInteger(s.page)||s.page<0||s.page>=(workshopScenes[s.pending]?.length||0))||
     !s.pending&&s.page!=null||
     s.applied!=null&&(s.applied!==true||!terrainBeats.has(s.pending))||
     s.cueDone!=null&&(!s.pending||s.cueDone!==(s.page||0))||
     s.pending&&(s.pending===optional?s.phase!==phases.wallWon||s.watch:byId.get(s.pending)?.from!==s.phase))
    throw Error('外墙剧情存档阶段无效')
  return s
}
export function workshopTerrain(story){
  if(!story)return {royal:true,plaza:true,road:true,split:true,astrology:true,legacy:true}
  const p=workshopPhase(story)
  return {royal:p>=phases.royalFall,plaza:p>=phases.royalFall,road:p>=phases.roadLost,
    split:p>=phases.separated,astrology:p>=phases.frontLost,legacy:false}
}
export function workshopBeat(story,id,{zone,node,cell,walk,scene,visit,tour,victory,approach}={}){
  if(!story||zone!==0||visit||tour||story.pending)return false
  if(id===optional)return story.phase===phases.wallWon&&story.watch!==true&&node===491&&cell===2
  const t=byId.get(id)
  if(t?.from!==story.phase||!(t.scene?scene:walk))return false
  if(t.id==='party-strike'&&approach!=='party-crater')return false
  if(t.id==='royal-exit'&&approach!=='royal-gate')return false
  if(t.needsJuzo&&(!story.juzoArrived||approach!=='astrology-front'))return false
  if(t.site&&(node!==t.site[0]||cell!==t.site[1]))return false
  return !t.victory||victory===t.victory
}
export function beginWorkshopBeat(story,id,context){
  if(!workshopBeat(story,id,context))return false
  story.pending=id;story.page=0
  return true
}
export function completeWorkshopBeat(story,id){
  if(!story||story.pending!==id)return false
  if(id===optional){
    if(story.phase!==phases.wallWon||story.watch)return false
    story.watch=true
  }else{
    const t=byId.get(id)
    if(!t||t.from!==story.phase)return false
    story.phase=t.to
  }
  delete story.pending;delete story.page;delete story.applied;delete story.cueDone
  return true
}
export function juzoEnteredWorkshop(story,{zone,node,cell,tour,walk}={}){
  // The actor driver supplies the true crossed sill tile. A dialogue skip
  // must finish that same navigation, never fabricate early arrival.
  if(!story||workshopPhase(story)!==phases.separated||story.pending&&story.pending!=='party-strike'||story.juzoArrived||
     zone!==0||node!==92||cell!==1||tour||!walk)return false
  story.juzoArrived=true
  return true
}
// Page advancement and impact application are separate from finishing all
// lines. A save during the warning returns to the same spoken page and does
// not resurrect already-collapsed scenery or replay a paid encounter.
const terrainBeats=new Set(['royal-fall','direct-road-strike','party-strike','astrology-front-strike'])
export function workshopPhase(story){
  return story?.applied&&terrainBeats.has(story?.pending)?byId.get(story.pending).to:story?.phase
}
export function applyWorkshopImpact(story,id){
  if(!story||story.pending!==id||!terrainBeats.has(id)||story.applied)return false
  story.applied=true
  return true
}
export function advanceWorkshopPage(story,id,from,to){
  if(!story||story.pending!==id||(story.page||0)!==from||to!==from+1)return false
  story.page=to;delete story.cueDone
  return true
}
export function nextWorkshopBeat(story){
  return story?.pending??transitions.find(t=>t.from===story?.phase)?.id??null
}

export function workshopGuide(state,t=(_,zh)=>zh){
  const s=state?.roomExploration?.outerWorkshopStory
  if(!s||!state.worldState?.flags?.field_post_juzo_departed||state.zone!==0)return null
  const guide=[
    ['Follow Juzo through the Royal Workshop.','跟着重藏进入王家工坊。'],
    ['Search the nearby rubble for Juzo.','在附近的废墟寻找重藏。'],
    ['Find a way out through the damaged workshop.','在王家工坊里寻找通往外面的路。'],
    ['Go around the fallen gate into the forecourt.','绕过倒塌的门，前往工坊外的广场。'],
    ['Look towards the distant duel.','望向远处的战斗。'],
    ['Stay back from the severed road.','小心断裂的道路。'],
    ['Follow the winding rubble path towards the Observatory.','沿曲折的废墟道路前往占星工坊。'],
    ['Return through the Royal Workshop, climb to the roof.','返回王家工坊，穿过废墟登上楼顶。'],
    ['Get past the guard before climbing the outer wall.','击退城墙前的守卫，再登上外城墙。']
  ][s.phase]
  return guide?t(...guide):null
}
