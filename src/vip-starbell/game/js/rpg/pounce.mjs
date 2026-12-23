// starbell-10 (NEXT-ROUND-PLAN rev 2): "catch the pounce". Pure rules, shared by the fight code and the tests.
// References: Bayonetta's Witch Time (an exact dodge opens a punish window) and Paper Mario's timed guard (a closing ring says when).
export const POUNCE=Object.freeze({
 perfect:.35,      // s before impact that counts as 「准！」
 slow:.5,          // s of real-time slow motion on a perfect
 counterS:3,       // s of the 「反击！」 window
 counterMul:3,     // hit multiplier inside the window
 perfectStun:3,    // s the beast is stunned after a perfect
 earlyStagger:1,   // s the beast staggers after an early (safe) dodge
 armourMul:.4,     // fight-1 hit multiplier while the armour is on
 need:2,           // perfects that break the armour (the HUD's n/2)
 armourBreak:30,   // s after the lessons: the armour breaks anyway (rule 13)
 assistAfter:3,    // lunges with no perfect before the ring slows (rule 13)
 assistRing:.4,    // ring speed after that
 period:4,         // s between fight-1 glows, start to start
 ringFrom:150      // px radius the ring closes from
});
export const ringScale=noPerfect=>(noPerfect|0)>=POUNCE.assistAfter?POUNCE.assistRing:1;
// lead = seconds between the dodge tap and the impact; scale = ring speed (a slower ring widens the window to match)
export const gradeDodge=(lead,scale=1)=>lead<=POUNCE.perfect/(scale||1)+1e-9?'perfect':'early';
export const hitMul=s=>s?.counter?POUNCE.counterMul:s?.armour?POUNCE.armourMul:1;
export const hitTone=s=>s?.counter?'gold':s?.armour?'grey':'white';
export const TONE=Object.freeze({gold:'#ffd36b',grey:'#a9a9b4',white:'#ffffff'});
export const armourAfter=({perfects=0,since=0}={})=>!((perfects|0)>=POUNCE.need||since>=POUNCE.armourBreak);
export const T=Object.freeze({
 perfect:['准！','Perfect!'],early:['早了','Early'],earlyLine:['早了：等圈合上再闪','Early: wait for the ring'],
 counter:['反击！','Counter!'],armour:['有护甲：闪开它的猛扑再反击','Armoured: dodge, then counter'],
 broke:['护甲裂开了！','Armour cracked!'],slow:['慢一点：圈合上就闪','Slower now: dodge as it closes'],
 mark0:['准 2 次：+1 铃音','2 Perfects: +1 Chime'],got:['准 2 次！+1 铃音','2 Perfects! +1 Chime'],
 practice:['圈合上时闪','Wait for it'],/* floats keep 11 characters; the coach line says the whole cue */
 hud:d=>['准 '+Math.min(POUNCE.need,d|0)+'/'+POUNCE.need,'Perfect '+Math.min(POUNCE.need,d|0)+'/'+POUNCE.need]
});
