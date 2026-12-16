import {G,cards,families,ruleText,disciplines} from './katana-schools.js'
import {castellans} from './castellans.js'

// A form is a single-turn deck of twenty different cards. The underlying
// weapon piles stay in the battle, including their physical copy ids.
const cut=(name,heat,power,f={})=>({name,heat,power,...f})
const veil=(name,use,f)=>({name,heat:0,use,...f})
const end=(name,finish,power,f)=>cut(name,finish==='fixed'?100:0,power,{finish,gate:60,...f})
const forms=[
  ['katana','绯月','狐火','命中叠狐火，最多9枚。引燃每枚追加伤害。',[
    cut('狐步',9,45,{hits:2}),cut('赤尾扫',12,84,{all:true}),cut('萤爪',11,35,{hits:3}),cut('月隐',10,76,{draw:1}),
    veil('灯笼阵',10,{focus:30,draw:1}),cut('踏雪',13,51,{hits:2,lift:2}),cut('三尾',15,46,{hits:3,when:'air',plus:23}),
    cut('点灯',13,73,{ignite:25}),veil('狐面',15,{shield:100}),cut('天狗火',17,45,{hits:4}),
    cut('胧车',14,100,{lift:2,all:true}),cut('红莲灯',18,133,{ignite:36,gate:25}),veil('魅惑',20,{mark:46}),
    cut('分身',16,39,{hits:5}),cut('狐嫁雨',18,48,{hits:3,all:true}),cut('火舞',12,84,{draw:1,when:'air',plus:63}),
    cut('夜行',21,65,{hits:4,gate:32}),veil('夜明',20,{focus:50,cooling:48}),
    end('九尾焚天','limit',328,{ignite:78}),end('绯月梦轮','use',285,{ignite:63,all:true})
  ]],
  ['greatsword','幽骑','冲势','突进与折返交替积冲势，最多4层。冲决时每层返还40%护盾。',[
    cut('策马',12,96,{ride:1}),cut('勒缰',10,94,{ride:-1,shield:40}),cut('冲锋',14,126,{ride:1}),cut('回刃',13,65,{ride:-1,hits:2}),
    veil('战旗',10,{shield:92,flag:'gold'}),cut('疾驰',13,105,{ride:1,draw:1}),cut('折戟',15,106,{ride:-1,all:true}),
    cut('践踏',15,146,{ride:1,lift:2}),veil('拒马',15,{mark:42,ride:-1}),cut('斩旗',17,142,{rush:51,gate:20}),
    cut('回身斩',15,136,{ride:-1,when:'air',plus:69}),cut('破阵',17,134,{ride:1,all:true}),veil('拦缰',15,{ride:-1,shield:110}),
    cut('断桥',18,165,{gate:30,rush:71,all:true}),cut('飞骑',16,93,{hits:2,ride:1}),cut('还鞘',11,107,{ride:-1,focus:22}),
    cut('王旗坠',23,222,{gate:46,rush:80}),veil('铁衣',20,{shield:160,cooling:36}),
    end('百骑奔流','fixed',510,{rush:146,all:true}),end('无首行刑','use',476,{rush:155})
  ]],
  ['hammer','霜冠','钟声','每第三张化身攻击敲钟，伤害提高65%，获得80%护盾。',[
    cut('晨祷',11,95,{shield:46}),cut('唱名',12,87,{draw:1}),cut('钟摆',14,116,{all:true}),cut('圣槌',13,106,{shield:37}),
    veil('封霜',10,{shield:116}),cut('晚祷',12,90,{focus:32}),cut('石像鸣',16,146,{spend:45}),
    cut('忏悔',14,67,{hits:2}),veil('洗礼',15,{heal:4,shield:62}),cut('颂歌',15,111,{all:true,shield:58}),
    cut('寒星',15,49,{hits:3}),cut('碎冰钟',19,160,{gate:30,spend:60}),veil('缄默',18,{mark:47,slow:36}),
    cut('守夜',10,94,{draw:1}),cut('宣谕',15,120,{lift:1,all:true}),cut('落锤',20,150,{gate:20,when:'air',plus:112}),
    cut('白银祷文',17,133,{all:true,when:'guard',plus:67}),veil('终祷',24,{shield:195,focus:36}),
    end('末世钟声','fixed',566,{spend:100,all:true}),end('极夜弥撒','use',586,{when:'guard',plus:174})
  ]],
  ['special','紫微','星轨','星光就绪时用摘星招式，额外回响上一击的50%，补正恢复15%。',[
    cut('指北',10,86,{star:1}),cut('展卷',11,94,{star:2,draw:1}),cut('星图',13,102,{all:true,star:1}),cut('占兆',9,83,{draw:1}),
    veil('星仪',10,{star:1,focus:28}),cut('坠星',13,106,{when:'star',plus:102}),cut('星纹',11,48,{hits:2,star:1}),
    cut('紫微斗数',16,113,{when:'star',plus:141,all:true}),veil('逆读',16,{draw:2,star:1}),cut('星群',17,48,{hits:3,when:'star',plus:56}),
    cut('空白页',12,90,{echo:42}),cut('飞页',15,76,{hits:2,star:1}),veil('封页',18,{mark:54}),
    cut('命盘',13,112,{all:true,star:2}),cut('蚀字',17,141,{gate:28,echo:69}),cut('夜观',10,93,{focus:28}),
    cut('北斗',19,186,{gate:40,when:'star',plus:185}),veil('彗尾',20,{star:1,cooling:57}),
    end('群星逆行','limit',526,{when:'star',plus:345,all:true}),end('禁典解放','use',482,{echo:143})
  ]],
  ['daggers','幻纱','舞步','交替日步和月步，每次连舞增伤12%，最多5拍。重复同一步重计。',[
    cut('踏光',9,48,{hits:2,phase:1}),cut('回月',10,47,{hits:2,phase:-1}),cut('碎步',11,36,{hits:3,phase:1}),cut('滑步',10,92,{draw:1,phase:-1}),
    veil('提裙',10,{phase:1,shield:72}),cut('转身',13,56,{hits:2,all:true,phase:-1}),cut('快板',12,45,{hits:3,phase:1}),
    cut('小夜曲',15,125,{phase:-1,lift:2}),veil('夜幕',15,{phase:-1,mark:38}),cut('银蝶',14,61,{hits:2,phase:1,when:'air',plus:25}),
    cut('醉步',12,117,{phase:-1,draw:1}),cut('燃烛',17,57,{hits:3,phase:1,gate:25}),veil('谢幕礼',15,{focus:43,draw:1}),
    cut('双影',16,75,{hits:2,phase:-1,all:true}),cut('旋踵',14,129,{phase:1,lift:2}),cut('夜阑',12,103,{phase:-1,focus:25}),
    cut('弦切',21,65,{hits:4,phase:1,gate:40}),veil('独舞',20,{heal:5,cooling:45}),
    end('断弦华尔兹','fixed',156,{phase:-1,hits:5}),end('落幕千刃','use',508,{phase:1,all:true})
  ]],
  ['spear','海龙姬','潮汐','每次利用热量涨潮，最多3层。退潮每层追加一击。',[
    cut('破潮',10,92),cut('投枪',13,118,{draw:1}),cut('浪花',12,50,{hits:2,all:true}),cut('潮音',11,86,{shield:64}),
    veil('月涌',10,{draw:1,focus:28}),cut('飞沫',13,109,{lift:2}),cut('激流',14,89,{ebb:true}),cut('沉枪',16,141,{when:'air',plus:83}),
    veil('回潮',15,{shield:96}),cut('水牢',12,103,{all:true}),cut('翻鳞',15,74,{hits:2,lift:1}),
    cut('海鸣',18,104,{gate:28,ebb:true,all:true}),veil('潮眼',15,{mark:46}),cut('逐浪',10,83,{draw:1}),
    cut('渊流',17,160,{when:'used',plus:109}),veil('合潮',10,{focus:32}),cut('鲸落',20,132,{gate:40,ebb:true}),
    veil('满月',22,{heal:6,cooling:45}),end('海啸三叠','fixed',278,{ebb:true,all:true}),end('深海漩涡','use',602,{when:'used',plus:206})
  ]],
  ['whip','蔷薇','花园','每次命中叠1层荆棘，最多4层。采花每层额外恢复1%生命。',[
    cut('生根',10,84,{thorn:1}),cut('花剪',12,105,{pluck:39}),cut('蔓延',12,90,{all:true}),cut('引枝',11,85,{draw:1}),
    veil('浇灌',10,{thorn:2,heal:3}),cut('接木',15,86,{thorn:2,all:true}),cut('落花',13,117,{pluck:46}),
    cut('鞭梢',15,66,{hits:2,lift:2}),veil('刺篱',15,{shield:116,thorn:1}),cut('红蕊',12,95,{when:'thorn',plus:60}),
    cut('巨藤',15,89,{hits:2,gate:20}),cut('墨蔷薇',17,132,{pluck:60,gate:30}),veil('花毒',18,{mark:48,thorn:1}),
    cut('刺网',14,58,{hits:2,all:true}),cut('授粉',10,90,{thorn:2}),cut('刺雨',15,130,{all:true,when:'thorn',plus:60}),
    cut('凋零',22,187,{gate:40,pluck:80}),veil('绽蕾',15,{thorn:3,draw:1}),
    end('最后的花园','limit',368,{pluck:131}),end('群芳夜宴','use',469,{all:true,when:'thorn',plus:231})
  ]],
  ['bow','烬日','时砂','收砂每枚恢复12%补正，集齐3枚时必暴击。',[
    cut('上弦',10,81,{sand:1}),cut('时针',12,93,{sand:2}),cut('追秒',11,46,{hits:2,draw:1}),cut('倒走',13,93,{time:41}),
    veil('校时',10,{sand:1,focus:27}),cut('月轮',12,90,{sand:1,all:true}),cut('飞摆',16,58,{hits:3,gate:20,time:28}),
    cut('归零',12,100,{time:46}),veil('停摆',15,{sand:2,slow:50}),cut('发条',13,98,{sand:1,draw:1}),
    cut('表盘',14,114,{sand:2,all:true}),cut('连星针',17,69,{hits:2,time:39}),veil('调速',15,{draw:2,sand:1}),
    cut('擒纵',16,112,{sand:2,focus:23}),cut('子夜',18,144,{all:true,time:50,gate:30}),cut('穿云',12,95,{sand:1}),
    cut('追溯',20,181,{time:68,gate:42}),veil('沙漏',20,{sand:3,cooling:45}),
    end('终焉十二刻','fixed',119,{time:31,hits:5}),end('昨日重演','use',382,{time:122,all:true})
  ]],
  ['katana','赤绯','血契','献血消耗4%最大生命，最低保留1点。收契每层回4%生命，最多4层。',[
    cut('初拥',10,128,{blood:true}),cut('撕夜',12,65,{hits:2}),cut('赤刃',13,154,{all:true,blood:true}),cut('夜蝠',11,89,{draw:1}),
    veil('血杯',10,{blood:true,focus:45}),cut('掠魂',13,101,{reap:55}),cut('血牙',13,60,{hits:3,blood:true}),
    cut('月轮',15,142,{lift:2}),veil('吸魂',16,{mark:45,heal:3}),cut('夜猎',14,107,{reap:63,all:true}),
    cut('余辉',12,113,{draw:1}),cut('焚心',18,174,{gate:26,blood:true,focus:39}),veil('血纱',15,{shield:136}),
    cut('赤翼',16,134,{all:true,when:'air',plus:92}),cut('饥渴',12,126,{blood:true}),cut('碎冠',16,115,{reap:80}),
    cut('弑月',19,217,{blood:true,gate:36,all:true}),veil('赐福',20,{blood:true,draw:2,cooling:50}),
    end('无月加冕','limit',420,{reap:155}),end('万夜朝王','use',461,{all:true,reap:125})
  ]]
]

