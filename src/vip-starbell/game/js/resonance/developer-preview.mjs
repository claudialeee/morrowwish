// Developer-only sandbox: replay canonical engine to the selected chapter, never modify a public save.
import {CHAPTERS} from "../rpg/chapter-pulls.mjs?v=vip-letters-1";
import {campaign} from "./campaign.mjs?v=vip-letters-1";
import {makeEngine} from './engine.mjs';
import {storyPartyPatch} from './story-party.mjs';
export function developerCheckpoint(target){
  const e=makeEngine(campaign),initial=e.snapshot(),ok=x=>{if(!x?.ok)throw Error(x?.reason||'Developer checkpoint failed')};
  const late=new Set(['mechanism:muling-unlock','npc:public-accountability','npc:second-garden-key']);
  for(const scene of campaign.scenes){
   if(scene.id===target)break;
   if(scene.id==='prologue:P-05'&&!e.view().openingMet)ok(e.meetTraveler());
   if(scene.choiceTiming==='beforeAction'&&scene.choices.length)ok(e.choose(scene.choices[0].id));
   if(scene.id==='finale:B-03')for(let j=0;j<campaign.regions.length;j++)ok(e.supportAction(campaign.regions[j],campaign.support[j]));
   for(const op of scene.requires.filter(op=>!late.has(op)))if(e.view().objective.includes(op))ok(e.record(scene.id,op));
   while(e.view().cursor<scene.lines.length){if(scene.choiceAt===e.view().cursor&&!e.view().choice)ok(e.choose(scene.choices[0].id));ok(e.nextLine());}
   if(scene.choiceTiming!=='beforeAction'&&scene.choices.length&&!e.view().choice)ok(e.choose(scene.choices[0].id));
   for(const op of scene.requires.filter(op=>late.has(op)))if(e.view().objective.includes(op))ok(e.record(scene.id,op));ok(e.finish());
  }
  if(e.view().current?.id!==target)throw Error('Unknown developer scene '+target);
  return {initial,story:e.snapshot()};
 }
