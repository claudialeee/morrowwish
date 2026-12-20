/* VIP Starbell skill icons: engraved line icons drawn in SVG, matching assets/ui/dodge.svg and lock.svg.
   Emoji skill glyphs render as empty boxes on devices without an emoji font. */
(()=>{"use strict";
const c=(x,y,r)=>`M${x+r} ${y}a${r} ${r} 0 1 1-${2*r} 0a${r} ${r} 0 1 1 ${2*r} 0`;
const P={
 claw:"M6 5c2.2 4 2.2 9.5 0 14M11.5 4c2.4 5 2.4 11 0 16M17 5c2.2 4 2.2 9.5 0 14",
 paw:"M12 12.5c-3.2 0-5.5 2.8-5.5 5 0 1.8 2.2 2.5 5.5 2.5s5.5-.7 5.5-2.5c0-2.2-2.3-5-5.5-5z"+c(6,9.5,1.6)+c(9.8,6,1.7)+c(14.2,6,1.7)+c(18,9.5,1.6),
 flame:"M12 3c.8 3.2 5 5.2 5 10.2a5 5 0 0 1-10 0c0-2.8 1.7-4.3 2-6.6 1.3 1 2.1 2.4 2.1 4.2 1.3-2 1.3-5 .9-7.8z",
 sun:c(12,12,4)+"M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8",
 wave:"M3 10c2.5-3 5-3 7 0s4.5 3 7 0c1.2-1.4 2.6-1.8 4-1M3 16c2.5-3 5-3 7 0s4.5 3 7 0c1.2-1.4 2.6-1.8 4-1",
 drop:"M12 3c3.2 4.6 6 7.8 6 11.2a6 6 0 0 1-12 0C6 10.8 8.8 7.6 12 3z",
 bubbles:c(9,14,4.5)+c(17,8,2.6)+c(17.5,17,1.6)+"M7 12.2a2.3 2.3 0 0 1 2-1.4",
 leaf:"M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14zM5 19l8.5-8.5",
 thorn:"M12 21c-4-3-4-7 0-9s4-6 0-9M10 7l-3-1M14 12l3 .5M10 16.5l-3 .5",
 sprout:"M12 21v-9M12 12c0-4-3-6.5-7-6.5 0 4 3 6.5 7 6.5zM12 12c0-3.4 2.4-5.5 6.5-5.5 0 3.4-2.4 5.5-6.5 5.5zM7 21h10",
 bolt:"M13.5 2.5 5.5 13.5h6l-1.5 8 8.5-11.5h-6l1-7.5z",
 cloud:"M7 15.5a4 4 0 0 1 .6-8 5 5 0 0 1 9.6 1.4A3.4 3.4 0 0 1 17 15.5zM11.5 15.5l-2 3.5h3l-1.5 3",
 auto:"M20 12a8 8 0 1 1-2.3-5.7M20 4v4h-4M12 8.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z",
 hand:"M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V5a1.5 1.5 0 0 1 3 0v6M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6 7-2.6 0-4-1.5-5.5-4L4 14.5a1.5 1.5 0 0 1 2.4-1.8L8 15",
 yarn:c(12,12,8)+"M5.5 8.5c4 0 9 2.5 11.5 8M8 5.2c3.5 1.6 7 5.4 8 10.6M4.3 13c3 .2 6.5 2 8.2 6.8M20 19.5c-1 .8-2.4 1-3.5.5",
 crescent:"M15.5 3.5a8.5 8.5 0 1 0 5 14 7 7 0 0 1-5-14z",
 eye:"M2.5 12S6.5 6 12 6s9.5 6 9.5 6-4 6-9.5 6-9.5-6-9.5-6z"+c(12,12,2.8),
 vortex:"M12.5 12a1 1 0 1 1-1.8-.6 2.8 2.8 0 1 1 4.6 2.6 5 5 0 1 1-7.6-6.4 7.4 7.4 0 0 1 11 2",
 sparkle:"M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2zM19 3.5v3M17.5 5h3",
 heart:"M12 20s-7.5-4.6-7.5-10.2A4 4 0 0 1 12 7.4a4 4 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z",
 shield:"M12 3l7.5 3v6c0 4.4-3.2 7.6-7.5 9.5C7.7 19.6 4.5 16.4 4.5 12V6z",
 snow:"M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M10 4.5l2 2 2-2M10 19.5l2-2 2 2",
 comet:c(15.5,8.5,3.5)+"M12.8 11.2 4 20M10 8.5 4.5 14M15.5 13.8 10 19.5",
 fang:"M4 5.5h16l-2.4 6.5-2.4-3-2.2 9.5-1.8-9.5-2.4 3z",
 burst:c(12,12,2.6)+"M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8",
 prism:"M12 4 4 18h16zM2 13h6M14.5 10.5l7.5-3M15.5 13l6.5 0M14.5 15.5l7.5 3",
 box:"M4 10h16v10H4zM4 10l3-5 3 4M20 10l-3-5-3 4M9.5 15h.01M14.5 15h.01",
 orb:c(12,12,7)+"M8 9.5a5 5 0 0 1 3-2M12 12l2.5-3.5-1 3.5 2-1",
 fan:"M12 20 4 9a10 10 0 0 1 16 0zM12 20V8.5M12 20 7.5 9.5M12 20l4.5-10.5",
 bat:"M12 9.5c-1.2-1.6-1-3 0-4 1 1 1.2 2.4 0 4zM12 10c-3-3-6.5-3.5-9.5-1.5 2 .5 2.5 2 2.5 4 2-1.4 4-1 7 1.5 3-2.5 5-2.9 7-1.5 0-2 .5-3.5 2.5-4-3-2-6.5-1.5-9.5 1.5z",
 peak:"M2.5 20 9 9l3.5 5.5L15.5 10l6 10zM15.5 4.5v3.5M13.8 6.2h3.4",
 meteor:c(15,15,4)+"M11.5 11.5 4 4M14 10.6 9 5.5M10.6 14 5.5 9",
 quake:"M2.5 18h4l2-4 3 6 3-9 2.5 7h4.5M8 6.5l1.5 2M12 4.5v2.5M16 6.5l-1.5 2",
 seed:"M12 21c-3.5 0-5-3-5-6.5S9 7 12 4c3 3 5 7 5 10.5S15.5 21 12 21zM12 11v6M10 14.5l2 2.5 2-2.5",
 spore:c(12,13,3)+c(6,8,1.6)+c(18,8,1.6)+c(6.5,18.5,1.3)+c(17.5,18.5,1.3)+c(12,5,1.2),
 knead:"M12 13c-3 0-5 2.5-5 4.5S9 20 12 20s5-.5 5-2.5S15 13 12 13zM6 4v4M12 3v5M18 4v4M4.5 9.5h15",
 tongue:"M7 4h10v6a5 5 0 0 1-10 0zM12 10v4.5M9.5 18.5c0-1.5 1-2.5 2.5-2.5s2.5 1 2.5 2.5S13.5 21 12 21s-2.5-1-2.5-2.5z",
 cross:"M12 20s-7.5-4.6-7.5-10.2A4 4 0 0 1 12 7.4a4 4 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20zM12 10.5v5M9.5 13h5",
 glare:c(12,12,3.5)+"M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M6 18l1.4-1.4M16.6 7.4 18 6M4 12a8 8 0 0 1 16 0",
 magnet:"M6 4v8a6 6 0 0 0 12 0V4h-3.5v8a2.5 2.5 0 0 1-5 0V4zM6 7.5h3.5M14.5 7.5H18",
 swarm:"M8 3 4 9h3l-1 4 4-6H7zM17 8l-4 6h3l-1 4 4-6h-3zM9.5 15.5l-2.5 4h2l-.5 2.5",
 leap:"M3.5 18c3-1 4.5-3.5 6-7 1-2.3 3-4 5.5-4l2-2 .5 3c1.5.8 2.5 2 2.5 3.5h-3l-2.5 3 1 4.5M9.5 11 6 9.5",
 swords:"M5 4l9 9M4 8l4-4M19 4l-9 9M20 8l-4-4M8.5 15.5 5 19M15.5 15.5 19 19M6.5 13.5l4 4M17.5 13.5l-4 4",
 mirror:"M12 3l7.5 3v6c0 4.4-3.2 7.6-7.5 9.5C7.7 19.6 4.5 16.4 4.5 12V6zM9 9l-1.5 3M13 7.5l-4 7.5",
 jet:"M3 12h10M3 8h7M3 16h7M13 12a4 4 0 1 0 8 0 4 4 0 0 0-8 0",
 pool:"M3 16c2.5-2 5-2 7 0s4.5 2 7 0c1.2-.9 2.6-1.2 4-.6M5 12a7 7 0 0 1 14 0"+c(12,7.5,1.5),
 ring:c(12,12,8)+c(12,12,4.5)+"M12 2v2.5M12 19.5V22",
 hiss:"M4 12c1.5-2 3-2 4.5 0S11.5 14 13 12s3-2 4.5 0M18 9l3 3-3 3M6 7l2-2M6 17l2 2",
 sweep:"M3 17c3-8 9-12 18-12M3 17c4-5 9-7.5 14-7.5M3 17h6",
 mire:"M3 18c2-1.5 4-1.5 6 0s4 1.5 6 0 4-1.5 6 0M7 14c0-4 1.5-7 5-9M12 14c0-3 1-5 3-6.5M16.5 14c0-2 .5-3.5 1.5-4.5",
 // UI glyphs that used to be emoji.
 fish:"M3 12c3-4.5 9-5.5 13 0-4 5.5-10 4.5-13 0zM16 12l5-4v8zM8.5 11.2v.1",
 coin:c(12,12,8.5)+"M14.5 9.2c-.6-.8-1.5-1.2-2.6-1.2-1.5 0-2.5.8-2.5 2 0 2.6 5.3 1.4 5.3 4 0 1.2-1.1 2-2.7 2-1.2 0-2.2-.5-2.8-1.3M12 6.5V8M12 16v1.5",
 lock:"M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2.5",
 feather:"M19.5 4C11.5 4 6 9.5 6 16.5V21M6 16.5c5.5 0 11-3.5 13.5-12.5M9.5 12.5h5M8 16.5h4",
 bug:c(12,13.5,4.5)+"M12 9v9M9.5 6.5l1.2 1.8M14.5 6.5l-1.2 1.8M3.5 11.5h4M16.5 11.5h4M4.5 17.5h3M16.5 17.5h3",
 bowl:"M3.5 12.5h17a8.5 7 0 0 1-17 0zM8.5 9.5c0-2 1.5-3 1.5-5M13 9.5c0-2 1.5-3 1.5-5",
 gift:"M4 10h16v4H4zM5.5 14h13v6.5h-13zM12 10v10.5M12 10c-2-4-6.5-4-6.5-1.5S10 10 12 10zM12 10c2-4 6.5-4 6.5-1.5S14 10 12 10z",
 egg:"M12 3c3.5 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3z",
 book:"M3.5 5.5c2.7-1.1 5.5-1 8.5 1 3-2 5.8-2.1 8.5-1V19c-2.7-1.1-5.5-1-8.5 1-3-2-5.8-2.1-8.5-1zM12 6.5V20",
 map:"M3.5 6.5 9 4.5l6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13",
 warn:"M12 3.5 21.5 20h-19zM12 10v4.5M12 17.4v.1",
 crown:"M4 18.5h16M4.5 15.5 3.5 7l5 4 3.5-6 3.5 6 5-4-1 8.5z",
 compass:c(12,12,8.5)+"M15.5 8.5l-2 5-5 2 2-5z",
 note:"M9 18V5.5l10-2V16M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
 flower:c(12,12,2.2)+"M12 9.8C10 6 10 3.5 12 3.5s2 2.5 0 6.3M14.2 12c3.8-2 6.3-2 6.3 0s-2.5 2-6.3 0M12 14.2c2 3.8 2 6.3 0 6.3s-2-2.5 0-6.3M9.8 12C6 14 3.5 14 3.5 12S6 10 9.8 12",
 house:"M3.5 11.5 12 4.5l8.5 7M6 10v10h12V10M10 20v-5h4v5",
 hammer:"M13.5 3.5l7 7-2.5 2.5-7-7zM12.5 8.5 4 17l3 3 8.5-8.5",
 cart:"M3 4.5h2.5L8 15h10l2-7.5H6.5M9.5 19.5v.1M16.5 19.5v.1",
 target:c(12,12,8.5)+c(12,12,4.5)+c(12,12,1.2),
 dot:c(12,12,4),
 medal:c(12,15,5)+"M8.5 3.5l2 6.5M15.5 3.5l-2 6.5M12 13v4",
 butterfly:"M12 7.5V19M12 11C9 5 3.5 4.5 4 9s4 5 8 3M12 11c3-6 8.5-6.5 8-2s-4 5-8 3M12 13c-3 0-6 2.5-5 5s4 0 5-3M12 13c3 0 6 2.5 5 5s-4 0-5-3",
 shell:"M12 20.5 4 10.5a8 8 0 0 1 16 0zM12 20.5 8 7.5M12 20.5V4.5M12 20.5l4-13"
};
const byId={emberClaw:"claw",fireballMeow:"flame",puffHiss:"hiss",flameSweep:"sweep",sunflare:"sun",frostClaw:"snow",waterLash:"wave",knockOff:"paw",grooming:"tongue",waterJet:"jet",tidalPulse:"ring",bubbleVeil:"bubbles",tidePool:"pool",vineMire:"mire",meteor:"meteor",glareField:"glare",guardStance:"shield",mirrorWall:"mirror",lickWound:"cross",tsunamiPaw:"wave",leafDart:"leaf",sporeBloom:"spore",homingSeed:"seed",thornCoil:"thorn",boxAmbush:"box",quakeStomp:"quake",photosynth:"sprout",knead:"knead",sunbloom:"sun",staticPounce:"bolt",boltArc:"bolt",lightningOrb:"orb",thunderStream:"cloud",magneticField:"magnet",thunderYowl:"cloud",shadowSwipe:"crescent",shadeLeap:"leap",arcanePulse:"burst",shadowTendrils:"vortex",batAround:"bat",hex:"eye",voidMaw:"vortex",prismBeam:"prism",highGround:"peak",blessFur:"sparkle",dawnHeal:"heart",moonlitHalo:"crescent",cometClaw:"comet",tidalBite:"fang",thornLash:"thorn",frostLance:"snow",crescentFan:"fan",voltRush:"swarm",boltSwarm:"swarm",prismSwarm:"sparkle",apexPounce:"leap",moonfang:"fang",veteranStrike:"swords",purrNova:"burst",tenderPaw:"paw"};
const byElement={fire:"flame",water:"drop",grass:"leaf",elec:"bolt",dark:"crescent",light:"sparkle",neutral:"paw"};
const slot={basic:"paw",q:"sparkle",e:"jet",ult:"burst"};
const svg=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
window.VipSkillIcons={
 // Returns {key, element, html}; key changes only when the drawn icon changes.
 forSkill(sk,slotName){const name=(sk&&(byId[sk.id]||byElement[sk.element]))||slot[slotName]||"paw";return {key:name,element:sk?.element||"neutral",html:svg(P[name])};},
 // Inline icon for UI glyphs that used emoji (mode choice, button guide).
 icon(name,size=18){return P[name]?`<span class="vip-sk-ico vip-ui-ico" aria-hidden="true">${svg(P[name]).replace(/width="22" height="22"/,`width="${size}" height="${size}"`)}</span>`:"";},
 // Raw 24x24 path data, for canvas text that used an emoji.
 path:name=>P[name]||null,
 shapes:Object.keys(P)
};
})();
