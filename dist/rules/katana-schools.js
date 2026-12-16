// The nine rows of each style follow the practice room in order.
// Power is percent of attack per hit. Heat is added on attack. A gate checks total heat, use reserves available heat.
export const G=globalThis.SoulGame,catalog=G.getContent(),cards=catalog.cards
const sword=['basic','combo','leap','thunder','swallow','retreat','sheathe','isshin','zanshin'].map(k=>'katana_'+k)
const katana=k=>Object.values(cards).filter(c=>c.schoolId===k).map(c=>c.id)
export const disciplines={
  oboro:{name:'朧月流',cards:sword},lotus:{name:'红莲流',cards:katana('lotus')},
  mirror:{name:'镜华流',cards:katana('mirror')},...catalog.arsenal.styles
}
export const families={katana:'太刀',...Object.fromEntries(Object.entries(catalog.arsenal.groups).map(([k,[n]])=>[k,k==='special'?'秘械':n]))}
export const keys=Object.keys(families)
export const stylesOf=f=>Object.keys(disciplines).filter(k=>(disciplines[k].family||'katana')===f)

// Start loss affects the entire follow-up. The mid-chain loss applies once per attack card.
const hit=(heat,power,extra)=>({heat,power,open:heat<=14?0:heat<=18?5:12,loss:heat<=15?4:heat<=20?6:8,...extra})
const heavy=(gate,heat,power,extra)=>hit(heat,power,{gate,open:gate>=45?28:18,loss:gate>=45?12:9,...extra})
const end=(finish,gate,power,extra)=>hit(finish==='fixed'?100:0,power,{gate,finish,open:0,loss:10,...extra})
const aid=(use,shield,extra)=>({heat:0,use,shield,...extra})
const curse=(use,mark,extra)=>({heat:0,use,mark,...extra})
const riposte=(counter,boost,metric,extra)=>({heat:0,counter,boost,metric,all:true,...extra})
export const moves={
  // Five forms, aerial cuts, counter stance. The fifth cut keeps the three-hit animation.
  oboro:[
    hit(12,78,{forms:true}), hit(14,36,{hits:2,when:'chain',plus:18,draw:1}),
    heavy(20,19,146,{lift:2,when:'chain',plus:45}), hit(15,83,{when:'air',plus:55,crit:true}),
    end('fixed',65,137,{sure:true,hits:4,when:'air',plus:45}),
    aid(15,80,{draw:1}), aid(20,45,{focus:42,seek:'counter'}),
    riposte(235,35,'heat'), aid(10,35,{seek:'switch',focus:18})
  ],
  lotus:[
    hit(13,78,{bloom:2}),hit(15,61,{all:true,bloom:1}),hit(17,91,{double:true,draw:1}),
    aid(15,105,{bloom:1}),curse(20,32,{bloom:2}),
    hit(14,75,{bloom:1,when:'marked',plus:42}),heavy(24,18,115,{harvest:42}),
    heavy(42,23,105,{all:true,bloom:2,when:'bloom',plus:65}),end('limit',70,425,{harvest:68})
  ],
  mirror:[
    hit(12,68,{echo:24}),hit(16,60,{all:true,echo:20}),aid(15,80,{focus:30}),
    riposte(185,30,'used',{draw:1}),hit(18,74,{echo:54}),hit(14,89,{when:'different',plus:38,draw:1}),
    heavy(30,24,72,{hits:2,echo:30}),heavy(45,20,108,{echo:95}),
    end('use',65,320,{all:true,echo:110})
  ],
  twilight:[
    hit(12,42,{hits:2,phase:1,when:'moon',plus:19}),hit(16,33,{hits:3,phase:-1,when:'sun',plus:20}),
    hit(15,93,{phase:1,when:'moon',plus:55}),hit(13,71,{phase:-1,draw:1,when:'sun',plus:33}),
    aid(15,72,{flip:true,focus:25}),hit(18,62,{hits:2,flip:true,when:'phase',plus:15}),
    heavy(42,24,96,{all:true,hits:2,phase:1,when:'moon',plus:34}),curse(20,40,{phase:-1}),
    end('limit',68,507,{when:'phase',plus:144})
  ],
  swarm:[
    hit(12,36,{hits:2,lift:1}),hit(16,31,{hits:3,when:'two',plus:14}),
    aid(10,70,{draw:1,focus:15}),hit(10,28,{hits:2,when:'three',plus:25,draw:1}),
    hit(15,45,{hits:2,when:'air',plus:24}),heavy(20,21,55,{hits:2,all:true,when:'three',plus:24}),
    hit(17,37,{hits:3,when:'five',plus:20}),heavy(42,23,42,{hits:5,when:'five',plus:17}),
    end('fixed',65,103,{hits:5,when:'five',plus:36})
  ],
  sleight:[
    hit(12,78,{when:'left',plus:45}),hit(14,85,{when:'right',plus:43}),
    hit(16,89,{when:'mid',plus:46,draw:1}),aid(10,75,{draw:1}),
    curse(15,25,{draw:1}),hit(18,56,{hits:2,when:'mid',plus:27}),
    hit(17,67,{all:true,when:'edge',plus:31}),heavy(35,22,170,{when:'left',plus:84}),
    end('use',62,505,{when:'right',plus:210})
  ],
  oath:[
    hit(16,92,{shield:35}),heavy(25,23,140,{spend:50}),hit(15,82,{shield:60}),
    aid(20,130,{draw:1}),hit(19,110,{when:'guard',plus:73}),riposte(210,25,'shield',{shield:80}),
    hit(17,102,{spend:35}),heavy(42,24,161,{all:true,when:'guard',plus:75}),
    end('fixed',70,460,{spend:100})
  ],
  zenith:[
    hit(16,87,{lift:2}),hit(18,58,{hits:2,when:'air',plus:28}),
    aid(15,28,{focus:32,draw:1}),aid(20,123,{lift:2}),hit(14,76,{draw:1,when:'air',plus:47}),
    hit(18,110,{when:'hot',plus:63}),heavy(28,22,177,{lift:3,when:'air',plus:52}),
    heavy(45,23,61,{hits:3,all:true,when:'air',plus:22}),end('limit',68,520,{when:'air',plus:240})
  ],
  lastlight:[
    hit(14,95,{when:'cold',plus:28}),hit(18,105,{when:'red',plus:118}),
    hit(12,72,{draw:1,when:'cold',plus:30}),aid(20,110,{heal:3}),
    hit(17,55,{hits:2,when:'hot',plus:26}),heavy(30,22,131,{all:true,when:'red',plus:92}),
    curse(25,48),heavy(48,24,200,{all:true,when:'red',plus:118}),
    end('use',70,540,{when:'max',plus:315,heal:7})
  ],
  forge:[
    hit(16,99,{when:'used',plus:62}),heavy(26,23,152,{when:'hot',plus:61}),
    hit(18,115,{focus:20}),aid(10,75,{draw:1}),hit(15,47,{hits:2,when:'hot',plus:31}),
    curse(15,25),hit(17,78,{all:true,when:'used',plus:65}),hit(20,119,{lift:1,when:'cold',plus:51}),
    end('use',66,490,{when:'used',plus:240})
  ],
  bells:[
    hit(14,88,{when:'beat',plus:110}),hit(17,70,{all:true,when:'beat',plus:86}),
    hit(15,92,{draw:1,when:'beat',plus:83}),aid(15,90,{focus:22}),hit(18,54,{hits:2,when:'beat',plus:56}),
    heavy(25,20,54,{hits:3,when:'beat',plus:32}),curse(25,50,{slow:25}),
    heavy(45,24,203,{when:'beat',plus:164}),end('fixed',60,142,{hits:3,all:true,when:'beat',plus:76})
  ],
  geode:[
    hit(13,82,{gem:2}),hit(16,92,{gem:1,when:'gems',plus:49}),
    hit(17,100,{gem:2,draw:1}),aid(15,93,{gem:1}),heavy(20,21,136,{crush:48}),
    aid(20,60,{gem:2}),hit(19,87,{all:true,crush:31}),heavy(40,24,193,{gem:3,lift:2}),
    end('limit',65,390,{crush:93})
  ],
  gale:[
    hit(13,84,{lift:2}),heavy(28,23,142,{all:true,when:'air',plus:65}),
    hit(14,81,{draw:1,when:'air',plus:57}),aid(10,97,{lift:2}),
    curse(20,35,{draw:1}),hit(18,101,{lift:3,when:'chain',plus:45}),
    hit(17,55,{hits:2,when:'air',plus:36}),heavy(40,21,155,{all:true,lift:2}),
    end('limit',65,430,{all:true,when:'air',plus:178})
  ],
  relay:[
    hit(13,86,{when:'entry',plus:78}),hit(14,85,{draw:1,when:'relay',plus:29}),
    hit(17,55,{hits:2,when:'relay',plus:32}),aid(10,76,{seek:'switch'}),
    curse(20,48,{draw:1}),hit(16,93,{shield:42,when:'entry',plus:53}),
    hit(18,111,{when:'different',plus:66}),heavy(38,22,153,{all:true,when:'transfer',plus:86}),
    end('use',60,485,{when:'transfer',plus:230})
  ],
  banner:[
    hit(14,80,{flag:'blue'}),hit(15,82,{flag:'gold'}),hit(17,107,{when:'flag',plus:57}),
    aid(15,84,{flag:'blue'}),aid(10,48,{flag:'gold',seek:'switch'}),curse(25,45,{focus:13}),
    hit(18,79,{all:true,when:'flag',plus:55}),heavy(40,24,165,{all:true,flag:'gold'}),
    end('fixed',68,496,{when:'flag',plus:188,shield:110})
  ],
  stars:[
    hit(13,78,{star:2}),heavy(24,20,142,{when:'star',plus:115}),
    hit(16,72,{all:true,star:1}),aid(15,100,{star:2}),
    curse(20,33,{star:1}),hit(17,37,{hits:3,when:'star',plus:21}),
    hit(18,115,{when:'star',plus:87,draw:1}),heavy(44,23,56,{all:true,hits:3,when:'star',plus:31}),
    end('limit',65,456,{when:'star',plus:280})
  ],
  falcon:[
    hit(12,73,{track:true}),hit(14,84,{when:'tracked',plus:53,draw:1}),
    hit(15,42,{hits:2,track:true,lift:1}),aid(15,70,{draw:2}),
    hit(16,98,{track:true,shield:45}),hit(18,50,{hits:2,when:'tracked',plus:41}),
    heavy(28,23,148,{when:'tracked',plus:118}),heavy(45,24,174,{all:true,when:'tracked',plus:76}),
    end('use',65,470,{when:'tracked',plus:260})
  ],
  focus:[
    hit(12,83,{when:'cold',plus:34}),hit(16,69,{all:true,when:'cold',plus:32}),
    hit(17,102,{draw:1,when:'used',plus:71}),aid(15,88,{focus:37}),
    aid(25,30,{focus:55}),curse(20,40,{slow:35}),
    heavy(25,19,157,{when:'steady',plus:93}),heavy(40,22,154,{all:true,when:'steady',plus:82}),
    end('fixed',62,525,{when:'steady',plus:216})
  ],
  briar:[
    hit(12,73,{thorn:1}),heavy(26,21,121,{all:true,thorn:1}),hit(15,83,{thorn:2}),
    aid(15,110,{focus:21}),curse(20,28,{thorn:2}),hit(18,75,{all:true,thorn:1}),
    hit(16,87,{pluck:39,heal:3}),heavy(40,25,184,{when:'thorn',plus:116}),
    end('fixed',65,401,{pluck:85})
  ],
  coil:[
    hit(15,87,{draw:1,when:'used',plus:55}),hit(17,99,{when:'two',plus:54}),
    aid(15,92,{draw:1}),curse(20,37,{slow:27}),
    hit(13,69,{echo:33}),hit(18,83,{draw:1,echo:35}),
    heavy(25,23,121,{all:true,echo:23}),heavy(46,23,96,{hits:2,echo:32}),
    end('limit',70,415,{echo:152})
  ],
  storm:[
    hit(10,66,{focus:17}),heavy(30,24,178,{when:'up',plus:102}),
    hit(16,97,{when:'up',plus:68}),aid(10,70,{focus:29}),
    hit(14,80,{when:'down',plus:78}),curse(20,43,{draw:1}),
    hit(18,53,{hits:2,when:'up',plus:26}),heavy(40,22,149,{all:true,when:'up',plus:86}),
    end('use',63,425,{all:true,when:'charged',plus:170})
  ],
  clock:[
    hit(13,78,{sand:1}),heavy(25,20,128,{time:57}),
    hit(15,83,{sand:1,draw:1}),aid(10,80,{sand:1}),
    curse(20,28,{slow:45}),hit(17,98,{sand:2,when:'sand',plus:43}),
    hit(16,49,{hits:2,time:19}),heavy(40,24,157,{all:true,sand:2}),
    end('limit',68,440,{time:120})
  ],
  elixir:[
    hit(12,76,{tint:'red'}),hit(15,87,{tint:'gold'}),hit(17,71,{all:true,tint:'blue'}),
    aid(10,78,{tint:'blue'}),aid(15,36,{tint:'gold',draw:1}),
    hit(16,56,{hits:2,tint:'red'}),curse(20,33,{tint:'blue'}),
    heavy(42,24,185,{all:true,tint:'gold'}),end('use',64,466,{tint:'red',when:'mix',plus:221})
  ],
  prism:[
    hit(12,82,{when:'different',plus:49}),hit(17,69,{all:true,when:'transfer',plus:55}),
    hit(15,88,{lift:2,when:'entry',plus:78}),aid(15,115,{seek:'switch'}),
    hit(14,34,{hits:3,when:'different',plus:16}),hit(19,119,{draw:1,when:'transfer',plus:63}),
    hit(18,101,{when:'air',plus:64}),heavy(45,24,156,{all:true,spectrum:33}),
    end('fixed',70,420,{spectrum:95})
  ]
}

