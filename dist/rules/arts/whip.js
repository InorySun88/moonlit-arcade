// 连响: never repeat yourself and the lash keeps cracking.
export const crackCap=5,thornCap=8
const thorns=e=>e.states.find(x=>x.id==='荆棘')?.stacks||0
export const whip={
  common:'鞭牌攻击与上一张鞭牌攻击不同名时，「连响」+1，最多5层；同名则回到1层。每层令本招追加1记鞭梢，威力为本招基础威力的45%。回合结束或换武清空。',
  schools:{
    briar:'每记命中的鞭梢附加1层荆棘，荆棘上限提高到8层。消耗荆棘的招式也会收割其他敌人身上的荆棘。',
    coil:'鞭梢改按本招与上一招中较高的总基础威力计算（上一招最多计500%），威力提高到110%；目标倒下后，余下的鞭梢转向下一人。',
    storm:'鞭梢化为雷链，改打全体敌人。'
  },
  // Copies of each move in the practice order: openers, engine, then the payoff.
  decks:{briar:[3,2,3,2,2,2,2,2,2],coil:[3,3,1,2,3,2,1,2,3],storm:[3,1,1,2,3,2,2,3,3]},
  caps:{briar:{thorn:thornCap}},
  clear(b){delete b.cracks;delete b.lash},
  quote(s,d,{base=0,hits=1,all,rate}){
    const b=s.battle,m=d.move,k=m.school
    if(!m.power)return
    const n=b.lash===(d.origin||d.id)?1:Math.min(crackCap,(b.cracks||0)+1)
    const power=k==='coil'?Math.max(base*hits,Math.min(500,b.lastBase||0)):base*(m.finish?1:hits)
    const reap=k==='briar'&&m.pluck?b.enemies.filter((e,i)=>e.hp>0&&i!==b.enemyIndex&&thorns(e)).map(e=>(
      {target:e.instanceId,n:1,power:(m.power+m.pluck*thorns(e))*rate,reap:true})):[]
    return {cracks:n,lashed:all?null:b.enemies[b.enemyIndex].instanceId,strikes:[...reap,{n,chase:!all&&k!=='storm',all:all||k==='storm',power:power*(k==='coil'?1.1:.45)*rate}],note:'连响 ×'+n}
  },
  settle(s,d,{art},landed,stack){
    const b=s.battle
    if(!landed.size)return
    b.cracks=art.cracks;b.lash=d.origin||d.id
    for(const x of art.strikes)if(x.reap){
      const e=b.enemies.find(e=>e.instanceId===x.target)
      e.states=e.states.filter(x=>x.id!=='荆棘')
    }
    if(d.move.school==='briar')for(const e of b.enemies)if(landed.has(e.instanceId)&&(!art.lashed||e.instanceId===art.lashed))stack(s,e,{thorn:art.cracks},thornCap)
  },
  readout:b=>'连响 '+(b.cracks||0)+'/'+crackCap
}
