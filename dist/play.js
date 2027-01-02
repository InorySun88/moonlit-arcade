import {workshopGuide,beastWait} from './workshop-story-state.js'
import {handDetail} from './spear-mark-preview.js'
import {avenueGuide,sealTextEn,discoveryHint} from './chapter-two-route.js'
import {G,catalog,equipment,actual,isLord} from './rpg.js'
import {farewell,lessonCard,sameCard} from './first-battle.js'
import {outerLordLevel} from './chapter-enemy-levels.js'
import {battleLesson} from './first-battle-hud.js'
import {regions} from './regions.js'
import {cellarGuide} from './cellar-plan.js'
import {wallGuide,knowsJuzo} from './outer-wall-plan.js'
import {clamp,fade,lerp,V} from './geometry.js'
import {headNumbers} from './head-numbers.js'
import {benefit} from './rules/resonance.js'
import {skillTint} from './duel.js'
import {feats} from './satchel.js'
import {practiceRound,opponents,availableOpponents} from './practice.js'
import {isPracticeRaid} from './rules/practice-raids.js'
import {trainees,latestChoice} from './practice-roster.js'
import {cardRule,cardNote,category,shadow,forecast,families,available,finishTypes,usesHeat,overheated,coolingRate,heatLock,chargeHeld,pendingCharge,pendingAnswer,inCombo,practiceGateHint} from './combos.js'
import {createSatchel,showDesign,likeness,html,description,ruleLine,crest,illustration,face,gains,meter,styleOptions,styleOptionsFor} from './satchel.js'
import {clauses,setCardBackground,retryCardArt,fullCardArtAttrs,setFullCardArt} from './card-view.js'

// The quartermaster, the orchestra and the cellar each kept a different
// account of the homecoming. Reuse the inscription's claim on revisits.
const inscriptions={
  30:'「铠甲点齐了。要我签收的人，却一个也没回来。」',
  40:'末行涂掉了“万岁”，底下还看得出“安息”。',
  116:'「若见白马独归，别卸鞍。它还要去桥下接人。」',
  135:'碑上最快的一匹马，终点刻在起点的背面。',
  157:'「每副笑脸两个铜子。认出亲人的，面具白送。」',
  172:'幕布背面缝满了名字。金线的断口，恰好接上军旗。',
  216:'「桥上叩两下，我便在井下应一声。今夜还要应几次？」',
  244:'「一杯敬女王，一杯敬生者。第三杯不加水，倒进井里。」',
  258:'灵旗上绣着最后一道军令。「听见第三声，就回家。」',
  278:'「剑折了还能接。来领剑的人，总不能拿铁打吧。」',
  310:'「他们叫我停钟。我把那一分钟藏在钟腹里了。」'
}

const chapelNotes={
  31:'断指下刻着三道短痕。有人往石指上缠了一截钟索。',
  41:'白翼裂开，露出藏在胸口的木片。「唱名时，脚跟不要离地。」',
  123:'「第三声一直没响。我的剑先回家了，替我把门撑住。」',
  133:'「我从钟里拆下一分钟，给桥上那个走得慢的孩子。」'
}
const inscription=s=>(s.zone===1?inscriptions:s.zone===2?chapelNotes:null)?.[s.node]

const $=id=>document.getElementById(id)
const symbol=key=>'<svg aria-hidden="true"><use href="#'+key+'"/></svg>'
const button=(action,label,css='',reason='')=>'<button data-act="'+html(action)+'" class="'+css+'"'+
  (reason?' aria-disabled="true" title="'+html(reason)+'"':'')+'>'+label+'</button>'
