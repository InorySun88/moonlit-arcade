// Chapter II route receipts are session-local movement evidence persisted with
// roomExploration on the live and checkpoint snapshots. No inventory, lord or
// chapter-one flags are manufactured by these helpers.
export const doors=Object.freeze({
  keep:['1:20:1','10:0:16'],clock:['1:1:1','11:0:18'],
  chapel:['1:43:1','2:1:2'],keepPorch:['10:10:5','2:119:5'],clockPorch:['11:10:74','2:129:5'],
  keepChapelMirror:['10:30:3','2:113:1'],clockChapelMirror:['11:30:57','2:116:1'],archive:['3:10:8','2:20:40']
})
const lower=[doors.keep,doors.clock],chapel=[doors.chapel,doors.keepPorch,doors.clockPorch,doors.keepChapelMirror,doors.clockChapelMirror,doors.archive]
const galleryMirrors=[['2:33:23','2:117:5'],['2:34:33','2:127:5']]
const lane=new Map([['1:56:4','1:48:1'],['1:56:5','1:48:2'],['1:56:6','1:48:3']])
const loc=k=>k.split(':').map(Number),on=(p,a,b)=>p[0]===a&&p[1]===b
const matches=(p,a,b)=>on(p,a,b)||on(p,b,a)
const seen=(s,z)=>s.zone===z||Object.keys(s.visited||{}).some(k=>k.startsWith(z+':')&&s.visited[k])
const cycle=s=>s.ngPlus||1,has45=s=>s.cleared?.['1:45']===true&&((s.roomWins?.['1:45']||0)>0||(s.bestiary?.secret_1_0?.kills||0)>0),
  has49=s=>s.worldState?.receipts?.wing_1_49?.status==='done',has158=s=>s.roomExploration?.avenue158GuardDefeated===true,
  has44=s=>s.bosses?.['1:44']===true
export const oneSeal=s=>(s.roomExploration?.keepWindSeal===true)!==(s.roomExploration?.clockNeedleSeal===true)
export const hasBoth=s=>s.roomExploration?.keepWindSeal===true&&s.roomExploration?.clockNeedleSeal===true
const record=s=>{const r=s.roomExploration?.chapterTwoSealRoute;return r?.version===1&&r.cycle===cycle(s)?r:null}
export function install(s,legacy=false){
  if(!s||record(s))return
  // Only a previously validated save can use pre-feature compatibility. A
  // fresh run, a checkpoint predating discovery, and NG+ get no new flags.
  (s.roomExploration??={}).chapterTwoSealRoute={version:1,cycle:cycle(s),step:0,towerMask:0,
    ...(legacy?{legacyChapel:[2,3,4,5,6,7,8,12].some(z=>seen(s,z))||has44(s),legacyTowerMask:(seen(s,10)||seen(s,8)?1:0)|(seen(s,11)||seen(s,7)?2:0),
      legacy158:!!s.visited?.['1:158'],legacy44:!!s.visited?.['1:44']}:{})}
}
export const discovered=s=>record(s)?.step===7||!!record(s)?.legacyChapel
export const readyFor44=s=>!!record(s)?.legacyChapel||has44(s)||((record(s)?.step||0)>=5&&has45(s)&&has49(s)&&has158(s))
export const discoveryHint=['Follow the Avenue and inspect the chapel entrance first.','请先沿大道调查礼拜堂北扉。']
export const sealText=s=>!discovered(s)?discoveryHint[1]:
  hasBoth(s)?'两道封印均已解除。':`礼拜堂封印：听风楼 ${s.roomExploration?.keepWindSeal===true?'已解':'未解'} · 金针望台 ${s.roomExploration?.clockNeedleSeal===true?'已解':'未解'}`
export const sealTextEn=s=>!discovered(s)?discoveryHint[0]:
  hasBoth(s)?'Both seals have been released.':`Chapel seals: Listening Tower ${s.roomExploration?.keepWindSeal===true?'released':'sealed'} · Needle Lookout ${s.roomExploration?.clockNeedleSeal===true?'released':'sealed'}`
