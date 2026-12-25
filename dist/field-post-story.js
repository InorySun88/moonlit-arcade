// The fourth column is a stage cue, never a player's subtitle.
export const fieldPostMeeting=[
  ["juzo","……如果没弄错的话，应该就是这儿了吧……","If I have this right… this should be the spot…"],
  ["juzo","……可恶！宗介那小子死哪里去了？！","Blast it! Where’s that boy Sosuke got to?!"],
  ["fujino","内啥，大叔？","Um, excuse me, mister?"],
  ["juzo","嗯？","Hm?"],
  ["juzo","……狮首，重剑镇夜……","A lion’s head… and the greatsword Nightwarden…"],
  ["juzo","你小子是九条家的？正辰是你什么人？","Kid, are you a Kujo? What’s Masatatsu to you?","appraise"],
  ["fujino","啊啦？大叔你认识我家老头子？","Oh? You know my old man?"],
  ["juzo","什么大叔？！没大没小的！ 等等……","“Mister”?! Show a little respect! Wait…"],
  ["juzo","你小子该不会是藤乃吧？！","You wouldn’t be Fujino, would you?!"],
  ["fujino","诶？你还认识我？！","Huh? You know me too?!"],
  ["juzo","什么话！你小的时候我还抱过你呢！","Know you? I held you when you were little!"],
  ["juzo","然后你当着大家面把尿尿我手上了！哈哈哈哈哈哈！","And you peed all over my hand in front of everyone! Hahahaha!"],
  ["juzo","小丫头已经长这么高了！ 哈哈哈哈！","Look how tall you’ve grown, kid! Hahahaha!"],
  ["fujino","所以……您是哪位……？","So… who are you, exactly?"],
  ["juzo","我是你岩城叔叔啊。","It’s me. Your Uncle Iwaki."],
  ["juzo","有印象吗？","Ring a bell?"],
  ["fujino","噢……噢噢噢……！","Oh… Ohhh…!"],
  ["fujino","原来是岩城叔叔！","Uncle Iwaki!"],
  ["fujino","嗯！完全没印象！","Nope! Don’t remember you at all!"],
  ["juzo","……","…"],
  ["yinling","……","…"],
  ["juzo","也是，抱你的时候你屁大一点，有印象才怪！","Fair enough. You were knee-high to a grasshopper. As if you’d remember!"],
  ["juzo","那这家伙又是谁？","So who’s this, then?"],
  ["fujino","哦，她啊。","Oh, her?"],
  ["fujino","她是我捡回来的。","I picked her up."],
  ["juzo","哈？","You what?"],
  ["fujino","发现这家伙时，她昏倒在了城门口。","She’d passed out at the castle gate when I found her."],
  ["fujino","总不能放着不管吧。我就把她抱来地下室了","Couldn’t just leave her there. I carried her down to the cellar."],
  ["fujino","她好像叫……叫……","I think she said her name was… was…"],
  ["fujino","……你叫啥来着？","…What was your name again?"],
  ["yinling","银绫。……我叫银绫。","Yinling. …My name is Yinling."],
  ["juzo","银绫……嗯……","Yinling… Hmm…"],
  ["juzo","这名字……","That name…"],
  ["juzo","嗯……","Hmm…"],
  ["juzo","没听过。","Never heard it."],
  ["juzo","好了好了，该干啥干啥去！","All right, all right. Off with you, both of you!"],
  ["juzo","别妨碍我找人！","Let me get on with finding him!"]
]

// Even on a gate-first visit the party hears Sosuke's name. Only characters
// who have met Juzo can recognise why the name matters.
export const gateShouts=[
  ["unknown","可恶！ 站住！！！","Damn it! Stop right there!","pursuit"],
  ["unknown","站住！！！","Stop!"],
  ["unknown","可恶！！宗介这家伙！！！","Damn that Sosuke!"]
]

export const gatePursuit=[
  ["fujino","城门，果然还是关着啊。","The gate’s still shut. Just as I thought."],
  ["fujino","要不你踩我剑上，我把你扔进去？","How about you stand on my sword and I toss you over?"],
  ["fujino","哈哈哈哈哈哈哈！","Hahahahaha!"],
  ["fujino","开个玩笑，看来得想想别的办法了……","Kidding. Looks like we’ll need another way in…"],
  ...gateShouts
]

export const gateRecognition=[
  ["fujino","刚才他是不是喊了一个名字？","Did he just shout someone’s name?"],
  ["fujino","好像在哪里听过？","Where have I heard it before?"],
  ["yinling","……宗介。","…Sosuke."],
  ["fujino","对对对！！就是这个！","Yes, yes! That’s it!"],
  ["fujino","在哪里听到过来着？","Where did we hear it again?"],
  ["fujino","是刚才岩城前辈在找的人。","He’s the one Mr. Iwaki was looking for.","sigh"],
  ["fujino","哦哦哦！真不愧是小凝！","Ooh! I knew you’d get it, Ning!"],
  ["yinling","……是银绫。","…It’s Yinling."],
  ["fujino","那不重要！ 快去告诉大叔吧！","Never mind that! Come on, let’s tell the old man!"]
]

export const returnToPost=[
  ["fujino","喂~ 大叔！","Hey, mister!"],
  ["juzo","干啥？","What?"],
  ["juzo","不是说了不要打扰我了吗！","Didn’t I tell you not to bother me?"],
  ["yinling","前辈好。","Hello, sir."],
  ["fujino","我们打听到你在找的那谁的消息了哟~","We heard something about that fellow you’re looking for."],
  ["juzo","什么！你们见到宗介了？！","What! You saw Sosuke?!"],
  ["juzo","他在哪儿？！","Where is he?!"],
  ["fujino","那倒没有。不过刚才城门口听到城内有人大喊着“可恶~宗介~~”然后就追远了。","Not quite. At the gate we heard someone inside hollering, “Daaamn you, Sosukeee!” Then off he went."],
  ["yinling","……并没有藤乃姐演的这么夸张。","…He wasn’t quite as dramatic as Fujino makes it sound."],
  ["juzo","那小子怎么进城了？！","What’s that boy doing in the city?!"],
  ["juzo","难不成是他关的城门？！","Don’t tell me he was the one who barred the gate!"],
  ["fujino","所以你也要进城吗？","So you’re going in too?"],
  ["fujino","你知道还有什么办法进去吗？","Do you know another way in?"],
  ["juzo","办法？哼！","Another way? Hmph!"],
  ["juzo","进城而已，有什么难得！","It’s only a city. How hard can it be?"],
  ["fujino","哈？那你要怎么进？你要——","Huh? So how are you getting in? You’re going to—"],
  ["fujino","重藏，等一下！你把弩炮卸下来干什——","Juzo, wait! Why are you unslinging that ballista—"]
]

// Accessibility captions accompany the real, off-camera action only; they
// are never speaker pages. The wall itself still changes on bolt impact.
export function volleyCaption(shot,breached,t){
  if(!shot?.offscreen)return ''
  if(breached)return t('The north wall gives way','北墙崩塌')
  if(shot.flight)return t('Bolt away!','弩炮发射！')
  return shot.t<2?t('Juzo winds the ballista','重藏拉紧弩弦'):t('Juzo takes aim at the crack','重藏瞄准墙缝')
}
