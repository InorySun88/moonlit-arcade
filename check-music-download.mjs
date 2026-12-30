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
// No media is played: exercise the production ambience closure using only mocked
// Web Audio state transitions, controllable promises and a deterministic clock.
async function silence(){
  const real=[globalThis.AudioContext,globalThis.setTimeout,globalThis.clearTimeout,globalThis.setInterval,Date.now]
  const timers=new Map(),gains=[],sources=[]
  let id=0,now=0,graph,intervals=0,ring,resumeGate,suspendGate,resumeError,atResume
  const drain=async()=>{for(let i=0;i<40;i++)await Promise.resolve()}
  const defer=()=>{let resolve;const promise=new Promise(r=>{resolve=r});return {promise,resolve}}
  const param=()=>({value:0,setValueAtTime(v){this.value=v},exponentialRampToValueAtTime(){},setTargetAtTime(v){this.target=v},cancelScheduledValues(){this.target=null}})
  const node=()=>({gain:param(),frequency:param(),Q:param(),connect:to=>to,start(){},stop(){}})
  const source=()=>{
    const n={...node(),end:Infinity,stops:0,disconnected:false,finished:false,
      start(t=graph.currentTime,offset,duration){if(duration!==undefined)this.end=t+duration},
      stop(t=graph.currentTime){this.end=t;this.stops++},
      disconnect(){this.disconnected=true}}
    sources.push(n)
    return n
  }
  globalThis.AudioContext=class {
    constructor(){graph=this;this.state='running';this.currentTime=0;this.sampleRate=100;this.suspends=0}
    createGain(){const n=node();gains.push(n);return n}
    createOscillator(){return source()}
    createBiquadFilter(){return node()}
    createBufferSource(){return source()}
    createBuffer(c,n){return {getChannelData:()=>new Float32Array(n)}}
    async resume(){
      atResume?.()
      if(resumeGate)await resumeGate.promise
      if(resumeError){resumeError=false;throw new Error('NotAllowedError')}
      this.state='running'
    }
    async suspend(){
      this.suspends++
      if(suspendGate)await suspendGate.promise
      this.state='suspended'
    }
  }
  globalThis.setTimeout=(run,ms)=>{timers.set(++id,{run,at:now+ms});return id}
  globalThis.clearTimeout=n=>timers.delete(n)
  globalThis.setInterval=run=>{intervals++;ring=run}
  Date.now=()=>now
  const elapse=ms=>{
    now+=ms
    if(graph?.state!=='running')return
    graph.currentTime+=ms/1000
    for(const s of sources)if(!s.finished&&s.end<=graph.currentTime){
      s.finished=true;s.onended?.({currentTarget:s})
    }
  }
  const advance=async(ms)=>{
    const until=now+ms
    for(;;){
      const next=[...timers].filter(([,t])=>t.at<=until).sort((a,b)=>a[1].at-b[1].at)[0]
      if(!next)break
      const [n,t]=next;elapse(Math.max(0,t.at-now));timers.delete(n);t.run();await drain()
    }
    elapse(until-now);await drain()
  }
  try{
    const music=Object.assign(new EventTarget(),{paused:true,muted:false,volume:.5,error:null}),sound=ambience(music)
    sound.pause(true);sound.pause(false);sound.water(0);sound.effect('hit');sound.step()
    assert.deepEqual([graph,intervals,timers.size],[undefined,0,0],'default off creates no audio graph or timers')
    assert.equal(await sound.toggle(),true)
    const [master,bed]=gains
    assert.equal(timers.size,0,'audible sound never sleeps')

    // Reproduce the reported race: overlapping off/on/off resumes, then another
    // on/off at t=8s. No stale t=9s timer may suspend one second into the new tail.
    const gate=resumeGate=defer()
    const rapid=[sound.toggle(),sound.toggle(),sound.toggle()]
    resumeGate=null;gate.resolve()
    assert.deepEqual(await Promise.all(rapid),[false,true,false])
    await advance(8000)
    assert.equal(graph.state,'running','first tail keeps its full length')
    assert.equal(await sound.toggle(),true)
    assert.equal(await sound.toggle(),false)
    await advance(1000)
    assert.equal(graph.state,'running','stale off timer must not truncate the newest tail after 1s')
    assert.equal(timers.size,1,'only the newest off deadline survives')
    await advance(7999)
    assert.equal(graph.state,'running','newest tail has a full 9s')
    await advance(1)
    assert.equal(graph.state,'suspended')
    assert.equal(graph.suspends,1)
    assert.equal(timers.size,0)
    sound.pause(true);sound.pause(false);await drain()
    assert.equal(graph.state,'suspended','returning to the page keeps silence asleep')

    // A rejected wake does not clear the sleeping mix or commit the UI state.
    music.paused=false;music.dispatchEvent(new Event('playing'))
    resumeError=true
    await assert.rejects(sound.toggle(),/NotAllowedError/)
    assert.equal(graph.state,'suspended')
    assert.equal(await sound.toggle(),true)
    assert.deepEqual([graph.state,bed.gain.value,bed.gain.target,master.gain.target],['running',0,null,.68],'music that began meanwhile already covers the drone')

    // An old expiry that fires during a pending resume becomes a no-op.
    assert.equal(await sound.toggle(),false)
    const pendingWake=resumeGate=defer(),wake=sound.toggle()
    await advance(9000)
    assert.equal(graph.suspends,1,'expiry cannot overtake a pending wake')
    resumeGate=null;pendingWake.resolve()
    assert.equal(await wake,true);await drain()
    assert.equal(graph.state,'running');assert.equal(graph.suspends,1)

    // Conversely, a failed wake must leave its existing off deadline intact.
    assert.equal(await sound.toggle(),false)
    await advance(4000)
    resumeError=true
    await assert.rejects(sound.toggle(),/NotAllowedError/)
    await advance(4999)
    assert.equal(graph.state,'running')
    await advance(1)
    assert.equal(graph.state,'suspended')
    assert.equal(graph.suspends,2)

    // A slow suspend must settle before a subsequent explicit wake.
    assert.equal(await sound.toggle(),true)
    assert.equal(await sound.toggle(),false)
    const sleeping=suspendGate=defer()
    await advance(9000)
    const lateWake=sound.toggle()
    await drain()
    suspendGate=null;sleeping.resolve()
    assert.equal(await lateWake,true)
    assert.equal(graph.state,'running')
    assert.equal(graph.suspends,3)

    // Visibility changes during a pending toggle still preserve call order.
    assert.equal(await sound.toggle(),false)
    const visibility=resumeGate=defer(),visibleWake=sound.toggle()
    sound.pause(true)
    resumeGate=null;visibility.resolve()
    assert.equal(await visibleWake,true);await drain()
    assert.equal(graph.state,'suspended')
    sound.pause(false);await drain()
    assert.equal(graph.state,'running')
    assert.equal(timers.size,0)
    music.paused=true;music.dispatchEvent(new Event('pause'))
    assert.equal(bed.gain.target,1,'normal music pause still unmasks ambience')
    music.paused=false;music.dispatchEvent(new Event('playing'))
    assert.equal(bed.gain.target,0,'normal music resume still covers ambience')
    const off=sound.toggle(),on=sound.toggle()
    assert.deepEqual([await off,await on],[false,true])
    await advance(18000)
    assert.equal(graph.state,'running')
    assert.equal(timers.size,0)

    // Wall time and the render clock diverge under a system interruption. The
    // earlier 8s bell must not resume its remaining 7s after a 9s mute.
    const bell=()=>{const i=sources.length;ring();return sources[i]}
    const old=bell(),start=graph.currentTime
    assert.equal(old.end,start+8)
    await sound.toggle();await advance(1000)
    graph.state='interrupted'
    sound.pause(true);sound.pause(false);await drain()
    await advance(7999)
    assert.deepEqual([graph.currentTime,old.end,old.disconnected],[start+1,start+8,false],'keep the grace period')
    await advance(1)
    assert.deepEqual([graph.state,old.end,old.disconnected],['suspended',graph.currentTime,true],'expire the stranded bell at the silent deadline')
    await advance(30000);await sound.toggle()
    assert.ok(old.end<=graph.currentTime,'no old finite tail on wake')

    // Normal rendering: the original bell retains its schedule and plays out.
    const normal=bell(),naturalEnd=normal.end
    await sound.toggle();await advance(7999)
    assert.deepEqual([graph.state,normal.finished,normal.disconnected],['running',false,false])
    await advance(1);await advance(1000)
    assert.deepEqual([graph.state,normal.end,normal.stops,normal.disconnected,normal.finished],['suspended',naturalEnd,1,false,true])
    await sound.toggle()

    // Hidden pages can delay the timer itself. Before issuing resume, retire
    // both oscillators (including future starts) and finite noise buffers, but
    // never the continuous drone/wind. A genuine new effect is unaffected.
    const first=sources.length
    ring();sound.effect('gatePursuit');sound.effect('gateSigh');sound.effect('slide');sound.step()
    const beforeSlam=sources.length
    sound.effect('collapse')
    assert(sources.length>beforeSlam&&sources.slice(beforeSlam).every(s=>Number.isFinite(s.end)))
    const stranded=sources.slice(first),continuous=sources.filter(s=>!Number.isFinite(s.end))
    assert.ok(stranded.length>8&&continuous.length===5)
    await sound.toggle();graph.state='interrupted';elapse(12000) // no timer delivery
    atResume=()=>assert.ok(stranded.every(s=>s.disconnected&&s.end<=graph.currentTime),'clean old sources before resume can render')
    await sound.toggle();atResume=undefined
    assert.ok(continuous.every(s=>!s.disconnected&&s.stops===0))
    assert.equal(timers.size,0)
    assert.ok(!sources.at(-1).disconnected&&sources.at(-1).end===graph.currentTime+5)

    // Wake requested before the deadline, but its promise (and the timer) were
    // frozen until after it: check the deadline again before committing "on".
    const crossed=bell()
    await sound.toggle();graph.state='interrupted';elapse(7500)
    master.gain.value=.4 // mute fade itself was interrupted mid-ramp
    const hold=resumeGate=defer(),crossWake=sound.toggle()
    assert.equal(crossed.disconnected,false)
    assert.equal(master.gain.value,0,'audio thread stays muted before the wake promise settles')
    elapse(1600);resumeGate=null;hold.resolve()
    assert.equal(await crossWake,true)
    assert.deepEqual([crossed.disconnected,crossed.end],[true,graph.currentTime])
  }finally{[globalThis.AudioContext,globalThis.setTimeout,globalThis.clearTimeout,globalThis.setInterval,Date.now]=real}
}
if(process.argv.includes('--browser'))await import('./check-music-mobile-browser.mjs')
await transport(false)
await transport(true)
await silence()
console.log('Music downloads: element and hardware-volume controls, pending navigation, restart, retries, early next song and sleeping silence OK')
