// The Candle Altar's short hands-on briefing. The hand uses these category
// names; color identifies a school, not an offensive/defensive card type.
export const openingEnemy='encounter_early_flow_guard'
export const briefing=[
  ['Heat','先看热量','cards',
    'Some cards build heat; others vent it. Venting spends available heat without lowering the total. At the cap, most heat-builders lock. End your turn to cool off.',
    '有的牌升温，有的牌排热。排热花的是「可用」热量，总热量不会立刻下降。到上限就过热，多数升温牌不能再出；结束回合可以散热。'],
  ['Reading a card','看懂牌面','cards',
    'Attack deals damage; Heavy Attack has a heat requirement. Buffs help you, debuffs weaken the enemy. Counters answer a hit, finishers cap a chain, and Copy cards borrow another card’s move.',
    '「攻击」直接打伤害，「强攻」有热量门槛。「增益」帮自己，「减益」削弱敌人。「反击」等对方出手，「终结」用来收招，「复制牌」能借用别的招式。'],
  ['Weapon effects','认识你的武器','give',
    'Flowing Spring is a katana. Oboro and Red Lotus charge their Blade Gauge when a technique activates. Mirror Flower charges its gauge when your own strike takes enemy HP. When full, a playable venting card sharpens the blade. Inspect a card to see its cost and current effect; Deck → Rules explains each weapon.',
    '流泉是太刀。胧月和红莲在招式发动时积攒气刃；镜华则靠本体攻击扣除敌人生命来积攒；气刃满后，打出一张能用的排热牌就会开刃。展开手牌看费用和当前效果，想查武器细节就看「牌组 → 规则」。'],
  ['Your first turn','现在轮到你','guide',
    'Desktop: hover or focus a card to inspect it; click or press its number to play. Phone: tap to inspect, then tap again or swipe up. Play any legal cards and end your turn when ready.',
    '电脑上，悬停或用 Tab 聚焦看牌，点击或按数字出牌。手机上，轻点看牌，再点同一张或上滑出牌。现在由你决定怎么打，打完点「结束回合」。']
]
export const farewell=t=>({
  title:t('Candle Altar','烛火祭坛'),pose:'welcome',
  line:t('That covers the basics. The rest you’ll learn in battle.','基本操作就到这里。剩下的，你在实战里慢慢体会吧。')
})
