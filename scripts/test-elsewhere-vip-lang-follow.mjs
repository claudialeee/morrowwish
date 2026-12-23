// Bar C (jxianhua 12-22, PA 12-23): the Elsewhere VIP opens in the homepage's language. Node port of Tiny Town's lw-lang-follow:
// each case runs the homepage's language pick (public/lang.js), then the VIP page's two picks (dreams.js and _shared/lang.js)
// on the same storage, with a browser language that disagrees, and requires all three to match. URL and saved choices still win.
import fs from 'node:fs';
import vm from 'node:vm';
const pick=(file)=>{const src=fs.readFileSync(file,'utf8');const m=src.match(/let lang=\(\(\)=>\{[\s\S]*?\}\)\(\);/);if(!m)throw Error('no language pick in '+file);return m[0]};
const HOME=pick('public/lang.js'),DREAMS=pick('src/vip-games/elsewhere/dreams.js'),SHARED=pick('src/vip-games/elsewhere/_shared/lang.js');
// The VIP page prefixes storage keys except morrowwish.language, so the homepage's saved choice reaches the game as is.
if(!/K=new Set\(\["morrowwish\.language"/.test(fs.readFileSync('src/vip-games/elsewhere/index.html','utf8')))throw Error('bar C: the VIP page must share morrowwish.language unprefixed');
const run=(code,{store,browser,search=''})=>{const ctx={URLSearchParams,location:{search},navigator:{language:browser,languages:[browser]},
 localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v))}};vm.createContext(ctx);return vm.runInContext('const KEY="morrowwish.language";'+code+';lang',ctx)};
const cases=[
 {name:'first visit, en-US browser',browser:'en-US',saved:null},
 {name:'first visit, zh-CN browser',browser:'zh-CN',saved:null},
 {name:'Chinese chosen, en-US browser',browser:'en-US',saved:'zh'},
 {name:'English chosen, zh-CN browser',browser:'zh-CN',saved:'en'},
 {name:'?lang=en on the game, zh saved',browser:'zh-CN',saved:'zh',gameSearch:'?lang=en',want:'en'}];
let bad=0;
for(const c of cases){const store=new Map(c.saved?[['morrowwish.language',c.saved]]:[]);
 const home=run(HOME,{store,browser:c.browser});const o={store,browser:c.browser,search:c.gameSearch||''};
 const d=run(DREAMS,o),sh=run(SHARED,o),want=c.want||home;
 const ok=d===want&&sh===want&&(c.saved||home==='zh');console.log((ok?'PASS':'FAIL')+' '+c.name+': home '+home+' -> dreams '+d+', shared '+sh+(c.want?' (url wins)':''));if(!ok)bad++}
if(bad){console.log('FAIL lang-follow ('+bad+')');process.exit(1)}
console.log('Elsewhere VIP lang-follow: '+cases.length+' cases, the game follows the homepage (zh on a first visit)');
