import * as T from '../../../../../dist/vendor/three.js'
import {role} from './role.mjs'
import {loadOriginal,materialsOf,lights} from './model.js'

window.bake=async files=>{
 const actor=await loadOriginal(files)
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:false})
 renderer.setClearColor(0xece8f0)
 const scene=new T.Scene()
 lights(scene);scene.add(actor.root)
 const v=(...x)=>new T.Vector3(...x)
 const shot=async (n,deg,center,h,w=932,height=938,t=role.originTime,pose=[])=>{
   actor.pose(t,...pose);actor.root.updateMatrixWorld(true)
   const target=typeof center==='function'?center():v(...center)
   const a=h*.5*w/height,cam=new T.OrthographicCamera(-a,a,h*.5,-h*.5,.001,40)
   cam.position.copy(target).add(v(7*Math.sin(deg*.01745329),0,7*Math.cos(deg*.01745329)))
   cam.lookAt(target)
   renderer.setSize(w,height)
   renderer.render(scene,cam)
   await window.storeBake('source-'+n+'.png',renderer.domElement.toDataURL())
 }
 const focus=()=>actor.face.localToWorld(v(0,163,0))
 for(const [i,angle] of [0,36,90,180].entries())await shot('full'+i,angle,[0,1.08,0],2.915,1100,916)
 for(const [i,angle] of [0,36,90,180].entries())await shot('face'+i,angle,focus,.512,772,750)
 await shot('wink',0,focus,.581,788,762,3.48)
 await shot('grip',18,()=>actor.hand.getWorldPosition(v()),.39,768,684)
 await shot('down',12,[0,.741,0],2.84,996,684,3.1,[0,0,0,0,1,0,'',0,null,0,1])
 const flat=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,20)
 cam.position.set(0,0,5)
 // Use a non-overlapping parametric UV for the cranium. Preserve shader sampling UVs for baking.
 const baked={}
 actor.pose(0)
 for(const [i,m] of actor.materials.entries()){
   if(!m.map)continue
   const params=materialsOf(m),head=!!params.portrait,key=m.map.name
   const plume=key==='pearl'&&!m.vertexColors&&m.roughness===.624
   if(!head&&!plume&&!['brocade','jacquard','hide'].includes(key))continue
   const n=(head?'CourtFace':plume?'SilkFur':key)+'_'+i+'.png'
   if(head){params.gaze.value.set(0,0,0);params.expression.value.set(0,0,0)}
   const mat=m.clone()
   mat.defines={...m.defines}
   mat.side=T.DoubleSide
   mat.transparent=false;mat.toneMapped=false
   mat.customProgramCacheKey=()=>n
   mat.onBeforeCompile=(s,r)=>{
     m.onBeforeCompile.call(m,s,r)
     s.vertexShader='attribute vec2 sheet;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n gl_Position=vec4(sheet*2.-1.,0.,1.);')
     const faceLight=head?`
     vec2 glint=local-vec2(-17.,-13.);
     vec2 spot2=local-vec2(22.,18.);
     float shine=exp(-pow(abs((radius-42.)*.203),2.));
     vec3 glaze=vec3(.98,.94,.91)*(.76*exp(-dot(glint,glint)*.022)+.55*exp(-dot(spot2,spot2)*.084));
     outgoingLight+=eye*(glaze+lower*shine*(paint*.41+vec3(.163,.082,.027)*foxEye));
     outgoingLight+=vec3(.061,.06,.097)*wet*(1.-blink)*exp(-pow(abs((p.y-bottom+5.)*.26),2.));
     outgoingLight+=vec3(.121,.036,.026)*tint*exp(-pow(abs(lips.y-.5)*4.,2.));`:''
     s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=diffuseColor.rgb;\n'+faceLight+'\n#include <opaque_fragment>')
   }
   const g=head?actor.faceMesh.geometry.clone():new T.PlaneGeometry(2,2)
   if(head){
     const uv=[]
     for(let y=0;y<=133;y++)for(let x=0;x<=126;x++)uv.push(x/126,y/133)
     g.setAttribute('sheet',new T.Float32BufferAttribute(uv,2))
   }else g.setAttribute('sheet',g.getAttribute('uv'))
   const o=new T.Mesh(g,mat);o.frustumCulled=false;flat.add(o)
   const size=head?1536:plume?768:1024
   renderer.setSize(size,size)
   renderer.render(flat,cam)
   await window.storeBake(n,renderer.domElement.toDataURL());baked[i]=n
   flat.remove(o);g.dispose();mat.dispose()
 }
 renderer.dispose();return baked
}
