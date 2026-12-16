import {regions} from './regions.js'
import {G,W,catalog,actual,equipment} from './rpg.js'
import {families,keys,cardRule,forecast,disciplines,guide,available,useBonus,usesHeat,coolingRate} from './combos.js'
export const html=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function illustration(id,phase='normal'){
  // The three rose trials are forms of the same witch.
  const base=id.startsWith('secret_0_')?'secret_0_0':id.startsWith('secret_')?'lord_'+id.split('_')[1]:id
  const suffix=phase!=='normal'&&catalog.monsters[base]?.phases?.[phase]?.art?'_'+phase:''
  return './art/'+encodeURIComponent(base+suffix)+'.webp'
}
export const description=c=>c.desc||c.description||''
export function face(c,form=1){
  const id=actual(c)
  if(id==='katana_basic'&&form>1)return illustration('card_'+id+'_'+form)
  if(id.startsWith('link_weapon_'))return illustration('card_'+id)
  if(id.startsWith('link_'))return './'+catalog.cards[id].art
  if(id.startsWith('monster_'))return illustration(id.slice(8,-2))
  const actor=id.match(/^(?:boss|summon|green)_((?:mob|secret)_\d+_\d+|lord_\d+)/)
  if(actor)return illustration(actor[1])
  return illustration(/^(katana_|arts_|tech_|weapon_)/.test(id)?'card_'+id:
    /lord|nine_tail|fox/.test(id)?'lord_0':/secret|rose/.test(id)?'secret_0_0':/guard|ward/.test(id)?'gear_offhand':'gear_weapon')
}
const categories={weapon:'art/gear_weapon',offhand:'art/gear_offhand',head:'textures/study-a01-bow',armor:'textures/study-c01-bodice',boots:'textures/study-c04-boots',accessory:'textures/study-a03-bat'}
const qualities={common:'普通',uncommon:'精良',rare:'稀有',epic:'史诗'}
const names={atk:'攻击',def:'防御',hp:'生命',maxhp:'生命上限',crit:'暴击',dodge:'闪避',block:'格挡',luck:'幸运',card:'卡牌',summon:'召唤',handSize:'手牌',energyMax:'召唤行动力'}
export const meter=n=>Number((n||0).toFixed(1))
const rates=['crit','dodge','block','card','summon','luck']
const stat=(k,v)=>html(names[k]||k)+' '+(v>0?'+':'')+(rates.includes(k)?meter(100*v)+'%':html(v))
const gem=(key,dim=false)=>'<span class="slotSymbol'+(dim?' vacant':'')+'"><img alt="" src="./'+categories[key]+'.webp"></span>'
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
const action=(code,text,cls='',why='')=>'<button class="'+cls+'" data-do="'+html(code)+'"'+(why?' disabled title="'+html(why)+'"':'')+'>'+text+'</button>'
export function ruleLine(rule){
  return rule?'<p class="cardRule"><b>'+html(rule.label)+'</b> '+html(rule.text)+'</p>':''
}
const row=(id,c,n='',right='')=>'<div class="indexCard"><img loading="lazy" decoding="async" src="'+face(c)+'" alt=""><div><strong>'+html(c.name)+'</strong> <small>'+html(n)+'</small><p>'+html(description(c))+'</p>'+ruleLine(cardRule(c))+'</div>'+right+'</div>'
export const styleOptions=Object.entries(families).map(([family,name])=>{
  const options=Object.entries(disciplines).filter(([,d])=>(d.family||'katana')===family)
  return '<optgroup label="'+name+'">'+options.map(([key,d])=>'<option value="'+key+'">'+name+' · '+html(d.name)+'</option>').join('')+'</optgroup>'
}).join('')
const rules=()=>'<h3>热量与过热</h3><p>'+html(guide())+'</p>'+
  '<h3>散热与追击</h3><p>交回合后每秒散热50%，归零时轮到你。每利用1%热量，散热速度提高1%，还能叠加本轮最强的散热增益。敌人行动时暂停散热，剩余多少热量就增加多少易伤。30%热量时承受130%攻击伤害，护盾再吸收伤害。</p>'+
  '<p>敌方攻击命中后会追击，每名敌人每轮散热只能加热一次，最多加至当前上限。闪避或防反可以截断连击。</p>'+
  '<h3>三类终结技</h3><p>升温终结增加100%热量。连续升温每击加15%，直到过热。连续利用每击利用20%，直到可用量耗尽，过热也能发动。连续型的最后一击可用剩余量发动。</p>'+
  '<h3>迎击与防反</h3><p>一闪按热量、回澜按已利用量、金垒按立盾后的护盾增伤。主动交回合，遇攻击反击全体，立即抢回合，保留热量、上限、已利用量与增益。敌方没有出手攻击时正常散热。</p>'+
  '<h3>利用热量</h3><p>可用热量 = 当前热量 − 已利用量。增益、减益只占用可用热量，当前热量不变。强攻与终结技看当前热量。每累计利用10%，强攻增伤4%，终结技增伤8%，最多十档。</p>'+
  '<p>例　热量70%，已用20%，还可利用50%。热切后仍可利用50%，保留强攻8%和终结16%的增伤。冷切后可重新利用70%，这两项加成从零计算。</p>'+
  '<h3>换武与连段</h3><p>装备决定起手武器。冷热切都保留热量、增益、浮空、连段和伤害补正，武器各有手牌与牌堆。每回合每种武器限换入一次，起手不计。Lv.5 解锁轮回换武，每场可重置一次换入记录。</p>'+
  '<p>第一张攻击使用起手衰减，之后每张攻击使用接段衰减。同名再出时补正另乘88%，最低30%。多段群攻只衰减一次。反击无需热量，迎击时敌方若攻击则抢回合。</p>'+
  '<p>起手优先找两张无门槛攻击、一张热量利用牌和一张换武牌。出牌后自动补到5张，通常最多手持7张。打过的牌下回合才能洗回。</p>'
