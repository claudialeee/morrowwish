// Starbell echo chimes: sampled bells on their own AudioContext, honouring the global sound toggle.
const FILES={g4:"bell-g4.ogg",c5:"bell-c5.ogg",e5:"bell-e5.ogg"};
const FREQ={g4:392,c5:523.25,e5:659.25};
let ctx=null,out=null;const buffers={};
const enabled=()=>window.MorrowwishAudio?.isEnabled?.()!==false;
function ensure(){
 if(ctx)return ctx;
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return null;
 try{ctx=new A();out=ctx.createGain();out.gain.value=.55;out.connect(ctx.destination);}catch{ctx=null;return null;}
 for(const [k,f] of Object.entries(FILES))fetch(new URL("../../assets/quality-audio/"+f,import.meta.url)).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(a=>ctx.decodeAudioData(a)).then(b=>{buffers[k]=b;}).catch(()=>{});
 return ctx;
}
export function unlockEcho(){const c=ensure();try{c?.resume?.()?.catch?.(()=>{});}catch{}}
function voice(c,note,rate,volume,at){
 const g=c.createGain();g.gain.value=volume;g.connect(out);
 if(buffers[note]){const s=c.createBufferSource();s.buffer=buffers[note];s.playbackRate.value=rate;s.connect(g);s.start(at);return;}
 // Fallback until the sample decodes: three inharmonic partials with a bell-like decay.
 for(const [m,v] of [[1,1],[2.76,.35],[5.4,.12]]){const o=c.createOscillator(),e=c.createGain();o.frequency.value=FREQ[note]*rate*m;e.gain.setValueAtTime(v*.3,at);e.gain.exponentialRampToValueAtTime(.0001,at+.9/m);o.connect(e);e.connect(g);o.start(at);o.stop(at+1);}
}
export function chime(note,{rate=1,volume=.8,cracked=false,delay=0}={}){
 if(!enabled())return;const c=ensure();if(!c||c.state==="closed")return;
 const fx=Number(window.MorrowwishAudio?.status?.()?.volume??1);out.gain.value=.55*Math.max(0,Math.min(1,fx));if(!out.gain.value)return;
 const at=c.currentTime+delay;
 voice(c,note,rate,volume,at);
 if(cracked)voice(c,note,rate*1.06,volume*.7,at+.012);
}
export function chord(rate=1){chime("g4",{rate});chime("c5",{rate,delay:.11});chime("e5",{rate,delay:.22});}
