/* Confirmed V6.91 rules plus the V6.92 gray-card ruling.
 * Content values must be supplied by approved game data; this module has no
 * starter deck, card catalogue, enemy stats, damage formula or unlock schedule.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.EclipseCombat = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  // The card system has no Mana resource. Only active data is normalized;
  // callers must not run this over revision history.
  function stripMana(value) {
    if(Array.isArray(value))return value.map(stripMana);
    if(!value||typeof value!=='object')return value;
    return Object.fromEntries(Object.entries(value).filter(([key])=>!['mp','maxmp','mana','maxMana','mpCost','manaCost'].includes(key)).map(([key,v])=>[key,stripMana(v)]));
  }
  function withoutMana(input) {
    const result=JSON.parse(JSON.stringify(input));
    for(const key of ['cards','equipment'])if(result[key])result[key]=stripMana(result[key]);
    result.resourceRulesVersion='no-mana-v1';return result;
  }
  const RULE_VERSION = '6.92';
  const T=typeof module==='object'&&module.exports?require('./unit-targets.js'):globalThis.EclipseTargets;
  const WEAPONS = ['刀', '双匕首', '大剑', '锤', '长枪', '弓', '鞭', '特殊'];
  const RARITIES = ['C', 'R', 'SR', 'UR'];
  const ATB_THRESHOLD = 1000;
  const clone = value => JSON.parse(JSON.stringify(value));
  const reject = message => { throw new Error(message); };
  function integer(value, minimum, maximum, label) {
    if (!Number.isInteger(value) || value < minimum || value > maximum) reject(label);
    return value;
  }
  function finite(value, minimum, label) {
    if (!Number.isFinite(value) || value < minimum) reject(label);
    return value;
  }
  function definition(catalog, id) {
    return catalog[id] || reject('未定义卡牌：' + id);
  }
  function deckCopyLimit(card, mode = 'main') {
    return mode === 'main' ? (card?.id === 'katana_basic' ? 15 : card?.copyLimit || 3) : 3;
  }
  function validateDeck(deck, owned, catalog, options = {}) {
    const mode = options.mode || 'main';
    const max = mode === 'summon' ? 15 : mode === 'extra' ? 10 : Math.max(30, options.max || 30);
    const min = mode === 'summon' ? 15 : mode === 'extra' ? 0 : 20;
    const errors = [];
    if (!Array.isArray(deck)) return ['牌组必须为数组'];
    if (deck.length < min || deck.length > max) errors.push(`牌组张数须为${min}–${max}`);
    const names = {}, copies = {}, limits = {};
    for (const id of deck) {
      const card = catalog[id];
      if (!card) { errors.push('未定义卡牌：' + id); continue; }
      if (!card.name) errors.push('卡牌缺少同名判定名称：' + id);
      if (!RARITIES.includes(card.rarity)) errors.push('未定义稀有度：' + id);
      if (card.kind === 'gray' || card.kind === 'material' || card.kind === 'gold') errors.push('非战斗卡不能编入牌组：' + id);
      if (mode === 'extra' && card.kind !== 'boss') errors.push('额外牌组只能编入Boss卡：' + id);
      if (mode !== 'extra' && card.kind === 'boss') errors.push('Boss卡须编入额外牌组：' + id);
      if (mode === 'summon' && card.summonOwner !== options.owner) errors.push('不是该召唤兽的专属卡：' + id);
      if (mode === 'main' && card.summonOwner) errors.push('召唤兽专属卡不能编入普通牌组：' + id);
      copies[id] = (copies[id] || 0) + 1;
      names[card.name] = (names[card.name] || 0) + 1;
      limits[card.name] = Math.min(limits[card.name] ?? Infinity, deckCopyLimit(card, mode));
    }
    for (const [id, count] of Object.entries(copies)) if (count > (owned[id] || 0)) errors.push('持有副本不足：' + id);
    for (const [name, count] of Object.entries(names)) if (count > limits[name]) errors.push('同名卡跨稀有度合计最多' + limits[name] + '张：' + name);
    return [...new Set(errors)];
  }
  function validateGray(card) {
    if (card.kind !== 'gray' || ![1, 9].includes(card.maxLevel)) reject('灰卡等级上限只能为Lv.1或Lv.9');
    if (!Array.isArray(card.sources) || !card.sources.length) reject('灰卡必须有指定来源');
    if (card.sources.some(source => source.type === 'steal') && card.maxLevel !== 9) reject('偷盗来源灰卡上限必须为Lv.9');
  }
  function grantGray(profile, card, source) {
    validateGray(card);
    if (!card.sources.some(item => item.type === source.type && item.id === source.id)) reject('该来源不授予此灰卡');
    profile.gray ||= {};
    const previous = profile.gray[card.id] || 0;
    if (previous >= card.maxLevel) return { awarded: false, level: previous };
    profile.gray[card.id] = previous + 1;
    return { awarded: true, level: previous + 1 };
  }
  function equipGray(profile, ids, catalog, safe, inBattle) {
    if (!safe || inBattle) reject('仅在安全状态且非战斗中可更换灰卡');
    integer(profile.graySlots || 0, 0, 4, '灰卡槽数须为0–4');
    if (ids.length > (profile.graySlots || 0)) reject('灰卡槽位未解锁');
    const names = new Set();
    for (const id of ids) {
      const card = definition(catalog, id);
      validateGray(card);
      if (!profile.gray?.[id]) reject('尚未获得灰卡');
      if (names.has(card.name)) reject('同名灰卡不能重复装备');
      names.add(card.name);
    }
    profile.grayEquipped = [...ids];
  }
  function position(){reject('无棋盘战斗没有位置操作');}
  function validateEnemies(enemies) {
    const occupied = new Set(), ids = new Set();
    for (const enemy of enemies) {
      if (!enemy.id || ids.has(enemy.id)) reject('敌人实例ID必须唯一');
      ids.add(enemy.id);

      finite(enemy.speed, 0, '必须配置敌人速度');
      finite(enemy.atb, 0, '必须配置敌人初始行动值');
      finite(enemy.hp, 1, '必须配置敌人HP');
    }
  }
  function createBattle(input) {
    const errors = validateDeck(input.deck, input.owned, input.cards, { max: input.rules?.deckMax });
    if (errors.length) reject(errors.join('；'));
    validateEnemies(input.enemies);

    finite(input.player.hp, 1, '必须配置玩家当前HP');
    finite(input.player.maxhp, input.player.hp, '必须配置玩家最大HP');
    finite(input.player.speed, 0, '必须配置玩家速度');
    finite(input.player.atb, 0, '必须配置玩家初始行动值');
    const battle = {
      version: RULE_VERSION, roomId: input.roomId, cards: clone(input.cards),
      player: { ...clone(input.player), id: 'player', side: 'player', shield: input.player.shield || 0 },
      enemies: clone(input.enemies).map((enemy,order) => ({ ...enemy, order, side: 'enemy', shield: enemy.shield || 0 })),
      rules: { openingDraw: 5, turnDraw: 5, baseEnergy: 3, retain: 0, ...clone(input.rules || {}) },
      randomState: (input.seed ?? 1) >>> 0, nextInstance: 1, hand: [], draw: [], discard: [], excluded: [],
      energy: 0, turn: 0, phase: 'timeline', events: [], queue: [], turnEffects: [],
      previousCard: null, nextDiscount: null, activeSummon: null, result: null
    };
    delete battle.player.cells;for(const e of battle.enemies)delete e.cells;
    for (const key of ['openingDraw', 'turnDraw', 'baseEnergy']) integer(battle.rules[key], 0, Number.MAX_SAFE_INTEGER, '无效回合配置');
    battle.draw = shuffle(battle, input.deck.map(id => instantiate(battle, id)));
    return battle;
  }
  function emit(battle, type, detail = {}) { battle.events.push({ type, turn: battle.turn, ...clone(detail) }); }
  function random(battle) {
    battle.randomState = (Math.imul(battle.randomState, 1664525) + 1013904223) >>> 0;
    return battle.randomState / 4294967296;
  }
  function shuffle(battle, cards) {
    const result = [...cards];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random(battle) * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function instantiate(battle, id, extra = {}) {
    definition(battle.cards, id);
    return { ...clone(extra), id, uid: battle.nextInstance++ };
  }
  function copyCard(battle, source, destination = 'hand') {
    if (source.copied) reject('复制品不得再次复制');
    if (!['hand', 'draw', 'discard'].includes(destination)) reject('未定义复制去向');
    const card = instantiate(battle, source.id, { copied: true, temporary: true });
    battle[destination].push(card);
    return card;
  }
  function drawCards(battle, count) {
    integer(count, 0, Number.MAX_SAFE_INTEGER, '抽牌数必须为非负整数');
    for (let n = 0; n < count; n++) {
      if (!battle.draw.length) {
        if (!battle.discard.length) break;
        battle.draw = shuffle(battle, battle.discard);
        battle.discard = [];
        emit(battle, 'shuffle');
      }
      battle.hand.push(battle.draw.pop());
    }
    emit(battle, 'hand', { count: battle.hand.length });
  }
  function living(battle) { return battle.enemies.filter(enemy => enemy.hp > 0); }
  function activePlayer(battle) { return battle.activeSummon?.actor || battle.player; }
  function selectNextActor(battle) {
    if (battle.phase !== 'timeline') reject('玩家操作或结算期间不得推进时间轴');
    const actors = [activePlayer(battle), ...living(battle)];
    const priority = (a, b) => b.speed - a.speed || (a.side === 'player' ? -1 : b.side === 'player' ? 1 : a.order - b.order);
    let ready = actors.filter(actor => actor.atb >= ATB_THRESHOLD).sort(priority);
    if (!ready.length) {
      const waits = actors.filter(actor => actor.speed > 0).map(actor => (ATB_THRESHOLD - actor.atb) / actor.speed);
      if (!waits.length) reject('所有单位速度为0，缺少继续行动的明确效果');
      const delta = Math.min(...waits);
      for (const actor of actors) actor.atb += actor.speed * delta;
      // Tolerance corrects arithmetic only; stored ATB has no gameplay cap.
      for (const actor of actors) if (Math.abs(actor.atb - ATB_THRESHOLD) < 1e-8) actor.atb = ATB_THRESHOLD;
      ready = actors.filter(actor => actor.atb >= ATB_THRESHOLD).sort(priority);
    }
    const actor = ready[0];
    actor.atb -= ATB_THRESHOLD;
    emit(battle, 'actor', { actor: actor.id, atb: actor.atb });
    return actor;
  }
  function startPlayerTurn(battle, options = {}) {
    if (battle.result) reject('战斗已经结束');
    if (battle.hand.length && !options.allowRetained) reject('须先执行上一回合结束手牌处理');
    battle.turn++;
    battle.phase = 'player';
    battle.energy = battle.rules.baseEnergy;
    battle.previousCard = null;
    battle.nextDiscount = null;
    drawCards(battle, battle.turn === 1 ? battle.rules.openingDraw : battle.rules.turnDraw);
    emit(battle, 'turn-start', { energy: battle.energy });
  }
  function endPlayerTurn(battle, forced = false) {
    if (battle.phase !== 'player' && battle.phase !== 'resolving') reject('当前不是玩家回合');
    // Boss lock explicitly discards all cards, including gray-card retention.
    const keep = forced ? 0 : battle.rules.retain;
    if (keep !== 'all') {
      integer(keep, 0, Number.MAX_SAFE_INTEGER, '必须定义保留手牌数');
      if (battle.hand.length > keep) battle.discard.push(...battle.hand.splice(keep));
    }
    battle.energy = 0;
    battle.previousCard = null;
    battle.nextDiscount = null;
    battle.turnEffects = [];
    battle.phase = 'timeline';
    emit(battle, 'turn-end', { forced, retained: battle.hand.length });
  }
  function movePlayer(){reject('无棋盘战斗没有移动操作');}
  function canTarget(battle, enemy){return battle.enemies.includes(enemy)&&enemy.hp>0;}
  function targetsInCells(){reject('旧空间效果待重设');}
  function targets(battle,skill,selected){return T.choose(battle.enemies,skill,selected,()=>random(battle));}
  function cardTypes(battle, instance) {
    const card = definition(battle.cards, instance.id);
    return instance.weaponTypes || card.weaponTypes || [];
  }
  function cardCost(battle, instance) {
    const card = definition(battle.cards, instance.id);
    const defaultCost = card.rarity === 'C' && card.role === 'basic' ? 1 : undefined;
    const base = finite(card.cost ?? defaultCost, 0, '卡牌费用尚未配置');
    const floor = finite(card.minCost || 0, 0, '卡牌费用下限不能为负');
    const next=battle.nextDiscount;
    const discount = next && (next.token===instance.id ||
      (card.role === 'advanced' || next.anyRole) && cardTypes(battle, instance).some(type => next.types.includes(type))) ? 1 : 0;
    const reductions = [discount, ...(instance.reductions || [])];
    const reduction = card.stackReductions ? reductions.reduce((a, b) => a + b, 0) : Math.max(0, ...reductions);
    return Math.max(floor, base - reduction);
  }
  function payCard(battle, uid) {
    if (battle.phase !== 'player') reject('当前不能出牌');
    const index = battle.hand.findIndex(card => card.uid === uid);
    if (index < 0) reject('卡牌不在手中');
    const instance = battle.hand[index], card = definition(battle.cards, instance.id);
    const cost = cardCost(battle, instance);
    if (battle.energy < cost) reject('费用不足');
    battle.energy -= cost;
    battle.hand.splice(index, 1);
    battle.nextDiscount = card.rarity === 'C' && card.role === 'basic' ? { types: [...cardTypes(battle, instance)],anyRole:!!card.nextDiscountAny } : null;
    battle.previousCard = instance.id;
    battle.phase = 'resolving';
    emit(battle, 'card-paid', { id: card.id || instance.id, uid, cost });
    return instance;
  }
  function finishCard(battle, instance) {
    const card = definition(battle.cards, instance.id);
    (card.kind === 'boss' || card.excludeAfterUse ? battle.excluded : battle.discard).push(instance);
    if (battle.phase === 'resolving') battle.phase = 'player';
    emit(battle, 'card-finished', { id: instance.id, uid: instance.uid });
  }
  function damage(battle, target, event) {
    if (target.hp <= 0) reject('不能对已死亡单位结算普通伤害');
    finite(event.amount, 0, '伤害值必须由明确公式提供');
    if (!event.source || !event.skillId) reject('伤害事件必须包含来源单位及技能ID');
    const raw = event.amount * (target.mode === 'down' && target.side === 'enemy' ? 2 : 1);
    const shield = event.bypassShield ? 0 : Math.min(target.shield || 0, raw);
    target.shield = (target.shield || 0) - shield;
    let hpLoss = Math.min(target.hp, raw - shield);
    if (target.lockHp !== undefined) hpLoss = Math.min(hpLoss, Math.max(0, target.hp - target.lockHp));
    target.hp -= hpLoss;
    emit(battle, 'damage', { source: event.source, skillId: event.skillId, target: target.id, cell: event.cell, raw, shield, hp: hpLoss, critical: !!event.critical, weakness: !!event.weakness });
    return { hp: hpLoss, shield };
  }
  function beginBossLock(battle, boss, lock) {
    finite(lock.hp, 0, '锁血阈值尚未配置');
    if (lock.hp > boss.hp) reject('不能将已扣除生命回填至锁血阈值');
    boss.lockHp = lock.hp;
    boss.hp = lock.hp;
    boss.cast = clone(lock);
    endPlayerTurn(battle, true);
    // Neither the player nor the boss spends ATB for this special insertion.
    battle.phase = 'special';
    emit(battle, 'boss-special', { actor: boss.id, skillId: lock.skillId });
  }
  function finishBossSpecial(battle) {
    if (battle.phase !== 'special') reject('当前没有Boss特殊插队行动');
    emit(battle, 'boss-warning');
    startPlayerTurn(battle);
  }
  function interruptBossCast(battle, boss) {
    if (!boss.cast) return false;
    emit(battle, 'cast-consumed', { actor: boss.id, skillId: boss.cast.skillId });
    delete boss.cast;
    delete boss.lockHp;
    boss.atb = 0;
    return true;
  }
  function downBoss(battle, boss, actions) {
    integer(actions, 1, Number.MAX_SAFE_INTEGER, '倒地行动次数尚未配置');
    boss.mode = 'down';
    boss.armorBroken = true;
    boss.downRemaining = actions;
    interruptBossCast(battle, boss);
    emit(battle, 'boss-down', { actor: boss.id, actions });
  }
  function skipDownAction(battle, boss) {
    if (boss.mode !== 'down') return false;
    boss.downRemaining--;
    emit(battle, 'action-skipped', { actor: boss.id, remaining: boss.downRemaining });
    if (boss.downRemaining === 0) {
      boss.mode = 'normal';
      emit(battle, 'boss-rise', { actor: boss.id, armorBroken: true });
    }
    return true;
  }
  function summon(battle, config) {
    if (battle.phase !== 'player' || battle.activeSummon) reject('当前不能替换召唤兽');
    const errors = validateDeck(config.deck, config.owned, battle.cards, { mode: 'summon', owner: config.id });
    if (errors.length) reject(errors.join('；'));
    // These values are referenced but absent from current formal spec. Require
    // explicit approved configuration instead of guessing inheritance rules.
    finite(config.energy, 0, '召唤首轮能量规则尚未确认');
    integer(config.duration, 1, Number.MAX_SAFE_INTEGER, '召唤持续时间尚未确认');
    if (!['player-turn', 'summon-turn'].includes(config.durationClock)) reject('召唤持续时间的计时主体尚未确认');
    if (!config.returnPolicy) reject('召唤退场后的回合/能量继承规则尚未确认');
    const actor = { ...clone(config.actor), id: config.id, side: 'player' };
    delete actor.cells;
    finite(actor.hp, 1, '必须配置召唤兽HP');
    finite(actor.speed, 0, '必须配置召唤兽速度');
    finite(actor.atb, 0, '必须配置召唤兽初始行动值');
    battle.activeSummon = {
      actor, duration: config.duration, durationClock: config.durationClock,
      returnPolicy: clone(config.returnPolicy),
      frozen: { hand: battle.hand, draw: battle.draw, discard: battle.discard, excluded: battle.excluded,
        energy: battle.energy, nextDiscount: battle.nextDiscount, previousCard: battle.previousCard, turnEffects: battle.turnEffects }
    };
    battle.hand = []; battle.discard = []; battle.excluded = [];
    battle.draw = shuffle(battle, config.deck.map(id => instantiate(battle, id, { temporary: true })));
    battle.energy = config.energy;
    battle.nextDiscount = null; battle.previousCard = null; battle.turnEffects = [];
    drawCards(battle, 5);
    emit(battle, 'summon', { actor: config.id });
  }
  function leaveSummon(battle) {
    if (!battle.activeSummon) reject('当前没有召唤兽');
    const summonState = battle.activeSummon;
    Object.assign(battle, summonState.frozen);
    battle.activeSummon = null;
    emit(battle, 'summon-left', { actor: summonState.actor.id });
    return clone(summonState.returnPolicy);
  }
  function nextWave(battle, enemies) {
    if (living(battle).length || battle.queue.length) reject('上一波及强制结算尚未结束');
    validateEnemies(enemies);
    endPlayerTurn(battle);
    battle.enemies = clone(enemies).map((enemy,order) => {delete enemy.cells;return {...enemy,order,side:'enemy'};});
    startPlayerTurn(battle, { allowRetained: true });
    emit(battle, 'next-wave');
  }
  function settleResult(battle) {
    if (battle.queue.length) return null;
    if (activePlayer(battle).hp <= 0) {
      if (battle.activeSummon) { leaveSummon(battle); return null; }
      battle.result = 'defeat';
    } else if (!living(battle).length) battle.result = 'victory';
    if (battle.result) { battle.phase = 'finished'; emit(battle, battle.result); }
    return battle.result;
  }
  return { stripMana, withoutMana, RULE_VERSION, WEAPONS, RARITIES, ATB_THRESHOLD, deckCopyLimit, validateDeck, validateGray, grantGray, equipGray,
    position, validateEnemies, createBattle, instantiate, copyCard, drawCards, shuffle, emit,
    living, activePlayer, selectNextActor, startPlayerTurn, endPlayerTurn, movePlayer, canTarget,
    targetsInCells, targets, cardTypes, cardCost, payCard, finishCard, damage, beginBossLock,
    finishBossSpecial, interruptBossCast, downBoss, skipDownAction, summon, leaveSummon, nextWave, settleResult };
});
