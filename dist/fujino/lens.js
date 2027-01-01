import * as T from '../vendor/three.js'
import {fade} from '../geometry.js'

const vertexShader=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`
const frag=`
varying vec2 st;
uniform sampler2D frame,light,zbuffer;
uniform vec2 stepUV,depth;
uniform float focus,rush,cut;
const vec2 axis=vec2(.5625,1.);
vec3 gather(vec2 at){return texture2D(frame,at).rgb;}
void main(){
 #ifdef LOW
  vec2 d=stepUV*1.3;
  vec3 bright=.25*(gather(st+d)+gather(st-d)+gather(st+vec2(-d.x,d.y))+gather(st+vec2(d.x,-d.y)));
  float power=max(bright.r,max(bright.g,bright.b));
  gl_FragColor=vec4(bright*smoothstep(.53,.96,power),1.);
 #else
  float z=texture2D(zbuffer,st).r;
  float distance=depth.x*depth.y/(depth.y-z*(depth.y-depth.x));
  float circle=abs(1.-focus/max(.02,distance));
  vec2 radius=axis*smoothstep(.1,.95,circle)*mix(.00065,.0037,1.-smoothstep(.6,4.3,focus));
  vec3 col=2.*gather(st);
  vec3 lightSum=texture2D(light,st).rgb;
  vec2 radial=st-.5;
  vec2 dir=vec2(.92388,.38268);
  for(int i=0;i<8;i++){
   float r=.4+.6*fract(float(i)*.382);
   col+=gather(st+dir*radius*r-radial*rush*.023*float(i));
   lightSum+=texture2D(light,st+dir*axis*(.0045+.02*r*r)).rgb;
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  col*=.1;
  col+=lightSum*.045*(1.-col);
  col=mix(vec3(dot(col,vec3(.299,.587,.114))),col,1.055);
  col=col*vec3(1.035,1.018,1.023)-vec3(.006,.008,.002);
  float falloff=dot(radial,radial);
  col*=1.-.34*falloff;
  gl_FragColor=vec4(mix(col,vec3(.019,.021,.051),cut),1.);
 #endif
}`
export function lens(renderer,scene,camera,blur){
 const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const rt=new T.WebGLRenderTarget(1,1,{samples:0,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)})
 const glow=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const uniforms={frame:{value:rt.texture},light:{value:glow.texture},zbuffer:{value:rt.depthTexture},
  stepUV:{value:new T.Vector2()},depth:{value:new T.Vector2(camera.near,camera.far)},focus:{value:1},rush:{value:0},cut:{value:0}}
 const screen=new T.PlaneGeometry(2,2)
 const pass=defines=>new T.Mesh(screen,new T.ShaderMaterial({defines,uniforms,vertexShader,fragmentShader:frag,depthTest:false,depthWrite:false}))
 const down=pass({LOW:1}),grade=pass({})
 const dims=new T.Vector2(),old=new T.Vector4()
 function expose(f,focus,full,motion=true){
  const {x:w,y:h}=renderer.getSize(dims),width=Math.min(w,h*camera.aspect),height=width/camera.aspect
  const density=Math.min(renderer.getPixelRatio(),(full?1920:1280)/width)
  const x=Math.max(1,Math.round(width*density)),y=Math.max(1,Math.round(height*density))
  const samples=full?4:0
  if(rt.width!==x||rt.height!==y||rt.samples!==samples){
   if(rt.samples!==samples){rt.dispose();rt.samples=samples}
   rt.setSize(x,y);glow.setSize(Math.ceil(x/4),Math.ceil(y/4))
   uniforms.stepUV.value.set(1/x,1/y)
  }
  uniforms.focus.value=focus
  let rush=0
  for(const [a,b,k]of blur)if(f>=a&&f<b)rush=Math.max(rush,k*Math.sin((f-a)*Math.PI/(b-a)))
  uniforms.rush.value=motion?rush:0
  uniforms.cut.value=.84*fade(f,448,456)
  const target=renderer.getRenderTarget()
  renderer.getViewport(old)
  try{
   renderer.setRenderTarget(rt);renderer.render(scene,camera)
   renderer.setRenderTarget(glow);renderer.render(down,ortho)
   renderer.setRenderTarget(target);renderer.setViewport((w-width)/2,(h-height)/2,width,height)
   renderer.render(grade,ortho)
  }finally{
   renderer.setRenderTarget(target);renderer.setViewport(old)
  }
 }
 return {expose,dispose(){
  screen.dispose();down.material.dispose();grade.material.dispose()
  rt.dispose();glow.dispose()
 }}
}
