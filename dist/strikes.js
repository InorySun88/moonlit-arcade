import {PI,tau,clamp,fade,lerp,max,min,sin,cos} from './geometry.js'

// End of each swing in the character's forward view, relative to its contact point.
const down=[-1.05,-.87],level=[1.14,.102],back=[-1,.99],rise=[-.23,1.26]
const plunge=[-.47,-1.2],draw=[1.09,.56],skim=[-1,.084],flash=[.94,-.83]
const basic=[
  ['壹式 · 突进斜斩',down,.315],['贰式 · 顺势横斩',level,.238],
  ['叁式 · 逆斜上斩',back,.317],['肆式 · 疾风突刺',[1,0],.425],
  ['伍式 · 收刃三叠',null,1.284]
]
export const formName=n=>basic[n%basic.length][0]

// Hit times and the instant the two hands meet are in the same animation clock.
export const closing={turn:.34,detail:.653,pause:.857,click:1.062,wide:1.192}
export function drawLength(t){
  return 1-.864*fade(t,.384,closing.pause)-.136*fade(t,.997,closing.click)
}

// Each row follows the school's practice order.
const sequences={
  twilight:'cross guard rise spin guard ward wheel plunge flurry',
  swarm:'cross spin slip flurry hook wheel flurry cross flurry spin',
  sleight:'cross hook flurry wheel guard spin ward rise guard flurry',
  oath:'cleave crush rise guard sweep ward cross spin plunge',
  zenith:'rise dive ward guard sweep cross vault spin plunge',
  lastlight:'cleave rise slip guard cross spin sweep wheel dive',
  forge:'crush quake hook guard cross ward spin rise plunge',
  bells:'sweep wheel crush guard cross quake spin rise plunge',
  geode:'hook rise cleave ward crush guard spin quake plunge',
  gale:'pierce sweep rise guard ward spring flurry spin vault',
  relay:'spring pierce flurry guard slip rise hook sweep dive',
  banner:'rise hook pierce ward cross sweep wheel spin plunge',
  stars:'loose star volley guard ward flurry star rain eclipse',
  falcon:'quick loose volley guard spring flurry star rain vault',
  focus:'loose fan quick guard ward star volley fan eclipse',
  briar:'lash sweep hook guard rise wheel slip cross spin',
  coil:'crush sweep guard ward rise lash wheel spin dive',
  storm:'lash crush hook guard plunge ward cross sweep spin',
  clock:'pulse burst volley ward guard wheel flurry rain eclipse',
  elixir:'burst pulse fan guard quick flurry volley rain vault',
  prism:'cleave fan pierce guard cross crush lash wheel eclipse'
}
const swordMoves={
  katana_combo:'spin',katana_leap:'rise',katana_thunder:'draw',katana_swallow:'swallow',
  katana_retreat:'slip',katana_isshin:'draw',katana_sheathe_isshin:'draw',
  katana_lotus_spark:'cleave',katana_lotus_rain:'spin',katana_lotus_graft:'hook',
  katana_lotus_veil:'bloom',katana_lotus_link:'slip',katana_lotus_pluck:'rise',katana_lotus_blaze:'vault',katana_lotus_crown:'plunge',
  katana_mirror_split:'cross',katana_mirror_pass:'spring',katana_mirror_shatter:'flurry',katana_mirror_copy:'draw',
  katana_mirror_keep:'guard',katana_mirror_reflect:'wheel',katana_mirror_dodge:'slip',katana_mirror_thousand:'spin'
}
const forms=['','cleave','sweep','hook','thrust','sheathe']
const arms={cross:[down,flash,back],flurry:[flash,back,level,down,rise],wheel:[skim,level],
  hook:[back,flash],rise:[rise,plunge],spring:[draw,down],spin:[level,skim,back],dive:[down,rise],
  plunge:[plunge],crush:[[.18,-1.24],rise],quake:[[-.08,-1.22]],pierce:[[.02,.05]],
  sweep:[level,skim],slip:[flash,back],lash:[down,back],draw:[draw,flash]}
const times={daggers:[.254,.174,.29],greatsword:[.478,.366,.482],hammer:[.51,.387,.524],
  spear:[.332,.232,.373],bow:[.528,.26,.338],whip:[.403,.302,.387],special:[.49,.227,.387]}
