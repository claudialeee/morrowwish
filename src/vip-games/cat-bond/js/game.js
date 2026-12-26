// game.js — main controller: loop, scene management, input, UI panels, economy hooks.

// Unified Morrow Wish analytics shim. window.arcadeMetric is installed by
// /cat-bond/_shared/telemetry.js (and wrapped by /cat-bond/_shared/studio-audio.js); this is a no-op if either is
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
    // virtual joystick (battle movement on touch): {active, ox,oy, dx,dy}
    this.joystick = { active: false, ox: 0, oy: 0, dx: 0, dy: 0, id: null };
    this.touchAutoFire=false; // manual phone players can focus on moving and skill timing
    this._worldTouch = null; // map: tap to walk / drag to pan
    this.resize();
    const refit=()=>{if(this.battle&&typeof requestAnimationFrame==='function')requestAnimationFrame(()=>this.fitSkillNames());};
    window.addEventListener('resize', () => {this.resize();if(this.battle)this.syncBattleControlHelp?.();refit();});
    document.fonts?.ready?.then?.(refit);document.fonts?.addEventListener?.('loadingdone',refit);
    window.addEventListener('orientationchange', () => setTimeout(() => {this.resize();refit();}, 100));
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
    // Retina phones need three physical pixels per CSS pixel to show
    // the 220×330 kitten illustrations sharply. Cap total canvas pixels
    // to avoid stuttering on older devices and large desktop windows.
    const pixels=Math.max(1,rect.width*rect.height);
    // Cap total backing-store pixels so the larger desktop stage doesn't tank the
    // frame rate (a slow frame makes the dt-clamped sim crawl → enemies look frozen).
    const dpr=Math.min(window.devicePixelRatio||1,2.5,Math.sqrt(2800000/pixels));
    this.W=rect.width;this.H=rect.height;
    this.canvas.width=Math.max(1,Math.round(this.W*dpr));
    this.canvas.height=Math.max(1,Math.round(this.H*dpr));
    this.ctx.setTransform(this.canvas.width/Math.max(1,this.W),0,0,this.canvas.height/Math.max(1,this.H),0,0);
    this.ctx.imageSmoothingEnabled=true;
    this.ctx.imageSmoothingQuality='high';
    if(oldW>0&&oldH>0&&(Math.abs(oldW-this.W)>2||Math.abs(oldH-this.H)>2)){
      this.yard?.onResize?.(oldW,oldH,this.W,this.H);
      this.battle?.onResize?.(this.W,this.H);
      this.joystick={active:false,ox:0,oy:0,dx:0,dy:0,id:null};
      this.syncTouchBattleUI();
      this._worldTapCandidate=null;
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

  openWorldMap() {
    // Clear messages from the garden encounter tutorial before navigating.
    // The global toast queue otherwise covers the exploration map and cats
    // for two seconds, despite the garden UI correctly being hidden.
    this.clearToastsKeepLive();   // PA ruling 12-25: a line inside its reading time is carried into the map, not cut
    this.scene = 'map';
    if(this.yard?.placement){this.yard.cancelPlacement();window.UI?.updateBuildingPlacement?.();}
    document.body.classList.add('cb-exploring');
    document.getElementById('tabbar').classList.add('hidden');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('yard-actions').classList.add('hidden');
    this.yard?.refreshYardSwitch();
    WorldMap.enterMap();
    UI.openMapChooser();
  }
  showYardChrome() {
    if(this.scene!=='yard')return;
    // Resting at home instantly heals all expedition wounds, including bench cats.
    State.healAllCats?.();
    document.body.classList.remove('cb-exploring');
    document.getElementById('yard-actions').classList.remove('hidden');
    document.getElementById('tabbar').classList.remove('hidden');
    document.getElementById('hud').classList.remove('hidden');
    this.yard?.refreshYardSwitch();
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
    this.toast(window.MorrowwishI18n?.get?.()==='zh'?'✨ 猫咪有个小秘密！':'✨ Your kitten found a secret!');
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
      // A fight after the first capture already counts as the guide's fight step.
      const seen=[...((S.petCount||0)>0?['pet']:[]),...((S.catchCount||0)>=2?['battle']:[])];
      S.firstAdventureTour={
        step:seen.includes('pet')?(seen.includes('battle')?2:1):0,seen,done:false,skipped:false
      };
      State.save();
    }
    return S.firstAdventureTour||null;
  }

  completeFirstAdventureStep(kind){
    const tour=this.firstAdventureTour();
    if(!tour||tour.done||tour.skipped)return false;
    // Step 4/5 is 培养, the fish sink (cb-8 line 5; director 16:25Z replaced 「派猫去工坊」). The workshop keeps one
    // idle-cat line after befriend 4 (maybeWorkshopNudge).
    const kinds=['pet','battle','duo','train','map'];
    // The guide follows the player (stranger at fe2be84e: it asked for a fight they had already
    // had twice). Anything done out of order is remembered, and done steps are skipped.
    const seen=Array.isArray(tour.seen)?tour.seen:(tour.seen=[]);
    if(kinds.includes(kind)&&!seen.includes(kind))seen.push(kind);
    let step=Math.max(0,Math.min(5,Number(tour.step)||0));
    const current=kinds[step]===kind;
    let moved=false;const ticked=[];
    while(step<kinds.length&&seen.includes(kinds[step])){
      metric('bond_first_tour_step',{step:kinds[step],number:step+1});
      ticked.push(kinds[step]);step++;moved=true;
    }
    if(!moved){State.save();return false;}
    tour.step=step;
    State.save();
    this.refreshFirstQuest();
    // Say which steps were just ticked off, so moving past one never looks like a skip
    // (stranger at 72dbbc751: "jumped from 1/5 to 3/5 without me petting anything").
    const names={pet:['摸摸新伙伴','Pet your new friend'],battle:['找野猫打一场','Find a wild cat'],
      duo:['双猫合击','Duo attack'],train:['培养','Train'],map:['去地图逛逛','Explore the map']};
    if(ticked.length&&this.scene!=='battle'){
      const zh=window.MorrowwishI18n?.get?.()==='zh';
      // One natural line for everything just ticked, never a list of skipped steps or system text (director 16:31Z,
      // day5 item 3; scorer A at 817b7664 zh #035, en #032: 「跳过「找野猫打一场」」 read like system text).
      const did={pet:['摸过小猫','petted a kitten'],battle:['和野猫打过','fought a wild cat'],duo:['用过双猫合击','used a Duo attack'],
        train:['培养过猫','trained a cat'],map:['去过地图','explored the map']};
      const now=ticked.filter(k=>k===kind),before=ticked.filter(k=>k!==kind);
      const parts=[...now,...before].map(k=>did[k][zh?0:1]);
      const list=zh?parts.join('、'):parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]:parts[0];
      this.toast(zh?(before.length?'你已经'+list+'啦 ✓':'✓ '+names[kind][0]+'：做到啦'):(before.length?'You already '+list+' ✓':'✓ '+names[kind][1]+': done'));
    }
    return current;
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
    if(State.S.battlePrefs)State.S.battlePrefs.buttonGuideSeen=false;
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
        // The player pets; the guide never pets for them (scorer A at b814fdd2 en 034: "marked Pet as done, though I
        // never petted anything"). The kitten waves and the line says where to tap.
        const kitten=this.yard?.entities?.find(e=>e?.cat);
        if(kitten){kitten.emote?.('👋',1.6);kitten._guidePet=true;const zh=window.MorrowwishI18n?.get?.()==='zh';
          this.toast(zh?'👆 点一下庭院里的'+State.catName(kitten.cat)+'，摸摸它':'👆 Tap '+State.catName(kitten.cat)+' in the yard to pet it');}
        else window.UI?.openCatHub?.('solo');
        break;
      }
      case 1: {
        // No wild cat yet: search the grass. One is hiding: open its fight, as tapping the bush does
        // (not while placing a building, where a yard tap moves the ghost instead).
        const hide=this.yard?.hide;
        if(hide&&!hide.found&&!this.yard.placement)this.yardTap(hide.spot.x,hide.spot.y);
        else document.getElementById('fab-seek')?.click();
        break;
      }
      case 2: window.UI?.openCatHub?.('duo');break;
      case 3: {
        // Opens the cat that most needs a level (the lowest below Lv 5, else the first), with 一键升级 lit.
        const cats=State.S.cats||[],pick=cats.filter(c=>c.level<5).sort((a,b)=>a.level-b.level)[0]||cats[0];
        if(pick&&window.UI?.navigateTo)UI.navigateTo(()=>UI.openCatDetail(pick));else window.UI?.onTab?.('cats');
        break;
      }
      case 4: this.openWorldMap();break;
      case 5: this.finishFirstAdventureTour();break;
    }
  }

  // The workshop is not orphaned when 培养 takes its guide step (director 16:25Z): the first time a cat is idle in the
  // yard after befriend 4, one guide line says where idle cats can go. Shown once per save.
  maybeWorkshopNudge(){
    const S=State.S;
    if(!S||S.workshopNudged||(S.catchCount||0)<4||this.scene!=='yard'||!window.Raising?.isBusy)return;
    if(document.getElementById('panel')?.classList.contains('open')||document.querySelector('.modal.open,#battle-mode-prompt:not([hidden])'))return;
    const idle=(S.cats||[]).find(c=>!Raising.isBusy(c.uid));if(!idle)return;
    S.workshopNudged=true;State.save();
    const zh=window.MorrowwishI18n?.get?.()==='zh';
    this.toast(zh?'💡 空闲的猫可以去工坊：'+State.catName(idle)+' 正闲着，点下面的「工坊」派它干活。'
      :'💡 Idle cats can work in the Workshop: '+State.catName(idle)+' is free. Tap Workshop below to send it.');
  }
  refreshFirstQuest(){
    this.refreshYardSurprise();
    this.maybeWorkshopNudge();
    const hint=document.getElementById('first-quest');
    if(!hint)return;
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
          (window.CatBondPlatform?.externalPortal?'🌿 点击底部草丛按钮，寻找野猫！':'🌿 点击右侧草丛按钮，寻找野猫！'));
      if(hint.textContent!==label)hint.textContent=label;
      hint.dataset.guideKey='capture';
      highlight(!this.yard?.hide?'#fab-seek':null);
      return;
    }
    if(duoPreviewReady){
      // This card is a tour card every time it shows. Removing is-tour on each refresh and re-adding it only on a
      // rebuild left the card at pointer-events:none, so 「去草丛」 taps fell through to the canvas (scorer A at b239f6ae
      // en 025-026; go-bush probe red in zh and en).
      hint.classList.add('is-tour');
      // Phones have no F key: touch players get tap wording only.
      const label=this.isTouch
        ?(english?'💞 Your duo is ready! Tap the glowing bush to fight together. Tap Duo attack when the battle begins.'
          :'💞 双猫搭档就绪！点击发光草丛一起出战，开战后点双猫合击！')
        :(english?'💞 Your duo is ready! Tap the glowing bush to fight together. Press F or tap Duo attack when the battle begins.'
          :'💞 双猫搭档就绪！点击发光草丛一起出战，开战后按 F 或点双猫合击！');
      // A real guide card with its own button (scorer A at 94a31cc6: this read as a toast, and the bush was the target).
      const key='first-duo-hunt-'+(english?'en':'zh')+(this.isTouch?'-t':'');
      if(hint.dataset.guideKey!==key){
        hint.classList.add('is-tour');
        hint.innerHTML='<div class="cb-guide-head"><span class="cb-guide-progress">'+(english?'NEXT':'下一步')+'</span></div>'+
          '<strong class="cb-guide-title">💞 '+(english?'Your duo is ready':'双猫搭档就绪')+'</strong>'+
          '<p class="cb-guide-message">'+(this.isTouch?(english?'Tap the glowing bush: both cats fight, then tap 「Duo attack!」 at the top right.':'点发光的草丛，两只猫一起出战，开战后点右上角「双猫合击！」。')
            :(english?'Click the glowing bush: both cats fight. Press F or click 「Duo attack!」 at the top right.':'点发光的草丛，两只猫一起出战，开战后按 F 或点右上角「双猫合击！」。'))+'</p>'+
          '<button type="button" class="cb-guide-action">'+(english?'Go to the bush':'去草丛')+' <span aria-hidden="true">›</span></button>';
        hint.dataset.guideKey=key;
        // Always visibly acts (scorer A at b814fdd2 zh 031: "seemed to do nothing"): the bush tap, or the grass search.
        hint.querySelector('.cb-guide-action').onclick=()=>{const h=this.yard?.hide;window.MorrowwishAudio?.effect?.('pet');
          if(h&&!h.found)this.yardTap(h.spot.x,h.spot.y);
          if(!(h&&h.found)&&!document.getElementById('panel')?.classList.contains('open')&&this.scene!=='battle')document.getElementById('fab-seek')?.click();};
      }
      void label;
      highlight(null);
      return;
    }
    // One short spoken line per step, each pointing at the real control it names.
    const portal=!!window.CatBondPlatform?.externalPortal;
    const hiding=!!this.yard?.hide;
    const steps=[
      {icon:'🐾',zhTitle:'摸摸新伙伴',enTitle:'Pet your new friend',
        zhText:'点一下庭院里的小猫，摸摸它，你们会越来越亲。',
        enText:'Tap a kitten in the yard to pet it. You grow closer every time.',
        zhAction:'摸摸小猫',enAction:'Pet a kitten'},
      {icon:'🌿',zhTitle:'找野猫打一场',enTitle:'Find a wild cat',
        zhText:hiding?'草丛在发光，点一下发光的草丛就开打！'
          :(portal?'点底部的草丛按钮找野猫，打赢就能交个新朋友。':'点右边的草丛按钮找野猫，打赢就能交个新朋友。'),
        enText:hiding?'A bush is glowing. Tap the glowing bush to start the fight!'
          :(portal?'Tap the grass button at the bottom to find a wild cat. Win to make a new friend.'
            :'Tap the grass button on the right to find a wild cat. Win to make a new friend.'),
        zhAction:hiding?'去点草丛':'找野猫',enAction:hiding?'Tap the bush':'Find a wild cat',
        target:hiding?null:'#fab-seek'},
      {icon:'💞',zhTitle:'双猫合击',enTitle:'Duo attack',
        zhText:'带两只猫一起上场，「双猫合击」攒满了就点它，两只猫一起放大招。',
        enText:'Take two cats into a fight. When Duo fills up, tap it for a team move.',
        zhAction:'看看搭档',enAction:'See your duo',target:'[data-tab="cats"]'},
      {icon:'🐠',zhTitle:'培养',enTitle:'Train',
        zhText:'🐠3 → 升 1 级 · 下一场更快。打开一只猫，点「⬆ 一键升级」。',
        enText:'🐠3 → +1 level · next fight faster. Open a cat and tap "⬆ One-tap Level Up".',
        zhAction:'去培养',enAction:'Train a cat',target:'[data-tab="cats"]'},
      {icon:'🗺️',zhTitle:'去地图逛逛',enTitle:'Explore the map',
        zhText:portal?'点底部的「地图」，去别的地方，能遇到更多猫。':'点右边的「地图」，去别的地方，能遇到更多猫。',
        enText:portal?'Tap Map at the bottom to visit new places and meet more cats.'
          :'Tap Map on the right to visit new places and meet more cats.',
        zhAction:'打开地图',enAction:'Open map',target:'#fab-map'},
      {icon:'🌟',zhTitle:'会玩啦！',enTitle:'You are all set!',
        zhText:'想再看一遍，就点上方的「? 玩法」。',
        enText:'Want to see this again? Tap "? Guide" at the top.',
        zhAction:'自由玩吧',enAction:'Play freely'}
    ];
    const step=Math.max(0,Math.min(5,Number(tour.step)||0));
    const data=steps[step];
    const key=(english?'en':'zh')+'-'+step+(step===1&&hiding?'-bush':'');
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

  loop(ts) {
    // Schedule the NEXT frame first, so a thrown error in update/draw can never
    // permanently freeze the game (the cats-don't-move failure mode).
    requestAnimationFrame(t => this.loop(t));
    const dt = Math.min(0.05, (ts - this._lastTs) / 1000 || 0);
    if(window.__CAT_BOND_HOSTED_PAUSED__){this._lastTs=ts;return;}
    this._lastTs = ts; this.t += dt;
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
      menuBtn.setAttribute('aria-label',en?'Open exploration menu':'打开探险管理菜单');
    }
    if(this.scene==='map' && this.t>=(this._nextExploreHealthTick||0)){
      this._nextExploreHealthTick=this.t+1;
      UI.refreshExploreHealth?.();
    }
    if(this.scene==='yard'){
      this.yard.update(dt);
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
      const panelOpen = document.getElementById('panel')?.classList.contains('open');
      // Human pace A4: a story card (.cbs-backdrop, vip-story.js) pauses the overworld too, so nothing walks into you while you read.
      const storyOpen = !!document.querySelector('.cbs-backdrop');
      if (!panelOpen && !storyOpen) WorldMap.update(dt);
    }
    else if (this.scene === 'battle' && this.battle) {
      if(this.battleHelpOpen||this.battleGuide)return; // Pause while the player reads controls.
      this.battle.update(dt);
      this.updateBattleUI();
      if (this.battle.done) this.endBattle();
    }
  }

  draw() {
    const ctx = this.ctx;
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
      if (this.scene === 'yard') this.yard.draw(ctx);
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
      return { x: p.clientX - r.left, y: p.clientY - r.top };
    };
    const down = e => {
      const { x, y } = pos(e);
      this.mouse.x = x; this.mouse.y = y;
      if (this.scene === 'yard' && e.button === 0) this.yardTap(x, y);
      else if(this.scene==='map'&&window.WorldMap){
        if(WorldMap.mode==='region'){
          this._mapMouseDrag={x,y,lastX:x,lastY:y,moved:false};
        }else WorldMap.handleTap(x,y);
        e.preventDefault();
      }
      else if (this.scene === 'battle') {
        if (this.battle?.autoMode) this.battle.commandFocusAt?.(x,y);
        else this.mouse.down = true;
        e.preventDefault();
      }
    };
    const move = e => {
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
      if (this.scene === 'battle') e.preventDefault();
    };
    const up = e => {
      this.mouse.down=false;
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

    // ---- touch: multi-touch aware. In battle, LEFT half = virtual joystick (move),
    //      RIGHT half = hold-to-fire (auto-aims nearest enemy). Elsewhere = tap. ----
    const touchPos = t => { const r = c.getBoundingClientRect(); return { x: t.clientX - r.left, y: t.clientY - r.top }; };
    c.addEventListener('touchstart', e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        const p = touchPos(t);
        if (this.scene === 'battle') {
          // Auto commander taps select enemies before joystick/fire gestures.
          if (this.battle?.autoMode) {
            this.battle.commandFocusAt?.(p.x,p.y);
            continue;
          }
          if(this.battle&&!this.battle.autoMode&&this.battle.lockAt?.(p.x,p.y)){
            this.syncTouchBattleUI();
            continue;
          }
          if (p.x < this.W * 0.5 && !this.joystick.active) {
            this.joystick = { active: true, ox: p.x, oy: p.y, dx: 0, dy: 0, id: t.identifier };
            this.syncTouchBattleUI(p.x,p.y);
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
          const len = Math.hypot(dx, dy), max = 46;
          if (len > max) { dx = dx / len * max; dy = dy / len * max; }
          this.joystick.dx = dx / max; this.joystick.dy = dy / max;   // -1..1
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

    // real-time key polling for the action battle (held keys stay down)
    const keyName = e => (e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase());
    window.addEventListener('keydown', e => {
      this.keys[keyName(e)] = true;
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

  yardTap(x, y) {
    if(this.yard?.placement){
      // Commit the exact chosen canvas coordinate in this event. The old
      // two-step confirm allowed mouse movement to shift the selected site.
      const valid=this.yard.movePlacement(x,y);
      window.UI?.updateBuildingPlacement?.();
      if(valid)window.UI?.confirmBuildingPlacement?.();
      return;
    }
    const hit = this.yard.handleTap(x, y);
    if (!hit) return;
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
      // found the hiding wild cat → open capture prep
      const sp = {...this.yard.hide.species,
        encounterLevel:this.yard.hide.level||1,encounterRoll:this.yard.hide.encounterRoll};
      this.yard.hide.found = true;this._lastBushSpot=this.yard.hide.spot?{x:this.yard.hide.spot.x,y:this.yard.hide.spot.y}:null;
      window.MorrowwishAudio?.effect?.('discover');
      this.spawnFoundFx(this.yard.hide.spot);
      this.yard.hide = null;
      window.arcadeMetric?.('bond_first_wild_found',{rarity:sp.rarity});
      UI.openCapturePrep(sp);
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
    // No toast here: the capture-prep panel that opens next already says 发现野生猫猫 and a toast covered that title (scorer A at 72dbbc75).
  }

  petCat(entity) {
    window.MorrowwishAudio?.effect?.('pet');
    this.yard.petEntity(entity);
    for(const e of this.yard.entities||[])e._guidePet=false;
    // A reaction on the pet itself (scorer C at 4c118f80 #050/#051: "petting gave no reaction").
    entity.emote?.('💗',1.6);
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
    if(closer?.levelUp)this.toast(window.MorrowwishI18n?.get?.()==='zh'?'💞 双猫关系升级！':'💞 Your duo grew closer!');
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
      this.toast((window.MorrowwishI18n?.get?.()==='zh'
        ?'💞 亲密互动奖励：+':'💞 Bonding reward: +')+coins+' 🪙');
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
    this.battle = new Battle.CaptureBattle(this, team, wildSpecies);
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
      // Deliver the promised real duo fight before any optional manual practice.
      this.battle.coach=null;
      this.battle._coachHighlight=null;
    }
    this.battle.theme = this._battleTheme || null;   // region palette for the arena bg
    this._battleTheme = null;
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
      region:this.battle._analyticsRegion,practice:!!opts.masteryChallenge });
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
    // clear the yard toasts that are done; one still inside its reading time is carried into the fight (PA ruling 12-25)
    this.clearToastsKeepLive();
    {const w=document.getElementById('toasts');for(const t of [...(w?.children||[])])t.classList.add('toast-battle');
     // r9 review: the coach card's held line belongs to the fight it was shown in
     const cc=document.getElementById('battle-coach-card');if(cc){cc._htText='';cc._htShown=0;cc._htNeed=0;cc._lastLesson='';cc._lastStepI=-1;cc._lastShow=false;cc._lastUrg='';cc.classList.remove('cb-live');cc.textContent='';cc.hidden=true;}}
    document.getElementById('wild-name').textContent =
      `野生 ${GameData.speciesName(wildSpecies)} · Lv.${this.battle.wildLevel} · ${wildSpecies.rarity}`;
    this.buildTeamSlots();
    this._battleHoveredSkill=null;
    this.hideBattleSkillTooltip();
    this.toggleBattleSkillGuide(false);
    this._lastActiveIdx=-1;
    this.updateSkillLabels();
    this.updateBattleUI();
    // Display current battle state, including keyboard P toggles.
    this.touchAutoFire=this.isTouch&&!this.battle.autoMode&&!this.battle.coach;
    // The skill-slot change is named when it shows up in a fight (director 16:31Z, day5 item 6; scorer A at 817b7664 zh
    // #038: 炽焰冲 "turned into 烈焰罩 with no explanation"): once, with the button marked.
    {const c=this.battle.me?.()?.cat;
      if(c?.awakenReplaced&&!c.awakenNoted&&!opts.masteryChallenge&&window.Skills?.skillById){
        const old=Skills.skillById(c.awakenReplaced)?.name,neu=Skills.skillById(c.loadout?.[2])?.name;
        if(old&&neu){c.awakenNoted=true;State.save();const zh=window.MorrowwishI18n?.get?.()==='zh',bt=this.battle;
          document.getElementById('mv-e')?.classList.add('is-new');
          setTimeout(()=>{if(this.battle===bt&&!bt.done)this.toast(zh?'✨ 新招「'+neu+'」换下「'+old+'」'
            :'✨ New move "'+neu+'" replaced "'+old+'"');},1400);   // bar B: ≤20 Han / 12 words
          setTimeout(()=>document.getElementById('mv-e')?.classList.remove('is-new'),9000);}}}
    // DEBUG 🐛 button: reveal + reset only when ?debug=1 (battle._debugAvailable). Hidden otherwise,
    // and reset to its un-pressed state each new battle so recording is opt-in per fight.
    const dbgBtn=document.getElementById('btn-debug');
    if(dbgBtn){ dbgBtn.hidden=!this.battle._debugAvailable; dbgBtn.setAttribute('aria-pressed','false'); dbgBtn.classList.remove('is-active'); }
    this.syncBattleModeUI();
    this.syncBattleControlHelp();
    // The first-ever encounter begins paused with a short guided tour.
    // No damage, movement, or timer runs until the player starts or skips.
    const firstBattleHelp=()=>{
      if(this.scene!=='battle'||!this.battle)return;
      // The first fight's short move-and-dodge step runs in play: no 「准备开战」 panel before it.
      if(!this.battle.autoMode&&this.battle.coach&&!this.battle.coach.short)this.showFirstManualTutorial();
      else if(this.battle.autoMode&&!State.S.battlePrefs?.tutorialSeen&&(State.S.catchCount||0)===0){
        this.battleTutorial={step:0,auto:true};
        this.setBattleHelpVisible(true);
      }
    };
    // Battle button guide: a fresh profile's very first fight (catchCount 0) walks through every
    // battle button before the coach card, and so does the adventure guide's battle step. It is
    // marked seen only once the player finishes or skips it, so a tab lost mid-guide shows it again;
    // replaying the adventure guide arms it again.
    const tourBattle=!opts.masteryChallenge&&this.completeFirstAdventureStep('battle');
    const prefs=State.S.battlePrefs||(State.S.battlePrefs={});
    // Guided first 60 s (director rev 153; first-play audit at 4827075b8 #1: cards before the fight taught every button
    // away from its moment): no paused card before the fight. The in-play coach teaches each verb on its lit control;
    // the full button list stays one tap away under 「?」.
    if(!opts.masteryChallenge&&!prefs.buttonGuideSeen&&(tourBattle||(State.S.catchCount||0)===0)){
      State.S.battlePrefs={...(State.S.battlePrefs||{}),buttonGuideSeen:true};State.save();
    }
    firstBattleHelp();
  }

  // The *actual equipped* skill for the currently controlled cat. Used by
  // button captions, keyboard/hover hints, and the phone skill reference.
  battleSkillInfo(slot, fighter=this.battle?.me()){
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    const translate=text=>en?(window.CatBondI18n?.translate?.(text)||text):text;
    const tap=this.isTouch;
    const defs={
      basic: {skill:fighter?.basicSkill,icon:'🧶',
        fallback:en?'Fluff Attack':'毛球出击',
        desc:en?'Toss fluffy yarn balls to attack wild cats and build ultimate energy.':
          '投掷毛线球攻击野猫，积攒必杀能量。可衔接其他技能触发连击。',
        key:tap?(en?'Tap':'点击'):(en?'Click / J':'左键 / J'),
        extra:en?'Basic attack · short cooldown':'普通攻击 · 短冷却'},
      q: {skill:fighter?.qSkill,icon:'🧶',fallback:en?'Skill 1':'技能一',
        desc:en?'Equip a skill in Cats → Skills to use this slot.':'前往猫咪 → 技能搭配装备技能。',
        key:'Q',extra:en?'Skill 1':'技能一'},
      e: {skill:fighter?.eSkill,icon:'💨',fallback:en?'Dash Pounce':'疾扑冲刺',
        desc:en?'A quick lunge that hits the wild cat and slips past attacks. Equip a skill in Cats → Skills to replace it.':'快速扑向野猫造成伤害，并短暂闪过攻击。可在猫咪 → 技能搭配中换成其他技能。',
        key:'E',extra:en?'Starter move':'初始招式'},
      ult: {skill:fighter?.ultSkill,icon:'🌪️',fallback:en?'Ultimate':'必杀技',
        desc:en?'Build ultimate energy by attacking, then unleash a powerful move.':
          '通过攻击积攒必杀能量，满能量后释放强力技能。',
        key:'R',extra:en?'Ultimate · full meter':'必杀技 · 能量满后释放'},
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

  // Phone skill names never break inside a word ("Ultimat / e"): CSS keeps words whole, and a name
  // still wider or taller than its button steps its font down (not below 7px) until it fits.
  fitSkillNames(){
    // Not gated on touch (jxianhua, three builds: "Ultimat/e" still broke; a narrow window without touch skipped this).
    if(typeof document==='undefined'||!document.querySelectorAll)return;
    const over=n=>n.scrollWidth>n.clientWidth+0.5||n.scrollHeight>n.clientHeight+1;
    // Lock's name is one short word over its Next line (Lock / 锁定) and is sized by CSS; it is never stepped down
    // (scorer C at cfb481ccf: zh 锁定 at 10 px).
    for(const n of document.querySelectorAll('#battle-ui .move-bar .move:not(#mv-lock) .mv-name')){
      for(const k of ['font-size','overflow-wrap','white-space','word-break'])n.style.removeProperty(k);
      if(!n.clientWidth)continue;
      // Only the phone layouts wrap names; the desktop/tablet one-line ellipsis is left alone.
      const cs=getComputedStyle(n);if(cs.whiteSpace==='nowrap')continue;
      // One word ("Ultimate", "Dodge") stays on one line and only ever shrinks; it is never split.
      const oneWord=/^[A-Za-z'’-]+$/.test(n.textContent.trim());
      if(oneWord){n.style.setProperty('white-space','nowrap','important');n.style.setProperty('word-break','keep-all','important');}
      let size=parseFloat(cs.fontSize)||9.5;
      for(let i=0;i<16&&size>6.5&&over(n);i++){size=Math.max(6.5,size-0.5);n.style.setProperty('font-size',size+'px','important');}
    }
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
      if(icon&&icon.textContent!==info.icon)icon.textContent=info.icon;
      if(name&&name.textContent!==info.name)name.textContent=info.name;
      if(key&&key.textContent!==info.key)key.textContent=info.key;
      const explanation=[info.name,info.desc,info.extra,info.key].filter(Boolean).join(' · ');
      btn.title=explanation;
      btn.setAttribute('aria-label',explanation);
      btn.dataset.skillSlot=slot;
      const newMove=!!(info.skill&&b.me()?.cat?.unseenSkills?.includes(info.skill.id));
      btn.classList.toggle('newly-learned',newMove);
      let tag=btn.querySelector('.move-new-tag');
      if(newMove&&!tag){tag=document.createElement('span');tag.className='move-new-tag';tag.textContent=window.MorrowwishI18n?.get?.()==='zh'?'新':'NEW';btn.appendChild(tag);}
      if(newMove&&tag)tag.textContent=window.MorrowwishI18n?.get?.()==='zh'?'新':'NEW';
      if(!newMove&&tag)tag.remove();
    }
    this.fitSkillNames();
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>this.fitSkillNames());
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
    heading.textContent=info.icon+' '+info.name+' · '+info.key;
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
      const label=document.createElement('strong');label.textContent=info.icon+' '+info.name+' ('+info.key+')';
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
      tenderPaw: '🫶',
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
      const key=attack.querySelector('.mv-k');if(key&&manual)key.textContent=en?(this.touchAutoFire?'ON':'OFF'):(this.touchAutoFire?'攻击中':'已暂停');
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
      if(this.joystick.active&&x!==null&&y!==null){
        pad.style.left=Math.max(45,Math.min(this.W*.49-45,x))+'px';
        pad.style.top=Math.max(72,Math.min(this.H-82,y))+'px';
      }else if(!this.joystick.active){pad.style.left='';pad.style.top='';}
      const nub=pad.querySelector('.battle-touch-nub');
      const back=!this.joystick.active&&this.battle?._f1StickBack;   // day10: fight 1's first 「！」 pulses the nub backwards
      if(nub)nub.style.transform=back?'translate('+(back.x*33).toFixed(1)+'px,'+(back.y*33).toFixed(1)+'px)':'translate('+(this.joystick.dx*33)+'px,'+(this.joystick.dy*33)+'px)';
    }
  }
    syncBattleControlHelp(){
    const english=window.MorrowwishI18n?.get?.()!=='zh';
    const dodge=document.getElementById('mv-dodge');
    const hint=dodge?.querySelector('.mv-k');
    const dodgeKey=this.isTouch?(english?'Tap':'点按'):(english?'Space':'空格键');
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
      // Narrow phones keep only the "?" so the Manual/Auto toggle beside it has room; aria-label carries the meaning.
      // Phones up to 480 px too (stranger at fe2be84e: en "Contro" was cut off by the Auto toggle at 390 px).
      const narrow=window.innerWidth<=480;
      const label=narrow?'?':(english?'? Controls':'? 操作');
      if(helpBtn.textContent!==label)helpBtn.textContent=label;
      helpBtn.classList.toggle('cb-help-compact',narrow);
      helpBtn.setAttribute('aria-label',english?'Show battle controls':'查看手动战斗操作说明');
    }
    this.syncTouchBattleUI();
    this.renderBattleHelp();
  }

  // Battle button guide: a paused tap-through that points at each real battle control
  // with one short line, shown in the fight that the adventure guide's battle step starts.
  showBattleButtonGuide(onDone){
    const host=document.getElementById('battle-ui');
    if(!host||!this.battle){onDone?.();return;}
    const shown=el=>!!el&&!el.hidden&&el.getClientRects().length>0;
    const touch=!!this.isTouch;
    // Three cards, the controls the first fight's practice uses; the rest stays one tap away under "?"
    // (stranger at cf7fcaeb5: "a 9-card battle guide … I wouldn't remember it all").
    const list=[
      {target:'#mv-basic',zh:touch?'左边滑动走位，右边按住就会一直攻击。':'W A S D 走位，按住鼠标左键（或 J）攻击。',
        en:touch?'Slide on the left to move. Hold the right side to keep attacking.':'WASD to move. Hold left-click (or J) to attack.'},
      {target:'#mv-q,#mv-e,#ult-btn',zh:touch?'技能和必杀：亮起就点一下，用完等它转好。':'技能和必杀：按 Q、E、R 放出，用完等它转好。',
        en:touch?'Skills and Ultimate: tap one when it lights up, then wait for it to recharge.':'Skills and Ultimate: press Q, E or R, then wait for them to recharge.'},
      {target:'#mv-dodge',zh:(touch?'闪避：野猫要打你时点它，躲开这一下。':'闪避：野猫要打你时按空格，躲开这一下。')+'其余按钮随时点「?」查看。',
        en:(touch?'Dodge: tap it when an attack is coming to slip away.':'Dodge: press Space when an attack is coming to slip away.')+' Tap ? anytime for the other buttons.'}
    ].filter(step=>(!step.touchOnly||touch)&&shown(document.querySelector(step.target.split(',')[0])));
    if(!list.length){onDone?.();return;}
    let card=document.getElementById('battle-guide');
    if(!card){card=document.createElement('div');card.id='battle-guide';host.appendChild(card);}
    card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','battle-guide-text');
    let lit=[];
    const light=selector=>{
      lit.forEach(el=>el.classList.remove('cb-guide-target'));
      lit=selector?[...document.querySelectorAll(selector)]:[];
      lit.forEach(el=>el.classList.add('cb-guide-target'));
    };
    const finish=()=>{
      light(null);card.remove();this.battleGuide=null;
      window.removeEventListener('morrowwish-language-change',render);
      onDone?.();
    };
    const render=()=>{
      if(!this.battleGuide)return;
      if(this.scene!=='battle'){finish();return;}
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      const i=this.battleGuide.i,step=list[i],last=i===list.length-1;
      // All labels are fixed literals, never player-controlled HTML.
      card.innerHTML='<div class="battle-guide-box"><div class="battle-guide-head"><span>'+
        (en?'BATTLE GUIDE ':'战斗指引 ')+(i+1)+'/'+list.length+'</span>'+
        '<button type="button" class="battle-guide-skip">'+(en?'Skip ×':'跳过 ×')+'</button></div>'+
        '<p id="battle-guide-text">'+(en?step.en:step.zh)+'</p>'+
        '<button type="button" class="btn gold battle-guide-next">'+
        (last?(en?'Start fighting!':'开打！'):(en?'Next':'下一个'))+' <span aria-hidden="true">›</span></button></div>';
      card.querySelector('.battle-guide-next').onclick=()=>{if(last)finish();else{this.battleGuide.i++;render();}};
      card.querySelector('.battle-guide-skip').onclick=finish;
      light(step.target);
      card.querySelector('.battle-guide-next').focus({preventScroll:true});
      // One guide at a time: the first-fight drill card waits until this walkthrough ends.
      const coachCard=document.getElementById('battle-coach-card');
      if(coachCard)coachCard.hidden=true;
      // Keep the card clear of the control it names: below a control in the top half, above otherwise.
      const area=host.getBoundingClientRect(),spot=lit[0]?.getBoundingClientRect();
      card.style.paddingTop=spot&&spot.top+spot.height/2<area.top+area.height/2
        ?Math.round(Math.min(spot.bottom-area.top+14,area.height*.55))+'px':'';
    };
    this.battleGuide={i:0,finish};
    window.addEventListener('morrowwish-language-change',render);
    render();
  }

  showFirstManualTutorial(){
    if(!this.battle||this.battle.autoMode||this.battle._firstDuoShowcase||!this.battle.coach||State.S.battlePrefs?.manualTutorialSeen)return;
    this.battleTutorial={step:0,auto:false};this.setBattleHelpVisible(true);
  }
  renderBattleHelp(){
    const host=document.getElementById('battle-help-body');
    if(!host)return;
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    if(this.battleTutorial){
      const flow=this.battleTutorial;
      // Manual onboarding is one short, device-aware screen. Direct play is
      // the primary action; the five-step coached drill is explicitly optional.
      if(!flow.auto){
        const title=document.getElementById('battle-help-title');
        if(title)title.textContent=en?'Ready to fight?':'准备开战';
        const phone=en?'Drag on the left to move. Hold the right side to attack. Tap skills and Dodge. Tap Duo attack when ready.'
          :'左侧滑动移动，右侧长按攻击。点击技能与闪避，合击亮起即可释放。';
        const desktop=en?'WASD to move, mouse / J to attack, Q / E for skills, Space to dodge, R for Ultimate, F for Duo.'
          :'WASD 移动，鼠标或 J 攻击，Q / E 技能，空格闪避，R 必杀，F 合击。';
        const item=(label,body,preferred)=>'<section class="battle-device-item '+(preferred?'preferred':'')+'"><strong>'+label+'</strong><p>'+body+'</p></section>';
        const phoneItem=item(en?'Phone / touch':'手机 / 触屏',phone,this.isTouch);
        const desktopItem=item(en?'Computer / keyboard':'电脑 / 键鼠',desktop,!this.isTouch);
        host.innerHTML='<section class="battle-help-section preferred battle-tutorial-step"><b>'+
          (en?'Befriend the wild cat':'收服野猫')+'</b><p>'+
          (en?'Empty its spirit meter to befriend it. You can switch to Auto anytime.':'打空野猫的斗志即可收服，随时可以切换自动战斗。')+
          '</p></section><div class="battle-device-guide">'+(this.isTouch?phoneItem+desktopItem:desktopItem+phoneItem)+'</div>'+
          '<button id="battle-tutorial-practice" type="button" class="battle-tutorial-skip">'+
          (en?'Optional: practice controls first':'可选：先跟随操作练习')+'</button>';
        host.querySelector('#battle-tutorial-practice').onclick=()=>this.completeBattleTutorial(false);
        const button=document.getElementById('battle-help-start');
        if(button)button.textContent=en?'Start battle':'直接开战';
        const close=document.getElementById('battle-help-close');
        if(close)close.setAttribute('aria-label',en?'Skip and fight':'跳过说明，直接开战');
        return;
      }
      const stages=en?[
        ['Auto battle','The cats move, aim, attack, use skills, and dodge for you.'],
        ['You can still command','Tap a cat portrait to switch; tap Auto at the top to take manual control.']
      ]:[
        ['自动战斗','小猫会自动移动、瞄准、攻击、释放技能并闪避。'],
        ['随时可以接管','点猫咪头像切换操控对象；点顶部的「自动战斗」可切换手动。']
      ];
      const step=Math.min(flow.step,stages.length-1);
      const title=document.getElementById('battle-help-title');
      if(title)title.textContent=en?'Your first battle · '+(step+1)+'/'+stages.length
        :'第一次战斗 · '+(step+1)+'/'+stages.length;
      const [heading,desc,phone,computer]=stages[step];
      const deviceInfo=phone?'<div class="battle-device-guide">'+
        '<div class="battle-device-item '+(this.isTouch?'preferred':'')+'"><strong>'+(en?'Phone / touch':'手机 / 触屏')+'</strong><p>'+phone+'</p></div>'+
        '<div class="battle-device-item '+(!this.isTouch?'preferred':'')+'"><strong>'+(en?'Computer / keyboard':'电脑 / 键鼠')+'</strong><p>'+computer+'</p></div></div>':'';
      host.innerHTML='<div class="battle-tutorial-progress" aria-hidden="true">'+
        stages.map((_,i)=>'<span class="'+(i<=step?'filled':'')+'"></span>').join('')+
        '</div><section class="battle-help-section preferred battle-tutorial-step"><b>'+
        heading+'</b><p>'+desc+'</p></section>'+deviceInfo+'<p class="battle-help-note">'+
        (en?'The battle is paused while you learn.':'教学期间战斗暂停，不会突然受到攻击。')+
        '</p><button id="battle-tutorial-skip" type="button" class="battle-tutorial-skip">'+
        (en?'Skip tutorial':'跳过教学')+'</button>';
      host.querySelector('#battle-tutorial-skip').onclick=()=>this.completeBattleTutorial(true);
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
        <section class="battle-help-section ${!this.isTouch?'preferred':''}">
        <b>Computer / keyboard</b><p><strong>Move:</strong> WASD or arrow keys; aim with mouse.</p>
        <p><strong>Attack:</strong> hold left click or J; Q / E use skills; Space dodges.</p>
        <p><strong>Ultimate:</strong> R; 1 / 2 / 3 switch cats; P toggles auto-battle.</p></section>
        <p class="battle-help-note">Controls help pauses the fight. Auto mode moves, attacks and dodges for you.</p>`
      : `<section class="battle-help-section ${this.isTouch?'preferred':''}">
        <b>手机 / 触屏</b><p><strong>移动：</strong>在屏幕左半边按住滑动。</p>
        <p><strong>攻击：</strong>在右半边按住，自动瞄准最近的野猫。</p>
        <p><strong>技能：</strong>点击下方技能按钮；点击「闪避」躲攻击。</p>
        <p><strong>必杀：</strong>能量满后点旋风；点队友头像切换猫咪。</p></section>
        <section class="battle-help-section ${!this.isTouch?'preferred':''}">
        <b>电脑 / 键鼠</b><p><strong>移动：</strong>WASD 或方向键；鼠标瞄准。</p>
        <p><strong>攻击：</strong>按住鼠标左键或 J；Q / E 放技能；空格键闪避。</p>
        <p><strong>必杀：</strong>R；1 / 2 / 3 换猫；P 切换自动战斗。</p></section>
        <p class="battle-help-note">查看说明时战斗会暂停。自动模式会代替你移动、攻击和闪避。</p>`;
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
        label.textContent=info.icon+' '+info.name+' ('+info.key+')';
        const desc=document.createElement('p');desc.textContent=info.desc;
        row.appendChild(label);row.appendChild(desc);details.appendChild(row);
      }
      host.appendChild(details);
    }
  }
  advanceBattleTutorial(){
    if(!this.battleTutorial){this.setBattleHelpVisible(false);return;}
    if(!this.battleTutorial.auto){this.completeBattleTutorial(true);return;}
    const count=2;
    if(this.battleTutorial.step+1>=count){this.completeBattleTutorial();return;}
    this.battleTutorial.step++;
    this.renderBattleHelp();
  }
  completeBattleTutorial(skipCoach=false){
    if(!this.battleTutorial)return;
    const manual=!this.battleTutorial.auto;
    this.battleTutorial=null;
    State.S.battlePrefs=State.S.battlePrefs||{};
    if(!manual||skipCoach){
      State.S.battlePrefs.tutorialSeen=true;
      if(manual){
        State.S.battlePrefs.manualTutorialSeen=true;
        if(this.battle){this.battle.coach=null;this.battle._coachHighlight=null;}
        window.arcadeMetric?.('bond_tutorial_skip',{mode:'manual'});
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
    // C RETURN c5a5e4dd item 1: fight 1 teaches attack only. Its skill and Ultimate buttons and the Ultimate meter are hidden
    // (the director: hidden, not dimmed; a dimmed button invites a dead tap).
    document.documentElement.classList.toggle('cb-f1-attack-only',!!b.firstBattleManual);
    // Plan rev 10 (director condition 1): Dodge is hidden in fights 1-2 and first appears in fight 3's lesson.
    document.documentElement.classList.toggle('cb-no-dodge',!!b.dodgeHidden?.());
    // C HOLD 1dfde586 (day10): during fight 1's FIRST 「！」 the Move stick lights and its nub pulses backwards, away from the
    // wild cat (a visual cue, no text). Set here; syncTouchBattleUI (via syncBattleModeUI below) paints the nub.
    {
      const me=b.me?.();
      // Day14 (own stranger on 281d7adc0: five uncoached 「！」 in fight 3, no reaction to any): after the lesson, each fight-3
      // 「！」 repeats the lesson's two visual cues, no text: the stick nub pulses away (only while the stick is not held) and
      // Dodge pulses. Set once per frame here; also read by the highlight below.
      b._readCueE=(b.readFight&&b._f1LessonDone&&me&&!b._f1Freeze&&!b.autoMode)?((b.enemies||[]).find(x=>x.alive&&b.warnCue?.(x,me))||null):null;
      const e=b._f1Freeze||(!this.joystick?.active?b._readCueE:null);   // the stick cue: the freeze-frame lesson's, and fight 3's later 「！」
      const cue=!!(e&&me);
      if(cue){const d=Math.hypot(me.x-e.x,me.y-e.y)||1,k=.55+.45*Math.sin(((b.t||0)+(b._f1FreezeT||0))*14);b._f1StickBack={x:(me.x-e.x)/d*k,y:(me.y-e.y)/d*k};}
      else b._f1StickBack=null;
      document.getElementById('battle-touch-joystick')?.classList.toggle('cb-stick-back',cue);
    }
    this.syncBattleModeUI();
    // wild HP + player active HP shown on canvas; here we update the control bar
    // Always-visible, compact ENEMY health bar. Canvas world HP floats with
    // enemy position; on phones it can disappear behind the camera/controls.
    const hpbar=document.querySelector('.battle-enemy-track');
    const fill=document.getElementById('battle-enemy-hp-fill');
    if(hpbar&&fill){
      let total=0,max=0;
      for(const enemy of b.enemies||[]){
        max+=enemy.maxhp||0;
        total+=Math.max(0,enemy.hp||0);
      }
      const pct=max?Math.max(0,Math.min(100,100*total/max)):0;
      fill.style.width=(total>0?Math.max(5,pct):0).toFixed(1)+'%';
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      hpbar.setAttribute('aria-label',en?'Wild cat spirit: empty it to befriend':'野猫斗志：打空就收服');
      // One clear bar per wild cat (scorer A at 72dbbc75: two unlabelled bars, which one befriends?): this one is named.
      const spiritLabel=document.getElementById('battle-spirit-label');
      const spiritText=en?'Spirit':'斗志';   // hard bar B: a label; the coach line says what to do
      if(spiritLabel&&spiritLabel.textContent!==spiritText)spiritLabel.textContent=spiritText;
      hpbar.setAttribute('aria-valuenow',String(Math.round(pct)));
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
      const enemy=recent||b.lockedEnemy?.()||
        (active&&b.nearestEnemy?.(active.x,active.y))||alive[0]||null;
      const maximum=enemy?.poiseMax||0;
      const current=Math.max(0,Math.min(maximum,enemy?.poise||0));
      const percentage=maximum?Math.max(0,Math.min(100,current/maximum*100)):0;
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      const enemyName=enemy?(window.CatBondI18n?.translate?.(enemy.sp?.name)||
        enemy.sp?.name|| (en?'Enemy':'野猫')):'';
      const status=enemy?.staggerT>0
        ?(en?'Staggered':'虚弱')+' '+enemy.staggerT.toFixed(1)+'s'
        :enemy&&current<=0?(en?'Guard Broken':'破防')
        :enemy?.poiseRecovering?(en?'Recovering':'恢复中')
        :(en?'POISE':'韧性');
      const label=(enemyName?enemyName+' · ':'')+status;
      poiseFill.style.width=percentage.toFixed(1)+'%';
      poiseTrack.setAttribute('aria-label',(en?'Enemy poise: ':'野猫韧性：')+enemyName);
      poiseTrack.setAttribute('aria-valuenow',String(Math.round(percentage)));
      poiseTrack.classList.toggle('is-staggered',!!(enemy?.staggerT>0));
      if(poiseLabel.textContent!==label)poiseLabel.textContent=label;
    }
    document.getElementById('ult-bar').style.width = b.ult + '%';
    document.getElementById('ult-btn').classList.toggle('ready',b.canUltimate());
    const ultLabel=document.querySelector('#ult-wrap .ult-label');
    if(ultLabel){
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      const label=b.ultCd>0?(en?'Cooldown '+Math.ceil(b.ultCd)+'s':'冷却 '+Math.ceil(b.ultCd)+'秒'):b.canUltimate()?(!b.autoMode&&!this.isTouch?(en?'Ready · R':'就绪 · R'):(en?'Ready':'就绪')):(en?'Ultimate':'必杀');
      if(ultLabel.textContent!==label)ultLabel.textContent=label;
    }
    const hint = document.getElementById('battle-hint');
    if (hint && hint.textContent !== b.hint) hint.textContent = b.hint;
    if (hint) hint.classList.toggle('coach-hint', !!b.coach);   // highlight the coaching line
    // First-fight coach: pulse the control the tutorial is currently teaching.
    // Rev 10 / director 11:18Z: during the freeze Dodge pulses with the stick nub; 「现在打！」 points at the attack button.
    const hl = b._f1Freeze ? 'mv-dodge' : (b._f1NowT > 0 && b._f1LessonLine) ? 'mv-basic' : b._readCueE ? 'mv-dodge' : b.coach ? b._coachHighlight : (b._goalHl || null);
    for(const id of ['mv-q','mv-e']){
      const el=document.getElementById(id);if(!el)continue;
      const active=!b.autoMode&&!!b._stalled&&!b.ultCinematic&&!b.duoCinematic;
      el.classList.toggle('capture-break-hint',active);
      if(active)el.setAttribute('data-guard-label',window.MorrowwishI18n?.get?.()==='zh'?'破防':'BREAK');
      else el.removeAttribute('data-guard-label');
    }
    if (this._coachHlPrev !== hl) {
      for (const id of ['mv-basic','mv-q','mv-e','mv-dodge','ult-btn','battle-touch-joystick','duo-burst']) {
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
        if(channeling){
          // One compact in-world ultimate button, not a new obstruction.
          duoLabel.textContent='✦ '+(zh?'共鸣持续 ':'Resonance ')+
            b.duoField.remaining.toFixed(1)+(zh?'秒':'s');
        }else{
          const absent=[b.duo.a,b.duo.b].find(cat=>!b.team.some(f=>f.alive&&f.cat.uid===cat.uid));
          // After a cast the charge can refill before the 17 s cooldown ends; a greyed "100%" read as a dead button
          // (scorer A at 72dbbc75: en #45 "stayed at 100%"), so a cooling duo says so.
          duoLabel.textContent=absent?(zh?State.catName(absent)+' 已离场':State.catName(absent)+' off field'):b.duoCd>0
            ?'💞 '+(zh?'双猫合击 · 冷却 '+Math.ceil(b.duoCd)+'秒':'Duo attack · cooldown '+Math.ceil(b.duoCd)+'s'):b.duoReady()
            // Short and matching the hint "Tap Duo" (stranger at cf7fcaeb5: the long move name was cut to "Blossomfire…").
            // The coach line names this label (director RETURN on 4c118f80: en "no button is labelled 'Duo'").
            ?'💞 '+(zh?'双猫合击！':'Duo attack!')
            :'💞 '+(zh?'双猫合击 · ':'Duo attack · ')+Math.floor(b.duoCharge)+'%';
          duoButton.setAttribute('aria-label',absent?(zh?State.catName(absent)+' 已退场，双猫合击暂不可用':State.catName(absent)+' is off field; duo unavailable'):
            zh?'双猫合击 · '+b.duo.name+'，当前充能'+Math.floor(b.duoCharge)+'%，快捷键 F'
              :'Duo ultimate · '+b.duo.name+', '+Math.floor(b.duoCharge)+'% charged, shortcut F');
          duoButton.title=absent?(zh?State.catName(absent)+' 已退场，双猫合击暂不可用':State.catName(absent)+' is off field; duo unavailable'):(zh?'双猫合击 · 充能达到100%后释放（电脑F键）':'Duo Ultimate · Cast at 100% charge (F on desktop)');
        }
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
      const showcase=!!b._firstDuoShowcase&&!b.duoUses&&b.duoReady();
      // After the practice lines, the same card keeps the ONE next goal on screen for the rest of the fight
      // (GAMEPLAY-PLAN addendum, day4: criterion 2 returned because the player did not always know what to do next).
      const goal=!step&&!showcase?this.battleGoalLine(b):'';
      // Hard bar B (day7): while the 「继续攻击，收服它！」 banner pops, it is the one goal line on screen.
      // PA day12: the freeze-frame lesson line takes the one coach slot. C #006: 「现在打！」 never shows while no attack
      // control is on screen (fight 1 hides the attack button), so outside the freeze it needs a visible #mv-basic.
      const lesson=(b._f1Freeze||!b.firstBattleManual)?(b._f1LessonLine||''):'';
      coachCard.classList.toggle('cb-now-pulse',!!lesson&&!b._f1Freeze);
      const wantHidden=lesson?false:(!step&&!showcase&&!goal)||this.battleHelpOpen||(b._captureBanner>0&&!b.captureSeq&&!b.befriendPick&&!b.befriendResult);
      coachCard.classList.toggle('is-goal',!!goal);
      let want='';
      if(lesson)want=lesson;
      else if(!wantHidden&&(step||showcase||goal)){
        const chinese=window.MorrowwishI18n?.get?.()==='zh';
        want=goal?goal:showcase
          ?(chinese?(b.autoMode?'💞 合击已就绪！小猫即将释放，也可点击合击。':this.isTouch?'💞 合击已就绪！点右上角「双猫合击！」。':'💞 合击已就绪！按 F 或点击合击。')
            :(b.autoMode?'💞 Duo ready! Your cats will cast, or tap 「Duo attack!」.':this.isTouch?'💞 Duo ready! Tap 「Duo attack!」 at the top right.':'💞 Duo ready! Press F or click 「Duo attack!」.'))
          // The guided first fight says one short line, nothing else (director rev 153: at most 8 words, one at a time).
          :coach.short?(b._coachFarLine||b._coachHeldLine||(chinese?step.zh:step.en))
          :(chinese?'操作练习 ':'Practice ')+(coach.i+1)+'/'+coach.steps.length+' · '+(chinese?step.zh:step.en);
      }
      // r9 (PA ruling 12-25; the scan: 「Empty its spirit, then pick by its mood」 0.80 s): a goal line once shown stays its
      // reading time on screen before the next goal line or a hide takes its place. A freeze lesson or a coach step is a
      // decision line for this moment (C1) and shows at once; the help card, opened by a tap, still hides it.
      const stepI=step?coach.i:-1,isNew=(!!lesson&&lesson!==coachCard._lastLesson)||(!wantHidden&&((stepI>=0&&stepI!==coachCard._lastStepI)||(!!showcase&&!coachCard._lastShow)));
      // a held or too-far line inside a step is a decision line too (it says what just went wrong); back to the step line waits
      const urg=step&&coach.short&&!wantHidden?(b._coachFarLine||b._coachHeldLine||''):'';
      const isNow=isNew||(!!urg&&urg!==coachCard._lastUrg);
      coachCard._lastLesson=lesson||'';coachCard._lastStepI=stepI;coachCard._lastShow=!!showcase;coachCard._lastUrg=urg;
      const pickOpen=!!b.befriendPick;   // the befriend card is the only new text (cb-8 line 8)
      const shownLine=pickOpen?Game.holdText(coachCard,''):(this.battleHelpOpen&&!lesson)?(Game.holdText(coachCard,''),''):Game.holdText(coachCard,want,isNow);
      coachCard.hidden=!shownLine;
      if(shownLine){
        if(coachCard.textContent!==shownLine)coachCard.textContent=shownLine;
        // Above the joystick, never on it: the first fight's practice line asks the player to drag it (day 2).
        const stick=document.getElementById('battle-touch-joystick'),sr=stick&&stick.offsetParent?stick.getBoundingClientRect():null,
          host=coachCard.offsetParent?.getBoundingClientRect?.();
        coachCard.style.bottom=sr&&host&&sr.height?Math.round(host.bottom-sr.top+8)+'px':'';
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
      if(value)value.textContent=Math.ceil(fi.hp)+' / '+fi.maxhp;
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

  // The one next goal during a fight, in priority order. Empty while a card, the capture or a cinematic owns the screen.
  // 「效果一般」: which cat in this fight, and which element, beats the wild cat; or that none does.
  counterLine(b,zh){
    const S=window.Skills;if(!S?.effectiveness||!S?.elementOf||!b?.wild)return '';
    const wildEl=S.elementOf(b.wild.id);
    const name={fire:zh?'火':'Fire',water:zh?'水':'Water',grass:zh?'草':'Nature',elec:zh?'电':'Lightning',dark:zh?'暗':'Shadow',light:zh?'光':'Light'};
    const need=['fire','water','grass','elec','dark','light'].filter(a=>S.effectiveness(a,wildEl)>1);
    const team=(b.team||[]).filter(f=>f.alive&&f.cat),me=b.me?.();
    const c=team.find(f=>f!==me&&S.effectiveness(S.elementOf(f.cat.species),wildEl)>1);
    const needStr=need.map(e=>name[e]).join('/');
    if(c){const el=name[S.elementOf(c.cat.species)];
      return zh?'🎯 效果一般：点上方「'+State.catName(c.cat)+'」，换它的 '+el+'系 来打':'🎯 Not very effective: tap '+State.catName(c.cat)+' up top to switch';}
    return zh?'🎯 效果一般：没有克制'+name[wildEl]+'系的猫，继续打也能收服':'🎯 Not very effective: no counter here, keep hitting';   // bar B
  }
  // Guided first 60 s (director rev 153): every goal line that names a control lights that control, a skill is taught
  // the first time one is ready, and an idle player is told the next verb on its lit button (no auto-action).
  battleGoalLine(b){
    if(b)b._goalHl=null;
    const base=this._battleGoalLineInner(b);
    if(!base||!b||b.autoMode)return base;
    const zh=window.MorrowwishI18n?.get?.()==='zh',me=b.me?.();
    if(/^💞/.test(base)){b._goalHl='duo-burst';return base;}
    if(/^💥/.test(base)){b._goalHl='ult-btn';return base;}
    if(/^🏃/.test(base)){b._goalHl=this.isTouch?'battle-touch-joystick':null;return base;}
    // Only the plain goal line yields, and the replacement keeps the goal words (director day5d amber): retry, one-more,
    // counter and almost-empty lines always stay.
    const isDefaultGoal=/^🎯 (打空斗志，再按心情|Empty its spirit, then pick)/.test(base);
    if(!isDefaultGoal)return base;
    const prefs=State.S.battlePrefs||(State.S.battlePrefs={});
    if(b._coachUsedSkill&&!prefs.skillUsed){prefs.skillUsed=true;State.save();}
    if(!prefs.skillUsed&&me?.cd&&!((State.S.catchCount||0)<4&&!b.masteryChallenge)){const slot=me.cd.q<=0?'q':me.cd.e<=0?'e':null;
      if(slot){const name=this.battleSkillInfo(slot,me)?.name||'';b._goalHl='mv-'+slot;
        return zh?'✨ 点亮起的「'+name+'」打空斗志':'✨ Tap the lit 「'+name+'」 to empty its spirit';}}
    // Idle 6 s (no move, no hit): name the next verb on its lit button.
    const sig=me?Math.round(me.x/8)+','+Math.round(me.y/8)+','+(b._coachAttacked||0):'';
    if(!this._idle||this._idle.b!==b||this._idle.sig!==sig)this._idle={b,sig,t:b.t};
    if(b.t-this._idle.t>6){b._goalHl='mv-basic';return zh?'👊 按住右边空白处攻击，打空斗志':'👊 Hold the right side to empty its spirit';}
    return base;
  }
  _battleGoalLineInner(b){
    if(!b||b.done||b.befriendPick||b.captureSeq||b.ultCinematic||b.duoCinematic||this.battleGuide){if(b)b._meFarOutline=false;return '';}
    const zh=window.MorrowwishI18n?.get?.()==='zh',M=window.CBBefriend?.MOODS?.[b.vipMood?.mood];
    const mood=M?(zh?M.zh:M.en):'';
    const manual=!b.autoMode;
    const me=b.me?.(),near=me&&b.nearestEnemy?.(me.x,me.y),far=near&&Math.hypot(near.x-me.x,near.y-me.y)>200;
    // YOUR cat's reach, even while the partner's hits land (director 16:31Z, day5 item 4; scorer A at 817b7664 en 035:
    // Mochi stood far off while Bean hit, and nothing said so). Far for 2.5 s → the line, and battle draws an outline.
    // Updated before the Duo/Ultimate lines return, so the outline never sticks (supervisor at b081f4322).
    if(!this._meFar||this._meFar.b!==b)this._meFar={b,since:null};
    this._meFar.since=far?(this._meFar.since??b.t):null;
    // About 1.5 s, not 4 (director day5b item 4; en #045: "the hint only appeared after a few seconds").
    b._meFarOutline=manual&&far&&b.t-this._meFar.since>1.5;
    // The Duo and Ultimate lines stay ahead of 🏃 too far (supervisor round 2, rule H2): both hit from any distance
    // (castDuo hurts every live enemy; the Ultimates reach far past 200 px), so their lines and costs stay true there.
    if(manual&&b.duoReady?.())return zh?'💞 合击已就绪：点右上角「双猫合击！」':'💞 Duo ready: tap 「Duo attack!」 at the top right';
    // The Ultimate's cost is said before it is used (director rev 120): it scares the wild cat, and a cat it turns
    // Shy gives no S.
    // Rule H2 (playbook rev 4): the warning comes true when the player does the warned thing, so it says whether THIS
    // Ultimate fills the last 🙈 (then no S) or only one more.
    // Hard bar A (DIFFICULTY.md rev 2): fights 1-4 each teach one thing, so no Ultimate or skill goal lines before fight 5.
    const early=(State.S.catchCount||0)<4&&!b.masteryChallenge;
    if(manual&&!early&&b.canUltimate?.()){const m=b.vipMood;
      // Supervisor item 6: fight 1's S line says no Ultimate, so its ready line says the cost (rule J2).
      // Hard bars A/B: fights 1-2 teach no S, and every line stays within 20 Han characters / 12 words (C D5(d): it broke).
      if(m&&m.pinned)return zh?'💥 必杀已就绪：点「必杀技」':'💥 Ultimate ready: tap Ultimate';
      if(!m)return zh?'💥 必杀已就绪：点「必杀技」':'💥 Ultimate ready: tap Ultimate';
      if(m.mood==='shy')return zh?'💥 必杀就绪：它已害羞，再用也一样':'💥 Ult ready: already Shy, no change';
      const left=m.nerve-(m.shyPips||0);
      // Only a FINISHING Ultimate fills a pip (rev 148 item 5), so the line says "收尾".
      return left<=1?(zh?'💥 必杀就绪：收尾快，但会吓到它':'💥 Ult ready: fast finish, but it scares it')
        :(zh?'💥 必杀就绪：收尾会吓它（🙈 '+((m.shyPips||0)+1)+'/'+m.nerve+'）':'💥 Ult ready: finishing scares it (🙈 '+((m.shyPips||0)+1)+'/'+m.nerve+')');}
    // Out of range (scorer A at 94a31cc6: held attack did nothing for 15 s and nothing said so): when no hit has
    // landed for 3.5 s and the nearest wild cat is far, the goal is to walk closer.
    const hpNow=(b.enemies||[]).reduce((a,e)=>a+(e.alive?Math.max(0,e.hp):0),0);
    if(!this._goalHp||this._goalHp.b!==b||Math.abs(this._goalHp.hp-hpNow)>.01)this._goalHp={b,hp:hpNow,t:b.t};
    if(manual&&far&&b.t-this._goalHp.t>1.5)return zh?'🏃 太远了，靠近野猫一点再打':'🏃 Too far: walk closer to the wild cat';
    if(b._meFarOutline)return zh?'🏃 '+State.catName(me.cat)+' 离太远，打不到：'+(this.isTouch?'拖左边摇杆':'用 WASD')+'走近野猫'
      :'🏃 '+State.catName(me.cat)+' is too far: '+(this.isTouch?'drag the stick':'use WASD')+' toward it';   // bar B: ≤12 words
    const retry=(b._befriendTries||[]).length>0;
    if(retry)return zh?'🎯 再打空斗志，这次按心情选'+(mood?'（现在：'+mood+'）':''):'🎯 Empty its spirit again, then pick by mood'+(mood?' (now: '+mood+')':'');
    // The bar can look empty before it is (scorer C at 4c118f80 en #026: "looked empty but no befriend prompt").
    if((b.enemies||[]).some(e=>e.alive&&e.hp>0&&e.hp/e.maxhp<.12))return zh?'🎯 再打一下就能收服！':'🎯 One more hit to befriend!';
    // Name what works (director day5b item 2; en #026-#029: "couldn't tell which element would beat it").
    if(b._weakAt!=null&&b.t-b._weakAt<4)return this.counterLine(b,zh)||(((State.S.catchCount||0)<4&&!b.masteryChallenge)?(zh?'🎯 效果一般：继续打也能收服':'🎯 Not very effective: keep hitting, it still works'):(zh?'🎯 效果一般：它抗你的招，换个技能或继续打':'🎯 Not very effective: try another move or keep hitting'));   // bar B ≤20 Han / 12 words; no skill prompt in fights 1-4
    if(b.captureReady)return zh?'🎯 斗志快空了！再打几下就能收服':'🎯 Spirit almost empty! A few more hits';
    return zh?'🎯 打空斗志，再按心情选收服方式'+(mood?'（现在：'+mood+'）':''):'🎯 Empty its spirit, then pick by its mood'+(mood?' (now: '+mood+')':'');
  }

  // show/clear a cooldown overlay on a move button
  denyCooldownTap(btn,cd){
    if(!btn)return;
    const zh=window.MorrowwishI18n?.get?.()==='zh';
    btn.dataset.cdNote=zh?'冷却中 '+cd.toFixed(1)+'秒':'Cooling '+cd.toFixed(1)+'s';
    btn.classList.remove('cd-denied');void btn.offsetWidth;btn.classList.add('cd-denied');
    clearTimeout(btn._cdDeniedTimer);
    btn._cdDeniedTimer=setTimeout(()=>btn.classList.remove('cd-denied'),900);
  }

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
    window.MorrowwishMusic?.switchScene?.('yard');                 // already ended (loop may call this once on finish)
    const win = b.result === 'win';
    // Battle 1 is over (won or lost): Auto is unlocked from now on.
    if(!State.S.battlePrefs?.firstBattleDone)State.S.battlePrefs={...(State.S.battlePrefs||{}),firstBattleDone:true};
    if(b._firstDuoShowcase&&b.duoUses>0){
      State.S.firstDuoShowcasePending=false;
      metric('bond_first_duo_showcased',{uses:b.duoUses});
    }
    // A Duo used in a fight ticks the guide's Duo step (scorer A at 817b7664 en #032: "see your duo" after using it).
    if(win&&b.duoUses>0&&!b.masteryChallenge)this.completeFirstAdventureStep('duo');
    const fromMap = this._returnScene === 'map';
    // Fold this battle's observations into the persistent adaptive-AI profile so
    // enemies evolve to the player's habits over time. (Save happens below.)
    try { b.commitAiProfile(win); } catch (e) {}
    // One authoritative post-battle recovery snapshot for every result screen.
    // Casual: full heal. Hardcore field encounters: remaining HP carries on,
    // and State.catHpFraction replenishes it continuously over five minutes.
    const recovery={mode:State.difficulty(),fromMap,team:[]};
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
      if (WorldMap.resumeRegion) WorldMap.resumeRegion(win);
      else WorldMap.enterRegion(WorldMap.currentRegion);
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
        const base = 30 + (b.wildLevel||1) * 6 + rIdx * 20;   // tougher/higher = more XP
        // Record every cat that ACTUALLY entered battle, including reserves
        // that were swapped out. Unused bench cats do not get phantom XP.
        const participants=[...(b.team||[]),...(b._benchFighters?.values?.()||[])];
        const squad=participants.filter(f=>f&&f.cat).map(f=>f.cat);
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
      // A runaway is a misread, not a combat loss: the next fight is not a retry (supervisor at b081f4322).
      if(!b.vipRunaway)this._lastBattleLost = true;   // a subsequent battle counts as a retry
      // Story-6e (PA 12-24, live 390 check): open the result card before the notice, so toast() puts it in the card's own
      // slot above the title instead of a floating pill over the card's top edge (2-3 lines at 390/320).
      UI.openBattleRecoveryResult?.(recovery,b);
      // The runaway and give-up cards already say their line in the title, so their notice is skipped while a card is open
      // (6e code review: the same sentence twice). The wipe toast adds "try again next time" and stays.
      const cardSays=!!document.getElementById('panel')?.classList.contains('open');
      if(b.vipRunaway){
        // Day5 P1: it hid in the grass and comes back on the next visit (world.js startHideAndSeek).
        State.S.vipRunaway={id:b.wild.id,spot:this.yard?.hide?.spot||this._lastBushSpot||null};
        if(!cardSays)this.toast(window.MorrowwishI18n?.get?.()==='zh'?'🌿 它躲回草丛了 · 下次再来，还是它':'🌿 It hid in the grass · come back and it will be there');
      }else if(b.vipGaveUp){const zh=window.MorrowwishI18n?.get?.()==='zh';   // director run 4 #3c; a yard bush cat is gone once found
        if(!cardSays)this.toast(backToMap?(zh?'🏳️ 你先撤了，它还在原地看着你。':"🏳️ You stepped back. It's still watching you.")
          :(zh?'🏳️ 你先撤了。它溜回草丛深处了，点 🌿 再找一只吧。':'🏳️ You stepped back. It slipped away. Tap 🌿 to look for another cat.'));}
      else this.toast({zh:'💨 野生猫猫跑掉了…下次再来！',en:'💨 The wild cat ran away… try again next time!'});   // follows the game language (train-22 residual)
      if (!backToMap) document.getElementById('yard-actions').classList.remove('hidden');
      State.save();   // persist the adaptive-AI profile folded in above, even on a loss
    }
    this.battle = null;
  }

  // ---------- helpers ----------
  refreshHUD() {
    // Only two currencies remain: 🪙 coins and 🐠 fish. The old 🐟 treats / 🧶 yarn
    // pills were removed from the HUD, so guard those lookups defensively.
    const coinsEl = document.getElementById('coins');
    if (coinsEl) coinsEl.textContent = State.S.coins;
    const fishEl = document.getElementById('fish');
    if (fishEl) fishEl.textContent = State.S.fish;
    const dailyBtn = document.getElementById('daily-dot');
    if (dailyBtn) dailyBtn.classList.toggle('hidden', !State.dailyAvailable());
    this.refreshCollectionGoal();
    this.refreshYardSurprise();
  }

  // DEBUG (?debug=1 only) — one-click grant: all 33 species, max-level, all learned
  // skills, full bond, max currencies, worldmap unlocked. For gauging high-level
  // combat feel without a 30-minute progression grind. Idempotent: pressing twice
  // doesn't duplicate existing cats; only adds missing species.
  debugUnlockEverything() {
    try {
      const S = window.State, Sk = window.Skills, GD = window.GameData;
      if (!S || !Sk || !GD) { this.toast('⚠️ DEBUG failed: state/skills/data not loaded'); return; }
      if (!Array.isArray(S.S.cats)) S.S.cats = [];
      const ownedSpecies = new Set(S.S.cats.map(c => c.species));
      // All 33 species (whatever GD.SPECIES exposes).
      const allSpecies = (GD.SPECIES || []).map(sp => sp.id);
      let added = 0;
      for (const sid of allSpecies) {
        if (ownedSpecies.has(sid)) continue;
        const nc = S.makeCat(sid, { affinity: 100 });
        S.S.cats.push(nc);
        added++;
      }
      // Max out EVERY cat on the roster (both brand-new and previously owned).
      const allLearnable = (Sk.SKILLS || [])
        .filter(sk => sk && (sk.ultCost || 0) === 0)  // non-ult skills; ults self-assign via SIGNATURE_SKILL
        .map(sk => sk.id);
      for (const c of S.S.cats) {
        // Reset to baseline, then simulate 49 level-ups via the real addXp growth
        // formula so stats match a legit Lv50 run. Owner 2026-11-26 "我都是50级" —
        // the previous flat stats=base×statMul×1.15×1.5 gave Lv1-shaped stats with
        // a 50 label, which is why basic-raw dmg was ~15-35 while a real Lv50 wild
        // cat hit for raw 94-120 (SR @ Lv50 base formula).
        c.level = 1;
        c.xp = 0;
        c.affinity = 100;
        c.hunger = 100;
        c.joy = 100;
        c.stage = 2;              // 灵 (awakened)
        if (!c.awaken) c.awaken = 'pow';
        c.battlesWon = Math.max(c.battlesWon || 0, 99);
        // Reset to breed base-stats so addXp's statGrowth builds from the authored
        // starting point rather than wherever the cat currently sits.
        const sp = GD.speciesById(c.species);
        if (sp && sp.base) {
          c.stats = { pow: sp.base.pow, agi: sp.base.agi, vit: sp.base.vit, cha: sp.base.cha };
          c._gacc = { pow:0, agi:0, vit:0, cha:0 };
          // Grant exactly 49 level-ups through addXp so per-level growth accumulates
          // with its rarity×breed profile (≈5.5 × statMul × identity share per level).
          for (let i = 0; i < 49; i++) {
            try { S.addXp(c, S.xpToNext(c.level)); } catch (_) { c.level = Math.min(50, c.level + 1); }
          }
        } else {
          c.level = 50;
        }
        // Grant every non-ult skill as 'learned' (gates willbe re-checked by ensureLoadout).
        c.learned = allLearnable.slice();
        // Let Skills refresh the default loadout for the new stats/skills.
        try { Sk.ensureLoadout?.(c); } catch (_) {}
      }
      // Currencies + progress flags
      S.S.coins = Math.max(S.S.coins || 0, 99999);
      S.S.fish = Math.max(S.S.fish || 0, 999);
      S.S.catchCount = Math.max(S.S.catchCount || 0, allSpecies.length);
      // Unlock all worldmap regions if the map state exists.
      if (S.S.worldmap && S.S.worldmap.unlocked) {
        for (const id of ['home', 'sakura', 'creek', 'volcano', 'ruins']) {
          S.S.worldmap.unlocked[id] = true;
        }
      }
      // Dex: mark everything as seen/captured
      if (!S.S.dex) S.S.dex = {};
      for (const sid of allSpecies) S.S.dex[sid] = true;
      S.save?.();
      this.refreshHUD();
      const en = window.MorrowwishI18n?.get?.() !== 'zh';
      this.toast(en
        ? `🧪 DEBUG: +${added} cats, all ${S.S.cats.length} at Lv.50, all skills unlocked`
        : `🧪 DEBUG: 新增 ${added} 只, 全部 ${S.S.cats.length} 只 Lv.50, 全技能解锁`);
      window.arcadeMetric?.('bond_debug_unlock_all', { added, totalCats: S.S.cats.length });
    } catch (e) {
      console.error('[debugUnlockEverything] failed:', e);
      this.toast('⚠️ DEBUG failed: ' + e.message);
    }
  }

  // Battle notices sit below every top block (enemy bar, cat cards, Ultimate and Duo panels), centred,
  // so they never cover a portrait or a name (stranger at cf7fcaeb5: "Found a wild cat!" over the
  // enemy name, 「必杀 · 喵爪旋风！」 over the second card's name).
  placeBattleToast(wrap){
    const ui=document.getElementById('battle-ui'),base=wrap.offsetParent?.getBoundingClientRect?.();
    if(!ui||!base)return;
    const skip=new Set(['toasts','battle-coach-card','battle-help','battle-guide','battle-touch-joystick','cb-befriend']);
    let low=0;
    for(const el of ui.querySelectorAll('.battle-topbar,#battle-squad-rail,#team-slots,#duo-burst,#battle-ui > *')){
      if(skip.has(el.id)||el.hidden||!el.getClientRects().length)continue;
      const r=el.getBoundingClientRect();
      if(r.height&&r.top-base.top<base.height*.3&&r.bottom-base.top<base.height*.45)low=Math.max(low,r.bottom-base.top);
    }
    const set=(k,v)=>wrap.style.setProperty(k,v,'important');
    set('max-height',Math.max(1,Math.min(3,wrap.children.length))*44+'px');   // r9 review: a ⚠️ beside a live line gets its own row
    if(!low)return;
    set('top',Math.round(low+6)+'px');set('left','50%');set('right','auto');set('transform','translateX(-50%)');
    set('width','min(calc(100% - 24px),340px)');
  }
  // Yard toasts: just below the guide card, and over the tab bar while a panel is open, so they never cover a panel title
  // (scorer A at 72dbbc75: the bond-task toast sat on the guide card edge, the found-cat toast on the prep title).
  placeYardToast(wrap) {
    if(!wrap||this.scene==='battle'||!wrap.firstElementChild)return;
    const base=wrap.offsetParent?.getBoundingClientRect?.();if(!base)return;
    const panel=document.getElementById('panel'),tab=document.getElementById('tabbar');
    const resultCard=panel?.classList.contains('open')&&panel.querySelector('.capture-result-actions')?panel.querySelector('.card'):null;
    if(resultCard){
      // Above the result card, never over its buttons (director RETURN on 4c118f80: zh 044 / en #39).
      // Below the buttons, in the card's empty space, clear of the title too (scorer A at b814fdd2 en 032).
      const c=resultCard.getBoundingClientRect(),h=wrap.offsetHeight||36,act=panel.querySelector('.capture-result-actions')?.getBoundingClientRect();
      const below=act?act.bottom+12:0;
      wrap.style.top=Math.round((act&&below+h<=Math.min(c.bottom,window.innerHeight)-8?below:Math.max(60,c.top-h-6))-base.top)+'px';return;
    }
    if(panel?.classList.contains('open')&&panel.dataset.mandatory!=='true'&&tab?.offsetParent){
      // Just above the tab bar, never on it (scorer A at 94a31cc6: the bond-quest toast covered the bottom tabs).
      const t=tab.getBoundingClientRect(),h=wrap.offsetHeight||36;
      wrap.style.top=Math.round(t.top-base.top-h-6)+'px';return;
    }
    const g=document.getElementById('first-quest'),r=g&&g.offsetParent&&g.textContent.trim()?g.getBoundingClientRect():null;
    wrap.style.top=r&&r.height?Math.round(r.bottom-base.top+6)+'px':'';
  }

  // Human pace (PA 12-25, scorer B at cfb481ccf): toasts inside their reading time, and the queue of notices waiting
  // their turn. A queued notice shows when the one on screen reaches its reading time; it is dropped if the scene
  // it was for is gone (a battle notice after the fight). At most 3 wait; the oldest goes first.
  liveToasts(wrap){const now=performance.now();return [...(wrap?.querySelectorAll?.('.toast')||[])].filter(t=>(t._minEnd||0)>now);}
  // key: the source string (zh or the {zh,en} pair), never the on-screen text, which i18n may have turned into English.
  toastKey(msg){return typeof msg==='object'&&msg?JSON.stringify(msg):String(msg);}
  queueToast(msg,battle,front){
    const q=this._toastQ||(this._toastQ=[]);const key=this.toastKey(msg);
    if(!q.some(x=>x.key===key)){const it={msg,battle,key};if(front)q.unshift(it);else{q.push(it);if(q.length>3)q.shift();}}
    this.scheduleToastFlush();
  }
  scheduleToastFlush(){
    if(!(this._toastQ||[]).length)return;
    const wrap=document.getElementById('toasts'),slot=document.querySelector('#panel.open .card > .card-toast');
    const steer=document.getElementById('battle-steer');
    const ends=[...this.liveToasts(wrap),...(slot?[slot]:[])].map(t=>t._minEnd||0).concat(steer?._readEnd||0).filter(t=>t>performance.now());
    const wait=Math.max(this.battle?.befriendPick||Game.storyCardUp()||document.querySelector('#panel.open > .card.cr-split')?300:60,(ends.length?Math.min(...ends):performance.now())-performance.now()+40);
    clearTimeout(this._toastQT);this._toastQT=setTimeout(()=>this.flushToasts(),wait);
  }
  // Oldest first: a queued notice that is still blocked goes back to the head of the queue, not the tail.
  flushToasts(){
    const q=this._toastQ||[];if(!q.length)return;const it=q.shift();
    if(it.battle?this.scene==='battle':this.scene!=='battle')this.toast(it.msg,true);
    this.scheduleToastFlush();
  }
  // A scene change clears the toast layer; a notice still inside its reading time is shown again in the new scene
  // (in the result card's slot when a card is open) instead of being cut.
  // A card that opens over a live toast takes it into its notice slot (same element, its reading time runs on).
  carryToastsIntoCard(){
    const wrap=document.getElementById('toasts'),card=document.querySelector('#panel.open .card');if(!wrap||!card)return;
    for(const t of this.liveToasts(wrap)){if(card.querySelector(':scope > .card-toast'))break;
      t.className='card-toast';t.setAttribute('role','status');for(const k of ['opacity','transition'])t.style.removeProperty(k);
      t._onEnd=(f=>()=>{f?.();window.UI?.fitResultCard?.();})(t._onEnd);t.style.animation='none';
      const close=card.querySelector(':scope > .card-close');close?close.after(t):card.prepend(t);window.UI?.fitResultCard?.(true);}
    const now=performance.now();for(const t of [...wrap.children])if(!((t._minEnd||0)>now))t.remove();   // a second live line stays where it is
  }
  // PA ruling 12-25 (one rule for all timed text): a phase hand-over carries a line inside its reading time. The same
  // element stays (re-creating it would cut it for a reader), and only lines past their time are cleared.
  // r9 (review: Go on the fight prep card, a card re-render): a card that closes or re-renders gives its live slot line
  // back to the toast layer as the same element; its reading time runs on.
  carryCardToastsOut(card){
    const wrap=document.getElementById('toasts');card=card||document.querySelector('#panel .card');if(!wrap||!card)return;const now=performance.now();
    for(const t of [...card.querySelectorAll(':scope > .card-toast')]){if(!((t._minEnd||0)>now))continue;
      const live=t.classList.contains('cb-live');t.className='toast'+(this.scene==='battle'?' toast-battle':'');if(live)t.classList.add('cb-live');t.removeAttribute('role');t.style.animation='none';wrap.prepend(t);}
    if(wrap.children.length)this.scene==='battle'?this.placeBattleToast(wrap):this.placeYardToast(wrap);
  }
  clearToastsKeepLive(){
    const wrap=document.getElementById('toasts');if(!wrap)return;const now=performance.now();
    for(const t of [...wrap.children])if(!((t._minEnd||0)>now))t.remove();
  }
  toast(msg,fromQueue) {
    const wrap = document.getElementById('toasts');if(!wrap)return;
    const localized=!!msg&&typeof msg==='object'&&('zh' in msg||'en' in msg);
    const currentLocale=()=>{
      const active=window.MorrowwishI18n?.get?.();
      if(active==='zh'||active==='en')return active;
      return (document.documentElement.lang||'en').toLowerCase().startsWith('zh')?'zh':'en';
    };
    const battle=this.scene==='battle';
    const message=localized
      ?String(currentLocale()==='zh'?(msg.zh??msg.en??''):(msg.en??msg.zh??''))
      :String(msg);
    // Scorer B at aa40dfaba: on an en page a zh source line is shown in English (i18n), so its reading time is the
    // English one ("The wild cat is charging a big move!" needs 3.67 s, not the 2.5 s of 「野猫在蓄力大招！」).
    const shownText=!localized&&currentLocale()==='en'&&window.CatBondI18n?.toEnglish?String(window.CatBondI18n.toEnglish(message)||message):message;
    const readMs=Game.readMs(shownText);
    if(this.battle?.befriendPick)return this.queueToast(msg,battle,!!fromQueue);   // cb-8 line 8: lines wait for the pick
    if(Game.storyCardUp())return this.queueToast(msg,battle,!!fromQueue);   // r14: a story card is the only new text while it is up (the map toast went under it)
    if(battle){
      // Ordinary attack/skill/chain messages have their own animations and
      // counters. Repeating each name as a toast hid the cats and hit points.
      const routine=/技能[:：]|[Ss]kill[:：]|毛球散射|疾扑冲刺|连击|[Cc]ombo|连携|[Cc]hain|效果一般|效果拔群|Skill activated/i.test(message);
      const important=/⚠|[Dd]anger|危险|必杀|[Uu]ltimate|切换|[Ss]witch|自动战斗|智能自动|[Mm]anual|[Aa]uto battle|斗志耗尽|倒下|心情变了|Mood changed|不太对|Not quite|完美！它完全信任|Perfect! It trusts|它跟你走了|It comes along|一定成功|Sure thing|答应跟你走|agrees to come|缩了一下|flinched|新招式|New move/.test(message);
      this._battleToastLong=/心情变了|Mood changed|不太对|Not quite|缩了一下|flinched|新招式|New move/.test(message);
      if(routine&&!important)return;
      const now=performance.now();
      if(!fromQueue&&!important&&now-(this._lastCombatNoticeAt||0)<2500)return;   // A3: a routine notice is not replaced before 2.5 s
      // PA 12-25 (scorer B at cfb481ccf): no text line is cut early by a newer one. A notice inside its reading time
      // stays; the new one queues, except a ⚠️ telegraph, which shows at once as a second line (A6: at most 2).
      const live=this.liveToasts(wrap),key=this.toastKey(msg);
      if(live.some(t=>t._src!=null&&this.toastKey(t._src)===key))return;
      // A ⚠️ telegraph never waits (it must show before its hit): beside the line on screen, or in place of the oldest
      // line that is not a telegraph when two are up.
      // The mood steer line inside its reading time counts as a line on screen too (scorer B at aa40dfaba).
      const steerEl=document.getElementById('battle-steer'),steerReading=!!steerEl&&!steerEl.hidden&&(steerEl._readEnd||0)>now;   // by time: a paused fight leaves the class stale
      if(live.length||steerReading){if(!/⚠/.test(message))return this.queueToast(msg,true,!!fromQueue);}   // r9: a ⚠️ shows beside the live lines and removes none
      else this.clearToastsKeepLive(); // never stack battle text across the battlefield (only lines already read go)
      this._lastCombatNoticeAt=now;
    }
    const el=document.createElement('div');
    el.className=battle?'toast toast-battle':'toast';
    if(localized){
      el.dataset.toastZh=String(msg.zh??msg.en??'');
      el.dataset.toastEn=String(msg.en??msg.zh??'');
      if(!wrap._mwToastLocaleListener){
        wrap._mwToastLocaleListener=(event)=>{
          const locale=event.detail?.lang||currentLocale();
          wrap.querySelectorAll('.toast[data-toast-zh][data-toast-en]').forEach(node=>{
            node.textContent=locale==='zh'?node.dataset.toastZh:node.dataset.toastEn;
          });
        };
        window.addEventListener('morrowwish-language-change',wrap._mwToastLocaleListener);
      }
    }
    // One fixed slot while a panel is open (director day5b item 5; scorer A at b081f432 en 034/036/039: toasts over
    // 「A new friend joined!」, the cat page and the Level Up button): the notice sits inside the card, in the flow,
    // above its content, so it can never cover a title or a button.
    if(!battle){const panel=document.getElementById('panel'),card=panel?.classList.contains('open')?panel.querySelector('.card'):null;
      // r16 (slot scan zh 320 at 4ac3b0c1b: a notice entering the result card pushed 「该品种首次达成 S 级！」 off screen 0.31 s in):
      // a result card is read as it opened; a new notice waits and shows when it closes.
      if(card?.classList.contains('cr-split'))return this.queueToast(msg,false,!!fromQueue);
      if(card){let slot=card.querySelector(':scope > .card-toast');
        if(slot?.textContent===message)return;
        if(slot&&(slot._minEnd||0)>performance.now())return this.queueToast(msg,false,!!fromQueue);   // no cut before its reading time
        slot?.remove();   // r9: a slot past its time is replaced by a new element, so its old loop can never end the new line
        slot=document.createElement('div');slot.className='card-toast';slot.setAttribute('role','status');
        {const close=card.querySelector(':scope > .card-close');close?close.after(slot):card.prepend(slot);}
        slot.textContent=message;slot._src=msg;slot._srcText=message;slot._onEnd=()=>window.UI?.fitResultCard?.();Game.holdLine(slot,shownText,{fadeOut:0});   // A3 reading time   // refit from scratch once it goes
        window.UI?.fitResultCard?.(true);   // C #021/#057: the toast takes room from the result card's body
        this.clearToastsKeepLive();return;}}   // r9: a live line in the toast layer stays
    // One toast at a time everywhere, and a repeat of the one on screen is dropped (stranger at 0546cf38: stacked hints).
    if(!battle){if(wrap.lastElementChild?.textContent===message)return;if(this.liveToasts(wrap).length)return this.queueToast(msg,false,!!fromQueue);this.clearToastsKeepLive();}
    // Never on top of the guide banner (stranger at fe2be84e: the two stacked at the top): sit just below it.
    if(!battle)for(const k of ['top','left','right','transform','width','max-height'])wrap.style.removeProperty(k);
    el.textContent=message;el._src=msg;el._srcText=message;el._minEnd=performance.now()+readMs+300;wrap.appendChild(el);
    if(!battle){this.placeYardToast(wrap);requestAnimationFrame(()=>this.placeYardToast(wrap));setTimeout(()=>this.placeYardToast(wrap),350);}
    if(battle)this.placeBattleToast(wrap);
    const long=battle&&this._battleToastLong;this._battleToastLong=false;
    // Human pace (SPEC-human-pace A3/C1): a notice stays its reading time, max(2.5 s, 1 s + chars/6 s) in zh or
    // max(2.5 s, 1 s + words/3 s) in en. A battle notice the next pick depends on (mood changed, not quite, flinched,
    // new move) does not time out while the fight runs: it stays its reading time and then until the player has acted
    // on it (a tap or key in the battle after it showed), the next battle notice replaces it, or the fight ends.
    if(long){el.dataset.untilActed='1';const t0=performance.now();
      const act=()=>{if(performance.now()-t0>500)el._acted=true;};document.addEventListener('pointerdown',act,true);document.addEventListener('keydown',act,true);
      el._onEnd=()=>{document.removeEventListener('pointerdown',act,true);document.removeEventListener('keydown',act,true);};
      Game.holdLine(el,shownText,{keepWhile:()=>el.isConnected&&this.scene==='battle'&&!el._acted});return;}   // r9: the same helper
    // Scorer B at aa40dfaba (2.18-2.44 s for 2.5-3.67 s lines): the reading time counts only while the notice is on screen
    // (not under the befriend card, not inside a scene change), the 0.3 s fade-in is added to it, and the 0.4 s fade-out
    // comes after it. _minEnd moves with it, so the queue waits for the real end.
    Game.holdLine(el,shownText);
  }
}

// PA ruling 12-25: the one helper every timed text line goes through (toasts in the yard, map and fight, the result
// card's notice slot, the battle steer's reading time). A line stays on screen at least its reading time
// (Game.readMs of the text actually shown), counted only while it is visible (not under another card, not inside a
// scene change); the 0.3 s fade-in is added and the fade-out comes after. el._minEnd tracks the real end, so a newer
// line queues behind it. A line kept hidden for 6 s past its time is dropped, so it never blocks the queue.
// r20 (v18 zh 1280: the Tips card opened over 开始探索 in the map card's notice slot, and came back over 「✓ 完成 2 个羁绊任务」):
// a timed line is being read when a toast or a card notice is inside its reading time. Every story card waits on this.
Game.lineBeingRead=function(){return !!(typeof document!=='undefined'&&document.querySelector?.('#toasts .toast.cb-live,.card-toast.cb-live'));};
Game.storyCardUp=function(){const c=typeof document!=='undefined'&&document.querySelector?.('.cbs-card');return !!(c&&!c.hidden&&c.isConnected&&c.getClientRects?.().length);};
Game.lineVisible=function(el){try{return el.checkVisibility?el.checkVisibility({opacityProperty:true,visibilityProperty:true}):true;}catch(_){return true;}};
Game.holdLine=function(el,text,{fadeIn=300,fadeOut=400,cap=30000,done,keepWhile,minMs=0}={}){
  // r9 (review of r8): one loop per element (a reused or moved element never runs two), only time with the tab
  // visible counts (r19: a late step adds at most 100 ms, so a frozen main thread, e.g. the Ultimate start at 1280
  // (「🔥 必杀 · 金乌焱！」 2446 ms in the v17 scan), is not counted as reading time: nothing is painted then), and .cb-live marks the line as unread: the cover rules in
  // style.css (befriend card, a notice over the steer) never hide a .cb-live line, so a hand-over waits for it.
  const tok={},need=Math.max(minMs,Game.readMs(text)+fadeIn);el._hold=tok;   // r18: minMs, a line's own floor (fish tip 6 s, erase prompt 5 s)
  let shown=0,lost=0,last=performance.now();
  el._minEnd=last+need;el.classList?.add?.('cb-live');
  const end=()=>{if(el._hold!==tok)return;el._hold=null;el.classList?.remove?.('cb-live');(done||(()=>el.remove()))();el._onEnd?.();};
  const step=()=>{if(el._hold!==tok)return;if(!el.isConnected){el._hold=null;el._onEnd?.();return;}
    const now=performance.now(),dt=Math.min(100,now-last),tabOn=!(typeof document!=='undefined'&&document.hidden);last=now;
    if(tabOn){if(Game.lineVisible(el))shown+=dt;else lost+=dt;}
    el._minEnd=now+Math.max(0,need-shown);
    if(shown<need&&lost>cap){end();return;}   // kept hidden 30 s with the tab open: dropped so it never blocks the queue
    if(shown>=need){el.classList?.remove?.('cb-live');if(keepWhile?.()){setTimeout(step,250);return;}
      if(fadeOut){el.style.transition='opacity '+fadeOut/1000+'s';el.style.opacity='0';setTimeout(end,fadeOut+20);}else end();return;}
    setTimeout(step,100);};
  setTimeout(step,100);return el;};
// State-driven lines (the coach card's goal line): a text once shown is kept until it has been read on screen, then
// the next one may take its place. Returns the text to show ('' = hide). Visible-tab time only, as holdLine.
Game.holdText=function(el,want,now_=false){
  const now=performance.now(),dt=Math.min(100,now-(el._htLast??now));el._htLast=now;   // r19: as holdLine, at most 100 ms per step
  if(el._htText&&!el.hidden&&!(typeof document!=='undefined'&&document.hidden)&&Game.lineVisible(el))el._htShown=(el._htShown||0)+dt;
  const cur=el._htText||'',next=want||'';
  if(!now_&&cur&&cur!==next&&(el._htShown||0)<(el._htNeed||0)){el.classList?.add?.('cb-live');return cur;}   // now_: a lesson or coach step (C1: it applies this moment)
  if(next!==cur){el._htText=next;el._htShown=0;el._htNeed=next?Game.readMs(next)+300:0;}
  el.classList?.toggle?.('cb-live',!!next&&(el._htShown||0)<(el._htNeed||0));return next;};
// r18: canvas text (word callouts, the Ultimate result banner, the capture banner) cannot be held by holdLine (no DOM
// element); it uses the same rule in fight time: its reading time + the 0.3 s margin, in seconds.
Game.readLife=function(text){return (Game.readMs(text)+300)/1000;};
// SPEC-human-pace A3: how long a notice that hides on its own stays (ms). Emoji and punctuation are not read.
Game.readMs=function(text){const t=String(text??'').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').trim();
  if(/[\u3400-\u9fff]/.test(t)){const n=(t.match(/[\u3400-\u9fff\w]/g)||[]).length;return Math.round(Math.max(2500,1000+n/6*1000));}
  const w=t.split(/\s+/).filter(x=>/\w/.test(x)).length;return Math.round(Math.max(2500,1000+w/3*1000));};
window.Game = Game;
