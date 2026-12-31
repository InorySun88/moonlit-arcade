// Small card-tile copies stay in step with the original paintings (imported by check-friendships.mjs).
// After replacing or adding card art: CHROMIUM_EXECUTABLE=/path/to/chromium node check-card-thumbs.mjs --write
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {loadTestRules} from './load-test-rules.mjs'

const at=f=>new URL('./dist/'+f,import.meta.url),read=f=>fs.readFileSync(at(f),'utf8')
loadTestRules(read)
const {G,catalog}=await import('./dist/rpg.js'),{small}=await import('./dist/deck-editor.js')
const {face,setFullCardArt,setCardBackground,fullCardArtAttrs,retryCardArt}=await import('./dist/card-view.js'),{keys}=await import('./dist/rules/katana-schools.js')
const list=new URL('./card-thumbs.json',import.meta.url),record=fs.existsSync(list)?JSON.parse(fs.readFileSync(list,'utf8')):{}
const A=G.arsenal,hash=f=>createHash('sha256').update(fs.readFileSync(at(f))).digest('hex').slice(0,16)
// Every painting a tile can show: all weapons, card swaps, soul cards and retired monster cards.
const ids=new Set([...keys.flatMap(k=>A.deckKeys(k)),...catalog.arsenal.links,...G.forms.souls,...A.base.filter(id=>id.startsWith('monster_'))])
const art=[...new Set([...ids].map(id=>face(catalog.cards[id])))].filter(small).sort()

// A scene painting may stand in for a full-size card only while the two files
// are identical. Record the request mode at src assignment, including a failed
// painting followed by a failed fallback (never retry the original twice).
class TestImage extends EventTarget {
  dataset={}
  crossOrigin=null
  requests=[]
  set src(url){this.requests.push([url,this.crossOrigin])}
  removeAttribute(key){if(key==='crossorigin')this.crossOrigin=null}
}
const shared=['arts_bells_4','arts_falcon_2','arts_clock_6','arts_lastlight_1']
for(const [i,id] of shared.entries()){
  const src=face(catalog.cards[id]),painting='./textures/painting'+i+'.webp'
  assert(fs.readFileSync(at(src)).equals(fs.readFileSync(at(painting))),src+' no longer matches '+painting)
  const image=new TestImage()
  setFullCardArt(image,src)
  assert.deepEqual(image.requests,[[painting,'anonymous']],id)
  image.dispatchEvent(new Event('error'))
  image.dispatchEvent(new Event('error'))
  assert.deepEqual(image.requests,[[painting,'anonymous'],[src,null]],id+' fallback')
}
const ordinary=new TestImage(),original=face(catalog.cards.katana_basic)
setFullCardArt(ordinary,original)
ordinary.dispatchEvent(new Event('error'))
assert.deepEqual(ordinary.requests,[[original,null]],'ordinary cards keep the original request')

// Hand and cast are CSS backgrounds. Failed scene art must retry the original,
// but a late failure cannot overwrite a card that has already changed.
const realImage=globalThis.Image,probes=[]
globalThis.Image=class {set src(url){this.url=url;probes.push(this)}}
try{
  const node=()=>{let css='';return {style:{getPropertyValue:()=>css,setProperty:(key,value)=>{assert.equal(key,'--art');css=value}}}}
  const card=node(),cast=node(),ordinaryFace=face(catalog.cards.katana_basic),bg=src=>'url("'+src+'")'
  assert.equal(fullCardArtAttrs(ordinaryFace),'src="'+ordinaryFace+'"')
  const urls=shared.map(id=>face(catalog.cards[id]))
  for(const [i,src] of urls.entries()){
    const painting='./textures/painting'+i+'.webp'
    assert.equal(fullCardArtAttrs(src),'data-card-art="'+src+'" src="'+painting+'"')
    setCardBackground(card,src);setCardBackground(cast,src)
    assert.equal(probes.length,i+1,'one check per painting, even across surfaces')
    assert.equal(probes[i].url,painting)
    assert.equal(card.style.getPropertyValue('--art'),bg(painting))
    if(i===1){
      setCardBackground(cast,ordinaryFace)
      probes[i].onerror();await Promise.resolve()
      assert.equal(card.style.getPropertyValue('--art'),bg(src),'CSS falls back to original')
      assert.equal(cast.style.getPropertyValue('--art'),bg(ordinaryFace),'late error does not replace new art')
      setCardBackground(card,src)
      assert.equal(card.style.getPropertyValue('--art'),bg(src),'remember failed painting and avoid another fetch')
    }else{
      probes[i].onload();await Promise.resolve()
      assert.equal(card.style.getPropertyValue('--art'),bg(painting))
    }
  }
  setCardBackground(cast,ordinaryFace)
  assert.equal(probes.length,4,'no probe or alias for other artwork')
  const parsed=new TestImage()
  parsed.crossOrigin='anonymous';parsed.dataset.cardArt=urls[3]
  retryCardArt({target:parsed});retryCardArt({target:parsed})
  assert.deepEqual(parsed.requests,[[urls[3],null]],'parsed preview and pile use the original only once')
}finally{if(realImage===undefined)delete globalThis.Image;else globalThis.Image=realImage}

// Lossy or alpha WebP header, enough to read the dimensions.
function size(f){
  const b=fs.readFileSync(at(f))
  assert.equal(b.toString('latin1',8,12),'WEBP',f)
  if(b.toString('latin1',12,16)==='VP8X')return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]
  assert.equal(b.toString('latin1',12,16),'VP8 ',f)
  return [b.readUInt16LE(26)&0x3fff,b.readUInt16LE(28)&0x3fff]
}

if(process.argv.includes('--write')){
  const {createRequire}=await import('node:module'),{chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT||'playwright')
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE}),page=await browser.newPage()
  const next={}
  fs.mkdirSync(at('art/small/'),{recursive:true})
  for(const src of art){
    const copy=small(src)
    next[src]=hash(src)
    if(record[src]===next[src]&&fs.existsSync(at(copy)))continue
    const url=await page.evaluate(async data=>{
      const image=await createImageBitmap(await (await fetch(data)).blob())
      // Fill a 3:4 tile, the narrowest one: 320 px across and 427 px down.
      const scale=Math.min(1,Math.max(320/image.width,427/image.height)),w=Math.round(image.width*scale),h=Math.round(image.height*scale)
      const canvas=document.createElement('canvas'),pen=canvas.getContext('2d')
      canvas.width=w;canvas.height=h
      pen.imageSmoothingQuality='high'
      pen.drawImage(image,0,0,w,h)
      return canvas.toDataURL('image/webp',.76)
    },'data:image/webp;base64,'+fs.readFileSync(at(src)).toString('base64'))
    fs.writeFileSync(at(copy),Buffer.from(url.split(',')[1],'base64'))
  }
  await browser.close()
  fs.writeFileSync(list,JSON.stringify(next,null,1)+'\n')
  Object.assign(record,next)
}

for(const [src,made] of Object.entries(record)){
  assert.equal(hash(src),made,src+' changed: run node check-card-thumbs.mjs --write')
  const [w,h]=size(small(src)),[fw,fh]=size(src)
  assert(w>=320&&h>=427,small(src)+' is too small for a tile')
  assert(Math.abs(w/h-fw/fh)<.01,small(src)+' has another shape')
}
// New art still works without a copy (the original loads instead), so this is only a reminder.
const missing=art.filter(src=>!record[src])
console.log('Card tiles: '+Object.keys(record).length+' small copies match their originals'+(missing.length?'; without a copy: '+missing.join(', '):''))
