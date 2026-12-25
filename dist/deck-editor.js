import {G,catalog,actual} from './rpg.js'
import {families,keys,disciplines,stylesOf,category,shadow} from './rules/katana-schools.js'
import {cardRule,usesHeat,finishTypes} from './combos.js'
import {html,action,face,paintedFace,retryCardArt,description,crest,cardTone,cardSource,ruleLine} from './card-view.js'
import {practice} from './practice.js'

const {cards}=catalog,A=G.arsenal
const names=(ids,fn)=>Object.fromEntries(ids.map(k=>[k,fn(k)]))
const options=o=>Object.entries(o).map(([k,v])=>'<option value="'+k+'">'+html(v)+'</option>').join('')
const tone=c=>'--tone:#'+cardTone(c).toString(16).padStart(6,'0')
const count=(list,id)=>list.filter(k=>k===id).length
const limit=(s,id)=>Math.min(s.souls.red[id]||0,G.deckRules.deckCopyLimit(cards[id]))
const same=(a,b)=>a.join()===b.join()
const role=c=>c.mantle?'魂卡':c.link?'换武':c.move?category(c.move):'旧藏'
const starter=A.starter
// First copies won since the last look at the library, kept in the save.
const isNew=(s,id)=>!!s.newCards?.includes(id)
const weapons=s=>s.campaignMode===A.chapter.mode?keys.filter(k=>s.loadouts[k]?.length):keys
const vents=c=>usesHeat(c.move)||c.move?.school==='lotus'&&!c.move.book

// Only the explicit save action writes a loadout. History belongs to this weapon.
export function deckDraft(s,family){
  const history=[s.loadouts[family].slice()]
  let cursor=0,base=history[0],kept
  function addReason(id){
    const c=cards[id],list=history[cursor]
    if(!A.fits(id,family))return c?.mantle?families[c.family]+'限定':'不可编入'
    if(G.chapterOne.cardAllowed(s,c)===false)return A.chapter.locked
    if(!s.souls.red[id])return s.campaignMode===A.chapter.mode?A.chapter.unavailable:c.mantle?'首胜'+G.forms.byBoss[c.mantle].lord+'解锁':'Lv.5 解锁'
    if(c.mantle&&list.some(k=>cards[k].mantle))return '只可编入 1 张魂卡'
    if(list.length>=30)return '牌组已满，先移出 1 张'
    if(count(list,id)>=limit(s,id))return '已达 '+limit(s,id)+' 张上限'
    return ''
  }
  function replace(next){
    if(same(next,history[cursor]))return
    history.splice(cursor+1,Infinity,next.slice())
    if(history.length>51)history.shift()
    cursor=history.length-1
  }
  return {
    get list(){return history[cursor]},
    get dirty(){return !same(history[cursor],s.loadouts[family])},
    get error(){return A.legal(s,history[cursor],family)},
    // [added, removed] against the saved deck. The same cards in another order play the same.
    get changes(){
      const left=s.loadouts[family].slice()
      const added=history[cursor].filter(id=>{
        const i=left.indexOf(id)
        if(i>=0)left.splice(i,1)
        return i<0
      })
      return [added.length,left.length]
    },
    get unsettled(){return kept!==history[cursor]&&this.changes.some(Boolean)},
    keep(){kept=history[cursor]},
    // A checkpoint rollback can put another saved deck underneath. An untouched or
    // now illegal draft moves on to it, and undo still returns the old list.
    follow(){
      const now=s.loadouts[family]
      if(same(now,base))return
      if(same(history[cursor],base)||A.legal(s,history[cursor],family))replace(now)
      base=now.slice()
    },
    get canUndo(){return cursor>0},
    get canRedo(){return cursor<history.length-1},
    addReason,replace,
    add(id){
      if(!addReason(id))replace([...history[cursor],id])
    },
    remove(id,index=history[cursor].lastIndexOf(id)){
      if(history[cursor][index]===id)replace(history[cursor].filter((_,i)=>i!==index))
    },
    undo(){if(cursor)cursor--},
    redo(){if(cursor+1<history.length)cursor++}
  }
}

