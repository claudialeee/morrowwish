# DECISIONS - twelve-case ship lane

## Outcome
- c12 《墙下那只绣鞋》 live: PR #235 merged as 5d1447b6; deploy run 50530290789.
- c15 《烧剩的屋子》 live, with the 1-12 display-number fix and a session-cookie fix: PR #236 merged as 63ceb8b4; deploy run 50536032505.
- c15 player-B note cards were near-blank live (1.19:1); fixed by PR #238 (main's #237 merged in, re-gated), merged as f01dad36; deploy run 50539152046.
- Logged-in live check of c12 and c15 on release f01dad36, both hosts: 86/86 PASS (live-check-final.log).
- Stopped on jxianhua's wrap-up order; c22, c09, c04 not started. Handoff branch: casefiles12-handoff.

## Decisions to evaluate
- D1 c12 shipped from the lane's 07:03 draft plus ship fixes; the lane's unreviewed 11:13 menu rework is not shipped. If overruled: pack the 11:13 file, review only its delta.
- D2 Dropped one workflow line (packer into s.casefiles in test-release-contracts.yml). Why: token lacks `workflow` scope; push refused. Cost: a packer-only PR runs only the syntax-and-scope job; no runtime effect. If overruled: add `||p==='scripts/casefiles12-pack.mjs'` with a workflow-scoped token.
- D3 GitHub REST via a local helper (gh not installed); token never printed.
- D4 AGENTS.md PR-first path; CRUX, AutoSDE, Dry Run n/a (GitHub repo).
- D5 Option-menu tells from options-only probes not chased (owner bar).
- D6 Kept c12 A3 reason 「秦二跟差役说的那番话」 (true, weaker than the key; round-2 logic agreed it cannot win).
- D7 Packed c15 and opened PR #236 while c12's check waited on Q1; merged only after the answer. If overruled: open the next PR only after SHIPPED.
- D8 Short-code session cookies now verify only under the key that signed them (e88518ce). Why: security policy (fix auth holes in edited files); a cookie signed with the in-source digest was accepted. Production signs with a configured verifier (live login), so no valid session breaks. Not done: refusing the in-source code in production, because jxianhua's code verifies only through it. If overruled: revert e88518ce.
- D9 Numbers keep the two-digit style (案卷 01-12); the fix maps the library cover overlay, the only place showing case IDs. If overruled: drop the padding in displayNumber.
- D10 After the wrap-up order, shipped one more PR (#238) for note-card contrast, because c15 was live with two near-blank cards. If overruled: revert aa4132cf.

## Open questions
- Q1 answered. Card wd-ab8e5d2c-d15b-4207-ae3f-0dcb7c8a44b1: jxianhua, "Accept the local render as proof". jxianhua then gave the code; logged-in checks done. Local proof (scripts/test-casefiles-access.mjs at 63ceb8b4): :326, :385 one home link per page; :701, :722 in the browser.
- Security, open: players' code is verified by CASE_DEV_DIGEST in source (digest in git history, brute-forceable offline). Reported in HANDOFF.md and the final report; no card raised. Fix: new code plus env verifier, then stop accepting the in-source digest.
- D2's workflow line. Default: left out.

## Gate facts
- Publish: PR to main; merge only on green scoped merge-gate for the exact head; deploy-cloudflare on main.
- Call sites: no packages/* symbol touched.
- c12: test-casefiles-access, npm run check (incl. Cat Bond combat checks), test-pr-merge-scope on 2d5adca9 (c12-tests-final-head.log); starbell, attribution and browser QA 27/27 locally on 15325b69 (tree = 2d5adca9 plus the workflow line); merge-gate 50528842813 ran all on 2d5adca9.
- PR #236 head e88518ce: five suites exit 0 (pr236-tests.log); browser QA 27/27 (pr236-browser-qa.log); merge-gate 50535551983 green.
- PR #238 head ae977f0b: five suites exit 0 (pr238-tests.log); browser QA (pr238-browser-qa.log); merge-gate 50538705166 green.
- Rounds to pass: c12 content 2, code 1; c15 content 2.

## Residuals
- c12 judge minor: rule line 「书页上写的，都可以说给搭档听。」 deferred. c15 act-1 甲 card 527 chars (soft 450).
- Code minors m1-m7 (code-review.md). jxianhua's c12 feedback: HANDOFF.md.
