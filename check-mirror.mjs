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
    // Manual choices are instance IDs. Cancelled or stale choices are side-effect free.
    {
      const {s,b,take,use}=setup(0,25)
      const a=take(copy),x=take(split),other=A.seek(s,d=>d.origin===split)
      assert.match(G.cardReason(s,1),/没有/)
      const before=JSON.stringify(b)
      for(const choice of [[],[a],['unknown'],[x,other]])assert(!G.dispatch(s,{type:'play',index:0,choice}).ok)
      assert.equal(JSON.stringify(b),before)
      const copied=use(a,other)
      assert.equal(copied.p.clones,2)
      assert.deepEqual([b.heat,b.heatUsed,b.clones.length],[50,0,2])
      assert(b.discard.includes(other)&&b.hand.includes(x))
      assert.equal(b.mirrorLast.card.name,'照影')
      assert.equal(copied.events.filter(e=>e.type==='card-start').length,1)
      const boom=use(shatter)
      assert.equal(boom.p.hits,3)
      assert.match(boom.p.note,/1800%/)
      assert.equal(boom.hits.length,3)
      assert.equal(boom.events.filter(e=>e.type==='mirror-discard').length,0)
      assert.deepEqual([b.heatUsed,b.clones.length,countWater(s)],[50,0,0])
      verifyPiles(s)
    }
    // The copied slam and its replay can cross 90%, but the grounded replay cannot detonate twice.
    {
      const {s,b,foe,use}=setup(0,25)
      foe.airborne=true
      const cut=use(copy,'katana_swallow')
      assert.equal(cut.hits.at(-1).slamDamage,7000)
      assert(!foe.airborne&&!foe.oboroMarks&&b.turn===1)
      const next=use(dodge)
      assert.deepEqual(Array.from(next.hits,h=>h.final),Array.from(cut.hits,h=>Math.round(h.final*.8)))
      assert(next.hits.every(h=>h.shadow&&!h.slam))
      assert(b.turn===1&&b.shieldTurn===b.turn&&foe.violet>0)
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
    // A real 250-damage 折花. Damage stays 200 even after crit, attack and defence change.
    {
      const {s,b,foe,take,use}=setup(0,25)
      s.atk=217
      use(reflect)
      use(split)
      const cut=use('katana_lotus_pluck')
      assert.equal(cut.hits[0].hp,250)
      assert.deepEqual(shots(b),[8,9,10])
      assert.equal(foe.lotusSeeds,1)
      s.crit=1;s.atk=1;foe.def=b.def=3000
      delete foe.airborne
      const next=use(dodge)
      assert.equal(next.p.echo,'复现「折花」×3 · 每具200伤害')
      assert.deepEqual(Array.from(next.hits,h=>h.hp),[200,200,200])
      assert.equal(next.total,600)
      assert(next.hits.every(h=>h.shadow&&!h.critical&&h.launch))
      assert.deepEqual([foe.lotusSeeds,foe.airborne,b.heat,b.heatUsed],[4,true,63,45])
      assert.deepEqual(shots(b),[7,8,9])
      const clip=cues(next.events,{type:'play'},false)[0]
      assert.equal(clip.repeat.clones.length,3)
      assert.equal(clip.impacts[0].hp,600)
      assert.match(G.cardReason(s,b.hand.indexOf(take(split))),/已达/)
      verifyPiles(s)
    }
    // 天华 repeats its field-wide sowing even when all the damage went to one target.
    for(const [cap,n,each] of [[200,1,2],[300,1,4],[300,3,5]]){
      const {s,b,foe,use}=setup(n,0,2,'lotus')
      b.heatCap=cap;b.swaps=cap/100-1
      const cast=use('katana_lotus_crown')
      assert.equal(cast.hits.length,cap/100)
      assert(cast.hits.every(h=>h.target===foe.instanceId))
      assert.deepEqual(Array.from(b.enemies,e=>e.lotusSeeds),[cap/100-1,cap/100-1])
      const echo=use('katana_retreat')
      assert.equal(echo.hits.length,n*cast.hits.length)
      assert.deepEqual(Array.from(b.enemies,e=>e.lotusSeeds),[each,each])
      verifyPiles(s)
    }
    {
      const {b,foe,use}=setup(1,0,1,'lotus')
      b.heatCap=300;b.swaps=2;b.hp=foe.hp=1
      use('katana_lotus_crown')
      assert.equal(b.mirrorLast.casts,1)
    }
    // The returned 点绯 consumes exactly the seeds left after all paid repeats.
    for(const [n,count] of [[0,2],[1,4],[2,4],[3,5]]){
      const {s,b,foe,use}=setup(n,100,1,'lotus')
      s.hp=700
      if(n===2)b.clones[1].hp=130 // Cannot pay 13% and keep 1 HP.
      const {uid}=use('katana_lotus_spark')
      assert.deepEqual([s.hp,foe.lotusSeeds],[570,2])
      const vent=use(uid)
      assert.deepEqual([s.hp,foe.lotusSeeds,b.heatUsed],[570+50*count,0,13])
      assert.equal(vent.p.heal,50*count)
      assert.equal(vent.events.find(e=>e.type==='heal').amount,50*count)
      verifyPiles(s)
    }
    // A lethal repeat redirects the main strike. Previewing it must leave the field intact.
    {
      const {s,b,foe,use}=setup(1,100,2,'lotus')
      s.hp=700
      const {uid}=use('katana_lotus_spark')
      b.hp=foe.hp=1
      b.enemies[1].lotusSeeds=1
      const before=JSON.stringify(b)
      assert.equal(G.combos.plan(s,G.definition(s,uid),b.hand.indexOf(uid)).heal,50)
      assert.equal(JSON.stringify(b),before)
      const vent=use(uid)
      assert.deepEqual([vent.hits.at(-1).target,b.enemies[1].lotusSeeds,s.hp],[b.enemies[1].instanceId,0,620])
    }
    for(const n of [1,3]){
      const {s,b,foe,use}=setup(n,100)
      b.block=30;b.clones[0].block=50
      use('katana_lotus_spark')
      assert.deepEqual([s.hp,b.block,foe.lotusSeeds],[900,0,2])
      const echo=use(dodge)
      assert.deepEqual([s.hp,b.heat,b.heatUsed,foe.lotusSeeds],[900,113,20,n===1?4:5])
      assert.equal(echo.events.filter(e=>e.type==='life-cost').length,n)
      assert.equal(b.clones[0].hp,920)
      for(const c of b.clones.slice(1))assert.equal(c.hp,870)
    }
    {
      const {s,b,use}=setup(0,100)
      s.hp=500
      const first=G.mirror.summon(s),second=G.mirror.summon(s)
      s.hp=1000
      first.block=25;second.hp=65
      use('katana_lotus_spark')
      const echo=use(dodge)
      assert.deepEqual([s.hp,first.hp,first.block,second.hp],[870,460,0,65])
      assert.deepEqual(shots(b),[9,10])
      assert.match(echo.p.echo,/×1/)
      assert.equal(echo.hits.length,1)
    }
    {
      const {s,b,foe,use}=setup(1,20)
      foe.states.push({id:'evasion',remaining:1,chance:1})
      assert.equal(use('katana_lotus_pluck').hits.length,0)
      foe.states=[]
      const next=use(dodge)
      assert.equal(next.hits.length,0)
      assert.equal(foe.lotusSeeds||0,0)
      assert.deepEqual(shots(b),[9])
      verifyPiles(s)
    }
    // Three sources of removal must not award a switch. Only normal exhaustion does.
    {
      const {s,b,foe}=setup()
      s.hp=255
      const c=G.mirror.summon(s)
      s.hp=400;b.block=100
      const second=G.mirror.summon(s)
      G.receiveDamage(s,90,foe.instanceId,{attack:true})
      assert.deepEqual([c.maxhp,c.hp,second.hp,s.hp,b.block,b.clones.length],[255,0,130,400,10,1])
      assert(!countWater(s))
    }
    {
      const {s,b,use}=setup(3,50)
      use(reflect)
      b.clones.forEach(c=>c.left=1)
      const result=use(shatter)
      assert.equal(result.events.filter(e=>e.type==='mirror-repeat').length,3)
      assert.equal(result.events.filter(e=>e.type==='mirror-lost'&&e.reason==='detonate').length,3)
      assert.equal(images(b).length,4)
      assert.equal(result.hits.length,15)
      assert(!b.clones.length&&!countWater(s))
    }
    {
      const {s,b,use}=setup(3,65)
      b.heatUsed=15
      const step=use(pass)
      const swap=step.events.find(e=>e.type==='weapon-swap')
      assert(swap.pass&&!swap.hot&&b.arm!=='katana')
      assert.deepEqual([b.heat,b.heatCap,b.heatUsed,b.clones.length],[65,100,35,2])
      assert(!countWater(s)&&!b.mirrorLast)
      const next=use(b.hand.find(id=>A.starter(G.definition(s,id))))
      assert(!next.events.some(e=>e.type==='mirror-repeat'))
      assert.deepEqual(shots(b),[10,10])
      verifyPiles(s)
    }

    {
      const {s,b,use,take}=setup()
      const step=take('katana_retreat')
      const echo=use(copy,step)
      assert.deepEqual([b.heat,b.heatUsed,b.evades,b.hand.length],[25,0,1,6])
      assert(b.discard.includes(step))
      assert.equal(echo.events.filter(e=>e.type==='mirror-discard').length,1)
      const again=use(dodge)
      assert.equal(b.evades,2)
      assert(!again.events.some(e=>e.type==='mirror-discard'))
      verifyPiles(s)
    }
    {
      const {s,b,use}=setup()
      const boom=use(copy,shatter)
      assert.equal(boom.hits.length,1)
      assert.deepEqual([b.heat,b.heatUsed,b.clones.length],[25,0,0])
      const swap=use(copy,'link_style_oath')
      assert.equal(swap.events.filter(e=>e.type==='weapon-swap').length,1)
      assert.deepEqual([b.arm,b.heat,b.heatUsed,b.heatCap],['greatsword',50,0,200])
      assert.equal(cues(swap.events,{type:'play'},false).filter(c=>c.transfer).length,1)
      verifyPiles(s)
    }
    {
      const {s,b,use}=setup(2)
      const swapped=use(copy,pass)
      assert(swapped.events.some(e=>e.type==='weapon-swap'&&e.pass))
      assert.deepEqual([b.heat,b.heatUsed,b.heatCap,b.clones.length],[25,0,100,1])
      assert(!b.mirrorLast&&!countWater(s))
      verifyPiles(s)
    }
    {
      const {s,b,take,use}=setup()
      const alias=take('soul_lord_0')
      use(copy,keep,alias)
      assert.equal(G.definition(s,alias).name,'留影')
      use('link_style_oath')
      assert.equal(b.arm,'greatsword')
      const i=b.hand.indexOf(alias)
      assert(i>=0)
      assert.match(G.cardReason(s,i),/击/)
      b.comboHits=6;b.heat=70;b.heatUsed=20
      assert(!G.cardReason(s,i))
      verifyPiles(s)
    }
    // Returned red cards have a different effect. Copy that face without charging its cost.
    for(const id of ['katana_lotus_spark','katana_lotus_rain','katana_lotus_blaze']){
      const {s,b,foe,take,use}=setup(0,60)
      const uid=take(id)
      s.hp=600;b.heatUsed=60;foe.lotusSeeds=2
      b.lotusReturns[uid]='vent'
      const cast=use(copy,uid)
      assert(cast.p.vent&&!cast.p.returns&&!cast.p.payment)
      assert.deepEqual([b.heat,b.heatUsed,foe.lotusSeeds],[85,60,0])
      assert.equal(s.hp,id.endsWith('spark')?700:600)
      assert.equal(b.heatCap,id.endsWith('blaze')?160:100)
      assert.equal(cast.hits.length,id.endsWith('rain')?3:1)
      assert(b.discard.includes(uid))
      verifyPiles(s)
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
      assert.deepEqual([G.definition(loaded,uid).name,loaded.battle.carried[uid],loaded.battle.clones[0].left],['留影','katana',9])
      const sword=b.hand.find(id=>G.definition(s,id).move?.power)
      const cut=use(uid,sword)
      assert(cut.hits.length>0)
      assert.equal(cut.p.copyId,G.katana.origin(s,sword))
      assert.deepEqual([b.heat,b.heatUsed,G.definition(s,uid).name],[50,25,'照影'])
      assert(b.piles.katana.discard.includes(uid)&&b.discard.includes(sword))
      verifyPiles(s)
    }
    {
      const {s,b,use,take}=setup(3,60)
      assert(!G.grantCard(s,water).ok&&!G.canAcquireCardDrop(s,water))
      const uid=take(pass)
      for(const op of ['generate','copy','transform'])G.effect(s,{op,id:water})
      assert.equal(b.hand[0],uid)
      assert(!countWater(s))
      use(pass)
      const next=A.deckKeys(b.arm).find(id=>A.starter(cards[id]))
      b.heat=0;b.heatUsed=0
      b.heatCap=500;b.swaps=5
      for(let i=0;i<10;i++){
        use(next)
        assert.deepEqual(shots(b),[10-i,10-i])
        assert.equal(countWater(s),0)
      }
      const tenth=use(next)
      assert.equal(tenth.p.clones,0)
      assert.match(tenth.p.detail,/2具分身本次到期/)
      assert.equal(tenth.events.filter(e=>e.type==='mirror-lost'&&e.reason==='expired').length,2)
      assert.deepEqual([b.clones.length,countWater(s)],[0,1])
      G.mirror.summon(s).left=1
      use(next)
      const duplicate=use(next)
      assert.equal(countWater(s),1)
      assert(!duplicate.events.some(e=>e.type==='card-granted'&&e.id===water))
      const turn=b.turn
      use(water)
      assert.deepEqual([b.arm,b.heatUsed,b.waterTurn],['katana',0,turn])
      G.mirror.summon(s).left=1
      use(reflect)
      use('link_random_hot')
      assert.equal(countWater(s),1)
      const why=()=>G.cardReason(s,b.hand.findIndex(id=>G.katana.origin(s,id)===water))
      assert.match(why(),/每回合/)
      b.heat=0;b.heatUsed=0
      assert(G.endTurn(s).ok)
      assert(!why())
      use(water)
      assert.equal(b.arm,'katana')
      verifyPiles(s)
    }
    for(const [n,total] of [[1,145],[2,190],[4,280]]){
      const {s,b,foe,use}=setup(n-1)
      use(reflect)
      if(n>1)use(dodge)
      const targets=images(b)
      assert.equal(targets.length,n)
      assert(targets.every(e=>e.hp===foe.hp&&!e.actionCount&&e.speed===0))
      assert.equal(G.actionGauges(s).length,2)
      assert(G.selectEnemy(s,1).ok)
      assert.equal(G.intent(s),null)
      G.selectEnemy(s,0)
      s.atk=100
      const hp=foe.hp
      G.effect(s,{op:'damage',mult:1,targetMode:'all'},{source:'player'})
      assert.equal(hp-foe.hp,100)
      for(const e of targets){
        assert.equal(e.loss,300)
        e.turnsLeft=0
      }
      foe.def=b.def=4000
      G.afterAction(s);G.afterAction(s)
      assert.equal(hp-foe.hp,total)
      assert.equal(images(b).length,0)
      assert.equal(damage(b.events).filter(h=>h.refund&&h.hp===45).length,n)
      assert.equal(countWater(s),0)
    }
    {
      const {s,b,foe,use}=setup()
      use(reflect)
      const image=images(b)[0],before=foe.hp
      assert(G.selectEnemy(s,1).ok)
      image.hp=b.hp=101
      assert.equal(G.damageEnemy(s,1000),101)
      G.afterAction(s)
      assert.equal(b.enemyIndex,0)
      assert.equal(before-foe.hp,15)
      assert.equal(images(b).length,0)
      assert(!b.events.some(e=>e.type==='enemy-death'))
    }
    {
      const {s,b,use}=setup(3,100)
      b.heatCap=300;b.swaps=2
      use(reflect)
      const first=images(b)[0]
      use(dodge)
      assert.deepEqual(Array.from(images(b),e=>e.turnsLeft),[9,10,10,10])
      use(thousand)
      assert.deepEqual(Array.from(images(b),e=>e.turnsLeft),[8,9,9,9])
      for(let i=0;i<8;i++)use(dodge)
      assert(!b.enemies.includes(first))
      assert.equal(images(b).length,3)
      assert(!images(b).some(e=>e.actionCount))
      use(dodge)
      assert(!images(b).length)
      assert.equal(countWater(s),1)
    }
    for(const perfect of [true,false]){
      const {s,b,foe,use}=setup(0,20)
      if(perfect)use(dodge)
      else b.evades=1
      const data=b.monsterData[foe.monsterId]
      ;(data.demoStats||data).randomSkills=[{id:'attack',name:'试招',power:1,hits:5}]
      b.atb=foe.atb=1000
      delete b.plannedIntent;delete foe.plannedIntent
      assert(G.endTurn(s).ok)
      assert(b.events.some(e=>e.type==='enemy-windup'&&e.hits===5))
      assert.equal(b.events.filter(e=>e.type==='evade').length,1)
      assert.deepEqual([s.hp,b.clones?.length||0,b.phantomEvades||0],[1000,+perfect,0])
    }
    // One/zero on entry retain the old single-detonation damage. A repeated
    // split can raise the number of strikes, not the already locked-in power.
    for(const [before,perMirror] of [[1,300],[2,600],[3,900]]){
      const {s,b,use}=setup(before,50)
      const cast=use(shatter)
      assert.equal(cast.p.base,perMirror)
      assert.equal(cast.p.hits,before)
      assert.equal(cast.total,sum(cast.hits))
      assert.equal(b.clones.length,0)
      verifyPiles(s)
    }
    {
      const {s,b,use}=setup(1,100)
      use(split)
      assert.equal(b.clones.length,2)
      const cast=use(shatter)
      assert.equal(cast.p.base,600)
      assert.equal(cast.p.hits,3)
      assert.equal(b.clones.length,0)
      verifyPiles(s)
    }
    for(const [cap,rounds,base] of [[100,4,595],[200,10,1105],[500,30,2805]]){
      const {s,b,use}=setup(3,50,2)
      b.heatCap=cap;b.swaps=cap/100-1;b.sparring='infinite'
      s.atk=1000
      const cast=use(thousand)
      assert.equal(cast.total,sum(cast.hits))
      assert.deepEqual([b.heat,b.heatUsed,cast.p.hits,cast.p.sync],[cap,0,rounds,3])
      assert.deepEqual(shots(b),[9,9,9])
      assert(!b.mirrorLast)
      const clip=cues(cast.events,{type:'play'},false).find(c=>c.kind==='strike')
      assert.equal(clip.sync.length,3)
      assert.equal(clip.hits.length,rounds*2)
      assert.equal(clip.shadows.length,rounds*6)
      const boom=use(shatter)
      assert.equal(boom.hits.length,6)
      for(const target of b.enemies){
        const on=e=>e.target===target.instanceId
        const hits=cast.hits.filter(on)
        assert.equal(hits.length,rounds*4)
        for(let i=0;i<hits.length;i+=4)for(const echo of hits.slice(i+1,i+4))assert.equal(echo.hp,hits[i].hp*.8)
        // 1% of 1000 attack at the existing +20% high-heat bonus is 12 actual damage.
        assert.equal(sum(hits)/12,base)
        assert.equal((sum(hits)+sum(boom.hits.filter(on)))/12,base+2700)
      }
      verifyPiles(s)
    }
    {
      const {b,use}=setup()
      const cast=use(thousand)
      assert.equal(cast.hits.length,14)
      assert.deepEqual(shots(b),[9])
      assert.equal(b.heat,100)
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
    const actor=b.clones[0]
    if(d.link?.reset)b.entered=['greatsword']
    const give=id=>{
      G.effect(s,{op:'generate',id})
      return b.hand.at(-1)
    }
    const uid=give(viaCopy?copy:id),path=viaCopy?[give(id)]:[]
    const other=give(d.move?.offering?'arts_twilight_8':reflect)
    if(G.mirror.needs(d.move))path.push(other)
    const cast=use(uid,...path)
    if(viaCopy)assert.equal(b.heat,100,id)
    verifyPiles(s)
    if(!b.clones.length||!b.mirrorLast)continue
    const replayed=d.move?.finish==='lanterns'?b.mirrorLast.card.id:uid
    const next=give(b.heat-b.heatUsed>=20?dodge:reflect)
    ;(b.kept??={})[next]=true
    const echoesNow=use(next)
    assert(echoesNow.events.some(e=>e.type==='mirror-repeat'),id)
    const actual=echoesNow.hits.filter(e=>e.shadow===actor.id)
    const first=cast.hits.filter(e=>e.skillId===replayed&&!e.shadow)
    assert.deepEqual(Array.from(actual,h=>h.final),Array.from(first,h=>Math.round(h.final*.8)),id)
    echoes+=actual.length
    verifyPiles(s)
  }
  console.log('Mirror: '+pool.length*2+' direct/copy cases and '+echoes+' replay hits checked.')
  console.log('Mirror: 8 cards, physical choices, cross-weapon replay, 10-use expiry, reflection returns, perfect evasion and both finishers passed.')
}
