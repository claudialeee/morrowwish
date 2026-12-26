// VIP Starbell RPG pull (RPG-CORE rev 3): after every won fight, a short card in order, one primary button per step:
//  1. growth animates on its own (XP bar, level, "Next Bell Talent: N XP to go");
//  2. a memory line (guardian wins and the first win);
//  3. a forced pick of 1 of 2 铃纹 Bell Talents when a talent point is waiting;
//  4. the cliffhanger / next question and a 30-60 s goal, with one Continue.
// After Windchime's last scene (harbor:H-05) a chapter card shows the twist, Skye joining and the six-bell strip.
// Existing art only (bell-sunlit.webp); text through textContent; nothing here touches the duel.
import {offers,points,pick,PATHS} from "../resonance/bell-talents.mjs?v=vip-story-45";
import {GRAN,SLOT2,SKILL1} from "./wild-loop.mjs?v=vip-letters-1";
import {LANDS as PULL_LANDS,chapterFor,chapterById,ch1Card,CH1,ENDING_SCENE,ENDINGS,endingFor,echoLine,nextEcho,ECHO_TOTAL,SKYE_END,secretLine,echoShort,secretShort,freshPages,LOCAL_CLIFF,cardFor,TOMORROW_LINE} from "./chapter-pulls.mjs?v=vip-letters-1";
import {upcoming as letterUpcoming,letterOf,showLetter,markOpened,has as hasLetter} from "../resonance/morning-letters.mjs?v=vip-letters-1";

const zh=()=>globalThis.MorrowwishI18n?.get?.()==="zh";
const tr=p=>zh()?p[0]:p[1];
const BELL=new URL("../../assets/npc/props/bell-sunlit.webp",import.meta.url).href;
/* story-1: existing painted portraits (no new art slot) */const GRAN_ART=new URL("../../assets/npc/gran-painted.webp",import.meta.url).href,SKYE_ART=new URL("../../assets/npc/qilan-painted.webp",import.meta.url).href;

// Lines (DESIGN.md §2.2: 一人一半，走散了也找得到 is the Bellkeeper's own promise; the player does not know it yet).
export const MEMORY=Object.freeze({
 first:["铃舌兽散开的一瞬，你听见一句很远的话：“一人一半，走散了也找得到。”","A far voice: “One half each, so we can always find each other.”"],
 guardian:["雾散开时，又有一小段回忆回到了铃里。","As the mist cleared, a little more memory came back into the bell."]});
export const CLIFF=Object.freeze({
 first:["「一人一半」……这句话，是谁跟我说过？","\"One half each\"… who said that to me?"],/* story build: Luna's pendant tell moved into H-04 (暮铃按住铃坠，什么也没说。) */
 guardian:["小铃又在颤了。下一座古铃，在等你回答。","The little bell trembles again. The next ancient bell is waiting for your answer."]});
export const GOAL=Object.freeze({
 harbor:["下一步：回去看看阿婆，她还在找回家的路（约 1 分钟）","Next: check on Gran, she's still looking for home (about 1 min)"],
 any:["下一步：跟着主线提示走（约 1 分钟）","Next: follow the main quest marker (about 1 min)"]});
export const CHAPTER=Object.freeze({
 title:["风铃镇 · 第一座古铃醒了","Windchime · the first ancient bell wakes"],
 twist:[["檐灯","Alder"],["这铃舌……是星铃碎掉的那一半。能带着它走出来的，只有守铃者。","This tongue… it's the broken half of the Star Bell. Only a Bellkeeper could walk out carrying it."]],
 ding:["叮——门外也响了一声。","Ding. Something outside rang too."],
 skye:[["栖蓝","Skye"],["暮铃姐姐，你的铃坠刚才也响了？","Luna, did your pendant just ring too?"]],
 luna:[["暮铃","Luna"],["……风吹的吧。","…Probably the wind."]],
 // The region-1 choice echoes in Skye's chapter line (one line per pick). She joins in H-05's own dialogue, not here.
 echo:{draw:["你陪我画的那一遍，我记住了：左转三次，看见风铃就到。","The time you drew it with me, I remembered: three lefts, then the chimes."],
  go:["你信我，我就一步都没绕——下回也一样！","You trusted me, and I didn't take one wrong turn. Next time too!"]},
 joined:["栖蓝加入了队伍！战斗里点她的头像，就能换她上场。","Skye joined your team! In a fight, tap her portrait to switch her in."],
 question:["下一座古铃在眠根林。暮铃的铃坠，为什么会回答你的铃？","The next bell is in Rootsleep. Why does Luna's pendant answer your bell?"],
 lands:[["风铃镇","Windchime"],["眠根林","Rootsleep"],["千灯城","Lantern City"],["云脊群岛","Skyspine"],["月镜书库","Moonmirror"],["星坠原","Starfall"]]/* story-1: canon order (campaign.mjs regions: harbor, forest, forge, sky, library, starfall) */});

// Skye, after the bell-room fight: hurt and refusing (director 09:38Z: the card's state wins). H-05 opens on that hurt; Alder's praise turns her, and she joins once, in H-05.
export const SKYE=Object.freeze({
 who:["栖蓝","Skye"],
 /* story-1 (director 07:46Z ruling c): no narrated intro; Gran and Skye are each met on screen, portrait, name and one line */
 gran:["阿婆","Gran"],
 hurt:["（爪子擦破了，地图也被风吹进了水里）我不去了——每次带路都绕圈，大家都笑我。","(Her paw is scraped and her map blew into the water.) I'm not coming. I always lead us in circles, and everyone laughs."],
 ask:["你要怎么做？","What do you do?"],
 picks:[{id:"draw",label:["陪栖蓝把地图重画一遍","Redraw the map with Skye"],cost:["一起画：她记住这条路","Together: she learns the way"]},{id:"go",label:["相信她，让她自己画阿婆回家的路","Trust her to draw Gran's way home alone"],cost:["放手：她自己闯，更有底气","Let go: she finds it herself"]}],/* starbell-10c row 46 (H3): each choice names what it changes; neither costs a resource */
 after:{draw:["栖蓝：……好吧。就画一遍。","Skye: …Fine. Just once."],go:["栖蓝：……你真信我？那……我试试。你别笑。","Skye: …You really trust me? Then… I'll try. Don't laugh."]}});
const hero=S=>S?.cats?.find(c=>c?.protagonist)||null;
const xpNext=l=>globalThis.State?.xpToNext?.(l)||(20+l*l*8);
// starbell-5: progression you can feel. A level-up names what grew (stats, and max HP from VIT x8 as battle.js counts it).
const STAT=[["pow",["力量","Power"]],["agi",["敏捷","Agility"]],["vit",["体力","Vitality"]]];
export function gainsOf(before,after){if(!before||!after)return [];const out=[];for(const [k,n] of STAT){const d=(after[k]|0)-(before[k]|0);if(d>0)out.push([n[0]+" +"+d,n[1]+" +"+d]);}
 const hp=((after.vit|0)-(before.vit|0))*8;if(hp>0)out.push(["生命 +"+hp,"HP +"+hp]);return out;}
export function growthOf(S,before){const h=hero(S);if(!h)return null;const level=h.level|0||1,xp=h.xp|0,next=xpNext(level),up=!!before&&level>(before.level|0);
 return {level,xp,next,left:Math.max(0,next-xp),up,from:before?.level|0||level,gains:up?gainsOf(before?.stats,h.stats):[]};}