// Conditions are shared by printed rules and actual damage previews.
export const triggers={
  chain:['已开始连段',b=>b.strikes>0],air:['浮空',b=>b.air>0],marked:['目标有破绽',b=>b.enemies[b.enemyIndex].exposed>0],
  bloom:['目标至少3枚莲印',b=>b.enemies[b.enemyIndex].lotusMarks>=3],
  different:['上一攻击属其他流派',(b,i,m)=>b.lastStyle&&b.lastStyle!==m.school],
  moon:['月转日',b=>b.phase===-1],sun:['日转月',b=>b.phase===1],phase:['已有光相',b=>!!b.phase],
  two:['已达2击',b=>b.comboHits>=2],three:['已达3击',b=>b.comboHits>=3],five:['已达5击',b=>b.comboHits>=5],
  left:['手牌最左',(_,i)=>i===0],right:['手牌最右',(b,i)=>i===b.hand.length-1],
  edge:['手牌边缘',(b,i)=>!i||i===b.hand.length-1],mid:['位于两张牌之间',(b,i)=>i>0&&i<b.hand.length-1],
  guard:['持盾',b=>b.block>0],cold:['热量低于50%',b=>b.heat<50],hot:['热量达到50%',b=>b.heat>=50],
  red:['热量达到75%',b=>b.heat>=75],max:['距过热不超过20%',b=>b.heatCap-b.heat<=20],
  used:['上一张武器牌利用了热量',b=>b.lastUsed],beat:['每3张攻击中的第3张',b=>(b.strikes+1)%3===0],
  gems:['已有晶石',b=>b.gems>0],entry:['换武后首攻',b=>b.entry],
  relay:['转火或单敌连击',b=>b.strikes&&(b.lastTarget!==b.enemies[b.enemyIndex].instanceId||b.enemies.filter(e=>e.hp>0).length===1)],
  transfer:['本段换过武器',b=>b.swaps>0],flag:['有旗支援',b=>b.flags>0],star:['星光已就绪',b=>b.star===0],
  tracked:['目标被追踪',b=>b.hunt===b.enemies[b.enemyIndex].instanceId],
  steady:['连段补正至少80%',b=>b.scale>=80],thorn:['目标有荆棘',b=>b.enemies[b.enemyIndex].states.some(st=>st.id==='荆棘'&&st.stacks>0)],
  charged:['已利用热量达到30%',b=>b.heatUsed>=30],
  up:['基础升温量高于上次攻击',(b,i,m)=>b.strikes&&m.heat>b.lastHeat],
  down:['基础升温量低于上次攻击',(b,i,m)=>b.strikes&&m.heat<b.lastHeat],
  sand:['有时砂',b=>b.sand>0],mix:['已有药剂',b=>!!b.tint]
}
const colorNames={blue:'蓝',red:'赤',gold:'金'}
export function ruleText(m){
  const parts=[]
  if(m.power)parts.push((m.all?'全体':'单体')+(m.sure?'必中':'')+m.power+'%'+(m.hits?'×'+m.hits:''))
  if(m.when)parts.push(triggers[m.when][0]+'时'+(m.hits?'每击':'伤害')+'+'+m.plus+'%攻击力'+(m.crit?'并必暴击':''))
  if(m.school==='oboro'&&m.counter)parts.push('紧接归刃时触发归刃一闪，反击继承蓄力加成')
  if(m.forms)parts.push('依次推进五式，第五式三段合计210%')
  if(m.counter){
    const measure={heat:'每1%当前热量增伤1%',used:'每1%已利用热量增伤2%',shield:'先获得80%护盾，每1点护盾增伤2%'}[m.metric]
    parts.push(measure+'，最多+200%。交回合迎击，遇攻击'+(m.metric==='shield'?'格挡且不消耗盾':'必闪')+'，全体反击'+m.counter+'%，抢回合后整段伤害+'+m.boost+'%')
  }
  if(m.cooling)parts.push('本回合结束时散热速度+'+m.cooling+'%，同类取最高值')
  if(m.lift)parts.push('使接下来'+m.lift+'张攻击享受浮空判定')
  if(m.focus)parts.push('下张攻击伤害+'+m.focus+'%，同类取最高值，反击享受且保留蓄力')
  if(m.mark)parts.push('施加破绽，下张命中目标的攻击伤害+'+m.mark+'%')
  if(m.slow)parts.push('目标下次行动前减速'+m.slow+'%')
  if(m.shield&&!m.counter)parts.push('获得'+m.shield+'%护盾')
  if(m.spend)parts.push('消耗现有护盾的'+m.spend+'%，追加等量基础伤害，上限300%攻击力')
  if(m.heal)parts.push('回复'+m.heal+'%生命')
  if(m.draw)parts.push('额外抽'+m.draw+'张')
  if(m.seek)parts.push('检索1张'+(m.seek==='counter'?'反击牌':'可用换武牌'))
  if(m.bloom)parts.push('附'+m.bloom+'枚莲印，最多5枚')
  if(m.double)parts.push('莲印翻倍，无印时附1枚，最多5枚')
  if(m.harvest)parts.push('消耗目标莲印，每枚+'+m.harvest+'%攻击力')
  if(m.echo)parts.push('每击附加上一张攻击总基础倍率的'+m.echo+'%，最多200%攻击力')
  if(m.phase||m.flip)parts.push(m.flip?'日月反转，无相转日':m.phase>0?'转日相':'转月相')
  if(m.gem)parts.push('获得'+m.gem+'颗晶石，上限4')
  if(m.crush)parts.push('消耗全部晶石，每颗+'+m.crush+'%攻击力')
  if(m.flag)parts.push('立'+colorNames[m.flag]+'旗，下两张攻击各'+(m.flag==='blue'?'获得45%护盾':'追加35%攻击力'))
  if(m.star)parts.push('再打'+m.star+'张攻击点亮星光，强化下一张摘星招式')
  if(m.track)parts.push('霜隼追踪此目标')
  if(m.thorn)parts.push('附'+m.thorn+'层荆棘，上限4，每层使目标行动前受20%伤害，持续2次')
  if(m.pluck)parts.push('消耗荆棘，每层+'+m.pluck+'%攻击力')
  if(m.sand)parts.push('存'+m.sand+'枚时砂，上限3')
  if(m.time)parts.push('消耗时砂，每枚每击+'+m.time+'%攻击力')
  if(m.tint)parts.push('加入'+colorNames[m.tint]+'色，双色调和。赤蓝加100%盾，蓝金抽2，赤金下张攻击伤害+45%，同色加60%盾')
  if(m.spectrum)parts.push('每用过一种武器+'+m.spectrum+'%攻击力，最多4种')
  return parts.join('。')+'。'
}
export const category=m=>m.finish?'终结':m.counter?'反击':m.power?m.gate?'强攻':'攻击':m.mark?'减益':'增益'
function register(d){
  cards[d.id]=d
  G.RED[d.id]=G.SOULS[d.id]=d
}
for(const [k,school] of Object.entries(disciplines)){
  const list=moves[k]
  if(list.length!==9||school.cards.length!==9)throw Error('招式数量不符 '+k)
  school.family||='katana'
  for(const [i,id] of school.cards.entries()){
    const d=cards[id],m=list[i]
    if(m===list.find(x=>x.use&&!x.mark))m.cooling=m.use*2
    m.school=k
    if(m.finish)school.hero=id
    for(const field of ['baseFx','bonusFx','ability','nextDiscountAny','once','randomTarget','condition','excludeAfterUse','designIntent','drawCount','evasionBonus','counterMult','comboMult'])delete d[field]
    register({...d,move:m,family:school.family,school:school.name,heat:m.heat,gate:m.gate||0,cost:0,minCost:0,
      guaranteedHit:!!m.sure,targetMode:m.all?'all':'single',targetSide:m.power||m.mark?'enemy':'self',mult:(m.power||0)/100,
      tags:m.power?['attack','physical']:[m.counter?'counter':m.mark?'debuff':'buff'],desc:ruleText(m)})
  }
}
function transfer(id,name,link,art){
  const base=cards[id]||cards.link_weapon_special
  const family=link.family,search=link.style?'优先抽到'+disciplines[link.style].name+'的牌。':''
  const desc=(link.reset?'本回合已换武后可用。重置换入次数，再随机换武。每场限1次。':family?'切换至'+families[family]+'牌组。':'从其余可换入的武器中随机换入一种。')+
    '本回合热量上限+100%，最高500%。'+(link.keep?'继承已利用量及其伤害加成。':'已利用量归零，当前热量可重新利用。')+
    '保留热量、增益、连段、浮空和补正。不能换入当前武器。每种每回合限换入1次，起手不计。'+search
  register({...base,id,name,link,art:art||base.art,rarity:link.reset?'UR':link.keep?'SR':'R',copies:link.reset?1:3,
    copyLimit:link.reset?1:3,school:'换武',desc,cost:0,minCost:0,mult:0,baseFx:{},designIntent:desc,
    weaponTypes:[],tags:['switch']})
}
for(const family of keys){
  transfer('link_weapon_'+family,'冷切·'+families[family],{family})
  for(const k of stylesOf(family))transfer('link_style_'+k,'热切·'+disciplines[k].name.slice(0,-1),{family,style:k,keep:true})
}
transfer('link_random_cold','随机冷切',{},'art/card_link_random_cold.webp')
transfer('link_random_hot','随机热切',{keep:true},'art/card_link_random_hot.webp')
transfer('link_reset','轮回换武',{reset:true},'art/card_link_reset.webp')
catalog.arsenal.links=Object.values(cards).filter(c=>c.link).map(c=>c.id)
// Convert the old cost passives without altering their ownership or levels.
Object.assign(cards.gray_archive,{desc:'手牌上限增至8张。重洗墓地时额外抽1张。',rules:{}})
Object.assign(cards.gray_swift,{desc:'每级提升速度2%，散热速度额外提升15%。',rules:{speedPerLevel:.02}})
Object.assign(cards.gray_blood,{desc:'开局抽牌+1，非终结攻击少升温3%，回合开始损失至多4点生命。',rules:{openingDraw:1}})
cards.gray_breath.desc='每打出3张牌，若第3张是刀牌，非终结攻击少升温5%（至少升温1%）。3级额外抽1张，6级起少升温10%，9级复制此牌，复制牌不可再复制。'
