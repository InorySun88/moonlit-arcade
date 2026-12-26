// Current campaign contract. Not a level-one arena DPS test.
import assert from 'node:assert/strict'
export function checkCrownRun(r){
 const b=r.final,p=r.bossKit
 assert.equal(r.starter.level,1);assert.equal(b.room,43);assert.equal(b.kind,'lord')
 assert.deepEqual([b.foes[0],b.levels[0],b.hp[0],b.atk[0]],['lord_0',9,2588,18])
 assert(p&&p.hp>0&&!b.stalled);assert.equal(p.hp,b.startHP)
 assert(b.turns>0&&b.turns<150);assert.equal(b.win,r.win)
 assert(b.win?b.endHP>0:b.endHP===0);assert(b.damageTaken>=0)
 for(const key of ['guardCards','shieldAbsorbed','evades','phases'])assert(Number.isFinite(b.crownTelemetry?.[key])&&b.crownTelemetry[key]>=0)
}
// Quantities refer to real campaigns and the unchanged pilot. Do not impose a minimum clear time on any individual player.
export function checkCrownCohorts(rows){
 const n=rows.filter(r=>r.kind==='normal'),c=rows.filter(r=>r.kind==='completion'),sum=k=>n.reduce((s,r)=>s+r.final.crownTelemetry[k],0)
 assert.equal(n.length,96);assert.equal(c.length,24)
 const ranks=n.map(r=>r.bossKit.level).sort((a,b)=>a-b),mid=(ranks[47]+ranks[48])/2
 assert(mid>=3&&mid<=5,'ordinary route should naturally reach about level four')
 assert(n.some(r=>r.win)&&n.some(r=>!r.win)&&c.every(r=>r.win))
 assert(sum('guardCards')>0&&(sum('evades')>0||sum('shieldAbsorbed')>0),'the pilot actually defended')
 assert(sum('phases')>0,'actual crown thresholds fired')
 assert(n.some(r=>r.win&&r.final.turns>2&&r.final.damageTaken>0),'a real, contested victory')
 console.log('Live crown: normal arrival median Lv'+mid+'; guards='+sum('guardCards')+', absorbs='+sum('shieldAbsorbed')+', evasions='+sum('evades')+', phases='+sum('phases'))
}