const souls=[],skills={},byBoss={}
const tones=[0xff5a97,0x82e7ff,0xd6acff,0xae96ff,0xff9bcc,0x59f0ff,0xff667c,0xffb552,0xff384f]
for(const [n,[family,name,resource,rule,deck]] of forms.entries()){
  const owner='lord_'+n,id='soul_'+owner
  const lord=castellans[owner]?.name||'九尾妖姬·绯月'
  const form={n,owner,id,name,lord,rule,resource,family,tone:tones[n],deck:[]}
  souls.push(id);byBoss[owner]=form
  const art=Object.values(disciplines).filter(x=>x.family===family).flatMap(x=>x.cards)
  if(n===8)art.reverse()
  const core={kind:'combat',cost:0,rarity:'UR',school:'魂卡',family,copyLimit:1,weaponTypes:[],tags:['soul']}
  const d={...core,id,name:name+'降临',mantle:owner,gate:70,heat:0,mult:0,excludeAfterUse:true,
    move:{school:'soul',heat:0,use:1},targetSide:'self',targetMode:'single',
    desc:'清空热量与利用，补正回满。攻击+25%，暴击+10%，获得防御×2护盾。换入20张专属牌，回合结束还原。'}
  cards[id]=G.SOULS[id]=G.RED[id]=d
  for(const [i,{name:title,...raw}] of deck.entries()){
    const key='aspect_'+n+'_'+i,m={school:'soul',open:0,loss:raw.gate?8:4,...raw}
    const extra=m.ignite?'引燃每枚+'+m.ignite+'%':m.ride?m.ride>0?'突进':'折返':m.rush?'冲决每层+'+m.rush+'%':
      m.ebb?'退潮':m.blood?'生命−4%（最低1）':m.reap?'收契每层+'+m.reap+'%，回血4%':m.phase?m.phase>0?'日步':'月步':''
    // Echo the corresponding weapon's illustrations, preserving the form's seal and palette.
    const match=art.findIndex(id=>{
      const a=cards[id].move
      return !!a.finish===!!m.finish&&!!a.power===!!m.power&&(!m.all||a.all)&&(!m.hits||a.hits)
    })
    const at=match<0?art.findIndex(id=>!!cards[id].move.finish===!!m.finish&&!!cards[id].move.power===!!m.power):match
    const [image]=art.splice(at,1)
    const seal=m.ignite?'引燃':m.rush?'冲决':m.ride||m.phase||m.ebb?extra:m.blood?'献血':m.reap?'收契':m.star?'布星':m.when==='star'?'摘星':
      m.pluck?'采花':m.time?'收砂':m.sand?'存砂':n===0&&m.power?'狐火+'+(m.hits||1):n===6&&m.power?'荆棘':n===5&&m.use?'涨潮':name
    skills[key]={...core,id:key,name:title,aspect:owner,seal,image,step:i,move:m,gate:m.gate||0,heat:m.heat,mult:(m.power||0)/100,
      targetMode:m.all?'all':'single',targetSide:m.power||m.mark?'enemy':'self',school:name,
      tags:m.power?['attack','physical']:['buff'],desc:ruleText(m)+(extra?' '+extra:'')}
    form.deck.push(key)
  }
}
function pending(s){
  const b=s.battle
  if(b.soulSpent||b.summon||b.freePractice)return
  return cards[s.loadouts?.[b.arm]?.find(id=>cards[id]?.mantle)]
}
function reason(b,d){
  if(b.soulSpent)return '本场已变身'
  if(d.family!==b.arm)return '限定'+families[d.family]
  if(b.comboHits<6)return '还差'+(6-b.comboHits)+'击'
  if(b.heat<70)return '还差'+(70-b.heat)+'%热量'
  if(b.heatUsed<20)return '还需利用'+(20-b.heatUsed)+'%'
  if(b.heat<=b.heatUsed)return '需1%可用热量'
  return ''
}
function enter(s,d){
  const b=s.battle,form=byBoss[d.mantle]
  b.morph={owner:form.owner,charges:0,attacks:0,step:0,
    saved:{hand:b.hand,draw:b.draw,discard:b.discard,excluded:b.excluded,spent:b.spent}}
  b.soulSpent=true
  const draw=G._internals.shuffle(s,form.deck.slice())
  for(const id of draw)b.cardData[id]=skills[id]
  Object.assign(b,{hand:[],draw,discard:[],excluded:[],spent:[],heat:0,heatUsed:0,scale:100,localStrikes:0})
  b.block+=s.def*2
  b.events.push({type:'transform',turn:b.turn,owner:form.owner,text:form.lord+' · '+form.resource})
  G.arsenal.fill(s,true)
}
function leave(b){
  if(!b?.morph)return
  const {saved,owner}=b.morph
  Object.assign(b,saved)
  delete b.morph
  b.events.push({type:'revert',turn:b.turn,owner})
}
// A repeated step loses the dance. Re-casting a star setter restarts the countdown.
function follows(b,m){
  const {owner,step}=b.morph,n=byBoss[owner].n
  if(n===8)return !b.morph.charges&&m.blood
  if(n===1||n===4)return step?(m.ride||m.phase)===-step:!!(m.ride||m.phase)
  if(n===3)return b.star==null?m.star===1:b.star?m.power&&!m.star&&m.when!=='star':m.when==='star'
  return false
}
function preview(b,m){
  const v=b.morph,{n,resource}=byBoss[v.owner]
  const foe=b.enemies[b.enemyIndex]
  let count=v.charges,mult=1,hits=0,power=0,restore=0,heal=0,guard=0,crit=false,step=m.ride||m.phase
  const thorn=foe.states.find(st=>st.id==='荆棘')?.stacks||0
  if(n===0){
    if(m.ignite){power=m.ignite*count;count=0}
    else if(m.power)count=Math.min(9,count+(m.hits||1))
  }else if(n===1){
    if(m.rush){power=m.rush*count;guard=40*count;count=0}
    else if(step)count=Math.min(4,count+Number(v.step===-step))
  }else if(n===2){
    count=(v.attacks+Number(!!m.power))%3
    if(m.power&&!count){mult=1.65;guard=80}
  }else if(n===3){
    if(m.when==='star'&&b.star===0){power=Math.min(220,Math.round(b.lastBase*.5));restore=15}
  }else if(n===4){
    if(step)count=v.step===-step?Math.min(5,count+1):0
    mult=1+.12*count
  }else if(n===5){
    if(m.ebb){hits=count;count=0}
    else if(m.use)count=Math.min(3,count+1)
  }else if(n===6){
    if(m.pluck)heal=thorn
  }else if(n===7){
    if(m.time){restore=b.sand*12;crit=b.sand===3}
  }else if(n===8){
    if(m.reap){power=m.reap*count;heal=count*4;count=0}
    else if(m.blood)count=Math.min(4,count+1)
  }
  const info=[m.blood?'生命−4%':'',power?'追加'+power+'%':'',hits?'追加'+hits+'击':'',guard?'加盾'+guard+'%':'',mult>1?'增伤'+Math.round(100*mult-100)+'%':'',
    crit?'必暴击':'',restore?'补正+'+restore+'%':'',heal?'回复'+heal+'%':'',count!==v.charges?resource+' '+v.charges+'→'+count:'']
  const link=[power&&'引燃',power?'冲决':count>v.charges&&'冲势',guard&&'敲钟',power&&'摘星',step&&count&&'连舞',
    hits&&'退潮',heal&&'采花',restore&&'收砂',power&&'收契'][n]||''
  return {count,step,mult,hits,power,restore,heal,guard,crit,link,info:info.filter(Boolean).join(' · ')}
}
function apply(s,m,p){
  const b=s.battle,v=b.morph,x=p.aspect
  v.charges=x.count
  if(x.step)v.step=x.step
  if(m.power)v.attacks++
  if(m.blood)s.hp=Math.max(1,s.hp-Math.ceil(s.maxhp*.04))
  if(x.heal)s.hp=Math.min(s.maxhp,s.hp+Math.round(s.maxhp*x.heal/100))
  if(x.guard)G.effect(s,{op:'shield',ratio:x.guard/100},{source:'player'})
}
function readout(b){
  if(!b.morph)return ''
  const {n,resource}=byBoss[b.morph.owner]
  if(n===3)return b.star===0?'摘星就绪':b.star?'待摘星':'布星'
  if(n===6)return '采花每层回血1%'
  if(n===7)return b.sand===3?'收砂必暴':'存砂'
  const dir=b.morph.step
  return resource+' '+b.morph.charges+(n===2?'/3':dir?' · '+(n===4?dir>0?'接月步':'接日步':dir>0?'接折返':'接突进'):'')
}
function restore(s){
  for(const [owner,f] of Object.entries(byBoss)){
    if(!s.souls.red[f.id]&&s.bestiary?.[owner]?.kills&&Object.keys(s.bosses||{}).some(k=>k.startsWith(f.n+':')&&s.bosses[k]))s.souls.red[f.id]=1
  }
}
G.forms={souls,skills,byBoss,enter,leave,pending,reason,follows,preview,apply,readout,restore}
