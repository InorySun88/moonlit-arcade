// A one-card bridge lets alternating schools build two separate chains.
// A repeated move starts over. Transfers preserve the most recent skills.
export const emblems={
  oboro:    ['踏月',0x65dcff,'浮空至少1/2招',n=>({air:n})],
  lotus:    ['并蒂',0xff486c,'结算后再附1/2枚莲印',n=>({bloom:n})],
  mirror:   ['返照',0xba94ff,'追加上击基础威力20/35%，上限80/140%。非攻击转盾',(n,b,m)=>{
    const echo=Math.min(n===2?140:80,Math.round(b.lastBase*(n===2?.35:.2)))
    return m.power?{power:echo}:{ward:echo}
  }],
  twilight: ['双蚀',0xffcb4f,'日相下击蓄力25/45%，月相加盾50/90%',(n,b,m)=>(m.phase||(m.flip?-(b.phase||-1):b.phase))>0?{focus:n===2?45:25}:{ward:n===2?90:50}],
  swarm:    ['蝶群',0xff60ac,'攻击追加1/2击。终结或辅助改为下击蓄力25/50%',(n,b,m)=>m.power&&!m.finish?{hits:n}:{focus:25*n}],
  sleight:  ['换幕',0x88a2ff,'无视手牌位置，极意再抽1张',n=>({trigger:true,draw:n-1})],
  oath:     ['誓垒',0xffbc51,'结算加盾45/90%，防反计入新盾',n=>({ward:45*n})],
  zenith:   ['坠星',0x69dcff,'空袭每击+24/48%，否则挑空1/2招',(n,b,m)=>b.air&&m.power?{power:n*24}:{air:n}],
  lastlight:['余晖',0xff6157,'热量≥50%回血3/6%，低热加盾40/80%',(n,b)=>b.heat>=50?{heal:n*3}:{ward:n*40}],
  forge:    ['熔穿',0xff8043,'施加20/40%破绽',n=>({expose:20*n})],
  bells:    ['和鸣',0xffdc75,'每第3攻必暴，极意每攻必暴。其余下击蓄力20%',(n,b,m)=>m.power&&(n===2||(b.strikes+1)%3===0)?{crit:true}:{focus:20}],
  geode:    ['晶簇',0x47edb1,'结算后返1/2颗晶石',n=>({gems:n})],
  gale:     ['横风',0x68f4c5,'攻击扫全体，极意再挑空1招。辅助挑空1/2招',(n,b,m)=>({sweep:!!m.power,air:m.power?n-1:n})],
  relay:    ['移形',0xff6191,'重置换武首攻，极意检索换武牌',n=>({entry:true,seek:n===2})],
  banner:   ['合旗',0xffcb5c,'蓝旗或无旗蓄力20/40%，金旗加盾45/90%',(n,b,m)=>(m.flag||(b.flags&&b.flag))==='gold'?{ward:n*45}:{focus:n*20}],
  stars:    ['追光',0xb197ff,'星光提前1/2攻，无星时从2开始',n=>({stars:n})],
  falcon:   ['鹰眼',0x80dfff,'锁定目标，已锁定则攻击必暴。极意附25%破绽',(n,b,m,e)=>({track:true,crit:!!m.power&&b.hunt===e.instanceId,expose:n===2?25:0})],
  focus:    ['澄心',0x57efb2,'恢复10/20点连段补正',n=>({restore:n*10})],
  briar:    ['荆冠',0xff5077,'结算后再附1/2层荆棘',n=>({thorn:n})],
  coil:     ['回潮',0x64caff,'取回上张回环牌，极意再恢复10点补正',n=>({returnCard:true,restore:n===2?10:0})],
  storm:    ['雷极',0xcc8aff,'升温量变化时攻击增伤18/36%，否则蓄力20/40%',(n,b,m)=>m.power&&m.heat!==b.lastHeat?{amp:18*n}:{focus:20*n}],
  clock:    ['逆刻',0xffb851,'结算后再存1/2枚时砂',n=>({sand:n})],
  elixir:   ['续炼',0xff6189,'调和后保留新颜色，极意加盾60%',n=>({tint:true,ward:n===2?60:0})],
  prism:    ['折射',0x70f0e9,'满足招式强化条件，武器计数临时+1/2',n=>({trigger:true,spectrum:n})]
}
export function resonance(b,d){
  const k=d.move?.school,emblem=emblems[k]
  if(!emblem)return
  const prev=b.cadence?.findLast(c=>c.k===k)
  if(!prev||prev.name===(d.origin||d.id))return
  const n=prev.n?2:1
  const [name,,,effect]=emblem
  return {k,n,name,prior:prev.uid,...effect(n,b,d.move,b.enemies[b.enemyIndex])}
}
export function accent(d,bond){
  const s=emblems[d.move?.school]
  if(!s)return ''
  return (bond?(bond.n===2?'极意':'连携')+' · ':'')+s[0]+'　'+s[2]
}
export function benefit(r){
  if(!r)return ''
  return [r.hits&&'追加'+r.hits+'击',r.power&&'每击+'+r.power+'%',r.amp&&'增伤'+r.amp+'%',r.crit&&'必暴',r.sweep&&'扫全体',
    r.ward&&'加盾'+r.ward+'%',r.heal&&'回血'+r.heal+'%',r.air&&'浮空'+r.air+'招',r.bloom&&'莲印+'+r.bloom,r.gems&&'晶石+'+r.gems,
    r.thorn&&'荆棘+'+r.thorn,r.focus&&'蓄力'+r.focus+'%',r.expose&&'破绽'+r.expose+'%',r.stars&&'星光−'+r.stars,r.sand&&'时砂+'+r.sand,
    r.track&&'锁定',r.draw&&'抽'+r.draw,r.restore&&'补正+'+r.restore,r.entry&&'重置首攻',r.seek&&'检索换武',r.returnCard&&'回手',
    r.spectrum&&'武器数+'+r.spectrum,r.tint&&'留色',r.trigger&&'强制强化'].filter(Boolean).join(' · ')
}