const hintKey=(key,label)=>'<kbd>'+html(key)+'</kbd>'+html(label)
const shortName=name=>html(name.replace(/^(秘王|镜影|遗忘者)·.*·/,'$1·'))
const bar=(amount,total,kind='',limit)=>'<span class="hpTrack '+kind+'"><i style="width:'+Math.max(0,100*amount/Math.max(1,total))+'%"></i>'+(limit||[]).map(t=>'<span class="bloodMark" style="left:'+t.hp*100+'%"></span>').join('')+'</span>'
const hp=(id,amount,total,limit)=>'<span class="hp" data-hp="'+html(id)+'"><span><b>'+amount+'</b> / '+total+'</span>'+bar(amount,total,'',limit)+'</span>'
function violetBar(id,n,total){
  return '<span class="violetGauge" data-violet="'+html(id)+'" role="meter" aria-label="紫盾" aria-valuemin="0" aria-valuemax="'+total+'" aria-valuenow="'+n+'">'+
    bar(n,total,'violetTrack')+'<span><em>紫盾</em><b>'+n+'</b> / '+total+'</span></span>'
}
const facePic=(src,boss=false)=>'<span class="portrait'+(boss?' lord':'')+'"><img src="'+src+'" alt=""></span>'
const hex=color=>'#'+color.toString(16).padStart(6,'0')
const nextForm=b=>(b.formIndex||0)%5+1
const tag=(id,n)=>n?'<span class="tag">'+html(id)+' '+html(n)+'</span>':''
const airStatus=u=>(u.airborne?' 浮空':'')+(u.oboroMarks?' 胧 ×'+u.oboroMarks:'')
const airTag=u=>'<span class="airTag" data-air="'+html(u.instanceId)+'">'+airStatus(u)+'</span>'
const lotusTag=u=>u.lotusSeeds||u.lotusLayers?'<span class="lotusTag">'+(u.lotusSeeds?'种子 ×'+u.lotusSeeds:'')+(u.lotusLayers?' 红莲 ×'+u.lotusLayers:'')+'</span>':''
const zenithTag=u=>tag('惩戒',u.oathChastise!=null?'大剑受伤 +50%':'')+tag('天坠易伤',u.zenithVulnerability?'+'+u.zenithVulnerability+'%':'')+tag('枪标',u.spearMarks?'×'+u.spearMarks:'')
const stateNames={charge:'攻击蓄力',counter:'反击架势',lotusSeeds:'红莲种子',lotusLayers:'红莲',attack_up:'攻击提升',bleed:'流血',poison:'中毒',evasion:'闪避',burn:'灼烧',stun:'眩晕',slow:'迟缓',weak:'虚弱',vulnerable:'易伤',shield:'护盾'}
const effects=unit=>(unit.states||[]).filter(st=>st.remaining>0).map(st=>tag(st.name||stateNames[st.id]||st.id,st.remaining)).join('')
const playerPic=facePic(illustration('study-e01-calm'))
const handName=c=>c.mirrorFaceName?'留影 · '+c.mirrorFaceName:c.heldName?'留影 · '+c.heldName:c.name
const handPlan=(s,c,i)=>(c.move||c.link)&&G.combos.plan(s,c,i,G.mirror.needs(c.move)?[]:undefined)
// A refunded vent still has to be payable before the card can resolve.
function ventCue(b,move,p,translate){
  if(move.school!=='clock'||!p?.art?.refund||p.price?.mode!=='vent')return '排热 '+move.use+'%'
  const fee=p.price.amount+'%',net=(p.heatUsed-b.heatUsed)+'%'
  return translate('Vent '+fee+' · Overclock refund · net '+net,'排热 '+fee+' · 超频返还，净排热 '+net)
}
// A HUD repaint replaces the reflection buttons. Keep the player's place, then
// move only the two target lanes if the selected row no longer fits. Never scroll the page.
export function restoreImageTarget(list,previousTop){
  if(previousTop)list.scrollTop=previousTop
  const target=list.querySelector('.marked')
  if(!target)return
  for(const box of [list,list.parentElement]){
    if(box.scrollHeight<=box.clientHeight)continue
    const view=box.getBoundingClientRect(),row=target.getBoundingClientRect()
    if(row.top<view.top)box.scrollTop+=row.top-view.top
    else if(row.bottom>view.bottom)box.scrollTop+=row.bottom-view.bottom
  }
}
// 空格既跳过演出又结束回合。演出刚停时落下的键多半是冲着演出去的，不能替玩家结束回合或关掉战果。
// 按键跳过后留 600 毫秒，自然演完留 250 毫秒；还在连按就顺延，最多到一秒，不会一直按不动。
// 用按下的时刻判断：画面卡住时排队的键，处理得再晚也算早按的。
function strayKeys(){
  let until=0,last=0
  return {
    settle(skipped){const now=performance.now();until=now+(skipped?600:250);last=now+1000},
    stray({timeStamp:at}){if(at>=until)return false;until=Math.min(last,Math.max(until,at+400));return true}
  }
}
export function createPlay({trip:campaign,duel,camera,roster,releaseParkedPracticeFrame,release,reset,hint,pass,viewFromRampart,pickFloor,crossBridge,climbLadder,dropToRoof,pray,coach,partyTalk,preferences,sound,effect,translate,fieldLocked=()=>false,fieldPose=()=>({})}){
  let trip=campaign,s=trip.state,demo=false,oldSpeed
  const full=$('full'),field=$('journey'),hud=$('battle'),message=$('combatMessage'),hand=$('hand')
  const cast=$('cast'),skill=$('skill'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const tutor=battleLesson(hud,translate,G)
  const guided=()=>trip===campaign&&s.openingLesson?.phase==='guide'
  const launchRects=new Map()
  let launchRect,preparedHand=null,playingBeat=null,waitingSettlement=null
  const touch=matchMedia('(any-pointer:coarse)').matches
  if(touch)$('tipLine').textContent='点敌人锁定 · 轻触看牌 · 再点或上滑出牌'
  const keys=strayKeys()
  let opening=false,tabbed=null
  let auto=false,speed=1,autoTimer,hoverTimer,noticeTimer,selection=-1,queued=null,drag=null
  const tip=$('tipLine').textContent
  const open=createSatchel(trip,fieldUI,train,translate)
  let training=null
  const chooser=$('practiceCharacters'),choice=latestChoice(roster.load,roster.discard)
  const rosterTrigger='button[data-act="roster"]'
  const gesture=$('practiceGesture')
  let chooserSession,loadingBurst
  function abortBurst(){
    loadingBurst?.abort();loadingBurst=null;gesture.disabled=false
  }
  const focusRoster=()=>hud.querySelector(rosterTrigger)?.focus({preventScroll:true})
  function train(family,draft,origin=null){
    if(duel.active)return
    const fighter=origin||roster.resident()
    training={family,draft,origin,fighter}
    trip=practiceRound(campaign.state,training,fighter);s=trip.state
    oldSpeed=speed;speed=1
    begin()
  }
  function characters(){
    if(!training||chooser.open)return
    release();command('cancel');choice.cancel();abortBurst()
    const selected=training.fighter.id
    $('trainees').innerHTML=Object.entries(trainees).map(([id,v])=>'<button type="button" data-fighter="'+id+'" aria-pressed="'+(id===selected)+'"><strong>'+v.name+'</strong><small>'+v.weapon+(id===selected?' · 重试':'')+'</small></button>').join('')
    const actor=training.fighter.actor
    gesture.hidden=!(actor?.flourish||actor?.prepareBurst)
    gesture.textContent=actor?.prepareBurst?'岚枪四式 · 奥义':actor?.gesture||'刀镡合蝶'
    $('rosterStatus').textContent=''
    chooserSession=training
    chooser.showModal();$('trainees').querySelector('[aria-pressed=true]').focus()
  }
  chooser.addEventListener('close',()=>{
    if(chooser.open)return
    const session=chooserSession
    chooserSession=null;choice.cancel();abortBurst()
    if(session&&session===training&&duel.active&&!hud.hidden&&!hud.inert&&!document.querySelector('dialog[open]'))focusRoster()
  })
  $('trainees').onclick=e=>{
    const id=e.target.closest('[data-fighter]')?.dataset.fighter,session=training
    if(!session||!chooser.open||!Object.hasOwn(trainees,id))return
    abortBurst()
    $('rosterStatus').textContent='正在准备'+trainees[id].name+'…'
    choice.select(id,fighter=>{
      if(training!==session||!chooser.open)return false
      // Prepare fully before touching the current opponent, camera, or actor.
      const next=practiceRound(campaign.state,session,fighter,trip)
      const kept=end(true,session.fighter===fighter?fighter.actor:null)
      session.fighter=fighter
      if(!kept)fighter.actor?.show?.()
      trip=next;s=trip.state;speed=1
      chooser.close();begin()
    },()=>{if(training===session&&chooser.open)$('rosterStatus').textContent='角色暂时未能载入。可点角色重试，或关闭继续当前演武。'})
  }
  gesture.onclick=async()=>{
    const session=training,actor=session?.fighter.actor
    if(!chooser.open||loadingBurst||!(actor?.flourish||actor?.prepareBurst))return
    choice.cancel()
    let preview
    if(actor.prepareBurst){
      // Keep the chooser open while loading. Another fighter or a dismissal cancels the insert.
      const request=loadingBurst=new AbortController()
      gesture.disabled=true
      $('rosterStatus').textContent='正在准备岚枪四式…'
      try{preview=await actor.prepareBurst(request.signal)}
      catch(error){
        if(!request.signal.aborted){
          abortBurst()
          $('rosterStatus').textContent='岚枪四式暂时未能载入，可点按重试。'
        }
        return
      }
      if(request!==loadingBurst||!chooser.open||training!==session){preview.dispose();return}
      loadingBurst=null;gesture.disabled=false
    }
    chooser.close()
    if(duel.locked)duel.skip()
    if(!preview)actor.flourish()
    else if(duel.previewBurst(preview))hud.classList.add('busy')
    else {preview.dispose();notice('演出尚未就绪')}
  }
  const picker=$('sparring'),match=$('match'),district=$('district')
  district.innerHTML=regions.filter(r=>opponents[r.id]?.length).map(r=>'<option value="'+r.id+'">'+r.name+'</option>').join('')
  function raidChoice(select){
    const {foe,health}=match.elements
    const available=isPracticeRaid(foe.value)&&!trip.actor?.freeOnly
    $('raidMatch').hidden=!available
    if(available&&select)health.value='raid'
    else if(!available&&health.value==='raid')health.value='repeat'
    match.querySelector('[type=submit]').textContent=health.value==='raid'?'开始讨伐':'开始演武'
  }
  match.onchange=e=>raidChoice(e.target.name==='foe')
  function rivals(){
    const current=s.battle.enemies[0].monsterId
    const ids=availableOpponents(campaign.state,district.value)
    $('rivals').innerHTML=ids.map(id=>{
      const name=catalog.monsters[id].name
      return '<label class="'+(isPracticeRaid(id)?'raid':'')+'" title="'+html(name)+'"><input type="radio" name="foe" value="'+id+'" aria-label="'+html(name)+'">'+
        '<img alt="" src="'+likeness(id)+'"><span>'+shortName(name)+'</span></label>'
    }).join('')
    match.elements.foe.value=ids.includes(current)?current:ids[0]
    raidChoice(false)
    showBreakPoint()
    $('rivals').scrollTop=0
  }
  function showBreakPoint(){
    const id=match.elements.foe.value
    if(!availableOpponents(campaign.state,district.value).includes(id))return
    const boss=catalog.monsters[id]
    $('breakPoint').textContent=Math.round(boss.thresholds[1].hp*100)+(boss.winged?'% 展翼':'% 战破')
  }
  $('rivals').onchange=showBreakPoint
  district.onchange=rivals
  $('rivalDesign').onclick=()=>{const id=match.elements.foe.value;if(availableOpponents(campaign.state,district.value).includes(id))showDesign(id,campaign.state)}
  function opponentsMenu(){
    release();command('cancel')
    const b=s.battle
    district.value=catalog.monsters[b.enemies[0].monsterId].zone
    match.elements.phase.value=trip.startPhase
    match.elements.health.value=b.sparring
    rivals()
    picker.showModal()
    $('rivals').querySelector(':checked').parentNode.scrollIntoView({block:'nearest'})
  }
  match.onsubmit=async e=>{
    e.preventDefault()
    if(!trip.style||match.inert)return
    const {foe,health,phase}=match.elements
    if(!availableOpponents(campaign.state,district.value).includes(foe.value))return
    let prepared
    if(foe.value==='lord_6'){
      const garden=duel.prepareGarden()
      prepared=garden.prepared
      match.inert=true
      const button=match.querySelector('[type=submit]'),caption=button.textContent
      button.textContent=translate('Preparing…','正在准备…')
      let cancelled=false
      const cancel=()=>{cancelled=true;prepared?.release()}
      picker.addEventListener('close',cancel,{once:true})
      try{await garden.ready}
      finally{
        picker.removeEventListener('close',cancel)
        button.textContent=caption
        match.inert=false
      }
      if(cancelled)return
      if(!picker.open||!trip.style){cancel();return}
    }
    picker.close()
    duel.close(foe.value)
    trip.match(foe.value,health.value,+phase.value)
    s=trip.state
    $('numbers').replaceChildren()
    begin(prepared)
  }
  // Touch may not set :active until after a short hold. A walk refresh must
  // still replace the pressed button, just as it did before this fast path.
  const fieldPresses=new Set()
  field.addEventListener('pointerdown',e=>fieldPresses.add(e.pointerId),true)
  for(const event of ['pointerup','pointercancel']){
    window.addEventListener(event,e=>fieldPresses.delete(e.pointerId),true)
  }
  window.addEventListener('blur',()=>fieldPresses.clear())
  function fieldUI(fromWalk=false){
    if(!trip.active)return
    // Reuse the ordinary field action. Do not expose an atlas, deck, item,
    // ladder or shortcut action between the saved encounter and its first deal.
    if(trip.encounterReady){
      field.innerHTML=button('interact',hintKey('E',translate('Restart this encounter','重新开始这场战斗')),'prompt')
      field.title=translate('Restored to just before this encounter.','已回到本场战斗开始之前。')
      return
    }
    const tip=trip.prompt(),prompt=tip===beastWait[1]?translate(...beastWait):tip==='向圣像祈祷 · 存档'?translate('Pray · Save','祈祷存档'):tip==='先击败外墙的裂城兽'?translate('Defeat Moonbreaker to open this passage',tip):tip==='查看潮纹封印'?translate('Inspect tide seal',tip):
      tip==='移开星图车'?translate('Move the chart cart',tip):
      tip==='推开镜匣回程小门'?translate('Unbolt the lens-room return gate',tip):
      tip==='抽开邮袋侧闸的内闩'?translate('Unbolt the dispatch shutter',tip):
      tip==='扳动机关'?translate('Operate the mechanism',tip):tip==='查看工坊正门'?translate('Inspect the workshop gate',tip):
      tip==='调查金针封纹'?translate('Inspect the needle seal',tip):tip==='查看西侧配重'?translate('Inspect the western counterweight',tip):
      tip==='绞起西侧配重'?translate('Raise the western counterweight',tip):
      tip==='与墙边的人交谈'?translate('Talk to the person by the wall',tip):
      tip==='告诉重藏城门的事'?translate('Tell Juzo about the gate',tip):
      tip==='听重藏自言自语'?translate('Listen to Juzo',tip):tip==='看重藏开路'?translate('Watch Juzo clear the way',tip):
      tip.startsWith('礼拜堂封印：')?translate(sealTextEn(s),tip):tip==='请先沿大道调查礼拜堂北扉。'?translate('Inspect the chapel entrance first',tip):
      tip==='可沿原路返回大道南门。'?translate('Return along the south entrance to the Avenue',tip):
      tip==='调查听风楼铜纹'?translate('Inspect the Listening Tower mark',tip):
      tip==='与重藏交谈'?translate('Speak to Juzo',tip):tip==='与藤乃交谈'?translate('Speak to Fujino',tip):tip
    const r=trip.current(),lord=isLord(r)&&!trip.atTree()
    const next=G.xpThreshold(s.lv+1),start=G.xpThreshold(s.lv)
    const n=trip.record().position
    const first=s.zone===0&&!s.bestiary.mob_0_0&&!s.bestiary.court_ember&&s.node===0
    const passage=trip.passage(),gate=passage&&(passage.name?passage:regions[passage.to])
    const stop=trip.bridge,sight=viewFromRampart()
    if(sight?.looking){
      field.innerHTML=button('pass',hintKey('G',sight.label),'prompt passage lookout')
      return
    }
    // A fallen lord's countdown follows the way on instead of hiding it.
    const reason=lord?trip.bossReason():'',wait=reason.match(/^重生还需 (\d+) 秒$/)?.[1]
    const dest=trip.tower?(trip.landing?'选择要去的楼层':stop?'可沿桥步行或使用捷径':'循金色光环前往升降梯'):first?translate('Follow the golden line north past the Candle Altar.','沿金线向北，穿过烛火祭坛'):wait?'':reason===beastWait[1]?translate(...beastWait):reason
    const note=trip.record().rewardClaimed&&trip.record().last?.kind!=='inscription'&&inscription(s)
    const [west,east]=trip.map.avenuePlan?.seals||[]
    const flank=west?.open&&east?.open?'两侧门已开':west?.open?'西出还甲门':east?.open?'东出止乐门':''
    const approach=flank&&'北穿盾阵　·　'+flank
    const needle=trip.needleGuide
    const way=needle?translate(...needle):trip.map.keep?({
      0:'北进王座厅　·　西上扶壁，东下运柩道',
      1:trip.map.keep.liftOpen?'井前乘梯去主塔上层':'升降梯要从主塔上层放下',
      6:'绕井南返　·　北行寻找守陵道',
      2:'北穿守陵道　·　通往王族墓穴'
    })[s.node]:trip.map.chapel?({
      1:'穿过铜门，沿金边地毯走到悬钟下',
      0:'北上唱诗席　·　西绕雨院，东下洗礼池',
      2:s.worldState?.receipts?.wing_2_50?.status==='done'?'悬钟下已经没人了　·　沿北阶登上唱诗席':trip.map.chapel.devices[0].open?'钟停了。守军只剩一人，北上唱诗席。':'悬钟下有两名守卫　·　西院可断钟索',
      7:'北穿双排银管，登书桥去藏书库',
      13:'风琴中间的金阶通往书桥，两侧回廊通往桥下',
      16:'向东穿落锤廊，在卫所南侧沿钟索下行',
      17:'南下可断钟索　·　西南弦梯通往玫瑰花窗',
      44:'抬头看书桥。循桥底金线南返，便是风琴踏板。',
      51:'北下暗阶到井底，沿水车西岸找上层出口',
      71:'沿雨池西岸北行，穿过石门上送钟楼',
      54:'北上烛台阶，在高处沿廊向南折回唱诗席',
      55:'踏板回了两下。银绫用脚跟补上第三下。北上书桥。',
      82:trip.map.chapel.devices[0].open?'断索垂在水里，东门已开。':'拉断钟索，东门直通司钟小门',
      87:'西去沉蜡岸，沿暖灯上行　·　向东可绕回井口',
      97:'向西回唱诗席　·　东上高音廊，去玫瑰花窗',
      98:s.worldState?.receipts?.wing_2_52?.status==='done'?
        '玫瑰窗下，一只手轻轻弯了弯指头。银绫也答了一次。「我在这儿。」　·　北去藏书库':
        '北面是藏书库。回头望去，悬钟后亮着那扇玫瑰花窗。',
      104:'向南俯瞰大道　·　沿两侧高廊可找到镜门',
      33:'西端的镜门通往斜钟楼，悬梯须从主塔高处放下',
      34:'东端的镜门通往汐刻楼，悬梯须从时计塔高处放下',
      117:'北至主塔南扉　·　西登哨所，东侧可祈祷',
      127:'北至时计塔南扉　·　西登哨所，东侧可祈祷'
    })[s.node]:s.zone===5&&s.node===0&&!trip.tower&&!trip.area(9).vintage.tide.open?'逆潮闸须从猩红酒窖一侧开启':trip.map.vintage?cellarGuide(trip):trip.map.survey?.plan?trip.map.survey.plan.hints?.[s.node]:trip.map.curtain&&!trip.tower?wallGuide(trip.map.curtain,s.node,G.chapterOne.active(s),s.roomExploration.gateTalk,translate,knowsJuzo(s),trip.place,s.roomExploration.starBridgeSeen):s.zone===1&&!trip.tower&&({
      0:trip.map.outerGate?.open?approach||'前方仪仗分两路　·　西营或东院':'南门正中有横闩，抽开可回外墙',
      56:approach||'盾阵拦路　·　西进军械厅，东入礼乐厅',
      48:approach||'北面是断路　·　南回仪仗，从两翼绕行',
      52:flank?flank+'　·　绕到合军歇所':'门闩在外侧　·　南回仪仗，从两翼绕行',
      3:'三副空甲各留下一件遗物　·　北侧有圣像',
      9:'西面鸦旗低垂　·　旗后藏着试炼',
      14:'沿裁旗所穿过针廊，可从内侧开还甲门',
      54:'东进穿针廊，北到还甲门',
      10:'向北到还甲门　·　抽开门闩可回盾阵',
      11:'东侧门闩通盾阵　·　东北去合军歇所',
      17:'东进礼乐厅，绕到军饷房',
      18:'西入军饷房　·　穿过号手长房绕开盾阵',
      51:'向北穿过号手长房',
      49:'北到止乐门　·　抽开门闩可回盾阵',
      21:'西侧门闩通盾阵　·　西北去合军歇所',
      34:'断桥向北　·　西侧运酒廊通往地下',
      58:'再往前一步，就是女王的凯旋庭',
      38:'抬头是鹰门桥　·　脚下是运酒暗门',
      53:'洗尘泉恢复生命　·　北面中庭可存档',
      70:'北上白蔷薇圣阶　·　东西马桩通往城墙',
      67:'沿七级圣阶北行，进入礼拜堂',
      68:trip.map.postern?.open?'东回酒窖　·　北上中庭，西下悬杯井':'东壁暗门须从酒窖一侧开启',
      29:'东面是鹰门暗门，往西沿井下探',
      78:'西面是王冠，东面是星钟　·　桥两头向南有镜门',
      86:'镜门只通折剑楼　·　主塔南扉须从塔内开启',
      87:'镜门只通回音楼　·　时计塔南扉须从塔内开启',
      92:'断剑悬梯通往外墙　·　从主塔高处折回可放梯',
      93:'星钟悬梯通往外墙　·　从时计塔高处折回可放梯',
      94:'北面放梯下西墙　·　南穿拱门回外墙',
      95:'北面放梯下东墙　·　南穿拱门回外墙',
      106:'向北穿过卸鞍坪，沿东侧石阶可上西墙',
      166:'向西上东墙　·　向东下乐池',
      186:'东去乐师的秘仪，西开便门回马桩',
      214:'北面由灌装台下楼，穿过压榨机房可绕回桶库',
      245:'东下抬棺房，去找第三只杯子',
      255:'西侧骨门后传来敲击声',
      271:'北至主塔南扉，西边刀匠的炉火还没熄',
      303:'北至时计塔南扉　·　两座工坊由钟腹相连'
    })[s.node]
    const openingGuide=trip.waitingPrayer?translate('Return to the white-winged statue and choose Pray · Save.','返回白翼圣像，走近后选择「祈祷存档」。'):trip.lessonPost&&(s.node===0||s.node===1)&&translate('Walk up to the ember spirit to enter battle.','走近前方的焰心火妖，就会自动进入战斗。')
    const wind=trip.windGuide
    const route=avenueGuide(s)
    const wall=trip.map.curtain,cart=wall?.ruins?.cart
    // This lookout also offers a separate chapel panorama. Only the ordinary
    // walking camera can see the crescent and bridge that unlock the chart cart.
    const bearing=!trip.tower&&cart&&!cart.open&&!wall.clock.open&&!s.roomExploration.starBridgeSeen&&
      s.node===cart.watch.id&&n===cart.watch.cell&&translate('At the broken edge, look across the gap at the crescent. Stay in walking view, not the chapel lookout.','走到断桥边，用行走视角看对岸桥上的新月，不用「眺望礼拜堂」。')
    const line=openingGuide||dest||(wind&&translate(...wind))||note||(route&&translate(...route))||workshopGuide(s,translate)||bearing||way||''
    const gear=equipment(s,'weapon'),risk=trip.risk
    const riskLabel={safe:translate('None','无'),low:translate('Low','低'),rising:translate('Rising','中'),high:translate('High','高')}[risk]
    const markup=button('gear',playerPic+'<span class="walkBars"><span class="row"><strong>银绫</strong><em>Lv. '+s.lv+'</em></span>'+
      hp('walk',s.hp,s.maxhp)+bar(s.xp-start,next-start,'xp')+'<small class="fieldRisk" data-risk="'+risk+'">'+
      translate('Roaming: ','随机遇敌：')+riskLabel+'</small></span>','file')+
      '<div class="fieldControls"><div class="fieldMenu">'+button('gear',hintKey('B',translate('Gear / Assists','装备·伙伴技')))+button('deck',hintKey('J',translate('Deck','牌组')))+
      (trip===campaign&&trip.canPartyTalk?button('party',translate('Party','队伍')):'')+'<span>'+s.gold+' G</span></div>'+
      '<div class="guide'+(bearing&&line===bearing?' starBearing':'')+'">'+html(line)+(wait?'<span class="respawn">'+(line&&translate(' ','　·　'))+translate('Rematch in ','重生还需 ')+'<i>'+wait+'</i>'+translate(' s.',' 秒')+'</span>':'')+'</div></div>'+
      (stop?button('bridge',hintKey(trip.landing?'G':'E',trip.landing?'直达 '+stop.level+'F · '+stop.name:'直达升降梯'),'prompt passage'+(trip.landing?' second':'')):'')+
      (trip.landing?button('lift',hintKey('E','乘坐升降梯'),'prompt boss'):'')+
      (sight?button('pass',hintKey('G',sight.label),'prompt passage'+(prompt?' second':'')):'')+
      (gate?button('pass',hintKey(prompt?'G':'E','前往'+gate.name),'prompt passage'+(prompt?' second':'')):'')+
      (prompt?button('interact',hintKey('E',prompt)+(lord?' <em>Lv. '+(s.zone===0&&r.type==='主Boss'?outerLordLevel:G.court.areaLevel(s,s.zone)+(r.type==='主Boss'?6:9))+'</em>':''),'prompt'+(lord?' boss':'')):'')
    // Compare the live markup, not a cache: the boss ticker and other
    // scene/UI updates may have changed this subtree since the last walk.
    if(fromWalk!==true||lord||fieldPresses.size||field.matches(':focus-within, :active')||
      field.querySelector('.prompt')||field.innerHTML!==markup)field.innerHTML=markup
    field.title=gear?gear.name+' · '+(trip.tower?trip.map.area.tower:(trip.map.curtain?.story&&s.node===92?trip.map.zones.get(92).name:r.name.split(' · ').at(-1))+' '+n):''
  }
  function walk(player,yaw,metres=0){
    const change=trip.enter(player,yaw)
    if(change?.workshop){coach.workshop(change.workshop);return}
    const risk=change?.ok===false||change?.grilleHint?null:trip.walkRisk(player,yaw,metres)
    if(risk&&!risk.ok)hint(risk.reason)
    if(!change&&!risk)return
    if(change&&!change.ok)hint(change.reason)
    if(change?.items?.length)hint('获得 '+change.items.map(g=>g.name).join(' · '))
    if(s.battle||trip.receipt||s.gameOver)return begin()
    fieldUI(true)
    const post=change?.ok&&trip.barracksTalk
    if(post==='volley'||post==='after'||post==='recovery'||post==='token')coach.barracks(post)
    else if(change?.mutter)coach.barracks('listen')
    else if(change?.grilleHint)coach.grilleHint(change.grilleHint)
  }
  function interact(){
    const {pos,yaw}=fieldPose(),res=trip.interact(pos,yaw)
    // On short screens the gate's missing seals and return route only appear here.
    if(!res.ok)return hint(res.reason===discoveryHint[1]?translate(...discoveryHint):res.reason,trip.map.vintage?.tide.id===s.node?4700:undefined)
    if(s.battle||trip.receipt||s.gameOver)return begin()
    if(res.workshop)return coach.workshop(res.workshop)
    if(res.talk)return coach.barracks(res.talk)
    if(res.prayer){
      fieldUI()
      const message=res.event?.text||translate('Prayer answered · Checkpoint saved','祈祷完成 · 已记录归返地点'),earned=[]
      if(res.blessing?.crystals)earned.push(translate('Soul Crystals +','魂晶 +')+res.blessing.crystals)
      if(res.blessing?.archive)earned.push(translate('Archive Seal unlocked','获得「归卷之印」'))
      return pray(res.prayer,trip.error||[message,...earned].join(' · '),trip.error||earned.join(' · '))
    }
    if(res.ladder)return climbLadder(res.ladder)
    if(res.drop)return dropToRoof(res.drop)
    if(res.cut)effect('sheathe')
    if(res.rest)hint('已休息 · 生命恢复，记录了归返地点')
    else{
      const list=gains(res.loot||{})
      const note=res.event?.kind==='inscription'&&inscription(s)
      if(note)hint(note+'　'+list.join('　'),4700)
      else if(list.length)hint('获得 '+list.join('　'),list.length>3?4700:undefined)
      else hint(res.event?.en?translate(res.event.en,res.event.text):res.event?.text?.slice(0,64)||'调查完成')
    }
    fieldUI()
  }
  function fieldAction(name){
    if(trip.encounterReady)return name==='interact'?interact():undefined
    if(duel.active||fieldLocked()&&name!=='gear'&&name!=='deck')return
    release()
    if(name==='party')return trip===campaign&&trip.canPartyTalk&&partyTalk()
    if(name==='gear'||name==='deck')open(name)
    if(name==='lift'||name==='interact'&&trip.landing)return pickFloor()
    if(trip.bridge&&(name==='bridge'||name==='interact'||name==='pass'&&trip.landing))return crossBridge()
    if(name==='pass'||name==='interact'&&trip.passage()&&!trip.prompt())return pass()
    if(name==='interact')interact()
  }
  field.onclick=e=>fieldAction(e.target.closest('[data-act]')?.dataset.act)
  function voice(){
    const b=$('arenaTools').querySelector('[data-act="sound"]')
    if(!b)return
    const on=$('sound').getAttribute('aria-pressed')==='true'
    b.setAttribute('aria-label',$('sound').getAttribute('aria-label'))
    b.setAttribute('aria-pressed',String(on))
    b.innerHTML=symbol(on?'audio-on':'audio-off')
  }
  const chainBox=$('chain'),counter=$('chainCount'),chainScale=$('chainScale'),scaleFill=$('scaleFill')
  function chain(count=s.battle?.comboHits,scale=s.battle?.scale??100){
    chainBox.hidden=!count
    if(!count)return
    if(counter.textContent!==String(count)){
      counter.textContent=count
      if(!reduced.matches)counter.animate([{scale:'1.28',color:'#fff'},{}],{duration:192,easing:'ease-out'})
    }
    chainScale.textContent='补正 '+scale+'%'
    scaleFill.style.transform='scaleX('+scale/100+')'
  }
  function assistStatus(b,p){
    const why=G.partyAssists.reason(s,p.id),state=!why&&duel.assistState(p.id)
    const waiting=state==='loading'||state==='idle'
    const note=waiting?translate('Loading '+p.name+'…',p.name+'准备中…'):
      state==='failed'?p.trial?translate('Caption fallback · Assist available','演出以文字提示 · 可助战'):translate('Load failed · Retry','载入失败 · 点此重试'):''
    return {note,reason:why||(waiting?note:''),ready:!why&&(!note||p.trial&&state==='failed')}
  }
  function assistChanged(){
    // Do not rebuild the open loadout selector or move keyboard focus when
    // a model finishes loading. Inactive/old scenes never dispatch anything.
    const b=s.battle,p=b&&G.partyAssists.active(s),btn=hud.querySelector('[data-act="partyAssist"]')
    if(!p||!btn||btn.parentElement.dataset.owner!==p.id)return
    const {note,reason,ready}=assistStatus(b,p)
    btn.querySelector('.assistAvailability').textContent=note
    btn.classList.toggle('assistFull',ready)
    if(reason){btn.setAttribute('aria-disabled','true');btn.title=reason}
    else{btn.removeAttribute('aria-disabled');btn.removeAttribute('title')}
  }
  function assistPanel(b){
    const A=G.partyAssists,p=A.active(s)
    if(!p||trip.style||b.summon||b.worldEventId==='encounter_early_flow_guard')return ''
    const charge=A.value(b),{note,reason,ready}=assistStatus(b,p),roster=A.available(s)
    const select=(value,options)=>options.map(([id,name])=>'<option value="'+html(id)+'"'+(id===value?' selected':'')+'>'+html(name)+'</option>').join('')
    const meter='<span class="assistMeter" role="meter" aria-label="'+translate('Assist charge','助战槽')+'" aria-valuemin="0" aria-valuemax="'+A.MAX+'" aria-valuenow="'+charge+'" style="--charge:'+(charge/A.MAX*100)+'%">'+translate('Assist','助战')+' '+charge+'/'+A.MAX+'</span>'
    if(p.trial)return '<div class="assistDock postAssist" data-owner="juzo"><div><strong>'+html(p.name)+' · '+translate('Trial assist','临时助战')+'</strong><small>'+
      html(A.pending(s)?translate('Assist gauge full. Tap Assist once for Juzo’s covering attack.','助战槽已满。点「助战」，发动重藏的掩护攻击。'):translate('Juzo’s demonstration is complete. Continue your turn.','重藏助战结束，继续当前回合。'))+'</small></div>'+
      button('partyAssist',meter+'<span class="assistAvailability" aria-live="polite">'+html(note)+'</span>',ready?'assistFull':'',reason)+'</div>'
    const ids=p.film?[]:A.build(s,p),rows=p.film?[]:A.choices(s,p)
    const kit='<details class="assistKit"><summary>'+html(p.name)+' · '+translate('Loadout','配置')+'</summary><div>'+
      '<small>'+translate('Hit with a weapon card: +','武器牌命中 +')+A.perAttack+translate('. Full: tap to call. Unused charge carries across battles.','；槽满后点助战。未使用的助战槽可保留至下场战斗。')+'</small>'+
      (roster.length>1?'<label>'+translate('Ally','助战者')+' <select data-assist-owner>'+select(p.id,roster.map(x=>[x.id,x.name]))+'</select></label>':'')+
      (p.film?'<span>'+html(p.name)+' · Lv3</span>':'')+ids.map((id,i)=>rows[i].length>1?'<label>'+String(i+1)+' <select data-assist-slot="'+i+'">'+select(id,rows[i].map(k=>[k,A.face(k).name]))+'</select></label>':'<span>'+String(i+1)+' · '+html(A.face(id).name)+'</span>').join('')+'</div></details>'
    return '<div class="assistDock" data-owner="'+html(p.id)+'">'+button('partyAssist',meter+'<span class="assistAvailability" aria-live="polite">'+html(note)+'</span>',ready?'assistFull':'',reason)+kit+'</div>'
  }
  // During a target switch, keep identical subtrees. Compare live HTML, not the
  // last requested HTML: hit cues, the loadout and assist readiness also edit it.
  function paintPanel(el,next,targetOnly){
    if(!targetOnly||el.innerHTML!==next)el.innerHTML=next
  }
  function partyStatus(b,targetOnly=false){
    const party=G.actorHP(s),total=G.actorMax(s)
    const detail=b.summon?'':G.combos.count(b)
    const waiting=assistPanel(b)
    const fighter=trip.actor
    const spirit=b.morph?.owner||b.summon?.id.slice(5),portrait=spirit?facePic(catalog.monsters[spirit]?.bossRules?likeness(spirit,true):illustration(spirit)):fighter?facePic(fighter.portrait):playerPic
    const name='<strong>'+html(G.forms.byBoss[spirit]?.lord||catalog.monsters[spirit]?.name||fighter?.name||'银绫')+'</strong>'
    const who=trip.style?'<button type="button" class="rosterName" data-act="roster" aria-haspopup="dialog" aria-controls="practiceCharacters" title="更换演武角色 (R)">'+name+' <small>换角色</small></button>':name
    const refocus=trip.style&&document.activeElement?.matches(rosterTrigger)
    paintPanel($('duelist'),portrait+'<div><div class="row">'+who+'<em>Lv. '+(b.summon?s.bossGrowth[b.summon.id]?.level||1:s.lv)+'</em>'+tag('护盾',b.block)+'</div>'+
      hp('player',party,total)+'<div class="metas">'+(b.morph?'化身 · 攻击 +25% · 暴击 +10%':spirit?'召唤 · 剩余 '+b.summon.remaining+' 回合':html(families[b.arm])+(b.swaps?tag('换武',b.swaps):''))+effects(b)+'</div>'+
      waiting+(detail?'<div class="schoolTokens">'+html(detail)+'</div>':'')+
      (b.clones||[]).map((c,i)=>'<div class="mirrorAlly"><b>分身 '+(i+1)+'</b><span>追击 80%</span><em>本回合</em></div>').join('')+'</div>',targetOnly)
    if(refocus)focusRoster()
  }
  function imageTargets(b,previousTop){
    const images=b.enemies.filter(e=>e.reflectionOf&&e.hp>0)
    if(!images.length)return
    const select=u=>b.enemies.indexOf(u)
    const chip=(u,text)=>button('target '+select(u),text,'imageTarget'+(select(u)===b.enemyIndex?' marked':''))
    $('adversaries').insertAdjacentHTML('beforeend','<div class="imageList">'+
      (trip.style?chip(b.enemies[0],'<b>原身</b>'):'')+
      images.map((e,i)=>chip(e,'<b>倒影 '+(i+1)+'</b>　'+e.hp+' HP　余 '+e.turnsLeft+' 次'+airTag(e)+lotusTag(e))).join('')+'</div>')
    restoreImageTarget($('adversaries').lastElementChild,previousTop)
  }
  // During a handoff rules already know the settled enemies (an automatic
  // turn can contain several complete cards). Never interpret a dying enemy button's numeric index in
  // that new roster. Show only the staged wave, without peeking at its HP.
  function wave(n){
    const list=$('adversaries')
    if(!n){list.inert=true;return}
    const badge=$('turn').querySelector('em')||$('turn').appendChild(document.createElement('em'))
    badge.textContent=translate('Wave '+n,'第 '+n+' 波')
    const notice=document.createElement('small')
    notice.setAttribute('role','status')
    notice.textContent=translate('Reinforcements arriving…','增援正在进场…')
    list.inert=false;list.replaceChildren(notice);$('order').hidden=true
  }
  function markTargets(){
    for(const el of $('adversaries').querySelectorAll('[data-act^="target "]')){
      const selected=el.dataset.act==='target '+s.battle.enemyIndex
      el.classList.toggle('marked',selected)
      el.setAttribute('aria-pressed',String(selected))
    }
  }
  let previousTools
  function battleTools(targetOnly){
    const tools=$('arenaTools'),soundButton=$('sound')
    // The fullscreen button is moved here, not recreated. Compare toolbar
    // inputs instead of serializing its live SVG and button markup.
    const state=JSON.stringify([!!trip.style,speed,auto,!!duel.shoulder,
      soundButton.getAttribute('aria-pressed'),soundButton.getAttribute('aria-label')])
    if(targetOnly&&state===previousTools)return
    previousTools=state
    tools.innerHTML=button('speed','× '+speed)+(trip.style?button('exitPractice','退出演武'):button('auto',auto?'停止托管':'自动',auto?'on':''))+
      button('view',duel.shoulder?'主观':'全景','angleSwitch')+button('sound','','voice')+
      button('settings',symbol('config'),'voice')
    full.className='voice'
    tools.lastElementChild.before(full)
    voice()
    tools.querySelector('.angleSwitch').title='切换战斗视角 (V)'
    tools.querySelector('[data-act="settings"]').setAttribute('aria-label','设置 (Esc)')
  }
  function status(reuseHand=false,targetOnly=false){
    // Preserve the existing keyboard/Space behavior when repainting a focused control.
    if(targetOnly&&document.activeElement?.closest?.('#duelist,#turn,#order,#arenaTools,#resources,#turnEnd,#remedies'))targetOnly=false
    const b=s.battle
    if(!b)return
    const intent=G.intent(s),last=$('adversaries').lastElementChild
    const previousTop=last?.classList.contains('imageList')?last.scrollTop:0
    partyStatus(b,targetOnly)
    if(trip.style){
      const raid=b.sparring==='raid',u=b.enemies[0],endless=b.sparring==='infinite'
      $('turn').innerHTML=raid?'<span>讨伐</span><b>'+b.turn+'</b><em>不计入进度</em>':'<span>演武场</span><em>不计入进度</em>'
      const mode=raid?html(u.shattered?'打断成功':G.nextBlow(s,u)?.name||intent?.name||'行动'):endless?'∞ 无限血量':'击败重生'
      $('adversaries').innerHTML=button('opponents','<span class="rivalName">'+shortName(u.name)+'</span><strong>换敌</strong>'+
        (endless?'<span class="hp"><span>伤害 <b data-tally>'+b.damageDealt+'</b></span>'+bar(1,1)+'</span>':
          hp(u.instanceId,u.hp,u.maxhp,catalog.monsters[u.monsterId].thresholds))+
        (u.violet?violetBar(u.instanceId,u.violet,G.court.shieldSize(u)):'')+
        '<em class="'+(u.stage?.form||'')+'">'+mode+(u.shattered?' · 虚弱':u.stage?.form?' · '+u.stage.title:u.stage?' · '+Math.round(u.stage.hp*100)+'%':'')+'</em>'+airTag(u)+lotusTag(u)+zenithTag(u),'practiceFoe')
      $('order').hidden=true
    }else{
      paintPanel($('turn'),'<span>TURN</span><b>'+('0'+b.turn).slice(-2)+'</b>'+(b.wave>1||b.waves?.length?'<em>第 '+b.wave+' 波</em>':''),targetOnly)
      $('adversaries').innerHTML=b.enemies.map((u,i)=>{
        if(u.hp<=0||u.reflectionOf)return ''
        const selected=i===b.enemyIndex,d=catalog.monsters[u.monsterId]
        const marks=d.thresholds?.filter(t=>!u.thresholdDone.includes(t.id))
        const phase=({burst:'爆发',down:'倒地'})[u.bossMode]
        const gauge=(u.stage?.form==='dying'?'':tag('怒气',meter(u.rage)))+(selected?tag('打断所需命中',intent?.interruptLeft):'')
        const stage=u.stage?'<span class="foeStance '+(u.stage.form||'')+'" title="'+html(u.stage.bonus)+'">'+html(u.stage.title)+
          (u.shattered?'<em>虚弱 · 易伤 +'+G.court.vulnerability+'%</em>':u.violet?'<em>'+(chargeHeld(b)?u.answer?'抢攻 · '+html(G.answerSkill(s,u).name):'下回合内破盾':'本回合破盾')+'</em>':'')+'</span>':''
        const telegraph=G.nextBlow(s,u)?.name||(selected?(phase?phase+' · ':'')+(intent?.name||'行动'):'')
        const tags=airTag(u)+lotusTag(u)+zenithTag(u)+tag('护盾',u.enemyBlock)+tag('破绽',u.exposed?u.exposed+'%':'')+effects(u)+tag('失衡',u.imbalance?meter(u.imbalance)+'/'+meter(G.imbalanceLimit(s,u)):0)+gauge
        return button('target '+i,'<div><div class="row"><em>'+(d?.fieldBoss?'<b class="bossLabel">BOSS</b> ':'')+'Lv. '+u.level+'</em><strong>'+html(u.name)+'</strong></div>'+
          hp(u.instanceId,u.hp,u.maxhp,marks)+(u.violet?violetBar(u.instanceId,u.violet,G.court.shieldSize(u)):'')+stage+
          '<div class="metas">'+(telegraph?'<span class="intent">◇ '+html(telegraph)+'</span>':'')+tags+'</div></div>'+
          (d?.bossRules?facePic(d.winged&&G.court.exposed(u)?illustration(u.monsterId,'special'):likeness(u.monsterId)):facePic(illustration(u.monsterId,G.bossArtPhase(s,u)),!!d?.phases)),(selected?'marked ':'')+(u.violet?'charging ':u.shattered?'shattered ':'')+'enemy')
      }).join('')
      const gauges=G.actionGauges(s)
      paintPanel($('order'),gauges.map(u=>'<div><span>'+html(u.name)+'</span>'+bar(u.atb,1000,'atb')+'</div>').join(''),targetOnly)
      $('order').hidden=gauges.length<3
    }
    imageTargets(b,previousTop);markTargets()
    battleTools(targetOnly)
    resources(b,targetOnly)
    if(reuseHand){
      // Keep the live recommendation and any touch/queue changes at the original update point.
      comboGuide(b)
      handMarks()
    }else drawHand()
    tutor.paint(trip===campaign?s:null)
  }
  function heatMeter(b){
    const hot=b.heat>=50,cap=b.heatCap,free=available(b),charge=G.combos.swordBody(b),range=Math.max(charge?2*cap:cap,b.heat)
    const limit=!b.freePractice||trip.style==='lotus'||b.mirrorPractice||b.sunPractice||G.combos.swordBody(b)
    const level=b.heat>=cap-12&&limit?'over':hot?'hot':''
    const gauge=(name,buff,n,active)=>'<span role="meter" aria-label="'+name+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+n+
      '" style="--value:'+n+'%">'+(active?buff:name)+' '+n+'</span>'
    const shadows=G.combos.hasShadowGauges(b)?'<div class="shadowGauges">'+gauge('日影','日炎',b.sun,b.sun===100&&G.combos.sunlit(b))+gauge('月影','月华',b.moon,b.moon===100&&G.combos.moonlit(b))+'</div>':''
    const bladeMeter=G.combos.spirit.meter(b)
    const blade=b.arm==='katana'&&!b.summon&&!b.morph?'<div class="shadowGauges bladeGauge"><span role="meter" aria-label="气刃槽" aria-valuemin="0" aria-valuemax="'+bladeMeter.max+'" aria-valuenow="'+bladeMeter.value+'" style="--value:'+(100*bladeMeter.value/bladeMeter.max)+'%">'+G.combos.spirit.readout(b)+'</span></div>':''
    return '<div class="heatGauge '+level+'" role="meter" aria-label="武器热量" aria-valuemin="0" aria-valuemax="'+range+'" aria-valuenow="'+b.heat+'" '+
      'aria-valuetext="'+b.heat+'%，上限'+cap+'%'+(charge?'，大剑蓄热极限'+(2*cap)+'%':'')+'，已排热'+b.heatUsed+'%，可用'+free+'%">'+
      '<div><span>'+(b.heat>=cap&&limit?'过热':hot?'高热<em> +20%</em>':'热量')+'</span><b>'+b.heat+'%<small> / '+cap+'%</small></b></div>'+
      '<i style="--step:'+10000/range+'%;--hot:'+5000/range+'%"><span style="width:'+100*b.heatUsed/range+'%"></span><span style="width:'+100*free/range+'%"></span></i>'+
      '<div class="heatSplit"><span>已排热 '+b.heatUsed+'%</span><span>可用 '+free+'%</span></div>'+(charge?'<small>过热增伤 '+G.combos.swordOverflow(b)+'% · 蓄力 '+(b.greatCharges||0)+'/5</small>':'')+blade+shadows+'</div>'
  }
  function resources(b,targetOnly=false){
    const end=$('turnEnd'),box=$('resources'),heat=heatMeter(b)
    end.disabled=!trip.style&&!!G.partyAssists.pending(s)
    if(b.freePractice){
      end.classList.remove('lethal','threat')
      const fighter=trip.actor
      box.innerHTML='<select aria-label="演武流派" id="stylePick">'+(fighter?styleOptionsFor(fighter.family):styleOptions)+'</select>'+heat
      $('stylePick').value=trip.style
      $('stylePick').onchange=e=>{
        if(duel.locked){e.target.value=trip.style;return}
        e.target.blur()
        trip.choose(e.target.value);s=trip.state
        $('tipLine').textContent=practiceTip()
        selection=-1;queued=null;demo=false
        duel.equipNewPractice(trip.style)
        $('explain').hidden=true
        chain()
        status()
      }
      // Preset decks can contain weapon swaps. Tsubaki keeps the nine real moves of her school.
      $('remedies').innerHTML=fighter?.freeOnly?button('free','重置试招','tryArt'):
        button('deal','流派试战','tryArt')+(trip.actor?'':button('custom','我的牌组','tryArt'))+button('watch','连招演示','tryArt')
      const foe=b.enemies[0],shield=b.shieldTurn===b.turn
      const label=!shield&&foe.stage?.form?'对手出招':'结束回合'
      const detail=shield?(pendingAnswer(b)?'对手抢攻':foe.violet?chargeHeld(b)?'保留紫盾':'释放蓄力':'解除虚弱'):foe.stage?.form?foe.stage.title:b.mirrorPractice||b.sunPractice?'对手出招 · 散热':'散热 · 恢复生命'
      end.innerHTML='<span>'+label+'</span><small>'+html(detail)+'</small>'
      end.setAttribute('aria-label',label+'（空格）')
      end.classList.remove('needed')
      return
    }
    paintPanel(box,b.summon?'<div class="aether"><b>'+b.energy+'</b><em> / '+s.energyMax+'</em></div>召唤行动力':heat,targetOnly)
    const threat=pendingCharge(s),held=chargeHeld(b),answer=pendingAnswer(b),blow=[!held&&b.enemies.some(e=>e.hp>0&&e.violet)?'蓄力':'',answer?'抢攻':''].filter(Boolean).join('＋'),shielded=b.enemies.some(e=>e.hp>0&&e.violet)
    const loss=Math.max(0,threat-b.block),rate=coolingRate(s)
    const speedText=threat?loss?blow+' −'+loss:'护盾可挡':blow?blow+'可防':held?'下回合才释放':b.summon?'END TURN':'散热 '+rate+'%/秒'
    end.classList.toggle('threat',!!threat)
    end.classList.toggle('lethal',loss>=G.actorHP(s))
    end.title=threat?'结束回合时敌方会'+(blow==='抢攻'?'抢攻':blow==='蓄力'?'放出蓄力':'放出蓄力，另有抢攻')+'。预计伤害 '+threat+'，抵挡后损失 '+loss+' 生命。'+(held?'本回合打破紫盾可以取消。':''):blow?'敌方将'+(blow==='抢攻'?'抢攻':'出手')+'；当前防御预计可免去这次伤害。':held?'紫盾仍在蓄力，下回合结束前打破即可。':b.summon?'':('预计散热 '+(b.heat/rate).toFixed(2)+' 秒，不计敌方行动和加热')
    end.setAttribute('aria-label','结束回合（空格） '+speedText+' '+end.title)
    paintPanel(end,'<span>结束回合</span><small>'+speedText+'</small>',targetOnly)
    end.classList.toggle('needed',!b.hand.some((_,i)=>!G.cardReason(s,i))&&!end.disabled)
    if(trip.trial){
      $('remedies').innerHTML=button('free','自由试招')+(b.sparring==='raid'?
        (trip.actor?'':button(trip.custom?'deal':'custom',trip.custom?'流派牌组':'我的牌组'))+button('retryRaid','重新挑战'):
        button('watch','连招演示')+button('deal','重新发牌'))
      return
    }
    const potionWhy=overheated(b)?heatLock:b.potionUsed?'本回合已用药':s.potions<=0?'没有回复药':s.hp>=s.maxhp?'生命已满':''
    paintPanel($('remedies'),button('potion','回复药 <b>× '+s.potions+'</b>','',potionWhy)+
      button('draw','牌库 '+b.draw.length+'<span> · 墓地 '+b.discard.length+'</span>')+button('details','战况')+
      (s.permanent.stealUnlocked?button('steal','偷盗','',G.skillReason(s,'steal')):'')+
      [...new Set(s.extraDeck)].map(id=>button('bossCard '+id,html(G.definition(s,id)?.name),'',G.extraReason(s,id))).join('')+
      (b.summon?button('dismissSummon','解除召唤','',G.dismissReason(s)):''),targetOnly)
  }
  const teaching=()=>trip===campaign&&['assist','lastHit','farewell'].includes(s.openingLesson?.phase)
  // Input buffering is presentation only. The battle resolves each previous card
  // synchronously; never pay for a pending card until the stage allows a new run.
  const canLink=()=>!waitingSettlement&&!trip.pendingSettlement&&!trip.receipt&&!trip.encounterReady&&!trip.blocked&&!teaching()&&(!duel.locked||!guided()&&!auto&&!duel.waveHandoff&&hud.classList.contains('linking'))
  const selectedTarget=b=>b.enemies[b.enemyIndex]?.instanceId
  const queueIndex=q=>{
    const b=s.battle
    if(!q||!b||b!==q.battle||b.turn!==q.turn||b.wave!==q.wave||b.arm!==q.arm||b.summon!==q.summon||b.morph!==q.morph)return -1
    const i=b.hand.indexOf(q.uid)
    return i>=0&&b.hand.lastIndexOf(q.uid)===i?i:-1
  }
  function cardScope(c,p){
    const d=p?.as||c
    return !d.link&&d.targetSide!=='self'&&!d.move?.scatter&&!['all','random','random_each'].includes(p?.targetMode||d.targetMode)
  }
  function cardIntent(i,choice){
    const b=s.battle,uid=b?.hand[i]
    if(!uid||b.hand.indexOf(uid)!==b.hand.lastIndexOf(uid))return null
    const c=G.definition(s,uid)
    return {battle:b,turn:b.turn,wave:b.wave,arm:b.arm,summon:b.summon,morph:b.morph,uid,
      choice:choice==null?undefined:[...choice],target:selectedTarget(b),face:handName(c)}
  }
  function validateIntent(q){
    const index=queueIndex(q),b=s.battle
    if(index<0||!duel.active||waitingSettlement||trip.pendingSettlement||trip.receipt||trip.encounterReady||trip.blocked||teaching()||guided()||G.partyAssists.pending(s)||duel.waveHandoff)
      return {reason:translate('Next card cancelled: battle or card changed.','预选已取消：战场或手牌已改变。')}
    const c=G.definition(s,q.uid),reason=G.cardReason(s,index)
    if(reason)return {reason}
    if(handName(c)!==q.face)return {reason:translate('Next card changed; select it again.','牌面已改变，请重新选择。')}
    const p=(c.move||c.link)&&G.combos.plan(s,c,index,q.choice)
    if(p?.invalid)return {reason:p.invalid}
    const targeted=cardScope(c,p)
    if((q.targeted||targeted)&&(selectedTarget(b)!==q.target||!b.enemies.some(e=>e.instanceId===q.target&&e.hp>0)))
      return {reason:translate('Next card cancelled: target changed.','预选已取消：原目标已改变。')}
    return {targeted,action:{type:'play',index,...(q.choice==null?{}:{choice:q.choice})}}
  }
  function clearQueued(){
    queued=null
    handMarks()
  }
  function comboGuide(b){
    const line=$('comboGuide')
    line.hidden=!!(b.freePractice||b.summon)
    hud.classList.toggle('withCombo',!line.hidden)
    if(line.hidden)return -1
    const best=G.combos.hint(s),next=best>=0?G.definition(s,b.hand[best]):null
    const p=next&&handPlan(s,next,best)
    const foe=b.enemies[b.enemyIndex]
    const cue=next?.mantle?'化身就绪 · 清空热量':
      p?.linkVent!=null?p.note+' · 排热'+p.linkVent+'%'+(p.blade?.open?' · 开刃':''):
      p?.lanterns?p.note:
      p?.price?.mode==='cool'?'热量 '+b.heat+'% → '+p.heat+'%':
      p?.blade?.open?'开刃 · '+G.combos.spirit.ranks[p.blade.rank]:
      p?.vent?'排热 '+(p.heatUsed-b.heatUsed)+'%':
      p?.payment?'支付 '+p.payment.amount+' 点生命值':
      foe.violet?(chargeHeld(b)&&!foe.answer?'下回合内破盾':chargeHeld(b)?'破盾取消抢攻':'本回合破盾')+' · 终结×3':foe.shattered?'虚弱追击 +'+G.court.vulnerability+'%':
      overheated(b)?'过热 · 可用 '+available(b)+'%':p?.overheat?p.returns?'过热后回手':'此招将过热':
      next?.link?'上限 '+p.heatCap+'% · '+(next.link.keep?'保留已排热量':'已排热量归零'):
      p?.bond?(p.bond.n===2?'极意 · ':'连携 · ')+p.bond.name+' '+benefit(p.bond):b.morph?p?.aspect?.link?p.aspect.link+' · '+p.aspect.info:G.forms.byBoss[b.morph.owner].rule:
      next?.move?.use?ventCue(b,next.move,p,translate):next?.move?.finish?finishTypes[next.move.finish].name+(p.channel?' · '+p.hits+'击':' +100%'):
      b.riposte?'反击增伤 '+b.riposte+'%':
      b.heat>=50?'高热增伤 20%':b.strikes?'连段补正 '+b.scale+'%':'50% 热量起增伤'
    line.className=[p?.overheat||overheated(b)?'risk':'',next?.move?.finish?'finale':''].join(' ')
    if(foe.violet)line.classList.add('shieldNow')
    if(foe.shattered)line.classList.add('won')
    line.innerHTML='<b>'+html(b.morph?G.forms.byBoss[b.morph.owner].name:families[b.arm])+'</b><span>'+html(cue)+'</span><em>'+html(next?'建议 '+next.name:'结束回合')+'</em>'
    return best
  }
  // During the lesson only the card to play glows. A touch player's first tap
  // covers the instructions with the card text, so the card itself says what is next.
  function lessonPick(){
    const h=s.battle.hand
    return selection>=0&&lessonCard(G,s,h[selection])?selection:s.openingLesson.step==='card'?h.indexOf(s.openingLesson.uid):-1
  }
  const lessonWord=i=>i===selection?translate('Tap again','再点一次'):translate('Play this','出这张')
  // The badge is hidden from screen readers, so the card's spoken name always repeats it.
  function badge(card,mark){
    cardText(card.querySelector('.linkMark'),mark)
    card.setAttribute('aria-label',(+card.dataset.i+1)+' · '+card.dataset.name+'　'+mark+' '+card.spoken)
  }
  function handMarks(){
    const pick=guided()&&lessonPick(),pending=queueIndex(queued)
    for(const card of hand.children){
      const i=+card.dataset.i
      card.classList.toggle('peek',i===selection)
      card.classList.toggle('queued',i===pending)
      card.classList.toggle('lessonTarget',i===pick)
      if(pick===false)continue
      card.classList.toggle('linkable',i===pick)
      card.classList.toggle('recommended',i===pick)
      badge(card,i===pick?lessonWord(i):'')
    }
  }
  // No FLIP when reduced motion is enabled: membership suffices for acquisition badges.
  const places=()=>new Map([...hand.children].map(card=>[card,reduced.matches?0:card.offsetLeft]))
  // Avoid replacing an unchanged text node in every surviving hand card.
  const cardText=(node,value)=>{const next=String(value??'');if(node.textContent!==next)node.textContent=next}
  function drawHand(known){
    const b=s.battle
    if(!b)return
    const n=b.hand.length,old=[...hand.children]
    const wide=hud.classList.contains('withCombo'),order=[],best=comboGuide(b)
    // A play measures the cards before it changes the panels. Only the combo line resizes them.
    const before=known&&wide===hud.classList.contains('withCombo')?known:places()
    hand.style.setProperty('--cards',Math.max(n,1))
    const taught=guided(),pick=taught?lessonPick():best,pending=queueIndex(queued)
    for(const [index,id] of b.hand.entries()){
      const c=G.definition(s,id),origin=actual(c)
      const why=G.cardReason(s,index)
      const offset=trip.style?0:index-(n-1)/2
      // Match physical copies so a queued card survives hand changes.
      const at=old.findIndex(card=>card.dataset.id===id)
      const card=at<0?document.createElement('button'):old.splice(at,1)[0]
      if(at<0||card.dataset.name!==handName(c)){
        const spirit=origin.startsWith('monster_'),names=c.name.split('·')
        const title=spirit?html(names[0])+'<i>'+html(names.at(-1))+'</i>':html(handName(c))
        card.dataset.name=handName(c)
        card.className=spirit?'card spirit':'card'
        card.dataset.id=id
        card.style.setProperty('--tone',hex(skillTint(origin,c.move?.school,c.family)))
        card.innerHTML='<span class="painting"></span><span class="frame"></span><span class="cost"><b></b></span>'+
          '<em></em><span class="linkMark" aria-hidden="true"></span><span class="cardType"></span>'+
          crest(c)+'<span class="cardLabel"><b>'+title+'</b><small></small></span>'
      }
      const form=origin==='katana_basic'?nextForm(b):1
      const art=face(c,form)
      if(card.dataset.art!==art){
        card.dataset.art=art
        setCardBackground(card,art)
        if(at>=0&&!reduced.matches)card.querySelector('.painting').animate([
          {filter:'brightness(1.8)',clipPath:'inset(0 86% 0 0)'},{filter:'brightness(1)',clipPath:'inset(0)'}
        ],{duration:214,easing:'ease-out'})
      }
      card.dataset.i=index
      const m=c.move,p=handPlan(s,c,index),rule=cardRule(c,p,translate),note=cardNote(b,c,p,translate)
      const cost=rule?.badge|| (c.mantle?'魂':p?.vent?'排'+m.heat:p?.payment&&m.school==='lotus'?'血'+m.heat+'%':
        m?.finish?finishTypes[m.finish].badge:c.link?(c.link.keep?'热':'冷'):m?.use?'排'+m.use:m?.counter?'反':p?'+'+p.delta:G.cardCost(s,id))
      const cue=c.mantle?'变身':c.summonOwner?'召唤技':c.link?c.link.reset?'轮回':c.link.family?'定向':'随机':m?.gate&&!p?.vent?(m.finish?p.channel&&!why?p.hits+'击':'终':'强')+' ≥'+c.gate+'%':m?.forms?duel.nextForm.split(' ')[0]:m?category(m):c.tier
      const risk=p?.overheat&&!why
      const combo=!why&&p?.bond
      const flow=!why&&p?.aspect?.link
      const mark=taught?index===pick?lessonWord(index):'':!why&&p?.blade?.open?'开刃':p?.vent?'排热':!why&&p?.returns?'将回手':risk?'过热':combo?combo.n===2?'极意':'连携':flow?flow:index===pick?'推荐':!why&&m?.finish?'终结':!why&&p?.boosted?'强化':''
      const tag=card.querySelector('.cardType')
      tag.classList.toggle('ruleCue',!!rule)
      cardText(tag,cue)
      card.classList.toggle('inscribed',!!card.querySelector('.crest'))
      card.classList.toggle('signature',!!c.aspect)
      card.classList.toggle('resonant',!!(combo||flow))
      card.classList.toggle('zenith',combo?.n===2||!!flow)
      card.classList.toggle('linkable',!!mark)
      card.classList.toggle('recommended',index===pick)
      card.classList.toggle('lessonTarget',taught&&index===pick)
      card.classList.toggle('lastLink',!!m?.finish)
      card.spoken=description(c)+(rule?'　'+rule.label+'　'+rule.text+' '+(rule.chain||''):'')+(why?'　'+why:p?'　'+forecast(b,c,p,translate):'')
      badge(card,mark)
      card.setAttribute('aria-disabled',!!why)
      card.classList.toggle('locked',!!why)
      card.classList.toggle('usingHeat',p?.price?p.price.mode==='vent'||p.price.mode==='cool':usesHeat(m))
      card.classList.toggle('payLife',!!p?.payment)
      card.classList.toggle('overheats',!!risk)
      card.classList.toggle('swap',!!c.link)
      card.classList.toggle('peek',selection===index)
      card.classList.toggle('queued',pending===index)
      card.style.setProperty('--tilt',offset*Math.min(3.31,16/n)+'deg')
      card.style.setProperty('--dip',Math.min(26,offset*offset*3.22)+'px')
      cardText(card.querySelector('.cost b'),cost)
      cardText(card.querySelector('em'),index<10?(index+1)%10:'')
      card.querySelector('small').textContent=why===heatLock?'过热中':why||(c.link?(p.heatCap===b.heatCap?'上限已满':'上限+100%')+' · '+(c.link.keep?'保留已排热量':'已排热量归零'):
        (p?.payment?'支付'+p.payment.amount+' · ':risk?'将过热 · ':'')+(combo?(note?note+' · ':'')+benefit(combo):note||clauses(c)[0].split(/。| · /)[0]))
      card.classList.toggle('enhanced',!!p?.boosted&&!why)
      const target=c.link?'换武':c.targetSide==='self'?'自身':m?.scatter?'每击随机':(p?.targetMode||c.targetMode)==='all'?'全体敌人':b.enemies[b.enemyIndex]?.name
      card.querySelector('.cardLabel').dataset.aim='◇ '+target
      order.push(card)
    }
    old.forEach(card=>card.remove())
    order.forEach((card,i)=>{
      if(hand.children[i]!==card)hand.insertBefore(card,hand.children[i]||null)
    })
    // Read every new place first: a layout read after each animation starts styles over again.
    const after=places()
    for(const card of hand.children){
      if(card===drag?.card)continue
      const x=before.get(card),to=after.get(card)
      if(x===undefined){
        const source=b.cardAcquisition?.[card.dataset.id]
        if(!reduced.matches)card.animate([
          {translate:'57% 72%',rotate:'12deg',opacity:0,scale:'.72'},
          {translate:'-3% -5%',rotate:'-2deg',opacity:1,scale:'1.02',offset:.72},
          {translate:'0 0',rotate:'0deg',opacity:1,scale:'1'}
        ],{duration:244,delay:before.size?0:Math.min(8,+card.dataset.i)*27,fill:'backwards',easing:'ease-out'})
        if(duel.active&&source){
          const stamp=document.createElement('span')
          stamp.className='acquired'
          stamp.textContent=source==='search'?'检索':source==='effect'?'获得':'抽牌'
          card.append(stamp)
          setTimeout(()=>stamp.remove(),550)
        }
      }else if(x!==to&&!reduced.matches)card.animate([{translate:(x-to)+'px 0'},{translate:'0 0'}],{duration:142,easing:'ease-out'})
    }
  }
  const explanation=$('explain')
  const closeExplanation=document.createElement('button')
  closeExplanation.type='button';closeExplanation.className='dismissCard'
  function fitExplanation(){
    if(explanation.hidden)return
    // Read the shipped dock position: arena, different arts and viewport breakpoints have different anchors.
    const floor=parseFloat(getComputedStyle(explanation).bottom)||0
    explanation.style.setProperty('--reader-room',Math.max(0,hud.clientHeight-floor)+'px')
    explanation.classList.remove('scrollable') // measure without the optional touch close button
    if(explanation.scrollHeight>explanation.clientHeight){
      explanation.classList.add('scrollable')
      if(explanation.classList.contains('touchRead')){
        closeExplanation.textContent=translate?.('Close','收起')??'收起'
        closeExplanation.setAttribute('aria-label',translate?.('Close card explanation','收起卡牌说明')??'收起卡牌说明')
        if(!explanation.contains(closeExplanation))explanation.querySelector(':scope>div').prepend(closeExplanation)
        return
      }
    }
    closeExplanation.remove()
  }
  explanation.addEventListener('load',fitExplanation,true) // a late illustration can change an ordinary card’s height
  window.addEventListener('resize',fitExplanation)
  document.fonts?.addEventListener('loadingdone',fitExplanation)
  function dismissExplanation(){
    clearTimeout(hoverTimer);selection=-1;handMarks()
    if(explanation.contains(document.activeElement))hand.children[+explanation.dataset.i]?.focus({preventScroll:true})
    explanation.hidden=true
  }
  // Do not let native panning, wheel or a tap in that scroll surface aim the camera,
  // pick an enemy, or cast a card. On fitting previews even the original hit targets pass through.
  for(const type of ['pointerdown','wheel'])explanation.addEventListener(type,e=>e.stopPropagation(),{passive:true})
  explanation.addEventListener('click',e=>{
    e.stopPropagation()
    if(e.target.closest('.dismissCard'))dismissExplanation()
  })
  hand.addEventListener('wheel',e=>{
    if(e.ctrlKey||explanation.hidden||!explanation.classList.contains('scrollable'))return
    e.preventDefault();e.stopPropagation()
    explanation.scrollTop+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?explanation.clientHeight:1)
  },{passive:false})
  explanation.addEventListener('error',retryCardArt,true)
  function explain(i,tapped=false){
    const b=s.battle,id=b?.hand[i],box=explanation
    if(!id||!canLink())return
    const c=G.definition(s,id),reason=G.cardReason(s,i)
    const p=handPlan(s,c,i),rule=cardRule(c,p,translate),note=cardNote(b,c,p,translate)
    const preview=p?forecast(b,c,p,translate):'召唤行动力 '+G.cardCost(s,id),[own,shared]=clauses(c)
    const hints=[!reason&&handDetail(b,c,p),c.move?.power&&b.enemies[b.enemyIndex]?.violet?(G.court.shieldFactor(c)===3?'削盾×3，溢出按原伤害结算':'本回合破盾后可继续追击'):'',p?.repeated?'同名再出，后续补正另乘88%':'',p?.form>1?'第'+p.form+'次 · '+(p.price.mode==='cool'?'降温':'升温')+Math.abs(p.delta)+'%':p?.reduction>0?'被动少升温 '+p.reduction+'%':'',
      practiceGateHint(b)].filter(Boolean)
    box.dataset.i=i
    box.classList.toggle('touchRead',tapped)
    box.classList.toggle('lotusRule',c.move?.school==='lotus'||shadow(c.move))
    box.classList.toggle('artsRule',!!G.arts.books[c.family]&&!!c.move)
    box.style.setProperty('--tone',hex(skillTint(actual(c),c.move?.school,c.family)))
    box.innerHTML='<img '+fullCardArtAttrs(face(c,nextForm(b)))+' alt=""><div><strong>'+html(handName(c))+'</strong><span>'+html(preview)+'</span>'+(reason?'<em>'+html(reason)+'</em>':'')+'<p>'+html(own)+'</p>'+
      ruleLine(rule,!reason&&p?.bond,true)+(note&&!reason?'<p class="predicted">'+(c.move?.book==='isshin'?translate('This play: ','本次　'):'本次　')+html(note)+'</p>':'')+
      (hints.length?'<p class="suggestion">'+html(hints.join(' · '))+'</p>':'')+'</div>'+(shared?'<small>'+html(shared)+'</small>':'')
    box.hidden=false;fitExplanation();box.scrollTop=0
  }
  hand.addEventListener('focusin',e=>{
    if(e.target.matches('.card:focus-visible'))explain(+e.target.dataset.i)
  })
  hand.addEventListener('focusout',e=>{
    if(!hand.contains(e.relatedTarget)&&!explanation.contains(e.relatedTarget)&&selection<0)explanation.hidden=true
  })
  hand.onpointerleave=e=>{clearTimeout(hoverTimer);if(e.pointerType!=='touch'&&selection<0)explanation.hidden=true}
  function notice(text){
    message.textContent=text
    message.hidden=!text
    clearTimeout(noticeTimer)
    if(text)noticeTimer=setTimeout(()=>message.hidden=true,2380)
  }
  // Put the card text away first: it would hide the very step this points back to.
  function lessonNotice(card){
    dismissExplanation()
    notice(card?translate('Play the highlighted card, or skip guidance.','请打出高亮的牌，或跳过教学。'):translate('Finish this step, or skip guidance.','请先完成当前步骤，或跳过教学。'))
  }
  function act(action,releaseRect){
    if(waitingSettlement||trip.pendingSettlement||trip.receipt||trip.encounterReady||trip.blocked||!s.battle||teaching()||action.type==='selectEnemy'&&duel.waveHandoff)return
    if(duel.locked){
      if(!canLink())return
      if(action.type==='play'){
        demo=false
        if(action.index===queueIndex(queued))clearQueued()
        else{
          const next=cardIntent(action.index,action.choice)
          if(!next)return notice(translate('Select this card when the action ends.','该牌实例无法唯一识别，请在演出结束后选择。'))
          const {reason,targeted}=validateIntent(next)
          if(reason)return notice(reason)
          queued={...next,targeted}
        }
        selection=-1
        $('explain').hidden=true
        // Keep the live combo guide update; the hand itself only changes highlights.
        comboGuide(s.battle)
        handMarks()
        return
      }
      if(action.type!=='selectEnemy')return
    }
    if(!action.permit)duel.partnersFilm?.cancelPrepared()
    clearTimeout(hoverTimer)
    const beforeHits=s.battle.comboHits,turn=s.battle.turn,beforeScale=s.battle.scale
    // Keep the presentation token out of the actual rules dispatch and save.
    const manualCard=action.type==='play'&&!auto&&!demo&&!guided()&&!teaching()?{battle:s.battle,turn,wave:s.battle.wave}:null
    const events=trip.dispatch(action)
    if(!events.ok){notice(events.reason);drawHand();if(auto)toggleAuto(false);return}
    selection=-1
    $('explain').hidden=message.hidden=true
    if(action.type==='selectEnemy'){
      if(!duel.locked)status(false,true)
      else{
        markTargets()
        const last=$('adversaries').lastElementChild
        if(last?.classList.contains('imageList'))restoreImageTarget(last)
        drawHand()
      }
      return
    }
    if(trip.trial&&hud.classList.replace('training','trial'))$('tipLine').textContent=practiceTip()
    tutor.clear()
    const changed=turn!==s.battle?.turn
    if(changed)demo=false
    // Any manual card may connect to another, regardless of damage/combo count.
    // Arrival, forced enemy action and partner interrupts are separate stages.
    const linking=action.type==='play'&&s.battle&&!trip.receipt&&!auto&&(!demo||inCombo(s.battle))&&!changed&&!guided()&&!teaching()&&
      !trip.pendingSettlement&&!G.partyAssists.pending(s)&&!events.events.some(e=>['breach-wave','enemy-windup','enemy-support','enemy-decision','cooling','turn-start','boss-phase','boss-rise'].includes(e.type))
    // Auto can play a whole hand in one dispatch. Track each physical copy before the hand moves.
    launchRects.clear()
    for(const e of events.events)if(e.type==='card-start'&&!e.forced){
      const card=[...hand.children].find(el=>el.dataset.id===e.instanceId)
      if(card)launchRects.set(e.instanceId,releaseRect||card.getBoundingClientRect())
    }
    const before=action.type==='play'&&!changed?places():null
    room=measure()
    hud.classList.add('busy')
    hud.classList.toggle('linking',linking)
    // Rules resolve synchronously. Cues animate the result but do not change the hand;
    // retargets during a link window still redraw it. Consume this once at completion.
    preparedHand=before?s.battle:null
    if(preparedHand){
      partyStatus(s.battle)
      resources(s.battle)
      drawHand(before)
    }
    if(beforeHits)chain(beforeHits,beforeScale)
    duel.run(events.events,action,manualCard)
  }
  function chooseHand(i,c,rect,path=[],intent=null){
    const dialog=$('mirrorChoice')
    // Pause and replace any earlier choice. Closing this dialog without an action
    // leaves the buffer empty rather than silently playing the previous card.
    if(intent){
      i=queueIndex(intent)
      if(i<0||selectedTarget(s.battle)!==intent.target||!canLink()){
        if(dialog.open)dialog.close()
        return notice(translate('Selection changed; select a card again.','选择已改变，请重新选牌。'))
      }
      c=G.definition(s,intent.uid)
      if(handName(c)!==intent.face){
        if(dialog.open)dialog.close()
        return notice(translate('Next card changed; select it again.','牌面已改变，请重新选择。'))
      }
    }else if(duel.locked){
      clearQueued()
      intent=cardIntent(i,undefined)
      if(!intent)return notice(translate('Select this card when the action ends.','该牌实例无法唯一识别，请在演出结束后选择。'))
    }
    const pick=G.combos.great.chooses(c.move)?G.combos.great.selection(s,c,path):G.book.chooses(c.move)?G.book.selection(s,c,path):G.mirror.selection(s,c,path)
    const sleeve=pick.source?.move?.sleeve
    if(sleeve){
      const p=G.combos.plan(s,c,i,path)
      if(p.prompt)Object.assign(pick,p.prompt)
      else if(p.invalid)pick.reason=p.invalid
    }
    if(!pick.options){
      if(dialog.open)dialog.close()
      if(pick.reason)return notice(pick.reason)
      return act({type:'play',index:i,choice:path},rect)
    }
    clearTimeout(hoverTimer)
    $('explain').hidden=true
    const {offering,school}=pick.source.move||{}
    const dusk=offering&&school==='sleight'||pick.target
    const names=(ids,separator)=>ids.map(id=>handName(G.definition(s,id))).join(separator)
    $('mirrorTitle').textContent=pick.title|| (pick.sword?c.name+(pick.mode==='heart'?' · 从牌组选择狮誓牌':' · 是否取回晨星和云城'):pick.book?c.name+' · 选择送墓手牌':dusk?'祭暮 · 选择双刀牌':sleeve?'盈袖 · 选择第'+(pick.order.length+1)+'张发动的牌':offering?'祭晨 · 选择双刀牌':pick.copy?'照影 · 选择复制对象':'选择手牌')
    const tip=pick.tip|| (pick.sword?(pick.mode==='heart'?'所选牌加入手牌。':'将墓地中的晨星和云城各取回一张，或跳过。'):pick.book?'选择一张手牌送入墓地。':dusk?'所选日影或月影牌送墓，额外获得25点月影。':sleeve?'按顺序点选送墓的牌。选完按各牌自己的费用依次发动。':offering?'所选日影或月影牌送墓，额外获得25点日影。':pick.copy?'所选手牌送入墓地，只支付照影的费用。':'请选择一张牌。')
    dialog.querySelector('p').textContent=sleeve?[tip,'热量 '+pick.heat+'%　日影 '+pick.sun+'　月影 '+pick.moon,
      '抽到　'+(names(pick.drawn,'、')||'无可抽取的牌'),pick.order.length?'顺序　'+names(pick.order,' → '):''].filter(Boolean).join('\n'):tip
    const options=$('mirrorOptions')
    options.innerHTML=pick.options.map((id,n)=>{
      if(id===G.mirror.done)return '<button data-choice="'+n+'"><b>结束选择</b><small>不再选牌</small></button>'
      if(pick.mode==='ray')return '<button data-choice="'+n+'">'+(id==='recover'?'取回':'跳过')+'</button>'
      const other=G.definition(s,id),p=!pick.sword&&!pick.title&&!pick.book&&!sleeve&&G.combos.plan(s,c,i,[...path,id])
      const preview=pick.sword?'加入手牌':pick.title?pick.zone:pick.book?'送入墓地':sleeve?pick.target?'送墓 · 月影 +25':
        other.move.counter?'格挡反击全体100%，连锁结束后交回合。':
        other.move.drop?'每击60% · 转槽至月影耗尽，本击每溢出1点日影增伤10%。':
        other.move.sleeve?'将新手牌中的月影牌送墓，抽等量牌，另选发动顺序。':
        description(other).split('③ ').at(-1).split('。').slice(0,2).join('。'):
        p.choosing?'继续选择手牌':p.invalid|| (offering||pick.copy?p.note||category(other.move):cardRule(other)?.label)
      const pos=pick.sword||pick.title||pick.book?n+1:sleeve?pick.target?pick.hand.indexOf(id)+1:n+1:s.battle.hand.indexOf(id)+1
      return '<button data-choice="'+n+'" title="'+html(description(other))+'"><img alt="" src="'+face(other,nextForm(s.battle))+'"><span><b>'+pos+' · '+html(handName(other))+
        '</b><small>'+html(preview)+'</small></span></button>'
    }).join('')+(sleeve&&path.length?'<button data-choice="back">撤回上一步</button>':'')
    // A touch that opened this dialog on pointerup can also send a click to the card beneath it.
    let pressed
    if(guided()&&s.openingLesson.discard)for(const btn of options.querySelectorAll('[data-choice]')){
      const allowed=sameCard(G,s,pick.options[+btn.dataset.choice],s.openingLesson.discard)
      btn.disabled=!allowed;btn.classList.toggle('lessonTarget',allowed)
    }
    options.onpointerdown=e=>{pressed=e.target.closest('[data-choice]')}
    options.onclick=e=>{
      const el=e.target.closest('[data-choice]')
      if(el&&(!e.detail||pressed===el))chooseHand(i,c,rect,el.dataset.choice==='back'?path.slice(0,-1):[...path,pick.options[el.dataset.choice]],intent)
    }
    if(!dialog.open)dialog.showModal()
    else options.querySelector('button').focus()
  }
  function use(i,releaseRect,tapped=false){
    const b=s.battle,id=b?.hand[i]
    if(!canLink()||!id)return
    if(duel.locked&&i===queueIndex(queued)){
      clearQueued();selection=-1;dismissExplanation();handMarks();return
    }
    if(guided()&&!lessonCard(G,s,id))return lessonNotice(s.openingLesson.step==='card')
    if(G.cardReason(s,i)){explain(i,tapped);return}
    const c=G.definition(s,id)
    if((G.combos.great.chooses(c.move)||G.mirror.needs(c.move)||G.book.chooses(c.move)||c.move?.sleeve)&&!demo)return chooseHand(i,c,releaseRect)
    act({type:'play',index:i},releaseRect)
  }
  const recovery=$('recovery'),track=recovery.querySelector('.coolTrack')
  function cooling(now){
    const heat=Math.max(0,Math.ceil(now))
    track.firstElementChild.style.transform='scaleX('+clamp(now/+track.getAttribute('aria-valuemax'))+')'
    if(track.getAttribute('aria-valuenow')===String(heat))return
    track.setAttribute('aria-valuenow',heat)
    recovery.querySelector('b').textContent=heat+'%'
    recovery.querySelector('em').textContent='易伤 +'+heat+'%'
  }
  function recoveryBeat(c){
    const e=c?.thermal
    recovery.hidden=!e
    hud.classList.toggle('recovering',!!e)
    if(!e)return
    const waiting=c.kind==='cooling'
    recovery.classList.toggle('paused',!waiting)
    recovery.querySelector('strong').textContent=waiting?'散热中':'散热暂停'
    recovery.querySelector('p').textContent=waiting?'每秒散热 '+e.rate+'%　·　归零后行动':
      (e.combo>1?'追击':'敌方行动')+'　·　'+e.name+(e.added?'　热量 +'+e.added+'%':'')
    track.setAttribute('aria-valuemax',Math.ceil(Math.max(e.cap,waiting?e.from:e.heat)))
    cooling(waiting?e.from:e.heat)
  }
  function channel(c,hit){
    if(c.free||!hud.classList.contains('linking')||!s.battle)return
    const gauge=$('resources').querySelector('.heatGauge')
    if(gauge)gauge.outerHTML=heatMeter({...s.battle,...c.frames[hit]})
  }
  function beat(c,foeId,motion){
    recoveryBeat(c)
    if(c.turnEnd){
      chain(0)
      for(const e of s.battle?.enemies||[]){
        const tag=hud.querySelector('[data-air="'+e.instanceId+'"]')
        if(tag)tag.textContent=airStatus(e)
      }
    }
    if(c.channel)channel(c.channel,0)
    hud.classList.toggle('entering',c.kind==='veil')
    hud.classList.toggle('portraitCut',c.kind==='portrait')
    hud.classList.toggle('closing',c.kind==='end')
    const contract=c.id?.startsWith('boss_')&&c.source==='player'
    const boss=c.aspect||(contract?c.id.slice(5):foeId)
    const monster=catalog.monsters[boss],card=catalog.cards[c.artId]||G.forms.skills[c.artId]
    const rivals=c.kind==='intro'&&monster?.fieldBoss?s.battle.enemies.filter(u=>u.hp>0):[]
    const duo=rivals.length===2
    const spirit=c.artId?.startsWith('monster_')&&c.name.split('·')
    const name=contract?G.forms.byBoss[boss]?.lord||monster?.name||c.name:spirit?spirit[0]:c.name
    const title=card?.school||monster?.name
    const phase={special:'秘技',ultimate:'奥义',burst:'爆发',burst_ultimate:'爆发奥义'}[c.phase]
    const tagline=(c.assistant&&(c.assistant==='juzo'?'重藏':G.partyAssists.profiles[c.assistant].name)+' · 助战')||c.bond||(c.awakening?'魂卡 · 化身':c.aspect?G.forms.byBoss[c.aspect].lord:'')||c.technique||c.label||(contract?'契 约':spirit?'魔物 · '+spirit.at(-1):{
      warning:'转 阶 · 蓄 力',break:'BREAK',enemy:'ENEMY',portrait:(title?title+' · ':'')+(phase||'奥义'),
      intro:isPracticeRaid(boss)?'RAID · '+regions[monster.zone].name:isLord(trip.current())?'LORD · 领主':monster?.fieldBoss?(duo?'DUAL BOSS · 双王':'BOSS · 巡逻首领'):'ENCOUNTER',turn:'NEXT TURN',strike:c.hot?'高 热':trip.actor?.name||'银 绫'
    }[c.kind])
    skill.innerHTML=name?'<em>'+html(tagline)+'</em><b>'+html(name)+'</b>':''
    if(c.assistant==='juzo')skill.insertAdjacentHTML('afterbegin','<img class="postAssistPortrait" src="./art/awakening/juzo-standing.webp" alt="重藏">')
    if(c.kind==='warning'){
      skill.innerHTML+='<small>'+html(c.bonus)+'</small><small>'+(c.answer?'本回合不破盾，会以「'+html(c.answer)+'」抢攻 · 紫盾 '+c.shield:'蓄力中 · '+(s.battle&&chargeHeld(s.battle)?'下回合内':'本回合')+'击破 '+c.shield+' 点紫盾')+'</small>'
      const row=hud.querySelector('[data-hp="'+c.source+'"]')
      if(row&&!row.parentNode.querySelector('.violetGauge'))row.insertAdjacentHTML('afterend',violetBar(c.source,c.shield,c.shield))
      if(c.move==='Ascend'&&row){
        const enemy=row.closest('.enemy'),stance=enemy?.querySelector('.foeStance')
        if(stance)stance.textContent='单翼降临'
        const intent=enemy?.querySelector('.intent')
        if(intent)intent.textContent='◇ 蓄力 · '+c.name
      }
    }
    if(c.kind==='rise'&&c.name){
      skill.innerHTML+='<small>'+html(c.bonus)+'</small>'
      $('numbers').replaceChildren()
      const box=hud.querySelector('[data-hp="'+c.source+'"]')?.parentNode||hud.querySelector('.practiceFoe')
      const stage=box?.querySelector('.foeStance')||box?.querySelector(':scope > em')
      if(stage){
        stage.textContent=c.name
        stage.classList.add(c.condition)
        stage.title=c.bonus
      }
    }
    if(c.release||c.kind==='rise')hud.querySelector('[data-violet="'+c.source+'"]')?.remove()
    skill.style.setProperty('--tone',hex(c.tint||0xffdea2))
    skill.className=c.kind+(c.bond?' inFlow':'')+(c.form===5?' sheathing':'')+(c.technique?' unleashed':'')
    if(c.kind==='portrait'||c.rupture)$('numbers').replaceChildren()
    if(c.kind==='intro'||c.kind==='veil'||c.kind==='warning'||c.kind==='rise')hud.classList.add('busy')
    cast.hidden=true
    if(!motion||reduced.matches)return
    const cut=c.kind==='portrait'
    if(c.rupture)skill.classList.add('omenTitle','rupture')
    if(c.move==='Ascend'){skill.classList.add('unfurl');return}
    const omen=monster?.phases&&(c.kind==='intro'||c.kind==='warning'||c.kind==='break'&&c.phase)
    const flight=c.kind==='strike'&&card&&(!c.special||c.id==='katana_isshin'&&c.self)
    if(!cut&&!omen&&!flight)return
    const painting=phase=>illustration(boss,phase,contract||c.aspect)
    const art=monster?.phases?painting(c.phase):card&&face(card,c.form)
    if(!art)return
    if(flight)launchRect=launchRects.get(c.instance)
    cast.removeAttribute('style')
    cast.className=duo?'duo':flight?'flight':cut?'split':c.rupture?'omen rupture':'omen'
    setCardBackground(cast,art)
    cast.style.setProperty('--tone',hex(c.tint||0xff457b))
    cast.innerHTML='<i></i>'
    if(duo){
      skill.innerHTML='<em>'+html(tagline)+'</em>'
      skill.classList.add('duo')
      cast.innerHTML=rivals.map(u=>'<i style="--art:url('+illustration(u.monsterId)+')"><b>'+html(u.name)+'</b></i>').join('')
    }else if(c.fromPhase&&c.phase!==c.fromPhase&&painting(c.fromPhase)!==art){
      cast.firstChild.style.backgroundImage='url("'+painting(c.fromPhase)+'")'
      cast.insertAdjacentHTML('beforeend','<i></i>')
    }
    if(omen)skill.classList.add('omenTitle')
    if(!flight){
      skill.classList.add('illustrated')
      skill.style.setProperty('--reveal',0)
    }
    cast.hidden=false
    cast.style.opacity='0'
  }
  // A flying card needs the stage size every frame. Ask for it while the layout is still clean.
  let room=null
  const measure=()=>({w:hud.clientWidth,h:hud.clientHeight})
  const forgetRoom=()=>{room=null}
  window.addEventListener('resize',forgetRoom)
  $('phoneRotation').addEventListener('rotationchange',forgetRoom)
  function artFrame(q,t,point){
    if(cast.hidden)return
    if(cast.className==='flight'){
      if(t>=1){cast.hidden=true;return}
      const {w,h}=room??=measure()
      const x=launchRect?launchRect.x+launchRect.width/2:w*.5
      const y=launchRect?launchRect.y+launchRect.height/2:h*.86
      const u=fade(t,.21,1),lift=Math.sin(Math.PI*t)
      const dx=lerp(x,w*clamp(.5+.5*point.x,.09,.91),u)
      const dy=lerp(y,h*clamp(.5-.5*point.y,.2,.75),u)-lift*h*.136
      cast.style.transform='translate(-50%,-50%) translate3d('+dx+'px,'+dy+'px,0) perspective(600px) rotateY('+(u*73)+'deg) rotate('+(x/w-.5)*lift*39+'deg) scale('+(1+.31*lift-.91*u)+')'
      cast.style.opacity=1-fade(t,.69,1)
      cast.style.setProperty('--shine',u)
    }else{
      const enter=fade(q,0,.21),exit=fade(q,.79,1)
      skill.style.setProperty('--reveal',enter-exit)
      cast.style.opacity=enter-(cast.classList.contains('rupture')?fade(q,.32,.58):exit)
      cast.style.setProperty('--sweep',1-enter+exit)
      cast.style.setProperty('--zoom',1.13-.11*q)
      cast.style.setProperty('--change',fade(q,.34,.53))
    }
  }
  function boost(key,id,n,used,color){
    const ally=key==='player',el=document.createElement('span')
    el.className='boon'
    el.dataset.buff=id
    el.style.setProperty('--hue',hex(color))
    const trigger={shield:'护盾抵挡',counter:'迎击成功',attack_up:'攻击强化',evasion:'闪避生效',bleed:'流血触发'}
    const name=(used&&trigger[id])||stateNames[id]||id
    const num=['shield','lotusSeeds','lotusLayers','charge'].includes(id)?' '+(used?'':'+')+n+(id==='charge'?'%':''):''
    el.textContent=name+num
    const side=ally?'ally':'other'
    let stack=$('numbers').querySelector('.boons.'+side)
    if(!stack){
      stack=document.createElement('div')
      stack.className='boons '+side
      $('numbers').append(stack)
    }
    for(const prev of [...stack.children])if(prev.dataset.buff===id)prev.remove()
    if(stack.childElementCount>=3)stack.firstChild.remove()
    stack.append(el)
    setTimeout(()=>el.remove(),1260)
  }
  let tick=0
  const floats=headNumbers(()=>$('numbers'),camera,V())
  function hit(h,p,pov,burial=false,head=null,clock=0,contactAge=0){
    if(h.combo!=null)chain(h.combo,h.comboScale)
    if(h.enemyCombo&&!recovery.hidden)recovery.querySelector('strong').textContent='散热暂停 · '+h.enemyCombo+'击'
    // A zero-HP body can still receive its paid animation/VFX through the
    // last stroke. It took no new damage, so do not invent a numbered hit.
    const fromImageVolley=burial||h.volley||h.shadow||h.refund||h.skillId==='arts_swarm_10'
    if(fromImageVolley&&h.overkill&&!h.hp&&!h.shield&&!h.violet)return
    const anchored=!!fromImageVolley&&!!head&&h.target&&h.target!=='player'&&h.type==='damage'
    const el=document.createElement('span'),v=!anchored&&p?p.clone().project(camera):{x:0,y:0}
    el.className='float'+(h.target==='player'?' wound':'')+(h.critical?' crit':'')+(h.type==='heal'?' heal':'')
    el.style.left=Math.max(9,Math.min(91,(v.x+1)*50+((tick++)%3-1)*3.61))+'%'
    el.style.top=Math.max(24,Math.min(74,(1-v.y)*50-3.4))+'%'
    const heal=h.type==='heal',d=Number(h.hp??h.amount??h.final??h.value??0)
    const missed=['miss','dodge','evade'].includes(h.type)
    if(pov&&h.target==='player'){
      el.style.left=(50+((tick%3)-1)*6)+'%'
      el.style.top='61%'
      if(!heal&&!missed&&d){
        const edge=document.createElement('i')
        edge.className='bruise'
        $('numbers').append(edge)
        setTimeout(()=>edge.remove(),510)
      }
    }
    if(h.quiet&&!d&&!h.shield&&!h.violet)return
    if(anchored){
      el.style.removeProperty('left');el.style.removeProperty('top')
      el.dataset.source=h.shadow?'shadow':h.refund?'refund':'body'
      if(h.shadowIndex)el.dataset.shadowIndex=String(h.shadowIndex)
    }
    if(h.violet){
      el.classList.add('wardHit')
      const meter=hud.querySelector('[data-violet="'+h.target+'"]')
      if(meter){
        meter.querySelector('b').textContent=h.violetLeft
        meter.setAttribute('aria-valuenow',h.violetLeft)
        meter.querySelector('i').style.width=100*h.violetLeft/+meter.getAttribute('aria-valuemax')+'%'
        if(!h.violetLeft)meter.classList.add('empty')
      }
    }
    if(h.oboroMarks||h.detonated||h.launch||h.slam){
      const mark=hud.querySelector('[data-air="'+h.target+'"]')
      if(mark)mark.textContent=airStatus(h)
    }
    const details=h.slam?'砸落 +'+h.slamDamage+(h.detonated?' · 胧×'+h.detonated:''):h.violet?(h.violetLeft?'紫盾':'破盾')+(d?' −'+h.violet:''):h.vulnerable?'虚弱 +'+h.vulnerable+'%':h.vulnerability?'易伤 +'+h.vulnerability+'%':h.shield?'格挡 '+h.shield:h.critical?'会心':h.weakness?'弱点':''
    if(h.shadow||h.refund)el.classList.add(h.shadow?'shadowHit':'refundHit')
    const projection=h.shadowIndex?'<em>影 '+h.shadowIndex+'</em>':h.shadow?'<em>分身</em>':h.refund?'<em>倒影返伤</em>':''
    el.innerHTML=projection+(h.ignition?'<em>引燃</em>':'')+(details?'<em>'+html(details)+'</em>':'')+(heal?'+':'')+(h.type==='parry'?h.physical?'格挡':'防反':missed?'闪避':h.violet&&!d?h.violet:h.shield&&!d?'':d)
    if(anchored)floats.add(el,h.target,head,clock,clock-(Number.isFinite(contactAge)?contactAge:0))
    else{$('numbers').append(el);setTimeout(()=>el.remove(),1370)}
    const node=Array.from(hud.querySelectorAll('[data-hp]')).find(n=>n.dataset.hp===h.target)
    if(node){
      const b=node.querySelector('b'),max=Number(b.parentNode.textContent.split('/')[1])
      b.textContent=Math.min(max,Math.max(0,Number(b.textContent)+(heal?d:-d)))
      node.querySelector('i').style.width=100*Number(b.textContent)/max+'%'
    }else if(trip.style&&h.type==='damage'){
      const tally=hud.querySelector('[data-tally]')
      if(tally)tally.textContent=Number(tally.textContent)+d
    }
  }
  // The log keeps the killing move, so say what it was and what would have softened it.
  function fatal(b){
    if(!b)return translate('Yinling has fallen.','银绫的生命耗尽了。')
    return translate('You lost '+b.damage+' HP this turn and fell to '+html(b.name)+' from '+html(b.foe)+'.','这一回合失去 '+b.damage+' 点生命，倒在'+html(b.foe)+'的「'+html(b.name)+'」之下。')+
      (b.charged?'<br>'+translate('That charged move only lands while the violet shield holds. Break it before you end the turn.','紫盾没破，蓄力招才会放出来。下次在结束回合前打破紫盾。'):
      b.heat>=20?'<br>'+translate(b.heat+'% heat was left, so it hit '+b.heat+'% harder. Vent more before ending the turn to cool faster.','余热 '+b.heat+'%，这一击重了 '+b.heat+'%。结束回合前多排热，散热更快。'):'')
  }
  function setbackLines(chips){
    const back=trip.setback(),lost=gains(back.loot,translate)
    if(back.xp)lost.unshift(translate('XP −','经验 −')+back.xp)
    if(back.level<s.lv)lost.unshift('Lv. '+s.lv+' → '+back.level)
    const spot=html((back.region?translate(back.region.en,back.region.name)+' · ':'')+translate(back.zone.en,back.zone.name))
    return '<p>'+translate('You return to '+spot+' as you last saved it. '+(lost.length?'You lose:':'No items or character progress are lost.'),
      '将回到「'+spot+'」存档时的样子，'+(lost.length?'这些会回退：':'没有物品或角色成长会损失。'))+'</p>'+(lost.length?chips(lost,translate('Lost','回退')):'')
  }
  function result(){
    const r=trip.receipt
    if(!r)return
    const won=r.outcome==='win',loot=r.raid?[]:gains(r),jump=r.levelAfter>r.levelBefore
    const chips=(list,label)=>'<div class="prizes" tabindex="0" aria-label="'+label+'">'+list.map(v=>'<span>'+v+'</span>').join('')+'</div>'
    $('resolution').innerHTML=r.raid?
      '<small>'+html(regions[r.zone].name)+'　·　'+html(r.monster)+'　·　第 '+r.turns+' 回合</small><h2>'+(won?'讨伐成功':'败退')+
      '</h2><div class="line"></div><p>造成伤害 '+r.damageDealt+'　承受伤害 '+r.damageTaken+'</p>'+
      '<p>打断蓄力 '+r.breaks+' 次　·　不计入主线</p><div class="raidActions">'+
      button('retryRaid','再次挑战','primary')+button('exitPractice','退出演武')+'</div>':
      '<small>'+html(r.monster||'外墙')+'　·　第 '+html(r.turns||1)+' 回合</small><h2>'+ (won?translate('Victory','胜利'):translate('Defeat','战败'))+
      '</h2><div class="line"></div><p>'+(won?'造成伤害 '+r.damageDealt+'　承受伤害 '+r.damageTaken:fatal(r.blow))+'</p>'+
      (won?chips(loot,'战利品')+
        (jump?'<p>升至 Lv. '+s.lv+'　攻击 '+s.atk+' · 防御 '+s.def+'</p>':'')+
        feats(r,translate)+ // 下一行只给停在旧版胜利画面的存档用
        (r.masteryReward?'<p>武器熟练度　'+html(r.masteryReward.xp||r.masteryReward.amount||r.masteryReward.gained||'已提升')+'</p>':''):
        setbackLines(chips))+
      button('continue',won?'继续探索':translate('Return to checkpoint','归返'),'primary')
    hud.classList.add('resolved')
    $('resolution').hidden=false
    $('resolution').querySelector('button').focus({preventScroll:true})
  }
  // The opener is already pending. Spend normal cards on the sword contacts. The
  // last thrust resolves any remaining wards, but the farewell waits for the wall.
  function rescueHit(last){
    while(s.openingLesson?.phase==='assist'){
      trip.finishBeat(playingBeat)
      const move=trip.assistBeat(s.openingLesson.step)
      playingBeat=move?.step??null
      if(!last||!move)return
    }
  }
  function runAssist(){
    const l=s.openingLesson
    toggleAuto(false);queued=null;demo=false;cancelDrag()
    if(l.phase==='assist'&&(!l.step||l.pending)&&!reduced.matches)duel.prepareRescue()
    if(!l.introduced&&l.phase==='assist'){
      status()
      coach.portrait({title:translate('The greatsword','大剑出鞘'),pose:'guide',
        line:translate('Look out! I’ll take it from here!','小心！接下来交给我了！'),
        nextLabel:translate('Watch Fujino','看藤乃示范'),advance:()=>{
          trip.introduceAssist();coach.closePortrait();runAssist()
        }})
      return
    }
    const resuming=!!l.pending,move=l.pending||trip.assistBeat(l.step)
    if(!move)return
    playingBeat=move.step
    const card=catalog.cards[move.id],panel=$('allyTurn')
    hud.classList.add('allyTurn');panel.hidden=false
    panel.innerHTML='<img class="allyFace" src="./art/awakening/welcome.webp" alt=""><img class="allyCard" alt=""><div><small></small><b></b><span></span></div>'
    setFullCardArt(panel.querySelector('.allyCard'),face(card))
    panel.querySelector('small').textContent=translate('Fujino','藤乃')
    panel.querySelector('b').textContent=String(move.step).padStart(2,'0')+' · '+card.name
    panel.querySelector('span').textContent=translate('Heat ','热量 ')+move.heat+'%'+
      (move.shield?' · '+translate('Shield −','削盾 ')+move.shield:'')+(move.damage?' · '+translate('HP −','伤害 ')+move.damage:'')
    // A Continue at the final impact has a receipt but no longer a living
    // stage actor. Present the saved finishing card without hitting a phantom.
    duel.run(resuming&&trip.receipt?move.events.filter(e=>e.type==='card-start'):move.events,{type:'assist'})
  }
  function holdSettlement(beat){
    waitingSettlement={beat};trip.acknowledgeTerminalPresentation(beat)
    toggleAuto(false);queued=null;demo=false
    $('allyTurn').hidden=true;hud.classList.remove('allyTurn')
    hud.inert=false;hud.classList.add('resolved')
    const panel=$('resolution')
    panel.innerHTML='<h2>'+translate('Result not saved','战果尚未保存')+'</h2><p role="status">'+
      translate('Keep this tab open. Free up storage, then retry. The battle will not replay.','请保留本页面，释放存储空间后重试。不会重打，也不会重复结算。')+'</p>'+
      button('retrySettlement',translate('Retry save','重试保存'),'primary')
    panel.hidden=false;panel.querySelector('button').focus({preventScroll:true})
  }
  function retryEnding(){
    if(!waitingSettlement)return
    const {beat}=waitingSettlement
    if(!trip.retrySettlement(beat)){
      $('resolution').querySelector('[role=status]').textContent=translate('Still unable to save. Keep this tab open and retry after freeing space.','仍无法保存。请勿关闭页面，释放存储空间后再点重试。')
      return
    }
    waitingSettlement=null
    // A lifecycle write may already have committed the result. Acknowledge
    // only the already-shown beat, never replay an animation or grant loot.
    if(beat!==null)trip.finishBeat(beat)
    hud.classList.remove('resolved');$('resolution').hidden=true
    complete()
  }
  function complete(){
    if(waitingSettlement){queued=null;return}
    const next=queued
    queued=null
    $('adversaries').inert=false
    opening=false;keys.settle()
    const beat=playingBeat;playingBeat=null
    if(beat!==null&&!trip.pendingSettlement)trip.finishBeat(beat)
    const reuseHand=!!preparedHand&&preparedHand===s.battle
    preparedHand=null
    recoveryBeat()
    hud.classList.remove('busy','linking','portraitCut','closing','entering')
    skill.innerHTML=''
    skill.className=''
    cast.hidden=true
    chain()
    if(trip===campaign&&trip.pendingSettlement){holdSettlement(beat??(s.openingLesson?.phase==='lastHit'?s.openingLesson.pending?.step:null)??null);return}
    hud.inert=!!teaching()
    if(trip===campaign&&['assist','lastHit'].includes(s.openingLesson?.phase)){runAssist();return}
    $('allyTurn').hidden=true;hud.classList.remove('allyTurn')
    if(trip.receipt){
      toggleAuto(false)
      if(trip===campaign&&s.openingLesson?.phase==='farewell'){
        coach.portrait({...farewell(translate),nextLabel:translate('Continue','继续'),advance:()=>{
          trip.finishOpeningLesson();coach.closePortrait();hud.inert=false;result()
        }})
      }else result()
      return
    }
    if(!s.battle)return
    if(trip.style&&!s.battle.hp){
      rehearsal(!trip.trial,false)
      notice('击败 · 对手已重生')
      return
    }
    status(reuseHand)
    if(demo){
      const next=G.combos.hint(s)
      if(next>=0)return use(next)
      demo=false
    }
    if(next&&!auto){
      cancelDrag()
      const {reason,action}=validateIntent(next)
      if(reason)notice(reason)
      else act(action)
    }else if(auto)nextAuto()
  }
  function nextAuto(){
    clearTimeout(autoTimer)
    autoTimer=setTimeout(()=>{
      if(!auto||!duel.active||!s.battle||duel.locked)return
      if(document.querySelector('dialog[open]')||document.hidden){nextAuto();return}
      act({type:'auto'})
    },640)
  }
  function toggleAuto(on){
    if(on&&queued)clearQueued()
    auto=on
    clearTimeout(autoTimer)
    const btn=$('arenaTools').querySelector('[data-act=auto]')
    if(btn){btn.textContent=on?'停止托管':'自动';btn.classList.toggle('on',on)}
    if(on)nextAuto()
  }
  function begin(prepared){
    if(duel.active)return
    preparedHand=null
    $('adversaries').inert=false
    release()
    selection=-1
    $('comboGuide').hidden=true
    hud.className=trip.style?trip.trial?'trial':'training':trip.current().type==='主Boss'?'throne':''
    $('tipLine').textContent=trip.style?practiceTip():tip
    queued=null
    hand.replaceChildren()
    chainBox.hidden=true
    $('resolution').hidden=$('explain').hidden=message.hidden=true
    document.body.classList.remove('quiet','faded')
    document.body.classList.add('fighting')
    hud.hidden=false;hud.inert=!!teaching()
    if(s.battle){
      if(s.battle.fieldInitiative&&s.battle.turn===1)hint(s.battle.fieldInitiative==='player'?'先制成功 · 玩家先攻':'遭遇突袭 · 敌人先攻')
      status()
      // Warm only this encounter's phase art and the alternate cards hidden behind combos.
      const warm=src=>{const img=new Image();img.fetchPriority='low';img.src=src}
      if(s.deck.includes('katana_basic')){
        for(let i=2;i<=5;i++)warm(face(catalog.cards.katana_basic,i))
      }
      if($('motion').checked&&!reduced.matches){
        if(trip.style||s.loadouts.katana.includes('katana_swallow'))warm(face(catalog.cards.katana_great_swallow))
        if(trip.style||s.loadouts.katana.includes('katana_sheathe'))warm(face(catalog.cards.katana_sheathe_isshin))
        for(const {monsterId} of s.battle.enemies){
          for(const p of Object.keys(catalog.monsters[monsterId]?.phases||{}))warm(illustration(monsterId,p))
        }
      }
    }
    opening=true
    if(guided())tutor.clear() // expose buttons only after the opening pan unlocks input
    duel.begin({beat,wave,artFrame,hit,numberFrame:floats.frame,boost,complete,cooling,channel,assistChanged,canBuffer:canLink,partnerHit:h=>hit(h,null,false),partnerView:on=>hud.classList.toggle('partnerFilm',on),rescueHit,rescueView:on=>{hud.hidden=on;$('allyTurn').hidden=true},
      insert:on=>hud.classList.toggle('insert',on)},trip,prepared)
  }
  function end(switching=false,retryActor=null){
    let kept=false
    tutor.clear()
    queued=null;preparedHand=null;playingBeat=null;waitingSettlement=null;hud.inert=false;$('allyTurn').hidden=true
    cancelDrag();toggleAuto(false);duel.close();recoveryBeat()
    if(trip.style){
      // The round still ends. Only an explicit retry of the very same live actor may
      // rewind its ready visual instead of destroying it and reading the GLB again.
      kept=!!(switching&&retryActor&&trip.actor===retryActor&&retryActor.retryPracticeVisual?.())
      if(!kept)trip.actor?.hide?.()
      if(!switching){
        choice.cancel()
        training?.origin?.actor?.show?.();training=null
      }
      trip=campaign;s=trip.state;speed=oldSpeed;demo=false
    }
    full.className='circle'
    $('configBtn').before(full)
    cast.hidden=hud.hidden=true;document.body.classList.remove('fighting')
    if(!switching&&chooser.open)chooser.close()
    $('numbers').replaceChildren()
    return kept
  }
  function depart(){
    if(!trip.receipt||duel.locked||teaching())return
    if(trip.retrySettlement&&!trip.retrySettlement())return notice(trip.error)
    const saved=trip.leave()
    end();reset(saved);fieldUI();coach.altar()
  }
  function practiceTip(){
    if(trip.actor?.freeOnly)return touch?'左下切换流派 · 轻触看牌 · 再点或上滑出招':'1–'+s.battle.hand.length+' 试招 · 左下切换流派 · Esc 返回场地'
    if(s.battle.sparring==='raid')return '讨伐中不自动回血　·　终结技削紫盾 ×3　·　破盾打断蓄力'
    if(trip.trial)return '热量试战　·　空格结束回合'
    if(trip.actor&&trip.style==='twilight')return '双曙升温 · 点月门获得护盾 · 金篱将护盾转为日影'
    if(['oboro','lotus'].includes(trip.style))return '每回合固定起手。送墓和追击会移动实际卡牌；选「流派试战」按普通规则抽牌。'
    if(trip.style==='twilight')return '1–9、0 固定手牌　·　回合结束双槽保留，日炎／月华到期'
    if(trip.style==='sleight')return '1–9、0 固定手牌　·　演示每回合起始热量75%，先排热蓄月；试战从零开始'
    if(trip.style==='swarm')return '1–9、0 或点击手牌　·　演示每回合重置为日炎＋月华；试战不会自动刷新'
    return '1–'+s.battle.hand.length+' 固定手牌　·　抽牌与取牌请用流派试战'
  }
  function rehearsal(free,watch,custom){
    command('cancel')
    if(free)trip.choose(trip.style)
    else trip.deal(custom)
    s=trip.state
    duel.equipNewPractice(trip.style)
    hud.classList.toggle('training',free)
    hud.classList.toggle('trial',!free)
    $('tipLine').textContent=practiceTip()
    chainBox.hidden=true
    hand.replaceChildren()
    status()
    if(watch){
      const i=G.combos.hint(s)
      if(i>=0){demo=true;use(i)}
    }
  }
  function command(code){
    if(waitingSettlement)return code==='retrySettlement'?retryEnding():undefined
    if(!code||teaching())return
    const [type,value]=code.split(' ')
    if(guided()){
      if(type==='guideNext'||type==='guideSkip'){
        if(duel.locked)return
        if(trip.lessonAdvance(s.openingLesson.step,type==='guideSkip')){cancelDrag();selection=-1;$('explain').hidden=true;status()}
        return
      }
      if(['auto','potion','endTurn','target'].includes(type))return lessonNotice()
    }
    if(type==='retryRaid'&&!duel.locked&&(trip.receipt?.raid||s.battle?.sparring==='raid')){
      demo=false;duel.close();trip.match();s=trip.state
      $('numbers').replaceChildren()
      return begin()
    }
    if(trip.receipt?.raid&&type!=='exitPractice'&&type!=='skip')return
    if(type==='roster'&&trip.style)return characters()
    if(type==='exitPractice'&&trip.style){
      const touring=!!training?.origin
      end()
      if(!touring){
        fieldUI();open('deck')
        releaseParkedPracticeFrame?.()
      }
      return
    }
    if(type==='opponents'&&trip.style)return opponentsMenu()
    if(type==='settings')return preferences()
    if(type==='sound')return sound().then(voice)
    if(type==='skip')return duel.skip()
    if(type==='view'){
      duel.switchView()
      $('arenaTools').querySelector('.angleSwitch').textContent=duel.shoulder?'主观':'全景'
      return
    }
    if(type==='speed'){speed=speed===1?2:speed===2?3:speed===3&&trip.style?.5:1;$('arenaTools').querySelector('button').textContent='× '+speed;return}
    if(type==='partyAssist'&&!trip.style&&s.battle&&!duel.locked){
      const p=G.partyAssists.active(s)
      if(!p)return
      const why=G.partyAssists.reason(s,p.id)
      if(why)return notice(why)
      toggleAuto(false)
      if(p.film){
        if(duel.assistState(p.id)==='loading')return
        return duel.partnersFilm.prepare(p.id).then(permit=>{
          if(!duel.partnersFilm.ready(permit)){
            if(permit)duel.partnersFilm?.cancelPrepared()
            if(duel.active&&!duel.locked&&s.battle&&G.partyAssists.active(s)?.id===p.id&&duel.assistState(p.id)==='failed')
              notice(translate('Partner or target failed to load. Gauge retained; tap to retry.','伙伴或目标未就绪，助战槽已保留，可重试。'))
            return
          }
          act({type,id:p.id,permit})
          duel.partnersFilm?.cancelPrepared() // a rejected/stale dispatch never queues a cast
        })
      }
      if(duel.prepareAssist(p.id)!=='ready'){
        assistChanged()
        return notice(assistStatus(s.battle,p).note) // loading/retry never spends or queues
      }
      return act({type,id:p.id})
    }
    if(type==='auto'&&!trip.style)return G.partyAssists.pending(s)?notice(G.partyAssists.prompt):toggleAuto(!auto)
    if(type==='cancel'){
      // An idle touch preview only changed the peek mark and explanation, not the cards.
      const peekOnly=selection>=0&&!drag&&!queued&&!demo&&duel.active&&!duel.locked&&s.battle
      cancelDrag()
      queued=null;demo=false;selection=-1
      if(peekOnly){comboGuide(s.battle);handMarks()}else drawHand()
      $('explain').hidden=true;return
    }
    if(type==='target')return act({type:'selectEnemy',index:+value})
    if(trip.style){
      if(duel.locked)return
      if(type==='free')return rehearsal(true,false)
      if(type==='deal'||type==='watch'||type==='custom')return rehearsal(false,type==='watch',trip.trial&&s.battle.sparring!=='raid'?undefined:type==='custom')
      if(type==='endTurn')return act({type:'endTurn'})
      return
    }
    if(duel.locked)return
    if(type==='continue')return depart()
    if(!s.battle)return
    if(type==='draw'||type==='details'){toggleAuto(false);return open(type)}
    if(type==='potion'&&s.hp>=s.maxhp)return notice('生命已满')
    act({type,id:value})
  }
  // The hand keeps pointer capture across card updates.
  hand.onpointerdown=e=>{
    const card=e.target.closest('[data-i]')
    if(!card||!canLink()||!e.isPrimary||e.button!==0||drag)return
    e.preventDefault()
    clearTimeout(hoverTimer)
    hand.setPointerCapture(e.pointerId)
    drag={card,pointer:e.pointerId,x:e.clientX,y:e.clientY}
  }
  hand.onpointermove=e=>{
    if(!drag){
      if(e.pointerType==='touch')return
      const i=e.target.closest('[data-i]')?.dataset.i,box=$('explain')
      if(box.dataset.i!==i||box.hidden){
        clearTimeout(hoverTimer)
        box.hidden=true
        if(i!==undefined)hoverTimer=setTimeout(()=>explain(+i),165)
      }
      return
    }
    if(drag.pointer!==e.pointerId)return
    const {card,x,y}=drag,dx=e.clientX-x,dy=e.clientY-y
    if(!drag.moved){
      if(dx*dx+dy*dy<25)return
      drag.moved=true
      for(const animation of card.getAnimations())animation.cancel()
      $('explain').hidden=true
      card.classList.add('dragging')
      hud.classList.add('aiming')
    }
    card.style.translate=dx+'px '+dy+'px'
    card.classList.toggle('armed',dy<-34)
  }
  function cancelDrag(){
    if(!drag)return
    const {card,pointer}=drag
    drag=null
    card.classList.remove('dragging','armed')
    card.style.translate=''
    hud.classList.remove('aiming')
    if(hand.hasPointerCapture(pointer))hand.releasePointerCapture(pointer)
  }
  hand.onpointerup=e=>{
    if(!drag||e.pointerId!==drag.pointer)return
    const {card,moved,x:dragX,y}=drag,i=+card.dataset.i
    const upward=e.clientY<y-34
    const releaseRect=moved&&upward?card.getBoundingClientRect():null
    cancelDrag()
    if(!card.isConnected||s.battle?.hand[i]!==card.dataset.id)return
    if(moved&&!upward){
      card.animate([{translate:(e.clientX-dragX)+'px '+(e.clientY-y)+'px'},{translate:'0 0'}],{duration:131,easing:'ease-out'})
      return
    }
    if(upward||e.pointerType!=='touch'||selection===i){
      selection=-1;use(i,releaseRect,e.pointerType==='touch')
    }else{
      selection=i
      handMarks()
      explain(i,true)
    }
  }
  hand.onpointercancel=hand.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)cancelDrag()}
  $('phoneRotation').addEventListener('rotationchange',cancelDrag)
  window.addEventListener('blur',cancelDrag)
  window.addEventListener('resize',cancelDrag)
  hud.addEventListener('change',e=>{
    const el=e.target
    if(!el.matches('[data-assist-owner],[data-assist-slot]')||duel.locked||!s.battle)return
    const A=G.partyAssists,p=A.active(s)
    if(!p)return
    let id=p.id,ids
    if(el.hasAttribute('data-assist-owner'))id=el.value
    else{ids=A.build(s,p).slice();ids[+el.dataset.assistSlot]=el.value}
    duel.partnersFilm?.cancelPrepared()
    const res=trip.dispatch({type:'assistConfig',id,cards:ids})
    if(!res.ok)notice(res.reason)
    const refocus=el.hasAttribute('data-assist-owner')?'[data-assist-owner]':'[data-assist-slot="'+el.dataset.assistSlot+'"]'
    partyStatus(s.battle)
    const kit=$('duelist').querySelector('.assistKit')
    if(kit){kit.open=true;(kit.querySelector(refocus)||kit.querySelector('summary')).focus({preventScroll:true})}
  })
  hud.onclick=e=>{
    if(e.target.closest('.assistKit'))return
    const card=e.target.closest('[data-i]')
    if(card){if(!e.detail)use(+card.dataset.i);return}
    if(e.target===hand||drag)return
    const button=e.target.closest('[data-act]')
    if(button)return command(button.dataset.act)
    if(trip.receipt?.raid||!s.battle||!canLink()||duel.waveHandoff)return
    if(selection>=0)command('cancel')
    const target=duel.pick(e.clientX/hud.clientWidth,e.clientY/hud.clientHeight)
    if(target>=0&&(!trip.style||s.battle.enemies.length>1))command('target '+target)
  }
  // 鼠标点过的按钮也留着焦点，但那时空格仍是结束回合；只认用 Tab 走到的按钮。
  // 再点一次已有焦点的按钮不会触发 focusin，所以按下指针时也要清掉。
  hud.addEventListener('pointerdown',()=>{tabbed=null},true)
  hud.addEventListener('focusin',e=>{tabbed=e.target.matches('button:not(#turnEnd):focus-visible')?e.target:null})
  function key(e){
    const k=e.code
    if(!duel.active){
      if(e.repeat)return false
      const name={KeyB:'gear',KeyJ:'deck',KeyE:'interact',KeyG:'pass'}[k]
      if(name)fieldAction(name)
      return !!name
    }
    if(waitingSettlement){
      // Let the focused Retry use native Enter/Space, including screen readers.
      if(k==='Tab'||e.target?.closest?.('[data-act=retrySettlement]')&&['Enter','Space'].includes(k))return false
      return true
    }
    if(teaching())return true
    if(trip.receipt?.raid){
      if(!duel.locked&&['Tab','Enter','Space'].includes(k))return false
      if(k==='Escape')command('exitPractice')
      else if(!e.repeat&&['Enter','Space'].includes(k))duel.skip()
      return true
    }
    if(!explanation.hidden&&(hand.contains(e.target)||explanation.contains(e.target)||k==='Escape'&&explanation.classList.contains('touchRead'))){
      if(k==='Escape'){dismissExplanation();return true}
      if(explanation.classList.contains('scrollable')){
        const step={ArrowUp:-32,ArrowDown:32,PageUp:-explanation.clientHeight,PageDown:explanation.clientHeight,
          Home:-explanation.scrollHeight,End:explanation.scrollHeight}[k]
        if(step!==undefined){explanation.scrollTop+=step;return true}
      }
      if(explanation.contains(e.target)&&['Enter','Space','Tab'].includes(k))return false
    }
    if(guided()&&e.target.closest?.('#battleLesson')&&['Enter','Space','Tab'].includes(k))return false
    // Let the roster's button activate and tab like a native control.
    if(e.target.closest?.('.assistDock')&&['Enter','Space','Tab','ArrowDown','ArrowUp'].includes(k))return false
    if(e.target.tagName==='SELECT'||(k==='Enter'||k==='Space'||k==='Tab')&&e.target.closest?.(rosterTrigger))return false
    if(e.repeat)return true
    if(k==='Escape'){if(drag||queued||demo||selection>=0)command('cancel');else if(trip.style)command('exitPractice');else preferences()}
    else if(k==='Space'||k==='Enter'){
      if(duel.locked){duel.skip();keys.settle(true)}
      else if(trip.receipt){if(!keys.stray(e))depart()}
      else if(k==='Space'&&e.target===tabbed)return false
      else if(k==='Space'||e.target.id==='turnEnd'){
        // 没有牌可出时不拦，连按两下照旧跳过并结束回合。
        if(!guided()&&!$('turnEnd').classList.contains('needed')&&keys.stray(e))notice(translate('Press again to end the turn.','再按一次才会结束回合。'))
        else command('endTurn')
      }
      else if(e.target.tagName==='BUTTON')return false
    }else if(/^Digit[0-9]$/.test(k))use((+k.at(-1)||10)-1)
    else if(k==='Tab'&&s.battle?.enemies.filter(e=>e.hp>0).length>1&&!e.shiftKey){
      const b=s.battle
      for(let i=1;i<=b.enemies.length;i++){
        const n=(b.enemyIndex+i)%b.enemies.length
        if(b.enemies[n].hp>0){command('target '+n);break}
      }
    }else if(k==='KeyR'&&trip.style)command('roster')
    else if(k==='KeyQ')command('potion')
    else if(k==='KeyV'&&!trip.receipt)command('view')
    else if(k==='KeyO')command('sound')
    else if(k==='KeyA'){if(!opening||auto)command('auto')} // 遇敌时手还按着 A 横移，开场不接管
    else if(k==='KeyD')command('draw')
    else if(k==='KeyK'||k==='Tab')return false
    return true
  }
  return {end,begin,spar:train,settleDeck:()=>open('unsaved'),fieldUI,walk,key,demonstrate:fighter=>train(G.arsenal.equipped(campaign.state),undefined,fighter),get speed(){return speed}}
}
