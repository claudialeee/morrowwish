# c03 content review (logic checklist L1-L16, playability L20)

Source: 改编自《奥斯卡·布罗茨基案》 (R. Austin Freeman, 1912). It replaces the 《天才雷普利》 version: jxianhua ruled out heavily adapted sources. Outline and built text were checked by fresh reader subagents. Each reader got only the case text and the checklist, answered act by act, and opened the key only after all 12 answers were written.

- Outline round 1: FAIL 4/6/5. The self-defeating "never came" lie, discovery that came too early, the body placement, and questions answerable from the player's own card. Fixed.
- Outline round 2: FAIL 4/6/4. Body temperature against the stove, no reason for the wait, a lie disproved on the spot, a straw-man second suspect. Fixed with the slow first train after snow and the stopped watch.
- Outline round 3: FAIL 2/3/4. Final check with L20: FAIL 2/3/3 (fun 3). Two fix-readers and an N2 check followed. No clean outline PASS within the 3-round cap, so the built-text check is the gate.
- Built round 1: FAIL 5/1/4 (fun 3/4/3). Timeline, the tea quote, stems naming the culprit, no "who" question, ending-only facts, option length. Fixed.
- Built round 2: FAIL 3/3 (11/12 each, fun 4). The weapon was not forced, and the final key was the unique longest option. Fixed: the big scale's round iron weight is described on the card, the crock stone is flat and edged, and the final options were re-cut.
- Built round 3: PASS / FAIL 1 / PASS (12/12 each, fun 4/4/4). The FAIL was Act 3 乙1 having two dead distractors. Fixed: four 祁 evidence options, only the wet patched boots proving the path. Shared nits fixed: the door stayed shut, train direction, the glasses case, sawdust in the hair, no snow on the card, who owns the 戥子.
- Re-check by one fresh reader: PASS 12/12, fun 4. Adversarial review round 1 found the 7-8 minute walk timed from the station, not the crossing: the 甲 card now times crossing to curve, and the final explain compares it with the coal train at the curve about 9:06-9:07. One fresh reader checked the changed lines in context: PASS. Adversarial review: 2 rounds, round 2 no blocking finding.
- Supervisor check: two wrong options in act 3 were already ruled out by act 1 (the coal block; the 8:30 window). Re-cut, then reader 8: FAIL 1 (12/12, fun 4), because the final question's wrong options still died on act 1 facts. Re-cut so that two of the final question's three wrong options need an act 3 fact (the 8:14 watch, the 8:36 lantern). The third, leaving after the 9:00 bell, can already be ruled out from the act 1 甲 card by arithmetic. Reader 9: PASS 12/12, fun 4. Review round 3: no blocking finding. Supervisor round 2: in act 3 甲2 the axe back and the slate were already ruled out by act 1's 圆坑. They became a rough 毛石 (first written as 鹅卵石, reworded because pebbles are smooth) and the 戥子's tiny 铜砣, so each wrong option needs an act 3 fact (又圆又光, 鸭蛋大, 没碴子). The footprints ending at the swept road are now on the act 1 甲 card. Reader 10: PASS 12/12, fun 4. Review round 4: no blocking finding.

Option length (per-case rule, LENGTH_RULE in scripts/check-casefiles12-content.mjs, from commit 6d439f95): the key is the unique longest in 1 question (Act 1 甲2) and the unique shortest in 2 (Act 2 乙1, Act 3 甲1), so L=1, S=2, within the cap. This branch is based on cf-casefiles-length-check (45b7ef6da: the rule commit plus the 12 per-case balance commits), and the content check passes all 12 cases. That set's c03 commit, a422339d2, balanced the old c03; this branch replaces all of it.

Cover: c03 has its own twelve-case slot, docs/casefiles12/c03/cover-placeholder.webp (twelveArt["03"]), a flat placeholder with no text, figures or footprints; the prompt is in PROMPTS.md. A fresh reader found no spoiler and no clash with the case (the snow had stopped).

## Difficulty pass (cf-case-difficulty, 2026-12-24)