const isGuardian=b=>!!(b?.libraryEncounter||b?.forgeState||b?.storyBoss||b?.storyEncounter);/* a wild cat in a region also carries the regional kit (regionalCombat): that is not a guardian */
const regionOf=b=>String(b?.libraryEncounter?.region||b?.regionalCombat?.region||b?._analyticsRegion||"");
// What the card shows for one won fight (pure; tested).
export function planCard(S,b,before){
 const r=S?.vipRpg||{},guard=isGuardian(b),first=!r.firstWin&&guard&&(before?.level|0||1)<=1,region=regionOf(b); // supervisor 09:10Z: the first-win memory belongs to the first guardian, not a wild cat
 const key=first?"first":guard?"guardian":null,landEnd=(chapterById(region)||chapterById(String(S?.resonanceExploration?.location||"")))?.end,local=key==="guardian"&&!!landEnd&&!(S?.resonance?.completed||[]).includes(landEnd);
 return {growth:growthOf(S,before),memory:key?[...MEMORY[key]]:null,cliff:key?[...(local?LOCAL_CLIFF:CLIFF[key])]:null,
  talent:points(S)>0&&!first&&!b?._vipWild?offers(S).slice(0,2).map(t=>t.id):[],/* story-1 (FUN-CHECK r2, 3 of 3; supervisor r3 #7): Gran's two wild fights offer no Bell Mark pick (wild fight 1 has no Ultimate, the echo is taught at the next guardian); the point waits for a later win */ // director 09:38Z: the first win (before 回响 is taught) has no talent pick; the point waits
goal:[...GOAL.any],/* scorer B afa36e3f #1: the card's Next is the live main quest, never a different place */first,did:first?[...DID]:null,waiting:first&&points(S)>0,lunge:b?._vipLunge==="dodge"?[...LUNGE_DODGE]:b?._vipLunge==="early"?[...LUNGE_EARLY]:b?._vipLunge==="hit"?LUNGE_HIT(b._vipLungeLoss|0,b._vipLungePct|0):null,jmark:first&&b?.regionalCombat?.lunge?JDODGE(b._sbDodges|0):null};/* story-1 (bar A, one lesson): fight 1 counts dodges, not perfects */}
// director CHANGES 1 (Addendum A): the card names what the lunge answer earned.
export const PULL=Object.freeze({first:["栖蓝受伤了 · 广场的野猫叼走了阿婆的铃锤","Skye is hurt · the square's wild cats took Gran's clapper"],
 /* rule J4: the first result card says what comes next (story-1: the first wild fight teaches Skill 1; its Ultimate is hidden) */hint:["下一场：野猫会反击，你会学到一招新技能","Next: wild cats hit back, and you learn a new move"],
 w2:()=>["铃锤还差 1 场野猫战","1 wild-cat fight to go for the clapper"]/* starbell-12 (scorer B starbell-11 item 2, bar B): a status line, not a second goal prompt; the quest bar is the one Next *//* story-1 (FUN-CHECK r7 trace): the quest bar and Gran say the square */});
/* story-1: the first card names the one thing fight 1 taught */export const JDODGE=n=>{const d=Math.min(2,n|0);return d>=2?["躲开 2/2：你打穿了铃舌兽！","Dodged 2/2: you broke through!"]:["躲开 "+d+"/2 · 等圈合上再闪","Dodged "+d+"/2 · dodge as the ring closes"];};
/* starbell-10: one skill comment on the first card, with the same 准 n/2 as the HUD */export const JMARK=n=>{const d=Math.min(2,n|0);return d>=2?["准 2/2：干净！+1 铃音","Perfect 2/2: clean! +1 Chime"]:["准 "+d+"/2 · 等圈合上再闪","Perfect "+d+"/2 · dodge as the ring closes"];};
/* starbell-10: a perfect dodge stuns it 3 s and opens the counter; an early one only staggers it */export const LUNGE_DODGE=Object.freeze(["准！它晕住 3 秒，你反击打赢","Perfect! It was stunned 3 s and you countered"]);
export const LUNGE_EARLY=Object.freeze(["躲开了，但早了：等圈合上再闪","Dodged, but early: wait for the ring"]);
// director 12:50Z: the hit's cost is stated with its number.
export const LUNGE_HIT=(n,pct)=>["被猛扑击中：−"+n+" 血（−"+pct+"%）。下次它发光时先闪避，它就会晕住","The lunge hit you: −"+n+" HP (−"+pct+"%). Dodge when it glows next time and it will be stunned"];
// starbell-5: every win names the next thing to unlock and how far away it is (RPG-CORE "Next unlock: X, N to go").
export function nextUnlock(S){
 const R=S?.vipRpg||{},done=S?.resonance?.completed||[],cats=S?.cats||[];
 /* story-1: slot 2 opens when wild fight 3 is won */if(R.firstWin&&!R.slot2&&(R.wild|0)<2)return (R.wild|0)>=1?["第二个技能槽：赢下一场野猫战就打开","Second skill slot: win your next wild-cat fight to open it"]:["第二个技能槽：在风铃镇再赢 2 场野猫战","Second skill slot: win 2 more wild-cat fights in Windchime"];
 if(!cats.some(c=>c?.storyActor==="qilan")&&!done.includes("harbor:H-05"))return ["新伙伴栖蓝：把风铃镇的主线走完，她就加入队伍","New companion Skye: finish Windchime's main quest and she joins your team"];
 const best=Number(S?.vipGuardianBells?.bellhouse)|0;
 if(done.includes("harbor:H-05")&&best<3)return ["铃房重战：修好风铃镇古铃后，去铃房再战铃舌兽，争取 ●●●（现在 "+best+"/3）","Bell-house rematch: once Windchime's bell is fixed, fight Belltongue again for ●●● (now "+best+"/3)"];
 return null;}
// What the title says on a return visit (one line): the newest cliffhanger or goal from the last win card.
export const RECAP_KEY="sb-vip-recap";
export function recapLine(raw,isZh){try{const r=JSON.parse(raw||"null");if(!Array.isArray(r)||r.length!==2)return "";return (isZh?"上次：":"Last time: ")+(isZh?r[0]:r[1]);}catch{return "";}}
// Director 09:42Z: the guided first win still shows the talent point it earned, waiting for 回响.
export const WAITING=Object.freeze(["铃纹点数 +1 · 下一场胜利时可选","Bell Talent point +1 · choose it after your next win"]);
// VIP stranger run 09:12Z ("我打了啥？"): the first win says what the player just did.
export const DID=Object.freeze(["你刚才：第一次出战，就亲手赶走了铃舌兽！","First fight, and you drove off the beast!"]);

