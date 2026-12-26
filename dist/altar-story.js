// Stable script positions are also saved on disk. Column four is for the game only:
// false executes a cue without a page; a text pair shows just the player-facing part.
export const altarTitle=["第一章：圣像前的约定","Chapter One: A Promise at the Statue"]
export const altarScript=[
  ["scene","战斗结束。","The battle is over.",false],
  ["fujino","好险，好险……","That was close…"],
  ["fujino","刚才伤着没有？要不要先歇一会儿？","Did you get hurt? Want to rest a little?"],
  ["camera","镜头转向沉钟葬堂里的白翼圣像。","The view turns to the white-winged statue in the Chapel of the Fallen Bell.",false],
  ["fujino","看，那就是圣像。走近些，向它祈祷，就能恢复体力了。","See that statue? If you go up to it and pray, you’ll get your strength back."],
  ["fujino","要是在冒险中倒下了，等你回过神来，就会发现自己又站在上次祈祷的圣像前。","If you fall on your travels, you’ll come to at the last statue where you prayed."],
  ["fujino","很神奇吧！","Quite something, isn’t it?"],
  ["prayer","沿红毯返回沉钟葬堂，走近白翼圣像，选择「祈祷存档」。祈祷会回满生命，并把这里设为归返点。","Follow the carpet back to the chapel. Approach the white-winged statue and choose Pray · Save. Prayer restores all your HP and sets your checkpoint here."],
  ["fujino","说起来，你这么拼命地想进城，是有什么要紧的事吗？","Tell me, what’s so important in the city? You’re going to a lot of trouble to get there."],
  ["yinling","我要找……哥哥……","I have to find… my brother…"],
  ["yinling","我想……想不起来了……","I can’t… I can’t remember…"],
  ["fujino","我回去拿剑时，城门已经关上了。我喊守门的士兵开门，可没一个人应声。","When I went back for my sword, the gate was already shut. I called for the guards to open up. Not a word."],
  ["fujino","也不知道城里现在怎么样了。","I wonder how things are in the city now."],
  ["fujino","明明我遇见你的时候，那扇门还开着呢……","It was still open when I found you…"],
  ["fujino","更怪的是，等我折回兵营，里面竟然冒出了魔物。","Stranger still, when I got back to the barracks, monsters had appeared inside."],
  ["fujino","不过，它们好像到不了这儿。也许是圣像护着我们吧。","They don’t seem able to reach us here, though. Maybe the statue’s looking out for us."],
  ["fujino","我提着剑一路往回赶，生怕你已经让魔物给生吞了……哈哈哈哈！","I ran back with my sword, scared they’d already swallowed you whole… Hahahaha!"],
  ["yinling","……我昏过去多久了？","…How long was I out?"],
  ["fujino","大半天了吧？","Most of the day, I’d say."],
  ["fujino","反正进不了城，我又放心不下你，就在这儿守着了。想着等你醒了，多个同伴，说不定就多条路呢。","I couldn’t get into the city, and I didn’t like leaving you alone, so I stayed. I thought, once you woke up, maybe the two of us could find a way in."],
  ["yinling","我……休息好了。谢谢你，藤乃。","I… feel better now. Thanks, Fujino."],
  ["fujino","那你接下来打算怎么办？","So, what do you want to do now?"],
  ["yinling","我要去城门看看。总觉得……城里有什么在召唤我。","I want to see the gate. I feel like… something in the city is calling me."],
  ["fujino","……也好。我陪你去吧，说不定城门这会儿又开了呢！","…All right. I’ll go with you. Who knows? The gate might be open again by now!"],
  ["join","藤乃加入队伍。她走向银绫，两人的身影重合，藤乃渐渐隐去。","Fujino joins the party. She walks into Yinling’s silhouette and fades from view.",["藤乃加入队伍。","Fujino joins the party."]]
]
export const altarVoices={"scene":["系统行动","Scene"],"fujino":["藤乃","Fujino"],"yinling":["银绫","Yinling"],"camera":["系统行动","Scene"],"prayer":["系统行动","Scene"],"join":["系统行动","Scene"]}
export const altarPages=altarScript.flatMap(([voice,zh,en,caption,actions],step)=>
  caption===false?[]:[{step,voice,line:caption||[zh,en],...(actions?{actions}:{})}])
// Old saves can sit directly on a cue. Project forward without rewriting the save.
export const altarPageIndex=step=>altarPages.findIndex(page=>page.step>=step)
export const statueCue=altarScript.findIndex(([who])=>who==='camera')
export const prayerPage=altarScript.findIndex(([who])=>who==='prayer')
export const altarManuscript=()=>altarScript.map(([who,line])=>altarVoices[who][0]+'：'+line).join('\n')
