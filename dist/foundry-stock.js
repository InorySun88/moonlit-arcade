// Floor stores stand between four lanes, in front of the wall machinery.
// Reuse the castle batches for the brasswork and lathe only the new profiles.
import * as T from './vendor/three.js'
import {PI,tau,sin,cos,V,grid,tube} from './geometry.js'

const q=PI/2,sides=[-1,1],gold=0xffca76,oak=0x743825,light=0xba7143
const iron=0x302c3c,slate=0x8495a8,steel=0xd7d5d2,red=0x913326,verdigris=0x3a827e
const coal=new T.Color(3.9,.45,.039),honey=new T.Color(5,2.41,.32)

export function buildStock({kit:k,m,cube,drum,cap,disc,flame,lanterns}){
  const metal=m.bronze
  const lathe=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),14)
  const pot=lathe([[0,0],[.59,0],[.79,.07],[1,.67],[.96,.81],[.53,.93],[.49,1],[.33,1],[.37,.94],[.77,.79],[.66,.4],[0,.4]])
  const crucible=lathe([[0,0],[.56,0],[.59,.14],[.83,.32],[1,.83],[1,1],[.87,1],[.81,.67],[.51,.19],[0,.19]])
  const roll=new T.TorusGeometry(1,.092,5,20)
  const pipe=tube([[0,0,0],[0,1.78,0],[0,2.76,.11],[0,3,.76],[0,2.93,1.28],[0,2.36,1.45]],.228,8,19)
  const hip=new T.ConeGeometry(1,1,4)
  const flag=grid(13,4,(u,v)=>[u*2.98,v*1.17+sin(u*5)*.11-.49*u,sin(u*7+v)*.3*u])
  const rock=new T.DodecahedronGeometry(1)
  return (stamp,entry,room,cloth,copper,glow)=>{
    const {x,z,angle,rx:w,rz:d,workshop:kind}=entry
    const phase=room.id*.33+x*.71+z*.13
    const wet=room.h< -50||room.id===58
    const p=(g,mat,u,y,v,a,b,c,color,ry=0,ax=0,az=0,range=Math.max(a,b,c)<.56?25:53)=>
      stamp(g,mat,u,y,v,a,b,c,color,ry,ax,az,range)
    const bar=(u,y,v,a,b,c,t=iron,az=0,ry=0)=>p(cube,metal,u,y,v,a,b,c,t,ry,0,az)
    const rod=(u,y,v,r,h,t=copper)=>p(drum,metal,u,y,v,r,h,r,t)
    const band=(u,y,v,r,t=gold)=>p(roll,metal,u,y,v,r,r,1,t,0,q)
    const glass=(u,y,v,r,h,t=glow)=>p(k.garnet,m.glow,u,y,v,r,h,r,t)
    const lamp=(u,y,v)=>lanterns.push(V(x+u*cos(angle)+v*sin(angle),room.h+y,z+v*cos(angle)-u*sin(angle)))
    function footing(h=.32){
      p(k.plinth,m.edge,0,0,0,w,h,d,slate)
      bar(0,h-.03,0,w*1.91,.09,d*1.92,copper)
    }
    function skid(){
      for(const s of sides){
        bar(w*.72*s,.11,0,.31,.22,d*1.99,oak)
        bar(w*.72*s,.162,d-.13,.36,.24,.27,gold)
      }
      for(let i=-2;i<=2;i++)bar(0,.297,i*d*.393,w*2,.17,d*.366,i%2?light:oak)
    }
    function flameAt(u,y,v,r){
      p(flame,m.flame,u,y+r*.76,v,r*.39,r,r*.4,honey)
    }
    function wax(u,y,v,h){
      rod(u,y+h/2,v,.096,h,0xffe8b2)
      rod(u,y+.04,v,.148,.08,gold)
      flameAt(u,y+h,v,.18)
    }
    function rimmed(u,y,v,r,h,t){
      rod(u,y+h/2,v,r,h,t)
      for(const a of [.09,h-.09])rod(u,y+a,v,r+.043,.106,gold)
    }
    function arch(h){
      for(const s of sides){
        const a=s*(w-.36)
        p(k.clusteredPier,m.edge,a,.31,-.13,.26,h-.24,.26,iron)
        for(const y of [.32,h-.27])p(k.abacus,metal,a,y,-.13,.35,.24,.34,copper)
        bar(a*.8,h-.45,-.13,.15,1.16,.21,gold,-s*.72)
      }
      bar(0,h,-.13,w*2,.24,.58,oak)
      bar(0,h+.127,-.13,w*2,.073,.59,gold)
    }
    switch(kind){
      case '木匣垛':
      case '铅料橇':
      case '辊料垛': {
        skid()
        if(kind==='木匣垛'){
          for(const [a,b,c,r] of [[-.94,1.18,-.89,0],[.94,1.18,-.89,0],[0,2.78,-.79,.075],[-.86,1.18,.88,.05]]){
            p(cube,m.plain,a,b,c,1.75,1.6,1.61,oak,r)
            for(const s of sides)bar(a,b+s*.62,c,1.81,.135,1.67,copper,0,r)
            bar(a,b,c+.84,2,.15,.095,light,.65)
            bar(a,b,c+.86,.31,.41,.07,gold)
          }
        }else if(kind==='铅料橇'){
          for(let i=0;i<3;i++)for(let j=i-3;j<=3-i;j+=2)
            p(k.plinth,metal,j*.44,.38+i*.54,0,.431,.54,1.66,(j+i)%3?steel:copper)
          for(const s of sides){
            bar(0,2.02,s*1.04,1.97,.09,.17,iron)
            for(const t of sides)bar(1.36*t,1.24,1.04*s,.1,1.79,.17,iron,t*.53)
          }
        }else{
          for(let i=0;i<3;i++)for(let j=i-3;j<=3-i;j+=2){
            const y=.789+i*.696,v=j*.409
            p(drum,metal,0,y,v,.4,4.23,.4,i===1?steel:copper,0,0,q)
            for(const s of sides)p(drum,m.plain,s*2.119,y,v,.301,.036,.301,iron,0,0,q)
          }
          for(const s of sides)bar(0,.58,s*1.64,3.08,.45,.18,oak)
        }
        break
      }
      case '锻打砧': {
        skid()
        rimmed(-.49,.38,0,.98,1,oak)
        bar(-.49,1.46,0,1.91,.21,1.38)
        bar(-.49,1.82,0,.91,.69,.88)
        bar(-.49,2.21,0,1.82,.32,1.03,steel)
        p(cap,metal,-1.49,2.18,0,.246,.85,.26,steel,0,0,q)
        bar(-.17,2.52,.21,1.48,.11,.12,light,-.133)
        bar(-.75,2.6,.21,.37,.47,.92,iron,-.133)
        for(const s of sides){
          bar(1.36,1.42,.63*s,.159,2.11,.17,light,.16*s)
          bar(1.35-.157*s,2.41,.63*s,.7,.42,.6,copper,.16*s)
        }
        rimmed(1.39,.38,0,.36,1.08,iron)
        break
      }
      case '绘样桌': {
        for(const s of sides)for(const a of sides){
          bar(s*1.79,.78,a, .21,1.56,.24,oak)
          bar(s*1.79,.26,a,.24,.14,.27,copper)
        }
        for(const s of sides)bar(0,.44,s,3.66,.16,.18,light)
        bar(0,1.57,0,w*2,.19,d*2,light)
        bar(0,1.602,1.339,w*2,.045,.04,gold)
        p(cube,m.plain,-.34,1.69,.12,2.4,.037,1.72,0xffe1a1,-.12)
        p(roll,m.plain,-.42,1.72,.19,.64,.64,.068,iron,0,q)
        for(let j=0;j<4;j++)bar(-.45,1.721,.2,.02,.011,1.37,iron,0,j*PI/4)
        for(const a of [-1.53,.85])p(drum,m.plain,a,1.79,.12,.11,1.88,.11,0xecbb88,-.12,q)
        for(let j=0;j<3;j++)bar(1.51,1.75+j*.18,.53,.71,.159,1.04,j===1?cloth:oak,0,j*.16)
        wax(1.39,1.67,-.75,.92)
        lamp(1.39,2.72,-.75)
        break
      }
      case '钟坯座':
      case '釉瓮组':
      case '拌料缸':
      case '熔铜鼎': {
        footing()
        if(kind==='釉瓮组'){
          for(const i of [-1,0,1]){
            const r=i?.604:.818,h=i?1.78+.4*cos(phase+i):2.76
            p(pot,metal,i*1.432,.34,.18,r,h,r,i===0?copper:i<0?cloth:light)
            band(i*1.432,.34+h,.18,.438*r)
            for(const s of sides)p(roll,metal,i*1.432+.83*r*s,.34+h*.72,.18,.27,.39,.84,gold)
          }
        }else if(kind==='钟坯座'){
          rimmed(0,.35,0,1.49,.25,iron)
          p(crucible,m.edge,0,2.86,0,1.42,2.32,1.42,0xe7ac7a,0,PI)
          for(const y of [.67,1.03])band(0,y,0,1.42,oak)
          p(roll,metal,0,2.91,0,.356,.42,1.36,light)
          for(let k=0;k<6;k++){
            const a=k*PI/3
            p(cube,metal,sin(a)*1.1,1.74,cos(a)*1.1,.11,2.56,.13,copper,a,-.32)
          }
        }else{
          const hot=kind==='熔铜鼎'
          rimmed(0,.35,0,.91,.58,iron)
          p(crucible,metal,0,.77,0,1.53,1.48,1.53,hot?copper:verdigris)
          band(0,2.15,0,1.55,gold)
          p(disc,hot?m.glow:wet?m.tide:m.plain,0,2.16,0,1.38,1.38,1,hot?glow:wet?0x64becf:0xc48d61,0,-q)
          if(hot){
            for(let i=0;i<6;i++)flameAt(sin(i*2.39)*.93,2.22,cos(i*2.39)*.68,.56+.24*sin(phase+i))
            lamp(0,2.69,0)
          }else{
            for(const s of sides)bar(s*.76,2.42,s*.43,.115,2.15,.21,s<0?oak:steel,s*.39)
          }
        }
        break
      }
      case '炭火床': {
        footing(.78)
        for(const s of sides){
          bar(0,1.04,s*1.27,4.07,.51,.36)
          bar(s*1.89,1.04,0,.27,.51,2.47)
          bar(0,1.31,s*1.27,4.09,.084,.39,copper)
        }
        p(cube,m.glow,0,1.06,0,3.54,.23,2.18,coal)
        for(let j=0;j<14;j++){
          const a=(j%5-2)*.69+.13*sin(phase+j),b=(Math.floor(j/5)-1)*.72
          p(rock,metal,a,1.21,b,.43,.29,.39,iron,j,.69,.36)
          if(j%4===0)flameAt(a+.26,1.27,b,.49)
        }
        for(const s of sides)bar(.67*s,1.58,0,.09,.09,3.12,steel,0,.29)
        lamp(0,1.66,0)
        break
      }
      case '立绞盘': {
        footing()
        rimmed(0,.33,0,1.43,.42,iron)
        rimmed(0,.74,0,.91,1.41,oak)
        for(let i=0;i<6;i++)band(0,.96+i*.17,0,.935,0xd6a979)
        rimmed(0,2.08,0,1.23,.71,copper)
        for(let i=0;i<4;i++)bar(0,2.33,0,.159,.177,3.92,light,0,i*PI/4)
        rod(0,2.88,0,.38,.31,iron)
        glass(0,3.02,0,.19,.38)
        break
      }
      case '配重组':
      case '吊重架': {
        footing()
        const high=kind==='吊重架',H=high?6.13:5.34
        arch(H)
        if(high){
          p(drum,metal,.63,H-.44,0,.6,.63,.6,iron,0,q)
          p(k.ratchet,metal,.63,H-.44,.32,1.36,1.36,1.82,gold)
          for(const s of sides)bar(.63+s*.48,4.14,.11,.086,3.23,.11,copper)
          p(roll,metal,.63,2.37,.11,.432,.53,1.3,copper)
          p(k.plinth,metal,.63,.87,.11,1.04,.96,1.02,iron)
          for(const y of [.96,1.77])bar(.63,y,.11,2.13,.117,2.12,gold)
          bar(-1.15,3.12,-.32,.21,5.96,.23,light,.209)
        }else for(const i of [-1,0,1]){
          const a=1.055*i,b=1.12+.91*(1+sin(i*2+phase))
          bar(a,(H+b)/2,-.109,.093,H-b,.11,steel)
          rimmed(a,b,-.11,.457,1.77,i?iron:light)
          p(roll,metal,a,b+1.88,-.11,.15,.23,.84,copper)
          glass(a,b+.52,.377,.098,.43)
        }
        break
      }
      case '齿轮架':
      case '刻度盘': {
        footing()
        const meter=kind==='刻度盘'
        for(const s of sides)bar(s*.86,1.62,-.45,.34,3.15,.36,copper,s*.48)
        p(drum,metal,0,2.87,-.07,.27,1.73,.27,iron,0,q)
        if(meter){
          p(drum,metal,0,2.87,0,1.69,.42,1.69,iron,0,q)
          p(disc,m.plain,0,2.87,.22,1.57,1.57,1,0xe1c794)
          p(roll,metal,0,2.87,.24,1.64,1.64,1.69,gold)
          for(let j=-10;j<=10;j++){
            const a=j*.241
            bar(1.316*sin(a),2.87+1.316*cos(a),.241,.058,j%5?.18:.42,.038,iron,-a)
          }
          bar(.4*sin(phase),2.87+.4*cos(phase),.32,.106,1.83,.071,red,-phase)
          p(k.sun,metal,0,2.87,.43,.24,.24,.41,gold)
        }else{
          p(k.ratchet,metal,0,2.87,.26,4.41,4.41,6.25,copper,0,0,phase)
          p(roll,metal,0,2.87,.53,1.42,1.42,1.52,gold)
          for(let j=0;j<3;j++)bar(0,2.87,.18,.19,3.04,.58,steel,j*PI/3+phase)
          p(k.abacus,metal,0,2.87,.68,.42,.28,.42,copper,0,q)
          glass(0,2.87,.96,.177,.26)
        }
        break
      }
      case '栅栏闸': {
        footing()
        arch(4.34)
        p(cube,m.tide,0,.42,0,3.47,.09,2.34,0x378288)
        for(let j=-4;j<=4;j++){
          const u=.342*j
          bar(u,2.53,-.14,.108,3.74,.159,verdigris)
          p(k.grilleSpike,metal,u,1.15,-.14,1.12,1.21,1.13,gold,0,PI)
        }
        for(const y of [1.37,3.71])bar(0,y,-.12,3.52,.142,.26,copper)
        for(const s of sides){
          bar(s*1.86,1.24,0,.28,1.86,2.24,copper)
          glass(s*1.86,1.17,1.15,.109,.95)
        }
        bar(0,2.44,-.09,1.12,1.12,.32,iron,PI/4)
        p(k.star,metal,0,2.44,.094,.482,.636,.93,gold)
        break
      }
      case '引水嘴': {
        footing()
        p(crucible,metal,0,.31,.44,1.34,.84,1.34,verdigris)
        band(0,1.06,.44,1.33)
        p(disc,m.tide,0,1.08,.44,1.21,1.21,1,0x36b7b7,0,q)
        rimmed(0,.32,-1.19,.59,1.3,iron)
        p(pipe,metal,0,.43,-1.18,1.41,1.25,1.13,copper)
        for(const y of [1.87,3.4])band(0,y,-1.18,.327)
        rimmed(0,3.14,.463,.366,.39,verdigris)
        p(drum,m.tide,0,2.16,.465,.247,2.18,.24,0x92edf1)
        for(const a of [.41,.88])p(roll,m.glow,0,1.113,.461,a,a,.19,glow,0,q)
        lamp(0,1.52,.44)
        break
      }
      case '蓄压罐': {
        footing()
        for(const s of sides){
          rod(1.29*s,2.36,0,.179,4.09,copper)
          for(const y of [.6,2.12,4.39])rod(1.29*s,y,0,.227,.19,gold)
        }
        rimmed(0,.36,0,1.21,4.19,verdigris)
        p(pot,metal,0,2.99,0,1.21,2.61,1.21,copper)
        for(const y of [1.17,2.98,4.39])band(0,y,0,1.2)
        bar(0,2.29,1.21,.41,2.87,.18)
        glass(0,1.04,1.32,.128,2.34)
        for(let i=0;i<=6;i++)bar(.32,1.12+i*.35,1.24,i%3?.17:.39,.065,.093,gold)
        rimmed(0,5.36,0,.56,.54,iron)
        break
      }
      case '簧管架': {
        footing()
        for(let j=-3;j<=3;j++){
          const u=j*.536,h=2.73+1.43*cos(j*.6+phase*.07)
          rod(u,.39+h*.5,0,.223,h,j%2?copper:light)
          rod(u,h+.44,0,.25,.151,gold)
          rod(u,h+.519,0,.178,.026,iron)
          glass(u,h+.16,.205,.068,.19)
        }
        for(const s of sides){
          bar(s*1.96,1.83,0,.23,3.08,.62)
          bar(0,1.33,s*.32,4.19,.16,.17,gold)
        }
        break
      }
      case '泊船桩': {
        skid()
        for(const s of sides){
          rimmed(1.37*s,.37,-.48,.61,2.33,verdigris)
          rod(1.37*s,2.77,-.48,.75,.29,iron)
          for(let j=0;j<6;j++)band(1.37*s,.55+.138*j,-.48,.619,0xcf9e6b)
          bar(.69*s,1.65,-.48,.086,1.42,.12,light,-s*1.28)
        }
        for(let j=0;j<3;j++)band(0,.47+j*.16,.93,.83,light)
        p(roll,metal,0,1.35,-.48,.47,.48,1.15,gold)
        rod(0,.88,-.48,.097,.83,iron)
        for(const s of sides)bar(s*.46,.69,-.48,.19,1.22,.16,iron,-s*.91)
        break
      }
      case '罩灯柱':
      case '风向旗': {
        footing()
        const pole=kind==='风向旗'
        p(k.clusteredPier,m.edge,0,.34,0,.76,2.39,.76,slate)
        for(const y of [.35,2.42])p(k.abacus,metal,0,y,0,1.03,.29,1.03,copper)
        if(pole){
          rod(-.69,4.31,0,.169,5.15,iron)
          for(const y of [2.81,5.17,6.39])rod(-.69,y,0,.22,.173,gold)
          p(k.pinnacle,metal,-.69,6.71,0,.177,.71,.17,gold)
          for(let j=0;j<2;j++)p(flag,m.plain,-.69,5.18-1.26*j,0,.72,.89,1,j?light:cloth)
          bar(.38,6.29,0,2.45,.083,.088,gold)
          p(k.escutcheon,metal,0,.66,.77,.56,1.16,.092,copper)
        }else{
          p(k.lampBell,metal,0,2.74,0,3.84,2.39,3.84,iron)
          glass(0,3.25,0,.71,2.08)
          for(let j=0;j<6;j++){
            const a=j*PI/3
            bar(.94*sin(a),4.28,.94*cos(a),.118,2.29,.117,copper,0,a)
          }
          for(const y of [3.23,5.31])band(0,y,0,1.07)
          p(cap,metal,0,6.07,0,1.33,1.49,1.33,verdigris)
          p(k.pinnacle,metal,0,6.47,0,.252,.79,.25,gold)
          lamp(0,4.1,1)
        }
        break
      }
      case '风标亭': {
        footing()
        for(const s of sides)for(const t of sides){
          bar(s*1.64,2.54,t*1.37,.24,4.46,.24,oak)
          for(const y of [.49,4.56])bar(s*1.64,y,t*1.37,.34,.27,.34,gold)
        }
        for(const s of sides){
          p(k.giltRib,metal,0,2.81,1.51*s,1.53,1.98,.255,gold,s<0?PI:0)
          bar(0,4.74,1.36*s,3.71,.22,.29)
        }
        p(hip,metal,0,5.56,0,2.94,1.49,2.78,verdigris,PI/4)
        rod(0,6.25,0,.091,1.35,copper)
        bar(0,6.72,0,1.84,.097,.11,gold)
        p(k.pinion,metal,-.72,6.52,0,.459,.42,.41,gold)
        p(cap,metal,.94,6.72,0,.172,.49,.17,gold,0,0,-q)
        rod(0,3.74,0,.063,2.24,iron)
        p(k.lampBell,metal,0,2.39,0,2.62,3.96,2.61,copper)
        glass(0,1.73,0,.42,1.16)
        lamp(0,2.07,0)
        break
      }
      case '卫兵架': {
        footing()
        bar(0,2.04,0,.24,3.55,.27,oak)
        bar(0,2.43,0,3.78,.2,.23,oak)
        p(k.cuirass,metal,0,.71,.12,.34,.35,.31,slate)
        p(k.helm,metal,0,2.9,.08,.58,.71,.53,steel)
        p(k.visorSlit,m.plain,0,3.24,.11,.628,.46,.561,iron)
        p(k.crest,metal,0,3.68,.14,.44,.97,.38,cloth)
        p(k.escutcheon,m.plain,0,.39,.93,1.04,1.84,.17,cloth)
        p(k.sun,metal,0,1.49,.953,.56,.57,.31,gold)
        for(const s of sides){
          bar(s*1.46,2.34,.14,.13,4.43,.137,light)
          p(k.grilleSpike,metal,s*1.46,4.11,.13,1.64,1.76,1.64,steel)
          bar(s*1.46,4.12,.14,.49,.13,.19,gold)
        }
        break
      }
      case '奉灯台':
      case '刻名碑':
      case '安魂棺': {
        const candles=kind==='奉灯台',grave=kind==='安魂棺'
        footing()
        if(candles){
          p(k.clusteredPier,m.edge,0,.33,0,.83,1.73,.79,slate)
          rimmed(0,1.98,0,1.32,.27,iron)
          rimmed(0,2.23,0,.58,1.29,copper)
          rimmed(0,3.51,0,.79,.21,iron)
          for(let j=0;j<9;j++)wax(1.053*sin(j*tau/9),2.25,1.053*cos(j*tau/9),.49+.42*(1+sin(j+phase)))
          for(const s of [-1,0,1])wax(s*.489,3.74,0,s?.94:1.72)
          lamp(0,3.51,1.03)
        }else{
          if(grave){
            p(k.plinth,metal,0,.34,0,1.93,.91,.89,verdigris)
            bar(0,1.32,0,4.03,.18,1.95,copper)
            p(k.plinth,metal,0,1.39,0,2,.39,.94,verdigris)
            for(const s of sides)bar(1.26*s,1.09,0,.12,1.53,2.02,gold)
            p(roll,metal,0,1.79,0,.58,.58,.64,gold,0,q)
            p(k.moon,metal,0,1.82,0,.51,.43,.37,gold,0,-q)
            for(const s of sides)wax(s*1.67,1.79,0,.47)
          }else{
            p(k.ogive,m.edge,0,.33,.124,1.38,4.69,.716,slate)
            p(k.giltRib,metal,0,.31,.23,1.38,4.7,.16,copper)
            p(k.escutcheon,metal,0,1.23,.218,.994,2.51,.08,iron)
            p(k.moon,metal,0,2.91,.26,.48,.51,.21,gold)
            for(let j=0;j<4;j++)bar(0,1.74+.15*j,.261,j%2?.71:1.04,.048,.07,copper)
            for(const s of sides){
              rimmed(s*1.16,.34,.68,.42,.67,verdigris)
              wax(1.16*s,1.02,.68,.89)
            }
            p(k.pinnacle,metal,0,4.67,-.19,.31,.94,.31,gold)
          }
          lamp(0,2.31,1.17)
        }
        break
      }
      case '苔石池': {
        footing(.77)
        p(cube,m.tide,0,.82,0,3.86,.105,2.57,0x347870)
        for(let j=0;j<19;j++){
          const a=1.54*sin(j*2.4+phase),b=1.02*cos(j*1.33),r=.211+.129*(1+sin(j+phase))
          p(rock,m.plain,a,.85+r*.27,b,r,.66*r,r,j%3?0x376944:0x879251,phase+j,.17,j)
          if(j%3===0)glass(a,.91+r*.35,b,.082,.47,0xb1ff9d)
        }
        for(const s of sides)rod(1.53*s,1.21,-.901,.277,.92,verdigris)
        break
      }
      default:throw Error('Unknown foundry store '+kind)
    }
  }
}