const e48=['1:48:9','1:49:1'],e158=['1:26:6','1:158:1'],e40=['1:158:7','1:40:3']
export function walkReason(s,from,to){
  const r=record(s);if(!r||r.legacyChapel||!from||!to)return ''
  const [z,n]=loc(to),[a,m]=loc(from)
  if(z!==1||a!==1)return ''
  if(lane.get(from)===to&&!has45(s))return '先挑战西营的鸦旗首领。'
  if(on(e48,from,to)&&r.step<1||on(e48,to,from)&&r.step<2)return '请由仪仗广场进入收旗池。'
  if(on(e158,from,to)&&!(r.step>=2&&has49(s))||on(e158,to,from)&&r.step<3)return '请先通过号手长房。'
  if(on(e40,from,to)&&!(r.step>=3&&has158(s))||on(e40,to,from)&&r.step<4)return '请先击败紫钩守军长。'
  if(n===158&&m!==158&&!on(e158,from,to)&&r.step<3&&!r.legacy158)return '请从执拍者一侧进入守军长房间。'
  if(n===44&&m!==44&&!readyFor44(s)&&!r.legacy44)return '请先完成大道沿途的两处守关战。'
  return ''
}
export function mapReason(s,id,node,visited){
  const r=record(s);if(!r)return ''
  if(id===1&&!r.legacyChapel){
    if(node===158&&r.step<3&&!r.legacy158)return '请从执拍者一侧步行至守军长。'
    if(node===44&&!readyFor44(s)&&!r.legacy44)return '请先完成大道沿途的两处守关战。'
  }
  if(id!==s.zone&&id===2&&!r.legacyChapel)return '请亲自走过连接礼拜堂的门。'
  const bit=id===10?1:id===11?2:0
  if(id!==s.zone&&bit&&!(r.legacyTowerMask&bit))return '请亲自通过对应塔楼南扉。'
  if(id===s.zone&&[2,10,11].includes(id)&&!visited&&!(id===2?r.legacyChapel:!!(r.legacyTowerMask&bit)))return '初访请步行。'
  return ''
}
export function walk(s,from,to){
  const r=record(s);if(!r||r.legacyChapel||walkReason(s,from,to)||!from||!to)return false
  const prev=r.step,[z,n]=loc(to)
  if(z!==1||loc(from)[0]!==1)return false
  if(prev===0&&has45(s)&&lane.get(from)===to)r.step=1
  if(prev===1&&on(e48,from,to))r.step=2
  if(prev===2&&has49(s)&&on(e158,from,to))r.step=3
  if(prev===3&&has158(s)&&on(e40,from,to))r.step=4
  if(prev===4&&n===34&&loc(from)[1]!==34)r.step=5
  if(prev===5&&has44(s)&&on(['1:79:3','1:43:1'],from,to))r.step=7
  return prev!==r.step
}
// Called exclusively for a genuine physical passage at its exact two cells.
// grant overrides only a local chapter restriction / new southern approach.
// The old low chapel bolts, high mirrors and independent lifts still have
// to supply a real passage. The main chapel entrance has no old latch.
export function pair(s,from,to){
  const r=record(s);if(!r)return null
  const [src]=loc(from),[dst]=loc(to)
  for(const [i,p] of lower.entries()){
    const mask=1<<i
    if(on(p,from,to)){
      // A previously admitted lower tower retains its own old bolt unless
      // the player actually completes the new route discovery.
      if(r.legacyTowerMask&mask&&r.step!==7)return null
      return discovered(s)?'south':'deny-discovery'
    }
    if(on(p,to,from)&&discovered(s)&&(r.towerMask&mask))return 'south'
  }
  if(dst===2&&!r.legacyChapel){
    // Only these two round trips stay inside an already admitted chapel.
    // Keep every other pair on its own external entry/bolt policy.
    if(src===2&&r.chapelEntered&&discovered(s)&&hasBoth(s)&&galleryMirrors.some(p=>matches(p,from,to)))return 'chapel'
    if(!chapel.some(p=>on(p,from,to)))return 'deny-pair'
    if(!discovered(s)||!hasBoth(s))return 'deny-seals'
    // Archive admission retains all original entitlement. Lower-tower
    // mirrors/corridors do not unlock a higher district.
    return src===3?null:'chapel'
  }
  if(src===2&&r.chapelEntered&&hasBoth(s)&&chapel.some(p=>on(p,to,from)))
    return dst===1||dst===10&&(r.towerMask&1)||dst===11&&(r.towerMask&2)?'chapel':null
  if((dst===10||dst===11)&&!(r.legacyTowerMask&(dst===10?1:2))&&!(r.towerMask&(dst===10?1:2)))return 'deny-first-tower'
  return null
}
export function cross(s,from,to){
  const r=record(s);if(!r)return
  for(const [i,p] of lower.entries())if(on(p,from,to)&&discovered(s))r.towerMask|=1<<i
  if(hasBoth(s)&&discovered(s)&&chapel.some(p=>on(p,from,to)))r.chapelEntered=true
}
// No broad blocksZone override. This gate is available to the battle engine
// only for a Journey that is occupying an actual visited cell on a legally
// admitted lower floor (including optional reachable side rooms) or chapel.
const local=new WeakMap()
export const registerBattleSite=(s,get)=>local.set(s,get)
export function localBattleAllowed(s,ctx){
  const tile=local.get(s)?.(),r=record(s)
  if(!tile||!r||!discovered(s)||ctx.zone!==s.zone||ctx.node!==s.node||tile.id!==s.node||
    !s.roomExploration.rooms?.[s.zone+':'+s.node]?.visited?.[tile.cell])return false
  if(s.zone===10||s.zone===11)return !!(r.towerMask&(s.zone===10?1:2))
  return s.zone===2&&!!r.chapelEntered&&hasBoth(s)
}

