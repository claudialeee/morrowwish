# Pawsibly Innocent VIP: art prompts for placeholder story slots

Story frame from STORY-OUTLINE.md (director signed 05:24Z for chapter 1 and the first 3 minutes). Each slot is drawn in CSS as a placeholder (a dusk gradient, a dashed frame and a one-line caption) until real art lands. Existing art is unchanged. Shared style for every slot: soft picture-book gouache, warm indoor light against cold blue night, the house cat Sesame (芝麻) as a small round cat seen from behind or side-on, no text, no numbers, no logos.

## story-porch (opening, before the kitchen guide)
- Where: the story card before room 1 on a fresh save, above "Three kittens live in a box under the porch. Tonight is freezing."
- Wanted: a snowy night porch seen from inside the cat flap; a cardboard box under the porch steps with a faint glow and two or three tiny kitten ears; snow drifting; the warm kitchen light spilling across the frame.
- Size: 720x405 PNG or WebP (16:9, shown up to 380 CSS px wide).
- Target: `src/vip-games/pawsibly-innocent/art/story-porch.webp`; wire it with `.act-story-art[data-slot="porch"]{background-image:url(art/story-porch.webp)}` and drop the dashed `::before` placeholder frame and the caption span.

## story-box (after the first kitchen escape, panel 1)
- Where: above "Sesame drops the fish in the box. A thin black cat steps out of the dark."
- Wanted: inside the porch box: three kittens around one silver fish; behind them, half in shadow, a thin black mother cat (Coal / 煤球) with bright eyes looking straight at Sesame. Tender, a little mysterious.
- Size and wiring: as story-porch, `story-box.webp`.

## story-count (after the first kitchen escape, panel 2)
- Where: above "Morning. Lan counts the fish..." and the hook line about the unopened letter.
- Wanted: a pale winter morning kitchen; Lan (阿岚), about 30, tired, in a market apron, counting fish on a tray by the open fridge; Sesame sitting innocently by the cat flap in the corner; an unopened envelope peeking from a laundry basket through the far doorway.
- Size and wiring: as story-porch, `story-count.webp`.

## Later chapters
Chapters 2-5 and the three endings get slots after outline rev 2 is signed.