export function choreography(c,definition,styles){
  const style=styles[definition?.style],index=style?.cards.indexOf(c.id)??-1
  c.style=style?.id||definition?.schoolId
  c.family=style?.family||definition?.link?.family||definition?.family||'katana'
  // 万象 projects another family's technique on its first seven cards.
  if(c.style==='prism')c.family=['katana','bow','spear','greatsword','daggers','hammer','whip'][index]||'special'
  c.move=forms[c.form]||sequences[c.style]?.split(' ')[index]||swordMoves[c.id]||'cleave'
  if(definition?.aspect){
    const m=definition.move
    c.move=m.lift?'rise':m.finish?'burst':m.ride<0?'slip':m.ride?'pierce':m.hits>1?'flurry':m.all?'spin':m.use?'pulse':['draw','sweep','cross','wheel','hook'][definition.step%5]
  }
  if(c.id.startsWith('monster_')){
    c.family='special'
    c.move=c.id.endsWith('_r')?'burst':'pulse'
  }
  c.ultimate=!!definition?.move?.finish
  c.ranged=c.family==='bow'||c.family==='special'
  c.heavy=c.family==='greatsword'||c.family==='hammer'
  c.spin=c.move==='spin'||c.move==='wheel'&&!c.ranged
  c.dive=/^(plunge|dive)$/.test(c.move)
  c.vault=c.move==='vault'||c.id==='katana_leap'||c.move==='spring'
  c.pierce=c.form===4||c.move==='pierce'||c.family==='spear'&&c.move==='flurry'
}
const styles={
  katana_leap:[rise],katana_thunder:[level],katana_swallow:[down,draw,skim,plunge],
  katana_retreat:[flash],katana_isshin:[draw],katana_sheathe_isshin:[draw],
  katana_lotus_spark:[down],katana_lotus_rain:[level],katana_lotus_graft:[back],
  katana_lotus_link:[flash,back,level],katana_lotus_pluck:[rise],katana_lotus_blaze:[rise],
  katana_lotus_crown:[plunge],katana_mirror_shatter:[flash,down,plunge],katana_mirror_thousand:[draw,down,level,plunge]
}

export function score(c){
  const {id,form}=c
  const {family,move}=c
  let [impact,pace,recover]=times[family]||[.346,.236,.365]
  if(c.dive)impact=c.heavy?.691:.545
  else if(c.spin)impact=c.heavy?.554:.413
  else if(c.vault)impact=c.ranged?.627:.414
  else if(move==='quick')impact=.369
  else if(move==='rain'||move==='star')impact=.643
  else if(move==='draw')impact=.302
  if(c.ultimate)impact+=.116
  if(c.heavy)recover+=.067
  if(c.vault||c.dive)recover=max(.484,recover)
  if(c.ranged)c.travel=move==='rain'||move==='star'||move==='eclipse'?.248:.165
  if(form){
    const [label,arc,at]=basic[form-1]
    c.label=label;impact=at
    c.arcs=arc?[arc]:[down,level,back]
    if(form===5)pace=.134
  }else if(id==='katana_combo'){
    c.label=c.air?'浮空 · 五连斩':'回旋二连斩'
    c.arcs=[level,skim]
    impact=.284;pace=c.air?.159:.244
  }else{
    c.arcs=styles[id]||arms[move]||[down,level,back]
    if(id==='katana_leap')impact=.453
    if(id==='katana_swallow'){impact=.259;pace=.225;recover=.413}
    if(id==='katana_thunder')impact=.245
    if(c.pursuit){impact=.144;recover=.159}
    if(id==='katana_retreat')impact=.294
    if(id==='katana_isshin')impact=.473
  }
  if(c.channel||c.style==='swarm')pace=min(pace,2.7/max(1,(c.hits.at(-1)?.hit||1)-1))
  // Spears, arrows and shards land after the last swing, whether they connect or are dodged.
  // The body does not swing again for each one. A support card throws them all with one motion.
  const trail=c.hits.some(h=>h.follow)?max(0,c.hits.findLastIndex(h=>!h.follow&&h.type!=='heal')):Infinity
  const lag=min(.11,1.5/max(1,c.hits.length-1-trail))
  let step=0
  for(const [i,h] of c.hits.entries()){
    const prev=c.hits[i-1]
    if(i>trail){
      const again=i===trail+1||h.target===prev.target||h.hit!==prev.hit
      c.hits[i]={...h,at:prev.at+(again?lag:0),angle:prev.angle,step:prev.step}
      continue
    }
    // 点绯 and 日蚀 heal on the same impact, with no second swing.
    if(i&&!(h.type==='heal'&&(c.style==='lotus'||c.style==='twilight'))&&(!h.hit||h.hit!==prev.hit||h.target===prev.target))step++
    const arc=c.arcs[step%c.arcs.length]
    let at=impact+step*pace
    if(form===5&&step===2)at+=.121
    if(move==='swallow'&&step>=2)at+=.121
    if((move==='flurry'||move==='cross')&&step>=2)at+=.058
    c.hits[i]={...h,at,angle:Math.atan2(arc[1],arc[0]),step}
  }
  // The hand finishes on the outgoing side, ready for the next opposing stroke.
  if(form===4)c.ready={x:.17,y:.069,thrust:true}
  if(family==='katana'&&form!==4&&form!==5){
    const [x,y]=c.arcs[step%c.arcs.length]
    c.ready={x:x*.64,y:y*.62}
  }
  c.impact=impact
  c.last=c.hits.at(-1)?.at||impact
  c.span=c.last+(form===4?.438:form===5?.638:id==='katana_leap'?.591:recover)
}

