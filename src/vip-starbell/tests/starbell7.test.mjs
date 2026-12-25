// VIP Starbell starbell-7: stranger 08423fd4 criterion-2 blockers and review B1/B2, item 2 and item 6. Source checks; no DOM.
// SB7_ROOT may point at another checkout's src/vip-starbell/game (used for the red-first run against 08423fd4e).
import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=process.env.SB7_ROOT||path.join(path.dirname(fileURLToPath(import.meta.url)),'../game');
const src=f=>fs.readFileSync(path.join(root,f),'utf8');
let n=0,failed=0;const all=!!process.env.SB7_ALL;const check=(name,fn)=>{try{fn();n++;if(all)console.log('PASS '+name);}catch(e){e.message=name+': '+e.message;if(!all)throw e;failed++;console.log('FAIL '+name);}};
const npc=src('js/resonance/npc-world.mjs'),rc=src('js/resonance/regional-combat.mjs'),ui=src('js/ui.js'),sg=src('js/sunlit-garden.js'),ge=src('js/garden-exploration.js'),wc=src('js/rpg/win-card.mjs'),css=src('css/vip-polish.css');
check('B2: the no-side-activity guard is Windchime-only (sky S-05 and starfall F-05 keep theirs)',()=>{
 assert.match(npc,/v\.current\.chapter===region&&region==="harbor"\)return/);assert.doesNotMatch(npc,/region!=="garden"\)return storyPending/);});
check('item 2 (superseded by starbell-8 item 2, director 16:07Z): the guided lunge line is shown from wind-up to resolve; GUIDED_LEAD stays',()=>{
 const lead=+(rc.match(/const GUIDED_LEAD=([\d.]+)/)||[])[1];assert.ok(lead>=2.5,'lead-in >= 2.5 s, got '+lead);});
