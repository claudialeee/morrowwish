// The /vip/ game list (public/vip/index.html) in English: every numbered category label
// ("06 · 反应挑战") translates with its number kept ("06 · Reflex Challenge"), and zh is unchanged.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html=fs.readFileSync(new URL('../public/vip/index.html',import.meta.url),'utf8');
const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('const translations')&&s.includes('createTreeWalker'));
assert.ok(script,'the /vip/ page carries its translation script inline');
const labels=[...html.matchAll(/class="vip-game-label">([^<]*)</g)].map(m=>m[1]);
assert.equal(labels.length,8,'eight category labels on the list');

function run(lang){
 const nodes=labels.map(t=>({nodeValue:t,parentElement:{tagName:'SPAN'}}));
 const document={readyState:'complete',title:'',body:{},getElementById:()=>null,addEventListener(){},
  createTreeWalker:()=>{let i=0;return {nextNode:()=>nodes[i++]||null}}};
 const window={MorrowwishI18n:{get:()=>lang},addEventListener(){}};
 vm.runInNewContext(script,{window,document,NodeFilter:{SHOW_TEXT:4},WeakMap,console});
 return nodes.map(n=>n.nodeValue);
}

const en=run('en'),zh=run('zh'),fails=[];
en.forEach((t,i)=>{const num=labels[i].match(/^\s*(\d+)\s*·/)?.[1];
 if(/[\u3400-\u9fff]/.test(t))fails.push(`en label still Chinese: ${JSON.stringify(t)}`);
 else if(!num||!new RegExp('^\\s*'+num+' · \\S').test(t))fails.push(`en label lost its number: ${JSON.stringify(labels[i])} -> ${JSON.stringify(t)}`)});
zh.forEach((t,i)=>{if(t!==labels[i])fails.push(`zh label changed: ${JSON.stringify(labels[i])} -> ${JSON.stringify(t)}`)});
if(fails.length){console.error(fails.join('\n'));console.error(`\n${fails.length} /vip/ list label checks failed`);process.exit(1)}
console.log('VIP list labels: all 8 numbered categories translate in en with their numbers kept; zh unchanged: '+en.join(' | '));
