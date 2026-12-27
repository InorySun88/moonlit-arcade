// Candle Altar only. Teach with physical cards from the equipped legal deck,
// through the same cost, target, damage and save path as any other encounter.
export const openingEnemy='encounter_early_flow_guard'
const k=id=>'katana_'+id
const sleeves={
  challenge:{deal:['basic','basic','retreat','combo','basic'],play:['basic','basic','retreat']},
  'all-cards':{deal:['basic','lotus_pluck','retreat','lotus_blaze','lotus_crown'],play:['basic','lotus_pluck','retreat','lotus_blaze']}
}
const origin=(G,s,uid)=>G.definition(s,uid)?.origin
export const startLesson=()=>({phase:'guide',step:'hp'})
const active=(s)=>s.battle?.worldEventId===openingEnemy&&s.openingLesson?.phase==='guide'
// Reorder the opening deal only when the player accepts the lesson and every
// physical card is already owned and present. Skip, old saves, and ordinary
// encounters keep the exact normal draw. No card, RNG, HP or resource is given.
function deal(G,s){
  const b=s.battle,plan=sleeves[s.campaignMode||'all-cards'],pool=[...b.hand,...b.draw]
  if(b.arm!=='katana'||!plan||b.hand.length<plan.deal.length)return null
  const chosen=[]
  for(const id of plan.deal){
    const i=pool.findIndex(uid=>origin(G,s,uid)===k(id))
    if(i<0)return null
    chosen.push(...pool.splice(i,1))
  }
  for(const [i,uid] of chosen.entries()){
    const at=b.hand.indexOf(uid)
    if(at>=0)[b.hand[i],b.hand[at]]=[b.hand[at],b.hand[i]]
    else{const j=b.draw.indexOf(uid);[b.hand[i],b.draw[j]]=[uid,b.hand[i]]}
  }
  return plan.play.map(k)
}
const ward=b=>b.enemies.find(e=>e.hp>0&&e.violet>0)
const endCards=(G,s,l)=>{delete l.uid;delete l.discard;delete l.plan;l.step=ward(s.battle)?'ward':'threshold'}
function dealStep(G,s,l){
  const b=s.battle,later=l.plan?.slice(l.count+1)??[]
  delete l.discard;delete l.uid
  // If an effect removed a future card, never manufacture it. Read the actual
  // hand instead. A support-only custom deck may get straight to free combat.
  let uid=b.hand.find((v,i)=>l.plan&&origin(G,s,v)===l.plan[l.count]&&!G.cardReason(s,i))
  if(!uid){
    if(l.plan&&l.count>=l.plan.length||!l.plan&&l.count>=2)return endCards(G,s,l)
    delete l.plan
    const eligible=b.hand.filter((v,i)=>{
      const d=G.definition(s,v),m=d?.move
      return m&&!d.link&&!m.finish&&m.book!=='isshin'&&!m.sleeve&&!G.mirror.needs(m)&&!G.combos.great.chooses(m)&&!G.book.chooses(m)&&!G.cardReason(s,i)
    })
    uid=eligible.find(v=>{const m=G.definition(s,v).move;return l.count?m.use:m.power&&m.heat})||eligible[0]
  }
  if(!uid)return endCards(G,s,l)
  const d=G.definition(s,uid)
  if(G.book.chooses(d.move)){
    const options=G.book.selection(s,d).options||[]
    // Keep the real finisher and its trigger available. Prefer an ordinary
    // discard, not an arbitrary link into another weapon.
    l.discard=options.find(v=>s.campaignMode==='challenge'&&origin(G,s,v)===k('combo'))||
      options.find(v=>!later.includes(origin(G,s,v))&&origin(G,s,v)!==k('lotus_crown')&&!G.definition(s,v).move?.book)||
      options.find(v=>!later.includes(origin(G,s,v))&&origin(G,s,v)!==k('lotus_crown'))||options[0]
  }
  l.step='card';l.uid=uid
}
export function nextLesson(G,s,step,skip=false){
  if(!active(s)||s.openingLesson.step!==step)return false
  const l=s.openingLesson
  if(skip||step==='ward'||step==='threshold'){
    s.openingLesson={phase:'player',...(!skip&&step==='threshold'?{awaitWard:true}:{})};return true
  }
  if(step!=='hp')return false
  l.plan=deal(G,s);l.count=0;dealStep(G,s,l);return true
}
// Copies with the same face are the same card to a player, so any of them follows the lesson.
export const sameCard=(G,s,a,b)=>{
  const x=G.definition(s,a),y=G.definition(s,b)
  return a===b||!!x&&!!y&&x.origin===y.origin&&x.name===y.name
}
export const lessonCard=(G,s,uid)=>s.openingLesson.step==='card'&&sameCard(G,s,uid,s.openingLesson.uid)
export function lessonAllows(G,s,a){
  if(!active(s))return true
  const l=s.openingLesson
  return a.type==='play'&&lessonCard(G,s,s.battle.hand[a.index])&&(!l.discard||(a.choice?.length===1&&sameCard(G,s,a.choice[0],l.discard)))
}
export function lessonAfterCard(G,s,l){
  if(active(s)&&l===s.openingLesson&&l.step==='card'){l.count++;dealStep(G,s,l)}
  else if(l?.phase==='player'&&l.awaitWard&&ward(s.battle)){
    // A custom deck may reach the real ward later; never display an invented
    // purple bar. Give the one live explanation, then hand back the controls.
    s.openingLesson={phase:'guide',step:'ward'}
  }
}
export const farewell=t=>({
  title:t('Candle Altar','烛火祭坛'),pose:'welcome',
  line:t('That covers the basics. The rest you’ll learn in battle.','基本操作就到这里。剩下的，你在实战里慢慢体会吧。')
})
