import assert from 'node:assert/strict'
import {cues} from './dist/duel.js'
import {mirrorReplacement,water} from './dist/rules/katana-schools.js'

export function checkMirror({G,battle,disciplines,verifyPiles}){
  const A=G.arsenal,ids=disciplines.mirror.cards
  const [split,pass,shatter,copy,keep,reflect,dodge,thousand]=ids
  const {cards}=G.getContent()
  assert.deepEqual(ids.map(id=>cards[id].name),['叠影','度影','镜华·碎月','照影','留影','倒影','残影','镜华·千影'])
  assert.equal(ids.filter(id=>cards[id].move.finish).length,2)
  for(const id of Object.keys(mirrorReplacement))assert(!cards[id]&&!A.base.includes(id))
  assert(!A.base.includes(water)&&!A.fits(water,'greatsword'))
  const countWater=s=>s.battle.hand.filter(id=>G.definition(s,id).name==='镜花水月').length
  const shots=b=>b.clones.map(c=>c.left)
  const images=b=>b.enemies.filter(e=>e.reflectionOf)
  const damage=events=>events.filter(e=>e.type==='damage')
  const sum=hits=>hits.reduce((n,h)=>n+h.hp,0)
  const reload=s=>G.migrate(JSON.parse(JSON.stringify(s)))
  function setup(n=0,heat=0,foes=1,style='mirror'){
    const s=battle(style,7351,foes),b=s.battle,foe=b.enemies[0]
    b.draw.push(...b.hand.splice(0))
    b.heat=heat
    s.crit=s.dodge=0
    s.hp=s.maxhp=1000
    b.def=0
    for(const e of b.enemies)e.def=0
    for(let i=0;i<n;i++)G.mirror.summon(s)
    function take(id){
      if(b.hand.includes(id))return id
      const existing=b.hand.find(k=>G.katana.origin(s,k)===id)
      if(existing)return existing
      const drawn=A.seek(s,c=>c.origin===id)
      if(drawn)return drawn
      G.effect(s,{op:'generate',id})
      const temp=b.hand.at(-1)
      assert.equal(G.katana.origin(s,temp),id)
      return temp
    }
    function use(id,...choice){
      const uid=take(id),path=choice.length?choice.map(take):undefined
      const i=b.hand.indexOf(uid),d=G.definition(s,uid),p=G.combos.plan(s,d,i,path)
      const from=b.events.length,res=G.dispatch(s,{type:'play',index:i,choice:path})
      assert(res.ok,d.name+' '+res.reason)
      const events=b.events.slice(from)
      return {uid,p,events,hits:damage(events),total:res.damage}
    }
    return {s,b,foe,take,use}
  }
  const rng=G.rng
  try{
    G.rng=()=>.5
    {
      const {s,b,foe,take,use}=setup(0,25)
      const a=take(copy),x=take(split),other=A.seek(s,d=>d.origin===split)
      assert.match(G.cardReason(s,1),/没有/)
      const before=JSON.stringify(b)
      for(const choice of [[],[a],['unknown'],[x,other]])assert(!G.dispatch(s,{type:'play',index:0,choice}).ok)
      assert.equal(JSON.stringify(b),before)
      const copied=use(a,other)
      assert.deepEqual([b.heat,b.heatUsed,b.clones.length,copied.hits.length],[50,0,2,2])
      assert(b.discard.includes(other)&&b.hand.includes(x)&&!b.mirrorLast)
      const boom=use(shatter);assert.equal(boom.p.hits,2);assert.equal(boom.hits.length,2)
      assert.deepEqual([b.heatUsed,b.clones.length,countWater(s)],[50,0,0])
      assert.equal(b.bladeGauge,100);verifyPiles(s)
    }
    {
      const {s,b,use}=setup(0,25)
      const native=use(copy,shatter)
      assert.equal(native.p.hits,1)
      assert.equal(native.hits.length,1)
      assert(native.events.some(e=>e.type==='mirror-born'))
      assert(native.events.some(e=>e.type==='mirror-lost'&&e.reason==='detonate'))
      assert.equal(b.clones.length,0)
      verifyPiles(s)
    }
    {
      const {s,b,use}=setup(0,50)
      const native=use(thousand)
      assert.equal(native.p.sync,1)
      assert.equal(native.hits.length,native.p.hits*2)
      assert(native.events.some(e=>e.type==='mirror-born'))
      assert.equal(b.clones.length,1)
      verifyPiles(s)
    }
    {
      const {s,b,take,use}=setup()
      const [tooth,,,,,,sleeve]=disciplines.sleight.cards
      const a=take(copy),chosen=take(sleeve),other=take(tooth)
      const prompt=G.combos.plan(s,G.definition(s,a),0,[chosen]).prompt
      assert.deepEqual([...prompt.options],[other])
      const result=use(a,chosen,other)
      assert.deepEqual([b.heat,b.moon,result.hits.length],[25,0,1])
      for(const uid of [a,chosen,other])assert.equal(b.discard.filter(id=>id===uid).length,1)
      verifyPiles(s)
    }
    {
      const {s,b,foe,use}=setup(0,0)
      use(reflect);assert.equal(images(b).length,1)
      const e=images(b)[0],hp=foe.hp
      assert(!e.actionCount&&!e.speed);assert.equal(G.actionGauges(s).length,2)
      G.selectEnemy(s,b.enemies.indexOf(e));assert.equal(G.intent(s),null)
      s.atk=100;G.effect(s,{op:'damage',mult:1,targetMode:'single'},{source:'player'})
      assert.equal(e.loss,300);e.turnsLeft=0
      G.afterAction(s);G.afterAction(s);assert.equal(foe.hp,hp-45);assert.equal(images(b).length,0)
      assert.equal(damage(b.events).filter(h=>h.refund).length,1)
    }
    {
      const {s,b,use}=setup(2,65)
      const cast=use(pass);assert(cast.events.some(e=>e.type==='weapon-swap'&&e.pass))
      assert.deepEqual([b.heat,b.heatUsed,b.heatCap,b.clones.length],[65,20,100,1])
      assert.deepEqual(shots(b),[9],'度影 spends only the selected technique mirror and does not reset the survivor')
      assert(!b.mirrorLast&&!countWater(s));verifyPiles(s)
    }
    {
      const {s,b,use}=setup(1,50)
      b.clones[0].left=1;const step=use('katana_mirror_keep',reflect)
      assert(step.events.some(e=>e.type==='mirror-lost'&&e.reason==='expired'))
      assert.equal(countWater(s),1)
      assert.equal(G.grantCard(s,water).ok,false)
    }
    {
      const {s,b,foe,use}=setup(0,20);use(dodge);s.dodge=0
      let received=0
      assert(G.katana.enemyAttack(s,foe.instanceId,()=>received++))
      assert.deepEqual([received,b.phantomEvades,b.clones.length],[0,0,1])
    }
    {
      const {s,b,use}=setup(2,50)
      const cast=use(thousand),clip=cues(cast.events,{type:'play'},false).find(c=>c.kind==='strike')
      assert.equal(cast.p.sync,2);assert.equal(clip.sync.length,2)
      assert.equal(cast.hits.length,cast.p.hits*3);assert.equal(clip.shadows.length,cast.p.hits*2)
      assert.deepEqual(shots(b),[9,9]);verifyPiles(s)
    }
    {
      const {s,b,take,use}=setup(0,25)
      const name=take(keep)
      take(copy)
      G.effect(s,{op:'hand_to_deck'})
      assert.deepEqual(Array.from(b.hand),[name])
      const uid=take(copy),second=A.seek(s,d=>d.origin===copy)
      use(name,uid)
      assert.equal(G.definition(s,uid).name,'留影')
      assert.equal(G.definition(s,second).name,'照影')
      use('link_style_oath')
      assert.equal(b.arm,'greatsword')
      assert(b.hand.includes(uid)&&!b.hand.includes(second))
      assert.deepEqual([G.definition(s,uid).heldName,b.heatUsed],['照影',25])
      verifyPiles(s)
      const loaded=reload(s)
      verifyPiles(loaded)
      assert.deepEqual([G.definition(loaded,uid).name,loaded.battle.carried[uid],loaded.battle.clones.length],['留影','katana',1])
      const sword=b.hand.find(id=>G.definition(s,id).move?.power)
      const cut=use(uid,sword)
      assert(cut.hits.length>0&&cut.hits.every(h=>!h.shadow),'an earned technique mirror does not replay an ordinary carried attack')
      assert.equal(cut.p.copyId,G.katana.origin(s,sword))
      assert.deepEqual([b.heat,b.heatUsed,G.definition(s,uid).name],[50,25,'照影'])
      assert(b.piles.katana.discard.includes(uid)&&b.discard.includes(sword))
      verifyPiles(s)
    }
    // An old save stores both catalog entries and physical copies, including switched-out hands.
    {
      const {s,b,use}=setup(0,25)
      use('link_style_oath')
      const pile=b.piles.katana,physical=[...pile.hand,...pile.draw].filter(uid=>b.cardData[uid].move)
      const old='glint ripple ward turn twin bell shard moon dawn'.split(' ').map(k=>'katana_mirror_'+k)
      const deck=[...old,...old,...old.slice(0,2)]
      assert.equal(physical.length,deck.length)
      s.loadouts.katana=[...deck,...A.presets.mirror.slice(-4)]
      s.deck=s.loadouts.katana.slice()
      for(const [i,uid] of physical.entries()){
        const key=deck[i]
        b.cardData[key]={id:key,move:{school:'mirror',echo:100}}
        b.cardData[uid]={...b.cardData[key],id:uid,origin:key}
        s.souls.red[key]=3
      }
      const save=reload(s),f=save.battle
      assert.equal(A.preset(save,'katana'),'mirror')
      assert.deepEqual([...f.piles.katana.hand],[...pile.hand])
      assert.deepEqual([...f.piles.katana.draw],[...pile.draw])
      assert.equal(f.cardData[physical[0]].origin,copy)
      for(const key of old)assert(!f.cardData[key]&&!save.souls.red[key])
      assert.deepEqual([f.arm,f.heat,f.heatCap],['greatsword',25,200])
      verifyPiles(save)
      verifyPiles(reload(save))
    }
  }finally{G.rng=rng}
  // Exercise every weapon technique and switch both directly and through 照影.
  // Use separate temporary IDs even when 照影 copies another 照影.
  const pool=[...Object.values(disciplines).flatMap(d=>d.cards),...G.getContent().arsenal.links]
  let echoes=0
  for(const viaCopy of [false,true])for(const id of pool){
    const d=cards[id],style=d.move?.school||(d.link.family==='katana'?'daggers':'katana')
    const {s,b,use}=setup(1,75,2,viaCopy?'mirror':style)
    if(d.move?.chilian||d.move?.sunStrike)b.sun=40
    if(d.move?.fence)b.block=50
    if(d.move?.drop)b.moon=40
    if(d.move?.school==='swarm'){
      b.sun=b.moon=100;b.sunTurn=b.moonTurn=b.turn
      b.lastHits={[b.enemies[0].instanceId]:2}
    }
    if(d.link?.reset)b.entered=['greatsword']
    const give=id=>{
      G.effect(s,{op:'generate',id})
      return b.hand.at(-1)
    }
    if(['sheathe','link'].includes(d.move?.book)){
      const target=give(d.move.book==='sheathe'?'katana_isshin':'katana_lotus_graft')
      b.hand.splice(b.hand.indexOf(target),1);b.discard.push(target);b.spent.push(target)
    }
    const uid=give(viaCopy?copy:id),path=viaCopy?[give(id)]:[]
    if(d.move?.book==='crown'&&!viaCopy){assert.match(G.cardReason(s,b.hand.indexOf(uid)),/焚苑/);verifyPiles(s);continue}
    const other=give(d.move?.offering?'arts_twilight_8':reflect)
    if(G.mirror.needs(d.move))path.push(other)
    const cast=use(uid,...path)
    if(viaCopy&&d.move?.book==='crown')assert(cast.p.fizzle&&!cast.hits.length,'照影 is not 焚苑 and cannot activate 天华')
    if(viaCopy&&['sheathe','isshin'].includes(d.move?.book))assert.deepEqual([cast.p.heat,b.turn,b.heat],[100,2,0],'照影 pays its own heat before the valid 归刃 / 一闪 sequence ends the turn')
    else if(viaCopy)assert.equal(b.heat,100,id)
    verifyPiles(s)
    assert(!cast.events.some(e=>e.type==='mirror-repeat'),id)
    assert.equal(b.bladeGauge||0,b.arm==='katana'?b.bladeGauge||0:0)
    echoes+=cast.hits.filter(h=>h.shadow).length
  }
  console.log('Mirror: '+pool.length*2+' direct/copy cases; physical selections, simultaneous strikes, expiry, evasion, reflection refund, swaps and saves passed.')
}
