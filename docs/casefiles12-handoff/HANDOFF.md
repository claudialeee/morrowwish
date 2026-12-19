# 对桌案卷十二案 交接 / handoff (2026-12-19)

Ship worker to next agent; owner jxianhua. 交接材料全部在本文件夹。

## 案卷 Cases (n = display order; shard src/casefiles-payload-(14+n).js)
1. c22 汤镬里的三颗头 · 入门 · drafted (lane c22 files, qa r2); next in queue
2. c13 夜里说话的乌盆 · 烧脑 · not started
3. c12 墙下那只绣鞋 · 入门 · shipped #235, needs a revision pass for jxianhua's feedback (below). Shipped text: `node scripts/casefiles12-pack.mjs --unpack c12`; lane/cases/c12.json is a later unreviewed rework
4. c02 满场镰刀 · 进阶 · card only (lane/c02.card.md); older draft held back (8301a675)
5. c07 没人看见他上楼 · 烧脑 · not started; older rewrite 3fb3b0c4 superseded
6. c15 烧剩的屋子 · 进阶 · shipped #236, #238. Shipped text: `--unpack c15`; lane json is a later revision; act-1 甲 card 527 chars (soft 450)
7. c11 戏散十年，今晚满座 · 烧脑 · not started
8. c04 年夜饭里的蓝宝石 · 入门 · drafted as 鹅肚子里的蓝石头 (lane c04 files, qa r2)
9. c03 雪线下的三只铃 · 进阶 · not started
10. c23 五只空鸟笼 · 进阶 · not started
11. c09 空棺过河 · 入门 · drafted as 跳河的女犯 (lane c09 files, qa r1)
12. c16 末班车没有乘客 · 烧脑 · not started

Drafted cases need the ship review. Queue: c22, c09, c04. Unshipped cases serve old pages (shard `null`). Open: the library shows old tiers for c13 进阶, c02 入门, c03 入门, c09 烧脑; the owner's tiers are the slate's.
CONCEPT-SLATE.md is the plan (权威方案). old-concept-drafts/*.json are SUPERSEDED by the slate (旧稿作废), for scenes only. PRIOR-ANALYSIS.md: why they failed. lane/: specs, cards, drafts, notes, latest dispositions.

## 出货标准 Ship bar
「逻辑自洽即可」：答案唯一，不自相矛盾，凶手钉死，中文自然好读，好玩。At most 2 review rounds (round 2: changed lines only); probe counts are non-blocking. A round = 3 parallel reviewers given only the bar and the exported text: logic, Chinese read-aloud editor, paying-player judge. Fix only breaks, awkward lines and judge confusion.

## 力度 Effort
Write, fix, pack, test, screenshots, ship: `high`. Review and audit (logic, editor, judge, supervisor): `xhigh`.

## 发布流程 Release path
1. JSON at .casework/cases/<slug>.json (gitignored); `node scripts/casefiles12-pack.mjs <slug>`; tools/export.mjs writes reviewer text.
2. `npm ci`; `node scripts/test-casefiles-access.mjs`; `npm run check`; browser QA (after `npm install --no-save --no-package-lock playwright`): `CASEFILES_BROWSER_QA=1 CASEFILES_SCREENSHOTS=<dir> node scripts/test-casefiles-access.mjs`.
3. PR to main; merge only on green scoped `merge-gate` for the exact head (API merge with `sha`); if main moves, merge it in and re-gate. Never bypass.
4. `deploy-cloudflare` runs on main; check `/release-version.json` on morrowwish.vercel.app and morrowwish.pages.dev. Never deploy Vercel.
5. Live: anonymous pages 303 to unlock; logged in, pages equal the local render, show the new lines, one home link, numbers 01-12 (tools/live-check.mjs).
- No `gh`: tools/gh.mjs calls GitHub REST with the git credential token (never printed).
- Token lacks `workflow` scope; pushes touching .github/workflows/ are refused. I dropped the line adding scripts/casefiles12-pack.mjs to `s.casefiles` in test-release-contracts.yml; add it with a scoped token.

## 提取码 Access code
Held only by jxianhua; never commit, log, print or screenshot it. Inline env var only: `CASE_CODE=... node docs/casefiles12-handoff/tools/live-check.mjs c12,c15`.
Open: the players' code verifies via `CASE_DEV_DIGEST` in src/casefiles-access.js (digest in git history). Since #236 only the configured `CASEFILES_SHORT_ACCESS_SHA256` signs sessions. Fix: new code, its verifier in Cloudflare env, then refuse `CASE_DEV_DIGEST`; refusing first locks everyone out.

## 编号 Display numbers
Players see 01-12 (c22=1 ... c16=12); URLs keep IDs. Mapped in handleCasefilesCatalog (src/casefiles-access.js); asserted in scripts/test-casefiles-access.mjs. #238: card kind no longer doubles as CSS class (字条 cards were near-blank).

## jxianhua 对上线 c12 的反馈 (2026-12-19)
「看了上线的案子 案件overview 应该在后面一直显示 图片和文字对齐 电脑版的案子应该证词和问题选项 左右显示 而且不是各答一题 而是两题 扯走鞋怎么表述这么奇怪 炕上也很土气 还有 你要是喊一声爹别出去 放在段落中间非常突兀 还有第二幕甲乙 理由都很莫名其妙 真相的部分句与句不连贯 尤其是最后一段 零零散散拼在一起 孙嫂为什么要说刑三的事呢 说了不是更撇不清关系了吗 刑三走了以后命案就发生了 还有人物关系 时间线 动机没必要 真相就应该写清楚这些」
「男人抢女人鞋这种桥段多少有点恶心 不要多写」
Reading; ALL 12 cases unless marked c12:
- UI: (1) case overview stays visible throughout; (2) images and text line up; (3) desktop: testimony and evidence left, question and options right; (4) two questions per player per act, not one.
- Prose: (5) c12 「扯走鞋」 reads oddly, 「炕上」 rustic; check word choice everywhere; (6) inner lines like 「你要是喊一声爹别出去」 mid-paragraph jar; give them their own beat.
- Logic: (7) act-2 reasons for 甲 and 乙 baffle; (8) c12: why would 孙嫂 raise 邢三 (刑三 above) when it implicates her? Every statement must serve the speaker's interest.
- Recap: (9) 真相 is one connected narrative (last paragraph is fragments); (10) drop 人物关系, 时间线, 动机; 真相 carries them (renderer and test expect six sections today).
- Taste: (11) a man snatching a woman's shoe reads creepy (c12, anywhere): keep the shoe as evidence, mention it once, briefly, neutrally; no detail, nothing sexualizing.

## Logs
ship-lane/: DECISIONS.md, code-review.md (c12, c15).
