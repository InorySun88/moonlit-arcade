// node check-archive-columns.mjs (no dependencies or WebGL required)
import assert from 'node:assert/strict'
import {archiveColumns} from './dist/archive.js'
import {cellarFloor} from './dist/cellar-floor.js'
import {sites} from './dist/archive-plan.js'
import {regions} from './dist/regions.js'

const build=()=>cellarFloor({...regions[3],floors:[]}),a=build()
function group(tiles){
  const m=new Map()
  for(const t of tiles.values()){
    const k=t.j*256+t.i
    if(!m.has(k))m.set(k,[])
    m.get(k).push(t)
  }
  return m
}
function check(layout,borrow){
  const actual=archiveColumns(layout),want=group(layout.tiles)
  if(layout.archiveGrid)assert.equal(actual===layout.archiveGrid.columns,borrow)
  assert.deepEqual([...actual.keys()],[...want.keys()])
  for(const [k,col] of want){
    assert.equal(actual.get(k).length,col.length)
    for(let i=0;i<col.length;i++)assert.equal(actual.get(k)[i],col[i])
  }
}
check(a,true)
const t=a.tiles.get(0),buckets=a.archiveGrid.columns,multi=[...buckets.values()].find(b=>b.length>1)
assert(multi);assert([...a.tiles.values()].some(t=>t.step));assert(new Set(multi.map(t=>t.h)).size>1)
// Gate and height edits change the same live tile objects; they don't change the grouping.
const gate=a.survey.devices[0];gate.open=!gate.open
const h=t.h;t.h+=1;check(a,true);t.h=h;gate.open=!gate.open
// Standalone/edited inputs retain the old meaning, including repeated references,
// column order, vertical order and equal-count replacements on the very same Map.
const edited=[...a.tiles.values()],ids=multi.slice(0,2).map(t=>edited.indexOf(t))
for(const n of ['replace','repeat','layers','columns','remove']){
  const tmp=new Map(a.tiles),[i,j]=ids
  if(n==='replace')tmp.set(i,{...tmp.get(i)})
  if(n==='repeat')tmp.set(j,tmp.get(i))
  if(n==='layers'){tmp.set(i,a.tiles.get(j));tmp.set(j,a.tiles.get(i))}
  if(n==='columns'){const t=tmp.get(0);tmp.delete(0);tmp.set(0,t)}
  if(n==='remove')tmp.delete(i)
  check({tiles:tmp,archiveGrid:a.archiveGrid},false)
}
// Matching prefixes alone isn't enough: reject unused slots and trailing keys,
// including an empty bucket which wouldn't affect the total number of layers.
const k=t.j*256+t.i,col=buckets.get(k),extra={...t,h:t.h+.3,id:t.id+10000}
col.push(extra)
try{check(a,false)}finally{col.pop()}
for(const surplus of [[],[extra]]){
  const key=-123456789
  assert(!buckets.has(key));buckets.set(key,surplus)
  try{check(a,false)}finally{buckets.delete(key)}
}
check(a,true)
a.tiles.set(0,{...t});check(a,false);a.tiles.set(0,t)
const x=t.i;t.i+=1000;check(a,false);t.i=x;check(a,true)
check({tiles:a.tiles},false)
check({tiles:a.tiles,archiveGrid:{...a.archiveGrid,span:1e7}},false)
// Authoring a new footprint rebuilds both navigation and shell input. Old and
// new maps never share a cache or pin a previously painted district.
const fp=sites[t.id].footprint,maxI=Math.max(...edited.map(x=>x.i))+2
fp.push([maxI,t.j,maxI,t.j])
try{
  const b=build();assert.equal(b.tiles.size,a.tiles.size+1)
  assert.notEqual(a.archiveGrid.columns,b.archiveGrid.columns);check(b,true);check(a,true)
}finally{fp.pop()}
assert.equal(cellarFloor({...regions[2],floors:[]}).archiveGrid,undefined)
console.log('Archive columns: ordered identity, stacked floors, edits, fallback and regenerated plans OK.')
