// Only the approved complete films are playable. The source frame here is an
// integrity check, never a substitute for the cut's actual cue clock.
export const partners={
  partner_tsubaki:{id:'partner_tsubaki',name:'椿 · 返棘连斩',film:'tsubaki',unlock:()=>true,
    groups:[
      [[188,20],[204,32]],
      [[285,8],...[292,296,300,303,310,317,322,326,329,332].map(f=>[f,6]),[337,12]],
      [[363,17],[373,17],[381,17],[389,32],[403,32]],
      [[422,17],[431,17],[443,17],[460,39]],[[533,83],[637,300],[660,480]]
    ]},
  partner_fujino:{id:'partner_fujino',name:'藤乃 · 狮誓破阵',film:'fujino',
    unlock:s=>s.roomExploration?.wallDoors?.breach===true,
    groups:[[[139,129],[195,157]],[[241,86],[285,177]],[[366,143]],[[531,91],[548,97]],[[572,320]]]}
}
const permits=new WeakMap()
export function partnerMark(s,id){
  const p=Object.hasOwn(partners,id)&&partners[id],b=s.battle,e=b?.enemies[b.enemyIndex]
  if(!p||!b||!e||e.hp<=0||!e.instanceId||s.gameOver||!p.unlock(s))return
  const mark={p,b,e,turn:b.turn,wave:b.wave,version:b.events.length}
  return {p,e,live:(current=s)=>current===s&&s.battle===b&&b.enemies[b.enemyIndex]===e&&b.turn===mark.turn&&
    b.wave===mark.wave&&b.events.length===mark.version&&e.hp>0&&!s.gameOver&&p.unlock(s)}
}
// Called only by the presentation controller after the actual actor, matching
// enemy and effect resources have loaded and the first render succeeded.
export function partnerPermit(mark,film){
  if(!mark?.live()||!film?.cues||typeof film.draw!=='function')return
  const groups=mark.p.groups,rows=groups.flat(),cues=film.cues
  if(rows.length!==cues.length||rows.some(([frame],i)=>frame!==cues[i].frame||
    !(cues[i].at>=0&&cues[i].at<film.duration)||i&&cues[i-1].at>=cues[i].at))return
  const permit={}
  permits.set(permit,{mark,cues:cues.map(c=>c.at)})
  return permit
}
export function partnerUse(G,s,p,permit){
  const prepared=permits.get(permit)
  if(!prepared||prepared.mark.p!==p||!prepared.mark.live(s))return {ok:false,reason:'当前目标或伙伴演出尚未就绪'}
  permits.delete(permit)
  const {mark:{e},cues}=prepared,b=s.battle,lockedWave=b.wave
  // Snapshot the player's effective ATK at commitment, not at asynchronous
  // film preflight. Equipment ATK is already in this stat; the separate
  // manually played card-damage affix does not apply to assists.
  const attack=G.actorAtk(s),total=p.groups.flat().reduce((sum,[,weight])=>sum+weight,0)
  const source='assist:'+p.id,card={id:p.id,name:p.name},budget={sum:0,paid:0,total}
  let i=0
  b.assistCharge=0
  b.events.push({type:'partner-start',id:p.id,target:e.instanceId,wave:lockedWave,turn:b.turn})
  for(const [group,rows] of p.groups.entries()){
    if(s.battle!==b||b.wave!==lockedWave||b.enemies[b.enemyIndex]!==e||e.hp<=0||b.hp<=0)break
    const window={group,roll:null,first:true}
    for(const [,weight] of rows){
      if(b.enemies[b.enemyIndex]!==e||b.wave!==lockedWave||e.hp<=0||b.hp<=0)break
      const n=b.events.length
      G.damageEnemy(s,attack*weight/100,'physical',{source,assist:true,card,
        hit:i+1,hits:cues.length,partner:{window,budget,weight}})
      for(let j=n;j<b.events.length;j++)if(b.events[j].target===e.instanceId&&['damage','evade'].includes(b.events[j].type))
        Object.assign(b.events[j],{source,partnerAt:cues[i],partnerGroup:group+1,hit:i+1})
      i++;window.first=false
    }
  }
  G.settleGuestCard(s)
  G.log(s,p.name+' · 伙伴技结束。')
  return {ok:true}
}
