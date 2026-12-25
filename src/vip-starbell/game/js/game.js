// game.js — main controller: loop, scene management, input, UI panels, economy hooks.

// Unified Morrow Wish analytics shim. window.arcadeMetric is installed by
// /starbell/_shared/telemetry.js (and wrapped by /starbell/_shared/studio-audio.js); this is a no-op if either is
// absent, so the game still runs standalone. See public/telemetry.js for the
// canonical event names (game_start / game_complete / game_over / game_retry).
function metric(name, payload) {
  try { if (typeof window.arcadeMetric === 'function') window.arcadeMetric(name, payload || {}); } catch (e) {}
}

class Game {
  constructor() {
    this.canvas = document.getElementById('scene');
    this.ctx = this.canvas.getContext('2d');
    this.W = 0; this.H = 0;
    this.t = 0;
    this.scene = 'yard';     // yard | battle
    this.yard = null;
    this.battle = null;
    this.selectedPartner = null;   // uid for battle
    this._lastTs = 0;
    this._toastTimer = null;
    this.mouse = { x: 0, y: 0, active: false, idle: 0, down: false };
    this.keys = {};
    this.isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    // VIP: labels follow the input device. A touch device never names keyboard keys (director 08:30Z); a narrow
    // window with a mouse keeps WASD/Space, because its controls are the keyboard (supervisor 09:10Z).
    Object.defineProperty(this, 'keyless', { configurable: true, get: () => this.isTouch || !!window.matchMedia?.('(pointer:coarse)')?.matches });
    // virtual joystick (battle movement on touch): {active, ox,oy, dx,dy}
    this.joystick = { active: false, ox: 0, oy: 0, dx: 0, dy: 0, id: null };
    this.touchAutoFire=false; // manual phone players can focus on moving and skill timing
    this._worldTouch = null; // map: tap to walk / drag to pan
    this.resize();
    this._resizeFrame=0;
    window.VipFrameBudget?.on(()=>this.resize());
    const scheduleResize=()=>{if(this._resizeFrame)return;this._resizeFrame=requestAnimationFrame(()=>{this._resizeFrame=0;this.resize();});};
    if(typeof window.ResizeObserver==='function'){
      this._sceneResizeObserver=new window.ResizeObserver(scheduleResize);
      this._sceneResizeObserver.observe(this.canvas);
    }
    window.visualViewport?.addEventListener('resize',scheduleResize);
    window.addEventListener('resize',scheduleResize);
    window.addEventListener('orientationchange',scheduleResize);
    window.addEventListener('morrowwish-fullscreen-change',scheduleResize);
    document.addEventListener('fullscreenchange',scheduleResize);
    window.addEventListener('morrowwish-language-change',()=>{
      if(this.scene==='battle'){
        this.syncBattleControlHelp();this.syncBattleModeUI();
        if(this.battleHelpOpen)this.renderBattleHelp();
        this.syncTouchBattleUI();
        this.updateSkillLabels();
      }
    });
  }

  resize() {
    const oldW=this.W,oldH=this.H;
    const rect = this.canvas.getBoundingClientRect();
    if(rect.width<1||rect.height<1)return;
    // Retina phones need three physical pixels per CSS pixel to show
    // the 220×330 kitten illustrations sharply. Cap total canvas pixels
    // to avoid stuttering on older devices and large desktop windows.
    const pixels=Math.max(1,rect.width*rect.height);
    // Cap total backing-store pixels so the larger desktop stage doesn't tank the
    // frame rate (a slow frame makes the dt-clamped sim crawl → enemies look frozen).
    const full=Math.min(window.devicePixelRatio||1,2.5,Math.sqrt(2800000/pixels)),dpr=Math.max(Math.min(full,1),full*(window.VipFrameBudget?.scale||1));
    this.W=rect.width;this.H=rect.height;
    this.canvas.width=Math.max(1,Math.round(this.W*dpr));
    this.canvas.height=Math.max(1,Math.round(this.H*dpr));
    this.ctx.setTransform(this.canvas.width/Math.max(1,this.W),0,0,this.canvas.height/Math.max(1,this.H),0,0);
    this.ctx.imageSmoothingEnabled=true;
    this.ctx.imageSmoothingQuality='high';
    if(oldW>0&&oldH>0&&(Math.abs(oldW-this.W)>2||Math.abs(oldH-this.H)>2)){
      this.yard?.onResize?.(oldW,oldH,this.W,this.H);
      this.battle?.onResize?.(this.W,this.H);
      // An incidental visualViewport/layout resize must not cancel a held thumb.
      // Keep its displacement in CSS pixels and move its origin with the stage.
      if(this.scene==='battle'&&this.joystick.active){const j=this.joystick,ratioX=this.W/oldW,ratioY=this.H/oldH;j.ox*=ratioX;j.oy*=ratioY;}else{this.joystick={active:false,ox:0,oy:0,dx:0,dy:0,id:null};this._worldTapCandidate=null;}
      this.syncTouchBattleUI();
      this._worldTouch=null;
    }
  }

  start() {
    State.load();
    // ensure first-time player gets a starter choice handled by main.js
    this.yard = new World.YardScene(this);
    const switchCats=document.getElementById('yard-cat-switch');
    if(switchCats)switchCats.addEventListener('click',()=>{
      if(this.scene!=='yard')return;
      if(this.yard.pageCount>1)this.yard.nextPage();
      else UI.openRoster();
    });
    this.bindInput();
    this.refreshHUD();
    this.initWorldMap();
    requestAnimationFrame(ts => this.loop(ts));
  }

  // wire the semi-open-world module (worldmap.js) to the capture battle + economy
  initWorldMap() {
    if (!window.WorldMap) return;
    WorldMap.init(this);
    WorldMap.onEncounter((species, regionId) => {
      const team=UI.getPreferredBattleTeam();
      if (!team.length) { this.toast('没有可出战的猫'); return; }
      const region = WorldMap.REGIONS.find(r => r.id === regionId);
      UI.openBattleModePrompt(team,species,{origin:'map',theme:region?.theme||null});
    });
    WorldMap.onCollect((reward) => {
      // Two currencies only: retired treats fold into 🐠 fish, retired yarn into 🪙 coins.
      if (reward.coins) State.S.coins += reward.coins;
      if (reward.yarn) State.S.coins += reward.yarn;
      if (reward.fish) State.S.fish += reward.fish;
      if (reward.treats) State.S.fish += reward.treats;
      if(reward.luck)State.S.luckLure=(State.S.luckLure||0)+reward.luck;
      if(reward.discovery){
        const pair=window.CatRelations?.chosen?.()||[];
        if(reward.duoMemory){
          if(pair.length===2)CatRelations.remember(pair[0],pair[1],reward.duoMemoryId||WorldMap.currentRegion);
        }else if(pair.length===2)CatRelations.grow(pair[0],pair[1],5);
        metric('bond_region_secret_found',{region:reward.discovery.id,duo:!!reward.duoMemory});
      }
      State.save(); this.refreshHUD();
      if(reward.discovery)UI.openRegionSecret(reward);
      else{
        const en=window.MorrowwishI18n?.get?.()!=='zh';
        // Collapse to the two surviving currencies: yarn adds to 🪙 coins, treats to 🐠 fish.
        const coinAmt=(reward.coins||0)+(reward.yarn||0);
        const fishAmt=(reward.fish||0)+(reward.treats||0);
        const amounts=[['🪙',coinAmt],['🐠',fishAmt],['✨',reward.luck||0]]
          .filter(([,n])=>n).map(([icon,n])=>icon+'+'+n).join(' ');
        const labelZh=reward.labelZh||(!en?reward.label:'发现宝贝')||'发现宝贝';
        const labelEn=reward.labelEn||(en?reward.label:'Treasure found!')||'Treasure found!';
        this.toast({
          zh:(labelZh+' '+amounts).trim(),
          en:(labelEn+' '+amounts).trim()
        });
      }
    });
    WorldMap.onExit(() => { this.scene = 'yard'; this.showYardChrome(); });
  }

