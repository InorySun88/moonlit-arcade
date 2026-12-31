// Exercise the real boot-local scheduler and Settings handlers without a GPU or wall clock.
// Current head: node check-title-settings-frames.mjs
// Optional pre-change comparison: node check-title-settings-frames.mjs --baseline path/to/dist/game.js
import assert from 'node:assert/strict'
import {readdirSync,readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const baseline=process.argv[2]==='--baseline'
const src=readFileSync(baseline?process.argv[3]:new URL('./dist/game.js',import.meta.url),'utf8')
const lines=src.split('\n'),line=s=>{const l=lines.find(v=>v.trim().startsWith(s));assert.ok(l,s);return l}
function section(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+a.length)
  assert.ok(i!==-1&&j>i,a+' … '+b)
  return src.slice(i,j)
}
let now=0,reads=0,seq=0,calls=0
const queue=new Map(),observers=new Set(),dirty=new Set(),draws=[],altars=[],forges=[],forgeFrames=[],forgeReceipts=[],resizes=[],distances=[],canvas={size:'1280x720',fitted:'1280x720',stale:0}
const reshape=()=>{canvas.size=canvas.size==='1280x720'?'1281x720':'1280x720'}
const dialogs='preferences musicBox phoneRotation titleSave retiredSaveGate chart liftMenu awakening satchel sparring mirrorChoice tempest'.split(' ')
const nodes=new Map(),body={classList:{remove(){}}},inputs=['ev','quality','lens','cameraDistance','reflection','motion']
class Observer{
  constructor(fn){this.fn=fn;this.targets=new Map();observers.add(this)}
  observe(target,opts){assert.ok(!opts.subtree,'do not monitor game contents');this.targets.set(target,opts.attributeFilter)}
  disconnect(){this.targets.clear();dirty.delete(this)}
}
function changed(target,attr){for(const o of observers)if(o.targets.get(target)?.includes(attr))dirty.add(o)}
function flush(){for(const o of [...dirty]){dirty.delete(o);o.fn()}}
function el(id){
  if(!nodes.has(id))nodes.set(id,{id,open:false,dataset:{},value:'1',valueAsNumber:1,nextElementSibling:{},events:{},
    showModal(){assert.ok(!this.open);this.open=true;changed(this,'open')},
    close(){if(this.open){this.open=false;changed(this,'open')}},
    addEventListener(type,fn){this.events[type]=fn},querySelectorAll(){return inputs.map(el)}})
  return nodes.get(id)
}
const isOtherOpen=()=>dialogs.some(id=>id!=='preferences'&&el(id).open)
const document={hidden:false,querySelectorAll(sel){assert.equal(sel,'dialog');return dialogs.map(el)},
  querySelector(sel){assert.equal(sel,'dialog[open]:not(#preferences)');return isOtherOpen()?{}:null},
  addEventListener:el('document').addEventListener.bind(el('document'))}
