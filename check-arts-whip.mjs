import assert from 'node:assert/strict'
export default function({battle,cast,give,quote,cards}){
  const thorns=e=>e.states.find(x=>x.id==='荆棘')?.stacks||0
  const s=battle('whip',{foes:1}),b=s.battle
  for(const [i,id] of ['weapon_whip','arts_briar_3','weapon_whip','arts_briar_3','weapon_whip','arts_briar_3'].entries()){
    const r=cast(s,id,{heat:0})
    assert.equal(r.follow.length,Math.min(5,i+1));assert.equal(b.cracks,Math.min(5,i+1))
    assert(Math.abs(r.p.art.strikes[0].power-.45*r.p.power)<1e-6)
  }
  assert.equal(thorns(b.enemies[0]),8)
  // Repeating the same move breaks the rhythm.
  assert.equal(cast(s,'arts_briar_3',{heat:0}).follow.length,1)
  // 荆棘: the harvest also cuts every other enemy's thorns.
  const field=battle('whip'),f=field.battle
  cast(field,'tech_whip',{heat:30});cast(field,'arts_briar_6',{heat:0})
  assert(f.enemies.every(e=>thorns(e)>=4))
  const r=cast(field,'arts_briar_7',{heat:0})
  assert.equal(new Set(r.hits.map(h=>h.target)).size,2);assert.equal(thorns(f.enemies[1]),0)
  // 回环 cracks with the last move's full power, up to 500%.
  const coil=battle('whip',{foes:1}),c=coil.battle
  c.lastBase=900
  const q=cast(coil,'arts_coil_1',{heat:0}).p
  assert(Math.abs(q.art.strikes[0].power-1.1*500*q.power/q.base)<1e-6)
  // 惊雷 strikes everyone.
  const bolt=battle('whip');cast(bolt,'arts_storm_1',{heat:0})
  assert.equal(cast(bolt,'arts_storm_3',{heat:0}).follow.length,4)
  const dodge=(e,chance)=>e.states.push({id:'evasion',chance,remaining:9})
  // Only a lash that lands leaves a thorn. The main blow lands here and its one lash is dodged.
  const miss=battle('whip',{foes:1}),m=miss.battle
  dodge(m.enemies[0],.7)
  let seen=0
  for(let i=0;i<80;i++){
    m.enemies[0].states=m.enemies[0].states.filter(x=>x.id==='evasion');m.lash=null;m.cracks=0;m.cadence=[]
    const {main,follow}=cast(miss,'weapon_whip',{heat:0})
    assert.equal(thorns(m.enemies[0]),main.length+follow.length)
    seen|=main.length&&!follow.length?1:0
  }
  assert(seen)
  // A dodged attack was still played: repeating it falls back to one lash.
  const again=battle('whip',{foes:1}),w=again.battle
  cast(again,'weapon_whip',{heat:0});dodge(w.enemies[0],1)
  assert.equal(cast(again,'arts_briar_3',{heat:0}).hits.length,0)
  while(w.hand.length>5)w.hand.shift()
  assert.equal(quote(again,give(again,'arts_briar_3')).art.cracks,1)
  // After the harvest crosses the field, the lashes return to the target of the card.
  const side=battle('whip'),v=side.battle,[A,B]=v.enemies
  cast(side,'arts_briar_6',{heat:0});cast(side,'tech_whip',{heat:30})
  assert(thorns(A)&&thorns(B));v.cracks=1;v.lash=null;v.cadence=[]
  const reap=cast(side,'arts_briar_7',{heat:0})
  assert.deepEqual(reap.hits.map(h=>h.target===A.instanceId?'A':'B').join(''),'ABAA');assert.deepEqual([thorns(A),thorns(B)],[(cards.arts_briar_7.move.thorn||0)+2,0])
  // A side target that dodges the harvest keeps its thorns.
  cast(side,'arts_briar_6',{heat:0});v.enemyIndex=0;dodge(B,1)
  const kept=thorns(B);assert(kept);cast(side,'arts_briar_7',{heat:0});assert.equal(thorns(B),kept)
  // A channelled finisher cracks with what it really lands: one full blow and quarters after it.
  const deep=battle('whip',{foes:1}),z=deep.battle
  z.lastBase=284
  const end=cast(deep,'arts_coil_9',{heat:76}),{base,hits,power}=end.p
  assert(hits>1);assert(Math.abs(end.p.art.strikes.at(-1).power-1.1*Math.max(284,base*(1+(hits-1)/4))*power/base)<1e-6)
  assert.equal(z.lastBase,base*(1+(hits-1)/4))
  // The lashes follow a main blow that is dodged, and the harvest still reaches the other enemy.
  const wide=battle('whip'),o=wide.battle,[C,D]=o.enemies
  cast(wide,'arts_briar_6',{heat:0});o.cadence=[];o.lash=null;o.cracks=1;dodge(C,1)
  const before=thorns(C),out=cast(wide,'arts_briar_7',{heat:0}),evades=out.events.filter(e=>e.type==='evade'&&e.follow)
  assert(before&&!out.main.length);assert.deepEqual(out.follow.map(h=>h.target),[D.instanceId]);assert.equal(evades.length,2)
  assert.deepEqual([thorns(C),thorns(D)],[before,0],'only what was cut is spent')
}
