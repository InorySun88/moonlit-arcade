import assert from 'node:assert/strict'

export function checkBook({G,battle,play,index,verifyPiles,cardRule,forecast}){
  const A=G.arsenal,cards=G.getContent().cards
  const moon=key=>'katana_'+key,lotus=key=>'katana_lotus_'+key
  const setup=(style,names,qty=1)=>{
    const s=battle(style,913721,qty),b=s.battle
    b.sparring='infinite';s.crit=0
    b.draw.push(...b.hand.splice(0))
    for(const id of names)assert(A.seek(s,c=>c.origin===id),id)
    return {s,b}
  }
  const evt=(b,id)=>b.events.filter(e=>e.type==='damage'&&e.skillOrigin===id&&e.source==='player')
  const take=(s,uid,choice)=>{const r=G.playCard(s,s.battle.hand.indexOf(uid),choice);assert(r.ok,r.reason);return r}
  const place=(s,where,id)=>{const b=s.battle
    assert(A.seek(s,d=>d.origin===id,{recover:true,excluded:true}),id)
    const uid=b.hand.pop();b[where].push(uid);return uid
  }
  // Preview the five consecutive forms, including real minimum fee and hit count.
  {
    const {s,b}=setup('oboro',[moon('basic')]);const uid=b.hand[0],d=G.definition(s,uid)
    for(const [i,rate] of [12,6,3,3,3,12].entries()){
      b.formIndex=i%5;const p=G.combos.plan(s,d,0)
      assert.deepEqual([p.price.amount,p.base,p.hits],[rate,i%5===4?70:78,i%5===4?3:1])
    }
  }
  // An unrelated +40 cap and all same-turn Mirror openings survive book-tier replacement.
  {
    const {s,b}=setup('oboro',[]);b.heatCap=140
    const spirit=G.combos.spirit,d=cards[moon('retreat')],mirror=cards[moon('mirror_keep')]
    const open=d=>{b.bookGauge=spirit.cap(b)
      const q=spirit.quote(s,d,{mode:'vent'});assert(q.open);spirit.applyQuote(s,{blade:q},{card:d,source:'player',damage:0})}
    open(d);assert.deepEqual([b.bookRank,b.heatCap,b.bookBladeCap],[1,240,100])
    open(mirror);assert.deepEqual([b.bookRank,b.heatCap,b.bookBladeCap],[2,290,150])
    open(d);assert.deepEqual([b.bookRank,b.heatCap,b.bookBladeCap],[3,340,200])
    open(d);assert.deepEqual([b.bookRank,b.heatCap,b.bookBladeCap],[3,340,200])
    open(d);assert.deepEqual([b.bookRank,b.heatCap,b.bookBladeCap,b.refined],[3,340,200,5])
    assert(G.endTurn(s).ok);assert.deepEqual([b.bookRank,b.bookBladeCap,b.refined],[3,0,0])
    const ordinary=b.heatCap;open(d);assert.deepEqual([b.heatCap,b.bookBladeCap],[ordinary+200,200])
  }
  // Preview a real physical 焚苑 hand without treating a conditional response
  // as part of its cost. Paying for 焚苑, sending and drawing stay in the engine.
  for(const [heat,cap,copies,expectedHeat,hits,lethal,free] of [
    [0,100,1,100,1],[76,100,1,100,1],[77,100,1,100,0],
    [0,100,0,23,0],[0,100,2,100,1],[0,250,1,123,1],[0,250,2,223,2],
    [0,100,1,23,0,true],[100,100,1,100,0],[100,100,1,100,0,false,true]
  ]){
    const {s,b}=setup('lotus',[lotus('blaze'),...(copies?Array(copies).fill(lotus('crown')):[lotus('veil')])])
    b.heat=heat;b.heatCap=cap
    if(cap===250){b.bookRank=2;b.bladeCap=b.bookBladeCap=150}
    if(lethal){b.sparring=true;b.hp=b.enemies[0].hp=1}
    if(free)b.freePractice=true
    const source=b.hand[0],d=G.definition(s,source),ctrl=structuredClone(s)
    const before=JSON.stringify(s),p=G.combos.plan(s,d,0),view=forecast(b,d,p)
    assert.equal(p.heat,Math.min(cap,heat+23),'the actual 焚苑 quote is never the projected 天华 heat')
    if(heat===cap&&!free){
      assert.equal(view,G.combos.heatLock)
      assert.equal(G.playCard(s,0).ok,false);assert.equal(JSON.stringify(s),before)
      continue
    }
    if(copies){
      const c=G.definition(s,b.hand[1])
      assert.equal(cardRule(c).badge,'触发');assert.match(c.desc,/已满热，不再追击/)
      assert.match(forecast(b,c,G.combos.plan(s,c,1)),/不能主动打出/)
      assert.match(view,/若天华触发时仍有敌人/)
      assert(view.includes('热量 '+heat+'% → '+p.heat+'%'))
      if(hits||lethal){
        assert(view.includes('最多追击'+(lethal?1:hits)+'次'))
        assert(view.includes('热量可至'+(lethal?100:expectedHeat)+'%'))
      }else assert.match(view,/已满热，只洗回并加攻，不升温、不追击/)
    }else{assert.match(view,/热量 0% → 23%/);assert(!view.includes('天华'))}
    assert.equal(JSON.stringify(s),before,'opening the preview must leave the entire battle and RNG untouched')
    const a=G.playCard(s,0),z=G.playCard(ctrl,0)
    assert(a.ok,a.reason);assert.deepEqual(a,z)
    assert.equal(JSON.stringify(s),JSON.stringify(ctrl),'playing with/without a preview produces the same state and events')
    assert.equal(b.heat,expectedHeat);assert.equal(evt(b,lotus('crown')).length,hits)
    assert.equal(b.events.filter(e=>e.type==='book-crown').length,lethal?0:copies)
    verifyPiles(s)
  }
  {
    const {s,b}=setup('lotus',[lotus('blaze'),lotus('veil')]),d=G.definition(s,b.hand[0]),p=G.combos.plan(s,d,0)
    // Same cost, different physical hands: a crown in the deck/grave or a
    // travelling card returning to another weapon must not imply a response.
    assert(!forecast(b,d,p).includes('天华'))
    const uid=A.seek(s,c=>c.origin===lotus('crown'));assert(uid)
    assert.match(forecast(b,d,p),/最多追击1次/)
    b.carried={[uid]:'greatsword'};assert(!forecast(b,d,p).includes('天华'));delete b.carried
    b.discard.push(...b.hand.splice(b.hand.indexOf(uid),1));assert(!forecast(b,d,p).includes('天华'))
  }
  // Air/ground profiles and actual send→draw; conserve every physical card.
  for(const air of [false,true]){
    const {s,b}=setup('oboro',[moon('combo'),moon('basic')])
    const [u,v]=b.hand;b.enemies[0].airborne=air
    const before=JSON.stringify(s),p=G.combos.plan(s,G.definition(s,u),0,[v])
    assert.equal(JSON.stringify(s),before)
    assert.deepEqual([p.base,p.hits],[air?30:50,air?5:2])
    take(s,u,[v]);assert.equal(evt(b,moon('combo')).length,p.hits)
    assert(b.discard.includes(v));assert(b.spent.includes(v))
    assert.equal(b.bookGauge,air?60:25);assert.equal(b.bladeGauge,0);verifyPiles(s)
  }
  for(const air of [false,true]){
    const {s,b}=setup('oboro',[moon('thunder')])
    b.enemies[0].airborne=air
    const held=b.hand[0]
    place(s,'discard',moon('thunder'));place(s,'excluded',moon('thunder'))
    take(s,held)
    const hits=evt(b,moon('thunder'))
    assert.equal(hits.length,air?3:1);assert.equal(b.heat,15)
    assert.equal(new Set(hits.map(h=>h.skillId)).size,hits.length)
    if(air)assert(hits.slice(1).every(h=>b.excluded.includes(h.skillId)))
    verifyPiles(s)
  }
  {
    const {s,b}=setup('oboro',[moon('leap'),moon('thunder'),moon('thunder')])
    b.heat=20;take(s,b.hand[0]);assert(b.enemies[0].airborne)
    assert.equal(evt(b,moon('thunder')).length,3)
    assert.equal(b.heat,39);assert.equal(b.bookGauge,100);verifyPiles(s)
  }
  {
    const {s,b}=setup('oboro',[moon('leap')])
    const uid=place(s,'discard',moon('basic'));b.enemies[0].airborne=true;b.heat=20
    take(s,b.hand[0]);assert(evt(b,moon('basic')).some(e=>e.skillId===uid))
    assert.equal(b.heat,51);assert(b.discard.includes(uid));verifyPiles(s)
  }
  {
    const {s,b}=setup('oboro',[moon('swallow')],2);b.heat=65;b.oboroStacks=9
    b.enemies[0].kind='boss';b.enemies[1].kind='normal'
    take(s,b.hand[0]);const h=evt(b,moon('swallow'))
    assert.deepEqual(h.map(x=>x.hit),[1,1,2,2,3,3]);assert.equal(b.oboroStacks,0)
    assert.deepEqual(h.slice(0,2).map(x=>x.bookMaxHp),[5000,10000]);assert(!h.some(x=>x.slam))
  }
  {
    const {s,b}=setup('oboro',[moon('retreat'),moon('basic')]);b.heat=35;b.bookEvades=3
    take(s,b.hand[0],[b.hand[1]]);assert.equal(b.bookEvades,3)
    const e=b.enemies[0];for(let i=0;i<3;i++)assert(G.book.guard(s,e.instanceId))
    assert(!G.book.guard(s,e.instanceId));verifyPiles(s)
  }
  {
    const {s,b}=setup('oboro',[moon('zanshin')]);b.heat=10
    const u=b.hand[0],before=JSON.stringify(s),sel=G.book.selection(s,G.definition(s,u))
    assert.equal(JSON.stringify(s),before);assert.equal(sel.options.length,2)
    take(s,u,[sel.options[1]]);assert(b.discard.includes(sel.options[1]))
    assert(!Object.values(b.cardData).some(c=>c.temporary));verifyPiles(s)
  }
  // Opening/confirming the draw-two discard menu must not spend any live UID,
  // fire a queued reaction or advance RNG. Full simulation is the reference.
  {
    const {s,b}=setup('oboro',[moon('zanshin')]),u=b.hand[0]
    const options=v=>G.book.selection(v,G.definition(v,u)).options||[]
    const vanilla=v=>{
      const q=structuredClone({...v,checkpoint:null,lastBattle:null})
      q.battle.hand=q.battle.hand.filter(id=>id!==u)
      G.effect(q,{op:'draw',amount:2})
      return Array.from(q.battle.hand)
    }
    const check=v=>{
      const bytes=JSON.stringify(v),want=vanilla(v),d=G.definition(v,u)
      assert.deepEqual(Array.from(options(v)),want)
      if(want.length)assert.equal(G.book.selection(v,d,[want.at(-1)]).discardId,want.at(-1))
      assert(G.book.selection(v,d,['not_an_owned_uid']).reason)
      assert.equal(JSON.stringify(v),bytes)
      return want
    }
    const top=b.draw.slice(-2).reverse()
    assert.deepEqual(check(s),Array.from(top))
    // A UI-only preview of these two unambiguous cards must not copy the campaign.
    const clone=globalThis.structuredClone;let full=0
    try{
      globalThis.structuredClone=(v,...args)=>{if(v?.battle===b)full++;return clone(v,...args)}
      options(s);options(s)
    }finally{globalThis.structuredClone=clone}
    assert.equal(full,0)
    b.draw.reverse();assert.notDeepEqual(check(s),Array.from(top))
    const shuffle=structuredClone(s),pile=shuffle.battle
    pile.discard.push(...pile.draw.splice(0,pile.draw.length-1))
    assert.equal(check(shuffle).length,2)
    const queued=structuredClone(s)
    queued.battle.triggerQueue=[{action:{op:'exile',zone:'hand',amount:1},ctx:{}}]
    assert.equal(check(queued).length,1)
    // Custom battle catalogs may attach an actual reaction to a gray card.
    const gray=structuredClone(s)
    gray.graySlots=['gray_archive'];gray.souls.gray.gray_archive=1
    gray.battle.cardData.gray_archive={...cards.gray_archive,triggers:[{on:'draw',effects:[{op:'exile',zone:'hand',amount:1}]}]}
    assert.equal(check(gray).length,1)
  }
  {
    const {s,b}=setup('oboro',[moon('sheathe')])
    const i=place(s,'discard',moon('isshin')),j=place(s,'discard',moon('basic'))
    b.heat=20;const hp=s.hp
    take(s,b.hand[0]);assert.equal(b.turn,2);assert.equal(s.hp,hp)
    assert(!b.discard.includes(i)&&!b.discard.includes(j))
    assert(b.events.some(e=>e.bookTrigger==='归刃'&&e.instanceId===i))
    assert(!b.events.some(e=>e.type==='card-start'&&e.forced));verifyPiles(s)
  }
  // Real UID/zone/source gates. Calling a reaction cannot be confused with playing
  // a card (normal play settlement is tested separately).
  function sendCase(target,from,source){
    const {s,b}=setup('lotus',[])
    const u=place(s,'discard',lotus(target)),d={...cards[source],id:'source_uid',origin:source}
    G.book.onSent(s,u,from,d,{card:d,source:'player',damage:0})
    return {s,b,u,h:evt(b,lotus(target))}
  }
  {
    const {s,b,u}=sendCase('spark','draw',lotus('rain'))
    assert(b.hand.includes(u));assert.equal(b.block,0);verifyPiles(s)
  }
  {
    const {s,b}=setup('lotus',[lotus('spark')]);const base=b.events.length
    take(s,b.hand[0]);const ev=b.events.slice(base)
    assert(ev.some(e=>e.type==='book-send'&&e.from==='draw'&&e.source===lotus('spark')))
    assert(evt(b,lotus('spark')).some(h=>Math.abs(h.raw-s.atk*1.28*(1+s.card))<1e-9))
    assert(!b.enemies[0].lotusSeeds);verifyPiles(s)
  }
  for(const k of ['rain','graft']){
    const {s,b}=setup('lotus',[lotus(k)],2)
    const uid=b.hand[0];take(s,uid)
    assert.equal(evt(b,lotus(k)).length,k==='rain'?2:1)
    assert(!b.events.some(e=>e.bookTrigger));verifyPiles(s)
    const a=sendCase(k,'draw',moon('combo'))
    assert.equal(a.h.length,1);assert.equal(a.b.bookGauge,40)
    const red=sendCase(k,'draw',lotus('spark'))
    assert(red.b.events.some(e=>e.bookTrigger==='送墓'))
    if(k==='rain'){
      const sent=red.b.events.filter(e=>e.type==='book-send'&&e.source===lotus('rain'))
      assert(sent.length>=3);assert(red.h.length>=4)
    }else assert(red.b.hand.length>=1)
    verifyPiles(red.s)
  }
  for(const from of ['hand','draw']){
    const a=sendCase('pluck',from,lotus('blaze'))
    assert.equal(a.h.length,from==='hand'?1:0)
    assert.equal(a.b.hand.length,from==='hand'?1:0);verifyPiles(a.s)
  }
  for(const [from,src,yes] of [['hand',lotus('blaze'),true],['draw',lotus('blaze'),false],['hand',moon('retreat'),false]]){
    const a=sendCase('crown',from,src)
    assert.equal(a.h.length,+yes);assert.equal(a.b.heat,yes?100:0)
    assert.equal(a.b.lotusAttack||0,yes?5:0);verifyPiles(a.s)
  }
  {
    const {s,b}=setup('lotus',[lotus('blaze'),lotus('crown'),lotus('pluck'),lotus('spark')],2)
    const u=b.hand[0];assert.match(G.cardReason(s,1),/焚苑/)
    const p=G.combos.plan(s,G.definition(s,u),0);assert(Math.abs(p.base-225*(1+.35*3))<.001)
    take(s,u);const send=b.events.filter(e=>e.type==='book-send'&&e.source===lotus('blaze'))
    assert.equal(send.length,3);assert.equal(evt(b,lotus('blaze')).length,2)
    assert.equal(evt(b,lotus('crown')).length,1);assert(b.lotusAttack>0&&b.lotusAttack<=200)
    assert.equal(b.heat,100);verifyPiles(s)
  }
  // Continue an in-flight pre-update save with the former printed card text.
  {
    const {s,b}=setup('lotus',[lotus('link')]),uid=b.hand[0],old=structuredClone(s)
    for(const face of Object.values(old.battle.cardData))if((face.origin||face.id)===lotus('link'))face.desc='old printed effect'
    const resumed=G.migrate(old),rb=resumed.battle
    assert.equal(G.definition(resumed,uid).desc,cards[lotus('link')].desc)
    for(const k of ['hand','draw','discard'])assert.deepEqual(Array.from(rb[k]),Array.from(b[k]))
    assert.deepEqual([rb.heat,rb.heatUsed],[b.heat,b.heatUsed])
  }
  // 莲华 pairs actual discarded UIDs with *unspent* heat before damage or opening.
  // Cards in hand, the draw pile and the excluded zone never increase its count.
  for(const cardsInGrave of [0,1,5])for(const free of [0,14,15,29,30,40,100]){
    const {s,b}=setup('lotus',[lotus('link')])
    b.heat=100;b.heatUsed=b.heat-free
    const switchCard=s.loadouts.katana.find(id=>cards[id].link)
    const grave=[switchCard,lotus('spark'),lotus('rain'),lotus('graft'),lotus('spark')].slice(0,cardsInGrave)
      .map(id=>place(s,'discard',id))
    const excluded=place(s,'excluded',lotus('pluck'))
    b.spent.push(...grave);for(const uid of grave)b.dawnFees[uid]=7
    const uid=b.hand[0],d=G.definition(s,uid),n=Math.min(cardsInGrave,Math.floor(free/15))
    const before=JSON.stringify(s),p=G.combos.plan(s,d,0),hint=G.combos.hint(s,true)
    assert.deepEqual([p.hits,p.linkVent],[n,n*15])
    assert.equal(JSON.stringify(s),before,'preview and recommendation must not roll or move a card')
    assert.equal(hint,n?0:-1)
    if(!n){
      assert.match(G.cardReason(s,0),cardsInGrave?/排热/:/墓地/);assert(!G.playCard(s,0).ok)
      assert.equal(JSON.stringify(s),before,'no free opening hit, spend or pile change');continue
    }
    assert.equal(cardRule(d,p).badge,'排'+n*15)
    assert.match(forecast(b,d,p),new RegExp('合计排热'+n*15+'%'))
    assert.match(p.note,new RegExp('洗回'+n+'张.*'+n+'击'))
    const from=b.events.length;take(s,uid)
    const events=b.events.slice(from),paid=events.filter(e=>e.type==='book-link')
    assert.equal(paid.length,1);assert.deepEqual([paid[0].returned,paid[0].vent],[n,n*15])
    assert(events.indexOf(paid[0])<events.findIndex(e=>e.type==='skill-impact'))
    // The ordinary post-card hand refill can immediately draw a returned card.
    const returned=grave.filter(id=>b.draw.includes(id)||b.hand.includes(id))
    assert.equal(returned.length,n)
    assert.deepEqual(Array.from(b.discard),[...grave.filter(id=>!returned.includes(id)),uid])
    assert(returned.every(id=>!b.spent.includes(id)&&!(id in b.dawnFees)))
    assert(b.excluded.includes(excluded))
    assert.deepEqual([b.heat,b.heatUsed,evt(b,lotus('link')).length],[100,100-free+15*n,n])
    verifyPiles(s)
  }
  {
    const {s,b}=setup('lotus',[lotus('veil')]);b.heat=15;b.bookGauge=0;s.hp=1
    for(const k of ['spark','rain','graft'])place(s,'discard',lotus(k))
    const u=b.hand[0];take(s,u)
    assert.equal(b.bookGauge,5,'activation grants 25: two returns paid, third cannot')
    assert.equal(s.hp,1+2*Math.round(G.actorAtk(s)*.3));verifyPiles(s)
  }
  {
    const {s,b}=setup('lotus',[lotus('link')]);b.bookGauge=100;b.heat=45
    for(const k of ['spark','rain','graft'])place(s,'discard',lotus(k))
    const uid=b.hand[0],p=G.combos.plan(s,G.definition(s,uid),0)
    assert(p.blade.open);assert.equal(p.hits,3)
    assert.match(forecast(b,G.definition(s,uid),p),/排热45%.*开刃/)
    const from=b.events.length;take(s,uid)
    const events=b.events.slice(from),paid=events.findIndex(e=>e.type==='book-link'),open=events.findIndex(e=>e.type==='blade-open')
    assert(paid>=0&&paid<open&&open<events.findIndex(e=>e.type==='skill-impact'))
    assert.deepEqual([events[paid].returned,events[paid].vent],[3,45])
    assert.deepEqual([b.bookRank,b.bookGauge,b.heat,b.heatUsed,b.refined],[1,25,0,0,1])
    assert.equal(evt(b,lotus('link')).length,3,'opening resets heat only after all three funded hits are reserved')
    assert.deepEqual(Array.from(b.discard),[uid])
    verifyPiles(s)
  }
  {
    const {s,b}=setup('lotus',[]),src={...cards[lotus('blaze')],id:'test_blossom',origin:lotus('blaze')}
    const uid=place(s,'discard',lotus('crown'));b.lotusAttack=195
    place(s,'discard',lotus('rain'))
    G.book.onSent(s,uid,'hand',src,{source:'player',card:src,damage:0})
    const e=b.events.findLast(e=>e.type==='book-crown');assert.deepEqual([e.returned,e.before,e.after,b.lotusAttack],[2,195,200,200])
    assert(G.endTurn(s).ok);assert.equal(b.lotusAttack,0);verifyPiles(s)
  }
  {
    const {s,b}=setup('lotus',[]),uid=place(s,'discard',lotus('crown')),src={...cards[lotus('blaze')],id:'test_blaze',origin:lotus('blaze')}
    const ctx={source:'player',card:src,damage:0};b.heat=b.heatCap
    const fake={...src,origin:moon('mirror_copy'),schoolId:'mirror'};G.book.onSent(s,uid,'hand',fake,ctx)
    assert(!b.lotusAttack&&b.discard.includes(uid),'physical 照影 is not a named 焚苑')
    G.book.onSent(s,uid,'hand',src,ctx);assert.deepEqual([b.bookGauge,b.lotusAttack,evt(b,lotus('crown')).length],[25,5,0])
    assert(b.events.some(e=>e.type==='book-cost-blocked'))
    const u=place(s,'discard',lotus('graft')),guard={source:'player',card:src,damage:0,bookChain:{seen:new Set(),count:64,guarded:false}}
    G.book.onSent(s,u,'draw',src,guard);G.book.onSent(s,u,'draw',src,guard)
    assert.equal(b.events.filter(e=>e.type==='book-chain-limit').length,1);assert.equal(guard.damage,0);verifyPiles(s)
  }
  for(const [g,stack,evades,counters] of [[0,2,4,0],[1,2,4,2],[25,0,4,0]]){
    const {s,b}=setup('oboro',[]);b.bookGauge=g;b.refined=stack
    const d=cards[moon('isshin')];b.isshin={book:true,card:d,mult:2.35}
    for(let n=0;n<4;n++)assert(G.book.guard(s,b.enemies[0].instanceId))
    assert.equal(b.events.filter(e=>e.type==='evade').length,evades)
    assert.equal(evt(b,moon('isshin')).length,counters)
    assert.equal(b.bookGauge,g);assert.equal(b.refined,stack-counters)
  }
  {
    const {s,b}=setup('mirror',[]);const add=id=>{G.effect(s,{op:'generate',id});return b.hand.at(-1)}
    b.heat=70
    const u=add(moon('mirror_keep')),src=add(lotus('blaze')),crown=add(lotus('crown'));add(lotus('graft'))
    take(s,u,[src]);assert(b.hand.includes(u)&&b.hand.includes(src))
    const plan=G.combos.plan(s,G.definition(s,u),b.hand.indexOf(u))
    assert(!forecast(b,G.definition(s,u),plan).includes('天华'),'borrowed 焚苑 is not a physical 焚苑')
    assert(Math.abs(plan.base-225*(1+.35*(b.hand.length-1)))<.001,'留影 copies only the effect and does not discard the selected source')
    take(s,u);assert(!b.events.some(e=>e.type==='book-crown'),'a 镜华 face is not a physical 焚苑')
    assert.equal(b.lotusAttack||0,0);verifyPiles(s)
  }
  for(const source of ['oboro','mirror']){
    const s=battle('katana'),b=s.battle;const order=JSON.stringify([b.hand,b.draw,b.discard,b.excluded,b.piles]);const rng=s.rng
    delete b.bookVersion;delete b.mirrorBookVersion;b.lastBladeBook=source!=='mirror';b.bladeRank=2;b.bladeGauge=75;b.lastStyle=source
    const migrated=G.migrate(JSON.parse(JSON.stringify(s))),x=migrated.battle
    assert(x.bookDeck&&x.mirrorDeck);assert.deepEqual([x.bookRank,x.bookGauge,x.bladeRank,x.bladeGauge],[2,75,0,0])
    assert.equal(JSON.stringify([x.hand,x.draw,x.discard,x.excluded,x.piles]),order);assert.equal(migrated.rng,rng)
    const repeat=G.migrate(JSON.parse(JSON.stringify(migrated))).battle
    assert.deepEqual([repeat.bookGauge,repeat.bladeGauge],[x.bookGauge,x.bladeGauge])
  }
  console.log('Book techniques: 9 Oboro + 8 Lotus, real physical sources, costs, conditional grave activations, targeting and per-segment reactions passed.')
}

