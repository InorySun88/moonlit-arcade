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
      b.turnEffects.push({op:'damage_shield',ratio:1})
      const r=use(uid),master=r.hits.filter(h=>!h.shadow)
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
  console.log('镜华书站：八张牌，实体选区、共享气刃、80%逐击同步、五分身上限、回合清除及继续读档通过')
}
