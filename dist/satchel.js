import {action,html,illustration,face,description,cardTone,cardSource,crest,ruleLine} from './card-view.js'
export {html,illustration,face,description,crest,ruleLine}
import {createDeckEditor} from './deck-editor.js'
import {relicArt} from './relic-art.js'
import {regions} from './regions.js'
import {G,W,catalog,actual,equipment} from './rpg.js'
import {families,keys,cardRule,forecast,disciplines,guide,available,useBonus,coolingRate} from './combos.js'
const bossRole=id=>id==='secret_0_3'||id==='secret_9_0'?'隐藏首领':id.startsWith('secret_')?'秘仪':id.startsWith('lord_')?'领主':'遭遇'
export const likeness=id=>'./portraits/'+encodeURIComponent(id)+'.webp'
export function showDesign(id){
  const dialog=document.getElementById('concept'),name=catalog.monsters[id].name
  const pane=dialog.querySelector('div'),pic=pane.querySelector('img'),zoom=dialog.querySelector('.designLink')
  dialog.querySelector('h2').textContent=name
  pic.alt=name+' · 角色设定图'
  pic.removeAttribute('src')
  const url='./designs/'+encodeURIComponent(id)+'.webp'
  zoom.disabled=true
  pic.onload=()=>{zoom.disabled=false}
  pic.onerror=()=>{pic.alt='未能载入设定图 · 点击重试'}
  pic.src=url
  function scale(on,x=.27,y=.175){
    dialog.classList.toggle('enlarged',on)
    zoom.textContent=on?'全图':'放大'
    zoom.setAttribute('aria-pressed',String(on))
    pane.scrollTo(on?pic.width*x-pane.clientWidth/2:0,on?pic.height*y-pane.clientHeight/2:0)
  }
  scale(false)
  zoom.onclick=()=>scale(!dialog.classList.contains('enlarged'))
  pic.onclick=e=>{
    if(!zoom.disabled)scale(!dialog.classList.contains('enlarged'),e.offsetX/pic.width,e.offsetY/pic.height)
    else if(pic.complete)pic.src=url
  }
  dialog.showModal()
}
const categories={weapon:'art/gear_weapon',offhand:'art/gear_offhand',head:'textures/study-a01-bow',armor:'textures/study-c01-bodice',boots:'textures/study-c04-boots',accessory:'textures/study-a03-bat'}
const qualities={common:'普通',uncommon:'精良',rare:'稀有',epic:'史诗'}
const names={atk:'攻击',def:'防御',hp:'生命',maxhp:'生命上限',crit:'暴击',dodge:'闪避',block:'格挡',luck:'幸运',card:'卡牌',summon:'召唤',handSize:'手牌',energyMax:'召唤行动力'}
export const meter=n=>Number((n||0).toFixed(1))
const rates=['crit','dodge','block','card','summon','luck']
const stat=(k,v)=>html(names[k]||k)+' '+(v>0?'+':'')+(rates.includes(k)?meter(100*v)+'%':html(v))
function gem(key,g){
  const t=catalog.equipment[g?.templateId||g?.id]
  const art=t?.icon!=null?relicArt(t.family,t.icon):'./'+categories[key]+'.webp'
  return '<span class="slotSymbol'+(g?'':' vacant')+'"><img alt="" loading="lazy" src="'+art+'"></span>'
}
function masteryLine(m){
  return m?.shifts?.map((id,i)=>'<span class="'+(i<m.stage?'learned':i===m.stage?'next':'')+'">'+html(catalog.cards[id].name)+'</span>').join('<i>›</i>')||''
}
const title=g=>html(g.name)+(g.upgrade?' +'+g.upgrade:'')
const counts=ids=>{const m=new Map();for(const i of ids)m.set(i,(m.get(i)||0)+1);return m}
const label=(n,i)=>n>0?n+' × '+html(i):''
export function gains(r){
  const lines=[]
  if(r.xp)lines.push('经验 +'+r.xp)
  if(r.gold)lines.push(r.gold+' G')
  if(r.materials)lines.push('魂晶 × '+r.materials)
  for(const k of [...(r.relics||[]),...(r.unlocks||[])])lines.push(html(k))
  for(const g of r.items||[])lines.push(title(g))
  for(const c of r.cards||[])if(c.kind!=='equipment'&&c.name)lines.push(html(c.name)+(c.amount>1?' × '+c.amount:''))
  for(const [k,n] of Object.entries(r.inventory||{}))lines.push(label(n,catalog.items?.[k]?.name||k))
  for(const [k,n] of Object.entries(r.fragments||{}))lines.push(label(n,catalog.monsters[k]?.name+'碎片'))
  return [...new Set(lines)].filter(Boolean)
}
const row=(id,c,n='',right='',plan)=>{
  const mark=crest(c),tone=cardTone(c)
  const origin=right?cardSource(id):''
  return '<div class="indexCard'+(mark?' schoolCard':'')+'" style="--tone:#'+tone.toString(16).padStart(6,'0')+'">'+
    '<img loading="lazy" decoding="async" src="'+face(c)+'" alt=""><div>'+mark+'<strong>'+html(c.heldName?'留影 · '+c.heldName:c.name)+'</strong> <small>'+html(n)+'</small><p>'+html(description(c))+'</p>'+ruleLine(cardRule(c,plan))+origin+'</div>'+right+'</div>'
}
export const styleOptions=Object.entries(families).map(([family,name])=>{
  const options=Object.entries(disciplines).filter(([,d])=>(d.family||'katana')===family)
  return '<optgroup label="'+name+'">'+options.map(([key,d])=>'<option value="'+key+'">'+name+' · '+html(d.name)+'</option>').join('')+'</optgroup>'
}).join('')
const rules=()=>'<h3>牌组编辑</h3><p>每套 20–30 张，可用本武器的三个流派、换往其他武器的牌和至多一张对应的首领魂卡。卡库中的 × 数字表示已编入的张数。</p>'+
  '<p>点 ＋ 加入，点 − 移出。电脑上还可双击或在两栏间拖动，单击卡面固定详情。搜索支持用空格组合多个关键词。</p>'+
  '<p>各武器的草稿独立保留到本次游戏结束。试抽和演武场的「我的牌组」都使用草稿。保存牌组后，修改才会写入存档。</p>'+
  '<h3>连击与浮空</h3><p>回合内等待不会中断连击或重置伤害补正。敌人被挑空后持续浮空至回合结束。浮空期间防御减半，落地立即恢复。燕返末刀、月蚀和天坠·启明可提前砸落浮空目标，保留连击，额外造成目标最大生命值25%（首领5%）的伤害。</p>'+
  '<p>胧月流每击命中浮空敌人叠1层胧标记，每层使胧月招式增伤2%。砸落会引爆该目标的全部标记，每层使砸落伤害提高10%。自然落地保留标记。手中有迅雷时，使用其他胧月牌可触发追击。</p>'+
  '<h3>大剑三流</h3><p>每段命中按当前热量破防：每满10%热量忽略1%实际防御。狮誓按该招实际扣血的5%回盾；天坠每次挑空叠10%易伤，至本回合结束；真蓄可在过热时继续升温至名义上限的两倍，再用排热牌释放。</p>'+
  '<h3>红莲流</h3><p>每名敌人最多持有5枚红莲种子。过热后支付生命值发动攻击，结算后回手并改为等量排热。每张牌每回合可回手1次。天华使自己过热也会回手。</p>'+
  '<p>天华排热后，种子转为等量红莲。本回合红莲系每次命中触发引燃，每层追加'+G.combos.ignition+'%攻击力的伤害。</p>'+
  '<h3>镜华流</h3><p>最多3具分身，各自拥有登场时本体的生命值，承受3倍伤害。出牌时，已有的分身复现上一张牌，造成原实际伤害的80%。分身自行支付生命值，无需升温或排热。</p>'+
  '<p>每具分身复现10次后自然消失，手牌中没有「镜花水月」时获得1张。度影直接换武，保留热量上限和已排热量。千影同步出手，碎月引爆己方分身。</p>'+
  '<h3>日影与月影</h3><p>日影、月影各100点，满槽分别获得「烈日」「寒月」，两者可共存。消耗至不满时失去对应增益。换武和回合交替均保留双槽，新的战斗从零开始。</p>'+
  '<p>烈日将排热费用改为升温，可越过上限，通常最多升至500%；真蓄牌按本回合名义上限的两倍。闻潮在500%时仍可使用。寒月将升温改为降温，最低降至已排热量。祭晨和祭暮先改费，再按新费用转换一次。</p>'+
  '<p>双曙起手打两次，再用曜石攒满日影。日海可连续攻击至500%，收招后用急火令降温，或用反刃格挡。日蚀与赤练可将日影转为月影。</p>'+
  '<p>月牙 → 破闸 → 月涌，从零攒满月影。闻潮浮空后用月蚀砸落，每溢出1点日影，月蚀威力提高10个百分点。一滴逐击转槽，每击按本击日影溢出计算，每点使该击伤害提高10%。</p>'+
  '<p>盈袖将其他月影牌一起送墓，抽完牌再按点选顺序发动送墓的牌，每张升温15%。遇到另一张盈袖，先为新一批牌选序并结算。每层结束各清空一次月影。</p>'+
  '<h3>支付生命值</h3><p>先用护盾抵扣，差额从生命值中扣除。支付后须保留至少1点生命，无法足额支付时不发动，也不扣除任何资源。</p>'+
  '<h3>绯蝶流</h3><p>拥有烈日或寒月才能发动。烈日让攻击段数翻倍，寒月让费用减半，两者可叠加。翼展在攻击后翻倍双槽点数。逐影按本回合上一张攻击牌对所选目标的实际命中次数出招，段数不限。</p>'+
  '<p>万灯清空已满的槽，保留未满的槽。烈日借热切武器5张攻击牌，寒月借冷切武器5张，两者兼有时共10张。优先从定向换武牌指向的牌组中随机选一套，无定向时随机选其他武器。攻击牌不足5张时重抽，候选牌组全无攻击牌时使用对应武器的混搭预设。借招无视发动条件，不另付费，也不消耗原牌。</p>'+
  '<h3>同流连携</h3><p>其余流派同流异名可隔一张，第二招连携，第三招起进入极意。斜杠前后分别是两档数值。换武不断连，同招重出从头计。补牌时优先找同流后续。</p>'+
  '<h3>热量</h3><p>'+html(guide())+'</p>'+
  '<p>可用热量等于当前热量减去已排热量。排热不降低当前热量，每排热1%加快散热1%。强攻和终结按已排热量增伤。热切保留已排热量，冷切重置已排热量。两者保留连段、补正和增益。</p>'+
  '<h3>回合交替</h3><p>基础散热50%/秒，归零进入玩家回合。余热每1%多受1%伤害。敌人攻击期间停止散热，每名敌人的首轮追击会加热。</p>'+
  '<p>迎击结束本回合。反击成功立即抢回合。一闪看热量，金垒看护盾，两者均保留热量。反刃按越限量增伤，清空热量和日影。反弦清空热量和月影，每消耗1点月影，下回合热量上限提高1个百分点。薄翼只反击攻击者，对方的非攻击行动不会消耗这次闪避。</p>'+
  '<h3>终结与补正</h3><p>升温终结+100%。连续升温每击+15%至上限，连续排热每击排热20%至用尽，不足也结算。终结对紫盾×3，溢出按原伤害。</p>'+
  '<p>每张攻击只衰减一次，同名再出额外×88%，最低30%。</p>'+
  '<h3>换武</h3><p>每种武器每回合限换入一次，起手不计。轮回每场重置一次。</p>'

