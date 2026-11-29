import "./narrative-host.mjs?v=native-story-art-20261128";
import "./npc-world.mjs?v=shared-dialogue-20261128-r2";
import "./ambient-play.mjs";
import "./world-runtime.mjs?v=global-player-regression-20261128-r3";
import "./title-entry.mjs?v=player-visible-20261128";
// The prologue uses living discoveries instead of a standalone bell prop.
import "./chapter-cinematics.mjs?v=native-story-art-20261128";
import "./forge-combat-runtime.mjs?v=global-player-regression-20261128-r3";
import "./regional-combat.mjs?v=global-player-regression-20261128-r3";
import "./finale-combat.mjs?v=global-player-regression-20261128-r3";
import "./resonance-book.mjs?v=work-closure-20261127-r3";

window.__CAT_BOND_CANONICAL_RELEASE__ = true;
// Production entry may use approved shots or the explicitly authorized opening
// release list, never the integration-only candidate art bypass.
window.__CAT_BOND_INTEGRATION_ART__ = false;
window.WorldMap = window.CatBondCanonicalWorld;

import "./developer-preview.mjs?v=landscape-menu-20261127";
