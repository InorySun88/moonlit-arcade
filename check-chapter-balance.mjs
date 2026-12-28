// Reproduce the two held-out cohorts with the actual game. See
// design/chapter-one-campaign.md for the predeclared rules and timing.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {checkCrownRun,checkCrownCohorts} from './area01-crown-contract.mjs'
import {gzipSync} from 'node:zlib'
import {availableParallelism} from 'node:os'
import {buildMap} from './dist/area.js'
import area from './dist/area.json' with {type:'json'}
const path=process.argv[2]
const plan=[['normal',96],['completion',24]]
function verify(rows){
  assert.equal(rows.length,120)
  // Preserve the intact map's minimum collision density per floor bay.
  // A destroyed room no longer carries its furniture or its wall colliders.
  const map=buildMap(area)
  const minSolids=5000*map.tiles.size/buildMap({...area,ruinedWorkshops:false}).tiles.size
  for(const [kind,n] of plan){
    const a=rows.filter(r=>r.kind===kind).sort((l,r)=>l.seed-r.seed)
    assert.equal(a.length,n)
    for(const [i,r] of a.entries()){
      assert.equal(r.seed,1400009+104729*i+(kind==='completion'?700001:0))
      assert.equal(r.route,i%3)
      assert.equal(r.walkSpeed,1.69)
      assert(r.solidColliders>minSolids&&r.solidColliders<7000)
      assert(Math.abs(r.walkSeconds-r.metres/r.walkSpeed)<2,'walking clock does not match the distance')
      assert.deepEqual(r.starter.deck,{katana_basic:14,katana_combo:3,katana_retreat:3})
      assert.deepEqual(r.starter.gear.weapon,['solo_katana_01','common',0])
      assert(!r.gearSeen.includes('corridor_weapon'))
      assert.equal(r.starter.level,1);assert(!r.final.stalled)
      assert(r.fixed>0&&r.final.room===43&&r.final.kind==='lord')
      assert.equal(r.win,r.final.win)
      if(!r.win)assert.equal(r.final.endHP,0)
      assert(!Object.keys(r.used).some(k=>!Object.hasOwn(r.acquired,k)))
      assert(!Object.keys(r.generated).some(k=>!Object.hasOwn(r.acquired,k)))
      if(kind==='completion'){
        assert(r.roaming>0)
        assert.equal(r.gearSeen.length,13)
        assert.equal(Object.keys(r.acquired).length,21)
        // Historical cohorts predate one or both sealed wings.
        if(r.deferredDepthChests)assert.deepEqual(r.deferredDepthChests,[669,675,703,705,712,742,743])
        if(r.deferredCampChests)assert.deepEqual(r.deferredCampChests,[620,624,629,630])
        assert.equal(new Set(r.chests).size,67-(r.deferredDepthChests?.length||0)-(r.deferredCampChests?.length||0))
        // Archived runs touched 22 generic altars; current completion runs pray at real statues.
        if(r.shrines)assert(new Set(r.shrines).size>=3)
        else assert.equal(new Set(r.altars).size,22)
        const west=r.royalReturnGates??0 // archived cohorts predate the Royal Works return latches
        if(r.ruinsLayout){
          assert.equal(west,0);assert.equal(r.retiredRuinsGates,10);assert.equal(r.ruinReturnLadders,2)
          assert.equal(r.shortcuts,16) // original operating seals minus the ten physically ruined doors
        }else{
          if(Object.hasOwn(r,'royalReturnGates'))assert.equal(west,6)
          assert.equal(r.shortcuts-west,r.deferredCampChests?20:21)
        }
      }else{
        if(Object.hasOwn(r,'westApproachSteps')&&Object.hasOwn(r,'eastDescentSteps')){
          // West and east are independently measured; the original remainder is neither.
          assert.equal(r.royalReturnGates,0)
          assert.equal(r.westApproachSteps,(r.ruinsLayout?[93,93,121]:[136,136,166])[r.route])
          // The broken skywalk adds an eight-bay round trip before the descent.
          assert.equal(r.eastDescentSteps,r.ruinsLayout?r.chartCart?88:80:147)
          if(r.ruinsLayout){assert.equal(r.retiredRuinsGates,10);assert.equal(r.ruinReturnLadders,0)}
          assert.equal(r.steps-r.westApproachSteps-r.eastDescentSteps,[65,67,71][r.route])
          if(r.route===2)assert.deepEqual(r.royalWell,{room:773,extra:8})
          else assert(!Object.hasOwn(r,'royalWell'),'only the well route spends those eight steps')
        }else assert.equal(r.steps,[144,146,168][r.route])
        assert.equal(r.chests.length,[0,2,4][r.route])
        assert.equal(r.shortcuts,r.route===2?3:1)
      }
    }
    const wins=a.filter(r=>r.win).length,pct=100*wins/n
    const range=k=>{const ns=a.map(r=>r[k]);return [Math.min(...ns),Math.max(...ns)]}
    console.log(JSON.stringify({kind,wins,n,pct,byRoute:[0,1,2].map(v=>a.filter(r=>r.route===v&&r.win).length),
      roaming:range('roaming'),steps:range('steps'),metres:range('metres'),walkSeconds:range('walkSeconds'),
      failRooms:[...new Set(a.filter(r=>!r.win).map(r=>r.fail.room))]}))
    // Region 01 demo decision, 2026-12-26: aggregate normal Auto >60% and
    // ≤86% (at most 82/96). Signed main d32c2d9 already cleared 81/96.
    // The seed cohorts, real play, lower bound and 24/24 completion stay fixed.
    assert(kind==='normal'?pct>60&&pct<=86:wins===n,'outside predeclared band: '+kind+' '+wins+'/'+n)
  }
}
{
  const jobs=plan.flatMap(([kind,count])=>Array.from({length:Math.ceil(count/4)},(_,i)=>[kind,4*i,Math.min(4,count-4*i)]))
  const rows=[]
  async function worker(){while(jobs.length){const [k,i,n]=jobs.shift()
    const child=spawn(process.execPath,['check-chapter-run.mjs',k,'validation',i,n],{stdio:['ignore','pipe','inherit']})
    const chunks=[];child.stdout.on('data',b=>chunks.push(b))
    await new Promise((ok,no)=>{child.on('error',no);child.on('exit',c=>c===0?ok():no(Error('batch failed: '+[k,i,n,c])))})
    rows.push(...Buffer.concat(chunks).toString().trim().split('\n').map(l=>JSON.parse(l)))
  }}
  await Promise.all(Array.from({length:Math.min(6,availableParallelism())},worker))
  rows.sort((a,b)=>a.kind.localeCompare(b.kind)||a.seed-b.seed)
  verify(rows)
  rows.forEach(checkCrownRun);checkCrownCohorts(rows)
  if(path)fs.writeFileSync(path,gzipSync(rows.map(r=>JSON.stringify(r)).join('\n')+'\n'))
}
