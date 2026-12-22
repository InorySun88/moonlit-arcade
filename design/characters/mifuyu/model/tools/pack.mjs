// #153 glTF packing, adapted to the structural groups, morphs and contacts of Mifuyu.
import fs from 'node:fs'
import path from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import validator from 'gltf-validator'
import {MeshoptSimplifier as reduce} from 'three/addons/libs/meshopt_simplifier.module.js'

const category=(name,{group,material:m})=>{
  if(group===9){
    if(m==='Doe wrap')return 'Doeskin'
    if(m==='Snow plume')return 'Ivory'
    if(/ Hemp | Serving /.test(name))return 'Strings'
    return m==='Ebony'||m==='Frost bone'?'Bow':'Ferrules'
  }
  if(group===10)return m==='Stamped leather'?'Case':'Ferrules'
  if(group===11)return 'Arrows'
  if(m==='Pine relief')return 'Moon'
  if(m==='Cordovan')return 'Leather'
  if(m==='Rose ivory'||m==='Nails')return /hand|Digits/.test(name)?'Hand':'Skin'
  if(m==='Dew')return 'Dew'
  if(m==='Lash')return 'Eyes'
  if(m==='Tea light')return 'Portrait'
  if(m==='Pale flax')return 'Flax'
  if(m==='Snow at dawn')return 'Hakama'
  if(m==='Oiled welt')return 'Outsole'
  if(m==='Raven lacquer')return 'Lacquer'
  if(m==='Pearl satin'||m==='Pine silk')return 'Linen'
  if(m==='Cedar silk')return 'Sash'
  if(m==='Ivy silk')return 'Jacket'
  if(m==='Tooled cuff'||m==='Pine lacquer')return 'Pine'
  if(m==='Black damask')return 'Damask'
  if(/silver|pewter|thread|bone|jade/.test(m))return 'Filigree'
  return 'Hide'
}

const fraction=[
  [/^Cornea/,1,1],[/^Face /,.415,.207],[/^Eyelids/,.83,.45],[/^Helix/,.17,.084],[/^Ear /,.32,.15],
  [/^Mantle \|/,.73,.39],[/^Mantle silk/,.48,.254],[/^Piping/,.34,.164],[/^Underfold/,.82,.48],
  [/^Crown/,.74,.34],[/^Gather/,.435,.224],[/^Temple/,.532,.24],[/^Fringe/,.938,.478],
  [/^Flyaways/,.441,.198],[/^Silk threads/,.206,.035],[/^Plait/,1,.47],[/^Tail/,.42,.207],
  [/^Pleats/,1,.591],[/^Seat/,.172,.101],[/^Gaiters/,.241,.13],
  [/^Boots .*welt/,.261,.149],[/^Boots .*Cordovan/,.392,.213],
  [/^Kumihimo/,.38,.19],[/^Knot/,.101,.05],[/^Skirt .*silk/,.566,.297],[/^Braid trim/,.32,.19],
  [/^Strap/,.69,.453],[/^Do /,.24,.116],[/^Chasing/,1,.49],[/^Crescent/,.38,.157],[/^Drop /,.51,.28],[/^Clasp/,.21,.127],
  [/^Inlay|^Cedar/,.32,.15],[/^YugakeGuard .*lacquer/,.206,.124],[/^Cuffs .*Tooled/,.46,.267],
  [/^ReleaseDigits 1 /,.9,.9],[/^ReleaseDigits [25]/,.9,.684],[/Digits \d/,.704,.42],
  [/Digits .+Nails/,.91,.614],[/^ReleaseDigits|^BowhandDigits/,.38,.21],[/^Release |^Bowhand /,.387,.23],
  [/ Hemp | Serving |^Shelf|^Grip .*wrap/,1,.68],[/^Collar| Wing/,.62,.34],
  [/ Limb.*Ebony/,.219,.13],[/ Limb.*wrap/,.526,.241],[/ Limb.*bone/,.28,.156],
  [/^Quiver .*thread/,.178,.076],[/^Quiver .*leather/,.267,.147],[/^Quiver /,.143,.079],
  [/^Grey.*vanes/,.489,.489],[/^White.*vanes/,.489,.27],[/^(White|Grey).*hide/,1,.75],
  [/^(White|Grey)/,.25,.136],[/^Kosode .*satin|^Belt .*damask/,.29,.147],
  [/^Adjuster/,.64,.235],[/^Boots .*silver/,.263,.122],[/^Boots .*thread/,.172,.074],
  [/^Glove|^Boots/,.112,.055],[/^Lining/,.71,.38],[/.*/,.16,.074]
]
function soften(name,p,n){
  if(!/^(Face |Crown|Fringe|Gather|Temple|Silk threads)/.test(name))return
  for(let i=0;i<p.length;i+=3){
    const x=p[i],y=p[i+1]-1.563,z=p[i+2]-.014
    const face=name.startsWith('Face ')
    const amount=face?.57*Math.max(0,Math.min(1,(z-.037)*28)):Math.max(0,Math.min(.66,(y+.096)*8))
    const target=face?[x*.92,y*.72,.109]:[x*1.19,Math.max(-.014,y*.71),z]
    const l=Math.hypot(...target)||1
    for(let j=0;j<3;j++)n[i+j]+=(target[j]/l-n[i+j])*amount
    const d=Math.hypot(n[i],n[i+1],n[i+2])
    for(let j=0;j<3;j++)n[i+j]/=d
  }
}