function matches(c,group,draft){
  if(group==='all')return true
  if(group==='deck')return draft.includes(c.id)
  if(group==='link')return c.link
  if(group==='hot')return c.link?.keep
  if(group==='cold')return c.link&&!c.link.keep&&!c.link.reset
  if(group==='random')return c.link&&!c.link.family&&!c.link.reset
  if(group==='vent')return vents(c)
  if(group==='counter')return c.move?.counter
  if(group==='strong')return role(c)==='强攻'
  if(group==='starter')return starter(c)
  if(group==='finish')return c.move?.finish
  if(group==='lift')return c.move?.lift
  if(group==='support')return c.move&&!c.move.power&&!c.move.counter&&!c.move.finish&&!c.mantle
  return c.move?.school===group
}
const fold=x=>x.normalize('NFKC').toLowerCase().replace(/[·\s]/g,'')
export function deckLibrary(s,family,draft,{group='all',kind='all',query='',sort='default'}={}){
  const words=query.trim().split(/\s+/).map(fold).filter(Boolean)
  const owned=id=>s.souls.red[id]
  const ids=kind==='monster'?A.base.filter(id=>id.startsWith('monster_')&&owned(id)):
    kind==='soul'?[...G.forms.souls]:[...A.deckKeys(family),...catalog.arsenal.links,...G.forms.souls.filter(owned)]
      .filter(id=>A.fits(id,family)&&matches(cards[id],group,draft)&&matches(cards[id],kind,draft))
  const list=ids.filter(id=>{
    if(!G.chapterOne.cardAllowed(s,cards[id]))return false
    if(!words.length)return true
    const c=cards[id],rule=cardRule(c)
    const text=fold([c.name,c.school,c.rarity,role(c),c.move?.finish?'终结技':'',families[c.link?.family||c.family],description(c),
      rule?.label,rule?.chain,c.move?.lift?'浮空 挑空':''].join(' '))
    return words.every(w=>text.includes(w))
  })
  if(sort==='default'&&s.newCards)list.sort((a,b)=>isNew(s,b)-isNew(s,a))
  if(sort==='heat')list.sort((a,b)=>(cards[a].move?.heat??Infinity)-(cards[b].move?.heat??Infinity))
  if(sort==='count')list.sort((a,b)=>count(draft,b)-count(draft,a))
  if(sort==='new')list.sort((a,b)=>Number(draft.includes(a))-Number(draft.includes(b)))
  return list
}

function badge(c){
  const m=c.move
  if(c.mantle)return '魂'
  if(c.link)return c.link.reset?'轮回':c.link.keep?'热切':'冷切'
  if(!m)return c.rarity
  if(shadow(m))return cardRule(c).badge
  if(m.finish)return finishTypes[m.finish].badge
  if(m.counter)return '反击'
  return m.use?'排'+m.use:'+'+m.heat
}

// A tile is at most 128 CSS px wide (89 on phones), so the 320 px copies fill it on a
// 3.5x phone or 2.5x desktop. "321w" makes denser screens take the original, never a stretched copy.
// check-card-thumbs.mjs --write makes them; art without one falls back to the original.
export const small=src=>/^\.\/art\/[^/]+\.webp$/.test(src)&&!paintedFace(src)?src.replace('/art/','/art/small/'):''
function artSource(c,tiled=false){
  const src=face(c),painting=paintedFace(src),copy=small(src)
  if(painting)return 'crossorigin="anonymous" data-card-art="'+src+'" src="'+painting+'"'
  // Such dense screens already hold the original for the tile, so larger views use it too.
  const dense=devicePixelRatio>(innerWidth>960?2.5:3.59)
  if(!copy||dense&&!tiled)return 'src="'+src+'"'
  return 'data-card-art="'+src+'" '+(tiled?
    'sizes="(max-width:960px) 89px, 128px" srcset="'+copy+' 320w, '+src+' 321w" src="'+src+'"':
    'data-full="'+src+'" src="'+copy+'"')
}
// Larger views open with the small copy at once, then swap in the decoded original.
function sharpen(box){
  for(const image of box.querySelectorAll('img[data-full]')){
    const full=new Image(),src=image.dataset.full
    full.src=src
    full.decode().then(()=>{
      if(!image.isConnected)return
      delete image.dataset.cardArt
      image.src=src
    },()=>{})
  }
}

