# Morrow Wish background-music licenses

The four original background recordings below are public-domain / **CC0** tracks distributed by the FreePD music library; the VIP games' newer scene music (sections further down) is mostly **CC BY 4.0** (Kevin MacLeod, Scott Buckley) and must keep its attribution. These recordings are **third-party works**, not exclusive compositions owned by Morrow Wish. The existing sound effects are separate.

Library and licensing: https://en.freepd.cn/music (CC0, including commercial games and apps).

| Game | Track | FreePD genre | MP3 source |
| --- | --- | --- | --- |
| Tiny Town | Happy Whistling Ukulele | Upbeat | https://en.freepd.cn/api/music/5570626561742f48617070792057686973746c696e6720556b756c656c652e6d7033 |
| Flip Dash | Inventing Flight | Upbeat | https://en.freepd.cn/api/music/5570626561742f496e76656e74696e6720466c696768742e6d7033 |
| Parcel Panic | Funshine | Upbeat | https://en.freepd.cn/api/music/5570626561742f46756e7368696e652e6d7033 |
| Pocket Aquarium | Connecting Rainbows | World | https://en.freepd.cn/api/music/576f726c642f436f6e6e656374696e67205261696e626f77732e6d7033 |

The selected files are served as `audio/mpeg` by FreePD's download endpoint. The paid VIP copy of Pocket Aquarium serves the same CC0 recording from its own folder (`src/vip-games/pocket-aquarium/music/connecting-rainbows.mp3`, unchanged FreePD file, sha256 `85f77462…efb81a`), so it has no third-party request. All four game pages preload their respective recording. Each game attempts autoplay and loops the chosen track through a native HTML audio element, honoring the browser's autoplay rules and the independent music switch.

Earlier AERIS Lo-fi selections were retired because they were too similar and bass-forward. They must not be used as a silent fallback.

## Short-video soundtrack policy (2026-11-21)

The older batch of promotional videos was **rejected and unpublished**. It reused
Happy Clappy Loop across every game. The replacement workflow must use the
independent seven-track catalog in `promotion/promo-music-catalog.json`:

| Video | Licensed recording | License |
| --- | --- | --- |
| Pawsibly Innocent | Happy Clappy Loop · OwlishMedia | CC0 1.0 · OpenGameArt |
| Cat Bond | My Giant Bunny Friend · FreePD | CC0 |
| Tiny Town | Happy Whistling Ukulele · FreePD | CC0 |
| Elsewhere | Easy Lemon · Kevin MacLeod | CC BY 4.0 |
| Flip Dash | Inventing Flight · FreePD | CC0 |
| Parcel Panic | Funshine · FreePD | CC0 |
| Pocket Aquarium | Connecting Rainbows · FreePD | CC0 |

**Mandatory attribution for any Elsewhere short using Easy Lemon:**
“Easy Lemon by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0.
https://creativecommons.org/licenses/by/4.0/” Include this in the post description
and preserve the attribution if the video is reposted. The master reel needs it
whenever that excerpt's audio is audible.

Before recording, run `node scripts/fetch-promo-audio.mjs` to retrieve and
validate the recorded audio files. The renderer fails if a track is missing,
undecodable or duplicated. The 7-game montage uses the audio from each individual
clip with short crossfades. This is a track-selection and QA fix; it **does not
mean** the previously rejected videos have been redesigned or approved.

## VIP scene music: Cat Bond, Flip Dash, Parcel Panic (2026-12-26)

