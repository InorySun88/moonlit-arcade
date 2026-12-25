// Generated relic images must preserve their original SVG and have a bounded,
// reusable browser URL cache. Browser lifecycle and pixels require browser QA.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'

const families=['katana','daggers','greatsword','hammer','spear','bow','whip','special']
const initial=await import('./dist/relic-art.js?node')
assert.equal(initial.relicArtUrl('katana',1),initial.relicArt('katana',1))

const originalCreate=URL.createObjectURL,originalBlob=globalThis.Blob
const made=[]
try{
  // A document-scoped browser stub exercises the actual production cache,
  // while Node's Blob implementation lets us read the exact bytes.
  globalThis.document={}
  URL.createObjectURL=blob=>{
    const url=originalCreate.call(URL,blob)
    made.push(url)
    return url
  }
  const {relicArt,relicArtUrl}=await import('./dist/relic-art.js?cache')
  const digest=createHash('sha256'),urls=new Set()
  for(const family of families)for(let i=0;i<20;i++){
    const data=relicArt(family,i),url=relicArtUrl(family,i)
    digest.update(data+'\n')
    assert.equal(url,relicArtUrl(family,i),'same canonical illustration must reuse the URL')
    assert.ok(url.startsWith('blob:'))
    const response=await fetch(url)
    assert.equal(response.headers.get('content-type'),'image/svg+xml')
    assert.equal(await response.text(),decodeURIComponent(data.slice('data:image/svg+xml,'.length)))
    urls.add(url)
  }
  // Original data-image API, including the awakening selection, stays unchanged.
  assert.equal(digest.digest('hex'),'6b637e2a008283063985b6cbee4cf770cd91ec9636cd9fa5adf5dd86cbd497da')
  for(const family of ['__proto__','constructor','toString','prototype','<svg>','../evil','',undefined,null])
    for(const index of [-1,20,999,NaN,Infinity,1.5,'1',undefined,null])
      assert.equal(relicArtUrl(family,index),relicArtUrl('katana',0))
  for(let i=0;i<1000;i++)assert.equal(relicArtUrl('invalid'+i,i+20),relicArtUrl('katana',0))
  assert.equal(made.length,160)
  assert.equal(urls.size,160)

  globalThis.Blob=undefined
  let fallback=await import('./dist/relic-art.js?no-blob')
  assert.equal(fallback.relicArtUrl('hammer',3),fallback.relicArt('hammer',3))
  globalThis.Blob=originalBlob
  URL.createObjectURL=undefined
  fallback=await import('./dist/relic-art.js?no-url')
  assert.equal(fallback.relicArtUrl('bow',7),fallback.relicArt('bow',7))
  URL.createObjectURL=()=>{throw Error('Unavailable')}
  fallback=await import('./dist/relic-art.js?denied')
  assert.equal(fallback.relicArtUrl('special',8),fallback.relicArt('special',8))

  const menu=readFileSync(new URL('./dist/satchel.js',import.meta.url),'utf8')
  assert.match(menu,/relicArtUrl\(t\.family,t\.icon\)/)
  assert.match(menu,/<img alt="" loading="lazy" src="\'\+art\+\'">/)
  assert.equal(made.length,160)
}finally{
  URL.createObjectURL=originalCreate
  globalThis.Blob=originalBlob
  delete globalThis.document
  // Explicit release is for the independent test process only; the production
  // document must retain URLs during menu reuse and BFCache navigation.
  for(const url of made)URL.revokeObjectURL(url)
}
console.log('PASS: 160 original SVGs, bounded normalized cache, data fallback, lazy decorative equipment icons')
