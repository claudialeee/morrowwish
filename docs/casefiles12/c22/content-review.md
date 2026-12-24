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
