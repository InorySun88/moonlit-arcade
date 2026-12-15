import {G,cards,disciplines,keys,families,triggers,category} from './rules/katana-schools.js'
import {arsenal} from './rules/arsenal.js'
export {disciplines,keys,families,category}
const original=d=>d.origin||d.id
const enemy=b=>b.enemies[b.enemyIndex]
export const available=b=>b.heat-b.heatUsed
export const useBonus=(m,used)=>Math.min(10,Math.floor(used/10))*(m.finish?8:m.gate?4:0)
const has=(s,key)=>s.graySlots.includes(key)&&s.souls.gray[key]>0
const note=(b,type,text,data={})=>b.events.push({turn:b.turn,type,text,...data})
export function cardRule(d){
  if(d.link)return {label:(d.link.reset?'轮回':d.link.family?'定向':'随机')+' · 上限+100% · '+(d.link.keep?'保留已利用量':'重置已利用量'),text:''}
  const m=d.move
  if(!m)return
  const role=category(m)
  const price=m.finish?'清热':m.use?'利用'+m.use+'%热量':m.counter?'无需热量':'升温'+m.heat+'%'
  const required=m.gate?'需'+m.gate+'%热量 · ':''
  const gain=m.gate?'每利用10%热量，伤害+'+useBonus(m,10)+'%，最多+'+useBonus(m,100)+'%。':''
  const text=m.finish?'出招后清热并强制结束回合。':m.counter?'迎击结束当前回合，反击成功时新连段从100%补正开始。':m.power?
    '达到上限时，打完本招强制结束回合。起手衰减'+m.open+'%，接段衰减'+m.loss+'%。同名再出时再乘88%，最低30%。':
    '需要足够的可用热量。只增加已利用量，不降温，保留连段和补正。'
  return {label:d.school+' · '+role+' · '+required+price,text:gain+text}
}
export function forecast(b,d,p){
  if(d.move?.finish)return '终结清热 · 强制结束回合'
  if(d.move?.counter)return '迎击 · 结束当前回合'
  if(d.link)return '热量 '+b.heat+'%　上限 '+b.heatCap+'% → '+p.heatCap+'%　已利用 '+b.heatUsed+'% → '+p.heatUsed+'%'
  if(d.move.use){
    const free=available(b)
    return '热量 '+b.heat+'% 不变　可用 '+free+'%'+(free<d.move.use?'':' → '+(free-d.move.use)+'%')
  }
  const heat='热量 '+b.heat+'% → '+p.heat+'% / '+p.heatCap+'%'
  return heat+(p.overheat?'　过热 · 强制结束回合':'　补正 '+b.scale+'% → '+p.scale+'%')
}
export function guide(){
  return '回合初始上限100%，每次换武增加100%，最高500%。达到上限时，本招完整结算后清热并强制结束回合。50%热量起攻击伤害+20%。'
}
function clearChain(b){
  Object.assign(b,{comboHits:0,strikes:0,localStrikes:0,scale:100,played:{},chainCard:null,formIndex:0,
    air:0,lastStyle:null,lastTarget:null,lastBase:0,lastHeat:0,entry:false,riposte:0,focus:0,lastUsed:false})
}
function startRound(s,opening=false){
  const b=s.battle
  if(!b.arm||b.summon&&!opening)return
  b.events||=[]
  const counter=b.counterReady
  clearChain(b)
  Object.assign(b,{swaps:0,entered:[],spent:[],weapons:[b.arm],flags:0,phase:0,star:null,sand:0,gems:0,hunt:null,tint:null,aux:{}})
  // Capacity lasts one player turn. Only a voluntary end or stance can carry residual heat.
  b.heat=opening||b.heat>=b.heatCap?0:Math.max(0,Math.min(100,b.heat)-45-(has(s,'gray_swift')?15:0))
  b.heatCap=100;b.heatUsed=0
  if(counter){
    Object.assign(b,{riposte:counter.boost,comboHits:counter.hits,strikes:1,chainCard:counter.id,lastStyle:counter.style,
      lastBase:counter.power,lastTarget:counter.target})
    b.maxCombo=Math.max(b.maxCombo||0,b.comboHits)
    delete b.counterReady
    note(b,'counter-turn','抢回合 · 连段伤害+'+b.riposte+'%',{boost:b.riposte,combo:b.comboHits})
  }
  if(!b.summon)b.energy=0
}
function reason(s,d){
  const b=s.battle
  if(!b)return '尚未开战'
  if(b.resolving)return '正在结算'
  if(!d||!d.move&&!d.link)return '这张牌不在当前武器牌组中'
  if(!b.freePractice&&b.heat>=b.heatCap)return '已过热，回合结束'
  if(d.link){
    if(d.link.family===b.arm)return '不能换入当前武器'
    if(d.link.reset&&b.resetUsed)return '轮回换武每场只能使用一次'
    if(d.link.reset&&!b.entered.length)return '先换武一次，才能重置'
    if(!arsenal.targets(b,d.link).length)return d.link.family?'本回合已换入'+families[d.link.family]:'本回合没有可换入的武器'
    return ''
  }
  if(d.family!==b.arm)return '当前武器不匹配'
  if(b.freePractice)return ''
  if(b.heat<d.gate)return '需'+d.gate+'%热量，差'+(d.gate-b.heat)+'%'
  if(d.move.use>available(b))return '需可用'+d.move.use+'%，差'+(d.move.use-available(b))+'%'
  return ''
}
function chemistry(tint,added){
  if(!tint||!added)return ''
  return ({'blue-red':'赤蓝 · 100%护盾','blue-gold':'蓝金 · 抽2张','gold-red':'赤金 · 下击+45%'})[[tint,added].sort().join('-')]||'同色 · 60%护盾'
}
// The same read-only preview drives the card, the recommendation and actual resolution.
// One loss per attacking card regardless of hit count or number of targets.
export function plan(s,d,i){
  const b=s.battle,foe=enemy(b),m=d.move
  if(d.link){
    const options=arsenal.targets(b,d.link)
    return {heat:b.heat,heatCap:Math.min(500,b.heatCap+100),heatUsed:d.link.keep?b.heatUsed:0,scale:b.scale,
      note:options.length?'可换入 '+options.map(k=>families[k]).join('、'):'无可用目标'}
  }
  const raw=m.heat>0&&has(s,'gray_blood')?m.heat-3:m.heat
  const breath=raw>0&&has(s,'gray_breath')&&((b.cardsPlayed||0)+1)%3===0&&G.effectiveTypes(s,d).includes('刀')?Math.min(raw-1,s.souls.gray.gray_breath>=6?10:5):0
  const delta=raw-breath,heatCap=b.heatCap,heat=Math.min(heatCap,b.heat+delta)
  const use=m.use||0,heatUsed=Math.min(heat,b.heatUsed+use)
  const overheat=!!(m.power&&!m.finish&&!b.freePractice&&heat>=heatCap)
  const mix=chemistry(b.tint,m.tint)
  const p={delta,heat:m.finish?0:heat,heatUsed:m.finish?0:heatUsed,heatCap,overheat,mix,scale:b.scale,note:mix,breath}
  if(use&&use<=available(b))p.detail='利用后强攻+'+useBonus({gate:true},heatUsed)+'% · 终结+'+useBonus({finish:true},heatUsed)+'%'
  if(m.counter){
    p.returnPower=m.counter*(1+b.focus/100)
    p.note='反击全体'+Math.round(p.returnPower)+'%'+(b.focus?' · 蓄力+'+b.focus+'%':'')
  }
  if(!m.power)return p
  const boosted=!!(m.when&&triggers[m.when][1](b,i,m))
  const form=m.forms?(b.formIndex||0)%5+1:0
  const spent=m.spend?Math.floor(b.block*m.spend/100):0
  const base=(form===5?210:m.power)+(boosted?m.plus:0)+
    (m.harvest||0)*(foe.lotusMarks||0)+(m.pluck||0)*thornCount(foe)+
    (m.crush||0)*b.gems+(m.time||0)*b.sand+(m.spectrum||0)*Math.min(4,b.weapons.length)+
    (b.flags&&b.flag==='gold'?35:0)+Math.min(200,Math.round(b.lastBase*(m.echo||0)/100))+
    Math.min(300,Math.round(100*spent/Math.max(1,s.atk)))
  const repeated=!!b.played[original(d)]
  const loss=b.strikes?m.loss:m.open
  const scale=Math.max(30,Math.round(b.scale*(100-loss)/100*(repeated?.88:1)))
  const bonus=useBonus(m,b.heatUsed)
  const factor=b.scale/100*(b.heat>=50?1.2:1)*(1+b.riposte/100)*(1+b.focus/100)*(1+bonus/100)
  const power=base*factor,hits=m.hits||1
  const target=m.all?'全体':'单体'
  const preview=Math.round(power*(1+(foe.exposed||0)/100))
  const text=target+preview+'%'+(hits>1?'×'+hits:'')+(form===5?' · 三叠':'')+(boosted&&m.crit?' · 必暴击':'')
  return {...p,base,form,spent,hits,bonus,power,scale,boosted,repeated,note:text,
    detail:[boosted?triggers[m.when][0]:'',b.heat>=50?'高热+20%':'',bonus?'热量利用+'+bonus+'%':'',b.riposte?'反击+'+b.riposte+'%':'',b.focus?'蓄力+'+b.focus+'%':'',foe.exposed?'破绽+'+foe.exposed+'%':'',mix].filter(Boolean).join(' · ')}
}
const thornCount=e=>e.states.find(x=>x.id==='荆棘')?.stacks||0
function stack(s,e,m){
  if(!e?.hp)return
  if(m.bloom||m.double)e.lotusMarks=Math.min(5,m.double?Math.max(1,(e.lotusMarks||0)*2):(e.lotusMarks||0)+m.bloom)
  if(m.thorn){
    const stacks=Math.min(4,thornCount(e)+m.thorn)
    e.states=e.states.filter(x=>x.id!=='荆棘')
    e.states.push({id:'荆棘',source:'player',stacks,clock:'enemy-action',remaining:2,damage:Math.round(s.atk*.2)})
  }
}
function resolve(s,d,ctx,p){
  if(d.link)return
  const b=s.battle,m=d.move,foe=enemy(b)
  const effect=e=>G.effect(s,e,ctx)
  const shield=n=>effect({op:'shield',ratio:n/100})
  b.heat=p.heat
  b.heatUsed=p.heatUsed
  b.lastUsed=!!m.use
  if(m.power){
    if(p.form)b.formIndex=p.form
    if(p.spent)b.block-=p.spent
    const from=b.events.length
    ctx.forceCrit=p.boosted&&m.crit
    ctx.weaponHit=true
    effect({op:'damage',mult:p.power/100,hits:p.hits,targetMode:d.targetMode})
    const landed=new Set(b.events.slice(from).filter(e=>e.type==='damage'&&e.skillId===d.id).map(e=>e.target))
    for(const e of b.enemies)if(landed.has(e.instanceId)){
      delete e.exposed
      stack(s,e,m)
    }
    if(m.harvest&&landed.has(foe.instanceId))foe.lotusMarks=0
    if(m.pluck&&landed.has(foe.instanceId))foe.states=foe.states.filter(x=>x.id!=='荆棘')
    if(m.crush)b.gems=0
    if(m.time)b.sand=0
    if(m.track)b.hunt=foe.instanceId
    if(m.when==='star'&&p.boosted)b.star=null
    if(b.star>0)b.star--
    if(b.flags){
      if(b.flag==='blue')shield(45)
      b.flags--
    }
    b.air=Math.max(0,b.air-1)
    b.entry=false;b.focus=0;b.strikes++;b.localStrikes++
    b.played[original(d)]=true;b.scale=p.scale
    b.lastTarget=foe.instanceId;b.lastStyle=m.school;b.lastHeat=m.heat;b.lastBase=p.base*p.hits
  }else{
    if(m.mark)foe.exposed=Math.max(foe.exposed||0,m.mark)
    if(m.slow)effect({op:'state',id:'slow',duration:1,data:{speedFactor:1-m.slow/100}})
    stack(s,foe,m)
  }
  if(m.phase)b.phase=m.phase
  if(m.flip)b.phase=-(b.phase||-1)
  if(m.gem)b.gems=Math.min(4,b.gems+m.gem)
  if(m.sand)b.sand=Math.min(3,b.sand+m.sand)
  if(m.star)b.star=m.star
  if(m.flag){b.flags=2;b.flag=m.flag}
  if(m.lift)b.air=Math.max(b.air,m.lift)
  if(m.focus)b.focus=Math.max(b.focus,m.focus)
  if(m.shield)shield(m.shield)
  if(m.heal)effect({op:'heal',ratio:m.heal/100})
  if(m.tint){
    if(p.mix.startsWith('赤蓝'))shield(100)
    if(p.mix.startsWith('同色'))shield(60)
    if(p.mix.startsWith('赤金'))b.focus=Math.max(b.focus,45)
    b.tint=p.mix?null:m.tint
  }
  if(m.counter){
    const sheathed=original(d)==='katana_isshin'&&G.katana.origin(s,b.chainCard)==='katana_sheathe'
    b.isshin={card:d,mult:p.returnPower/100,boost:m.boost,sheathed}
    b.playerATB=0
    note(b,'stance-start','迎击 · 反击成功后立刻抢回合')
  }
  if(m.finish){
    note(b,'technique-finish','终结 · 回合结束',{id:original(d),step:b.strikes})
  }else if(p.overheat){
    note(b,'overheat','过热 · 强制结束回合',{heat:b.heat,limit:b.heatCap})
    G.log(s,'热量达到'+b.heatCap+'% · 过热，本招结算后结束回合。')
  }
  note(b,'school-combo',p.note,{source:original(d),boosted:!!p.boosted,heat:b.heat,scale:b.scale})
}
function after(s,d,p){
  const b=s.battle,m=d.move
  b.chainCard=d.id
  if(d.link)return arsenal.swap(s,d,p)
  if(b.freePractice||m.finish||p.overheat)return
  arsenal.fill(s)
  // Bonus draws happen on top of the normal refill, including the card from a search.
  const max=arsenal.ceiling(s)
  if(m.seek&&b.hand.length<max)arsenal.seek(s,c=>m.seek==='counter'?c.move?.counter:c.link&&arsenal.targets(b,c.link).length)
  const bonus=(m.draw||0)+(p.mix.startsWith('蓝金')?2:0)
  if(bonus&&b.hand.length<max)G.effect(s,{op:'draw',amount:Math.min(max-b.hand.length,bonus)})
}
// A recommendation never restricts which playable cards can continue a chain.
function hint(s){
  const b=s.battle
  if(!b||b.summon||b.freePractice||!b.arm)return -1
  const nearLimit=b.heatCap-b.heat<=24,canExpand=b.heatCap<500
  let at=-1,best=0
  for(const [i,id] of b.hand.entries()){
    const d=G.definition(s,id)
    if(reason(s,d))continue
    const m=d.move
    let score=0
    if(d.link){
      const go=!b.swaps&&b.localStrikes>=3
      score=(go?500:nearLimit&&canExpand?350:1)+(d.link.keep&&b.heatUsed?5:0)+(d.link.family?2:0)
    }else if(m.finish)score=nearLimit||b.strikes>=4&&(!b.swaps||b.localStrikes>=2)?420:9
    else if(m.power){
      const p=plan(s,d,i)
      score=p.overheat?.25:95+(p.boosted?22:0)+(m.school!==b.lastStyle?12:0)-(p.repeated?35:0)+
        (b.strikes<2?20-m.open:0)+Math.min(30,p.base*p.hits/8)
    }else if(m.counter)score=2
    else score=(!b.heatUsed&&b.strikes>=2&&b.localStrikes?190:7)+(m.mark||m.focus||0)/10
    if(score>best){best=score;at=i}
  }
  return at
}
function count(b){
  const foe=enemy(b)
  return [b.air?'浮空 '+b.air:'',b.focus?'蓄力 +'+b.focus+'%':'',b.riposte?'反击 +'+b.riposte+'%':'',
    b.entry?'换武首攻':'',b.phase?(b.phase>0?'日相':'月相'):'',b.gems?'晶石 '+b.gems:'',b.sand?'时砂 '+b.sand:'',
    b.tint?({gold:'金剂',red:'赤剂',blue:'蓝剂'})[b.tint]:'',b.flags?(b.flag==='blue'?'蓝旗 ':'金旗 ')+b.flags:'',
    b.star!=null?b.star?'星光 '+b.star:'星光就绪':'',b.hunt===foe.instanceId?'追踪':''].filter(Boolean).join(' · ')
}
export const combos=G.combos={startRound,clearChain,reason,plan,resolve,after,hint,count}