const stats=g=>Object.entries(G.gearStats(g)).filter(([,n])=>n).map(([k,n])=>stat(k,n)).join('　')

export function createSatchel(trip,refresh,train){
  const menu=document.getElementById('satchel')
  const s=trip.state
  let smith,tab='gear',chosen,filter='',confirm='',page='draw'
  const editDeck=createDeckEditor(trip,refresh,(family,draft)=>{menu.close();train(family,draft)},rules)
  const wallet=()=>'<div class="wallet"><span>Lv. '+s.lv+'　银绫</span><span>生命 '+s.hp+' / '+s.maxhp+'</span><span>攻击 '+s.atk+'</span><span>防御 '+s.def+'</span><span>'+s.gold+' G</span><span>魂晶 '+s.materials+'</span></div>'
  function forge(){
    const ids=G.relics.collection[smith],owned=new Set(s.items.filter(g=>!g.loan).map(g=>g.templateId))
    const types=keys.map(k=>action('smith '+k,families[k],smith===k?'picked':'')).join('')
    const list=ids.map(id=>{
      const t=catalog.equipment[id],why=G.relics.requirement(s,id)
      const g=G.makeGear({nextItemId:0},t.minTier,'weapon','common',t.weaponType,t.id)
      const m=G.equipmentMasteryInfo(s,g)
      const label=action('forge '+id,'锻造 '+t.price+' G','accent',why)
      return '<article>'+gem('weapon',g)+'<div><strong>'+html(g.name)+'</strong> <small>Lv.'+g.levelRequired+(owned.has(id)?'　持有':'')+'</small><p>'+
        stats(g)+'</p><div class="lessons">'+masteryLine(m)+'</div></div><aside>'+label+'<small>'+html(why)+'</small></aside></article>'
    }).join('')
    return '<div class="strip smith">'+action('back','‹ 装备')+types+'</div><div class="scroll forge">'+list+'</div>'
  }
  function gear(){
    if(smith)return forge()
    const slots=Object.entries(G.SLOT_NAMES).map(([key,name])=>{
      const g=equipment(s,key)
      return action('slot '+key,gem(key,g)+'<span>'+name+'<b>'+(g?title(g):'未穿戴')+'</b></span>',filter===key?'picked':'')
    }).join('')
    const inventory=s.items.filter(g=>!filter||g.slot===filter)
    const list=inventory.map(g=>action('view '+g.uid,gem(g.slot,g)+'<span><b>'+title(g)+'</b><em>'+stats(g)+'</em></span><i>'+(s.equipment[g.slot]===g.uid?'穿戴中':'Lv. '+g.levelRequired)+'</i>',(g.uid===chosen?'picked ':'')+html(g.quality))).join('')
    return '<div class="dress"><section class="slots">'+slots+'</section><section class="rack"><div class="strip">'+action('all','全部 '+s.items.length+' / '+G.gearCapacity,!filter?'picked':'')+action('smith '+G.arsenal.equipped(s),'武器锻造','accent')+'</div><div class="gearList scroll">'+(list||'<p>尚未获得</p>')+'</div></section><section class="gearInfo">'+gearDetails()+'</section></div>'
  }
  function gearDetails(){
    const g=s.items.find(g=>g.uid===chosen)
    let info='<p>这里还没有装备。</p>'
    if(g){
      const eq=equipment(s,g.slot),on=eq===g,fields=G.gearStats(g),old=eq?G.gearStats(eq):{}
      const diff=[...new Set([...Object.keys(fields),...Object.keys(old)])].map(k=>{
        const v=(fields[k]||0)-(old[k]||0)
        return v?'<span class="'+(v>0?'good':'bad')+'">'+stat(k,v)+'</span>':''
      }).join('')
      const m=G.equipmentMasteryInfo(s,g)
      const cost=30*(g.tier+1)*(g.upgrade+1)+' G · '+(1+Math.floor(g.upgrade/2))+' 魂晶'
      const gift={common:1,uncommon:2,rare:3,epic:5}[g.quality]
      const lock=g.loan?'借用的演武武器在换装后归还。':s.safe?'':'在圣像或休息处可强化'
      const extra=m?'<div class="lessons">'+masteryLine(m)+'</div><p>'+(m.claimed?'熟练已满':'熟练 '+m.xp+' / '+m.xpRequired+'　满卡转魂晶')+'</p><meter min="0" max="'+m.xpRequired+'" value="'+m.xp+'"></meter>':''
      info='<div class="iconPanel">'+gem(g.slot,g)+'</div><small>'+html(qualities[g.quality]||g.quality)+' · '+html(G.SLOT_NAMES[g.slot])+'　Lv. '+g.levelRequired+'</small><h3>'+title(g)+'</h3>'+
        '<p>'+stats(g)+'</p><p>'+html(g.setName||g.weaponType||'独立装备')+'</p>'+extra+
        (!on&&eq?'<p class="delta">对比 '+title(eq)+'　'+(diff||'属性相同')+'</p>':'')+
        '<div class="actRow">'+(on?action('unequip '+g.slot,'卸下'):action('equip '+g.uid,'穿戴','accent'))+
        (g.upgrade<5?action('upgrade '+g.uid,'强化　'+cost,'',lock):'<span>已强化至 +5</span>')+
        (!on&&!g.loan?action('break '+g.uid,'分解','danger'):'')+'</div>'+
        (lock?'<p>'+lock+'</p>':'')+
        (confirm===g.uid?'<p class="bad">分解后获得 '+5*(g.tier+1)+' G 和 '+gift+' 份魂晶，无法撤销。</p>'+action('salvage '+g.uid,'确认分解','danger')+action('cancel','取消'):'')
    }
    return info
  }
  function portrait(id,phase){
    const d=catalog.monsters[id]
    if(!d)return
    const sheet=document.getElementById('foeSheet'),pic=sheet.querySelector('img')
    const unit=s.battle?.enemies.find(e=>e.monsterId===id),stats=unit||d
    const role=d.fieldBoss?'巡逻首领':bossRole(id)
    const soul=G.forms.byBoss[id],record=s.bestiary[id],follow=G.court.pursuit({monsterId:id},1)
    const move=(type,m)=>m?'<div><small>'+html(type)+'</small><strong>'+html(m.name)+'</strong><p>'+html(m.description)+'</p></div>':''
    pic.src=illustration(id,phase)
    pic.alt=d.name
    const data=sheet.querySelector('section')
    data.innerHTML='<small>'+html(regions[d.zone]?.name||'城堡')+'　/　'+role+'　·　击败 '+(record?.kills||0)+'</small>'+
      '<h2 id="foeName">'+html(d.name)+'</h2>'+
      (d.bossRules?'<button class="designLink" aria-haspopup="dialog">角色设定图</button>':'')+
      '<p>'+(unit?'本场 Lv. '+unit.level:'基础数值')+'　生命 '+(unit?.maxhp||d.hp*(d.hpFactor||1))+'　基础攻击 '+stats.atk+'　基础防御 '+stats.def+'　基础速度 '+stats.speed+'</p>'+
      (soul?'<p>领主首胜 · '+html(catalog.cards[soul.id].name+'（'+families[soul.family]+'限定）')+'</p>':'')+
      '<article>'+(d.randomSkills||[]).map(m=>move('常规',m)).join('')+
      (d.bossRules?move('追击',{name:follow.name,description:'每回合首次追击加热 '+follow.heat+'%，造成 '+Math.round(follow.power*100)+'% 攻击力的伤害。'}):'')+
      (d.thresholds||[]).map(m=>move(Math.round(m.hp*100)+'% 转阶',{name:m.title+'　·　'+m.name,description:m.bonus+'。'+m.description})).join('')+
      move('爆发',d.burstSkill)+'</article>'
    if(d.bossRules)data.querySelector('.designLink').onclick=()=>showDesign(id)
    sheet.showModal()
    data.scrollTop=sheet.scrollTop=0
  }
  function reserve(){
    const labels={details:'战况',draw:'抽牌堆',discard:'墓地',excluded:'除外区',hand:'手牌'}
    const b=s.battle
    const btn=Object.entries(labels).map(([k,v])=>action('page '+k,k==='details'?v:v+' '+(b[k]?.length||0),k===page?'picked':'')).join('')
    if(page==='details'){
      const form=G.forms.byBoss[b.morph?.owner]
      const foe=b.enemies[b.enemyIndex],intent=G.intent(s),m=G.imbalanceLimit(s,foe)
      const tasks=(b.challengeTargets||[]).map(c=>{
        const stat=b.challengeStats,values={turns:b.turn,damageTaken:stat.damage,cards:stat.cards,moves:stat.moves,steals:stat.steals,breaks:b.breakCount||stat.breaks,noPotion:b.potionsUsed}
        return '<p>'+html(c.name)+'　'+(values[c.metric]||0)+' / '+html(c.min??c.max??0)+'　·　碎片 × '+c.fragments+'</p>'
      }).join('')
      const follow=G.court.pursuit(foe,b.turn),rate=coolingRate(s)
      const phase=foe.reflectionOf?'normal':G.bossArtPhase(s,foe,intent),limit=!foe.reflectionOf&&G.court.limit(b,foe),boss=!foe.reflectionOf&&b.monsterData[foe.monsterId]?.demoStats
      return '<div class="strip">'+btn+'</div><div class="scroll locker">'+
        action('portrait '+foe.monsterId+' '+phase,'<img alt="'+html(foe.name)+'" src="'+illustration(foe.monsterId,phase)+'"><small>查看立绘与招式</small>','foeArt')+
        '<h3>'+html(foe.name)+'　<span class="foeLevel">Lv. '+foe.level+'</span></h3>'+
        (foe.lotusSeeds||foe.lotusLayers?'<p>红莲种子 '+(foe.lotusSeeds||0)+' 枚　红莲 '+(foe.lotusLayers||0)+' 层　每击引燃 +'+(foe.lotusLayers||0)*G.combos.ignition+'%</p>':'')+
        '<p>生命 '+foe.hp+' / '+foe.maxhp+'　攻击 '+Math.round(G.enemyAttackStat(foe))+'　防御 '+G.bossDefense(s)+(foe.airborne?'（浮空减半）':'')+'　速度 '+Math.round(G.enemySpeed(s,foe))+(m?'　失衡 '+meter(foe.imbalance)+' / '+meter(m):'')+'</p>'+
        (foe.stage?'<p class="stageInfo">'+Math.round(foe.stage.hp*100)+'%　'+html(foe.stage.title)+'　'+html(foe.stage.bonus)+'</p>':'')+
        (foe.violet?'<p class="wardInfo">紫盾 '+foe.violet+' / '+G.court.shieldSize(foe)+'　'+html(foe.stage.name)+'蓄力中。此时结束回合预计受到 '+G.chargeThreat(s,foe)+' 伤害，未扣除我方护盾。</p>':'')+
        (foe.shattered?'<p class="stageInfo">虚弱　蓄力已打断，本回合受到的伤害增加 '+G.court.vulnerability+'%。</p>':'')+
        (foe.thresholdQueue?.length?'<p>已跨过 '+foe.thresholdQueue.map(t=>Math.round(t.hp*100)+'%').join('、')+'。本回合可继续追击，收招后依次转阶。</p>':limit?'<p>下次转阶 '+Math.round(limit.hp*100)+'%　'+html(limit.title)+' · '+html(limit.bonus)+'。蓄力「'+html(limit.name)+'」。</p>':'')+
        (boss?.bossRules?'<p>'+html(G.court.shieldRule)+'反击牌可迎击单次蓄力。命中生盾按首领基础攻击计算。</p>':'')+
        (boss?.bossRules&&boss.burstSkill&&foe.stage?.form!=='dying'?'<p>怒气 '+meter(foe.rage)+' / '+boss.bossRules.rageMax+'　爆发技 '+html(boss.burstSkill.name)+' · '+html(boss.burstSkill.description)+'</p>':'')+
        (foe.reflectionOf?'<p>倒影　剩余 '+foe.turnsLeft+' 次出手　累计损失 '+foe.loss+' 点生命　预计返伤 '+Math.round(foe.loss*.15)+'</p>':'<p>下次行动　'+html(intent?.name)+'　'+html(intent?.description||'')+'</p>')+
        (!b.summon&&!foe.violet&&intent?.mult&&!intent.controlled?'<p>命中追击　'+follow.name+'　·　加热 '+follow.heat+'%　·　'+Math.round(follow.power*100)+'%攻击力</p>':'')+
        (tasks?'<h3>本轮挑战</h3>'+tasks:'')+
        '<h3>'+html(form?.lord||'银绫')+'　Lv. '+s.lv+'</h3><p>攻击 '+G.actorAtk(s)+'　防御 '+s.def+'　护盾 '+b.block+'　命中连击 '+b.comboHits+'</p>'+
        '<p>暴击 '+meter(s.crit*100+(form?10:0))+'%　格挡 '+meter(s.block*100)+'%　闪避 '+meter(s.dodge*100)+'%</p>'+
        '<h3>'+html(form?'化身':families[b.arm])+'　热量 '+b.heat+'% / '+b.heatCap+'%　补正 '+b.scale+'%</h3>'+
        '<p>已排热 '+b.heatUsed+'%　可用 '+available(b)+'%　强攻 +'+useBonus({gate:true},b.heatUsed)+'%　终结 +'+useBonus({finish:true},b.heatUsed)+'%</p>'+
        (b.arm==='daggers'||b.sun||b.moon?'<p>日影 '+b.sun+' / 100　月影 '+b.moon+' / 100</p>':'')+'<p>'+html(G.combos.count(b))+'</p>'+
        (!b.summon?'<p>散热速度 '+rate+'%/秒　·　预计 '+(b.heat/rate).toFixed(2)+' 秒后行动（不含敌方行动及追加热量）</p>':'')+
        '<p>已换入　'+html(b.entered.map(k=>families[k]).join('、')||'无')+'</p>'+
        '<details><summary>连携与热量规则</summary>'+rules()+'</details></div>'
    }
    const list=page==='hand'?b.hand.map((id,i)=>{
      const c=G.definition(s,id),p=(c.move||c.link)&&G.combos.plan(s,c,i,G.mirror.needs(c.move)?[]:undefined)
      return row(id,c,G.cardReason(s,i)||(p?[p.note,forecast(b,c,p),p.detail].filter(Boolean).join(' · '):'召唤技'),'',p)
    }):[...counts((b[page]||[]).map(id=>actual(G.definition(s,id))))].map(([id,n])=>row(id,G.definition(s,id),'× '+n))
    return '<div class="strip">'+btn+'</div><div class="scroll codex">'+(list.join('')||'<p>这里没有卡牌。</p>')+'</div>'
  }
  function locker(){
    const contents=Object.entries(W.data(s).inventory||{}).filter(([,n])=>n>0).map(([id,n])=>{
      const c=catalog.items?.[id]||{}
      return '<p>'+html(c.name||id)+' × '+n+'　'+html(c.description||'')+' '+(c.consumable?action('useItem '+id,'使用'):'')+'</p>'
    }).join('')
    const items='<h3>随身物品</h3><p>回复药 × '+s.potions+'　'+action('potion','使用','',s.hp>=s.maxhp?'生命已满':!s.potions?'没有回复药':'')+'</p>'+contents
    const resources=[...s.relics,...Object.entries(s.fragments).map(([k,n])=>catalog.monsters[k]?.name+'碎片 × '+n)]
    const bonus=[]
    for(const [k,v] of Object.entries(s.souls))if(k!=='red')for(const [id,n] of Object.entries(v))if(n>0&&catalog.cards[id]){
      const c=G.definition(s,id)
      const op=k==='gray'?action('gray '+id,s.graySlots.includes(id)?'卸下':'装备'):k==='gold'?action('sellGold '+id,'出售'):['yellow','blue'].includes(k)?action('toggleSoul '+id,'切换'):''
      bonus.push(row(id,c,'× '+n,op))
    }
    const bosses=Object.keys(s.bossCopies).filter(id=>s.bossCopies[id]>0).map(id=>{
      const c=G.definition(s,id),used=s.extraDeck.filter(key=>key===id).length
      const numbers=action('less '+id,'−')+used+action('extra '+id,'＋')
      let summon=''
      if(c.form==='summon'){
        const cards=s.summonDecks[id]||[]
        summon='<details><summary>召唤牌组 '+cards.length+' / 15</summary>'+action('fillSummon '+id,'自动补齐')+Object.entries(s.summonOwned[id]||{}).map(([cid,n])=>row(cid,G.definition(s,cid),'持有 '+n,'<div class="counter">'+action('summonLess '+id+' '+cid,'−')+cards.filter(x=>x===cid).length+action('summonMore '+id+' '+cid,'＋')+'</div>')).join('')+'</details>'
      }
      return row(id,c,'持有 '+s.bossCopies[id],'<div class="counter">'+numbers+'</div>')+action('bossUpgrade '+id,'契约强化')+summon
    }).join('')
    const exchange=Object.entries(s.fragments).map(([boss,n])=>{
      const m=catalog.monsters[boss]
      if(!m?.shop?.length)return ''
      return '<h3>'+html(m.name)+'　碎片 '+n+'</h3><div class="strip">'+m.shop.map(item=>action('exchange '+boss+' '+item.id,html(item.name)+' × '+item.amount+'　·　'+item.cost+' 碎片')).join('')+'</div>'
    }).join('')
    const skills=Object.entries(s.skillGrowth).filter(([id])=>s.permanent[id+'Unlocked']).map(([id,p])=>action('upgradeSkill '+id,(id==='charm'?'魅惑':'偷盗')+' Lv. '+p.level+' · 强化')).join('')
    return '<div class="scroll locker">'+items+'<p>'+html(resources.join(' · '))+'</p><h3>额外牌组 '+s.extraDeck.length+' / 10</h3>'+(bosses||'<p>击败领主后，可在这里编入获得的契约。</p>')+'<div class="strip">'+skills+'</div>'+exchange+bonus.join('')+'</div>'
  }
  function journal(){
    const history=s.logs.slice(-32).reverse().map(v=>'<li>'+html(v.text||v)+'</li>').join('')
    const all=Object.values(catalog.monsters).filter(d=>d.bossRules)
    const entries=regions.filter(z=>all.some(d=>d.zone===z.id)).map(zone=>{
      const group=all.filter(d=>d.zone===zone.id),seen=group.filter(d=>s.bestiary[d.id]?.seen||s.bestiary[d.id]?.kills)
      const list=seen.map(d=>{
        const role=d.fieldBoss?'巡逻':bossRole(d.id)
        return action('portrait '+d.id,'<img loading="lazy" src="'+likeness(d.id)+'" alt=""><span><strong>'+html(d.name)+'</strong>'+
          '<small>'+role+' · 击败 '+(s.bestiary[d.id].kills||0)+'</small></span>','indexCard')
      }).join('')
      return '<details'+(zone.id===G.areaTier(s.zone)?' open':'')+'><summary>'+html(zone.name)+'　'+seen.length+' / '+group.length+'</summary>'+
        (list?'<div class="codex">'+list+'</div>':'<p>尚未遭遇</p>')+'</details>'
    }).join('')
    return '<div class="scroll locker"><h3>城堡记录　Lv. '+s.lv+'　经验 '+s.xp+' / '+G.xpThreshold(s.lv+1)+'</h3>'+
      '<p>巡逻首领 '+all.filter(d=>d.fieldBoss&&s.bestiary[d.id]?.kills).length+' / '+all.filter(d=>d.fieldBoss).length+'　领主 '+Object.keys(s.bosses).length+' / 9　魂卡 '+G.forms.souls.filter(id=>s.souls.red[id]).length+' / 9</p>'+
      entries+'<details><summary>旅途日志</summary><ol>'+history+'</ol></details></div>'
  }
  function render(message=''){
    const list={gear:'装备',deck:'牌组',bag:'道具与契约',journal:'记录'}
    const editing=tab==='deck'&&!s.battle
    menu.classList.toggle('editing',editing)
    const y=menu.querySelector('.scroll')?.scrollTop||0
    const tabs=s.battle?'':Object.entries(list).map(([k,v])=>action('tab '+k,v,k===tab?'picked':'')).join('')
    menu.innerHTML='<div class="strip tabs"><span>'+(s.battle?'牌库':'银绫')+'</span>'+tabs+action('close','关闭 ×','exit')+'</div>'+
      (editing?'<div id="deckEditor"></div>':(s.battle?reserve():wallet()+(tab==='bag'?locker():tab==='journal'?journal():gear()))+'<div role="status" id="feedback"></div>')
    if(editing)return editDeck(menu.querySelector('#deckEditor'))
    menu.querySelector('#feedback').textContent=message
    const sc=menu.querySelector('.scroll')
    if(sc)sc.scrollTop=y
  }
  menu.onclick=e=>command(e.target.closest('button'))
  function command(button){
    const code=button?.dataset.do
    if(!code)return
    const [type,id,card]=code.split(' ')
    let edit=null,msg=''
    confirm=''
    if(type==='close')return menu.close()
    if(type==='portrait')return portrait(id,card)
    if(type==='tab'){smith=null;tab=id}
    if(type==='page')page=id
    if(type==='slot'){filter=id;chosen=s.equipment[id]||s.items.find(g=>g.slot===id)?.uid}
    if(type==='all'){filter='';chosen??=s.items[0]?.uid}
    if(type==='view'){
      // Inspecting changes only the selection and details, never the inventory.
      chosen=id
      const rack=button.parentElement,old=rack.querySelector('.picked'),y=rack.scrollTop
      const restartTab=document.activeElement!==menu&&menu.contains(document.activeElement)
      if(old!==button){
        old?.classList.remove('picked')
        button.className='picked '+button.className
      }
      menu.querySelector('.gearInfo').innerHTML=gearDetails()
      menu.querySelector('#feedback').textContent=''
      for(const panel of menu.querySelectorAll('.dress>section'))panel.scrollTo(0,0)
      rack.scrollTo(0,y)
      // The former dialog repaint cleared focus and restarted Tab at its first button.
      if(restartTab){menu.focus({preventScroll:true});menu.blur()}
      return
    }
    if(type==='smith')smith=id
    if(type==='back')smith=null
    if(type==='forge')edit={type,id}
    if(type==='break')confirm=id
    if(['extra','less'].includes(type))edit={type:'extraDeck',id,delta:type==='extra'?1:-1}
    if(['summonMore','summonLess'].includes(type))edit={type:'summonDeck',bossId:id,id:card,delta:type==='summonMore'?1:-1}
    if(type==='exchange')edit={type,bossId:id,id:card}
    if(type==='fillSummon')edit={type,bossId:id}
    if(['equip','unequip','upgrade','salvage','gray','bossUpgrade','upgradeSkill','sellGold','toggleSoul','potion','useItem'].includes(type))edit={type,id,slot:id,uid:id}
    if(edit){
      const result=trip.dispatch(edit)
      msg=result.ok?'已更新':result.reason
      if(result.ok){
        if(type==='forge'){filter='weapon';chosen=s.items.at(-1).uid;msg='获得 '+s.items.at(-1).name;smith=null}
        if(type==='salvage')chosen=s.items.find(g=>!filter||g.slot===filter)?.uid
        refresh()
      }
    }
    render(msg)
    if(type==='smith')menu.querySelector('.scroll').scrollTop=0
  }
  return function open(name='gear'){
    if(menu.open)return
    smith=null;tab=name;page=name;filter='';confirm=''
    chosen=s.equipment.weapon||s.items[0]?.uid
    menu.replaceChildren();render()
    menu.showModal()
  }
}
