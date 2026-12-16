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

// Each row follows the nine cards in its school's original order.
const sequences={
  twilight:'cross flurry wheel hook guard cross spin plunge vault',
  swarm:'flurry cross guard spring wheel spin vault flurry dive',
  sleight:'hook cross slip guard ward flurry wheel dive spin',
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
  katana_combo:'flurry',katana_leap:'rise',katana_thunder:'draw',katana_swallow:'swallow',
  katana_retreat:'slip',katana_isshin:'draw',katana_sheathe_isshin:'draw',
  katana_lotus_spark:'cleave',katana_lotus_rain:'spin',katana_lotus_graft:'hook',
  katana_lotus_veil:'ward',katana_lotus_dew:'bloom',katana_lotus_link:'slip',katana_lotus_pluck:'draw',katana_lotus_blaze:'vault',katana_lotus_crown:'plunge',
  katana_mirror_glint:'draw',katana_mirror_ripple:'wheel',katana_mirror_ward:'guard',katana_mirror_turn:'wheel',katana_mirror_twin:'spring',
  katana_mirror_bell:'cross',katana_mirror_shard:'flurry',katana_mirror_moon:'rise',katana_mirror_dawn:'spin'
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
  katana_leap:[rise],katana_thunder:[level],katana_swallow:[down,draw,plunge,skim],
  katana_retreat:[flash],katana_isshin:[draw],katana_sheathe_isshin:[draw],
  katana_lotus_spark:[down],katana_lotus_rain:[level],katana_lotus_graft:[back],
  katana_lotus_link:[flash],katana_lotus_pluck:[skim,draw],katana_lotus_blaze:[rise],
  katana_lotus_crown:[plunge],katana_mirror_glint:[draw],katana_mirror_ripple:[skim],
  katana_mirror_twin:[back],katana_mirror_bell:[level,flash],katana_mirror_shard:[flash,down],
  katana_mirror_moon:[rise],katana_mirror_dawn:[draw,down,level,plunge]
}

// Spread the fixed damage and running combo over three frames. Never reroll damage.
function delayedCuts(h){
  const part=(n,i)=>Math.floor(n*(i+1)/3)-Math.floor(n*i/3)
  return [0,1,2].map(i=>({...h,hp:part(h.hp,i),shield:part(h.shield||0,i),
    critical:h.critical&&i===2,quiet:i<2,hit:i+1,combo:h.combo==null?undefined:h.combo-2+i}))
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
    if(form===5){
      pace=.134
      const h=c.hits[0]
      if(c.hits.length===1&&h.type==='damage'&&Number.isInteger(h.hp))c.hits=delayedCuts(h)
    }
  }else if(id==='katana_combo'){
    c.label=c.triple?'三连 · 回潮':'二连 · 逐浪'
    c.arcs=c.triple?[down,[.93,.25],rise]:[down,[1.07,.282]]
    impact=c.triple?.281:.302;pace=c.triple?.241:.285
  }else{
    c.arcs=styles[id]||arms[move]||[down,level,back]
    if(id==='katana_leap')impact=.453
    if(id==='katana_swallow'){impact=.259;pace=.225;recover=.413}
    if(id==='katana_thunder')impact=.245
    if(id==='katana_retreat')impact=.294
    if(id==='katana_isshin')impact=.473
  }
  if(c.channel)pace=min(pace,2.7/max(1,(c.hits.at(-1)?.hit||1)-1))
  let step=0
  for(const [i,h] of c.hits.entries()){
    const prev=c.hits[i-1]
    if(i&&(!h.hit||h.hit!==prev.hit||h.target===prev.target))step++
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
  for(const [i,h] of c.hits.entries()){
    const offset=t-h.at
    if(c.ranged){
      const release=offset+c.travel
      pull=max(pull,fade(release,h.step?-.142:-peak,-.037)*(1-fade(release,0,.079)))
      recoil=max(recoil,fade(release,0,.069)*(1-fade(release,.083,.261)))
      if(release>=0&&offset<=0)flight=clamp(release/c.travel)
    }
    if(h.step%2&&Math.abs(offset)<Math.abs(offBeat))offBeat=offset
    if(h.step%2===0&&Math.abs(offset)<Math.abs(beat))beat=offset
    if(Math.abs(offset)<Math.abs(t-c.hits[step].at))step=i
  }
  return {family:c.family,move,peak,step:c.hits[step].step,offset:t-c.hits[step].at,pull,flight,beat,offBeat,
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
    side=.37*slide*(1-2*fade(t,impact-.027,impact+.169))
    if(c.triple)vault=.72*flight(clamp((t-last+.192)/.336))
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