const CSS=`#sb-rpg-card{position:absolute;inset:0;z-index:400;display:flex;align-items:center;justify-content:center;background:rgba(28,22,40,.62);padding:12px;box-sizing:border-box}
#sb-rpg-card .rc-box{width:min(94vw,420px);max-height:92%;overflow:auto;box-sizing:border-box;padding:16px;border-radius:16px;background:#fff8ea;border:2px solid #cdbb96;color:#3d3326;display:flex;flex-direction:column;gap:10px;text-align:center}
#sb-rpg-card h2{margin:0;font-size:19px}
#sb-rpg-card .rc-bar{height:12px;border-radius:6px;background:#e7dcc4;overflow:hidden}
#sb-rpg-card .rc-fill{height:100%;width:0;background:#e0a94a;transition:width 1.1s ease-out}
#sb-rpg-card .rc-line{font-size:15px;line-height:1.45}
#sb-rpg-card .rc-who{font-size:13px;color:#8a6d45;font-weight:700}
#sb-rpg-card .rc-small{font-size:13px;color:#6b5a43}
#sb-rpg-card .rc-goal{font-size:15px;font-weight:700;color:#3d5a3a;background:#eef4e6;border-radius:10px;padding:8px}
#sb-rpg-card .rc-more{margin:4px 0;font-size:13px}#sb-rpg-card .rc-more summary{cursor:pointer;color:#6b5a3e;min-height:44px;line-height:44px}
#sb-rpg-card .rc-picks{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
#sb-rpg-card .rc-pick{flex:1 1 150px;min-height:88px;padding:10px;border-radius:12px;border:2px solid #cdbb96;background:#fffdf6;font:inherit;color:inherit;text-align:left;cursor:pointer}
#sb-rpg-card .rc-pick[aria-pressed="true"]{border-color:#536b4d;background:#eef4e6}
#sb-rpg-card .rc-pick b{display:block;font-size:15px;margin-bottom:4px}
#sb-rpg-card .rc-go{min-height:48px;min-width:160px;align-self:center;padding:8px 18px;border-radius:12px;border:0;background:#536b4d;color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
#sb-rpg-card .rc-go:disabled{opacity:.45;cursor:default}
#sb-rpg-card .rc-lands{display:flex;justify-content:center;gap:6px;flex-wrap:wrap}
#sb-rpg-card .rc-land{display:flex;flex-direction:column;align-items:center;width:52px;font-size:11px}
#sb-rpg-card .rc-land img{width:34px;height:36px;object-fit:contain}
#sb-rpg-card .rc-land.next img{opacity:.35}
#sb-rpg-card .rc-land.dim img{opacity:.12}
#sb-rpg-card .rc-meet{display:grid;grid-template-columns:56px 1fr;grid-template-rows:auto auto;column-gap:10px;align-items:center;text-align:left}
#sb-rpg-card .rc-meet-art{grid-row:1/3;width:56px;height:56px;object-fit:cover;object-position:top;border-radius:50%;background:#efe4cc}
@media (prefers-reduced-motion:reduce){#sb-rpg-card .rc-fill{transition:none}}`;

