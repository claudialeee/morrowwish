/* VIP Tiny Town: tells the music player which scene is on screen, and shows the music credits.
 * Gone to the Sea (long-way): title (title screen, the Day 0 "I quit" card, a morning story card), town (strolling),
 * travel (walking in the outer isles, the hills behind the tunnel or the river bend), evening (evening card and its
 * town secrets), boss (the quit-day boss fights), ending (the Day 12 evening). Classic: classic, freedays (a free-day
 * trip). Forever Sunday plays its own track (sunday.js); this file only adds the credits there.
 * Music: every recording is CC BY 4.0 (Kevin MacLeod, Scott Buckley) or CC0 (FreePD), self-hosted in _shared/audio/. */
(()=>{'use strict';
const CREDITS=[
 ['Journeys','旅程','sb'],['Happy Whistling Ukulele','开心的口哨与尤克里里','pd'],['Wanderlust','远方','sb'],['Evening','傍晚','km'],
 ['Sunday Dub','周日 Dub','km'],['The Long Way Home','回家的远路','sb'],['Castles in the Sky','空中城堡','sb'],['Happiness','幸福','sb'],
 ['Life Is','生活如是','sb']
];
const zh=()=>document.documentElement.lang.startsWith('zh');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const KM='<a href="https://incompetech.com/music/royalty-free/" target="_blank" rel="noopener noreferrer">Kevin MacLeod (incompetech.com)</a>';
const SB='<a href="https://www.scottbuckley.com.au/library/" target="_blank" rel="noopener noreferrer">Scott Buckley (scottbuckley.com.au)</a>';
const BY='<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>';
function line([en,cn,by]){
 const z=zh(),who=by==='km'?KM:by==='sb'?SB:'Kevin MacLeod (FreePD.com)';
 if(by==='pd')return z?'《'+esc(cn)+'》“'+esc(en)+'” 作者 '+who+' · 公有领域 CC0':'“'+esc(en)+'” by '+who+' · public domain (CC0)';
 return z?'《'+esc(cn)+'》“'+esc(en)+'” 作者 '+who+' · 采用 '+BY+' 授权':'“'+esc(en)+'” by '+who+' · Licensed under '+BY;
}
let foot=null;
function credits(){
 if(!document.body)return;
 if(!foot){
  foot=document.createElement('footer');foot.className='tt-music-credits';foot.dataset.ttMusicCredits='1';
  const css=document.createElement('style');
  css.textContent='.tt-music-credits{max-width:860px;margin:14px auto 22px;padding:0 14px;font:500 12px/1.55 system-ui,sans-serif;color:#6f6a63}.tt-music-credits summary{cursor:pointer;font-weight:750;min-height:24px}.tt-music-credits span{display:block}.tt-music-credits a{color:inherit}';
  document.head.appendChild(css);
  const main=document.querySelector('main');
  if(main)main.insertAdjacentElement('afterend',foot);else document.body.appendChild(foot);
 }
 const open=foot.querySelector('details')?.open;
 foot.innerHTML='<details'+(open?' open':'')+'><summary>'+(zh()?'♫ 音乐':'♫ Music')+'</summary>'+CREDITS.map(c=>'<span class="tt-music-track">'+line(c)+'</span>').join('')+'</details>';
 foot.lang=zh()?'zh-CN':'en';
}
// Scene of the long-way stroll from its UI state (window.LongWayStrollUI) and the fight layer (window.LongWayFights).
const TRAVEL=new Set(['islands','hills','river']);
function strollScene(U){
 if(window.LongWayFights?.active?.()||document.body.classList.contains('tf-on'))return 'boss';
 const mod=U.modal,day=U.progress?.dayIndex;
 if(mod==='evening'&&typeof day==='number'&&day-1===(window.LongWayStory?.ENDING_DAY??11))return 'ending';
 if(mod==='evening')return 'evening';
 if(U.view==='title'||mod==='stake'||mod==='invite'&&document.querySelector('#lwModalRoot .nz-story'))return 'title';
 // The journal keeps whatever is playing, except a boss fight replayed from it, which ends there.
 if(U.view!=='game')return U.view==='journal'&&last==='boss'?'title':null;
 const m=U.map,s=U.state,t=m&&s&&s.pos?m.tiles?.[s.pos.y*m.w+s.pos.x]:null;
 return t&&TRAVEL.has(t.zone)?'travel':'town';
}
function classicScene(){
 const f=document.getElementById('freedomModal');
 return f&&!f.hidden&&f.classList.contains('show')?'freedays':'classic';
}
// Walking along a zone edge must not flip tracks every step: town and travel change only after 2 s in the new zone.
let last=null,pendingWalk=null,since=0;
function tick(){
 const M=window.MorrowwishMusic,U=window.LongWayStrollUI;
 if(!M?.switchScene)return;
 let next=null;
 try{next=U?strollScene(U):document.getElementById('freedomModal')||/\/tiny-town\/classic(\/|$)/.test(location.pathname)?classicScene():null}catch{next=null}
 if(!next)return;
 const walk=(next==='town'||next==='travel')&&(last==='town'||last==='travel');
 if(walk&&next!==last){
  if(pendingWalk!==next){pendingWalk=next;since=performance.now();return}
  if(performance.now()-since<2000)return;
 }
 pendingWalk=null;
 if(next!==last){last=next;M.switchScene(next)}
}
function boot(){
 credits();
 window.addEventListener('morrowwish-language-change',()=>setTimeout(credits,0));
 new MutationObserver(()=>{if(foot&&foot.lang!==(zh()?'zh-CN':'en'))credits()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 if(!/\/tiny-town\/sunday(\/|$)/.test(location.pathname)){tick();setInterval(tick,300)}
}
window.TinyTownSceneMusic={scene:()=>last,credits:CREDITS.map(c=>c[0])};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
