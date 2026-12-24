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
    banner:'每立1面旗就多1面军旗，最多4面，留在场上直到换武。每次攻击后，每面军旗（含本张）令全体追加1击300%。'
  },
  // Copies of each move in the practice order: openers, engine, then the payoff.
  decks:{gale:[3,2,3,2,2,2,2,2,2],relay:[3,2,3,2,3,1,2,1,3],banner:[3,2,3,3,2,2,2,2,1]},
  trigger:(b,m)=>m.school==='relay'&&!!b.pulled&&['entry','transfer'].includes(m.when),
  clear(b,turn){
    if(!turn)delete b.banners
    delete b.pulled;delete b.chainName
    for(const e of b.enemies)delete e.spearMarks
  },
  quote(s,d,{all,rate}){
    const b=s.battle,m=d.move,foe=b.enemies[b.enemyIndex],q={strikes:[]}
    if(!m.power)return m.school==='banner'&&m.flag?{raise:1,note:'军旗 '+Math.min(4,(b.banners||0)+1)+'/4'}:undefined
    q.raise=+(m.school==='banner'&&!!m.flag)
    const flags=m.school==='banner'?Math.min(4,(b.banners||0)+q.raise):0
    if(flags)q.strikes.push({all:true,n:flags,power:300*rate})
    if(pulls(m)){
      q.pull=true;q.marks=0
      for(const e of all||m.school==='relay'?alive(b):[foe])if(marks(e)){
        q.marks+=marks(e)
        q.strikes.push({target:e.instanceId,n:marks(e),power:85*marks(e)*(m.school==='gale'&&e.airborne?2:1)*rate})
      }
      q.note=q.marks?'引爆枪标 ×'+q.marks:'没有枪标'
    }else{
      q.plant=1+(m.school==='relay'&&!!b.chainName&&b.chainName!==(d.origin||d.id))
      q.note='枪标+'+(q.plant+(m.school==='gale'&&foe.airborne?2:0))
    }
    return q
  },
  settle(s,d,{art},landed){
    const b=s.battle,m=d.move
    if(art.raise)b.banners=Math.min(4,(b.banners||0)+1)
    if(!m.power)return
    b.chainName=d.origin||d.id
    if(art.pull){
      if(landed.size&&art.marks)b.pulled=true
      if(landed.size)for(const e of b.enemies)if(m.school==='relay'||landed.has(e.instanceId))delete e.spearMarks
      return
    }
    for(const e of alive(b))if(landed.has(e.instanceId)||m.school==='relay'&&landed.size)
      e.spearMarks=Math.min(markCap,marks(e)+art.plant+(m.school==='gale'&&e.airborne?2:0))
  },
  readout:b=>['枪标 '+marks(b.enemies[b.enemyIndex])+'/'+markCap,b.banners&&'军旗 '+b.banners+'/4'].filter(Boolean).join(' · ')
}
