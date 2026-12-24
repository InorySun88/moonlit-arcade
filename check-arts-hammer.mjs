import assert from 'node:assert/strict'
export default function({battle,cast,arts,cues}){
  const s=battle('hammer'),b=s.battle
  for(const n of [1,2,3]){
    const r=cast(s,'weapon_hammer',{heat:0})
    assert.equal(b.momentum,n);assert(!r.p.art.heavy)
  }
  // 重击 turns a single blow on everyone at 2.5 times its printed power.
  const plain=b.scale/100,r=cast(s,'weapon_hammer',{heat:0})
  assert.equal(r.p.targetMode,'all');assert.equal(new Set(r.hits.map(h=>h.target)).size,2)
  assert.equal(Math.round(r.p.power),Math.round(r.p.base*plain*2.5));assert.equal(b.momentum,0)
  // A gated blow loads two, and forge vents load one.
  cast(s,'tech_hammer',{heat:40});assert.equal(b.momentum,2)
  cast(s,'arts_forge_4',{heat:40});assert.equal(b.momentum,3)
  assert.equal(cast(s,'arts_forge_3',{heat:40}).p.art.bonus,300)
  // A miss keeps the loaded blow.
  const miss=battle('hammer',{foes:1}),m=miss.battle
  m.momentum=3;m.enemies[0].states.push({id:'evasion',chance:1,remaining:9})
  assert.equal(cast(miss,'weapon_hammer',{heat:0}).hits.length,0);assert.equal(m.momentum,3)
  // 暮钟 needs two and rings twice.
  const bell=battle('hammer',{foes:1}),c=bell.battle
  c.momentum=2
  const ring=cast(bell,'arts_bells_5',{heat:0})
  assert.equal(ring.hits.length,4);assert.equal(ring.p.art.bonus,250);assert.equal(c.momentum,0)
  // All targets share a swing, even when some or all of them dodge. Try every dodge mask.
  for(const [id,hits] of [['arts_bells_2',1],['arts_bells_5',4],['arts_bells_9',6]]){
    let timing
    for(const foes of [1,2,3])for(let mask=0;mask<2**foes;mask++){
      const fight=battle('hammer',{foes}),x=fight.battle,loaded=hits>1
      assert.equal(x.enemies.length,foes)
      x.momentum=loaded?2:0
      for(const [i,e] of x.enemies.entries())if(mask&(1<<i))e.states.push({id:'evasion',chance:1,remaining:9})
      const {p,events}=cast(fight,id,{heat:60})
      assert.equal(p.targetMode,'all');assert.equal(p.hits,hits)
      const clip=cues(events,{type:'play'},false).find(c=>c.kind==='strike')
      assert.equal(clip.hits.length,hits*foes)
      timing??=clip.hits.map(h=>h.at) // one target, no dodges
      assert.equal(new Set(clip.hits.map(h=>h.at)).size,hits)
      assert(clip.last<4.2)
      for(const [i,h] of clip.hits.entries()){
        const step=Math.floor(i/foes),target=i%foes
        assert.equal(h.target,x.enemies[target].instanceId)
        assert.equal(h.type,mask&(1<<target)?'evade':'damage')
        assert.equal(h.hit,step+1);assert.equal(h.step,step);assert.equal(h.at,timing[step])
      }
      const allDodged=mask===2**foes-1
      assert.equal(x.momentum,loaded?(allDodged?2:0):(allDodged?0:1))
    }
  }
  // 晶脉 holds six crystals; they shoot without being spent, and 碎晶 empties them after the volley.
  const gem=battle('hammer'),g=gem.battle
  g.gems=5
  let hit=cast(gem,'arts_geode_1',{heat:0})
  assert.equal(hit.follow.length,10);assert.equal(g.gems,6)
  g.momentum=3;g.cadence=[]
  hit=cast(gem,'arts_geode_5',{heat:40})
  assert.equal(hit.follow.length,12);assert.equal(g.gems,0)
  assert.equal(arts.cap(g,{family:'hammer',move:{school:'forge'}},'gems',4),4)
  // Shards fly on every attack. A dodged main blow does not call them off, and it loads nothing.
  const dodge=battle('hammer'),v=dodge.battle
  v.gems=2;v.enemies[0].states.push({id:'evasion',chance:1,remaining:9})
  hit=cast(dodge,'arts_geode_1',{heat:0})
  assert.equal(hit.main.length,0)
  assert.deepEqual(hit.follow.map(h=>h.target),Array(2).fill(v.enemies[1].instanceId))
  assert.equal(v.momentum||0,0);assert.equal(v.gems,4)
  v.momentum=3;v.cadence=[]
  hit=cast(dodge,'arts_geode_1',{heat:0})
  assert.equal(hit.main.length,1);assert.equal(hit.follow.length,4);assert.equal(v.momentum,0)
  // The status line names the school that is ready: 暮钟 at two, everyone at three.
  for(const style of ['bells','forge']){
    const line=battle('hammer',{style}),x=line.battle
    x.momentum=1;assert.equal(arts.readout(x),'锤势 1/3')
    x.momentum=2;assert.equal(arts.readout(x),'锤势 2/3'+(style==='bells'?' · 暮钟重击就绪':''))
    x.momentum=3;assert.equal(arts.readout(x),'锤势 3/3 · 重击就绪')
  }
}
