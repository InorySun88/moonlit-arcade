// Node 24+, no browser or npm dependencies: node --expose-gc bench-hair-sheets.mjs BASE_REF [pairs=9]
// Use BASE_REF 9 --alloc for cumulative JS-heap allocations between forced GCs
// (not peak/retained memory). CPU is synchronous construction, not FPS or GPU time.
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import * as T from './dist/vendor/three.js'
import {solidKit} from './dist/geometry.js'

const [ref,p='9']=process.argv.slice(2),pairs=Number(p),root=new URL('./',import.meta.url)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(pairs)&&pairs>0&&global.gc,'Pass --expose-gc, BASE_REF and a positive pair count')
if(process.argv[4]==='--alloc'){
  const child=spawnSync(process.execPath,['--expose-gc','--trace-gc-nvp',fileURLToPath(import.meta.url),ref,p,'--mark'],{encoding:'utf8',maxBuffer:64*1024*1024})
  assert.equal(child.status,0,child.error?.message||child.stderr)
  const allocations=new Map();let current=null,bytes=0
  for(const line of child.stdout.split('\n')){
    if(line.startsWith('HAIR-BEGIN ')){
      const [,id,k]=line.split(' ')
      if(!allocations.has(id))allocations.set(id,[[],[]])
      current=allocations.get(id)[+k];bytes=0
    }else if(line==='HAIR-END'){
      assert(current&&bytes>0,'No V8 GC allocation events in a measured build')
      current.push(bytes/1048576);current=null
    }else if(current){const m=/\ballocated=(\d+)/.exec(line);if(m)bytes+=Number(m[1])}
    else if(line.startsWith('{')){
      const r=JSON.parse(line),m=allocations.get(r.id);assert(m.every(a=>a.length===pairs))
      console.log(JSON.stringify({...r,medianAllocatedMiB:m.map(a=>median(a)),allocatedMiB:m}))
    }
  }
  assert(allocations.size===3&&!current);process.exit(0)
}
const base=execFileSync('git',['show',ref+':dist/hair.js'],{cwd:fileURLToPath(root),encoding:'utf8'})
const scoped=new Set(['hair','yinling','foes'].map(n=>new URL('dist/'+n+'.js',root).href))
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'Hair benchmark probe moved: '+a);return s.replace(a,b)}
// Only fork these three modules. Both builds use the same vendored Three and content.
registerHooks({
  resolve(spec,context,next){
    const r=next(spec,context),q=new URL(context.parentURL||root).search
    return q&&scoped.has(r.url)?{...r,url:r.url+q}:r
  },
  load(url,context,next){
    const r=next(url,context),path=new URL(url)
    if(!path.pathname.endsWith('/dist/hair.js')||!path.search)return r
    let s=path.search==='?base'?base:readFileSync(path,'utf8')
    s=once(s,'    const solid=mat===pearl','    const startCpu=process.threadCpuUsage();\n    const solid=mat===pearl')
    s=once(s,'    add(g,mat,joint)','    const d=process.threadCpuUsage(startCpu);globalThis.strandProbe.us+=d.user+d.system;globalThis.strandProbe.sheets++;globalThis.strandProbe.vertices+=(width+1)*(segments+1);\n    add(g,mat,joint)')
    return {...r,source:s}
  }
})

const kit=solidKit(JSON.parse(readFileSync(new URL('dist/sculta.json',root))))
const print=(a)=>{
  const h=createHash('sha256'),tag=x=>h.update(JSON.stringify(x)+'\n')
  const attr=p=>{tag([p.array.constructor.name,p.itemSize,p.normalized]);h.update(Buffer.from(p.array.buffer,p.array.byteOffset,p.array.byteLength))}
  a.root.updateMatrixWorld(true)
  a.root.traverse(o=>{
    tag([o.type,o.name,o.layers.mask,o.visible,o.matrixWorld.elements])
    if(!o.isMesh)return
    const g=o.geometry,m=o.material
    tag([o.castShadow,o.receiveShadow,m.type,m.color.getHex(),m.map?.name,m.side,m.transparent,o.morphTargetInfluences])
    if(g.index)attr(g.index)
    for(const [name,b] of Object.entries(g.attributes)){tag(name);attr(b)}
    for(const [name,arr] of Object.entries(g.morphAttributes)){tag(name);arr.forEach(attr)}
    if(o.skeleton){tag(o.skeleton.boneInverses.map(b=>b.elements));tag(o.skeleton.bones.map(b=>b.name))}
  })
  return h.digest('hex')
}
const variants=[]
for(const rev of ['base','head']){
  const {createYinling}=await import('./dist/yinling.js?'+rev),{createFoe}=await import('./dist/foes.js?'+rev)
  // Construction uses texture slots, not pixel data. Keep these shared just as the game does.
  const tex=new Proxy({},{get(t,k){return t[k]??=Object.assign(new T.Texture(),{name:k})}})
  variants.push(id=>id==='hero'?createYinling(tex,kit):createFoe(id,tex))
}
function median(a){const s=[...a].sort((x,y)=>x-y);return(s[(s.length-1)>>1]+s[s.length>>1])/2}
function build(k,id){
  globalThis.strandProbe={us:0,sheets:0,vertices:0}
  const start=process.threadCpuUsage(),actor=variants[k](id),d=process.threadCpuUsage(start)
  return {actor,ms:(d.user+d.system)/1000,...globalThis.strandProbe}
}
for(const id of ['hero','lord_0','court_frost']){
  const run=(k,check,record=false)=>{
    global.gc()
    const trace=record&&process.argv[4]==='--mark'
    if(trace)writeSync(1,'HAIR-BEGIN '+id+' '+k+'\n')
    let {actor,ms,us,sheets,vertices}=build(k,id)
    let checked
    if(check){
      const rest=print(actor)
      if(id==='hero'){
        actor.pose(.75,1/60,1.42,.12,.25);actor.firstPerson(true)
        actor.combat(1.25,{family:'katana',wind:.36,cut:.42,eyeView:true})
      }else actor.pose(1.25,.32,.58,.21,0,0,0,'',.49,null,1)
      checked=[sheets,vertices,rest,print(actor)]
    }
    actor.release?.();actor=null
    if(trace){global.gc();writeSync(1,'HAIR-END\n')}
    return check?checked:[ms,us/1000]
  }
  const before=run(0,true);assert.deepEqual(run(1,true),before,id+' model/pose changed')
  for(const k of [1,0,0,1])run(k,false)
  const t=[[],[]]
  for(let i=0;i<pairs;i++)for(const k of i%2?[1,0]:[0,1])t[k].push(run(k,false,true))
  console.log(JSON.stringify({id,pairs,sheets:before[0],vertices:before[1],restSHA256:before[2],posedSHA256:before[3],
    medianBuildCpuMs:t.map(a=>median(a.map(row=>row[0]))),medianStrandCpuMs:t.map(a=>median(a.map(row=>row[1]))),samples:t}))
}
