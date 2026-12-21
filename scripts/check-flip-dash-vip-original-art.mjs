// VIP Flip Dash original-art check. The public Flip Dash draws its art in code (public/upgrade.js draw(), using the
// public/game.js helpers, plus public/ghost.js and the shared effects in public/upgrade.js). Every original element must
// be drawn exactly as the public game draws it: same helper calls, colours, sizes, radii, glyph sizes, alpha, canvas
// state (transform, shadow, filter, blend) and layout, in the same order. Nothing may be inserted into the background
// layers, and the only VIP-only drawing allowed is the known set of VIP gameplay pieces and UI that shipped in #304
// (lasers, shield pickups and rings, HUD bar/pips/icon, sector banner panel, text). Agent-made decoration fails.
// Method: both draw() functions run in a sandbox whose helpers and canvas record every call. Both are driven with
// the same time steps, so the backdrop (gradient, stars, glow, rails, dashes) must match call for call at the same
// time; each block, star and player is compared, relative to its own anchor, with the template the public game draws.
// The canvas is a Proxy (all state tracked), every global read is trapped, and outside the factory only reviewed,
// pinned statements may differ from public: an allow-list, after deny-list versions failed review (see PINNED).
// The gravity core G["flip-dash-levels"] (right after the classic factory) is a second factory: it is cut from the
// outside-factory compare like the classic one and checked by its own static rules and sandbox pass
// (scripts/check-flip-dash-vip-levels-art.mjs); without it that pass is skipped with a note.
// Usage: node scripts/check-flip-dash-vip-original-art.mjs [vip-upgrade.js] [vip-game.js] [vip-levels.js] [--pins] [--levels-only]
//  (exit 1 on any mismatch; --pins lists the VIP-only statements outside the factories with their hashes;
//  --levels-only skips the outside compare and the classic sandbox runs, for probing the levels pass)
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';

// Arguments apply only when this file is run directly (check-source.mjs imports it with its own argv).
const direct=process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href;
const argv=direct?process.argv.slice(2).filter(a=>!a.startsWith('--')):[];
const vipUpgrade=argv[0]||'src/vip-games/flip-dash/_shared/upgrade.js';
const vipGame=argv[1]||'src/vip-games/flip-dash/_shared/game.js';
const vipGhost='src/vip-games/flip-dash/_shared/ghost.js';
const vipLevels=argv[2]||'src/vip-games/flip-dash/_shared/vip-levels.js';
const levelsOnly=direct&&process.argv.includes('--levels-only');
// Failures are grouped by class (the time stamp removed), each with its first time and a count.
const problems=new Map();const fail=m=>{const k=m.replace(/ t=[0-9.]+/,'');const p=problems.get(k);if(p)p.n++;else problems.set(k,{first:m,n:1});};

// The classic factory ends where the levels factory starts (if there is one), else at G["parcel-panic"].
const LEVELS_HEAD='G["flip-dash-levels"]=()=>{';
const factoryOf=src=>{const s=src.indexOf('G["flip-dash"]=()=>{'),e=src.indexOf('G["parcel-panic"]=()=>{',s);
 if(s<0||e<s)throw Error('Flip Dash factory not found');const l=src.indexOf(LEVELS_HEAD,s);return src.slice(s,l>s&&l<e?l:e);};
const levelsFactoryOf=src=>{const s=src.indexOf('G["flip-dash"]=()=>{'),l=src.indexOf(LEVELS_HEAD,s),e=src.indexOf('G["parcel-panic"]=()=>{',s);
 return s>=0&&l>s&&e>l?src.slice(l,e):null;};
// 1. Source-level equality of everything else that draws on the canvas.
const fnSource=(src,name)=>{const i=src.indexOf('function '+name+'(');if(i<0)return null;let d=0,j=src.indexOf('{',i);
 for(;j<src.length;j++){if(src[j]==='{')d++;else if(src[j]==='}'&&--d===0)return src.slice(i,j+1);}return null;};
