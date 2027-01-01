// The title preload list may only name modules the title already imports.
// Anything else would undo a deferred district or ask for a deleted file.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import vm from 'node:vm'
import {regions} from './dist/regions.js'
import {workshopFittingHandoff} from './dist/castle.js'
import {standingGuests} from './dist/character-assets.js'
import {stairAscent} from './dist/stair-ascent.js'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const dist=new URL('./dist/',import.meta.url),read=name=>readFileSync(new URL(name,dist),'utf8')
const listed=read('index.html').match(/const modules=`([^`]+)`/)?.[1].trim().split(/\s+/).map(name=>name+'.js')
assert(listed?.length,'title preload list')
// Parse source without executing it. The rest of the game checks need no VM flag.
execFileSync(process.execPath,['--experimental-vm-modules','--no-warnings',fileURLToPath(new URL('./check-title-imports.mjs',import.meta.url))],{stdio:'inherit'})
for(const name of ['area','sculta','rules/world-map'])assert(existsSync(new URL(name+'.json',dist)),name)
// Run the inline script itself: normal entries preload everything listed; an old
// save-management bookmark is redirected before boot and must not ask for anything.
const script=read('index.html').match(/<script>([^<]*const modules=`[^<]*)<\/script>/)[1]
function preloads(search){
  const links=[]
  vm.runInNewContext(script,{URLSearchParams,location:{search},document:{createElement:()=>({}),head:{append:link=>links.push(link.href)}}})
  return links
}
const title=[...listed,'area.json','sculta.json','rules/world-map.json'].map(name=>'./'+name)
for(const search of ['','?mode=challenge','?lang=en','?demo=akari','?map=3&room=2','?save=other'])assert.deepEqual(preloads(search),title,'title preload '+search)
for(const search of ['?save=manage','?save=manage&mode=challenge&lang=en','?mode=challenge&lang=en&save=manage'])assert.deepEqual(preloads(search),[],'redirected bookmark '+search)
// Run the shipping boot sequence with controlled network completions. We must
// build the wall while title art is pending, but a failed boot must never start
// the second wave of images on its way to the reload prompt.
const game=read('game.js'),from=game.indexOf('  const sharedPortrait='),to=game.indexOf('  // Assets can load behind',from)
assert(from>=0&&to>from,'boot resource sequence')
const bootArt=new vm.Script('(async()=>{'+game.slice(from,to)+';return {tex,pending:()=>art}})()')
function gate(){let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return {resolve,reject,promise}}
const turn=()=>new Promise(setImmediate)
function attempt({failJSON,failMount,direct=false}={}){
  const plan=gate(),title=gate(),late=gate(),waves=[],warnings=[],mounts=[],stairs=[]
  const group=class {traverse(){} clear(){}}
  const result=bootArt.runInNewContext({
    titleMaps:['sky'],worldMaps:['sky','hide','wing'],portraitMaps:['pearl'],
    loadTextures:async names=>{
      waves.push(Array.from(names).join(','))
      await (names.includes('sky')?title:late).promise
      return Object.fromEntries(names.map(name=>[name,{image:name}]))
    },
    readYinling:async()=>({scene:{traverse(){}}}),T:{Texture:class {},Group:group},
    json:async name=>{await plan.promise;if(name===failJSON)throw Error('missing '+name);return {}},
    solidKit:()=>({}),workshopFittingHandoff,lighting:()=>({surfaces:{}}),buildMap:()=>({area:{id:1},blocks:[],lift:{stops:[]}}),
    buildCastle(){mounts.push(1);if(failMount)throw Error('mount failed');return {}},atmosphere(){},
    scene:{add(){}},camera:{updateProjectionMatrix(){}},body:{dataset:{}},window:{},
    demo:null,mode:'challenge',saveSlot:()=>0,
    stairAscent(){const ctrl=stairAscent();stairs.push(ctrl);return ctrl},
    createJourney(_rules,origin,_storage,_seed,_mode,_notice,_prior,_factory,snapshot){
      assert.equal(stairs.length,1,'one real staircase controller before journey creation')
      assert.equal(snapshot,stairs[0].snapshot,'journey snapshots the same controller the boot creates')
      assert.equal(stairs[0].active,false);assert.equal(snapshot(origin,null),undefined)
      return {area:id=>{assert.equal(id,0);return origin}}
    },crypto:{getRandomValues:a=>a.fill(1)},
    addEventListener(){},params:new URLSearchParams(direct?'map=3':''),console:{warn:(...e)=>warnings.push(e)}
  }).then(ok=>({ok}),e=>({error:e.message}))
  return {plan,title,late,waves,warnings,mounts,stairs,result}
}
for(const failJSON of ['area','sculta','rules/world-map']){
  // A slow title download completing *after* an HTTP error must not launch new requests.
  const a=attempt({failJSON});a.plan.resolve()
  assert.equal((await a.result).error,'missing '+failJSON);assert.equal(a.stairs.length,0)
  a.title.resolve();await turn()
  assert.deepEqual(a.waves,['sky'],failJSON+' failure abandoned the late image wave')
  // Likewise a fast title cannot start it while the plan is still outstanding.
  const b=attempt({failJSON});b.title.resolve();await turn()
  assert.deepEqual(b.waves,['sky'],'still waiting for '+failJSON)
  b.plan.resolve();assert.equal((await b.result).error,'missing '+failJSON);assert.equal(b.stairs.length,0)
}
{
  const a=attempt({failMount:true});a.plan.resolve()
  assert.equal((await a.result).error,'mount failed');assert.equal(a.stairs.length,1)
  a.title.resolve();await turn();assert.deepEqual(a.waves,['sky'],'mount failed before late image requests')
  const b=attempt();b.title.reject(Error('title failed'));await turn();b.plan.resolve()
  assert.equal((await b.result).error,'title failed');assert.deepEqual(b.waves,['sky'])
}
{
  // A clean reload after failed attempts still builds the wall before the title
  // download resolves, and starts one late wave without blocking the title.
  const a=attempt();a.plan.resolve();await turn()
  assert.equal(a.mounts.length,1,'wall construction overlaps title download');assert.equal(a.stairs.length,1)
  assert.deepEqual(a.waves,['sky'])
  a.title.resolve();const {ok}=await a.result;assert(ok);assert.deepEqual(a.waves,['sky','hide,pearl'])
  assert(ok.pending());a.late.resolve();await turn()
  assert.equal(ok.pending(),null);assert.equal(ok.tex.hide.image,'hide')
}
for(const direct of [false,true]){
  const a=attempt({direct});a.plan.resolve();a.title.resolve();await turn()
  const ready=!direct&&(await a.result).ok
  a.late.reject(Error('late failed'));await turn()
  if(direct)assert.equal((await a.result).error,'late failed','direct entry waits for late art')
  else {assert.ok(a.warnings.length);await assert.rejects(ready.pending(),/late failed/)}
}
console.log('Boot: three failed JSONs (both orderings), failed mount/title, clean retry, and delayed/failed late art passed.')


