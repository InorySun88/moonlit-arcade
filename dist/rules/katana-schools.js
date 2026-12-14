(function(root, factory) {
 if (typeof module === 'object' && module.exports) module.exports = factory;
 else root.installKatanaSchools = factory;
})(globalThis, function(G, Rules) {
'use strict';
// Lotus marks belong to an enemy instance. The echo queue belongs to the
// current battle. Both persist across turns and survive a mid-battle save.
const MARK_CAP = 5, ECHO_CAP = 3;
const echoes = {
 '锋': {mode:'single', power:1.15, label:'单体115%'},
 '潮': {mode:'all', power:.75, label:'全体75%'},
 '壁': {mode:'self', power:.95, label:'护盾95%'}
};
const labels = {oboro:'朧月流', lotus:'红莲流', mirror:'镜华流'};
const queue = b => b?.mirrorEchoes || [];
const living = b => b.enemies.filter(e => e.hp > 0);
const marks = e => e?.hp > 0 ? Math.min(MARK_CAP,Math.max(0,e.lotusMarks || 0)) : 0;
const total = b => living(b).reduce((n,e) => n + marks(e), 0);
function mark(e, change) {
 if (e.hp <= 0) return;
 e.lotusMarks = Math.max(0,Math.min(MARK_CAP,marks(e) + change));
}
function preset(s) {
 return G.arsenal.preset(s);
}
// Only presets arrange the opening hand. Exchange existing copies without drawing or rolling again.
function ensureOpener(s) {
 const key=preset(s),b=s.battle;
 if(!key||!b.hand.length)return;
 const {styles,bases}=G.arsenal.data(),base=bases[styles[key]?.family||'katana'];
 const basic=id=>G.definition(s,id).origin===base;
 function ensure(wanted,keep){
  if(b.hand.some(wanted))return;
  const i=b.draw.findLastIndex(wanted);
  if(i<0)return;
  const spare=id=>!keep(id)||b.hand.filter(keep).length>1;
  let j=b.hand.findIndex(id=>spare(id)&&reason(b,G.definition(s,id),true));
  if(j<0)j=b.hand.findLastIndex(spare);
  if(j<0)return;
  [b.hand[j],b.draw[i]]=[b.draw[i],b.hand[j]];
  b.cardAcquisition[b.hand[j]]='draw';
  b.cardAcquisition[b.draw[i]]='deck';
 }
 const setup=id=>{
  const d=G.definition(s,id);
  return key==='mirror'?!!(d.store||d.fallback):key==='lotus'&&!!(d.marks||d.effect==='katana_lotus_graft');
 };
 ensure(basic,setup);
 if(key==='lotus'||key==='mirror')ensure(setup,basic);
}
function equip(s, key) {
 const fail = reason => ({ok:false,reason});
 if (s.battle || s.gameOver || G.world?.tutorial(s)) return fail('战斗或教学中无法更换牌组。');
 const c = G.getContent(), restore = key === 'restore';
 const options=G.arsenal.allDecks();
 const list = restore ? s.katanaSavedDeck : Object.hasOwn(options,key) && options[key];
 if (!Array.isArray(list) || list.some(id => typeof id !== 'string' ||
     !Object.hasOwn(c.cards,id) || c.cards[id].designStatus || c.cards[id].kind !== 'combat'))
   return fail('这套牌组暂时不可用。');
 const error = G.arsenal.legal(s,list);
 if (error) return fail(error);
 // Keep the last custom deck across successive trial presets. Switching back
 // to it does not modify copies, gear, upgrades or the saved checkpoint.
 if (!preset(s)) s.katanaSavedDeck = [...s.deck];
 else if (restore) delete s.katanaSavedDeck;
 s.deck = [...list];
 G.log(s,(restore?'已还原自选牌组':'已换装'+(labels[key]||c.arsenal.styles[key].name))+' · '+list.length+'张');
 return {ok:true};
}
function eligible(d,e) {return e?.hp > 0 && (!d?.needMarks || marks(e) >= d.needMarks);}
function reason(b,d,anyTarget=false) {
 if (d.needMarks && !(anyTarget ? b.enemies.some(e=>eligible(d,e)) : eligible(d,b.enemies[b.enemyIndex])))
  return '请选择至少有'+d.needMarks+'枚莲印的敌人';
 if (d.needTotal && total(b)<d.needTotal) return '敌方至少需要'+d.needTotal+'枚莲印';
 if (d.oncePerTurn && b.mirrorTurnUsed === b.turn) return '本回合已用过回澜';
 if (d.needEchoes && queue(b).length < d.needEchoes) return '至少需要'+d.needEchoes+'道镜影';
 return '';
}
function targetMode(b,d) {
 const q=queue(b), oldest=q[0], last=q.at(-1);
 // A replay of a shield or a wave never demands a dummy enemy tap.
 if (d.effect==='katana_mirror_shard') return echoes[last]?.mode || 'single';
 if (d.effect==='katana_mirror_moon') return echoes[oldest]?.mode || 'single';
 if (d.effect==='katana_mirror_dawn') return q.includes('锋')?'single':'all';
 if (d.store && q.length===ECHO_CAP) {
  if (oldest==='锋') return 'single';
  if (oldest==='潮' && d.targetSide==='self') return 'all';
 }
 return d.targetSide==='self'?'self':d.targetMode;
}
function percent(n){return Math.round(n*100)+'%';}
function power(b,d,e) {
 switch (d.effect) {
  case 'katana_lotus_veil':return d.baseShield+d.perMark*Math.min(total(b),d.markLimit);
  case 'katana_lotus_pluck':return d.mult+d.perMark*marks(e);
  case 'katana_lotus_blaze':return d.mult+d.perMark*Math.min(total(b),d.markLimit);
  case 'katana_mirror_dawn':return new Set(queue(b)).size===3?d.completeMult:d.mult;
  default:return d.mult;
 }
}
function preview(b,d) {
 const selected=b.enemies[b.enemyIndex], n=marks(selected), sum=total(b), q=queue(b);
 if (d.schoolId==='lotus') {
  const summary='目标 '+n+'/5 枚 · 全场 '+sum+' 枚';
  switch (d.effect) {
   case 'katana_lotus_veil':return summary+' · 护盾 '+percent(power(b,d));
   case 'katana_lotus_pluck':return summary+' · 单体 '+percent(power(b,d,selected));
   case 'katana_lotus_blaze':return summary+' · 全体 '+percent(power(b,d));
   case 'katana_lotus_graft':return summary+' · 接枝后 '+Math.min(MARK_CAP,Math.max(1,n*2))+' 枚';
   case 'katana_lotus_link':return summary+' · 其余敌人各 +'+(n>=d.spreadAt?2:1)+' 枚';
   default:return summary;
  }
 }
 if (d.schoolId!=='mirror') return '';
 const next=d.store || (d.fallback && (q.at(-1)||d.fallback));
 const summary='镜影 '+(q.join(' → ')||'空');
 if (next) return summary+' · '+(q.length===ECHO_CAP?'先放「'+q[0]+'」，':'')+'存入「'+next+'」';
 if (reason(b,d)) return summary;
 if (d.oncePerTurn) return summary+' · 换位后 '+[...q.slice(1),q[0]].join(' → ');
 if (d.effect==='katana_mirror_dawn') return summary+' · 终击全体 '+percent(power(b,d));
 const replay=d.repeats?q.at(-1):q[0];
 return summary+' · '+echoes[replay]?.label+(d.repeats?' ×'+d.repeats:'');
}
function resolve(s,d,damage) {
 const b=s.battle, e=b.enemies[b.enemyIndex], n=marks(e), info=preview(b,d);
 const ctx={card:d,source:'player'};
 let dealt=0;
 const hit = (mult,range) => {
  if (b.cancelHits) return;
  // A single echo follows the chosen target. If it fell to an earlier
  // echo in this same card, choose the next living unit exactly once.
  if (!G.canSelectEnemy(s,b.enemyIndex)) {
   const index=b.enemies.findIndex(t=>t.hp>0);
   if (index<0) return;
   G.selectEnemy(s,index);
  }
  const attack=d.tags.includes('attack')?d:{...d,tags:['attack','physical']};
  dealt+=damage(s,attack,mult,1,range);
 };
 const shield = ratio => G.effect(s,{op:'shield',ratio},ctx);
 if (d.schoolId==='lotus') {
  const mult=power(b,d,e);
  switch (d.effect) {
   case 'katana_lotus_spark':mark(e,d.marks);break;
   case 'katana_lotus_rain':living(b).forEach(t=>mark(t,d.marks));break;
   case 'katana_lotus_graft':mark(e,n||1);break;
   case 'katana_lotus_veil':shield(mult);break;
   case 'katana_lotus_dew':mark(e,-d.needMarks);break;
   case 'katana_lotus_link':
    for (const t of living(b)) mark(t,d.marks+(t!==e && n>=d.spreadAt?1:0));
    break;
   case 'katana_lotus_pluck':mark(e,-n);break;
   case 'katana_lotus_blaze':living(b).forEach(t=>mark(t,-marks(t)));break;
   case 'katana_lotus_crown':
    mark(e,-d.needMarks);
    for (const t of living(b)) if (t!==e) mark(t,d.spread);
    break;
  }
  if (d.mult) hit(mult,d.targetMode);
 } else {
  const q=b.mirrorEchoes??=[];
  const replay = token => {
   if (b.cancelHits) return;
   const echo=echoes[token];
   (b.events??=[]).push({type:'mirror-replay',token,turn:b.turn,source:d.origin||d.id});
   if (echo.mode==='self') shield(echo.power);
   else hit(echo.power,echo.mode);
  };
  const store = token => {
   if (q.length===ECHO_CAP) replay(q.shift());
   q.push(token);
  };
  switch (d.effect) {
   case 'katana_mirror_glint':
   case 'katana_mirror_ripple':
   case 'katana_mirror_ward':
   case 'katana_mirror_twin':
    store(d.store||q.at(-1)||d.fallback);
    if (d.mult) hit(d.mult,d.targetMode);
    if (d.baseShield) shield(d.baseShield);
    break;
   case 'katana_mirror_turn':
    q.push(q.shift());b.mirrorTurnUsed=b.turn;
    break;
   case 'katana_mirror_bell': {
    const first=q.shift();hit(d.mult,'single');replay(first);break;
   }
   case 'katana_mirror_shard': {
    const last=q.pop();
    for (let i=0;i<d.repeats;i++) replay(last);
    break;
   }
   case 'katana_mirror_moon':replay(q[0]);shield(d.baseShield);break;
   case 'katana_mirror_dawn': {
    const mult=power(b,d);
    for (const token of q.splice(0)) replay(token);
    hit(mult,'all');
    break;
   }
  }
 }
 if (d.draw) G.effect(s,{op:'draw',amount:d.draw},ctx);
 if (d.refund) G.effect(s,{op:'energy',amount:d.refund},ctx);
 const result=d.schoolId==='lotus'?'余印 '+total(b):'余影 '+(queue(b).join(' → ')||'空');
 const text=d.name+' · '+info+' · '+result;
 (b.events??=[]).push({type:'school-combo',text,turn:b.turn,source:d.origin||d.id});
 G.log(s,text);
 return dealt;
}
// Auto-play considers every legal target when two enemies have different
// marks. Non-school decks retain the original game's choice and tie order.
function value(s,d) {
 const b=s.battle,q=queue(b),n=marks(b.enemies[b.enemyIndex]),sum=total(b);
 const many=living(b).length>1, low=G.actorHP(s)<G.actorMax(s)*.48 && b.block<s.atk;
 const strong=many?'潮':'锋';
 const table={
  katana_lotus_spark:n<=3?3.6:2,katana_lotus_rain:many?4.3:1.8,
  katana_lotus_graft:n>=2 && n<5?4.7:2.3,katana_lotus_veil:low?4:.8,
  katana_lotus_dew:b.hand.length<3?4.1:1.8,katana_lotus_link:many && n>=3?5:3,
  katana_lotus_pluck:n>=3?4.9:n?2.6:1,katana_lotus_blaze:many&&sum>=3?6.5:sum>=4?3:1,
  katana_lotus_crown:7,
  katana_mirror_glint:3.7,katana_mirror_ripple:many?4.3:2.2,katana_mirror_ward:low?4.5:1.4,
  katana_mirror_turn:q[0]===strong || b.hand.length<3?5:1.5,
  katana_mirror_twin:q.at(-1)===strong?4:3,katana_mirror_bell:3.1,
  katana_mirror_shard:q.at(-1)===strong?5.5:q.at(-1)==='壁'&&!low?1:3.8,
  katana_mirror_moon:q[0]===strong||low?4.1:1.7,
  katana_mirror_dawn:new Set(q).size===3?8:q.length===3?6:4.3
 };
 return table[d.effect]??0;
}
return {labels,echoes,marks,total,queue,eligible,reason,resolve,value,preset,ensureOpener,equip,preview,targetMode};
});