const el=(doc,tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
function shell(doc,onClose){
 if(!doc.getElementById("sb-rpg-card-css")){const s=doc.createElement("style");s.id="sb-rpg-card-css";s.textContent=CSS;doc.head.append(s);}
 doc.getElementById("sb-rpg-card")?.remove();
 const root=el(doc,"section");root.id="sb-rpg-card";root.setAttribute("role","dialog");root.setAttribute("aria-modal","true");
 const box=el(doc,"div","rc-box");root.append(box);(doc.getElementById("stage")||doc.body).append(root);
 /* human pace (SPEC A2): a tap, Enter or Space in the first 0.5 s after the card or a new beat shows does not count; A5: a close starts the 0.6 s quiet time */
 const W=doc.defaultView?.SBPace?doc.defaultView:globalThis,P=W.SBPace||globalThis.SBPace,now=()=>P?P.now():(W.performance?.now?.()??Date.now());let at=now();
 const hold=e=>{if(now()-at<(P?.GUARD??500)){e.stopPropagation?.();e.preventDefault?.();}};
 root.addEventListener?.("click",hold,true);root.addEventListener?.("keydown",e=>{if(e.key==="Enter"||e.key===" ")hold(e);},true);
 /* human pace v2 C4: a tap anywhere on the card or its backdrop presses its one way on (after the same 0.5 s); buttons, links and 详情 keep their own job, and a card that waits for a pick (C1) has no way on until the pick */
 let adv=null;const own=t=>{for(let x=t;x&&x!==root;x=x.parentNode??x.parent)if(/^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|DETAILS|LABEL)$/.test(x.tagName||""))return true;return false;};
 root.addEventListener?.("click",e=>{if(now()-at<(P?.GUARD??500)||own(e.target))return;if(adv&&!adv.disabled&&!adv.hidden&&adv.isConnected)adv.onclick?.(e);});
 return {root,box,beat(){at=now();},advance(b){adv=b;},close(){root.remove();P?.closed?.();onClose?.();}};
}
// Director RETURN 10:28Z: one screen after a won fight: result + growth + memory + (pick) + cliffhanger/goal, one Continue.
export const ECHO_EXPLAIN=["回响：守卫铃响两声时，等第二声响起再按星铃回应它。","Echo: when the guardian's bell rings twice, answer the second chime with the Starbell."];
export function showWinCard(doc,card,onDone,delay=0){
 const {box,close,beat,advance}=shell(doc,onDone);/* human pace (SPEC A5): the card waits out the 0.6 s after a dialogue or the TAMED beat (box hidden), then its own 0.5 s guard starts */const W=doc.defaultView?.setTimeout?doc.defaultView:globalThis;if(delay>0){box.style.visibility="hidden";/* review: the 0.5 s guard is held for the whole hidden wait, so a tap before the card is seen never closes it */const hold=W.setInterval(beat,200);beat();W.setTimeout(()=>{W.clearInterval(hold);box.style.visibility="";beat();try{box.querySelector(".rc-go:not([disabled])")?.focus?.();}catch{}},delay);}
 const go=el(doc,"button","rc-go",tr(["继续","Continue"]));go.type="button";let pickTalent=null;
 // scorer B afa36e3f #3/#8: a clear win beat, then rewards, one memory line and one Next; everything else folds into Details.
 const more=el(doc,"details","rc-more");more.append(el(doc,"summary",null,tr(["详情","Details"])));
 /* starbell-10 (scorer B 9d zh 044 / en 042: "a wall of text"): the first card shows at most 4 lines on its face: the win with its reward, the level-up, the 准 mark with its skill comment, and what gets harder next (J4). The rest folds into Details. */const F=!!card.first,face=F?more:box;
 if(card.result){const t=String(card.result.title||"");box.append(el(doc,"h2",null,/胜利|Victory/i.test(t)?t:tr(["胜利！","Victory! "])+t));if(card.result.reward)(F?more:box).append(el(doc,"div","rc-small",card.result.reward));/* starbell-10c item 8: the first card face is the win, the level, the mark and what comes next */for(const line of card.result.lines||[])if(line)more.append(el(doc,"div","rc-small",line));if(card.result.node)more.append(card.result.node);}
 if(card.growth){const g=card.growth;
  if(!card.result)box.append(el(doc,"h2",null,tr(["胜利！这一战的成长","Victory! What this fight gave you"])));
  (F?more:box).append(el(doc,"div","rc-small",g.up?tr(["升级！Lv."+g.from+" → Lv."+g.level,"Level up! Lv."+g.from+" → Lv."+g.level]):"Lv."+g.level+" · "+g.xp+"/"+g.next+" XP"));/* story-1 (FUN-CHECK r6): the first card face is the win, the dodges and what comes next; the level folds into Details */
  if(g.gains?.length)(zh()&&!F?box:more).append(el(doc,"div","rc-small rc-gains",g.gains.map(tr).join(" · ")));/* starbell-7b (director fix 7): the en card is shorter; stat gains fold into Details */
  const bar=el(doc,"div","rc-bar"),fill=el(doc,"div","rc-fill");bar.append(fill);box.append(bar);
  if(card.did)face.append(el(doc,"div","rc-line",tr(card.did)));if(card.lunge)face.append(el(doc,"div","rc-line rc-lunge",tr(card.lunge)));if(card.jmark)box.append(el(doc,"div","rc-line rc-jmark",tr(card.jmark)));/* review r7 #2: what you just did stays on the face */
  if(card.waiting)(zh()&&!F?box:more).append(el(doc,"div","rc-small",tr(WAITING)));/* review 7b r3 #1 (director 09:42Z): the waiting point stays on the zh face; en and the first card (F) fold it under Details */
  more.append(el(doc,"div","rc-small",tr(["下一个铃纹：升到 Lv."+(g.level+1)+"，还差 "+g.left+" 经验","Next Bell Talent: reach Lv."+(g.level+1)+", "+g.left+" XP to go"])));
  if(card.unlock)more.append(el(doc,"div","rc-small rc-unlock",tr(["下一个解锁：","Next unlock: "])+tr(card.unlock)));
  requestAnimationFrame(()=>requestAnimationFrame(()=>{fill.style.width=Math.round(100*g.xp/Math.max(1,g.next))+"%";}));}
 if(card.memory)face.append(el(doc,"div","rc-who",tr(["回忆","A memory"])),el(doc,"div","rc-line",tr(card.memory)));
 if(card.talent.length){const T=Object.fromEntries(PATHS.flatMap(p=>p.talents.map(t=>[t.id,{...t,path:p}])));
  box.append(el(doc,"div","rc-who",tr(["暮铃给小铃调音：选一个铃纹","Luna tunes your bell: pick a Bell Talent"])),el(doc,"div","rc-small",tr(ECHO_EXPLAIN)));
  const row=el(doc,"div","rc-picks");let chosen=null;
  for(const id of card.talent){const t=T[id];if(!t)continue;const b=el(doc,"button","rc-pick");b.type="button";b.setAttribute("aria-pressed","false");
   b.append(el(doc,"b",null,tr(t.name)+" · "+tr(t.path.name)),el(doc,"span","rc-small",tr(t.text)));
   b.onclick=()=>{chosen=id;for(const x of row.children)x.setAttribute("aria-pressed",String(x===b));go.disabled=false;go.focus();};row.append(b);}
  box.append(row);go.disabled=true;go.dataset.talent="1";pickTalent=()=>chosen&&pick(chosen);}
 if(card.payoff)face.append(el(doc,"div","rc-line rc-payoff",tr(card.payoff)));if(card.cliff)face.append(el(doc,"div","rc-line",tr(card.cliff)));
 // The goal names the live main-quest step when the map shows one, so card and quest pill agree.
 const liveGoal=()=>((doc.querySelector('[data-next-scene][data-quest-kind="main"]')||doc.querySelector(".rw-next"))?.textContent||"").replace(/^\s*(主线下一步：|Main quest next: )/,"").replace(/\s*›\s*$/,"").trim();/* v31 card1: read the visible main-quest button first; .rw-next can be stale behind it */
 const goalText=()=>tr(["下一步：","Next: "])+(liveGoal()||tr(card.goal).replace(/^下一步：|^Next: /,""));
 if(card.side)more.append(el(doc,"div","rc-small rc-side",tr(card.side)));
 const goalEl=el(doc,"div","rc-goal",goalText());if(!card.noGoal)face.append(goalEl);/* starbell-12 (scorer B item 2): the wild-fight-1 card has no Next line of its own, the quest bar says it */
 // The map redraws its quest bar a moment after the fight ends: keep the card's Next in step with it.
 const sync=()=>{if(!goalEl.isConnected){(doc.defaultView||globalThis).clearInterval(timer);return;}/* review r6 #3: stop once another card replaced this one */const t=goalText();if(goalEl.textContent!==t)goalEl.textContent=t;if(++ticks>=3+Math.ceil(Math.max(0,delay)/300))(doc.defaultView||globalThis).clearInterval(timer);/* human pace: the line catches the map's quest bar in its first second on screen, then holds still while it is read */};let ticks=0;const timer=(doc.defaultView||globalThis).setInterval(sync,300);
 go.onclick=()=>{if(go.disabled)return;(doc.defaultView||globalThis).clearInterval(timer);pickTalent?.();close();};
 if(card.hint)box.append(el(doc,"div","rc-small rc-hint",tr(card.hint)));if(card.pull)face.append(el(doc,"div","rc-line rc-pull",tr(card.pull)));if(more.children.length>1)box.append(more);/* starbell-9b line 4: the last line names the next fight and its story payoff, above the one Continue */
 box.append(go);advance(go);go.focus({preventScroll:true});return {close};
}
// One choice, one primary button: the button stays disabled until a pick (no default pick).
export function showSkyeCard(doc,onPick){
 const {box,close,beat,advance}=shell(doc);let chosen=null;
 const face=(src,who,line)=>{const r=el(doc,"div","rc-meet");const im=doc.createElement("img");im.className="rc-meet-art";im.src=src;im.alt="";r.append(im,el(doc,"div","rc-who",tr(who)),el(doc,"div","rc-line",tr(line)));return r;};
 box.append(face(GRAN_ART,SKYE.gran,GRAN.meet),face(SKYE_ART,SKYE.who,SKYE.hurt),el(doc,"div","rc-small",tr(SKYE.ask)));
 const row=el(doc,"div","rc-picks"),go=el(doc,"button","rc-go",tr(["就这样","That's it"]));go.type="button";go.disabled=true;
 for(const p of SKYE.picks){const b=el(doc,"button","rc-pick");b.type="button";b.setAttribute("aria-pressed","false");b.append(el(doc,"b",null,tr(p.label)));if(p.cost)b.append(el(doc,"span","rc-cost",tr(p.cost)));
  /* director 19:30Z fix 3: one tap on a pick is the answer (the path from the win to wild fight 2 loses a tap) */b.onclick=()=>{chosen=p.id;for(const x of row.children)x.setAttribute("aria-pressed",String(x===b));go.disabled=false;go.onclick();};row.append(b);}
 /* starbell-7 (scorer B 08423fd4 crit 2 #1): one popup fewer after the first win. Human pace (SPEC A1, PA 12-24): her reply is story dialogue, so it is the
    card's own last beat (no toast that hides itself in 1.6 s); it waits for 继续 with the 0.5 s guard, and the card closes on that tap */
 go.onclick=()=>{if(!chosen)return;onPick?.(chosen);const r=SKYE.after[chosen];box.replaceChildren(face(SKYE_ART,SKYE.who,[r[0].replace(/^栖蓝：/,""),r[1].replace(/^Skye: /,"")]));const c=el(doc,"button","rc-go",tr(["继续","Continue"]));c.type="button";c.onclick=close;box.append(c);advance(c);beat();c.focus?.({preventScroll:true});};
 go.hidden=true;box.append(row,go);row.firstChild?.focus({preventScroll:true});return {close};
}
export function showChapterCard(doc,lit=1,onDone,pick=null){
 const {box,close,advance}=shell(doc,onDone);const C=CHAPTER;
 box.append(el(doc,"h2",null,tr(C.title)),el(doc,"div","rc-who",tr(C.twist[0])),el(doc,"div","rc-line",tr(C.twist[1])),el(doc,"div","rc-small",tr(C.ding)),
  el(doc,"div","rc-who",tr(C.skye[0])),el(doc,"div","rc-line",tr(C.skye[1])+(C.echo[pick]?" "+tr(C.echo[pick]):"")),el(doc,"div","rc-who",tr(C.luna[0])),el(doc,"div","rc-line",tr(C.luna[1])),el(doc,"div","rc-goal",tr(C.joined)));
 const lands=el(doc,"div","rc-lands");C.lands.forEach((n,k)=>{const d=el(doc,"div","rc-land"+(k<lit?"":k===lit?" next":" dim"));const img=doc.createElement("img");img.src=BELL;img.alt="";d.append(img,el(doc,"span",null,k<=lit?tr(n):"？"));lands.append(d);});
 box.append(lands,el(doc,"div","rc-line",tr(C.question)));
 const go=el(doc,"button","rc-go",tr(["继续","Continue"]));go.type="button";go.onclick=close;box.append(go);advance(go);go.focus({preventScroll:true});return {close};
}