const pubGameSrc=fs.readFileSync('public/game.js','utf8'),vipGameSrc=fs.readFileSync(vipGame,'utf8');
const pubUpSrc=fs.readFileSync('public/upgrade.js','utf8'),vipUpSrc=fs.readFileSync(vipUpgrade,'utf8');
for(const name of ['bg','glow','box','circ','txt','line']){
 const a=fnSource(pubGameSrc,name),b=fnSource(vipGameSrc,name);
 if(!a)fail('public/game.js has no helper '+name);else if(a!==b)fail('VIP game.js helper '+name+'() differs from public/game.js');
}
for(const name of ['burst','fxTick','fxDraw','winEffect']){
 const a=fnSource(pubUpSrc,name),b=fnSource(vipUpSrc,name);if(a!==b)fail('VIP upgrade.js effect '+name+'() differs from public/upgrade.js');
}
// Outside the sandboxed Flip Dash factory, VIP files are compared with their public counterparts statement by
// statement (split at ; { } and compared as multisets). Every statement a VIP file has that its public file does not
// must be on the reviewed list below (pinned by hash; print the list with --pins). None of them draws or adds
// decoration: they are the VIP routes, the bilingual text, the upright phone board and the 44px phone buttons.
// Anything new or changed outside the factory fails until it is reviewed and pinned here.
const PINNED={
 'vip-levels-ui.js':'5ecf2f4d83e6 9333f1e56dd8 aa3ee6c8293b 7904690193d2 9d6ffc51389c 05e2fac10c16 90810fa07fd9 2aec9dc18b73 73a200e6fe90 41b805ea7ac0 d3885675ca23 d66bdf5dcd21 b0cd31e16bdb c15b1e514054 dbf03af41e30 238c348a2c36 62271cd8e408 7439a1c0d3ba bf41cf0b2d1b 71fec7c635cb debab509ce1b dbd70abad82a c3db9dcbf4a2 eee744d1d15a 9b8a04805afc 521469c0874c d10b36aa74a5 0e97a54da5ba 0d61b35d236e bda04e9cc1cd 0b0817ce6056 59ae6dc51307 721a0a281701 d10b36aa74a5 41b805ea7ac0 8c82e92515c7 59ae6dc51307 f3cc18abcce7 d10b36aa74a5 41b805ea7ac0 58c561d86909 6bdb9a0c5718 37af1cd2eb16 d10b36aa74a5 41b805ea7ac0 2760ee9069e8 4094982c72bc 858e5aa8ede1 4d9525cb5741 d10b36aa74a5 41b805ea7ac0 ea099657c780 fcda55123007 409639257070 9d202a4ca0a3 b669866e9c21 d10b36aa74a5 41b805ea7ac0 688b2bba965a 700fb892bfbe d10b36aa74a5 41b805ea7ac0 c5c4f8687751 3ebbaa22a17a 58362bb30b3b 587cd032a1d8 891b097f58ae d10b36aa74a5 d6258b5711a4 29550e82d9c6 b65ef7480ce0 e674bd7de1f9 d10b36aa74a5 b3ef77e3439e fe48aeaa00a6 f464c282d441 d5c874de7663 4094982c72bc d6df07d28017 ee082d2eebd0 38a56749d19c 30deeaf37d31 d10b36aa74a5 3f4f085602e5 4d9525cb5741 d10b36aa74a5 c7a7a849daf4 e2caa9dea9a0 2c702f11050b 8a33b2a2cdc1 7955ee4ed05a 3b871222f2dd e8453e45e87b 21401077ed17 9023f55f68b2 d10b36aa74a5 ee1da0f89593 59a1434e8a4a e42fdcb25c8f a67c9bf39a4e 9087c8cea389 e132159cb9ed e60ed47a4b5e 9d8b2b5670d1 d10b36aa74a5 9d8b2b5670d1 1f0159c45f7e c87707235787 1e64f134244e 42af036c7404 d10b36aa74a5 5913ae4cc377 2f07a412a274 8a9d9487ceb3 d10b36aa74a5 7dc913bfcd8e 6fe8285f6ebd 6cfac1234d6c e3e0f90ab0a2 11be47c1693d 4e9e4ba4a16c 4a859ace0a1d a53fe8e6bcf2 5fe7f6190c48 d6f4ffa2a3d2 dee76486d7d4 d10b36aa74a5 41b805ea7ac0 2f676bc7a5bc 04187afad87d f9e7c53ad545 f2f45b016f3f d10b36aa74a5 2394c47e4d62 d10b36aa74a5 8b74f7a2752a d10b36aa74a5 bc2766a4e55c 7955ee4ed05a 6f5185b647ff d10b36aa74a5 41b805ea7ac0 7d0d7a9ea6a3 099b60eda0bb fcb53ecfabbc d10b36aa74a5 41b805ea7ac0 6d4151282be1 4bf8160ac855 e1890252b841 c26e7ac62b72 c789c5ae5318 ccddfa00f211 d10b36aa74a5 aaefb628ad1b d10b36aa74a5 41b805ea7ac0 5fc44c2f8ebd 6fac0e4c23e7 3b5fd85d0b70 c7f1c996d4ba eb51b2237001 f05a1ad67bb5 04187afad87d 734133446e93 d10b36aa74a5 2394c47e4d62 edbcd3877549 d10b36aa74a5 d10b36aa74a5 abf9ced7a0e4 4be8050cc73b c64d5843c289 370c225c9975 a506c1de6b09 dab92645f5fe af73db9729fd c42178ccce2a 50ac1d8a6967 d10b36aa74a5 f4e8768f9f4b 850967a3da73 6e0630cd3b3a 8de414d81630 9d8b2b5670d1 d10b36aa74a5 24ca8b07a458 95bc52431508 1f3357212a38 6b684f4e0f42 a506c1de6b09 e7e599fbb909 c42178ccce2a 850967a3da73 d10b36aa74a5 daad1d15480e ac29aaf0b5b7 c6b00ee374e3 b06ebc0cf267 0fa817679a2c a506c1de6b09 c42178ccce2a 850967a3da73 d10b36aa74a5 f631949a1951 ce9116895831 e4e516b34ea8 0ea8a5f010da b25d0eae7fcd 9cd56adecad1 2d379b7d4a8d fb5a9b0719d2 809ad113f6ea d10b36aa74a5 fbb875395d75 0ea8a5f010da 126ddb499ffa c4d060a08a32 d10b36aa74a5 33657ba1b31b 9070d9317c69 9d3ea52fef47 61ac95acf559 b333ba3493cf df9f26553c31 b5184a36b688 1e2cd4925797 c3145d790320 da12e306e4bf 42af036c7404 d10b36aa74a5 4eb9947b5f97 517ff41952b1 30690f78f4ed 1a1356acd8db 7379e88de81e ef9cf321fd04 207f9544d862 ed3059b7c1a9 6baedc14f30a 16968e6a8740 a506c1de6b09 922857384fcb d637d91ad3cb 90f3ed35fe5a d10b36aa74a5 9d8b2b5670d1 d0d98020e8d0 3b349c171243 598b456ffc8b 53a46e5fd21f a0973387587e 41b805ea7ac0 e1890252b841 850967a3da73 d10b36aa74a5 9d8b2b5670d1 5ce27a020200 fc09c00d8b25 e8b16a9ec2f6 51086cf65e69 276c0317f3da 4cbc4a347225 d10b36aa74a5 6d87e9ba838b b205f587fdfc 1dc6af123d49 56722c3d9f2c fc68a85f5a0f 79c1dfb8369d d8995d5f0e3b d10b36aa74a5 af08268a56dd 9b54232bd22d d10b36aa74a5 f03b5ec54a58 a3fa83b8069c 60b1c826cf14 d0a6b4776b55 c653e0d216c8 264f244e2d59 98bc5ff38259 9a04724a50b1 d10b36aa74a5 2ac2d34fa295 cac5b52e4bb1 3a0dac577d9b f188b3ebf5fd d10b36aa74a5 0c049cf1444b d10b36aa74a5 1508705edfc0 325b8f48cf5d ebac58e0beb2 1d68c95400d0 c498902863e7 d56e3e3bc177 1d68c95400d0 729e2ab3662a b2c25be35f17 27f16b524d45 111b815816b8 33a56cb75328 eb0b76738a15 60061e5e39aa cc883dc5c7b2 6d05daf61d7e f002a4d33eb5 b60b2ffce401 41b805ea7ac0 d10b36aa74a5 2f866624026b 6aad93790473 445f1c65aed1 a397bf901686 58ffaa069f91 7f0d9f7160ee f47b849afe21 9ea25ff8b491 d10b36aa74a5 67af29aa4df9 d10b36aa74a5 84406c5f69f6 d78a161892c3 d0832f73101a 16334e902498 75407dead253 f002a4d33eb5 abd8c2a2956f 41b805ea7ac0 d10b36aa74a5 2834545366f8 36f843d9aa4c 4e8c16c7abdd 11533436c906 ee082d2eebd0 82ea79a21f37 8ff804056c60 000f5a79737c 88f09fbb450d d01a5c7183f2 3a3153ace4ab 410d82301594 e5bb8947d2da d10b36aa74a5 7fe55de4bcc8 d10b36aa74a5 4030d771efeb cea37344593b 3e2eb790e87c 0347799f2cab 2fbacc1a5ac1 52ead0259caa 79e82687b6c9 32a26938b7b4 406ed95846a3 84829432f508 d10b36aa74a5 9d8b2b5670d1 d10b36aa74a5 da803dca98c9 a5ea9c587694 d10b36aa74a5 41b805ea7ac0 3e5fbc999f24 b7818e846848 d10b36aa74a5 ca3534bec3e9 48fd99fe6018 bf4ca4f15e59 672e42dfaf41 ce92643a005c f002a4d33eb5 596c821b64d6 41b805ea7ac0 d10b36aa74a5 3ceb9646f127 f611133c51e8 4af01df5ca53 23ff6730af62 a6fb9484c752 1c7735e8230d 3450ea9893e0 31d61c7b2bf5 830b31c04bfb e21873faf452 d8995d5f0e3b d10b36aa74a5 9d8b2b5670d1 21d851254dcf d10b36aa74a5 418294b7b6be 0ab4985215eb 0851e2ac3f1f 65ffac1122fb cc5b0a6acd5b ffea5c111f79 4a02bf5ae55c d10b36aa74a5 9d8b2b5670d1 d10b36aa74a5 d30a170122ef 7f11257581ae f8bf211f0719 f99304f07b12 04187afad87d 670afdec56f1 47a2e6665303 7d7e768b1775 f4e8768f9f4b 992dbbbf552c d10b36aa74a5 41b805ea7ac0 bc06d65948b4 127f18d52f4f 89cf8d0be649 0c4bdbfd8524 da5825db4fab 36cf94fcce61 b7e86a783788 d75afab45a34 3ab24053e8e2 29cc0be9cbc9 2c758679ccda 4131ef0736b4 8821786f7ee5 1114f923c4d1 6909703fcd48 4cd6010aa82d f06cee4e1769 c3baaa53434a 2b17ef823146 489229f731e6 2c6272f4dc2b 52be349de4e5 fc0517638269 850967a3da73 d10b36aa74a5 41b805ea7ac0 d152074b7863 d88f001d5d1e ddd361a0c267 d4e9902ea966 1f5d7a0c09f4 21089593db60 9d7b65b2c2d1 3372f288ffcf 3f5e2e8aa6c6 365e991df3f5 5f00a70f7c1a f4eedd280617 e1890252b841 3d69cd951b02 d10b36aa74a5 41b805ea7ac0 10523031c9bb 0bd44eee4f68 622f8eeb27f7 26bad72d3f0d 426bd4f9c427 d10b36aa74a5 b1a5b4cc6c96 ba31fa92b5fd d10b36aa74a5 d10b36aa74a5 31f570addb37 a07c3d4b1bf2 d10b36aa74a5 b3a27bfc6160 b90b782e159a f808a7f3a358 24bdb6e1c4a3 7a0fcf681ee3 d10b36aa74a5 fe8a1e98eed5 498e4c24bd04 7788e57743bb b21e53bdf06f b31e2cb24c62 61d219fe302c 926786a6c538 8b77bed84d74 aa770f355e16 18d7de8649e3 1c7122ecf486 47a83dc879b0 23a50a616952 5b15dfe0b616 7a07258d51b9 08a35b00d7da 42c34c19dadd 8a9d9487ceb3 d10b36aa74a5 dda4994551bd 82bd373b1722 10007562986d 1ebd96f45f9f f4e8768f9f4b bc01a07fd5b3 e041fb6b82df 41f8ad82352d adda1c71194d d7c2322c1934 5760751c6248 79db27417436 2d88fde24cc4 c4d4e72c28e0 d10b36aa74a5 9905c129555e 0f1a86ff5064 dde511151d48 d4dd63860e25 fcfdea04abd2 1b470d59cd52 79db27417436 1d2c8446b12c 2ada1963ddab ece1922fa672 9ea5306235b1 444f5ad98bf0 d10b36aa74a5 809ad113f6ea 29d334268dc7 d10b36aa74a5 2632dfc32807 c4509d5a5b50 a625a7dbe0e1 3c9951905f26 19fe9f0a366c 1a134c9be3c9 af6fea146832 2a35d399b98f 20759af47dd1 2784999ce024 d10b36aa74a5 5d5c49879188 308078b287ea b48cced24e22 4aa0b597c3a4 e109a32814eb d10b36aa74a5 0706acc56f36 308078b287ea 0f7f8450e632 18132f437cd6 528e6836e96d e87fe496a63b 8e7a42f19217 d10b36aa74a5 4490a566c261 d17e6147f5be 9d8b2b5670d1 d10b36aa74a5 9ad8dbda7d51 13e8bb7094e8 8beaabe25ab7 d10b36aa74a5 53bd4f998cd5 05f6ec06f2a9 aa93b58dd6c2 135892bb1f35 3173dfb283a2 2561efce3f05 d10b36aa74a5 d10b36aa74a5 637a4f55676a c6065983f0b9 41b805ea7ac0 d8e8a23716da bb0e06ca931c d10b36aa74a5 9d8b2b5670d1 f9c2437c7373 850967a3da73 ac009ae7f5b1 d10b36aa74a5 9d8b2b5670d1 7d445cf4d87c c42178ccce2a 850967a3da73 d10b36aa74a5 b5b4ba3b65a4',
 'vip-levels.js':'5ecf2f4d83e6 65043edd3fd8 3be8cae9d5b4',
 'vip-daily.js':'5ecf2f4d83e6 cf868e18253c 21b1f29f8a31 45e8c8e131bd 8642682ee978 dbf03af41e30 238c348a2c36 62271cd8e408 f91d9b50fa0f c1d6a2355348 f86131960772 7439a1c0d3ba 8134c5a2a22f d2159cda9a0b 9083a016478d 1228e153cade 3d89dfd52942 7a227b100ece d10b36aa74a5 41b805ea7ac0 debab509ce1b 9d202a4ca0a3 64a8630a70bf aadc9b808b2c 7bce8acd4193 23eb6f1c943b d10b36aa74a5 41b805ea7ac0 5f2281df7806 cefdb4470c1a 6901d6535246 9c73ace87e4a d67b3f4eecc2 b993d8bb2c11 fb1f63ffb4c9 d10b36aa74a5 da4862254d21 62d8ad8f4725 ae110d3aeb9d 3cebb9a8cea1 767ea069eca8 b247908b903e f188b3ebf5fd d10b36aa74a5 d1477206b88a 246bb4f4228c 0e6bb1fe064b fcf18fb11098 d10b36aa74a5 3393a22145fc 64e60383f1f8 d10b36aa74a5 41b805ea7ac0 ce3cdfe67353 b8515a4f8ca7 cf61d0ab02db 4cbc4a347225 d10b36aa74a5 805d5134bbc8 1034a0aca3fa 3ec61fd2cf4f 6477eec758c9 9b7f08cc3130 30092c1b5692 2f86b84abdc0 d10b36aa74a5 2cb295917bbe f85ad7908157 fb8e0e8c1b1d 67584670b710 d10b36aa74a5 5ffc81713b53 4e39b99143c7 035aaafe1245 b252c789dc13 9c62c40a6e64 262b0ca47db2 d240b83ed7b7 40e716966321 a506c1de6b09 f057e1d4a64b 460697be24e1 40e39e49a8f0 9d8b2b5670d1 d10b36aa74a5 348798a23f21 0fdadae57e0a a0e7d39695a2 b5b75dcc4c0f 43e62eb9cadc 06d854d82903 41b805ea7ac0 f002a4d33eb5 d10b36aa74a5 41b805ea7ac0 d10b36aa74a5 9d8b2b5670d1 8e4b46d68f15 329fa6d5e1b8 d10b36aa74a5 41b805ea7ac0 7ac097f4698c 293150ab34bd 41b805ea7ac0 d804fba1a077 670ce8d48b16 0e6bb1fe064b e5cbb204e76d 63ab6c145086 5c663517c5a4 e36d36fa29f6 d07619e7f8d0 ccb336d61c33 930fc61309a4 92621e9ad51b d10b36aa74a5 a506c1de6b09 d10b36aa74a5 d10b36aa74a5 f057e1d4a64b d10b36aa74a5 9d8b2b5670d1 71e6a02687cd 2461d0a0087f 1401515f857e 09d1f66ebb56 587c81d4a5a4 a95af1aceed6 41b805ea7ac0 670ce8d48b16 017657fbe0a8 716781a1baa5 94b8de57ac1b b9d5e45f4d4f 03d07f122775 1a292a2499ee e180786440ec d10b36aa74a5 d0ee5081f4c5 8c9163aea626 86cb7f8c4742 d5f451a92045 a506c1de6b09 4e1f19bb74f0 d10b36aa74a5 117b90e7dcda d10b36aa74a5 7a1a370b2c05 240758290803 0433df9c86b3 a10fa5d309d6 ceb5f173cf9b 2352c47895e6 a506c1de6b09 d10b36aa74a5 50ea2a2b38d1 972c8946d03b f057e1d4a64b d10b36aa74a5 9d8b2b5670d1 0a4b43d15427 009416bb105f 56a3f5f961f0 a67877fbc6f8 77a465008ac2 5cfe5f7e9fe8 41b805ea7ac0 a169dd6d6c52 27daf02cb669 f2418e241067 d10b36aa74a5 2c26bacc6a07 045d92a61013 e8b16a9ec2f6 51086cf65e69 4cbc4a347225 d10b36aa74a5 6df80597ab93 b2c25be35f17 27f16b524d45 54f887b3d4e6 6b4e9680883f 1dc6af123d49 56722c3d9f2c 1151cf8439d9 b814f7280dc2 d8995d5f0e3b d10b36aa74a5 41b805ea7ac0 6cdaaf72524e 5ccd9107e0dd 46d2862e6189 308d0c871722 f002a4d33eb5 96a1d4eff27e 41b805ea7ac0 d10b36aa74a5 2f866624026b dfb9f80680cc ba5e480b9287 808f83b16d8f 58826b959fb6 9db6ee071d92 f47b849afe21 35462b6c5f38 d10b36aa74a5 67c2913ab537 392fcc9ecb75 d10b36aa74a5 56589b9683f7 83bd630cde2e b6e7de4d33c3 ef399a5ef53a 3734722a81b3 cb9f0b1a2b96 976a57c873af 921bf0d69922 d10b36aa74a5 f188b3ebf5fd d10b36aa74a5 0c049cf1444b d10b36aa74a5 af84f4060bbb e4f4cfa4d494 2699dac085ff 9ac5358a2011 f99304f07b12 04187afad87d 6c297a0c31a8 c4558d11cec4 52e13d78fcc6 d10b36aa74a5 dc73940047bd e1a6058d950c 8e1441be52ab d10b36aa74a5 d10b36aa74a5 b1a5b4cc6c96 ba31fa92b5fd d10b36aa74a5 d10b36aa74a5 d793be87738a 527e16464c71 5f05df56f530 04112b8e50b5 22ec532cb721 c43afb715967 c563a0add39c 6f1742c1b57d 98c5dc67c8e2 794ca26c2391 2aa77420d733 5780bd2863a7 d10b36aa74a5 7a1a370b2c05 240758290803 73000f404277 05b9790033f4 1cb8bf29b561 d10b36aa74a5 927494f2102e 07c3e48b3bc1 d10b36aa74a5 8ee89ae3ff8b c3a016f7a380 95260d75971d 301e4119a4ef f71c6dba6021 b6b817b84fb8 afde6d694f97 142068e0eda4 54dab7e455cd d59852c07910 eeb74a5cf377 b04410533825 d10b36aa74a5 7a1a370b2c05 9b001d3ee631 4d027310f2d4 d10b36aa74a5 67c07add321c d10b36aa74a5 d6becece8031 240758290803 520c9a5c8d6e 964befa6b132 c956df9ee278 d10b36aa74a5 f3322e9e1953 d10b36aa74a5 6b0b582be8d4 970e90dd7266 563ccbbc5cb5 2698827b7071 0706acc56f36 308078b287ea 0f7f8450e632 3af7b62fc75b 22ec532cb721 3c1825e07a80 30baba8c36cc 7e01fb7e4502 394195564eae 7579969f4088 8ca58029c116 d10b36aa74a5 b2c7ebdc308b d10b36aa74a5 7a1a370b2c05 a6f9eb3a1148 15bbc352ebd8 d10b36aa74a5 d10b36aa74a5 00d526451d39 71896fb8c407 7377eddf346f f25935a638d6 29d334268dc7 d10b36aa74a5 eb6cb56f6663 6830eef17682 b2520318fce5 3e8075ea3c1a 646042cebf0b 45dfcffb8cb8 f011c6247fe8 49e0863160ee d10b36aa74a5 c9d9bdc81e0d f057e1d4a64b d10b36aa74a5 b5b4ba3b65a4',
 'vip-perks.js':'5ecf2f4d83e6 c576e0b48193 21fcfc3346c0 fb15c148a208 73a3eec57b36 a625a4c109d8 7edac224e0ab dbf03af41e30 1808d238bbf2 bb1847e6593e 56e2745443ff 892604d6c66b ea41862212ba 5ce4b72371d4 612ecac5f803 fc543b550ff9 ba12c3634630 63cc6810a579 89e4eed54fa5 332077a74b75 27137f750485 41b805ea7ac0 46e8713999dd 7b3a7bac4059 e26740c25c6e 021fb596db81 fa13f67ff017 505721b5229a 8532178deab6 d03502c43d74 021fb596db81 9c03a4bc79ac d57a84a405b6 8532178deab6 d03502c43d74 021fb596db81 8473d2fce2cb 87c0a6c3a3ba 9128b927fcbc b9a0c7c50174 8a35c96a7b5b d10b36aa74a5 41b805ea7ac0 d10b36aa74a5 d10b36aa74a5 d03502c43d74 021fb596db81 ed969d8abd8a 89aaf77c032e 8532178deab6 d03502c43d74 021fb596db81 a946baa584be f69deb594059 8532178deab6 358ba3f22237 f0f7beb5fea8 5fc8e11d852c 4ad2292cb6c5 d10b36aa74a5 41b805ea7ac0 21b463174bae 372cb14110b1 47db53f53064 c74ca4557290 d10b36aa74a5 6e3a7fd35b12 d9d8c1dad280 64d4e282bb38 2e5cbb85bc67 4d9525cb5741 d10b36aa74a5 ce23d95d62d9 52b0dd9f50c0 0683a51bd2cc fd21d84896ad d10b36aa74a5 c2c6d0f61152 e3824e9dd2a9 cac87047af8a 119abbb5011a b2f6ca17dccd 9d8b2b5670d1 2a5bd5a35c14 34e215cfaad2 9d8b2b5670d1 62b3f50ece64 d115b81fee79 9d8b2b5670d1 1450d43255ff d10b36aa74a5 d3da04546ac7 0c08f4122160 ff762c54aca5 027c8d34ce88 f966416014cb 42af036c7404 d10b36aa74a5 f002a4d33eb5 0ae4792571e6 41b805ea7ac0 d10b36aa74a5 ef55e4ae7479 a49fb08d6c0a 6e659cb67790 ca7741356d63 937e5a5ed1ae acbecb44a799 80d5f36249c1 8bf480cf90fb 1a2f6907a3c2 60cae9367012 d10b36aa74a5 65fee48dd9b9 8a9d9487ceb3 d10b36aa74a5 e74b950ff6ee 5619d94e3c5e d725fc25d287 a3155d199767 8a9d9487ceb3 d10b36aa74a5 453f9751e36d e85e9c420b30 fe66671d79f8 0bd5b6ede083 cf5a3f980c7e f3a8b2f4d372 d10b36aa74a5 728a66131f2d 70a9ae30f1ff 1a2f6907a3c2 e89d35400592 af7a4be4ec92 8117127eb262 b022b9a4283a 109c29fe2c9c 7a1a370b2c05 357f80bbe3b6 c56113ce2d66 d10b36aa74a5 a6179499098f d0f8be6fbdf1 850967a3da73 d10b36aa74a5 956e9c7f8d24 fe66671d79f8 0dc837e480c4 e508cc9ffb3f 7f4827ed2235 d0f8be6fbdf1 850967a3da73 d10b36aa74a5 cc43973452c1 dac6c779b035 d10b36aa74a5 41b805ea7ac0 e83b4401ef12 d10b36aa74a5 41b805ea7ac0 cc3179871274 428f86c885a3 d10b36aa74a5 9d8b2b5670d1 2d4ffd729940 b295cc0763bc 41b805ea7ac0 f3fd6a83d5e9 7386eb0e9903 bf8b237bf415 11afaf3f8b46 6a6fd8689069 c92ba118b1b6 d0f8be6fbdf1 d10b36aa74a5 d10b36aa74a5 6a892e48163e 6e6f6b2bc60d 2365ca719dc1 1c1ddd2b85ba d7c14650ed45 d10b36aa74a5 9d8b2b5670d1 487227dc93b0 5693dc8a6e9e c08266fbd018 d10b36aa74a5 41b805ea7ac0 556b923c7945 e6ab9c61f4f0 d6f1931d23e0 50f94523e13a d10b36aa74a5 9d8b2b5670d1 56c452697fc5 a4479382fb26 d10b36aa74a5 9d8b2b5670d1 bb698f225af7 afa0bfefd677 3b95b825d17a 8e90f566d08b 05e36900777a d7295381aa26 07fac7b0e8f3 9b1f7b5b9a96 846f741c3d35 fc68a85f5a0f 215c63e5413c 3450ea9893e0 dd9431a36c27 b42092e03d1a d56e3e3bc177 dfe7911fde5c fa17e39426c3 e6c330cfc42e 13789b137baa 100d73e2b274 0af0417c9881 4c726d8f7509 d10b36aa74a5 8b519ed5317b 695b40b8fa61 7a74dc7168ee 7885fd48b641 fda852bd4c5b 593c49efc03f 822f154193f7 2d667b06b04d 8b24cdb2f3b1 d10b36aa74a5 bf9fb678f233 b5236ff2a0af 2b06b9a9ad4c 10d8068cd63c 29d59186bd03 d10b36aa74a5 ca1de84c7b17 d10b36aa74a5 ecb3c2a0c3c3 0b8f2489d9ab 07f4ef2bd810 48f944e01871 00c006f1005b 87eff3b0b1fc d10b36aa74a5 ca1de84c7b17 d10b36aa74a5 d332d844620c b5bd67a3eef1 09d4d0d540ae 71e749c73078 6293d01f0bbe 7a1bfe0f68a7 bbf9aa0cdd14 8b8d660a6b6e d10b36aa74a5 d10b36aa74a5 dda4994551bd aabcbc5741f3 73f9b348e185 04187afad87d 7afa7e1e05b3 c11fbda2a597 db4b0864b068 c92d0c4862e4 d10b36aa74a5 2394c47e4d62 1464a145a982 d10b36aa74a5 b1a5b4cc6c96 51fd01a652ed d10b36aa74a5 d10b36aa74a5 1d02859a1dc7 dfb662275db8 668f351ac0d0 4e6cb8474950 d9e09a4c15c6 d10b36aa74a5 028272706ea1 2233a120fdba a05b7aabb5d6 d10b36aa74a5 9d8b2b5670d1 547fbfc37cc0 850967a3da73 c2ee19f3815c d10b36aa74a5 41b805ea7ac0 f47acf8a094b 0526d0e464fc d10b36aa74a5 b5b4ba3b65a4',
 'vip-missions.js':'5ecf2f4d83e6 0c57ad7af8cd 3277471f528c 283ef87e52b2 b65babe54e40 f61411f1d9e0 dbf03af41e30 1808d238bbf2 bb1847e6593e 3c213524279a d591e1ad7797 1ef07244d576 58325d3e3cca 41b805ea7ac0 d13d5dc01600 50a60fb1446e 7c4ee0ba37aa 021fb596db81 54726ab07641 d03502c43d74 021fb596db81 b1bd1804cc6c d03502c43d74 021fb596db81 fd34225f5e5a d03502c43d74 021fb596db81 7fa3101c3415 d03502c43d74 021fb596db81 faf7643d39fc d03502c43d74 021fb596db81 9742c5e5bdc5 d03502c43d74 021fb596db81 4745ab3963c9 d03502c43d74 021fb596db81 18620a9071e5 d03502c43d74 021fb596db81 4b50c36aa662 d03502c43d74 021fb596db81 6ff5d340dd32 d03502c43d74 021fb596db81 39080397b24b d03502c43d74 021fb596db81 45123f1dc6c2 d03502c43d74 021fb596db81 72afcaec1fc9 d03502c43d74 021fb596db81 455f10f4d99b d03502c43d74 021fb596db81 0247d167f669 d03502c43d74 021fb596db81 61b7f7be3a7d d03502c43d74 021fb596db81 23fa6c9afe13 d03502c43d74 021fb596db81 0c2c8cf5a4f1 d03502c43d74 021fb596db81 9cfbfe1df631 d03502c43d74 021fb596db81 91eab336914e d03502c43d74 021fb596db81 a6c21ab0177e 358ba3f22237 861d734cd684 d10b36aa74a5 41b805ea7ac0 acacf8a252b0 98b6296a4571 3c5af87066e2 38b120ff9385 41b805ea7ac0 1847f2144b80 519fa8370045 41b805ea7ac0 3324e2f0a43c 12df7d49011f 8887c8607c79 d10b36aa74a5 41b805ea7ac0 58d9ec4f70e0 f9daca207207 7fc7297accb2 d10b36aa74a5 41b805ea7ac0 568ac10d450b c6cd9a5f8c5f c8b27125978d 4e737da9f85a 200adb9068e6 d10b36aa74a5 41b805ea7ac0 892bbe0a2c54 ca772c5cd1ad ba2b5659a223 d2d28b2812c0 fca136ff501b 1a41e2f7103c 9d8b2b5670d1 d10b36aa74a5 60882e1d15ca 1e85daa50bb5 d10b36aa74a5 41b805ea7ac0 aaee14c8d4a7 e674bd7de1f9 d10b36aa74a5 55441763ff85 26a39091df35 3addaa9c5653 5ad66afb98cf 766f5e527c56 ae7d828d2e29 2df41ad871a7 cae13a11c5a4 d10b36aa74a5 c76c58fd4ecd 5c9e5c587912 54f140b9727f bebf61b0147f 8bfa9249902e e3fb40311414 49ce0ff30919 95e9842f96e8 7c2e5720b2b5 81e1c1a3ad53 d10b36aa74a5 c7032858f206 d10b36aa74a5 2c3b5ba76fc9 8ea88f85028d 6453c99c914a 60df4d036d67 7917348ee5b2 e3ea30722d04 fd13be177e05 7c94521ff8f6 3aa7fc9f1ed7 9d8b2b5670d1 45643900cf2e d10b36aa74a5 2431b08e4f0b e674bd7de1f9 d10b36aa74a5 1017ef139937 28ca61eebfa7 b72038fc5ea1 39cb2944e729 9d8b2b5670d1 fcd8b332cd7f b0cddad03813 fd60f844e6d1 7c8f8a7abc72 d10b36aa74a5 41b805ea7ac0 65217738e126 243bd5183729 045553bdc127 d10b36aa74a5 41b805ea7ac0 63486a9f7efb 4688404338d1 666812bed2d7 d10b36aa74a5 161fb699f3a7 6691faea4414 7aa40307805c be6900dc7679 d10b36aa74a5 ca5d2be65f59 6691faea4414 5861f536c53f 055cf3c01871 ae7d828d2e29 a9e395e19fe5 670dacc432ca 33b5278566bc a7633b097b90 34b8fe6c9dda 5edb4ad4d164 54d732578951 e468f1bfdce2 930338dd27d0 7c95a1073b3e cdaefa892e13 88f06321c557 9d8b2b5670d1 44acb9cd4904 7ff6f142528c 7f5a57c59775 41b805ea7ac0 378360c7089e d10b36aa74a5 d10b36aa74a5 bc96beccc37e d0f8be6fbdf1 f5e0b232c668 d10b36aa74a5 d10b36aa74a5 ee632fd587b1 9045732b1bed 22cf293bc3a6 5861f536c53f ae7d828d2e29 670dacc432ca 447f882a23fc d10b36aa74a5 0544f42f220a 083eddee2661 09d2bccd1401 d10b36aa74a5 40a3332b3849 65633722bc93 0544f42f220a fb831f2b9a55 74d021b704a9 6c8205f4e812 d10b36aa74a5 083eddee2661 8969015c9024 7fe76a6f7fba 82da6f607522 5861f536c53f ae7d828d2e29 670dacc432ca 01491b87cf9c d10b36aa74a5 92d6130aed30 a19ff85402df f69b2d4f76cd c5d45d1806aa 9903e4f90878 b232d8230c57 f8e08a7e75ce 6219366ac440 41b805ea7ac0 d0f8be6fbdf1 09d2bccd1401 e0ad74f11f96 f5e0b232c668 d10b36aa74a5 6a892e48163e 2bf896cfca92 7aff0478cf94 f662f206d473 eb28bfcd2755 656d6b20fd25 6adc417252e4 28aabac0dc16 b51adf7d841b f3f62e9647e8 0c1eeb175e9a 7fe76a6f7fba ecbdd74f580f 65633722bc93 0544f42f220a 083eddee2661 09d2bccd1401 d10b36aa74a5 45965925029c f5e0b232c668 09d2bccd1401 d10b36aa74a5 9d8b2b5670d1 1fb7252481e0 8b7901f011de 9045732b1bed b9e620f1ec18 25f793ecc6ac 0544f42f220a 083eddee2661 09d2bccd1401 d10b36aa74a5 9d8b2b5670d1 8830df97673c ef373b2bbc0d f69b2d4f76cd 41b805ea7ac0 09d2bccd1401 d10b36aa74a5 9d8b2b5670d1 5679d4c300d8 d10b36aa74a5 0c049cf1444b 2a3a495c599e d5587ed90475 d10b36aa74a5 9d8b2b5670d1 48e1aaf19451 10fc8b941dd0 af8a725182ba 2cc32a16acfa 6cd77fc31403 e8b16a9ec2f6 276c0317f3da 51086cf65e69 4cbc4a347225 d10b36aa74a5 41b805ea7ac0 1abbd88b8fd2 264f244e2d59 cac5b52e4bb1 3a0dac577d9b ac54013c7349 5a6290a22533 1fe2c6723214 d10b36aa74a5 9d8b2b5670d1 f188b3ebf5fd d10b36aa74a5 ad054cb6b411 e976a4b9a7d9 7a5cfa4d1168 efcbcb921f70 e7d17710f990 ae7d828d2e29 8d1ab7d80c2f bac7d18b213b c956267de49e d10b36aa74a5 41d31289b3ac 21c47fb6b3d6 5af225abce29 9b195d6fbdf7 d10b36aa74a5 3349ea7844f8 d10b36aa74a5 6e6c0b9b2c97 ccd55b6d013b 7a5cfa4d1168 efcbcb921f70 e7d17710f990 23dc71231650 7dccfde3cd6b 04ca12e83f8c 670dacc432ca 9339b761b6f4 a31fc1d67c44 04640c9b60f0 38bae22baa18 3119fb3d23c1 0bf37874b7af d10b36aa74a5 a9e395e19fe5 25205e7617bc 5f1491727a14 b95a4b78d377 faf74aed671c d10b36aa74a5 2aa351624831 0a5689798501 d10b36aa74a5 3349ea7844f8 d10b36aa74a5 def3d5153679 4cb199d47560 a3fc64b9ecdf 19fe9f0a366c 47d79444e124 5861f536c53f 941b6daa6c54 ae7d828d2e29 a9e395e19fe5 670dacc432ca 3eddece10982 1b75c90ade1a 79d4b81d6df8 2b0585929dbc e1c7fdfaa6eb a9a47271840b 41b805ea7ac0 d10b36aa74a5 d10b36aa74a5 61dc0df678de d10b36aa74a5 20f8389d8ad0 5caa9ce35fb5 dc410d94d2bb 4cf4b9d3c0b5 719b15cacc77 a16c44ddfb80 2e175c0ffd5c e109a32814eb 8beaabe25ab7 d10b36aa74a5 d8d57201a230 b7a72c6a24db 3173dfb283a2 2561efce3f05 d10b36aa74a5 58c5ee31acb8 400993638e28 2cb442c06c00 7a1a370b2c05 28aabac0dc16 c8f06cdc270f 44ece1be4160 d10b36aa74a5 9f462e783f3b d10b36aa74a5 025fe3dc4469 09d2bccd1401 d10b36aa74a5 9d8b2b5670d1 5abfe22acde2 f5e0b232c668 e0ad74f11f96 eef33ba7d166 d10b36aa74a5 9d8b2b5670d1 7aff0478cf94 f5e0b232c668 e0ad74f11f96 d10b36aa74a5 b5b4ba3b65a4',
 'vip-dash.js':'5ecf2f4d83e6 6e3e5df0d189 7f2678ce1463 dd6c7c1e26b1 5d7654708abc a2d368083728 dbf03af41e30 9c8321d7df09 a18c5b8c5df0 dbd47a3a71d5 21fd093cc9fb 8caecfebcac0 ec0271153000 6ea093b27eb2 5ed1047bf3b7 d9ef36f5834e 007fec84a4af a16301e19d97 d10b36aa74a5 41b805ea7ac0 7cf23ef329f3 ac945d7706e4 d382283ca2b3 83c5086e5735 40fa47dd7365 49ceca91673a 1947ad7acca4 77eba385ab4f d10b36aa74a5 41b805ea7ac0 7f7f04317c77 18675399b28d 74ba4c1dcb5a b97e2d7c3c10 37c5c3c90383 b8538042c0d9 894c24bbd2dd f2dbf142ae35 d10b36aa74a5 9cc3a5c22b3d 40fa47dd7365 db1175c1415e d10b36aa74a5 30439b7c25ab d10b36aa74a5 d528e5760e31 3ec370650778 ee54e6886446 23c7217f7ba1 fd01224d32c7 d10b36aa74a5 9d8b2b5670d1 fa209ec66631 783994e77220 93a80b213dfe 0c049cf1444b 5c75f9e5157c d05bf02742c0 545d092eeb79 f6140bb72ec4 d10b36aa74a5 9d8b2b5670d1 9dabeb4ecd14 e13575a1968e fe0edddc4ad3 af2500d8e205 81b37c7c68f1 3d59c32017aa d10b36aa74a5 41b805ea7ac0 be4c287924a9 6119f71fca34 38f34a991842 d10b36aa74a5 9d8b2b5670d1 e9405723265b d10b36aa74a5 b5b4ba3b65a4',
 'vip-meta.js':'5ecf2f4d83e6 98a375899dac d3c95ca44aeb 90c0f1e63c86 dbf03af41e30 0a05d47a1948 bb040b5c8618 04187afad87d 7aa537bd29e8 d10b36aa74a5 1053442fc99c d10b36aa74a5 41b805ea7ac0 d10b36aa74a5 2394c47e4d62 f002a4d33eb5 d10b36aa74a5 41b805ea7ac0 d10b36aa74a5 d10b36aa74a5 41b805ea7ac0 4b74889712c3 d3e07f5e9358 15bf132c4958 07cff84bf545 d10b36aa74a5 0cd3cc45ad4e 216027855ae0 98dcab18520e d10b36aa74a5 41b805ea7ac0 9d656873e5a5 4de4d9ca2533 7dc51a694f29 94bfb9b9674c 04187afad87d 9734a340fdd7 d10b36aa74a5 2394c47e4d62 d10b36aa74a5 d10b36aa74a5 d03502c43d74 3fd0a43a1682 08e76a3dc2e5 d10b36aa74a5 d03502c43d74 931916314f4e 07c7ed752cdf 04187afad87d a08a10cb8e4f d10b36aa74a5 2394c47e4d62 4f3e62bedaf8 d10b36aa74a5 d10b36aa74a5 d10b36aa74a5 d03502c43d74 f9c093308a6a d89504ce0ec8 36b7299ea829 83441fcf185d d10b36aa74a5 d03502c43d74 d589c5b1043e e83b4401ef12 d10b36aa74a5 41b805ea7ac0 12d2775eb1eb 04187afad87d c588f869847f d10b36aa74a5 9d8b2b5670d1 d10b36aa74a5 2394c47e4d62 3e9bbfccb1c3 d10b36aa74a5 d10b36aa74a5 428f86c885a3 d10b36aa74a5 d03502c43d74 d66d5bcfe753 a83ee74af7c5 0326b5f13572 335dbacff74d e8a4d0d6ec99 26758c1985a8 457d7da938c8 54b15b313fa0 9d8b2b5670d1 d10b36aa74a5 d03502c43d74 1f55f21443b8 ae1f2c4bdc42 d3a20f368a06 f4200a5631d1 da9b8b829eff 15afb89b3efd 98282146f977 8a2584b74cbe 2e419a525dfb 653bb11d159d 9d776823f44b 2d97d3d68026 0aaaffdd3500 d10b36aa74a5 a849c2bd5061 d10b36aa74a5 d03502c43d74 5a29a2536290 64adf84f7ac4 0c8025f8b082 379a7fd8a9dc 9751532349d0 f56b74b5a64a 0aaaffdd3500 d10b36aa74a5 d10b36aa74a5 d03502c43d74 6f9b23d37e0c 1150d584d3a9 0aaaffdd3500 d10b36aa74a5 d03502c43d74 41f94cd6186b b2f4379b6230 3432c2719efc 5eb933c9f9a0 d10b36aa74a5 41b805ea7ac0 859081536cff e14ea42ba9b2 c164f29c2c1f d10b36aa74a5 9d8b2b5670d1 00cb5e63d924 0164c32359ef 9e80574b32a1 8eba527a86b4 61671055761d df6cb0f91689 4200f6c981d7 0694dfb00e9e 3fd4699b0acc 6d23f0f3e3f0 be931edc4b9b 8c3788df2f54 73ee920025c8 d10b36aa74a5 533dc69b04f3 c677c2437745 d10b36aa74a5 8082ad4acc05 d4cbe375c9a2 9d8b2b5670d1 d10b36aa74a5 dedaddff7638 302dfdcefe0b ebb07176fcd9 9d8b2b5670d1 0aa79166db4f d6f4ffa2a3d2 5365f45758dd ebb07176fcd9 9d8b2b5670d1 0aaaffdd3500 d10b36aa74a5 9d8b2b5670d1 cdd205c3f6b8 d10b36aa74a5 0c049cf1444b d10b36aa74a5 b5b4ba3b65a4',
 'index.html':'cf54602a641a ea92ecc85e6b 452c7d71821c acda1f9162cf efa7e19b9fcd 41b805ea7ac0 c5f8729da916 7fa4b844132c 41b805ea7ac0 da9e434e52dc 33149ceb7f87 41b805ea7ac0 398c36faa702 2da2d5b850ce 41b805ea7ac0 b5b4ba3b65a4 ad65249a4352 d10b36aa74a5 74f3b58f0002 cdc90dfae8c4 f4b943d658a2 c33d63859cd1 c110b0f44660 80e293592d33 8b40580448f2 6ef5f27ce23c d10b36aa74a5 74a87fcdc9d0 4d7860948bf0 2a1fc478bd5d 38ade0d40be8 61669da8bfbe 6f489b244e75 095dc76e35ac d81551c0625c 1672d8f53db4 d2dcc07012ac 0de2e1207e35 3b1222e7cbe7 dac5e6045f49 16c0e4a7584d 98ad28d4ceb3 98bd5d2446f9 60d63d47193f 80dc7a78b934 1f45818e37ad 3f5ef4ad40cc a30878c15dae 1eb1bbc43739 664364157dc4 df8ede70b3db 217bf7cfd25b 60d63d47193f 658dd71005a1 2ac1899342c4 501fb26bb1cd 4b2731771436 ff2f40d393b9 4430f0e14330 501fb26bb1cd 4b2731771436 a30878c15dae 6161847ee096 98ad28d4ceb3 98bd5d2446f9 a30878c15dae d10b36aa74a5 5a37f7b20332 089443d54e51 4e66b9816553 4e9557e76d72 7f6066e96a2c 40717225f977 6e72ee8baf13 57002b0109ba df2480d19407 e50e5c931659 5e7c9e499e85 814fbc030176 6fe6f1e910a1 7944335cc8db 10e32508513f 6ac761468dae 344812066cc2 e6b9a0bf5494 96cd342cf45b c79ce6e7a90b cb747323cab2 bec6194f80c8 14a3de29d66c 8af8a551384c af826cf41a3e 9948d3b97f69 a6a525d92ad7 94ab7889b0e0 bec6194f80c8 14a3de29d66c ff99821512be 1c4d56c8e134 1363e150f431 34d7a301bb60 3f5ef4ad40cc 0a432c1c691d bec6194f80c8 d705d2172725 b1ed8bd76ded 01d607cbf917 41f559682edf 0c7769fb583f ff99821512be 14a3de29d66c 0dbb24dc7597 c386158ca169 d81551c0625c e50e5c931659 8829bcdcb6fd 4e44048606ad 3bde6981661d a4287e1ac559 3dc9c801db6b acda3b672260 e127a1ac78c9 a4ea9ac51110 e211ad3417e3 b9d05e93b03d e566dcb3630a d705d2172725 30f31e1cdc2c 98ad28d4ceb3 bf5871c78fc2 c726fc650aa9 e7790a664987 2575e93d1e55 c4f140a80981 db506014a1e1 1c1630a04674 450ab41e3c05 1363e150f431 898c1886231c 05caf7b05c53 4b2731771436 ff2f40d393b9 bc11e5e82725 1130e6c41e70 fca42d3c70d5 a9312be4ea2f 976a3f214039 4d56c276afbe 9948d3b97f69 d10b36aa74a5 c9b59e111271',
 'audio-dock.js':'4cfb2cd387c3',
 'game-settings.js':'a21cbc4827b1 e41c20797f37 10184a5f4d47 94c9cd725aa0 146d591d5a52 af6a7b089c92',
 'game.js':'3064033ffcc3 a7cfd9c4df8b 6f956343b153 999546afd1cc e32c96a4990a 57bd13f2d954 26dfb99eb93d d52ad826b478 7f7f04317c77 55b55acd3452 cff68512f707 894c24bbd2dd 9d8b2b5670d1 d10b36aa74a5 d10b36aa74a5',
 'gamepix-hosted.js':'752db982c37a',
 'lang.js':'86986ecbf610 e30655cf0926 2786f3d6d811',
 'mini-frame-fullscreen.js':'4cfb2cd387c3',
 'playtest-pulse.js':'06d76119467d',
 'studio-audio.js':'2bf1a96d7c7a caa856d756d1',
 'studio-music.js':'2bf1a96d7c7a',
 'upgrade.js':'ae6d20a1747a 08f4bf126455 5cc0dc215b62 1abfdd587971 76c3c40b7568 f47b71cf57a0 df7618aaacc4 5d738e9e7516 6bcb65dfdd4f 4183c9edaa04 1449c7adf47f da44a3d781fa 8be687c49963 cafa4913615a 5790a6f13b05 f496a7f92267 d65f5bd3cb3e 8d32ea7c0c40 606b39430762 719d3020606f 623bad095ad4 df75dbd23401 bc8ad03ece08 163403481aba 3ef1a439e39c 1695cd228b46 725dbc5c59bc 19e2716341e2 81126ab2f558 85f11e45790a d500b6d770fb 8366e42ebdb0 34b0255d5cd2 e2f39c2f0ff6 f25935a638d6 41b805ea7ac0 7a1a370b2c05 d10b36aa74a5 41b805ea7ac0 d10b36aa74a5 41b805ea7ac0 d92d6fbec188 d10b36aa74a5 d10b36aa74a5'};
