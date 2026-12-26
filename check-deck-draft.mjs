// An unsaved deck is never lost or fought with by mistake. Imported by check-weapon-gauges.mjs.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'

const read=f=>fs.readFileSync(new URL('./dist/'+f,import.meta.url),'utf8')
loadTestRules(read)
const {G,createJourney,saveSlot,eraseSave}=await import('./dist/rpg.js')

// Just enough DOM for the real satchel and editor: every selector keeps one element.
function element(){
  const found=new Map(),heard={}
  const el={innerHTML:'',textContent:'',dataset:{},style:{},children:new Proxy([],{get:(list,k)=>/^\d+$/.test(String(k))?element():list[k]}),open:false,value:'',
    classList:{toggle(){},add(){},remove(){},contains:()=>false},
    querySelector(sel){if(!found.has(sel))found.set(sel,element());return found.get(sel)},
    querySelectorAll:()=>[],contains:()=>false,focus(){},setAttribute(){},remove(){},replaceChildren(){},insertAdjacentHTML(){},
    addEventListener:(type,f)=>(heard[type]??=[]).push(f),
    showModal(){el.open=true},
    close(){if(!el.open)return;el.open=false;for(const f of heard.close||[])f();el.onclose?.()}}
  Object.defineProperty(el,'lastElementChild',{get:()=>element()})
  return el
}
const kept={},leaving=[],hidden=[]
const globals={document:{},matchMedia:()=>({matches:true}),devicePixelRatio:1,innerWidth:667,
  addEventListener:(type,f)=>({beforeunload:leaving,pagehide:hidden})[type]?.push(f)}
for(const k in globals){kept[k]=Object.getOwnPropertyDescriptor(globalThis,k);Object.defineProperty(globalThis,k,{value:globals[k],configurable:true,writable:true})}
const {createSatchel}=await import('./dist/satchel.js')
const {deckDraft}=await import('./dist/deck-editor.js')

