// Offline candidate search. Only the independent unmodified-game replay gate certifies layouts.
function generate(source,roomIds,target=3){
 const config={room:0,fish:null},nop=()=>{},nodes=new Map(),ctx=new Proxy({},{get:()=>nop});
 function el(id){return{id,style:{setProperty:nop},classList:{add:nop,remove:nop,toggle:nop},hidden:id==="resetConfirm",appendChild:nop,setAttribute:nop,querySelectorAll:()=>[],addEventListener:nop,getContext:()=>ctx,getBoundingClientRect:()=>({width:840,height:588})}}
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,el(id));return nodes.get(id)},createElement:el,querySelector:()=>null,querySelectorAll:()=>[]},window={MorrowwishI18n:{get:()=>'en'},arcadeMetric:nop,addEventListener:nop};
 let g=source.replace(/function randomRoom\(\)\{return [^\n]+\}/,"function randomRoom(){return config.room}").replace(/if\(daily\)\{const r=rnd\(seedDay\*13\+91\),possible=.*?\n.*?\n.*?\}\}/s,"if(daily&&config.fish){fish.splice(0,fish.length,...config.fish.map(([x,y])=>({x,y})));}").replace("window.__PAWSIBLY_TEST__={","window.__PAWSIBLY_TEST__={setState:v=>s=v,setSkin:v=>save.cat=v,wait:waitTurn,").replace("function syncUI(){","function syncUI(){return;").replace("function addStat(name,n=1){","function addStat(name,n=1){return;").replace("function saveGame(){","function saveGame(){return;").replace("function popup(k){","function popup(k){return;").replace("function throwStars(p,color){","function throwStars(p,color){return;");
 if(!g.includes("if(daily&&config.fish)"))throw Error("Daily layout injection anchor missing");
 const args={config,window,document,performance:{now:()=>1000},navigator:{},Date,Math,console:{log:nop},URLSearchParams:class {get(){return null}has(){return false}},location:{search:''},localStorage:{getItem:()=>null,setItem:nop,removeItem:nop},requestAnimationFrame:nop,setInterval:()=>1,clearInterval:nop,setTimeout:()=>1,clearTimeout:nop};
 new Function(...Object.keys(args),g)(...Object.values(args));const t=window.__PAWSIBLY_TEST__;
 const ds={R:[1,0],D:[0,1],L:[-1,0],U:[0,-1],W:null},pk=p=>p?p.x+","+p.y:"-",dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y),sk=s=>[...s].sort().join(";");
 function clone(s){const n={...s};for(const k of ['taken','broken','itemsTaken','gardenRustles','shadowVisits'])n[k]=new Set(s[k]);for(const k of ['fishHaul','newCats','newBadges'])n[k]=[...s[k]];return n}
 function stateKey(s){return [pk(s.cat),pk(s.human),pk(s.catFrom),pk(s.vacuum),s.vacuumDir,s.patrol,pk(s.noise),s.alert,pk(s.lastSeen),s.guardMode,s.searchTurns,s.curiosityCooldown,s.lightTurns,sk(s.taken),s.broken.size,s.exposure,s.everSpotted,sk(s.itemsTaken),s.distractionTurns,s.yarn,s.yarnThrows,s.sleepTurns,s.nearMisses,s.pressure,s.creakTriggered,sk(s.shadowVisits),sk(s.gardenRustles),s.finalAlert,s.steps%2].join("|")}
 function perform(a,s){t.setState(s);if(a[0]==="Y"){const d=a.slice(1).split(",").map(Number);t.throwYarn();if(!t.throwYarnTo({x:d[0],y:d[1]})){if(t.isAiming())t.throwYarn();return false}let n=0;while(t.isChasing()&&n++<24)t.advanceYarnChase();return !t.isChasing()}else if(ds[a])t.move(...ds[a]);else t.wait();return true}
 function good(s){return s.winning&&s.resultStars===3&&s.got===4&&s.caughtCount===0&&s.resultBonus}
 function replay(skin,route){t.setSkin(skin);t.choose(0,true);const s=t.getState(),tiles=[];for(const a of route){const before=s.steps;if(!perform(a,s)||s.steps!==before+1||s.caughtCount||s.done&&!s.winning)return null;tiles.push([s.cat.x,s.cat.y]);}return good(s)?{steps:s.steps,spotted:s.spottedCount,tiles}:null}
 function solve(skin,width){t.setSkin(skin);t.choose(0,true);const start=t.getState(),memo=new Map(),limit=start.room.goal+4;
  function lower(p,gs,door){if(!gs.length)return dist(p,door);let k=pk(p)+"|"+gs.map(pk).join(";");if(memo.has(k))return memo.get(k);let v=Math.min(...gs.map((q,i)=>dist(p,q)+lower(q,gs.filter((_,j)=>i!==j),door)));memo.set(k,v);return v}
  function score(s){const goals=s.fish.filter(f=>!s.taken.has(pk(f)));if(s.index===0&&!s.broken.size)goals.push(...s.vases);if([2,7].includes(s.index)&&!s.hasRelic)goals.push(s.relic);let base=lower(s.cat,goals,s.door);if(s.index===5&&!s.gardenRustles.size)base+=1.8;if(s.index===6&&s.shadowVisits.size<2)base+=(2-s.shadowVisits.size)*2.5;if(s.index===3&&!s.yarnThrows)base+=s.yarn?3:5;return base-s.got*.15+(s.nearMisses||0)*.8+(s.exposure||0)*.5}
  let beam=[{s:clone(start),r:[]}],visited=new Set();
  const yarnActions=["Y8,1","Y9,0","Y0,0","Y0,6","Y9,6","Y8,5","Y4,0","Y6,0","Y9,3","Y7,2","Y2,6","Y4,6","Y9,5"];
  for(let depth=0;depth<limit&&beam.length;depth++){
   const next=[],seen=new Set();for(const v of beam){const actions=Object.keys(ds);
    if(v.s.yarn>0&&v.s.yarnThrows===0&&(v.s.steps<=10||v.s.index===3))actions.push(...yarnActions);
    for(const a of actions){const s=clone(v.s);if(!perform(a,s)||s.steps!==v.s.steps+1||s.caughtCount||s.nearMisses>=2||(s.index===4&&s.everSpotted))continue;const route=[...v.r,a];if(s.done){if(good(s))return route;continue}const k=stateKey(s);if(visited.has(k)||seen.has(k))continue;seen.add(k);let rank=score(s);if(rank>limit-s.steps+5)continue;next.push({s,r:route,score:rank})}}
   next.sort((a,b)=>a.score-b.score);beam=next.slice(0,width);for(const v of beam)visited.add(stateKey(v.s));
  }return null
 }
 const baseline=["RRUYDRRRRDDDLLLLRRRRRR","RDDRRRDUURUDLDDRLUUURRRRDDDD","DDDRRRLLRDDRURRUUUURRUDLLLDRDRRRDDD","RRUDLURRRRRRRDDDLDLLLLUUUDDDRRDRRRD","RURRRRRDDDRDDLLLLLRRRDRRR","RUDDDDDWUUUURRRDRRDDDDRR","DRRUWWURRRRRDDLDDLLLDLDRRRRRR","RDDDRUDUUUURRRRRDDDDLDDRR"].map((r,i)=>[...(i===3?["Y7,2"]:[]),...r.split("").map(x=>x==="Y"?"Y9,0":x)]);
 const all=[];for(const room of roomIds){
  config.room=room;config.fish=null;t.setSkin(0);t.choose(0,true);const start=t.getState();
  const baseFish=start.fish.map(p=>[p.x,p.y]),excluded=new Set([start.cat,start.human,start.door,...start.vases,...start.boxes,...Object.values(start.extras).filter(Array.isArray).map(([x,y])=>({x,y}))].map(pk));
  const legal=p=>!excluded.has(p.join(","))&&!["#","S"].includes(start.grid[p[1]][p[0]]);
  const extrasRoutes=room===0?[baseline[0],"RURYDRRRRDDDLLLLRRRRRR".split("").map(x=>x==="Y"?"Y9,0":x)]:room===7?["R R D D D R D D R R Y0,0 U U U U R R D D R D D".split(" ")]:room===4?["D L D R D R U Y0,6 R R R R R U U D D D R D R D".split(" ")]:[];
  const known=[baseline[room],...extrasRoutes];let count=0,seenLayouts=new Set();
  function validate(fish,allowSearch){
   config.fish=fish;const hash=fish.map(p=>p.join(",")).sort().join(";");if(seenLayouts.has(hash))return null;seenLayouts.add(hash);
   let routes=[],results=[];
   for(let skin=0;skin<5;skin++){
    let route=null,result=null;
    for(const candidate of [...routes,...known]){result=replay(skin,candidate);if(result){route=candidate;break}}
    if(!route&&allowSearch){route=solve(skin,200)||solve(skin,650);if(route)result=replay(skin,route)}
    if(!route||!result)return null;
    routes.push(route);results.push(result);
   }
   for(const r of routes)if(!known.some(k=>k.join(" ")===r.join(" ")))known.push(r);
   const variant={room,fish,routes:routes.map(r=>r.join(" ")),results:results.map(({steps,spotted})=>({steps,spotted}))};
   all.push(variant);count++;return results;
  }
  // First use the existing campaign layout as a seed, then move fish onto
  // alternative legal floor tiles visited by the real witness routes.
  let seeds=[];
  if(room===4)seeds.push([[7,4],[0,3],[1,4],[7,1]]);
  if(room===7)seeds.push([[6,6],[7,2],[5,6],[4,4]]);
  seeds.push(baseFish);
  let first=null;
  for(const f of seeds){const r=validate(f,true);if(r){first={fish:f,results:r};break}}
  if(first){
   const common=first.results[0].tiles.filter(p=>legal(p)&&first.results.every(r=>r.tiles.some(q=>q.join(",")===p.join(","))));
   const unique=[...new Map(common.map(p=>[p.join(","),p])).values()];
   const candidates=[];
   for(let i=0;i<4;i++)for(const p of unique){if(first.fish.some(q=>q.join(",")===p.join(",")))continue;const f=first.fish.map((q,j)=>j===i?p:q);candidates.push(f)}
   for(const f of candidates){if(count>=target)break;validate(f,false)}
   if(count<target)for(const f of candidates){if(count>=target)break;const hash=f.map(p=>p.join(",")).sort().join(";");seenLayouts.delete(hash);validate(f,true)}
  }
 }
 return all;
}

export { generate };
