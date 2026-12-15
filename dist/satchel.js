import {G,W,catalog,actual,equipment} from './rpg.js'
export const html=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const illustration=id=>'./art/'+(id.startsWith('secret_')?'secret_0_0':encodeURIComponent(id))+'.webp'
export function description(c){
  if(actual(c)==='katana_basic')return '造成 100% 攻击伤害。连击槽归零前接出的下一张刀卡减 1 费。连击中的初太刀依次施展五式，断连后从壹式起手。'
  if(actual(c)==='katana_zanshin')return '弃置另一张刀卡，回复 2 费并立即结束连击。通过检索或效果获得的残心无需弃牌。'
  if(actual(c)==='katana_combo')return '起手打两段，每段 55% 攻击伤害。连击中改为三段，每段 45%。若紧前一张为刀卡，额外抽 1 张。'
  if(actual(c)==='katana_leap')return '本回合使用过刀卡后可用。当前连击每命中一次减 1 费，造成 175% 攻击伤害。零费时从牌库检索一张残心。'
  if(actual(c)==='katana_swallow')return '对锁定的目标造成三段各 60% 的必中攻击。未锁定时随机选敌。本回合已伤害过该敌人时变为大燕返，追加 120% 全体伤害。'
  return c.desc||c.description||''
}
const schoolArt={link_style_oboro:'katana_swallow',link_style_lotus:'katana_lotus_crown',link_style_mirror:'katana_mirror_moon'}
export function face(c){
  const id=actual(c)
  return illustration(/^(katana_|arts_|tech_|weapon_)/.test(id)?'card_'+id:schoolArt[id]?'card_'+schoolArt[id]:
    /lord|nine_tail|fox/.test(id)?'lord_0':/secret|rose/.test(id)?'secret_0_0':/guard|ward/.test(id)?'gear_offhand':'gear_weapon')
}
const categories={weapon:'art/gear_weapon',offhand:'art/gear_offhand',head:'textures/study-a01-bow',armor:'textures/study-c01-bodice',boots:'textures/study-c04-boots',accessory:'textures/study-a03-bat'}
const qualities={common:'普通',uncommon:'精良',rare:'稀有',epic:'史诗'}
const names={atk:'攻击',def:'防御',hp:'生命',maxhp:'生命上限',crit:'暴击',dodge:'闪避',block:'格挡',luck:'幸运',card:'卡牌',summon:'召唤',handSize:'手牌',energyMax:'费用'}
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
const row=(id,c,n='',right='')=>'<div class="indexCard"><img src="'+face(c)+'" alt=""><div><strong>'+html(c.name)+'</strong> <small>'+html(n)+'</small><p>'+html(description(c))+'</p></div>'+right+'</div>'
const stats=g=>Object.entries(G.gearStats(g)).map(([k,n])=>stat(k,n)).join('　')

