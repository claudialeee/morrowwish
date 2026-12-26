// VIP Starbell art slots. New VIP art is painted by jxianhua, never drawn in code: each slot names the
// file it expects under game/assets/vip-art/, and its image-generation prompt lives in the task's PROMPTS.md.
// A slot is null until its painted file is committed; until then the card shows its text only.
export const ART_SLOTS=Object.freeze({
 "opening-star-bell":null,     // assets/vip-art/opening-star-bell.webp   opening card 1: the whole Star Bell
 "opening-split-tongue":null,  // assets/vip-art/opening-split-tongue.webp opening card 2: its tongue in two halves
 "starfall-sixth-bell":null,   // assets/vip-art/starfall-sixth-bell.webp  F-04: the sixth bell lights last
 "echo-first-bell":null,       // assets/vip-art/echo-first-bell.webp      Echoes of Before #1
 "echo-tide-promise":null,     // assets/vip-art/echo-tide-promise.webp    #2
 "echo-root-nap":null,         // assets/vip-art/echo-root-nap.webp        #3
 "echo-lantern-night":null,    // assets/vip-art/echo-lantern-night.webp   #4
 "echo-two-cans":null,         // assets/vip-art/echo-two-cans.webp        #5
 "echo-ledger-names":null,     // assets/vip-art/echo-ledger-names.webp    #6
 "echo-star-night":null,       // assets/vip-art/echo-star-night.webp      #7
 "echo-bell-tongue":null,      // assets/vip-art/echo-bell-tongue.webp     #8
 "letter-harbor":null,        // assets/vip-art/letter-harbor.webp  Six-Land Letters header
 "letter-forest":null,        // assets/vip-art/letter-forest.webp  Six-Land Letters header
 "letter-forge":null,         // assets/vip-art/letter-forge.webp  Six-Land Letters header
 "letter-sky":null,           // assets/vip-art/letter-sky.webp  Six-Land Letters header
 "letter-library":null,       // assets/vip-art/letter-library.webp  Six-Land Letters header
 "letter-starfall":null,     // assets/vip-art/letter-starfall.webp  Six-Land Letters header
 /* story build (morning letters): worker placeholders, same name, size and format as the slot; jxianhua replaces each with a painting (PROMPTS.md) */
 "morning-letter":"assets/vip-art/morning-letter.webp",          // 1200x400  header of the unsigned morning letters (L0-L6)
 "luna-letter":"assets/vip-art/luna-letter.webp",                // 1200x400  header of Luna's signed letters (after the ending)
 "courier-bundle":"assets/vip-art/courier-bundle.webp",          // 960x640   S-03: Finn's bundle of letters
 "starfall-empty-camp":"assets/vip-art/starfall-empty-camp.webp" // 960x640   F-05: the morning Luna is gone (L6)
});
// Returns an <img> for a filled slot, or null while the slot is empty.
export function slotImage(id,css=""){
 const rel=ART_SLOTS[id];if(!rel||typeof document==="undefined")return null;
 const img=document.createElement("img");img.src=new URL("../../"+rel,import.meta.url).href;img.alt="";img.setAttribute("aria-hidden","true");img.decoding="async";
 img.style.cssText="display:block;max-width:100%;height:auto;"+css;img.dataset.artSlot=id;return img;
}
