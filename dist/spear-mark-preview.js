// Display only. Read the already-quoted grant, using the slot left on each
// living enemy; do not simulate a hit, advance RNG or write to the quote.
import {markCap} from './rules/arts/spear.js'

export function handDetail(b,card,p){
  if(card.move?.school!=='relay'||!p?.art?.plant||!p.art.note||!p.detail)return p?.detail
  const slot=(e)=>Math.min(p.art.plant,Math.max(0,markCap-(e.spearMarks||0)))
  const target=b.enemies[b.enemyIndex]
  const peers=b.enemies.flatMap((e,i)=>e!==target&&e.hp>0?[(i+1)+'号'+e.name+'+'+slot(e)]:[])
  const label=peers.length?'命中后，存活敌人枪标：'+['当前目标+'+slot(target),...peers].join('、'):
    '命中后若目标存活，枪标+'+slot(target)
  return p.detail.replace(p.art.note,()=>label)
}
