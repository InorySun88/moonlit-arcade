// Native katana only. Each manual card quotes its physical face before any hit,
// swap, nested copy, HP payment or phase change; preview never mutates battle.
export const ranks=['无刃','白刃','黄刃','红刃']
export const schools=['oboro','lotus','mirror']
const body=b=>b?.arm==='katana'&&!b.summon&&!b.morph
export const native=(b,d)=>body(b)&&d?.family==='katana'&&!d.aspect&&schools.includes(d.move?.school)
export function quote(s,d,price){
  const b=s.battle
  if(!native(b,d))return
  const open=(b.bladeGauge||0)===100&&price?.mode==='vent'
  const rank=Math.min(3,(b.bladeRank||0)+Number(open)),school=d.move.school
  const prior=Math.min(10,b.cardsPlayed||0),attack=d.move.power||d.move.counter
  const low=s.hp*10<=s.maxhp*3
  return {open,rank,school,bonus:school==='oboro'?prior*rank*12:school==='lotus'&&attack?rank*125:0,
    hpFee:school==='lotus'&&attack&&!low?Math.min(s.hp-1,Math.ceil(s.maxhp*rank*4/100)):0,
    drain:school==='lotus'&&attack&&low?rank*.2:0,images:school==='mirror'?rank:0}
}
export function applyQuote(s,p,ctx){
  const b=s.battle,q=p.blade
  if(!q)return
  ctx.blade=q
  if(q.open){
    b.bladeGauge=0;b.bladeRank=q.rank;b.heat=b.heatUsed=0;b.heatCap+=100
    b.bladeCap=(b.bladeCap||0)+100
    b.events.push({type:'blade-open',turn:b.turn,rank:q.rank,heatCap:b.heatCap,text:'开刃 · '+ranks[q.rank]+' · 热量清零，上限 '+b.heatCap+'%'})
  }
  if(q.hpFee){
    // A percentage of real HP, not a hit: shield, lifesteal and damage passives
    // cannot intercept it. Above 30%, even the red fee (12%) leaves HP.
    const cost=Math.min(q.hpFee,s.hp-1)
    s.hp-=cost
    b.events.push({type:'life-cost',turn:b.turn,source:ctx.card.id,amount:cost,hp:cost,shield:0})
  }
}
export function gain(b,e,ctx,h){
  if(!body(b)||ctx.source!=='player'||ctx.shadow||ctx.clone||ctx.borrowed||ctx.dot||e.reflectionOf||
      !(ctx.weaponHit||ctx.counter)||!h.hp||!(ctx.blade||native(b,ctx.card)))return
  const old=b.bladeGauge||0
  b.bladeGauge=Math.min(100,old+25)
  if(b.bladeGauge!==old)h.bladeGain=b.bladeGauge-old
}
export const readout=b=>body(b)?'气刃 '+(b.bladeGauge||0)+'/100 · '+ranks[b.bladeRank||0]+(b.bladeGauge===100?' · 排热可开刃':''):''
export const commonRule='太刀本体每次命中并扣除敌方生命，气刃+25（上限100）。满槽后下一张可发动的排热牌开刃：清空气刃、热量及已排热，本回合热量上限+100个百分点。无刃→白→黄→红；红刃仍能开刃。'
export const schoolRule={
  oboro:'白／黄／红刃：本回合此前每使用1张牌，本招增伤12%／24%／36%，最多计10张。',
  lotus:'白／黄／红刃：攻击增伤125%／250%／375%。发动前HP>30%，另扣4%／8%／12%最大生命，不抵盾；HP≤30%改为吸取实际生命伤害的20%／40%／60%。',
  mirror:'白／黄／红刃：随本招制造1／2／3个气刃镜像，同步复制本招每一击实际伤害的80%。结算后消失；不复制非伤害效果、不再充槽或生成镜像。'
}
