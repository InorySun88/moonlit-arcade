import {PI,clamp,fade,lerp,max,sin,cos} from './geometry.js'

// End of each swing in the character's forward view, relative to its contact point.
const down=[-1.05,-.87],level=[1.14,.102],back=[-1,.99],rise=[-.23,1.26]
const plunge=[-.47,-1.2],draw=[1.09,.56],skim=[-1,.084],flash=[.94,-.83]
const basic=[
  ['壹式 · 突进斜斩',down,.315],['贰式 · 顺势横斩',level,.238],
  ['叁式 · 逆斜上斩',back,.317],['肆式 · 疾风突刺',[1,0],.425],
  ['伍式 · 收刃三叠',null,.934]
]
export const formName=n=>basic[n%basic.length][0]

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
  let impact=.35,pace=.235
  if(form){
    const [label,arc,at]=basic[form-1]
    c.label=label;impact=at
    c.arcs=arc?[arc]:[down,level,back]
    if(form===5){
      pace=.179
      const h=c.hits[0]
      if(c.hits.length===1&&h.type==='damage'&&Number.isInteger(h.hp))c.hits=delayedCuts(h)
    }
  }else if(id==='katana_combo'){
    c.label=c.triple?'三连 · 回潮':'二连 · 逐浪'
    c.arcs=c.triple?[down,[.93,.25],rise]:[down,[1.07,.282]]
    impact=c.triple?.281:.302;pace=c.triple?.241:.285
  }else{
    c.arcs=styles[id]||[down,level,back]
    if(id==='katana_leap')impact=.453
    if(id==='katana_swallow'){impact=.281;pace=.241}
    if(id==='katana_thunder')impact=.245
    if(id==='katana_retreat')impact=.294
    if(id==='katana_isshin')impact=.473
  }
  let step=0
  for(const [i,h] of c.hits.entries()){
    const prev=c.hits[i-1]
    if(i&&(!h.hit||h.hit!==prev.hit||h.target===prev.target))step++
    const arc=c.arcs[step%c.arcs.length]
    c.hits[i]={...h,at:impact+step*pace,angle:Math.atan2(arc[1],arc[0]),step}
  }
  // The hand finishes on the outgoing side, ready for the next opposing stroke.
  if(form!==4&&form!==5){
    const [x,y]=c.arcs[step%c.arcs.length]
    c.ready={x:x*.64,y:y*.62}
  }
  c.impact=impact
  c.last=c.hits.at(-1)?.at||impact
  c.span=c.last+(form===4?.438:form===5?.569:id==='katana_leap'?.591:.365)
}

// The wrist leads the edge. Between two hits the outgoing motion becomes the next wind-up.
export function arcAt(c,time){
  const {hits,arcs,impact,last,span}=c
  if(c.form===4){
    const reach=fade(time,impact-.151,impact)*(1-fade(time,impact+.084,span-.056))
    return {x:0,y:0,reach,weight:fade(time,0,.17)*(1-fade(time,impact+.18,span))}
  }
  const swing=c.form===2?.114:.136
  let left=hits[0],right
  for(const h of hits){
    if(h.at>time){right=h;break}
    left=h
  }
  const [a,b]=arcs[left.step%arcs.length]
  let x,y,reach
  if(time<=impact||!right){
    const angle=clamp((time-left.at)/swing,-1,1)*PI*.5
    x=a*sin(angle);y=b*sin(angle);reach=cos(angle)**2
  }else{
    const u=(time-left.at)/(right.at-left.at),mix=fade(u,0,1)
    const [d,e]=arcs[right.step%arcs.length]
    x=lerp(a,-d,mix)*sin(PI*u)
    y=lerp(b,-e,mix)*sin(PI*u)
    reach=cos(PI*u)**2
  }
  const weight=fade(time,0,impact-swing)*(1-fade(time,last+swing,span))
  return {x,y,reach,weight,slope:b}
}

// Charge, plant and settle. Travel back to the starting position belongs to the chain.
const flight=t=>4*t*(1-t)
export function footwork(c,t){
  const {impact,last,form,span,id}=c
  if(form===5)return {pivot:fade(t,.012,.367)*(1-fade(t,last+.194,span)),forward:fade(t,0,.366),lift:0}
  const thrust=form===4,rise=/leap|thunder|lotus_blaze|lotus_crown|mirror_twin/.test(id)
  const start=thrust?impact-.164:impact*.19
  const launch=clamp((t-start)/(impact-start))
  const step=flight(launch)
  const wind=fade(t,0,thrust?.217:impact*.43)*(1-fade(t,thrust?start:impact*.47,impact))
  const vault=rise?flight(clamp((t-impact+.121)/.456)):0
  const sinkAt=last+(rise?.306:.023)
  const sink=fade(t,sinkAt-.075,sinkAt+.072)*(1-fade(t,sinkAt+.076,span))
  return {wind,forward:fade(launch,0,1),air:thrust?0:max(step,vault),step,sink,
    lift:thrust?0:rise?.512*vault+.034*step:(c.near?.023:.094)*step}
}
