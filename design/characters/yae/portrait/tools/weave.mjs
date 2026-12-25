// Transfer the original swatches to both atlases. Supersample fine metalwork at 3×.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'

function embroider(pixels,tag,width,height,[u,v,du,dv]){
 const input=readFileSync(tag+'.bin')
 const triangles=new Float32Array(input.buffer,input.byteOffset,input.byteLength/4)
 assert(triangles.length>0&&triangles.length%9===0)
 const ink=new Float32Array(width*height)
 for(let k=0;k<triangles.length;k+=9){
  const ax=(triangles[k]-u)*width/du,ay=(triangles[k+1]-v)*height/dv,a=triangles[k+2]
  const bx=(triangles[k+3]-u)*width/du,by=(triangles[k+4]-v)*height/dv,b=triangles[k+5]
  const cx=(triangles[k+6]-u)*width/du,cy=(triangles[k+7]-v)*height/dv,c=triangles[k+8]
  if(Math.min(a,b,c)<0)continue
  const x0=Math.floor(Math.min(ax,bx,cx)),x1=Math.ceil(Math.max(ax,bx,cx))
  const y0=Math.floor(Math.min(ay,by,cy)),y1=Math.ceil(Math.max(ay,by,cy))
  // Do not stretch a stitch over the cut at the back of a cuff.
  if(x1-x0>width/4||y1-y0>height/3)continue
  const d=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if(Math.abs(d)<1e-6)continue
  for(let y=Math.max(y0,0);y<Math.min(y1,height);y++)for(let x=Math.max(x0,0);x<Math.min(x1,width);x++){
   const s=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/d
   const t=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/d
   if(s<0||t<0||s+t>1)continue
   const i=y*width+x
   ink[i]=Math.max(ink[i],s*a+t*b+(1-s-t)*c)
  }
 }
 for(let i=0;i<ink.length;i++){
  const g=ink[i]
  if(!g)continue
  if(tag==='cord'){
   // Both directions of the braid are projected onto the outer half of the cord.
   const sheen=Math.min(255,Math.max(114,123+239*(g-.43)))
   pixels.fill(sheen,3*i,3*i+3)
   continue
  }
  const light=Math.max(0,Math.min(1,(g-.22)/.78))
  if(tag==='ginkgo'){
   pixels[i*3]=239+16*light
   pixels[i*3+1]=195+57*light
   pixels[i*3+2]=134+67*light
   continue
  }
  pixels[i*3]=129+123*light
  pixels[i*3+1]=64+161*light
  pixels[i*3+2]=23+102*light
 }
 assert(ink.some(v=>v>.45),tag)
}

export async function weave(web){
 const images=new Map(),regions=[]
 async function sheet(file,width,height,tiles){
  const pieces=[]
  const scale=web?1:file==='c01-bodice.png'?3:2
  width*=scale
  height*=scale
  for(const [pattern,x0,y0,w0,h0,from,tag,color,detail] of tiles){
   const left=x0*scale,top=y0*scale,w=w0*scale,h=h0*scale
   const source=from.map(v=>v/1254)
   const region=detail||color||tag==='shoe'?[0,0,1,1]:source
   regions.push({pattern,region,rect:[left/width,top/height,w/width,h/height]})
   const [x,y,a,b]=from
   const raw={width:w*3,height:h*3,channels:3}
   const image=color?sharp({create:{...raw,background:color}}):sharp(detail||file).extract({left:x,top:y,width:a,height:b})
   const pixels=await image.removeAlpha().resize(raw.width,raw.height,{fit:'fill'}).raw().toBuffer()
   if(tag==='bow'){
    for(let i=0;i<pixels.length/3;i++){
     const t=(i%raw.width+.5)/raw.width
     if(Math.min(t,1-t)<0.055)pixels.set([254,212,143],3*i)
    }
   }else if(tag)embroider(pixels,tag,raw.width,raw.height,region)
   const input=await sharp(pixels,{raw}).resize(w,h).extend({left:3,right:3,top:3,bottom:3,extendWith:'copy'}).png().toBuffer()
   pieces.push({input,left:left-3,top:top-3})
  }
  const create={width,height,channels:3,background:'#301d2b'}
  images.set(file,await sharp({create}).composite(pieces).png().toBuffer())
 }
 await sheet('brocade.png',768,768,[
  [/^Train . Evening$/,4,4,406,642,[7,0,610,1254],'train'],
  [/^Pleats . Damask$/,4,654,406,110,[7,0,610,682],'pleats'],
  [/^Sleeve . Plum$/,418,4,346,368,[7,0,610,1254],'sleeve'],
  [/^Sash . Folded silk$/,418,380,346,68,[7,219,610,275],'sash'],
  [/^(Silk|Flounce|Pleats|Sleeve|Train) /,418,456,346,308,[0,0,1254,1254]]
 ])
 await sheet('c04-boots.png',416,448,[
  [/Cordovan$/,4,4,408,298,[324,253,26,204],'shoe'],
  [/^Brassard . Brocade$/,4,310,408,54,[],'brassard','#342131'],
  [/Ankle belt$/,4,372,408,25,[],'ankle','#342131'],
  [/Ribbon band$/,4,405,408,39,[],'stocking','#43263b']
 ])
 await sheet('w01-evening-bell.png',288,312,[
  [/Anvil$/,4,4,181,146,[537,964,177,190]],
  [/^Ginkgo . Folded leaves$/,4,158,181,52,[],'ginkgo','#c88d4a'],
  [/BellShell$|Collar$/,193,4,35,304,[914,940,32,229]],
  [/Frieze$/,236,4,48,304,[144,943,30,220]],
  [/Socket$/,4,218,80,90,[222,842,76,94]],
  [/^Bell . Crown$/,92,218,93,90,[637,345,137,341],null,null,'a06-cap.png']
 ])
 await sheet('c01-bodice.png',256,306,[
  [/Damascene$/,4,4,248,254,[268,438,718,708]],
  [/Coral twists$/,4,266,184,36,[],'cord','#8c8c8c'],
  [/^Ribbon . Folded silk$/,196,266,56,36,[],'bow','#553048']
 ])
 // The walnut spans 3.46 mirrored repeats from socket to cap.
 images.set('a06-cap.png',await sharp('a06-cap.png').extract({left:478,top:756,width:269,height:463})
  .resize(web?144:269,web?144:463,{fit:'fill'}).png().toBuffer())
 function remap(name,uv){
  const tile=regions.find(r=>r.pattern.test(name))
  if(!tile)return uv
  const {region,rect}=tile
  return uv.map((value,i)=>{
   const j=i%2
   // The crossed silk uses EXTEND above the source image. Stop at the inset atlas edge.
   if(j===1&&name.startsWith('Silk | Crossed'))value=Math.min(1,value)
   const a=(value-region[j])/region[2+j]
   assert(a>=-.001&&a<=1.001,name+' outside swatch '+a)
   return rect[j]+a*rect[2+j]
  })
 }
 return {images,remap}
}
