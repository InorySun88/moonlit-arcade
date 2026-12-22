import assert from 'node:assert/strict'
import {Ray,Vector3} from 'three'
import {vertex} from './measure.mjs'

// Small AABB hierarchy over the moving cloth. Count intersecting triangles
// with a double-sided segment test in both directions, away from sewn seams.
const ray=new Ray(),point=new Vector3()
function edge(a,b,t){
  ray.origin.copy(a)
  const length=ray.direction.subVectors(b,a).length()
  ray.direction.normalize()
  return ray.intersectTriangle(t.a,t.b,t.c,false,point)&&point.distanceToSquared(a)<=length*length
}
function overlap(a,b){
  return a.x<=b.X&&a.X>=b.x&&a.y<=b.Y&&a.Y>=b.y&&a.z<=b.Z&&a.Z>=b.z
}
function hierarchy(items,first,last){
  const box={x:Infinity,y:Infinity,z:Infinity,X:-Infinity,Y:-Infinity,Z:-Infinity}
  for(let i=first;i<last;i++){
    const t=items[i]
    box.x=Math.min(box.x,t.x);box.X=Math.max(box.X,t.X)
    box.y=Math.min(box.y,t.y);box.Y=Math.max(box.Y,t.Y)
    box.z=Math.min(box.z,t.z);box.Z=Math.max(box.Z,t.Z)
  }
  if(last-first<10)box.triangles=items.slice(first,last)
  else{
    const mid=(first+last)>>1
    box.left=hierarchy(items,first,mid)
    box.right=hierarchy(items,mid,last)
  }
  return box
}
export function triangles(parts,pattern){
  const set=[]
  for(const {name,m,start,n,first,len} of parts){
    if(!pattern.test(name))continue
    const p=Array.from({length:n},(_,i)=>vertex(m,start+i)),ids=m.geometry.index.array
    for(let i=first;i<first+len;i+=3){
      const a=p[ids[i]-start],b=p[ids[i+1]-start],c=p[ids[i+2]-start]
      set.push({a,b,c,name,x:Math.min(a.x,b.x,c.x),X:Math.max(a.x,b.x,c.x),y:Math.min(a.y,b.y,c.y),Y:Math.max(a.y,b.y,c.y),z:Math.min(a.z,b.z,c.z),Z:Math.max(a.z,b.z,c.z)})
    }
  }
  if(!set.length)throw Error(String(pattern))
  return set
}
export function crossing(surface,other){
  const index=hierarchy(surface,0,surface.length)
  function hit(box,t){
    if(!overlap(box,t))return false
    if(box.left)return hit(box.left,t)||hit(box.right,t)
    for(const u of box.triangles){
      if(!overlap(t,u))continue
      if(edge(t.a,t.b,u)||edge(t.b,t.c,u)||edge(t.c,t.a,u)||edge(u.a,u.b,t)||edge(u.b,u.c,t)||edge(u.c,u.a,t))return true
    }
    return false
  }
  return other.filter(t=>hit(index,t))
}

// Test triangle pairs that should remain apart. Sewn layers and intended
// contact at the grip, vane, nock, belt and quiver mouth are tested separately.
const pairs=[
  ['Pleats','Gaiters|Boots'],['Gaiters','Boots'],['Pleats.L','Pleats.R'],['Skirt','Pleats'],
  ['Pleats|Skirt|Mantle$|Belt|Boots','Quiver'],['Seat','Belt'],['Strap','Mantle$'],
  ['Plait|Knot|Tail','Skirt|Belt|Mantle silk'],
  ['Limb|Wing|Ferrule|Hemp','Pleats|Crown|Fringe|Boots|Mantle|Bowhand|Face|YugakeGuard|Plait'],
  ['GreyArrow','Face|Mantle|Plait|Fringe|Gather|Pleats|Belt|Bowhand|YugakeGuard'],
  ['WhiteOne|WhiteTwo','Belt|Skirt|Pleats|Gaiters|Mantle'],
  ['ReleaseDigits|Glove','Belt|Mantle silk|Pleats|Boots']
]
export function separate(parts,name,t){
  const cache={}
  const mesh=pattern=>cache[pattern]??=triangles(parts,new RegExp(pattern))
  for(const [a,b] of pairs){
    const hits=crossing(mesh(a),mesh(b))
    assert.equal(hits.length,0,name+' '+t+'s '+a+' / '+b+' '+hits[0]?.name)
  }
}
