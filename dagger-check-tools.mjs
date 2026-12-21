import assert from 'node:assert/strict'
// Physical instances, runtime preview and actual dispatch. Only focused unit scenarios use assigned balances.
export function daggerTools({G,battle,disciplines,verifyPiles,forecast}){
  const {cards}=G.getContent(),A=G.arsenal
  const names=Object.fromEntries(['twilight','sleight','swarm'].flatMap(k=>disciplines[k].cards.map(id=>[cards[id].name,id])))
  function arena(namesWanted=[],opts={}){
    const ids=namesWanted.map(n=>names[n]??n),s=battle('swarm',opts.seed||71,2,null,x=>{
      for(const id of ids)while(x.loadouts.daggers.filter(k=>k===id).length<ids.filter(k=>k===id).length)x.loadouts.daggers.push(id)
    }),b=s.battle
    Object.assign(s,{hp:500,maxhp:2000,atk:100,crit:0,dodge:0})
    const {sun=0,moon=0,heat=80,used=0}=opts
    Object.assign(b,{sun,moon,heat,heatUsed:used,sunTurn:sun===100?b.turn:null,moonTurn:moon===100?b.turn:null})
    b.draw.push(...b.hand.splice(0))
    const hand=ids.map(id=>A.seek(s,d=>d.origin===id));assert(hand.every(Boolean))
    function cast(uid,choice){
      const i=b.hand.indexOf(uid);assert(i>=0,uid)
      const d=G.definition(s,uid),before=b.events.length,turn=b.turn,state=JSON.stringify([s.rng,b.hand,b.sun,b.moon,b.heat,b.heatUsed])
      const p=G.combos.plan(s,d,i,choice)
      assert.equal(JSON.stringify([s.rng,b.hand,b.sun,b.moon,b.heat,b.heatUsed]),state)
      assert(!p.invalid,p.invalid);assert(forecast(b,d,p));assert.equal(G.cardReason(s,i),'',d.name)
      const r=G.dispatch(s,{type:'play',index:i,choice});assert(r.ok,d.name+': '+r.reason)
      const events=Array.from(b.events.slice(before)),hits=events.filter(e=>e.type==='damage'&&e.skillId===uid&&!e.shadow)
      if(!d.move?.sleeve&&turn===b.turn)assert.deepEqual([b.sun,b.moon,b.heat,b.heatUsed],[p.sun,p.moon,p.heat,p.heatUsed],d.name)
      verifyPiles(s);return {p,events,hits,r}
    }
    return {s,b,hand,cast}
  }
  return {G,A,cards,names,arena}
}
