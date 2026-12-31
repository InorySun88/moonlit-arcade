// What the satchel shows about gear just found in area 1. Imported by check-friendships.mjs.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'

const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney}=await import('./dist/rpg.js')
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const journey=mode=>createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221,mode)
const before=globalThis.document
const {createSatchel}=await import('./dist/satchel.js')

// HTMLDialogElement closes synchronously, but dispatches its close event in a later task.
function satchel(trip){
  const list={scrollTop:0,scrollHeight:900,querySelectorAll:()=>[]},events=new EventTarget(),pending=[]
  const menu={open:false,html:'',classList:{toggle(){}},replaceChildren(){menu.html=''},contains:()=>false,querySelectorAll:()=>[],
    showModal(){menu.open=true},close(){if(menu.open){menu.open=false;pending.push(()=>events.dispatchEvent(new Event('close')))}},
    addEventListener:(...args)=>events.addEventListener(...args),
    set innerHTML(v){menu.html=v;list.scrollTop=0},
    querySelector:q=>q==='#feedback'?{}:q==='.gearList'&&menu.html.includes('gearList')?list:null}
  globalThis.document={getElementById:()=>menu}
  const show=createSatchel(trip,()=>{},()=>{})
  const row=g=>menu.html.match(new RegExp('data-do="view '+g.uid+'".*?</button>','s'))[0]
  const escape=()=>{if(events.dispatchEvent(new Event('cancel',{cancelable:true})))menu.close()}
  const flush=()=>pending.splice(0).forEach(notify=>notify())
  return {menu,list,show,row,escape,flush,press:code=>menu.onclick({target:{closest:()=>({dataset:{do:code}})}}),
    mark:g=>(row(g).includes('▲')?'+':'')+(row(g).includes('▼')?'-':''),isNew:g=>row(g).includes('新</em>'),
    offers:g=>menu.html.split('class="gearInfo"')[1].includes('data-do="equip '+g.uid+'"')}
}
const chest=(trip,id,cell)=>{
  const t=trip.map.zones.get(id).cells.find(t=>t.cell===cell),n=trip.state.items.length
  trip.enter({x:t.x,y:t.h,z:t.z},0);assert(trip.interact().ok)
  assert.equal(trip.state.items.length,n+1)
  return trip.state.items.at(-1)
}

for(const mode of ['challenge','all-cards']){
  store.clear()
  let trip=journey(mode);trip.begin({newGame:true})
  let s=trip.state,ui=satchel(trip)
  const worn=slot=>s.items.find(g=>g.uid===s.equipment[slot])
  ui.show()
  assert(!ui.menu.html.includes('新</em>')&&ui.list.scrollTop===0,'the starting outfit is worn, not a find')
  ui.menu.close();ui.flush();assert.equal(ui.menu.html,'',mode+' closed bag released its rendered view')

  const coat=chest(trip,2,1),hood=chest(trip,2,2)
  // Looking at another page first doesn't use the marks up, and neither does a reload.
  ui.show('journal');ui.menu.close();ui.flush()
  trip.save();trip=journey(mode);trip.begin();s=trip.state;ui=satchel(trip)
  const [a,b]=[coat,hood].map(g=>s.items.find(x=>x.uid===g.uid))
  ui.show()
  assert(ui.isNew(a)&&ui.isNew(b),mode+' finds are marked')
  assert(ui.offers(b)&&ui.list.scrollTop===900,mode+' opens on the newest find')
  assert.equal(ui.mark(b),'+','an empty slot can only gain')
  assert(!ui.isNew(worn('weapon'))&&!ui.mark(worn('weapon')))
  s.checkpoint=JSON.parse(JSON.stringify({...s,checkpoint:null}))
  ui.menu.addEventListener('cancel',e=>e.preventDefault(),{once:true})
  ui.escape();assert(ui.menu.open&&a.fresh&&b.fresh,'a cancelled dismissal is not a close')
  ui.escape();ui.show() // B reopens after Escape but before its queued close event.
  assert(!ui.menu.html.includes('新</em>')&&ui.list.scrollTop===0,mode+' rapid reopen: no stale new marks')
  assert(ui.menu.html.split('class="gearInfo"')[1].includes('data-do="unequip weapon"'),mode+' rapid reopen: current weapon selected')
  assert(!s.checkpoint.items.some(g=>g.fresh),'a defeat would bring the marks back')
  const count=s.items.length
  ui.press('close')
  const next=chest(trip,13,1);ui.show()
  ui.flush() // Both earlier close notifications arrive while the new bag is open.
  assert(next.fresh&&ui.isNew(next)&&ui.offers(next),'a stale event must not consume the next visit')
  ui.press('close')
  const later=chest(trip,12,1);ui.flush() // This award was never displayed in the closed bag.
  assert(!next.fresh&&later.fresh,'the close event only acknowledges previously displayed gear')
  ui.show();assert(ui.offers(later)&&ui.isNew(later));ui.press('close');ui.flush();ui.show()
  assert(!ui.menu.html.includes('新</em>')&&s.items.length===count+2,'ordinary button close keeps every item')

  // The arrows must agree with what wearing the item really does, for every kind of area 1 gear.
  for(const slot of Object.keys(G.SLOT_NAMES))for(let i=0;i<8;i++){
    const g=slot==='weapon'?G.makeGear(s,0,slot,'common',undefined,['corridor_stillwater_blade','corridor_mist_blade'][i%2]):G.makeGear(s,0,slot,['common','uncommon','rare','epic'][i%4])
    if(i>3)g.upgrade=i%5
    s.items.push(g)
  }
  const keys=['atk','def','maxhp','crit','dodge','block','card','summon','luck'],seen=new Set()
  const power=()=>keys.map(k=>s[k])
  for(let turn=0;turn<2;turn++)for(const slot of Object.keys(G.SLOT_NAMES)){
    for(const g of s.items.filter(g=>g.slot===slot)){
      const old=s.equipment[slot]
      ui.press('all')
      const mark=ui.mark(g),from=power()
      assert(trip.dispatch({type:'equip',uid:g.uid}).ok)
      const d=power().map((v,i)=>v-from[i]),real=(d.some(v=>v>1e-6)?'+':'')+(d.some(v=>v<-1e-6)?'-':'')
      if(g.uid!==old)assert.equal(mark,real,[mode,slot,g.name].join(' '))
      seen.add(mark)
      // Every other time put the old item back, so that both directions are tried.
      if(turn&&old)assert(trip.dispatch({type:'equip',uid:old}).ok)
    }
  }
  assert.deepEqual([...seen].sort(),['','+','+-','-'].sort(),'better, worse, traded and equal all occur')

  ui.press('tab journal')
  for(let i=0;i<40;i++)G.log(s,'第 '+i+' 件事')
  ui.press('tab journal')
  const lines=[...ui.menu.html.split('旅途日志')[1].matchAll(/<li>(.*?)<\/li>/g)].map(m=>m[1])
  assert.equal(lines.length,32)
  assert.equal(lines[0],'第 39 件事','the travel log starts with the latest event')
  assert.equal(lines.at(-1),'第 8 件事')
}
if(before)globalThis.document=before;else delete globalThis.document
console.log('Satchel finds: both modes open on the newest unworn find; arrows match the real stat change; latest log first.')
