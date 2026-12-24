// 语言选择跨刷新、跨模式、跨次打开都要留住；手机竖屏提示在标题页载入前就得用对语言。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read=name=>readFileSync(new URL('./dist/'+name,import.meta.url),'utf8')
const game=read('game.js').split('\n'),line=s=>{const l=game.filter(v=>v.trim().startsWith(s));assert.equal(l.length,1,s);return l[0]}
const plain=name=>read(name).replace(/^import .*\n/gm,'').replace(/^export /gm,'')
const key='eclipse.moonlit.language'

// 打开一页：真实的 language.js，加上 game.js 里读语言和语言键那两行。
function open(href,saved,blocked=false){
  const page={href,saved,state:{kept:1}},button={}
  const context={
    URL,URLSearchParams,$:()=>button,localize(){},compactHUD(){},
    location:{get href(){return page.href},get search(){return new URL(page.href).search}},
    history:{get state(){return page.state},replaceState(state,_,url){page.state=state;page.href=String(url)}},
    localStorage:{getItem(k){assert.equal(k,key);if(blocked)throw Error('blocked');return page.saved??null},
      setItem(k,v){assert.equal(k,key);if(blocked)throw Error('blocked');page.saved=v}}
  }
  page.english=runInNewContext(plain('language.js')+'\nconst params=new URLSearchParams(location.search)\n'+
    line("let cn=")+'\n'+line("$('language').onclick=")+'\n;()=>!cn',context)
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