// The wrist leads the edge. Between two hits the outgoing motion becomes the next wind-up.
export function arcAt(c,time){
  const {hits,arcs,impact,last,span}=c
  if(c.form===4){
    const reach=fade(time,impact-.151,impact)*(1-fade(time,impact+.084,span-.056))
    return {x:0,y:0,reach,weight:fade(time,0,.17)*(1-fade(time,impact+.18,span))}
  }
  // Stay wound up until the last few frames. A heavy edge takes longer to
  // stop than it took the legs to drive it through the mark.
  const swing=c.heavy?.152:c.family==='daggers'?.093:c.move==='draw'?.081:.114
  let left=hits[0],right
  for(const h of hits){
    if(h.at>time){right=h;break}
    left=h
  }
  const [a,b]=arcs[left.step%arcs.length]
  let x,y,reach,slope=b
  if(time<=impact||!right){
    const u=clamp((time-left.at)/(swing*(time>last?1.18:1)),-1,1)
    const angle=u*(1.23-.23*u*u)*PI*.5
    x=a*sin(angle);y=b*sin(angle);reach=cos(angle)**2
  }else{
    const u=(time-left.at)/(right.at-left.at),mix=fade(u,.13,.87)
    const [d,e]=arcs[right.step%arcs.length]
    // Recover on a loop for two cuts in the same direction. Alternating
    // cuts reuse the previous extension as their backswing.
    const loop=clamp(a*d+b*e)*sin(PI*u)**2
    const arc=sin(PI*u)**.87
    x=lerp(a,-d,mix)*arc-b*loop*.84
    y=lerp(b,-e,mix)*arc+a*loop*.79
    reach=(1-arc*arc)**1.21
    slope=lerp(b,e,mix)
  }
  const weight=fade(time,0,impact-swing)*(1-fade(time,last+swing,span))
  if(c.pierce){x=0;y=0;slope=0}
  if(c.move==='draw'&&time<impact){
    x*=.62;y*=.67
  }
  return {x,y,reach,weight,slope}
}

// A ranged release precedes its impact. Dagger strokes alternate wrists even on a fifth hit.
export function gesture(c,t){
  const {impact,last,span,move}=c
  const peak=impact-(c.travel||0)
  let pull=0,flight=0,recoil=0,beat=-1,offBeat=-1,step=0
  // A staged bow keeps its own list: every beat may choose its draw, its flight and its arrows.
  const quiver=c.stage?.quiver,shots=quiver?.flatMap((m,index)=>{
    const release=t-m.at+m.travel,o=m.b.arrow
    pull=max(pull,m.b.s?fade(release,-m.draw,-(m.full??.037))*(1-fade(release,0,.079)):0)
    recoil=max(recoil,m.b.s?fade(release,0,.069)*(1-fade(release,.083,.261)):0)
    return release<-(m.b.s?m.draw:o?.hang||0)||release>m.travel+max(.13,o?.stay||0,o?.line||0)?[]:[{m,release,index}]
  })
  for(const [i,h] of c.hits.entries()){
    const offset=t-h.at
    if(c.ranged&&!quiver){
      const release=offset+c.travel
      pull=max(pull,fade(release,h.step?-.142:-(c.stage?min(peak,c.stage.draw):peak),-.037)*(1-fade(release,0,.079)))
      recoil=max(recoil,fade(release,0,.069)*(1-fade(release,.083,.261)))
      if(release>=0&&offset<=0)flight=clamp(release/c.travel)
    }
    if(h.step%2&&Math.abs(offset)<Math.abs(offBeat))offBeat=offset
    if(h.step%2===0&&Math.abs(offset)<Math.abs(beat))beat=offset
    if(Math.abs(offset)<Math.abs(t-c.hits[step].at))step=i
  }
  return {family:c.family,shots,move,peak,step:c.hits[step].step,offset:t-c.hits[step].at,pull,flight,beat,offBeat,
    ultimate:c.ultimate,all:c.all,enhanced:c.enhanced,marks:c.marks,single:last===impact,
    weight:fade(t,0,min(peak*.87,.245))*(1-fade(t,last+.102,span)),
    recoil,wind:fade(t,0,impact*.56)*(1-fade(t,impact*.56,impact)),
    raised:/^(star|rain|eclipse|volley)$/.test(move),aim:0}
}

