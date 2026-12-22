// Completed-story archive: no engine, evidence, rewards, checkpoint or save writes.
const asset=p=>'assets/'+p;
const shot=(wide,tall,zh,en)=>({wide,tall,zh,en});
const group=(id,zh,en,frames)=>({id,zh,en,frames});
export const storyGallery=Object.freeze([
 group('prologue:P-01','序章 · 六地与星铃','Prologue · Six sanctuaries and the Star Bell',[
  ...[['harbor','风铃镇','Windchime Town','windchime-town-tall'],['forest','眠根林','Rootsleep Forest','rootsleep-forest'],['forge','千灯城','Lantern City','lantern-city'],['sky','云脊群岛','Skyspine Isles','skyspine-isles'],['library','月镜书库','Moonmirror Library','moonmirror-library-tall'],['starfall','星坠原','Starfall Expanse','starfall-expanse']].map(([id,zh,en,tall])=>shot('resonance-world-v2/'+id+'.webp','mobile-portrait/'+tall+'.webp',zh,en)),
  shot('cinematics/prologue/star-bell.webp',null,'古老的星铃','The ancient Star Bell'),
  shot('cinematics/prologue/harbor-at-twilight.webp',null,'暮色港湾','Harbor at twilight')]),
 group('prologue:P-02','序章旧演出 · 抉择','Opening archive · The Choice',[
  shot('cinematics/prologue/keepers-choice.webp',null,'守铃者的抉择','The keeper’s choice'),
  shot('cinematics/prologue/broken-bell-tongue.webp','mobile-portrait/story-broken-bell.webp','破碎的铃舌','The broken bell clapper')]),
 group('prologue:P-03','序章旧演出 · 回家','Opening archive · Home',[
  shot('cinematics/prologue/waiting-at-workbench.webp',null,'工作台旁的等待','Waiting at the workbench'),
  shot('cinematics/prologue/garden-at-dawn.webp','mobile-portrait/prologue-garden.webp','晨光中的花园','Garden at dawn')]),
 group('prologue:P-05','阳光花园 · 初次相遇','Sunlit Garden · First meeting',[
  shot('garden/sunlit-garden-landscape.webp','garden/sunlit-garden-portrait.webp','熟悉的花园','A familiar garden')]),
 group('harbor:H-05','风铃镇 · 古铃回应','Windchime Town · Bell restored',[
  shot('resonance-world-v2/harbor.webp','mobile-portrait/harbor-ceremony-matched.webp','风铃镇古铃恢复','The restored bell at Windchime Town')]),
 group('forest:R-03','眠根林 · 月叶与根桥','Rootsleep Forest · Moonleaves and root bridge',[
  shot('canon22-final-art/forest-root-bridge.webp','mobile-portrait/forest-moonleaf-bridge.webp','月叶根桥','The moonleaf bridge'),
  shot('canon22-final-art/forest-landing.webp',null,'穿越眠根林','Across Rootsleep Forest')]),
 group('forge:E-03','千灯城 · 歪耳灯','Lantern City · The crooked-ear lantern',[
  shot('canon22-final-art/lantern-theater.webp',null,'灯火节','The lantern festival'),
  shot('story-art/lantern-entrustment.jpg','mobile-portrait/story-lantern-entrustment.webp','歪耳灯的托付','The lantern entrusted')]),
 group('sky:S-04','云海 · 一起吃罐罐','Above the clouds · Sharing canned fish',[
  shot('resonance-world-v2/sky.webp','mobile-portrait/story-cloud-tea.webp','云海观景台','The cloud lookout'),
  shot('story-art/cloud-lookout.jpg','mobile-portrait/story-cloud-tea-seated.webp','并肩吃罐罐','Sharing canned fish side by side')]),
 group('library:M-03','月镜书库 · 找回记忆','Moonmirror Library · Recovered memories',[
  shot('core-art-remaster/story/m03-reveal.webp','mobile-portrait/story-m03-reveal.webp','星铃旁的两只猫','Two cats beside the Star Bell'),
  shot('core-art-remaster/story/f02-history.webp','mobile-portrait/story-f02-history.webp','星铃破碎的那一天','The day the Star Bell broke'),
  shot('story-art/library-shared-memories.jpg',null,'共同的记忆','Shared memories')]),
 group('starfall:F-02','星坠原 · 往日真相','Starfall · The truth of the past',[
  shot('canon22-final-art/history-impact.webp',null,'陨星与星铃','The fallen star and the Star Bell'),
  shot('core-art-remaster/story/f02-history.webp','mobile-portrait/story-f02-history.webp','失去的记忆','Lost memories')]),
 group('starfall:F-05','星坠原 · 歪耳灯的回忆','Starfall · Remembering the lantern',[
  shot('resonance-world-v2/starfall.webp','mobile-portrait/starfall-expanse.webp','星坠原','Starfall Expanse'),
  shot('story-art/lantern-entrustment.jpg','mobile-portrait/story-lantern-entrustment.webp','想起伙伴','Remembering a friend')]),
 group('finale:B-02','终章 · 暮铃的选择','Finale · Luna’s choice',[
  shot('core-art-remaster/story/finale-luna-paw.webp','mobile-portrait/story-finale-luna-paw.webp','伸出的爪子','An outstretched paw'),
  shot('core-art-remaster/story/finale-luna-release.webp','mobile-portrait/story-finale-luna-release.webp','放下过去','Letting go')]),
 group('finale:B-04','终章 · 星铃再次响起','Finale · The bell rings again',[
  shot('combat/star-bell-arena-chorus-wide.webp','mobile-portrait/battle-finale-chorus.webp','六铃共鸣','Six bells in harmony'),
  shot('core-art-remaster/story/b04-reunion.webp','mobile-portrait/story-b04-reunion.webp','重逢','Reunion')]),
 group('epilogue:E-01','尾声 · 六地再次回应','Epilogue · Six regions answer again',[
  ...[['harbor','风铃镇','Windchime Town','windchime-town-tall'],['forest','眠根林','Rootsleep Forest','rootsleep-forest'],['forge','千灯城','Lantern City','lantern-city'],['sky','云脊群岛','Skyspine Isles','skyspine-isles'],['library','月镜书库','Moonmirror Library','moonmirror-library-tall'],['starfall','星坠原','Starfall Expanse','starfall-expanse']].map(([id,zh,en,tall])=>shot('resonance-world-v2/'+id+'.webp','mobile-portrait/'+tall+'.webp',zh,en))]),
 group('epilogue:E-03','尾声 · 回到阳光花园','Epilogue · Back to Sunlit Garden',[
  shot('core-art-remaster/story/e03-garden.webp','mobile-portrait/story-e03-garden.webp','朋友们快到了','Friends are coming'),
  shot('garden/old-garden-postcard.webp',null,'旧花园明信片','The old garden postcard')])
]);
const totalFrames=storyGallery.reduce((n,g)=>n+g.frames.length,0);
let active=null;
const lang=()=>window.MorrowwishI18n?.get?.()==='zh'?'zh':'en';
const tr=(zh,en)=>lang()==='zh'?zh:en;
const tall=()=>matchMedia('(orientation:portrait)').matches;
const canOpen=()=>!!window.CatBondResonance?.view?.()?.ending&&window.__game?.scene==='yard';
function open(){
 if(active||!canOpen()||window.__game.worldDialogueOpen?.())return false;
 const stage=document.getElementById('stage'),owner=window.State.S;if(!stage)return false;
 const focus=document.activeElement,root=document.createElement('section');root.id='starbell-story-gallery';root.className='res-host';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',tr('回忆画廊','Memory Gallery'));
 root.style.cssText='position:absolute;inset:0;z-index:2500;background:#f8efd9;color:#41382c;display:flex;flex-direction:column;box-sizing:border-box;overflow:hidden;padding:clamp(8px,2vw,20px);gap:8px;pointer-events:auto';
 let index=null,frame=0,portrait=tall(),renderer=null,film=null;
 const el=(tag,label)=>{const n=document.createElement(tag);if(label!==undefined)n.textContent=label;return n};
 const button=(label,fn,key)=>{const b=el('button',label);b.type='button';b.style.cssText='min-height:44px;padding:8px 12px;border:1px solid #b6a47b;border-radius:9px;background:#fff9ea;color:#41382c;font:inherit;cursor:pointer';if(key)b.dataset[key]='true';b.onclick=fn;return b};
 function stop(){if(renderer){renderer.destroy();renderer=null}film?.remove();film=null;render()}
 function close(){if(!active)return;if(renderer)renderer.destroy();renderer=null;root.remove();active=null;window.removeEventListener('cat-bond-active-save-changed',close);window.removeEventListener('pagehide',close);window.removeEventListener('morrowwish-language-change',refresh);if(focus?.isConnected)focus.focus({preventScroll:true})}
 function refresh(){if(owner!==State.S||!canOpen()){close();return}if(renderer)renderer.setLanguage?.(lang());else render()}
 function path(f){return asset(portrait&&f.tall?f.tall:f.wide)}
 function play(){
  if(index===null||renderer||!window.CatBondCinematicPresentation)return;
  const chapter=storyGallery[index];root.replaceChildren();film=el('div');film.style.cssText='position:absolute;inset:0;overflow:hidden;background:#211d1a';root.append(film);
  const quit=button(tr('返回画廊','Back to gallery'),stop,'galleryStop');quit.style.cssText+=';position:absolute;top:8px;right:8px;z-index:2600';root.append(quit);
  const frames=chapter.frames.map((f,i)=>{
   const effect=f.wide.includes('history-impact')?'impact':f.wide.includes('chorus')||chapter.id==='epilogue:E-01'||chapter.id==='harbor:H-05'?'sanctuary':chapter.id==='starfall:F-05'&&i===1?'memory':undefined;
   return {id:chapter.id+'-gallery-'+i,image:path(f),alt:{zh:f.zh,en:f.en},kicker:{zh:f.zh,en:f.en},effect,note:[261.63,293.66,329.63,392,440,523.25][i%6],durationMs:3600,transitionMs:500,camera:{from:{x:0,y:0,scale:1},to:{x:0,y:0,scale:1.025}}};
  });
  try{renderer=window.CatBondCinematicPresentation.create(film,{language:lang,onComplete:stop,onSkip:stop,onError:()=>{stop()}});renderer.play({id:chapter.id,title:{zh:chapter.zh,en:chapter.en},mode:'auto',allowSkip:true,frames})}catch{stop()}
 }
 function step(delta){
  if(index===null)return;
  const target=frame+delta;
  if(target<0){if(index===0)return;index--;frame=storyGallery[index].frames.length-1;}
  else if(target>=storyGallery[index].frames.length){if(index===storyGallery.length-1)return;index++;frame=0;}
  else frame=target;
  render();
 }
 function render(){
  if(!active||owner!==State.S)return;root.replaceChildren();
  const header=el('header');header.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between';
  header.append(el('strong',tr('回忆画廊','Memory Gallery')),button(tr('关闭','Close'),close,'galleryClose'));root.append(header);
  if(index===null){
   const intro=el('p',tr('从旅程的序章到尾声，重新欣赏原画与故事镜头。旧序章的画也在这里。','Revisit the paintings and story scenes from the very beginning to the end. The old opening paintings are here too.'));intro.style.margin='0';root.append(intro);
   root.append(button(tr('浏览全部原画 · '+totalFrames+' 张','Browse all '+totalFrames+' paintings'),()=>{index=0;frame=0;portrait=tall();render()},'galleryAll'));
   const list=el('div');list.style.cssText='overflow:auto;min-height:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:8px;align-content:start';
   storyGallery.forEach((g,i)=>{const b=button(g[lang()],()=>{index=i;frame=0;portrait=tall();render()},'galleryEntry');b.dataset.galleryEntry=g.id;b.style.textAlign='left';list.append(b)});root.append(list);return;
  }
  const g=storyGallery[index],f=g.frames[frame],bar=el('div');bar.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap';
  bar.append(button(tr('目录','Contents'),()=>{index=null;render()}),el('strong',g[lang()]+' · '+(storyGallery.slice(0,index).reduce((n,c)=>n+c.frames.length,0)+frame+1)+'/'+totalFrames));root.append(bar);
  const viewer=el('div');viewer.style.cssText='position:relative;flex:1;min-height:0;display:grid;place-items:center;background:#25231f;border-radius:10px;overflow:hidden';
  const im=el('img');im.dataset.galleryArt='true';im.alt=f[lang()];im.style.cssText='width:100%;height:100%;max-width:100%;max-height:100%;min-height:0;object-fit:contain';im.src=path(f);im.onerror=()=>{if(portrait&&f.tall&&im.getAttribute('src')!==asset(f.wide))im.src=asset(f.wide);else{im.remove();viewer.append(el('p',tr('原画暂未载入','Painting unavailable')))}};viewer.append(im);root.append(viewer);
  const cap=el('p',f[lang()]);cap.style.cssText='margin:0;text-align:center';root.append(cap);
  const controls=el('div');controls.style.cssText='display:flex;gap:6px;justify-content:center;flex-wrap:wrap';
  const prev=button(tr('上一张','Previous'),()=>step(-1),'galleryPrev');prev.disabled=index===0&&frame===0;
  const next=button(tr('下一张','Next'),()=>step(1),'galleryNext');next.disabled=index===storyGallery.length-1&&frame===g.frames.length-1;
  controls.append(prev,next,button(portrait?tr('横屏原画','Landscape art'):tr('竖屏原画','Portrait art'),()=>{portrait=!portrait;render()}),button(tr('播放镜头','Play sequence'),play,'galleryPlay'));root.append(controls);
 }
 active={close};root.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();if(renderer)stop();else close()}});stage.append(root);window.addEventListener('cat-bond-active-save-changed',close);window.addEventListener('pagehide',close);window.addEventListener('morrowwish-language-change',refresh);render();root.querySelector('button')?.focus();return true;
}
if(typeof window!=='undefined')window.CatBondStoryGallery=Object.freeze({open,close:()=>active?.close(),available:canOpen});
