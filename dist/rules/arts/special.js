// 超频: the third move of every cycle runs twice.
export const sandCap=6,formCap=8
export const special={
  common:'每打出3张秘械牌，第3张「超频」：攻击增伤100%并再打一遍，落空也照样重打；辅助的护盾、蓄力与时砂翻倍。回合结束或换武重新计数。',
  schools:{
    clock:'时砂上限提高到6；存满6枚时，消耗时砂的招式改打全体。时轮牌超频时倒转时间：退还本招热量。',
    elixir:'每次调和令本回合后续炼星攻击增伤15%，最多5次；满5次后，攻击改打全体。超频的药剂必定调和，三种反应一起生效。',
    prism:'每张不同名的万象牌都算作用过一种武器，最多计8种，并满足本流派的换武条件。每种拟形令万象攻击增伤20%；集齐5种后，攻击改打全体。'
  },
  // Copies of each move in the practice order: openers, engine, then the payoff.
  decks:{clock:[3,2,2,2,3,3,1,3,1],elixir:[2,3,2,2,2,3,1,2,3],prism:[3,2,2,3,2,1,1,3,3]},
  caps:{clock:{sand:sandCap},prism:{spectrum:formCap}},
  trigger:(b,m)=>m.school==='prism'&&!!b.shades?.length&&['different','transfer','entry'].includes(m.when),
  forms:(b,d)=>d.move.school==='prism'?Math.min(formCap,new Set([...b.shades||[],d.origin||d.id]).size):0,
  fuses:(b,m)=>m.school==='elixir'&&b.gear===2,
  clear(b){delete b.gear;delete b.brew;delete b.shades},
  quote(s,d,{base=0,hits=1,all,channel,rate}){
    const b=s.battle,m=d.move,k=m.school,over=(b.gear||0)===2,q={over,strikes:[]}
    if(k==='elixir'&&m.power&&b.brew){q.bonus=15*b.brew;if(b.brew>=5)q.all=all=true}
    if(k==='prism'&&m.power){
      const n=special.forms(b,d)
      q.bonus=20*n
      if(n>=5)q.all=all=true
    }
    if(k==='clock'&&m.time&&b.sand>=sandCap)q.all=all=true
    if(over&&m.power){
      q.bonus=(q.bonus||0)+100
      // The second run repeats every hit at its own strength and pays no heat.
      q.strikes.push({free:true,n:hits,all,channel,power:base*rate*(1+q.bonus/100)})
    }
    q.refund=over&&k==='clock'
    q.note=over?'超频'+(q.refund?' · 退还热量':''):'齿轮 '+((b.gear||0)+1)+'/3'
    return q
  },
  settle(s,d,{art,mix}){
    const b=s.battle,k=d.move.school
    b.gear=art.over?0:(b.gear||0)+1
    if(k==='elixir'&&mix)b.brew=Math.min(5,(b.brew||0)+1)
    if(k==='prism')b.shades=[...new Set([...b.shades||[],d.origin||d.id])].slice(0,formCap)
  },
  readout:b=>['齿轮 '+(b.gear||0)+'/3',b.brew&&'炼成 +'+15*b.brew+'%',b.shades?.length&&'拟形 '+b.shades.length].filter(Boolean).join(' · ')
}
