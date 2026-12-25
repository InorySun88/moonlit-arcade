// Hold real transport handlers at fetch; no browser dependency for the default test suite.
// Optional native Web Audio + MP3 check: node check-music-download.mjs --browser
import assert from 'node:assert/strict'
import {bindMusicBox} from './dist/music-box.js'
import {ambience} from './dist/sound.js'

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

  // Near the end the following song is fetched once, and the song change uses that file.
  const tick=(duration,currentTime)=>{Object.assign(audio,{duration,currentTime});audio.ontimeupdate()}
  tick(150,149) // C04 is the only song in the filtered list
  filter('')
  tick(NaN,0)
  tick(150,100)
  assert.equal(jobs.length,6)
  for(const at of [131,140,149])tick(150,at)
  assert.deepEqual(idList().slice(6),['C05.mp3'])
  await finish(6)
  const playing=audio.src
  assert.equal(audio.paused,false)
  audio.onended()
  await new Promise(done=>setImmediate(done))
  assert.deepEqual([audio.src!==playing,audio.paused,jobs.length],[true,false,7])
  // Still arriving at the end: the song change joins that download, and a pause cancels it.
  tick(150,140)
  audio.onended()
  assert.deepEqual([jobs[7].id,jobs.length,audio.hasAttribute('src')],['C07.mp3',8,false])
  click('Play')
  assert.equal(jobs[7].signal.aborted,true)
  click('Play')
  await finish(8)
  // Choosing another song drops the early file; a failed early fetch is requested again.
  tick(150,140)
  click('Prev')
  assert.equal(jobs[9].signal.aborted,true)
  await finish(10)
  tick(150,140)
  await finish(11,503)
  tick(150,145)
  assert.doesNotMatch(el('musicStatus').textContent,/unavailable/i)
  audio.onended()
  await new Promise(done=>setImmediate(done))
  await finish(12)
  assert.deepEqual(idList().slice(8),['C07.mp3','C08.mp3','C05.mp3','C07.mp3','C07.mp3'])
  assert.equal(audio.paused,false)
  // Repeat-one never needs another file.
  click('Mode')
  tick(150,149)
  assert.equal(jobs.length,13)
  URL.revokeObjectURL(audio.src)
}
// With sound off the audio thread sleeps, but only after the last bell has ended.
async function silence(){
  const real=[globalThis.setTimeout,globalThis.clearTimeout,globalThis.setInterval],timers=new Map(),gains=[]
  let id=0,graph
  const param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.target=v},cancelScheduledValues(){this.target=null}})
  const node=()=>({gain:param(),frequency:param(),Q:param(),connect:to=>to,start(){},stop(){}})
  globalThis.AudioContext=class {
    constructor(){graph=this;this.state='running';this.currentTime=0;this.sampleRate=100}
    createGain(){const n=node();gains.push(n);return n}
    createOscillator(){return node()}
    createBiquadFilter(){return node()}
    createBufferSource(){return node()}
    createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}
    async resume(){this.state='running'}
    async suspend(){this.state='suspended'}
  }
  globalThis.setTimeout=(run,ms)=>{timers.set(++id,{run,ms});return id}
  globalThis.clearTimeout=n=>timers.delete(n)
  globalThis.setInterval=()=>{}
  const elapse=()=>{for(const [n,t] of [...timers]){timers.delete(n);t.run()}}
  try{
    const music=Object.assign(new EventTarget(),{paused:true,muted:false,volume:.5,error:null}),sound=ambience(music)
    assert.equal(await sound.toggle(),true)
    assert.equal(timers.size,0,'audible sound never sleeps')
    const [master,bed]=gains
    assert.equal(await sound.toggle(),false)
    assert.equal(graph.state,'running','the last bell keeps its full length')
    assert.ok([...timers.values()].every(t=>t.ms>=8000))
    elapse()
    assert.equal(graph.state,'suspended')
    sound.pause(true);sound.pause(false)
    assert.equal(graph.state,'suspended','returning to the page keeps silence asleep')
    music.paused=false;music.dispatchEvent(new Event('playing'))
    assert.equal(await sound.toggle(),true)
    assert.deepEqual([graph.state,bed.gain.value,bed.gain.target,master.gain.target],['running',0,null,.68],'music that began meanwhile already covers the drone')
    // Off, then on again before the timer: nothing may put audible sound to sleep.
    const off=sound.toggle(),on=sound.toggle()
    assert.deepEqual([await off,await on],[false,true])
    elapse()
    assert.equal(graph.state,'running')
  }finally{[globalThis.setTimeout,globalThis.clearTimeout,globalThis.setInterval]=real}
}
if(process.argv.includes('--browser'))await import('./check-music-mobile-browser.mjs')
await transport(false)
await transport(true)
await silence()
console.log('Music downloads: element and hardware-volume controls, pending navigation, restart, retries, early next song and sleeping silence OK')