// starbell-14 story: the card at the end of chapters 2-6 and the finale. Scorer B 03:01Z (bar B): the speaker lines play
// one per tap (answer, reveal, then the finale's resolution beats); the face then holds the title, the six-bell strip,
// the hook and two short lines (land secret, Echoes); the full Echoes line folds under 详情.
export function showLandCard(doc,c,echo,onDone,secret="",short="",tomorrow=false){
 const {box,close,beat,advance}=shell(doc,onDone);const beats=[c.answer,c.reveal,...(c.after||[]).map(line=>({who:null,line}))].filter(Boolean);let i=0;
 const go=el(doc,"button","rc-go",tr(["继续","Continue"]));go.type="button";
 const step=()=>{box.replaceChildren(el(doc,"h2",null,tr(c.title)));
  if(i<beats.length){const b=beats[i];if(b.who)box.append(el(doc,"div","rc-who",tr(b.who)));box.append(el(doc,"div","rc-line rc-beat",tr(b.line)),el(doc,"div","rc-small rc-step",(i+1)+"/"+beats.length));}
  else{const lands=el(doc,"div","rc-lands");PULL_LANDS.forEach((n,k)=>{const d=el(doc,"div","rc-land"+(k<c.lit?"":k===c.lit?" next":" dim"));const img=doc.createElement("img");img.src=BELL;img.alt="";d.append(img,el(doc,"span",null,k<=c.lit?tr(n):"？"));lands.append(d);});
   const hook=el(doc,"div","rc-line rc-question",tr(c.question));if(tomorrow){/* story build: a morning letter will come, so the hook says when to come back */hook.append(doc.createElement("br"),el(doc,"span","rc-tomorrow",tr(TOMORROW_LINE)));}box.append(lands,hook);if(secret)box.append(el(doc,"div","rc-small rc-secret",secret));if(short)box.append(el(doc,"div","rc-small rc-echoes",short));
   if(echo){const more=el(doc,"details","rc-more");more.append(el(doc,"summary",null,tr(["详情","Details"])),el(doc,"div","rc-small rc-echoes-full",echo));box.append(more);}}
  box.append(go);go.focus?.({preventScroll:true});beat();/* human pace (SPEC A2): every beat starts its own 0.5 s */};
 go.onclick=()=>{if(i<beats.length){i++;step();}else close();};advance(go);step();return {close,beats:beats.length};
}
// starbell-14 story: the ending reached (decided by Echoes heard), Skye's answer to the chapter-1 pick, one short Echoes line.
export function showEndingCard(doc,e,echo,onDone,skye=null,short=""){
 const {box,close,advance}=shell(doc,onDone);
 box.append(el(doc,"h2",null,tr(e.title)),el(doc,"div","rc-line",tr(e.text)));/* the chapter-1 choice, answered */if(skye)box.append(el(doc,"div","rc-line rc-skye",tr(skye)));
 if(short)box.append(el(doc,"div","rc-small rc-echoes",short));if(echo){const more=el(doc,"details","rc-more");more.append(el(doc,"summary",null,tr(["详情","Details"])),el(doc,"div","rc-small rc-echoes-full",echo));box.append(more);}
 const go=el(doc,"button","rc-go",tr(["继续","Continue"]));go.type="button";go.onclick=close;box.append(go);advance(go);go.focus?.({preventScroll:true});return {close};
}
export const NEXT_KEY="sb-vip-next";
/* director live 04:29Z #6: the title lines belong to a save slot, so 上次 matches the slot 继续故事 opens (sb-vip-recap:slot1, ...) */
export function slotKey(win,base){let id=null;try{id=win.State?.activeSlot?.();}catch{}return id?base+":"+id:base;}
/* starbell-14 (supervisor 14e #1, scorer B 652cb2b4): the title reads the last-played slot before any Continue. A save past the ending shows
   that ending's line on the very first title visit; one that ended before endings existed shows the ending its Echoes decide (line only). */
let titleDerive=null,titleNext=null;
function titleEnding(win,put){let d=null;try{const st=win.State,g=st?.getSaveSlot?.(st.activeSlot?.());const snap=g?.data;d=snap?.snapshotVersion===1?snap.state:snap;}catch{}
 if(!d)return;const done=d.resonance?.completed||[],get=k=>{try{return win.localStorage?.getItem(slotKey(win,k));}catch{return null;}};
 /* supervisor 14g #2: a slot reused for a new game (deleted, or a fresh 序章) drops the old game's lines until its own first win */
 if(!d.vipRpg?.firstWin&&!done.includes("harbor:H-04")){try{win.localStorage?.removeItem?.(slotKey(win,RECAP_KEY));win.localStorage?.removeItem?.(slotKey(win,NEXT_KEY));}catch{}return;}
 /* director live 04:29Z #6: a slot with no line of its own yet (saves from before per-slot lines) gets its lines from the save itself */
 if(!get(NEXT_KEY)&&done.includes("harbor:H-05")&&!titleNext)titleNext=echoNext(win,d).then(put,()=>{});
 if(!done.includes(ENDING_SCENE)){if(!get(RECAP_KEY)){const q=cardFor(chapterById(d.vipRpg?.chq),opened(d))?.question||(done.includes("harbor:H-05")?CH1.question:null);if(q)try{win.localStorage?.setItem(slotKey(win,RECAP_KEY),JSON.stringify(q));}catch{}}return;}
 const k=d.vipRpg?.ending;if(ENDINGS[k]){endingRecap(win,k);return;}
 if(titleDerive)return;titleDerive=echoState(d).then(({heard})=>{endingRecap(win,endingFor(heard));put();});}
