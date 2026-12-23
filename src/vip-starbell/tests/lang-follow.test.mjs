// Bar C (PA: Tiny Town lw-lang-follow at 146efa985 saw Starbell open in English after a zh homepage visit):
// the VIP Starbell copy of lang.js, run whole in a node vm, opens a first visit in the homepage's language (zh fallback,
// whatever the browser says); a saved homepage choice or ?lang= still wins. Same cases as lw-lang-follow, no browser.
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const FILES={starbell:path.join(here,'../game/_shared/lang.js'),home:path.join(here,'../../../public/lang.js')};
function run(file,{search='',saved=null,navigator={languages:['en-US','en'],language:'en-US'}}={}){
 const store=new Map(saved==null?[]:[['morrowwish.language',saved]]);
 const localStorage={getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
 const documentElement={lang:'',setAttribute(){},getAttribute(){return null;}};
 const document={documentElement,readyState:'loading',addEventListener(){},body:null,title:'',getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[]};
 const ctx={document,localStorage,navigator,location:{search,href:'https://local.test/vip/content/starbell/'+search,pathname:'/vip/content/starbell/',hash:''},
  URLSearchParams,URL,history:{state:null,replaceState(){}},addEventListener(){},removeEventListener(){},dispatchEvent(){},CustomEvent:class{},setTimeout(){},console};
 ctx.window=ctx;vm.createContext(ctx);new vm.Script(fs.readFileSync(file,'utf8'),{filename:file}).runInContext(ctx);
 const get=ctx.MorrowwishI18n?.get?.()||ctx.MorrowwishLanguage?.get?.()||null;return {lang:get,html:documentElement.lang,saved:store.get('morrowwish.language')||null};}
let n=0;const bad=[];const check=(name,fn)=>{try{fn();n++;}catch(e){bad.push(name+': '+e.message.split('\n')[0]);}};
const EN={languages:['en-US','en'],language:'en-US'},ZH={languages:['zh-CN'],language:'zh-CN'};
// lw-lang-follow: home visited with no pick (zh default), with "en" picked, with "zh" picked; then the game opens with no ?lang.
check('first visit after a zh-default homepage, on an English browser, opens in Chinese (html lang zh-CN)',()=>{const r=run(FILES.starbell,{navigator:EN});assert.equal(r.lang,'zh');assert.equal(r.html,'zh-CN');});
check('first visit on a Chinese browser opens in Chinese',()=>{assert.equal(run(FILES.starbell,{navigator:ZH}).lang,'zh');});
check('first visit with no navigator at all falls back to Chinese',()=>{assert.equal(run(FILES.starbell,{navigator:undefined}).lang,'zh');});
check('a homepage choice of English (saved) opens the game in English',()=>{const r=run(FILES.starbell,{saved:'en',navigator:ZH});assert.equal(r.lang,'en');assert.equal(r.html,'en');});
check('a homepage choice of Chinese (saved) opens the game in Chinese, even on an English browser',()=>{assert.equal(run(FILES.starbell,{saved:'zh',navigator:EN}).lang,'zh');});
check('?lang=en wins over a saved zh and is saved for the next visit',()=>{const r=run(FILES.starbell,{search:'?lang=en',saved:'zh'});assert.equal(r.lang,'en');assert.equal(r.saved,'en');});
check('every case matches the homepage public/lang.js',()=>{for(const c of [{navigator:EN},{navigator:ZH},{saved:'en'},{saved:'zh',navigator:EN},{search:'?lang=en'},{search:'?lang=zh',saved:'en'}]){const a=run(FILES.starbell,c).lang,b=run(FILES.home,c).lang;assert.equal(a,b,JSON.stringify(c)+' starbell '+a+' home '+b);}});
if(bad.length){console.error('lang-follow: '+bad.length+' failed\n - '+bad.join('\n - '));process.exitCode=1;}else console.log('VIP Starbell lang-follow: '+n+' checks pass (first visit follows the homepage, zh fallback; saved and ?lang= win)');