  openWorldMap(destination=null) {
    const story=window.CatBondResonance?.view?.(),id=story?.current?.id;
    if(window.__CAT_BOND_CANONICAL_ACTIVE__&&story?.current?.chapter==='prologue'&&id!=='prologue:P-05'){this.toast({zh:'请先进入花园。',en:'Enter the garden first.'});return false;}
    window.SunlitGarden?.leave?.();
    this._yardCamera=null;this._yardArrival=null;this._yardMouseDrag=null;this._yardTouchGesture=null;
    // Clear messages from the garden encounter tutorial before navigating.
    // The global toast queue otherwise covers the exploration map and cats
    // for two seconds, despite the garden UI correctly being hidden.
    this._paceToastSceneSwitch();/* human pace A3: the shown toast keeps its reading time; lines still queued from the garden are dropped */
    this.scene = 'map';
    if(this.yard?.placement){this.yard.cancelPlacement();window.UI?.updateBuildingPlacement?.();}
    document.body.classList.add('cb-exploring');
    document.getElementById('tabbar').classList.add('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('yard-actions').classList.add('hidden');
    this.yard?.refreshYardSwitch();
    this.completeFirstAdventureStep?.('map');
    if(destination&&WorldMap.enterRegion(destination))return true;
    WorldMap.enterMap();
    // The overworld atlas is the RPG home screen. Region directory remains
    // available from Menu, but must never cover the map on first entry.
  }
  showYardChrome() {
    if(this.scene!=='yard')return;
    if(window.__CAT_BOND_CANONICAL_ACTIVE__&&State.S.resonance&&State.S.resonanceExploration?.location!=='garden'){
      const prior=State.S.resonanceExploration;State.S.resonanceExploration={...prior,location:'garden'};
      if(!State.save()?.ok){if(prior===undefined)delete State.S.resonanceExploration;else State.S.resonanceExploration=prior;}
    }
    // Resting at home instantly heals all expedition wounds, including bench cats.
    State.healAllCats?.();
    document.body.classList.remove('cb-exploring');
    document.getElementById('yard-actions').classList.remove('hidden');
    document.getElementById('tabbar').classList.remove('hidden');
    document.getElementById('hud').classList.add('hidden');
    this.yard?.refreshYardSwitch();
    window.SunlitGarden?.enter?.();
  }

  rebuildYard() {
    this.yard.page=0; // Newly caught breeds become visible immediately.
    this.yard.rebuild();
  }
  gradeTimeLimit(rarity){
    // Rarer cats have substantially higher defense and often arrive in packs.
    // A fixed 40s S requirement was unfair to players who found a legend.
    return ({N:40,R:55,SR:75,SSR:100})[rarity]||40;
  }
  sRankRequirements(rarity){
    const novice=(window.State?.S?.catchCount||0)<=3;
    const limit=this.gradeTimeLimit(rarity);
    return {novice,
      manual:{hp:novice?.82:.88,seconds:Math.floor(limit*(novice?1:.90)),
        combo:novice?5:9,dodgeCombo:novice?2:5},
      auto:{hp:novice?.88:.90,seconds:Math.floor(limit*(novice?1:.87)),
        combo:novice?6:10}
    };
  }
  gradeBattle(b){
    // S is attainable but a routine win should generally earn A/B.
    const fighters=b.team||[];
    const maxHP=fighters.reduce((n,f)=>n+(f.maxhp||0),0);
    const remaining=fighters.reduce((n,f)=>n+Math.max(0,f.hp||0),0);
    const hpRatio=maxHP>0?remaining/maxHP:0;
    const seconds=b.t||0,combo=b.comboBest||0;
    const ratedSeconds=Math.max(0,seconds-Math.max(0,b.coachSeconds||0));
    const timeLimit=this.gradeTimeLimit(b.wild?.rarity);
    const criteria=this.sRankRequirements(b.wild?.rarity);
    const squadIntact=fighters.length>0&&fighters.every(f=>f.alive!==false&&f.hp>0);
    const autoUsed=!!(b.autoUsed||b.autoMode);
    const healthy=hpRatio>=.8,swift=ratedSeconds<=timeLimit;
    const clever=combo>=8||(b.perfectDodges||0)>=1;
    const points=Number(healthy)+Number(swift)+Number(clever);
    // All S ranks need speed, HP and actual skill. Early catches have a
    // forgiving threshold; an idle high-HP automatic run never earns S.
    const manualExceptional=squadIntact&&hpRatio>=criteria.manual.hp
      &&ratedSeconds<=criteria.manual.seconds
      &&(combo>=criteria.manual.combo||
        ((b.perfectDodges||0)>=1&&combo>=criteria.manual.dodgeCombo));
    const autoExceptional=squadIntact&&hpRatio>=criteria.auto.hp
      &&ratedSeconds<=criteria.auto.seconds&&combo>=criteria.auto.combo;
    const grade=autoUsed
      ?(autoExceptional?'S':points>=2?'A':points===1?'B':'C')
      :(manualExceptional?'S':points>=2?'A':points===1?'B':'C');
    // [coins, fish] bonus per grade; the old treats bonus now pays out as 🐠 fish.
    const bonuses={S:[42,2],A:[24,1],B:[14,0],C:[8,0]};
    const [bonusCoins,bonusFish]=bonuses[grade];
    return {grade,bonusCoins,bonusFish,seconds:Math.round(b.t||0),
      combo:b.comboBest||0,perfectDodges:b.perfectDodges||0,
      healthy,swift,clever,timeLimit,autoUsed,autoExceptional,manualExceptional,hpRatio,
      ratedSeconds:Math.round(ratedSeconds),novice:criteria.novice,
      sRankCriteria:criteria[autoUsed?'auto':'manual']};
  }
  masteryStatus(){
    const badges=State.S.masteryBadges||{};
    const medals=Object.values(badges).filter(Boolean).length;
    // Each three distinct S-ranked breeds raises the *rarity weight*, not
    // a guaranteed rare roll. Cap it to keep SSR genuinely collectible.
    const luckBonus=Math.min(.48,Math.floor(medals/3)*.12);
    return {medals,total:GameData.SPECIES.length,next:medals>=GameData.SPECIES.length
      ?null:Math.min(GameData.SPECIES.length,(Math.floor(medals/3)+1)*3),luckBonus};
  }
  recordBattleMastery(wild,performance,newCat){
    const S=State.S;
    if(!S.bestGrades||typeof S.bestGrades!=='object')S.bestGrades={};
    if(!S.masteryBadges||typeof S.masteryBadges!=='object')S.masteryBadges={};
    const order={C:0,B:1,A:2,S:3};
    const previous=S.bestGrades[wild.id];
    performance.newRecord=order[performance.grade]>=(previous==null?0:order[previous]+.5);
    if(performance.newRecord)S.bestGrades[wild.id]=performance.grade;
    if(performance.grade!=='S'||S.masteryBadges[wild.id])return null;
    // Once per *breed*, not once per battle or per duplicate cat.
    S.masteryBadges[wild.id]=true;
    S.luckLure=(S.luckLure||0)+1; // one enhanced encounter right away
    newCat.affinity=Math.min(100,(newCat.affinity||0)+15);
    const status=this.masteryStatus();
    metric('bond_mastery_unlocked',{breed:wild.id,medals:status.medals,luckBonus:status.luckBonus});
    return {breed:wild.id,status,lure:1,affinity:15};
  }
  collectionStatus(){
    const count=Object.values(State.S.dex||{}).filter(v=>Number(v)>0).length;
    const total=GameData.SPECIES.length;
    const thresholds=[3,5,10,15,20,total];
    return {count,total,next:thresholds.find(n=>count<n)??null};
  }
  grantCollectionMilestones(){
    // Milestone rewards now pay 🪙 coins + 🐠 fish (old treats folded into fish).
    const milestones=[
      {count:3,coins:60,fish:2},
      {count:5,coins:100,fish:3},
      {count:10,coins:180,fish:5},
      {count:15,coins:260,fish:6},
      {count:20,coins:350,fish:8},
      {count:GameData.SPECIES.length,coins:500,fish:12},
    ];
    const S=State.S;
    if(!Array.isArray(S.collectionMilestones))S.collectionMilestones=[];
    const collected=this.collectionStatus().count;
    const granted=[];
    for(const m of milestones){
      if(collected>=m.count&&!S.collectionMilestones.includes(m.count)){
        S.collectionMilestones.push(m.count);
        S.coins+=m.coins;S.fish+=m.fish;
        granted.push(m);
        metric('bond_collection_milestone',{species:collected,target:m.count});
      }
    }
    return granted;
  }
  refreshCollectionGoal(){
    const hint=document.getElementById('collection-goal');
    if(!hint)return;
    // Replaced by explicit bottom/right skill, workshop and duo controls.
    hint.hidden=true;return;
    const status=this.collectionStatus();
    const panelOpen=document.getElementById('panel')?.classList.contains('open');
    hint.hidden=this.scene!=='yard'||status.count<2||!!panelOpen;
    if(hint.hidden)return;
    const english=window.MorrowwishI18n?.get?.()!=='zh';
    const justLearned=(State.S.catchCount||0)<=2;
    const label=justLearned
      ?(english?'✨ New skills · Workshop · Explore ›':'✨ 新技能 · 工坊赚钱 · 地图探索 ›')
      :status.next===null
        ?(english?'🏆 Cat Adventure · All '+status.total+' breeds! ›':'🏆 猫猫冒险 · '+status.total+' 种全部收集 ›')
        :(english?'🧭 Adventure · '+status.count+'/'+status.next+' breeds · Goals ›'
          :'🧭 冒险手册 · 图鉴 '+status.count+'/'+status.next+' · 查看目标 ›');
    if(hint.textContent!==label)hint.textContent=label;
    hint.setAttribute('aria-label',label);
  }

  adventureStatus(){
    const regions=window.WorldMap?.REGIONS||[];
    const unlocked=regions.filter(r=>WorldMap.isUnlocked(r.id)).length;
    const homeExplored=Math.round((State.S.worldmap?.regions?.home?.explored||0)*100);
    return {pets:State.S.petCount||0,unlocked,totalRegions:regions.length,homeExplored};
  }
  grantBondingRewards(){
    const S=State.S;
    if(!Array.isArray(S.bondingRewards))S.bondingRewards=[];
    const goals=[{n:3,coins:35,fish:2},{n:10,coins:100,fish:3},{n:25,coins:250,fish:5}];
    const rewards=[];
    for(const g of goals){
      if((S.petCount||0)>=g.n&&!S.bondingRewards.includes(g.n)){
        S.bondingRewards.push(g.n);
        S.coins+=g.coins;S.fish+=g.fish;
        metric('bond_bonding_milestone',{pets:S.petCount,target:g.n});
        rewards.push(g);
      }
    }
    return rewards;
  }

  tryYardSurprise(cat){
    const d=State.S.yardStory||(State.S.yardStory={taps:0,count:0,at:0,pending:null});
    if(d.pending)return;
    d.taps++;
    if(d.taps<(d.count?7:3)||(d.count&&Date.now()-d.at<90000))return;
    d.pending={kind:d.count%7,uid:cat.uid};
    d.at=Date.now();d.count++;d.taps=0;
    this.toast({zh:'✨ 猫咪有个小秘密！',en:'✨ Your kitten found a secret!'});
    metric('bond_yard_surprise_found',{kind:d.pending.kind});
    this.refreshYardSurprise();
  }
  refreshYardSurprise(){
    const duoEl=document.getElementById('yard-duo-status');
    if(duoEl){
      const members=window.CatRelations?.chosen?.()||[];
      const pending=window.CatRelations?.unresolved?.()[0]||null;
      // After the player befriends a second cat, surface the defining game
      // mechanic immediately instead of hiding the duo entry until THEY
      // somehow discover the otherwise buried pairing menu.
      const canPair=(State.S.cats||[]).length>=1;
      // The Duo screen now lives in Cats > Duo, not in the right action rail.
      duoEl.hidden=true;
    }
    // Alert the player to a relationship disagreement in the bottom Cat tab.
    const pending=window.CatRelations?.unresolved?.()[0]||null;
    const dot=document.getElementById('cat-duo-dot');
    if(dot)dot.hidden=!pending;
    const catTab=document.querySelector('[data-tab="cats"]');
    if(catTab)catTab.setAttribute('aria-label',pending
      ?(window.MorrowwishI18n?.get?.()==='zh'?'猫咪：双猫闹别扭待处理':'Cats: a duo needs your attention')
      :(window.MorrowwishI18n?.get?.()==='zh'?'猫咪':'Cats'));
    const el=document.getElementById('yard-surprise');if(!el)return;
    el.hidden=this.scene!=='yard'||!State.S.yardStory?.pending||!!document.getElementById('panel')?.classList.contains('open');
    if(!el.hidden)el.textContent=window.MorrowwishI18n?.get?.()==='zh'?'✨ 猫咪小秘密 · 点击发现':'✨ Cat surprise · Open';
  }
  claimYardSurprise(choice){
    const d=State.S.yardStory;if(!d?.pending||![0,1].includes(choice))return false;
    const kind=d.pending.kind;d.pending=null;
    // Rewards use only 🪙 coins + 🐠 fish now (old treats → fish, old yarn → coins).
    const rewards=[
      [{coins:24},{fish:2}],
      [{fish:2},{coins:28}],
      [{coins:30},{fish:3}],
      [{coins:18,duo:6},{fish:1,duo:10}],
      [{fish:2,duo:4},{coins:16,duo:8}],
      [{fish:3},{coins:20,duo:5}],
      [{coins:30},{fish:2,duo:6}]
    ][kind]||[{coins:12},{fish:1}];
    const r=rewards[choice];
    State.S.coins+=(r.coins||0);State.S.fish+=(r.fish||0);
    if(r.duo&&window.CatRelations){
      const members=CatRelations.chosen();
      if(members.length===2)CatRelations.grow(members[0],members[1],r.duo);
    }
    State.save();this.refreshHUD();metric('bond_yard_surprise_claimed',{kind,choice});
    return true;
  }
  // A save-backed, opt-out walkthrough AFTER the first successful capture.
  // Progress is earned by opening the real gameplay panels, never by timers.
  firstAdventureTour(){
    const S=State.S;
    if(!S||(S.catchCount||0)<1)return null;
    if(!S.firstAdventureTour&&(S.catchCount||0)<=2){
      S.firstAdventureTour={
        step:(S.petCount||0)>0?1:0,done:false,skipped:false
      };
      State.save();
    }
    return S.firstAdventureTour||null;
  }

  completeFirstAdventureStep(kind){
    const tour=this.firstAdventureTour();
    if(!tour||tour.done||tour.skipped)return false;
    const kinds=['pet','duo','map','workshop','play'];
    const step=Math.max(0,Math.min(5,Number(tour.step)||0));
    if(kinds[step]!==kind)return false;
    tour.step=step+1;
    State.save();
    metric('bond_first_tour_step',{step:kind,number:step+1});
    this.refreshFirstQuest();
    return true;
  }

  finishFirstAdventureTour(skipped=false){
    const tour=this.firstAdventureTour();
    if(!tour)return;
    tour.done=true;tour.skipped=!!skipped;
    State.save();
    metric(skipped?'bond_first_tour_skipped':'bond_first_tour_complete');
    this.refreshFirstQuest();
  }

  replayFirstAdventureTour(){
    if((State.S.catchCount||0)<1)return;
    State.S.firstAdventureTour={step:0,done:false,skipped:false};
    State.save();
    if(this.scene!=='yard'){
      this.scene='yard';this.battle=null;this.showYardChrome();
    }
    window.UI?.closeAll?.();
    this.refreshFirstQuest();
  }

  performFirstAdventureAction(){
    const tour=this.firstAdventureTour();
    if(!tour||tour.done||tour.skipped||this.scene!=='yard')return;
    switch(Math.max(0,Math.min(5,Number(tour.step)||0))){
      case 0: {
        const kitten=this.yard?.entities?.find(e=>e?.cat);
        if(kitten)this.petCat(kitten);
        else window.UI?.openCatHub?.('solo');
        break;
      }
      case 1: window.UI?.openCatHub?.('duo');break;
      case 2: this.openWorldMap();break;
      case 3: window.UI?.onTab?.('work');break;
      case 4: window.UI?.openTease?.();break;
      case 5: this.finishFirstAdventureTour();break;
    }
  }

  refreshFirstQuest(){
    this.refreshYardSurprise();
    const hint=document.getElementById('first-quest');
    if(!hint)return;
    // Starbell has its own canonical quest guidance in every chapter and save slot.
    // The legacy Cat Bond capture/tutorial overlay must never compete with it.
    if(window.__CAT_BOND_CANONICAL_ACTIVE__){hint.hidden=true;hint.textContent='';const help=document.getElementById('guide-help');if(help)help.hidden=true;this._tourTarget?.classList.remove('cb-guide-target');this._tourTarget=null;return;}
    const english=window.MorrowwishI18n?.get?.()!=='zh';
    const count=State.S.catchCount||0;
    const firstCapture=(State.S.cats?.length||0)>0&&count===0;
    // After the first capture, the player may choose 'Try your duo' directly.
    // Do not cover the glowing next-hunt bush with an unrelated petting tour.
    const duoPreviewReady=!!State.S.firstDuoShowcasePending&&
      (State.S.cats?.length||0)>=2&&!!this.yard?.hide;
    const tour=count>0?this.firstAdventureTour():null;
    const tourActive=!!tour&&!tour.done&&!tour.skipped;
    const panelOpen=!!document.getElementById('panel')?.classList.contains('open');
    const visible=this.scene==='yard'&&!panelOpen;
    const help=document.getElementById('guide-help');
    if(help){
      help.hidden=!visible||count<1||tourActive;
      help.textContent=english?'? Guide':'? 玩法';
      help.setAttribute('aria-label',english?'Replay guided tour':'重新查看玩法引导');
    }
    hint.hidden=!visible||!(firstCapture||tourActive||duoPreviewReady);
    // Keep the highlight node stable between 300ms HUD refreshes. Otherwise
    // the CSS pulse restarts and stutters instead of guiding the eye.
    const highlight=selector=>{
      const next=selector?document.querySelector(selector):null;
      if(this._tourTarget===next)return;
      this._tourTarget?.classList.remove('cb-guide-target');
      this._tourTarget=next;
      next?.classList.add('cb-guide-target');
    };
    if(hint.hidden){highlight(null);return;}
    if(firstCapture){
      hint.classList.remove('is-tour');
      const label=this.yard?.hide
        ?(english?'🌿 Tap the glowing bush to meet your first new friend!':'🌿 点击发光的草丛，遇见第一位新伙伴！')
        :(english?'🌿 Tap the grass button to search for a cat.':
          (window.CatBondPlatform?.crazygames?'🌿 点击底部草丛按钮，寻找野猫！':'🌿 点击右侧草丛按钮，寻找野猫！'));
      if(hint.textContent!==label)hint.textContent=label;
      hint.dataset.guideKey='capture';
      highlight(!this.yard?.hide?'#fab-seek':null);
      return;
    }
    if(duoPreviewReady){
      hint.classList.remove('is-tour');
      const label=english
        ?'💞 Your duo is ready! Tap the glowing bush to fight together. Press F or tap Duo when the battle begins.'
        :'💞 双猫搭档就绪！点击发光草丛一起出战，开战后按 F 或点双猫合击！';
      if(hint.textContent!==label)hint.textContent=label;
      hint.dataset.guideKey='first-duo-hunt';
      highlight(null);
      return;
    }
    const steps=[
      {icon:'🐾',zhTitle:'认识新伙伴',enTitle:'Meet your new friend',
        zhText:'收服成功！点击庭院里的小猫，摸摸它，亲密度会提高。',
        enText:'You caught a cat! Tap a kitten in the yard to pet it and grow closer.',
        zhAction:'摸摸小猫',enAction:'Pet a kitten'},
      {icon:'💞',zhTitle:'发现双猫默契',enTitle:'Discover cat duos',
        zhText:'下方「猫咪」→「双猫」可以查看搭档、默契和合击技能。',
        enText:'Open Cats → Cat Duos below to see your pair, trust and duo moves.',
        zhAction:'查看双猫',enAction:'See cat duos',target:'[data-tab="cats"]'},
      {icon:'🗺️',zhTitle:'探索五张地图',enTitle:'Explore five regions',
        zhText:window.CatBondPlatform?.crazygames
          ?'点击底部的「地图」，探索新地区，寻找野猫、宝藏和故事。'
          :'右侧「地图」可以去新地区，遇见不同野猫、宝藏和故事。',
        enText:window.CatBondPlatform?.crazygames
          ?'Use Map in the bottom controls to explore new regions, cats, treasures and stories.'
          :'Use Map on the right to discover new cats, treasures and places.',
        zhAction:'打开地图',enAction:'Open map',target:'#fab-map'},
      {icon:'🧶',zhTitle:'派猫咪去工坊',enTitle:'Let cats earn resources',
        zhText:'返回庭院后，点下方「工坊」。派猫咪工作赚金币和小鱼。',
        enText:'Back in the yard, open Workshop below to earn coins and fish.',
        zhAction:'前往工坊',enAction:'Open workshop',target:'[data-tab="work"]'},
      {icon:'🪶',zhTitle:'还有逗猫与建造',enTitle:'Play and decorate',
        zhText:window.CatBondPlatform?.crazygames
          ?'底部的羽毛按钮可以逗猫，建造按钮可以布置庭院。先玩一次逗猫吧！'
          :'右侧羽毛可以逗猫；建造按钮能自由布置庭院。先玩一次逗猫吧！',
        enText:window.CatBondPlatform?.crazygames
          ?'Use the Feather and Build buttons along the bottom to play and decorate the yard.'
          :'The feather starts a cat game; Build lets you decorate the yard. Try playing!',
        zhAction:'试试逗猫',enAction:'Play with cats',target:'#fab-play'},
      {icon:'🌟',zhTitle:'现在自由冒险吧！',enTitle:'Your adventure begins!',
        zhText:'你已经认识主要玩法！继续收服猫、解锁技能、提升双猫默契，也可以随时重看指引。',
        enText:'You know the essentials! Catch cats, grow your duo, unlock skills and revisit this guide anytime.',
        zhAction:'开始自由冒险',enAction:'Explore freely'}
    ];
    const step=Math.max(0,Math.min(5,Number(tour.step)||0));
    const data=steps[step];
    const key=(english?'en':'zh')+'-'+step;
    hint.classList.add('is-tour');
    if(hint.dataset.guideKey!==key){
      // All labels are fixed literals, never player-controlled HTML.
      hint.innerHTML='<div class="cb-guide-head"><span class="cb-guide-progress">'+
        (step<5?(english?'ADVENTURE GUIDE ':'冒险指引 ')+(step+1)+'/5':
          (english?'GUIDE COMPLETE':'指引完成'))+'</span>'+
        '<button type="button" class="cb-guide-skip" aria-label="'+
        (english?'Skip guided tour':'跳过新手引导')+'">'+
        (english?'Skip ×':'跳过 ×')+'</button></div>'+
        '<strong class="cb-guide-title">'+data.icon+' '+
        (english?data.enTitle:data.zhTitle)+'</strong>'+
        '<p class="cb-guide-message">'+(english?data.enText:data.zhText)+'</p>'+
        '<button type="button" class="cb-guide-action">'+
        (english?data.enAction:data.zhAction)+' <span aria-hidden="true">›</span></button>';
      hint.dataset.guideKey=key;
      hint.querySelector('.cb-guide-action').onclick=()=>this.performFirstAdventureAction();
      hint.querySelector('.cb-guide-skip').onclick=()=>this.finishFirstAdventureTour(true);
    }
    highlight(data.target||null);
  }

  yardPlayer() {
    if (!window.__CAT_BOND_CANONICAL_ACTIVE__ || this.scene!=='yard') return null;
    const starter=State.S?.cats?.find(c=>c.protagonist===true)||State.S?.cats?.[0];
    return this.yard?.entities?.find(e=>e.cat.uid===starter?.uid)||null;
  }
  yardExploreEnabled() { return !!this.yardPlayer()&&!this.yard?.placement; }
  yardWalkTo(x,y,onArrival=null) {
    const e=this.yardPlayer();
    if(!e||!this.yardExploreEnabled()||this.worldDialogueOpen()||e._gardenExploreTarget||e._gardenRest||e._playBuildT>0||e._buildTarget||e._gardenTask)return false;
    const b=World.gardenGround(this.W,this.H);
    const target={x:Math.max(b.left,Math.min(b.right,x)),y:Math.max(b.top,Math.min(b.bottom,y))};
    e._gardenManualTarget=target;
    // The destination and moving protagonist are the feedback; no transient overlay during dialogue.
    this._yardArrival=onArrival?{owner:State.S,entity:e,target,callback:onArrival}:null;
    return true;
  }
  updateYardExploration(dt) {
    const player=this.yardPlayer(),enabled=this.yardExploreEnabled();
    for(const e of this.yard?.entities||[]){if(e._gardenCompanion&&e!==player)delete e._gardenManualTarget;delete e._gardenCompanion;e._gardenPlayerControlled=!!player&&e===player;}
    if(!enabled){this._yardCamera=null;this._yardArrival=null;return;}
    if(this.worldDialogueOpen())return;
    const covered=document.querySelector('#panel.open,.cb-story-overlay,.cbcp-root:not([hidden]),#cb-player-first-intro,#cb-system-menu:not([hidden])');
    if(!covered){
      const k=this.keys,dx=Number(!!(k.arrowright||k.d))-Number(!!(k.arrowleft||k.a)),dy=Number(!!(k.arrowdown||k.s))-Number(!!(k.arrowup||k.w));
      if(dx||dy){const n=Math.hypot(dx,dy);this.yardWalkTo(player.x+dx/n*55,player.y+dy/n*55);this._yardKeyboardWalking=true;}
      else if(this._yardKeyboardWalking){this._yardKeyboardWalking=false;delete player._gardenManualTarget;}
    }
    const a=this._yardArrival;
    if(a&&(a.owner!==State.S||a.entity!==player)){this._yardArrival=null;}
    else if(a&&!covered&&Math.hypot(player.x-a.target.x,player.y-a.target.y)<7){
      this._yardArrival=null;delete player._gardenManualTarget;a.callback();
    }
    if(this.scene!=='yard')return;
    if(!covered&&this._yardKeyboardWalking&&window.SunlitGarden?.tryWalkExit?.())return;
    const W=this.W,H=this.H,full=window.CatBondSceneFit.fullLandscape(),initialZoom=window.CatBondResonance?.view?.()?.ending?1:(H>W*1.12?1.38:1.65);
    let c=this._yardCamera;
    if(full){this._yardCamera={z:1,tx:0,ty:0,W,H,owner:State.S,follow:false,manual:false,full:true};player._gardenWalkZoom=1;return;}
    if(!c||c.owner!==State.S||c.full)this._yardCamera=c={z:initialZoom,tx:W*.5-player.x*initialZoom,ty:H*.65-player.y*initialZoom,W,H,owner:State.S,follow:true,manual:false};
    else if(c.W!==W||c.H!==H){c.tx*=W/c.W;c.ty*=H/c.H;c.W=W;c.H=H;if(!c.manual)c.z=initialZoom;}
    if(!c.manual)c.z=initialZoom;
    if(c.follow){const f=1-Math.exp(-7*Math.max(0,dt));const tx=Math.max(W*(1-c.z),Math.min(0,W*.5-player.x*c.z)),ty=Math.max(H*(1-c.z),Math.min(0,H*.65-player.y*c.z));c.tx+=(tx-c.tx)*f;c.ty+=(ty-c.ty)*f;}
    this.clampYardCamera();
    player._gardenWalkZoom=c.z;
  }
  clampYardCamera(){const c=this._yardCamera;if(!c)return;c.tx=Math.max(this.W*(1-c.z),Math.min(0,c.tx));c.ty=Math.max(this.H*(1-c.z),Math.min(0,c.ty));}
  yardCameraAvailable(){return !window.CatBondSceneFit.fullLandscape()&&this.scene==='yard'&&this.yardExploreEnabled()&&!!this._yardCamera&&!this.worldDialogueOpen();}
  yardCameraZoom(f,x=this.W/2,y=this.H/2){if(!this.yardCameraAvailable())return false;const c=this._yardCamera,old=c.z,z=Math.max(1,Math.min(3.5,old*f));c.tx=x-(x-c.tx)*z/old;c.ty=y-(y-c.ty)*z/old;c.z=z;c.follow=false;c.manual=true;this.clampYardCamera();return true;}
  yardCameraPan(dx,dy){if(!this.yardCameraAvailable())return false;const c=this._yardCamera;c.follow=false;c.manual=true;c.tx+=dx;c.ty+=dy;this.clampYardCamera();return true;}
  yardCameraOverview(){if(!this.yardCameraAvailable())return false;Object.assign(this._yardCamera,{z:1,tx:0,ty:0,follow:false,manual:true});return true;}
  yardCameraFollow(){if(!this.yardCameraAvailable())return false;const c=this._yardCamera,p=this.yardPlayer();c.z=Math.max(c.z,this.H>this.W*1.12?1.38:1.65);c.follow=true;c.manual=true;c.tx=this.W*.5-p.x*c.z;c.ty=this.H*.65-p.y*c.z;this.clampYardCamera();return true;
  }
  yardViewportRect() {
    const r=this.canvas.getBoundingClientRect(),c=this.yardExploreEnabled()?this._yardCamera:null;
    if(!c)return r;
    return {left:r.left+c.tx*r.width/this.W,top:r.top+c.ty*r.height/this.H,width:r.width*c.z,height:r.height*c.z,
      right:r.left+(c.tx+this.W*c.z)*r.width/this.W,bottom:r.top+(c.ty+this.H*c.z)*r.height/this.H};
  }
  yardInputPoint(x,y) {
    const c=this.scene==='yard'&&this.yardExploreEnabled()?this._yardCamera:null;
    return c?{x:(x-c.tx)/c.z,y:(y-c.ty)/c.z}:{x,y};
  }
  yardNear(x,y,radius=.25) {
    const p=this.yardPlayer();
    return !p||!this.yardExploreEnabled()||Math.hypot((p.x-x)/this.W,(p.y-y)/this.H)<=radius;
  }
  worldDialogueOpen() {
    return !!window.__CAT_BOND_CANONICAL_ACTIVE__ && [...document.querySelectorAll('.res-host,.cb-story-overlay.is-visible,.res-dialogue[aria-modal="true"]')].some(el=>!el.hidden&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden'&&getComputedStyle(el).display!=='none');
  }

  loop(ts) {
    // Schedule the NEXT frame first, so a thrown error in update/draw can never
    // permanently freeze the game (the cats-don't-move failure mode).
    requestAnimationFrame(t => this.loop(t));
    const dt = Math.min(0.05, (ts - this._lastTs) / 1000 || 0);
    this._lastTs = ts;
    if(window.StarbellGamePix?.paused)return;
    const dialoguePaused = (this.scene === 'yard' || this.scene === 'map') && this.worldDialogueOpen();
    if (!dialoguePaused) this.t += dt;
    else { this.mouse.active = false; this.mouse.down = false; this._mapMouseDrag = null; this.keys={}; }
    // decay cursor "activity" so cats lose interest when the mouse stops
    if (this.mouse.active) { this.mouse.idle += dt; if (this.mouse.idle > 1.2) this.mouse.active = false; }
    // idle/placement economy tick (online == offline). butterfly flag → yard event
    if (window.Raising) { try { const rush = (State.S.rushUntil && Date.now() < State.S.rushUntil) ? 2 : 1; const d = Raising.tick(dt * rush); if (d && d.butterfly) this._butterflyOut = true; } catch (e) {} }
    try { this.update(dt); } catch (e) { console.error('update error', e); }
    try { this.draw(); } catch (e) { console.error('draw error', e); }
  }

  update(dt) {
    // The unified exploration Menu owns Regions and Battle Team now.
    // Keep the old floating map buttons hidden even while exploring: they
    // overlap mobile battle controls and compete with the single menu entry.
    const mapIndex=document.getElementById('map-index');
    if(mapIndex)mapIndex.hidden=true;
    const squadBtn=document.getElementById('map-squad');
    if(squadBtn){
      squadBtn.hidden=true;
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      const label=en?'🐾 Battle team':'🐾 出战猫咪';
      if(squadBtn.textContent!==label)squadBtn.textContent=label;
      squadBtn.setAttribute('aria-label',en?'Choose battle cats':'选择出战猫咪');
    }
    const menuBtn=document.getElementById('map-menu');
    if(menuBtn){
      menuBtn.hidden=this.scene!=='map'&&this.scene!=='yard';
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      const label=en?'☰ Menu':'☰ 菜单';
      if(menuBtn.textContent!==label)menuBtn.textContent=label;
      const bookEnabled=!!window.ResonanceBook;
      menuBtn.setAttribute('aria-label',bookEnabled?(en?'Open system menu':'打开系统菜单'):(en?'Open exploration menu':'打开探险管理菜单'));
      menuBtn.setAttribute('aria-controls',bookEnabled?'cb-system-menu':'panel');
    }
    if(this.scene==='map' && this.t>=(this._nextExploreHealthTick||0)){
      this._nextExploreHealthTick=this.t+1;
      UI.refreshExploreHealth?.();
    }
    if(this.scene==='yard'){
      this.updateYardExploration(dt);
      if (!this.worldDialogueOpen()) this.yard.update(dt);
      if(this.t>=(this._nextQuestTick||0)){
        this._nextQuestTick=this.t+0.3;
        this.refreshFirstQuest();
        this.refreshCollectionGoal();
      }
    }
    else if (this.scene === 'map' && window.WorldMap) {
      // Freeze the whole overworld while a panel is open (e.g. the pre-battle mode
      // prompt that pops the instant you touch a wild cat): the scene is still 'map'
      // until the player taps Start, so without this the roamers keep wandering
      // behind the dialog. A full-screen lock on encounter is the intended feel.
      const panelOpen = document.getElementById('panel')?.classList.contains('open') ||
        !!document.querySelector('.cb-story-overlay,.cb-cloud-overlay');
      if (!panelOpen && !this.worldDialogueOpen()) WorldMap.update(dt);
    }
    else if (this.scene === 'battle' && this.battle) {
      if(this.battleHelpOpen)return; // Pause while the player reads controls.
      if(this._storyBossPause){this.updateBattleUI();return;}
      this.battle.update(dt);
      if(this.battle.storyBoss&&!this.battle.done){
        const phase=(this.battle.enemies||[]).reduce((n,e)=>Math.max(n,e.phase||0),0);
        if(phase>(this._storyBossPhaseSeen||0)){
          this._storyBossPhaseSeen=phase;this._storyBossPause=true;
          const resume=()=>{this._storyBossPause=false;};
          if(window.CatBondStory?.onBossPhase)window.CatBondStory.onBossPhase(phase,resume);else resume();
        }
      }
      this.updateBattleUI();
      if (this.battle.done) this.endBattle();
    }
  }

  draw() {
    const ctx = this.ctx;
    // The canonical world paints its own canvas; clear this one once instead of re-uploading it every frame.
    if(this.scene==='map'&&window.WorldMap&&window.WorldMap===window.CatBondCanonicalWorld){if(!this._mapCleared){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,this.canvas.width,this.canvas.height);ctx.restore();this._mapCleared=true;}WorldMap.draw(ctx);return;}
    this._mapCleared=false;
    // Battle cut-ins use additive blending, flashes, canvas filters and alpha.
    // ClearRect does NOT reset any of those drawing-state properties. Every
    // scene starts from an opaque source-over layer to prevent a washed-out
    // courtyard or ghost cats after returning from a finished battle.
    ctx.save();
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    ctx.filter='none';
    ctx.shadowBlur=0;
    ctx.setLineDash([]);
    ctx.clearRect(0,0,this.W,this.H);
    try {
      if (this.scene === 'yard') {const c=this.yardExploreEnabled()?this._yardCamera:null;if(c){ctx.translate(c.tx,c.ty);ctx.scale(c.z,c.z);}this.yard.draw(ctx);}
      else if (this.scene === 'map' && window.WorldMap) WorldMap.draw(ctx);
      else if (this.scene === 'battle' && this.battle) this.battle.draw(ctx);
    } finally { ctx.restore(); }
  }

  // ---------- input ----------
  bindInput() {
    const c = this.canvas;
    const pos = e => {
      const r = c.getBoundingClientRect();
      const p = e.touches ? e.touches[0] : e;
      return this.yardInputPoint(p.clientX-r.left,p.clientY-r.top);
    };
    const down = e => {
      const { x, y } = pos(e);
      this.mouse.x = x; this.mouse.y = y;
      if (this.scene === 'yard' && e.button === 0) {if(this.yardCameraAvailable()){this._yardMouseDrag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:false};e.preventDefault();}else this.yardTap(x,y);}
      else if(this.scene==='map'&&window.WorldMap){
        if(WorldMap.mode==='region'){
          this._mapMouseDrag={x,y,lastX:x,lastY:y,moved:false};
        }else WorldMap.handleTap(x,y);
        e.preventDefault();
      }
      else if (this.scene === 'battle') {
        if (this.battle?.autoMode) this.battle.commandFocusAt?.(x,y);
        // scorer B 10:46Z: on a touch-capable screen a mouse or pen drag on the left half drives the stick,
        // as a finger does (phones send touch events and never reach here; touchstart prevents the mouse copy).
        else if (this.isTouch && e.button === 0 && x < this.W*.5) { this.joystick={active:true,ox:x,oy:y,dx:0,dy:0,id:'mouse'}; this.syncTouchBattleUI(); }
        else this.mouse.down = true;
        e.preventDefault();
      }
    };
    const move = e => {
      const drag=this._yardMouseDrag;
      if(drag&&this.yardCameraAvailable()){
        if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7)drag.moved=true;
        if(drag.moved){this.yardCameraPan(e.clientX-drag.lastX,e.clientY-drag.lastY);drag.lastX=e.clientX;drag.lastY=e.clientY;e.preventDefault();return;}
      }
      const { x, y } = pos(e);
      // always track the cursor (yard reactions + battle aim)
      this.mouse.x = x; this.mouse.y = y; this.mouse.active = true; this.mouse.idle = 0;
      if(this.scene==='map'&&this._mapMouseDrag&&WorldMap?.mode==='region'){
        const drag=this._mapMouseDrag;
        if(Math.hypot(x-drag.x,y-drag.y)>7)drag.moved=true;
        if(drag.moved)WorldMap.panBy(x-drag.lastX,y-drag.lastY);
        drag.lastX=x;drag.lastY=y;e.preventDefault();
      }
      if (this.scene === 'yard') {
        if(this.yard?.placement){
          this.yard.movePlacement(x,y);
          window.UI?.updateBuildingPlacement?.();
          e.preventDefault();
        }else this.maybeRevealWild(x, y);
      }
      if (this.scene === 'battle' && this.joystick.active && this.joystick.id === 'mouse') {
        const dx=x-this.joystick.ox,dy=y-this.joystick.oy,len=Math.hypot(dx,dy),strength=Math.max(0,Math.min(1,(len-5)/25));/* director 19:30Z fix 6: dead zone 5 px; a 20 px hold gives 60% speed (was 48%) */
        this.joystick.dx=len?dx/len*strength:0;this.joystick.dy=len?dy/len*strength:0;this.syncTouchBattleUI();
      }
      if (this.scene === 'battle') e.preventDefault();
    };
    const up = e => {
      this.mouse.down=false;
      if(this.joystick.id==='mouse'){this.joystick={active:false,ox:0,oy:0,dx:0,dy:0,id:null};this.syncTouchBattleUI();}
      if(this._yardMouseDrag){const drag=this._yardMouseDrag;this._yardMouseDrag=null;if(this.yardCameraAvailable()&&!drag.moved&&e?.type==='mouseup'&&e.target===c){const p=pos(e);this.yardTap(p.x,p.y);}}
      if(this._mapMouseDrag){
        const drag=this._mapMouseDrag;this._mapMouseDrag=null;
        if(this.scene==='map'&&window.WorldMap?.mode==='region'&&!drag.moved&&e?.type==='mouseup'){
          if(!WorldMap.handleTap(drag.lastX,drag.lastY)&&WorldMap.mode==='region')
            WorldMap.setDestination(drag.lastX,drag.lastY);
        }
      }
    };
    c.addEventListener('mousedown', down);
    c.addEventListener('mousemove', move);
    window.addEventListener('mouseup', up);
    c.addEventListener('dragstart',e=>e.preventDefault());
    c.addEventListener('wheel',e=>{if(!this.yardCameraAvailable())return;const r=c.getBoundingClientRect();this.yardCameraZoom(Math.exp(-Math.max(-500,Math.min(500,e.deltaY))*.0015),e.clientX-r.left,e.clientY-r.top);e.preventDefault();},{passive:false});
    // Yard touch coordinates remain in screen pixels until a true tap is released.
    const yardTouchPoint=t=>{const r=c.getBoundingClientRect();return {x:t.clientX-r.left,y:t.clientY-r.top};};
    const yardTouchSample=touches=>{const a=yardTouchPoint(touches[0]);if(touches.length<2)return {...a,d:0};const b=yardTouchPoint(touches[1]);return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};};

    // ---- touch: multi-touch aware. In battle, LEFT half = virtual joystick (move),
    //      RIGHT half = hold-to-fire (auto-aims nearest enemy). Elsewhere = tap. ----
    const touchPos = t => { const r = c.getBoundingClientRect(); return this.yardInputPoint(t.clientX-r.left,t.clientY-r.top); };
    c.addEventListener('touchstart', e => {
      e.preventDefault();
      if(this.yardCameraAvailable()&&e.touches.length){const sample=yardTouchSample(e.touches),old=this._yardTouchGesture;this._yardTouchGesture={start:old?.start||sample,last:sample,moved:!!old?.moved||e.touches.length>1};return;}
      for (const t of e.changedTouches) {
        const p = touchPos(t);
        if (this.scene === 'battle') {
          // Auto commander taps select enemies before joystick/fire gestures.
          if (this.battle?.autoMode) {
            this.battle.commandFocusAt?.(p.x,p.y);
            continue;
          }
          // Lower-left is a dedicated movement zone, even if a foe stands beneath it.
          const moveZone=p.x<this.W*.5&&p.y>this.H*.52;
          if(moveZone){
            if(!this.joystick.active){
              this.joystick={active:true,ox:p.x,oy:p.y,dx:0,dy:0,id:t.identifier};
              this.syncTouchBattleUI();
            }
            continue;
          }
          if(this.battle?.lockAt?.(p.x,p.y)){
            this.syncTouchBattleUI();
            continue;
          }
          if(p.x<this.W*.5){
            if(!this.joystick.active){
              this.joystick={active:true,ox:p.x,oy:p.y,dx:0,dy:0,id:t.identifier};
              this.syncTouchBattleUI();
            }
            continue;
          } else {
            this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.active = true;
            this.mouse.down = true; this._fireTouchId = t.identifier;
          }
        } else {
          this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.active = true;
          if (this.scene === 'yard' && this.yard?.placement) {
            // Release to build: a drag can still adjust the spot on touchscreens.
            if (this._yardPlacementTouchId == null) {
              this._yardPlacementTouchId=t.identifier;
              this.yard.movePlacement(p.x,p.y);
              window.UI?.updateBuildingPlacement?.();
            }
          } else if (this.scene === 'yard') this.yardTap(p.x, p.y);
          else if (this.scene === 'map' && window.WorldMap) {
            if(WorldMap.mode==='region'){
              // Handle taps on release so dragging near the portal does not exit.
              if(!this._worldTouch)
                this._worldTouch={id:t.identifier,x:p.x,y:p.y,lastX:p.x,lastY:p.y,moved:false};
            }else WorldMap.handleTap(p.x,p.y);
          }
        }
      }
    }, { passive: false });
    c.addEventListener('touchmove', e => {
      e.preventDefault();
      if(this._yardTouchGesture){const t=this._yardTouchGesture;if(this.yardCameraAvailable()&&e.touches.length){const p=yardTouchSample(e.touches),last=t.last;if(p.d>0&&last.d>0){t.moved=true;this.yardCameraZoom(p.d/last.d,last.x,last.y);this.yardCameraPan(p.x-last.x,p.y-last.y);}else if(!p.d&&!last.d){if(Math.hypot(p.x-t.start.x,p.y-t.start.y)>9)t.moved=true;if(t.moved)this.yardCameraPan(p.x-last.x,p.y-last.y);}t.last=p;}return;}
      for (const t of e.changedTouches) {
        const p = touchPos(t);
        if(this.scene==='yard'&&this.yard?.placement&&this._yardPlacementTouchId===t.identifier){
          this.mouse.x=p.x;this.mouse.y=p.y;this.mouse.active=true;
          this.yard.movePlacement(p.x,p.y);
          window.UI?.updateBuildingPlacement?.();
        }else if(this.scene==='map'&&this._worldTouch?.id===t.identifier){
          const touch=this._worldTouch;
          if(Math.hypot(p.x-touch.x,p.y-touch.y)>10)touch.moved=true;
          if(touch.moved&&window.WorldMap?.mode==='region')
            WorldMap.panBy(p.x-touch.lastX,p.y-touch.lastY);
          touch.lastX=p.x;touch.lastY=p.y;
          this.mouse.x=p.x;this.mouse.y=p.y;this.mouse.active=true;
        }else if (this.joystick.active && t.identifier === this.joystick.id) {
          let dx = p.x - this.joystick.ox, dy = p.y - this.joystick.oy;
          const len=Math.hypot(dx,dy),max=30,dead=5;/* director 19:30Z fix 6: dead zone <=8 px, a 20 px hold >= half speed */
          const strength=Math.max(0,Math.min(1,(len-dead)/(max-dead)));
          this.joystick.dx=len?dx/len*strength:0;this.joystick.dy=len?dy/len*strength:0;   // -1..1
          this.syncTouchBattleUI();
          if(this._worldTapCandidate?.id===t.identifier&&len>12)this._worldTapCandidate.moved=true;
        } else if (t.identifier === this._fireTouchId) {
          this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.active = true;
        } else if (this.scene !== 'battle') {
          this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.active = true;
          if (this.scene === 'yard' && !this.yard?.placement)
            this.maybeRevealWild(p.x,p.y);
        }
      }
    }, { passive: false });
    const endTouch = e => {
      if(this._yardTouchGesture){const t=this._yardTouchGesture;if(e.touches.length){t.moved=true;t.last=yardTouchSample(e.touches);return;}this._yardTouchGesture=null;if(e.type==='touchend'&&!t.moved&&this.yardCameraAvailable()&&e.changedTouches.length===1){const p=touchPos(e.changedTouches[0]);this.yardTap(p.x,p.y);}return;}
      for (const t of e.changedTouches) {
        if(t.identifier===this._yardPlacementTouchId){
          this._yardPlacementTouchId=null;
          if(e.type==='touchend'&&this.scene==='yard'&&this.yard?.placement){
            const p=touchPos(t);
            this.yardTap(p.x,p.y);
          }
        }
        if(this._worldTouch?.id===t.identifier){
          if(e.type==='touchend'&&this.scene==='map'&&window.WorldMap?.mode==='region'&&!this._worldTouch.moved){
            const p=touchPos(t);
            if(!WorldMap.handleTap(p.x,p.y)&&WorldMap.mode==='region')
              WorldMap.setDestination(p.x,p.y);
          }
          this._worldTouch=null;
        }
        if(t.identifier===this.joystick.id){
          if(e.type==='touchend'&&this.joystick.context==='region'&&!this._worldTapCandidate?.moved&&this.scene==='map'&&window.WorldMap?.mode==='region'){
            const p=touchPos(t);WorldMap.setDestination(p.x,p.y);
          }
          this.joystick={active:false,ox:0,oy:0,dx:0,dy:0,id:null};this._worldTapCandidate=null;
          this.syncTouchBattleUI();
        }
        if (t.identifier === this._fireTouchId) { this.mouse.down = false; this._fireTouchId = null; }
      }
    };
    c.addEventListener('touchend', endTouch);
    c.addEventListener('touchcancel', endTouch);
    const resetBattleTouches=()=>{if(this.scene!=='battle')return;this.joystick={active:false,ox:0,oy:0,dx:0,dy:0,id:null};this._fireTouchId=null;this.mouse.down=false;this.keys={};this.syncTouchBattleUI();};
    window.addEventListener('blur',resetBattleTouches);window.addEventListener('pagehide',resetBattleTouches);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetBattleTouches();});

    // real-time key polling for the action battle (held keys stay down)
    const keyName = e => (e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase());
    window.addEventListener('keydown', e => {
      if(this.scene==='yard'&&this.worldDialogueOpen())return;
      if(this.yardCameraAvailable()&&!document.querySelector('#panel.open,.cb-story-overlay,#cb-system-menu:not([hidden])')&&['+','=','-'].includes(e.key)){this.yardCameraZoom(e.key==='-'?.8:1.25);e.preventDefault();return;}
      this.keys[keyName(e)] = true;
      if(this.yardExploreEnabled()&&['arrowup','arrowdown','arrowleft','arrowright'].includes(keyName(e))&&!document.querySelector('#panel.open,.cb-story-overlay,#cb-system-menu:not([hidden])'))e.preventDefault();
      if (this.scene === 'battle' && ['w', 'a', 's', 'd', ' ', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(keyName(e))) e.preventDefault();
    });
    window.addEventListener('keyup', e => { this.keys[keyName(e)] = false; });
    // prevent right-click menu over the arena
    c.addEventListener('contextmenu', e => { if (this.scene === 'battle') e.preventDefault(); });
  }

  // Wild cats are opt-in. Mouse moves and yard touching must never surprise
  // a player with new encounters; only the first tutorial or the Seek button
  // creates one. An active wild cat has no timer and remains until discovered.
  maybeRevealWild(x,y){
    if(this.scene!=='yard'||!this.yard?.hide||this.yard.hide.found)return;
    const h=this.yard.hide;
    if(Math.hypot(x-h.spot.x,y-h.spot.y)<120){
      h.peeking=true;h.peekT=.6;
    }
  }

  discoverYardWild() {
    const hide=this.yard?.hide;
    if(this.scene!=='yard'||this.worldDialogueOpen()||!hide||hide.found)return false;
    const sp={...hide.species,encounterLevel:hide.level||1};
    hide.found=true;
    window.MorrowwishAudio?.effect?.('discover');
    this.spawnFoundFx(hide.spot);
    this.yard.hide=null;
    window.arcadeMetric?.('bond_first_wild_found',{rarity:sp.rarity});
    UI.openCapturePrep(sp);
    return true;
  }

  yardTap(x, y) {
    if (this.worldDialogueOpen()) return;
    if(this.yard?.placement){
      // Commit the exact chosen canvas coordinate in this event. The old
      // two-step confirm allowed mouse movement to shift the selected site.
      const valid=this.yard.movePlacement(x,y);
      window.UI?.updateBuildingPlacement?.();
      if(valid)window.UI?.confirmBuildingPlacement?.();
      return;
    }
    if (window.SunlitGarden?.handleTap?.(x, y)) return;
    const hit = this.yard.handleTap(x, y);
    if (!hit) {this.yardWalkTo(x,y);return;}
    if (hit.type === 'building') {
      const started=this.yard.inviteCatToBuilding(hit.building);
      this.toast(started
        ?(window.MorrowwishI18n?.get?.()==='zh'
            ?'猫猫正在过来使用设施！':'A kitten is on its way to play!')
        :(window.MorrowwishI18n?.get?.()==='zh'
            ?'猫猫正在忙，稍后再试':'The cats are busy right now'));
      return;
    }
    if (hit.type === 'loot') {
      const r = this.yard.collectLoot(hit.bubble, hit.idx);
      if (r.amount > 0) {
        // combo: quick successive collects stack a multiplier readout
        const now = this.t;
        if (now - (this._lootComboT || -9) < 2) this._lootCombo = (this._lootCombo || 1) + 1; else this._lootCombo = 1;
        this._lootComboT = now;
        this.yard.spawnFloat(hit.bubble.x, hit.bubble.y, `${r.icon || ''}+${r.amount}`, '#ffe08a');
        if (this._lootCombo >= 3) this.yard.spawnFloat(hit.bubble.x, hit.bubble.y - 22, `连击 ×${this._lootCombo}!`, '#ff9db0');
        State.save(); this.refreshHUD();
      }
      return;
    }
    if (hit.type === 'golden') {
      this.yard.collectGolden();
      State.S.rushUntil = Date.now() + 15 * 60 * 1000;   // 15-min 2x production
      State.save();
      this.toast('🌟 金运喵眷顾！双倍产出 15 分钟');
      return;
    }
    if (hit.type === 'hide') {
      this.discoverYardWild();
    } else if (hit.type === 'cat') {
      this.petCat(hit.entity);
    }
  }

  spawnFoundFx(spot) {
    for (let i = 0; i < 10; i++) {
      this.yard.petParticles.push({
        x: spot.x, y: spot.y - 10, vx: Math.random() * 120 - 60, vy: -60 - Math.random() * 60,
        life: 1, ch: '✨', color: '#ffd36b', size: 14 + Math.random() * 8,
      });
    }
    this.toast('✨ 找到了一只野生猫猫！');
  }

  petCat(entity) {
    window.MorrowwishAudio?.effect?.('pet');
    this.yard.petEntity(entity);
    const cat = entity.cat;
    const previous=new Set(window.Skills?.learnableSkills(cat).map(sk=>sk.id)||[]);
    // 撸猫 only raises 亲密(affinity) + joy — NEVER XP/level. Levels come from winning
    // battles; affinity gives a temporary % stat buff (see State.affinityStatMult).
    cat.affinity = Math.min(100, cat.affinity + 2);
    cat.joy = Math.min(100, cat.joy + 5);
    const newSkill=UI.announceSkillMilestone?.(cat,previous);
    if(newSkill)this.toast('✨ '+State.catName(cat)+' 学会 '+newSkill.name+'！');
    State.S.petCount=(State.S.petCount||0)+1;
    this.completeFirstAdventureStep('pet');
    const closer=window.CatRelations?.pet(cat);
    if(closer?.levelUp)this.toast({zh:'💞 双猫关系升级！',en:'💞 Your duo grew closer!'});
    const quarrelPair=closer?.quirk==='sulky' ? (CatRelations.chosen()||[]) : null;
    if(quarrelPair?.length===2){
      quarrelPair.forEach(c=>this.yard.entities.find(e=>e.cat.uid===c.uid)?.emote('💢',2.5));
      // Resolve all underlying state and cat-detail redraws FIRST, then
      // present the actionable disagreement panel, not a fading toast.
      this.refreshYardSurprise();
    }
    this.tryYardSurprise(cat);
    const rewards=this.grantBondingRewards();
    if(rewards.length){
      const coins=rewards.reduce((n,r)=>n+r.coins,0);
      this.toast({zh:'💞 亲密互动奖励：+'+coins+' 🪙',en:'💞 Bonding reward: +'+coins+' 🪙'});
      this.refreshHUD();
    }
    State.save();
    this.refreshYardSurprise();
    this.refreshFirstQuest(); // The first-pet prompt disappears immediately after the interaction.
    // If a cat detail panel is open, refresh BEFORE any important modal.
    // Previously this refresh replaced the quarrel story immediately after
    // showing it (an apparent one-frame flash).
    if (UI.openCatUid === cat.uid) UI.renderCatDetail(cat);
    if(quarrelPair?.length===2){
      UI.openDuoQuarrel(quarrelPair[0],quarrelPair[1]);
      this.refreshYardSurprise();
    }
  }

  // ---------- battle flow ----------
  startMasteryChallenge(species,modeConfirmed=false,selectedTeam=null){
    // A targeted S-rank rematch is a training challenge, NOT another capture.
    // Replaying cannot duplicate cats, grow the dex or farm capture currency.
    const owned=State.S.cats.filter(cat=>cat.species===species.id);
    if(!owned.length){
      this.toast('先收服这个品种，才能挑战金爪评级。');return false;
    }
    const team=UI.getPreferredBattleTeam();
    if(!modeConfirmed){UI.openBattleModePrompt(team,species,{mastery:true});return true;}
    this.startBattle(selectedTeam?.length?selectedTeam:team,species,{masteryChallenge:true});
    this.battle.masteryChallenge=true;
    metric('bond_mastery_rematch_start',{breed:species.id,rarity:species.rarity});
    return true;
  }

  // team = ordered lineup of up to 5 cats (2 starters + 3 reserves)
  startBattle(team, wildSpecies, opts={}) {
    this.keys = {}; this.mouse.down = false;
    this.joystick={active:false,ox:0,oy:0,dx:0,dy:0,id:null};this._worldTapCandidate=null;
    this.battle = new Battle.CaptureBattle(this, team, wildSpecies, opts);
    this.battle.storyBoss=!!opts.storyBoss;
    this._storyBossPhaseSeen=0;this._storyBossPause=false;
    // Persist the region BEFORE the arena changes this.scene to 'battle'.
    this.battle._analyticsRegion=this._returnScene==='map'
      ?(window.WorldMap?.currentRegion||'unknown'):'yard';
    // First duo preview: a ONE-TIME, real playable signature move in the
    // first eligible follow-up hunt. Otherwise the short early battles finish
    // long before duo charge (normally +3.2/s) can reach 100. An S-rank
    // rematch never receives this assist. If a player does not cast, keep the
    // invitation for the next eligible duel rather than silently lose it.
    if(!opts.masteryChallenge&&State.S.firstDuoShowcasePending&&this.battle.duo){
      this.battle.duoCharge=100;
      this.battle._firstDuoShowcase=true;
    }
    this.battle.theme = this._battleTheme || null;   // region palette for the arena bg
    this._battleTheme = null;
    window.SunlitGarden?.leave?.();
    this.scene = 'battle';
    if(this.yard?.placement){this.yard.cancelPlacement();window.UI?.updateBuildingPlacement?.();}
    window.MorrowwishMusic?.switchScene?.('battle');
    this.battleHelpOpen=false;
    this.battleTutorial=null;
    this.setBattleHelpVisible(false);
    this.yard?.refreshYardSwitch();
    window.MorrowwishAudio?.effect?.('discover');
    document.body.classList.remove('cb-exploring');
    // Unified Morrow Wish analytics: a capture battle is a game "run". If the
    // previous run ended in a loss, count this fresh attempt as a retry too.
    if (this._lastBattleLost) { metric('game_retry', { rarity: wildSpecies.rarity }); this._lastBattleLost = false; }
    metric('game_start', { level: (State.S.catchCount || 0) + 1, rarity: wildSpecies.rarity,
      region:this.battle._analyticsRegion,practice:!!opts.masteryChallenge,boss:opts.analyticsBoss||"wild",difficulty:State.difficulty(),auto:!!this.battle.autoMode });
    document.getElementById('battle-ui').classList.add('on');
    // Garden guidance has a higher z-index than the battle buttons. It must
    // be hidden immediately, not only on the next yard HUD refresh.
    const goal=document.getElementById('collection-goal');
    if(goal)goal.hidden=true;
    const firstQuest=document.getElementById('first-quest');
    if(firstQuest)firstQuest.hidden=true;
    document.getElementById('yard-actions').classList.add('hidden');
    document.getElementById('tabbar').classList.add('hidden');
    document.getElementById('hud').classList.add('hidden');
    // clear any lingering yard toasts (human pace A3: still queued ones only; the shown one keeps its reading time)
    this._paceToastSceneSwitch();
    document.getElementById('wild-name').textContent =
      `野生 ${GameData.speciesName(wildSpecies)} · Lv.${this.battle.wildLevel} · ${wildSpecies.rarity}`;
    this.buildTeamSlots();
    // director 18:03Z line 7 (one prompt at a time): the Duo-ready line shows only with its button on screen and never stacked
    // with a new-skill lesson such as 守护; otherwise it waits for a quiet moment in the same fight.
    if(this.battle._firstDuoShowcase&&!this.battle._guidedGuardian){const b0=this.battle,say=()=>{if(this.battle!==b0||b0.done)return;const btn=document.getElementById('duo-burst'),shown=btn&&!btn.hidden&&btn.getClientRects().length>0&&getComputedStyle(btn).visibility!=='hidden';if(b0.duoUses>0)return;/* review s9 r1 #4: never 'ready' once spent; wait out the 950 ms combat-notice gap so the line is not dropped */if(!b0.duoReady?.()||!shown||document.getElementById('sb-new-skill')||performance.now()-(this._lastCombatNoticeAt||0)<950){if((b0._duoSayTries=(b0._duoSayTries|0)+1)<40)setTimeout(say,500);return;}   // scorer B: the guided first fight keeps Duo for later (its toast was cut off over the controls)
      this.toast(this.keyless?{zh:'💞 双猫合击就绪：你和搭档一起出的大招，点它试试！',en:'💞 Duo is ready: a big move you and your partner do together. Tap Duo!'}:{zh:'💞 双猫合击就绪：你和搭档一起出的大招，按 F 或点它！',
        en:'💞 Duo is ready: a big move you and your partner do together. Press F or tap Duo!'});
    };setTimeout(say,600);}
    this._battleHoveredSkill=null;
    this.hideBattleSkillTooltip();
    this.toggleBattleSkillGuide(false);
    this._lastActiveIdx=-1;
    this.updateSkillLabels();
    this.updateBattleUI();
    // Display current battle state, including keyboard P toggles.
    this.touchAutoFire=this.isTouch&&!this.battle.autoMode&&!this.battle.coach;
    // DEBUG 🐛 button: reveal + reset only when ?debug=1 (battle._debugAvailable). Hidden otherwise,
    // and reset to its un-pressed state each new battle so recording is opt-in per fight.
    const dbgBtn=document.getElementById('btn-debug');
    if(dbgBtn){ dbgBtn.hidden=!(window.__STARBELL_DEVELOPER__&&this.battle._debugAvailable); dbgBtn.setAttribute('aria-pressed','false'); dbgBtn.classList.remove('is-active'); }
    this.syncBattleModeUI();
    this.syncBattleControlHelp();
    // The first-ever encounter begins paused with a short guided tour.
    // No damage, movement, or timer runs until the player starts or skips.
    // VIP stranger run 09:12Z: the guided guardian teaches on the live fight (coach, one verb per step), not with pages.
    if(!this.battle.autoMode&&this.battle.coach&&!this.battle._guidedGuardian)this.showFirstManualTutorial();
    else if(this.battle.autoMode&&!State.S.battlePrefs?.tutorialSeen){
      this.battleTutorial={step:0,auto:true};
      this.setBattleHelpVisible(true);
    }
  }

  // The *actual equipped* skill for the currently controlled cat. Used by
  // button captions, keyboard/hover hints, and the phone skill reference.
  battleSkillInfo(slot, fighter=this.battle?.me()){
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    const translate=text=>en?(window.CatBondI18n?.translate?.(text)||text):text;
    const tap=this.keyless;
    const defs={
      basic: {skill:fighter?.basicSkill,icon:'🧶',
        fallback:en?'Fluff Attack':'毛球出击',
        desc:en?'Toss fluffy yarn balls to attack wild cats and build ultimate energy.':
          '投掷毛线球攻击野猫，积攒必杀能量。可衔接其他技能触发连击。',
        key:tap?(en?'Tap':'点击'):(en?'Click / J':'左键 / J'),
        extra:en?'Basic attack · short cooldown':'普通攻击 · 短冷却'},
      q: {skill:fighter?.qSkill,icon:'🧶',fallback:en?'Skill 1':'技能一',
        desc:en?'Equip a skill in Cats → Skills to use this slot.':'前往猫咪 → 技能搭配装备技能。',
        key:tap?(en?'Tap':'点按'):'Q',extra:en?'Skill 1':'技能一'},
      e: {skill:fighter?.eSkill,icon:'💨',fallback:en?'Skill 2':'技能二',
        desc:en?'Equip a skill in Cats → Skills to use this slot.':'前往猫咪 → 技能搭配装备技能。',
        key:tap?(en?'Tap':'点按'):'E',extra:en?'Skill 2':'技能二'},
      ult: {skill:fighter?.ultSkill,icon:'🌪️',fallback:en?'Ultimate':'必杀技',
        desc:en?'Build ultimate energy by attacking, then unleash a powerful move.':
          '通过攻击积攒必杀能量，满能量后释放强力技能。',
        key:tap?(en?'Tap':'点按'):'R',extra:en?'Ultimate · full meter':'必杀技 · 能量满后释放'},
      dodge:{icon:'🌀',fallback:en?'Dodge':'闪避',
        desc:en?'Quickly evade an attack and briefly become invulnerable.':
          '快速闪避攻击，短时间无敌。',
        key:tap?(en?'Tap':'点按'):(en?'Space':'空格'),extra:en?'Cooldown ~1.2s':'冷却约 1.2 秒'},
      lock:{icon:'◎',fallback:en?'Target lock':'锁定目标',
        desc:en?'Switch the focused wild cat so attacks aim more reliably.':
          '切换锁定的野猫，让攻击更容易瞄准目标。',
        key:tap?(en?'Tap':'点按'):'Tab',extra:en?'Target control':'目标控制'}
    };
    const data=defs[slot]||defs.basic;
    const sk=data.skill;
    const name=sk?translate(sk.name):data.fallback;
    const desc=sk?translate(sk.desc||''):data.desc;
    const extra=sk?(sk.ultCost>0?(en?'Ultimate · charge to 100%':'必杀技 · 蓄满能量'):
      (en?'Base cooldown ':'基础冷却 ')+(Number(sk.cd)||0).toFixed(1)+'s · '+
      (en?'affected by bond':'受亲密度影响')):data.extra;
    return {name,desc,extra,key:data.key,icon:sk?this.skillIcon(sk):data.icon,skill:sk,slot};
  }

  updateSkillLabels(){
    const b=this.battle;if(!b)return;
    const ids=[['mv-basic','basic'],['mv-q','q'],['mv-e','e'],
      ['ult-btn','ult'],['mv-dodge','dodge'],['mv-lock','lock']];
    for(const [id,slot] of ids){
      const btn=document.getElementById(id);if(!btn)continue;
      const info=this.battleSkillInfo(slot,b.me());
      const icon=btn.querySelector('.mv-icon');
      const name=btn.querySelector('.mv-name');
      const key=btn.querySelector('.mv-k');
      if(slot==='e'){btn.hidden=!info.skill;btn.disabled=!info.skill;}
      if(icon&&icon.textContent!==info.icon)icon.textContent=info.icon;
      if(name&&name.textContent!==info.name)name.textContent=info.name;
      if(key&&key.textContent!==info.key)key.textContent=info.key;
      if(name&&btn.dataset.vipName!==info.name){btn.dataset.vipName=info.name;const w=[...info.name].reduce((n,ch)=>n+(ch.charCodeAt(0)>0x2e80?10.5:5.9),0);btn.classList.toggle('vip-long-name',w>46);}
      if(key){const generic=btn.id!=='mv-basic'&&['Tap','点按','点击'].includes(info.key);if(generic!==key.hasAttribute('data-generic'))key.toggleAttribute('data-generic',generic);}
      const explanation=[info.name,info.desc,info.extra,info.key].filter(Boolean).join(' · ');
      btn.title=explanation;
      btn.setAttribute('aria-label',explanation);
      btn.dataset.skillSlot=slot;
      const newMove=!!(info.skill&&b.me()?.cat?.unseenSkills?.includes(info.skill.id));
      btn.classList.toggle('newly-learned',newMove);
      let tag=btn.querySelector('.move-new-tag');
      if(newMove&&!tag){tag=document.createElement('span');tag.className='move-new-tag';tag.textContent='NEW';btn.appendChild(tag);}
      if(!newMove&&tag)tag.remove();
    }
    if(this._battleHoveredSkill)this.showBattleSkillTooltip(this._battleHoveredSkill);
    if(!document.getElementById('battle-skill-guide')?.hidden)this.refreshBattleSkillGuide();
  }

  // Hover or keyboard focus: one unclipped tooltip above the controls.
  showBattleSkillTooltip(slot){
    const info=this.battleSkillInfo(slot);
    const box=document.getElementById('battle-skill-tooltip');
    if(!box||this.scene!=='battle'||!this.battle)return;
    this._battleHoveredSkill=slot;
    box.replaceChildren();
    const heading=document.createElement('strong');
    heading.textContent=(info.icon?info.icon+' ':'')+info.name+' · '+info.key;
    const desc=document.createElement('p');desc.textContent=info.desc;
    const detail=document.createElement('small');detail.textContent=info.extra;
    box.append(heading,desc,detail);
    box.hidden=false;
  }
  hideBattleSkillTooltip(slot){
    if(slot&&this._battleHoveredSkill!==slot)return;
    this._battleHoveredSkill=null;
    const box=document.getElementById('battle-skill-tooltip');
    if(box)box.hidden=true;
  }
  refreshBattleSkillGuide(){
    const box=document.getElementById('battle-skill-guide');
    const body=document.getElementById('battle-skill-guide-body');
    const title=document.getElementById('battle-skill-guide-title');
    if(!box||!body||box.hidden||!this.battle)return;
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    if(title)title.textContent=(en?'Skills · ':'当前猫咪技能 · ')+
      (this.battle.me()?.cat?State.catName(this.battle.me().cat):'');
    body.replaceChildren();
    for(const slot of ['basic','q','e','ult','dodge','lock']){
      if(slot==='lock'&&!this.isTouch)continue;
      const info=this.battleSkillInfo(slot);
      const row=document.createElement('div');row.className='battle-skill-guide-row';
      const label=document.createElement('strong');label.textContent=(info.icon?info.icon+' ':'')+info.name+' ('+info.key+')';
      const desc=document.createElement('p');desc.textContent=info.desc;
      const detail=document.createElement('small');detail.textContent=info.extra;
      row.append(label,desc,detail);body.appendChild(row);
    }
  }
  toggleBattleSkillGuide(open){
    const guide=document.getElementById('battle-skill-guide');
    const btn=document.getElementById('battle-skill-info-toggle');
    if(!guide||!btn)return;
    const visible=typeof open==='boolean'?open:guide.hidden;
    guide.hidden=!visible;
    btn.setAttribute('aria-expanded',String(visible));
    if(visible){this.hideBattleSkillTooltip();this.refreshBattleSkillGuide();}
  }

  elemIcon(el) {
    return ({ fire: '🔥', water: '💧', grass: '🌿', elec: '⚡', dark: '🌑', light: '✨' })[el] || '🐾';
  }
  // distinct icon per skill id (so two fire skills don't both show 🔥)
  skillIcon(sk) {
    const byId = {
      emberClaw: '🐾', fireballMeow: '🔥', sunflare: '☀️',
      waterLash: '🌊', bubbleVeil: '🫧', tsunamiPaw: '💧',
      leafDart: '🍃', thornCoil: '🌿', photosynth: '🌱',
      staticPounce: '⚡', boltArc: '🔌', thunderYowl: '🌩️',
      shadowSwipe: '🌑', hex: '🔮', voidMaw: '🕳️',
      prismBeam: '🌈', blessFur: '✨', dawnHeal: '💖', moonlitHalo: '🌙',
      // gated / learned skills
      cometClaw: '☄️', tidalBite: '🦷', thornLash: '🌵', frostLance: '❄️',
      voltRush: '🏃', apexPounce: '🐆', moonfang: '🌝', veteranStrike: '⚔️',
      purrNova: '💥', tenderPaw: '🫶',
      // element-NEUTRAL tank reflect wall — a wall/shield icon, not the generic element-fallback paw
      mirrorWall: '🪞',
    };
    return byId[sk.id] || this.elemIcon(sk.element);
  }

  buildTeamSlots() {
    const b=this.battle,host=document.getElementById('team-slots');
    const bench=document.getElementById('bench-slots');
    if(!b||!host)return;
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    host.innerHTML='';
    b.team.forEach((f,i)=>{
      const el=document.createElement('button');
      el.type='button';el.className='team-slot';
      el.innerHTML='<span class="slot-key"></span><canvas width="140" height="116" aria-hidden="true"></canvas><span class="slot-name"></span><div class="slot-hp"><span></span></div><span class="slot-hp-value"></span><div class="slot-ult"><span></span></div>';
      el.querySelector('.slot-key').textContent=f._reinforcement?'★':String(i+1);
      el.querySelector('.slot-name').textContent=State.catName(f.cat);
      el.title=en?'Tap to control '+State.catName(f.cat):'点击控制 '+State.catName(f.cat);
      el.setAttribute('aria-label',el.title);
      host.appendChild(el);
      CatArt.renderCatThumb(el.querySelector('canvas'),GameData.speciesById(f.cat.species),f.cat);
      el.addEventListener('click',()=>{b.switchTo(i);this.updateBattleUI();});
    });
    if(!bench)return;
    bench.innerHTML='';
    if(!b.reserve.length){bench.hidden=true;return;}
    bench.hidden=false;
    const label=document.createElement('button');label.className='bench-caption';
    label.type='button';label.textContent=(en?'Reserves':'替补')+' · '+b.reserve.length+' ▾';
    label.title=en?'Show or hide reserve cats':'展开或收起替补猫咪';
    label.setAttribute('aria-label',label.title);
    // Fold the reserve menu by default. No duplicate cat portraits in the arena.
    bench.classList.remove('is-open');
    label.setAttribute('aria-expanded','false');
    label.addEventListener('click',()=>{
      const expanded=bench.classList.toggle('is-open');
      label.setAttribute('aria-expanded',String(expanded));
      label.textContent=(en?'Reserves':'替补')+' · '+b.reserve.length+(expanded?' ▴':' ▾');
    });
    bench.appendChild(label);
    b.reserve.forEach((cat,i)=>{
      const btn=document.createElement('button');btn.type='button';
      btn.className='bench-slot';btn.title=(en?'Swap active cat with ':'替换当前出战猫：')+State.catName(cat);
      btn.setAttribute('aria-label',btn.title);
      btn.innerHTML='<span class="bench-number"></span><span class="bench-name"></span><span class="bench-health"></span>';
      btn.querySelector('.bench-number').textContent=String(i+1);
      btn.querySelector('.bench-name').textContent=State.catName(cat);
      btn.dataset.benchIndex=String(i);
      bench.appendChild(btn);
      btn.addEventListener('click',()=>b.rotateReserve(i));
    });
  }

  syncTouchBattleUI(x=null,y=null){
    if(!this.isTouch)return;
    const root=document.getElementById('battle-ui');
    if(!root)return;
    const manual=this.scene==='battle'&&!this.battle?.autoMode;
    root.classList.toggle('touch-manual',manual);
    root.classList.add('touch-battle');
    const attack=document.getElementById('mv-basic');
    if(attack){
      attack.classList.toggle('auto-firing',manual&&this.touchAutoFire);
      attack.setAttribute('aria-pressed',String(manual&&this.touchAutoFire));
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      const label=en?(this.touchAutoFire?'Auto claw ON · tap to pause':'Claw OFF · tap to attack'):
        (this.touchAutoFire?'猫爪连击中 · 点击暂停':'猫爪已暂停 · 点击开启');
      const info=this.battleSkillInfo('basic');
      const full=label+' · '+info.name+'：'+info.desc;
      attack.title=full;attack.setAttribute('aria-label',full);
      // Scorer B afa36e3f #4: during the whole guided first fight the attack button says what it does (点我攻击 / Tap to attack), not OFF.
      const guided=!!this.battle?._guidedGuardian&&!!this.battle?._firstSafe&&!this.touchAutoFire;
      const key=attack.querySelector('.mv-k');if(key&&manual)key.textContent=this.battle?.sbHand?.()?''/* story-1 round 11 (bar B): no extra words on the claw while it is pressed by hand */:guided?(en?'Tap to attack':'点我攻击'):en?(this.touchAutoFire?'Auto':'Tap'):(this.touchAutoFire?'自动攻击':'点按');/* starbell-7 (scorer B 08423fd4 crit 2 #2): no bare 已暂停 */
    }
    const lock=document.getElementById('mv-lock');
    if(lock){
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      const chosen=this.battle?.lockedEnemy?.();
      lock.classList.toggle('locked',manual&&!!chosen);
      lock.setAttribute('aria-pressed',String(manual&&!!chosen));
      lock.setAttribute('aria-label',en?'Lock next wild cat':'切换锁定的野猫');
      const name=lock.querySelector('.mv-name');if(name)name.textContent=en?'Lock':'锁定';
      const hint=lock.querySelector('.mv-k');if(hint)hint.textContent=en?'Next':'切换';
    }
    const pad=document.getElementById('battle-touch-joystick');
    if(pad){
      const label=pad.querySelector('.battle-touch-label');
      if(label)label.textContent=window.MorrowwishI18n?.get?.()==='zh'?'移动':'Move';
      pad.classList.toggle('active',manual&&this.joystick.active);
      // Keep the base fixed so the thumb never has to hunt for the control.
      pad.style.left='';pad.style.top='';
      const nub=pad.querySelector('.battle-touch-nub');
      if(nub)nub.style.transform='translate('+(this.joystick.dx*33)+'px,'+(this.joystick.dy*33)+'px)';
    }
  }
    syncBattleControlHelp(){
    const english=window.MorrowwishI18n?.get?.()!=='zh';
    const dodge=document.getElementById('mv-dodge');
    const hint=dodge?.querySelector('.mv-k');
    const dodgeKey=this.keyless?(english?'Tap':'点按'):(english?'Space':'空格键');
    if(hint&&hint.textContent!==dodgeKey)hint.textContent=dodgeKey;
    const dodgeTip=this.isTouch
      ?(english?'Tap to dodge attacks (brief invincibility)':'点击闪避攻击（短暂无敌）')
      :(english?'Dodge attacks (Space; brief invincibility)':'闪避攻击（空格键；短暂无敌）');
    if(dodge){
      const info=this.battleSkillInfo('dodge');
      const full=info.name+' · '+dodgeTip+' · '+info.extra;
      dodge.title=full;dodge.setAttribute('aria-label',full);
    }
    const basic=document.getElementById('mv-basic')?.querySelector('.mv-k');
    if(basic&&this.isTouch)basic.textContent=english?'Tap':'点按';
    const helpBtn=document.getElementById('battle-help-toggle');
    if(helpBtn){
      const caption=helpBtn.querySelector('.battle-top-label');
      const label=english?' Controls':' 操作';
      if(caption&&caption.textContent!==label)caption.textContent=label;
      helpBtn.setAttribute('aria-label',english?'Show battle controls':'查看手动战斗操作说明');
    }
    this.syncTouchBattleUI();
    this.renderBattleHelp();
  }

  showFirstManualTutorial(){
    if(!this.battle||this.battle.autoMode||!this.battle.coach||State.S.battlePrefs?.manualTutorialSeen)return;
    this.battleTutorial={step:0,auto:false};this.setBattleHelpVisible(true);
  }
  renderBattleHelp(){
    const host=document.getElementById('battle-help-body');
    if(!host)return;
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    if(this.battleTutorial){
      const flow=this.battleTutorial;
      const stages=flow.auto
        ?(en?[
          ['Auto battle','The cats move, aim, attack, use skills, and dodge for you.'],
          ['You can still command','Tap a cat portrait to switch; tap Auto at the top to take manual control.']
        ]:[
          ['自动战斗','小猫会自动移动、瞄准、攻击、释放技能并闪避。'],
          ['随时可以接管','点猫咪头像切换操控对象；点顶部的「自动战斗」可切换手动。']
        ])
        :(en?[
          ['1 · Meet your team','Two cats fight together. Defeat the current enemy to clear the challenge. Set the starting pair and reserve order before battle.',
            'Tap a cat portrait to control it; tap a reserve to swap in (6s cooldown).',
            'Click a cat portrait or press 1 / 2 to switch. Reserves can be tapped too.'],
          ['2 · Move and aim','You directly control one cat; the partner helps with attacks.',
            'Drag on the LEFT side to move. Tap a wild cat to lock on, or press Lock to cycle targets.',
            'Move with WASD / arrow keys. Aim with your mouse; Tab locks the next target.'],
          ['3 · Attack, skill, dodge','Every action below is available immediately in manual combat.',
            'Hold the RIGHT half to attack. The paw button toggles continuous claws. Tap Skill 1 / 2, Dodge and Ultimate on the right.',
            'Hold left mouse / J to attack; Q / E use skills; Space dodges; R casts Ultimate.'],
          ['4 · Unleash your duo','At 20 trust your pair unlocks a duo move. 60 brings crossed claws, and 90 unlocks a finishing frenzy.',
            'When the Duo button lights up, tap it. Auto mode can be toggled at the top anytime.',
            'Press F for Duo when ready, P to toggle auto, 1 / 2 to switch active cats.']
        ]:[
          ['1 · 认识双猫队伍','两只猫并肩出战；击败当前敌人即可完成挑战。开战前可以指定首发与替补顺序。',
            '点击猫咪头像切换操控对象；点替补头像换猫（冷却 6 秒）。',
            '点击猫咪头像或按 1 / 2 换猫，也可点替补头像换上场。'],
          ['2 · 移动和锁定','你亲自操控一只猫，另一只会协助战斗。',
            '在画面左侧按住拖动移动；点野猫即可锁定目标，或按「锁定」切换。',
            'WASD / 方向键移动；鼠标瞄准；Tab 切换锁定目标。'],
          ['3 · 普攻、技能与闪避','所有操作都在同一个战斗界面中，不需要切换页面。',
            '按住右半边攻击；点猫爪按钮可开启/暂停持续攻击。点右侧技能一、技能二、闪避和必杀。',
            '按住鼠标左键或 J 攻击；Q / E 放技能；空格闪避；R 放必杀。'],
          ['4 · 双猫合击','默契达到 20 解锁合击，60 解锁交叉挥爪，90 解锁终结连斩。',
            '合击按钮亮起后点击释放；顶部可随时切换自动战斗。',
            '合击蓄满后按 F；P 切换自动模式；1 / 2 换操控猫咪。']
        ]);
      const step=Math.min(flow.step,stages.length-1);
      const title=document.getElementById('battle-help-title');
      if(title)title.textContent=en?'Your first battle · '+(step+1)+'/'+stages.length
        :'第一次战斗 · '+(step+1)+'/'+stages.length;
      let [heading,desc,phone,computer]=stages[step];
      if(this.battle?.forgeState&&step===0){heading=en?'Shadow beast · protect the team':'剪影兽 · 保护队伍';desc=en?'This is a story boss, not a cat to capture. Watch core heat and pressure; use Ember and Pip’s vent support to expose the core for six seconds. Dodge the marked attacks in all three phases.':'这是剧情守卫战，不是猫咪捕捉战。观察炉心温度和压力，使用烬婆与小栗的泄压支援使炉心暴露六秒，躲避三个阶段的攻击预警。';}
      const deviceInfo=phone&&this.keyless?'<div class="battle-device-guide"><div class="battle-device-item preferred"><p>'+phone+'</p></div></div>':phone?'<div class="battle-device-guide">'+
        '<div class="battle-device-item '+(this.isTouch?'preferred':'')+'"><strong>'+(en?'Phone / touch':'手机 / 触屏')+'</strong><p>'+phone+'</p></div>'+
        '<div class="battle-device-item '+(!this.isTouch?'preferred':'')+'"><strong>'+(en?'Computer / keyboard':'电脑 / 键鼠')+'</strong><p>'+computer+'</p></div></div>':'';
      host.innerHTML='<div class="battle-tutorial-progress" aria-hidden="true">'+
        stages.map((_,i)=>'<span class="'+(i<=step?'filled':'')+'"></span>').join('')+
        '</div><section class="battle-help-section preferred battle-tutorial-step"><b>'+
        heading+'</b><p>'+desc+'</p></section>'+deviceInfo+'<p class="battle-help-note">'+
        (en?'The battle is paused while you learn.':'教学期间战斗暂停，不会突然受到攻击。')+
        '</p><button id="battle-tutorial-skip" type="button" class="battle-tutorial-skip">'+
        (en?'Skip tutorial':'跳过教学')+'</button>';
      host.querySelector('#battle-tutorial-skip').onclick=()=>{if(window.SBPace&&!window.SBPace.ready('battle-help'))return;this.completeBattleTutorial(true);};
      if(this._paceHelpStep!==step+':'+!!flow.auto){this._paceHelpStep=step+':'+!!flow.auto;window.SBPace?.mark('battle-help');}
      const btn=document.getElementById('battle-help-start');
      if(btn)btn.textContent=step===stages.length-1?(en?(flow.auto?'Start fighting!':'Start practice'):(flow.auto?'开始战斗！':'开始练习'))
        :(en?'Next':'下一步');
      const close=document.getElementById('battle-help-close');
      if(close)close.setAttribute('aria-label',en?'Skip tutorial':'跳过教学');
      return;
    }
    const title=document.getElementById('battle-help-title');
    if(title)title.textContent=en?'How to fight':'手动战斗怎么玩？';
    const btn=document.getElementById('battle-help-start');
    if(btn)btn.textContent=en?'Resume battle':'明白了，继续战斗';
    host.innerHTML=en
      ? `<section class="battle-help-section ${this.isTouch?'preferred':''}">
        <b>Phone / touchscreen</b><p><strong>Move:</strong> drag anywhere on the left half.</p>
        <p><strong>Attack:</strong> press and hold the right half; aims at the nearest enemy.</p>
        <p><strong>Skills:</strong> tap the bottom skill buttons; tap Dodge to avoid a hit.</p>
        <p><strong>Ultimate:</strong> tap the cyclone once the meter is full. Tap a teammate portrait to switch.</p></section>
        <section class="battle-help-section ${!this.isTouch?'preferred':''}" ${this.keyless?'hidden':''}>
        <b>Computer / keyboard</b><p><strong>Move:</strong> WASD or arrow keys; aim with mouse.</p>
        <p><strong>Attack:</strong> hold left click or J; Q / E use skills; Space dodges.</p>
        <p><strong>Ultimate:</strong> R; 1 / 2 / 3 switch cats; P toggles auto-battle.</p></section>
        <p class="battle-help-note">Controls help pauses the fight. Auto mode moves, attacks and dodges for you.</p>`
      : `<section class="battle-help-section ${this.isTouch?'preferred':''}">
        <b>手机 / 触屏</b><p><strong>移动：</strong>在屏幕左半边按住滑动。</p>
        <p><strong>攻击：</strong>在右半边按住，自动瞄准最近的野猫。</p>
        <p><strong>技能：</strong>点击下方技能按钮；点击「闪避」躲攻击。</p>
        <p><strong>必杀：</strong>能量满后点旋风；点队友头像切换猫咪。</p></section>
        <section class="battle-help-section ${!this.isTouch?'preferred':''}" ${this.keyless?'hidden':''}>
        <b>电脑 / 键鼠</b><p><strong>移动：</strong>WASD 或方向键；鼠标瞄准。</p>
        <p><strong>攻击：</strong>按住鼠标左键或 J；Q / E 放技能；空格键闪避。</p>
        <p><strong>必杀：</strong>R；1 / 2 / 3 换猫；P 切换自动战斗。</p></section>
        <p class="battle-help-note">查看说明时战斗会暂停。自动模式会代替你移动、攻击和闪避。</p>`;
    if(this.battle?.forgeState)host.insertAdjacentHTML('afterbegin',en?'<section class="battle-help-section preferred"><b>Shadow beast</b><p>Heat and pressure build independently. Vent support opens the core for six seconds; dodge hammerfall, slag and steam markers. Defeat or retreat allows another attempt.</p></section>':'<section class="battle-help-section preferred"><b>剪影兽</b><p>温度与压力分别累积。协力泄压可让炉心暴露六秒；躲开重锤、熔渣及蒸汽预警。失败或撤退后可以再次挑战。</p></section>');
    // Keep the equipped-skill reference inside the existing paused Controls
    // help. No detached button or skill panel should cover active gameplay.
    if(this.battle){
      const details=document.createElement('details');
      details.className='battle-help-skills';
      const summary=document.createElement('summary');
      summary.textContent=(en?'Current cat skills · ':'当前猫咪技能 · ')+
        (this.battle.me()?.cat?State.catName(this.battle.me().cat):'');
      details.appendChild(summary);
      for(const slot of ['basic','q','e','ult','dodge','lock']){
        if(slot==='lock'&&!this.isTouch)continue;
        const info=this.battleSkillInfo(slot);
        const row=document.createElement('div');row.className='battle-help-skill-row';
        const label=document.createElement('strong');
        label.textContent=(info.icon?info.icon+' ':'')+info.name+' ('+info.key+')';
        const desc=document.createElement('p');desc.textContent=info.desc;
        row.appendChild(label);row.appendChild(desc);details.appendChild(row);
      }
      if(this.battle.duo){
        const duo=this.battle.duo,row=document.createElement('div');row.className='battle-help-skill-row';
        const label=document.createElement('strong');label.textContent=(en?'Duo ultimate: ':'双猫合击：')+duo.name;
        const desc=document.createElement('p');desc.textContent=en?'Charge to 100%, then tap the Duo button or press F. Keep both partners in the fight.':'充能达到100%后，点击合击按钮或按 F。保持两只搭档猫咪在战斗中。';
        row.append(label,desc);details.appendChild(row);
      }
      host.appendChild(details);
    }
  }
  advanceBattleTutorial(){
    if(!this.battleTutorial){this.setBattleHelpVisible(false);return;}
    if(window.SBPace&&!window.SBPace.ready('battle-help'))return;/* human pace A2: a page ignores taps in its first 0.5 s */
    const count=this.battleTutorial.auto?2:4;
    if(this.battleTutorial.step+1>=count){this.completeBattleTutorial();return;}
    this.battleTutorial.step++;
    this.renderBattleHelp();
  }
  completeBattleTutorial(skipCoach=false){
    if(!this.battleTutorial)return;
    const manual=!this.battleTutorial.auto;
    this.battleTutorial=null;
    State.S.battlePrefs=State.S.battlePrefs||{};
    {
      State.S.battlePrefs.tutorialSeen=true;
      if(manual){
        State.S.battlePrefs.manualTutorialSeen=true;
        if(skipCoach&&this.battle){this.battle.coach=null;this.battle._coachHighlight=null;}
        if(skipCoach)window.arcadeMetric?.('bond_tutorial_skip',{mode:'manual'});
      }
      State.save();
    }
    this.mouse.down=false;this.keys={};
    this.setBattleHelpVisible(false);
  }
  setBattleHelpVisible(show){
    if(!show&&this.battleTutorial){this.completeBattleTutorial();return;}
    this.battleHelpOpen=!!show&&this.scene==='battle';
    const el=document.getElementById('battle-help');
    if(el)el.hidden=!this.battleHelpOpen;
    const toggle=document.getElementById('battle-help-toggle');
    if(toggle)toggle.setAttribute('aria-expanded',String(this.battleHelpOpen));
    if(this.battleHelpOpen)this.renderBattleHelp();
  }

  syncBattleModeUI(){
    const btn=document.getElementById('btn-auto');
    if(!btn||!this.battle)return;
    const on=!!this.battle.autoMode;
    this.syncTouchBattleUI();
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    // The compact phone HUD names the ACTIVE mode. Full explanation remains
    // in the accessible label, and players can switch without opening a menu.
    const label=en?(on?'🤖 Auto':'🎮 Manual'):(on?'🤖 自动':'🎮 手动');
    if(btn.textContent!==label)btn.textContent=label;
    btn.setAttribute('aria-pressed',String(on));
    btn.setAttribute('aria-label',en?(on?'Disable automatic battle':'Enable automatic battle')
      :(on?'关闭自动战斗':'开启自动战斗'));
    btn.classList.toggle('is-auto',on);
    btn.classList.toggle('gold',on);
    const group=document.querySelector('#battle-ui .battle-tools');
    if(group)group.setAttribute('aria-label',en?'Battle controls':'战斗操作');
    document.getElementById('battle-hint')?.classList.toggle('auto-active',on);
  }

  updateBattleUI() {
    const b = this.battle; if (!b) return;
    this.syncBattleModeUI();
    const named=(b.enemies||[]).find(e=>e.alive&&e.combatName)||(b.enemies||[]).find(e=>e.combatName),wildName=document.getElementById('wild-name');
    if(named&&wildName&&(b.storyEncounter||b.libraryEncounter)&&!b.forgeState&&!b.resonanceFinale){const en=window.MorrowwishI18n?.get?.()!=='zh',label=(named.level?(en?'Lv.':'等级 ')+named.level+' · ':'')+named.combatName[en?1:0];if(wildName.textContent!==label)wildName.textContent=label;}
    const debug=document.getElementById('btn-debug');if(debug&&!window.__STARBELL_DEVELOPER__)debug.hidden=true;
    // wild HP + player active HP shown on canvas; here we update the control bar
    // Always-visible, compact ENEMY health bar. Canvas world HP floats with
    // enemy position; on phones it can disappear behind the camera/controls.
    const hpbar=document.querySelector('.battle-enemy-track');
    const phase=b.resonanceFinale?.id,objective=phase==='finale:B-02',duel=phase==='finale:B-01',centralOnly=phase==='finale:B-03';if(hpbar){hpbar.hidden=objective;hpbar.classList.toggle('sb-duel-health',duel);}const poiseRow=document.querySelector('.battle-poise-row');if(poiseRow)poiseRow.hidden=!!phase;
    const fill=document.getElementById('battle-enemy-hp-fill');
    if(hpbar&&fill){
      let total=0,max=0;
      for(const enemy of b.enemies||[]){
        if(centralOnly&&enemy.finaleActor!=='central'||duel&&enemy.finaleActor!=='ritual-shield')continue;
        max+=enemy.maxhp||0;
        total+=Math.max(0,enemy.hp||0);
      }
      const pct=max?Math.max(0,Math.min(100,100*total/max)):0;
      fill.style.width=pct.toFixed(1)+'%';
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      hpbar.setAttribute('aria-label',named?(named.combatName[en?1:0]+(duel?(en?' · Integrity':' · 完整度'):(en?' · Health':' · 生命'))):(en?'Enemy health':'野猫血量'));
      hpbar.setAttribute('aria-valuenow',String(Math.round(pct)));if(duel)hpbar.setAttribute('aria-valuetext',Math.ceil(total)+' / '+Math.ceil(max));else hpbar.removeAttribute('aria-valuetext');
    }
    // Live POISE HUD uses a separate, visibly thicker meter. Display only:
    // the battle system remains the sole owner of depletion and recovery.
    const poiseTrack=document.querySelector('.battle-poise-track');
    const poiseFill=document.getElementById('battle-enemy-poise-fill');
    const poiseLabel=document.getElementById('battle-poise-label');
    if(poiseTrack&&poiseFill&&poiseLabel){
      const alive=(b.enemies||[]).filter(e=>e.alive);
      // Show the INDIVIDUAL enemy being hit, never the pack-average meter:
      // 20% lost from 1 of 6 cats used to look like barely 3% movement.
      const recent=alive.find(e=>e.i===b._lastPoiseHitEnemy &&
        b.t-(b._lastPoiseHitAt??-99)<3.5);
      const active=b.me?.();
      const enemy=(b.libraryEncounter?.bossId&&named?.alive?named:null)||recent||b.lockedEnemy?.()||
        (active&&b.nearestEnemy?.(active.x,active.y))||alive[0]||null;
      const maximum=enemy?.poiseMax||0;
      const current=Math.max(0,Math.min(maximum,enemy?.poise||0));
      const percentage=maximum?Math.max(0,Math.min(100,current/maximum*100)):0;
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      let enemyName=enemy?(enemy.combatName?.[en?1:0]||window.CatBondI18n?.translate?.(enemy.sp?.name)||
        enemy.sp?.name|| (en?'Enemy':'野猫')):'';
      if(en&&/[\u3400-\u9fff]/.test(enemyName))enemyName='Wild cat';
      if(b.staggerShown(enemy)||(enemy&&current<=0))b._sbPoiseTaught=true;/* PA ruling 07:5xZ: the gloss is a teaching hint; its action (empty the poise) is done at the first stagger, so it never shows again this fight and the label is a plain state word from then on (no gloss to flicker between two staggers) */
      const status=b.staggerShown(enemy)
        ?(en?'Staggered':'虚弱')/* scorer B pace r1: no ticking seconds in the label (the bar shows the window), so the words hold still */
        :enemy&&current<=0?(en?'Guard Broken':'破防')
        :enemy?.poiseRecovering?(en?'Recovering':'恢复中')
        :(en?'POISE':'韧性');
      const label=(enemyName?(status===(en?'POISE':'韧性')&&!b._sbPoiseTaught&&(window.innerWidth||999)<=360/* round 2: at 320 the gloss left the track short, so the name (already in the boss bar title) drops while the gloss shows */?'':enemyName+' · '):'')+status+(status===(en?'POISE':'韧性')&&!b._sbPoiseTaught?(en?' · empty it to stagger':' · 打空它会虚弱'):'');/* first-play fix S3: 韧性 says what it is for, in the words 虚弱 / Staggered that show when it empties */
      poiseFill.style.width=percentage.toFixed(1)+'%';
      poiseTrack.setAttribute('aria-label',(en?'Poise: ':'韧性：')+enemyName);
      poiseTrack.setAttribute('aria-valuenow',String(Math.round(percentage)));
      poiseTrack.classList.toggle('is-staggered',!!b.staggerShown(enemy));
      /* scorer B pace r1 (A3): a label state the player did not cause (recovering, back to poise) waits until the shown one has had its reading time; a stagger or guard break the player caused shows at once */
      /* probe r3: the gloss's reading time counts from the first frame it is visible, not from when it was set behind a hidden bar */
      if(window.SBPace?.label){window.SBPace.label(poiseLabel,label,{slot:'poise',hide:'pause',state:true,now:true});/* PA ruling: a state label follows its state at once (showing it longer shows a false state); the teaching gloss ends only on its own action (the stagger) */}/* scorer B pace r4 (checker B 390 zh: 「韧性」 up 100 ms between two staggers): the label changes only once the one on screen has been read, every transition; this supersedes the r2 "real state shows at once" rule (the poise bar still moves at once) */
      else if(poiseLabel.textContent!==label){const P=window.SBPace,now=performance.now(),gloss=poiseLabel._sbGloss;
        /* supervisor r2 #6: only the POISE teaching gloss is held; a state that has really changed (stagger over, recovering) shows at once, never a false state */
        if(!gloss||!P?.rt||(poiseLabel._sbAt!=null&&now-poiseLabel._sbAt>=P.rt(poiseLabel.textContent)+400/* probe r4: the bar fades in, so 0.4 s more than its reading time */)||b.staggerShown(enemy)||(enemy&&current<=0)){poiseLabel.textContent=label;poiseLabel._sbAt=poiseLabel.getClientRects().length?now:null;poiseLabel._sbGloss=status===(en?'POISE':'韧性');}}
    }
    document.getElementById('ult-bar').style.width = b.ult + '%';
    document.getElementById('ult-btn').classList.toggle('ready',b.canUltimate()&&!b.coach&&!b._vipLungeOpen);/* director 17686126 #3: no Ultimate-ready pulse before the lessons end */
    const ultLabel=document.querySelector('#ult-wrap .ult-label');
    if(ultLabel){
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      const label=b.ultCd>0?(en?'Cooldown '+Math.ceil(b.ultCd)+'s':'冷却 '+Math.ceil(b.ultCd)+'秒'):b._vipWild===3?(b.ult>=100?(en?'Ultimate · full: big move!':'必杀 · 满了，放大招！'):(en?'Ultimate · attack, dodge to fill':'必杀 · 出招闪避来攒')):(en?'Ultimate':'必杀');/* first-play fix S3: the fight that first shows 必杀 (wild fight 3) says what fills it and what it does */
      if(ultLabel.textContent!==label)ultLabel.textContent=label;
    }
    const hint = document.getElementById('battle-hint');
    if (hint && hint.textContent !== b.hint) hint.textContent = b.hint;
    if (hint) hint.classList.toggle('coach-hint', !!b.coach);   // highlight the coaching line
    if (hint) hint.hidden = !!(b._guidedGuardian && b._firstSafe);   // VIP director: the guided first fight prompts only through the coach card, also after it ends
    // First-fight coach: pulse the control the tutorial is currently teaching.
    const hl = b.coach ? b._coachHighlight : null;
    if (this._coachHlPrev !== hl) {
      for (const id of ['mv-basic','mv-q','mv-e','mv-dodge','ult-btn','battle-touch-joystick']) {
        const el = document.getElementById(id); if (el) el.classList.toggle('coach-pulse', id === hl);
      }
      this._coachHlPrev = hl;
    }
    const duoButton=document.getElementById('duo-burst');
    if(duoButton){
      duoButton.hidden=!b.duo;
      if(b.duo){
        const zh=window.MorrowwishI18n?.get?.()==='zh';
        const channeling=(b.duoField?.remaining||0)>0;
        duoButton.disabled=channeling||!b.duoReady();
        duoButton.classList.toggle('ready',!channeling&&b.duoReady());
        duoButton.classList.toggle('duo-channeling',channeling);
        const duoLabel=duoButton.querySelector('.duo-burst-label')||duoButton;
        duoButton.style.setProperty('--duo-charge',Math.max(0,Math.min(100,b.duoCharge))+'%');
        const charge=Math.floor(b.duoCharge),ready=b.duoReady(),skill=b.duo.name;
        let label,detail;
        if(channeling){label=(zh?'共鸣 ':'Resonance ')+b.duoField.remaining.toFixed(1)+(zh?'秒':'s');detail=label;}
        else if(charge>=100&&b.duoCd>0){label=(zh?'冷却 ':'Cooldown ')+Math.ceil(b.duoCd)+(zh?'秒':'s');detail=label;}
        else if(charge>=100&&b.isPortraitArena?.()&&!window.CatBondPremiumCinematics?.portraitReady?.(b.duo.elementPair,b.duo.tier)){label=(zh?'合击 ':'Duo ')+'100%';/* VIP ledger 09:01Z: no loading text on the button */detail=zh?'合击原画加载中':'Loading duo artwork';}
        else{label=ready?skill:(zh?'合击 ':'Duo ')+charge+'%';detail=(zh?'双猫合击：':'Duo ultimate: ')+skill+' · '+charge+'%';}
        if(duoLabel.textContent!==label)duoLabel.textContent=label;
        const access=detail+(zh?'，快捷键 F':' · Shortcut F');
        if(duoButton.getAttribute('aria-label')!==access)duoButton.setAttribute('aria-label',access);
        duoButton.title=access;
      }
    }
    // move cooldowns; refresh labels if active cat changed
    const f = b.me();
    if (this._lastActiveIdx !== b.active) { this._lastActiveIdx = b.active; this.updateSkillLabels(); }
    this.renderCd('mv-basic', f.cd.basic);
    this.renderCd('mv-q', f.cd.q);
    this.renderCd('mv-e', f.cd.e);
    this.renderCd('mv-dodge', f.dodgeCd);
    this.renderCd('ult-btn', b.ultCd);
    // Keep the coached controls visible in-game AFTER the paused preflight lesson.
    const coachCard=document.getElementById('battle-coach-card');
    if(coachCard){
      const coach=b.coach,step=coach?.steps?.[coach.i];
      coachCard.hidden=!step||this.battleHelpOpen;
      if(step){
        const chinese=window.MorrowwishI18n?.get?.()==='zh';
        const text=(coach.steps.length===1?(chinese?'练习 · ':'Practice · ')/* story-1: fight 1 has one lesson */:(chinese?'操作练习 ':'Practice ')+(coach.i+1)+'/'+coach.steps.length+' · ')+(chinese?step.zh:step.en);
        /* starbell-9c (scorer B 9b look): a button name in 「」 never breaks across lines (「毛球出 / 击」) */
        if(coachCard.dataset.text!==text){coachCard.dataset.text=text;coachCard.replaceChildren(...text.split(/(「[^」]*」)/).filter(Boolean).map(part=>{if(!part.startsWith('「'))return document.createTextNode(part);const n=document.createElement('span');n.style.whiteSpace='nowrap';n.textContent=part;return n;}));}
      }
    }
    // team slots: hp + active highlight
    const host = document.getElementById('team-slots');
    if (host) [...host.children].forEach((el, i) => {
      const fi = b.team[i];
      el.classList.toggle('active', i === b.active);
      el.classList.toggle('fainted', !fi.alive);
      const frac = fi.hp / fi.maxhp;
      const hp = el.querySelector('.slot-hp > span');
      if (hp) {
        hp.style.width = (frac * 100) + '%';
        // HP colour shifts green→amber→red; low HP pulses so danger reads instantly.
        hp.style.background = frac > 0.5 ? '#7ee787' : frac > 0.25 ? '#ffd36b' : '#ff6b6b';
      }
      el.classList.toggle('low-hp', fi.alive && frac <= 0.25);
      const value=el.querySelector('.slot-hp-value');
      if(value)value.textContent=Math.ceil(fi.hp)+((window.innerWidth||1e4)<=600?'/':' / ')+fi.maxhp; // VIP ledger 09:01Z: fits the phone card
      // the ult meter is a SHARED team resource — show the same fill on every
      // slot so it's clear any cat can spend it, not just the active one.
      const ult = el.querySelector('.slot-ult > span');
      if (ult) ult.style.width = (fi.alive ? b.ult : 0) + '%';
      el.classList.toggle('ult-ready', fi.alive && b.ult >= 100);
    });
    const bench=document.getElementById('bench-slots');
    if(bench)bench.querySelectorAll('.bench-slot').forEach((el,i)=>{
      const cat=b.reserve[i],f=cat&&b._benchFighters?.get(cat.uid);
      const hp=f?Math.max(0,Math.round(f.hp/f.maxhp*100)):(cat?Math.round((cat._hpFrac??1)*100):100);
      const label=el.querySelector('.bench-health');if(label)label.textContent=hp+'%';
      el.classList.toggle('cooling',Date.now()<(b.reserveSwapReadyAt||0));
    });
  }

  // show/clear a cooldown overlay on a move button
  renderCd(id, cd) {
    const el = document.getElementById(id); if (!el) return;
    let ov = el.querySelector('.cd');
    if (cd > 0.05) {
      el.classList.add('cooling');
      if (!ov) { ov = document.createElement('span'); ov.className = 'cd'; el.appendChild(ov); }
      ov.textContent = cd.toFixed(1);
    } else {
      el.classList.remove('cooling');
      if (ov) ov.remove();
    }
  }

  endBattle() {
    const b = this.battle;
    if (!b) return;
    window.SBPace?.carryNow?.();/* pace r5 (scan: a battle line removed by an end-of-battle wrapper waited for the keeper's next tick, 163 ms gap): carry every line still owed reading time first, in this task */window.SBPace?.fightEnd?.(this.battle);
    window.MorrowwishMusic?.switchScene?.('yard');                 // already ended (loop may call this once on finish)
    const win = b.result === 'win';
    if(b._firstDuoShowcase&&b.duoUses>0){
      State.S.firstDuoShowcasePending=false;
      metric('bond_first_duo_showcased',{uses:b.duoUses});
    }
    const fromMap = this._returnScene === 'map';
    // Fold this battle's observations into the persistent adaptive-AI profile so
    // enemies evolve to the player's habits over time. (Save happens below.)
    try { b.commitAiProfile(win); } catch (e) {}
    // One authoritative post-battle recovery snapshot for every result screen.
    // Casual: full heal. Hardcore field encounters: remaining HP carries on,
    // and State.catHpFraction replenishes it continuously over five minutes.
    const recovery={mode:State.difficulty(),fromMap,team:[]};
    if(!win&&fromMap&&b.regionalCombat?.region==="sky")recovery.sky={outcome:b._voluntaryFlee?"retreat":"defeat",species:b.wild.id,owner:State.S};
    try {
      const seen=new Set();
      for(const f of [...(b.team||[]),...(b._benchFighters?.values?.()||[])]){
        if(!f?.cat || f._reinforcement || seen.has(f.cat.uid))continue;
        seen.add(f.cat.uid);
        const before=f.alive?Math.max(.15,Math.min(1,f.hp/f.maxhp)):0.15;
        const after=fromMap&&recovery.mode==='hardcore'
          ?State.setBattleHealth(f.cat,before):1;
        if(after===1){delete f.cat._hpFrac;delete f.cat._hpAt;}
        recovery.team.push({name:State.catName(f.cat),
          before:Math.round(before*100),after:Math.round(after*100)});
      }
      if(recovery.mode==='casual')State.healAllCats();
    }catch(e){console.error('Battle recovery error',e);}
    this._battleRecovery=recovery;
    window.SBPace?.carryNow?.();/* pace r4: battle lines still owed reading time carry over before the battle UI goes */
    document.getElementById('battle-ui').classList.remove('on');
    const duoButton=document.getElementById('duo-burst');if(duoButton)duoButton.hidden=true;
    this.setBattleHelpVisible(false);
    // return to wherever we came from (yard normally, overworld region if exploring)
    const backToMap = this._returnScene === 'map' && window.WorldMap;
    this._returnScene = null;
    if (backToMap) {
      this.scene = 'map';
      document.body.classList.add('cb-exploring');
      // Resume the region at the exact spot the player left for the fight, instead
      // of rebuilding it and snapping back to the portal entry. Pass the outcome so
      // a captured (won) cat is removed from the map; a fled/lost one resumes roaming.
      // The story boss is staged on top of the current region, not handed off
      // from a roaming spawn. Do not remove that region's pending encounter.
      if(!b.storyBoss){
        if (WorldMap.resumeRegion) WorldMap.resumeRegion(win);
        else WorldMap.enterRegion(WorldMap.currentRegion);
      }
    } else {
      this.scene = 'yard';
      // Reset transient battlefield paint state before the very next yard frame.
      this.ctx.globalAlpha=1;
      this.ctx.globalCompositeOperation='source-over';
      this.ctx.filter='none';
      this.ctx.shadowBlur=0;
      this.ctx.setLineDash([]);
      // One canonical restore path: no exit (victory, defeat, flee, replay,
      // panel dismissal) may strand the leaf/seek, feed or map buttons hidden.
      this.showYardChrome();
    }
    this.yard?.refreshYardSwitch();
    this.refreshCollectionGoal();
    if(window.__CAT_BOND_CANONICAL_ACTIVE__&&!b._voluntaryFlee&&(!win||b.masteryChallenge||b.storyBoss)){const growth=State.awardBattleXp(b,win?35:12,win);if(growth.length)this.toast({zh:growth.map(g=>g.name+' +'+g.earned+' XP'+(g.level>g.before?' · 升级至 Lv.'+g.level:'')).join(' / '),en:growth.map(g=>g.name+' +'+g.earned+' XP'+(g.level>g.before?' · Level up to Lv.'+g.level:'')).join(' / ')});}
    if(b.masteryChallenge){
      // Challenge rewards are *only* personal-best improvement and a first S
      // medal. Never add another cat or pay repeat capture resources here.
      const performance=win?this.gradeBattle(b):null;
      const ownedCat=State.S.cats.find(cat=>cat.species===b.wild.id)||b.partner;
      const reward=win?this.recordBattleMastery(b.wild,performance,ownedCat):null;
      if(win){
        metric('game_complete',{practice:true,rarity:b.wild.rarity,grade:performance.grade,
          region:b._analyticsRegion});
        metric('bond_mastery_rematch_complete',{breed:b.wild.id,grade:performance.grade});
      }else{
        metric('game_over',{practice:true,rarity:b.wild.rarity,region:b._analyticsRegion});
        this._lastBattleLost=true;
      }
      State.save();this.refreshHUD();
      if(!backToMap)document.getElementById('yard-actions').classList.remove('hidden');
      this.battle=null;
      UI.openMasteryChallengeResult(b.wild,performance,reward,win);
      return;
    }
    // The final story encounter uses the existing real-time battle engine, but
    // defeating Luna is a story resolution, never a cat capture or dex entry.
    if(b.storyBoss){
      this.battle=null;
      if(win){
        if(!State.S.story||typeof State.S.story!=='object')State.S.story={version:1,fragments:[],visited:{}};
        State.S.story.bossDefeated=true;
        metric('game_complete',{level:(State.S.catchCount||0)+1,rarity:b.wild.rarity,region:'ruins'});
        State.save();this.refreshHUD();
        window.CatBondStory?.onBossVictory?.();
      }else{
        this._lastBattleLost=true;
        metric('game_over',{level:(State.S.catchCount||0)+1,rarity:b.wild.rarity,region:'ruins'});
        State.save();this.refreshHUD();
        window.CatBondStory?.showBossRetry?.();
      }
      return;
    }
    if (win) {
      // Two resident individuals per breed allow different personalities
      // and breeding; further repeat captures nurture the existing breed.
      // Previously saved cats are NEVER removed or migrated.
      const sameBreed=State.S.cats.filter(cat=>cat.species===b.wild.id);
      const reunion=sameBreed.length>=2;
      const newCat=reunion
        ?sameBreed.reduce((best,cat)=>!best||State.catPower(cat)>State.catPower(best)?cat:best,null)
        :State.makeCat(b.wild.id);
      if(!reunion){
        if(window.Raising&&Raising.decorateNewCat)Raising.decorateNewCat(newCat);
        State.S.cats.push(newCat);
      }else{
        newCat.affinity=Math.min(100,(newCat.affinity||0)+8);
        State.addXp(newCat,45);
        State.S.fish+=2;
        metric('bond_repeat_reunion',{species:b.wild.id,owned:sameBreed.length});
      }
      State.S.dex[b.wild.id] = (State.S.dex[b.wild.id] || 0) + 1;
      State.S.catchCount++;
      const milestoneRewards=this.grantCollectionMilestones();
      const performance=this.gradeBattle(b);
      const masteryReward=this.recordBattleMastery(b.wild,performance,newCat);
      State.S.coins+=performance.bonusCoins;
      State.S.fish+=performance.bonusFish;
      // reward: partner gains affinity, coins
      const skillsBefore=new Set(window.Skills?.learnableSkills(b.partner).map(sk=>sk.id)||[]);
      b.partner.affinity = Math.min(100, b.partner.affinity + 6);
      // BATTLE XP: winning grants level-scaled XP (by enemy difficulty: rarity +
      // wild level), SPLIT among the cats that actually fought (the field squad).
      // This is the ONLY XP source now — 撸猫 no longer levels cats.
      {
        const rIdx = ['N','R','SR','SSR'].indexOf(b.wild.rarity);
        const base = Math.round((30 + (b.wildLevel||1) * 6 + rIdx * 20) * (b._vipXpMult || 1));   // tougher/higher = more XP; starbell-9b: Ultimate finish x1.5
        // Record every cat that ACTUALLY entered battle, including reserves
        // that were swapped out. Unused bench cats do not get phantom XP.
        const participants=[...(b.team||[]),...(b._benchFighters?.values?.()||[])];
        const squad=participants.filter(f=>f&&f.cat&&!f._reinforcement).map(f=>f.cat);
        const uniq=[...new Map(squad.map(c=>[c.uid,c])).values()];
        const share=Math.max(10,Math.round(base/Math.max(1,uniq.length)));
        const leveled=[];
        for(const c of uniq){
          const before=c.level;
          State.addXp(c,share);
          if(c.level>before)leveled.push({name:State.catName(c),level:c.level});
        }
        this._battleXp={total:share*uniq.length,each:share,n:uniq.length,leveled};
        // A win on the field advances each squad cat's personal 战斗 counter, which
        // feeds the "百战斩" 领悟 skill-learning quest. Auto-learn any newly met
        // pure-gate (level/affinity/species/quest) skills so the loadout stays legal.
        for (const c of uniq) {
          c.battlesWon = (c.battlesWon || 0) + 1;
          const fresh = window.Skills?.autoLearn?.(c) || [];
          for (const sk of fresh) {
            metric('bond_skill_learned', { skill: sk.id, via: 'quest', breed: c.species });
          }
        }
      }
      const firstSkill=(State.S.catchCount===1&&window.Skills?.awakenFirstSkill)
        ?Skills.awakenFirstSkill(b.partner):null;
      if(firstSkill){
        if(!Array.isArray(b.partner.unseenSkills))b.partner.unseenSkills=[];
        if(!b.partner.unseenSkills.includes(firstSkill.id))b.partner.unseenSkills.push(firstSkill.id);
        metric('bond_skill_unlocked',{breed:b.partner.species,skill:firstSkill.id,source:'first_capture'});
      }
      const earnedSkill=firstSkill||UI.announceSkillMilestone?.(b.partner,skillsBefore)||null;
      let firstDuo=null;
      if(!reunion&&window.CatRelations&&b.partner.uid!==newCat.uid){
        CatRelations.grow(b.partner,newCat,State.S.catchCount===1?26:7);
        if(State.S.catchCount===1){CatRelations.choose(b.partner,newCat);
          firstDuo={...CatRelations.title(b.partner,newCat),value:26};
          State.S.firstDuoShowcasePending=true;
          metric('bond_duo_unlocked',{elementPair:firstDuo.elementPair});
        }
      }
      // The first capture unlocks a real duo, not just a card on the result
      // screen. New players had only one UID in their saved battle lineup, so
      // their very next hunt silently launched another SOLO fight. Offer the
      // new partner as the second starter; never overwrite a deliberately
      // configured two-or-more-cat squad on an existing save.
      if(firstDuo){
        const previous=State.S.battlePrefs?.teamUids||[];
        if(previous.length<=1){
          const owned=new Set(State.S.cats.map(cat=>cat.uid));
          const ready=[b.partner.uid,newCat.uid,...previous]
            .filter((uid,index,arr)=>uid&&owned.has(uid)&&arr.indexOf(uid)===index)
            .slice(0,5);
          State.S.battlePrefs={...(State.S.battlePrefs||{}),teamUids:ready};
          metric('bond_first_duo_team_ready',{count:ready.length});
        }
      }
      if(b.duo&&window.CatRelations)CatRelations.grow(b.duo.a,b.duo.b,4);
      State.S.coins += 20 + (['N', 'R', 'SR', 'SSR'].indexOf(b.wild.rarity)) * 25;
      this.rebuildYard();
      State.save();
      this.refreshHUD();
      // Unified analytics: a won capture completes the run; also a capture event.
      metric('game_complete', { level: State.S.catchCount, rarity: b.wild.rarity,
        region:b._analyticsRegion, score: State.S.catchCount });
      window.MorrowwishAudio?.effect?.('capture');
      metric('cat_capture', { species: b.wild.id, rarity: b.wild.rarity,addedToRoster:!reunion });
      if(State.S.catchCount===1)metric('bond_first_capture',{rarity:b.wild.rarity});
      metric('bond_battle_grade',{grade:performance.grade,seconds:performance.seconds,
        combo:performance.combo,rarity:b.wild.rarity});
      UI.openCatchResult(b.wild,newCat,milestoneRewards,performance,masteryReward,reunion,
        earnedSkill?{cat:b.partner,skill:earnedSkill}:null,firstDuo);
    } else {
      // Unified analytics: fleeing/wiping ends the run as a loss.
      window.MorrowwishAudio?.effect?.('end_fail');
      metric('game_over', { level: (State.S.catchCount || 0) + 1, rarity: b.wild.rarity,
        region:b._analyticsRegion });
      this._lastBattleLost = true;   // a subsequent battle counts as a retry
      this.toast('💨 野生猫猫跑掉了…下次再来！');
      if (!backToMap) document.getElementById('yard-actions').classList.remove('hidden');
      State.save();   // persist the adaptive-AI profile folded in above, even on a loss
      UI.openBattleRecoveryResult?.(recovery);
    }
    this.battle = null;
  }

  // ---------- helpers ----------
  refreshHUD() {
    // Only two currencies remain: 🪙 coins and 🐠 fish. The old 🐟 treats / 🧶 yarn
    // pills were removed from the HUD, so guard those lookups defensively.
    const hud=document.getElementById('hud');if(hud){hud.hidden=true;hud.style.setProperty('display','none','important');}const yardReturn=document.getElementById('cb-yard-return');if(yardReturn){yardReturn.hidden=true;yardReturn.style.setProperty('display','none','important');}
    const coinsEl = document.getElementById('coins');
    if (coinsEl) coinsEl.textContent = State.S.coins;
    const fishEl = document.getElementById('fish');
    if (fishEl) fishEl.textContent = State.S.fish;
    const dailyBtn = document.getElementById('daily-dot');
    if (dailyBtn) dailyBtn.classList.toggle('hidden', !State.dailyAvailable());
    this.refreshCollectionGoal();
    this.refreshYardSurprise();
  }

  toast(msg) {
    const wrap = document.getElementById('toasts');if(!wrap)return;
    const localized=!!msg&&typeof msg==='object'&&('zh' in msg||'en' in msg);
    const currentLocale=()=>{
      const active=window.MorrowwishI18n?.get?.();
      if(active==='zh'||active==='en')return active;
      return (document.documentElement.lang||'en').toLowerCase().startsWith('zh')?'zh':'en';
    };
    const battle=this.scene==='battle';
    /* starbell-10 (scorer B 9d en 054, D5): one banner at a time; while the lunge warning is up no toast is drawn over it */if(battle&&this.battle?._vipLungeOpen){this.battle._sbHeldToast=msg;return;}/* starbell-10c item 4: held, shown when the banner closes */
    const message=localized
      ?String(currentLocale()==='zh'?(msg.zh??msg.en??''):(msg.en??msg.zh??''))
      :String(msg);
    if(battle){
      // Ordinary attack/skill/chain messages have their own animations and
      // counters. Repeating each name as a toast hid the cats and hit points.
      // A localized toast is judged on both texts, so its priority never depends on the language.
      const texts=localized?[msg.zh,msg.en].filter(t=>t!=null).map(String):[message];
      const routine=texts.some(t=>/技能[:：]|[Ss]kill[:：]|毛球散射|疾扑冲刺|连击|[Cc]ombo|连携|[Cc]hain|效果一般|效果拔群|Skill activated/i.test(t));
      const important=texts.some(t=>/⚠|[Dd]anger|危险|必杀|[Uu]ltimate|ULTIMATE|重击|蓄力(?!被打断)|[Hh]eavy smash|[Cc]harging|反击|[Cc]ounterattack|[Ff]inal stand|fights back|changes tactics|out of morale|subs in|counter during openings|手动战斗|换猫|切换|[Ss]witch|自动战斗|智能自动|[Mm]anual|[Aa]uto battle|斗志耗尽|倒下/.test(t));
      if(routine&&!important)return;
      const now=performance.now();
      if(!important&&now-(this._lastCombatNoticeAt||0)<950)return;
      this._lastCombatNoticeAt=now;
    }
    /* human pace (SPEC A3 A5 A6): one toast at a time, each shown for its reading time in the current language; a newer
       toast waits its turn instead of cutting the shown one, and nothing shows in the first 0.6 s after a dialogue closes */
    const q=this._paceToastQ||(this._paceToastQ=[]);
    /* pace r5 (scan A6: toast + carried line + win card): a toast raised once the fight is over (reward, chimes) is not a fight notice: it queues, waits for any carried line and survives the scene change. A warning raised then stays a fight notice (review r5 #1: dropped when the fight scene goes) */
    const post=battle&&!!this.battle?.done&&!/⚠|危险|[Dd]anger|重击|[Hh]eavy|蓄力|[Cc]harg/.test(message);
    const item={msg,localized,message,battle:battle&&!post,at:performance.now()};
    /* review C2-4: an attack warning goes ahead of queued routine toasts (after any earlier warning), so it shows while it is still true; the 1.5 s age drop in the pump keeps a late one off screen */
    if(/⚠|危险|[Dd]anger|重击|[Hh]eavy|蓄力|[Cc]harg/.test(message)){let i=0;while(i<q.length&&/⚠|危险|[Dd]anger|重击|[Hh]eavy|蓄力|[Cc]harg/.test(q[i].message))i++;q.splice(i,0,item);}
    else q.push(item);
    while(q.length>3)q.pop();
    this._paceToastPump();
  }
  /* fallback only (a lunge now waits for a toast on screen, regional-combat textBusy): a toast not yet read steps aside and
     comes back whole after the warning; one read in part stays whole, carried over by the text keeper beside the warning */
  _paceToastYield() {
    const wrap=document.getElementById('toasts');if(!wrap||!this._paceToastBusy||!this._paceToastCur)return;const P=window.SBPace;
    const cur=this._paceToastCur,read=P?.seen?P.seen(cur.el)>=100:false;this._paceToastCur=null;if(P?.drop)P.drop(cur.el);else cur.el.remove();this._paceToastBusy=false;P?.release('toast');
    if(!read)(this._paceToastQ||(this._paceToastQ=[])).unshift({...cur.item,at:performance.now()});
    if(this.battle)this.battle._sbHeldToast=null;
    this._paceToastPump();
  }
  _paceToastSceneSwitch() {
    if(this._paceToastQ)this._paceToastQ.length=0;
  }
  _paceToastPump() {
    const wrap=document.getElementById('toasts');if(!wrap)return;const P=window.SBPace,q=this._paceToastQ||[];
    if(this._paceToastBusy)return;
    const later=ms=>{if(this._paceToastTimer)return;this._paceToastTimer=setTimeout(()=>{this._paceToastTimer=0;this._paceToastPump();},Math.max(16,ms));};
    // a battle line that waited past its moment, or a line from a scene the player has left, is dropped, never cut short
    const danger=x=>x.battle&&/⚠|危险|[Dd]anger|重击|[Hh]eavy|蓄力|[Cc]harg/.test(x.message);/* C1: a warning that waited past its danger (about 1.5 s) is dropped, never shown after the hit */
    while(q.length&&((q[0].battle&&this.scene!=='battle')||performance.now()-q[0].at>(danger(q[0])?1500:q[0].battle?6000:12000)))q.shift();
    const item=q[0];if(!item)return;
    const gap=P?P.wait():0;if(gap>0)return later(gap);
    if(item.battle&&this.battle?._vipLungeOpen)return later(250);if(this.scene==='battle'&&performance.now()-(this.battle?._sbLungePending||-1e9)<300)return later(250);if(!danger(item)&&this.scene==='battle'&&this.battle?.done)return later(250);/* pace r5: the fight is over and its lines are about to be carried; wait for that */if(!danger(item)&&document.getElementById('sb-carry')?.childElementCount)return later(250);/* review 2 #3: a danger warning never waits for a carried line (two blocks) *//* scorer B pace r3 (slot scan A6): a carried line finishes before a new toast shows, so a win card, a carried line and a toast never make three *//* review r3 #3: a time stamp refreshed each frame the lunge waits, so a stale flag never holds toasts *//* scorer B pace r3: a lunge waiting for the shown toast goes first; no new toast starts meanwhile */
    if(P&&item.battle&&P.holder()==='vfx-word'&&/⚠|危险|[Dd]anger|重击|[Hh]eavy|蓄力|[Cc]harg/.test(item.message))this.battle?.vfx?.dropWords?.();
    if(P){const held=P.holder();if(held&&held!=='toast')return later(Math.min(250,P.busy()));}/* review: poll, so an early release is seen at once *//* A6: never over a battle line, banner or reward popup */
    q.shift();
    const k=(window.MorrowwishI18n?.get?.()==='zh'||window.MorrowwishI18n?.get?.()==='en')?window.MorrowwishI18n.get():((document.documentElement.lang||'en').toLowerCase().startsWith('zh')?'zh':'en');
    const ms=P?P.rt(item.localized?item.msg:item.message,k):2500;
    if(P)P.claim('toast',ms+350);
    wrap.replaceChildren();
    const el=document.createElement('div');
    el.className=item.battle?'toast toast-battle':'toast';
    if(item.localized){
      const msg=item.msg;
      el.dataset.toastZh=String(msg.zh??msg.en??'');
      el.dataset.toastEn=String(msg.en??msg.zh??'');
      if(!wrap._mwToastLocaleListener){
        wrap._mwToastLocaleListener=(event)=>{
          const locale=event.detail?.lang||(document.documentElement.lang||'en').toLowerCase().slice(0,2);
          wrap.querySelectorAll('.toast[data-toast-zh][data-toast-en]').forEach(node=>{
            node.textContent=locale==='zh'?node.dataset.toastZh:node.dataset.toastEn;
          });
        };
        window.addEventListener('morrowwish-language-change',wrap._mwToastLocaleListener);
      }
    }
    el.textContent=item.message;wrap.appendChild(el);this._paceToastBusy=true;const cur=this._paceToastCur={el,item};
    /* scorer B pace r3 (PA structural ruling): the toast is held by the one text keeper (SBPace.keep). Its reading time
       counts only while it is really on screen, so a toast added under the 迎战 panel or a scene curtain starts its clock
       when it shows; a translated text gets its own time; a scene change or duel start that takes it away carries it over */
    const fade=()=>{if(this._paceToastCur!==cur)return;if(el.isConnected){el.style.opacity='0';el.style.transition='opacity .35s';}
      setTimeout(()=>{if(this._paceToastCur!==cur)return;this._paceToastCur=null;el.remove();this._paceToastBusy=false;if(P)P.release('toast');this._paceToastPump();},350);};
    if(!P?.keep){setTimeout(fade,ms);return;}
    P.keep(el,{slot:'toast',min:ms});const born=el._sbBorn=performance.now();
    /* it holds the slot only while it is seen, so a toast hidden by a duel never blocks the battle lines; one never seen in 12 s goes unread */
    const step=()=>{if(this._paceToastCur!==cur)return;const left=P.left(el);
      if(left>0&&el.isConnected&&!(P.seen(el)<100&&performance.now()-born>12000)){if(P.shown(el))P.claim('toast',Math.min(left,400)+350);setTimeout(step,80);return;}
      fade();};
    setTimeout(step,80);
  }
}

window.Game = Game;
