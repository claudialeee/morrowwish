# 《猫猫纽带》合击原画反向外观核查

以 `66412a2d7a708c482645c2cba85348ba8e4b7544` 为基线，逐张比较横版图集 63 格及对应 63 张独立竖版原画。按可辨识的毛色、花纹、毛长、眼色和轮廓归出 **15 类**。两种朝向在每个对应阶段的外观类别一致。光照会改变眼色和毛色观感，蓝眼与暖色眼、显著脸纹、玫瑰斑及长短毛分别判读。品种措辞属于视觉参照，角色身份及血统无法从画面确定。

## 21 种组合 × 3 阶段 × 2 朝向

每个阶段单元格同时给出横屏、竖屏的无序外观对。分数是推荐映射下可复现该外观对的角色配对数／该元素组合的全部不同角色配对数。点击分数可看对应竖图。横图列为 0 起算的图集格坐标，两端行号内依次对应三个阶段，单格 512×288。[横屏原画图集](../../public/cat-bond/assets/duo-storyboard-21x3-v3.webp)

| 元素组合 | 横图列与行范围 | 阶段 1 横／竖 | 阶段 2 横／竖 | 阶段 3 横／竖 | 跨阶段 |
|---|---|---|---|---|---|
| dark+dark | `(0, 0–2)` | K + T · [1/15](../../public/cat-bond/assets/mobile-portrait/duo/dark-dark-tier-1.webp) | K + T · [1/15](../../public/cat-bond/assets/mobile-portrait/duo/dark-dark-tier-2.webp) | K + T · [1/15](../../public/cat-bond/assets/mobile-portrait/duo/dark-dark-tier-3.webp) | 稳定 |
| dark+elec | `(1, 0–2)` | B + A · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-elec-tier-1.webp) | B + A · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-elec-tier-2.webp) | B + A · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-elec-tier-3.webp) | 稳定 |
| dark+fire | `(2, 0–2)` | C + M · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-fire-tier-1.webp) | C + M · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-fire-tier-2.webp) | C + M · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-fire-tier-3.webp) | 稳定 |
| dark+grass | `(3, 0–2)` | W + O · [4/36](../../public/cat-bond/assets/mobile-portrait/duo/dark-grass-tier-1.webp) | W + L · [1/36](../../public/cat-bond/assets/mobile-portrait/duo/dark-grass-tier-2.webp) | W + O · [4/36](../../public/cat-bond/assets/mobile-portrait/duo/dark-grass-tier-3.webp) | 换外观 |
| dark+light | `(4, 0–2)` | R + O · [1/36](../../public/cat-bond/assets/mobile-portrait/duo/dark-light-tier-1.webp) | R + O · [1/36](../../public/cat-bond/assets/mobile-portrait/duo/dark-light-tier-2.webp) | R + O · [1/36](../../public/cat-bond/assets/mobile-portrait/duo/dark-light-tier-3.webp) | 稳定 |
| dark+water | `(5, 0–2)` | W + O · [2/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-water-tier-1.webp) | W + L · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-water-tier-2.webp) | W + O · [2/30](../../public/cat-bond/assets/mobile-portrait/duo/dark-water-tier-3.webp) | 换外观 |
| elec+elec | `(6, 0–2)` | W + O · [1/10](../../public/cat-bond/assets/mobile-portrait/duo/elec-elec-tier-1.webp) | R + O · [1/10](../../public/cat-bond/assets/mobile-portrait/duo/elec-elec-tier-2.webp) | W + G · [1/10](../../public/cat-bond/assets/mobile-portrait/duo/elec-elec-tier-3.webp) | 换外观 |
| elec+fire | `(0, 3–5)` | R + O · [1/25](../../public/cat-bond/assets/mobile-portrait/duo/elec-fire-tier-1.webp) | W + X · [1/25](../../public/cat-bond/assets/mobile-portrait/duo/elec-fire-tier-2.webp) | W + O · [2/25](../../public/cat-bond/assets/mobile-portrait/duo/elec-fire-tier-3.webp) | 换外观 |
| elec+grass | `(1, 3–5)` | W + O · [4/30](../../public/cat-bond/assets/mobile-portrait/duo/elec-grass-tier-1.webp) | R + O · [3/30](../../public/cat-bond/assets/mobile-portrait/duo/elec-grass-tier-2.webp) | W + G · [2/30](../../public/cat-bond/assets/mobile-portrait/duo/elec-grass-tier-3.webp) | 换外观 |
| elec+light | `(2, 3–5)` | W + G · [2/30](../../public/cat-bond/assets/mobile-portrait/duo/elec-light-tier-1.webp) | F + S · [0/30](../../public/cat-bond/assets/mobile-portrait/duo/elec-light-tier-2.webp) | W + O · [2/30](../../public/cat-bond/assets/mobile-portrait/duo/elec-light-tier-3.webp) | 换外观，有阶段缺配对 |
| elec+water | `(3, 3–5)` | W + O · [2/25](../../public/cat-bond/assets/mobile-portrait/duo/elec-water-tier-1.webp) | R + O · [1/25](../../public/cat-bond/assets/mobile-portrait/duo/elec-water-tier-2.webp) | W + N · [1/25](../../public/cat-bond/assets/mobile-portrait/duo/elec-water-tier-3.webp) | 换外观 |
| fire+fire | `(4, 3–5)` | W + G · [1/10](../../public/cat-bond/assets/mobile-portrait/duo/fire-fire-tier-1.webp) | F + S · [0/10](../../public/cat-bond/assets/mobile-portrait/duo/fire-fire-tier-2.webp) | W + O · [1/10](../../public/cat-bond/assets/mobile-portrait/duo/fire-fire-tier-3.webp) | 换外观，有阶段缺配对 |
| fire+grass | `(5, 3–5)` | W + O · [4/30](../../public/cat-bond/assets/mobile-portrait/duo/fire-grass-tier-1.webp) | W + O · [4/30](../../public/cat-bond/assets/mobile-portrait/duo/fire-grass-tier-2.webp) | W + L · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/fire-grass-tier-3.webp) | 换外观 |
| fire+light | `(6, 3–5)` | W + N · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/fire-light-tier-1.webp) | R + O · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/fire-light-tier-2.webp) | R + O · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/fire-light-tier-3.webp) | 换外观 |
| fire+water | `(0, 6–8)` | W + O · [2/25](../../public/cat-bond/assets/mobile-portrait/duo/fire-water-tier-1.webp) | W + O · [2/25](../../public/cat-bond/assets/mobile-portrait/duo/fire-water-tier-2.webp) | W + L · [1/25](../../public/cat-bond/assets/mobile-portrait/duo/fire-water-tier-3.webp) | 换外观 |
| grass+grass | `(1, 6–8)` | W + L · [2/15](../../public/cat-bond/assets/mobile-portrait/duo/grass-grass-tier-1.webp) | W + O · [4/15](../../public/cat-bond/assets/mobile-portrait/duo/grass-grass-tier-2.webp) | R + O · [2/15](../../public/cat-bond/assets/mobile-portrait/duo/grass-grass-tier-3.webp) | 换外观 |
| grass+light | `(2, 6–8)` | R + O · [3/36](../../public/cat-bond/assets/mobile-portrait/duo/grass-light-tier-1.webp) | R + O · [3/36](../../public/cat-bond/assets/mobile-portrait/duo/grass-light-tier-2.webp) | W + X · [2/36](../../public/cat-bond/assets/mobile-portrait/duo/grass-light-tier-3.webp) | 换外观 |
| grass+water | `(3, 6–8)` | W + L · [3/30](../../public/cat-bond/assets/mobile-portrait/duo/grass-water-tier-1.webp) | W + O · [4/30](../../public/cat-bond/assets/mobile-portrait/duo/grass-water-tier-2.webp) | R + O · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/grass-water-tier-3.webp) | 换外观 |
| light+light | `(4, 6–8)` | R + O · [1/15](../../public/cat-bond/assets/mobile-portrait/duo/light-light-tier-1.webp) | W + G · [1/15](../../public/cat-bond/assets/mobile-portrait/duo/light-light-tier-2.webp) | F + S · [0/15](../../public/cat-bond/assets/mobile-portrait/duo/light-light-tier-3.webp) | 换外观，有阶段缺配对 |
| light+water | `(5, 6–8)` | W + X · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/light-water-tier-1.webp) | W + O · [2/30](../../public/cat-bond/assets/mobile-portrait/duo/light-water-tier-2.webp) | R + O · [1/30](../../public/cat-bond/assets/mobile-portrait/duo/light-water-tier-3.webp) | 换外观 |
| water+water | `(6, 6–8)` | R + O · [0/10](../../public/cat-bond/assets/mobile-portrait/duo/water-water-tier-1.webp) | W + G · [1/10](../../public/cat-bond/assets/mobile-portrait/duo/water-water-tier-2.webp) | F + S · [0/10](../../public/cat-bond/assets/mobile-portrait/duo/water-water-tier-3.webp) | 换外观，有阶段缺配对 |

