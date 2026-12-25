import {G,cards,disciplines,seedLimit} from './katana-schools.js'

export const ignition=30 // legacy unresolved casts in old battle snapshots
export const venting=(b,d)=>!!(d?.move?.school==='lotus'&&!d.move.book&&d.move.power&&(b?.enemies?.[b.enemyIndex]?.lotusSeeds||0)>=3&&
  (b.bladeVent||b.heat-b.heatUsed>=d.move.heat||b.heat>=b.heatCap))
const seeds=e=>e.lotusSeeds||0
const sow=(e,n)=>Math.min(seedLimit,seeds(e)+n)

// Count living targets once, before damage can change the field.
export function planLotus(s,d,p,clone){
  const b=s.battle,m=d.move,foe=b.enemies[b.enemyIndex],n=foe.hp>0?seeds(foe):0
  const total=b.enemies.reduce((sum,e)=>sum+(e.hp>0?seeds(e):0),0)
  const free=b.heat-b.heatUsed,solar=p.price?.mode==='solar',cold=p.price?.mode==='cool'
  if(m.mend){
    const amount=Math.round(G.actorAtk(s)*m.mend/100)
    const max=clone?.maxhp??G.actorMax(s)
    p.heal=Math.min(max-(clone?.hp??G.actorHP(s)),amount)
    p.sow=Math.min(seedLimit,Math.floor((amount-p.heal)*100/(max*m.overflow)))
    p.note='恢复 '+p.heal+' · 全体种子+'+p.sow
    p.detail='治疗 '+amount+' · 溢出 '+(amount-p.heal)
    return
  }
  if(p.vent){
    if(m.rain){
      p.casts=p.openingBlade?1:p.as?1+total:Math.min(1+total,solar?Math.max(0,Math.ceil((500-b.heat)/m.heat)):Math.floor(free/m.heat))
      if(!p.as){
        if(solar)p.heat=Math.min(500,b.heat+p.casts*m.heat)
        else p.heatUsed=b.heatUsed+p.casts*m.heat
        p.overheat=b.heat<b.heatCap&&p.heat>=b.heatCap
      }
      p.detail='消耗全场'+total+'枚种子 · '+(p.as?'发动'+p.casts+'次':solar?'合计升温'+(p.heat-b.heat)+'%':'合计排热'+p.casts*m.heat+'%')
    }else if(m.seedCap){
      p.heatCap+=total*m.seedCap
      p.overheat=b.heat<b.heatCap&&p.heat>=p.heatCap
      p.detail='消耗全场'+total+'枚种子 · 上限+'+total*m.seedCap+'%'
    }else if(m.ignition){
      p.detail='全场'+total+'枚种子转为红莲 · 目标+'+n+'层'
    }else{
      let gain
      if(m.seedHeal){
        p.heal=Math.round((clone?.maxhp??G.actorMax(s))*n*m.seedHeal/100)
        gain='恢复 '+Math.min(p.heal,G.actorMax(s)-G.actorHP(s))
      }else if(m.graft){
        p.draw=n
        gain=b.freePractice?'固定手牌，不抽牌':'抽'+n+'张，手牌上限'+G.arsenal.ceiling(s)+'张'
      }else if(m.seedShield){
        p.guard=Math.round(G.actorAtk(s)*n*m.seedShield/100)
        gain='护盾+'+p.guard
      }else{
        p.seedPower=n*m.seedStrike
        gain='单击+'+p.seedPower+'%'
      }
      p.detail='消耗'+n+'枚种子 · '+gain
    }
  }else{
    if(m.ignition){
      if(p.repeat){
        p.sow=Math.max(0,(p.repeat.casts??1)-1)
        return
      }
      // 寒月 cannot overheat. Stop on the first cast that reaches the cooling floor.
      p.casts=cold&&b.heat-m.heat>=b.heatCap?1:Math.max(1,Math.ceil((cold?free:b.heatCap-b.heat)/m.heat))
      p.delta=p.casts*m.heat
      p.detail='发动'+p.casts+'次 · 全体种子+'+(p.casts-1)
    }else if(m.seedHeat){
      p.delta=(cold?m.heat:p.delta)+total*m.seedHeat
      p.seedPower=total*m.seedPower
      p.detail='全场'+total+'枚种子 · 额外'+(cold?'降温':'升温')+total*m.seedHeat+'%'
    }else if(m.seedStrike){
      p.seedHits=n
      p.detail='种子'+n+'枚 · 追加'+n+'击'
    }else{
      p.sow=m.graft?Math.max(1,n):m.seeds
      p.detail=(m.all?'全体命中各+'+m.seeds+'枚 · ':'')+'目标种子 '+n+' → '+sow(foe,p.sow)
    }
    if(cold)p.delta=-Math.min(free,m.ignition||m.seedHeat?p.delta:m.heat)
    p.heat=b.heat+p.delta
    p.overheat=b.heat<b.heatCap&&p.heat>=b.heatCap
    p.returns=false
  }
  if(foe.lotusLayers)p.ignition=foe.lotusLayers*ignition
  if(m.all&&b.enemies.some(e=>e.hp>0&&e.lotusLayers)){
    const bonuses=b.enemies.filter(e=>e.hp>0).map(e=>(e.lotusLayers||0)*ignition+'%')
    p.detail+=' · 各目标引燃 '+bonuses.join(' / ')
  }else if(p.ignition)p.detail+=' · 每击引燃+'+p.ignition+'%'
}

