// Presentation-only regression for mirror-sync, mirror-repeat and simultaneous
// two-target hits. Use the actual score, mirror rigs, and DOM presenter; combat
// event payloads are inputs, never produced or rerolled by these components.
import assert from 'node:assert/strict'
import * as T from './dist/vendor/three.js'
import {readFileSync} from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {headNumbers} from './dist/head-numbers.js'
import {mirrorParty} from './dist/mirror-actors.js'
loadTestRules(f=>readFileSync(new URL('./dist/'+f,import.meta.url),'utf8'))
const {cues}=await import('./dist/duel.js')
const ids=Array.from({length:5},(_,i)=>'shadow-'+(i+1)),targets=['A','B']
const hero={root:new T.Group(),combat(){}},joint=new T.Bone();joint.name='hand';hero.root.add(joint)
const scene=new T.Scene(),blade={family:'katana',equip(){}},party=mirrorParty(scene,hero,blade)
for(let n=0;n<=5;n++){
  const sources=ids.slice(0,n),events=[{type:'card-start',id:'katana_combo',source:'player',targets},...(n?[{type:'mirror-sync',clones:sources}]:[])]
  for(let hit=1;hit<=2;hit++)for(const target of targets){
    const base={type:'damage',source:'player',target,hit,hp:11,final:11,critical:hit===1,shield:hit===2?3:0}
    events.push(base,...sources.map(shadow=>({...base,shadow,hp:9,final:9,critical:false})))
  }
  const raw=JSON.stringify(events),action={type:'play'},c=cues(events,action,false).find(c=>c.kind==='strike')
  const shown=c.impacts||c.hits
  assert.equal(JSON.stringify(events),raw)
  assert.equal(shown.length,4*(1+n))
  for(let k=1;k<=2;k++)for(const target of targets){
    const row=shown.filter(h=>h.hit===k&&h.target===target)
    assert.equal(new Set(row.map(h=>h.at)).size,n+1)
    assert.deepEqual(row.map(h=>h.shadow||'body'),['body',...sources])
    for(const h of row){
      const input=events.find(e=>e.type==='damage'&&e.hit===k&&e.target===target&&e.shadow===h.shadow)
      for(const field of ['critical','shield','hp','final'])assert.equal(h[field],input[field])
      const other=shown.find(e=>e.hit===k&&e.shadow===h.shadow&&e.target!==target)
      assert.equal(other.at,h.at,'same-source simultaneous contacts on distinct targets remain simultaneous')
      assert(h.at<c.span)
    }
  }
  if(!n)continue
  party.set(sources)
  const mark=new T.Vector3(),pose={}
  const frames=[0,.02,.06,.12,...Array.from({length:40},(_,i)=>(i+7)/50)]
  for(const t of frames){joint.position.x=t;party.draw(t,t,c,0,false,false,pose,mark)}
  const last=frames.at(-1)
  const coords=sources.map(id=>scene.getObjectByName(id).getObjectByName('hand').position.x)
  assert.equal(new Set([last,...coords]).size,n+1,'distinct real hand transforms')
  for(let i=0;i<n;i++)assert(Math.abs(coords[i]-(last-c.shadowPhases[i]))<1e-5,'sampled hand trusts the contact clock')
  party.clear()
}
// Older saved mirror-repeat traces follow the same separate-source contract.
const repeated=[{type:'card-start',id:'katana_combo',source:'player',targets:['A']},
 ...ids.map(clone=>({type:'mirror-repeat',card:'katana_combo',clone,name:'练习',form:0})),
 ...ids.map(shadow=>({type:'damage',source:'player',target:'A',hit:1,shadow,final:8,hp:8}))]
const echo=cues(repeated,{type:'play'},false).find(c=>c.kind==='strike')
assert.equal(echo.impacts.length,5);assert.equal(new Set(echo.impacts.map(h=>h.at)).size,5)

class Element{
  constructor(){this.style={setProperty(k,v){this[k]=v}};this.classList={add(){}};this.dataset={};this.children=[]}
  append(n){n.parent=this;this.children.push(n)}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}}
  get isConnected(){return this.root||this.parent?.isConnected||false}
  get childElementCount(){return this.children.length}
}
const prev=globalThis.document
globalThis.document={createElement:()=>new Element()}
try{
 const root=new Element();root.root=true
 const camera=new T.PerspectiveCamera(40,16/9,.01,300);camera.position.set(0,2,5);camera.lookAt(0,1,0);camera.updateMatrixWorld(true)
 const actors={A:new T.Vector3(-1,1,0),B:new T.Vector3(1,2,-.4)}
 const head=(id,v)=>actors[id]&&v.copy(actors[id])
 const float=headNumbers(()=>root,camera,new T.Vector3())
 const labels=[]
 for(const target of ['A','B'])for(let i=0;i<6;i++){const e=new Element();float.add(e,target,head,1);labels.push(e)}
 float.frame(head,1)
 assert.equal(root.children.length,2);assert.equal(new Set(labels.slice(0,6).map(e=>e.dataset.slot)).size,6)
 assert.equal(new Set(labels.slice(0,6).map(e=>e.style['--hit-col']+','+e.style['--hit-row'])).size,6,'every simultaneous label occupies a separate visible cell')
 assert(labels.every(e=>+e.style.opacity===1),'all simultaneous impacts visible now, none queued')
 const a=root.children[0],b=root.children[1],first=a.style.left;assert.notEqual(a.style.left,b.style.left)
 camera.position.x+=.3;camera.updateMatrixWorld(true);float.frame(head,1.02);assert.notEqual(a.style.left,first,'tracks camera even after birth')
 float.frame(head,3);assert(!root.childElementCount)
}finally{globalThis.document=prev}
console.log('PASS #662: 0–5 individual contact clocks, actual per-source hand phase, crit/shield amounts, two-target same-frame lanes/camera, repeat and expiry.')
