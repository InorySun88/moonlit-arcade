import assert from 'node:assert/strict'
export function checkMirror({G,battle,disciplines,verifyPiles}){
  const ids=disciplines.mirror.cards
  const [split,pass,shatter,copy,keep,reflect,dodge,thousand]=ids
  const M=G.mirror,done=M.done
  const {cards}=G.getContent()
  assert.deepEqual(ids.map(id=>cards[id].name),['叠影','度影','镜华·碎月','照影','留影','倒影','残影','镜华·千影'])
  assert.deepEqual(ids.map(id=>{const m=cards[id].move;return [m.use||0,m.heat||0,m.power||0]}),[[25,0,115],[20,0,0],[50,0,300],[0,25,0],[25,0,0],[0,20,140],[20,0,0],[0,100,100]])
  function fixture(){
    const s=battle('mirror',7351,2),b=s.battle
    b.draw.push(...b.hand.splice(0));for(const e of b.enemies){e.def=0}
    function take(id){
      let uid=G.arsenal.seek(s,c=>c.origin===id)
      if(!uid){G.effect(s,{op:'generate',id});uid=b.hand.at(-1)}
      assert.equal(G.katana.origin(s,uid),id);return uid
    }
    function use(uid,path){const i=b.hand.indexOf(uid),d=G.definition(s,uid),before=b.events.length,p=G.combos.plan(s,d,i,path)
      assert(i>=0,uid);const r=G.dispatch(s,{type:'play',index:i,choice:path});assert(r.ok,d.name+' '+r.reason)
      return {p,r,events:b.events.slice(before),hits:b.events.slice(before).filter(e=>e.type==='damage'&&e.target!=='player'&&!e.refund)}}
    function grave(id){const uid=take(id);b.hand.splice(b.hand.indexOf(uid),1);b.discard.push(uid);return uid}
    return {s,b,take,use,grave}
  }
  {const {s,b,take,use}=fixture()
    b.heat=25
    const uid=take(split),result=use(uid);assert.equal(b.clones.length,1)
    assert.deepEqual([b.heat,b.heatUsed,b.bookGauge],[25,25,25]);assert.equal(result.hits.length,4)
    for(let i=0;i<4;i+=2){const [master,image]=result.hits.slice(i,i+2);assert(!master.shadow);assert(image.shadow);assert.equal(master.target,image.target);assert.equal(image.final,Math.round(master.final*.8))}
    const restored=G.migrate(JSON.parse(JSON.stringify(s)))
    assert.deepEqual(JSON.parse(JSON.stringify(restored.battle.clones)),JSON.parse(JSON.stringify(b.clones)))
    assert.equal(restored.battle.bookGauge,25)
    M.endRound(b);assert.equal(b.clones.length,0);verifyPiles(s)
  }
  {const {s,b,take,use}=fixture();b.heat=55
    const uid=take(pass);assert.match(G.cardReason(s,b.hand.indexOf(uid)),/分身/)
    M.summon(s)
    const d=G.definition(s,uid),q=M.selection(s,d,[]),id=q.options.find(id=>G.katana.origin(s,id)===shatter)||q.options[0]
    assert.equal(q.zone,'牌堆');const before=JSON.stringify(b)
    assert(!G.dispatch(s,{type:'play',index:b.hand.indexOf(uid),choice:['missing']}).ok);assert.equal(JSON.stringify(b),before)
    const r=use(uid,[id]);assert.equal(r.hits.length,0);assert.equal(b.clones.length,0);assert(b.hand.includes(id)&&!b.draw.includes(id));verifyPiles(s)
  }
  {const {s,b,take,use}=fixture();b.heat=50
    for(let i=0;i<3;i++)M.summon(s)
    const r=use(take(shatter))
    assert.equal(r.p.hits,3);assert.equal(r.hits.length,6)
    assert(!r.hits.some(e=>e.shadow));for(const enemy of b.enemies)assert.equal(r.hits.filter(e=>e.target===enemy.instanceId).length,3)
    assert.equal(b.clones.length,0);verifyPiles(s)
  }
  {const {s,b,take,grave,use}=fixture();const from=grave(dodge),uid=take(copy),other=take(split),d=G.definition(s,uid)
    const q=M.selection(s,d,[other]);assert.equal(q.zone,'墓地');assert(q.options.includes(from)&&q.options.includes(other)&&q.options.includes(done))
    const r=use(uid,[other,from]);assert.equal(r.hits.length,0);assert(b.hand.includes(from)&&!b.discard.includes(from)&&b.discard.includes(other))
    const second=take(copy),third=take(keep);use(second,[third,done]);assert(b.discard.includes(third));verifyPiles(s)
  }
  {const {s,b,take,use}=fixture();b.heat=80;const uid=take(keep),target=take(split),targetBefore=JSON.stringify(G.definition(s,target).move)
    assert.equal(use(uid,[target]).hits.length,0);assert(b.hand.includes(uid)&&b.hand.includes(target));assert.equal(b.heatUsed,25)
    assert.equal(b.mirrorFaces[uid],split);assert.equal(JSON.stringify(G.definition(s,target).move),targetBefore)
    const loaded=G.migrate(JSON.parse(JSON.stringify(s)));assert.equal(loaded.battle.mirrorFaces[uid],split)
    assert.equal(use(uid).hits.length,4);assert.equal(b.heatUsed,50);assert(b.discard.includes(uid)&&b.hand.includes(target));assert(!b.mirrorFaces?.[uid]);verifyPiles(s)
  }
  {const {s,b,take,grave,use}=fixture();const from=grave(split),uid=take(reflect),d=G.definition(s,uid),q=M.selection(s,d,[])
    const choices=q.options.filter(id=>id!==done).slice(0,2);assert(choices.length)
    const r=use(uid,choices);assert.equal(r.hits.length,1);assert(b.hand.includes(from));for(const id of choices)assert(b.hand.includes(id)&&!b.draw.includes(id))
    assert(!b.enemies.some(e=>e.reflectionOf));verifyPiles(s)
  }
  {const {s,b,take,grave,use}=fixture();b.heat=55;const g=[grave(copy),grave(pass),grave(shatter)],n=grave(reflect),uid=take(dodge)
    const before=JSON.stringify(b);assert(!G.dispatch(s,{type:'play',index:b.hand.indexOf(uid),choice:[g[0],g[0]]}).ok);assert.equal(before,JSON.stringify(b))
    const r=use(uid,g);assert.equal(r.hits.length,0);assert.equal(b.clones.length,3);assert(b.discard.includes(n));for(const x of g)assert(!b.discard.includes(x));verifyPiles(s)
  }
  {const {s,b,take,use}=fixture();for(let i=0;i<8;i++)M.summon(s);assert.equal(b.clones.length,5)
    const uid=take(thousand),r=use(uid),master=r.hits.filter(e=>!e.shadow),image=r.hits.filter(e=>e.shadow)
    assert.deepEqual([r.p.hits,r.p.sync,master.length,image.length,b.heat,b.bookGauge],[6,5,12,60,100,25])
    assert.equal(master[2].raw,master[0].raw*.8);for(let i=0;i<r.hits.length;i+=6)for(const z of r.hits.slice(i+1,i+6)){assert(z.shadow);assert.equal(z.target,r.hits[i].target);assert.equal(z.final,Math.round(r.hits[i].final*.8))}
    verifyPiles(s)
  }
  {
    // Identical starting hand and seed; adding four earned images changes only
    // independent landed damage. No second weapon roll, shield proc or gauge gain.
    const trial=n=>{
      const {s,b,take,use}=fixture(),uid=take(reflect)
      for(let i=0;i<n;i++)M.summon(s)
      const isSplit=id=>G.katana.origin(s,id)===split, deckSplits=b.draw.filter(isSplit)
      assert(deckSplits.length>0&&!b.discard.some(isSplit),'fixture: 叠影 in the deck, none in the graveyard')
      assert(!M.selection(s,G.definition(s,uid),[]).options,'倒影 must not offer deck choices without a graveyard 叠影')
      b.turnEffects.push({op:'damage_shield',ratio:1})
      const r=use(uid),master=r.hits.filter(h=>!h.shadow)
      assert(!r.events.some(e=>e.type==='mirror-search')&&deckSplits.every(id=>b.draw.includes(id)),'倒影 searched without first recovering 叠影')
      assert.equal(master.length,1);assert.equal(r.hits.filter(h=>h.shadow).length,n)
      return [s.rng,b.block,b.bookGauge,master[0].final,r.events.filter(e=>e.type==='skill-impact').length]
    }
    assert.deepEqual(trial(4),trial(0))
  }
  for(const rank of [0,1,2,3]){
    const {s,b,take,use}=fixture();b.bookRank=rank;b.heat=25;b.bookGauge=0
    use(take(split));assert.deepEqual([b.clones.length,b.bookGauge],[rank+1,25]);verifyPiles(s)
  }
  {const {s,b,take,use}=fixture();b.heat=20;b.bookGauge=100
    const uid=take(split),i=b.hand.indexOf(uid);assert.match(G.cardReason(s,i),/差5/)
    b.heat=25;use(uid);assert.deepEqual([b.bookRank,b.bookGauge,b.heat,b.heatUsed,b.heatCap,b.refined,b.clones.length],[1,25,0,0,200,1,2]);verifyPiles(s)
  }
  checkMirrorReview({G,battle,disciplines,verifyPiles})
  // Two schools coexist. 留影 borrows the printed move but does not borrow its
  // weapon-wide passives, pay the second card, or consume that physical UID.
  {const {s,b,take,use}=fixture();b.heat=75
    const uid=take(keep),target=take('weapon_greatsword');use(uid,[target]);M.summon(s)
    const before=b.block,r=use(uid),master=r.hits.find(h=>!h.shadow)
    assert(master.hp>0&&!master.greatOverflow);assert.equal(r.hits.filter(h=>h.shadow).length,1)
    assert.equal(b.block-before,Math.round(master.hp*.35));assert.equal(b.heatUsed,50);assert(b.hand.includes(target));verifyPiles(s)
  }
  {const {s,b,take,use}=fixture();b.heat=75
    const uid=take(keep),target=take('arts_oath_3');use(uid,[target]);const obtain=take('weapon_greatsword')
    b.hand.splice(b.hand.indexOf(obtain),1);b.draw.push(obtain);b.block=s.hp+50
    const d=G.definition(s,uid),choice=M.selection(s,d,[]);assert(choice.sword&&choice.mode==='heart'&&choice.options.includes(obtain))
    const before=JSON.stringify(b);assert(!G.dispatch(s,{type:'play',index:b.hand.indexOf(uid),choice:['invalid']}).ok);assert.equal(JSON.stringify(b),before)
    const r=use(uid,[obtain]);assert(r.hits.length&&b.hand.includes(obtain)&&!b.draw.includes(obtain)&&b.hand.includes(target));assert.equal(b.heatUsed,50);assert.equal(b.block,0);verifyPiles(s)
  }
  for(const air of [false,true]){
    const {s,b,take,use,grave}=fixture();b.heat=75
    const uid=take(keep),target=take('arts_zenith_7');use(uid,[target]);const morning=grave('arts_zenith_1'),cloud=grave('arts_zenith_4')
    b.enemies[b.enemyIndex].airborne=air
    const r=use(uid,['recover']);assert.equal(!!r.p.fizzle,!air);assert.equal(r.hits.length,air?1:0)
    if(air){assert(r.hits[0].slam);assert(b.hand.includes(morning)&&b.hand.includes(cloud));assert(!b.discard.includes(morning)&&!b.discard.includes(cloud))
      const quote=r.p.zenithForecast[0].powers[0],actual=Math.round(r.hits[0].raw/G.actorAtk(s)*100)
      assert.equal(quote,actual,'katana-borrowed Ray quotes only its actual copied power, without +50% native Zenith')
      assert.equal(quote,Math.round(r.p.power),'borrowed Ray has no native air multiplier')
    }
    else assert(b.discard.includes(morning)&&b.discard.includes(cloud))
    assert(b.hand.includes(target));assert.equal(b.heatUsed,50);verifyPiles(s)
  }
  {const {s,b,take,use}=fixture();b.heat=25;b.bookGauge=100
    use(take(split));assert.equal(b.clones.length,2);assert.equal(b.bookGauge,25)
    use(take('link_weapon_greatsword'));assert.equal(b.arm,'greatsword');assert.equal(b.clones.length,2);assert.equal(b.bookGauge,0)
    const uid=take('weapon_greatsword');b.block=0;const result=use(uid)
    const attacks=result.hits,master=attacks.find(h=>!h.shadow),ward=result.events.find(e=>e.type==='oath-ward')
    assert.equal(attacks.filter(h=>h.shadow).length,2);assert.equal(ward.hp,master.hp)
    assert.equal(b.block,Math.round(master.hp*.05)+Math.round(master.hp*.35))
    b.heat=b.heatCap;const cap=b.heatCap
    use(take('arts_lastlight_4'));assert.equal(b.greatCharges,1);assert.equal(b.heat,0);assert.equal(b.heatCap,cap+100)
    use(take('link_weapon_daggers'));assert.equal(b.clones.length,2);assert.equal(b.greatCharges,1);assert.equal(b.heatCap,cap+200)
    G.combos.endRound(b);assert.equal(b.clones.length,0);assert.equal(b.greatCharges,0);assert.equal(b.heatCap,cap+100);verifyPiles(s)
  }
  console.log('镜华书站：八张牌，实体选区、共享气刃、80%逐击同步、五分身上限、回合清除及继续读档通过')
}