check('crit 2 #2: Gran\'s-tassel wild fights wear the light first-fight HUD',()=>{
 assert.match(rc,/lightWild=region=>region==="harbor"&&!!window\.State\?\.S\?\.vipRpg\?\.firstWin&&\(window\.State\.S\.vipRpg\.wild\|0\)<2/);
 assert.match(rc,/if\(lightWild\(region\)\)\{ui\.dataset\.sbFirst="wild";/);});
check('crit 2 #1 and review N3: the light wild menu is Windchime-only after battle 1, and drops the control-mode picker',()=>{
 assert.match(ui,/window\.WorldMap\?\.currentRegion==="harbor"&&State\.S\?\.vipRpg\?\.firstWin&&\(State\.S\?\.vipRpg\?\.wild\|0\)<2\)this\.trimWildPrep\(\)/);
 assert.match(ui,/\.prebattle-squad,\.prebattle-control-grid'\)/);});
check('crit 2 #1, human pace A1 (PA 12-24, replaces the toast): Skye\'s reply is the last beat of her own card, not a second card and not a self-hiding toast',()=>{assert.match(wc,/onPick\?\.\(chosen\);const r=SKYE\.after\[chosen\];box\.replaceChildren\(face\(SKYE_ART,SKYE\.who,/);assert.doesNotMatch(wc,/__game\?\.toast\?\.\(\{zh:SKYE\.after/);assert.doesNotMatch(wc,/const t=globalThis\.window\?\.__game\?\.toast;/,'an unbound toast() throws on this.scene');assert.doesNotMatch(wc,/box\.replaceChildren\(el\(doc,"div","rc-line",tr\(SKYE\.after/);});
check('B1 and crit 2 #6: before the first win the garden shows no skip chip, no side labels and no guide box',()=>{
 assert.match(sg,/if\(phase==='meet'&&window\.State\?\.S\?\.vipRpg\?\.firstWin\)add\('跳过对话/);
 assert.match(sg,/if\(phase==='meet'&&window\.State\?\.S\?\.vipRpg\?\.firstWin\)\{const skip=row\.lastElementChild/);
 assert.match(sg,/if\(window\.State\?\.S\?\.vipRpg\?\.firstWin\)guide\.append\(help\)/);
 assert.match(ge,/\|\|!window\.State\?\.S\?\.vipRpg\?\.firstWin;/);});
check('item 6: a cooling skill\'s name is not covered by its cooldown badge (badge on the top-right corner since starbell-7b; no name shift)',()=>{assert.match(css,/\.move \.cd\{top:-7px!important;bottom:auto!important;left:auto!important;right:-5px!important/);assert.doesNotMatch(css,/\.cooling \.mv-name\{transform:translateY\(-9px\)/);});
const bt=src('js/battle.js'),gm=src('js/game.js'),wr=src('js/resonance/world-runtime.mjs');
check('director live 04:29Z #1 (replaces fix 2): chapter 1 ends on its card after H-05, waiting like chapters 2-6; Skye\'s answer rides the card, not a toast',()=>{
 assert.match(wc,/if\(fresh\("harbor:H-05"\)&&!rpg\(S\)\.ch1\)\{[^}]*const R=rpg\(S\);R\.ch1=1;if\(!R\.chq\)R\.chq="harbor";save\(\);storyPull\(win,S,ch1Card\(R\.skye\),busy\);\}/);assert.doesNotMatch(wc,/toast\?\.\(\{zh:"栖蓝："\+echo/);});
check('director fix 3: the attack button never reads a bare 已暂停 / OFF',()=>{assert.doesNotMatch(gm,/'攻击中':'已暂停'/);assert.doesNotMatch(gm,/\?'ON':'OFF'/);});
check('director fix 7: lesson text names 铃舌兽, NPC buttons read 与X交谈, the Skye bar is short',()=>{
 assert.doesNotMatch(bt,/朝守卫攻击一次/);assert.doesNotMatch(bt,/to hit the guardian/);assert.doesNotMatch(wr,/tr\("交谈 ","Talk to "\)/);assert.match(wr,/\+\(reunion\|\|invite\|\|invited\?"":tr\("交谈",""\)\)/);
 assert.match(wr,/label=tr\("栖蓝受伤了 · 怎么帮她","Skye is hurt · help her"\)/);});
check('review r2 F1: every walk at zoom > 1 follows the cat, so it never leaves the view (the no-jump NPC camera is withdrawn to starbell-8)',()=>{assert.match(wr,/function beginWalk\(\)\{[^}]*\}followCamera=zoom>1\.01;\}/);assert.doesNotMatch(wr,/npcWalk/);});
check('director fix 5: every landed hit flashes a ring on the target',()=>{assert.match(bt,/this\.vfx\.ring\?\.\(e\.x,e\.y,\{r0:16,vr:150,life:\.2,color:'#fffbe8',width:5\}\)/);});
check('director fix 6: the garden exit fades on the tap and the gate walk is at most 1 s',()=>{assert.match(sg,/walkGardenExit\(\)\)return crossGardenExit\(\);leaveFade\(\);/);const ms=+(sg.match(/const GATE_WALK_MS=(\d+)/)||[])[1];assert.ok(ms<=1000,'gate walk '+ms);assert.match(css,/#stage\.sg-leaving::after/);});
check('director fix 7: region toasts sit under the quest bar at phone width',()=>{assert.match(css,/:has\(\.rw-world:not\(\[hidden\]\)\) #toasts\{top:max\(112px/);});
check('director fix 7: battle toasts sit just under the party row, off the beast',()=>{assert.match(css,/#battle-ui\.on\) #toasts\{top:calc\(env\(safe-area-inset-top,0px\) \+ 194px\)/);});
if(failed){console.log(failed+' failed');process.exit(1);}
console.log('VIP Starbell starbell-7: '+n+' checks passed (B1, B2, held lunge line, light wild HUD and menu, one popup fewer, cooldown names).');
