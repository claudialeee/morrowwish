# code-review.md - twelve-case ship lane (casefiles12-shipper)

Owner bar: 「逻辑自洽即可」 (logically self-consistent, clear, natural readable Chinese, fun for a paying pair). Max 2 content rounds per case. Reviewers got the owner bar and the exported A/B/recap text only, never the author's rationale. Full reports: `c12-r1-logic.md`, `c12-r1-chinese.md`, `c12-r1-judge.md`, `code-r1.md`, `c12-r2-logic.md`, `c12-r2-chinese.md`.

## c12 《墙下那只绣鞋》

Source: review lane `cases/c12.json` (lane round-3 draft, sha256 2850c24e...), packed unchanged as the round-1 text.

Round 1: c12 content, lane round-3 draft (round-1 export). Logic FAIL (1 blocking, 6 minor); Chinese editor FAIL (1 blocking, 10 minor); paying-player judge PASS (0 blocking, 3 minor; 6/6 conclusions and 6/6 reasons right on first pick). 2 blocking total, 0 pre-existing. All blocking fixed in commit 15325b69 (rebuilt unchanged as 2d5adca9; see note).
Round 1: code, `origin/main...HEAD` (9c4a7b84) plus the c12 shard. Correctness + security lenses. PASS: 0 blocking, 7 minor, 3 pre-existing.
Round 2: c12 delta only (commit 15325b69 = shard in 2d5adca9, round-2 export, diff `c12-r1-to-r2.diff`). Logic PASS (0 findings); Chinese editor PASS (0 findings).
Rounds to pass: c12 content 2; code 1.

Note: the unpushed branch was rebuilt (HEAD 2d5adca9) to drop one line in .github/workflows/test-release-contracts.yml after GitHub refused the push (token lacks `workflow` scope). The tree differs from the reviewed tip only in that line; fast suites re-run green on 2d5adca9 (`c12-tests-final-head.log`). The local browser QA (27/27, `c12-browser-qa.log`) ran on 15325b69, before the rebuild; CI merge-gate ran the same QA on 2d5adca9 (run 50528842813, success). The code PASS was given on a tree that still had the trigger line, so its CI-scope claim "a packer-only PR runs the casefiles test" no longer holds: a packer-only PR now runs only the syntax-and-scope job (DECISIONS D2). PR #235's own gate is unaffected.

Supervisor (CLAUDE.md), c12 round 1: FAIL on process items only (`c12-supervisor.md`): logged-in live check outstanding (settled by jxianhua: local render accepted as proof), c15 PR opened before c12 closed (DECISIONS D7), stale DECISIONS.md, D2 gate cost undisclosed, decision card id missing. Content verified: shard = reviewed round-2 JSON, both blocking items fixed.

