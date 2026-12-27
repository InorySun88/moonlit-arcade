// What each school leaves in the air. Shapes are drawn in stagecraft.js.
const m=(shape,color,second,size=.07,o={})=>({shape,color,second,size,fall:1.1,...o})
export const motifs={
  oboro:m('spark',0x86e2ff,0xffffff,.05),lotus:m('petal',0xff3d62,0xff9ab0,.08,{fall:.7}),mirror:m('shard',0xbfa2ff,0xffffff,.08,{fall:2.2}),
  twilight:m('ember',0xffc24a,0xff7a2e,.06,{fall:-.5}),swarm:m('petal',0xff62b4,0xffc1e6,.07,{fall:.4,swirl:1.6}),sleight:m('drop',0x8fc4ff,0xe9f4ff,.06,{fall:3}),
  oath:m('feather',0xffc65c,0xfff0c4,.11,{fall:.6}),zenith:m('star',0x6fdcff,0xffffff,.1,{fall:.5}),lastlight:m('ember',0xff6a3c,0xffc36b,.075,{fall:-.9}),
  forge:m('ember',0xff7a2c,0xffd27a,.085,{fall:-.7}),bells:m('spark',0xffdc75,0xffffff,.055),geode:m('shard',0x4bf0b4,0xc9ffe9,.11,{fall:3.4}),
  gale:m('leaf',0x6ff5c8,0xd5fff0,.08,{fall:.3,swirl:2.6}),relay:m('petal',0xff6191,0xffc4a8,.07,{fall:.8}),banner:m('feather',0xffcf62,0x79b8ff,.11,{fall:.6}),
  stars:m('star',0xb79bff,0xffffff,.11,{fall:.2}),falcon:m('flake',0x9ae6ff,0xffffff,.09,{fall:.6}),focus:m('drop',0x57efb2,0xd8fff0,.06,{fall:2.4}),
  briar:m('petal',0xff4672,0xffa0b4,.09,{fall:.7}),coil:m('drop',0x64caff,0xe0f6ff,.075,{fall:3.4}),storm:m('spark',0xcc8aff,0xf4e6ff,.075,{fall:.4}),
  clock:m('gear',0xffb851,0xffe9b8,.085,{fall:.9}),elixir:m('ember',0xff6189,0xffd36b,.08,{fall:-.6}),prism:m('shard',0x70f0e9,0xff9ce6,.09,{fall:1.6})
}
