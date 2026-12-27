// 语言选择跨刷新、跨模式、跨次打开都要留住；手机竖屏提示在标题页载入前就得用对语言。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {saveSlot} from './dist/save-slots.js'
import {runInNewContext} from 'node:vm'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
const game=read('game.js').split('\n'),line=s=>{const l=game.filter(v=>v.trim().startsWith(s));assert.equal(l.length,1,s);return l[0]}
const campaignURL=read('game.js').match(/^function campaignURL\(.*?^}/ms)[0]
const plain=name=>read(name).replace(/^import .*\n/gm,'').replace(/^export /gm,'')
const key='eclipse.moonlit.language'

// 打开一页：真实的 language.js，加上 game.js 里读语言和语言键那两行。
function open(href,saved,blocked=false,readOnly=false){
  const page={href,saved,state:{kept:1},writes:0},button={}
  const context={
    URL,URLSearchParams,$:()=>button,localize(){},compactHUD(){},
    location:{get href(){return page.href},get search(){return new URL(page.href).search}},
    history:{get state(){return page.state},replaceState(state,_,url){page.state=state;page.href=String(url)}},
    localStorage:{getItem(k){assert.equal(k,key);if(blocked)throw Error('blocked');return page.saved??null},
      setItem(k,v){assert.equal(k,key);if(blocked||readOnly)throw Error('blocked');page.saved=v;page.writes++}}
  }
  page.english=runInNewContext(plain('language.js')+'\nconst params=new URLSearchParams(location.search)\n'+
    line("let cn=")+'\n'+line("$('language').onclick=")+'\n;()=>!cn',context)
  page.route=runInNewContext(campaignURL+'\n;campaignURL',context)
  page.press=()=>button.onclick()
  page.context=context
  return page
}
const root='https://moon.test/'
assert.equal(open(root).english(),false,'第一次来仍是中文')
let page=open(root)
page.press()
assert.equal(page.english(),true)
assert.equal(open(page.href,page.saved).english(),true,'刷新')
assert.equal(open(root,page.saved).english(),true,'下次直接打开')
assert.deepEqual(page.state,{kept:1},'不丢历史状态')
// 换模式的链接会带 lang=en；之后按「中文」，刷新不能退回英文。
page=open(root+'?mode=challenge&lang=en',page.saved)
page.press()
assert.equal(page.href,root+'?mode=challenge','只改语言，不动其他参数')
assert.equal(open(page.href,page.saved).english(),false)
assert.equal(open(root,page.saved).english(),false)
// 分享链接写明的语言优先，但只看一次链接不会改掉玩家的选择。
assert.equal(open(root+'?lang=en','zh').english(),true)
assert.equal(open(root+'?lang=zh-CN','en').english(),false)
assert.equal(open(root+'?lang=en','zh').saved,'zh')
// 浏览器禁止存储时不报错，刷新仍由地址留住。
page=open(root,undefined,true);page.press()
assert.equal(open(page.href,undefined,true).english(),true)

// Follow the actual title link, not a hand-constructed destination; never save the link's language.
for(const [value,saved,english] of [['zh','en',false],['en','zh',true],['zh-CN','en',false],['other','en',false],['','en',false],[null,'en',true],[null,null,false]]){
  const source=open(root+(value===null?'':'?lang='+value),saved)
  for(const mode of ['all-cards','challenge'])for(const manage of [false,true]){
    const url=new URL(source.route(mode,manage),root)
    assert.equal(url.pathname,manage?'/save/':'/')
    assert.equal(url.searchParams.get('mode'),mode==='challenge'?'challenge':null)
    assert.equal(url.searchParams.get('lang'),value,'保留临时语言，不把存储偏好变成链接覆盖')
    assert.equal(open(url.href,saved).english(),english)
    assert.equal(source.writes,0)
  }
}
// If storage can still be read but a write fails, a manual Chinese choice must survive a refresh too.
const readOnly=open(root+'?lang=en&test=keep#kept','en',false,true)
readOnly.press()
assert.equal(readOnly.saved,'en')
assert.equal(new URL(readOnly.href).hash,'#kept')
assert.equal(open(readOnly.href,readOnly.saved).english(),false)
assert.equal(new URL(readOnly.route('challenge'),root).searchParams.get('lang'),'zh')

