// Which approved face speaks each story line. The busts are cut out of the
// single-expression paintings in design/characters/<name>/studies (E01–E08).
// A line that is not listed keeps its speaker's calm face.
const faces={
  fujino:{
    confused:['内啥，大叔？','啊啦？大叔你认识我家老头子？','所以……您是哪位……？','她好像叫……叫……','刚才他是不是喊了一个名字？','好像在哪里听过？',
      '在哪里听到过来着？','你知道还有什么办法进去吗？','明明我遇见你的时候，那扇门还开着呢……','更怪的是，等我折回兵营，里面竟然冒出了魔物。'],
    shock:['诶？你还认识我？！','噢……噢噢噢……！','哈？那你要怎么进？你要——','重藏，等一下！你把弩炮卸下来干什——','……你倒是先说一声啊！'],
    remorse:['……你叫啥来着？','开个玩笑，看来得想想别的办法了……'],
    laugh:['哈哈哈哈哈哈哈！'],
    relief:['好险，好险……','原来是岩城叔叔！','嗯！完全没印象！','对对对！！就是这个！','那不重要！ 快去告诉大叔吧！','喂~ 大叔！',
      '我们打听到你在找的那谁的消息了哟~','我提着剑一路往回赶，生怕你已经让魔物给生吞了……哈哈哈哈！','……也好。我陪你去吧，说不定城门这会儿又开了呢！']
  },
  juzo:{
    listen:['……如果没弄错的话，应该就是这儿了吧……','……一、二、三。嘿，里头的铁锤一落，这块砖就往外蹦。王家工坊还没停炉哪。','嗯？','银绫……嗯……','这名字……','嗯……'],
    impatient:['……可恶！宗介那小子死哪里去了？！','什么大叔？！没大没小的！ 等等……','好了好了，该干啥干啥去！','别妨碍我找人！','干啥？','不是说了不要打扰我了吗！',
      '又是哪个小子把正门的闸放下来了……唉，得顺着西边那排火盆，绕去擂鼓阶摇绞盘喽。'],
    focus:['……狮首，重剑镇夜……','你小子是九条家的？正辰是你什么人？'],
    surprise:['你小子该不会是藤乃吧？！','哈？','什么！你们见到宗介了？！','他在哪儿？！','那小子怎么进城了？！','难不成是他关的城门？！'],
    laugh:['什么话！你小的时候我还抱过你呢！','然后你当着大家面把尿尿我手上了！哈哈哈哈哈哈！','小丫头已经长这么高了！ 哈哈哈哈！'],
    sure:['我是你岩城叔叔啊。','有印象吗？','也是，抱你的时候你屁大一点，有印象才怪！','办法？哼！','啊？哦，忘了。进吧，脚底下当心。'],
    decision:['进城而已，有什么难得！','进工坊？这儿就有道门。当年还是我带人砌上的。']
  },
  akari:{laugh:['哦哦哦！真不愧是小凝！']},
  yinling:{
    sad:['我要找……哥哥……','我想……想不起来了……'],
    surprise:['……我昏过去多久了？'],
    smile:['我……休息好了。谢谢你，藤乃。','前辈好。'],
    speechless:['……','……并没有藤乃姐演的这么夸张。'],
    determined:['我要去城门看看。总觉得……城里有什么在召唤我。','大叔，外城门从里面闩住了。你知道怎么进工坊吗？']
  }
}
const face=new Map(Object.entries(faces).flatMap(([who,by])=>
  Object.entries(by).flatMap(([mood,lines])=>lines.map(line=>[who+line,who+'-'+mood]))))

export const portraitLines=Object.entries(faces).flatMap(([who,by])=>Object.values(by).flat().map(line=>[who,line]))
export const storyPortrait=(who,zh)=>face.get(who+zh)||who+'-calm'
// Fujino stays beside Yinling while others talk. Hold the face of her latest
// line, so Back and Continue always agree.
export function companionPortrait(pages,i,who='fujino'){
  const at=pages.findLastIndex(([voice],n)=>n<=i&&voice===who)
  const line=pages[at]||pages.find(([voice])=>voice===who)
  return storyPortrait(who,line?.[1])
}

// Every named companion's expression busts shipped for dialogue/practice use.
export const portraitSets={
  yinling:['calm','smile','laugh','surprise','sad','speechless','determined'],
  fujino:['calm','confused','pain','sorrow','guarded','shock','remorse','relief','laugh'],
  juzo:['calm','sure','listen','impatient','decision','focus','surprise','laugh'],
  akari:['grin','calm','wink','focused','startled','irritated','hurt','laugh'],
  tsubaki:['calm','confused','pain','sorrow','guarded','shock','remorse','relief'],
  mifuyu:['calm','confused','pain','sorrow','guarded','shock','remorse','relief'],
  yae:['calm','confused','pain','sad','guard','shock','regret','smile'],
  yayoi:['calm','listen','focus','startled','frown','hurt','sad','smile'],
  sosuke:['calm','smile','laugh','surprise','sad','guarded','focused','pain']
}