const stats=g=>Object.entries(G.gearStats(g)).map(([k,n])=>stat(k,n)).join('　')

export function createSatchel(trip,refresh,train){
  const menu=document.getElementById('satchel')
  const s=trip.state
  let tab='gear',chosen,filter='',draft=[],confirm='',page='draw',pool='all',family,drafts
  const wallet=()=>'<div class="wallet"><span>Lv. '+s.lv+'　银绫</span><span>生命 '+s.hp+' / '+s.maxhp+'</span><span>攻击 '+s.atk+'</span><span>防御 '+s.def+'</span><span>'+s.gold+' G</span><span>魂晶 '+s.materials+'</span></div>'
  function gear(){
    const slots=Object.entries(G.SLOT_NAMES).map(([key,name])=>{
      const g=equipment(s,key)
      return action('slot '+key,gem(key,!g)+'<span>'+name+'<b>'+(g?title(g):'未穿戴')+'</b></span>',filter===key?'picked':'')
    }).join('')
    const inventory=s.items.filter(g=>!filter||g.slot===filter)
    const list=inventory.map(g=>action('view '+g.uid,gem(g.slot)+'<span><b>'+title(g)+'</b><em>'+stats(g)+'</em></span><i>'+(s.equipment[g.slot]===g.uid?'穿戴中':'Lv. '+g.levelRequired)+'</i>',(g.uid===chosen?'picked ':'')+html(g.quality))).join('')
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
      const lock=g.loan?'借用的演武武器在换装后归还。':s.safe?'':'在月门前厅或篝火处可强化'
      const extra=m?'<p>熟练度 · '+html(m.cardName)+'　'+m.xp+' / '+m.xpRequired+'</p><meter min="0" max="'+m.xpRequired+'" value="'+m.xp+'"></meter>':''
      info='<div class="iconPanel">'+gem(g.slot)+'</div><small>'+html(qualities[g.quality]||g.quality)+' · '+html(G.SLOT_NAMES[g.slot])+'　Lv. '+g.levelRequired+'</small><h3>'+title(g)+'</h3>'+
        '<p>'+stats(g)+'</p><p>'+html(g.setName||g.weaponType||'独立装备')+'</p>'+extra+
        (!on&&eq?'<p class="delta">对比 '+title(eq)+'　'+(diff||'属性相同')+'</p>':'')+
        '<div class="actRow">'+(on?action('unequip '+g.slot,'卸下'):action('equip '+g.uid,'穿戴','accent'))+
        (g.upgrade<5?action('upgrade '+g.uid,'强化　'+cost,'',lock):'<span>已强化至 +5</span>')+
        (!on&&!g.loan?action('break '+g.uid,'分解','danger'):'')+'</div>'+
        (lock?'<p>'+lock+'</p>':'')+
        (confirm===g.uid?'<p class="bad">分解后获得 '+5*(g.tier+1)+' G 和 '+gift+' 份魂晶，无法撤销。</p>'+action('salvage '+g.uid,'确认分解','danger')+action('cancel','取消'):'')
    }
    return '<div class="dress"><section class="slots">'+slots+'</section><section class="rack"><div class="strip">'+action('all','全部装备 '+s.items.length+' / 200',!filter?'picked':'')+'</div><div class="gearList scroll">'+(list||'<p>尚未获得</p>')+'</div></section><section class="gearInfo">'+info+'</section></div>'
  }
  function deck(){
    const A=G.arsenal,n=counts(draft),error=A.legal(s,draft,family),equipped=A.equipped(s)
    const styles=Object.fromEntries(Object.entries(disciplines).filter(([,d])=>d.family===family).map(([k,d])=>[k,d.name]))
    const options=group=>Object.entries(group).map(([id,text])=>'<option value="'+id+'">'+html(text)+'</option>').join('')
    const groups={all:'可编入',deck:'当前牌组',...styles,utilize:'热量利用与反击',strong:'强攻与终结',link:'换武牌',monster:'魔物图鉴',rules:'热量规则'}
    const weapon='<select id="weaponSlot" aria-label="编辑武器牌组">'+options(Object.fromEntries(keys.map(k=>[k,families[k]+(k===equipped?' · 起手':'')])) )+'</select>'
    const btn=weapon+'<select id="deckPreset" aria-label="载入预设"><option value="" disabled>自选牌组</option>'+options({mixed:'三流混搭',...styles})+'</select>'+
      '<select id="deckFilter" aria-label="筛选卡牌">'+options(groups)+'</select>'
    const assigned=new Set(s.loadouts[family])
    const list=A.base.filter(id=>{
      const c=catalog.cards[id]
      if(pool==='monster')return id.startsWith('monster_')&&s.souls.red[id]
      if(!A.fits(id,family))return false
      if(pool==='all')return true
      if(pool==='deck')return n.has(id)
      if(pool==='link')return c.link
      if(pool==='utilize')return usesHeat(c.move)||c.move?.counter
      if(pool==='strong')return c.gate
      return c.move?.school===pool
    }).sort((a,b)=>Number(assigned.has(b))-Number(assigned.has(a))).map(id=>{
      const c=catalog.cards[id],amt=n.get(id)||0,owns=s.souls.red[id]||0
      const full=!owns?'Lv.5 解锁':draft.length>=30?'牌组已满':amt>=Math.min(owns,G.deckRules.deckCopyLimit(c))?'已达编组上限':''
      const buttons=pool==='monster'?'':'<div class="counter">'+action('minus '+id,'−','',!amt?'尚未编入':'')+'<b>'+amt+'</b>'+action('plus '+id,'＋','',full)+'</div>'
      return row(id,c,(c.link?c.rarity+'　':'')+(owns?'持有 '+owns:'Lv.5 解锁'),buttons)
    }).join('')
    const hint=pool==='monster'?'魔物卡保留在收藏中，无法编入武器牌组。':error||('起手武器为'+families[equipped]+'。每套20–30张，三流派可混搭，只能加入本系招式与换武牌。'+
      (!draft.some(id=>catalog.cards[id].move?.power&&!catalog.cards[id].gate)?'本组没有可起手的攻击。':draft.some(id=>catalog.cards[id].link)?'':'当前未带换武牌。'))
    const dirty=draft.join()!==s.loadouts[family].join()
    return '<div class="strip rule loadout">'+btn+'<b>'+draft.length+' / 30'+(dirty?' *':'')+'</b>'+
      action('reset','还原','',dirty?'':'未改动')+action('apply','保存牌组','accent',error||(!dirty?'已保存':''))+
      action('arm','装备'+families[family],'',family===equipped?'当前起手武器':error)+action('practice','演武场','',error)+'</div>'+
      '<p class="rule'+(error?' bad':'')+'">'+html(hint)+'</p>'+(pool==='rules'?'<div class="scroll locker">'+rules()+'</div>':'<div class="scroll codex collection">'+(list||'<p>这里没有卡牌。</p>')+'</div>')
  }
  function portrait(id,phase){
    const d=catalog.monsters[id]
    if(!d)return
    const sheet=document.getElementById('foeSheet'),pic=sheet.querySelector('img')
    const unit=s.battle?.enemies.find(e=>e.monsterId===id),stats=unit||d
    const role=d.fieldBoss?'巡逻首领':id.startsWith('secret_')?'秘仪':id.startsWith('lord_')?'领主':'遭遇'
    const record=s.bestiary[id],follow=G.court.pursuit({monsterId:id},1)
    const move=(type,m)=>m?'<div><small>'+html(type)+'</small><strong>'+html(m.name)+'</strong><p>'+html(m.description)+'</p></div>':''
    pic.src=illustration(id,phase)
    pic.alt=d.name
    const data=sheet.querySelector('section')
    data.innerHTML='<small>'+html(regions[d.zone]?.name||'城堡')+'　/　'+role+'　·　击败 '+(record?.kills||0)+'</small>'+
      '<h2 id="foeName">'+html(d.name)+'</h2>'+
      '<p>'+(unit?'本场 Lv. '+unit.level:'基础数值')+'　生命 '+(unit?.maxhp||d.hp*(d.hpFactor||1))+'　基础攻击 '+stats.atk+'　基础防御 '+stats.def+'　基础速度 '+stats.speed+'</p>'+
      (d.bossRules?'<p>跨过金线时，当前招式完整结算，可直接击杀。存活的首领抢回合、更换增益并蓄力。连续跨线时，每回合只转阶一次。'+html(G.court.shieldRule)+'</p>':'')+
      '<article>'+(d.randomSkills||[]).map(m=>move('常规',m)).join('')+
      (d.bossRules?move('追击',{name:follow.name,description:'每回合首次追击加热 '+follow.heat+'%，造成 '+Math.round(follow.power*100)+'% 攻击力的伤害。'}):'')+
      (d.thresholds||[]).map(m=>move(Math.round(m.hp*100)+'% 转阶',{name:m.title+'　·　'+m.name,description:m.bonus+'。'+m.description})).join('')+
      move('爆发',d.burstSkill)+'</article>'
    sheet.showModal()
    data.scrollTop=sheet.scrollTop=0
  }
  function reserve(){
    const labels={details:'战况',draw:'抽牌堆',discard:'墓地',excluded:'除外区',hand:'手牌'}
    const b=s.battle
    const btn=Object.entries(labels).map(([k,v])=>action('page '+k,k==='details'?v:v+' '+(b[k]?.length||0),k===page?'picked':'')).join('')
    if(page==='details'){
      const foe=b.enemies[b.enemyIndex],intent=G.intent(s),m=G.imbalanceLimit(s,foe)
      const tasks=(b.challengeTargets||[]).map(c=>{
        const stat=b.challengeStats,values={turns:b.turn,damageTaken:stat.damage,cards:stat.cards,moves:stat.moves,steals:stat.steals,breaks:b.breakCount||stat.breaks,noPotion:b.potionsUsed}
        return '<p>'+html(c.name)+'　'+(values[c.metric]||0)+' / '+html(c.min??c.max??0)+'　·　碎片 × '+c.fragments+'</p>'
      }).join('')
      const follow=G.court.pursuit(foe,b.turn),rate=coolingRate(s)
      const phase=G.bossArtPhase(s,foe,intent),limit=G.court.limit(b,foe),boss=b.monsterData[foe.monsterId]?.demoStats
      return '<div class="strip">'+btn+'</div><div class="scroll locker">'+
        action('portrait '+foe.monsterId+' '+phase,'<img alt="'+html(foe.name)+'" src="'+illustration(foe.monsterId,phase)+'"><small>查看立绘与招式</small>','foeArt')+
        '<h3>'+html(foe.name)+'　<span class="foeLevel">Lv. '+foe.level+'</span></h3>'+
        '<p>生命 '+foe.hp+' / '+foe.maxhp+'　攻击 '+Math.round(G.enemyAttackStat(foe))+'　防御 '+G.bossDefense(s)+'　速度 '+Math.round(G.enemySpeed(s,foe))+(m?'　失衡 '+meter(foe.imbalance)+' / '+meter(m):'')+'</p>'+
        (foe.stage?'<p class="stageInfo">'+Math.round(foe.stage.hp*100)+'%　'+html(foe.stage.title)+'　'+html(foe.stage.bonus)+'</p>':'')+
        (foe.violet?'<p class="wardInfo">紫盾 '+foe.violet+' / '+G.court.shieldSize(foe)+'　'+html(foe.stage.name)+'蓄力中。此时结束回合预计受到 '+G.chargeThreat(s,foe)+' 伤害，未扣除我方护盾。</p>':'')+
        (foe.shattered?'<p class="stageInfo">虚弱　蓄力已打断，本回合受到的伤害增加 '+G.court.vulnerability+'%。</p>':'')+
        (foe.thresholdQueue?.length?'<p>已跨过 '+foe.thresholdQueue.map(t=>Math.round(t.hp*100)+'%').join('、')+'。本回合可继续追击，收招后依次转阶。</p>':limit?'<p>下次转阶 '+Math.round(limit.hp*100)+'%　'+html(limit.title)+' · '+html(limit.bonus)+'。蓄力「'+html(limit.name)+'」。</p>':'')+
        (boss?.bossRules?'<p>'+html(G.court.shieldRule)+'一闪与大剑防反可迎击单次蓄力。命中生盾按首领基础攻击计算。</p>':'')+
        (boss?.bossRules&&boss.burstSkill?'<p>怒气 '+meter(foe.rage)+' / '+boss.bossRules.rageMax+'　爆发技 '+html(boss.burstSkill.name)+' · '+html(boss.burstSkill.description)+'</p>':'')+
        '<p>下次行动　'+html(intent?.name)+'　'+html(intent?.description||'')+'</p>'+
        (!b.summon&&!foe.violet&&intent?.mult&&!intent.controlled?'<p>命中追击　'+follow.name+'　·　加热 '+follow.heat+'%　·　'+Math.round(follow.power*100)+'%攻击力</p>':'')+
        (tasks?'<h3>本轮挑战</h3>'+tasks:'')+
        '<h3>银绫　Lv. '+s.lv+'</h3><p>攻击 '+s.atk+'　防御 '+s.def+'　护盾 '+b.block+'　命中连击 '+b.comboHits+'</p>'+
        '<p>暴击 '+meter(s.crit*100)+'%　格挡 '+meter(s.block*100)+'%　闪避 '+meter(s.dodge*100)+'%</p>'+
        '<h3>'+html(families[b.arm])+'　热量 '+b.heat+'% / '+b.heatCap+'%　补正 '+b.scale+'%</h3>'+
        '<p>已利用 '+b.heatUsed+'%　可用 '+available(b)+'%　强攻 +'+useBonus({gate:true},b.heatUsed)+'%　终结 +'+useBonus({finish:true},b.heatUsed)+'%</p><p>'+html(G.combos.count(b))+'</p>'+
        (!b.summon?'<p>散热速度 '+rate+'%/秒　·　预计 '+(b.heat/rate).toFixed(2)+' 秒后行动（不含敌方行动及追加热量）</p>':'')+
        '<p>本回合已换入　'+html(b.entered.map(k=>families[k]).join('、')||'无')+'</p>'+rules()+
        '<p>点击敌人或头像锁定目标。演出时可预选下一张，再点取消。每回合限用一次回复药。</p><p>键鼠　上拖或 1–9 出牌　空格结束回合或跳过演出　Q 用药　A 自动战斗</p>'+
        '<p>触控　轻触查看详情，再次点击或向上滑动出牌。</p></div>'
    }
    const list=page==='hand'?b.hand.map((id,i)=>{
      const c=G.definition(s,id),p=(c.move||c.link)&&G.combos.plan(s,c,i)
      return row(id,c,G.cardReason(s,i)||(p?[p.note,forecast(b,c,p)].filter(Boolean).join(' · '):'召唤技'))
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
    const guards=Object.values(catalog.monsters).filter(d=>d.fieldBoss)
    const list=Object.entries(s.bestiary).filter(([id])=>catalog.monsters[id]).map(([id,b])=>{
      const d=catalog.monsters[id]
      return action('portrait '+id,'<img loading="lazy" src="'+illustration(id)+'" alt=""><span><strong>'+html(d.name)+'</strong>'+
        '<small>'+html(regions[d.zone]?.name)+'　·　击败 '+(b.kills||0)+'</small></span>','indexCard')
    }).join('')
    return '<div class="scroll locker"><h3>城堡记录</h3><p>Lv. '+s.lv+'　经验 '+s.xp+' / '+G.xpThreshold(s.lv+1)+'　自动保存于当前浏览器</p>'+
      '<p>门厅可跨区通行。乘升降梯到达各层后，可走连桥或直达城门。入口和篝火可以休息并保存归返地点。</p>'+
      '<p>巡逻首领随玩家升级，最高达到本区等级。生命首次降至90%、40%、10%时，首领抢回合，更换增益并蓄力。'+html(G.court.shieldRule)+'</p>'+
      '<h3>巡逻首领　'+guards.filter(d=>s.bestiary[d.id]?.kills).length+' / '+guards.length+'　领主　'+Object.keys(s.bosses).length+' / 9</h3>'+
      (list?'<p>选择已遭遇的首领，查看立绘与招式。</p><div class="codex">'+list+'</div>':'<p>首次遭遇首领后，图鉴将在这里记录她的招式。</p>')+
      '<h3>旅途日志</h3><ol>'+history+'</ol></div>'
  }
  function render(message=''){
    const list={gear:'装备',deck:'牌组',bag:'道具与契约',journal:'记录'}
    const y=menu.querySelector('.scroll')?.scrollTop||0
    const tabs=s.battle?'':Object.entries(list).map(([k,v])=>action('tab '+k,v,k===tab?'picked':'')).join('')
    menu.innerHTML='<div class="strip tabs"><span>'+(s.battle?'牌库':'银绫')+'</span>'+tabs+action('close','关闭 ×','exit')+'</div>'+
      (!s.battle?wallet():'')+(s.battle?reserve():tab==='deck'?deck():tab==='bag'?locker():tab==='journal'?journal():gear())+'<div role="status" id="feedback"></div>'
    menu.querySelector('#feedback').textContent=message
    if(tab==='deck'){
      const preset=menu.querySelector('#deckPreset'),select=menu.querySelector('#deckFilter')
      const slot=menu.querySelector('#weaponSlot')
      slot.value=family
      slot.onchange=()=>command('family '+slot.value)
      preset.value=G.arsenal.preset(s,family,draft)
      select.value=pool
      preset.onchange=()=>command('preset '+preset.value)
      select.onchange=()=>{pool=select.value;render();menu.querySelector('.scroll').scrollTop=0}
    }
    const sc=menu.querySelector('.scroll')
    if(sc)sc.scrollTop=y
  }
  menu.onclick=e=>command(e.target.closest('button')?.dataset.do)
  function command(code){
    if(!code)return
    const [type,id,card]=code.split(' ')
    let edit=null,msg=''
    confirm=''
    if(type==='close')return menu.close()
    if(type==='portrait')return portrait(id,card)
    if(type==='practice'&&!s.battle){menu.close();train(family,draft);return}
    if(type==='tab'){tab=id;drafts[family]=draft;family=G.arsenal.equipped(s);draft=drafts[family]||s.deck.slice();pool='all'}
    if(type==='page')page=id
    if(type==='slot'){filter=id;chosen=s.equipment[id]||s.items.find(g=>g.slot===id)?.uid}
    if(type==='all'){filter='';chosen??=s.items[0]?.uid}
    if(type==='view')chosen=id
    if(type==='plus')draft.push(id)
    if(type==='minus'){const i=draft.indexOf(id);if(i>=0)draft.splice(i,1)}
    if(type==='apply')edit={type:'weaponDeck',family,cards:draft}
    if(type==='arm')edit={type:'armWeapon',family}
    if(type==='family'){drafts[family]=draft;family=id;draft=drafts[id]||s.loadouts[id].slice();pool='all'}
    if(type==='preset'){pool='all';draft=(id==='mixed'?G.arsenal.mixed[family]:G.arsenal.presets[id]).slice();msg='已载入预设，保存后生效'}
    if(type==='reset')draft=s.loadouts[family].slice()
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
        if(type==='apply')msg='已保存'+families[family]+'牌组'
        if(type==='arm')msg='已装备'+equipment(s,'weapon').name+' · 使用已保存的'+families[family]+'牌组'
        if(type==='salvage')chosen=s.items.find(g=>!filter||g.slot===filter)?.uid
        refresh()
      }
    }
    render(msg)
    if(type==='preset'||type==='family')menu.querySelector('.scroll').scrollTop=0
  }
  return function open(name='gear'){
    if(menu.open)return
    tab=name;page=name;drafts={};family=G.arsenal.equipped(s);draft=s.deck.slice();filter='';confirm='';pool='all'
    chosen=s.equipment.weapon||s.items[0]?.uid
    menu.replaceChildren();render()
    menu.showModal()
  }
}
