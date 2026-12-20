/* Ending variants: the shape of moments 2–4 gives every ending one of three variants.
 * steady = all three picks the same strength (%c = moment-2 pick, %r = that strength);
 * lean = two the same (%c = the odd pick, %r = the repeated strength); every = all different (%c = moment-3 pick). */
(()=>{"use strict";
const names={steady:["一心一意","Single-Hearted"],lean:["心有所偏","Leaning Heart"],every:["五彩斑斓","Every Color"]};
const W={
 maldives:{
  steady:["从「%c」开始，你三次都选了%r。海浪记住了这份专一：岛上的人说，潮水每天会在你门前多停留一会儿。","From “%c” on, you chose %r three times. The tide remembered: islanders say it lingers at your door a little longer each day."],
  lean:["你大多追随%r，只在「%c」那一刻换了方向。那次绕路成了你最爱讲的故事，连海豚都听过。","You mostly followed %r, turning aside only at “%c”. That detour became your favorite story; even the dolphins have heard it."],
  every:["三幕里你各尝了一种滋味，「%c」正好在中间。于是这片海为你学会了三种颜色：清晨粉、午后蓝、夜里银。","You tasted a different joy in each moment, with “%c” in the middle. So the sea learned three colors for you: dawn pink, noon blue, night silver."]},
 paris:{
  steady:["从「%c」起，你一连三次选了%r。塞纳河边的旧书商说，他第一次见到有人把一座城市读得这么专心。","From “%c” on, you chose %r three times in a row. The old bookseller by the Seine says he has never seen anyone read a city so devotedly."],
  lean:["你的心大多偏向%r，只有「%c」那一次跑了题。巴黎偏偏最爱这一次跑题，把它印在了你的街角明信片上。","Your heart leaned toward %r, wandering off only at “%c”. Paris loved that wander most and printed it on your street-corner postcard."],
  every:["三幕三种心情，「%c」夹在中间。你的巴黎因此不是一种颜色，而是一整盒马卡龙。","Three moments, three moods, with “%c” in between. Your Paris was never one color; it was a whole box of macarons."]},
 tokyo:{
  steady:["从「%c」开始，你三次押注%r，从没回头。后台的人后来都说：那一晚你不是在演出，是在下定决心。","From “%c” on, you bet on %r three times and never looked back. Backstage they still say you weren't performing that night; you were deciding."],
  lean:["你一路靠着%r，唯独在「%c」那一刻换了打法。正是这一步，让幕后的人再也猜不透你的下一首。","You ran on %r, switching tactics only at “%c”. That one move is why nobody backstage can guess your next song."],
  every:["三幕三种打法，「%c」在正中间。没人能用一个词概括你，这正是你最安全的地方。","Three moments, three tactics, with “%c” at the center. No one can sum you up in one word, and that is exactly where you are safest."]},
 amalfi:{
  steady:["从「%c」起，你三次都选了%r。柠檬园的老园丁说，这样一心一意过日子的人，夏天会多给一个月。","From “%c” on, you chose %r three times. The old lemon gardener says summer gives an extra month to anyone who lives that wholeheartedly."],
  lean:["你大多随着%r走，只在「%c」那天换了心情。海岸线把那一天折成了一只纸船，至今还在港口漂着。","You mostly drifted with %r, changing mood only at “%c”. The coast folded that day into a paper boat; it still floats in the harbor."],
  every:["三幕里你每次都换一种快乐，「%c」在中间。你的阿马尔菲夏天于是有了三种香气：柠檬、海盐和晚风。","You chose a different pleasure each time, with “%c” in the middle. So your Amalfi summer has three scents: lemon, sea salt and evening wind."]},
 iceland:{
  steady:["从「%c」起，你三次都选了%r。极光好像认出了你，每次出现都先在你头顶停一停。","From “%c” on, you chose %r three times. The aurora seems to know you now; it always pauses above you first."],
  lean:["你大多追随%r，只在「%c」那一刻偏离了一下。那一小段弯路，后来成了小屋客人每年冬天都想听的故事。","You mostly followed %r, straying only at “%c”. That little detour became the story the cabin guests ask for every winter."],
  every:["三幕三种心情，「%c」正好在中间。于是你的冰岛夜空不止绿色，还多了一抹粉和一抹紫。","Three moments, three moods, with “%c” in the middle. So your Icelandic sky is not only green, but streaked with pink and violet."]},
 swiss:{
  steady:["从「%c」起，你三次都选了%r。列车长为你在时刻表上加了一站，名字就叫「始终如一」。","From “%c” on, you chose %r three times. The conductor added a stop to the timetable for you, named Steadfast."],
  lean:["你一路偏爱%r，只在「%c」那一站下错了车。可那一站的雪景，后来印在了这条线的每一张车票上。","You mostly favored %r, stepping off at the wrong stop only at “%c”. That stop's snowscape is now printed on every ticket of the line."],
  every:["三幕里你每次都换一节车厢，「%c」在中间。整列阿尔卑斯快车被你坐成了一道彩虹。","You changed carriages every moment, with “%c” in the middle, and turned the whole Alpine Express into a rainbow."]},
 moon:{
  steady:["从「%c」起，你三次都选了%r。月球的低重力让心意也变轻了，却从没飘走。","From “%c” on, you chose %r three times. Low gravity made your heart lighter, but it never drifted away."],
  lean:["你大多跟着%r，只在「%c」那一刻轻轻弹向别处。那一跳留下的脚印，成了月面上最受欢迎的打卡点。","You mostly followed %r, bouncing elsewhere only at “%c”. The footprint from that hop is now the Moon's most popular photo spot."],
  every:["三幕三种轨道，「%c」在中间。地球上的人抬头看，说今晚的月亮像打翻了的调色盘。","Three moments, three orbits, with “%c” in the middle. People on Earth looked up and said tonight's Moon looked like a spilled paint palette."]},
 monday:{
  steady:["从「%c」起，你三次都选了%r。这个星期一被你过得太专心，日历干脆决定以后每周都多给一个。","From “%c” on, you chose %r three times. You lived this Monday so wholeheartedly that the calendar decided to add an extra one every week."],
  lean:["你大多追着%r，只在「%c」那一刻拐了个弯。那个弯后来被做成了城里最受欢迎的滑梯。","You mostly chased %r, swerving only at “%c”. That swerve was later turned into the city's most popular slide."],
  every:["三幕三种荒唐，「%c」在中间。这个星期一于是同时拥有了三种天气：晴天、棉花糖雨和会唱歌的风。","Three moments, three kinds of nonsense, with “%c” in the middle. So this Monday got three weathers at once: sunshine, marshmallow rain and a wind that sings."]}
};
for(const [id,v] of Object.entries(W))for(const k of Object.keys(names))
 if(!Array.isArray(v[k])||v[k].length!==2||!v[k].every(s=>typeof s==="string"&&s.includes("%c")&&(k==="every"||s.includes("%r"))))throw Error("Bad variant "+id+"/"+k);
window.ELSEWHERE_VARIANTS={names,worlds:W,kinds:["steady","lean","every"]};
})();