// Presentation uses the same state, not a second set of quest flags.
const westChief=1<<3,insideBannerPool=1<<10
const routeBits=(s,r)=>(r.step||0)|(has45(s)?westChief:0)|(+has49(s)<<4)|(+has158(s)<<5)|(+has44(s)<<6)|(+!!s.roomExploration.keepWindSeal<<7)|(+!!s.roomExploration.clockNeedleSeal<<8)|(+!!r.legacyChapel<<9)|(s.zone===1&&s.node===48?insideBannerPool:0)
// First chapel entry retires the automatic objective, but changes no path permissions.
export function revision(s){const r=record(s);return r?routeBits(s,r)|(+!!r.chapelEntered<<11):0}

// Only a bidirectionally unlocked Banner Pool gate can ignore the occupied
// side. Keep the HUD revision intact; the tree also needs legacy entry rights.
export function avenueTreeRevision(s){
  const r=record(s),bits=r?routeBits(s,r):0
  const directed=r&&(r.legacyChapel||(bits&westChief))?bits&~insideBannerPool:bits
  const policy=r?directed|(+!!r.legacy44<<11)|(+!!r.legacy158<<12)|(1<<13):0
  return (s.roomExploration?.avenueGates||0)+policy*65536
}
export function avenueTarget(s,m,at){
  const r=record(s),tile=(id,c)=>m.zones.get(id)?.cells.find(t=>t.cell===c),centre=id=>m.zones.get(id).center
  if(!r||r.legacyChapel)return centre(has44(s)?43:44)
  if(r.chapelEntered)return null // An explicit end, not a request for a fallback marker.
  const approach=(a,c,b,k)=>at===tile(a,c)?tile(b,k):tile(a,c)
  switch(r.step){
  case 0:return has45(s)?(at?.id===56?tile(48,2):centre(56)):m.zones.get(45).bossTile||centre(45)
  case 1:return approach(48,9,49,1)
  case 2:return has49(s)?approach(26,6,158,1):tile(49,1)
  case 3:return has158(s)?approach(158,7,40,3):tile(158,5)
  case 4:return centre(34)
  case 5:return has44(s)?centre(43):m.zones.get(44).bossTile||centre(44)
  default:return !s.roomExploration.keepWindSeal?tile(20,1):!s.roomExploration.clockNeedleSeal?tile(1,1):centre(43)
  }
}
export function avenueGuide(s){
  const r=record(s);if(!r||r.legacyChapel||s.zone!==1)return
  const step=r.step
  if(step===0)return has45(s)?['Return to the Absent Host and cross the Banner Pool gate.','返回仪仗广场，由收旗池门继续。']:['Defeat the Raven-Banner chief in the western camp.','先去西营击败鸦旗首领。']
  if(step===1)return ['Cross the eastern doorway to the Trumpeter’s Hall.','从收旗池东门进入号手长房。']
  if(step===2)return has49(s)?['Follow the Conductor to the next guard post.','沿执拍者前往下一处守关房。']:['Defeat the guards in Trumpeter’s Hall.','击败号手长房的守军。']
  if(step===3)return has158(s)?['Proceed through the guard room’s door toward the Revised Score.','从守关房通往改写的乐谱。']:['Defeat the Purple-Hook Captain.','击败紫钩守军长。']
  if(step===4)return ['Follow the eastern route back to Rally Shrine.','沿东院回合军歇所。']
  if(step===5)return has44(s)?['Inspect the chapel entrance.','到礼拜堂北扉调查。']:['Defeat the lord of the Avenue.','击败大道领主。']
  return sealObjective(s,r)
}
function sealObjective(s,r){
  if(r.chapelEntered||oneSeal(s))return [sealTextEn(s),sealText(s)]
  return hasBoth(s)?['Both seals are released. Return to the chapel.','双封印已解，返回礼拜堂。']:['Inspect the seals in the lower Keep and Clock Tower, in either order.','分别前往主塔、时计塔下层解印，顺序不限。']
}
// Only the districts admitted on this route. Legacy travel and the Chapter I
// cellar/front-gate advice retain their own guidance; never grant progression.
export function partyRouteGuide(s){
  if(s.zone===1)return avenueGuide(s)
  const r=record(s)
  if(!r||r.legacyChapel||r.step!==7)return
  if(s.zone===2&&r.chapelEntered||s.zone===10&&(r.towerMask&1)||s.zone===11&&(r.towerMask&2))return sealObjective(s,r)
}
