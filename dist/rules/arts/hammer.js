// 锤势: three landed attacks load one crushing blow.
const limit=3
const need=m=>m.school==='bells'?2:limit
export const gemCap=6
export const hammer={
  common:'锤牌攻击命中得1点锤势，强攻得2点，上限3。满3点时，下一张攻击变为「重击」：耗尽锤势，增伤150%并攻击全体。落空不耗。回合结束或换武清空。',
  schools:{
    forge:'排热牌也得1点锤势。上一招排热时，重击增伤提高到300%。',
    bells:'只需2点锤势即可重击。重击增伤提高到250%，并连响两遍。',
    geode:'晶石上限提高到6。攻击时，每颗晶石向全体射出1枚晶刺，本招落空也会射出，每枚为本招基础威力的30%，至少35%；重击时提高到80%，至少90%。'
  },
  // Copies of each move in the practice order: openers, engine, then the payoff.
  decks:{forge:[1,2,3,3,2,3,2,2,2],bells:[3,2,2,1,3,2,2,2,3],geode:[2,3,3,2,3,3,1,1,2]},
  caps:{geode:{gems:gemCap}},
  clear(b){delete b.momentum},
  quote(s,d,{base=0,hits=1,channel,rate}){
    const b=s.battle,m=d.move,n=b.momentum||0
    const shards=k=>m.school==='geode'&&b.gems?[{all:true,free:true,n:b.gems,power:Math.max(k?90:35,base*(k?.8:.3))*rate}]:[]
    if(!m.power)return m.school==='forge'&&m.use?{gain:1,note:'锤势+1'}:undefined
    if(n<need(m))return {strikes:shards(false),gain:m.gate&&!m.finish?2:1,note:'锤势 '+Math.min(limit,n+(m.gate&&!m.finish?2:1))+'/'+limit}
    const q={heavy:true,all:true,bonus:m.school==='forge'&&b.lastUsed?300:m.school==='bells'?250:150,note:'重击'}
    if(m.school==='bells'&&!channel)q.hits=hits*2
    q.strikes=shards(true)
    return q
  },
  settle(s,d,{art},{main}){
    const b=s.battle
    if(d.move.power&&!main.size)return
    b.momentum=art.heavy?0:Math.min(limit,(b.momentum||0)+art.gain)
  },
  // 暮钟 is ready one point early. Say so only to a deck that carries it.
  readout(b){
    const n=b.momentum||0,bells=()=>[...b.hand,...b.draw,...b.discard].some(id=>b.cardData[id]?.move?.school==='bells')
    return '锤势 '+n+'/'+limit+(n===limit?' · 重击就绪':n===2&&bells()?' · 暮钟重击就绪':'')
  }
}