画面中的前后、左右位置和光效会随构图改变。无序匹配只判断两种外观是否同时出现。需要保证哪只上阵猫对应画中的哪只时，应以实际角色 ID 及已核实的画中身份选图。

## 识别的外观

| 代码 | 主要特征 | 建议素材 | 建议分配元素 | 实际出现的合击 |
|---|---|---|---|---|
| A | 铜红细密渐层短毛，大耳、浅金绿眼，阿比西尼亚型 | [新绘](../../public/cat-bond/assets/duo-matched-kittens/reverse-mapped-20261128/ruddy-ticked.png) | elec | dark+elec |
| B | 银底黑玫瑰斑短毛，黄绿眼，孟加拉型 | [新绘](../../public/cat-bond/assets/duo-matched-kittens/reverse-mapped-20261128/silver-rosetted.png) | dark | dark+elec |
| C | 白底橘黑三花短毛，琥珀眼 | [复用](../../public/cat-bond/assets/duo-matched-kittens/calico.webp) | dark | dark+fire |
| F | 奶桃色额顶和耳、白脸颊及胸口，蓝眼蓬松毛 | 暂不分配 | — | elec+light、fire+fire、light+light、water+water |
| G | 深棕黑窄条纹配白脸、白胸和白脚，榛绿眼、蓬松中毛 | [新绘](../../public/cat-bond/assets/duo-matched-kittens/reverse-mapped-20261128/dark-tabby-white.png) | elec、fire、light、water | elec+elec、elec+grass、elec+light、fire+fire、light+light、water+water |
| K | 纯黑短毛，金黄眼 | [复用](../../public/cat-bond/assets/duo-matched-kittens/black.webp) | dark | dark+dark |
| L | 银灰条纹长毛，明显蓬松环纹尾和白银颈毛，黄绿眼 | [新绘](../../public/cat-bond/assets/duo-matched-kittens/reverse-mapped-20261128/silver-tabby-longhair.png) | grass、water | dark+grass、dark+water、fire+grass、fire+water、grass+grass、grass+water |
| M | 棕虎斑长毛，耳尖簇毛和厚颈毛，森林猫型，黄绿至榛色眼 | [复用](../../public/cat-bond/assets/duo-matched-kittens/brown.webp) | fire | dark+fire |
| N | 蓝炭色近纯色长毛，金黄眼，无明显白胸白脚 | [新绘](../../public/cat-bond/assets/duo-matched-kittens/reverse-mapped-20261128/charcoal-longhair.png) | light、water | elec+water、fire+light |
| O | 橘虎斑加白口鼻、胸口与脚，眼睛呈琥珀至黄绿 | [复用](../../public/cat-bond/assets/duo-matched-kittens/orange-white.webp) | dark、elec、fire、grass、light、water | dark+grass、dark+light、dark+water、elec+elec、elec+fire、elec+grass、elec+light、elec+water、fire+fire、fire+grass、fire+light、fire+water、grass+grass、grass+light、grass+water、light+light、light+water、water+water |
| R | 灰褐双色重点长毛，倒 V 白脸、蓝眼，布偶型 | [复用](../../public/cat-bond/assets/duo-matched-kittens/ragdoll.webp) | elec、grass、light | dark+light、elec+elec、elec+fire、elec+grass、elec+water、fire+light、grass+grass、grass+light、grass+water、light+light、light+water、water+water |
| S | 银灰短毛虎斑，黄绿眼，环纹短毛尾 | 暂不分配 | — | elec+light、fire+fire、light+light、water+water |
| T | 深炭黑与铜橘玳瑁虎斑，橘区带条纹，黄绿眼 | [新绘](../../public/cat-bond/assets/duo-matched-kittens/reverse-mapped-20261128/dark-torbie.png) | dark | dark+dark |
| W | 蓝眼白长毛，白面、白耳及白色蓬松尾 | [新绘](../../public/cat-bond/assets/duo-matched-kittens/reverse-mapped-20261128/white-blue-eye-longhair.png) | dark、elec、fire、grass、light、water | dark+grass、dark+water、elec+elec、elec+fire、elec+grass、elec+light、elec+water、fire+fire、fire+grass、fire+light、fire+water、grass+grass、grass+light、grass+water、light+light、light+water、water+water |
| X | 炭灰与白口鼻、白胸和白趾长毛，金黄眼 | [新绘](../../public/cat-bond/assets/duo-matched-kittens/reverse-mapped-20261128/charcoal-white-longhair.png) | fire、light | elec+fire、grass+light、light+water |

