// Story causality v3 — bilingual story runtime, stable scene IDs.
export const campaign = {
  "canon": "The Last Resonance",
  "version": 1,
  "regionalBossRevision": 1,
  "sourceSha": "e76fb300981187f2db7a799588425dbe4ad7323f",
  "regions": [
    "harbor",
    "forest",
    "forge",
    "sky",
    "library",
    "starfall"
  ],
  "links": [
    [
      "harbor",
      "forest",
      "beacon-supply-vessel",
      "herbs-waterway-map"
    ],
    [
      "forest",
      "forge",
      "cooling-plans-herbs",
      "pumps-tools"
    ],
    [
      "forge",
      "sky",
      "wind-vanes-flight-parts",
      "wind-data-airship-route"
    ],
    [
      "sky",
      "library",
      "courier-route",
      "archived-flight-maps"
    ],
    [
      "library",
      "starfall",
      "star-chart-coordinates",
      "astronomical-observations"
    ],
    [
      "starfall",
      "harbor",
      "navigation-bell-compass",
      "beacon-response"
    ]
  ],
  "support": [
    "lighthouse-signal",
    "paired-root-channel",
    "sound-gate-repair",
    "aerial-melody",
    "authentic-melody-order",
    "star-map-alignment"
  ],
  "cast": {
    "player": {
      "id": "player",
      "name": {
        "zh": "你",
        "en": "You"
      },
      "region": "garden",
      "artDirection": {
        "zh": "青年成年猫，柔和而坚毅；旅行斗篷、旧铃绳；保持玩家选定的猫咪外观",
        "en": "Young adult; gentle determination; travel cloak and worn bell cord; preserve chosen player-cat appearance"
      },
      "expressionNotes": "谨慎观察、惊讶、坚定、温暖",
      "artStatus": "unproduced"
    },
    "muling": {
      "id": "muling",
      "name": {
        "zh": "暮铃",
        "en": "Luna"
      },
      "region": "garden",
      "artDirection": {
        "zh": "细长而优雅的成年母猫，烟银长毛与琥珀眼，靛青旅行披肩；旧铜铃坠始终一致；最终战使用独立环形铃器与仪式服，而非放大原角色",
        "en": "Slender adult silver-smoke longhair, amber eyes, indigo travel mantle; consistent aged bronze bell pendant. Finale: distinct ritual attire and ring instrument, never an enlarged sprite."
      },
      "expressionNotes": "温暖、俏皮、好奇、专注、坦诚、悔意、释然",
      "artStatus": "unproduced",
      "narrativeRole": "core"
    },
    "jiedeng": {
      "id": "jiedeng",
      "name": {
        "zh": "檐灯",
        "en": "Alder"
      },
      "region": "harbor",
      "artDirection": {
        "zh": "老年宽肩深灰猫，厚毛、风雨磨损的海岸守灯衣，旧灯钥匙；站姿沉稳",
        "en": "Older broad-shouldered slate cat, dense fur, weathered keeper coat and lighthouse key; grounded posture"
      },
      "expressionNotes": "沉默、忧虑、坚决、释然",
      "artStatus": "unproduced",
      "narrativeRole": "regional"
    },
    "qilan": {
      "id": "qilan",
      "name": {
        "zh": "栖蓝",
        "en": "Skye"
      },
      "region": "harbor",
      "artDirection": {
        "zh": "年轻修长蓝灰短毛猫，海青领航围巾、潮汐图；动作敏捷",
        "en": "Young slender blue-gray shorthair, teal navigator scarf and tide chart; quick movement"
      },
      "expressionNotes": "好奇、急躁、勇敢、喜悦",
      "artStatus": "unproduced",
      "narrativeRole": "core"
    },
    "yahe": {
      "id": "yahe",
      "name": {
        "zh": "芽禾",
        "en": "Fern"
      },
      "region": "forest",
      "artDirection": {
        "zh": "年轻暖棕斑纹猫，植物编织药袋，眼神明亮，前倾姿态",
        "en": "Young warm-brown tabby, woven herbal satchel, bright eyes, forward stance"
      },
      "expressionNotes": "热情、怀疑、担忧、欣慰",
      "artStatus": "unproduced",
      "narrativeRole": "support"
    },
    "yuchuan": {
      "id": "yuchuan",
      "name": {
        "zh": "榆川",
        "en": "Rowan"
      },
      "region": "forest",
      "artDirection": {
        "zh": "成年厚实深棕猫，长眉、根系护具和测水刻尺，安静的姿态",
        "en": "Sturdy dark-brown adult with long brows, root work gear and water gauge; quiet stance"
      },
      "expressionNotes": "克制、固执、专注、信任",
      "artStatus": "unproduced",
      "narrativeRole": "regional"
    },
    "jinpo": {
      "id": "jinpo",
      "name": {
        "zh": "烬婆",
        "en": "Ember"
      },
      "region": "forge",
      "artDirection": {
        "zh": "老年结实玳瑁猫，烧蚀皮革围裙、护目镜与锻锤；独特不对称轮廓",
        "en": "Older muscular tortoiseshell, scorched leather apron, goggles and hammer; asymmetric silhouette"
      },
      "expressionNotes": "严厉、羞愧、专注、骄傲",
      "artStatus": "unproduced",
      "narrativeRole": "support"
    },
    "xiaomao": {
      "id": "xiaomao",
      "name": {
        "zh": "小栗",
        "en": "Pip"
      },
      "region": "forge",
      "artDirection": {
        "zh": "年轻瘦小狸花猫，偏大的机械工具带、护腕、铆钉图纸；灵活的耳朵",
        "en": "Lean young tabby, oversized tool belt, wrist guards and rivet drawings; expressive ears"
      },
      "expressionNotes": "兴奋、不服、专注、成就感",
      "artStatus": "unproduced",
      "narrativeRole": "core"
    },
    "lingyu": {
      "id": "lingyu",
      "name": {
        "zh": "翎羽",
        "en": "Wren"
      },
      "region": "sky",
      "artDirection": {
        "zh": "成熟银白虎斑猫，长腿、修身飞行披风和风向计，保护性的站姿",
        "en": "Mature silver tabby, long legs, fitted flight mantle and wind gauge; protective stance"
      },
      "expressionNotes": "认真、戒备、动摇、欣慰",
      "artStatus": "unproduced",
      "narrativeRole": "support"
    },
    "yuanfan": {
      "id": "yuanfan",
      "name": {
        "zh": "远帆",
        "en": "Finn"
      },
      "region": "sky",
      "artDirection": {
        "zh": "年轻奶油色长腿猫，轻型飞翼背带、磨损飞行日志，向前的剪影",
        "en": "Young cream long-legged cat, light glider harness and worn flight log; forward silhouette"
      },
      "expressionNotes": "期待、委屈、坚定、自豪",
      "artStatus": "unproduced",
      "narrativeRole": "core"
    },
    "moye": {
      "id": "moye",
      "name": {
        "zh": "墨页",
        "en": "Quill"
      },
      "region": "library",
      "artDirection": {
        "zh": "成年黑色长毛猫，窄眼、层叠墨色档案袍、银色书签；动作精确",
        "en": "Adult black longhair, narrow eyes, layered ink archivist robe and silver bookmark; precise movement"
      },
      "expressionNotes": "疏离、迟疑、忧虑、坦然",
      "artStatus": "unproduced",
      "narrativeRole": "regional"
    },
    "baikan": {
      "id": "baikan",
      "name": {
        "zh": "白笺",
        "en": "Ivy"
      },
      "region": "library",
      "artDirection": {
        "zh": "年轻白底灰斑猫，不对称书卷肩带、镜片与档案笔，眼神锐利",
        "en": "Young white-and-gray cat, asymmetric folio strap, lens and archive pen; sharp gaze"
      },
      "expressionNotes": "求知、急切、震惊、温和",
      "artStatus": "unproduced",
      "narrativeRole": "core"
    },
    "xingya": {
      "id": "xingya",
      "name": {
        "zh": "星芽",
        "en": "Nova"
      },
      "region": "starfall",
      "artDirection": {
        "zh": "年轻琥珀色短毛猫，锐利轮廓、星图机械护腕、观测仪；紧绷姿态",
        "en": "Young amber shorthair, angular silhouette, star-map bracer and observatory instrument; tense posture"
      },
      "expressionNotes": "专注、争执、惊愕、信任",
      "artStatus": "unproduced",
      "narrativeRole": "support"
    },
    "lichuan": {
      "id": "lichuan",
      "name": {
        "zh": "砾川",
        "en": "Flint"
      },
      "region": "starfall",
      "artDirection": {
        "zh": "成年沙色长毛猫，粗粝旅装、星罗盘、长围巾，宽厚稳定的剪影",
        "en": "Adult sandy longhair, rugged caravan gear, star compass and long scarf; steady broad silhouette"
      },
      "expressionNotes": "冷幽默、怀疑、沉着、宽慰",
      "artStatus": "unproduced",
      "narrativeRole": "regional"
    }
  },
  "scenes": [
    {
      "id": "prologue:P-01",
      "chapter": "prologue",
      "title": {
        "zh": "花园醒来",
        "en": "Awake in the garden"
      },
      "previous": null,
      "lines": [],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "prologue:P-02",
      "chapter": "prologue",
      "title": {
        "zh": "醒来的小猫",
        "en": "The waking cat"
      },
      "previous": "prologue:P-01",
      "lines": [],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "prologue:P-03",
      "chapter": "prologue",
      "title": {
        "zh": "没有署名的信",
        "en": "The unsigned note"
      },
      "previous": "prologue:P-02",
      "lines": [],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "prologue:P-04",
      "chapter": "prologue",
      "title": {
        "zh": "出去看看",
        "en": "Let's see what's out there"
      },
      "previous": "prologue:P-03",
      "lines": [],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "prologue:P-05",
      "chapter": "prologue",
      "title": {
        "zh": "第一站，风铃镇",
        "en": "First stop, Windchime Town"
      },
      "previous": "prologue:P-04",
      "lines": [],
      "requires": [
        "travel:harbor"
      ],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "harbor:H-01",
      "chapter": "harbor",
      "title": {
        "zh": "忘记回家的猫",
        "en": "The cat who forgot her home"
      },
      "previous": "prologue:P-05",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "打扰一下……你认识我吗？我在花园醒来，什么都想不起来了。",
            "en": "Sorry to bother you… do you know me? I woke up in a garden and can't remember a thing."
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "没见过你呢——哎，阿婆！您家在这边，怎么又往码头走了？",
            "en": "Never seen you before — oh, Gran! Your house is this way. Why are you heading for the docks again?"
          }
        },
        
        {
          "speaker": "qilan",
          "text": {
            "zh": "古铃一停，镇上的猫就开始忘回家的路。檐灯在旧铃房查着呢。他嫌我画的地图老绕圈，不让我帮忙。",
            "en": "Ever since the old bell stopped, cats here keep forgetting the way home. Alder's checking it in the bell house. He says my maps go round in circles, so he won't let me help."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……我也去。顺路。",
            "en": "…I'll come too. It's on my way."
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "旧铃房就在前面。我先陪着阿婆，给她画一张回家的图。这回一定画对，让檐灯瞧瞧！",
            "en": "The bell house is just ahead. I'll stay with Gran and draw her a map home. A proper one this time. Alder will see!"
          }
        }
      ],
      "requires": [
        "npc:harbor-arrival"
      ],
      "choices": [],
      "lineGate": [
        "npc:harbor-arrival"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "harbor:H-02",
      "chapter": "harbor",
      "title": {
        "zh": "前往旧铃房",
        "en": "The old bell house"
      },
      "previous": "harbor:H-01",
      "lines": [],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "harbor:H-03",
      "chapter": "harbor",
      "title": {
        "zh": "调查旧铃房",
        "en": "Investigate the old bell house"
      },
      "previous": "harbor:H-02",
      "lines": [
        {
          "speaker": "jiedeng",
          "text": {
            "zh": "铃不会撒谎，会撒谎的是敲铃的。……你们是谁？披斗篷的那位，先别碰铃绳。这口古铃没裂没锈，就是不肯响。",
            "en": "Bells don't lie. The ones ringing them might. …Who are you two? You in the cloak, hands off the rope. This bell isn't cracked or rusted. It just won't ring."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我还没碰它呢！……一呼一应，跟花园里那两声一模一样。",
            "en": "I haven't even touched it! …A call and an answer, just like the two notes in the garden."
          }
        },
        {
          "speaker": "jiedeng",
          "text": {
            "zh": "我敲了一整天，它一声不吭。你一进门，它自己就应了。这铃认得你——那我也信你一回。",
            "en": "I struck it all day and got nothing. You walk in and it answers on its own. This bell knows you. So I'll trust you, this once."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……当心。雾聚过来了。",
            "en": "…Careful. The mist is gathering."
          }
        }
      ],
      "requires": [
        "npc:keeper-talk"
      ],
      "choices": [],
      "lineGate": [
        "npc:keeper-talk"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "harbor:H-04",
      "chapter": "harbor",
      "title": {
        "zh": "驱散铃房的黑雾",
        "en": "Dispel the mist at the bell house"
      },
      "previous": "harbor:H-03",
      "lines": [
        {
          "speaker": "muling",
          "text": {
            "zh": "听……铃响了。",
            "en": "Listen… the bell's ringing."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "阿婆还在找回家的路……我们回去看看她吧。",
            "en": "Gran's still looking for her way home… let's go check on her."
          }
        }
      ],
      "requires": [
        "battle:chime-beast"
      ],
      "choices": [],
      "lineGate": [
        "battle:chime-beast"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "harbor:H-05",
      "chapter": "harbor",
      "title": {
        "zh": "小铃指向北方",
        "en": "The little bell points north"
      },
      "previous": "harbor:H-04",
      "lines": [
        {
          "speaker": "qilan",
          "text": {
            "zh": "（爪子还包着）……阿婆到家了。路是我画的：左转三次，看见风铃就到。我……没绕吧？",
            "en": "(Her paw is still wrapped.) …Gran's home. I drew the way: three lefts, then the chimes. I… didn't go in circles, did I?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "古铃为什么会应我？我还是什么都想不起来。",
            "en": "Why did the bell answer me? I still can't remember a thing."
          }
        },
        {
          "speaker": "jiedeng",
          "text": {
            "zh": "你的小铃一直朝北轻轻颤动——眠根林的古铃在叫它。潮音洞里，还有东西在学铃声。",
            "en": "Your little bell is trembling north. The ancient bell in Rootsleep Forest is calling it. And something in the Tide Cave is copying bells."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那就去问问那座古铃。",
            "en": "Then let's go ask that bell."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……去眠根林。",
            "en": "…Rootsleep, then."
          }
        },
        {
          "speaker": "jiedeng",
          "text": {
            "zh": "拿着栖蓝画的地图。我看过了，一个圈都没绕。阿婆门铃的铃锤，我慢慢修。",
            "en": "Take Skye's map. I checked it, and there isn't a single circle on it. Gran's doorbell clapper: I'll mend it, slowly."
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "檐灯夸我了！我也去！路我来画——这回保证不绕。大概。",
            "en": "Alder said something nice about my map! I'm coming too! I'll draw the road. No wrong turns this time. Probably."
          }
        }
      ],
      "requires": [
        "repair:harbor",
        "melody:harbor"
      ],
      "choices": [],
      "lineGate": [
        "repair:harbor",
        "melody:harbor"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "forest:R-01",
      "chapter": "forest",
      "title": {
        "zh": "会挪窝的树",
        "en": "Trees that move"
      },
      "previous": "harbor:H-05",
      "lines": [
        {
          "speaker": "yahe",
          "text": {
            "zh": "终于有别的猫来啦！大家都忙着找回家的路，好几天没猫陪我说话了。别踩那儿！那块苔藓今天心情不好，根桥也刚转过去。",
            "en": "Finally, another cat! Everyone's busy finding their way home, and nobody's talked to me in days. Don't step there! That moss is in a mood today, and the root bridge just moved."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你是说小苔？信里说过，它心情不好会咬脚。",
            "en": "You mean Mossy? The letter said it bites feet when it's in a mood."
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "你怎么知道它叫小苔？只有我这么叫它。……不对，七年前也有只猫这么叫它。",
            "en": "How do you know its name is Mossy? Only I call it that. ...No, wait. Seven years ago, another cat called it that too."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "小铃一路往这边颤。这儿的古铃是不是也出事了？",
            "en": "My little bell kept trembling this way. Is your bell in trouble too?"
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "古铃一停，根桥就乱长。榆川在林子深处，他嫌我话多，从来不听我说。先帮帮那只卡在根丛里的小猫吧！",
            "en": "Since the bell stopped, the root bridges grow every which way. Rowan's deeper in. He says I talk too much, so he never listens. But first, help that kitten stuck in the roots!"
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "那片月叶能转根桥，我叫它转转。转到下面就能过去。榆川说给叶子起名很傻，可转转最听我的话了。",
            "en": "That moonleaf turns the bridge. I call it Twirly. Turn it down and you can cross. Rowan says naming leaves is silly, but Twirly always listens to me."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，你帮我稳住树根，我去接小猫。走散了就摇一下。听见回一声，就知道你没事。",
            "en": "Luna, hold the roots steady while I get the kitten. If we get separated, ring once. If it rings back, I'll know you're okay."
          }
        }
      ],
      "requires": [
        "npc:forest-dispute"
      ],
      "choices": [],
      "lineGate": [
        "npc:forest-dispute"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "forest:R-02",
      "chapter": "forest",
      "title": {
        "zh": "一条会长出来的路",
        "en": "A path that grows"
      },
      "previous": "forest:R-01",
      "lines": [
        {
          "speaker": "yuchuan",
          "text": {
            "zh": "……谢谢。小家伙，跟你说过别往根丛里钻。……好了，没事了。",
            "en": "…Thanks. Little one, I told you not to crawl into the roots. …There. You're safe."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "檐灯说，这儿的古铃在叫人。我们是踩着芽禾的月叶过来的。",
            "en": "Alder said your bell was calling for help. Fern's moonleaf got us across, by the way."
          }
        },
        {
          "speaker": "yuchuan",
          "text": {
            "zh": "路会转，根不会。可古铃一停，连根都忘了往哪儿长。……那片叶子，算它有用。铃在林子最深处。",
            "en": "Paths turn. Roots don't. But since the bell stopped, even the roots forget which way to grow. …Fine. The leaf helped. The bell's at the heart of the forest."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……要是又走散了，就摇一下。我听得见。",
            "en": "…If we get separated again, ring once. I'll hear it."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你听得见？隔着整片林子？",
            "en": "You can hear it? Across the whole forest?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……修铃的猫，耳朵好。",
            "en": "...Bell-menders have good ears."
          }
        }
      ],
      "requires": [
        "puzzle:moonleaf-crossing"
      ],
      "choices": [],
      "lineGate": [
        "puzzle:moonleaf-crossing"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "forest:R-03",
      "chapter": "forest",
      "title": {
        "zh": "森林的坏梦",
        "en": "The forest's bad dream"
      },
      "previous": "forest:R-02",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "总算到了。这儿的路……本来不是这样的吧？",
            "en": "Finally. These paths… they're not normally like this, are they?"
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "当然不是！以前树叶还会沙沙地跟我打招呼呢。快看，古铃就在前面。",
            "en": "Of course not! The leaves used to rustle hello at me. Look, the bell's right ahead."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "黑雾缠着树根呢。把雾赶走，根桥就能自己长回去。",
            "en": "The mist is wrapped around the roots. If we drive it off, the bridges can grow back on their own."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……以前也有只猫，摇一下，我就回一声。",
            "en": "…There used to be a cat who'd ring once, and I'd answer."
          }
        }
      ],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "forest:R-04",
      "chapter": "forest",
      "title": {
        "zh": "前往林深处的古铃",
        "en": "Approach the ancient bell in the forest"
      },
      "previous": "forest:R-03",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "看，小猫自己认得路了。",
            "en": "Look. The kitten knows its way now."
          }
        },
        {
          "speaker": "yuchuan",
          "text": {
            "zh": "桥稳了。……芽禾，转转转得对。我该早点听你的。……你的铃又在颤，朝着千灯城。",
            "en": "The bridge is steady. …Fern, Twirly turned it the right way. I should have listened to you sooner. …Your bell's trembling again, toward Lantern City."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "风铃镇、眠根林、千灯城……怎么这么多地方同时出事？",
            "en": "Windchime, Rootsleep, Lantern City… why is everything going wrong at once?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "六座古铃都连着中央星铃。以前它们一呼一应，直到七年前那晚——……没什么。",
            "en": "All six bells are tied to the Star Bell. They always called and answered, until that night seven years ago—… never mind."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你好像什么都知道。……先去千灯城吧。",
            "en": "You seem to know everything. …Let's get to Lantern City."
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "他听我说话啦！带颗月叶种子走吧，它叫小圆。下次来，讲讲路上的故事给它听——可别把我们忘了呀！",
            "en": "He actually listened! Take a moonleaf seed. Her name's Roundie. Next time, tell her stories from the road. And don't you forget us!"
          }
        }
      ],
      "requires": [
        "battle:root-guardian",
        "repair:forest",
        "melody:forest"
      ],
      "choices": [],
      "lineGate": [
        "battle:root-guardian",
        "repair:forest",
        "melody:forest"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "forge:E-01",
      "chapter": "forge",
      "title": {
        "zh": "全城的灯笼都在跳舞",
        "en": "A city of dancing lanterns"
      },
      "previous": "forest:R-04",
      "lines": [
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "快看快看！我做的歪耳朵猫，它摇尾巴最好看！烬婆说灯火节的灯都得是正的，可我就喜欢歪的。",
            "en": "Look, look! I made a crooked-eared cat, and its tail-wag is the best! Ember says festival lanterns have to be straight, but I like crooked ones."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "……咦？灯都停了，它的影子怎么还在跑？",
            "en": "…Huh? The lamps have stopped. Why is its shadow still running?"
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "哼。七年前也这样。藏灯室门口全是影子，古铃那边根本过不去！……小栗，把你那盏歪灯收起来。",
            "en": "Hmph. Same as seven years ago. The vault door's swarming with shadows. Nobody can get near the bell! …Pip, put that crooked thing away."
          }
        },
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "我的三只影子猫也跑进去啦！……都怪我，我没问烬婆就点了灯。",
            "en": "My three shadow cats ran in there too! …It's my fault. I lit them without asking Ember."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "别急，我们一起把它们找回来。",
            "en": "Don't worry. We'll bring them back together."
          }
        }
      ],
      "requires": [
        "npc:forge-dispute"
      ],
      "choices": [],
      "lineGate": [
        "npc:forge-dispute"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "forge:E-02",
      "chapter": "forge",
      "title": {
        "zh": "藏灯室的三只影子",
        "en": "Three shadows in the lantern vault"
      },
      "previous": "forge:E-01",
      "lines": [
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "三只都找到啦！谢谢谢谢！……先别告诉烬婆，好不好？",
            "en": "All three found! Thank you, thank you! …Don't tell Ember, okay?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "这事你得自己跟她说。……等等，古铃那边，黑雾又聚过来了。",
            "en": "You should tell her yourself. …Wait. The mist is gathering by the bell again."
          }
        },
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "好大的影子！我拿灯照住它，你们小心呀！",
            "en": "That's a huge shadow! I'll keep my light on it. Be careful!"
          }
        }
      ],
      "requires": [
        "puzzle:shadow-bridge"
      ],
      "choices": [],
      "lineGate": [
        "puzzle:shadow-bridge"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "forge:E-03",
      "chapter": "forge",
      "title": {
        "zh": "前往藏灯室深处",
        "en": "Explore the lantern vault"
      },
      "previous": "forge:E-02",
      "lines": [
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "快看快看！影子不乱跑啦！……烬婆，影子猫是我放跑的。对不起。",
            "en": "Look, look! The shadows have stopped running! …Ember, I'm the one who let the shadow cats out. I'm sorry."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……可那只大影子，也是小栗的灯照住的。",
            "en": "…But it was Pip's light that held the big one."
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "哼，我看见了。古铃又响了，今晚的灯火节总算办得成。小栗，明年你自己做一盏，挂最前头。",
            "en": "Hmph. I saw. The bell's ringing again, so tonight's festival can finally go ahead. Pip, next year you make a lantern of your own, and it hangs at the front."
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "当年有只猫提着一盏灯，灯一晃就叮当响，把影子全叫了回来。我记得那声音，记不得那张脸。",
            "en": "Back then, a cat carried a lamp that chimed when it swung, and called every shadow home. I remember the sound. Not the face."
          }
        }
      ],
      "requires": [
        "battle:shadow-beast"
      ],
      "choices": [],
      "lineGate": [
        "battle:shadow-beast"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "forge:E-04",
      "chapter": "forge",
      "title": {
        "zh": "借阅簿上的名字",
        "en": "A name in the ledger"
      },
      "previous": "forge:E-03",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "那只歪耳朵的影子猫又探出头啦！",
            "en": "There's that crooked-eared shadow cat again!"
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "七年前也是这样，影子满城乱跑。那年我头一回主持灯火节，一盏灯都没点成。",
            "en": "It was the same seven years ago. Shadows all over the city. My first year running the festival, and not one lantern got lit."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那后来呢？是怎么停下来的？",
            "en": "And then? How did it stop?"
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "那只提灯的猫离城前，在月镜书库借过书。借阅簿上该有名字。……找到它，告诉我一声。我还欠它一句谢谢。",
            "en": "Before that lamp-carrying cat left the city, they borrowed a book from the Moonmirror Library. The ledger should have a name. …If you find them, tell me. I still owe them a thank-you."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "有只猫托我带句话：那年的灯火节，对不起，也谢谢。",
            "en": "A cat asked me to pass something on: about that year's lantern festival, sorry, and thank you."
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "……你从哪儿听来的？这句话，只有那只提灯的猫说得出来。",
            "en": "...Where did you hear that? Only the cat with the lantern could say that."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "是信里写的。每天早上，铃架下都有一封。",
            "en": "It was in a letter. Every morning there's one under the bell rack."
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "……灯一晃就叮当响。你这只小铃的声音，跟那年一模一样。",
            "en": "...That lantern jingled whenever it swung. Your little bell sounds exactly like it did that year."
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "替我跟写信的猫说：那句谢谢，我欠了七年。",
            "en": "Tell the cat who writes them: I've owed that thank-you for seven years."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "小栗，你的歪耳灯真好看。……以后看到它，就会想起今天。",
            "en": "Pip, your crooked-ear lantern is lovely. …Whenever we see it, we'll remember today."
          }
        },
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "送你们！歪的才好认呀，看见它，就会想起我！明年我再做一盏更歪的！",
            "en": "It's for you! Crooked ones are easy to spot. When you see it, you'll think of me! Next year I'll make an even more crooked one!"
          }
        }
      ],
      "requires": [
        "repair:forge",
        "melody:forge"
      ],
      "choices": [],
      "lineGate": [
        "repair:forge",
        "melody:forge"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "sky:S-01",
      "chapter": "sky",
      "title": {
        "zh": "第一次飞上云端",
        "en": "First flight above the clouds"
      },
      "previous": "forge:E-04",
      "lines": [
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "去月镜书库？月门就在那两座高岛中间！我来带路！这股风我认识！",
            "en": "The Moonmirror Library? The moon gate's between those two high islands! I'll lead! I know this wind!"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……真的非得飞过去吗？",
            "en": "…Do we really have to fly?"
          }
        },
        {
          "speaker": "lingyu",
          "text": {
            "zh": "两座岛之间没有桥，只能滑翔。远帆，你不许带路。先练两圈，今天哪股风踩得住，我带你们走。",
            "en": "There's no bridge between the islands, so we glide. Finn, you're not leading. Two practice laps first. I'll take you along whichever wind holds today."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……好。你们飞慢一点。",
            "en": "…Okay. Just fly slowly."
          }
        }
      ],
      "requires": [
        "npc:sky-dispute"
      ],
      "choices": [],
      "lineGate": [
        "npc:sky-dispute"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "sky:S-02",
      "chapter": "sky",
      "title": {
        "zh": "地图上没有的岛",
        "en": "The island not on the map"
      },
      "previous": "sky:S-01",
      "lines": [
        {
          "speaker": "lingyu",
          "text": {
            "zh": "远帆，跟紧我。月牙岩那边风稳。云瀑那儿，我不会再让谁掉下去了。",
            "en": "Finn, stay close. The wind's steady by the crescent rock. Nobody falls at the cloudfall. Not again."
          }
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "月门就在云瀑后面！古铃也在那儿——就是过不去。",
            "en": "The moon gate's right behind the cloudfall! The bell's there too. We just can't get through."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "先飞过去看看——慢慢来。",
            "en": "Let's fly over and take a look. Slowly."
          }
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "姐，你总替我决定往哪飞。我早就不是那只会掉下去的小猫了！",
            "en": "Sis, you always decide where I fly. I'm not the little kitten who fell anymore!"
          }
        }
      ],
      "requires": [
        "explore:flight-recorder"
      ],
      "choices": [
        {
          "id": "lead",
          "label": {
            "zh": "跟着远帆飞",
            "en": "Follow Finn"
          },
          "npc": "yuanfan",
          "method": "fast-courier"
        },
        {
          "id": "train",
          "label": {
            "zh": "跟着翎羽飞",
            "en": "Follow Wren"
          },
          "npc": "lingyu",
          "method": "escort-flight"
        }
      ],
      "lineGate": [
        "explore:flight-recorder"
      ],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "sky:S-03",
      "chapter": "sky",
      "title": {
        "zh": "倒流的云瀑",
        "en": "The upside-down waterfall"
      },
      "previous": "sky:S-02",
      "lines": [
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "落地啦！沿石路往月门走。古铃旁边还有团回响挡着。",
            "en": "We landed! Follow the stone path to the moon gate. There's an echo blocking the bell."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，你还好吗？",
            "en": "Luna, are you okay?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……还在抖。刚才听见你摇铃，我就知道你还在。",
            "en": "…Still shaking. When I heard your bell, I knew you were still there."
          }
        },
        {
          "speaker": "lingyu",
          "text": {
            "zh": "风路安全了。……远帆，下次你挑风。",
            "en": "The wind route's safe. …Finn, next time you pick the wind."
          },
          "afterOperations": [
            "battle:gale-guardian",
            "repair:sky",
            "melody:sky"
          ]
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "你就是花园那位？铃架下的信是我送的！羽毛是我的记号。",
            "en": "You're the one from the garden? I deliver the letters under the bell rack! The feather's my mark."
          }
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "七年前有只猫寄存了一捆，说好等花园的铃响两声那天，开始一天送一封。",
            "en": "Seven years ago a cat left a whole bundle with us. The deal: the day the garden bell rings twice, start delivering, one a day."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "寄信的是谁？",
            "en": "Who sent them?"
          }
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "信差规矩，不能说。……不过，她摇的小铃，跟你这只一模一样。",
            "en": "Courier rules. Can't say. ...But the little bell she rang was just like yours."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你低头看着爪子里的小铃。",
            "en": "You look down at the little bell in your paw."
          },
          "narration": true
        },
        {
          "speaker": "player",
          "text": {
            "zh": "……是我。信是我写给我自己的。",
            "en": "...It was me. I wrote the letters to myself."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃别过头，轻轻点了两下铃坠。",
            "en": "Luna looks away and taps her pendant twice."
          },
          "narration": true
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "还有一封要单独给你。",
            "en": "And there's one more, just for you."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "信封上写着：「她不在的那天再拆。」",
            "en": "On the envelope: \"Open it on the day she isn't here.\""
          },
          "narration": true
        },
        {
          "speaker": "player",
          "text": {
            "zh": "……『她』是谁？",
            "en": "...\"She\"? Who's she?"
          }
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "信差只送，不拆。",
            "en": "Couriers deliver. We don't open."
          }
        },
        {
          "speaker": "lingyu",
          "text": {
            "zh": "……花园那么远，这些天，你一直一个人飞？",
            "en": "...The garden's so far. All these days, you've been flying it alone?"
          }
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "嗯。我的第一条航线。",
            "en": "Yep. My first route."
          }
        }
      ],
      "requires": [
        "puzzle:joint-flight",
        "battle:gale-guardian",
        "repair:sky",
        "melody:sky"
      ],
      "choices": [],
      "lineGate": [
        "puzzle:joint-flight"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "sky:S-04",
      "chapter": "sky",
      "title": {
        "zh": "留给谁的那一罐？",
        "en": "Who Is the Extra Can For?"
      },
      "previous": "sky:S-03",
      "lines": [
        {
          "speaker": "muling",
          "text": {
            "zh": "以前有只猫答应我，忙完就回花园，一起吃罐头。",
            "en": "A cat once promised me they'd come back to the garden when the work was done, and we'd eat together."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "所以你总多带一罐？",
            "en": "So that's why you always bring an extra can?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。一直留着。",
            "en": "Mm. I've kept one ever since."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "今天一起吃。你别再一只猫干等了。",
            "en": "Let's eat together today. Don't wait around alone anymore."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……好。你先挑。",
            "en": "…Okay. You pick first."
          }
        }
      ],
      "requires": [
        "npc:broken-pendant"
      ],
      "choices": [
        {
          "id": "joke",
          "npc": "muling",
          "method": "tea-joke",
          "label": {
            "zh": "逗她笑一笑",
            "en": "Make her laugh"
          }
        },
        {
          "id": "company",
          "npc": "muling",
          "method": "tea-company",
          "label": {
            "zh": "陪她吃罐头",
            "en": "Eat with her"
          }
        },
        {
          "id": "search",
          "npc": "muling",
          "method": "tea-search",
          "label": {
            "zh": "答应帮她找那位朋友",
            "en": "Offer to find that friend"
          }
        }
      ],
      "lineGate": [
        "npc:broken-pendant"
      ],
      "choiceTiming": "afterDialogue",
      "choiceAt": 3,
      "choiceResponses": {
        "joke": [
          {
            "speaker": "player",
            "text": {
              "zh": "那我两罐都吃了，你明天就少背一罐啦！",
              "en": "Then I'll eat both, and tomorrow you'll have one less to carry!"
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "噗……（轻点两下铃坠）还是给我留一罐吧。",
              "en": "Pfft… (two taps on her pendant) Leave me one, would you?"
            }
          }
        ],
        "company": [
          {
            "speaker": "player",
            "text": {
              "zh": "那我陪你坐一会儿。",
              "en": "Then I'll sit with you for a while."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "……（轻点两下铃坠）嗯。慢慢吃。",
              "en": "…(two taps on her pendant) Mm. Take your time."
            }
          }
        ],
        "search": [
          {
            "speaker": "player",
            "text": {
              "zh": "等事情过去，我帮你找那位朋友。",
              "en": "When this is over, I'll help you find that friend."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "……（轻点两下铃坠）好。……它很挑的。",
              "en": "…(two taps on her pendant) Okay. …It's picky, you know."
            }
          }
        ]
      }
    },
    {
      "id": "sky:S-05",
      "chapter": "sky",
      "title": {
        "zh": "月门那边的访客",
        "en": "The visitor through the moon gate"
      },
      "previous": "sky:S-04",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "我的同伴就在旁边……她有点怕生。千灯城的烬婆说，那只提灯的猫在这儿借过书？",
            "en": "My companion's right here, just shy… Ember in Lantern City said the cat with the lamp borrowed a book here?"
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "借书的名字不能外传。不过我可以告诉你：七个冬天前，两只猫借了同一本封印旧谱。前些天，又有只披斗篷的猫借了它。",
            "en": "Borrowers' names stay private. But I can tell you this much: seven winters ago, two cats borrowed the same old seal score. A few days ago, a cloaked cat borrowed it again."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "封印？……所以这次的黑雾，不是自己冒出来的？",
            "en": "A seal? …So this mist didn't just appear on its own?"
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "进来吧。书库规定：先擦爪子。",
            "en": "Come in. Library rule: wipe your paws first."
          }
        }
      ],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "library:M-01",
      "chapter": "library",
      "title": {
        "zh": "一面走得进去的镜子",
        "en": "A mirror you can walk through"
      },
      "previous": "sky:S-05",
      "lines": [
        {
          "speaker": "baikan",
          "text": {
            "zh": "欢迎。当年的记录都在镜廊里头。墨页，别什么都翻给客人看。",
            "en": "Welcome. The records from those days are in the mirror gallery. Quill, don't go showing our guests everything."
          }
        },
        {
          "speaker": "moye",
          "text": {
            "zh": "镜子不会说谎，但会挑着说。最近它们老照出不该有的东西——我非弄明白不可。",
            "en": "Mirrors never lie. They just pick what to say. Lately they keep showing things that shouldn't be there, and I mean to find out why."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "（小声）你干嘛把兜帽拉起来？……算了。我们想知道上次是怎么结束的。",
            "en": "(whispering) Why'd you pull your hood up? …Never mind. We want to know how it ended last time."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "沿着镜廊往里走，别跟错了影子。……墨页，私档不许开。",
            "en": "Follow the gallery in, and don't follow the wrong reflection. …Quill, the private archive stays shut."
          }
        }
      ],
      "requires": [
        "npc:archive-dispute"
      ],
      "choices": [],
      "lineGate": [
        "npc:archive-dispute"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "library:M-02",
      "chapter": "library",
      "title": {
        "zh": "调查镜廊",
        "en": "Investigate the mirror gallery"
      },
      "previous": "library:M-01",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "刚才镜子里那两个你，一模一样！",
            "en": "Those two of you in the mirror looked exactly alike!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我一摇铃，你就回头了。另一个却没动。",
            "en": "When I rang, you turned around. The other one didn't move."
          }
        },
        {
          "speaker": "moye",
          "text": {
            "zh": "假影不会应铃。里头还有黑雾，把古铃和档案室都堵住了。档案室里有幅旧画，我早就想给你们看了。",
            "en": "A false reflection doesn't answer the bell. There's still mist inside, blocking the bell and the archive. There's an old painting in there I've been dying to show you."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "镜子正常了！这下能看真正的旧记录了。……墨页，那幅画放在私档里，是有原因的。",
            "en": "The mirrors are back to normal! Now we can read the real records. …Quill, that painting is in the private archive for a reason."
          },
          "afterOperations": [
            "battle:mirror-guardian"
          ]
        }
      ],
      "requires": [
        "puzzle:library-echo",
        "battle:mirror-guardian",
        "repair:library",
        "melody:library"
      ],
      "choices": [],
      "lineGate": [
        "puzzle:library-echo"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "library:M-03",
      "chapter": "library",
      "title": {
        "zh": "查看书库旧画",
        "en": "Examine the old painting"
      },
      "previous": "library:M-02",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "画里的两只猫……是我们吗？",
            "en": "The two cats in this painting… is that us?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。（摘下兜帽）……你叫小曦。以前我们一起守星铃。",
            "en": "Mm. (She lowers her hood.) …Your name is Sunny. We used to keep the Star Bell together."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "小曦……那我怎么什么都不记得？",
            "en": "Sunny… then why can't I remember anything?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "七年前，一颗落星砸裂了星铃，铃舌碎成了两半。",
            "en": "Seven years ago a falling star cracked the Star Bell, and its tongue broke in two."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "裂缝里钻出一只噬忆兽，专吃猫的记忆。六座古铃全哑了，来不及修。",
            "en": "A Memory Devourer crawled out of the crack and ate cats' memories. All six bells went silent. There was no time to mend them."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "你拿自己的记忆当锁，把它关进了星铃。走之前你说：给我留一罐最爱吃的，我会回来。",
            "en": "You used your own memories as the lock and shut it inside the Star Bell. Before you went, you said: save me a can of my favourite. I'll be back."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "原来那一罐……是给我留的。可我是怎么出来的？",
            "en": "So that can… was for me. But how did I get out?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……先看记录。",
            "en": "…Let's look at the records first."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "好，我们一起去。",
            "en": "Okay. Let's go together."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。",
            "en": "Mm."
          }
        }
      ],
      "requires": [
        "npc:identity-confrontation"
      ],
      "choices": [
        {
          "id": "details",
          "npc": "muling",
          "method": "identity-details",
          "label": {
            "zh": "一起去看记录",
            "en": "Look at the records together"
          }
        },
        {
          "id": "hurt",
          "npc": "muling",
          "method": "identity-hurt",
          "label": {
            "zh": "你为什么一直装作不认识我？",
            "en": "Why did you pretend not to know me?"
          }
        },
        {
          "id": "space",
          "npc": "muling",
          "method": "identity-space",
          "label": {
            "zh": "让我自己待一会儿",
            "en": "Give me a moment"
          }
        }
      ],
      "lineGate": [
        "npc:identity-confrontation"
      ],
      "choiceTiming": "afterDialogue",
      "choiceAt": 8,
      "choiceResponses": {
        "details": [
          {
            "speaker": "player",
            "text": {
              "zh": "好，我们一起去。",
              "en": "Okay. Let's go together."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "嗯。",
              "en": "Mm."
            }
          }
        ],
        "hurt": [
          {
            "speaker": "player",
            "text": {
              "zh": "你为什么一直装作不认识我？",
              "en": "Why did you keep pretending you didn't know me?"
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "……你醒来什么都不记得。我不想吓着你。",
              "en": "…You woke up remembering nothing. I didn't want to frighten you."
            }
          }
        ],
        "space": [
          {
            "speaker": "player",
            "text": {
              "zh": "让我自己待一会儿。等会儿再去看记录。",
              "en": "I need a moment alone. I'll look at the records in a bit."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "好。我就在附近。",
              "en": "Okay. I'll be nearby."
            }
          }
        ]
      }
    },
    {
      "id": "library:M-04",
      "chapter": "library",
      "title": {
        "zh": "查阅借阅记录",
        "en": "Examine the borrowing records"
      },
      "previous": "library:M-03",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "白笺翻开借阅簿。七个冬天前那一行，没有字，只画了两只铃，一大一小。",
            "en": "Ivy opens the ledger. The line from seven winters ago has no words, only two bells drawn in ink, one big and one small."
          },
          "narration": true
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "名字不能外传。不过这一行，本来就没有名字。那年的守铃者不写名字，签名就画一只铃。",
            "en": "Names don't leave this library. But this line never had any. That year's Bellkeepers didn't write names. Each signed with a bell."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "大的那只，跟每封信末尾画的一模一样。",
            "en": "The big one is exactly like the bell at the end of every letter."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "信里托我跟你道声谢：那年，你什么也没问。",
            "en": "A letter asked me to thank you: that year, you asked nothing."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "……那年的守铃者，也这么客气。",
            "en": "...That year's Bellkeeper was just as polite."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "你总把铃画得太大。小的那只，是我画的。",
            "en": "You always draw bells too big. The small one is mine."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "……暮铃？原来是你。斗篷换了，铃坠没换。",
            "en": "…Luna? So it was you. New cloak, same pendant."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，前些天借封印旧谱的，也是你？",
            "en": "Luna, the one who borrowed the seal score the other day: was that you too?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……嗯。我想让你记起来。",
            "en": "…Mm. I wanted you to remember."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "借阅簿后面记着，六地又起黑雾那天，正好是我在花园醒来那天。怎么偏偏是那天？",
            "en": "The ledger says the mist rose again the very day I woke in the garden. Why that day?"
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "那天星铃的封印松了一道缝。我只管记，从不问为什么。这次我该问的。",
            "en": "The Star Bell's seal cracked open that day. I only record, I never ask why. This time I should have."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "封印怎么会自己松？……暮铃？",
            "en": "How does a seal loosen on its own? …Luna?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……（轻点两下铃坠）先把最后一座古铃修好。到了星铃那儿，我都告诉你。",
            "en": "…(two taps on her pendant) Let's mend the last bell first. At the Star Bell, I'll tell you everything."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "……好。那时候，一个字都不许瞒。",
            "en": "…Okay. And then not one word held back."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "走吧，去找墨页。",
            "en": "Come on, let's find Quill."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。",
            "en": "Mm."
          }
        }
      ],
      "requires": [
        "explore:routing-record"
      ],
      "choices": [
        {
          "id": "anger",
          "label": {
            "zh": "你为什么不早告诉我？",
            "en": "Why didn't you tell me sooner?"
          },
          "npc": "muling",
          "method": "anger"
        },
        {
          "id": "distance",
          "label": {
            "zh": "先自己想一想",
            "en": "Think it over alone"
          },
          "npc": "muling",
          "method": "distance"
        },
        {
          "id": "understand",
          "label": {
            "zh": "谢谢你一直陪着我",
            "en": "Thank you for staying with me"
          },
          "npc": "muling",
          "method": "understand"
        }
      ],
      "lineGate": [
        "explore:routing-record"
      ],
      "choiceTiming": "afterDialogue",
      "choiceAt": 14,
      "choiceResponses": {
        "anger": [
          {
            "speaker": "player",
            "text": {
              "zh": "你为什么不早告诉我？",
              "en": "Why didn't you tell me sooner?"
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "……我怕你又一个人去做决定。",
              "en": "…I was afraid you'd decide alone again."
            }
          }
        ],
        "distance": [
          {
            "speaker": "player",
            "text": {
              "zh": "我想自己理一理。",
              "en": "I need to sort this out on my own."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "好。我在门口等你。",
              "en": "Okay. I'll wait by the door."
            }
          }
        ],
        "understand": [
          {
            "speaker": "player",
            "text": {
              "zh": "不管怎样，谢谢你一直陪着我。",
              "en": "Whatever happened, thank you for staying with me."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "……该说谢谢的是我。",
              "en": "…I'm the one who should be thanking you."
            }
          }
        ]
      }
    },
    {
      "id": "library:M-05",
      "chapter": "library",
      "title": {
        "zh": "一起去星坠原",
        "en": "Together to Starfall"
      },
      "previous": "library:M-04",
      "lines": [
        {
          "speaker": "moye",
          "text": {
            "zh": "好消息！五座古铃都响了，那些地方的猫也慢慢想起了家。",
            "en": "Good news! Five ancient bells are ringing, and cats in those places are remembering their homes."
          }
        },
        {
          "speaker": "moye",
          "text": {
            "zh": "只差最后一座。六座都响，通往中央星铃的路就开了。……那幅画我收回私档了。白笺说得对：私人的东西，先问主人。",
            "en": "Just one to go. When all six ring, the road to the Star Bell will open. …I've put the painting back in the private archive. Ivy was right: private things, ask the owner first."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "最后一座在星坠原。还有——旧谱缺了一页，被谁撕走了。这一回，我会问清楚是谁。",
            "en": "The last one is in Starfall. And one more thing: a page is missing from the old score. Someone tore it out. This time, I'll find out who."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，最后一个地方了，我们一起去。",
            "en": "Luna, it's the last place. Let's go together."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……（轻点两下铃坠）嗯。就差最后一座了。",
            "en": "…(two taps on her pendant) Mm. Just one more."
          }
        }
      ],
      "requires": [
        "npc:two-routes"
      ],
      "choices": [],
      "lineGate": [
        "npc:two-routes"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "starfall:F-01",
      "chapter": "starfall",
      "title": {
        "zh": "踩着星光走",
        "en": "Walking on starlight"
      },
      "previous": "library:M-05",
      "lines": [
        {
          "speaker": "lichuan",
          "text": {
            "zh": "去天文台的石路断了。路断了就绕，绕不过就搭。星芽在断桥边，问问她吧。",
            "en": "The stone road to the observatory is out. Road's out? Go around. Can't? Build. Nova's by the broken bridge. Ask her."
          }
        },
        {
          "speaker": "xingya",
          "text": {
            "zh": "看脚下，亮金圈的星石才踩得住。上面那条近，下面有块老路标。头顶那颗叫鱼干星，跟着它走。",
            "en": "Watch your feet. Only the stones with gold rings will hold you. The upper path is shorter; the lower one has an old signpost. That star up there is Dried Fish Star. Follow it."
          },
          "afterOperations": [
            "npc:central-dispute"
          ]
        },
        {
          "speaker": "player",
          "text": {
            "zh": "明白！暮铃，跟紧我，一起过桥。",
            "en": "Got it! Luna, stay close. We'll cross together."
          },
          "afterOperations": [
            "npc:central-dispute"
          ]
        }
      ],
      "requires": [
        "npc:central-dispute-lichuan",
        "npc:central-dispute",
        "puzzle:star-steps"
      ],
      "choices": [],
      "lineGate": [
        "npc:central-dispute-lichuan"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "starfall:F-02",
      "chapter": "starfall",
      "title": {
        "zh": "找到最后一座古铃",
        "en": "Find the last ancient bell"
      },
      "previous": "starfall:F-01",
      "lines": [
        {
          "speaker": "xingya",
          "text": {
            "zh": "找到啦！天文台再往前，星蚀幻灵后面，就是最后一座古铃。好多个晚上，都是我一只猫守着它。",
            "en": "Found it! Past the observatory, behind the Eclipse Wraith, is the last ancient bell. I've watched over it alone for so many nights."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我们去叫醒它！……对了，眠根林那只给花草起名的猫，芽……芽什么来着？我刚刚还记得的。",
            "en": "Let's wake it! …Oh, that cat in Rootsleep who names her plants. What was her name? I knew it a second ago."
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "……是芽禾呀。我一直在你旁边呢。",
            "en": "…It's Fern. I've been right beside you the whole time."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "对！……对不起。我怎么会忘？",
            "en": "Right! …I'm sorry. How could I forget?"
          }
        }
      ],
      "requires": [
        "explore:catastrophe-record"
      ],
      "choices": [],
      "lineGate": [
        "explore:catastrophe-record"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "starfall:F-03",
      "chapter": "starfall",
      "title": {
        "zh": "等了太久的猫",
        "en": "The cat who waited too long"
      },
      "previous": "starfall:F-02",
      "lines": [
        {
          "speaker": "muling",
          "text": {
            "zh": "你睡吧，我守着。",
            "en": "Get some sleep. I'll keep watch."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你好像一直在等什么。",
            "en": "You always seem to be waiting for something."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "等了七个冬天。……等你回家吃罐头。",
            "en": "Seven winters of it. …Waiting for you to come home and eat with me."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那明天打完，就回家。……到了星铃那儿，你会都告诉我吧？",
            "en": "Then after tomorrow's fight, we go home. …At the Star Bell, you'll tell me everything, right?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "如果有一天，我做了你不喜欢的选择……（轻点两下铃坠）……没什么。睡吧。",
            "en": "If someday I make a choice you don't like… (two taps on her pendant) …Never mind. Sleep."
          }
        }
      ],
      "requires": [
        "npc:central-ruin"
      ],
      "choices": [],
      "lineGate": [
        "npc:central-ruin"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "starfall:F-04",
      "chapter": "starfall",
      "title": {
        "zh": "最后一座古铃",
        "en": "The last ancient bell"
      },
      "previous": "starfall:F-03",
      "lines": [
        {
          "speaker": "xingya",
          "text": {
            "zh": "看——鱼干星底下那座，也亮了！今晚不是我一只猫在看了。",
            "en": "Look — the one under Dried Fish Star is lit too! And I'm not the only one watching tonight."
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "听！风铃镇也在回——是旧铃房那口，我听得出来！……大概。",
            "en": "Listen! Windchime's answering too — that's the old bell house. I'd know it anywhere! …Probably."
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "檐灯托我带句话：那天在铃房他就听出来了，铃坠在回你。",
            "en": "Alder asked me to tell you: that day in the bell house, he heard it already. The pendant was answering you."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "这一声我记下了——日期写今天。",
            "en": "I've recorded that one. Dated today."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，你的铃坠……自己在响！",
            "en": "Luna, your pendant… it's ringing by itself!"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "它七年没响过。……直到你回来那天。",
            "en": "It hadn't rung in seven years. …Not until the day you came back."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "这个声音……那天在花园回我铃的，就是它？",
            "en": "That sound… is that what answered my bell in the garden that day?"
          }
        }
      ],
      "requires": [
        "battle:star-guardian",
        "repair:starfall",
        "melody:starfall"
      ],
      "choices": [],
      "lineGate": [
        "battle:star-guardian",
        "repair:starfall",
        "melody:starfall"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "starfall:F-05",
      "chapter": "starfall",
      "title": {
        "zh": "暮铃留下的笔记",
        "en": "Luna's notes"
      },
      "previous": "starfall:F-04",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "咦，这盏歪耳灯……是谁送我的？怎么想不起来了……",
            "en": "Huh, this crooked-ear lantern… who gave it to me? Why can't I remember…"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "是小栗。……噬忆兽在吃你这一路的记忆了。",
            "en": "It was Pip. …The Devourer is eating the memories from this journey."
          }
        },
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "你……不记得我了？没关系，我再说一次：我叫小栗！灯暗了，就摸摸它的歪耳朵。",
            "en": "You… don't remember me? That's okay, I'll say it again: I'm Pip! When the light dims, touch its crooked ear."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……不行，不能再等了。",
            "en": "…No. I can't wait any longer."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "天亮了。",
            "en": "Morning comes."
          },
          "narration": true
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃？……她去哪儿了？只剩下她的笔记。",
            "en": "Luna? …Where did she go? Only her notes are left."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "『六座古铃都响后，敲中央星铃，以六地猫的记忆，换回封印里的那一份。』",
            "en": "'Once all six bells ring, strike the Star Bell. Trade the memories of the six lands' cats for the one sealed inside.'"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "第二页是旧谱上撕下来的：『两半铃舌同响，噬忆兽自散。』背面是她的字：『别来找我。这次换我替你选。』",
            "en": "The second page is the torn score page: 'When both halves ring true, the Devourer unravels.' On the back, in her writing: 'Don't come after me. This time, I choose for you.'"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "不行。这次谁都不许替我选！",
            "en": "No. This time nobody chooses for me!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你从包里摸出那个信封。「她不在的那天再拆。」",
            "en": "You take the envelope out of your bag. \"Open it on the day she isn't here.\""
          },
          "narration": true
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你拆开了。",
            "en": "You open it."
          },
          "narration": true
        }
      ],
      "requires": [
        "cinematic:inward-call"
      ],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "finale:B-01",
      "chapter": "finale",
      "title": {
        "zh": "不要替我选择",
        "en": "Don't choose for me"
      },
      "previous": "starfall:F-05",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，停下！我看到你的笔记了。你真要拿大家的记忆换我的？",
            "en": "Luna, stop! I read your notes. Are you really trading everyone's memories for mine?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……是。",
            "en": "…Yes."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "封印是你松开的？",
            "en": "You're the one who loosened the seal?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "我把我那半铃舌勾进封印，拉开了一道缝。你走了出来——可记忆一点都没带。",
            "en": "I hooked my half of the tongue into the seal and pulled it open a crack. You walked out, but without a single memory."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你明明知道大家会忘……",
            "en": "You knew everyone would forget…"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "交换要六座古铃一起响，只有你的铃叫得醒它们。",
            "en": "The trade needs all six bells ringing at once, and only your bell can wake them."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "一开始，我陪着你，就是为了这个。",
            "en": "At first, that's why I stayed with you."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你沉默了很久。",
            "en": "You say nothing for a long time."
          },
          "narration": true
        },
        {
          "speaker": "player",
          "text": {
            "zh": "……那一罐呢？也是为了这个？",
            "en": "...And the can? Was that for this too?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "那一罐不是。从来都不是。",
            "en": "Not the can. Never the can."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你松开铃坠，两半一起敲，就能打败它。上次我一个人扛，这次我们两个。",
            "en": "Let go of your pendant and both halves can ring together. We can beat it. Last time I carried it alone. This time there are two of us."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃把铃坠按得紧紧的。",
            "en": "Luna holds her pendant down tight."
          },
          "narration": true
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "这层光谁也进不来。上一次，我把你弄丢了。不能再丢一次。",
            "en": "No one gets through this light. Last time, I lost you. I won't lose you again."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那我先把护罩敲碎。我不是要跟你打——我是不让你一个人决定。",
            "en": "Then I'll break that shield first. I'm not fighting you. I'm stopping you from deciding alone."
          }
        }
      ],
      "requires": [
        "battle:inward-gates"
      ],
      "choices": [
        {
          "id": "stop",
          "npc": "muling",
          "method": "finale-stop",
          "label": {
            "zh": "先停下，听我说",
            "en": "Stop and hear me out"
          }
        },
        {
          "id": "challenge",
          "npc": "muling",
          "method": "finale-challenge",
          "label": {
            "zh": "这次我自己选",
            "en": "This time, I choose"
          }
        }
      ],
      "lineGate": [],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true,
      "choiceAt": 10,
      "choiceResponses": {
        "stop": [
          {
            "speaker": "player",
            "text": {
              "zh": "先停下，听我说。你松开铃坠，两半一起敲，就能打败它。",
              "en": "Stop. Hear me out. Let go of your pendant, ring both halves together, and we can beat it."
            }
          },
          {
            "speaker": "player",
            "text": {
              "zh": "暮铃把铃坠按得紧紧的。",
              "en": "Luna holds her pendant down tight."
            },
            "narration": true
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "这层光谁也进不来。上一次，我把你弄丢了。不能再丢一次。",
              "en": "No one gets through this light. Last time, I lost you. I won't lose you again."
            }
          },
          {
            "speaker": "player",
            "text": {
              "zh": "那我先把护罩敲碎。我不是要跟你打——我是不让你一个人决定。",
              "en": "Then I'll break that shield first. I'm not fighting you. I'm stopping you from deciding alone."
            }
          }
        ],
        "challenge": [
          {
            "speaker": "player",
            "text": {
              "zh": "这一次，谁也别替谁选。旧谱上写着，两半一起敲，就能打败它。",
              "en": "This time, nobody chooses for anybody. The old score says both halves together can beat it."
            }
          },
          {
            "speaker": "player",
            "text": {
              "zh": "暮铃把铃坠按得紧紧的。",
              "en": "Luna holds her pendant down tight."
            },
            "narration": true
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "这层光谁也进不来。上一次，我把你弄丢了。不能再丢一次。",
              "en": "No one gets through this light. Last time, I lost you. I won't lose you again."
            }
          },
          {
            "speaker": "player",
            "text": {
              "zh": "那我先把护罩敲碎。这一仗，我们两个一起扛。",
              "en": "Then I'll break that shield first. This fight, we carry together."
            }
          }
        ]
      }
    },
    {
      "id": "finale:B-02",
      "chapter": "finale",
      "title": {
        "zh": "现在的回忆",
        "en": "The memories we made"
      },
      "previous": "finale:B-01",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "把爪子给我。七年前，我没问你就走了。对不起。",
            "en": "Give me your paw. Seven years ago, I left without asking you. I'm sorry."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……你都想起来了？",
            "en": "...You remember it all?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "没有。是信告诉我的。",
            "en": "No. The letter told me."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……那一整捆，你写了多久？",
            "en": "...That whole bundle. How long did it take you to write?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "不记得了。信里说，每一封都写了好久。",
            "en": "I don't remember. A letter said each one took a long time."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……如果你又把我忘了呢？",
            "en": "…What if you forget me again?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那我们就再认识一次呀。你叫暮铃，总给我多留一罐。",
            "en": "Then we'll meet all over again. You're Luna, and you always save me an extra can."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃松开了按着铃坠的爪子。",
            "en": "Luna lets go of her pendant."
          },
          "narration": true
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……不换了。",
            "en": "...No more trading."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "封印的缝一下子裂开了，一团把光都吞掉的黑雾挤了出来。",
            "en": "The crack in the seal splits wide, and a mist that swallows all the light squeezes out."
          },
          "narration": true
        },
        {
          "speaker": "player",
          "text": {
            "zh": "它出来了！六座古铃都在回应。",
            "en": "It's out! All six bells are answering."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "这次一起。……那年你要是叫上我，这一声，七年前就摇响了。",
            "en": "Together this time. ...If you'd called me that year, this bell would have rung seven years ago."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那团雾开口了，学你这一路上忘事时说过的话：",
            "en": "The mist speaks, in the words you said each time you forgot something on the way:"
          },
          "narration": true
        },
        {
          "speaker": "player",
          "text": {
            "zh": "「芽……芽什么来着？」「这盏歪耳灯……是谁送我的？」",
            "en": "\"What was her name?\" \"This crooked-ear lantern… who gave it to me?\""
          },
          "narration": true
        }
      ],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "finale:B-03",
      "chapter": "finale",
      "title": {
        "zh": "击败噬忆兽",
        "en": "Defeat the Memory Devourer"
      },
      "previous": "finale:B-02",
      "lines": [],
      "requires": [
        "battle:central-echo"
      ],
      "choices": [],
      "lineGate": [
        "battle:central-echo"
      ],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
    },
    {
      "id": "finale:B-04",
      "chapter": "finale",
      "title": {
        "zh": "星铃的回应",
        "en": "The Star Bell's reply"
      },
      "previous": "finale:B-03",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "两半铃舌一起响的那一刻，噬忆兽一下子散了。",
            "en": "The moment both halves ring together, the Devourer comes apart."
          },
          "narration": true
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "锁跟着它一起散了。锁里的那些……你七年前的记忆，回不来了。",
            "en": "The lock went with it. What was inside... your memories from seven years ago won't come back."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "所以我才一直不肯两半一起摇。要是按我的法子换，本来能换回来的。",
            "en": "That's why I never wanted to ring both halves. My way, the trade would have brought them back."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那也不换。我们一起找回来的那几段，还在。",
            "en": "Still no trade. The pieces we found together are still here."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你摸了摸歪耳灯的耳朵，想起来了：芽禾、小栗，还有暮铃给你留的那一罐。",
            "en": "You touch the lantern's crooked ear, and it comes back: Fern, Pip, and the can Luna saved for you."
          },
          "narration": true
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "七年前的呢？",
            "en": "And seven years ago?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "七年前的事，我只记得和你一起找回的那几段。剩下的……你讲给我听。",
            "en": "From seven years ago, I only have the pieces we found together. The rest... you tell me."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……这次，你来摇，我来答。可以吗？",
            "en": "...This time, you ring, and I'll answer. Is that okay?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你摇了一下小铃。她的铃坠回了一声。这一次，她没有按住它。",
            "en": "You ring your little bell. Her pendant answers. This time, she doesn't hold it down."
          },
          "narration": true
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……嗯。我们回家。",
            "en": "…Mm. Let's go home."
          }
        }
      ],
      "requires": [
        "cinematic:final-note"
      ],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "epilogue:E-01",
      "chapter": "epilogue",
      "title": {
        "zh": "世界又热闹起来了",
        "en": "The world is lively again"
      },
      "previous": "finale:B-04",
      "lines": [],
      "requires": [],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    },
    {
      "id": "epilogue:E-02",
      "chapter": "epilogue",
      "title": {
        "zh": "道歉不只是说对不起",
        "en": "More than an apology"
      },
      "previous": "epilogue:E-01",
      "lines": [
        {
          "speaker": "muling",
          "text": {
            "zh": "我得去向阿婆道歉。",
            "en": "I need to apologise to Gran."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "是我拉松了星铃的封印，害她忘了回家的路。",
            "en": "I loosened the Star Bell's seal. That's why she forgot her way home."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "檐灯还在修那个铃锤。我给阿婆做一个新的，亲手挂上。",
            "en": "Alder's still mending that doorbell clapper. I'll make Gran a new one and hang it myself."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "芽禾、小栗、烬婆……别的猫也是，我一家一家去说对不起。",
            "en": "Fern, Pip, Ember… all the others too. I'll go door to door and say sorry to every one of them."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我在这儿等你。",
            "en": "I'll wait here."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "谢谢。我去找阿婆。",
            "en": "Thank you. I'll go find Gran."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃在阿婆门口站了一下午，才敢敲门。",
            "en": "Luna stands at Gran's door all afternoon before she dares to knock."
          },
          "narration": true
        },
        {
          "speaker": "player",
          "text": {
            "zh": "「门铃又响了。……这回，我认得是我家。」阿婆说。",
            "en": "\"The doorbell rings again. ...This time, I know it's my house,\" Gran says."
          },
          "narration": true
        }
      ],
      "requires": [
        "npc:public-accountability"
      ],
      "choices": [
        {
          "id": "listen",
          "npc": "muling",
          "method": "accountability-listen",
          "label": {
            "zh": "在旁边等着",
            "en": "Wait nearby"
          }
        },
        {
          "id": "help",
          "npc": "muling",
          "method": "accountability-help",
          "label": {
            "zh": "帮忙修铃",
            "en": "Help mend the bells"
          }
        },
        {
          "id": "space",
          "npc": "muling",
          "method": "accountability-space",
          "label": {
            "zh": "让阿婆歇一会儿",
            "en": "Give Gran some time"
          }
        }
      ],
      "lineGate": [],
      "choiceTiming": "afterDialogue",
      "choiceAt": 4,
      "choiceResponses": {
        "listen": [
          {
            "speaker": "player",
            "text": {
              "zh": "我在这儿等你。",
              "en": "I'll wait here."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "嗯。我去找阿婆。",
              "en": "Mm. I'll go find Gran."
            }
          },
          {
            "speaker": "player",
            "text": {
              "zh": "暮铃在阿婆门口站了一下午，才敢敲门。",
              "en": "Luna stands at Gran's door all afternoon before she dares to knock."
            },
            "narration": true
          },
          {
            "speaker": "player",
            "text": {
              "zh": "「门铃又响了。……这回，我认得是我家。」阿婆说。",
              "en": "\"The doorbell rings again. ...This time, I know it's my house,\" Gran says."
            },
            "narration": true
          }
        ],
        "help": [
          {
            "speaker": "player",
            "text": {
              "zh": "我帮你递工具。",
              "en": "I'll pass you the tools."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "好。道歉的话，我自己去说。",
              "en": "Okay. The apology, though, I'll say myself."
            }
          },
          {
            "speaker": "player",
            "text": {
              "zh": "暮铃在阿婆门口站了一下午，才敢敲门。",
              "en": "Luna stands at Gran's door all afternoon before she dares to knock."
            },
            "narration": true
          },
          {
            "speaker": "player",
            "text": {
              "zh": "「门铃又响了。……这回，我认得是我家。」阿婆说。",
              "en": "\"The doorbell rings again. ...This time, I know it's my house,\" Gran says."
            },
            "narration": true
          }
        ],
        "space": [
          {
            "speaker": "player",
            "text": {
              "zh": "先让阿婆歇一会儿吧。",
              "en": "Let Gran rest a while first."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "嗯。等她愿意了，我再去。",
              "en": "Mm. I'll go when she's ready."
            }
          },
          {
            "speaker": "player",
            "text": {
              "zh": "暮铃在阿婆门前站了一下午，最后把一封道歉信放在门口。",
              "en": "Luna stands before Gran's door all afternoon, then leaves a letter of apology on the step."
            },
            "narration": true
          },
          {
            "speaker": "player",
            "text": {
              "zh": "门没有开。暮铃说，等阿婆想好了，她再来。",
              "en": "The door stays shut. Luna will come again when Gran is ready."
            },
            "narration": true
          }
        ]
      }
    },
    {
      "id": "epilogue:E-03",
      "chapter": "epilogue",
      "title": {
        "zh": "第二把钥匙",
        "en": "The second key"
      },
      "previous": "epilogue:E-02",
      "lines": [
        {
          "speaker": "muling",
          "text": {
            "zh": "以后……我还能来这里吗？",
            "en": "Can I… still come here?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "想敲门就敲，也可以直接进来。",
            "en": "Knock if you like. Or just come in."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "那……我去拿罐头。",
            "en": "Then… I'll get the cans."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "（你摇了一下小铃。屋里的铃坠，回了一声。）你看，它一直知道是谁的。",
            "en": "(You ring the little bell once. Indoors, the pendant answers.) See? It always knew whose it was."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……是我们的。一直都是。",
            "en": "…It's ours. It always was."
          }
        }
      ],
      "requires": [
        "npc:second-garden-key"
      ],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue"
    }
  ],
  "side": [
    {
      "id": "postgame:letter-harbor",
      "region": "harbor",
      "operation": "postgame:repair-harbor"
    },
    {
      "id": "postgame:reunion-harbor",
      "region": "harbor",
      "operation": "postgame:meet-harbor"
    },
    {
      "id": "postgame:letter-forest",
      "region": "forest",
      "operation": "postgame:repair-forest"
    },
    {
      "id": "postgame:reunion-forest",
      "region": "forest",
      "operation": "postgame:meet-forest"
    },
    {
      "id": "postgame:letter-forge",
      "region": "forge",
      "operation": "postgame:repair-forge"
    },
    {
      "id": "postgame:reunion-forge",
      "region": "forge",
      "operation": "postgame:meet-forge"
    },
    {
      "id": "postgame:letter-sky",
      "region": "sky",
      "operation": "postgame:repair-sky"
    },
    {
      "id": "postgame:reunion-sky",
      "region": "sky",
      "operation": "postgame:meet-sky"
    },
    {
      "id": "postgame:letter-library",
      "region": "library",
      "operation": "postgame:repair-library"
    },
    {
      "id": "postgame:reunion-library",
      "region": "library",
      "operation": "postgame:meet-library"
    },
    {
      "id": "postgame:letter-starfall",
      "region": "starfall",
      "operation": "postgame:repair-starfall"
    },
    {
      "id": "postgame:reunion-starfall",
      "region": "starfall",
      "operation": "postgame:meet-starfall"
    },
    {
      "id": "postgame:ruins",
      "region": "starfall",
      "operation": "postgame:ruins-victory"
    }
  ],
  "ambient": [
    {
      "id": "muling:tea",
      "npc": "muling",
      "region": "garden",
      "after": "harbor:H-04",
      "before": "library:M-04",
      "operation": "ambient:brew-bitter-tea",
      "text": {
        "zh": "今天是你喜欢的口味。来，这罐给你。",
        "en": "It's your favorite flavor today. Here, this one's for you."
      },
      "action": "sip-tea"
    },
    {
      "id": "muling:map",
      "npc": "muling",
      "region": "harbor",
      "after": "harbor:H-01",
      "before": "library:M-04",
      "operation": "ambient:inspect-map",
      "text": {
        "zh": "……原来拿反了。下次换你领路。",
        "en": "…It was upside down. You lead next time."
      },
      "action": "check-map"
    },
    {
      "id": "muling:cooking",
      "npc": "muling",
      "region": "garden",
      "after": "forest:R-04",
      "before": "library:M-04",
      "operation": "ambient:share-cooked-meal",
      "text": {
        "zh": "……锅冒烟了。盖子，快。",
        "en": "…The pot's smoking. Lid. Quick."
      },
      "action": "burnt-meal"
    },
    {
      "id": "muling:bells",
      "npc": "muling",
      "region": "sky",
      "after": "sky:S-04",
      "before": "library:M-04",
      "operation": "ambient:repair-broken-bell",
      "text": {
        "zh": "铃锤没了。等找到合适的零件，咱们再修。",
        "en": "The clapper's gone. We'll mend it when we find the right part."
      },
      "action": "repair-bell"
    },
    {
      "id": "muling:accountability",
      "npc": "muling",
      "region": "garden",
      "after": "epilogue:E-03",
      "operation": "ambient:repair-garden-bell",
      "text": {
        "zh": "花园的铃坏了。我去问问大家，要不要一起修。",
        "en": "The garden bell's broken. I'll ask if anyone wants to help fix it."
      },
      "action": "ask-permission"
    },
    {
      "id": "jiedeng:maintain-lighthouse",
      "npc": "jiedeng",
      "region": "harbor",
      "after": "harbor:H-05",
      "operation": "ambient:maintain-lighthouse",
      "text": {
        "zh": "家家的门铃都好好的。栖蓝画的地图，现在全镇都在用。你呀，想去哪儿就去哪儿，记得回来看看。",
        "en": "Every doorbell in town rings true. And the whole town uses Skye's maps now. Go wherever you like, but come back and visit."
      },
      "action": "maintain-lighthouse"
    },
    {
      "id": "qilan:chart-harbor",
      "npc": "qilan",
      "region": "harbor",
      "after": "harbor:H-05",
      "operation": "ambient:chart-harbor",
      "text": {
        "zh": "地图又画好一段啦！下回走这条路就不怕迷路了。",
        "en": "Another stretch of the map is done! We won't get lost next time."
      },
      "action": "chart-harbor"
    },
    {
      "id": "yahe:plant-herbs",
      "npc": "yahe",
      "region": "forest",
      "after": "forest:R-04",
      "operation": "ambient:plant-herbs",
      "text": {
        "zh": "榆川现在天天来问我，哪片叶子叫什么。先看看水够不够，再种点薄荷吧。",
        "en": "Rowan comes by every day now to ask what each leaf is called. Let's check the water, then plant some mint."
      },
      "action": "plant-herbs"
    },
    {
      "id": "yuchuan:inspect-water",
      "npc": "yuchuan",
      "region": "forest",
      "after": "forest:R-04",
      "operation": "ambient:inspect-water",
      "text": {
        "zh": "水够啦，芽禾刚来瞧过。",
        "en": "Plenty of water. Fern just checked."
      },
      "action": "inspect-water"
    },
    {
      "id": "jinpo:test-safety",
      "npc": "jinpo",
      "region": "forge",
      "after": "forge:E-04",
      "operation": "ambient:test-safety",
      "text": {
        "zh": "小栗又想了个新花样，说要让影子转圈呢。哼，随他试。",
        "en": "Pip's got a new idea. Spinning shadows this time! Hmph. Let him try."
      },
      "action": "test-safety"
    },
    {
      "id": "xiaomao:assemble-part",
      "npc": "xiaomao",
      "region": "forge",
      "after": "forge:E-04",
      "operation": "ambient:assemble-part",
      "text": {
        "zh": "烬婆让我自己试了新灯架。你看，歪耳猫的影子能跳舞啦！",
        "en": "Ember let me try my new lantern frame. Look, the crooked-eared cat can dance!"
      },
      "action": "assemble-part"
    },
    {
      "id": "lingyu:prepare-flight",
      "npc": "lingyu",
      "region": "sky",
      "after": "sky:S-05",
      "operation": "ambient:prepare-flight",
      "text": {
        "zh": "远帆选路线，我负责检查风向。",
        "en": "Finn chooses the route. I'll check the wind."
      },
      "action": "prepare-flight"
    },
    {
      "id": "yuanfan:deliver-cargo",
      "npc": "yuanfan",
      "region": "sky",
      "after": "sky:S-05",
      "operation": "ambient:deliver-cargo",
      "text": {
        "zh": "这是我自己选的路线。你要一起飞吗？",
        "en": "I chose this route myself. Want to fly with me?"
      },
      "action": "deliver-cargo"
    },
    {
      "id": "moye:catalog-record",
      "npc": "moye",
      "region": "library",
      "after": "library:M-05",
      "operation": "ambient:catalog-record",
      "text": {
        "zh": "壁画随便看。想看柜子里的记录，先问问主人。",
        "en": "Enjoy the murals. Ask the owner before opening a cabinet."
      },
      "action": "catalog-record"
    },
    {
      "id": "baikan:verify-document",
      "npc": "baikan",
      "region": "library",
      "after": "library:M-05",
      "operation": "ambient:verify-document",
      "text": {
        "zh": "又找到一张旧图！这回得先比对一下原件。",
        "en": "Another old map! Better check it against the original first."
      },
      "action": "verify-document"
    },
    {
      "id": "xingya:align-observatory",
      "npc": "xingya",
      "region": "starfall",
      "after": "starfall:F-04",
      "operation": "ambient:align-observatory",
      "text": {
        "zh": "现在六地都能看见铃有没有响，不用我一个人守着了。",
        "en": "All six regions can check their bells now. I don't have to watch alone."
      },
      "action": "align-observatory"
    },
    {
      "id": "lichuan:guide-caravan",
      "npc": "lichuan",
      "region": "starfall",
      "after": "starfall:F-04",
      "operation": "ambient:guide-caravan",
      "text": {
        "zh": "下趟去风铃镇，有猫等我的信。一起走吗？",
        "en": "Next stop, Windchime. Someone's waiting for my letter. Coming?"
      },
      "action": "guide-caravan"
    }
  ],
  "openingPresentationVersion": 2,
  "fullCampaignPresentationVersion": 2,
  "openingRevision": "canon-1.2-player-first-opening",
  "runtimeRevision": "starbell-story-causality-v3",
  "eventTimingRevision": 1,
  "storyRevision": 3,
  "narrativeRevision": 6,
  "narrativeRevisedScenes": [
    "harbor:H-04",
    "forest:R-03",
    "forge:E-03",
    "sky:S-02",
    "starfall:F-02",
    "starfall:F-03",
    "starfall:F-04",
    "starfall:F-05",
    "finale:B-01",
    "finale:B-04",
    "epilogue:E-03"
  ],
  "narrativeRevisedScenes6": [
    "harbor:H-04",
    "forest:R-01",
    "forest:R-02",
    "forge:E-04",
    "sky:S-03",
    "library:M-04",
    "starfall:F-04",
    "starfall:F-05",
    "finale:B-01",
    "finale:B-02",
    "finale:B-04",
    "epilogue:E-02"
  ]
};
