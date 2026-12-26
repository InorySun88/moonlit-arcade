import * as T from './vendor/three.js'
import {modelLevel} from './character-model.js'

// The sculpted surfaces of an enemy only depend on who it is and on how fine they have to be.
// Keep the last few, so that the same enemy never has to be sculpted twice in a row, and let
// a worker sculpt the next ones while the player is still walking.
const casts=new Map(),asked=new Map()
// Buffers of bodies that nobody is wearing, in bytes. Those on stage do not count.
// The heaviest body takes 25 MB, so any two opponents fit.
const spare=50e6
export const castKey=(id,level=modelLevel())=>id+':'+level
const parts=({surfaces,shells})=>[...surfaces.filter(Boolean),...shells.map(s=>s.geometry)]
function weigh(cast){
  const buffers=new Set()
  for(const g of parts(cast))for(const a of [g.index,...Object.values(g.attributes)])if(a)buffers.add(a.array.buffer)
  return [...buffers].reduce((n,b)=>n+b.byteLength,0)
}
function trim(){
  let idle=0
  for(const [key,c] of [...casts].reverse())if(!c.worn&&(idle+=c.bytes)>spare)casts.delete(key)
}
// `worn` counts the bodies on a cast, `drawn` those that are not hidden behind a loaded model.
// The graphics card lets go when the last drawn one leaves. The arrays stay for the next time.
const unload=c=>{for(const g of parts(c.cast))g.dispose()}
export function cover(key){
  const c=casts.get(key)
  if(c&&--c.drawn===0)unload(c)
}
export function uncover(key){
  const c=casts.get(key)
  if(c)c.drawn++
}
export function borrow(key){
  const c=casts.get(key)
  if(!c)return null
  c.worn++;c.drawn++
  casts.delete(key);casts.set(key,c)
  return c.cast
}
export function store(key,cast,worn=1){
  casts.set(key,{cast,worn,drawn:worn,bytes:weigh(cast)})
  trim()
}
export function giveBack(key,covered=false){
  const c=casts.get(key)
  if(!c)return
  if(!covered)cover(key)
  if(--c.worn===0)trim()
}
// Enemies the worker could not sculpt. Asking again would fail again, so the page does those.
const failed=new Set()
let worker=null,broken=false,rest
function stop(){
  worker?.terminate();worker=null;asked.clear()
}
function geometry(data){
  if(!data)return null
  const g=new T.BufferGeometry()
  for(const [name,array,size,normalized] of data.attributes)g.setAttribute(name,new T.BufferAttribute(array,size,normalized))
  if(data.index)g.setIndex(new T.BufferAttribute(data.index,1))
  if(data.sphere)g.boundingSphere=new T.Sphere(new T.Vector3(...data.sphere),data.sphere[3])
  return g
}
function sculptor(){
  if(worker||broken||typeof Worker==='undefined')return worker
  try{worker=new Worker(new URL('./foe-worker.js',import.meta.url),{type:'module'})}
  catch{broken=true;return null}
  worker.onmessage=({data:{key,cast}})=>{
    asked.delete(key)
    if(!cast)failed.add(key)
    if(cast&&!casts.has(key))store(key,{surfaces:cast.surfaces.map(geometry),
      shells:cast.shells.map(({geometry:g,spans,members})=>({geometry:geometry(g),members,
        spans:spans.map(([j,s])=>[j,new T.Sphere(new T.Vector3(...s),s[3])])}))},0)
    // Its copy of the library is only worth keeping while enemies are about.
    clearTimeout(rest)
    if(!asked.size)rest=setTimeout(stop,30e3)
  }
  // Without a worker everything is still sculpted at the moment it is needed.
  worker.onerror=worker.onmessageerror=()=>{broken=true;stop()}
  return worker
}
export function prepare(ids){
  const level=modelLevel()
  for(const id of ids){
    const key=castKey(id,level)
    if(casts.has(key)||asked.has(key)||failed.has(key)||!sculptor())continue
    asked.set(key,true);clearTimeout(rest)
    worker.postMessage({id,level,key})
  }
}
// True once waiting any longer would not help.
export const settled=id=>!asked.has(castKey(id))
export const stock=()=>[...casts].map(([key,{worn,drawn,bytes}])=>({key,worn,drawn,bytes}))
