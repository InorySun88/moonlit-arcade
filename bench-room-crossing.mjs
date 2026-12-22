// node bench-room-crossing.mjs BASE_REF [pairs=2]. CPU per adjacent-cell crossing,
// not a rendered frame. Uses the shipped walk, journey, field readbacks and v6 save.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url)),self=fileURLToPath(import.meta.url)
const read=name=>fs.readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
const mid=a=>a.toSorted((a,b)=>a-b)[a.length>>1]
const [ref,pairs='2',variant]=process.argv.slice(2)
assert(ref&&!ref.startsWith('-')&&Number.isSafeInteger(+pairs)&&+pairs>0,'Pass BASE_REF [positive pair count]')
if(!variant){
  const results={base:[],head:[]}
  for(let i=0;i<+pairs;i++)for(const v of i%2?['head','base']:['base','head']){
    const res=JSON.parse(execFileSync(process.execPath,[self,ref,pairs,v],{cwd:root,encoding:'utf8'}))
    if(results.base.length)assert.deepEqual(res.trace,results.base[0].trace,'movement, doors, edited grids, or v6 save/reload changed')
    results[v].push(res)
  }
  for(const [i,[label]] of results.base[0].times.entries()){
    const get=(v,k)=>mid(results[v].map(r=>r.times[i][k])).toFixed(1)
    console.log(label,'bare walk+enter',get('base',1),'->',get('head',1),'us;',
      'walk+field queries',get('base',2),'->',get('head',2),'us')
  }
  console.log('identical v6 envelope, loaded state, paths and edited grids:',results.base[0].trace)
}else{
  assert(['base','head'].includes(variant))
  Date.now=()=>1760000000000 // deterministic checkpoint clock; explicitly flush the coalesced save below
  for(const [,src] of read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g)){
    const s=variant==='base'&&src==='rules/room-exploration.js'?
      execFileSync('git',['show','--end-of-options',ref+':dist/'+src],{cwd:root,encoding:'utf8'}):read(src)
    vm.runInThisContext(s,{filename:src})
  }
  const {createJourney,G,slot}=await import('./dist/rpg.js'),{buildMap}=await import('./dist/area.js')
  const world=JSON.parse(read('rules/world-map.json')),area=JSON.parse(read('area.json')),trace=createHash('sha256')
  const track=o=>trace.update(JSON.stringify(o)+'\n')
  // Edits may mutate the original array or cells in place. No identity cache.
  const x=G.exploration,room={id:4,type:'通道',width:3,height:2,endCell:9,
    cells:[{id:2,x:0,y:0},{id:5,x:1,y:0},{id:9,x:1,y:1}]}
  const p={position:5,columns:3,rows:2,total:3}
  const checkEdit=()=>{
    x.syncGeometry(p,room)
    const grid=x.layout(room)
    assert.equal(p.geometrySignature,grid.shaped?JSON.stringify([grid.cells,grid.endCell,grid.spawnCell]):grid.columns+':'+grid.rows)
    assert.deepEqual(p.cells,grid.cells);assert.deepEqual(p.cellOrder,grid.cellOrder)
    if(room.cells){assert.notEqual(p.cells,room.cells);assert.notEqual(p.cells[0],room.cells[0])}
    track(p)
  }
  checkEdit();room.cells[1].x=2;checkEdit();room.cells.reverse();checkEdit()
  room.cells.splice(1,1);checkEdit();assert.notEqual(p.position,5) // nearest surviving cell
  room.endCell=2;checkEdit();delete room.endCell;checkEdit()
  room.type='入口';checkEdit();delete room.cells;room.terrain={};checkEdit()
  room.type='通道';delete room.terrain;checkEdit();room.width++;checkEdit()

  const mem={getItem(k){return this[k]},setItem(k,v){this[k]=v}}
  const make=()=>createJourney(world,buildMap(area),mem,221),j=make(),pos=t=>({x:t.x,y:t.h,z:t.z})
  j.begin();const gate=j.map.curtain.gate
  assert(j.enter(pos(gate.trigger),0).ok&&j.interact().ok)
  assert(j.travel(1,pos(j.area(1).ports[0].cell),0).ok);track([j.state.zone,j.state.node,j.place])
  const times=[]
  for(const [id,n] of [[3,17],[3,68],[4,38],[5,107],[6,99],[7,104],[12,99]]){
    const a=j.area(id),zone=a.zones.get(n),r=j.room(n,id)
    const quiet=t=>!t.step&&t.cell!==r.endCell&&!r.events.some(e=>e.cell===t.cell)
    let path
    for(const t of zone.cells){
      if(!quiet(t))continue
      for(const {to:b,gate} of t.links){
        if(gate||b.id!==n||!quiet(b)||Math.abs(t.h-b.h)>.01)continue
        const dx=Math.sign(b.x-t.x),dz=Math.sign(b.z-t.z),x=(t.x+b.x)/2,z=(t.z+b.z)/2
        if(!a.clear(x,z,.29,0,t.h)||a.at(x-dx*.032,z-dz*.032,t.h)!==t||a.at(x+dx*.032,z+dz*.032,t.h)!==b)continue
        path={t,b,dx,dz,p:{x:x-dx*.032,y:t.h,z:z-dz*.032}};break
      }
      if(path)break
    }
    assert(path,id+'/'+n+' adjacent pair missing')
    const {p,t,b,dx,dz}=path
    assert(j.travel(id,p,.21).ok)
    function frame(sign,field){
      a.walk(p,sign*.064*dx,sign*.064*dz,.29,j.guardBoundary)
      assert(j.enter(p,.21)?.ok);assert.equal(a.at(p.x,p.z,p.y),sign>0?b:t)
      if(!field)return j.state.node
      // play.fieldUI: prompt/record/passage. fieldEvents.update: two prompt reads
      // on a new tile and a new journey revision. No DOM/render time included.
      const tip=j.prompt(),cell=j.record().position,gate=j.passage()
      assert.equal(j.prompt(),tip);assert.equal(j.prompt(),tip)
      return cell+(gate?10000:0)
    }
    const run=withField=>{
      for(let i=0;i<8;i++)frame(i%2?-1:1,withField)
      const samples=[];let sum=0
      for(let i=0;i<7;i++){const start=performance.now()
        for(let k=0;k<64;k++)sum+=frame(k%2?-1:1,withField)
        samples.push((performance.now()-start)*1000/64)
      }
      track(sum);return mid(samples)
    }
    times.push([id+'/'+n+' ('+r.cells.length+' cells)',run(false),run(true)])
    j.save(p,.21) // same explicit flush as a walking pagehide
    track([p,j.state.zone,j.state.node,j.record().position,mem[slot]])
  }
  const saved=JSON.parse(mem[slot]),resumed=make()
  assert.equal(slot,'eclipse.moonlit.rpg.v6');assert(resumed.saved&&!resumed.incompatible&&!resumed.awakening)
  assert.deepEqual(resumed.place,saved.place);assert.equal(resumed.state.node,saved.state.node)
  assert.equal(resumed.area(resumed.state.zone).at(saved.place.x,saved.place.z,saved.place.y).cell,resumed.record().position)
  track([j.state,resumed.state,resumed.place]);console.log(JSON.stringify({times,trace:trace.digest('hex')}))
}
