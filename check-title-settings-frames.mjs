// Exercise the real boot-local scheduler and Settings handlers without a GPU or wall clock.
// Current head: node check-title-settings-frames.mjs
// Optional pre-change comparison: node check-title-settings-frames.mjs --baseline path/to/dist/game.js
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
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
const queue=new Map(),observers=new Set(),dirty=new Set(),draws=[],altars=[],resizes=[],distances=[]
const dialogs='preferences musicBox phoneRotation titleSave chart liftMenu awakening satchel sparring mirrorChoice'.split(' ')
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
  const prefs=$('preferences'),phoneRotation=$('phoneRotation'),story=$('awakening'),titleSave=$('titleSave'),
    musicBox=$('musicBox'),chart=$('chart'),liftMenu=$('liftMenu'),distance=$('cameraDistance'),
    quality=$('quality'),reflection=$('reflection'),motion=$('motion'),reduced=false,key={shadow:{}}
  ${restoreReflection}
  ${restoreMotion}
  let view='title',ride=null,altarTurn=null,freeFov=52
  ${line('const atPost=')}
  ${line('let last=performance.now()')}
  ${section('  const covered=','  let tour=')}
  ${section('  function animate(now){','  function controls(){')}
  ${section("    phoneRotation.addEventListener('rotationchange'",'    if(phone)bindTitleSave')}
  ${section("    $('configBtn').onclick", "    $('atlas').onclick")}
  ${section("    for(const input of prefs.querySelectorAll('input,select'))",'    const paceTapAllowed=')}
  ${line("document.addEventListener('visibilitychange'")}
  ${section("  $('resume').onclick=", '  if(window.ResizeObserver)')}
  ${section('  bindInput()\n','\n}').split('\n').slice(1).join('\n')}
  return {open,resize,view:v=>{view=v;changed(body,'data-view')},turn:v=>altarTurn=v}
})()`,{
  $:el,body,document,changed,storage,MutationObserver:Observer,performance:{now:()=>{reads++;return now}},
  requestAnimationFrame(fn){const k=seq++;queue.set(k,fn);assert.equal(queue.size,1,'one pending game frame');return k},
  draw:(dt,elapsed=dt)=>draws.push([dt,elapsed]),
  lookAtAltar:()=>altars.push(now),pipeline3d:{resize:v=>resizes.push(v)},setDistance:v=>distances.push(v),
  regionLoading:{active:false,close(){}},music:{refresh(){},hidden(){}},audio:{pause(){}},
  release(){},persist(){},caption(){},txt:en=>en
})
function step(ms=16){flush();now+=ms;for(const [k,fn] of [...queue]){queue.delete(k);calls++;fn(now)}}
function windowOf(n,expectedCalls,expectedDraws,label){
  const before=[calls,draws.length];for(let i=0;i<n;i++)step()
  assert.deepEqual([calls-before[0],draws.length-before[1]],[expectedCalls,expectedDraws],label)
}
const idle=n=>baseline?n:0
function settle(){windowOf(1,1,0,'at most the already-queued no-draw game callback')}
function titlePrefs(){el('configBtn').onclick();flush();assert.ok(prefs.open)}
function closePrefs(){el('resume').onclick();flush();assert.ok(!prefs.open)}
function loneSettings(n=7){windowOf(n,idle(n),0,'sole title Settings')}
function active(n=3,label='uncovered scene animates'){windowOf(n,n,n,label)}
function paused(n=4,label='other modal retains its old callback policy'){windowOf(n,n,0,label)}
function notedResume(close,baselineReads=0){
  const r=reads;close();flush()
  assert.equal(reads-r,baseline?baselineReads:1,'one scheduler clock reset')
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
api.resize();assert.equal(draws.length-pre,7);assert.deepEqual(resizes,[1,undefined]);assert.deepEqual(distances,[1])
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
// The rotation gate emits its own clock reset and can preserve the underlying Settings dialog.
const r=reads;gate.showModal();gate.events.rotationchange();flush();assert.equal(reads-r,1);paused()
pre=draws.length;api.resize();assert.equal(draws.length,pre);gate.close();gate.events.rotationchange();flush();settle();loneSettings()
document.hidden=true;el('document').events.visibilitychange();loneSettings()
document.hidden=false;el('document').events.visibilitychange();loneSettings()
if(!baseline)now+=8000
notedResume(closePrefs);step(12);assert.deepEqual(draws.at(-1),[.012,.012]);active()
// Native close/reopen can happen before either a queued close event or the next frame.
titlePrefs();settle();prefs.close();el('configBtn').onclick();flush();loneSettings()
notedResume(()=>{prefs.close();prefs.close()});step(11);assert.deepEqual(draws.at(-1),[.011,.011])
assert.equal([...observers].filter(o=>o.targets.size).length,0,'no observer beyond title Settings')
// Same task handoff to phone save management, and leaving title before a delayed close.
titlePrefs();settle();notedResume(()=>{prefs.close();el('titleSave').showModal()});paused()
el('titleSave').close();active();titlePrefs();settle();notedResume(()=>api.view('free'));paused();closePrefs();active()
for(const view of ['free','walk']){api.view(view);titlePrefs();paused();closePrefs();active()}
api.view('title');api.open(musicBox);paused();musicBox.close();active()
el('chart').showModal();paused();el('chart').close();active()
titlePrefs();settle();story.dataset.shot='votive';api.turn(1);notedResume(()=>story.showModal())
pre=altars.length;paused();assert.equal(altars.length-pre,4,'votive camera pan still ticks behind its own dialog')
story.close();flush();settle();loneSettings();closePrefs();active()
// Test the actual post-#123 barracks override in its normal walk view, then
// force the transition while title Settings is parked to exercise the wake path.
function rotate(upright){
  if(upright)gate.showModal();else gate.close()
  gate.events.rotationchange();flush()
}
function drawsPost(){active(4,'barracks post continues drawing behind its story dialog')}
function rotationPausesPost(){
  paused(4,'phone rotation suspends the barracks shot but keeps the loop')
  const before=draws.length;api.resize();assert.equal(draws.length,before,'no post redraw on blocked resize')
}
api.view('walk')
story.dataset.shot='post';story.showModal();drawsPost()
rotate(true);rotationPausesPost();rotate(false);drawsPost()
document.hidden=true;el('document').events.visibilitychange();paused(4,'document visibility also stops the post draw')
document.hidden=false;el('document').events.visibilitychange();drawsPost()
story.close();active()
api.view('title');titlePrefs();settle()
changed(story,'data-shot');loneSettings() // changing a closed story's contents must not wake anything
if(!baseline)now+=8000
notedResume(()=>story.showModal());step(14)
assert.deepEqual(draws.at(-1),[.014,.014],'post time must not jump across a long Settings idle')
drawsPost();rotate(true);rotationPausesPost();rotate(false);drawsPost()
story.close();flush();settle();loneSettings()
// If the post and rotation arrive in the same task, coalesce into one resume;
// no cinematic frame is permitted until the rotation dialog is gone.
notedResume(()=>{story.showModal();rotate(true)},1)
rotationPausesPost();rotate(false);drawsPost()
story.close();flush();settle();loneSettings();closePrefs();active()
console.log((baseline?'baseline':'candidate')+': one already-queued no-draw callback drained; 180 steady idle ticks -> '+idle(180)+' game callbacks, 0 frame draws; previews, resize, nested music, rotation, visibility, rapid reopen, save handoff, view changes, votive pan and post-#123 barracks animation/rotation passed.')
