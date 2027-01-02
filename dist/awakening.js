import {workshopGuide,royalGateShut} from './workshop-story-state.js'
import {workshopScenes,workshopBeforeCue} from './workshop-story-scenes.js'
import {storyActions} from './story-actions.js'
import {partyRouteGuide} from './chapter-two-route.js'
import {catalog,flowBlade} from './rpg.js'
import {relicArt} from './relic-art.js'
import {crossed,fujinoPost,wallTarget,knowsJuzo} from './outer-wall-plan.js'
import {postChapters,postCue,chapterScene} from './field-post-chapters.js'
import {fieldPostMeeting,gatePursuit,gateShouts,gateRecognition,returnToPost} from './field-post-story.js'
import {showFriendship} from './friendship-dialog.js'
import {standingPortrait} from './story-portraits.js'
import {altarTitle,altarPages,altarPageIndex,altarVoices,statueCue,prayerPage} from './altar-story.js'

const art='./art/awakening/'
// The portrait stays at dialogue scale. Yinling's in-scene motion is tracked in #401.
const postPose={point:'fujino-point',pain:'yinling-pain',depart:'fujino-shrug'}
// Only a character (or an unidentified voice) can occupy the speaker rail.
const voices={yinling:altarVoices.yinling,fujino:altarVoices.fujino,juzo:['重藏','Juzo'],unknown:['不明身份','Unknown voice'],akari:['朱里','Akari'],sosuke:['宗介','Sosuke']}
const systemKinds={help:['助战说明','Assist guide'],prayer:['提示','Hint'],join:['队伍','Party']}
const icon=id=>'<svg><use href="#'+id+'"/></svg>'
const number=n=>String(n).padStart(2,'0')

function dialogue(t){
  return [
    ['yinling','rescue',t('…','……')],
    ['fujino','rescue',t('Easy. Look at me a moment. Can you hear my voice?','慢一点。先看着我……听得见我说话吗？')],
    ['yinling','rescue',t('Mm…','嗯……')],
    ['yinling','pain',t('Ah… My head hurts. Where am I?','嘶……头好疼。这里是哪里？')],
    ['fujino','welcome',t('The Chapel of the Fallen Bell, under the barracks. Here, take my hand.','这里是军营地下的沉钟葬堂。来，扶着我的手。')],
    ['fujino','guide',t('Your hands are still so cold… Come sit a little closer to the candles.','手还是这么凉……往烛火这边坐一点吧。')],
    ['fujino','carry',t('On my way back, I found you unconscious outside the city gate. It was pouring, and you were soaked through, so I carried you here.','我从外面回来时，发现你晕倒在城门外。雨下得那么大，你浑身都湿透了，我就把你抱到这儿来了。')],
    ['yinling','guide',t('Thank you… What’s that?','谢谢…… 那是？')],
    ['fujino','guide',t('Oh, that’s my sword. I’m Fujino. And what’s your name?','哦那是我的剑。我叫藤乃，还没告诉我你的名字呢？')],
    ['yinling','welcome',t('Thank you, Fujino. I’m Yinling.','谢谢你，藤乃。我叫银绫。')],
    ['fujino','guide',t('Why did you pass out there? Never mind. That’s not for me to worry about.','你怎么会昏倒在那里？ 算了，这也不是我该担心的。')],
    ['fujino','give',t('You look like you’re headed into the city. Here, your blade. I picked it up for you.','看样子你是要进城的吧。喏，你的刀，我帮你捡回来了。')],
    ['yinling','give',t('…Thank you.','……谢谢你。')]
  ]
}

const firstFoeHint=t=>t('There’s an enemy ahead. Try your blade on it.','正好前面有个敌人。拿它试试你的刀吧。')

