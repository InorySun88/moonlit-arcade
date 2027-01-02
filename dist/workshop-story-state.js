import {workshopScenes} from './workshop-story-scenes.js'
// Persisted authored Chapter 01 order. Pure progression only; scene playback,
// terrain, encounter and save writers remain explicit integration boundaries.
// Never derive this state from a cleared lord, a visited cell or breach.open.
export const phases=Object.freeze({
  intact:0, royalFall:1, royalExit:3, plazaSeen:4, roadLost:5,
  separated:6, frontLost:7, wallGuard:8, wallWon:9
})
const transitions=Object.freeze([
  {id:'royal-fall',from:0,to:1,site:[754,1]},
  {id:'royal-exit',from:1,to:3},
  {id:'plaza-sighting',from:3,also:1,to:4},
  {id:'direct-road-strike',from:4,to:5,scene:true},
  {id:'party-strike',from:5,to:6},
  {id:'astrology-front-strike',from:6,to:7,needsJuzo:true},
  {id:'wall-guard-before',from:7,to:8,site:[840,1]},
  {id:'wall-guard-dialogue',from:8,to:9,site:[840,1],victory:'wall_guard_840'}
].map(t=>Object.freeze(t)))
const byId=new Map(transitions.map(t=>[t.id,t]))
const optional='wall-duel'
// The meeting is on solid ground close to the second strike. The field actor,
// approach radius and first cinematic use the same map-space coordinates.
export const plazaMeet=Object.freeze({room:85,cell:36,x:2.78,z:-421.20,approachX:2,approachZ:-420.5,radius:2.2})
export const nearPlazaMeet=(node,pos)=>node===plazaMeet.room&&Math.hypot(pos.x-plazaMeet.approachX,pos.z-plazaMeet.approachZ)<plazaMeet.radius
// A real earlier lord victory can only predate this sequence in an already
// existing save. Retire its unfinished live-beast presentation, not its
// historical cursor/terrain, loot, or guard receipts. An applied third shot
// may still be on its last page; it already owns the exposed ascent terrain.
export const retiredWorkshopStory=state=>{
 const s=state?.roomExploration?.outerWorkshopStory
 return !!s&&!!state.bosses?.['0:26']&&(s.phase<phases.frontLost||s.pending===optional)
}
export const waitingJuzo=(s,state)=>s&&!retiredWorkshopStory(state)&&s.phase>=phases.royalFall&&workshopPhase(s)<phases.separated
export const workshopBeastLocked=state=>{
 const s=state?.roomExploration?.outerWorkshopStory
 return !!s&&s.phase<phases.wallWon&&!state.bosses?.['0:26']
}
export const beastWait=['Finish the workshop route and its rooftop battle first.','先走完工坊路线，击退屋顶的守卫。']
const starts=(t,p)=>!!t&&(t.from===p||t.also===p)
export const version=2
const validPhase=n=>Number.isInteger(n)&&n>=phases.intact&&n<=phases.wallWon
export const newWorkshopStory=()=>({version,phase:phases.intact})
export function readWorkshopStory(log){
  const s=log?.outerWorkshopStory
  if(!s)return null
  // Old numbers 0/1/3..9 keep their meaning. Validate a retired, interrupted
  // rescue before consuming its cursor; do not award a meeting or move feet.
  if(s.version===1){
    const rescue=s.pending==='juzo-rescue'
    if(rescue){
      if(s.phase!==1||!Number.isInteger(s.page)||s.page<0||s.page>=7||s.applied!=null||
         s.cueDone!=null&&(s.page>1||s.cueDone!==s.page))throw Error('外墙剧情存档阶段无效')
      delete s.pending;delete s.page;delete s.cueDone
    }else if(s.pending==='plaza-sighting'){
      // The old insert started at 85:14, about 46 m from Juzo's new mark.
      // It never meant that the player met him. Keep the exit receipt and
      // the saved feet; only a real approach can start the new conversation.
      if(s.phase!==3||!Number.isInteger(s.page)||s.page<0||s.page>1||s.applied!=null||
         s.cueDone!=null&&s.cueDone!==s.page)throw Error('外墙剧情存档阶段无效')
      delete s.pending;delete s.page;delete s.cueDone
    }else if(s.phase===2){
      if(s.pending&&s.pending!=='royal-exit')throw Error('外墙剧情存档阶段无效')
      s.phase=phases.royalFall
    }else if(s.pending==='royal-exit')throw Error('外墙剧情存档阶段无效')
    s.version=version
  }
  if(s.version!==version||!validPhase(s.phase)||s.phase===2||
     s.watch!=null&&(s.watch!==true||s.phase!==phases.wallWon)||
     s.juzoArrived!=null&&(s.juzoArrived!==true||workshopPhase(s)<phases.separated)||
     s.phase>=phases.frontLost&&!s.juzoArrived||
     s.pending&&(!Number.isSafeInteger(s.page)||s.page<0||s.page>=(workshopScenes[s.pending]?.length||0))||
     !s.pending&&s.page!=null||
     s.applied!=null&&(s.applied!==true||!terrainBeats.has(s.pending))||
     s.cueDone!=null&&(!s.pending||s.cueDone!==(s.page||0))||
     s.pending&&(s.pending===optional?s.phase!==phases.wallWon||s.watch:!starts(byId.get(s.pending),s.phase)))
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
  if(!starts(t,story.phase)||!(t.scene?scene:walk))return false
  if(t.id==='plaza-sighting'&&approach!=='juzo-plaza')return false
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
    if(!starts(t,story.phase))return false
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

// The grille behind the fallen gate still needs the release at the Rain Curb.
export function royalGateShut(state){
  const log=state?.roomExploration,s=log?.outerWorkshopStory
  return !!s&&!retiredWorkshopStory(state)&&(s.phase===phases.royalFall||s.phase===phases.royalExit)&&!log.wallDoors?.['750-85']
}
// Inside the Royal Workshop these two stretches are a search for the way on:
// the room's own sign says more than the chapter's objective.
export const royalSigns=state=>state.zone===0&&(state.node>=750&&state.node<870||state.node>=86&&state.node<=88)&&(royalGateShut(state)||
  !retiredWorkshopStory(state)&&state.roomExploration?.outerWorkshopStory?.phase===phases.frontLost)
export function workshopGuide(state,t=(_,zh)=>zh){
  const s=state?.roomExploration?.outerWorkshopStory
  if(!s||retiredWorkshopStory(state)||!state.worldState?.flags?.field_post_juzo_departed||state.zone!==0)return null
  const guide=[
    ['Follow Juzo through the Royal Workshop.','跟着重藏进入王家工坊。'],
    ['Get through the Royal Workshop and meet Juzo in the Broken Forecourt.','穿过王家工坊，到裂谷前院的广场和重藏会合。'],
    null, // retired v1 rescue; never an active objective
    ['Meet Juzo in the middle of the Broken Forecourt.','到裂谷前院中央和重藏会合。'],
    ['Look towards the distant duel.','望向远处的战斗。'],
    ['Stay back from the severed road.','小心断裂的道路。'],
    ['Follow the winding rubble path towards the Observatory.','沿曲折的废墟道路前往占星工坊。'],
    ['Return through the Royal Workshop, climb to the roof.','返回王家工坊，穿过废墟登上楼顶。'],
    ['Get past the guard before climbing the outer wall.','击退城墙前的守卫，再登上外城墙。']
  ][s.phase]
  return guide?t(...guide):null
}
