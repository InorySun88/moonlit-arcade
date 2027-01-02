// Local to #numbers. An instance ID owns one live world-to-screen anchor;
// simultaneous hits are spaced around that point, never delayed or summed.
export function headNumbers(layer,camera,vector){
  const targets=new Map()
  function place(group,head){
    const point=head(group.id,vector)
    if(!point){group.node.hidden=true;return false}
    point.project(camera)
    const front=point.z>=-1&&point.z<=1
    group.node.hidden=!front
    if(!front)return false
    // Keep the last half-glyph readable when a tight cinematic cuts near an
    // edge. The anchor is otherwise exactly above this actor, not the crosshair.
    const w=group.width,h=group.height,cap=Math.min(47,100*(group.gap*.52+3)/w)
    const x=Math.max(cap,Math.min(100-cap,50+50*point.x)),y=Math.max(5,Math.min(95,50-50*point.y))
    group.node.style.left=x+'%';group.node.style.top=y+'%'
    const l=x*w/100,r=w-l,half=group.gap*.5
    const cols=[0]
    // At most three compact columns around a head. Near an edge choose the
    // available side instead of cropping a clone's number.
    for(const sign of [-1,1])if((sign<0?l:r)>group.gap+half)cols.push(sign)
    const maxUp=Math.max(0,Math.floor((y*h/100-group.step*.8)/group.step))
    const key=cols.join(',')+';'+maxUp+';'+group.slots.size+';'+group.version
    if(key!==group.layout){
      group.layout=key
      for(const [i,{node}] of group.slots){
        const row=Math.floor(i/cols.length)+1
        node.style.setProperty('--hit-col',String(cols[i%cols.length]))
        node.style.setProperty('--hit-row',String(row<=maxUp?-row:row-maxUp-1))
      }
    }
    return true
  }
  function frame(head,time){
    for(const [id,g] of targets){
      if(!g.node.isConnected){targets.delete(id);continue}
      for(const [i,{node,born}] of g.slots){
        const u=(time-born)/.63
        if(u>=1||u<0){node.remove();g.slots.delete(i);continue}
        node.style.opacity=String(Math.min(1,(1-u)*3.3))
        node.style.transform='translate(-50%,'+(-42-61*u)+'%) scale('+Math.max(1,1.12-u*.8)+')'
      }
      if(!g.slots.size){g.node.remove();targets.delete(id)}else place(g,head)
    }
  }
  function add(el,id,head,clock){
    let g=targets.get(id)
    if(!g?.node.isConnected){
      const node=document.createElement('span')
      node.className='enemyHitAnchor';node.dataset.target=id
      g={id,node,slots:new Map(),gap:42,step:21,width:1,height:1,version:0};targets.set(id,g);layer().append(node)
    }
    // Centre, then alternate sides on the same row. Do not erase older
    // contacts. Lifetimes use the same game clock as the animation, so hit
    // stop or a slow GPU cannot age a label offscreen between two frames.
    let i=0;while(g.slots.has(i))i++
    g.slots.set(i,{node:el,born:clock})
    el.classList.add('headNumber');el.dataset.slot=i
    g.node.append(el)
    // Measure once on insertion; a large critical/shield word expands this
    // target's columns without moving another enemy's numbers.
    const layerNode=g.node.parentElement||layer()
    g.width=layerNode.clientWidth||880;g.height=layerNode.clientHeight||500
    g.gap=Math.max(g.gap,Math.ceil((el.offsetWidth||40)*1.13)+5)
    g.step=Math.max(g.step,Math.ceil((el.offsetHeight||17)*1.45)+3)
    g.node.style.setProperty('--hit-gap',g.gap+'px');g.node.style.setProperty('--hit-rise',g.step+'px')
    g.version++;place(g,head)
  }
  return {add,frame}
}
