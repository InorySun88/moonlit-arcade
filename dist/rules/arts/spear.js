// 枪标: light thrusts plant spears, a heavy thrust pulls them all.
export const markCap=6
const marks=e=>e.spearMarks||0
const alive=b=>b.enemies.filter(e=>e.hp>0)
const pulls=m=>!!(m.gate||m.finish)
export const spear={
  common:'枪牌攻击命中，在敌人身上留1枚「枪标」，每名敌人最多6枚。强攻和终结命中后引爆目标的全部枪标，每枚追加1击，威力为85%×枪标数。回合结束或换武清空。',
  schools:{
    gale:'命中浮空目标多留2枚枪标；引爆浮空目标的枪标时威力翻倍。',
    relay:'单体攻击也给其他敌人留1枚枪标；引爆时，全场的枪标一起炸开。与上一张不同名时再多留1枚。引爆过枪标后，本回合视为换过武器。',
    banner:'每立1面旗就多1面军旗，最多4面，留在场上直到换武。每次攻击后，不论本招是否命中，每面军旗（含本张）令全体追加1击300%。'
  },
  // Copies of each move in the practice order: openers, engine, then the payoff.
  decks:{gale:[3,2,3,2,2,2,2,2,2],relay:[3,2,3,2,3,1,2,1,3],banner:[3,2,3,3,2,2,2,2,1]},
  trigger:(b,m)=>m.school==='relay'&&!!b.pulled&&['entry','transfer'].includes(m.when),
  clear(b,turn){
    if(!turn)delete b.banners
    delete b.pulled
    for(const e of b.enemies)delete e.spearMarks
  },
  quote(s,d,{all,lift,rate,cards}){
    const b=s.battle,m=d.move,foe=b.enemies[b.enemyIndex],q={strikes:[]}
    // Marks are planted and pulled after the thrust lands, so its own launch already counts.
    const air=e=>!!e.airborne||!!lift&&(all||e===foe)
    const last=b.previousCard
    if(!m.power)return m.school==='banner'&&m.flag?{raise:1,note:'军旗 '+Math.min(4,(b.banners||0)+1)+'/4'}:undefined
    q.raise=+(m.school==='banner'&&!!m.flag)
    const flags=m.school==='banner'?Math.min(4,(b.banners||0)+q.raise):0
    if(flags)q.strikes.push({all:true,free:true,n:flags,power:300*rate})
    if(pulls(m)){
      q.pull=true;q.marks=0
      for(const e of all||m.school==='relay'?alive(b):[foe])if(marks(e)){
        q.marks+=marks(e)
        q.strikes.push({target:e.instanceId,own:m.school!=='relay',n:marks(e),power:85*marks(e)*(m.school==='gale'&&air(e)?2:1)*rate})
      }
      q.note=q.marks?'引爆枪标 ×'+q.marks:'没有枪标'
    }else{
      q.plant=1+(m.school==='relay'&&!!cards[last]?.move&&last!==(d.origin||d.id))
      const gain=Math.min(Math.max(0,markCap-marks(foe)),q.plant+(m.school==='gale'&&air(foe)?2:0))
      q.note=(all&&b.enemies.some(e=>e!==foe&&e.hp>0)?'当前目标':'')+'命中后枪标+'+gain
    }
    return q
  },
  settle(s,d,{art},{main,struck}){
    const b=s.battle,m=d.move
    if(art.raise)b.banners=Math.min(4,(b.banners||0)+1)
    if(!m.power||!main.size)return
    if(art.pull){
      // Only spears that went off are gone. A standard's volley pulls nothing.
      for(const [i,x] of art.strikes.entries())if(x.target&&struck[i]){
        b.pulled=true
        // The pull happened even if its marked owner died and left the field.
        delete b.enemies.find(e=>e.instanceId===x.target)?.spearMarks
      }
      return
    }
    // A relay plants on the formation the thrust actually hit, not a fresh
    // formation that appeared after its last impact.
    const spread=m.school==='relay'&&b.enemies.some(e=>main.has(e.instanceId))
    for(const e of alive(b))if(main.has(e.instanceId)||spread)
      e.spearMarks=Math.min(markCap,marks(e)+art.plant+(m.school==='gale'&&e.airborne?2:0))
  },
  readout:b=>['枪标 '+marks(b.enemies[b.enemyIndex])+'/'+markCap,b.banners&&'军旗 '+b.banners+'/4'].filter(Boolean).join(' · ')
}
