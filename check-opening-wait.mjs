import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {buildMap} from './dist/area.js'
import {loadTestRules} from './load-test-rules.mjs'

const read=file=>readFileSync(new URL('./dist/'+file,import.meta.url),'utf8')
loadTestRules(read)
const {createJourney}=await import('./dist/rpg.js'),{awakening}=await import('./dist/awakening.js')
const world=JSON.parse(read('rules/world-map.json')),layout=JSON.parse(read('area.json'))
// A new player may open the opening before the title's late sheets arrive. It must keep its page,
// give the world the download when the player wants to leave, and never leave before the wait ends.
{
  const pictures=['.chapel','.rescue','.carry','.yinling','.fujino'],fields=new Map()
  const get=k=>{
    if(!fields.has(k))fields.set(k,{dataset:{},textContent:'',style:{},children:[],complete:!pictures.includes(k),focus(){},setAttribute(){},
      removeAttribute(n){delete this[n]},replaceChildren(){},querySelector:s=>get(k+' '+s)})
    return fields.get(k)
  }
  const dialog={dataset:{},open:false,showModal(){this.open=true},close(){this.open=false},querySelector:get,querySelectorAll:()=>pictures.map(get)}
  const {document:page}=globalThis;globalThis.document={createElement:()=>({setAttribute(){}})}
  const j=createJourney(world,buildMap(layout),{getItem:()=>null,setItem(){},removeItem(){}},221,'all-cards');let sheets=true,guide=true,resume,taken=0
  const wait=on=>next=>on()&&(resume=next,true)
  const talk=awakening(dialog,{trip:j,txt:(en,zh)=>zh,release(){},effect(){},hint(){},resumeWalk(){taken++;j.begin({newGame:true,teach:true})},
    waitForArt:wait(()=>sheets),waitForGuide:wait(()=>guide)})
  try{
    talk(false,true);assert(dialog.open);assert.equal(get('.rescue').fetchPriority,'high');assert(!get('.fujino').src,'one picture on the first page')
    get('.advance').onclick();const line=get('.storyText p').textContent
    talk();assert.equal(get('.storyText p').textContent,line,'arriving sheets must not restart the opening')
    get('.skip').onclick();assert(dialog.open);assert.equal(taken,0);assert(!get('.rescue').src,'unfinished pictures yield to the world')
    get('.advance').onclick();assert(get('.rescue').src&&get('.chapel').src,'a cancelled wait asks for them again')
    for(let i=0;!resume.name.includes('advance');i++){assert(i<20);get('.advance').onclick()}
    assert.equal(taken,0,'the blade waits for the sheets');sheets=false;resume();assert.equal(taken,1);assert.equal(dialog.dataset.shot,'lesson')
    get('.skip').onclick();assert(dialog.open,'Fujino may still be on her way');guide=false;resume();assert(!dialog.open)
  }finally{globalThis.document=page}
  // The wait itself: until her model is in, or as long after the sheets as the player had been reading.
  const source=read('game.js')
  const from=source.indexOf('  let guideArrives=null'),to=source.indexOf('  function startWalk(){',from);assert(from>0&&to>from)
  // [read for, pictures busy for, model needs, wait after the sheets]
  for(const [read,busy,model,expected] of [[20,0,400,20],[20,20,400,0],[200,50,400,150],[200,50,60,60],[200,0,0,0],[200,0,1e9,200]]){
    let land,now=0;const timers=[],turn=()=>new Promise(setImmediate)
    const picture={get complete(){return now>busy}};let tick
    const clock=async t=>{while(now<t){now++;if(now%5===0)tick?.()};for(const x of timers.filter(x=>x.at<=t))x.go();await turn()}
    const later=(go,ms)=>timers.push({at:now+ms,go}),art=new Promise(r=>land=r)
    const [openEarly,waitForGuide]=new Function('art','performance','setTimeout','guideNPC','startWalk','conversation','regionLoading','story','setInterval','clearInterval',
      source.slice(from,to)+';return [openEarly,waitForGuide]')(art,{now:()=>now},later,{prepare:()=>new Promise(r=>later(r,model))},()=>{},()=>{},
      {wait:(p,go)=>p.then(go)},{querySelectorAll:()=>[picture]},f=>{tick=f},()=>{tick=null})
    let left=null;openEarly();await clock(read);assert(waitForGuide(()=>left=now))
    await clock(300);assert.equal(left,null);land();await turn();await turn()
    for(let t=300;left===null&&t<900;t+=5)await clock(t)
    assert(Math.abs(left-300-expected)<=5,'left '+(left-300)+' ms after the sheets, not '+expected)
  }
  // Lost sheets must reach the panel with its Reload button, not strand the player or leave without them.
  let lose,shown,left=false;const art=new Promise((_,bad)=>lose=bad)
  const [openEarly,waitForGuide]=new Function('art','performance','guideNPC','startWalk','conversation','regionLoading','story','clearInterval','setInterval',
    source.slice(from,to)+';return [openEarly,waitForGuide]')(art,{now:()=>0},{prepare(){assert.fail('no sheets, no model')}},()=>assert.fail('no sheets, no walk'),()=>{},
    {wait:(p,go)=>{shown=p.then(go,()=>'reload')}},{querySelectorAll:()=>[]},()=>{},()=>{})
  openEarly();assert(waitForGuide(()=>left=true));lose(Error('lost'));assert.equal(await shown,'reload');assert(!left);assert(waitForGuide(()=>{}),'still held on a second try')
}
console.log('PASS: the opening is readable while the late sheets arrive, and leaving it waits no longer than before.')
