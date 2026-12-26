// The three pre-existing routes. Evaluate win rates on the whole fixed 96+24
// cohort (npm run chapter:balance), not on selected individual outcomes.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {checkCrownRun} from './area01-crown-contract.mjs'
const rows=execFileSync(process.execPath,['check-chapter-run.mjs','normal','validation','0','3'],{encoding:'utf8'}).trim().split('\n').map(JSON.parse)
assert.deepEqual(rows.map(r=>[r.seed,r.route]),[[1400009,0],[1504738,1],[1609467,2]])
rows.forEach(checkCrownRun)
console.log('Live first-chapter crown (not legacy arena):',JSON.stringify(rows.map(r=>({route:r.route,player:r.bossKit.level,win:r.win,turns:r.final.turns,hp:r.final.endHP,...r.final.crownTelemetry}))))