function tile(id,area,index,fresh){
  const c=cards[id],remove=area==='main',sample=area==='sample'
  const label=remove?'移出':'加入',name=html(c.name)
  return '<div class="deckTile" data-id="'+id+'" data-area="'+area+'" data-index="'+index+'" style="'+tone(c)+'">'+
    '<button class="deckFace" data-do="inspect '+id+'" aria-label="查看'+(fresh?'新卡 ':'')+name+'">'+
    '<img loading="lazy" decoding="async" '+artSource(c,!sample)+' alt="" draggable="false">'+
    '<i class="price'+(usesHeat(c.move)?' vent':'')+'">'+html(badge(c))+'</i>'+
    (remove||sample?'':'<i class="included"></i>')+'<strong>'+name+'</strong></button>'+
    (sample?'':'<button class="step" data-do="'+(remove?'minus ':'plus ')+id+'" aria-label="'+label+name+'">'+(remove?'−':'+')+'</button>')+'</div>'
}

function details(s,d,id){
  const c=cards[id],form=G.forms.byBoss[c.mantle],qty=count(d.list,id),owned=s.souls.red[id]||0
  const error=d.addReason(id),legacy=id.startsWith('monster_'),title=html(c.name)
  const skills=form?'<details class="origin"><summary>化身专属牌 · '+form.deck.length+' 张</summary><p>'+html(form.rule)+'</p>'+
    form.deck.map(k=>{const a=G.forms.skills[k];return '<p><b>'+html(a.name)+'</b>　'+html(cardRule(a).label)+'<br>'+html(description(a))+'</p>'}).join('')+'</details>':''
  return '<div class="detailScroll scroll" style="'+tone(c)+'"><div class="deckArt"><img '+artSource(c)+' alt="">'+
    '<span>'+html(c.rarity)+'</span>'+action('unpin','取消固定','releaseCard')+'</div><div class="cardText"><div class="cardHeading">'+(crest(c)||html(c.school||role(c)))+
    '<small>'+html(role(c))+'</small></div><h3>'+title+'</h3>'+ruleLine(cardRule(c))+
    '<p class="skillText">'+html(description(c))+'</p>'+cardSource(id)+skills+'</div></div>'+
    (legacy?'<div class="deckQty">魔物旧藏 · 持有 '+owned+' 张，不可编入</div>':
    '<div class="deckQty">'+action('minus '+id,'−','removeCopy',qty?'':'尚未编入')+
    '<div><b>'+(owned?'已编入 '+qty+' / '+limit(s,id):'尚未解锁')+'</b><small>'+html(error||'持有 '+owned+' 张')+'</small></div>'+
    action('plus '+id,'＋','addCopy',error)+'</div>')
}

const filters={all:'全部牌型',starter:'起手牌',strong:'强攻',finish:'终结技',lift:'浮空技',vent:'排热技',counter:'反击',support:'辅助',deck:'已编入',soul:'首领魂卡',monster:'魔物旧藏'}
const links={all:'全部换武',hot:'热切',cold:'冷切',random:'随机换武',deck:'已编入'}
const sortBy={default:'流派顺序',heat:'升温从低到高',count:'编入数量优先',new:'未编入优先'}
const icon='<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/></svg>'
const markup='<div class="deckBar deckHeading"><select id="weaponSlot" aria-label="编辑武器牌组" autofocus></select>'+
  '<select id="deckPreset" aria-label="载入预设"></select>'+action('arm','设为起手')+
  '<div class="deckActions">'+action('rules','规则')+action('drawTest','试抽')+action('practice','演武场')+action('apply','保存牌组','accent')+'</div></div>'+
  '<div class="deckLayout"><aside id="deckInspect" aria-label="卡牌详情"></aside>'+
    '<section class="deckMain" aria-label="当前牌组"><div class="deckHeading"><h3>当前牌组</h3><b id="deckCount"></b><span id="deckState"></span>'+
    '<div class="deckHistory">'+action('undo','撤销')+action('redo','重做')+action('reset','还原')+action('clear','清空')+'</div></div>'+
    '<div id="deckStats"></div><div class="deckGrid scroll" id="deckList" data-drop="main"></div>'+
    '<div id="deckStatus" role="status"></div></section>'+
    '<section class="deckLibrary" aria-label="卡库"><div class="deckHeading"><h3>卡库</h3><b id="librarySize"></b>'+
    '<label class="findCard">'+icon+'<input id="deckSearch" type="search" aria-label="搜索卡名或效果" placeholder="搜索卡名或效果" autocomplete="off"></label></div>'+
    '<div id="deckChips"></div><div class="deckFilters"><select id="deckFilter" aria-label="筛选卡牌"></select>'+
    '<select id="deckOrder" aria-label="排序">'+options(sortBy)+'</select>'+action('unfilter','重置筛选')+'</div>'+
    '<div class="deckGrid scroll" id="cardLibrary" data-drop="library"></div></section></div>'+
  '<dialog id="deckPopup" aria-labelledby="popupHeading"></dialog>'

