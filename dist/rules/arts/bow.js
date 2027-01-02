// 悬箭: every shot leaves an arrow in the sky; an aid or a finisher calls them down.
export const arrowCap=8
export const bow={
  common:'每张攻击牌命中后悬1支箭，威力为全招基础威力，最多8支；每多1支，每支再加30%，各箭均分。打出辅助牌或终结时，即使本招落空，悬箭也一齐落在目标身上，整轮悬箭锁定本次攻击对象，目标生命归零后仅完成动作，不自动转火。回合结束或换武消散。',
  schools:{
    stars:'悬箭打全体敌人。星光就绪的攻击也放箭，必定暴击；除终结外，箭留在天上，再多悬1支。',
    falcon:'本招与悬箭打中追踪目标的每一击必定暴击，悬箭打中它时威力提高到2.5倍。',
    focus:'放箭时合为一箭，贯穿全体敌人，每支令总威力再加25%。补正不低于80%时必定暴击。'
  },
  // Copies of each move in the practice order: openers, engine, then the payoff.
  decks:{stars:[2,2,3,3,1,3,2,2,2],falcon:[3,2,3,2,2,2,2,2,2],focus:[2,2,2,3,3,2,3,1,2]},
  clear(b){delete b.arrows},
  quote(s,d,{base=0,hits=1,boosted,rate,cards}){
    const b=s.battle,m=d.move,sky=b.arrows||[],foe=b.enemies[b.enemyIndex],k=m.school
    // Every hit asks whether it struck the tracked enemy: some moves hit everyone; a single volley never switches targets.
    // The arrows never borrow a critical from the card that calls them down.
    const prey=k==='falcon'&&b.hunt||undefined
    const lit=k==='stars'&&!!m.power&&(b.star===0||m.when==='star'&&!!boosted)
    const fire=sky.length&&(!m.power||m.finish||lit)
    const q={prey,strikes:[]}
    if(fire){
      q.fire=true;q.keep=!!m.power&&!m.finish
      const sum=sky.reduce((n,a)=>n+a.power,0)*(1+.3*(sky.length-1)),card=cards[sky.at(-1).id]
      const one={free:true,name:'悬箭 ×'+sky.length,crit:k==='focus'&&b.scale>=80||lit,all:k!=='falcon',...(m.power?{}:{card})}
      if(k==='focus')q.strikes.push({...one,n:1,power:sum*(1+.25*sky.length)*rate})
      else{
        const power=sum/sky.length*rate
        const near=prey===foe.instanceId
        q.strikes.push({...one,chase:k==='falcon',n:sky.length,power,...(prey&&{hunted:power*2.5,expect:power*(near?2.5:1),sure:near})})
      }
      q.note='放箭 ×'+sky.length
      // Quote the selected target; later contacts cannot turn to a different unit.
      if(k==='falcon'&&prey)q.note+='，本次悬箭锁定当前目标'
    }
    if(m.power&&!m.finish){
      q.nock={id:d.origin||d.id,power:Math.round(base*hits)}
      if(lit)q.twice=true
      q.note=[q.note,'悬箭 '+Math.min(arrowCap,(fire&&!q.keep?0:sky.length)+1+!!q.twice)+'/'+arrowCap].filter(Boolean).join(' · ')
    }
    return q
  },
  settle(s,d,{art},{main,struck}){
    const b=s.battle
    if(art.fire&&!art.keep&&struck.length)b.arrows=[]
    if(art.nock&&main.size)b.arrows=[...b.arrows||[],art.nock,...(art.twice?[art.nock]:[])].slice(-arrowCap)
  },
  readout:b=>'悬箭 '+(b.arrows?.length||0)+'/'+arrowCap
}