已有 `brown` 的脸部与眼睛偏暖、`orange-white` 眼色偏暖，按现有插画与不同光照的原画做类别复用。`black`、`calico`、`ragdoll` 也可直接复用。`white-longhair` 的暖色眼与 W 明显不同。`blue` 和 `siamese` 适用于原角色外观，但此次原画中缺少对应外观。`silver` 可为 S 提供接近的色系和眼色，身上的条纹较弱，且目前固定角色槽位优先给更常见的外观组合。F 的奶桃色额顶在原画横竖版都可见，归为单独一类。

## 角色映射与冲突处理

[33 角色映射 JSON](cat-bond-duo-appearance-map-20261128.json) · [新旧小猫对照](cat-bond-duo-appearance-comparison-20261128.jpg)

- 固定保留四组可跨三个阶段匹配的原画外观对，随后最大化各阶段至少有一对角色可匹配的覆盖。用六系现有不同角色数作为每系容量，一个角色只有一种外观。最佳覆盖 **58/63 阶段（横竖合计 116/126 张）**，在该覆盖下的最少用量为 **13 套独立外观**。每个元素组合至少有一个阶段可匹配。若只要求 21 种组合各有一个阶段可匹配，同时保留四个稳定组合，最少可用 9 套，阶段覆盖会降到 42/63。这里采用阶段覆盖优先。
- 以 528 个无序不同角色配对计，三阶段共有 1,584 个角色对／阶段，其中这份分配有 **100** 个外观类别吻合。这个数字适用于此映射，动作、视角与光照下的像素一致性需要另行判断。四个稳定角色对是 `moqiu + xingchen`、`baomao + xianluo`、`lixiao + abi`、`youling + yuelian`。
- 17 个元素组合跨阶段会换外观。暗＋暗的原画三个阶段都稳定使用黑短毛与玳瑁虎斑，本映射只在 15 个暗系角色对中的 1 对吻合。典型例子是暗＋草，第 1／3 阶段白长毛与橘白，第 2 阶段则是白长毛与银灰长毛。当前映射有五个阶段缺配对。电＋光、火＋火的第 2 阶段与光＋光、水＋水的第 3 阶段需要 F＋S。水＋水第 1 阶段缺少 R 作为同系配对，调拨槽位会牺牲其他阶段的覆盖。资产可以提高可匹配比例，固定小猫在连贯三个阶段里不会因此换外观。
- 后续接入建议先按参战角色外观对查找相同外观的现有原画，再沿用该场的元素特效与默契阶段反馈。在没有兼容原画时应保留清晰的两只实际上阵猫演出，并将现有原画保留在独立展示入口。若阶段必须有独立且精确对应的插画，则需补绘相应的双猫原画。
