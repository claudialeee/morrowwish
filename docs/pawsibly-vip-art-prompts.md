# Pawsibly VIP: image prompts for the new art slots

This file lists every NEW picture slot on this branch. Existing public art is not touched.
For each slot it gives the file name, size, format and path, an image-generation prompt, and what stands in today.
A final picture replaces the file at the same path, with the same name, size and format. No code change is needed.

## Shared style (every prompt below)
- Flat pastel storybook look, as in the public Pawsibly sprites (`public/pawsibly-innocent/game.js`: `catDraw`, `vaseDraw`, `boxDraw`, `vacuumDraw`) and `public/art/pawsibly-scene.svg`.
- Rounded shapes; no outlines, or very soft ones; one gentle drop shadow at the bottom; soft light from the top left.
- Not allowed: text, letters, numbers, emoji, logos, watermarks, real people's faces, photographic or 3D looks, heavy gradients, dark or black backgrounds, frames or borders.

## 1. Act-innocent board tiles (act.js `ART_SRC`). Both hold my own placeholders now.
Each is drawn over exactly one board tile, so it must read at about 40-60 CSS px on a phone.
If a file is missing, act.js draws the same shapes itself.

| File | Size / format | Path | Placeholder today | Prompt |
|---|---|---|---|---|
| act-dog.webp | 168 x 168 px, WebP, transparent | src/vip-games/pawsibly-innocent/art/act-dog.webp | my own: a tan rounded dog in side view, facing right, with a blue collar and a gold tag | A small friendly cartoon dog seen from the side, facing right, standing on all fours mid-trot, nose slightly raised as if sniffing. Round body, floppy brown ear, short wagging tail. Warm tan fur #e3b583 with darker paws and ear #c99a6b / #b4815a, cream muzzle #fff1dc, a pale blue collar #8fb7d9 with a little gold tag #f5be70. Flat pastel storybook style matching a soft lavender/peach cat game. Centred, filling about 80% of the square, soft shadow under the paws, transparent background. It must face right: the game mirrors it to face left. |
| act-door.webp | 168 x 168 px, WebP, transparent | src/vip-games/pawsibly-innocent/art/act-door.webp | my own: a rounded wooden door with two panels, a brass knob and a keyhole plate | A closed, cosy wooden interior door seen straight on, filling the whole square like a floor tile. Rounded top corners, two soft raised panels, a small brass knob #f5be70 on the right and a little keyhole plate in the middle. Warm wood #c99a78 / #ddb48f with a darker frame #b98a6c, in the library's palette (wall #ddbd97, floor #f3e8d9). Flat pastel storybook style, soft shadow along the bottom edge, transparent background, no lock icon or text. |

## 2. Room stickers for the classic copy (classic/game.js `ROOM_ART`): 16 slots, no placeholder from me
The art worker (vip8-art-pawsibly) makes these. Until a file exists the sticker stays hidden: it shows only after the picture loads.
Size / format for every row: 160 x 160 px, WebP, transparent. It is shown at 40 x 40 CSS px, so it must read at that size.
Each shows one object or a tiny group of objects, centred, filling about 80% of the square.
Path: `src/vip-games/pawsibly-innocent/art/<file>`.
Palette: the room's own wall and floor colours from the public game (`SCENES`), plus the accents listed.

| File | Room (en / zh) | Prompt (subject) | Palette |
|---|---|---|---|
| room-01.webp | The Sunny Lounge / 阳光客厅 | a plump armchair in a patch of sunlight with a small rug | wall #f5cdb9, floor #fff0db; accents #e4c8e8, #ffd16e |
| room-02.webp | Kitchen Caper / 厨房偷吃计划 | a frying pan on a stove with one fish tail sticking out | wall #f4d6aa, floor #fff2df; accents #ffb965, #8f7f96 |
| room-03.webp | The Laundry Incident / 洗衣房事件 | a round-door washing machine with a sock hanging out | wall #c5e4db, floor #e8f4f0; accents #a9d4dc, #f4a7b9 |
| room-04.webp | A Very Loud Nap / 午睡大骚动 | a soft pillow and a blanket on a small bed | wall #ddc6e8, floor #f6edfa; accents #d7c3ea |
| room-05.webp | Library of Secrets / 图书馆秘密 | a short stack of books with a little brass key | wall #ddbd97, floor #f3e8d9; accents #b98a6c, #ffd16e |
| room-06.webp | The Great Plant Plot / 盆栽大阴谋 | a leafy potted plant with two fallen leaves | wall #c7dfb1, floor #e9f1d9; accents #9fcd86, #d48c66 |
| room-07.webp | Midnight Snack Club / 午夜零食俱乐部 | an open fridge glowing softly at night, a milk carton inside | wall #aebfe3, floor #dfe6f4; accents #ffe7a3; cool moonlight |
| room-08.webp | The Grand Alibi / 终极喵喵大暴走 | a magnifying glass over a tiny paw print | wall #d9adc7, floor #fff0e4; accents #edbdca, #f5be70 |
| room-09.webp | Morning Roll Call / 清晨点名 | a kitchen clipboard checklist next to a fish bowl, morning light | wall #f4d6aa, floor #fff2df; accents #ffd16e, #ffb965 |
| room-10.webp | Sock Tribunal / 袜子审判庭 | one striped sock on a tiny wooden judge's stand | wall #c5e4db, floor #e8f4f0; accents #f4a7b9, #c99a78 |
| room-11.webp | Garden Siesta / 花园午睡 | a straw sun hat resting on grass with a few leaves | wall #ddc6e8, floor #f6edfa; accents #f5d28e, #9fcd86 |
| room-12.webp | Creaky Greenhouse / 嘎吱温室 | a small glass greenhouse with one loose floorboard in front | wall #c7dfb1, floor #e9f1d9; accents #d8eecf, #ba8143 |
| room-13.webp | Moonlit Library / 月光图书馆 | an open book on a reading stand under a crescent moon | wall #aebfe3, floor #dfe6f4; accents #fff4dc, #ffe7a3; cool moonlight |
| room-14.webp | Vacuum Maze / 扫地机迷宫 | a round robot vacuum at a corner of a hallway rug | wall #ddbd97, floor #f3e8d9; accents #c8cdf0, #e98087 |
| room-15.webp | Midnight Snore / 深夜鼾声 | a night cap and a small alarm clock on a bedside table | wall #aebfe3, floor #dfe6f4; accents #fff4dc; cool moonlight |
| room-16.webp | The Final Alibi / 最终不在场证明 | a small trophy with a paw-print badge on a cushion | wall #d9adc7, floor #fff0e4; accents #f5be70, #edbdca |
