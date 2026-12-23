import sharp from 'sharp'

const paper='#fbf7f3',ink='#402839',sub='#725763',red='#923735',gold='#af7e3e'
const line=(x,y,a,b,c)=>'<path d="M'+x+' '+y+' L'+a+' '+b+'" stroke="'+c+'" stroke-width="1.2"/>'
const text=(x,y,t,s=28,c=ink,anchor='start',ls=2,font='Songti SC, STSong, STHeiti')=>'<text x="'+x+'" y="'+y+'" font-family="'+font+'" font-size="'+s+'" letter-spacing="'+ls+'" text-anchor="'+anchor+'" fill="'+c+'">'+t+'</text>'
const logo=(x,y)=>`<g transform="translate(${x},${y})" fill="none" stroke="${gold}" stroke-width="1.75" stroke-linecap="round">
<path d="M0 -30 Q-2 -22 -11 -24 Q-18 -26 -22 -19 Q-28 -20 -30 -12 Q-36 -7 -31 -2 Q-18 -5 -2 12 C-2 23 -9 31 -4 33"/>
<path d="M0 -30 Q2 -22 11 -24 Q18 -26 22 -19 Q28 -20 30 -12 Q36 -7 31 -2 Q18 -5 -2 12"/>
<path d="M-1 11 Q-7 -3 -29 -11 M-1 11 Q-7 -9 -22 -18 M-1 11 Q-4 -11 -11 -23 M-1 11 L0 -26 M-1 11 Q7 -3 29 -11 M-1 11 Q7 -9 22 -18 M-1 11 Q4 -11 11 -23"/>
<circle cx="-2" cy="15" r="4" fill="${red}" stroke="none"/></g>`

export async function panel(file,title,label,number,width,height,cols,tiles,sep=13){
 const rows=Math.ceil(tiles.length/cols)
 const top=137,margin=32,footer=73,stride=height+footer+sep
 const W=margin*2+cols*width+(cols-1)*sep,H=top+rows*stride-sep+10
 const layers=[]
 let art=logo(67,70)+text(126,94,'八重',60,ink,'start',12)+line(293,47,293,101,gold)+text(334,87,title,34,ink,'start',4)
 art+=text(W-margin-90,85,'YAE    /    '+label,23,sub,'end',3,'Georgia, Times')+line(W-margin-69,67,W-margin-69,87,gold)+text(W-margin,86,number,26,red,'end',3,'Georgia, Times')
 for(const [i,[image,title,sign,fit='cover']] of tiles.entries()){
  const left=margin+(i%cols)*(width+sep), y=top+Math.floor(i/cols)*stride
  const s=sharp(image).resize(width,height,{fit,position:'centre',background:paper})
  layers.push({input:await s.png().toBuffer(),left,top:y})
  const gy=y+height+38
  art+='<path d="M'+(left+10)+' '+(gy-10)+'l6 10-6 10-6-10z" fill="'+gold+'"/>'+text(left+31,gy+10,title,width<460?22:27,ink,'start',2)
  art+=text(left+width-6,gy+9,sign,width<460?15:21,sub,'end',1,'Helvetica Neue, sans-serif')
 }
 const overlay=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${art}</svg>`)
 layers.push({input:overlay,top:0,left:0})
 const out=sharp({create:{width:W,height:H,channels:3,background:paper}}).composite(layers)
 if(file.endsWith('.jpg'))await out.jpeg({chromaSubsampling:'4:4:4',quality:94}).toFile(file)
 else await out.png().toFile(file)
 console.log(file,W,H)
}
