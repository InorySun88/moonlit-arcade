// Called by check-title-preload.mjs with --experimental-vm-modules.
// Ask Node's JavaScript parser for actual static imports (including re-exports);
// dynamic imports stay deferred. Do not execute any game, asset or player module.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const dist=new URL('./dist/',import.meta.url).href
const read=url=>readFileSync(new URL(url,dist),'utf8'),html=read('index.html')
const direct=[...html.matchAll(/<script\b(?=[^>]*\btype="module")[^>]*\bsrc="\.\/([^"]+)"/g)].map(m=>m[1])
assert(direct.includes('game.js')&&direct.includes('phone-rotation.js'),'title entry modules')
const dependencies=new Map()
function closure(names){
  const found=new Set(names)
  for(const name of found){
    if(!dependencies.has(name)){
      const url=new URL(name,dist),module=new vm.SourceTextModule(read(url))
      // Prefer the current parser interface; keep compatibility with older local Node.
      const specs=module.moduleRequests?.map(r=>r.specifier)??module.dependencySpecifiers
      const paths=specs.map(spec=>{
        const target=new URL(spec,url)
        assert(spec.startsWith('.')&&target.href.startsWith(dist),'unexpected title import: '+name+' → '+spec)
        return target.href.slice(dist.length)
      })
      dependencies.set(name,paths)
    }
    for(const path of dependencies.get(name))found.add(path)
  }
  return found
}
// GLTFLoader is dynamic but ordinary titles always use it for Yinling.
const eager=closure([...direct,'vendor/GLTFLoader.js'])
const expected=[...eager].filter(name=>!direct.includes(name)).sort()
const listed=html.match(/const modules=`([^`]+)`/)[1].trim().split(/\s+/).map(name=>name+'.js')
const registered=new Set(listed),required=new Set(expected)
const differences=[
  ['missing',expected.filter(name=>!registered.has(name))],
  ['unexpected',[...registered].filter(name=>!required.has(name))],
  ['duplicate',[...new Set(listed.filter((name,i)=>listed.indexOf(name)!==i))]]
].filter(([,names])=>names.length).map(([kind,names])=>kind+': '+names.join(', '))
assert(!differences.length,'title modulepreload mismatch: '+differences.join('; '))
console.log(listed.length+' title modules; complete static import graph, no duplicates or deferred painters.')
