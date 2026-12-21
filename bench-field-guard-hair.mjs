// Node 24+, no browser/dependencies. node bench-field-guard-hair.mjs BASE_REF [pairs=9]
// Fresh process per variant/foe. Time the original guard models (now battle-only), with the posed heroine
// already resident; renderer and GPU uploads are not timed. Peak RSS includes setup.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'

const root=new URL('./',import.meta.url),read=file=>readFileSync(new URL('dist/'+file,root),'utf8')
const [ref,n='9',variant,postNumber,check]=process.argv.slice(2),pairs=Number(n)
const cases=[{zone:8,id:'court_thread'},{zone:4,id:'court_drake'}]
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(pairs)&&pairs>0,'Pass BASE_REF [positive pair count]')

// Full mounted guard at its first visible pose; compare GPU input bytes and scene/material data.
function signature(root){
  let bytes=0,meshes=0
  const h=createHash('sha256'),tag=value=>h.update(JSON.stringify(value)+'\n')
  const attr=(name,a)=>{
    tag([name,a.array.constructor.name,a.itemSize,a.normalized]);bytes+=a.array.byteLength
    h.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength))
  }
  root.updateMatrixWorld(true);root.traverse(o=>{
    tag([o.type,o.name,o.visible,o.layers.mask,o.matrixWorld.elements])
    if(!o.isMesh)return
    meshes++
    const g=o.geometry,m=o.material
    tag([o.castShadow,o.receiveShadow,o.renderOrder,g.drawRange,g.groups,o.morphTargetInfluences,
      m.type,m.color?.toArray(),m.emissive?.toArray(),m.map?.name,m.transparent,m.depthWrite,
      m.alphaTest,m.side,m.roughness,m.metalness,m.customProgramCacheKey()])
    if(g.index)attr('index',g.index)
    for(const [key,a] of Object.entries(g.attributes))attr(key,a)
    for(const [key,targets] of Object.entries(g.morphAttributes))for(const a of targets)attr(key,a)
  })
  return {meshes,bytes,digest:h.digest('hex')}
}
async function run({id}){
  assert(['base','head'].includes(variant)&&global.gc)
  const hair=new URL('dist/hair.js',root).href,source=variant==='base'
    ?execFileSync('git',['show',ref+':dist/hair.js'],{cwd:fileURLToPath(root),encoding:'utf8'}):read('hair.js')
  registerHooks({load(url,ctx,next){const r=next(url,ctx);return url===hair?{...r,source}:r}})
  const box=vm.createContext({console,structuredClone})
  for(const [,file] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))vm.runInContext(read(file),box)
  globalThis.SoulGame=box.SoulGame
  const T=await import('./dist/vendor/three.js'),{solidKit}=await import('./dist/geometry.js'),
    {createYinling}=await import('./dist/yinling.js'),{createFoe}=await import('./dist/foes.js')
  // CPU authoring reads texture slots/parameters, not image pixels. No GPU context is created.
  const tex=new Proxy({},{get:(t,k)=>t[k]??=Object.assign(new T.Texture(),{name:k})})
  const kit=solidKit(JSON.parse(read('sculta.json'))),hero=createYinling(tex,kit)
  hero.pose(.75,1/60,1.42,.12,.25)
  global.gc()
  const start=performance.now(),cpu=process.threadCpuUsage()
  const foe=createFoe(id,tex);foe.pose(.9)
  const dt=process.threadCpuUsage(cpu),wallMs=performance.now()-start,peakMiB=process.resourceUsage().maxRSS/1024
  return {cpuMs:(dt.user+dt.system)/1000,wallMs,peakMiB,...(check?{signature:signature(foe.root)}:{})}
}
if(variant){
  console.log(JSON.stringify(await run(cases.find(c=>c.zone===+postNumber))))
}else{
  const median=a=>{const s=a.slice().sort((a,b)=>a-b);return (s[(s.length-1)>>1]+s[s.length>>1])/2}
  const results=new Map(cases.map(c=>[c,{base:[],head:[]}]))
  for(let i=0;i<pairs;i++)for(const c of i%2?cases.slice().reverse():cases){
    const a=results.get(c)
    for(const v of i%2?['head','base']:['base','head']){
      const args=['--expose-gc',fileURLToPath(import.meta.url),ref,n,v,String(c.zone)]
      if(i===0)args.push('check')
      a[v].push(JSON.parse(execFileSync(process.execPath,args,{encoding:'utf8'})))
    }
    if(i===0)assert.deepEqual(a.head[0].signature,a.base[0].signature,c.id+' first visible pose changed')
  }
  for(const [c,samples] of results){
    const summary=key=>['base','head'].map(v=>median(samples[v].map(s=>s[key])))
    console.log(JSON.stringify({...c,pairs,medianCpuMs:summary('cpuMs'),medianWallMs:summary('wallMs'),
      medianProcessPeakMiB:summary('peakMiB'),pairedCpuWins:samples.head.filter((s,i)=>s.cpuMs<samples.base[i].cpuMs).length,samples}))
  }
}
