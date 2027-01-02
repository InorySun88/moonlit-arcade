import {daggerCommon} from './rules/katana-schools.js'
import {handDetail} from './spear-mark-preview.js'
import {action,html,illustration,face,description,cardTone,cardSource,crest,ruleLine,fullCardArtAttrs,retryCardArt} from './card-view.js'
export {html,illustration,face,description,crest,ruleLine}
import {createDeckEditor} from './deck-editor.js'
import {relicArtUrl,watchRelicImages} from './relic-art.js'
import {regions} from './regions.js'
import {availableOpponents} from './practice.js'
import {G,W,catalog,actual,equipment} from './rpg.js'
import {families,cardRule,forecast,disciplines,guide,available,useBonus,coolingRate,pendingCharge} from './combos.js'
const bossRole=id=>id==='secret_0_3'||id==='secret_9_0'||id==='secret_8_3'?'隐藏首领':id.startsWith('secret_')?'秘仪':id.startsWith('lord_')?'领主':'遭遇'
const foeImage=id=>id==='lord_0'?'moonbreaker':id
export const likeness=(id,contract=false)=>'./portraits/'+encodeURIComponent(contract?id:foeImage(id))+'.webp'
export const artbookUrl=player=>'./artbook/index.html'+(availableOpponents(player,8).includes('secret_8_3')?'?duel':'')
export function showDesign(id,player){
  const dialog=document.getElementById('concept'),name=catalog.monsters[id].name
  const pane=dialog.querySelector('div'),pic=pane.querySelector('img'),zoom=dialog.querySelector('.designLink')
  dialog.querySelector('h2').textContent=name
  dialog.querySelector('a').href=artbookUrl(player)
  pic.alt=name+' · 角色设定图'
  pic.removeAttribute('src')
  const url='./designs/'+encodeURIComponent(foeImage(id))+'.webp'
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
  const art=t?.icon!=null?relicArtUrl(t.family,t.icon):'./'+categories[key]+'.webp'
  return '<span class="slotSymbol'+(g?'':' vacant')+'"><img alt="" loading="lazy" src="'+art+'"></span>'
}
function masteryLine(m){
  return m?.shifts?.map((id,i)=>'<span class="'+(i<m.stage?'learned':i===m.stage?'next':'')+'">'+html(catalog.cards[id].name)+(i===2&&m.bonusCard?' + '+html(catalog.cards[m.bonusCard].name):'')+'</span>').join('<i>›</i>')||''
}
const title=g=>html(g.name)+(g.upgrade?' +'+g.upgrade:'')
const counts=ids=>{const m=new Map();for(const i of ids)m.set(i,(m.get(i)||0)+1);return m}
const label=(n,i)=>n>0?n+' × '+html(i):''
import {covenants,status as bondStatus} from './friendships.js'
export function gains(r,tr=(en,zh)=>zh){
  const lines=[]
  for(const [npc,n] of r.sealCounts||counts(r.seals||[])){
    const d=covenants[npc]
    lines.push(html(tr(d.token[0]+' × '+n+' · for '+d.npc[0],d.token[1]+' × '+n+' · 交给'+d.npc[1])))
  }
  if(r.xp)lines.push('经验 +'+r.xp)
  if(r.gold)lines.push(r.gold+' G')
  if(r.materials)lines.push(tr('Soul crystals × ','魂晶 × ')+r.materials)
  for(const k of [...(r.relics||[]),...(r.unlocks||[])])lines.push(html(k))
  for(const [name,n] of counts((r.items||[]).map(title)))lines.push(name+(n>1?' × '+n:''))
  // Several copies can arrive in separate records. Aggregate real quantities
  // rather than discarding equal rendered strings in the final de-duplication.
  const cardTotals=new Map(),owners=new Map(),cards=(r.cards||[]).filter(c=>c.kind!=='equipment'&&c.name)
  for(const c of cards){
    if(!owners.has(c.name))owners.set(c.name,new Set())
    owners.get(c.name).add(c.owner||'')
  }
  for(const c of cards){
    const name=c.owner&&owners.get(c.name).size>1?c.name+' · '+(catalog.cards[c.owner]?.name||c.owner):c.name
    cardTotals.set(name,(cardTotals.get(name)||0)+(c.amount||1))
  }
  for(const [name,n] of cardTotals)lines.push(html(name)+(n>1?' × '+n:''))
  const progress=new Map()
  for(const [en,zh] of r.changes||[]){const key=tr(en,zh);progress.set(key,(progress.get(key)||0)+1)}
  for(const [name,n] of progress)lines.push(html(name)+(n>1?' × '+n:''))
  for(const [k,n] of Object.entries(r.inventory||{}))lines.push(label(n,catalog.items?.[k]?.name||k))
  for(const [k,n] of Object.entries(r.fragments||{}))lines.push(label(n,(catalog.monsters[k]?.name||k)+tr(' fragments','碎片')))
  return [...new Set(lines)].filter(Boolean)
}
// 旧存档的战报可能缺字段，首领目标和熟练度各自判断。
export function feats(r,translate=(en,zh)=>zh){
  const card=id=>'「'+html(catalog.cards[id]?.name||id)+'」',out=[]
  if(r.completedTargets&&r.targets?.length){
    const won=r.targets.filter(t=>r.completedTargets.includes(t.id)),n=won.reduce((sum,t)=>sum+(t.fragments||0),0)
    const need={turns:['Win by turn ','回合 ≤ '],damageTaken:['Damage taken ≤ ','受伤 ≤ '],cards:['Cards played ≥ ','出牌 ≥ '],steals:['Steals ≥ ','偷盗 ≥ '],breaks:['Armor breaks ≥ ','破甲 ≥ ']}
    const goal=t=>{
      const met=won.includes(t),rule=need[t.metric]&&translate(...need[t.metric])+(t.min??t.max)
      const name=translate(rule||'No potions',met||!rule?t.name:t.name+'（'+rule+'）')
      return '<span'+(met?' class="met"':'')+'>'+(met?'✓ ':'✕ ')+html(name)+'</span>'
    }
    out.push('<p class="goals"><b>'+translate('Boss goals · fragments +','本轮挑战 · 碎片 +')+n+'</b> '+r.targets.map(goal).join(' ')+'</p>')
  }
  const m=r.mastery
  if(m){
    const steps=m.steps.map(({id,full,bonus},i)=>'<b>'+translate('Stage '+(m.stageBefore+i+1)+' done: ','第 '+(m.stageBefore+i+1)+' 段达成：')+
      (full?translate(card(id)+' is full, 1 Soul Crystal instead',card(id)+'已满，改得魂晶'):translate('learned ','习得')+card(id))+(bonus?translate(' + bonus ','；额外习得')+card(bonus):'')+'</b>').join(' ')
    const gate=m.locked==='lord'?translate('after Moonbreaker falls','需先击败裂城兽'):translate('after your bond deepens','需先提升好感')
    const prize=(m.nextFull?translate('1 Soul Crystal','魂晶'):card(m.next))+(m.nextBonus?translate(' + bonus ','，另得')+card(m.nextBonus):'')
    out.push('<p>'+(steps?steps+'<br>':'')+html(m.name)+'　'+(!m.next?translate('Mastery complete','熟练已满'):
      m.progress>=m.need?translate('Mastery full. Win once more'+(m.locked?' '+gate:'')+' for ','熟练已满，'+(m.locked?gate+'，':'')+'再胜一场可得')+prize:
      translate('Mastery +','熟练 +')+m.xp+'　·　'+m.progress+' / '+m.need+translate(', then ','，满后得')+prize+(m.locked?translate(' ('+gate+')','（'+gate+'）'):''))+'</p>')
  }
  return out.join('')
}
const row=(id,c,n='',right='',plan)=>{
  const mark=crest(c),tone=cardTone(c)
  const origin=right?cardSource(id):''
  return '<div class="indexCard'+(mark?' schoolCard':'')+'" style="--tone:#'+tone.toString(16).padStart(6,'0')+'">'+
    '<img loading="lazy" decoding="async" '+fullCardArtAttrs(face(c))+' alt=""><div>'+mark+'<strong>'+html(c.mirrorFaceName?'留影 · '+c.mirrorFaceName:c.heldName?'留影 · '+c.heldName:c.name)+'</strong> <small>'+html(n)+'</small><p>'+html(description(c))+'</p>'+ruleLine(cardRule(c,plan))+origin+'</div>'+right+'</div>'
}
export const styleOptionsFor=only=>Object.entries(families).filter(([k])=>!only||k===only).map(([family,name])=>{
  const options=Object.entries(disciplines).filter(([,d])=>(d.family||'katana')===family)
  return '<optgroup label="'+name+'">'+options.map(([key,d])=>'<option value="'+key+'">'+name+' · '+html(d.name)+'</option>').join('')+'</optgroup>'
}).join('')
export const styleOptions=styleOptionsFor()
const rules=()=>'<h3>牌组编辑</h3><p>每套 20–30 张，可用本武器的三个流派、换往其他武器的牌。首胜魂卡解锁助战，不占武器牌位。卡库中的 × 数字表示已编入的张数。</p>'+
  '<p>点 ＋ 加入，点 − 移出。电脑上还可双击或在两栏间拖动，单击卡面固定详情。搜索支持用空格组合多个关键词。</p>'+
  '<p>各武器的草稿独立保留到本次游戏结束。试抽和演武场的「我的牌组」都使用草稿。保存牌组后，修改才会写入存档并用于战斗，关闭时若还没保存会先询问。</p>'+
  '<h3>连击与浮空</h3><p>回合内等待不会中断连击或重置伤害补正。敌人被挑空后持续浮空至回合结束。浮空期间防御减半，落地立即恢复。砸落提前结束浮空并保留连击；天坠的击落额外造成最大生命5%（首领1%）的伤害，其余砸落按各自招式规则。</p>'+
  '<h3>太刀 · 气刃</h3><p>'+G.combos.spirit.commonRule+' 换武时清空气刃及刃阶，已取得的热量上限保留到回合结束。</p>'+
  '<p>胧月：'+G.combos.spirit.schoolRule.oboro+' 多段不多算；实际打出的迅雷等追击牌按游戏出牌记录计数。</p>'+
  '<h3>红莲流</h3><p>'+G.combos.spirit.schoolRule.lotus+' 每个敌人最多5枚种子。以至少3枚种子的敌人为目标且余热足够，红莲攻击改为等量排热并激活种子效果；未过热且余热不足时仍可升温。</p>'+
  '<h3>镜华流</h3><p>'+G.combos.spirit.schoolRule.mirror+' 分身只复制伤害，不复制辅助效果。已召唤的分身可跟随换武，不保留太刀气刃。留影只改变自身效果，不会携带别的手牌或转移武器槽。</p>'+
  '<h3>大剑三流</h3><p>大剑过热也能出牌，每超出上限1%就多造成1%伤害。狮誓将伤害的5%转为护盾；天坠打浮空目标多造成50%伤害；过热时发动真蓄，清空热量并让本回合热量上限+100%，最多5层。</p>'+
  '<h3>双刀共通</h3><p>'+html(daggerCommon)+'</p>'+
  '<h3>日影流</h3><p>'+html(disciplines.twilight.rule)+' 充满的当击就享受日炎加成。</p>'+
  '<h3>月影流</h3><p>'+html(disciplines.sleight.rule)+'</p>'+
  '<h3>支付生命值</h3><p>先用护盾抵扣，差额从生命值中扣除。支付后须保留至少1点生命，无法足额支付时不发动，也不扣除任何资源。</p>'+
  '<h3>绯蝶与自由辅助</h3><p>双槽都满100且同时有日炎和月华，才能启动绯蝶。每张真正的绯蝶牌都无费用，连续出牌不扣槽。成功打出其他牌或换武，先清空双槽和两种状态，再算新牌的充能。结束回合也清空；只看牌或取消选牌不会中断。</p>'+
  '<p>映轮是只在双刀在手时可用的自由辅助：即使零槽或过热也能给双槽各充25点，并使下一张日影或月影牌的同系自然充能翻倍。它不攻击，不放大已有槽值。连招中打出映轮会先清空，再各充25点。</p>'+
  '<h3>同流连携</h3><p>其余流派同流异名可隔一张，第二招连携，第三招起进入极意。斜杠前后分别是两档数值。换武不断连，同招重出从头计。补牌时优先找同流后续。</p>'+
  '<h3>热量</h3><p>'+html(guide())+'</p>'+
  '<p>可用热量等于当前热量减去已排热量。排热不降低当前热量，每排热1%加快散热1%。强攻和终结按已排热量增伤。热切保留已排热量，冷切重置已排热量。两者保留连段、补正和增益。</p>'+
  '<h3>回合交替</h3><p>基础散热50%/秒，归零进入玩家回合。余热每1%多受1%伤害。敌人攻击期间停止散热，每名敌人的首轮追击会加热。</p>'+
  '<p>迎击结束本回合。反击成功立即抢回合。一闪看热量，金垒看护盾，两者均保留热量。反刃按越限量增伤。反刃、反弦均清空热量而不消耗槽值；反弦按当前月影每点提高下回合热量上限1个百分点。薄翼是绯蝶主动招式：立即对选定目标发动六段必中必暴击，不结束回合，也不需要等待敌人。</p>'+
  '<h3>终结与补正</h3><p>升温终结+100%。连续升温每击+15%至上限，连续排热每击排热20%至用尽，不足也结算。终结对紫盾×3，溢出按原伤害。</p>'+
  '<p>每张攻击只衰减一次，同名再出额外×88%，最低30%。</p>'+
  '<h3>换武</h3><p>每种武器每回合限换入一次，起手不计。轮回每场重置一次。</p>'

