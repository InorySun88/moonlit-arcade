// Optional isolated loader contract (Node 22.15+). Run directly, and again
// with --after-avenue for the normal Avenue -> Lower Keep door.
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
const dist=new URL('./dist/',import.meta.url).href,seen=new Set()
registerHooks({load(url,context,next){
  if(url.startsWith(dist))seen.add(url.slice(dist.length))
  return next(url,context)
}})
const {readPainter,districtPainter}=await import('./dist/district-painters.js')
if(process.argv.includes('--after-avenue'))await readPainter(1)
const cold=readPainter(10)
assert(cold&&cold===readPainter(10),'coalesce concurrent Keep reads')
await cold
assert.equal(readPainter(10),null)
for(const fn of ['heart','shell','finish'])assert.equal(typeof districtPainter(10)[fn],'function')
const shared=['chapel-furnish.js','chapel-porch.js','chapel-rooms.js','avenue-skyline.js']
for(const name of shared)assert(seen.has(name),'missing shared Keep scenery: '+name)
const privateChapel=['chapel.js','chapel-craft.js','chapel-nave.js','chapel-wings.js']
for(const name of privateChapel)assert(!seen.has(name),'Keep loaded a Chapel-only module: '+name)
await readPainter(2)
for(const name of privateChapel)assert(seen.has(name),'missing Chapel scenery: '+name)
assert.equal(readPainter(1),null)
assert.equal(readPainter(2),null)
assert.equal(districtPainter(2).skyline,districtPainter(1).skyline)
assert.equal(districtPainter(10).finish,(await import('./dist/chapel.js')).finishSurvey)
console.log('First Lower Keep read retained shared scenery and deferred Chapel-only modules.')