// Extra casts pay in sequence, with full power and a single hand/chain settlement.
export function castLotus(s,m,p,strike){
  const b=s.battle
  if(p.vent&&m.rain)for(const e of b.enemies)e.lotusSeeds=0
  if(p.vent&&m.seedStrike)b.enemies[b.enemyIndex].lotusSeeds=0
  if(p.casts==null)return strike()
  let cast=0
  for(let i=1;i<=p.casts;i++){
    if(b.enemies[b.enemyIndex].hp<=0){
      const next=b.enemies.findIndex(e=>e.hp>0)
      if(next<0)break
      G.selectEnemy(s,next)
    }
    const hot=b.heat>=50
    if(!p.as&&!p.choice?.borrowed&&!p.openingBlade){
      if(p.vent){
        if(p.price.mode==='solar')b.heat=Math.min(500,b.heat+m.heat)
        else{
          if(b.heat-b.heatUsed<m.heat)break
          b.heatUsed+=m.heat
        }
      }else if(p.price.mode==='cool')b.heat=Math.max(b.heatUsed,b.heat-m.heat)
      else b.heat+=m.heat
    }
    const formation=b.enemies
    strike(i,hot&&p.hotPower?p.hotPower:!hot&&p.coldPower?p.coldPower:p.power)
    cast=i
    if(!p.vent&&(p.as||p.choice?.borrowed||p.price.mode==='cool'?i<p.casts:b.heat<b.heatCap)){
      for(const e of formation)if(e.hp>0)e.lotusSeeds=sow(e,1)
    }
  }
  // A lethal hit can end a wave before the predicted overheat.
  if(cast<p.casts){
    p.casts=p.hits=cast
    p.note=(m.all?'全体':'单体')+cast+'击'
    p.overheat=false
    p.returns=false
  }
}

export function finishLotus(s,d,p,foe,landed,ctx){
  const b=s.battle,m=d.move
  // A last impact can clear the whole formation. Its seed effects do not
  // belong to reinforcements that have not received an impact.
  const formation=ctx?.impactWave!=null&&ctx.impactWave!==b.wave?[]:b.enemies
  if(p.repeat&&p.vent&&m.rain)for(const e of formation)e.lotusSeeds=0
  if(p.repeat&&p.vent&&m.seedStrike)foe.lotusSeeds=0
  if(m.mend||p.sow){
    for(const e of formation)if(e.hp>0&&(m.mend||m.ignition||landed.has(e.instanceId)))e.lotusSeeds=sow(e,p.sow)
  }
  if(p.vent&&(m.seedCap||m.ignition)){
    for(const e of formation){
      if(m.ignition&&seeds(e)&&e.hp>0)e.lotusLayers=(e.lotusLayers||0)+seeds(e)
      e.lotusSeeds=0
    }
    if(m.seedCap){
      b.lotusCap+=p.heatCap-b.heatCap
      b.heatCap=p.heatCap
    }
  }
  if(p.vent&&(m.seedHeal||m.seedShield||m.graft)){
    if(!landed.has(foe.instanceId)){p.draw=0;return}
    foe.lotusSeeds=0
  }
  if(!ctx)return
  if(p.heal)G.effect(s,{op:'heal',amount:p.heal},ctx)
  if(p.guard)G.effect(s,{op:'shield',amount:p.guard},ctx)
}
