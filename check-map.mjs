// Serve dist/ locally, then run node check-map.mjs <url> with Playwright installed.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  for(const [width,height,mobile] of [[1280,760,false],[390,844,true]]){
    const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile})
    const $=selector=>page.locator(selector)
    const room=id=>$('#rooms [data-room="'+id+'"]')
    const press=async el=>{
      await el.scrollIntoViewIfNeeded()
      const {x,y,width,height}=await el.boundingBox()
      await (mobile?page.touchscreen.tap(x+width/2,y+height/2):page.mouse.click(x+width/2,y+height/2))
    }
    page.setDefaultTimeout(90000)
    page.on('pageerror',error=>console.error(error))
    // A direct district link should never discard a complete map before the user acts.
    await page.addInitScript(()=>{
      let discarded=0
      const count=records=>{
        for(const r of records)if(r.target.id==='rooms')
          for(const n of r.removedNodes)if(n.matches?.('button[data-room]'))discarded++
      }
      const observer=new MutationObserver(count)
      observer.observe(document,{subtree:true,childList:true})
      window.finishMapEntryCheck=()=>{count(observer.takeRecords());observer.disconnect();return discarded}
    })
    await page.goto(new URL('?map=05',process.argv[2]).href)
    await $('#survey button').waitFor()
    assert.equal(await page.evaluate(()=>window.finishMapEntryCheck()),0,'direct map link discarded rooms')
    const floor=$('#floors').getByText('B18',{exact:true})
    const located=async()=>{
      assert(await $('#chart[open]').isVisible())
      assert.equal(await floor.getAttribute('aria-pressed'),'true')
      assert(await room(2).evaluate(b=>{
        const r=b.getBoundingClientRect()
        return b.classList.contains('located')&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===b
      }))
    }
    const arrive=async (id,name)=>{
      await press(room(id))
      await $('#chart').waitFor({state:'hidden'})
      await page.waitForFunction(name=>document.getElementById('room').textContent===name,name)
      console.log(width,name)
    }
    const pin=$('#survey g[data-focus="2"]')
    await pin.press('Enter')
    await located()
    await press($('#floors [data-level="null"]'))
    assert.equal(await $('#rooms .located').count(),0)
    const before=await $('#room').textContent()
    await press(room(2))
    await located()
    assert.equal(await $('#room').textContent(),before)
    await arrive(2,'王族墓穴南门')
    await page.keyboard.press('m')
    await press($('#landmarks [aria-controls=survey]'))
    await press($('#survey g[data-focus="2"] text'))
    await located()
    await arrive(107,'陪葬室')
    await page.keyboard.press('m')
    await press(floor)
    await arrive(2,'王族墓穴南门')
    await page.keyboard.press('m')
    await press($('#regions').getByText('08',{exact:true}))
    await press(floor)
    await arrive(16,'帛画墓室')
    await page.keyboard.press('m')
    await press($('#regions').getByText('03',{exact:true}))
    await press($('#floors').getByText('B16',{exact:true}))
    await arrive(6,'悬梁桥')
    await page.keyboard.press('m')
    // The preview towers and the stair under the bridge have adjacent
    // room centres. A full-size touch target must fit on each local floor.
    const cellar=await $('#floors [data-level]:not([data-level="null"])').evaluateAll(tabs=>{
      const seen=[]
      for(const tab of tabs){
        tab.click()
        const buttons=[...document.querySelectorAll('#rooms [data-room]:not(.remote)')]
        const rects=buttons.map(b=>b.getBoundingClientRect())
        buttons.forEach((b,i)=>{
          const a=rects[i]
          if(a.width<32||a.height<32||rects.slice(0,i).some(r=>
            r.left<a.right&&a.left<r.right&&r.top<a.bottom&&a.top<r.bottom))
            throw Error('Overlapping room '+b.title)
          seen.push(+b.dataset.room)
        })
        for(const p of document.querySelectorAll('#rooms [data-deck]'))
          if(p.style.display!=='none'&&!p.dataset.deck.split(' ').includes(tab.dataset.level))
            throw Error('Wrong floor for cellar marker')
      }
      return [tabs.length,seen.sort((a,b)=>a-b)]
    })
    assert.deepEqual(cellar,[19,Array.from({length:143},(_,i)=>i)])
    for(const name of ['沉星悬梯','鸣砂悬梯'])assert.equal(await $('#landmarks').getByText(name,{exact:true}).count(),1)
    await press($('#landmarks [aria-controls=survey]'))
    await press($('#survey g[data-focus="135"] text'))
    assert.equal(await $('#rooms .located').getAttribute('data-room'),'135')
    assert.equal(await $('#floors [aria-pressed=true]').innerText(),'7F')
    await press($('#regions').getByText('02',{exact:true}))
    const sheets=$('#floors [data-level]')
    assert.equal(await sheets.count(),14)
    // Moving straight to another room publishes one new label, not a legend in between.
    const roomFocus=await page.evaluate(()=>{
      const pane=document.getElementById('rooms'),picker=document.getElementById('roomPicker')
      const note=document.getElementById('mapNote')
      const [a,b]=[...pane.querySelectorAll('button[data-room]')].filter(el=>el.getClientRects().length)
      picker.focus()
      const legend=note.textContent
      a.focus()
      const watch=new MutationObserver(()=>{})
      watch.observe(note,{childList:true,characterData:true,subtree:true})
      b.focus()
      const changes=watch.takeRecords().length
      watch.disconnect()
      const gotRoom=document.activeElement===b&&note.textContent===b.getAttribute('aria-label')
      picker.focus()
      const gotLegend=note.textContent===legend
      a.dispatchEvent(new PointerEvent('pointerenter'))
      const gotHover=note.textContent===a.getAttribute('aria-label')
      a.dispatchEvent(new PointerEvent('pointerleave',{relatedTarget:b}))
      return [changes,gotRoom,gotLegend,gotHover,note.textContent===legend]
    })
    assert.deepEqual(roomFocus,[1,true,true,true,true],'in-map focus, group exit and pointer legend')
    const seen=[]
    for(const tab of await sheets.all()){
      await press(tab)
      assert.equal(await tab.getAttribute('aria-pressed'),'true')
      // Only the rooms of this floor exist, in plan order for the Tab key.
      const drawn=await $('#rooms [data-room]').evaluateAll(bs=>bs.map(b=>+b.dataset.room))
      assert.deepEqual(drawn,drawn.toSorted((a,b)=>a-b))
      seen.push(...drawn)
    }
    assert.deepEqual(seen.sort((a,b)=>a-b),Array.from({length:338},(_,n)=>n))
    await press($('#landmarks [aria-controls=survey]'))
    await press($('#survey g[data-focus="46"] text'))
    assert.equal(await $('#rooms .located').getAttribute('data-room'),'46')
    await arrive(46,'秘仪 · 第三杯')
    // A travel close can release generated controls without losing the current room.
    const released=()=>page.waitForFunction(()=>!document.querySelector('#chart').open&&
      ['regions','rooms','landmarks','floors','routes','roomPicker','survey'].every(id=>!document.getElementById(id).firstChild))
    await released()
    await page.keyboard.press('m')
    await $('#chart[open] #rooms button:visible').first().waitFor()
    const signature=()=>page.evaluate(()=>[
      document.getElementById('chartTitle').textContent,
      document.querySelector('#rooms .here')?.dataset.room,
      ...Array.from(document.querySelectorAll('#rooms [data-room]'),b=>b.dataset.room),
      ...Array.from(document.getElementById('roomPicker').options,o=>o.value)])
    const prior=await signature()
    await page.evaluate(()=>{
      document.querySelector('#chart .close').click()
      document.getElementById('atlas').click() // The first close event is still queued.
    })
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
    assert(await $('#chart[open]').isVisible())
    assert.deepEqual(await signature(),prior)
    await page.keyboard.press('Escape')
    await released()
    await page.close()
  }
}finally{await browser.close()}