export function createDeckEditor(trip,refresh,train,rules){
  const s=trip.state, drafts=new Map(), viewed=new Set()
  let family,previousWeapon,settle,generation=trip.runGeneration
  function unsettled(){
    // The phone title reuses the same state object after a confirmed erase.
    // Never carry drafts, kept flags or undo stacks into the next character.
    if(generation!==trip.runGeneration){
      drafts.clear();viewed.clear();family=previousWeapon=undefined;generation=trip.runGeneration
    }
    for(const d of drafts.values())d.follow()
    for(const [key,d] of drafts)if(d.unsettled)return key
  }
  const waiting=k=>deckLibrary(s,k,[]).some(id=>isNew(s,id)&&!viewed.has(id))
  const hasNew=()=>!!s.newCards&&weapons(s).some(waiting)
  // The satchel calls this once a visit is over, like its own marks on gear.
  function finishVisit(){
    if(generation===trip.runGeneration)for(const at of [s,s.checkpoint])if(at?.newCards){
      at.newCards=at.newCards.filter(id=>!viewed.has(id))
      if(!at.newCards.length)delete at.newCards
    }
    viewed.clear()
  }
  function mount(root){
    unsettled()
    root.addEventListener('error',retryCardArt,true)
    root.innerHTML=markup
    const q=sel=>root.querySelector(sel),button=type=>q('[data-do="'+type+'"]')
    const popup=q('#deckPopup'),inspect=q('#deckInspect'),main=q('#deckList'),library=q('#cardLibrary')
    const search=q('#deckSearch'),filter=q('#deckFilter'),order=q('#deckOrder'),slot=q('#weaponSlot'),preset=q('#deckPreset')
    const status=q('#deckStatus'),chips=q('#deckChips')
    let draft,selected,drag,trial,group,shown=[],leave
    const compact=()=>matchMedia('(max-width:1130px), (max-height:550px) and (orientation:landscape)').matches
    const showStatus=(text,warn=false)=>{
      status.textContent=text
      status.classList.toggle('bad',!!warn)
    }
    const available=(type,why)=>{
      const btn=button(type)
      btn.disabled=!!why
      btn.title=why||''
    }
    function load(key){
      family=key
      if(!drafts.has(key))drafts.set(key,deckDraft(s,key))
      draft=drafts.get(key)
      const styles=names(stylesOf(key),k=>disciplines[k].name)
      const groups={all:'全部',...styles,link:'换武'}
      chips.innerHTML=Object.entries(groups).map(([k,name])=>{
        const c=disciplines[k]&&cards[disciplines[k].cards[0]]
        return '<button data-do="filter '+k+'" aria-label="'+html(name)+'" style="'+(c?tone(c):'--tone:var(--gold)')+'">'+(c?crest(c):name)+'</button>'
      }).join('')
      group='all'
      filter.innerHTML=options(filters)
      preset.innerHTML='<option value="" disabled>自选牌组</option>'+options({mixed:'预设 · 混搭',...names(Object.keys(styles),k=>'预设 · '+styles[k])})
      search.value=''
      order.value='default'
      const news=deckLibrary(s,key,draft.list).filter(id=>isNew(s,id))
      news.forEach(id=>viewed.add(id))
      selected=news[0]||draft.list[0]||A.deckKeys(key)[0]
      inspect.classList.remove('pinned')
      paint()
      library.scrollTop=main.scrollTop=0
    }

    function highlight(){
      for(const t of root.querySelectorAll('.deckTile'))t.classList.toggle('chosen',t.dataset.id===selected)
    }
    function preview(id,force=false){
      if(!force&&id===selected)return
      selected=id
      highlight()
      const panel=popup.open&&popup.dataset.kind==='inspect'?q('.popupDetail'):inspect
      const keep=panel.dataset.id===id
      const y=keep?panel.querySelector('.detailScroll').scrollTop:0
      const open=keep?[...panel.querySelectorAll('details')].map(el=>el.open):[]
      panel.dataset.id=id
      panel.innerHTML=details(s,draft,id)
      sharpen(panel)
      panel.querySelectorAll('details').forEach((el,i)=>el.open=!!open[i])
      if(y)panel.querySelector('.detailScroll').scrollTop=y
      for(const [cls,text] of [['.removeCopy','移出'],['.addCopy','加入']])panel.querySelector(cls)?.setAttribute('aria-label',text+cards[id].name)
    }
    function reorderLibrary(ids){
      if(!ids.length||ids.length!==shown.length)return false
      const byId=new Map([...library.children].map(el=>[el.dataset.id,el]))
      const next=ids.map(id=>byId.get(id))
      if(next.includes(undefined)||new Set(next).size!==ids.length)return false
      // Move the same faces in physical (and keyboard) order; no offscreen cache.
      next.forEach((el,i)=>{el.dataset.index=i})
      library.replaceChildren(...next)
      return true
    }
    function browse(reset=false,resort=false){
      // Compact cards open a dialog. Keep the original scroll timing for desktop hover previews.
      const kind=filter.value,deferScroll=reset&&compact()
      const ids=deckLibrary(s,family,draft.list,{group,kind,query:search.value,sort:order.value})
      q('#librarySize').textContent=ids.length
      for(const btn of chips.children)btn.setAttribute('aria-pressed',btn.dataset.do==='filter '+group)
      if(!same(shown,ids)||!library.children.length){
        if(!resort||!reorderLibrary(ids)){
          const top=deferScroll?0:library.scrollTop
          library.innerHTML=ids.map((id,i)=>tile(id,'library',i,isNew(s,id))).join('')||
            '<div class="emptyDeck">没有符合条件的卡牌'+action('unfilter','清除筛选')+'</div>'
          if(!deferScroll)library.scrollTop=top
        }
        shown=ids
      }
      if(reset){
        if(!deferScroll)library.scrollTop=0
        inspect.classList.remove('pinned')
        if(ids.length&&!ids.includes(selected))preview(ids[0])
      }
      for(const el of library.querySelectorAll('.deckTile')){
        const id=el.dataset.id,why=draft.addReason(id),n=count(draft.list,id)
        const step=el.querySelector('.step')
        step.disabled=!!why
        step.title=why||'加入'+cards[id].name
        step.hidden=kind==='monster'
        el.draggable=!why
        el.classList.toggle('locked',!s.souls.red[id]||kind==='soul'&&!A.fits(id,family))
        el.classList.toggle('chosen',id===selected)
        const mark=el.querySelector('.included'),fresh=!n&&isNew(s,id)
        mark.textContent=n?'×'+n:fresh?'新':''
        mark.classList.toggle('fresh',fresh)
      }
      if(deferScroll)library.scrollTop=0
    }
    function problem(){
      const n=draft.list.length
      return n<20?'还需加入 '+(20-n)+' 张才能保存':draft.error
    }
    function paint(message='',edit,index){
      const list=draft.list,error=draft.error,n=list.length,equipped=A.equipped(s)
      slot.innerHTML=options(names(weapons(s),k=>families[k]+(k===equipped?' · 起手':'')+(k!==family&&s.newCards&&waiting(k)?' · 新卡':'')+(drafts.get(k)?.dirty?' *':'')))
      slot.value=family
      preset.value=A.preset(s,family,list)
      button('arm').hidden=equipped===family
      available('arm',draft.dirty?'请先保存这套牌组':error)
      available('apply',error||(!draft.dirty?'已保存':''))
      available('reset',!draft.dirty?'未改动':'')
      available('clear',!n?'牌组已空':'')
      available('undo',draft.canUndo?'':'暂无操作')
      available('redo',draft.canRedo?'':'暂无操作')
      const training=G.chapterOne.active(s)?'闯关档的演武场在击败绯月后开放':error
      available('practice',training)
      available('drawTest',training)
      q('#deckCount').innerHTML=n+'<small> / 30</small>'
      q('#deckCount').classList.toggle('bad',!!error)
      q('#deckState').textContent=draft.dirty?'未保存':'已保存'
      q('#deckState').classList.toggle('unsaved',draft.dirty)
      const group=c=>c.link?'换武':c.mantle?'魂卡':c.move?.finish?'终结':starter(c)?'起手':c.move?.power?role(c)==='强攻'?'强攻':'攻击':'辅助'
      const stats={起手:0,强攻:0,终结:0,辅助:0,换武:0}
      for(const id of list){const k=group(cards[id]);stats[k]=(stats[k]||0)+1}
      q('#deckStats').innerHTML=Object.entries(stats).map(([k,v])=>'<span>'+k+' <b>'+v+'</b></span>').join('')
      // A one-card edit need not discard the other card faces, images or focus targets.
      // Use the full render for bulk changes and transitions into/out of the empty state.
      if(edit==='plus'&&n>1){
        main.insertAdjacentHTML('beforeend',tile(list[n-1],'main',n-1))
        main.lastElementChild.draggable=true
      }else if(edit==='minus'&&n){
        main.children[index].remove()
        for(let i=index;i<n;i++)main.children[i].dataset.index=i
      }else{
        const top=main.scrollTop
        main.innerHTML=list.map((id,i)=>tile(id,'main',i)).join('')||
          '<div class="emptyDeck">从卡库加入卡牌，或载入预设</div>'
        for(const t of main.querySelectorAll('.deckTile'))t.draggable=true
        main.scrollTop=top
      }
      browse()
      preview(selected,true)
      const hint=problem()||
        (!stats.起手?'缺少起手牌':!stats.换武&&!G.chapterOne.active(s)?'没有换武牌':n===30?'已满 30 张，移出后可加入新牌':'')
      showStatus(error?hint:message||hint,error)
      if(!status.textContent)status.innerHTML='20–30 张 · 点卡查看 · ＋ / − 编辑<span>，也可双击或拖动</span>'
      trial=null
    }

    function dialog(kind,title,body){
      popup.dataset.kind=kind
      popup.innerHTML='<div class="deckHeading"><h3 id="popupHeading">'+html(title)+'</h3>'+(kind==='leave'?'':action('dismiss','关闭 ×'))+'</div>'+body
      if(!popup.open)popup.showModal()
    }
    // Fights use the saved deck, so a changed one is decided on before the menu closes.
    settle=done=>{
      const key=unsettled()
      if(!key)return done()
      if(key!==family)load(key)
      leave=done
      const why=problem(),[added,removed]=draft.changes
      const edits=[added&&'加入 '+added+' 张',removed&&'移出 '+removed+' 张'].filter(Boolean).join('，')
      dialog('leave',families[key]+'牌组'+(why?'还不能保存':'还没保存'),
        '<p>'+html(edits+'。'+(why?why.replace(/。$/,'')+'。':'不保存的话，')+'战斗仍用原来的牌组。')+'</p><p data-save-error role="alert" hidden></p><div class="deckFooter">'+action('settle drop','放弃修改')+
        (why?action('settle keep','留作草稿')+action('dismiss','继续编辑','accent'):
          action('dismiss','继续编辑')+action('settle save','保存并关闭','accent'))+'</div>')
      popup.querySelector('.accent').focus({preventScroll:true})
    }
    function testHand(){
      if(draft.error)return
      trial??=practice(s,family,draft.list)
      trial.deal(true)
      const state=trial.state
      const sample=state.battle.hand.map(uid=>actual(G.definition(state,uid)))
      dialog('test','试抽 · '+families[family]+'起手', '<div class="sampleHand">'+sample.map((id,i)=>tile(id,'sample',i)).join('')+
        '</div><div id="sampleInfo" class="scroll"></div><div class="deckFooter">使用当前草稿，不写入存档'+action('drawTest','再抽一次','accent')+'</div>')
      sharpen(popup)
      inspectSample(sample[0])
    }
    function inspectSample(id){
      const c=cards[id]
      q('#sampleInfo').innerHTML='<b>'+html(c.name)+'</b>'+ruleLine(cardRule(c))+'<p>'+html(description(c))+'</p>'
      q('#sampleInfo').scrollTop=0
      for(const t of popup.querySelectorAll('.deckTile'))t.classList.toggle('chosen',t.dataset.id===id)
    }
    function change(type,id,index){
      const before=draft.list
      if(type==='plus'||type==='minus'){
        const why=type==='plus'?draft.addReason(id):''
        if(why){showStatus(why,true);return}
        selected=id
        if(type==='plus')draft.add(id)
        else draft.remove(id,index)
      }else if(type==='preset')draft.replace(id==='mixed'?A.mixed[family]:A.presets[id])
      else if(type==='clear')draft.replace([])
      else if(type==='reset')draft.replace(s.loadouts[family])
      else if(type==='undo')draft.undo()
      else if(type==='redo')draft.redo()
      if(before===draft.list)return
      inspect.classList.remove('pinned')
      if(!id||type==='preset')selected=draft.list[0]||A.deckKeys(family)[0]
      const focus=document.activeElement,control=focus?.dataset.do
      const inMain=main.contains(focus)
      const msg=type==='preset'?'预设已载入，保存后生效':type==='reset'?'已还原到上次保存':type==='undo'?'已撤销':type==='redo'?'已重做':
        id&&draft.list.length<30?(type==='plus'?'已加入':'已移出')+'「'+cards[id].name+'」 · 现有 '+count(draft.list,id)+' 张':''
      paint(msg,type,type==='minus'?(index??before.lastIndexOf(id)):undefined)
      if(type==='plus')main.scrollTop=main.scrollHeight
      if(inMain&&main.querySelector('.step'))main.children[Math.min(index??0,draft.list.length-1)].querySelector('.step').focus({preventScroll:true})
      else if(control&&!focus.isConnected)(popup.open?popup:root).querySelector('[data-do="'+control+'"]')?.focus({preventScroll:true})
    }
    function commit(type){
      if(draft.error||type==='arm'&&draft.dirty)return
      const save=type==='apply'
      const r=trip.dispatch(save?{type:'weaponDeck',family,cards:draft.list,persist:true}:{type:'armWeapon',family})
      if(!r.ok){
        showStatus(r.reason,true)
        const alert=popup.open&&popup.querySelector('[data-save-error]')
        if(alert){alert.textContent=r.reason;alert.hidden=false}
        return false
      }
      draft.follow()
      previousWeapon=A.equipped(s)
      refresh()
      paint(save?'已保存'+families[family]+'牌组':'已将'+families[family]+'设为起手武器')
      return true
    }

    popup.onclose=()=>{
      if(popup.open)return
      popup.replaceChildren()
      if(popup.dataset.kind==='inspect')preview(selected,true)
    }
    slot.onchange=()=>load(slot.value)
    preset.onchange=()=>change('preset',preset.value)
    search.oninput=()=>browse(true)
    order.onchange=()=>browse(true,true)
    filter.onchange=()=>{
      if(['soul','monster'].includes(filter.value))group='all'
      browse(true)
    }
    root.onkeydown=e=>{
      if(e.isComposing)return
      if(popup.open){
        // Chrome may close both dialogs on one Escape when no tap came in between.
        if(e.key==='Escape'){e.preventDefault();popup.close()}
        return
      }
      if((e.ctrlKey||e.metaKey)&&e.code==='KeyS'){
        e.preventDefault()
        if(!button('apply').disabled)commit('apply')
        return
      }
      if(e.target===search){
        if(e.key==='Escape'&&search.value){e.preventDefault();search.value='';browse(true)}
        return
      }
      if((e.ctrlKey||e.metaKey)&&['KeyZ','KeyY'].includes(e.code)){
        e.preventDefault()
        change(e.shiftKey||e.code==='KeyY'?'redo':'undo')
      }
      if(e.key==='/'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();search.focus()}
    }
    root.onclick=e=>{
      e.stopPropagation()
      if(e.target===popup){
        if(popup.dataset.kind==='leave')return // the second tap of a double tap on 关闭
        const r=popup.getBoundingClientRect()
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)popup.close()
        return
      }
      const btn=e.target.closest('button[data-do]')
      if(!btn||btn.disabled)return
      const [type,id]=btn.dataset.do.split(' '),t=btn.closest('.deckTile')
      if(type==='dismiss')return popup.close()
      if(type==='settle'){
        if(id==='save'){if(!commit('apply'))return}
        else if(id==='drop')change('reset')
        else draft.keep()
        popup.close()
        settle(leave)
        return
      }
      if(type==='unpin')return inspect.classList.remove('pinned')
      if(type==='rules')return dialog('rules','组牌与战斗规则','<div class="scroll locker">'+rules()+'</div>')
      if(type==='filter'||type==='unfilter'){
        const kind=filter.value
        if(!id){search.value='';order.value='default'}
        group=id||'all'
        const choices=group==='link'?links:filters
        filter.innerHTML=options(choices)
        if(id&&choices[kind]&&!['soul','monster'].includes(kind))filter.value=kind
        return browse(true)
      }
      if(type==='inspect'){
        if(t.dataset.area==='sample')return inspectSample(id)
        if(compact()){
          dialog('inspect','卡牌详情','<div class="popupDetail"></div>')
          preview(id,true)
        }else if(e.detail===2)change(t.dataset.area==='main'?'minus':'plus',id,+t.dataset.index)
        else{inspect.classList.toggle('pinned',selected!==id||!inspect.classList.contains('pinned'));preview(id)}
        return
      }
      if(type==='drawTest')return testHand()
      if(type==='practice'){if(!draft.error)train(family,draft.list.slice());return}
      if(type==='apply'||type==='arm')return commit(type)
      change(type,id,t?+t.dataset.index:undefined)
    }
    root.onpointerover=e=>{
      const tile=e.target.closest('.deckTile')
      if(!inspect.classList.contains('pinned')&&!drag&&!popup.open&&tile&&!compact()&&e.pointerType==='mouse')preview(tile.dataset.id)
    }
    root.onfocusin=e=>{
      const tile=e.target.closest('.deckTile')
      if(!popup.open&&tile&&!compact()&&e.target.matches(':focus-visible'))preview(tile.dataset.id)
    }
    root.ondragstart=e=>{
      const t=e.target.closest('.deckTile')
      if(!t?.draggable||popup.open){e.preventDefault();return}
      drag=t.dataset
      e.dataTransfer.effectAllowed='copyMove'
      e.dataTransfer.setData('text/plain',cards[drag.id].name)
      ;(drag.area==='main'?library:main).classList.add('dropHere')
    }
    const clearDrag=()=>{drag=null;main.classList.remove('dropHere');library.classList.remove('dropHere')}
    root.ondragend=clearDrag
    root.ondragover=e=>{
      if(!drag||!e.target.closest('.dropHere'))return
      e.preventDefault()
      e.dataTransfer.dropEffect=drag.area==='main'?'move':'copy'
    }
    root.ondrop=e=>{
      if(!drag||!e.target.closest('.dropHere'))return
      e.preventDefault()
      const {area,id,index}=drag
      clearDrag()
      change(area==='main'?'minus':'plus',id,+index)
    }
    const equipped=A.equipped(s)
    if(equipped!==previousWeapon)family=equipped
    previousWeapon=equipped
    load(family)
  }
  return Object.assign(mount,{unsettled,hasNew,finishVisit,settle:done=>settle(done)})
}
