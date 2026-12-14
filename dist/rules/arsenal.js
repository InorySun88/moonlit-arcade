(function(root,factory){
 const rules=factory();
 if(typeof module==='object'&&module.exports)module.exports=rules;
 else root.EclipseArsenal=rules;
})(globalThis,function(){
'use strict';
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const clamp=(n,max)=>Math.max(0,Math.min(n,max));
const pct=n=>n+'%';
const range=['近','中','远'];
const tint={red:'赤',gold:'金',blue:'蓝'};
const signs={1:'日','-1':'月'};
const slot={left:'最左',right:'最右',mid:'中间',edge:'任一端'};
const phase={down:'降调',up:'升调',same:'齐音'};
const living=b=>b.enemies.filter(e=>e.hp>0);
const marked=(e,id)=>e?.states?.find(x=>x.id===id&&x.remaining>0);
const briars=e=>marked(e,'荆棘')?.stacks||0;
const active=(b,id)=>!!id&&b.enemies.some(e=>e.instanceId===id&&e.hp>0);
const distance=a=>Number(String(a).slice(1));
const asText=(fx,all=false,bonus=false,per=false)=>{
 const list=[];
 if(fx.power)list.push((bonus?(per?'每击':'伤害')+'+':all?'全体':'单体')+pct(fx.power)+(fx.hits>1?'×'+fx.hits:''));
 if(fx.shield)list.push('护盾'+(bonus?'+':'')+pct(fx.shield));
 if(fx.pitch)list.push('弃左手牌'+fx.pitch+'张');
 if(fx.recall)list.push('回收'+fx.recall+'张');
 if(fx.draw)list.push('抽'+fx.draw+'张');
 if(fx.refund)list.push('回'+fx.refund+'费');
 return list.join('，');
};
// Generate the text from the same magnitudes and flags as plan(). No parsing of descriptions.
function describe(d) {
 const a=d.ability,more=asText(d.bonusFx,false,true,d.baseFx.hits>1);
 const when=t=>more?t+'，'+more:'';
 const parts=[asText(d.baseFx,d.targetMode==='all')];
 const say=(...p)=>parts.push(...p);
 switch(d.style){
  case 'twilight':say(a?('转为'+signs[a]+'相'):'反转光相，无相时转日',when('日月交替时'));break;
  case 'swarm':say(when('出牌前已有'+a+'次连击'));break;
  case 'sleight':say(when('位于手牌'+slot[a]+'时'));break;
  case 'oath':say(a==='held'?when('有护盾时'):a?'将'+(a===1?'全部':'一半')+'护盾转为等量追加伤害，上限180%攻击力':'');break;
  case 'zenith':say(a?'为下回合存'+a+'点星火':'',when('本回合每点星火'));break;
  case 'lastlight':say(when(a==='rich'?'支付后还剩至少2费':'支付后恰好0费'));break;
  case 'forge':say(a?'炉温'+(a>0?'+':'')+a:'',when('调整后在3至5度时'));break;
  case 'bells':say(a?'敲响'+a+'拍':'保留拍数',when('满3拍时'));break;
  case 'geode':say(({mine2:'取得2枚原石',mine1:'取得1枚原石',refine:'尽量把原石全部提纯为晶体',cut:'将1枚原石提纯为晶体',
   gems:when('收走全部晶体，每枚'),ore:when('收走全部原石，每枚')})[a]);break;
  case 'gale':{
   const move=distance(a);
   say(when('出手前在'+range[Number(a[0])]+'距时'),move?'然后风距'+(move>0?'+':'')+move:'风距不变');break;
  }
  case 'relay':say(when(a?'与上次逐狐目标不同或连续对单敌时':'已有接力目标时'));break;
  case 'banner':say(({blue:'立蓝旗，后两张牌各加45%护盾',gold:'立金旗，后两张牌各抽1张',use:when('有旗时'),take:when('收旗，每次剩余支援')})[a]);break;
  case 'stars':say(({plant:'挂星，已有星光则推进一步',fast:'为已挂的星光推进两步',burst:when('若星光已就绪，收星')})[a]);break;
  case 'falcon':say(({send:'派霜隼追踪目标',follow:when('命中追踪目标时'),flock:when('有追踪目标时'),call:when(d.targetSide==='self'?'召回在外的霜隼':'对追踪目标召回霜隼时')})[a]);break;
  case 'focus':say(when('出牌前手牌'+(a==='wide'?'至少4张':'至多3张')+'时'));break;
  case 'briar':say(typeof a==='number'?'给命中目标附加'+a+'层荆棘':when(({any:'场上有荆棘时',pick:'收取目标全部荆棘，每层',tangled:'目标有荆棘时'})[a]));break;
  case 'coil':say(when('出牌前弃牌堆至少'+a+'张时'));break;
  case 'storm':say(when(phase[a]+'，原费'+({down:'低于',up:'高于',same:'等于'})[a]+'上一张时'));break;
  case 'clock':say(typeof a==='number'?'存'+a+'枚时砂，下回合每枚返1费':when((a==='spend'?'消耗':'保留')+'所有时砂，每枚'));break;
  case 'elixir':say('加入'+tint[a]+'色药剂，集齐两份即调和',when('本次触发调和时'));break;
  case 'prism':say(when('本回合含此牌每种武器系（最多4种）'));break;
  default:throw Error('Missing description '+d.id);
 }
 if(d.role==='basic')say('紧接的同武器卡减1费，含基础牌');
 if(d.once)say('同名每回合限1次');
 return parts.filter(Boolean).join('。')+'。';
}
function install(G,R) {
 const content=()=>G.getContent(),def=(s,id)=>G.definition(s,id);
 const data=()=>content().arsenal;
 const original=d=>d?.origin||d?.id;
 const styleOf=d=>d?.link?'link':d?.style||d?.schoolId||(d?.katanaSet===1?'oboro':'other');
 const allDecks=()=>({...content().katanaPresets,...data()?.presets});
 const isLegal=d=>!!d&&d.kind==='combat'&&!d.designStatus&&!d.pendingRedesign&&!d.summonOwner&&!G.targeting.pending(d);
 const last=(s)=>def(s,s.battle.previousCard)?.cost;
 function legal(s,list,recipe=false){
  // Removing 归卷之印 lowers the current limit, but a stored list can still contain 40.
  const max=recipe?30+(content().cards.gray_archive?.rules?.deckMax||0):(s.deckMax||30);
  if(!Array.isArray(list)||list.some(id=>typeof id!=='string'||!has(content().cards,id)||!isLegal(content().cards[id])))return '这套牌含有不可用的卡牌。';
  if(list.length>max)return '牌组上限为'+max+'张。请移除多余的牌，或在安全房间装备「归卷之印」。';
  // A saved recipe can outlive a mastery unlock when an earlier checkpoint is restored.
  // Validate composition on import. Equipping still requires current ownership.
  const owned=recipe?Object.fromEntries(list.map(id=>[id,R.deckCopyLimit(content().cards[id])])):s.souls.red;
  return R.validateDeck(list,owned,content().cards,{max})[0]||'';
 }
 // The first stored weapon teaches the family in one receipt. Mastery adds
 // the third copy of each shift. Older collections may already have all three.
 function learn(s,type,legacy=false){
  const {groups,styles,links}=data(),red=s.souls.red;
  const family=type==='刀'?'katana':Object.keys(groups).find(k=>groups[k][0]===type);
  if(!family)return;
  const grant=(id,n=content().cards[id].copies)=>{red[id]=Math.max(red[id]||0,n);};
  for(const set of Object.values(styles))if(set.family===family)for(const id of set.cards)grant(id);
  for(const id of links){
   const link=content().cards[id].link;
   if(link.family!==family)continue;
   if(link.kind==='weapon'){
    if(type!=='刀'){grant(id);grant('link_weapon_katana');}
   }else grant(id,legacy||type==='刀'?3:2);
  }
 }
 function regionGift(s){
  const type=data()?.route[s.zone];
  if(!type||s.zone===0||s.battle||s.gameOver||s.weaponTypesOwned.includes(type))return;
  if(s.items.length>=200)return G.log(s,'仓库已满，在本区域分解一件装备即可领取'+type+'系武器。');
  G.giveGear(s,G.makeGear(s,s.zone,'weapon','common',type,G.gearTemplate(s.zone,'weapon',type).id));
 }
 function migrate(s) {
  if(!s||!data()||s.battle)return;
  if(s.arsenalVersion!==data().version){
   learn(s,'刀');
   for(const [family,[type]] of Object.entries(data().groups)){
    if(s.weaponTypesOwned.includes(type)||s.souls.red[data().bases[family]])learn(s,type,true);
   }
   s.arsenalVersion=data().version;
  }
  // A prior save never loses an active deck, even when a library entry is unavailable.
  if(!Array.isArray(s.weaponDecks))s.weaponDecks=[];
  // A v6 save may already have removed the capacity passive with 31–40 equipped.
  // Keep the complete recipe and make the active list usable without changing gear.
  const limit=s.deckMax||30;
  if(s.deck?.length>limit&&!s.graySlots?.includes('gray_archive')&&!legal(s,s.deck,true)){
   const current=s.deck.slice(0,limit);
   if(!legal(s,current)){
    let stored=s.weaponDecks.find(v=>v.cards.length===s.deck.length&&v.cards.every((id,i)=>s.deck[i]===id));
    if(!stored){
     const names=new Set(s.weaponDecks.map(v=>v.name));
     let n=1;while(names.has('容量恢复 '+n))n++;
     stored={name:'容量恢复 '+n,cards:[...s.deck]};s.weaponDecks.push(stored);
    }
    s.deck=current;
    G.log(s,'当前上限'+limit+'张，完整牌组保留在「我的牌组」· '+stored.name);
   }
  }
  if(s.checkpoint&&s.checkpoint!==s)migrate(s.checkpoint);
 }
 function preset(s) {
  return Object.entries(allDecks()).find(([,cards])=>cards.length===s.deck.length&&cards.every((id,i)=>s.deck[i]===id))?.[0];
 }
 function edit(s,a) {
  const fail=reason=>({ok:false,reason});
  if(s.battle||s.gameOver||G.world?.tutorial(s))return fail('战斗、教学或倒下时不能编组。');
  migrate(s);
  const list=s.weaponDecks,slot=a.slot,stored=Number.isInteger(slot)&&slot>=0&&slot<list.length?list[slot]:null;
  if(a.kind==='delete'){
   if(!stored)return fail('找不到自选牌组。');
   list.splice(slot,1);return {ok:true};
  }
  const next=a.kind==='load'?stored?.cards:a.cards;
  const error=legal(s,next);if(error)return fail(error);
  if(a.kind==='save'){
   const name=typeof a.name==='string'?a.name.trim():'';
   if(!name||[...name].length>24||/[<>'"\x60&\\;\u0000-\u001f]|(?:java|vb)script\s*:|data\s*:|url\s*\(/iu.test(name)||Object.hasOwn(Object.prototype,name)||name==='prototype')return fail('请用1至24字的名称，避免特殊符号。');
   if(slot!=null&&!stored)return fail('找不到要更新的牌组。');
   if(list.some((r,i)=>i!==slot&&r.name===name))return fail('名称已使用，请另取名称，或更新原牌组。');
   list[stored?slot:list.length]={name,cards:[...next]};
  }else if(!['load','apply'].includes(a.kind))return fail('未知的编组操作。');
  if(!preset(s)&&s.deck.join()!==next.join())s.katanaSavedDeck=[...s.deck];
  s.deck=[...next];G.log(s,(a.kind==='save'?'保存并换装':'换装')+'自选牌组 · '+next.length+'张');
  return {ok:true};
 }
 function beginTurn(s){
  const b=s.battle,a=b.arts;
  if(!a||b.summon)return;
  a.lit=a.seeds||0;a.seeds=0;a.free={};
  if(a.sand){b.energy+=a.sand;G.log(s,'时砂返还 '+a.sand+' 费');a.sand=0;}
 }
 function support(s,d){
  const b=s.battle,a=b.arts;
  if(!a||b.summon)return;
  a.plays=(a.plays||0)+1;
  if(!a.flags||d?.style==='banner'&&['gold','blue','take'].includes(d.ability))return;
  G.effect(s,a.flag==='gold'?{op:'draw',amount:1}:{op:'shield',ratio:.45},{card:d,source:'player'});
  G.log(s,(a.flag==='gold'?'金旗 · 抽1张':'蓝旗 · 护盾45%')+' · 余'+(--a.flags)+'次');
 }
 const starWait=a=>a.star==null?null:Math.max(0,a.star-(a.plays||0));
 const air=(b,a)=>active(b,a.falcon);
 function live(s,k){
  const b=s.battle;if(!b)return '';
  const a=b.arts||{},prev=last(s),e=b.enemies[b.enemyIndex];
  switch(k){
   case 'twilight':return '光相 '+(signs[a.light]||'未定');
   case 'swarm':return '连击 '+(b.comboHits||0);
   case 'sleight':return '手牌 '+b.hand.length+'张';
   case 'oath':return '护盾 '+b.block;
   case 'zenith':return '星火 '+(a.lit||0)+' / 待发 '+(a.seeds||0);
   case 'lastlight':return '余能 '+b.energy;
   case 'forge':return '炉温 '+(a.heat||0)+'/6';
   case 'bells':return '钟拍 '+(a.beats||0)+'/3';
   case 'geode':return '原石 '+(a.ore||0)+' · 晶 '+(a.gems||0);
   case 'gale':return '风距 '+range[a.range||0];
   case 'relay':return '接力 '+(active(b,a.fox)?'敌'+(b.enemies.findIndex(t=>t.instanceId===a.fox)+1):'未定');
   case 'banner':return a.flags?tint[a.flag]+'旗 '+a.flags+'次':'旗未立';
   case 'stars':return a.star==null?'未挂星':starWait(a)?'落星余 '+starWait(a)+'步':'星光就绪';
   case 'falcon':return air(b,a)?'追踪 敌'+(b.enemies.findIndex(t=>t.instanceId===a.falcon)+1):'霜隼待命';
   case 'focus':return (b.hand.length>3?'散光 ':'凝光 ')+b.hand.length+'张';
   case 'briar':return '荆棘 '+briars(e)+'/4';
   case 'coil':return '弃牌 '+b.discard.length+'张';
   case 'storm':return '前牌 '+(prev==null?'无':prev+'费');
   case 'clock':return '时砂 '+(a.sand||0)+'/2';
   case 'elixir':return '素材 '+(tint[a.tint]||'未加入');
   case 'prism':return '共鸣 '+Math.min(4,b.typesPlayed?.length||0)+'/4';
   default:return '';
  }
 }
 // The deck editor and battle previews share the same predecessor and destination checks.
 function linkFrom(d,prev){
  const from=prev?.weaponTypes?.[0];
  if(!from||prev.link)return false;
  const same=from===d.weaponTypes[0],style=styleOf(prev);
  return d.link.kind==='weapon'?!same:same&&(prev.role==='basic'||style!=='other'&&style!==d.link.to);
 }
 function linkTarget(d,c){
  return d.link.kind==='weapon'?original(c)===d.link.prefer:c.role!=='basic'&&styleOf(c)===d.link.to;
 }
 // A link marks one physical copy. No other copy can spend that discount.
 function linkPlan(s,d){
  const b=s.battle,{kind,prefer}=d.link;
  const active=linkFrom(d,def(s,b.previousCard));
  const a={...b.arts,free:{...b.arts?.free,[kind]:true}},fx={...d.baseFx};
  const preferred=id=>original(def(s,id))===prefer;
  const technique=id=>linkTarget(d,def(s,id));
  let token;
  if(active&&!reason(s,d)){
   token=b.draw.find(preferred)||b.hand.find(preferred);
   if(!token&&kind==='style')token=b.draw.find(technique)||b.hand.find(technique);
  }
  const search=token&&b.draw.includes(token);
  if(search)fx.draw=0;
  const hint=token?(search?'检索':'手中')+'「'+def(s,token).name+'」 · 紧接此牌减1费':
   reason(s,d)||(active?'手牌和牌堆中无目标，普通抽牌':'未衔接 · '+d.designIntent+'可触发');
  return {a,fx,token,search,boosted:!!token,setup:token?1.2:0,note:asText(fx)+' · '+hint};
 }
 // Preview is intentionally pure. The selected physical card has not yet left the hand.
 function plan(s,d,index,cost=G.cardCost(s,d.id)) {
  if(d.link)return linkPlan(s,d);
  const b=s.battle,e=b.enemies[b.enemyIndex],a={...b.arts};
  const m=d.ability,fx={...d.baseFx},k=d.style,n=b.hand.length;
  let factor=0,spent=0,recipe='',bloom=0,thorns=0,setup=0;
  if(d.once)a.free={...a.free,[original(d)]:true};
  const cap=(key,delta,max)=>a[key]=clamp((a[key]||0)+delta,max);
  switch(k){
   case 'twilight':{
    const side=m||-(a.light||-1);
    factor=!!a.light&&side!==a.light;
    a.light=side;setup=.12;break;
   }
   case 'swarm':factor=m>0&&(b.comboHits||0)>=m;break;
   case 'sleight':factor=({left:index===0,right:index===n-1,mid:index>0&&index<n-1,edge:index===0||index===n-1})[m];break;
   case 'oath':
    if(m==='held')factor=b.block>0;
    else if(m){spent=Math.floor(b.block*m);fx.power+=Math.min(180,Math.round(spent*100/Math.max(1,s.atk)));}
    break;
   case 'zenith':factor=a.lit||0;setup=.25*Math.min(m,3-(a.seeds||0));cap('seeds',m,3);break;
   case 'lastlight':factor=m==='empty'?b.energy===cost:b.energy-cost>=2;break;
   case 'forge':{
    const heat=cap('heat',m,6);factor=heat>=3&&heat<=5;setup=heat===6?-.3:heat===2?.15:0;break;
   }
   case 'bells':{
    const now=(a.beats||0)+m;factor=now>=3;a.beats=now%3;setup=a.beats*.08;break;
   }
   case 'geode':
    if(m==='mine2'||m==='mine1'){cap('ore',m==='mine2'?2:1,3);setup=.28;}
    else if(m==='refine'||m==='cut'){
     const amount=Math.min(a.ore||0,m==='cut'?1:3,3-(a.gems||0));
     cap('gems',amount,3);cap('ore',-amount,3);setup=amount*.42;
    }else {factor=a[m]||0;a[m]=0;}
    break;
   case 'gale':factor=(a.range||0)===Number(m[0]);cap('range',distance(m),2);break;
   case 'relay':
    factor=m?!!a.fox&&(a.fox!==e.instanceId||living(b).length===1):active(b,a.fox);
    if(m)a.fox=e.instanceId;
    break;
   case 'banner':
    if(m==='blue'||m==='gold'){setup=a.flags?-.25:.44;a.flag=m;a.flags=2;}
    else if(m==='take'){factor=a.flags||0;a.flags=0;}
    else factor=!!a.flags;
    break;
   case 'stars':
    if(m==='plant'&&a.star==null){a.star=(a.plays||0)+3;setup=.35;}
    else if(m==='fast'&&starWait(a)>0){a.star--;setup=.35;}
    else if(m==='burst'&&starWait(a)===0){factor=1;delete a.star;}
    break;
   case 'falcon':
    if(m==='send'){setup=air(b,a)?0:.36;a.falcon=e.instanceId;}
    else {
     factor=m==='flock'||d.targetSide==='self'?air(b,a):a.falcon===e.instanceId;
     if(m==='call'&&factor)delete a.falcon;
    }
    break;
   case 'focus':factor=m==='wide'?n>=4:n<=3;break;
   case 'briar':
    if(typeof m==='number'){thorns=m;setup=.27*m;}
    else if(m==='pick'){bloom=briars(e);factor=bloom;}
    else factor=m==='any'?living(b).some(t=>briars(t)):briars(e)>0;
    break;
   case 'coil':factor=m>0&&b.discard.length>=m;break;
   case 'storm':{
    const prev=last(s);factor=prev!=null&&({down:d.cost<prev,up:d.cost>prev,same:d.cost===prev})[m];break;
   }
   case 'clock':
    if(typeof m==='number'){setup=.36*Math.min(m,2-(a.sand||0));cap('sand',m,2);}
    else{factor=a.sand||0;if(m==='spend')a.sand=0;}
    break;
   case 'elixir':
    if(!a.tint){a.tint=m;setup=.2;}
    else{
     factor=1;const pair=[a.tint,m].sort().join('-');
     const [key,amount,detail]=({
      'blue-red':['shield',100,'赤蓝 · 护盾100%'],
      'blue-gold':['draw',2,'蓝金 · 抽2张'],
      'gold-red':['refund',1,'赤金 · 返1费']
     })[pair]||['shield',60,'同色 · 护盾60%'];
     fx[key]=(fx[key]||0)+amount;recipe=detail;delete a.tint;
    }
    break;
   case 'prism':factor=Math.min(4,new Set([...(b.typesPlayed||[]),...G.effectiveTypes(s,d)]).size);break;
   default:throw Error('Unknown weapon school '+k);
  }
  for(const [key,v] of Object.entries(d.bonusFx))if(factor)fx[key]=(fx[key]||0)+v*Number(factor);
  if(fx.pitch)fx.pitch=Math.min(fx.pitch,Math.max(0,n-1));
  if(fx.recall)fx.recall=Math.min(fx.recall,b.discard.length);
  const boosted=!!(spent||recipe||(factor&&Object.keys(d.bonusFx).length));
  const flag=a.flags&&!(k==='banner'&&m!=='use')?(a.flag==='gold'?'金旗抽1张':'蓝旗护盾45%'):'';
  const note=[asText(fx,d.targetMode==='all'),spent?'消耗'+spent+'护盾':'',recipe,flag].filter(Boolean).join(' · ');
  return {a,fx,factor:Number(factor),spent,recipe,bloom,thorns,boosted,note,setup};
 }
 function resolve(s,d,ctx,result){
  const b=s.battle,e=b.enemies[b.enemyIndex],{a,fx,spent,bloom,thorns,note}=result;
  b.arts=a;
  if(result.search)G.katana.search(s,original(def(s,result.token)));
  if(spent)b.block-=spent;
  if(bloom)e.states=e.states.filter(st=>st.id!=='荆棘');
  const before=b.events.length;
  if(fx.power)G.effect(s,{op:'damage',mult:fx.power/100,hits:fx.hits||1,targetMode:d.targetMode},ctx);
  if(thorns){
   // Apply once to each living unit actually hit. Evaded targets receive no thorns.
   const affected=new Set(b.events.slice(before).filter(x=>x.type==='damage'&&x.skillId===d.id).map(x=>x.target));
   for(const t of living(b))if(affected.has(t.instanceId)){
    let st=marked(t,'荆棘');
    if(!st){st={id:'荆棘',source:'player',stacks:0,clock:'enemy-action'};t.states.push(st);}
    st.stacks=Math.min(4,st.stacks+thorns);st.remaining=2;st.damage=Math.max(1,Math.round(s.atk*.25));
    b.events.push({type:'state',target:t.instanceId,id:st.id,stacks:st.stacks,turn:b.turn});
   }
  }
  if(fx.shield)G.effect(s,{op:'shield',ratio:fx.shield/100},ctx);
  if(fx.pitch)G.effect(s,{op:'discard',index:0,amount:fx.pitch},ctx);
  if(fx.recall)for(let i=0;i<fx.recall&&b.discard.length;i++){
   const id=b.discard.pop();b.hand.push(id);(b.cardAcquisition??={})[id]='effect';
  }
  if(fx.draw)G.effect(s,{op:'draw',amount:fx.draw},ctx);
  if(fx.refund)G.effect(s,{op:'energy',amount:fx.refund},ctx);
  if(d.style)a.last=d.style;
  const text=d.name+' · '+note;
  b.events.push({type:'school-combo',source:original(d),text,boosted:result.boosted,turn:b.turn});
  G.log(s,text);
 }
 function reason(s,d){
  if(d.link&&s.battle.arts?.free?.[d.link.kind])return '本回合已'+(d.link.kind==='style'?'转式':'换武');
  return d.once&&s.battle.arts?.free?.[original(d)]?'同名卡本回合已使用':'';
 }
 function value(s,id,index) {
  const b=s.battle,d=def(s,id),cost=G.cardCost(s,id);
  const {fx,setup,boosted}=plan(s,d,index,cost);
  const count=d.targetMode==='all'?Math.min(living(b).length,3):1;
  const low=G.actorHP(s)<G.actorMax(s)*.55&&b.block<s.atk;
  const power=(fx.power||0)*(fx.hits||1)*count/100;
  const support=(fx.shield||0)*(low?.92:.32)/100+(fx.refund||0)*.78+((fx.draw||0)+(fx.recall||0))*.23;
  return Math.max(.15,(power+support+setup+(d.role==='basic'?.35:0)+(boosted?.06:0))/Math.max(.36,cost*.85))*2;
 }
 return G.arsenal={data,learn,regionGift,allDecks,live,styleOf,linkFrom,linkTarget,legal,isLegal,migrate,preset,edit,beginTurn,support,plan,resolve,reason,value,briars};
}
return {install,describe,asText};
});
