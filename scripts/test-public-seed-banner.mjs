// R8 regression test: the public daily banner (public/upgrade.js, loaded by /parcel-panic/ and /flip-dash/) must show a
// ?seed= value as text, never as markup. It runs the real banner statements from public/upgrade.js in node:vm with a small
// element stub that records every innerHTML string, and it fails if any of them carries the seed, or if the seed does not
// reach the banner's <strong> as textContent. It also checks that both index.html pages load that upgrade.js.
// Usage: node scripts/test-public-seed-banner.mjs [root]   (root defaults to the repo; pass an export of another commit)
import fs from "node:fs";import path from "node:path";import vm from "node:vm";import assert from "node:assert/strict";
const root=path.resolve(process.argv[2]||path.join(path.dirname(new URL(import.meta.url).pathname),".."));
const read=f=>fs.readFileSync(path.join(root,f),"utf8");
const src=read("public/upgrade.js");
let fails=0;const check=(name,fn)=>{try{fn();console.log("ok   "+name);}catch(e){fails++;console.log("FAIL "+name+": "+e.message);}};

// The seed comes straight from the URL, cut to 32 characters.
check("seed is read from ?seed= (cut to 32 chars)",()=>assert.ok(src.includes('seed=(params.get("seed")||dt).slice(0,32)')));
for(const page of ["public/parcel-panic/index.html","public/flip-dash/index.html"])
 check(page+" loads /upgrade.js",()=>assert.match(read(page),/<script src="\/upgrade\.js(\?v=[^"]*)?"><\/script>/));

// The banner statements: from creating the goal element up to inserting it into the page.
const a=src.indexOf('const goal=document.createElement("div")'),b=src.indexOf('document.querySelector(".game-frame").before(goal);',a);
check("banner code found",()=>assert.ok(a>=0&&b>a));
function el(tag,log){const e={tag,className:"",kids:[],text:null,html:"",
 set innerHTML(v){v=String(v);log.push(v);this.html=v;this.kids=[...v.matchAll(/<(\w+)[^>]*>([^<]*)<\/\1>/g)].map(m=>{const k=el(m[1],log);k.text=m[2];return k;});},get innerHTML(){return this.html;},
 set textContent(v){this.text=String(v);},get textContent(){return this.text;},
 querySelector(sel){return this.kids.find(k=>k.tag===sel)||null;}};return e;}
function banner(seed,beat){const log=[],ctx={document:{createElement:t=>el(t,log)},seed,beat,id:"parcel-panic"};
 vm.runInNewContext(src.slice(a,b)+";this.__goal=goal;",ctx);return {log,goal:ctx.__goal};}

const PAYLOADS=['<img src=x onerror=__xss=1>','<script>__xss=1</script>','"><svg onload=__xss=1>','<b>bold</b>'];
for(const raw of PAYLOADS){const seed=raw.slice(0,32);
 check("seed "+JSON.stringify(seed)+" is never written as markup",()=>{const {log}=banner(seed,12);
  assert.ok(log.length>0,"banner sets its layout");for(const h of log)assert.ok(!h.includes(seed),"innerHTML carries the seed: "+h);});
 check("seed "+JSON.stringify(seed)+" shows as text in the banner",()=>{const {goal}=banner(seed,12),s=goal.querySelector("strong");
  assert.ok(s,"banner has a <strong> for the seed");assert.equal(s.textContent,seed);});}
check("a plain date seed still shows",()=>{const {goal}=banner("2026-12-21",0);assert.equal(goal.querySelector("strong")?.textContent,"2026-12-21");
 assert.ok(goal.innerHTML.startsWith('<span>DAILY UTC SEED: <strong>'));assert.ok(goal.innerHTML.includes("BEAT YOUR PERSONAL BEST"));});
check("beat is a number in the banner",()=>{const {goal}=banner("2026-12-21",12);assert.ok(goal.innerHTML.includes("BEAT 12 POINTS"));});

console.log(fails?"FAIL test-public-seed-banner ("+fails+")":"PASS test-public-seed-banner");process.exit(fails?1:0);