// Review #217: arrange physical cards from the real preset, then execute the
// actual hint, auto-turn, return-to-hand, swap and save continuation pathways.
export function checkMirrorReview({G,battle,disciplines,verifyPiles},only){
  const [split,,shatter,,keep,reflect]=disciplines.mirror.cards
  const M=G.mirror,A=G.arsenal
  const ok=r=>assert(r?.ok,r?.reason)
  function fixture(prepare){
    const s=battle('mirror',7351,2,undefined,prepare),b=s.battle
    b.draw.push(...b.hand.splice(0))
    function seek(origin){
      const id=b.hand.find(id=>G.katana.origin(s,id)===origin)||A.seek(s,d=>d.origin===origin)
      assert(id,origin);assert(!G.definition(s,id).temporary,origin+' is physical')
      return id
    }
    function play(id,choice){const index=b.hand.indexOf(id);assert(index>=0);ok(G.dispatch(s,{type:'play',index,choice}))}
    return {s,b,seek,play}
  }
  if(!only||only==='hint')for(const n of [3,4,5]){
    const {s,b,seek}=fixture()
    b.heat=60
    const uid=seek(shatter);seek(reflect);seek(split)
    for(let i=0;i<n;i++)M.summon(s)
    const before=JSON.stringify(s),human=G.combos.hint(s),auto=G.combos.hint(s,true)
    assert.equal(JSON.stringify(s),before,'hint must not spend RNG or change piles')
    assert.equal(b.hand[human],uid,n+' images: manual hint')
    assert.equal(b.hand[auto],uid,n+' images: auto hint')
    const mark=b.events.length
    ok(G.autoTurn(s))
    const first=b.events.slice(mark).find(e=>e.type==='card-start')
    assert.equal(first?.instanceId,uid,n+' images: actual first auto card')
    if(s.battle===b)verifyPiles(s)
  }
  if(!only||only==='trim'){
    const {s,b,seek,play}=fixture()
    b.heat=80
    const uid=seek(keep),target=seek(split)
    play(uid,[target]);assert.equal(b.mirrorFaces[uid],split)
    // Put the actual returning card last, then overflow with one actual search.
    while(b.hand.length<=A.ceiling(s))assert(A.seek(s,()=>true))
    b.hand.push(...b.hand.splice(b.hand.indexOf(uid),1))
    const hand=b.hand.slice(),draw=b.draw.slice(),rng=s.rng
    M.trim(s)
    assert.deepEqual(Array.from(b.hand),Array.from(hand.slice(0,-1)))
    assert.deepEqual(Array.from(b.draw),[uid,...draw])
    assert.equal(s.rng,rng,'trimming is not a shuffle')
    assert(!b.mirrorFaces?.[uid],'trimmed physical 留影 must forget its borrowed face')
    assert.equal(A.seek(s,d=>d.id===uid),uid)
    assert.equal(M.effectFace(b,G.definition(s,uid)).move.mirror,'keep')
    assert.equal(s.rng,rng);M.trim(s);verifyPiles(s)
  }
  if(!only||only==='swap'){
    const {s,b,seek,play}=fixture(p=>{
      const deck=p.loadouts.greatsword.slice(),i=deck.indexOf('link_weapon_hammer')
      assert(i>=0);deck[i]='link_weapon_katana'
      ok(G.dispatch(p,{type:'weaponDeck',family:'greatsword',cards:deck}))
    })
    b.heat=80
    const uid=seek(keep),target=seek(split),link=seek('link_style_oath'),turn=b.turn
    play(uid,[target]);assert.equal(b.mirrorFaces[uid],split)
    const before=JSON.stringify(s)
    assert(!A.swap(s,{link:{family:'katana'}},{}).ok)
    assert.equal(JSON.stringify(s),before,'a rejected swap cannot clear the face')
    play(link);assert.equal(b.arm,'greatsword')
    assert(!b.mirrorFaces?.[uid],'leaving the weapon forgets the face')
    play(seek('link_weapon_katana'))
    assert.equal(b.arm,'katana');assert.equal(b.turn,turn)
    assert(b.hand.includes(uid)||b.draw.includes(uid),'same physical 留影 returns with its pile')
    assert.equal(M.effectFace(b,G.definition(s,uid)).move.mirror,'keep')
    verifyPiles(s)
  }
  if(!only||only==='fill'){
    const {s,b,seek,play}=fixture()
    b.heat=80
    const uid=seek(keep),target=seek(split)
    play(uid,[target]);assert.equal(b.mirrorFaces[uid],split)
    // Role-based opening fill exchanges a redundant support for an actual
    // opener. Keep is the last redundant support in a full hand.
    b.draw.push(...b.hand.filter(id=>id!==uid));b.hand=[uid]
    for(const origin of [disciplines.mirror.cards[1],disciplines.mirror.cards[6],'link_style_oath',shatter])seek(origin)
    b.hand.push(...b.hand.splice(b.hand.indexOf(uid),1))
    assert.equal(b.hand.length,5)
    A.fill(s,true)
    assert(b.draw.includes(uid)&&!b.hand.includes(uid),'role refill exchanges physical 留影')
    assert(!b.mirrorFaces?.[uid],'role refill must forget the borrowed face')
    verifyPiles(s)
  }
  if(!only||only==='other-departures'){
    const {s,b,seek,play}=fixture()
    b.heat=80
    const uid=seek(keep),target=seek(split)
    play(uid,[target]);assert.equal(b.mirrorFaces[uid],split)
    const control=G.migrate(JSON.parse(JSON.stringify(s)))
    delete control.battle.mirrorFaces
    G.effect(s,{op:'hand_to_deck'});G.effect(control,{op:'hand_to_deck'})
    assert(!b.mirrorFaces?.[uid])
    assert(b.draw.includes(uid)&&!b.hand.includes(uid))
    assert.deepEqual(Array.from(b.draw),Array.from(control.battle.draw))
    assert.equal(s.rng,control.rng,'returning a hand to the deck must preserve shuffle RNG')
    // A saved inactive face from a pre-fix battle must not leak on reload.
    const old=JSON.parse(JSON.stringify(s))
    old.battle.mirrorFaces={[uid]:split}
    const recovered=G.migrate(old)
    assert(!recovered.battle.mirrorFaces?.[uid])
    assert.deepEqual(Array.from(recovered.battle.draw),Array.from(b.draw))
    assert.equal(recovered.rng,s.rng)
    verifyPiles(recovered)
  }
  if(!only||only==='legacy'){
    const f=fixture(),{s,b}=f
    // Exact old reflection entity schema (old main 5ca69c9 mirror.reflect).
    // Use a shortened remaining duration and an already-paid 120 HP loss.
    const owner=b.enemies[0],image={instanceId:'reflection_legacy',instanceOrder:b.nextUnitOrder++,monsterId:owner.monsterId,reflectionOf:owner.instanceId,
      name:'倒影·'+owner.name,kind:'reflection',level:owner.level,hp:owner.hp-120,maxhp:owner.hp,atk:0,def:owner.def,
      speed:0,atb:0,actionCount:0,enemyBlock:0,states:[],thresholdDone:[],thresholdQueue:[],
      turnsLeft:2,loss:120,imbalance:0,imbalanceResistance:1,stolen:true,deathResolved:false}
    b.enemies.push(image)
    delete b.mirrorBookVersion
    b.heat=80
    const uid=f.seek(keep),target=f.seek(reflect)
    const restored=G.migrate(JSON.parse(JSON.stringify(s))),r=restored.battle
    const saved=r.enemies.find(e=>e.instanceId===image.instanceId)
    assert(saved);assert.equal(saved.turnsLeft,2)
    const mark=r.events.length
    ok(G.dispatch(restored,{type:'play',index:r.hand.indexOf(uid),choice:[target]}))
    assert.equal(saved.turnsLeft,1,'one card ages old 倒影 exactly once')
    assert(r.enemies.includes(saved))
    const resumed=G.migrate(JSON.parse(JSON.stringify(restored))),q=resumed.battle
    assert.equal(q.enemies.find(e=>e.instanceId===image.instanceId).turnsLeft,1)
    ok(G.dispatch(resumed,{type:'play',index:q.hand.indexOf(uid)}))
    assert(!q.enemies.some(e=>e.instanceId===image.instanceId),'old 倒影 expires')
    assert.equal(q.events.slice(mark).filter(e=>e.type==='reflection-end'&&e.target===image.instanceId&&e.amount===18).length,1)
    assert.equal(q.events.slice(mark).filter(e=>e.type==='damage'&&e.refund===image.instanceId).length,1)
    assert(!q.allDefeated.some(e=>e.instanceId===image.instanceId))
    assert(!q.resolvedDeaths.includes(image.instanceId),'old reflection is not a defeated monster')
    verifyPiles(resumed)
  }
  console.log('镜华审核回归：'+(only||'3/4/5真实提示与自动出牌、离手清除、旧倒影计时与返伤')+' 通过')
}