function titleRecap(win){const doc=win.document;const put=()=>{const cont=doc.getElementById("intro-continue"),acts=cont?.parentElement;if(!cont||!acts)return;
  let p=doc.getElementById("intro-recap");if(!p){/* a div: the title CSS strips every #intro p of its background (rpg-title.css:28) */p=el(doc,"div",null);p.id="intro-recap";/* starbell-14 (real build 390): a full-width row inside the button grid, above the buttons; after the grid it was pulled to the top over the logo */p.style.cssText="grid-column:1/-1;margin:0 auto;max-width:min(92vw,420px);box-sizing:border-box;font-size:13px;line-height:1.4;color:#5b4a35;background:rgba(255,248,234,.92);border-radius:10px;padding:6px 10px;text-align:center;font-weight:600;position:relative;z-index:3";acts.prepend(p);}
  titleEnding(win,put);  let raw=null;try{raw=win.localStorage?.getItem(slotKey(win,RECAP_KEY));}catch{}const line=recapLine(raw,zh());p.textContent=line;p.hidden=!line||cont.hidden;
  /* starbell-14 story: the come-back goal under the cliffhanger: the Echoes count, the next Echo and what it changes */let q=doc.getElementById("intro-next");if(!q){q=el(doc,"div",null);q.id="intro-next";q.style.cssText=p.style.cssText+";font-size:12px;margin-top:-4px";p.after(q);}let nx=null;try{nx=win.localStorage?.getItem(slotKey(win,NEXT_KEY));}catch{}const nl=recapLine(nx,zh()).replace(/^(上次：|Last time: )/,"");q.textContent=nl;q.hidden=!nl||cont.hidden;};
 put();win.addEventListener("morrowwish-language-change",()=>win.setTimeout(put,0));win.setTimeout(put,400);}
// The Echoes list lives in bell-score.mjs (it pulls in the Book); load it only when a card needs it. Only Echo ids count as heard.
let VCACHE=null,REACHED=()=>false;
async function echoState(S){let V=VCACHE||[];if(!VCACHE)try{const m=await import("../resonance/bell-score.mjs?v=vip-letters-1");V=VCACHE=m.VIGNETTES||[];if(m.reached)REACHED=m.reached;}catch{}
 const mem=Array.isArray(S?.vipChimes?.memories)?S.vipChimes.memories:[],heard=V.filter(v=>mem.includes(v.id)).length;return {V,mem,heard};}
async function echoNext(win,S){const {V,mem,heard}=await echoState(S),nx=nextEcho(V,mem,v=>REACHED(v,S)),rd=!!nx&&!nx.gift&&REACHED(nx,S),ed=!!ENDINGS[S?.vipRpg?.ending],both=[echoLine(heard,nx,true,rd,ed),echoLine(heard,nx,false,rd,ed)];
 try{win.localStorage?.setItem(slotKey(win,NEXT_KEY),JSON.stringify(both));}catch{}return zh()?both[0]:both[1];}
// One story card at a time: wait while a talk, a cinematic, a fight or another card is on screen (same test as Skye's card).
function whenClear(win,busy,fn,tries=0){win.setTimeout(()=>{if(busy()||win.SBPace?.wait?.()>0)return whenClear(win,busy,fn,tries+1);fn();},tries?(tries<240?500:2000):700);}/* never over a fight or a talk: it keeps waiting, slower after 2 min */
async function echoShortNow(S){const {heard}=await echoState(S),mem=Array.isArray(S?.vipChimes?.memories)?S.vipChimes.memories:[],nx=nextEcho(VCACHE||[],mem,v=>REACHED(v,S)),rd=!!nx&&!nx.gift&&REACHED(nx,S);return echoShort(heard,nx,zh(),rd);}
// After an ending the title's 上次 shows the ending's state, not the finale hook it answered (scorer B 03:01Z #4).
function endingRecap(win,k){try{win.localStorage?.setItem(slotKey(win,RECAP_KEY),JSON.stringify(ENDINGS[k].recap));}catch{}}
function showEnding(win,S,k){endingRecap(win,k);return Promise.all([echoNext(win,S),echoShortNow(S)]).then(([echo,short])=>showEndingCard(win.document,ENDINGS[k],echo,null,SKYE_END[S?.vipRpg?.skye]||null,short));}
const opened=S=>Array.isArray(S?.vipLetters?.got)?S.vipLetters.got:[];
/* story build (PLAYTHROUGH ch6): F-05 ends with the envelope opened, so the last unsigned letter (L6) reads first, then the chapter 6
   card. The card waits while #sb-letter is up (talkOpen). A reload before it is read gets it in the garden (letter-post.mjs). */
function storyPull(win,S,c,busy){const R=S.vipRpg&&typeof S.vipRpg==="object"?S.vipRpg:null;
 if(c?.id==="starfall"&&!hasLetter(S,"L6")){if(R&&!R.l6Card){R.l6Card=1;try{win.State?.save?.();}catch{}}/* review r1 #4: kept until the card shows, so a reload mid-letter resumes letter then card */
  whenClear(win,busy,()=>{if(win.State?.S!==S)return;if((S.resonance?.completed||[]).includes("finale:B-01")){if(R?.l6Card){delete R.l6Card;try{win.State?.save?.();}catch{}}return;}/* review r3 #2: never over the finale */if(hasLetter(S,"L6"))return storyPull(win,S,c,busy);const L=letterOf("L6");
   showLetter(win.document,L,()=>{if(win.State?.S!==S)return;markOpened(S,L);try{win.State?.save?.();}catch{}storyPull(win,S,c,busy);});});return;}
 storyPullCard(win,S,c,busy);}
function storyPullCard(win,S,c,busy){c=cardFor(c,opened(S));try{win.localStorage?.setItem(slotKey(win,RECAP_KEY),JSON.stringify(c.question));}catch{}
 whenClear(win,busy,()=>{Promise.all([echoNext(win,S),landSecret(S,c),echoShortNow(S),import("../resonance/campaign.mjs?v=vip-letters-1").then(m=>m.campaign?.scenes||[],()=>[])]).then(([echo,secret,short,scenes])=>{if(win.State?.S!==S)return;let tm=false;try{tm=letterUpcoming(S);}catch{}if(c?.id==="starfall"&&S.vipRpg?.l6Card){delete S.vipRpg.l6Card;try{win.State?.save?.();}catch{}}/* review r2 #5: cleared as the chapter 6 card shows */showLandCard(win.document,freshPages(c,scenes),echo,null,secret,short,tm);});});}
