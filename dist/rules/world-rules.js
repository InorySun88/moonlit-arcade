(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EclipseWorldRules=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const types=['入口','战斗','精英','事件','宝箱','休息','祭坛','主Boss','隐藏Boss','连接','楼梯','通道'];
const eventTypes=['encounter','chest','item','dialogue','unlock_route','reveal_room','set_flag','heal','learn_ability'];
const itemEffects=['heal','gold','material','key'];
const fail=(path,message)=>{throw Error(path+': '+message);};
function object(v,path,keys){if(!v||typeof v!=='object'||Array.isArray(v))fail(path,'须为对象');for(const k of Object.keys(v))if(!keys.includes(k))fail(path+'.'+k,'未支持的字段或效果');}
function text(v,path,max=200){if(typeof v!=='string'||!v.trim()||v.length>max)fail(path,'须为非空文本，最多'+max+'字');}
function integer(v,path,min=0,max=1000000){if(!Number.isInteger(v)||v<min||v>max)fail(path,'须为'+min+'–'+max+'的整数');}
function number(v,path,min=0,max=1){if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail(path,'数值越界');}
function id(v,path){if(typeof v!=='string'||!/^[a-z][a-z0-9_-]{0,79}$/.test(v)||['constructor','prototype','__proto__'].includes(v))fail(path,'ID无效');}
function flag(v,path){id(v,path);}
function bool(v,path){if(typeof v!=='boolean')fail(path,'须为布尔值');}
const refKey=r=>r.zone+':'+r.room;
function ref(v,path){object(v,path,['zone','room']);integer(v.zone,path+'.zone',0,8);integer(v.room,path+'.room',0,1999);}
function reward(v,catalog,path='reward'){object(v,path,['kind','id','amount']);if(!['gold','material','potion','card','equipment','item'].includes(v.kind))fail(path+'.kind','不支持的奖励');integer(v.amount,path+'.amount',1,10000);if(['card','equipment','item'].includes(v.kind)){id(v.id,path+'.id');const group={card:'cards',equipment:'equipment',item:'items'}[v.kind];if(!catalog[group]?.[v.id])fail(path+'.id','引用不存在：'+v.id);if(v.kind==='card'&&catalog.cards[v.id].pendingRedesign)fail(path+'.id','停用卡不能发放');if(v.kind==='equipment'&&v.amount>200)fail(path+'.amount','装备数量最多200');}else if(v.id!==undefined)fail(path+'.id','此奖励不使用ID');}
function item(v,path='item'){object(v,path,['id','name','kind','description','effect','amount','ratio','price','consumable','art']);id(v.id,path+'.id');text(v.name,path+'.name',100);if(v.kind!=='item')fail(path+'.kind','须为item');if(v.id==='healing_potion'&&(v.effect!=='heal'||v.consumable!==true))fail(path,'既有治疗药剂必须保留heal与可消耗属性');if(v.effect==='key'&&v.consumable!==false)fail(path,'钥匙为条件物品，必须设consumable=false');if(!itemEffects.includes(v.effect))fail(path+'.effect','仅支持heal/gold/material/key');text(v.description,path+'.description',1500);bool(v.consumable,path+'.consumable');if(v.amount!==undefined)integer(v.amount,path+'.amount',0,1000000);if(v.ratio!==undefined)number(v.ratio,path+'.ratio');if(v.price!==undefined)integer(v.price,path+'.price');if(v.effect==='heal'&&!((v.amount||0)>0||(v.ratio||0)>0))fail(path,'治疗量必须大于0');if(['gold','material'].includes(v.effect)&&!(v.amount>0))fail(path,'奖励量必须大于0');if(v.effect!=='key'&&!v.consumable)fail(path,'治疗或兑换物品必须可消耗');if(v.effect!=='heal'&&v.ratio!==undefined)fail(path+'.ratio','只有治疗支持百分比');if(v.art&&(!/^assets\/[a-zA-Z0-9_./-]+$/.test(v.art)||v.art.includes('..')))fail(path+'.art','美术路径无效');return v;}
function condition(c,catalog,path){object(c,path,['flag','notFlag','minLevel','item']);if(c.flag!==undefined)flag(c.flag,path+'.flag');if(c.notFlag!==undefined)flag(c.notFlag,path+'.notFlag');if(c.minLevel!==undefined)integer(c.minLevel,path+'.minLevel',1,99);if(c.item!==undefined){object(c.item,path+'.item',['id','amount']);id(c.item.id,path+'.item.id');if(!catalog.items?.[c.item.id])fail(path+'.item','物品不存在');integer(c.item.amount,path+'.item.amount',1,10000);}}
// Same-origin immutable image assets only; no executable URLs or third-party tracking.
function storyArt(v,path,empty=false){if(empty&&v==='')return;if(typeof v!=='string'||v.length>240||!/^assets\/[a-zA-Z0-9_/-]+\.(png|jpg|jpeg|webp)$/.test(v)||v.includes('..'))fail(path,'须为本站assets下的PNG/JPEG/WebP路径');}
function storyPosition(v,path){if(!['left','center','right'].includes(v))fail(path,'位置须为left/center/right');}
function storyEffects(effects,catalog,path){if(!Array.isArray(effects)||!effects.length||effects.length>8)fail(path,'每句1–8个声明式效果');for(const [i,e]of effects.entries()){const at=path+'.'+i;object(e,at,e.type==='set_flag'?['type','flag']:['type','equipmentId']);if(e.type==='set_flag')flag(e.flag,at+'.flag');else if(e.type==='give_equipment'){id(e.equipmentId,at+'.equipmentId');if(!catalog.equipment[e.equipmentId])fail(at,'装备不存在');}else fail(at,'仅支持set_flag/give_equipment');}}
function storyFlow(e,room,catalog,path){
 function checkNext(next,at,completionFlag){
  object(next,at,['id','mode']);id(next.id,at+'.id');
  if(!['auto','investigate'].includes(next.mode))fail(at,'接续方式须为auto/investigate');
  const target=room.events.find(t=>t.id===next.id);
  if(!target||!['dialogue','encounter'].includes(target.type)||target.cell!==e.cell||!target.once||target.chance!==1)fail(at,'接续须引用同格一次必定对话或遭遇');
  if(target.type==='encounter'&&next.mode!=='auto')fail(at,'接续遭遇须自动开始');
  if(target.type==='dialogue'&&(target.trigger||'investigate')!==(next.mode==='auto'?'cell_enter':'investigate'))fail(at,'目标触发方式不匹配');
  if(target.condition&&(Object.keys(target.condition).length!==1||target.condition.flag!==completionFlag))fail(at,'接续条件须为空或本次完成旗标');
 }
 if(e.nextEvent!==undefined)checkNext(e.nextEvent,path+'.nextEvent',e.completeFlag);
 if(e.recoverIncomplete!==undefined){bool(e.recoverIncomplete,path+'.recoverIncomplete');if(e.recoverIncomplete&&(!e.completeFlag||!e.choices))fail(path,'兼容恢复须有完成旗标和新选择');}
 if(e.choices!==undefined){if(!Array.isArray(e.choices)||e.choices.length<2||e.choices.length>4)fail(path+'.choices','配置2–4个选择');const seen=new Set();for(const [i,c]of e.choices.entries()){const at=path+'.choices.'+i;object(c,at,['id','label','flag','equipmentTutorial','nextEvent']);id(c.id,at+'.id');text(c.label,at+'.label',100);if(seen.has(c.id))fail(at,'选择ID重复');seen.add(c.id);if(c.flag!==undefined)flag(c.flag,at+'.flag');if(c.nextEvent!==undefined){if(c.equipmentTutorial)fail(at,'装备教学不能同时接续战斗');checkNext(c.nextEvent,at+'.nextEvent',c.flag||e.completeFlag);}if(c.equipmentTutorial!==undefined){id(c.equipmentTutorial,at+'.equipmentTutorial');const gear=catalog.equipment[c.equipmentTutorial];if(!gear||gear.slot!=='weapon'||gear.levelRequired!==1)fail(at,'教学须引用Lv.1武器');if(!e.lines.some(l=>l.effects?.some(f=>f.type==='give_equipment'&&f.equipmentId===c.equipmentTutorial)))fail(at,'教学武器须由本事件实际发放');}}}
 if((e.nextEvent||e.choices||e.recoverIncomplete||e.lines.some(l=>l.effects))&&(!e.once||e.chance!==1))fail(path,'剧情流程和逐句效果须一次、必定');
 if(e.nextEvent&&e.choices)fail(path,'选择结尾与事件接续不能同时配置');
 function visit(node,seen){if(seen.has(node.id))fail(path,'剧情接续不能循环');const nextSeen=new Set([...seen,node.id]);for(const targetId of [node.nextEvent?.id,...(node.choices||[]).map(c=>c.nextEvent?.id),node.onVictory?.dialogueId].filter(Boolean)){const target=room.events.find(t=>t.id===targetId);if(target)visit(target,nextSeen);}}
 visit(e,new Set());
}
function event(e,room,catalog,world,path){object(e,path,['id','cell','type','once','chance','condition','monsters','rewards','lines','flag','target','amount','ratio','name','ability','afterVictory','background','cast','completeFlag','trigger','nextEvent','choices','recoverIncomplete','onVictory']);id(e.id,path+'.id');integer(e.cell,path+'.cell',1,1000000);if(!cells(room).some(c=>c.id===e.cell))fail(path+'.cell','事件所在单元不存在');if(!eventTypes.includes(e.type))fail(path+'.type','不支持的事件');bool(e.once,path+'.once');number(e.chance,path+'.chance');if(e.name!==undefined)text(e.name,path+'.name',100);if(e.condition)condition(e.condition,catalog,path+'.condition');
 const fields={encounter:['monsters','onVictory'],chest:['rewards'],item:['rewards'],dialogue:['lines','background','cast','completeFlag','trigger','nextEvent','choices','recoverIncomplete'],unlock_route:['flag'],reveal_room:['target'],set_flag:['flag'],heal:['amount','ratio'],learn_ability:['ability','afterVictory']}[e.type];for(const k of ['monsters','rewards','lines','flag','target','amount','ratio','ability','afterVictory','background','cast','completeFlag','trigger','nextEvent','choices','recoverIncomplete','onVictory'])if(e[k]!==undefined&&!fields.includes(k))fail(path+'.'+k,'此事件类型不执行该字段');
 if(e.type==='encounter'){if(!Array.isArray(e.monsters)||!e.monsters.length||e.monsters.length>6)fail(path+'.monsters','配置1–6只敌人');for(const [i,m]of e.monsters.entries()){object(m,path+'.monsters.'+i,['id','level','kind']);if(!catalog.monsters[m.id])fail(path,'魔物不存在：'+m.id);if(catalog.monsters[m.id].bossRules&&!catalog.monsters[m.id].fieldBoss)fail(path,'领主和秘仪必须在对应的首领房挑战');if(m.level!==undefined)integer(m.level,path+'.level',1,99);if(m.kind!==undefined&&!['normal','elite'].includes(m.kind))fail(path+'.kind','仅支持normal/elite');}}
 if(e.onVictory!==undefined){
  const at=path+'.onVictory',v=e.onVictory;
  object(v,at,['dialogueId','equipmentId']);id(v.dialogueId,at+'.dialogueId');
  if(!e.once||e.chance!==1)fail(at,'战后剧情遭遇须一次且必定');
  const target=room.events.find(t=>t.id===v.dialogueId);
  if(target?.type!=='dialogue'||target.trigger!=='battle_victory'||target.cell!==e.cell)fail(at,'战后剧情须引用同格 battle_victory 对话');
  if(v.equipmentId!==undefined){
   id(v.equipmentId,at+'.equipmentId');
   if(!catalog.equipment[v.equipmentId])fail(at+'.equipmentId','装备不存在');
  }
 }
 if(['chest','item'].includes(e.type)){if(!Array.isArray(e.rewards)||!e.rewards.length||e.rewards.length>30)fail(path+'.rewards','配置1–30项内容');e.rewards.forEach((r,i)=>reward(r,catalog,path+'.rewards.'+i));}
 if(e.type==='dialogue'){
 if(!Array.isArray(e.lines)||!e.lines.length||e.lines.length>200)fail(path+'.lines','须配置1–200句对话');
 if(e.trigger!==undefined&&!['investigate','game_start','cell_enter','battle_victory'].includes(e.trigger))fail(path+'.trigger','触发方式须为investigate/game_start/cell_enter/battle_victory');
 if(e.trigger==='game_start'&&room!==world.zones[0]?.rooms[0])fail(path+'.trigger','开场事件须配置在第一区入口房');
 if(e.trigger==='game_start'&&(!e.once||e.chance!==1||e.condition))fail(path+'.trigger','开场事件须一次、必定且不附条件');
 if(e.trigger==='battle_victory'){
  const owners=room.events.filter(v=>v.type==='encounter'&&v.cell===e.cell&&v.onVictory?.dialogueId===e.id);
  if(!e.once||e.chance!==1||e.condition||owners.length!==1)fail(path+'.trigger','战后对话须由同格唯一遭遇引用、一次必定且无自身条件');
 }
 if(e.background!==undefined)storyArt(e.background,path+'.background');
 if(e.completeFlag!==undefined)flag(e.completeFlag,path+'.completeFlag');
 if(e.cast!==undefined){if(!Array.isArray(e.cast)||e.cast.length>3)fail(path+'.cast','最多3个角色');const names=new Set(),positions=new Set();e.cast.forEach((v,i)=>{const at=path+'.cast.'+i;object(v,at,['name','art','position','scale']);if(v.scale!==undefined)number(v.scale,at+'.scale',0.25,1.25);text(v.name,at+'.name',80);storyArt(v.art,at+'.art');storyPosition(v.position,at+'.position');if(names.has(v.name)||positions.has(v.position))fail(at,'角色名和位置不能重复');names.add(v.name);positions.add(v.position);});}
 e.lines.forEach((l,i)=>{const at=path+'.lines.'+i;object(l,at,['speaker','text','portrait','position','background','expression','effects','rewardPopup']);if(l.speaker!==undefined&&l.speaker!=='')text(l.speaker,at+'.speaker',80);if(!(e.trigger==='battle_victory'&&e.lines.length===1&&l.text===''))text(l.text,at+'.text',2000);if(l.portrait!==undefined)storyArt(l.portrait,at+'.portrait',true);if(l.background!==undefined)storyArt(l.background,at+'.background');if(l.position!==undefined)storyPosition(l.position,at+'.position');if(l.expression!==undefined)text(l.expression,at+'.expression',80);if(l.effects!==undefined)storyEffects(l.effects,catalog,at+'.effects');if(l.rewardPopup!==undefined){bool(l.rewardPopup,at+'.rewardPopup');if(l.rewardPopup&&(l.speaker||!l.effects?.some(f=>f.type==='give_equipment')))fail(at,'独立获得窗须为无说话者的装备奖励句');}});
 storyFlow(e,room,catalog,path);
 }
 if(['unlock_route','set_flag'].includes(e.type))flag(e.flag,path+'.flag');
 if(e.type==='reveal_room'){ref(e.target,path+'.target');const t=world.zones[e.target.zone]?.rooms[e.target.room];if(!t||t.deleted||!t.hidden||!t.unlockFlag)fail(path+'.target','目标须为有unlockFlag的隐藏房');}
 if(e.type==='learn_ability'){if(!abilities[e.ability])fail(path+'.ability','仅支持double_jump/bat_flight');if(e.afterVictory!==undefined)bool(e.afterVictory,path+'.afterVictory');if(!e.once||e.chance!==1||e.condition)fail(path,'能力须固定、必得且无自身条件');}
 if(e.type==='heal'){if(e.amount!==undefined)integer(e.amount,path+'.amount');if(e.ratio!==undefined)number(e.ratio,path+'.ratio');if(!((e.amount||0)>0||(e.ratio||0)>0))fail(path,'必须配置治疗量');}
}
const pointKey=(x,y)=>x+','+y;
// Synthetic 3D survey rooms use stable, consecutive IDs in one row. Startup
// and save validation only need the count. Instantiate mutable coordinates
// when the event engine actually inspects that room, never across rooms.
class LinearRow {constructor(length){this.length=length}}
function resolveRoom(room){
 const row=room?.cells;
 if(row instanceof LinearRow){
  const out=new Array(row.length);
  for(let x=0;x<out.length;x++)out[x]={id:x+1,x,y:0};
  room.cells=out;
 }
 return room;
}
function cells(room){if(Array.isArray(room.cells))return room.cells;if(room.cells instanceof LinearRow)return resolveRoom(room).cells;const width=room.width??room.tw/2,height=room.height??room.th/2,out=[];for(let y=0;y<height;y++)for(let x=0;x<width;x++)out.push({id:y*width+(y%2?width-x:x+1),x,y});return out.sort((a,b)=>a.id-b.id);}
function ordered(room){return [...cells(room)].sort((a,b)=>a.y-b.y||(a.y%2?b.x-a.x:a.x-b.x));}
function origin(room){return {x:room.gridX??(room.tx===undefined?room.x:room.tx/2),y:room.gridY??(room.ty===undefined?room.y:room.ty/2)};}
function cellAt(room,x,y){const o=origin(room);return cells(room).find(c=>c.x===x-o.x&&c.y===y-o.y);}
function contacts(a,b){const ao=origin(a),bo=origin(b),bs=new Map(cells(b).map(c=>[pointKey(bo.x+c.x,bo.y+c.y),c])),out=[];for(const c of cells(a))for(const [dx,dy,direction]of [[1,0,'right'],[-1,0,'left'],[0,1,'down'],[0,-1,'up']]){const d=bs.get(pointKey(ao.x+c.x+dx,ao.y+c.y+dy));if(d)out.push({a:c,b:d,direction,x:ao.x+c.x+(1+dx)/2,y:ao.y+c.y+(1+dy)/2});}return out.sort((a,b)=>a.y-b.y||a.x-b.x||a.a.id-b.a.id);}
function touch(a,b){return contacts(a,b).length>0;}
function door(a,b){const all=contacts(a,b);if(!all.length)fail('door','房间没有共边单元');const c=all[Math.floor(all.length/2)],stair=a.role==='stair'||b.role==='stair';return {from:{position:c.a.id,column:c.a.x,row:c.a.y,direction:c.direction,stair},to:{position:c.b.id,column:c.b.x,row:c.b.y,direction:{left:'right',right:'left',up:'down',down:'up'}[c.direction],stair},x:c.x,y:c.y};}
const connectionMarkers=['auto','door','stairs','slope','platform','opening'];
// Shared SVG geometry; marker is presentation only and never grants movement.
function connectionStatus(world,link,flags={}){
 const rooms=[link.from,link.to].map(r=>world.zones[r.zone]?.rooms[r.room]);
 if(rooms.some(r=>!r||r.deleted))return {visible:false,open:false,controlled:false};
 const visible=rooms.every(r=>!r.hidden||!!flags[r.unlockFlag]);
 const requirements=[link.gateFlag,...rooms.map(r=>r.unlockFlag)].filter(Boolean);
 return {visible,open:requirements.every(f=>!!flags[f]),controlled:requirements.length>0};
}
function isSecretConnection(a,b){return [a,b].some(r=>r?.hidden||r?.type==='隐藏Boss');}
function connectionSymbol(a,b,marker='auto',scale=1,doorState,ascent){
 if(!connectionMarkers.includes(marker))fail('marker','未知的通道标识');
 if(doorState!==undefined&&!['open','closed'].includes(doorState))fail('doorState','门只能为open/closed');
 const d=door(a,b),horizontal=['left','right'].includes(d.from.direction);
 const secret=isSecretConnection(a,b);let kind=secret||horizontal||doorState!==undefined?'door':marker==='auto'?([a,b].some(r=>r.role==='stair'||r.type==='楼梯')?'stairs':'opening'):marker;
 if(!horizontal&&kind!=='door'){
  if(ascent===undefined&&['stairs','slope','platform'].includes(kind)){const lower=d.from.direction==='up'?a:b,upper=lower===a?b:a,source=lower===a?d.from:d.to,target=lower===a?d.to:d.from;ascent=makeAscent(lower,source.position,upper,target.position,kind);}
  if(ascent)return ascentSymbol(ascent,scale);
  if(ascent===null&&['stairs','slope','platform'].includes(kind))kind='opening';
 }
 const state=doorState||'open',title=(secret?'隐藏入口 · ':'')+{door:state==='open'?'打开的门':'关闭的门',stairs:'阶梯通道',slope:'斜坡通道',platform:'落脚平台',opening:'上下开口'}[kind];
 const drawings={
 door:'<path d="M-.15 .24V-.09Q-.15-.26 0-.26T.15-.09V.24M-.18 .24H.18" stroke="#c6b6d9"/>'+(state==='closed'?'<path d="M-.105 .2V-.08Q-.105-.21 0-.21T.105-.08V.2Z" fill="#70617e"/><path d="M0-.19V.2" opacity=".5"/><circle cx=".055" cy=".035" r=".016" fill="#e1d5ea" stroke="none"/>':'<path d="M-.105-.09L-.23-.16V.17L-.105 .2Z" fill="#564960"/><path d="M-.06 .2H.105" opacity=".5"/>'),
 stairs:'<path d="M-.21 .14H-.07V.03H.07V-.08H.21V-.18"/><path d="M-.23 .2H.23" opacity=".4"/>',
 slope:'<path d="M-.22 .16L.22-.16M-.22 .22H.22"/>',
 platform:'<path class="platform-floor" d="M-.25 .25H.25" stroke-width=".065"/>',
 opening:'<path d="M-.26-.08V.08M.26-.08V.08" opacity=".65"/>'
 };
 // Every glyph is centred on the physical boundary, half in each room.
 // The platform stroke stays at the bottom of the glyph, not its centre.
 // No background tile: the actual room colours remain visible on both sides.
 const rune=secret?'<path class="secret-entry-rune" d="M.29-.17l.09.1-.09.1-.09-.1Z" stroke="#e4c494"/><circle cx=".29" cy="-.07" r=".014" fill="#e4c494" stroke="none"/>':'';
 const glyph='<g class="map-connection connection-'+kind+(kind==='door'?' door-'+state:'')+(secret?' connection-secret':'')+'" transform="translate('+d.x*scale+' '+d.y*scale+') scale('+scale+')" fill="none" stroke="#d4c9e2" stroke-width=".035" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"><title>'+title+'</title>'+drawings[kind]+rune+'</g>';
 // An open gate keeps its physical frame and can also expose its actual ascent.
 return glyph+(doorState==='open'&&!secret&&!horizontal&&marker!=='door'&&ascent?ascentSymbol(ascent,scale):'');
}
// Navigation glyphs sit INSIDE the lower departure cell, near its top edge.
// Real doors keep their shared-edge geometry. Nothing here grants traversal.
// The platform glyph promises an ordinary ascent without double jump.
// Ability-gated ledges retain physical openings and terrain, never this glyph.
function ascentKind(mode){return ['platform','stairs','slope'].includes(mode)?mode:null;}
function makeAscent(lower,source,upper,landing,mode){const kind=ascentKind(mode),a=cells(lower).find(c=>c.id===source),b=cells(upper).find(c=>c.id===landing),ao=origin(lower),bo=origin(upper);if(!kind||!a||!b||ao.x+a.x!==bo.x+b.x||ao.y+a.y!==bo.y+b.y+1||!standable(lower,source)||!standable(upper,landing))return null;return {kind,mode,sourceCell:source,landingCell:landing,x:ao.x+a.x+.5,y:ao.y+a.y+.2,edgeX:ao.x+a.x+.5,edgeY:ao.y+a.y};}
function ascentMarkers(room){const out=[];for(const lower of cells(room)){const upper=cells(room).find(c=>c.x===lower.x&&c.y===lower.y-1);if(!upper)continue;const route=roomRoute(room,lower.id,upper.id),m=makeAscent(room,lower.id,room,upper.id,route?.mode);if(m)out.push(m);}return out;}
function ascentDrawing(kind){return {
 platform:'<path class="platform-floor" d="M-.25-.08H.25M-.18-.08V.09M.18-.08V.09"/>',
 stairs:'<path d="M-.24 .16H-.08V.05H.08V-.06H.24V-.17"/>',
 slope:'<path d="M-.24 .15L.24-.15"/>'
 }[kind]||'';}
function ascentSymbol(m,scale=1,internal=false){if(!m)return '';const title={platform:'平台上行',stairs:'楼梯上行',slope:'斜坡上行'}[m.kind];return '<g class="map-connection ascent-marker connection-'+m.kind+(internal?' room-ascent'+(m.kind==='platform'?' room-platform':''):'')+'" data-source-cell="'+m.sourceCell+'" data-landing-cell="'+m.landingCell+'"'+(m.kind==='platform'?' data-platform-cell="'+m.landingCell+'"':'')+' data-edge-x="'+m.edgeX+'" data-edge-y="'+m.edgeY+'" transform="translate('+m.x*scale+' '+m.y*scale+') scale('+scale*.7+')" fill="none" stroke="#d4c9e2" stroke-width=".065" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"><title>'+title+' · '+m.sourceCell+'至'+m.landingCell+'号格</title>'+ascentDrawing(m.kind)+'</g>';}
function internalPlatformSymbols(room,scale=1){return ascentMarkers(room).map(m=>ascentSymbol(m,scale,true)).join('');}
function linkAscentMarker(world,link){const a=world.zones[link.from.zone].rooms[link.from.room],b=world.zones[link.to.zone].rooms[link.to.room],d=door(a,b);if(!['up','down'].includes(d.from.direction))return null;const forward=d.from.direction==='up',route=linkRoute(world,link);if(!route||route.direction!=='both'&&route.direction!==(forward?'from_to':'to_from'))return null;const lower=forward?a:b,upper=forward?b:a,source=forward?d.from:d.to,landing=forward?d.to:d.from,m=makeAscent(lower,source.position,upper,landing.position,forward?route.mode:route.reverseMode||route.mode);return m?{...m,source:forward?link.from:link.to,target:forward?link.to:link.from,linkId:link.id}:null;}

function validatePlatforms(r,path){if(r.internalPlatforms===undefined)return;if(!Array.isArray(r.internalPlatforms)||r.internalPlatforms.length>192)fail(path+'.internalPlatforms','须为最多192个落脚单元ID的数组');const all=cells(r),seen=new Set();for(const id of r.internalPlatforms){integer(id,path+'.internalPlatforms',1,1000000);const c=all.find(c=>c.id===id);if(!c||!all.some(b=>b.x===c.x&&b.y===c.y+1))fail(path+'.internalPlatforms','平台须位于有下方相邻单元的上层落脚格');if(r.terrain&&!standable(r,id))fail(path+'.internalPlatforms','落脚平台不能是空中或实体阻挡');if(seen.has(id))fail(path+'.internalPlatforms','平台单元重复');seen.add(id);}}
function adjacent(room,id){const c=cells(room).find(c=>c.id===id);return c?cells(room).filter(d=>Math.abs(c.x-d.x)+Math.abs(c.y-d.y)===1).map(d=>d.id):[];}
const movementModes=['walk','platform','stairs','slope','double_jump','bat_flight','drop'];
const terrainTypes=['floor','platform','stairs','slope','air','wall'];
const abilities={double_jump:'二段跳',bat_flight:'蝙蝠变身'};
// Legacy horizontal floors remain usable. Vertical adjacency NEVER creates a route.
// Authored terrain is exhaustive: an unconfigured cell in an authored room is void.
function terrainAt(room,id){if(!cells(room).some(c=>c.id===id))return 'wall';return room.terrain?room.terrain[id]||'wall':(room.internalPlatforms||[]).includes(id)?'platform':'floor';}
function standable(room,id){return ['floor','platform','stairs','slope'].includes(terrainAt(room,id));}
function flagsOf(s){return s.worldState?.cycle===(s.ngPlus||1)?s.worldState.flags||{}:{};}
function modeReason(s,a,b,mode,dy){
 if(a==='wall'||b==='wall')return '实体阻挡或未配置落脚地形';
 if(mode==='bat_flight'){if(!s.explorationAbilities?.bat_flight)return '需要蝙蝠变身';if(s.explorationForm!=='bat')return '请先变为蝙蝠';return '';}
 if(a==='air'||b==='air')return '空中没有落脚点，需要实际飞行通路';
 if(mode==='double_jump'&&dy<0&&!s.explorationAbilities?.double_jump&&!(s.explorationForm==='bat'&&s.explorationAbilities?.bat_flight))return '需要二段跳';
 return '';
}
function defaultRoomRoute(room,from,to){const all=cells(room),a=all.find(c=>c.id===from),b=all.find(c=>c.id===to);if(!a||!b||!adjacent(room,from).includes(to))return null;if(a.y===b.y)return {mode:'walk'};const upper=a.y<b.y?a:b;if((room.internalPlatforms||[]).includes(upper.id))return {mode:'platform'};return null;}
function roomRoute(room,from,to){for(const r of room.routes||[]){if(r.from===from&&r.to===to)return r;if(r.bidirectional&&r.from===to&&r.to===from)return {...r,mode:r.reverseMode||r.mode,reversed:true};}if((room.routes||[]).some(r=>r.from===to&&r.to===from))return null;return defaultRoomRoute(room,from,to);}
function movementReason(s,room,from,to){const all=cells(room),a=all.find(c=>c.id===from),b=all.find(c=>c.id===to);if(!a||!b||!adjacent(room,from).includes(to))return '只能移动到共边的实际单元，不能穿过空格或斜角';const r=roomRoute(room,from,to);if(!r)return '这里没有可通行的上下路线';if(r.flag&&!flagsOf(s)[r.flag])return '通路机关尚未开启';return modeReason(s,terrainAt(room,from),terrainAt(room,to),r.mode,b.y-a.y);}
function movementTargets(s,room,from){return adjacent(room,from).filter(to=>!movementReason(s,room,from,to));}
function linkRoute(world,link){if(link.traversal)return link.traversal;const a=world.zones[link.from.zone].rooms[link.from.room],b=world.zones[link.to.zone].rooms[link.to.room],d=door(a,b);if(['left','right'].includes(d.from.direction))return {mode:'walk',direction:'both'};if(['platform','stairs','slope'].includes(link.marker))return {mode:link.marker,direction:'both'};if([a,b].some(r=>r.role==='stair'||r.type==='楼梯'))return {mode:'stairs',direction:'both'};return null;}
function linkMovementReason(s,world,link,source){const forward=refKey(link.from)===source;if(!forward&&refKey(link.to)!==source)return '不在通道起点';const route=linkRoute(world,link);if(!route)return '上下开口尚未配置实际通行路线';if(route.direction!=='both'&&route.direction!==(forward?'from_to':'to_from'))return '这是单向通路';if(route.flag&&!flagsOf(s)[route.flag])return '通路机关尚未开启';const a=world.zones[link.from.zone].rooms[link.from.room],b=world.zones[link.to.zone].rooms[link.to.room],d=door(a,b),ta=terrainAt(a,d.from.position),tb=terrainAt(b,d.to.position),dy=d.from.direction==='up'?-1:d.from.direction==='down'?1:0;return modeReason(s,forward?ta:tb,forward?tb:ta,forward?route.mode:route.reverseMode||route.mode,forward?dy:-dy);}
// Pure reachability check. No events, RNG, discovery, rewards or positions mutate.
function canReachSafety(s,world,start,linkAllowed=()=>true){const flags=flagsOf(s),seen=new Set([start]),queue=[start],connections=new Map();for(const l of world.links){const a=world.zones[l.from.zone].rooms[l.from.room],b=world.zones[l.to.zone].rooms[l.to.room],d=door(a,b),ka=refKey(l.from)+':'+d.from.position,kb=refKey(l.to)+':'+d.to.position;for(const [key,next,from,to]of [[ka,kb,l.from,l.to],[kb,ka,l.to,l.from]]){if(!connections.has(key))connections.set(key,[]);connections.get(key).push({next,l,from,to});}}
 while(queue.length){const key=queue.shift(),[z,n,c]=key.split(':').map(Number),room=world.zones[z]?.rooms[n];if(!room||room.deleted)continue;if(['入口','休息'].includes(room.type)&&standable(room,c))return true;const next=movementTargets(s,room,c).map(id=>z+':'+n+':'+id);for(const edge of connections.get(key)||[]){const target=world.zones[edge.to.zone].rooms[edge.to.room];if((edge.l.gateFlag&&!flags[edge.l.gateFlag])||(target.unlockFlag&&!flags[target.unlockFlag]))continue;if(!linkMovementReason(s,world,edge.l,refKey(edge.from))&&linkAllowed(edge.l,edge.from,edge.to))next.push(edge.next);}for(const id of next)if(!seen.has(id)){seen.add(id);queue.push(id);}}
 return false;
}
// Structure is derived from authored terrain/routes, never from exploration tint
// or the player's abilities. Rendering must not turn a jump gate into a wall.
function roomStructureEdges(room,s={}){
 const all=cells(room),byXY=new Map(all.map(c=>[pointKey(c.x,c.y),c])),out=[],flags=flagsOf(s),o=origin(room);
 const closed=r=>r?.flag&&!flags[r.flag];
 for(const a of all)for(const [dx,dy]of [[1,0],[0,1]]){
  const b=byXY.get(pointKey(a.x+dx,a.y+dy));if(!b)continue;
  const ta=terrainAt(room,a.id),tb=terrainAt(room,b.id),ab=roomRoute(room,a.id,b.id),ba=roomRoute(room,b.id,a.id);
  let kind;
  if(ta==='wall'&&tb==='wall')continue;
  if(ta==='wall'||tb==='wall')kind='wall';
  else if(!dy){if(!ab&&!ba)kind='wall';else if((!ab||closed(ab))&&(!ba||closed(ba)))kind='barrier';}
  else if(standable(room,a.id)){
   // Drop/flight and stair/slope passages are actual openings, not solid floors.
   if(ab&&['drop','bat_flight','stairs','slope'].includes(ab.mode)&&!closed(ab))continue;
   if(ba&&['stairs','slope'].includes(ba.mode)&&!closed(ba))continue;
   kind=[ab,ba].some(r=>r&&['platform','double_jump'].includes(r.mode))?'platform':'floor';
  }
  if(kind)out.push({kind,from:a.id,to:b.id,x:o.x+a.x+(dx?1:0),y:o.y+a.y+(dy?1:0),vertical:!!dx});
 }
 return out;
}
function roomStructureSymbols(room,s={},scale=1){
 return roomStructureEdges(room,s).map(e=>{
  const x=e.x*scale,y=e.y*scale,length=scale;
  const path=e.vertical?'M'+x+' '+y+'v'+length:'M'+x+' '+y+'h'+length;
  const color=e.kind==='wall'?'#d29d91':e.kind==='barrier'?'#c296d1':'#e7bf85';
  const dash=['platform','barrier'].includes(e.kind)?' stroke-dasharray="'+scale*.14+' '+scale*.07+'"':'';
  const title={floor:'承重地板',platform:'可落脚平台',wall:'实体隔墙',barrier:'机关阻隔'}[e.kind];
  const hatch=e.kind==='floor'?'<path d="M'+(x+scale*.2)+' '+y+'l'+(-scale*.05)+' '+(scale*.08)+'m'+(scale*.55)+' '+(-scale*.08)+'l'+(-scale*.05)+' '+(scale*.08)+'" opacity=".65"/>':'';
  return '<g class="room-structure structure-'+e.kind+'" data-from-cell="'+e.from+'" data-to-cell="'+e.to+'" fill="none" stroke="'+color+'" stroke-width="'+scale*.045+'" stroke-linecap="butt" pointer-events="none"><title>'+title+' · '+e.from+' / '+e.to+'号格</title><path d="'+path+'"'+dash+'/>'+hatch+'</g>';
 }).join('');
}
function validateRouteGeometry(mode,a,b,path){const dy=b.y-a.y,dx=b.x-a.x;if(Math.abs(dx)+Math.abs(dy)!==1)fail(path,'路线须沿真实共边单元，不能跳过中间净空');if(mode==='walk'&&dy)fail(path,'上下路线须配置平台、阶梯、斜坡或能力');if(['platform','double_jump'].includes(mode)&&!dy)fail(path,'跳跃路线须连接相邻上下层');if(mode==='drop'&&dy!==1)fail(path,'单向下落须向下一层');}
function validateMovement(r,path){const all=cells(r);if(r.terrain!==undefined){if(!r.terrain||typeof r.terrain!=='object'||Array.isArray(r.terrain))fail(path+'.terrain','须为稳定单元ID到地形的对象');for(const [key,type]of Object.entries(r.terrain))if(!all.some(c=>String(c.id)===key)||!terrainTypes.includes(type))fail(path+'.terrain','地形单元不存在或类型无效');if(all.some(c=>!Object.hasOwn(r.terrain,String(c.id))))fail(path+'.terrain','每个实际单元须显式配置地形');}
 if(r.routes!==undefined){if(!Array.isArray(r.routes)||r.routes.length>768)fail(path+'.routes','最多768条逐格路线');const ids=new Set(),edges=new Set();for(const [i,t]of r.routes.entries()){const p=path+'.routes.'+i;object(t,p,['id','from','to','mode','bidirectional','flag','reverseMode']);id(t.id,p+'.id');if(ids.has(t.id))fail(p,'重复路线ID');ids.add(t.id);if(!movementModes.includes(t.mode)||t.reverseMode!==undefined&&!movementModes.includes(t.reverseMode))fail(p,'未知移动方式');bool(t.bidirectional,p+'.bidirectional');const a=all.find(c=>c.id===t.from),b=all.find(c=>c.id===t.to);if(!a||!b)fail(p,'路线落脚单元不存在');validateRouteGeometry(t.mode,a,b,p);if(t.reverseMode!==undefined){if(!t.bidirectional)fail(p,'反向移动方式需要双向路线');validateRouteGeometry(t.reverseMode,b,a,p);}if(t.mode==='drop'&&t.bidirectional&&!t.reverseMode)fail(p,'下落不能反向爬升');if(t.flag!==undefined)flag(t.flag,p+'.flag');if(terrainAt(r,t.from)==='wall'||terrainAt(r,t.to)==='wall')fail(p,'路线不能穿过实体阻挡');if((t.mode!=='bat_flight'||t.reverseMode&&t.reverseMode!=='bat_flight')&&(!standable(r,t.from)||!standable(r,t.to)))fail(p,'非飞行路线两端须有真实落脚点');for(const [a,b]of [[t.from,t.to],...(t.bidirectional?[[t.to,t.from]]:[])]){const k=a+':'+b;if(edges.has(k))fail(p,'同方向路线重复');edges.add(k);}}}
}
function shapePath(room,scale=1,ox=0,oy=0){const all=cells(room),has=new Set(all.map(c=>pointKey(c.x,c.y))),edges=[];const add=(x,y,dx,dy,dir)=>edges.push({x,y,ex:x+dx,ey:y+dy,dir});for(const c of all){const {x,y}=c;if(!has.has(pointKey(x,y-1)))add(x,y,1,0,0);if(!has.has(pointKey(x+1,y)))add(x+1,y,0,1,1);if(!has.has(pointKey(x,y+1)))add(x+1,y+1,-1,0,2);if(!has.has(pointKey(x-1,y)))add(x,y+1,0,-1,3);}const starts=new Map();for(const e of edges){const k=pointKey(e.x,e.y);if(!starts.has(k))starts.set(k,[]);starts.get(k).push(e);}const paths=[];for(const first of edges){if(first.used)continue;let e=first,path='M'+(ox+e.x*scale)+' '+(oy+e.y*scale),guard=0;while(e&&!e.used&&guard++<=edges.length){e.used=true;path+='L'+(ox+e.ex*scale)+' '+(oy+e.ey*scale);if(e.ex===first.x&&e.ey===first.y)break;const next=(starts.get(pointKey(e.ex,e.ey))||[]).filter(n=>!n.used);next.sort((a,b)=>[1,0,3,2].indexOf((a.dir-e.dir+4)%4)-[1,0,3,2].indexOf((b.dir-e.dir+4)%4));e=next[0];}paths.push(path+'Z');}return paths.join('');}
function labelCell(room){const all=cells(room),cx=(room.width??room.tw/2)/2,cy=(room.height??room.th/2)/2;return [...all].sort((a,b)=>(a.x+.5-cx)**2+(a.y+.5-cy)**2-((b.x+.5-cx)**2+(b.y+.5-cy)**2)||a.id-b.id)[0];}
function normalizeCells(r){if(!Array.isArray(r.cells)||!r.cells.length)fail('cells','不能删除房间最后一格，请改用删除房间');const minX=Math.min(...r.cells.map(c=>c.x)),minY=Math.min(...r.cells.map(c=>c.y));r.x+=minX;r.y+=minY;r.cells=r.cells.map(c=>({...c,x:c.x-minX,y:c.y-minY}));r.width=Math.max(...r.cells.map(c=>c.x))+1;r.height=Math.max(...r.cells.map(c=>c.y))+1;r.nextCellId=Math.max(r.nextCellId||1,...r.cells.map(c=>c.id+1));return r;}
function validate(world,catalog){object(world,'world',['schemaVersion','revision','zones','links','history']);if(world.schemaVersion!==1)fail('world.schemaVersion','不支持的版本');if(!Array.isArray(world.zones)||world.zones.length!==9)fail('world.zones','保留9个区域');let total=0;const globalEvents=new Set(),active=[];
 for(const [z,zone]of world.zones.entries()){object(zone,'zone',['id','name','rooms']);if(zone.id!==z)fail('zone.id','区域ID必须稳定');text(zone.name,'zone.name',100);if(!Array.isArray(zone.rooms)||!zone.rooms.length||zone.rooms.length>2000)fail('zone.rooms','房间数量无效');const rooms=[];
  for(const [n,r]of zone.rooms.entries()){const path=z+':'+n;object(r,path,['id','name','x','y','width','height','type','role','depth','secretIndex','deleted','hidden','unlockFlag','defaultEvents','events','legacyGate','cells','nextCellId','endCell','internalPlatforms','terrain','routes']);if(r.id!==n)fail(path+'.id','ID须与数组位置相同；删除保留墓碑');if(r.deleted){if(n===0)fail(path,'不可删除区域入口');continue;}total++;text(r.name,path+'.name',100);integer(r.x,path+'.x',-500,500);integer(r.y,path+'.y',-500,500);integer(r.width,path+'.width',1,24);integer(r.height,path+'.height',1,36);const unitCells=cells(r);if(!unitCells.length||unitCells.length>192)fail(path,'房间需要1–192个单元');if(r.cells!==undefined){if(!Array.isArray(r.cells))fail(path+'.cells','须为单元数组');const ids=new Set(),coordinates=new Set();for(const c of r.cells){object(c,path+'.cells',['id','x','y']);integer(c.id,path+'.cell.id',1,1000000);integer(c.x,path+'.cell.x',0,r.width-1);integer(c.y,path+'.cell.y',0,r.height-1);if(ids.has(c.id)||coordinates.has(pointKey(c.x,c.y)))fail(path,'单元编号或坐标重复');ids.add(c.id);coordinates.add(pointKey(c.x,c.y));}if(Math.min(...r.cells.map(c=>c.x))!==0||Math.min(...r.cells.map(c=>c.y))!==0||Math.max(...r.cells.map(c=>c.x))+1!==r.width||Math.max(...r.cells.map(c=>c.y))+1!==r.height)fail(path,'包围尺寸须由实际单元计算');integer(r.nextCellId,path+'.nextCellId',Math.max(...r.cells.map(c=>c.id))+1,1000001);const reached=new Set([r.cells[0].id]),queue=[r.cells[0].id];while(queue.length)for(const id of adjacent(r,queue.shift()))if(!reached.has(id)){reached.add(id);queue.push(id);}if(reached.size!==r.cells.length)fail(path,'同一房间的单元必须上下左右连通，不能隔空或只斜角相接');}validatePlatforms(r,path);validateMovement(r,path);if(r.type==='入口'&&r.terrain){const spawn=[...unitCells].sort((a,b)=>b.y-a.y||a.x-b.x)[0];if(!standable(r,spawn.id))fail(path+'.terrain','入口出生点必须有可站立地形');}if(r.endCell!==undefined&&!unitCells.some(c=>c.id===r.endCell))fail(path+'.endCell','终点单元不存在');if(!types.includes(r.type))fail(path+'.type','房间类型无效');if(r.type==='入口'&&n!==0||n===0&&r.type!=='入口')fail(path,'0号房固定为入口');if(r.role!==undefined&&!['hall','stair','nave','boss','secret','passage'].includes(r.role))fail(path+'.role','不支持的房间形态');if(r.depth!==undefined)number(r.depth,path+'.depth');if(r.secretIndex!==undefined)integer(r.secretIndex,path+'.secretIndex',-1,2);if(r.type==='隐藏Boss'&&!(r.secretIndex>=0))fail(path,'隐藏Boss需配置secretIndex 0–2');if(r.hidden!==undefined)bool(r.hidden,path+'.hidden');if(r.legacyGate!==undefined)bool(r.legacyGate,path+'.legacyGate');if(r.unlockFlag!==undefined)flag(r.unlockFlag,path+'.unlockFlag');if(r.hidden&&!r.unlockFlag)fail(path,'隐藏房需要unlockFlag');if(n===0&&(r.hidden||r.unlockFlag))fail(path,'入口不可锁定');bool(r.defaultEvents,path+'.defaultEvents');if(!Array.isArray(r.events)||r.events.length>100)fail(path+'.events','事件数量无效');
  for(const [i,e]of r.events.entries()){if(globalEvents.has(e.id))fail(path,'事件ID须全局唯一：'+e.id);globalEvents.add(e.id);event(e,r,catalog,world,path+'.events.'+i);}rooms.push(r);active.push(r);
  }if(zone.rooms[0].deleted)fail('zone','入口缺失');if(zone.rooms.filter(r=>!r.deleted&&r.type==='主Boss').length>1)fail('zone','最多一个主Boss房');}
 if(total>1500)fail('world','最多1500个活动房间');if(!Array.isArray(world.links)||world.links.length>5000)fail('world.links','连接数量无效');const ids=new Set(),pairs=new Set(),regionalDoors=new Set();for(const l of world.links){object(l,'link',['id','from','to','gateFlag','marker','traversal']);if(l.marker!==undefined&&!connectionMarkers.includes(l.marker))fail('link.marker','不支持的通道标识');id(l.id,'link.id');if(ids.has(l.id))fail('link.id','重复');ids.add(l.id);ref(l.from,'link.from');ref(l.to,'link.to');const a=world.zones[l.from.zone]?.rooms[l.from.room],b=world.zones[l.to.zone]?.rooms[l.to.room];if(!a||!b||a.deleted||b.deleted||a===b)fail(l.id,'无效的连接端点');if(l.from.zone!==l.to.zone){for(const [r,z]of [[l.from,l.to.zone],[l.to,l.from.zone]]){const k=refKey(r)+'>'+z;if(regionalDoors.has(k))fail(l.id,'同一房间不能有两道通往同一区域的门；当前区域导航按目标区域寻址');regionalDoors.add(k);}}if(!touch(a,b))fail(l.id,'通道两端必须共用网格边，不能隔空传送');const pair=[refKey(l.from),refKey(l.to)].sort().join('/');if(pairs.has(pair))fail(l.id,'重复连接');pairs.add(pair);if(l.gateFlag!==undefined)flag(l.gateFlag,'link.gateFlag');if(l.traversal!==undefined){const t=l.traversal;object(t,l.id+'.traversal',['mode','direction','flag','reverseMode']);if(!movementModes.includes(t.mode)||t.reverseMode!==undefined&&!movementModes.includes(t.reverseMode)||!['both','from_to','to_from'].includes(t.direction))fail(l.id,'移动方式或方向无效');if(t.flag!==undefined)flag(t.flag,l.id+'.flag');const d=door(a,b),aa={x:a.x+d.from.column,y:a.y+d.from.row},bb={x:b.x+d.to.column,y:b.y+d.to.row};validateRouteGeometry(t.mode,t.direction==='to_from'?bb:aa,t.direction==='to_from'?aa:bb,l.id);if(t.reverseMode!==undefined){if(t.direction!=='both')fail(l.id,'反向移动方式须为双向通道');validateRouteGeometry(t.reverseMode,bb,aa,l.id);}if(t.mode==='drop'&&t.direction==='both'&&!t.reverseMode)fail(l.id,'下落不能双向');if((t.mode!=='bat_flight'||t.reverseMode&&t.reverseMode!=='bat_flight')&&(!standable(a,d.from.position)||!standable(b,d.to.position)))fail(l.id,'非飞行通道两端须可落脚');if(terrainAt(a,d.from.position)==='wall'||terrainAt(b,d.to.position)==='wall')fail(l.id,'通道不能穿过实体阻挡');}}
 const occupied=new Map();for(const z of world.zones)for(const r of z.rooms.filter(r=>!r.deleted))for(const c of cells(r)){const k=pointKey(r.x+c.x,r.y+c.y),owner=occupied.get(k);if(owner)fail(z.id+':'+r.id,'单元与房间'+owner+'重叠');occupied.set(k,z.id+':'+r.id);}
 return world;
}
function apply(world,operations){const next=JSON.parse(JSON.stringify(world));if(!Array.isArray(operations)||!operations.length||operations.length>200)fail('operations','每批1–200个操作');const room=(z,n)=>{integer(z,'zone',0,8);integer(n,'room',0,1999);const r=next.zones[z]?.rooms[n];if(!r||r.deleted)fail('room','房间不存在');return r;};
 for(const op of operations){const keys={add_room:['op','zone','value'],update_room:['op','zone','room','patch'],delete_room:['op','zone','room'],upsert_event:['op','zone','room','value'],delete_event:['op','zone','room','id'],connect:['op','value'],disconnect:['op','id'],add_cell:['op','zone','room','value'],remove_cell:['op','zone','room','cell']}[op?.op];object(op,'operation',keys||['op']);if(op.op==='add_room'){integer(op.zone,'zone',0,8);const rooms=next.zones[op.zone].rooms;object(op.value,'value',['name','x','y','width','height','type','role','depth','secretIndex','hidden','unlockFlag','defaultEvents','events','legacyGate','cells','nextCellId','endCell','internalPlatforms','terrain','routes']);rooms.push({width:1,height:1,type:'通道',role:'hall',defaultEvents:false,events:[],...op.value,id:rooms.length});if(op.value.cells)normalizeCells(rooms.at(-1));if(!op.value.terrain)rooms.at(-1).terrain=Object.fromEntries(cells(rooms.at(-1)).map(c=>[c.id,'air']));}
 else if(op.op==='update_room'){const r=room(op.zone,op.room);object(op.patch,'patch',['name','x','y','width','height','type','role','depth','secretIndex','hidden','unlockFlag','defaultEvents','legacyGate','endCell','internalPlatforms','terrain','routes']);if(r.cells&&(['width','height'].some(k=>op.patch[k]!==undefined&&op.patch[k]!==r[k])))fail('patch','自由形状的尺寸由格子决定，请使用add_cell/remove_cell');if(!r.cells&&['width','height'].some(k=>op.patch[k]!==undefined&&op.patch[k]!==r[k])){const width=op.patch.width??r.width,height=op.patch.height??r.height;integer(width,'width',1,24);integer(height,'height',1,36);const old=cells(r),kept=old.filter(c=>c.x<width&&c.y<height);if(r.events.some(e=>!kept.some(c=>c.id===e.cell)))fail('resize','请先移动或删除将被移除单元上的事件');r.nextCellId??=Math.max(...old.map(c=>c.id))+1;r.cells=kept;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(!r.cells.some(c=>c.x===x&&c.y===y))r.cells.push({id:r.nextCellId++,x,y});if(r.endCell&&!r.cells.some(c=>c.id===r.endCell))delete r.endCell;}Object.assign(r,op.patch);if(r.internalPlatforms&&!Object.hasOwn(op.patch,'internalPlatforms'))r.internalPlatforms=r.internalPlatforms.filter(id=>{const c=cells(r).find(c=>c.id===id);return c&&cells(r).some(b=>b.x===c.x&&b.y===c.y+1);});if(r.endCell===null)delete r.endCell;if(r.unlockFlag===null)delete r.unlockFlag;}
 else if(op.op==='add_cell'||op.op==='remove_cell'){const r=room(op.zone,op.room);r.cells=cells(r).map(c=>({...c}));r.nextCellId??=Math.max(...r.cells.map(c=>c.id))+1;
 if(op.op==='add_cell'){object(op.value,'value',['x','y']);integer(op.value.x,'value.x',-500,500);integer(op.value.y,'value.y',-500,500);if(cellAt(r,op.value.x,op.value.y))fail('cell','该格已属于此房间');r.cells.push({id:r.nextCellId++,x:op.value.x-r.x,y:op.value.y-r.y});}
 else{integer(op.cell,'cell',1,1000000);if(!r.cells.some(c=>c.id===op.cell))fail('cell','单元不存在');if(r.events.some(e=>e.cell===op.cell))fail('cell','请先删除或移动该单元上的事件');if(r.cells.length===1)fail('cell','不能删除最后一格，请删除整个房间');r.cells=r.cells.filter(c=>c.id!==op.cell);if(r.endCell===op.cell)delete r.endCell;}
 normalizeCells(r);if(r.terrain){const ids=new Set(cells(r).map(c=>String(c.id)));r.terrain=Object.fromEntries(cells(r).map(c=>[c.id,r.terrain[c.id]||'air']));if(r.routes)r.routes=r.routes.filter(t=>ids.has(String(t.from))&&ids.has(String(t.to)));}if(r.internalPlatforms)r.internalPlatforms=r.internalPlatforms.filter(id=>{const c=cells(r).find(c=>c.id===id);return c&&cells(r).some(b=>b.x===c.x&&b.y===c.y+1);});
 if(op.op==='remove_cell')next.links=next.links.filter(l=>!(l.from.zone===op.zone&&l.from.room===op.room||l.to.zone===op.zone&&l.to.room===op.room)||touch(next.zones[l.from.zone].rooms[l.from.room],next.zones[l.to.zone].rooms[l.to.room]));
 }
 else if(op.op==='delete_room'){const r=room(op.zone,op.room);if(r.id===0)fail('room','不能删除入口');r.deleted=true;r.events=[];next.links=next.links.filter(l=>!(l.from.zone===op.zone&&l.from.room===op.room||l.to.zone===op.zone&&l.to.room===op.room));}
 else if(op.op==='upsert_event'){const r=room(op.zone,op.room);const at=r.events.findIndex(e=>e.id===op.value?.id);if(at<0)r.events.push(op.value);else r.events[at]=op.value;}
 else if(op.op==='delete_event'){const r=room(op.zone,op.room),at=r.events.findIndex(e=>e.id===op.id);if(at<0)fail('event','事件不存在');r.events.splice(at,1);}
 else if(op.op==='connect'){const at=next.links.findIndex(l=>l.id===op.value?.id);if(at<0)next.links.push(op.value);else next.links[at]=op.value;}
 else if(op.op==='disconnect'){const at=next.links.findIndex(l=>l.id===op.id);if(at<0)fail('link','连接不存在');next.links.splice(at,1);}
 else fail('operation.op','未支持的操作：'+op.op);
 }return next;
}
// Current display names are independent of historical map/save identities.
function currentNames(world){return {...world,zones:world.zones.map(zone=>zone.id!==0?zone:{...zone,name:'月下回廊',rooms:zone.rooms.map(room=>({...room,name:room.name.replace(/^皇城回廊(?= ·|$)/,'月下回廊')}))})};}
function compile(world,deferLinearRows){world=currentNames(world);return world.zones.map(zone=>{
 const survey=typeof deferLinearRows==='function'&&deferLinearRows(zone.id);
 const nodes=zone.rooms.map(r=>({...r,...(r.terrain||r.routes?{cells:survey&&r.cells===undefined&&r.height===1&&Number.isSafeInteger(r.width)&&r.width>0?new LinearRow(r.width):cells(r).map(c=>({...c}))}:{}),gridX:r.x,gridY:r.y,tx:r.x*2,ty:r.y*2,tw:r.width*2,th:r.height*2,x:r.x*44+2,y:r.y*44+2,w:r.width*44-4,h:r.height*44-4,exits:[],connections:{}}));const live=nodes.filter(r=>!r.deleted),x=Math.min(...live.map(r=>r.tx*22)),y=Math.min(...live.map(r=>r.ty*22));return {z:zone.id,name:zone.name,color:['#9690c9','#8e9ac2','#b396b7','#b0a08b','#b88b9e','#719fad','#81aa9d','#aaa079','#b8a17d'][zone.id],nodes,bossId:nodes.find(r=>!r.deleted&&r.type==='主Boss')?.id,secretIds:nodes.filter(r=>!r.deleted&&r.type==='隐藏Boss').map(r=>r.id),edges:[],bounds:{x,y,w:Math.max(...live.map(r=>(r.tx+r.tw)*22))-x,h:Math.max(...live.map(r=>(r.ty+r.th)*22))-y}};});}
return {resolveRoom,currentNames,types,eventTypes,itemEffects,validate,apply,compile,reward,item,touch,refKey,cells,ordered,cellAt,adjacent,contacts,door,shapePath,labelCell,origin,connectionMarkers,connectionSymbol,connectionStatus,isSecretConnection,internalPlatformSymbols,ascentKind,ascentMarkers,ascentDrawing,ascentSymbol,linkAscentMarker,movementModes,terrainTypes,abilities,terrainAt,standable,roomRoute,roomStructureEdges,roomStructureSymbols,movementReason,movementTargets,linkRoute,linkMovementReason,canReachSafety};
});
