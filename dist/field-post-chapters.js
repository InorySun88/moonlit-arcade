// Inory's revised chapters 01–02 at the Field Post. Cues drive the scene;
// they are not characters and are never printed as spoken dialogue.
export const postChapters={
  after:[
    ['yinling','……','…','dust'],
    ['fujino','……','…'],
    ['juzo','哼哼~ 怎么样？','Heh. Well?','look'],
    ['fujino','……这是正常人脑子能想出来的吗？！','…Who in their right mind would think of doing that?!'],
    ['juzo','叽里咕噜说啥呢！','What are you mumbling about?!'],
    ['juzo','就问进没进去吧！','Did it get us in or didn’t it?!'],
    ['fujino','这后面是哪里？','What’s back there?','point'],
    ['juzo','进去看看不就知道了。','Go in and see for yourself.'],
    ['juzo','不过，按位置来说……','Still, judging by where we are…'],
    ['juzo','应该是王家工坊吧。','It’s probably the Royal Workshop.'],
    ['juzo','里面似乎貌似也有魔物……要来了！','Sounds like there might be monsters in there, too… Here they come!']
  ],
  recovery:[
    ['juzo','你俩……不赖嘛！','You two… Not bad!'],
    ['juzo','自保能力还是有的。','Seems you can hold your own.'],
    ['juzo','特别是你，这刀法，颇有几分雨宫朔夜的味道。','Especially you. Your swordplay reminds me of Amamiya Sakuya.'],
    ['yinling','！！！！！','!!!!!'],
    ['yinling','……雨宫……是谁？','…Amamiya… Who is that?'],
    ['yinling','……头……想不起来……！','…My head… I can’t remember…!','pain'],
    ['fujino','……不像是装出来的。','…I don’t think she’s faking it.'],
    ['fujino','而且……难怪我觉得熟悉。','And… no wonder it looked familiar.'],
    ['fujino','竟然是那个魔女……','Of all people… that witch…'],
    ['fujino','等下，不应该啊？','Wait, that can’t be right.'],
    ['fujino','她不是——','Isn’t she—'],
    ['juzo','藤乃！','Fujino!'],
    ['juzo','不要多嘴。','Not another word.'],
    ['fujino','……好的。','…Okay.'],
    ['fujino','那这家伙——拿她怎么办？','Then what do we… what do we do about her?'],
    ['juzo','你先跟着保护她吧。','Stay with her for now. Keep her safe.'],
    ['fujino','大叔你呢？','What about you, old man?'],
    ['juzo','我先走一步，必须先找到宗介……！','I’m going on ahead. I have to find Sosuke first…!'],
    ['fujino','我们也进去调查吧。','Let’s go inside and have a look, too.','depart',[{actor:'juzo',action:'leave'}]],
    ['fujino','城里……有你在意的人，不是吗？','There’s someone in the city… someone you care about, isn’t there?']
  ],
  token:[
    ['fujino','说起来你刚才发动了重藏的掩护攻击吧。','By the way, you called on Juzo for a covering attack back there, didn’t you?'],
    ['fujino','拿去，这是我的助战令。','Here. Take my assist token.'],
    // Player-facing help in the system UI. Don't present the author's drafting note as a line of dialogue.
    ['help','武器牌命中敌人可以积攒助战槽。槽满后，选择已获得的助战者，点「助战」发动连段。结束后由银绫继续当前回合。',
      'Hit enemies with weapon cards to charge the assist gauge. When it is full, choose an available ally and tap Assist to start their combo. Yinling then continues her turn.','grant']
  ]
}
export const postCue={
  dust:['尘土散开，墙上露出通往左侧工坊的缺口。','The dust clears, revealing a breach leading to the workshop on the left.'],
  look:['两人看看墙洞，又看看若无其事的重藏。','They look from the hole in the wall to an unruffled Juzo.'],
  point:['藤乃指向墙洞。','Fujino points to the breach.'],
  pain:['银绫蹲下抱头。','Yinling crouches, clutching her head.'],
  depart:['藤乃摊开双手。','Fujino spreads her hands.'],
  departStill:['重藏穿过墙洞离开。藤乃摊开双手。','Juzo heads out through the breach. Fujino spreads her hands.'],
  grant:['获得助战令：藤乃。','Assist token received: Fujino.']
}
export const chapterScene=s=>Object.hasOwn(postChapters,s)
