import * as T from './vendor/three.js'
import {PI,cos,sin,random,join} from './geometry.js'

const gold=0xe7aa5c,oak=0x65383a,walnut=0x39202b,violet=new T.Color(1.43,.39,3.79)

// The close-up volumes and the recessed panel behind them share one imprint.
// At a distance only the mipmapped imprint remains, including the gaps.
export function archiveBooks(){
  const rand=random(309),pages=[],width=480,height=640
  const data=new Uint8Array(width*height*4),spineLight=[]
  const hides=[0xa55a41,0x706795,0x436578,0x932e47,0x835243,0xbc7a49,0x625676,0xa0886d]
  for(let row=0;row<10;row++)for(let start=0;start<width;){
    const end=Math.min(width,start+10+Math.floor(rand()*16),(1+Math.floor(start/240))*240)
    const w=end-start-1,h=34+Math.floor(23*rand()),y=row*64+4
    if(w>4){
      const dye=hides[Math.floor(rand()*hides.length)],label=rand()<.47
      const red=dye>>16&255,green=dye>>8&255,blue=dye&255
      // Curvature repeats down the spine; keep grain draws in pixel order.
      for(let a=0;a<w;a++)spineLight[a]=.6+.54*sin(PI*(a+.5)/w)
      for(let b=0;b<h;b++){
        const band=b===4||b===h-5||label&&(b===h-9||b===h-21)
        const title=label&&(b===h-12||b===h-14||b===h-17),edge=b<2?.6:1
        for(let a=0,i=((y+b)*width+start)*4;a<w;a++,i+=4){
          const goldInk=band||title&&Math.abs(a-w/2)<w*.29
          const shade=(spineLight[a]+.08*rand())*edge
          data[i]=Math.min(255,(goldInk?0xff:red)*shade)
          data[i+1]=Math.min(255,(goldInk?0xdb:green)*shade)
          data[i+2]=Math.min(255,(goldInk?0x8a:blue)*shade)
          data[i+3]=255
        }
      }
      const depth=.09+rand()*.133
      const book=new T.BoxGeometry(w/80,h/80,depth).translate((start+w/2)/80-3,(y+h/2)/80,depth/2)
      const {uv}=book.attributes
      for(let i=0;i<uv.count;i++)uv.setXY(i,
        (start+.5+uv.getX(i)*(w-1))/width,(y+.5+uv.getY(i)*(h-1))/height)
      pages.push(book)
    }
    start=end
  }
  const texture=new T.DataTexture(data,width,height)
  texture.colorSpace=T.SRGBColorSpace
  texture.generateMipmaps=true
  texture.magFilter=T.LinearFilter
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  return {texture,books:join(pages)}
}

export function bookPanels({kit,m,cube,plane,put}){
  const {texture,books}=archiveBooks()
  const {vertexShader,fragmentShader,uniforms,side}=m.plain
  const leather=new T.ShaderMaterial({vertexShader,fragmentShader,side,defines:{TEXTURED:1},
    uniforms:{...uniforms,pattern:{value:texture}}})
  leather.addEventListener('dispose',()=>texture.dispose())
  const planks=[],gilding=[],rungs=[]
  const timber=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
  for(let j=1;j<10;j++)planks.push(timber(0,.46+j*.8,.815,6,.074,.38))
  for(const x of [-3,0,3]){
    planks.push(timber(x,4.47,.843,.234,8.52,.363))
    gilding.push(timber(x,4.5,1.035,.044,8.33,.044))
    for(const y of [.48,4.46,8.42])gilding.push(timber(x,y,.90,.332,.13,.4))
  }
  for(let i=1;i<=12;i++)rungs.push(timber(0,i*.348,1.85-i*.056,.994,.061,.139))
  for(const x of [-.52,.52])rungs.push(new T.BoxGeometry(.097,4.58,.12).rotateX(-.16).translate(x,2.28,1.485))
  const shelves=join(planks),inlay=join(gilding),ladder=join(rungs)
  const gem=new T.OctahedronGeometry()
  return (x,y,z,angle,height,seed)=>{
    const c=cos(angle),s=sin(angle),scale=height/11
    const p=(g,mat,u,v,d,w,h,b,color,far)=>put(g,mat,x-c*u-s*d,y+v*scale,z+s*u-c*d,
      w,h*scale,b,color,angle+PI,0,0,far)
    const tint=[0xffefda,0xffd3b5,0xc2dcff,0xffc6da][seed%4]
    p(cube,m.plain,0,5.48,.5,6.21,10.96,.38,walnut,149)
    p(plane,leather,0,4.46,.71,6,8,1,tint,147)
    p(books,leather,0,.46,.711,1,1,1,tint,16)
    p(shelves,m.plain,0,0,0,1,1,1,oak,58)
    p(inlay,m.bronze,0,0,0,1,1,1,gold,33)
    for(const v of [.25,4.46,8.53,10.83]){
      p(cube,m.plain,0,v,.78,6.38,v<1?.49:.258,.676,oak,67)
      p(cube,m.bronze,0,v,.99,6.42,.047,.31,gold,v<1?59:113)
    }
    for(const u of [-1.5,1.5]){
      p(kit.archivolt,m.plain,u,8.45,1.047,1.416,2.25,.4,oak,36)
      p(kit.giltRib,m.bronze,u,8.45,1.082,1.402,2.25,.081,gold,33)
      p(kit.tracery,m.bronze,u,8.45,.923,1.34,2.13,.124,0xa26c48,19)
      p(kit.ogive,m.plain,u,8.45,.75,1.39,2.15,.053,0x351e45,38)
    }
    p(kit.star,m.bronze,0,9.49,.805,.772,.987,.6,gold,47)
    p(gem,m.glow,0,9.49,1.029,.171,.49,.176,violet,129)
    for(const y of [9.01,9.97])p(cube,m.bronze,0,y,1,.342,.086,.375,gold,34)
    if(seed%7===0)p(ladder,m.bronze,seed%2?1.5:-1.5,0,0,1,1,1,0xbb8252,32)
  }
}
