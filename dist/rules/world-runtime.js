(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.installWorldRuntime=factory;})(typeof globalThis!=='undefined'?globalThis:this,function(G){
'use strict';if(G.world)return G;
const R=typeof module==='object'&&module.exports?require('./world-rules.js'):globalThis.EclipseWorldRules;
if(typeof module==='object'&&module.exports)require('./item-defaults.js');
const defaults=globalThis.EclipseItemDefaults;
const copy=v=>JSON.parse(JSON.stringify(v)),no=reason=>({ok:false,reason}),ok=v=>({ok:true,...v}),H=G._hooks;
let world=null,compiledWorld=null;
function currentData(s){return s.worldState?.cycle===(s.ngPlus||1)?s.worldState:null;}
function data(s){if(!currentData(s))s.worldState={cycle:s.ngPlus||1,flags:{},receipts:{},inventory:{},visit:0};return s.worldState;}
function presentation(s){return s.worldState?.cycle===(s.ngPlus||1)?s.worldState.presentations?.[0]||null:null;}
function flowSnapshot(s,e){const room=compiledWorld?.[s.zone]?.nodes[s.node],events=copy((room?.events||[e]).filter(v=>['dialogue','encounter'].includes(v.type)&&v.cell===e.cell)),equipmentData={};for(const v of events)for(const l of v.lines||[])for(const f of l.effects||[])if(f.type==='give_equipment')equipmentData[f.equipmentId]=copy(G.getContent().equipment[f.equipmentId]);return {events,equipmentData};}
// Freeze the continuation when the encounter is queued, before opening effects can win.
function victorySnapshot(s,e,flow){
 if(!e.onVictory)return null;
 const snapshot=copy(flow||flowSnapshot(s,e));
 const {dialogueId,equipmentId}=e.onVictory;
 const dialogue=snapshot.events.find(v=>v.id===dialogueId);
 if(equipmentId)snapshot.equipmentData[equipmentId]=copy(G.getContent().equipment[equipmentId]);
 return {encounterId:e.id,zone:s.zone,node:s.node,dialogue,equipmentId,flow:snapshot};
}
function resumeVictory(s){
 const d=data(s),pending=d.victoryPending;
 if(!pending)return;
 const {encounterId,dialogue,equipmentId,flow}=pending;
 const claim='story_victory_equipment_'+encounterId;
 const scene={...dialogue,lines:[...dialogue.lines]};
 if(equipmentId&&!s.permanent[claim]){
  scene.lines.unshift({speaker:'',text:'',effects:[{type:'give_equipment',equipmentId}],rewardPopup:true});
 }
 d.receipts[scene.id]={status:'done',type:'dialogue'};
 // Present owns the existing full-warehouse retry and equipment reveal.
 const shown=present(s,scene,{},flow,scene.lines.length>dialogue.lines.length?claim:null,pending);
 delete d.victoryPending;
 return shown;
}
function present(s,e,last,flow,claim,origin=s){const d=data(s);d.presentations??=[];d.presentationSeq=(d.presentationSeq||0)+1;const scene={receiptId:'scene_'+d.presentationSeq,eventId:e.id,hideNarrator:e.type==='chest',title:e.name||({dialogue:'剧情事件',chest:'发现宝箱',item:'获得物品',heal:'恢复生命'}[e.type]||'调查结果'),lines:copy(e.type==='dialogue'?e.lines:[{speaker:'',text:last.text}]),cast:copy(e.cast||[]),background:e.background||null,zone:origin.zone,node:origin.node,completeFlag:e.completeFlag||null,index:0};if(e.type==='dialogue'){Object.assign(scene,{cell:e.cell,nextEvent:copy(e.nextEvent||null),choices:copy(e.choices||[]),effectScope:e.once?e.id:e.id+':visit'+(d.receipts[e.id]?.visit||0),flow:copy(flow||flowSnapshot(s,e))});if(claim)scene.victoryEquipmentClaim=claim;}d.presentations.push(scene);if(d.presentations[0]===scene)applyLineEffects(s,scene,0);return scene;}
function presentGenerated(s,event){if(!['inscription','treasure','room-treasure'].includes(event.kind))return;const text=event.kind==='inscription'?'调查铭文，获得 '+event.gold+' G。':event.kind==='room-treasure'?'获得 '+event.gold+' G、治疗药剂、魂晶与装备。':'发现宝箱，获得 '+event.gold+' G。';present(s,{id:'generated_'+s.zone+'_'+s.node+'_'+event.position,type:['treasure','room-treasure'].includes(event.kind)?'chest':'system',name:event.kind==='inscription'?'调查铭文':'发现宝箱'},{text});}
// Reading an automatic entrance scene resolves its otherwise empty stop, not other authored content.
function settleStartCell(s){const d=s.worldState,room=compiledWorld?.[0]?.nodes[0],p=s.roomExploration?.rooms?.['0:0'];if(!d||d.cycle!==(s.ngPlus||1)||!room||room.type!=='入口'||!p)return;for(const e of room.events||[]){if(e.trigger!=='game_start'||d.receipts[e.id]?.status!=='done'||(e.completeFlag&&!d.flags[e.completeFlag])||d.presentations?.some(v=>v.eventId===e.id)||p.events[e.cell]||!p.visited?.[e.cell])continue;if(candidates(s,room,{...p,position:e.cell}).length)continue;p.events[e.cell]={kind:'quiet',status:'done',position:e.cell,completedBy:e.id};}}
function transaction(s,run,backup=copy(s)){try{return run();}catch(e){for(const k of Object.keys(s))delete s[k];Object.assign(s,backup);return no('剧情执行失败，已恢复：'+e.message);}}
function rewardWait(s){const scene=presentation(s);return !!scene?.rewardReceipts?.some(id=>s.cardRewards?.some(r=>r.receiptId===id));}
function tutorial(s){const t=data(s).equipmentTutorial;return t?.status==='active'?t:null;}
function actionLockReason(s){return presentation(s)?'请先阅读当前事件':data(s).flowPending?'请先完成当前互动':tutorial(s)?'请先完成装备教学':'';}
function movementReason(s){return actionLockReason(s);}
function applyLineEffects(s,scene,index){const line=scene.lines[index],d=data(s);if(!line?.effects)return true;d.lineEffects??={};for(const [j,effect]of line.effects.entries()){const key=scene.effectScope+':'+index+':'+j;if(d.lineEffects[key])continue;if(effect.type==='set_flag')d.flags[effect.flag]=true;else if(effect.type==='give_equipment'){const template=scene.flow?.equipmentData?.[effect.equipmentId];if(!template)throw Error('剧情装备模板缺失');if(s.items.length>=G.gearCapacity){scene.capacityBlocked=effect.equipmentId;return false;}const gear={...copy(template),uid:'gear_'+s.nextItemId++,quality:'common',tier:template.minTier??s.zone,templateId:template.id,upgrade:0},before=new Set((s.cardRewards||[]).map(r=>r.receiptId));G.giveGear(s,gear);if(!s.items.some(v=>v.uid===gear.uid))throw Error('装备未能放入仓库');d.storyEquipment??={};d.storyEquipment[effect.equipmentId]=gear.uid;scene.rewardReceipts=[...(scene.rewardReceipts||[]),...(s.cardRewards||[]).filter(r=>!before.has(r.receiptId)).map(r=>r.receiptId)];scene.rewardIndex=index;}else throw Error('不支持的剧情效果');if(index===0&&scene.victoryEquipmentClaim)s.permanent[scene.victoryEquipmentClaim]=true;d.lineEffects[key]=true;}delete scene.capacityBlocked;return true;}
function readDone(s,e){return !!(data(s).completedDialogs?.[e.id]||(e.completeFlag&&data(s).flags[e.completeFlag]));}
function finishPresentation(s,scene){const d=data(s);G.world.onRead?.(s,scene);if(scene.completeFlag)d.flags[scene.completeFlag]=true;d.completedDialogs??={};d.completedDialogs[scene.eventId]=true;d.presentations.shift();if(scene.nextEvent)d.flowPending={zone:scene.zone,node:scene.node,cell:scene.cell,nextEvent:copy(scene.nextEvent),flow:copy(scene.flow)};settleStartCell(s);const next=presentation(s);if(next)applyLineEffects(s,next,next.index||0);else if(d.flowPending)pumpFlow(s);else resumeStories(s);return ok({finished:true});}
function advancePresentation(s,receiptId){return transaction(s,()=>{const scene=presentation(s);if(!scene||scene.receiptId!==receiptId)return no('剧情已切换，请重新读取');if(rewardWait(s)||scene.capacityBlocked)return no('请先领取剧情装备');if(scene.index+1<scene.lines.length){scene.index++;applyLineEffects(s,scene,scene.index);return ok({finished:false});}if(scene.choices?.length)return no('请选择回应');return finishPresentation(s,scene);});}
function choosePresentation(s,receiptId,choiceId){return transaction(s,()=>{const scene=presentation(s),choice=scene?.choices?.find(v=>v.id===choiceId);if(!scene||scene.receiptId!==receiptId||scene.index!==scene.lines.length-1||rewardWait(s)||scene.capacityBlocked||!choice)return no('当前没有这个剧情选择');const d=data(s);d.choiceReceipts??={};if(d.choiceReceipts[scene.eventId])return no('选择已确认');if(choice.equipmentTutorial){const uid=d.storyEquipment?.[choice.equipmentTutorial],gear=s.items.find(g=>g.uid===uid&&g.templateId===choice.equipmentTutorial);if(!gear)throw Error('教学武器尚未获得');d.equipmentTutorial={status:'active',equipmentId:choice.equipmentTutorial,uid,step:'open_equipment'};}if(choice.flag)d.flags[choice.flag]=true;d.choiceReceipts[scene.eventId]={id:choice.id,label:choice.label};if(choice.nextEvent)scene.nextEvent=copy(choice.nextEvent);return finishPresentation(s,scene);});}
function tutorialAction(s,action){
 const t=tutorial(s);
 if(!t||presentation(s)||s.battle||s.gameOver)return no('当前没有可进行的教学');
 if(action.type==='open'&&t.step==='open_equipment')t.step='choose_weapon';
 else if(action.type==='slot'&&action.slot==='weapon'&&action.choosing&&t.step==='choose_weapon')t.step='choose_item';
 else if(action.type==='pick'&&action.uid===t.uid&&t.step==='choose_item')t.step='equip';
 else return no('请按提示完成当前操作');
 return ok({step:t.step});
}
function pumpFlow(s){const d=data(s),pending=d.flowPending;if(!pending||presentation(s)||s.battle||s.gameOver)return;const room=compiledWorld?.[pending.zone]?.nodes[pending.node],p=s.roomExploration?.rooms[pending.zone+':'+pending.node];if(s.zone!==pending.zone||s.node!==pending.node||p?.position!==pending.cell)return;let target=pending.flow.events.find(e=>e.id===pending.nextEvent.id);for(let guard=0;target&&guard<100;guard++){if(target.type==='encounter'&&receipt(s,target,p)){delete d.flowPending;return;}if(readDone(s,target)){if(target.nextEvent){pending.nextEvent=copy(target.nextEvent);target=pending.flow.events.find(e=>e.id===pending.nextEvent.id);continue;}delete d.flowPending;return;}if(!condition(s,target.condition))return;if(pending.nextEvent.mode==='investigate')return;const flow=copy(pending.flow);delete d.flowPending;const result=inspect(s,{...room,events:[target],defaultEvents:false},p,target.trigger||'investigate',flow);if(!result?.ok)throw Error(result?.reason||'剧情接续失败');if(target.type==='encounter'&&result.event?.status==='pending')result.event.autoStart=true;return;}if(!target)throw Error('剧情接续目标缺失');}
function resumeRewards(s){return transaction(s,()=>{const scene=presentation(s);if(!scene||rewardWait(s)||scene.capacityBlocked)return no('当前无需继续剧情');if(scene.rewardReceipts){const skip=scene.rewardIndex===scene.index&&scene.lines[scene.index].rewardPopup;delete scene.rewardReceipts;delete scene.rewardIndex;if(skip){if(scene.index+1<scene.lines.length){scene.index++;applyLineEffects(s,scene,scene.index);}else if(!scene.choices?.length)return finishPresentation(s,scene);}}return ok();});}
// Explicit bootstrap/save-load recovery only: drawing never grants or starts a chain.
function resumeStories(s){return resumeStoriesWithBackup(s,copy(s));}
// Only the confirmed last hit may omit the rollback snapshot. No setters, lazy
// room resolution or save migration here: uncertainty must enter the transaction.
function emptyVictoryContinuation(s){
 const d=currentData(s),x=s.roomExploration,win=s.lastBattle;
 if(s.battle||s.gameOver||win?.outcome!=='win'||win.pendingConfirmation!==false||win.aftermath!=null||
    !Number.isSafeInteger(s.ngPlus)||s.ngPlus<1||!d||x?.version!==1||x.cycle!==d.cycle)return false;
 const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 if(!record(d.flags)||!record(d.receipts)||!record(d.inventory)||!record(x.rooms)||
    !Array.isArray(s.cardRewards)||!Number.isSafeInteger(s.zone)||!Number.isSafeInteger(s.node))return false;
 // A presentation owns all pending choices, story-reward receipts and capacity
 // retries. Ordinary cardRewards are already granted; settle() still displays them.
 // Victory/flow snapshots may belong to a different area, so check them first.
 if((d.presentations!=null&&(!Array.isArray(d.presentations)||d.presentations.length))||
    d.flowPending!=null||d.victoryPending!=null||
    (d.equipmentTutorial!=null&&d.equipmentTutorial.status!=='done'))return false;
 const room=compiledWorld?.[s.zone]?.nodes?.[s.node],p=x.rooms[s.zone+':'+s.node];
 if(!room||room.id!==s.node||room.deleted||!Array.isArray(room.events)||p?.cellVersion!==2||
    !Number.isSafeInteger(p.total)||p.total<1||!Number.isSafeInteger(p.position)||p.position<1)return false;
 // Saves omit derived cellOrder. Check the compiled geometry without resolving
 // deferred rows or assuming a shaped room's cell IDs are consecutive.
 if(p.shaped){
  const cells=room.cells;
  if(!Array.isArray(cells)||cells.length!==p.total||
     (p.cellOrder!=null&&(!Array.isArray(p.cellOrder)||!p.cellOrder.includes(p.position)))||
     (cells[p.position-1]?.id!==p.position&&!cells.some(c=>c?.id===p.position)))return false;
 }else if(p.position>p.total)return false;
 // Compiled (not raw) events include generated district objectives such as 158.
 // Even completed, ineligible or non-dialogue authored events use the old path.
 for(const event of room.events)if(!Number.isSafeInteger(event?.cell)||event.cell<1||event.cell===p.position)return false;
 return true;
}
function resumeAfterVictory(s){return emptyVictoryContinuation(s)?ok():resumeStories(s);}
function resumeStoriesWithBackup(s,backup){return transaction(s,()=>{if(s.battle||s.gameOver||s.lastBattle?.pendingConfirmation)return no('当前不能接续剧情');if(presentation(s)){resumeRewards(s);return ok();}if(tutorial(s))return ok();if(resumeVictory(s))return ok();if(data(s).flowPending){pumpFlow(s);return ok();}const room=compiledWorld?.[s.zone]?.nodes[s.node],p=s.roomExploration?.rooms[s.zone+':'+s.node];if(!room||!p)return ok();for(const e of room.events||[]){if(e.cell!==p.position||!readDone(s,e))continue;if(e.recoverIncomplete&&e.choices&&!data(s).choiceReceipts?.[e.id]){const scene=present(s,e,{});for(let i=0;i<scene.lines.length;i++){scene.index=i;if(!applyLineEffects(s,scene,i)||rewardWait(s))break;}return ok({recovered:true});}if(e.nextEvent){data(s).flowPending={zone:s.zone,node:s.node,cell:p.position,nextEvent:copy(e.nextEvent),flow:flowSnapshot(s,e)};pumpFlow(s);if(presentation(s)||data(s).flowPending)return ok();}}return ok();},backup);}
function items(s){return s.battle?.itemData||G.getContent().items||defaults;}
function condition(s,c={}){const d=currentData(s);return (!c.flag||d?.flags?.[c.flag])&&(!c.notFlag||!d?.flags?.[c.notFlag])&&(!c.minLevel||s.lv>=c.minLevel)&&(!c.item||(c.item.id==='healing_potion'?s.potions:(d?.inventory?.[c.item.id]||0))>=c.item.amount);}
function receipt(s,e,p){const r=currentData(s)?.receipts?.[e.id];return r&&(e.once||r.visit===(p?.worldVisit||0))?r:null;}
function victoryAt(s,z,n,cell){
 const event=s.roomExploration?.rooms[z+':'+n]?.events?.[cell];
 return !!s.cleared?.[z+':'+n]&&event?.kind==='encounter'&&event.status==='done';
}
function candidates(s,room,p,trigger='investigate'){return (room.events||[]).filter(e=>(!e.afterVictory||victoryAt(s,s.zone,room.id,e.cell))&&e.cell===p.position&&(e.trigger||'investigate')===trigger&&condition(s,e.condition)&&!receipt(s,e,p));}
function unresolved(s,room,p){return !!currentData(s)?.flowPending||candidates(s,room,p).length>0;}
function optionalInvestigation(event){return event.type==='chest'||event.type==='dialogue';}
function requiresInvestigation(s,room,p){return !!currentData(s)?.flowPending||candidates(s,room,p).some(e=>!optionalInvestigation(e));}
function hasUnopenedChest(s,room,p){
 return (room.events||[]).some(e=>e.type==='chest'&&e.chance>0&&condition(s,e.condition)&&!receipt(s,e,p));
}
// Called only by a real arrival/move, never by rendering, loading or investigation.
function enterCell(s,room,p){
 if(presentation(s)||s.battle||s.gameOver)return null;
 const backup=copy(s);
 try{
  // Resume is the first operation on this state, so both rollbacks start here.
  const resumed=resumeStoriesWithBackup(s,backup);
  if(!resumed.ok)return resumed;
  if(presentation(s))return ok({event:p.events[p.position],position:p.position});
  if(!candidates(s,room,p,'cell_enter').length)return null;
  return inspect(s,room,p,'cell_enter');
 }catch(e){for(const k of Object.keys(s))delete s[k];Object.assign(s,backup);return no('进入格子事件失败，已恢复：'+e.message);}
}
function grant(s,reward){if(reward.kind==='card'&&G.retiredMaterial(reward.id))return false;const content=s.battle?{...G.getContent(),cards:s.battle.cardData,equipment:s.battle.equipmentData||G.getContent().equipment,items:items(s)}:{...G.getContent(),items:items(s)};R.reward({kind:reward.kind,...(reward.id?{id:reward.id}:{}),amount:reward.amount},content);if(reward.kind==='card'&&G.canAcquireCardDrop&&!G.canAcquireCardDrop(s,reward.id))return false;const n=reward.amount;switch(reward.kind){case'gold':s.gold+=n;break;case'material':s.materials+=n;break;case'potion':s.potions+=n;break;case'card':{const r=G.grantCard(s,reward.id,n);if(r&&!r.ok)throw Error(r.reason);break;}case'equipment':{const template=content.equipment[reward.id];for(let i=0;i<n;i++)G.giveGear(s,{...copy(template),uid:'gear_'+s.nextItemId++,quality:'common',tier:template.minTier??s.zone,templateId:template.id,upgrade:0});break;}case'item':if(reward.id==='healing_potion')s.potions+=n;else data(s).inventory[reward.id]=(data(s).inventory[reward.id]||0)+n;break;default:throw Error('未支持的奖励');}G.log(s,'获得 '+(reward.id?G.getContent()[{card:'cards',equipment:'equipment',item:'items'}[reward.kind]]?.[reward.id]?.name||reward.id:{gold:'金币',material:'魂晶',potion:'治疗药剂'}[reward.kind])+' ×'+n);}
function inspect(s,room,p,trigger='investigate',flow=null,automatic=false){if(presentation(s))return no('请先阅读当前事件');if(tutorial(s))return no('请先完成装备教学');const pending=data(s).flowPending;if(pending&&trigger==='investigate'){if(automatic)return ok({position:p.position});if(s.zone!==pending.zone||s.node!==pending.node||p.position!==pending.cell)return no('请回到剧情调查位置');const target=pending.flow.events.find(e=>e.id===pending.nextEvent.id);if(pending.nextEvent.mode!=='investigate'||!target||!condition(s,target.condition))return no('当前剧情尚不能调查');flow=copy(pending.flow);room={...room,events:[target],defaultEvents:false};delete data(s).flowPending;}const eligible=candidates(s,room,p,trigger),list=automatic?eligible.filter(e=>!optionalInvestigation(e)):eligible;
 if(automatic&&eligible.length&&!list.length)return ok({position:p.position});
 let last=null;
 for(const e of list){if(e.type==='encounter'&&presentation(s))break;const d=data(s),r={status:'done',visit:p.worldVisit||0,type:e.type};if(e.chance<1&&G.rng(s)>=e.chance){r.status='miss';d.receipts[e.id]=r;continue;}
 if(e.type==='encounter'){r.status='pending';if(e.onVictory)r.victory=victorySnapshot(s,e,flow);d.receipts[e.id]=r;const event=p.events[p.position]={kind:'encounter',status:'pending',position:p.position,worldEventId:e.id,monsters:copy(e.monsters),name:e.name};p.last={...event};G.log(s,(e.name||'前方出现敌影')+'。');return ok({event,position:p.position});}
 if(e.type==='chest'||e.type==='item'){const awarded=e.rewards.filter(v=>grant(s,v)!==false);last={kind:'world-reward',text:(e.name|| (e.type==='chest'?'发现宝箱':'获得物品'))+(awarded.length?'：':'：暂无可领取奖励')+awarded.map(v=>(v.id?G.getContent()[{card:'cards',equipment:'equipment',item:'items'}[v.kind]]?.[v.id]?.name||v.id:{gold:'金币',material:'魂晶',potion:'药剂'}[v.kind])+' ×'+v.amount).join('、')};}
 else if(e.type==='dialogue'){last={kind:'world-dialogue',lines:copy(e.lines),text:e.lines.map(l=>(l.speaker?l.speaker+'：':'')+l.text).join('\n')};for(const line of e.lines)G.log(s,(line.speaker?line.speaker+'：':'')+line.text);}
 else if(e.type==='set_flag'||e.type==='unlock_route'){d.flags[e.flag]=true;last={kind:'world-unlock',text:e.name|| (e.type==='unlock_route'?'封印解除，通路已开启。':'机关已启动。')};}
 else if(e.type==='reveal_room'){const room=world?.zones[e.target.zone]?.rooms[e.target.room];if(!room?.unlockFlag)throw Error('隐藏房配置已失效');d.flags[room.unlockFlag]=true;last={kind:'world-unlock',text:e.name||'发现隐藏房间。'};}
 else if(e.type==='learn_ability'){learnAbility(s,e.ability);last={kind:'world-unlock',text:'获得探索能力：'+R.abilities[e.ability]};}
 else if(e.type==='heal'){const n=Math.round((e.amount||0)+s.maxhp*(e.ratio||0));s.hp=Math.min(s.maxhp,s.hp+n);last={kind:'world-heal',text:'恢复 '+n+' 点生命。'};}
 else throw Error('未实现的地图效果：'+e.type);
 d.receipts[e.id]=r;if(last)present(s,e,last,flow);if(last?.text&&e.type!=='dialogue')G.log(s,last.text);
 }
 // Explicit events coexist with optional legacy exploration. A pending encounter
 // gets its own receipt, and remaining events resume on the next investigate.
 if(trigger==='investigate'&&room.defaultEvents!==false&&!last){
  if(automatic&&list.length<eligible.length)return ok({position:p.position});
  return null;
 }
 if(trigger==='game_start')return ok({event:last,position:p.position});
 const previous=p.events[p.position];if(!previous||(last&&previous.status!=='unopened'))p.events[p.position]={kind:last?.kind||'quiet',status:'done',position:p.position,...last};p.last=last||{kind:'retraced',position:p.position};return ok({event:p.events[p.position],position:p.position});
}
// Only explicitly fresh games are eligible; loading an established save never inserts a prologue.
function beginGame(s){data(s).startPending=true;return s;}
function startEvents(s){if(!s.worldState?.startPending||s.battle||s.gameOver||s.lastBattle?.pendingConfirmation||presentation(s)||s.zone!==0||s.node!==0)return no('当前无需启动开场');const room=compiledWorld?.[0]?.nodes[0];if(!room)return no('地图尚未读取');const p=G.exploration.record(s,room);if(!candidates(s,room,p,'game_start').length)return no('尚无可用开场');const backup=copy(s);try{const r=inspect(s,room,p,'game_start');if(r?.ok)data(s).startPending=false;return r;}catch(e){for(const k of Object.keys(s))delete s[k];Object.assign(s,backup);return no('开场事件失败，已恢复：'+e.message);}}
function learnAbility(s,id){if(!R.abilities[id])throw Error('未知探索能力');s.explorationAbilities??={};const fresh=!s.explorationAbilities[id];s.explorationAbilities[id]=true;if(fresh)G.log(s,'获得探索能力「'+R.abilities[id]+'」');return fresh;}
function rawTravelReason(s,from,to){if(G.chapterOne?.active(s)&&typeof to==='string'&&!to.startsWith('0:'))return '先击败外墙的裂城兽';const lock=movementReason(s);if(lock)return lock;if(!world)return '';const link=world.links.find(l=>[R.refKey(l.from),R.refKey(l.to)].includes(from)&&[R.refKey(l.from),R.refKey(l.to)].includes(to));if(!link)return '没有实际连接通道';const [z,n]=to.split(':').map(Number),[sourceZone]=from.split(':').map(Number),r=world.zones[z]?.rooms[n],flags=s.worldState?.cycle===(s.ngPlus||1)?s.worldState.flags||{}:{};if(!r||r.deleted)return '房间已移除';if(z!==sourceZone){const returning=Object.keys(s.visited||{}).some(k=>k.startsWith(z+':')),required=z===0?null:G.REGION_KEYS[z-1],boss=world.zones[sourceZone].rooms.find(r=>!r.deleted&&r.type==='主Boss');if(!returning&&required&&!G.hasRegionMark(s,required))return '需要区域印记「'+G.REGION_MARKS[required].name+'」';if(!returning&&boss&&!s.bosses?.[sourceZone+':'+boss.id])return '先击败本区领主';}if(r.unlockFlag&&!flags[r.unlockFlag])return '通道尚未开启';if(link.gateFlag&&!flags[link.gateFlag])return '通道封印尚未解除';return legacyGate(s,z,r)||R.linkMovementReason(s,world,link,from);}
function safeFrom(s,key){return R.canReachSafety(s,world,key,(_l,from,to)=>!rawTravelReason(s,R.refKey(from),R.refKey(to)));}
function stepSafetyReason(s,room,from,to){if(!world)return '';const a=R.cells(room).find(c=>c.id===from),b=R.cells(room).find(c=>c.id===to),route=R.roomRoute(room,from,to);return a&&b&&b.y>a.y&&['drop','double_jump'].includes(route?.mode)&&!safeFrom(s,s.zone+':'+room.id+':'+to)?'下落后无法返回安全区域，暂不能通过':'';}
function travelReason(s,from,to){const reason=rawTravelReason(s,from,to);if(reason||!world)return reason;const link=world.links.find(l=>[R.refKey(l.from),R.refKey(l.to)].includes(from)&&[R.refKey(l.from),R.refKey(l.to)].includes(to)),a=world.zones[link.from.zone].rooms[link.from.room],b=world.zones[link.to.zone].rooms[link.to.room],d=R.door(a,b),forward=R.refKey(link.from)===from,down=(forward?d.from:d.to).direction==='down',route=R.linkRoute(world,link),mode=forward?route?.mode:route?.reverseMode||route?.mode;return down&&['double_jump','drop'].includes(mode)&&!safeFrom(s,to+':'+(forward?d.to:d.from).position)?'下落后无法返回安全区域，暂不能通过':'';}
function apply(next,extend,deferLinearRows){R.validate(next,{...G.getContent(),items:G.getContent().items||defaults});world=copy(next);extend?.(world);compiledWorld=R.compile(world,deferLinearRows);for(const l of world.links){const a=compiledWorld[l.from.zone].nodes[l.from.room],b=compiledWorld[l.to.zone].nodes[l.to.room],d=R.door(a,b);a.connections[R.refKey(l.to)]=d.from;b.connections[R.refKey(l.from)]=d.to;if(l.from.zone===l.to.zone)compiledWorld[l.from.zone].edges.push([a.id,b.id]);else{a.exits.push({zone:l.to.zone,node:b.id});b.exits.push({zone:l.from.zone,node:a.id});}}return compiledWorld;}
function legacyGate(s,z,r,bossId){if(r?.legacyGate===false||r?.type!=='隐藏Boss')return '';const relics=s.relics||[];if(r.secretIndex===0)return relics.includes('月影钥匙')?'':'需要月影钥匙';if(r.secretIndex===1)return relics.includes('深渊刻印')?'':'需要深渊刻印';const main=bossId??world?.zones[z]?.rooms.find(r=>!r.deleted&&r.type==='主Boss')?.id;return s.bosses?.[z+':'+main]&&relics.includes('深渊刻印')?'':'击败本区领主且持有深渊刻印';}
function gate(s,z,n,from){const r=world?.zones[z]?.rooms[n];if(!r)return '';if(r.deleted)return '房间已移除';const d=data(s);if(r.unlockFlag&&!d.flags[r.unlockFlag])return r.hidden?'隐藏房间尚未开启':'通道尚未开启';const link=world.links.find(l=>R.refKey(l.from)===from&&R.refKey(l.to)===z+':'+n||R.refKey(l.to)===from&&R.refKey(l.from)===z+':'+n);if(link?.gateFlag&&!d.flags[link.gateFlag])return '通道封印尚未解除';return legacyGate(s,z,r)||(link?R.linkMovementReason(s,world,link,from):'');}
function doorStatus(s,link){const flags=s.worldState?.cycle===(s.ngPlus||1)?s.worldState.flags:{};if(!world)return {visible:true,open:true,controlled:false};const status=R.connectionStatus(world,link,flags);for(const ref of [link.from,link.to]){const r=world.zones[ref.zone]?.rooms[ref.room];if(!visible(s,ref.zone,ref.room))status.visible=false;if(r?.type==='隐藏Boss'&&r.legacyGate!==false){status.controlled=true;if(legacyGate(s,ref.zone,r))status.open=false;}}return status;}
function visible(s,z,n){const r=world?.zones[z]?.rooms[n];if(!r)return true;if(r.deleted)return false;if(r.hidden)return !!(s.worldState?.cycle===(s.ngPlus||1)&&s.worldState.flags?.[r.unlockFlag]);if(r.type==='隐藏Boss'&&r.legacyGate!==false&&!r.unlockFlag)return !!s.visited?.[z+':'+n]||(s.zone===z&&s.node===n)||!legacyGate(s,z,r);return true;}
function reconcile(s){if(!world)return;if(s.battle)return;const current=world.zones[s.zone]?.rooms[s.node];if(!current||current.deleted){s.zone=world.zones[s.zone]?s.zone:0;s.node=0;s.safe=true;G.log(s,'所在房间已被编辑移除，返回本区入口；角色与背包保留。');}for(const [k,p]of Object.entries(s.roomExploration?.rooms||{})){const [z,n]=k.split(':').map(Number),r=world.zones[z]?.rooms[n];if(!r||r.deleted)continue;G.exploration.syncGeometry(p,r);if(s.zone===z&&s.node===n)G.exploration.repairSpawn(s,r,p);}s.explorationAbilities??={};s.explorationForm??='human';for(const z of world.zones)for(const r of z.rooms.filter(r=>!r.deleted))for(const e of r.events.filter(e=>e.type==='learn_ability'&&(e.afterVictory?victoryAt(s,z.id,r.id,e.cell):s.roomExploration?.rooms[z.id+':'+r.id]?.events[e.cell]?.kind==='inscription'&&s.roomExploration.rooms[z.id+':'+r.id].events[e.cell].status==='done'))){if(!s.explorationAbilities[e.ability])learnAbility(s,e.ability);data(s).receipts[e.id]??={status:'done',visit:0,type:e.type};}const active=world.zones[s.zone]?.rooms[s.node],p=s.roomExploration?.rooms[s.zone+':'+s.node];if(active&&p&&!R.standable(active,p.position)&&!(s.explorationForm==='bat'&&s.explorationAbilities.bat_flight&&R.terrainAt(active,p.position)==='air')){const all=R.cells(active),at=all.find(c=>c.id===p.position)||{x:0,y:0},landing=all.filter(c=>R.standable(active,c.id)).sort((a,b)=>Math.abs(a.x-at.x)+Math.abs(a.y-at.y)-Math.abs(b.x-at.x)-Math.abs(b.y-at.y)||a.id-b.id)[0];if(landing){p.position=landing.id;p.last={kind:'arrival'};s.explorationForm='human';G.log(s,'地形已更新，移至本房间最近落脚点；背包和已结算事件保留。');}}settleStartCell(s);s.worldRevision=world.revision;}
function useItem(s,id){const lock=actionLockReason(s);if(lock)return no(lock);if(s.gameOver||s.battle)return no('此背包物品只在探索时使用');const d=items(s)[id],bag=data(s).inventory;if(!d||!(bag[id]>0))return no('未持有此物品');if(!d.consumable)return no('此物品用于地图条件，无需主动使用');if(d.effect==='heal'){if(s.hp>=s.maxhp)return no('生命已满');s.hp=Math.min(s.maxhp,s.hp+Math.round((d.amount||0)+s.maxhp*(d.ratio||0)));}else if(d.effect==='gold')s.gold+=d.amount;else if(d.effect==='material')s.materials+=d.amount;else return no('未实现的物品效果');bag[id]--;return ok();}
const oldVictory=H.victory,oldStart=H.startBattle,oldLoad=H.loadCheckpoint,oldMigrate=H.migrate,oldDispatch=H.dispatch;
// The map post and its claimant are different from an ordinary win in 1:158.
// Keep the named receipt pending across Continue; never infer it from explored cells.
const avenueGuard='avenue_158_guard';
function guardAtPost(s,ctx){
 const post=s.roomExploration?.rooms?.['1:158'];
 return s.zone===1&&s.node===158&&ctx.zone===1&&ctx.node===158&&ctx.fieldCell===5&&post?.position===5&&
  post.events?.[5]?.worldEventId===avenueGuard&&ctx.type==='精英'&&!ctx.roaming&&!ctx.practiceFamily&&
  ctx.monsters?.length===1&&ctx.monsters[0].id==='mob_1_6';
}
H.startBattle=(s,ctx)=>{if(ctx.worldEventId===avenueGuard&&!guardAtPost(s,ctx))return no('请在空面人走廊迎战守军长');const lock=actionLockReason(s);if(lock)return no(lock);if(ctx.worldEventId){const r=data(s).receipts[ctx.worldEventId];if(r?.status!=='pending')return no('事件已结算或尚未触发');}const result=oldStart(s,ctx);if(result.ok&&s.battle){s.battle.itemData=copy(G.getContent().items||defaults);s.battle.worldEventId=ctx.worldEventId;}return result;};
H.victory=s=>{const battle=s.battle,ctx=battle?.encounterContext,roaming=ctx?.roaming,id=battle?.worldEventId,z=battle?.zone,n=battle?.node,r=oldVictory(s);if(!roaming&&r.ok&&r.victory){const d=data(s),event=id&&d.receipts[id];if(event?.status==='pending'){
 if(event.victory?.zone===z&&event.victory.node===n)d.victoryPending=event.victory;
 delete event.victory;
 event.status='done';
 if(id===avenueGuard&&ctx?.worldEventId===id&&z===1&&n===158&&guardAtPost(s,ctx)&&
   battle.allDefeated?.some(e=>e.monsterId==='mob_1_6'&&e.hp<=0))s.roomExploration.avenue158GuardDefeated=true;
 }const room=world?.zones[z]?.rooms[n],p=s.roomExploration?.rooms[z+':'+n];
 // A saved encounter can finish in a room that became a camp in revision 42.
 if(room?.type==='休息'&&s.zone===z&&s.node===n)s.safe=true;
 if(room&&p)for(const e of candidates(s,room,p).filter(e=>e.type==='learn_ability'&&e.afterVictory)){learnAbility(s,e.ability);data(s).receipts[e.id]={status:'done',visit:p.worldVisit||0,type:e.type};}}return r;};
// Old generated scene IDs did not encode their kind. Match its exact receipt, not
// an authored chest/story in the same room. Never undo loot, flags or visited cells.
function retireAltar(s){
 const scenes=s.worldState?.presentations;
 if(scenes?.length){
  const keep=scenes.filter(q=>!(q.title==='祭坛回响'&&/^generated_\d+_\d+_\d+$/.test(q.eventId)&&q.lines?.length===1&&q.lines[0].text==='祭坛留下2份魂晶。'));
  if(keep.length!==scenes.length){
   s.worldState.presentations=keep;
   if(keep[0]&&keep[0]!==scenes[0])applyLineEffects(s,keep[0],keep[0].index||0);
  }
 }
 for(const p of Object.values(s.roomExploration?.rooms||{})){
  const end=p.endCell??p.total;
  if(p.events?.[end]?.kind==='altar')p.events[end]={kind:'quiet',status:'done',position:end};
  if(p.last?.kind==='altar')p.last={kind:'quiet',status:'done',position:p.last.position??p.position};
 }
}
// Current saves can still contain immutable snapshots of retired map events.
// Keep progress and loot; only retire the former guide's presentations and locks.
function retireGuide(s){
 const d=s.worldState, logs=new Set();
 if(!d)return;
 const obsolete=id=>typeof id==='string'&&(id.startsWith('story_raven_')||
   id==='story_awakening_01'||id==='story_moon_gate_closed_01');
 // A portrait alone does not invalidate an otherwise unchanged story. In particular,
 // the four lines of the returned-letter scene are still the same after this update.
 const guide=v=>v?.lines?.some(l=>l.speaker==='乌鸦'||l.text?.includes('乌鸦'));
 const guideActor=c=>c?.name==='乌鸦'||c?.art?.endsWith('/raven-v1.png');
 const trimCast=v=>{if(v?.cast?.some(guideActor))v.cast=v.cast.filter(c=>!guideActor(c));};
 const trimFlow=f=>{for(const e of f?.events||[])trimCast(e);};
 for(const v of d.presentations||[]){trimCast(v);trimFlow(v.flow);}
 trimFlow(d.flowPending?.flow);
 const trimVictory=v=>{trimCast(v?.dialogue);trimFlow(v?.flow);};
 trimVictory(d.victoryPending);
 for(const r of Object.values(d.receipts||{}))trimVictory(r.victory);
 const remember=v=>{for(const l of v?.lines||[])logs.add((l.speaker?l.speaker+'：':'')+l.text);};
 const staleScene=v=>{if(!v||!obsolete(v.eventId)&&!guide(v))return false;remember(v);return true;};
 if(d.presentations?.some(staleScene)){
  const first=d.presentations[0];d.presentations=d.presentations.filter(v=>!staleScene(v));
  if(d.presentations[0]&&first!==d.presentations[0])applyLineEffects(s,d.presentations[0],d.presentations[0].index||0);
 }
 const staleVictory=v=>v&&(obsolete(v.dialogue?.id)||guide(v.dialogue));
 if(staleVictory(d.victoryPending))delete d.victoryPending;
 for(const [id,r] of Object.entries(d.receipts||{})){
  if(obsolete(id))delete d.receipts[id];
  else if(staleVictory(r.victory))delete r.victory;
 }
 if(d.flowPending&&(obsolete(d.flowPending.nextEvent?.id)||d.flowPending.flow?.events?.some(v=>obsolete(v.id))))delete d.flowPending;
 if(d.equipmentTutorial?.kind==='resonance'||d.equipmentTutorial?.equipmentId==='corridor_weapon')delete d.equipmentTutorial;
 for(const bag of [d.completedDialogs,d.choiceReceipts,d.lineEffects])for(const id of Object.keys(bag||{}))if(obsolete(id.split(':')[0]))delete bag[id];
 for(const f of Object.keys(d.flags||{}))if(f.startsWith('raven_')||f==='moon_gate_unsealed')delete d.flags[f];
 // Keep awakening_read: it is also set by the current handover and validates the save.
 for(const p of Object.values(s.roomExploration?.rooms||{})){
  const last=p.last;if(last?.kind==='world-dialogue')trimCast(last);
  for(const [n,e] of Object.entries(p.events||{}))if(e?.kind==='world-dialogue'){
   trimCast(e);
   if(guide(e)){remember(e);p.events[n]={kind:'quiet',status:'done',position:+n};}
  }
  if(last?.kind==='world-dialogue'&&guide(last)){remember(last);p.last={kind:'quiet',status:'done',position:last.position??p.position};}
 }
 if(s.logs?.length)s.logs=s.logs.filter(line=>!logs.has(line)&&!line.includes('乌鸦'));
}
H.loadCheckpoint=s=>{const r=oldLoad(s);if(r.ok){data(s);retireAltar(s);retireGuide(s);reconcile(s);resumeStories(s);}return r;};H.migrate=source=>{const s=oldMigrate(source);data(s);s.explorationAbilities=copy(source.explorationAbilities||{});s.explorationForm=source.explorationForm||'human';if(source.worldState)s.worldState=copy(source.worldState);if(s.checkpoint&&source.checkpoint){s.checkpoint.explorationAbilities=copy(source.checkpoint.explorationAbilities||{});s.checkpoint.explorationForm=source.checkpoint.explorationForm||'human';if(source.checkpoint.worldState)s.checkpoint.worldState=copy(source.checkpoint.worldState);retireAltar(s.checkpoint);retireGuide(s.checkpoint);}retireAltar(s);retireGuide(s);return s;};
H.dispatch=(s,a)=>{const scene=presentation(s),t=tutorial(s);if(a.type==='loadCheckpoint')return oldDispatch(s,a);if(scene?.capacityBlocked&&a.type==='salvage'){const result=oldDispatch(s,a);if(result.ok)transaction(s,()=>{applyLineEffects(s,presentation(s),presentation(s).index);return ok();});return result;}if(scene||data(s).flowPending)return no(actionLockReason(s));if(t&&(a.type!=='equip'||a.uid!==t.uid||t.step!=='equip'))return no(actionLockReason(s));const result=a.type==='useItem'?useItem(s,a.id):oldDispatch(s,a);if(result.ok&&t&&s.equipment.weapon===t.uid){t.status='done';data(s).flags.equipment_tutorial_complete=true;G.log(s,'已完成装备教学。');}return result;};
// Supplemental chapters use the same frozen presentation and choice receipts,
 // with no gameplay effects or nested authored event graph.
 function playChapter(s,chapter){
  const p=s.roomExploration.rooms[s.zone+':'+s.node];
  if(!p||actionLockReason(s)||s.battle||s.gameOver||s.lastBattle?.pendingConfirmation)return;
  return present(s,{...chapter,type:'dialogue',cell:p.position,once:true},{},{events:[],equipmentData:{}},null,{zone:chapter.zone,node:s.node});
 }
G.world={playChapter,movementReason,actionLockReason,rewardWait,resumeRewards,resumeStories,resumeAfterVictory,choosePresentation,tutorial,tutorialAction,beginGame,startEvents,enterCell,presentGenerated,presentation,advancePresentation,resolveRoom:R.resolveRoom,room:(z,n)=>R.resolveRoom(compiledWorld?.[z]?.nodes[n]),learnAbility,travelReason,rawTravelReason,stepSafetyReason,apply,get:()=>world,grant,data,condition,inspect,unresolved,requiresInvestigation,hasUnopenedChest,gate,legacyGate,visible,doorStatus,reconcile,useItem,items};return G;
});
if(typeof module!=='object'&&globalThis.SoulGame)globalThis.installWorldRuntime(globalThis.SoulGame);
