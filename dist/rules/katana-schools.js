// The moves of each style follow the practice room in order.
// Power is percent of attack per hit. Heat is added on attack. A gate checks total heat, use reserves available heat.
export const G=globalThis.SoulGame,catalog=G.getContent(),cards=catalog.cards
// Keep the source catalog shared with 2D. Retire 凝露 before building any 3D card pools.
export const retiredDew='katana_lotus_dew'
for(const book of [cards,G.RED,G.SOULS])delete book[retiredDew]
catalog.retiredKatanaIds.push(retiredDew)
// Keep the original illustrations, but give every new technique a distinct identity.
const mirrors=[
  ['split','叠影','bell','R'],['pass','度影','twin','R'],['shatter','镜华·碎月','shard','UR'],
  ['copy','照影','glint','C'],['keep','留影','ward','R'],['reflect','倒影','ripple','C'],
  ['dodge','残影','turn','R'],['thousand','镜华·千影','dawn','UR']
]
const mirrorKey=k=>'katana_mirror_'+k
export const mirrorReplacement=Object.fromEntries(mirrors.map(([key,,old])=>[mirrorKey(old),mirrorKey(key)]))
mirrorReplacement.katana_mirror_moon=mirrorKey('split')
export const water='link_mirror_water'
for(const id of Object.keys(mirrorReplacement)){
  for(const book of [cards,G.RED,G.SOULS])delete book[id]
  catalog.retiredKatanaIds.push(id)
}
for(const [key,name,art,rarity] of mirrors){
  const id=mirrorKey(key)
  cards[id]={id,name,kind:'combat',type:'red',rarity,weaponTypes:['刀'],role:'advanced',copies:3,
    schoolId:'mirror',effect:id,art:'art/card_'+mirrorKey(art)+'.webp',tier:rarity==='UR'?'秘传':rarity==='C'?'基础':'中阶'}
}
const sword=['basic','combo','leap','thunder','swallow','retreat','sheathe','isshin','zanshin'].map(k=>'katana_'+k)
const katana=k=>Object.values(cards).filter(c=>c.schoolId===k).map(c=>c.id)
export const disciplines={
  oboro:{name:'胧月流',cards:sword},lotus:{name:'红莲流',cards:katana('lotus')},
  mirror:{name:'镜华流',cards:katana('mirror')},...catalog.arsenal.styles
}
export const families={katana:'太刀',...Object.fromEntries(Object.entries(catalog.arsenal.groups).map(([k,[n]])=>[k,k==='special'?'秘械':n]))}
export const keys=Object.keys(families)
export const stylesOf=f=>Object.keys(disciplines).filter(k=>(disciplines[k].family||'katana')===f)
// Keep existing dagger IDs in place for artwork, mastery and saved decks.
const sunlight=disciplines.twilight
export const sunStrike='arts_twilight_10',shadowDouble='arts_swarm_11'
cards[sunStrike]={...cards.arts_twilight_9,id:sunStrike,art:'art/card_sun_strike.svg',rarity:'R'}
sunlight.cards.push(sunStrike)
const sunNames=['双曙','祭晨','裂昼','日海','金篱','曦轮','反刃','曜石','日影·赤练','蓄阳']
Object.assign(sunlight,{name:'日影流',en:'Sunshadow',tag:'烈日与寒月',
  rule:'双槽跨回合保留。充至满槽，或对已满但到期的槽再次主动充能，可获得本回合的烈日／寒月；分别把排热改为升温、升温改为降温。离开满槽或回合结束立即失效。',
  example:'0073',turns:[[0,0,7,3].map(i=>sunlight.cards[i])],tip:'双曙两次，曜石攒满日影，日海升温至500%。'})
const moonlight=disciplines.sleight
const moonNames=['月牙','月门','破闸','月涌','反弦','闻潮','盈袖','月蚀','祭暮','月影·一滴']
// Keep the old rare card and its portrait in the last slot. 祭暮 uses the retired moon illustration.
const dusk='arts_sleight_10'
cards[dusk]={...cards.arts_sleight_1,id:dusk,rarity:'R',art:'art/card_katana_mirror_moon.webp'}
moonlight.cards.splice(8,0,dusk)
Object.assign(moonlight,{name:'月影流',en:'Moonshadow',tag:'寒月与砸落',rule:sunlight.rule,
  example:'023',turns:[[0,2,3].map(i=>moonlight.cards[i])],tip:'月牙起手，破闸排热，月涌转化已排热量攒满月影。闻潮浮空后用月蚀砸落。'})
