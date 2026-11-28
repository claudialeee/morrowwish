# CB-08 — exhaustive pairing audit (2026-11-28)

Audited source: `47a778f8a9dd8ff28fbd1a7688efbfde4cedee68`.

**FAIL — full visual identity matching is not possible with the current fixed element-only storyboard and multi-coat species mapping.** This is a source-level exhaustive coverage result, not a claim of having viewed all 126 individual illustrations or played every pair. No combat data or art changed by this audit.

- All 33 species in SPECIES_ELEMENT, all 528 unordered distinct-species pairings, and all 21 element keys enumerated. Same-species pairings excluded.
- The renderer uses only the sorted element key and trust tier to select the fixed landscape cell or portrait file. Species IDs do not affect the painting; names only affect captions.
- Current wardrobe maps 27 species to 9 new paintings. The other six retain legacy appearances; for the purpose of variant counting, each is labeled by species ID (not an independently measured pixel-unique coat). Consequently the maximum matching count below is a model of exact wardrobe identity, not a measured screenshot mismatch count.

| Element key | Species pairs | Wardrobe pair variants | Max pairs sharing one wardrobe pair |
|---|---:|---:|---:|
| dark+dark | 15 | 7 | 3 |
| dark+elec | 30 | 16 | 6 |
| dark+fire | 30 | 8 | 12 |
| dark+grass | 36 | 16 | 9 |
| dark+light | 36 | 12 | 9 |
| dark+water | 30 | 16 | 6 |
| elec+elec | 10 | 7 | 2 |
| elec+fire | 25 | 8 | 8 |
| elec+grass | 30 | 16 | 6 |
| elec+light | 30 | 12 | 6 |
| elec+water | 25 | 16 | 4 |
| fire+fire | 10 | 2 | 6 |
| fire+grass | 30 | 8 | 12 |
| fire+light | 30 | 6 | 12 |
| fire+water | 25 | 8 | 8 |
| grass+grass | 15 | 7 | 3 |
| grass+light | 36 | 12 | 9 |
| grass+water | 30 | 16 | 6 |
| light+light | 15 | 5 | 6 |
| light+water | 30 | 12 | 6 |
| water+water | 10 | 7 | 2 |
| Total | 528 | — | 141 |

Every key has multiple wardrobe pair variants. A fixed painting cannot be an exact identity match for every variant. Under the above identity model, at least 387 pairings cannot match a single fixed wardrobe pair per key, even if each painting is optimally selected. This bound does not establish the actual matching count.

## Direct image checks (portrait, tier 1)

- [fire-water](../../public/cat-bond/assets/mobile-portrait/duo/fire-water-tier-1.webp): orange-white tabby and pale blue-eyed longhair. Example qisi + xiaohui currently renders orange-white + silver, not the painted longhair.
- [grass-light](../../public/cat-bond/assets/mobile-portrait/duo/grass-light-tier-1.webp): orange-white tabby and blue-eyed point longhair. Example doudou + nainai currently renders brown + white-longhair.
- [dark-dark](../../public/cat-bond/assets/mobile-portrait/duo/dark-dark-tier-1.webp): black + tortoiseshell; moqiu + xingchen currently renders black + black.

These three visual checks directly establish mismatches. The landscape sheet could not be retrieved as image bytes via the connector; other portrait frames and trust tiers were not individually visually inspected. Do not mark CB-08 closed on successful loading or shared wardrobe tests alone.

## Required resolution

Preserve species IDs, elements, roles, stats, skills, save data and existing illustrations. A simple global element-to-coat mapping cannot guarantee exact matches for fixed paintings that show different coats within the same element (dark-dark example). Either make the illustrations identity-aware or explicitly redesign presentation as symbolic elemental avatars, with player approval. Do not silently change combat elements or remove existing high-quality illustrations.
