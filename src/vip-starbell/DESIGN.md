# DESIGN — Echoes of the Starbell / 星铃回响, VIP story-first upgrade

**Refs.**
- `SCRIPT:n` = line in `.casework/story/SCRIPT.md`. Sections §0–9 are the main arc (lines 44–2600); §10–13 are side, garden, postgame and cross-chapter text (2601–4236).
- `cm:n` = line in `js/resonance/campaign.mjs`.
- `[n]` = line index; `c` = dialogue cursor.
- Code paths are under `src/vip-starbell/game/js/`.

---

## 0. Hard constraints (binding on every chunk)
1. **Ids:** keep every scene id, choice id and method, cast/speaker id (`muling`, `baikan`, …), op id (`npc:*`, `battle:*`, `repair:*`, `melody:*`, `puzzle:*`) and asset path. Renames change display text only.
2. **Scene order** is unchanged. `engine.validate` needs `completed` to be a prefix of `scenes`, and `cursor ≤ lines.length`.
3. **Line counts and speakers:**
   - A line count changes only in the 11 scenes of §3.3, under `narrativeRevision` 5 and its migration.
   - Every other scene keeps its speaker at each index.
   - In changed scenes, existing indices keep their speakers, new lines are appended, and B-01 drops its last two lines.
   - `choiceResponses[k].length === lines.length − choiceAt`.
   - Later scenes remember earlier choices through `CHOICE_ECHOES` in `engine.mjs`: one line's text swaps (same index, same speaker), so no line count changes (M-04 → B-01 line 7, B-01 → B-02 line 2, M-03 → B-04 line 3; test `tests/choice-echoes.test.mjs`).
   - `STORY_BEATS` in `engine.mjs` (applied in `view(context)` after the echoes) works the same way: same index, same speaker id, text only. A line may set `narration:true` when Luna is absent (no portrait; the scene title shows as the name). `context.guardianBells` comes from `S.vipDuels.bells` via `slot-runtime.mjs` (Ring Back only; classic `S.vipGuardianBells` is not read). Test `tests/story-beats.test.mjs`.
4. **ZH-only sources** (`data.js`, `raising.js`, `world.js`, ZH-keyed `i18n.js` entries; `worldmap.js` is dead §14 code and is not touched) change their dictionary key in the same commit as the ZH.
5. **Pinned literals stay byte-identical:** `Starbell rating: 2/3 · 2 missteps`, `最佳 三铃`, `tr("继续旅程 · "`, `请暮铃提示`/`Ask Luna for a hint` (2 buttons), world-runtime function names, the sunlit-garden `refreshGuide(`…`approachHomeNpc(` block (>2000 chars) with `ringGardenCompass`/`syncGardenExit`, `{zh,en}` toasts, and the echo-slice markers and injected env.
6. **Off-limits:** only `src/vip-starbell/` and `scripts/test-vip-starbell-echo.mjs` change. Never touch public Starbell, the pins, `.github/workflows`, `src/vip-access.js` or the telemetry name `starbell-preview`.
7. **Art:** paintings stay byte-identical (no overlay, recolour, crop or replacement). Agents never draw new art (no SVG, canvas or CSS art, no generated images; jxianhua rule, 2026-12-21). New art is a painted slot in `js/resonance/vip-art-slots.mjs` that jxianhua fills; until then the card shows text. No painted opening film.

---

## 1. Story audit

### 1.1 Motivation gaps
1. **Luna has no reason to tag along** (P-05, H-01[4]). She meets a stranger, says "我们去看看" and follows. Nobody asks why.
2. **The player never questions Luna's knowledge.** R-04[3] "六座古铃都和中央星铃相连。以前……" passes without comment, and in H-04 she "knows" the echo timing.
3. **M-04[7] is naive.** The player has just learned the seal loosened the day they returned, and that Luna studied seal lore (M-04[0]). They still say "好！先帮大家把记忆找回来".
4. **Why Luna needs *the player* is never given.** B-01[5] says both methods need six bells, but anyone could repair one.
5. **Luna's concealment is unexplained.** B-01 explains the plan, not why she lied from P-05 onward.
6. **There are no personal stakes until about 12 min** (R-04[2]). H-05[3] is the only reason to leave town.
7. **Wren's overprotectiveness is asserted** (SCRIPT:2760, §10) but never shown in S-01..S-05.

### 1.2 Contradictions
1. **白羽 vs 白栞 (Ivy).** 白羽 is in the campaign, `data.js`, `skills.js`, `ambient-play`, `side-adventures`×2, `regional-discoveries` and `world-bridge`. 白栞 is only in `assets/cinematics/asset-manifest.json:577`. 白羽 also shares 羽 with 翎羽 (Wren).
2. **Skye is 绮岚 in `garden-exploration.js:82`** but 栖蓝 in the campaign.
3. **小曦 vs 你.** Speakers are "你" until M-03, yet a home-conversation title shows 小曦 earlier (SCRIPT:2929), which spoils the reveal.
4. **Chestnut vs Pip.** `resonance-cinematic.mjs:104` says "Chestnut". It is dead code but ships in the staging manifest.
5. **星铃 means two things:** the plot bell (M-03, B-01) and the player's tool/UI/altar ("向星铃许下心愿" SCRIPT:4200, "星铃评价", "摇响星铃，指出主线目标的方向" SCRIPT:3838). In EN, "Starbell" (tool) and "the Star Bell" (plot) differ only by a space.
6. **The forge city has two names.** The campaign says 千灯城/Lantern City; about 25 sites say 赤炉环城/Emberforge (e.g. `book-recipes.mjs:8`, `ui.js:2365`); chunk 2 owns all of them, found by grepping 赤炉|Emberforge|EMBERFORGE across `src/vip-starbell/game`. That includes 赤炉锻造台/"Emberforge smithy" (`ui.js:1333`, `raising.js:98`, `i18n.js:161`), which becomes 千灯工坊/"Lantern workshop", and the `forge-presentation.mjs:98` map label 赤炉, which becomes 千灯.
7. **The harbour guardian has three names:** 铃舌兽/Belltongue Beast (`regional-combat.mjs:524`), 铃光兽/"belllight beast" (`harbor-presentation.mjs:26`) and 潮壳巡猎者 (`combat-rules.mjs:4`).
8. **The forge guardian has three names and the wrong body text:** 熔炉机械守卫 (`combat-rules.mjs:6`, `forge-combat-runtime.mjs:249,417`) and 熔炉守卫 (`game.js:1476,1520`). The reachable Catdex record (`ui.js:2365`, after E-03) describes a furnace machine with "三阶段炉温与压力", but the live fight is the light-circle 剪影兽 (SCRIPT:1019-1050). Its body text must be rewritten, not just its name.
9. **Alder's description** (`data.js`) says lighthouse keeper, but H-03[0] makes him the town's bell-mender.
10. **Wren and Finn:** EN says "both siblings". ZH implies Wren is the older sister, but nothing states it.
11. **Gran's doorbell is "还坏着" at E-02[2],** but nothing ever broke it.
12. **Ivy recognises Luna at M-04[0],** yet at S-05[1] she talks about "有只猫" while Luna is present.
13. **The F-04 Book/Catdex copy says "24步交流",** which no scene supports.
14. **Melody EN names vary** ("Song of the Harbor", "Harbor melody", "Melody: Windchime").
15. **星月之书 is both "Resonance Book" and "Starmoon Book".**
16. **The postgame letters confess a different crime.** Luna apologises for "改变星铃路由" (SCRIPT:3272), "动过的机关" (3254) and putting "回家的愿望" before safety (3236); the library Catdex logs "中央路由篡改" (1774). None of these match what she did (she loosened the seal). Every letter is rewritten in §1.7 to confess the seal.

### 1.3 Plot holes
1. **"How did I get out?"** (M-03[6]) is asked and dropped. B-01[3] only says "打开封印能让你回来".
2. **B-04 memories return with no causal link;** B-01[5] even calls it a gamble.
3. **Why do the ancient bells answer only the player** (H-03[2], H-05[1], M-04[5])? Never explained.
4. **F-05[0]: the player forgets Pip** with no mechanism and no reason for the timing.
5. **B-02[4]: the Devourer bursts out** when Luna stops, unexplained.
6. **B-02[3] "我把铃绳放下了":** no cord exists.
7. **H-04[1] "阿婆刚才走的是另一条路。"** is a non sequitur right after the fight.
8. **The sixth bell is only reported** (F-04[0], Nova), never seen. Fix: the F-04 cursor-0 card in §2.7 #4 (a `narrative-host` hook).

### 1.4 Luck and coincidence
1. **F-05[2]:** Luna drops her notebook just as she runs off, and the twist rests on that.
2. **H-03[2] "这可不是普通的巧合"** names the mystery and explains nothing.
3. **Every route comes from hearsay:**
   - H-05[2] Alder: "眠根林的古铃前几天也响过"
   - R-04[1] Rowan: "千灯城的灯匠前几天也说"
   - E-04[3] Ember: "听说有只猫阻止了灾难"
4. **S-05[1]:** Ivy volunteers, unprompted, that someone asked how to open the seal.

### 1.5 Flat or interchangeable characters
- **Nova and Flint** (F-01) only give directions; their lines could be swapped.
- **Rowan, Quill, Ember and Ivy** only deliver exposition.
- **Wren and Finn** have no conflict on screen.
- **Skye and Fern** share one bubbly voice.
- **Luna's** only verbal tic is "嗯".
- **At least 9 scene endings are 我们去看看 / 去看看吧:** H-01[4], H-05[4], R-02[3], R-04[4], S-02[2], M-03[7], an M-03 response [9], S-05[3], and more.
- **F-03's title "等了太久的猫"** doesn't match its two battle lines.

### 1.6 Pacing
- **Dead opening.** P-01..P-04 auto-skip. The first screen is the card "这是哪儿？", a generic amnesia question, and the distant reply plays with no framing.
- **No stakes until about 12 min.**
- **Text walls:** M-03[3]–[5] are three Luna exposition lines (about 120 chars); B-01[3] and [5] are about 60 chars each; F-01[1] puts UI instructions in Nova's mouth ("点击亮着金色光圈的相邻星石").
- **The emotional peak is the thinnest part.** F-02, F-03 and F-04 have two lines each, with no breath between "last bell" and the betrayal.
- **B-01 is a single 14-line argument.**

### 1.7 Stiff Chinese, with replacements (every instance)

**Main arc (§0–9)**

