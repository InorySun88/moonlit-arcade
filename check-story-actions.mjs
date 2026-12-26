// Runs inside the required story regression. Drivers intentionally control their
// own end signal: intermediate, missing and expired clips must never pay/replay story.
import assert from 'node:assert/strict'
import {storyActions} from './dist/story-actions.js'
const timers=new Map(),calls=[],drivers=[]
let returned=0,id=0
const flow=storyActions((step,done,signal)=>{
  calls.push(step)
  if(step==='missing')return false
  drivers.push(done);signal.addEventListener('abort',()=>calls.push('release:'+step))
},{enter:()=>calls.push('hide'),exit:()=>calls.push('show'),delay:cb=>{timers.set(++id,cb);return id},clear:key=>timers.delete(key)})
const resume=()=>returned++
flow.play(['one','missing','two'],resume)
assert.deepEqual(calls,['hide','one']);assert.equal(flow.play(['duplicate'],resume),false)
drivers[0]();drivers[0]();assert.deepEqual(calls,['hide','one','release:one','missing','two'])
assert.equal(returned,0);drivers[1]();assert.equal(returned,1);assert.equal(timers.size,0)
flow.play(['hang','three'],resume);[...timers.values()][0]();assert.equal(calls.at(-1),'three')
assert(flow.skip());drivers.at(-1)();assert.equal(returned,2)
flow.play(['old'],resume);const late=drivers.at(-1);flow.cancel()
flow.play(['new'],resume);late();assert(flow.active);drivers.at(-1)();assert.equal(returned,3)
assert(!flow.active);assert.equal(timers.size,0)

// Frames may keep arriving while the mixer is paused or a clip loops without
// delivering its end event. Repeated/invalid positions do not renew the lease.
{
  let clock=0,id=0,advance,release=0,shown=0
  const jobs=new Map()
  function tick(){
    clock++
    for(const [key,timer] of [...jobs])if(timer.due<=clock){
      jobs.delete(key);timer.fn()
    }
  }
  const stalled=storyActions((_cue,_end,signal,progress)=>{
    advance=progress;signal.addEventListener('abort',()=>release++)
  },{delay:(fn,ms)=>{jobs.set(++id,{fn,due:clock+ms});return id},clear:key=>jobs.delete(key),timeout:5})
  stalled.play(['mixer'],()=>shown++)
  for(const playhead of [0,.1,.4,.4,.4,.36,NaN,0]){advance(playhead);tick()}
  assert(!stalled.active);assert.equal(shown,1,'continuing renders with a stalled clip must safely restore the portrait')
  stalled.play(['silent'],()=>shown++);for(let i=0;i<5;i++)tick()
  assert(!stalled.active);assert.equal(shown,2,'a silent actor cannot strand the dialogue')
  stalled.play(['healthy-but-slow'],()=>shown++)
  for(let i=1;i<20;i++){advance(i/10);tick()}
  assert(stalled.active,'a genuinely advancing slow actor must not be cut short')
  assert(stalled.skip());advance(100);tick();assert.equal(release,3);assert.equal(shown,3);assert.equal(jobs.size,0)
}