export function fujinoAdvice(t,trip){
  if(trip.lessonPost)return [t('Face the enemy','试试身手'),firstFoeHint(t)]
  if(trip.waitingPrayer){
    const [zh,en]=altarPages.find(p=>p.step===prayerPage).line
    return [t('Pray at the statue','向圣像祈祷'),t(en,zh)]
  }
  const {state}=trip,storyHint=workshopGuide(state,t)
  if(royalGateShut(state))return [t('Royal Workshop','王家工坊'),state.roomExploration.forgeStairSeen?
    t('We have to meet Juzo in the forecourt, but the front gate is still locked. Remember the mechanism by the well? Let’s go down and try it.',
      '得去广场和重藏会合，可正门的铁栅还锁着。方才在楼上瞧见井栏旁有个机关，咱们下去扳扳看。'):
    t('We have to meet Juzo in the forecourt, but the front gate is still locked. Its mechanism must be somewhere in the workshop.',
      '得去广场和重藏会合，可正门的铁栅还锁着。开门的机关应该就在工坊里，咱们四处找找。')]
  if(storyHint)return [t('The workshops','两座工坊'),storyHint]
  const route=partyRouteGuide(state)
  if(route)return [t(trip.map.area.en,trip.map.area.name),t(...(trip.windGuide||trip.needleGuide||route))]
  const atWall=!!trip.map.curtain,map=atWall?trip.map:trip.area(0)
  const w=map.curtain,target=wallTarget(map,state)
  if(state.roomExploration.outerWall&crossed){
    if(state.bosses['1:44'])return [t('Chapel Doors','前往礼拜堂'),
      t('The Rider is down. Head north along the Avenue of Triumph to the Chapel Doors.',
        '幽骑已经倒下了。沿凯旋大道往北走，尽头那扇门通往礼拜堂。')]
    return [t('The Rider’s Triumph','前往幽骑凯旋庭'),
      atWall&&target===w.postern.trigger?
      t('Go back through the wine postern beneath Eagle Gate. Climb the freight stairs to Bridle Court, then head south past Washing Spring and through Eagle Passage to the Rider’s court.',
        '从鹰门桥下的运酒暗门回到大道，沿货阶上到系缰中庭。再往南，过洗尘泉、穿过鹰门长荫，就是幽骑凯旋庭。'):
      t('On the Avenue, take the west camp or east court around the shield wall. Both lead north to the Rider’s court.',
        '凯旋大道的盾墙挡住了正路。走西营或东院都能绕到后头，再往北就是幽骑凯旋庭。')]
  }
  if(target===w.breach.trigger&&state.roomExploration.gateTalk&&!knowsJuzo(state))
    return [t('Field Post','去旧军邮站'),t('The gate is barred. Head west through the barracks and try the Field Post.','城门闩住了。往西穿过军营，去旧军邮站看看吧。')]
  if(target===w.breach.trigger)return state.roomExploration.gateTalk?
    [t('Back to Juzo','回去找重藏'),t('Come on, let’s go find the old man!',
      '快去找大叔吧！')]:
    [t('Enter the city','进城'),t('Climb the Barracks Ascent. The way to the outer gate is barred. Try the west wing, by the Field Post.',
      '想进城，就沿军营地梯上去。通往外城门的大路落了闸，去西边的旧军邮站看看吧。')]
  if(!w.winch.open)return [t('Explore the barracks','探索军营'),
    t('There are still parts of the barracks we haven’t seen. Let’s look around.','军营里还有地方没看过呢。再四处看看吧。')]
  if(target===w.winch.exit.other||target===w.outer.back)return [t('Meet at the outer gate','去外城门见藤乃'),
    t('Go east to the lodge. Get past the guard and meet me at the outer gate.','往东回军营门房。过了守门的那家伙，我在外城门等你。')]
  if(target===w.jump.to)return [t('Cross the wall','登上外城墙'),
    t('Climb to the Royal Workshop roof. Take the rubble slope east onto the wall. At the gap, jump down to the Observatory roof.',
      '从王家工坊上天台，沿东边的碎石坡登上城墙。一直往东走，到断口再跳，底下就是占星工坊的天台。')]
  if(state.bosses['0:26']&&w.storyEntrance&&target===w.storyEntrance.cell)return [t('Reach the Observatory','前往占星工坊门厅'),
    t('Follow the winding rubble path into the intact Observatory entrance, then open the court-side gate.','沿曲折的废墟小路绕进尚未坍塌的占星工坊入口，再开中庭侧门。')]
  if(state.bosses['0:26']&&target===w.clock.trigger)return [t('Open the court-side gate','打开占星工坊中庭侧门'),
    t('The road is cut off. Open the Observatory court-side gate, then continue to the inner gate.','石路已经断了。打开占星工坊的中庭侧门，再往内城门走。')]
  if(state.bosses['0:26']&&target?.id===840)return [t('The rooftop guard','屋顶守卫'),
    t('Get past the guard and continue along the outer wall.','先击退守卫，再沿外城墙绕行。')]
  const cart=w.ruins?.cart
  if(cart&&!cart.open&&(target===cart.watch||target===cart.trigger))return [t('Into the Observatory','进入占星工坊'),target===cart.watch?
    t('A chart cart blocks the way in from the roof. Follow the battlements east to the broken bridge, and we’ll take a look at the other side.',
      '天台的门口堵着一辆星图车。先沿城垛往东，走到断桥边，看看对岸。'):
    t('The mark on that cart matches the crescent over there. Go back to the Observatory roof and push it aside.','车上的记号和对岸那道新月对上了。回占星工坊天台，把星图车推开就能进去。')]
  if(target===w.clock.trigger&&w.story)return [t('Open the court-side gate','打开占星工坊中庭侧门'),
    t('Go down from the Observatory roof. Turn west on the ground floor, then north to the vestibule. The court-side gate is still standing. Lift its bar to reach the beast in Crescent Court.',
      '从占星工坊的天台下到一楼，往西转、再向北进门厅。通往月弧中庭的侧门还没塌，把它的横闩卸下来就能去找那头巨兽。')]
  if(target===w.clock.trigger)return [t('Unbar the workshop','打开占星工坊正门'),
    t('Go down through the Observatory. Turn west on the ground floor, then north into the entry hall. Lift the bar off the front door.',
      '从占星工坊的天台下到一楼，往西转，再向北进门厅。把正门的横闩卸下来，就能见到广场上那头巨兽。')]
  if(target===w.gate.trigger)return [t('Enter the inner gate','穿过内城门'),
    t('Go north past the throne and through the inner gate. That’s the Avenue of Triumph on the other side.',
      '过了王座，往北穿过内城门。门后就是凯旋大道，咱们进城了。')]
  if(state.campaignMode==='challenge')return [t('Defeat Moonbreaker','击败裂城兽'),
    t('See those claw marks in the stone ring? Moonbreaker split the barbican in two. It’s still by the old tree in Crescent Court. We have to beat it to open the inner gate.',
      '看见石环上的爪痕了吗？就是裂城兽那一爪，把瓮城撕成了两半。它还守在月弧中庭的老树旁。想开内城门，咱们得先打赢它。')]
  return [t('Crescent Court','前往月弧中庭'),
    t('Moonbreaker shattered the ring by the old tree. Challenge it there, or slip northeast past the antechamber and head north to the inner gate.',
      '月弧中庭的老树旁，裂城兽踏碎了双月石环。可以在那儿挑战它，也可以绕到东北的领主前厅，再往北走到内城门。')]
}

const bladeReceipt=t=>t('(Flowing Spring obtained and equipped)','（获得并装备流泉）')

