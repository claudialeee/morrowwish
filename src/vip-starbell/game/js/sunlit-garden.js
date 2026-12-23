// Sunlit Garden home-space adapter. Story/NPC state and dialogue remain Chat 4-owned.
(() => {
  'use strict';
  const HOME_ANCHORS = Object.freeze({
    muling:{x:.60,y:.70,scale:.94,radius:46},
    jiedeng:{x:.15,y:.54,scale:.92,radius:46}, qilan:{x:.25,y:.59,scale:.86,radius:44},
    yahe:{x:.34,y:.56,scale:.90,radius:45}, yuchuan:{x:.42,y:.58,scale:.98,radius:48},
    jinpo:{x:.86,y:.50,scale:.98,radius:48}, xiaomao:{x:.91,y:.58,scale:.82,radius:42},
    lingyu:{x:.65,y:.46,scale:.96,radius:46}, yuanfan:{x:.70,y:.57,scale:.84,radius:42},
    moye:{x:.53,y:.46,scale:.98,radius:46}, baikan:{x:.59,y:.55,scale:.82,radius:42},
    xingya:{x:.47,y:.67,scale:.90,radius:45}, lichuan:{x:.37,y:.70,scale:.92,radius:46}
  });
  // Original, consistent line icons. They are UI symbols, not scene art.
  const ICONS=Object.freeze({
    cats:'<path d="M5 11 4 4l5 3a10 10 0 0 1 6 0l5-3-1 7c2 7-3 10-7 10s-9-3-7-10Z"/><path d="M8 13h.1m7.9 0h.1M10 16l2 1 2-1m-8-1-4-1m16 1 4-1"/>',
    facilities:'<path d="m3 11 9-8 9 8M6 10v10h12V10M10 20v-6h4v6"/><path d="M2 21h20"/>',
    catdex:'<path d="M12 6C8 3 5 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-2-1-5-2-9 1Zm0 0v14M6 9h3m-3 3h3m6-3h3m-3 3h3"/>',
    workshop:'<path d="m4 19 9-9m-4-4 3-3 5 5-3 3M5 4l3 3-1 3-3 1-2-2m12 6 5 5 2-2-5-5"/><path d="m3 18 3 3"/>',
    bond:'<path d="M12 9c-2-4-8-4-9 1s5 9 9 4l4-5c2-3 6-2 6 2s-5 6-8 2"/><path d="m8 4 1 2m6-2-1 2"/>'
  });
  const HOTSPOTS = [
    {id:'facilities',zh:'家园布置',en:'Garden design',action:()=>window.UI?.openBuild?.()}
  ];
  let game=null,root=null,active=false,lastNpcHits=[],narrativeAdapter=null,visitedState=null,hitState=null,guide=null,guideKey='',openingQuestOpen=false;
  const talkMarkers=new Map();
  let exitMarker=null;
  function gardenExit(){
    const v=window.CatBondResonance?.view?.();
    // director 18:03Z line 2: the exit sign has one meaning. Before fight 1 it is hidden (the warning line is the way in); after the
    // first win, while Windchime's chapter is open, it is the one-tap way back to Windchime.
    const won=!!state()?.vipRpg?.firstWin,before=v?.current?.id==='prologue:P-05'&&v.cursor>=v.current.lines.length,after=won&&!v?.ending&&v?.current?.chapter==='harbor';
    if(!active||game?.scene!=='yard'||visitedState!==state()||!v?.regions?.includes('harbor')||!(after||(before&&won))||game.yard?.placement||gardenOverlayVisible())return null;
    const b=window.World.gardenGround(game.W,game.H);
    return {x:b.right,y:b.top+(b.bottom-b.top)*.72};
  }
  function crossGardenExit(){if(!gardenExit())return false;return game.openWorldMap('harbor')===true;}
  // starbell-8 item 3 (ported by hand from vip9-starbell-region1 3349e4cc2 exitTapFx): a tap on the exit sign shows a pressed state on the
  // same frame, starts the walk and the fade, and changes the scene after EXIT_TAP_MS, so no hold is ever needed.
  const EXIT_TAP_MS=300;let exitTapAt=-Infinity;
  function exitTapFx(){const now=performance.now();if(now-exitTapAt<1500)return;exitTapAt=now;const m=exitMarker;if(m){m.classList.remove('sg-exit-tapped');void m.offsetWidth;m.classList.add('sg-exit-tapped');}const owner=state();setTimeout(()=>{if(owner===state()&&game.scene==='yard'&&game._yardArrival?.callback===crossGardenExit&&!game.worldDialogueOpen?.()&&!document.querySelector('#panel.open')){game._yardArrival=null;leaveFade();crossGardenExit();}},EXIT_TAP_MS);}/* review 8a r1 #4: the fade waits for the guard */
  function walkGardenExit(){const p=gardenExit();if(!p)return false;const r=game.yardWalkTo(p.x,p.y,crossGardenExit);if(r)exitTapFx();return r;}
  // starbell-8c item 3 (director 16:36Z, scorer F on ed44afc95: the tap started a walk, the camera panned the sign away and a hold was
  // still needed): a tap on the sign itself never walks. It shows the pressed state on the same frame, fades, and changes the scene
  // after EXIT_TAP_MS, so the camera never moves and one tap is enough.
  let exitTapping=false;
  function tapGardenExit(e){e?.preventDefault?.();e?.stopPropagation?.();if(exitTapping)return true;/* review r2 F6: a second tap during the beat is swallowed, never a walk */if(!gardenExit()||game.worldDialogueOpen?.()||document.querySelector('#panel.open'))return false;
    exitTapping=true;const m=exitMarker;if(m){m.classList.remove('sg-exit-tapped');void m.offsetWidth;m.classList.add('sg-exit-tapped');}game._yardArrival=null;const owner=state();
    setTimeout(()=>{exitTapping=false;if(owner===state()&&game.scene==='yard'&&!game.worldDialogueOpen?.()&&!document.querySelector('#panel.open')&&gardenExit()){leaveFade();crossGardenExit();}},EXIT_TAP_MS);return true;}/* review r2 F5: the fade waits for the guard */
  // VIP: quest buttons ring the Starbell trail and walk the cat there, then act: through the gate to Windchime Town, or talk.
  // A manual walk and a tap on the gate or the cat still work; beside the target the press acts at once.
  let gardenCompass=null;
  function ringGardenCompass(x,y,message){gardenCompass={to:[x,y],started:performance.now(),owner:state()};window.MorrowwishAudio?.note?.(392,.24,.12);if(message)game.toast?.(message);return true;}
  function paintGardenCompass(ctx,width,height){const c=gardenCompass,cat=game?.yardPlayer?.(),paint=window.VipStarbellCompassPaint;if(!c)return;if(c.owner!==state()||!cat||!paint||!paint(ctx,[cat.x/width,cat.y/height],[c.to[0]/width,c.to[1]/height],width,height,(performance.now()-c.started)/1000,1.2))gardenCompass=null;}
  // The quest tap walks to the gate and crosses; if the cat cannot walk right now it goes straight through.
  // review s9 r1 #3: the sign is hidden before fight 1, but a save that stopped after the warning (P-05, stranger met, no win yet)
  // must still reach the fight: the quest buttons go straight to Windchime, the same road fight first takes.
  function departToFight(){const v=window.CatBondResonance?.view?.();if(!active||game?.scene!=='yard'||visitedState!==state()||state()?.vipRpg?.firstWin||v?.current?.id!=='prologue:P-05'||!v.openingMet||!v.regions?.includes('harbor')||game.worldDialogueOpen?.()||document.querySelector('#panel.open'))return false;leaveFade();return game.openWorldMap('harbor')===true;}
  function pointGardenExit(){const p=gardenExit();if(!p)return departToFight();if(tryWalkExit())return true;ringGardenCompass(p.x,p.y);if(game.worldDialogueOpen?.())return false;if(!walkGardenExit())return crossGardenExit();leaveFade();const owner=state();setTimeout(()=>{if(owner===state()&&game.scene==='yard'&&game._yardArrival?.callback===crossGardenExit&&!game.worldDialogueOpen?.()){game._yardArrival=null;crossGardenExit();}},GATE_WALK_MS);return true;}
  // A long quest walk to the gate is cut short: after this the cat goes straight through.
  const GATE_WALK_MS=900;/* starbell-7 (director 08423fd4 fix 6): was 2.2 s of a barely moving cat */
  function leaveFade(){const st=document.getElementById('stage');if(!st)return;st.classList.add('sg-leaving');setTimeout(()=>st.classList.remove('sg-leaving'),1400);}
  function pointHomeNpc(id){const hit=lastNpcHits.find(n=>n.id===id);if(hit&&!game.worldDialogueOpen?.())ringGardenCompass(hit.x,hit.groundY);if(approachHomeNpc(id))return true;
    // The cat is busy (resting, a garden task) and cannot walk: talk from here instead of only pointing.
    if(!active||game?.scene!=='yard'||state()!==visitedState||game.worldDialogueOpen?.()||document.querySelector('.sg-discovery-choice')||!narrativeAdapter?.getHomeNpcs?.().some(n=>n.id===id))return false;narrativeAdapter.interactHomeNpc(id);return true;}
  function tryWalkExit(){const p=gardenExit(),cat=game?.yardPlayer?.();return !!(p&&cat&&Math.hypot(cat.x-p.x,cat.y-p.y)<12&&crossGardenExit());}
  // When the camera follows the cat on a phone, the gate can be past the screen edge. The marker then
  // waits at that edge with an arrow toward the gate (text only), clear of the quest bar and menus, and a
  // tap still walks the cat to the gate. On-screen placement is unchanged.
  let exitOffscreen=false;
  const exitReserved='#map-menu,#cb-system-toggle,#cb-header-actions,#yard-actions,#tabbar,#yard-cat-switch';
  function syncGardenExit(ctx,width,height){
    if(!exitMarker)return;
    const p=gardenExit();exitMarker.hidden=true;exitOffscreen=false;if(!p)return;
    const a=game.yardViewportRect?.()||ctx.canvas.getBoundingClientRect(),r=root.getBoundingClientRect();
    const x=a.left-r.left+p.x/width*a.width,y=a.top-r.top+p.y/height*a.height;
    const off=x<0||x>r.width||y<0||y>r.height,en=isEnglish();
    let arrow='→';
    if(off){const dx=x-Math.max(0,Math.min(r.width,x)),dy=y-Math.max(0,Math.min(r.height,y));arrow=Math.abs(dx)>=Math.abs(dy)?(dx<0?'←':'→'):(dy<0?'↑':'↓');}
    exitMarker.textContent=arrow+(en?' Windchime Town':' 风铃镇');exitMarker.hidden=false;exitOffscreen=off;
    exitMarker.classList.toggle('sg-chapter-exit-edge',off);exitMarker.setAttribute('aria-label',en?'Walk to Windchime Town':'走去风铃镇');
    const w=exitMarker.offsetWidth,h=exitMarker.offsetHeight,half=w/2+6,left=Math.max(half,Math.min(r.width-half,x));
    let bottom=Math.max(h+4,y);
    if(off){
      bottom=Math.min(r.height-4,bottom);
      const boxes=[guide,...document.querySelectorAll(exitReserved)].filter(el=>el&&!el.hidden&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none').map(el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height).map(b=>({left:b.left-r.left-4,right:b.right-r.left+4,top:b.top-r.top-4,bottom:b.bottom-r.top+4}));
      for(let i=0;i<boxes.length*2;i++){
        const hit=boxes.find(b=>left-w/2<b.right&&left+w/2>b.left&&bottom-h<b.bottom&&bottom>b.top);if(!hit)break;
        bottom=hit.bottom+h<=r.height-4&&(hit.top<r.height/2||hit.top-h<4)?hit.bottom+h:hit.top;
      }
    }
    exitMarker.style.left=left+'px';exitMarker.style.top=bottom+'px';
  }
  let guestPage=0,guestRosterKey='';
  // Keep the fixed resident and at most one visitor on narrow screens, two on wide screens.
  const guestsPerPage=()=>game&&(game.H>game.W*1.12||game.W<=480)?1:2;
  function gardenGuests(v){if(!v?.ending)return [];return (narrativeAdapter||window.CatBondResonanceNPC?.gardenAdapter)?.getHomeNpcs?.().filter(n=>n.postgameTalk&&n.id!=='muling'&&HOME_ANCHORS[n.id]).map(n=>n.id)||[];}
  function syncGuestPage(v){const ids=gardenGuests(v),key=ids.join('|');if(key!==guestRosterKey){guestRosterKey=key;guestPage=0;}const pages=Math.max(1,Math.ceil(ids.length/guestsPerPage()));guestPage=Math.min(guestPage,pages-1);return {ids,pages};}
  const isEnglish=()=>window.MorrowwishI18n?.get?.()!=='zh';
  const state=()=>window.State?.S||null;
  function canonicalProgress(){
    const s=state()?.resonance;
    if(!s||typeof s!=='object')return{chapter:'prologue',completed:[],sanctuaries:[],returned:[],postgame:[],ending:false};
    const completed=Array.isArray(s.completed)?s.completed:[];
    return{chapter:String(s.scene||'prologue:P-01').split(':')[0]||'prologue',completed,
      sanctuaries:Array.isArray(s.sanctuaries)?s.sanctuaries:[],
      returned:Array.isArray(s.returned)?s.returned:[],postgame:Array.isArray(s.postgame)?s.postgame:[],
      ending:completed.includes('epilogue:E-03')};
  }
  function renderLabels(){
    if(!root)return;
    const en=isEnglish();
    root.setAttribute('aria-label',en?'Sunlit Garden locations':'阳光花园地点');
    for(const item of HOTSPOTS){
      const b=root.querySelector('[data-garden-action="'+item.id+'"]');if(!b)continue;
      const label=en?item.en:item.zh;
      b.querySelector('.sg-hotspot-icon').innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[item.id]+'</svg>';
      b.querySelector('.sg-hotspot-label').textContent=label;
      b.title=label;b.setAttribute('aria-label',label);
    }
    const book=document.getElementById('sg-book-entry');if(book){book.textContent=en?'Resonance Book':'星月之书';book.title=book.textContent;book.setAttribute('aria-label',book.textContent);}
    const map=document.getElementById('fab-map');
    if(map){map.title=en?'Return to the world map':'返回世界地图';map.setAttribute('aria-label',map.title);
      const small=map.querySelector('small');if(small)small.textContent=en?'World':'地图';}
  }
  const guideTabs=[['cats','猫咪','Cats'],['party','队伍','Party'],['workshop','工坊','Workshop'],['dex','图鉴','Catdex']];
  function noteBookVisit(tab){
    const s=state(),scene=window.CatBondResonance?.view?.()?.current?.id;
    if(!active||game?.scene!=='yard'||s!==visitedState||!['prologue:P-04','prologue:P-05'].includes(scene)||!guideTabs.some(t=>t[0]===tab))return;
    const previous=s.sunlitGarden,seen=Array.isArray(previous?.bookGuide)?previous.bookGuide:[];
    if(seen.includes(tab))return;
    s.sunlitGarden={...(previous||{schema:1}),bookGuide:[...seen,tab]};
    let saved=false;try{saved=window.State.save()?.ok===true}catch{}
    if(!saved){if(previous===undefined)delete s.sunlitGarden;else s.sunlitGarden=previous;}
  }
  // Only visible overlays cover garden interactions. Hidden retained DOM is not a modal.
  function gardenOverlayVisible(){
    return [...document.querySelectorAll('#panel.open,.sg-discovery-choice,.res-host,.cbcp-root,#cb-player-first-intro,#cb-system-menu')].some(el=>!el.hidden&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none');
  }
  function refreshGuide(){
    if(!guide)return;
    const v=window.CatBondResonance?.view?.(),scene=v?.current?.id;
    const covered=gardenOverlayVisible();
    const show=active&&game?.scene==='yard'&&state()?.cats?.length>0&&!covered&&(v?.ending?true:(scene==='prologue:P-04'||scene==='prologue:P-05'||scene==='epilogue:E-02'||scene==='epilogue:E-03'));
    guide.hidden=!show;if(!show){guideKey='';openingQuestOpen=false;return}
    if(scene==='prologue:P-05'&&!v?.ending){refreshOpeningQuest(v);return;}
    guide.classList.remove('sg-opening-quest');
    const en=isEnglish(),ending=!!v.ending,epilogue=['epilogue:E-02','epilogue:E-03'].includes(scene),talk=!ending&&(epilogue||v.cursor<v.current.lines.length),departure=scene==='prologue:P-05'&&!talk;
    const seen=state()?.sunlitGarden?.bookGuide||[],next=guideTabs.find(t=>!seen.includes(t[0])),guests=ending?syncGuestPage(v):{ids:[],pages:1};
    const echo=scene==='prologue:P-05'&&!!state()?.sunlitGarden?.exploration?.chartEcho;const visibleCats=game.yard?.entities?.length||0;const ownedActors=new Set((game.yard?.entities||[]).map(e=>e.cat.storyActor).filter(Boolean));const visibleGuests=guests.ids.slice(guestPage*guestsPerPage(),(guestPage+1)*guestsPerPage()).filter(id=>!ownedActors.has(id)&&HOME_ANCHORS[id]).length;const key=scene+'|'+talk+'|'+en+'|'+v.openingMet+'|'+echo+'|'+seen.join(',')+'|'+(ending?guestRosterKey+'|'+guestPage+'|'+v.postgame.length+'|'+visibleCats+'|'+visibleGuests:'');if(key===guideKey)return;guideKey=key;
    guide.replaceChildren();guide.classList.remove('sg-minimal-opening');guide.classList.toggle('sg-postgame-guide',ending);
    const title=document.createElement('strong');
    title.textContent=ending?(en?'The world answers again':'六地再次回应'):epilogue?(scene==='epilogue:E-02'?(en?'A promise to repair':'承担责任'):(en?'The second garden key':'第二把花园钥匙')):departure?(en?'Ready for the journey':'准备出发'):talk?(en?'Find Luna':'与暮铃交谈'):(en?'The old garden bell':'花园里的旧铃');
    const hint=document.createElement('span');hint.textContent=ending?(en?'Garden cats: '+visibleCats+' · Visiting residents: '+visibleGuests:'庭院猫咪 '+visibleCats+' 只 · 来访居民 '+visibleGuests+' 位'):epilogue?(en?'Speak with Luna and finish the story in Sunlit Garden.':'与暮铃交谈，在阳光花园完成故事。'):departure?(en?'Prepare your companions before heading to Windchime Town.':'整理伙伴，准备前往风铃镇。'):talk?(en?'Open Resonance Book to explore your cats, party, workshop and Catdex, then speak to Luna.':'可打开星月之书查看猫咪、队伍、工坊和 Catdex，再与暮铃交谈。'):(en?'Pull the bell cord to hear its response.':'拉动铃绳，听听它的回应。');
    if(ending){guide.style.setProperty('top','12px');guide.style.setProperty('bottom','auto');guide.style.setProperty('padding','4px');guide.style.setProperty('width','max-content');guide.style.setProperty('max-width','calc(100% - 24px)');guide.style.setProperty('background','transparent');guide.style.setProperty('box-shadow','none');guide.style.setProperty('border','0');}else{for(const prop of ['top','bottom','padding','width','max-width','background','box-shadow','border'])guide.style.removeProperty(prop);title.textContent=(en?'Main quest next: ':'主线下一步：')+(departure?(en?'Go to Windchime Town':'前往风铃镇'):talk?(en?'Talk to Luna':'与暮铃交谈'):(en?'Check the garden bell':'查看花园小铃'));guide.append(title);}
    const row=document.createElement('div');guide.append(row);
    const add=(zh,enText,action)=>{const b=document.createElement('button');b.type='button';b.textContent=en?enText:zh;b.onclick=()=>{if(active&&state()===visitedState)action()};row.append(b)};
    if(talk){add('与暮铃交谈','Talk to Luna',()=>pointHomeNpc('muling'));row.lastElementChild.classList.add('sg-main-continue');}
    if(!epilogue&&!ending&&next&&talk&&!departure){
      hint.textContent=en?'Talk to Luna to continue the story. Optional: explore '+next[2]+'.':'与暮铃交谈推进主线。也可以查看'+next[1]+'（可选）。';
      // Optional book exploration stays in the book menu, not the quest bar.
    }
    if(ending){add('回忆画廊','Memory Gallery',()=>window.CatBondStoryGallery?.open());row.lastElementChild.dataset.storyGallery='true';if(guests.pages>1){add('下一批访客 '+(guestPage+1)+'/'+guests.pages,'Next visitors '+(guestPage+1)+'/'+guests.pages,()=>{guestPage=(guestPage+1)%guests.pages;guideKey='';refreshGuide()});row.lastElementChild.dataset.guestPage=String(guestPage);}}
    if(departure){
      title.textContent=en?'Main quest next: Go to Windchime Town':'主线下一步：前往风铃镇';
      guide.classList.add('sg-minimal-opening');
      add('下一场景 · 风铃镇','Next scene · Windchime Town',pointGardenExit);
      row.firstElementChild.classList.add('sg-main-continue');
      


    }
  }
  function refreshOpeningQuest(v){
    const en=isEnglish(),p=window.GardenExploration?.read?.(state()),met=!!v.openingMet;
    const phase=met?'depart':'meet';
    const key='opening|'+phase+'|'+en;
    if(key===guideKey)return;guideKey=key;openingQuestOpen=false;
    guide.classList.remove('sg-minimal-opening','sg-postgame-guide');guide.classList.add('sg-opening-quest');
    guide.replaceChildren();
    const toggle=document.createElement('button');toggle.type='button';toggle.className='sg-quest-toggle';toggle.textContent=met?(en?"Main quest next: Go to Windchime Town":"主线下一步：前往风铃镇"):(en?"Main quest next: Talk to the stranger":"主线下一步：与陌生猫交谈");toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-controls','sg-opening-quest-detail');
    const detail=document.createElement('div');detail.id='sg-opening-quest-detail';detail.className='sg-quest-detail';detail.hidden=true;
    const title=document.createElement('strong'),hint=document.createElement('span'),row=document.createElement('div');detail.append(title,hint,row);
    const copy={
      meet:['弄清自己为什么失忆','Find out why you lost your memory','问问花园里的猫，再去风铃镇打听有没有人认识你。','Talk to the cat in the garden, then ask around Windchime Town.'],
      chart:['找回飞走的航图','Find the windblown chart','寻找被风吹走的航图片段。','Look for the chart piece carried off by the wind.'],
      bell:['看看旧铃','Investigate the old bell','旧铃突然响了，去看看发生了什么。','The old bell suddenly rang. Go see what happened.'],
      return:['回去找陌生猫','Return to the stranger','把旧铃的奇怪回应告诉那只猫，听它把话说完。','Tell the stranger how the bell answered and hear them out.'],
      depart:['弄清自己为什么失忆','Find out why you lost your memory','去风铃镇问问有没有猫认识你。','Ask around Windchime Town to see whether anyone knows you.']
    }[phase];
    title.textContent=copy[en?1:0];hint.textContent=copy[en?3:2];
    const close=()=>{openingQuestOpen=false;detail.hidden=true;toggle.setAttribute('aria-expanded','false');};
    toggle.onclick=()=>{if(active&&state()===visitedState){if(met){pointGardenExit();}else pointHomeNpc('muling');}};toggle.removeAttribute('aria-expanded');toggle.removeAttribute('aria-controls');
    const add=(zh,english,action,primary=true)=>{const b=document.createElement('button');b.type='button';b.textContent=en?english:zh;if(primary)b.className='sg-main-continue';b.onclick=()=>{if(active&&game?.scene==='yard'&&state()===visitedState){close();action();}};row.append(b);};
    const travel=pointGardenExit;
    if(phase==='meet'||phase==='return')add('与陌生猫交谈','Talk to the stranger',()=>pointHomeNpc('muling'));
    if(phase==='chart'||phase==='bell')add('回到花园探索','Return to garden exploration',()=>{});
    if(phase==='depart')add('下一场景 · 风铃镇','Next scene · Windchime Town',travel);
    // Preserve the existing optional encounter, but never advertise departure as the current quest.
    // starbell-7 (review B1, director 17686126 #4): no skip chip until the first fight is won; the stranger is the one target.
    if(phase==='meet'&&window.State?.S?.vipRpg?.firstWin)add('跳过对话，直接去风铃镇','Skip the talk, go to Windchime Town',travel,false);
    guide.append(toggle);if(phase==='meet'&&window.State?.S?.vipRpg?.firstWin){const skip=row.lastElementChild;if(skip)guide.append(skip);}
    const help=document.createElement('details');help.className='sg-optional-guide';
    const summary=document.createElement('summary');summary.textContent=en?'Starter guide':'新手指南';
    help.append(summary);
    const entries=[
      ['自由探索','Explore','点道路走动，点发光的东西互动。','Tap paths to walk. Tap glowing things.'],
      ['野猫挑战与收集','Wild cats & collecting','打赢野猫，就能邀请它加入。','Beat a wild cat to invite it along.','wild'],
      ['养成与技能','Training & skills','选一位伙伴，培养它的技能。','Pick a companion and train its skills.','cats'],
      ['编队与合击','Party & duo moves','选出战伙伴和双猫组合。','Pick your fighters and duo pairs.','party'],
      ['图鉴、道具和家园','Catdex, items & home','看图鉴、背包和工坊。','See the Catdex, bag and workshop.','dex'],
      ['铃谱','Bell Score','用铃音换回声和铃纹点。','Spend chimes on echoes and talents.','bellscore']
    ];
    const search=document.createElement('button');search.type='button';search.dataset.gardenWildGuide='true';search.textContent=en?'Find a wild cat now':'现在寻找野猫';search.onclick=()=>{if(active&&state()===visitedState&&game.scene==='yard'&&!game.worldDialogueOpen?.()){const yard=game.yard;if(!yard?.bushes?.length)return;if(!yard.hide)yard.startHideAndSeek();const spot=yard.hide?.spot;if(spot&&ringGardenCompass(spot.x,spot.y,{zh:'星铃指向一丛灌木。走过去，点灌木找出野猫。',en:'The Starbell points to a bush. Walk over and tap it to find the wild cat.'}))help.open=false;}};
    for(const [zh,enTitle,zhCopy,enCopy,tab] of entries){const section=document.createElement('section'),title=document.createElement('strong'),copy=document.createElement('p');title.textContent=en?enTitle:zh;copy.textContent=en?enCopy:zhCopy;section.append(title,copy);if(tab==='wild'){section.append(search);}else if(tab){const button=document.createElement('button');button.type='button';button.dataset.guideBook=tab;button.textContent=en?'Open '+enTitle:'打开'+zh;button.onclick=()=>{if(active&&state()===visitedState&&window.ResonanceBook?.open?.(tab))help.open=false;};section.append(button);}help.append(section);}
    const foot=document.createElement('p');foot.textContent=en?'All optional. Your next main step is always at the top left.':'都是可选玩法。主线下一步一直在左上角。';
    summary.after(foot);if(window.State?.S?.vipRpg?.firstWin)guide.append(help);/* starbell-7 (scorer B 08423fd4 crit 2 #6): no collapsed guide box before the first win */
  }
  function approachHomeNpc(id){
    if(!active||game?.scene!=='yard'||game.worldDialogueOpen?.()||document.querySelector('.sg-discovery-choice'))return false;
    const hit=lastNpcHits.find(n=>n.id===id);
    const talk=()=>{if(active&&state()===visitedState&&!document.querySelector('.sg-discovery-choice')&&!game.worldDialogueOpen?.()&&narrativeAdapter?.getHomeNpcs?.().some(n=>n.id===id))narrativeAdapter.interactHomeNpc(id);};
    /* director 17686126 crit 2 #3: a tap on a resident who is already on screen opens the talk at once, so the cat does not walk off
       and the camera stays still (the walk pushed the stranger half off a 390 screen). Off-screen residents still get the walk. */
    const c=game._yardCamera,onScreen=!!hit&&(!c||(()=>{const sx=c.tx+hit.x*c.z,sy=c.ty+hit.groundY*c.z;return sx>24&&sx<game.W-24&&sy>60&&sy<game.H-24;})());
    if(hit&&!onScreen&&game.yardExploreEnabled?.()&&!game.yardNear?.(hit.x,hit.groundY,.12)&&!window.CatBondResonance?.view?.()?.ending)return game.yardWalkTo?.(hit.x,hit.groundY,talk)||false;
    talk();return true;
  }
  function getTalkMarker(npc){
    if(talkMarkers.has(npc.id))return talkMarkers.get(npc.id);
    const b=document.createElement('button');b.type='button';b.className='sg-npc-talk-marker';b.dataset.npcTalk=npc.id;b.hidden=true;
    b.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H9l-5 4z"/><path d="M8 10h.1m4 0h.1m4 0h.1" stroke-width="2.5" stroke-linecap="round"/></svg><i class="sg-quest-exclamation" aria-hidden="true">!</i><span></span>';
    b.onclick=()=>approachHomeNpc(npc.id);
    root.append(b);talkMarkers.set(npc.id,b);return b;
  }
  function hideTalkMarkers(){for(const b of talkMarkers.values())b.hidden=true;}
  function syncTalkMarker(ctx,width,height,npc,x,y,scale,avoid,cell=null){
    const covered=gardenOverlayVisible();
    if(covered||game?.yard?.placement)return;
    const canvasRect=(game.yardViewportRect?.()||ctx.canvas.getBoundingClientRect()),r=root.getBoundingClientRect();
    if(!width||!height||!r.width||!r.height)return;
    const b=getTalkMarker(npc),en=isEnglish(),raw=npc.name,profileName=typeof raw==='string'?raw:raw?.[en?'en':'zh'];
    const label=npc.id==='muling'&&window.CatBondResonance?.view?.().current?.id==='prologue:P-05'?(en?'Stranger':'陌生猫'):(profileName||npc.id);
    b.querySelector('span').textContent=label+((npc.privateTalk||npc.postgameTalk)?(en?' · Chat':' · 聊聊'):'');b.setAttribute('aria-label',en?'Talk to '+label:'与'+label+'对话');b.classList.toggle('sg-guest-marker',!!cell);const v=window.CatBondResonance?.view?.();const progress=window.GardenExploration?.read?.(state()),main=npc.id==='muling'&&!v?.ending&&!!v?.current&&(v.current.id==='prologue:P-05'?(!v.openingMet):(v.current.chapter==='prologue'||v.current.chapter==='epilogue')&&v.cursor<v.current.lines.length);b.dataset.questPrimary=String(main);b.title=main?(en?'Main quest':'主线任务'):((npc.privateTalk||npc.postgameTalk)?(en?'A private conversation':'专属对白'):'');if(!main&&!npc.trustVisit&&!v?.ending&&npc.id!=='muling'&&!game.yardNear?.(x,y,.25)){b.hidden=true;return;}b.hidden=false;
    if(cell?.headAnchor!==undefined){b.style.left=cell.x+'px';b.style.top=cell.headAnchor+'px';return;}
    // Guests and owned actors share the same measured collision pass. A guest cell
    // is a preferred anchor, not permission to cover a previously placed button.
    const px=cell?cell.x:canvasRect.left-r.left+x/width*canvasRect.width,py=cell?cell.box.bottom:canvasRect.top-r.top+(y-112*scale)/height*canvasRect.height;
    const bw=Math.max(44,b.offsetWidth||72),bh=Math.max(44,b.offsetHeight||44);
    const p=window.GardenExploration?.placeMarker?.(px,py-bh/2,bw,bh,r.width,r.height,avoid)||{x:Math.max(bw/2,Math.min(r.width-bw/2,px)),y:Math.max(bh/2,py-bh/2)};
    b.style.left=p.x+'px';b.style.top=(p.y+bh/2)+'px';avoid.push(p.box||{left:p.x-bw/2,top:p.y-bh/2,right:p.x+bw/2,bottom:p.y+bh/2});
  }
  function ensureRoot(){
    if(root||!document.getElementById('stage'))return root;
    root=document.createElement('nav');root.id='sunlit-garden-hotspots';root.className='sg-hotspots';root.inert=true;
    root.setAttribute('aria-label',isEnglish()?'Sunlit Garden locations':'阳光花园地点');
    for(const item of HOTSPOTS){
      const b=document.createElement('button');b.type='button';b.className='sg-hotspot sg-hotspot-'+item.id;
      b.dataset.gardenAction=item.id;
      b.innerHTML='<span class="sg-hotspot-icon" aria-hidden="true"></span><span class="sg-hotspot-label"></span>';
      b.addEventListener('click',()=>{if(active&&game?.scene==='yard')item.action?.();});
      root.append(b);
    }
    const actions=document.getElementById('yard-actions');if(actions&&!document.getElementById('sg-book-entry')){const book=document.createElement('button');book.id='sg-book-entry';book.type='button';book.className='fab sg-book-entry';book.onclick=()=>{if(active&&game?.scene==='yard')window.ResonanceBook?.open()};actions.prepend(book);}
    exitMarker=document.createElement('button');exitMarker.type='button';exitMarker.className='sg-npc-talk-marker sg-chapter-exit';exitMarker.dataset.chapterExit='harbor';exitMarker.hidden=true;exitMarker.onclick=tapGardenExit;for(const ev of ['pointerdown','touchstart','mousedown'])exitMarker.addEventListener(ev,e=>e.stopPropagation(),{passive:true});root.append(exitMarker);
    guide=document.createElement('section');guide.className='sg-prologue-guide';guide.hidden=true;root.append(guide);document.getElementById('stage').append(root);renderLabels();return root;
  }
  function init(controller){
    game=controller||window.__game||null;ensureRoot();
    window.addEventListener('morrowwish-language-change',()=>{renderLabels();refreshGuide()});
    return api;
  }
  function enter(){
    game ||= window.__game;
    if(!game||game.scene!=='yard')return;
    ensureRoot();
    const slotState=state();
    const arriving=!active||visitedState!==slotState;
    if(arriving){
      lastNpcHits=[];hitState=null;guestPage=0;guestRosterKey='';if(visitedState!==slotState)window.GardenProjects?.resetSlot?.();
      active=true;visitedState=slotState;const s=slotState;
      if(s){
        const previous=s.sunlitGarden;
        s.sunlitGarden={...(previous&&typeof previous==='object'&&!Array.isArray(previous)?previous:{}),schema:1,visits:Math.max(0,Number(previous?.visits)||0)+1,lastVisitedAt:Date.now()};
        let saved=false;try{saved=window.State?.save?.()?.ok===true}catch(error){console.warn('Garden visit save failed',error)}
        if(!saved){if(previous===undefined)delete s.sunlitGarden;else s.sunlitGarden=previous;}
      }
    }
    if(root)root.inert=false;
    root?.classList.add('is-active');document.getElementById('stage')?.classList.add('cb-sunlit-garden');renderLabels();refreshGuide();
    if(arriving)window.dispatchEvent(new Event('cat-bond-garden-entered'));
  }
  function leave(){window.GardenProjects?.resetSlot?.();active=false;if(root)root.inert=true;root?.classList.remove('is-active');document.getElementById('stage')?.classList.remove('cb-sunlit-garden');lastNpcHits=[];hitState=null;hideTalkMarkers();window.GardenExploration?.reset?.();}
  function registerNarrativeAdapter(adapter){
    if(!adapter||typeof adapter.getHomeNpcs!=='function'||typeof adapter.drawHomeNpc!=='function'||
       typeof adapter.interactHomeNpc!=='function')return false;
    narrativeAdapter=adapter;lastNpcHits=[];hitState=null;return true;
  }
  // A postgame visitor occupies one complete, nonoverlapping body + head-label slot.
  // Project world coordinates into CSS-local coordinates even if the stage is scaled.
  function drawPostgameResidents(ctx,width,height,time,npcs,v){
    const r=root.getBoundingClientRect(),cw=root.clientWidth||r.width,ch=root.clientHeight||r.height;
    if(!r.width||!r.height||!cw||!ch)return;
    // Layout in unzoomed map coordinates. Only projection follows the camera.
    const cr=ctx.canvas.getBoundingClientRect(),viewport=game.yardViewportRect?.()||cr;
    const kx=cw/r.width,ky=ch/r.height,sx=cr.width/width*kx,sy=cr.height/height*ky;
    if(!sx||!sy)return;
    const ox=(cr.left-r.left)*kx,oy=(cr.top-r.top)*ky;
    const vx=(viewport.left-r.left)*kx,vy=(viewport.top-r.top)*ky,vsx=viewport.width/width*kx,vsy=viewport.height/height*ky;
    const projectX=x=>vx+(x-ox)/sx*vsx,projectY=y=>vy+(y-oy)/sy*vsy;
    const box=el=>{const b=el.getBoundingClientRect();return {left:(b.left-r.left)*kx,top:(b.top-r.top)*ky,right:(b.right-r.left)*kx,bottom:(b.bottom-r.top)*ky};};
    const overlaps=(a,b)=>a.left<b.right+4&&a.right>b.left-4&&a.top<b.bottom+4&&a.bottom>b.top-4;
    const reserved=[guide,...document.querySelectorAll('#map-menu,#cb-system-toggle,.sg-hotspot,#tabbar,#yard-cat-switch')].filter(el=>el&&!el.hidden&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none').map(box);
    const pets=(game.yard?.entities||[]).map(e=>{const s=e._renderedYardVisualScale||.78;return {left:vx+(e.x-50*s)*vsx,right:vx+(e.x+50*s)*vsx,top:vy+(e.y-75*s)*vsy,bottom:vy+(e.y+40*s)*vsy};});
    // Never make a stationary resident evade the moving protagonist or pets.
    const occupied=[...reserved],npcRects=[],visible=[];
    const {ids}=syncGuestPage(v),shown=new Set(ids.slice(guestPage*guestsPerPage(),(guestPage+1)*guestsPerPage()));
    const residents=npcs.filter(n=>n.postgameTalk&&(n.id==='muling'||shown.has(n.id))).sort((a,b)=>Number(b.id==='muling')-Number(a.id==='muling'));
    const f=window.World?.gardenArtworkRect?.(width,height)||{x:0,y:0,width,height};
    const ground=window.World?.gardenGround?.(width,height)||{left:0,right:width,top:height*.45,bottom:height-20};
    const scale=.92,bodyHeight=84*scale*sy,bodyWidth=120*scale*sx,bubbleHeight=44,gap=8;
    const cellW=Math.max(118,bodyWidth+10),cellH=bodyHeight+bubbleHeight+gap+8;
    const bounds={left:Math.max(3,ox+ground.left*sx),right:Math.min(cw-3,ox+ground.right*sx),top:Math.max(3,oy+ground.top*sy-cellH+5),bottom:Math.min(ch-3,oy+ground.bottom*sy)};
    for(const npc of residents){
      const anchor=HOME_ANCHORS[npc.id];if(!anchor)continue;
      const px=ox+(f.x+f.width*anchor.x)*sx,py=oy+(f.y+f.height*anchor.y)*sy-cellH/2;
      const candidates=[],clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
      const left=bounds.left+cellW/2,right=bounds.right-cellW/2,top=bounds.top+cellH/2,bottom=bounds.bottom-cellH/2;
      if(right<left||bottom<top)continue;
      candidates.push([clamp(px,left,right),clamp(py,top,bottom)]);
      const xs=[left,right],ys=[top,bottom];for(let xx=left;xx<=right;xx+=Math.max(10,cellW/5))xs.push(xx);for(let yy=top;yy<=bottom;yy+=Math.max(10,cellH/5))ys.push(yy);
      for(const yy of ys)for(const xx of xs)candidates.push([xx,yy]);
      candidates.sort((a,b)=>Math.hypot(a[0]-px,a[1]-py)-Math.hypot(b[0]-px,b[1]-py));
      let cell=null;
      for(const [cx,cy] of candidates){const b={left:cx-cellW/2,right:cx+cellW/2,top:cy-cellH/2,bottom:cy+cellH/2};if(!occupied.some(q=>overlaps(b,q))){cell={x:cx,box:b,headAnchor:b.top+bubbleHeight};break;}}
      if(!cell)continue;
      const x=(cell.x-ox)/sx,y=(cell.headAnchor+gap+bodyHeight-oy)/sy;
      const body={left:cell.x-bodyWidth/2,right:cell.x+bodyWidth/2,top:cell.headAnchor+gap,bottom:cell.headAnchor+gap+bodyHeight};
      const depth=window.StarbellExplorationDepth,asset=height>width*1.12?'sunlit-garden-portrait':'sunlit-garden-landscape';
      const paint=()=>narrativeAdapter.drawHomeNpc(ctx,npc,{x,y,scale,time,uniformHeight:true});
      const drawn=depth?depth.withForeground(ctx,asset,f,x,y,scale,paint):paint();if(drawn===false)continue;
      occupied.push(cell.box);
      const projectedBody={left:projectX(body.left),right:projectX(body.right),top:projectY(body.top),bottom:projectY(body.bottom)};
      const projectedCell={x:projectX(cell.x),headAnchor:projectedBody.top-gap,box:{left:projectX(cell.box.left),right:projectX(cell.box.right),top:projectY(cell.box.top),bottom:projectY(cell.box.bottom)}};
      npcRects.push(projectedBody);lastNpcHits.push({id:npc.id,x,y:y-42*scale,groundY:y,radius:38*scale});
      if(projectedCell.x>=0&&projectedCell.x<=cw&&projectedCell.headAnchor>=bubbleHeight&&projectedBody.top<ch){
        syncTalkMarker(ctx,width,height,npc,x,y,scale,occupied,projectedCell);
      }
      visible.push({id:npc.id,box:projectedCell.box,body:projectedBody,anchor:projectedCell.x,height:projectedBody.bottom-projectedBody.top,world:{x,y}});
    }
    root.dataset.guestLayout=JSON.stringify({page:guestPage,pageSize:guestsPerPage(),pages:Math.max(1,Math.ceil(ids.length/guestsPerPage())),visible,total:residents.length,pets});
    window.GardenExploration?.draw?.(root,ctx,width,height,npcRects.map(b=>({left:b.left/kx,top:b.top/ky,right:b.right/kx,bottom:b.bottom/ky})));
  }
  function draw(ctx,width,height,time,opts){drawGarden(ctx,width,height,time,opts);if(active&&game?.scene==='yard'&&opts?.projects===false)paintGardenCompass(ctx,width,height);}
  function drawGarden(ctx,width,height,time,{projects=true,residents=true}={}){
    if(!active||game?.scene!=='yard')return;
    if(visitedState!==state())enter();
    root?.classList.toggle('is-placing',!!game.yard?.placement);refreshGuide();syncGardenExit(ctx,width,height);
    if(root)root.inert=!!game.yard?.placement;
    if(projects)window.GardenProjects?.draw?.(ctx,width,height,time);
    if(!residents)return;
    hideTalkMarkers();
    if(!narrativeAdapter&&window.CatBondResonanceNPC?.gardenAdapter)registerNarrativeAdapter(window.CatBondResonanceNPC.gardenAdapter);
    lastNpcHits=[];hitState=null;/* starbell-9c (scorer B 9b fix 5): the cats stay on screen under the opening warning line; it covers the stage, so no tap reaches them */const warning=!!document.getElementById('cb-traveler-encounter');if(!narrativeAdapter||(game.worldDialogueOpen?.()&&!warning))return;
    let npcs;try{npcs=narrativeAdapter.getHomeNpcs()||[]}catch(error){console.warn('Garden NPC availability failed',error);return}
    if(!Array.isArray(npcs))return;hitState=state();
    const v=window.CatBondResonance?.view?.(),ending=!!v?.ending;
    if(ending){drawPostgameResidents(ctx,width,height,time,npcs,v);return;}
    const talkPositions=[],npcRects=[],r=root.getBoundingClientRect(),canvasRect=(game.yardViewportRect?.()||ctx.canvas.getBoundingClientRect());
    const occupied=[];
    if(ending){for(const el of [guide,...document.querySelectorAll('#map-menu,#cb-system-toggle,.sg-hotspot,#tabbar')]){if(!el||el.hidden||!el.getClientRects().length||getComputedStyle(el).visibility==='hidden')continue;const b=el.getBoundingClientRect();if(b.width&&b.height)occupied.push({left:b.left-r.left,top:b.top-r.top,right:b.right-r.left,bottom:b.bottom-r.top});}}
    const reservedControls=occupied.slice();
    const toRect=(x,y,scale)=>{const cx=canvasRect.left-r.left+x/width*canvasRect.width,cy=canvasRect.top-r.top+y/height*canvasRect.height,sx=canvasRect.width/width,sy=canvasRect.height/height;return {left:cx-40*scale*sx,right:cx+40*scale*sx,top:cy-98*scale*sy,bottom:cy+5*scale*sy};};
    for(const npc of npcs){
      const a=HOME_ANCHORS[npc?.id];if(!a||!npc?.id)continue;
      const owned=game.yard?.entities?.find(e=>e.cat.storyActor===npc.id);if(owned){const scale=owned._renderedYardVisualScale||.85,x=owned.x,y=owned.y;talkPositions.push({npc,x,y,scale,cell:null});lastNpcHits.push({id:npc.id,x,y:y-35*scale,groundY:y,radius:Math.max(28,a.radius*.75)});continue;}
      const f=window.World?.gardenArtworkRect?.(width,height)||{x:0,y:0,width,height};
      let x=Math.max(42,Math.min(width-42,f.x+f.width*a.x)),y=Math.max(90,Math.min(height-28,f.y+f.height*a.y));const shared=npc.id==='muling'?window.GardenExploration?.companionPose?.(x,y):null;if(shared){x=Math.max(42,Math.min(width-42,shared.x));y=Math.max(90,Math.min(height-28,shared.y));if(shared.touching)y-=3*Math.sin(time*8);}
      // No generic sprite or emoji fallback: Chat 4 must supply approved character art.
      try{let scale=npc.id==="muling"?(.8+(y/height)*.5)*.78:a.scale*.78*Math.max(.72,Math.min(1.1,height/460)),cell=null;
        if(ending&&!shared&&r.width&&r.height&&canvasRect.width&&canvasRect.height){const sx=canvasRect.width/width,sy=canvasRect.height/height;const bodyHeight=Math.max(45,Math.min(80,r.height*.15));scale=Math.min(scale,bodyHeight/(108*sy),92/(118*sx));const bx=canvasRect.left-r.left+x*sx,by=canvasRect.top-r.top+y*sy;
          cell=window.GardenExploration?.placeMarker?.(bx,by-bodyHeight/2+22,Math.min(118,r.width-8),bodyHeight+48,r.width,r.height,occupied);
          if(cell){occupied.push(cell.box);x=(cell.x+r.left-canvasRect.left)/sx;y=(cell.box.top+bodyHeight+r.top-canvasRect.top)/sy;}}
        const depth=window.StarbellExplorationDepth,asset=height>width*1.12?'sunlit-garden-portrait':'sunlit-garden-landscape';
        const paint=()=>narrativeAdapter.drawHomeNpc(ctx,npc,{x,y,scale,time});
        const visible=depth&&window.__CAT_BOND_CANONICAL_ACTIVE__?depth.withForeground(ctx,asset,f,x,y,scale,paint):paint();
        if(visible===false)continue;
        npcRects.push(toRect(x,y,scale));if(!shared)talkPositions.push({npc,x,y,scale,cell});
        if(!shared)lastNpcHits.push({id:npc.id,x,y:npc.id==='muling'?y-52*scale:y-30*scale,groundY:y,radius:Math.max(24,a.radius*.75*Math.min(1,width/1000))});}
      catch(error){console.warn('Sunlit Garden NPC art unavailable:',npc.id,error);}
    }
    const avoid=[...npcRects,...reservedControls];const guideRect=guide&&!guide.hidden?guide.getBoundingClientRect():null;if(guideRect)avoid.push({left:guideRect.left-r.left,top:guideRect.top-r.top,right:guideRect.right-r.left,bottom:guideRect.bottom-r.top});
    if(!warning)for(const {npc,x,y,scale,cell} of talkPositions)syncTalkMarker(ctx,width,height,npc,x,y,scale,avoid,cell);
    if(ending){const meta=JSON.stringify({page:guestPage,visible:talkPositions.map(({npc,cell})=>({id:npc.id,box:cell?.box||null})),total:(game.yard?.entities?.length||0)+gardenGuests(v).filter(id=>HOME_ANCHORS[id]&&!(game.yard?.entities||[]).some(e=>e.cat.storyActor===id)).length});if(root.dataset.guestLayout!==meta)root.dataset.guestLayout=meta;}else delete root.dataset.guestLayout;
    window.GardenExploration?.draw?.(root,ctx,width,height,npcRects);
  }
  function handleTap(x,y){
    if(!active||game?.scene!=='yard')return false;
    if(visitedState!==state()){enter();return false;}
    if(game.yard?.placement)return false;
    const gate=gardenExit();if(gate&&Math.hypot(x-gate.x,y-gate.y)<30)return tapGardenExit();
    const hidden=game.yard?.hide;
    if(hidden&&!hidden.found&&Math.hypot(x-hidden.spot.x,y-hidden.spot.y)<58)return false;
    if(hitState===state()&&narrativeAdapter){
      for(let i=lastNpcHits.length-1;i>=0;i--){const h=lastNpcHits[i];
        if(Math.hypot(x-h.x,y-h.y)>h.radius)continue;
        try{const current=narrativeAdapter.getHomeNpcs();if(!Array.isArray(current)||!current.some(n=>n?.id===h.id))continue;
          return approachHomeNpc(h.id);
        }catch(error){console.warn('Garden NPC interaction failed',error);return false;}
      }
    }
    return !!window.GardenProjects?.tap?.(x,y);
  }
  function placementBlocked(x,y){
    if(!active||game?.scene!=='yard'||visitedState!==state())return false;
    if(window.GardenProjects?.placementBlocked?.(x,y))return true;
    return hitState===state()&&lastNpcHits.some(n=>Math.hypot(n.x-x,(n.groundY-y)*1.6)<Math.max(26,n.radius*.65));
  }
  function getProgress(){
    const p=canonicalProgress();
    return{chapter:p.chapter,completedScenes:p.completed.length,restoredSanctuaries:p.sanctuaries.slice(),
      returnedNpcIds:p.returned.slice(),postgameEvents:p.postgame.slice(),ending:p.ending};
  }
  const api={init,enter,leave,draw,handleTap,tryWalkExit,getProgress,noteBookVisit,placementBlocked,registerNarrativeAdapter,homeAnchors:HOME_ANCHORS};
  window.SunlitGarden=api;
  window.addEventListener('DOMContentLoaded',()=>init(window.__game),{once:true});
})();