// The real gate must start hints only for a validated ordinary Continue.
// Earlier title failures exercise bootArt above without any hint function.
const painterFrom=game.indexOf('  const initial=[trip.map.area.id')
const painterTo=game.indexOf('  while(phoneRotation.open)',painterFrom)
assert(painterFrom>=0&&painterTo>painterFrom,'saved district gate')
const painterGate=new vm.Script('(async()=>{'+game.slice(painterFrom,painterTo)+'})()')
async function attemptPainter({saved=false,zone=0,checkpoint=0,search='',reject=false}={}){
  const events=[],pending=gate(),params=new URLSearchParams(search)
  const result=painterGate.runInNewContext({trip:{saved,map:{area:{id:zone}},state:{checkpoint:{zone:checkpoint}}},params,
    regions,standing:Object.hasOwn(standingGuests,params.get('demo')),preloadSavedPainters:(...ids)=>{events.push('hint:'+ids.join('/'));return ()=>events.push('release')},
    readPainter:id=>{events.push('read:'+id);return pending.promise}
  }).then(()=>null,e=>e.message)
  const expected=[...(saved&&!params.has('map')?['hint:'+zone+'/'+checkpoint]:[]),'read:'+zone,'read:'+checkpoint]
  if(!Object.hasOwn(standingGuests,params.get('demo'))&&/^\d+$/.test(params.get('room')||''))expected.push('read:'+(regions.find(r=>r.number===params.get('map'))?.id))
  assert.deepEqual(events,expected,'initial read order')
  if(reject)pending.reject(Error('painter failed'));else pending.resolve()
  assert.equal(await result,reject?'painter failed':null)
  assert.deepEqual(events,[...expected,...(saved&&!params.has('map')?['release']:[])],'hint lifetime on success/failure')
}
await attemptPainter({saved:true,zone:9,checkpoint:3})
await attemptPainter({saved:true,zone:0,checkpoint:3,reject:true})
await attemptPainter({saved:true,zone:9,checkpoint:0,search:'map=04&room=2'})
await attemptPainter({saved:false})
await attemptPainter({saved:false,search:'demo=akari&map=04&room=2'})
for(const id of Object.keys(standingGuests))await attemptPainter({saved:false,search:'demo='+id+'&map=04&room=2'})
console.log('Painter gate: same original read order, valid-save hints only, temporary nodes released on success and failure.')