| Where | Now | Better |
|---|---|---|
| H-03[2] cm:455 | 这可不是普通的巧合。 | 我敲了一整天，它一声不吭。你一来，它自己就响了——这铃认得你。 |
| H-05[1] cm:537 | 古铃为什么会对我有反应？ | 古铃怎么偏偏应我？……我还是什么都想不起来。 |
| R-03[2] cm:718 | 根桥就有机会恢复正常。 | 把雾赶走，根桥就能自己长回去。 |
| S-01[2] | 带你们走今天安全的风路。 | 先练两圈。今天哪股风踩得住，我带你们走。 |
| S-02[1] cm:1070 | 可云瀑挡住了路。古铃也在那里。 | 月门就在云瀑后面！古铃也在那儿——就是过不去。 |
| forge:E-01[2] | 连古铃都过不去。 | 藏灯室门口全是影子，古铃那边根本过不去！ |
| E-04[4] cm:972 | 如果能找到当年的办法，说不定也能阻止这次灾难。 | 那只猫当年是怎么做到的？找到了，这次就有救。 |
| S-04 title (SCRIPT:1470/1474, objective card) | 留给你的那罐罐罐 | 留给谁的那一罐？ (no 你: the ZH must not answer M-03[6] early; EN "Who Is the Extra Can For?", §1.8 #11) |
| S-04[3] cm:1199 | 别让你一个猫等着。 | 今天一起吃。你别再一只猫干等了。 |
| M-03[6] cm:1498 | 原来那罐罐罐，是给我留的呀。 | 原来那一罐……是给我留的。 |
| SCRIPT:1493 S-04 caption | 暮铃摆好了两罐罐罐。 | 暮铃摆好了两罐鱼罐头。坐到她身边，或者在观景台上走走。 |
| SCRIPT:1527 Book clue title | 两罐罐罐 | 两罐鱼罐头 |
| SCRIPT:2571 home (joke) | 我去拿两罐罐罐。这次可不许全吃掉。 | 我去拿两罐。这次不许你一只猫全吃了。 |
| SCRIPT:2572 home (search) | 原来你就是我一直等的朋友。我去拿两罐罐罐。 | 原来我一直等的，就是你。……我去拿两罐。 |
| SCRIPT:2578 caption, narrative-host:106 | 朋友们快到了。多准备几罐罐罐吧。 | 朋友们快到了，多备几罐吧。 |
| SCRIPT:2227 F-04 Catdex, ui.js:2371 | 六首旋律和24步交流均已完成。 | 六地的铃都回应了，一呼一应，一声没落下。 / "All six regions' bells have answered, call for call." (no scene has 24 exchanges) |
| S-05[2] cm:1325 | 这次的灾难难道不是意外？ | 封印？……所以这次的黑雾，不是自己冒出来的？ |
| SCRIPT:1888 (ledger card, M-04 gate) | 暮铃曾多次借阅古铃旧谱 | 七个冬天前：两个名字。前些天：没署名，只画了一只铃坠。 |
| SCRIPT:1754 | 真实记忆与影像必须交叉验证。 | 镜子会挑着照。看到的，要和记得的对一对。 |
| SCRIPT:1762 | 取自真实战斗判别规则。 | 每只猫打架时的节拍，都记在这儿。 |
| F-01[1] | 点击亮着金色光圈的相邻星石…… | 看脚下——亮金圈的星石才踩得住。上面那条近，下面那条有块老路标。 |
| SCRIPT:2272 | 相邻航路无需中央控制也能互相回应。 | 挨着的古铃听得见彼此，不用等中央星铃开口。 |
| SCRIPT:2234 | 前往星坠原遗迹，选择观看剧情。 | 去星坠原遗迹吧，有一段回忆在等你。 |
| B-01[13] cm:2146 | 打破这层护盾，打断施法！ | 我先把护罩敲碎。我不是要跟你打——我是不让你一个人决定。 |
| SCRIPT:2351 | 本阶段目标已达成。 | 这一段完成啦！ |
| B-02[3] | 我把铃绳放下了。 | 你看，铃坠我放下了。不换了。 |
| B-02[5] | 直接攻击它，六地的铃声会来帮我们！ | see §2.6 B-02[5] (her first "！") |
| SCRIPT:2554/2589 | 主线下一步：与剧情人物交谈 | 主线下一步：去和{NPC名}说说话 |

**Side, garden, postgame and cross-chapter text (§10–13)**

| Where | Now | Better |
|---|---|---|
| SCRIPT:2622 | 暮铃拿来了两罐罐罐 | 暮铃拿来两罐罐头，给你留了最喜欢的口味。 |
| SCRIPT:3216 | 那天你还想把两罐罐罐都吃掉呢。 | 那天你还想把两罐都吃掉呢。 |
| SCRIPT:3442 (§12, unreachable) | 以前我总一个猫守着观星台。 | 以前观星台只有我一只猫守着。 |
| SCRIPT:2760 | 观风台的数据可以帮花园的猫咪。 | 观风台记下的风向，我抄了一份给花园。 |
| SCRIPT:2762 | 我把新航路的图带来啦！ | 我画了张新的风路图！ |
| SCRIPT:2893 | 飞起来毫无规律的小东西 | 扑棱扑棱、不知道往哪儿飞的小东西 |
| SCRIPT:2929 | 只是学会了带着勇气飞翔。 | 你不是不怕，你是怕着也敢飞。 |
| SCRIPT:3281/3508 | 我曾只相信中央星铃。现在我愿意帮助校准六地的航路…… | 我以前只信中央星铃。现在想帮六地的古铃一起调音，让每个地方都能自己回应。 |
| SCRIPT:3282/3509 | 每一处的校准记录都要公开给邻地。 | 哪儿调了音，都告诉邻居一声。 |
| SCRIPT:3364–66 | 顺风领航已触发：{n} → 100… | 顺风领航！大招 {n} → 100 / 月叶急救！恢复 {n} 点 / 暖光护盾！护住两只猫 {n} 秒 |
| SCRIPT:3368 | 满足条件时自动触发，每场一次。 | 时机到了会自己发动，每场一次。 |
| SCRIPT:3369 | 这是可选探索，主线进度不受影响。 | 这是额外的小冒险，不耽误主线。回地图继续上面的任务就好。 |
| SCRIPT:3385 | 首次奖励已领取 | 再赢一次！首胜奖励之前领过啦 |
| SCRIPT:3409 | 已完成的双猫约定让合击准备就绪。 | 你们约好的双猫合击，准备好了！ |
| SCRIPT:3410 | 本次未携带已完成约定的双猫；仍可捕捉，不能获得约定奖励。 | 约好的搭档没来，拿不到约定奖励（战斗提示只有一行，须放得下） |
| SCRIPT:3411 | 探索奖励已保存。 | 星铃废墟挑战完成，奖励收好了。 |
| SCRIPT:3413 | 挑战未获胜，队伍与任务进度已保留。 | 没赢也没关系，队伍和进度都还在。调整一下再来。 |
| SCRIPT:4225 | 猫咪及剧情进度已保留。可以调整队伍，再次迎战。 | 猫咪和剧情都还在。换换队伍，再来一次吧。 |
| SCRIPT:3265/3492 | 花园会是我下一次独立送信的目的地。 | 下次我一个人送信，就送到花园！ |
| SCRIPT:3324 | 纪念物已收录 · 金币 ×25、鱼干 ×2。 | 收好纪念物啦 · 金币 ×25、鱼干 ×2。 |
| SCRIPT:3363 | 点击试用，模拟地区敌人发起攻击预警，再测试护盾效果。 | 点一下试试：假装敌人要出招，看看护盾怎么挡。 |
| SCRIPT:3518 | 旧序章原画也已收录。 | 旧序章的画也在这里。 |
| SCRIPT:3688 | 回响失准！判定已放宽，快闪避。 | 没答上！下次时机放宽一点，快躲开！ |
| SCRIPT:3773 | 原画暂未载入，仍可继续剧情。 | 画还没出来，故事可以先往下走。 |
| SCRIPT:3989 | 请先核验前一份档案 | 先看完上一份档案吧 |
| SCRIPT:3990 | 需要已收录图鉴记录的猫咪 | 要一只图鉴里认识的猫来帮忙 |
| SCRIPT:3994 | 该居民暂时无法响应，请先修复圣所 | 它现在没法回应你，先把圣所修好吧 |
| `请先…` family: SCRIPT:3293/4016, 3294/4017, 3987, 3988, 4005, 4011 | 请先抵达待修复圣所 / 请先修复圣所并前往居民处 / 请先抵达物资领取地点 / 请先抵达接收地点 / 请先作出剧情选择 / 请先抵达地点 | 先去要修的圣所吧 / 先修好圣所，再去看看居民 / 先去拿物资吧 / 先把东西送到吧 / 先做个选择吧 / 先走过去吧 |
| SCRIPT:3986 / 3993 / 3996 | 请按调查顺序前往地点 / 请先修复古铃圣所 / 存档已切换，请重新操作 | 按顺序一个个看吧 / 先把古铃圣所修好吧 / 换了个存档，再试一次吧 |
| SCRIPT:3236 | 我曾把回家的愿望放在你们的安全之前。 | 檐灯、栖蓝：是我松开了星铃的封印，镇上的猫才忘了回家的路。对不起。以后什么时候敲铃，你们说了算。 |
| SCRIPT:3245 | 我以为我能替大家承担后果。现在我愿意一起记录水量…… | 芽禾、榆川：我以为后果我一个人扛得住。我错了。根桥要怎么长，以后我们一起商量。 |
| SCRIPT:3254 | 我隐瞒了自己动过的机关。我愿意把每个改动写进维修记录，请你们亲自核对。 | 烬婆、小栗：我瞒着大家拉松了封印，影子才乱跑。我修过的每一处，都请你们亲眼看看。 |
| SCRIPT:3255 / 3256 | 先按新的安全流程验收。/ 等我测试完就带过去。 | 哼，先让我亲手敲一遍。/ 我给花园做了新工具，试好了就送过去！ |
| SCRIPT:3272 | 请把我改变星铃路由的记录保存下来。 | 墨页、白笺：请把我拉松封印的那一页留着，别撕。 |
| SCRIPT:3274 | 我会把核对后的档案副本带到花园。 | 那一页我抄了一份，带去花园给你们。 |
| SCRIPT:1771 / 1774 (Catdex) | 真实记忆已核实 / 中央路由篡改已记录 | 想起来了，是真的 / 封印被拉松过——借阅簿上记着 |
| SCRIPT:2611 / 2613 (Luna, ambient) | ……你来看看这张地图！/ 好啦，地图转个方向就对了！ | ……你来看看这张地图。/ ……原来拿反了。下次换你领路。 |
| SCRIPT:2659 (Luna, ambient) | 糟了！锅冒烟了！快把盖子拿来。 | ……锅冒烟了。盖子，快。 |
| SCRIPT:519 (Luna, teachDone) | 暮铃：就是这样！星铃会替你回应守卫的铃声。 | 暮铃：……就是这样。小铃会替你回应守卫的铃声。 |
| SCRIPT:3441 | 六地每月轮流校准 | 六地每月轮流给古铃调音 |
| SCRIPT:3800 | 请进入当前剧情所在地区。 | 主线在别的地方等你哦。 |
| SCRIPT:3828 | 航路已开放 / 尚未开放 | 路通了 / 还过不去 |
| SCRIPT:3838 | 摇响星铃，指出主线目标的方向 | 摇一摇小星铃，听听主线在哪边 |
| SCRIPT:3845 | 星铃指出了方向。点地面走过去，走近后点目标或再按一次。 | 小星铃往那边响了。点地面走过去，到了再点一下。 |
| SCRIPT:3968 | 风况与飞艇航路 | 风向记录和飞艇路线 |
| SCRIPT:3981/3983 | 请先听完当前对话。/ 请先完成当前调查或行动 | 先把话听完吧。/ 先把手头这件事做完。 |
| SCRIPT:4002 | 先校准灯塔 | 先把灯塔对准 |
| SCRIPT:4009/4010 | 正式交流接口暂不可用 / 正式剧情接口暂不可用 | 这段对话暂时打不开，稍后再试。/ 剧情暂时打不开，稍后再试。 |
| SCRIPT:4040 | 重新校准 · | 重新调音 · |
| SCRIPT:4066 | （独立模拟，不消耗资源。） | （只是练习，不花任何东西。） |
| SCRIPT:4151 | 灯光有效半径扩大15%。 | 灯光照得更远（+15%）。 |
| SCRIPT:4200 | 探索和战斗收服仍然独立可玩。 | 不许愿也没关系，外面的猫照样能遇见、能交朋友。 |
| SCRIPT:4217 | 剧情目标 · 非收服战斗 | 剧情战斗 · 这只猫不能结交 |
| homeLetters (§12) | 航路 / 节点 / 校准 jargon | letters in a cat's voice ("今天风铃镇的铃替我问你好") |

### 1.8 English that doesn't match the Chinese
1. **SCRIPT:159:** 去找那只猫 vs "Find the other cat". The new opening replaces it.
2. **S-04[1]:** "另一罐是给它留的？" vs "Is that why you brought two cans?" The EN drops "for them".
3. **R-04[4]:** the EN drops the Star Bell (星铃).
4. **E-04[3]:** the EN keeps "I heard" but drops "去那里查查吧".
5. **S-05[2]:** the EN is stiff and loses 封印.
6. **An M-03 response** says "the record"; it should be "records".
7. **B-02[5]:** EN "the six regions"; ZH means the six regions' bells.
8. **SCRIPT:2408:** 最后一个地方也答上了 vs "the last neighbor".
9. **SCRIPT:4191:** 旅人的共鸣记录 vs "THE TRAVELER'S COMPANION".
10. **The S-04 `search` home-conversation line** exists in EN only.
11. **S-04 title (SCRIPT:1470):** 留给你的那罐罐罐 vs "A can saved for someone". The ZH names the player and gives away M-03[6]; both become 留给谁的那一罐？ / "Who Is the Extra Can For?".

---

## 2. Story bible

### 2.1 Hook in the first minute, and its payoff
All in `title-entry.mjs openContext` as text cards with painted art slots (`opening-star-bell`, `opening-split-tongue`), 0:10–0:50.

**Card A (dark).** A great bell silhouette with an empty tongue slot.
- "很久以前，中央星铃响一声，六地的猫就记得回家的路。" / "Long ago, one toll of the Star Bell reminded every cat in six lands of the way home."
- On tap: "后来，它的铃舌碎成了两半。" / "Then its tongue broke in two."

**Card B (garden).** The existing `bell-sunlit.webp`, unaltered, with a glint drawn beside it.
- "爪子里攥着一只小铃，铃舌亮得像一粒星星。我不记得它是谁的了。" / "A tiny bell in my paw, its tongue glinting like a star. I don't remember whose it is."
- Button: **摇一下小铃 / Ring the little bell**.

**Card C.** Plays the existing near 392 Hz then far 523.25 Hz notes.
- Title: **有谁回应了我 / Something answered**.
- "我只摇了一下，却听见了两声。第二声，从花园另一头传来。" / "I rang once and heard two notes. The second came from across the garden."
- Buttons: **去找回铃的猫 / Find who rang back** and 跳过介绍.

**Payoff, epilogue E-03 new [4].** The player rings once, and Luna's pendant answers from indoors. Luna: "……是我们的。一直都是。" / "…It's ours. It always was."

### 2.2 Causal core: one tongue, two halves
- **The seal.** Seven winters ago a falling star cracked the Star Bell and split its **铃舌 (tongue)**. The player, **小曦/Sunny, a Bellkeeper (守铃者)**, locked the **噬忆兽 (Memory Devourer)** inside it, using their own memories as the lock.
- **The signal, canonical everywhere: 一呼一应, call and answer.** One ring, and the partner's bell rings back. "The two notes" always means call plus answer: you shake once and hear two.
- **The halves.** Years before, **Luna, a bell-mender, made the player a little bell** as a gift. On the night of the fall the Bellkeeper set one tongue-half into that bell, pressed the other into Luna's **铃坠 (pendant)** ("一人一半，走散了也找得到"), and walked into the seal carrying the bell. Vignette #7 坠星那晚 shows this.
- **What Luna did.** After reading the library's seal scores (M-04[0]), Luna hooked her half into the seal and pulled.
  - The seal loosened and the player walked out empty, which answers "how did I get out".
  - The mist leaked out and the lands began to forget.
  - Her pendant, silent for seven years, rang back: that is the far note in Card C.
  - Since then her half has stayed **hooked to the seal**. It can still answer its twin (the player's half) and the Star Bell, but it **cannot wake an ancient bell**. She wears it; it is tethered. **Audibility rule:** it would answer every call of its twin, so whenever the player rings beside her Luna presses it quiet with two taps (that double-tap is her tell). It is heard only when she is out of reach (Card C, S-03, E-03) or when she cannot stop it (F-04, answering the Star Bell's call), which is the first time the player hears it close by.
- **Why only the player.** The six ancient bells are tuned to the tongue, and only a free half wakes them. Luna therefore *needs the player*, which is why she walks with them and why she lies.
- **Why guardians chime.** The Devourer stole the call. Its guardians ring counterfeit calls, and only the true answer breaks them. This is the in-world rule for Twin-Chime Echo and for Mockingtongue (§4.2).
- **The Devourer eats the memories nearest the seal first, which are the player's newest.** That drives F-02 (Fern), F-05 (Pip) and Luna's panic.
- **Same means, different ends.** The six bells power either Luna's *exchange* (six lands' memories in place of the lock) or the Bellkeeper's *answer*. The answer needs Luna to unhook her half so both ring true. She hides it because last time the player chose to sacrifice themselves.
- **B-02 / B-04.** Luna lets go (B-02[3]); the ritual breaks and the half-open seal spits the Devourer out (B-02[4]). Her half is free again. At B-04 both halves ring true, the Devourer unravels, and with no prisoner left the lock returns what it held. Each cat keeps its half, so the postgame tool still works.
- **Theme: 不要替我选择 / Don't choose for me,** mirrored by Wren and Finn. The spine is *回家的路*: Gran's way home → "和暮铃回家" → the second key.