// Relative to the planted feet. Moving back to the far mark belongs to chain expiry.
const flight=t=>4*t*(1-t)
export function footwork(c,t,g){
  const {impact,last,form,span,id,move}=c
  if(form===5){
    const pivot=fade(t,.047,closing.turn)
    return {pivot,forward:fade(t,.023,.24),lift:.043*sin(PI*pivot),wind:.466*sin(PI*pivot),
      side:.174*sin(PI*pivot),snap:fade(t,closing.click-.062,closing.click)*(1-fade(t,closing.click,closing.wide))}
  }
  const swift=c.family==='daggers',lash=c.family==='whip'
  const dash=move==='draw'||c.pierce
  const start=dash?impact*.577:c.dive?.073:c.heavy?.29*impact:impact*.32
  const launch=clamp((t-start)/(impact-start)),step=flight(launch)
  const wind=fade(t,0,dash?start:impact*.486)*(1-fade(t,impact*(dash?.679:.553),impact-.017))
  const slide=fade(t,.014,impact)*(1-fade(t,last+.042,span))
  const brace=fade(t,impact-.139,impact-.015)*(1-fade(t,last+.074,span))
  const offset=g?.offset||0
  const strike=fade(offset,-.093,-.012)*(1-fade(offset,.016,.119))
  let vault=0,turn=0,side=0
  if(c.dive)vault=flight(clamp((t-.076)/(impact-.076)))
  else if(c.vault)vault=flight(clamp((t-impact+(c.ranged?.44:.139))/(c.ranged?.582:.467)))
  if(c.spin)turn=(move==='wheel'?1:-1)*tau*fade(t,impact*.079,impact-.027)
  if(move==='swallow'){
    const second=c.hits.find(h=>h.step===1),third=c.hits.find(h=>h.step===2)
    if(third){
      vault=flight(clamp((t-second.at+.081)/(third.at-second.at+.081)))
      turn=tau*fade(t,second.at+.007,third.at-.018)
      side=slide*(.38-.83*fade(t,second.at-.053,third.at+.036))
    }
  }
  const settleAt=c.dive?impact:c.vault?impact+(c.ranged?.142:.328):last
  const sink=fade(t,settleAt-.071,settleAt+.068)*(1-fade(t,settleAt+(c.heavy?.225:.104),span))
  if(id==='katana_combo'){
    turn=-tau*(c.air?2:1)*fade(t,.037,last+.14)
    side=.24*slide*sin(turn)
  }
  if(form===3)vault=.73*flight(clamp((t-impact+.112)/.331))
  if(move==='slip')side=.671*slide
  if(swift){
    // Change the lead leg at the crossing of the two blades.
    side+=.391*slide*(g.step%2?-1:1)*cos(PI*clamp(offset/.174,-.5,.5))
  }else if(c.spin)side+=.391*step
  else if(lash)side+=.39*wind-.203*brace
  else if(form===2||form===3)side+=(form===2?.31:-.28)*step
  // A dive ends with the weapon pointed at the mark. A vault carries
  // through contact and lands on the other side of the beat.
  const flip=c.dive&&swift?tau*fade(t,.084,impact-.072):0
  if(c.dive&&c.family==='katana')turn=-tau*fade(t,.023,impact-.059)
  const bank=vault*(move==='swallow'?-.871:c.family==='spear'?.598:swift?.412:c.heavy?-.174:-.341)
  const lift=vault*(c.dive?(swift?1.31:c.family==='hammer'?.88:1.147):move==='swallow'?.817:c.vault?.894:.593)
  const travel=c.ranged?0:c.heavy?.38:c.near?.53:1
  const airborne=c.pierce||c.heavy||c.ranged?0:step*travel
  return {wind,forward:fade(launch,0,.973),air:max(airborne,vault),step:step*travel,brace,strike,
    sink,side,turn,flip,bank,vault,lift:lift+(c.vault||c.dive?0:(swift?.166:dash?.041:.116)*airborne),
    slip:move==='slip'?.496*fade(t,impact,impact+.128)*(1-fade(t,impact+.172,span)):0}
}
