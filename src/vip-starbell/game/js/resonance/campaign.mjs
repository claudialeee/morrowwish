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
          "speaker": "player",
          "text": {
            "zh": "阿婆也……忘了回家的路？",
            "en": "Gran's forgotten… her way home too?"
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "古铃一停，镇上的猫就开始忘回家的路。檐灯在旧铃房查着呢。",
            "en": "Ever since the old bell stopped, cats here keep forgetting the way home. Alder's checking it in the bell house."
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
            "zh": "旧铃房就在前面。我先陪着阿婆，别让她又走丢了。",
            "en": "The bell house is just ahead. I'll stay with Gran so she doesn't wander off again."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "好，我们去找檐灯。",
            "en": "Okay. Let's go find Alder."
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
            "zh": "铃不会撒谎，会撒谎的是敲铃的。可这口古铃没裂没锈，就是不肯响。",
            "en": "Bells don't lie. The ones ringing them might. But this one isn't cracked or rusted. It just won't ring."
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
            "zh": "我敲了一整天，它一声不吭。你一进门，它自己就应了。这铃认得你。",
            "en": "I struck it all day and got nothing. You walk in and it answers on its own. This bell knows you."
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
            "zh": "你怎么知道要等它响完再答？",
            "en": "How did you know to wait for it to finish before answering?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……猜的。修铃的猫，耳朵好。",
            "en": "…A guess. Bell-menders have good ears."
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
        "zh": "小铃往北颤",
        "en": "The bell trembles north"
      },
      "previous": "harbor:H-04",
      "lines": [
        {
          "speaker": "qilan",
          "text": {
            "zh": "阿婆到家啦！我把她回家的路画下来了：左转三次，看见风铃就到！",
            "en": "Gran's home! I drew her way back: three lefts, then look for the chimes!"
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
            "zh": "你的小铃在往北颤——眠根林的古铃在叫它。潮音洞里，还有东西在学铃声。",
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
            "zh": "地图拿着，林子里容易迷路。阿婆门铃的铃舌也被雾卷走了，我慢慢找。",
            "en": "Take this map. It's easy to get lost in the woods. The mist took the tongue of Gran's doorbell too. I'll keep looking."
          }
        },
        {
          "speaker": "qilan",
          "text": {
            "zh": "我也去！路我来画——这回保证不绕。大概。",
            "en": "I'm coming too! I'll draw the road. No wrong turns this time. Probably."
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
            "zh": "终于有别的猫来啦！别踩那儿——小苔今天心情不好，根桥也刚转过去。",
            "en": "Finally, another cat! Don't step there. Mossy's in a mood, and the root bridge just moved."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我们来找榆川。听说这儿的古铃也出事了？",
            "en": "We're looking for Rowan. Is it true your bell's in trouble too?"
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "古铃一停，根桥就乱长。榆川在林子深处。先帮帮那只卡在根丛里的小猫吧！",
            "en": "Since the bell stopped, the root bridges grow every which way. Rowan's deeper in. But first, help that kitten stuck in the roots!"
          }
        },
        {
          "speaker": "yahe",
          "text": {
            "zh": "那片月叶能转根桥，我叫它转转。转到下面就能过去。",
            "en": "That moonleaf turns the bridge. I call it Twirly. Turn it down and you can cross."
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
            "zh": "谢谢。……小家伙，没事了。",
            "en": "Thanks. …There, little one. You're safe."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "檐灯说这儿的古铃也不响了，我们来看看。",
            "en": "Alder said your bell went quiet too. We came to look."
          }
        },
        {
          "speaker": "yuchuan",
          "text": {
            "zh": "路会转，根不会。可古铃一停，连根都忘了往哪儿长。铃在林子最深处。",
            "en": "Paths turn. Roots don't. But since the bell stopped, even the roots forget which way to grow. The bell's at the heart of the forest."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……要是又走散了，就摇一下。我听得见。",
            "en": "…If we get separated again, ring once. I'll hear it."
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
            "zh": "当然不是！快看，古铃就在前面。",
            "en": "Of course not! Look, the bell's right ahead."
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
            "zh": "桥稳了。……你的铃又在颤，朝着千灯城。",
            "en": "The bridge is steady. …Your bell's trembling again, toward Lantern City."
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
            "zh": "六座古铃都连着中央星铃。七年前它们一呼一应，从没——……没什么。",
            "en": "All six ancient bells are tied to the Star Bell. Seven years ago they called and answered without ever… never mind."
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
            "zh": "带颗月叶种子走吧！它叫小圆。下次来，讲讲路上的故事给它听！",
            "en": "Take a moonleaf seed! Her name's Roundie. Next time, tell her stories from the road!"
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
            "zh": "快看快看！我做的歪耳朵猫，它摇尾巴最好看！",
            "en": "Look, look! I made a crooked-eared cat, and its tail-wag is the best!"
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
            "zh": "哼。七年前也这样。藏灯室门口全是影子，古铃那边根本过不去！",
            "en": "Hmph. Same as seven years ago. The vault door's swarming with shadows. Nobody can get near the bell!"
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
            "zh": "别急，我们去把它们找回来。",
            "en": "Don't worry. We'll bring them back."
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
            "zh": "三只都找到啦！谢谢谢谢！",
            "en": "All three found! Thank you, thank you!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那边就是古铃吧？……等等，黑雾又聚过来了。",
            "en": "That's the bell over there, right? …Wait, the mist is gathering again."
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
            "zh": "快看快看！影子不乱跑啦！",
            "en": "Look, look! The shadows have stopped running!"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……小栗，多亏你照着它。",
            "en": "…Pip, it's thanks to your light."
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "古铃又响了。哼，今晚的灯火节，总算办得成了。",
            "en": "The bell's ringing again. Hmph. Tonight's lantern festival can finally go ahead."
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "当年有只猫提着一盏铃一样亮的灯，把影子全叫了回来。我记得那光，记不得那张脸。",
            "en": "Back then, a cat carried a lamp as bright as a bell and called every shadow home. I remember the light. Not the face."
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
            "zh": "那只歪耳朵的又探出头啦！",
            "en": "There's the crooked-eared one again!"
          }
        },
        {
          "speaker": "jinpo",
          "text": {
            "zh": "七年前也是这样，影子满城乱跑，连灯火节都停了。",
            "en": "Seven years ago it was the same. Shadows all over the city. Even the festival was called off."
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
            "zh": "那只提灯的猫离城前，在月镜书库借过书。借阅簿上该有名字。",
            "en": "Before that lamp-carrying cat left the city, they borrowed a book from the Moonmirror Library. The ledger should have a name."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那只猫当年是怎么做到的？找到了，这次就有救。",
            "en": "How did that cat do it back then? If we find out, we can save everyone this time."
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
            "zh": "送你们！歪的才好认呀，看见它，就会想起我！",
            "en": "It's for you! Crooked ones are easy to spot. When you see it, you'll think of me!"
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
            "zh": "两座岛之间没有桥，只能滑翔。先练习一下，我会带你们走今天安全的风路。",
            "en": "There's no bridge between the islands, so we have to glide. Practice first; I'll show you today's safe wind route."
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
            "zh": "……我还在发抖。刚才听见你摇铃，我就知道你还在。谢谢你没有丢下我。",
            "en": "…I'm still shaking. When I heard your bell, I knew you were still there. Thank you for not leaving me."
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
        "zh": "留给你的那罐罐罐",
        "en": "A can saved for someone"
      },
      "previous": "sky:S-03",
      "lines": [
        {
          "speaker": "muling",
          "text": {
            "zh": "以前有只猫答应我，忙完就回花园一起吃罐罐。",
            "en": "A cat once promised to come home and share some canned fish when our work was done."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "另一罐是给它留的？",
            "en": "Is that why you brought two cans?"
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
            "zh": "那今天就一起吃罐罐吧。别让你一个猫等着。",
            "en": "Then let's share them today. You don't have to wait alone."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……好。你先挑喜欢的。",
            "en": "…Okay. Pick whichever you like."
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
            "zh": "陪她吃罐罐",
            "en": "Share some canned fish"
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
              "zh": "那我把两罐都吃掉，你明天就可以少带一罐啦！",
              "en": "Then I'll eat both, and tomorrow you'll only have to bring one!"
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "噗……还是给我留一罐吧。",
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
              "zh": "好。慢慢吃。",
              "en": "Okay. Take your time."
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
            "zh": "我也不确定。书库里留着当年的记录和借阅簿，进去看看吧。",
            "en": "I'm not sure either. The library keeps the old records and the borrowing ledger. Let's look inside."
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
            "zh": "镜中那个假影不会回应铃声。里面还有黑雾，堵住了古铃和档案室的路。",
            "en": "The false image in the mirror didn't answer the bell. There's still mist inside, blocking the bell and the archive."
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
            "zh": "暮铃！画里的两只猫……是我们吗？",
            "en": "Luna! The two cats in this painting… are they us?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。以前我们一起守护星铃，晚上就回花园吃罐罐。",
            "en": "Yes. We used to look after the Star Bell together and share canned fish in the garden every evening."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那我怎么什么都不记得了？",
            "en": "Then why can't I remember any of it?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "那天陨星砸碎了星铃，六座古铃也全坏了。黑雾里跑出来一只噬忆兽，到处吞食记忆。",
            "en": "A fallen star shattered the Star Bell and damaged all six ancient bells. The Memory Devourer emerged from the mist and began swallowing memories."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "本来，六座古铃一起响就能对付它。可当时黑雾已经涌进城镇，根本来不及修铃。",
            "en": "Normally, the six bells ringing together could stop it. But the mist had already reached the towns. There was no time to restore them."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "你只好把自己的记忆封进星铃，困住了噬忆兽。临走前还说，要我给你留一罐最喜欢的罐罐……",
            "en": "You sealed your own memories inside the Star Bell to trap the Devourer. Before you left, you asked me to save you a can of your favorite fish…"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "原来那罐罐罐，是给我留的呀。可是，我怎么从星铃里出来的？我的记忆为什么没回来？",
            "en": "So that can was waiting for me. But how did I get out of the Star Bell? Why didn't my memories come back?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "你的记忆还在星铃里。我们去看看书库的记录吧。",
            "en": "Your memories are still inside the Star Bell. Let's look at the library records."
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
            "zh": "想知道更多关于星铃的事",
            "en": "Learn more about the Star Bell"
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
              "zh": "也许记录里有我回来的线索。",
              "en": "Maybe the records have a clue about how I came back."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "嗯，去看看吧。",
              "en": "Mm. Let's look."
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
            "zh": "暮铃，你终于又来啦！你上次在这里一待就是好多天，连古铃旧谱都翻了个遍。",
            "en": "Luna, you're back! Last time you spent days here, reading every old book about the bells."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "原来你早就在找我的记忆了。",
            "en": "So you've been looking for my memories all this time."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。我想让你记起以前的事。",
            "en": "Yes. I wanted you to remember our life before."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "奇怪……日志说，我回来的那天，六地又出现了黑雾。为什么偏偏是那一天呢？",
            "en": "Strange… The log says the mist returned to all six regions on the day I came back. Why that very day?"
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "那天星铃的封印松动了。你的记忆应该还留在里面。",
            "en": "The Star Bell's seal loosened that day. Your memories should still be inside."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "难怪我能唤醒古铃，却什么都不记得。可是封印为什么会松动呢？",
            "en": "No wonder I can awaken the bells but can't remember anything. But why did the seal loosen?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "先把最后一座古铃修好吧。等到了中央星铃，我们就能找到答案了。",
            "en": "Let's restore the last bell first. Once we reach the Star Bell, we'll find the answer."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "好！先帮大家把记忆找回来。",
            "en": "Okay! Let's help everyone get their memories back first."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我们去找墨页吧。",
            "en": "Let's find Quill."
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
        "explore:routing-record"
      ],
      "choices": [
        {
          "id": "anger",
          "label": {
            "zh": "先帮助大家",
            "en": "Help everyone first"
          },
          "npc": "muling",
          "method": "anger"
        },
        {
          "id": "distance",
          "label": {
            "zh": "再想想这些线索",
            "en": "Think about the clues"
          },
          "npc": "muling",
          "method": "distance"
        },
        {
          "id": "understand",
          "label": {
            "zh": "谢谢暮铃一直陪伴",
            "en": "Thank Luna for being here"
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
              "zh": "只剩一座古铃了，我们加油！",
              "en": "Just one bell left. We can do it!"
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
        "distance": [
          {
            "speaker": "player",
            "text": {
              "zh": "我想再理一理这些线索。",
              "en": "I want to think these clues over."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "好，我等你。",
              "en": "Okay. I'll wait for you."
            }
          }
        ],
        "understand": [
          {
            "speaker": "player",
            "text": {
              "zh": "谢谢你一直陪我。",
              "en": "Thank you for staying with me."
            }
          },
          {
            "speaker": "muling",
            "text": {
              "zh": "……我也很高兴能和你一起走。",
              "en": "…I'm happy to be here with you, too."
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
            "zh": "好消息！五座古铃都恢复了。那些地方的猫也慢慢想起了自己的家。",
            "en": "Good news! Five ancient bells are restored, and the cats in those places are remembering their homes."
          }
        },
        {
          "speaker": "moye",
          "text": {
            "zh": "只剩最后一座。六座都响起来，就能打开通往中央星铃的路。",
            "en": "Only one bell remains. When all six ring, the way to the Star Bell will open."
          }
        },
        {
          "speaker": "baikan",
          "text": {
            "zh": "最后一座就在星坠原。",
            "en": "The last bell is in Starfall."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "太好了！暮铃，我们再帮最后一个地方。",
            "en": "Great! Luna, let's help one last place."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……嗯。就差最后一座了。",
            "en": "…Yes. Just one more."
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
            "zh": "前面通往天文台的石路断了。星芽在断桥边研究星石，你们去问问她吧。",
            "en": "The path to the observatory is broken. Nova is studying the star stones by the gap. Go ask her how to cross."
          }
        },
        {
          "speaker": "xingya",
          "text": {
            "zh": "你们来得正好！点击亮着金色光圈的相邻星石就能跳过去。上方路线更短，下方可以看看旧路标。不用等，跟着亮光就能到天文台啦！",
            "en": "Perfect timing! Tap a nearby stone with a golden ring to jump. The upper route is shorter, and the lower route has an old marker. No need to wait—follow the light to the observatory!"
          },
          "afterOperations": [
            "npc:central-dispute"
          ]
        },
        {
          "speaker": "player",
          "text": {
            "zh": "明白了！暮铃，跟紧我，我们一起过桥。",
            "en": "Got it! Luna, stay close. Let's cross together."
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
            "zh": "找到了！从天文台往前走，星蚀幻灵后面就是最后一座古铃。",
            "en": "Found it! Beyond the observatory, the last bell is behind the Eclipse Wraith."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "我们去把它唤醒！",
            "en": "Let's wake it up!"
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
            "zh": "看，就在那里！小心前面的星蚀幻灵。",
            "en": "Look, there it is! Watch out for the Eclipse Wraith."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，准备好了没？我们一起上！",
            "en": "Luna, ready? Let's do this together!"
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
            "zh": "六座古铃终于都响了！现在可以去中央星铃了。",
            "en": "All six ancient bells are finally ringing! Now you can reach the Star Bell."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "太好了！暮铃，我们走吧。",
            "en": "Wonderful! Come on, Luna."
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
            "zh": "咦，这盏歪耳灯是谁送我的？怎么想不起来了……",
            "en": "Wait, who gave me this crooked-ear lantern? I can't remember…"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "是小栗呀！……不行，不能再等了。你在这里等我！",
            "en": "Pip! …No, I can't wait any longer. Stay here!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃！你的笔记掉了……这是什么？",
            "en": "Luna! You dropped your notebook… What's this?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "‘修复六座古铃，再敲响中央星铃，便可启动记忆交换。以六地猫咪的记忆，换回封印中的记忆。’",
            "en": "'Restore the six ancient bells, then ring the central Star Bell to begin the exchange. Trade the memories of the cats in all six regions for the memories in the seal.'"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "难道暮铃一直在准备这个？不行！我得赶紧去阻止她！",
            "en": "Has Luna been preparing this all along? No! I have to stop her!"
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
          "speaker": "player",
          "text": {
            "zh": "暮铃！停下！我看到你的笔记了。你真的要拿大家的记忆换我的？",
            "en": "Luna! Stop! I found your notebook. Are you really going to trade everyone's memories for mine?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……是。只要完成交换，你就能彻底回来了。",
            "en": "…Yes. Once the exchange is complete, I'll have you back at last."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "所以封印也是你打开的？",
            "en": "So you're the one who opened the seal?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "是我。那时我已经查遍了旧谱，知道打开封印能让你回来，可你的记忆是封印的一部分，不能一起带走。黑雾也会逃出去。",
            "en": "I did. I'd read every old book. I knew opening the seal would bring you back, but your memories were part of the seal, so they would stay behind. I knew the mist would escape, too."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "你明明知道会让大家失忆，还是打开了它？",
            "en": "You knew everyone could lose their memories, and you opened it anyway?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……我太想你回来了。旧谱里有两个办法，都需要六座古铃。用大家的记忆替换封印，就能找回你的记忆；或者打败噬忆兽，可你的记忆可能永远消失。",
            "en": "…I wanted you back so badly. The old books described two ways, both requiring six bells. Replace your memories in the seal with everyone else's and get yours back, or defeat the Devourer and risk losing your memories forever."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "所以从风铃镇开始，你就一直带我去修古铃，是为了准备这场交换？",
            "en": "So from Windchime Town onward, you've been taking me to restore the bells to prepare for this exchange?"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "嗯。我知道大家会失去什么。可我不敢赌你的记忆……刚才你连小栗都忘了，我不能再失去你一次。",
            "en": "Yes. I knew what everyone would lose. But I couldn't gamble with your memories… You just forgot Pip. I can't lose you again."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，就算我什么都没想起来，这一路和你在一起也很开心呀。我们已经重新成为朋友了，不是吗？",
            "en": "Luna, even without remembering anything, I've been happy with you on this journey. We've become friends all over again, haven't we?"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "现在六座古铃都修好了，我们完全可以试着打败噬忆兽。不用牺牲任何猫的记忆。",
            "en": "All six bells are restored now. We can try to defeat the Devourer without sacrificing anyone's memories."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "可万一……你又忘了我呢？不行，我不能再冒这个险了！",
            "en": "But what if… you forget me again? No. I can't risk that!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "暮铃，别敲星铃！交换一旦完成，大家的记忆就会被夺走！",
            "en": "Luna, don't ring the Star Bell! Once the exchange is complete, everyone will lose their memories!"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "星铃已经开始回应了……铃光会护住我，直到交换完成。",
            "en": "The Star Bell is already answering… Its light will shield me until the exchange is complete."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "那我就打破这层护盾，打断施法！暮铃，我不想伤害你，只想阻止交换。",
            "en": "Then I'll break the shield and interrupt the spell! Luna, I don't want to hurt you. I only want to stop the exchange."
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
          "speaker": "player",
          "text": {
            "zh": "暮铃……别怕。来，把爪子给我。",
            "en": "Luna… don't be afraid. Here, take my paw."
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
            "zh": "那我们就再认识一次呀。你叫暮铃，最喜欢和我一起吃罐罐。我可不怕重新认识你。",
            "en": "Then we'll meet all over again. You're Luna, and you love sharing canned fish with me. I'm not afraid to get to know you again."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "……说好了。看，我把铃绳放下了。交换到此为止。",
            "en": "…Promise. Look, I'm letting go of the bell cord. No more exchanging memories."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "小心！噬忆兽出来了！六座古铃都在回应我们。",
            "en": "Watch out! The Devourer is out! All six bells are answering us."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "这次我们一起！直接攻击它，六地的铃声会来帮我们！",
            "en": "Together this time! Strike the Devourer — the six regions will answer and help us!"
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
            "zh": "暮铃！我想起来了。小栗送我的歪耳灯，还有你答应给我留的那罐罐罐！",
            "en": "Luna! I remember! The crooked-ear lantern Pip gave me, and the can of fish you promised to save for me!"
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "你还记得小栗……也记得我们的约定！你的记忆没有消失！",
            "en": "You remember Pip… and our promise! Your memories didn't disappear!"
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "嗯！以前的事，还有我们一起走过的路，我都记得。这次谁都不用忘记了。",
            "en": "Yes! I remember our life before, and every adventure we've shared. This time, nobody has to forget."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "太好了……走吧！我们回家吃罐罐。",
            "en": "Oh, thank goodness… Come on! Let's go home and share some canned fish."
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
            "en": "I need to apologize to Gran."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "是我松开了星铃的锁，害她忘了回家的路。",
            "en": "I loosened the Star Bell's lock. That's why she forgot her way home."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "她家的门铃还坏着。我想问问她，愿不愿意让我修好。",
            "en": "Her doorbell is still broken. I'll ask if she'd like me to mend it."
          }
        },
        {
          "speaker": "muling",
          "text": {
            "zh": "我也会去向其他受影响的猫道歉。",
            "en": "I'll apologize to the other cats who were hurt, too."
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
            "zh": "那……我去拿罐罐。",
            "en": "Then… I'll get the canned fish."
          }
        },
        {
          "speaker": "player",
          "text": {
            "zh": "等等，多拿几罐吧。朋友们快到了。",
            "en": "Wait, bring a few more cans. Our friends will be here soon."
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
  "storyRevision": 3,
  "narrativeRevision": 5,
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
  ]
};
