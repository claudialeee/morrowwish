# VIP Starbell - human pace read-back, v2 (SPEC-human-pace.md v1 section A + v2 C1-C5)

Owner: VIP Starbell worker (vip8-g1-starbell). Worktree `<loop>/wt-pace-starbell`, branch `fix/pace-starbell` off origin/main d818661bd.
Scope: `src/vip-starbell/**` only. Public Starbell, art and `scripts/starbell-production-pin.json` stay untouched.
Paths are relative to `src/vip-starbell/game/`. The inventory comes from a full read of js/*.js, js/resonance/*.mjs, js/rpg, js/duel, _shared and css. The v1 copy is ACCEPTANCE-v1.md.
History: v1 read-back 23:27Z; build amendments 23:40Z; this v2 rewrite 23:55Z (adds C1-C5); section 9 (the C2 attack table) is filled in from the battle sweep.

Reading time RT, as A3 defines it:
- zh: RT = max(2.5 s, 1 s + chars/6 s)
- en: RT = max(2.5 s, 1 s + words/3 s)

One shared helper, `js/vip-pace.js` (`window.SBPace`, loaded before every game script), implements:
- `rt()`
- the 0.5 s tap guard: `mark` / `ready`
- the 0.6 s after-dialogue gap: `closed` / `wait` / `after`
- the one transient text slot: `claim` / `busy` / `holder` / `release`
- the story-open test for the battle hold: `storyOpen`

## 1. Story and character dialogue (A1 A2 A4 A5 C4)
| # | path | where | before | after |
|---|---|---|---|---|
| D1 | World story dialogue box `.res-dialogue` | js/resonance/dialogue-ui.mjs | Tap anywhere on the box, Enter/Space or 继续. No guard. Auto (opt-in, off) ran 850-5500 ms. | Same tap-anywhere advance (C4). A tap, key or button in the first 0.5 s of a line is ignored. Closing calls `closed()`. Opt-in Auto stays off by default; when on, it waits at least RT per line. |
| D2 | Merged H-04/H-05 pages | dialogue-ui.mjs | Tap per page. | Same guard per page. |
| D3 | Dialogue choices | dialogue-ui.mjs | Click a choice; no guard. | 0.5 s guard. A tap elsewhere does not pick (C1, C4). |
| D4 | Cinematic subtitle lines, seal frame, region montage kicker | js/resonance-cinematic.mjs, js/cinematic-presentation.js | Auto-advance on a timer (2600-11000 ms by EN length; 4200 ms; 1800 ms per card; 5400/3200 ms). | Scenes are manual. Any frame with words never advances on a timer. A tap anywhere on the stage, Space/Enter or the button advances, after the 0.5 s guard. Stop calls `closed()`. |
| D5 | Cinematic requireReply / requireLamp frames | cinematic-presentation.js | Manual Continue only. | 0.5 s guard. Kept as a decision: the player answers the bell or lamp, and a stage tap does not answer for them. |
| D6 | Chapter cinematic `acknowledge()` cards | js/resonance/chapter-cinematics.mjs | Click; no guard. | Tap anywhere on the card (C4), with the 0.5 s guard and `closed()`. |
| D7 | Ending film captions and final title card | js/resonance/narrative-host.mjs | Auto 3400 ms per shot. | Each caption waits; tap anywhere (C4) or 继续/Continue, with the 0.5 s guard. Skip stays. |
| D8 | Title/prologue cards | js/resonance/title-entry.mjs | Auto-turn 2200/2200/0/2500 ms with a fuse bar. On the bell tap, "Ding! (One ring is enough)" showed 700 ms, then "Someone far off rang back" 400 ms, then the card turned by timer. | No auto-turn and no fuse bar. Tap anywhere (C4) with the 0.5 s guard. The bell card waits for the bell. The 700 ms line is gone; "Someone far off rang back" stays until the player taps on (0.5 s guard), then the last card shows (supervisor r1 #1). |
| D9 | Story-cloud page sequences | js/story-cloud.js | Next button only; `done()` 220 ms after close; callers chained 180-250 ms. | Tap anywhere on the page (C4) with the 0.5 s guard. `done()` and the chained callers run after `SBPace.after` (at least 0.6 s). |
| D10 | Story-cloud Q&A, boss gate, combat choice | story-cloud.js | Buttons; `done()` at once. | 0.5 s guard and the 0.6 s gap. Choice steps answer only on their buttons (C1); non-choice steps advance on a tap anywhere. |
| D11 | Sixth-bell chapter card | narrative-host.mjs | Listen button. | Tap anywhere (C4) with the 0.5 s guard and `closed()`. |
| D12 | Library-reveal and sky-lookout captions | library-reveal.mjs, sky-lookout.mjs | Follow the dialogue (tap). | Follow D1. |
| D13 | Story auto-show (650 ms), auto-talk (700 ms), first-fight warn (450 ms), late talk (700 ms) | world-runtime.mjs, npc-world.mjs | Fixed delays. | `Math.max(delay, SBPace.wait())`: never inside the 0.6 s after a dialogue. |
| D14 | Skye card reply | js/rpg/win-card.mjs | The pick closed the card, and her 20-30 character reply went to a 1600 ms toast. | Her reply is its own beat in the card (portrait plus line). It waits for a tap anywhere or 继续, with the 0.5 s guard. |
| D15 | Land/chapter-end card beats, ending card | win-card.mjs | One beat per Continue; no guard. | Tap anywhere (C4) with the 0.5 s guard per beat. |
| D16 | Creek-rescue choice card and its outcome | js/story-cloud.js | The outcome line (about 28 zh chars) went to a toast as the card closed. The zh choice labels showed in English (an older bug: a parameter hid the language flag). | The outcome is a beat in the same card and waits for a tap anywhere or 继续 after the guard. The zh labels show in zh. The two choices stay buttons (C1-e). |

## 2. Self-hiding text (A3 A6)
| # | path | where | before | after |
|---|---|---|---|---|
| T1 | `Game.toast()` (about 150 callers) | js/game.js | Field 1600/2100 ms, battle 850/1250 ms. Each new toast cut the shown one; field toasts stacked. | One slot plus a queue of at most 3. Each toast stays RT and is never cut. A newer toast waits its turn. A queued line older than 12 s (field) or 6 s (battle) is dropped, not shown late. Nothing shows inside the 0.6 s after a dialogue. Toasts wait while any battle line, banner, lunge or reward holds the slot. A toast on screen when the live lunge warning rises steps aside and returns whole afterwards. |
| T2 | Battle centre line `#sb-pounce-line` | regional-combat.mjs | Fixed 1600-2600 ms; cut when the lunge banner rose. | At least RT. It shares the slot; a newer line or a raised warning never cuts it (T16). |
| T3 | Canvas word callouts `vfx.text` | js/vfx.js | 0.52 s, cut to 22 chars, up to 5 at once. | A callout with words lasts RT, holds still after drifting up, shows one at a time and is cut at 40 chars. Numbers (+12, -30, x2) keep 0.52 s (N3). |
| T4 | Canvas banners: FINISH IT, TAMED/CLUTCH, ULTIMATE READY, ult result, stall | js/battle.js | 1.2-2.0 s; overlapping. | One queue and one slot; each at least RT. ULTIMATE READY repeats no sooner than 6 s. The TAMED hold lasts the RT of TAMED plus CLUTCH. |
| T5 | "Too far" label, floor cues | battle.js | 1200 ms / 0.52 s. | At least RT (cues through T3). |
| T6 | Bell-tone notices | bell-tones.mjs | Battle toast 1250 ms. | Through T1. |
| T7 | Reward popup | world-runtime.mjs | 4200 ms. | max(4200 ms, RT). It holds the slot, so no toast shows over it. |
| T8 | Party/trust/garden notices (up to 4 at once) | narrative-host.mjs | Each cut the last. | Through T1. More than 2 lines from one event are joined into one toast. |
| T9 | Post-battle XP and Duo-bond toasts | game.js, duo-bond.js | 2100 ms, together with the result panel. | Through T1: the panel plus 1 toast at most. |
| T10 | Daily sign-in toast | ui.js | 2100 ms. | Through T1. |
| T11 | Coach "finish" line | battle.js | 2.6 s. | At least RT. |
| T12 | Cat emote bubbles | world.js | 2.2 s, emoji only. | No change (N3). |
| T13 | Ring Back chord banner and cue | js/duel/ring-back.mjs | 900 / 1400 ms. | max(900 / 1400 ms, RT). Grade words keep 650 ms (N5). |
| T14 | Battle toast layout | css/vip-polish.css | One line with an ellipsis at desktop. | Two lines at every width, so the whole line can be read in its RT. |
| T15 | Boss poise label | js/game.js (updateBattleUI) | "Staggered 2.9s" ticked every frame; states (POISE gloss, Recovering, Guard Broken, Staggered) switched after 0.5-1.6 s with no input (scorer B 397ad9dd5). | No ticking seconds. The POISE teaching gloss stays its RT; any real state change (stagger, guard break, stagger over, recovering) shows at once, so the label never states a false state. |
| T16 | Centre line vs a newer line or a raised warning | js/resonance/regional-combat.mjs (pLine, lungeCall) | A newer line replaced the shown one at once; a raised lunge warning hid it (0.73-2.77 s seen, needs 3.0-4.0 s). | A newer line waits the shown line's time left; a warning no longer hides it (two blocks at most). |
| T17 | Lunge warning words vs the landing | js/resonance/regional-combat.mjs (bellLunge) | Warning up 2.0-2.28 s before the lunge lands (needs 2.5-2.83 s). | PA ruling: every wind-up that raises a warning (the first glow and the second dash of a double) lasts at least the warning's RT + 0.1 s, so the words are read before it lands. Fight-1 lunges still start 4.0 s apart (the period counts the glow actually used). The perfect window stays the last 0.7 s before landing, so a dodge at the first word is early; the closing ring says when. In wild fight 2 the longer glow lets Skill 1 come back before the next glow ends, so an interrupt is possible on more lunges. |
| T18 | Toast on a fresh load | js/game.js (_paceToastPump) | Added before the first paint, at opacity 0 for ~0.6 s; seen 2.13 s / 2.58 s (needs 2.5 / 2.67 s). | The RT is counted from the first painted frame (two animation frames). |
| T19 | Every warning whose text lives as long as an attack or cast (class fix, scorer B r2) | regional-combat.mjs, finale-combat.mjs, forge-combat-runtime.mjs | Text gone when the cast ended: finale 2.3-2.4 s (needs 3.33 s), 1.89 s (needs 2.5 s), one 0.80 s. | Each cast that shows such a text lasts at least the text's RT + 0.1 s (never shortened; the 1 s telegraph stays): (1) fight-1 / wild lunge banner #sb-lunge-call, both dashes (T17); (2) regional boss cast panel 危险预警 / Incoming attack, 裂铃 / Cracked bell, 双铃回响 / Twin chime (no ticking seconds); (3) finale B-01 「铃光将爆发，离开红圈！」 / Bell pulse incoming; B-03 「离开红圈！」 / Dodge the red circle!; B-02 牵引预警 / Tether warning, 铃声来袭 / Incoming pulse, 中央回响 / Central echo; (4) forge wind-ups: the ⚠ toast and the objective line (Hammerfall, Slag fan, Steam vents); the open-core line has no ticking seconds. Outside the class (text lifetime is its own RT, not the cast): battle danger toasts and vfx word callouts (T3); the canvas stagger tag over a wild cat (a status, not a warning). |
| T20 | Every timed text slot, one keeper (scorer B r3, PA structural ruling) | js/vip-pace.js (SBPace.keep), js/game.js, regional-combat.mjs, finale-combat.mjs, forge-combat-runtime.mjs | Main path zh 390: the companion toast was added while the duel-offer panel hid the stage, so its clock ran unseen: 2.15 s on screen (needs 2.5 s). Harbor zh 390: Dodged! once 2.30 s, cut by the next lunge / second dash. | One keeper times every self-hiding text by its real on-screen time (connected, shown, opacity >= .5); unread hidden text waits; text read in part that a scene change, duel start or battle end takes away is carried over in a top layer (#sb-carry) for the time it still owes; every line is logged (SBPace.textLog). Slots on it: (1) toasts incl. the companion toast, (2) centre line, (3) lunge banner warning (a live prompt, may end on the Dodge tap) and Dodged!, (4) finale HUD warnings, (5) regional cast panel, (6) forge objective. Changes that wait: a due lunge waits for a toast or Dodged! still owed (no new toast meanwhile); the second dash of a double waits in a gap phase; the banner close waits on the keeper. Removal paths covered by carry-over: battle start/map entry, duel start (sb-duel-live), battle end, toast yield. Slot scan r1 found two more, now fixed: the boss cast-panel label (165 ms before a cast replaced it) is replaced only once read, and the cast clock waits while its warning waits; a new toast waits while a carried line is up (win card + carried line + toast made 3 blocks). Checker B r4 (390 zh): the poise label showed 100 ms between two staggers. Class: a HUD label that mirrors live game state flips as fast as the state does. Fix: SBPace.label sets a state label only once the label on screen has been read (a hidden label changes freely); it drives the poise label, the cast panel and the forge objective (the poise bar itself still moves at once; this supersedes the earlier 'a real state change shows at once' rule). The scan now also samples on every DOM change (frame-exact). PA ruling 07:5xZ: the poise label's state words (韧性/虚弱/破防/恢复中, POISE/Staggered/Guard Broken/Recovering) are STATE SLOTS: they follow live state and end with it (not timed text). The teaching gloss (打空它会虚弱 / empty it to stagger) is a hint: it ends only on its action, the first stagger or guard break, and does not show again that fight, so it cannot flash between two staggers (checker B: 390 zh 100 ms, 1280 zh 362 ms, 390 en 56 ms, New Adventure 118.1 s 294 ms). Frame-exact scan r4 also found: the regional panel showed 4 frames at the start of fight 1 (now hidden from its first frame), and a battle line carried 240 ms late at battle end (now carried before the battle UI goes, carryNow). Check: pace-keeper.test.mjs (10, T20i T20j), browser scan tests/pace-slot-scan.mjs at 390 zh and 1280 en. r5 (six-view gate on a2a6dde46): every end-of-battle path calls SBPace.carryNow first and a post-fight toast waits for the carry (pace-keeper T20k); the map behind Fight it is built after the paint that clears the opening card (T20l); the poise rule lives in tests/pace-gloss-rule.mjs (state word = last part without the gloss; gloss never again in the same fight; pace-gloss-rule.test.mjs). PA ruling (pace-starbell-5): a cast panel cut by the fight's end is state-ended, not short, only when SBPace.fightEnd (stamped in endBattle while battle.done) came after the panel was set and at or before it left the screen, within 1 s; the scan logs each one; a panel cut with no fight end still fails (pace-keeper T20n). |

## 3. Hints and decision text (A3 second sentence, C1)
| # | path | where | before | after |
|---|---|---|---|---|
| H1 | First-fight coach steps | battle.js | Moved on after the action, or after a 12 s / 3.5 s anti-stall timer. | Stay until the action; the timer is removed. Enemies are held during the step, as before. |
| H2 | Pre-fight tutorial pages | game.js | Paged by the player; the fight is paused. | 0.5 s guard per page and on Skip. |
| H3 | Echo tip, repair-ring cue, "Tap to rescue", "👆 Tap it", skill lessons `#sb-new-skill`, pick price tags | regional-combat.mjs, world-runtime.mjs, canon22-spatial.mjs, title-entry.mjs, wild-loop.mjs, loop-core.mjs | State/action-bound. | No change (already C1-correct). |
| H4 | Persistent `#battle-hint` (controls, auto, ultimate ready) | battle.js, game.js | State-driven. | Kept; it counts as one of the two battle text blocks. |
| H5 | First-quest card, collection goal, region notice | game.js, world-runtime.mjs | Until the player acts. | No change. |
| C1-a | W3 RISK plan "这一场会输的…先闪避再反击" | js/rpg/wild-loop.mjs | Battle toast 850 ms while the fight ran. | A card shown before the fight; the fight holds until RT has passed or the player taps Continue after the guard. |
| C1-b | Finish pick "选一个：必杀，或手动打完" + price float | js/rpg/loop-core.mjs | 850 ms toast after 6 s idle, plus a float flickering every 0.9 s. | One steady label that stays until the pick is made. |
| C1-c | Enemy intent "⚠ charging / heavy smash / changes tactics", lunge "Dodge now" | battle.js, regional-combat.mjs | 850 ms toast; the banner was cut when the dash resolved. | The intent toast stays at least RT. The live lunge prompt stays until the dash resolves, then "✓ Dodged!" stays RT. An intent longer than its text is carried by its on-canvas tell until it resolves (section 9). |
| C1-d | Skill names on the move buttons, cooldown badges, the Duo button | battle.js, ui | Persistent HUD. | No change. |
| C1-e | Choice cards: dialogue choices, Skye's picks, lure card, Gran's bench, Q&A answers, Bell Talent pick | dialogue-ui.mjs, win-card.mjs, loop-core.mjs, story-cloud.js | Stay until picked; no guard. | 0.5 s guard. A tap off the buttons never picks. |

## 4. Results and panels (A2 A5)
| # | path | where | before | after |
|---|---|---|---|---|
| R1 | All `UI.panel` cards: catch / mastery / recovery result, welcome back, daily, loss help | js/ui.js | A backdrop tap closed at once. | Every click, pointerup, touchend, Enter, Space and Escape in the card's first 0.5 s is swallowed in the capture phase. The panel opens right after the TAMED hold, which already lasts RT (T4); other code reads the panel synchronously, so it is not delayed. |
| R2 | Win card `#sb-rpg-card` | win-card.mjs | Continue was focused at once; the goal line re-synced every 300 ms. | It opens at least 600 ms after `finish` or a dialogue (its box stays hidden until then). It has the 0.5 s capture guard and C4 tap anywhere, but not while a Bell Talent pick is required. The goal line syncs for about 0.9 s, then holds still. |
| R3 | Lunge warning `#sb-lunge-call` | regional-combat.mjs | Live prompt. | On screen at least its RT before the lunge lands (T17, PA ruling); it closes when the lunge resolves. "✓ Dodged!" stays RT. |
| R4 | Ring Back coda line and end card | ring-back.mjs | Coda about 1.9 s, then the end card. | The coda waits for a tap anywhere or 继续 (guarded); the end card has a 0.5 s guard. |

## 5. A4: hold while story shows
- **Yard and map:** they already freeze while story dialogue is up (game.js `worldDialogueOpen`, world-runtime `dialoguePaused`).
- **Battle:** the update and the lunge clock now return early while `SBPace.storyOpen()` is true (checked every 150 ms) or while a text hold such as the RISK card is up.
- **Not held:** real-day clocks (the daily countdown) keep real time.

## 6. A6: at most 2 text blocks
- Outside battle: one panel or dialogue, plus one toast-slot item (a toast or the reward popup).
- In battle: the persistent hint, plus one slot item (a toast, pLine, banner, word callout or the lunge prompt).
- Numbers and emoji are not text blocks (N3).

## 7. A7, C3, C4, C5
- **A7:** every RT uses the current language. Guards cover touch, mouse and keys. Checked at zh 390 and en 1280 by the probe, and by test-vip-play at 1280/390/320 in zh and en.
- **C3:** the probe's bot waits 600 ms plus RT before every tap.
- **C4:** a tap anywhere advances dialogue and story cards (D1, D4, D6-D11, D14, D15, R2, R4), with no confirm and no long-press. Choice cards are the exception (C1-e).
- **C5:**
  - Every row in sections 1-4 and 9 has its own check in `src/vip-starbell/tests/pace-*.test.mjs`. `pace-rows.test.mjs` fails if a row id in this file has no check.
  - The probe plays from New Adventure straight through at human pace, then jumps to later scenes with the developer jumps (garden, harbor, library, sky, forge, finale), logging each text line's on-screen time and every input.

## 8. Conditions read differently for Starbell
- **N1. Opt-in Auto (D1):** off by default; when on, each line still waits at least RT. Remove it if A1 should forbid it entirely.
- **N2. The lunge warning is a live danger prompt:** it stays while the danger is live, and the wind-up is lengthened so the words are up at least their RT before the lunge lands (PA ruling 02:1xZ); its "✓ Dodged!" follow-up gets RT.
- **N3. Not text blocks:** damage numbers and emoji-only bubbles; they keep their short life.
- **N4. Skip buttons stay:** they are an explicit player choice, with the same guard.
- **N5. Ring Back grade words keep 650 ms:** they are one-word beat feedback, and the mode is opt-in (`?ringback=1`).
- **N6. C2 versus the earlier "no battle tuning" rule:** C2 is a pace rule from the current spec. Only telegraph and windup times change, never damage, HP, movement speed or rewards.

## 9. C2: every enemy attack is telegraphed at least 1 s ahead
Lead time runs from the tell's first visible frame to the earliest moment damage can land, in battle seconds (slowmo only makes it longer in real time). Damage, HP, movement speed and rewards are unchanged. Source: the battle sweep 00:30Z (c2-inventory.md).

| # | attack | where | telegraph (what the player sees) | lead before | lead after |
|---|---|---|---|---|---|
| C2-1 | Telegraphed specials: nova, barrage, lob, pounce | js/battle.js updateEnemyAI (`e.telegraph = ...`) | Danger disc, cone or body glow, which fills as it charges | min(1.2, 0.8+rIdx·0.1) × aiReact (0.78-1.15): **0.62 s** for a common wild cat against a skilled player | max(1.0, same): **≥ 1.0 s**, plus flight or dash time |
| C2-2 | Heavy smash (must-dodge disc) | same | Red disc with a closing reticle, plus the toast "⚠ leave the red circle" | 1.4 × aiReact: 1.09 s | ≥ 1.09 s (floored at 1.0) |
| C2-3 | Charged enemy ultimate | same | Large radial disc, plus the toast "⚠ interrupt it" | 1.7 × aiReact: 1.33 s, then the burst travels | unchanged, floored at 1.0 |
| C2-4 | Basic aimed shot (every wild cat, all fights) | updateEnemyAI → `fireEnemyBasic` | Before: a muzzle flash on the frame it fires, then the travelling yarn. After: a ring that closes round the enemy, then the yarn | **flight only: 60 px at 200 px/s = 0.3 s** | wind-up + flight ≥ **1.0 s**: the release waits until tell time + flight to the target's current spot reaches 1.0 s; a shot from 200 px or more leaves at once |
| C2-5 | Rotation skills: beam, melee claw sweep, dash/leap/pounce, volley, AoE lob, single projectile, magnetic field, umbral barrage | updateEnemyAI rotation → `castEnemySkill` | Before: a muzzle flash on the frame of the cast. After: a ring in the skill's element colour, closing over 1 s | **0 s** for a beam or claw (cast on the frame it is picked) | **≥ 1.0 s** wind-up before the cast; no flight credit |
| C2-6 | Contact swipe (a cat standing on a wild cat) | updateBattle per-enemy contact block | Before: none. After: a pink ring closes round the wild cat while a cat is in reach | **0 s** | **1.0 s**: it lands only on a cat still in reach when the ring closes; stepping away cancels it |
| C2-7 | Guided guardian lunge, first fight | js/resonance/regional-combat.mjs `J.glow` | Gold glow and ring at the spot, plus the "Dodge" banner | **0.8 s** + dash | **1.0 s** + dash |
| C2-8 | Guided guardian double lunge, second dash (first fight) | `J.second` | Glow again at the player's new spot | **0.6 s** + dash | **1.0 s** + dash |
| C2-9 | Guardian / wild lunge (W1-W3, later guardians) | `LUNGE.glow` | Glow, ring and banner | 1.0 s (÷ scale ≤ 1) + dash | unchanged |
| C2-10 | Regional guardian kit casts (embers, roots, gale, orbit, mastery corridor) | regional-combat.mjs `warning=` | Ground pattern plus the HUD "danger" countdown | 1.8 / 2.0 / 2.15 s | unchanged |
| C2-11 | Forge guardian hammerfall, slag fan, steam vents | js/resonance/forge-combat-rules.mjs windup | Toast plus marked ground | phases 0, 1, 2: 1.18 / 1.02 / **0.88 s**, then an impact delay of .42 / .82 s (slag fan: flight) | 1.18 / 1.02 / **1.0 s**, plus the same delays |
| C2-12 | Forge pressure burst | forge-combat-runtime.mjs `impact(..., "pressure", ...)` | Three marked zones round the guardian (filling ring), plus a toast | **0.56 s** | **1.0 s** (the same 0.32 s active window); the zone ring fills over its own delay |
| C2-13 | Finale B-01 Luna pulses; B-03 node pulses | js/resonance/finale-combat.mjs `remaining:` | Marked circle at the target | 1.05 / 1.5 / 1.8 s (finale time; ×1/0.64 in battle time) | unchanged |
| C2-14 | Finale B-02 impostor volley | finale-combat.mjs B-02 cooldown | Before: none; the first volley could fire the frame the probe changed. After: a ring on each impostor 1 s ahead | flight only | **≥ 1.0 s** tell, plus flight; the first volley also waits 1 s |
| C2-15 | Finale B-03 casual arena-wide echo (attrition and erosion) | finale-combat.mjs `nextAttrition` | Before: a ring at the moment of damage. After: a ring spreads from the core and closes round each cat 1 s ahead | **0 s** | **1.0 s** |

The frozen and coach-hold branches now also drop a pending wind-up or swipe tell, so an enemy cannot strike on the frame it is released.

C1 (battle side): the enemy-intent texts are:
- the ult, smash and nova toasts in battle.js;
- the forge windup and pressure toasts;
- the lunge banner.

Each toast stays at least its reading time (2.5 s or more) through `Game.toast`. That is longer than the intent it names (1.0-1.7 s), and the on-canvas tell carries the intent until it resolves. The lunge banner is a live prompt that stays until the dash resolves.

One gap is outside my files. A queued intent toast that has to wait behind another toast can appear after its danger has passed; `Game.toast` drops queued battle lines only after 6 s.

Also fixed from the code review on the battle side: a coach step the player cannot do counts as done (it can never freeze fight 1); a queued ULTIMATE READY is dropped once the ult is used; a wound-up enemy skill re-checks reach, reflect walls and walls at release; a waiting battle line retries every 250 ms. A danger toast that waited more than 1.5 s behind another line is dropped, never shown after the hit (C1).
