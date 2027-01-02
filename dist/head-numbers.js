// Presentation is a property of the paid strike, not its optional animation
// asset. Overkill contacts still play; only an empty damage label is suppressed.
export function damageNumberMode(h,centered){
  const volley=centered||h.volley||h.shadow||h.refund||h.skillId==='arts_swarm_10'
  if(volley&&h.overkill&&!h.hp&&!h.shield&&!h.violet)return 'none'
  return volley&&h.type==='damage'&&h.target&&h.target!=='player'?'center':'float'
}

// One continuous fountain per actual victim. Each ordinary hit begins at
// its body's screen projection. Older numbers make room as they rise; there
// are no lanes, slots, rows or preset HUD positions.
export function headNumbers(layer,camera,vector){
  const groups=new Map(),crown=vector.clone()
  let serial=0
  const lim=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),frac=x=>x-Math.floor(x)
  function layout(g,where,now){
    const p=where(g.id,vector,crown)
    if(!p){g.node.hidden=true;return}
    p.project(camera);crown.project(camera)
    const visible=p.z>=-1&&p.z<=1
    g.node.hidden=!visible
    if(!visible)return
    const x=(.5+.5*p.x)*g.w,y=(.5-.5*p.y)*g.h
    g.node.style.left=(100*x/g.w)+'%';g.node.style.top=(100*y/g.h)+'%'
    const rise=lim(y-(.5-.5*crown.y)*g.h+19,41,g.h*.68)
    const live=g.live,occupied=[]
    // Group by genuine contact time, not by compositor frame. Two different
    // contacts caught in one slow browser frame must still form an upward trail.
    for(let k=0;k<live.length;){
      let j=k+1
      while(j<live.length&&Math.abs(live[j].born-live[k].born)<.0007)j++
      const batch=live.slice(k,j)
      let width=0,widest=0
      for(const h of batch){width+=h.width+3;widest=Math.max(widest,h.width)}
      width-=3
      // Only truly simultaneous contacts in *this target* require lateral
      // separation. Use their actual text widths, limited to a narrow fan.
      const factor=batch.length>1?Math.min(1,(widest*1.25+23)/width):0
      let left=-width/2
      for(const h of batch){h.side=(left+h.width/2)*factor;left+=h.width+3}
      k=j
    }
    for(let i=live.length-1;i>=0;i--){
      const h=live[i],u=lim((now-h.born)/h.life,0,1)
      const scale=1+.10*Math.max(0,1-u/.20),w=h.width*scale,ht=h.height*scale
      // Business-as-usual hits drift by at most two pixels horizontally.
      // Upward travel follows an eased flight, not a sequence of fixed cells.
      let dx=h.side*(1-.22*u)+h.bias*1.9*Math.sin(Math.PI*u)
      dx=lim(dx,2+w/2-x,g.w-2-w/2-x)
      const progress=1-(1-u)**1.42
      let dy=-rise*progress*(.96+.08*h.salt)
      if(h.previous!==undefined)dy=Math.min(dy,h.previous-Math.max(0,Math.min(.09,now-h.last))*rise*.32)
      for(const a of occupied)if(Math.abs(dx-a.x)<(w+a.w)*.5+1.5){
        // The newer hit opens at the torso. If their ink would actually
        // intersect, push the *older* hit only as far upwards as it needs.
        const above=a.y-(ht+a.h)*.5-1.4
        if(dy>above&&dy<a.y+(ht+a.h)*.5+1.4)dy=above
      }
      h.previous=dy;h.last=now
      occupied.push({x:dx,y:dy,w,h:ht})
      const el=h.node
      el.style.left=dx.toFixed(2)+'px';el.style.top=dy.toFixed(2)+'px'
      el.style.transform='translate(-50%,-50%) scale('+scale.toFixed(3)+')'
      // Let an older item leave the top naturally, instead of stacking or
      // pinning it there. The item was already born at the monster on contact.
      el.style.opacity=String(lim((1-u)/.34,0,1)*lim((y+dy+ht*.40)/(ht*.65),0,1))
    }
  }
  function frame(where,now){
    for(const [id,g] of groups){
      if(!g.node.isConnected){groups.delete(id);continue}
      g.live=g.live.filter(h=>{
        if(now>=h.born+h.life||now<h.born-.001){h.node.remove();return false}
        return true
      })
      if(!g.live.length){g.node.remove();groups.delete(id)}else layout(g,where,now)
    }
  }
  function add(el,id,where,now,born=now){
    let g=groups.get(id)
    if(!g?.node.isConnected){
      const node=document.createElement('span'),root=layer()
      node.className='enemyHitAnchor';node.dataset.target=id;root.append(node)
      g={id,node,live:[],w:root.clientWidth||880,h:root.clientHeight||500};groups.set(id,g)
    }
    const n=++serial,salt=frac(n*.61803398875)
    el.classList.add('headNumber');el.dataset.contact=n
    g.node.append(el)
    const h={node:el,born,life:.53+salt*.055,width:el.offsetWidth||38,height:el.offsetHeight||17,salt,bias:2*salt-1,side:0}
    g.live.push(h)
    layout(g,where,now)
  }
  return {add,frame}
}