### Round 1 content dispositions
- Logic B1 (A3 reason C 「孙嫂门框上扯断的那截红线」 true and half the keyed proof; hint 2 steers to it): FIXED. C -> 「扯鞋那人昨夜揣走的那只鞋」 (false). Keyed D 「昨夜孙嫂家门前那段路」 -> 「昨夜孙嫂家门口那一阵」 (also judge m1, Chinese m1, logic m1). Recap A3 explain adds 「可单凭这截红线，说不出鞋后来到了谁手里。」
- Chinese B1 (A1 reason D 「孙嫂在墙头上瞧见的那只鞋」 reads as the true shoe in the fist): FIXED -> 「孙嫂瞧见落在墙头上的那只鞋」.
- Logic m3 / judge m3 (B1 reason C 「巧儿一直点着的那盏灯」 can read true): FIXED -> 「巧儿听见锣才点上的那盏灯」.
- Logic m4 (孙嫂 act 2 says she does not know whose lantern; act 3 says she saw 秦二): FIXED -> 「打灯笼的瞧见了什么，这一整天你都不敢往那上头想。」
- Logic m5 / Chinese m5 (B3 explain leans on the gong): FIXED -> 「巧儿二更的梆子都听见了，巷口要是敲过三更，她不会漏掉；」
- Logic m6 / Chinese B1 rider (A1 hint 1 assumes 巧儿 knows 孙嫂 came over the wall): FIXED -> 「她头一个赶过来那会儿」 (not 「头一个进院」, the keyed reason's word).
- Logic m2 (A3 reason B 「秦二跟差役说的那番话」 true but weaker than D): DECLINED. It is evidence only after the shoe chain names 秦二, so it never beats D; round 2 logic agreed.
- Chinese m2 (act-1 甲 card: 她 after 你娘): FIXED, kept within the 450-char card budget (「孙嫂来得比街坊都快，把你堵在屋里。你娘走那年，孙嫂一边给你梳头……街坊说，」).
- Chinese m3 (「你要是喊一声“爹，别出去”……」 reads as condition + result): DECLINED. Deliberate unfinished regret, accepted by earlier read-aloud passes; the card is at its length budget.
- Chinese m4, m6, m7, m8, m9, m10 (recap 人倒下, A1 explain 鞋还在手上, 三更该打更了, timeline 7 label, A1 hint 2 doubled 那, B2 card 你就当): all FIXED as proposed.
- Lane round-3 Chinese item not raised by this lane's editors: the lead and recap phrase 「女儿三天前叫人抢走的那只红绣鞋」 / 「冯家闺女叫人抢走的那只鞋」 can garden-path as the girl being snatched; it resolves within the phrase. RESIDUAL (minor), candidate for a c12 follow-up.
- Judge m2 (secret-keeping lines may make a player hold back; add 「书页上写的，都可以说给搭档听。」 to the shared rule line): DEFERRED. The rule line is shared renderer text for all twelve cases; per-question hints already say whom to ask. Logged as a residual.

### Round 1 code dispositions (code-r1.md)
- m1 letter-spread guarantee fails for 3-option lists (views.js:70-71): NOTED. c12 uses 4 options on every list; revisit when a 3-option case ships.
- m2 packer byte-identity only within one Node/zlib build: NOTED. Only churns a shard on re-pack; no runtime effect.
- m3 test gaps (no `< > & " '` in the escape fixture; own-role explain leak check; /casefiles10/ alias; merge-scope fixtures for shards 15-26): NOTED as follow-up; reviewer confirmed every field is escaped today and that a shard-only change triggers browser QA and deploy.
- m4 cover cache keyed by slug only: NOTED, unreachable in production (one views module).
- m5 HEAD 200 without rendering: NOTED, same as legacy pages.
- m6 browser QA run count inside the 25-minute gate: NOTED; local run timing in `c12-browser-qa.log`.
- m7 packer docs cite gitignored `.casework/SPEC.md`: NOTED.
- Pre-existing p1 (merge gate never syntax-checks `_worker.js`), p2 (cookie signing key derivable from source; dev short code accepted in production), p3 (site/Worker-only deploys skip test-casefiles-access): reported once, block nothing; p2 recorded in DECISIONS.md and HANDOFF.md and reported in the final report; no decision card raised.
- By design: answers checked client-side (option hashes + base64 recap in the role page).

## c15 《烧剩的屋子》

Source: review lane `cases/c15.json` (09:25 draft, sha256 7a7ec922...), packed unchanged as the round-1 text. Full reports: `c15-r1-logic.md`, `c15-r1-chinese.md`, `c15-r1-judge.md`, `c15-r2-logic.md`, `c15-r2-chinese.md`; delta `c15-r1-to-r2.diff`; shipped text `c15-A.txt`, `c15-B.txt`, `c15-reveal.txt`.

Round 1: c15 content, lane 09:25 draft (round-1 export). Logic PASS (0 blocking, 4 minor); Chinese editor FAIL (1 blocking, 12 minor); paying-player judge FAIL (1 blocking, 6 minor). 2 blocking total, 0 pre-existing. Both blocking fixed with 23 text edits; answer keys unchanged.
Round 2: c15 delta only (round-2 export). Logic PASS (0 findings; the act-2 甲 key is now unique and the A page alone cannot settle its reason); Chinese editor PASS (0 findings).
Rounds to pass: c15 content 2. No code changed (shard src/casefiles-payload-20.js only).

### Round 1 content dispositions
- Judge B1 (act 2 甲 「后排那些糠包，是谁捣的鬼？」: nothing rules out the brother, and A's page leans that way): FIXED. A act-2 card adds 「可哥哥信账房信了十年，进仓从来只看前排。」; the A2 recap adds that 沈荣 only checked the front row (甲本) and the bran cannot be blamed on the outside buyers; option A -> 「是哥哥拿糠充米，押给了钱庄」 (also Chinese m6).
- Chinese B1 (recap 第一幕 甲本 explanation unclear): FIXED -> 「灯没倒过，也没碰过床；窗外扔进来的松明，也弄不空灯盏。」
- Logic m1 / judge m1 (lamp-oil smell sits in the 帐子 sentence, so decoy C competes): FIXED. B act-1 card splits the sentence and moves the 米仓 sentence to the paragraph end (also Chinese m7).
- Logic m2 / judge m2 (B3 decoy 「秀才记着的那笔旧账」 reads as the clan rule): FIXED -> 「秀才跟哥哥的那笔旧账」.
- Logic m3 (A act-2 「今日要卖的那一半」 is a B-page fact): FIXED -> 「兴许是在挑今日要卖的米」.
- Chinese m1 (B2 prompt), m2 (B3 card, which way the 斗 turns), m3 (B3 hint 2 and recap: 秦氏's one request), m4 (叫 as passive, three spots -> 被), m5 (recap 第二幕 乙本), m8 (睡死 -> 睡沉), m9-m12 (B act-1 card, hint 2, recap 第一幕 乙本): all FIXED (wording in `c15-r1-to-r2.diff`).
- Judge m3 (act-2 甲 hint 2 also fits 孙掌柜's 「仓里三百石」): DECLINED. After the B1 fix only 许成's line is about the back-row bags; round-2 logic confirmed the key is unique.
- Logic m4, judge m4, m5, m6 (shoe vs curled foot, posture relay, the brother's shoes, 上个月 vs three years): NO CHANGE; each reviewer said none is needed.
- Validator soft warning (pre-existing in the lane draft): act-1 甲 card 527 chars, soft limit 450. RESIDUAL; read-aloud passed it.

## PR #236 code (display numbers, session cookie) and PR #238 (note-card contrast)

Changes: d0ec85b6 (library cover overlay mapped to the 1-12 display number; static and browser assertions), e88518ce (short-code session cookies verify only under the key that signed them; forged-cookie assertion), aa4132cf (card class `kind-<kind>` so note cards no longer inherit the page `.note` colour; card-contrast browser assertion).
Negative checks: each new assertion fails on the unfixed code (library cover number; cookie signed with the in-source digest accepted; c15 B card contrast 1.19).
Live: logged-in check of c12 and c15 on both hosts after #236, 86 checks PASS (`live-check-c12-c15.log`); production signs sessions with a configured verifier, so e88518ce logs nobody out.
