# Finale ritual shield and reconciliation art handoff

Base branch: fix/starbell-release-review-regressions. The first encounter attacks an independent ritual shield, not Luna. Luna is staged at the back of the playable area and has no enemy HP or damage target. The second battle against the Memory Devourer remains unchanged.

Deliver 7 WebP assets only, on a separate art branch; do not change gameplay, dialogue, tests or deploy.

## Battle sprites (transparent, 768×768 recommended)
- public/cat-bond/assets/combat/ritual-luna-casting.webp — existing canonical Luna, dark indigo ritual attire, standing and holding the bell cord with concentration/fear, not malicious. Whole silhouette, paws visible, front three-quarter view. No large spell effect or separate background.
- public/cat-bond/assets/combat/ritual-shield-idle.webp — separate compact floating protective spell, a luminous golden ring with indigo/violet glass-like resonant layers and small ancient bell motifs. No cat silhouette. A distinct target that is readable on a small phone.
- public/cat-bond/assets/combat/ritual-shield-pulse.webp — exactly the same shield, same center, size and alpha bounds, with its energy brightening before an outward pulse. No baked-in red warning zone. Runtime draws the actual telegraph.

## Story paintings (native 16:9 wide 1920×1080, 9:16 tall 1080×1920)
- public/cat-bond/assets/core-art-remaster/story/finale-luna-paw.webp
- public/cat-bond/assets/mobile-portrait/story-finale-luna-paw.webp
  B-02 lines 0–2: after the spell is interrupted, Luna lowers her head, exhausted and frightened but uninjured. Hero approaches and reaches out a paw; the cats make gentle contact. Neither has wounds. Both characters clearly visible, natural feline anatomy; close emotional interaction, not standing portrait montage.
- public/cat-bond/assets/core-art-remaster/story/finale-luna-release.webp
- public/cat-bond/assets/mobile-portrait/story-finale-luna-release.webp
  B-02 lines 3–5: Luna willingly releases the bell cord, visibly open paw, cord falling away, fading ritual light. Hero remains beside her, not forcing her. The threat of the Devourer is suggested off-screen, not a new boss design. This is a choice, not defeat.

Reference canonical assets: combat/star-bell-arena-lock-wide.webp, mobile-portrait/battle-finale-lock.webp, core-art-remaster/story/b04-reunion.webp, mobile-portrait/story-b04-reunion.webp, core-art-remaster/leads/muling.webp and player.webp (all relative to public/cat-bond/assets). Match character identities, proportions, established watercolor style, costume, sanctuary geometry and light continuity. Preserve the actual protagonist convention in the existing story paintings. Keep critical faces, paws and cord above bottom ~30% text safe zone; no text or UI baked into art. Portrait compositions must be native, not crops. Transparent sprites must have clean alpha without checkerboard or hard matte, common pivot and consistent scale.

No replacement of existing arenas, Devourer, reunion or key paintings. Use distinct new assets only. Check all seven images individually and return branch/commit plus exact paths.
