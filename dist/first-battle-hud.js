// Anchors live inside the real battle HUD, never inside the dialogue viewer.
export function battleLesson(hud,tr,G){
  const panel=document.createElement('aside')
  panel.id='battleLesson';panel.hidden=true
  panel.innerHTML='<div><strong></strong><p aria-live="polite"></p></div><div class="lessonActions"><button type="button" data-act="guideNext"></button><button type="button" data-act="guideSkip"></button></div>'
  hud.append(panel)
  const title=panel.querySelector('strong'),line=panel.querySelector('p'),next=panel.querySelector('[data-act=guideNext]'),skip=panel.querySelector('[data-act=guideSkip]')
  const marks=[]
  function clear(){while(marks.length)marks.pop().classList.remove('lessonTarget');panel.hidden=true;delete hud.dataset.lesson}
  function mark(el){if(el){el.classList.add('lessonTarget');marks.push(el)}}
  function paint(s){
    clear()
    const l=s?.openingLesson,b=s?.battle
    if(!b||l?.phase!=='guide')return
    const enemy=b.enemies.find(e=>e.hp>0&&!e.reflectionOf)
    if(!enemy)return
    panel.hidden=false;hud.dataset.lesson=panel.dataset.step=l.step;panel.dataset.played=b.cardsPlayed||0
    skip.textContent=tr('Skip guidance','跳过教学');next.hidden=l.step==='card'
    next.textContent=l.step==='hp'?tr('Try a card','开始出牌'):tr('Play freely','自由出牌')
    if(l.step==='hp'){
      mark(hud.querySelector('[data-hp="player"]'));mark(hud.querySelector('[data-hp="'+enemy.instanceId+'"]'))
      title.textContent=tr('Read the HP bars','看双方血量')
      line.textContent=tr('Left: your HP. Right: the enemy’s HP. Bring it to zero to win.','左边是你的血量，右边是敌人的血量。把敌人的血量打到零就赢了。')
    }else if(l.step==='card'){
      const c=G.definition(s,l.uid),m=c.move
      // The hand frames its own card: the frame, badge and spoken name follow the copy the player picks.
      mark(hud.querySelector('.heatGauge'))
      if(b.arm==='katana')mark(hud.querySelector('.bladeGauge'))
      if(b.arm==='daggers')for(const el of hud.querySelectorAll('.shadowGauges [role=meter]'))mark(el)
      title.textContent=tr('Play ','打出「')+c.name+tr('','」')
      const quote=G.combos.plan(s,c,b.hand.indexOf(l.uid)),cost=quote?.price
      const amount=cost?.amount?tr('This card: ','本牌')+(cost.mode==='vent'?tr('vent ','排热 '):cost.mode==='cool'?tr('cool ','降温 '):tr('heat +','升温 +'))+cost.amount+tr('%. ','%。'):''
      const charge=b.arm==='katana'&&m?.book,dual=b.arm==='daggers'&&G.combos.hasShadowGauges(b)
      const effect=({
        basic:tr('Strike one enemy. ','攻击一名敌人。'),pluck:tr('Strike the target with Red Lotus. ','用红莲牌攻击当前目标。'),
        step:tr('Gain a dodge; discard one and draw one. ','获得一层闪避，弃一张、抽一张。'),
        blaze:tr('Discard the rest of your hand for an area attack; then draw five. ','将其余手牌送墓攻击全体，再抽五张。')
      })[m?.book]||''
      const price=cost?.mode==='vent'?tr('Venting spends available heat, not total heat.','排热消耗可用热量，总热量不变。'):
        l.count===0?tr('Tap the marked card twice on a phone, or click it on desktop.','手机点亮牌后再点一次；电脑直接点击亮牌。'):
        charge?tr('Each school card adds 25 to the Blade Gauge. At full gauge, a legal venting card sharpens the blade.','每张太刀流派牌积攒25点气刃；满槽后，打出可用的排热牌就会开刃。'):
        dual?tr('Heat-building cards fill Sun; venting cards fill Moon.','升温牌积攒日影，排热牌积攒月影。'):
        tr('Read the card’s cost against your available heat.','看清费用，再对照当前可用热量。')
      const pick=l.discard?tr(' Discard ',' 选择「')+G.definition(s,l.discard).name+tr(' when asked.','」送墓。'):''
      line.textContent=amount+effect+price+pick
    }else{
      const live=l.step==='ward'&&enemy.violet>0
      mark(hud.querySelector(live?'[data-violet="'+enemy.instanceId+'"]':'[data-hp="'+enemy.instanceId+'"]'))
      title.textContent=live?tr('Purple ward: ','紫盾：')+enemy.violet:tr('Watch the enemy HP marks','留意敌人血条上的刻度')
      line.textContent=live?tr('Damage depletes this ward first. Break it to interrupt the charged attack and expose the enemy. Leave it up and the enemy strikes as you end the turn. Your next cards are up to you.','伤害先削紫盾。破盾会打断蓄力，让敌人虚弱。不破盾，结束回合时会挨一轮抢攻。接下来由你选牌。'):tr('Crossing a marked threshold can raise a purple ward. If it appears, we’ll point to the live shield. You can choose your own cards now.','打到血条刻度可能触发紫盾。出现时会指给你看，现在可以自己选牌了。')
    }
  }
  return {paint,clear}
}