### 2.3 Canonical names
| Thing | ZH | EN |
|---|---|---|
| Plot bell | 中央星铃 / 星铃 (plot lines only) | the Star Bell |
| Player tool / UI / altar | **小星铃** ("小星铃评价"; keep "最佳 三铃") | "your little bell" in story text; UI label "Starbell" (brand + pin) |
| Tongue / pendant / ancient bells / role | 铃舌 / 铃坠 / 古铃 / 守铃者 | tongue / pendant / ancient bells / Bellkeeper |
| Player | 你 until M-03, then 小曦 (portrait title on the same gate) | You → Sunny |
| Archivist (id `baikan`) | **白笺** | Ivy |
| Guide / lantern girl | 栖蓝 / 小栗 | Skye / Pip |
| Forge city / harbour guardian / forge guardian | 千灯城 / 铃舌兽 / 剪影兽 | Lantern City / Belltongue Beast / Shadow Beast |
| Book / melodies | 星月之书 / 〈地名〉之歌 | Starmoon Book / Song of 〈Place〉 |
| Alder / Wren & Finn | 檐灯 (修铃匠) / 翎羽 (older sister), 远帆 | Alder, bell-mender / Wren, Finn |

The title 星铃回响 now reads as the plot. EN plot text always says "the Star Bell" with the article.

### 2.4 Voices and arcs (main characters You, Luna, Skye, Pip, Ivy: 6 lines each; Wren and Finn: 3 each)

**你/小曦 (You)**
- ZH: short, "……咦？", soft 呀/吧 endings, never preachy.
- EN: plain, contractions, light jokes.
- Arc: *whose bell?* → *I want my past* → *I choose who I am now.*

1. 我只摇了一下，怎么会响两声？ / I rang once. Why did it ring twice?
2. 你好像很熟悉这只铃？ / You seem to know this bell pretty well.
3. 走散了就摇一下。听见回一声，就知道你没事。 / If we get separated, ring once. If it rings back, I'll know you're okay.
4. 芽……芽什么来着？我刚刚还记得的。 / Fern… Fern what? I knew it a second ago.
5. 你不用替我选。以前的我选过一次了，现在轮到现在的我。 / You don't get to choose for me. The old me chose once. Now it's my turn.
6. 你看，它一直知道是谁的。 / See? It always knew whose it was.

**暮铃 (Luna)**
- ZH: clipped "……嗯。", deflects to 罐罐, taps the pendant twice when cornered, **no "！" before B-02[5]**.
- EN: short, dry, trailing ellipses.
- Arc: deciding alone → asking "可以吗？"

1. ……风吹的吧。我叫暮铃，路过这里。 / …Probably the wind. I'm Luna. Just passing through.
2. 修铃的猫，都这样。 / Bell-menders are like that.
3. 别问了。先吃罐罐。 / Don't ask. Eat first.
4. 它七年没响过。……直到你回来那天。 / It hadn't rung in seven years. …Not until the day you came back.
5. 我不想再赌了。我输不起你第二次。 / I'm done gambling. I can't lose you twice.
6. ……这次，你来摇，我来答。可以吗？ / …This time you ring, and I'll answer. Is that okay?

**栖蓝 (Skye)**
- ZH: rapid run-ons, "——大概", self-corrections.
- EN: breezy, ends on a hedge ("Mostly.").
- Arc: the cat who always got lost draws Gran's way home (H-05) and the epilogue route map.

1. 跟我走，准没错——大概。 / Follow me, I never get lost. Mostly.
2. 阿婆！您家在这边——哎，我也走反了。 / Gran! Your house is this way — oops, so was I.
3. 我把阿婆回家的路画下来了，左转三次，看见风铃就到！ / I drew Gran's way home: three lefts, then look for the chimes!
4. 下次换我带路，保证一次都不绕。 / Next time I lead. Not one wrong turn.
5. 你们去哪儿，我就去哪儿——别走太快就行。 / Wherever you go, I'm coming. Just don't walk too fast.
6. 地图上没有的路，我来补上。 / If the map doesn't have the road, I'll draw it in.

**小栗 (Pip)**
- ZH: doubled words ("快看快看"), lots of 啦 and "！".
- EN: exclamations, kid logic.
- Theme: imperfect is lovely.
- Arc: her crooked-ear lantern becomes the memory anchor (F-05, B-04).

