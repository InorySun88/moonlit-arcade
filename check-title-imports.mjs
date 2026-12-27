// Called by check-title-preload.mjs with --experimental-vm-modules.
// Ask Node's JavaScript parser for actual static imports (including re-exports);
// dynamic imports stay deferred. Do not execute any game, asset or player module.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {regions} from './dist/regions.js'
const dist=new URL('./dist/',import.meta.url).href
const read=url=>readFileSync(new URL(url,dist),'utf8'),html=read('index.html')

// Read actual HTML tag boundaries, not text resembling a module script in
// comments, attributes or raw-text elements. HTML attribute names are
// case-insensitive and the first of duplicate attributes takes precedence.
const space=c=>c===' '||c==='\t'||c==='\n'||c==='\f'||c==='\r'
function tagAt(source,start){
  let i=start+1,closing=source[i]==='/'
  if(closing)i++
  const found=/^[a-zA-Z][^\t\n\f\r />]*/.exec(source.slice(i))
  if(!found)return null
  const name=found[0].toLowerCase(),attrs=new Map()
  i+=found[0].length
  while(i<source.length){
    if(space(source[i])||source[i]==='/'){i++;continue}
    if(source[i]==='>')return {name,attrs,closing,end:i+1}
    const attr=/^[^\t\n\f\r />=]+/.exec(source.slice(i))
    assert(attr,'cannot parse attribute in title <'+name+'>')
    const key=attr[0].toLowerCase()
    i+=attr[0].length
    while(space(source[i]))i++
    let value=''
    if(source[i]==='='){
      i++
      while(space(source[i]))i++
      const quote=source[i]==='"'||source[i]==="'"?source[i]:null
      if(quote){
        const end=source.indexOf(quote,++i)
        assert(end>=0,'unterminated title attribute: '+key)
        value=source.slice(i,end);i=end+1
      }else{
        value=/^[^\t\n\f\r >]*/.exec(source.slice(i))[0]
        i+=value.length
      }
    }
    if(!attrs.has(key))attrs.set(key,value)
  }
  assert.fail('unterminated title <'+name+'>')
}
function titleScripts(source){
  const result=[],raw=new Set(['script','style','textarea','title','xmp','iframe','noembed','noframes','noscript'])
  let i=0,templates=0
  while((i=source.indexOf('<',i))>=0){
    if(source.startsWith('<!--',i)){
      const end=/--!?>/g;end.lastIndex=i+4
      assert(end.exec(source),'unterminated title HTML comment')
      i=end.lastIndex;continue
    }
    if(source.startsWith('<!',i)||source.startsWith('<?',i)){
      const end=source.indexOf('>',i+2)
      assert(end>=0,'unterminated title declaration')
      i=end+1;continue
    }
    const tag=tagAt(source,i)
    if(!tag){i++;continue}
    i=tag.end
    const {name,attrs,closing}=tag
    if(name==='template'){templates=Math.max(0,templates+(closing?-1:1));continue}
    if(closing)continue
    if(name==='plaintext')break
    if(!templates&&name==='base'&&attrs.has('href'))
      assert.fail('title module URLs must not be redirected by a base element')
    if(!raw.has(name))continue
    const ending=new RegExp('</'+name+'(?=[\\t\\n\\f\\r />])','gi')
    ending.lastIndex=i
    const close=ending.exec(source)
    assert(close,'unterminated title raw-text <'+name+'>')
    const body=source.slice(i,close.index)
    // The title uses ordinary script text. Legacy double-escaped HTML script
    // comments can alter where a browser closes the element; fail closed.
    if(name==='script'){
      assert(!body.includes('<!--'),'legacy HTML script comments are unsupported in title scripts')
      if(!templates)result.push({attrs,body})
    }
    i=close.index
  }
  return result
}
// Do not silently reinterpret character references using an incomplete entity
// table. Literal module types and local paths are the title's supported format.
function literal(value,label){
  assert(!value.includes('&'),'spell title script '+label+' literally (no character references)')
  return value
}
function verifyTitle(page,readSource){
  const direct=[],inline=[]
  for(const {attrs,body} of titleScripts(page)){
    const type=literal(attrs.get('type')??'','type').toLowerCase().trim()
    assert(type!=='importmap','title import maps would change static dependency resolution')
    if(type!=='module')continue
    if(!attrs.has('src')){inline.push(body);continue}
    const src=literal(attrs.get('src'),'src').trim()
    assert(src&&!src.startsWith('//')&&!/^[a-z][a-z0-9+.-]*:/i.test(src),'title module entry must be local: '+src)
    const url=new URL(src.startsWith('/')?'.'+src:src,dist)
    assert(url.href.startsWith(dist)&&!url.search&&!url.hash,'unsupported title module entry URL: '+src)
    direct.push(url.href.slice(dist.length))
  }
  assert(direct.includes('game.js')&&direct.includes('phone-rotation.js'),'title entry modules')
  const dependencies=new Map()
  function imports(source,url){
    const module=new vm.SourceTextModule(source)
    const specs=module.moduleRequests?.map(r=>r.specifier)??module.dependencySpecifiers
    return specs.map(spec=>{
      const target=new URL(spec,url)
      assert(spec.startsWith('.')&&target.href.startsWith(dist),'unexpected title import: '+url+' → '+spec)
      return target.href.slice(dist.length)
    })
  }
  function closure(names){
    const found=new Set(names)
    for(const name of found){
      if(!dependencies.has(name))dependencies.set(name,imports(readSource(name),new URL(name,dist)))
      for(const path of dependencies.get(name))found.add(path)
    }
    return found
  }
  // GLTFLoader is dynamic but ordinary titles always use it for Yinling.
  const eager=closure([...direct,'vendor/GLTFLoader.js',...inline.flatMap(body=>imports(body,new URL('index.html',dist)))])
  const expected=[...eager].filter(name=>!direct.includes(name)).sort()
  const listed=page.match(/const modules=`([^`]+)`/)[1].trim().split(/\s+/).map(name=>name+'.js')
  const registered=new Set(listed),required=new Set(expected)
  const differences=[
    ['missing',expected.filter(name=>!registered.has(name))],
    ['unexpected',[...registered].filter(name=>!required.has(name))],
    ['duplicate',[...new Set(listed.filter((name,i)=>listed.indexOf(name)!==i))]]
  ].filter(([,names])=>names.length).map(([kind,names])=>kind+': '+names.join(', '))
  assert(!differences.length,'title modulepreload mismatch: '+differences.join('; '))
  return {count:listed.length,eager,closure}
}
const {count,eager,closure}=verifyTitle(html,read)
console.log(count+' title modules; complete static import graph, no duplicates or deferred painters.')

// These run through the same graph check with the shipping title and only
// fixture modules substituted. Each real equivalent entrance must detect a
// new unregistered static dependency; inert markup must not invent one.
const probe='./probe417.js',leaf='deferred-x.js'
const probeRead=name=>name==='probe417.js'?`import './${leaf}'`:name===leaf?'export {}':read(name)
const withExtra=snippet=>html.replace('</body>',snippet+'\n</body>')
assert.notEqual(withExtra('test'),html,'title HTML fixture insertion')
for(const snippet of [
  `<script type="module" src="${probe}"></script>`,
  `<script type='module' src='${probe}'></script>`,
  `<script src = '${probe}'\n TYPE = "MODULE" nonce="quote > inside"></script>`,
  `<SCRIPT\tSRC=probe417.js\nTYPE=module></ScRiPt>`,
  `<script type=module src=${probe} src="./not-an-entry.js"></script>`,
  `<script type='module'>import './${leaf}'</script>`
]){
  assert.throws(()=>verifyTitle(withExtra(snippet),probeRead),/missing: deferred-x\.js/,snippet)
}
for(const snippet of [
  `<!-- <script type='module' src='${probe}'></script> -->`,
  `<div data-note="<script type='module' src='${probe}'>"></div>`,
  `<script>const note="<script type='module' src='${probe}'>"</script>`,
  `<style>/* <script type='module' src='${probe}'> */</style>`,
  `<textarea><script type='module' src='${probe}'></script></textarea>`,
  `<template><template><script type='module' src='${probe}'></script></template></template>`,
  `<script data-type='module' data-src='${probe}'></script>`,
  `<script type='text/javascript' type='module' src='${probe}'></script>`
]){
  assert.equal(verifyTitle(withExtra(snippet),probeRead).count,count,snippet)
}
assert.throws(()=>verifyTitle(withExtra(`<script type='modul&#101;' src='${probe}'></script>`),probeRead),/spell title script type literally/)
console.log('HTML module entry checks: six executable and eight inert variants; encoded types fail closed.')

// Verify the exact non-title module graph the shipping district loader needs.
// Dynamic roots (including Chapel's nested Avenue loader) are obtained from
// readPainter itself, not copied assumptions. Temporary hints never execute it.
const painterSource=read('district-painters.js'),painterURL=new URL('district-painters.js',dist).href
async function checkPainters(zone,checkpoint,supported=true,brokenHint=false){
  const roots=[],links=[]
  const context=vm.createContext({URL,document:{createElement:tag=>{
    assert.equal(tag,'link')
    const link={relList:{supports:rel=>supported&&rel==='modulepreload'},remove(){
      const i=links.indexOf(this);if(i>=0)links.splice(i,1)
    }}
    return link
  },head:{append:link=>{
    assert.equal(link.rel,'modulepreload')
    if(brokenHint&&links.length)throw Error('optional hint unavailable')
    links.push(link)
  }}}})
  const mask=new vm.SyntheticModule([],()=>{},{context})
  await mask.link(()=>{});await mask.evaluate()
  const module=new vm.SourceTextModule(painterSource,{context,identifier:painterURL,
    initializeImportMeta:meta=>{meta.url=painterURL},
    importModuleDynamically:async spec=>{roots.push(new URL(spec,painterURL).href.slice(dist.length));return mask}
  })
  await module.link(()=>{throw Error('unexpected eager painter import')});await module.evaluate()
  const {preloadSavedPainters,readPainter}=module.namespace
  const release=preloadSavedPainters(zone,checkpoint)
  assert.deepEqual(roots,[],'preload hints must not evaluate painters')
  const hinted=links.map(link=>{assert(link.href.startsWith(dist));return link.href.slice(dist.length)})
  await Promise.all([zone,checkpoint].map(readPainter))
  const expected=[...closure(roots)].filter(name=>!eager.has(name)).sort()
  assert.deepEqual(hinted.sort(),supported&&!brokenHint?expected:[],'incorrect or duplicate saved painter hints: '+zone+'/'+checkpoint)
  release();release()
  assert.equal(links.length,0,'no retained hint nodes')
  return {files:expected,roots}
}
for(const {id} of regions)await checkPainters(id,id)
await checkPainters(9,3);await checkPainters(2,1);await checkPainters(0,undefined)
await checkPainters(9,3,false);await checkPainters(9,3,true,true)
console.log('All saved district hints match the real lazy loader roots/static graph; unsupported/failed hint and cleanup pass.')
