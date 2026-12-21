// Optional Playwright/Chromium: node bench-model-join.mjs BASE_REF [pairs=9]
// Compares CPU model construction (not GPU time, FPS, or whole-page loading).
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import http from 'node:http'
import {createRequire} from 'node:module'
import {extname,resolve,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const {chromium}=createRequire(import.meta.url)('playwright')
const root=fileURLToPath(new URL('./',import.meta.url)),dist=resolve(root,'dist')
const [ref,pairs='9']=process.argv.slice(2),n=Number(pairs)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(n)&&n>0,'Pass BASE_REF and optionally a positive pair count')
const base=execFileSync('git',['show',ref+':dist/geometry.js'],{cwd:root})
const server=http.createServer(async(req,res)=>{
  try{
    const m=/^\/(base|head)\/(.*)$/.exec(new URL(req.url,'http://localhost').pathname)
    if(!m)return res.writeHead(404).end()
    if(!m[2])return res.writeHead(200,{'Content-Type':'text/html'}).end('<!doctype html>')
    const path=resolve(dist,m[2])
    if(!path.startsWith(dist+sep))return res.writeHead(404).end()
    let data=m[1]==='base'&&m[2]==='geometry.js'?base:await readFile(path)
    if(m[2]==='geometry.js'){
      const needle='export function join(group){',source=data.toString()
      assert.equal(source.split(needle).length,2)
      // Capture isolated work on the actual inputs; the same probe runs on A and B.
      data=source.replace(needle,`export function join(group){
        const t=performance.now(),mesh=originalJoin(group)
        window.joinTime+=performance.now()-t
        if(group.length>1)window.joinIndices+=mesh.index.count
        return mesh
      }
      function originalJoin(group){`)
    }
    res.writeHead(200,{'Content-Type':({'.js':'text/javascript','.json':'application/json','.webp':'image/webp'})[extname(path)]||'application/octet-stream'}).end(data)
  }catch{res.writeHead(404).end()}
})
await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
let browser
try{
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  const pages=[],sessions=[],prints=[]
  for(const rev of ['base','head']){
    const page=await browser.newPage()
    await page.goto('http://127.0.0.1:'+server.address().port+'/'+rev+'/')
    const fixtures=await page.evaluate(async()=>{
      const [T,{join,solidKit,loadTextures},{createYinling,portraitMaps},{createFoe},{worldMaps}]=await Promise.all(
        ['./vendor/three.js','./geometry.js','./yinling.js','./foes.js','./castle.js'].map(p=>import(p)))
      const [tex,parts]=await Promise.all([loadTextures([...worldMaps,...portraitMaps]),fetch('./sculta.json').then(r=>r.json())])
      const kit=solidKit(parts)
      const model=id=>id==='hero'?createYinling(tex,kit):createFoe(id,tex)
      const digest=async arr=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',arr)),v=>v.toString(16).padStart(2,'0')).join('')
      async function fingerprint(g){
        const attr=async a=>[a.array.constructor.name,a.itemSize,a.normalized,await digest(a.array)]
        return [g.index&&await attr(g.index),await Promise.all(Object.entries(g.attributes).map(async([k,a])=>[k,...await attr(a)]))]
      }
      window.build=async(id,check)=>{
        window.joinTime=window.joinIndices=0
        const t=performance.now(),actor=model(id),ms=performance.now()-t
        if(!check)return [ms,window.joinTime]
        const buffers=[]
        actor.root.traverse(o=>{if(o.geometry)buffers.push(fingerprint(o.geometry))})
        return [buffers.length,window.joinIndices,await digest(new TextEncoder().encode(JSON.stringify(await Promise.all(buffers))))]
      }
      const part=(count,index)=>{
        const g=new T.BufferGeometry()
        g.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
        if(index)g.setIndex(index)
        return g
      }
      return Promise.all([
        [part(3),part(3,[2,1,0])],                // mixed indexing and offset
        [part(65534,[0]),part(1)],                // highest index 65534
        [part(65535,[0]),part(1)],                // primitive restart boundary
        [part(65536,[65535,2]),part(1,[])],       // high index is not the last
        [part(65536,[1]),part(99,[])],            // many unreferenced vertices
        [part(65536,[]),part(0,[])]
      ].map(parts=>fingerprint(join(parts))))
    })
    prints.push(fixtures);pages.push(page);sessions.push(await page.context().newCDPSession(page))
  }
  assert.deepEqual(prints[0],prints[1],'index width/contents or vertex attributes changed in boundary fixtures')
  console.log('Chromium',browser.version(),'base',ref,'paired runs',n)
  for(const id of ['hero','lord_0','mob_0_0']){
    const run=(k,check)=>pages[k].evaluate(([id,check])=>window.build(id,check),[id,check])
    const a=await run(0,true),b=await run(1,true)
    assert(a[0]>0);assert.deepEqual(a,b,id+' geometry mismatch')
    for(const k of [0,1])await run(k,false)
    const times=[[],[]]
    for(let i=0;i<n;i++)for(const k of i%2?[1,0]:[0,1]){
      await sessions[k].send('HeapProfiler.collectGarbage')
      times[k].push(await run(k,false))
    }
    const median=a=>{const s=[...a].sort((x,y)=>x-y);return (s[(s.length-1)>>1]+s[s.length>>1])/2}
    console.log(JSON.stringify({id,meshes:a[0],reindexed:a[1],geometrySHA256:a[2],medianBuildMs:times.map(x=>median(x.map(t=>t[0]))),medianJoinMs:times.map(x=>median(x.map(t=>t[1]))),times}))
  }
}finally{try{await browser?.close()}finally{server.closeAllConnections();server.close()}}
