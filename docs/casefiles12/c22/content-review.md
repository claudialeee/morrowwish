# c22 content review (logic / Chinese read-aloud / paying player)

Bar: 逻辑自洽即可 — unique answer, no contradiction, culprit pinned, readable, fun. Max two rounds.

## Round 1 — all three FAIL (on the first v2 draft)
Findings and what became of each:
- Lead leaked answers ("火一旺就浮上来瞪人", "拔出王腰间的剑") → lead rewritten; neither phrase appears.
- Solo-solvable questions (logic: 9/12; judge: 5/12) → every question rebuilt so the answerer's card leaves 2+ options open and the deciding fact sits on the partner's card:
  - 甲1-1 now hinges on 乙's "咚的一声，空空的" + "火小了，又沉下去"; 乙's "脆，一捏就裂" removed.
  - 甲1-2 correct option is now the motive ("没人敢凑近"), not the phenomenon.
  - 甲2-1: 乙 no longer says "南门"; the soldier is identified only by the spoutless copper pot, which 甲 knows (planted in act 1).
  - 甲2-2: 乙 no longer says "从王腰间拔"; the flame mark on both cards links gift sword and murder sword.
  - 乙2-2 changed from "who is behind him" (settled by act 1) to "who dug the sword out" (needs 甲's secret).
  - 甲3-1 now needs 乙's "赶着驴往南走" line; 甲's sighting no longer shows the gate.
  - 甲3-2 prompt no longer contains "明明走得脱"; four options.
  - 乙3-1 four options incl. "买来的死人的头发", which only 甲's short-haired woman refutes.
- Act 1 "two ends of one fact" → act 1 asks four parts: body (hollow clay), skin (two lacquer coats), eyes (painted), fire (motive). Act 1 no longer names 莫邪.
- All-A answers → declined: the v2 renderer deals the correct option across positions with a seeded spread (c12 worker's casefiles-views.js `deal`).
- Sheepskin contradiction → "你要还他，他摆摆手没接".
- White hair on a 16-year-old's head → 莫邪 blackened her cut hair with soot; it washes out in the pot (乙3 card, recap).
- Captain's interest → recap: the "hunter" is the king's new favourite with 千金 pending; the captain sells him a paid favour.
- Plan self-defeating (fake head found at dawn) → recap: the head only had to hold three days; he bets on the old cook he once covered with a sheepskin.
- Timing (一更 arrest vs scene) → act scenes now 二更 / 三更 / 四更.
- 廷理's odd question "今早天不亮" → "这两夜你在哪儿".
- Chinese: dialogue split into its own paragraphs on every card; "对齐", "值门", "城门扳下巴", "隔着匣子看", "王守了三天", "外罩漆" and the other must-fix lines rewritten as suggested.
- Recap read like a lecture → opens with the reveal in two sentences, then the story in order.
- Not taken: an untimed shared choice at the end (renderer change, out of scope for a case worker).

## Round 2 — logic FAIL (2 blocking), editor FAIL (8 must-fix), judge FAIL (2 must-fix); all fixed, review stops at the two-round cap
- 乙1-1 distractors refuted by 乙's own card → now "外头蒙上去的一张人皮" / "头上糊的一层彩纸" (later reworded in round 3). Note: 乙 can still rule out the human skin from his own card (three days, no rot), so this question leans on 甲 for confirmation more than for elimination.
- 甲3-2 option B overlapped the recap ("横竖逃不掉") → "大仇报了，再没牵挂", refuted by 乙's "一天能走多远" (he still cared about the road); recap sentence reworded.
- 甲3-1 solo-solvable via "花白的" → removed from 甲's sighting; the hair link now needs 乙's long half-white hair.
- Sword male vs female → 甲 knows 雄剑 is heavier and longer; 乙 adds "这三天剑不离身".
- Why not smash the head himself → recap: smashing in front of 许简 risks an outcry tonight; he saw 许简 hide the skin silently and bets on him.
- Why bribe if the king believed → the gate order was never lifted; the captain deal is made on day one at the pot, paid in a promised share of the reward.
- Dialogue split into own paragraphs (卫士, "火再旺些", 官儿/猎户, 六七十里); court scenes told as "听殿上的人说"; "今早" at 四更 → "昨儿一早".
- Minor taken: lead wording; 甲2-1 option C now also a message; 乙2-2 D, 乙3-2 D reworded; hair planted in act 1; 柳生 gets a closing beat; 廷理 accepts "煮化" because it echoes the hunter's words.
- Minor left: 甲3-1 "出城报信的同伙" is refuted only by sense, not a card line; 甲's act-1 figurine memory is clue-dense. Non-blocking.

## Round 3 (option rewrite only; asked for by the Project Agent after a length challenge) — FAIL (3 must-fix), all fixed; the fixes were re-checked by code review round 2, which caught four more items (last line below)
Scope: the option texts changed to equal length in every question. Reviewed with the code review's text findings.
- Form tells left after equalizing: 乙2-1 correct "常年抡锤打铁的" was the only option without a place + trade noun → "炉边抡锤的铁匠"; 乙2-2 correct was the only noun among action clauses and "从宫里库房偷的" did not answer "是谁" → all four now "<who> 的 <person>" (莫邪 / 柳生 / 猎户本人 / 宫里管库房的人), prompt drops "交给他"; 甲3-1 "就是师弟眉间尺" was the only "就是+name" → "师父家的小师弟".
- 乙2-1 "平日" could not be decided (scars are permanent) → prompt asks "早先是干哪行的"; explain notes 柳生's own scars remain though he now fires a kiln.
- Padding wording: 乙1-1 D "汤里漂上来的一块猪皮"; 乙1-2 C/D now noun phrases like the others; 甲2-2 correct "王这三天佩着的那把剑", D "佩剑" not "佩刀"; 甲1-2 "当是闹鬼"; 乙3-1 D "花钱买的死人头发"; 乙3-2 D "山里来的老猎户".
- 乙1-1 explain now says one peeled skin of both coats, matching "一层漆".
- Recap contradicted "nobody came near the pot" (张头儿 squeezed up to it) → the deal goes through the soldier with the copper kettle, on the first night while 许简 dozed.
- Credit restored "柳生、许简及本案的查证过程为改编。".
- Left: 甲2-1 correct is the only option naming 南门; the act's two cards meet on that word, so it stays.
- Code review round 2 on these fixes: 乙1-1 correct became the only "从…下来" option → now "头上剥下来的一层漆皮" beside "头上揭下来的一张人皮" (two 下来, two 上); 乙2-2 without "交给他" let the hunter dig it himself → prompt restored, C now "干将旧宅的邻居" (refuted by "只跟你师娘说了"); 乙3-2 D "山里来的老猎户" was partly true → "宫里退下的老兵"; the recap's "常来讨热水" soldier clashed with 乙's card → he came once on the first night while 许简 dozed.

## Round 4 (shared-word tells; requested by the Project Agent after an independent challenger) — fixed
Rule: the right option must not share a telling word with its own prompt, a neighbouring prompt, or either clue card, unless the wrong options share as much. Scanned all 12 with a bigram script (.casework/tellscan.py).
- 甲3-2 right option "怕上刑招出往南去的人" echoed 甲3-1's prompt and both cards ("往南去") → "怕活着落网，供出别人".
- 乙1-2 right option repeated the prompt's "眼珠" and 甲's "拿黑漆点" → "画上去的一对黑眼仁"; prompt now "那双眼".
- 甲2-1 right option named "南门" from 甲's own card → "猎户等到有人来捎一句话" (the kettle is still the link).
- 甲2-2 right option echoed 乙's "这三天" and 甲2-1's prompt → "王腰上挂着的那把宝剑".
- 乙2-2 right option "干将的女人莫邪" copied 乙's own card → no names: 干将留下的遗孀 / 干将收的小徒弟 / 干将旧宅的邻居 / 宫里管库房的人.
- 甲3-1 "师父家的小师弟" echoed 甲's card → "干将家的亲儿子"; 乙3-2 "干将收的大徒弟" echoed both cards → "柳生当年的师哥" (a check of this round rejected "铸剑时掌钳的人": in a forge the master holds the tongs, so it pointed at 干将). 乙2-2 right option is "干将生前的妻子".
- Left: 甲2-1's right option is the only one with a vague subject (有人), because naming the soldier would echo a card; 甲3-2's "供出别人" sits close to 甲's own "没有不招的", but B and C still need 乙's card.
- Left: 甲1-1 "空心" and 乙3-1 "头发"/"莫邪" are shared by wrong options too (桐木, 眉间尺, 猎户), so they don't single out the answer.

## Round 5 (whole-text polish; jxianhua: the text read scattered, stiff and translated) — read-aloud review before and after, FIX → all fixed
Goal: short spoken sentences in each speaker's voice, scattered lines joined into paragraphs, no 被/进行/stacked 的/long modifiers/inversions. Meaning, clues, reasoning, needs snippets and equal-length options unchanged.
- Before-review (about 44 notes): explanations read like checklists and the recap like a chronicle; lines misheard aloud (天天不亮, 三天王); 乙1-2's explanation had the painted eyes "turn", which backs the ghost option; the recap's last "他" pointed at 许简 instead of 柳生; lines with no speaker ("老实待着…"); 献 five times in 甲2-2's explanation.
- Rewrote every card, prompt, explanation, the lead, both identities and the recap. Options changed: 甲3-2 "怕活着落网" → "怕叫人拿住" (落网 is newspaper Chinese); all four still 10 characters.
- After-review: FIX for 3 regressions the polish introduced, all fixed. 乙2-1's "他改行烧窑" read as the hunter → "柳生自己改行"; 甲3-2's "真怕…一剑就砸了，可他没砸" contradicted itself → "要真怕…一剑就能砸了", plus why he couldn't flee (城门早落了锁); 乙's "那后生的尸首" had no referent → "眉间尺的尸首". Also: 既然…是泥头, 正好 for 偏偏, 捎话 not 捎信, the floating/staring line split, lead names both heads.
- Checked by script after the fixes: all 27 needs snippets on the partner's cards and none on the answerer's own; every question's options equal length; lead 130, recap 1401 characters; validator 0 warnings.

## Round 6 (question audit; the reviewer reopened six questions) — FAIL on 9 of 12, all fixed; independent re-derivation FIX (8 items), FIX (2 items), then PASS
Bar per question: every wrong option killed by a partner-card line; nothing on the asker's own cards, scene or lead kills an option; the answer does not echo the asker's card; no form tell; four different facts per act on different passages.
- 1甲1 echoed 甲's recipe → asks the head's 来路; 甲's card now gives 师父's method too (师兄们 carve solid 桐木, 琉璃珠 eyes), so two makers stay live.
- 1乙1 / 1乙2 decoys died on 乙's own card or on cook knowledge → coatings (桑皮纸/油绢/釉, killed by 甲's new "不糊纸，不蒙绢，也不上釉") and eyes (琉璃珠/石子/冤魂).
- 2甲1 named 南门 from 甲's own act-1 card → now the unpaid bounty; the south gate moved to 乙 (2乙1, answered by 甲's kettle line).
- Act 2 had three sword questions → one (2甲2, 卫士 decoy that 甲's own card killed replaced); 2乙2 is the hunter's spark scars (甲's new 皱皮 / 小白点 line).
- 3甲2 decoys were implausible → guards, a sunk head, a slipped sword, each killed by 乙's lines.
- 3乙1 shared 3甲1's passage and died on 乙's own card → who supplied the sword (莫邪), with 甲's new "旁人照着学，深浅总不对" and "雌剑我献上去".
- Also: 甲 act-3 "他背起铺盖进了山" pointed at 二师兄 → moved after 大师兄; recap's unpaid "一半赏钱" → "一包碎银子".
- Checked: validator 0 warnings, check-casefiles12-content passes with 0 waivers, all needs on the partner's cards and none on the asker's own. Full rows: the audit kept beside the case work.
- Follow-up after the CLAUDE.md supervisor (FAIL) and a 4th reviewer pass (lead and prompts re-scanned): 3甲2's obstacle decoys were contradicted by the lead ("回手又砍下自己的头") → all four are now witness reasons (许简 / 卫士 / 内侍 / 看稀罕的), the last three killed by "一哄而散，连卫士都吓跑了"; 3甲1's answer was the only case-tied fate → decoys are the boy's braid, the hunter's token, burning it; 2甲2 gains a second open route (王转手又赏了他) killed by "这三天剑不离身".

## Round 7 (strict 3L; the Project Agent re-scored 3甲1, 2甲1, 2乙1, 2乙2, 2甲2) — rewritten; blind re-derivations from the booklets alone and the CLAUDE.md supervisor, iterated until both passed
- 2甲1 (the bounty): 乙's line "不急，等头煮烂了再领" no longer gives the answer. The question asks why he never claimed it → 不领赏，好留在镬边. 乙's official says "领了赏，好出宫享福去", the king had already offered, and the hunter waved off an office; the decoy "等头煮烂验明真头" is the hunter's own stated reason, and only 甲's own knowledge kills it: the head is clay, the hunter brought it in himself, and he knows it can never rot. Two earlier rewrites failed: "几时领" was settled by the lead's suicide, and a palace-rule line on 甲's own card settled it without 乙.
- 2甲2: 乙's 火苗纹 tag removed. The king lays the new sword beside 干将's old one and the patterns match; 甲 needs his own 雌剑/雄剑 facts to pin the murder sword to the king's belt.
- 2乙1: no runner on 甲's cards any more (the kettle line answered by tag). 乙 sees red-mud sandals; 甲 gives two separate facts: that mud is found only by the moat at his kiln, and the kiln is outside the south gate ("官兵到南门外的窑上拿人"); the city is yellow earth and the palace grey brick. A north-gate decoy replaced the king's guard.
- 2乙2: now the hunter's former trade. 甲 says his sesame-sized scars came from flying sparks, kiln burns heal into wrinkled skin, and 许简's cook's hands are all scald scars; 乙 reasons from sparks to the forge.
- 3甲1: now "whose hair is on the head": 乙's two-foot, partly white hair that is still tough ("不像死人的头发"), against 甲's 师娘 and the cropped woman; the hunter's hair is black.
- Also: 甲's 纸/绢/釉 negation now gives 师娘's reasons, and the 娘家 line is reported as what 师娘 used to say; 3乙1's explanation no longer cites a removed clause; act-3 hair "两尺来长"; a missing 你 restored; foreshadow 铜壶 → the red mud. Validator 0 warnings, content check 0 waivers, every need on the partner's cards and none on the asker's.

## Round 8 (Project Agent: the four open items from round 7 are defects) — FIX → fixed; blind re-derivations from the booklets alone (passes 1–4 FIX, pass 5 PASS 12/12, pass 6 FIX on two: the 3甲1 眉间尺 kill and the 乙 "一根没掉" contradiction, both fixed after the pass and re-derived by the supervisor, not by a fresh blind pass), then the CLAUDE.md supervisor (FAIL on 1乙2's off-card chemistry, fixed; then PASS)
Final state of what changed (earlier drafts in this round were replaced and are not listed):
- 3甲2 (why he didn't cleave the head): 乙 sees only the king's attendants and the officials scatter, and himself frozen at the stove; guards are gone from 乙's card. 甲's own act-3 card has 廷理's man cursing the guards: all outside the yard gate, rushing in only at the shouting. Prompt "一剑就能把泥头劈碎…为什么没劈", options "…准会嚷开/看见/喊人/传开".
- 1甲2 (why he kept the fire high): the lead's "谁也没凑近看过" is cut. Answer "好叫谁都不敢细看那颗头"; 甲's 师娘 says "泥头只经得起远看，凑近了就露馅", and her clay heads "窑火里都烧不裂，下水煮一辈子也煮不烂" kill "煮碎叫人认不出" and "早点煮烂领赏"; 乙's "火大火小全由他" kills "王下的令".
- 1乙2: the eye question (painted eyes follow you; common knowledge) is gone; the staring eyes stay on 乙's card as atmosphere, and 甲's card says 师娘 paints eyes, so they no longer point at the wooden head. 乙 now asks why the hair greys → soot on white hair, boiled off. 甲: hair is lye-boiled and stays black (kills fading and lye-bleach); grey hair can be blacked with soot or ink, "墨抹的，一下水汤就浑；锅烟抹的，汤还清，煮下来只浮一层黑沫子". 乙's own clear soup with floating black scum picks soot.
- Act-1 overlap (1甲1 vs 1乙1): the shop used paper (white back), oiled silk (woven back) and lacquer (cinnabar under flesh) on wood and clay alike, so the flake tells 乙 it is lacquer but not who made the head. 1甲1 rests on 乙's knock ("不是铜铁那样当的一声，是咚的一声，空空的") against 甲's solid 桐木 heads; the sinking clause is cut.
- 2甲1: no 验明真头. Answer "好名正言顺守在镬边"; decoys "怕一领赏，就得验明来历" (killed only by 甲's "赏钱都在宫门口当场点清，不问来历"), "王还没发话给赏" and "嫌钱少，想讨个官做" (killed by 乙's official urging him and his waving off a post). 乙's "领了赏，好出宫享福去" is cut.
- 3乙1: 甲 can't vouch for the sword ("外头早有人照着錾，深浅总不对，可灯底下你看不真"; "掂着像雄剑"), so the forgery decoy needs 乙's side-by-side "纹路一模一样".
- 3甲1: decoys 眉间尺 (16; 乙 now says "那白是上了年纪的人才有的"), 那猎户 (black hair) and "师娘的娘家姐妹" (killed only by 甲's "她娘家早没人了"); the corpse-hair decoy and its folk-physics kill are gone; 乙's wording is "黑里夹白，花花搭搭的".
- Also: 2乙2's charcoal decoy is killed on 甲's card ("跟山里烧炭的一样"); the 剃头铺子 source (anachronistic) → 穷人家; the recap has the guards outside the yard gate and "他没动那颗泥头"; foreshadow clue "头一天还乌油油的，越煮越花"; 甲 act 3 drops "你当是城里谁家躲债的" and 甲 act 1 the wanted-poster sentence for length.
- 乙 act 1 "头发倒一根没掉" → "没怎么掉", since 乙 carries a few hairs in act 3.
- Kept: 3甲1 and 3乙1 both end at 师娘, but they ask different things and rest on different evidence.
- Checked: content check 0 waivers, packer 0 warnings, every need on the partner's cards and none on the asker's own, every card ≤450.

## Round 9 (new machine; blind rounds r0–r3 from booklets alone, per BRIEF-R6) — 7/12 → 12/12
Baseline r0 confirmed the scoreboard FAILs (2甲1, 3甲1, 3甲2) and added 1乙1 (3L b: 甲's facing catalogue mirrored 乙's flake; common sense killed 釉/桑皮纸) and 1乙2 (3L: 甲's "汤还清…黑沫子" mirrored 乙's soup).
- 2甲1: the reward rule ("赏钱当场点清，不问来历；点完了，人就得出宫") moved from 甲's act-2 card to 乙's act-2 card as palace custom; 甲's own card no longer kills "怕验明来历".
- 3甲1: "娘家姐妹" decoy replaced by "铺子早年从穷人家收的", killed by 乙's "根根还韧，扯都扯不断" against 甲's "碱水煮过，发涩发脆，一扯就断"; the cropped-hair sighting is gone and 师娘's long, partly white hair moved to 甲's act-1 hair passage, so nothing on 甲's act-3 card points at the answer.
- 3甲2: new question — what the copper-kettle soldier whispered → "出城的人已走出一天了" (乙: "赶着驴往南走，一天能走多远", "那人听完就笑了", "他说完就去请王", "当场就佩上了新献的这把"; 甲's own pre-dawn sighting). The guard line on 甲's act-3 card is cut.
- 1乙1 (two tries): r1 tied facings to the maker (clay heads lacquered only), which made 1甲1 and 1乙1 the same fact (blind r1 FAIL on both). r2: facings are shop-wide again and 甲 gives how each fails in boiling water (纸绢 slide off whole the first night; 釉 never comes off); 乙 sees one small piece on day three with the rest of the face intact. Options all "脸上/胎上…，…" in one shape.
- 1乙2: 甲 no longer describes the soup; ink decoy replaced by "白头发刷的黑漆" (killed by "头发上可刷不得漆"); soot is "拌了油", matching 乙's "乌油油".
- r2 adjudicated FAILs on unchanged questions: 2乙2 (lookup: 甲's scar paragraph named the cause and 大师兄's dense dots) → the dots are now "跟着师父那几年落下的", the 火星子 cause and the 大师兄 line are cut, so 乙 must join 干将's shop (figurines + swords) with "烧窑落不下白点子"; 3乙1 ("大师兄 could forge it" not killed) → the pair was forged from one billet and only the twin matches the iron grain ("錾得再像，铁里的花纹也对不上"), 乙 sees "连铁里的花纹都一模一样"; 2甲2's needs follow.
- r3: 11/12 from the blind; its one FAIL (1甲1, own-card leaning from the lead's "不烂") was adjudicated 不成立 → 12/12.
- Also: "王只说了个“煮”字" → "王只叫煮"; "昨儿一早" → "王出事这天一早"; sheepskin and "到今天" wording fixed; design-card §五/§六 refreshed.
- Checked: packer 0 warnings, content check 0 flags on all 12 shards, every need on the partner's cards (same or earlier act) and none on the asker's own, every card ≤450.
