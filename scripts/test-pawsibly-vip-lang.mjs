// VIP Pawsibly first-visit language (bar C): with no ?lang= and no saved choice the game is Chinese, as the homepage
// (public/lang.js) is. A URL choice and a saved choice (the homepage's switch) still win.
// Runs the VIP copy of lang.js in a node vm with a fake window, document, localStorage and navigator.
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const FILE="src/vip-games/pawsibly-innocent/_shared/lang.js";
const source=fs.readFileSync(FILE,"utf8");

function run({search="",saved=null,navigator}){
  const store=new Map(saved==null?[]:[["morrowwish.language",saved]]);
  const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
  const documentElement={lang:""};
  const document={documentElement,readyState:"loading",addEventListener(){},body:null,title:"",getElementById:()=>null,querySelector:()=>null};
  const context={document,localStorage,location:{search,href:"https://local.test/pawsibly-innocent/"+search,pathname:"/pawsibly-innocent/",hash:""},
    URLSearchParams,URL,history:{state:null,replaceState(){}},addEventListener(){},dispatchEvent(){},CustomEvent:class{}};
  if(navigator!==undefined)context.navigator=navigator;
  context.window=context;
  vm.createContext(context);
  new vm.Script(source,{filename:FILE}).runInContext(context);
  return {lang:context.MorrowwishI18n.get(),htmlLang:documentElement.lang};
}

