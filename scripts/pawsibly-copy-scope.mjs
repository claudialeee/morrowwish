// Fail closed: only literal copy inside audited Pawsibly display dictionaries,
// strategy entries and canvas accessibility label may bypass full gameplay QA.
// Never execute candidate source; preserve syntax, keys, markup and placeholders.
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';
const game='public/pawsibly-innocent/game.js',html='public/pawsibly-innocent/index.html',css='public/pawsibly-innocent/single-screen.css';
const allowedTX=new Set('startHint back eyebrow subtitle missionLabel snackLabel scoreLabel moveLabel starLabel roomLabel closetLabel skinHint retry soundOn soundOff rulesKicker howTitle howBody ruleStep1Title ruleStep1Text ruleStep2Title ruleStep2Text ruleStep3Title ruleStep3Text ruleBonus tip mission daily room dailyRoom closed blocked caught closeCall bonusDone spotted last fish ready vase box hide winTitle win loseTitle lose tryAgain nextRoom again share shared shareText locked dailyName dailySub skinNames'.split(' '));
const allowedYarn=new Set('ready empty legend tool need vision quickReady quickAim quickChase cancel aim badTarget quickEmpty'.split(' '));
const allowedStrategy=new Set(['en','zh','enText','zhText']);
function shape(token,key){
  // Reject escape sequences, arbitrary HTML, entities, template syntax and
  // control characters. Preserve the known tip tags and placeholder names.
  const value=token.slice(1,-1);
  if(/[\\&\u0000-\u001f\u007f]/u.test(value))return token;
  const markup=key==='tip'?value.match(/<\/?(?:span|strong)>/g)||[]:[];
  const plain=key==='tip'?value.replace(/<\/?(?:span|strong)>/g,''):value;
  if(/[<>]/.test(plain))return token;
  const placeholders=plain.match(/\{[A-Za-z_][A-Za-z0-9_]*\}/g)||[];
  if(/[{}]/.test(plain.replace(/\{[A-Za-z_][A-Za-z0-9_]*\}/g,'')))return token;
  // Keep markup and placeholders in their original order and position relative
  // to other structural tokens, not just the number of tags.
  const structure=value.match(/<\/?(?:span|strong)>|\{[A-Za-z_][A-Za-z0-9_]*\}/g)||[];
  if(markup.length+placeholders.length!==structure.length)return token;
  return JSON.stringify(['COPY',...structure]);
}
function normalizeObject(line,keys){
  // The entire line must consist of a literal object, optionally prefixed
  // with en:/zh:, and optionally followed by a comma. No expressions/spreads.
  const prefix=/^\s*(?:(?:en|zh):)?\{/.exec(line);
  if(!prefix)return line;
  let pos=prefix[0].length,out=prefix[0];
  const keyPattern=/([A-Za-z][A-Za-z0-9]*):/y;
  const stringPattern=/"(?:[^"\\\r\n]|\\.)*"/y;
  function value(key){
    stringPattern.lastIndex=pos;const m=stringPattern.exec(line);
    if(!m)return false;
    out+=keys.has(key)?shape(m[0],key):m[0];pos=stringPattern.lastIndex;return true;
  }
  while(pos<line.length){
    keyPattern.lastIndex=pos;const k=keyPattern.exec(line);
    if(!k)return line;
    out+=k[0];pos=keyPattern.lastIndex;
    if(line[pos]==='['){
      out+='[';pos++;
      if(!value(k[1]))return line;
      while(line[pos]===','){out+=',';pos++;if(!value(k[1]))return line;}
      if(line[pos]!==']')return line;
      out+=']';pos++;
    }else if(!value(k[1]))return line;
    if(line[pos]==='}'){
      const tail=line.slice(pos);
      return /^},?$/.test(tail)?out+tail:line;
    }
    if(line[pos]!==',')return line;
    out+=',';pos++;
  }
  return line;
}
function normalizeSource(source){
  let mode=null,count=0;
  return source.split('\n').map(line=>{
    if(line==='const TX={'||line==='const YARN_LEGEND={'||line==='const STRATEGIES=['){
      mode=line==='const TX={'?allowedTX:line==='const YARN_LEGEND={'?allowedYarn:allowedStrategy;
      count=0;return line;
    }
    if(mode){
      if(line==='};'){mode=null;return line;}
      // Last strategy object ends with ]; on the same line.
      if(mode===allowedStrategy&&line.endsWith('];')){
        mode=null;return normalizeObject(line.slice(0,-2),allowedStrategy)+'];';
      }
      if(mode!==allowedStrategy&&(!/^(en|zh):\{/.test(line)||count>=2)){mode=null;return line;}
      if(mode===allowedStrategy&&!/^\s*\{en:/.test(line)){mode=null;return line;}
      count++;return normalizeObject(line,mode);
    }
    return line.replace(/c\.setAttribute\("aria-label",lang==="zh"\?("(?:[^"\\\r\n]|\\.)*"):("(?:[^"\\\r\n]|\\.)*")\)/g,(m,zh,en)=>'c.setAttribute("aria-label",lang==="zh"?'+shape(zh,'aria')+':'+shape(en,'aria')+')');
  }).join('\n');
}
export function literalCopyOnly(before,after){
  if(before===after)return false;
  try{new vm.Script(before);new vm.Script(after);}catch{return false;}
  return normalizeSource(before)===normalizeSource(after);
}
function normalizeHTML(source,kind){
  const pattern=kind==='copy'?/<script src="\/pawsibly-innocent\/game\.js\?v=[A-Za-z0-9._-]+" defer><\/script>/g:/<link rel="stylesheet" href="\/pawsibly-innocent\/single-screen\.css\?v=[A-Za-z0-9._-]+">/g;
  const matches=source.match(pattern)||[];
  if(matches.length!==1)return null;
  return source.replace(pattern,m=>m.replace(/\?v=[A-Za-z0-9._-]+/,'?v=SCOPE'));
}
export function pawsiblyFastScope(base,head){
  const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:16*1024*1024});
  const delta=git('diff','--no-renames','--name-status','-z',base,head,'--','public/pawsibly-innocent').split('\0').filter(Boolean);
  if(!delta.length||delta.length%2||delta.some((v,i)=>i%2===0&&v!=='M'))return 'full';
  const files=delta.filter((_,i)=>i%2===1);
  for(const [kind,file] of [['copy',game],['layout',css]]){
    if(!files.includes(file)||files.some(p=>p!==file&&p!==html))continue;
    if(files.includes(html)){
      const a=normalizeHTML(git('show',base+':'+html),kind),b=normalizeHTML(git('show',head+':'+html),kind);
      if(a===null||a!==b)continue;
    }
    if(kind==='copy'&&!literalCopyOnly(git('show',base+':'+game),git('show',head+':'+game)))continue;
    return kind;
  }
  return 'full';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(pawsiblyFastScope(process.argv[2],process.argv[3]));
