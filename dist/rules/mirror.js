import {G,cards,water} from './katana-schools.js'
import {sunChoice,gaugeLock} from './sun.js'

const limit=3,duration=10
const note=(b,type,data)=>b.events.push({type,turn:b.turn,...data})
const original=d=>d.origin||d.id
const living=(b,id)=>b.enemies.find(e=>e.instanceId===id&&e.hp>0)
const copies=b=>b.clones||[]
const held=(b,id)=>!!(b.kept?.[id]||(b.cardData[id]||cards[id])?.move?.retain)
const needs=m=>m?.copy||m?.retain||m?.offering

// Choices are physical cards. Copying another 照影 or a 留影 can require another choice.
function selection(s,d,path=[],automatic=false){
  const b=s.battle,discard=[],left=b.hand.filter(id=>id!==d.id)
  let source=d,retain
  const choices=Array.isArray(path)?path:[path]
  while(needs(source.move)){
    if(source.move.offering){
      if(discard.length&&gaugeLock(b,source.move))return {source,discard,fizzle:true}
      return sunChoice(s,source,left,discard,choices,automatic)
    }
    if(!left.length)break
    const copy=source.move.copy
    let id=choices[discard.length]
    if(id==null&&automatic){
      const score=id=>{
        const c=G.definition(s,id),m=c.move
        if(!copy)return m?.copy?8:m?.finish?6:held(b,id)?0:1
        if(m?.thousand)return 10
        if(m?.power)return 8
        if(m?.split||m?.reflect)return 7
        if(m?.retain&&left.length>1)return 3
        if(m?.copy||m?.pass||c.mantle)return 0
        return c.link?1:3
      }
      id=left.reduce((a,k)=>score(k)>score(a)?k:a)
    }
    if(id==null)return {options:left,discard,copy,source}
    if(!left.includes(id))return {reason:'请选择另一张仍在手中的牌'}
    if(!copy){retain=id;break}
    discard.push(id)
    left.splice(left.indexOf(id),1)
    source=G.definition(s,id)
  }
  if(!source.move?.sleeve&&choices.length>discard.length+(retain?1:0))return {reason:'手牌选择已改变'}
  return {discard,retain,source}
}

function reason(s,d){
  const b=s.battle,m=d.move,n=copies(b).length
  if(d.link?.water&&b.waterTurn===b.turn)return '「镜花水月」每回合只能发动1次'
  if(!m)return ''
  if((m.split||m.shatter||m.pass)&&!n)return '场上没有「术镜」'
  if(m.split&&n>=limit)return '术镜已达3具'
  if(m.pass&&!G.arsenal.targets(b,{}).length)return '本回合没有可换入的武器'
  if(m.reflect&&b.enemies[b.enemyIndex].reflectionOf)return '请选择敌人原身'
  if(m.offering)return selection(s,d).reason||''
  if(needs(m)&&!b.hand.some(id=>id!==d.id))return '需要另1张手牌'
  if(m.thousand&&b.heat>=b.heatCap)return '已达到热量上限'
  return ''
}