export function createSatchel(trip,refresh,train){
  const menu=document.getElementById('satchel')
  const s=trip.state
  let tab='gear',chosen,filter='',draft=[],confirm='',page='draw'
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
      const lock=s.safe?'':'在月门前厅或篝火处可强化'
      const extra=m?'<p>熟练度 · '+html(m.cardName)+'　'+m.xp+' / '+m.xpRequired+'</p><meter min="0" max="'+m.xpRequired+'" value="'+m.xp+'"></meter>':''
      info='<div class="iconPanel">'+gem(g.slot)+'</div><small>'+html(qualities[g.quality]||g.quality)+' · '+html(G.SLOT_NAMES[g.slot])+'　Lv. '+g.levelRequired+'</small><h3>'+title(g)+'</h3>'+
        '<p>'+stats(g)+'</p><p>'+html(g.setName||g.weaponType||'独立装备')+'</p>'+extra+
        (!on&&eq?'<p class="delta">对比 '+title(eq)+'　'+(diff||'属性相同')+'</p>':'')+
        '<div class="actRow">'+(on?action('unequip '+g.slot,'卸下'):action('equip '+g.uid,'穿戴','accent'))+
        (g.upgrade<5?action('upgrade '+g.uid,'强化　'+cost,'',lock):'<span>已强化至 +5</span>')+
        (!on?action('break '+g.uid,'分解','danger'):'')+'</div>'+
        (lock?'<p>'+lock+'</p>':'')+
        (confirm===g.uid?'<p class="bad">分解后获得 '+5*(g.tier+1)+' G 和 '+gift+' 份魂晶，无法撤销。</p>'+action('salvage '+g.uid,'确认分解','danger')+action('cancel','取消'):'')
    }
    return '<div class="dress"><section class="slots">'+slots+'</section><section class="rack"><div class="strip">'+action('all','全部装备 '+s.items.length+' / 200',!filter?'picked':'')+'</div><div class="gearList scroll">'+(list||'<p>尚未获得</p>')+'</div></section><section class="gearInfo">'+info+'</section></div>'
  }
  function deck(){
    const n=counts(draft),error=G.arsenal.legal(s,draft)
    const deckName=G.arsenal.preset(s)
    const unlocked=Object.fromEntries(Object.entries(catalog.arsenal.styles).filter(([,d])=>s.weaponTypesOwned.includes(d.weapon)).map(([k,d])=>[k,d.name]))
    const btn=action('practice','演武场','accent')+Object.entries({oboro:'朧月流',lotus:'红莲流',mirror:'镜华流',...unlocked}).map(([k,v])=>action('preset '+k,v,deckName===k?'picked':'')).join('')
    const cards=Object.entries(s.souls.red).filter(([k,n])=>n>0&&catalog.cards[k])
    cards.sort(([a],[b])=>Number(!n.has(a))-Number(!n.has(b)))
    const list=cards.map(([id,owns])=>{
      const c=G.definition(s,id),amt=n.get(id)||0
      return row(id,c,'费用 '+c.cost+'　持有 '+owns,'<div class="counter">'+action('minus '+id,'−','',''+(!amt?'尚未编入':''))+'<b>'+amt+'</b>'+action('plus '+id,'＋','',amt>=owns?'已达持有上限':'')+'</div>')
    }).join('')
    return '<div class="strip rule">'+btn+'<b>编组 '+draft.length+' / '+s.deckMax+'</b>'+action('reset','重置')+action('apply','应用牌组','accent',error)+'</div><p class="rule">'+html(error||'演武场可试用全部八类武器，不影响存档。选择流派可换装已解锁的牌组。')+'</p><div class="scroll codex">'+list+'</div>'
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
      return '<div class="strip">'+btn+'</div><div class="scroll locker"><h3>'+html(foe.name)+'　Lv. '+foe.level+'</h3>'+
        '<p>生命 '+foe.hp+' / '+foe.maxhp+'　攻击 '+foe.atk+'　防御 '+G.bossDefense(s)+'　速度 '+Math.round(G.enemySpeed(s,foe))+(m?'　失衡 '+meter(foe.imbalance)+' / '+meter(m):'')+'</p>'+
        (foe.lockCast?'<p>蓄力时生命暂时锁定，命中仍可累积失衡。使敌人倒地能打断蓄力。</p>':'')+
        '<p>下次行动　'+html(intent?.name)+'　'+html(intent?.description||'')+'</p>'+
        (tasks?'<h3>本轮挑战</h3>'+tasks:'')+
        '<h3>银绫　Lv. '+s.lv+'</h3><p>攻击 '+s.atk+'　防御 '+s.def+'　护盾 '+b.block+'　命中连击 '+b.comboHits+'</p>'+
        '<p>暴击 '+meter(s.crit*100)+'%　格挡 '+meter(s.block*100)+'%　闪避 '+meter(s.dodge*100)+'%</p>'+
        '<p>点击敌人或右上角头像锁定目标。出牌后有 2 秒接续连击，演出时可预选下一张牌，重复点选取消。连击结束时银绫退回原位。</p>'+
        '<p>每回合保留手牌并补足空位。牌库抽空时，仅将墓地的牌洗回。每回合最多使用一次回复药。</p><p>键鼠　上拖或 1–9 出牌　空格结束回合或跳过演出　Q 用药　A 自动战斗</p>'+
        '<p>触控　轻触查看详情，再次点击或向上滑动出牌。</p></div>'
    }
    const collection=counts((b[page]||[]).map(id=>actual(G.definition(s,id))))
    return '<div class="strip">'+btn+'</div><div class="scroll codex">'+([...collection].map(([id,n])=>row(id,G.definition(s,id),'× '+n)).join('')||'<p>这里没有卡牌。</p>')+'</div>'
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
    return '<div class="scroll locker"><h3>回廊记录</h3><p>Lv. '+s.lv+'　经验 '+s.xp+' / '+G.xpThreshold(s.lv+1)+'　自动保存于当前浏览器</p><p>新地块依原规则判定遭遇。地图可前往领主之间，入口与篝火可以休息。战败后读取最近一次休息时的进度。</p><h3>遭遇过的敌人</h3><div class="codex">'+Object.entries(s.bestiary).map(([id,b])=>'<div class="indexCard"><img src="'+illustration(id)+'" alt=""><b>'+html(catalog.monsters[id]?.name)+'</b><small>击败 '+b.kills+'</small></div>').join('')+'</div><ol>'+history+'</ol></div>'
  }
  function render(message=''){
    const list={gear:'装备',deck:'牌组',bag:'道具与契约',journal:'记录'}
    const y=menu.querySelector('.scroll')?.scrollTop||0
    const tabs=s.battle?'':Object.entries(list).map(([k,v])=>action('tab '+k,v,k===tab?'picked':'')).join('')
    menu.innerHTML='<div class="strip tabs"><span>'+(s.battle?'牌库':'银绫')+'</span>'+tabs+action('close','关闭 ×','exit')+'</div>'+
      (!s.battle?wallet():'')+(s.battle?reserve():tab==='deck'?deck():tab==='bag'?locker():tab==='journal'?journal():gear())+'<div role="status" id="feedback"></div>'
    menu.querySelector('#feedback').textContent=message
    const sc=menu.querySelector('.scroll')
    if(sc)sc.scrollTop=y
  }
  menu.onclick=e=>{
    const code=e.target.closest('button')?.dataset.do
    if(!code)return
    const [type,id,card]=code.split(' ')
    let edit=null,msg=''
    confirm=''
    if(type==='close')return menu.close()
    if(type==='practice'&&!s.battle){menu.close();train();return}
    if(type==='tab'){tab=id;draft=s.deck.slice()}
    if(type==='page')page=id
    if(type==='slot'){filter=id;chosen=s.equipment[id]||s.items.find(g=>g.slot===id)?.uid}
    if(type==='all'){filter='';chosen??=s.items[0]?.uid}
    if(type==='view')chosen=id
    if(type==='plus')draft.push(id)
    if(type==='minus'){const i=draft.indexOf(id);if(i>=0)draft.splice(i,1)}
    if(type==='apply')edit={type:'weaponDeck',kind:'apply',cards:draft}
    if(type==='preset')edit={type:'katanaPreset',key:id}
    if(type==='reset')draft=s.deck.slice()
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
        if(type==='preset'||type==='apply')draft=s.deck.slice()
        if(type==='salvage')chosen=s.items.find(g=>!filter||g.slot===filter)?.uid
        refresh()
      }
    }
    render(msg)
  }
  return function open(name='gear'){
    if(menu.open)return
    tab=name;page=name;draft=s.deck.slice();filter='';confirm=''
    chosen=s.equipment.weapon||s.items[0]?.uid
    menu.replaceChildren();render()
    menu.showModal()
  }
}
