import {chooses as swordChoice,selection as selectSword} from './greatsword-book.js'
import {G,cards,water} from './katana-schools.js'
import {sunChoice} from './sun.js'
import * as spirit from './katana-spirit.js'

const limit=5
const note=(b,type,data)=>b.events.push({type,turn:b.turn,...data})
const original=d=>d.origin||d.id
const living=(b,id)=>b.enemies.find(e=>e.instanceId===id&&e.hp>0)
const copies=b=>b.clones||[]
// Only grandfathered retained cards may travel. New 留影 returns its own UID after use.
const held=(b,id)=>!!b.kept?.[id]
const choiceKeys=['pass','copy','keep','reflect','dodge']
const needs=m=>!!(m?.offering||choiceKeys.includes(m?.mirror))
const done='@finish-mirror-choice'
const mirrorCard=d=>d?.move?.school==='mirror'
const take=(a,x)=>{const i=a.indexOf(x);if(i<0)return false;a.splice(i,1);return true}
const real=(s,id)=>G.definition(s,id)
const effectFace=(b,d)=>d.move?.mirror==='keep'&&b.mirrorFaces?.[d.id]?cards[b.mirrorFaces[d.id]]||d:d

// Choice paths contain physical UIDs, never display names or pile indices. No
// speculative draw/shuffle/RNG touches the live state. Explicit "finish" lets a
// player decline an optional search/recycle even when eligible cards exist.
function selection(s,d,path=[],automatic=false){
  const b=s.battle,source=effectFace(b,d),m=source.move,key=m?.mirror
  const pick={source,discard:[]},choices=Array.isArray(path)?path:path==null?[]:[path]
  const left=b.hand.filter(id=>id!==d.id)
  if(m?.offering)return sunChoice(s,source,left,[],choices,automatic)
  if(!key&&source!==d&&G.book?.chooses(m)){
    const same={...source,id:d.id},q=G.book.selection(s,same,automatic?undefined:choices)
    if(q.reason)return {...pick,reason:q.reason}
    if(q.options){
      if(!automatic)return {...pick,options:q.options,title:d.name+' · 选择送墓手牌',tip:'为所选招式选择一张手牌送墓。',zone:'手牌'}
      pick.bookPick=q.options[0]
    }else pick.bookPick=q.discardId
    return pick
  }
  if(!key&&source!==d&&swordChoice(m)){
    const q=selectSword(s,{...source,id:d.id},choices)
    if(q.reason)return {...pick,reason:q.reason}
    if(q.options){
      if(!automatic)return {...pick,sword:true,options:q.options,mode:q.mode}
      pick.swordPick=q.options[0]
    }else pick.swordPick=q.pick
    return pick
  }
  if(!key||!choiceKeys.includes(key))return pick
  const name=cards['katana_mirror_'+key].name
  let at=0,blocked=false
  const choose=(options,title,zone,optional=false,preferred)=>{
    if(!options.length){if(!optional){pick.reason=title+'：没有可选的牌';blocked=true}return}
    const id=choices[at]
    if(id==null&&!automatic){
      Object.assign(pick,{options:optional?[...options,done]:options,title:name+' · '+title,tip:title+(optional?'（也可结束选择）。':'。'),zone,optional})
      blocked=true;return
    }
    const value=id??preferred??options[0]
    if(id!=null)at++
    if(value===done&&optional)return
    if(!options.includes(value)){pick.reason='所选卡牌已不在'+zone;blocked=true;return}
    return value
  }
  const inMirror=id=>mirrorCard(real(s,id)),isSplit=id=>original(real(s,id))==='katana_mirror_split'
  if(key==='keep'){
    const uid=choose(left,'选择要借用效果的手牌','手牌',false,left.find(id=>real(s,id).move?.power))
    if(uid)pick.face=original(effectFace(b,real(s,uid)))
  }else if(key==='pass'){
    pick.obtain=choose(b.draw.filter(inMirror),'选择1张镜华牌加入手牌','牌堆')
  }else if(key==='copy'){
    const uid=choose(left,'选择1张手牌送墓','手牌',false,left.find(id=>inMirror(id)&&real(s,id).move?.mirror!=='copy'))
    if(uid){
      pick.discard=[uid]
      const pool=[...b.discard,...(!b.carried?.[uid]?[uid]:[])].filter(id=>inMirror(id)&&real(s,id).move.mirror!=='copy')
      pick.recover=choose(pool,'选择墓地镜华牌或结束','墓地',true)
    }
  }else if(key==='dodge'||key==='reflect'){
    const recycle=key==='dodge',pool=recycle?b.discard.filter(inMirror):b.draw.filter(isSplit)
    // 倒影's optional deck search follows an actual successful graveyard recovery.
    if(!recycle)pick.recover=b.discard.find(isSplit)
    pick.batchIds=[]
    if(recycle||pick.recover)while(pick.batchIds.length<(recycle?3:2)){
      const options=pool.filter(id=>!pick.batchIds.includes(id))
      const uid=choose(options,(recycle?'选择要洗回的镜华牌':'选择要取回的叠影')+'（已选'+pick.batchIds.length+'）',recycle?'墓地':'牌堆',true)
      if(!uid||blocked)break
      pick.batchIds.push(uid)
    }
  }
  if(!blocked&&at<choices.length)pick.reason='选择已失效，请重新选牌'
  return pick
}
function reason(s,d){
  const b=s.battle,m=effectFace(b,d).move
  if(d.link?.water&&b.waterTurn===b.turn)return '「镜花水月」每回合只能发动1次'
  if(m?.offering)return selection(s,d).reason||''
  if(!m)return ''
  const key=m.mirror
  if((key==='pass'||key==='shatter')&&!copies(b).length){
    const q=spirit.native(b,d)&&spirit.quote(s,d,{mode:d.move.use?'vent':'heat'})
    if(!q?.images)return '场上没有镜华分身'
  }
  if(key==='pass'&&!b.draw.some(id=>mirrorCard(real(s,id))))return '牌堆里没有镜华牌'
  if((key==='keep'||key==='copy')&&!b.hand.some(id=>id!==d.id))return '需要另1张手牌'
  return ''
}
// Borrowed faces belong to a physical card only while it stays in hand.
function clearFace(b,id){if(b.mirrorFaces)delete b.mirrorFaces[id]}
// A travelling physical card returns to its own pile as soon as it leaves the hand.
function put(s,id,zone){
  const b=s.battle,home=b.carried?.[id]
  if(b.kept)delete b.kept[id]
  clearFace(b,id)
  if(b.carried)delete b.carried[id]
  ;(b.piles[home]||b)[zone].push(id)
}
function moveHand(b,from){
  const carry=b.hand.filter(id=>held(b,id))
  if(!carry.length)return carry
  b.carried??={}
  for(const id of carry)b.carried[id]??=from
  b.hand=b.hand.filter(id=>!carry.includes(id))
  return carry
}
function enterHand(s,carry){
  const b=s.battle
  if(!carry.length)return
  for(const id of carry)if(b.carried[id]===b.arm)delete b.carried[id]
  b.hand.unshift(...carry)
  trim(s)
}
function trim(s){
  const b=s.battle
  while(b.hand.length>G.arsenal.ceiling(s)){
    const at=b.hand.findLastIndex(id=>!held(b,id)&&original(G.definition(s,id))!==water)
    if(at<0)break
    const [id]=b.hand.splice(at,1)
    clearFace(b,id);b.draw.unshift(id)
  }
}
function summon(s){
  const b=s.battle
  b.clones??=[]
  if(b.clones.length>=limit||s.hp<=0)return
  const clone={id:'mirror_'+(b.nextMirror=(b.nextMirror||0)+1),turn:b.turn}
  b.clones.push(clone);note(b,'mirror-born',{clone:clone.id});return clone
}
function remove(b,clone,reason){
  if(clone&&take(b.clones,clone))note(b,'mirror-lost',{clone:clone.id,reason})
}
function endRound(b){
  for(const c of [...copies(b)])remove(b,c,'turn-end')
  delete b.mirrorFaces
}
function projected(s,d,m,p){
  const b=s.battle,n=copies(b).length
  const talent=p.blade?.images||0
  let count=Math.min(limit,n+talent)
  if(m?.mirror==='split')count=Math.min(limit,count+1)
  if(m?.mirror==='dodge')count=Math.min(limit,count+(p.choice?.batchIds?.length||0))
  return {count,talent}
}
function preview(s,d,p,effect){
  const key=effect.move?.mirror,n=projected(s,d,effect.move,p).count
  p.clones=n
  if(key==='shatter')p.hits=n
  if(key==='thousand'){p.hits=n+1;p.sync=n}
  if(key==='split')p.note='分身 '+copies(s.battle).length+' → '+n+' · 攻击2次'
  if(key==='dodge')p.note='洗回 '+(p.choice?.batchIds?.length||0)+' 张 · 分身 '+n
  if(key==='keep')p.note='排热25%，回手并借用所选牌的效果'
}
function acquire(s,zone,id){
  const b=s.battle
  if(!id||!take(b[zone],id))return false
  b.spent=b.spent.filter(uid=>uid!==id);delete b.dawnFees[id]
  b.hand.unshift(id);b.cardAcquisition[id]='search';trim(s)
  note(b,'mirror-search',{from:zone,uid:id});return true
}
function begin(s,d,ctx,p){
  const b=s.battle,effect=p.as||d,m=effect.move,key=m?.mirror,q=p.choice||{}
  if(b.kept)delete b.kept[d.id]
  for(const id of q.discard||[]){
    if(!take(b.hand,id))continue
    const home=b.carried?.[id]
    put(s,id,'discard');b.spent.push(id);delete b.dawnFees[id]
    if(!home||home===b.arm)G.book?.onSent(s,id,'hand',d,ctx)
    note(b,key==='copy'?'mirror-discard':'sun-discard',{target:id,name:real(s,id).name})
  }
  // Legacy saves may still have enemy 倒影. Age the same pre-existing
  // entities once per resolved card as before; new 倒影 never creates one.
  if(b.enemies.some(e=>e.reflectionOf))ctx.reflections=b.enemies.filter(e=>e.reflectionOf)
  if(p.fizzle||b.summon||ctx.source!=='player')return
  for(let i=0;i<(p.blade?.images||0);i++)summon(s)
  if(key==='split')summon(s)
  if(key==='pass'){remove(b,copies(b)[0],'sacrifice');p.recovered=acquire(s,'draw',q.obtain)}
  if(key==='copy'&&q.recover)p.recovered=acquire(s,'discard',q.recover)
  if(key==='keep'&&q.face){
    if(q.face!==original(d))(b.mirrorFaces??={})[d.id]=q.face
    else if(b.mirrorFaces)delete b.mirrorFaces[d.id]
    p.returns=true;p.recovered=true
    note(b,'mirror-face',{uid:d.id,face:q.face})
  }
  if(key==='reflect'&&acquire(s,'discard',q.recover)){
    for(const id of q.batchIds||[])acquire(s,'draw',id)
    p.recovered=true
  }
  if(key==='dodge'){
    const moved=[]
    for(const id of q.batchIds||[])if(take(b.discard,id)){
      b.spent=b.spent.filter(uid=>uid!==id);delete b.dawnFees[id];b.draw.push(id);moved.push(id);summon(s)
    }
    if(moved.length){b.draw=G._internals.shuffle(s,b.draw);note(b,'mirror-recycle',{uids:moved})}
  }
  if(key==='shatter'){
    p.hits=copies(b).length
    for(const c of [...copies(b)])remove(b,c,'detonate')
  }
  // Snapshot the earned companions, not the sword gauge. The snapshot is only
  // armed for a card's direct attack, never DOTs, a virtual borrow or a summon.
  if(m?.power)arm(s,ctx,effect)
}
function arm(s,ctx,d){
  const b=s.battle
  if(ctx.syncIds||ctx.source!=='player'||ctx.borrowed||ctx.echo||ctx.clone||ctx.shadow||ctx.dot||ctx.counter||b.summon||!copies(b).length)return
  ctx.syncIds=copies(b).map(c=>c.id);ctx.record=true
  note(b,'mirror-sync',{clones:ctx.syncIds,card:original(d)})
}
function hit(s,ctx,e){
  const b=s.battle
  if(ctx.shadow||ctx.source!=='player'||!ctx.weaponHit||!e.final&&!e.overkill||!copies(b).length)return 0
  let dealt=0
  for(const id of ctx.syncIds||[]){
    const unit=b.enemies.find(t=>t.instanceId===e.target&&G.attackable(b,t))
    if(!unit)break
    if(b.enemies[b.enemyIndex]!==unit&&!G.selectAttackTarget(s,b.enemies.indexOf(unit)))break
    const fixed=Math.round(e.final*.8)
    if(fixed>0||!unit.hp)dealt+=G.damageEnemy(s,fixed,'physical',{source:'player',card:ctx.card,shadow:id,weaponHit:true,hit:e.hit,hits:ctx.hits,fixed})
  }
  return dealt
}
// Resolve a destroyed image once, never as a defeated monster, even on a lethal wave.
function settle(s){
  const b=s.battle
  if(!b.enemies.some(e=>e.reflectionOf))return
  G._internals.saveEnemy(s)
  const saved=b.enemies[b.enemyIndex]
  for(const e of b.enemies){
    if(!e.reflectionOf||e.gone)continue
    const owner=living(b,e.reflectionOf)
    if(e.hp>0&&e.turnsLeft>0&&owner)continue
    e.gone=true
    const amount=Math.round(e.loss*.15)
    note(b,'reflection-end',{target:e.instanceId,parent:e.reflectionOf,amount})
    if(owner&&amount){
      G.selectEnemy(s,b.enemies.indexOf(owner))
      G.damageEnemy(s,amount,'physical',{source:'player',fixed:amount,refund:e.instanceId})
    }
  }
  b.enemies=b.enemies.filter(e=>!e.reflectionOf||!e.gone&&living(b,e.reflectionOf))
  const next=b.enemies.includes(saved)&&saved.hp>0?saved:living(b,saved.reflectionOf)||b.enemies.find(e=>e.hp>0)||b.enemies[0]
  G.loadEnemy(s,b.enemies.indexOf(next))
}

// Preserve the old enemy-image countdown and its existing settle/refund path
// for continued battles. A nested move can call finish twice on the same ctx.
function finish(s,ctx){
  if(!ctx.reflections?.length||ctx.mirrorsSettled)return
  ctx.mirrorsSettled=true
  for(const e of ctx.reflections)e.turnsLeft--
}
// New player companions have no HP/duration tick; they expire at the turn boundary.
export const mirror=G.mirror={selection,needs,reason,held,put,moveHand,enterHand,trim,summon,settle,
  preview,begin,arm,hit,endRound,effectFace,clearFace,done,hurt(){},finish}
