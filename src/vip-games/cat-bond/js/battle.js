// battle.js — real-time 2D action ARENA (Poke2D-Arena style), cat-themed.
//
// You DIRECTLY control your active cat:
//   移动: WASD / 方向键   瞄准: 鼠标    普攻: 左键 / J (猫爪光弹)
//   技能1: Q (毛球散射)   技能2: E (疾扑冲刺)   闪避: 空格 (翻滚无敌帧)
//   必杀: R (喵之怒涛, 能量满时)   切换猫: 1 / 2 / 3
//
// You whittle the wild cat's 斗志 (HP) to 0 → 成功收服 (win).
// Your whole队伍 fainting → 野猫逃走 (flee). Up to 3 cats per team; a fainted
// active cat auto-swaps to the next alive one.

const BATTLE_MARGIN = { side: 46 }; // vertical bounds follow the visible paved stage
// Real seconds: unaffected by combat slow-motion and cinematic hitstop.
const ULT_COOLDOWN_SECONDS = 18;
// Global skill-cadence knob: >1 lengthens every Q/E cooldown so skills can't be
// spammed back-to-back (they were firing a touch too fast). One place to tune.
// Task #52 Phase A (2026-11-25): dropped 1.3 → 1.2 — Q cd eases from 5.85s to
// 5.4s so a 30-45s fight gets roughly 6-9 Q casts (owner target: "Q 平均 4-6s 一次").
// Not pushed all the way to 1.0 so Q/E don't spam back to a basic-adjacent cadence.
const SKILL_CD_MULT = 1.2;
// Owner 2026-11-26 '为啥寒冰爪的伤害和毛球一样… 0.55 去掉这个': the basic-slot
// additional damage penalty is REMOVED. A skill equipped in the basic slot now pays
// full power (times BASIC_POWER_MULT only), so slotting 寒冰爪 (power 1.22) as basic
// genuinely out-DPSes the default toy-toss (f.dmg × 0.85) as it should.
// Previously 0.55 compressed 寒冰爪 basic-slot output close to the toy-toss baseline.
const BASIC_SKILL_DMG_MULT = 1.0;
// Task #52 Phase A (2026-11-25): basic attacks (both the default yarn/fish toss AND
// the basic-slot skill path) hit for 70% of their nominal power. Multiple playtest
// cycles reported basics as a self-sufficient win-con that drowned out Q/E (~200:1
// basic:Q ratio). Scaling basics down makes Q/E the real DPS lever without changing
// Q/E numbers directly. Applied in fireBasic().
// Owner 2026-11-26 '伤害太低': 0.70 → 0.85 (+21%). Basic still nerfed relative
// to Q/E per Task #52 Phase A, just less harshly.
const BASIC_POWER_MULT = 0.85;

class CaptureBattle {
  constructor(game, teamOrCat, wildSpecies, opts) {
    this.game = game;
    // DETERMINISM HOOK (world-model verifier): by default this.rng() === Math.random so
    // LIVE gameplay is byte-for-byte unchanged. A headless sim passes opts.seed (or calls
    // seedRng) to swap in a reproducible mulberry32 stream, making a battle a pure function
    // of (seed,inputs) for snapshot/replay + counterfactual rollouts. Seeding here in the
    // ctor (BEFORE buildPack) makes even enemy spawn/stat rolls deterministic. Only
    // DECISION-relevant randomness is routed through this.rng() (dodge rolls, steering,
    // enemy timers, pack build); cosmetic VFX jitter stays on Math.random.
    this._rngState = 0; this._seeded = false;
    if (opts && opts.seed != null) this.seedRng(opts.seed);
    this.W = game.W; this.H = game.H;
    this.topMargin = this.H<540&&this.W>this.H ? Math.max(58,Math.min(105,this.H*.26)) : Math.max(85,Math.min(238,this.H*.40));
    this.bottomMargin = this.H<540&&this.W>this.H ? Math.max(38,Math.min(64,this.H*.15)) : Math.max(54,Math.min(112,this.H*.16));
    // Touch portrait: the fight stays above the joystick and buttons (stranger at cf7fcaeb5: "couldn't see my cat").
    if(game.isTouch&&this.H>this.W)this.bottomMargin=Math.max(this.bottomMargin,Math.min(this.H*.3,200));
    this.wild = wildSpecies;
    this.rar = GameData.RARITY[wildSpecies.rarity];
    this.rarIdx = ['N', 'R', 'SR', 'SSR'].indexOf(wildSpecies.rarity);
    // The encounter's region is still available here (game.scene changes to
    // battle AFTER this constructor). The first map is a safe starter area,
    // not an endlessly scaling arena as the player's collection grows.
    this.encounterRegion=wildSpecies.encounterRegion||game._battleTheme?.region||
      (game.scene==='yard'?'yard':window.WorldMap?.currentRegion||null);
    this.starterRegion=['sakura','yard'].includes(this.encounterRegion);
    // enemy level scales with the player's progress: average team level +
    // how far they've come (catchCount), nudged by rarity. So early wilds are
    // Lv.1-3 and late-game packs scale to match a strong roster.
    // Owner 2026-11-26 "等级 match 怎么还没 fix / 我队伍都50级了": encounterLevel is
    // pre-stamped at worldmap spawn time (sometimes HOURS before the fight starts),
    // so a Lv50 team meeting a stale Lv12 encounter would stay Lv12 forever. Fix:
    // ALWAYS recompute wildLevel at battle entry from the live team roster
    // (computeWildLevel already matches team avg + hardcore +1..+3). The old
    // encounterLevel short-circuit is deleted — region floor/cap inside
    // computeWildLevel still enforces scripted tier walls.
    this.wildLevel = Math.max(1, Math.round(Number.isFinite(wildSpecies.encounterRoll)
      ? CaptureBattle.previewWildLevel(wildSpecies,this.encounterRegion,Array.isArray(teamOrCat)?teamOrCat:[teamOrCat])
      : this.computeWildLevel(teamOrCat)));

    // --- LEVEL GAP (bidirectional: suppression when over-leveled, threat when under) ---
    // The level difference between your squad and the wild pack must MATTER. Two
    // factors derived from (avgLv - wildLevel):
    //   levelSuppression — multiplies YOUR outgoing damage
    //   enemyLevelMult   — multiplies the ENEMY's outgoing damage
    // Over-leveled (羁绊之旅 等级压制限制): your damage is softly capped so skill, not
    // raw stats, wins. Under-leveled: the stronger wild cat genuinely hits harder
    // and shrugs off more of your damage — fighting up a level should be dangerous.
    {
      const cats0 = Array.isArray(teamOrCat) ? teamOrCat : [teamOrCat];
      const avgLv = cats0.length ? cats0.reduce((s, c) => s + (c.level || 1), 0) / cats0.length : 1;
      const gap = avgLv - this.wildLevel;                  // + = you out-level; − = wild out-levels you
      this._levelGap = gap;                                // stored so makeEnemy can taper rare-HP by gap
      // LOGISTIC level-gap scaling (researched): smooth S-curves, no piecewise cliffs.
      // ±1 level barely matters; gaps of 3–7 do the real work; huge gaps asymptote.
      // Advantage lives mostly in DAMAGE RATE (Pokémon/WoW lesson), a little in enemy
      // HP, so a big gap is slow+dangerous but never a hopeless stat wall (等级压制限制).
      {
        const L  = 1 / (1 + Math.exp(-0.5 * (gap + 0.94)));   // player advantage
        this.playerDmgMult = 0.60 + 0.65 * L;                 // ∈ [0.60, 1.25]
        const Le = 1 / (1 + Math.exp( 0.5 * (gap + 4.39)));   // enemy threat (rises as gap↓)
        this.enemyDmgMult  = 0.90 + 1.00 * Le;                // ∈ [0.90, 1.90]
        const Lh = 1 / (1 + Math.exp( 0.5 * (gap + 1.69)));   // enemy tankiness
        this.enemyHpScaleGap = 0.85 + 0.50 * Lh;              // ∈ [0.85, 1.35]
        // DIFFICULTY (休闲/硬核): gapScale bends each level-gap factor toward its
        // neutral (1.0) — casual (gapScale≈0.25) nearly flattens 等级压制 so being
        // under-levelled barely stings; hardcore (≈1.4) steepens it. Flat mults then
        // make casual fights stress-free (player hits harder, wild softer + squishier)
        // and keep hardcore at today's lethality. Read once from State at battle start.
        const diff = (window.State && State.difficultyMult) ? State.difficultyMult()
          : { playerDmg: 1, enemyDmg: 1, enemyHp: 1, gapScale: 1,
              duoDmg: 1, duoHpBudget: .48 };
        // Fix these coefficients at battle start so a setting change halfway
        // through a duo cinematic cannot modify its damage unexpectedly.
        this.duoDamageMult = diff.duoDmg ?? 1;
        this.duoHpBudget = diff.duoHpBudget ?? .48;
        const bend = (v, g) => 1 + (v - 1) * g;               // g=0 → neutral 1.0; g=1 → unchanged; g>1 → steeper
        this.playerDmgMult   = bend(this.playerDmgMult,   diff.gapScale) * diff.playerDmg;
        this.enemyDmgMult    = bend(this.enemyDmgMult,    diff.gapScale) * diff.enemyDmg;
        this.enemyHpScaleGap = bend(this.enemyHpScaleGap, diff.gapScale) * diff.enemyHp;
        this.difficultyMode  = (window.State && State.difficulty) ? State.difficulty() : 'casual';
        // MERCY BAND (downward mirror of stompStreak): after N consecutive defeats, bend
        // this fight toward the player so a stuck beginner isn't walled 8× in a row. CASUAL
        // ONLY — hardcore stays static. Enemy mults are floored so it can never trivialize,
        // and the first win zeroes lossStreak (commitAiProfile), so it can't compound. Both
        // the RSI judge and the playtest crons converged on this missing downward valve.
        if (this.difficultyMode !== 'hardcore') {
          // this.aiP isn't built until later in the ctor; read the persisted streak directly.
          // Mercy ramp scaled over 5 losses (was: capped at 3 with m=1 plateau — a stuck casual
          // got identical help on loss 4..8). Deeper floors mean the 5th-6th try is near-winnable:
          // enemy dmg can drop to 0.30, enemy HP to 0.35, player dmg can rise to +40%.
          // Playtest P0 #3 (panicky persona, 0/8 with mercy still armed).
          const lossStreak = (window.State && State.S && State.S.aiProfile && State.S.aiProfile.lossStreak) | 0;
          const m = clamp(lossStreak / 5, 0, 1);
          if (m > 0) {
            this.playerDmgMult   *= (1 + 0.40 * m);
            this.enemyDmgMult     = Math.max(0.30, this.enemyDmgMult * (1 - 0.45 * m));
            this.enemyHpScaleGap  = Math.max(0.35, this.enemyHpScaleGap * (1 - 0.32 * m));
          }
        }
        if(this.starterRegion){
          // In the starter map, the player's FIRST TWO cats should be able to
          // beat one ordinary wild cat without perfect skill timing. The player-damage
          // FLOOR always applies (new cats always hit for something). But the enemy
          // softening clamps (min 1.08 on enemy dmg/HP) only protect the player who is
          // AT OR BELOW the wild's level (gap<=0 — the true new-player case): when the
          // player OUT-levels the wild (gap>0), the normal logistic suppression runs
          // UNCLAMPED so out-levelling actually feels like a crush (owner 2026-11-22).
          this.playerDmgMult=Math.max(.94,this.playerDmgMult);
          if(gap<=0){
            this.enemyDmgMult=Math.min(1.08,this.enemyDmgMult);
            this.enemyHpScaleGap=Math.min(1.08,this.enemyHpScaleGap);
          }
        }
        // aliases for the existing hit sites (player-out / enemy-out damage)
        this.levelSuppression = this.playerDmgMult;
        this.enemyLevelMult = this.enemyDmgMult;
      }
    }

    // --- build the player team — up to 2 cats ON FIELD (roguelike squad cap). A
    // only the dedicated summon resonance can briefly call a 3rd cat. ---
    const cats = Array.isArray(teamOrCat) ? teamOrCat : [teamOrCat];
    this.FIELD_CAP = 2;                          // only 2 cats fight on the field at once
    this.team = cats.slice(0, this.FIELD_CAP).map((c, i) => this.makeFighter(c, i));
    this.reserve = cats.slice(this.FIELD_CAP);   // ordered bench chosen explicitly by the player
    this._benchFighters = new Map();             // preserve HP, skills and cooldowns across tactical swaps
    this.reserveSwapReadyAt = 0;                 // real-time tactical swap cooldown
    this._cinematicPortraits = new Map();
    this.reinforceT = 0;                         // >0 while a temp 3rd cat is on the field
    this.active = 0;
    this.partner = cats[0];              // for reward bookkeeping in game.js
    // Only the two explicitly selected STARTERS can trigger a duo. Previously
    // a favorite pair anywhere in the five-cat roster could silently be used
    // even while one favorite was on the bench, disabling the Duo button.
    this.duo=window.CatRelations?.active(this.team.map(f=>f.cat))||null;
    this.duoCharge=this.duo?12:0;this.duoCd=0;this.duoUses=0;   // bond support starts low + fills slow (bigger payoff than the ult)

    // --- player runtime state: spread the team on the LEFT, INSIDE the playable band
    // [topMargin, H-bottomMargin] so cats are never hidden under the bottom control
    // cluster on tall phones ---
    this.team.forEach((f,i)=>{const top=this.topMargin,bot=this.H-this.bottomMargin;
      f.x=this.W*(.18+(i%2)*.1);f.y=top+(bot-top)*(0.45+i*0.12);});
    const f = this.me();
    // Trait system: clear any per-battle cross-cat state (no-op until P1/P2 PRs land).
    window.CatTraits && window.CatTraits.reset && window.CatTraits.reset(this);
    this.aim = 0;                         // radians toward mouse
    this.ult = 0;                         // 0..100 ultimate meter
    this.ultCd = 0;                       // shared across fighter swaps
    // GLOBAL COMBAT TEMPO (single source of truth): the whole simulation (movement, projectiles,
    // AI, cooldowns, timers) is scaled by this each frame so fights read calm, not twitchy. Pacing
    // only — TTK/matchups/difficulty are unchanged (everything scales together). Tests read this to
    // convert sim-seconds→real-seconds so a tempo change never silently breaks a duration assertion.
    this.tempoScale = 0.64;               // owner: 0.8 still felt too fast → 0.64 (~36% below original)
    // Playtest P0 #4 (lazy/spectator 15.79s avg — "连看戏都来不及"): auto-mode viewers
    // can't perfect-dodge or ult-time, so the human-paced 0.64 clock amortizes the
    // skill/duo/element spectacle budget poorly over short fights. Nudge sim-time ~12% slower
    // in casual auto so a fight ends ~24-28s, giving duo casts + stagger beats room to read.
    // Hardcore + manual untouched; stacks under the global 0.64 so manual stays untouched.
    if (this.autoMode && this.difficultyMode !== 'hardcore') this.tempoScale *= 0.88;
    // --- COMBO system: hits chain a multiplier; drops after a gap (需要操作维持) ---
    this.combo = 0;                       // current chain count
    this.comboT = 0;                      // seconds until the chain drops
    this.comboBest = 0;                   // best this battle
    this.coachSeconds=0;                  // first tutorial time excluded from rank
    this.perfectDodges = 0;
    // Auto-assisted runs have different mastery ranking requirements even
    // when the player selected auto in a previous encounter.
    this.autoUsed=!!(window.State?.S?.battlePrefs?.autoBattle);
    this.comboFlash = 0;                  // milestone pop timer
    this.slowmo = 0;                      // perfect-dodge bullet-time timer
    this.hitstop = 0;                     // brief freeze-on-hit for weighty impacts

    // --- adaptive AI: read the learned player profile, derive this battle's knobs ---
    this.aiP = this.normalizeAiProfile(window.State && State.S && State.S.aiProfile);
    this._aiConf = clamp(this.aiP.battles / 8, 0, 1);       // ramps in over ~8 fights
    // AUTO-ASSIST (playtest P0: pure-auto was accidentally the HARDEST config — the manual
    // opening-grace + masher-guard nets are gated !autoMode, so a losing auto player got
    // NOTHING). Current playtest P0 #3 (panicky, 0/8): the SAME gating excludes a losing
    // MANUAL casual player who never thought to toggle auto. Fire the nets for BOTH modes
    // in casual once lossStreak ≥ 2, and strengthen to ~0.8 at streak ≥ 4 so the 5th+ try
    // is a near-guaranteed win. 0 for hardcore or non-losing casual.
    // Playtest P0 #3 (lazy/auto-battler 1/8 — "手动的烘焙版本"): a casual AUTO player got ZERO
    // mercy until lossStreak hit 2, so the "sit back and watch" fantasy never actually arrived
    // for a brand-new auto user. Layer a casual-AUTO baseline floor of 0.4 on top of the manual
    // ramp — auto always gets some of the nets from fight #1, and still ramps up on consecutive
    // losses. Manual casual keeps its lossStreak-only ramp (it reached +40% playerDmg via the
    // mercy band, so it has its own full-strength deepening path).
    const streakAssist = (this.difficultyMode !== 'hardcore' && ((this.aiP.lossStreak || 0) >= 2))
      ? ((this.aiP.lossStreak || 0) >= 4 ? 0.8 : 0.6) : 0;
    // Adversary P0 wb3r7ejxm fix 2 part 2: gate the auto-assist floor behind the
    // new stompStreak ratchet. A stomping lazy player (stompStreak ≥ 2) stops getting
    // the +0.4 assist that was designed to protect struggling casuals — so the
    // existing _stomp*0.8 pack bonus (L733) + aiReact/aiJitter can bite.
    const autoBaseline = (this.autoMode && this.difficultyMode !== 'hardcore' && (this.aiP.stompStreak | 0) < 2) ? 0.4 : 0;
    this._autoAssist = Math.max(streakAssist, autoBaseline);
    this._obs = { dodgeSignSum: 0, dodgeN: 0, rangeSum: 0, rangeN: 0, rangeT: 0, threats: 0, dodgedThreats: 0, fires: 0, frames: 0, dmgTaken: 0 };
    // stompStreak (flawless-win count) tightens the knobs: snappier windups, less
    // aim slop, fuller lead — so a player who keeps stomping faces a sharper foe.
    this._stomp = clamp((this.aiP.stompStreak || 0) / 5, 0, 1);
    if (this.aiP.adapt) {                                   // optional adaptive difficulty (timing/accuracy ONLY)
      const sk = clamp(this.aiP.skill + this._stomp * 0.5, 0, 1);   // stomps read as higher effective skill
      this.aiReact = clamp(1.15 - 0.3 * sk - 0.1 * this._stomp, 0.78, 1.15);   // ×windup / dodge timers
      this.aiJitter = clamp(0.18 - 0.16 * sk - 0.04 * this._stomp, 0.015, 0.18);// aim slop (never 0)
      this.aiLeadConf = clamp(0.4 + 0.6 * sk, 0.40, 1.00);  // how much predicted lead to apply
    } else { this.aiReact = 1; this.aiJitter = 0.06; this.aiLeadConf = 1; }

    // --- wild cat PACK: 1~3 enemies (rarer / commander-seeded = bigger packs) ---
    // The pack can be passed in via opts.pack (array of species); otherwise we
    // roll a size based on rarity and fill with the lead species + weaker friends.
    this.enemies = this.buildPack(wildSpecies);
    this.captureReady = false;

    // --- control mode: 'manual' | 'auto' (commander). Toggle in-battle. ---
    // A fresh profile's first battle is always Manual so the button and skill guide runs there;
    // Auto unlocks once that battle ends (battlePrefs.firstBattleDone). Returning players keep their mode.
    const firstPrefs=window.State?.S?.battlePrefs||{};
    this.firstBattleManual=!firstPrefs.firstBattleDone&&(window.State?.S?.catchCount||0)===0;
    // VIP pacing (scorer A at 94a31cc6: the first solo fight took ~37 s, "felt like a grind", the closest anyone came to
    // leaving): the very first wild cat has 60% spirit, so the guided fight ends in about 20 s.
    // Plan rev 10 section 1 ("too long / just holding"): 34%, so holding attack ends it in 8-12 s (node sims) now that the
    // two-strike hold is gone.
    if(this.firstBattleManual)for(const e of this.enemies||[])e.hp=e.maxhp=Math.max(1,Math.round(e.maxhp*.34));
    // Fight 3 no longer than fight 1 (scorer A at b814fdd2, en: Almond "became a grind").
    // Plan rev 10: fight 3 carries the read loop, so it is long enough for the 2nd and later 「！」 (it was 50%).
    else if((window.State?.S?.catchCount||0)===2&&!this.masteryChallenge)for(const e of this.enemies||[])e.hp=e.maxhp=Math.max(1,Math.round(e.maxhp*.8));
    this.autoMode = !this.firstBattleManual&&!!firstPrefs.autoBattle;
    // Plan rev 10 (director 11:17Z, PA day13): the 「！」 read loop (day12's freeze lesson, the gold ring, the cost) is fight 3's
    // one new thing; fight 1 teaches attack only. Fixed at the start (dodgeLessonSeen flips at fight 3's finish step).
    this.readFight=!this.firstBattleManual&&(window.State?.S?.catchCount||0)===2&&!this.masteryChallenge&&!firstPrefs.dodgeLessonSeen;
    this.noDodgeFight=!this.masteryChallenge&&(window.State?.S?.catchCount||0)<2;   // rev 10: Dodge first appears in fight 3
    this.fightNo=(window.State?.S?.catchCount||0)+1;   // scorer hook (C condition 2): which fight this is, 1-based
    if(this.firstBattleManual)this.autoUsed=false;
    this.commandTarget = null;    // commander focus-fire locked enemy {id}

    // --- shared ---
    this.projectiles = [];               // {x,y,vx,vy,r,dmg,owner,life,color,kind}
    this.barrierWalls = [];              // mobile directional walls; cover allies behind their span
    this.beams = [];                     // channeled beam skills (水枪/flamethrower): continuous line damage
    this.fields = [];                    // lingering elemental ground zones (Terraformer): apply tags, can be detonated
    this.skillStrokes=[]; // Short-lived authored 2D spell shapes (not recolored bullets)
    this._umbralLobs=[];
    this.duoField=null; // Elemental field lasting through several combat seconds
    this.particles = [];
    this.floaters = [];                  // damage numbers
    this.vfx = new VFX();                // juicy skill effects
    // Numbers that would rise into a wild cat's name/HP card pop beside it instead, on the side away
    // from its mood bubble (stranger at cf7fcaeb5: damage numbers sat on the enemy nameplate).
    {const text=this.vfx.text.bind(this.vfx);this.vfx.text=(x,y,str,color,size)=>{[x,y]=this.clearOfEnemyCard(x,y);return text(x,y,str,color,size);};}
    this.t = 0;
    this.done = false; this.result = null;
    // DEBUG COMBAT LOG — opt-in per fight via the 🐛 button (shown only when ?debug=1 is in the URL,
    // so live players never see it). Recording is OFF by default EACH battle; the button toggles it,
    // so you only capture the fights you care about (not every fight). When on, every resolved hit is
    // logged with its damage-factor breakdown and dumped/stashed at battle end for export.
    try { this._debugAvailable = !window.CatBondPlatform?.hostedGamePix && new URLSearchParams(location.search).get('debug') === '1'; } catch (_) { this._debugAvailable = false; }
    this._debug = false;              // live recording flag (button-toggled)
    this._dbgLog = [];                // always allocated so the recorder guard is simple; stays empty unless recording
    this.shakeT = 0; this.flash = 0;
    // PLAYER-DANGER FEEDBACK (playtest P0): active-cat HP fraction (draw() paints a focal red
    // vignette+pulse below CRIT_HP_FRAC), lowest team-HP dip this fight (→ 险胜/Clutch win beat),
    // and a critical-entry latch so the heartbeat sting fires once per dip, not every frame.
    // Playtest P0 #1 (masher 'don't know what hit me'): red vignette previously only painted below
    // 25% HP, which on a 13s death gave the player ~2s of warning — too late to react. Raise the
    // threshold to 45% so the heartbeat/vignette gives a 4-5s "you're actually dying" window.
    // Downstream consumers (mash-stall teach L4629, severity math L6457, hysteresis L4586) all
    // scale off this field so a single-knob bump stays coherent.
    this.CRIT_HP_FRAC = 0.45; this._dangerFrac = 1; this._minTeamHpDip = 1; this._inCrit = false;
    // HIT-FEEL: trauma-based camera shake (Nijman). On a hit we add trauma (0..1);
    // the camera offset in draw() = maxShake * trauma² (squared falloff), decaying
    // ~1.8/s. shakeTrauma replaces the old shakeT-that-never-moved-the-camera.
    this.shakeTrauma = 0; this.shakeDirX = 0; this.shakeDirY = 0;
    this.hint = '鼠标瞄准 · 左键猫爪 · 空格闪避 · 斗志清零即收服';
    this.captureReady = false;
    this._ultAnnounced = false; this._ultReadyBanner = 0; this._captureBanner = 0;
    this._ultResultBanner = 0; this._ultResultText = ''; this._ultResultColor = '#ffd36b';
    this.pendingCasts = [];              // heavy-skill wind-ups in progress
    this._pressure = 0;                  // within-fight escalation rubber-band (0..1)
    this._stallT = 0; this._stalled = false; this._lastSkillT = 0;   // mash-stall teach/resolve
    this._prevKeys = {};

    // move definitions (cooldowns live on the active fighter)
    this.moves = [
      { key: 'basic', name: '猫爪', hot: '左键/J', cd: 0.9 },
      { key: 'q',     name: '毛球散射', hot: 'Q', cd: 4.5 },
      { key: 'e',     name: '疾扑冲刺', hot: 'E', cd: 5.5 },
      { key: 'ult',   name: '喵之怒涛', hot: 'R', cd: 0, ult: true },
    ];

    // --- FIRST-FIGHT COACH: a gentle, action-gated tutorial shown only on the
    // player's very first battle (never again). Each step waits until the player
    // actually performs the action, so they LEARN by doing. While coaching the
    // early steps, enemies hold fire so a beginner isn't overwhelmed. ---
    this.coach = this.initCoach();
  }

  // Seeded RNG for the deterministic world-model verifier (sim/tests only). After this,
  // this.rng() yields a reproducible mulberry32 stream; getRngState()/setRngState() let a
  // snapshot capture+restore the exact stream position. Live gameplay never calls this.
  seedRng(seed) { this._seeded = true; this._rngState = (seed >>> 0) || 1; }
  getRngState() { return this._rngState; }
  setRngState(s) { this._rngState = s >>> 0; }
  rng() {
    if (!this._seeded) return Math.random();           // LIVE path: unchanged
    let t = (this._rngState = (this._rngState + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Fight 3 (two befriended wild cats) carries the dodge lesson once (hard bar A, DIFFICULTY.md rev 2: fight 2 is the
  // existing first-Duo showcase, which clears the coach).
  dodgeLessonFight() {
    const S = window.State && State.S;
    return !!S && !this.masteryChallenge && !this.autoMode && (S.catchCount || 0) === 2 && !S.battlePrefs?.dodgeLessonSeen;
  }

  // Build the tutorial state, or null if this isn't the first battle.
  initCoach() {
    const S = window.State && State.S;
    if (!S) return null;
    if ((S.battlePrefs?.manualTutorialSeen && !this.dodgeLessonFight()) || this.autoMode || this._firstDuoShowcase) return null; // first manual battle, even after auto battles
    const touch = !!this.game.isTouch;
    // The very first fight (nothing befriended yet) gets one short guided step instead of the
    // optional 5-part drill: move once, then dodge once (stranger at fe2be84e never moved or
    // dodged because the drill sat behind an opt-in button). No extra panel; it runs in play.
    if (this.firstBattleManual) return { short: true, i: 0, _finishStamped: false, steps: [
      // Guided first 60 s (director rev 153): one verb at a time, on its highlighted control, each line at most
      // 8 words, and the next line waits for the previous verb's first success. No paused card before the fight.
      { key: 'move', hl: touch ? 'battle-touch-joystick' : null,
        zh: touch ? '👋 拖动左下摇杆，走两步' : '👋 按 W A S D 走两步',
        en: touch ? '👋 Drag the stick to walk' : '👋 Press W A S D to walk',
        done: b => b._coachMoved },
      { key: 'attack', hl: null,   // day9 (PA): 毛球出击 is hidden in fight 1; holding the right side / left-click attacks
        zh: touch ? '👊 按住右边空白处，一直攻击' : '👊 按住鼠标左键，一直攻击',
        en: touch ? '👊 Hold the right side to attack' : '👊 Hold left-click to attack',
        done: b => (b.team || []).length > 1 ? (b._coachAttacked || 0) >= 3 : (b._coachHits || 0) >= 1 },
      { key: 'finish', hl: null,
        zh: '🎉 打空斗志，就能交朋友',
        en: '🎉 Empty its spirit to befriend it',
        done: b => b.t > (b._coachFinishAt || 0) + 2.6 },
    ] };
    // Hard bar A (DIFFICULTY.md, PA 05:39Z): fight 1 teaches one thing (hold to attack); the dodge lesson is fight 3's one (rev 2)
    // new thing. Its first 「！」 slows the world with Dodge lit, as it did in fight 1.
    if (this.dodgeLessonFight()) return { short: true, dodgeLesson: true, i: 0, _finishStamped: false, steps: [
      // The first 「！」: the world runs at 25% with Dodge lit until the first dodge (director rev 153 change 1).
      { key: 'dodge', hl: 'mv-dodge',
        zh: touch ? '🌀 看到「！」点闪避' : '🌀 看到「！」按空格闪避',
        en: touch ? '🌀 See "!"? Tap Dodge' : '🌀 See "!"? Press Space',
        done: b => b._coachDodged },
      { key: 'finish', hl: null,
        zh: '🎉 打空斗志，就能交朋友',
        en: '🎉 Empty its spirit to befriend it',
        done: b => b.t > (b._coachFinishAt || 0) + 2.6 },
    ] };
    // Each step: {key, zh, en, done(battle)} — advances when done() is true.
    const steps = [
      { key: 'move', hl: null,
        zh: touch ? '👋 欢迎！先在左半边滑动，让猫咪走两步' : '👋 欢迎！按 W A S D 移动你的猫咪',
        en: touch ? '👋 Welcome! Slide on the left side to move your cat' : '👋 Welcome! Press W A S D to move your cat',
        done: b => b._coachMoved },
      { key: 'attack', hl: 'mv-basic',
        zh: touch ? '👍 很好！现在按住右半边攻击野猫' : '👍 很好！按住鼠标左键（或 J）攻击野猫',
        en: touch ? 'Nice! Now hold the right side to attack the wild cat' : 'Nice! Hold left-click (or J) to attack the wild cat',
        done: b => b._coachAttacked >= 6 },
      { key: 'skill', hl: 'mv-q',
        zh: '✨ 试试技能：点一下「技能一」(Q)',
        en: '✨ Try a skill: tap "Skill 1" (Q)',
        done: b => b._coachUsedSkill },
      { key: 'dodge', hl: 'mv-dodge',
        zh: touch ? '🌀 危险时点「闪避」躲开攻击（短暂无敌）' : '🌀 按空格键「闪避」躲开攻击（短暂无敌）',
        en: touch ? '🌀 Tap "Dodge" to avoid hits (brief invincibility)' : '🌀 Press Space to "Dodge" hits (brief invincibility)',
        done: b => b._coachDodged },
      { key: 'finish', hl: null,
        zh: '🎉 就是这样！打空野猫的斗志就能收服它。加油！',
        en: '🎉 That\'s it! Empty the wild cat\'s spirit to tame it. Good luck!',
        done: b => b.t > (b._coachFinishAt || 0) + 2.6 },
    ];
    return { steps, i: 0, _finishStamped: false };
  }

  // Advance the coach based on real battle signals; returns the current line.
  tickCoach(dt) {
    const c = this.coach; if (!c) return;
    // The coach teaches MANUAL controls. If the player is in auto-battle (the
    // first-fight default some flows pick), it can't gate on their inputs — so
    // stand down silently and mark the tutorial seen rather than stalling.
    if (this.autoMode) {
      this._coachHighlight = null; this.coach = null;
      return;
    }
    const step = c.steps[c.i];
    if (!step) return;
    // Anti-stall: never let a gated step hold the fight hostage. If the player
    // hasn't satisfied a step within ~12s, auto-advance it so enemies (which are
    // held during move/attack/skill) resume instead of standing frozen forever.
    c._stepT = (c._stepStarted === c.i) ? (c._stepT || 0) + dt : 0;
    c._stepStarted = c.i;
    if (step.key !== 'finish' && c._stepT > (c.short ? 25 : 12)) { c.i++; c._stepStarted = -1; return; }
    if (step.key === 'finish' && !c._finishStamped) { this._coachFinishAt = this.t; c._finishStamped = true;
      // Failsafe (b2-sloppy zh on 837618426: 3/6 second fights never ended): the befriend card can open inside the 2.6 s
      // finish line, so the tutorial counts as seen when the finish line starts, never only after it ends.
      if (window.State && State.S) { State.S.tutorialDone = true;
        State.S.battlePrefs = { ...(State.S.battlePrefs || {}), manualTutorialSeen: true, tutorialSeen: true, ...(c.dodgeLesson ? { dodgeLessonSeen: true } : {}) }; State.save?.(); } }
    // show the coaching line + highlight the relevant control
    const en = window.MorrowwishI18n?.get?.() !== 'zh';
    this.hint = en ? step.en : step.zh;
    this._coachHighlight = step.hl;
    // 3d en 5 (plan rev 5; own play at 093eeafae: held attack out of reach for ~30 s and the line still said "hold"):
    // in the guided attack (and finish) step a cat more than 200 px away never lands a hit. After
    // 1.5 s out of reach the same card says to walk closer and lights the stick; it goes back once in reach.
    this._coachFarLine = null;
    if (c.short && (step.key === 'attack' || step.key === 'finish')) {
      const me = this.me?.(), n = me && this.nearestEnemy?.(me.x, me.y), far = !!n && Math.hypot(n.x - me.x, n.y - me.y) > 200;
      c._farT = far ? (c._farT || 0) + dt : 0;
      if (c._farT > 1.5) { const touch = !!this.game?.isTouch;
        this._coachFarLine = touch ? (en ? '🏃 Too far: walk closer first' : '🏃 太远了：先拖摇杆走近野猫')
          : (en ? '🏃 Too far: walk closer with WASD' : '🏃 太远了：按 W A S D 走近野猫');
        this.hint = this._coachFarLine; this._coachHighlight = touch ? 'battle-touch-joystick' : null; }
    }
    // C RETURN be8bef06 item 2 (rule H1): when the lesson holds the spirit at its last sliver, say why at once.
    if (c.short && step.key === 'dodge' && this._coachHeldAt != null && this.t - this._coachHeldAt < 4) {
      this.hint = en ? '🌀 Not yet: dodge its pounce' : '🌀 它还不服：躲开这一扑'; this._coachHighlight = 'mv-dodge'; this._coachHeldLine = this.hint; }
    else this._coachHeldLine = null;   // supervisor day13 #3: the visible coach card shows it (#battle-hint is hidden)
    // advance when the player completes the step
    if(step.done(this)){
      if(step.key==='move'){this._coachAttacked=0;this._coachHits=0;if(c.short)this._coachDodged=false;}
      if(c.short&&step.key==='attack')this._coachDodged=false;
      if(step.key==='attack')this._coachUsedSkill=false;
      if(step.key==='skill')this._coachDodged=false;
      c.i++;
      if(c.i>=c.steps.length){
        this._coachHighlight=null;this.coach=null;
        if(window.State&&State.S){
          State.S.tutorialDone=true;
          State.S.battlePrefs={...(State.S.battlePrefs||{}),manualTutorialSeen:true,tutorialSeen:true,...(c.dodgeLesson?{dodgeLessonSeen:true}:{})};
          State.save();
        }
        if(!c.dodgeLesson)window.arcadeMetric?.('bond_tutorial_complete',{mode:'manual'});   // supervisor day7 #7: once, fight 1
      }
    }
  }

  // Early coach steps (move/attack/skill) keep enemies from firing so a first-
  // timer can learn the controls unpressured. Returns true while enemies hold.
  // The one 「！」 predicate (director 21:50Z, rule H2): the cue drawn over a wild cat, the coach's first-dodge slow and
  // the VIP counted close dodge all call this, so they cannot drift apart.
  warnCue(e, me) {
    me = me || this.me?.();
    return !!e && e.alive && !e.frozen && (e.telegraph > 0 || e._windT > 0 || (!!me && this.readFight && !!e._cueNear && e.swipeCd > 0 && e.swipeCd < 1.0 && !this.coachHoldsEnemies?.()) || (!!me && e.swipeCd != null && e.swipeCd > 0 && e.swipeCd < 1.1 &&
      Math.hypot(e.x - me.x, e.y - me.y) < (this.readFight ? 260 : this.firstBattleManual ? 200 : 170) && !this.coachHoldsEnemies?.()));   // fight 1: its pounce band; day14: fight 3's is 260 (a ranged cat sees its 「！」)
  }
  coachHoldsEnemies() {
    const c = this.coach; if (!c) return false;
    const k = c.steps[c.i]?.key;
    // C RETURN f54b8d76 item 1: fight 1 (the short coach) holds the wild cat only in the walk step, so from the attack
    // step on its claws land for real (HP stays floored at 1). The long coach keeps its old holds.
    if (c.short) return k === 'move';
    return k === 'move' || k === 'attack' || k === 'skill';
  }

  duoReady(){
    return !!(this.duo&&this.duoCharge>=100&&this.duoCd<=0&&
      [this.duo.a.uid,this.duo.b.uid].every(uid=>this.team.some(f=>f.alive&&f.cat.uid===uid)));
  }
  castDuo(){
    if(!this.duoReady())return false;
    const d=this.duo,fs=this.team.filter(f=>f.alive&&[d.a.uid,d.b.uid].includes(f.cat.uid));
    this.duoCharge=0;this.duoCd=17;this.duoUses++;
    const showcaseDuo=!!this._firstDuoShowcase&&this.duoUses===1;
    const x=(fs[0].x+fs[1].x)/2,y=(fs[0].y+fs[1].y)/2;
    const firstColor=this.elemColor(fs[0].element),secondColor=this.elemColor(fs[1].element);
    const mix=d.elementPair;
    const art=d.effect||{status:'expose',support:'shield',mult:1};
    const fieldDuration=8.2+1.15*(d.tier-1);
    this.duoField={x,y,age:0,duration:fieldDuration,remaining:fieldDuration,
      pulse:1.65,radius:Math.min(134,96+8*d.tier),
      elements:mix.split('+'),pair:mix,first:firstColor,second:secondColor,
      status:art.status,secondStatus:d.tier>=2?art.secondStatus:null,
      support:art.support||'shield',tier:d.tier,
      // One shared per-enemy damage budget for the entire resonance cast.
      damageByEnemy:new Map()};
    // max ≈ 3.0s splash + a short un-frozen aftermath tail. strikeAt sits at the END of the
    // splash, so the arena stays HARD-FROZEN (dt=0, nobody moves) for essentially the WHOLE
    // cut-in. The splash art plays and fades out, THEN at strikeAt the deferred payload LANDS
    // and the arena un-freezes so the skill's hit VFX animate in the revealed arena —
    // "先显示合体大图，然后消失，然后发出技能". duo-bond.js's crossed-claw paw-impact is gated to this
    // same strikeAt beat so the big hit + slashes read as ONE connect once the art clears.
    // VIP: vip-duo-party.js draws the party's own two cats on the painted stage for this finisher.
    this.duoCinematic={t:3.2,max:3.2,strikeAt:3.0,name:d.name,x,y,first:firstColor,second:secondColor,elements:mix,originalArt:true};
    // Two actual fighters sprint toward the enemy, cross paths and sprint home.
    // Positions are visual only, leaving actual combat collision and saves intact.
    const target=this.lockedEnemy()||this.nearestEnemy(x,y)||{x,y};
    if(target.i!=null)this._lockIdx=target.i; // lock the pair's focus through the opening strike
    this.duoCinematic.targetUid=target.i;
    this.duoCinematic.catUids=fs.map(f=>f.cat.uid);
    this.duoCinematic.catNames=fs.map(f=>State.catName(f.cat));
    this.duoCinematic.x=target.x;this.duoCinematic.y=target.y;
    // The resonance should surround enemies, not the point where the two cats stood.
    this.duoField.x=target.x;this.duoField.y=target.y;
    // DUO choreography: each cat lunges a SHORT step toward the enemy FROM WHERE IT STANDS, rather
    // than both being yanked onto the enemy's position (owner: "能不能不要强行把两只猫拉到一起"). The
    // combo's power comes from the beams/impact that already fire at the target — the cats don't need
    // to converge on it. Cap the forward lunge at ~90px so they stay roughly in place; if a cat is
    // already close, it barely moves. Purely visual (real tf.x/tf.y untouched).
    this.duoRun={age:0,duration:2.40,runners:fs.map((f,i)=>{
      const ang=Math.atan2(target.y-f.y,target.x-f.x), gap=Math.hypot(target.x-f.x,target.y-f.y)||1;
      const lunge=Math.min(90,gap*0.45);          // a committed step, not a teleport-to-enemy
      return { uid:f.cat.uid, fromX:f.x, fromY:f.y,
        toX:f.x+Math.cos(ang)*lunge, toY:f.y+Math.sin(ang)*lunge };
    })};
    this.flash=.10;this.shakeT=.24;this.slowmo=.11;
    // Composition uses *two running bodies*, sharp impact marks and a restrained
    // elemental afterimage — not dozens of floating globes or kitten stickers.
    this.vfx.beam(fs[0].x,fs[0].y,target.x,target.y,firstColor);
    this.vfx.beam(fs[1].x,fs[1].y,target.x,target.y,secondColor);
    for(const f of fs){
      f.inv=Math.max(f.inv,2.7);
      this.vfx.burst(f.x,f.y,{count:6,color:this.elemColor(f.element),speed:130,life:.3,r:2});
    }
    this.skillStrokes.push({kind:'duoImpact',x:target.x,y:target.y,
      firstColor,secondColor,elements:mix,life:2.55,max:2.55});
    // The arena follow-through is tailored to the actual element pair.
    // No unrelated boulder drop duplicated across every ultimate.
    const support=art.support||'shield';
    // DEFERRED PAYLOAD — runs at the splash's strike beat (see duoCinematic tick),
    // so the big art shows first and the hit only lands once it clears.
    this.duoCinematic.payload=()=>{
      if(!window.MorrowwishAudio?.duoSignature?.(mix,d.tier,'impact'))window.MorrowwishAudio?.effect?.('combat_duo_impact');
      this.vfx.burst(target.x,target.y,{count:16,color:firstColor,speed:200,life:.45,r:3});
      this.vfx.burst(target.x,target.y,{count:12,color:secondColor,speed:240,life:.47,r:2});
      this.flash=Math.max(this.flash,.22);this.shakeT=Math.max(this.shakeT,.3);
      let hits=0;
      for(const e of this.liveEnemies().slice()){
        const raw=Math.min(e.maxhp*(.18+(d.tier-1)*.035),
          (fs[0].dmg+fs[1].dmg)*(1.2+.2*d.tier));
        let damage=raw*Math.max(.8,Math.min(1.2,art.mult||1));
        // C RETURN f54b8d76 item 1: fight 2's first Duo (the showcase) visibly drains the Spirit bar, to 35%, so a
        // short fight is left (supervisor day8: at 8% and 20% the partner cat ended it with no attack from the player). This one strike
        // deliberately passes the Duo's per-enemy budget (duoHpBudget); hp stays above 0, so befriending is unchanged.
        if(showcaseDuo)damage=Math.max(damage,e.hp-e.maxhp*.35);
        this.hurtEnemy(e,damage,e.x,e.y,true,true);
        if(showcaseDuo&&e.alive&&e.hp>e.maxhp*.35)e.hp=Math.max(1,e.maxhp*.35);
        this.vfx.impact(e.x,e.y,hits%2?firstColor:secondColor);hits++;
        e.status=e.status||{};e.tags=e.tags||[];
        // All 21 element pairs use authored statuses; at 60+ trust a
        // SECOND synergy becomes available. Crowd control stays time-limited.
        const tags=[art.status,...(d.tier>=2&&art.secondStatus?[art.secondStatus]:[])];
        for(const tag of tags){
          if(!Skills.TAG_INFO[tag])continue;
          const cc=['bind','chill','dizzy'].includes(tag);
          const secs=cc?1.9+.35*d.tier:4.7+.95*d.tier;
          e.status[tag]=Math.max(e.status[tag]||0,secs);
          if(!e.tags.includes(tag))e.tags.push(tag);
        }
      }
      // Different duos alter what the player can do AFTER the cinematic:
      // healing, guarding, haste, power, evasion, regeneration or extra energy.
      const allies=this.team.filter(f=>f.alive);
      for(const f of allies){
        if(support==='heal'||support==='regen'){
          const pct=(support==='regen'?.07:.11)+d.tier*.027;
          const heal=Math.min(f.maxhp-f.hp,f.maxhp*pct);
          f.hp=Math.min(f.maxhp,f.hp+heal);
          if(heal>1)this.vfx.text(f.x,f.y-48,'+'+Math.round(heal),'#8be7ac',15);
          if(support==='regen')f.shieldT=Math.max(f.shieldT||0,3.2+.45*d.tier);
        }else if(support==='shield'){
          f.shieldT=Math.max(f.shieldT||0,5.8+.95*d.tier);
        }else if(support==='boost'){
          f.damageBoostT=Math.max(f.damageBoostT||0,6.4+.7*d.tier);
        }else if(support==='haste'){
          const seconds=1.6+.45*d.tier;
          for(const key of ['basic','q','e'])f.cd[key]=Math.max(0,(f.cd[key]||0)-seconds);
          f.dodgeCd=Math.max(0,(f.dodgeCd||0)-seconds);
        }else if(support==='evade'){
          f.inv=Math.max(f.inv||0,2.5+.18*d.tier);
        }else if(support==='protect'){
          // Owner 2026-11-29 charge-ward: protect now consumes protectHits per
          // block (see resolveHit:6507). duo-ult tier grants scaled charges so
          // the ally actually blocks something during the window.
          f.protectT=Math.max(f.protectT||0,1.45+.24*d.tier);
          f.protectHits=Math.max(f.protectHits||0, 1 + (d.tier>=2?1:0));
        }
      }
      if(support==='charge')this.gainUlt(11+8*d.tier);
      this.gainUlt(16);
      // Only the dedicated 召唤队友 resonance brings in a third cat.
      // All other duo resonances keep the usual two-cat field composition.
      if(support==='summon')this.summonReinforcement(12 + d.tier * 1.5);
      window.arcadeMetric?.('bond_duo_attack',{elementPair:mix,tier:d.tier,hits,style:support});
    };
    window.MorrowwishMusic?.duckFor?.(2500);
    if(!window.MorrowwishAudio?.duoSignature?.(mix,d.tier,'cast'))window.MorrowwishAudio?.effect?.('combat_duo');
    // The unique lingering field and restrained title make the special visible; avoid a second toast.
    return true;
  }
  // Bring a benched reserve cat onto the field as a timed reinforcement. It fights
  // as a normal ally for `secs`, then withdraws. No-op if there's no reserve or one
  // is already in. Flagged _reinforcement so tick/cleanup can retire it.
  summonReinforcement(secs){
    if(this.reinforceT>0)return false;                 // one at a time
    const already=new Set(this.team.map(f=>f.cat.uid));
    const pick=(this.reserve||[]).find(c=>c&&!already.has(c.uid));
    if(!pick)return false;
    const r=this._benchFighters.get(pick.uid)||this.makeFighter(pick,this.team.length);
    this._benchFighters.delete(pick.uid);
    r.i=this.team.length;
    r._reinforcement=true;
    const me=this.me();
    r.x=clamp((me?me.x:this.W*0.3)+40,BATTLE_MARGIN.side,this.W-BATTLE_MARGIN.side);
    r.y=clamp((me?me.y:this.H*0.6)+30,this.topMargin,this.H-this.bottomMargin);
    r.inv=1.0;
    this.team.push(r);
    this.reinforceT=secs;
    this.game.buildTeamSlots?.();                  // show the temp 3rd slot
    this.vfx.ring(r.x,r.y,{r0:8,vr:320,life:.5,color:'#ffd36b',width:5});
    this.vfx.burst(r.x,r.y,{count:14,color:'#ffd36b',speed:200,life:.45,r:3});
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    this.vfx.text(r.x,r.y-46,en?'REINFORCEMENT!':'羁绊支援!','#ffd36b',16);
    this.game.toast(en?(State.catName?State.catName(pick):'A friend')+' joins the fight!':(State.catName?State.catName(pick):'伙伴')+' 加入战斗！');
    return true;
  }
  // The timed reinforcement withdraws: fade it out and drop it from the field. If
  // the player was controlling it (edge case), hand control back to a core cat.
  retireReinforcement(){
    this.reinforceT=0;
    const idx=this.team.findIndex(f=>f._reinforcement);
    if(idx<0)return;
    const r=this.team[idx];
    if(r.alive&&this.reserve.some(c=>c.uid===r.cat.uid))this._benchFighters.set(r.cat.uid,r);
    this.vfx.ring(r.x,r.y,{r0:6,vr:260,life:.4,color:'#ffd36b',width:4});
    this.vfx.burst(r.x,r.y,{count:10,color:'#ffd36b',speed:150,life:.4,r:2});
    this.team.splice(idx,1);
    if(this.active>=this.team.length)this.active=0;      // never point at a removed slot
    this.game.buildTeamSlots?.();                        // drop the temp slot
  }
  // Five-plus seconds of distinct elemental resonance. The opening duo
  // strike is strongest; follow-up pulses are restrained and readable.
  tickDuoField(dt){
    const v=this.duoField;
    if(!v||this.done)return;
    v.age+=dt;v.remaining=Math.max(0,v.duration-v.age);
    if(!v.finisher&&v.remaining<1.15){v.finisher=true;
      this.skillStrokes.push({kind:'duoImpact',x:v.x,y:v.y,firstColor:v.first,secondColor:v.second,elements:v.pair,life:.8,max:.8});}
    // Let the paired-element field track its ENEMY as it moves. Follow a SINGLE target
    // (the locked enemy, else the nearest live one) — NOT the pack centroid, which for a
    // spread-out pack lands on empty ground between cats and covers nobody (the bug where the
    // field sat mid-screen while 焰焰 stood in the corner). Snappier follow so a fast SSR can't
    // outrun the zone it's standing in. It stays ground-level, never a foreground overlay.
    const moving=this.liveEnemies();
    if(moving.length){
      const locked=this._lockIdx!=null?moving.find(e=>e.i===this._lockIdx):null;
      let tgt=locked;
      if(!tgt){ let bd=1e9; for(const e of moving){const d=Math.hypot(e.x-v.x,e.y-v.y); if(d<bd){bd=d;tgt=e;}} }
      if(tgt){
        const follow=Math.min(1,dt*6);
        v.x+=(tgt.x-v.x)*follow;v.y+=(tgt.y-v.y)*follow;
      }
    }
    if(!v.remaining){
      // A restrained final echo, so the special has a clear ending.
      this.skillStrokes.push({kind:'duoImpact',x:v.x,y:v.y,
        firstColor:v.first,secondColor:v.second,elements:v.pair,
        life:.65,max:.65});
      this.duoField=null;return;
    }
    v.pulse-=dt;
    if(v.pulse>0)return;
    v.pulse+=1.22;
    // Each pulse visibly propagates from the field rather than only creating
    // disconnected impact rings on enemies.
    this.vfx.ring(v.x,v.y,{r0:12,vr:v.radius/0.32,life:.32,color:v.first,width:3});
    for(const e of this.liveEnemies()){
      if(Math.hypot(e.x-v.x,e.y-v.y)>v.radius*1.3)continue;
      const damage=Math.min(e.maxhp*(.019+.003*v.tier),
        Math.max(1,(this.team[0]?.dmg||15)*(.2+.035*v.tier)));
      this.hurtEnemy(e,damage,e.x,e.y,true,true);
      e.status=e.status||{};e.tags=e.tags||[];
      const tag=v.secondStatus&&v.age>=2.5?v.secondStatus:v.status;
      if(Skills.TAG_INFO?.[tag]){
        const controlling=['bind','chill','dizzy'].includes(tag);
        e.status[tag]=Math.max(e.status[tag]||0,controlling?.6:2.1);
        if(!e.tags.includes(tag))e.tags.push(tag);
      }
      this.vfx.ring(e.x,e.y,{r0:8,vr:65,life:.3,color:v.first,width:2});
    }
    for(const ally of this.team.filter(f=>f.alive)){
      if(v.support==='heal'||v.support==='regen'){
        ally.hp=Math.min(ally.maxhp,ally.hp+ally.maxhp*(v.support==='regen'?.025:.018));
      }else if(v.support==='shield')ally.shieldT=Math.max(ally.shieldT||0,1.45);
      else if(v.support==='boost')ally.damageBoostT=Math.max(ally.damageBoostT||0,1.9);
      else if(v.support==='haste'){
        for(const k of ['basic','q','e'])ally.cd[k]=Math.max(0,(ally.cd[k]||0)-.35);
      }else if(v.support==='evade')ally.inv=Math.max(ally.inv||0,.33);
      else if(v.support==='protect'){ally.protectT=Math.max(ally.protectT||0,.33);ally.protectHits=Math.max(ally.protectHits||0,1);}
    }
    if(v.support==='charge')this.gainUlt(3);
  }

  // Painterly ground-level elements: two intertwined moving rings, with
  // flames / ripples / leaves / lightning / moons / stars according to pair.
  // All ornament stays BELOW the cats and the combat button HUD.
  // Rendering: drawDuoField/DeathRay/Fields/Beams/SkillStrokes/ArenaBackground/
  //            ControlOverlay/AimPreview/CatCutin/UltCinematic/PackMorale/
  //            RegularSkillAccent live in public/cat-bond/js/battle-draw.js
  //            (loaded AFTER battle.js so CaptureBattle.prototype exists). Phase 4 split.

  // Keep the combat field available when a phone is rotated mid-encounter.
  onResize(W,H){
    const oldW=this.W||W,oldH=this.H||H;this.W=W;this.H=H;
    const shortLandscape=H<540&&W>H;
    this.topMargin=shortLandscape?Math.max(58,Math.min(105,H*.26)):Math.max(85,Math.min(238,H*.40));
    this.bottomMargin=shortLandscape?Math.max(38,Math.min(64,H*.15)):Math.max(54,Math.min(112,H*.16));
    if(this.game?.isTouch&&H>W)this.bottomMargin=Math.max(this.bottomMargin,Math.min(H*.3,200));
    if(this.topMargin+this.bottomMargin>H-96)this.topMargin=Math.max(36,H-this.bottomMargin-96);
    const minX=Math.min(BATTLE_MARGIN.side,W*.15),maxX=Math.max(minX,W-minX);
    for(const f of [...this.team,...this.enemies]){
      f.x=clamp(f.x*W/oldW,minX,maxX);
      f.y=clamp(f.y*H/oldH,this.topMargin,Math.max(this.topMargin,H-this.bottomMargin));
    }
    for(const p of this.projectiles){p.x*=W/oldW;p.y*=H/oldH;}
    for(const w of this.barrierWalls||[]){w.x*=W/oldW;w.y*=H/oldH;}
    // Commander focus stores enemy identity, not screen coordinates.
    this._stars=null;this._motes=null;
  }

  // Wild level tracks player strength so fights stay meaningful, never trivial.
  computeWildLevel(teamOrCat) {
    // Owner 2026-11-28: avg over the FULL 出击 roster (bring-5 model, field + reserve),
    // not just the 2 field cats, so bench picks matter for difficulty scaling.
    // Casual: lvl = round(avg) + rand(-2..+2), SSR rand(0..+2). Hardcore: lvl = round(avg) + rand(+1..+3).
    // Regional floor/cap still apply as intro-gate (lifts once team clears cap+3).
    const field = Array.isArray(teamOrCat) ? teamOrCat : [teamOrCat];
    const reserve = (this.reserve && Array.isArray(this.reserve)) ? this.reserve : [];
    const roster = field.concat(reserve).filter(c => c && c.level != null);
    const cats = roster.length ? roster : field;
    const avg = cats.length ? cats.reduce((s, c) => s + (c.level || 1), 0) / cats.length : 1;
    const introCaps = { sakura:3, yard:3, home:5, creek:7, volcano:9, ruins:12 };
    const floors = { sakura:1, yard:1, home:2, creek:3, volcano:4, ruins:5 };
    const region = this.encounterRegion;
    const introCap = introCaps[region] ?? Math.max(3, Math.ceil(avg) + 2);
    const cap = (avg >= introCap + 3) ? Math.ceil(avg) + 2 : introCap;
    const minLv = floors[region] ?? 1;
    const diffName = (window.State && State.difficulty) ? State.difficulty() : 'casual';
    const r = (this.rng ? this.rng() : Math.random());
    let lvl = Math.round(avg);
    if (diffName === 'hardcore') {
      lvl += 1 + Math.floor(r * 3);              // +1, +2, or +3
    } else if (this.rarIdx >= 3) {
      lvl += Math.floor(r * 3);                  // casual legendary: 0..+2 (the region cap below still applies)
    } else {
      lvl += -2 + Math.floor(r * 5);             // -2..+2 (5 outcomes)
    }
    return Math.max(minLv, Math.min(cap, lvl));
  }

  // Build a wild pack of 1~3 enemies. Lead = the encountered species; rarer
  // encounters bring more/tougher friends.
  buildPack(lead) {
    // Fewer wild cats on screen: with a 3-cat player team, big packs overcrowd the
    // arena. Solo is the norm; a 2nd joins sometimes, a 3rd only for rare encounters.
    const packSize = this.starterRegion ? 1 :
      1 + (this.rng() < 0.22 + this.rarIdx * 0.1 ? 1 : 0) +
      (this.rng() < 0.05 + this.rarIdx * 0.08 ? 1 : 0);
    const species = [lead];
    // fill remaining slots with same-or-lower rarity companions from the catalogue
    const order = ['N', 'R', 'SR', 'SSR'];
    const pool = GameData.SPECIES.filter(s => order.indexOf(s.rarity) <= this.rarIdx);
    for (let i = 1; i < packSize; i++) {
      species.push(pool.length ? pool[Math.floor(this.rng() * pool.length)] : lead);
    }
    const enemies = species.map((sp, i) => this.makeEnemy(sp, i, species.length));
    // Pack HP budget, so a worst-roll pack still resolves by combat inside the 85s flee cap (measured in play).
    // Hardcore: the whole pack may total 1.35x the lead's HP on a near-level roll (enemyHpScaleGap ~1.16), tightening
    // to ~0.93x at the worst +3 roll (~1.33), about what a worst-roll solo lead needs. Casual: companions share at most
    // half the lead's HP. Extra cats add threat, not a longer HP sponge.
    if (enemies.length > 1) {
      const lead = enemies[0].maxhp, all = enemies.reduce((a, e) => a + e.maxhp, 0), rest = all - lead;
      if (window.State?.difficulty?.() === 'hardcore') {
        const f = clamp(1.5 - 2.5 * ((this.enemyHpScaleGap || 1.1) - 1.1), 0.9, 1.5);
        const k = Math.min(1, lead * f / all);
        for (const e of enemies) e.hp = e.maxhp = Math.max(1, Math.round(e.maxhp * k));
      } else if (rest > lead * 0.5) {
        for (const e of enemies.slice(1)) e.hp = e.maxhp = Math.max(1, Math.round(e.maxhp * lead * 0.5 / rest));
      }
    }
    return enemies;
  }

  makeEnemy(sp, i, total) {
    const wv = sp.base;
    const rIdx = ['N', 'R', 'SR', 'SSR'].indexOf(sp.rarity);
    // this enemy's level = pack level, companions a touch lower than the lead
    const level = Math.max(1, this.wildLevel - (i === 0 ? 0 : 1 + Math.floor(this.rng() * 2)));
    const lvScale = 1 + (level - 1) * 0.08;               // +8% stats per level
    // Only SR/SSR receive an extra challenge: normal and R encounters remain
    // accessible early. Existing roster levels and cat stats are untouched.
    // SSR (rIdx 3) eliteFactor pulled 1.22→1.08: at the levels the owner plays (wildLevel ~20) an SSR
    // such as 焰焰 reached ~1072 HP — 2.5–3.5× the player's own cats (~312–472) — which the owner called
    // 超模 ("压低 ssr 的血量"). This trims the SSR pool ~11% (→ ~950 @ wl20) so it stays a beefy boss,
    // not an un-killable sponge. SR/R/N are unchanged (owner only flagged SSR).
    const eliteFactor = rIdx === 3 ? 1.08 : rIdx === 2 ? 1.12 : 1;
    // EARLY-GAME onboarding damp: a fresh-save opener drags because the ~196 HP floor
    // sits in front of a ~12-DPS Lv1 cat. Low-level enemies start with much less HP
    // (Lv1 ~55%), ramping to full by Lv6, so the first fight is short + winnable.
    const earlyDamp = (this.starterRegion ? .48 : .55) +
      (this.starterRegion ? .32 : .45) * Math.min(1, (level - 1) / 5);
    // enemyHpScaleGap (logistic, from the constructor): a little extra HP when the
    // wild out-levels you, gentle so a gap feels tankier without being spongy.
    // RARITY HP: a rare wild is tankier, but the old (1 + rIdx*0.6) made an SR a 2.8× / SSR a 2.8×
    // sponge — stacked on eliteFactor that's a 3.4× base pool, so a lv9 SR 露露 had ~595 HP vs a
    // player cat's ~267 (owner measured: "他的血有500多 → 打不动"). Halve the rarity slope to
    // (1 + rIdx*0.3): SR 2.8→1.9, SSR 2.8→1.9. Rare cats stay meaningfully beefier, not un-killable.
    // Owner 2026-11-28 fix C (A+B+C): wild R/SR died before completing a full Q/E
    // rotation in 1v1 combat log — bump R/SR HP +20% so wild survives long enough
    // for its rotation (now 1.0s per-cast recovery from fix B) to cycle 2+ times.
    // N (rIdx 0) and SSR (rIdx 3) unchanged — SSR already has eliteFactor 1.08 and
    // N is the onboarding tier that should stay forgiving.
    const rsrHpBoost = (rIdx === 1 || rIdx === 2) ? 1.20 : 1;
    const maxhp = Math.round((140 + wv.vit * 7) * (1 + rIdx * 0.3) * lvScale * eliteFactor
                             * earlyDamp * (this.enemyHpScaleGap || 1) * rsrHpBoost);
    // First two battles teach controls; later battles ask for dodging and team skill timing.
    const captures=State.S.catchCount||0;
    // Base challenge ramps with collection progress; flawless-win streak (_stomp,
    // 0..1) adds up to +0.8 so dominators face tougher wild cats (anti-stomp).
    const challenge=(captures<2?0:Math.min(1.8,(captures-1)*.11))+(this._stomp||0)*0.8;
    const col = total === 1 ? 0.7 : 0.58 + (i / Math.max(1, total - 1)) * 0.26;
    const element = (window.Skills && Skills.elementOf) ? Skills.elementOf(sp.id) : null;
    return {
      sp, i, element, rIdx, level,
      role:rIdx>=2?'elite':(i%3===0?'ambusher':i%3===1?'sharpshooter':'skirmisher'),
      phase:0,challenge,
      maxhp, hp: maxhp,
      // place enemies inside the PLAYABLE band (above the control cluster), upper-right
      x: this.W * col, y: (()=>{const top=this.topMargin,bot=this.H-this.bottomMargin;return top+(bot-top)*(0.30+(i%2)*0.22);})(), vx: 0, vy: 0,
      face: -1, t: this.rng() * 3, pose: "idle",
      shieldT:0,protectT:0,protectHits:0,reflectT:0,rootT:0,vulnerableT:0,wardCd:3+this.rng()*3,swipeCd:1,
      // SPECIAL ENERGY (敌我同一套): every enemy charges a special meter from 0 — like the player's
      // ult — instead of starting with a nearly-ready cooldown. It fills over time + on dealing/taking
      // hits; only at 100 can it fire a nova/lob/barrage heavy, then resets to 0. So a fresh pack can
      // NEVER unload a big move at the opening (owner: "每只猫独立从头开始攒"), and each cat's meter is
      // its own. A small per-slot head-start spread (i) keeps packmates from syncing to the same tick.
      fireCd: 0.6 + this.rng() * 0.8, dodgeCd: 0, special: 0,
      specialMeter: -(i * 8) - this.rng() * 10,   // start at/below 0, staggered; must climb to 100
      specialCd:Math.max(2.4,5-rIdx*.6-challenge*.55),telegraph:0,telegraphKind:null,inv:0,
      flash: 0, aggro: 0, heading: Math.PI, bolt: 0,
      // Owner 2026-11-26 '敌我双方伤害都太低，打起来有点慢': base dmg 9→11 (+22%)
      // and rarity slope 3.2→3.8 (+19% per tier). Mirrors the player-side global bump
      // so relative difficulty is preserved. N:11.0 (was 9), R:14.8 (was 12.2),
      // SR:18.6 (was 15.4), SSR:22.4 (was 18.6).
      dmg:(11+rIdx*3.8)*lvScale*(rIdx===3?1.10:rIdx===2?1.06:1)*
        (1+challenge*.12)*(this.starterRegion?.70:1),
      speed:92+rIdx*22+challenge*14,
      fireRate:this.starterRegion?Math.max(.85,1.08-rIdx*.06):
        Math.max(.38,0.8-rIdx*.14-challenge*.1),
      skill: this.pickWildSkillFor(element, rIdx, sp.id, level),
      kit: this.__lastKit,                 // gated kit (role + legal ward flags) — set by pickWildSkillFor
      // REAL SKILL ROTATION (敌我同一套): up to 2 equipped skills the wild cat casts on cooldown, like a
      // player's Q/E, delivered BY KIND (castEnemySkill). Per-slot cd + a staggered opener so the fight
      // doesn't start with an instant skill dump. Fixes "敌人全程只发 projectile，没用我们的技能".
      rotation: (this.__lastKit && this.__lastKit.rotation) || [],
      skillCd: [0, 0],
      // Owner 2026-11-28 live-log: wild died in ~7s before rotation could cycle, so player
      // only ever saw toy basic. Shortened opener from 1.2-2.3s to 0.4-0.8s so wild Q/E
      // casts land inside the fight window. Still staggers to avoid turn-1 volleys.
      rotReady: 0.4 + this.rng() * 0.4,
      // CHARGED ULT (SR+ only): a signature ult the enemy charges over the fight and fires ONCE,
      // telegraphed + interruptible, at reduced power. Mirrors the player's ult meter so the
      // enemy's biggest move is an EARNED, readable event — not a free per-cast nuke (the old bug).
      ultSkill: rIdx >= 2 ? (this.__lastKit && this.__lastKit.ult) || null : null,
      ultMeter: 0, ultFired: false,        // 0..100; one charged ult per fight
      // POISE/韧性: only authored stagger actions (泰山压顶, 纸箱埋伏,
      // cast interrupts) break poise. Ordinary hits cause armor break instead.
      // Partial poise losses persist. Only reaching ZERO unlocks recovery:
      // after the stagger window, refill the gauge during a separate recovery phase.
      poise: Math.round(maxhp * 0.6), poiseMax: Math.round(maxhp * 0.6), staggerT: 0,
      poiseRecovering: false, poiseComboHits: 0, poiseLastHitAt: -99,
      tags: [], alive: true,
    };
  }
  // alive enemies helper
  liveEnemies() { return this.enemies.filter(e => e.alive); }

  makeFighter(cat, i) {
    const s = cat.stats;
    // HP/dmg derive purely from the cat's STATS (single source of truth). Level is
    // expressed THROUGH the stats, which grow along the breed's identity (see
    // State.addXp): a Lv.9 cat has genuinely bigger stats than a Lv.3 one.
    // AFFINITY (亲密) → temporary % stat modifier, capped ±15%. High bond buffs stats
    // up to +15%; low bond or a RECENT DEATH (cat._deathPenaltyUntil set on faint)
    // temporarily DROPS them. Multiplies hp + dmg; never permanent (recomputed each
    // battle from live affinity). 撸猫 raises affinity → this is how petting helps.
    const aff = Math.max(0, Math.min(100, cat.affinity || 0));
    // Owner 2026-11-28: cap affinity swing to ±10% (was ±15%). aff 50 → 1.0, 100 → 1.10, 0 → 0.90.
    let affMult = 1 + 0.10 * ((aff - 50) / 50);
    if (cat._deathPenaltyUntil && Date.now() < cat._deathPenaltyUntil) affMult *= 0.88;  // recent faint: shaken
    affMult = Math.max(0.85, Math.min(1.10, affMult));
    // HP is BREED-EXPRESSED + ROLE-AWARE. Owner 2026-11-28 live screenshot: at Lv50 star
    // (ssr dps, cha-heavy) sat at 1500 and 圆宝 (sr fighter) at 1766 — nearly identical.
    // Owner wanted tanks ~2200 and dps ~1200 so role identity is readable. Prior flat
    // formula (110 + vit*10) collapsed the spread since vit climbs similar across roles.
    // New: per-role base + vit slope, keyed off cat.buildType or breed fallback.
    // Owner 2026-11-28 screenshot: 圆宝 (jiafei, authored role=tank) at Lv50 vit 150ish
    // was still 1766 HP because prior formula 230+vit*12 under-scaled tank. Bumped tank/
    // support to 400+vit*14 so a Lv50 tank reliably hits ~2200+ independent of exact vit.
    // Also widened the glass/fighter gap. buildType override wins; breed fallback via
    // Skills.buildTypeForBreed (which authors jiafei=tank regardless of base stats).
    const _hpRole = cat.buildType || (window.Skills && Skills.buildTypeForBreed && Skills.buildTypeForBreed(cat));
    // Owner 2026-11-29 screenshot: 幽幽 Lv50 dps=907 HP, 圆宝 Lv50 tank=1766 HP —
    // both ~20% too low for an Lv50 SR/legendary. Observed actual vit scaling
    // (tank 圆宝 vit≈110, dps 幽幽 vit≈106 at Lv50) is lower than the 11-28 estimate.
    // Re-tuned to hit:
    //   tank aff100 ~2112: (600 + 110*12) * 1.10 ≈ 2112
    //   tank aff50  ~1920: (600 + 110*12) * 1.00 ≈ 1920
    //   dps aff100 ~1215: (150 + 106*9) * 1.10 ≈ 1215
    //   fighter mid ~1430 @ vit 110 aff100: (200 + 110*10) * 1.10 ≈ 1430
    const _hpTier = (_hpRole === 'tank' || _hpRole === 'support')
      ? { base: 600, vit: 12 }                                   // meat wall (11-29: bumped 500→600 base + 10→12 slope for Lv50 SR targets)
      : (_hpRole === 'dps' || _hpRole === 'control' || _hpRole === 'assassin')
        ? { base: 150, vit:  9 }                                 // glass (11-29: 80→150 base, 7→9 slope — SR dps shouldn't die in two hits)
        : { base: 200, vit: 10 };                                // fighter / bruiser mid (11-29: 140→200, 8→10)
    const maxhp = Math.round((_hpTier.base + s.vit * _hpTier.vit) * affMult);
    // element + a learned loadout from the skill library (Q / E slots)
    const element = (window.Skills && Skills.elementOf) ? Skills.elementOf(cat.species) : null;
    let loadout = null;
    if (window.Skills && Skills.ensureLoadout) { Skills.ensureLoadout(cat); loadout = cat.loadout; }
    const skillOf = id => (window.Skills && Skills.skillById) ? Skills.skillById(id) : null;
    // bond(纽带) bonuses — higher affinity = more damage, shorter cd, revive
    const bond = (window.Skills && Skills.bondBonuses) ? Skills.bondBonuses(Skills.bondTier(cat.affinity || 0)) : { dmgMult: 1, cdReduction: 1, reviveOnce: false };
    // Roguelike attrition: a cat carries its wounded HP between field battles via
    // cat._hpFrac (set by game.js after each explore win). Full HP if unset (yard
    // fights, fresh runs). Dead-on-arrival is avoided with a small floor.
    const carried = window.State?.catHpFraction?.(cat) ?? 1;
    return {
      cat, i, element, bond,
      hp: Math.round(maxhp * carried), maxhp,
      x: this.W * 0.3, y: this.H * 0.6, vx: 0, vy: 0,
      r: 20, inv: 0, dashT: 0, dodgeCd: 0,   // MUST init: both auto-dodge gates test f.dodgeCd<=0, and undefined<=0 is false → without this the player's auto cats NEVER dodge a shot (enemy builder sets it; the player's was missing — a shipped P0 where cats just stood eating darts)
      // Base movement reduced to 120. AGI grants +0.35% per point,
      // capped at +20% (maximum normal run speed 144).
      // Owner 2026-11-29: tank felt as fast as fighter/dps once AGI hit the +20% cap.
      // Apply a ROLE speed multiplier so frontline bulk moves slower — role identity
      // on movement speed, not just HP/damage. Only slow tank+support; fighter/dps/
      // control/assassin stay neutral (assassin boost removed — overshot ranged envelope
      // in combat-matrix, and the tank complaint was about speed, not assassin pace).
      speed: 120 * (1 + Math.min(0.20, Math.max(0, s.agi || 0) * 0.0035))
             * ((_hpRole => _hpRole === 'tank' ? 0.85
                            : _hpRole === 'support' ? 0.90
                            : 1.0)(cat.buildType || window.Skills?.buildTypeForBreed?.(cat) || 'fighter')),
      // Damage scales off the cat's TOP offensive stat — POWER or AGILITY — so an agile striker
      // (暹罗/桃桃/豹猫: agi>pow) hits as hard as a bruiser of equal investment instead of its
      // signature stat being dead weight (owner: agi-dps "打不动"). A small slice of the OTHER of
      // the two still counts so a balanced spread isn't punished.
      // GLOBAL COEFFICIENT 0.52 (was briefly 0.78 — an over-correction that inflated EVERY cat's base
      // damage +36–50% over origin, owner: "伤害过分高了"). 0.52 restores a balanced/bruiser/max-level
      // cat to ~0.89–1.01× its origin output (Lv1 pure-pow starters dip to ~0.89; the min(pow,agi)*0.15
      // term offsets the coefficient drop so pow cats land near origin, not the naive 0.52/0.62=0.84).
      // The agi term keeps an agi-heavy dps at ~1.1–1.26× its origin (pow-only) output — these breeds
      // carry real pow so were never truly "near-zero"; the term still ends their signature stat being
      // dead weight (the agi-dps fix) WITHOUT the across-the-board spike. Skill ratios + enemy dmg unchanged.
      // Owner 2026-11-28 "调低基础攻击力的成长公式" — shrink 12% on base + scaling to pull
      // player burst down one notch WITHOUT touching skill power coefficients (emberClaw 1.3
      // etc.) so heavy/light/basic tier RATIOS stay intact. Flat 6→5, pow slope 0.7→0.62,
      // min slope 0.15→0.13. A Lv16 fighter (pow90 agi80 vit130) sees baseline dmg drop
      // from ~45 → ~40 (~11% nerf), carried forward through every skill power × dmg path.
      dmg: (5 + Math.max(s.pow, s.agi) * 0.62 + Math.min(s.pow, s.agi) * 0.13) * (bond.dmgMult || 1) * 0.52,
      shieldT:0,damageBoostT:0,protectT:0,protectHits:0,reflectT:0,rootT:0,vulnerableT:0,kneadStacks:0,kneadT:0,
      tags: [], status: {}, slowed: false,
      // Projectile speed is decoupled from AGI (flat): the shot's speed belongs to the
      // SHOT, not the cat's legs — AGI should move the cat, not make its toys hypersonic.
      projSpeed: 300,
      // Opening cooldowns: skills start on cooldown so a fight can't open with an
      // instant alpha-strike of every ability. Basic (poke) is ready; Q/E wind up.
      cd: { basic: 0, q: 1.6, e: 2.4 },
      // the two active skills this cat actually knows (from its element loadout)
      // basicSkill: slot 0 may hold a low-power attack skill chosen as the basic
      // (incl. 烈焰猫爪); null = the innate cat-toy toss. Only accept basic-eligible.
      basicSkill: (loadout && loadout[0] && Skills.basicEligible?.(skillOf(loadout[0]))) ? skillOf(loadout[0]) : null,
      qSkill: loadout ? skillOf(loadout[1]) : null,
      eSkill: loadout ? skillOf(loadout[2]) : null,
      ultSkill: loadout ? skillOf(loadout[3]) : null,
      revived: false,
      alive: true,
      hitFlash: 0,
      t: this.rng() * 3, moving: false, _aim: 0,
    };
  }
  me() { return this.team[this.active]; }

  // Combat cat draw scale, relative to the ARENA size so cats look consistent
  // whether the stage is a small window or a big desktop canvas. Baseline is the
  // old fixed 0.62 at the reference 1100x720 stage; it grows/shrinks with the
  // arena diagonal, clamped so cats never get tiny or cartoonishly huge.
  catScale(role='ally') {
    // The old 0.50 floor made cats markedly smaller than their map versions.
    // Boost whole-body readability while keeping room for dodge telegraphs.
    const diag=Math.hypot(this.W||1100,this.H||720);
    const ratio=Math.sqrt(diag/Math.hypot(1100,720));
    // CatMotion.draw applies a further 0.70 watercolor-art scale. Compare
    // the VISIBLE cat against the exploration lead (1.0 * .70), not against
    // the input number here: combat hero should be ~0.98 of map hero.
    const readable=clamp(.93*ratio,.87,1.04);
    if(role==='active')return Math.min(1.10,readable*1.12);
    if(role==='enemy')return readable*.95;
    return readable;
  }

  toggleAuto() {
    if(this.firstBattleManual&&!this.autoMode){
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      this.game.toast(en?'🤖 Auto unlocks after your first battle':'🤖 首场战斗后解锁自动战斗');
      return false;
    }
    this.autoMode = !this.autoMode;
    if(this.autoMode)this.autoUsed=true;
    // Store the choice once. Every future encounter defaults to the player's
    // last mode; players may still switch manually at any time.
    if(window.State?.S){
      State.S.battlePrefs=State.S.battlePrefs||{};
      State.S.battlePrefs.autoBattle=this.autoMode;
      State.save();
    }
    this._autoLastAction=null;
    this.commandTarget=null;
    if(!this.autoMode&&!State.S.battlePrefs?.manualTutorialSeen){
      this.coach=this.initCoach();this.game.touchAutoFire=!!this.game.isTouch&&!this.coach;
      if(this.coach)this.game.showFirstManualTutorial();
    }else if(this.autoMode){this.coach=null;this._coachHighlight=null;}
    else if(this.game.isTouch)this.game.touchAutoFire=true;
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    this.game.toast(this.autoMode?(en?'🤖 Auto battle · command your cats':'🤖 自动战斗 · 指挥猫咪')
      :(en?'🎮 Manual · move and use skills':'🎮 手动战斗 · 移动与释放技能'));
    return this.autoMode;
  }

  // ---------------- TACTICAL AUTO BATTLE ----------------
  // Default preset is adaptive. Hand-edited gambits remain respected, so a
  // player's saved custom priorities are not overwritten by game upgrades.
  isDefaultGambit(cat) {
    const rules=cat?.gambits;
    if(!Array.isArray(rules)||!rules.length)return true;
    const sig=a=>a.map(r=>r.cond+':'+r.act).join('|');
    const current=window.Skills?.defaultGambits?.(cat)||[];
    if(sig(rules)===sig(current))return true;
    // Early versions accidentally saved a truncated preset with no Q/E skills.
    const old=[
      ['selfHpBelow25','heal'],['selfHpBelow40','retreat'],['incomingProj','dodge'],
      ['enemyHpBelow30','ult'],['comboPrimed','finisher'],['enemyHasTag','combo'],
      ['enemyFar','skillQ'],['enemyClose','basic'],['always','basic']
    ];
    for(let n=4;n<=8;n++){
      const legacy=old.slice(0,n).concat([old[8]]);
      if(sig(rules)===legacy.map(v=>v.join(':')).join('|'))return true;
    }
    return false;
  }

  // Predict projectile collision, not merely projectile proximity. A shot
  // traveling away does not waste an evasive cooldown.
  incomingThreat(f) {
    let nearest=null, best=Infinity, converging=0;
    for(const p of this.projectiles){
      if(p.owner!=='wild'||p.life<=0)continue;
      const speed2=p.vx*p.vx+p.vy*p.vy;
      const dx=f.x-p.x,dy=f.y-p.y;
      const eta=speed2>1?(dx*p.vx+dy*p.vy)/speed2:0;
      // Look a bit FURTHER ahead (0.62s, was 0.45) so a cat flags a shot in time to actually move
      // out of it instead of noticing it 2 frames before impact and eating it.
      if(eta<-.04||eta>.62)continue;
      const t=Math.max(0,eta);
      const miss=Math.hypot(p.x+p.vx*t-f.x,p.y+p.vy*t-f.y);
      if(miss<(p.r||7)+f.r*.8+13){
        converging++;                                       // how many wild shots are about to land
        if(eta<best){nearest={p,d:Math.hypot(dx,dy),eta};best=eta;}
      }
    }
    // A MULTI-PELLET VOLLEY (≥2 shots converging) is flagged so the dodge decision can't dismiss
    // the whole burst on one failed coin-flip — eating 3 darts at once is a spike, not "a hit".
    if(nearest)nearest.volley=converging;
    return nearest;
  }

  // Is this cat standing inside (or near the edge of) a telegraphed must-dodge
  // smash disc that hasn't gone off yet? Returns the disc center so the auto-AI
  // can flee straight out, same as a human reading the red circle.
  incomingSmash(f) {
    const R = 86;
    for (const e of this.liveEnemies()) {
      if (e.telegraphKind !== 'smash' || e.telegraph <= 0 || !e.smashTarget) continue;
      if (Math.hypot(f.x - e.smashTarget.x, f.y - e.smashTarget.y) <= R + 18) return e.smashTarget;
    }
    return null;
  }

  // Task #53 — in-battle 补血道具. Consumes 1 medkit from State.S.medkits and
  // heals the ACTIVE cat for 35% of maxhp (same ratio as the exploration-menu
  // medkit). 1.5s cooldown prevents spam. Hotkey: X.
  useInBattleMedkit(f){
    f=f||this.me(); if(!f||!f.alive)return false;
    if((this._medkitCd||0)>0)return false;
    if((window.State?.S?.medkits||0)<1){this.game.toast(window.MorrowwishI18n?.get?.()==='zh'?'没有急救包了':'No first-aid kits');return false;}
    const before=f.hp, heal=Math.round(f.maxhp*0.35);
    f.hp=Math.min(f.maxhp,f.hp+heal);
    window.State.S.medkits--; window.State.save?.();
    this._medkitCd=1.5;
    this.vfx?.ring?.(f.x,f.y,{r0:8,vr:70,life:.5,color:'#9be8a8',width:3});
    this.vfx?.text?.(f.x,f.y-40,'+'+Math.round(f.hp-before),'#9be8a8',14);
    window.MorrowwishAudio?.effect?.('heal');
    this.game.refreshHUD?.();
    return true;
  }

  // Only a support skill can actually heal or buff. "Heal" gambits never
  // blindly cast an offensive skill just because its cooldown is ready.
  supportSlot(f,kind) {
    for(const [slot,sk,cd] of [['e',f.eSkill,f.cd.e],['q',f.qSkill,f.cd.q]]){
      if(!sk||cd>0)continue;
      if(kind==='heal'&&sk.kind==='heal')return slot;
      if(kind==='shield'&&sk.kind==='buff'&&(!f.shieldT||f.shieldT<.25))return slot;
      if(kind==='buff'&&sk.kind==='buff'&&(!f.damageBoostT||f.damageBoostT<.3))return slot;
    }
    return null;
  }

  castSlot(f,slot,aim) {
    return slot==='q'?this.skillQ(f,aim):slot==='e'?this.skillE(f,aim):false;
  }

  markAutoAction(f,what) {
    if(f!==this.me())return;
    this._autoLastAction=what;
    this._autoLastAt=this.t;
  }

  // SINGLE SOURCE OF TRUTH for melee (claw) hit reach. basicAttackRange, the offensive()
  // fire-gate, and skillEngageReach ALL derive from this so the engagement band can never
  // drift past the distance a claw actually connects (the "前排站远挨打" bug). Keyed to the
  // target body radius so a fat enemy is reachable at its edge; ~50px for a standard r=18.
  meleeReach(target=null){ const r=(target&&target.r)||18; return 42+r*0.45; }

  // BASIC attacks are independent of the Q/E planner. An equipped melee basic
  // must close into claw contact; the fallback toy projectile expires after 0.5s.
  basicAttackRange(f,target=null) {
    const sk=f.basicSkill, r=target?.r||18;
    // A MELEE basic fires out to the actual claw-arc reach (meleeStrike uses 64 + r*0.65 ≈ 75px),
    // NOT the tight ~50px engagement anchor (meleeReach). The anchor is where a frontliner PREFERS
    // to stand; the swing connects farther. Gating the basic trigger at the anchor meant a cat with
    // e.g. 寒冰爪 as its basic would never auto-swing from where it could actually hit — the basic
    // "一直不触发" the owner reported. +4 margin so a target on the very edge still triggers it.
    if(sk?.kind==='melee')return 64 + r*0.65 + 4;
    if(sk?.kind==='dash')return 112;
    if(sk?.kind==='pounce')return 135;
    if(sk?.kind==='chain')return 200;
    // Toy toss spawns 22px ahead and travels at projSpeed for 0.5s.
    // Leave a small margin for moving targets and lead-angle error.
    return Math.min(175,22+(f.projSpeed||300)*.5+r*.35-9);
  }

  autoBasicAttack(f,tgt) {
    if(!f?.alive||!tgt?.alive||f.cd.basic>0||f._castRoot>0||f._beamRoot>0)return false;
    const target=this.commandTarget?tgt:this.unwardedTarget(f,tgt);
    if(!target?.alive)return false;
    const dist=Math.hypot(target.x-f.x,target.y-f.y);
    if(dist>this.basicAttackRange(f,target))return false;
    // Only projectile-based basics can bounce off the enemy's reflect wall.
    const kind=f.basicSkill?.kind||'projectile';
    if(['projectile','beam'].includes(kind) &&
       (this.reflectCovers(target,f.x,f.y)||this.wallBlockingLine(f.x,f.y,target.x,target.y,'me')))
      return false;
    const aim=this.autoAim(f,target,f.projSpeed||300);
    f._aim=aim;
    this.fireBasic(f,aim);
    return true;
  }

  // The ENGAGEMENT REACH of one skill — the farthest distance from which it can actually connect.
  // SINGLE SOURCE OF TRUTH shared by kitRangeBand (below) and the offensive() fire-gate in
  // smartAutoAction: both must agree on "can this fire from here", or the cat parks at a distance
  // its own skill can't reach (the 水枪-beam-at-150 bug) or kites outside its basic (the old ranged
  // bug). Numbers mirror offensive()'s per-kind gates and each skill's geometry:
  //   melee arc ≈ 74 • dash lunge ≈ 150 • leap ≈ 200 • pounce gap-close ≈ 240 • chain ≈ 240 •
  //   beam = its own sk.reach (水枪 300) • projectile fan = its reach or the generous ~240 poke •
  //   heal/buff have no offensive reach → fall back to the basic-toy reach.
  skillEngageReach(sk,basicRange){
    if(!sk)return 0;
    switch(sk.kind){
      // Owner 2026-11-26 bug: "近战猫不怎么用近战技能". meleeReach() returns ~50 (anchor
      // preference) but meleeStrike actually CONNECTS out to 64 + r*0.65 ≈ 76. The fire gate
      // was using the anchor, so a cat that got pushed to 55-70px from target was reported
      // as "too far to swing" even though the swing would have landed. Match the real hit
      // geometry (same +4 margin as basicAttackRange's melee branch at L1034).
      case 'melee':return 72;   // claw CONTACT range, matches meleeStrike + basicAttackRange
      case 'dash':return 175;    // matches dashLunge _dashReach (closes a ranged kiter's standoff)
      case 'leap':return 215;    // matches leapSlam max
      case 'pounce':return 240;  // flyingPounce reaches 210; AI may commit from a touch farther
      case 'chain':return 240;
      case 'beam':return sk.reach||300;
      // A plain fan/toss projectile flies about as far as the basic toy, so its band should hug
      // like the basic (holding farther only trades away the basic's steady DPS — verified). Only
      // a skill that DECLARES a long reach (or a known long-range id like prismBeam) stands off.
      case 'projectile':return sk.id==='prismBeam'?520:Math.max(basicRange,sk.reach||0);
      case 'aoe':return sk.reach||240;
      default:return basicRange;                 // heal/buff: fight at basic-toy range
    }
  }

  // ---- UTILITY-SCORED ENGAGEMENT BAND -----------------------------------------
  // A fighter's preferred engagement distance comes from the TOOLS it carries, scored as a small
  // utility AI (Dave-Mark IAUS style: enumerate candidate standoff distances, score each by a few
  // weighted CONSIDERATIONS through response curves, pick the best) instead of a hand-written
  // if/else per build. The design is "skill-reach-primary, build micro-tweak": engagement distance
  // is driven by the equipped skill's REAL reach (skillEngageReach — the same gate offensive()
  // fires on), and the BUILD only nudges in/out within that; it does NOT decide the band outright.
  // Returns {min,max,rush} (px) + a 'role' tag the steering/action layers read. HP-gate: when badly
  // hurt the whole band shifts outward (retreat) like a human backing off.
  //   rush : below min → close the gap hard (seek)   min..max : hold → strafe   above max : re-approach
  //
  // CONSIDERATIONS (per candidate distance d), each a response curve in [0,1], combined by weight:
  //   (a) canOutput  — can the equipped Q/E/basic actually FIRE from d. The basic toss (reach ≈
  //        basicRange) is a kiter's DPS backbone (near-constant uptime); the special is a cooldown
  //        commit — so output rewards being inside basicRange, with partial credit out to skillReach.
  //        This is why a beam does NOT want to sit at its full 300 reach: standing past basicRange
  //        trades away the basic's steady DPS (verified in scripts/check-cat-bond-band-fitness.mjs).
  //   (b) safety    — a bell curve around THIS build's preferred standoff (a fraction of skillReach);
  //        frontliners prefer contact (wide tolerance, they don't mind being close), backliners
  //        prefer the skill-reach standoff (tight tolerance — they want their spacing).
  //   (c) closeness — an extra penalty for a BACKLINE build hugging below its preferred standoff
  //        (dps/control/support want to kite); ~0 for frontliners (tank/fighter/assassin fight close
  //        even with a ranged poke equipped — the owner's existing intent).
  // HARD CONSTRAINT: the retreat floor (min) is clamped ≤ basicAttackRange so the basic always
  // connects — the exact "ranged cat can't basic-attack" regression we must not reintroduce.
  kitRangeBand(f) {
    // Owner 2026-11-28 — RSI winner `agent:alternating-oscillator` (score 0.712 on a
    // SINGLE fighter build with Q=melee + E=projectile; evaluator did NOT test dps/control/
    // support/tank and did NOT test teams, target-picking, peel, or heal-aim). OPT-IN only via
    // `this.useOscillatorBand === true`, AND **frontline-only** (tank/fighter/assassin). Backliners
    // (dps/control/support) skip this branch to avoid being pulled out of their skill-reach standoff.
    // SCOPE: narrow proxy — do NOT infer anything about backliners from this winner.
    if (this.useOscillatorBand) {
      const _oscBuild = f.cat?.buildType || window.Skills?.buildTypeForBreed?.(f.cat);
      const _oscFrontline = _oscBuild === 'tank' || _oscBuild === 'fighter' || _oscBuild === 'assassin';
      if (_oscFrontline) {
        const _oHp = f.hp / (f.maxhp || 1);
        const _q = (f.cd && f.cd.q) || 0;
        const _e = (f.cd && f.cd.e) || 0;
        const _bothReady  = _q <= 0.15 && _e <= 0.15;
        const _bothCool   = _q >= 2.5  && _e >= 2.5;
        if (_bothReady) return { min: 50,  max: 85,  rush: 50,  role: 'assassin', hp: _oHp };
        if (_bothCool)  return { min: 200, max: 280, rush: 280, role: 'ranged',   hp: _oHp };
        return             { min: 110, max: 160, rush: 120, role: 'bruiser',  hp: _oHp };
      }
      // backliner: fall through to baseline build-aware logic below
    }
    // Owner 2026-11-27 — RSI winner `agent:allied-hp-peeler` (score 0.706 vs baseline 0.692,
    // +2.05%). HONESTY CORRECTION 2026-11-28: the +2.05% "win" was produced in an evaluator
    // that has NO teammates (evaluator.mjs:220 builds a single-cat team), so the peel branch
    // NEVER FIRED during scoring. The gain is seed/noise within harness variance, not a
    // validated peel strategy. Keeping the branch as a role-theory intent, but gating to
    // frontline builds (tank/fighter/assassin) so dps/control/support cats are NOT pulled
    // to 60-100 tank range the moment an ally drops below 50% HP. Same bug class as the
    // oscillator incident — the 2a9fc7bb §9/§10 supervisor rules would FAIL this branch
    // if re-reviewed today. Will revisit once evaluator has real team scenarios (roadmap
    // items 1 + 3). HP-gated: self must be at ≥50% HP so a dying cat isn't told to tank.
    const _selfHp = f.hp / (f.maxhp || 1);
    const _peelBuild = f.cat?.buildType || window.Skills?.buildTypeForBreed?.(f.cat);
    const _peelFrontline = _peelBuild === 'tank' || _peelBuild === 'fighter' || _peelBuild === 'assassin';
    const _peelCandidate = _peelFrontline && _selfHp >= 0.5 && (this.team || []).some(m =>
      m !== f && m.alive && m.maxhp && (m.hp / m.maxhp) < 0.5
    );
    if (_peelCandidate) {
      const min = 60, max = 100;
      return { min, max, rush: min + 5, role: 'tank', hp: _selfHp };
    }
    const skills=[f.qSkill,f.eSkill].filter(Boolean);
    const isMelee=sk=>sk&&(sk.kind==='melee'||sk.kind==='dash'||sk.kind==='leap'||sk.kind==='pounce');
    const isOffensive=sk=>sk&&['melee','projectile','beam','chain','dash','pounce','leap','aoe'].includes(sk.kind);
    const basicRange=this.basicAttackRange(f);           // keep the retreat floor inside the basic's hit reach
    // Combat positioning is owned by the CAT'S BUILD, not by whichever skill happens to be slotted:
    // a tank/fighter/assassin may equip a ranged poke without turning into a backline kiter.
    const build=f.cat?.buildType||window.Skills?.buildTypeForBreed?.(f.cat);
    const frontliner=build==='tank'||build==='fighter'||build==='assassin';
    // Is a melee/gap-closer skill READY right now? (drives hit-and-run: commit when it's up, kite
    // out while it recharges instead of hugging and eating free hits).
    const meleeReady=['q','e'].some(slot=>{
      const sk=slot==='q'?f.qSkill:f.eSkill;
      return isMelee(sk) && (f.cd?.[slot]||0)<=0;
    });
    const hasMelee=skills.some(isMelee);
    // SINGLE SOURCE OF TRUTH for "how far can I fight from": the longest reach among equipped
    // offensive skills, else the basic toy. The band is DERIVED from this, so it can never contradict
    // the fire-gate (fixes 水枪 reach-300 parking at basic range).
    const offensive=skills.filter(isOffensive);
    // A BACKLINER (dps/control/support) anchors its standoff on its RANGED reach — a stray gap-closer
    // (dash/pounce/leap) in the kit is an ESCAPE/engage tool, NOT a reason to stand at melee range.
    // Without this, a dps that auto-equipped e.g. 疯跑冲刺(dash) got classed as a mid-range bruiser
    // and hugged to ~139px (owner: "露露 站太近"). Frontliners still use the full set (they want in).
    const reachSkills=frontliner
      ? offensive
      : (offensive.filter(sk=>!isMelee(sk)).length ? offensive.filter(sk=>!isMelee(sk)) : offensive);
    const skillReach=reachSkills.length
      ? Math.max(...reachSkills.map(sk=>this.skillEngageReach(sk,basicRange)))
      : basicRange;
    // per-build engagement profile: pref = preferred standoff as a FRACTION of skillReach, tol =
    // width of the safety bell (how far from pref is still comfortable), close = how much a backliner
    // hates hugging. Frontliners: low pref, wide tol, ~0 closeness penalty.
    // Owner 2026-11-27: tank body-block only for MELEE-shaped tank kits. A tank with
    // a beam/ranged skill needs standoff for its actual output (combat-matrix:276
    // asserts tank+beam deals ≥1900 dmg over 12s — hugging at 54px breaks it).
    const tankHasRanged = build === 'tank' && skills.some(sk =>
      sk && (sk.kind === 'beam' || sk.kind === 'projectile' || sk.kind === 'chain'));
    const P={
      // Melee tank plants on top. Ranged-skill tank keeps its original profile.
      tank:     tankHasRanged ? {pref:0.30,tol:1.00,close:0.15} : {pref:0.18,tol:0.55,close:0.10},
      fighter:  {pref:0.34,tol:0.95,close:0.18},
      assassin: {pref:0.26,tol:1.00,close:0.12},
      dps:      {pref:0.62,tol:0.48,close:0.95},
      control:  {pref:0.60,tol:0.52,close:0.90},
      support:  {pref:0.66,tol:0.48,close:1.00},
    }[build] || {pref:0.50,tol:0.60,close:0.60};
    const clampN=(v,a,c)=>v<a?a:v>c?c:v;
    // ANCHOR reach for the preferred standoff. A FRONTLINER wants CONTACT: a gap-closer's long
    // travel (pounce 240 / leap 200) is how far it LUNGES to reach the target, NOT a distance to
    // sit at — so cap the frontliner's anchor near contact (≈ basicRange) so a brawler never drifts
    // to a standoff just because it carries a leap. Backliners anchor on the full skill reach.
    const anchorReach=frontliner?Math.min(skillReach,Math.max(96,basicRange*0.7)):skillReach;
    const pref=clampN(P.pref*anchorReach, frontliner?40:Math.min(120,basicRange*0.7), skillReach);
    const tolBand=Math.max(60,anchorReach*P.tol);
    // enumerate candidate standoff distances, score each by the weighted considerations, keep best.
    let bestScore=-1e9,bestD=pref;
    const top=Math.max(skillReach,basicRange);
    // A frontliner leans on the basic toss (DPS backbone, near-constant uptime); a BACKLINER leans
    // on its ranged SKILL and shouldn't crowd forward just to keep the weak toy-toss basic in range
    // (that pulled 露露/dps to ~139px). Flip the output weighting by line.
    const wBasic=frontliner?0.62:0.34, wSkill=frontliner?0.38:0.66;
    for(let d=20;d<=top;d+=5){
      const basicOk=d<=basicRange?1:0;                   // (a) canOutput
      const skillOk=d<=skillReach?1:0;
      const output=wBasic*basicOk+wSkill*skillOk;        // frontline = basic-led; backline = skill-led
      const dev=(d-pref)/tolBand;                        // (b) safety — bell around preferred standoff
      const safety=clampN(1-dev*dev,0,1);
      const under=d<pref?(pref-d)/Math.max(1,pref):0;    // (c) closeness — backliner hug penalty
      const closePen=P.close*under*under;
      const score=1.05*output + 0.95*safety - 0.9*closePen;
      if(score>bestScore){bestScore=score;bestD=d;}
    }
    // Build the band around the best-scoring distance. HARD CONSTRAINT: min ≤ basicRange so the
    // basic always connects (the old "ranged cat can't basic" bug). Frontliners keep a close floor.
    // Owner 2026-11-27: tank hugs TIGHTER than other frontliners (body-block). Shrink its
    // half-widths and let its min floor go below the generic frontliner floor of 32.
    // Gated on melee-shaped tank only — a tank with a beam/ranged skill keeps standoff.
    const isHugTank = build === 'tank' && !tankHasRanged;
    const halfLo = isHugTank ? 12 : (frontliner ? (meleeReady?20:26) : 24);
    const halfHi = isHugTank ? 18 : (frontliner ? 26 : 22);
    const minFloor = isHugTank ? 22 : (frontliner ? 32 : 40);
    let min=clampN(bestD-halfLo, minFloor, basicRange);
    let max=Math.max(min+16, bestD+halfHi);
    // Frontline breed with its melee special on cooldown: a little breathing room while it recharges
    // (hit-and-run), but it NEVER becomes a backline kiter — bestD already sits at contact for them.
    if(frontliner&&hasMelee&&!meleeReady){min+=18;max+=18;}
    // HARD CAP for frontliners: never strafe past the reach of the longest offensive skill they
    // carry. For a PURE-melee brawler skillReach == meleeReach (~50) so the band can't drift out to
    // where the claw whiffs (the owner's "前排站远挨打"); a bruiser with a ranged poke has a larger
    // skillReach, so its breathing-room/standoff is preserved. Keep ≥16 wide and min ≤ the cap.
    if(frontliner){ max=Math.min(max,Math.round(skillReach)); min=Math.min(min,Math.max(32,max-16)); }
    const isSupport=sk=>sk&&(sk.kind==='heal'||sk.kind==='buff');
    // A BACKLINER (dps/control/support) is ALWAYS 'ranged' even if it carries a gap-closer — the
    // dash is an escape, not a brawl commitment, so it must not read as 'bruiser' and crowd forward.
    // 'bruiser' (melee + ranged mix that fights mid) is reserved for FRONTLINE builds only.
    const role=frontliner
      ? (build==='tank'?'tank':build==='assassin'?'assassin'
        : (hasMelee&&skills.some(sk=>!isMelee(sk)&&isOffensive(sk)) ? 'bruiser' : 'melee'))
      : (offensive.length ? 'ranged'
        : skills.length&&skills.every(isSupport) ? 'support' : 'basic');
    // HP-gated retreat: shift the band outward + widen as HP drops below 30%.
    const hp=f.hp/f.maxhp;
    if(hp<0.3){const push=(0.3-hp)/0.3*120;min+=push;max+=push;}
    const rush=min; // alias for readability at the call site
    return {min:Math.round(min),max:Math.round(max),rush:Math.round(rush),role,hp};
  }

  // Per-fighter orbit sign (±1) that flips on a random 0.8–2.5s cadence, with the
  // OCCASIONAL feint (a quick extra reversal) so a human can't just pre-aim the
  // strafe. Shared by the active cat and allies/enemies (keyed by a prefix so each
  // entity keeps its own timer/phase without colliding).
  orbitSign(e,key,dt){
    const kT=key+'FlipT',kS=key+'Sign',kF=key+'Feint';
    if(e[kS]==null)e[kS]=this.rng()<0.5?-1:1;
    e[kT]=(e[kT]||0)-(dt||0);
    if(e[kT]<=0){
      e[kS]=-e[kS];
      e[kT]=1.6+this.rng()*1.8;                   // next scheduled flip (1.6–3.4s: a deliberate direction change, not a vibration)
      // ~10% of flips are a "feint": reverse again almost immediately (rare, so it reads as a juke not jitter)
      e[kF]=this.rng()<0.10?0.14+this.rng()*0.12:0;
    }
    if(e[kF]>0){e[kF]-=(dt||0);if(e[kF]<=0){e[kS]=-e[kS];}}
    return e[kS];
  }

  // Persistent WANDER: a slowly random-walking heading projected onto a small circle
  // ahead of the fighter. Cheap, bounded, and gives movement organic drift so two
  // cats with the same band don't trace identical arcs. Returns a unit-ish vector.
  wanderVec(e,key,dt){
    const k=key+'Theta',kr=key+'WRate';
    // Low-frequency drift: theta advances at a per-fighter rate that itself slews only
    // gently, so the heading sweeps smoothly instead of jumping every frame. (The old
    // version re-rolled a full ±2.5 rad/s step each frame → that read as jitter.)
    if(e[k]==null){e[k]=this.rng()*Math.PI*2;e[kr]=(this.rng()*2-1)*0.9;}
    // nudge the drift rate slowly (bounded) so the wander isn't perfectly periodic
    e[kr]=clamp(e[kr]+(this.rng()*2-1)*0.4*(dt||0.016),-1.1,1.1);
    e[k]+=e[kr]*(dt||0.016);
    return {x:Math.cos(e[k]),y:Math.sin(e[k])};
  }

  // Blend a kit band into a movement vector: seek when outside the band, flee when
  // inside its inner edge, strafe (randomized flipping orbit) while holding it, plus
  // a light wander. nx,ny = unit vector toward the target; dist = current distance.
  bandSteer(f,nx,ny,dist,band,dt){
    const d=dt!=null?dt:(this._lastDt||0.016);
    // HYSTERESIS: switch mode only when CLEARLY past a threshold, and switch back only
    // when clearly returned — so a cat sitting right on band.min/band.max doesn't flip
    // between rush and strafe every frame (that boundary chatter was a big twitch source).
    const BUF=22;
    let mode=f._steerMode||'hold';
    if(mode==='hold'){
      if(dist<band.min-BUF)mode='retreat';
      else if(dist>band.max+BUF)mode='rush';
    }else if(mode==='retreat'){
      if(dist>band.min+BUF)mode='hold';           // re-entered the band comfortably
    }else if(mode==='rush'){
      if(dist<band.max-BUF)mode='hold';
    }
    f._steerMode=mode;
    let mx,my;
    if(mode==='retreat'){           // too close → back off (kite / keep melee from overshooting)
      mx=-nx;my=-ny;
    }else if(mode==='rush'){        // too far → close in
      mx=nx;my=ny;
    }else{                          // in the band → orbit with a slight range-correction
      const dir=this.orbitSign(f,'_orbit',d);
      mx=-ny*dir;my=nx*dir;
      // nudge toward band centre (too far = inward, too close = outward)
      const mid=(band.min+band.max)*0.5, corr=clamp((dist-mid)/120,-0.5,0.5);
      mx+=nx*corr;my+=ny*corr;
    }
    const w=this.wanderVec(f,'_wander',d);
    mx+=w.x*0.2;my+=w.y*0.2;
    return {x:mx,y:my};
  }

  // STEERING INERTIA: the raw per-frame desired direction (mx,my) can swing wildly
  // frame-to-frame (orbit flip, wander, rush↔strafe transitions, separation). Applying
  // it straight to position makes the cat snap/vibrate. Instead keep a per-fighter
  // smoothed steering velocity and ease it toward the desired unit heading each frame,
  // then move by the SMOOTHED heading. This removes the twitch while staying responsive
  // (K≈8 → it re-aims in ~1/8s, fast enough to still kite/dodge). Returns the moved-by
  // unit vector (or null if effectively idle). Does NOT change top speed.
  // Owner 2026-11-27: tank body-block. For an enemy tgt pick the most-threatened
  // ally (lowest HP fraction, skip tanks because they interpose themselves) and
  // return a point ~28px from tgt on the segment toward that ally. Caller eases
  // toward it; combined with the tight band this plants the tank between enemy
  // and backline. Returns null if no interpose target makes sense (e.g. no non-
  // tank ally alive, or tgt is the only target and already engaged).
  tankInterposePoint(f, tgt) {
    if (!tgt || !tgt.alive) return null;
    let bestAlly = null, bestFrac = 1.01;
    for (const a of this.team) {
      if (!a || !a.alive || a === f) continue;
      const bt = a.cat?.buildType || window.Skills?.buildTypeForBreed?.(a.cat);
      if (bt === 'tank') continue;                 // other tanks peel for themselves
      const frac = a.maxhp ? a.hp / a.maxhp : 1;
      if (frac < bestFrac) { bestFrac = frac; bestAlly = a; }
    }
    if (!bestAlly) return null;
    // If the ally is far from the enemy, interposing would pull us off-contact
    // and break our own output. Only interpose when the enemy is already within
    // ~threat range of the ally.
    const ad = Math.hypot(bestAlly.x - tgt.x, bestAlly.y - tgt.y);
    if (ad > 340) return null;
    const dx = bestAlly.x - tgt.x, dy = bestAlly.y - tgt.y, d = ad || 1;
    // Interpose offset: 28px off the enemy toward the ally — inside tank's
    // kitRangeBand (pref 0.18 × skillReach, min floor 22).
    const off = 28;
    return { x: tgt.x + (dx / d) * off, y: tgt.y + (dy / d) * off };
  }
  smoothSteer(f,mx,my,K){
    const mag=Math.hypot(mx,my);
    const dx=mag>1e-4?mx/mag:0, dy=mag>1e-4?my/mag:0;   // desired unit heading
    // Owner 2026-11-27: 炸毛墙 (reflectT) is a directional stance — not just half
    // move speed (moveMul already ×0.5) but ALSO sluggish turning so a tank
    // commits to one face. Scale K down to 40% while the wall is up.
    let k = K || 8;
    if ((f.reflectT || 0) > 0) k *= 0.4;
    const a=Math.min(1,(this._lastDt||0.016)*k);
    f._svx=(f._svx||0)+(dx-(f._svx||0))*a;
    f._svy=(f._svy||0)+(dy-(f._svy||0))*a;
    const sm=Math.hypot(f._svx,f._svy);
    if(sm<0.04)return null;
    return {x:f._svx/sm,y:f._svy/sm,raw:mag};
  }

  // A held reflect wall is a directional defensive stance, not a kiting buff.
  // Move *toward* an approaching shot to keep the front hemisphere covered.
  // Without an incoming shot, guard toward the selected enemy. The movement
  // heading is also the actual wall heading; no free 360-degree rotation.
  reflectGuardDirection(f, target, owner) {
    if (!(f.reflectT > 0)) return null;
    let best=null, bestTime=Infinity;
    for(const p of this.projectiles) {
      if(p.owner!==owner || p.burst)continue;
      const vx=p.vx||0,vy=p.vy||0,v2=vx*vx+vy*vy;
      if(v2<1)continue;
      const rx=f.x-p.x,ry=f.y-p.y;
      const t=(rx*vx+ry*vy)/v2;
      if(t<0||t>0.8)continue;
      if(Math.hypot(rx-vx*t,ry-vy*t)>Math.max(48,(f.r||18)+22))continue;
      if(t<bestTime){best=p;bestTime=t;}
    }
    const source=best||target;
    if(!source)return null;
    const dx=source.x-f.x,dy=source.y-f.y,mag=Math.hypot(dx,dy);
    if(mag<2)return null;
    return {x:dx/mag,y:dy/mag};
  }

  // Movement and action selection share the same engagement distance, so an
  // autopilot won't stand outside the range of its own basic attack.
  autoDrive(dt) {
    if(!this.me()?.alive)return;
    if(this.t-(this._autoLastSwitch||-20)>5){
      const f=this.me();
      const replacement=this.team
        .map((cat,i)=>({cat,i}))
        .filter(({cat,i})=>i!==this.active&&cat.alive&&cat.hp/cat.maxhp>.52)
        .sort((a,b)=>b.cat.hp/b.cat.maxhp-a.cat.hp/a.cat.maxhp)[0];
      if(replacement&&f.hp/f.maxhp<.24){
        this.switchTo(replacement.i);
        this._autoLastSwitch=this.t;
        this.markAutoAction(this.me(),'低血量换猫');
      }
    }
    const f=this.me();
    let tgt=this.commandedTarget(f.x,f.y);
    if (tgt && !this.commandTarget) { const ex=this.focusException(f,tgt); if(ex) tgt=ex; }   // soft focus-fire (assassin pick-off)
    if(!tgt)return;
    const dx=tgt.x-f.x,dy=tgt.y-f.y,dist=Math.hypot(dx,dy)||1;
    const aim=Math.atan2(dy,dx);this.aim=aim;f._aim=aim;
    let threat=this.incomingThreat(f);
    // Don't juke away from EVERY shot — a per-threat roll (sticky for the threat's
    // life) so the squad eats some hits instead of ping-ponging untouchably.
    if(threat){
      if(this._sidestepUntil==null||this.t>this._sidestepUntil){
        this._sidestep=this.rng()<this.autoDodgeChance(f); this._sidestepUntil=this.t+0.35;
      }
      // A MULTI-PELLET VOLLEY (≥2 converging) ALWAYS triggers a sidestep — one failed coin-flip must
      // not let a cat stand and eat 3 darts at once (owner: 桃桃 "硬生生吃了三发"). Single shots keep
      // the probabilistic "eat some hits so fights have stakes" behaviour.
      if((threat.volley||1)>=2)this._sidestep=true;
      if(!this._sidestep)threat=null;
    }
    let mx=0,my=0,evasive=false;
    // TOP PRIORITY: get out of a telegraphed must-dodge smash disc (auto-mode must
    // respect the same forcing function the player does) — flee straight out of it.
    const smash=this.incomingSmash(f);
    if(smash){
      const ddx=f.x-smash.x,ddy=f.y-smash.y,dd=Math.hypot(ddx,ddy)||1;
      mx=ddx/dd;my=ddy/dd;evasive=true;         // snap: evasion must stay crisp
    }else if(f.reflectT>0 && this.reflectGuardDirection(f,tgt,'wild')){
      const guard=this.reflectGuardDirection(f,tgt,'wild');
      mx=guard.x;my=guard.y;  // face incoming shot; half-speed stance
    }else if(threat){
      // SIDESTEP a shot — but a FRONTLINER must keep CLOSING while it jukes, else a
      // melee cat facing continuous fire (an SSR's barrage fires nearly every frame)
      // gets permanently pinned in pure perpendicular dodging and never reaches contact
      // ("突不到敌人" — band says rush 100% of the time but this branch overrode it). So
      // blend the perpendicular dodge with a forward (toward-target) component whose weight
      // comes from the kit band: a melee/dash build that is OUTSIDE its band still advances
      // ~70% toward the enemy while shaving sideways; a ranged kiter dodges mostly sideways.
      const p=threat.p,sp=Math.hypot(p.vx,p.vy)||1;
      const side=f.i%2?-1:1;
      const perpX=-p.vy/sp*side, perpY=p.vx/sp*side;
      const band=this.kitRangeBand(f);
      const frontliner=band.role==='melee'||band.role==='tank'||band.role==='assassin'||band.role==='bruiser';
      // how far outside the band we are (0 = in band, 1 = far past max) → how hard to keep closing
      const over=clamp((dist-band.max)/160,0,1);
      const closeW=frontliner?0.85*over:0.25*over;   // frontliners commit to the gap-close; kiters barely
      const tnx=dx/dist, tny=dy/dist;                // unit vector toward the target
      mx=perpX*(1-closeW*0.6)+tnx*closeW;
      my=perpY*(1-closeW*0.6)+tny*closeW;
      evasive=true;
    }else{
      // KIT-BASED engagement: a melee/dash cat RUSHES in, a ranged/beam cat KITES at
      // its band, a support cat HANGS BACK. The band comes from the equipped skills
      // (+ an HP-gated retreat). Within the band we STRAFE on a randomized orbit that
      // periodically flips, plus a persistent wander, so the path never reads as a
      // fixed circle. (A focus-fire command just picks which enemy; the band is kept.)
      const band=this.kitRangeBand(f);
      const nx=dx/dist,ny=dy/dist;
      const steer=this.bandSteer(f,nx,ny,dist,band,dt);
      mx=steer.x;my=steer.y;
      // separation so the active cat doesn't stack on an ally (sq-dist early-out)
      for(const o of this.team){
        if(o===f||!o.alive)continue;
        const sx=f.x-o.x,sy=f.y-o.y,sd2=sx*sx+sy*sy;
        if(sd2<3600&&sd2>1){const sd=Math.sqrt(sd2);mx+=sx/sd*0.45;my+=sy/sd*0.45;}
      }
    }
    // Ease the desired heading through the per-fighter smoothed velocity so the cat
    // doesn't snap when the desired direction jumps. Evasion (smash/threat) re-aims
    // much faster (K≈22, near-instant) so dodging stays crisp; cruising uses K≈8.
    const dir=this.smoothSteer(f,mx,my,evasive?22:8);
    if (dir) { f._moveFacing = Math.atan2(dir.y,dir.x); if(f.reflectT>0)f._wallDesiredAngle=Math.atan2(tgt.y-f.y,tgt.x-f.x); }
    if(dir && !(f.dashT>0&&f.pounce) && !(f._leapT>0) && f.rootT<=0 && !(f._beamRoot>0) && !(f._castRoot>0)){
      const spd=(f.dashT>0?f.speed*3:f.speed)*this.moveMul(f);
      f.x=clamp(f.x+dir.x*spd*dt,BATTLE_MARGIN.side,this.W-BATTLE_MARGIN.side);
      f.y=clamp(f.y+dir.y*spd*dt,this.topMargin,this.H-this.bottomMargin);
      // facing follows the smoothed heading, and only flips on a meaningful horizontal
      // component so micro dx doesn't strobe the sprite left/right every frame.
      if(dir.x<-0.25)f.face=-1;else if(dir.x>0.25)f.face=1;
      f.moving=true;
    }else f.moving=false;
    const near=threat?.p||null;
    // HUMAN-LIKE CADENCE: a person doesn't re-decide and fire skills every frame.
    // Gate skill decisions to a ~0.28s reaction interval (jittered), so auto-battle
    // reads like a competent player, not a frame-perfect robot. Dodging a genuine
    // incoming threat is allowed to react faster (people flinch at danger).
    this._autoDecCd = (this._autoDecCd || 0) - dt;
    if (this._autoDecCd <= 0 || (threat && this._autoDecCd < 0.12)) {
      this._autoDecCd = 0.24 + this.rng() * 0.18;     // 0.24–0.42s between decisions
      this.evalGambits(f,tgt,Math.hypot(tgt.x-f.x,tgt.y-f.y),near,threat?.d??Infinity);
    }
  }

  // Context-sensitive default planner: defence, sustain, burst, elemental
  // skills, pounce and basic attacks. Never spend heals at full HP or melee
  // skills outside their hit radius.
  smartAutoAction(f,tgt,dist,threat) {
    if(!tgt||!f.alive)return;
    // WARD-AWARE TARGETING: if the chosen enemy is warded (barrier/reflect/protect) and a
    // live un-warded enemy exists, switch to it (sticky, so wards flickering don't cause
    // ping-pong). Re-derive distance/aim for the possibly-new target.
    const picked=this.commandTarget ? tgt : this.unwardedTarget(f,tgt);
    if(picked&&picked!==tgt){ tgt=picked; dist=Math.hypot(tgt.x-f.x,tgt.y-f.y)||1; }
    const tgtWarded=this.enemyWarded(tgt,f);
    const tgtReflect=this.reflectCovers(tgt,f.x,f.y) ||
      !!this.wallBlockingLine(f.x,f.y,tgt.x,tgt.y,'me');
    // Auto fire LEADS the target (true intercept), so basics/projectile skills hit a
    // moving enemy instead of trailing it. Facing uses the same lead so the cat looks
    // where it shoots. Melee/close casts resolve to ~current pos (tiny lead time).
    const aim=this.autoAim(f,tgt,f.projSpeed);
    f._aim=aim;
    // Intercept LEAD is correct for a travelling projectile, but WRONG for a hitscan /
    // instant-direction skill (beam line, melee arc, dash/leap/pounce lunge): those resolve
    // at the target's CURRENT position, so leading makes a 水枪 beam point where the enemy
    // WILL be and miss a strafing target. Pick the aim per skill kind.
    const directAim=Math.atan2(tgt.y-f.y,tgt.x-f.x);
    const instant=k=>k==='beam'||k==='melee'||k==='dash'||k==='leap'||k==='pounce'||k==='chain';
    const aimFor=sk=>(sk&&instant(sk.kind))?directAim:aim;
    // Auto-battle dodges like a competent human, NOT a frame-perfect robot: it only
    // reacts to ~55% of threats (less when it's cruising unhurt), so the player still
    // takes hits and the fight has stakes. (Playtest: auto evasion was too strong.)
    // FRONTLINER DODGE GATE (R1 2026-11-25, owner: "近战猫侧闪 projectile 还很远"):
    // tank/fighter/assassin rushing a kiter MUST NOT burn their 1.2s evasion on a shot
    // whose ETA is still >0.30s — that's half a second of free uptime for the kiter and
    // throws away the chase the frontliner just paid chaseMul for. Only let frontliner
    // dodge on IMMINENT danger (eta<0.30s) or a multi-pellet volley. Backliners keep the
    // per-threat coin-flip. Healthy frontliner healthy → trust armor/shield; hurt →
    // revert to normal dodge logic (it needs the i-frames to survive).
    const fb=f.cat?.buildType||window.Skills?.buildTypeForBreed?.(f.cat);
    const isFront=fb==='tank'||fb==='fighter'||fb==='assassin';
    const healthyFront=isFront&&f.maxhp&&f.hp/f.maxhp>=0.45;
    const threatImminent=threat&&(threat.eta<0.30||(threat.volley||1)>=2);
    const canFrontDodge=!healthyFront||threatImminent;
    if(threat && canFrontDodge && !(f.reflectT>0 && threat.p && this.reflectCovers(f,threat.p.x,threat.p.y)) &&
       f.dodgeCd<=0&&this.rng()<this.autoDodgeChance(f)){
      if(this.dodge(f)!==false){this.markAutoAction(f,'闪避危险弹幕');return;}
    }
    const hp=f.hp/f.maxhp;
    const heal=this.supportSlot(f,'heal');
    if(hp<.62&&heal){
      if(this.castSlot(f,heal,aim)!==false){this.markAutoAction(f,'恢复斗志');return;}
    }
    const shield=this.supportSlot(f,'shield');
    // FRONTLINER shield uptime: a tank/fighter re-raises its barrier the instant it's off-cooldown
    // and down (supportSlot already requires shieldT<.25), WITHOUT waiting for hp<70% — a wall that
    // only shields when already hurt isn't a wall. Backliners keep the hp/proximity gate.
    const frontline=(f.cat?.buildType||window.Skills?.buildTypeForBreed?.(f.cat))==='tank'
      ||(f.cat?.buildType||window.Skills?.buildTypeForBreed?.(f.cat))==='fighter';
    if(shield&&(frontline||hp<.70||dist<145)){
      if(this.castSlot(f,shield,aim)!==false){this.markAutoAction(f,'展开护盾');return;}
    }
    if(f===this.me()&&this.canUltimate()&&this.ultWillConnect(f)){
      if(this.ultimate()!==false){this.markAutoAction(f,'释放必杀技');return;}
    }
    const rangedKind=k=>k==='projectile'||k==='beam';   // reflectable shots
    const offensive=(sk,slot)=>{
      if(!sk)return slot==='q'&&dist<310&&!tgtReflect;    // default poke is a projectile → not into a reflect wall
      if(sk.kind==='heal'||sk.kind==='buff')return false;
      // HARD RULE: never fire a reflectable shot (projectile/beam) at a reflect wall —
      // it bounces straight back as self-damage. Melee/aoe/dash still allowed (not reflected).
      if(tgtReflect&&rangedKind(sk.kind))return false;
      // Physical claw sweep. meleeStrike actually CONNECTS at ~76 (RANGE 64 + r*0.65), not the
      // 50 anchor meleeReach() returns. Owner 2026-11-26: fire gate must match hit geometry so
      // a melee cat auto-fires Q the moment it's in swing range, not after it crowds to anchor.
      if(sk.kind==='melee')return dist<=64+((tgt&&tgt.r)||18)*0.65+4;
      if(sk.kind==='dash')return dist>55&&dist<185;         // fire while the 175px dash can still reach
      if(sk.kind==='leap')return dist>70&&dist<240;         // 泰山压顶 reach band
      if(sk.kind==='pounce')return dist>60&&dist<300;       // 飞扑 gap-closer band
      if(sk.id==='prismBeam')return dist<525;                // actual piercing ray reach
      // Owner 2026-11-26 bug: "shadowTendrils fires at dist=279 but reach=240". The catch-all
      // dist<460 ignored sk.reach entirely. The kitRangeBand positioning uses skillEngageReach
      // per-kind (L1094-1115); mirror those bounds here so the fire-gate and the band agree.
      // +12 is the frame-slip margin matching prismBeam's ±5 pattern.
      if(sk.kind==='beam')      return dist<=(sk.reach||300)+12;   // tendrils 240, waterJet 300
      if(sk.kind==='chain')     return dist<=240;                  // boltArc ~200
      // AOE lob (lobCount: arcanePulse 3-wave 暗星轰击) is a mid-range STANDOFF verb — owner
      // 2026-11-29 combat log: "暗影轰击还是在乱扔" at dist=99/129 (point-blank) because the
      // gate only enforced max reach. Add a minimum ≈ reach*0.4 so lobs only fire when the
      // cat has actually stepped back into the lob's intended arc. Non-lob aoe (magneticField
      // 180, sunbloom, voidMaw) keep the old "fire whenever in reach" behavior.
      if(sk.kind==='aoe') {
        const _max = (sk.reach||240)+12;
        if (sk.lobCount && sk.lobCount > 0) {
          const _lobMin = Math.max(120, Math.round((sk.reach||240) * 0.4));
          return dist >= _lobMin && dist <= _max;
        }
        return dist<=_max;   // magneticField 180, arcanePulse 340 (non-lob)
      }
      if(sk.kind==='projectile')return dist<=Math.max(this.basicAttackRange(f,tgt),sk.reach||0)+12;
      return dist<460;                                              // unknown kinds: unchanged
    };
    // Adversary P0 w61dao149 fix 4 (auto-fix, unreviewed, not pushed): auto-planner
    // starved heavy E verbs because Q check always ran first and its CD is shorter.
    // Shunt E ahead of Q when E is a heavy kind (leap/pounce/dash/aoe/beam) or
    // when eSkill.power >= qSkill.power*1.15. Same offensive() range gate.
    const _eKind = f.eSkill && f.eSkill.kind;
    const _eHeavy = _eKind && ['leap','pounce','dash','aoe','beam'].includes(_eKind);
    const _ePowerful = (f.eSkill?.power || 0) >= (f.qSkill?.power || 0) * 1.15;
    const _ePriority = (_eHeavy || _ePowerful) && f.cd.e <= 0 && offensive(f.eSkill, 'e');
    if (_ePriority) {
      if(this.skillE(f,aimFor(f.eSkill))!==false){this.markAutoAction(f,'技能：'+(f.eSkill?.name||'疾扑'));return;}
    }
    if(f.cd.q<=0&&offensive(f.qSkill,'q')){
      if(this.skillQ(f,aimFor(f.qSkill))!==false){this.markAutoAction(f,'技能：'+(f.qSkill?.name||'毛球散射'));return;}
    }
    if(f.cd.e<=0&&offensive(f.eSkill,'e')){
      if(this.skillE(f,aimFor(f.eSkill))!==false){this.markAutoAction(f,'技能：'+(f.eSkill?.name||'疾扑'));return;}
    }
    const buff=this.supportSlot(f,'buff');
    if(buff&&dist<290){
      if(this.castSlot(f,buff,aim)!==false){this.markAutoAction(f,'强化自身');return;}
    }
    // Basic runs on its OWN cooldown from updateAllyAI every frame.
    // Never gate it behind successful Q/E/heal/ultimate decision returns.
  }

  // All auto-controlled cats use the same adaptive, kit-aware planner.
  // Legacy saved gambit arrays remain in save data but do not affect behavior.
  evalGambits(f,tgt,dist,nearProj,nd) {
    if (!tgt || !f?.alive) return;
    this.smartAutoAction(f,tgt,dist,this.incomingThreat(f));
  }

  // Lock by enemy ID, not a stale tap coordinate: a moving pack must not
  // silently move the entire squad's focus to a different cat.
  commandFocusAt(x, y) {
    if (!this.autoMode) return false;
    const target = this.nearestEnemy(x, y);
    if (!target) return false;
    const radius = Math.max(this.game.isTouch ? 51 : 36,
      (target.r || 18) + (this.game.isTouch ? 27 : 20));
    if (Math.hypot(target.x - x, target.y - y) > radius) return false;
    this.commandTarget = { id: target.i };
    this._lockIdx = target.i;
    this.vfx.ring(target.x, target.y,
      { r0: 12, vr: 180, life: .4, color: '#ff5a7a', width: 3 });
    return true;
  }
  // ---- SQUAD COORDINATION (S1: soft focus-fire) --------------------------------------------------
  // A 3-cat auto squad used to fight as 3 independent bots, each picking its own nearest enemy — so
  // damage sprayed across the whole pack and nothing died (owner log: 3 cats hit 3 different enemies,
  // first kill ~9s, pack uncleared in 25s). This computes ONE shared TEAM FOCUS per frame that the
  // squad collapses onto, MOBA-style. SOFT focus (owner's choice): most cats converge on the focus,
  // but role exceptions still apply at the per-cat layer (assassin pick-off, support heal — see
  // commandedTarget). Cheap + deterministic: no Date.now/Math.random, O(enemies) once per frame.
  updateTeamBlackboard() {
    const tb = this._team || (this._team = { focus: null });
    // Manual focus-fire always wins — the player's tap is intent (handled in commandedTarget too).
    if (this.commandTarget) {
      const t = this.liveEnemies().find(e => e.i === this.commandTarget.id);
      tb.focus = t || null;
      if (t) return;
      this.commandTarget = null;
    }
    tb.focus = this.pickTeamFocus(tb.focus);
  }
  // Choose the ONE enemy the squad collapses onto, by a small utility score. Sticky with hysteresis so
  // the focus doesn't ping-pong (which would re-spray damage). Passed the previous focus to bias toward
  // keeping it. Falls back to nearest-to-centroid if nothing scores (e.g. everyone warded).
  pickTeamFocus(prev) {
    const live = this.liveEnemies();
    if (!live.length) return null;
    // squad centroid (reachability bias): the focus should be one the team can actually converge on.
    let cx = 0, cy = 0, n = 0;
    for (const f of this.team) { if (f && f.alive) { cx += f.x; cy += f.y; n++; } }
    if (n) { cx /= n; cy /= n; } else { cx = this.W / 2; cy = this.H / 2; }
    const diag = Math.hypot(this.W, this.H) || 1;
    const score = e => {
      const hurt = 1 - (e.hp / (e.maxhp || 1));                 // finish the wounded (secure the kill)
      const squish = e.maxhp ? 1 - Math.min(1, e.maxhp / 900) : 0.5;   // softer targets first
      const near = 1 - Math.min(1, Math.hypot(e.x - cx, e.y - cy) / diag);  // reachable, not the far kiter
      const warded = this.enemyWarded(e, null) ? 0 : 1;          // don't feed a ward/reflect
      return hurt * 0.40 + squish * 0.20 + near * 0.20 + warded * 0.20;
    };
    let best = null, bestS = -1e9;
    for (const e of live) { const s = score(e); if (s > bestS) { bestS = s; best = e; } }
    // HYSTERESIS: keep the previous focus unless a candidate is CLEARLY better (>12% score), so the
    // squad commits to a kill instead of flip-flopping as positions jitter.
    if (prev && prev.alive) {
      const ps = score(prev);
      if (bestS <= ps * 1.12) return prev;
    }
    return best || this.nearestEnemy(cx, cy);
  }
  commandedTarget(fromX, fromY) {
    if (this.commandTarget) {
      const target = this.liveEnemies().find(e => e.i === this.commandTarget.id);
      if (target) return target;
      this.commandTarget = null; // target defeated: resume nearest-enemy AI
    }
    // SOFT FOCUS-FIRE: default to the shared team focus so the squad concentrates damage, instead of
    // each cat independently chasing its own nearest (the damage-spray bug). Returns nearest only when
    // there's no focus yet. Role exceptions (assassin pick-off, support peel) are applied by the caller
    // via focusException() so this stays the single focus source.
    const focus = this._team && this._team.focus;
    if (focus && focus.alive) return focus;
    return this.nearestEnemy(fromX, fromY);
  }
  // Per-cat SOFT deviation from the shared focus (role identity). Returns an enemy to target INSTEAD of
  // the focus, or null to stay on focus. Keeps "soft" focus-fire: the team mostly collapses one target,
  // but an assassin peels to a reachable low-HP backliner (pick-off), matching the owner's "保留一些
  // 分配 / 软集火" choice. Everyone still avoids feeding a reflect wall (unwardedTarget downstream).
  focusException(f, focus) {
    const build = f.cat?.buildType || window.Skills?.buildTypeForBreed?.(f.cat);
    if (build !== 'assassin' || !focus) return null;
    // assassin: if a DIFFERENT enemy is low-HP (≤35%) and clearly closer, dive it for the pick-off.
    let best = null, bestD = 1e9;
    for (const e of this.liveEnemies()) {
      if (e === focus || !e.alive) continue;
      if ((e.hp / (e.maxhp || 1)) > 0.35) continue;
      const d = Math.hypot(e.x - f.x, e.y - f.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    // only deviate if the pick-off is meaningfully closer than the focus (don't cross the whole arena)
    if (best && bestD < Math.hypot(focus.x - f.x, focus.y - f.y) * 0.8) return best;
    return null;
  }
  // An enemy is "warded" while it has a damage-reducing barrier, a reflect wall, or a
  // full protect up — attacking it is wasteful (and firing a projectile into a reflect
  // wall bounces back as SELF-damage). Auto-battle uses this to retarget / hold fire.
  // Front-facing reflection is dangerous only to attackers in front of the wall.
  reflectCovers(target, fromX, fromY) {
    if (!target || !(target.reflectT > 0) || target._flatWall) return false;
    const angle=target._reflectFacing ?? target._moveFacing ?? (target.face<0?Math.PI:0);
    return (fromX-target.x)*Math.cos(angle)+(fromY-target.y)*Math.sin(angle)>=0;
  }
  enemyWarded(e, attacker) {
    return !!e && ((e.shieldT > 0.25) || (e.protectT > 0) ||
      (e.reflectT > 0 && (!attacker || this.reflectCovers(e,attacker.x,attacker.y))));
  }
  // Prefer a live UN-warded enemy when the current pick is warded and another is free.
  // Sticky: once we retarget, keep the new one for ≥0.3s so flickering wards don't cause
  // target ping-pong (which would spread damage and look indecisive).
  unwardedTarget(f, cur) {
    if (!this.enemyWarded(cur,f)) return cur;
    if (f._wardSwitchUntil && this.t < f._wardSwitchUntil && f._wardSwitchTgt &&
        f._wardSwitchTgt.alive && !this.enemyWarded(f._wardSwitchTgt,f)) return f._wardSwitchTgt;
    let best = null, bd = 1e9;
    for (const e of this.liveEnemies()) {
      if (this.enemyWarded(e,f)) continue;
      const d = Math.hypot(e.x - f.x, e.y - f.y);
      if (d < bd) { bd = d; best = e; }
    }
    if (best) { f._wardSwitchTgt = best; f._wardSwitchUntil = this.t + 0.3; return best; }
    return cur;   // everyone is warded → caller repositions instead of feeding the ward
  }

  // Ally AI: a non-active team cat fights on its own — flanks near the player,
  // dodges incoming fire, and focus-fires the commander's target when one is set.
  updateAllyAI(dt, f) {
    let tgt = this.commandedTarget(f.x, f.y);
    // SOFT focus-fire role exception: an assassin may peel off the shared focus to a reachable
    // low-HP pick-off (manual commandTarget still overrides — skip the exception then).
    if (tgt && !this.commandTarget) { const ex = this.focusException(f, tgt); if (ex) tgt = ex; }
    if (!tgt) return;
    const dx = tgt.x - f.x, dy = tgt.y - f.y, dist = Math.hypot(dx, dy) || 1;
    if(f.reflectT>0)f._wallDesiredAngle=Math.atan2(dy,dx);
    // flee nearest enemy projectile
    let near = null, nd = 1e9;
    for (const p of this.projectiles) { if (p.owner !== 'wild') continue; const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < nd) { nd = d; near = p; } }
    let mx = 0, my = 0, evasive = false;
    // allies also only juke SOME incoming shots (per-ally sticky roll), not all.
    if (near && (f._allyStepUntil == null || this.t > f._allyStepUntil)) { f._allyStep = this.rng() < this.autoDodgeChance(f); f._allyStepUntil = this.t + 0.35; }
    const allySmash = this.incomingSmash(f);
    if (allySmash) { const ax = f.x - allySmash.x, ay = f.y - allySmash.y, ad = Math.hypot(ax, ay) || 1; mx = ax / ad; my = ay / ad; evasive = true; }  // flee the smash disc first
    else if(f.reflectT>0 && this.reflectGuardDirection(f,tgt,'wild')) {
      const guard=this.reflectGuardDirection(f,tgt,'wild');mx=guard.x;my=guard.y;
    }
    else if (near && nd < 100 && f._allyStep) { const pv = Math.hypot(near.vx, near.vy) || 1; mx = -near.vy / pv; my = near.vx / pv; evasive = true; }
    else if((f.cat.buildType||Skills.buildTypeForBreed(f.cat))==='dps' &&
        this.wallFlankVector(f,tgt,'me')){
      const flank=this.wallFlankVector(f,tgt,'me');
      mx=flank.x;my=flank.y;
    }
    else if ((f.cat.buildType||Skills.buildTypeForBreed(f.cat))==='tank' &&
             !([f.qSkill, f.eSkill].filter(Boolean).some(sk => sk.kind==='beam' || sk.kind==='projectile' || sk.kind==='chain'))) {
      // Owner 2026-11-27: tank body-block — plant between the enemy and the ally
      // it's aiming at, so its hitbox eats shots and its radius forces the enemy
      // to walk around (封死技能/攻击路径). Gated to melee-shaped tanks only;
      // a tank with ranged skills (e.g. the beam kit in combat-matrix:276) needs
      // standoff for its own output and falls through to the generic band branch.
      const block = this.tankInterposePoint(f, tgt);
      if (block) {
        const bx = block.x - f.x, by = block.y - f.y, bd = Math.hypot(bx, by) || 1;
        mx = bx / bd; my = by / bd;
      } else {
        const band = this.kitRangeBand(f);
        const nx = dx / dist, ny = dy / dist;
        const steer = this.bandSteer(f, nx, ny, dist, band, dt);
        mx = steer.x; my = steer.y;
      }
      for (const o of this.team) { if (o === f || !o.alive) continue; const sx = f.x - o.x, sy = f.y - o.y, sd2 = sx * sx + sy * sy; if (sd2 < 3600 && sd2 > 1) { const sd = Math.sqrt(sd2); mx += sx / sd * 0.6; my += sy / sd * 0.6; } }
    }
    else {
      // same KIT-BASED band as the active cat: brawler allies rush, ranged allies
      // kite, support allies hang back — each on its own flipping orbit + wander.
      const band = this.kitRangeBand(f);
      const nx = dx / dist, ny = dy / dist;
      const steer = this.bandSteer(f, nx, ny, dist, band, dt);
      mx = steer.x; my = steer.y;
      // separation from the active cat & other allies (sq-dist early-out)
      for (const o of this.team) { if (o === f || !o.alive) continue; const sx = f.x - o.x, sy = f.y - o.y, sd2 = sx * sx + sy * sy; if (sd2 < 3600 && sd2 > 1) { const sd = Math.sqrt(sd2); mx += sx / sd * 0.6; my += sy / sd * 0.6; } }
    }
    // Same steering inertia as the active cat: ease the desired heading through the
    // fighter's smoothed velocity so allies glide instead of twitching. Note the old
    // code moved by the RAW (unnormalized) mx/my — magnitude varied wildly frame to
    // frame; smoothSteer normalizes to a unit heading, so speed is now steady too.
    const dir = this.smoothSteer(f, mx, my, evasive ? 22 : 8);
    if (dir) { f._moveFacing = Math.atan2(dir.y,dir.x); if(f.reflectT>0)f._wallDesiredAngle=Math.atan2(tgt.y-f.y,tgt.x-f.x); }
    // Freeze a cat's REAL position while it's performing the duo-combo run: its SPRITE is drawn along a
    // visual lunge (out-and-back to fromX), so if the AI kept moving the real body underneath, the sprite
    // would SNAP from the visual spot to the drifted real position when duoRun ends (owner: "放了合体技之
    // 后就会出现很多瞬移" — a 90px jump measured). Holding the real body still = the sprite lands where it
    // was drawn, no teleport.
    const inDuoRun = this.duoRun && this.duoRun.runners.some(r=>r.uid===f.cat?.uid);
    if (dir && !inDuoRun && f.dashT <= 0 && f.rootT <= 0 &&
        !(f._beamRoot>0) && !(f._castRoot>0)) {
      const spd = f.speed * this.moveMul(f) * this.chaseMul(f,dt);   // equal auto-speed + frontliner pursuit chase
      f.x = clamp(f.x + dir.x * spd * dt, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
      f.y = clamp(f.y + dir.y * spd * dt, this.topMargin, this.H - this.bottomMargin);
      if (dir.x < -0.25) f.face = -1; else if (dir.x > 0.25) f.face = 1;
      f.moving = true;
    } else if (f.dashT <= 0 && f.rootT <= 0) f.moving = false;
    if(near && !(f.reflectT>0 && this.reflectCovers(f,near.x,near.y)) &&
       f.dodgeCd<=0 && this.rng()<this.autoDodgeChance(f)){
      // Same frontliner gate as smartAutoAction: a healthy tank/fighter/assassin only
      // burns evasion on imminent (eta<0.30s) or volley threats, otherwise they waste
      // their dodge on far shots they could just eat with their HP pool.
      const _t=this.incomingThreat(f);
      if(_t){
        const _fb=f.cat?.buildType||window.Skills?.buildTypeForBreed?.(f.cat);
        const _isFront=_fb==='tank'||_fb==='fighter'||_fb==='assassin';
        const _healthy=_isFront&&f.maxhp&&f.hp/f.maxhp>=0.45;
        const _imminent=_t.eta<0.30||(_t.volley||1)>=2;
        if(!_healthy||_imminent) this.dodge(f);
      }
    }
    // Shared decision loop for active and allied cats. Only the current active cat
    // owns the manual aim/UI; its autonomous movement/combat does not differ.
    if(f===this.me()) this.aim=f._aim=Math.atan2(tgt.y-f.y,tgt.x-f.x);
    // Fire independent of the skill decision cadence, for active-auto and ALL
    // allied cats alike. Range is evaluated AFTER movement this frame.
    this.autoBasicAttack(f,tgt);
    this.evalGambits(f, tgt, Math.hypot(tgt.x-f.x,tgt.y-f.y), near, nd);
  }

  // ---------------- input (polled from game.keys / game.mouse) ----------------
  readInput(dt) {
    // During the ultimate cinematic the player is locked out (it's a scripted beat).
    if (this.ultCinematic) { this._prevKeys = Object.assign({}, this.game.keys || {}); return; }
    const K = this.game.keys || {};
    const m = this.game.mouse || { x: this.W / 2, y: this.H / 2 };
    const f = this.me();

    // 'p' toggles auto/commander mode (edge-triggered)
    if (K['p'] && !this._prevKeys['p']) this.toggleAuto();

    if (this.autoMode) {
      // Commander mode: the AI moves, but the PLAYER can still manually fire aimed
      // skills. autoDrive runs first (and sets this.aim at the AI's target); when the
      // human presses a skill we override aim toward THEIR cursor/locked target so a
      // directional/AOE/heal cast goes where they intend, not where the AI was facing.
      // The selected cat uses the same autonomy, range bands and speed as teammates.
      this.updateAllyAI(dt, this.me());
      const pressedC = k => K[k] && !this._prevKeys[k];
      const me = this.me();
      const playerAim = () => {
        if (!me) return this.aim;
        if (!this.game.isTouch && m) return Math.atan2(m.y - me.y, m.x - me.x);
        const t = this.lockedEnemy() || this.nearestEnemy(me.x, me.y);
        return t ? Math.atan2(t.y - me.y, t.x - me.x) : this.aim;
      };
      if (pressedC('r')) this.ultimate();
      if (pressedC('f')) this.castDuo();
      if (pressedC('x')) this.useInBattleMedkit();
      if (pressedC('1')) this.switchTo(0);
      if (pressedC('2')) this.switchTo(1);
      if (pressedC('3')) this.switchTo(2);
      if (pressedC('q')) { const a = playerAim(); this.aim = a; if (me) me._aim = a; this.skillQ(me, a); }
      if (pressedC('e')) { const a = playerAim(); this.aim = a; if (me) me._aim = a; this.skillE(me, a); }
      if (pressedC(' ')) this.dodge();                             // manual dodge in auto too
      // Focus is set on pointer-down by game.js, once per click/tap.
      // Holding or dragging must not silently retarget the squad.
      this._prevKeys = Object.assign({}, K);
      return;
    }

    // aim: toward mouse on desktop; on touch, auto-aim the locked/nearest enemy.
    // The soft lock lets a phone player focus-fire one cat instead of the game
    // thrashing to whichever happens to be nearest as the pack orbits.
    const joy = this.game.joystick;
    if (this.game.isTouch) {
      let tgt = this.lockedEnemy();
      if (!tgt) { tgt = this.nearestEnemy(f.x, f.y); if (tgt) this._lockIdx = tgt.i; }  // auto-lock nearest
      if (tgt) this.aim = Math.atan2(tgt.y - f.y, tgt.x - f.x);
    } else {
      this.aim = Math.atan2(m.y - f.y, m.x - f.x);
    }

    if(f.reflectT>0)f._wallDesiredAngle=this.aim; // stationary cats turn too (slowly)

    // movement: WASD/arrows OR the virtual joystick
    let mx = 0, my = 0;
    if (K['w'] || K['arrowup']) my -= 1;
    if (K['s'] || K['arrowdown']) my += 1;
    if (K['a'] || K['arrowleft']) mx -= 1;
    if (K['d'] || K['arrowright']) mx += 1;
    if (joy && joy.active && (Math.abs(joy.dx) > 0.15 || Math.abs(joy.dy) > 0.15)) { mx += joy.dx; my += joy.dy; }
    if (f.rootT > 0 || (f._beamRoot > 0) || (f._castRoot > 0) ||
        (f.dashT > 0 && f.pounce)) { mx = 0; my = 0; }
    // Dash is moved in tick by its locked direction; manual movement must not
    // add a second displacement or stretch a contact attack into ranged travel.
    f._mvx = mx; f._mvy = my;                            // remember input so dodge can flee the right way
    if (mx || my) {
      const l = Math.hypot(mx, my);
      f._moveFacing = Math.atan2(my, mx);
      if(f.reflectT>0)f._wallDesiredAngle=this.aim;
      const spd = (f.dashT > 0 ? f.speed * 3 : f.speed) * this.moveMul(f);   // 冰冻/束缚/感电 减速
      f.x += (mx / l) * spd * dt;
      f.y += (my / l) * spd * dt;
      f.face = mx < 0 ? -1 : (mx > 0 ? 1 : f.face);
      f.moving = true;
      if (f === this.me()) this._coachMoved = true;      // first-fight coach: step 1 done
    } else { f.moving = false; }
    // Dashing without a held direction travels along the dodge's chosen flee heading
    // (_dashAim), NOT the aim reticle — so a standing dodge never lurches into the enemy.
    if (f.dashT > 0 && !mx && !my) { const a = f._dashAim != null ? f._dashAim : this.aim; f.x += Math.cos(a) * f.speed * 3 * dt; f.y += Math.sin(a) * f.speed * 3 * dt; }
    f.x = clamp(f.x, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
    f.y = clamp(f.y, this.topMargin, this.H - this.bottomMargin);

    // edge-triggered actions
    const pressed = k => K[k] && !this._prevKeys[k];
    // basic attack: left mouse held OR J
    if (m.down || K['j'] || (this.game.isTouch&&this.game.touchAutoFire)) this.fireBasic();
    if (pressed('q')) this.skillQ();
    if (pressed('e')) this.skillE();
    if (pressed('x')) this.useInBattleMedkit();
    if (pressed(' ')) this.dodge();
    if (pressed('r')) this.ultimate();
    if (pressed('f')) this.castDuo();
    if (pressed('tab')) this.cycleTarget();   // focus-fire: cycle the locked enemy
    if (pressed('1')) this.switchTo(0);
    if (pressed('2')) this.switchTo(1);
    if (pressed('3')) this.switchTo(2);

    this._prevKeys = Object.assign({}, K);
  }

  // mouse-only / on-screen button casts (aim auto toward nearest enemy)
  castMove(key) {
    const f = this.me();
    const e = this.lockedEnemy()||this.nearestEnemy(f.x, f.y);
    if (e) this.aim = Math.atan2(e.y - f.y, e.x - f.x);
    if(key==='duo')return this.castDuo();
    if (key === 'basic') this.fireBasic();
    else if (key === 'q') this.skillQ();
    else if (key === 'e') this.skillE();
    else if (key === 'ult') this.ultimate();
  }

  // Compact cast/hit flourishes for regular skills. Visual only: this does
  // NOT change damage, radius, cooldown, projectile speed or target selection.
  regularSkillAccent(f,element,angle=0,isBasic=false,hit=false){
    if(!f||this.skillStrokes.length>55)return;
    const e=['fire','water','grass','elec','dark','light'].includes(element)?element:'light';
    const time=hit?.29:isBasic?.23:.39;
    const reach=hit?0:isBasic?17:23;
    this.skillStrokes.push({
      kind:'regularAccent',element:e,hit:!!hit,isBasic:!!isBasic,
      x:f.x+Math.cos(angle)*reach,
      y:f.y+(hit?0:9)+Math.sin(angle)*reach*.55,
      angle,life:time,max:time
    });
  }

  // actions accept an optional fighter + aim so ALLIES can use them too.
  fireBasic(f, aim) {
    f = f || this.me(); if (f.cd.basic > 0) return;
    if (f._clawStagger > 0 || this.teamStaggered?.(f)) return;   // plan rev 10 (fight 3): staggered by a tanked claw, no attack; day14: the partner pauses too
    if (this._debug) this._dbgFiringCat = f;   // debug-log: who is actually firing this basic
    if (aim == null) aim = (f === this.me()) ? this.aim : f._aim || 0;
    if (f === this.me() && this._obs) this._obs.fires++;    // aggression signal
    if (f === this.me()) this._coachAttacked = (this._coachAttacked || 0) + 1;   // coach: step 2
    // CHOSEN BASIC SKILL: if the player slotted a low-power attack as their basic
    // (incl. 烈焰猫爪), fire THAT as the left-click attack instead of the toy toss.
    // It keeps a short, basic-like cadence (floored CD) and still marks itself isBasic
    // so the finisher-on-marked / weaker-on-unmarked basic economy is preserved.
    if (f.basicSkill) {
      const sk = f.basicSkill;
      f.cd.basic = Math.max(this.moves[0].cd, sk.cd * 0.6) * (f.bond.cdReduction || 1);
      const col = this.elemColor(sk.element || f.element);
      // A skill fired from the BASIC slot hits for notably LESS than the same skill in a
      // Q/E slot: it's a short-cooldown, spammable left-click, so per-hit power is scaled
      // down (BASIC_SKILL_DMG_MULT). The identical skill in Q/E still pays full power.
      const pow = (sk.power || 1) * BASIC_SKILL_DMG_MULT * this.basicTimeScalar() * this.identityMul(f);
      this.castOffensiveSkill(f, aim, { ...sk, isBasic: true }, pow, col, true);   // _nowind: no wind-up on a basic
      if (f === this.me() && (this.t - (this._lastPawSfx || -3) > .45)) {
        window.MorrowwishAudio?.effect?.('combat_swing'); this._lastPawSfx = this.t;
      }
      // Task #52 Phase A: basic→ult trickle was +2; dropped to +1 so Q/E land the big
      // ult chunks instead. Over a 15s fight that's ~17 ult from basic alone vs ~42
      // from Q (+14 each × 3 casts) — ult becomes a Q/E payoff, not a basic byproduct.
      this.gainUlt(1);
      return;
    }
    f.cd.basic = this.moves[0].cd * (f.bond.cdReduction || 1);
    const col = this.elemColor(f.element);
    const mx = f.x + Math.cos(aim) * 22, my = f.y + Math.sin(aim) * 22;
    // CAT-THEMED BASIC: the猫 lobs its own stuff — 小鱼干 (dried fish) and 毛线团
    // (yarn ball) alternating — instead of a generic claw shot. Still marks itself
    // (isBasic) so it's a FINISHER on status-marked targets and weaker on un-marked
    // ones, pushing Q/E priming. (Playtest P1: basic was a self-sufficient win cond.)
    f._basicTick = (f._basicTick || 0) + 1;
    const toy = 'yarn';
    this.spawnProj(mx, my, aim, f.projSpeed, f.dmg*this.basicTimeScalar()*this.identityMul(f), 'me', col, 7, toy, { element: f.element, isBasic: true, _traitCaster:f }, 0.5);
    this.vfx.muzzle(mx, my, aim, col);
    this.regularSkillAccent(f,f.element,aim,true);
    if(f===this.me()&&(this.t-(this._lastPawSfx||-3)>.45)){
      window.MorrowwishAudio?.effect?.('combat_swing');this._lastPawSfx=this.t;
    }
    // Task #52 Phase A: see the matching comment in the basicSkill branch above.
    this.gainUlt(1);
  }
  // Native skill semantics for heal/buff (formerly mis-cast as damage or dash).
  // Returns whether anything was actually used, for smart AI priorities.
  // Support skills can target a FRIEND, not just the caster. If the player is
  // aiming at an ally (or an ally needs it far more), the heal/buff lands on them.
  supportBeneficiary(f, sk, aim){
    // SELF-only heals (坦克's 舔伤口) ALWAYS lock the caster — never auto-route to a worse-off
    // ally. That's what distinguishes a tank's self-sustain from a support's team-patch
    // (grooming area-heal). Owner call 2026-11-25.
    if (sk && sk.kind === 'heal' && sk.healMode === 'self') return f;
    // Owner 2026-11-29: healMode 'lowest-ally' = team-only (support-exclusive).
    // Prefers the most-hurt NON-CASTER ally; falls back to caster only if solo.
    if (sk && sk.kind === 'heal' && sk.healMode === 'lowest-ally') {
      let best = null, worst = 2;
      for (const tf of this.team) {
        if (!tf.alive || tf === f) continue;
        const r = tf.hp / (tf.maxhp || 1);
        if (r < worst) { worst = r; best = tf; }
      }
      return best || f;   // solo → caster, so the skill isn't wasted
    }
    // explicit aim at an ally (manual intent) wins
    if (aim != null && f === this.me() && !this.game.isTouch) {
      const ax = f.x + Math.cos(aim), ay = f.y + Math.sin(aim);
      let best = null, bd = 60;
      for (const tf of this.team) { if (!tf.alive || tf === f) continue; const d = Math.hypot(tf.x - (this.game.mouse?.x ?? ax), tf.y - (this.game.mouse?.y ?? ay)); if (d < bd) { bd = d; best = tf; } }
      if (best) return best;
    }
    // heals auto-prioritise the most-hurt living teammate (incl. caster)
    if (sk.kind === 'heal') {
      let best = f, worst = f.hp / f.maxhp;
      for (const tf of this.team) { if (!tf.alive) continue; const r = tf.hp / tf.maxhp; if (r < worst) { worst = r; best = tf; } }
      return best;
    }
    return f;
  }
  // Positive outgoing buffs share one additive bucket; weakness is a penalty.
  outgoingBuffMult(f){ return (1 + (f.damageBoostT > 0 ? 0.25 : 0) + 0.12 * (f.kneadStacks || 0)) * (f.weakened ? 0.5 : 1); }
  // Owner 2026-11-26 formula refactor Commit 3b — identity layer merge. Prior
  // outgoingBuffMult (buff/debuff timers) + _dmgOutMult (per-cat trait flag) applied
  // at two different call sites, making the effective attacker multiplier hard to
  // read. identityMul(f) returns ONE product consumed at every cast entry; the
  // resolveHit traitMult site is gone (now covered here, no double-dip).
  // Owner 2026-11-29: tank was out-damaging dps (tank emberClaw hit for 189 raw,
  // one-shot killed 1321 HP wild). Apply role-based OUTPUT multiplier mirroring
  // the role-speed multiplier at makeFighter: tank/support deal less damage, dps
  // deals more, fighter stays neutral. Role identity on damage, not just HP+speed.
  roleOutMul(f){
    const r = f?.cat?.buildType || window.Skills?.buildTypeForBreed?.(f?.cat) || 'fighter';
    // Only tank/support take an output nerf — owner caught tanks one-shotting wilds.
    // dps/assassin stay neutral (don't inflate: would spike player burst). Fighter +
    // control stay neutral (control needs output for CC pressure).
    return r === 'tank' ? 0.70
         : r === 'support' ? 0.75
         : 1.0;
  }
  identityMul(f){ return this.outgoingBuffMult(f) * (f?._dmgOutMult || 1) * this.roleOutMul(f); }
  // Owner 2026-11-27 对称 defense: shared vit/lv flat+pct mitigation for BOTH
  // hurtMe (player-side incoming) AND hurtEnemy (enemy-side incoming). One source
  // of truth so both sides mirror. hardcore flat cap 8 / casual 15.
  applyAttributeDefense(dmg, target) {
    const t = target.cat || target;
    const vit = (t.stats && t.stats.vit) || target.vit || t.vit || 6;
    const lv = t.level || target.level || 1;
    const hardcore = this.difficultyMode === 'hardcore';
    const flat = Math.min(hardcore ? 8 : 15, 2 + vit * 0.15 + lv * 0.1);
    const pct = Math.min(0.35, 0.08 + vit * 0.006 + lv * 0.002);
    return Math.max(1, (Math.max(0, dmg - flat)) * (1 - pct));
  }
  // Owner 2026-11-27 refactor Phase 2.0: single-source cast-context snapshot.
  // Stamps sk._cast = {aim, caster, side, mouse, target, ray240, t} at the top of
  // castOffensiveSkill. All landing-point-resolving handlers read from this
  // instead of re-deriving from this.game.mouse / this.me() / lockedEnemy live.
  // Also writes legacy aliases sk._castMouse + sk._castTarget for one release so
  // downstream greps (scripts/check-cat-bond-skill-targets.mjs, debug log) keep
  // working while callers migrate.
  //
  // First-cast wins: if sk._cast already exists (windup resume: tickPendingCasts
  // re-enters castOffensiveSkill after the windup clock expires), skip re-snapshot
  // so the frozen context is preserved.
  snapshotCast(f, sk, aim) {
    if (!sk) return;
    // Owner 2026-11-29: ROOT CAUSE of "arcanePulse 乱扔" / "meteor lands at
    // (757,450) forever": sk is the SHARED skill-definition OBJECT. The prior
    // "first-cast wins" guard stamped sk._cast on the FIRST ever cast and NEVER
    // cleared it — every subsequent cast (any caster, any target, any battle)
    // reused that stale snapshot. 4 failed attempts to fix accuracy missed this
    // because they all operated DOWNSTREAM of the already-poisoned target data.
    //
    // Correct contract: `_cast` is per-cast, scoped between THIS snapshot and
    // the dispatch handler consuming it. Windup re-entry (tickPendingCasts
    // calls castOffensiveSkill again with _nowind=true after windup expires)
    // needs the ORIGINAL snapshot preserved. Solution: windup stashes _cast on
    // the pending-cast record and restores it on re-entry; everywhere else,
    // snapshot replaces unconditionally. We also stamp _cast.caster so a
    // concurrent same-skill cast by a DIFFERENT cat gets its own snapshot.
    const isPlayer = f === this.me?.();
    const desktopManual = isPlayer && !this.game?.isTouch && !this.autoMode;
    // mouse: only when the player is physically aiming (desktop, manual mode).
    let mouse = null;
    if (desktopManual) {
      const m = this.game?.mouse;
      if (m && Number.isFinite(m.x) && Number.isFinite(m.y)) mouse = { x: m.x, y: m.y };
    }
    // target: lockedEnemy / nearestEnemy at the moment of press. AOE uses this,
    // but every landing-point consumer can fall back to it.
    let target = null;
    if (mouse) target = { x: mouse.x, y: mouse.y };
    else {
      const tgt = this.lockedEnemy?.() || this.nearestEnemy?.(f.x, f.y);
      if (tgt) target = { x: tgt.x, y: tgt.y };
    }
    // ray240 — deterministic fallback for everything else (consumers decide).
    const ray240 = { x: f.x + Math.cos(aim) * 240, y: f.y + Math.sin(aim) * 240 };
    sk._cast = {
      aim, caster: f, side: (this.team && this.team.includes(f)) ? 'me' : 'wild',
      mouse, target, ray240, t: this.t,
    };
    // Legacy aliases — consumers migrating off read sk._cast directly.
    sk._castMouse = mouse;
    if (sk.kind === 'aoe' || sk.id === 'meteor') sk._castTarget = target || ray240;
  }
  // Owner 2026-11-26 playtest cycle w62cwoq5u P0-1 (local-numeric auto-fix):
  // reward an ENGAGED masher past the skill-use window. BASIC_POWER_MULT 0.85 is a
  // deliberate pre-45s nerf to force skill use; after 45s, ramp to 1.10 by 75s so a
  // committed basic-stream closes a drawn-out fight BEFORE the 85s guillotine. One
  // call site (player basic only); ult echoes, skill procs, and enemy basics stay
  // flat at BASIC_POWER_MULT = 0.85.
  basicTimeScalar() { return BASIC_POWER_MULT + 0.25 * Math.max(0, Math.min(1, (this.t - 12) / 18)); }
  // Adversary P0 wb3r7ejxm→wmbjeusi4 fix 0: symmetric enemy threat ramp mirroring
  // basicTimeScalar — 0.9× grace (0-6s), ramp to 1.35× by 18s, hold. Only applies to
  // enemy basic/projectile hits in resolveHit (NOT ults — _ultCastUid short-circuits
  // above). Impatient/explorer dmgTaken%=2% on 18s fight gets a visible threat tell.
  enemyThreatScalar() { const t=this.t; if(t<=6)return 0.9; if(t>=18)return 1.35; return 0.9 + 0.45 * ((t-6)/12); }
  kneadMult(f){ return 1 + 0.12 * (f && f.kneadStacks || 0); }
  castSupportSkill(f,sk,aim){
    if(!sk)return false;
    // A flat mirror wall belongs to its caster, but physically protects the team.
    const t = sk?.shieldType==='reflect' ? f : this.supportBeneficiary(f, sk, aim);
    if(sk.kind==='heal'){
      // ELEMENT HEAL IDENTITY (#56):
      //   water  healMode:'area'  — a lingering area HoT: every teammate within radius
      //                             gets a regen-over-time (breadth, for multi-cat fights)
      //   light  healMode:'single'— lock the most-hurt ally, one big burst (raw量)
      //   grass  healMode:'cleanse'— medium heal + strip one debuff / CC (resilience)
      //   fire/elec/dark — selfish self-heal (selfBuff/haste/leech, handled below)
      if(sk.healMode==='area'){
        const R=160, hpBack=f.maxhp; let any=false;
        for(const tf of this.team){ if(!tf.alive)continue;
          if(Math.hypot(tf.x-f.x,tf.y-f.y)>R && tf!==f)continue;   // caster + nearby allies
          tf.hotT=Math.max(tf.hotT||0,5.0); tf.hotRate=tf.maxhp*0.03;   // ~3%/s for 5s
          any=true;
        }
        this.vfx.ring(f.x,f.y,{r0:R*0.3,vr:R*2,life:.6,color:'#8fe0ff',width:5});
        this.vfx.text(f.x,f.y-34,window.MorrowwishI18n?.get?.()!=='zh'?'regen field':'回复领域','#a8e9f0',14);
        this.gainUlt(6,f); window.CatBondSkillFX?.support(this,f,sk);
        return any;
      }
      const canCleanse = (sk.healMode==='cleanse'||sk.tags?.includes('cleanse')) && t.status && Object.keys(t.status).length;
      // 元素愈合微调 (generic template tweaks): `big`/single heals more (light), `hot`
      // leaves a regen-over-time. An un-wounded target still accepts a hot/cleanse refresh.
      const hasHot = !!sk.hot;
      if(t.hp>=t.maxhp-.5 && !canCleanse && !hasHot&&f.cat?.species!=='bosi')return false;
      const pct = sk.healPct ?? ((sk.healMode==='single'||sk.big) ? 0.46 : 0.34); // learned heal upgrade matters
      const requested=Math.max(14,t.maxhp*pct),amount=Math.min(t.maxhp-t.hp,requested);
      t.hp=Math.min(t.maxhp,t.hp+amount);
      window.CatTraits?.emit('onHealResolved',{battle:this,cat:f,target:t,amount,requested,skill:sk});
      if(hasHot){ t.hotT=Math.max(t.hotT||0,4.0); t.hotRate=t.maxhp*0.035; }   // ~3.5%/s for 4s (water)
      if(sk.selfBuff){ f.damageBoostT=Math.max(f.damageBoostT||0,3.0); }       // fire self-heal also buffs
      if(sk.haste){ t.hasteT=Math.max(t.hasteT||0,4.0); }                      // elec heal → brief speed-up
      if(sk.leech){ f.hp=Math.min(f.maxhp,f.hp+amount*0.5); }                  // dark heal also siphons for the caster
      // 舔毛理顺 Grooming: wash off the worst debuff as well as healing.
      if(canCleanse){
        const worst=Object.keys(t.status)[0];
        delete t.status[worst]; t.tags=(t.tags||[]).filter(x=>x!==worst);
        window.CatTraits?.emit('onCleanse',{battle:this,cat:f,target:t,tag:worst,skill:sk});
        this.vfx.text(t.x,t.y-50,'✦ '+(window.MorrowwishI18n?.get?.()!=='zh'?'cleansed':'净化'),'#cfeed8',13);
        this.vfx.impactType?.(t.x,t.y,'cleanse',{color:'#bcebd0'});
      }
      this.vfx.impactType?.(t.x,t.y,'heal',{color:'#a8e9b4'});
      this.vfx.text(t.x,t.y-33,'+'+Math.round(amount),'#93dca1',15);
      if(t!==f)this.vfx.beam(f.x,f.y,t.x,t.y,'#a8e9b4');   // show the aid link
    }else if(sk.kind==='buff'){
      const shield=sk.tags?.includes('shield');
      if(shield){
        const wardPlaced=this.castWard(t, sk.shieldType || 'barrier', sk, aim);
        if(wardPlaced)window.CatBondSkillFX?.support(this,t,sk);
        return wardPlaced;  // three shield verbs (on friend or self)
      }else if(sk.tags?.includes('camo')){
        // 纸箱埋伏 Box Ambush: brief untargetable (i-frames) + prime the next hit to stagger.
        t.inv=Math.max(t.inv||0,1.2); t._ambush=true;
        this.vfx.ring(t.x,t.y,{r0:14,vr:120,life:.5,color:'#b9e6a0',width:3});
        this.vfx.text(t.x,t.y-34,window.MorrowwishI18n?.get?.()!=='zh'?'ambush!':'埋伏!','#cdeeb4',14);
      }else if(sk.tags?.includes('knead')){
        // 踩奶 Knead: a RHYTHM self-buff. Each cast adds a stack (max 4); stacks ramp
        // outgoing damage via kneadT/kneadStacks (consumed in the damage pow calc) and
        // refresh a long window, plus a tiny morale (斗志) heal so it rewards cadence.
        const KMAX=4;
        t.kneadStacks=Math.min(KMAX,(t.kneadStacks||0)+1);
        t.kneadT=5.0;                                         // refreshes while you keep kneading
        t.damageBoostT=Math.max(t.damageBoostT||0,0.01);      // marks "buffed" for AI/label only
        t.hp=Math.min(t.maxhp,t.hp+Math.max(6,t.maxhp*0.03)); // small morale back per knead
        const en=window.MorrowwishI18n?.get?.()!=='zh';
        this.vfx.ring(t.x,t.y,{r0:8,vr:70+t.kneadStacks*22,life:.4,color:'#ffe3c2',width:3});
        this.vfx.text(t.x,t.y-34,(en?'knead ×':'踩奶 ×')+t.kneadStacks,'#ffe8c8',14);
      }else{
        if(t.damageBoostT>.3)return false;
        t.damageBoostT=6;
        // 弓背炸毛 Puff & Hiss: a threat display also shoves nearby enemies back.
        if(sk.tags?.includes('threat')){
          for(const e of this.liveEnemies()){
            const dx=e.x-t.x,dy=e.y-t.y,d=Math.hypot(dx,dy)||1; if(d>150)continue;
            e.kbx=(e.kbx||0)+dx/d*280; e.kby=(e.kby||0)+dy/d*280;
          }
        }
        this.vfx.ring(t.x,t.y,{r0:10,vr:190,life:.55,color:'#ffd9a0',width:4});
        this.vfx.text(t.x,t.y-34,'强化','#f8eab8',14);
        if(t!==f)this.vfx.beam(f.x,f.y,t.x,t.y,'#ffd9a0');
      }
    }else return false;
    this.gainUlt(6,f);
    window.CatBondSkillFX?.support(this,t,sk);
    // Skill impact visual and icon communicate the attack; no repeated toast.
    return true;
  }

  markMoveSeen(f,sk){
    if(!f||!sk||!Array.isArray(f.cat.unseenSkills))return;
    const idx=f.cat.unseenSkills.indexOf(sk.id);
    if(idx<0)return;
    f.cat.unseenSkills.splice(idx,1);State.save();this.game.updateSkillLabels?.();
  }
  // Elemental spell shapes have distinct geometry AND hit rules.
  // Water/light: piercing lances; lightning: chain; fire: area blast; grass: cutting leaves.
  castDistinctProjectile(f,sk,aim,col,baseDmg){
    if(!sk)return false;
    const id=sk.id,ex=f.x+Math.cos(aim)*23,ey=f.y+Math.sin(aim)*23;
    const enemies=this.liveEnemies();
    if(id==='waterLash'){
      // Owner 2026-11-26 '水鞭是不是太宽了？vfx也不好看'. Previously shared geometry with
      // frostLance/prismBeam at width 38 (vs frost 19) — swept a sprawling 76px band,
      // damaging anything roughly in a cone. Narrowed to 20 (single-target line) and
      // given its own serpentine whip VFX with flick-burst endpoints and pillar hit.
      const range=430, width=20;
      const endX=ex+Math.cos(aim)*range, endY=ey+Math.sin(aim)*range;
      // Serpentine body: 2 S-curves phase-offset so the line reads as a moving whip
      // rather than a static line. Stored as a single skillStroke of a new kind the
      // renderer uses; fallback-render in canvas below.
      this.skillStrokes.push({kind:'water',x:ex,y:ey,x2:endX,y2:endY,
        color:col,life:.42,max:.42});
      // Tail flick: a spray-burst at the end of the whip to sell the crack.
      if(!window.CatBondContactFX)this.vfx.burst(endX,endY,{count:14,color:'#bff2ff',angle:aim,spread:.9,speed:220,life:.38,r:2.6});
      if(!window.CatBondContactFX)this.vfx.ring(endX,endY,{r0:6,vr:160,life:.3,color:'#9fe1fc',width:2.5});
      // Three droplet puffs along the whip body to give the line water weight.
      if(!window.CatBondContactFX)for(let i=0;i<3;i++){
        const r=120+i*120;
        this.vfx.burst(ex+Math.cos(aim)*r, ey+Math.sin(aim)*r,
          {count:3,color:'#c8f0ff',speed:50,life:.32,r:2});
      }
      let hits=0;
      for(const e of enemies){
        const dx=e.x-ex,dy=e.y-ey,along=dx*Math.cos(aim)+dy*Math.sin(aim);
        const side=Math.abs(-dx*Math.sin(aim)+dy*Math.cos(aim));
        if(along<0||along>range||side>width+e.r*.5)continue;
        const hit=this.resolveHit(e,'me',sk,baseDmg*.9,e.x,e.y);
        if(hit.dealt>0){
          // Water PILLAR on hit — a rising ring + vertical splash, distinct from
          // the generic vfx.impact dart.
          if(!window.CatBondContactFX){this.vfx.ring(e.x,e.y,{r0:10,vr:260,life:.38,color:'#8cdef7',width:4});
          this.vfx.burst(e.x,e.y-8,{count:10,color:'#aeeaff',angle:-Math.PI/2,spread:.5,speed:170,life:.42,r:3});
          this.vfx.burst(e.x,e.y,{count:6,color:'#5cb8d8',speed:90,life:.28,r:2});}
          hits++;
        }
      }
      if(hits)this.shakeT=Math.max(this.shakeT,.14);
      return true;
    }
    if(id==='frostLance'||id==='prismBeam'){
      const frost=id==='frostLance',range=frost?480:525,width=frost?19:21;
      const endX=ex+Math.cos(aim)*range,endY=ey+Math.sin(aim)*range;
      this.skillStrokes.push({kind:frost?'ice':'prism',x:ex,y:ey,x2:endX,y2:endY,
        color:col,life:.45,max:.45});
      if(!window.CatBondContactFX)for(let i=0;i<4;i++){
        const r=60+i*125;
        this.vfx.ring(ex+Math.cos(aim)*r,ey+Math.sin(aim)*r,
          {r0:4,vr:80,life:.26,color:frost?'#b8eaff':'#fefcbb',width:2});
      }
      let hits=0;
      for(const e of enemies){
        const dx=e.x-ex,dy=e.y-ey,along=dx*Math.cos(aim)+dy*Math.sin(aim);
        const side=Math.abs(-dx*Math.sin(aim)+dy*Math.cos(aim));
        if(along<0||along>range||side>width+e.r*.5)continue;
        const hit=this.resolveHit(e,'me',sk,baseDmg*(frost?1.12:1.18),e.x,e.y);
        if(hit.dealt>0){if(!window.CatBondContactFX)this.vfx.impact(e.x,e.y,col);hits++;}
      }
      if(hits)this.shakeT=Math.max(this.shakeT,.13);
      return true;
    }
    if(id==='boltArc'){
      const available=enemies.slice(),chain=[];
      let sx=ex,sy=ey;
      for(let i=0;i<3;i++){
        const candidates=available.map(e=>({e,dist:Math.hypot(e.x-sx,e.y-sy)}))
          .filter(v=>v.dist<(i===0?440:205)).sort((a,b)=>a.dist-b.dist);
        if(!candidates.length)break;
        const target=candidates[0].e;
        this.vfx.beam(sx,sy,target.x,target.y,i?'#e2d6ff':'#ffeeb0');
        this.skillStrokes.push({kind:'lightning',x:sx,y:sy,x2:target.x,y2:target.y,
          color:col,life:.4,max:.4});
        const hit=this.resolveHit(target,'me',sk,baseDmg*(1-i*.23),target.x,target.y);
        if(hit.dealt>0)this.vfx.burst(target.x,target.y,{count:9,color:col,speed:160,life:.3});
        available.splice(available.indexOf(target),1);
        chain.push(target);sx=target.x;sy=target.y;
      }
      if(!chain.length){this.skillStrokes.push({kind:'lightning',x:ex,y:ey,
        x2:ex+Math.cos(aim)*350,y2:ey+Math.sin(aim)*350,color:col,life:.28,max:.28});}
      return true;
    }
    if(id==='leafDart'){
      for(let i=-1;i<=1;i++){
        const ang=aim+i*.16;
        this.spawnProj(ex,ey,ang,f.projSpeed*1.28,baseDmg*.92,'me','#94e6a4',9,'leaf',sk,1.25);
      }
      this.vfx.burst(ex,ey,{count:9,color:'#c0f4ab',angle:aim,spread:.6,speed:170,life:.32});
      return true;
    }
    if(id==='lightningOrb'){
      // Ball lightning (owner spec 2026-11-25): drifts SLOW (108px/s), SWELLS from
      // r=13 → r=20 over ~5s of flight, and if it hasn't hit anything after 1.0s /
      // 180px it DISCHARGES into 3 smaller homing orblets (33% dmg each) — miss
      // insurance, not an upgrade (3×.33 ≈ single hit so direct aim still wins).
      const p=this.spawnProj(ex,ey,aim,108,baseDmg,'me','#ffe5a0',
        13,'lightningOrb',sk,6.5);
      if(p){p._lioBorn=this.t;p._lioR0=13;p._lioRMax=20;
            p._lioStartX=ex;p._lioStartY=ey;p._lioSplit=false;}
      this.vfx.burst(ex,ey,{count:7,color:'#e1f3ff',
        speed:70,life:.25,r:2});
      return true;
    }
    if(id==='fireballMeow'){
      this.spawnProj(ex,ey,aim,420,baseDmg,'me','#ff9752',15,'fireball',sk,.76);
      this.vfx.burst(ex,ey,{count:16,color:'#ffdb84',angle:aim,spread:.65,speed:175,life:.38});
      return true;
    }
    if(id==='hex'){
      this.spawnProj(ex,ey,aim,f.projSpeed*.68,baseDmg*1.25,'me','#bca4ec',13,'hex',sk,1.85);
      this.vfx.orb(ex,ey,'#b397ec',7);return true;
    }
    // SALVO / PULSE skills — a single cast schedules N independent projectiles spaced
    // sk.pulseGap seconds apart. Each pulse re-aims at the nearest living enemy at
    // RELEASE time, so the player watches wave 1 land and waves 2/3 can still retarget.
    // First shot fires NOW (instant feedback); the rest are queued on this._pulseQueue
    // for the update loop to release. Projectiles fly with light homing (sk.pulseHoming).
    // SPECIAL: crescentFan 月华连弧 — owner-driven redesign 2026-11-26:
    //   • 2.5s CHARGE: five moon-arcs spawn in a FAN AIMED AT THE TARGET (not random
    //     ring). Owner: "方向应该指向目标位置 … 蓄力时就该看见朝向".
    //   • Caster CANNOT MOVE while charging. Owner: "发动时猫不能动".
    //     Implemented via _moonChargeLock flag consumed by moveMul().
    //   • RELEASE: 0.3s apart (owner: "发射间隔改成0.3s"). Each pulse re-locks the
    //     NEAREST living enemy at its release and SKIPS if none exists (owner:
    //     "触手有时候在效果范围外就发射了" → require a live target at release).
    //   • FLIGHT: slow start, continuous accel, no speed cap, infinite range.
    //   • VFX: authored moon-fx crescent sprite (p.kind='crescent').
    if(sk.id === 'crescentFan'){
      const n = sk.pulseCount || 5;
      const chargeT = sk.chargeT || 2.5;
      const gap = sk.pulseGap || 0.55;
      // Owner 2026-11-26 feedback: previous (startSpd 0.35× + accel 820) made each
      // blade crawl → pulses stacked on top of each other near the cat. Bump initial
      // velocity and acceleration so each wave actually clears the caster before the
      // next lands, AND still reads as "slow-start → fast rip" visually.
      const startSpd = f.projSpeed * 1.0;
      const projR = 22;   // owner 2026-11-26: widen the moon arc (14 → 22, +57%)
      this._pulseQueue = this._pulseQueue || [];
      this.skillStrokes = this.skillStrokes || [];
      // Target direction at cast time: snapshot now so the fan reads as "pointed at
      // the enemy" throughout the charge. Falls back to the manual aim if no enemy.
      const tgt0 = this.nearestEnemy(f.x, f.y);
      const castAng = tgt0 ? Math.atan2(tgt0.y - f.y, tgt0.x - f.x) : aim;
      // CHARGE-LOCK: moveMul reads this and returns 0 while active. Owner
      // 2026-11-26: "发动时猫不能动" AND "月弧发射完前猫都能移动" — lock the caster
      // for the FULL salvo window (charge + all pulse gaps + small tail), not
      // just the charge. For n=3 shots at 0.45s gap + 2.5s charge, that's
      // 2.5 + 2*0.45 + 0.15 = 3.55s total commitment.
      if(sk.chargeLock){
        f._moonChargeLock = true;
        f._moonChargeLockUntil = this.t + chargeT + Math.max(0, n - 1) * gap + 0.15;
      }
      // Owner 2026-11-26 final: "就在猫咪的头顶生成算了 … 就生成一个 … 发射的起始
      // 点也一样". One hover arc at a time, hovering just above 月月's head, and
      // the pulse LAUNCH POINT is the same spot — spawns there, flies toward the
      // target. Next wave (0.55s later) pops at the same overhead spot.
      // overheadOff carries both the hover visual AND the pulse spawn position.
      const overheadOff = -48;     // px above the caster
      for(let i=0;i<n;i++){
        const strokeId = (this._moonHoverUid = (this._moonHoverUid||0) + 1);
        // Hover appears only during its own slot: from (releaseAt - preview) until release.
        const releaseAt = this.t + chargeT + i * gap;
        const preview = (i === 0) ? chargeT : gap;   // first wave previewed for full charge; next waves pop in 0.55s before release
        const spawnT = releaseAt - preview;
        this.skillStrokes.push({
          kind: 'moonHover', strokeId,
          caster: f,                        // follows caster — position computed from caster.x/y - 48 in draw
          overheadOff,                       // vertical offset relative to caster each frame
          castAng,                          // orient the blade along the firing direction
          wobble: 0,
          spawnT,
          life: preview + 0.04, max: preview + 0.04,
          color: col,
        });
        this._pulseQueue.push({
          casterIdx: this.team.indexOf(f),
          releaseAt,
          skillId: sk.id, element: sk.element, baseDmg,
          projKind: 'crescent', projR,
          spd: startSpd, life: 30, homing: false, col,
          lockedAim: null, relockOnRelease: true,
          requireLiveTarget: true,
          accelProfile: { startSpd, accel: 1600 },
          // Launch position = overhead spot (same as hover).
          overheadOff,
          strokeId,
        });
      }
      this.vfx.text?.(f.x, f.y - 34, '月华·蓄势', col, 14);
      return true;
    }
    if(sk.pulseCount && sk.pulseCount > 1){
      this._pulseQueue = this._pulseQueue || [];
      const projKind = sk.element==='water' ? 'orb' : sk.element==='dark' ? 'hex' : 'orb';
      const projR = sk.element==='dark' ? 12 : 11;
      const spd = f.projSpeed*0.86, life = 1.9;
      // POLYGON-SPAWN pulses: each wave exits from a vertex of a regular N-gon
      // around the caster. Non-homing pulses fly STRAIGHT along the cast aim.
      const straight = !sk.pulseHoming;
      const n = sk.pulseCount, polyR = 32;
      const vertexAng = (idx) => aim + (idx - (n - 1) / 2) * (Math.PI * 2 / n);
      const v0 = vertexAng(0);
      const sx0 = f.x + Math.cos(v0) * polyR, sy0 = f.y + Math.sin(v0) * polyR;
      this.spawnProj(sx0,sy0,aim,spd,baseDmg,'me',col,projR,projKind,
        { ...sk, homing: sk.pulseHoming, isDerived:true },life);
      this.vfx.burst(sx0,sy0,{count:9,color:col,angle:aim,spread:.5,speed:150,life:.30,r:2.4});
      for(let i=1;i<sk.pulseCount;i++){
        this._pulseQueue.push({
          casterIdx:this.team.indexOf(f),
          releaseAt:this.t + i*(sk.pulseGap||0.3),
          skillId:sk.id,element:sk.element,baseDmg,projKind,projR,
          spd,life,homing:sk.pulseHoming,col,
          lockedAim: straight ? aim : null,
          vertexAng: vertexAng(i), polyR});
      }
      return true;
    }
    return false;
  }
  // Pulse scheduler: release any queued salvo projectiles whose releaseAt has come up.
  // Each pulse re-reads the caster's current position and auto-aims at the NEAREST
  // living enemy at release time (so waves 2/3 track if the original target died).
  // Caster leaving the team (faint / swap) silently drops the remaining pulses.
  updatePulseQueue(){
    if(!this._pulseQueue||!this._pulseQueue.length)return;
    const q=this._pulseQueue, keep=[];
    for(const p of q){
      if(this.t < p.releaseAt){keep.push(p);continue;}
      const caster=this.team[p.casterIdx];
      if(!caster||!caster.alive)continue;
      // Spawn position FIRST — angle must be computed from the spawn point, not
      // from the caster body center. Owner bug 2026-11-26 "月弧都偏高打不准":
      // crescentFan spawns at head (caster.y - 48) but angle was from caster.y →
      // every blade flew in a line parallel-shifted 48px up from the true sight
      // line, so it consistently missed OVER the target. Fix: resolve ex/ey first,
      // then atan2 from (ex, ey) to (tgt.x, tgt.y).
      let ex, ey;
      if(p.overheadOff != null){
        ex = caster.x;
        ey = caster.y + p.overheadOff;
      }else if(p.offAng != null){
        ex = caster.x + Math.cos(p.offAng) * (p.offRad || 48);
        ey = caster.y + Math.sin(p.offAng) * (p.offRad || 48);
      }else if(p.vertexAng != null){
        const r = p.polyR || 32;
        ex = caster.x + Math.cos(p.vertexAng) * r;
        ey = caster.y + Math.sin(p.vertexAng) * r;
      }else{
        // default: 23px ahead of caster — compute AFTER we know ang below.
        ex = null; ey = null;
      }
      // Flight direction: angle is computed from the SPAWN POINT (ex, ey) to the
      // target, NOT from caster body. This is the fix for '月弧都偏高打不准' — when
      // spawn is 48px above the caster but ang was from the caster y, the blade's
      // flight line sat 48px above the sight line and missed over every target.
      let ang;
      const spawnX = (ex != null) ? ex : caster.x;
      const spawnY = (ey != null) ? ey : caster.y;
      if(p.relockOnRelease){
        const tgt = this.nearestEnemy(spawnX, spawnY);
        if(!tgt){
          // Owner: for pulses that need a live target, DROP the pulse (and its
          // paired hover-arc VFX) instead of stalling. Legacy non-crescent pulses
          // keep stall-and-retry.
          if(p.requireLiveTarget){
            if(p.strokeId != null && this.skillStrokes){
              for(const s of this.skillStrokes){ if(s.strokeId === p.strokeId){ s.life = 0; break; } }
            }
            continue;
          }
          keep.push(p); continue;
        }
        ang = Math.atan2(tgt.y - spawnY, tgt.x - spawnX);
      }else if(p.lockedAim != null){
        ang = p.lockedAim;
      }else{
        const tgt = this.nearestEnemy(spawnX, spawnY);
        if(!tgt) continue;
        ang = Math.atan2(tgt.y - spawnY, tgt.x - spawnX);
      }
      // Default-spawn (no overheadOff/offAng/vertexAng): 23px ahead along ang.
      if(ex == null){
        ex = caster.x + Math.cos(ang) * 23;
        ey = caster.y + Math.sin(ang) * 23;
      }
      const fakeSk={id:p.skillId,element:p.element,homing:p.homing,isDerived:true,_traitCaster:caster,
        appliesTag:p.skillId==='tidalPulse'?'soak':'expose',power:1};
      const proj = this.spawnProj(ex,ey,ang,p.spd,p.baseDmg,'me',p.col,p.projR,p.projKind,fakeSk,p.life);
      if(proj && p.accelProfile){
        proj.spd = p.accelProfile.startSpd;
        proj._accel = p.accelProfile.accel || 0;      // px/s^2 — continuous, no cap
        proj._accelAng = ang;                         // lock flight direction
      }
      // Kill the paired hover-arc VFX at release.
      if(p.strokeId != null && this.skillStrokes){
        for(const s of this.skillStrokes){
          if(s.strokeId === p.strokeId){ s.life = 0; break; }
        }
      }
      this.vfx.burst(ex,ey,{count:7,color:p.col,angle:ang,spread:.5,speed:130,life:.26,r:2.1});
    }
    this._pulseQueue=keep;
  }
  // ---- the three shield verbs (players AND enemies) ----
  // Each sets a short-lived field resolveHit() consults, with its own limit and
  // after-effect. Shared so enemy AI can cast the exact same wards.
  castWard(f, type, sk=null, aim=null) {
    if ((f.protectT||0)>0 || (f.reflectT||0)>0 || (f.shieldT||0)>.25) return false;  // one ward at a time
    if (type === 'protect') {
      // Owner 2026-11-29: 守护 was "block ONE hit then drop" (protectT=0.8s timer,
      // single consume). Changed to CHARGE-BASED (次数盾): N hits absorbed within
      // a longer window. Per-skill override via sk.protectHits / sk.wardDuration.
      // Default 3 hits over 6s. Still produces a short vulnerable 后遗症 on drop.
      const hits = sk?.protectHits || 3;
      const dur = sk?.wardDuration || 6.0;
      f.protectHits = hits;
      f.protectT = dur;
      f._protectVuln = 1.2;        // after it drops → vulnerableT
      this.vfx.impactType?.(f.x,f.y,'guard',{color:'#9be7c4'});
      const en = window.MorrowwishI18n?.get?.()!=='zh';
      this.vfx.text(f.x,f.y-34, en ? ('GUARD ×'+hits) : ('守护 ×'+hits),'#9be7c4',14);
    } else if (type === 'reflect') {
      // Reflect 反弹壁: bounces projectiles; caster is rooted/slowed while up.
      // Duration 2.2→5.0s (owner: "反弹墙的维持时间太短了") — a tank's signature wall should hold a real
      // defensive window, in line with the barrier's 4.8s, not blink out after ~2s. The caster is move-
      // slowed while it's up (see moveMul reflectT branch) + the 10s cooldown both keep it fair.
      if(f._flatWall)f._flatWall.remaining=0;
      f.reflectT=5.0;
      // Hold a 220px flat barrier 42px in front of the caster. It follows the
      // caster at reduced speed, with capped turn rate instead of instant flips.
      const heading=Number.isFinite(aim)?aim:
        (f._moveFacing??f._reflectFacing??(f.face<0?Math.PI:0));
      f._reflectFacing=heading;f._wallDesiredAngle=heading;
      const nx=Math.cos(heading),ny=Math.sin(heading);
      const wall={owner:f,side:this.team.includes(f)?'me':'wild',
        x:f.x+nx*42,y:f.y+ny*42,angle:heading,nx,ny,
        halfLength:110,remaining:f.reflectT,age:0,hitAge:0,
        hitOffset:0,hits:0};
      this.barrierWalls=this.barrierWalls||[];
      this.barrierWalls.push(wall);
      f._flatWall=wall;
      this.vfx.ring(f.x,f.y,{r0:14,vr:110,life:.25,color:'#b8e0ff',width:3});
      this.vfx.text(f.x,f.y-34,'炸毛墙','#b8e0ff',14);
    } else {
      // Barrier 护盾: % reduction for a duration (the classic bubble).
      f.shieldT=sk?.wardDuration||4.8;
      if(f.cat?.species==='dundun')f._traitWardHP=f.maxhp*.28;
      f._wardReduction=Math.max(0,Math.min(.8,sk?.wardReduction??.45));
      f._wardRegenPct=sk?.wardRegenPct||0;
      f._wardRetaliateBurn=!!sk?.wardRetaliateBurn;
      this.vfx.impactType?.(f.x,f.y,'barrier',{color:'#9dd8ff'});
      this.vfx.text(f.x,f.y-34,'护盾','#9dd8ff',14);
    }
    return true;
  }
  // Segment/plane interception: p's previous/current positions must cross
  // from the incoming (front) half-space through the panel, within its length.
  // This is checked before target collision and works for ANY ally behind it.
  interceptWallProjectile(p,oldX,oldY){
    if(!p||p.burst||p.life<=0||!['me','wild'].includes(p.owner))return false;
    if((p._wallIgnoreUntil||0)>this.t)return false;
    for(const wall of this.barrierWalls||[]){
      if(wall.remaining<=0||!wall.owner?.alive||wall.side===p.owner)continue;
      const start=(oldX-wall.x)*wall.nx+(oldY-wall.y)*wall.ny;
      const end=(p.x-wall.x)*wall.nx+(p.y-wall.y)*wall.ny;
      // Only block attacks arriving from the face of the barrier, not the rear.
      if(start<=0||end>0)continue;
      const frac=start/(start-end);
      if(frac<0||frac>1)continue;
      const hitX=oldX+(p.x-oldX)*frac,hitY=oldY+(p.y-oldY)*frac;
      const along=(hitX-wall.x)*(-wall.ny)+(hitY-wall.y)*wall.nx;
      if(Math.abs(along)>wall.halfLength+(p.r||0))continue;
      wall.hitAge=.28;wall.hitOffset=Math.max(-wall.halfLength,Math.min(wall.halfLength,along));
      wall.hits=(wall.hits||0)+1;
      p.x=hitX;p.y=hitY;
      if(wall.side==='me'&&wall.owner.cat?.species==='dundun'){
        wall.hp=(wall.hp??wall.owner.maxhp*.28)-Math.max(0,p.dmg);
        if(wall.hp<=0){wall.hp=0;wall.remaining=0;wall.owner.reflectT=0;this.vfx.impactType?.(hitX,hitY,'shieldBreak');window.CatTraits?.emit('onShieldBreak',{battle:this,cat:wall.owner,reason:'enemyHit'});}
      }
      this.vfx.ring(hitX,hitY,{r0:5,vr:100,life:.24,color:'#d6faff',width:3});
      this.vfx.burst(hitX,hitY,{count:this.game.isTouch?5:9,
        color:'#c4f8ff',speed:90,life:.2,r:2});
      // Every other shot reflects at reduced power; the rest are absorbed.
      // A single shot may reflect only once, preventing infinite ping-pong.
      const reflect=wall.hits%2===1&&(p._reflects||0)<1;
      if(reflect){
        const incoming=p.vx*wall.nx+p.vy*wall.ny;
        p.vx-=2*incoming*wall.nx;p.vy-=2*incoming*wall.ny;
        p.ang=Math.atan2(p.vy,p.vx);p.spd=Math.hypot(p.vx,p.vy);
        p.owner=wall.side;p._traitCaster=wall.side==='me'?wall.owner:null;if(p.skill)p.skill={...p.skill,_traitCaster:p._traitCaster};p.dmg*=.55;p._reflects=(p._reflects||0)+1;
        p.life=Math.max(p.life,1.15);
        p._wallIgnoreUntil=this.t+.12;
        p.x+=wall.nx*4;p.y+=wall.ny*4;
      }else p.life=0;
      return true;
    }
    return false;
  }

  // Returns the enemy flat wall physically BETWEEN a shooter and target,
  // provided the shot is approaching from its protected front side.
  wallBlockingLine(x1,y1,x2,y2,attackerSide){
    for(const w of this.barrierWalls||[]){
      if(w.remaining<=0||!w.owner?.alive||w.side===attackerSide)continue;
      const d1=(x1-w.x)*w.nx+(y1-w.y)*w.ny;
      const d2=(x2-w.x)*w.nx+(y2-w.y)*w.ny;
      if(d1<=0||d2>=0)continue;
      const t=d1/(d1-d2);
      const px=x1+(x2-x1)*t,py=y1+(y2-y1)*t;
      const lateral=(px-w.x)*(-w.ny)+(py-w.y)*w.nx;
      if(Math.abs(lateral)<=w.halfLength+4)return w;
    }
    return null;
  }
  // Ranged attackers flank the END of a mirror wall rather than firing futile
  // shots into its center. Melee/assassin cats retain their ordinary approach.
  wallFlankVector(actor,target,side){
    const w=this.wallBlockingLine(actor.x,actor.y,target.x,target.y,side);
    if(!w)return null;
    const tx=-w.ny,ty=w.nx;
    const near=(actor.x-w.x)*tx+(actor.y-w.y)*ty;
    const sign=Math.abs(near)>12?Math.sign(near):
      (Math.hypot(actor.x-(w.x+tx*w.halfLength),actor.y-(w.y+ty*w.halfLength))<=
       Math.hypot(actor.x-(w.x-tx*w.halfLength),actor.y-(w.y-ty*w.halfLength))?1:-1);
    // A stable side avoids flip-flopping as the caster turns.
    const choice=actor._wallFlankRef===w?actor._wallFlankSign:sign;
    actor._wallFlankRef=w;actor._wallFlankSign=choice;
    const wx=clamp(w.x+tx*choice*(w.halfLength+38)-w.nx*30,
      BATTLE_MARGIN.side,this.W-BATTLE_MARGIN.side);
    const wy=clamp(w.y+ty*choice*(w.halfLength+38)-w.ny*30,
      this.topMargin,this.H-this.bottomMargin);
    const dx=wx-actor.x,dy=wy-actor.y,dist=Math.hypot(dx,dy);
    if(dist<4)return null;
    return {x:dx/dist,y:dy/dist};
  }
  // Turn the carried barrier at only 1.25 rad/sec. The caster can reposition
  // at half speed, but cannot instantly whip a 220px wall across the arena.
  updateFlatWallPose(f,dt){
    const w=f?._flatWall;
    if(!w||f.reflectT<=0)return;
    const desired=Number.isFinite(f._wallDesiredAngle)?f._wallDesiredAngle:
      (f._moveFacing??f._reflectFacing??w.angle);
    let delta=desired-(f._reflectFacing??w.angle);
    while(delta>Math.PI)delta-=Math.PI*2;
    while(delta<-Math.PI)delta+=Math.PI*2;
    const maxTurn=1.25*Math.max(0,dt);
    f._reflectFacing=(f._reflectFacing??w.angle)+clamp(delta,-maxTurn,maxTurn);
    w.angle=f._reflectFacing;
    w.nx=Math.cos(w.angle);w.ny=Math.sin(w.angle);
    w.x=f.x+w.nx*42;w.y=f.y+w.ny*42;
  }

  // ---- adaptive AI profile (tiny online statistics, all clamped) ----
  normalizeAiProfile(p) {
    const d = { v: 1, battles: 0, dodgeDir: 0, favRange: 0.5, evasive: 0.4, aggression: 0.5, elemLead: {}, skill: 0.5, adapt: true, stompStreak: 0 };
    p = Object.assign({}, d, p || {});
    p.elemLead = Object.assign({}, p.elemLead);
    p.dodgeDir = clamp(p.dodgeDir, -1, 1); p.favRange = clamp(p.favRange, 0, 1);
    p.evasive = clamp(p.evasive, 0.05, 0.95); p.aggression = clamp(p.aggression, 0, 1);
    p.skill = clamp(p.skill, 0, 1); p.battles = clamp(p.battles | 0, 0, 9999);
    p.stompStreak = clamp(p.stompStreak | 0, 0, 5);    // consecutive flawless wins → tougher enemies
    p.lossStreak = clamp(p.lossStreak | 0, 0, 6);      // consecutive defeats → gentler enemies (casual mercy band; was 3, raised so loss 4..6 keep getting stronger help)
    return p;
  }
  // Fold this battle's observations into the persisted EMAs. Called at battle end.
  commitAiProfile(won) {
    if (!(window.State && State.S)) return;
    const p = this.normalizeAiProfile(State.S.aiProfile), o = this._obs;
    p.battles = Math.min(p.battles + 1, 9999);
    if (o.dodgeN) p.dodgeDir = clamp(lerp(p.dodgeDir, o.dodgeSignSum / o.dodgeN, 0.2), -1, 1);
    if (o.rangeN) p.favRange = clamp(lerp(p.favRange, (o.rangeSum / o.rangeN) / Math.hypot(this.W, this.H), 0.15), 0, 1);
    if (o.threats) p.evasive = clamp(lerp(p.evasive, o.dodgedThreats / o.threats, 0.2), 0.05, 0.95);
    if (o.frames) p.aggression = clamp(lerp(p.aggression, Math.min(1, (o.fires / Math.max(1, o.frames / 60)) / 3), 0.2), 0, 1);
    const el = this.me() && this.me().element; if (el) { for (const k in p.elemLead) p.elemLead[k] *= 0.9; p.elemLead[el] = Math.min((p.elemLead[el] || 0) + 1, 50); }
    // adaptive-difficulty skill estimate from this battle's outcome signals
    const hpFrac = this.team.reduce((n, f) => n + Math.max(0, f.hp), 0) / Math.max(1, this.team.reduce((n, f) => n + f.maxhp, 0));
    const perf = clamp(0.3 * (won ? 1 : 0) + 0.25 * (hpFrac >= 0.6 ? 1 : 0) + 0.25 * Math.min(1, (this.perfectDodges + this.comboBest / 10) / 2) + 0.2 * (this.t <= 60 ? 1 : 0), 0, 1);
    p.skill = clamp(lerp(p.skill, perf, 0.25), 0, 1);
    // Anti-stomp: a flawless win (won, took ZERO damage) ramps the challenge next
    // time; getting touched at all resets it. Keeps dominators honest instead of
    // the old backwards contract that made enemies EASIER against them.
    // Adversary P0 wb3r7ejxm fix 2: a lazy auto-player at 99% HP + 63 dmg/fight IS stomping,
    // but the old flawless-zero-damage gate zeroed the counter on any pellet. hpFrac >= 0.92
    // keeps the ratchet alive across near-flawless wins, still wiping on a real hit-in.
    if (won && hpFrac >= 0.92) p.stompStreak = clamp((p.stompStreak | 0) + 1, 0, 5);
    else p.stompStreak = 0;
    // Mercy band (mirror of stompStreak): consecutive DEFEATS bend next fight toward
    // the player. A win zeroes it; a real loss (team wipe / timeout, NOT a voluntary
    // flee) steps it up, double-weighted for a fast loss (<10s) that reads as a wall.
    // Applied casual-only in the constructor. (RSI + playtest both converged on this:
    // difficulty only ratcheted UP — this is the missing downward valve.)
    // Playtest P0 #3: a 1-in-8 auto winrate oscillates between "mercy armed" and "mercy stripped"
    // because the SINGLE lucky win hard-zeros lossStreak — the next fight resets to no help and
    // the loop deflates. For auto casual, decrement by 1 on a win instead of hard-zeroing so the
    // mercy band fades gracefully across repeated wins rather than snapping off. Manual keeps the
    // hard reset (manual players earn wins; the snap-off lets a skilled player feel their skill).
    const softAuto = won && this.autoMode && this.difficultyMode !== 'hardcore';
    if (won) p.lossStreak = softAuto ? Math.max(0, (p.lossStreak | 0) - 1) : 0;
    // Playtest P0 #4: a 15s auto wipe counted as +1 (same as a 60s wipe) because the double-step
    // threshold was <10s — tuned for manual pace. Auto-mode fights end faster, so widen the
    // "this reads as a wall" threshold to <20s for auto. Manual untouched.
    else if (!this._voluntaryFlee) {
      const fastLoss = this.t < (this.autoMode ? 20 : 10);
      p.lossStreak = clamp((p.lossStreak | 0) + (fastLoss ? 2 : 1), 0, 6);
    }
    State.S.aiProfile = p;
  }

  // Tick ward timers for any fighter/enemy; Protect leaves a vulnerable window.
  // NOTE: shieldT (barrier) is ticked HERE too — it used to be decremented only in
  // the player-team loop, so ENEMY barriers never expired and stuck on forever
  // ("有些猫身上的防护罩一直都在"). Ticking it in the shared ward tick fixes both sides.
  tickWards(f, dt) {
    const oldShield=f.shieldT||0,oldProtect=f.protectT||0,oldReflect=f.reflectT||0;
    if(f.shieldT>0){
      f.shieldT=Math.max(0,f.shieldT-dt);
      if(f._wardRegenPct&&f.alive&&f.hp<f.maxhp)
        f.hp=Math.min(f.maxhp,f.hp+f.maxhp*f._wardRegenPct*dt);
    }
    if(f.shieldT<=0){
      f._wardReduction=null;f._wardRegenPct=0;f._wardRetaliateBurn=false;f._traitWardHP=0;
    }
    if (f.protectT > 0) { f.protectT = Math.max(0, f.protectT - dt); if (f.protectT === 0) { f.protectHits = 0; if (f._protectVuln) { f.vulnerableT = f._protectVuln; f._protectVuln = 0; } } }
    if(f.reflectT>0)f.reflectT=Math.max(0,f.reflectT-dt);
    if(f._flatWall){
      this.updateFlatWallPose(f,dt);
      f._flatWall.remaining=f.reflectT;
      f._flatWall.age+=dt;
      f._flatWall.hitAge=Math.max(0,(f._flatWall.hitAge||0)-dt);
      if(f.reflectT<=0||!f.alive)f._flatWall=null;
    }
    if(this.barrierWalls?.length)
      this.barrierWalls=this.barrierWalls.filter(w=>w.remaining>0&&w.owner?.alive);
    // One-time local dissolve on shield expiry; never spawn every frame.
    if(Number.isFinite(f.x)&&Number.isFinite(f.y)){
      if(oldShield>0&&f.shieldT===0)
        this.vfx.impactType?.(f.x,f.y+12,'wardFade',{color:'#a5d9ef'});
      if(oldProtect>0&&f.protectT===0)
        this.vfx.impactType?.(f.x,f.y+12,'wardFade',{color:'#9ccbb6'});
      if(oldReflect>0&&f.reflectT===0)
        this.vfx.impactType?.(f.x,f.y+12,'wardFade',{color:'#b4b9fb'});
    }
    if (f.rootT > 0) f.rootT = Math.max(0, f.rootT - dt);
    if (f.vulnerableT > 0) f.vulnerableT = Math.max(0, f.vulnerableT - dt);
  }

  // Tick DoT + soft-CC the ENEMY inflicted on a cat. Fair by design: damage-over-
  // time ticks, control tags only SLOW the cat (sets f.slowed) and weaken reduces
  // its damage — a cat is never fully locked out of acting.
  tickCatStatus(f, dt) {
    if (!f.status) { f.slowed = false; return; }
    const TAG = (window.Skills && Skills.TAG_INFO) || {};
    let slow = false, weak = false;
    for (const tg in f.status) {
      f.status[tg] -= dt;
      if (f.status[tg] <= 0) { delete f.status[tg]; f.tags = (f.tags || []).filter(t => t !== tg); continue; }
      const info = TAG[tg];
      if (!info) continue;
      if (info.dps) {
        const d = f.maxhp * info.dps * dt;
        // Hard bar A (supervisor day7 #1): fight 1's 1-HP floor covers status damage (bleed) as well as hurtMe.
        const hpFloor = (this.coach || this.firstBattleManual || this.readFight) && (this.team || []).includes(f) ? 1 : 0;   // rev 10: fight 3 too
        f.hp = Math.max(hpFloor, f.hp - d);
        if (Math.random() < dt * 3) this.vfx.text(f.x + (Math.random() * 16 - 8), f.y - 18, '-' + Math.max(1, Math.round(f.maxhp * info.dps)), info.color, 10);
        if (f.hp <= 0 && f.alive) this.onFaint(f);
      }
      if (tg === 'chill' || tg === 'bind' || tg === 'dizzy' || tg === 'shock') slow = true;  // soft-CC → slow
      if (info.dmgDealt) weak = true;                                                         // 虚弱 → 伤害减半
    }
    f.slowed = slow;
    f.weakened = weak;
  }

  skillQ(f, aim) {
    f = f || this.me(); if (f.cd.q > 0) return false;
    if (this.firstBattleManual && f === this.me()) return false;   // fight 1 teaches attack only (scorer C day8): no skills
    if (f._clawStagger > 0 || this.teamStaggered?.(f)) return false;
    if (aim == null) aim = (f === this.me()) ? this.aim : f._aim || 0;
    if (f === this.me()) this._coachUsedSkill = true;      // coach: step 3
    const sk = f.qSkill;
    if(sk&&(sk.kind==='heal'||sk.kind==='buff')){
      if(!this.castSupportSkill(f,sk,aim))return false;
      f.cd.q=sk.cd*(f.bond.cdReduction||1)*SKILL_CD_MULT;
      this.regularSkillAccent(f,sk.element||f.element,aim);
      this.markMoveSeen(f,sk);
      return true;
    }
    f.cd.q = (sk ? sk.cd : this.moves[1].cd) * (f.bond.cdReduction || 1) * SKILL_CD_MULT;
    const col = this.elemColor(sk ? sk.element : f.element);
    const pow = (sk ? sk.power : 1.35)*this.identityMul(f);
    // The starter Q fan is an actual damaging skill even before a named Q unlock.
    // Give it an ID so a successful hit participates in skill-driven poise break.
    const attack=sk||{id:'starterQFan',kind:'projectile',element:f.element,power:1.35,ultCost:0};
    this.castOffensiveSkill(f, aim, attack, pow, col);
    this.gainUlt(8);
    this.markMoveSeen(f,sk);
    // Suppress repeated action labels; they used to cover the health bars.
    return true;
  }

  // smallest signed angle between two headings
  angleDiff(a, b) { let d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; }
  // 近战范围攻击: an instant arc in front of the caster, hitting enemies within range
  meleeStrike(f, aim, skill, dmg, col) {
    // The actual close-contact hit cone remains unchanged. A single short,
    // three-brush rake now follows this geometry; remove the old duplicate
    // 170px crescent + extra pre-hit particle fan. Only real contact gets
    // impact accents through resolveHit and per-skill signatures.
    const RANGE = 64, ARC = .74;
    this.vfx.slash(f.x, f.y, aim, col, RANGE * (skill?.heavy ? 1 : .88), ARC,
      {heavy: !!skill?.heavy,element:skill?.element});
    let hit = false, dealtTotal = 0;
    for (const e of this.liveEnemies()) {
      const d = Math.hypot(e.x - f.x, e.y - f.y);
      if (d > RANGE + (e.r||18)*.65) continue;
      const ang = Math.atan2(e.y - f.y, e.x - f.x);
      if (Math.abs(this.angleDiff(ang, aim)) > ARC) continue;   // must be in the frontal arc
      const r = this.resolveHit(e, 'me', skill, dmg, e.x, e.y);  // melee can't be reflected (no proj)
      if (r.dealt > 0) { hit = true; dealtTotal += r.dealt; }
    }
    if (hit) this.shakeT = Math.max(this.shakeT, 0.1);
    // 藤蔓爪微调 lifesteal: a grass melee heals the caster a cut of damage it landed.
    const steal = skill && skill.lifesteal;
    if (steal && dealtTotal > 0 && f.alive) f.hp = Math.min(f.maxhp, f.hp + dealtTotal * steal);
  }

  // ---------------- offensive skill dispatch by KIND ----------------
  // Shared by skillQ/skillE (and reusable by enemy AI). Each kind has honest hit
  // geometry: projectile=flying fan, melee=arc, aoe=slow placed lob, dash=lunge,
  // chain=jump. Support kinds (heal/buff) are handled by the callers before this.
  castOffensiveSkill(f, aim, sk, pow, col, _nowind) {
    // Hard cast-cadence gate for close-range + heavy casts: refuse re-entry if
    // less than 1.0s has passed since the last close-range cast. Prevents
    // emberClaw (and friends) from chaining faster than the owner-asked 1.0s
    // min even when f.cd.q path is bypassed (crit refund, basic-slot mirror,
    // ally-AI re-entry). Basics and ranged are exempt.
    if (sk && !sk.isBasic && !_nowind &&
        (sk.heavy || ['melee','dash','pounce','leap'].includes(sk.kind))) {
      const last = f._lastCloseCastT || -99;
      if ((this.t - last) < 1.0) return;
    }
    if (this._debug) {
      this._dbgFiringCat = f;   // debug-log: who is actually firing this skill
      this._dbgCasterBreakdown = {
        casterDmg: f?.dmg || 0,
        casterPow: f?.cat?.stats?.pow || 0,
        casterAgi: f?.cat?.stats?.agi || 0,
        casterVit: f?.cat?.stats?.vit || 0,
        casterLv: f?.cat?.level || 0,
        skillPower: sk?.power || 0,
        powEffective: pow, // sk.power × outgoingBuffMult × (BASIC_SKILL_DMG_MULT × BASIC_POWER_MULT if basic)
        outgoingBuff: this.outgoingBuffMult(f),
        damageBoostT: f?.damageBoostT || 0,
        kneadStacks: f?.kneadStacks || 0,
        weakened: !!f?.weakened,
        bondDmgMul: f?.bond?.dmgMult || 1,
        dmgOutMult: f?._dmgOutMult || 1,
        affinity: f?.cat?.affinity || 0,
        isBasic: !!sk?.isBasic, kind: sk?.kind, element: sk?.element,
      };
    }
    this._lastSkillT = this.t;                 // stall-detector: player engaged a skill
    // Owner 2026-11-27 refactor Phase 2.0: generalized CastContext snapshot. Prior
    // code had two ad-hoc stashes (sk._castMouse for desktop-manual, sk._castTarget
    // for AOE). All kind-handlers (lobAoe, leapSlam, castUmbralBarrage, meteor
    // telegraph in tickPendingCasts) that need to freeze a landing point now read
    // sk._cast.{target,mouse,ray240,aim} uniformly. Legacy sk._castMouse +
    // sk._castTarget remain as aliases this release (test harness greps for them).
    if (sk) this.snapshotCast(f, sk, aim);
    // Owner 2026-11-26 "为什么寒冰爪没打到" — log every ATTEMPT so you can tell cast-never-fired
    // from cast-missed. Enemy also routes through castOffensive at times, so tag by firing side.
    if (this._debug && this._dbgLog && sk) {
      const nameOf = x => (x?.cat && window.State?.catName?.(x.cat)) || x?.sp?.name || x?.sp?.id || x?.cat?.species || '?';
      const isAlly = this.team && this.team.includes(f);
      const nearest = isAlly ? (this.liveEnemies?.()?.[0] || null) : (this.team?.find(c=>c.alive) || null);
      const dist = nearest ? Math.hypot(nearest.x - f.x, nearest.y - f.y) : -1;
      this._dbgLog.push({
        t: +this.t.toFixed(2),
        who: (isAlly?'ALLY:':'WILD:') + nameOf(f) + ' CAST ' + (sk.id || sk.name || '?'),
        attacker: (isAlly?'ALLY:':'WILD:') + nameOf(f), target: '(attempt)',
        skill: (sk.id || sk.name || '?') + '[attempt]',
        kind: sk.kind || '-', element: sk.element || '-',
        raw: '-', dealt: '-', final: '-', elemMult: '-', reactMult: '-', postMult: '-', total: '-',
        tier: '-', atkLv:'-', atkDmg:'-', atkStats:'-', skPow:'-', powEff:'-', outBuff:'-',
        boostT:'-', knead:'-', weak:'-', bond:'-', trait: '-', aff:'-',
        comboBonus:'-', comboEffect:'-', conductive:'-', basicTagMul:'-', basicNTags:'-',
        tgtTags:'-', tgtStatus:'-',
        hadShield:'-', shieldRed:'-', hadProtect:'-', hadReflect:'-', vulnFlat:'-',
        lvlSup:'-', lvlSuppress: '-', vulnB:'-', comboB:'-', execB:'-', closeB:'-',
        staggerT:'-', hpFrac:'-', sumBonus:'-', combo: '-',
        tgtHp: nearest ? ('dist='+Math.round(dist)+' facing_aim='+aim.toFixed(2)) : 'no-target',
      });
    }
    // WIND-UP (前摇): heavy skills charge for sk.windup seconds before firing — a
    // brief commit that roots the caster and shows a growing charge ring, so big
    // moves have weight and can be read/punished (mirrors enemy telegraph).
    if (sk && sk.windup && !_nowind) {
      this.pendingCasts = this.pendingCasts || [];
      f._castRoot = sk.windup;
      this.pendingCasts.push({ f, aim, sk, pow, col, t: sk.windup, max: sk.windup });
      window.MorrowwishAudio?.effect?.('charge');
      return;
    }
    // V4 A11 recursion guard: stamp a per-cast unique id so multi-hit / pulse
    // / salvo skills (tidalPulse, boltSwarm, arcanePulse, sporeBloom-grow,
    // crescentFan) can be dedup'd by trait handlers that currently fire once
    // per HIT. Consumers in traits.js keep a per-cat `_lastTraitCastUid`
    // per-trait to short-circuit the 2nd..Nth hit of the same cast.
    this._castUidCounter = (this._castUidCounter || 0) + 1;
    sk={...sk,_traitCaster:f,_castUid:this._castUidCounter};
    if(!sk.isBasic)window.CatTraits?.emit('onSkillCast',{battle:this,cat:f,skill:sk});
    if(sk.heavy)pow*=f._heavyBonus||1;
    pow*=sk._traitPower||1;
    // 后遗症 (post-cast recovery): skill casts leave the caster briefly sluggish.
    // 2026-11-28 owner caught: earlier fix A used `_castSlow` which is ONLY a
    // movespeed slow (battle.js:3857 `m *= 0.5`). It did NOT gate the next cast.
    // Live log showed emberClaw hitting at t=16.00 and t=17.07 — 1.07s apart —
    // because f.cd.q (2.64s after SKILL_CD_MULT) was being bypassed somewhere.
    // Add a REAL cast-cadence gate independent of f.cd.q: track _lastCloseCastT
    // on heavy/melee/dash/pounce/leap casts and refuse the same category if less
    // than 1.0s elapsed. This is a floor, not a cap — the slot's own cd still
    // applies for longer-cd skills.
    if (sk && sk.castSlow) f._castSlow = sk.castSlow;
    else if (sk && !sk.isBasic &&
             (sk.heavy || ['melee','dash','pounce','leap'].includes(sk.kind)))
      f._castSlow = Math.max(f._castSlow || 0, 1.0);
    if (sk && !sk.isBasic &&
        (sk.heavy || ['melee','dash','pounce','leap'].includes(sk.kind)))
      f._lastCloseCastT = this.t;
    const kind = sk ? sk.kind : 'projectile';
    // Close-range claws have a single painted brush: do not add a second
    // rotating circular elemental cast badge over the kitten's head.
    if((sk?.ultCost||0)===0&&kind!=='melee'&&!['waterJet','magneticField','shadowTendrils','arcanePulse'].includes(sk.id))
      this.regularSkillAccent(f,sk?.element||f.element,aim,!!sk?.isBasic);
    // Skill IDs select 39 different local silhouettes; generic element accents
    // remain as a subtle baseline and projectile mechanics are untouched.
    window.CatBondSkillFX?.cast(this,f,sk,aim);
    // Unique elemental timbre and skill-ID cadence. Strong AoE/dash skills
    // gain a low impact layer; actual ultimates get the heaviest accent.
    const soundPower=sk?.ultCost>0?3:(sk?.windup>=.35||Number(pow)>1.6?2:1);
    const played=window.MorrowwishAudio?.skillSignature?.(
      sk?.id||sk?.name,f.element||sk?.element,soundPower);
    if(!played)window.MorrowwishAudio?.effect?.(
      kind==='melee'?'combat_claw':
      kind==='projectile'?'combat_projectile':
      ['dash','leap'].includes(kind)?'combat_dash':
      ['beam','chain'].includes(kind)?'combat_beam':'combat_magic'
    );
    if (kind === 'melee') {
      // Owner: 近战技能伤害有点低. Compared to its peers melee had the WORST tradeoff — same gap-close
      // cost as dash/leap but weaker payoff (×1.4 vs dash ×1.5, leap ×1.7, pounce ×1.5), AND no
      // built-in mobility/i-frame to earn the risk. Raise to ×1.6 so standing-still melee pays
      // the same as a dash (which still gets its gap-close + iframe) but stays below leap/pounce
      // which also pack range. Per-skill `power` already compensates heavy claws (veteranStrike
      // 2.3, cometClaw 2.25) so this bumps standard claws (emberClaw 1.3, thornCoil 1.1,
      // shadowSwipe 1.35) by a modest ~14% without trivializing anything.
      this.meleeStrike(f, aim, sk, f.dmg * pow * 1.6, col);
    } else if(sk.id==='magneticField'){
      this.castMagneticField(f,aim,sk,f.dmg*pow,col,'me');
    } else if(sk.id==='arcanePulse'){
      this.castUmbralBarrage(f,aim,sk,f.dmg*pow,col,'me');
    } else if (kind === 'aoe') {
      this.lobAoe(f, aim, sk, f.dmg * pow, col);
    } else if (kind === 'dash') {
      this.dashCallout(f,col);
      this.dashLunge(f, aim, sk, f.dmg * pow * 1.5, col);
    } else if (kind === 'leap') {
      this.leapSlam(f, aim, sk, f.dmg * pow * 1.7, col);
    } else if (kind === 'pounce') {
      this.flyingPounce(f, aim, sk, f.dmg * pow * 1.5, col);
    } else if (kind === 'chain') {
      this.chainBolt(f, aim, sk, f.dmg * pow, col);
    } else if (kind === 'beam') {
      this.castBeam(f, aim, sk, f.dmg * pow, col);
    } else if (sk && sk.shots > 1) {
      // MULTI-SHOT (弹幕/追踪弹群): fire sk.shots projectiles in a spread. Straight when no
      // homing; tracking when sk.homing is set. Per-pellet power is already low in the skill data
      // so the volley SUM stays modest. Shared single-target budget so a fan can't multi-hit a
      // wide/hugging enemy for shots× power. Player + enemy both reach this path (same skill data).
      this.castVolley(f, aim, sk, f.dmg * pow, col, 'me');
    } else if (!this.castDistinctProjectile(f, sk, aim, col, f.dmg * pow)) {
      // Owner's per-skill elemental geometry (lances/fireball/hex/etc.) takes
      // priority; fall back to a directional projectile fan for plain skills.
      // Shared per-cast single-target budget: a five-pellet fan must not
      // accidentally deal 5x power to a wide/hugging enemy.
      const volley={hitsByEnemy:new Map(),maxHitsPerEnemy:1};
      for(let i=-2;i<=2;i++){
        const pellet=this.spawnProj(f.x,f.y,aim+i*.18,f.projSpeed*.8,
          f.dmg*pow,'me',col,7,'fur',sk);
        pellet._volley=volley;
      }
      this.vfx.muzzle(f.x, f.y, aim, col);
      this.vfx.burst(f.x, f.y, { count: 10, color: col, angle: aim, spread: 1.4, speed: 160, life: 0.35 });
    }
  }

  // MULTI-SHOT VOLLEY (弹幕/追踪弹群) — fire sk.shots projectiles in a spread fan around `aim`.
  // Straight darts by default; if sk.homing is set each pellet tracks the target (spawnProj reads
  // skill.homing). All pellets SHARE one per-cast single-target budget so a fan can't deal
  // shots×power to one hugging enemy. `dmg` is already f.dmg*pow for one pellet. owner = 'me'|'wild'.
  // This is the SINGLE path both the player skill and the enemy barrage delivery fire through.
  castVolley(f, aim, sk, dmg, col, owner='me') {
    const n = Math.max(2, Math.min(9, sk.shots || 5));
    const spread = sk.spread || 0.24;
    const spd = (f.projSpeed || 300) * (sk.homing ? 0.5 : 0.92);
    const life = sk.maxProjLife || (sk.homing ? 2.4 : 1.1);
    // PER-SKILL PROJECTILE SPRITE (owner 2026-11-26 — "敌人的攻击效果怎么还是箭头"):
    // Pick the sprite kind from the skill's identity so each cat's volley reads as its
    // authored move instead of a generic 'ball'. Player-side skills already use explicit
    // spawnProj sprite kinds (fireball/hex/leaf/lightningOrb). This mirrors that for
    // volley casts (used by both player barrages AND enemy castEnemySkill).
    let kindSprite;
    if (sk.homing) {
      kindSprite = sk.element === 'elec' ? 'lightningOrb' : 'orb';
    } else if (sk.id === 'fireballMeow' || sk.id === 'meteor') kindSprite = 'fireball';
    else if (sk.id === 'hex' || sk.id === 'voidMaw') kindSprite = 'hex';
    else if (sk.id === 'leafDart' || sk.id === 'homingSeed') kindSprite = 'leaf';
    else if (sk.id === 'lightningOrb' || sk.id === 'boltArc' || sk.id === 'thunderYowl' ||
             sk.id === 'thunderStream') kindSprite = 'lightningOrb';
    else if (sk.element === 'fire') kindSprite = 'fireball';
    else if (sk.element === 'elec') kindSprite = 'lightningOrb';
    else if (sk.element === 'grass') kindSprite = 'leaf';
    else if (sk.element === 'dark') kindSprite = 'hex';
    else kindSprite = 'ball';
    // Single-target budget: a straight fan may land up to 2 pellets on one enemy (so against a lone
    // wild it isn't strictly worse than a plain bolt — the old 1-hit cap made 弹幕 a trap), while a
    // homing swarm lets EVERY pellet connect (its low per-pellet power is the balance lever, not a
    // hit cap — all pellets chase the same target so a 1-cap made it ~4× worse than a bolt). Spread
    // across multiple enemies is unchanged (each enemy tracked separately).
    // Owner 2026-11-26: non-homing straight volley compressed to 1 hit/target —
    // a 5-pellet fan should spread damage across enemies, not flatten one cat.
    const perEnemyCap = sk.homing ? (sk.shots || 4) : 1;
    const volley = { hitsByEnemy: new Map(), maxHitsPerEnemy: perEnemyCap };
    const ex = f.x + Math.cos(aim)*20, ey = f.y + Math.sin(aim)*20;
    for (let i = 0; i < n; i++) {
      const off = (i - (n-1)/2) * spread;
      const p = this.spawnProj(ex, ey, aim + off, spd, dmg, owner, col, sk.homing?11:6, kindSprite, sk, life);
      if (p) p._volley = volley;
    }
    this.vfx.muzzle(ex, ey, aim, col);
    this.vfx.burst(ex, ey, { count: 8, color: col, angle: aim, spread: spread*n+0.3, speed: 150, life: 0.3 });
  }

  // Placed AOE: a slow projectile lobbed toward a target POINT; on arrival it
  // bursts into a circle and only enemies inside the circle are hit. Desktop aims
  // at the cursor; mobile/AI at the locked/nearest enemy. Telegraphed by a ground
  // ring that travels with it, so it stays dodgeable (leave the circle).
  lobAoe(f, aim, sk, dmg, col) {
    const R = 86;                                   // burst radius
    // Owner 2026-11-27 Phase 2.1: landing point is sk._cast.{target|mouse|ray240}.
    // snapshotCast froze it at press time; no live reads of this.game.mouse or
    // lockedEnemy here anymore. First non-null wins.
    const c = sk?._cast || {};
    const pt = c.target || c.mouse || c.ray240 || { x: f.x + Math.cos(aim) * 240, y: f.y + Math.sin(aim) * 240 };
    const tx = pt.x, ty = pt.y;
    const ang = Math.atan2(ty - f.y, tx - f.x), dist = Math.hypot(tx - f.x, ty - f.y);
    const speed = 300;                              // deliberately slow → readable/dodgeable
    this.spawnProj(f.x, f.y, ang, speed, dmg, 'me', col, 9, 'orb', sk, dist / speed + 0.02);
    const p = this.projectiles[this.projectiles.length - 1];
    p.burst = { r: R, dmg, skill: sk, col, tx, ty };  // consumed by burstAt() on expiry
    // Meteor's visual descent must remain readable even when cast point-blank.
    // Keep one damage event at the original target/radius; use at least .72s of flight.
    if(sk?.id==='meteor'){
      p.life=p.maxLife=Math.max(.72,p.life);p.x=tx;p.y=ty;p.vx=0;p.vy=0;
    }
    this.vfx.muzzle(f.x, f.y, ang, col);
  }

  // Ground-locked artillery: each ball has its own launch/flight/impact clock.
  // Owner 2026-11-29 "噩梦还是在乱扔": a prior lead-aim attempt (e662cf22) read
  // tgt.vx/vy, but fighter/enemy entities don't carry velocity fields — only
  // projectiles do — so the lead was always 0 and the fix was a no-op.
  // New approach: each shot stores a TARGET REFERENCE + lob offset vector and
  // RE-AIMS at LAUNCH (not cast). Shot 1 launches immediately; shots 2/3 launch
  // 0.42s / 0.84s later, at which point they read the target's CURRENT position
  // (not the cast-time snapshot). Only the per-shot 0.76s flight time matters
  // for accuracy — shrinking the "target has drifted" window from 1.6s → 0.76s.
  // Still a fixed arc per the "落点固定，不追踪" desc — no mid-flight steering,
  // the landing point is fixed once the shot LAUNCHES (not when the 3-salvo
  // CAST started). Natural reading: "each shell is aimed when it leaves the gun".
  castUmbralBarrage(f,aim,sk,dmg,col,side='me',target=null){
    const reach=sk.reach||340;
    let tgt=target;
    if(!tgt&&side==='me'){
      const c=sk?._cast;
      // Owner 2026-11-29: ally auto-casts used to default to this.lockedEnemy()
      // (the PLAYER's lock, not the ally's target). An ally far from the player's
      // locked enemy would lob at a target it couldn't reach. Prefer the CASTER's
      // nearest enemy when the player's lock is different-or-missing — matches
      // what the auto-planner's prismBeam/hex paths do (they consume aim from the
      // ally's own smartAutoAction target). lockedEnemy still wins when f IS the
      // player cat (its own nearest == its own lock in that case).
      tgt = (c && (c.target || c.mouse))
        || (f === this.me?.() ? this.lockedEnemy?.() : null)
        || this.nearestEnemy(f.x,f.y);
    }
    const shots=sk.lobCount||3,gap=sk.lobGap||.42,flight=sk.lobFlight||.76;
    this._umbralLobs??=[];
    for(let i=0;i<shots;i++){
      const offset=i===0?0:(i%2?1:-1)*(sk.lobSpread||24)*Math.ceil(i/2);
      // Store the TARGET REFERENCE + the sideways offset for this shot. The
      // final (tx,ty) is computed at LAUNCH time in launchUmbralLob by reading
      // tgt.x/tgt.y fresh. Fallback aim (no target) locks to the cast-time ray.
      const b={caster:f,owner:side,skill:{...sk,_traitCaster:side==='me'?f:null},dmg,col,r:sk.lobRadius||46,
        wait:i*gap,flight,age:0,launched:false,index:i,
        // Re-aim data: _tgt = live target ref; _offset = sideways perp-displacement;
        // _fallbackAim = angle to use if tgt is lost/dead by launch time.
        _tgt:tgt||null, _offset:offset, _fallbackAim:aim, _reach:reach};
      if(i===0)this.launchUmbralLob(b);
      this._umbralLobs.push(b);
    }
  }
  launchUmbralLob(b){
    const f=b.caster, reach=b._reach||340, offset=b._offset||0;
    // Re-aim at LAUNCH: read target's CURRENT position (not cast-time). If target
    // is dead/null, fall back to the cast-time aim ray + reach.
    const tgt=b._tgt;
    const haveTarget = tgt && (tgt.alive!==false);
    let aimX,aimY;
    if(haveTarget){ aimX=tgt.x; aimY=tgt.y; }
    else {
      const a=b._fallbackAim||0;
      aimX=f.x+Math.cos(a)*reach; aimY=f.y+Math.sin(a)*reach;
    }
    let dx=aimX-f.x, dy=aimY-f.y;
    const dist=Math.hypot(dx,dy)||1, scale=Math.min(1,reach/dist); dx*=scale; dy*=scale;
    const nx=dist>1?-dy/(Math.hypot(dx,dy)||1):-Math.sin(b._fallbackAim||0);
    const ny=dist>1?dx/(Math.hypot(dx,dy)||1):Math.cos(b._fallbackAim||0);
    let ox=dx+nx*offset, oy=dy+ny*offset;
    const l=Math.hypot(ox,oy)||1, k=Math.min(1,reach/l); ox*=k; oy*=k;
    b.tx=clamp(f.x+ox,BATTLE_MARGIN.side,this.W-BATTLE_MARGIN.side);
    b.ty=clamp(f.y+oy,this.topMargin,this.H-this.bottomMargin);
    // Launch origin: in-flight tracking re-applies the reach cap from here.
    b.ox=f.x;b.oy=f.y;
    const angle=Math.atan2(b.ty-f.y,b.tx-f.x);
    b.sx=f.x+Math.cos(angle)*16;b.sy=f.y+Math.sin(angle)*16;
    b.height=66+Math.min(42,Math.hypot(b.tx-b.sx,b.ty-b.sy)*.13);
    b.launched=true;
    this.vfx.muzzle?.(b.sx,b.sy,angle,b.col);
  }
  tickUmbralLobs(dt){
    if(!this._umbralLobs?.length||!(dt>0))return;
    const keep=[];
    for(const b of this._umbralLobs){
      let step=dt;
      if(!b.launched){
        if(!b.caster?.alive)continue;
        if(b.wait>step){b.wait-=step;keep.push(b);continue;}
        step-=b.wait;b.wait=0;this.launchUmbralLob(b);
      }
      b.age+=step;
      // Owner 2026-11-29 "你这个aoe 预瞄的位置也差了太多了": pre-fix the landing
      // point was baked in at launch and the target drifted ~228px during the
      // 0.76s flight (at 300 px/s). Re-bend b.tx/b.ty TOWARD the live target
      // each frame — magnetic ground-tracking. Modeled on crescentFan's pattern
      // (release-time re-aim) but applied to a ground-locked AoE. The lob's
      // visual drifts smoothly toward the target rather than snapping, and
      // only bends by ~50% of the remaining distance per tick (soft tracking).
      // This VIOLATES the strict "落点固定" desc — the lob now does weakly
      // track. Updated the desc line in skills.js in the matching commit.
      const tgt=b._tgt;
      if(tgt && tgt.alive!==false && b.age+1e-8<b.flight){
        // Owner 2026-11-29 "打得十万八千里": prior rate 1.4 only closed ~65% of a
        // 228px drift over 0.76s flight → still missed by ~80px (outside the 65px
        // radius). Bumped to 6.0 — closes ~99% of drift inside the flight window.
        // Feels like strong magnetic lock during the arc, consistent with the
        // new desc "飞行途中轻度磁吸锁定目标". Effectively the lob tracks.
        const trackRate=6.0;
        const k=Math.min(1,step*trackRate);
        b.tx += (tgt.x - b.tx) * k;
        b.ty += (tgt.y - b.ty) * k;
        // Tracking may follow the target, but never past the skill's reach from the
        // launch origin or off the battle arena, the same bounds launchUmbralLob uses.
        const rx=b.tx-b.ox, ry=b.ty-b.oy, rd=Math.hypot(rx,ry), cap=b._reach||340;
        if(rd>cap){b.tx=b.ox+rx*cap/rd;b.ty=b.oy+ry*cap/rd;}
        b.tx=clamp(b.tx,BATTLE_MARGIN.side,this.W-BATTLE_MARGIN.side);
        b.ty=clamp(b.ty,this.topMargin,this.H-this.bottomMargin);
      }
      if(b.age+1e-8<b.flight){keep.push(b);continue;}
      this.impactUmbralLob(b);
    }
    this._umbralLobs=keep;
  }
  impactUmbralLob(b){
    // The displayed ground circle IS the damage circle; no homing or extra invisible splash.
    this.skillStrokes.push({kind:'signatureHit',skillId:'arcanePulse',umbralGround:true,x:b.tx,y:b.ty,r:b.r,index:b.index,life:.62,max:.62});
    const targets=b.owner==='me'?this.liveEnemies():this.team.filter(f=>f.alive);
    for(const target of targets){
      if(Math.hypot(target.x-b.tx,target.y-b.ty)<=b.r)
        this.resolveHit(target,b.owner,b.skill,b.dmg,b.tx,b.ty);
    }
    this.shakeT=Math.max(this.shakeT||0,this.game?.isTouch?.045:.075);
    window.MorrowwishAudio?.effect?.('combat_magic');
  }

  // Detonate a lobbed AOE at its landing point: everyone inside R takes the hit.
  burstAt(p) {
    const b = p.burst; if (!b) return;
    if(b.skill?.id==='meteor')window.CatBondSkillFX?.meteorImpact(this,b);
    const side = p.owner === 'wild' ? 'wild' : 'me';
    // DEBUG: tell me-whether-meteor-reached-the-ground (zero-victim = ring dropped
    // but no enemy in b.r). Owner found meteor rows missing from the damage log —
    // this proves cast→flight→burst arrived even when no enemy was inside the disc.
    if (this._debug && this._dbgLog && b.skill) {
      const victims = side === 'me'
        ? this.liveEnemies().filter(e => Math.hypot(e.x - b.tx, e.y - b.ty) <= b.r).length
        : this.team.filter(t => t.alive && Math.hypot(t.x - b.tx, t.y - b.ty) <= b.r).length;
      this._dbgLog.push({
        t: +this.t.toFixed(2),
        who: '*** ' + (side==='me'?'ALLY':'WILD') + ' AOE BURST ' + (b.skill.id||b.skill.name||'?') + ' lands('+Math.round(b.tx)+','+Math.round(b.ty)+') victims='+victims,
        attacker:'(burst)', target:'(burst)', skill:(b.skill.id||b.skill.name||'?')+'[burst]',
        kind: b.skill.kind || '-', element: b.skill.element || '-',
        raw: Math.round(b.dmg), dealt: '-', final: '-', elemMult: '-', reactMult: '-', postMult: '-', total: '-',
        tier: '-', atkLv:'-', atkDmg:'-', atkStats:'-', skPow:'-', powEff:'-', outBuff:'-',
        boostT:'-', knead:'-', weak:'-', bond:'-', trait: '-', aff:'-',
        comboBonus:'-', comboEffect:'-', conductive:'-', basicTagMul:'-', basicNTags:'-',
        tgtTags:'-', tgtStatus:'-',
        hadShield:'-', shieldRed:'-', hadProtect:'-', hadReflect:'-', vulnFlat:'-',
        lvlSup:'-', lvlSuppress: '-', vulnB:'-', comboB:'-', execB:'-', closeB:'-',
        staggerT:'-', hpFrac:'-', sumBonus:'-', combo: '-',
        tgtHp: 'r='+b.r+' victims='+victims,
      });
    }
    this.vfx.shockwave(b.tx, b.ty, b.col);
    this.vfx.ring(b.tx, b.ty, { r0: 12, vr: b.r * 6, life: 0.4, color: b.col, width: 7 });
    this.vfx.burst(b.tx, b.ty, { count: this.game.isTouch ? 12 : 22, color: b.col, speed: 240, life: 0.5, r: 4 });
    if (side === 'me') {
      for (const e of this.liveEnemies()) if (Math.hypot(e.x - b.tx, e.y - b.ty) <= b.r) this.resolveHit(e, 'me', b.skill, b.dmg, e.x, e.y,p);
    } else {
      for (const tf of this.team) if (tf.alive && Math.hypot(tf.x - b.tx, tf.y - b.ty) <= b.r) this.resolveHit(tf, 'wild', b.skill, b.dmg, tf.x, tf.y);
    }
    this.shakeT = Math.max(this.shakeT, this.game.isTouch ? 0.08 : 0.14);
    // TERRAFORMER: a lob skill flagged with `field` leaves a lingering elemental
    // ground zone where it landed — anyone standing in it keeps getting its tag,
    // and the zone can be DETONATED by a reacting element for a big combo.
    const sk = b.skill;
    if (sk && sk.field) this.spawnField(b.tx, b.ty, b.r * 0.95, sk.field, this.elemColor(sk.element), side, sk);
  }
  // Create / refresh a lingering elemental field. element = the field's reaction
  // element (what it reacts WITH); tag = the status it drips onto units inside.
  spawnField(x, y, r, spec, col, side, sk) {
    this.fields.push({
      x, y, r, side: side || 'me', col,
      element: spec.element || sk?.element,      // what this field IS (fire/water/elec…)
      tag: spec.tag,                             // status it drips to units standing inside
      dps: spec.dps || 0,                        // optional small ground damage
      t: spec.life || 5, max: spec.life || 5, _drip: 0, skill: sk || null,_traitCaster:sk?._traitCaster||null,
    });
  }
  // Tick fields: drip tags/damage to units inside; check for a reacting projectile
  // passing through to DETONATE (field element + reactor element → combo over all inside).

  // Magnetic polarity: two fixed poles define the same narrow capsule for
  // damage, pull and rendering. No invisible circular hit area.
  castMagneticField(f,aim,sk,dmg,col,side){
    const reach=sk.reach||220,half=66;
    const cx=f.x+Math.cos(aim)*reach,cy=f.y+Math.sin(aim)*reach;
    const edge=(x,y)=>({x:clamp(x,BATTLE_MARGIN.side,this.W-BATTLE_MARGIN.side),y:clamp(y,this.topMargin,this.H-this.bottomMargin)});
    const a=edge(cx-Math.sin(aim)*half,cy+Math.cos(aim)*half);
    const b=edge(cx+Math.sin(aim)*half,cy-Math.cos(aim)*half);
    if(Math.hypot(a.x-b.x,a.y-b.y)<24)return;
    this.fields.push({kind:'magneticField',x:(a.x+b.x)/2,y:(a.y+b.y)/2,a,b,r:22,
      side,col,element:'elec',t:4,max:4,_drip:0,skill:sk,
      _traitCaster:side==='me'?f:null,damage:dmg});
  }
  tickMagneticField(fld,targets,dt){
    const a=fld.a,b=fld.b,dx=b.x-a.x,dy=b.y-a.y,L2=dx*dx+dy*dy||1;
    const live=targets.filter(u=>u.alive);
    for(const u of live){
      const t=Math.max(0,Math.min(1,((u.x-a.x)*dx+(u.y-a.y)*dy)/L2));
      const px=a.x+dx*t,py=a.y+dy*t,dist=Math.hypot(u.x-px,u.y-py);
      if(dist>fld.r+(u.r||18)*.5||(u.inv||0)>0||(u.dashT||0)>0||(u._leapT||0)>0)continue;
      const d=Math.min(dist,38*dt);
      if(dist>.1){u.x+=(px-u.x)/dist*d;u.y+=(py-u.y)/dist*d;}
    }
    while(fld._drip>=.5){
      fld._drip-=.5;
      for(const u of live){
        if(!u.alive||this.pointToSeg(u.x,u.y,a.x,a.y,b.x,b.y)>fld.r+(u.r||18)*.5)continue;
        this.resolveHit(u,fld.side,{...fld.skill,isChanneledTick:true,_poiseSource:fld,_traitCaster:fld._traitCaster},fld.damage*.5,u.x,u.y);
      }
    }
  }
  tickFields(dt) {
    if (!this.fields.length) return;
    const REACT = { water: 'elec', elec: 'water', fire: 'grass', grass: 'fire', dark: 'light', light: 'dark' };
    for (const fld of this.fields) {
      const fieldDt=Math.max(0,Math.min(dt,fld.t));
      fld.t -= dt; fld._drip += fld.kind==='magneticField'?fieldDt:dt;
      const targets = fld.side === 'me' ? this.liveEnemies() : this.team.filter(t => t.alive);
      if(fld.kind==='magneticField'){this.tickMagneticField(fld,targets,fieldDt);continue;}
      // drip the field's status + tiny damage ~3x/sec to anyone standing inside
      if (fld._drip >= 0.33) {
        fld._drip = 0;
        for (const u of targets) {
          if (Math.hypot(u.x - fld.x, u.y - fld.y) > fld.r) continue;
          if (fld.tag) { u.tags = u.tags || []; u.status = u.status || {}; if (!u.tags.includes(fld.tag)) u.tags.push(fld.tag);
            // Field re-applies its tag while you stand in it, but only tops up to a SHORT window
            // (not the full ttl) so it isn't a permanent debuff zone — walk out and the slow/soak
            // lapses in ~1s instead of a fresh 5s. Keeps the "stand in the tide = soaked" read
            // without a free perma-slow. (Challenger fix: tidePool was re-arming full ttl 3×/s.)
            // NOTE: this cap is GLOBAL to all fields — it also shortens the grass ult 万木丛生's
            // in-field bind residual (was its tag ttl, now ~1s). Intended: no field should be a
            // permanent debuff zone; the brief in-zone top-up still reads as "stand in it = afflicted".
            u.status[fld.tag] = Math.max(u.status[fld.tag] || 0, 1.0); }
          if (fld.dps && fld.side === 'me') this.hurtEnemy(u, u.maxhp * fld.dps * 0.33, u.x, u.y, true);
        }
      }
      // DETONATION: a friendly projectile of the reacting element flying through the
      // field ignites it — every unit inside takes a combo burst, field consumed.
      if (fld.side === 'me') {
        const want = REACT[fld.element];
        for (const p of this.projectiles) {
          if (p.owner !== 'me' || p.burst) continue;
          const pel = (p.skill && p.skill.element) || p.element;
          if (pel !== want) continue;
          if (Math.hypot(p.x - fld.x, p.y - fld.y) > fld.r) continue;
          this.detonateField(fld, p); fld.t = 0; break;
        }
      }
    }
    for(const field of this.fields)if(field.t<=0&&field._traitCaster?.alive)window.CatTraits?.emit('onFieldExpired',{battle:this,cat:field._traitCaster,field});
    this.fields = this.fields.filter(f => f.t > 0);
  }
  detonateField(fld, proj) {
    const col = '#fff';
    this.vfx.shockwave(fld.x, fld.y, fld.col);
    this.vfx.ring(fld.x, fld.y, { r0: 10, vr: fld.r * 7, life: 0.5, color: fld.col, width: 8 });
    this.vfx.ring(fld.x, fld.y, { r0: 20, vr: fld.r * 5, life: 0.4, color: col, width: 3 });
    this.shakeT = Math.max(this.shakeT, 0.25); this.hitstop = Math.max(this.hitstop, 0.07);
    const en = window.MorrowwishI18n?.get?.() !== 'zh';
    this.vfx.text(fld.x, fld.y - 40, en ? 'REACTION!' : '元素反应!', '#ffd36b', 16);
    window.MorrowwishAudio?.effect?.('crash');
    const dmg = (proj?.dmg || 20) * 2.2;                 // big reaction payoff
    for (const e of this.liveEnemies()) {
      if (Math.hypot(e.x - fld.x, e.y - fld.y) > fld.r) continue;
      this.resolveHit(e, 'me', { element: fld.element }, dmg, e.x, e.y);
      // chain-lightning look when the reaction is electric
      if (fld.element === 'elec' || (proj?.skill?.element) === 'elec') this.vfx.beam(fld.x, fld.y, e.x, e.y, fld.col);
    }
  }
  // Dash lunge: the caster leaps along aim; enemies crossed along the lunge line
  // are struck once. A gap-closer, not a ranged poke.
  dashLunge(f, aim, sk, dmg, col) {
    // A DASH IS PHYSICAL MOVEMENT. Damage only on real contact during tick.
    // Never draw the old 190px laser or pre-hit every enemy on its segment.
    // 元素冲刺微调: stealthFrames (dark) = longer i-frames through the dash; knockMul
    // (water) = heavier shove on contact (read in the contact-knockback at tick time).
    f.dashT=.24;f.inv=sk&&sk.stealthFrames?.5:.28;f.pounce=true;f._dashAim=aim;
    // Gap-closer travel must actually REACH a ranged kiter (who holds ~200px, enemyRangeBand max
    // ~248). The old 120px lunge fell 30–80px short every time, so a melee frontliner could never
    // stick to a kiting enemy ("突不到敌人"). 175px closes that gap in one dash.
    f._dashReach=175;f._dashTravel=0;f._pounceSkill=sk;f._pounceDmg=dmg;f._dashKnockMul=(sk&&sk.knockMul)||1;
    this.vfx.trail(f.x,f.y,col,9);
    this.vfx.burst(f.x,f.y,{count:8,color:col,angle:aim+Math.PI,
      spread:.7,speed:110,life:.24,r:2});
  }
  // 泰山压顶 — LEAP SLAM: the cat springs into the air (brief i-frames, rooted-in-
  // flight) and crashes down on a target point for a punchy small-radius AOE that
  // staggers everyone caught under it. A committed, readable mid-range gap-closer:
  // the arc telegraphs where it lands, so it rewards good spacing, not spam.
  leapSlam(f, aim, sk, dmg, col) {
    // Owner 2026-11-27 Phase 2.3: leap landing reads sk._cast — target|mouse|aim-ray.
    // No more live this.game.mouse reads during auto-mode or windup resume.
    const c = sk?._cast || {};
    const pt = c.target || c.mouse || { x: f.x + Math.cos(aim) * 190, y: f.y + Math.sin(aim) * 190 };
    let tx = pt.x, ty = pt.y;
    // cap leap range so it stays a reach, not a teleport — but long enough to reach a ranged
    // kiter's ~200px standoff (泰山压顶 is a committed mid-range gap-closer, not a short hop).
    const d = Math.hypot(tx - f.x, ty - f.y), max = 215;
    if (d > max) { const a = Math.atan2(ty - f.y, tx - f.x); tx = f.x + Math.cos(a) * max; ty = f.y + Math.sin(a) * max; }
    f._leapT = 0.44; f._leapMax = 0.44; f._leapFrom = { x: f.x, y: f.y }; f._leapTo = { x: tx, y: ty };
    f._leapSkill = sk; f._leapDmg = dmg; f._leapCol = col; f.inv = 0.46; f._leapR = 54;
    this.vfx.ring(tx, ty, { r0: f._leapR, vr: -120, life: 0.44, color: col, width: 3 });   // shrinking target reticle
    window.MorrowwishAudio?.effect?.('charge');
  }
  // Zero poise is the sole recovery trigger. Vulnerability lasts for the
  // stagger window; only then does gradual refilling begin.
  // A partially depleted gauge never regenerates automatically.
  triggerStagger(e,seconds=3) {
    if (!e || !e.alive) return;
    e.poise=0;
    e.poiseRecovering=true;
    e.poiseComboHits=0;e.poiseLastHitAt=-99;
    e.staggerT=Math.max(e.staggerT||0,seconds);
    // A STAGGER (韧性 broken) is a hard-CC break — it must CANCEL any special the enemy is winding
    // up, including the smash red-circle / nova / charged ult. Without this the enemy kept charging
    // and still FIRED its biggest move while visibly staggered (owner: "怎么还在放这个" — 焰焰 韧性 -6
    // yet still holding the smash). A charged ult that gets staggered mid-windup wastes the charge.
    if (e.telegraph > 0) {
      if (e.telegraphKind === 'enemyUlt') { e.ultFired = true; e.ultMeter = 0; }
      e.telegraph = 0; e.telegraphKind = null; e.castInterruptible = false;
      e.smashTarget = null; e.special = Math.max(e.special || 0, 1.2);
      e.specialMeter = Math.min(e.specialMeter || 0, 35);   // staggering a cast drains most of its charge
      this._novaLock = 0;
    }
  }
  // SHARED dash/pounce/leap TRAVEL — the SINGLE source both player cats AND enemies use so a gap-closer
  // always GLIDES over frames (never a one-frame teleport, owner: "突进/飞扑都要有一定动画速度，不要一瞬间；
  // 这难道不应该和我们的技能共享源代码吗"). `actor` is the cat/enemy; `foes` is the opposing live list;
  // `side` is the attacker tag for resolveHit ('me' | 'wild'). Returns nothing; mutates actor position +
  // resolves contact on arrival. Mirrors the player block that used to be inlined in update().
  advanceLunge(actor, foes, side, dt) {
    const f = actor;
    // 泰山压顶-style leap arc (launch → landing lerp, then slam via leapLand which is player-only art;
    // enemies don't set _leapT, so this branch is player-only in practice).
    if (f._leapT > 0) {
      f._leapT -= dt;
      const k = 1 - Math.max(0, f._leapT) / f._leapMax;
      f.x = f._leapFrom.x + (f._leapTo.x - f._leapFrom.x) * k;
      f.y = f._leapFrom.y + (f._leapTo.y - f._leapFrom.y) * k;
      f._hop = Math.sin(k * Math.PI) * 58;
      if (f._leapT <= 0 && side === 'me') this.leapLand(f);
    }
    // dash / pounce glide: step toward _dashAim each frame, capped by _dashReach, until spent.
    if (f.dashT > 0 && f.pounce) {
      const aim = f._dashAim != null ? f._dashAim : (f._aim || this.aim || 0);
      const spd = f.speed * (f._pounceSkill?.kind === 'dash' ? 3.2 : 3.6);
      const step = f._dashReach != null ? Math.min(spd * dt, Math.max(0, f._dashReach - (f._dashTravel || 0))) : spd * dt;
      const x0 = f.x, y0 = f.y;
      f.x = clamp(f.x + Math.cos(aim) * step, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
      f.y = clamp(f.y + Math.sin(aim) * step, this.topMargin, this.H - this.bottomMargin);
      f._dashTravel = (f._dashTravel || 0) + Math.hypot(f.x - x0, f.y - y0);
      if(side==='me'&&Math.hypot(f.x-x0,f.y-y0)>.1){this._travelFX ||= [];const prev=this._travelFX.at(-1);if(prev&&prev.actor===f&&this.t-prev.start<.035&&Math.hypot(prev.x2-x0,prev.y2-y0)<2){prev.x2=f.x;prev.y2=f.y;prev.start=this.t;}else this._travelFX.push({actor:f,x:x0,y:y0,x2:f.x,y2:f.y,start:this.t,element:f._pounceSkill?.element||f.element,aim});if(this._travelFX.length>90)this._travelFX.shift();}
      if (f._dashReach != null && f._dashTravel >= f._dashReach - .01) f.dashT = 0;
      if (f._pounceSkill?.element === 'elec'&&!window.CatBondSkillFX?.drawTravel) this.vfx.trail(f.x, f.y, '#ffe6a1', 3);
    }
    // contact on the nearest foe (resolves ONCE, then ends the pounce)
    if (f.pounce) {
      let tgt = null, td = 1e9;
      for (const o of foes) { if (!o || !o.alive) continue; const d = Math.hypot(o.x - f.x, o.y - f.y); if (d < td) { td = d; tgt = o; } }
      if (tgt && (tgt.flash || 0) <= 0 && (tgt.inv || 0) <= 0 && td < (f.r || 18) + ((tgt.r || 18) * .6)) {
        let dmg = (f._pounceDmg != null) ? f._pounceDmg : f.dmg * 1.6 * (side === 'me' ? this.identityMul(f) : 1);
        const contact = f._pounceSkill;
        if (contact?.backstab) {
          const facing = Math.atan2((tgt._vy || 0), (tgt._vx || 0));
          const fromBehind = Math.abs(((f._dashAim || 0) - facing + Math.PI) % (Math.PI * 2)) < 1.1;
          if (fromBehind || this.rng() < 0.5) dmg *= contact.backstab;
        }
        this.resolveHit(tgt, side, contact || { element: f.element }, dmg, tgt.x, tgt.y);
        const steal = contact && (contact.lifesteal || contact.leech);
        if (steal && f.alive) f.hp = Math.min(f.maxhp, f.hp + dmg * steal);
        if (contact?.element === 'elec'&&!window.CatBondContactFX) {
          this.vfx.burst(tgt.x, tgt.y, { count: this.game.isTouch ? 9 : 15, color: '#ffe29a', speed: 150, life: .34, r: 3.2 });
          this.vfx.ring(tgt.x, tgt.y, { r0: 9, vr: 120, life: .25, color: '#8da8ef', width: 4 });
        }
        { const kb = 260 * (f._dashKnockMul || 1); tgt.kbx = (tgt.kbx || 0) + Math.cos(f._dashAim || 0) * kb; tgt.kby = (tgt.kby || 0) + Math.sin(f._dashAim || 0) * kb; }
        f.pounce = false; f._pounceDmg = null; f._pounceSkill = null;
        f._dashReach = null; f._dashTravel = 0; f.dashT = 0;
      }
    }
  }
  // land the leap: AOE slam + stagger under the impact point
  leapLand(f) {
    const tx = f._leapTo.x, ty = f._leapTo.y, R = f._leapR || 78, col = f._leapCol || '#fff';
    f.x = clamp(tx, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
    f.y = clamp(ty, this.topMargin, this.H - this.bottomMargin);
    f._hop = 0;
    if(window.CatBondContactFX)this.vfx.impactType(tx,ty,'heavy',{skill:f._leapSkill,scale:1.08});
    else{this.vfx.shockwave(tx,ty,col);this.vfx.ring(tx,ty,{r0:8,vr:R*7,life:.34,color:col,width:6});}
    this.shakeT = Math.max(this.shakeT, 0.2); this.hitstop = Math.max(this.hitstop, 0.05);
    for (const e of this.liveEnemies()) {
      if (Math.hypot(e.x - tx, e.y - ty) > R) continue;
      const result=this.resolveHit(e, 'me', f._leapSkill || { element: f.element }, f._leapDmg, e.x, e.y);
      // Only 泰山压顶 has the dedicated stagger trait. Other leap skills
      // apply armor break through resolveHit and cannot skip the poise rules.
      if (result.dealt>0 && (f._leapSkill?.id==='quakeStomp' || f._leapSkill?.tags?.includes('stagger')))
        this.triggerStagger(e);
    }
    window.MorrowwishAudio?.effect?.('crash');
    f._leapT = 0; f._leapSkill = null;
  }
  // 飞扑 — FLYING POUNCE: a fast, flat lunge toward the aim; first enemy contacted
  // takes a hard hit + knockback. Shares the pounce travel/contact machinery but
  // reaches farther and hits harder than the default dash leap.
  flyingPounce(f, aim, sk, dmg, col) {
    f.dashT = 0.29; f.inv = 0.32; f.pounce = true; f._dashAim = aim; f._pounceSkill = sk;
    // 飞扑 reaches FARther than the dash (it's the dedicated gap-closer): 210px fully closes a
    // ranged kiter's ~200px standoff so a melee frontliner can land on a fleeing target.
    f._pounceDmg=dmg;f._dashReach=210;f._dashTravel=0;
    this.vfx.trail(f.x, f.y, col, 11);
    // A physical lunge is not a 150-unit glowing ranged laser.
    this.vfx.burst(f.x, f.y, { count: 10, color: col, angle: aim + Math.PI, spread: 1.0, speed: 230 });
  }
  // Chain lightning: hit the aimed/nearest enemy, then jump to the nearest
  // not-yet-hit enemy within jumpR, up to N jumps. Only chain nodes are hit.
  chainBolt(f, aim, sk, dmg, col) {
    const JUMP_R = 240, MAX = 4;
    let from = { x: f.x, y: f.y };
    const hit = new Set();
    // Owner 2026-11-27 Phase 2.4: first-node freeze. Prior behavior re-picked
    // nearest at fire time (via this.targetEnemy() / this.nearestEnemy(f.x,f.y)).
    // If the chain has a windup/pulse delay, the target moved between press and
    // fire, and the first bolt could leap to a different enemy than the player
    // aimed at. Now honor sk._cast.target as the seed when set — pick the enemy
    // nearest to the SNAPSHOT point, not the caster's current pos. Jumps after
    // the first node stay live (subsequent chain hops want to adapt to who's
    // still alive and reachable).
    let node;
    const seed = sk?._cast?.target;
    if (seed && Number.isFinite(seed.x) && Number.isFinite(seed.y)) {
      node = this.nearestEnemy(seed.x, seed.y);
    } else {
      node = this.targetEnemy ? this.targetEnemy() : this.nearestEnemy(f.x, f.y);
    }
    let n = 0, power = dmg;
    while (node && n < MAX) {
      hit.add(node);
      if(window.CatBondSkillFX?.drawInstantLine)this.skillStrokes.push({kind:'lightning',x:from.x,y:from.y,x2:node.x,y2:node.y,life:.35,max:.35,color:col});
      else{this.vfx.beam(from.x,from.y,node.x,node.y,col);this.vfx.impact(node.x,node.y,col);}
      this.resolveHit(node, 'me', sk, power, node.x, node.y);
      from = { x: node.x, y: node.y };
      power *= 0.82;                                 // each jump a little weaker
      // next nearest live, unhit enemy within jump range
      let best = null, bd = JUMP_R;
      for (const e of this.liveEnemies()) { if (hit.has(e)) continue; const dd = Math.hypot(e.x - from.x, e.y - from.y); if (dd < bd) { bd = dd; best = e; } }
      node = best; n++;
    }
  }
  // Channeled BEAM (水枪 / flamethrower): a sustained line from the caster that
  // ticks continuous damage to everything along it for a short channel. The caster
  // is anchored (can't move) while channeling, so it's a commit. One beam per caster.
  castBeam(f, aim, sk, dmgPerSec, col, owner='me') {
    const uid=owner==='me'?f.cat.uid:'wild:'+f.i;
    if (this.beams.some(b => b.uid === uid)) return;      // already channeling
    const dur = sk?.channel || 1.1, len = sk?.reach || 300, width = sk?.width || 26;
    f._beamRoot = dur;                                          // anchors movement (see readInput/autoDrive)
    this.beams.push({
      uid, owner, f, sk, col,
      aim,baseAim:aim,len,width,
      // Longer repeated flame swings must NOT multiply total damage.
      dps:Math.max(1,dmgPerSec)*Math.min(1,(sk?.damageChannel||dur)/dur),
      t:dur,max:dur,
      tickAcc: 0, element: sk?.element,
      // Use per-beam elapsed seconds rather than wall time to throttle feedback.
      _impactAt:new Map(), _impactCount:0, _lastPulseAt:-99,
    });
    window.MorrowwishAudio?.effect?.('beam');
  }
  // Tick all active beams: damage ~8×/sec along the line, decay the channel.
  // Advance heavy-skill wind-ups; fire the skill when the charge completes.
  // Task #57 P3 — 吟唱打断. If `f` has a pending-cast in flight and takes a
  // heavy/crit/stagger hit during the windup, cancel the cast + refund the
  // slot cd so the interrupt is a real resource punish (the caster loses the
  // skill press, attacker gains tempo). Returns true if a cast was dropped.
  interruptPendingCast(f, hitTier) {
    if (!f || !this.pendingCasts || !this.pendingCasts.length) return false;
    if (hitTier !== 'heavy' && hitTier !== 'crit' && hitTier !== 'stagger') return false;
    const idx = this.pendingCasts.findIndex(c => c.f === f && c.t > 0);
    if (idx < 0) return false;
    const c = this.pendingCasts[idx];
    // Refund the slot cd: zero it out so the user can try again (full refund,
    // not half — the punish is losing the windup commitment + taking a heavy
    // hit mid-charge, that's enough). Scope to the slot that holds this skill.
    if (c.sk && c.sk.id) {
      for (const slot of ['q', 'e', 'basic']) {
        if ((f[`${slot}Skill`] && f[`${slot}Skill`].id === c.sk.id) && f.cd) {
          f.cd[slot] = 0;
        }
      }
    }
    c.t = 0;
    f._castRoot = 0;
    this.vfx?.text?.(f.x, f.y - 46, window.MorrowwishI18n?.get?.()==='zh'?'打断!':'INTERRUPT!','#ffd36b',14);
    this.vfx?.ring?.(f.x, f.y, { r0: 10, vr: 220, life: 0.3, color: '#ffd36b', width: 3 });
    window.MorrowwishAudio?.effect?.('crash');
    return true;
  }

  tickPendingCasts(dt) {
    if (!this.pendingCasts || !this.pendingCasts.length) return;
    for (const c of this.pendingCasts) {
      const f = c.f;
      if (!f || !f.alive) { c.t = 0; continue; }
      c.t -= dt;
      if (f._castRoot != null) f._castRoot = Math.max(0, c.t);   // stay rooted while charging
      // the cast follows the live aim of the active cat (you can steer during windup)
      const aim = (f === this.me()) ? this.aim : (f._aim ?? c.aim);
      c.aim = aim;
      // growing charge ring at the caster
      const k = 1 - Math.max(0, c.t) / c.max;
      this.vfx.ring(f.x, f.y, { r0: 34 * (1 - k) + 6, vr: 0, life: 0.06, color: c.col, width: 3 });
      // 陨石术 landing telegraph: during the 1.5s windup paint a RED target ring on the ground
      // where the rock will drop, so both the player (and any enemy standing in it) can read the
      // danger. Owner: "陨石施法时应该在预计的范围里先画个红圈". We re-pick the landing point every
      // frame using the same locked/nearest-enemy rule as lobAoe, so a moving target is tracked.
      if (c.sk && c.sk.id === 'meteor') {
        // Owner 2026-11-27 Phase 2.2: meteor windup telegraph reads sk._cast directly.
        // Same priority order as lobAoe: target → mouse → ray240. Frozen at press time.
        const cc = c.sk?._cast || {};
        const pt = cc.target || cc.mouse || cc.ray240 || { x: f.x + Math.cos(aim) * 240, y: f.y + Math.sin(aim) * 240 };
        const tx = pt.x, ty = pt.y;
        const R = 86;                                        // match the lobAoe burst radius
        const pulse = 0.5 + 0.5 * Math.sin(this.t * 10);
        // Pulsing red reticle that intensifies as impact approaches. Short-lived per frame so
        // it tracks the moving target each tick instead of leaving a stale ring behind.
        this.vfx.ring(tx, ty, { r0: R, vr: 0, life: 0.08, color: '#ff3a2c', width: 3 + 2 * pulse + 3 * k });
        this.vfx.ring(tx, ty, { r0: R * (0.4 + 0.55 * k), vr: 0, life: 0.08, color: '#ffb46b', width: 2 });
        // crosshair tick marks on the N/E/S/W of the ring for a 'targeting' feel
        for (let a = 0; a < 4; a++) {
          const ang2 = a * Math.PI / 2;
          const x0 = tx + Math.cos(ang2) * R, y0 = ty + Math.sin(ang2) * R;
          this.vfx.ring(x0, y0, { r0: 3, vr: 0, life: 0.08, color: '#ff6a3c', width: 2 });
        }
      }
      if (c.t <= 0) { f._castRoot = 0; this.castOffensiveSkill(f, aim, c.sk, c.pow, c.col, true); }
    }
    // Drop finished/aborted casts AND always clear the caster's root flag as they leave,
    // so a cast removed via the dead/invalid path (c.t=0 + continue above) or any early
    // abort can never leave a cat permanently rooted ("卡在原地没动" in auto-battle).
    const dropped = this.pendingCasts.filter(c => c.t <= 0);
    for (const c of dropped) if (c.f && c.f._castRoot) c.f._castRoot = 0;
    this.pendingCasts = this.pendingCasts.filter(c => c.t > 0);
  }
  // The enemy a beam's soft-lock may nudge toward — the locked target (or nearest), UNLESS it
  // is mid-displacement (dash/leap/pounce or i-frames), in which case return null so the lock
  // RELEASES and the enemy can break the stream with a movement skill. Keeps soft-lock soft.
  beamSoftTarget(b){
    const cand=(b._tgt&&b._tgt.alive)?b._tgt:this.nearestEnemy(b.f.x,b.f.y);
    if(!cand||!cand.alive)return null;
    const displacing=(cand.dashT>0)||(cand._leapT>0)||(cand.inv>0)||cand.pounce;
    return displacing?null:cand;
  }
  tickBeams(dt) {
    if (!this.beams.length) return;
    for (const b of this.beams) {
      const beamDt=Math.max(0,Math.min(dt,b.t));
      b.t -= dt;
      const f = b.f;
      if (!f || !f.alive) { b.t = 0; continue; }
      // Water and lightning follow live aim. Fire now completes 3 FULL
      // left-right-left oscillations rather than just one wobble.
      if(b.sk?.sweep){
        const progress=1-Math.max(0,b.t)/b.max;
        const passes=Math.max(1,Math.round(b.sk.sweepPasses||2));
        // 3 half-cycles: left → right → left → right.
        b.aim=b.baseAim-Math.cos(progress*Math.PI*passes)*b.sk.sweep;
      }else if(b.owner==='wild'){
        // Enemy channels use a fixed, dodgeable release direction.
      }else if(f===this.me()){
        // PLAYER beam: mouse aims, but a gentle SOFT-LOCK nudges the stream toward the nearest
        // enemy so a stationary channel (you can't move while spraying) doesn't trivially slip
        // off a strafing target. The assist is weak (~1.6 rad/s) and the mouse ALWAYS overrides
        // instantly — raw mouse aim is blended in at full weight, soft-lock only fills the gap.
        // CRUCIAL: the lock RELEASES while the target is dashing/leaping/i-framed (a displacement
        // skill), so an enemy can still break the beam by repositioning — soft, not sticky.
        // Apply the player's mouse MOVEMENT 1:1 (full control, instant override), THEN let a
        // small assist accumulate toward the target when the mouse is roughly still. Resetting
        // to this.aim each frame would prevent the assist from ever integrating, so track the
        // mouse delta and carry b.aim forward instead.
        const mouseStep=((this.aim-(b._lastMouseAim??this.aim)+Math.PI*3)%(Math.PI*2))-Math.PI;
        b._lastMouseAim=this.aim;
        b.aim+=mouseStep;                                        // mouse moves the beam 1:1
        const tgt=this.beamSoftTarget(b);
        if(tgt && Math.abs(mouseStep)<0.06){                     // only assist when NOT actively re-aiming
          const want=Math.atan2(tgt.y-f.y,tgt.x-f.x);
          let d=((want-b.aim+Math.PI*3)%(Math.PI*2))-Math.PI;
          b.aim+=Math.max(-1.0*dt,Math.min(1.0*dt,d));           // SLOW accumulating pull (water-jet turns slowly)
        }
      }
      else{
        // ALLY (non-active player cat) beams TRACK their target while channeling (slew toward
        // it, not snap). SLOW turn rate (~2.2 rad/s) so the water-jet visibly lags a strafing
        // target and can be out-maneuvered; same displacement-release rule (beamSoftTarget drops
        // a dashing/leaping/i-framed target). Beams are player-side only (castBeam owner:'me').
        const tgt=this.beamSoftTarget(b)||((b._tgt&&b._tgt.alive)?b._tgt:this.nearestEnemy(f.x,f.y));
        if(tgt){
          b._tgt=tgt;
          const want=Math.atan2(tgt.y-f.y,tgt.x-f.x);
          let d=((want-b.aim+Math.PI*3)%(Math.PI*2))-Math.PI;   // shortest signed delta
          b.aim+=Math.max(-2.2*dt,Math.min(2.2*dt,d)); b.baseAim=b.aim;
        }
      }
      if (f._beamRoot != null) f._beamRoot = Math.max(0, b.t);  // stay anchored while it lasts
      const ox = f.x + Math.cos(b.aim) * 22, oy = f.y + Math.sin(b.aim) * 22;
      const ex = ox + Math.cos(b.aim) * b.len, ey = oy + Math.sin(b.aim) * b.len;
      b._ox = ox; b._oy = oy; b._ex = ex; b._ey = ey;
      b.tickAcc += beamDt;
      const STEP = 1 / 8;                                        // 8 damage ticks/sec
      while (b.tickAcc >= STEP) {
        b.tickAcc -= STEP;
        const hitDmg = b.dps * STEP;
        const list = b.owner === 'me' ? this.liveEnemies() : this.team.filter(t => t.alive);
        // Water lance and sweeping fire penetrate; other beams stop at first contact.
        const flame = b.sk?.id === 'flameSweep', pierce=['waterJet','shadowTendrils'].includes(b.sk?.id);
        let candidates = list.filter(e =>
          this.pointToSeg(e.x, e.y, ox, oy, ex, ey) <= b.width + (e.r || 18) * 0.5);
        if(pierce){const ux=Math.cos(b.aim),uy=Math.sin(b.aim);candidates=candidates.filter(e=>{const p=(e.x-ox)*ux+(e.y-oy)*uy;return p>=0&&p<=b.len;});}
        if (!flame && !pierce && candidates.length > 1) {
          // Keep ONLY the first enemy along the beam axis (nearest projection to caster).
          const vx = ex - ox, vy = ey - oy, L = Math.hypot(vx, vy) || 1;
          const ux = vx / L, uy = vy / L;
          candidates.sort((a, c) =>
            ((a.x - ox) * ux + (a.y - oy) * uy) - ((c.x - ox) * ux + (c.y - oy) * uy));
          candidates = [candidates[0]];
        }
        // Owner 2026-11-28 misattribution bug: debug log showed 圆宝 "casting"
        // shadowTendrils at t=3.06 because _dbgFiringCat was last set by 圆宝's
        // emberClaw cast in the same frame — the beam tick inherited it.
        // Re-pin to the beam's actual channeler (b.f) each tick before resolveHit.
        if (this._debug) this._dbgFiringCat = b.f;
        for (const e of candidates) {
          // A sustained stream makes small damage ticks, not four huge
          // hit-stops/shakes per second. Contact feedback remains localized.
          const passes = Math.max(1, Math.round(b.sk?.sweepPasses || 1));
          const elapsed = Math.max(0, Math.min(b.max, b.max - b.t));
          const pass = Math.min(passes - 1, Math.floor(elapsed / b.max * passes));
          if (flame) {
            b._flameHits ??= new WeakMap();
            if (b._flameHits.get(e) === pass) continue;
          }
          const damage = flame ? b.dps * b.max / passes : hitDmg;
          const contact = this.resolveHit(e, b.owner,
            { ...(b.sk || { element: b.element }), isChanneledTick: true,
              _traitCaster: b.f,
              _poiseSource: b, _poisePass: flame ? pass : undefined },
            damage, e.x, e.y);
          if (contact?.dealt > 0) {
            if (flame) b._flameHits.set(e, pass);
            this.beamHitFeedback(b, e);
          }
        }
        // sparks along the beam so it reads as a continuous stream
        const sx = ox + (ex - ox) * Math.random(), sy = oy + (ey - oy) * Math.random();
        this.vfx.trail(sx, sy, b.col, 3);
      }
    }
    // Clear the anchor flag as a beam ends so the channeler is never left stuck in
    // place (same permanent-root guard as pending casts).
    const endedBeams = this.beams.filter(b => b.t <= 0);
    for (const b of endedBeams) if (b.f && b.f._beamRoot) b.f._beamRoot = 0;
    this.beams = this.beams.filter(b => b.t > 0);
  }
  // Contact feedback for channeling: an initial connect pop and short pulses,
  // not a global flash, large knockback or hitstop on every damage tick.
  beamHitFeedback(b,target){
    if(!b||!target)return false;
    const elapsed=b.max-b.t;
    b._impactAt??=new Map();
    const last=b._impactAt.get(target);
    if(last!=null&&elapsed-last<.23)return false;
    b._impactAt.set(target,elapsed);
    b._impactCount=(b._impactCount||0)+1;
    const first=last==null,color=b.col||'#cde9ff';
    target.hitWhite=Math.max(target.hitWhite||0,first?.12:.09);   // every hit flashes the target (director rev 157)
    target.hitSquash=Math.max(target.hitSquash||0,first?.14:.075);
    // Draw-only micro recoil: the target never leaves the beam's collision area.
    target._recoilX=(target._recoilX||0)+Math.cos(b.aim)*(first?3:1.4);
    target._recoilY=(target._recoilY||0)+Math.sin(b.aim)*(first?3:1.4);
    if(b.sk?.id==='shadowTendrils'){
      this.skillStrokes.push({kind:'shadowBindHit',skillId:'shadowTendrils',x:target.x,y:target.y,radius:target.r||18,angle:b.aim,life:.30,max:.30});
    }else if(b.sk?.id==='waterJet'){
      this.skillStrokes.push({kind:'waterPierce',skillId:'waterJet',x:target.x,y:target.y,radius:target.r||18,angle:b.aim,life:.23,max:.23});
    }else{
    this.vfx.impactType?.(target.x,target.y,'light',{color,angle:b.aim,skill:b.sk});
    if(!window.CatBondContactFX)this.vfx.ring(target.x,target.y,{r0:first?9:5,
      vr:first?105:74,life:first?.26:.19,color,width:first?2.8:1.8});
    if(first&&!window.CatBondContactFX)this.vfx.burst(target.x,target.y,
      {count:this.game?.isTouch?4:6,color:'#fff5dc',speed:80,life:.2,r:2});
    }
    // Gate camera and sound across all simultaneous beam targets.
    if(elapsed-(b._lastPulseAt??-99)>.33){
      b._lastPulseAt=elapsed;
      this.addShake(first?.065:.035,b.aim);
      if(first)this.hitstop=Math.max(this.hitstop,.016);
      if(this.t-(this._lastBeamHitAudioAt??-99)>.3){
        this._lastBeamHitAudioAt=this.t;
        window.MorrowwishAudio?.effect?.('combat_hit');
      }
    }
    return true;
  }

  // perpendicular distance from point (px,py) to segment (ax,ay)-(bx,by)
  pointToSeg(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    let t = ((px - ax) * dx + (py - ay) * dy) / L2; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  // Your own dash or pounce says it fired (scorer A at 817b7664 en #012: "Tapping Dash Pounce showed no clear
  // effect"). The starter 疾扑冲刺 has no learned skill and takes skillE's classic-pounce path, so it is called there too.
  dashCallout(f,col){
    if(f!==this.me?.())return;const en=window.MorrowwishI18n?.get?.()!=='zh';
    this.floater(f.x,f.y-70,'💨 '+(en?'Dash!':'冲刺！'),'#ffe08a',18,true);
    this.vfx?.ring?.(f.x,f.y-10,{color:col||'#ffd36b',r:46});
  }
  skillE(f, aim) {
    f = f || this.me(); if (f.cd.e > 0) return false;
    if (this.firstBattleManual && f === this.me()) return false;   // fight 1: attack only
    if (f._clawStagger > 0 || this.teamStaggered?.(f)) return false;
    if (aim == null) aim = (f === this.me()) ? this.aim : f._aim || 0;
    const sk = f.eSkill;
    if(sk&&(sk.kind==='heal'||sk.kind==='buff')){
      if(!this.castSupportSkill(f,sk,aim))return false;
      f.cd.e=sk.cd*(f.bond.cdReduction||1)*SKILL_CD_MULT;
      this.regularSkillAccent(f,sk.element||f.element,aim);
      this.markMoveSeen(f,sk);
      return true;
    }
    f.cd.e = (sk ? sk.cd : this.moves[2].cd) * (f.bond.cdReduction || 1) * SKILL_CD_MULT;
    const col = this.elemColor(sk ? sk.element : f.element);
    const pow = (sk ? sk.power : 1) * this.identityMul(f);
    if (sk) {
      this.castOffensiveSkill(f, aim, sk, pow, col);
    } else {
      // no learned E skill → the classic pounce (contact-damage lunge)
      f.dashT=.26;f.inv=.3;
      f.pounce=true;f._dashAim=aim;
      f._pounceSkill={id:'starterEPounce',kind:'pounce',element:f.element,power:1,ultCost:0,_traitCaster:f};
      f._dashReach=135;f._dashTravel=0;f._pounceDmg=null;
      this.vfx.shockwave(f.x,f.y,col);
      this.vfx.burst(f.x,f.y,{count:12,color:col,angle:aim+Math.PI,spread:1.2,speed:220});
      this.regularSkillAccent(f,f.element,aim);
      this.dashCallout(f,col);
    }
    if(sk&&sk.kind==='pounce')this.dashCallout(f,col);
    this.gainUlt(6,f);
    this.markMoveSeen(f,sk);
    // The dash animation is the feedback: no blocking combat toast.
    return true;
  }
  // Rev 10: Dodge is hidden in fights 1-2, unless the long 5-step coach runs there and teaches it (supervisor day13 #4).
  // Supervisor day13 r2: a coach that teaches Dodge keeps it on for the rest of the fight (this.coach goes null at the end).
  // Director 22:49Z (day14 #3): while my active cat is staggered by a tanked claw in fight 3, the partner cat pauses its
  // attacks and skills too, so tanking costs time and not just HP.
  teamStaggered(f) { if (!this.readFight) return false; const m = this.me?.(); return !!m && m !== f && m._clawStagger > 0; }
  dodgeHidden() { if ((this.coach?.steps || []).some(s => s.key === 'dodge')) this._coachTaughtDodge = true; return !!this.noDodgeFight && !this.autoMode && !this._coachTaughtDodge; }
  dodge(f) {
    f = f || this.me(); if (f.dodgeCd > 0) return false;
    if (f === this.me() && this.dodgeHidden()) return false;   // rev 10: hidden in fights 1-2
    if(f===this.me())window.MorrowwishAudio?.effect?.('combat_dodge');
    // Supervisor item 3: the coach's dodge counts only at a 「！」 (the same warnCue), so an early tap cannot skip the slowed lesson.
    if (f === this.me() && (!this.coach?.short || (this.enemies || []).some(e => this.warnCue(e, f)))) this._coachDodged = true;         // coach: step 4
    // Owner 2026-11-27: _obs.dodges was READ at battle.js:5642 (forcedFloor
    // smash-teach gate: hp>=0.85 && noDodges) but NEVER incremented, so the
    // gate permanently thought the player had not dodged — breaking the entire
    // dodge-teaching subsystem. Increment it here on the player's successful
    // dodge (post-cd-gate). Only player-side dodges count (enemy dodges are
    // separate telemetry).
    if (f === this.me() && this._obs) this._obs.dodges = (this._obs.dodges || 0) + 1;
    // A real escape tool now: a LONG i-frame dash that travels AWAY from danger,
    // plus a short bullet-time on every use so it actually buys breathing room.
    f.dodgeCd = 1.2; f.dashT = 0.32; f.inv = 0.5; f._dodgeT = this.t;   // rule H: when this dodge began
    // Pick the dash direction: honor the player's held movement if any; otherwise
    // flee the nearest incoming shot (or the nearest enemy) instead of lurching
    // toward the aim reticle (which points AT the enemy — the old useless behavior).
    let dir = null;
    const mvx = f._mvx || 0, mvy = f._mvy || 0;        // last movement input (set in readInput)
    if (f === this.me() && (Math.abs(mvx) + Math.abs(mvy)) > 0.01) {
      dir = Math.atan2(mvy, mvx);
    } else {
      let threat = null, td = 1e9;
      for (const p of this.projectiles) { if (p.owner !== 'wild') continue; const d = Math.hypot(p.x - f.x, p.y - f.y); if (d < td) { td = d; threat = p; } }
      // AUTO dodge rolls PERPENDICULAR to the danger (a sidestep), NOT straight back. A pure
      // retreat made an auto frontliner abandon its chase on every poke — it rolled away from the
      // very kiter it was trying to catch, so TTK got WORSE once the roll actually moved (R1-F5).
      // A lateral i-frame roll dodges the shot/enemy just as well while preserving the engagement
      // (frontliner keeps closing, kiter keeps its range). Pick the perpendicular side that points
      // more toward the target so a brawler sidesteps INWARD, not out of the fight. Ranged cats are
      // unaffected in practice (they dodge then re-kite via their band).
      const ne = this.nearestEnemy(f.x, f.y);
      const src = (threat && td < 140) ? threat : ne;
      if (src) {
        const toEnemy = ne ? Math.atan2(ne.y - f.y, ne.x - f.x) : Math.atan2(src.y - f.y, src.x - f.x);
        const away = Math.atan2(f.y - src.y, f.x - src.x);          // radial escape (from the shot/enemy)
        const perpA = away + Math.PI / 2, perpB = away - Math.PI / 2;
        // choose the perpendicular whose heading is closer to "toward the enemy" (keeps the chase);
        // blend 70% sidestep + 30% radial so there's still a touch of real spacing off a shot.
        const ang = (a) => { const d = Math.abs(((a - toEnemy + Math.PI) % (Math.PI * 2)) - Math.PI); return d; };
        const perp = ang(perpA) < ang(perpB) ? perpA : perpB;
        dir = Math.atan2(Math.sin(perp) * 0.7 + Math.sin(away) * 0.3, Math.cos(perp) * 0.7 + Math.cos(away) * 0.3);
      }
    }
    if (dir != null) f._dashAim = dir;
    // LEARN the player's habits: which way they strafe when dodging, and whether a
    // threat was actually present (dodge-vs-panic). Only observe the active cat.
    if (f === this.me() && this._obs) {
      const vx = f._vx || 0, vy = f._vy || 0, ne = this.nearestEnemy(f.x, f.y);
      if (ne && (Math.abs(vx) + Math.abs(vy) > 10)) {
        const toE = Math.atan2(ne.y - f.y, ne.x - f.x);
        const sign = Math.sign(Math.cos(toE) * vy - Math.sin(toE) * vx);  // CW(+)/CCW(-) relative to enemy
        this._obs.dodgeSignSum += sign; this._obs.dodgeN++;
      }
    }
    // PERFECT DODGE: an enemy shot within ~40px when you dodge → big bullet-time reward
    // GOOD DODGE: a shot within ~75px but outside the perfect ring → a smaller sustain reward
    // (route skill-expression into HP, not just offense — playtest P0 #2 explorer persona).
    let perfect = false, good = false, goodDist = 1e9;
    for (const p of this.projectiles) {
      if (p.owner !== 'wild') continue;
      const d = Math.hypot(p.x - f.x, p.y - f.y);
      if (d < 40) { perfect = true; break; }
      if (d < 75 && d < goodDist) { goodDist = d; good = true; }
    }
    if (f === this.me() && this._obs) { this._obs.threats++; if (perfect || good) this._obs.dodgedThreats++; }
    if (perfect && f === this.me()) {
      this.perfectDodges++;
      this.slowmo = 0.9; this.flash = 0.25; f.inv = 0.7;
      // 谨慎型 P0: perfect-dodge still gives i-frames + bullet-time (it feels
      // great regardless), but the +18 ult AND combo grant are now gated on
      // "the player attacked in the last 3s" — a screensaver kiter who never
      // attacks stops farming ult/combo for free. Visual payoff untouched.
      const recentOffense = (this._lastOffenseT != null) && (this.t - this._lastOffenseT < 3);
      if (recentOffense) {
        this.gainUlt(18);
        this.addCombo(3);                                // reward precise timing with chain
      }
      this.vfx.ring(f.x, f.y, { r0: 8, vr: 520, life: 0.5, color: '#9d7bff', width: 6 });
      this.vfx.text(f.x, f.y - 46, '完美闪避!', '#9d7bff', 18);
      this.game.toast('✨ 完美闪避！子弹时间 + 充能');
    } else {
      // ORDINARY dodge no longer triggers bullet-time. Auto-battle dodges CONSTANTLY, so a 0.35× world-
      // slow on every ordinary dodge made the fight lurch between speeds — "一会加速一会减速，时间流速不
      // 一致" (owner), worsened by the calmer 0.64 global tempo. Bullet-time is now reserved for the big,
      // INFREQUENT beats (perfect dodge, ult, duo, capture) where it reads as drama, not a stutter. The
      // dodge still gives i-frames + the roll travel to create space; it just doesn't warp time.
      this.vfx.ring(f.x, f.y, { r0: 6, vr: 300, life: 0.35, color: '#bfe9ff', width: 3 });
      this.vfx.burst(f.x, f.y, { count: 8, color: '#bfe9ff', speed: 170, life: 0.32, r: 2 });
      // GOOD DODGE (75px): a smaller sustain reward — 4% maxhp heal + 6 ult + shortened next dodge
      // CD. Lifts the 'near-miss but die at 0 HP' close losses that the explorer persona reports
      // without flattening the 40px perfect-dodge payout (which still owns bullet-time/combo/+18 ult).
      if (good && f === this.me()) {
        // 谨慎型 P0: 4% heal + 6 ult gated on recent offense; dodgeCd shorten
        // stays unconditional so timing still feels smooth. Screensaver kiter
        // loses the sustain flywheel without losing responsiveness.
        const recentOffense = (this._lastOffenseT != null) && (this.t - this._lastOffenseT < 3);
        if (recentOffense) {
          const heal = Math.round(f.maxhp * 0.04);
          f.hp = Math.min(f.maxhp, f.hp + heal);
          this.gainUlt(6,f);
          this.vfx.text(f.x, f.y - 42, window.MorrowwishI18n?.get?.()==='zh'?'漂亮！':'nice!', '#bfe9ff', 13);
        }
        f.dodgeCd = 0.7;                                  // next dodge sooner — learnable timing
      }
    }
    return true;
  }
  // How likely auto-battle is to evade a given incoming threat. Deliberately NOT
  // 100%: a cruising, unhurt squad dodges LESS (so flawless runs still take hits and
  // the fight has stakes); a hurt squad defends harder. Keeps auto play from being
  // an untouchable robot that strafes every shot. (Playtest + owner feedback.)
  autoDodgeChance(f){
    const hp = f && f.maxhp ? f.hp / f.maxhp : 1;
    // 0.45 while healthy → up to ~0.8 when badly hurt
    return hp > 0.6 ? 0.45 : hp > 0.3 ? 0.62 : 0.8;
  }
  // Combined movement multiplier: soft-CC slow (冰冻/束缚/感电) AND the post-cast
  // 后遗症 recovery slow left after a heavy skill. Shared by player + enemy movement.
  // PURSUIT CHASE (MOBA "close the gap"): a FRONTLINER (tank/fighter/assassin) whose base speed only
  // barely out-paces a fleeing ranged kiter would otherwise take ~5s of straight-line chase to close
  // a ~135px gap (net approach ≈ speed − kiterSpeed ≈ 2px/s) — the "焰焰 开局几秒不打伤害" bug: the
  // melee cat is stranded outside its own attack range eating free pokes. While it's clearly RUSHING
  // (bandSteer flagged it past band.max), ramp a chase bonus (up to +55% over ~0.9s) so it catches the
  // kiter. It stays at full bonus for as long as the chase continues (a kiter who keeps running keeps
  // the cat in 'rush' — that's intended: the whole point is to catch a target that outruns a base-speed
  // pursuit); _chaseT only decays once the cat re-enters its band (steerMode leaves 'rush') or isn't a
  // frontliner. HP GATE: a badly-hurt frontliner (hp<30%) does NOT get the chase buff — at that point it
  // should be retreating/kiting, not rushing a kiter into its own death (R1-F6). Returns a mult ≥1.
  // Dash frames (already ×3) are left to the caller to skip.
  chaseMul(f,dt){
    const fb=f.cat?.buildType||window.Skills?.buildTypeForBreed?.(f.cat);
    const frontliner=fb==='tank'||fb==='fighter'||fb==='assassin';
    const healthy=!f.maxhp||f.hp/f.maxhp>=0.30;
    if(frontliner&&healthy&&f._steerMode==='rush'&&f.dashT<=0){
      f._chaseT=Math.min(0.9,(f._chaseT||0)+dt);
      return 1+0.55*(f._chaseT/0.9);
    }
    if(f._chaseT)f._chaseT=Math.max(0,f._chaseT-dt*2);   // decay once in-band / not rushing / hurt / not frontline
    return 1;
  }
  moveMul(f){
    // 月华连弧 CHARGE-LOCK (owner 2026-11-26: "发动时猫不能动"). Hard zero while
    // crescentFan is still charging — caster commits visibly to the 2.5s wind-up.
    if (f._moonChargeLock && (f._moonChargeLockUntil||0) > this.t) return 0;
    if (f._moonChargeLock) { f._moonChargeLock = false; }
    let m = f.slowed ? 0.55 : 1;
    // Owner 2026-11-29: 虚弱 (poise-break stagger) already halves outgoing damage
    // (outgoingBuffMult). Owner asked it to ALSO slow movement — a stagger should
    // read in the legs, not just in the damage ledger. 0.65 is lighter than hard
    // soft-CC (0.55 chill/bind) since weakened is already a 3s open-window DoT
    // state; stacking a full hard slow on top would over-lock the cat.
    if (f.weakened) m *= 0.65;
    // 淋湿 (soak): water's signature debuff is a MILD slow (×0.8) — lighter than hard soft-CC
    // (chill/bind 0.55) since soak is applied broadly and also primes elemental reactions.
    // Stacks multiplicatively but the heavier CC dominates, so it never over-locks a cat.
    if (f.status && f.status.soak > 0) m *= 0.8;
    if (f._castSlow > 0) m *= 0.5;          // sluggish recovery after a heavy cast
    if ((f.reflectT || 0) > 0) m *= 0.5; // directional reflect wall: half movement speed
    if ((f.hasteT || 0) > 0) m *= 1.25;  // 静电舔毛 haste: brief move speed-up (elec heal tweak)
    // TRAIT FLAGS (V4 audit #8): passives can set _speedMult (yinghua/yuelian support
    // allies), _slowMult (yinghua binding), applied here so cat+ally movement reacts.
    if (f._speedMult && (f._speedBuffUntil??0)>this.t) m *= f._speedMult;
    if (f._slowMult && (f._slowT??0)>this.t) m *= f._slowMult;
    return m;
  }
  canUltimate(){ return this.ult>=100 && this.ultCd<=0 && !this.ultCinematic && !this._solarUlt; }
  solarGeometry(f,aim){return {x:f.x,y:f.y,aim,reach:Math.hypot(this.W,this.H)*.64,width:36};}
  solarHits(e,g){const dx=e.x-g.x,dy=e.y-g.y,along=dx*Math.cos(g.aim)+dy*Math.sin(g.aim),cross=Math.abs(-dx*Math.sin(g.aim)+dy*Math.cos(g.aim));return along>=0&&along<=g.reach&&cross<=g.width+(e.r||18)*.5;}
  // Would the ult actually HIT something if cast now? Mirrors each archetype's real
  // geometry (fire = forward cone so the target must be roughly ahead; everything
  // else = a radius around the caster). Used to gate AUTO-cast so the AI doesn't
  // blow the ult into empty space; manual R still fires on demand.
  ultWillConnect(f){
    f = f || this.me(); if(!f) return false;
    const skill=f.ultSkill, el=skill&&skill.ultCost>0?skill.element:null;
    const diag=Math.hypot(this.W,this.H);
    // HEAL ULT needs no enemy target — auto-fire it when the team is meaningfully hurt (avg <72% HP),
    // so it's spent on real recovery, not wasted at full health. (owner: light ult = team heal.)
    if(skill&&skill.healUlt){
      let hp=0,mx=0; for(const t of this.team){ if(!t.alive)continue; hp+=Math.max(0,t.hp); mx+=t.maxhp||0; }
      return mx>0 && hp/mx < 0.72;
    }
    const live=this.liveEnemies(); if(!live.length) return false;
    if(skill?.id==='sunbloom'){const g=this.solarGeometry(f,(f===this.me())?this.aim:(f._aim||0));return live.some(e=>this.solarHits(e,g));}
    if(el==='fire'){
      const aim=(f===this.me())?this.aim:(f._aim||0), half=0.6, reach=diag*0.5;
      return live.some(e=>{
        if(Math.hypot(e.x-f.x,e.y-f.y)>reach) return false;
        let da=Math.atan2(e.y-f.y,e.x-f.x)-aim; while(da>Math.PI)da-=Math.PI*2; while(da<-Math.PI)da+=Math.PI*2;
        return Math.abs(da)<=half;
      });
    }
    const R = el==='water'?diag*0.55:el==='dark'?diag*0.52:el==='light'?diag*0.42:el==='grass'?diag*0.4:el==='elec'?diag*1.4:diag*0.32;
    return live.some(e=>Math.hypot(e.x-f.x,e.y-f.y)<=R);
  }
  ultimate(){
    if(this.firstBattleManual)return false;   // fight 1: attack only, no Ultimate
    if(this.ultCd>0||this.ultCinematic||this._solarUlt){
      if(!this.autoMode&&this.ultCd>0&&this.t-(this._ultWarnAt??-999)>2.5){
        const en=window.MorrowwishI18n?.get?.()!=='zh';
        this.game.toast(en?'Ultimate cooldown: '+Math.ceil(this.ultCd)+'s':'必杀冷却中：'+Math.ceil(this.ultCd)+'秒');
        this._ultWarnAt=this.t;
      }
      return false;
    }
    if(this.ult<100){
      this.game.toast(window.MorrowwishI18n?.get?.()==='zh'?'必杀能量不足':'Not enough ultimate energy');
      return false;
    }
    const f=this.me(),skill=f.ultSkill;
    const locked=this.lockedEnemy()||this.nearestEnemy(f.x,f.y);
    if(locked){
      this._lockIdx=locked.i;
      this.aim=Math.atan2(locked.y-f.y,locked.x-f.x);
      f._aim=this.aim;
    }
    this.ult=0;
    this._ultAnnounced=false; this._ultReadyT=0; this._ultRemindT=0; this._ultAutoFired=false;   // re-arm reminder for the next charge
    this.ultCd=ULT_COOLDOWN_SECONDS;
    // 虚吞 now uses its intended gravity-vortex/rewind archetype.
    // castDeathRay remains available for a future dedicated laser spell.
    // SINGLE-CAT ult: fires IN PLACE immediately — NO arena-freeze, NO full-screen
    // cinematic (only the 合体技/duo combo does that). Keep a short i-frame + a punchy
    // flash/shake so it still feels big, then run the elemental payload right now.
    f.inv = 1.0;
    // Solo ULT never washes the whole arena with a flash.
    this.slowmo = Math.max(this.slowmo, 0.18);     // a brief hit-stop beat, not a lockout
    if(!window.MorrowwishAudio?.skillSignature?.(skill?.id||skill?.name,f.element||skill?.element,3))
      window.MorrowwishAudio?.effect?.('combat_ultimate');
    const ordered=this.liveEnemies();
    this._ultCastTargets=(locked?[locked,...ordered.filter(e=>e!==locked)]:ordered)
      .slice(0,7).map(e=>({x:e.x,y:e.y}));
    this.addShake?.(.55,this.aim);
    if(skill?.id==='sunbloom'){
      // Real commitment: charge locally, keep original direction, resolve only at release.
      this._solarUlt={f,skill:{...skill,_solarAim:this.aim},t:.85,max:.85};f._castRoot=.85;
      return true;
    }
    this._pendingUlt = { f, skill };
    this.fireUltimatePayload();                    // detonate immediately, in place
    return true;
  }
  // Deferred ultimate payload — the real damage/VFX, run at the cinematic's climax.
  // Per-ELEMENT ultimate archetypes. Each is a distinct attack shape so different
  // cats' ultimates look and play differently; all funnel damage through resolveHit
  // and return {total,kos,hits} for the shared consequence/banner logic.
  ultArchetype(f, skill, color, dmg) {
    skill={...skill,_traitCaster:f};
    this._ultCastTargets=[];
    let total = 0, kos = 0, hits = 0;
    const strike = (e, mult, px, py) => {
      if (!e.alive) return;
      const before = e.alive;
      const r = this.resolveHit(e, 'me', skill, dmg * (mult || 1), px != null ? px : e.x, py != null ? py : e.y);
      if (r.dealt > 0) { hits++; total += r.dealt; this._ultCastTargets.push({x:e.x,y:e.y}); }
      if (before && !e.alive) kos++;
      if(!window.CatBondContactFX&&r.dealt>0)this.vfx.impact(e.x,e.y,color);
    };
    const diag = Math.hypot(this.W, this.H);
    const el = skill.element;
    const aim = (f === this.me()) ? this.aim : (f._aim || 0);
    if(skill.id==='moonfang'){
      // 月噬牙: slash the target with two moon fangs, not a self-centered halo.
      const target=this.lockedEnemy()||this.nearestEnemy(f.x,f.y);
      const px=target?.x??(f.x+Math.cos(aim)*170);
      const py=target?.y??(f.y+Math.sin(aim)*170);
      const R=diag*.25;
      for(const e of this.liveEnemies().slice()){
        if(Math.hypot(e.x-px,e.y-py)<=R)strike(e,1.08);
      }
      if(!window.CatBondUltVFX?.has(skill.id)){this.vfx.burst(px,py,{count:16,color:'#d0d9ff',speed:170,life:.4,r:3});this.vfx.shockwave(px,py,'#f5e4d4');}
    }else if (el === 'fire') {
      // 烈焰喷涌: a forward blaze CONE — hits enemies in a wide arc ahead, big on-aim.
      const half = 0.6, reach = diag * 0.5;
      for (const e of this.liveEnemies().slice()) {
        const d = Math.hypot(e.x - f.x, e.y - f.y); if (d > reach) continue;
        let da = Math.atan2(e.y - f.y, e.x - f.x) - aim; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
        if (Math.abs(da) > half) continue;
        strike(e, 1.15);
      }
      if(!window.CatBondUltVFX?.has(skill.id))for (let i = 0; i < 26; i++) { const a = aim + (Math.random() - 0.5) * half * 2, r = 40 + Math.random() * reach; this.vfx.burst(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, { count: 2, color, speed: 120, life: 0.5, r: 4, grav: -40 }); }
      if(!window.CatBondUltVFX?.has(skill.id))this.vfx.shockwave(f.x, f.y, color);
    } else if (el === 'water') {
      // 汹涌怒涛: a giant expanding tidal RING — everyone on the field is swept, soaked.
      const R = diag * 0.55;
      for (const e of this.liveEnemies().slice()) { if (Math.hypot(e.x - f.x, e.y - f.y) <= R) strike(e, 1.0); }
      if(!window.CatBondUltVFX?.has(skill.id)){this.vfx.ring(f.x,f.y,{r0:20,vr:R*2.6,life:.7,color,width:14});this.vfx.ring(f.x,f.y,{r0:40,vr:R*2.2,life:.6,color:'#fff',width:4});}
    } else if (el === 'elec') {
      // 雷霆万钧: chain LIGHTNING that forks to every enemy on the field.
      for (const e of this.liveEnemies().slice()) { if(!window.CatBondUltVFX?.has(skill.id))this.vfx.beam(f.x,f.y,e.x,e.y,color);strike(e,1.1); }
      if(!window.CatBondUltVFX?.has(skill.id))this.vfx.ring(f.x,f.y,{r0:14,vr:diag*1.4,life:.4,color,width:6});
      this.shakeT = Math.max(this.shakeT, 0.5);
    } else if (skill.id==='sunbloom') {
      const g=this.solarGeometry(f,skill._solarAim??aim);
      for(const e of this.liveEnemies().slice())if(this.solarHits(e,g))strike(e,1.15);
    } else if (el === 'grass') {
      // 万木丛生: a huge lingering OVERGROWTH field — hits now + leaves a bind zone.
      const R = diag * 0.4;
      for (const e of this.liveEnemies().slice()) { if (Math.hypot(e.x - f.x, e.y - f.y) <= R) strike(e, 0.9); }
      if (this.spawnField) this.spawnField(f.x, f.y, R, { element: 'grass', tag: 'bind', life: 5 }, color, 'me', skill);
      this.vfx.ring(f.x, f.y, { r0: 16, vr: R * 2.2, life: 0.6, color, width: 10 });
      for (let i = 0; i < 20; i++) { const a = Math.random() * Math.PI * 2, r = Math.random() * R; this.vfx.burst(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, { count: 2, color, speed: 60, life: 0.7, r: 3, grav: -30 }); }
    } else if (el === 'dark') {
      // 噬影漩涡: a VORTEX that drags enemies inward, then detonates (big single pull).
      const R = diag * 0.52;
      for (const e of this.liveEnemies().slice()) {
        const d = Math.hypot(e.x - f.x, e.y - f.y); if (d > R) continue;
        // pull toward the caster for a brief gather before the hit
        if (d > 30) { const a = Math.atan2(f.y - e.y, f.x - e.x); e.kbx = (e.kbx || 0) + Math.cos(a) * 320; e.kby = (e.kby || 0) + Math.sin(a) * 320; }
        strike(e, 1.2);
      }
      // Keep implosion inside the local fight, never a screen-spanning arc.
      if(!window.CatBondUltVFX?.has(skill.id))this.vfx.ring(f.x,f.y,{r0:Math.min(170,R*.34),vr:-240,life:.42,color:'#8a55bb',width:4});
    } else {
      // light (and any fallback): 圣耀爆发: radiant NOVA around the caster.
      const R = diag * 0.42;
      for (const e of this.liveEnemies().slice()) { if (Math.hypot(e.x - f.x, e.y - f.y) <= R) strike(e, 1.05); }
      this.vfx.ring(f.x, f.y, { r0: 18, vr: R * 2.6, life: 0.6, color, width: 12 });
      this.vfx.ring(f.x, f.y, { r0: 30, vr: R * 2.2, life: 0.5, color: '#fff', width: 4 });
      this.vfx.burst(f.x, f.y, { count: 24, color, speed: 320, life: 0.55, r: 3 });
    }
    return { total, kos, hits };
  }

  fireUltimatePayload(){
    const p=this._pendingUlt; if(!p)return; this._pendingUlt=null;
    const f=p.f, skill=p.skill;
    if(!f||!f.alive)return;
    this.shakeT=.6; // impact stays in arena; no full-screen flash
    // HEAL ULT (owner: light ult → team-heal): restore healPct of EVERY living team cat's max HP, no
    // damage. A support-defining big button — the light element's signature team recovery.
    if(skill&&skill.ultCost>0&&skill.healUlt){
      const color=this.elemColor(skill.element);
      const pct=skill.healPct||0.6;
      let healedAny=false;
      for(const t of this.team){
        if(!t.alive)continue;
        const before=t.hp;
        t.hp=Math.min(t.maxhp,t.hp+t.maxhp*pct);
        window.CatTraits?.emit('onHealResolved',{battle:this,cat:f,target:t,amount:t.hp-before,requested:t.maxhp*pct,skill});
        if(t.hp>before+0.01){ healedAny=true;
          this.vfx.ring(t.x,t.y,{r0:8,vr:260,life:.5,color,width:6});
          this.vfx.burst(t.x,t.y,{count:this.game.isTouch?8:14,color,speed:120,life:.5,r:3,grav:-40});
          this.vfx.text(t.x,t.y-46,'+'+Math.round(t.maxhp*pct),color,14);
        }
      }
      this.vfx.ring(f.x,f.y,{r0:14,vr:520,life:.55,color:'#fff1a8',width:8});
      window.MorrowwishAudio?.effect?.('combat_heal');
      this.skillStrokes.push({kind:'ultimate',skillId:skill.id,x:f.x,y:f.y,element:skill.element,color,
        angle:f===this.me()?this.aim:(f._aim||0),targets:[],life:1.4,max:1.4});
      const zhHeal=window.MorrowwishI18n?.get?.()==='zh';
      this.game.toast(this.elemSymbol(skill.element)+' '+(zhHeal?'必杀 · ':'Ultimate · ')+(window.CatBondI18n?.translate?.(skill.name)||skill.name)+(zhHeal?`！全体回血`:'! Team heal'));
      return;
    }
    if(skill&&skill.ultCost>0){
      // Each ELEMENT's ultimate is a genuinely different attack shape (not one AOE
      // recolored): fire = forward blaze cone, water = giant tidal wave ring, elec =
      // chain lightning to all, grass = lingering overgrowth field, dark = pull
      // vortex, light = radiant nova. Damage/tally/consequence/toast are shared.
      const color=this.elemColor(skill.element);
      const dmg=f.dmg*skill.power*.42;                    // shared per-target base
      const {total,kos,hits}=this.ultArchetype(f,skill,color,dmg);
      this._ultConsequence(f,skill,color,total,kos,hits);
      const duration=skill.id==='sunbloom'?1.1:skill.id==='voidMaw'?1.65:
        skill.id==='tsunamiPaw'?1.5:1.36;
      this.skillStrokes.push({kind:'ultimate',skillId:skill.id,
        x:f.x,y:f.y,element:skill.element,color,
        angle:skill._solarAim??(f===this.me()?this.aim:(f._aim||0)),targets:this._ultCastTargets||[],
        reach:skill.id==='sunbloom'?this.solarGeometry(f,skill._solarAim??0).reach:undefined,
        width:skill.id==='sunbloom'?36:undefined,life:duration,max:duration});
      this.vfx.text(f.x,f.y-48,this.elemSymbol(skill.element),color,11);
      this.game.toast(this.elemSymbol(skill.element)+' '+(window.MorrowwishI18n?.get?.()==='zh'?'必杀 · ':'Ultimate · ')+(window.CatBondI18n?.translate?.(skill.name)||skill.name)+(window.MorrowwishI18n?.get?.()==='zh'?'！':'!'));
      this.lastUltimate={skill:skill.id,element:skill.element,hits};
      this.markMoveSeen(f,skill);
      window.arcadeMetric?.('bond_signature_ultimate',{skill:skill.id,rarity:GameData.speciesById(f.cat.species).rarity});
    }else{
      // The ordinary ultimate is a large claw cyclone (~32% arena) around the caster.
      const ultR=Math.hypot(this.W,this.H)*0.32;
      const targets=this.liveEnemies().filter(e=>Math.hypot(e.x-f.x,e.y-f.y)<=ultR);
      let total=0,kos=0;
      for(const e of targets){
        const before=e.hp,aliveBefore=e.alive;
        this.hurtEnemy(e,f.dmg*0.85,e.x,e.y,true);   // basic ult dmg trimmed (was 1.25)
        total+=Math.max(0,before-e.hp);
        if(aliveBefore&&!e.alive)kos++;
        this.vfx.impact(e.x,e.y,'#e7c7a7');
      }
      this.skillStrokes.push({kind:'furStorm',x:f.x,y:f.y,
        color:'#f7d6a2',life:.7,max:.7});
      this.vfx.burst(f.x,f.y,{count:9,color:'#ffedca',speed:185,life:.35,r:2});
      this.game.toast(window.MorrowwishI18n?.get?.()==='zh'?'必杀 · 喵爪旋风！':'Ultimate · Claw Cyclone!');
      this._ultConsequence(f,{name:'喵爪旋风'},'#f7d6a2',total,kos,targets.length);
      this.lastUltimate={skill:'basicCatStorm',element:'neutral',hits:targets.length};
    }
  }
  // Scale the ultimate's PAYOFF to what it actually did: a bold element-colored
  // result banner ("技能名 -总伤 · 收服×N"), and reshape shake/flash + the
  // remaining cinematic length by consequence — a crisp hard cut on an overkill
  // of one chip-tickled enemy, a lingering kill-cam when it deletes the pack.
  // (Playtest: the ult felt identical whether it wiped the field or did nothing.)
  _ultConsequence(f,skill,color,total,kos,hits){
    const en=window.MorrowwishI18n?.get?.()!=='zh';
    // VIP onboarding (scorer A at 94a31cc6: the first Ultimates read "-5, a letdown" after their build-up): in the first
    // three encounters an Ultimate always takes at least 30% of the wild cat's spirit, never the last point (the capture
    // and the befriend pick stay the player's), and says so with one big number. Fight 3 included (director, day4d: no
    // longer than fight 1).
    if((window.State?.S?.catchCount||0)<3&&!this.masteryChallenge){
      const e=this.lockedEnemy?.()||this.nearestEnemy?.(f.x,f.y);
      if(e&&e.alive&&e.maxhp>0){
        const extra=Math.min(Math.max(0,e.maxhp*.3-total),Math.max(0,e.hp-1));
        if(extra>0){e.hp-=extra;total+=extra;}
        if(Math.round(total)>=1)this.floater(e.x,e.y-34,'-'+Math.round(total),color,30,true);
      }
    }
    const nm=window.CatBondI18n?.translate?.(skill.name)||skill.name;
    let txt=(skill.name?nm+'  ':'')+'-'+Math.round(total);
    // C RETURN be8bef06 (「Claw Cyclone −0」 with no cause): a lesson-held spirit says what it is waiting for instead.
    // C #048 (day12 stranger): that long line was clipped over the action. The coach card already says it (tickCoach),
    // so a lesson-held cast shows no centre banner at all (bar B: the coach card is the one lesson line).
    if(Math.round(total)<1&&this.coach?.short&&this._coachHeldAt!=null)txt='';
    if(kos>0) txt+=(en?'   KO ×':'   收服×')+kos;
    this._ultResultBanner=txt?Math.max(.9,((window.Game?.readMs?.(txt)||900)+300)/1000):0; this._ultResultText=txt; this._ultResultColor=color;   // human pace A3: a word banner stays its reading time
    // Consequence-scaled juice + cinematic pacing.
    const big=kos>=2|| (hits>=3);
    this.shakeT=Math.max(this.shakeT, big?0.75:hits>0?0.5:0.3);
    // No full-screen color wash for solo ultimate consequences.
    if(this.ultCinematic){
      if(kos>0){ this.ultCinematic.t=Math.max(this.ultCinematic.t, kos>=2?1.9:1.4); } // lingering kill-cam
      else { this.ultCinematic.t=Math.min(this.ultCinematic.t, 1.0); }                // snappy cut when it fizzled
    }
    if(kos>0) window.MorrowwishAudio?.effect?.('crash');
  }
  // Advance the ultimate cinematic; detonate at the impact beat, end after 3s.
  tickUltCinematic(dt){
    const c=this.ultCinematic; if(!c)return;
    c.t=Math.max(0,c.t-dt);
    const elapsed=c.max-c.t;
    if(!c.impacted && elapsed>=c.impactAt){ c.impacted=true; this.fireUltimatePayload(); }
    if(c.t<=0) this.ultCinematic=null;
  }

  // ---------------- 破坏死光 · DESTRUCTION DEATH-RAY (signature ULT VFX) ----------------
  // A wide charged beam that fires from the caster and SWEEPS a ~120° arc. Runs on
  // its OWN timeline (no arena-freeze cinematic): charge-up tell (~0.5s) → fire snap
  // (flash + shake) → ease-in-out sweep (~1.2s) → cut-off collapse (~0.3s). Enemies
  // the beam crosses take damage over the sweep, throttled per-enemy so it reads as a
  // continuous ray rather than a 60Hz one-shot. Element-tinted; scorch lingers on a
  // persistent accumulation canvas composited under the beam.
  castDeathRay(f, skill){
    if(!f||!f.alive)return false;
    const color=this.elemColor(skill?skill.element:'dark');
    // Aim the SWEEP so it rakes across the pack: centre on the live-enemy centroid
    // (fallback to the nearest enemy, then current aim) and swing ±60° around it.
    const live=this.liveEnemies();
    let cx=f.x+Math.cos(this.aim)*200, cy=f.y+Math.sin(this.aim)*200;
    if(live.length){
      cx=live.reduce((s,e)=>s+e.x,0)/live.length;
      cy=live.reduce((s,e)=>s+e.y,0)/live.length;
    }
    const centre=Math.atan2(cy-f.y,cx-f.x);
    const half=Math.PI*120/360/2;                 // half of a 120° arc
    // Sweep from the side the pack is NOT weighted toward, so the beam ends ON them.
    const start=centre-half, end=centre+half;
    const chargeDur=0.5, sweepDur=1.2, cutoffDur=0.3;
    this.deathRay={
      ox:f.x, oy:f.y, color, element:skill?skill.element:'dark', skill:skill||{element:'dark'},
      dmg:f.dmg*((skill&&skill.power)||2.4),       // per-hit base (throttled, so NOT a one-shot)
      caster:f, start, end, age:0,
      chargeDur, sweepDur, cutoffDur, total:chargeDur+sweepDur+cutoffDur,
      ang:start, L:0, w1:0, scorch:null, sctx:null,
    };
    f.inv=Math.max(f.inv, this.deathRay.total+0.1);   // safe through the whole beam
    this.shakeT=Math.max(this.shakeT,0.5);            // fire snap shake (decays in update)
    this.flash=Math.max(this.flash,0.35);
    this.slowmo=Math.max(this.slowmo,0.25);
    this.vfx.ring(f.x,f.y,{r0:10,vr:340,life:.5,color,width:7});
    this.vfx.burst(f.x,f.y,{count:14,color,speed:200,life:.5,r:3});
    window.MorrowwishAudio?.effect?.('ultimate');
    this.markMoveSeen(f,skill);
    this.lastUltimate={skill:(skill&&skill.id)||'deathray',element:this.deathRay.element,hits:0};
    window.arcadeMetric?.('bond_signature_ultimate',{skill:(skill&&skill.id)||'deathray',rarity:GameData.speciesById(f.cat.species).rarity,shape:'deathray'});
    return true;
  }
  // Signed ray→arena-box distance (so the beam tip / impact blob sits at the edge).
  _rayToBounds(ox,oy,ang){
    const x0=BATTLE_MARGIN.side, x1=this.W-BATTLE_MARGIN.side;
    const y0=this.topMargin, y1=this.H-this.bottomMargin;
    const cx=Math.cos(ang), cy=Math.sin(ang); let best=Infinity;
    if(Math.abs(cx)>1e-4){ for(const bx of [x0,x1]){ const t=(bx-ox)/cx; if(t>1){ const y=oy+cy*t; if(y>=y0-40&&y<=y1+40)best=Math.min(best,t); } } }
    if(Math.abs(cy)>1e-4){ for(const by of [y0,y1]){ const t=(by-oy)/cy; if(t>1){ const x=ox+cx*t; if(x>=x0-40&&x<=x1+40)best=Math.min(best,t); } } }
    return Number.isFinite(best)?best:Math.hypot(this.W,this.H);
  }
  // Current beam geometry for THIS frame (shared by damage + render). Returns null
  // outside the active phases so nothing draws/hurts during pure charge/after cutoff.
  _deathRayFrame(){
    const r=this.deathRay; if(!r)return null;
    const a=r.age;
    let phase, firing=false, intensity=0, sweepT=0;
    if(a<r.chargeDur){ phase='charge'; intensity=a/r.chargeDur; }
    else if(a<r.chargeDur+r.sweepDur){ phase='sweep'; firing=true; intensity=1; sweepT=(a-r.chargeDur)/r.sweepDur; }
    else if(a<r.total){ phase='cutoff'; intensity=1-(a-r.chargeDur-r.sweepDur)/r.cutoffDur; }
    else { phase='done'; }
    const ease=sweepT<0.5?2*sweepT*sweepT:1-Math.pow(-2*sweepT+2,2)/2;   // ease-in-out
    const ang=r.start+(r.end-r.start)*ease;
    const L=firing||phase==='cutoff'?this._rayToBounds(r.ox,r.oy,ang):this._rayToBounds(r.ox,r.oy,ang)*0.5;
    // Far half-width swells over the charge, holds through the sweep, snaps to the
    // core on cut-off. Near width stays slim so the beam reads as a tapered lance.
    const w1=(26*Math.min(1,intensity))*(phase==='cutoff'?Math.max(0.12,intensity):1);
    r.ang=ang; r.L=L; r.w1=w1;
    return {phase,firing,intensity,sweepT,ang,L,w1,w0:Math.max(3,w1*0.4)};
  }
  // Advance the death-ray: sweep damage (throttled per enemy) + lifetime.
  tickDeathRay(dt){
    const r=this.deathRay; if(!r||this.done)return;
    r.age+=dt;
    const fr=this._deathRayFrame();
    if(fr&&fr.firing){
      const cosA=Math.cos(fr.ang), sinA=Math.sin(fr.ang);
      for(const e of this.liveEnemies()){
        e._drayCd=Math.max(0,(e._drayCd||0)-dt);
        const dx=e.x-r.ox, dy=e.y-r.oy;
        const along=dx*cosA+dy*sinA;                       // projection onto beam axis
        const perp=Math.abs(-dx*sinA+dy*cosA);             // distance from centreline
        if(along<0||along>fr.L)continue;
        if(perp>fr.w1+(e.r||18)*0.55+10)continue;          // inside the beam body
        if(e._drayCd>0)continue;
        e._drayCd=0.14;                                    // ~7 ticks/sec per enemy, never 60×
        this.resolveHit(e,'me',r.skill,r.dmg*0.3,e.x,e.y); // status + rewind still apply via skill
        if(this.lastUltimate)this.lastUltimate.hits++;
      }
    }
    if(!fr||fr.phase==='done')this.deathRay=null;
  }
  // Render the death-ray: lingering scorch (under) + layered additive beam (over).
  // NO shadowBlur anywhere — the stacked 'lighter' quads ARE the glow.
  // Two active cats + an explicitly ordered bench. Trading places preserves
  // that cat's real battle HP, skills and cooldowns (no free healing).
  rotateReserve(index) {
    if(this.done||this.ultCinematic||this.duoCinematic?.t>0)return false;
    if(this.active>=this.FIELD_CAP)return false; // temporary reinforcement stays temporary
    const pick=this.reserve[index],out=this.me();
    if(!pick||!out||!out.alive)return false;
    const english=window.MorrowwishI18n?.get?.()!=='zh';
    const wait=(this.reserveSwapReadyAt-Date.now())/1000;
    if(wait>0){
      this.game.toast(english?'Switch ready in '+Math.ceil(wait)+'s':'换猫还需 '+Math.ceil(wait)+' 秒');
      return false;
    }
    const incoming=this._benchFighters.get(pick.uid)||this.makeFighter(pick,this.active);
    if(!incoming.alive)return false;
    this._benchFighters.delete(pick.uid);
    out._reinforcement=false;
    this._benchFighters.set(out.cat.uid,out);
    this.reserve[index]=out.cat;
    incoming.i=this.active;incoming._reinforcement=false;
    incoming.x=out.x;incoming.y=out.y;incoming.moving=false;
    incoming.inv=Math.max(incoming.inv||0,0.8);
    this.team[this.active]=incoming;
    this.reserveSwapReadyAt=Date.now()+6000;
    this.vfx.ring(incoming.x,incoming.y,{r0:9,vr:270,life:.38,color:'#b6e3bf',width:4});
    this.game.buildTeamSlots?.();
    this.game.updateSkillLabels?.();
    this.game.toast(english?State.catName(incoming.cat)+' joins the duo!':State.catName(incoming.cat)+' 换上场！');
    window.arcadeMetric?.('bond_tactical_swap',{});
    return true;
  }

  switchTo(i) {
    if (i === this.active || !this.team[i] || !this.team[i].alive) return;
    // Take control of the chosen cat WHERE IT ALREADY STANDS — do not relocate its
    // body to the old cat's spot (that made the other cat visibly teleport across
    // the arena). A brief swap-in i-frame + a marker ring on the new controlled cat.
    const nf = this.team[i];
    nf.inv = Math.max(nf.inv || 0, 0.4);
    this.active = i;
    this.vfx.ring(nf.x, nf.y, { r0: 8, vr: 280, life: 0.35, color: '#9be7c4', width: 3 });
    this.vfx.burst(nf.x, nf.y, { count: 10, color: '#9be7c4', speed: 180, life: 0.4 });
    this.game.toast((window.MorrowwishI18n?.get?.()==='zh'?'切换到 ':'Switched to ')+State.catName(nf.cat)+'！');
    // IMMEDIATELY refresh the move-bar to the new cat's Q/E/basic/ult — do not wait for the
    // per-frame safety net (game.js updateBattleUI _lastActiveIdx check), which left the bottom
    // skill labels showing the PREVIOUS cat's moves after a swap (owner-reported). Keep the frame
    // net too; this just makes the update instant + independent of the UI tick running that frame.
    this.game.updateSkillLabels?.();
  }

  gainUlt(n, actor=null) {
    if (this.firstBattleManual) return;   // day9: fight 1 has no Ultimate (button and meter hidden), so no charge or 'ready' sting
    const before = this.ult;
    this.ult = Math.min(100, this.ult + n);
    // Trait system: onResourceGained for 金豆 电力共享 (shares ult to lowest-ult ally).
    // No-op until traits-p2 PR registers it. gainUlt is the ult meter chokepoint.
    if (n > 0 && actor?.alive && window.CatTraits) {
      window.CatTraits.emit('onResourceGained',
        { battle: this, cat: actor, amount: this.ult-before, newTotal: this.ult });
    }
    // Rising edge: the instant the meter first fills, announce it (banner + sting +
    // button pulse) so players actually press R. (Playtest P2: 0 ults fired in 8
    // battles because reaching 100 was silent.) Once per battle.
    if (before < 100 && this.ult >= 100 && !this._ultAnnounced) {
      this._ultAnnounced = true; this._ultReadyBanner = 1.4;   // #ult-btn already pulses via .ready in updateBattleUI
      this._ultReadyT = 0;                                     // start the unused-timer for re-arm + failsafe
      window.MorrowwishAudio?.effect?.('ready');
    }
  }
  // Nudge players who fill the meter but never press R (the panicky/impatient
  // cohort fired 0 ults). While full & manual: re-flash the ready banner every
  // few seconds, and after a longer idle auto-cast it once so they SEE the payoff.
  tickUltReminder(dt){
    if(this.autoMode||this.ultCinematic){ this._ultReadyT=0; this._ultRemindT=0; return; }
    if(this.ult<100){ this._ultReadyT=0; this._ultRemindT=0; return; }
    this._ultReadyT=(this._ultReadyT||0)+dt;        // total idle-while-ready (drives the failsafe)
    this._ultRemindT=(this._ultRemindT||0)+dt;      // cadence counter for re-flashing the prompt
    if(this._ultRemindT>=3 && this._ultReadyBanner<=0){     // re-arm the prompt periodically
      this._ultReadyBanner=1.2; this._ultRemindT=0;
      window.MorrowwishAudio?.effect?.('ready');
    }
    // No auto-cast (director rev 148 item 2, rule H2): the Ultimate scares the wild cat, so it is always the player's
    // tap. The re-armed banner above keeps naming it; nothing automatic fills 🙈.
    // Day7 bar B: fights 1-4 keep to one goal line, so this extra toast only starts once stakes do (catchCount>=4).
    if(this._ultReadyT>=9 && !this._ultAutoFired && ((window.State?.S?.catchCount)||0)>=4){
      this._ultAutoFired=true;
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      this.game.toast(en?'Ultimate ready: it never fires by itself':'必杀已就绪：它不会自动放');
    }
  }

  // ---- COMBO: every hit extends the chain; higher chain = more dmg + ult ----
  // Combo bonus with DIMINISHING returns so it can't stack multiplicatively with
  // element-effectiveness + STAB into a one-shot. Square-root curve capped at +0.20:
  // ~×1.08 at 10 combo, ~×1.14 at 25, ~×1.18 at ~45, hard cap ×1.20.
  comboMult() { return 1 + Math.min(0.20, Math.sqrt(Math.min(this.combo, 50)) * 0.029); }
  addCombo(n) {
    this.combo += (n || 1);
    this.comboT = 1.3;                                          // drop window (需持续命中)
    if (this.combo > this.comboBest) this.comboBest = this.combo;
    // milestones: juice ramps with the chain (Balatro-style crescendo)
    if (this.combo > 0 && this.combo % 10 === 0) {
      this.comboFlash = 0.5; this.shakeT = Math.max(this.shakeT, 0.15);
      this.gainUlt(6);                                          // chains feed the ult
      const me = this.me();
      // The compact combo chip in the HUD replaces this mid-arena banner.
      this.vfx.ring(me.x, me.y, { r0: 10, vr: 420, life: 0.4, color: '#ffd36b', width: 4 });
      // Do not stack a toast over the battle for each combo milestone.
    }
  }
  breakCombo() {
    // Avoid an extra floating sentence every time a combo ends.
    this.combo = 0; this.comboT = 0;
  }

  spawnProj(x, y, ang, spd, dmg, owner, color, r, kind, skill, life) {
    const L = life || 2.2;
    if(owner==='me')r*=skill?._traitSize||1;
    const p = { x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, dmg, owner, color, r, r0: r, kind, life: L, maxLife: L, ang, skill: skill || null, _traitCaster:owner==='me'?skill?._traitCaster||null:null };
    if (this._debug && owner === 'me') p._firedBy = this._dbgFiringCat;   // debug-log: tag the actual firing cat so projectile hits name the right ally
    // Optional projectile behaviours carried from the skill:
    //  grow  — radius expands over flight (bigger area the longer it travels)
    //  homing— turns toward the owner's target each frame, up to homingTurn rad/s
    //  maxLife— hard flight-time cap (homing shots expire so they can't orbit forever)
    if (skill) {
      if (skill.grow) p.grow = skill.grow;                 // radius multiplier at end of life
      if (skill.homing) { p.homing = skill.homing; p.spd = spd; }
    }
    this.projectiles.push(p);
    return p;
  }

  // 对波 — PROJECTILE CLASH. When a player shot and a wild shot overlap mid-air
  // they collide instead of flying through each other (the anime "wave clash").
  // Each shot's clash POWER = dmg × radius, and the attacker's element can win the
  // exchange: a water jet overpowers an electric bolt, etc. Outcomes:
  //   • power within ~30% → MUTUAL cancel (both pop)
  //   • clear winner → loser pops, winner survives but shrinks/weakens
  // Lobbed AOEs (p.burst), beams and already-dead shots never clash.
  tickProjectileClash(dt) {
    const E = window.Skills;
    const ps = this.projectiles;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      if (a.life <= 0 || a.burst || a._clashImmune) continue;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        if (b.life <= 0 || b.burst || b._clashImmune) continue;
        if (a.owner === b.owner) continue;                 // only cross-side shots clash
        if ((a.owner !== 'me' && a.owner !== 'wild') || (b.owner !== 'me' && b.owner !== 'wild')) continue;
        // BASICS DON'T CLASH: a held basic-attack shouldn't act as a free bullet-cancel
        // wall (playtest: that let a masher face zero incoming damage). Only real SKILL
        // shots wave-clash; basics fly through and must be dodged/out-spaced.
        if ((a.skill && a.skill.isBasic) || (b.skill && b.skill.isBasic)) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) > a.r + b.r + 4) continue;
        // clash power, tilted by element advantage of each shot over the other
        const ael = (a.skill && a.skill.element) || a.element || 'light';
        const bel = (b.skill && b.skill.element) || b.element || 'light';
        const aEff = E && E.effectiveness ? E.effectiveness(ael, bel) : 1;
        const bEff = E && E.effectiveness ? E.effectiveness(bel, ael) : 1;
        const aPow = a.dmg * a.r * aEff;
        const bPow = b.dmg * b.r * bEff;
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        this.vfx.shockwave(mx, my, '#fff');
        this.vfx.burst(mx, my, { count: 8, color: a.color, speed: 150, life: 0.3, r: 2 });
        this.vfx.burst(mx, my, { count: 8, color: b.color, speed: 150, life: 0.3, r: 2 });
        window.MorrowwishAudio?.note?.(520);
        const ratio = aPow / Math.max(1e-3, bPow);
        if (ratio > 1.3) {                                  // a overpowers b
          b.life = 0; a.dmg *= 0.6; a.r = Math.max(4, a.r * 0.8);
        } else if (ratio < 1 / 1.3) {                       // b overpowers a
          a.life = 0; b.dmg *= 0.6; b.r = Math.max(4, b.r * 0.8);
          break;                                            // a is gone; stop pairing it
        } else {                                            // even → mutual cancel
          a.life = 0; b.life = 0;
          break;
        }
      }
    }
  }
  spawnBurst(x,y,_symbol,color,n){
    // Energy dissipates as physical impact sparks, never floating emoji stickers.
    this.vfx.burst(x,y,{count:n||12,color:color||'#ffd36b',speed:150,life:.45,r:3});
  }
  // A number that would rise into a live wild cat's name/HP card moves beside the card, on the side
  // away from its mood bubble (stranger at cf7fcaeb5: damage numbers sat on the enemy nameplate).
  clearOfEnemyCard(x,y){
    const e=(this.enemies||[]).find(o=>o&&o.alive&&Math.abs(o.x-x)<60&&y>o.y-108&&y<o.y-20);
    if(!e)return [x,y];
    const bubble=e.x>(this.W||0)*.75?-1:1;
    return [Math.max(44,Math.min((this.W||9999)-44,e.x-bubble*78)),Math.max(y,e.y-46)];
  }
  // Outgoing hit text never sits on your own cats (scorer A at b239f6ae zh #011-#012: "It wasn't clear who was dealing
  // damage"): it lifts above the cat it would cover.
  clearOfTeam(x,y){
    for(const t of this.team||[])if(t.alive&&Math.abs(x-t.x)<44&&y>t.y-78&&y<t.y+12)y=t.y-84;
    return [x,y];
  }
  floater(x,y,text,color,size,prio){
    [x,y]=this.clearOfEnemyCard(x,y);
    if(!prio)[x,y]=this.clearOfTeam(x,y);
    x=Math.max(40,Math.min((this.W||390)-40,x));   // never cut at the screen edge (scorer A at b814fdd2 en #040)
    // Cap on-screen numerals. When full, drop the oldest NON-priority entry first so
    // important numbers (damage taken on YOUR cats — incl. allies) are never shifted
    // out by the active cat's own outgoing-damage spam. (Ally hits showed no number.)
    const CAP=8;
    if(this.floaters.length>=CAP){
      let i=this.floaters.findIndex(fl=>!fl.prio&&!fl.word);if(i<0)i=this.floaters.findIndex(fl=>!fl.prio);   // A3: numbers go before words
      this.floaters.splice(i<0?0:i,1);
    }
    const word=window.VFX?.isWordCallout?.(text)||false;   // human pace (A3): a word floater stays its reading time
    const life=word?Math.max(2.5,((window.Game?.readMs?.(text)||2500)+300)/1000):.62;   // r17: + the 0.3 s holdLine margin
    this.floaters.push({x,y,text,color,life,max:life,word,
      size:Math.min(22,size||12),prio:!!prio});
  }

  // Persistent animated strokes make each elemental spell recognizable in motion.
  // Draw channeled beams (水枪/flamethrower): a glowing tapered stream from the
  // caster to its reach, with a wavering core so it reads as a live spray.
  // Lingering elemental ground zones (Terraformer): a soft pulsing puddle/patch so
  // the player can see where a reaction can be set up and detonated.
  // VISUAL-ONLY beam endpoint: cut the DRAWN stream at the first enemy body the beam centerline
  // crosses, so a water-jet/water-whip visually STOPS on its target instead of always drawing to
  // full reach past it. Damage/tick geometry is untouched (still uses b._ex/_ey) — this only
  // shortens how far the stream is painted. Returns {ex,ey} (full reach if nothing is hit).
  beamVisualEnd(b){
    const ox=b._ox, oy=b._oy, fx=b._ex, fy=b._ey;
    const dx=fx-ox, dy=fy-oy, full=Math.hypot(dx,dy)||1, ux=dx/full, uy=dy/full;
    const list = b.owner==='me' ? this.liveEnemies() : this.team.filter(t=>t.alive);
    let best=full;
    for(const e of list){
      const t=(e.x-ox)*ux+(e.y-oy)*uy;            // projection of enemy onto beam axis
      if(t<=6||t>=best)continue;                   // behind caster or farther than current cut
      if(this.pointToSeg(e.x,e.y,ox,oy,fx,fy) <= b.width + (e.r||18)*0.5)
        best=t + (e.r||18)*0.5;                    // stop just past the hit body's near edge
    }
    if(best>=full)return {ex:fx,ey:fy};
    return {ex:ox+ux*best, ey:oy+uy*best};
  }
  // Six distinct tiny motifs, drawn BELOW fighters so no face is covered.
  // Fire = warm flame, water = drop, grass = leaf, electric = zigzag,
  // shadow = crescent, light = four-point star. No generic full-screen flash.


  // Real contact often passes the TARGET's impact point as (fx,fy).
  // Deriving knockback from target - impact point then gives (0,0), so
  // recoil/shake look broken despite hitstop and burst VFX working.
  // Fall back to the nearest genuine attacker, never a random direction.
  hitNormal(target,fx,fy,attackerSide='me'){
    let dx=target.x-fx,dy=target.y-fy,dist=Math.hypot(dx,dy);
    if(dist<1){
      const pool=attackerSide==='wild'?this.liveEnemies():this.team;
      const attackers=(pool||[]).filter(c=>c&&c.alive&&c!==target);
      let nearest=null,nearDist=Infinity;
      for(const actor of attackers){
        const dd=Math.hypot(target.x-actor.x,target.y-actor.y);
        if(dd<nearDist){nearDist=dd;nearest=actor;}
      }
      if(nearest){dx=target.x-nearest.x;dy=target.y-nearest.y;dist=Math.hypot(dx,dy);}
    }
    if(dist<1){
      // Exact same center (spawn-overlap): follow the player's facing rather
      // than silently suppressing the contact force.
      const angle=attackerSide==='me'?(this.aim||0):Math.PI;
      dx=Math.cos(angle);dy=Math.sin(angle);dist=1;
    }
    return {x:dx/dist,y:dy/dist,angle:Math.atan2(dy,dx)};
  }

  // HIT-FEEL: add camera trauma (0..1 clamp) with an optional hit-normal direction
  // so the first shake frames kick along the blow. mag ~0.15 basic / 0.35 skill /
  // 0.7 stagger-ult. Also keeps shakeT alive for any legacy reader.
  addShake(mag, aim) {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + mag);
    if (aim != null) { this.shakeDirX = -Math.cos(aim); this.shakeDirY = -Math.sin(aim); }
    this.shakeT = Math.max(this.shakeT, mag * 0.3);
  }

  // ---------------- update ----------------
  tickF1Freeze(dt) {
    this._f1FreezeT = (this._f1FreezeT || 0) + (dt || 0);   // real time while frozen (the stick nub keeps pulsing)
    const e = this._f1Freeze, me = this.me?.(), K = this.game.keys || {}, joy = this.game.joystick;
    const en = window.MorrowwishI18n?.get?.() !== 'zh', touch = !!this.game.isTouch;
    // Director 11:18Z: Dodge appears in fight 3, so the one line names both ways (<= 20 Han).
    this._f1LessonLine = touch ? (en ? 'Push the stick away, or tap Dodge!' : '\u5f80\u53cd\u65b9\u5411\u63a8\u6447\u6746\uff0c\u6216\u70b9\u95ea\u907f\uff01')
      : (en ? 'Press away from it, or Space to dodge!' : '\u6309\u65b9\u5411\u952e\u5f80\u53cd\u65b9\u5411\u8eb2\uff0c\u6216\u6309\u7a7a\u683c\uff01');
    let mx = 0, my = 0;
    if (K['w'] || K['arrowup']) my -= 1;
    if (K['s'] || K['arrowdown']) my += 1;
    if (K['a'] || K['arrowleft']) mx -= 1;
    if (K['d'] || K['arrowright']) mx += 1;
    if (joy && joy.active && (Math.abs(joy.dx) > 0.15 || Math.abs(joy.dy) > 0.15)) { mx += joy.dx; my += joy.dy; }
    if (!e || !e.alive || !me) { this._f1Freeze = null; this._f1LessonLine = null; return; }
    const ax = me.x - e.x, ay = me.y - e.y, al = Math.hypot(ax, ay), ml = Math.hypot(mx, my);
    // Resume on an away push (stacked on it: any direction is away), or a Dodge (tapped: dodgeCd starts; Space: fires on resume).
    const dodged = (me.dodgeCd || 0) > 0 || !!K[' '];
    if (dodged || (ml > 0 && (al < 1 || (mx * ax + my * ay) / (al * ml) > 0.3))) {
      this._f1Freeze = null; this._f1LessonLine = null; this._f1LessonDone = true; this._coachDodged = true;
      e._f1LessonRead = true; e._f1Touched = true; e._f1Stepped = true;
    }
  }

  update(dt) {
    if (this.done) return;
    // PA day12 (C RETURN ea8bfecc): fight 1's first wind-up is a freeze-frame lesson. Time stops with the wild cat
    // holding its wind-up, one line says to push away, the stick pulses away, and play resumes only on an away input.
    if (this._f1Freeze) { this.tickF1Freeze(dt); return; }
    if (this._f1NowT > 0) { this._f1NowT = Math.max(0, this._f1NowT - dt); if (!this._f1NowT) this._f1LessonLine = null; }
    for (const m of this.team || []) if (m && m._clawStagger > 0) m._clawStagger = Math.max(0, m._clawStagger - dt);   // fight 3's cost (supervisor day13 r2: every team cat, a switched-out cat too)
    const realDt = dt;                 // unscaled frame time for cinematic timers
    // Trait system: per-frame poll for traits that need position/stillness/field
    // checks. Each team cat gets its trait polled; trait effect/condition decides
    // what it actually does with the tick. No-op until P1/P2 PRs register traits.
    if (window.CatTraits) {
      for (const f of this.team) {
        if (!f || !f.alive) continue;
        window.CatTraits.emit('onTick', { battle: this, cat: f, dt });
      }
    }
    if(this.coach)this.coachSeconds+=dt;
    // Release queued straight/homing pulse projectiles (crescentFan / tidalPulse). Runs on real
    // frame time (pre tempoScale) so its spacing matches the authored pulseGap seconds.
    this.updatePulseQueue&&this.updatePulseQueue();
    this.ultCd=Math.max(0,this.ultCd-dt); // real frame time, before simulation slowdown
    // Global combat tempo (see this.tempoScale in the constructor — the single source of truth).
    dt *= (this.tempoScale != null ? this.tempoScale : 0.64);
    // Ultimate cinematic: the arena nearly freezes so the full-screen sequence
    // reads as a dramatic beat. Ticks on REAL dt (pre-freeze) so it always lasts 3s.
    if (this.ultCinematic) { this.tickUltCinematic(dt); dt *= 0.06; }
    else this.tickUltReminder(dt);     // re-arm "press R" + failsafe auto-cast (not during the cinematic)
    // perfect-dodge bullet-time: slow the WORLD but keep input responsive
    if (this.slowmo > 0) { this.slowmo -= dt; dt *= 0.35; }
    { const c=this.coach,st=c?.short&&c.steps[c.i];
      this._coachSlow=false;
      if(st&&st.key==='dodge'&&!this._coachDodged&&!this.autoMode&&!this.readFight){const me=this.me?.();   // rev 10: the freeze replaces it
        this._coachSlow=!!me&&(this.enemies||[]).some(e=>this.warnCue(e,me));
        // Capped at 3 s of fight time (about 4.7 s real), and the step-skip timer keeps running (director day5d 2).
        if(this._coachSlow&&(c._coachSlowT||0)<3){c._coachSlowT=(c._coachSlowT||0)+dt;dt*=0.25;}else this._coachSlow=false;}}
    // HITSTOP: a true near-freeze of the SIMULATION (actors/projectiles/AI) on a solid
    // hit — the classic "weight" beat. Crucially the VFX layer keeps running at real
    // time (this._vfxDt below) so impact sparks SNAP outward *during* the freeze (the
    // freeze-then-pop that sells the punch). Never stacks on bullet-time.
    this._vfxDt = dt;                                   // real dt for the vfx layer
    // A short SLOW (not a dead freeze): 0.02 froze the player cat solid so it couldn't
    // nudge out of a follow-up during fast exchanges ("卡原地硬吃技能"). 0.12 keeps the
    // weighty beat but the cat can still inch/dodge; the per-hit `stop` is already brief.
    if (this.hitstop > 0 && this.slowmo <= 0) { this.hitstop = Math.max(0, this.hitstop - dt); dt *= 0.12; }
    this.t += dt;
    if(this._solarUlt){const q=this._solarUlt;q.t-=dt;if(!q.f.alive||q.t<=0){q.f._castRoot=0;this._solarUlt=null;if(q.f.alive){this._pendingUlt={f:q.f,skill:q.skill};this.fireUltimatePayload();}}else q.f._castRoot=q.t;}
    this._lastDt = dt;                                  // shared by steering helpers (orbit/wander timers)
    if (this.coach) this.tickCoach(dt);                 // first-fight guided tutorial
    if (this.shakeT > 0) this.shakeT -= dt;
    if (this.shakeTrauma > 0) this.shakeTrauma = Math.max(0, this.shakeTrauma - 1.8 * dt);
    if (this.flash > 0) this.flash -= dt;
    if (this.comboFlash > 0) this.comboFlash -= dt;
    // 合体技 cut-in: the whole arena is HARD-FROZEN (nobody moves) while the splash
    // art plays. Ticks on REAL dt so it always lasts its full length regardless of
    // hitstop/slowmo. The damage payload is DEFERRED — it only fires at the art's
    // impact beat (splash shows → clears → THEN the attack lands), per design.
    if(this.duoCinematic){
      const v=this.duoCinematic;
      v.t=Math.max(0,v.t-realDt);
      const age=v.max-v.t;
      // Before the strike beat the whole arena is HARD-FROZEN (dt=0, nobody moves)
      // while the splash art plays. At the strike beat the deferred payload fires and
      // the sim un-freezes so the hit's shake/bursts actually animate in the revealed
      // arena — "先显示合体大图，然后消失，然后发出技能".
      if(age<v.strikeAt){dt=0;}
      else if(v.payload){const p=v.payload;v.payload=null;p();}
      if(v.t===0)this.duoCinematic=null;
    }
    // Capture beat: freeze the sim (realDt timer) so the warm "收服" moment reads.
    if (this.captureSeq) { this.tickCaptureSeq(realDt); dt = 0; }
    this.tickDuoField(dt);
    this.tickDeathRay(dt);
    if(this.duoRun){
      this.duoRun.age+=dt;
      if(this.duoRun.age>=this.duoRun.duration)this.duoRun=null;
    }
    for(const v of this.skillStrokes)v.life-=dt;
    this.skillStrokes=this.skillStrokes.filter(v=>v.life>0);
    if(this._travelFX)this._travelFX=this._travelFX.filter(v=>this.t-v.start<.32);
    if((this._medkitCd||0)>0)this._medkitCd=Math.max(0,this._medkitCd-dt);
    if(this.duo){
      this.duoCd=Math.max(0,this.duoCd-dt);
      if([this.duo.a.uid,this.duo.b.uid].every(uid=>this.team.some(f=>f.alive&&f.cat.uid===uid)))
        this.duoCharge=Math.min(100,this.duoCharge+dt*3.2);   // bond resonance charges more slowly than a regular ultimate
    }
    // combo chain decays if you stop landing hits (需持续操作维持)
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0 && this.combo > 0) this.breakCombo(); }
    this.gainUlt(8 * dt);                  // passive charge; active combat charges faster

    this.updateTeamBlackboard();           // SQUAD COORDINATION: shared focus target, computed once/frame
    this.readInput(dt);
    // AUTO duo-cast: do NOT dump it at the very opening. The first-duo SHOWCASE pre-charges duoCharge to
    // 100 (game.js) so a new player sees their duo early — but on AUTO-battle that made the combo fire on
    // frame 1 of the follow-up fight, yanking both cats onto the enemy before anything happened (owner:
    // "第一场收伙伴，第二场一开战就发合体技，被聚到敌方猫身上"). Hold the auto-cast until the fight is a few
    // seconds in AND the duo pair has closed to a sensible range, so it reads as a real mid-fight beat.
    if(this.autoMode&&this.duoReady()&&this.t>=2.4){
      const near=this.liveEnemies().some(e=>this.team.some(f=>f.alive&&
        [this.duo.a.uid,this.duo.b.uid].includes(f.cat.uid)&&Math.hypot(e.x-f.x,e.y-f.y)<360));
      if(near)this.castDuo();
    }

    // tick player cooldowns & timers
    for (const f of this.team) {
      f.t = (f.t || 0) + dt;
      // apply + decay hit knockback on player cats too (boop when struck)
      if (f.kbx || f.kby) {
        f.x = clamp(f.x + f.kbx * dt, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
        f.y = clamp(f.y + f.kby * dt, this.topMargin, this.H - this.bottomMargin);
        const kd = Math.exp(-6 * dt); f.kbx *= kd; f.kby *= kd;
        if (Math.abs(f.kbx) < 4 && Math.abs(f.kby) < 4) { f.kbx = 0; f.kby = 0; }
      }
      // Owner 2026-11-27 Phase 3: _cdMult trait flag was consumed ONLY under the
      // baomao-chain window branch (f._baomaoChainUntil active). Other traits like
      // 露露 thunderYowl that set _cdMult=0.70 never got the speedup even though
      // the semantics are identical (smaller mult → faster cd tick via dt/mul).
      // Apply unconditionally when set. Floor at 0.5 (max 2× speed) to cap runaway.
      // The baomao-chain window remains readable via f._baomaoChainUntil for other
      // traits that want to key off it; the cd math no longer branches on it.
      const cdMul = f._cdMult ? Math.max(.5, f._cdMult) : 1;
      for (const k in f.cd) if (f.cd[k] > 0) f.cd[k] -= dt / cdMul;
      if (f.inv > 0) f.inv -= dt;
      if (f.dashT > 0) f.dashT -= dt;
      else if(f.pounce){
        f.pounce=false;f._pounceSkill=null;f._pounceDmg=null;
        f._dashReach=null;f._dashTravel=0;
      }
      if (f.dodgeCd > 0) f.dodgeCd -= dt;
      // shieldT (barrier) now ticks in tickWards() below — shared by player + enemy so
      // neither side's barrier sticks forever. (Was double-counted here previously.)
      if (f.damageBoostT > 0) f.damageBoostT=Math.max(0,f.damageBoostT-dt);
      // 踩奶 Knead stacks decay together when the rhythm window lapses.
      if (f.kneadT > 0) { f.kneadT=Math.max(0,f.kneadT-dt); if(f.kneadT===0) f.kneadStacks=0; }
      // HoT regen from a `hot` heal (water template tweak): drip until the window lapses.
      if (f.hotT > 0) { f.hotT=Math.max(0,f.hotT-dt); if(f.alive&&f.hp<f.maxhp) f.hp=Math.min(f.maxhp,f.hp+(f.hotRate||0)*dt); }
      if (f.hasteT > 0) f.hasteT=Math.max(0,f.hasteT-dt);   // 静电舔毛 haste window (elec heal tweak)
      if (f._castSlow > 0) f._castSlow=Math.max(0,f._castSlow-dt);   // 后遗症 recovery
      // SAFETY: a root flag with no live cast/beam backing it would freeze the cat
      // forever (the "卡在原地没动" auto-battle bug). Self-heal any orphaned root.
      if (f._castRoot > 0 && this._solarUlt?.f!==f && !(this.pendingCasts||[]).some(c=>c.f===f)) f._castRoot = 0;
      if (f._beamRoot > 0 && !(this.beams||[]).some(b=>b.f===f)) f._beamRoot = 0;
      this.tickWards(f, dt);
      this.tickCatStatus(f, dt);              // DoT + soft-CC (slow) the enemy inflicted
      if (f.hitFlash > 0) f.hitFlash -= dt;
      const vdt2 = this._vfxDt != null ? this._vfxDt : dt;
      if (f.hitWhite > 0) f.hitWhite -= vdt2;
      if (f.hitSquash > 0) f.hitSquash = Math.max(0, f.hitSquash - vdt2 * 2.2);
      if (f._recoilX) f._recoilX *= Math.exp(-10 * vdt2);
      if (f._recoilY) f._recoilY *= Math.exp(-10 * vdt2);
    }
    // Retire a timed bond reinforcement when its window ends.
    if (this.reinforceT > 0) {
      this.reinforceT -= dt;
      if (this.reinforceT <= 0) this.retireReinforcement();
    }
    const me = this.me();

    // ALL your cats are on the field: you control the active one, allies auto-fight.
    for (const f of this.team) {
      if (!f.alive) continue;
      // SHARED dash/pounce/leap travel (same advanceLunge enemies use) — glides over frames, resolves
      // contact on the nearest wild on arrival. (leap arc, dash/pounce glide, contact all inside.)
      this.advanceLunge(f, this.liveEnemies(), 'me', dt);
      // DODGE-ROLL travel (player-only): the dodge sets dashT (i-frames) + _dashAim (flee heading) but is
      // NOT a pounce, so it falls through advanceLunge; give it a brisk sidestep so the roll actually
      // MOVES (the old no-travel dodge froze a chasing frontliner in place). GUARD uses !(f._leapT>0) —
      // `undefined<=0` is false, which once made this dead code. manualActive carve-out: in MANUAL mode
      // readInput already dash-moves the active cat (avoid double-move); AUTO active cat needs it.
      const manualActive = f === this.me() && !this.autoMode;
      const rollBuild = f.cat?.buildType || window.Skills?.buildTypeForBreed?.(f.cat);
      const rollFront = rollBuild === 'tank' || rollBuild === 'fighter' || rollBuild === 'assassin';
      if (!manualActive && rollFront && f.dashT > 0 && !f.pounce && !(f._leapT > 0) && f.rootT <= 0 && !(f._beamRoot > 0) && !(f._castRoot > 0)) {
        const aim = f._dashAim != null ? f._dashAim : (f._aim != null ? f._aim : this.aim);
        const spd = f.speed * 1.9 * this.moveMul(f);          // brisk evasive roll
        f.x = clamp(f.x + Math.cos(aim) * spd * dt, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
        f.y = clamp(f.y + Math.sin(aim) * spd * dt, this.topMargin, this.H - this.bottomMargin);
      }
      // non-active alive cats fight through the shared adaptive planner
      if (f !== me) this.updateAllyAI(dt, f);
    }

    // ---- velocity sampler: team positions are final for this frame, so record a
    // smoothed velocity (EMA) the enemy AI's predictive aim can lead. Player vx/vy
    // were previously never written, so leadAngle was a no-op; this fixes that. ----
    for (const f of this.team) {
      if (!f.alive) continue;
      const nvx = (f.x - (f._px != null ? f._px : f.x)) / Math.max(dt, 1e-3);
      const nvy = (f.y - (f._py != null ? f._py : f.y)) / Math.max(dt, 1e-3);
      f._vx = lerp(f._vx || 0, nvx, 0.2); f._vy = lerp(f._vy || 0, nvy, 0.2);
      f._px = f.x; f._py = f.y;
    }
    // Enemies also get a smoothed velocity sample (from last frame's displacement,
    // since their AI hasn't moved them yet this frame) so the PLAYER's auto-aim can
    // intercept-lead them the same way the enemy leads the player.
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const nvx = (e.x - (e._px != null ? e._px : e.x)) / Math.max(dt, 1e-3);
      const nvy = (e.y - (e._py != null ? e._py : e.y)) / Math.max(dt, 1e-3);
      e._vx = lerp(e._vx || 0, nvx, 0.2); e._vy = lerp(e._vy || 0, nvy, 0.2);
      e._px = e.x; e._py = e.y;
    }
    // observe the player's preferred range (~4 Hz) for cross-battle habit learning
    if (this._obs) {
      this._obs.frames++;
      this._obs.rangeT = (this._obs.rangeT || 0) + dt;
      if (this._obs.rangeT >= 0.25) {
        this._obs.rangeT = 0;
        const am = this.me(), ne = am && this.nearestEnemy(am.x, am.y);
        if (am && ne) { this._obs.rangeSum += Math.hypot(ne.x - am.x, ne.y - am.y); this._obs.rangeN++; }
      }
    }

    // ---- each enemy in the pack runs its own AI (they coordinate; see updateEnemyAI) ----
    // Self-healing pack cast-lock: recompute from who is ACTUALLY telegraphing right
    // now. (The old manual counter leaked — if a telegraphing enemy was frozen or
    // died mid-windup it never released the lock, permanently stalling pack specials.)
    this._novaLock = this.liveEnemies().some(e => e.telegraph > 0) ? 1 : 0;
    // WITHIN-FIGHT ESCALATION (live rubber-band): if the squad is cruising near-full
    // HP after a few seconds, the wild cats "grow desperate" THIS fight — faster
    // fire, two can telegraph at once, less manual breathing room. Threat you feel
    // now, not a +10% statline next run. 0 → 1 as the stomp drags on.
    const teamHpFrac = this.team.reduce((n,f)=>n+Math.max(0,f.hp),0)/Math.max(1,this.team.reduce((n,f)=>n+f.maxhp,0));
    // PLAYER-DANGER FEEDBACK (playtest P0 — "fights are close but you never FEEL it"): track the
    // ACTIVE cat's HP fraction so draw() can paint a focal red vignette + pulse, and remember the
    // fight's lowest dip so the win screen can mark a 险胜/Clutch. All read-only off existing HP —
    // zero balance effect. CRITICAL = below this threshold; one-shot heartbeat sting on first entry.
    const meNow = this.me();
    const meFrac = (meNow && meNow.alive && meNow.maxhp) ? meNow.hp / meNow.maxhp : 1;
    this._dangerFrac = meFrac;                                     // consumed by draw()
    this._minTeamHpDip = Math.min(this._minTeamHpDip == null ? 1 : this._minTeamHpDip, teamHpFrac);
    if (!this.coach) {
      if (meFrac <= this.CRIT_HP_FRAC && !this._inCrit) {
        this._inCrit = true;                                      // entered critical: one heartbeat cue
        if (meNow && meNow.alive) window.MorrowwishAudio?.effect?.('combat_hurt');
      } else if (meFrac > this.CRIT_HP_FRAC + 0.06) {
        this._inCrit = false;                                     // left critical (small hysteresis)
      }
    }
    // Playtest P0 #1 (kiter 8/8 timeouts): _pressure's HP gate at 0.88 meant any chip pause-reset
    // escalation, so a cautious kiter who takes small damage paused the valve forever. Loosen to
    // 0.70 so sustained-chip kiting still accumulates pressure.
    this._pressure = (!this.coach && this.t > 5 && teamHpFrac > 0.70 && !this._stalled)
      ? Math.min(1, (this._pressure || 0) + dt * 0.45) : Math.max(0, (this._pressure || 0) - dt * 0.5);
    // CLOSING / "收网" — a TIME-driven ramp (0 at 45s → 1 at 70s), independent of HP so it is
    // NOT the "player is cruising" rubber-band above. Its job: force a drawn-out fight to RESOLVE
    // by combat before the hard backstop, instead of letting the clock arbitrate it. It ONLY
    // amplifies the CONSEQUENCES OF THE PLAYER LANDING HITS — exactly two effects, both elsewhere:
    // (1) post-stagger poise refill suppressed (so a slow-DPS kiter can chain breaks), and
    // (2) closeBonus = +0..0.25 execute dmg on a sub-28%-HP non-boss. It does NOT drain enemy HP
    // and does NOT touch enemy aggression, so an over-levelled fight stays genuinely hard and a
    // zero-output turtle gets no free progress (no hits → no benefit). A real kiter who IS fighting
    // finally closes in time; a fight you truly can't win ends as the wild cat fleeing (neutral),
    // not a silent clock-loss. (Optional future: ramp enemy fire-rate here too — deferred, unreviewed.)
    // Playtest P0 (impatient persona bails at exactly 18s = ULT_COOLDOWN_SECONDS, with a
    // 45-to-70s _closing ramp that never fires in fights they finish). Pull the ramp forward
    // conservatively (25→45s, not the adversary's 15→35s suggestion which would hit 95% of
    // fights): by ~25s a drawn-out fight starts getting the execute-bonus closing beats, so
    // impatient players see momentum building before their patience cliff. Short clean fights
    // (<25s) are unchanged; the 85s hard backstop + flee semantics stay intact.
    // Playtest w77e6tuzq P0-1 没耐心型 auto-fix (unreviewed, not pushed): closing
    // now ticks on EITHER time OR cumulative enemy-HP-dealt. Previously a pure
    // 25→45s time ramp meant impatient players hit the 18s flee cliff before
    // seeing any execute-bonus / poise-suppress feedback. Now chipping ~20% of
    // enemy-pack HP lights the same ramp, so a player ACTUALLY FIGHTING sees
    // momentum well before the clock. max(time, hp-dealt) keeps short clean
    // fights unchanged + still gives patient kiter a late ramp.
    const _enemies = this.liveEnemies ? this.liveEnemies() : [];
    let _hpFrac = 1;
    if (_enemies.length && _enemies[0]._packMaxHp) {
      let alive = 0, init = 0;
      for (const e of _enemies) { alive += Math.max(0, e.hp || 0); init += e._packMaxHp || e.maxhp || 1; }
      if (init > 0) _hpFrac = alive / init;
    } else if (_enemies.length) {
      // first-frame stamp
      for (const e of _enemies) e._packMaxHp = e.maxhp || 1;
    }
    const _hpDealt = Math.max(0, 1 - _hpFrac);
    this._closing = this.coach ? 0 : Math.max(
      clamp((this.t - 25) / 20, 0, 1),
      clamp(_hpDealt / 0.20, 0, 1)
    );
    // MASH-STALL teach + resolve: if the player keeps throwing ONLY basics while an
    // enemy sits pinned near the un-skilled mash floor (~<20% HP, not staggered), the
    // fight can't end from basics alone. Detect it, pulse a "use a skill" teach beat,
    // suspend the rubber-band so a confused player isn't punished, and hard-resolve
    // after a generous cap so it can never soft-lock into an infinite stalemate.
    if (!this.coach) {
      const pinned = this.liveEnemies().some(e => e.hp / e.maxhp < 0.2 && (e.staggerT || 0) <= 0);
      const onlyBasics = (this.t - (this._lastSkillT || -99)) > 3.5;   // no skill in a while
      // Playtest P0 #1 (masher persona, 0/8 team-wipes): the ORIGINAL mash-stall teach only
      // fired when the player had already PINNED an enemy. A masher who dies at 30s never
      // pins anything — so they never saw the "use a skill" hint in the one battle they
      // most needed it. Add a DYING-MASHER trigger: player is in the HP-crit vignette, hasn't
      // cast a skill in 2s, and the fight has been going long enough (>4s) that it's past the
      // opening coach. Uses existing _dangerFrac/CRIT_HP_FRAC and the same banner.
      // Playtest P0 #2 (same masher, 0/8 at 8.7s mean death): the prior t>15 gate meant the
      // teach never reached deaths <15s. Loosened to t>4 (post-coach) + 2s no-skill window;
      // also fire IMMEDIATE _stalled when _dangerFrac<CRIT so a dying masher sees the banner
      // on the first frame of crit instead of waiting 5s of accumulated stall.
      const dyingNoSkill = this._dangerFrac != null && this._dangerFrac < (this.CRIT_HP_FRAC || 0.25)
        && (this.t - (this._lastSkillT || -99)) > 2 && this.t > 4;
      if (((pinned && onlyBasics) || dyingNoSkill) && !this.autoMode) {
        this._stallT = (this._stallT || 0) + dt;
      } else { this._stallT = Math.max(0, (this._stallT || 0) - dt * 2); }
      // Immediate stall when actively dying without casting — bypass the 5s accumulator so a
      // short-death masher sees the pulsed skill-button banner by frame one of crit.
      // Hard bar A (director 06:4xZ, supervisor day7 #3): no skill prompt in fights 1-4; the backstop timer still runs.
      const earlyNoSkillTeach = ((window.State?.S?.catchCount) || 0) < 4 && !this.masteryChallenge;
      this._stalled = !earlyNoSkillTeach && (this._stallT > 5 || (dyingNoSkill && !this.autoMode));
      if (this._stalled) this._stallBanner = 1.2;         // drawn + pulses the skill buttons
      // Hard backstop: the CLOSING ramp (45→70s) escalates both sides so a winnable fight
      // resolves by combat first; this is only the catch for a true stalemate (can't kill it,
      // not dying either). Pushed to ~85s so the escalation gets its full window, and framed as
      // the wild cat FLEEING (neutral "got away", not a scored defeat) — result='flee' already
      // renders that screen. An over-levelled fight the player genuinely can't win still ends
      // here, honestly, as the prey escaping rather than a silent clock-loss at full HP.
      if (this.t > 85 && !this.done) this.timeCap();
    }
    // First-fight coach: while teaching move/attack/skill, enemies stand down so a
    // brand-new player can learn the controls without taking damage.
    const coachHold = this.coachHoldsEnemies();
    const vdt = this._vfxDt != null ? this._vfxDt : dt;   // hit-feel visuals run real-time
    for (const e of this.enemies) {
      if (e.flash > 0) e.flash -= dt;
      if (e.hitWhite > 0) e.hitWhite -= vdt;
      if (e.hitSquash > 0) e.hitSquash = Math.max(0, e.hitSquash - vdt * 2.2);
      if (e._recoilX) e._recoilX *= Math.exp(-10 * vdt);
      if (e._recoilY) e._recoilY *= Math.exp(-10 * vdt);
    }
    for (const e of this.liveEnemies()) {
      this.tickWards(e, dt);                           // protect/reflect/barrier timers
      if (e.wardCd > 0) e.wardCd -= dt;
      if (e.lobCd > 0) e.lobCd -= dt;                  // per-enemy AOE throttle
      if (e.smashCd > 0) e.smashCd -= dt;              // per-enemy must-dodge-heavy throttle
      // apply + decay hit knockback (independent of AI so even a frozen/casting enemy flies back)
      if (e.kbx || e.kby) {
        e.x = clamp(e.x + e.kbx * dt, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
        e.y = clamp(e.y + e.kby * dt, this.topMargin, this.H - this.bottomMargin);
        const decay = Math.exp(-6 * dt); e.kbx *= decay; e.kby *= decay;   // slower = knockback reads over ~5-6 frames
        if (Math.abs(e.kbx) < 4 && Math.abs(e.kby) < 4) { e.kbx = 0; e.kby = 0; }
      }
      // CONTACT SWIPE: a wild cat that gets right on top of a cat claws it (short
      // cd), routed through resolveHit so dodge i-frames and shields fully negate.
      // Makes melee range genuinely dangerous — you can't just stand in the pack.
      // C RETURN f54b8d76 item 1 (supervisor day8 round 1): fight 1's claw is a timed strike the player can read.
      // Every strike winds up for 1.0 s under the 「！」 cue (warnCue: 0 < swipeCd < 1.0; human pace C2, was 0.7), a landed claw costs at least
      // 6% max HP after mitigation (still floored at 1), and a strike that MISSES (my cat stepped back or dodged) leaves the wild
      // cat open for 1 s (+50% in hurtEnemy, a gold ring, no text). Later fights keep the old contact swipe.
      // Plan rev 10: fight 1 keeps the timed claw only as "it will claw" (no freeze, ring, free whiff or pounce); fight 3 has the loop.
      const f1Strike = (this.firstBattleManual || this.readFight) && !this.autoMode && !coachHold && !(e._beamRoot > 0);
      if (f1Strike) {
        const teach = !!this.readFight;
        const me1 = this.me?.(), near1 = !!me1 && me1.alive && Math.hypot(me1.x - e.x, me1.y - e.y) < (teach ? 260 : 200);   // = warnCue's band (day14: 260 in fight 3)
        const armed = e.swipeCd > 0;
        // Supervisor day14 #3: a chilled/dizzy (frozen) wild cat neither closes in nor times a strike (its 「！」 would be hidden);
        // a bound (rooted) one still closes in and claws: with binds blocking the close-in a ranged binder never met a 2nd 「！」
        // (day14 check, range style; re-tested on the hold-trigger build: gaps 6.9-7.1 s or none), which is the deciding item.
        const pinned = teach && !!e.frozen;
        const reach1 = !!me1 && Math.hypot(me1.x - e.x, me1.y - e.y) < (e.r || 20) + (me1.r || 20) + 8;
        if (armed && !pinned) { e.swipeCd -= dt; if (reach1) e._f1Touched = true; }      // was my cat in claw reach during the wind-up?
        if (armed && e.swipeCd >= 1.0) { e._cueT = null; e._cueNear = false; }   // supervisor day14 #4: no stale cue across wind-ups
        if (armed && e.swipeCd < 1.0 && e._cueT == null) { e._cueT = this.t; e._cueNear = near1; }   // rule H: when this 「！」 began; day14: a cue begun in the band commits (it shows and resolves even if I back off)
        const near1r = near1 || (teach && !!e._cueNear);                           // day14: 'near' for the strike that resolves
        // Plan rev 10 (fight 3): a telegraphed strike commits. The wild cat holds its spot through the 1.0 s wind-up (knockback
        // still moves it), so stepping away on the 「！」 actually leaves its reach.
        if (teach && armed && e.swipeCd > 0 && e.swipeCd < 1.0) { if (e._windX == null) { e._windX = e.x; e._windY = e.y; } else if (!(e.kbx || e.kby)) { e.x = e._windX; e.y = e._windY; } else { e._windX = e.x; e._windY = e.y; } }
        else { e._windX = null; e._windY = null; }
        // PA day12: the first wind-up that reaches the warning freezes the game once (the lesson); later ones are free.
        // Supervisor day12: once per battle (a 2-cat pack froze twice when the flag was per wild cat).
        if (teach && armed && near1 && !this._f1LessonDone && !this._f1Freeze && e.swipeCd > 0 && e.swipeCd < 0.9 && this.warnCue(e, me1)) this._f1Freeze = e;
        // C RETURN 1dfde586 part (b) (day11): a read is MY input stepping away (stick or keys pointing away from the wild cat)
        // during the wind-up, or a dodge. Hit knockback that shoves the wild cat out of reach while I mash does not count.
        // Supervisor day13 r2: only while the 「！」 shows (swipeCd < 1.0); away input in the 0.9 s quiet time is not a read.
        if (armed && e.swipeCd < 1.0 && me1 && (me1._mvx || me1._mvy)) {
          const ax = me1.x - e.x, ay = me1.y - e.y, al = Math.hypot(ax, ay) || 1, ml = Math.hypot(me1._mvx, me1._mvy) || 1;
          if ((me1._mvx * ax + me1._mvy * ay) / (al * ml) > 0.3) e._f1Stepped = true;
        }
        // Director day14 #1 (C NOT SHIP ee30443c4: a skills-and-duo stranger kept its range and fight 3 ended with no 2nd 「！」):
        // in fight 3 an idle (or quiet-time) wild cat that my cat stays 200+ px from closes in (fast, to 120 px) after 1.5 s
        // (0.5 s once the lesson is done), so the next wind-up comes within about 3 s of the lesson for every play style.
        if (teach && !pinned && (!armed || e.swipeCd > 1.0) && me1 && me1.alive && Math.hypot(me1.x - e.x, me1.y - e.y) > 200) {
          e._idleT = (e._idleT || 0) + dt;
          if (e._idleT > (this._f1LessonDone ? 0.5 : 1.5)) { const d = Math.hypot(me1.x - e.x, me1.y - e.y) || 1, go = Math.min(d - 120, 320 * dt); if (go > 0) { e.x += (me1.x - e.x) / d * go; e.y += (me1.y - e.y) / d * go; } }
        } else e._idleT = 0;
        if (!armed && e.swipeCd <= 0) { if (near1) e.swipeCd = 1.0; }          // idle: wind up once my cat comes near
        else if (armed && e.swipeCd <= 0) {                                      // the strike resolves this frame
          let landed = false;
          // C HOLD 1dfde586 (day10): fight 1's FIRST strike always whiffs, even on a player who stands still, and opens the
          // gold ring, so a masher sees the loop once; from the second 「！」 on, it is the player's own read.
          // It is spent only on a strike that resolves near my cat (one that would land or pounce), never on one I already left.
          // PA day12: the free whiff is now the lesson strike only (the player pushed away during the freeze).
          const firstFree = !!e._f1LessonRead && !e._f1FirstDone; if (firstFree) e._f1FirstDone = true;
          // Supervisor day8 r2/r3: a cat that kept its distance through the wind-up gets POUNCED: the wild cat lunges
          // up to 160 px, which covers the whole 200 px wind-up band, so no standing-off spot is safe.
          // Plan rev 10 (PA day13, C: "Took -1 anyway; damage is trivial"): in fight 3 only a read escapes. A cat that was
          // knocked or drifted out of reach without stepping away or dodging is pounced too, so mashing pays the cost.
          // Supervisor day13 #2: in fight 3 my own step away is a read from any distance in the band (a ranged cat that backs
          // off on the 「！」 is not pounced); with no away input, standing off or being knocked out of reach is pounced.
          // Rule H (director 22:49Z, day14): in fight 3 a Dodge is a read only if it began at or after this 「！」 began;
          // an earlier dodge is a guess (its i-frames still protect, but it opens no ring and does not stop the pounce).
          const cueDodge = !!me1 && (teach ? (me1._dodgeT != null && e._cueT != null && me1._dodgeT >= e._cueT - 1e-6 && (me1.dodgeCd || 0) > 0) : (me1.dodgeCd || 0) > 0.2);
          const readNow = ((teach || e._f1Touched) && e._f1Stepped) || cueDodge;
          // Fight 3: only a dodge's i-frames protect my cat from the cost; hit i-frames from other blows do not.
          const safe1 = !!me1 && me1.inv > 0 && (!teach || (me1.dodgeCd || 0) > 0.2);
          if (teach && !firstFree && near1r && !reach1 && !safe1 && !readNow) {
            const d = Math.hypot(me1.x - e.x, me1.y - e.y), stop = (e.r || 20) + (me1.r || 20), go = Math.min(teach ? 240 : 160, d - stop);   // day14: covers fight 3's 260 band
            if (go > 0) { e.x += (me1.x - e.x) / d * go; e.y += (me1.y - e.y) / d * go; this.vfx.burst?.(e.x, e.y, { count: 6, color: '#ff6b8a', speed: 120, life: .25, r: 2 }); }
          }
          if (firstFree) this.vfx.slash(e.x, e.y, me1 ? Math.atan2(me1.y - e.y, me1.x - e.x) : 0, '#ffd166', 34, 0.6);   // the claw swings at air
          else for (const tf of this.team) {
            if (!tf.alive || (tf === me1 ? safe1 : tf.inv > 0)) continue;
            if (Math.hypot(tf.x - e.x, tf.y - e.y) < (e.r || 20) + (tf.r || 20) + 8) {
              const hp0 = tf.hp;
              this.resolveHit(tf, 'wild', { element: e.element }, e.dmg * 0.9, (e.x + tf.x) / 2, (e.y + tf.y) / 2);
              // A claw that got through (no dodge or shield) costs at least 6% max HP after mitigation, floored at 1.
              // Plan rev 10 section 2 (fight 3): tanking costs >= 10% max HP, a 0.5 s stagger with no attacks, and the combo.
              const got = hp0 - tf.hp, want = (tf.maxhp || 0) * (teach ? 0.10 : 0.06);
              if (teach && got > 0 && tf === me1) { tf._clawStagger = 0.5; this.breakCombo?.(); this._clawCosts = (this._clawCosts || 0) + 1; }
              if (got > 0 && got < want && tf.alive) { const extra = Math.min(want - got, tf.hp - 1); if (extra > 0) { tf.hp -= extra; this.vfx.text?.(tf.x, tf.y - 30, '-' + Math.round(got + extra), '#ff6b8a', 16); } }
              this.vfx.slash(tf.x, tf.y, Math.atan2(tf.y - e.y, tf.x - e.x), '#ff6b8a', 40, 0.9); landed = true; break;
            }
          }
          // A miss that opens it: my cat was in claw reach during the wind-up and stepped out before the strike, or
          // dodged in the last second. Standing off at range gets pounced instead; hit i-frames alone open nothing.
          const inReach1 = !!me1 && Math.hypot(me1.x - e.x, me1.y - e.y) < (e.r || 20) + (me1.r || 20) + 8;
          const dodged1 = cueDodge;
          const read1 = ((teach || e._f1Touched) && e._f1Stepped && !inReach1) || dodged1;   // day11: my own step away, or a dodge
          e._f1Touched = false; e._f1Stepped = false; e._warnUntil = 0; e._cueT = null; e._cueNear = false;                  // the 「！」 clears as the strike resolves
          // Director day14 #1: the lesson strike starts the clock; the first uncoached strike near my cat after it ends the hold.
          if (teach && firstFree) this._f1LessonEndT = this.t;
          else if (teach && near1r && e._f1FirstDone && !this._read2Done) { this._read2Done = true; this._read2At = this.t; this._read2Read = !landed && read1; }
          if (near1r) e._f1Strikes = (e._f1Strikes || 0) + 1;                       // per-wild-cat strike count (scorer hook)
          if (!landed && firstFree) { this._f1NowT = 1.0; this._f1LessonLine = window.MorrowwishI18n?.get?.() !== 'zh' ? 'Hit it now!' : '\u73b0\u5728\u6253\uff01'; }
          if (teach && !landed && (firstFree || (near1r && read1))) { e._openT = 1.0; e._opens = (e._opens || 0) + 1; this.vfx.ring?.(e.x, e.y, { r0: (e.r || 20) + 26, vr: -40, life: 1.0, color: '#ffd166', width: 3 }); }
          e.swipeCd = near1r ? 1.6 : 0;                                            // 0.6 s quiet (was 0.9), then the next 1.0 s wind-up; the claw cycle stays 1.6 s (human pace C2: was 0.7)
        }
      } else {
      e._cueT = null; e._cueNear = false;   // supervisor day14 #4: the fight-3 cue state never outlives its block
      if (e.swipeCd > 0) e.swipeCd -= dt;
      // Human pace C2 (PA 12-25, scorer B at cfb481ccf): the later-fight contact claw is telegraphed too. A claw lands
      // only after a 1.1 s wind-up under the 「！」 (warnCue: 0 < swipeCd < 1.0 within 170 px): first contact starts the
      // wind-up instead of clawing at once, and a cat that stays in contact claws every 1.1 s (was every 0.8 s); warnCue's band is swipeCd < 1.1, so the 「！」 shows the whole wind-up, >= 1 s at any frame rate.
      if (!coachHold && !(e._beamRoot>0) && e.swipeCd <= 0) {
        let touching = false;
        for (const tf of this.team) {
          if (!tf.alive || tf.inv > 0) continue;
          if (Math.hypot(tf.x - e.x, tf.y - e.y) < (e.r || 20) + (tf.r || 20) + 8) {
            touching = true;
            if (!e._clawArmed) { e._clawArmed = true; e.swipeCd = 1.1; break; }   // wind up first
            this.resolveHit(tf, 'wild', { element: e.element }, e.dmg * 0.9, (e.x + tf.x) / 2, (e.y + tf.y) / 2);
            e.swipeCd = 1.1; this.vfx.slash(tf.x, tf.y, Math.atan2(tf.y - e.y, tf.x - e.x), '#ff6b8a', 40, 0.9);
            break;
          }
        }
        if (!touching) e._clawArmed = false;   // the wind-up ran out with no one in reach: the next contact winds up again
      }
      }
      if (e.staggerT > 0) e.staggerT = Math.max(0, e.staggerT - dt); // 3s break window
      if (e._openT > 0) e._openT = Math.max(0, e._openT - dt);       // fight 1's opening after a missed strike (C f54b8d76 item 1)
      if (e._castSlow > 0) e._castSlow = Math.max(0, e._castSlow - dt);
      if (e._windT > 0) e._windT = Math.max(0, e._windT - dt);         // C2 wind-up of a rotation skill or a basic shot (updateEnemyAI)
      // Never regenerate partially damaged poise. ONLY a full break unlocks
      // recovery, and the stagger vulnerability must finish before any refill.
      if(e.poiseRecovering && e.staggerT<=0){
        // At the end of the 3s stagger, refill and unlock another break. During the CLOSING
        // phase the refill is SUPPRESSED (down to ~45% at full closing) so the player's poise
        // pressure sticks and a slow DPS build can chain breaks to a finish before the backstop —
        // a consequence of the player's own hits, never free enemy-HP loss.
        const refill = 1 - 0.55 * (this._closing || 0);
        e.poise=Math.round(e.poiseMax*refill);e.poiseRecovering=false;
        e.poiseComboHits=0;e.poiseLastHitAt=-99;
      }
      const canAct = this.tickStatus(e, dt);          // DoT + CC; false = frozen this frame
      if (coachHold) { e.pose = 'idle'; e.telegraph = 0; e._windT = 0; e._windKind = null; }   // tutorial: hold fire
      else if (e.alive && canAct) this.updateEnemyAI(dt, e, me);
      else if (e.alive) { e.pose = 'idle'; e.telegraph = 0; e._windT = 0; e._windKind = null; }  // frozen: drop any windup, stand still
    }

    // ---- 对波: opposing projectiles clash mid-field (signature 羁绊之旅 feel) ----
    this.tickUmbralLobs(dt);
    this.tickProjectileClash(dt);
    // ---- projectiles ----
    for (const p of this.projectiles) {
      // HOMING: steer toward the nearest valid target, capped turn rate, keep speed.
      if (p.homing) {
        const tgt = p.owner === 'me' ? this.nearestEnemy(p.x, p.y) : this.nearestEnemyTeamCat({ x: p.x, y: p.y });
        if (tgt) {
          const want = Math.atan2(tgt.y - p.y, tgt.x - p.x);
          let d = want - p.ang; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
          const turn = Math.max(-p.homing * dt, Math.min(p.homing * dt, d));
          p.ang += turn; p.vx = Math.cos(p.ang) * p.spd; p.vy = Math.sin(p.ang) * p.spd;
        }
      }
      // CONTINUOUS ACCEL (crescentFan): speed ramps up every frame with distance/time
      // travelled, no cap. Flight direction is locked at release (p._accelAng). Range
      // is effectively unlimited — the projectile only expires via life timeout or
      // off-screen cull further down.
      if(p._accel && p._accelAng != null){
        p.spd = (p.spd || 0) + p._accel * dt;
        p.vx = Math.cos(p._accelAng) * p.spd;
        p.vy = Math.sin(p._accelAng) * p.spd;
      }
      const previousX=p.x,previousY=p.y;
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      // GROW: radius swells over flight for a widening hitbox / bigger area coverage.
      if (p.grow) { const age = 1 - Math.max(0, p.life) / (p.maxLife || 2.2); p.r = p.r0 * (1 + (p.grow - 1) * age); }
      // BALL LIGHTNING grow + split-on-miss. Smooth interp r0 → rMax over 5s of
      // flight. Only AFTER 600px travelled without a hit does it discharge into 3
      // homing orblets each dealing 33% of parent dmg (so 3×.33 ≈ one direct hit —
      // split is miss-insurance, not an upgrade). Parent's life is 6.5s so at
      // 108px/s it can actually reach 600px before timing out (~5.6s).
      if(p.kind==='lightningOrb'&&!p._lioSplit){
        const age=this.t-(p._lioBorn||this.t);
        p.r=(p._lioR0||13)+((p._lioRMax||20)-(p._lioR0||13))*Math.min(1,age/5);
        const travelled=Math.hypot(p.x-(p._lioStartX||p.x),p.y-(p._lioStartY||p.y));
        if(travelled>=600){
          p._lioSplit=true;p.life=0;
          const childDmg=p.dmg*0.33, ownerAng=p.ang||Math.atan2(p.vy,p.vx);
          const childSk={...(p.skill||{element:'elec'}),homing:5.0,isDerived:true,
            appliesTag:'shock',power:(p.skill?.power||1)*0.33};
          for(let k=0;k<3;k++){
            const off=(k-1)*0.55, ang=ownerAng+off;
            const sx=p.x+Math.cos(ang)*6, sy=p.y+Math.sin(ang)*6;
            const child=this.spawnProj(sx,sy,ang,130,childDmg,'me','#ffe5a0',
              7,'lightningOrb',childSk,1.6);
            if(child){child._lioBorn=this.t;child._lioR0=7;child._lioRMax=7;
                     child._lioSplit=true;} // children don't re-split
          }
          this.vfx.ring(p.x,p.y,{r0:8,vr:140,life:.28,color:'#ffe5a0',width:3});
          this.vfx.burst(p.x,p.y,{count:14,color:'#fff2b8',speed:180,life:.32,r:2.4});
          continue;
        }
      }
      // RIBBON TRAIL: keep a short position history; drawProjectiles renders it as an
      // additive tapered streak (wide/bright head → transparent tail) instead of the
      // old fading-dot string. (VFX research: additive tapered ribbon.)
      if (!p.burst) {
        p._hist = p._hist || [];
        p._hist.push(p.x, p.y);
        const maxPts = 9;
        if (p._hist.length > maxPts * 2) p._hist.splice(0, p._hist.length - maxPts * 2);
      }
      // A lobbed AOE flies OVER enemies to its landing point, then bursts (it does
      // not collide on contact). Show its target ring; detonate on arrival/expiry.
      if (p.burst) {
        this.vfx.ring(p.burst.tx, p.burst.ty, { r0: p.burst.r, vr: 0, life: 0.08, color: p.burst.col, width: 2 });
        if (p.life <= 0 || (p.burst.skill?.id!=='meteor' && Math.hypot(p.x - p.burst.tx, p.y - p.burst.ty) < 16)) { this.burstAt(p); p.life = 0; }
        continue;
      }
      // Intercept at the physical wall plane BEFORE the projectile reaches a
      // teammate. One mirror wall shields all cats standing behind its span.
      if(this.interceptWallProjectile(p,previousX,previousY))continue;
      if (p.owner === 'me') {
        for (const e of this.liveEnemies()) {
          if (e.flash <= 0 && e.inv <= 0 && Math.hypot(p.x - e.x, p.y - e.y) < p.r + 22) {
            if(p._volley){
              const count=p._volley.hitsByEnemy.get(e.i)||0;
              if(count>=p._volley.maxHitsPerEnemy){p.life=0;continue;}
              p._volley.hitsByEnemy.set(e.i,count+1);
            }
            const r = this.resolveHit(e, 'me', p.skill || { element: p.element }, p.dmg, p.x, p.y, p);
            if (r.reflected) break;            // bounced back — projectile lives, now enemy-owned
            if(p.kind==='crescent'&&r.dealt>0)this.skillStrokes.push({kind:'moonImpact',x:e.x,y:e.y,angle:Math.atan2(p.vy,p.vx),radius:32,life:.38,max:.38});
            if(p.kind==='lightningOrb'&&r.dealt>0){
              this.vfx.impact(p.x,p.y,'#ffe1a1');
              this.vfx.burst(p.x,p.y,{count:15,color:'#b6d5ff',
                speed:130,life:.28,r:2.5});
            }
            // Direct, single-target fireball. The compact contact burst is not an AOE.
            if (p.kind === 'fireball' && r.dealt > 0) {
              this.vfx.burst(p.x,p.y,{count:12,color:'#ffd18b',speed:120,life:.25,r:2.5});
            }
            p.life = 0;                         // landed or blocked: consume it
            break;
          }
        }
      } else {
        // enemy shot hits ANY alive team cat it overlaps
        for (let ti = 0; ti < this.team.length; ti++) {
          const tf = this.team[ti];
          if (!tf.alive || tf.inv > 0) continue;
          if (Math.hypot(p.x - tf.x, p.y - tf.y) < p.r + tf.r * 0.7) {
            // VOLLEY BUDGET (symmetric with the player path above): a multi-pellet enemy fan
            // (弹幕/castVolley owner 'wild') may hit the SAME cat at most maxHitsPerEnemy times,
            // so a 5-dart barrage can't delete one frontliner in a single cast. Keyed on the team
            // slot index. Without this, every pellet lands on whoever it overlaps (蓝莓 "like paper").
            if (p._volley) {
              const count = p._volley.hitsByEnemy.get(ti) || 0;
              if (count >= p._volley.maxHitsPerEnemy) { p.life = 0; break; }
              p._volley.hitsByEnemy.set(ti, count + 1);
            }
            const r = this.resolveHit(tf, 'wild', p.skill || { element: p.element }, p.dmg, p.x, p.y, p);
            if (r.reflected) break;
            p.life = 0;
            break;
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter(p => p.life > 0 && p.x > -20 && p.x < this.W + 20 && p.y > -20 && p.y < this.H + 20);

    this.tickPendingCasts(dt);           // heavy-skill wind-up (前摇) before the cast fires
    this.tickBeams(dt);                  // channeled 水枪/flamethrower continuous damage
    this.tickFields(dt);                 // Terraformer elemental ground zones (drip + detonate)

    this.vfx.holdWords = this.cutInUp();   // r21: word callouts wait under a cut-in band
    this.vfx.update(this._vfxDt != null ? this._vfxDt : dt);   // VFX run real-time so sparks pop DURING hitstop
    for (const q of this.particles) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 60 * dt; q.life -= dt; }
    this.particles = this.particles.filter(q => q.life > 0);
    // Damage numbers pop while combat is in hitstop; they use real clock time
    // like sparks instead of stretching strangely during simulation slowmo.
    const floaterDt=this._vfxDt!=null?this._vfxDt:dt;
    // r21: a word floater does not age while a cut-in band covers the arena (the duo cut-in ticks vfx time).
    const cutIn=this.cutInUp();
    for(const fl of this.floaters){if(fl.word&&cutIn)continue;fl.y-=(fl.word?12:40)*floaterDt;fl.life-=floaterDt;}
    this.floaters = this.floaters.filter(fl => fl.life > 0);

    // win when the whole pack is down; "captureReady" when any enemy is low
    const live = this.liveEnemies();
    const wasReady = this.captureReady;
    this.captureReady = live.some(e => e.hp / e.maxhp < 0.28);
    // Finisher beat: the first frame a wild cat drops into capture range, punch a
    // brief slowmo + flash + banner so the "收服它！" moment actually lands (it used
    // to be a silent toast). Fires once per ready-transition, not every frame.
    // Human pace C1 (PA ruling 4): "Keep attacking to tame it!" is decision text; it stays while the cat can be tamed
    // and only fades (1.2 s) once that no longer applies. The draw still clears it when the capture starts. Never raised
    // while a coach step or the fight-3 read is running (code review: it hid the coach card's 「躲开这一扑」 at 1 HP).
    const coachOn = this.captureCoachOn();
    if (this.captureReady && !wasReady) {
      this.slowmo = Math.max(this.slowmo, 0.4); this.flash = Math.max(this.flash, 0.3);
      this.shakeT = Math.max(this.shakeT, 0.15);
      const low = live.find(e => e.hp / e.maxhp < 0.28);
      if (low) this.vfx.ring(low.x, low.y, { r0: 10, vr: 420, life: 0.5, color: '#ffd36b', width: 7 });
      // r21 (checker F at d41b66aca): under a coach step the banner waits; it comes up when the step ends if the cat is still tamable.
      if (coachOn) this._capturePending = true; else { this._captureBanner = 1.2; this._captureShown = 0; }
      window.MorrowwishAudio?.effect?.('ready');
    }
    if (this._capturePending && (!this.captureReady || this.captureSeq)) this._capturePending = false;
    else if (this._capturePending && !coachOn) { this._capturePending = false; this._captureBanner = 1.2; this._captureShown = 0; }
    // r18: once shown it stays its reading time + 0.3 s (Game.readLife) even if the cat stops being tamable at once.
    // r21: the reading hold no longer depends on coachOn (a step that starts mid-read waits; the coach card is hidden meanwhile).
    if (this._captureBanner > 0) { this._captureShown = (this._captureShown || 0) + dt;
      const unread = this._captureShown < (window.Game?.readLife?.(window.MorrowwishI18n?.get?.() !== 'zh' ? 'Keep attacking to tame it!' : '继续攻击，收服它！') || 2.8);
      this._captureBanner = (!this.captureSeq && (unread || (this.captureReady && !coachOn))) ? Math.max(this._captureBanner, 1.2) : this._captureBanner - dt; }
    if (this._ultReadyBanner > 0) this._ultReadyBanner -= dt;
    if (this._ultResultBanner > 0 && !this.ultCinematic && !this.duoCinematic) this._ultResultBanner -= dt;   // r21: only while drawn (battle.js draw gate)
    if (this._stallBanner > 0) this._stallBanner -= dt;
    const packN = this.enemies.length;
    // Each control scheme gets its own legible instruction. Mobile users
    // should never be told to use a mouse or Space key.
    const touch=!!this.game.isTouch;
    const english=window.MorrowwishI18n?.get?.()!=='zh';
    this.hint=this.autoMode
      ?(this._autoLastAction&&this.t-(this._autoLastAt||0)<2.5
        ?'🤖 智能自动 · '+this._autoLastAction
        :'🤖 智能自动 · 自动放技能、闪避、必杀 · 点击集火')
      :touch
        ?(this.captureReady
          ?(english?'Wild cat almost tamed! Keep attacking!':'野猫快被收服了！继续攻击！')
          :this.ult>=100&&this.ultCd<=0
            ?(english?'Ultimate ready! Tap the cyclone button':'必杀技已准备好，点击旋风按钮')
            :(english?'Slide left to move · Hold right to attack · Tap Dodge'
              :'左侧滑动移动 · 右侧按住攻击 · 点击闪避'))
        :(this.captureReady?'野猫斗志快耗尽了，继续攻击收服它！'
          :(this.ult>=100&&this.ultCd<=0?(english?'Ultimate ready — press R':'必杀能量已满！按 R 释放')
            :(packN>1?`野猫群 ${live.length}/${packN} 只 · 鼠标瞄准 · Q/E 技能`
              :'鼠标瞄准 · 左键猫爪 · Q/E 技能 · 空格闪避')));


    if(this._stalled&&!this.autoMode)this.hint=english?(touch?'Tap a skill to break guard':'Use Q or E to break guard'):(touch?'点击技能破防':'使用 Q 或 E 技能破防');
    if(this.coach&&!this.autoMode){
      const step=this.coach.steps[this.coach.i];
      if(step)this.hint=english?step.en:step.zh;
    }
    // CAPTURE-not-KO moment (你不是打死它，是收服它): when the last wild cat's 斗志
    // empties, don't just win — play a brief capture beat (the cat stops fighting, a
    // warm ring + hearts pull it in) before finishing. tickCaptureSeq() calls finish.
    if (live.length === 0 && !this.done) {
      if (!this.captureSeq) this.startCaptureSeq();
    }
  }
  // r21: a keyed coach step or the fight-3 read is running (the capture banner is not raised then).
  captureCoachOn() { return !!this.coach?.steps?.[this.coach.i]?.key || (!!this.readFight && !this._read2Done); }
  // r21: a cut-in band (ultimate, duo or spotlight; battle-draw.js drawCatCutin) is over the arena.
  cutInUp() { return !!this.ultCinematic || this.duoCinematic?.t > 0 || (!!this.spotlightCinematic && Date.now() < this.spotlightCinematic.endsAt); }
  // Begin the warm capture sequence over the last downed wild cat.
  startCaptureSeq() {
    const e = this._lastDropped || this.enemies[this.enemies.length - 1];
    this.captureSeq = { t: 1.35, max: 1.35, x: e ? e.x : this.W / 2, y: e ? e.y : this.H / 2,
      sp: e ? e.sp : null, cat: e };
    if (e) { e.pose = 'idle'; e.captured = true; }     // it sits down, no longer hostile
    this.slowmo = Math.max(this.slowmo, 0.5);
    this.flash = Math.max(this.flash, 0.25);
    this.enemyProjectiles = [];                         // clear any darts still in the air
    window.MorrowwishAudio?.effect?.('capture');
  }
  // Tick the capture beat; warm ring + rising hearts, then finish(true).
  tickCaptureSeq(dt) {
    const s = this.captureSeq; if (!s) return;
    s.t = Math.max(0, s.t - dt);
    const age = s.max - s.t, k = age / s.max;
    // converging warm ring pulling the cat "home"
    if (Math.random() < dt * 14) this.vfx.ring(s.x, s.y, { r0: 44 * (1 - k) + 8, vr: -120, life: 0.4, color: '#ffd36b', width: 3 });
    if (Math.random() < dt * 9) this.spawnBurst(s.x + (Math.random() * 40 - 20), s.y - 10, '❤', '#ff9bb4', 1);
    if (s.t === 0) { this.captureSeq = null; window.MorrowwishAudio?.effect?.('combat_win'); this.finish(true); }
  }

  nearestEnemy(x, y) {
    let best = null, bd = 1e9;
    for (const e of this.liveEnemies()) { const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
    return best;
  }
  // ---- soft target lock: the enemy the player is focusing ----
  // Keeps the same target across frames (hysteresis) so auto-aim doesn't thrash
  // as the pack orbits. Falls back to nearest when the lock dies or is unset.
  lockedEnemy() {
    if (this._lockIdx != null) { const e = this.liveEnemies().find(x => x.i === this._lockIdx); if (e) return e; this._lockIdx = null; }
    return null;
  }
  lockAt(x,y){
    if(this.autoMode)return false;
    const live=this.liveEnemies();
    let best=null,dist=1e9;
    for(const e of live){
      const d=Math.hypot(e.x-x,e.y-y);
      if(d<dist){dist=d;best=e;}
    }
    if(!best)return false;
    // Touch targets must be larger than a fingertip, even for tiny breeds.
    const radius=this.game.isTouch?Math.max(51,best.r?best.r+27:51):
      Math.max(36,best.r?best.r+20:45);
    if(dist>radius)return false;
    this._lockIdx=best.i;
    this.vfx.ring(best.x,best.y,{r0:12,vr:90,life:.33,color:'#f6d781',width:2});
    return true;
  }
  // Cycle the lock to the next live enemy (Tab on desktop, button on mobile).
  cycleTarget() {
    const live = this.liveEnemies();
    if (!live.length) { this._lockIdx = null; return; }
    let i = live.findIndex(e => e.i === this._lockIdx);
    const next = live[(i + 1) % live.length];
    this._lockIdx = next.i;
    this.vfx.ring(next.x, next.y, { r0: 10, vr: 260, life: 0.3, color: '#ffd36b', width: 3 });
  }
  // the enemy the player's aim/attacks target (nearest to aim direction from active cat)
  targetEnemy() {
    const f = this.me();
    const ax = Math.cos(this.aim), ay = Math.sin(this.aim);
    let best = null, bs = -1e9;
    for (const e of this.liveEnemies()) {
      const dx = e.x - f.x, dy = e.y - f.y, d = Math.hypot(dx, dy) || 1;
      const dot = (dx / d) * ax + (dy / d) * ay;             // alignment with aim
      const score = dot * 2 - d / 400;                        // prefer aligned + near
      if (score > bs) { bs = score; best = e; }
    }
    return best || this.nearestEnemy(f.x, f.y);
  }

  // Enemy preferred engagement band, from its ROLE and equipped skill kind — the
  // mirror of kitRangeBand for wild cats. Ambusher/melee-skill cats rush into a
  // small band; sharpshooters and ranged/beam skills kite at a wider band; others
  // hold a mid band. The learned favRange knob still crowds a kiter / kites a brawler
  // by sliding the band, and aggro pulls it slightly inward as the fight heats up.
  enemyRangeBand(e) {
    const sk = e.skill;
    const melee = sk && (sk.kind === 'melee' || sk.kind === 'dash' || sk.kind === 'leap' || sk.kind === 'pounce');
    const ranged = sk && (sk.kind === 'projectile' || sk.kind === 'beam' || sk.kind === 'aoe');
    let min, max;
    if (e.role === 'ambusher' || melee) { min = 40; max = 120; }        // rush into claw range
    else if (e.role === 'sharpshooter' || ranged) { min = 120; max = 185; }  // ranged standoff pulled in from 170/250 so a melee cat can actually catch a fleeing shooter (owner: reduce kiting)
    else { min = 95; max = 165; }                                       // skirmisher / elite mid band
    // aggro (1 − hp) pulls the band slightly inward as it gets desperate
    const pull = (e.aggro || 0) * 40; min = Math.max(32, min - pull); max = Math.max(min + 40, max - pull);
    // LEARNED: slide the band to attack the player's comfort zone (crowd a kiter / kite a brawler)
    if (this.aiP && this._aiConf) { const s = (0.5 - this.aiP.favRange) * 60 * this._aiConf; min = clamp(min + s, 32, 260); max = clamp(max + s, min + 40, 320); }
    // Playtest P0 #1 (kiter 8/8 timeouts): under _closing (time+hit-progress ramp), collapse
    // the standoff band inward so wild cats WALK INTO a mirror-kiter instead of mirror-kiting
    // forever. At full closing (1.0), min shrinks ~30% and max ~40% → the gap force-closes.
    const closingPull = this._closing || 0;
    if (closingPull > 0) {
      min = Math.max(32, min * (1 - 0.30 * closingPull));
      max = Math.max(min + 40, max * (1 - 0.40 * closingPull));
    }
    return { min, max };
  }

  // ---- per-enemy AI with PACK COORDINATION ----
  // Coordination: enemies spread out (separation), surround the player from
  // different angles, and stagger their telegraphed specials so the player
  // always has a gap to dodge into (no simultaneous novas).
  updateEnemyAI(dt, e, meIgnored) {
    // target the nearest ALIVE team cat (so the enemy engages whoever's closest)
    let me = null, md = 1e9;
    for (const tf of this.team) { if (!tf.alive) continue; const d = Math.hypot(tf.x - e.x, tf.y - e.y); if (d < md) { md = d; me = tf; } }
    if(e._bondLureUntil>this.t)
      me=this.team.find(f=>f.alive&&f.cat.uid===e._bondLureUid)||me;
    if (!me) return;
    const dx = me.x - e.x, dy = me.y - e.y;
    if(e.reflectT>0)e._wallDesiredAngle=Math.atan2(dy,dx);
    const dist = Math.hypot(dx, dy) || 1;
    e.t += dt;
    e.face = dx < 0 ? -1 : 1;
    if (e.inv > 0) e.inv -= dt;
    if (e.dodgeCd > 0) e.dodgeCd -= dt;
    if(e._beamRoot>0){e.pose='idle';return;} // fixed-aim wild channel: no movement or overlapping AI casts
    e.aggro = 1 - e.hp / e.maxhp;
    const hpFrac=e.hp/e.maxhp;
    // Elites visibly change behavior at half HP; SSR have a second last stand.
    const nextPhase=e.rIdx>=3&&hpFrac<.24?2:e.rIdx>=2&&hpFrac<.52?1:0;
    if(nextPhase>e.phase){
      e.phase=nextPhase;e.specialMeter=Math.max(e.specialMeter||0,78);e.dodgeCd=0;   // phase change primes (not instant-fires) the next special
      this.vfx.ring(e.x,e.y,{r0:18,vr:540,life:.65,color:'#ffb370',width:7});
      this.vfx.burst(e.x,e.y,{count:17,color:'#ff9c82',speed:220,life:.6});
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      this.game.toast(en?(e.sp.name+(nextPhase===2?' makes a final stand!':' changes tactics!'))
        :('⚠️ '+e.sp.name+(nextPhase===2?'进入最后反击！':'改变战术，开始反击！')));
    }

    // reactive dodge of the nearest incoming player shot
    let threat = null, threatT = 1e9;
    for (const p of this.projectiles) {
      if (p.owner !== 'me') continue;
      const rx = e.x - p.x, ry = e.y - p.y;
      const pv = Math.hypot(p.vx, p.vy) || 1;
      const t = (rx * p.vx + ry * p.vy) / (pv * pv);
      if (t < 0 || t > 0.5) continue;
      const cx = p.x + p.vx * t, cy = p.y + p.vy * t;
      if (Math.hypot(e.x - cx, e.y - cy) < 34 && t < threatT) { threat = p; threatT = t; }
    }
    let ax = 0, ay = 0;
    const reflectGuard=e.reflectT>0?this.reflectGuardDirection(e,me,'me'):null;
    if (reflectGuard) {
      ax=reflectGuard.x;ay=reflectGuard.y; // shield faces toward the player shot
    } else if (threat && e.dodgeCd <= 0) {
      const pv = Math.hypot(threat.vx, threat.vy) || 1;
      let nx = -threat.vy / pv, ny = threat.vx / pv;
      if ((e.x < this.W / 2) === (nx < 0)) { nx = -nx; ny = -ny; }
      ax = nx; ay = ny; e.dodgeCd = 0.5 - e.rIdx * 0.07; e.pose = 'play';
      if (e.rIdx >= 1) this.vfx.burst(e.x, e.y, { count: 3, color: '#cfe', speed: 120, life: 0.2 });
    } else if((e.role==='sharpshooter'||
         ['projectile','beam','chain'].includes(e.skill?.kind)) &&
         this.wallFlankVector(e,me,'wild')){
      const flank=this.wallFlankVector(e,me,'wild');
      ax=flank.x;ay=flank.y;
    } else {
      // KIT-AWARE, LESS-PREDICTABLE engagement. Each enemy has a preferred band from
      // its role/skill kind: an ambusher RUSHES into melee, a sharpshooter KITES at
      // range, others hold a mid band. We PURSUE when past the band, EVADE when inside
      // it, and STRAFE within it on a randomized orbit that periodically flips (with
      // occasional feints) — never the old fixed `this.t*0.4` circle. A persistent
      // wander + a per-enemy slot offset keep packmates from tracing the same arc.
      const band = this.enemyRangeBand(e);
      const dxp = me.x - e.x, dyp = me.y - e.y, dp = Math.hypot(dxp, dyp) || 1;
      const nx = dxp / dp, ny = dyp / dp;
      if (dp > band.max + 6) {                 // PURSUE: lead the target a touch so it actually closes
        const ps = e.speed * (1 + e.aggro * .4) || 150, tl = Math.min(1.2, dp / (ps + 1));
        const aimX = me.x + (me._vx || 0) * tl, aimY = me.y + (me._vy || 0) * tl;
        const gl = Math.hypot(aimX - e.x, aimY - e.y) || 1;
        ax = (aimX - e.x) / gl; ay = (aimY - e.y) / gl;
      } else if (dp < band.min - 6) {          // EVADE: back off toward the band — but only HALF-
        // heartedly (mix in a sideways strafe), so a melee cat that has closed the gap can stick to
        // it instead of being out-run forever. A pure −nx/−ny full-speed flee made ranged enemies
        // un-catchable for a no-gap-closer frontliner (owner: "降低 kite"). 60% back-off, 40% orbit.
        const dir = this.orbitSign(e, '_eorbit', dt);
        ax = -nx * 0.6 - ny * dir * 0.4; ay = -ny * 0.6 + nx * dir * 0.4;
      } else {                                 // STRAFE: orbit on a flipping sign + range-correction
        const dir = this.orbitSign(e, '_eorbit', dt);
        ax = -ny * dir; ay = nx * dir;
        const mid = (band.min + band.max) * 0.5, corr = clamp((dp - mid) / 110, -0.5, 0.5);
        ax += -nx * corr; ay += -ny * corr;
      }
      // persistent wander (organic drift) + small per-enemy slot bias so a pack spreads
      const w = this.wanderVec(e, '_ewander', dt);
      ax += w.x * 0.22; ay += w.y * 0.22;
      // separation from packmates (don't clump; sq-dist early-out)
      for (const o of this.liveEnemies()) {
        if (o === e) continue;
        const sx = e.x - o.x, sy = e.y - o.y, sd2 = sx * sx + sy * sy;
        if (sd2 < 4900 && sd2 > 1) { const sd = Math.sqrt(sd2); ax += (sx / sd) * 0.8; ay += (sy / sd) * 0.8; }
      }
    }
    // ENEMY AGGRESSION RAMP (playtest w1dgyb0za P0-1 kiter 99% idle auto-fix,
    // unreviewed, not pushed): if the player has dealt no damage for N seconds,
    // scale enemy approach speed up linearly 1.0 → 1.6× over the window t∈[4,10]s
    // of idle. Resets the moment any player damage lands (this._lastOffenseT).
    // Keeps pressure strictly on enemy MOVEMENT (no passive/skill collisions).
    const idle = this._lastOffenseT == null ? this.t : (this.t - this._lastOffenseT);
    const aggrMul = 1 + 0.6 * Math.max(0, Math.min(1, (idle - 4) / 6));
    // 束缚 bind ROOTS the enemy (no movement) but it can still aim + fire below.
    const spd=e.rooted?0:e.speed*(1+e.aggro*.4+e.phase*.16)*aggrMul*this.moveMul(e); // all slows, including reflect wall
    e.x = clamp(e.x + ax * spd * dt, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
    e.y = clamp(e.y + ay * spd * dt, this.topMargin, this.H - this.bottomMargin);
    if (spd>0.001 && Math.hypot(ax,ay)>0.07) {
      e._moveFacing=Math.atan2(ay,ax);
      if(e.reflectT>0)e._wallDesiredAngle=Math.atan2(me.y-e.y,me.x-e.x);
    }
    if(Math.abs(ax)>.07)e.face=ax<0?-1:1;
    e.motion=(ax||ay)?Math.min(1,Math.hypot(ax,ay)):.05;
    e.stride=(e.stride||0)+dt*(6+spd*.052)*e.motion;
    if (e.pose !== 'play') e.pose = (ax || ay) ? 'walk' : 'idle';

    // ---- reactive ward: an enemy that's thinking defends itself (SR/SSR more often) ----
    if (e.wardCd <= 0 && e.rIdx >= 1 && !e.protectT && !e.reflectT && !(e.shieldT > 0.25)) {
      this.enemyMaybeWard(e, me, dist);
    }
    // telegraphed special (staggered: only ONE enemy telegraphs at a time, pack-wide)
    if (e.telegraph > 0) {
      // INTERRUPT: enough burst damage during a heavy windup CANCELS the cast and
      // staggers the enemy — the payoff for reading the telegraph and committing.
      if (e.castInterruptible && (e.castDmgTaken || 0) >= (e.castDmgBudget || Infinity)) {
        this.interruptEnemyCast(e);
        return;
      }
      e.telegraph -= dt;
      // Re-pin smash disc to the LIVE active cat during the first half of the windup
      // so a cat-swap (or the active cat walking away) doesn't leave an orphan red circle
      // in empty grass. Lock in the late half so dodge timing stays meaningful.
      if (e.telegraphKind === 'smash' && e.smashTarget && (e.telegraph / (e.telegraphMax || 1)) > 0.5) {
        const liveMe = this.me?.();
        if (liveMe && liveMe.alive) { e.smashTarget.x = liveMe.x; e.smashTarget.y = liveMe.y; }
      }
      if (Math.random() < 0.5) this.vfx.burst(e.x, e.y, { count: 1, color: '#ff4d6d', speed: 40, life: 0.3 });
      if (e.telegraph <= 0) { this.unleashEnemySpecial(e, me); }   // lock auto-clears next frame (recomputed)
      return;
    }
    e.special -= dt;
    // CHARGE the SPECIAL meter from 0 → 100 (each enemy its own, like the player's ult). Rate is
    // derived from the old specialCd so cadence is preserved once charged: a cat that used to re-fire
    // every ~specialCd seconds fills 100 in ~specialCd seconds. A hurt/aggressive cat charges a touch
    // faster. The meter (not a cooldown) is the sole gate below, so the opening is always quiet.
    if ((e.specialMeter || 0) < 100) {
      // Refill to 100 over ~(specialCd + 5)s — the +5 makes the FIRST special land mid-fight (~8–10s
      // from a −headstart) instead of the old 3s cooldown, while later recharges still pace at roughly
      // specialCd once the meter's rolling. Aggro/pressure nudge it faster so a heated fight escalates.
      const fillSecs = Math.max(2.4, (e.specialCd || 3.2)) + 5;
      const rate = 100 / fillSecs;
      e.specialMeter = Math.min(100, (e.specialMeter || 0) + dt * rate * (1 + (e.aggro || 0) * 0.4));
    }
    // CHARGE the enemy ult meter over the fight (SR+ with a signature ult only). Fills steadily
    // plus a little faster while hurt, so it becomes available roughly once mid-to-late fight —
    // reaching full is the cue for the charged-ult telegraph below. One per fight (ultFired).
    if (e.ultSkill && !e.ultFired && e.ultMeter < 100) {
      const hurt = 1 - e.hp / e.maxhp;
      // Do NOT pile the ult onto a LOSING player: when the team is badly hurt (avg HP < ~40%) the
      // charge nearly stalls, so the enemy's biggest move lands on players who are CRUISING (and can
      // read/interrupt it), not on those already drowning — the one-directional problem the playtests
      // flagged. Full speed when the player is healthy; a trickle when the player is on the ropes.
      const teamFrac = (() => { let hp = 0, mx = 0; for (const t of this.team) { if (!t) continue; hp += Math.max(0, t.hp); mx += t.maxhp || 0; } return mx ? hp / mx : 1; })();
      const losing = teamFrac < 0.40 ? Math.max(0.15, teamFrac / 0.40) : 1;   // 0.15–1 throttle
      e.ultMeter = Math.min(100, e.ultMeter + dt * (6.5 + hurt * 5) * losing);
    }
    // Per-kind engagement: nova is a point-blank punish, pounce is an ambusher's
    // close leap, barrage is mid-range, AoE-lob reaches out. Pick the kind that
    // fits the CURRENT distance instead of casting from across the arena. Only one
    // enemy telegraphs at a time.
    // Under high within-fight pressure a SECOND enemy may telegraph at once.
    const lockCap = (this._pressure || 0) > 0.6 ? 2 : 1;
    if ((e.specialMeter || 0) >= 100 && (this._novaLock || 0) < lockCap) {
      let kind = null;
      // MUST-DODGE HEAVY (重击): when the player is dominating — either across fights
      // (stompStreak) or cruising untouched within THIS fight (_pressure) — a wild cat
      // winds up a big, slow, UNBLOCKABLE smash on a clearly-drawn danger disc. Shields
      // only chip it; the answer is to physically leave the circle (dodge/move). This is
      // the defensive forcing function the combat lacked. Generous windup = a reaction
      // test, not a reflex check. Own cooldown so it never spams.
      // Fire in ORDINARY fights too (not just SR/SSR or a flawless streak), so the
      // one unavoidable dodge test isn't invisible to the exact player who mashes.
      // Gate on collection progress (catchCount) instead of rarity so true beginners
      // in their first couple fights are still spared. Lower _pressure trigger +
      // faster accrual mean a cruising player meets a "leave the circle" test early.
      const pastTutorial = (State.S.catchCount || 0) >= 2;
      // Owner 2026-11-26 + 5-cycle P1 consensus (wb4kwxa4y/w6hmojrj6/wrtiogrp8/woebtgclk/wmxn087xn):
      // smash is the ONE forcing function that teaches shield+dodge+ult but it's gated on
      // `dominating` (stomp≥0.3 OR pressure≥0.35) — cruising mashers never trigger it. Lower the
      // gate so "healthy-but-not-stomping" ALSO qualifies, and add a floor rule: after 6s of
      // combat with the active cat still ≥85% HP and zero dodges used, FORCE a smash scheduling.
      const dominating = (this._stomp || 0) >= 0.15 || (this._pressure || 0) >= 0.20;
      const _obs = this._obs || {};
      const me = this.me?.();
      const hpFloor = me && me.alive ? me.hp / Math.max(1, me.maxhp) >= 0.85 : false;
      const noDodges = (_obs.dodges || 0) === 0;
      const forcedFloor = pastTutorial && this.t > 6.0 && hpFloor && noDodges && (e.smashCd || 0) <= 0;
      // CHARGED ULT first: meter full → the enemy commits its signature ult (telegraphed +
      // interruptible, reduced power). Highest priority so a full meter always resolves.
      if (e.ultSkill && !e.ultFired && e.ultMeter >= 100 && dist < 360) kind = 'enemyUlt';
      // Adversary P0 wnghvvbag fix 1: forcedFloor smash reach extended to 520 so disciplined
      // kiters (320-480u standoff) actually get hit by their own forcing function. Dominating
      // path keeps 300 reach unchanged. If kiter walks out of the disc, _obs.dodges increments
      // and forcedFloor auto-deactivates (self-balancing). (auto-fix, unreviewed, not pushed)
      else if (pastTutorial && (e.smashCd || 0) <= 0 && ((dominating && dist < 300) || (forcedFloor && dist < 520))) kind = 'smash';
      else if (dist < 150 && (me.rootT > 0 || me.frozen || e.aggro > 0.4)) kind = 'nova';     // close + punish window
      else if (dist < 220 && e.role === 'ambusher' && (e.challenge || 0) > 0) kind = 'pounce';  // ambusher leap
      // Big-AOE lob is now rarer (30%, SR+ only) and on its own cooldown so the
      // screen isn't constantly full of ground bursts; mostly a focused barrage.
      else if (dist >= 130 && dist < 340) kind = (e.rIdx >= 1 && (e.lobCd||0) <= 0 && this.rng() < 0.3) ? "lob" : "volley";
      else if (dist < 320) kind = 'volley';
      if (kind) {
        if (kind === 'lob') e.lobCd = 7 + this.rng() * 3;                             // per-enemy AOE throttle
        if (kind === 'smash') {
          // Owner 2026-11-26: tighten 9+rng*3 → 6+rng*2 so a second smash can appear
          // the same fight if the first was ignored — dodging has to be a learned habit.
          e.smashCd = 6 + this.rng() * 2;                                             // per-enemy heavy throttle
          // land the smash where the player IS NOW (predictive but generous) so there's
          // time to walk out of the telegraphed disc.
          e.smashTarget = { x: me.x, y: me.y };
        }
        e.special = Math.max(2.6, e.specialCd - e.aggro * 1.5) + this.rng();          // +recovery floor
        e.specialMeter = 0;                                                            // spent → recharge from 0
        e.telegraphKind = kind;
        this._novaLock = 1;                                   // pack cast-lock: others keep basic-firing
        // the heavy winds up longer (readable) than ordinary specials; the charged ult is the
        // longest/most readable wind-up of all (a clear "burst it or brace" moment).
        e.telegraph = Math.max(1.0, (kind === 'enemyUlt' ? 1.7 : kind === 'smash' ? 1.4 : Math.min(1.2, 0.8 + e.rIdx * 0.1)) * (this.aiReact || 1));   // human pace C2: never under 1 s
        e.telegraphMax = e.telegraph;
        // INTERRUPT WINDOW: the heavy casts (nova + smash + the charged ult) can be CANCELLED if
        // you burst the enemy hard enough during the windup — a read-and-punish, not just a dodge.
        // The ult has a slightly larger budget (it's the biggest commit) but is still interruptible —
        // bursting it both cancels the hit AND wastes the whole charge.
        e.castInterruptible = (kind === 'nova' || kind === 'smash' || kind === 'enemyUlt');
        // Interrupt budget as a fraction of enemy maxHP. For the charged ult, scale the fraction UP
        // when the player out-levels the wild (easy to deny a weak over-leveled SR's ult) and DOWN
        // when under-leveled (so it isn't trivially cheesed, but isn't unreachable either). Flat
        // ~0.28 at level; clamps to a fair 0.18–0.40 band across the gap.
        const ultBudgetFrac = kind === 'enemyUlt'
          ? Math.max(0.18, Math.min(0.40, 0.28 + (this._levelGap || 0) * 0.02))
          : 0.22;
        e.castDmgBudget = e.maxhp * ultBudgetFrac;
        e.castDmgTaken = 0;
        e.telegraphAim = this.leadAngle(e, me, 300);          // predictive lead (see leadAngle)
        if (kind === 'enemyUlt') this.game.toast(window.MorrowwishI18n?.get?.()==='zh'?'⚠️ 野猫蓄力必杀 — 打断它！':'⚠️ Wild cat charging its ULTIMATE — interrupt it!');
        else if (kind === 'nova') this.game.toast('⚠️ 野猫在蓄力大招！');
        else if (kind === 'smash') this.game.toast(window.MorrowwishI18n?.get?.()==='zh'?'⚠️ 重击来袭 — 离开红圈！':'⚠️ Heavy smash — leave the red circle!');
        return;
      }
    }

    // REAL SKILL ROTATION (敌我同一套): before the hardcoded basic pellet, if a rotation skill is
    // off-cooldown AND in reach, CAST IT BY ITS KIND (castEnemySkill) — so a wild cat actually uses
    // 咳毛球/烈焰罩/横扫 like a player's Q/E, not just basic + the big special. One cast per frame; the
    // quiet opener (rotReady) + per-slot cd floor keep it from machine-gunning real skills.
    if (e.rotReady > 0) e.rotReady -= dt;
    for (let s = 0; s < (e.rotation ? e.rotation.length : 0); s++) {
      if ((e.skillCd[s] || 0) > 0) e.skillCd[s] -= dt;
    }
    // Human pace C2 (PA ruling 12-25, spec v2 C2: every enemy attack is telegraphed >= 1 s before it can hurt): a rotation
    // skill and a basic shot both wind up ENEMY_WIND_S under the 「！」 (warnCue: e._windT > 0) before they fire. The wind-up
    // comes out of the attack's own cooldown: a skill keeps its cycle, a basic shot's cycle is max(1.65 s, its cd) (0.6 s of quiet).
    const ENEMY_WIND_S = 1.05;
    let windDone = null;
    if (e._windT > 0) return;                                 // still winding up (counted down every frame with _castSlow): the 「！」 stays, nothing fires
    if (e._windKind != null) { windDone = e._windKind; e._windKind = null; }   // wound up: this frame's attack fires (or is dropped)
    // One 「！」 at a time, each its own read: a new wind-up waits while a claw is (or is about to be) under the cue, and
    // for 1.0 s after any cue ends (the drawn 「！」 is held 0.6 s, so 0.4 s shows no cue), so the cue never runs on and the
    // fight-3 lesson (step back on the 「！」) holds.
    const cueNow = this.warnCue(e, me);
    if (cueNow) e._cueOffT = this.t;
    const clawBand = this.readFight ? 260 : this.firstBattleManual ? 200 : 170;
    const clawSoon = e.swipeCd != null && e.swipeCd > 0 && e.swipeCd < 1.0 + ENEMY_WIND_S + 0.6 && dist < clawBand;
    const windOk = !cueNow && !clawSoon && this.t - (e._cueOffT ?? -99) >= 1.0;
    if (e.rotReady <= 0 && e.telegraph <= 0 && !(e._castSlow > 0) && e.rotation && e.rotation.length) {
      for (let s = 0; s < e.rotation.length; s++) {
        if ((e.skillCd[s] || 0) > 0) continue;
        if (windDone != null && windDone !== s) continue;       // the wound-up attack fires first
        const sk = e.rotation[s];
        if (!sk) continue;
        const reach = this.skillEngageReach(sk, 169);          // SAME reach gate the player uses
        if (dist > reach) continue;
        // never fire a reflectable shot into a cat's reflect wall (bounces back as self-damage)
        if ((sk.kind === 'projectile' || sk.kind === 'beam' || sk.kind === 'chain') &&
            (this.reflectCovers(me, e.x, e.y) || this.wallBlockingLine(e.x, e.y, me.x, me.y, 'wild'))) continue;
        if (windDone !== s) { if (!windOk) break; e._windT = ENEMY_WIND_S; e._windKind = s; return; }   // C2: wind up first (one cue at a time)
        this.castEnemySkill(e, me, sk);
        e._lastAttackT=this.t;
        e.skillCd[s] = Math.max(1.4, Math.max(2.4, sk.cd || 3)/(e.status?.suppress>0?.6:1) - ENEMY_WIND_S);  // the skill's own cd (floored), less its wind-up
        // Owner 2026-11-28 fix B (A+B+C): wild Q/E recovery was 0.6s floor; pair with
        // player close-range 1.0s floor (fix A at :2919) so both sides share the same
        // readable cadence. Match the player's kind-gate: only melee/dash/pounce/leap
        // or explicit heavy skills eat the 1.0s pin — ranged wild skills stay mobile,
        // same as player side (avoids the band-fitness-style pin-ranged pitfall).
        const _wildCloseRange = sk.heavy || ['melee','dash','pounce','leap'].includes(sk.kind);
        e._castSlow = sk.castSlow || (_wildCloseRange ? 1.0 : 0.6); // 后遗症: readable/punishable recovery
        // Owner 2026-11-26 "敌人攻击不要钱": stall the basic fire after casting a real
        // skill so a volley doesn't instantly chain into a projectile stream. ≥1.1s
        // of basic silence lets the player actually see + punish the cast window.
        e.fireCd = Math.max(e.fireCd, 1.1);
        return;                                                 // one action this frame
      }
    }
    // normal aimed fire — only within effective range, with a cadence floor so a
    // wounded enemy can't machine-gun. Predictively led.
    e.fireCd -= dt;
    if (e.fireCd <= 0 && dist < 340 && windDone == null) { if (windOk) { e._windT = ENEMY_WIND_S; e._windKind = 'shot'; } return; }   // C2: wind up first (one cue at a time)
    if (e.fireCd <= 0 && dist < 340 && windDone === 'shot') {
      // Manual play is harder than letting the AI dodge for you, so give a human
      // pilot ~25% more breathing room between enemy shots (auto mode stays brisk).
      // Within-fight pressure tapers that ease away and speeds fire as a stomp drags.
      let manualEase = (this.autoMode ? 1 : 1.12) - (this._pressure || 0) * 0.3;
      // OPENING GRACE (owner: 手动更宽容; playtest P0 — manual players get deleted in the
      // first few seconds before they orient). CASUAL + MANUAL only: slow enemy fire a lot
      // for the first ~4s of the fight, decaying to the steady ease, so a human always gets
      // a reaction window from frame 1. Auto mode + hardcore are untouched.
      // Full grace for manual casual; reduced (60%) grace for a losing auto player (_autoAssist).
      const graceScale = (!this.autoMode && this.difficultyMode !== 'hardcore') ? 1 : this._autoAssist;
      if (graceScale > 0) {
        // Playtest P0 #4: auto-mode fights ended ~15s — grace window of 4s was too short to
        // see even one duo cast + skill rotation. Stretch window to 6s (decay t/4 → t/6) so
        // enemy cadence stays ~35% slower through the first full beat. Manual still gets its
        // full +55% opening punch; auto gets the longer-tail version of the same curve.
        const grace = Math.max(0, 1 - this.t / 6);        // 1 at t=0 → 0 by 6s (was 4s)
        manualEase *= 1 + 0.55 * grace * graceScale;      // up to ~+55% (manual) / ~+22% (auto baseline)
      }
      // _pressure (0..1) ramps when the player is turtling at high HP without engaging (ln 4461).
      // Before: _pressure only tightened the aim-lock cap (ln 5007) and manualEase damper (ln 5102),
      // so a cautious kiter faced identical shot cadence after 60s of poke-and-retreat. Playtest P0 #1
      // (kiter persona, 8 neutral timeouts in a row — no escalation). Now: at full pressure the enemy
      // fires up to ~38% faster, so turtle play is actively punished instead of ignored. 1.0 at pressure=0.
      // Owner 2026-11-26 "野生猫咪的普攻是不是没有cd": the 0.60s floor still
      // read as "no cd" because suppress×0.6 could drop it to 0.36s. Raise floor
      // to 0.95s AND apply the floor AFTER the suppress divisor so the floor is
      // the real minimum, not a pre-boost value.
      const pressureBoost = 1 + 0.30 * (this._pressure || 0);
      const closingFireBoost = 1 + 0.25 * (this._closing || 0);
      e._lastAttackT=this.t;
      // Owner 2026-11-27 Phase 3: _fireRateMult (trait flag set by e.g. 夜夜 mengmai-silence
      // on hit targets, traits.js:799) had NO consumer. Wire here — a <1 multiplier scales
      // cd UP (slower fire), a >1 would scale cd DOWN. Applied after rawCd compute and
      // BEFORE the 0.95 floor so the floor remains the real minimum.
      const fireRateMul = e._fireRateMult || 1;
      const rawCd = e.fireRate * (1 - e.aggro * 0.35) * (e.slowed ? 1.8 : 1) * manualEase
        / (pressureBoost * closingFireBoost) / (e.status?.suppress>0?.6:1) / fireRateMul;
      e.fireCd = Math.max(0.6, Math.max(0.95, rawCd) - ENEMY_WIND_S);   // HARD floor last; 感电降攻速; less the C2 wind-up (cycle max(1.65 s, cd))
      // Lead at the ACTUAL projectile speed so the intercept solution matches flight.
      const shotSpeed = 200 + e.rIdx * 34;
      let lead = this.leadAngle(e, me, shotSpeed);
      if (e.blinded) lead += (this.rng() - 0.5) * 1.2;                    // 失明→乱射
      const wc = this.elemColor(e.element);
      const dd = e.dmg * (e.status && e.status.weaken ? 0.5 : 1);            // 虚弱→伤害减半
      // The enemy's NORMAL fire uses the SAME "basic attack" model as a player cat: a shot that
      // carries the cat's ELEMENT (and, if it has one, its primary skill's status tag) so it runs
      // through the shared element-effectiveness pipeline — NOT a bare elementless pellet. This is
      // the last enemy attack path that was hardcoded; now every enemy shot is element-tagged like
      // ours (owner: "敌人的常规攻击也用我们的常规攻击的 skill set"). isBasic marks it a light basic.
      const basicSk = { element: e.element, isBasic: true, appliesTag: (e.kit && e.kit.primary && e.kit.primary.appliesTag) || null };
      // Owner 2026-11-26 "为什么敌人又能吐毛球又能扔小鱼干": one cat = ONE toy
      // (not alternating every basic tick). Deterministic per-species pick so the
      // same breed always throws the same thing; still varies across the pack so
      // the fight reads multi-toy. Authored skills (fireballMeow/hex) still
      // render as their authored sprites via castEnemySkill.
      if (!e._toySprite) {
        const name = e.species || e.cat?.species || 'x';
        let hash = 0;
        for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
        e._toySprite = (hash & 1) ? 'fish' : 'yarn';
      }
      const toy = e._toySprite;
      const p0 = this.spawnProj(e.x, e.y, lead, shotSpeed, dd, 'wild', wc, 7, toy, basicSk);
      if (p0) p0._wildBaseDmg = e.dmg;
      if (e.rIdx >= 2) {
        const pA = this.spawnProj(e.x, e.y, lead + 0.22, 192, dd * 0.8, 'wild', wc, 6, toy, basicSk);
        const pB = this.spawnProj(e.x, e.y, lead - 0.22, 192, dd * 0.8, 'wild', wc, 6, toy, basicSk);
        if (pA) pA._wildBaseDmg = e.dmg;
        if (pB) pB._wildBaseDmg = e.dmg;
      }
    }
  }

  // ---- TRUE INTERCEPT (first-order lead) --------------------------------------
  // Solve for the time t a projectile of speed s (fired now from the shooter) takes
  // to meet a target moving at constant velocity, then return the world point to aim
  // at. This is the standard quadratic:  |delta + vr*t| = s*t  →  a t² + b t + c = 0
  // with a = vr·vr − s², b = 2 vr·delta, c = delta·delta. We pick the smallest
  // positive root. If there's no solution (target outrunning the shot) we fall back
  // to the current position; if a≈0 (relative speed ≈ projectile speed) we use the
  // linear form t = c / −b. Cheap: a handful of mults, only run when actually firing.
  interceptPoint(shooter, target, projSpeed) {
    const dxp = target.x - shooter.x, dyp = target.y - shooter.y;
    const tvx = target._vx || 0, tvy = target._vy || 0;
    const svx = shooter._vx || 0, svy = shooter._vy || 0;
    const vrx = tvx - svx, vry = tvy - svy;
    const s = projSpeed || 300;
    const a = vrx * vrx + vry * vry - s * s;
    const b = 2 * (vrx * dxp + vry * dyp);
    const c = dxp * dxp + dyp * dyp;
    let t = -1;
    if (Math.abs(a) < 1e-3) {
      if (Math.abs(b) > 1e-6) t = -c / b;                 // linear fallback
    } else {
      const disc = b * b - 4 * a * c;
      if (disc >= 0) {
        const sq = Math.sqrt(disc);
        const t1 = (-b - sq) / (2 * a), t2 = (-b + sq) / (2 * a);
        // smallest strictly-positive root
        t = Math.min(t1 > 1e-4 ? t1 : Infinity, t2 > 1e-4 ? t2 : Infinity);
        if (!isFinite(t)) t = -1;
      }
    }
    if (t < 0 || t > 2.5) {                               // NO_SOLUTION / absurd → aim at current pos
      return { x: target.x, y: target.y, t: Math.max(0, Math.hypot(dxp, dyp) / s) };
    }
    return { x: target.x + tvx * t, y: target.y + tvy * t, t };
  }

  // Predictive aim: a TRUE intercept solution (interceptPoint), tempered by the
  // adaptive layer. aiLeadConf scales how much of the predicted lead is applied
  // (sloppier foes under-lead); the learned strafe bias nudges toward the side the
  // player habitually dodges; aiJitter adds speed-scaled aim error so fights read
  // human, not frame-perfect. s = shooter, me = target, projSpeed = shot speed.
  leadAngle(s, me, projSpeed) {
    const dx = me.x - s.x, dy = me.y - s.y;
    const lead = this.aiLeadConf != null ? this.aiLeadConf : 1;
    const ip = this.interceptPoint(s, me, projSpeed);
    // blend current→intercept by confidence (under-lead when the foe is "sloppy")
    let px = dx + (ip.x - me.x) * lead;
    let py = dy + (ip.y - me.y) * lead;
    const vmax = (me.speed || 150) * 0.6;
    if (this.aiP && this._aiConf) {                       // learned: bias toward the side they habitually strafe
      const perp = Math.atan2(dy, dx) + Math.PI / 2, k = this.aiP.dodgeDir * this._aiConf * vmax * 0.5;
      px += Math.cos(perp) * k; py += Math.sin(perp) * k;
    }
    let ang = Math.atan2(py, px);
    // Aim slop scales with the TARGET's PERPENDICULAR speed (how hard it is to hit),
    // not the player's profiled skill. A cat standing still gets shot near-dead-on
    // (punishes passivity); a juking player keeps the evasion payoff. err = base +
    // k·perpSpeed (rad), from aiJitter (~0.02 skilled → ~0.08 sloppy) and k~0.0004.
    if (this.aiJitter) {
      const dist = Math.hypot(dx, dy) || 1;
      const perpSpeed = Math.abs((me._vx || 0) * (-dy / dist) + (me._vy || 0) * (dx / dist));
      const err = this.aiJitter * 0.45 + 0.0004 * perpSpeed;   // base slop + speed-scaled term
      ang += (this.rng() * 2 - 1) * err;
    }
    return ang;
  }

  // Player-side auto aim: a TRUE intercept lead toward the target, kept deliberately
  // TIGHTER than the enemy's (a friendly autopilot should feel competent). Falls back
  // to straight-at-target when the shot can't catch up. Small bounded jitter keeps it
  // from being pixel-perfect, but far less than the enemy's aim error.
  autoAim(f, tgt, projSpeed) {
    if (!tgt) return f._aim || 0;
    const ps = projSpeed || f.projSpeed || 300;
    const ip = this.interceptPoint(f, tgt, ps);
    let ang = Math.atan2(ip.y - f.y, ip.x - f.x);
    ang += (this.rng() * 2 - 1) * 0.02;              // tight human micro-jitter
    return ang;
  }

  // Cancel a heavy enemy cast mid-windup (the player bursted it in time) and leave
  // the enemy staggered/open — the reward for reading and punishing the telegraph.
  interruptEnemyCast(e) {
    // Interrupting a charged ult WASTES the whole charge (ultFired + meter drained) — the big
    // payoff for reading and bursting it. Ordinary heavies just get cancelled/staggered.
    if (e.telegraphKind === 'enemyUlt') { e.ultFired = true; e.ultMeter = 0; }
    e.telegraph = 0; e.telegraphKind = null; e.castInterruptible = false;
    e.smashTarget = null;
    this.triggerStagger(e);                             // break poise and open 3s window
    e.special = Math.max(e.special, 1.4);                // brief recovery before it can try again
    this._novaLock = 0;                                  // free the pack cast-lock
    const en = window.MorrowwishI18n?.get?.() !== 'zh';
    this.vfx.ring(e.x, e.y, { r0: 10, vr: 420, life: 0.5, color: '#ffd36b', width: 6 });
    this.vfx.burst(e.x, e.y, { count: 14, color: '#ffd36b', speed: 220, life: 0.45, r: 3 });
    this.vfx.text(e.x, e.y - 46, en ? 'INTERRUPTED!' : '打断!', '#ffd36b', 16);
    this.shakeT = Math.max(this.shakeT, 0.22); this.hitstop = Math.max(this.hitstop, 0.07);
    window.MorrowwishAudio?.effect?.('crash');
    this.game.toast(en ? 'Cast interrupted!' : '蓄力被打断！');
  }

  unleashEnemySpecial(e, me) {
    // RE-CHECK the target at release: if it died or walked out of range, retarget
    // the nearest cat, and downgrade a now-pointless nova to an aimed barrage
    // rather than firing into empty space.
    if (!me || !me.alive) me = this.nearestEnemyTeamCat(e);
    if (!me) return;
    const dist = Math.hypot(me.x - e.x, me.y - e.y);
    if (e.telegraphKind === 'nova' && dist > 180) e.telegraphKind = 'volley';   // too far for a self-burst
    // CHARGED ULT release: fire the breed's signature ult ONCE at REDUCED power (×0.6 so a wild
    // ult never out-damages a player ult of the same tier), applying its element + status tag as a
    // wide radial burst. Consumes the charge (ultFired). This is the symmetric answer to the player
    // ult — an earned, telegraphed, interruptible event, NOT the old free-nuke bug.
    if (e.telegraphKind === 'enemyUlt') {
      const ult = e.ultSkill || { element: e.element, power: 2.0, appliesTag: null };
      e.ultFired = true; e.ultMeter = 0;
      const ucol = this.elemColor(ult.element || e.element);
      const dmg = e.dmg * (ult.power || 2.0) * 0.6;              // reduced-power enemy ult
      const n = 16 + e.rIdx * 4;
      const off = this.rng() * Math.PI;
      // Playtest w9bg40pg8 P0-1 (masher 5/8 identical 428-dmg flees, auto-fix,
      // unreviewed, not pushed): tag every pellet of this volley with a shared
      // ultCastUid so resolveHit can cap cumulative single-cast damage per
      // target cat at ≤35% maxhp, rescuing mashers who can't interrupt or dodge
      // the 1.7s telegraph. Non-ult volleys untouched — only this one cast.
      const ultCastUid = ++this._ultCastUidCounter || (this._ultCastUidCounter = 1);
      for (let i = 0; i < n; i++)
        this.spawnProj(e.x, e.y, off + (i / n) * Math.PI * 2, 230, dmg, 'wild', ucol, 8, 'ball', { element: ult.element || e.element, appliesTag: ult.appliesTag, _ultCastUid: ultCastUid, _ultCastCapFrac: 0.35 });
      this.vfx.shockwave(e.x, e.y, ucol);
      this.vfx.ring(e.x, e.y, { r0: 12, vr: 620, life: 0.5, color: ucol, width: 8 });
      this.vfx.ring(e.x, e.y, { r0: 24, vr: 420, life: 0.4, color: '#fff', width: 3 });
      this.vfx.burst(e.x, e.y, { count: this.game.isTouch ? 14 : 24, color: ucol, speed: 300, life: 0.55, r: 4 });
      this.shakeT = Math.max(this.shakeT, 0.3); this.hitstop = Math.max(this.hitstop, 0.06);
      window.MorrowwishAudio?.effect?.('crash');
      e.inv = 0.3; e._castSlow = 1.4;                            // 后遗症: wide-open after the big commit
      return;
    }
    const sk = e.skill;
    const col = sk ? this.elemColor(sk.element) : '#ff4d6d';
    const pow = sk ? sk.power : 0.9;
    const kindName = { nova: '猫猫怒涛', volley: '连射', lob: '落雷', pounce: '猛扑' };
    // Enemy windup ring and projectile trajectory are the warning; do not flood the HUD.
    if (e.telegraphKind === 'pounce') {
      // ambusher leap — set up a POUNCE the SHARED advanceLunge animates over frames (never a one-frame
      // teleport; same gap-closer code the player uses). Contact resolveHit (shields apply) on arrival.
      const aim = Math.atan2(me.y - e.y, me.x - e.x);
      this.vfx.beam(e.x, e.y, me.x, me.y, '#fb7c65');
      this.vfx.burst(e.x, e.y, { count: 12, color: col, speed: 200, life: .4 });
      const reach = Math.min(240, Math.hypot(me.x - e.x, me.y - e.y) + 10);
      e._dashAim = aim; e.pounce = true; e.dashT = 0.34; e._dashReach = reach; e._dashTravel = 0;
      e._pounceSkill = sk || { element: e.element }; e._pounceDmg = e.dmg * 1.25; e._dashKnockMul = 1;
      return;
    }
    if (e.telegraphKind === 'smash') {
      // MUST-DODGE HEAVY: a big hit on the telegraphed disc. UNBLOCKABLE (shields only
      // chip it) but fully escapable — anyone still inside the circle at release eats a
      // punishing % of max HP; anyone who walked out (or dodged for i-frames) is safe.
      const tx = (e.smashTarget && e.smashTarget.x) || me.x, ty = (e.smashTarget && e.smashTarget.y) || me.y;
      const R = 86;
      this.vfx.shockwave(tx, ty, col);
      this.vfx.ring(tx, ty, { r0: 12, vr: R * 7, life: 0.4, color: col, width: 8 });
      this.vfx.ring(tx, ty, { r0: 20, vr: R * 5, life: 0.33, color: '#fff', width: 3 });
      this.vfx.burst(tx, ty, { count: this.game.isTouch ? 12 : 20, color: col, speed: 260, life: 0.5, r: 4, grav: 220 });
      this.shakeT = Math.max(this.shakeT, 0.28); this.hitstop = Math.max(this.hitstop, 0.05);
      window.MorrowwishAudio?.effect?.('crash');
      for (const f of this.team.filter(f => f.alive)) {
        if (Math.hypot(f.x - tx, f.y - ty) > R) continue;      // walked out of the circle → safe
        const heavy = Math.max(e.dmg * 1.6, f.maxhp * 0.26);   // a real, punishing hit
        this.resolveHit(f, 'wild', { element: e.element, unblockable: true }, heavy, tx, ty);
      }
      e.inv = 0.3; e._castSlow = 1.3;                          // 后遗症: the heavy leaves the caster open
      return;
    }
    if (e.telegraphKind === 'nova') {
      const n = 12 + e.rIdx * 4;
      const off = this.rng() * Math.PI;
      for (let i = 0; i < n; i++) this.spawnProj(e.x, e.y, off + (i / n) * Math.PI * 2, 200, e.dmg * pow, 'wild', col, 7, 'ball', sk);
      this.vfx.shockwave(e.x, e.y, col);
      this.vfx.ring(e.x, e.y, { r0: 10, vr: 520, life: 0.45, color: col, width: 6 });
      e.inv = 0.25; e._castSlow = 1.2;                    // 后遗症: sluggish after the big nova — a punish window
    } else if (e.telegraphKind === 'lob') {
      this.enemyLobAoe(e, me, col);
    } else {
      // rapid aimed barrage, predictively led + element-tinted. If the enemy's EQUIPPED skill is a
      // real multi-shot/homing volley (弹幕/追踪弹群 — same skills.js data the player uses), fire THAT
      // through the shared castVolley so damage/pellets/homing come from the skill, not a hardcode.
      const base = this.leadAngle(e, me, 300);
      // Route EVERY enemy barrage through the shared castVolley so the fan honours the equipped
      // skill's power AND carries the single-target budget (max 2 pellets/cat) — without this, the
      // 26/33 breeds whose primary isn't a multi-shot fell to a hardcoded 5×(e.dmg*0.85) fan with
      // NO budget, so one barrage could multi-hit a single cat (R1-F7). A skill that already
      // declares shots keeps its own count; others synthesise a 5-dart fan at the skill's power.
      const volleySk = (sk && sk.shots > 1)
        ? sk
        : { ...(sk || { element: e.element }), shots: 5, spread: 0.12, power: (sk && sk.power) || 0.85 };
      this.castVolley(e, base, volleySk, e.dmg * (volleySk.power || 0.85), col, 'wild');
    }
  }
  // ENEMY REAL-SKILL DISPATCH (敌我同一套): deliver a rotation skill BY ITS KIND, mirroring the
  // player's castOffensiveSkill but owner='wild'. Routes through the SAME resolveHit / castVolley /
  // enemyLobAoe pipelines, so damage still passes element-matchup + level-suppression + ward checks
  // (a rotation skill is NOT a bypass nuke; its power ≈ the skill's own, ~1.0–1.4). beam has no enemy
  // renderer → delivered as a tight fast dart burst (reads as a focused ray). Fixes the owner's
  // "敌人全程只发 projectile" — a wild cat now actually casts 咳毛球/烈焰罩/横扫 etc.
  castEnemySkill(e, me, sk) {
    if (!me || !me.alive) { me = this.nearestEnemyTeamCat(e); if (!me) return; }
    const aim = Math.atan2(me.y - e.y, me.x - e.x);
    const col = this.elemColor(sk.element || e.element);
    const dmg = e.dmg * (sk.power || 1) * (e.status && e.status.weaken ? 0.5 : 1);
    const k = sk.kind;
    this.vfx.muzzle(e.x, e.y, aim, col);
    if(sk.id==='arcanePulse'){this.castUmbralBarrage(e,aim,sk,dmg,col,'wild',me);return;}
    if(sk.id==='magneticField'){this.castMagneticField(e,aim,sk,dmg,col,'wild');return;}
    if (k === 'aoe') { this.enemyLobAoe(e, me, col); e.inv = Math.max(e.inv || 0, 0.12); return; }
    if (k === 'dash' || k === 'leap' || k === 'pounce') {
      // GAP-CLOSER: set up a POUNCE that the SHARED advanceLunge animates over frames (same code the
      // player uses) — never a one-frame teleport (owner: "突进/飞扑都要有一定动画速度，不要一瞬间；应该和
      // 我们的技能共享源代码"). advanceLunge glides e toward _dashAim up to _dashReach and resolveHits the
      // nearest cat on contact. Reach capped to the skill's declared reach so it can't cross the arena.
      const dist = Math.hypot(me.x - e.x, me.y - e.y);
      const reachCap = Math.min(this.skillEngageReach(sk, 169) + 20, dist + 10);
      e._dashAim = aim;
      e.pounce = true; e.dashT = 0.34; e._dashReach = reachCap; e._dashTravel = 0;
      e._pounceSkill = sk; e._pounceDmg = dmg * 1.15; e._dashKnockMul = (sk && sk.knockMul) || 1;
      e.inv = Math.max(e.inv || 0, 0.14);
      this.vfx.beam(e.x, e.y, e.x + Math.cos(aim) * Math.min(reachCap, 120), e.y + Math.sin(aim) * Math.min(reachCap, 120), col);
      return;
    }
    if (k === 'melee') {
      // MELEE = in-place frontal strike (mirror the player's meleeStrike — no cross-gap lunge). Only
      // connects on cats already within the claw arc NOW; the enemy's band keeps it close enough.
      const ARC = 0.74, reach = (e.r || 18) + 56;
      for (const f of this.team) {
        if (!f.alive || Math.hypot(f.x - e.x, f.y - e.y) >= reach) continue;
        const toF = Math.atan2(f.y - e.y, f.x - e.x);
        if (Math.abs(((toF - aim + Math.PI) % (Math.PI * 2)) - Math.PI) > ARC) continue;
        this.resolveHit(f, 'wild', sk, dmg * 1.15, e.x, e.y);
      }
      e.inv = Math.max(e.inv || 0, 0.12);
      return;
    }
    // Owner 2026-11-26: '敌人还在 barrage'. The previous `{...sk, shots:3}` forced EVERY
    // single-shot projectile (fireballMeow/hex/lightningOrb/等) into a 3-shot fan, which
    // made every enemy look like a barrage no matter the authored kit. Only ACTUALLY
    // multi-shot skills (sk.shots > 1) now go through castVolley; a single-shot projectile
    // is fired as ONE authored projectile with its own sprite kind — matching how the
    // player's castDistinctProjectile delivers the same skills.
    if (k === 'beam') {
      // Wild and allied cats now share authored beam silhouettes and hit geometry.
      this.castBeam(e,aim,sk,dmg,col,'wild');
      return;
    }
    if (sk.shots > 1) {
      // Real authored multi-shot (barrage/volley 技能) — go volley.
      this.castVolley(e, aim, sk, dmg, col, 'wild');
      return;
    }
    // Single-shot projectile — pick the authored sprite kind by id/element so a fireballMeow
    // looks like a fireball, hex looks like a sigil, etc. Same mapping as castVolley.
    let kindSprite;
    const sid = sk.id;
    if (sid === 'fireballMeow' || sid === 'meteor') kindSprite = 'fireball';
    else if (sid === 'hex' || sid === 'voidMaw') kindSprite = 'hex';
    else if (sid === 'leafDart' || sid === 'homingSeed') kindSprite = 'leaf';
    else if (sid === 'lightningOrb' || sid === 'boltArc' || sid === 'thunderYowl') kindSprite = 'lightningOrb';
    else if (sk.element === 'fire') kindSprite = 'fireball';
    else if (sk.element === 'elec') kindSprite = 'lightningOrb';
    else if (sk.element === 'grass') kindSprite = 'leaf';
    else if (sk.element === 'dark') kindSprite = 'hex';
    else kindSprite = 'ball';
    // Speed / radius / life tuned similar to player's castDistinctProjectile authored cases.
    const spd = sid === 'fireballMeow' ? 225 : sid === 'hex' ? 204 : (e.projSpeed || 300) * 0.92;
    const r = sid === 'fireballMeow' ? 15 : sid === 'hex' ? 13 : sid === 'lightningOrb' ? 13 : 9;
    const life = sid === 'lightningOrb' ? 3.3 : sid === 'hex' ? 1.85 : sid === 'fireballMeow' ? 1.8 : 1.2;
    this.spawnProj(e.x + Math.cos(aim) * 20, e.y + Math.sin(aim) * 20,
      aim, spd, dmg, 'wild', col, r, kindSprite, sk, life);
  }
  // nearest alive team cat to an enemy (release-time retarget helper)
  nearestEnemyTeamCat(e) {
    let best = null, bd = 1e9;
    for (const tf of this.team) { if (!tf.alive) continue; const d = Math.hypot(tf.x - e.x, tf.y - e.y); if (d < bd) { bd = d; best = tf; } }
    return best;
  }
  // Enemy places a SLOW lobbed AoE where the target is heading (predictive lead),
  // telegraphed by its traveling ground ring. Mirrors the player lobAoe.
  enemyLobAoe(e, me, col) {
    const tLead = Math.hypot(me.x - e.x, me.y - e.y) / 300;
    let tx = clamp(me.x + (me._vx || 0) * tLead, BATTLE_MARGIN.side, this.W - BATTLE_MARGIN.side);
    let ty = clamp(me.y + (me._vy || 0) * tLead, this.topMargin, this.H - this.bottomMargin);
    const ang = Math.atan2(ty - e.y, tx - e.x), dist = Math.hypot(tx - e.x, ty - e.y), speed = 280;
    this.spawnProj(e.x, e.y, ang, speed, e.dmg * 1.1, 'wild', col, 9, 'orb', e.skill, dist / speed + 0.02);
    const p = this.projectiles[this.projectiles.length - 1];
    p.burst = { r: 80, dmg: e.dmg * 1.1, skill: e.skill, col, tx, ty };
    this.vfx.muzzle(e.x, e.y, ang, col);
  }
  // Enemy ward decision: Protect a big incoming hit, Reflect projectile spam,
  // Barrier under general pressure. Timing/decision only — no damage/HP change.
  enemyMaybeWard(e, me, dist) {
    // ROLE GATE (shared with players): a wild cat may only cast a ward its breed role could
    // legally learn. reflect (炸毛墙) is tank-only; barrier/protect are shield verbs allowed to
    // tank/support/fighter. A dps/control/assassin wild cat casts NO ward — 露露(暹罗 dps) can
    // never open the reflect wall, exactly as the player's 暹罗 can't. Default-open if no kit
    // (legacy fallback) so behaviour is unchanged when the gated kit is unavailable.
    const kit = e.kit;
    const canReflect = !kit || kit.canReflect;
    const canShield  = !kit || kit.canShield;
    let incoming = 0;
    for (const p of this.projectiles) { if (p.owner === 'me' && Math.hypot(p.x - e.x, p.y - e.y) < 220) incoming++; }
    const playerUltSoon = this.ult >= 95 && this.ultCd<=0 && !this.ultCinematic;
    let type = null;
    if (playerUltSoon && dist < 260 && canShield) type = 'protect';     // eat the ultimate (not reflectable)
    else if (incoming >= 3 && canReflect) type = 'reflect';             // bounce a projectile spammer (tank only)
    else if (e.hp / e.maxhp < 0.6 && incoming >= 1 && canShield) type = 'barrier';
    if (type && this.castWard(e, type)) {
      e.wardCd = (e.rIdx >= 2 ? 6 : 9) + this.rng() * 2;
      // Ward visuals show protection without stacking language-specific combat toasts.
    }
  }

  // ---------------- SKILL LIBRARY INTEGRATION (skills.js) ----------------
  // element → projectile color
  elemColor(el) {
    return ({ fire: '#ff7a3c', water: '#56ccf2', grass: '#7ee787', elec: '#ffe08a', dark: '#b18cff', light: '#fff1a8' })[el] || '#ffd36b';
  }
  elemSymbol(el) {
    return ({ fire: '🔥', water: '💧', grass: '🌿', elec: '⚡', dark: '🌑', light: '✨' })[el] || '';
  }
  // pick a signature skill from an element pool for a given rarity
  // Pick a wild cat's signature skill from the SHARED skills.js library through the SAME
  // role×category gate the player obeys (Skills.enemyKitFor). A wild cat therefore can never
  // wield an ult as a normal attack (ults excluded) nor a skill its breed role can't learn —
  // e.g. 桃桃 no 雷鸣啸 ult, 露露(暹罗 dps) no tank-only 炸毛墙. The kit is cached on the enemy
  // (see makeEnemy call site reads this.__lastKit) so enemyMaybeWard can role-gate wards.
  pickWildSkillFor(element, rIdx, speciesId, level) {
    this.__lastKit = null;
    if (!window.Skills) return null;
    if (Skills.enemyKitFor && speciesId) {
      const kit = Skills.enemyKitFor(speciesId, level || 1);
      this.__lastKit = kit;
      if (kit && kit.primary) return kit.primary;
      // kit exists but breed has no legal attack skill in-element → generic dart barrage (element only)
      if (kit) return null;
    }
    // Legacy fallback (no species / no helper): element pool, ults excluded (no free ults).
    const pool = Skills.skillsByElement ? Skills.skillsByElement(element) : null;
    if (!pool || !pool.length) return null;
    const castable = pool.filter(s => (s.ultCost || 0) === 0 && (s.kind === 'projectile' || s.kind === 'aoe'));
    return (castable[0] || pool.find(s => (s.ultCost || 0) === 0) || null);
  }
  // effectiveness multiplier atk-element vs a target species' element
  elemMult(atkEl, targetSpeciesId) {
    if (!window.Skills || !atkEl) return 1;
    const defEl = Skills.elementOf(targetSpeciesId);
    return Skills.effectiveness(atkEl, defEl);
  }
  // apply status tag + combo check when a player hit lands on a specific enemy
  applyHitEffects(e, skill, baseDmg, x, y) {
    let dmg = baseDmg;
    if (!window.Skills || !skill) return dmg;
    e.tags = e.tags || [];        // live tag list (for combo checks)
    e.status = e.status || {};    // tag -> remaining seconds (timed effects)
    const TAG = Skills.TAG_INFO || {};
    // DAMAGE MULTIPLIERS ARE ADDITIVE, NOT MULTIPLICATIVE. The element-reaction combo
    // bonus and the element-effectiveness bonus each contribute their part ABOVE 1 to a
    // single shared multiplier: mult = 1 + (combo-1) + (elem-1). This keeps reactions
    // (now tuned to 1.2-1.5) and effectiveness (up to 2x) from COMPOUNDING into 3-5x
    // spikes — a 1.5 reaction on a 2x-effective hit is 2.5x, not 3.0x. Reductions
    // (combo<1 "steam/douse", elem<1 resist) subtract their shortfall the same way.
    // Owner 2026-11-26 formula refactor (consensus of 3 round-1 agents + round-2
    // adversarial amendments). Prior formula folded elemMult INTO the additive react
    // bucket so a 2× matchup read as "big combo"; both consumes:false (bloom/steam)
    // AND consumes:true (shatter/chainAll/explode) combos lived in the same additive
    // bucket. New layering:
    //
    //   1. elemMult → UNIVERSAL multiplicative (0.5-2.0 always applies, NEVER in bucket)
    //   2. soft bucket (additive, capped +0.50)  ← consumes:false combos (bloom/burn|fire)
    //                                               AND negative-mult combos (steam/douse,
    //                                               bonusMult<1) stay here so counter-element
    //                                               setups don't double-penalize (adversary
    //                                               FAIL-2 warning)
    //   3. critComboMult → MULTIPLICATIVE (consumes:true combos with bonusMult≥1 only)
    //                                               — big one-shot reactions (shatter/chainAll/
    //                                               explode) that pay a tag cost deserve to
    //                                               compound with matchup
    //   4. bucket floor +0.25 preserves the 0.25× reduction floor from the old design
    //
    // Net math for common cases (verified by TTK sim agent): Case A clean hit 0% delta,
    // Case B bloom +0% delta, Case C stagger+execute+consume-combo +8.2% (within ±10%).
    const combo = Skills.checkCombo ? Skills.checkCombo(e.tags, skill) : null;
    const elem = this.elemMult(skill.element, e.sp.id);
    const comboBonusMult = combo ? (combo.bonusMult || 1) : 1;
    // Classify: additive soft (consumes:false OR bonusMult<1) vs multiplicative crit.
    const comboIsCrit = !!(combo && combo.consumes && comboBonusMult >= 1);
    let softBucket = 0;
    if (combo && !comboIsCrit) softBucket += comboBonusMult - 1;   // bloom + steam + douse
    const critComboMult = comboIsCrit ? comboBonusMult : 1;
    // Clamp the soft bucket so stacked DoT amps can't run away. Floor 0.25 so a steam
    // reduction + any other negative source never drives dealt to zero (adversary
    // amendment #4). The elem matchup multiplies OUTSIDE the bucket.
    const softMul = Math.max(0.25, 1 + Math.min(0.50, Math.max(-0.75, softBucket)));
    dmg *= elem * softMul * critComboMult;
    // Owner 2026-11-26 + supervisor punch list #2: stash the earned react combo
    // (softMul × critComboMult) onto the target so hurtEnemy's post-identity
    // ceiling sees the full stack across apply→hurt. Cleared the same frame — one
    // hit only.
    e._earnedReactStack = softMul * critComboMult;
    if (this._debug) {
      this._dbgApplyBreakdown = {
        comboBonus: combo ? (comboBonusMult - 1) : 0,
        comboEffect: combo?.effect || null, comboConsumes: !!combo?.consumes,
        comboIsCrit, critComboMult,
        elemMul: elem,
        conductive: 0, softBucket, softMul,
        tags: (e.tags||[]).slice(),
        statusActive: Object.keys(e.status||{}).filter(k=>e.status[k]>0),
      };
    }
    if (combo) {
      if(combo.effect==='shatter')
        this.vfx.impactType?.(e.x,e.y,'crit',{color:'#dceeff'});
      this.vfx.ring(e.x, e.y, { r0: 8, vr: 460, life: 0.45, color: this.elemColor(skill.element), width: 6 });
      // Owner 2026-11-26 legibility pass: the 36 authored reaction names in skills.js:493
      // (COMBO) were never floated — players only saw a generic ✦ sparkle. Surface the real
      // name ("野火蔓延!", "导电连锁!", "浸油爆燃!", etc.) so the damage spike has a readable cause.
      this.vfx.text(e.x, e.y - 50, combo.name || '✦', combo.effect==='steam' ? '#9aa8ba' : '#ffd36b', 14);
      if (combo.consumes && e.tags.includes(combo.tag)) { e.tags = e.tags.filter(t => t !== combo.tag); delete e.status[combo.tag]; }
    }
    // Readable effectiveness call-out (效果拔群! / 效果不佳…) so a mis-/super-matched hit tells
    // the player WHY the number is big or small — using the authored Skills.effectivenessLabel
    // that was previously dead code. Throttled ~1s per enemy so a beam/DoT can't spam it; the
    // small ↑/↓ arrow still fires every hit as the lightweight cue. Label only at real counters
    // (≥1.5 or ≤0.5), so the new mild 0.75 same-element resist stays quiet.
    if (elem > 1) this.vfx.text(x, y - 14, '↑', '#ff7b9c', 12);
    else if (elem < 1) this.vfx.text(x, y - 14, '↓', '#9aa8ba', 11);
    const effLabel = window.Skills?.effectivenessLabel?.(elem);
    if (effLabel && this.t-(e._effLabelAt||-99) > 1) {
      e._effLabelAt = this.t;if(elem<=.5)this._weakAt=this.t;
      const [lx,ly]=this.clearOfTeam(Math.max(52,Math.min((this.W||390)-52,e.x)), Math.max(this.topMargin||0,e.y - 64));
      this.vfx.text(lx, ly, effLabel, elem >= 1.5 ? '#ff9f6b' : '#9aa8ba', 14);
    }
    // Owner 2026-11-26 '完全删' + supervisor punch list #4 cleanup: basic-tag tension
    // branch fully removed (was ×1+0.10/tag cap +0.30, OR ×0.7 unmarked). Debug stash
    // dropped — the _dbgApplyBreakdown.basicTagMul column will be undefined for basic
    // hits going forward (downstream TSV dump accepts undefined → '-').
    // apply status tag(s) with their TTL → real ongoing effects (see tickStatus)
    if (skill.appliesTag) {
      const tags = Array.isArray(skill.appliesTag) ? skill.appliesTag : [skill.appliesTag];
      for (const tg of tags) {
        const fresh = !e.tags.includes(tg);
        if (fresh) e.tags.push(tg);
        const info = TAG[tg];
        const ttl=info?.ttl||3;
        e.status[tg] = Math.max(e.status[tg]||0,Math.min(ttl,skill.statusDuration??ttl));
        const nm = info ? info.name : tg;
        if(!skill.isChanneledTick||fresh)this.vfx.text(e.x + (Math.random() * 20 - 10), e.y - 30, nm, info ? info.color : '#fff', 12);
        if (fresh) this.controlFx(e, tg, info ? info.color : '#fff');   // distinct "it's controlled!" burst
        // V4 A4 — onStatusApplied emit (fresh application only, not refresh) so
        // 蓝莓/焰焰 traits fire on the right moment per V4 §12 P2 spec.
        if (fresh) window.CatTraits?.emit('onStatusApplied',{battle:this,cat:skill._traitCaster,target:e,tag:tg,skill});
      }
    }
    // Armor break remains a status applied by authored skills. Poise loss is
    // handled AFTER landed damage inside resolveHit(), not before contact.
    if (skill.id && !skill.isBasic && (e.staggerT||0) <= 0) {
      const fresh = !e.status.rust;
      e.status.rust = TAG.rust.ttl;
      if (!e.tags.includes('rust')) e.tags.push('rust');
      if (fresh) {
        this.vfx.text(e.x,e.y-38,TAG.rust.name,TAG.rust.color,12);
        this.controlFx(e,'rust',TAG.rust.color);
      }
    }
    return dmg;
  }

  // Per-enemy short-window poise combo: a basic hit removes 8%, an
  // offensive skill 16%, a heavy skill 24%. Every successful successive
  // hit within 1.6s boosts poise loss 20%, capped at 2x. Partial loss
  // never regenerates; missed/blocked contacts and DoT earn no combo.
  applyPoiseOnSkillHit(e,skill){
    if(!e?.alive||!skill||(!skill.id&&!skill.isBasic)||
       (e.staggerT||0)>0||!(e.poise>0)||!(e.poiseMax>0))return false;
    // Channeled HP ticks do NOT multiply combo stacks. A flame SWEEP pass
    // has its own pass key and may score once against the same enemy.
    if(skill.isChanneledTick&&skill._poiseSource){
      const source=skill._poiseSource;source._poiseTargets??=new WeakMap();
      const pass=skill._poisePass??'channel';
      if(source._poiseTargets.get(e)===pass)return false;
      source._poiseTargets.set(e,pass);
    }
    e.poiseRecovering=false;
    if(skill.id==='quakeStomp'||skill.tags?.includes('stagger')){
      this.triggerStagger(e);return true;
    }
    const now=Number.isFinite(this.t)?this.t:0;
    const last=Number.isFinite(e.poiseLastHitAt)?e.poiseLastHitAt:-99;
    const streak=now>=last&&now-last<=1.6?Math.min(5,e.poiseComboHits||0):0;
    const heavy=!!skill.heavy||['dash','pounce','leap'].includes(skill.kind);
    const base=skill.isBasic?.08:heavy?.24:.16;
    // 虚弱 / "almost tamed": once a wild cat drops below the capture line (<28% HP, the same
    // threshold that arms captureReady), its poise shatters far faster — every hit drains ~1.8x
    // and the per-hit cap lifts. This turns the dead 28% line into a real finishing state: a
    // low-DPS kiter who grinds a cat to the line can now break its poise, stagger it (which
    // stacks the existing +30% vuln and the <28% execute bonus) and actually collect it inside
    // the time limit, instead of chipping to 0 and timing out.
    const subdued = (e.maxhp ? e.hp/e.maxhp : 1) < 0.28;
    let fraction = base*(1+.20*streak);
    if (subdued) fraction *= 1.8;
    fraction = Math.min(subdued ? .72 : .48, fraction);
    e.poise=Math.max(0,e.poise-e.poiseMax*fraction);
    e.poiseComboHits=Math.min(6,streak+1);e.poiseLastHitAt=now;
    if(e.poise<=0)this.triggerStagger(e);
    return true;
  }

  // A distinct cast flourish per status so a control landing READS as control,
  // not a plain poke. Pairs with the persistent on-body overlay in draw().
  controlFx(e, tag, color) {
    switch (tag) {
      case 'dizzy':   // spinning stars ring overhead
        this.vfx.ring(e.x, e.y - 30, { r0: 4, vr: 120, life: 0.5, color, width: 3 });
        this.vfx.text(e.x, e.y - 52, '✦ ✦ ✦', color, 14); break;
      case 'blind':   // Pale lavender floor effect, never darken the cat face.
        this.vfx.ring(e.x, e.y + 15, { r0: 32, vr: -32, life: 0.45, color: '#bba6db', width: 3 });
        this.vfx.burst(e.x, e.y + 17, { count: 7, color: '#d6c7f0', speed: 58, life: 0.4, r: 2.5 }); break;
      case 'chill':   // ice shards snapping inward
        this.vfx.ring(e.x, e.y, { r0: 40, vr: -140, life: 0.4, color: '#bfe6ff', width: 4 });
        this.vfx.burst(e.x, e.y, { count: 10, color: '#d6f2ff', speed: 70, life: 0.5, r: 3 }); break;
      case 'bind':    // vines clamp
        this.vfx.ring(e.x, e.y, { r0: 28, vr: -40, life: 0.5, color: '#6fcf5f', width: 6 }); break;
      case 'shock':   // electric jitter arcs
        for (let i = 0; i < 3; i++) this.vfx.beam(e.x, e.y - 24, e.x + (Math.random() * 40 - 20), e.y + (Math.random() * 30 - 10), color); break;
      case 'expose': case 'rust':  // cracked red vulnerability ring
        this.vfx.ring(e.x, e.y, { r0: 10, vr: 200, life: 0.4, color, width: 4 }); break;
      default:
        this.vfx.ring(e.x, e.y, { r0: 8, vr: 160, life: 0.3, color, width: 3 });
    }
  }

  // per-enemy status tick: DoT (burn/bleed/shock), crowd-control (chill/bind/dizzy),
  // and debuffs (blind lowers its accuracy). Returns false if the enemy is frozen.
  tickStatus(e, dt) {
    // record HP history (~3s ring) so 回溯 can roll the enemy BACK to its past HP
    e._hpHist = e._hpHist || [];
    e._hpHist.push({ t: this.t, hp: e.hp });
    while (e._hpHist.length && e._hpHist[0].t < this.t - 3) e._hpHist.shift();
    if (!e.status) return true;
    const TAG = (window.Skills && Skills.TAG_INFO) || {};
    let frozen = false;
    for (const tg in e.status) {
      e.status[tg] -= dt;
      if (e.status[tg] <= 0) { delete e.status[tg]; e.tags = (e.tags || []).filter(t => t !== tg); continue; }
      const info = TAG[tg]; if (!info) continue;
      // 回溯 time-rewind (offensive): snap enemy HP to the LOWEST it hit in the
      // last ~3s — re-applying its best recent damage like rewinding a clock.
      if (info.rewind) {
        let lo = e.hp; for (const h of e._hpHist) if (h.hp < lo) lo = h.hp;
        if (lo < e.hp) { const d = e.hp - lo; e.hp = lo; this.vfx.text(e.x, e.y - 40, '⏪ 回溯 -' + Math.round(d), info.color, 16); this.vfx.ring(e.x, e.y, { r0: 10, vr: 480, life: 0.5, color: info.color, width: 5 }); if (e.hp <= 0 && e.alive) { e.alive = false; this._lastDropped = e; this.spawnBurst(e.x, e.y, '💫', info.color, 12); } }
        delete e.status[tg]; e.tags = (e.tags || []).filter(t => t !== tg); continue;
      }
      // damage-over-time
      if (info.dps) {
        const d = e.maxhp * info.dps * dt;
        e.hp = Math.max(0, e.hp - d);   // plan rev 10: fight 1's two-strike hold is gone
        if (Math.random() < dt * 3) this.vfx.text(e.x + (Math.random() * 16 - 8), e.y - 18, '-' + Math.max(1, Math.round(e.maxhp * info.dps)), info.color, 10);
        if (e.hp <= 0 && e.alive) { e.alive = false; this._lastDropped = e; this.spawnBurst(e.x, e.y, '💫', info.color, 10); this.game.toast(e.sp.name + ' 倒下了！'); }
      }
    }
    // TIERED crowd control — not every CC is a full freeze:
    //  • dizzy 眩晕  = FULL stun: can't move AND can't attack (true hard control)
    //  • chill 冰冻  = frozen solid: can't move AND can't attack (hard, but see ttls)
    //  • bind  束缚  = ROOTED: can't move, but CAN still attack (partial control)
    // So binds let the enemy keep shooting (just pinned), dizzy/chill lock it out.
    const hardStun = !!(e.status.dizzy || e.status.chill);   // no move, no attack
    const rooted   = !!(e.status.bind);                       // no move, attacks OK
    e.frozen = hardStun;                                      // legacy flag = full lock
    e.rooted = rooted && !hardStun;
    // shock/blind flags for the AI to read
    e.slowed = !!(e.status.shock);
    e.blinded = !!(e.status.blind);
    return !hardStun;                                         // false → updateEnemyAI skipped (full lock)
  }

  hurtEnemy(e, dmg, fx, fy, isDot, fromDuo = false, hitTier = null, skill = null, actor = null) {
    // 谨慎型 P0: timestamp the most recent DIRECT offense so that the dodge-
    // sustain economy (good-dodge heal + ult grant, perfect-dodge +18 ult) can
    // gate on "player is actually pressuring" — screensaver kiters with zero
    // offense stop farming free sustain. DoT and duo-wave don't count.
    if (!isDot && !fromDuo) this._lastOffenseT = this.t;
    // Resonance gets a separate coefficient: standard attacks retain the
    // general difficulty curve, while duo is tuned for multi-wave fights.
    if (fromDuo) dmg *= this.duoDamageMult ?? 1;
    // LEVEL SUPPRESSION: an over-leveled squad's raw damage is softly capped so a
    // fight can't be won by stats alone (see constructor). Applied to ALL player
    // damage (direct + DoT) at this single chokepoint; 1 when near/under level.
    if (this.levelSuppression) dmg *= this.levelSuppression;   // logistic curve: <1 under-level, >1 over-level
    // Global player-only balance adjustment: applies once to basics, skills,
    // damage-over-time, ally attacks and duo hits. Enemy damage is untouched.
    // Owner 2026-11-26 '敌我双方伤害都太低': 0.9 → 1.0 (removed the global player
    // nerf). Paired with enemy base dmg +22-28% so relative balance holds.
    dmg *= 1.0;
    // Snapshot combo before increment so the hit that earns a chain level
    // only benefits subsequent hits. DoT never gains the direct-hit combo bonus.
    const comboBonus = isDot ? 0 : this.comboMult() - 1;
    if (!isDot) {
      this.addCombo(1);
      if(this.duo)this.duoCharge=Math.min(100,this.duoCharge+7);
    }
    // Incoming vulnerability effects share an additive bucket.
    const TAG = (window.Skills && Skills.TAG_INFO) || {};
    // Multiple vulnerabilities should not compound into a runaway one-shot.
    let vulnerabilityBonus = 0;
    if (e.status) for (const tg in e.status) {
      const info = TAG[tg];
      if (info?.dmgTaken > 1) vulnerabilityBonus += info.dmgTaken - 1;
    }
    // Stagger is a unique 3s window, not a second multiplicative vulnerability.
    // Combined vulnerability cap allows stagger (+30%) and armor break (+12%)
    // while preventing status stacking from outgrowing intended skill damage.
    if ((e.staggerT || 0) > 0) vulnerabilityBonus += 0.30;
    if ((e._openT || 0) > 0) vulnerabilityBonus += 0.50;   // fight 1's 1 s opening after a strike misses
    // Owner 2026-11-26 formula refactor: merged the vulnerableFlat ×1.3 (was applied
    // in resolveHit) into this hurtBucket as +0.30 (Agent C). Single vulnerability
    // channel, single visual tell. Stacks additively in the capped bucket so
    // vulnerable + stagger + rust can't compound past the 0.50 cap.
    if ((e.vulnerableT || 0) > 0) vulnerabilityBonus += 0.30;
    const vulnBonus = Math.min(0.80, vulnerabilityBonus);  // cap lifted 0.50→0.80 per Agent B/C
    const frac0 = e.maxhp ? e.hp / e.maxhp : 1;
    // Boss: immune to auto-execute. Elite SR/SSR: fixed +20% execute bonus.
    // Ordinary enemies retain the 20–55% low-HP ramp; all are additive.
    const boss = e.isBoss === true || e.boss === true || e.role === 'boss';
    const elite = e.role === 'elite' || (e.rIdx ?? -1) >= 2;
    const executeBonus = (boss || isDot || frac0 >= 0.28) ? 0
      : elite ? 0.20 : 0.2 + (1 - clamp(frac0 / 0.28, 0, 1)) * 0.35;
    // CLOSING ease: in the late "收网" phase a landed hit on a low wild cat finishes a touch
    // harder (+0 → +0.25), so a drawn-out fight the player is actually winning wraps before the
    // backstop. Bosses excluded; only applies under the capture line so it can't trivialize a
    // healthy over-levelled enemy.
    const closeBonus = (boss || isDot || frac0 >= 0.28) ? 0 : 0.25 * (this._closing || 0);
    // Owner 2026-11-26 legibility pass: executeBonus and closeBonus silently added up
    // to +0.55 damage under the 28% capture line with ZERO on-screen cue. Float a
    // one-shot banner per enemy the first time each fires so the late-fight damage
    // spike reads as "处决" / "收网", not randomness.
    if (!isDot && executeBonus > 0 && !e._execFloaterShown) {
      e._execFloaterShown = true;
      const execLabel = window.MorrowwishI18n?.get?.()==='zh' ? '处决!' : 'EXECUTE!';
      this.vfx.text(e.x, e.y - 58, execLabel, '#ffd36b', 16);
      this.vfx.ring(e.x, e.y, { r0: 10, vr: 320, life: 0.4, color: '#ffd36b', width: 4 });
    }
    if (!isDot && closeBonus > 0 && !this._closeFloaterShown) {
      this._closeFloaterShown = true;
      const closeLabel = window.MorrowwishI18n?.get?.()==='zh' ? '收网!' : 'CLOSING!';
      this.vfx.text(e.x, e.y - 64, closeLabel, '#ff9a4d', 15);
    }
    const sumBonus = 1 + vulnBonus + comboBonus + executeBonus + closeBonus;
    // Owner 2026-11-26 adversary FAIL-1 + supervisor punch list #2: cap the AGGREGATE
    // earned multiplier (softMul × critComboMult × sumBonus) ≤ 3.5. The prior "cap"
    // only compared sumBonus against 3.5, which was always < 2.80 — dead code. Read
    // the stashed e._earnedReactStack from applyHitEffects to see the full cross-call
    // earned product. Excludes identity + elem + levelSup (universal rules, not stacking
    // bonuses). Applies to direct hits only (DoT ticks fall under the same vulnBonus
    // but skip the sumBonus ramp above, so earnedStack ≈ 1.0 on DoT, cap inactive).
    const earnedReact = (e && Number.isFinite(e._earnedReactStack)) ? e._earnedReactStack : 1;
    e._earnedReactStack = 1;   // one-hit consume; next hit re-stashes from applyHitEffects
    const earnedTotal = earnedReact * sumBonus;
    const earnedCapped = Math.min(earnedTotal, 3.5);
    dmg *= earnedCapped / earnedReact;    // equivalent to dmg *= sumBonus but clipped
    if (this._debug) {
      this._dbgHurtBreakdown = {
        levelSup: this.levelSuppression || 1,
        globalMul: 1.0,
        vulnBonus, comboBonus, executeBonus, closeBonus,
        sumBonus, vulnFlat: (e.vulnerableT||0)>0 ? 1.3 : 1,
        staggerT: e.staggerT || 0,
        hpFracBefore: frac0,
        hitTier, isDot: !!isDot, fromDuo: !!fromDuo,
      };
    }
    let scaled = dmg;
    if (fromDuo && this.duoField) {
      // Apply cap AFTER level scaling and vulnerability multipliers; otherwise
      // status amplifiers can bypass the two-wave pacing guarantee.
      const field=this.duoField,used=field.damageByEnemy?.get(e.i)||0;
      const budget=e.maxhp*(this.duoHpBudget??.48);
      scaled=Math.max(0,Math.min(scaled,budget-used));
      if (scaled <= 0.00001) return; // no fake zero-damage pop/ult charge
      field.damageByEnemy?.set(e.i,used+scaled);
    }
    // Owner 2026-11-27 对称 defense: hurtEnemy mirrors hurtMe via applyAttributeDefense.
    // DoT and duo skip — duo has its own duoDamageMult budget; DoT ticks meant to chip.
    if (!isDot && !fromDuo && e.maxhp) scaled = this.applyAttributeDefense(scaled, e);
    // Let the player finish movement/attack/skill/dodge practice before
    // an allied AI cat can accidentally end the only guided encounter.
    // Supervisor item 2: the J3 full-speed step holds the wild cat at 1 spirit for at most its 10 s failsafe (without the
    // hold the cat falls before the step's 「！」 comes: guided60 zh on 10cfe52d0, stepCue null).
    const ck=this.coach&&this.coach.steps[this.coach.i]?.key;
    // Supervisor day7 #5: the dodge lesson's hold lasts at most 4 s; if no 「！」 came (my cat hits from range), the wild
    // cat can be finished, so the spirit bar never sits at 1 for 20 s.
    const heldLong=this._coachHeldSince!=null&&this.t-this._coachHeldSince>4;
    const lessonPending=!!ck&&ck!=='finish'&&!(ck==='dodge2'&&(this.coach._stepT||0)>10)&&!(this.coach.dodgeLesson&&heldLong);
    // C RETURN be8bef06 item 2: the hold lasts only until the lesson's 「！」. When it engages, the wild cat pounces at once
    // (no 20 s of chip hits) and the coach line says why (tickCoach).
    if (lessonPending && e.hp - scaled < 1) { this._coachHeldAt = this.t; if (this._coachHeldSince == null) this._coachHeldSince = this.t;
      // swipeCd counts below 0 away from contact; reset it into the 「！」 window (warnCue needs 0 < swipeCd < 1.0).
      if (ck === 'dodge' && !(e.telegraph > 0)) e.swipeCd = e.swipeCd > 0 ? Math.min(e.swipeCd, .95) : .95; }
    // C RETURN f54b8d76 item 1 (supervisor day8 r2): in fight 2's showcase the Duo's lingering field cannot take the
    // bar below 35%; the rest is fought out (the player and the partner cat).
    const duoFloor = fromDuo && this._firstDuoShowcase && this.duoUses === 1 ? e.maxhp * .35 : 0;
    // C RETURN c5a5e4dd item 1: fight 1's bar cannot empty before the wild cat has struck twice, so the 「！」 → step back
    // → gold ring loop is played at least twice.
    const f1Hold = false;   // plan rev 10: removed with fight 1's read loop
    // Director day14 #1: in fight 3 the wild cat keeps its last sliver until its first uncoached strike after the lesson
    // (it closes in within about 3 s, so the 2nd 「！」 always comes); a 6 s failsafe ends the hold. No HP is added.
    const readHold = !!this.readFight && !!this._f1LessonDone && !this._read2Done && this._f1LessonEndT != null && this.t - this._f1LessonEndT < 6;
    // Director day14 (rule H, no dead-hit frame): a hit that the hold absorbs starts this cat's wind-up at once (a committed
    // 「！」 at any distance), so the hit triggers the 2nd 「！」 instead of doing nothing. The hit itself plays as normal.
    if (readHold && e._f1FirstDone && e.hp - scaled < 1 && !(e.swipeCd > 0 && e.swipeCd < 1.0) && !e.frozen) { e.swipeCd = 0.99; e._cueT = this.t; e._cueNear = true; e._idleT = 0; this._holdCues = (this._holdCues || 0) + 1; }
    // Supervisor day14 r2 #1: a frozen (chilled/dizzy) lesson cat cannot wind up, so the hold lets go of it (no dead hit).
    e.hp = Math.max(lessonPending || f1Hold || (readHold && !!e._f1FirstDone && !e.frozen) ? 1 : 0, Math.min(e.hp, Math.max(duoFloor, e.hp - scaled)));
    // CAST-INTERRUPT accumulator: damage dealt while an enemy is winding up a heavy
    // counts toward cancelling it (checked in the AI telegraph tick).
    if (e.castInterruptible && e.telegraph > 0) e.castDmgTaken = (e.castDmgTaken || 0) + scaled;
    e.flash = 0.16;                                   // i-frame timer (gates re-hits)
    // Weighty impact on DIRECT hits only (DoT ticks stay quiet to avoid noise).
    if (!isDot) {
      const touch = !!this.game.isTouch;
      const frac = e.maxhp ? Math.min(1, scaled / e.maxhp) : 0.2;
      // POWER-TIER VFX BONUS (R1 2026-11-25, owner: "酷炫 vfx 也要调"): a T2/T3 skill
      // should LOOK as big as it hits even when the target's maxhp dampens frac. power
      // ≥1.6 earns a +0.25 shake/flash kick; ≥2.0 earns +0.4 (ult reaches 2.2-2.5).
      // Basic/T1 (power 1.0-1.35) and DoT are untouched.
      const skPow=Math.max(0,(skill&&skill.power)||0);
      const pwrBoost=skPow>=2.0?0.4:skPow>=1.6?0.25:0;
      // HIT-FEEL: true short hitstop (consumed as a hard freeze in update), strength-scaled.
      const strong=hitTier==='heavy'||hitTier==='crit'||hitTier==='stagger';
      const stop=(touch?.035:.05)+frac*.07+(strong?.010:0)+pwrBoost*.04;
      this.hitstop = Math.max(this.hitstop, stop);
      // CAMERA SHAKE scaled by HIT STRENGTH (not just combo heat), kicked along the blow.
      const heat = Math.min(1, this.combo / 20);
      const normal=this.hitNormal(e,fx,fy,'me');
      this.addShake((touch ? 0.10 : 0.15) + 0.35 * frac + 0.06 * heat + pwrBoost*.25,
        normal.angle);
      // WHITE connect-flash on the body silhouette (separate from the i-frame fade).
      // Owner 2026-11-26: bumped from 0.09 to 0.18 — flash was ~6 frames @60fps, invisible
      // to a mashing player whose eyes are on the cursor. Big skills flash longer.
      e.hitWhite = Math.max(e.hitWhite || 0, 0.18 + pwrBoost*.14);
      // On-hit SQUASH: the struck cat compresses then springs back (draw-only).
      e.hitSquash = Math.min(.28,.12+.14*frac+(strong?.025:0));
      // KNOCKBACK (now VISIBLE): bigger base, softer rarity resist, slower decay so the
      // boop reads over ~5-6 frames. basic≈20-26px, heavy≈55px. Playful, not brutal.
      const power=(160+320*frac)/(1+e.rIdx*.3);
      e.kbx=(e.kbx||0)+normal.x*power;
      e.kby=(e.kby||0)+normal.y*power;
      // ATTACKER SELF-RECOIL: the striker rocks back a touch along -normal (draw-only
      // offset), selling the force exchange. me() for basics/melee; harmless if attacker
      // unknown.
      const atk = actor || (this.me && this.me());
      if(atk&&atk.alive){atk._recoilX=-normal.x*7;atk._recoilY=-normal.y*7;}
      // DIRECTIONAL impact sparks: spray along the hit normal (away from the attacker),
      // scaled by hit strength — reads as force, not a symmetric puff.
      const tier=hitTier||(frac>=.17?'heavy':'light');
      if(skill?.id!=='crescentFan'||!window.CatBondMoonFX||tier==='crit')this.vfx.impactType?.(e.x,e.y,tier,
        {color:tier==='crit'?'#fff4cf':tier==='heavy'?'#ffdf9d':'#fff2c0',
          angle:normal.angle,skill});
      // Big-tier EXTRA ring + sparks so T3 skills (meteor/flameSweep/etc, power≥2.0)
      // read as haymakers — on top of impactType's baseline. Element color pulls from
      // skill. Suppressed for continuous ticks (already filtered by !isDot).
      if(pwrBoost>=.25&&!window.CatBondContactFX){
        const bigCol=this.elemColor(skill&&skill.element)||'#ffe8b5';
        const extraVr=90+pwrBoost*120;
        this.vfx.ring(e.x,e.y,{r0:7,vr:extraVr,life:.30,color:bigCol,width:3});
        if(pwrBoost>=.4){
          this.vfx.burst(e.x,e.y,{count:touch?6:12,color:bigCol,
            speed:140,life:.28,r:3.1});
        }
      }
      // CONNECT TICK: a short, combo-pitched pop so every landed hit is audible
      // (previously only the swing had sound → players couldn't tell a hit landed).
      // Throttled ~70ms and pitch rises with the combo for a satisfying ladder.
      if ((this.t - (this._lastHitSfx || -1)) > 0.07) {
        this._lastHitSfx = this.t;
        window.MorrowwishAudio?.effect?.('combat_hit');
      }
    }
    // Skill-aware numbers: a POISE/stagger critical produces a gold snap
    // even if hardcore damage modifiers keep its numeric damage modest.
    const critNumber=hitTier==='crit',strongNumber=hitTier==='heavy';
    // Every hit number is at least 16 px (director rev 157; first-play audit at 4827075b8 #2: -4 to -8 hits were hard to see).
    const big=critNumber?22:strongNumber?19:
      this.combo>=15?20:this.combo>=6?18:16;
    const numberColor=critNumber?'#ffe2a2':strongNumber?'#fff0cf':
      this.combo>=15?'#ffd36b':'#fff';
    // CONTINUOUS damage (beam / DoT) ticks 8×/sec — one tiny "-2" floater per tick reads as
    // trivial chip damage even when the per-second total is solid. Instead ACCUMULATE per enemy
    // and float a single rolled-up number ~every 0.5s, so a 水枪 shows "-18" once rather than
    // eight "-2"s. Discrete hits keep their immediate number.
    if(isDot){
      e._dotAccum=(e._dotAccum||0)+scaled;
      if(this.t-(e._dotFloatAt||-99)>=0.5){
        this.floater(e.x,e.y-24,'-'+Math.round(e._dotAccum),numberColor,big);
        e._dotAccum=0; e._dotFloatAt=this.t;
      }
    }else{
      this.floater(e.x,e.y-24,'-'+Math.round(scaled),numberColor,big);
    }
    this.spawnBurst(fx, fy, '✦', '#ffd36b', 3);
    this.gainUlt(3,actor);
    if(e.hp<=0&&e.alive){
      e.alive=false;this._lastDropped=e;
      this.vfx.impactType?.(e.x,e.y,'kill',{color:'#ffeca9'});
      this.spawnBurst(e.x,e.y,'💫','#ffd36b',12);
      this.game.toast(e.sp.name+' 斗志耗尽！');
      // Trait system: emit onTargetKilled for the killing cat (currently me()).
      // No-op until traits-p2 PR registers 斑斑 狩猎本能. _isDerived suppresses echoes.
      window.CatTraits && window.CatTraits.emit('onTargetKilled',
        { battle: this, cat: actor, target: e, _isDerived: isDot||!!skill?.isDerived });
    }
  }
  hurtMe(dmg, fx, fy, f, options={}) {
    f = f || this.me();
    if (!f.alive) return;
    // LEVEL GAP: a higher-level wild pack hits genuinely harder (see constructor).
    if (!options.redirected && this.enemyLevelMult && this.enemyLevelMult !== 1) dmg *= this.enemyLevelMult;
    // First-fight coach: a beginner can take hits to learn, but never dies during
    // the tutorial — damage is gentled and HP floored so the first fight is safe.
    if (!options.redirected && this.coach) dmg *= 0.35;
    // Barrier (shieldT) reduction now lives in resolveHit, which every enemy hit
    // routes through. hurtMe lands the (already shield-adjusted) damage.
    if(!options.redirected){
      dmg*=f._dmgTakenMult||1;
      if((f._cleanseGuardUntil||0)>this.t)dmg*=.8;
      const armor=Math.min(dmg,f._traitArmor||0); f._traitArmor=Math.max(0,(f._traitArmor||0)-armor);dmg-=armor;
      // Owner 2026-11-27 对称 defense: shared applyAttributeDefense helper reads
      // defender's vit/lv (flat+pct, hardcore cap 8/casual 15). Same function also
      // called by hurtEnemy so both sides mirror. Flat first (chip-immunity), then pct.
      dmg = this.applyAttributeDefense(dmg, f);
      if(dmg>0){for(const ally of this.team||[]){if(!ally.alive||ally===f)continue;const ev={battle:this,cat:ally,target:f,dmg};window.CatTraits?.emit('onBeforeDamage',ev);dmg=ev.dmg;if(dmg<=0)break;}}
    }
    const beforeHP=f.hp;
    // Hard bar A: fight 1 can never be lost, so its pounces stop at 1 HP even after the coach ends.
    f.hp = Math.max(this.coach || this.firstBattleManual || this.readFight ? 1 : 0, f.hp - dmg);
    if(!options.redirected&&beforeHP>f.hp)window.CatTraits?.emit('onDamageTaken',{battle:this,cat:f,dmg:beforeHP-f.hp});
    if(dmg<=0)return;
    if(dmg>0&&this.t-(this._lastHurtSfx??-5)>.24){
      window.MorrowwishAudio?.effect?.('combat_hurt');
      this._lastHurtSfx=this.t;
    }
    if (this._obs) this._obs.dmgTaken += dmg;            // anti-stomp signal (see commitAiProfile)
    f.hitFlash = 0.14; f.inv = 0.3;
    // HIT-FEEL on the player's cat taking a hit: white connect-flash, squash, a short
    // hitstop + strength-scaled camera shake, and knockback away from the blow.
    if (dmg > 0) {
      const frac = f.maxhp ? Math.min(1, dmg / f.maxhp) : 0.2;
      // Owner 2026-11-26: bumped 0.09 → 0.18 so a panicky player SEES their cat flash.
      f.hitWhite = Math.max(f.hitWhite || 0, 0.18);
      f.hitSquash = Math.min(0.28, 0.12 + 0.14 * frac);
      this.hitstop = Math.max(this.hitstop, (this.game.isTouch ? 0.03 : 0.04) + frac * 0.06);
      const normal=this.hitNormal(f,fx,fy,'wild');
      this.addShake((this.game.isTouch?.12:.18)+.3*frac,normal.angle);
      const power=120+220*frac;
      f.kbx=(f.kbx||0)+normal.x*power;
      f.kby=(f.kby||0)+normal.y*power;
    }
    // priority floater so damage taken on ANY of your cats (active or ally) is never
    // dropped by the active cat's own outgoing-number spam. Slightly larger + red.
    this.floater(f.x, f.y - 26, '-' + Math.round(dmg), '#ff5a7a', 16, true);
    this.gainUlt(4);
    if (f.hp <= 0) {
      if (f.bond && f.bond.reviveOnce && !f.revived) {
        f.revived = true; f.hp = 1; f.inv = 1.0;
        this.vfx.ring(f.x, f.y, { r0: 6, vr: 300, life: 0.4, color: '#ffd36b', width: 5 });
        this.vfx.text(f.x, f.y - 40, '纽带·不倒!', '#ffd36b', 16);
        this.game.toast('❤ 纽带之力！' + GameData.speciesById(f.cat.species).name + ' 绝境不倒！');
        return;
      }
      this.onFaint(f);
    }
  }

  // ---------------- UNIFIED HIT RESOLVER ----------------
  // One entry every attack (projectile / melee / aoe / dash / chain, player or
  // enemy) passes through, so shields are honored consistently and status/combo
  // run only on damage that actually lands. `side` is the ATTACKER's owner
  // ('me'|'wild'); `proj` (optional) is the flying body, needed for reflect.
  // Returns {blocked, reflected, dealt}.
  resolveHit(target, side, skill, dmg, x, y, proj) {
    if (!target || !target.alive) return { blocked: false, reflected: false, dealt: 0 };
    if ((target.inv || 0) > 0 || (target.flash || 0) > 0) return { blocked: false, reflected: false, dealt: 0 };
    if (side === 'me' && this.coach && this.enemies?.includes(target)) this._coachHits = (this._coachHits || 0) + 1;   // guided first fight: a hit landed
    if (this._debug) {
      this._dbgResolveBreakdown = {
        incoming: dmg,
        hadProtect: (target.protectT||0) > 0,
        hadReflect: (target.reflectT||0) > 0,
        hadShield:  (target.shieldT ||0) > 0,
        shieldRed: null, vulnFlatMul: 1,
        wardAbsorbed: 0,
      };
    }
    // Playtest w9bg40pg8 P0-1 (auto-fix, unreviewed, not pushed): per-target
    // per-enemyUlt-cast cumulative damage cap. Tagged pellets share a
    // _ultCastUid; once accumulated damage on THIS target from THIS cast
    // reaches capFrac × maxhp, subsequent pellets of the same volley clamp to
    // 0. Rescues mashers who can't interrupt or dodge the 1.7s telegraph.
    if (skill && skill._ultCastUid && target.maxhp) {
      const uid = skill._ultCastUid;
      target._ultCastHit = target._ultCastHit || {};
      const cap = target.maxhp * (skill._ultCastCapFrac || 0.35);
      const prior = target._ultCastHit[uid] || 0;
      if (prior >= cap) return { blocked: false, reflected: false, dealt: 0 };
      dmg = Math.min(dmg, cap - prior);
      target._ultCastHit[uid] = prior + Math.max(0, dmg);
    }
    // Adversary P0 wb3r7ejxm→wmbjeusi4 fix 0: enemyThreatScalar on non-ult enemy hits.
    // _ultCastUid branch above already returned if dmg capped, so ults never reach this
    // line; this multiplies basic/projectile/aoe damage from enemy only.
    if (side === 'wild' && !(skill && skill._ultCastUid) && dmg > 0) dmg *= this.enemyThreatScalar();
    // Owner 2026-11-28 live log: wild `toy` basic raw dmg went 123 → 836 (6.8×)
    // within 15s of fight, one-shot a tank's 37% HP pool. Root cause is some
    // compounding path (pressure × threatScalar × within-fight escalation ×
    // enemyLevelMult) stacking on p.dmg. Hard cap wild basic incoming dmg to
    // 1.8× e.dmg via proj.dmg's authored ceiling — covers whatever path is
    // inflating it without untangling every multiplier chain. Scope: basics
    // (skill.isBasic) only — authored skills keep full power.
    if (side === 'wild' && skill && skill.isBasic && proj) {
      const atkDmg = (proj._firedBy && proj._firedBy.dmg) || null;
      // proj doesn't carry caster for wild (only `me`), so fall back to pack
      // sampling: scan liveEnemies and take the SMALLEST e.dmg as the honest
      // basic-dmg floor (wild projectiles can outlive their shooter frame).
      // Also remember base on proj the first time we see it (task #90 trace).
      if (proj._wildBaseDmg == null) {
        let base = atkDmg;
        if (!base && Array.isArray(this.enemies)) {
          for (const e of this.enemies) if (e.alive && e.dmg > 0) { base = base ? Math.min(base, e.dmg) : e.dmg; }
        }
        proj._wildBaseDmg = base && Number.isFinite(base) ? base : null;
      }
      if (proj._wildBaseDmg) {
        const cap = proj._wildBaseDmg * 1.5;
        if (dmg > cap) {
          // Task #90 observability: record inflation ratio so a future playtest
          // log line surfaces the actual compounding (vs the commit's suspects:
          // threatScalar × pressure × enemyLevelMult × within-fight escalation).
          this._wildBasicCapFires = (this._wildBasicCapFires || 0) + 1;
          this._wildBasicMaxInflation = Math.max(this._wildBasicMaxInflation || 0, dmg / proj._wildBaseDmg);
          dmg = cap;
        }
      }
    }
    const col = this.elemColor(skill && skill.element);
    // 1) PROTECT (守护): charge-based ward (owner 2026-11-29). Fully blocks N hits
    // over `protectT` seconds; each hit consumes one charge. When charges run out
    // OR the timer expires, the ward drops and leaves a short vulnerable 后遗症.
    // Beam ticks (isChanneledTick) are STILL fully blocked (dmg → 0) but do NOT
    // consume a charge — otherwise a 1.2s waterJet at 8 ticks/sec shreds a 3-
    // charge ward in 0.4s, strictly worse than eating one projectile. Owner
    // intent for "次数盾" is per-skill-hit, not per-physics-tick.
    const isTick = !!skill?.isChanneledTick;
    if ((target.protectT || 0) > 0 && (target.protectHits || 0) > 0) {
      if (isTick) {
        this.vfx.impactType?.(target.x,target.y,'shieldBreak',{color:'#d4f5eb'});
        return { blocked: true, reflected: false, dealt: 0 };
      }
      target.protectHits -= 1;
      const depleted = target.protectHits <= 0;
      if (depleted) {
        target.protectT = 0;
        target.protectHits = 0;
        target.vulnerableT = Math.max(target.vulnerableT||0,target._protectVuln||1.2);
        target._protectVuln = 0;
        if(side==='wild'&&dmg>0)window.CatTraits?.emit('onShieldBreak',{battle:this,cat:target,reason:'enemyHit'});
      }
      this.vfx.impactType?.(target.x,target.y,'shieldBreak',{color:'#d4f5eb'});
      const en = window.MorrowwishI18n?.get?.()!=='zh';
      const label = depleted ? (en?'BLOCK!':'格挡!') : (en?`BLOCK ×${target.protectHits}`:`格挡 剩${target.protectHits}`);
      this.vfx.text(target.x,target.y-40,label,'#cbefd8',14);
      this.hitstop=Math.max(this.hitstop,this.game?.isTouch?.035:.05);
      return { blocked: true, reflected: false, dealt: 0 };
    }
    // 2) REFLECT (反弹壁): flip a flying projectile back at its owner (capped so
    //    it can't ping-pong forever). Instant melee/aoe/chain are NOT reflected.
    // Only the FORWARD hemisphere catches shots. A shot from the flank/rear
    // passes through and hurts normally. Heading tracks actual movement.
    const frontShot = proj && this.reflectCovers(target, proj.x, proj.y);
    if ((target.reflectT || 0) > 0 && frontShot && (proj._reflects || 0) < 1) {
      proj._reflects = (proj._reflects || 0) + 1;
      proj.owner = side === 'me' ? 'wild' : 'me';
      proj._traitCaster=proj.owner==='me'?target:null; if(proj.skill)proj.skill={...proj.skill,_traitCaster:proj._traitCaster};
      proj.vx = -proj.vx; proj.vy = -proj.vy; proj.life = Math.max(proj.life, 1.2);
      this.vfx.impactType?.(target.x,target.y,'reflect',{color:'#b8e0ff'});
      this.vfx.text(target.x, target.y - 40, '反弹', '#b8e0ff', 15);
      return { blocked: false, reflected: true, dealt: 0 };
    }
    // 3) BARRIER (护盾): percentage damage reduction (keeps the existing 55%).
    //    An UNBLOCKABLE heavy (must-dodge smash) ignores the shield's big cut — a
    //    barrier only chips it (0.85) so standing in the circle behind a shield still
    //    hurts; the real answer is to leave the telegraphed disc / dodge for i-frames.
    if ((target.shieldT || 0) > 0) {
      const raw=dmg;
      const shieldMul = (skill && skill.unblockable)
        ? 0.85 : 1-Math.max(0,Math.min(.8,target._wardReduction??.45));
      dmg *= shieldMul;
      if (this._debug && this._dbgResolveBreakdown) this._dbgResolveBreakdown.shieldRed = shieldMul;
      if(side==='wild'&&target.cat?.species==='dundun'){
        if(!(target._traitWardHP>0))target._traitWardHP=target.maxhp*.28;
        const absorbed=Math.min(raw-dmg,target._traitWardHP);dmg=raw-absorbed;target._traitWardHP-=absorbed;
        if(target._traitWardHP<=1e-6){target._traitWardHP=0;target.shieldT=0;this.vfx.impactType?.(target.x,target.y,'shieldBreak');window.CatTraits?.emit('onShieldBreak',{battle:this,cat:target,reason:'enemyHit'});}
      }
      // Fire barrier trades some prevention for a close-range burn counter.
      if(side==='wild'&&target._wardRetaliateBurn&&
         this.t-(target._lastWardRetaliateAt??-99)>=1){
        const attacker=this.nearestEnemy(target.x,target.y);
        if(attacker&&Math.hypot(attacker.x-target.x,attacker.y-target.y)<100){
          target._lastWardRetaliateAt=this.t;
          attacker.status=attacker.status||{};attacker.tags=attacker.tags||[];
          attacker.status.burn=Math.max(attacker.status.burn||0,Skills.TAG_INFO.burn.ttl);
          if(!attacker.tags.includes('burn'))attacker.tags.push('burn');
          this.vfx.ring(attacker.x,attacker.y,{r0:8,vr:95,life:.25,color:'#ff854f',width:2});
        }
      }
      // A contact ripple with channel-hit throttling; no global overlay.
      if(this.t-(target._lastBarrierFxAt??-99)>.24){
        target._lastBarrierFxAt=this.t;
        this.vfx.impactType?.(target.x,target.y,'barrier',{color:'#a2dffc'});
      }
    }
    // Owner 2026-11-26 formula refactor: vulnerableFlat 1.3 USED to multiply here as a
    // separate layer, causing a dual vulnerability channel (vulnBonus in hurtEnemy +
    // vulnerableFlat here). Merged INTO hurtEnemy's vulnBonus as +0.30 (Agent C). Here
    // we just stamp the debug slot — the multiplication moved to hurtEnemy.
    if (this._debug && this._dbgResolveBreakdown) {
      this._dbgResolveBreakdown.vulnFlatMul = (target.vulnerableT || 0) > 0 ? 1.3 : 1;
    }
    // land it
    if (side === 'me') {
      // An authored skill drains poise only after its hit successfully lands;
      // toy basics, DoTs, blocked shots and pure support actions never do.
      const isBasic = skill && skill.isBasic;
      // Only a hit on an ALREADY staggered enemy is a critical contact.
      const alreadyStaggered=!!(target.staggerT>0);
      // 纸箱埋伏 Box Ambush: the primed cat's next non-basic skill forces stagger.
      const amb = proj?._traitCaster || skill?._traitCaster || null; if (amb && amb._ambush && !isBasic) { amb._ambush = false; this.triggerStagger(target); }
      // Stagger (+30%) joins the incoming vulnerability bucket in hurtEnemy().
      // Owner 2026-11-26 formula refactor Commit 3b: _dmgOutMult is NOW consumed at
      // the cast entry via identityMul(f) — no longer applied again here (was prior
      // double-dip site). actor still passed through for trait emit downstream.
      const actor=proj?._traitCaster||skill?._traitCaster||null;
      const traitMult = 1;  // kept for debug log column compatibility
      const dealt = this.applyHitEffects(target, skill || { element: null }, dmg, x, y);
      const continuous=!!skill?.isChanneledTick;
      const heavyMove=!!skill?.heavy||['melee','dash','pounce','leap'].includes(skill?.kind);
      const hitTier=continuous?null:alreadyStaggered?'crit':heavyMove?'heavy':'light';
      const hpBefore=target.hp;
      this.hurtEnemy(target,dealt,x,y,continuous,false,hitTier,skill,actor);
      // Task #57 P3 吟唱打断: a player heavy/crit hit on a wild cat mid-windup
      // cancels its pending cast + refunds the slot cd. Owner "被攻击就被打断".
      if (dealt > 0) this.interruptPendingCast(target, hitTier);
      if (this._debug) this._dbg('me→enemy', skill, dmg, dealt, target, proj, Math.max(0, hpBefore - target.hp), { traitMult, hitTier, hpBefore });
      if(dealt>0){
        this._lastPoiseHitEnemy=target.i;
        this._lastPoiseHitAt=this.t;
        this.applyPoiseOnSkillHit(target,skill);
      }
      // Additional authored contact mark is strictly local. Continuous beams
      // are throttled per skill/target to avoid particle and audio overload.
      if(dealt>0&&hpBefore>target.hp&&!window.CatBondContactFX)window.CatBondSkillFX?.hit(this,target,skill,dealt,continuous);
      if(continuous){
        this.vfx.trail(x,y,col,2.5);
      }else{
        // hurtEnemy() already created the white-hot connect spark and hitstop.
        // Do not double-spawn the same impact here; authored skill-id hit art
        // provides the distinct accent instead.
        // A small localized impact accent makes heavy physical hits feel
        // decisive without painting the whole screen or enlarging hitboxes.
        // A true melee hit already receives hitstop, one contact flash,
        // and its own skill-specific ink. Do not pile on another wide ring
        // or 9-particle burst; keep these accents on moving impact skills.
        if(!window.CatBondContactFX&&skill?.kind!=='melee'&&
          (skill?.heavy||['dash','pounce','leap'].includes(skill?.kind))){
          this.vfx.ring(x,y,{r0:5,vr:90,life:.26,color:col,width:3});
          this.vfx.burst(x,y,{count:this.game.isTouch?5:9,
            color:col,speed:110,life:.24,r:2.6});
        }
      }
      // One clean elemental impact mark per beat; suppress spam from beams.
      if(!window.CatBondContactFX&&dealt>0&&skill?.kind!=='melee'&&skill?.element&&(skill.ultCost||0)===0&&
        this.t-(this._lastRegularHitFx??-99)>.12){
        this._lastRegularHitFx=this.t;
        this.regularSkillAccent({x,y},skill.element,0,!!skill.isBasic,true);
      }
      // Trait system: onHitResolved for the attacker cat (caster = me()).
      // Covers 芝士/露露/小雾/幽幽/月月/豆豆/夜夜 in P2. No-op until P1/P2 PRs land.
      if (dealt > 0 && actor?.alive) {
        window.CatTraits?.emit('onHitResolved',{battle:this,cat:actor,target,skill,dmg:Math.max(0,hpBefore-target.hp),_isDerived:!!(proj?._isDerived||skill?.isDerived),_castUid:skill?._castUid||proj?.skill?._castUid});
      }
      return { blocked: false, reflected: false, dealt };
    } else {
      // Enemy hit on a cat: type matchup matters defensively too, and an enemy
      // special can leave a DoT/soft-CC on the cat (mirror of applyHitEffects).
      const dealt = this.applyEnemyHitEffects(target, skill || { element: null }, dmg, x, y);
      const hpBeforeMe = target.hp;
      this.hurtMe(dealt, x, y, target);
      // Task #57 P3 吟唱打断 (enemy→me): wild heavy hit on a player cat mid-
      // windup cancels its pending cast + refunds the slot cd. Mirror of the
      // me→enemy branch above. Supervisor advisory 2026-11-29: mirror the
      // `isChanneledTick → null tier` guard from :6568 so a future heavy-
      // channeled wild skill (none exist today) can't tick-spam interrupts.
      if (dealt > 0 && !skill?.isChanneledTick) {
        const enemyHeavy = !!skill?.heavy || ['melee','dash','pounce','leap'].includes(skill?.kind);
        const enemyTier = enemyHeavy ? 'heavy' : null;
        if (enemyTier) this.interruptPendingCast(target, enemyTier);
      }
      if (this._debug) this._dbg('enemy→me', skill, dmg, dealt, target, null, Math.max(0, hpBeforeMe - target.hp), { traitMult: 1, hitTier: null, hpBefore: hpBeforeMe });
      if(dealt>0&&!skill?.isChanneledTick)this.vfx.impactType?.(target.x,target.y,skill?.heavy?'heavy':'light',{color:col,skill,angle:this.hitNormal(target,x,y,'wild').angle});
      return { blocked: false, reflected: false, dealt };
    }
  }

  // Enemy-side mirror of applyHitEffects: element effectiveness against the cat's
  // own element, plus any status tag the enemy's skill inflicts. Deliberately
  // simpler than the player's version — NO combo system on cats, and crowd-control
  // on a cat is a SLOW (handled in tickCatStatus), never a full input lockout.
  applyEnemyHitEffects(f, skill, baseDmg, x, y) {
    let dmg = baseDmg;
    if (!window.Skills || !skill) return dmg;
    f.tags = f.tags || [];
    f.status = f.status || {};
    const TAG = Skills.TAG_INFO || {};
    // element effectiveness: enemy skill element vs this cat's element
    if (skill.element && f.cat) {
      const mult = this.elemMult(skill.element, f.cat.species);
      if (mult > 1) { dmg *= mult; this.vfx.text(x, y - 14, '↑', '#ff7b9c', 12); }
      else if (mult < 1) { dmg *= mult; this.vfx.text(x, y - 14, '↓', '#9aa8ba', 11); }
    }
    // 破绽/破甲 on the cat amplify what it's about to take
    let incomingVulnerability=0;
    for (const tg in f.status) {
      const info=TAG[tg];
      if (info?.dmgTaken>1) incomingVulnerability+=info.dmgTaken-1;
    }
    dmg *= 1+Math.min(0.30,incomingVulnerability);
    // apply the skill's status tag to the cat (DoT or soft-CC)
    if (skill.appliesTag) {
      const tags = Array.isArray(skill.appliesTag) ? skill.appliesTag : [skill.appliesTag];
      for (const tg of tags) {
        if (tg === 'rewind') continue;                 // player-only mechanic
        const info = TAG[tg];
        if (!info) continue;
        const fresh = !f.tags.includes(tg);
        if (fresh) f.tags.push(tg);
        // cap pure crowd-control on a cat so it's a brief slow, not a long lockout
        const isCC = (info.dps || 0) === 0 && !info.dmgTaken && !info.dmgDealt;
        const ttl=isCC?Math.min(info.ttl,1.4):info.ttl;
        f.status[tg]=Math.max(f.status[tg]||0,Math.min(ttl,skill.statusDuration??ttl));
        if(!skill.isChanneledTick||fresh)this.vfx.text(f.x + (Math.random() * 20 - 10), f.y - 30, info.name, info.color, 12);
        if (fresh) this.controlFx(f, tg, info.color);
        // V4 A4 — onStatusApplied emit on fresh wild→cat tag application.
        if (fresh) window.CatTraits?.emit('onStatusApplied',{battle:this,cat:null,target:f,tag:tg,skill});
      }
    }
    return dmg;
  }

  // Encounters 1-2 cannot be lost (playbook B2; core-loop audit, section 2 line 7).
  // Hard bar A (DIFFICULTY.md rev 2): fights 1-4 cannot be lost; fight 5 is the first that can.
  earlyNoLoss() { return (window.State?.S?.catchCount || 0) < 4 && !this.masteryChallenge; }
  // The 85 s backstop. Early on it opens the befriend card (the wild cat is worn out) instead of a "got away" loss.
  timeCap() {
    if (this.earlyNoLoss()) {
      for (const e of this.enemies || []) if (e.alive) { e.hp = 0; e.alive = false; e.captured = true; this._lastDropped = e; }
      if (!this.captureSeq) this.startCaptureSeq();
      return;
    }
    this._timeCapLoss = true; this.finish(false);
  }

  onFaint(f) {
    f = f || this.me();
    // Early fights: the cat sits up at 1 HP, the fight slows for 2 s, and the coach says what to do.
    if (this.earlyNoLoss() && f && !f._reinforcement) {
      f.alive = true; f.hp = Math.max(1, f.hp || 0); f.inv = Math.max(f.inv || 0, 2);
      this.slowmo = Math.max(this.slowmo || 0, 2);
      this.vfx?.text?.(f.x, f.y - 40, '💫', '#c9b6ff', 16);
      if (!this._floorSaidAt || this.t - this._floorSaidAt > 6) {
        this._floorSaidAt = this.t;
        // Supervisor day7 #2: dodge is fight 3's lesson, so fights 1-2 never name it.
        const taught = ((window.State?.S?.catchCount) || 0) >= 2, zhT = window.MorrowwishI18n?.get?.() === 'zh';
        this.game?.toast?.(taught ? (zhT ? '🌀 先闪避，再打' : '🌀 Dodge first, then hit') : (zhT ? '💫 站起来了，继续打' : '💫 Back up: keep hitting'));
      }
      return;
    }
    f.alive = false;
    // A faint shakes the cat: a temporary % stat penalty (via affinityStatMult) that
    // lingers ~3 min of real time into its NEXT battles, until it's comforted/bonds up.
    if (f.cat) f.cat._deathPenaltyUntil = Date.now() + 180000;
    this.spawnBurst(f.x, f.y, '💫', '#c9b6ff', 10);
    // RESERVE SUBSTITUTION: a fainted field cat is replaced by a benched reserve cat
    // (brought in at the fainted cat's spot), so bringing a 3rd cat means a backup
    // sub, not just a bond-ult call-in. Fill the active field slots first.
    if (this.substituteFromReserve(f)) {
      if (!this.team.some(t => t.alive && !t._reinforcement)) this.finish(false);
      return;
    }
    const anyAlive = this.team.some(t => t.alive);
    if (!anyAlive) { this.finish(false); return; }
    this.game.toast(`${State.catName(f.cat)} 累瘫了！`);
    // if the ACTIVE cat fainted, hand control to another living cat
    if (f === this.me()) {
      const next = this.team.findIndex(t => t.alive);
      if (next >= 0) this.active = next;
    }
  }
  // Bring a fresh reserve cat onto the field to replace a fainted one. Returns true
  // if a sub came in. The reserve fights as a normal field cat (not the temporary
  // bond reinforcement). If the fainted cat was the active one, control transfers.
  substituteFromReserve(f) {
    const onField = new Set(this.team.map(t => t.cat.uid));
    const pick = (this.reserve || []).find(c => c && !onField.has(c.uid) && (c._hpFrac == null || c._hpFrac > 0.1));
    if (!pick) return false;
    const idx = this.team.indexOf(f);
    const wasActive = idx === this.active;
    const sub = this._benchFighters.get(pick.uid)||this.makeFighter(pick, idx >= 0 ? idx : this.team.length);
    this._benchFighters.delete(pick.uid);
    sub.i=idx >= 0 ? idx : this.team.length;
    sub._reinforcement=false;
    sub.x = f.x; sub.y = f.y; sub.inv = 1.0;
    this.reserve = this.reserve.filter(c => c !== pick);
    if (idx >= 0) this.team[idx] = sub; else this.team.push(sub);
    this.game.buildTeamSlots?.();
    if (wasActive || !this.me()?.alive) this.active = this.team.indexOf(sub);
    this.vfx.ring(sub.x, sub.y, { r0: 8, vr: 320, life: 0.5, color: '#9be7c4', width: 5 });
    this.vfx.burst(sub.x, sub.y, { count: 12, color: '#9be7c4', speed: 190, life: 0.45, r: 3 });
    const en = window.MorrowwishI18n?.get?.() !== 'zh';
    this.vfx.text(sub.x, sub.y - 46, en ? 'SUB IN!' : '替补上场!', '#9be7c4', 15);
    this.game.toast(en ? (State.catName(pick)) + ' subs in for ' + State.catName(f.cat) + '!'
                       : State.catName(f.cat) + ' 倒下，' + State.catName(pick) + ' 替补上场！');
    window.arcadeMetric?.('bond_reserve_sub', {});
    return true;
  }

  // DEBUG (?debug=1): record one resolved hit with its full damage factor breakdown so a real
  // fight can be inspected/exported afterward — settles "why this damage" without guessing.
  _dbg(dir, skill, rawDmg, dealt, target, proj, finalDmg, extra) {
    if (!this._dbgLog) return;
    const playerHits = dir === 'me→enemy';                         // attacker is YOUR cat
    const el = skill && skill.element;
    const defSpecies = target?.sp?.id || target?.cat?.species;
    const elem = (el && defSpecies && window.Skills) ? window.Skills.effectiveness(el, window.Skills.elementOf(defSpecies)) : 1;
    const nameOf = f => (f?.cat && window.State?.catName?.(f.cat)) || f?.sp?.name || f?.sp?.id || f?.cat?.species || '?';
    // Resolve the actual ATTACKER so each row names BOTH sides with an unambiguous 🟢(yours)/🔴(wild)
    // tag — the old log showed only the target's bare cat-name, so a 露露-vs-露露-ish fight was
    // impossible to read (owner: "分不清哪个是我的"). Attacker = the active player cat when WE hit;
    // for an enemy hit we can't always know which wild fired, so tag by SIDE only.
    const MINE = 'ALLY:', FOE = 'WILD:';   // debug-log side tags (ASCII — console/clipboard only, not player UI)
    let atkName;
    // The firing cat is set by the cast entry points (fireBasic/castOffensiveSkill set _dbgFiringCat
    // to the fighter that is attacking RIGHT NOW). Use it, NOT this.me() — an ALLY's shot was being
    // mislabeled with the active cat's name (owner saw fire-cat 圆宝 "firing" an ally's elec skills).
    if (playerHits) atkName = MINE + nameOf((proj && proj._firedBy) || this._dbgFiringCat || this.me() || this.team?.find(c => c.alive));
    else {
      const live = this.liveEnemies ? this.liveEnemies() : (this.enemies || []).filter(e => e.alive);
      const byElem = el ? live.find(e => e.element === el) : null;
      atkName = FOE + nameOf(byElem || live[0] || target);
    }
    const tgtName = (playerHits ? FOE : MINE) + nameOf(target);
    // Reaction/elem/basic-tag multiplier bucket (what applyHitEffects did BEFORE hurtEnemy).
    // rawDmg already includes skill.power + bond + BASIC_POWER_MULT + traitMult; dealt is
    // post-reaction/elem. The FINAL HP delta is finalDmg (post-vuln/stagger/combo/execute/
    // closing/levelSup). The 'mult' column separates the two phases:
    //   reactMult = dealt / rawDmg        (combo+elem+basic-tag+conductive, from applyHitEffects)
    //   postMult  = finalDmg / dealt      (vuln+stagger+combo+exec+closing+levelSup, from hurtEnemy)
    //   total     = finalDmg / rawDmg
    const safe = n => (Number.isFinite(n) && n > 0) ? n : 0;
    const reactMult = rawDmg > 0 ? (dealt / rawDmg) : 1;
    const finalN = safe(finalDmg);
    const postMult = dealt > 0 && finalN > 0 ? (finalN / dealt) : 1;
    const total = rawDmg > 0 && finalN > 0 ? (finalN / rawDmg) : 1;
    const hitTier = extra?.hitTier || '-';
    const traitM = extra?.traitMult || 1;
    // Drain ALL stashed breakdowns from this hit — attacker side, applyHitEffects,
    // resolveHit shield/vuln, hurtEnemy vuln/combo/execute/closing/levelSup — then
    // clear them so the next hit starts fresh. Any site that forgets to stash leaves
    // its field undefined (not stale from a prior hit).
    const C = this._dbgCasterBreakdown  || {};
    const A = this._dbgApplyBreakdown   || {};
    const R = this._dbgResolveBreakdown || {};
    const H = this._dbgHurtBreakdown    || {};
    this._dbgCasterBreakdown = this._dbgApplyBreakdown = this._dbgResolveBreakdown = this._dbgHurtBreakdown = null;
    this._dbgLog.push({
      t: +this.t.toFixed(2),
      who: atkName + ' → ' + tgtName,
      attacker: atkName, target: tgtName,
      skill: (skill && (skill.id || skill.name)) || (skill && skill.isBasic ? 'basic' : 'toy'),
      kind: skill && skill.kind || (skill && skill.isBasic ? 'basic' : '-'),
      element: el || '-',
      raw: Math.round(rawDmg), dealt: Math.round(dealt), final: Math.round(finalN),
      elemMult: +elem.toFixed(2),
      reactMult: +reactMult.toFixed(2),
      postMult: +postMult.toFixed(2),
      total: +total.toFixed(2),
      tier: hitTier,
      // ---- ATTACKER SIDE ----
      atkLv: C.casterLv ?? '-',
      atkDmg: C.casterDmg != null ? Math.round(C.casterDmg) : '-',
      atkStats: (C.casterPow!=null?('p'+C.casterPow+'/a'+C.casterAgi+'/v'+C.casterVit):'-'),
      skPow: C.skillPower ?? '-',
      powEff: C.powEffective != null ? +C.powEffective.toFixed(2) : '-',
      outBuff: C.outgoingBuff != null ? +C.outgoingBuff.toFixed(2) : '-',
      boostT: C.damageBoostT != null ? +C.damageBoostT.toFixed(2) : '-',
      knead: C.kneadStacks ?? '-',
      weak: C.weakened ? 'Y' : '-',
      bond: C.bondDmgMul != null ? +C.bondDmgMul.toFixed(2) : '-',
      trait: +(C.dmgOutMult ?? traitM).toFixed(2),
      aff: C.affinity ?? '-',
      // ---- APPLY HIT (reaction/elem/basic-tag) ----
      comboBonus: A.comboBonus != null ? +A.comboBonus.toFixed(2) : '-',
      comboEffect: A.comboEffect || '-',
      conductive: A.conductive != null ? +A.conductive.toFixed(2) : '-',
      basicTagMul: A.basicTagMul != null ? +A.basicTagMul.toFixed(2) : '-',
      basicNTags: A.basicNTags ?? '-',
      tgtTags: (A.tags||[]).join('|') || '-',
      tgtStatus: (A.statusActive||[]).join('|') || '-',
      // ---- RESOLVE (shield / protect / vuln-flat) ----
      hadShield: R.hadShield ? 'Y' : '-',
      shieldRed: R.shieldRed != null ? +R.shieldRed.toFixed(2) : '-',
      hadProtect: R.hadProtect ? 'Y' : '-',
      hadReflect: R.hadReflect ? 'Y' : '-',
      vulnFlat: R.vulnFlatMul != null ? +R.vulnFlatMul.toFixed(2) : '-',
      // ---- HURT (vuln/combo/execute/closing/lvlSup) ----
      lvlSup: H.levelSup != null ? +H.levelSup.toFixed(2) : +((playerHits ? this.levelSuppression : this.enemyLevelMult) || 1).toFixed(2),
      vulnB: H.vulnBonus != null ? +H.vulnBonus.toFixed(2) : '-',
      comboB: H.comboBonus != null ? +H.comboBonus.toFixed(2) : '-',
      execB: H.executeBonus != null ? +H.executeBonus.toFixed(2) : '-',
      closeB: H.closeBonus != null ? +H.closeBonus.toFixed(2) : '-',
      staggerT: H.staggerT != null ? +H.staggerT.toFixed(2) : '-',
      hpFrac: H.hpFracBefore != null ? +H.hpFracBefore.toFixed(2) : '-',
      sumBonus: H.sumBonus != null ? +H.sumBonus.toFixed(2) : '-',
      combo: this.combo || 0,
      tgtHp: Math.round(target?.hp ?? 0) + '/' + Math.round(target?.maxhp ?? 0),
    });
  }
  // DEBUG: toggle live recording for THIS fight (button-driven). Returns the new state.
  toggleDebugRecord() {
    this._debug = !this._debug;
    if (this._debug) { this._dbgLog.length = 0; }   // fresh capture each time you turn it on
    return this._debug;
  }
  // DEBUG: copy the current fight log to the clipboard as readable text (one row per hit).
  copyDebugLog() {
    const rows = (this._dbgLog && this._dbgLog.length) ? this._dbgLog : (window.CatBondDebugLast || []);
    if (!rows.length) return false;
    const header = 't\twho\tskill\tkind\telem\traw\tdealt\tfinal\telemM\treactM\tpostM\ttotal\ttier\tatkLv\tatkDmg\tatkStats\tskPow\tpowEff\toutBuff\tboostT\tknead\tweak\tbond\ttrait\taff\tcomboBns\tcomboEff\tconduct\tbasicMul\tbasicN\ttgtTags\ttgtStatus\thadShld\tshldRed\thadProt\thadRefl\tvulnFlat\tlvlSup\tvulnB\tcomboB\texecB\tcloseB\tstaggerT\thpFrac\tsumBonus\tcombo\ttgtHp';
    const body = rows.map(r => [r.t, r.who, r.skill, r.kind, r.element, r.raw, r.dealt, r.final, r.elemMult, r.reactMult, r.postMult, r.total, r.tier, r.atkLv, r.atkDmg, r.atkStats, r.skPow, r.powEff, r.outBuff, r.boostT, r.knead, r.weak, r.bond, r.trait, r.aff, r.comboBonus, r.comboEffect, r.conductive, r.basicTagMul, r.basicNTags, r.tgtTags, r.tgtStatus, r.hadShield, r.shieldRed, r.hadProtect, r.hadReflect, r.vulnFlat, r.lvlSup ?? r.lvlSuppress, r.vulnB, r.comboB, r.execB, r.closeB, r.staggerT, r.hpFrac, r.sumBonus, r.combo, r.tgtHp].join('\t')).join('\n');
    const text = header + '\n' + body;
    try { navigator.clipboard?.writeText(text); } catch (_) {}
    console.log(text);
    return true;
  }
  // DEBUG: dump + stash the whole fight log at battle end (console.table + window.CatBondDebugLast).
  _dbgDump() {
    if (!this._dbgLog || !this._dbgLog.length) return;
    try {
      const rows = this._dbgLog.slice();            // snapshot — the live array is reused next battle
      console.log('%c[Cat Bond debug] fight log — ' + rows.length + ' hits, result=' + this.result, 'color:#6cf;font-weight:bold');
      console.table(rows);
      // totals by SIDE (ally outgoing vs wild incoming) — keyed on the attacker's side tag.
      const bySide = {};
      for (const r of rows) { const k = (r.attacker || '').startsWith('ALLY') ? 'ALLY→WILD' : 'WILD→ALLY'; (bySide[k] ??= { hits: 0, dealt: 0 }); bySide[k].hits++; bySide[k].dealt += r.dealt; }
      console.log('[Cat Bond debug] totals by side:', bySide);
      window.CatBondDebugLast = rows;               // survives the auto-return to the yard
      // AUTO-COPY to clipboard the instant a recorded fight ends — the battle UI (and the 🐛 button)
      // vanish on the auto-return to the yard, so there was no chance to click "export" (owner:
      // "打完就直接退出了"). Now the log is already in your clipboard; a toast confirms it.
      const header = 't\twho\tskill\tkind\telem\traw\tdealt\tfinal\telemM\treactM\tpostM\ttotal\ttier\tatkLv\tatkDmg\tatkStats\tskPow\tpowEff\toutBuff\tboostT\tknead\tweak\tbond\ttrait\taff\tcomboBns\tcomboEff\tconduct\tbasicMul\tbasicN\ttgtTags\ttgtStatus\thadShld\tshldRed\thadProt\thadRefl\tvulnFlat\tlvlSup\tvulnB\tcomboB\texecB\tcloseB\tstaggerT\thpFrac\tsumBonus\tcombo\ttgtHp';
      const text = header + '\n' + rows.map(r => [r.t, r.who, r.skill, r.kind, r.element, r.raw, r.dealt, r.final, r.elemMult, r.reactMult, r.postMult, r.total, r.tier, r.atkLv, r.atkDmg, r.atkStats, r.skPow, r.powEff, r.outBuff, r.boostT, r.knead, r.weak, r.bond, r.trait, r.aff, r.comboBonus, r.comboEffect, r.conductive, r.basicTagMul, r.basicNTags, r.tgtTags, r.tgtStatus, r.hadShield, r.shieldRed, r.hadProtect, r.hadReflect, r.vulnFlat, r.lvlSup ?? r.lvlSuppress, r.vulnB, r.comboB, r.execB, r.closeB, r.staggerT, r.hpFrac, r.sumBonus, r.combo, r.tgtHp].join('\t')).join('\n');
      window.CatBondDebugText = text;               // plain-text form, also grabbable via copy(CatBondDebugText)
      try { navigator.clipboard?.writeText(text); } catch (_) {}
      this.game?.toast?.(window.MorrowwishI18n?.get?.()==='zh'?'🐛 战斗日志已复制到剪贴板':'🐛 Fight log copied to clipboard');
    } catch (_) {}
  }
  finish(win) {
    this.done = true;
    if (win) { this.result = 'win'; }
    else {
      // Owner 2026-11-27 (playtest cycles w62cwoq5u/wm8tsdl5o/wpt9x2xs6 top P0):
      // split the monolithic 'flee' terminal state into ternary buckets so a
      // 'differential' outcome is honestly reported. Prior code labeled a 92%
      // HP chip-barely-missed-capture timeout and a 32% HP out-DPS'd cornering
      // with the SAME 'wild cat fled' card. Now:
      //   flee-dominant  = timeout but player clearly winning (team hp ≥ 0.70 + wild pack ≤ 0.30)
      //   flee-cornered  = team got out-traded (team hp < 0.25)
      //   flee-stalemate = anything in between (the generic 'got away' story)
      // All three legacy-safe: downstream consumers reading result.startsWith('flee')
      // keep working. The cycle-log banner can branch on the sub-tag.
      try {
        const alive = this.team ? this.team.filter(c => c.alive) : [];
        let teamHp = 0, teamMax = 0;
        for (const c of alive) { teamHp += Math.max(0, c.hp); teamMax += c.maxhp || 0; }
        const teamFrac = teamMax ? teamHp / teamMax : 0;
        let wildHp = 0, wildMax = 0;
        for (const e of (this.enemies || [])) { if (e.alive) { wildHp += Math.max(0, e.hp); wildMax += e.maxhp || 0; } }
        const wildFrac = wildMax ? wildHp / wildMax : 0;
        if (teamFrac >= 0.70 && wildFrac <= 0.30) this.result = 'flee-dominant';
        else if (teamFrac < 0.25)                 this.result = 'flee-cornered';
        else                                      this.result = 'flee-stalemate';
      } catch (_) { this.result = 'flee'; }
    }
    this.shakeT = 0.5;
    if (this._debug) this._dbgDump();
  }

  // themed battle backdrop; recolors per world-map region (this.theme)
  hillBand(ctx, W, baseY, amp, freq) {
    ctx.beginPath(); ctx.moveTo(0, baseY);
    for (let x = 0; x <= W; x += 18) ctx.lineTo(x, baseY - Math.abs(Math.sin(x / W * Math.PI * freq * 2 + 1)) * amp);
    ctx.lineTo(W, baseY + 300); ctx.lineTo(0, baseY + 300); ctx.closePath(); ctx.fill();
  }

  // ---------------- draw ----------------
  draw(ctx) {
    const { W, H } = this;
    ctx.save();
    // HIT-FEEL camera shake (resurrected): offset the whole scene by maxShake*trauma²
    // with a directional kick along the last hit normal + decaying random jitter. The
    // old code deleted shake to avoid exposing letterbox strips on portrait; we instead
    // CLAMP the offset small and the background (drawArenaBackground) paints the full
    // canvas, so a few px of translate never reveals an undrawn edge.
    let _shx = 0, _shy = 0;
    // Cinematic paintings stay screen-anchored: shake the impact VFX after the
    // cut-in, never the full-screen artwork or its feathered perimeter.
    if (this.shakeTrauma > 0.001 && !this.ultCinematic && !(this.duoCinematic?.t > 0)) {
      const maxShake = this.game.isTouch ? 2.5 : 5;
      const amt = maxShake * this.shakeTrauma * this.shakeTrauma;
      const rnd = () => (Math.random() * 2 - 1);
      _shx = this.shakeDirX * amt * 0.6 + rnd() * amt;
      _shy = this.shakeDirY * amt * 0.6 + rnd() * amt;
      _shx = Math.max(-maxShake, Math.min(maxShake, _shx));
      _shy = Math.max(-maxShake, Math.min(maxShake, _shy));
      // Fill the untranslated canvas with the backdrop sky first, so the ≤maxShake
      // translate can never reveal an undrawn edge (the old letterbox bug).
      ctx.fillStyle = (this.theme && this.theme.sky2) || '#4a3570';
      ctx.fillRect(0, 0, W, H);
      ctx.translate(_shx, _shy);
    }

    this.drawArenaBackground(ctx, W, H);
    this.drawDuoField(ctx);
    if(this.duoCinematic?.t>0){
      const v=this.duoCinematic,k=Math.max(0,v.t/v.max),elapsed=v.max-v.t;
      ctx.save();
      // Battle-space focus rather than screen-wide spinning sticker graphics.
      ctx.fillStyle='rgba(30,26,45,'+(Math.min(.10,Math.sin(Math.PI*elapsed/v.max)*.10))+')';
      ctx.fillRect(0,0,W,H);
      ctx.textAlign='center';
      ctx.font='800 '+(this.game.isTouch?12:15)+'px system-ui';
      ctx.fillStyle='rgba(255,253,238,'+(k*.92)+')';
      ctx.shadowColor=v.first;ctx.shadowBlur=9;
      // Always balance the inner save. The previous conditional skipped
      // restore after 1.75s, leaking shadow/compositing state into every frame.
      ctx.restore();
    }

    if (this.flash > 0) { ctx.fillStyle = `rgba(157,123,255,${this.flash})`; ctx.fillRect(0, 0, W, H); }

    // Legacy full-screen ULT cinematic disabled; duo animations are separate.

    this.drawPackMorale(ctx, W);

    // aim reticle
    const m = this.game.mouse;
    if (m) { ctx.strokeStyle = 'rgba(255,211,107,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m.x, m.y, 9, 0, Math.PI * 2); ctx.moveTo(m.x - 13, m.y); ctx.lineTo(m.x + 13, m.y); ctx.moveTo(m.x, m.y - 13); ctx.lineTo(m.x, m.y + 13); ctx.stroke(); }

    this.drawAimPreview(ctx);

    // Manual target guide stays below the cat bodies and is thin enough not
    // to clutter a small phone. Tapping a wild cat locks it until it leaves.
    if(!this.autoMode && (this.game.isTouch||this._lockIdx!=null)){
      const target=this.lockedEnemy();
      const actor=this.me();
      if(target&&actor){
        ctx.save();ctx.strokeStyle='rgba(247,215,130,.46)';
        ctx.lineWidth=1.7;ctx.setLineDash([5,8]);
        ctx.beginPath();ctx.moveTo(actor.x,actor.y-5);ctx.lineTo(target.x,target.y-5);ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle='rgba(255,235,159,.85)';ctx.lineWidth=1.7;
        ctx.beginPath();ctx.arc(target.x,target.y,34+2*Math.sin(this.t*3),0,Math.PI*2);ctx.stroke();
        ctx.restore();
      }
    }

    this.drawFields(ctx);                // elemental ground zones, beneath the action
    window.CatBondTraitFX?.draw(ctx,this,(out,x,y,angle,color,alpha,id,time)=>{
      // Composite the same animated breed artwork used by living fighters into
      // a transparent reusable buffer. Tint only the sprite, never the arena.
      const draw=window.CatMotion?.draw||window.CatArt?.drawCat,sp=GameData.speciesById(id);
      if(!draw||!sp||!out.canvas?.ownerDocument)return false;
      let tile=this._traitGhostTile;
      if(!tile){tile=out.canvas.ownerDocument.createElement('canvas');tile.width=192;tile.height=192;this._traitGhostTile=tile;}
      const c=tile.getContext('2d');if(!c)return false;
      c.save();try{
        c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,192,192);
        const owner=this.team.find(a=>a.cat?.species===id);
        draw(c,96,96,{species:sp,scale:this.catScale('ally'),face:Math.cos(angle)<0?-1:1,t:time,pose:'play',motion:1,stride:time*25,mood:'happy',growth:owner?(window.Growth?.visual(owner.cat)||null):null});
        c.globalCompositeOperation='source-atop';c.globalAlpha=.72;c.fillStyle=color;c.fillRect(0,0,192,192);
      }finally{c.restore();}
      out.save();try{out.globalAlpha=Math.max(0,Math.min(1,alpha*.68));out.drawImage(tile,x-96,y-96);}finally{out.restore();}
      return true;
    });
    if(this._solarUlt){const q=this._solarUlt;window.CatBondUltVFX?.drawSolarCharge(ctx,this.solarGeometry(q.f,q.skill._solarAim),1-q.t/q.max,this.t);}
    for(const wall of this.barrierWalls||[])
      window.CatBondWardArt?.drawFlatWall?.(ctx,wall,this.t);
    // vfx under-layer (trails, rings, muzzle)
    this.vfx.draw(ctx,'back');
    window.CatBondSkillFX?.drawTravel(ctx,this._travelFX||[],this.t);
    this.drawSkillStrokes(ctx);
    this.drawBeams(ctx);
    this.drawDeathRay(ctx);                        // 破坏死光 sweeping beam (additive + scorch)

    // Artillery ground telegraphs and elevated lob silhouettes are shared by both sides.
    for(const b of this._umbralLobs||[])if(b.launched)window.CatBondSkillFX?.drawUmbralLob(ctx,b,this.t);
    // projectiles with glow
    for (const p of this.projectiles) {
      if(window.CatBondSkillFX?.drawMeteorFlight(ctx,p,this.t))continue;
      if(window.CatBondMoonFX?.drawProjectile(ctx,p,this.t))continue;
      if(window.CatBondSkillFX?.drawIdentityProjectile(ctx,p,this.t))continue;
      // ADDITIVE TAPERED RIBBON trail from the position history (bright/wide head →
      // transparent tail), drawn under the body. Round caps hide the segment seams.
      const h = p._hist;
      if (h && h.length >= 4) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.strokeStyle = p.color;
        const segs = h.length / 2 - 1;
        for (let s = 0; s < segs; s++) {
          const t = (s + 1) / segs;                        // 0 tail → 1 head
          ctx.globalAlpha = 0.5 * t;
          ctx.lineWidth = Math.max(1, p.r * 1.3 * t);
          ctx.beginPath();
          ctx.moveTo(h[s * 2], h[s * 2 + 1]);
          ctx.lineTo(h[s * 2 + 2], h[s * 2 + 3]);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save(); ctx.translate(p.x, p.y);
      // Keep the silhouettes crisp: no generic circular glow halo around
      // every projectile. A hit gets a brief impact effect instead.
      ctx.globalAlpha=1;ctx.fillStyle=p.color;
      if(p.kind==='star'){ctx.rotate(this.t*8);star(ctx,0,0,p.r,p.r*.5,5);}
      else if(p.kind==='fish'){
        // 小鱼干: a little dried-fish, tumbling as it flies
        ctx.rotate(p.ang+this.t*9);
        const r=p.r;
        ctx.fillStyle='#e8b57a';ctx.strokeStyle='#b9823f';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.ellipse(0,0,r,r*0.62,0,0,Math.PI*2);ctx.fill();ctx.stroke();  // body
        ctx.beginPath();ctx.moveTo(-r*0.9,0);ctx.lineTo(-r*1.5,-r*0.6);ctx.lineTo(-r*1.5,r*0.6);ctx.closePath();ctx.fill();ctx.stroke(); // tail
        ctx.fillStyle='#4a3524';ctx.beginPath();ctx.arc(r*0.5,-r*0.12,r*0.14,0,Math.PI*2);ctx.fill(); // eye
        // little cross-hatch "dried" marks
        ctx.strokeStyle='#c8914f';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-r*0.2,-r*0.4);ctx.lineTo(-r*0.2,r*0.4);ctx.moveTo(r*0.2,-r*0.35);ctx.lineTo(r*0.2,r*0.35);ctx.stroke();
      }else if(p.kind==='yarn'){
        // 毛线团: a wound yarn ball, spinning, in the cat's element tint
        ctx.rotate(p.ang+this.t*11);
        const r=p.r;
        ctx.fillStyle=p.color;ctx.strokeStyle='rgba(0,0,0,0.25)';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
        // wound strands: a few arcs across the ball
        ctx.strokeStyle='rgba(255,255,255,0.55)';ctx.lineWidth=1.4;
        for(let s=-2;s<=2;s++){ctx.beginPath();ctx.arc(0,0,r,s*0.5-0.6,s*0.5+0.6);ctx.stroke();}
        ctx.beginPath();ctx.ellipse(0,0,r,r*0.5,0.7,0,Math.PI*2);ctx.stroke();
        ctx.beginPath();ctx.ellipse(0,0,r*0.5,r,0.7,0,Math.PI*2);ctx.stroke();
      }else if(p.kind==='claw'){
        ctx.rotate(p.ang);
        ctx.strokeStyle='#fff5d5';ctx.lineWidth=3;ctx.lineCap='round';
        for(let k=-1;k<=1;k++){
          ctx.beginPath();ctx.moveTo(-p.r*1.2,k*4-4);ctx.quadraticCurveTo(0,k*4+1,p.r*1.5,k*4+7);ctx.stroke();
        }
      }else if(p.kind==='leaf'){
        ctx.rotate(p.ang+Math.sin(this.t*14)*.2);
        ctx.fillStyle='#96f1a9';ctx.beginPath();ctx.moveTo(-14,0);
        ctx.quadraticCurveTo(2,-9,16,0);ctx.quadraticCurveTo(2,9,-14,0);ctx.fill();
        ctx.strokeStyle='#efffd5';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(-11,0);ctx.lineTo(13,0);ctx.stroke();
      }else if(p.kind==='lightningOrb'){
        // Unmistakable slow, crackling ORB, not a yellow generic bullet.
        const pulse=.94+.10*Math.sin(this.t*21);
        ctx.globalAlpha=.58;ctx.strokeStyle='#5367bb';ctx.lineWidth=3;
        ctx.beginPath();ctx.arc(0,0,p.r*pulse+3,0,Math.PI*2);ctx.stroke();
        ctx.globalAlpha=.89;ctx.fillStyle='#ffdfa3';
        ctx.beginPath();ctx.arc(0,0,p.r*pulse,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#fffaf3';ctx.beginPath();ctx.arc(-2,-2,p.r*.51,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#7489d2';ctx.lineWidth=2;ctx.globalAlpha=.85;
        for(let j=0;j<5;j++){
          const a=j*Math.PI*2/5+this.t*7;
          ctx.beginPath();ctx.moveTo(Math.cos(a)*p.r*.67,Math.sin(a)*p.r*.67);
          ctx.lineTo(Math.cos(a+.35)*(p.r+6),Math.sin(a+.35)*(p.r+6));ctx.stroke();
        }
      }else if(p.kind==='fireball'){
        ctx.rotate(p.ang);
        const flicker=Math.sin(this.t*26)*3;
        // A directional, tapered flame with a trailing fork, not an orange orb.
        ctx.fillStyle='#db603f';ctx.beginPath();ctx.moveTo(17,0);
        ctx.quadraticCurveTo(2,-13,-21,-9+flicker);
        ctx.quadraticCurveTo(-10,0,-23,9-flicker);
        ctx.quadraticCurveTo(3,14,17,0);ctx.fill();
        ctx.fillStyle='#fdb96d';ctx.beginPath();ctx.moveTo(18,0);
        ctx.quadraticCurveTo(0,-8,-13,-4);
        ctx.quadraticCurveTo(-5,0,-13,4);
        ctx.quadraticCurveTo(1,8,18,0);ctx.fill();
        ctx.fillStyle='#fff0bf';ctx.beginPath();ctx.moveTo(14,0);
        ctx.quadraticCurveTo(-1,-3,-5,0);ctx.quadraticCurveTo(-1,4,14,0);ctx.fill();
      }else if(p.kind==='fur'){
        // The basic yarn attack reads as a little thread bundle, not another light ball.
        ctx.rotate(this.t*7+p.ang);
        ctx.fillStyle='#e5c5a9';ctx.beginPath();ctx.ellipse(0,0,p.r*1.1,p.r*.85,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#a6826f';ctx.lineWidth=1.5;
        for(let i=-1;i<=1;i++){
          ctx.beginPath();ctx.ellipse(0,i*2,p.r*.85,p.r*.48,i*.8,0,Math.PI*2);ctx.stroke();
        }
        ctx.beginPath();ctx.moveTo(-p.r,0);ctx.quadraticCurveTo(-p.r*2,5,-p.r*2.5,-3);ctx.stroke();
      }else if(p.kind==='ball'){
        // Wild enemy attacks are narrow warning darts with tails, not pastel pellets.
        ctx.rotate(p.ang);
        ctx.fillStyle=p.color;ctx.beginPath();ctx.moveTo(15,0);
        ctx.lineTo(-6,-7);ctx.lineTo(-3,0);ctx.lineTo(-6,7);ctx.closePath();ctx.fill();
        ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(-2,-10);ctx.lineTo(12,0);ctx.lineTo(-2,10);ctx.stroke();
      }else if(p.kind==='hex'){
        ctx.rotate(this.t*2.6);ctx.strokeStyle='#e8c5ff';ctx.lineWidth=3;
        ctx.beginPath();for(let i=0;i<=6;i++){const a=i*Math.PI/3;
          if(i===0)ctx.moveTo(Math.cos(a)*15,Math.sin(a)*15);
          else ctx.lineTo(Math.cos(a)*15,Math.sin(a)*15);}ctx.stroke();
        ctx.rotate(-this.t*5.2);ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.stroke();
      }else{
        ctx.rotate(p.ang);
        ctx.beginPath();ctx.moveTo(p.r*1.7,0);ctx.lineTo(-p.r*.8,-p.r*.65);
        ctx.lineTo(-p.r*.5,0);ctx.lineTo(-p.r*.8,p.r*.65);ctx.closePath();ctx.fill();
      }
      if(!['claw','leaf','fireball','hex','fur','ball','fish','yarn'].includes(p.kind)){
        ctx.fillStyle='rgba(255,255,255,.9)';ctx.beginPath();ctx.arc(0,0,p.r*.45,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }

    // wild pack — draw every live enemy (back-to-front by y)
    const sorted = this.liveEnemies().slice().sort((a, b) => a.y - b.y);
    this._enemyTagQueue=[];
    for (const e of sorted) {
      // Telegraph warning — distinct shapes so the player can read the threat:
      //   nova    = a RADIAL ring that fills as it charges (dodge outward / away)
      //   barrage = a DIRECTIONAL cone along the aim (dodge sideways out of the line)
      if (e.telegraph > 0) {
        const k = Math.max(0, Math.min(1, 1 - e.telegraph / (e.telegraphMax || 0.8)));  // 0→1 charge
        const pulse = 0.45 + 0.4 * Math.abs(Math.sin(this.t * 14));
        ctx.save();
        if (e.telegraphKind === 'smash') {
          // MUST-DODGE heavy: a fixed-radius red danger disc on the ground where the
          // hit will land, with a shrinking inner reticle that converges at release so
          // the timing is readable. Leave the circle before it closes.
          const tx = (e.smashTarget && e.smashTarget.x) || e.x, ty = (e.smashTarget && e.smashTarget.y) || e.y, R = 86;
          ctx.globalAlpha = pulse * 0.26; ctx.fillStyle = '#ff2d55';
          ctx.beginPath(); ctx.arc(tx, ty, R, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = Math.min(1, pulse + 0.3); ctx.strokeStyle = '#ff2d55'; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(tx, ty, R, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = pulse; ctx.lineWidth = 3;          // converging inner reticle
          ctx.beginPath(); ctx.arc(tx, ty, R * (1 - k), 0, Math.PI * 2); ctx.stroke();
        } else if (e.telegraphKind === 'nova') {
          const R = 34 + k * 30;
          ctx.globalAlpha = pulse * 0.3;                       // filled danger disc
          ctx.fillStyle = '#ff4d6d';
          ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = pulse; ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, Math.PI * 2); ctx.stroke();
        } else if (e.telegraphKind === 'enemyUlt') {
          // CHARGED ULT: a big RADIAL danger disc (the release is a 360° burst, NOT a cone), in the
          // ult's element colour + double ring so it reads as the biggest, all-around threat.
          const uc = e.ultSkill ? this.elemColor(e.ultSkill.element || e.element) : '#ffd36b';
          const R = 70 + k * 90;
          ctx.globalAlpha = pulse * 0.26; ctx.fillStyle = uc;
          ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = Math.min(1, pulse + 0.2); ctx.strokeStyle = uc; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(e.x, e.y, R, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(e.x, e.y, R * 0.6, 0, Math.PI * 2); ctx.stroke();
        } else if (e.telegraphKind === 'pounce') {
          // ambusher leap: pulsing ring + dashed line to the target it will jump
          ctx.globalAlpha = pulse; ctx.strokeStyle = '#fb745d'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.arc(e.x, e.y, 30 + k * 26, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([7, 5]);
          const target = this.team.find(f => f.alive);
          if (target) { ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(target.x, target.y); ctx.stroke(); }
          ctx.setLineDash([]);
        } else {
          const aim = e.telegraphAim || 0, half = 0.42, reach = 150 + k * 120;
          ctx.globalAlpha = pulse * 0.28;                      // aimed warning cone
          ctx.fillStyle = e.element ? this.elemColor(e.element) : '#ff7b9c';
          ctx.beginPath(); ctx.moveTo(e.x, e.y);
          ctx.arc(e.x, e.y, reach, aim - half, aim + half); ctx.closePath(); ctx.fill();
          ctx.globalAlpha = pulse; ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.5;
          ctx.stroke();
        }
        ctx.restore();
      }
      // CHARGING-BODY tell: while an enemy winds up ANY special, its body glows and
      // trembles harder as release nears, so you can read WHICH cat is about to strike
      // (not just the ground danger zone). Mirrors the player's heavy-skill wind-up.
      if (e.telegraph > 0) {
        const k = Math.max(0, Math.min(1, 1 - e.telegraph / (e.telegraphMax || 0.8)));  // 0→1 charge
        const col = e.telegraphKind === 'smash' ? '#ff2d55'
          : e.telegraphKind === 'nova' ? '#ff4d6d'
          : e.telegraphKind === 'enemyUlt' ? (e.ultSkill ? this.elemColor(e.ultSkill.element || e.element) : '#ffd36b')
          : (e.element ? this.elemColor(e.element) : '#ff7b9c');
        // converging ring that tightens onto the body as the cast completes
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rad = 46 - 18 * k, puls = 0.35 + 0.45 * Math.abs(Math.sin(this.t * (9 + 12 * k)));
        ctx.globalAlpha = puls * (0.4 + 0.5 * k);
        ctx.strokeStyle = col; ctx.lineWidth = 2 + 3 * k;
        ctx.beginPath(); ctx.arc(e.x, e.y, rad, 0, Math.PI * 2); ctx.stroke();
        // brightening core halo as it nears release
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, 30 + 10 * k);
        g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.18 + 0.32 * k; ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(e.x, e.y, 30 + 10 * k, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        // high-charge tremble: a DRAW-ONLY offset (never touches real coords) so the
        // body visibly shakes as release nears. Applied to the body save() below.
        if (k > 0.45) { const j = (k - 0.45) * 5; e._castShakeX = Math.sin(this.t * 55) * j * 0.4; e._castShakeY = Math.cos(this.t * 61) * j * 0.3; }
        else { e._castShakeX = 0; e._castShakeY = 0; }
      } else { e._castShakeX = 0; e._castShakeY = 0; }
      ctx.save();
      if (e._castShakeX || e._castShakeY) ctx.translate(e._castShakeX, e._castShakeY);
      // HIT-FEEL: self-recoil shove (draw-only) + on-hit squash (compress toward ground,
      // springs back). Applied as a transform around the body so the struck cat reacts.
      if (e._recoilX || e._recoilY) ctx.translate(e._recoilX || 0, e._recoilY || 0);
      if (e.hitSquash > 0) {
        const q = e.hitSquash;
        ctx.translate(e.x, e.y + 24 * q); ctx.scale(1 + q * 0.6, 1 - q); ctx.translate(-e.x, -(e.y + 24 * q));
      }
      if(e.phase>0){
        ctx.strokeStyle=e.phase>1?'#ff794f':'#ffc16e';ctx.lineWidth=3;
        ctx.beginPath();ctx.arc(e.x,e.y,31+Math.sin(this.t*4)*3,0,Math.PI*2);ctx.stroke();
      }
      // status color wash (frozen=blue tint, burn=orange, etc.) via a soft overlay ring
      if (e.status) { const k = Object.keys(e.status); if (k.length) { const info = (Skills.TAG_INFO || {})[k[0]]; if (info) { ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(this.t * 6); ctx.fillStyle = info.color; ctx.beginPath(); ctx.ellipse(e.x, e.y + 6, 24, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } } }
      // CAT-POUNCE PREP (猫味预备动作): while winding up, the body reads like a real cat
      // about to pounce — it crouches (squashes down + widens), its hindquarters waggle
      // side-to-side faster as release nears, and it leans toward the target. Draw-only
      // (translate→squash/lean→translate back); never touches real coords.
      let _pouncePrep = false;
      if (e.telegraph > 0 && !e.frozen) {
        _pouncePrep = true;
        const k = Math.max(0, Math.min(1, 1 - e.telegraph / (e.telegraphMax || 0.8)));
        const crouch = 0.10 + 0.12 * k;                       // squash amount grows with charge
        const wig = Math.sin(this.t * (7 + 16 * k)) * (2 + 5 * k) * e.face;   // butt waggle, intensifies
        const aimLean = (e.telegraphAim != null ? Math.cos(e.telegraphAim) : e.face) * 3 * k;
        ctx.save();
        ctx.translate(e.x + aimLean + wig * 0.5, e.y + 33 * crouch);   // keep paws planted while squashing
        ctx.scale(1 + crouch * 0.5, 1 - crouch);              // wider + lower = coiled to spring
        ctx.translate(-e.x, -(e.y + 33 * crouch));
      }
      window.CatBondWardArt?.draw(ctx,e,e.x,e.y,this.t,this.catScale('enemy'),'back');
      (window.CatMotion?.draw||CatArt.drawCat)(ctx,e.x,e.y,{
        species:e.sp,scale:this.catScale('enemy'),face:e.face,t:e.t,
        stride:e.stride,motion:e.motion||0,
        pose:e.frozen?'idle':e.pose,
        mood:e.frozen?'sleepy':((e.hp/e.maxhp<.28)?'sleepy':'alert')
      });
      if (_pouncePrep) ctx.restore();
      // WHITE connect-flash: an additive white bloom over the body for 1-2 frames so a
      // landed hit POPS (replaces the old translucent fade that read as "vanish").
      if (e.hitWhite > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const a = Math.min(1, e.hitWhite / 0.09);
        const r = 30 * this.catScale('enemy') / 0.62;
        const g = ctx.createRadialGradient(e.x, e.y - 6, 0, e.x, e.y - 6, r);
        g.addColorStop(0, 'rgba(255,255,255,' + (0.9 * a) + ')');
        g.addColorStop(0.6, 'rgba(255,255,255,' + (0.35 * a) + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y - 6, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      window.CatBondWardArt?.draw(ctx,e,e.x,e.y,this.t,this.catScale('enemy'),'front');
      this.drawControlOverlay(ctx, e);                     // persistent CC markers over the body
      // 虚弱 stagger: a pulsing gold ring + dizzy mark so the open window reads clearly
      if (e.staggerT > 0) {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.4 * Math.abs(Math.sin(this.t * 10));
        ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, 30 + 3 * Math.sin(this.t * 10), 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#ffd36b'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('💫', e.x, e.y - 48);
        ctx.restore();
      }
      ctx.restore();
      // locked-target reticle: show who you're focusing (rotates for life)
      if (this._lockIdx === e.i) {
        ctx.save();
        ctx.translate(e.x, e.y); ctx.rotate(this.t * 1.5);
        ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 2.5; ctx.globalAlpha = 0.9;
        const R = 30;
        for (let q = 0; q < 4; q++) {
          ctx.rotate(Math.PI / 2);
          ctx.beginPath(); ctx.arc(0, 0, R, -0.35, 0.35); ctx.stroke();
        }
        ctx.restore();
      }
      // commander focus-fire marker: the enemy the whole squad is ordered onto.
      if (this.autoMode && this.commandTarget?.id === e.i) {
        ctx.save();
        const pulse = 0.5 + 0.4 * Math.abs(Math.sin(this.t * 5));
        ctx.globalAlpha = pulse; ctx.strokeStyle = '#ff5a7a'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, 34 + 3 * Math.sin(this.t * 5), 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = pulse; ctx.fillStyle = '#ff5a7a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('🎯 集火', e.x, e.y - 98);
        ctx.restore();
      }
      const elemSym = this.elemSymbol(e.element);
      // VIP: the wild cat's card is drawn after the team, so a fighter walking under it never covers its name
      // (director at 72dbbc75: 汤圆 sat over 奶酥's card mid-fight).
      {const tag=[e.x, e.y - 78, e.hp / e.maxhp, GameData.RARITY[e.sp.rarity].color,
        `${elemSym} ${e.sp.name} Lv.${e.level}`, {current:e.poise,max:e.poiseMax,stagger:e.staggerT,recovering:e.poiseRecovering}];
      tag.enemy=e;(this._enemyTagQueue||(this._enemyTagQueue=[])).push(tag);}
      // Compact status grid BELOW the HP + poise card. Lift the card to reserve
      // two rows between its bottom edge and the cat's head.
      if (e.status) {
        const TAG=Skills.TAG_INFO||{};
        const icons={burn:'🔥',soak:'💧',shock:'⚡',oil:'🛢️',chill:'❄️',
          bleed:'🩸',blind:'🌀',bind:'🌿',expose:'❗',
          weaken:'🔻',rust:'🪓'};
        const priority=['chill','bind','shock','expose','rust',
          'blind','weaken','burn','bleed','soak','oil'];
        const shown=Object.keys(e.status)
          .filter(tg=>e.status[tg]>0&&icons[tg])
          .sort((a,b)=>priority.indexOf(a)-priority.indexOf(b)).slice(0,8);
        ctx.save();ctx.font='11px sans-serif';ctx.textAlign='center';
        shown.forEach((tg,i)=>{
          const row=Math.floor(i/4), col=i%4;
          const inRow=Math.min(4,shown.length-row*4);
          const ix=e.x+(col-(inRow-1)/2)*19,iy=e.y-36+row*18;
          ctx.fillText(icons[tg],ix,iy);
          const info=TAG[tg];
          const frac=info?.ttl?Math.max(0,Math.min(1,e.status[tg]/info.ttl)):0;
          if(frac>0){
            ctx.strokeStyle=info?.color||'#fff';ctx.lineWidth=1.5;
            ctx.beginPath();ctx.arc(ix,iy+3,7,-Math.PI/2,-Math.PI/2+frac*Math.PI*2);ctx.stroke();
          }
        });
        ctx.restore();
      }
    }

    // ALL alive team cats on the field (active highlighted, allies slightly dimmer)
    const teamSorted = this.team.filter(t => t.alive).slice().sort((a, b) => a.y - b.y);
    for (const tf of teamSorted) {
      const isMe = tf === this.me();
      const sp2 = GameData.speciesById(tf.cat.species);
      const fAim = isMe ? this.aim : (tf._aim || 0);
      const route=this.duoRun?.runners.find(r=>r.uid===tf.cat.uid);
      let visualX=tf.x,visualY=tf.y,visualPose=(tf.pounce||tf._leapT>0)?'play':(tf.moving?'walk':'idle');
      const hop=tf._hop||0;                                   // 泰山压顶 arc lift (body rises, shadow stays)
      if(route){
        const pct=Math.min(1,this.duoRun.age/this.duoRun.duration);
        // Outbound full-speed sprint, a contact leap, then a planted return.
        const outbound=pct<.70;
        const alpha=pct<.15?0:pct<.51?(pct-.15)/.36:pct<.70?1:Math.max(0,1-(pct-.70)/.30);
        const eased=Math.sin(Math.max(0,Math.min(1,alpha))*Math.PI*.5);
        visualX=outbound?route.fromX+(route.toX-route.fromX)*eased
          :route.fromX+(route.toX-route.fromX)*eased;
        visualY=outbound?route.fromY+(route.toY-route.fromY)*eased
          :route.fromY+(route.toY-route.fromY)*eased;
        visualPose=pct>.51&&pct<.70?'play':pct<.15?'idle':'run';
      }
      // HIT-FEEL: self-recoil shove on the struck cat (draw-only).
      if (tf._recoilX) visualX += tf._recoilX;
      if (tf._recoilY) visualY += tf._recoilY;
      ctx.save();
      // Never fade the kitten itself for hit i-frames or for being a teammate:
      // half-transparent coats make faces look grey/black over battlefield VFX.
      // Keep hit feedback in a small ground-level marker below instead.
      ctx.globalAlpha = 1;
      // HIT-FEEL on-hit squash (compress + spring back), draw-only around the body.
      if (tf.hitSquash > 0) {
        const q = tf.hitSquash;
        ctx.translate(visualX, visualY + 22 * q); ctx.scale(1 + q * 0.6, 1 - q); ctx.translate(-visualX, -(visualY + 22 * q));
      }
      // active cat gets a soft golden ground ring so you know who you control
      if (isMe) {
        // A clear grounded control marker; never obscure the kitten face.
        ctx.fillStyle='rgba(255,210,102,.20)';
        ctx.strokeStyle='rgba(225,154,54,.78)';ctx.lineWidth=2.5;
        ctx.beginPath();ctx.ellipse(visualX,visualY+5,35,10,0,0,Math.PI*2);
        ctx.fill();ctx.stroke();
      }
      // airborne shadow for a leap: a shrinking blob under the rising cat
      if (hop>1) { const s=Math.max(0.3,1-hop/70); ctx.fillStyle='rgba(0,0,0,0.18)'; ctx.beginPath(); ctx.ellipse(visualX,visualY+5,20*s,5*s,0,0,Math.PI*2); ctx.fill(); }
      const visualFace=route?(route.toX-route.fromX)*(this.duoRun.age/this.duoRun.duration<.70?1:-1)<0?-1:1
        :(tf.face||(Math.cos(fAim)<0?-1:1));
      visualY-=hop;
      window.CatBondWardArt?.draw(ctx,tf,visualX,visualY,this.t,this.catScale(isMe?'active':'ally'),'back');
      (window.CatMotion?.draw||CatArt.drawCat)(ctx,visualX,visualY,{
        species:sp2,scale:this.catScale(isMe?'active':'ally')*(tf.cat?.species==='senlin'?1.4:1),face:visualFace,t:tf.t||this.t,
        pose:visualPose,motion:route?1:(tf.moving?.86:0),
        stride:route?this.duoRun.age*26:tf.t*13,mood:'happy',
        growth:window.Growth?.visual(tf.cat)||null,charm:window.CBJournal?.charmOf?.(tf.cat)
      });
      if (tf.inv > 0) {
        // Invulnerability cue is OUTSIDE the cat face: no ghosting/dark mask.
        ctx.save();
        ctx.globalAlpha = .55;
        ctx.strokeStyle = '#fff2c6';
        ctx.lineWidth = 1.7;
        ctx.setLineDash([3,5]);
        ctx.beginPath();
        ctx.ellipse(visualX,visualY+7,31,9,0,0,Math.PI*2);
        ctx.stroke();
        ctx.restore();
      }
      // WHITE connect-flash on a struck player cat (additive bloom, not a vanish-fade).
      if (tf.hitWhite > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const a = Math.min(1, tf.hitWhite / 0.09), r = 30 * this.catScale(isMe?'active':'ally') / 0.62;
        const g = ctx.createRadialGradient(visualX, visualY - 6, 0, visualX, visualY - 6, r);
        g.addColorStop(0, 'rgba(255,255,255,' + (0.9 * a) + ')');
        g.addColorStop(0.6, 'rgba(255,255,255,' + (0.35 * a) + ')');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(visualX, visualY - 6, r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      window.CatBondWardArt?.draw(ctx,tf,visualX,visualY,this.t,this.catScale(isMe?'active':'ally'),'front');
      // Player cats also display persistent burn/shock/bleed/exposure instead
      // of an invisible debuff that only exists in damage numbers.
      window.CatBondSkillFX?.drawStatus(ctx,tf,this.t);
      ctx.restore();
      // Player HP/ult now live in the sleek top-left squad panel (drawSquadPanel),
      // not floating over the cat. Keep only a tiny active-cat chevron so you can
      // tell at a glance which kitten you're driving.
      if (isMe) {
        ctx.save(); ctx.globalAlpha = 0.9; ctx.fillStyle = '#ffd36b'; ctx.textAlign = 'center';
        ctx.font = '12px system-ui, sans-serif';
        const grownScale=window.Growth?.visual(tf.cat)?.scale||1;
        ctx.fillText('▾', tf.x, tf.y - Math.max(51,this.catScale('active')*72*grownScale) + 2 * Math.sin(this.t * 4));
        ctx.restore();
      }
    }

    // Over the fighters, but see-through where one of your cats is underneath (scorer A at 94a31cc6, zh #22: the wild
    // cat's label kept covering my own cat), so neither the name nor your cat disappears.
    if(!this._tagHud||this.t-this._tagHud.t>.3){
      const cr=ctx.canvas?.getBoundingClientRect?.(),boxes=[];
      // The Ultimate meter, the 🐠 chip and the steer line too (scorer A at 817b7664 en 035-038: the card sat on the Duo panel).
      if(cr)for(const id of ['battle-squad-rail','duo-burst','ult-wrap','battle-fish','battle-steer']){const el=document.getElementById(id);
        if(el&&!el.hidden&&el.offsetParent){const r=el.getBoundingClientRect();if(r.width&&r.height)boxes.push([r.left-cr.left,r.top-cr.top,r.right-cr.left,r.bottom-cr.top]);}}
      this._tagHud={t:this.t,boxes};}
    // Your cat is never lost under the party cards (scorer A at b814fdd2 zh 025: "moved blindly"): a pulsing ▲ under
    // the box points at it. Drawing only; positions are untouched so the fight plays the same.
    {const me=this.me?.();if(me?.alive)for(const [l,tp,r,bt] of this._tagHud.boxes)
      if(me.x>l-24&&me.x<r+24&&me.y-58<bt&&me.y>tp-40){const p=.6+.4*Math.abs(Math.sin(this.t*8));
        ctx.save();ctx.globalAlpha=p;ctx.font='bold 22px system-ui, sans-serif';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#5a3b16';
        ctx.strokeText('▲',me.x,bt+22);ctx.fillStyle='#ffd36b';ctx.fillText('▲',me.x,bt+22);ctx.restore();break;}}
    // Wind-up cue (scorer A at b814fdd2 en 008-009: the lunge had no warning): a pulsing ring and 「！」 while
    // a wild cat winds up, or just before a close swipe.
    {const me=this.me?.();
      this._warnBangs=[];
      for(const e of this.enemies||[]){if(!e.alive||e.frozen)continue;
        // The 「！」 the tutorial names, with the ring, held at least 0.6 s (scorer A at b239f6ae zh 025: ring only).
        const warn=this.warnCue(e,me);
        if(warn)e._warnUntil=Math.max(e._warnUntil||0,this.t+.6);
        if(!(warn||this.t<(e._warnUntil||0)))continue;const p=.55+.45*Math.abs(Math.sin(this.t*16));
        ctx.save();ctx.globalAlpha=.85*p;ctx.strokeStyle='#ff4d6d';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y-14,40+6*p,0,Math.PI*2);ctx.stroke();ctx.restore();
        // The 「！」 itself is drawn last, over the glow, the name card and the floaters (scorer A at 817b7664 zh 010:
        // "I couldn't see a ！ inside the glow"): see drawWarnBangs.
        (this._warnBangs||(this._warnBangs=[])).push(e);}}
    if(this._enemyTagQueue?.length){
      const mine=(this.team||[]).filter(t=>t.alive);
      // Never under the party cards or the Duo panel (scorer A/C at 4c118f80, en #36/#37/#44): the card is pushed
      // below any HUD box it would slide under. Battle world coords are the canvas's CSS pixels.
      for(const a of this._enemyTagQueue){let [x,y]=a;
        {const W0=ctx.canvas.clientWidth||this.W||390;x=Math.max(58,Math.min(W0-58,x));}   // fully on screen (en #040)
        const hits=(x,y)=>this._tagHud.boxes.find(([l,t,r,b])=>x+56>l&&x-56<r&&y-23<b&&y+29>t);
        // Beside the box first, so the card does not land on the wild cat itself; below it if there is no room.
        // Repeated: a card pushed below the Ultimate meter can land on the Duo panel under it (day5 duo-tag probe).
        for(let k=0,box;k<6&&(box=hits(x,y));k++){const [l,,r,b]=box,W=ctx.canvas.clientWidth||this.W||390;
          const side=(l+r)/2<W/2?r+58:l-58;
          if(side-56>=0&&side+56<=W&&!hits(side,y))x=side;else y=b+27;}
        a[0]=x;a[1]=y;if(a.enemy)a.enemy._tagAt=[x,y,this.t];
        const under=mine.some(t=>Math.abs(t.x-x)<60&&t.y-48<y+29&&t.y+10>y-23);
        ctx.save();if(under)ctx.globalAlpha*=.5;this.hpTag(ctx,...a);ctx.restore();}
      this._enemyTagQueue.length=0;}
    for(const v of this.skillStrokes)if(v.kind==='waterPierce'||v.kind==='shadowBindHit')window.CatBondSkillFX?.draw(ctx,v,this.t);
    window.CatBondTraitFX?.drawFront(ctx,this);
    this.vfx.draw(ctx,'contact');
    // Distinct ULT glints above combatants, below damage floaters and HUD.
    for(const v of this.skillStrokes){
      if(v.kind==='ultimate')window.CatBondUltVFX?.draw(ctx,v,W,H,this.t,'front');
    }
    this.drawDuoFieldLabel?.(ctx);
    // particles & floaters
    for (const q of this.particles) { ctx.save(); ctx.globalAlpha = Math.max(0, q.life); ctx.fillStyle = q.color; ctx.font = `${q.size}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(q.ch, q.x, q.y); ctx.restore(); }
    for(const fl of this.floaters){
      const age=1-Math.max(0,Math.min(1,fl.life/(fl.max||.62)));
      const kick=1+.21*Math.sin(Math.min(1,age*4)*Math.PI);
      ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,fl.life/.20));
      ctx.fillStyle=fl.color;
      ctx.font='900 '+Math.round((fl.size||15)*kick)+'px sans-serif';
      ctx.textAlign='center';ctx.lineWidth=3;
      ctx.strokeStyle='rgba(34,30,41,.55)';
      ctx.strokeText(fl.text,fl.x,fl.y);ctx.fillText(fl.text,fl.x,fl.y);
      ctx.restore();
    }

    this.drawMeRing(ctx);
    this.drawDuoNotice(ctx);
    this.drawWarnBangs(ctx);
    // Your own cat out of reach (day5 item 4): a dashed outline and an arrow toward the nearest wild cat.
    if(this._meFarOutline){const me=this.me?.(),n=me&&this.nearestEnemy?.(me.x,me.y);
      if(me?.alive&&n){ctx.save();ctx.setLineDash([7,5]);ctx.lineWidth=3;ctx.strokeStyle='#ffd36b';ctx.globalAlpha=.6+.4*Math.abs(Math.sin(this.t*6));
        ctx.beginPath();ctx.arc(me.x,me.y-16,38,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
        const a=Math.atan2(n.y-me.y,n.x-me.x),ax=me.x+Math.cos(a)*54,ay=me.y-16+Math.sin(a)*54;
        ctx.translate(ax,ay);ctx.rotate(a);ctx.fillStyle='#ffd36b';ctx.strokeStyle='#5a3b16';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(10,0);ctx.lineTo(-6,-8);ctx.lineTo(-6,8);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();}}
    // Capture-ready finisher banner (one-time pop when a wild cat enters subdue range). Never once the befriend card
    // or the 收服成功 sequence is up (scorer A at b081f432 zh 018/035: it sat on 「收服成功」).
    if(this._captureBanner>0&&(this.captureSeq||this.befriendPick||this.befriendResult))this._captureBanner=0;
    if(this._captureBanner>0){
      const k=Math.min(1,this._captureBanner/1.2),pop=1+0.2*Math.sin((1-k)*Math.PI);
      const en=window.MorrowwishI18n?.get?.()!=='zh';
      ctx.save(); ctx.globalAlpha=Math.min(1,k*1.3); ctx.textAlign='center';
      ctx.font='900 '+((this.game.isTouch?26:36)*pop)+'px system-ui, sans-serif';
      ctx.fillStyle='#ffd36b'; ctx.shadowColor='#ff9b3c'; ctx.shadowBlur=18;
      // Says how (stranger at 0546cf38: 「收服它！」 gave no instruction; attacking is what finishes it).
      // Fits inside the screen (stranger at fe2be84e: it ran off both edges at 390 px).
      // Its own lane with a backing, so damage numbers and the combo badge never mix into it (stranger at cf7fcaeb5).
      // Never across a wild cat's card (scorer A at 72dbbc75: en #42 covered "Cheddar"): drop below the cards if needed.
      // Nor across your own cat or a wild cat's body (first-play audit at 4827075b8 zh390 027; day5c 320 shot: it sat on
      // 汤圆): the first lane from the top that clears every card and every cat.
      const bs=(this.game.isTouch?26:36)*1.2;
      const blocks=[...this.liveEnemies().map(e=>[e.y-108,e.y+24]),...(this.team||[]).filter(t=>t.alive).map(t=>[t.y-78,t.y+16])];
      const clear=y=>blocks.every(([t,b])=>y+bs*.4<t||y-bs*.8>b);
      let cy=this.topMargin+70;
      for(let y=cy,end=this.H-this.bottomMargin-40-bs;y<=end;y+=8)if(clear(y)){cy=y;break;}
      this._captureBannerY=cy;
      this.textPill(ctx,en?'Keep attacking to tame it!':'继续攻击，收服它！',W/2,cy,(this.game.isTouch?26:36)*pop,Math.max(120,W-32));
      ctx.fillText(en?'Keep attacking to tame it!':'继续攻击，收服它！',W/2,cy,Math.max(120,W-32));
      ctx.restore();
    }
    // CAPTURE sequence overlay (你不是打死它，是收服它): the subdued wild cat is no
    // longer in liveEnemies(), so draw it here — sitting calmly — while a warm glow
    // pulls it home. A soft vignette + bilingual "收服成功" banner seals the moment.
    if(this.captureSeq){
      const s=this.captureSeq,k=1-s.t/s.max,en=window.MorrowwishI18n?.get?.()!=='zh';
      ctx.save();
      // warm vignette
      ctx.fillStyle='rgba(40,30,16,'+(0.18*Math.sin(Math.PI*k))+')';ctx.fillRect(0,0,W,H);
      // the captured cat, sitting, with a gentle breathing bob
      if(s.sp){
        const bob=Math.sin(this.t*3)*2;
        ctx.save();ctx.globalAlpha=Math.max(0,1-k*0.15);
        (window.CatMotion?.draw||CatArt.drawCat)(ctx,s.x,s.y+bob,{
          species:s.sp,scale:this.catScale(),face:-1,t:this.t,
          stride:0,motion:0,pose:'idle',mood:'happy'});
        ctx.restore();
      }
      // converging halo of light around it
      ctx.globalCompositeOperation='lighter';
      const rr=70*(1-k)+20,puls=0.5+0.4*Math.abs(Math.sin(this.t*6));
      const g=ctx.createRadialGradient(s.x,s.y,0,s.x,s.y,rr);
      g.addColorStop(0,'rgba(255,211,107,'+(0.35*puls)+')');g.addColorStop(1,'rgba(255,211,107,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(s.x,s.y,rr,0,Math.PI*2);ctx.fill();
      ctx.globalCompositeOperation='source-over';
      // banner
      const pop=1+0.18*Math.sin(k*Math.PI);
      ctx.globalAlpha=Math.min(1,k*2);ctx.textAlign='center';
      ctx.font='900 '+((this.game.isTouch?24:34)*pop)+'px system-ui, sans-serif';
      ctx.fillStyle='#ffd36b';ctx.shadowColor='#ff9b3c';ctx.shadowBlur=18;
      ctx.fillText(en?'🏠 TAMED!':'🏠 收服成功！',W/2,this.topMargin+70);
      ctx.restore();
    }
    // Readiness is shown on the ultimate control and its accessible label, not the arena.
    // Ultimate RESULT banner — scaled to what the ult actually did (total dmg + KOs).
    if(this._ultResultBanner>0&&!this.ultCinematic&&!this.duoCinematic){
      const span=this._ultResultText.includes('×')||this._ultResultText.includes('KO')?2.0:1.4;
      const k=Math.min(1,this._ultResultBanner/span),pop=1+0.18*Math.sin((1-k)*Math.PI);
      ctx.save(); ctx.globalAlpha=Math.min(1,k*1.5); ctx.textAlign='center';
      ctx.font='900 '+((this.game.isTouch?24:34)*pop)+'px system-ui, sans-serif';
      ctx.fillStyle=this._ultResultColor; ctx.shadowColor=this._ultResultColor; ctx.shadowBlur=20;
      // Next lane down when the capture line is up (stranger at cf7fcaeb5: 「继续攻击」 and 「喵爪旋风」 stacked).
      const ultY=this._captureBanner>0?(this._captureBannerY??this.topMargin+70)+((this.game.isTouch?26:36)*1.2)+12:this.topMargin+104;
      this.textPill(ctx,this._ultResultText,W/2,ultY,(this.game.isTouch?24:34)*pop,W-24);
      ctx.fillText(this._ultResultText,W/2,ultY,W-24);
      ctx.restore();
    }
    // Guard guidance is rendered on Q/E controls, not over the arena.
    // Compact combo badge instead of huge layered text across the cats.
    // The badge steps aside while a centre banner is up, so the two never stack.
    if(this.combo>=2&&!(this._captureBanner>0)&&!(this._ultResultBanner>0&&!this.ultCinematic&&!this.duoCinematic)){
      ctx.save();
      // Never under an enemy's name/HP card (stranger at fe2be84e: the label covered the combo):
      // try the right, then the left, then lower down until the badge sits clear.
      const hits=(bx,by)=>(this.enemies||[]).some(e=>e&&e.alive&&Math.abs(e.x-bx)<92&&by>e.y-118&&by<e.y+50);
      let x=W-56,y=Math.max(this.topMargin+60,115);
      if(hits(x,y)){const spots=[[56,y],[W-56,y+80],[56,y+80]];const ok=spots.find(([sx,sy])=>!hits(sx,sy));if(ok)[x,y]=ok;}
      ctx.globalAlpha=.67+.25*Math.max(0,this.comboT)/1.3;
      ctx.fillStyle='rgba(45,58,64,.54)';
      ctx.beginPath();ctx.roundRect(x-32,y-17,65,29,12);ctx.fill();
      ctx.textAlign='center';ctx.font='800 15px system-ui';ctx.fillStyle='#ffe0a3';
      ctx.fillText('×'+this.combo,x,y+3);
      ctx.strokeStyle='#ffe0a3';ctx.lineWidth=2;
      ctx.beginPath();ctx.arc(x,y,21,-Math.PI/2,-Math.PI/2+2*Math.PI*Math.max(0,this.comboT)/1.3);ctx.stroke();
      ctx.restore();
    }

    // ---- virtual joystick (touch) ----
    const joy = this.game.joystick;
    if (joy && joy.active) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(joy.ox, joy.oy, 46, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,211,107,0.55)';
      ctx.beginPath(); ctx.arc(joy.ox + joy.dx * 46, joy.oy + joy.dy * 46, 22, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (this.game.isTouch && this.combo < 2) {
      // hint on touch devices
      ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = '#fff'; ctx.font = '12px system-ui'; ctx.textAlign = 'center';
      // First-fight tutorial and the virtual joystick already explain touch controls.
      ctx.restore();
    }

    // The final cut-in is composited in screen coordinates, even when the
    // underlying combat scene has a small directional hit shake.
    ctx.save();
    ctx.translate(-_shx,-_shy);
    this.drawCatCutin(ctx,W,H);
    ctx.restore();
    ctx.restore();
  }

  // Persistent, distinct markers drawn over a controlled enemy's body so a
  // crowd-control state reads at a glance for its whole (now-longer) duration.

  // Aggregate pack 斗志 (morale/HP) bar at the top — makes the win condition
  // legible: the player always sees how close the whole pack is to being tamed.
  // Live AIM PREVIEW for the active cat: a trajectory line for directional skills
  // and a landing impact-zone circle for lob/placed AOE, so the player can see
  // where a skill will go/land BEFORE committing. Only on manual control.

  // Hero portraits reuse actual breed artwork; no floating stickers or generic globes.
  cinematicPortrait(uid) {
    if(!uid)return null;
    if(this._cinematicPortraits.has(uid))return this._cinematicPortraits.get(uid);
    const fighter=this.team.find(f=>f.cat.uid===uid)||this._benchFighters.get(uid);
    const cat=fighter?.cat||this.reserve.find(c=>c.uid===uid);
    const species=cat&&GameData.speciesById(cat.species);
    if(!species||!window.CatArt?.renderCatThumb)return null;
    const canvas=document.createElement('canvas');
    canvas.width=200;canvas.height=180;
    CatArt.renderCatThumb(canvas,species,cat);
    this._cinematicPortraits.set(uid,canvas);
    return canvas;
  }

  // Full-screen ultimate cinematic: letterbox + radial zoom lines + element-themed
  // energy ring that charges to the impact beat, a white flash at detonation, then
  // the skill name. Three acts over ~3s: wind-up → impact → afterglow.


  // A soft backing behind a centre banner line: the arena's damage numbers stay readable around it, not through it.
  textPill(ctx,str,x,y,size,maxW){
    ctx.save();ctx.shadowBlur=0;ctx.globalAlpha*=.8;
    const w=Math.min(maxW||Infinity,ctx.measureText(str).width)+24,h=size*1.3;
    ctx.fillStyle='rgba(45,58,64,.58)';ctx.beginPath();ctx.roundRect(x-w/2,y-size*.95,w,h,h/2);ctx.fill();
    ctx.restore();
  }
  // Dodge cue (director 16:31Z, day5 item 2): a big, high-contrast 「！」 on a red disc above the name card and clear of
  // the glow, held at least 0.6 s before the lunge. Drawn over everything in the arena.
  // Your own cat keeps a ring drawn over every effect (director day5b item 7; zh 032: "couldn't find my own cat").
  drawMeRing(ctx){
    const me=this.me?.();if(!me?.alive||this.done||this.ultCinematic||this.duoCinematic?.t>0)return;
    ctx.save();ctx.globalAlpha=1;ctx.lineWidth=5;ctx.strokeStyle='rgba(255,255,255,.95)';
    ctx.beginPath();ctx.ellipse(me.x,me.y+4,34,12,0,0,Math.PI*2);ctx.stroke();
    ctx.lineWidth=2.5;ctx.strokeStyle='#ff9f3d';ctx.beginPath();ctx.ellipse(me.x,me.y+4,34,12,0,0,Math.PI*2);ctx.stroke();
    // A small pointer above the head, the same orange.
    const ty=me.y-74;ctx.fillStyle='#ff9f3d';ctx.strokeStyle='#fff';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(me.x-8,ty-9);ctx.lineTo(me.x+8,ty-9);ctx.lineTo(me.x,ty);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.restore();
  }
  // The Duo cut-in slows everything; say so (director day5b item 6; zh 024: "briefly thought it had frozen").
  drawDuoNotice(ctx){
    const v=this.duoCinematic;if(!(v?.t>0))return;
    const en=window.MorrowwishI18n?.get?.()!=='zh',W=ctx.canvas.clientWidth||this.W||390;
    const txt=en?'💞 Duo attack… time slows down':'💞 双猫合击中…战斗放慢';
    ctx.save();ctx.globalAlpha=1;ctx.font='800 15px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    const w=Math.min(W-24,ctx.measureText(txt).width+28),y=(this.topMargin||0)+40;
    ctx.fillStyle='rgba(255,250,240,.95)';ctx.strokeStyle='#e3a8c8';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect?ctx.roundRect(W/2-w/2,y-15,w,30,15):ctx.rect(W/2-w/2,y-15,w,30);ctx.fill();ctx.stroke();
    ctx.fillStyle='#6a3a5a';ctx.fillText(txt,W/2,y,w-16);ctx.restore();
    this._duoNoticeAt=this.t;
  }
  drawWarnBangs(ctx){
    const list=this._warnBangs;if(!list?.length)return;
    for(const e of list){
      const pulse=1+.12*Math.abs(Math.sin(this.t*10)),r=21*pulse;
      let cx=e.x,cy=Math.max((this.topMargin||0)*.5+r+4,e.y-128);
      // Director day14 #4 (C S035: at 320 the 「！」 sat under the 必杀 card corner): the DOM HUD is drawn over the canvas, so
      // the 「！」 moves below any HUD box it would touch, and stays fully on screen.
      {const W0=ctx.canvas.clientWidth||this.W||390;cx=Math.max(r+4,Math.min(W0-r-4,cx));
        const H0=ctx.canvas.clientHeight||this.H||844,boxes=this._tagHud?.boxes||[];for(let k=0,b;k<6&&(b=boxes.find(([l,t,rr2,bb])=>cx+r+3>l&&cx-r-3<rr2&&cy+r+3>t&&cy-r-3<bb));k++)cy=b[3]+r+5;
        cy=Math.min(H0-r-4,cy);}
      this._bangLast={x:cx,y:cy,r,t:this.t};   // probe hook: where the last 「！」 was drawn (canvas CSS px)
      ctx.save();ctx.globalAlpha=1;ctx.shadowColor='rgba(60,10,20,.45)';ctx.shadowBlur=6;
      ctx.fillStyle='#e8173f';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
      ctx.lineWidth=3;ctx.strokeStyle='#fff';ctx.stroke();
      ctx.font='900 '+Math.round(30*pulse)+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.lineWidth=4;ctx.strokeStyle='#5a0a1c';ctx.strokeText('！',cx+1,cy+1);ctx.fillStyle='#fff';ctx.fillText('！',cx+1,cy+1);
      ctx.restore();
    }
    list.length=0;
  }
  hpTag(ctx, x, y, frac, color, label, poise=null) {
    // Enemy health cards show a WIDER, THICKER poise meter than HP.
    // Display-only: restored warm gold poise; red while staggered/broken.
    // VIP: the spirit (HP) bar is the one that befriends, so it is the big bar; poise is a thin secondary line
    // (scorer A at 72dbbc75: two bars, which one empties to befriend?).
    const w=96,h=8,poiseW=72,poiseH=3,cardW=poise?w+10:w+14;
    ctx.save();
    ctx.fillStyle='rgba(255,250,239,.94)';
    ctx.strokeStyle='rgba(114,124,101,.28)';
    ctx.lineWidth=1;
    rr(ctx,x-cardW/2,y-23,cardW,poise?52:36,12);ctx.fill();ctx.stroke();
    ctx.textAlign='center';ctx.font='700 11px system-ui, sans-serif';
    ctx.fillStyle='#4d5b49';ctx.fillText(label,x,y-9);
    ctx.fillStyle='rgba(112,132,110,.16)';
    rr(ctx,x-w/2,y-3,w,h,3);ctx.fill();
    const health=Math.max(0,Math.min(1,frac));
    if(health>0){
      ctx.fillStyle=health>.3?'#8fbb9d':'#e7a38d';
      rr(ctx,x-w/2,y-3,w*health,h,3);ctx.fill();
    }
    if(poise && poise.max>0){
      const broken=(poise.stagger||0)>0;
      const shattered=(poise.current||0)<=0;
      const amount=shattered?0:Math.max(0,Math.min(1,poise.current/poise.max));
      const yy=y+8;
      ctx.fillStyle=(broken||shattered)?'rgba(210,95,90,.19)':'rgba(205,161,65,.24)';
      rr(ctx,x-poiseW/2,yy,poiseW,poiseH,5);ctx.fill();
      if(amount>0){
        ctx.fillStyle='#e3b84f';
        rr(ctx,x-poiseW/2,yy,poiseW*amount,poiseH,5);ctx.fill();
        ctx.fillStyle='rgba(255,248,202,.75)';
        rr(ctx,x-poiseW/2+2,yy+1,Math.max(0,poiseW*amount-4),1.5,1);ctx.fill();
      }
      if(broken||shattered){
        ctx.strokeStyle='#df847d';ctx.lineWidth=1.6;
        rr(ctx,x-poiseW/2,yy,poiseW,poiseH,5);ctx.stroke();
      }
      ctx.textAlign='center';ctx.font=(broken||shattered)?'800 10px system-ui, sans-serif':'700 9px system-ui, sans-serif';
      ctx.fillStyle=(broken||shattered)?'#ae534b':'rgba(144,100,30,.75)';
      ctx.fillText(broken?('虚弱 '+poise.stagger.toFixed(1)+'s'):
        (shattered?'破防':(poise.recovering?'恢复中':'韧性')),x,y+25);
    }
    ctx.restore();
  }
}

function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function lerp(a, b, t) { return a + (b - a) * t; }
function _hex(h) { h = (h || '#000').replace('#', ''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, f) { const x = _hex(a), y = _hex(b); return `rgb(${(x[0] + (y[0] - x[0]) * f) | 0},${(x[1] + (y[1] - x[1]) * f) | 0},${(x[2] + (y[2] - x[2]) * f) | 0})`; }
function withAlpha(h, a) { const c = _hex(h); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; }
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function star(ctx, cx, cy, R, r, n) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2; const rad = i % 2 ? r : R; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); }
  ctx.closePath(); ctx.fill();
}

// Compute one preview level at spawn and keep it on that encounter.
CaptureBattle.previewWildLevel=function(species,region,team){
  const rIdx=['N','R','SR','SSR'].indexOf(species?.rarity);
  const fields={rarIdx:Math.max(0,rIdx),encounterRegion:region||'yard'};
  if(Number.isFinite(species?.encounterRoll))fields.rng=()=>Math.max(0,Math.min(.999999,species.encounterRoll));
  const candidates=Array.isArray(team)&&team.length?team:
    (window.State?.S?.cats||[]).slice(0,5);
  return CaptureBattle.prototype.computeWildLevel.call(fields,candidates);
};
window.Battle = { CaptureBattle };
