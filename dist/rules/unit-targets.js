(function(root,factory){const api=factory();root.EclipseTargets=api;if(typeof module==='object'&&module.exports)module.exports=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='V7.07-units-1',modes=['single','all','random','random_each'];
function mode(d={}){if(d.targetMode)return d.targetMode;if(d.range==='all')return 'all';if(['row','column','cells'].includes(d.range)||d.cells)return 'pending';return 'single';}
function ordered(enemies,eligible=e=>e.hp>0){return [...new Map(enemies.filter(eligible).map(e=>[e.instanceId||e.id,e])).values()].sort((a,b)=>(a.instanceOrder??a.order??0)-(b.instanceOrder??b.order??0));}
function choose(enemies,d,selected,random,eligible){const living=ordered(enemies,eligible),kind=mode(d);if(kind==='pending'||!modes.includes(kind))throw Error('旧空间效果待重设');if(kind==='all')return living;if(kind==='random'||kind==='random_each'){const pool=[...living],out=[],count=kind==='random_each'?1:Math.max(0,d.targetCount??1);while(pool.length&&out.length<count)out.push(pool.splice(Math.floor(random()*pool.length),1)[0]);return out.sort((a,b)=>(a.instanceOrder??a.order??0)-(b.instanceOrder??b.order??0));}return living.includes(selected)?[selected]:[];}
function pending(d={}){return !!d.pendingRedesign||mode(d)==='pending'||(d.effects||[]).some(e=>['move_enemy','swap_enemies'].includes(e.op)||mode(e)==='pending');}
function normalizeCatalog(input){const c=JSON.parse(JSON.stringify(input));c.combatRulesVersion=VERSION;
 for(const d of Object.values(c.cards||{})){if(d.designStatus)continue;if(pending(d)||d.rules?.ignoreProtection){d.pendingRedesign=true;d.redesignReason='旧空间效果待按单位目标重新设计；当前不可使用或装备。';}if(d.kind==='combat'&&!d.pendingRedesign){d.targetMode??=d.randomTarget?'random':d.range==='all'?'all':'single';if(['katana_zanshin','katana_sheathe','katana_isshin','katana_guard','guard','heal','draw'].includes(d.effect)&&!d.mult)d.targetSide='self';}}
 for(const m of Object.values(c.monsters||{})){delete m.footprint;for(const [id,skill]of Object.entries(m.skills||{})){// Explicit Demo redesign: heavy strikes the active actor; sweep hits all active allied units (one).
  skill.targetMode=id==='sweep'?'all':'single';skill.targetSide='player';delete skill.range;delete skill.cells;}
 for(const t of m.thresholds||[]){t.targetMode='all';t.targetSide='player';delete t.range;delete t.cells;}
 if(m.challengePool)m.challengePool=m.challengePool.filter(t=>t.metric!=='moves');if(m.coreTargets)m.coreTargets=m.coreTargets.filter(t=>t.metric!=='moves');}
 return c;
}
return {VERSION,modes,mode,ordered,choose,pending,normalizeCatalog};
});