function lessons(t,touch,first,challenge,party){
  const sword=catalog.equipment[flowBlade]
  const key=(k,zh,en)=>touch?t(en,zh):'<kbd>'+k+'</kbd> '+t(en,zh)
  const cards=['basic','combo','retreat'].map((id,i)=>'<figure><img alt="" src="./art/card_katana_'+id+'.webp"><figcaption>'+
    t(['First Cut','Whirlpool','Haze Step'][i],catalog.cards['katana_'+id].name)+'</figcaption></figure>').join('')
  return [
    ['gear',t('Gear','装备'),'give',
      '<div class="blade"><img alt="" src="'+relicArt(sword.family,sword.icon)+'"><strong>'+t('Flowing Spring',sword.name)+'</strong><span>'+
        (first?t('Katana · Equipped','太刀 · 已获得并装备'):t('Katana','太刀'))+'</span></div>',
      key('B','装备','Equipment')+'　›　'+t('Select gear　›　Equip','选中装备　›　穿戴'),
      ''],
    ['walk',t('Explore','探索'),'welcome',
      '<div class="compass">'+icon('lamp')+'</div>',
      touch?t('Move with the stick · Drag to look','左摇杆移动　·　拖动环视'):key('W A S D','移动','Move')+'　'+key('Shift','走跑切换','Walk / run'),
      t('Use the minimap to find your way. Look around as you walk. When a chest or mechanism is within reach, use the prompt to interact.',
        '认路看小地图。走近宝箱或机关时，'+(touch?'点画面上出现的提示':'按 E 调查')+'。别只顾着赶路，侧门里常有好东西。')],
    ['map',t('Map','地图'),'map',
      '<div class="route">'+[t('Barracks Ascent','军营地梯'),t('Candle Altar','烛火祭坛'),t('Fallen Bell','沉钟葬堂')].map(s=>'<span>'+s+'</span>').join('')+'</div>',
      icon('carto')+' '+key('M','地图','Map')+'　›　'+t('Choose a destination','选择目的地'),
      party?t('On the map, choose Guide to main route. You can talk to me from Party while we travel.','可以在地图中查看主线指路。同行时，从「队伍」就能找我。'):
        first?t('Pick a destination and follow the arrow. Map Teleport is a tour. It won’t save. Use the minimap to reach the enemy at the Candle Altar.',
        '点小地图，选个目的地，跟着箭头走。冒险时别勾「点图传送」，那只是参观，不会存档。看小地图前往烛火祭坛，走近那里的敌人。'):
        t('Lost the arrow? Open the map, turn off Map Teleport and choose Guide to main route. My name marks where you can find me.',
          '找不到箭头了？打开地图，取消「点图传送」，再选「主线指路」。地点旁标着我名字的，就是我等你的地方。')],
    ['deck',t('Deck','牌组'),'cards','<div class="sampleCards">'+cards+'</div>',
      key('J','牌组','Deck')+'　›　'+t('Test draw　›　Save deck','试抽　›　保存牌组'),
      t('Build a deck of 20–30 cards. Add cards from your library, try a draw, then save the deck. '+(challenge?'Stick to the katana until you defeat Moonbreaker.':'Keep a few cooling moves handy.'),
        '打开「牌组」，从卡库选牌，凑够 20 至 30 张。先「试抽」，顺手了再点「保存牌组」。'+(challenge?'击败裂城兽前，咱们只用太刀。':'记得给排热的招式留几个位置。'))],
    ['fight',t('Battle','战斗'),'cards',
      '<div class="foe"><img alt="" src="./portraits/court_ember.webp"><strong>'+t('Ember Spirit','焰心火妖')+'</strong></div>',
      touch?t('Tap to inspect · Tap again or swipe up to play','轻点看牌　·　再点或上滑出牌'):key('1–9','出牌','Play')+'　'+key('Space','结束回合','End turn'),
      t('Target the fire spirit and try First Cut. If you overheat, cool down with Haze Step or end your turn. Watch what the enemy plans to do.',
        '点火妖锁定它，试试「'+catalog.cards.katana_basic.name+'」。热量满了就用「胧步」排热，或结束回合。收招前，先看看它下一步打算做什么。')],
    ['save',t('Save','存档'),'guide',
      '<div class="votive"><img alt="" src="./moon.svg"></div>',
      key('E','祈祷存档','Pray · Save')+'　·　'+t('White-winged guardian','白翼守灯人'),
      t('Pray at the white-winged statue to heal and set your checkpoint. This device remembers where you stopped, but defeat takes you back to the last checkpoint. Ask me anytime.',
        '在白翼圣像旁「祈祷存档」能回满生命。本机会自动记住进度，但战败会退回上次的归返点。想再听一遍，随时来找我。')]
  ]
}

