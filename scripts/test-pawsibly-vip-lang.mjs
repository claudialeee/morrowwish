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
assert.equal(failed,0,failed+" VIP Pawsibly language case(s) failed");
console.log("VIP Pawsibly first-visit language checks passed");
