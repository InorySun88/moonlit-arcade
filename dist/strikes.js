import {PI,clamp,fade,lerp,max,sin,cos} from './geometry.js'

// End of each swing in the character's forward view, relative to its contact point.
const down=[-1,-.79],level=[1,.066],back=[-.93,.87],rise=[-.23,1.26]
const plunge=[-.47,-1.2],draw=[1.09,.56],skim=[-1,.084],flash=[.94,-.83]
const basic=[
  ['壹式 · 突进斜斩',down,.345],['贰式 · 顺势横斩',level,.309],
  ['叁式 · 逆斜上斩',back,.369],['肆式 · 蓄势穿身',[-.82,-1.15],.638],
  ['伍式 · 收刃三叠',null,1.012]
]
export const countForms=events=>events?.filter(e=>e.type==='card-start'&&e.id==='katana_basic').length||0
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

// Only split the visible debit. Never reroll damage or feed extra hits to the game.
function delayedCuts(h){
  const part=(n,i)=>Math.floor(n*(i+1)/3)-Math.floor(n*i/3)
  return [0,1,2].map(i=>({...h,hp:part(h.hp,i),shield:part(h.shield||0,i),
    critical:h.critical&&i===2,quiet:i<2,hit:i+1}))
}

export function score(c){
  const {id,form}=c
  let impact=.35,pace=.235
  if(form){
    const [label,arc,at]=basic[form-1]
    c.label=label;impact=at
    c.arcs=arc?[arc]:[down,level,back]
    if(form===5){
      pace=.206
      const h=c.hits[0]
      if(c.hits.length===1&&h.type==='damage'&&Number.isInteger(h.hp))c.hits=delayedCuts(h)
    }
  }else if(id==='katana_combo'){
    c.label=c.free?'三连 · 回潮':'二连 · 逐浪'
    c.arcs=c.free?[down,[.93,.25],rise]:[down,[1.07,.282]]
    impact=c.free?.31:.346;pace=c.free?.284:.345
  }else{
    c.arcs=styles[id]||[down,level,back]
    if(id==='katana_leap')impact=.453
    if(id==='katana_swallow'){impact=.326;pace=.307}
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
  c.impact=impact
  c.last=c.hits.at(-1)?.at||impact
  c.span=c.last+(form===4?1.135:form===5?.807:id==='katana_leap'?.713:.578)
}

// The wrist leads the edge. Between two hits the outgoing motion becomes the next wind-up.
export function arcAt(c,time){
  const {hits,arcs,impact,last,span}=c
  const swing=c.form===4?.172:.139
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
  const weight=fade(time,0,c.form===4?.197:impact-swing)*(1-fade(time,last+.172,span-.034))
  return {x,y,reach,weight}
}

// Airborne translation is fast. The lead foot plants before the cut and the hips settle after it.
const flight=t=>4*t*(1-t)
export function footwork(c,t){
  const {impact,last,form,span,id}=c
  const pass=form===4,finish=form===5
  const rise=/leap|thunder|lotus_blaze|lotus_crown|mirror_twin/.test(id)
  const start=pass?.325:impact*.18
  const launch=clamp((t-start)/((pass?.845:impact)-start))
  const returnAt=pass?1.086:last+(rise?.265:.161)
  const retreat=clamp((t-returnAt)/(span-.129-returnAt))
  const step=flight(launch),spring=flight(retreat)
  const forward=fade(launch,0,1)*(1-fade(retreat,0,1))
  const wind=fade(t,0,pass?.174:impact*.38)*(1-fade(t,start+.021,impact-.025))
  const settle=fade(t,last+.041,last+.163)*(1-fade(t,returnAt,span))
  const land=fade(t,span-.197,span-.126)*(1-fade(t,span-.126,span))
  const pivot=finish?fade(t,.019,.401)*(1-fade(t,last+.367,span-.027)):0
  const vault=rise?flight(clamp((t-impact+.121)/.456)):0
  const height=pass?.805*step:rise?.526*vault+.05*step:.122*step
  const air=finish?0:max(step,vault,spring)
  return {wind:finish?0:wind,forward:finish?0:forward,pivot,air,
    lift:finish?0:height+spring*(pass?.366:.126),
    spring:finish?0:spring,step:finish?0:step,
    sink:finish?0:max(land*.68,pass?settle:rise?fade(t,last+.197,last+.326)*(1-fade(t,last+.326,span)):settle*.56)}
}