1. 快看快看！它耳朵歪啦，可它摇尾巴最好看！ / Look, look! Its ear's crooked, but its tail-wag is the best!
2. 我的三只影子猫也跑进去啦！ / My three shadow cats ran in there too!
3. 歪的才好认呀，一眼就知道是我做的！ / Crooked is easy to spot — you'll know it's mine!
4. 送你们！看见它，就会想起我。 / For you! Whenever you see it, you'll think of me.
5. 你……不记得我了吗？没关系，我再自我介绍一次！ / You… don't remember me? That's okay, I'll introduce myself again!
6. 灯不亮的时候，就摸摸它的歪耳朵。 / When the light goes out, touch its crooked ear.

**翎羽 (Wren)**
- ZH: finishes Finn's sentences, imperatives ("跟紧").
- EN: clipped orders that soften by S-03.
- Arc: learns to let Finn pick his wind, mirroring the theme.

1. 远帆，跟紧我。月牙岩那边风稳。 / Finn, stay close. The wind's steady by the crescent rock.
2. ……今天你挑风，我在后面。 / …Today you pick the wind. I'll be behind you.
3. 你不是不怕，你是怕着也敢飞。 / You're not fearless. You fly scared anyway.

**远帆 (Finn)**
- ZH: "我能行！", runs ahead.
- EN: eager, short bursts.
- Arc: from "let me" to choosing, and owning a scare.

1. 我能行！这股风我认识！ / I can do this! I know this wind!
2. 姐，你总替我决定往哪飞。 / You always decide where I fly, sis.
3. 下次我带你飞，姐。 / Next time I'll lead, sis.

**白笺 (Ivy)**
- ZH: dates and ledger quotes, library rules.
- EN: precise, faintly gossipy.
- Arc: from "I only record" to "I should have asked why".

1. 借阅簿上写着：七个冬天前，两只猫借走了同一本书。 / The ledger says: seven winters ago, two cats borrowed the same book.
2. 前些天，又有只披斗篷的猫借了它，看不清脸。 / Recently a cloaked cat borrowed it again. I never saw a face.
3. ……暮铃？原来是你。斗篷换了，铃坠没换。 / …Luna? So it was you. New cloak, same pendant.
4. 我只管记，从不问为什么。这次我该问的。 / I only record, I never ask why. This time I should have.
5. 书库规定：哭的时候不许碰书。来，我替你拿着。 / Library rule: no touching books while crying. Here, I'll hold it.
6. 这一页我替你们记下了——日期写今天。 / I've recorded this page for you. Dated today.

**Supporting voices (habit + one line each)**
- **檐灯 Alder** (gruff maxims): "铃不会撒谎，会撒谎的是敲铃的。" / "Bells don't lie. The ones ringing them might."
- **芽禾 Fern** (names her plants): "别踩小苔！它今天心情不好。" / "Don't step on Mossy! She's in a mood."
- **榆川 Rowan** (laconic, afraid of butterflies): "路会转，根不会。" / "Paths turn. Roots don't."
- **烬婆 Ember** ("哼"): "哼，我记得那只猫的灯，记不得那只猫的脸。" / "Hmph. I remember that cat's light, not their face."
- **墨页 Quill** (theatrical): "镜子不会说谎，但会挑着说。" / "Mirrors never lie. They just pick what to say."
- **星芽 Nova** (lonely, names stars after food): "那颗叫鱼干星，旁边是第二块鱼干。" / "That's Dried Fish Star. Next to it, Second Dried Fish."
- **砾川 Flint** (builder): "路断了就绕，绕不过就搭。" / "Road's out? Go around. Can't? Build."
- **阿婆 Gran:** "我家门铃……它以前会唱歌的。" / "My doorbell… it used to sing."

### 2.5 Reveal ladder and routes
One clue per region, always on the main path; Luna's lies and tells are marked in §2.6. Routes are first-hand: the little bell **trembles toward the next ancient bell** (H-05, R-04), the same "bell compass" the HUD uses, and Ember's ledger lead points to the library (E-04).

### 2.6 Beat outline (40 scenes)
Line counts are old → new; "=" means unchanged. Speakers are kept per index. Y = 你, L = Luna.

**Prologue**
- **P-01..P-04** (0 =): the opening cards (§2.1).
- **P-05** (0 =; 6 garden rows kept): Y "刚才是你回的铃吗？" L: Luna #1 (taps pendant twice); she'll walk to Windchime "顺路". **Lie #1.**

**Windchime**
- **H-01** (7 =; `openingMet` override at [4]): Gran walks the wrong way.
  - Skye [3] "古铃一停，镇上的猫就开始忘回家的路。"
  - L [4] "……我也去。顺路。"
- **H-02** (0 =).
- **H-03** (4 =; ring at c1):
  - Alder [0] "铃不会撒谎"
  - Y [1]: two notes, like the garden bell
  - Alder [2]: the §1.7 fix
  - L [3] "……当心。雾聚过来了。"