jxianhua picked one recording per scene on 12-26 (Kevin MacLeod, incompetech.com, and Scott Buckley, scottbuckley.com.au, CC BY 4.0; the four FreePD recordings are CC0). The VIP games serve each original MP3 from their own `music/` folder, so nothing streams from another site (freepd.com closed; its mirror refuses this site). The FreePD files come from the Internet Archive copy of freepd.com (https://archive.org/details/freepd). Each game shows the attribution lines below in a Music credits line and in the music button's tooltip.

| Game | Scene | Track | File | Attribution shown |
| --- | --- | --- | --- | --- |
| Cat Bond | intro | Amberlight | `src/vip-games/cat-bond/music/amberlight.mp3` (sha256 `3cce8ecd622a870c…`) | "Amberlight" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Cat Bond | yard | My Giant Bunny Friend | `src/vip-games/cat-bond/music/my-giant-bunny-friend.mp3` (sha256 `696d1e335debd934…`) | "My Giant Bunny Friend" by Kevin MacLeod, FreePD.com (CC0) |
| Cat Bond | map | On My Way | `src/vip-games/cat-bond/music/on-my-way.mp3` (sha256 `4e5c1789ecd9ee44…`) | "On My Way" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Cat Bond | sakura | Senbazuru | `src/vip-games/cat-bond/music/senbazuru.mp3` (sha256 `354a4ed1a0f908a9…`) | "Senbazuru" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Cat Bond | creek | Solace | `src/vip-games/cat-bond/music/solace.mp3` (sha256 `bb54696d9b49e60d…`) | "Solace" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Cat Bond | volcano | River of Io | `src/vip-games/cat-bond/music/river-of-io.mp3` (sha256 `f7c36c66bb764ce9…`) | "River of Io" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Cat Bond | ruins | Melodie Victoria | `src/vip-games/cat-bond/music/melodie-victoria.mp3` (sha256 `b498c08bcb79f000…`) | "Melodie Victoria" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Cat Bond | story | Almost New | `src/vip-games/cat-bond/music/almost-new.mp3` (sha256 `3cb29102881aa9cb…`) | "Almost New" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Cat Bond | ending | Reawakening | `src/vip-games/cat-bond/music/reawakening.mp3` (sha256 `59923ffab0832c3a…`) | "Reawakening" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Cat Bond | battle | Jungle Mission | `src/vip-games/cat-bond/music/jungle-mission.mp3` (sha256 `241703a79c0313c2…`) | "Jungle Mission" by Kevin MacLeod, FreePD.com (CC0) |
| Cat Bond | finale | Born Of The Sky | `src/vip-games/cat-bond/music/born-of-the-sky.mp3` (sha256 `0d2f6a8b048a0f1a…`) | "Born Of The Sky" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Flip Dash | map | Pinball Spring 160 | `src/vip-games/flip-dash/music/pinball-spring-160.mp3` (sha256 `740d06af517f5983…`) | "Pinball Spring 160" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Flip Dash | levels | Inventing Flight | `src/vip-games/flip-dash/music/inventing-flight.mp3` (sha256 `916e736efa3caed4…`) | "Inventing Flight" by Kevin MacLeod, FreePD.com (CC0) |
| Flip Dash | boss | Simulacra | `src/vip-games/flip-dash/music/simulacra.mp3` (sha256 `f65439c7685594e6…`) | "Simulacra" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Flip Dash | daily | Laserpack | `src/vip-games/flip-dash/music/laserpack.mp3` (sha256 `9da19607351c5073…`) | "Laserpack" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Parcel Panic | hub | Hustle | `src/vip-games/parcel-panic/music/hustle.mp3` (sha256 `8acbe21e78162eb1…`) | "Hustle" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Parcel Panic | shift | Funshine | `src/vip-games/parcel-panic/music/funshine.mp3` (sha256 `b98b226927367a97…`) | "Funshine" by Kevin MacLeod, FreePD.com (CC0) |
| Parcel Panic | rush | Le Grand Chase | `src/vip-games/parcel-panic/music/le-grand-chase.mp3` (sha256 `7091f15317fb124a…`) | "Le Grand Chase" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Parcel Panic | night | Ultralounge | `src/vip-games/parcel-panic/music/ultralounge.mp3` (sha256 `e03261bf6692ed0e…`) | "Ultralounge" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |
| Parcel Panic | tracks | Hackbeat | `src/vip-games/parcel-panic/music/hackbeat.mp3` (sha256 `be06327a3578250c…`) | "Hackbeat" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/ |

## VIP scene music: Pawsibly Innocent, Pocket Aquarium (2026-12-26)

Self-hosted original MP3s in each game's `music/` folder (no streaming), all CC BY 4.0 and credited in the game (Pawsibly menu `#musicCredit`, Pocket Aquarium credits in `game.js` and a static line in `index.html`). Pocket Aquarium keeps the CC0 FreePD "Connecting Rainbows" listed above.

| Game | Scene | Track | File | Attribution (CC BY 4.0 credit; the in-game line may differ in wording) |
| --- | --- | --- | --- | --- |
| Pawsibly Innocent | menu | Special Ops | `src/vip-games/pawsibly-innocent/music/special-ops.mp3` (sha256 `232493b64c7dab16…`) | "Special Ops" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Pawsibly Innocent | day 1 | Marty Gots a Plan | `src/vip-games/pawsibly-innocent/music/marty-gots-a-plan.mp3` (sha256 `948e7a1253da8af5…`) | "Marty Gots a Plan" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Pawsibly Innocent | day 2 | Sneaky Snitch | `src/vip-games/pawsibly-innocent/music/sneaky-snitch.mp3` (sha256 `db1710333d68a215…`) | "Sneaky Snitch" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Pawsibly Innocent | result | Monkeys Spinning Monkeys | `src/vip-games/pawsibly-innocent/music/monkeys-spinning-monkeys.mp3` (sha256 `a5bb345c23849ad0…`) | "Monkeys Spinning Monkeys" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Pawsibly Innocent | classic | Investigations | `src/vip-games/pawsibly-innocent/music/investigations.mp3` (sha256 `699f7a3cd227dfe5…`) | "Investigations" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Pocket Aquarium | menu | Enchanted Journey | `src/vip-games/pocket-aquarium/music/enchanted-journey.mp3` (sha256 `9ada17171c3f3b40…`) | "Enchanted Journey" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Pocket Aquarium | currents | Aquarium | `src/vip-games/pocket-aquarium/music/aquarium.mp3` (sha256 `1f52f8d577c4ff6c…`) | "Aquarium" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Pocket Aquarium | story | Cicadas | `src/vip-games/pocket-aquarium/music/cicadas.mp3` (sha256 `6260cfd4c5bd02b6…`) | "Cicadas" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Pocket Aquarium | festival | Luminance | `src/vip-games/pocket-aquarium/music/luminance.mp3` (sha256 `a3b1a1fde9beb113…`) | "Luminance" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |

## VIP scene music: Tiny Town, Elsewhere (2026-12-26)

Self-hosted original MP3s, all CC BY 4.0. Tiny Town credits each track in its scene-music credits (`tiny-town/scene-music.js`) and Forever Sunday in `sunday/sunday.js`; the town track stays the CC0 FreePD "Happy Whistling Ukulele" (`happy-whistling-ukulele-mono.mp3`). Elsewhere credits every world track in its credits panel (`dreams.js`) and the page footer (`index.html`); "Carefree" (Kevin MacLeod, CC BY 4.0) was already shipped for the home world.

| Game | Scene | Track | File | Attribution (CC BY 4.0 credit; the in-game line may differ in wording) |
| --- | --- | --- | --- | --- |
| Tiny Town | title | Journeys | `src/vip-games/tiny-town/_shared/audio/journeys.mp3` (sha256 `86c70eeb02654b46…`) | "Journeys" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Tiny Town | travel | Wanderlust | `src/vip-games/tiny-town/_shared/audio/wanderlust.mp3` (sha256 `1dda9c6a8ca852e1…`) | "Wanderlust" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Tiny Town | evening | Evening | `src/vip-games/tiny-town/_shared/audio/evening.mp3` (sha256 `45e91c3a804bab0a…`) | "Evening" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Tiny Town | boss | Sunday Dub | `src/vip-games/tiny-town/_shared/audio/sunday-dub.mp3` (sha256 `641a354657b10af8…`) | "Sunday Dub" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Tiny Town | ending | The Long Way Home | `src/vip-games/tiny-town/_shared/audio/the-long-way-home.mp3` (sha256 `ff17b42958379dce…`) | "The Long Way Home" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Tiny Town | free days | Castles in the Sky | `src/vip-games/tiny-town/_shared/audio/castles-in-the-sky.mp3` (sha256 `5a3e8e5cb7e848f3…`) | "Castles in the Sky" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Tiny Town | classic | Happiness | `src/vip-games/tiny-town/_shared/audio/happiness.mp3` (sha256 `8383bbe1a6887c4f…`) | "Happiness" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Tiny Town | Forever Sunday | Life Is | `src/vip-games/tiny-town/_shared/audio/life-is.mp3` (sha256 `1f0387de4216a76a…`) | "Life Is" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Elsewhere | Amalfi | Backbay Lounge | `src/vip-games/elsewhere/music/backbay-lounge.mp3` (sha256 `9567e71a213b0026…`) | "Backbay Lounge" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Elsewhere | Paris | Zazie | `src/vip-games/elsewhere/music/zazie.mp3` (sha256 `82782a7152573f3f…`) | "Zazie" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Elsewhere | Tokyo | Firefly | `src/vip-games/elsewhere/music/firefly.mp3` (sha256 `ba145cfa16c6fdf3…`) | "Firefly" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Elsewhere | Iceland | Borealis | `src/vip-games/elsewhere/music/borealis.mp3` (sha256 `1057bd271315aaf4…`) | "Borealis" by Scott Buckley (scottbuckley.com.au), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Elsewhere | Maldives | Moonlight Beach | `src/vip-games/elsewhere/music/moonlight-beach.mp3` (sha256 `efff941bd7226cf0…`) | "Moonlight Beach" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Elsewhere | Swiss | Spy Glass | `src/vip-games/elsewhere/music/spy-glass.mp3` (sha256 `e790c5ceb0b64eed…`) | "Spy Glass" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Elsewhere | Moon | Space Jazz | `src/vip-games/elsewhere/music/space-jazz.mp3` (sha256 `51924be4565a2f10…`) | "Space Jazz" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |
| Elsewhere | Monday | The Show Must Be Go | `src/vip-games/elsewhere/music/the-show-must-be-go.mp3` (sha256 `2c9d78a555ea3f89…`) | "The Show Must Be Go" by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ |

## VIP Starbell music (2026-12-26)

Self-hosted MP3s listed with source, source sha256 and edits in `src/vip-starbell/game/assets/quality-audio/premium-manifest.json` and credited on `music-credits.html` and in the game. The files added in this release:

| Track | Author | License | Source | File |
| --- | --- | --- | --- | --- |
| Echoes Of Home | Scott Buckley | CC BY 4.0 | https://www.scottbuckley.com.au/library/echoes-of-home/ | `src/vip-starbell/game/assets/quality-audio/premium-echoes-of-home.mp3` (sha256 `b980963ac01d5211…`) |
| Memories Of Stone | Scott Buckley | CC BY 4.0 | https://www.scottbuckley.com.au/library/memories-of-stone/ | `src/vip-starbell/game/assets/quality-audio/premium-memories-of-stone.mp3` (sha256 `1ad908e4c0e0c2a3…`) |
| Monomyth – The Restoration | Scott Buckley | CC BY 4.0 | https://www.scottbuckley.com.au/library/the-restoration/ | `src/vip-starbell/game/assets/quality-audio/premium-monomyth-the-restoration.mp3` (sha256 `00d343a7ac4b94d4…`) |
| Moonlight | Scott Buckley | CC BY 4.0 | https://www.scottbuckley.com.au/library/moonlight/ | `src/vip-starbell/game/assets/quality-audio/premium-moonlight.mp3` (sha256 `7feb8c703983dbdf…`) |
| Phase Shift | Scott Buckley | CC BY 4.0 | https://www.scottbuckley.com.au/library/phase-shift/ | `src/vip-starbell/game/assets/quality-audio/premium-phase-shift.mp3` (sha256 `5b05e101737b7ebc…`) |
| Rites of Passage | Scott Buckley | CC BY 4.0 | https://www.scottbuckley.com.au/library/rites-of-passage/ | `src/vip-starbell/game/assets/quality-audio/premium-rites-of-passage.mp3` (sha256 `b7c05f20329781f9…`) |
| Simplicity | Scott Buckley | CC BY 4.0 | https://www.scottbuckley.com.au/library/simplicity/ | `src/vip-starbell/game/assets/quality-audio/premium-simplicity.mp3` (sha256 `71cfdd6d81765a06…`) |
| Solstice | Scott Buckley | CC BY 4.0 | https://www.scottbuckley.com.au/library/solstice/ | `src/vip-starbell/game/assets/quality-audio/premium-solstice.mp3` (sha256 `2a8ec70a5d907d13…`) |
