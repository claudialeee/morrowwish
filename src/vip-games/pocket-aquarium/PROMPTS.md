# Pocket Aquarium VIP: art prompts for placeholder slots

Slots drawn in code as placeholders until real art lands. Existing art is unchanged.

## A1. The silhouette fish (album's last page, story chapter 1)
- Where: the album's last page and the first Day 1 result card ("??? · let go with Pearl" / 「？？？ · 和珍珠一起放走的」). The placeholder is the existing orange fish from paintFish(), drawn into a 160x92 canvas and blacked out by CSS (`.g-sil canvas{filter:brightness(0)}`).
- Wanted: one rare fish that is none of the three tank colours, shown only as a dark silhouette until the hidden ending. A longer, finned shape than the tank fish (a ribbon tail, a small crest), so a player can tell it is a different fish even in black. Second image: the same fish in full colour for the hidden ending (pearl white with a soft blue-violet sheen), in the tank's flat, rounded style.
- Size: 320x184 PNG each (shown at 80x46 to 160x92 CSS px), transparent background.
- Targets: `src/vip-games/pocket-aquarium/_shared/art/silhouette-fish.png` (dark) and `silhouette-fish-colour.png`.
- Must not appear: text, a frame, or any existing fish's exact shape.