// Use the real chapter chest, legal unmodified decks, field encounter and
// deal order. Read the same rule, forecast and note as the HUD/ARIA label.
export function checkBookPreviews({G,journey,cardRule,forecast,cardNote}){
  const en=x=>x,ok=r=>assert(r?.ok,r?.reason)
  for(const mode of ['challenge','all-cards'])for(const funded of [false,true]){
    const j=journey(123,mode),s=j.state,spawn={...j.begin({newGame:true})}
    const t=j.map.zones.get(12).cells.find(t=>t.cell===1)
    ok(j.enter({x:t.x,y:t.h,z:t.z},0));ok(j.interact())
    const deck=[...Array(14).fill('katana_basic'),...Array(3).fill(funded?'katana_retreat':'katana_combo'),...Array(3).fill('katana_isshin')]
    assert.equal(G.arsenal.legal(s,deck,'katana'),'');ok(j.dispatch({type:'weaponDeck',family:'katana',cards:deck}))
    for(let n=0;n<450&&!s.battle;n++){
      j.map.walk(spawn,0,-.055,.29,j.guardBoundary);j.enter(spawn,0);j.fieldContact(spawn,0,n*.02)
    }
    const b=s.battle;assert.equal(b.worldEventId,'encounter_early_flow_guard')
    const index=(s,k)=>s.battle.hand.findIndex(id=>G.definition(s,id).move?.book===k)
    const at=(s,k)=>{const i=index(s,k);assert(i>=0,k);return i}
    const use=(s,k,c)=>G.playCard(s,at(s,k),c?[s.battle.hand[at(s,c)]]:undefined)
    const quote=(s,k)=>{
      const snapshot=JSON.stringify(s),i=at(s,k),b=s.battle,d=G.definition(s,b.hand[i]),p=G.combos.plan(s,d,i)
      const label=cardRule(d,p).label,english=cardRule(d,p,en).label,view=forecast(b,d,p),viewEn=forecast(b,d,p,en)
      const note=cardNote(b,d,p),noteEn=cardNote(b,d,p,en)
      assert.equal(JSON.stringify(s),snapshot,'preview cannot change battle, piles or RNG')
      return {label,english,view,viewEn,note,noteEn,p,d}
    }
    const retained=structuredClone(s)
    for(const [n,rate] of (funded?[12,6,3,3]:[12,6,3,3,3,12]).entries()){
      const q=quote(s,'basic'),old=b.heat
      assert(q.label.endsWith('升温'+rate+'%'));assert(q.english.endsWith('heat +'+rate+'%'))
      assert(q.view.includes(old+'% → '+(old+rate)+'%'));assert.match(cardRule(q.d).label,/起手升温12%/)
      ok(use(s,'basic'));assert.equal(b.heat,old+rate);assert.equal(b.turn,1)
      if(n===0&&!funded){
        ok(use(retained,'basic'))
        const r=quote(retained,'isshin'),c=retained.battle,mark=c.events.length
        assert.deepEqual([c.heat,c.bookGauge,c.refined],[12,25,0])
        assert.match(r.view,/结束回合.*逐段必闪.*只闪避，不反击/);assert.match(r.viewEn,/End your turn.*evade only/i)
        assert(!/保留热量|增伤\+0%|反击全体235%/.test(r.view+r.note))
        assert.equal(r.note,r.p.note);assert.match(r.noteEn,/No Refined Qi/)
        ok(use(retained,'isshin'));assert.deepEqual([c.turn,c.heat],[2,0])
        assert(!c.events.slice(mark).some(e=>e.type==='card-start'&&e.name==='一闪反击'))
      }
    }
    if(funded){
      ok(use(s,'step','basic'));assert.deepEqual([b.bookGauge,b.refined],[25,1])
      const r=quote(s,'isshin'),mark=b.events.length
      assert.match(r.view,/有气刃和炼气时.*每闪避一段消耗1层炼气/);assert(r.note.includes(Math.round(r.p.returnPower)+'%'))
      assert.match(r.noteEn,/spend 1 Refined Qi/);ok(use(s,'isshin'))
      assert.equal(b.events.slice(mark).filter(e=>e.type==='card-start'&&e.name==='一闪反击').length,1)
      assert.deepEqual([b.turn,b.heat,b.refined],[2,0,0])
    }
  }
}
