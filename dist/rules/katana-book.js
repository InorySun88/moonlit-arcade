// Root-scoped reactions. Pile moves keep their physical UID and their source/zone.
import {G} from './katana-schools.js'
import * as spirit from './katana-spirit.js'
import {isBook} from './katana-book-data.js'
const bdef=(s,id)=>G.definition(s,id)
const key=(s,id)=>bdef(s,id)?.move?.book
const school=(s,id)=>bdef(s,id)?.move?.school
const log=(b,type,extra={})=>b.events.push({type,turn:b.turn,...extra})
const live=b=>b.enemies[b.enemyIndex]?.hp>0||b.enemies.some(e=>e.hp>0)
function target(s){
  const b=s.battle
  if(b.enemies[b.enemyIndex]?.hp>0)return true
  const next=b.enemies.findIndex(e=>e.hp>0)
  if(next<0)return false
  G.selectEnemy(s,next);return true
}
const rand=(s,pool)=>pool.length?pool[Math.floor(G.rng(s)*pool.length)]:null
const remove=(xs,id)=>{const at=xs.indexOf(id);if(at<0)return false;xs.splice(at,1);return true}
const unspend=(b,id)=>{b.spent=b.spent.filter(x=>x!==id);delete b.dawnFees[id]}
function draw(s,n,trim=true){
  if(n>0)G.effect(s,{op:'draw',amount:n})
  if(trim)G.mirror.trim(s)
}
function shuffle(s){const b=s.battle;b.draw=G._internals.shuffle(s,b.draw)}
function back(s,id){
  const b=s.battle
  if(!remove(b.discard,id))return false
  unspend(b,id);b.draw.push(id);return true
}
// The physical 莲华 pays once, even if its first impact opens a new wave.
export function settleLink(s,d,p){
  const b=s.battle,pool=b.discard.slice(),picked=new Set()
  // Uniform sampling without replacement. Only shrink the sampling window;
  // retain the relative order of every UID left in the actual graveyard.
  for(let n=pool.length;n>pool.length-p.hits;n--){
    const i=Math.floor(G.rng(s)*n)
    picked.add(pool[i]);pool[i]=pool[n-1]
  }
  b.discard=b.discard.filter(id=>!picked.has(id))
  b.spent=b.spent.filter(id=>!picked.has(id))
  for(const id of picked){delete b.dawnFees[id];b.draw.push(id)}
  shuffle(s);b.heatUsed+=p.linkVent
  log(b,'book-link',{source:d.id,returned:p.hits,vent:p.linkVent})
}
function hand(s,from,id){
  const b=s.battle
  if(!id||!remove(b[from],id))return
  unspend(b,id);b.hand.unshift(id);b.cardAcquisition[id]='search';G.mirror.trim(s)
}
export const chooses=m=>['vortex','step','zanshin'].includes(m?.book)
export function selection(s,d,path=[]){
  const b=s.battle,choices=Array.isArray(path)?path:[path]
  let ids=b.hand.filter(id=>id!==d.id)
  if(d.move.book==='zanshin'){
    // Two cards already in the draw pile need no shuffle. Without passives or
    // queued effects, the ordinary draw only changes these private UID lists.
    if(b.draw.length>=2&&!s.graySlots?.length&&!b.triggerQueue?.length){
      G._internals.draw({battle:{draw:b.draw.slice(-2),discard:[],hand:ids}},2)
    }else{
      const view=structuredClone({...s,checkpoint:null,lastBattle:null})
      view.battle.hand=ids.slice();draw(view,2,false);ids=view.battle.hand
    }
  }
  if(!ids.length)return choices.length?{reason:'手牌选择已改变'}:{source:d}
  if(!choices.length)return {source:d,options:ids,book:true}
  if(choices.length!==1||!ids.includes(choices[0]))return {reason:'请选择一张可送墓的手牌'}
  return {source:d,book:true,discardId:choices[0]}
}
export function lock(s,d){
  const b=s.battle,k=d.move?.book
  if(k==='blaze'&&!b.hand.some(id=>id!==d.id))return '需将另一张手牌送入墓地'
  if(k==='crown')return '仅在被焚苑从手牌送墓时发动'
  if(k==='sheathe'&&!b.discard.some(id=>key(s,id)==='isshin'))return '墓地没有一闪'
  if(k==='link'&&!b.discard.length)return '墓地没有可洗回的牌'
  return ''
}
const chain=ctx=>ctx.bookChain??={seen:new Set(),count:0,guarded:false}
// A physical card can react once for each type of event in a single root chain.
// Separate root plays can legally retrieve a previously exiled 迅雷.
function once(b,c,kind,id){
  const token=kind+':'+id
  if(c.seen.has(token))return false
  if(c.count>=64){if(!c.guarded)log(b,'book-chain-limit',{count:c.count});c.guarded=true;return false}
  c.seen.add(token);c.count++;return true
}
function eventStart(s,d,why){
  const b=s.battle
  G.startCard(s,d,{},0)
  Object.assign(b.events.at(-1),{bookTrigger:why})
}
function castEffect(s,d,ctx,{amount,mode='single',hits=1,extra=0,why,attack=true}){
  if(!target(s))return
  const b=s.battle,q=spirit.quote(s,d,null,{attack,opening:false})
  const child={card:d,source:'player',damage:0,weaponHit:attack,bookChain:chain(ctx),fromBook:true}
  eventStart(s,d,why)
  spirit.applyQuote(s,{blade:q},child)
  if(extra&&spirit.native(b,d))spirit.charge(b,extra)
  if(amount&&hits){
    child.lifesteal=q?.drain
    const scale=b.scale/100*(1+(q?.bonus||0)/100)*(b.heat>=50?1.2:1)*(1+(b.riposte||0)/100)
    G.effect(s,{op:'damage',mult:amount/100*scale,hits,targetMode:mode},child)
  }
  ctx.damage=(ctx.damage||0)+child.damage
  log(b,'book-effect',{source:d.origin||d.id,instanceId:d.id,why,amount,hits})
  return child
}
function send(s,from,id,source,ctx,defer){
  const b=s.battle
  if(!remove(b[from],id))return false
  const home=b.carried?.[id]
  G.mirror.put(s,id,'discard');b.spent.push(id);delete b.dawnFees[id]
  log(b,'book-send',{id,from,source:source.origin||source.id})
  if(home&&home!==b.arm)return true
  if(defer)defer.push({id,from,source})
  else onSent(s,id,from,source,ctx)
  return true
}
// Only actual card effects send: normal play, reshuffle, deck refill/trim and turn end never enter here.
export function onSent(s,id,from,source,ctx={}){
  const b=s.battle,d=bdef(s,id),k=d?.move?.book
  if(!d||!isBook(d)||!source||source.id===id||!['spark','rain','graft','pluck','crown'].includes(k)||!live(b))return
  const physical=G.getContent().cards[source.origin||source.id]||source
  if(k==='pluck'&&from!=='hand'||k==='crown'&&(from!=='hand'||physical.move?.book!=='blaze'))return
  const c=chain(ctx)
  if(!once(b,c,'sent',id))return
  const red=physical.move?.school==='lotus'
  if(k==='spark'){castEffect(s,d,ctx,{why:'送墓回手',attack:false});hand(s,'discard',id);return}
  if(k==='crown'){
    // Return every card first, then gain the turn buff; the separate cost is never waived.
    const n=b.discard.length
    for(const uid of [...b.discard])back(s,uid)
    if(n)shuffle(s)
    const before=b.lotusAttack||0
    b.lotusAttack=Math.min(200,before+n*5)
    log(b,'book-crown',{source:d.id,returned:n,before,after:b.lotusAttack})
    if(b.heat>=b.heatCap){castEffect(s,d,ctx,{why:'焚苑送墓',attack:false});log(b,'book-cost-blocked',{source:d.id});return}
    b.heat=Math.min(b.heatCap,b.heat+100)
    castEffect(s,d,ctx,{amount:225,why:'焚苑送墓'});return
  }
  if(k==='pluck'){
    castEffect(s,d,ctx,{amount:115,why:'从手牌送墓'})
    hand(s,'draw',rand(s,b.draw.filter(uid=>school(s,uid)==='lotus')));return
  }
  const child=castEffect(s,d,ctx,{amount:81,mode:'all',extra:15,why:'送墓'})
  if(!child||!red)return
  if(k==='graft'){draw(s,1);return}
  // Freeze the top three before reactions can move or reshuffle the deck.
  const batch=[],top=b.draw.slice(-3).reverse()
  for(const uid of top)send(s,'draw',uid,d,ctx,batch)
  for(const e of batch){
    if(!target(s))break
    if(spirit.native(b,d))spirit.charge(b,15)
    const previous=child.damage
    G.effect(s,{op:'damage',mult:.81*(1+(child.blade?.bonus||0)/100)*(b.heat>=50?1.2:1)*b.scale/100,targetMode:'all'},child)
    ctx.damage=(ctx.damage||0)+child.damage-previous
    onSent(s,e.id,e.from,e.source,ctx)
  }
}
function pursuit(s,id,from,d,ctx){
  const b=s.battle,c=chain(ctx)
  if(!target(s)||!b[from].includes(id)||!once(b,c,'thunder',id))return
  remove(b[from],id);unspend(b,id);G.mirror.put(s,id,'excluded')
  castEffect(s,bdef(s,id),ctx,{amount:50,extra:15,why:'迅雷追击'})
}
function thunder(s,p,d,ctx){
  const b=s.battle,c=chain(ctx),self=d.move.book==='thunder'
  if(!target(s))return
  if(self)c.seen.add('thunder:'+d.id)
  // Hand pursuits happen on another Oboro play; an active or triggered Thunder
  // on an airborne target can add two distinct reserve cards in total.
  const held=self?[]:(p.heldThunder||[]).filter(id=>b.hand.includes(id))
  if(!self&&!held.length)return
  const extra=b.enemies[b.enemyIndex].airborne
    ?['draw','discard','excluded'].flatMap(z=>b[z].filter(id=>key(s,id)==='thunder'&&id!==d.id&&!c.seen.has('thunder:'+id)).map(id=>[id,z])).slice(0,Math.max(0,2-(c.thunderExtras||0))):[]
  c.thunderExtras=(c.thunderExtras||0)+extra.length
  for(const id of held)pursuit(s,id,'hand',d,ctx)
  for(const [id,z] of extra)pursuit(s,id,z,d,ctx)
}
function recast(s,id,ctx,mode){
  const b=s.battle,d=bdef(s,id),k=d?.move?.book,c=chain(ctx)
  if(!d||!b.discard.includes(id)||!once(b,c,'grave',id)||!target(s))return false
  const why=G.combos.reason(s,d)
  if(why||!remove(b.discard,id))return false
  const saved=b.resolvingCard,child={source:'player',card:d,damage:0,bookChain:c,fromBook:true}
  const p=G.combos.plan(s,d,-1);b.resolvingCard=id
  try{
    if(p.invalid)return false
    G.startCard(s,d,p,0);b.events.at(-1).bookTrigger=mode
    G.combos.resolve(s,d,child,p)
    if(k==='isshin'&&mode==='归刃'&&b.isshin)b.isshin.sheathed=true
    ctx.damage=(ctx.damage||0)+child.damage
    return true
  }finally{b.resolvingCard=saved;if(!b.discard.includes(id))b.discard.push(id)}
}
export function afterMove(s,d,p,ctx){
  const b=s.battle,m=d.move,k=m.book,foe=b.enemies[b.enemyIndex]
  const owns=spirit.native(b,d)&&!p.as&&!ctx.borrowed
  const grave=(want)=>b.discard.filter(id=>id!==d.id&&want(bdef(s,id)))
  const discardHand=()=>{const id=p.bookPick||b.hand[0];return id&&send(s,'hand',id,d,ctx)}
  if(k==='step'){b.bookEvades=Math.min(3,(b.bookEvades||0)+1);if(discardHand())draw(s,1)}
  if(k==='vortex'){if(p.bookAir&&owns)spirit.charge(b,35);if(discardHand())draw(s,1)}
  if(k==='zanshin'){draw(s,2,false);discardHand();G.mirror.trim(s)}
  if(k==='sheathe'){
    const uid=rand(s,grave(c=>c.move?.book==='isshin'))
    if(uid&&recast(s,uid,ctx,'归刃')){
      back(s,uid)
      const other=rand(s,grave(c=>c.move?.school==='oboro'));if(other)back(s,other)
      shuffle(s);draw(s,1)
    }
  }
  if(k==='leap'&&p.bookAir){
    const pool=grave(c=>c.move?.school==='oboro'&&!chain(ctx).seen.has('grave:'+c.id)&&!G.combos.reason(s,c))
    if(pool.length)recast(s,rand(s,pool),ctx,'升月')
  }
  if(k==='swallow'&&owns)b.oboroStacks=0
  if(k==='spark'){
    const uid=rand(s,b.draw.filter(id=>id!==d.id&&school(s,id)==='lotus'))
    if(uid)send(s,'draw',uid,d,ctx)
  }
  if(k==='veil')for(let n=0;n<3&&owns&&(b.bookGauge||0)>=10;n++){
    const uid=rand(s,grave(c=>c.move?.school==='lotus'));if(!uid)break
    back(s,uid);spirit.charge(b,-10);G.effect(s,{op:'heal',amount:Math.round(G.actorAtk(s)*.3)},ctx)
    if(n===2||b.bookGauge<10||!grave(c=>c.move?.school==='lotus').length)shuffle(s)
  }
  // A borrowed face keeps the copying card's original payment and payload.
  if(k==='link'&&p.linkVent==null){
    for(let i=0;i<p.hits;i++){const uid=rand(s,b.discard);if(!uid)break;back(s,uid)}
    if(p.hits)shuffle(s)
  }
  if(k==='blaze'){
    draw(s,5)
    for(const e of ctx.bookSent||[])onSent(s,e.id,e.from,e.source,ctx)
  }
  if(m.school==='oboro'&&!p.as&&!ctx.borrowed)thunder(s,p,d,ctx)
}
export function beforeMove(s,d,ctx,p){
  const b=s.battle
  if(d.move?.book==='blaze'){
    const batch=[]
    for(const id of [...b.hand])send(s,'hand',id,d,ctx,batch)
    ctx.bookSent=batch
  }
  if(d.move?.book==='swallow')ctx.bookMaxHp=(p.blade?.stacks||0)/100
}
export function dealFlags(b,list,cards){
  b.bookDeck=list.some(id=>isBook(cards[id]));b.mirrorDeck=list.some(id=>cards[id]?.move?.school==='mirror')
}
export function guard(s,source){
  const b=s.battle,st=b.isshin,whole=!!st?.book
  if(b.summon||!whole&&!(b.bookEvades>0))return false
  if(!whole)b.bookEvades--
  log(b,'evade',{target:'player',source});G.trigger(s,'evade',{})
  if(whole&&b.refined>0&&b.bookGauge>0){
    b.refined--
    const d=st.card
    log(b,'card-start',{id:d.origin||d.id,instanceId:d.id,name:d.name+'反击',presentation:true,forced:true,targetSide:'enemy',targetMode:'all',targets:b.enemies.filter(e=>e.hp>0).map(e=>e.instanceId),artId:st.sheathed?'katana_sheathe_isshin':d.origin||d.id})
    G.effect(s,{op:'damage',mult:st.mult,targetMode:'all'},{source:'player',card:d,counter:true,guaranteedHit:true,blade:st.blade,damage:0})
  }
  return true
}
export const book=G.book={selection,chooses,guard,onSent}
