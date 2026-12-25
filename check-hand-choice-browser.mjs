// Optional: CHROMIUM_EXECUTABLE=/path/to/chromium node check-hand-choice-browser.mjs
// Exercise the shipped hand input, dialog and rules; omit the stage and animation driver.
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const dist=new URL('./dist/',import.meta.url)
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE,
  args:['--disable-gpu','--disable-background-networking','--renderer-process-limit=1','--disk-cache-size=480000']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.stack||e.message))
  await page.route('http://game.test/**',async route=>{
    const path=new URL(route.request().url()).pathname.slice(1)||'index.html'
    if(path==='game.js')return route.fulfill({contentType:'text/javascript',body:''})
    const type={js:'text/javascript',json:'application/json',html:'text/html'}[path.split('.').pop()]
    if(!type)return route.abort()
    return route.fulfill({contentType:type,body:await readFile(new URL(path,dist))})
  })
  await page.goto('http://game.test/')
  const cases=[
    ['oboro',['zanshin','basic','combo','retreat','thunder']],
    ['oboro',['combo','basic','thunder']],
    ['oboro',['retreat','basic','thunder']],
    ['oboro',['zanshin','basic','combo'],true],
    ...['shuffle','gray','queued'].map(fallback=>['oboro',['zanshin','basic','combo'],false,fallback]),
    ['mirror',['mirror_copy','mirror_keep','mirror_reflect']],
    ['mirror',['mirror_keep','mirror_copy','mirror_reflect']],
    ['mirror',['mirror_pass','mirror_split','mirror_reflect']],
    ['mirror',['mirror_dodge','mirror_split','mirror_reflect']],
    ['twilight',['tech_daggers','weapon_daggers','arts_twilight_3']],
    ['sleight',['arts_sleight_10','arts_sleight_1','arts_sleight_2']],
    ['sleight',['arts_sleight_7','arts_sleight_1','arts_sleight_2']]
  ]
  for(const [style,hand,stale=false,fallback=null] of cases){
    const result=await page.evaluate(async({style,hand,stale,fallback})=>{
      const {G,createJourney}=await import('./rpg.js'),{buildMap}=await import('./area.js'),{createPlay}=await import('./play.js')
      const {formName}=await import('./strikes.js'),{category,cardRule}=await import('./combos.js')
      const json=f=>fetch(f).then(r=>r.json()),ok=r=>{if(!r?.ok)throw Error(r?.reason||'fixture failed')}
      const trip=createJourney(await json('./rules/world-map.json'),buildMap(await json('./area.json')),null,913721,'all-cards')
      trip.begin({newGame:true});const s=trip.state
      const family=['oboro','mirror'].includes(style)?'katana':'daggers'
      ok(trip.dispatch({type:'armWeapon',family}));ok(trip.dispatch({type:'katanaPreset',family,key:style}))
      ok(G.startBattle(s,{zone:0,node:16,encounterIndex:0,type:'战斗',monsters:['court_bull']}))
      const b=s.battle,$=id=>document.getElementById(id),dialog=$('mirrorChoice'),options=$('mirrorOptions')
      if(dialog.open)dialog.close()
      b.draw.push(...b.hand.splice(0));b.heat=50
      for(const key of hand)if(!G.arsenal.seek(s,c=>c.origin===(family==='katana'?'katana_'+key:key)))throw Error('missing '+key)
      if(fallback==='shuffle')b.discard.push(...b.draw.splice(0,b.draw.length-1))
      if(fallback==='queued')b.triggerQueue=[{action:{op:'exile',zone:'hand',amount:1},ctx:{}}]
      if(fallback==='gray'){
        // A custom gray card's actual draw reaction changes which UIDs can be discarded.
        s.graySlots=['gray_archive'];s.souls.gray.gray_archive=1
        b.cardData.gray_archive={...G.getContent().cards.gray_archive,triggers:[{on:'draw',effects:[{op:'exile',zone:'hand',amount:1}]}]}
      }
      if(hand[0]==='mirror_pass')G.mirror.summon(s)
      if(hand[0]==='mirror_dodge')for(let n=0;n<2;n++){
        const pos=b.draw.findIndex(uid=>G.definition(s,uid).move?.school==='mirror')
        if(pos<0)throw Error('missing physical grave fixture')
        b.discard.push(...b.draw.splice(pos,1))
      }
      const card=G.definition(s,b.hand[0]),book=G.book.chooses(card.move)
      const before=JSON.stringify(s),drawFirst=card.move.book==='zanshin'
      const pick=book?G.book.selection(s,card):G.mirror.selection(s,card)
      if(drawFirst){
        // Use the real draw effect, independent of the choice-menu implementation.
        const ref=structuredClone(s),rb=ref.battle
        rb.hand=rb.hand.filter(id=>id!==card.id)
        const held=rb.hand.length
        G.effect(ref,{op:'draw',amount:2})
        if(JSON.stringify(pick.options)!==JSON.stringify(rb.hand))throw Error('preview differs from drawn UID order: '+fallback)
        if(fallback==='shuffle'&&(ref.rng===s.rng||rb.hand.length!==held+2))throw Error('fixture did not reshuffle')
        if((fallback==='gray'||fallback==='queued')&&rb.hand.length!==held+1)throw Error('fixture did not apply its reaction: '+fallback)
      }
      const sleeve=!!card.move.sleeve
      if(sleeve)Object.assign(pick,G.combos.plan(s,card,0,[]).prompt)
      const play=createPlay({trip,duel:{active:true,locked:false,get nextForm(){return formName(b.formIndex||0)},run(){}},roster:{},release(){}})
      const plan=G.combos.plan,clone=window.structuredClone,paths=[],snapshots=[]
      const open=()=>{
        let copies=0
        G.combos.plan=(...args)=>{paths.push(args[3]);return plan(...args)}
        window.structuredClone=(x,...rest)=>{if(x?.battle?.cardData)copies++;return clone(x,...rest)}
        try{play.key({code:'Digit1',target:document.body})}
        finally{G.combos.plan=plan;window.structuredClone=clone}
        snapshots.push(copies)
        if(!dialog.open||JSON.stringify(s)!==before)throw Error('opening dialog changed game state or did not open')
      }
      open()
      if(drawFirst){
        const first=options.innerHTML
        dialog.querySelector('form[method="dialog"] button').click()
        if(dialog.open||JSON.stringify(s)!==before)throw Error('cancel changed game state or did not close')
        open()
        if(first!==options.innerHTML)throw Error('reopening changed available choices')
      }
      const rows=[...options.querySelectorAll('button')],labels=rows.map(e=>e.querySelector('small').textContent)
      if(rows.length!==pick.options.length)throw Error('wrong number of options')
      if(book){
        for(const [i,row] of rows.entries()){
          const chosen=G.definition(s,pick.options[i])
          if(row.dataset.choice!==String(i)||!row.querySelector('b').textContent.includes(chosen.name)||labels[i]!=='送入墓地')throw Error('wrong discard row '+i)
        }
        const n=stale?0:rows.length-1,uid=pick.options[n]
        if(stale){const at=b.hand.indexOf(uid);if(at<0)throw Error('not a held card');b.excluded.push(...b.hand.splice(at,1))}
        const expected=clone(s)
        if(!stale)ok(G.dispatch(expected,{type:'play',index:0,choice:[uid]}))
        rows[n].click()
        if(dialog.open||JSON.stringify(s.battle)!==JSON.stringify(expected.battle)||s.rng!==expected.rng)throw Error('choice resolution differs from rules')
        if(stale&&!$('combatMessage').textContent.includes('送墓'))throw Error('stale choice was not rejected')
      }else if(pick.title){
        if(labels.some(t=>t!==pick.zone&&t!=='不再选牌'))throw Error('wrong zone in selection '+pick.zone)
        const first=pick.options[0],path=[first],expected=clone(s)
        rows[0].click()
        const next=G.mirror.selection(expected,G.definition(expected,expected.battle.hand[0]),path)
        if(next.options){
          if(!dialog.open||!next.options.includes(G.mirror.done))throw Error('missing optional second-stage choice')
          const second=[...options.querySelectorAll('button')].at(-1)
          if(!second.textContent.includes('结束选择'))throw Error('missing finish button')
          path.push(G.mirror.done);second.click()
        }
        ok(G.dispatch(expected,{type:'play',index:0,choice:path}))
        if(dialog.open||JSON.stringify(s.battle)!==JSON.stringify(expected.battle)||s.rng!==expected.rng)throw Error('physical choice differs from rules: '+hand[0])
      }else if(!sleeve){
        for(const [i,uid] of pick.options.entries()){
          const p=plan(s,card,0,[uid]),other=G.definition(s,uid)
          const want=p.choosing?'继续选择手牌':p.invalid||(pick.copy||card.move.offering?p.note||category(other.move):cardRule(other).label)
          if(labels[i]!==want)throw Error('wrong forecast: '+labels[i])
        }
      }
      return {labels,paths,snapshots,zone:pick.zone,options:pick.options,book,sleeve,drawFirst}
    },{style,hand,stale,fallback})
    if(result.book){
      assert.deepEqual(result.paths,[],hand[0]+' discard rows need no plans')
      // A normal or stale draw-two opens without a full snapshot; each unsafe
      // draw must still run one full simulation, on both the first open and reopen.
      const expected=fallback?1:0
      assert.deepEqual(result.snapshots,result.drawFirst?[expected,expected]:[expected],hand[0]+' '+(fallback||'ordinary')+' snapshot counts')
    }else if(result.zone)assert.deepEqual(result.paths,[],'physical-zone selections need no speculative simulations')
    else if(result.sleeve)assert.deepEqual(result.paths,[[]],'ordered sleeve still builds its prompt once')
    else assert.deepEqual(result.paths,result.options.map(uid=>[uid]),hand[0]+' must still project every option')
  }
  assert.deepEqual(errors,[])
  console.log('Hand choice: book, draw fallbacks, cancel/reopen, stale discard, mirror, offerings and sleeve passed.')
}finally{await browser.close()}
