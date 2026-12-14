import {G,equipment,actual,isLord} from './rpg.js'
import {createSatchel,html,illustration,face,gains,meter} from './satchel.js'

const $=id=>document.getElementById(id)
const symbol=key=>'<svg aria-hidden="true"><use href="#'+key+'"/></svg>'
const button=(action,label,css='',reason='')=>'<button data-act="'+html(action)+'" class="'+css+'"'+
  (reason?' aria-disabled="true" title="'+html(reason)+'"':'')+'>'+label+'</button>'
const hintKey=(key,label)=>'<kbd>'+html(key)+'</kbd>'+html(label)
const bar=(amount,total,kind='')=>'<span class="hpTrack '+kind+'"><i style="width:'+Math.max(0,100*amount/Math.max(1,total))+'%"></i></span>'
const hp=(id,amount,total)=>'<span class="hp" data-hp="'+html(id)+'"><span><b>'+amount+'</b> / '+total+'</span>'+bar(amount,total)+'</span>'
const facePic=src=>'<span class="portrait"><img src="'+src+'" alt=""></span>'
const isKatana=(s,c)=>G.effectiveTypes(s,c).includes('刀')
const tag=(id,n)=>n?'<span class="tag">'+html(id)+' '+html(n)+'</span>':''
const stateNames={discount:'刀卡减费',counter:'一闪蓄力',mirror:'镜影',lotus:'莲印',attack_up:'攻击提升',bleed:'流血',poison:'中毒',evasion:'闪避',burn:'灼烧',stun:'眩晕',slow:'迟缓',weak:'虚弱',vulnerable:'易伤',shield:'护盾'}
const effects=unit=>(unit.states||[]).filter(st=>st.remaining>0).map(st=>tag(st.name||stateNames[st.id]||st.id,st.remaining)).join('')
const playerPic=facePic(illustration('study-e01-calm'))
const school=G.katana.schools,schools=school.labels
const textOf=(id,def,cost)=>({
  katana_basic:'攻击 100% · 下张刀卡 −1 费',
  katana_leap:'攻击 175% · 连击减费',
  katana_combo:cost===0?'三段 45% · 抽 1 张':'两段攻击 · 各 55%',
  katana_retreat:'攻击 40% · 检索归刃',
  katana_swallow:'三段 60% · 随机必中',
  katana_zanshin:'弃置刀卡 · 回复 2 费'
}[id]||String(def.desc||def.description||def.tier||'').split(/[。；]/)[0])
export function createPlay({trip,duel,camera,release,reset,hint,preferences,sound,translate}){
  const s=trip.state,field=$('journey'),hud=$('battle'),message=$('combatMessage'),hand=$('hand')
  if(matchMedia('(any-pointer:coarse)').matches)$('tipLine').textContent='轻触看牌 · 再点一下或上滑出牌'
  let auto=false,speed=1,discard=-1,autoTimer,infoTimer,noticeTimer,selection=-1
  const open=createSatchel(trip,fieldUI)
  function fieldUI(){
    if(!trip.active)return
    const prompt=trip.prompt(),r=trip.current(),lord=isLord(r)
    const next=G.xpThreshold(s.lv+1),start=G.xpThreshold(s.lv)
    const n=trip.record().position
    const first=!s.bestiary.mob_0_0&&s.node===0
    const dest=trip.tower?'钟塔回廊 · 沿金边台阶上下楼':first?'前往烛火祭坛':lord?trip.bossReason():''
    const gear=equipment(s,'weapon')
    field.innerHTML=button('gear',playerPic+'<span class="walkBars"><span class="row"><strong>银绫</strong><em>Lv. '+s.lv+'</em></span>'+
      hp('walk',s.hp,s.maxhp)+bar(s.xp-start,next-start,'xp')+'</span>','file')+
      '<div class="fieldMenu">'+button('gear',hintKey('B',translate('Equipment','装备')))+button('deck',hintKey('J',translate('Deck','牌组')))+'<span>'+s.gold+' G</span></div>'+
      '<div class="guide">'+html(trip.error||dest||'')+'</div>'+
      (prompt?button('interact',hintKey('E',prompt)+(lord?' <em>Lv. '+(G.ZONE_LEVELS[0]+(r.type==='主Boss'?6:9))+'</em>':''),'prompt'+(lord?' boss':'')):'')
    field.title=gear?gear.name+' · '+(trip.tower?'望月钟塔':r.name.split(' · ').at(-1)+' '+n):''
  }
  function walk(player,yaw){
    const change=trip.enter(player,yaw)
    if(!change)return
    if(!change.ok)hint(change.reason)
    if(change.items?.length)hint('获得 '+change.items.map(g=>g.name).join(' · '))
    if(s.battle||trip.receipt||s.gameOver)return begin()
    fieldUI()
  }
  function interact(){
    const res=trip.interact()
    if(!res.ok)return hint(res.reason)
    if(s.battle)return begin()
    if(res.rest)hint('已休息 · 生命恢复，记录了归返地点')
    else{
      const list=gains(res.loot||{})
      if(list.length)hint('获得 '+list.join('　'))
      else hint(res.event?.text?.slice(0,64)||'调查完成')
    }
    fieldUI()
  }
  function fieldAction(name){
    if(duel.active)return
    release()
    if(name==='gear'||name==='deck')open(name)
    if(name==='interact')interact()
  }
  field.onclick=e=>fieldAction(e.target.closest('[data-act]')?.dataset.act)
  function voice(){
    const b=$('arenaTools').querySelector('[data-act="sound"]')
    if(!b)return
    const on=$('sound').getAttribute('aria-pressed')==='true'
    b.setAttribute('aria-label','声音 (O)')
    b.setAttribute('aria-pressed',String(on))
    b.innerHTML=symbol(on?'audio-on':'audio-off')
  }
  function status(){
    const b=s.battle
    if(!b)return
    const intent=G.intent(s)
    const party=G.actorHP(s),total=G.actorMax(s)
    const state=G.katana.stanceText(s),style=G.arsenal.preset(s),queue=school.queue(b)
    const tokens=queue.length||style==='mirror'?'<div class="schoolTokens">镜影　'+[0,1,2].map(i=>'<i>'+html(queue[i]||'·')+'</i>').join('')+'</div>':
      style==='lotus'||school.total(b)?'<div class="schoolTokens">全场莲印　'+school.total(b)+'</div>':''
    $('duelist').innerHTML=playerPic+'<div><div class="row"><strong>'+html(b.summon?.name||'银绫')+'</strong><em>Lv. '+s.lv+'</em>'+tag('护盾',b.block)+'</div>'+
      hp('player',party,total)+'<div class="metas">'+html(state?'一闪蓄力':schools[style]||'自选牌组')+'　'+tag('连击',b.comboHits)+(b.turnKatanaDiscount?tag('本回合减费',b.turnKatanaDiscount):b.nextDiscount?'<span class="tag">下张刀卡 −1</span>':'')+effects(b)+'</div>'+tokens+'</div>'
    $('turn').innerHTML='<span>TURN</span><b>'+('0'+b.turn).slice(-2)+'</b>'+(b.waves?.length?'<em>第 '+b.wave+' 波</em>':'')
    $('adversaries').innerHTML=b.enemies.map((u,i)=>{
      if(u.hp<=0)return ''
      const selected=i===b.enemyIndex
      const phase=u.lockCast?'蓄力':({burst:'爆发',down:'倒地'})[u.bossMode]
      const gauge=tag('怒气',meter(u.rage))+(u.lockCast?.lock?'<span class="tag">锁血</span>':'')+(selected?tag('打断所需命中',intent?.interruptLeft):'')
      const tags=tag('护盾',u.enemyBlock)+tag('莲印',school.marks(u))+effects(u)+tag('失衡',u.imbalance?meter(u.imbalance)+'/'+meter(G.imbalanceLimit(s,u)):0)+gauge
      return button('target '+i,'<div><div class="row"><em>Lv. '+u.level+'</em><strong>'+html(u.name)+'</strong></div>'+
        hp(u.instanceId,u.hp,u.maxhp)+'<div class="metas">'+(selected?'<span class="intent">◇ '+html(phase?phase+' · ':'')+html(intent?.name||'行动')+'</span>':'')+tags+'</div></div>'+
        facePic(illustration(u.monsterId)),(selected?'marked ':'')+'enemy')
    }).join('')
    const gauges=G.actionGauges(s)
    $('order').innerHTML=gauges.map(u=>'<div><span>'+html(u.name)+'</span>'+bar(u.atb,1000,'atb')+'</div>').join('')
    $('order').hidden=gauges.length<3
    $('arenaTools').innerHTML=button('speed','× '+speed)+button('auto',auto?'停止托管':'自动',auto?'on':'')+
      button('view',duel.shoulder?'主观':'全景','angleSwitch')+button('sound','','voice')+
      button('settings',symbol('config'),'voice')
    voice()
    $('arenaTools').querySelector('.angleSwitch').title='切换战斗视角 (V)'
    $('arenaTools').querySelector('[data-act="settings"]').setAttribute('aria-label','设置 (Esc)')
    const energy=b.energy
    $('resources').innerHTML='<div class="aether"><b>'+energy+'</b><em> / '+s.energyMax+'</em></div><div><span class="caption">行动费用</span><div class="orbs">'+
      Array.from({length:Math.max(s.energyMax,energy)},(_,i)=>'<i class="'+(i<energy?'lit':'')+'"></i>').join('')+'</div></div>'
    const potionWhy=b.potionUsed?'本回合已用药':energy<1?'需要 1 费':s.potions<=0?'没有回复药':s.hp>=s.maxhp?'生命已满':''
    $('remedies').innerHTML=button('potion','回复药 <b>× '+s.potions+'</b><em>1 费</em>','',potionWhy)+
      button('draw','牌堆 '+b.draw.length+' / '+b.discard.length)+button('details','战况')+
      ['charm','steal'].filter(id=>!G.skillReason(s,id)?.includes('解锁')).map(id=>button(id,id==='charm'?'魅惑':'偷盗','',G.skillReason(s,id))).join('')+
      [...new Set(s.extraDeck)].map(id=>button('bossCard '+id,html(G.definition(s,id)?.name),'',G.extraReason(s,id))).join('')+
      (b.summon?button('dismissSummon','解除召唤','',G.dismissReason(s)):'')
    $('turnEnd').innerHTML='<span>结束回合</span><small>END TURN</small>'
    $('turnEnd').classList.toggle('needed',!b.hand.some((_,i)=>!G.cardReason(s,i)))
    drawHand()
  }
  function drawHand(){
    const b=s.battle
    if(!b)return
    const n=b.hand.length
    hand.style.setProperty('--cards',Math.max(n,1))
    hand.innerHTML=b.hand.map((id,index)=>{
      const c=G.definition(s,id),origin=actual(c),cost=G.cardCost(s,id),valid=discard<0||index!==discard&&isKatana(s,c)
      const why=discard<0?G.cardReason(s,index):valid?'':'请弃置另一张刀卡'
      const delta=cost<c.cost?'cut':''
      const flavor=textOf(origin,c,cost)
      const offset=index-(n-1)/2
      const label=(index+1)+' · '+c.name+'　'+cost+' 费　'+c.desc+(why?'　'+why:'')
      const controls='aria-label="'+html(label)+'" aria-disabled="'+!!why+'" data-i="'+index+'"'
      return '<button '+controls+' class="card '+(why?'locked ':'')+(index===discard?'offered ':'')+(cost===0?'free ':'')+'" style="--tilt:'+offset*Math.min(3.31,16/n)+'deg;--dip:'+Math.min(26,offset*offset*3.22)+'px;--art:url('+face(c)+')">'+
        '<span class="painting"></span><span class="frame"></span><span class="cost '+delta+'"><b>'+cost+'</b></span>'+
        '<em>'+(index<9?index+1:'')+'</em><span class="cardType">'+html(c.tier||c.rarity||'刀')+'</span>'+
        '<span class="cardLabel"><b>'+html(c.name)+'</b><small>'+html(flavor)+'</small></span></button>'
    }).join('')
    $('discard').hidden=discard<0
  }
  function explain(i){
    const b=s.battle,id=b?.hand[i],box=$('explain')
    if(!id||duel.locked||discard>=0)return
    const c=G.definition(s,id),reason=G.cardReason(s,i),preview=actual(c)==='katana_basic'?duel.nextForm:school.preview(b,c)
    box.innerHTML='<strong>'+html(c.name)+'</strong><span>'+html(c.school||'')+'　'+G.cardCost(s,id)+' 费</span><p>'+html(c.desc||c.description)+'</p>'+
      (preview?'<p class="predicted">'+html(preview)+'</p>':'')+(reason?'<em>'+html(reason)+'</em>':'')
    box.hidden=false
    clearTimeout(infoTimer)
    infoTimer=setTimeout(()=>box.hidden=true,5200)
  }
  hand.onpointermove=e=>{if(e.pointerType!=='touch'&&(e.movementX||e.movementY))explain(+e.target.closest('[data-i]')?.dataset.i)}
  hand.onfocusin=e=>{if(e.target.matches(':focus-visible'))explain(+e.target.dataset.i)}
  hand.onpointerleave=()=>{if(selection<0)$('explain').hidden=true}
  function notice(text){
    message.textContent=text
    message.hidden=!text
    clearTimeout(noticeTimer)
    if(text)noticeTimer=setTimeout(()=>message.hidden=true,2380)
  }
  function act(action){
    if(!s.battle||duel.locked)return
    const events=trip.dispatch(action)
    if(!events.ok){notice(events.reason);if(auto)toggleAuto(false);return}
    selection=discard=-1
    $('discard').hidden=$('explain').hidden=message.hidden=true
    if(action.type==='selectEnemy'){status();return}
    hud.classList.add('busy')
    duel.run(events.events,action)
  }
  function use(i){
    const b=s.battle,id=b?.hand[i]
    if(duel.locked||!id)return
    if(discard>=0){
      if(discard===i){discard=-1;drawHand();return}
      return act({type:'play',index:discard,discardIndex:i})
    }
    const why=G.cardReason(s,i)
    if(why){explain(i);return}
    const c=G.definition(s,id)
    if(c.effect==='katana_zanshin'&&!['effect','search'].includes(b.cardAcquisition[id])){
      discard=i;selection=-1;$('explain').hidden=true;drawHand();return
    }
    act({type:'play',index:i})
  }
  function beat(c){
    hud.classList.toggle('entering',c.kind==='veil')
    hud.classList.toggle('portraitCut',c.kind==='portrait')
    hud.classList.toggle('closing',c.kind==='end')
    const contract=c.id==='boss_lord_0'
    const name=contract?(c.kind==='portrait'?'九尾妖姬·绯月':'绯月'):c.name
    const tagline=c.label||(contract?'契 约':{warning:'血 限 · 蓄 力',break:'BREAK',enemy:'ENEMY',portrait:'奥 义',intro:isLord(trip.current())?'LORD • 领 主':'ENCOUNTER',turn:'NEXT TURN',strike:c.automatic?'LINK':'银 绫'}[c.kind])
    $('skill').innerHTML=name?'<em>'+html(tagline)+'</em><b>'+html(name)+'</b>':''
    $('skill').className=c.kind+(c.form===5?' sheathing':'')
    if(c.kind==='intro'||c.kind==='veil')hud.classList.add('busy')
  }
  function boost(key,id,n,used,color){
    const ally=key==='player',el=document.createElement('span')
    el.className='boon'
    el.dataset.buff=id
    el.style.setProperty('--hue','#'+color.toString(16).padStart(6,'0'))
    const trigger={mirror:'镜影重放',lotus:'莲印引爆',shield:'护盾抵挡',discount:'减费生效',counter:'一闪反击',attack_up:'攻击强化',evasion:'闪避生效',bleed:'流血触发'}
    const name=(used&&trigger[id])||stateNames[id]||id
    const num=id==='mirror'&&used?' · '+n:['shield','lotus','mirror','discount'].includes(id)?' '+(used?'':'+')+n:''
    el.textContent=name+num
    const side=ally?'ally':'other'
    let stack=$('numbers').querySelector('.boons.'+side)
    if(!stack){
      stack=document.createElement('div')
      stack.className='boons '+side
      $('numbers').append(stack)
    }
    for(const prev of [...stack.children])if(prev.dataset.buff===id)prev.remove()
    if(stack.childElementCount>=3)stack.firstChild.remove()
    stack.append(el)
    setTimeout(()=>el.remove(),1260)
  }
  let tick=0
  function hit(h,p,pov){
    const el=document.createElement('span'),v=p.clone().project(camera)
    el.className='float'+(h.target==='player'?' wound':'')+(h.critical?' crit':'')+(h.type==='heal'?' heal':'')
    el.style.left=Math.max(9,Math.min(91,(v.x+1)*50+((tick++)%3-1)*3.61))+'%'
    el.style.top=Math.max(24,Math.min(74,(1-v.y)*50-3.4))+'%'
    const heal=h.type==='heal',d=Number(h.hp??h.amount??h.final??h.value??0)
    const missed=['miss','dodge','evade'].includes(h.type)
    if(pov&&h.target==='player'){
      el.style.left=(50+((tick%3)-1)*6)+'%'
      el.style.top='61%'
      if(!heal&&!missed&&d){
        const edge=document.createElement('i')
        edge.className='bruise'
        $('numbers').append(edge)
        setTimeout(()=>edge.remove(),510)
      }
    }
    if(h.quiet&&!d&&!h.shield)return
    const capped=!d&&h.postDefense>h.final
    if(capped)el.classList.add('sealed')
    const details=capped?'':h.shield?'格挡 '+h.shield:h.critical?'会心':h.weakness?'弱点':''
    el.innerHTML=(details?'<em>'+html(details)+'</em>':'')+(heal?'+':'')+(missed?'闪避':capped?'锁血':h.shield&&!d?'':d)
    $('numbers').append(el)
    setTimeout(()=>el.remove(),1370)
    const node=Array.from(hud.querySelectorAll('[data-hp]')).find(n=>n.dataset.hp===h.target)
    if(node){
      const b=node.querySelector('b'),max=Number(b.parentNode.textContent.split('/')[1])
      b.textContent=Math.min(max,Math.max(0,Number(b.textContent)+(heal?d:-d)))
      node.querySelector('i').style.width=100*Number(b.textContent)/max+'%'
    }
  }
  function result(){
    const r=trip.receipt
    if(!r)return
    const won=r.outcome==='win',loot=gains(r),jump=r.levelAfter>r.levelBefore
    $('resolution').innerHTML='<small>'+html(r.monster||'月下回廊')+'　·　第 '+html(r.turns||1)+' 回合</small><h2>'+ (won?'胜利':'战败')+
      '</h2><div class="line"></div><p>'+(won?'造成伤害 '+r.damageDealt+'　承受伤害 '+r.damageTaken:'银绫的生命耗尽了。')+'</p>'+
      (won?'<div class="prizes" tabindex="0" aria-label="战利品">'+loot.map(v=>'<span>'+v+'</span>').join('')+'</div>'+
        (jump?'<p>升至 Lv. '+s.lv+'　攻击 '+s.atk+' · 防御 '+s.def+'</p>':'')+
        (r.items?.some(g=>g.name==='流泉')?'<p>已装备「流泉」　熟练度可解锁「流水」</p>':'')+
        (r.masteryReward?'<p>武器熟练度　'+html(r.masteryReward.xp||r.masteryReward.amount||r.masteryReward.gained||'已提升')+'</p>':''):
        '<p>返回最近一次休息的存档。此后取得的物品和经验会一并回退。</p>')+
      button('continue',won?'继续探索':'读取存档','primary')
    hud.classList.add('resolved')
    $('resolution').hidden=false
    $('resolution').querySelector('button').focus({preventScroll:true})
  }
  function complete(){
    hud.classList.remove('busy','portraitCut','closing','entering')
    $('skill').innerHTML=''
    if(trip.receipt){auto=false;clearTimeout(autoTimer);result();return}
    if(!s.battle)return
    status()
    if(auto)nextAuto()
  }
  function nextAuto(){
    clearTimeout(autoTimer)
    autoTimer=setTimeout(()=>{
      if(!auto||!duel.active||!s.battle||duel.locked)return
      if(document.querySelector('dialog[open]')||document.hidden){nextAuto();return}
      act({type:'auto'})
    },640)
  }
  function toggleAuto(on){
    auto=on
    clearTimeout(autoTimer)
    const btn=$('arenaTools').querySelector('[data-act=auto]')
    if(btn){btn.textContent=on?'停止托管':'自动';btn.classList.toggle('on',on)}
    if(on)nextAuto()
  }
  function begin(){
    if(duel.active)return
    release()
    selection=discard=-1
    hud.className=''
    $('resolution').hidden=$('explain').hidden=$('discard').hidden=message.hidden=true
    document.body.classList.remove('quiet','faded')
    document.body.classList.add('fighting')
    hud.hidden=false
    if(s.battle)status()
    duel.begin({beat,hit,boost,complete})
  }
  function end(){
    toggleAuto(false);duel.close()
    hud.hidden=true;document.body.classList.remove('fighting')
    $('numbers').replaceChildren()
  }
  function depart(){
    if(!trip.receipt||duel.locked)return
    const saved=trip.leave()
    end();reset(saved);fieldUI()
  }
  function command(code){
    if(!code)return
    const [type,value]=code.split(' ')
    if(type==='settings')return preferences()
    if(type==='sound')return sound().then(voice)
    if(type==='skip')return duel.skip()
    if(type==='view'){
      duel.switchView()
      $('arenaTools').querySelector('.angleSwitch').textContent=duel.shoulder?'主观':'全景'
      return
    }
    if(type==='speed'){speed=speed===1?2:speed===2?3:1;$('arenaTools').querySelector('button').textContent='× '+speed;return}
    if(type==='auto')return toggleAuto(!auto)
    if(duel.locked)return
    if(type==='continue')return depart()
    if(type==='cancel'){discard=selection=-1;drawHand();$('explain').hidden=true;return}
    if(!s.battle)return
    if(type==='target')return act({type:'selectEnemy',index:+value})
    if(type==='draw'||type==='details'){toggleAuto(false);return open(type)}
    if(type==='potion'&&s.hp>=s.maxhp)return notice('生命已满')
    act({type,id:value})
  }
  let drag=null
  hand.onpointerdown=e=>{
    const card=e.target.closest('[data-i]')
    if(!card||duel.locked)return
    drag={index:+card.dataset.i,y:e.clientY}
    if(e.pointerType==='touch')card.setPointerCapture(e.pointerId)
  }
  hand.onpointerup=e=>{
    if(!drag||e.pointerType!=='touch')return
    const i=drag.index,swipe=drag.y-e.clientY>29
    drag=null
    if(swipe||selection===i||discard>=0){selection=-1;use(i)}
    else{
      selection=i
      hand.querySelectorAll('.card').forEach((b,j)=>b.classList.toggle('peek',i===j))
      explain(i)
    }
  }
  hand.onpointercancel=()=>{drag=null}
  hud.onclick=e=>{
    const card=e.target.closest('[data-i]')
    if(card){
      if(e.pointerType!=='touch')use(+card.dataset.i)
      return
    }
    const button=e.target.closest('[data-act]')
    if(button)return command(button.dataset.act)
    if(!duel.locked&&selection>=0)command('cancel')
    const target=duel.pick(e.clientX/innerWidth,e.clientY/innerHeight)
    if(target>=0)command('target '+target)
  }
  function key(e){
    const k=e.code
    if(!duel.active){
      if(e.repeat)return false
      const name={KeyB:'gear',KeyJ:'deck',KeyE:'interact'}[k]
      if(name)fieldAction(name)
      return !!name
    }
    if(e.repeat)return true
    if(k==='Escape'){if(discard>=0||selection>=0)command('cancel');else preferences()}
    else if(k==='Space'||k==='Enter'){
      if(duel.locked)duel.skip()
      else if(trip.receipt)depart()
      else if(k==='Space')command('endTurn')
      else if(e.target.tagName==='BUTTON')return false
    }else if(/^Digit[1-9]$/.test(k))use(+k.at(-1)-1)
    else if(k==='Tab'&&s.battle?.enemies.filter(e=>e.hp>0).length>1&&!e.shiftKey){
      const b=s.battle
      for(let i=1;i<=b.enemies.length;i++){
        const n=(b.enemyIndex+i)%b.enemies.length
        if(b.enemies[n].hp>0){command('target '+n);break}
      }
    }else if(k==='KeyQ')command('potion')
    else if(k==='KeyV'&&!trip.receipt)command('view')
    else if(k==='KeyO')command('sound')
    else if(k==='KeyA')command('auto')
    else if(k==='KeyD')command('draw')
    else if(k==='KeyK'||k==='Tab')return false
    return true
  }
  return {end,begin,fieldUI,walk,key,get speed(){return speed}}
}
