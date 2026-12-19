# Prior sessions' case analysis (extracted from transcripts 874072f4 and c23ad0c5, read-only)

## Shared verdict (all 12): rebuild all twelve, keep titles + visual premises
- Correct reason option always the long specific one (guessable)
- Witnesses/records state the solution outright
- Matching-table busywork (rope colors, ticket tears, J2/K8 interfaces, 校验号)
- Dense bureaucratic prose; weak/no twists
- Logic holes (c13 basin voice never explained)
- Legacy mechanics: c11 draftAction "把留存条交守门人", c23 investigate "按原令保住封条", partnerProofPrompt (also c11, c09)
- A/B strictly alternate MCQs ("甲乙双方只是轮流做选择题")
- Too many "mysterious voice" twists (c13, c23, c16, c03, c07): vary mechanisms; c07 must avoid disguise duplication with c22; c23 must avoid c13's hidden-speaker twist
- Covers: c22 and c11 are flat 3D renders; plan was to use embedded readyArt thumbnails for all 12. 7 collection-page icons are placeholders.
- Worker bundle ~3.18 MB gz, near Cloudflare 3 MB free limit: no separate 12-case copy.

## Planned architecture
New twelve-case renderer served only under /casefiles12, story JSON in new shard src/casefiles-payload-15.js (keys edition12:*), library overrides + cover(id). 24-case collection untouched. Each act: A and B get DIFFERENT questions, 6 per case, each needs partner's evidence. Layered wrong-answer feedback, 2-level hints. Recap: full story, timeline, people, foreshadowing, all 6 reasoning entries. Update twelve-case sections of scripts/test-casefiles-access.mjs.

## Per-case redesign outlines
- c22: A 柳生 (干将's last apprentice, on dawn arrest list); B palace 掌镬庖人. Twist: the "眉间尺 head" was a hollow lacquered clay head made by 莫邪 (explains 三日不烂/踔出汤中/瞋目); son alive -> time contradiction. 山客 was 莫邪 herself (cropped hair, burn scar, 吴语 last words "囡/娘" only 柳生 understands). Duo hides clay remains before dawn -> explains 三王墓. Optional ending choice. (A different earlier full pilot exists: ~/morrowish/cf12work/cases/c22.json, A 柳生 账房 / B 许简; A and B same question in acts 1-2, which violates the asymmetry plan.)
- c13: A 老张, B 刘成's wife. Voice = 赵大's wife out of guilt, heard 刘成's last words, speaks through wall crack/back window. Basin from 丁七's batch fired on murder night, 刘成's engraved brass pipe mouthpiece fused in its foot. 赵大 killed 刘成 over the wage ledger.
- c12: A 胭脂, B 王嫂 (secret: waiting for lover 宿介). Shoe at wall is the LEFT shoe; stolen right shoe found at 毛大's -> planted from inside: 胭脂's mother killed the father to stop him punishing/forcing 胭脂 after 毛大's blackmail. 鄂/宿介/毛大 red herrings.
- c02: A 阿秀 (widow, sister of accused 阿根), B 小六 (仵作 apprentice). Victim killed with his own sickle, washed and re-sheathed (knot differs, flies at sheath). Blood smeared on 阿根's sickle overnight in 祠堂. Killer: 里正 (embezzled 修渠银, held 祠堂 key). Note: 24-case test pins c02 phrases.
- c07: NOT finalized. Candidate: the 4:30 "singing" was her new test-pressing record (百代 parcel), so she died earlier; doorman lied innocently about leaving post; alt: lazy postman forged receipt.
- c15: A 沈宁, B 张举 (仵作, 张举烧猪 nod). Dead before fire (no soot); body is manager 许成, not 沈荣 (沈宁 knows brother's crooked finger). 沈荣 faked death to escape 钱庄 debt, framed wife 秦氏, who lied out of fear of 私逃 charge (moved dowry, was at her mother's).
- c11: A 罗小满, B 陈砚 (driver's son, sat in B04 as child). Spring-wound old ticket machine on timer. Mother didn't flee with money: owner 钱老板 embezzled it and locked backstage door. Scrap worker handing out tickets is 罗芸, now scarred and mute, confronting owner before demolition. Cover can use unused theatre painting.
- c04: A 陆辛 (jeweller), B 宋玉 (inn clerk). Goose traces to boss's own family order; glass fake is A's own replica commissioned by boss. Nephew 赵满 swapped stone 16:03-16:13; mastermind = boss, framing 阿添.
- c03: NOT finalized. Candidate: man in shelter claiming to be rescue team is presumed-dead bell keeper 韩伯, tied to B's father's avalanche death, saved the boy. Third bell = signal or doctor's kit bell.
- c23: NOT finalized. Candidate: cage voices = old woman (former 口技 master) or father's whistle. Truth: 韩生 took smugglers' bribes, locked up the five objecting watchmen during a fire, reported them as deserters; bodies under 瓮城 floor.
- c09: A 许麦 (inspector), B 祝平 (registrar). Escorts bribed, put drugged prisoner in "empty" 善堂 coffin to be buried at noon -> ticking clock, she is alive. Young escort drilled air holes. Villains: elder escort + 书办.
- c16: A 郑海 (dispatcher blamed for "关灯"), B 鹿棠 (apprentice's son). Three "sealed cargo boxes" are stasis pods with the three apprentices alive for ten years; station chief 徐衡 hid them and cut 郑海's quote. Screen "3人" = their life signs.

## Useful artifacts on disk
- /tmp/cf12/served/<slug>.txt: full served text with answers resolved; /tmp/cf12 unpack + serve-dump scripts, c02/c11 A-page skeleton HTML, art sheets/thumbnails
- ~/morrowish/cf12work/: schema.mjs, localserver.mjs, shoot.mjs, orig/ served/ readable/ dumps, covers/, shots/ (c22 start/a, c11 a, library), cases/c22.json pilot
- Main checkout scripts/decoded/*.txt (all 12 decoded, incl c22-EDITORIAL)

## Where they stopped
No repo changes. Earlier session stopped after writing the c22.json pilot; research subagent was stopped. Later session had 9 outlines, c07/c03/c23 unfinalized; three API calls never returned and it died at 03:46Z (19:46 local).