for(const mode of ['challenge','all-cards']){
  let denied
  const store=new Map(),storage={
    getItem(k){if(denied==='SecurityError')throw new DOMException('Storage unavailable',denied);return store.get(k)??null},
    setItem(k,v){if(denied)throw new DOMException('Storage full',denied);store.set(k,v)},removeItem:k=>store.delete(k)
  }
  const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221,mode)
  trip.begin({newGame:true})
  const s=trip.state,rise='katana_leap'
  if(mode==='challenge'){
    const at=trip.place
    trip.enter(trip.map.zones.get(2).cells.find(t=>t.cell===1),0)
    assert.equal(trip.prompt(),'开启宝箱');assert(trip.interact().ok);assert.equal(s.souls.red[rise],3)
    trip.enter(at,at.yaw);trip.save()
  }
  const saved=()=>JSON.parse(store.get(saveSlot(mode))).state.loadouts.katana.length,start=s.loadouts.katana.length
  const menu=element();globals.document.getElementById=()=>menu;leaving.length=0
  let trained
  const open=createSatchel(trip,()=>{},(...a)=>{trained=a})
  const root=menu.querySelector('#deckEditor'),popup=root.querySelector('#deckPopup')
  const press=(on,code)=>{const b={dataset:{do:code},disabled:false,closest:()=>null};on.onclick({target:{closest:()=>b},stopPropagation(){}})}
  const edit=code=>press(root,code),exit=()=>press(menu,'close')
  const asks=(text,save=true)=>{
    assert(menu.open&&popup.open,mode+' left without asking')
    assert(popup.innerHTML.includes(text),popup.innerHTML)
    assert.equal(popup.innerHTML.includes('settle save'),save,'only a legal deck can be saved')
  }
  const stays=()=>{let stopped=false;for(const f of leaving)f({preventDefault(){stopped=true}});return stopped}

  open('deck')
  const note=root.querySelector('#deckStatus')
  assert.notEqual(note.textContent,'没有换武牌','no weapon switch card can be had before the Scarlet Moon')
  exit();assert(!menu.open,'an unchanged deck closes at once')

  // Close button, Escape, back gesture, and the other tabs all lead to the same question.
  open('deck');for(let i=0;i<3;i++)edit('plus '+(mode==='challenge'?rise:'katana_basic'))
  assert(stays(),'a reload must warn')
  exit();asks('加入 3 张');edit('dismiss');assert(menu.open&&!popup.open)
  let stopped=0;menu.onkeydown({key:'Escape',preventDefault:()=>stopped++});assert.equal(stopped,1);asks('加入 3 张');edit('dismiss')
  menu.close();asks('加入 3 张');edit('dismiss')
  press(menu,'tab gear');exit();asks('加入 3 张')
  assert.equal(saved(),start);assert.equal(s.loadouts.katana.length,start)
  edit('settle save');assert(!menu.open);assert.equal(saved(),start+3);assert.equal(s.deck.length,start+3)
  assert(!stays())

  // Giving up the change can itself be undone.
  open('deck');edit('minus '+s.loadouts.katana[0]);exit();asks('移出 1 张');edit('settle drop')
  assert(!menu.open);assert.equal(saved(),start+3)
  open('deck');edit('undo');exit();asks('移出 1 张');edit('settle drop')

  // An illegal deck is never saved, and once kept as a draft it isn't asked about again.
  open('deck');edit('clear');exit();asks('还需加入 20 张才能保存',false);edit('settle keep')
  assert(!menu.open);assert.equal(saved(),start+3)
  open('gear');exit();assert(!menu.open,'the kept draft was asked about twice')
  open('deck');edit('undo');exit();assert(!menu.open)

  if(mode==='all-cards'){
    // Practice takes the draft along. Ending at the title screen asks before the next walk.
    open('deck');edit('minus '+s.loadouts.katana[0]);edit('practice')
    assert(!menu.open&&trained[1].length===start+2,'practice must not ask')
    open('unsaved');asks('移出 1 张');edit('settle drop');assert(!menu.open)
    open('unsaved');assert(!menu.open)
  }
  // Failed writes are not a commitment. The same legal draft survives explicit
  // Apply, Save and Close and a retry without changing either copy of the old deck.
  const key=saveSlot(mode),disk=store.get(key),base=s.loadouts.katana.slice()
  open('deck');edit('minus '+base[0])
  for(const error of ['QuotaExceededError','SecurityError']){
    denied=error
    edit('apply');assert.match(note.textContent,/无法保存/);assert(menu.open)
    exit();asks('移出 1 张');edit('settle save');asks('移出 1 张')
    const alert=popup.querySelector('[data-save-error]')
    assert.equal(alert.hidden,false);assert.match(alert.textContent,/无法保存/)
    assert.equal(root.querySelector('#deckState').textContent,'未保存');assert(stays())
    assert.deepEqual(s.loadouts.katana,base);assert.deepEqual(s.deck,base)
    assert.equal(store.get(key),disk,'a failed write must leave all bytes of the save alone')
    if(error==='QuotaExceededError')edit('dismiss')
  }
  denied=null
  edit('settle save');assert(!menu.open&&!popup.open&&!stays())
  assert.equal(trip.error,'');assert.equal(saved(),base.length-1)
  assert.deepEqual(JSON.parse(store.get(key)).state.loadouts.katana,s.deck)
  assert.equal(s.deck.length,base.length-1,'retry commits exactly once')

  // Ordinary suspend / Continue keeps the edit, even if more than one weapon was
  // visited. A permanent erase (and only that boundary) drops history and kept drafts.
  const select=key=>{const slot=root.querySelector('#weaponSlot');slot.value=key;slot.onchange()}
  if(mode==='all-cards'){
    open('deck');select('greatsword');edit('clear');exit();asks('还需加入 20 张',false)
    edit('settle keep');assert(!menu.open&&!stays())
  }
  open('deck');select('katana');edit('minus '+s.deck[0]);assert(stays())
  trip.suspend();trip.begin();assert(stays(),'Continue lost a valid draft')
  const savedBefore=store.get(key),other=saveSlot(mode==='challenge'?'all-cards':'challenge')
  store.set(other,'other slot');trip.suspend();eraseSave(storage,mode);trip.afterErase(false)
  assert.equal(store.get(key),undefined);assert.equal(store.get(other),'other slot')
  assert(!stays(),'confirmed erase retained a previous character’s draft')
  trip.begin({newGame:true});menu.close();open('unsaved')
  assert(!menu.open&&!popup.open);assert.equal(saved(),start);assert.notEqual(store.get(key),savedBefore)
  open('deck')
  for(const f of mode==='all-cards'?['katana','greatsword']:['katana']){
    select(f)
    assert.equal(root.querySelector('#deckState').textContent,'已保存')
    assert(root.querySelector('[data-do="undo"]').disabled&&root.querySelector('[data-do="redo"]').disabled)
    assert.equal(parseInt(root.querySelector('#deckCount').innerHTML),s.loadouts[f].length)
  }
  select('katana');exit();assert(!menu.open)
  // A fight may start while the menu closes; the battle piles are never the place to ask.
  open('deck');edit('minus '+s.loadouts.katana[0]);s.battle={}
  menu.close();assert(!menu.open);delete s.battle
}

