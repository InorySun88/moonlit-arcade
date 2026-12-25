// 外墙主线的指引：每间房都有中英文，写的方向就是实际出口；绯月倒下后仍指向进城的路。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {knowsJuzo,wallDirections,wallGuide} from './dist/outer-wall-plan.js'
import {loadTestRules} from './load-test-rules.mjs'

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js')
const map=buildMap(JSON.parse(read('area.json'))),w=map.curtain,zone=id=>map.zones.get(id)
const zh=(_,line)=>line,en=line=>line,none=()=>{}

const compass={E:[/东/,/\beast/i],W:[/西/,/\bwest/i],S:[/南/,/\bsouth/i],N:[/北/,/\bnorth/i]}
const heading=(a,b)=>Math.abs(b.x-a.x)>Math.abs(b.z-a.z)?b.x>a.x?'E':'W':b.z>a.z?'S':'N'
// These older signs name the next landmark past the door, not the door itself.
const landmark=new Set([3,12,38,638,648])
const walked=new Set()
function follow(from,to,talked){
  const way=wallDirections(map,to)
  for(let at=from;at!==to;at=way.get(at).to){
    const next=way.get(at).to;walked.add(at.id)
    if(next.id===at.id)continue
    for(const [i,txt] of [zh,en].entries()){
      const line=wallGuide(w,at.id,true,talked,txt,true),label=at.id+' '+at.zone.en+' → '+next.id+': '+line
      assert(line,label)
      if(i)assert.doesNotMatch(line,/[\u3000-\u9fff]/,label)
      if(!landmark.has(at.id))assert.match(line,compass[heading(at,next)][i],label)
    }
  }
}
follow(zone(0).cells[0],w.breach.trigger,false)
follow(w.breach.trigger,w.winch.trigger,false)
w.winch.open=true;follow(w.winch.trigger,w.outer.back,false)
follow(w.outer.back,w.breach.trigger,true)
w.breach.open=true;follow(w.breach.trigger,w.jump.from,true)
const roof=()=>follow(w.jump.to,w.clock.trigger,true)
roof()
// The forecourt shortcut does not shorten the climb. A felled tree does.
w.royal.open=w.outer.open=true;follow(w.breach.trigger,w.jump.from,true)
w.clock.open=w.tree.open=true;follow(w.breach.trigger,zone(43).cells[0],true);follow(w.clock.trigger,zone(43).cells[0],true)
for(const id of [763,86,795,88,843])assert(!wallGuide(w,id,true,true,zh,true),'no climb once the rift is bridged')
for(const g of w.devices)g.open=false

// Scarlet Moon falls: the real field panel and the real one-second ticker.
const panel={innerHTML:'',addEventListener:none,matches:()=>false,querySelector:()=>null}
const any=new Proxy(none,{get:(_,k)=>k===Symbol.toPrimitive?()=>'':k===Symbol.iterator?function*(){}:k==='matches'?()=>false:any,set:()=>true,apply:()=>any})
let clock=null
Object.assign(globalThis,{window:any,matchMedia:any,document:{body:any,documentElement:any,createElement:()=>any,addEventListener:none,
  getElementById:id=>id==='journey'?panel:any,querySelectorAll:()=>[],querySelector:q=>q==='#journey .respawn'?clock:null}})
const {createPlay}=await import('./dist/play.js'),T=await import('./dist/vendor/three.js')
const {solidKit}=await import('./dist/geometry.js'),{fieldEvents}=await import('./dist/field.js')
for(const mode of ['all-cards','challenge']){
  const saved=new Map(),storage={getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)}
  const j=createJourney(JSON.parse(read('rules/world-map.json')),map,storage,221,mode)
  j.begin();const s=j.state,throne=zone(43).bossTile,p={x:throne.x,y:throne.h,z:throne.z}
  j.enter(p,0);assert.equal(s.node,43);assert(j.interact().ok)
  for(let n=0;s.battle&&n<60;n++){
    s.hp=s.maxhp;for(const e of s.battle.enemies)e.hp=1
    j.dispatch({type:'auto'})
  }
  assert.equal(j.receipt?.outcome,'win');j.leave();j.enter(p,0)
  let translate=zh
  const play=createPlay({trip:j,duel:any,camera:any,roster:any,translate:(a,b)=>translate(a,b),viewFromRampart:none,release:none,hint:none})
  const line=()=>{play.fieldUI();return panel.innerHTML.match(/<div class="guide">(.*?)<\/div>/)[1].replace(/<[^>]+>/g,'')}
  assert.match(j.bossReason(),/^重生还需 \d+ 秒$/)
  assert.match(line(),/^北行进城　·　东侧通别殿　·　重生还需 1\d\d 秒$/)
  translate=en;assert.match(line(),/^North into the city\. A side hall lies east\. Rematch in 1\d\d s\.$/)
  const count={textContent:''};let gone=false;clock={querySelector:()=>count,remove(){gone=true;clock=null}}
  const actors=fieldEvents(new T.Scene(),j,solidKit(JSON.parse(read('sculta.json'))),{brocade:new T.Texture()})
  actors.update('walk',0,p,0);assert.match(String(count.textContent),/^1\d\d$/);assert(!gone)
  s.serverClockOffset=181e3;actors.update('walk',2,p,0)
  assert(gone,'the countdown leaves on its own');assert.equal(j.bossReason(),'')
  assert.equal(line(),'North into the city. A side hall lies east.')
}
console.log('Way signs:',walked.size,'rooms along the outer wall route have a line in both languages, and the fallen throne points into the city.')