const DRAWS=/\bc\s*(\.\s*(fill|stroke|draw|put|arc|rect|roundRect|createPattern|createLinear|createRadial|moveTo|lineTo|bezier|quadratic|ellipse|globalAlpha|globalComposite|filter|shadow|setTransform|transform|translate|scale|rotate|clip|letterSpacing|line|font|text)|\[)|getContext|\b(circ|box|glow|txt|line|bg|burst|fxDraw|fxTick|winEffect)\s*\(|\b(globalThis|self|window)\s*(\.|\[)\s*["']?(circ|box|glow|txt|line|bg|fxDraw|burst)\b|Object\.assign\s*\(\s*(window|globalThis|self)\b|defineProperty|Reflect\.|requestAnimationFrame|\.style\b|setProperty|adoptedStyleSheets|insertRule/;
const DECOR=/background|box-shadow|text-shadow|gradient|border-image|filter|opacity|transform|(?<![-\w])content\s*:|::?(before|after)\b|url\(|mask|animation|@keyframes|<svg|<img|<canvas|<picture|data:image/i;
const statements=src=>src.split(/(?<=[;{}\n])/).map(x=>x.trim()).filter(Boolean);
const withoutFactory=src=>{const a=src.indexOf('G["flip-dash"]=()=>{'),b=src.indexOf('G["parcel-panic"]=()=>{',a);return a<0||b<a?src:src.slice(0,a)+'/*factory*/'+src.slice(b);};
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,12);
const SHARED='src/vip-games/flip-dash/_shared/';
const pairs=[['src/vip-games/flip-dash/index.html','public/flip-dash/index.html']];
for(const f of fs.readdirSync(SHARED).filter(f=>/\.(m?js|css|html?)$/.test(f)))pairs.push([f==='upgrade.js'?vipUpgrade:f==='game.js'?vipGame:SHARED+f,'public/'+f]);
const pinList=[];
if(vipUpSrc.split(LEVELS_HEAD).length>2||vipUpSrc.includes(LEVELS_HEAD)&&!levelsFactoryOf(vipUpSrc))fail('VIP upgrade.js: G["flip-dash-levels"] must appear once, right after the classic G["flip-dash"] factory and before G["parcel-panic"]');
for(const [vf,pf] of pairs){
 if(vf===vipGhost||levelsOnly)continue;// ghost.js is compared exactly below
 const name=vf===vipUpgrade?'upgrade.js':vf===vipGame?'game.js':vf.replace(SHARED,'').replace('src/vip-games/flip-dash/','');
 let v=fs.readFileSync(vf,'utf8'),pu=fs.existsSync(pf)?fs.readFileSync(pf,'utf8'):'';
 if(vf===vipUpgrade){v=withoutFactory(v);pu=withoutFactory(pu);}
 const sv=statements(v),sp=statements(pu),left=new Map(),pins=new Map();for(const h of (PINNED[name]||'').split(' ').filter(Boolean))pins.set(h,(pins.get(h)||0)+1);
 for(const x of sp)left.set(x,(left.get(x)||0)+1);
 for(const x of sv){const n=left.get(x);if(n){left.set(x,n-1);continue;}
  const h=hash(x);pinList.push(name+' '+h+'  '+x.slice(0,160));
  if(!pins.get(h))fail('VIP '+name+' has a statement that is not in '+pf+' and not on the reviewed list: '+x.slice(0,160));else pins.set(h,pins.get(h)-1);
  if(DRAWS.test(x))fail('VIP '+name+' adds a statement that draws or styles: '+x.slice(0,160));}
 for(const [h,n] of pins)if(n)fail('VIP '+name+': reviewed statement '+h+' no longer present (update the list)');
 // Statements that draw or move the canvas must appear in the same order in both, none dropped or added.
 const DRAWLIKE=/\bc\s*[.[]|\b(bg|glow|box|circ|txt|line|burst|fxDraw|fxTick|winEffect)\s*\(|getContext|requestAnimationFrame/;
 const dv=sv.filter(x=>DRAWLIKE.test(x)),dp=sp.filter(x=>DRAWLIKE.test(x));
 if(dv.length!==dp.length||dv.some((x,i)=>x!==dp[i])){const i=dv.findIndex((x,i)=>x!==dp[i]);
  fail('VIP '+name+' drawing statements differ from '+pf+' (in order) at #'+i+': VIP '+String(dv[i]).slice(0,120)+'  public '+String(dp[i]).slice(0,120));}
 // Decorative CSS and markup: the VIP file may not use any of these more often than its public counterpart does.
 const count=t=>{const m={};for(const x of t.match(new RegExp(DECOR.source,'gi'))||[]){const k=x.toLowerCase().replace(/\s+/g,'');m[k]=(m[k]||0)+1;}return m;};
 // A pseudo-element rule whose whole body is display:none only hides something (the sideways-phone eyebrow).
 const hideOnly=t=>t.replace(/[^{}]*::?(before|after)\s*\{\s*display\s*:\s*none\s*(!important)?\s*;?\s*\}/gi,'');
 const cv=count(hideOnly(v)),cp=count(pu);for(const [k,n] of Object.entries(cv))if(n>(cp[k]||0))fail('VIP '+name+' uses "'+k+'" '+n+' times, public '+pf+' '+(cp[k]||0));
}
if(direct&&process.argv.includes('--pins')){console.log(pinList.join('\n'));process.exit(0);}
// No VIP script, the factory included, may redefine a drawing helper.
const HELPER_REDEF=/\bfunction\s+(bg|glow|box|circ|txt|line)\s*\(|(?:^|[^.\w$])(bg|glow|box|circ|txt|line)\s*(=[^=>]|\+=|\|\|=|&&=|\?\?=)|\b(window|globalThis|self)\s*(\.|\[\s*["'])\s*(bg|glow|box|circ|txt|line)\b/m;
for(const [vf] of pairs){if(!vf.endsWith('.js')||vf===vipGame)continue;const src=fs.readFileSync(vf,'utf8');
 const m=src.match(HELPER_REDEF);if(m)fail('VIP '+vf.replace(SHARED,'')+' redefines a drawing helper: '+m[0]);}
// public/ghost.js draws the best-run ghost; the VIP copy differs only by its Chinese label and by not starting the
// ghost on a Head Start run (which begins mid-course), one reviewed statement in begin().
{const zh='document.documentElement.lang.startsWith("zh")?"最佳纪录残影":"BEST GHOST"';
 if(fs.readFileSync('public/ghost.js','utf8')!==fs.readFileSync(vipGhost,'utf8').replaceAll(zh,'"BEST GHOST"').replace('function begin(){active=!window.FDVIP?.ghostOff?.();','function begin(){active=true;'))fail('VIP ghost.js draws the ghost differently from public/ghost.js');}
// The factory must depend only on game state: no browser environment, clock or storage reads that a sandbox cannot see.
// (The sandbox also traps every global and window read at run time; this catches reads behind branches it never takes.)
// The same rules apply to the levels factory, with its own reviewed window and name lists (LEVELS_WINDOW, LEVELS_NAMES
// in scripts/check-flip-dash-vip-levels-art.mjs); the names it uses that are not reviewed yet are printed in one line.
const levelsMod=await import('./check-flip-dash-vip-levels-art.mjs');
function staticRules(src,label,windowOk,typeofOk,namesOk,unknown){
 const f=src.replace(/"(?:[^"\\]|\\.)*"/g,'""').replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,' ').replace(/([{,]\s*)[\w$]+\s*:/g,'$1_k:');// strings, comments and object keys aside
 const m=f.match(/(?<![.\w$])(document|navigator|location|matchMedia|performance|localStorage|sessionStorage|Date|innerWidth|innerHeight|outerWidth|screen|devicePixelRatio|globalThis|self|top|parent|frames|eval|Function|import|setInterval|requestAnimationFrame|getComputedStyle)\b/);
 if(m)fail('VIP Flip Dash '+label+' reads '+m[1]+', which the sandbox cannot cover');
 for(const w of f.matchAll(/(?<![.\w$])window\b\s*(\.\s*([\w$]+)|.)/g))if(!windowOk.includes(w[2])){if(unknown&&w[2])unknown.add('window.'+w[2]);else fail('VIP Flip Dash '+label+' uses window'+(w[2]?'.'+w[2]:' directly'));}
 for(const w of f.matchAll(/\btypeof\s+([\w$]+)/g))if(!typeofOk.includes(w[1]))fail('VIP Flip Dash '+label+' tests typeof '+w[1]);
 // Every name (identifier or property) is one the public factory uses or a reviewed one. A new name (constructor,
 // this, Intl, a new canvas property ...) fails until it is reviewed.
 const toks=s=>new Set(s.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g,' ').replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g,'""').match(/[A-Za-z_$][\w$]*/g));
 const pub=toks(factoryOf(pubUpSrc));
 for(const x of toks(src))if(!pub.has(x)&&!namesOk.has(x)){if(unknown)unknown.add(x);else fail('VIP Flip Dash factory uses the name '+x+', which neither public nor the reviewed #304 code uses');}
 if(src.includes('`'))fail('VIP Flip Dash '+label+' uses a template literal');}
// Names in the classic VIP factory beyond public: the reviewed #304 names below.
// Dash (gameplay upgrade 1): dash dashT gain charge round dashRate dashNow dashes smash smashes dashing dx dy ds toFixed dashKnown.
const VIP_NAMES='HX startSec played blocksView dash dashT gain charge round dashRate dashNow dashes smash smashes dashing dx dy ds toFixed dashKnown hub FDVIP emit data mods warnT laserWarn startSector startShield steadyChain streak laserView map pickups CHAIN_MAX ENTRY FIRE L LANE MIN_GAP Object P PX ROMAN SECTORS SECTOR_LEN SH STEP SW TAU TUTORIAL WARN WEIGHTS __flipDash a addEventListener arc assign at b banner before beginPath blocks bonus broken by cause chain cn cnName color continue cursor cx cy d dead die done double e else en enName end entries events extra f1 f2 fire firing flipAt frac fromSide gap gapOf genSector get globalAlpha grow hint hit hx hy info_ invuln kind l language laser laserHints lasers last left life lineWidth m maxMult missed mult mwFlipRun mx my n name near null over pattern pick pop pops pts pyS r reduce restore risk run running s save seconds sector sectorInfo sectorOf setTimeout shield shields sin single size soaked some splice state status stay stroke strokeStyle sx t tag text top useShield values w warn while xx yy z zig';
staticRules(factoryOf(vipUpSrc),'factory',['mwMiniStats','addEventListener','mwFlipRun','__flipDash','FDVIP'],['portrait'],new Set(VIP_NAMES.split(' ')),null);
const levelsSrc=levelsFactoryOf(vipUpSrc),levelsUnknown=new Set();
// The levels factory may use the public names, the reviewed classic names and its own reviewed list.
if(levelsSrc)staticRules(levelsSrc,'levels factory',levelsMod.LEVELS_WINDOW,['portrait'],new Set([...VIP_NAMES.split(' '),...levelsMod.LEVELS_NAMES.split(/\s+/).filter(Boolean)]),levelsUnknown);
if(levelsUnknown.size)fail('VIP Flip Dash levels factory uses '+levelsUnknown.size+' names neither public nor reviewed (review, then add to LEVELS_NAMES / LEVELS_WINDOW): '+[...levelsUnknown].sort().join(' '));
if(vipUpSrc.includes('#ffffff14'))fail('VIP still draws the moving #ffffff14 star field');

// 2. Record what each draw() does, with the canvas state each call is drawn under.
// The canvas is a Proxy: every property write is tracked, and any non-default value (shadow colour and offsets,
// letter spacing, line join, blend, filter and the rest) is part of the state each call is recorded under. Every
// global and window read the factory makes is trapped too, so draw() cannot depend on anything the sandbox does not see.
const CANVAS_DEFAULTS={shadowBlur:0,shadowColor:'rgba(0, 0, 0, 0)',shadowOffsetX:0,shadowOffsetY:0,filter:'none',globalCompositeOperation:'source-over',
 lineJoin:'miter',miterLimit:10,lineDashOffset:0,letterSpacing:'0px',wordSpacing:'0px',fontKerning:'auto',fontStretch:'normal',fontVariantCaps:'normal',
 textRendering:'auto',direction:'inherit',imageSmoothingEnabled:true,imageSmoothingQuality:'low'};
// Set by the helpers right before they draw (and recorded with each direct call), so not part of the carried state.
const PER_CALL=new Set(['fillStyle','strokeStyle','lineWidth','font','textAlign','textBaseline','lineCap']);
const BUILTINS=new Set(['Math','Number','String','Array','Object','JSON','Boolean','Infinity','NaN','undefined','isFinite','isNaN','parseInt','parseFloat','Set','Map','Symbol','Error']);
const WINDOW_OK=new Set(['mwMiniStats','addEventListener','mwFlipRun','__flipDash','FDVIP']);
const envSeen={};// file -> Set of unexpected global/window reads
// Code that escapes the scope (e.g. through a Function constructor) reads the real global object: while a factory
// runs, browser and clock globals there are traps that record the read.
let hostFile=null;const HOST_TRAPS=['document','navigator','location','window','self','top','parent','frames','screen','matchMedia',
 'innerWidth','innerHeight','outerWidth','devicePixelRatio','chrome','Date','performance','Intl','localStorage','sessionStorage','requestAnimationFrame','process'];
const hostSaved=HOST_TRAPS.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
for(const [k,d] of hostSaved)Object.defineProperty(globalThis,k,{configurable:true,get(){if(hostFile)(envSeen[hostFile]||(envSeen[hostFile]=new Set())).add('global '+k);return d?(d.get?d.get.call(globalThis):d.value):undefined;},
 set(v){if(hostFile)(envSeen[hostFile]||(envSeen[hostFile]=new Set())).add('global '+k+'=');}});
const restoreHost=()=>{for(const [k,d] of hostSaved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}};
// Draw coverage: every drawing call written in the VIP draw() must actually run in some sandbox frame, so a piece
// gated on a state the runs never reach cannot hide from the frame checks. Sites are line:column in the sandbox
// function (body starts on line 3; the first factory line is offset by the wrapper prefix).
const drawSites=new Set();
const WRAP='with(__scope){return (function(){"use strict";';
// The levels factory is scanned whole (src given, whole=true): a drawing call anywhere in it must run in some frame.
function staticDrawSites(file,src=factoryOf(fs.readFileSync(file,'utf8')),whole=false){
 const f=src.replace(/\/\/[^\n]*/g,m=>' '.repeat(m.length));
 const d=whole?0:f.indexOf('draw(){');const sites=[];if(d<0)return sites;
 const pos=i=>{const before=f.slice(0,i),line=before.split('\n').length,col=i-before.lastIndexOf('\n');return (line+2)+':'+(line===1?col+WRAP.length:col);};
 for(const m of f.slice(d).matchAll(/(?<![\w$.])(bg|glow|box|circ|txt|line)\s*\(|(?<![\w$.])c\s*\.\s*(\w+)\s*\(/g)){
  const i=d+m.index,at=m[1]?i:i+m[0].indexOf(m[2]);const name=m[1]||'c.'+m[2];
  if(m[2]&&/^(createLinearGradient|createRadialGradient|setLineDash|getLineDash|measureText)$/.test(m[2]))continue;
  const before=f.slice(0,i),line=before.split('\n').length;sites.push({name,line,key:pos(at),alt:pos(i)});}
 return sites;}
// opt (levels pass only): {name, src, cover, windowOk, envKey, win, ctx, level, finishStops}: another factory in the same
// sandbox, with its own coverage set, window list and extra globals; finishStops makes finish() set running=false.
function makeGame(file,portrait,lang,reduce,running=true,opt=null){
 const log=[],fx=[];let rec=false,stack=[];const envKey=opt?.envKey||file,seen=envSeen[envKey]||(envSeen[envKey]=new Set()),winOk=opt?.windowOk?new Set(opt.windowOk):WINDOW_OK;
 let st={alpha:1,dash:'',m:[1,0,0,1,0,0],props:{}};
 const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
 const stateKey=()=>{const o=[];if(st.m.some((v,i)=>Math.abs(v-[1,0,0,1,0,0][i])>1e-9))o.push('m='+st.m.map(v=>+v.toFixed(4)));
  for(const [k,v] of Object.entries(st.props))if(v!==CANVAS_DEFAULTS[k])o.push(k+'='+String(v));return o.join(';');};
 const cover=opt?opt.cover:file===vipUpgrade?drawSites:null;
 const put=(fn,args)=>{if(!rec)return;log.push({fn,args:[...args],alpha:+st.alpha.toFixed(4),dash:st.dash,state:stateKey()});
  // Coverage: which drawing call in the VIP draw() made this call (frame 2 of the stack: put <- helper/method <- site).
  if(cover){const lim=Error.stackTraceLimit;Error.stackTraceLimit=4;const e=new Error();Error.stackTraceLimit=lim;
   const m=String(e.stack).split('\n')[3]?.match(/<anonymous>:(\d+):(\d+)\)?$/);if(m)cover.add(m[1]+':'+m[2]);}};
 const per={fillStyle:'',strokeStyle:'',lineWidth:1,font:'',textAlign:'',textBaseline:'',lineCap:''};
 const grad=(kind,a)=>({stops:[],toString(){return kind+'('+a+')['+this.stops+']';},addColorStop(o,col){this.stops.push(o+':'+col);}});
 const methods={
  save(){stack.push({...st,m:[...st.m],props:{...st.props}});put('c.save',[]);},restore(){st=stack.pop()||st;put('c.restore',[]);},
  setLineDash(d){st.dash=d.join(',');},getLineDash(){return st.dash?st.dash.split(',').map(Number):[];},
  translate(x,y){st.m=mul(st.m,[1,0,0,1,x,y]);put('c.translate',[x,y]);},scale(x,y){st.m=mul(st.m,[x,0,0,y,0,0]);put('c.scale',[x,y]);},
  rotate(a){st.m=mul(st.m,[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]);put('c.rotate',[a]);},
  transform(...n){st.m=mul(st.m,n);put('c.transform',n);},setTransform(...n){st.m=n.length===6?n:[1,0,0,1,0,0];put('c.setTransform',n);},resetTransform(){st.m=[1,0,0,1,0,0];put('c.resetTransform',[]);},
  createLinearGradient(...a){return grad('lg',a);},createRadialGradient(...a){return grad('rg',a);},createConicGradient(...a){put('c.createConicGradient',a);return grad('cg',a);},
  measureText(s){return {width:String(s).length*10};}};
 const c=new Proxy({},{
  get(_,k){if(typeof k==='symbol')return undefined;if(k==='globalAlpha')return st.alpha;if(k in per)return per[k];if(k in methods)return methods[k];
   if(k in st.props)return st.props[k];if(k in CANVAS_DEFAULTS)return CANVAS_DEFAULTS[k];if(k==='canvas')return {width:portrait?540:960,height:portrait?960:540};
   // Any other method: recorded with the state it uses. Fills record the fill style; strokes the stroke style and width; text also the font.
   return (...a)=>{const s=/^fill/.test(k)?['fill='+String(per.fillStyle)]:/^stroke/.test(k)?['stroke='+String(per.strokeStyle),'lw='+per.lineWidth]:[];
    if(/Text$/.test(k))s.push('font='+per.font,'align='+per.textAlign+'/'+per.textBaseline);put('c.'+k,[...a,...s]);};},
  set(_,k,v){if(k==='globalAlpha')st.alpha=v;else if(PER_CALL.has(k))per[k]=v;else st.props[k]=v;return true;}});
 const helpers={};for(const h of ['bg','glow','box','circ','txt','line'])helpers[h]=(...a)=>put(h,a);
 const winStore={mwMiniStats:null,addEventListener(){},mwFlipRun:null,...(opt?.win||{})};
 const window=new Proxy(winStore,{get(o,k){if(typeof k==='string'&&!winOk.has(k))seen.add('window.'+k);return o[k];},
  set(o,k,v){if(!winOk.has(k))seen.add('window.'+String(k)+'=');o[k]=v;return true;},has(o,k){seen.add('"'+String(k)+'" in window');return k in o;}});
 const ctx={G:{},window,seed:'art-check',seeded:s=>{let x=0;for(const ch of s)x=(x*31+ch.charCodeAt(0))>>>0;return()=>((x=(x*1664525+1013904223)>>>0)/4294967296);},
  language:()=>lang,info(){},add(){},tone(){},vibrate(){},event(){},setTimeout(){},
  // Effects (the shared burst()/winEffect() particles, flash and shake) are recorded so each can be tied to its cause.
  burst(x,y,col,n){fx.push(['burst',x,y,col,n]);},winEffect(x,y){fx.push(['winEffect',x,y]);},finish(...a){fx.push(opt?['finish',...a]:['finish']);if(opt?.finishStops)ctx.running=false;},
  shake:0,flash:0,combo:0,running,reduce,TAU:Math.PI*2,portrait,c,...helpers,...(opt?.ctx||{})};
 // Free identifiers resolve through this scope: known names come from ctx, plain JS built-ins pass, anything else
 // (document, globalThis, Date, performance, ...) is recorded as an unexpected read and is undefined.
 const scope=new Proxy(ctx,{has(o,k){return typeof k==='string';},
  get(o,k){if(k===Symbol.unscopables)return undefined;if(k in o)return o[k];if(BUILTINS.has(k))return globalThis[k];seen.add(String(k));return undefined;},
  set(o,k,v){if(!(k in o))seen.add(String(k)+'=');if(k==='flash'||k==='shake')fx.push([k,v]);o[k]=v;return true;}});
 // The factory body runs in strict mode, as in the browser (upgrade.js is "use strict"), inside the trapping scope.
 const raw=new Function('__scope',WRAP+(opt?opt.src:factoryOf(fs.readFileSync(file,'utf8')))+'return G['+JSON.stringify(opt?opt.name:'flip-dash')+']();})();}');
 const inGame=fn=>(...a)=>{const prev=hostFile;hostFile=envKey;try{return fn(...a);}finally{hostFile=prev;}};
 const game0=inGame(()=>raw(scope))(),game={};for(const k of ['init','tick','draw','down','key'])if(game0[k])game[k]=inGame(game0[k].bind(game0));
 game.init(opt?.level);
 // flash and shake decay in the browser (fxTick); here they are cleared before each tick so every write is seen as set.
 const tick=game.tick;game.tick=dt=>{ctx.flash=0;ctx.shake=0;return tick(dt);};
 return {game,fx,ctx,win:winStore,frame(){log.length=0;rec=true;try{game.draw();}finally{rec=false;}return log.slice();}};
}

// 3. Which public calls are original art. Group leaders are glows; the group length is what public draws per object.
const T={false:{block:['glow',61,'#fb648850',3],star:['glow',34,'#ffe88a44',3],player:['glow',78,'#4ce8fd66',7]},
 true:{block:['glow',58,'#fb648845',3],star:['glow',32,'#ffe88a44',3],player:['glow',73,'#4ce8fd55',6]}};
const leader=(P,call)=>{if(call.fn!=='glow')return null;for(const [k,[,r,col]] of Object.entries(T[P]))if(call.args[2]===r&&call.args[3]===col)return k;return null;};
const rel=(call,ax,ay)=>{const a=[...call.args];
 if(['glow','circ','txt','box'].includes(call.fn)){a[0]=+(a[0]-ax).toFixed(3);a[1]=+(a[1]-ay).toFixed(3);}
 if(call.fn==='line'){a[0]=+(a[0]-ax).toFixed(3);a[1]=+(a[1]-ay).toFixed(3);a[2]=+(a[2]-ax).toFixed(3);a[3]=+(a[3]-ay).toFixed(3);}
 return JSON.stringify([call.fn,a,call.alpha,call.dash,call.state]);};
function split(P,log){
 // Backdrop = everything before the first object group; objects = leader + fixed length.
 const groups=[];let first=log.findIndex(c=>leader(P,c));if(first<0)first=log.length;
 for(let i=first;i<log.length;i++){const k=leader(P,log[i]);if(!k)continue;const n=T[P][k][3],g=log.slice(i,i+n);
  groups.push({kind:k,at:i,anchor:[g[0].args[0],g[0].args[1]],sig:g.map(c=>rel(c,g[0].args[0],g[0].args[1]))});i+=n-1;}
 return {backdrop:log.slice(0,first),groups};}
const key=c=>JSON.stringify([c.fn,c.args,c.alpha,c.dash,c.state]);

// 4. The VIP gameplay pieces and UI that shipped in #304 (jxianhua is deciding whether painted art replaces them; see
// PROMPTS.md in the task evidence). Anything VIP-only outside this list is new decoration and fails.
// Each piece is pinned to where #304 draws it (lane, HUD slot, pickup or player position), with its alpha, and counted.
const near=(v,list)=>list.some(x=>Math.abs(v-x)<1e-6);
const TEXT=/^[A-Za-z0-9 \u4e00-\u9fff\u3001-\u3003\u300c\u300d\uff01\uff08\uff09\uff0c\uff1a\uff1f·!?+=\-:.,'()×→「」%]+$/;
const hud=P=>({mx:P?488:905,my:P?40:36,sx:P?52:780,hx:P?270:480,hy:P?66:496});
const laneAt=(P,x,y)=>P?near(x,[145,395]):near(y,[126,410]);
// #304 text, pinned to its slot (size, colour and position where fixed) and to the words the game writes there:
// floating pops (at the player), the HUD sector name and multiplier, the teaching hints, the sector banner lines.
const NAME='(DRIFT|PULSE|LASER GRID|STORM|OVERDRIVE|漂流|脉冲|激光阵|风暴|超载)( [IVX]+| \\d+)?';
const POPS={'20#fff4b8':/^\+\d+$/,'21#9ff8ff':/^(CLOSE! \+|险过！\+)\d+$/,'18#ffd0dc':/^(LASER DODGED \+|躲过激光 \+)\d+$/,
 '17#ffb2c4':/^(MULTIPLIER -1|倍率 -1)$/,'20#bff2ff':/^(SHIELD READY|护盾就绪|SPARE SHIELD \+\d+|备用护盾 \+\d+)$/,'22#bff2ff':/^(SHIELD SAVED YOU|护盾抵挡！)$/,
 // Dash: the meter filling up, the dash starting, and each block smashed during it (numbered, so no two pops match).
 '19#ffe38a':/^(DASH READY|冲刺就绪)$/,'24#9ff8ff':/^(DASH!|冲刺！)$/,'21#ffb6c8':/^(SMASH |撞碎 )\d+ · \+\d+$/};
const HINTS=['TAP TO FLIP · AVOID PINK BLOCKS','点击翻转 · 避开粉色方块','GRAB STARS TO RAISE YOUR MULTIPLIER','收集星星，提升倍率','FLASHING LANE = LASER · SWITCH AWAY','闪烁跑道 = 激光 · 立刻换道'];
// The Dash teaching line, only while a full meter is waiting (upright: phones hold; sideways also names Shift).
const DASH_HINTS={true:['DASH READY · HOLD TO SMASH BLOCKS','冲刺就绪 · 长按撞碎方块'],false:['DASH READY · HOLD OR PRESS SHIFT','冲刺就绪 · 长按或按 Shift']};
const textSlot=(c,P,f)=>{const [x,y,s,size,col]=c.args,h=hud(P),k=size+col,SW=P?540:960;
 // Pops float up from the player: upright at the player's x, sideways at x=285 (PX+60), between the lanes' rails.
 if(POPS[k]){const ok=POPS[k].test(s)&&(P?f.player&&near(x,[f.player[0]])&&y>=669.9&&y<=710.1:x===285&&y>=49.9&&y<=374.1);if(ok){f.pops.push(s+'|'+x);const i=f.livePops.indexOf(s);if(i<0)return false;f.livePops.splice(i,1);}return ok;}
 if(x===h.hx&&y===h.hy)return k===(P?'18':'17')+'#f2eaff'&&new RegExp('^(SECTOR \\d+ · |第 \\d+ 区 · )'+NAME+'$').test(s);
 if(x===h.mx&&y===h.my)return size===26&&['#ffe38a','#9ff8ff','#d8d2f0'].includes(col)&&/^x\d+$/.test(s);
 if(P?(x===270&&y===925):(x===480&&y===268))return k===(P?'17#ffffffcc':'22#ffffffa8')&&(HINTS.includes(s)||DASH_HINTS[P].includes(s)&&f.st.dash>=1&&!f.st.dashing);
 // The Dash meter: one text in its own slot (sideways under the bottom rail at the left, upright under the lanes),
 // only while running, and reading exactly the state: the seconds left, READY, or the percentage filled.
 if(P?(x===270&&y===900):(x===120&&y===500)){const z=P?'16':'17',st=f.st;if(!f.running||typeof st.dash!=='number')return false;
  if(st.dashing)return k===z+'#9ff8ff'&&(s==='DASH '+st.dashT.toFixed(1)+'s'||s==='冲刺 '+st.dashT.toFixed(1)+' 秒');
  if(st.dash>=1)return k===z+'#ffe38a'&&['DASH READY','冲刺就绪'].includes(s);
  return k===z+'#d8d2f0'&&(s==='DASH '+Math.floor(st.dash*100)+'%'||s==='冲刺 '+Math.floor(st.dash*100)+'%');}
 if(x!==SW/2||!f.st.banner)return false;
 if(P)return k==='15#ffe38a'&&/^(SECTOR \d+|第 \d+ 区)  ·  (BONUS \+|奖励 \+)\d+$/.test(s)&&y===816||k==='30#ffffff'&&new RegExp('^'+NAME+'$').test(s)&&y===852;
 return k==='20#ffe38a'&&/^(SECTOR \d+|第 \d+ 区)$/.test(s)&&y===236||k==='36#ffffff'&&new RegExp('^'+NAME+'$').test(s)&&y===274||k==='16#cfe9ff'&&/^(BONUS \+|奖励 \+)\d+$/.test(s)&&y===310;};
// Approximate box of a centred text (CJK glyphs one em wide, others .6 em) or of a box() call.
const boxOf=c=>{if(c.fn==='txt'){const [x,y,s,size]=c.args,w=[...String(s)].reduce((n,ch)=>n+(/[\u3000-\u9fff\uff00-\uffef]/.test(ch)?1:.6),0)*size;
  return {x0:x-w/2,x1:x+w/2,y0:y-size/2,y1:y+size/2,what:JSON.stringify(s)};}
 const [x,y,w,h]=c.args;return {x0:x,x1:x+Math.max(w,200),y0:y,y1:y+h,what:'bar'};};
const KNOWN=[
 ['save/restore/path',(c)=>['c.save','c.restore','c.beginPath'].includes(c.fn)],
 ['shield pickup',(c,P,f)=>{if(c.fn==='glow'&&c.args[2]===40&&c.args[3]==='#8fe3ff55'&&c.alpha===1&&laneAt(P,c.args[0],c.args[1])){f.pick.push(c.args[0]+','+c.args[1]);return f.pick.length<=3;}
  const at=f.pick.includes(c.args[0]+','+c.args[1]);return at&&((c.fn==='c.arc'&&c.args[2]===17)||(c.fn==='circ'&&c.args[2]===9&&c.args[3]==='#8fe3ff'));}],
 ['held-shield ring',(c,P,f)=>(f.st.shield||f.st.invuln)&&c.fn==='c.arc'&&c.args[2]===31&&f.player&&near(c.args[0],[f.player[0]])&&near(c.args[1],[f.player[1]])],
 ['HUD shield icon',(c,P,f)=>{const h=hud(P);return f.st.shield&&c.args[0]===h.sx&&c.args[1]===h.my&&((c.fn==='c.arc'&&c.args[2]===11)||(c.fn==='circ'&&c.args[2]===5&&c.args[3]==='#8fe3ff'));}],
 ['ring strokes',(c)=>c.fn==='c.stroke'&&c.alpha===1&&['stroke=#bff2ff,lw=4','stroke=#bff2ffcc,lw=3','stroke=#bff2ff,lw=3'].includes(c.args.join(','))],
 ['chain pips',(c,P,f)=>{const h=hud(P);if(!(c.fn==='circ'&&c.args[2]===4&&['#ffe38a','#ffffff33'].includes(c.args[3])&&c.args[1]===h.my+24&&near(c.args[0],[0,1,2,3].map(i=>h.mx-21+i*14))&&c.alpha===1))return false;return ++f.pips<=4;}],
 // Laser pieces are drawn only for a live laser, on its lane and in its phase: a firing laser draws the lane beam and
 // its core at .88; a warning laser draws the blinking lane box (.22-.42), the "!" and the countdown bar.
 ['laser lane and beam',(c,P,f)=>{if(c.fn!=='box')return false;const [x,y,w,h,col]=c.args;
  const warn=c.alpha>=.22-1e-9&&c.alpha<=.42+1e-9,fire=Math.abs(c.alpha-.88)<1e-9;
  return f.useLaser(P,l=>{const L=P?(l.side?145:395):[410,126][l.side];
   return l.fire&&fire&&(col==='#ff4f74'&&(P?(w===92&&h===794&&y===91&&x===L-46):(w===960&&h===80&&x===0&&y===L-40))
     ||col==='#fff0f4'&&(P?(w===18&&h===794&&y===91&&x===L-9):(w===960&&h===16&&x===0&&y===L-8)))
    ||l.warn&&warn&&col==='#ff4f74'&&(P?(w===92&&h===794&&y===91&&x===L-46):(w===960&&h===80&&x===0&&y===L-40));},'box'+col);}],
 ['laser countdown bar',(c,P,f)=>c.fn==='box'&&c.args[4]==='#ffd0dc'&&c.args[3]===6&&c.args[2]<=80&&c.alpha===1&&
  f.useLaser(P,l=>{const L=P?(l.side?145:395):[410,126][l.side];return l.warn&&(P?(c.args[1]===140&&c.args[0]===L-40):(c.args[0]===860&&c.args[1]===L+30));},'bar')],
 ['laser "!"',(c,P,f)=>c.fn==='txt'&&c.args[2]==='!'&&c.alpha===1&&c.args[4]==='#ffe1e8'&&
  f.useLaser(P,l=>{const L=P?(l.side?145:395):[410,126][l.side];return l.warn&&(P?(c.args[1]===120&&c.args[0]===L&&c.args[3]===34):(c.args[0]===918&&c.args[1]===L&&c.args[3]===36));},'bang')],
 ['sector progress bar',(c,P)=>{const h=hud(P);return c.fn==='box'&&c.args[3]===6&&c.args[0]===h.hx-100&&c.args[1]===h.hy+16&&c.alpha===1&&((c.args[4]==='#ffffff26'&&c.args[2]===200)||(c.args[4]==='#ffe38a'&&c.args[2]<=200));}],
 ['sector banner panel',(c,P,f)=>f.st.banner&&c.fn==='box'&&c.args[4]==='#140c2ccc'&&c.args[6]==='#ffe38a88'&&(P?(c.args[0]===70&&c.args[1]===794&&c.args[2]===400&&c.args[3]===92):(c.args[0]===290&&c.args[1]===200&&c.args[2]===380&&c.args[3]===128))&&++f.banner<=1],
 ['text',(c,P,f)=>c.fn==='txt'&&typeof c.args[2]==='string'&&c.args[2].length>1&&TEXT.test(c.args[2])&&textSlot(c,P,f)&&++f.text<=12],
];
const templates={},summary={frames:0,groups:{},lanes:{},known:new Set(),fx:{}};
// Also draw with running=false (the start and result screens draw the board too), over a short sample.
// Runs: [reduced motion, running, seconds, draw every n-th tick]. Two English runs draw after every tick (so draw()
// cannot tell the sandbox from a 60 fps browser by counting), and one long run goes to 600 s, far past the last sector.
// The last run per language spends the Dash meter every time it is full (the other runs never dash, as a player who
// never holds), so smashing, laser phasing and the dash text and effects are drawn and counted too.
const RUNS=lang=>[[false,true,130,9],[true,true,130,9],[false,false,12,9],...(lang==='en'?[[false,true,40,1],[false,true,600,97]]:[]),[false,true,130,3,true]];
try{
if(!levelsOnly)for(const P of [false,true])for(const lang of ['en','zh'])for(const [reduce,running,secs,every,dashing] of RUNS(lang)){
 const pub=makeGame('public/upgrade.js',P,lang,reduce,running),vip=makeGame(vipUpgrade,P,lang,reduce,running);const tag=(P?'portrait':'landscape')+'/'+lang+(reduce?'/reduced-motion':'')+(running?'':'/not-running')+(every===1?'/every-tick':secs>130?'/long':'')+(dashing?'/dash':'');
 let t=0,flip=0,prevPick=new Set(),prevT=-1,prevDeaths=0;const popRun=new Map();const dt=1/60;
 while(t<secs){
  pub.game.tick(dt);vip.game.tick(dt);t+=dt;
  if(dashing)vip.win.__flipDash.dash();
  // Flip now and then so both lanes, the moving player and every sector get drawn; hits do not stop a sandbox run.
  if(++flip%47===0){pub.game.down();vip.game.down();}
  if(flip%every)continue;
  const vlog=vip.frame(),plog=pub.frame(),A=split(P,plog),B=split(P,vlog);A.all=plog;summary.frames++;
  // Backdrop: the public calls must appear, identical and in order, in the VIP. Nothing may be inserted INTO the
  // background layers: up to the public game's last background call (the last rail dash) the VIP draws exactly the
  // public calls, none added. Gameplay layers (lasers, pickups) come after.
  let j=0;const matched=new Set();for(const call of A.backdrop){const k=key(call);while(j<B.backdrop.length&&key(B.backdrop[j])!==k)j++;
   if(j>=B.backdrop.length){fail(tag+' t='+t.toFixed(2)+' backdrop call not drawn as public: '+k);break;}matched.add(j);j++;}
  for(let i=0;i<j&&i<B.backdrop.length;i++)if(!matched.has(i))fail(tag+' VIP inserts '+B.backdrop[i].fn+' into the background layers');
  // Objects: every public group defines its kind's template; every VIP group of that kind must equal it.
  for(const g of A.groups){const s=g.sig.join('|'),k=P+g.kind;
   if(!templates[k])templates[k]=s;else if(templates[k]!==s)fail(tag+' public '+g.kind+' drawn two ways (check the group length)');}
  for(const g of B.groups){const k=P+g.kind;summary.groups[tag+' '+g.kind]=(summary.groups[tag+' '+g.kind]||0)+1;
   if(templates[k]&&templates[k]!==g.sig.join('|'))fail(tag+' t='+t.toFixed(2)+' VIP '+g.kind+' differs from public: '+g.sig.join(' ')+'  vs public '+templates[k].replaceAll('|',' '));}
  // Fixed layout: player x (landscape) / y (portrait), and the lane coordinate of blocks and stars.
  for(const g of B.groups){const axis=g.kind==='player'?(P?1:0):(P?0:1);
   const allowed=new Set(A.groups.filter(h=>h.kind===g.kind).map(h=>h.anchor[axis]));
   if(g.kind!=='player'){if(![...(P?[145,395]:[126,410])].includes(g.anchor[axis]))fail(tag+' VIP '+g.kind+' off the public lane: '+g.anchor);
    else summary.lanes[tag+' '+g.kind+' '+g.anchor[axis]]=1;}
   if(g.kind==='player'&&allowed.size&&!allowed.has(g.anchor[axis]))fail(tag+' VIP player drawn at '+(P?'y=':'x=')+g.anchor[axis]+', public at '+[...allowed]);}
  // Order: public draws blocks, then stars, then the player. Added calls may sit between; originals may not swap.
  const order=B.groups.map(g=>({block:0,star:1,player:2})[g.kind]);
  if(order.some((v,i)=>i&&v<order[i-1]))fail(tag+' t='+t.toFixed(2)+' VIP object order differs from public');
  // Every other public call (the status line "TAP TO ..." / "STREAK xN" / "KEEP MOVING", the start hint) must be drawn
  // by the VIP too, identical and in order. STREAK counts dodges in each game's own run, so the VIP line must read
  // exactly what the public formula gives for the VIP's count.
  const inGroup=new Set(B.groups.flatMap(g=>Array.from({length:T[P][g.kind][3]},(_,i)=>g.at+i)));
  {const pubIn=new Set(A.groups.flatMap(g=>Array.from({length:T[P][g.kind][3]},(_,i)=>g.at+i))),plog=A.all;
   // The VIP status line shows the VIP multiplier as the streak, so "STREAK xN" always equals the HUD "xN".
   const vc=vip.win.__flipDash?.state?.mult,status=s=>/^(STREAK x\d+|KEEP MOVING)$/.test(s)?'STATUS':s;
   const norm=c=>c.fn==='txt'?key({...c,args:[c.args[0],c.args[1],status(c.args[2]),...c.args.slice(3)]}):key(c);
   let j=0;for(let i=A.backdrop.length;i<plog.length;i++){if(pubIn.has(i)||['c.save','c.restore','c.beginPath'].includes(plog[i].fn))continue;const k=norm(plog[i]);
    while(j<vlog.length&&(inGroup.has(j)||matched.has(j)||norm(vlog[j])!==k))j++;
    if(j>=vlog.length){fail(tag+' t='+t.toFixed(2)+' public call not drawn by the VIP: '+key(plog[i]));break;}
    const v=vlog[j];if(v.fn==='txt'&&status(v.args[2])==='STATUS'&&v.args[2]!==(vc>3?'STREAK x'+vc:'KEEP MOVING'))fail(tag+' VIP status line reads '+v.args[2]+' while the VIP multiplier is x'+vc+' (expected '+(vc>3?'STREAK x'+vc:'KEEP MOVING')+')');
    matched.add(j);j++;}}
  const pl=B.groups.find(g=>g.kind==='player'),st0=vip.win.__flipDash?.state||{},st={...st0,pops:st0.pops||[],laserView:st0.laserView||[]},used=new Set(),added=[];
  const fr={pick:[],pops:[],player:pl&&pl.anchor,pips:0,laser:0,banner:0,text:0,st,running,livePops:[...st.pops],
   // Each laser piece kind may be used once per live laser.
   useLaser:(P,ok,kind)=>{const i=st.laserView.findIndex((l,i)=>!used.has(kind+i)&&ok(l));if(i<0)return false;used.add(kind+i);return true;}};
  // Between the first original object and the player only shield pickups may be drawn (nothing over the originals).
  const first=B.groups.length?B.groups[0].at:-1,plAt=pl?pl.at:-1;
  vlog.forEach((c,i)=>{if(inGroup.has(i)||matched.has(i))return;
   if(c.state)fail(tag+' VIP draws under a changed canvas state ('+c.state+'): '+c.fn);
   const hit=KNOWN.find(([,f])=>f(c,P,fr));
   if(hit&&first>=0&&i>first&&i<plAt&&!['shield pickup','save/restore/path','ring strokes'].includes(hit[0]))fail(tag+' VIP draws '+hit[0]+' between the original objects and the player');
   if(!hit)fail(tag+' VIP draws something that is neither public art nor a known VIP gameplay/UI piece: '+JSON.stringify([c.fn,c.args.map(a=>typeof a==='number'?+a.toFixed(1):a)]).replace(/-?\d+\.\d+/g,'#'));
   else{summary.known.add(hit[0]);if(c.fn==='txt'||hit[0]==='sector progress bar')added.push(boxOf(c));}});
  // The 0.6 s invulnerability after a shield save is shown by the held-shield ring.
  if(st.invuln){summary.invulnFrames=(summary.invulnFrames||0)+1;if(!vlog.some(c=>c.fn==='c.arc'&&c.args[2]===31))fail(tag+' VIP shows no cue during shield invulnerability');}
  // Layout: nothing the VIP adds may sit on an original label: the public status line and start hint drawn this
  // frame, and the best-run ghost label (public/ghost.js: 13 px at 170,37 sideways, 270,105 upright).
  {const orig=[...plog.filter((c,i)=>i>=A.backdrop.length&&c.fn==='txt'&&String(c.args[2]).length>1).map(boxOf),boxOf({fn:'txt',args:P?[270,105,'最佳纪录残影',13]:[170,37,'最佳纪录残影',13]})];
   for(const a of added)for(const o of orig)if(a.x0<o.x1&&o.x0<a.x1&&a.y0<o.y1&&o.y0<a.y1){fail(tag+' VIP '+a.what+' overlaps the original label '+o.what);break;}}
  for(const at of fr.pick){const [x,y]=at.split(',').map(Number),n=vlog.filter(c=>c.args[0]===x&&c.args[1]===y&&((c.fn==='c.arc'&&c.args[2]===17)||(c.fn==='circ'&&c.args[2]===9))).length;
   if(n!==2)fail(tag+' VIP draws a shield-pickup glow without its ring and dot at '+at);}
  // Shield pickups scroll with the course (340+ px/s), so none stays put between two samples while running; a pop
  // lives under a second, so no pop text stays on screen for more than 1.5 s.
  // (A tick that ends the run returns before moving anything, so a death between the samples is skipped.)
  const deaths=vip.fx.filter(e=>e[0]==='finish').length;
  if(running&&every<20&&deaths===prevDeaths){for(const at of fr.pick)if(prevPick.has(at))fail(tag+' VIP draws a shield pickup that does not move, at '+at);}
  prevPick=new Set(fr.pick);prevDeaths=deaths;
  // Upright board: pops sit at the player, so two at once print over each other.
  if(P&&fr.pops.length>1)fail(tag+' VIP prints '+fr.pops.length+' pop texts over each other at the upright player');
  if(every<20)for(const k of fr.pops){const s=popRun.get(k);if(s&&s.last===prevT){s.last=t;if(t-s.start>1.5)fail(tag+' VIP keeps pop text '+k+' on screen for over 1.5 s');}else popRun.set(k,{start:t,last:t});}
  prevT=t;
 }
 // Effects: each burst / winEffect / flash / shake must be one the public game makes, or a #304 one, and occur exactly
 // as often as its cause (flips, star pickups + every 4th dodge, sector changes, shields used and picked up, deaths).
 for(const [name,g,extra] of [['public',pub,false],['VIP',vip,true]]){
  const st=g.win.mwMiniStats,run=g.win.mwFlipRun||{},deaths=g.fx.filter(e=>e[0]==='finish').length,cnt=new Map(),onPlayer=y=>y>=125.9&&y<=410.1;
  const KINDS=[['flip burst',e=>e[0]==='burst'&&e[1]===223&&onPlayer(e[2])&&e[3]==='#76eaff'&&e[4]===8,st.flips],
   ['star / streak winEffect',e=>e[0]==='winEffect'&&e[1]===225&&onPlayer(e[2]),st.gems+Math.floor(g.ctx.combo/4)],
   ['shake 4 (flip)',e=>e[0]==='shake'&&e[1]===4,st.flips],['shake 11 (death)',e=>e[0]==='shake'&&e[1]===11,deaths],['flash on death',e=>e[0]==='flash'&&e[1]===1&&true,null],
   ...(extra?[['sector burst (#304)',e=>e[0]==='burst'&&e[1]===480&&e[2]===268&&e[3]==='#ffe38a'&&e[4]===30,Math.floor(secs/20)],
    ['shield-use burst (#304)',e=>e[0]==='burst'&&e[1]===225&&onPlayer(e[2])&&e[3]==='#8fe3ff'&&e[4]===24,run.shields],
    ['shield-pickup burst (#304)',e=>e[0]==='burst'&&e[1]===225&&onPlayer(e[2])&&e[3]==='#8fe3ff'&&e[4]===16,run.pickups],
    ['shake 8 (shield used, #304)',e=>e[0]==='shake'&&e[1]===8,run.shields],['flash .5/.8 (sector, shield, #304)',e=>e[0]==='flash'&&(e[1]===.5||e[1]===.8),null],
    // Dash: one burst at the player and a .6 flash per dash; one burst at the smashed block (its lane) and a shake 6 per smash.
    ['dash burst',e=>e[0]==='burst'&&e[1]===225&&onPlayer(e[2])&&e[3]==='#9ff8ff'&&e[4]===20,run.dashes||0],['flash .6 (dash)',e=>e[0]==='flash'&&e[1]===.6,run.dashes||0],
    ['smash burst',e=>e[0]==='burst'&&e[1]===225&&(e[2]===126||e[2]===410)&&e[3]==='#fe7297'&&e[4]===18,run.smashes||0],['shake 6 (smash)',e=>e[0]==='shake'&&e[1]===6,run.smashes||0]]:[])];
  for(const e of g.fx){if(e[0]==='finish')continue;const k=KINDS.find(([,f])=>f(e));if(!k){fail(tag+' '+name+' makes an effect that is neither public nor #304: '+JSON.stringify(e));continue;}cnt.set(k[0],(cnt.get(k[0])||0)+1);}
  for(const [k,,want] of KINDS)if(want!==null&&(cnt.get(k)||0)!==want)fail(tag+' '+name+' '+k+': '+(cnt.get(k)||0)+' times, its cause happened '+want+' times');
  const flashes=g.fx.filter(e=>e[0]==='flash').length,wantFlash=deaths+(extra?Math.floor(secs/20)+run.shields+(run.dashes||0):0);
  if(flashes!==wantFlash)fail(tag+' '+name+' flashes '+flashes+' times, deaths'+(extra?' + sector changes + shields used + dashes':'')+' '+wantFlash);
  // Only the dash runs dash; they must reach the smash path, and no other run may dash on its own.
  if(extra&&(dashing?!(run.dashes>0&&run.smashes>0):run.dashes||run.smashes))fail(tag+' VIP dashed '+(run.dashes||0)+' times and smashed '+(run.smashes||0)+' blocks ('+(dashing?'the dash run must do both':'only the dash runs may dash')+')');
  if(extra&&dashing)summary.dash=(summary.dash||[]).concat(tag+' '+run.dashes+' dashes/'+run.smashes+' smashes');
  summary.fx[tag+' '+name]=[...cnt].map(([k,n])=>k+' '+n).join(', ');
 }
 for(const k of ['block','star','player'])if(!summary.groups[tag+' '+k])fail(tag+' VIP never drew a '+k+' in the sample');
 if(running)for(const k of ['block','star'])for(const l of (P?[145,395]:[126,410]))if(!summary.lanes[tag+' '+k+' '+l])fail(tag+' VIP never drew a '+k+' in the lane at '+l);
}

}catch(e){fail('the sandbox run threw (VIP code the sandbox cannot run is not checked): '+String(e&&e.message).slice(0,160));}
// The levels factory: its own sandbox pass (scripts/check-flip-dash-vip-levels-art.mjs); skipped with a note without it.
let levelsOut=null;
if(levelsSrc)try{levelsOut=levelsMod.runLevelsPass({fail,makeGame,staticDrawSites,T,rel,key,boxOf,near,file:vipUpgrade,levelsSrc,levelsFile:vipLevels,
 outsideSrc:withoutFactory(vipUpSrc),pubUpSrc,pubGameSrc});}
 catch(e){fail('the levels sandbox run threw (VIP code the sandbox cannot run is not checked): '+String(e&&e.message).slice(0,160)+(/read.only|not extensible|frozen/i.test(String(e&&e.message))?' (the engine changes FD_LEVELS, so a retry would see a changed level)':''));}
{const pubSeen=envSeen['public/upgrade.js']||new Set();for(const k of envSeen.levels||[])if(!pubSeen.has(k))fail('VIP Flip Dash levels factory reads '+k+' at run time, which the sandbox does not provide');}
if(levelsOut?.unknownStyles.size)fail('levels text styles to review (add to LEVELS_TEXT_STYLES if right): '+[...levelsOut.unknownStyles].sort().join(' '));
restoreHost();
if(!levelsOnly){const sites=staticDrawSites(vipUpgrade),missed=sites.filter(x=>!drawSites.has(x.key)&&!drawSites.has(x.alt));
 summary.drawSites=sites.length;
 if(!sites.length||missed.length===sites.length)fail('draw coverage could not map any drawing call site (checker bug)');
 else for(const x of missed)fail('VIP draw() has a drawing call that no sandbox frame ever ran: '+x.name+' at factory line '+x.line+' (a piece gated on an unreached state is not checked)');}
// Global and window reads: the VIP factory may read only what the public factory reads (the sandbox provides those).
{const pubSeen=envSeen['public/upgrade.js']||new Set();for(const k of envSeen[vipUpgrade]||[])if(!pubSeen.has(k))fail('VIP Flip Dash factory reads '+k+' at run time, which the sandbox does not provide');
 if(process.env.FD_ENV_DEBUG)console.log('env reads public',[...pubSeen],'vip',[...(envSeen[vipUpgrade]||[])]);}
if(problems.size&&levelsOut)console.error(levelsOut.lines.join('\n'));
if(problems.size){const all=[...problems.values()],kinds=new Map();
 // Summary by kind (numbers, run tags and quoted details removed), then the first 60 classes in full.
 for(const p of all){const k=p.first.replace(/^(landscape|portrait)\/\w+(\/[\w-]+)*\s*/,'').replace(/ t=[0-9.]+/,'').replace(/:\s.*$/,'').replace(/-?\d+(\.\d+)?/g,'N');kinds.set(k,(kinds.get(k)||0)+p.n);}
 console.error('FLIP DASH VIP ORIGINAL ART: FAIL ('+problems.size+' classes)\n By kind:\n'+[...kinds].sort((a,b)=>b[1]-a[1]).map(([k,n])=>'  '+n+'x '+k).join('\n')+
  '\n First '+Math.min(60,all.length)+' classes:\n - '+all.slice(0,60).map(p=>p.first+'  [x'+p.n+']').join('\n - ')+(all.length>60?'\n ... and '+(all.length-60)+' more classes':''));process.exit(1);}
const levelsNote=levelsSrc?levelsOut.lines.join('\n'):'Levels pass skipped: '+vipUpgrade+' has no G["flip-dash-levels"] factory yet (nothing to check; the classic checks above ran in full).';
if(levelsOnly){console.log('Flip Dash VIP original art (--levels-only: outside compare and classic runs skipped): PASS.\n'+levelsNote);process.exit(0);}
console.log('Flip Dash VIP original art: PASS. '+summary.frames+' frames compared (landscape+portrait, en+zh; normal and reduced motion 0-130 s, every tick 0-40 s, sparse to 600 s, not-running 0-12 s, dashing whenever the meter is full 0-130 s).');
console.log('  Draw coverage: all '+summary.drawSites+' drawing call sites written in the VIP draw() ran in at least one sandbox frame ('+drawSites.size+' distinct sites hit).');
console.log('  Byte-identical: helpers bg/glow/box/circ/txt/line, effects burst/fxTick/fxDraw/winEffect, ghost.js (zh label aside). Outside the factory only the '+Object.values(PINNED).join(' ').split(' ').length+' reviewed VIP-only statements, none drawing; drawing statements equal in order.');
console.log('  Canvas state fully tracked (every property write); no global or window read beyond what public reads.');
console.log('  Backdrop call-for-call equal at the same time, nothing inserted; objects equal to the public template under the same canvas state:');
console.log('  '+Object.entries(summary.groups).map(([k,v])=>k+'='+v).join(', '));
console.log('  VIP-only drawing found, all in the known #304 gameplay/UI set: '+[...summary.known].join(', '));
console.log('  Shield invulnerability shown by the held-shield ring in all '+(summary.invulnFrames||0)+' sampled frames inside it; status-line streak equals the VIP multiplier.');
console.log('  Dash runs: '+(summary.dash||[]).join(', ')+'; no other run dashed.');
console.log('  Public calls after the objects (status line, start hint) drawn by the VIP as well; effects tied to their causes, e.g. '+summary.fx['landscape/en VIP']+'.');
console.log(levelsNote);