export function awakening(dialog,{trip,txt,touch,release,resumeWalk,hint,effect,lookAtAltar,guideToAltar,endBarracks,playAction=()=>false,waitForArt=()=>false,waitForGuide=()=>false,playWorkshopCue=()=>false,skipWorkshopCue=()=>false,finishWorkshop=()=>false}){
  const q=s=>dialog.querySelector(s),next=q('.advance'),back=q('.prev'),skip=q('.skip'),topics=q('.topics')
  const choices=q('.talkChoices'),chat=q('.chat'),tutorial=q('.tutorial')
  let story,guide,first,screen,index,post,card,party=false,urgent=false,workshopCue=null,workshopScene=null
  const interlude=storyActions(playAction,{
    enter(){
      release()
      dialog.dataset.sceneAction=''
      skip.hidden=false;skip.querySelector('span').textContent=txt('Skip action','跳过动作')
      skip.focus({preventScroll:true})
    },
    exit(){delete dialog.dataset.sceneAction;skip.hidden=true}
  })
  // All scripts may use this same transition. Commit the destination before
  // hiding the current page; Back/Continue never call the visual driver.
  function transition(steps,commit,present){
    if(interlude.active||!dialog.open||commit()===false)return false
    return interlude.play(steps,()=>{if(dialog.open)present()})
  }
  dialog.addEventListener?.('close',()=>{
    if(dialog.open)return // A previous close event may arrive after a new conversation opened.
    interlude.cancel()
    workshopCue?.abort();workshopCue=null;workshopScene=null
    forgetPreloads()
  })
  // The warning, combat briefing and farewell all speak through the same
  // illustrated dialogue surface. Load only the stage art and one-page lookahead.
  function portrait({title,line,pose='guide',count='',nextLabel,advance,previous,voice='fujino',chapter=false,shot='coach',receipt='',face='',withFujino=false,upcoming='',partyOnly=false}){
    interlude.cancel()
    release()
    party=false;delete dialog.dataset.party
    card={advance,previous}
    screen='portrait'
    dialog.dataset.shot=shot;dialog.dataset.speaker=voice
    if(shot==='workshop'){
      const face=standingPortrait(voice)
      if(face&&voice==='juzo')picture('.postSpeaker',face,'juzo')
      if(face&&voice==='yinling')picture('.yinling',face)
      if(face&&voice==='fujino')picture('.fujino',face)
    }else if(shot==='post'){
      // Fixed sides in the live Field Post: the host on the left, the
      // party on the right. Do not introduce Fujino before her entrance.
      dialog.toggleAttribute('data-post-with-fujino',withFujino)
      if(!partyOnly&&voice!=='help'&&voice!=='cut')picture('.postSpeaker',standingPortrait('juzo'),'juzo')
      // Decode the next party pose in its hidden slot before that person
      // speaks. The current cast and speaker still control visibility.
      const ally=voice==='fujino'?face:standingPortrait('fujino')
      const hero=voice==='yinling'?face:standingPortrait('yinling')
      if(withFujino||upcoming===ally)picture('.fujino',ally)
      if(partyOnly||voice==='yinling'||upcoming===hero)picture('.yinling',hero)
      if(!withFujino&&upcoming===ally)q('.fujino').decode?.().catch(()=>{})
      if(voice!=='yinling'&&upcoming===hero)q('.yinling').decode?.().catch(()=>{})
    }else if(shot!=='forge'){
      if(shot==='grille')picture('.yinling',standingPortrait('yinling'))
      else{picture('.chapel',shot==='gate'?'gate':'chapel');picture('.fujino',pose)}
      if(chapter)picture('.yinling','yinling')
      if(shot==='gate'&&voice==='akari')picture('.gateGuest',face)
      if(upcoming&&globalThis.Image)new Image().src=art+upcoming+'.webp'
    }
    q('.sceneName small').textContent=shot==='workshop'?txt('OUTER WALL','外城墙'):shot==='forge'?txt('ROYAL WORKSHOP','王家工坊'):shot==='post'||shot==='grille'?txt('BARRACKS','军营'):shot==='gate'?txt('OUTSIDE THE WALL','城外'):chapter?txt('AFTER THE BATTLE','战后'):txt('FIRST ENCOUNTER','初阵')
    q('#sceneTitle').textContent=title
    choices.hidden=q('.lesson').hidden=skip.hidden=true
    q('.storyActions').hidden=false
    const name=voices[voice],kind=systemKinds[voice]
    q('.who').hidden=!name
    q('.who strong').textContent=name?txt(name[1],name[0]):''
    q('.storyKind').textContent=kind?txt(kind[1],kind[0]):''
    q('.storyNotice').textContent=receipt
    q('.storyText p').textContent=line
    q('.storyCount').textContent=count
    next.disabled=false
    back.disabled=!previous
    back.textContent=txt('Back','上一页')
    next.querySelector('span').textContent=nextLabel||txt('Next','继续')
    if(!dialog.open)dialog.showModal()
    next.focus({preventScroll:true})
  }
  function barracks(scene){
    if(scene==='volley')return endBarracks('volley')
    if(chapterScene(scene))return chapter(scene)
    delete dialog.dataset.postCue
    dialog.toggleAttribute('data-post-away',false)
    const existing={
      listen:[
        ['juzo','……一、二、三。嘿，里头的铁锤一落，这块砖就往外蹦。王家工坊还没停炉哪。','…One, two, three. Hah! Every time that hammer falls, this brick jumps. Still firing the forge in the Royal Workshop, then.'],
        ['juzo','又是哪个小子把正门的闸放下来了……唉，这帮家伙。','Which rascal dropped the grilles this time… Those fools.']
      ],
      gate:[
        ['fujino','银绫，搭把手。一起推……不成，门闩从里头落下来了。','Yinling, give me a hand. Push… No good. They’ve barred it from inside.'],
        ['yinling','军营里有个大叔，贴着墙数锤声。他说墙那边是王家工坊。','There was a man in the barracks counting hammer blows through the wall. He said the Royal Workshop was on the other side.'],
        ['fujino','贴着墙自言自语的？那准是重藏。走，回旧军邮站找他。','Talking to himself with his ear to the wall? That’ll be Juzo. Come on, back to the Field Post.']
      ],
      // Neutral handoff for a solo journey or a legacy gate visit without the pursuit.
      breach:[
        ['yinling','大叔，外城门从里面闩住了。你知道怎么进工坊吗？','Sir, the outer gate is barred. Do you know a way into the workshop?'],
        ['juzo','进工坊？这儿就有道门。当年还是我带人砌上的。','The workshop? There’s a door right here. I led the detail that bricked it up.'],
        ['fujino','重藏，等一下！你把弩炮卸下来干什——','Juzo, wait! What are you doing with that—']
      ]
    }[scene]
    const gate=scene==='gate',flags=trip.state.worldState?.flags||{}
    // The winch can be reached before the post. Never say we met Juzo on
    // a gate-first route. Meet him on the return trip instead.
    const meeting=flags.fujino_companion&&!flags.met_juzo_with_fujino&&(scene==='listen'||scene==='breach')
    const repeat=scene==='listen'&&flags.met_juzo_with_fujino
    let pages=existing
    if(gate){
      const catchUp=trip.state.roomExploration.gateTalk
      const recognition=flags.met_juzo_with_fujino?gateRecognition:!catchUp&&knowsJuzo(trip.state)?existing.slice(1):[]
      pages=catchUp?[...gateShouts,...recognition]:[existing[0],...gatePursuit,...recognition]
    }else if(scene==='breach'&&(meeting||flags.met_juzo_with_fujino)){
      // An old save might have met Juzo and finished the gate before the shout existed.
      // If the player came straight back, the old route can still get them into the city.
      const handoff=trip.state.roomExploration.heardGatePursuit?returnToPost:existing
      pages=meeting?[...fieldPostMeeting,...handoff]:handoff
    }else if(meeting)pages=fieldPostMeeting
    else if(repeat)pages=[fieldPostMeeting.at(-1)]
    const played=new Set()
    const joinsAt=meeting?fieldPostMeeting.findIndex(([voice])=>voice==='fujino'):-1
    function page(i){
      const [voice,zh,en,cue]=pages[i],last=i===pages.length-1
      dialog.toggleAttribute('data-gate-sigh',gate&&cue==='sigh')
      if(gate&&cue&&!played.has(cue)){
        played.add(cue)
        effect(cue==='pursuit'?'gatePursuit':'gateSigh')
      }
      dialog.toggleAttribute('data-post-party',joinsAt>=0&&i>=joinsAt&&i<fieldPostMeeting.length)
      dialog.toggleAttribute('data-post-scan',cue==='appraise')
      dialog.toggleAttribute('data-wide',scene!=='listen'||i>0)
      const withFujino=voice==='fujino'||!!flags.fujino_companion&&(!meeting||i>=joinsAt),after=pages[i+1]
      portrait({voice,chapter:true,shot:gate?'gate':'post',pose:standingPortrait('fujino'),
        face:standingPortrait(voice),withFujino,upcoming:after&&standingPortrait(after[0]),title:gate?txt('Outer Gate','外城门'):txt('Field Post','旧军邮站'),
        line:txt(en,zh),count:number(i+1)+'  /  '+number(pages.length),previous:i?()=>page(i-1):null,
        nextLabel:last&&scene!=='breach'?txt('Set out','出发'):null,
        advance:()=>{
          if(meeting&&i===fieldPostMeeting.length-1||scene==='listen'&&last&&!flags.fujino_companion)
            trip.finishBarracks('listen')
          if(!last)return page(i+1)
          closePortrait();endBarracks(scene)
        }})
    }
    page(0)
  }
  function chapter(scene){
    if(trip.barracksTalk!==scene)return
    const rows=postChapters[scene]
    const page=()=>{
      const i=trip.state.roomExploration.fieldPostPage||0,row=rows[i]
      if(!row)return
      const [voice,zh,en,cue]=row,last=i===rows.length-1
      const go=n=>{
        const incoming=rows[n]
        const fresh=incoming?.[3]!=='depart'||!trip.state.worldState?.flags?.field_post_juzo_departed
        transition(n>i&&fresh?incoming?.[4]:null,()=>trip.fieldPostPage(scene,i,n),page)
      }
      dialog.dataset.postCue=cue==='depart'?'shrug':cue||''
      dialog.toggleAttribute('data-post-party',false)
      dialog.toggleAttribute('data-post-scan',false)
      dialog.toggleAttribute('data-post-away',!!trip.state.worldState?.flags?.field_post_juzo_departed)
      dialog.toggleAttribute('data-wide',true)
      // Preload the next gesture without changing a portrait that's still on stage.
      const nextPose=postPose[rows[i+1]?.[3]]
      if(nextPose&&globalThis.Image)new Image().src=art+nextPose+'.webp'
      portrait({voice,chapter:true,shot:'post',face:postPose[cue]||standingPortrait(voice),
        withFujino:voice!=='help',partyOnly:voice!=='help'&&!!trip.state.worldState?.flags?.field_post_juzo_departed,upcoming:standingPortrait(rows[i+1]?.[0]),
        title:scene==='token'?txt('Field Post · Juzo Leaves','旧军邮站 · 重藏离去'):txt('Field Post · The Breach','旧军邮站 · 弩炮破墙'),
        line:txt(en,zh),count:number(i+1)+'  /  '+number(rows.length),
        // The grant is a real reward. Other cues are directions for the scene, not player text.
        receipt:cue==='grant'?txt(postCue.grant[1],postCue.grant[0]):'',
        previous:i&&!['depart','grant'].includes(cue)?()=>go(i-1):null,
        nextLabel:last&&(scene==='after'?txt('Fight','迎战'):scene==='token'?txt('Set out','出发'):null),
        advance:()=>{if(!last)return go(i+1);closePortrait();endBarracks(scene)}})
    }
    // Resume the committed spoken page without replaying the departure.
    page()
  }
  function workshop(id){
    if(trip.workshopPending!==id||!workshopScenes[id]||workshopCue||workshopScene===id&&dialog.open)return false
    workshopScene=id
    const rows=workshopScenes[id]
    const titles={
      'royal-fall':txt('Royal Workshop · Collapse','王家工坊 · 坍塌'),
      'royal-exit':txt('Royal Workshop · Fallen Gate','王家工坊 · 门前废墟'),
      'plaza-sighting':txt('Broken Forecourt · Reunion','裂谷前院 · 广场会合'),
      'direct-road-strike':txt('Broken Forecourt · Severed Road','裂谷前院 · 断路'),
      'party-strike':txt('Broken Forecourt · Separation','裂谷前院 · 分离'),
      'astrology-front-strike':txt('Observatory · Ruined Entrance','占星工坊 · 毁坏的入口'),
      'wall-guard-before':txt('The Battlement · Guard','外城墙 · 守卫'),
      'wall-guard-dialogue':txt('The Battlement · Above the Ruins','外城墙 · 登墙'),
      'wall-duel':txt('The Battlement · Looking North','外城墙 · 眺望战况')
    }
    function page(){
      const st=trip.workshopStory
      if(!st||st.pending!==id)return false
      const i=st.page||0,row=rows[i],[voice,zh,en,cue]=row
      const last=i===rows.length-1,nextLabel=last?txt('Continue','继续'):txt('Next','下一页')
      function nextPage(){
        if(workshopCue)return
        if(last){
          if(!finishWorkshop(id))return
          workshopScene=null;closePortrait()
          // The true first road collapse follows the distant sighting, not
          // an arbitrary re-entered grid. No repeated portrait/back button.
          if(trip.workshopPending)workshop(trip.workshopPending)
        }else if(trip.workshopPage(id,i,i+1))page()
      }
      const before=workshopBeforeCue.has(cue)
      function startCue(){
        if(workshopCue||trip.workshopPending!==id||trip.workshopStory.page!==i)return false
        const signal=workshopCue=new AbortController()
        release();dialog.dataset.sceneAction='';next.disabled=true
        skip.hidden=false;skip.querySelector('span').textContent=txt('Skip action','跳过动作')
        const ended=()=>{
          if(workshopCue!==signal||signal.signal.aborted)return
          if(!trip.workshopCueDone(id,i))return failed()
          workshopCue=null
          delete dialog.dataset.sceneAction;skip.hidden=true;next.disabled=false
          // The warning has already been read. Do not present it for the
          // first time AFTER the earthquake, dodge or projectile lands.
          if(before)nextPage()
          else{
            // A successful Retry on an insert which follows its line must
            // continue the manuscript, not offer to replay the same cue.
            card.advance=nextPage;next.querySelector('span').textContent=nextLabel
            next.focus({preventScroll:true})
          }
        }
        const failed=()=>{
          if(workshopCue!==signal||signal.signal.aborted)return
          workshopCue=null
          delete dialog.dataset.sceneAction;skip.hidden=true;next.disabled=false
          next.querySelector('span').textContent=txt('Retry action','重试演出')
          card.advance=startCue
        }
        if(!playWorkshopCue(id,cue,ended,failed,signal.signal))failed()
        return true
      }
      portrait({voice,shot:'workshop',title:titles[id],line:txt(en,zh),count:number(i+1)+'  /  '+number(rows.length),advance:before&&st.cueDone!==i?startCue:nextPage,
        nextLabel})
      if(!cue)return
      if(st.cueDone===i){if(before)nextPage();return}
      // Continue after a committed impact: the warning has already been
      // read, so finish the original cue without recreating the warning or
      // terrain. A fresh warning remains visible until the user's advance.
      if(before&&!st.applied)return
      startCue()
    }
    page()
    return true
  }
  function altar(receipt=''){
    const c=trip.state.altarPromise
    if(!c||trip.receipt||trip.state.battle||trip.state.gameOver||!trip.active)return
    if(trip.waitingPrayer){guideToAltar();return}
    const n=altarPageIndex(c.page),{step:i,voice,line:[zh,en]}=altarPages[n]
    const alreadyFramed=dialog.open&&dialog.dataset.shot==='votive'
    const shrine=i>statueCue&&i<=prayerPage
    const move=step=>{
      transition(step>0?altarPages[n+1]?.actions:null,()=>trip.altarPage(i,step),()=>{
        if(!trip.state.altarPromise||trip.waitingPrayer)closePortrait()
        altar()
      })
    }
    portrait({title:txt(altarTitle[1],altarTitle[0]),line:txt(en,zh),voice,chapter:true,receipt,
      pose:voice==='join'?'welcome':standingPortrait('fujino'),shot:shrine?'votive':voice==='join'?'join':'pair',
      count:number(n+1)+'  /  '+number(altarPages.length),previous:n&&i!==prayerPage+1?()=>move(-1):null,advance:()=>move(1),
      nextLabel:i===prayerPage?txt('Go to the statue','前往圣像'):voice==='join'?txt('Set out','一同出发'):null})
    if(shrine&&!alreadyFramed)lookAtAltar(true)
  }
  // A reminder is not a chapter page. Reuse the manuscript and its approved face
  // without advancing altarPromise, repeating victory loot or praying on the player's behalf.
  function prayerReminder(turnBack){
    if(dialog.open||!trip.waitingPrayer)return
    const n=altarPages.findIndex(p=>p.step>statueCue&&p.voice==='fujino')
    const [zh,en]=altarPages[n].line
    portrait({title:txt('Pray at the statue','向圣像祈祷'),line:txt(en,zh),chapter:true,
      pose:standingPortrait('fujino'),nextLabel:txt('Back to the statue','返回圣像'),
      advance:()=>{closePortrait();turnBack()}})
  }
  // These are the existing field lines, not a newly attributed conversation.
  // Keep the real scene behind them: the mechanism is the subject of the shot.
  function forge(lines,startPan,finish){
    const page=i=>portrait({title:txt('Upper gallery','上层回廊'),voice:'field',shot:'forge',
      line:txt(...lines[i]),count:number(i+1)+'  /  '+number(2),nextLabel:txt('Continue','继续'),
      advance:()=>{if(!i){page(1);startPan()}else if(finish())closePortrait()}})
    page(0)
  }
  function grilleHint(first){
    const atDoor=first==='grille'
    portrait({title:atDoor?txt('Iron gate','军营铁栅'):txt('An unfamiliar mechanism','陌生的机关'),
      voice:'yinling',shot:'grille',line:atDoor?
        txt('The iron gate is shut… There must be a mechanism nearby that opens it.','铁门关着……这附近应该有能打开它的机关吧？'):
        txt('There’s a mechanism here. What happens if I move it?','这里有个机关。动一下，会发生什么呢？'),
      nextLabel:txt('Continue','继续'),advance:closePortrait})
  }
  function closePortrait(){
    if(screen==='portrait'&&dialog.open)dialog.close()
    interlude.cancel();card=null
  }
  const picture=(selector,id,who)=>{
    const el=q(selector)
    if(el.dataset.pose===id)return
    el.dataset.pose=id
    if(urgent)el.fetchPriority='high'
    el.src=art+id+'.webp'
    // Never leave the last speaker's face under a new name while this one loads.
    if(who&&el.dataset.who!==who){
      el.dataset.who=who
      if(el.complete===false)el.dataset.loading=''
      el.onload=()=>{delete el.dataset.loading}
    }
  }
  const backdrop=()=>picture('.chapel',post.id===0?'chapel':trip.map.curtain.outer.open?'gate-open':'gate')
  // The first shared shot, out of sight until then.
  function firstPair(){
    backdrop()
    picture('.yinling','yinling-pain')
    picture('.fujino','welcome')
  }
  // Opened while the world still loads: the next page's pictures follow as soon as this page has its own.
  const coming=new Map()
  let wanted=[]
  // Release only the opening's offstage lookahead, not the displayed portraits.
  function forgetPreloads(){coming.clear();wanted=[]}
  function ahead(i,section){
    if(!urgent)return
    wanted=[]
    if(section==='opening'&&i===1)wanted.push(firstPair) // three at once, so two pages ahead
    const last=section==='opening'&&i+1===story.length,page=section==='lesson'?guide[i+1]:!last&&story[i+1],lesson=last?guide[0]:section==='lesson'&&page
    const look=lesson?lesson[2]:page?.[1],ids=!look||look==='pain'?[]:lesson||look==='rescue'||look==='carry'?[look]:['yinling',look]
    const files=ids.map(id=>art+id+'.webp')
    if(lesson)for(const [,src] of lesson[3].matchAll(/<img[^>]* src="([^"]+)"/g))files.push(src)
    for(const src of files)if(!coming.has(src))wanted.push(()=>{
      const el=document.createElement('img')
      coming.set(src,el)
      el.fetchPriority='high'
      el.src=src
    })
    unfinished()
  }
  // How many pictures are still on their way, the next page's included.
  function unfinished(){
    const left=()=>[...dialog.querySelectorAll('.storyArt img'),...coming.values()].filter(el=>el.complete===false).length
    if(wanted.length&&!left())for(const ask of wanted.splice(0))ask()
    return left()
  }
  // The player is waiting for the world now, so unfinished pictures give way. A later page asks again,
  // and a cancelled wait stays on this page, so it asks for them itself.
  function held(wait,resume){
    const paused=[]
    if(!wait(resume,()=>{
      for(const [el,id] of paused){el.dataset.pose=id;el.src=art+id+'.webp'}
      ahead(index,screen)
    }))return false
    wanted=[]
    for(const [src,el] of coming)if(!el.complete){
      el.removeAttribute('src')
      coming.delete(src)
    }
    for(const el of dialog.querySelectorAll('.storyArt img'))if(!el.complete){
      paused.push([el,el.dataset.pose])
      el.removeAttribute('src')
      delete el.dataset.pose
    }
    return true
  }
  function draw(i,section=screen,received=false){
    skip.hidden=false
    screen=section
    index=i
    const teaching=screen==='lesson',choosing=screen==='choices',chatting=screen==='chat'
    const [topic,label,pose,sample,keys,line]=guide[i]||[]
    const [goal,directions]=chatting||choosing&&(party||trip.lessonPost||trip.waitingPrayer)?fujinoAdvice(txt,trip):[]
    const [speaker,look,words]=teaching?['fujino',pose,line]:
      chatting?['fujino','map',directions]:
      choosing?['fujino','welcome',directions||(post?.id===5?
        txt('This is where I found you, Yinling. I’m glad to see you here on your own two feet.','银绫，上回我就是在这儿捡到你的。今天能看你自己走过来，真好。'):
        txt('Are you all right, Yinling? If you’re not feeling well, you should rest a little longer.','银绫，要不要紧？要是不舒服，还是多休息一下的好。'))]:story[i]
    const pages=teaching?guide:story,last=i===pages.length-1
    dialog.dataset.speaker=speaker
    q('.who').hidden=!words
    q('.storyKind').textContent=q('.storyNotice').textContent=''
    const flashback=look==='carry'
    dialog.dataset.shot=choosing?'choices':teaching?'lesson':look==='rescue'||flashback?look:'pair'
    q('.sceneName small').textContent=choosing?txt('CONVERSATION','交谈'):chatting?txt('MAIN OBJECTIVE','主线目标'):
      teaching?txt('FIELD GUIDE','藤乃的指引'):flashback?txt('EARLIER','片刻之前'):txt('PROLOGUE','序章')
    q('#sceneTitle').textContent=chatting?goal:teaching?label:flashback?txt('Outer Gate','外墙城门'):party?txt('Party · Fujino','队伍 · 藤乃'):txt(post.zone.en,post.zone.name)
    choices.hidden=!choosing
    q('.storyActions').hidden=choosing
    q('.lesson').hidden=!teaching
    if(flashback||look==='rescue')picture('.'+look,look)
    else{
      if(!teaching)picture('.yinling',look==='pain'?'yinling-pain':'yinling')
      picture('.fujino',look==='pain'?'welcome':look)
      if(!teaching&&look==='guide')picture('.carry','carry')
      if(urgent)backdrop()
    }
    ahead(i,screen)
    if(teaching){
      q('.lesson').dataset.topic=topic
      const lessonArt=q('.lessonArt')
      lessonArt.setAttribute('aria-hidden',String(!received))
      lessonArt.innerHTML=sample
      if(received){
        const status=lessonArt.querySelector('.blade span')
        status.setAttribute('role','status')
        status.textContent=bladeReceipt(txt)
      }
      q('.lessonKeys').innerHTML=keys
      for(const [n,btn] of Array.from(topics.children).entries())btn.setAttribute('aria-pressed',n===i)
    }
    q('.who strong').textContent=!words?'':speaker==='yinling'?txt('Yinling','银绫'):txt('Fujino','藤乃')
    q('.who span').textContent=''
    q('.storyText p').textContent=words
    q('.storyCount').textContent=choosing||chatting?'':number(i+1)+'  /  '+number(pages.length)
    back.disabled=first&&!i
    back.textContent=!first&&!i?txt('Choices','返回选项'):txt('Back','上一页')
    skip.querySelector('span').textContent=!first?txt('Leave','结束交谈'):teaching?txt('Skip tutorial','跳过教程'):txt('Skip opening','跳过开场')
    next.querySelector('span').textContent=chatting?txt('Got it','记住了'):!last?txt('Next','继续'):
      !teaching?txt('Take the blade','接过流泉'):first?txt('Next','继续'):txt('Choices','返回选项')
  }
  function takeBlade(teach=false){
    resumeWalk(teach)
    if(!trip.active)return false
    effect('sheathe')
    return true
  }
  function leave(){
    if(!dialog.open||screen==='portrait')return
    if(first&&held(waitForGuide,leave))return
    if(first&&screen==='lesson')trip.skipOpeningLesson()
    const received=screen==='opening'&&takeBlade()
    dialog.close()
    // The normal handover shows its receipt on the first Gear page. A skip
    // closes the modal immediately, so show that same receipt in the field.
    const notice=first&&[received?bladeReceipt(txt):'',trip.error].filter(Boolean).join(' ')
    if(notice)hint(notice,3400)
  }
  function menu(){
    const focus=screen==='lesson'?tutorial:chat
    draw(0,'choices')
    focus.focus()
  }
  function previous(){
    if(workshopCue||interlude.active)return
    if(screen==='portrait')return card?.previous?.()
    if(index)draw(index-1)
    else if(!first)menu()
  }
  function advance(){
    if(workshopCue||interlude.active)return
    if(screen==='portrait')return card?.advance()
    if(screen==='choices')return
    if(screen==='chat')return leave()
    if(index+1<(screen==='lesson'?guide:story).length)return draw(index+1)
    if(!first)return menu()
    if(screen==='lesson')return portrait({
      title:txt('Candle Altar','烛火祭坛'),pose:'guide',
      line:firstFoeHint(txt),
      nextLabel:txt('Set out','出发'),advance(){if(!waitForGuide(closePortrait))closePortrait()}
    })
    if(held(waitForArt,advance))return
    if(!takeBlade(true))return dialog.close()
    draw(0,'lesson',true)
  }
  dialog.oncancel=e=>{e.preventDefault();if(workshopCue){skipWorkshopCue();return}if(interlude.skip())return;if(screen==='portrait')return;if(first||screen==='choices')leave();else menu()}
  chat.onclick=()=>{draw(0,'chat');back.focus()}
  tutorial.onclick=()=>{draw(0,'lesson');next.focus()}
  const oath=q('.friendship')
  oath.onclick=()=>showFriendship(trip,'fujino',txt,party)
  skip.onclick=()=>{if(workshopCue)return skipWorkshopCue();if(!interlude.skip())leave()}
  back.onclick=previous
  next.onclick=advance
  dialog.onclick=e=>{if(!e.target.closest('button'))advance()}
  dialog.onkeydown=e=>{
    if((workshopCue||interlude.active)&&e.code!=='Escape'&&e.code!=='Tab'&&(!['Enter','Space'].includes(e.code)||e.repeat)){e.preventDefault();e.stopPropagation();return}
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.repeat&&['Enter','Space'].includes(e.code))e.preventDefault()
    if(screen==='choices'&&e.code.startsWith('Arrow')){
      e.preventDefault()
      e.stopPropagation()
      const options=[chat,tutorial,oath],step=e.code==='ArrowDown'||e.code==='ArrowRight'?1:-1
      if(!e.repeat)options[(options.indexOf(document.activeElement)+step+options.length)%options.length].focus()
      return
    }
    if(e.code==='ArrowRight'||e.code==='ArrowLeft'){
      e.preventDefault()
      e.stopPropagation()
      if(!e.repeat)(e.code==='ArrowRight'?advance():previous())
    }
  }
  function open(fromParty=false,early=false){
    if(interlude.active)return false
    // The late sheets are in; the opening they arrived behind stays on its page.
    if(first&&trip.awakening&&dialog.open)return
    if(fromParty&&!trip.canPartyTalk)return false
    first=trip.awakening
    urgent=early
    forgetPreloads()
    post=fromParty?null:fujinoPost(trip.map,trip.state)
    if(!fromParty&&!post)return false
    release()
    party=fromParty; if(party)dialog.dataset.party='';else delete dialog.dataset.party
    story=first?dialogue(txt):[]
    chat.querySelector('span').textContent=txt('Chat','闲聊')
    tutorial.querySelector('span').textContent=txt('Tutorial','新手引导')
    oath.querySelector('span').textContent=txt('Lion oath','狮纹之誓 · 好感')
    skip.querySelector('use').setAttribute('href',first?'#skipSong':'#close')
    guide=lessons(txt,touch,first,trip.state.campaignMode==='challenge',party).filter(row=>!first||row[0]!=='fight') // teach combat inside the first encounter; keep the optional reference
    topics.setAttribute('aria-label',txt('Tutorial topics','教程章节'))
    topics.replaceChildren(...guide.map(([,name],i)=>{
      const btn=document.createElement('button')
      btn.textContent=name
      btn.onclick=()=>draw(i)
      return btn
    }))
    draw(0,first?'opening':'choices')
    dialog.showModal()
    if(!first){
      if(!party)backdrop()
      chat.focus()
    }else if(!early)firstPair() // Otherwise the world still needs the line; ask on the second page.
  }
  return Object.assign(open,{unfinished,party:()=>open(true),portrait,closePortrait,transition,altar,prayerReminder,barracks,grilleHint,workshop,forge})
}
