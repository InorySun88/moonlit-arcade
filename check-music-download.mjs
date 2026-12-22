// Hold real transport handlers at fetch; no browser dependency for the default test suite.
// Optional native Web Audio + MP3 check: node check-music-download.mjs --browser
import assert from 'node:assert/strict'
import {bindMusicBox} from './dist/music-box.js'

async function transport(fixedVolume){
  const nodes=new Map()
  function el(id){
    if(!nodes.has(id))nodes.set(id,{value:'',classList:{toggle(){}},setAttribute(){},querySelector(){return this}})
    return nodes.get(id)
  }
  globalThis.document={getElementById:el}
  globalThis.IntersectionObserver=class {}
  const audio=Object.assign(el('bgm'),{
    paused:true,currentTime:0,hasAttribute(key){return Object.hasOwn(this,key)},
    removeAttribute(key){delete this[key]},load(){this.currentTime=0},
    pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()}
  })
  let graph
  if(fixedVolume){
    Object.defineProperty(audio,'volume',{get:()=>1,set(){}})
    globalThis.AudioContext=class {
      constructor(){graph=this;this.state='running'}
      createGain(){return {context:this,gain:{},connect(){}}}
      createMediaElementSource(){return {connect:node=>node}}
      resume(){this.state='running';return Promise.resolve()}
    }
  }
  const jobs=[]
  globalThis.fetch=(url,{signal})=>new Promise(resolve=>jobs.push({id:url.split('/').pop(),signal,resolve}))
  const music=bindMusicBox(en=>en)
  const click=id=>el('music'+id).onclick()
  const filter=str=>{const search=el('musicSearch');search.value=str;search.oninput()}
  const finish=async(i,status=200)=>{
    jobs[i].resolve(new Response('audio',{status}))
    await new Promise(done=>setImmediate(done))
  }
  const idList=()=>jobs.map(j=>j.id)

  // A cancelling/restarting implementation fails on the very first navigation.
  filter('C01')
  click('Play')
  for(const id of ['Next','Prev','Prev','Next']){
    audio.currentTime=9
    if(graph)graph.state='suspended'
    click(id)
    if(fixedVolume)assert.equal(graph.state,'running','transport click must wake mobile output')
    assert.equal(audio.currentTime,0)
  }
  assert.deepEqual(idList(),['C01.mp3'])
  assert.equal(audio.hasAttribute('src'),false)
  assert.equal(jobs[0].signal.aborted,false)
  await finish(0)
  const firstSrc=audio.src
  assert.ok(firstSrc)
  for(const paused of [false,true]){
    if(paused)click('Play')
    audio.currentTime=17
    click('Next')
    assert.deepEqual([audio.src,audio.currentTime,audio.paused,jobs.length],[firstSrc,0,false,1])
  }

  // A different target cancels, even when the old body settles late.
  filter('')
  click('Next')
  filter('C04')
  click('Prev')
  assert.deepEqual(idList(),['C01.mp3','C03.mp3','C04.mp3'])
  assert.equal(jobs[1].signal.aborted,true)
  await finish(1)
  assert.equal(audio.hasAttribute('src'),false)
  await finish(2,503)
  assert.match(el('musicStatus').textContent,/unavailable/i)
  click('Next') // same-track navigation after failure must start a fresh request
  assert.equal(jobs[3].id,'C04.mp3')
  click('Play') // an explicit pause still cancels the pending request
  assert.equal(jobs[3].signal.aborted,true)
  click('Play')
  assert.equal(jobs[4].id,'C04.mp3')
  music.hidden(true)
  assert.equal(jobs[4].signal.aborted,true)
  music.hidden(false)
  assert.equal(jobs[5].id,'C04.mp3')
  for(const i of [3,4])await finish(i)
  assert.equal(audio.hasAttribute('src'),false)
  await finish(5)
  assert.deepEqual([audio.paused,jobs.length],[false,6])
  URL.revokeObjectURL(audio.src)
}
if(process.argv.includes('--browser'))await import('./check-music-mobile-browser.mjs')
await transport(false)
await transport(true)
console.log('Music downloads: element and hardware-volume controls, pending navigation, restart and retries OK')