Split-reader play-test (2 pairs): all 24 answers right, most picked solo; every player suspected 祁 in act 1 from "九点摇铃，道口那边黑着", and dropped 小赵 at the start of act 2 (new boots without patches, guarded door). Changes:
- Act 1 甲: cut "九点摇铃，道口那边黑着" (the 9:00 dark crossing now appears only in act 3); cut the square-patch heel print (moved to act 3 甲, where 周 goes back to the curve); the prints are now "十字花底，道班的人脚上都是这种"; the banging is "像有人在屋里拿拳头砸门"; the two swept yards are named.
- Act 1 乙: the body lies "脸朝下趴着，脖子枕着铁轨" (plants the face-down placement).
- Act 2 乙: the two lads are out ("赶八点半那场录像去了"); 小赵 alone, sold his winter's gold to 葛三, wears 十字花底 boots, swollen wrist. The guarded door, "门压根没开", the four patchless boots and the door-punching moved to act 3 乙.
- Act 2 甲: 祁's 毡垫 "炉边没见着" moved to act 3 甲, so in act 2 his story still explains the sawdust.
- Act 2 questions (all new or reworked): 甲1 nobody can vouch for 小赵 8:41-9:05; 甲2 the sawdust on his back fits lying by 祁's stove (supports 祁's story); 乙1 小赵's grudge is 压秤 (needs "你压我秤，你等着"); 乙2 the snow forecast (kept, explain no longer names 祁's radio).
- Act 3: 甲2 is now the 7:30 lie broken by the guarded door (moved from act 2); 乙1 is now "whose prints": the patch (甲) and the patchless dorm boots (乙) clear 小赵 and pin 祁. The weapon question was dropped to make room; the 圆坑 and the iron scale weight stay on the cards and in the ending (毛石/蒜罐子/青石板 removed from the card). 甲1 glasses and 乙2 slow-first-train (the twist, last question) kept.
- Act 3 乙 adds "倒下以后，有人给他翻过身" with the face cut (炉灰 in it) vs the sawdust on his back, so the ending's face-down fall, face-up turn and face-down rail are planted.
- Ending: the turn-over line, "八点十分以前" for the guarded door, the patch vs the shared tread, 小赵's wrist from the door. Foreshadow: added 脸朝下趴着 and 十字花底, dropped the act-3 patch and glasses entries (max 6).
Option length after the pass: L=2 (act1 甲2, act2 甲1), S=1 (act3 甲1). The three checks pass for c03.

Round 5 (grade fit, 进阶): the re-check had 0-1 false leads alive after act 2 and 祁 settled by act 2 from the sawdust. Moved the sawdust tell to act 3: the 焦毛味/破毡袜, the freshly spread sawdust and the washed bowls left act 2 甲 (焦毛味 and new sawdust now in act 3 甲, bowls dropped), the sawdust on the body moved from act 2 乙 to act 3 乙, and the act 2 甲 sawdust question was replaced by a wrist question (key: the fall is not enough, he used force later; needs 乙's wrist lines). 小赵 got more act-2 support: wet boots on a swept-yard night (乙), "那小子手黑" from 祁 and a clear view of the dorm gate from 祁's door (甲). Act 3 乙 refutes it: the lads say 小赵 hauled water to the unswept back shed; with 甲's patch print and 乙's four patchless boots it needs both books. Act 3 乙1's wrong option is now "小赵，他那双靰鞡也湿了". The 9:00 dark crossing was already act 3 only. Ending/foreshadow follow (dropped the act-3 sawdust foreshadow, added the wrist). L=2, S=1; all three checks pass.

## Logic pass (cf-logic-g2, 2026-12-25)

Frozen checklist K1-K6 (jxianhua's case-1 feedback). Chains per question are in the task evidence (CHAINS-c03.md). Truth, culprit, motive, trick and every key unchanged.
- Act 1 乙: the deep-in, shallow-out prints now say the walker carried a load; the rails and ballast show no drag marks (rules out "dragged by the train"); the no-blood rule now holds "however cold" (rules out "the blood froze").
- Act 1 甲2: the cowcatcher option (a term no card used) became "the head wound was the train's", ruled out by 轮子够不着.
- Act 2 甲: heavy snow overnight covers every print, stated.
- Act 2 乙: 小赵's palm is scraped and scabbed from a real fall, and the swelling alone is more than a fall (rules out "never fell" and "can't tell without an X-ray").
- Act 3 甲: the shard bulges on both sides; bottle and lamp shards bulge one way, the bowls are opaque coarse porcelain. Act 3 乙: the glasses case's lenses bulge both sides; the watch stopped when he fell.
- Scene: 冰枕木 → 结了冰的枕木.
- Round 2 (readers 12/12 x2; K7): 祁 relays that the price was agreed and paid (rules out 给价低/赊账); the forecast question's wrong options are now other forecasts (大风/回暖); 祁's radio gets the county station; the dorm door was watched because one lad boiled water at the stove by the door; every `needs` clue names its subject (葛三, 老孙, 小赵, 祁大爷, 压道车) so it reads on its own; 上山收金子, 初检单, 这两个冬天.
- K8/K9: five named people (老孙 → 工长); every card opens with a 人物 list; 葛三 goes to the crossing to re-weigh on 祁's 戥子, which the whole crossing uses; 祁 turns the body over to reach the money belt, lies because the lads usually leave before seven, and dries his boots the way every 道班 house does; 小赵 keeps the door-punching quiet once 葛三 is dead; the neatly placed hat is gone.
- K9 round 3 (reader 6, 12/12): the train-smell line is cut; 葛三 borrows 祁's shared 戥子 because 小赵 distrusts his; 祁's yard lie rests on the usual hour; the boots are left out because hiding them looks odd and he counts on the snow; 小赵's silence about the door and the money-belt thought are now told from the speaker's view.

- Review round 1 (adversarial, 2026-12-26): fixed the act-1/act-2 sighting wording, the early-settling key text, the C-option explain, the ending gold step and a half-answer line, as applicable to this case. Keys unchanged.
