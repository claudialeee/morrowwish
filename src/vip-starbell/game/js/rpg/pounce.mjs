// starbell-10 (NEXT-ROUND-PLAN rev 2): "catch the pounce". Pure rules, shared by the fight code and the tests.
// References: Bayonetta's Witch Time (an exact dodge opens a punish window) and Paper Mario's timed guard (a closing ring says when).
export const POUNCE=Object.freeze({
 perfect:.35,      // s before impact that counts as 「准！」
 slow:.5,          // s of real-time slow motion on a perfect
 counterS:3,       // s of the 「反击！」 window
 counterMul:3,     // hit multiplier inside the window
 perfectStun:3,    // s the beast is stunned after a perfect
 earlyStagger:1,   // s the beast staggers after an early dodge
 graze:.25,        // starbell-10c (scorer B 10 J5): an early dodge in fight 1 still grazes, x max HP before the first-fight softener (about 15%)
 armourMul:.4,     // fight-1 hit multiplier while the armour is on
 need:2,           // perfects that break the armour (the HUD's n/2)
 armourBreak:30,   // s after the lessons: the armour breaks anyway (rule 13)
 assistAfter:3,    // lunges with no perfect before the ring slows (rule 13)
 assistRing:.4,    // ring speed after that
 period:3,         // s between fight-1 glows, start to start (story-1: 4 -> 3, director 07:46Z ruling (a); FUN-CHECK: fight 1 felt slow)
 ringFrom:150      // px radius the ring closes from
});
export const ringScale=noPerfect=>(noPerfect|0)>=POUNCE.assistAfter?POUNCE.assistRing:1;
// lead = seconds between the dodge tap and the impact. The plan's window is the last .35 s; the rule-13 slow ring only gives more time to see it coming, it does not widen the window (starbell-10 J2 lane: a widened window let the sloppy bot reach 2/2 in 7/12)
export const gradeDodge=lead=>lead<=POUNCE.perfect+1e-9?'perfect':'early';
export const hitMul=s=>s?.counter?POUNCE.counterMul:s?.armour?POUNCE.armourMul:1;
export const hitTone=s=>s?.counter?'gold':s?.armour?'grey':'white';
export const TONE=Object.freeze({gold:'#ffd36b',grey:'#a9a9b4',white:'#ffffff'});
export const armourAfter=({perfects=0,since=0}={})=>!((perfects|0)>=POUNCE.need||since>=POUNCE.armourBreak);
export const T=Object.freeze({
 perfect:['准！','Perfect!'],early:['早了','Early'],earlyLine:['早了：擦伤！金圈快碰到小猫时再闪','Early: grazed! Dodge as the ring nears your cat'],
 counter:['反击！','Counter!'],armour:['有护甲：闪开它的猛扑再反击','Armoured: dodge, then counter'],
 broke:['护甲裂开了！','Armour cracked!'],slow:['慢一点：金圈快碰到小猫时再闪','Slower: dodge as the ring nears your cat'],
 mark0:['准 2 次：+1 铃音（长椅上疗伤用）','2 Perfects: +1 Chime (heals at the bench)'],got:['准 2 次！+1 铃音','2 Perfects! +1 Chime'],
 practice:['金圈快碰到时闪','Wait for it'],/* floats keep 11 characters; the coach line says the whole cue */
 hud:d=>['准 '+Math.min(POUNCE.need,d|0)+'/'+POUNCE.need,'Perfect '+Math.min(POUNCE.need,d|0)+'/'+POUNCE.need]
});