const swarm=disciplines.swarm,burial='arts_swarm_10'
const swarmNames=['绯翅','蝶阵','薄翼','破茧','天际','翼展','逐影','归蝶','蝶葬','绯蝶·万灯','映轮']
cards[burial]={...cards.arts_swarm_8,id:burial,art:'art/card_katana_kagenui.webp'}
swarm.cards.splice(8,0,burial)
cards[shadowDouble]={...cards.arts_swarm_1,id:shadowDouble,art:'art/card_shadow_double.svg',rarity:'R'}
swarm.cards.push(shadowDouble)
Object.assign(swarm,{tag:'双影连击',rule:'除映轮外，需烈日或寒月。烈日使连击段数翻倍，寒月使费用减半。两者可叠加。万灯消耗满槽，借用其他武器的攻击牌。',
  example:'068',turns:[[0,6,8].map(i=>swarm.cards[i])],tip:'用日影或月影攒满一槽。烈日下绯翅连中4击，逐影接8击，蝶葬再攻16次。'})

// Start loss affects the entire follow-up. The mid-chain loss applies once per attack card.
const hit=(heat,power,extra)=>({heat,power,open:heat<=14?0:heat<=18?5:12,loss:heat<=15?4:heat<=20?6:8,...extra})
const heavy=(gate,heat,power,extra)=>hit(heat,power,{gate,open:gate>=45?28:18,loss:gate>=45?12:9,...extra})
const end=(finish,gate,power,extra)=>hit(finish==='fixed'?100:0,power,{gate,finish,open:0,loss:10,...extra})
const aid=(use,shield,extra)=>({heat:0,use,shield,...extra})
const curse=(use,mark,extra)=>({heat:0,use,mark,...extra})
const riposte=(counter,boost,metric,extra)=>({heat:0,counter,boost,metric,all:true,...extra})
export const moves={
  oboro:[
    hit(12,78,{forms:true}), hit(14,50,{hits:2,vortex:true}),
    heavy(20,19,80,{lift:true}), hit(15,83,{when:'air',plus:55,pursuit:40}),
    end('fixed',65,80,{sure:true,all:true,hits:3,finalCut:150,slam:true}),
    aid(15,0,{evade:1,draw:1}), aid(20,0,{seek:'katana_isshin'}),
    riposte(235,35,'heat'), aid(10,0,{otherSchool:true})
  ],
  lotus:[
    hit(13,78,{seeds:2,seedHeal:5}),hit(15,61,{all:true,seeds:1,rain:true}),hit(17,91,{graft:true}),
    aid(15,0,{mend:60,overflow:5}),hit(25,75,{seedStrike:100}),hit(18,115,{lift:true,seeds:1,seedShield:30}),
    heavy(42,23,105,{all:true,seedPower:50,seedHeat:35,seedCap:30}),end('fixed',0,225,{ignition:30})
  ],
  mirror:[
    aid(25,0,{split:true}),aid(20,0,{pass:true}),end('shatter',0,300,{use:50,all:true,shatter:true,perExtraMirror:300}),
    {heat:25,copy:true,call:true},aid(25,0,{retain:true,call:true}),{heat:20,reflect:true,call:true},
    aid(20,0,{phantom:true}),end('limit',0,100,{all:true,thousand:true,call:true})
  ],
  twilight:[
    hit(25,100,{dawn:true}),aid(0,0,{offering:true}),hit(0,100,{use:25,lift:true,eclipse:true}),
    end('use',0,90,{all:true,lift:true,sea:true}),aid(0,0,{fence:true}),hit(25,35,{sunwheel:true,hits:3}),
    riposte(100,0,'over'),hit(0,120,{use:25,obsidian:true}),hit(10,60,{chilian:true}),aid(0,0,{sunStrike:true})
  ],
  swarm:[
    hit(20,50,{hits:2,ramp:10}),hit(24,40,{hits:4,scatter:true}),
    riposte(40,0,'dodge',{heat:30,all:false,hits:3}),hit(32,40,{hits:4,breaker:true}),
    hit(0,130,{use:20,drain:.2}),hit(20,55,{wings:true,hits:2}),
    hit(0,30,{use:30,chase:true}),hit(0,40,{use:20,hits:2,retrieve:true}),
    hit(0,20,{use:40,hits:8,burial:true}),{heat:0,finish:'lanterns'},aid(0,0,{shadowDouble:true})
  ],
  sleight:[
    hit(25,90,{crescent:true}),hit(25,90,{moonGate:true}),hit(0,105,{use:20,flood:true}),
    hit(20,80,{surge:true}),riposte(100,0,'moon'),hit(0,65,{use:15,all:true,lift:true,tide:true}),
    {heat:15,sleeve:true},hit(25,100,{lift:true,lunarEclipse:true}),aid(0,0,{offering:true}),
    hit(0,60,{use:10,drop:true})
  ],
  oath:[
    hit(16,92,{shield:35}),heavy(25,23,140,{spend:50}),hit(15,82,{shield:60}),
    aid(20,130,{draw:1}),hit(19,110,{when:'guard',plus:73}),riposte(210,25,'shield',{shield:80}),
    hit(17,102,{spend:35}),heavy(42,24,161,{all:true,when:'guard',plus:75}),
    end('fixed',70,460,{spend:100})
  ],
  zenith:[
    hit(16,87,{lift:2}),hit(18,58,{hits:2,lift:1,launchHit:1,when:'air',plus:28}),
    aid(15,28,{focus:32,draw:1}),aid(20,123,{lift:2}),hit(14,76,{draw:1,when:'air',plus:47}),
    hit(18,110,{when:'air',plus:63}),heavy(28,22,177,{lift:3,when:'air',plus:52}),
    heavy(45,23,61,{hits:3,all:true,when:'air',plus:22}),end('limit',68,520,{when:'air',plus:240,slam:true})
  ],
  lastlight:[
    hit(35,95,{when:'cold',plus:28}),hit(18,105,{when:'over',plus:118}),
    hit(32,72,{draw:1,when:'cold',plus:30}),aid(20,110,{heal:3,chargeFocus:true}),
    hit(17,55,{hits:2,when:'over',plus:26}),heavy(30,22,131,{all:true,when:'over',plus:92}),
    curse(25,48),heavy(48,24,200,{all:true,when:'over',plus:118}),
    end('use',70,540,{when:'over',plus:315,heal:7,trueRelease:true})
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
  chain:['连段中',b=>b.strikes>0],air:['浮空',b=>!!b.enemies[b.enemyIndex].airborne],
  different:['上一攻击属其他流派',(b,i,m)=>b.lastStyle&&b.lastStyle!==m.school],
  two:['已达2击',b=>b.comboHits>=2],three:['已达3击',b=>b.comboHits>=3],five:['已达5击',b=>b.comboHits>=5],
  left:['手牌最左',(_,i)=>i===0],right:['手牌最右',(b,i)=>i===b.hand.length-1],
  edge:['手牌边缘',(b,i)=>!i||i===b.hand.length-1],mid:['手牌内侧',(b,i)=>i>0&&i<b.hand.length-1],
  guard:['持盾',b=>b.block>0],cold:['热量低于50%',b=>b.heat<50],hot:['热量≥50%',b=>b.heat>=50],
  red:['热量≥75%',b=>b.heat>=75],max:['距过热≤20%',b=>b.heatCap-b.heat<=20],
  over:['发动前已过热',b=>b.heat>=b.heatCap],
  used:['上招排热',b=>b.lastUsed],beat:['每第3攻',b=>(b.strikes+1)%3===0],
  gems:['已有晶石',b=>b.gems>0],entry:['换武后首攻',b=>b.entry],
  relay:['转火或单敌连击',b=>b.strikes&&(b.lastTarget!==b.enemies[b.enemyIndex].instanceId||b.enemies.filter(e=>e.hp>0).length===1)],
  transfer:['本段换过武器',b=>b.swaps>0],flag:['有旗支援',b=>b.flags>0],star:['星光已就绪',b=>b.star===0],
  tracked:['目标被追踪',b=>b.hunt===b.enemies[b.enemyIndex].instanceId],
  steady:['连段补正至少80%',b=>b.scale>=80],thorn:['目标有荆棘',b=>b.enemies[b.enemyIndex].states.some(st=>st.id==='荆棘'&&st.stacks>0)],
  charged:['已排热≥30%',b=>b.heatUsed>=30],
  up:['基础升温量高于上次攻击',(b,i,m)=>b.strikes&&m.heat>b.lastHeat],
  down:['基础升温量低于上次攻击',(b,i,m)=>b.strikes&&m.heat<b.lastHeat],
  sand:['有时砂',b=>b.sand>0],mix:['已有药剂',b=>!!b.tint]
}
const colorNames={blue:'蓝',red:'赤',gold:'金'}
function oboroRule(m){
  if(m.evade)return '获得1次闪避，并抽1张牌。'
  if(m.seek)return '从卡组或墓地中将1张「一闪」加入手牌。'
  if(m.otherSchool)return '随机将1张非胧月系的太刀卡加入手牌。'
  const common='① 每击命中浮空敌人，施加1层胧标记，层数无上限。\n② 目标每有1层胧标记，此卡对其增伤'+m.markBonus+'%。\n③ '
  if(m.forms)return common+'单体78%。连续使用时升温逐次减半，最低3%。第5次改为70%×3，第6次重新起算。'
  if(m.vortex)return common+'单体50%×2。目标浮空时改为20%×5，并抽1张牌。'
  if(m.lift)return common+'单体80%，使目标浮空。命中前已浮空时，额外随机获得1张胧月系卡牌。'
  if(m.pursuit)return common+'主动单体83%，目标浮空时为138%。使用其他胧月牌时，手中所有「迅雷」各追击一次。若目标浮空，再从卡组、墓地、除外区合计取回最多2张其他「迅雷」追击。每次追击40%，不升温。'
  if(m.finalCut)return common+'全体必中'+m.power+'%×3。三击后若仍有敌人浮空，追加全体'+m.finalCut+'%，砸落命中的浮空目标。'+slamRule
  return common+'交出回合，迎击敌方下一次行动。若受攻击，必定闪避并反击全体235%。每1%热量使反击增伤1%，最多200%。成功后立即抢回合，保留热量和增益，补正恢复至100%，新连段增伤35%。'
}
export const seedLimit=5
function lotusRule(m){
  if(m.mend)return '恢复自身攻击力'+m.mend+'%的生命值。溢出治疗每满最大生命值的'+m.overflow+'%，给全体敌人各1枚「红莲种子」，每名敌人最多'+seedLimit+'枚。'
  const common='① 过热时，可支付最大生命值的'+m.heat+'%发动。无法足额支付时不能发动。\n② 以①发动后，此卡回手，升温改为等量排热。每张牌每回合限1次。\n③ '
  const strike=(m.all?'全体':'单体')+m.power+'%'+(m.lift?'，使目标浮空':'')+'。'
  const seeds='升温时，给'+(m.all?'每名命中的敌人':'目标')+m.seeds+'枚「红莲种子」，最多'+seedLimit+'枚。'
  const consume='排热时，消耗目标全部种子，每枚'
  if(m.seedHeal)return common+strike+seeds+consume+'恢复自身最大生命值的'+m.seedHeal+'%。'
  if(m.rain)return common+strike+seeds+'首次排热时立即消耗全场全部种子，每枚额外发动1次。每次均须排热'+m.heat+'%，可用热量不足时停止，种子不返还。'
  if(m.graft)return common+strike+'升温时，目标的「红莲种子」翻倍，最多'+seedLimit+'枚。若没有，给予1枚。'+consume+'抽1张牌。'
  if(m.seedStrike)return common+'升温时，单体'+m.power+'%，目标每有1枚「红莲种子」追加1次相同伤害，保留种子。排热时，吸收目标全部种子，单体'+m.power+'%，每枚追加'+m.seedStrike+'%攻击力，合为1击。'
  if(m.seedShield)return common+strike+seeds+consume+'获得相当于自身攻击力'+m.seedShield+'%的护盾。'
  if(m.seedHeat)return common+strike+'升温时，全场每枚「红莲种子」使此击对每名敌人追加'+m.seedPower+'%攻击力，并额外升温'+m.seedHeat+'%，保留种子。排热时，消耗全场全部种子，每枚使本回合热量上限提高'+m.seedCap+'个百分点。'
  return common+'每次'+strike+'升温后若未过热，给全体敌人各1枚「红莲种子」（每人最多'+seedLimit+'枚），再发动1次。若本次进入过热，直接适用②。排热时，攻击后将各敌人的全部种子等量转为「红莲」。本回合每次红莲系命中时触发引燃，每层追加'+m.ignition+'%攻击力的伤害。'
}
function mirrorRule(m){
  if(m.split)return '使场上的1个「镜华分身」分裂出1个新的「镜华分身」。'
  if(m.pass)return '献祭1具「镜华分身」，随机切换至另一种武器。'
  if(m.phantom)return '获得1次完全闪避。以此效果成功闪避敌方攻击后，召唤1具「镜华分身」。'
  const common=(m.shatter?'① 场上没有「镜华分身」的场合，此卡不能发动。':'① 此卡发动时，若场上没有分身，召唤1个「镜华分身」。')+
    '\n② 「镜华分身」因复现次数用尽而消失时，若手牌中没有「镜花水月」，生成1张「镜花水月」并加入手牌。\n③ '
  if(m.shatter)return common+'引爆场上所有「镜华分身」。每引爆1具分身，对全体敌人造成1次相当于本体攻击力'+m.power+'%的伤害。出牌前有1／2／3具分身时，每次伤害分别为'+[0,1,2].map(n=>m.power+n*m.perExtraMirror).join('／')+'%。'
  if(m.copy)return common+'将手牌中的另1张卡送入墓地，此效果变为那张卡的效果。'
  if(m.retain)return common+'换牌或换武时，此卡保留在手牌中。发动时，选择手牌中的另1张卡。只要该卡仍在手牌中，其卡名视为「留影」，并获得上述手牌维持效果。'
  if(m.reflect)return common+'选择1名敌人，在敌方场上生成其「倒影」，持续至玩家完成接下来的10次出手。「倒影」不能攻击或复现，受到的伤害为通常的300%。「倒影」被战斗破坏或消失时，将其累计所受伤害的15%返还给原身。'
  return common+'每轮对全体敌人造成1次伤害，首轮为本体攻击力的'+m.power+'%，之后每轮为25%。所有「镜华分身」同步复现本体的每一击。'
}
function sunRule(m){
  if(m.offering)return '选择手中1张双刀牌。排热费用改为等量升温，仅限本回合下次发动。若为升温费用，将该牌送入墓地并获得25点日影。'
  if(m.fence)return '消耗自身全部护盾。相当于当前攻击力1%的护盾转为1点日影（向下取整），每溢出1点回复1%最大生命值。'
  if(m.sunStrike)return '消耗全部日影。每消耗1点，攻击力提高1%，持续至第三个玩家回合结束（计本回合）。同名再次发动替换数值并刷新时长，可与其他攻击力加成相加。'
  if(m.counter)return '格挡下一次攻击，反击全体100%。发动前热量每超出上限1个百分点，反击倍率增加1个百分点。发动前拥有「烈日」时必定暴击。'
  if(m.chilian)return '持续攻击同一目标，直到日影槽清空。每击60%，将最多10点日影转为等量月影。每溢出1点月影，额外降温1个百分点，优先降低已排热量，再降低可用热量。'
  const common='① 发动时，每有1%卡面升温或排热费用，获得1点日影。\n② 日影充至满槽，或对到期的满槽再次补日影时，获得本回合的「烈日」，排热费用改为等量升温，可越过热量上限，最高500%。离开满槽或回合结束时失去「烈日」。\n③ '
  if(m.dawn)return common+'单体100%。若①生效前日影槽为空，追加一次100%攻击，并额外获得25点日影。'
  if(m.eclipse)return common+'单体100%并使其浮空。结算时拥有「烈日」则改为全体150%并使其浮空。'
  if(m.sea)return common+'首击全体90%并使其浮空。首击前拥有「烈日」时，首击改为220%。后续每击为首击的四分之一。出牌前已有「烈日」和满额「蓄阳」（攻击力+100%）时，改为每击全体280%。'
  if(m.sunwheel)return common+'单体35%×3。出牌前已有「烈日」则改为35%×5，五击必暴击。'
  return common+'单体120%。拥有「烈日」时，排热费用改为50%。本次每新产生1个百分点过热，攻击力提高1%（最多50%），持续至本回合结束。同名增益替换，不叠加。'
}
const slamRule='砸落额外造成目标最大生命值25%（首领5%）的伤害，引爆其全部胧标记，每层使砸落伤害提高10%。'
function moonRule(m){
  if(m.offering)return '选择手中1张双刀牌。升温费用改为等量排热，仅限本回合下次发动。若为排热费用，将该牌送入墓地并获得25点月影。'
  if(m.counter)return '清空热量、已排热量和月影，保留日影。每消耗1点月影，下回合热量上限提高1个百分点，最多提高100个百分点。格挡下一次攻击，反击全体100%并抢回合。'
  if(m.drop)return '月影大于0时，连续攻击同一目标直至月影耗尽。每击60%，将最多10点月影转为等量日影。本击每溢出1点日影，本击伤害提高10%。后续排热不足时差额计入过热，最高500%。'
  const common='① 发动时，每有1%卡面升温或排热费用，获得1点月影。\n② 月影充至满槽，或对到期的满槽再次补月影时，获得本回合的「寒月」，升温费用改为等量降温，最低降至已排热量。离开满槽或回合结束时失去「寒月」。\n③ '
  if(m.crescent)return common+'单体90%。若①生效前月影槽为空，追加一次90%攻击，并额外获得25点月影。'
  if(m.moonGate)return common+'单体90%，获得相当于攻击力50%的护盾。拥有「寒月」时改为获得1次格挡，免疫下一次物理攻击。'
  if(m.flood)return common+'单体105%。拥有「寒月」时，连续攻击同一目标，每击排热20%，直至可用热量耗尽。后续每击26.25%，不足20%也打完最后一击。'
  if(m.surge)return common+'单体80%。每消耗20个百分点已排热量，追加一次40%攻击并获得10点月影，当前热量不变。月影满槽或已排热量不足20%时停止。'
  if(m.tide)return common+'全体65%并浮空。拥有「寒月」时追加5次全体25%攻击，每击排热5%。排热不足时差额计入过热。热量达到500%仍可攻击，热量不再增加。'
  if(m.sleeve)return common+'手中全部月影牌送墓并抽等量牌。自选顺序发动本次送墓的牌，每张固定升温15%。过热或无热量也继续，无法生效时仍付费。全部结算后清空月影。'
  return common+'单体100%并浮空。若目标已浮空，改为将全部月影转为日影，蓄力砸落。每溢出1点日影，本击威力提高10个百分点。'+slamRule
}
function swarmRule(m){
  if(m.shadowDouble)return '本回合下一张产生同系槽值的日影或月影牌，新增日影或月影点数翻倍（不翻存量、互转点数或溢出效果），不叠加。无需烈日或寒月。'
  const need='① 需拥有「烈日」或「寒月」。\n'
  if(m.finish)return need+'② 烈日耗尽日影，从热切武器牌组随机取5张攻击牌。寒月耗尽月影，从冷切武器牌组随机取5张攻击牌。双满共10张。\n③ 无视发动条件和费用，依次发动。'
  const common=need+'② 烈日使攻击段数翻倍，寒月使费用减半。可叠加。\n③ '
  if(m.ramp)return common+'单体2击，首击50%。每连续命中1次，下击威力增加10个百分点，未命中重置。'
  if(m.scatter)return common+'随机攻击4次，每击40%。若目标与本卡上一击不同，该击必暴。'
  if(m.counter)return common+'闪避下一次攻击，对攻击者反击3次，每击40%且必暴。反击后立即抢回合。'
  if(m.breaker)return common+'单体40%×4，对紫盾造成3倍伤害。若本卡击破紫盾，剩余各击必暴。'
  if(m.drain)return common+'单体130%。寒月下每击吸取生命伤害的'+m.drain*100+'%，烈日下每击必暴。'
  if(m.wings)return common+'单体55%×2。攻击结束后，日影和月影点数各自翻倍，最多各100点。'
  if(m.chase)return common+'本回合上一张攻击牌对当前目标每命中1次，就攻击该目标1次，每击30%。至少需命中1次。'
  if(m.retrieve)return common+'单体40%×2。烈日从墓地随机取回1张月影牌，寒月随机取回1张日影牌。'
  return common+'单体20%×8。每击前目标生命不高于30%时，该击伤害翻倍。击杀时停止攻击，此卡回手。'
}
export const swordRule='每段命中时，每满10%热量忽略目标1%实际防御（最低减至零）。'
export const swordRules={
  oath:'本招实际扣除的敌方生命合计的5%返还为自身护盾（四舍五入）；防反同样生效。',
  zenith:'每个挑空段令该目标易伤+10%，可再次上挑，持续至本回合结束。普通空中追击不叠层。',
  lastlight:'过热仍可打出真蓄牌，蓄热极限为本回合名义上限的两倍；满蓄后仍可排热，不能继续升温。'
}
export function ruleText(m){
  if(m.school==='oboro')return oboroRule(m)
  if(m.school==='lotus')return lotusRule(m)
  if(m.school==='mirror')return mirrorRule(m)
  if(m.school==='twilight')return sunRule(m)
  if(m.school==='sleight')return moonRule(m)
  if(m.school==='swarm')return swarmRule(m)
  const parts=[]
  if(m.power)parts.push((m.all?'全体':'单体')+(m.sure?'必中':'')+m.power+'%'+(m.hits?'×'+m.hits:''))
  if(m.when)parts.push(triggers[m.when][0]+(m.hits?'每击':'')+'+'+m.plus+'%'+(m.crit?'，必暴':''))
  if(m.counter){
    const measure={heat:'热量×1',used:'已排热量×2',shield:'先加80%盾，盾值×2%'}[m.metric]
    parts.push('交回合'+(m.metric==='shield'?'格挡，保盾':'必闪')+'，反击全体'+m.counter+'%，增伤='+measure+'（上限200%）。抢回合后整段+'+m.boost+'%')
  }
  if(m.cooling)parts.push('本轮散热+'+m.cooling+'%（取最高）')
  if(m.lift)parts.push(m.launchHit?'仅第'+m.launchHit+'击挑空':m.school==='zenith'?'挑空，至回合结束或砸落':'挑空，连击不断则保持浮空')
  if(m.slam)parts.push('收招时将浮空目标砸落')
  if(m.focus)parts.push('蓄力下击+'+m.focus+'%（取最高，反击保留）')
  if(m.mark)parts.push('破绽，下击增伤'+m.mark+'%')
  if(m.slow)parts.push('下次行动前减速'+m.slow+'%')
  if(m.shield&&!m.counter)parts.push('加盾'+m.shield+'%')
  if(m.spend)parts.push('消耗'+m.spend+'%盾追加等量伤害，最高300%')
  if(m.heal)parts.push('回血'+m.heal+'%')
  if(m.draw)parts.push('抽'+m.draw+'张')
  if(m.seek)parts.push('检索1张可用换武牌')
  if(m.echo)parts.push('每击追加上击总基础威力的'+m.echo+'%，上限200%')
  if(m.gem)parts.push('获得'+m.gem+'颗晶石，上限4')
  if(m.crush)parts.push('消耗全部晶石，每颗+'+m.crush+'%攻击力')
  if(m.flag)parts.push('立'+colorNames[m.flag]+'旗，下两张攻击各'+(m.flag==='blue'?'获得45%护盾':'追加35%攻击力'))
  if(m.star)parts.push(m.star+'攻后点亮星光，强化下次摘星')
  if(m.track)parts.push('霜隼追踪此目标')
  if(m.thorn)parts.push('荆棘+'+m.thorn+'（上限4），行动前每层20%伤害，共2次')
  if(m.pluck)parts.push('消耗荆棘，每层+'+m.pluck+'%攻击力')
  if(m.sand)parts.push('存'+m.sand+'枚时砂，上限3')
  if(m.time)parts.push('消耗时砂，每枚每击+'+m.time+'%攻击力')
  if(m.tint)parts.push('调入'+colorNames[m.tint]+'剂。赤蓝盾100%，蓝金抽2，赤金蓄力45%，同色盾60%')
  if(m.spectrum)parts.push('每用过一种武器+'+m.spectrum+'%攻击力，最多4种')
  if(!swordRules[m.school])return parts.join(' · ')
  if(m.chargeFocus)parts.push('过热时蓄力下击：超出名义上限的比例转为增伤，最高+100%，不叠加')
  if(m.trueRelease)parts.push('出牌前已达真蓄极限且以排热发动时，改为全体，后续每击不再减至四分之一')
  return '① '+swordRule+'\n② '+swordRules[m.school]+'\n③ '+parts.join(' · ')
}
export const shadow=m=>m?.school==='twilight'||m?.school==='sleight'||m?.school==='swarm'
export const category=m=>shadow(m)?(m.finish?'终结技':m.counter?'反击':m.breaker?'破盾技':m.drain?'强攻':m.retrieve?'回收技':m.chilian||m.drop||m.scatter||m.chase||m.burial?'连击':m.tide?'全体攻击':m.lift?'浮空技':m.power||m.sleeve?'普攻':'辅助'):
  m.copy?'复制牌':m.reflect?'特殊技':m.finish?'终结':m.counter?'反击':m.seedShield?'浮空技':m.power?m.gate?'强攻':'攻击':m.mark?'减益':'增益'
function register(d){
  cards[d.id]=d
  G.RED[d.id]=G.SOULS[d.id]=d
}
for(const [k,school] of Object.entries(disciplines)){
  const list=moves[k]
  if(!list.length||list.length!==school.cards.length)throw Error('招式数量不符 '+k)
  school.family||='katana'
  for(const [i,id] of school.cards.entries()){
    const d=cards[id],m=list[i]
    if(k==='oboro'){
      if(m.power||m.counter)m.markBonus=2
    }else if(k==='lotus'){
      for(const field of ['marks','draw','baseShield','perMark','markLimit','spreadAt','needTotal','needMarks','spread'])delete d[field]
    }else if(k==='twilight'){
      d.name=sunNames[i]
    }else if(k==='sleight'){
      d.name=moonNames[i]
    }else if(k==='swarm'){
      d.name=swarmNames[i]
    }else if(k!=='mirror'&&m===list.find(x=>x.use&&!x.mark))m.cooling=m.use*2
    if(id==='katana_combo')d.name='漩涡'
    if(id==='katana_retreat')d.name='胧步'
    m.school=k
    if(m.finish)school.hero=id
    for(const field of ['baseFx','bonusFx','ability','nextDiscountAny','once','randomTarget','condition','excludeAfterUse','designIntent','drawCount','evasionBonus','counterMult','comboMult'])delete d[field]
    register({...d,move:m,schoolId:k,family:school.family,school:school.name,heat:m.heat,gate:m.gate||0,cost:0,minCost:0,
      guaranteedHit:!!m.sure,targetMode:m.all?'all':m.scatter?'random_each':'single',targetSide:m.power||m.finish||m.mark||m.reflect?'enemy':'self',mult:(m.power||0)/100,
      tags:m.power||m.finish?['attack','physical']:[m.counter?'counter':m.mark?'debuff':'buff'],desc:ruleText(m)})
  }
}
function transfer(id,name,link,art){
  const base=cards[id]||cards.link_weapon_special
  const family=link.family,search=link.style?'，优先抽'+disciplines[link.style].name:''
  const desc=(link.reset?'换武后重置次数并随机换武，每场一次':family?'换入'+families[family]+search:'随机换入其他武器')+
    '。保留热量、增益与连段。每种每回合限换入1次，起手不计。'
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
register({...cards.link_weapon_katana,id:water,name:'镜花水月',link:{family:'katana',water:true},generatedOnly:true,
  art:'art/card_katana_mirror_moon.webp',copies:0,excludeAfterUse:true,desc:'冷切到太刀卡组。「镜花水月」每回合只能发动1次。'})
// Convert the old cost passives without altering their ownership or levels.
Object.assign(cards.gray_archive,{desc:'手牌上限增至8张。重洗墓地时额外抽1张。',rules:{}})
Object.assign(cards.gray_swift,{desc:'每级提升速度2%，散热速度额外提升15%。',rules:{speedPerLevel:.02}})
Object.assign(cards.gray_blood,{desc:'开局抽牌+1，非终结攻击少升温3%，回合开始支付至多4点生命值。',rules:{openingDraw:1}})
cards.gray_breath.desc='每打出3张牌，若第3张是刀牌，非终结攻击少升温5%（至少升温1%）。3级额外抽1张，6级起少升温10%，9级复制此牌，复制牌不可再复制。'