// The same cards in another order are not a change; a rolled-back save carries its draft along.
{
  const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),undefined,221,'all-cards')
  trip.begin({newGame:true})
  const s=trip.state,old=s.loadouts.katana.slice(),d=deckDraft(s,'katana')
  d.remove(old[0],0);assert(d.unsettled);d.add(old[0]);assert(d.dirty&&!d.unsettled)
  d.undo();d.undo();d.remove(old[0],0);s.loadouts.katana=d.list.slice();d.follow();assert(!d.dirty)
  s.loadouts.katana=old.slice();d.follow();assert(!d.dirty,'a defeat left a phantom change')
  d.undo();assert.equal(d.list.length,old.length-1,'the rolled-back deck can still be brought back')
  s.loadouts.katana=old.slice(1,-1);d.follow();assert(d.unsettled,'real edits survive a rollback')
}
// Newly won cards are marked and listed first until the library has been looked at once.
{
  const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
  const journey=mode=>createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221,mode)
  let trip=journey('challenge');trip.begin({newGame:true})
  let s=trip.state,ui
  // The browser delivers a close event later, possibly after J has reopened the page.
  const leavePage=()=>hidden.at(-1)()
  const page=()=>{
    const menu=element(),late=[],add=menu.addEventListener;let open=false
    menu.addEventListener=(type,f)=>add(type,type==='close'?()=>late.push(f):f)
    globals.document.getElementById=()=>menu
    const show=createSatchel(trip,()=>{},()=>{}),root=menu.querySelector('#deckEditor')
    root.querySelector('#deckFilter').value='all'
    const press=(on,code)=>{const b={dataset:{do:code},disabled:false,closest:()=>null};on.onclick({target:{closest:()=>b},stopPropagation(){}})}
    return {show,late:()=>late.splice(0).forEach(f=>f()),close:()=>press(menu,'close'),tab:k=>press(menu,'tab '+k),edit:code=>press(root,code),
      hint:()=>/牌组 <small>新/.test(menu.innerHTML),
      get slots(){return root.querySelector('#weaponSlot').innerHTML},
      get tiles(){return [...root.querySelector('#cardLibrary').innerHTML.matchAll(/data-id="(\w+)".*?aria-label="查看(新卡 )?/g)].map(m=>[m[1],!!m[2]])},
      get marked(){return this.tiles.filter(t=>t[1]).map(t=>t[0])}}
  }
  const chest=(id,cell)=>{const t=trip.map.zones.get(id).cells.find(t=>t.cell===cell);trip.enter({x:t.x,y:t.h,z:t.z},0);assert(trip.interact().ok)}
  const reload=()=>{trip.save();trip=journey('challenge');trip.begin();s=trip.state;ui=page()}
  const settle=()=>assert(trip.dispatch({type:'armWeapon',family:'katana'}).ok)
  ui=page();ui.show('deck')
  assert.equal(ui.marked.length,0,'starter cards are not new');assert(!('newCards' in s))
  const order=ui.tiles.map(t=>t[0]);assert.equal(order.length,25);ui.close();ui.late()

  chest(2,1);chest(12,1);reload()
  const first=['katana_leap','katana_sheathe','katana_isshin']
  ui.show('gear');assert(ui.hint(),'the deck tab points to new cards');ui.close();ui.late()
  ui.show('deck');assert.deepEqual(ui.marked,first)
  assert.deepEqual(ui.tiles.slice(0,3).map(t=>t[0]),first,'new cards come first')
  ui.edit('plus katana_leap');ui.edit('undo')
  ui.tab('gear');assert(!ui.hint(),'already looked at');ui.tab('deck')
  assert.deepEqual(ui.marked,first,'the marks last for the whole visit')
  // The checkpoint copy must not bring them back, and an unread card survives a rollback.
  const safe=s.checkpoint
  s.checkpoint=JSON.parse(JSON.stringify({...s,checkpoint:null}))
  ui.close();ui.show('deck');assert.equal(ui.marked.length,0,'reopened before the close event')
  assert.deepEqual(ui.tiles.map(t=>t[0]),order,'back to school order');ui.late();ui.close()
  assert(!('newCards' in s)&&!('newCards' in s.checkpoint));s.checkpoint=safe
  chest(2,2);ui.late();assert.deepEqual(s.newCards,['katana_thunder'],'a late close event must not use up a later prize')
  assert(G.grantCard(s,'katana_thunder',1).ok&&G.grantCard(s,'katana_combo',1).ok&&G.grantCard(s,'gray_archive',1).ok);settle()
  assert.deepEqual(s.newCards,['katana_thunder'],'another copy is not a new card')
  s.checkpoint=JSON.parse(JSON.stringify({...s,checkpoint:null}))
  assert(G.loadCheckpoint(s).ok);ui.show('deck');assert.deepEqual(ui.marked,['katana_thunder'])
  // Leaving the page right after closing the bag: the last save comes before the close event, or without one.
  leavePage();assert.deepEqual([...s.newCards],['katana_thunder'],'the bag is still open');ui.close();leavePage();trip.save()
  const left=JSON.parse(store.get(saveSlot('challenge'))).state
  assert(!left.newCards&&!left.checkpoint.newCards,'a seen card came back as new after a reload');ui.late()

  // A weapon that brings its own deck marks only what the deck leaves out.
  s.chapterOneCleared=true;s.friendships.fujino={rank:5,found:{},version:2}
  G.chapterOne.equipFamily(s,'greatsword');settle()
  assert(s.loadouts.greatsword.length>=20)
  assert.deepEqual(s.newCards.slice().sort(),['link_weapon_greatsword','link_weapon_katana'])
  ui.show('deck');assert.deepEqual(ui.marked,['link_weapon_greatsword']);ui.close();ui.late()
  ui.show('gear');assert(ui.hint(),'the other weapon still has one');ui.close();ui.late()

  // Erasing the save forgets what the old character had looked at.
  chest(50,7);ui.show('deck');trip.suspend();eraseSave(storage,'challenge');trip.afterErase(false);trip.begin({newGame:true})
  chest(50,7);ui.close();ui.late();assert.equal(s.newCards.length,4)

  // All Cards owns every ordinary card already. Lv.5 still adds one; a lord's soul card goes to the assist gauge, not to a deck.
  store.clear();trip=journey('all-cards');trip.begin({newGame:true});s=trip.state
  chest(2,1);assert(!('newCards' in s))
  s.lv=5;G.arsenal.unlock(s);assert.deepEqual([...s.newCards],['link_reset'])
  assert(G.grantCard(s,'soul_lord_1',1).ok);settle();assert.deepEqual([...s.newCards],['link_reset'])
  ui=page();ui.show('deck');assert.deepEqual(ui.marked,['link_reset'])
  ui.close();ui.late();assert(!('newCards' in s))
}
for(const k in kept)if(kept[k])Object.defineProperty(globalThis,k,kept[k]);else delete globalThis[k]
console.log('Deck draft: every way out asks first, only legal decks save, and practice, fights and defeats keep the right deck. New cards are marked until seen.')
