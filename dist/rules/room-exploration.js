(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.installRoomExploration=factory;})(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';
if(G.exploration)return G;
const H=G._hooks,copy=v=>JSON.parse(JSON.stringify(v)),yes=x=>({ok:true,...x}),no=reason=>({ok:false,reason});
const shape=typeof module==='object'&&module.exports?require('./world-rules.js'):globalThis.EclipseWorldRules;
const equipment=typeof module==='object'&&module.exports?require('./equipment-designs.js'):globalThis.EclipseEquipment;
const DEFAULTS=Object.freeze({cellSize:2,encounterChance:.30,treasureChance:.12,treasureGold:8,treasureGoldPerZone:4});
let settings={...DEFAULTS};
function configure(next){const c={...settings,...next};if(!Number.isFinite(c.encounterChance)||!Number.isFinite(c.treasureChance)||c.encounterChance<0||c.treasureChance<0||c.encounterChance+c.treasureChance>1||!Number.isInteger(c.cellSize)||c.cellSize<1||!Number.isFinite(c.treasureGold)||!Number.isFinite(c.treasureGoldPerZone)||c.treasureGold<0||c.treasureGoldPerZone<0)throw Error('无效的探索试玩配置');settings=c;return {...c};}
function store(s){if(s.roomExploration?.version!==1||s.roomExploration.cycle!==(s.ngPlus||1))s.roomExploration={version:1,cycle:s.ngPlus||1,rooms:{}};return s.roomExploration;}
function layout(room,rules=settings){if(room.cells||room.terrain||room.routes||(room.type==='入口'&&(room.height??room.th/2)>1)){const cells=copy(shape.cells(room)),ground=Math.max(...cells.map(c=>c.y)),order=(room.type==='入口'?[...cells].sort((a,b)=>b.y-a.y||((ground-a.y)%2?b.x-a.x:a.x-b.x)):shape.ordered(room)).map(c=>c.id);return {columns:room.width??room.tw/2,rows:room.height??room.th/2,total:cells.length,cells,cellOrder:order,endCell:room.endCell??order.at(-1),...(room.type==='入口'?{spawnCell:order[0]}:{}),shaped:true};}const columns=Math.max(1,Math.ceil((room.tw??room.width*rules.cellSize)/rules.cellSize)),rows=Math.max(1,Math.ceil((room.th??room.height*rules.cellSize)/rules.cellSize));return {columns,rows,total:columns*rows};}
function syncGeometry(p,room){
 // An explicit end cell outside the entrance needs no derived order or spawn
 // to check its signature. Compare cell values so in-place edits still repair.
 const direct=Array.isArray(room.cells)&&room.type!=='入口'&&room.endCell!=null?JSON.stringify([room.cells,room.endCell,null]):null;
 if(direct!==null&&direct===p.geometrySignature)return p;
 const grid=layout(room),signature=direct??(grid.shaped?JSON.stringify([grid.cells,grid.endCell,grid.spawnCell]):grid.columns+':'+grid.rows);
 if(p.geometrySignature===signature)return p;const old=coordinates(p,p.position),known=p.cells?.find(c=>c.id===p.position);for(const k of ['cells','cellOrder','endCell','spawnCell','shaped'])delete p[k];Object.assign(p,grid);const ids=grid.cellOrder||Array.from({length:grid.total},(_,i)=>i+1);if(!ids.includes(p.position)){const target=known||{x:old.column,y:old.row};p.position=grid.shaped?[...grid.cells].sort((a,b)=>Math.abs(a.x-target.x)+Math.abs(a.y-target.y)-Math.abs(b.x-target.x)-Math.abs(b.y-target.y)||a.id-b.id)[0].id:Math.max(1,Math.min(grid.total,p.position||1));p.last={kind:'arrival'};}p.furthest=Math.max(p.furthest||1,p.position);p.geometrySignature=signature;return p;}
function firstCell(p){return p.spawnCell??(p.cells?.some(c=>c.id===1)?1:p.cellOrder?.[0]??1);}
function endCell(p){return p.endCell??p.total;}
function roomKey(s,room){return s.zone+':'+room.id;}
// Only repair an untouched legacy opening. Normal upper-floor saves and door arrivals stay put.
function repairSpawn(s,room,p){if(!p||(p.spawnPlacementVersion===1&&p.spawnPlacementCell===firstCell(p))||s.battle)return;const pristine=s.zone===0&&room.id===0&&room.type==='入口'&&p.position===1&&p.entrance==null&&['arrival','quiet','retraced'].includes(p.last?.kind)&&p.last.from==null&&!p.rewardClaimed&&!s.cleared?.['0:0']&&Object.entries(p.events||{}).every(([id,e])=>id==='1'&&e.kind==='quiet'&&e.status==='done'&&!e.worldEventId)&&Object.entries(p.visited||{}).every(([id,seen])=>!seen||id==='1')&&Object.entries(s.visited||{}).every(([id,seen])=>!seen||id==='0:0');if(pristine&&firstCell(p)!==1){p.position=firstCell(p);p.visited={[p.position]:true};p.furthest=p.position;p.last={kind:'arrival',from:null,position:p.position};}p.spawnPlacementVersion=1;p.spawnPlacementCell=firstCell(p);}
function record(s,room){const all=store(s),key=roomKey(s,room);if(!all.rooms[key]){const grid=layout(room),done=!!s.cleared[key];all.rooms[key]={...grid,rules:{...settings},position:firstCell(grid),furthest:done?grid.total:firstCell(grid),cellVersion:2,visited:{[firstCell(grid)]:true},doorStops:{},spawnPlacementVersion:1,spawnPlacementCell:firstCell(grid),entrance:null,rewardClaimed:done,events:{},last:{kind:'arrival'}};if(done)for(const i of grid.cellOrder||Array.from({length:grid.total},(_,i)=>i+1))all.rooms[key].events[i]={kind:'quiet',status:'done',legacy:true};}
 const p=all.rooms[key];if(p.cellVersion!==2||!p.doorStops||!p.visited){p.visited={};for(let i=1;i<=Math.max(1,p.furthest||0);i++)p.visited[i]=true;if(!p.shaped)p.position=Math.max(1,Math.min(p.total,p.position||1));p.doorStops=Object.fromEntries(Object.entries(p.doorStops||{}).map(([id,n])=>[id,Math.max(1,n)]));p.cellVersion=2;}
 syncGeometry(p,room);repairSpawn(s,room,p);
 for(const [id,door]of Object.entries(room.connections||{}))p.doorStops[id]=door.position;p.visited[p.position]=true;p.furthest=Math.max(p.furthest||1,p.position);return p;
}
function pending(s,room){const p=record(s,room);return p.events[p.position]?.status==='pending'?p.events[p.position]:null;}
function doorPosition(s,room,destination){const p=record(s,room);return room.connections?.[destination]?.position??p.doorStops[destination]??(destination===p.entrance?firstCell(p):endCell(p));}
function leaveReason(s,room,destination){const travel=G.world?.travelReason(s,s.zone+':'+room.id,destination);if(travel)return travel;if(s.gameOver)return '请先读取存档';if(s.battle)return '战斗中无法移动';const p=record(s,room);if(pending(s,room))return '先解决当前遭遇';if(G.world?.requiresInvestigation(s,room,p))return '先调查当前格的事件';const door=doorPosition(s,room,destination);if(p.position!==door)return '先前往'+door+'号格的通道';return '';}
function depart(s,room,destination){const reason=leaveReason(s,room,destination);if(reason)return no(reason);const p=record(s,room);p.doorStops[destination]=p.position;return yes({position:p.position});}
function arrive(s,room,from=null){const lock=G.world?.movementReason(s);if(lock)return no(lock);if(from!==null){const reason=G.world?.travelReason(s,from,s.zone+':'+room.id);if(reason)return no(reason);}if(s.battle||s.gameOver)return no('当前不能进入房间');const fresh=!store(s).rooms[roomKey(s,room)],p=record(s,room);p.position=from!==null?(room.connections?.[from]?.position??p.doorStops[from]??firstCell(p)):firstCell(p);if(p.shaped){if(!p.cells.some(c=>c.id===p.position))p.position=firstCell(p);}else p.position=Math.max(1,Math.min(p.total,p.position));if(from!==null)p.doorStops[from]=p.position;p.entrance=from;if(fresh&&!p.rewardClaimed)p.visited={};p.visited[p.position]=true;p.furthest=Math.max(p.furthest,p.position);p.last={kind:'arrival',from,position:p.position};if(G.world)p.worldVisit=++G.world.data(s).visit;s.safe=room.type==='入口'||room.type==='休息';const entered=G.world?.enterCell(s,room,p);if(entered&&!entered.ok)return entered;if(!G.world?.actionLockReason(s)&&!pending(s,room)&&!G.world?.unresolved(s,room,p)&&!(room.events||[]).some(e=>e.trigger==='game_start'&&e.cell===p.position)){const settled=inspect(s,room,{automatic:true});if(!settled.ok)return settled;}return yes({record:p});}
function travel(s,z,n){if(s.battle||s.gameOver||s.lastBattle?.pendingConfirmation)return no('当前不能穿过通道');const from=s.zone+':'+s.node,to=z+':'+n,source=G.world?.room(s.zone,s.node),target=G.world?.room(z,n);if(!source||!target||!source.connections?.[to])return no('没有实际连接通道');const reason=leaveReason(s,source,to);if(reason)return no(reason);const backup=copy(s);try{const departure=depart(s,source,to);if(!departure.ok)return departure;s.zone=z;s.node=n;const result=arrive(s,target,from);if(!result.ok)throw Error(result.reason);s.visited[to]=true;G.arsenal?.regionGift(s);return yes({from,to,position:result.record.position});}catch(e){for(const k of Object.keys(s))delete s[k];Object.assign(s,backup);return no(e.message);}}
function coordinates(p,position=p.position){if(p.cells){const c=p.cells.find(c=>c.id===position)||p.cells[0];return {column:c.x,row:c.y};}if(position<=0)return {column:0,row:0};const n=Math.max(0,Math.min(p.total-1,position-1)),row=Math.floor(n/p.columns),index=n%p.columns;return {column:row%2?p.columns-1-index:index,row};}
function reward(s,room,p,event){const key=roomKey(s,room),tier=G.areaTier(s.zone);if(event.kind==='treasure'){event.gold=Math.round(p.rules.treasureGold+tier*p.rules.treasureGoldPerZone);s.gold+=event.gold;}
 if(event.kind==='room-treasure'&&!p.rewardClaimed){
  event.gold=30+tier*25;s.gold+=event.gold;s.potions++;s.materials++;
  const weapon=G.getContent().equipment[room.vault];
  if(weapon)G.giveGear(s,G.makeGear(s,s.zone,'weapon','rare',weapon.weaponType,weapon.id));
  else if(!G.chapterOne?.fixedTreasure(s,room)){
   const slots=Object.keys(G.SLOT_NAMES).filter(slot=>equipment.candidates(G.getContent(),tier,slot).length);
   if(slots.length)G.giveGear(s,G.makeGear(s,s.zone,slots[Math.floor(G.rng(s)*slots.length)]));
  }
  p.rewardClaimed=true;s.cleared[key]=true;
 }
 if(event.kind==='inscription'&&!p.rewardClaimed){event.gold=15+tier*8;s.gold+=event.gold;p.rewardClaimed=true;s.cleared[key]=true;}
 if(event.kind==='altar'&&!p.rewardClaimed){s.materials+=2;G.roomEvent(s,room);p.rewardClaimed=true;s.cleared[key]=true;}}
const ROOM_INVESTIGATIONS=Object.freeze({'宝箱':'room-treasure','事件':'inscription','祭坛':'altar'});
function roomInvestigation(room,p){
 if(room.defaultEvents===false||p.rewardClaimed||p.position!==endCell(p))return null;
 return ROOM_INVESTIGATIONS[room.type]||null;
}
function investigable(s,room,p){
 const event=p.events[p.position];
 return !event||event.status==='unopened'||!!roomInvestigation(room,p)||!!G.world?.unresolved(s,room,p);
}
function hasUnopenedChest(s,room,zone){
 const key=zone+':'+room.id,stored=s.roomExploration;
 const p=stored?.cycle===(s.ngPlus||1)?stored.rooms[key]:null;
 if(G.world?.hasUnopenedChest(s,room,p))return true;
 if(room.defaultEvents===false)return false;
 if(Object.values(p?.events||{}).some(e=>e.status==='unopened'))return true;
 return room.type==='宝箱'&&!s.cleared?.[key]&&!p?.rewardClaimed&&!p?.events[endCell(p||layout(room))];
}
function inspect(s,room,{automatic=false,roaming=false}={}){
 if(G.world?.presentation(s))return no('请先阅读当前事件');
 if(s.battle||s.gameOver)return no('当前不能调查');
 const p=record(s,room);
 if(pending(s,room))return no('先解决当前遭遇');
 if(G.world&&(room.events?.length||room.defaultEvents===false)){
  const backup=copy(s);
  try{const custom=G.world.inspect(s,room,p,'investigate',null,automatic);if(custom)return custom;}
  catch(e){for(const k of Object.keys(s))delete s[k];Object.assign(s,backup);return no('事件执行失败，已恢复：'+e.message);}
 }
 const existing=p.events[p.position],fixed=roomInvestigation(room,p);
 if(automatic&&fixed&&fixed!=='room-treasure')return yes({position:p.position});
 if(existing&&existing.status!=='unopened'&&!fixed){p.last={kind:'retraced',position:p.position};return yes({event:existing,repeated:true,position:p.position});}
 const safe=room.type==='入口'||room.type==='休息',boss=room.type==='主Boss'||room.type==='隐藏Boss',final=p.position===endCell(p);
 let kind=fixed||(existing?.status==='unopened'?existing.kind:'quiet');
 if(!existing&&!fixed){
  const elite=room.type==='精英',patrol=!roaming&&s.zone>0&&room.type==='战斗';
  const guardsAbility=elite&&(room.events||[]).some(e=>e.type==='learn_ability'&&e.afterVictory&&e.cell===p.position&&!s.explorationAbilities?.[e.ability]);
  if(guardsAbility||(elite||patrol)&&final&&!Object.values(p.events).some(e=>e.kind==='encounter'))kind='encounter';
  else if(!safe&&!boss){const roll=G.rng(s);kind=roll<p.rules.encounterChance?'encounter':roll<p.rules.encounterChance+p.rules.treasureChance?'treasure':'quiet';}
 }
 const chest=kind==='treasure'||kind==='room-treasure';
 if(chest&&automatic){
  // Keep the roll stable for this cell without opening the chest or granting loot.
  p.events[p.position]??={kind,status:'unopened',position:p.position};
  return yes({position:p.position});
 }
 // Do not consume a fixed greatsword vault (or its other rewards) before the oath.
 if(kind==='room-treasure'&&G.friendships?.typeAllowed(s,G.getContent().equipment[room.vault]?.weaponType)===false)return no(G.friendships.lockText);
 const event=p.events[p.position]={kind,status:kind==='encounter'?'pending':'done',position:p.position};
 reward(s,room,p,event);p.last={...event};
 if(chest||kind==='inscription'||kind==='altar')G.world?.presentGenerated(s,event);
 G.log(s,kind==='encounter'?'前方出现敌影。':chest?'发现宝箱，获得 '+event.gold+' G。':kind==='inscription'?'调查铭文，获得 '+event.gold+' G。':kind==='altar'?'祭坛留下2份魂晶。':'向房间深处前进。');
 return yes({event,position:p.position});
}
function moveReason(s,room,from,to){return G.world?.movementReason(s)||shape.movementReason(s,room,from,to)||G.world?.stepSafetyReason(s,room,from,to)||'';}
function moveCell(s,room,destination){if(G.world?.presentation(s))return no('请先阅读当前事件');if(s.battle||s.gameOver)return no('当前不能移动');const position=s.roomExploration?.rooms[roomKey(s,room)]?.position??firstCell(layout(room));const blocked=moveReason(s,room,position,destination);if(blocked)return no(blocked);const p=record(s,room);if(pending(s,room))return no('先解决当前遭遇');if(G.world?.requiresInvestigation(s,room,p))return inspect(s,room,{automatic:true});p.position=destination;if(G.world)p.worldVisit=++G.world.data(s).visit;p.visited[destination]=true;p.furthest=Math.max(p.furthest,destination);const entered=G.world?.enterCell(s,room,p);if(entered&&!entered.ok)return entered;if(G.world?.presentation(s))return entered;return inspect(s,room,{automatic:true});}
function step(s,room,direction){if(G.world?.presentation(s))return no('请先阅读当前事件');if(s.battle||s.gameOver)return no('当前不能移动');const p=record(s,room);if(pending(s,room))return no('先解决当前遭遇');if(p.shaped){const at=p.cellOrder.indexOf(p.position),next=p.cellOrder[at+direction];if(next===undefined){if(direction>0&&(!p.events[p.position]||G.world?.requiresInvestigation(s,room,p)))return inspect(s,room,{automatic:true});return no(direction<0?'已在起点格':'已到房间末格');}return moveCell(s,room,next);}if(direction<0&&p.position<=1)return no('已在1号格');const next=p.position+direction;if(next<1||next>p.total){if(direction>0&&(!p.events[p.position]||G.world?.requiresInvestigation(s,room,p)))return inspect(s,room,{automatic:true});return no(next<1?'已在1号格':'已到房间末格');}return moveCell(s,room,next);}
function setForm(s,room,form){const lock=G.world?.actionLockReason(s);if(lock)return no(lock);if(s.battle||s.gameOver||pending(s,room))return no('当前不能变身');if(!['human','bat'].includes(form))return no('未知形态');if(form==='bat'&&!s.explorationAbilities?.bat_flight)return no('尚未获得蝙蝠变身');const p=record(s,room);if(form==='human'&&!shape.standable(room,p.position))return no('这里没有落脚点，不能变回人形');s.explorationForm=form;return yes();}
function advance(s,room){return step(s,room,1);}
function retreat(s,room){return step(s,room,-1);}
const old={newGame:H.newGame,migrate:H.migrate,save:H.saveCheckpoint,load:H.loadCheckpoint,start:H.startBattle,victory:H.victory};
H.newGame=(...a)=>{const s=old.newGame(...a);store(s);return s;};
H.migrate=(...a)=>{const s=old.migrate(...a);store(s);if(s.checkpoint)store(s.checkpoint);return s;};
H.saveCheckpoint=s=>{store(s);return old.save(s);};
H.loadCheckpoint=s=>{const r=old.load(s);if(r.ok)store(s);return r;};
H.startBattle=(s,context)=>{const result=old.start(s,context);if(result.ok&&s.battle){const key=(context.zone??s.zone)+':'+(context.node??s.node),p=s.roomExploration?.rooms[key],event=p?.events[p.position];if(event?.kind==='encounter'&&event.status==='pending')s.battle.explorationPoint={key,position:p.position,cycle:s.ngPlus||1};}return result;};
H.victory=s=>{const b=s.battle,key=b?b.zone+':'+b.node:null,p=key&&s.roomExploration?.rooms[key],pending=p?.events[p.position],point=b?.explorationPoint||(pending?.kind==='encounter'&&pending.status==='pending'?{key,position:p.position,cycle:s.ngPlus||1}:null),result=old.victory(s);if(result.ok&&result.victory&&!s.battle&&point&&point.cycle===(s.ngPlus||1)){const p=s.roomExploration?.rooms[point.key],event=p?.events[point.position];if(event?.status==='pending'){event.status='done';p.last={kind:'victory',position:point.position};}}return result;};
G.exploration={DEFAULTS,configure,settings:()=>({...settings}),store,layout,syncGeometry,repairSpawn,firstCell,endCell,travel,moveReason,moveCell,setForm,record,pending,doorPosition,leaveReason,depart,arrive,inspect,investigable,hasUnopenedChest,advance,retreat,coordinates};
return G;
});