export async function pack(directory,dest){
  await reduce.ready
  const rig=JSON.parse(fs.readFileSync(path.join(directory,'native.json')))
  const source=fs.readFileSync(path.join(directory,'native.glb'))
  const end=20+source.readUInt32LE(12),base=JSON.parse(source.toString('utf8',20,end))
  const {bones}=rig
  const sizes={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}
  const formats={5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
  function attr(i){
    const a=base.accessors[i],view=base.bufferViews[a.bufferView],F=formats[a.componentType]
    assert(F&&!view.byteStride&&!a.sparse)
    return new F(source.buffer,source.byteOffset+end+8+(view.byteOffset||0)+(a.byteOffset||0),a.count*sizes[a.type])
  }
  const boneId=n=>bones.findIndex(b=>b.name===n)
  const jointTable=base.skins[0].joints.map(i=>boneId(base.nodes[i].name))
  assert(jointTable.every(id=>id>=0)&&new Set(jointTable).size===bones.length)
  assert.equal(base.meshes.length,Object.keys(rig.items).length)
  const output={original:{version:'7f0622cb',file:'Mifuyu.glb',triangles:616874,vertices:349369,bones:28},master:{...rig.control,evaluated:rig.evaluated,fps:rig.fps,clips:rig.clips,substeps:rig.substeps}}
  for(const far of [false,true]){
    const file=far?'Mifuyu-Field.glb':'Mifuyu-Studio.glb'
    const doc={asset:{version:'2.0',generator:'Blender 5.2 / Mifuyu & Qixue · Moonlit Arcade'},scene:0,
      scenes:[{name:'Mifuyu',nodes:[0]}],nodes:[],skins:[],accessors:[],buffers:[],bufferViews:[],
      materials:[],meshes:[],animations:[],images:[],textures:[],samplers:[{wrapS:33071,wrapT:33071},{wrapS:10497,wrapT:10497}]}
    const parts=[],batches=new Map(),images=new Map(),animated=[]
    let offset=0,vertices=0,tris=0,weapon=0,texels=0,weaponGroups=0
    function raw(arr,target){
     const b=Buffer.from(arr.buffer,arr.byteOffset,arr.byteLength),pad=(-b.length)&3
     const index=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target})-1
     parts.push(b,Buffer.alloc(pad))
     offset+=b.length+pad;return index
    }
    function add(arr,type,target,minmax=false,normalized=undefined,morph=false){
     const n=sizes[type],count=arr.length/n,componentType=+Object.keys(formats).find(k=>arr instanceof formats[k])
     assert(componentType&&Number.isInteger(count)&&count>0&&arr.every(Number.isFinite))
     const attr={componentType,count,type,normalized}
     // Standard glTF sparse morphs leave unchanged points implicit. Deltas keep full precision.
     if(morph){
      assert(n===3&&count<65536)
      const ids=[],values=[]
      for(let k=0;k<arr.length;k+=3)if(arr[k]||arr[k+1]||arr[k+2]){
       ids.push(k/3)
       values.push(arr[k],arr[k+1],arr[k+2])
      }
      if(ids.length&&ids.length*14+192<arr.byteLength)attr.sparse={count:ids.length,indices:{componentType:5123,bufferView:raw(Uint16Array.from(ids))},values:{bufferView:raw(Float32Array.from(values))}}
     }
     if(!attr.sparse)attr.bufferView=raw(arr,target)
     if(minmax){
      const lo=Array(n).fill(Infinity),hi=Array(n).fill(-Infinity)
      for(let i=0;i<arr.length;i++){const j=i%n;lo[j]=Math.min(lo[j],arr[i]);hi[j]=Math.max(hi[j],arr[i])}
      Object.assign(attr,{min:lo,max:hi})
     }
     return doc.accessors.push(attr)-1
    }
    const first=rig.anim[rig.clips[0][1]]
    const normalized=v=>v.map(k=>k/Math.hypot(...v))
    for(const [i,{name}] of bones.entries()){
      const children=bones.flatMap((b,j)=>b.parent===name?[j]:[])
      const p=first.pose[i]
      const node={name,translation:p.slice(0,3),rotation:normalized(p.slice(3,7))}
      if(children.length)node.children=children
      if(name.endsWith('String'))node.scale=[1,p[8],1]
      doc.nodes.push(node)
    }
    const inv=bones.flatMap(b=>[1,0,0,0,0,1,0,0,0,0,1,0,...b.head.map(x=>-.01*x),1])
    doc.skins.push({name:'Mifuyu',skeleton:0,joints:bones.map((_,i)=>i),inverseBindMatrices:add(new Float32Array(inv),'MAT4')})
    for(const mesh of base.meshes.toSorted((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
      const {name}=mesh,item=rig.items[name],p=mesh.primitives[0]
      assert.equal(mesh.primitives.length,1)
      const bin=category(name,item),m=rig.materials[item.material]
      const f=fraction.find(([pattern])=>pattern.test(name))[far?2:1]
      const data=Object.fromEntries(Object.entries(p.attributes).map(([k,i])=>[k,attr(i).slice()]))
      const keys=mesh.extras?.targetNames||[]
      const targets=Object.fromEntries(keys.map((k,j)=>[k,attr(p.targets[j].POSITION)]))
      const {POSITION:pos,NORMAL:norm,TEXCOORD_0:uv}=data
      const count=pos.length/3
      let index=attr(p.indices).slice()
      soften(name,pos,norm)
      // Match both the reference pose and the changing silhouette at joints.
      const digits=/Digits /.test(name),bend=/^Mantle \||^Pleats/.test(name)
      const stride=digits?8:bend?7:5,feat=new Float32Array(count*stride),lock=new Uint8Array(count)
      const curled=targets.Grip||targets.Lift
      for(let i=0;i<count;i++){
        const j=i*stride,x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]
        for(let c=0;c<3;c++)feat[j+c]=norm[i*3+c]
        for(let c=0;c<2;c++)feat[j+3+c]=uv[i*2+c]
        if(digits&&curled)for(let c=0;c<3;c++)feat[j+5+c]=curled[3*i+c]
        if(bend)for(let k=i*4;k<i*4+4;k++){
          const joint=bones[jointTable[data.JOINTS_0[k]]].name
          if(/_(cap|bend|knee)$/.test(joint))feat[j+5]+=data.WEIGHTS_0[k]
          if(/_(arm|elbow|shin|hem)$/.test(joint))feat[j+6]+=data.WEIGHTS_0[k]
        }
        if(bin==='Portrait'&&z>.064){
          const eyelid=y>1.543&&y<(far?1.5512:1.5545)&&Math.abs(x)>.012&&Math.abs(x)<.058
          if(eyelid||Math.abs(x)<.0002&&y<1.57)lock[i]=1
        }
        if(bin==='Outsole'&&y<.001)lock[i]=1
        // Keep the shoulder under the narrow left strap through full draw.
        if(bin==='Skin'&&x>.075&&x<.117&&y>1.366)lock[i]=1
        if(name.startsWith('Mantle silk')&&(uv[2*i]<.02||uv[2*i]>1.121))lock[i]=1
        if(bin==='Strings'||name.startsWith('Shelf'))lock[i]=1
        if(bin==='Hakama'&&y<.211&&x*z!==0)lock[i]=1
        if(/^ReleaseDigits 1 /.test(name)&&y<.79)lock[i]=1
      }
      const target=3*Math.max(12,Math.round(item.control*f))
      if(index.length>target){
        const w=bin==='Portrait'?.013:far?.003:.005
        const t=bin==='Portrait'?.061:m.texture?.008:0
        const weights=[w,w,w,t,t,...(digits?[6,6,6]:bend?[.069,.043]:[])]
        ;[index]=reduce.simplifyWithAttributes(index,pos,3,feat,stride,weights,lock,target,far?.069:.026,['Permissive'])
      }
      // Drop both exact duplicates and reverse windings left by collapsed tubes.
      const seen=new Set()
      let cursor=0
      for(let i=0;i<index.length;i+=3){
        const a=index[i],b=index[i+1],c=index[i+2],lo=Math.min(a,b,c),hi=Math.max(a,b,c)
        const code=(lo*count+(a+b+c-lo-hi))*count+hi
        assert(Number.isSafeInteger(code)&&a!==b&&a!==c&&b!==c)
        if(seen.has(code))continue
        seen.add(code)
        index[cursor++]=a;index[cursor++]=b;index[cursor++]=c
      }
      index=index.subarray(0,cursor)
      // Sub-millimetre pinstripes can all collapse in a single pass.
      if(!index.length)index=attr(p.indices).slice()
      const [remap,n]=reduce.compactMesh(index)
      assert(n&&index.length>0,name)
      const compact=(a,s)=>{
        const res=new a.constructor(n*s)
        for(let i=0;i<remap.length;i++)if(remap[i]<n)for(let c=0;c<s;c++)res[remap[i]*s+c]=a[i*s+c]
        return res
      }
      const geo={name:item.name,index,n,mat:m,targets:{}}
      for(const [k,a] of Object.entries(data))geo[k]=compact(a,a.length/count)
      for(const [k,a] of Object.entries(targets))geo.targets[k]=compact(a,3)
      if(!batches.has(bin))batches.set(bin,{gear:item.group>=9,items:[]})
      const batch=batches.get(bin)
      assert.equal(batch.gear,item.group>=9)
      batch.items.push(geo)
      vertices+=n;tris+=index.length/3
      if(batch.gear)weapon+=index.length/3
    }
    for(const [name,{gear,items}] of batches){
      if(gear)weaponGroups++
      const n=items.reduce((s,g)=>s+g.n,0),ni=items.reduce((s,g)=>s+g.index.length,0)
      assert(n<65535)
      const m=items.reduce((a,b)=>a.n>b.n?a:b).mat
      assert(items.every(o=>o.mat.texture===m.texture))
      const scale=m.color.map((_,i)=>Math.max(...items.map(g=>g.mat.color[i])))
      const paint={baseColorFactor:[...scale,1],roughnessFactor:m.rough,metallicFactor:m.metal}
      const material={name,doubleSided:true,pbrMetallicRoughness:paint}
      if(m.texture){
        const tex=m.texture
        if(!images.has(tex)){
          const face=tex==='face.png',full=face||tex==='c03-hakama.png'
          const width=tex==='a01-comb.png'?(far?384:512):face?(far?768:1254):far?(full?768:512):/^(a0|c02|c04)/.test(tex)?768:1024
          const result=await sharp(path.join(directory,tex)).resize({width,withoutEnlargement:true})
            .jpeg({quality:face?(far?93:97):far?87:tex==='brocade.png'?89:94,chromaSubsampling:'4:4:4'}).toBuffer({resolveWithObject:true})
          texels+=result.info.width*result.info.height
          const source=doc.images.push({bufferView:raw(result.data),mimeType:'image/jpeg',name:tex})-1
          images.set(tex,doc.textures.push({sampler:tex==='brocade.png'?1:0,source})-1)
        }
        paint.baseColorTexture={index:images.get(tex)}
      }
      if(m.em){
        const lit=1/(1+m.em)
        paint.baseColorFactor=[...scale.map(c=>c*lit),1]
        material.emissiveFactor=scale.map(c=>m.em*c*lit)
        if(m.texture)material.emissiveTexture=paint.baseColorTexture
      }
      if(name==='Filigree'||name==='Ferrules'){
        paint.metallicFactor=.48
        paint.roughnessFactor=.384
      }
      const primitive={attributes:{},material:doc.materials.push(material)-1}
      const ranges={},mesh={name,primitives:[primitive],extras:{ranges,gear}}
      const index=new Uint16Array(ni),joints=new Uint8Array(n*4),weight=new Uint16Array(n*4),tint=new Uint8Array(n*4)
      let cur=0,cursor=0
      for(const g of items){
        ranges[g.name]=[cur,g.n,cursor,g.index.length]
        for(const k of g.index)index[cursor++]=k+cur
        for(let j=0;j<g.n;j++){
          const p=(j+cur)*4,k=j*4
          let left=65535
          for(let s=0;s<4;s++){
            const w=Math.min(left,Math.round(65535*g.WEIGHTS_0[k+s]))
            weight[p+s]=w
            left-=w
            if(w)joints[p+s]=jointTable[g.JOINTS_0[k+s]]
            tint[p+s]=s===3?255:Math.round(255*(g.mat.color[s]/scale[s])*g.COLOR_0[k+s]/65535)
          }
          assert(Math.abs(left)<4)
          weight[p]+=left
        }
        cur+=g.n
      }
      function concat(s,read){
        const arr=new Float32Array(n*s)
        let p=0
        for(const g of items){const a=read(g);if(a)arr.set(a,p);p+=g.n*s}
        return arr
      }
      const a=primitive.attributes
      a.POSITION=add(concat(3,g=>g.POSITION),'VEC3',34962,true)
      a.NORMAL=add(concat(3,g=>g.NORMAL),'VEC3',34962)
      if(m.texture)a.TEXCOORD_0=add(concat(2,g=>g.TEXCOORD_0),'VEC2',34962)
      a.COLOR_0=add(tint,'VEC4',34962,false,true)
      a.JOINTS_0=add(joints,'VEC4',34962)
      a.WEIGHTS_0=add(weight,'VEC4',34962,false,true)
      primitive.indices=add(index,'SCALAR',34963)
      const names=[...new Set(items.flatMap(o=>Object.keys(o.targets)))]
      if(names.length){
        const sources=names.map(k=>items.find(o=>o.targets[k]).name)
        mesh.extras.targetNames=names
        mesh.weights=names.map((k,i)=>first.shapes[sources[i]][k])
        primitive.targets=names.map(k=>({POSITION:add(concat(3,g=>g.targets[k]),'VEC3',34962,true,undefined,true)}))
        // Each named pose key is shared by a group of sewn or rigid parts.
        for(const g of items)for(const k in g.targets){
          const ref=sources[names.indexOf(k)]
          assert(Object.values(rig.anim).every(f=>f.shapes[ref][k]===f.shapes[g.name][k]),k+' keys diverged on '+g.name)
        }
        animated.push({node:doc.nodes.length,names,sources})
      }
      doc.scenes[0].nodes.push(doc.nodes.length)
      doc.nodes.push({name,mesh:doc.meshes.push(mesh)-1,skin:0})
    }
    for(const [name,firstFrame,last] of rig.clips){
      const step=rig.substeps[name]||1
      const frames=Array.from({length:1+(last-firstFrame)*step},(_,i)=>rig.anim[firstFrame+i/step])
      const anim={name,samplers:[],channels:[]}
      const time=add(Float32Array.from(frames,(_,i)=>i/rig.fps/step),'SCALAR',undefined,true)
      function channel(node,path,type,values){
        const sampler=anim.samplers.push({input:time,output:add(new Float32Array(values),type),interpolation:'LINEAR'})-1
        anim.channels.push({sampler,target:{node,path}})
      }
      for(const [j,b] of bones.entries()){
        let prev
        const q=frames.flatMap(f=>{
          const v=normalized(f.pose[j].slice(3,7))
          const flip=prev&&v.reduce((sum,k,c)=>sum+prev[c]*k,0)<0?-1:1
          prev=v.map(k=>flip*k)
          return prev
        })
        channel(j,'rotation','VEC4',q)
        const loc=frames.flatMap(f=>f.pose[j].slice(0,3))
        if(loc.some((v,i)=>Math.abs(v-doc.nodes[j].translation[i%3])>1.e-6))channel(j,'translation','VEC3',loc)
        const scales=frames.flatMap(f=>f.pose[j].slice(7))
        if(scales.some((v,i)=>Math.abs(v-(doc.nodes[j].scale?.[i%3]??1))>4.e-6))channel(j,'scale','VEC3',scales)
      }
      for(const {node,names,sources} of animated){
        channel(node,'weights','SCALAR',frames.flatMap(f=>names.map((k,i)=>f.shapes[sources[i]][k])))
      }
      doc.animations.push(anim)
    }
    doc.buffers.push({byteLength:offset})
    const str=Buffer.from(JSON.stringify(doc)),json=Buffer.concat([str,Buffer.alloc(-str.length&3,32)])
    const header=(...args)=>Buffer.from(new Uint32Array(args).buffer)
    const glb=Buffer.concat([header(0x46546c67,2,28+json.length+offset,json.length,0x4e4f534a),json,header(offset,0x004e4942),...parts])
    const {issues}=await validator.validateBytes(new Uint8Array(glb),{maxIssues:128})
    const summary={file,vertices,triangles:tris,weapon,body:tris-weapon,primitives:batches.size,bodyPrimitives:batches.size-weaponGroups,
      bytes:glb.length,maps:images.size,texels,bones:bones.length,actions:doc.animations.map(a=>a.name),errors:issues.numErrors,warnings:issues.numWarnings}
    console.log(summary)
    assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.filter(m=>m.severity<2).slice(0,5)))
    fs.writeFileSync(path.join(dest,file),glb)
    output[far?'field':'portrait']=summary
  }
  fs.writeFileSync(path.join(dest,'budget.json'),JSON.stringify(output,null,2)+'\n')
}