const cases=[
  ["bar C: first visit with en-US gives zh, as the homepage (public/lang.js) does",{navigator:{languages:["en-US","en"],language:"en-US"}},"zh"],
  ["zh-CN gives zh",{navigator:{languages:["zh-CN","zh"],language:"zh-CN"}},"zh"],
  ["zh-TW gives zh",{navigator:{languages:["zh-TW"],language:"zh-TW"}},"zh"],
  ["navigator.language alone (zh-HK) gives zh",{navigator:{language:"zh-HK"}},"zh"],
  ["no navigator gives zh (the homepage's first-visit default)",{},"zh"],
  ["a saved zh with en-US gives zh",{saved:"zh",navigator:{languages:["en-US"],language:"en-US"}},"zh"],
  ["bar C: the homepage chose en (saved) with a zh-CN browser gives en",{saved:"en",navigator:{languages:["zh-CN"],language:"zh-CN"}},"en"],
  ["?lang=en with zh-CN gives en",{search:"?lang=en",navigator:{languages:["zh-CN"],language:"zh-CN"}},"en"],
];
let failed=0;
for(const [name,opts,want] of cases){
  try{const got=run(opts);assert.equal(got.lang,want,name);assert.equal(got.htmlLang,want==="zh"?"zh-CN":"en",name+" (html lang)");console.log("ok   "+name);}
  catch(e){failed++;console.log("FAIL "+name+": "+e.message.split("\n")[0]);}
}
// Bar C, game side (lw-lang-follow, Tiny Town worker): the game code's own language reads also fall back to zh, never en.
// act.js and classic/game.js read MorrowwishI18n at boot and on morrowwish-language-change. When the API (lang.js did not
// run) or the event detail is missing, the saved choice (homepage or in-game switch) decides; with none, Chinese, as the
// homepage. An explicit en still wins. Runs the shipped expressions, taken from the shipped files.
const CHANGE=/"morrowwish-language-change",e=>\{(lang=[^;]*;)/;
const GAME_READS=[
  ["act.js boot","src/vip-games/pawsibly-innocent/act.js",/^let lang=\(?window\.MorrowwishI18n[^;\n]*;/m,"boot"],
  ["act.js language change","src/vip-games/pawsibly-innocent/act.js",CHANGE,"event"],
  ["classic boot","src/vip-games/pawsibly-innocent/classic/game.js",/^let lang=\(?window\.MorrowwishI18n[^;\n]*;/m,"boot"],
  ["classic language change","src/vip-games/pawsibly-innocent/classic/game.js",CHANGE,"event"],
];
function readLang(helper,expr,kind,{api,detail,saved,storageThrows}){
  const window={};if(api!==undefined)window.MorrowwishI18n={get:()=>api};
  const localStorage={getItem:k=>{if(storageThrows)throw new Error("SecurityError");return k==="morrowwish.language"&&saved!=null?saved:null}};
  const ctx={window,localStorage};vm.createContext(ctx);
  const body=helper+(kind==="boot"?expr.replace(/^let /,"")+"return lang;":"let lang='?';const e="+JSON.stringify(detail===undefined?{}:{detail})+";"+expr+"return lang;");
  return new vm.Script("(()=>{"+body+"})()").runInContext(ctx);
}
for(const [name,file,re,kind] of GAME_READS){
  const src=fs.readFileSync(file,"utf8"),m=src.match(re),h=src.match(/^const savedLang=[^;\n]*;/m);
  try{assert.ok(m,name+": language read not found in "+file);
    const expr=m[1]||m[0],helper=h?h[0]:"";
    const rows=[["no MorrowwishI18n, nothing saved gives zh",{},"zh"],["MorrowwishI18n zh gives zh",{api:"zh"},"zh"],["MorrowwishI18n en (explicit choice) gives en",{api:"en"},"en"],
      ["no MorrowwishI18n, saved en (homepage or in-game choice) gives en",{saved:"en"},"en"],["no MorrowwishI18n, saved zh gives zh",{saved:"zh"},"zh"],
      ["no MorrowwishI18n, storage blocked gives zh",{storageThrows:true},"zh"],["MorrowwishI18n zh beats a stale saved en",{api:"zh",saved:"en"},"zh"]];
    if(kind==="event")rows.push(["event without detail and no API gives zh",{},"zh"],["event detail en gives en",{detail:{lang:"en"}},"en"],["event detail zh gives zh",{detail:{lang:"zh"},api:"en"},"zh"],["event without lang falls back to the API (en)",{detail:{},api:"en"},"en"]);
    for(const [row,opts,want] of rows){assert.equal(readLang(helper,expr,kind,opts),want,name+": "+row);console.log("ok   "+name+": "+row)}
  }catch(e){failed++;console.log("FAIL "+e.message.split("\n")[0]);}
}
// Load order: the game code reads MorrowwishI18n at boot, so lang.js must be a deferred script listed before it.
for(const [file,game] of [["src/vip-games/pawsibly-innocent/index.html","/pawsibly-innocent/act.js"],["src/vip-games/pawsibly-innocent/classic/index.html","/pawsibly-innocent/classic/game.js"]]){
  const tags=[...fs.readFileSync(file,"utf8").matchAll(/<script\b[^>]*>/g)].map(x=>x[0]);const name=file.replace("src/vip-games/pawsibly-innocent/","")+": lang.js is deferred and runs before "+game.split("/").pop();
  const li=tags.findIndex(t=>t.includes('src="/pawsibly-innocent/_shared/lang.js')),gi=tags.findIndex(t=>t.includes('src="'+game+"?")||t.includes('src="'+game+'"'));
  try{assert.ok(li>=0&&gi>=0,name+" (tags missing)");assert.ok(li<gi,name+" (order)");assert.ok(/\bdefer\b/.test(tags[li])&&/\bdefer\b/.test(tags[gi])&&!/\basync\b/.test(tags[li]+tags[gi]),name+" (defer)");console.log("ok   "+name)}
  catch(e){failed++;console.log("FAIL "+e.message.split("\n")[0]);}
}
// First paint: lang.js is deferred, so until it runs the page's own <html lang> is what the browser shows; it must be zh-CN.
for(const file of ["src/vip-games/pawsibly-innocent/index.html","src/vip-games/pawsibly-innocent/classic/index.html"]){
  const m=fs.readFileSync(file,"utf8").match(/<html lang="([^"]*)"/);const name=file.replace("src/vip-games/pawsibly-innocent/","")+": first paint <html lang> is zh-CN";
  try{assert.equal(m&&m[1],"zh-CN",name);console.log("ok   "+name)}catch(e){failed++;console.log("FAIL "+e.message.split("\n")[0]);}
}
assert.equal(failed,0,failed+" VIP Pawsibly language case(s) failed");
console.log("VIP Pawsibly first-visit language checks passed");