const stats=g=>Object.entries(G.gearStats(g)).filter(([,n])=>n).map(([k,n])=>stat(k,n)).join('　')

// 首领目标写明条件：✓ 眼下达成，○ 还差，✕ 本场已经不行。
export const goals=b=>(b.challengeTargets||[]).map(c=>{
  const stat=b.challengeStats,rule={turns:'回合',damageTaken:'受伤',cards:'出牌',steals:'偷盗',breaks:'破盾或爆甲'}[c.metric]
  const n={turns:b.turn,damageTaken:stat.damage,cards:stat.cards,steals:stat.steals,breaks:b.breakCount||stat.breaks,noPotion:b.potionsUsed}[c.metric]||0
  return '<p>'+(c.min!=null?n<c.min?'○':'✓':n>(c.max??0)?'✕':'✓')+' '+html(c.name)+'　'+
    (rule?rule+(c.min!=null?' ≥ '+c.min:' ≤ '+c.max)+'，现在 '+n:n?'本场用过药剂':'本场不用药剂')+'　·　碎片 × '+c.fragments+'</p>'
}).join('')

export function createSatchel(trip,refresh,train,tr=(en,zh)=>zh){
  const menu=document.getElementById('satchel')
  const s=trip.state
  menu.addEventListener('error',e=>{if(e.target.matches?.('.indexCard img[data-card-art]'))retryCardArt(e)},true)
  let tab='gear',chosen,filter='',confirm='',page='draw'
  const seen=new Set()
  let allRows
  watchRelicImages(menu,()=>allRows?.values())
  const forgetRows=()=>{allRows=null}
  const editDeck=createDeckEditor(trip,refresh,(family,draft)=>{testing=true;menu.close();train(family,draft)},rules)
  const wallet=()=>'<div class="wallet"><span>Lv. '+s.lv+'　银绫</span><span>生命 '+s.hp+' / '+s.maxhp+'</span><span>攻击 '+s.atk+'</span><span>防御 '+s.def+'</span><span>'+s.gold+' G</span><span>魂晶 '+s.materials+'</span></div>'
  // What wearing g would change, as [stat, difference]. The list and the detail panel share it.
  function change(g){
    const worn=equipment(s,g.slot),a=G.gearStats(g),b=worn?G.gearStats(worn):{}
    return [...new Set([...Object.keys(a),...Object.keys(b)])].map(k=>[k,(a[k]||0)-(b[k]||0)]).filter(([,v])=>Math.abs(v)>1e-6)
  }
  // Both arrows mean a trade. Another weapon type is a different deck, so it isn't rated.
  function hint(g){
    const worn=equipment(s,g.slot)
    if(worn&&worn.weaponType!==g.weaponType)return ''
    const diff=change(g),up=diff.some(([,v])=>v>0),down=diff.some(([,v])=>v<0)
    return (up?'<span class="good" role="img" aria-label="有属性提升">▲</span>':'')+(down?'<span class="bad" role="img" aria-label="有属性下降">▼</span>':'')
  }
  function gear(){
    const slots=Object.entries(G.SLOT_NAMES).map(([key,name])=>{
      const g=equipment(s,key)
      return action('slot '+key,gem(key,g)+'<span>'+name+'<b>'+(g?title(g):'未穿戴')+'</b></span>',filter===key?'picked':'')
    }).join('')
    const inventory=s.items.filter(g=>!filter||g.slot===filter)
    for(const g of inventory)if(g.fresh)seen.add(g.uid)
    const list=inventory.map(g=>action('view '+g.uid,gem(g.slot,g)+'<span><b>'+title(g)+'</b><em>'+stats(g)+'</em></span><i>'+(s.equipment[g.slot]===g.uid?'穿戴中':(g.fresh?'<em>新</em>':'')+hint(g)+' Lv. '+g.levelRequired)+'</i>',(g.uid===chosen?'picked ':'')+html(g.quality))).join('')
    return '<div class="dress"><section class="slots">'+slots+'</section><section class="rack"><div class="strip">'+action('all','全部 '+s.items.length+' / '+G.gearCapacity,!filter?'picked':'')+'</div><div class="gearList scroll">'+(inventory.length?list:'<p>尚未获得</p>')+'</div></section><section class="gearInfo">'+gearDetails()+'</section></div>'
  }
  function gearDetails(){
    const g=s.items.find(g=>g.uid===chosen)
    let info='<p>这里还没有装备。</p>'
    if(g){
      const eq=equipment(s,g.slot),on=eq===g
      const diff=change(g).map(([k,v])=>'<span class="'+(v>0?'good':'bad')+'">'+stat(k,v)+'</span>').join('')
      const m=G.equipmentMasteryInfo(s,g)
      const cost=30*(g.tier+1)*(g.upgrade+1)+' G · '+(1+Math.floor(g.upgrade/2))+' 魂晶'
      const gift={common:1,uncommon:2,rare:3,epic:5}[g.quality]
      const lock=g.loan?'借用的演武武器在换装后归还。':s.safe?'':'在圣像或休息处可强化'
      const extra=m?'<div class="lessons">'+masteryLine(m)+'</div><p>'+(m.claimed?'熟练已满':'熟练 '+m.xp+' / '+m.xpRequired+'　满卡转魂晶')+'</p><meter min="0" max="'+m.xpRequired+'" value="'+m.xp+'"></meter>':''
      const compare=!on&&eq?'<p class="delta">对比 '+title(eq)+'　'+(diff||'属性相同')+'</p>':''
      // Cancel comes first: a double tap on 分解 must not land on the confirmation.
      const acts=confirm===g.uid?
        '<p class="bad">分解后获得 '+5*(g.tier+1)+' G 和 '+gift+' 份魂晶'+(g.upgrade?'，强化费用不退还':'')+'，无法撤销。</p><div class="actRow">'+action('cancel','取消')+action('salvage '+g.uid,'确认分解','danger')+'</div>':
        '<div class="actRow">'+(on?action('unequip '+g.slot,'卸下'):action('equip '+g.uid,'穿戴','accent'))+
        (g.upgrade<5?action('upgrade '+g.uid,'强化　'+cost,'',lock):'<span>已强化至 +5</span>')+
        (!on&&!g.loan?action('break '+g.uid,'分解','danger'):'')+(lock?'<span>'+lock+'</span>':'')+'</div>'
      // Actions stay below the scrolling text, so a short screen never hides them.
      info='<div class="gearText scroll"><div class="iconPanel">'+gem(g.slot,g)+'</div><small>'+html(qualities[g.quality]||g.quality)+' · '+html(G.SLOT_NAMES[g.slot])+'　Lv. '+g.levelRequired+'</small><h3>'+title(g)+'</h3>'+
        '<p>'+stats(g)+'</p>'+compare+'<p>'+html(g.setName||g.weaponType||'独立装备')+'</p>'+extra+'</div><div class="gearActs">'+acts+'</div>'
    }
    return info
  }
  function portrait(id,phase){
    const d=catalog.monsters[id]
    if(!d)return
    const sheet=document.getElementById('foeSheet'),pic=sheet.querySelector('img')
    const unit=s.battle?.enemies.find(e=>e.monsterId===id),stats=unit||d
    const role=d.fieldBoss?'巡逻首领':bossRole(id)
    const soul=G.forms.byEncounter[id],record=s.bestiary[id],follow=G.court.pursuit({monsterId:id,pursuitPower:unit?.pursuitPower},1)
    const move=(type,m)=>m?'<div><small>'+html(type)+'</small><strong>'+html(m.name)+'</strong><p>'+html(m.description)+'</p></div>':''
    pic.src=illustration(id,phase)
    pic.alt=d.name
    const data=sheet.querySelector('section')
    data.innerHTML='<small>'+html(regions[d.zone]?.name||'城堡')+'　/　'+role+'　·　击败 '+(record?.kills||0)+'</small>'+
      '<h2 id="foeName">'+html(d.name)+'</h2>'+
      (id==='lord_0'||d.winged?'<p>'+html(d.notes)+'</p>':'')+
      (d.bossRules?'<button class="designLink" aria-haspopup="dialog">角色设定图</button>':'')+
      '<p>'+(unit?'本场 Lv. '+unit.level:'基础数值')+'　生命 '+(unit?.maxhp||d.hp*(d.hpFactor||1))+'　基础攻击 '+stats.atk+'　基础防御 '+stats.def+'　基础速度 '+stats.speed+'</p>'+
      (soul?'<p>'+html((soul.n===0?'隐藏绯月首胜 · ':'领主首胜 · ')+catalog.cards[soul.id].name+'（解锁固定连段助战）')+'</p>':'')+
      '<article>'+(d.randomSkills||[]).map(m=>move('常规',m)).join('')+
      (d.bossRules?move('追击',{name:follow.name,description:'每回合首次追击加热 '+follow.heat+'%，造成 '+Math.round(follow.power*100)+'% 攻击力的伤害。'}):'')+
      (d.thresholds||[]).map(m=>move(Math.round(m.hp*100)+'% 转阶',{name:m.title+'　·　'+m.name,description:m.bonus+'。'+m.description})).join('')+
      move('爆发',d.burstSkill)+(d.winged?d.winged.randomSkills.map(m=>move('展翼',m)).join('')+move('展翼爆发',d.winged.burstSkill):'')+'</article>'
    if(d.bossRules)data.querySelector('.designLink').onclick=()=>showDesign(id,s)
    sheet.showModal()
    data.scrollTop=sheet.scrollTop=0
  }
  function reserve(){
    const labels={details:'战况',draw:'抽牌堆',discard:'墓地',excluded:'除外区',hand:'手牌'}
    const b=s.battle
    const btn=Object.entries(labels).map(([k,v])=>action('page '+k,k==='details'?v:v+' '+(b[k]?.length||0),k===page?'picked':'')).join('')
    if(page==='details'){
      const form=G.forms.byBoss[b.morph?.owner]
      const foe=b.enemies[b.enemyIndex],intent=G.nextBlow(s,foe)||G.intent(s),m=G.imbalanceLimit(s,foe)
      const tasks=goals(b)
      const follow=G.court.pursuit(foe,b.turn),rate=coolingRate(s)
      const phase=foe.reflectionOf?'normal':G.bossArtPhase(s,foe,intent),limit=!foe.reflectionOf&&G.court.limit(b,foe),boss=!foe.reflectionOf&&b.monsterData[foe.monsterId]?.demoStats
      const burst=boss?.winged&&G.court.exposed(foe)?boss.winged.burstSkill:boss?.burstSkill
      return '<div class="strip">'+btn+'</div><div class="scroll locker">'+
        action('portrait '+foe.monsterId+' '+phase,'<img alt="'+html(foe.name)+'" src="'+illustration(foe.monsterId,phase)+'"><small>查看立绘与招式</small>','foeArt')+
        '<h3>'+html(foe.name)+'　<span class="foeLevel">Lv. '+foe.level+'</span></h3>'+
        (foe.lotusSeeds||foe.lotusLayers?'<p>红莲种子 '+(foe.lotusSeeds||0)+' 枚　红莲 '+(foe.lotusLayers||0)+' 层　每击引燃 +'+(foe.lotusLayers||0)*G.combos.ignition+'%</p>':'')+
        '<p>生命 '+foe.hp+' / '+foe.maxhp+'　攻击 '+Math.round(G.enemyAttackStat(foe))+'　防御 '+G.bossDefense(s)+(foe.airborne?'（浮空减半）':'')+'　速度 '+Math.round(G.enemySpeed(s,foe))+(m?'　失衡 '+meter(foe.imbalance)+' / '+meter(m):'')+'</p>'+
        (foe.stage?'<p class="stageInfo">'+Math.round(foe.stage.hp*100)+'%　'+html(foe.stage.title)+'　'+html(foe.stage.bonus)+'</p>':'')+
        (foe.violet?'<p class="wardInfo">紫盾 '+foe.violet+' / '+G.court.shieldSize(foe)+'　'+html(foe.stage.name)+'蓄力中。'+(G.chargeHeld(b)?(foe.answer?'本回合不破盾，会先以「'+html(G.answerSkill(s,foe).name)+'」抢攻，这名首领预计造成 '+pendingCharge(s,b.heat,foe)+' 点伤害，未扣除我方护盾。':'')+'蓄力在下回合结束时放出，之前打破即可。':'本回合结束时，这名首领的蓄力连段预计造成 '+pendingCharge(s,b.heat,foe)+' 点伤害，未扣除我方护盾。')+'</p>':'')+
        (foe.shattered?'<p class="stageInfo">虚弱　蓄力已打断，本回合受到的伤害增加 '+G.court.vulnerability+'%。</p>':'')+
        (foe.thresholdQueue?.length?'<p>已跨过 '+foe.thresholdQueue.map(t=>Math.round(t.hp*100)+'%').join('、')+'。本回合可继续追击。结束回合时'+(G.willAnswer(b,foe)?'它会以「'+html(G.answerSkill(s,foe).name)+'」抢攻，然后':'它会')+'依次转阶。</p>':limit?'<p>下次转阶 '+Math.round(limit.hp*100)+'%　'+html(limit.title)+' · '+html(limit.bonus)+'。蓄力「'+html(limit.name)+'」。</p>':'')+
        (boss?.bossRules?'<p>'+html(G.court.shieldRule(boss))+'反击牌可迎击抢攻或蓄力。命中生盾按首领基础攻击计算。</p>':'')+
        (boss?.bossRules&&burst&&foe.stage?.form!=='dying'?'<p>怒气 '+meter(foe.rage)+' / '+boss.bossRules.rageMax+'　爆发技 '+html(burst.name)+' · '+html(burst.description)+'</p>':'')+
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
      return row(id,c,G.cardReason(s,i)||(p?[p.note,forecast(b,c,p),handDetail(b,c,p)].filter(Boolean).join(' · '):'召唤技'),'',p)
    }):[...counts((b[page]||[]).map(id=>actual(G.definition(s,id))))].map(([id,n])=>row(id,G.definition(s,id),'× '+n))
    return '<div class="strip">'+btn+'</div><div class="scroll codex">'+(list.join('')||'<p>这里没有卡牌。</p>')+'</div>'
  }
  function locker(){
    const contents=Object.entries(W.data(s).inventory||{}).filter(([,n])=>n>0).map(([id,n])=>{
      const c=catalog.items?.[id]||{}
      return '<p>'+html(c.name||id)+' × '+n+'　'+html(c.description||'')+' '+(c.consumable?action('useItem '+id,'使用'):'')+'</p>'
    }).join('')
    const seals=Object.entries(covenants).map(([npc,def])=>{
      const {held,rank}=bondStatus(s,npc)
      return held||rank?'<p>'+html(def.token[1])+' × '+held+'　'+html(def.npc[1])+' · 好感 '+rank+'/'+def.ranks.length+'</p>':''
    }).join('')
    const items='<h3>随身物品</h3><p>回复药 × '+s.potions+'　'+action('potion','使用','',s.hp>=s.maxhp?'生命已满':!s.potions?'没有回复药':'')+'</p>'+seals+contents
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
    const skills=s.permanent.stealUnlocked?action('upgradeSkill steal','偷盗 Lv. '+s.skillGrowth.steal.level+' · 强化'):''
    return '<div class="scroll locker">'+items+'<p>'+html(resources.join(' · '))+'</p><h3>额外牌组 '+s.extraDeck.length+' / 10</h3>'+(bosses||'<p>击败领主后，可在这里编入获得的契约。</p>')+'<div class="strip">'+skills+'</div>'+exchange+bonus.join('')+'</div>'
  }
  function assistLoadout(){
    const A=G.partyAssists,roster=A.available(s),p=A.active(s)
    const option=(id,label,current)=>'<option value="'+html(id)+'"'+(id===current?' selected':'')+'>'+html(label)+'</option>'
    const rows=p.film?[]:A.choices(s,p),ids=p.film?[]:A.build(s,p)
    const slots=rows.map((pool,i)=>{
      const label=tr('Move ','招式 ')+(i+1)
      return pool.length===1?'<p>'+label+' · '+html(A.face(ids[i]).name)+'</p>':
        '<label>'+label+' <select data-field-assist-slot="'+i+'">'+pool.map(id=>option(id,A.face(id).name,ids[i])).join('')+'</select></label>'
    }).join('')
    const locked=roster.some(a=>a.id==='partner_fujino')?'':'<p>'+tr('Locked: Fujino’s Lv3 partner skill unlocks when Juzo breaks through the wall.','未解锁：重藏破墙后，可装备藤乃的 Lv3 伙伴技。')+'</p>'
    return '<section class="scroll locker fieldAssistKit"><h3>'+tr('Partner skills · Assist','伙伴技 · 助战')+'</h3>'+
      '<label>'+tr('Equipped assist','当前装备')+' <select data-field-assist-owner>'+
      roster.map(a=>option(a.id,a.name+(a.film?' · Lv3':' · '+a.style),p.id)).join('')+'</select></label>'+locked+slots+
      '<p>'+tr('Stored assist charge: ','已储存助战槽：')+A.reserve(s)+' / '+A.MAX+'</p>'+
      '<p>'+tr('Equip one assist at a time. Switching saves immediately and costs no charge. Each effective weapon card adds 5; unused charge carries across battles. Call the assist when the gauge is full.',
        '同一时间只能装备一项助战。更换会立即保存，不消耗助战槽；每张有效武器攻击牌充能5点，未使用的助战槽跨战斗保留，蓄满后即可发动。')+'</p></section>'
  }
  function journal(){
    const history=s.logs.slice(0,32).map(v=>'<li>'+html(v.text||v)+'</li>').join('')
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
  function filterGear(slot){
    // An open field menu pauses the game. Only share rows across read-only
    // filter/view commands; edits, tab changes, and reopening render afresh.
    if(!filter&&!allRows){
      allRows=new Map(Array.from(menu.querySelectorAll('.gearList button'),b=>[b.dataset.do.slice(5),b]))
    }
    filter=slot
    if(slot)chosen=s.equipment[slot]||s.items.find(g=>g.slot===slot)?.uid
    else chosen??=s.items[0]?.uid
    if(!allRows||allRows.size!==s.items.length)return render()
    const rows=[]
    for(const g of s.items){
      if(filter&&g.slot!==filter)continue
      const b=allRows.get(g.uid)
      if(!b)return render()
      const cls=(g.uid===chosen?'picked ':'')+(g.quality??'')
      if(b.className!==cls)b.className=cls
      rows.push(b)
    }
    // The open field menu pauses changes; mutations and reopen still render from state.
    // Only filter selection, order, details and scroll are different here.
    const rack=menu.querySelector('.gearList'),y=rack.scrollTop
    const restartTab=document.activeElement!==menu&&menu.contains(document.activeElement)
    // Repainting previously cleared sticky touch hover, even when focus was elsewhere.
    const hovered=menu.querySelector('.tabs button:hover,.slots button:hover,.rack .strip button:hover')
    if(hovered)hovered.replaceWith(hovered.cloneNode(true))
    for(const b of menu.querySelectorAll('.slots button'))b.classList.toggle('picked',b.dataset.do==='slot '+filter)
    menu.querySelector('.rack [data-do="all"]').classList.toggle('picked',!filter)
    if(rows.length)rack.replaceChildren(...rows)
    else rack.innerHTML='<p>尚未获得</p>'
    menu.querySelector('.gearInfo').innerHTML=gearDetails()
    menu.querySelector('#feedback').textContent=''
    for(const panel of menu.querySelectorAll('.dress>section'))panel.scrollTo(0,0)
    rack.scrollTop=y
    if(restartTab){menu.focus({preventScroll:true});menu.blur()}
  }
  function render(message='',resetScroll=false){
    forgetRows()
    const list={gear:'装备',deck:'牌组',assist:tr('Assists','伙伴技'),bag:'道具与契约',journal:'记录'}
    const editing=tab==='deck'&&!s.battle
    menu.classList.toggle('editing',editing)
    const old=menu.querySelector('.scroll'),y=resetScroll?0:old?.scrollTop||0
    const tabs=s.battle?'':Object.entries(list).map(([k,v])=>action('tab '+k,v+(k==='deck'&&!editing&&editDeck.hasNew()?' <small>新</small>':''),k===tab?'picked':'')).join('')
    menu.innerHTML='<div class="strip tabs"><span>'+(s.battle?'牌库':'银绫')+'</span>'+tabs+action('close','关闭 ×','exit')+'</div>'+
      (editing?'<div id="deckEditor"></div>':(s.battle?reserve():wallet()+(tab==='assist'?assistLoadout():tab==='bag'?locker():tab==='journal'?journal():gear()))+'<div role="status" id="feedback"></div>')
    if(editing)return editDeck(menu.querySelector('#deckEditor'))
    menu.querySelector('#feedback').textContent=message
    const sc=menu.querySelector('.scroll')
    if(sc)sc.scrollTop=y
  }
  // Every way out asks about an unsaved deck first. Practice uses the draft itself.
  let testing=false
  const unsaved=()=>!s.battle&&editDeck.unsettled()
  function quit(){
    if(!unsaved())return menu.close()
    if(tab!=='deck'||!menu.open){tab='deck';render()}
    if(!menu.open)menu.showModal()
    editDeck.settle(()=>menu.close())
  }
  // Escape and the phone's back gesture. Browsers let a repeated one through without
  // a cancel event, so the key is caught first and the close event is the last resort.
  menu.oncancel=e=>{
    if(!unsaved())return
    e.preventDefault();quit()
  }
  menu.onkeydown=e=>{if(e.key==='Escape'&&!e.defaultPrevented&&!e.isComposing)menu.oncancel(e)}
  menu.addEventListener('close',()=>{
    if(testing)testing=false
    else if(!menu.open&&unsaved())quit()
  })
  globalThis.addEventListener?.('beforeunload',e=>{if(!s.battle&&editDeck.unsettled())e.preventDefault()})
  menu.onclick=e=>{
    const r=e.target===menu&&unsaved()&&menu.getBoundingClientRect()
    if(!r)return command(e.target.closest('button'))
    if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)return
    e.stopImmediatePropagation();quit() // before the game closes the menu
  }
  // The campaign owns unlocks, saves and rollback. Repaint from its actual
  // selection even on failure; a native select already displays the attempted value.
  menu.addEventListener('change',e=>{
    const el=e.target
    if(s.battle||tab!=='assist'||!el.matches('select[data-field-assist-owner],select[data-field-assist-slot]'))return
    const A=G.partyAssists,p=A.active(s),slot=el.dataset.fieldAssistSlot
    const edit=slot===undefined?{type:'assistConfig',id:el.value}:{type:'assistConfig',id:p.id,cards:A.build(s,p).slice()}
    if(slot!==undefined)edit.cards[Number(slot)]=el.value
    const result=trip.dispatch(edit)
    if(result.ok)refresh()
    render(result.ok?tr('Assist saved.','助战配置已保存。'):result.reason)
    menu.querySelector(slot===undefined?'[data-field-assist-owner]':'[data-field-assist-slot="'+slot+'"]')?.focus({preventScroll:true})
  })
  function command(button){
    const code=button?.dataset.do
    if(!code)return
    const [type,id,card]=code.split(' ')
    let edit=null,msg=''
    confirm=''
    if(type==='close')return quit()
    if(type==='portrait')return portrait(id,card)
    if(type==='tab')tab=id
    if(type==='page')page=id
    if(type==='slot'||type==='all')return filterGear(type==='slot'?id:'')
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
    if(type==='break'||type==='cancel'){
      if(type==='break')confirm=id
      const info=menu.querySelector('.gearInfo'),y=info.firstElementChild.scrollTop
      info.innerHTML=gearDetails()
      info.firstElementChild.scrollTop=y
      menu.querySelector('#feedback').textContent=''
      info.querySelector('[data-do^="'+(confirm?'cancel':'break')+'"]').focus({preventScroll:true})
      return
    }
    if(['extra','less'].includes(type))edit={type:'extraDeck',id,delta:type==='extra'?1:-1}
    if(['summonMore','summonLess'].includes(type))edit={type:'summonDeck',bossId:id,id:card,delta:type==='summonMore'?1:-1}
    if(type==='exchange')edit={type,bossId:id,id:card}
    if(type==='fillSummon')edit={type,bossId:id}
    if(['equip','unequip','upgrade','salvage','gray','bossUpgrade','upgradeSkill','sellGold','toggleSoul','potion','useItem'].includes(type))edit={type,id,slot:id,uid:id}
    if(edit){
      // Clearing out a long bag continues from the next row, not from the top.
      const shown=s.items.filter(g=>!filter||g.slot===filter),at=shown.findIndex(g=>g.uid===id)
      const result=trip.dispatch(edit)
      msg=result.ok?'已更新':result.reason
      if(result.ok){
        if(type==='salvage')chosen=(shown[at+1]||shown[at-1])?.uid
        refresh()
      }
    }
    render(msg,type==='tab'&&tab==='assist')
    if(type==='tab')showFresh()
  }
  const fresh=()=>s.items.findLast(g=>g.fresh&&s.equipment[g.slot]!==g.uid)
  // Gear is listed in the order found, so new finds are at the end.
  function showFresh(){
    if(tab!=='gear'||s.battle||chosen!==fresh()?.uid)return
    const list=menu.querySelector('.gearList')
    if(list)list.scrollTop=list.scrollHeight
  }
  function finishVisit(){
    forgetRows()
    editDeck.finishVisit()
    if(!seen.size)return
    // Clear the checkpoint copies too, but leave gear found after this visit alone.
    for(const items of [s.items,s.checkpoint?.items||[]])for(const g of items)if(seen.has(g.uid))delete g.fresh
    seen.clear()
  }
  // A native close event can arrive after B has already reopened the dialog, or not before
  // the page is left. Capturing runs ahead of the listener that writes the last save.
  const settle=()=>{if(!menu.open)finishVisit()}
  menu.addEventListener('close',settle)
  globalThis.addEventListener?.('pagehide',settle,true)
  return function open(name='gear'){
    if(name==='unsaved')return void(unsaved()&&quit())
    if(menu.open)return
    finishVisit()
    tab=name;page=name;filter='';confirm=''
    chosen=fresh()?.uid||s.equipment.weapon||s.items[0]?.uid
    menu.replaceChildren();render()
    menu.showModal()
    showFresh()
  }
}
