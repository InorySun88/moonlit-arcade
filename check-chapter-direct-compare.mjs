// This read-only diagnostic compares the 32 direct runs from two actual
// 120-campaign cohorts. It never substitutes a hypothetical win count.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const [baseline,candidate]=process.argv.slice(2)
if(!baseline||!candidate)throw Error('Usage: node check-chapter-direct-compare.mjs BASE.ndjson[.gz] CANDIDATE.ndjson[.gz]')
function samples(path,archive=false){
  const buf=readFileSync(path)
  const rows=(buf[0]===0x1f&&buf[1]===0x8b?gunzipSync(buf):buf).toString().trim().split('\n').map(l=>JSON.parse(l))
  assert.equal(rows.length,120)
  for(const [kind,n] of [['normal',96],['completion',24]]){
    const a=rows.filter(r=>r.kind===kind).sort((a,b)=>a.seed-b.seed)
    assert.equal(a.length,n)
    for(const [i,r] of a.entries()){
      assert.equal(r.seed,1400009+104729*i+(kind==='completion'?700001:0))
      assert.equal(r.route,i%3)
      const last=r.battles.at(-1)
      assert.equal(last.kind,'lord');assert(last.room===26||archive&&last.room===43,'unexpected lord room')
      assert.equal(last.win,r.win)
      assert.equal(r.roaming,r.battles.filter(b=>b.kind==='roaming').length)
      if(kind==='completion')assert(last.win,'completion must remain 24/24')
    }
  }
  const direct=rows.filter(r=>r.kind==='normal'&&r.route===0).sort((a,b)=>a.seed-b.seed)
  assert.equal(direct.length,32)
  for(const r of direct)assert.equal(r.chests.length,0,'not a direct, no-side-chest route')
  return direct
}
function summary(a){
  const fights=a.map(r=>r.roaming).sort((a,b)=>a-b),levelCounts={}
  for(const r of a)levelCounts[r.bossKit.level]=(levelCounts[r.bossKit.level]||0)+1
  return {n:a.length,wins:a.filter(r=>r.win).length,roaming:[fights[0],(fights[15]+fights[16])/2,fights.at(-1)],bossLevels:levelCounts}
}
const a=samples(baseline,true),b=samples(candidate)
const changes={outcome:[],roaming:[],level:[]}
for(const [i,r] of a.entries()){
  const s=b[i];assert.equal(r.seed,s.seed)
  if(r.win!==s.win)changes.outcome.push(s.seed)
  if(r.roaming!==s.roaming)changes.roaming.push(s.seed)
  if(r.bossKit.level!==s.bossKit.level)changes.level.push(s.seed)
}
console.log(JSON.stringify({kind:'direct-no-side-chests',baseline:summary(a),candidate:summary(b),changedSeeds:changes}))
