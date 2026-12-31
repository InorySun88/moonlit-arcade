// Draft wording, confined to the plot approved 2026-12-31.
// The cues are nonverbal runtime instructions, never display as character lines.
// These warning pages must be readable before any camera action can move
// the party or apply terrain damage. The player advances from the warning
// into the existing cue; its completion resumes the following page.
export const workshopBeforeCue=new Set(['royal-tremor','distant-warning','diverge','front-gate-impact','cooperative-rescue'])
export const workshopScenes={
 'royal-fall':[
  ['fujino','小心！','Look out!','royal-tremor'],
  ['yinling','重藏大叔呢？！','Where’s Juzo?!'],
  ['fujino','他才进去没多久……就在附近找找！','He can’t have got far… Let’s look around!']
 ],
 'juzo-rescue':[
  ['juzo','喂——！这儿！','Hey! Over here!','juzo-under-rubble'],
  ['fujino','大叔！抓住我的手，我把你拉上来。','Juzo! Grab my hand. I’ll pull you up.','cooperative-rescue'],
  ['yinling','大叔，没受伤吧？','Are you hurt?'],
  ['juzo','还好，没伤着。就是地面塌了，爬不上来。','I’m all right. The floor collapsed, and I couldn’t climb out.'],
  ['fujino','刚才到底怎么回事？','What happened back there?'],
  ['juzo','我哪知道！好端端的，突然就塌了。','How should I know? It all came down out of nowhere.'],
  ['fujino','先找条路出去吧。上面说不定能看见正门。','First, let’s find a way out. We might see the main gate from above.']
 ],
 'royal-exit':[
  ['fujino','糟了，正门也塌了。','Oh no. The main gate’s come down, too.','show-collapsed-gate'],
  ['yinling','那边……好像还能过去。','Over there… I think there’s still a way through.','show-rubble-exit']
 ],
 'plaza-sighting':[
  ['fujino','……这是怎么回事？','…What happened here?','plaza-view'],
  ['yinling','树后面……有东西。','Behind that tree… Something’s there.','moonbreaker-view']
 ],
 'direct-road-strike':[
  ['fujino','前面的路断了！','The road ahead is gone!','show-first-impact'],
  ['juzo','……宗介？！','…Sosuke?!','distant-duel'],
  ['juzo','啧……得绕过去。','Tch… We’ll have to go around.']
 ],
 'party-strike':[
  ['sosuke','躲开！','Get clear!','distant-warning'],
  ['fujino','小心！','Look out!','diverge'],
  ['fujino','大叔！','Juzo!','crater-separation'],
  ['juzo','我去帮宗介！占星工坊那边有个入口，我知道怎么走。','I’m going to help Sosuke! I know a way in through the Observatory.'],
  ['juzo','藤乃，你带她想办法绕过来！','Fujino, bring her around another way!','eastward-departure'],
  ['fujino','……走！我们跟上。','…Come on! Let’s follow him.']
 ],
 'astrology-front-strike':[
  ['fujino','又来了！','Here it comes again!','front-gate-impact'],
  ['yinling','门也被堵住了……','The entrance is blocked now, too…'],
  ['fujino','银绫，看那边。','Yinling, look over there.','point-actual-slope'],
  ['fujino','王家工坊塌下来的石头……一路堆到了外城墙下面。','The rubble from the Royal Workshop… It reaches right up to the outer wall.'],
  ['fujino','咱们从那儿上城墙，再从另一边跳到占星工坊去！','Let’s climb onto the wall from there, then jump down to the Observatory on the other side!']
 ],
 'wall-guard-before':[
  ['fujino','前面有魔物！小心！','There’s a monster ahead! Be careful!']
 ],
 'wall-guard-dialogue':[
  ['fujino','走吧。城墙就在前面。','Let’s go. The wall is just ahead.']
 ],
 'wall-duel':[
  ['yinling','那是……','Is that…','watch-sosuke'],
  ['fujino','宗介……！','Sosuke…!','gale-burst'],
  ['yinling','……它还站着。','…It’s still standing.','moonbreaker-resists'],
  ['fujino','连这一招也……','Even that wasn’t enough…']
 ]
}