// A travelling physical card returns to its own pile as soon as it leaves the hand.
function put(s,id,zone){
  const b=s.battle,home=b.carried?.[id]
  if(b.kept)delete b.kept[id]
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
    b.draw.unshift(...b.hand.splice(at,1))
  }
}
function grant(s){
  const b=s.battle
  if(b.hand.some(id=>G.definition(s,id).name===cards[water].name))return
  G.effect(s,{op:'generate',id:water,mirrorReward:true})
  if(G.chapterOne?.active(s)&&!b.hand.some(id=>original(G.definition(s,id))===water))return
  trim(s)
  note(b,'card-granted',{id:water,text:'获得「镜花水月」'})
}
function summon(s){
  const b=s.battle
  b.clones??=[]
  if(b.clones.length>=limit||s.hp<=0)return
  const clone={id:'mirror_'+(b.nextMirror=(b.nextMirror||0)+1),hp:s.hp,maxhp:s.hp,block:0,left:duration}
  b.clones.push(clone)
  note(b,'mirror-born',{clone:clone.id,hp:clone.hp})
  return clone
}
function remove(b,clone,reason){
  if(!clone)return
  b.clones.splice(b.clones.indexOf(clone),1)
  note(b,'mirror-lost',{clone:clone.id,reason})
  if(reason==='expired')b.mirrorReward=true
}
function hurt(b,amount,source){
  if(!amount||b.summon)return
  for(const clone of [...copies(b)]){
    const dealt=amount*3,guard=Math.min(clone.block,dealt)
    clone.block-=guard
    const hp=Math.min(clone.hp,dealt-guard)
    clone.hp-=hp
    note(b,'mirror-hurt',{clone:clone.id,hp,shield:guard,source})
    if(!clone.hp)remove(b,clone,'defeated')
  }
}
const repeatDamage=h=>Math.round(h.final*.8)
const sacrifice=roster=>roster.reduce((a,c)=>a.left<=c.left?a:c)
function reflect(s,target){
  const b=s.battle,e=living(b,target)
  if(!e||e.reflectionOf)return
  const id='reflection_'+(b.nextMirror=(b.nextMirror||0)+1)
  b.enemies.push({instanceId:id,instanceOrder:b.nextUnitOrder++,monsterId:e.monsterId,reflectionOf:target,
    name:'倒影·'+e.name,kind:'reflection',level:e.level,hp:e.hp,maxhp:e.hp,atk:0,def:e.def,
    speed:0,atb:0,actionCount:0,enemyBlock:0,states:[],thresholdDone:[],thresholdQueue:[],
    turnsLeft:duration,loss:0,imbalance:0,imbalanceResistance:1,stolen:true,deathResolved:false})
  note(b,'reflection-born',{target:id,parent:target,hp:e.hp})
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

// A retained card can use an existing technique mirror, but carrying it
// does not let another weapon summon one. Preview and execution
// use the same rules for the physical card, the copied face and 万灯's borrow.
function projectedRoster(s,d,m,p,borrowed=false){
  const b=s.battle
  let n=copies(b).length
  const call=!!(d.move?.call&&b.arm==='katana'&&!b.summon&&!borrowed&&s.hp>0&&!n)
  if(call)n++
  const pass=!!(m?.pass&&!p.fizzle&&n)
  if(pass)n--
  const split=!!(m?.split&&n&&n<limit)
  // Only 万灯 may explicitly borrow a single Shatter attack with no mirror.
  return {call,pass,split,n,detonations:n||Number(!!borrowed)}
}
function preview(s,d,p,effect){
  const b=s.battle,m=effect.move
  const roster=projectedRoster(s,d,m,p,p.choice?.borrowed)
  p.clones=roster.n+Number(roster.split)
  if(m?.shatter)p.hits=roster.detonations
  if(m?.thousand)p.sync=roster.n+(p.blade?.images||0)
  if(p.fizzle)return
  if(m?.reflect)p.note='倒影 · 生命 '+b.enemies[b.enemyIndex].hp+' · 10次出手'
  if(m?.split)p.note='分身 '+copies(b).length+' → '+p.clones+' 具'
  if(m?.pass)p.note=roster.pass?'献祭1具 · 随机换武 · 保留热量上限':'没有可献祭的术镜 · 不换武'
  if(m?.phantom)p.note='完全闪避 +1 · 成功后召唤分身'
  if(m?.retain)p.note='选择1张手牌，换武时保留'
  if(m?.copy)p.note='选择1张手牌送入墓地'
}

function fixedHit(s,clone,card,h){
  const b=s.battle,unit=living(b,h.target)
  if(!unit)return 0
  if(unit!==b.enemies[b.enemyIndex])G.selectEnemy(s,b.enemies.indexOf(unit))
  const fixed=repeatDamage(h)
  return G.damageEnemy(s,fixed,'physical',{source:'player',card,shadow:clone.id,weaponHit:true,
    hit:h.hit,hits:h.hits,fixed,lift:h.lift,slam:h.slam})
}
function hit(s,ctx,event){
  const h={target:event.target,hit:event.hit,hits:ctx.hits,final:event.final}
  let damage=0
  for(const id of ctx.syncIds||[])damage+=fixedHit(s,{id},ctx.card,h)
  return damage
}
function begin(s,d,ctx,p){
  const b=s.battle,card=p.as||d,m=card.move
  if(b.kept)delete b.kept[d.id]
  for(const id of p.choice?.discard||[]){
    b.hand.splice(b.hand.indexOf(id),1)
    put(s,id,'discard')
    b.spent.push(id)
    delete b.dawnFees[id]
    G.book?.onSent(s,id,'hand',d,ctx)
    note(b,d.move?.copy?'mirror-discard':'sun-discard',{target:id,name:G.definition(s,id).name})
  }
  if(!copies(b).length&&!b.phantomEvades&&d.move?.school!=='mirror'&&!b.enemies.some(e=>e.reflectionOf))return
  const existing=[...copies(b)],roster=projectedRoster(s,d,m,p,ctx.borrowed)
  ctx.reflections=b.enemies.filter(e=>e.reflectionOf)
  if(roster.call)summon(s)
  if(roster.pass){
    remove(b,sacrifice(copies(b)),'sacrifice')
    p.passed=true
  }
  // 气刃镜像 only exist for this move. 千影 can also mobilize its persistent 术镜.
  ctx.skillImages=Array.from({length:p.blade?.images||0},(_,i)=>'blade_image_'+i)
  ctx.sync=m?.thousand?[...copies(b)]:[]
  // Real technique mirrors and evades are already-earned effects, not gauges.
  // A physical card ages them even after swapping, but a virtual borrow does not.
  ctx.ageMirrors=ctx.borrowed?[]:(m?.thousand?ctx.sync:existing)
  ctx.syncIds=[...ctx.sync.map(c=>c.id),...ctx.skillImages]
  if(ctx.syncIds.length){
    note(b,'mirror-sync',{clones:ctx.syncIds,card:original(card)})
    if(m?.power||m?.counter)ctx.record={}
  }
  if(m?.shatter){
    p.hits=roster.detonations
    for(const c of [...copies(b)])remove(b,c,'detonate')
  }
  if(roster.split)summon(s)
  if(m?.reflect&&!p.fizzle)reflect(s,b.enemies[b.enemyIndex].instanceId)
  if(m?.phantom)b.phantomEvades=(b.phantomEvades||0)+1
  if(p.choice?.retain)(b.kept??={})[p.choice.retain]=true
}
function finish(s,ctx){
  if(ctx.mirrorsSettled)return
  ctx.mirrorsSettled=true
  const b=s.battle
  for(const id of ctx.skillImages||[])note(b,'mirror-lost',{clone:id,reason:'resolved'})
  for(const c of ctx.ageMirrors||[])if(copies(b).includes(c))c.left--
  for(const c of [...copies(b)])if(!c.left)remove(b,c,'expired')
  for(const e of ctx.reflections||[])e.turnsLeft--
  if(b.mirrorReward){delete b.mirrorReward;grant(s)}
}
export const mirror=G.mirror={selection,needs,reason,held,put,moveHand,enterHand,trim,summon,hurt,settle,preview,
  begin,hit,finish}
