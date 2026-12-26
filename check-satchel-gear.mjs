// Imported by check-friendships.mjs. Optional layout check in a real browser (needs playwright):
// CHROMIUM_PATH=/path/to/chromium node check-satchel-gear.mjs --browser
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {loadTestRules} from './load-test-rules.mjs'
import {buildMap} from './dist/area.js'

const at=f=>new URL('./dist/'+f,import.meta.url),read=f=>fs.readFileSync(at(f),'utf8')
loadTestRules(read)
const {G,createJourney,slot}=await import('./dist/rpg.js')
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}
const trip=createJourney(JSON.parse(read('rules/world-map.json')),buildMap(JSON.parse(read('area.json'))),storage,221,'all-cards')
trip.begin({newGame:true})
const s=trip.state
s.lv=24;s.gold=9000;s.materials=40
for(let i=0;i<24;i++)s.items.push(G.makeGear(s,1+i%5,['weapon','armor','boots'][i%3],['common','uncommon','rare','epic'][i%4]))
const weapons=s.items.filter(g=>g.slot==='weapon')
weapons[3].upgrade=2
s.cardRewards=[]
trip.save()
const saved=storage.getItem(slot)

if(process.argv.includes('--browser'))await layout()
else{
  // A one-panel stand-in for the dialog: enough to press buttons and read what they leave on screen.
  const panel={innerHTML:'',firstElementChild:{scrollTop:0},querySelector:sel=>({focus(){panel.focused=sel}})}
  const feedback={},menu={open:false,html:'',classList:{toggle(){}},addEventListener(){},replaceChildren(){},showModal(){},
    set innerHTML(v){menu.html=v;panel.innerHTML=v.split('<section class="gearInfo">')[1]},
    contains:()=>false,querySelectorAll:()=>[],querySelector:sel=>sel==='.gearInfo'?panel:sel==='#feedback'?feedback:null}
  globalThis.document={getElementById:()=>menu}
  const {createSatchel}=await import('./dist/satchel.js')
  const open=createSatchel(trip,()=>{},()=>{})
  open('gear')
  const rack={querySelector:()=>null,scrollTo(){}}
  const press=code=>menu.onclick({target:{closest:()=>({dataset:{do:code},className:'',parentElement:rack})}})
  const codes=()=>[...panel.innerHTML.matchAll(/data-do="([^"]+)"/g)].map(m=>m[1])

  press('view '+weapons[2].uid)
  const [text,acts]=panel.innerHTML.split('<div class="gearActs">')
  assert(acts,'the gear actions need their own block outside the scrolling text')
  assert(!text.includes('data-do='),'an action is still inside the scrolling text')
  assert(text.indexOf('class="delta"')<text.indexOf('class="lessons"'),'the comparison comes before the mastery text')
  assert.deepEqual(codes(),['equip '+weapons[2].uid,'upgrade '+weapons[2].uid,'break '+weapons[2].uid])

  const bag=s.items.length,after=s.items[s.items.indexOf(weapons[2])+1]
  panel.firstElementChild.scrollTop=40
  press('break '+weapons[2].uid)
  assert.deepEqual(codes(),['cancel','salvage '+weapons[2].uid],'the confirmation replaces the actions, cancel first')
  assert.match(panel.focused,/cancel/)
  assert.equal(panel.firstElementChild.scrollTop,40)
  assert(!panel.innerHTML.includes('强化费用'))
  press('cancel')
  assert(codes().includes('break '+weapons[2].uid)&&s.items.length===bag,'cancel keeps the item')
  press('view '+weapons[3].uid);press('break '+weapons[3].uid)
  assert.match(panel.innerHTML,/强化费用不退还/)
  press('cancel')

  // Dismantling moves on to the neighbour shown in the list, never back to the top.
  press('salvage '+weapons[2].uid)
  assert.equal(s.items.length,bag-1)
  assert(codes().includes('equip '+after.uid),'the selection jumped away after dismantling')
  press('salvage '+s.items.at(-1).uid)
  assert(codes().includes('equip '+s.items.at(-1).uid),'the last row falls back to the one above')

  // 战况：普通招式要写明命中后的追击；越过血线、排队转阶时那次追击不会来，就不写。
  assert(G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:['court_thread','court_ember']}).ok)
  const b=s.battle,foe=b.enemies[b.enemyIndex],status=()=>{open('details');return menu.html}
  const plain=status(),told=G.intent(s)
  assert(told.phase&&told.mult&&!told.controlled,'fixture needs an ordinary attack that carries its own phase')
  assert(plain.includes('下次行动　'+told.name)&&plain.includes('命中追击　'+G.court.pursuit(foe,b.turn).name),'an ordinary attack hides its follow-up')
  foe.thresholdQueue=[foe.thresholdQueue?.[0]||b.monsterData[foe.monsterId].thresholds[0]]
  const queued=status()
  assert(queued.includes('下次行动　即将蓄力'));assert(!queued.includes('命中追击'),'a queued charge has no follow-up')
  delete globalThis.document
  console.log('Satchel gear: actions sit outside the scrolling text; dismantling asks in place and moves to the next row.')
}

async function layout(){
  const http=await import('node:http'),{extname}=await import('node:path')
  const {chromium}=(await import('node:module')).createRequire(import.meta.url)('playwright')
  const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'}
  const server=http.createServer((q,r)=>{
    const path=decodeURIComponent(new URL(q.url,'http://x').pathname).slice(1)||'index.html'
    fs.readFile(at(path),(e,data)=>e?r.writeHead(404).end():r.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream'}).end(data))
  })
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    for(const [width,height,mobile] of [[1280,720,false],[844,390,true],[667,375,true],[375,812,true]]){
      const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
      await page.addInitScript(([k,v])=>{
        localStorage.setItem(k,v)
        // Only the dialog layout is measured, so skip the 3D draws that crawl on a software renderer.
        for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])WebGL2RenderingContext.prototype[n]=()=>{}
      },[slot,saved])
      await page.goto('http://127.0.0.1:'+server.address().port+'/?mode=all-cards')
      await page.waitForSelector('body.ready',{timeout:90_000})
      await page.click('#play')
      await page.waitForFunction(()=>!document.querySelector('#journey').hidden,null,{timeout:30_000})
      await page.waitForTimeout(1500)
      await page.keyboard.press('KeyB')
      await page.waitForSelector('#satchel[open]')
      const result=await page.evaluate(uid=>{
        const $=q=>document.querySelector('#satchel '+q),press=code=>$('[data-do="'+code+'"]').click()
        const seen=code=>{
          const b=$('[data-do="'+code+'"]').getBoundingClientRect(),clip=$('.gearInfo').getBoundingClientRect()
          const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
          return {ok:b.bottom<=clip.bottom+1&&hit?.closest('button')?.dataset.do===code,box:[b.left,b.top,b.right,b.bottom]}
        }
        press('slot weapon');press('view '+uid)
        const equip=seen('equip '+uid),dismantle=seen('break '+uid)
        press('break '+uid)
        return {equip,dismantle,confirm:seen('salvage '+uid),cancel:seen('cancel')}
      },weapons[2].uid)
      const label=width+'x'+height
      for(const [name,{ok}] of Object.entries(result))assert(ok,label+' '+name+' is cut off')
      const [a,b]=[result.dismantle.box,result.confirm.box]
      assert(a[2]<=b[0]||b[2]<=a[0]||a[3]<=b[1]||b[3]<=a[1],label+' a double tap on 分解 would confirm it')
      console.log(label,'equip, dismantle, confirm and cancel are all on screen')
      await page.close()
    }
  }finally{await browser.close();server.close()}
}
