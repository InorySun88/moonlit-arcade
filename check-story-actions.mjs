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
