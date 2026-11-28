// data.js — static game data: species catalogue + rarity config.

const RARITY = {
  // Base encounter / draw percentages before luck boosts. High-tier cats are trophies,
  // while the 40-pull SR pity in Raising stays intact.
  N:   { key: 'N',   name: '普通', weight: 68, color: '#c9c9c9', statMul: 1.0,  bondReq: 100, guardSpeed: 1.0 },
  R:   { key: 'R',   name: '稀有', weight: 24, color: '#7ab8ff', statMul: 1.25, bondReq: 130, guardSpeed: 1.25 },
  SR:  { key: 'SR',  name: '史诗', weight: 7,  color: '#c08bff', statMul: 1.6,  bondReq: 165, guardSpeed: 1.55 },
  SSR: { key: 'SSR', name: '传说', weight: 1,  color: '#ffd36b', statMul: 2.1,  bondReq: 210, guardSpeed: 1.9 },
};

// species fields:
//  id, name, palette (CAT_PALETTES key), pattern, eyeColor, rarity, fluffy, ears, point(optional)
//  desc, base stats {pow, agi, vit, cha}
const SPECIES = [
  // ---------- N (普通) ----------
  { id: 'tangyuan', name: '汤圆',   palette: 'orange',      pattern: 'tabby',   eyeColor: '#6fcf97', rarity: 'N', desc: "深棕黑窄条纹配白脸、白胸和白脚，榛绿眼、蓬松中毛。",       base: { pow: 6, agi: 4, vit: 8, cha: 5 } },
  { id: 'doudou',   name: '豆豆',   palette: 'brownTabby',  pattern: 'tabby',   eyeColor: '#f2c94c', rarity: 'N', desc: "银灰条纹长毛，明显蓬松环纹尾和白银颈毛，黄绿眼。",             base: { pow: 7, agi: 7, vit: 6, cha: 4 } },
  { id: 'xiaohui',  name: '小雾',   palette: 'silver',      pattern: 'tabby',   eyeColor: '#8fd3ff', rarity: 'N', desc: "银灰条纹长毛，明显蓬松环纹尾和白银颈毛，黄绿眼。",           base: { pow: 5, agi: 6, vit: 6, cha: 6 } },
  { id: 'moqiu',    name: '墨球',   palette: 'black',       pattern: 'solid',   eyeColor: '#9be7c4', rarity: 'N', desc: "纯黑短毛，金黄眼。",           base: { pow: 7, agi: 6, vit: 5, cha: 4 } },
  { id: 'nainai',   name: '雪团',   palette: 'white',       pattern: 'solid',   eyeColor: '#6ab7ff', rarity: 'N', desc: "蓝眼白长毛，白面、白耳及白色蓬松尾。",           base: { pow: 4, agi: 5, vit: 6, cha: 8 } },
  { id: 'nietu',    name: '奶酥',   palette: 'cream',       pattern: 'solid',   eyeColor: '#f2994a', rarity: 'N', desc: "蓝眼白长毛，白面、白耳及白色蓬松尾。",           base: { pow: 5, agi: 5, vit: 7, cha: 6 } },
  { id: 'niuniu',   name: '奥利奥',   palette: 'tux',         pattern: 'tuxedo',  eyeColor: '#7ee787', rarity: 'N', desc: "深棕黑窄条纹配白脸、白胸和白脚，榛绿眼、蓬松中毛。",         base: { pow: 6, agi: 6, vit: 6, cha: 6 } },

  // ---------- R (稀有) ----------
  { id: 'sanhua',   name: '花花',   palette: 'calico',      pattern: 'calico',  eyeColor: '#f2c94c', rarity: 'R', desc: "深棕黑窄条纹配白脸、白胸和白脚，榛绿眼、蓬松中毛。",           base: { pow: 7, agi: 7, vit: 7, cha: 9 } },
  { id: 'lixiao',   name: '绅绅',   palette: 'tux',         pattern: 'tuxedo',  eyeColor: '#7ee787', rarity: 'R', desc: "白底橘黑三花短毛，琥珀眼。",         base: { pow: 8, agi: 8, vit: 6, cha: 8 } },
  { id: 'lanbao',   name: '蓝莓',   palette: 'blue',        pattern: 'solid',   eyeColor: '#f6b93b', rarity: 'R', desc: "深棕黑窄条纹配白脸、白胸和白脚，榛绿眼、蓬松中毛。",         base: { pow: 7, agi: 7, vit: 9, cha: 7 } },
  { id: 'dundun',   name: '团团',   palette: 'silver',      pattern: 'silver',  eyeColor: '#7ee7c4', rarity: 'R', desc: "蓝炭色近纯色长毛，金黄眼，无明显白胸白脚。",       base: { pow: 6, agi: 7, vit: 8, cha: 8 } },
  { id: 'yunduo',   name: '云朵',   palette: 'ragdoll',     pattern: 'pointed', eyeColor: '#56ccf2', rarity: 'R', fluffy: true, point: '#6b5244', desc: "蓝炭色近纯色长毛，金黄眼，无明显白胸白脚。", base: { pow: 6, agi: 6, vit: 8, cha: 9 } },
  { id: 'zherdd',   name: '布丁',   palette: 'cream',       pattern: 'solid',   eyeColor: '#f2994a', rarity: 'R', ears: 'fold', desc: "橘虎斑加白口鼻、胸口与脚，眼睛呈琥珀至黄绿。",          base: { pow: 6, agi: 6, vit: 7, cha: 9 } },
  { id: 'qisi',     name: '芝士',   palette: 'cheese',      pattern: 'bicolor', eyeColor: '#f2994a', rarity: 'N', desc: "橘虎斑加白口鼻、胸口与脚，眼睛呈琥珀至黄绿。",       base: { pow: 6, agi: 5, vit: 8, cha: 6 } },
  { id: 'duanduan', name: '跳跳',   palette: 'apricot',     pattern: 'tabby',   eyeColor: '#f6b93b', rarity: 'R', short: true, desc: "橘虎斑加白口鼻、胸口与脚，眼睛呈琥珀至黄绿。",    base: { pow: 6, agi: 9, vit: 7, cha: 10 } },
  { id: 'jinjc',    name: '金豆',   palette: 'goldShaded',  pattern: 'silver',  eyeColor: '#7ee7c4', rarity: 'R', desc: "灰褐双色重点长毛，倒 V 白脸、蓝眼，布偶型。",           base: { pow: 7, agi: 6, vit: 9, cha: 10 } },

  // ---------- SR (史诗) ----------
  // Exotic Shorthair (加菲猫): round, flat-faced plush kitten.
  { id: 'jiafei', name: '圆宝', palette: 'orange', pattern: 'tabby',
    eyeColor: '#aa713f', rarity: 'SR', chubby: true, flatFace: true, short: true,
    desc: "炭灰与白口鼻、白胸和白趾长毛，金黄眼。",
    base: { pow: 6, agi: 3, vit: 11, cha: 8 } },
  { id: 'xianluo',  name: '露露',   palette: 'siamese',     pattern: 'pointed', eyeColor: '#56ccf2', rarity: 'SR', point: '#443529', desc: "铜红细密渐层短毛，大耳、浅金绿眼，阿比西尼亚型。", base: { pow: 9, agi: 11, vit: 8, cha: 11 } },
  { id: 'yinghua',  name: '樱桃',   palette: 'white',       pattern: 'bicolor', eyeColor: '#eb5e9b', rarity: 'SR', fluffy: true, desc: "橘虎斑加白口鼻、胸口与脚，眼睛呈琥珀至黄绿。",         base: { pow: 9, agi: 11, vit: 8, cha: 12 } },
  { id: 'senlin',   name: '松松',   palette: 'maine',       pattern: 'tabby',   eyeColor: '#7ee787', rarity: 'SR', fluffy: true, ears: 'tufted', desc: "灰褐双色重点长毛，倒 V 白脸、蓝眼，布偶型。", base: { pow: 13, agi: 9, vit: 12, cha: 8 } },
  { id: 'youling',  name: '幽幽',   palette: 'mystic',      pattern: 'solid',   eyeColor: '#c9b6ff', rarity: 'SR', fluffy: true, desc: "橘虎斑加白口鼻、胸口与脚，眼睛呈琥珀至黄绿。",         base: { pow: 12, agi: 12, vit: 9, cha: 9 } },
  { id: 'nuowei',   name: '枫枫',   palette: 'norwegian',   pattern: 'tabby',   eyeColor: '#7ee787', rarity: 'SR', fluffy: true, ears: 'tufted', desc: "橘虎斑加白口鼻、胸口与脚，眼睛呈琥珀至黄绿。", base: { pow: 12, agi: 10, vit: 13, cha: 9 } },
  { id: 'baomao',   name: '斑斑',   palette: 'bengal',      pattern: 'spotted', eyeColor: '#ffd36b', rarity: 'SR', desc: "银底黑玫瑰斑短毛，黄绿眼，孟加拉型。",       base: { pow: 13, agi: 14, vit: 9, cha: 9 } },

  // ---------- SSR (传说) ----------
  { id: 'jinwu',    name: '焰焰',   palette: 'flame',       pattern: 'tabby',   eyeColor: '#ffd36b', rarity: 'SSR', fluffy: true, ears: 'tufted', desc: "蓝眼白长毛，白面、白耳及白色蓬松尾。", base: { pow: 16, agi: 14, vit: 14, cha: 15 } },
  { id: 'yuelian',  name: '月月',   palette: 'cloud',       pattern: 'bicolor', eyeColor: '#9ec8ff', rarity: 'SSR', fluffy: true, desc: "灰褐双色重点长毛，倒 V 白脸、蓝眼，布偶型。",       base: { pow: 14, agi: 17, vit: 13, cha: 16 } },
  { id: 'xingchen', name: '星星',   palette: 'mystic',      pattern: 'spotted', eyeColor: '#ffe08a', rarity: 'SSR', fluffy: true, ears: 'tufted', desc: "深炭黑与铜橘玳瑁虎斑，橘区带条纹，黄绿眼。", base: { pow: 17, agi: 16, vit: 15, cha: 14 } },
  // Seven genuinely collectible new breeds — included in the normal catch pool.
  { id:'abi', name:'杏仁',palette:'apricot',pattern:'tabby',eyeColor:'#86bd73',rarity:'N',short:true,
    desc:"棕虎斑长毛，耳尖簇毛和厚颈毛，森林猫型，黄绿至榛色眼。",base:{pow:7,agi:9,vit:6,cha:8} },
  { id:'meidu', name:'圈圈',palette:'silver',pattern:'silver',eyeColor:'#85bc77',rarity:'N',
    desc:"蓝眼白长毛，白面、白耳及白色蓬松尾。",base:{pow:7,agi:7,vit:9,cha:8} },
  { id:'xuewa', name:'雪袜',palette:'siamese',pattern:'bicolor',eyeColor:'#73c8fa',rarity:'R',point:'#65535a',
    desc:"蓝眼白长毛，白面、白耳及白色蓬松尾。",base:{pow:8,agi:8,vit:8,cha:10} },
  { id:'mengmai', name:'夜夜',palette:'black',pattern:'solid',eyeColor:'#e3a64d',rarity:'R',
    desc:"蓝眼白长毛，白面、白耳及白色蓬松尾。",base:{pow:9,agi:10,vit:8,cha:8} },
  { id:'fanmao', name:'奶糖',palette:'cheese',pattern:'bicolor',eyeColor:'#a4ccf9',rarity:'R',fluffy:true,
    desc:"橘虎斑加白口鼻、胸口与脚，眼睛呈琥珀至黄绿。",base:{pow:8,agi:9,vit:9,cha:10} },
  { id:'bosi', name:'绒绒',palette:'cream',pattern:'solid',eyeColor:'#87c5c1',rarity:'SR',fluffy:true,
    desc:"炭灰与白口鼻、白胸和白趾长毛，金黄眼。",base:{pow:7,agi:6,vit:11,cha:14} },
  { id:'wumao', name:'桃桃',palette:'apricot',pattern:'solid',eyeColor:'#89bead',rarity:'SR',ears:'large',
    desc:"蓝眼白长毛，白面、白耳及白色蓬松尾。",base:{pow:10,agi:14,vit:7,cha:12} },
];

