// VIP Starbell pace r5 (PA ruling on checker B item 2): the poise label's state words follow live state (state slots, not
// timed text); its teaching gloss is a hint that may end only on its action (a stagger or guard break) and never shows again
// in the same fight once that action is done. Used by pace-slot-scan.mjs; unit-tested by pace-gloss-rule.test.mjs.
export const GLOSS=/打空它会虚弱|empty it to stagger/,ACT=/^(虚弱|破防|Staggered|Guard Broken)$/;
// the state word is the label's last part once the gloss is taken off (the gloss itself contains 虚弱: never its own action)
export const stateWord=t=>String(t).split(' · ').filter(x=>!GLOSS.test(x)).slice(-1)[0]||'';
// events: [{kind:'poise',text,at,end,scene}]; rt(text) = reading time in ms. A fight is the chain of poise labels in one scene with gaps under 500 ms.
export function poiseCheck(events,rt){
  const fails=[],states=new Set(),poise=events.filter(x=>x.kind==='poise');
  for(const e of poise){states.add(stateWord(e.text));if(!GLOSS.test(e.text))continue;
    const dur=(e.end??Infinity)-e.at,chain=poise.filter(x=>x.scene===e.scene).sort((a,b)=>a.at-b.at);let k=chain.indexOf(e),j=k;
    while(j>0&&chain[j-1].end!=null&&chain[j].at-chain[j-1].end<=500)j--;
    const nxt=chain.filter(x=>x!==e&&x.at>=e.end-60&&x.at<=e.end+200)[0];
    if(chain.slice(j,k).some(x=>ACT.test(stateWord(x.text))))fails.push(`T20 teaching gloss shown again in the same fight after its action (${Math.round(dur)} ms): ${e.text.slice(0,60)}`);
    else if(e.end!=null&&dur+120<rt(e.text)&&!(nxt&&ACT.test(stateWord(nxt.text))))fails.push(`A3 teaching gloss ${Math.round(dur)} ms < RT ${Math.round(rt(e.text))}, not ended by its action: ${e.text.slice(0,60)}`);}
  return {fails,states:[...states]};
}
