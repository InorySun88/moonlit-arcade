// The title preload list may only name modules the title already imports.
// Anything else would undo a deferred district or ask for a deleted file.
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import vm from 'node:vm'
const dist=new URL('./dist/',import.meta.url),read=name=>readFileSync(new URL(name,dist),'utf8')
const listed=read('index.html').match(/const modules=`([^`]+)`/)?.[1].trim().split(/\s+/).map(name=>name+'.js')
assert(listed?.length,'title preload list')
// GLTFLoader is imported on demand, but the title always needs it for Yinling.
const eager=new Set(['game.js','vendor/GLTFLoader.js'])
for(const name of eager)for(const [,spec] of read(name).matchAll(/^\s*(?:import|export)\b(?:[^'"()]*?\bfrom)?\s*['"](\.[^'"]+)['"]/gm))
  eager.add(new URL(spec,new URL(name,dist)).href.slice(dist.href.length))
assert.equal(new Set(listed).size,listed.length,'duplicate preload')
assert.deepEqual(listed.filter(name=>!eager.has(name)),[],'preloaded modules the title does not import')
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
const later=[...eager].filter(name=>name!=='game.js'&&name!=='phone-rotation.js'&&!listed.includes(name))
console.log(listed.length+' title modules preloaded'+(later.length?'; not listed, so loaded one level later: '+later.join(', '):'.'))

// Run the shipping boot sequence with controlled network completions. We must
// build the wall while title art is pending, but a failed boot must never start
// the second wave of images on its way to the reload prompt.
const game=read('game.js'),from=game.indexOf('  const sharedPortrait='),to=game.indexOf('  // Assets can load behind',from)
assert(from>=0&&to>from,'boot resource sequence')
const bootArt=new vm.Script('(async()=>{'+game.slice(from,to)+';return {tex,pending:()=>art}})()')
function gate(){let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return {resolve,reject,promise}}
const turn=()=>new Promise(setImmediate)
function attempt({failJSON,failMount,direct=false}={}){
  const plan=gate(),title=gate(),late=gate(),waves=[],warnings=[],mounts=[]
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
    solidKit:()=>({}),lighting:()=>({surfaces:{}}),buildMap:()=>({area:{id:1},blocks:[],lift:{stops:[]}}),
    buildCastle(){mounts.push(1);if(failMount)throw Error('mount failed');return {}},atmosphere(){},
    scene:{add(){}},camera:{updateProjectionMatrix(){}},body:{dataset:{}},window:{},
    demo:null,mode:'challenge',saveSlot:()=>0,createJourney:()=>({}),crypto:{getRandomValues:a=>a.fill(1)},
    addEventListener(){},params:new URLSearchParams(direct?'map=3':''),console:{warn:(...e)=>warnings.push(e)}
  }).then(ok=>({ok}),e=>({error:e.message}))
  return {plan,title,late,waves,warnings,mounts,result}
}
for(const failJSON of ['area','sculta','rules/world-map']){
  // A slow title download completing *after* an HTTP error must not launch new requests.
  const a=attempt({failJSON});a.plan.resolve()
  assert.equal((await a.result).error,'missing '+failJSON)
  a.title.resolve();await turn()
  assert.deepEqual(a.waves,['sky'],failJSON+' failure abandoned the late image wave')
  // Likewise a fast title cannot start it while the plan is still outstanding.
  const b=attempt({failJSON});b.title.resolve();await turn()
  assert.deepEqual(b.waves,['sky'],'still waiting for '+failJSON)
  b.plan.resolve();assert.equal((await b.result).error,'missing '+failJSON)
}
{
  const a=attempt({failMount:true});a.plan.resolve()
  assert.equal((await a.result).error,'mount failed')
  a.title.resolve();await turn();assert.deepEqual(a.waves,['sky'],'mount failed before late image requests')
  const b=attempt();b.title.reject(Error('title failed'));await turn();b.plan.resolve()
  assert.equal((await b.result).error,'title failed');assert.deepEqual(b.waves,['sky'])
}
{
  // A clean reload after failed attempts still builds the wall before the title
  // download resolves, and starts one late wave without blocking the title.
  const a=attempt();a.plan.resolve();await turn()
  assert.equal(a.mounts.length,1,'wall construction overlaps title download')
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