// Run the standalone manager's real startup, including its warning/focus and return link.
const current=saveSlot('challenge'),legacy='eclipse.moonlit.rpg.v6',retired='eclipse.moonlit.rpg.v7'
function manager(href,saved,{entries=[[current,'current challenge progress']],blocked=false}={}){
  const slots=new Map([[key,saved],...entries]),changes=[]
  const nodes=new Map(),el=id=>nodes.get(id)??nodes.set(id,{focus(){},querySelector:()=>el('image')}).get(id)
  const context={URL,URLSearchParams,location:new URL(href),document:{getElementById:el,body:{dataset:{page:'save'}},documentElement:{}},
    addEventListener(){},localStorage:{getItem(k){if(blocked)throw Error('blocked');return slots.get(k)??null},
      setItem(k,v){changes.push(['set',k]);slots.set(k,v)},removeItem(k){changes.push(['remove',k]);slots.delete(k)}}}
  runInNewContext(plain('save-slots.js')+'\n'+plain('language.js')+'\n'+plain('save/manager.js').replaceAll('import.meta.url',JSON.stringify(root+'save/manager.js')),context)
  assert.deepEqual(changes,[],'打开存档管理页不得改动任何存档、备份或偏好')
  return {slots,remove:el('eraseSave'),lang:context.document.documentElement.lang,
    get title(){return el('saveTitle').textContent},get detail(){return el('saveStatus').textContent},back:new URL(el('keepSave').href)}
}
for(const [query,saved,lang,title] of [['','en','en','Challenge · Delete this local save?'],['&lang=zh','en','zh-CN','闯关档 · 删除本机存档？'],['&lang=en','zh','en','Challenge · Delete this local save?'],['',null,'zh-CN','闯关档 · 删除本机存档？']]){
  const v=manager(root+'save/?mode=challenge'+query,saved)
  assert.equal(v.title,title);assert.equal(v.lang,lang);assert.equal(v.slots.get(key),saved);assert.equal(v.remove.hidden,false)
  assert.equal(v.back.pathname,'/');assert.equal(v.back.search,'?mode=challenge'+query)
}
// Confirming deletion removes this mode's current slot and backup, not its legacy or the other mode.
const keep=[[legacy+'.challenge','v6 progress'],[legacy+'.challenge.backup','v6 backup'],
  ...['','workshop-ruins-preview:','workshop-ruins-preview-v2:'].flatMap(prefix=>
    ['', '.backup','.challenge','.challenge.backup'].map(suffix=>[prefix+retired+suffix,'old archive '+prefix+suffix])),
  [saveSlot('all-cards'),'other progress'],[saveSlot('all-cards')+'.backup','other backup']]
const live=manager(root+'save/?mode=challenge','en',{entries:[...keep,[current,'current progress'],[current+'.backup','current backup']]})
assert.equal(live.remove.hidden,false);live.remove.onclick()
assert.equal(live.title,'Challenge · Save deleted');assert.equal(live.remove.hidden,true)
assert.deepEqual(live.slots,new Map([[key,'en'],...keep]))

// A v6 or v7 primary OR a backup alone is evidence of an incompatible save.
// The manager must not offer to erase it here or migrate it: the separately tested
// campaign-entry consent screen is the only place to authorize retired v7 cleanup.
for(const oldVersion of [legacy,retired])for(const mode of ['challenge','all-cards'])for(const suffix of ['','.backup'])for(const lang of ['zh','en']){
  const other=saveSlot(mode==='challenge'?'all-cards':'challenge'),oldKey=oldVersion+(mode==='challenge'?'.challenge':'')+suffix
  const entries=[[oldKey,'unchanged old bytes'],[other,'other progress']]
  const v=manager(root+'save/?mode='+mode,lang,{entries})
  const en=lang==='en',name=mode==='challenge'?(en?'Challenge':'闯关档'):(en?'All Cards':'全卡档')
  assert.equal(v.title,name+' · '+(en?'Incompatible save':'存档不兼容'))
  assert.equal(v.detail,en?'Old saves have not been deleted here. Return to the title to check for incompatible retired saves before entering the game.':'此处没有删除旧档。请返回标题页，进入游戏前检查不兼容的已停用存档。')
  assert.equal(v.remove.hidden,true);assert.deepEqual(v.slots,new Map([[key,lang],...entries]))
}
// Preview-only archives are also never removed by the current-save manager.
for(const prefix of ['workshop-ruins-preview:','workshop-ruins-preview-v2:'])for(const mode of ['challenge','all-cards'])for(const suffix of ['', '.backup'])for(const lang of ['zh','en']){
  const other=saveSlot(mode==='challenge'?'all-cards':'challenge'),oldKey=prefix+retired+(mode==='challenge'?'.challenge':'')+suffix
  const entries=[[oldKey,'unchanged preview bytes'],[other,'other progress']]
  const v=manager(root+'save/?mode='+mode,lang,{entries})
  assert.equal(v.remove.hidden,true);assert.deepEqual(v.slots,new Map([[key,lang],...entries]))
}
const denied=manager(root+'save/?mode=challenge&lang=en','zh',{blocked:true})
assert.equal(denied.title,'Challenge · Cannot read saves')
const deniedZH=manager(root+'save/?mode=challenge',null,{blocked:true})
assert.equal(deniedZH.title,'闯关档 · 无法读取存档')

// 竖着拿手机打开：旋转提示早于游戏模块出现，也要用记住的语言。
function rotation(href,saved){
  const nodes=new Map(),el=id=>nodes.get(id)??nodes.set(id,{id,open:false,showModal(){this.open=true},addEventListener(){},dispatchEvent(){},contains:()=>false}).get(id)
  const context=open(href,saved).context
  Object.assign(context,{
    navigator:{userAgent:'iPhone'},screen:{width:360,height:640},innerWidth:360,Event:class{},
    matchMedia:()=>({matches:true,addEventListener(){}}),
    document:{getElementById:el,addEventListener(){},body:{classList:{contains:()=>false}},documentElement:{lang:'en'}}
  })
  context.window={addEventListener(){}}
  runInNewContext(plain('phone-rotation.js'),context)
  assert(el('phoneRotation').open)
  return el('rotationTitle').textContent
}
assert.equal(rotation(root),'请横屏游玩')
assert.equal(rotation(root,'en'),'Rotate to landscape')
assert.equal(rotation(root+'?lang=en'),'Rotate to landscape')
console.log('语言：刷新、换模式、下次打开和竖屏提示都沿用玩家的选择。')
