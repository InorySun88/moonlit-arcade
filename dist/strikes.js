import {PI,clamp,fade,lerp,max} from './geometry.js'

// End of each swing in the character's forward view, relative to its contact point.
const down=[-1,-.79],level=[1,.066],back=[-.93,.87],rise=[-.23,1.26]
const plunge=[.24,-1.14],draw=[1.09,.56],skim=[-1,.084],flash=[.94,-.83]
const basic=[
  ['壹式 · 突进斜斩',down,.374],['贰式 · 顺势横斩',level,.298],
  ['叁式 · 逆斜上斩',back,.332],['肆式 · 蓄势穿身',plunge,.611],
  ['伍式 · 收刃三叠',null,.874]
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
    c.arcs=c.free?[down,flash,rise]:[down,level]
    impact=c.free?.302:.353;pace=c.free?.239:.302
  }else{
    c.arcs=styles[id]||[down,level,back]
    if(id==='katana_leap')impact=.453
    if(id==='katana_swallow'){impact=.317;pace=.259}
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
  c.span=c.last+(form===4?.817:form===5?.754:id==='katana_leap'?.624:.441)
}

// Link one follow-through to the next wind-up, crossing the target on the damage frame.
export function arcAt(c,time){
  const {hits,impact,last,span}=c
  const half=c.id==='katana_combo'&&c.free?.091:.111
  let x=0,y=0,reach=0,prev
  for(const h of hits){
    if(prev&&prev.step===h.step)continue
    const [a,b]=c.arcs[h.step%c.arcs.length]
    const t=clamp((time-h.at)/half,-1,1),p=Math.sin(t*PI*.5)
    const mix=prev?fade(time,prev.at+half,h.at-half):1
    x=lerp(x,a*p,mix);y=lerp(y,b*p,mix)
    reach=max(reach,1-p*p)
    if(time<h.at+half)break
    prev=h
  }
  const weight=fade(time,0,impact-half)*(1-fade(time,last+.157,span))
  return {x,y,reach,weight}
}