- **H-04** (3 → 4; plays after the fight):
  - L [0] "听……铃响了。"
  - Y [1] "你怎么知道要等它响完再答？"
  - L [2] "……猜的。修铃的猫，耳朵好。" **(lie #2)**
  - Y [3] *(new)* "阿婆还在找回家的路……我们回去看看她。" (Skye stayed with Gran at H-01[5]; Gran gets home only with the melody at H-05)
- **H-05** (7 =):
  - Skye [0]: Gran is home.
  - Y [1]: the §1.7 fix.
  - Alder [2] "你的小铃在往北边颤。铃往哪儿颤，哪儿就有铃在叫它——北边是眠根林。……还有，潮音洞里有东西在学铃声。"
  - Y [3] "那就去问问那座古铃。"
  - L [4] "……去眠根林。"
  - Alder [5]: the map, plus "阿婆家门铃的铃舌也被雾卷走了，我慢慢找。"
  - Skye [6] "我也去！路我来画。"

**Rootsleep**
- **R-01** (5 =): Fern's named plants. Y [4]: You #3 (doesn't know why).
- **R-02** (4 =): Rowan "路会转，根不会。" L [3] "……要是又走散了，就摇一下。我听得见。"
- **R-03** (3 → 4): Y [2] is the §1.7 fix. L [3] *(new)* "以前也有只猫，摇一下，我就回一声。"
- **R-04** (6 =):
  - Y [0]: the kitten
  - Rowan [1] "你的铃又在颤——朝着千灯城。"
  - Y [2] "怎么这么多地方同时出事？"
  - L [3]: her slip
  - Y [4] "你好像什么都知道。……先去千灯城吧。" (Luna's silence is a tell)
  - Fern [5]: the seed

**Lantern City**
- **forge:E-01** (5 =): Pip "快看快看！" Ember [2] is the §1.7 fix plus "哼。七年前也这样。"
- **forge:E-02** (3 =): Pip holds the light on the mist.
- **forge:E-03** (3 → 4): Ember [3] *(new)* "当年有只猫提着一盏铃一样亮的灯，把影子全叫了回来。我记得那光，记不得那张脸。"
- **forge:E-04** (7 =):
  - Ember [3] "那只猫离城前在月镜书库借过书，借阅簿上该有名字。"
  - Y [4]: the §1.7 fix
  - L [5] / Pip [6]: the lantern gift

**Skyspine**
- **S-01** (4 =): Finn "我能行！" Luna is afraid of heights. Wren [2] is the §1.7 fix.
- **S-02** (3 → 4):
  - Wren [0]: Wren #1.
  - Finn [1]: the §1.7 fix
  - Y [2] "先飞过去看看——慢慢来。"
  - Finn [3] *(new)*: Finn #2.
  - The choice follows the dialogue, as now.
- **S-03** (4 =; notes at c2; afterOps at [3]): L [2] she heard your ring and knew you were alive. Wren [3] "风路安全了。……远帆，下次你挑风。"
- **S-04** (5 =; choiceAt 3; pendant at 0,1,3,4): the two cans. [1] gets the EN fix. Responses stay 2 lines with the ZH fixed. In every response [4] Luna taps her pendant twice; it makes no sound (nothing is calling it; see the §2.2 audibility rule). The `search` response adds the ambiguous clue "……它很挑。"
- **S-05** (4 =):
  - Y [0] "我的同伴在外面等……千灯城的烬婆说，那只猫在这里借过书？" (no name in front of Ivy)
  - Ivy [1] answers the player's question from the ledger: "七个冬天前，两只猫借了同一本封印旧谱……前些天，又有只披斗篷的猫借了它。"
  - Y [2]: the §1.7 fix
  - Ivy [3] "进来吧。"

**Moonmirror**
- **M-01** (4 =): Quill's mirror line. Y [2] gains a tell, whispered: "你干嘛把兜帽拉起来？……算了。我们想知道上次的事是怎么结束的。" Luna stays hooded and unnamed in front of Ivy until M-03 (M-02[0] becomes "刚才镜子里那两个你，一模一样！"), so Ivy only places her at M-04 when she sees the face and the pendant together.
- **M-02** (4 =; afterOps at [3]): the false Luna "didn't answer the bell".
- **M-03** (10 =; choiceAt 8; portrait c≥2; reveal c<3/c<6; painting untouched):
  - Y [0] "画里的两只猫……是我们吗？"
  - L [1] (lowers her hood) "嗯。……你叫小曦。以前我们一起守星铃。"
  - Y [2] "小曦……那我怎么什么都不记得？"
  - L [3]–[5], ≤40 chars each: the tongue broke; the Devourer; you made yourself the lock.
  - Y [6] "原来那一罐……是给我留的。可我是怎么出来的？"
  - L [7] "……先看记录。" (a deliberate dodge)
  - `hurt` label: 「你为什么一直装作不认识我？」
- **M-04** (10 =; choiceAt 8; override [0]):
  - Ivy [0]: Ivy #3.
  - Y [7] "……好。可是到了星铃那儿，你得把话说完。"
  - `anger` label: 「你为什么不早告诉我？」
  - Book clue "谁松开了锁" de-spoiled.
- **M-05** (5 =): Quill reports five bells. L [4] "……就差最后一座了。" Clue "另一种办法" becomes "旧谱缺了一页".

**Starfall**
- **F-01** (3 =; afterOps [1],[2]; slot-runtime c<1): Flint "路断了就绕". Nova [1] is the §1.7 fix. Y [2].
- **F-02** (2 → 4):
  - Nova [0]: the last bell is behind the Eclipse Wraith.
  - Y [1]: You #4.
  - L [2] *(new)* "芽禾。"
  - Y [3] *(new)* "对！……我怎么会忘？"
- **F-03** (2 → 5), night camp before the Wraith:
  - L [0] "你睡吧，我守着。"
  - Y [1] "你好像一直在等什么。"
  - L [2] *(new)* "等了七个冬天。……等你回家吃罐罐。"
  - Y [3] *(new)* "那明天打完，就回家。"
  - L [4] *(new)* "如果有一天，我做了你不喜欢的选择……" (taps pendant twice) "……没什么。睡吧。"
- **F-04** (2 → 4):
  - Nova [0] "看——第六只铃也亮了！" over the new F-04 cursor-0 card (§2.7 #4); all six ring.
  - Y [1] "暮铃，你的铃坠……自己在响！"
  - L [2] *(new)*: Luna #4.
  - Y [3] *(new)* "这个声音……那天在花园回我铃的，就是它？" (no answer; the player recognises the pitch only now that the pendant rings on its own)
- **F-05** (5 → 6; lantern c0, flash c1):
  - Y [0]: the lantern
  - L [1] "是小栗。……不行，不能再等了。"
  - Y [2] "暮铃！你的笔记……你是故意留给我的？"
  - Y [3]: the exchange text
  - Y [4], reading the second page: "如果你看到这里，别来找我。这次换我替你选。"
  - Y [5] *(new)* "不行。这次谁都不许替我选！"

**Finale**
- **B-01** (14 → 12; drops old [12] and [13]; the fight follows):
  - Y [0]: the notes
  - L [1] "……是。"
  - Y [2] "封印是你松开的？"
  - L [3]: she hooked her half and pulled; you walked out empty.
  - Y [4] "你明明知道大家会忘……"
  - L [5]: both ways need the six bells; only your bell wakes them, because hers is hooked.
  - Y [6] "所以你一路陪着我，是为了这个？"
  - L [7] "一开始是。后来不是了。……刚才你连小栗都忘了。"
  - Y [8] "现在的我也是我。"
  - Y [9] "你松开铃坠，两半一起敲，就能打败它。上次我一个人扛，这次我们两个。"
  - L [10] "上次你也这么说。……星铃已经护住我了，我输不起第二次。" (sets up the shield)
  - Y [11]: the §1.7 fix
  - Shield text moves to the fight UI.
- **B-02** (6 =; release c≥3):
  - Y [0] "把爪子给我。"
  - L [1] "如果你又把我忘了呢？"
  - Y [2] "那我们就再认识一次呀。"
  - L [3]: the §1.7 fix (she lets go)
  - Y [4] "它被挤出来了！六座古铃都在回应。"
  - L [5], her first "！": "这次一起。你摇铃，我来答！" (Luna #6 is its quiet echo at B-04[3]).
- **B-03** (0 =): pattern text names the Devourer "the thief of the call".
- **B-04** (4 → 6; card at c==0; button via `length-1`):
  - Y [0] "暮铃！我想起来了——小栗的歪耳灯，你留的那一罐。"
  - L [1] "你都记得……"
  - Y [2] "以前的、现在的，都记得。七年前，是我先摇的铃。"
  - L [3] "对不起。……这次，你来摇，我来答。可以吗？" (Luna #6, her arc's last step)
  - Y [4] *(new)* "当然可以。以后谁都不替谁选。"
  - L [5] *(new)* "……嗯。我们回家。"

**Epilogue**
- **epilogue:E-01** (0 =).
- **epilogue:E-02** (6 =; choiceAt 4): Luna owns it. [2] "门铃的铃舌被雾卷走了。我会做一个新的。" Responses polished.
- **epilogue:E-03** (4 → 5; overrides at [0],[2]): L [4] *(new)* the two-note answer (§2.1).

### 2.7 Key cinematics (text, plus painted art slots)
1. Opening cards A–C.
2. H-04 echo toast: "它在学你的铃声。等它响完，再答一声。" / "It's copying your bell. Let it finish, then answer."
3. M-03: the painting untouched, the text shortened.
4. F-04/F-05 cards. New F-04 cursor-0 card. This is a text card with the painted `starfall-sixth-bell` slot, mounted from `narrative-host`'s dialogue `onRender` when `openedScene==="starfall:F-04"&&view.cursor===0`, guarded by `root.dataset.sixthBell`, the same pattern as the S-03 `sharedSignal` hook at narrative-host:72. `chapter-cinematics` is not used, because its `play()` needs a pending `cinematic:*` op and F-04 has none; adding one would change F-04's `requires`. The card shows five lit bells on the Starfall horizon, then the sixth lights last, so the player sees it instead of hearing Nova report it. Then the pendant rings alone; the lantern; the notes with the second page.
5. The B-01 → B-02 → B-04 cards.
6. The ending film (`narrative-host` E-02 panel + `starbellEndingFilm`): six region cards, each ending "叮——叮。"
7. E-03: the two-note answer, then the title.

---

## 3. Rewrite scope and plan

### 3.1 Full rewrite vs targeted fixes
- **Full rewrite** (spoken ZH + matching EN): every §0–9 campaign line, label and response; the `engine.mjs` overrides; `title-entry`; the P-05 garden rows; `chapter-cinematics`; `finale-combat` texts; the `narrative-host` film and E-02 panel. Why: these carry the hook, the causality and the climax.
- **Targeted fixes** (§10–13): every §1.2 name, every §1.7 row, every spoiler and every piece of dev-speak. Why: high volume, mostly optional, and a full rewrite would multiply i18n risk.
- **Untouched:** the §14 unreachable alternates, documented as dead. One exception: name-only renames in every dead §14 source that test 10 scans (`forge-combat-runtime.mjs`, `combat-rules.mjs`, `resonance-cinematic.mjs`, the dead `side-adventures` memories, the `game.js:1476/1520` forge help), so test 10 needs no allowlist. Wording is not otherwise rewritten.

### 3.2 Writer chunks
Rules for every chunk:
- §0 applies.
- ≤40 ZH chars per line (hard cap 60).
- EN is natural and carries the same facts.
- No Luna "！" before B-02[5].
- No new emoji.
- Index hooks (per-scene notes in §2.6) keep their meaning.

| # | Scenes and sources | Tone | Line changes |
|---|---|---|---|
| 1 | **Opening + Windchime:** `title-entry`, `sunlit-garden` prologue rows, `npc-world`, H-01..H-05, the H-01[4] override, `harbor-presentation` (铃舌兽), harbour discoveries, the echo toast, Mockingtongue copy, talent-card copy | wonder → unease | H-04 3→4 |
| 2 | **Rootsleep + Lantern City:** R-01..R-04, forge E-01..E-04, puzzles, ceremonies, storyEcho, Book clues, forge Catdex; all 千灯城/剪影兽 renames (incl. `forge-combat-runtime`, `game.js:1476,1520`, `ui.js:1333,2365`, `raising.js:98`, `book-recipes:8`) | warm with small chills | R-03 3→4, forge:E-03 3→4 |
| 3 | **Skyspine + Moonmirror:** S-01..S-05, M-01..M-05, sky-flight records, lookout, library archive and ledger cards (SCRIPT:1754/1762/1888), the M-04[0] override, M-03/M-04 labels | wind and humour → quiet reveal | S-02 3→4 |
| 4 | **Starfall + Finale + Epilogue:** F-01..F-05, B-01..B-04, epilogue E-01..E-03, E-03 overrides, `chapter-cinematics`, `finale-combat`, `narrative-host` film and E-02 panel, key-exchange, the F-04 Catdex line (`ui.js:2371`, SCRIPT:2227), SCRIPT:2234/2272/2351/2554/2589 | dread → tenderness → defiance → release | F-02 2→4, F-03 2→5, F-04 2→4, F-05 5→6, B-01 14→12, B-04 4→6, epilogue:E-03 4→5 |
| 5 | **§10–13 pass:** every §1.7 side row, home-conversations (小曦 title gate, the S-04 `search` EN line), homeLetters, gallery, Catdex, Book, objectives, toasts; `data.js` (Alder 修铃匠), `world.js`, `garden-exploration` (栖蓝), side-adventures, world-bridge, skills, i18n keys; 白笺 (labels only); Chestnut→Pip; VIP strings (小星铃评价, 铃纹, 铃音, 铃谱); the 8 vignettes (§4.3) | cosy, letter-like | none |

### 3.3 Line counts and migration (narrativeRevision 5)
**Changed scenes:** H-04, forest:R-03, forge:E-03, sky:S-02, F-02, F-03, F-04, F-05, B-01, B-04, epilogue:E-03. All other scenes keep their count.

**`campaign.mjs`:** add `narrativeRevision:5` and `narrativeRevisedScenes:[those 11 ids]`. `openingRevision`, `runtimeRevision`, `storyRevision` and `eventTimingRevision` stay unchanged, so the opening migration does not re-fire.

**`engine.mjs`,** before `validate()`. The existing 4-block becomes `if(data.narrativeRevision>=4&&(s.narrativeRevision|0)<4){…same body…;s.narrativeRevision=4}`, followed by:
```
if(data.narrativeRevision>=5&&(s.narrativeRevision|0)<5){
 if(s.completed.length>=data.scenes.length)s.cursor=byId[s.scene]?.lines.length??s.cursor;
 else if((data.narrativeRevisedScenes||[]).includes(s.scene))s.cursor=0;
 s.narrativeRevision=5;}
```

**What this preserves:**
- Evidence, choices, trust and `completed` are kept.
- A save in the middle of a revised scene replays that scene from line 0.
- An ended save stays ended.
- No choices are added.

---

## 4. Gameplay design (all visible within 10 minutes)

### 4.1 铃纹 Bell Talents: "暮铃给小铃调音 / Luna tunes your bell"
**Story tie.** The first picker opens with 你: "你好像很熟悉这只铃？" Luna: "修铃的猫，都这样。" That is a reveal tell at 6:00. Each card carries one Luna line that stays ambiguous until M-03, e.g. 清音: "好铃都是这么调的，亮一点，远一点。" / "Good bells are tuned like this. A little brighter, a little farther." After M-03 the cards switch to first-person lines ("做这只铃的时候，我特意让它响得亮一点。").

**Rules**
- **Points:** protagonist level − 1, plus bought extras (§4.3).
- **Offer:** in each path, the next unpicked talent whose gate ≤ level. At most 3 cards; picks within a path go in order.
- **Gates:** T1 Lv2, T2 Lv3, T3 Lv5, T4 Lv7. There are 12 talents for about 8+2 points, so builds differ.
- **Respec:** free at the garden wish altar (重排铃纹).
- **Scope:** affects only the protagonist's field pair (FIELD_CAP 2).
- **Trigger, robust to every XP path:**
  - XP arrives through `State.addXp` (`state.js:152`), reached from regional-combat:567, game.js:1829 and forge-combat-runtime:328.
  - Rather than hooking each of those, after every result card and on region-map entry the game compares protagonist level with `S.vipBellTalents.seen`. If the level is higher, it queues one picker per level gained.
  - Old saves get an "铃纹 +N" badge instead of a stack of modals.

| Path | T1 Lv2 | T2 Lv3 | T3 Lv5 | T4 Lv7 |
|---|---|---|---|---|
| **回铃 Answer** | **清音 Clear Note:** echo +10 extra ult (20 total); perfect echo deals 6% enemy max HP (was 3%); in fights without chimes, every 4th hit +8 ult | **余韵 Lingering Ring:** the guardian takes +20% damage for 3 s after an echo | **连响 Quick Chord:** chord after 2 chained echoes (was 3); chord ult +70 (was 100) | **回响反击 Echo Riposte:** a perfect echo also deals 12% max HP and stuns 1.2 s; 10 s cooldown |
| **护铃 Ward** | **铃罩 Bell Shroud:** after an echo or dodge, both field cats get a 12% max-HP shield for 3 s; 6 s cooldown | **稳音 Steady Ear:** echo window +50 ms, late side only (`r.bellWiden`) | **守铃 Bellwatch:** once per cat per battle, a KO leaves 1 HP plus 1.5 s invulnerability | **抚音 Soothing Peal:** each echo heals both field cats 5% |
| **合铃 Harmony** | **双声 Two Voices:** companion talents fire twice per battle (was once); Luna's next attack after an echo +40% | **同频 In Tune:** both cats deal +12% while both are above 50% HP | **合鸣 Chorus:** a chord re-fires the partner's talent (ignoring its use count) and heals the pair 10% | **双铃一心 One Heart:** the first partner KO each battle revives at 30% |

**Feel check.** Clear Note roughly doubles ult gain, about one extra ultimate per guardian fight. Bell Shroud absorbs about one hit every 6 s. All values are constants in `bell-talents.mjs`.

### 4.2 New optional boss: 学舌兽 / Mockingtongue (id `tidecave`), Windchime tide cave 潮音洞
**Story.** The Devourer's first thief. It learned the call and lures cats into the cave. The fight teaches, in play, that only the *true* answer works. It is optional and never gates the arc.

**Entry**
- Uses the existing optional-boss route: `world-runtime.mjs:444` menu, `:752` star marker, `:593` travel.
- Config: `region:"harbor"`, `optional:true`, `ending:false`.
- Point: harbour path vertex [.837,.61]. Check for collisions in `world-exploration.mjs`; fallback [.80,.682].
- Opens after melody:harbor when no cargo is carried, about 9:00–9:30.
- As built it reuses the harbour Belltongue Beast art unchanged (see §4.6); nothing is drawn in code.

**Mechanic: the counterfeit call**
- On a decoy cast, a lower-pitched chime (rate .84) rings **250 ms** before the true chime (350 ms in assist mode). The Starbell button reads 假铃 / Fake until just before the true chime; no effect is drawn.
- **Judging rule:** a tap earlier than `trueChime − 100 ms` has "answered the counterfeit". It is a miss, and in P2–P3 it also adds a Stolen Note.
- **Early tolerance on decoy casts is capped at 100 ms in every mode.** Assist and `bellWiden` widen only the late side.
- **What this does:** timing the decoy's ring lands at −250 or −350 ms, always a miss with ≥150 ms margin. Waiting for the gold ring is judged normally.
- **What it does not do:** a slow reaction to the decoy's *sound* that lands within 100 ms of the true chime still counts as a hit. That player effectively waited, which is intended.

**Phases (by HP)**
- **P1, 100–60%:** a decoy every 3rd cast. One-time toast (must fit the single-line battle ticker): "它在学铃：「假铃」别答，等下一声" / "It mimics! Skip Fake chimes."
- **P2, 60–25%:** a decoy every 2nd cast. Each miss adds a **学舌 / Stolen Note** stack (+10% boss damage, max 3), and each perfect echo removes one. The HUD shows "学舌 ×n".
- **P3, <25%:** a decoy on every cast, period ×0.75, plus the `buildMasteryPattern` corridor (not built: see §4.6).

**Counterplay:** the button's Fake label and the lower pitch. Auto mode still dodges lanes. Ward B1/B2, Pip's shield and the A4 stun all help.

**Foreshadowing:** Alder at H-05[2]; the marker appears after H-05; the harbour compass trembles toward it once.

**Data (every id-keyed map; test 7 enforces it)**
- `REGIONAL_BOSSES.tidecave{name:["学舌兽","Mockingtongue"],region:"harbor",point,optional:true,ending:false,reward:[70,4,50]}`. Same order as mastery's [150,8,90]; index 2 is XP.
- `GUARDIAN_BALANCE.tidecave{hp:1.9,attack:.95,first:1.6,period:5.2,shot:3.2,hazard:.11}`.
- `guardianProfile`: chapterLevel 2, solo .62, casual 1.15, pressure solo .09 / duo .06.
- Floor 2; `bossTemplates.tidecave="shell"`; a `showLibraryResult` title; `bellRating(b,"tidecave")`.

**Reward and XP math**
- `xpToNext(L)=20+8L²`, so Lv1→2 needs 28 XP and Lv2→3 needs 52.
- The H-04 win (35 XP) reaches Lv2 with 7 left over.
- Mockingtongue's 50 XP brings that to 57 ≥ 52, so **Lv3 is guaranteed on the first clear** (about 11:00), giving the second pick.
- The first clear also grants vignette #1 free and +2 chimes.

### 4.3 VIP reward loop: 铃音 Chimes → 铃谱 Bell Score
**Step 0: storage.** Guardian bests move out of device-wide `starbell_vip_bells_v1` and into `S.vipGuardianBells`, copying `vip-wayfinding.mjs`'s puzzle pattern:
- LEGACY moves to CLAIM `starbell_vip_bells_claim_v1` as `{save:saveId|null,bells}`, earmarked to the active save (or else the most recently saved one).
- `best()` merges the claim into the matching save and deletes it after a successful `State.save()`.
- `ui.js:2769` reads the save.
- This lives in the pure module `js/resonance/vip-chimes.mjs`.

**Earn**
- Only an *improvement* in a source's best bells pays, so nothing pays twice.
- Sources: `guardian:<id>` (via `bellRating(b,f.bossId||f.region)`) and `puzzle:<op>` (whatever `rateSpatial` rates). The ledger is `S.vipChimes.credited`.
- Existing bests pay once, retroactively.
- Mockingtongue's first clear pays +2.

**Economy**

| | Chimes |
|---|---|
| **Supply:** 7 distinct guardian keys (harbor, forest, forge, sky, library, starfall, mastery; the optional forest/sky bosses share their story fight's id, so they pay nothing extra once that id is three-belled) ×3 = 21; Mockingtongue 3+2 = 5; 3 rated puzzles (moonleaf-crossing, moonleaf-loop, shadow-bridge) ×3 = 9 | 35 |
| **Sinks:** 7 paid vignettes ×3 = 21 (#1 is free); extra talent points 4 + 7 = 11 | 32 (3 spare) |
| **By ~11 min:** harbour guardian ≤3 + Mockingtongue ≤5 (harbour has no rated puzzle today) | ≤8 |

- A completionist who three-bells everything buys every sink.
- A typical mainline player averages about 2.3 bells × 11 sources ≈ 25, plus the +2, which buys all 7 paid vignettes and the first extra point (25).

**Spend** (Book VIP tab **铃谱 / Bell Score**, also reachable from the garden altar)
1. **旧日回声 / Echoes of Before:** 8 vignettes at 3 chimes each. Each is a text card (its painted `echo-<id>` slot shows once filled) with 4–6 bilingual lines from the Bellkeeper's and Luna's past, gated by region reached. **No spoilers before M-03:** until M-03 completes, unlocked vignettes show "两只猫 / two cats" with no names and nothing tying either cat to the player; names, the Bellkeeper role and the full captions appear after M-03 (the same switch as the talent lines). #5 is gated to M-03 because it pays off the S-04 can.
   - #1 第一只铃 (free from Mockingtongue)
   - #2 潮音洞的约定
   - #3 根桥下的午睡
   - #4 千灯夜
   - #5 月牙岩上的两罐 (after M-03)
   - #6 借阅簿上的两个名字 (after M-04)
   - #7 坠星那晚 (after F-05)
   - #8 铃舌 (after B-04)
2. **Extra 铃纹 points:** 4 chimes, then 7; max 2.

A "+N 铃音" badge on 铃谱 appears with the first credit, at about 5:45.

### 4.4 First 10 minutes
| Time | Beat |
|---|---|
| 0:10–0:50 | Cards A–C: the tongueless Star Bell, the little bell, ring → two notes (hook) |
| ~1:40 | P-05: Luna's "……风吹的吧" |
| 2:00 | H-01: Gran forgets her way home (stakes) |
| 2:45 | H-03: the bell answers |
| 3:30–5:30 | H-04: Belltongue Beast; echo tutorial; Luna's "猜的" |
| 5:45 | Bell rating saved to the slot; first chimes; 铃谱 badge |
| 6:00 | Lv2: first talent pick ("你好像很熟悉这只铃？") |
| 7:00–9:00 | H-05: bell compass; tide-cave hint; tongueless doorbell; melody restored |
| 9:00 | Mockingtongue marker; compass trembles |
| 9:30–11:00 | Mockingtongue (decoys) → vignette #1, +2 chimes, Lv3 (second pick) |

### 4.5 Save fields
All are created lazily on the save object `S`, so a new game resets them. They are written through `State.save()` with rollback, never through story transactions.
- `S.vipGuardianBells{[id]:1|2|3}`
- `S.vipChimes{v:1,bal,total,credited:{},memories:[],extra:0}`
- `S.vipBellTalents{v:1,picks:[],seen:1,respecs:0}`: invalid ids are dropped; a pick whose gate fails is refunded.
- `S.interactions["regional-boss:tidecave"]` (existing `bossKey` semantics)
- `S.resonance.narrativeRevision=5`
- Device keys: `starbell_vip_bells_v1` (legacy, removed after the claim) and `starbell_vip_bells_claim_v1`


### 4.6 As built: where the code differs from §4.1–4.5
- **A4 Echo Riposte** staggers (the guardian's next cast slips 1.2 s) instead of stunning; regional guardians have no stun state.
- **B1 Bell Shroud** fires after an echo only, since dodges have no event hook in the regional fight. It gives both field cats the game's existing 3 s barrier ward (which cuts incoming hits) rather than a 12% max-HP shield.
- **H1 Two Voices**: the +40% applies to the next direct hit by either field cat, not only Luna's, because Luna is not always in the party.
- **Mockingtongue** reuses the harbour Belltongue Beast art with its own name, clue, decoy chime and victory note. Phase 3 speeds casts (×0.75) but has no mastery corridor, and the harbour compass does not tremble toward it. It opens after melody:harbor (the existing optional-boss rule). Its marker sits on the open road at [.66,.46]: [.837,.61] holds the Gran pennant discovery, and the fallback [.80,.682] crowded it and a cache in play. Stolen Notes show as notices ("学舌 ×n"), not as a HUD counter.
- **Bell compass** and the dev-only `stagingShots` were not changed.
- **Garden altar**: the garden has no wish altar, so 铃谱 is reached from the Book tab and from a new garden-guide row. Respec (重排铃纹) is free in 铃谱 and needs two taps.
- **Talent queue**: one picker shows every unspent point instead of one modal per level; "以后再选" keeps them, and 铃谱 has "现在选铃纹". A save without talent data starts at `seen:1`, so an old Lv6 save gets one picker with 5 points instead of a badge. The picker waits while the Book reports it can't open (dialogue, ceremonies, slot manager) and closes on a save switch or Escape.
- **Two Voices** spaces a companion talent's second use at least 8 s after the first. **Chorus** makes companion talents usable again rather than firing them at once; the card says so.
- **Bellwatch / One Heart** also clear the cat's status effects, and the casual pressure drain skips a cat while it is invulnerable, so the 1 HP save holds.
- **Badge**: the 铃谱 tab shows "+N 铃音" for chimes earned since it was last opened (`S.vipChimes.seen`).
- **Vignettes**: #1 is only Mockingtongue's gift (never sold), so the free unlock can't be wasted. #1–#4 have anonymous lines until M-03, #5–#8 open only after M-03. The lines avoid two later reveals: B-04's tongue halves appear only in #8, and the ledger in #6 holds two drawn bells, not names, which matches Ivy's M-04 lines and the "No name yet" caption.

---

### 4.7 铃音调式 Bell Tones (`js/resonance/bell-tones.mjs`)
- Each guardian beaten (best ≥1 bell in `vipGuardianBells`) gives its land's tone: Belltongue Beast → 潮音 Tide, Mockingtongue → 镜音 Mirror, Ancient Root Beast → 根音 Root, Shadow Beast → 灯音 Lantern, Riftwind Wyrm → 风音 Gale, Mirror/Eclipse Wraith or the Orbital Master Trial → 星音 Star.
- On the guardian prep card the player equips 2 tones (3 from protagonist level 5). Until the player first changes the loadout, the first owned tones are equipped. Tones act only in guardian fights and only change what a landed Starbell echo does:
  - Tide: a perfect echo heals both cats 6%.
  - Mirror: landing the true chime of a decoy cast gives +1 toward the Starbell Chord and +8 ultimate (only the Mockingtongue and Mimic Choir trials have Fake chimes).
  - Root: each echo delays the guardian's next cast by 0.8 s.
  - Lantern: after an echo, the next 3 non-DoT hits on the guardian deal +25%.
  - Gale: an echo resets the dodge cooldown.
  - Star: every 3rd echo in a row also deals 5% of the guardian's HP (not +ult: the 3rd echo already fills the ultimate through the Chord).
- Chords show as ??? until they first sound, then stay in `vipTones.chords`: 深根 Deep Roots (Tide+Root, Root's delay doubles while both cats are above half HP); 灯随风 Windlit (Lantern+Gale, a dodge during Lantern refreshes it to 3 hits, once per echo); 回声镜 Echo Mirror (Mirror+Star, a skipped Fake counts toward Star's run).
- Save: `State.S.vipTones={v:1,equip,chords,touched}`; per-fight state on `b.regionalCombat.tones`. Test: `scripts/test-vip-starbell-tones.mjs`.

### 4.8 守卫试炼 Guardian Trials (`js/resonance/guardian-trials.mjs`, Book tab 铃谱)
- A guardian already beaten reopens as a Trial: the same fight with one rule, rotating daily by local date and guardian; any rule cleared before can be picked again.
- Rules: 急铃 Swift Bells (judged echo window −25%, latency pad kept; casts 15% faster); 裂铃合唱 Cracked Chorus (every second cast is a cracked bell); 学舌合唱 Mimic Choir (a 假铃 Fake chime before every cast); 独行 No Ally (no regional support call).
- Results use the normal 1–3 bell rating. Bests per guardian+rule live in `State.S.vipTrials`, never in `vipGuardianBells`. Trials pay no coins, fish, XP, boss flags or story evidence; they pay 1 铃音 per bell via `bonusChimes("trial:<guardian>:<rule>:<YYYY-MM-DD>")`, so each day pays again. A 3-bell clear earns one 试炼印 Trial Seal per guardian+rule per day.
- Spending seals: under the seal count, 用 1 枚试炼印换 3 铃音 / Trade 1 Trial Seal for 3 chimes (the price of one Echo of Before; disabled at 0 seals). `tradeSeal` pays through `bonusChimes("seal:<n>",3)` with `n` = `S.vipTrials.traded` (a key already in the ledger is skipped), so it is the normal chime path; a failed save returns the seal and the chimes, with a toast. Seals never go below zero.
- Start: world map → 星月之书 → 铃谱 → 守卫试炼 → 挑战. Test: `scripts/test-vip-starbell-trials.mjs`.
- Trials ↔ Requests: under the seal count, 相关委托 / Related request lists the "Finish a Trial" request (once its land is reached) with its giver, goal and state (还没完成试炼 / 可以领取 · 2 铃音 / 已领取), and a 44 px text button 打开委托 / Open Requests that switches the Book to 委托 and scrolls to that card. In 委托, that card has 打开守卫试炼 / Open Guardian Trials, which switches to 铃谱 and scrolls to this section. Both go through `ResonanceBook.select(tab)`.

### 4.9 六地委托 Six-Land Requests and 来信 Letters (`js/resonance/land-requests.mjs`, Book tab 委托)
- Each land's residents ask things the save already proves: 26 requests (Windchime 6, Rootsleep 5, Lantern City 4, Skyspine 4, Moonmirror 4, Starfall 3), shown once the story reaches the land; unreached lands are only counted, never named. Windchime's list opens with the two minute-10 duel goals.
- Goals: guardian bells only for refightable fights (forest, sky at 3 bells; `tidecave`, `mastery` won), map discoveries (`resonanceExploration.interactions`), chats (`resonance.ambientDone`), an Echo of Before (`vipChimes.memories`), and Ring Back duel records read from `State.S.vipDuels` (written by `duel-integration.mjs` `recordDuel`):
  - a won wild-cat duel in each land (`vipDuels.wild[region]`; Windchime's is "in the square"; Starfall's `starfall-friends` asks for 3 and replaces the old global `catchCount` ≥ 8, keeping its id so an old claim stays claimed);
  - 3 bells in a Windchime duel (best `vipDuels.bells` over `wild:harbor:<tier>`, `guardian:harbor` and `guardian:tidecave`; the opening echo does not count), the stand-in for "ring back three times without a miss";
  - the Mockingtongue won without ringing a fake note (`vipDuels.clean["guardian:tidecave"]`);
  - Rowan's "Finish a Trial" (any valid best in `State.S.vipTrials.best`).
  Missing or junk `vipDuels`/`vipTrials` read as not done, and reading never writes.
- A claim pays 1–3 铃音 once via `bonusChimes("request:<id>",n)` (50 total), stored in `State.S.vipRequests={v:1,claimed,read}`; a failed save rolls both back.
- A letter (5 lines from that land's people) needs every claim in that land and the land's last chapter scene; facts stop at that chapter. After the ending, 六地记得你 / What the six lands remember collects the earned letters.
- The Book tab shows 新/New while something can be claimed or a letter is unread. Letter header art slots `letter-<region>` in `vip-art-slots.mjs` stay empty until painted. Test: `scripts/test-vip-starbell-requests.mjs`.

## 5. Implementation plan

### 5.1 Files (under `src/vip-starbell/game/js/`)
| File | Change |
|---|---|
| `resonance/campaign.mjs` | Chunks 1–4; the 11 line changes; `narrativeRevision:5`, `narrativeRevisedScenes`; labels; S-04 title |
| `resonance/engine.mjs` | Migration blocks (§3.3); override texts |
| `resonance/title-entry.mjs` | Cards A–C as text cards with painted art slots; keep the P-01..P-04 0-line guard and the `old-opening-data` abort |
| `resonance/regional-bosses.mjs` | Add `tidecave` to every map |
| `resonance/regional-combat.mjs` | (1) In the slice, property access only (`b.bellTalents?.x`, `r.bellWiden`, `x.decoy`/`x.decoyAt`): decoy judging in `echoJudge` (:290–308), talent ult/perfect/chord/riposte, Stolen Note via `paintHud`. (2) Tick :400: decoy cadence per phase. (3) `bellRating` → `vip-chimes`. (4) Battle start: `b.bellTalents=talentEffects(S.vipBellTalents)`. (5) Frame site :467: B1, B3, C2, C4, Luna +40%. (6) Mockingtongue body and result title. |
| `resonance/companion-talents.mjs` | `used` Set → count Map; limit is `b.bellTalents?.talentUses`, else 1 |
| new `resonance/bell-talents.mjs`, `resonance/vip-chimes.mjs` | Pure modules. bell-talents: `TALENTS`, `offers`, `talentEffects`, `pick`, `respec`, `pendingPicks(level,seen)`. vip-chimes: claim, `best`, `credit`, `spend`, vignette metadata |
| `resonance/resonance-book.mjs` | 铃谱 tab, talent panel, badge, picker queue |
| `ui.js` | :2769 reads the save; :1333 赤炉锻造台 → 千灯工坊 / "Lantern workshop"; :2365 → 千灯城, 熔炉机械守卫/Furnace Guardian → 剪影兽, and the Catdex body is rewritten (§1.2 #8); :2371 Catdex line (§1.7) |
| `harbor-presentation`, `chapter-cinematics`, `finale-combat`, `narrative-host`, `forge-combat-runtime`, `game.js` | Chunk text and renames; keep every index hook; `narrative-host` also gets the F-04 cursor-0 sixth-bell card hook (§2.7 #4) |
| Chunk 2 and 5 files (§3.2), including the §1.7 side-text holders `garden-trust` (SCRIPT:2893/2929), `regional-keepsake-talents` (4151), `library-mechanisms` (1888), `adventure-play` (3324/3363–3369/4066) and `world-mechanisms` (the recalibrate row, SCRIPT:4040; the route hint, SCRIPT:3828, is `world-runtime.mjs:442`), plus `combat-rules`, `forge-presentation`, `resonance-cinematic`, CSS comments, `asset-manifest.json` (labels only) | Renames and text; each ZH i18n key changes with its source |

**Index hooks to preserve:** the per-scene notes in §2.6 (c-indices, afterOps, choiceAt, overrides), plus `library-reveal` M-04 c<2.

### 5.2 Tests (`scripts/test-vip-starbell-echo.mjs`; markers, slicing and function names kept)
1. **Decoy judging.**
   - On a decoy cast, −250 ms (normal) and −350 ms (assist + `bellWiden` 50) are misses.
   - −120 ms is a miss on a decoy cast but a hit on a normal cast.
   - −60 ms and +100 ms are hits.
2. **`r.bellWiden=50`:** GOOD+LATE+45 ms hits with it and misses without it.
3. **Talent effects.** `b.bellTalents` changes ult, damage and chord, and the slice still evaluates with the existing env and no new free identifiers.
4. **Talents module:** gates, in-path order, the 3-card offer, `pendingPicks` for multi-level jumps, respec refunds, invalid-id drop, and the cap of 2 extras.
5. **Guardian-bell claim:** legacy → claim → merged only into the matching save → deleted after save. Other saves are untouched.
6. **Chimes ledger:** credits only on improvement and never twice; retroactive credit happens once; a short balance can't spend; vignette gates hold; before M-03 every vignette text contains no cast name and no 守铃者/Bellkeeper/小曦.
7. **Boss maps:** every `REGIONAL_BOSSES` id appears in every id-keyed map, and `guardianProfile` HP is finite for each.
8. **Campaign integrity:**
   - response length = `lines.length − choiceAt`;
   - P-01..P-04 have 0 lines;
   - scene and choice ids equal the pinned lists;
   - per-index speakers of unchanged scenes equal a pinned snapshot;
   - the `narrative-host` source contains the F-04 cursor-0 hook guarded by `dataset.sixthBell`.
9. **Migration:** rev-4 fixtures (mid-B-01 c13, mid-F-03 c1, ended E-03 c4, mid-H-05, pre-4) pass `makeEngine`/`validate` and follow the cursor rule.
10. **Hygiene:** no string literal in game sources, i18n or `assets/cinematics/asset-manifest.json` contains (Latin terms matched case-insensitively) 白羽, 白栞, 绮岚, 赤炉, Emberforge, 铃光兽, "belllight beast", 熔炉机械守卫, 熔炉守卫, 罐罐罐, 一个猫, Chestnut, 交叉验证, 独立可玩 or 接口. Comments are stripped before matching; the three comments (`css/forge-combat.css:1`, `css/resonance-canonical-world.css:83` and `forge-presentation.mjs:2`, all "Emberforge") are fixed anyway.
11. **Pins:** every §0.5 pin is present.
12. **Cache-busters:** a pinned table of (module, old token) pairs taken from §5.3; no specifier under `src/vip-starbell/game` still carries one of them. Every specifier for an edited module carries a `?v=`. Every `.mjs` module's number of distinct URLs equals its count on `main`, pinned from a table computed from `main`. The 15 two-URL modules in §5.3 have 2 each, modules with no loader have 0, and the new `bell-talents` and `vip-chimes` have 1 each. Classic scripts and CSS are excluded, because each page loads its own copy and there is no shared instance to preserve. For those, the test only requires that each edited file's specifier changed. Both `asset-manifest.json` fetches carry `?v=`.

### 5.3 Cache-busters
**Rule.**
- Every file whose bytes change gets a new `?v=` in every specifier that loads it.
- The change propagates. An importer whose specifier changed has itself changed, so its own importers get a new token too, up to `index.html`.
- **Module identity is preserved** (ES modules; classic scripts and CSS on separate pages just get `story5-20261220`). Each distinct old URL of a module maps to its own distinct new URL. A module loaded under two URLs today keeps two instances, and a module with one URL keeps one. The bump must not merge or split instances.
- New tokens:
  - the most-used old URL gets `story5-20261220`;
  - a second old URL, including a bare specifier, gets `story5-20261220-b`;
  - on a tie, the tokened URL gets `story5-20261220` and the bare one gets `-b`;
  - `regional-combat` keeps its named pair, `vip-echo-1` → `vip-echo-2` and `player-acceptance-20261128-r1` → `-r2`, with import order unchanged.

**Two-URL modules today** (edited, so both URLs change): `campaign`, `engine`, `regional-bosses`, `regional-combat`, `finale-combat`, `side-adventures`, `resonance-cinematic`, `garden-trust`, `world-mechanisms`, `library-mechanisms`, `dialogue-ui`. Four more have two URLs but are not edited, so they are untouched: `portrait-map`, `canon22-spatial`, `canon22-mirror` and `battle-hud`.

**Edited modules and their importers today** (importers: old token):
- `campaign`: chapter-cinematics, developer-preview, home-conversations, narrative-host, npc-world, slot-runtime, world-bridge, world-exploration, world-runtime (`guardian-jump-20261129`); finale-combat (bare → `-b`).
- `engine`: slot-runtime (`garden-trust-20261129`); developer-preview (bare → `-b`).
- `regional-bosses`: library-mechanisms, world-exploration, world-runtime (`guardian-jump-20261129`); regional-combat (`chapter-pressure-20261129` → `-b`).
- `finale-combat`: integration-entry (`hp-resonance-20261129`); resonance-book (bare → `-b`).
- `side-adventures`: adventure-play, regional-discoveries, world-bridge (`work-closure-20261127-r3`); home-conversations (bare → `-b`).
- `resonance-cinematic`: bare in `cinematic-preview.html` and `resonance-cinematic-host.mjs:3` (2 importers), which gets `story5-20261220`; chapter-cinematics `narrative-continuity-20261128-r1` gets `-b`.
- `garden-trust`: engine, npc-world (bare); home-conversations (`private-replies-20261129` → `-b`).
- `world-mechanisms`: world-runtime (`player-acceptance-20261128-r2`); harbor-presentation (bare → `-b`).
- `library-mechanisms`: regional-combat, world-bridge, world-exploration, world-runtime (`boss-dialogue-assets-20261129`); world-mechanisms (`player-acceptance-20261128-r2` → `-b`).
- `dialogue-ui` (propagated, via `sky-lookout`): narrative-host, npc-world (`live-portrait-readiness-20261129`); world-runtime (`boss-dialogue-assets-20261129` → `-b`).
- `companion-talents`: adventure-play, narrative-host, regional-combat, resonance-book (all bare, one URL).
- `regional-keepsake-talents`: adventure-play, regional-combat, resonance-book (`work-closure-20261127-r3`).
- `adventure-play`: narrative-host, resonance-book (`regional-depth-20261127`).
- `harbor-presentation`, `forge-presentation` (bare), `vip-wayfinding` (`vip-p4-1`): world-runtime.
- `book-recipes`: resonance-book (bare).
- Imported by integration-entry:
  - `title-entry`, `chapter-cinematics`, `narrative-host` (`vip-p2-1`);
  - `forge-combat-runtime`, `world-runtime` (`vip-p4-1`);
  - `resonance-book` (`work-closure-20261127-r3`);
  - `story-gallery` (`gallery-continuous-20261129`);
  - `ambient-play` (`garden-trust-20261129`);
  - `npc-world` (`durable-garden-invites-20261129`);
  - `developer-preview` (`guardian-jump-20261129`).
- `home-conversations`: npc-world (`private-replies-20261129`).
- `sky-lookout`: dialogue-ui (`boss-dialogue-assets-20261129`).
- `library-reveal`, `key-exchange`: narrative-host (`narrative-continuity-20261128-r1`, `homecoming-20261128`).
- `regional-discoveries`: resonance-book, world-bridge, world-runtime (`work-closure-20261127-r3`).
- `world-bridge`: world-runtime (`vip-p2-1`).
- `slot-runtime`: chapter-cinematics, narrative-host, title-entry, world-bridge (`vip-p2-1`).
- `world-exploration`: slot-runtime, world-bridge, world-runtime (`vip-p2-1`).
- `sky-flight`: world-bridge, world-exploration, world-runtime (`starbell-release-quality-r2-20261127`).
- New `bell-talents` and `vip-chimes` start with `?v=story5-20261220` in every importer, so each has exactly 1 URL. Both are added to test 12's pinned table with a count of 1.
- `integration-entry`: `index.html` (`vip-p4-1`).

**JSON, classic scripts and CSS:**
- `asset-manifest.json` (labels only) is fetched bare twice. `chapter-cinematics` `manifestURL` and `cinematic-preview.html:9` both gain `?v=story5-20261220`.
- `index.html`:
  - `ui.js` (`vip-p2-1`), `game.js` (`vip-p5-3`), `i18n.js` (`starbell-locale-p4-1`);
  - `data.js` (`regional-bosses-names-v2-20261127`; also adult-preview and duo-showcase, and duo-preview gains one);
  - `world.js`, `garden-exploration.js`, `skills.js` (and the two duo pages), `raising.js`, `sunlit-garden.js`;
  - `css/forge-combat.css`, `css/resonance-canonical-world.css`.
- No loader, so no token is needed: `resonance/combat-rules.mjs` is still edited for test 10 (熔炉机械守卫 at :6). `worldmap.js` is not edited at all. `resonance-cinematic-host.mjs` has no loader either, but it is edited because its `resonance-cinematic` specifier changes, so it shows up in the diff.

**Procedure.** `git diff --name-only main -- src/vip-starbell` gives the edited set. Every specifier of each file in that set must differ from `main`. Test 12 pins this table.
### 5.4 Risks (worst first)
1. **Line-count migration and index hooks.** The 5-block must run before `validate()`, and a moved beat silently breaks a hook in six modules. Covered by tests 8–9 and the chunk checklists.
2. **Double-imported `regional-combat`.** Only the first instance installs (guarded by `window.CatBondRegionalArt`). Bump both and smoke-test the finale.
3. **Decoy judging.** A sign error, or applying the cap to normal casts, would punish every echo. Test 1 checks both sides.
4. **The 星铃 → 小星铃 tool rename.** Do it string by string, never as a global replace; plot lines and the title stay.
5. **Chimes and talents writes** must go through `State.save()` with rollback; the story-transaction allowlist rejects them.

---

## 6. Decisions
1. Hook in `title-entry` cards, P-01..P-04 stay 0 lines — safe for `old-opening-data`, no film.
2. Two tongue halves are the causal core — one fact explains reply, bells, Luna's need/lie, Echo, B-04.
3. Luna's half is hooked to the seal — why she can't wake bells, must let go at B-02, and the Devourer emerges then.
4. Canonical signal = call and answer — "two notes" means ring + reply everywhere.
5. Player = Bellkeeper who sealed the Devourer with their memories — keeps M-03/B-01 facts.
6. Luna made the little bell — motivates "Luna tunes your bell", clue at 6:00.
7. Devourer eats newest memories first — F-02/F-05 forgetting becomes pressure.
8. Routes via bell compass + Ember's ledger — no hearsay chain.
9. Luna leaves the notes on purpose; Ivy answers the player's question — no coincidences.
10. Ivy = 白笺 — ends 白羽/白栞 (栞 rare, 羽 clashes with 翎羽); id kept.
11. 栖蓝/千灯城/铃舌兽/剪影兽/Starmoon Book canonical — match the campaign.
12. ZH tool 小星铃; EN story "your little bell", UI "Starbell" — no pin or brand change.
13. narrativeRevision 5: revised scene → cursor 0, ended stays ended — simplest valid rule.
14. No new choices — trust and response alignment untouched.
15. §10–13 targeted fixes, every stiff/spoiler line quoted — low i18n risk.
16. Protagonist talents 3×4, triggered by level vs `seen` — real choice at 6:00, no XP path missed.
17. Mockingtongue with a capped early window on decoys — punishes answering the counterfeit, no painting.
18. Mockingtongue 50 XP — guarantees Lv3 on first clear.
19. Chimes only on best-bell improvement, spent on vignettes/points — no grind, bounded sink.
20. Bells into the save via the puzzle claim pattern, pure modules — proven, testable.
21. No new emoji and no drawn icons. The seeded game's emoji stay as they were (jxianhua, 2026-12-21); phones without an emoji font fall back through the font stack.
22. Cache-busters keep module identity (one new URL per old URL) — a version bump must not merge or split module instances; behaviour stays byte-for-byte except the edits.
23. The F-04 sixth-bell card hooks `narrative-host` at cursor 0, not `chapter-cinematics` — the cinematic path needs a `cinematic:*` op, and adding one would change `requires`.
24. Pre-M-03 vignettes stay anonymous, and #5 is gated to M-03 — the reward loop must not spoil the reveal.