// What the land still hides: its optional discoveries open once the land's story begins (regional-discoveries.mjs:507, director live 04:29Z #9); the card at chapter end says what is still unfound. The finale has none.
async function landSecret(S,c){try{const m=await import("../resonance/regional-discoveries.mjs?v=vip-story-14h"),d=m.discoveries[c.id];if(!d)return "";const k=PULL_LANDS[c.lit-1],later=c.id==="starfall"&&!(S?.resonance?.completed||[]).includes("epilogue:E-03");/* regional-discoveries.mjs:508 keeps Starfall's until the ending (director 06:00Z N2) */return secretShort(k,m.progress(c.id,S?.resonanceExploration?.interactions||{}).complete,zh(),later);}catch{return "";}}
export function install(win){
 titleRecap(win);
 const doc=win.document,BP=win.Battle?.CaptureBattle?.prototype;if(!BP||BP.__rpgCard)return;BP.__rpgCard=true;
 let pending=null;const panel=doc.getElementById("panel");const save=()=>{try{win.State?.save?.();}catch{}};
 const rpg=S=>{if(!S.vipRpg||typeof S.vipRpg!=="object")S.vipRpg={v:1};return S.vipRpg;};
 // The level before the fight's XP lands (rewards are paid after finish).
 const start=win.Game?.prototype?.startBattle;
 if(start&&!win.Game.prototype.__rpgStart){win.Game.prototype.__rpgStart=true;win.Game.prototype.startBattle=function(...a){const h=hero(win.State?.S);this.__rpgBefore=h?{level:h.level|0,xp:h.xp|0,stats:h.stats?{...h.stats}:null}:null;pending=null;return start.apply(this,a);};}
 const fin=BP.finish;
 BP.finish=function(w,...rest){const first=!this.done,r=fin.call(this,w,...rest);
  if(w&&first&&!this.guardianTrial&&!this.libraryEncounter?.trial){pending={b:this,before:win.__game?.__rpgBefore||null,at:win.performance.now(),saw:false};}return r;};
 // Review r2 B1: only a win whose own result panel opened within 4 s gets a card, and never over a live fight.
 const show=()=>{win.__sbRpgCardPending=false;const S=win.State?.S,g=win.__game;if(!pending||!S)return;if(panel?.classList.contains("open")){pending.saw=true;return;}/* a follow-up panel: wait for it to close (review r5 #8: the observer fires again on close) */const {b,before}=pending;
  /* director 19:30Z fix 1: the card is never dropped while the old fight is still on screen; it waits for the map and shows in the same task, before a frame of the map */if(g?.scene==="battle"&&g.battle===b){/* review r1 #7: no cap; startBattle clears pending, so this ends with the fight */win.__sbRpgCardPending=true;win.setTimeout(show,50);return;}
  const pending0=pending;pending=null;
  if(g?.scene==="battle"||(g?.battle&&g.battle!==b&&!g.battle.done))return;
  const card=planCard(S,b,before);if(pending0?.result)card.result=pending0.result;
  // starbell-4: Gran's request (with its contradiction) follows the guided win; wild fights 2-3 report its progress.
  /* story-1 (director 07:46Z ruling c): no Gran line on the first win card; Gran is met on screen on Skye's card */
  if(b._vipWild){const n=rpg(S).wild|0;if(b._vipSlot2&&b._vipSlot2Shown)card.did=SLOT2.did(b._vipSlot2);else if(b._vipWild===3&&b._vipSlot2Next)card.did=SLOT2.toast(b._vipSlot2Next);else if(b._vipWild===2){if(b._vipInterrupts|0)card.did=SKILL1.did(b._vipInterrupts|0);card.noGoal=true;}/* starbell-12 (scorer B item 2): no tip line on the W1 card; a count only when it happened *//* story-1 (FUN-CHECK r4): the wild-fight-1 card says what the new move did *//* story-1: the fight-3 win opens slot 2 */if(n>=2)card.payoff=[...GRAN.done];else card.side=GRAN.goal(n);}/* starbell-6: the tassel payoff is the story beat, on the face *//* the tassel is a side line; Next stays the main quest */if(card.first){rpg(S).firstWin=1;save();}else if(!rpg(S).firstWin&&(hero(S)?.level|0)>1){const R=rpg(S);R.firstWin=1;R.wild=Math.max(R.wild|0,2);save();}/* review r5 #12: a veteran save skips Gran's starter fights */
  /* starbell-9b line 4 (director 16:13Z): the story pull into the next fight; after wild fight 2 the next memory's price is named too. */
  if(card.first&&regionOf(b)==="harbor"){card.hint=[...PULL.hint];}/* story-1 (director 07:46Z c): no Skye or Gran line before they are met */
  else if(b._vipWild===2){const bal=win.StarbellVipChimes?.chimeState?.()?.bal|0;card.pull=PULL.w2();}
  card.unlock=nextUnlock(S);
  try{/* starbell-14 story: once a chapter card has asked its question, the title keeps that question rather than a fight line */const rc=ENDINGS[rpg(S).ending]?.recap||cardFor(chapterById(rpg(S).chq),opened(S))?.question||((S.resonance?.completed||[]).includes("harbor:H-05")?CH1.question:null)/* director live 04:29Z #1: never the generic goal after H-05 */||card.cliff||card.side||card.goal;if(rc)win.localStorage?.setItem(slotKey(win,RECAP_KEY),JSON.stringify([rc[0],rc[1]]));}catch{}
  if(card.first){try{const t=win.StarbellBellTalents?.state?.(S),lv=hero(S)?.level|0;if(t&&lv>(t.seen|0))t.seen=lv;}catch{}} /* the old picker also waits for the next level */
  /* human pace (SPEC A5): at least 0.6 s after the fight ended (the TAMED beat) and after any dialogue close; the card itself opens now, so the map never shows between */const delay=Math.max(win.SBPace?.wait?.()||0,Math.ceil(600-(win.performance.now()-(pending0?.at||0))));showWinCard(doc,card,null,delay);};
 // Director RETURN 10:28Z: a guardian win folds its result into the card (no separate result panel).
 // starbell-6: Skye's choice is the main step after H-04, so the quest bar names it and its tap (re)opens it (stranger 17686126 #1).
 const skyePending=()=>{const S=win.State?.S;return !!S&&rpg(S).skye==="asked"&&!(S.resonance?.completed||[]).includes("harbor:H-05");};
 /* director 19:30Z fix 2: one story card at a time; Skye's choice waits until the talk on screen is closed (F 2508df3a zh-s027) */const talkOpen=()=>!!doc.querySelector("#sb-letter,.res-dialogue[aria-modal=true],.cb-story-overlay.is-visible,.res-chapter-cinematic,.resonance-cinematic-host:not([hidden]),#panel.open")||!!win.__game?.worldDialogueOpen?.()||win.__game?.scene==="battle"||!!win.__game?.battle;/* review r1 #3: never over a fight */let skyeTimer=0;
 const askSkye=(tries=0)=>{/* starbell-10b: every early return either retries or hands the quest bar back */const release=()=>{if(win.__sbSkyeAuto){win.__sbSkyeAuto=false;win.dispatchEvent(new win.CustomEvent("starbell-rpg-changed"));}};if(!skyePending()){release();return false;}if(talkOpen()||win.SBPace?.wait?.()>0||doc.getElementById("sb-rpg-card")){win.clearTimeout?.(skyeTimer);if((tries|0)<240)skyeTimer=win.setTimeout(()=>askSkye((tries|0)+1),500);else release();return false;}win.__sbSkyeAuto=false;const owner=win.State.S;showSkyeCard(doc,id=>{if(win.State.S!==owner)return;const R=rpg(owner);R.skye=id;save();win.dispatchEvent(new win.CustomEvent("starbell-rpg-changed"));});return true;};
 win.StarbellWinCard={fold(result){if(!pending)return false;pending.result=result;win.__sbRpgCardPending=true;show();return true;},skyePending,askSkye};
 // starbell-5: a wild win's capture panel folds into the same one screen (who joined, the collection, a new skill or duo),
 // then closes itself the way its own "Back" button does; the saved lineup stays as it was.
 const foldCapture=()=>{const card=panel?.querySelector(".cat-capture-card"),ok=panel?.querySelector("#cr-ok");if(!card||!ok||!pending||isGuardian(pending.b))return;
  const txt=q=>(card.querySelector(q)?.textContent||"").replace(/\s+/g," ").trim();
  const lines=[txt("p.center"),txt(".sub.center"),txt(".reunion-reward"),txt(".skill-reveal-card"),txt(".duo-unlock"),txt(".golden-paw-unlock strong")].filter(Boolean);
  pending.result={title:txt("h2"),reward:"",lines};win.__sbRpgCardPending=true;win.setTimeout(()=>{if(panel.classList.contains("open")&&panel.contains(ok))ok.click();},0);};
 // The game's own win panel comes first; the card follows the moment it closes.
 if(panel)new win.MutationObserver(()=>{if(!pending)return;const open=panel.classList.contains("open");
  if(open&&!pending.saw){if(win.performance.now()-pending.at<15000){pending.saw=true;foldCapture();}else pending=null;return;}/* director 18:03Z line 4: the win card before the map every time; the 4 s window lost the card when the final slow-mo and result panel ran long (en-s027) */
  if(!open&&pending.saw&&pending.b.done){win.__sbRpgCardPending=true;show();}}).observe(panel,{attributes:true,attributeFilter:["class"]});
 // Review r2 B3: a scene card shows only when that scene was just completed in play, never at boot, slot load or on an old save.
 const last=new WeakMap();let endingShown=false;const busy=()=>talkOpen()||!!doc.getElementById("sb-rpg-card");
 /* starbell-14 story: an Echo bought in the Book also moves the title line; on leaving the page it is written at once (the list is cached by then) */
 const keepNext=()=>{const S=win.State?.S;if(!VCACHE||!S||!(S.resonance?.completed||[]).includes("harbor:H-05"))return;const mem=Array.isArray(S.vipChimes?.memories)?S.vipChimes.memories:[],heard=VCACHE.filter(v=>mem.includes(v.id)).length,nx=nextEcho(VCACHE,mem,v=>REACHED(v,S)),rd=!!nx&&!nx.gift&&REACHED(nx,S),ed=!!ENDINGS[S.vipRpg?.ending];try{win.localStorage?.setItem(slotKey(win,NEXT_KEY),JSON.stringify([echoLine(heard,nx,true,rd,ed),echoLine(heard,nx,false,rd,ed)]));}catch{}};
 win.addEventListener("pagehide",keepNext);
 /* starbell-14 (supervisor r1 #3): the ending is not frozen. Echoes heard after E-03 upgrade it, and the better ending card plays once the screen is clear */
 const RANK={dim:0,home:1,true:2};win.setInterval?.(()=>{const S=win.State?.S,R=S?.vipRpg;if(!VCACHE||!R||!ENDINGS[R.ending]||busy())return;const mem=Array.isArray(S.vipChimes?.memories)?S.vipChimes.memories:[],k=endingFor(VCACHE.filter(v=>mem.includes(v.id)).length);
  if(RANK[k]>RANK[R.ending]){R.ending=k;save();showEnding(win,S,k);}},4000);doc.addEventListener?.("visibilitychange",()=>{if(doc.visibilityState==="hidden")keepNext();});
 /* starbell-14 (supervisor r6 #1/#2): State.load sends only cat-bond-active-save-changed, so a save that already reached the ending is checked there.
    Its title line becomes that ending's line; a save that finished before endings existed gets the ending its Echoes decide (no card, only the line). */
 const endedSave=S=>{if(!S||!(S.resonance?.completed||[]).includes(ENDING_SCENE))return;const R=rpg(S);if(ENDINGS[R.ending]){endingRecap(win,R.ending);return;}
  echoState(S).then(({heard})=>{if(win.State?.S!==S||ENDINGS[R.ending])return;R.ending=endingFor(heard);save();endingRecap(win,R.ending);echoNext(win,S);});};
 /* starbell-14 (PA 03:48Z): a loaded save is primed at load, so the first story step after Continue is compared with the loaded state and never dropped */
 const prime=S=>{const done=S.resonance?.completed||[];last.set(S,new Set(done));if(done.length&&!rpg(S).firstWin&&(hero(S)?.level|0)>1){const R=rpg(S);R.firstWin=1;R.wild=Math.max(R.wild|0,2);save();}if(done.includes("harbor:H-05"))echoNext(win,S);endedSave(S);/* review r1 #4: an F-05 letter-then-card chain cut off by a reload or slot switch resumes (not a fresh card: it was due and never shown) */if(rpg(S).l6Card&&done.includes("starfall:F-05")&&!done.includes("finale:B-01")){const c=chapterById("starfall");if(c)storyPull(win,S,c,busy);}else if(rpg(S).l6Card){delete rpg(S).l6Card;save();}};
 win.addEventListener("cat-bond-active-save-changed",()=>{const S=win.State?.S;if(S)prime(S);});
 win.addEventListener("cat-bond-resonance-changed",()=>{const S=win.State?.S;if(!S)return;const done=S.resonance?.completed||[],prev=last.get(S);
  if(!prev){/* a state never primed by a load (boot, a new game): record it, write its title lines */prime(S);return;}last.set(S,new Set(done));
  const fresh=id=>done.includes(id)&&!prev.has(id);
  if(fresh("harbor:H-04")&&!done.includes("harbor:H-05")&&!rpg(S).skye){rpg(S).skye="asked";save();/* starbell-10 item 15: Skye's card opens on its own after this talk, so no quest-bar tap is offered meanwhile */win.__sbSkyeAuto=true;win.setTimeout(askSkye,600);return;}
  /* starbell-7 (director 08423fd4 fix 2): one beat after the first win (talk, Skye's choice, then the wild fight). Chapter 1 shows no recap card; Skye's join is the companion toast. */
  /* starbell-14 story: chapters 2-6 and the finale end on their card; the epilogue ends on the ending your Echoes decided */
  for(const id of done){if(prev.has(id))continue;const c=chapterFor(id);if(!c||rpg(S)["ch_"+c.id])continue;rpg(S)["ch_"+c.id]=1;rpg(S).chq=c.id;save();storyPull(win,S,c,busy);}
  if(fresh(ENDING_SCENE)&&!ENDINGS[rpg(S).ending]&&!endingShown){endingShown=true;const R=rpg(S);whenClear(win,busy,()=>{echoState(S).then(({heard})=>{const k=endingFor(heard);R.ending=k;save();return showEnding(win,S,k);});});}
  /* starbell-14 story: the title's come-back line follows every story step (chapter 1 included), not only the chapter cards */else if(done.includes("harbor:H-05"))echoNext(win,S);
  if(fresh("harbor:H-05")&&!rpg(S).ch1){/* director live 04:29Z #1: chapter 1 ends on its card (Skye, her answer to the pick, the strip, the hook), waiting like chapters 2-6 */const R=rpg(S);R.ch1=1;if(!R.chq)R.chq="harbor";save();storyPull(win,S,ch1Card(R.skye),busy);}});
}
// Review r2 N6: the same per-load check as duel-integration's ringBackOptIn.
const ringBack=search=>{try{return new URLSearchParams(search||"").get("ringback")==="1";}catch{return false;}};
if(typeof window!=="undefined"&&window.document&&!ringBack(window.location.search))install(window);
