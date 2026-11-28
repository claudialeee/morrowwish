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
        "zh": "白羽",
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
            "zh": "请问，你认识我吗？我在附近的花园醒来，什么都不记得了。",
            "en": "Excuse me, do you know me? I woke up in a garden nearby and can't remember a thing."
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "抱歉，我没见过你。哎，阿婆！您家在这边，怎么又往别处走？",
            "en": "Sorry, I haven't seen you before. Oh, Gran! Your home is this way. Where are you going?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "她也忘记了？",
            "en": "She's forgotten too?"
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "自从旧铃房的古铃不响了，镇上就开始有人忘事。檐灯正在那儿检查古铃。",
            "en": "Cats started forgetting things when the old bell fell silent. Alder is checking it in the bell house."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "我们去看看。也许能弄清楚发生了什么。",
            "en": "Let's take a look. Maybe we can find out what's happening."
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
      "lines": [
        {
          "speaker": "qilan",
          "text": {
            "zh": "旧铃房就在前面。我留在这里照看阿婆。",
            "en": "The bell house is just ahead. I'll stay with Gran."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "好，我们去找檐灯。",
            "en": "Okay, let's find Alder."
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
            "zh": "镇上的铃都是我修的。可这座古铃明明没坏，却怎么敲都不响。",
            "en": "I mend the town's bells, but this ancient one isn't broken. It just won't ring."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我还没碰它！刚才那两声，和花园里的小铃一样。",
            "en": "I haven’t touched it! Those two notes sound just like the little bell in the garden."
          }
        },
        {
          "speaker": "jiedeng",
          "text": {
            "zh": "我试了一整天，它都没响。你一靠近，它就自己响了……这可不是普通的巧合。",
            "en": "It hasn't made a sound all day. As soon as you came near, it rang on its own. That cannot be an ordinary coincidence."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "又是这两声……当心！铃边的黑雾聚起来了！",
            "en": "Those two notes again… Watch out! The mist is gathering around the bell!"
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
            "zh": "听，铃响了！",
            "en": "Listen. The bell is ringing!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "阿婆刚才走的是另一条路。",
            "en": "Gran was walking the other way before."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "走，我们去看看她。",
            "en": "Come on. Let's see how she's doing."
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
        "zh": "寻找失忆的原因",
        "en": "A clue to the forgetting"
      },
      "previous": "harbor:H-04",
      "lines": [
        {
          "speaker": "qilan",
          "text": {
            "zh": "阿婆到家了！",
            "en": "Gran's home!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "古铃为什么会对我有反应？我还是一点都想不起来。",
            "en": "Why did the bell respond to me? I still cannot remember anything."
          }
        },
        {
          "speaker": "jiedeng",
          "text": {
            "zh": "眠根林的古铃也传来过同样的两声短响。",
            "en": "The forest bell made those same two short notes."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "如果那里的古铃也认得我，说不定能找到原因。",
            "en": "If that bell recognizes me too, maybe we'll find out why."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "那就去看看吧。",
            "en": "Then let's go."
          }
        },
        {
          "speaker": "jiedeng",
          "text": {
            "zh": "沿镇北的小路走。这张地图拿着，森林里容易迷路。",
            "en": "Take the trail north of town. Bring this map; it's easy to get lost in the forest."
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "我也想去看看！我熟悉镇外的小路。",
            "en": "I'd love to come! I know the trails outside town."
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
            "zh": "太好了，终于遇见别的猫了！别踩那里，根桥刚转过去。",
            "en": "Finally, another cat! Don't step there; the root bridge just moved."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我们是来找榆川的。听说古铃出了问题？",
            "en": "We're looking for Rowan. We heard something happened to the bell."
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "他在森林深处。有只小猫掉进树根里了，我却够不着。",
            "en": "He's deeper in the forest. A kitten fell between the roots, and I can't reach it."
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "那片月叶能转动根桥。转到下面就能过去。",
            "en": "That moonleaf turns the root bridge. Move it down and we can cross."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，你帮我稳住那些树根。我去接小猫。",
            "en": "Luna, can you steady those roots? I'll get the kitten."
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
            "zh": "它一路跟在你们后面。来，小家伙。",
            "en": "It followed you all the way. Come here, little one."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "檐灯说这里的古铃也不响了。我们来看看。",
            "en": "Alder said your bell had fallen silent too. We came to investigate."
          }
        },
        {
          "speaker": "yuchuan",
          "text": {
            "zh": "自从它停了，这里的路就老是转回原处。铃在森林深处。",
            "en": "Ever since it stopped, these paths keep circling back. The bell is deeper in the forest."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "刚才那条路绕了回来。这次我们留意脚边的光。",
            "en": "That path brought us right back. Let's watch the lights by our paws."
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
            "zh": "总算到了。这里的路本来不是这样的吧？",
            "en": "We made it. The paths aren't normally like this, are they?"
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "当然不是！看，古铃就在前面。",
            "en": "Of course not! Look, the old bell is just ahead."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "让我靠近试试。如果跟镇上一样，黑雾就会现身。",
            "en": "Let me get closer. If it's like the town, the mist will come out."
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
            "zh": "看，小猫自己找到路了。",
            "en": "Look. The kitten knows the way now."
          }
        },
        {
          "speaker": "yuchuan",
          "text": {
            "zh": "桥稳了！前几天千灯城的灯匠也说那里出了怪事。",
            "en": "The bridge is steady again! A lantern maker from Lantern City said strange things were happening there too."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "风铃镇、眠根林、千灯城……为什么这么多地方同时出事？",
            "en": "Windchime Town, Rootsleep Forest, Lantern City… why are so many places affected?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "六座古铃都和中央星铃相连。以前……它们不是这样的。",
            "en": "All six ancient bells are linked to the Star Bell. They… weren't always like this."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我的失忆会不会也和星铃有关？我们去千灯城看看。",
            "en": "Could it have something to do with my memory? Let's investigate Lantern City."
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "带颗月叶种子回去吧！以后见面记得告诉我路上的故事。",
            "en": "Take a moonleaf seed! Tell me about your adventures next time."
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
            "zh": "快看！我做了只歪耳朵猫，它还会摇尾巴呢！",
            "en": "Look! I made a crooked-eared cat that can wag its tail!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "灯都不动了，它怎么还在跑？",
            "en": "The lamp stopped moving. Why is its shadow still running?"
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "又来了！这些旧影子把藏灯室和古铃的路都堵了。",
            "en": "Not again! Old shadows have blocked the lantern vault and the path to the bell."
          }
        },
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "我的三只影子猫也跑进去啦！",
            "en": "My three shadow cats ran in there too!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "别担心，我们去找它们。",
            "en": "Don't worry, we'll find them."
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
            "zh": "三只都找到了！谢谢你们！",
            "en": "We found all three! Thank you!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那边就是古铃吧？等等，黑雾又聚起来了。",
            "en": "That's the bell over there, right? Wait, the mist is gathering again."
          }
        },
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "好大的影子！我用灯照着它，你们小心！",
            "en": "What a huge shadow! I'll shine the light on it. Be careful!"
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
            "zh": "快看！灯已经停了，影子也不再自己乱跑了！",
            "en": "Look! The lamp is still, and the shadows have stopped running on their own!"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "小栗，多亏你帮忙照亮它。",
            "en": "Thanks for keeping the light on it, Pip."
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "古铃也重新响了，今晚终于可以安心过节了。",
            "en": "The bell is ringing again. Now we can enjoy the festival."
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
        "zh": "寻找当年的记录",
        "en": "Records of the old disaster"
      },
      "previous": "forge:E-03",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "那只歪耳朵的又探出头啦！",
            "en": "There goes the crooked-eared one again!"
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "很多年前也发生过这样的事。那时候连灯火节都停办了。",
            "en": "Something like this happened years ago. We even had to cancel the lantern festival."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那后来是怎么解决的？",
            "en": "How did it end?"
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "听说有只猫阻止了灾难。月镜书库保存着当年的记录，去那里查查吧。",
            "en": "I heard a cat stopped the disaster. The Moonmirror Library keeps records from those days."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "如果能找到当年的办法，说不定也能阻止这次灾难。",
            "en": "If we learn what worked then, maybe we can stop it this time."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "给你！这是那盏歪耳灯。下次迷路，就想想今天我们一起找影子的事。",
            "en": "Here! It's the crooked-ear lantern. If you ever get lost, remember the day we looked for shadows together."
          }
        },
        {
          "speaker": "xiaomao",
          "text": {
            "zh": "给你。你们照亮了它的家，它也能照亮你们的路。",
            "en": "Here. You lit up its home. Let it light your way, too."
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
            "zh": "去月镜书库？月门就在两座高岛中间。最近的风向有些古怪。",
            "en": "Going to Moonmirror Library? The moon gate is between those high islands, but the winds have been strange lately."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "真的非得飞过去吗？",
            "en": "Do we really have to fly there?"
          }
        },
        {
          "speaker": "lingyu",
          "text": {
            "zh": "先练习滑翔，再看看今天哪条风路安全。",
            "en": "Practice gliding first, then check which route is safe today."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "好。你们飞慢一点。",
            "en": "Okay. Just don't fly too fast."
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
            "zh": "月牙岩那边的风比较稳。",
            "en": "The wind near the crescent rock is steadier."
          }
        },
        {
          "speaker": "yuanfan",
          "text": {
            "zh": "月门就在后面！可云瀑挡住了路。古铃也在那里。",
            "en": "The moon gate is beyond it! The cloudfall blocks the way, and the bell is there too."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我们先飞到那边看看。",
            "en": "Let's fly over and see."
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
            "zh": "让远帆领飞",
            "en": "Let Finn lead"
          },
          "npc": "yuanfan",
          "method": "fast-courier"
        },
        {
          "id": "train",
          "label": {
            "zh": "让翎羽陪同飞行",
            "en": "Glide with Wren"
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
            "zh": "我们安全降落了！沿前面的石路往月门走。古铃旁还有一团回响挡着路。",
            "en": "We landed safely! Follow the stone path toward the moon gate. An echo is blocking the bell."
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
            "zh": "……让我先站稳一下。刚才你没松爪，我还以为又要失去……没事，谢谢你。",
            "en": "…Let me catch my breath. You didn't let go. For a moment I thought I'd lose… Never mind. Thank you."
          }
        },
        {
          "speaker": "lingyu",
          "afterOperations": [
            "battle:gale-guardian",
            "repair:sky",
            "melody:sky"
          ],
          "text": {
            "zh": "古铃已经恢复，风路安全了。先去观景台歇会儿吧。",
            "en": "The bell is restored and the wind route is safe. Rest at the lookout first."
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
        "zh": "留着的那杯茶",
        "en": "A cup for someone missing"
      },
      "previous": "sky:S-03",
      "lines": [
        {
          "speaker": "muling",
          "text": {
            "zh": "以前有只猫答应我，忙完就回花园喝茶。",
            "en": "A cat once promised to come home for tea when our work was done."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "另一只杯子是给它留的？",
            "en": "Is that why you brought two cups?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。一直都留着。",
            "en": "Yes. I always kept one ready."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那今天就一起喝杯茶吧。别让它空着了。",
            "en": "Then let's not leave it empty today."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……好。小心烫。",
            "en": "…Okay. Careful, it's hot."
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
            "zh": "陪她喝茶",
            "en": "Share some tea"
          }
        },
        {
          "id": "search",
          "npc": "muling",
          "method": "tea-search",
          "label": {
            "zh": "答应帮她找朋友",
            "en": "Offer to find her friend"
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
              "zh": "那我把两杯都喝掉，你明天就可以少泡一杯啦！",
              "en": "Then I'll drink both, and tomorrow you can make one less!"
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "噗……还是给我留一杯吧。",
              "en": "Pfft… leave me one, would you?"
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
              "zh": "好。小心烫。",
              "en": "Okay. Careful, it's hot."
            }
          }
        ],
        "search": [
          {
            "speaker": "player",
            "text": {
              "zh": "等找到解决灾难的办法，我们也帮你找找它吧。",
              "en": "Once we find a way to stop the disaster, let's look for your friend too."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "……好。",
              "en": "…Okay."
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
            "zh": "请问，书库有当年星铃灾难的记录吗？",
            "en": "Excuse me, does the library have records of the old Star Bell disaster?"
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "有呀。前些天也有只猫来查过，还问我怎么打开星铃的封印。",
            "en": "Yes. Someone came to read them recently and asked how to open the Star Bell's seal."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "封印？这次的灾难难道不是意外？",
            "en": "A seal? Could the new disaster be something other than an accident?"
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "进来吧，我带你们看记录。",
            "en": "Come inside. I'll show you the records."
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
            "zh": "欢迎！当年的记录在镜廊里面。",
            "en": "Welcome! The records from those days are in the mirror gallery."
          }
        },
        {
          "speaker": "moye",
          "text": {
            "zh": "这些镜子能保存过去发生的事。最近它们却总照出不该有的东西。",
            "en": "These mirrors preserve scenes from the past. Lately they've been showing things that shouldn't be there."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我们想知道上次灾难是怎么结束的。",
            "en": "We want to learn how the last disaster ended."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "沿镜廊往里走，小心别跟错了影子。",
            "en": "Follow the gallery, and be careful not to follow the wrong reflection."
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
            "zh": "刚才那两个暮铃一模一样！",
            "en": "Those two Lunas looked exactly alike!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我换了位置，你就转过来了。另一个却没动。",
            "en": "I moved, and you turned toward me. The other one didn't."
          }
        },
        {
          "speaker": "moye",
          "text": {
            "zh": "古铃在里面。小心，还有黑雾挡着它！",
            "en": "The bell is inside. Watch out, there's more mist blocking it!"
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "镜子恢复正常了！现在可以看看真正的旧记录。",
            "en": "The mirrors are back to normal! Now we can see the real records."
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
            "zh": "等等……画里的两只猫，是我们？",
            "en": "Wait… are those two cats us?"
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
            "zh": "你从一开始就认识我？",
            "en": "You've known me all along?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "以前我们一起守护星铃。",
            "en": "We used to look after the Star Bell together."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那我为什么什么都不记得？",
            "en": "Then why can't I remember anything?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "陨星击碎星铃后，黑雾里诞生了一只吞食记忆的怪物，叫噬忆兽。你用自己的记忆将它封在星铃里，大家才得救。",
            "en": "When the fallen star shattered the Star Bell, a beast that feeds on memories was born in the mist: the Memory Devourer. You sealed it inside with your own memories, saving everyone."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "所以古铃才会对我有反应？",
            "en": "So that's why the ancient bells respond to me?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "你的记忆还留在星铃里，所以古铃认得你。我一直在找让你回来的办法。可是……有件事我不敢告诉你。",
            "en": "Your memories are still inside the Star Bell. That's why the bells recognize you. I've been trying to bring you back. But there's something I was afraid to tell you."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我们去看借阅记录。",
            "en": "Let's look at the records."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "好。",
            "en": "Okay."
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
            "zh": "看看当年的记录",
            "en": "See the old records"
          }
        },
        {
          "id": "hurt",
          "npc": "muling",
          "method": "identity-hurt",
          "label": {
            "zh": "追问还有什么没说",
            "en": "Ask what else is hidden"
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
              "zh": "那就去看看。",
              "en": "Then let's look."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "嗯。",
              "en": "Okay."
            }
          }
        ],
        "hurt": [
          {
            "speaker": "player",
            "text": {
              "zh": "暮铃，还有什么是我不知道的？",
              "en": "Luna, what else haven't you told me?"
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "我会说清楚的。对不起。",
              "en": "I'll tell you. I'm sorry."
            }
          }
        ],
        "space": [
          {
            "speaker": "player",
            "text": {
              "zh": "让我自己待一会儿。等会儿再去看记录。",
              "en": "I need a moment alone. I'll look at the record in a bit."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "好，我在附近等你。",
              "en": "Okay. I'll wait nearby."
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
          "speaker": "baikan",
          "text": {
            "zh": "暮铃，借阅印记和你的铃坠一样。日志上的日期也对上了。",
            "en": "Luna, the borrowing mark matches your pendant. The dates in the log match too."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你的铃坠……能让我看看吗？",
            "en": "Your pendant… may I see it?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "是我打开了封印。我以为只开一条缝就能救你。可噬忆兽的黑雾也逃了出来，沿着六座古铃蔓延。",
            "en": "I opened the seal. I thought a tiny opening would bring you back. But the Devourer's mist escaped too, spreading through the six bells."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "所以那些失忆的猫……",
            "en": "So all those cats who lost their memories…"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "是我害他们忘了家人。我看到阿婆找不到家，就知道我闯了祸……可我还是不敢告诉你。",
            "en": "I'm the reason they forgot their families. When I saw Gran unable to find her home, I knew what I'd done… and I was still afraid to tell you."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你还查了什么？",
            "en": "What else did you look up?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "旧记录说，如果再收集足够多的记忆，星铃就能重新封住回响，也能释放你留下的记忆。可那些记忆必须来自别的猫。",
            "en": "The old records say enough new memories could reseal the echoes and release the memories you left behind. But those new memories would have to come from other cats."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那我们认识的朋友，都会忘记自己的过去？",
            "en": "Then our friends would forget their own pasts?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我不能让你替大家做这个决定。",
            "en": "You can't make that decision for everyone."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……我知道。",
            "en": "…I know."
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
            "zh": "不能替大家决定",
            "en": "No one can decide for everyone"
          },
          "npc": "muling",
          "method": "anger"
        },
        {
          "id": "distance",
          "label": {
            "zh": "我现在不想谈这个",
            "en": "I need some space"
          },
          "npc": "muling",
          "method": "distance"
        },
        {
          "id": "understand",
          "label": {
            "zh": "别人也有想念的人",
            "en": "Other cats have loved ones too"
          },
          "npc": "muling",
          "method": "understand"
        }
      ],
      "lineGate": [
        "explore:routing-record"
      ],
      "choiceTiming": "afterDialogue",
      "choiceAt": 8,
      "choiceResponses": {
        "anger": [
          {
            "speaker": "player",
            "text": {
              "zh": "暮铃，我不能接受你替大家做这个决定。",
              "en": "Luna, you can't make that choice for everyone."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "对不起。我没有资格这么做。",
              "en": "I'm sorry. It wasn't my choice to make."
            }
          }
        ],
        "distance": [
          {
            "speaker": "player",
            "text": {
              "zh": "我现在不想谈这个。先想办法救大家。",
              "en": "I don't want to talk about this right now. Let's find a way to help everyone."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "好。我们再看看当年的记录。",
              "en": "Okay. Let's look at the old records."
            }
          }
        ],
        "understand": [
          {
            "speaker": "player",
            "text": {
              "zh": "我知道你很想我回来，但别的猫也有想念的人啊。",
              "en": "I know you wanted me back. But other cats have loved ones too."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "……我知道。对不起。",
              "en": "…I know. I'm sorry."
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
            "zh": "还有另一个办法。每座恢复的古铃都能压制一部分回响。六座一起响，就有机会消灭源头，不必拿走任何猫的记忆。",
            "en": "There's another way. Each restored bell holds back some of the echoes. If all six ring together, we may destroy the source without taking anyone's memories."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "只剩星坠原的古铃了。中央星铃也在那里。",
            "en": "Only the bell in Starfall Expanse remains. The Star Bell is there too."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那我们一起去，彻底解决它。",
            "en": "Then let's go together and end this."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "我怕来不及。你现在记得的事，会不会也像从前一样，一点点消失？",
            "en": "I'm afraid we'll be too late. What if the things you remember now disappear, one by one, just like before?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……好。我答应你，先试六座古铃的办法。不用别人的记忆。",
            "en": "…Okay. I promise we'll try the six bells first. No one else's memories."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "走吧。还有一座古铃在等我们。",
            "en": "Come on. One more bell is waiting for us."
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
            "zh": "去遗迹的石路断了。那些星石只有发光时才站得稳。先找星芽，她知道怎样过去。",
            "en": "The stone path to the ruins is broken. Only glowing star stones are safe. Find Nova; she knows the way across."
          }
        },
        {
          "speaker": "xingya",
          "text": {
            "zh": "我在遗迹里保存了当年的记录。沿着相连的发光星石跳过去，就能到达对岸。",
            "en": "I've kept the old records in the ruins. Follow the connected glowing stones to reach the far bank."
          },
          "afterOperations": [
            "npc:central-dispute"
          ]
        },
        {
          "speaker": "player",
          "text": {
            "zh": "明白了。我们先踏过星石，查清当年的事，再去最后一座古铃。",
            "en": "Got it. We'll cross the stones, learn what happened, then find the last bell."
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
        "zh": "星铃破碎的那一天",
        "en": "The day the bell broke"
      },
      "previous": "starfall:F-01",
      "lines": [
        {
          "speaker": "muling",
          "text": {
            "zh": "再等等！也许还有别的办法！",
            "en": "Wait! There might be another way!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "回响已经蔓延，大家连家人都认不出来了。来不及了。",
            "en": "The echoes have spread. Cats can't even recognize their families. There's no time."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "你别一个人进去！",
            "en": "Don't go in alone!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "先用我的记忆把回响封住。这样大家就安全了。",
            "en": "I'll use my memories to seal the echoes. That will keep everyone safe."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "你答应我，一定要回来。",
            "en": "Promise me you'll come back."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "好。记得给我留杯茶。",
            "en": "I promise. Save me a cup of tea."
          }
        }
      ],
      "requires": [
        "explore:catastrophe-record",
        "cinematic:starfall-memory"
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
            "zh": "看，最后一座古铃就在遗迹后面。",
            "en": "Look. The last bell is beyond the ruins."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我看见了当年的记录。那时我没有别的办法。",
            "en": "I saw what happened back then. I had no other choice."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "可现在我们已经恢复了五座古铃。最后一座就在这里。",
            "en": "But now we've restored five bells. The last one is right here."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "好。可如果你觉得哪里不对，一定要告诉我。不要再一个人撑着。",
            "en": "Okay. But if anything feels wrong, tell me. Don't try to carry it alone again."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "前面还有守卫。我们一起去，不会再让任何一只猫独自留下。",
            "en": "There's a guardian ahead. We'll face it together. No one gets left behind this time."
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
            "zh": "六座古铃都在响了！不过中央星铃里的回响还没有消失。我们得尽快过去。",
            "en": "All six bells are ringing! But the echoes inside the Star Bell are still there. We need to get there quickly."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那就去中央星铃。咦……我刚才想说什么来着？没事，我们一起走。",
            "en": "Then let's go to the Star Bell. Wait… what was I about to say? Never mind. Let's go together."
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
        "zh": "古铃之后",
        "en": "After the ancient bell"
      },
      "previous": "starfall:F-04",
      "lines": [
        {
          "speaker": "player",
          "text": {
            "zh": "咦……这盏歪耳灯是谁送我的？我记得我们一起找过影子，可那只小猫的脸……想不起来了。",
            "en": "Wait… who gave me this crooked-ear lantern? I remember looking for shadows together, but that kitten's face… I can't remember it."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "是小栗！连这几天的记忆也开始消失了……上次你就是这样，一点点忘了我，最后连自己都不认识。",
            "en": "It was Pip! You're losing even these new memories… Last time it happened just like this. You forgot me little by little, until you didn't even know yourself."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "六座铃已经响了，可你还在忘事。我怕赶不及……旧记录说，把别的记忆送进星铃就能换回你的。我知道这不对，可我不能再失去你了。对不起。",
            "en": "All six bells are ringing, but you're still forgetting. I'm scared we won't make it… The records say I can trade other memories for yours. I know it's wrong, but I can't lose you again. I'm sorry."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，等等！我忘了小栗的脸，可我还记得我们帮过她。别把他们的记忆拿走！我们还有机会一起阻止回响！",
            "en": "Luna, wait! I've forgotten Pip's face, but I remember helping her. Don't take their memories! We still have a chance to stop the echoes together!"
          }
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
          "speaker": "muling",
          "text": {
            "zh": "别过来！我已经打开了通往星铃的旧线路。只要再收集足够多的记忆，就能换回你的。",
            "en": "Stay back! I've opened the old routes into the Star Bell. If I gather enough memories, I can bring yours back."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你看着我。阿婆会再忘掉自己的家，小栗也会忘了她的影子猫。我们一路帮过的朋友，都要为这个决定付出代价。",
            "en": "Look at me. Gran will forget her home again. Pip will forget her shadow cats. All the friends we helped will pay for this decision."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "我知道！可刚才你又忘了小栗。我害怕一转身，你就连我是谁都不记得了！",
            "en": "I know! But you just forgot Pip. I'm terrified that if I turn around, you won't even remember who I am!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我就在这里！我们一起救过小猫、找过影子，还约好回家喝茶。即使忘了过去，这些也是我们的回忆。我要切断这三道记忆锁，你来关闭仪式，好吗？",
            "en": "I'm right here! We rescued a kitten, found the shadows, and promised to have tea at home. Even without the past, those memories are ours. I'll break the three locks. Will you stop the ritual?"
          }
        }
      ],
      "requires": [
        "battle:inward-gates"
      ],
      "choices": [],
      "lineGate": [],
      "choiceTiming": "afterDialogue",
      "orderedRequires": true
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
          "speaker": "muling",
          "text": {
            "zh": "你刚才又敲出了我们的两声暗号。我才明白，我一直想找回从前的你，却差点伤害了现在的你。",
            "en": "You just rang our two-note signal again. I finally understood: I was trying to bring back the old you, and almost hurt the you standing here now."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "还记得小栗的歪耳灯、林子里的小猫，还有那杯茶吗？我们可以创造更多这样的回忆。",
            "en": "Remember Pip's crooked-ear lantern, the kitten in the forest, and that cup of tea? We can make more memories like those."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯……对不起。我已经关掉抽取记忆的线路。再也不会替你、替大家做这种决定了。",
            "en": "Yes… I'm sorry. I've shut down the memory extraction. I'll never make that choice for you or anyone else again."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "看！噬忆兽出来了。它用吞走的记忆制造假影，还给自己筑了两层护盾。六座古铃能破掉它的防护。",
            "en": "Look! The Memory Devourer has emerged. It uses stolen memories to make copies and has built two shields. The six bells can break its protection."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "我们靠近发光的铃圈，打破护盾，再让古铃一起响。最后一起打败它，把大家的记忆还回去！",
            "en": "Let's step into the glowing bell circle, break each shield, and ring the bells together. Then we'll defeat it and return everyone's memories!"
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
      "id": "finale:B-03",
      "chapter": "finale",
      "title": {
        "zh": "击败噬忆兽",
        "en": "Defeat the Memory Devourer"
      },
      "previous": "finale:B-02",
      "lines": [
        {
          "speaker": "xingya",
          "text": {
            "zh": "六座古铃都还亮着！噬忆兽消失了，黑雾也散开了！",
            "en": "All six bells are shining! The Memory Devourer is gone, and the mist has cleared!"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "星铃终于恢复了……封印可以解开了。",
            "en": "The Star Bell is restored at last… the seal can open now."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "大家的记忆都保住了。",
            "en": "Everyone's memories are safe."
          }
        }
      ],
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
          "speaker": "muling",
          "text": {
            "zh": "你……想起来了吗？",
            "en": "Do you… remember?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "想起来了。那时候的，还有我们后来一起经历的。",
            "en": "Yes. Back then, and everything since."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "那你还愿意和我一起回家吗？",
            "en": "Will you still come home with me?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "走吧。还有两杯茶等着我们。",
            "en": "Let's go. Two cups of tea are waiting for us."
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
            "zh": "檐灯爷爷，我得跟您说件事。是我松开了星铃的锁，害阿婆忘了回家的路。对不起。",
            "en": "Alder, I need to tell you something. I loosened the Star Bell's lock. That's why Gran forgot her way home. I'm sorry."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "她家门铃还坏着。我能去帮她修吗？",
            "en": "Her doorbell's still broken. May I go fix it?"
          }
        },
        {
          "speaker": "jiedeng",
          "text": {
            "zh": "你自己去跟她说吧。她愿意，你就帮她。别替她拿主意。",
            "en": "Go tell her yourself. Help if she wants you to. Don't decide for her."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。我会跟她说清楚，也会去问问其他受影响的猫。",
            "en": "I will. I'll tell her what happened, and speak with the other cats who were hurt too."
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
              "zh": "谢谢。我去找阿婆。",
              "en": "Thank you. I'll go find Gran."
            }
          }
        ],
        "help": [
          {
            "speaker": "player",
            "text": {
              "zh": "我可以帮你递工具。",
              "en": "I can help with the tools."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "好。阿婆那边我自己去说。",
              "en": "Thanks. I'll talk to Gran myself."
            }
          }
        ],
        "space": [
          {
            "speaker": "player",
            "text": {
              "zh": "先让阿婆歇一会儿吧。",
              "en": "Let's give Gran a little time."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "嗯。等她愿意了，我再去。",
              "en": "Okay. I'll wait until she's ready."
            }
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
            "zh": "你想敲门就敲，也可以直接进来。",
            "en": "You can knock, if you want. Or you can just come in."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "那……我把茶壶拿来。",
            "en": "Then… I'll put the kettle on."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "等等，多准备几杯吧。朋友们快到了。",
            "en": "Wait, make a few more. Our friends will be here soon."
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
        "zh": "今天的茶有点苦。来，给你块蜂蜜饼。",
        "en": "The tea's a bit bitter today. Here, have a honey biscuit."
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
        "zh": "好啦，地图转个方向就对了！下次换你领路。",
        "en": "There we go! The map was upside down. You can lead next time!"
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
        "zh": "糟了！锅冒烟了！快把盖子拿来。",
        "en": "Oh no, the pot's smoking! Quick, grab the lid."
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
        "zh": "铃舌没了。等找到合适的零件，咱们再修。",
        "en": "The clapper's gone. Let's fix it when we find a replacement."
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
        "zh": "家铃都好好的。你呀，想去哪儿就去哪儿，记得回来看看。",
        "en": "The house bells are fine. Go wherever you like, but come visit."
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
        "zh": "先看看水够不够，再种点薄荷吧。",
        "en": "Let's check the water, then plant some mint."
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
        "zh": "小栗又想了个新花样，说要让影子转圈呢。",
        "en": "Pip's got a new idea. Spinning shadows this time!"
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
  "storyRevision": 3
};
