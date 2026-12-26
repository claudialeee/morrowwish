# c23 cover art prompt

Slot: `docs/casefiles12/c23/cover-placeholder.webp`, 720x480 lossy WebP (3:2), the same as the other twelve-case covers. It is the twelve-case cover for 第3案 《一匹夏布》: the library card, start page and desk hero (`/casefiles12/c23/cover.webp`).

The file in the slot now is a flat placeholder: a night canal, a woman with a lantern on the landing, an empty ferry boat, and the moon in mist. It has no text and no spoilers.

The old painting (an old man with bird cages at a frontier gate) belongs to the earlier story and is unchanged. It is still `public/art/casefiles/c23.webp` and `readyArt["23"]`, which the 28-case library keeps using.

To swap in the final art, overwrite the slot file at the same size and format. Then re-embed it as base64 in `twelveArt["23"]` in `src/casefiles-views.js`. The page reads that string, not the file.

Prompt:
Night on a Ming-dynasty Jiangnan canal. A small wooden ferry boat drifts to a stone landing at the back door of a modest scholar's house. A woman in plain clothes holds a paper lantern low at the water's edge; its light falls on a tightly bound reed mat trailing in the water behind the boat's stern. On the boat's deck sits a folded bolt of plain undyed grass-linen on top of a worn, empty tea basket. Two men's silhouettes hesitate on the steps. Mist, reeds in the distance, muted indigo and warm lantern-amber palette, painterly, no text, no visible corpse, no faces in close-up, 3:2.
