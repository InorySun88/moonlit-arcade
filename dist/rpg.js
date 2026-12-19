import './combos.js'
import {muster,volley} from './avenue-plan.js'
import {swing} from './avenue-escapement.js'
import {areaMap} from './area.js'
import {upperGalleries} from './regions.js'
import './rules/corridor-bosses.js'
// Original Eclipse rules are loaded, in their native order, by index.html.
export const G=globalThis.SoulGame, W=G.world, X=G.exploration, catalog=G.getContent()
const win=s=>s.lastBattle?.outcome==='win'&&s.lastBattle?.pendingConfirmation
const requireOK=r=>{if(r&&!r.ok)throw Error(r.reason||'事件暂时无法结算');return r}
export const slot='eclipse.moonlit.rpg.v1'
const backup=slot+'.backup'
export const hasSave=storage=>storage.getItem(slot)!=null||storage.getItem(backup)!=null
export function eraseSave(storage){
  storage.removeItem(backup)
  storage.removeItem(slot)
  if(hasSave(storage))throw Error('存档仍在')
}
export const actual=c=>c.origin||c.id
export const equipment=(s,key)=>s.items.find(g=>g.uid===s.equipment[key])
export const enemyId=r=>r.type==='主Boss'?'lord_'+r.region:'secret_'+r.region+'_'+r.secretIndex
export const isLord=r=>r.type.includes('Boss')
export function createJourney(world,entry,storage,seed){
  const zones=W.apply(world,upperGalleries),maps=[],castle=W.get()
  for(const [id,zone] of zones.entries()){
    let patrol=0,vault=0
    for(const r of zone.nodes)if(r){
      r.region=id
      if(r.upper!=null&&r.type==='宝箱'){
        const t=G.relics.vault(id,vault++)
        r.vault=t.id
        r.name=r.name.split('·')[0]+'·藏兵室「'+t.name+'」'
      }
      if(id&&r.type==='战斗'&&r.defaultEvents!==false)r.patrol=patrol++
    }
  }
  const area=id=>maps[id]??=areaMap(castle,zones,id,entry)
  muster(zones[1].nodes)
  let map=area(0)
  const room=(id,z=map.area.id)=>zones[z]?.nodes[id]
  let s,place,checkpoint,receipt,revision=0,ready=false,storageError='',already=false,location=null
  const current=()=>room(s.node), record=()=>X.record(s,current())
  function settle(){
    const cards=[]
    // Resolve the original prologue and the equipment tutorial in the same order as the 2D game.
    for(let count=0;count<180;count++){
      const q=W.presentation(s),t=W.tutorial(s)
      if(s.cardRewards?.length&&(!q||W.rewardWait(s))){
        cards.push(...s.cardRewards.splice(0))
        if(q)requireOK(W.resumeRewards(s))
      }else if(q){
        if(q.capacityBlocked)break
        const pick=q.choices?.length&&q.index===q.lines.length-1
        const choice=q.choices?.find(c=>c.id==='nod')||q.choices?.[0]
        requireOK(pick?W.choosePresentation(s,q.receiptId,choice.id):W.advancePresentation(s,q.receiptId))
      }else if(t){
        if(t.step==='equip')requireOK(G.dispatch(s,{type:'equip',uid:t.uid}))
        else requireOK(W.tutorialAction(s,({
          open_equipment:{type:'open'},choose_weapon:{type:'slot',slot:'weapon',choosing:true},
          choose_item:{type:'pick',uid:t.uid}
        })[t.step]||{type:'advance',step:t.step,index:t.index}))
      }else if(W.data(s).flowPending?.mode==='investigate')requireOK(X.inspect(s,current()))
      else return cards
    }
    if(!W.presentation(s)?.capacityBlocked)throw Error('事件未收束')
    return cards
  }
  function fresh(){
    s=W.beginGame(G.newGame(seed))
    s.storySaveVersion=10
    requireOK(G.saveCheckpoint(s))
    requireOK(W.startEvents(s));settle()
    for(const i of [6,2,1]){requireOK(X.moveCell(s,current(),i));settle()}
    if(!s.equipment.weapon){
      if(!s.items.some(g=>g.slot==='weapon')){requireOK(X.inspect(s,current()));settle()}
      requireOK(G.dispatch(s,{type:'equip',uid:s.items.find(g=>g.slot==='weapon').uid}))
    }
    for(const i of [2,6]){requireOK(X.moveCell(s,current(),i));settle()}
    requireOK(G.saveCheckpoint(s))
    place=checkpoint={x:-.3,z:1.88,yaw:.132}
    receipt=null
  }
  function restoreGates(state){
    const mask=state.roomExploration?.avenueGates||0
    if(!mask&&!maps[1])return
    const m=area(1)
    for(const g of [...m.shortcuts,...m.batteries,m.escapement,m.winch])g.open=!!(mask&g.bit)
  }
  function read(){
    try{
      const raw=storage?.getItem(slot)
      if(!raw)return false
      const data=JSON.parse(raw)
      const state=data.state
      if(!Number.isInteger(state?.zone)||!room(state.node,state.zone)||!state.checkpoint||!room(state.checkpoint.node,state.checkpoint.zone)||!Array.isArray(state.items))throw Error('存档无效')
      restoreGates(state)
      function valid(p,at){
        const map=area(at.zone)
        if(!p||![p.x,p.z,p.yaw].every(Number.isFinite))return false
        // Legacy avenue coordinates can now land in entirely different rooms.
        if((data.avenueVersion??0)<2&&at.zone===1&&!map.at(p.x,p.z,p.y)?.tower&&
           (!data.avenueVersion||map.at(p.x,p.z,p.y)?.id!==at.node)){
          const cells=map.zones.get(at.node).cells
          const saved=at.roomExploration?.rooms?.['1:'+at.node]?.position
          const anchor=cells.find(t=>t.cell===saved)||cells[0]
          p.x=anchor.x;p.z=anchor.z;p.y=anchor.h
        }
        const tile=map.at(p.x,p.z,p.y)
        if(!tile)return false
        // A new banister can occupy a previously valid point. Keep the same room and cell.
        if(!map.clear(p.x,p.z,.278,0,p.y)){
          if(tile.tower)return false
          p.x=tile.x;p.z=tile.z
        }
        p.y=map.floor(p.x,p.z,false,p.y)
        return true
      }
      if(!valid(data.place,state)||!valid(data.checkpoint,state.checkpoint))throw Error('存档地点无效')
      s=G.migrate(data.state)
      map=area(s.zone)
      W.reconcile(s)
      place=data.place;checkpoint=data.checkpoint;receipt=data.receipt
      if(!s.battle&&!s.gameOver&&!win(s))settle()
      already=true
      return true
    }catch(e){
      map=area(0)
      restoreGates({})
      storageError='未能读取本地存档'
      console.warn(storageError,e)
      return false
    }
  }
  if(!read())fresh()
  function save(pos,yaw){
    if(!ready)return
    revision++
    if(pos){
      const tile=map.at(pos.x,pos.z,pos.y)
      if(tile?.tower||tile?.id===s.node)place={x:pos.x,y:pos.y,z:pos.z,yaw}
    }
    try{
      if(!storage)throw Error()
      // Another tab may have deleted this journey just before pagehide.
      if(already&&storage.getItem(slot)==null){ready=false;return}
      if(storageError==='未能读取本地存档'){
        const original=storage.getItem(slot)
        if(original)storage.setItem(backup,original)
      }
      storage.setItem(slot,JSON.stringify({avenueVersion:2,state:s,place,checkpoint,receipt}))
      already=true;storageError=''
    }catch{storageError='本机无法保存，关闭页面会丢失进度'}
  }
  function begin(){
    ready=true
    location=null
    save()
    return place
  }
  function bossReason(){
    const r=current()
    if(!isLord(r))return ''
    if(r.gateRelic&&!s.relics.includes(r.gateRelic))return '需要'+r.gateRelic+' · 击败绯月'
    const reason=W.legacyGate(s,s.zone,r,zones[s.zone].bossId)
    if(reason)return reason
    const cycle=G.cycleFor(s,enemyId(r))
    return cycle?.defeated?'重生还需 '+Math.max(0,Math.ceil((cycle.readyAt-Date.now())/1000))+' 秒':''
  }
  function fight(){
    const r=current(),p=X.pending(s,r)
    if(!p&&!isLord(r))return {ok:false,reason:'没有遭遇'}
    const reason=bossReason()
    if(reason)return {ok:false,reason}
    const isolated=map.batteries.some(g=>g.open&&g.formation.id===p?.worldEventId)
    const result=G.startBattle(s,{
      zone:s.zone,node:s.node,monsters:isolated?p.monsters.slice(0,1):p?.monsters,worldEventId:p?.worldEventId,
      type:p?.worldEventId?'战斗':r.type,depth:r.depth,secretIndex:r.secretIndex,
      encounterIndex:r.encounterIndex??zones[s.zone].nodes.slice(0,s.node).filter(n=>n&&['战斗','精英'].includes(n.type)).length
    })
    if(result.ok){receipt=null;save()}
    return result
  }
  function enter(pos,yaw){
    const tile=map.at(pos.x,pos.z,pos.y)
    if(!ready||!tile||s.battle||receipt||s.gameOver||location===tile)return
    location=tile
    if(tile.tower){save(pos,yaw);return {ok:true}}
    const r=room(tile.id)
    s.node=tile.id;s.visited[s.zone+':'+tile.id]=true
    s.safe=r.type==='入口'||r.type==='休息'
    const p=record()
    // Sighted units and patrol posts on the avenue replace hidden random ambushes.
    if(s.zone===1)p.rules.encounterChance=0
    p.position=tile.cell;p.visited[tile.cell]=true
    p.furthest=Math.max(p.furthest,p.position)
    p.worldVisit=++W.data(s).visit
    const start=s.items.length
    G.arsenal.regionGift(s)
    requireOK(W.enterCell(s,r,p))
    settle()
    if(!X.pending(s,r)&&!W.unresolved(s,r,p)&&!W.presentation(s)){
      requireOK(X.inspect(s,r,{automatic:true}))
      settle()
    }
    save(pos,yaw)
    if(X.pending(s,r))return fight()
    return {ok:true,items:s.items.slice(start)}
  }
  function travel(id,pos,yaw){
    if(!ready||s.battle||receipt||s.gameOver||!zones[id])return {ok:false,reason:'当前无法移动'}
    const next=area(id)
    const target=next.at(pos.x,pos.z,pos.y)
    if(target?.bridgeGate&&!target.bridgeGate.open)return {ok:false,reason:'吊桥尚未落下'}
    if(!target)return {ok:false,reason:'落点不可达'}
    if(s.zone!==id){
      map=next
      s.zone=id;s.node=0;s.safe=false
    }
    location=null
    return enter(pos,yaw)
  }
  // One patrol per combat post or new avenue elite, unless the room already
  // rolled an encounter. Looking at the map must never consume a random roll.
  function patrol(id,z){
    const wardElite=id===1&&z.id>=67&&z.type==='精英'
    if(!id||z.type!=='战斗'&&!wardElite)return
    const r=room(z.id,id),p=s.roomExploration?.rooms[id+':'+r.id]
    if(r.defaultEvents===false||Object.values(p?.events||{}).some(e=>e.kind==='encounter'))return
    const last=X.endCell(X.layout(r))
    if(!p?.events[last])return z.cells.find(c=>c.cell===last)
  }
  function passage(){
    if(!location||location.tower||s.battle||receipt||s.gameOver||X.pending(s,current())||W.presentation(s))return
    return map.ports.find(p=>p.room===s.node)
  }
  function mechanism(){
    if(map.winch&&location?.u===79&&
      (location.id===192&&location.v===29||map.winch.open&&location.id===143&&location.v===30))return map.winch
    const brake=map.escapement
    if(brake&&!brake.open&&location?.id===brake.room&&location.u===brake.u&&location.v===brake.v)return brake
    const engine=map.batteries.find(g=>!g.open&&location?.id===g.room&&location.cell===g.cell)
    if(engine)return engine
    return map.shortcuts.find(g=>!g.open&&g.trigger.u===location?.u&&g.trigger.v===location?.v)
  }
  function prompt(){
    const r=current(),p=record()
    if(location?.tower||s.battle||receipt||s.gameOver)return ''
    if(W.presentation(s)?.capacityBlocked)return '装备已满 · 请分解装备'
    if(X.pending(s,r))return '迎战'
    if(isLord(r))return '挑战 '+catalog.monsters[enemyId(r)].name
    if(s.safe)return '休息并存档'
    const g=mechanism()
    if(g?.formation)return '斩断'+g.name+'绞索'
    if(g&&g===map.winch)return location.id===192?g.open?'乘绞盘下到斩首广场':'解开绞盘并下行':'乘绞盘登上天坠王垒'
    if(g&&g===map.escapement)return '扣下保险掣'
    if(g)return '吹响'+g.name+'号角'
    if(!X.investigable(s,r,p))return ''
    if((r.events||[]).some(e=>e.cell===p.position&&e.type==='chest')||p.events[p.position]?.status==='unopened')return '开启宝箱'
    return r.type==='祭坛'?'触碰祭坛':'调查'
  }
  const before=()=>({n:s.items.length,gold:s.gold,materials:s.materials,relics:s.relics.length,
    fragments:{...s.fragments},inv:{...W.data(s).inventory},hp:s.hp})
  function collect(prev,cards){
    const diff=(a={},b={})=>Object.fromEntries(Object.entries(a).filter(([k,v])=>v>(b[k]||0)).map(([k,v])=>[k,v-(b[k]||0)]))
    return {items:s.items.slice(prev.n),cards,gold:s.gold-prev.gold,materials:s.materials-prev.materials,
      relics:s.relics.slice(prev.relics),fragments:diff(s.fragments,prev.fragments),inventory:diff(W.data(s).inventory,prev.inv)}
  }
  function interact(){
    const r=current()
    if(!prompt())return {ok:false,reason:'这里没有可调查的物品'}
    if(W.presentation(s)?.capacityBlocked)return {ok:false,reason:prompt()}
    if(isLord(r)||X.pending(s,r))return fight()
    const g=mechanism()
    if(g){
      s.roomExploration.avenueGates=(s.roomExploration.avenueGates||0)|g.bit
      g.open=true
      save()
      if(g===map.winch)return {ok:true,winch:location.id===192?'down':'up'}
      if(g===map.escapement)return {ok:true,cut:true,event:{text:'两根铜索同时绷紧。钟摆锁在外侧，下方险道可以通行了。'}}
      if(g.formation){
        const bridge=map.zones.get(g.bridge).name
        const diverted=s.worldState?.receipts?.[g.formation.id]?'':'，'+g.formation.name+'撤去一名副将'
        return {ok:true,cut:true,event:{text:g.name+'停火，'+bridge+'落下'+diverted+'。'}}
      }
      if(g.trigger.room===280)return {ok:true,horn:g.side,event:{text:'铁王闸升起。回程可以直接横穿壁垒。'}}
      if(g.trigger.room===118)return {ok:true,horn:g.side,event:{text:'外堡的栅门升起。可以从王冠旗道直穿兵营了。'}}
      return {ok:true,horn:g.side,event:{text:g.name+'号角响起，翼闸升起。通往'+(g.side===1?'时计塔':'主塔')+'的近路已打开。'}}
    }
    const prior=before()
    if(s.safe){
      requireOK(G.rest(s))
      requireOK(G.saveCheckpoint(s))
      checkpoint={...place}
      save()
      return {ok:true,rest:true}
    }
    const res=X.inspect(s,r)
    if(!res.ok)return res
    const loot=collect(prior,settle())
    if(X.pending(s,r))return fight()
    save()
    return {ok:true,loot,event:res.event}
  }
  function barrage(pos,dt){
    if(!ready||s.zone!==1||s.battle||receipt||s.gameOver||!dt)return
    const gun=volley(map,pos,dt)
    const struck=swing(map.escapement,pos,dt)
    if((!gun&&!struck)||s.safe||s.hp<=1)return
    const loss=Math.min(s.hp-1,Math.ceil(s.maxhp*(struck?.16:.1)))
    s.hp-=loss
    save()
    if(struck)return '钟摆扫击　−'+loss+' HP　·　靠边避开摆锤'
    return gun.name+'命中　−'+loss+' HP　·　离开红色射界'
  }
  function dispatch(a){
    const b=s.battle,n=b?.events?.length||0,prev=before()
    const res=a.type==='auto'?G.autoTurn(s):G.dispatch(s,a)
    if(!res.ok)return res
    const events=(b?.events||[]).slice(n)
    if(b&&s.battle===b){
      if(a.type==='selectEnemy')b.focusId=b.enemies[b.enemyIndex].instanceId
      if(b.focusId){
        const i=b.enemies.findIndex(e=>e.instanceId===b.focusId&&e.hp>0)
        if(i<0)b.focusId=b.enemies[b.enemyIndex]?.instanceId
        else if(i!==b.enemyIndex)G.selectEnemy(s,i)
      }
    }
    if(b&&!s.battle){
      if(win(s)){
        s.lastBattle.pendingConfirmation=false
        delete s.lastBattle.aftermath
        requireOK(W.resumeStories(s))
        receipt={...s.lastBattle,...collect(prev,settle())}
      }else if(s.gameOver)receipt={...s.lastBattle,outcome:'lose'}
    }else if(!b&&(s.cardRewards?.length||a.type==='salvage'))settle()
    if(b&&a.type==='potion'&&s.hp>prev.hp)events.push({type:'heal',target:'player',amount:s.hp-prev.hp,source:'player'})
    save()
    return {ok:true,events}
  }
  function leave(){
    if(s.gameOver){
      requireOK(G.loadCheckpoint(s))
      restoreGates(s)
      map=area(s.zone)
      settle()
      place={...checkpoint}
    }
    receipt=null;location=null;save()
    return place
  }
  return {get revision(){return revision},get state(){return s},get receipt(){return receipt},get saved(){return already},
    get error(){return storageError},area,travel,passage,patrol,barrage,get map(){return map},get landing(){return location?.landing?location.level:0},
    get bridge(){return map.area.id&&(location?.landing||location?.bridge)?map.lift.stops[location.level-1]:null},get tower(){return !!location?.tower},get place(){return place},get active(){return ready},
    current,room,record,begin,enter,save,prompt,bossReason,interact,dispatch,leave}
}
