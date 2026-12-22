// A physical card determines its own school; Mirror retains the original hit meter.
import {isBook} from './katana-book-data.js'
export const ranks=['无刃','白刃','黄刃','红刃']
export const schools=['oboro','lotus','mirror']
const body=b=>b?.arm==='katana'&&!b.summon&&!b.morph
export const native=(b,d)=>body(b)&&d?.family==='katana'&&!d.aspect&&schools.includes(d.move?.school)
export const cap=b=>[100,100,150,200][b.bookRank||0]
export const full=(b,d)=>isBook(d)?(b.bookGauge||0)>=cap(b):b.bladeGauge===100
export const availableBook=(b,n)=>Math.max(0,Math.min(cap(b),(b.bookGauge||0)+n))
export function charge(b,n){if(body(b))b.bookGauge=availableBook(b,n)}
export function quote(s,d,price,{attack,opening=true}={}){
  const b=s.battle
  if(!native(b,d))return
  const book=isBook(d),open=opening&&full(b,d)&&price?.mode==='vent'
  const rank=Math.min(3,((book?b.bookRank:b.bladeRank)||0)+Number(open)),school=d.move.school
  const stacks=school==='oboro'?Math.min(10,(b.oboroStacks||0)+1):0
  const attacking=attack??(d.move.power||d.move.counter)
  const low=s.hp*10<=s.maxhp*3
  return {book,open,rank,school,stacks,capacity:open?(book?[0,100,150,200][rank]-(b.bookBladeCap||0):100):0,
    bonus:school==='oboro'?stacks*rank*12:school==='lotus'&&attacking?rank*125:0,
    hpFee:school==='lotus'&&attacking&&!low?Math.min(s.hp-1,Math.ceil(s.maxhp*rank*4/100)):0,
    drain:school==='lotus'&&attacking&&low?rank*.2:0,images:school==='mirror'?rank:0}
}
export function applyQuote(s,p,ctx){
  const b=s.battle,q=p.blade
  if(!q)return
  ctx.blade=q
  if(q.open){
    if(q.book){b.bookBladeCap=[0,100,150,200][q.rank];b.bookGauge=0;b.bookRank=q.rank;b.refined=(b.refined||0)+1}
    else {b.bladeGauge=0;b.bladeRank=q.rank}
    b.heat=b.heatUsed=0;b.heatCap+=q.capacity
    b.bladeCap=(b.bladeCap||0)+q.capacity
    b.events.push({type:'blade-open',turn:b.turn,rank:q.rank,heatCap:b.heatCap,text:'开刃 · '+ranks[q.rank]+' · 热量清零，上限 '+b.heatCap+'%'})
  }
  if(q.book){charge(b,25);if(q.school==='oboro')b.oboroStacks=q.stacks}
  if(q.hpFee){
    const cost=Math.min(q.hpFee,s.hp-1)
    s.hp-=cost
    b.events.push({type:'life-cost',turn:b.turn,source:ctx.card.id,amount:cost,hp:cost,shield:0})
  }
}
export function gain(b,e,ctx,h){
  // The other two schools charge on activation, never per hit/target.
  if(!body(b)||ctx.source!=='player'||ctx.shadow||ctx.clone||ctx.borrowed||ctx.dot||e.reflectionOf||
      !(ctx.weaponHit||ctx.counter)||!h.hp||ctx.blade?.book||(!ctx.blade&&(!native(b,ctx.card)||isBook(ctx.card))))return
  const old=b.bladeGauge||0
  b.bladeGauge=Math.min(100,old+25)
  if(b.bladeGauge!==old)h.bladeGain=b.bladeGauge-old
}
export function meter(b){
  const book=b?.bookDeck&&(!b.mirrorDeck||b.lastBladeBook!==false)
  return book?{value:b.bookGauge||0,max:cap(b),rank:b.bookRank||0}:{value:b?.bladeGauge||0,max:100,rank:b?.bladeRank||0}
}
export function readout(b){
  if(!body(b))return ''
  const m=meter(b)
  const primary=(b.bookDeck&&b.mirrorDeck?(b.lastBladeBook===false?'镜华':'胧月／红莲')+' · ':'')+'气刃 '+m.value+'/'+m.max+' · '+ranks[m.rank]+(m.value===m.max?' · 排热可开刃':'')
  return primary+(b.oboroStacks?' · 胧月×'+b.oboroStacks:'')+(b.refined?' · 炼气×'+b.refined:'')
}
export const commonRule='太刀本体每次命中并扣除敌方生命，气刃+25（上限100）。满槽后下一张可发动的排热牌开刃：清空气刃、热量及已排热，本回合热量上限+100个百分点。无刃→白→黄→红；红刃仍能开刃。'
export const schoolRule={
  oboro:'胧月效果发动时获得一层胧月，最多10层。白／黄／红刃时，本招每层增伤12%／24%／36%。',
  lotus:'白／黄／红刃：攻击增伤125%／250%／375%。发动前HP>30%，另扣4%／8%／12%最大生命，不抵盾；HP≤30%改为吸取实际生命伤害的20%／40%／60%。',
  mirror:'白／黄／红刃：随本招制造1／2／3个气刃镜像，同步复制本招每一击实际伤害的80%。结算后消失；不复制非伤害效果、不再充槽或生成镜像。'
}