if(typeof window!=='undefined'&&window.__STARBELL_DEVELOPER__){
 const areas=[['garden','阳光花园','Sunlit Garden','prologue:P-05'],['harbor','风铃镇','Windchime Town','harbor:H-01'],['forest','眠根林','Rootsleep Forest','forest:R-01'],['forge','千灯城','Lantern City','forge:E-01'],['sky','云海','Skyspine','sky:S-01'],['library','月镜书库','Moonmirror Library','library:M-01'],['starfall','星坠原','Starfall','starfall:F-01'],['finale','终章','Finale','finale:B-01'],
  // Guardian checkpoints (QA for the guardian twists): the chapter whose next step is the guardian fight. [id,zh,en,scene,region]
  ['forest-guardian','眠根林 · 根护卫','Rootsleep · Root Warden','forest:R-04','forest'],['library-guardian','月镜书库 · 镜守','Moonmirror · Mirror Guardian','library:M-02','library'],
  ['forge-guardian','千灯城 · 守护者','Lantern City · Guardian','forge:E-03','forge'],['starfall-guardian','星坠原 · 守护者','Starfall · Guardian','starfall:F-04','starfall'],
  // starbell-14 (scorer B 03:01Z): each land just after its chapter ends, on its map with the tutorial done, so scorers can tap its secret glints and hear the changed NPC lines. [id,zh,en,next scene,region]
  ['forest-after','眠根林 · 本章之后','Rootsleep · after its chapter','forge:E-01','forest'],['forge-after','千灯城 · 本章之后','Lantern City · after its chapter','sky:S-01','forge'],['sky-after','云海 · 本章之后','Skyspine · after its chapter','library:M-01','sky'],['library-after','月镜书库 · 本章之后','Moonmirror · after its chapter','starfall:F-01','library'],['starfall-after','星坠原 · 本章之后','Starfall · after its chapter','finale:B-01','starfall']];
 const regionOf=a=>a[4]||a[0];
 const params=new URLSearchParams(location.search);
 const selected=()=>areas.find(a=>a[0]===params.get('region'))||areas[1];

 function prepare(){
  const a=selected(),root=State.S,{initial,story}=developerCheckpoint(a[3]);const hero=State.makeCat('jinjc',{affinity:35,protagonist:true});
  root.cats=[hero];root.dex={jinjc:1};root.resonance=story;
  const party=storyPartyPatch(root,initial,story,State.makeCat.bind(State),cat=>window.Raising?.decorateNewCat?.(cat,{shinyOdds:0}));if(party)Object.assign(root,party.fields);
  root.coins=1000;root.fish=100;root.tutorialDone=true;root.resonanceExploration={location:regionOf(a),positions:{},interactions:{},pickups:{},cargo:null};root.developerCheckpoint=a[3];/* director live 04:29Z #11: a jump past H-05 carries the chapter-1 pick and the chapter flags a played save would have, so the ending card can show Skye's payoff */const done=story?.completed||[];if(done.includes('harbor:H-05')){const R={v:1,firstWin:1,wild:3,skye:'draw',ch1:1,chq:'harbor'};for(const c of CHAPTERS)if(done.includes(c.end)){R['ch_'+c.id]=1;R.chq=c.id;}root.vipRpg=R;}else delete root.vipRpg;/* supervisor 14g #4: an earlier jump's flags never carry into a pre-H-05 jump */if(!State.save()?.ok)throw Error('Developer save failed');
 }
 function launch(game){
  const a=selected();
  if(!State.S.cats?.length||State.S.developerCheckpoint!==a[3]||params.has('reset'))prepare();
  game.rebuildYard();game.refreshHUD();window.CatBondOpeningCover?.hide();
  if(a[0]==='garden'){game.scene='yard';game.showYardChrome();window.dispatchEvent(new Event('cat-bond-garden-entered'));}
  else{game.openWorldMap();window.WorldMap?.enterRegion?.(regionOf(a));}
  const panel=document.createElement('details');panel.id='starbell-developer-menu';panel.style.cssText='position:fixed;top:58px;left:10px;z-index:10000;max-width:min(240px,75vw);background:#fff1d2;color:#654923;border:1px solid #aa844c;border-radius:10px;padding:4px 8px;font:700 14px var(--cb-font-body,system-ui);';
  const summary=document.createElement('summary');summary.style.cssText='cursor:pointer;min-height:30px';panel.append(summary);
  const select=document.createElement('select');select.style.cssText='display:block;width:100%;min-height:44px;margin:6px 0;background:#fffaf0;color:#654923';panel.append(select);
  const reset=document.createElement('button');reset.style.cssText='min-height:44px;width:100%;background:#ecd4a5;color:#654923;border:1px solid #aa844c;border-radius:6px';panel.append(reset);
  function locale(){const zh=window.MorrowwishI18n?.get?.()==='zh';summary.textContent=panel.open?(zh?'开发者 · 地图跳转':'Developer · Map jump'):'DEV';summary.title=zh?'开发者 · 地图跳转':'Developer · Map jump';select.replaceChildren(...areas.map(a=>{const o=document.createElement('option');o.value=a[0];o.textContent=a[zh?1:2];return o}));select.value=selected()[0];reset.textContent=zh?'重置当前章节':'Reset this chapter';}
  function jump(region){const url=new URL(location.href);url.searchParams.set('region',region);url.searchParams.set('reset','1');location.assign(url.href);}
  panel.addEventListener('toggle',()=>locale());select.onchange=()=>jump(select.value);reset.onclick=()=>jump(select.value);locale();window.addEventListener('morrowwish-language-change',locale);document.body.append(panel);
  // Keep the developer-only menu clear of player UI in every viewport, portrait phones included:
  // the quest card and region title sit on top, the side-quest list and puzzle controls along the
  // bottom and right. Closed, it is a small DEV chip at the middle of the left edge.
  panel.style.top='50%';panel.style.left='4px';panel.style.transform='translateY(-50%)';
  // A player surface always wins: the menu shows only on the world map and in the garden, and steps
  // aside while a dialog (talent picker, story card, the Book and other tab panels) is open, so it
  // never covers a dialog title or a battle control on a 320 px phone.
  const shown=d=>d.checkVisibility?d.checkVisibility({opacityProperty:true,visibilityProperty:true}):d.getClientRects().length>0;
  const dialogOpen=()=>[...document.querySelectorAll('[aria-modal="true"],#panel.open')].some(d=>!panel.contains(d)&&shown(d));
  // Scene changes are not all DOM changes, so poll (developer sandbox only; this block never runs for players).
  const syncMenu=()=>{const hide=!['map','yard'].includes(game.scene)||dialogOpen();if(panel.hidden!==hide)panel.hidden=hide;};
  syncMenu();setInterval(syncMenu,200);
  if(params.has('reset')){const url=new URL(location.href);url.searchParams.delete('reset');history.replaceState(null,'',url);}
 }
 window.StarbellDeveloper=Object.freeze({prepare,launch});
}