const gate=el('phoneRotation'),prefs=el('preferences'),musicBox=el('musicBox'),story=el('awakening')
const settingsValues=new Map(),storage={getItem:k=>settingsValues.get(k)??null,setItem:(k,v)=>settingsValues.set(k,v)}
const restoreReflection=baseline?'':section('  const reflectionKey=','  const distance=')
const restoreMotion=baseline?'':section('  const motionKey=','  let entrance=')
const api=runInNewContext(`(()=>{
  const prefs=$('preferences'),phoneRotation=$('phoneRotation'),story=$('awakening'),titleSave=$('titleSave'),retiredDialog=$('retiredSaveGate'),
    musicBox=$('musicBox'),chart=$('chart'),liftMenu=$('liftMenu'),tempest=$('tempest'),distance=$('cameraDistance'),
    quality=$('quality'),reflection=$('reflection'),motion=$('motion'),reduced=false,key={shadow:{}}
  ${restoreReflection}
  ${restoreMotion}
  let view='title',ride=null,altarTurn=null,freeFov=52
  let forgeShot=null,forgeRedraw=false
  const camera={position:{}},hero={root:{visible:true}},player={y:8.96},yaw=0,time=0
  const fade=(n,a,b)=>Math.min(1,Math.max(0,(n-a)/(b-a)))
  ${!baseline&&src.includes('function showForge(')?section('  function showForge(','  function exitForge('):''}
  ${line('const atPost=')}
  ${line('let last=performance.now()')}
  ${section('  const covered=','  let tour=')}
  ${section('  function animate(now){','  function controls(){')}
  ${section("    phoneRotation.addEventListener('rotationchange'",'    if(phone)bindTitleSave')}
  ${section("    $('configBtn').onclick", "    $('atlas').onclick")}
  ${section("    for(const input of prefs.querySelectorAll('input,select'))",'    const paceTapAllowed=')}
  ${line("document.addEventListener('visibilitychange'")}
  ${section("  $('resume').onclick=", '  if(window.ResizeObserver)')}
  ${baseline?'':line("window.addEventListener('resize',()=>resized=true)")}
  ${section('  bindInput()\n','\n}').split('\n').slice(1).join('\n')}
  return {open,resize,view:v=>{view=v;changed(body,'data-view')},turn:v=>altarTurn=v,
    forge:v=>{forgeShot=v;forgeRedraw=false},forgeState:()=>forgeShot,
    forgeStart:()=>{forgeShot.at=performance.now();showForge()},
    forgeDraw:()=>showForge()}
})()`,{
  $:el,body,document,changed,storage,MutationObserver:Observer,performance:{now:()=>{reads++;return now}},
  requestAnimationFrame(fn){const k=seq++;queue.set(k,fn);assert.equal(queue.size,1,'one pending game frame');return k},
  draw(dt,elapsed=dt){draws.push([dt,elapsed]);if(canvas.size!==canvas.fitted)canvas.stale++},window:el('window'),
  lookAtAltar:()=>altars.push(now),frameForge:(c,cam,from,t)=>forgeFrames.push(t),
  world:{update(){}},trip:{observeForge(){forgeReceipts.push(now);return true}},
  pipeline3d:{resize(v){resizes.push(v);const fresh=canvas.fitted!==canvas.size;canvas.fitted=canvas.size;return fresh},
    render(){forges.push(now);if(canvas.size!==canvas.fitted)canvas.stale++}},setDistance:v=>distances.push(v),
  regionLoading:{active:false,close(){}},music:{refresh(){},hidden(){}},audio:{pause(){}},
  release(){},persist(){},caption(){},txt:en=>en
})
function step(ms=16){flush();now+=ms;for(const [k,fn] of [...queue]){queue.delete(k);calls++;fn(now)}}
function windowOf(n,expectedCalls,expectedDraws,label){
  const before=[calls,draws.length];for(let i=0;i<n;i++)step()
  assert.deepEqual([calls-before[0],draws.length-before[1]],[expectedCalls,expectedDraws],label)
}
// Waking counts as one ordinary frame, however long the menu was open.
function firstStep(ms,label='waking must be one ordinary frame'){step(ms);const dt=baseline?ms*.001:1/60;assert.deepEqual(draws.at(-1),[dt,dt],label)}
const idle=n=>baseline?n:0
function settle(){
  const before=[calls,draws.length];step()
  assert.ok(calls-before[0]<2&&draws.length===before[1],'at most the already-queued no-draw game callback')
}
function titlePrefs(){el('configBtn').onclick();flush();assert.ok(prefs.open)}
function closePrefs(){el('resume').onclick();flush();assert.ok(!prefs.open)}
function loneSettings(n=7){windowOf(n,idle(n),0,'sole title Settings')}
function active(n=3,label='uncovered scene animates'){windowOf(n,n,n,label)}
function paused(n=4,label='a dialog over a still world asks for no frames'){
  if(baseline)return windowOf(n,n,0,label)
  settle();windowOf(n,0,0,label)
}
function ticking(n=4,label='the loop keeps running without a world draw'){windowOf(n,n,0,label)}
function notedResume(close,baselineReads=0,cinematicReads=0){
  const r=reads;close();flush()
  assert.equal(reads-r,baseline?baselineReads:cinematicReads,'the scheduler clock restarts with the next frame; explicit cinematic timestamps only')
  assert.equal(queue.size,1)
}
// Opening and closing even before the initial RAF cannot duplicate it or disturb its clock.
titlePrefs();closePrefs();active()
titlePrefs();settle();loneSettings(180)
if(!baseline){
  const input=readFileSync(new URL('./dist/index.html',import.meta.url),'utf8').match(/<input\b[^>]*\bid="reflection"[^>]*>/)?.[0]
  assert.ok(input&&!/\bchecked\b/.test(input),'ground reflections must not be checked before boot')
  assert.equal(el('reflection').checked,false,'fresh settings are opt-in')
}
// All six Settings controls remain synchronous; the one-shot resize must not start the parked loop.
let pre=draws.length
for(const id of inputs){const input=el(id);input.oninput();assert.deepEqual(draws.at(-1),[0,0])}
reshape();api.resize();assert.equal(draws.length-pre,7);assert.deepEqual(resizes,[1,undefined]);assert.deepEqual(distances,[1])
assert.equal(el('ev').nextElementSibling.value,'1 EV');assert.equal(el('lens').nextElementSibling.value,'1°')
if(!baseline){
  const box=el('reflection'),quality=el('quality')
  for(const checked of [true,false]){
    box.checked=checked;box.oninput()
    const restored={checked:!checked};runInNewContext(restoreReflection,{reflection:restored,storage})
    assert.equal(restored.checked,checked,'remember the explicit choice after reload')
    for(const value of ['0','2','1']){quality.value=value;quality.oninput();assert.equal(box.checked,checked);assert.equal(box.disabled,value==='0')}
  }
  // Until the player decides, camera sway follows the system. Afterwards their choice wins on either system setting.
  const sway=el('motion'),key='eclipse.moonlit.camera.sway'
  const reopen=(reduced,storage)=>{const motion={};runInNewContext(restoreMotion,{motion,reduced,storage});return motion.checked}
  settingsValues.delete(key)
  for(const reduced of [true,false])assert.deepEqual([reopen(reduced,storage),reopen(reduced)],[!reduced,!reduced],'system default')
  assert.equal(reopen(true,{getItem(){throw Error('blocked')}}),false,'blocked storage falls back to the system')
  for(const reduced of [true,false])assert.equal(reopen(reduced,{getItem:()=> 'unknown'}),!reduced,'unknown stored value uses the system default')
  for(const checked of [false,true]){
    sway.checked=checked;sway.oninput()
    assert.equal(settingsValues.get(key),checked?'on':'off')
    for(const reduced of [true,false])assert.equal(reopen(reduced,storage),checked,'remember camera sway after reload')
  }
}
loneSettings()
el('musicSetting').onclick();flush();assert.ok(musicBox.open);paused();musicBox.close();flush();settle();loneSettings()
// The rotation gate leaves a parked clock alone and can preserve the underlying Settings dialog.
const r=reads;gate.showModal();gate.events.rotationchange();flush();assert.equal(reads-r,+baseline);paused()
pre=draws.length;reshape();api.resize();assert.equal(draws.length,pre);gate.close();gate.events.rotationchange();flush();settle();loneSettings()
document.hidden=true;el('document').events.visibilitychange();loneSettings()
document.hidden=false;el('document').events.visibilitychange();loneSettings()
if(!baseline)now+=8000
notedResume(closePrefs);firstStep(12);active()
// Native close/reopen can happen before either a queued close event or the next frame.
titlePrefs();settle();prefs.close();el('configBtn').onclick();flush();loneSettings()
notedResume(()=>{prefs.close();prefs.close()});firstStep(11)
assert.equal([...observers].filter(o=>o.targets.size).length,0,'no observer beyond title Settings')
// Same task handoff to phone save management, and leaving title before a delayed close.
titlePrefs();settle();prefs.close();el('titleSave').showModal();paused()
el('titleSave').close();active()
if(!baseline&&src.includes("$('retiredSaveGate')")){
  // The extra native title gate must park the world and keep Settings closed.
  const retired=el('retiredSaveGate')
  retired.showModal();paused(60,'retired save confirmation parks the game')
  el('configBtn').onclick();assert(!prefs.open,'blocked title input cannot open Settings')
  notedResume(()=>retired.close());firstStep(12,'retired gate closes with one ordinary frame');active()
}
titlePrefs();settle();api.view('free');paused();notedResume(closePrefs);active()
for(const view of ['free','walk']){api.view(view);titlePrefs();paused();closePrefs();active()}
if(!baseline){
  const film=el('tempest')
  api.open(film);paused(60,'Stormcross parks the world')
  pre=draws.length;reshape();api.resize();assert.equal(draws.length,pre,'no world redraw behind Stormcross')
  notedResume(()=>film.close());firstStep(12);active()
}
// Every menu of a walk or a waiting battle parks the loop and resumes on the next frame.
for(const id of ['musicBox','chart','liftMenu','satchel','sparring','mirrorChoice']){
  el(id).showModal();paused(60)
  if(!baseline)now+=8000
  notedResume(()=>el(id).close());firstStep(12,id);active()
  el(id).showModal();el(id).close();active(3,'open and close within one frame')
}
api.view('title');api.open(musicBox);paused();musicBox.close();active()
el('chart').showModal();paused();el('chart').close();active()
titlePrefs();settle();story.dataset.shot='votive';api.turn(1);notedResume(()=>story.showModal())
pre=altars.length;ticking();assert.equal(altars.length-pre,4,'votive camera pan still ticks behind its own dialog')
// A pan cut off by a hidden tab finishes when the tab returns.
document.hidden=true;el('document').events.visibilitychange();ticking();assert.equal(altars.length-pre,4)
document.hidden=false;el('document').events.visibilitychange();ticking();assert.equal(altars.length-pre,8)
if(!baseline){
  api.turn(null);story.dataset.shot='pair';changed(story,'data-shot');paused()
  notedResume(()=>{story.dataset.shot='votive';changed(story,'data-shot');api.turn(1)})
  pre=altars.length;ticking();assert.equal(altars.length-pre,4,'the pan starts from a parked line of dialogue')
}
story.close();flush();settle();loneSettings();closePrefs();active()
// Test the actual post-#123 barracks override in its normal walk view, then
// force the transition while title Settings is parked to exercise the wake path.
function rotate(upright){
  if(upright)gate.showModal();else gate.close()
  gate.events.rotationchange();flush()
}
function drawsPost(){active(4,'barracks post continues drawing behind its story dialog')}
function rotationPausesPost(){
  paused(4,'phone rotation suspends the barracks shot')
  const before=draws.length;reshape();api.resize();assert.equal(draws.length,before,'no post redraw on blocked resize')
}
api.view('walk')
story.dataset.shot='post';story.showModal();drawsPost()
rotate(true);rotationPausesPost();rotate(false);drawsPost()
document.hidden=true;el('document').events.visibilitychange();ticking(4,'document visibility also stops the post draw')
document.hidden=false;el('document').events.visibilitychange();drawsPost()
story.close();active()
if(!baseline){
  // A portrait page parks the GPU. A real actor interlude wakes the same loop
  // without closing the modal; rotation and visibility still suppress rendering.
  story.dataset.shot='pair';story.showModal();paused()
  notedResume(()=>{story.dataset.shot='actor';changed(story,'data-shot')});firstStep(14)
  active(4,'a live actor animates inside the open conversation')
  rotate(true);paused();rotate(false);active()
  document.hidden=true;el('document').events.visibilitychange();ticking()
  document.hidden=false;el('document').events.visibilitychange();active()
  story.dataset.shot='pair';changed(story,'data-shot');paused();story.close();active()
  story.dataset.shot='post'
}
if(!baseline){
  assert(src.includes('function showForge('),'the forge scheduler contract must be present')
  // The two forge pages keep the same data-shot; only data-forge-pan wakes
  // the first, parked page. Exercise actual animate/park/showForge/handlers.
  story.dataset.shot='forge';api.forge({c:{},from:{},at:null,shown:false})
  story.showModal();api.forgeDraw()
  let frameCount=forges.length
  paused(20,'first forge page is a still view')
  assert.equal(forges.length,frameCount)
  const page=()=>{api.forgeStart();story.dataset.forgePan='true';changed(story,'data-forge-pan')}
  // The cinematic explicitly timestamps its start and calculates its first
  // synchronous frame. No third read is permitted from the parked scheduler.
  notedResume(page,0,2);assert.equal(queue.size,1,'same-modal forge pan wakes exactly one RAF')
  frameCount=forges.length;step(120);assert.equal(forges.length,frameCount+1)
  document.hidden=true;el('document').events.visibilitychange()
  frameCount=forges.length;step(100);step(100);assert.equal(forges.length,frameCount,'hidden forge does not draw')
  document.hidden=false;el('document').events.visibilitychange();step(100)
  assert.equal(forges.length,frameCount+1)
  rotate(true);frameCount=forges.length;paused(6,'rotation parks a live forge pan')
  reshape();api.resize();assert.equal(forges.length,frameCount,'rotate-hidden resize must not draw forge')
  rotate(false);assert.equal(queue.size,1,'a live pan resumes on its existing single RAF')
  step(600);assert.equal(api.forgeState().shown,true);assert.equal(forgeFrames.at(-1),1)
  assert.equal(forgeReceipts.length,1,'the view receipt is earned once')
  paused(20,'settled forge view parks')
  // The settled page redraws once for a new size, then keeps its prior receipt.
  frameCount=forges.length;reshape();api.resize();api.resize()
  assert.equal(forges.length,frameCount+1);assert.equal(forgeReceipts.length,1);assert.equal(queue.size,0)
  rotate(true);frameCount=forges.length;reshape();api.resize();assert.equal(forges.length,frameCount)
  rotate(false);assert.equal(forges.length,frameCount+1,'settled shot redrawn once after rotation');assert.equal(queue.size,0)
  document.hidden=true;el('document').events.visibilitychange()
  frameCount=forges.length;reshape();api.resize();assert.equal(forges.length,frameCount)
  document.hidden=false;el('document').events.visibilitychange()
  assert.equal(forges.length,frameCount+1,'settled shot redrawn once when tab is visible');assert.equal(queue.size,0)
  assert.equal(forgeReceipts.length,1);assert.equal(canvas.stale,0)
  console.log('Forge: same-modal parked page woke one RAF; live pan completed once, blocked resize and settled repaint obey rotation/visibility.')
  api.forge(null);delete story.dataset.forgePan;story.close();active()
  story.dataset.shot='post'
}
api.view('title');titlePrefs();settle()
changed(story,'data-shot');loneSettings() // changing a closed story's contents must not wake anything
if(!baseline)now+=8000
notedResume(()=>story.showModal());firstStep(14,'post time must not jump across a long Settings idle')
drawsPost();rotate(true);rotationPausesPost();rotate(false);drawsPost()
story.close();flush();settle();loneSettings()
// If the post and rotation arrive in the same task, coalesce into one resume;
// no cinematic frame is permitted until the rotation dialog is gone.
story.showModal();rotate(true)
rotationPausesPost();rotate(false);drawsPost()
story.close();flush();settle();loneSettings();closePrefs();active()
if(!baseline){
  // The browser reports a new window size, runs the frame, then calls the canvas observer. One draw must do.
  const resized=()=>{reshape();el('window').events.resize()}
  canvas.stale=0;pre=draws.length
  for(let i=1;i<6;i++){resized();step();api.resize();assert.equal(draws.length-pre,i,'draw a new window size once')}
  assert.equal(canvas.stale,0,'fit the canvas before drawing a new window size')
  pre=draws.length;api.resize();assert.equal(draws.length,pre,'an unchanged canvas keeps its picture')
  rotate(true);settle();resized();api.resize();resized();rotate(false);step();api.resize()
  assert.equal(draws.length-pre,1,'turning the phone back draws once');assert.equal(canvas.stale,0)
  // A parked loop draws nothing itself: there the observer must.
  titlePrefs();settle();pre=draws.length;resized();api.resize();assert.equal(draws.length-pre,1)
  loneSettings();closePrefs();active()
  // With content-visibility:hidden Chromium kept producing frames for the settled
  // loader, even with its glow and progress bar gone.
  const css=readFileSync(new URL('./dist/screen.css',import.meta.url),'utf8')
  assert.match(css,/^body>#loading\.settled\{display:none\}$/m,'the settled loader must leave the frame loop alone')
  // The body has :has() rules, so what follows any :has() is looked up over the whole page after
  // every change. Ending in a bare "*" or button there restyled 1,000 elements per card added.
  const bare=[]
  for(const file of readdirSync(new URL('./dist/',import.meta.url)).filter(f=>f.endsWith('.css'))){
    const rules=readFileSync(new URL('./dist/'+file,import.meta.url),'utf8').replace(/\/\*[^]*?\*\//g,'')
    for(const [,list] of rules.matchAll(/([^{}]+)\{/g)){
      let flat=list.trim()
      while(/\([^()]*\)/.test(flat))flat=flat.replace(/\([^()]*\)/g,'')
      for(const selector of flat.split(',')){
        const parts=selector.trim().split(/\s*[\s>+~]\s*/),last=parts.pop()
        if(parts.join(' ').includes(':has')&&/^(\*|button|img|div)?(:(?!is|where)[\w-]+)*$/.test(last))bare.push(file+': '+list.trim())
      }
    }
  }
  assert.deepEqual(bare,[],'after :has(), end the selector in an id or a class')
}
console.log((baseline?'baseline':'candidate')+': one already-queued no-draw callback drained; 180 steady idle ticks -> '+idle(180)+' game callbacks, 0 frame draws; previews, resize, nested music, walk and battle menus, rotation, visibility, rapid reopen, save handoff, view changes, votive pan and post-#123 barracks animation/rotation passed.')
