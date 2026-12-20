/* Ending variants: how the life reached its winning strength %r. 10 postcards × 3 = 30 per world.
 * single = moments 2–5 all chose it (%c = moment-2 pick); destined = the final pick went elsewhere but it still
 * led (%c = final pick); longway = strayed in moments 2–4, then the finale came back (%c = first stray pick). */
(()=>{"use strict";
const names={single:["一心一意","Single-Hearted"],destined:["水到渠成","Already Decided"],longway:["绕路而归","The Long Way Round"]};
const W={
 maldives:{
  single:["从「%c」开始，你的每一个选择都给了%r。海浪记住了这份专一：岛上的人说，潮水每天会在你门前多停留一会儿。","From “%c” on, every choice you made went to %r. The tide remembered: islanders say it lingers at your door a little longer each day."],
  destined:["哪怕最后你选了「%c」，这一生攒下的%r早已替你决定了方向。海风只是轻轻把你送到了它早就知道的地方。","Even when you ended on “%c”, the %r you had built had already chosen your direction. The sea breeze simply carried you where it already knew you'd go."],
  longway:["你在「%c」那一刻绕了个弯，最后还是回到了%r。那次绕路成了你最爱讲的故事，连海豚都听过。","You took a detour at “%c”, and still came home to %r. That detour became your favorite story; even the dolphins have heard it."]},
 paris:{
  single:["从「%c」起，你的每一个选择都给了%r。塞纳河边的旧书商说，他第一次见到有人把一座城市读得这么专心。","From “%c” on, every choice you made went to %r. The old bookseller by the Seine says he has never seen anyone read a city so devotedly."],
  destined:["最后你选了「%c」，可巴黎早已从你攒下的%r里读出了答案。街角的钢琴替你弹完了那句没说出口的话。","You ended on “%c”, but Paris had already read the answer in the %r you built. A street-corner piano finished the sentence you never said."],
  longway:["你在「%c」那一次跑了题，最后还是回到了%r。巴黎偏偏最爱这一次跑题，把它印在了你的街角明信片上。","You wandered off at “%c”, and still came back to %r. Paris loved that wander most and printed it on your street-corner postcard."]},
 tokyo:{
  single:["从「%c」开始，你的每一步都押在%r上，从没回头。后台的人后来都说：那一晚你不是在演出，是在下定决心。","From “%c” on, you bet every move on %r and never looked back. Backstage they still say you weren't performing that night; you were deciding."],
  destined:["最后一刻你选了「%c」，可你一路攒下的%r早已改写了今晚的剧本。幕后的人这才发现，结局从来不在他们手里。","At the last moment you chose “%c”, but the %r you had built had already rewritten tonight's script. Backstage, they finally saw the ending was never theirs."],
  longway:["你在「%c」那一刻换了打法，最后还是回到了%r。正是这一步，让幕后的人再也猜不透你的下一首。","You switched tactics at “%c”, and still came back to %r. That one move is why nobody backstage can guess your next song."]},
 amalfi:{
  single:["从「%c」起，你的每一个选择都给了%r。柠檬园的老园丁说，这样一心一意过日子的人，夏天会多给一个月。","From “%c” on, every choice you made went to %r. The old lemon gardener says summer gives an extra month to anyone who lives that wholeheartedly."],
  destined:["最后你选了「%c」，可这个夏天早就被你攒下的%r填满了。海岸线笑着说：不用急，你早就到了。","You ended on “%c”, but this summer was already full of the %r you had gathered. The coastline laughed: no hurry, you arrived long ago."],
  longway:["你在「%c」那天换了心情，最后还是回到了%r。海岸线把那一天折成了一只纸船，至今还在港口漂着。","You changed mood at “%c”, and still drifted back to %r. The coast folded that day into a paper boat; it still floats in the harbor."]},
 iceland:{
  single:["从「%c」起，你的每一个选择都给了%r。极光好像认出了你，每次出现都先在你头顶停一停。","From “%c” on, every choice you made went to %r. The aurora seems to know you now; it always pauses above you first."],
  destined:["哪怕最后你选了「%c」，这一生攒下的%r早已在夜空里写好了答案。极光只是把它照亮了一会儿。","Even when you ended on “%c”, the %r you had built had already written the answer across the sky. The aurora only lit it up for a while."],
  longway:["你在「%c」那一刻偏离了一下，最后还是回到了%r。那一小段弯路，后来成了小屋客人每年冬天都想听的故事。","You strayed at “%c”, and still came back to %r. That little detour became the story the cabin guests ask for every winter."]},
 swiss:{
  single:["从「%c」起，你的每一个选择都给了%r。列车长为你在时刻表上加了一站，名字就叫「始终如一」。","From “%c” on, every choice you made went to %r. The conductor added a stop to the timetable for you, named Steadfast."],
  destined:["最后你选了「%c」，可这列火车早已按你攒下的%r铺好了轨道。终点站的灯，提前为你亮了。","You ended on “%c”, but the train had already laid its tracks by the %r you built. The lights at the last station were on before you arrived."],
  longway:["你在「%c」那一站下错了车，最后还是回到了%r。那一站的雪景，后来印在了这条线的每一张车票上。","You stepped off at the wrong stop at “%c”, and still found your way back to %r. That stop's snowscape is now printed on every ticket of the line."]},
 moon:{
  single:["从「%c」起，你的每一个选择都给了%r。月球的低重力让心意也变轻了，却从没飘走。","From “%c” on, every choice you made went to %r. Low gravity made your heart lighter, but it never drifted away."],
  destined:["最后你选了「%c」，可月亮早已顺着你攒下的%r改好了轨道。你只是轻轻一跳，就落在了该去的地方。","You ended on “%c”, but the Moon had already bent its orbit to the %r you built. One gentle hop, and you landed where you belonged."],
  longway:["你在「%c」那一刻轻轻弹向别处，最后还是回到了%r。那一跳留下的脚印，成了月面上最受欢迎的打卡点。","You bounced elsewhere at “%c”, and still floated back to %r. The footprint from that hop is now the Moon's most popular photo spot."]},
 monday:{
  single:["从「%c」起，你的每一个选择都给了%r。这个星期一被你过得太专心，日历干脆决定以后每周都多给一个。","From “%c” on, every choice you made went to %r. You lived this Monday so wholeheartedly that the calendar decided to add an extra one every week."],
  destined:["最后你选了「%c」，可这个星期一早就被你攒下的%r说服了。连闹钟都决定今天不响。","You ended on “%c”, but this Monday had already been won over by the %r you built. Even the alarm clock decided not to ring today."],
  longway:["你在「%c」那一刻拐了个弯，最后还是回到了%r。那个弯后来被做成了城里最受欢迎的滑梯。","You swerved at “%c”, and still came back to %r. That swerve was later turned into the city's most popular slide."]}
};
for(const [id,v] of Object.entries(W))for(const k of Object.keys(names))
 if(!Array.isArray(v[k])||v[k].length!==2||!v[k].every(s=>typeof s==="string"&&s.includes("%c")&&s.includes("%r")))throw Error("Bad variant "+id+"/"+k);
window.ELSEWHERE_VARIANTS={names,worlds:W,kinds:["single","destined","longway"]};
})();
