// Node 22.15+: node bench-wall-fittings.mjs BASE_REF [REPEATS=6]
// Fresh processes compare the real 01 scene build. No renderer, downloads or assets.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import {fileURLToPath} from 'node:url'
import vm from 'node:vm'

const [ref,repeats='6',variant,mode]=process.argv.slice(2)
const n=Number(repeats),entry=fileURLToPath(import.meta.url),root=new URL('./',import.meta.url)
const read=name=>readFileSync(new URL('dist/'+name,root),'utf8')
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(n)&&n>0,'Pass BASE_REF and optionally a positive repeat count')
const median=a=>{a=[...a].sort((x,y)=>x-y);return (a[(a.length-1)>>1]+a[a.length>>1])/2}
if(!variant){
  const run=(v,kind)=>JSON.parse(execFileSync(process.execPath,
    ['--expose-gc',entry,ref,repeats,v,kind],{cwd:root,encoding:'utf8'}))
  const base=run('base','proof'),head=run('head','proof')
  for(const key of ['fittings','blocks','visible','vaultBelow','control','minBits'])
    assert.deepEqual(head[key],base[key],key+' changed')
  assert(base.minBits>1,'A painted part escaped the join')
  for(const key of ['distant','other'])assert.deepEqual(head.discarded[key],base.discarded[key],key+' changed')
  assert.equal(head.discarded.detail.copies,base.discarded.detail.copies)
  assert(base.discarded.detail.bytes>0&&head.discarded.detail.bytes===0)
  console.log('Discarded 01 full-detail buffers:',base.discarded.detail,'→',head.discarded.detail)
  console.log('Matched: all fitting geometry/attributes, box bounds, light anchors, collision, visible instances and 06 control.')
  const samples={base:[],head:[]}
  for(let i=0;i<n;i++)for(const v of i%2?['head','base']:['base','head']){
    const row=run(v,'time')
    samples[v].push(row)
    console.log(v,i+1,row)
  }
  for(const [v,rows] of Object.entries(samples))
    console.log(v,'CPU mount median ms',median(rows.map(r=>r.mountMs)).toFixed(1),
      '| buildCastle',median(rows.map(r=>r.buildMs)).toFixed(1))
}else{
  assert(['base','head'].includes(variant)&&['proof','time'].includes(mode))
  const proof=mode==='proof'
  let source=variant==='base'?execFileSync('git',['show',ref+':dist/outer-fittings.js'],
    {cwd:root,encoding:'utf8'}):read('outer-fittings.js')
  const stats=Object.fromEntries(['detail','distant','other'].map(k=>[k,{copies:0,buffers:0,bytes:0}]))
  let scope='',minBits=Infinity
  const hash=()=>createHash('sha256'),fit=hash(),visible=hash(),ctrl=hash()
  const json=(h,v)=>h.update(JSON.stringify(v)+'\n')
  const buffer=(h,a)=>h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
  if(proof){
    function hook(pattern,replace){assert.equal(source.split(pattern).length,2);source=source.replace(pattern,replace)}
    hook(/^    const a=[^\n]+\n(?=    a\.scale\()/m,match=>
      "    globalThis.wallPartScope(far?'distant':mat===m.enamel?'detail':'other')\n"+match+"    globalThis.wallPartScope('')\n")
    hook('        const g=join(bits)','        if(mat===m.enamel)globalThis.wallPaintedGroup(bits);const g=join(bits)')
    hook('      cache.set(key,{meshes,size,light})',
      '      globalThis.wallFit(key,meshes,size,light,proxies?.get(solid),m)\n      cache.set(key,{meshes,size,light})')
    globalThis.wallPartScope=k=>{scope=k}
    globalThis.wallPaintedGroup=bits=>{minBits=Math.min(minBits,bits.length)}
    globalThis.wallFit=(key,meshes,size,light,proxy,m)=>{
      json(fit,[key,size,light])
      for(const {g,mat,tint} of meshes){json(fit,[Object.keys(m).find(k=>m[k]===mat),tint]);geometry(g)}
      geometry(proxy)
    }
  }
  function geometry(g){
    json(fit,g?[g.type,g.groups,g.drawRange,g.boundingBox,g.boundingSphere,g.parameters,g.userData]:null)
    if(!g)return
    for(const [k,a] of Object.entries({index:g.index,...g.attributes})){
      json(fit,a?[k,a.array.constructor.name,a.itemSize,a.count,a.normalized]:[k])
      if(a)buffer(fit,a.array)
    }
  }
  registerHooks({load(url,ctx,next){const result=next(url,ctx)
    return url===new URL('dist/outer-fittings.js',root).href?{...result,source}:result
  }})
  const T=await import('./dist/vendor/three.js')
  if(proof){
    const copy=T.BufferGeometry.prototype.copy
    T.BufferGeometry.prototype.copy=function(from){
      const part=stats[scope]
      if(part){
        part.copies++
        const buffers=new Set([this.index,...Object.values(this.attributes)].filter(Boolean).map(a=>a.array.buffer))
        for(const b of buffers){part.buffers++;part.bytes+=b.byteLength}
      }
      return copy.call(this,from)
    }
  }
  const ctx=vm.createContext({console,structuredClone})
  for(const [,name] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g))
    vm.runInContext(read(name),ctx,{filename:name})
  globalThis.SoulGame=ctx.SoulGame
  const {buildMap}=await import('./dist/area.js'),{createJourney}=await import('./dist/rpg.js')
  const {solidKit}=await import('./dist/geometry.js'),{buildCastle}=await import('./dist/castle.js')
  const {lighting,atmosphere}=await import('./dist/light.js'),{liftCar}=await import('./dist/lift.js')
  const origin=buildMap(JSON.parse(read('area.json'))),kit=solidKit(JSON.parse(read('sculta.json')))
  const trip=createJourney(JSON.parse(read('rules/world-map.json')),origin,null,782347)
  const lights=lighting(new T.Scene(),{})
  function mount(map){
    const layer=new T.Group()
    const start=performance.now()
    map.baseBlocks??=map.blocks.length
    map.blocks.length=map.baseBlocks
    const world=buildCastle(layer,map,kit,lights),built=performance.now()
    atmosphere(layer,map,world,lights.U)
    if(map.lift.stops.length)liftCar(layer,map,kit)
    return {layer,world,buildMs:built-start,mountMs:performance.now()-start}
  }
  function sample(h,map,{layer,world},ids){
    const camera=new T.PerspectiveCamera(48,375/812,.12,2620)
    for(const id of ids){
      const {x,h:y,z}=map.zones.get(id).cells[0],p=new T.Vector3(x,y+1.68,z)
      camera.position.copy(p);camera.lookAt(x+.5,y+1.6,z-2);camera.updateMatrixWorld()
      world.update(p,0,camera,y);layer.updateMatrixWorld(true)
      json(h,[id,x,y,z])
      layer.traverse(o=>{
        if(!o.isInstancedMesh)return
        json(h,[o.name,o.visible,o.count,o.layers.mask,o.renderOrder])
        if(o.visible)for(const a of [o.instanceMatrix,o.instanceColor])
          if(a)buffer(h,a.array.subarray(0,o.count*a.itemSize))
      })
    }
    return h.digest('hex')
  }
  global.gc()
  const state=mount(origin)
  if(!proof)console.log(JSON.stringify({buildMs:+state.buildMs.toFixed(1),mountMs:+state.mountMs.toFixed(1)}))
  else{
    const cells=new Map([...origin.tiles].map(([k,t])=>[t,k])),zones=new Map([...origin.zones].map(([k,t])=>[t,k]))
    const links=new Map()
    const blocks=hash().update(JSON.stringify(origin.blocks,(_k,v)=>{
      if(cells.has(v))return ['cell',cells.get(v)]
      if(zones.has(v))return ['zone',zones.get(v)]
      if(v&&typeof v==='object'){
        if(links.has(v))return ['ref',links.get(v)]
        links.set(v,links.size)
      }
      return typeof v==='function'?String(v):v
    })).digest('hex')
    const low=origin.zones.get(518).cells[0]
    const vaultBelow=low.h<0
    assert(vaultBelow)
    const view=sample(visible,origin,state,[0,4,12,37,45,46,50,83,85,92,510,518,601,755,878])
    const control=trip.area(11),before=JSON.stringify(stats)
    const outside=sample(ctrl,control,mount(control),[...control.zones.keys()].slice(0,2))
    assert.equal(JSON.stringify(stats),before,'06 touched the 01 wall fitter')
    console.log(JSON.stringify({discarded:stats,minBits,blocks,vaultBelow,fittings:fit.digest('hex'),visible:view,control:outside}))
  }
}
