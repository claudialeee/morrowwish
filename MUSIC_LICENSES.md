# Morrow Wish background-music licenses

The four background recordings are public-domain / **CC0** tracks distributed by the FreePD music library. These recordings are **third-party works**, not exclusive compositions owned by Morrow Wish. The existing sound effects are separate.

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
