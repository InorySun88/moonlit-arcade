// Weapon rule ① and school rule ② for the five weapons that share this pipeline.
// A physical card of the wielded weapon owns its rules. Copies, borrowed cards,
// incarnations and summons keep only their printed technique ③.
import {hammer} from './arts/hammer.js'
import {spear} from './arts/spear.js'
import {bow} from './arts/bow.js'
import {whip} from './arts/whip.js'
import {special} from './arts/special.js'
export const books={hammer,spear,bow,whip,special}
const live=b=>books[b?.arm]&&!b.summon&&!b.morph
export const native=(b,d)=>!!(live(b)&&d?.family===b.arm&&d.move&&!d.copied&&!d.aspect&&!d.move.counter)
// A new round spends what the last one built; changing weapons drops everything.
export function clear(b,turn=false){
  for(const k in books)books[k].clear?.(b,turn)
}
// Read-only: the same quote drives the card face, the hint and the resolution.
export function quote(s,d,q){
  if(native(s.battle,d))return books[d.family].quote(s,d,q)
}
// A channelled finisher lands its later hits at a quarter, so they count as a quarter.
export const weight=(channel,hits)=>channel&&!channel.full?1+(hits-1)/4:hits
// Landed hits per enemy. A dodge leaves no damage event, so it never counts.
export function tally(events,id){
  const hits=new Map
  for(const e of events)if(e.type==='damage'&&!e.overkill&&e.skillId===id)hits.set(e.target,(hits.get(e.target)||0)+1)
  return hits
}
// Follow-up strikes are part of the card that threw them: no new heat, decay or chain step.
// Those marked free fly whether or not the card itself lands. The rest answer a landed main hit,
// and one marked own needs that hit on its own target. Returns the landed hits of each strike,
// in order, and nothing for one that was never thrown.
export function strikes(s,d,p,ctx,main){
  const b=s.battle,selected=b.enemies[b.enemyIndex],struck=[]
  for(const [i,x] of (p.art?.strikes||[]).entries()){
    if(!x.n||main&&!main.size&&!x.free||x.own&&!main?.has(x.target)||!b.enemies.some(e=>G.attackable(b,e)))continue
    const at=b.enemies.findIndex(e=>e.instanceId===x.target)
    if(x.target&&!G.attackable(b,b.enemies[at]))continue
    const from=b.events.length
    if(x.target)G.selectAttackTarget(s,at)
    else if(G.attackable(b,selected))G.selectAttackTarget(s,b.enemies.indexOf(selected))
    else continue
    const child={...ctx,card:x.card||d,damage:0,lift:false,slam:false,follow:true,forceCrit:x.crit??ctx.forceCrit}
    if(x.card)b.events.push({type:'card-start',turn:b.turn,id:x.card.id,instanceId:d.id,name:x.name,text:x.name,pursuit:true,scale:b.scale,heat:b.heat,
      targetSide:'enemy',targetMode:x.all?'all':'single',targets:b.enemies.filter((e,i)=>G.attackable(b,e)&&(x.all||i===b.enemyIndex)).map(e=>e.instanceId),cost:0})
    // This volley belongs to the current paid action, including recovery contacts.
    for(let left=x.n;left>0;){
      const n=x.chase?1:left
      if(!G.attackable(b,b.enemies[b.enemyIndex]))break
      const prey=x.hunted&&ctx.prey===b.enemies[b.enemyIndex].instanceId
      G.effect(s,{op:'damage',mult:(prey?x.hunted:x.power)/100,hits:n,boundTarget:x.target,cast:x.chase?x.n-left+1:undefined,channel:x.channel&&{...x.channel,free:true},targetMode:x.all?'all':'single'},child)
      left-=n
    }
    ctx.damage=(ctx.damage||0)+child.damage
    struck[i]=tally(b.events.slice(from),child.card.id)
  }
  if(G.attackable(b,selected)&&b.enemies[b.enemyIndex]!==selected)G.selectAttackTarget(s,b.enemies.indexOf(selected))
  return struck
}
// hit.main: landed hits of the card itself. hit.struck: landed hits of each follow-up strike.
export function settle(s,d,p,hit,stack){
  if(p.art)books[d.family].settle?.(s,d,p,hit,stack)
}
// Raised limits and waived conditions belong to the school of the card being played.
export const cap=(b,d,key,base)=>native(b,d)?books[d.family].caps?.[d.move.school]?.[key]||base:base
export const trigger=(b,d)=>native(b,d)&&!!books[d.family].trigger?.(b,d.move)
export const forms=(b,d)=>native(b,d)&&books[d.family].forms?.(b,d)||0
export const fuses=(b,d)=>native(b,d)&&!!books[d.family].fuses?.(b,d.move)
// Used by the hint only. A loaded payoff is worth more than another setup card.
export const weigh=p=>p.art?(p.art.heavy?25:0)+Math.min(70,(p.art.strikes||[]).reduce((n,x)=>n+weight(x.channel,x.n)*(x.expect||x.power),0)/12):0
export const recipe=(family,style)=>books[family]?.decks[style]
export const readout=b=>live(b)?books[b.arm].readout(b):''
export const rules=m=>{
  for(const k in books)if(books[k].schools[m.school])return [books[k].common,books[k].schools[m.school],books[k].caps?.[m.school]]
}
// A saved fight snapshots every card face. Refresh the rules, never the piles or physical IDs.
export function refresh(b,cards){
  for(const d of Object.values(b?.cardData||{})){
    const now=cards[d.origin||d.id]
    if(d.aspect||!now?.move||!books[now.family]||d.desc===now.desc)continue
    for(const k of ['move','desc','heat','gate','mult','targetMode','targetSide','tags'])d[k]=now[k]
  }
}
const G=globalThis.SoulGame
export const arts=G.arts={books,native,clear,quote,tally,strikes,settle,cap,trigger,forms,fuses,weigh,recipe,readout,rules,refresh}
