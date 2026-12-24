// Fujino brings her own two legal lists. Drawing the greatsword is a real
// non-damaging opener, so even a 1-HP foe sees her enter before the final hit.
const drawSword='link_style_oath'
const list=rows=>rows.flatMap(([id,n])=>Array(n).fill(id))
const greatsword=list([
  ['arts_oath_3',2],['arts_zenith_1',3],['arts_zenith_2',2],['arts_zenith_9',2],
  ['arts_lastlight_1',3],['arts_lastlight_3',3],['arts_lastlight_4',2],['arts_lastlight_7',1],['arts_lastlight_9',2]
])
const openingList=(G,s)=>[...s.loadouts.katana.filter(id=>!G.getContent().cards[id]?.link),drawSword]
const seed=221
function privateTurn(G,s,b,target,lesson){
  const saved=lesson.fighter,frame=saved?.frame||{turn:b.turn,energy:0,block:0,damageTaken:0,
    states:[],turnEffects:[],challengeStats:{cards:0,breaks:0},hand:[],draw:[],discard:[],excluded:[]}
  const templates=G.getContent().cards,faces=Object.create(templates)
  for(const [uid,id] of Object.entries(saved?.faces||{}))faces[uid]={...templates[id],origin:id,id:uid}
  const guest=s.battle={...frame,cardData:faces,enemies:[target],enemyIndex:0,
    roomKind:b.roomKind,monsterData:b.monsterData,rulesData:b.rulesData,events:b.events,deathQueue:b.deathQueue,
    damageDealt:b.damageDealt,turnDamage:b.turnDamage||0}
  G.loadEnemy(s,0)
  if(saved)s.rng=saved.rng
  else{
    // A normal initial shuffle, role-based opening deal and legal weapon
    // transfer. Her loadout's only transfer goes to the Lion Oath school.
    const opener=G._internals.shuffle(s,s.loadouts.katana)
    guest.hand=opener.slice(0,5);guest.draw=opener.slice(5)
    guest.enemies=[{...target}] // setting up her hand never clears the target's statuses
    G.arsenal.setup(s,'katana')
    guest.enemies=[target]
  }
  return guest
}
function choice(G,s,l){
  const b=s.battle
  const lit=b.heat>=b.heatCap*2,used=b.heatUsed,charge=b.heat
  const preferred=uid=>{
    const d=G.definition(s,uid),m=d.move||{},id=d.origin
    if(!l.step)return id===drawSword?1000:-1
    if(id==='arts_oath_3'&&l.step===1)return 500
    if(id==='arts_lastlight_9'&&lit)return 300
    if(id==='arts_lastlight_4'&&lit&&b.focus<100&&used<35)return 400
    if(id==='arts_lastlight_7'&&charge>=70&&!b.enemies[0].exposed&&used<35)return 390
    // Once the first real ward is down, build heat before the long finisher:
    // keep at most four strikes until the next ward. No HP/shield writes or extra turns.
    const foe=b.enemies[0]
    if(id==='arts_zenith_9'&&!foe.violet&&foe.thresholdDone?.includes('phase_1')&&!foe.thresholdDone.includes('phase_2')&&b.heatCap-charge>4*(m.heat||15))return -1
    if(id==='arts_zenith_9'&&b.enemies[0].airborne&&charge>=68&&charge<b.heatCap-30)return 320
    if(id==='arts_zenith_1'&&!b.enemies[0].airborne)return 200
    if(id==='arts_zenith_2'&&b.enemies[0].airborne)return 95
    if(id==='arts_lastlight_9'&&charge>=b.heatCap&&charge-used>130)return 75
    if(m.heat)return 30+m.heat+(m.draw?6:0)
    if(m.power&&m.finish&&charge>=70)return 20
    if(m.use&&used+29<charge)return 4
    return -1
  }
  const options=b.hand.map((uid,i)=>[i,G.cardReason(s,i)?-1:preferred(uid)]).filter(x=>x[1]>=0)
  options.sort((a,b)=>b[1]-a[1])
  return options[0]?.[0]
}
// One normal card per presentation beat. Never switch a player's weapon or
// simulate a second encounter. The surviving target, shields and death queue
// belong to the actual altar fight throughout.
export function fujinoCard(G,owner,target,lesson){
  const b=owner.battle
  const actor=G.newGame(seed)
  const equipped=G.arsenal.arm(actor,'katana')
  if(!equipped.ok)throw Error(equipped.reason)
  for(const [family,cards] of [['katana',openingList(G,actor)],['greatsword',greatsword]]){
    const why=G.arsenal.legal(actor,cards,family)
    if(why)throw Error(why)
    actor.loadouts[family]=cards
  }
  const guest=privateTurn(G,actor,b,target,lesson),index=choice(G,actor,lesson)
  if(index==null)throw Error('藤乃没有可接续的大剑牌')
  const id=G.definition(actor,guest.hand[index]).origin
  const hp=target.hp,from=b.events.length
  const res=G.resolveCard(actor,index,undefined,()=>{
    // DamageEnemy already updated THIS enemy after every hit. Reload only the
    // core's selected-unit projection, then settle phases/loot once on the owner.
    G.loadEnemy(owner,b.enemyIndex)
    b.damageDealt=guest.damageDealt;b.turnDamage=guest.turnDamage
    return G.settleGuestCard(owner)
  },'fujino')
  if(!res.ok)throw Error(res.reason)
  const {cardData,enemies,monsterData,rulesData,events,deathQueue,damageDealt,turnDamage,...frame}=guest
  if(owner.battle){
    lesson.fighter={rng:actor.rng,faces:Object.fromEntries(Object.entries(cardData).map(([uid,d])=>[uid,d.origin])),frame}
  }
  const hits=b.events.slice(from).filter(e=>e.type==='damage'&&e.source==='fujino')
  return {id,step:(lesson.step||0)+1,hp:target.hp,max:target.maxhp,heat:guest.heat,
    damage:hits.reduce((n,e)=>n+e.hp,0),shield:hits.reduce((n,e)=>n+(e.shield||0)+(e.violet||0),0),hits:hits.length,before:hp}
}