// Localized breed names use memorable, pronounceable CAT NAMES in English,
 // not literal pinyin or generic species labels. Chinese save IDs remain stable.
const EN_NAMES={
  "tangyuan": "Mochi",
  "doudou": "Bean",
  "xiaohui": "Misty",
  "moqiu": "Inky",
  "nainai": "Snowball",
  "nietu": "Biscuit",
  "niuniu": "Oreo",
  "sanhua": "Patches",
  "lixiao": "Tuxie",
  "lanbao": "Blueberry",
  "jiafei": "Pudding",
  "dundun": "Pebble",
  "yunduo": "Cloudy",
  "zherdd": "Muffin",
  "qisi": "Cheddar",
  "duanduan": "Shortcake",
  "jinjc": "Goldie",
  "xianluo": "Suki",
  "yinghua": "Blossom",
  "senlin": "Cedar",
  "youling": "Wisp",
  "nuowei": "Maple",
  "baomao": "Spotty",
  "jinwu": "Ember",
  "yuelian": "Luna",
  "xingchen": "Stardust",
  "abi": "Almond", "meidu": "Swirly", "xuewa": "Boots",
  "mengmai": "Midnight", "fanmao": "Vanilla",
  "bosi": "Pompom", "wumao": "Peach"
};
SPECIES.forEach(sp=>{sp.nameEn=EN_NAMES[sp.id]||sp.name;});
function speciesName(sp){
 if(typeof sp==='string')sp=speciesById(sp);
 if(!sp)return (window.MorrowwishI18n?.get?.()==='zh'?'猫猫':'Kitten');
 return window.MorrowwishI18n?.get?.()==='zh'?sp.name:(sp.nameEn||sp.name);
}
function speciesById(id) { return SPECIES.find(s => s.id === id); }

function rollSpecies(luck = 0) {
  const rarities = Object.values(RARITY);
  let total = 0;
  const adj = rarities.map(r => {
    const bias = r.key === 'N' ? (1 - luck * 0.6) : (1 + luck * (r.key === 'SSR' ? 3 : r.key === 'SR' ? 2 : 1));
    const w = r.weight * bias; total += w; return { r, w };
  });
  let roll = Math.random() * total;
  let chosen = adj[0].r;
  for (const a of adj) { if ((roll -= a.w) <= 0) { chosen = a.r; break; } }
  const pool = SPECIES.filter(s => s.rarity === chosen.key);
  return pool[Math.floor(Math.random() * pool.length)];
}

window.GameData = { RARITY, SPECIES, speciesById, speciesName, rollSpecies };
