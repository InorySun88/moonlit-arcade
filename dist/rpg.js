// Original Eclipse rules are loaded, in their native order, by index.html.
export const G=globalThis.SoulGame, W=G.world, X=G.exploration, catalog=G.getContent()
const win=s=>s.lastBattle?.outcome==='win'&&s.lastBattle?.pendingConfirmation
const requireOK=r=>{if(r&&!r.ok)throw Error(r.reason||'事件暂时无法结算');return r}
export const chainSeconds=2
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
export const enemyId=r=>r.type==='主Boss'?'lord_0':'secret_0_'+r.secretIndex
export const isLord=r=>r.type.includes('Boss')
export function createJourney(world,map,storage,seed){
  const zone=W.apply(world)[0]
  const room=id=>zone.nodes[id], battles=zone.nodes.filter(n=>['战斗','精英'].includes(n.type))
  for(const tile of map.tiles.values()){
    const p=X.layout(room(tile.id))
    tile.cell=p.cells.find(c=>c.x===tile.u-tile.zone.u&&c.y===tile.v-tile.zone.v)?.id
    if(tile.cell==null)throw Error('地图版本不符 '+tile.id)
  }
  let s,place,checkpoint,receipt,revision=0,ready=false,storageError='',already=false,location=null
  const current=()=>room(s.node), record=()=>X.record(s,current())
  // A chain belongs to live play only. Loading a save never restores its discount.
  const chain={remaining:0,get count(){return s.battle?.comboHits||0}}
  function endChain(){
    chain.remaining=0
    if(s.battle)G.katana.endChain(s.battle)
  }
  function elapse(dt){
    if(!chain.remaining)return
    chain.remaining-=dt
    if(chain.remaining<1e-7){endChain();save()}
  }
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
  function read(){
    try{
      const raw=storage?.getItem(slot)
      if(!raw)return false
      const data=JSON.parse(raw)
      if(data.state?.zone!==0||!room(data.state.node)||!data.state.checkpoint||!Array.isArray(data.state.items))throw Error('存档无效')
      function valid(p){
        if(!p||![p.x,p.z,p.yaw].every(Number.isFinite))return false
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
      if(!valid(data.place)||!valid(data.checkpoint))throw Error('存档地点无效')
      s=G.migrate(data.state)
      endChain()
      W.reconcile(s)
      place=data.place;checkpoint=data.checkpoint;receipt=data.receipt
      if(!s.battle&&!s.gameOver&&!win(s))settle()
      already=true
      return true
    }catch(e){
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
      storage.setItem(slot,JSON.stringify({state:s,place,checkpoint,receipt}))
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
    const reason=W.legacyGate(s,0,r,zone.bossId)
    if(reason)return reason
    const cycle=G.cycleFor(s,enemyId(r))
    return cycle?.defeated?'重生还需 '+Math.max(0,Math.ceil((cycle.readyAt-Date.now())/1000))+' 秒':''
  }
  function fight(){
    const r=current(),p=X.pending(s,r)
    if(!p&&!isLord(r))return {ok:false,reason:'没有遭遇'}
    const reason=bossReason()
    if(reason)return {ok:false,reason}
    const result=G.startBattle(s,{
      zone:0,node:s.node,monsters:p?.monsters,worldEventId:p?.worldEventId,
      type:p?.worldEventId?'战斗':r.type,depth:r.depth,secretIndex:r.secretIndex,
      encounterIndex:r.encounterIndex??Math.max(0,battles.findIndex(n=>n.id===s.node))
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
    s.node=tile.id;s.visited['0:'+tile.id]=true
    s.safe=r.type==='入口'||r.type==='休息'
    const p=record()
    p.position=tile.cell;p.visited[tile.cell]=true
    p.furthest=Math.max(p.furthest,p.position)
    p.worldVisit=++W.data(s).visit
    const start=s.items.length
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
  function prompt(){
    const r=current(),p=record()
    if(location?.tower||s.battle||receipt||s.gameOver)return ''
    if(W.presentation(s)?.capacityBlocked)return '装备已满 · 请分解装备'
    if(X.pending(s,r))return '迎战'
    if(isLord(r))return '挑战 '+catalog.monsters[enemyId(r)].name
    if(s.safe)return '休息并存档'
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
  function dispatch(a){
    const b=s.battle,turn=b?.turn,n=b?.events?.length||0,prev=before()
    const res=a.type==='auto'?G.autoTurn(s):G.dispatch(s,a)
    if(!res.ok)return res
    const events=(b?.events||[]).slice(n)
    if(b){
      const close=a.type==='play'&&!b.chainCard
      if(close||s.battle!==b||b.turn!==turn||a.type==='endTurn'||a.type==='auto')endChain()
      else if(a.type==='play'||a.type==='bossCard'){
        if(a.type==='bossCard')b.chainCard=a.id
        chain.remaining=chainSeconds
      }
      if(s.battle===b){
        if(!b.draw.length&&b.discard.length&&(b.turn!==turn||a.type==='play'))G.effect(s,{op:'shuffle_discard'})
        if(a.type==='selectEnemy')b.focusId=b.enemies[b.enemyIndex].instanceId
        if(b.focusId){
          const i=b.enemies.findIndex(e=>e.instanceId===b.focusId&&e.hp>0)
          if(i<0)b.focusId=b.enemies[b.enemyIndex]?.instanceId
          else if(i!==b.enemyIndex)G.selectEnemy(s,i)
        }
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
      requireOK(G.loadCheckpoint(s));settle()
      place={...checkpoint}
    }
    receipt=null;location=null;save()
    return place
  }
  return {get revision(){return revision},get state(){return s},get receipt(){return receipt},get saved(){return already},
    get error(){return storageError},get tower(){return !!location?.tower},get place(){return place},get active(){return ready},
    current,room,record,begin,enter,save,prompt,bossReason,interact,dispatch,leave,chain,elapse,endChain}
}
