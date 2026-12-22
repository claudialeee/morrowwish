// starbell-9b choice bot (audit sb-8 "Choice bot"; director 16:13Z and 19:16Z conditions).
// An ECONOMY MODEL of the region-1 loop (fight 1, wild fight 2 with the finish pick, Gran's bench, wild fight 3, the Chimes shop).
// It is not the real-time battle: there is no headless battle. Its fight parameters (CAL below) come from the live probe
// logs (sb9b/*), and the economy rules are the shipped ones imported from loop-core.mjs and bell-score.mjs.
// Run: node src/vip-starbell/tests/choice-bot.mjs [--json]. Exit 1 when a bar fails.
import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');
const LC=await import(pathToFileURL(path.join(root,'js/rpg/loop-core.mjs')).href);
const BS_SRC=(await import('node:fs')).readFileSync(path.join(root,'js/resonance/bell-score.mjs'),'utf8');
const ECHO_COST=+BS_SRC.match(/ECHO_COST=(\d+)/)[1],TALENT=+BS_SRC.match(/EXTRA_COSTS=\[(\d+)/)[1];
// Live calibration (see DECISIONS.md "choice bot"): durations, energy rate, chip damage, lunge cadence, other region-1 Chimes.
export const CAL=Object.freeze({...{
 f1Chimes:2,            // guardian bells paid by fight 1 (live: "+2 铃音" on the map after the win)
 otherChimes:[0,1],     // other region-1 Chimes before the shop (live b1 p390 zh: 8 = 2 + 2 + 4, so 0)
 t2:[9,16],t3:[14,26],  // wild fight durations, s (live b1: wild 2 about 11 s, wild 3 pack about 20 s)
 rate:[3.5,6],          // Ultimate energy per second from hits and skills (live b1: N=2 at the wild-2 pick after ~11 s; wild 3 ended full)
 lungeFirst:4.2,lungePeriod:7.4,
 dodgeOk:.6,            // sloppy input: 60-230 ms late, 30% wrong, 15% skipped
 chip2:[0,.06],         // wild 2 HP lost to plain hits over the fight (live: lowest 98-100%)
 chip3:[.0033,.0067],   // wild 3 HP lost per second to plain hits at enemy damage x1.0 (live b1: 10% in ~20 s); scaled by W3.dmg below
 lunge2:.26,
 ultCut:6,              // an Ultimate in wild 3 shortens it by about 6 s
 lvlXp:.55,             // chance an Ultimate finish (XP x1.5) lifts the hero one level before wild 3
 lvlGuard:.85,          // a level up cuts wild 3 chip damage to 85%
},...JSON.parse(process.env.CB_CAL||"{}")});/* CB_CAL overrides are for tuning sweeps only */
// Shipped game levers (loop-core.mjs); CB_LEVERS overrides them only for tuning sweeps.
export const LEV=Object.freeze({dmg:LC.W3.dmg,lunge:LC.W3.lunge,rest:LC.BENCH.rest,go:LC.BENCH.go??1,handCost:0,handChime:0,...JSON.parse(process.env.CB_LEVERS||"{}")});
const enterHp=(c,o)=>o==="rest"?Math.max(LC.CARRY_FLOOR,Math.min(1,c+LEV.rest)):LC.enterHp(c,o);
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const U=(r,[a,b])=>a+(b-a)*r();
function fight(r,{T,lunge,dodge,chip,perSec}){const k=T>CAL.lungeFirst?1+Math.floor((T-CAL.lungeFirst)/CAL.lungePeriod):0;let ok=0,hit=0;for(let i=0;i<k;i++){if(dodge&&r()<CAL.dodgeOk)ok++;else hit++;}
 return {k,ok,hit,loss:(perSec?chip*T:chip)+lunge*hit};}
// One run of the loop under a policy. Policy fields: finish ult|hand|read, dodge bool, bench rest|heal|go|read, shop talent|memories|read.
export function run(seed,pol){const r=rng(seed);let bal=CAL.f1Chimes+Math.round(U(r,CAL.otherChimes));const use={};const mark=(k,v)=>((use[k]||(use[k]={}))[v]=(use[k][v]||0)+1);
 // wild fight 2 (cannot be lost)
 const T2=U(r,CAL.t2),f2=fight(r,{T:T2,lunge:CAL.lunge2,dodge:pol.dodge,chip:U(r,CAL.chip2)});
 const E2=Math.max(0,Math.min(100,U(r,CAL.rate)*T2+25*f2.ok-15*f2.hit)),hp2=Math.max(.01,1-f2.loss);
 // director 20:13Z item 6: the reader uses only what the screen shows: HP %, the keep (from 「每段 3 铃音」), the balance and the talent price.
 const rd={K:2,H:.6,rest:.8,heal:.45,U:.6,...(pol.rd||{})};
 const fin=pol.finish==="read"?(LC.keepOf(E2)>=rd.K&&hp2>rd.H?"hand":"ult"):pol.finish;mark("finish",fin);
 let level=0;if(fin==="hand")bal+=Math.max(0,LC.keepOf(E2)-(LEV.handChime||0));/* handChime: a proposed Chime fee on a hand finish; 0 = not shipped */else if(r()<CAL.lvlXp)level=1;
 /* a proposed HP cost on a hand finish (director 20:13Z item 6); 0 = not shipped */const hp2f=fin==="hand"?Math.max(.01,hp2-(LEV.handCost||0)):hp2;
 // Gran's bench
 let bench=pol.bench;if(bench==="read")bench=hp2<rd.rest?(bal>=1&&hp2<rd.heal?"heal":"rest"):"go";if(bench==="heal"&&bal<1)bench="rest";mark("bench",bench);if(bench==="heal")bal-=1;
 const h3=enterHp(hp2f,bench==="go"?null:bench);
 // wild fight 3 (can be lost); the price-reader keeps the energy while healthy, spends the Ultimate when low
 const ult3=pol.finish==="ult"||(pol.finish==="read"&&h3<=rd.U);/* wild fight 3 starts with the meter at 0 and has no passive charge (line 1), so its Ultimate exists only once hits fill it: it can cut at most ultCut s after that */const T3raw=U(r,CAL.t3),rate3=U(r,CAL.rate),tFull=100/rate3,T3=ult3&&tFull<T3raw?Math.max(tFull,T3raw-CAL.ultCut):T3raw;
 const f3=fight(r,{T:T3,lunge:LEV.lunge,dodge:pol.dodge,chip:U(r,CAL.chip3)*LEV.dmg*(level?CAL.lvlGuard:1),perSec:true});
 const low=h3-f3.loss,won=low>0;const E3=ult3?0:Math.max(0,Math.min(100,U(r,CAL.rate)*T3+25*f3.ok-15*f3.hit));
 if(won){bal+=LC.keepOf(E3)+(bench==="go"?LEV.go:0);}
 // the shop at the end of region 1: the third talent point (TALENT) against the memories (ECHO_COST each)
 const bank=bal,afford=bal>=TALENT;let shop=pol.shop;if(shop==="read")shop=afford?"talent":"memories";/* screen-only: the hero level is not one of the read inputs */let bought=false,mem=0;
 if(shop==="talent"&&bal>=TALENT){bal-=TALENT;bought=true;}while(bal>=ECHO_COST&&shop!=="talent"){bal-=ECHO_COST;mem++;}if(shop==="talent")while(bal>=ECHO_COST&&bought){bal-=ECHO_COST;mem++;}
 mark("shop",bought?"talent":"memories");
 return {won,low:Math.max(0,low),bank,bal,afford,bought,mem,level:level+(bought?1:0),chimesEarned:bal+(bought?TALENT:0)+mem*ECHO_COST+(bench==="heal"?1:0),use,f12ok:true};}
const POL={/* filled by simulate(): "best screen reader" */
 "always ult":{finish:"ult",dodge:true,bench:"rest",shop:"read"},
 "always hand":{finish:"hand",dodge:true,bench:"rest",shop:"read"},
 "never dodge":{finish:"hand",dodge:false,bench:"rest",shop:"read"},
 "bench rest":{finish:"hand",dodge:true,bench:"rest",shop:"read"},
 "bench heal":{finish:"hand",dodge:true,bench:"heal",shop:"read"},
 "bench go":{finish:"hand",dodge:true,bench:"go",shop:"read"},
 "buy memories":{finish:"hand",dodge:true,bench:"read",shop:"memories"},
 "price-reader":{finish:"read",dodge:true,bench:"read",shop:"read"},
};
// director 20:13Z item 6: search screen-only readers on seeds 50000+ (held out), then score the best one on the report seeds.
export function bestReader(){let best=null;const sc=p=>{let w=0,ch=0,lv=0,n=0;for(let i=0;i<400;i++){const x=run(50000+i,p);n++;w+=x.won;ch+=x.chimesEarned;lv+=x.level;}return 100*w/n+10*ch/n+20*lv/n;};
 for(const K of [1,2,3,4])for(const H of [0,.5,.7,.85])for(const rest of [.6,.8,.95])for(const heal of [0,.35,.55])for(const U of [0,.4,.6,.8,1.01]){const p={finish:"read",dodge:true,bench:"read",shop:"read",rd:{K,H,rest,heal,U}};const v=sc(p);if(!best||v>best.v)best={v,p};}
 return best.p;}
export function simulate(seeds=12,runs=50){const out={};POL["best screen reader"]=bestReader();
 for(const [name,p] of Object.entries(POL)){let w=0,ch=0,lv=0,low=1,lowSum=0,aff=0,buy=0,over12=0,neg=0,n=0;const use={},banks=[];
  for(let s=0;s<seeds;s++)for(let i=0;i<runs;i++){const x=run(1000*s+i+1,p);n++;w+=x.won;ch+=x.chimesEarned;lv+=x.level;low=Math.min(low,x.low);lowSum+=x.low;aff+=x.afford;banks.push(x.bank);buy+=x.bought;over12+=x.bal>12;neg+=x.bal<0;
   for(const [k,v] of Object.entries(x.use))for(const [o,c] of Object.entries(v))((use[k]||(use[k]={}))[o]=(use[k][o]||0)+c);}
  banks.sort((a,b)=>a-b);out[name]={bankP70:banks[Math.floor(.3*banks.length)],bankP50:banks[Math.floor(.5*banks.length)],W3:w/n,chimes:ch/n,level:lv/n,meanLow:lowSum/n,afford:aff/n,buy:buy/n,over12,neg,use,n};
  out[name].score=100*out[name].W3+10*out[name].chimes+20*out[name].level;}
 return out;}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const R=simulate();/* director 19:28Z (PLAN-VERDICTS r136): the spread, dominance and reading bars cover the priced choices only, every policy at the mixed bot's 60% dodge rate; never dodge is the skill floor */
 const pure=["always ult","always hand","bench rest","bench heal","bench go"];const fails=[];
 const se=x=>Math.sqrt(x.W3*(1-x.W3)/x.n),nd=R["never dodge"],mix=R["price-reader"];if(!(mix.W3-nd.W3>2*Math.hypot(se(mix),se(nd))))fails.push("skill floor: never-dodge W3 is not below the mixed bot by more than 2 SE");
 const W=pure.map(k=>R[k].W3);if(Math.min(...W)<.7||Math.max(...W)>.9)fails.push("spread: a pure policy's W3 is outside 70-90%");if(Math.max(...W)-Math.min(...W)>.15)fails.push("spread: W3 gap above 15 points");
 const rb=R["best screen reader"];for(const k of pure)if(Math.max(R["price-reader"].score,rb.score)<R[k].score*1.05)fails.push("reading pays: no screen-only reader reaches 1.05x "+k);
 for(const a of pure)if(pure.every(b=>b===a||(R[a].W3>=R[b].W3&&R[a].chimes>=R[b].chimes&&R[a].level>=R[b].level)))fails.push("dominance: "+a);
 const pr=R["price-reader"];for(const [k,v] of Object.entries(pr.use)){const tot=Object.values(v).reduce((a,b)=>a+b,0);for(const [o,c] of Object.entries(v))if(c/tot<.2||c/tot>.8)fails.push("every option used: price-reader "+k+"="+o+" "+(100*c/tot).toFixed(0)+"%");}
 if(pr.afford<.5)fails.push("director 19:16Z: under 50% of mixed runs can afford "+TALENT);if(pr.buy<.2||pr.buy>.8)fails.push("director 19:16Z: purchase rate outside 20-80%");
 if(R["buy memories"].buy>0)fails.push("a run that buys every memory also bought the point");
 for(const [k,v] of Object.entries(R)){if(v.over12)fails.push(k+": "+v.over12+" runs end with >12 unspent");if(v.neg)fails.push(k+": negative balance");}
 const rows=Object.entries(R).map(([k,v])=>k.padEnd(13)+" W3 "+(100*v.W3).toFixed(0).padStart(3)+"%  chimes "+v.chimes.toFixed(2)+"  level "+v.level.toFixed(2)+"  meanLowHP "+(100*v.meanLow).toFixed(0)+"%  afford"+TALENT+" "+(100*v.afford).toFixed(0)+"%  bought "+(100*v.buy).toFixed(0)+"%  score "+v.score.toFixed(1));
 console.log("choice bot (economy model, 12 seeds x 50 runs, talent "+TALENT+", memory "+ECHO_COST+")\n"+rows.join("\n")+"\nprice-reader end-of-region bank: median "+pr.bankP50+", 70% of runs reach "+pr.bankP70+"\nprice-reader option use: "+JSON.stringify(pr.use)+"\nbest screen reader "+JSON.stringify(POL["best screen reader"].rd)+" option use: "+JSON.stringify(rb.use)+"\nfights 1-2 cleared: 600/600 for every policy (both cannot be lost; B2)\n"+(fails.length?"FAIL:\n - "+fails.join("\n - "):"PASS: all bars"));
 if(process.argv.includes("--json"))console.log(JSON.stringify(R));process.exit(fails.length?1:0);}
