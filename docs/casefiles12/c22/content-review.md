# c22 content review (2026-12 case replacement: 《醉话里的枯井》, from 《聊斋志异·折狱》)

The old c22 (《三王墓》, 汤镬里的三颗头) was replaced, not revised (jxianhua: "推理第一案你直接换掉吧"). Its review record is in git history (this file before the replacement commit).

Method. Each round used three new readers who had never seen the case. Each one read only the checklist (CASE-LOGIC-CHECKLIST.md L1-L16, including the final section "ALL earlier jxianhua case feedback"), the outline or built text, and the source text. They graded every check PASS/FAIL with quotes and gave an appeal score of 1-5 as the first case. The author never grades the case. The outline gate and the final gate (the built text, played as 甲 and then 乙 before reading the explanations) ran side by side from r7. The full reports are in the task evidence (READER-outline-r*-*.md, READER-final-r*-*.md).

| Round | Source | FAILs (readers) | Main points fixed after the round |
|---|---|---|---|
| r1-r2 | 十五贯 | L15 and others | The source has no investigation, so it was dropped for 折狱 第二则 |
| r3 | 折狱 | L2 L3 L5 L6 L15 L16 | The uncle revealed the affair and then kept silent; the 全尸 rule appeared in the lead; 「没冤打一个好人」 against the slaps; no proof she knew of the boast |
| r4 | 折狱 | L5 L6 L11 L15 | Mechanics of the refilled kiln hole; the beheading reason against immediate identification; 即结 against 一年半载; a mis-keyed 夹棍 question |
| r5 | 折狱 | L6 (三幕甲2); 21:33 telegraphing | All readers passed L11 L12 L14 L15 |
| r6 | 折狱 | L6 L12 (一幕甲2, the blood-age question); 21:33 | Ash asymmetry at the kiln door; secrecy order moved to the well |
| r7 | 折狱 | Outline: L6 (二幕乙1), L16 (一幕乙2), 21:33 telegraphing. Final: 2 of 3 had 0 FAIL; one had L16/L10 | 王五 no longer flagged; 二幕乙1 keyed to the person hiding the head; recall questions replaced; timeline 「昨天夜里」; the 28-case cover kept |
| r8 | 折狱 | Outline: L2 (the 「三五天」 reason), 15:24 (一幕乙2 recall); one reader 0 FAIL. Final: 0 FAIL from all 3 (appeal 4, 4, 3) | 一幕乙2 became the secrecy test; narrator giveaway 「头在冷灰里埋着」 removed; uncle's source for the ten days; dawn summons given a reason |
| r9 | 折狱 | L12 (the jail test of 胡成 proves nothing; 4 of 6 readers) | Jail test cut; new 一幕乙2 on why the body is in the very well 胡成 named; 二幕甲2 key no longer a tautology |
| final (takeover) | 折狱 | Built text, 3 fresh readers: 2, 3 and 4 small FAILs (appeal 4, 4, 4); no L11/L14/L15/L16 FAIL; all three list the departures as needed for two players | Head face kept by the dry ash; 疑着胡成 to 不信是胡成干的; reveal semicolon; motive key; silly 一幕甲2 distractor replaced. No further rounds (round cap) |


Automated checks on the shipped text: `casefiles12-pack` reports 0 warnings, and `check-casefiles12-content` passes for all 12 shards (options, form, length, card-run, same-answer, docs and inline-quote).

## 2026-12-24 playability revision (task cf-play-c22-c12)

Play-test c22-p1/p2 scored 12/12 with fun 4/4 and a clear reversal, but the head-cloth match and the ash sweeping showed up only in the 结案, and the cards handed 王五 over before the last question. Changes: the finder (何老三, the neighbour who alone vouched for the coat) is no longer the digger; the 堂叔 meets an ash-covered 后生 with a hoe and a dragging right foot on the kiln path before dawn (甲 card); the kiln scene plants the dug corner, the cloth corner that matches the head cloth, the sweep marks and the dried pine branch, and 王五 limps in first with a petition (乙 card); the hall is full of 何家庄 onlookers; cover names changed (胡成, 冯安, 费公 to 杜成, 葛安, 严公) so the source cannot be guessed from the cover; stems give no hints (P-d); option lengths meet the per-case rule (P-e).

| Round | Text | Result | Main points fixed after the round |
|---|---|---|---|
| p1 | Plan | FAIL 3/3 | L6 (二甲1 ranking, 二乙1 overlap); L20 (last question settled by one card) |
| p2 | Plan | FAIL 2/3 | 三乙2 stem presupposed 三甲1; source names on the cover; no physical tie to 王五 |
| p3 | Plan | PASS 3/3, fun 4/4/4 | Two option nits |
| built | Built text | see task evidence (CASE-STATUS.md) | |

Readers, reports and the transcripts are in the task evidence (PLAN-c22.md, READER-*.md).

## 2026-12-25 logic-chain revision (task cf-logic-c22)

jxianhua's five points, against the frozen checklist K1-K6: the 甲 act-1 card title 「那句牛」 became 「昨夜的醉话」; the notice says 「死者亲属速来县衙认尸」 instead of 「尸主」; 周顺 now states that blood dried like this in a cool well is at least four or five days old, against a boast made last night, so the head question no longer leaves the timing to the player; every wrong option in 乙 act 1 is ruled out by a card line (the talk and the well were 杜成's own idea, nobody knew of the silver, the boast named a silk-robed merchant); 严公 now tells 周顺 in private why he posts a reward instead of searching (the head was hidden, a search cannot find it, whoever most wants the case closed will bring it out), and 二幕乙1 asks about that reason. Further K1/K2 gaps closed: the cut is 「是刀砍的」, robbers 「从没见过砍下头带走的」, mourners 「头一句总要问」 what the body looks like, and a wife whose husband is missing 「就得守着」. Truth, culprit, motive and trick are unchanged. The per-question chains are in the task evidence (CHAINS.md), with the two fresh-reader reports.

Later the same night the checklist gained K7-K9 and the text was revised again. K7: every clue sentence in a `needs` list now names the person or thing it is about; quoted speech keeps the speaker's own 我, and the speaker is given by the card around it. K8: only 杜成, 周顺, 何大 and 王五 keep personal names. 葛安, 严公, 郑伦 and 何老三 became 对门街坊, 县太爷, 杜成的妹夫 and 何家隔壁打柴的. Each card opens with a 人物 list of at most six lines. K9: the magistrate no longer beats 杜成 or the uncle, the neighbour across the street (对门街坊) has a reason to bring wine, and 王五 has a reason to rush in first to 求娶 (「谁先来就许给谁」). The neighbour is no longer jailed for reporting what he heard. Fresh-reader rounds and the adversarial review are in the task evidence (READERS.md, code-review.md).
