/* Cat Bond VIP: the story line (chapters 1-5, three endings) and 外婆的信, one letter a day, shown on the title.
   Story only: it reads the save (cats, catchCount, aiProfile.battles, worldmap) and never touches the fight. */
(function(){
'use strict';
const TEXT={
 "chapters": [
  {
   "id": "c1",
   "region": "home",
   "zh": {
    "name": "第一章 · 阳光花园",
    "want": "中秋前让院里住满 20 种猫，别让院子被卖掉。"
   },
   "en": {
    "name": "Chapter 1 · Sunlit Garden",
    "want": "Get 20 kinds of cat living in the yard by mid-autumn, so it isn't sold."
   }
  },
  {
   "id": "c2",
   "region": "sakura",
   "zh": {
    "name": "第二章 · 樱花林",
    "want": "找到那双发光的眼睛，读懂外婆留在许愿树上的信。"
   },
   "en": {
    "name": "Chapter 2 · Sakura Woods",
    "want": "Find the glowing eyes, and read the letter Grandma left on the wishing tree."
   }
  },
  {
   "id": "c3",
   "region": "creek",
   "zh": {
    "name": "第三章 · 溪谷",
    "want": "跟着半夜溜出门的汤圆，找到火光的主人。"
   },
   "en": {
    "name": "Chapter 3 · Creek Valley",
    "want": "Follow Mochi on its midnight walk and find out who makes the firelight."
   }
  },
  {
   "id": "c4",
   "region": "volcano",
   "zh": {
    "name": "第四章 · 火山口",
    "want": "找到焰焰，弄清汤圆为什么认得上山的路。"
   },
   "en": {
    "name": "Chapter 4 · Volcano",
    "want": "Find Ember, and learn why Mochi knows the way up the mountain."
   }
  },
  {
   "id": "c5",
   "region": "ruins",
   "zh": {
    "name": "第五章 · 月影遗迹",
    "want": "中秋前打开遗迹的旧门，接月月回家。"
   },
   "en": {
    "name": "Chapter 5 · Moonshadow Ruins",
    "want": "Open the old door in the ruins before mid-autumn and bring Luna home."
   }
  }
 ],
 "beats": {
  "c1_open": {
   "zh": {
    "title": "你搬进了外婆的旧院子",
    "lines": [
     {
      "who": "舅舅（短信）",
      "text": "外婆搬走了，没说去哪。中秋前院里住不满 20 种猫，院子就卖给柯琳开猫咖。"
     },
     {
      "who": "",
      "text": "你拖着箱子进了外婆的院子，门口插着「出售」牌。汤圆挡在你前面：喵！"
     }
    ],
    "next": "院里的猫 1/20：灌木丛里好像还有一只！",
    "cta": "去找猫"
   },
   "en": {
    "title": "You move into Grandma's old yard",
    "lines": [
     {
      "who": "Uncle (text)",
      "text": "Grandma left without a word. Not 20 kinds by mid-autumn? The yard goes to Corinne's cat café."
     },
     {
      "who": "",
      "text": "You carry your bags into Grandma's yard. A FOR SALE sign is at the gate. Mochi blocks your way: Mew!"
     }
    ],
    "next": "Cats in the yard 1/20: something is rustling in the bushes!",
    "cta": "Find cats"
   }
  },
  "c1_note": {
   "zh": {
    "title": "长椅下的字条",
    "lines": [
     {
      "who": "",
      "text": "新朋友住进院子了。长椅底下压着一张旧字条。"
     },
     {
      "who": "外婆的字条",
      "text": "月月要是回来，给它留门。"
     },
     {
      "who": "",
      "text": "外婆的猫册上写：野猫先要试试你，陪它闹到没力气，它才肯听你说话。"
     },
     {
      "who": "",
      "text": "每多一种猫，院子就离留下近一步。暖窝里生的小猫也算。"
     }
    ],
    "next": "月月是谁？它也在找回家的路吗？",
    "cta": "继续"
   },
   "en": {
    "title": "The Note Under the Bench",
    "lines": [
     {
      "who": "",
      "text": "A new friend moves into the yard. Under the bench lies an old note."
     },
     {
      "who": "Grandma's note",
      "text": "If Luna ever comes back, leave the gate open for her."
     },
     {
      "who": "",
      "text": "Grandma's cat book: a wild cat tests you first. Play till it's tired, then it listens."
     },
     {
      "who": "",
      "text": "Each new kind helps the yard stay. Kittens born in the warm nest count too."
     }
    ],
    "next": "Who is Luna? Is she trying to find her way home?",
    "cta": "Keep going"
   }
  },
  "c1_end": {
   "zh": {
    "title": "黄昏的院门",
    "lines": [
     {
      "who": "",
      "text": "天黑了。灌木丛里亮起一双发光的眼睛。"
     },
     {
      "who": "",
      "text": "吱呀——院门被轻轻关上了。"
     },
     {
      "who": "汤圆",
      "text": "月月？（汤圆冲到门口，外面已经没有影子了。）"
     },
     {
      "who": "陈叔",
      "text": "那双眼睛往樱花林去了。明天天一亮，去看看吧。"
     }
    ],
    "next": "汤圆为什么喊「月月」？明天去樱花林找那双眼睛。",
    "cta": "继续冒险"
   },
   "en": {
    "title": "The Gate at Dusk",
    "lines": [
     {
      "who": "",
      "text": "Night falls. A pair of glowing eyes lights up in the bushes."
     },
     {
      "who": "",
      "text": "Creak... someone softly closes the yard gate."
     },
     {
      "who": "Mochi",
      "text": "Luna? (Mochi races to the gate, but there's no one outside.)"
     },
     {
      "who": "Mr. Chen",
      "text": "Those eyes went toward Sakura Woods. Go and look at first light."
     }
    ],
    "next": "Why did Mochi call out \"Luna\"? Tomorrow, find those eyes in Sakura Woods.",
    "cta": "Keep exploring"
   }
  },
  "c2_open": {
   "zh": {
    "title": "许愿树下",
    "lines": [
     {
      "who": "陈叔",
      "text": "樱花林里有棵许愿树。你外婆年轻时，每年春天都去。"
     },
     {
      "who": "",
      "text": "树洞里塞着一封旧许愿信，信封都发黄了。"
     },
     {
      "who": "汤圆",
      "text": "喵……（汤圆把信闻了又闻，不肯走。）"
     },
     {
      "who": "柯琳",
      "text": "又见面啦。这片林子的猫，我也要带走几只。"
     }
    ],
    "next": "那双眼睛来过这里吗？赶在柯琳前面，和樱花林的猫交朋友！",
    "cta": "出发"
   },
   "en": {
    "title": "Under the Wishing Tree",
    "lines": [
     {
      "who": "Mr. Chen",
      "text": "There's a wishing tree in Sakura Woods. Your grandma went every spring."
     },
     {
      "who": "",
      "text": "An old wish letter is tucked in a hollow of the tree, its envelope gone yellow."
     },
     {
      "who": "Mochi",
      "text": "Mew... (Mochi sniffs the letter again and again, and won't leave.)"
     },
     {
      "who": "Corinne",
      "text": "Hello again. I'm taking a few of these woods' cats home too."
     }
    ],
    "next": "Did those eyes come this way? Befriend the Sakura cats before Corinne does!",
    "cta": "Let's go"
   }
  },
  "c2_reveal": {
   "zh": {
    "title": "外婆的许愿信",
    "lines": [
     {
      "who": "",
      "text": "你拆开许愿信。是外婆多年前亲手写的："
     },
     {
      "who": "外婆的字条",
      "text": "愿院子里每只猫都有家，愿月月永远找得到回家的路。"
     },
     {
      "who": "陈叔",
      "text": "是你外婆的字。她写「家」字，那一点总拉得老长。"
     },
     {
      "who": "柯琳",
      "text": "樱桃呢？我看见它叼着一张签，往树上跑了。"
     }
    ],
    "next": "樱桃叼着一张祈愿签：别让柯琳先拿到！",
    "cta": "去找樱桃"
   },
   "en": {
    "title": "Grandma's Wish Letter",
    "lines": [
     {
      "who": "",
      "text": "You open the letter. Grandma wrote it by hand, years and years ago:"
     },
     {
      "who": "Grandma's note",
      "text": "May every cat in the yard have a home, and may Luna always find her way back."
     },
     {
      "who": "Mr. Chen",
      "text": "That's her writing, all right. She always drew a long tail on the word 'home'."
     },
     {
      "who": "Corinne",
      "text": "Where's Blossom? I saw her run up a tree with a wish slip in her mouth."
     }
    ],
    "next": "Blossom has a wish slip. Don't let Corinne get it first!",
    "cta": "Find Blossom"
   }
  },
  "c2_end": {
   "zh": {
    "title": "被拿走的祈愿签",
    "lines": [
     {
      "who": "",
      "text": "樱桃成了你的朋友，可它叼着的签被柯琳抽走了。"
     },
     {
      "who": "柯琳",
      "text": "「等的人会回来」……（她盯着签，好久没说话。）"
     },
     {
      "who": "柯琳",
      "text": "这张签……能给我吗？中秋前，看谁先交到林子里的猫。"
     },
     {
      "who": "陈叔",
      "text": "溪谷那边夜里有火光。汤圆最近总往那儿跑。"
     }
    ],
    "next": "柯琳在等谁？签给不给她，你来定。",
    "cta": "继续冒险"
   },
   "en": {
    "title": "The Slip She Took",
    "lines": [
     {
      "who": "",
      "text": "Blossom is your friend now, but Corinne slips the wish slip from her mouth."
     },
     {
      "who": "Corinne",
      "text": "\"The one you wait for will come back\"... (She stares at it for a long time.)"
     },
     {
      "who": "Corinne",
      "text": "Could I... keep this slip? Let's see who befriends these woods' cats first."
     },
     {
      "who": "Mr. Chen",
      "text": "There's firelight over Creek Valley at night. Mochi keeps running off there."
     }
    ],
    "next": "Who is Corinne waiting for? Whether she keeps the slip is up to you.",
    "cta": "Keep exploring"
   }
  },
  "c3_open": {
   "zh": {
    "title": "半夜的爪印",
    "lines": [
     {
      "who": "",
      "text": "半夜，汤圆又偷偷溜出门。你跟着它，来到溪谷。"
     },
     {
      "who": "",
      "text": "溪边石头上有一道焦黑的爪印，摸上去还是温的。"
     },
     {
      "who": "汤圆",
      "text": "喵！（汤圆绕着爪印打转，像在等一个老朋友。）"
     },
     {
      "who": "陈叔",
      "text": "差点忘了，又找到一张外婆的字条：「溪谷的猫怕吵，慢慢来。」"
     }
    ],
    "next": "和溪谷的猫交朋友，找到火光的线索。",
    "cta": "出发"
   },
   "en": {
    "title": "Pawprints at Midnight",
    "lines": [
     {
      "who": "",
      "text": "At midnight Mochi sneaks out again. You follow him all the way to Creek Valley."
     },
     {
      "who": "",
      "text": "On a rock by the water there's a scorched pawprint. It's still warm."
     },
     {
      "who": "Mochi",
      "text": "Mew! (Mochi circles the print, as if waiting for an old friend.)"
     },
     {
      "who": "Mr. Chen",
      "text": "Almost forgot: another note from Grandma. \"Creek cats hate noise. Go slow.\""
     }
    ],
    "next": "Befriend the creek cats and find a clue to the firelight.",
    "cta": "Let's go"
   }
  },
  "c3_reveal": {
   "zh": {
    "title": "不一样的「家」字",
    "lines": [
     {
      "who": "",
      "text": "你把许愿信和新字条放在一起。两个「家」字，不一样。"
     },
     {
      "who": "陈叔",
      "text": "……字条是我学着写的，怕你难过。你外婆住进了疗养院，还念着「月月」。"
     },
     {
      "who": "",
      "text": "院子的约定还在。可你更想中秋前找到月月，带它去见外婆。"
     },
     {
      "who": "陈叔",
      "text": "每天送来的信是真的，是外婆早年写好、存在信箱里的。"
     }
    ],
    "next": "新目标：中秋前，带月月去见外婆。",
    "cta": "一定做到"
   },
   "en": {
    "title": "A Different 'Home'",
    "lines": [
     {
      "who": "",
      "text": "You lay the wish letter next to the new note. The word 'home' looks different."
     },
     {
      "who": "Mr. Chen",
      "text": "...I wrote the notes in her hand. Grandma is in a care home now, and she still says 'Luna'."
     },
     {
      "who": "",
      "text": "The deal for the yard still stands. But now you want more: bring Luna to Grandma."
     },
     {
      "who": "Mr. Chen",
      "text": "The letters I bring each day are real. Grandma wrote them years ago and kept them in her letter box."
     }
    ],
    "next": "New goal: bring Luna to see Grandma by mid-autumn.",
    "cta": "I will"
   }
  },
  "c3_end": {
   "zh": {
    "title": "笼子里的项圈",
    "lines": [
     {
      "who": "",
      "text": "柯琳的猫笼放在溪边。笼角挂着一只旧项圈。"
     },
     {
      "who": "",
      "text": "项圈上刻着两个小字：「幽幽」。"
     },
     {
      "who": "柯琳",
      "text": "别碰！……那是我的。（她一把收起项圈，转身走了。）"
     },
     {
      "who": "汤圆",
      "text": "（汤圆望着火山那边，耳朵一直竖着。）"
     }
    ],
    "next": "幽幽是谁？明天去火山口找答案。",
    "cta": "继续冒险"
   },
   "en": {
    "title": "The Collar in the Cage",
    "lines": [
     {
      "who": "",
      "text": "Corinne's cat cage sits by the creek. An old collar hangs in one corner."
     },
     {
      "who": "",
      "text": "Two small words are carved into it: \"Wisp\"."
     },
     {
      "who": "Corinne",
      "text": "Don't touch that! ...It's mine. (She snatches the collar and walks off.)"
     },
     {
      "who": "Mochi",
      "text": "(Mochi stares toward the volcano, ears straight up.)"
     }
    ],
    "next": "Who is Wisp? Tomorrow, find out at the Volcano.",
    "cta": "Keep exploring"
   }
  },
  "c4_open": {
   "zh": {
    "title": "认路的汤圆",
    "lines": [
     {
      "who": "陈叔",
      "text": "你外婆说过，火山口住着一只火焰猫，叫焰焰。"
     },
     {
      "who": "",
      "text": "汤圆一点也不怕热，径直往山上走，像走过很多次。"
     },
     {
      "who": "柯琳",
      "text": "我也在找焰焰。不过……我真正想找的不是它。"
     }
    ],
    "next": "找齐焰焰的线索，看汤圆为什么认路。",
    "cta": "出发"
   },
   "en": {
    "title": "Mochi Knows the Way",
    "lines": [
     {
      "who": "Mr. Chen",
      "text": "Your grandma used to say a fire cat named Ember lives up in the volcano."
     },
     {
      "who": "",
      "text": "Mochi doesn't mind the heat at all. He walks straight up, like he's been here before."
     },
     {
      "who": "Corinne",
      "text": "I'm looking for Ember too. But... Ember isn't the one I really want."
     }
    ],
    "next": "Find Ember's clues, and learn how Mochi knows the way.",
    "cta": "Let's go"
   }
  },
  "c4_reveal": {
   "zh": {
    "title": "柯琳的旧照片",
    "lines": [
     {
      "who": "",
      "text": "柯琳掉了半张旧照片：小时候的她，抱着戴旧项圈的猫。"
     },
     {
      "who": "柯琳",
      "text": "小时候我没地方去，是这院子收留了我，还有幽幽。"
     },
     {
      "who": "柯琳",
      "text": "那晚关院门的是幽幽。我抓稀有的猫，就是想引它出来。"
     },
     {
      "who": "柯琳",
      "text": "汤圆那晚认错了。幽幽和月月是姐妹，毛线盒上磨掉的就是幽幽。",
      "ifLore": "home",
      "alt": "汤圆那晚认错了。幽幽和月月是姐妹，外婆当年也照顾过幽幽。"
     }
    ],
    "next": "幽幽在等柯琳，那月月在等谁？先找到焰焰！",
    "cta": "继续"
   },
   "en": {
    "title": "Corinne's Old Photo",
    "lines": [
     {
      "who": "",
      "text": "Corinne drops half an old photo: little Corinne, hugging a cat in that old collar."
     },
     {
      "who": "Corinne",
      "text": "I had nowhere to go as a kid. This yard took me in. So did Wisp."
     },
     {
      "who": "Corinne",
      "text": "The eyes at the gate were Wisp's. I chase rare cats hoping to draw her out."
     },
     {
      "who": "Corinne",
      "text": "Mochi got it wrong that night. Wisp and Luna are sisters; the worn name on the yarn box is Wisp.",
      "ifLore": "home",
      "alt": "Mochi got it wrong that night. Wisp and Luna are sisters; Grandma looked after Wisp too."
     }
    ],
    "next": "Wisp waits for Corinne. Then who is Luna waiting for? First, find Ember!",
    "cta": "Keep going"
   }
  },
  "c4_end": {
   "zh": {
    "title": "火光指路",
    "lines": [
     {
      "who": "",
      "text": "焰焰一见汤圆，就把脑袋蹭了过去。它们早就认识。"
     },
     {
      "who": "陈叔",
      "text": "我半夜总跟着汤圆去溪谷，就是怕它像小时候那样走丢。"
     },
     {
      "who": "",
      "text": "焰焰甩甩尾巴，火光一路照向山那边的月影遗迹。"
     },
     {
      "who": "陈叔",
      "text": "中秋快到了。月月……也许就在那里。"
     }
    ],
    "next": "中秋快到了：月月还记得外婆吗？去月影遗迹！",
    "cta": "继续冒险"
   },
   "en": {
    "title": "Firelight Shows the Way",
    "lines": [
     {
      "who": "",
      "text": "The moment Ember sees Mochi, they bump heads. They're old friends."
     },
     {
      "who": "Mr. Chen",
      "text": "I followed Mochi to the creek at night. I was afraid he'd get lost again, like when he was little."
     },
     {
      "who": "",
      "text": "Ember flicks its tail, and the firelight runs all the way to the Moonshadow Ruins."
     },
     {
      "who": "Mr. Chen",
      "text": "Mid-autumn is almost here. Luna... might be there."
     }
    ],
    "next": "Mid-autumn is almost here: does Luna still remember Grandma? To the Moonshadow Ruins!",
    "cta": "Keep exploring"
   }
  },
  "c5_open": {
   "zh": {
    "title": "月光下的旧门",
    "lines": [
     {
      "who": "",
      "text": "遗迹里静悄悄的，月光落在一扇旧门上。"
     },
     {
      "who": "",
      "text": "门前蹲着一只猫，眼睛亮亮的：就是那晚关院门的眼睛。"
     },
     {
      "who": "汤圆",
      "text": "月月？（门后传来一声很轻很轻的回应。）"
     },
     {
      "who": "柯琳",
      "text": "幽幽！（柯琳追了上来，声音在发抖。）"
     }
    ],
    "next": "幽幽守着门，门后是月月。先和幽幽交朋友！",
    "cta": "出发"
   },
   "en": {
    "title": "The Old Door in the Moonlight",
    "lines": [
     {
      "who": "",
      "text": "The ruins are silent. Moonlight falls on an old door."
     },
     {
      "who": "",
      "text": "A cat sits in front of it, eyes shining: the same eyes that closed the gate."
     },
     {
      "who": "Mochi",
      "text": "Luna? (A very soft answer comes from behind the door.)"
     },
     {
      "who": "Corinne",
      "text": "Wisp! (Corinne has followed you here. Her voice is shaking.)"
     }
    ],
    "next": "Wisp guards the door, and Luna is behind it. Befriend Wisp first!",
    "cta": "Let's go"
   }
  },
  "c5_reveal": {
   "zh": {
    "title": "门后的约定",
    "lines": [
     {
      "who": "",
      "text": "门缝里透出月光。月月蜷在里面，守着外婆的旧围巾。"
     },
     {
      "who": "柯琳",
      "text": "小时候我听外婆跟它说过：「中秋我来接你」。"
     },
     {
      "who": "",
      "text": "月月的项圈上空着一个小环。樱花树下的铃铛，原来是它的。",
      "ifLore": "sakura",
      "alt": "月月的项圈上空着一个小环，像是少了一只铃铛。"
     },
     {
      "who": "柯琳",
      "text": "……幽幽，你是在等我吗？"
     }
    ],
    "next": "和幽幽交上朋友，旧门才会打开。",
    "cta": "继续"
   },
   "en": {
    "title": "The Promise Behind the Door",
    "lines": [
     {
      "who": "",
      "text": "Moonlight leaks through the crack. Luna is curled up inside, guarding Grandma's old scarf."
     },
     {
      "who": "Corinne",
      "text": "When I was little, I heard Grandma tell her: \"I'll come for you at mid-autumn.\""
     },
     {
      "who": "",
      "text": "Luna's collar has an empty little ring. The bell under the cherry tree was hers.",
      "ifLore": "sakura",
      "alt": "Luna's collar has one empty little ring, as if a bell is missing."
     },
     {
      "who": "Corinne",
      "text": "...Wisp, were you waiting for me?"
     }
    ],
    "next": "Befriend Wisp, and the old door will open.",
    "cta": "Keep going"
   }
  },
  "c5_end": {
   "zh": {
    "title": "幽幽跟谁走？",
    "lines": [
     {
      "who": "",
      "text": "幽幽让开了路。旧门吱呀一声，月光洒满了遗迹。"
     },
     {
      "who": "柯琳",
      "text": "幽幽等了我这么多年……我能带它回家吗？"
     },
     {
      "who": "汤圆",
      "text": "喵。（汤圆看着你，等你决定。）"
     },
     {
      "who": "",
      "text": "中秋的月亮升起来了。门后，月月正望着你。"
     }
    ],
    "next": "你来决定：幽幽跟谁走？中秋的月亮正圆。",
    "cta": "做决定"
   },
   "en": {
    "title": "Who Does Wisp Go With?",
    "lines": [
     {
      "who": "",
      "text": "Wisp steps aside. The old door creaks open, and moonlight floods the ruins."
     },
     {
      "who": "Corinne",
      "text": "Wisp waited for me all these years... May I take her home?"
     },
     {
      "who": "Mochi",
      "text": "Mew. (Mochi looks at you, waiting for your call.)"
     },
     {
      "who": "",
      "text": "The mid-autumn moon is rising. Behind the door, Luna is looking at you."
     }
    ],
    "next": "You decide: who does Wisp go with? The mid-autumn moon is full.",
    "cta": "Decide"
   }
  }
 },
 "choice": {
  "zh": {
   "q": "幽幽跟谁走？",
   "a": "让它跟柯琳走",
   "b": "留它在院子里"
  },
  "en": {
   "q": "Who does Wisp go with?",
   "a": "Let her go with Corinne",
   "b": "Keep her in the yard"
  }
 },
 "endings": {
  "B": {
   "zh": {
    "title": "中秋的门",
    "lines": [
     {
      "who": "",
      "text": "院里住满了 20 种猫。「出售」牌被摘下来了。"
     },
     {
      "who": "柯琳",
      "text": "上车吧，我送你和月月去看外婆。（幽幽趴在她肩上。）"
     },
     {
      "who": "",
      "text": "外婆抱着猫笑了：「……月月。」后来柯琳常来，和你一起照顾这些猫。"
     }
    ],
    "next": "真结局 · 月月回家了。",
    "cta": "回到院子"
   },
   "en": {
    "title": "The Mid-Autumn Door",
    "lines": [
     {
      "who": "",
      "text": "Twenty kinds of cat live in the yard now. The FOR SALE sign comes down."
     },
     {
      "who": "Corinne",
      "text": "Get in. I'll drive you and Luna to see Grandma. (Wisp is curled on her shoulder.)"
     },
     {
      "who": "",
      "text": "Grandma holds the cat and smiles: \"...Luna.\" Corinne comes by often to help with the cats."
     }
    ],
    "next": "True ending · Luna is home.",
    "cta": "Back to the yard"
   }
  },
  "A": {
   "zh": {
    "title": "院子留下了",
    "lines": [
     {
      "who": "",
      "text": "院里住满了 20 种猫。「出售」牌被摘下来了。"
     },
     {
      "who": "",
      "text": "@cause"
     },
     {
      "who": "",
      "text": "陈叔陪你带猫去看外婆。她一只只摸过去，却没叫出名字。"
     }
    ],
    "next": "结局 A · 月月和幽幽，还守在那扇旧门后。",
    "cta": "回到院子"
   },
   "en": {
    "title": "The Yard Stays",
    "lines": [
     {
      "who": "",
      "text": "Twenty kinds of cat live in the yard. The FOR SALE sign comes down."
     },
     {
      "who": "",
      "text": "@cause"
     },
     {
      "who": "",
      "text": "Mr. Chen takes you and the cats to see Grandma. She strokes each one but calls none by name."
     }
    ],
    "next": "Ending A · Luna and Wisp still keep watch behind the old door.",
    "cta": "Back to the yard"
   },
   "cause": {
    "yard": {
     "zh": "幽幽留了下来，可它等的人走了。它又回去守旧门，月月也陪着姐姐不肯走。",
     "en": "Wisp stayed, but the one she waited for left. She went back to guard the old door, and Luna stays with her sister.",
     "next": {
      "zh": "结局 A · 月月和幽幽，还守在那扇旧门后。",
      "en": "Ending A · Luna and Wisp still keep watch behind the old door."
     }
    },
    "luna": {
     "zh": "你没能和月月交上朋友。它还守在旧门后，等外婆来接。",
     "en": "You never befriended Luna. She still guards the old door, waiting for Grandma.",
     "next": {
      "zh": "结局 A · 月月还在旧门后，等外婆来接。",
      "en": "Ending A · Luna still waits behind the old door for Grandma."
     }
    }
   }
  },
  "C": {
   "zh": {
    "title": "院子卖了",
    "lines": [
     {
      "who": "",
      "text": "中秋到了，猫不满 20 种。「出售」牌换成了「柯琳猫咖」，院子不是你的了。"
     },
     {
      "who": "汤圆",
      "text": "喵……（汤圆趴在门口，不肯走。）"
     }
    ],
    "keyLine": {
     "who": "柯琳",
     "text": "你把幽幽交给了我。这把钥匙给你，猫咖的门永远为你开。"
    },
    "next": "攒满 20 种猫，就能把院子赎回来。",
    "cta": "继续交朋友"
   },
   "en": {
    "title": "The Yard Is Sold",
    "lines": [
     {
      "who": "",
      "text": "Mid-autumn comes with under 20 kinds. FOR SALE becomes CORINNE'S CAT CAFÉ; the yard is not yours."
     },
     {
      "who": "Mochi",
      "text": "Mew... (Mochi lies by the gate and won't move.)"
     }
    ],
    "keyLine": {
     "who": "Corinne",
     "text": "You gave me Wisp. Here's a key. The café door is always open to you."
    },
    "next": "Reach 20 kinds of cat, and you can buy the yard back.",
    "cta": "Keep befriending"
   }
  }
 },
 "letters": [
  {
   "kind": "befriend",
   "zh": {
    "title": "第1封 · 汤圆来的那天",
    "body": "汤圆来的那天下着小雨，它躲在长椅底下不肯出来。\n我放了一碗温牛奶，第二天它就睡在我脚边了。",
    "task": "今天和 1 只新的猫交朋友。",
    "tomorrow": "明天的信：月月小时候怕什么？"
   },
   "en": {
    "title": "Letter 1 · The Day Mochi Came",
    "body": "It was drizzling the day Mochi came. He hid under the bench and wouldn't come out.\nI left a bowl of warm milk. The next day he slept at my feet.",
    "task": "Befriend 1 new cat today.",
    "tomorrow": "Tomorrow's letter: what was Luna afraid of as a kitten?"
   }
  },
  {
   "kind": "fight",
   "zh": {
    "title": "第2封 · 月月的眼睛",
    "body": "月月小时候怕黑，眼睛却比灯还亮。\n夜里它替我守着院门，两只眼睛像两盏小灯。",
    "task": "今天陪 1 只野猫闹到它累，完成 1 场。",
    "tomorrow": "明天的信：陈叔小时候的糖去哪了？"
   },
   "en": {
    "title": "Letter 2 · Luna's Eyes",
    "body": "Luna was scared of the dark as a kitten, but her eyes shone brighter than a lamp.\nAt night she watched the gate for me, her eyes like two little lamps.",
    "task": "Play with 1 wild cat till it's tired. Finish 1 round today.",
    "tomorrow": "Tomorrow's letter: where did young Mr. Chen's candy go?"
   }
  },
  {
   "kind": "befriend",
   "zh": {
    "title": "第3封 · 小卖部的糖",
    "body": "陈家那孩子，小时候天天来院里喂猫，糖全塞给了猫。\n猫哪会吃糖呀。他心实，以后有事你就找他。",
    "task": "今天和 1 只新的猫交朋友。",
    "tomorrow": "明天的信：许愿树下，外婆许过什么愿？"
   },
   "en": {
    "title": "Letter 3 · Candy from the Shop",
    "body": "The Chen boy came every day to feed the cats, and gave them all his candy.\nCats don't eat candy! But he has a good heart. Go to him if you ever need help.",
    "task": "Befriend 1 new cat today.",
    "tomorrow": "Tomorrow's letter: what did Grandma wish for under the tree?"
   }
  },
  {
   "kind": "fight",
   "zh": {
    "title": "第4封 · 许愿树",
    "body": "每年春天，我都去樱花林许一个愿。\n愿望年年一样：让每只猫都有个家。",
    "task": "今天陪 1 只野猫闹到它累，完成 1 场。",
    "tomorrow": "明天的信：在院里住过的小姑娘。"
   },
   "en": {
    "title": "Letter 4 · The Wishing Tree",
    "body": "Every spring I go to Sakura Woods to make a wish.\nIt's the same wish every year: a home for every cat.",
    "task": "Play with 1 wild cat till it's tired. Finish 1 round today.",
    "tomorrow": "Tomorrow's letter: the little girl who once lived in the yard."
   }
  },
  {
   "kind": "befriend",
   "zh": {
    "title": "第5封 · 借住的小姑娘",
    "body": "有年冬天，一个小姑娘在院里住了一阵。\n她最爱抱着幽幽，走那天哭得好凶。\n不知道她现在过得好不好。",
    "task": "今天和 1 只新的猫交朋友。",
    "tomorrow": "明天的信：火山上亮起的那团火。"
   },
   "en": {
    "title": "Letter 5 · The Girl Who Stayed",
    "body": "One winter, a little girl stayed in the yard for a while.\nShe loved holding Wisp, and she cried so hard the day she left.\nI wonder how she is now.",
    "task": "Befriend 1 new cat today.",
    "tomorrow": "Tomorrow's letter: the fire that lit up the mountain."
   }
  },
  {
   "kind": "fight",
   "zh": {
    "title": "第6封 · 山上的火",
    "body": "汤圆小时候走丢过一回，我急得一夜没睡。\n天快亮时，山上亮起一团火，把它送了回来。",
    "task": "今天陪 1 只野猫闹到它累，完成 1 场。",
    "tomorrow": "明天是最后一封，写给中秋。"
   },
   "en": {
    "title": "Letter 6 · Fire on the Mountain",
    "body": "Mochi got lost once as a kitten. I didn't sleep all night.\nJust before dawn, a fire lit up on the mountain and brought him home.",
    "task": "Play with 1 wild cat till it's tired. Finish 1 round today.",
    "tomorrow": "Tomorrow is the last letter, written for mid-autumn."
   }
  },
  {
   "kind": "befriend",
   "zh": {
    "title": "第7封 · 中秋我来接你",
    "body": "要是哪天我记不清了，替我去接月月。\n告诉它：中秋，我来接你。\n院子交给你，猫也交给你。",
    "task": "今天和 1 只新的猫交朋友。",
    "tomorrow": "中秋快到了：带月月回家，去见外婆。"
   },
   "en": {
    "title": "Letter 7 · I'll Come for You at Mid-Autumn",
    "body": "If one day I can't remember, go and bring Luna home for me.\nTell her: I'll come for you at mid-autumn.\nThe yard is yours now, and so are the cats.",
    "task": "Befriend 1 new cat today.",
    "tomorrow": "Mid-autumn is coming: bring Luna home to see Grandma."
   }
  }
 ],
 "choice2": {
  "zh": {
   "q": "那张祈愿签：",
   "a": "让给柯琳",
   "b": "要回来"
  },
  "en": {
   "q": "The wish slip:",
   "a": "Let Corinne keep it",
   "b": "Take it back"
  }
 },
 "echo": {
  "gave": {
   "zh": {
    "who": "柯琳",
    "text": "那张签我一直带着。谢谢你那天让给我。",
    "merged": "那张签我一直带着，谢谢你。小时候是这院子收留了我和幽幽。"
   },
   "en": {
    "who": "Corinne",
    "text": "I've carried that slip ever since. Thank you for letting me keep it.",
    "merged": "I have carried that slip ever since. Thank you. As a kid, this yard took me in, and Wisp too."
   }
  },
  "kept": {
   "zh": {
    "who": "柯琳",
    "text": "那天你把签要回去了……也好，签上的话我早背下来了。",
    "merged": "签你要回去也好，上面的话我早背熟了。小时候是这院子收留了我和幽幽。"
   },
   "en": {
    "who": "Corinne",
    "text": "You took the slip back that day... fine. I knew the words by heart anyway.",
    "merged": "You took the slip back... fine, I knew its words by heart. As a kid, this yard took me in, and Wisp too."
   }
  }
 },
 "lore": {
  "home": {
   "zh": {
    "title": "秘密 · 旧毛线盒",
    "lines": [
     {
      "who": "",
      "text": "草丛深处有个外婆的旧毛线盒。"
     },
     {
      "who": "",
      "text": "盒底刻着两个名字：一个是「月月」，另一个被磨掉了。"
     }
    ],
    "next": "被磨掉的那个名字，是谁？"
   },
   "en": {
    "title": "Secret · The old yarn box",
    "lines": [
     {
      "who": "",
      "text": "Deep in the grass is Grandma's old yarn box."
     },
     {
      "who": "",
      "text": "Two names are carved on its bottom: one is \"Luna\", the other has been worn away."
     }
    ],
    "next": "Whose name was worn away?"
   }
  },
  "sakura": {
   "zh": {
    "title": "秘密 · 树根下的铃铛",
    "lines": [
     {
      "who": "",
      "text": "樱花树根下埋着一只小铃铛，铃舌缠着粉毛线。"
     },
     {
      "who": "",
      "text": "和外婆毛线盒里的线，是同一种颜色。",
      "ifLore": "home",
      "alt": "像是外婆织毛衣用的那种线。"
     }
    ],
    "next": "外婆当年在这里，给谁系过铃铛？"
   },
   "en": {
    "title": "Secret · The bell under the roots",
    "lines": [
     {
      "who": "",
      "text": "A little bell is buried under the cherry tree, its clapper wrapped in pink yarn."
     },
     {
      "who": "",
      "text": "It is the same yarn as in Grandma's box.",
      "ifLore": "home",
      "alt": "It looks like the yarn Grandma used to knit with."
     }
    ],
    "next": "Who did Grandma tie a bell on, here, long ago?"
   }
  },
  "creek": {
   "zh": {
    "title": "秘密 · 溪边的糖纸",
    "lines": [
     {
      "who": "",
      "text": "溪边石头上有一串猫脚印，旁边是一个大人的鞋印。"
     },
     {
      "who": "",
      "text": "鞋印旁掉着一张糖纸，是陈叔小卖部卖的那种。"
     }
    ],
    "next": "陈叔半夜来溪谷做什么？"
   },
   "en": {
    "title": "Secret · A sweet wrapper by the creek",
    "lines": [
     {
      "who": "",
      "text": "Cat paw prints line a creek stone, beside a grown-up's shoe print."
     },
     {
      "who": "",
      "text": "Next to it lies a sweet wrapper from Mr. Chen's shop."
     }
    ],
    "next": "What was Mr. Chen doing at the creek at night?"
   }
  },
  "volcano": {
   "zh": {
    "title": "秘密 · 烧焦的半张照片",
    "lines": [
     {
      "who": "",
      "text": "岩缝里夹着半张烧焦的照片。"
     },
     {
      "who": "",
      "text": "照片上是外婆的手，牵着一个扎辫子的小女孩。"
     }
    ],
    "next": "照片的另一半，在谁手里？"
   },
   "en": {
    "title": "Secret · Half a burnt photo",
    "lines": [
     {
      "who": "",
      "text": "Half a burnt photo is wedged in a crack in the rock."
     },
     {
      "who": "",
      "text": "It shows Grandma's hand holding a little girl with pigtails."
     }
    ],
    "next": "Who has the other half of the photo?"
   }
  },
  "ruins": {
   "zh": {
    "title": "秘密 · 石盘上的字",
    "lines": [
     {
      "who": "",
      "text": "遗迹的石盘上，刻着一行歪歪扭扭的字。"
     },
     {
      "who": "外婆",
      "text": "「中秋我来接你。」——周"
     }
    ],
    "next": "外婆的约定，今年还算数吗？"
   },
   "en": {
    "title": "Secret · Words on the stone dial",
    "lines": [
     {
      "who": "",
      "text": "A wobbly line of words is carved into the ruins' stone dial."
     },
     {
      "who": "Grandma",
      "text": "\"I'll come for you at mid-autumn.\" -- Zhou"
     }
    ],
    "next": "Does Grandma's promise still count this year?"
   }
  }
 },
 "chen": {
  "c1": {
   "zh": "你是周奶奶的外孙吧？缺什么就来，叔给你算便宜点。",
   "en": "You're Granny Zhou's grandchild, right? Need anything, come here. I'll go easy on the price."
  },
  "c2": {
   "zh": "昨晚那双眼睛，我也看见了。外婆以前总说，院门要给它留着。",
   "en": "I saw those eyes last night too. Your grandma always said to leave the gate open for her."
  },
  "c3": {
   "zh": "溪谷夜里冷，别让汤圆着凉……字条的事，叔以后跟你说。",
   "en": "The creek is cold at night, keep Mochi warm... About the notes, I'll tell you later."
  },
  "c3b": {
   "zh": "字条是我写的，对不起。外婆在疗养院挺好，就是常常认不出人。",
   "en": "I wrote those notes. I'm sorry. Grandma is fine at the care home, she just often doesn't know people."
  },
  "c4": {
   "zh": "柯琳小时候也来我这儿买糖。那时候她总抱着一只紫色的猫。",
   "en": "Corinne bought sweets here as a kid too. She was always carrying a purple cat."
  },
  "c5": {
   "zh": "今晚就是中秋。不管成不成，叔都陪你去疗养院。",
   "en": "Tonight is mid-autumn. Whatever happens, I'll go to the care home with you."
  },
  "end": {
   "zh": "中秋过了，院子还是猫的家。外婆的信，你都收好了吧？",
   "en": "Mid-autumn has passed, and the yard is still a home for cats. You kept all of Grandma's letters, right?"
  },
  "gave": {
   "zh": "柯琳说你把签让给她了。她那人嘴硬，心软。",
   "en": "Corinne says you let her keep the slip. She talks tough, but she's soft-hearted."
  },
  "kept": {
   "zh": "柯琳问起那张签，我说在你那儿。她没说话，买了两颗糖。",
   "en": "Corinne asked about the slip. I said you had it. She said nothing and bought two sweets."
  }
 },
 "hints": {
  "c2": [
   {
    "zh": {
     "title": "樱花下的脚印",
     "lines": [
      {
       "who": "",
       "text": "花瓣上有一串小脚印，一直通到樱花树最高的枝头。"
      }
     ],
     "next": "樱桃总在高处？去樱花开得最密的地方找找。"
    },
    "en": {
     "title": "Paw prints under the blossoms",
     "lines": [
      {
       "who": "",
       "text": "A trail of tiny paw prints on the petals leads to the top of the cherry tree."
      }
     ],
     "next": "Does Blossom always sit up high? Look where the blossoms are thickest."
    }
   },
   {
    "zh": {
     "title": "柯琳的猫笼",
     "lines": [
      {
       "who": "",
       "text": "柯琳的猫笼又多了一只猫。她一边走一边看树梢。"
      }
     ],
     "next": "她也在找樱桃。得赶在她前面！"
    },
    "en": {
     "title": "Corinne's cage",
     "lines": [
      {
       "who": "",
       "text": "Corinne's cage holds one more cat. She keeps glancing at the treetops."
      }
     ],
     "next": "She is after Blossom too. Get there first!"
    }
   },
   {
    "zh": {
     "title": "汤圆不肯走",
     "lines": [
      {
       "who": "",
       "text": "汤圆蹲在许愿树下不肯走。树洞里露出一角旧纸。"
      }
     ],
     "next": "纸上写着半个「家」字。是外婆的字吗？"
    },
    "en": {
     "title": "Mochi won't leave",
     "lines": [
      {
       "who": "",
       "text": "Mochi won't leave the wishing tree. A corner of old paper peeks out of the hollow."
      }
     ],
     "next": "Half of the character for \"home\" is written on it. Is it Grandma's hand?"
    }
   }
  ],
  "c3": [
   {
    "zh": {
     "title": "溪水里的火光",
     "lines": [
      {
       "who": "",
       "text": "夜里，溪水上映出一点点火光，又灭了。"
      }
     ],
     "next": "火光从山那边来。蓝莓常在溪边喝水，它也许见过。"
    },
    "en": {
     "title": "Firelight on the water",
     "lines": [
      {
       "who": "",
       "text": "At night a little firelight flickers on the creek, then goes out."
      }
     ],
     "next": "The light comes from the mountain. Blueberry drinks here often; maybe she saw it."
    }
   },
   {
    "zh": {
     "title": "陈叔的手电筒",
     "lines": [
      {
       "who": "",
       "text": "溪边又出现了一个新鞋印，旁边是一节用完的电池。"
      }
     ],
     "next": "陈叔真的半夜来过。他在找什么？"
    },
    "en": {
     "title": "Mr. Chen's torch",
     "lines": [
      {
       "who": "",
       "text": "A new shoe print by the creek, and a spent battery beside it."
      }
     ],
     "next": "Mr. Chen really was here at night. What is he looking for?"
    }
   },
   {
    "zh": {
     "title": "汤圆的耳朵",
     "lines": [
      {
       "who": "",
       "text": "汤圆脖子后有一小块烧卷的毛，是很久以前的旧伤。"
      }
     ],
     "next": "汤圆去过火山？它在那里遇到过谁？"
    },
    "en": {
     "title": "Mochi's ears",
     "lines": [
      {
       "who": "",
       "text": "Mochi has a small singed patch behind his neck, an old mark from long ago."
      }
     ],
     "next": "Has Mochi been to the volcano? Who did he meet there?"
    }
   }
  ],
  "c4": [
   {
    "zh": {
     "title": "热乎乎的石头",
     "lines": [
      {
       "who": "",
       "text": "火山口的石头摸上去暖暖的，像刚有猫睡过。"
      }
     ],
     "next": "焰焰刚刚还在这里。它会去哪？"
    },
    "en": {
     "title": "Warm stones",
     "lines": [
      {
       "who": "",
       "text": "The stones by the crater are warm, as if a cat just slept on them."
      }
     ],
     "next": "Ember was here a moment ago. Where did it go?"
    }
   },
   {
    "zh": {
     "title": "柯琳的背影",
     "lines": [
      {
       "who": "",
       "text": "柯琳一个人坐在岩石上，看着手里的旧项圈。"
      }
     ],
     "next": "她今天没有抓猫。她在想谁？"
    },
    "en": {
     "title": "Corinne alone",
     "lines": [
      {
       "who": "",
       "text": "Corinne sits alone on a rock, turning the old collar in her hands."
      }
     ],
     "next": "She caught no cats today. Who is she thinking of?"
    }
   },
   {
    "zh": {
     "title": "一缕火光",
     "lines": [
      {
       "who": "",
       "text": "岩缝里闪过一缕火光。火光里，是一只背上有太阳纹的猫。"
      }
     ],
     "next": "那就是焰焰。它正往汤圆小时候迷路的山道走。"
    },
    "en": {
     "title": "A thread of fire",
     "lines": [
      {
       "who": "",
       "text": "A thread of fire flashes in a crack. In it is a cat with a sun pattern on its back."
      }
     ],
     "next": "That is Ember, heading up the mountain path where Mochi once got lost."
    }
   }
  ],
  "c5": [
   {
    "zh": {
     "title": "门后的声音",
     "lines": [
      {
       "who": "",
       "text": "旧门后传来轻轻的「喵」，像在回答汤圆。"
      }
     ],
     "next": "月月真的在门后。可幽幽还守在门口。"
    },
    "en": {
     "title": "A voice behind the door",
     "lines": [
      {
       "who": "",
       "text": "A soft mew comes from behind the old door, as if answering Mochi."
      }
     ],
     "next": "Luna really is behind the door. But Wisp still guards it."
    }
   },
   {
    "zh": {
     "title": "柯琳的糖",
     "lines": [
      {
       "who": "",
       "text": "柯琳把一颗陈叔小卖部的糖放在门口，退开了。"
      }
     ],
     "next": "幽幽闻了闻糖，没有走。它在等谁开口？"
    },
    "en": {
     "title": "Corinne's sweet",
     "lines": [
      {
       "who": "",
       "text": "Corinne sets one of Mr. Chen's sweets by the door and steps back."
      }
     ],
     "next": "Wisp sniffs it but stays. Who is she waiting to hear from?"
    }
   },
   {
    "zh": {
     "title": "月亮升起来了",
     "lines": [
      {
       "who": "",
       "text": "中秋的月亮升起来了，石盘上的字被照得发亮。"
      }
     ],
     "next": "月亮最圆的时候，幽幽会抬头看谁？"
    },
    "en": {
     "title": "The moon rises",
     "lines": [
      {
       "who": "",
       "text": "The mid-autumn moon rises, and the words on the stone dial begin to glow."
      }
     ],
     "next": "When the moon is fullest, who will Wisp look up at?"
    }
   }
  ]
 },
 "slipEnd": {
  "gave": {
   "zh": {
    "who": "",
    "text": "柯琳一直带着你让给她的那张签：「等的人会回来」。"
   },
   "en": {
    "who": "",
    "text": "Corinne still carries the slip you let her keep: \"The one you wait for will come back.\""
   }
  },
  "kept": {
   "zh": {
    "who": "",
    "text": "院门上贴着你要回来的那张签：「等的人会回来」。"
   },
   "en": {
    "who": "",
    "text": "The slip you took back is pinned to the gate: \"The one you wait for will come back.\""
   }
  }
 },
 "keyFound": {
  "c2_reveal": {
   "zh": {
    "lines": {
     "3": "樱桃叼着一张签呢。还好，它已经跟你回家了。"
    },
    "next": "樱桃叼着签回来了。签上写了什么？",
    "cta": "继续"
   },
   "en": {
    "lines": {
     "3": "Blossom has a slip in her mouth. Good thing she already came home with you."
    },
    "next": "Blossom came back with the slip in her mouth. What does it say?",
    "cta": "Continue"
   }
  },
  "c4_reveal": {
   "zh": {
    "next": "幽幽在等柯琳，那月月在等谁？焰焰已经在你身边了。"
   },
   "en": {
    "next": "Wisp waits for Corinne. Then who is Luna waiting for? Ember is already by your side."
   }
  },
  "c5_reveal": {
   "zh": {
    "next": "幽幽已经和你交上朋友，旧门就要打开了。"
   },
   "en": {
    "next": "Wisp is already your friend. The old door is about to open."
   }
  }
 },
 "hintFound": {
  "c2": {
   "0": {
    "zh": {
     "next": "原来樱桃平时就待在最高的枝头。"
    },
    "en": {
     "next": "So that is where Blossom likes to sit: the very top branch."
    }
   },
   "1": {
    "zh": {
     "next": "她也在找樱桃。可樱桃已经跟你回家了。"
    },
    "en": {
     "next": "She is after Blossom too. But Blossom already came home with you."
    }
   }
  },
  "c4": {
   "0": {
    "zh": {
     "next": "原来焰焰平时睡在这里，石头才这么暖。"
    },
    "en": {
     "next": "So this is where Ember sleeps; that is why the stones are warm."
    }
   },
   "2": {
    "zh": {
     "lines": [
      "岩缝里还留着一缕火光，是焰焰走过时留下的。"
     ],
     "next": "这条山道，就是汤圆小时候迷路的地方。"
    },
    "en": {
     "lines": [
      "A thread of fire still glows in a crack, left where Ember walked."
     ],
     "next": "This mountain path is where Mochi once got lost."
    }
   }
  },
  "c5": {
   "0": {
    "zh": {
     "next": "月月真的在门后。幽幽还蹲在门口，却回头看着你。"
    },
    "en": {
     "next": "Luna really is behind the door. Wisp still sits by it, but she looks back at you."
    }
   },
   "1": {
    "zh": {
     "next": "幽幽闻了闻糖，尾巴轻轻摇了一下。"
    },
    "en": {
     "next": "Wisp sniffs it, and her tail gives a small swish."
    }
   },
   "2": {
    "zh": {
     "title": "发亮的石盘",
     "lines": [
      "月光照在石盘上，上面的字一点点亮起来。"
     ]
    },
    "en": {
     "title": "The glowing dial",
     "lines": [
      "Moonlight falls on the stone dial, and its words light up one by one."
     ]
    }
   }
  }
 },
 "play": {
  "zh": {
   "title": "院子里能做的事",
   "lines": [
    {
     "who": "",
     "text": "🐾 收集 20 种猫：住满了，院子就能留下。"
    },
    {
     "who": "",
     "text": "⚔️ 双猫合击 · 觉醒：两只猫结成纽带，会觉醒新招。"
    },
    {
     "who": "",
     "text": "🧶 工坊：让猫咪干活赚金币，金币用来养猫。"
    },
    {
     "who": "",
     "text": "🗺️ 解锁地图 · 发现外婆藏的秘密。"
    }
   ],
   "cta": "知道了"
  },
  "en": {
   "title": "What you can do in the yard",
   "lines": [
    {
     "who": "",
     "text": "🐾 Collect 20 cat breeds: a full yard stays yours."
    },
    {
     "who": "",
     "text": "⚔️ Duo attacks · Awaken: two cats form a bond and awaken new moves."
    },
    {
     "who": "",
     "text": "🧶 Workshop: put cats to work for coins, and spend the coins raising them."
    },
    {
     "who": "",
     "text": "🗺️ Unlock maps · find the secrets Grandma hid."
    }
   ],
   "cta": "Got it"
  }
 }
};
// Before i18n.js loads, follow the page language so the title never flashes the other language.
const en=()=>{const l=window.MorrowwishI18n?.get?.();return l?l!=='zh':!/^zh/i.test(document.documentElement.lang||navigator.language||'');};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const L=o=>o?(en()?o.en:o.zh):null;
const GOAL=20,LETTER_FISH=3;
const ORDER=['c1_open','c1_note','c1_end','c2_open','c2_reveal','c2_end','c3_open','c3_reveal','c3_end','c4_open','c4_reveal','c4_end','c5_open','c5_reveal','c5_end'];
const KEY={c2:'yinghua',c3:'lanbao',c4:'jinwu',c5:'youling'};
const REGION={c1:'home',c2:'sakura',c3:'creek',c4:'volcano',c5:'ruins'};
// No new art: a speaker shows as a text badge (first character), cats keep their existing art in the yard.
// Before the start tap the save is not loaded yet (game.start() loads it), so the title reads a copy of the saved game.
let titleSnap=null;
function S(){
 if(window.__CAT_BOND_STARTED__){titleSnap=null;return window.State?.S||null;}
 if(!titleSnap){try{const raw=localStorage.getItem('catbond_save_v1');titleSnap=raw?JSON.parse(raw):{cats:[],catchCount:0};}catch(e){titleSnap={cats:[],catchCount:0};}}
 return titleSnap;
}
function V(){
 const s=S();if(!s)return null;
 const v=s.vipStory&&typeof s.vipStory==='object'?s.vipStory:(s.vipStory={});
 if(!v.seen||typeof v.seen!=='object')v.seen={};
 if(!v.base||typeof v.base!=='object')v.base={};
 if(!v.letters||typeof v.letters!=='object')v.letters={opened:0};
 v.play=+v.play||0;
 return v;
}
function kinds(){return new Set((S()?.cats||[]).map(c=>c.species)).size;}
function owns(id){return (S()?.cats||[]).some(c=>c.species===id);}
function countOf(id){return (S()?.cats||[]).filter(c=>c.species===id).length;}
// The key cat must be befriended in this chapter: a 幽幽 already met in the creek does not open the ruins door.
// A 3rd befriend of a breed is a reunion (game.js adds no cat, it bumps dex), so the dex count since the chapter opened counts too.
function dexOf(id){return (S()?.dex?.[id])|0;}
function keyNew(ch){const v=V();if(!KEY[ch])return false;if(countOf(KEY[ch])>(v.baseKey?.[ch]??countOf(KEY[ch])))return true;
 v.baseDex=v.baseDex||{};if(v.seen[ch+'_open']&&v.baseDex[ch]==null)v.baseDex[ch]=dexOf(KEY[ch]);
 return v.baseDex[ch]!=null&&dexOf(KEY[ch])>v.baseDex[ch];}
function battles(){return (S()?.aiProfile?.battles)|0;}
// Fights since a chapter opened (win or lose). Saves from before this rule start counting when first asked.
const REVEAL_FIGHTS={c2:3,c3:3,c4:3,c5:2};
function fightsSince(ch){const v=V();v.openFights=v.openFights||{};if(!v.seen[ch+'_open'])return 0;if(v.openFights[ch]==null)v.openFights[ch]=battles();return battles()-v.openFights[ch];}
function today(){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function chapterOf(id){return id.slice(0,2);}
function nextBeat(){const v=V();if(!v)return null;return ORDER.find(id=>!v.seen[id])||null;}
function curChapter(){const v=V();if(!v)return 1;let c=1;for(let i=1;i<=5;i++)if(v.seen['c'+i+'_open'])c=i;return c;}
function game(){return window.UI?.game||null;}
function inRegion(rid){const g=game();if(!g)return false;
 if(rid==='home')return g.scene==='yard'||(g.scene==='map'&&(window.WorldMap?.currentRegion?.id||window.WorldMap?.currentRegion)==='home');
 const cur=window.WorldMap?.currentRegion;return g.scene==='map'&&!!cur&&(cur.id||cur)===rid;}
function due(id){
 const v=V(),s=S();if(!v||!s)return false;
 const ch=chapterOf(id),gained=kinds()-(v.base[ch]??kinds());
 if(id==='c1_open')return true;
 if(id==='c1_note')return (s.catchCount|0)>=1;
 if(id==='c1_end')return kinds()>=3||v.play>=150;
 if(id.endsWith('_open'))return inRegion(REGION[ch]);
 if(id.endsWith('_reveal'))return gained>=2||keyNew(ch)||fightsSince(ch)>=(REVEAL_FIGHTS[ch]||3);
 // A chapter ends on its key cat (the text needs it); chapter 3's close needs no cat, so 4 new kinds also close it.
 if(id.endsWith('_end'))return keyNew(ch)||(ch==='c3'&&gained>=4);
 return false;
}
// Safe moment: the game has started, no battle, no panel, no befriend card, the page is visible.
function calm(){
 const g=game();if(!g||document.hidden)return false;
 const intro=document.getElementById('intro');if(intro&&!intro.classList.contains('hide'))return false;
 if(g.scene!=='yard'&&g.scene!=='map')return false;
 if(g.battle)return false;
 // On the region map, wait until the cat stands still: a walk can end in a wild-cat encounter.
 if(g.scene==='map'){const w=window.WorldMap?.view;if(!w||w.target)return false;
  // A held stick or keys move the cat with no target: wait until it has stood still since the last tick.
  const moved=lastPos&&Math.hypot(w.px-lastPos.x,w.py-lastPos.y)>0.5;lastPos={x:w.px,y:w.py};if(moved)return false;}
 else lastPos=null;
 if(document.querySelector('#panel.open,#cb-befriend'))return false;
 return true;
}
// ---------- the story card (one at a time, never over a fight) ----------
let card=null;
function lineHtml(l){
 const who=en()?(l.whoEn??l.who):l.who;
 // A line about another secret only reads that way once it is found (secrets come in any order).
 const text=l.ifLore&&!V()?.lore?.[l.ifLore]?l.alt:l.text;
 return '<p class="cbs-line'+(who?'':' cbs-narr')+'">'+(who?'<span class="cbs-face" aria-hidden="true">'+esc(String(who).slice(0,1))+'</span><b>'+esc(who)+'</b>':'')+'<span>'+esc(text)+'</span></p>';
}
function showCard(b,opts={}){
 closeCard();
 const t=L(b);if(!t)return;
 const el=document.createElement('section');el.className='cbs-card';el.setAttribute('role','dialog');el.setAttribute('aria-label',t.title);
 el.dataset.beat=opts.id||'';
 el.innerHTML='<div class="cbs-head"><span class="cbs-ch">'+esc(opts.chapter||'')+'</span><h3>'+esc(t.title)+'</h3></div>'+
  (t.lines||[]).map(lineHtml).join('')+(t.next?'<p class="cbs-next">'+esc(String(t.next).replace(/\b1\/20\b/,kinds()+'/'+GOAL))+'</p>':'')+
  (opts.choice?'<div class="cbs-choice"><p>'+esc(L(opts.choice).q)+'</p><button type="button" data-pick="a">'+esc(L(opts.choice).a)+'</button><button type="button" data-pick="b">'+esc(L(opts.choice).b)+'</button></div>'
   :'<button type="button" class="cbs-ok">'+esc(t.cta||(en()?'Continue':'继续'))+'</button>');
 // A backdrop takes every tap while the card is up, so no tap under it starts a fight. (The map itself only pauses
 // for #panel; calm() and flush() wait for the cat to stand still before a card shows.)
 const bd=document.createElement('div');bd.className='cbs-backdrop';bd.appendChild(el);
 // r20: the one exit. A card that comes due while a line is being read (or in a fight, or under a panel) is held
 // hidden; the tick shows it once that line has had its reading time, and its tap guard starts then.
 bd.hidden=cardBlocked(true);bd._shownAt=bd.hidden?0:Date.now();
 (document.getElementById('stage')||document.body).appendChild(bd);
 // Human pace A2: a tap in the first 0.5 s after the card shows does not close it (a tap meant for the game).
 // C4: on a card with one Continue button, a tap anywhere on the card or its backdrop continues (no extra confirm);
 // a card with a choice waits for a choice button.
 const early=()=>!bd._shownAt||Date.now()-bd._shownAt<CARD_GUARD_MS;
 const ok=()=>{if(early()||card!==bd)return;closeCard();opts.done?.();};
 el.querySelector('.cbs-ok')?.addEventListener('click',e=>{e.stopPropagation();ok();});
 if(!opts.choice)bd.addEventListener('click',ok);
 el.querySelectorAll('[data-pick]').forEach(btn=>btn.addEventListener('click',e=>{e.stopPropagation();if(early()||card!==bd)return;closeCard();opts.done?.(btn.dataset.pick);}));
 card=bd;
}
// Human pace A2/A5: the tap guard on a new card, and the quiet gap after a card or result panel closes before the next card.
const CARD_GUARD_MS=500,CARD_GAP_MS=600;let lastClose=0;
// r20: a story card is held while a fight runs, a panel or the befriend card is open, or (for a card not yet shown) a
// timed line is being read. A card already on screen is never hidden by a new line (toasts queue while it is up).
const lineRead=()=>!!window.Game?.lineBeingRead?.();
function cardBlocked(notShown){const g=game();return !!(g&&(g.scene==='battle'||g.battle))||!!document.querySelector('#panel.open,#cb-befriend')||(!!notShown&&lineRead());}
function closeCard(){if(card)lastClose=Date.now();card?.remove();card=null;}
function chapterName(ch){const c=TEXT.chapters.find(x=>x.id===ch);return c?L(c).name:'';}
// The card for a beat after the save's own variants (key cat already home, the chapter-2 slip in chapter 4).
function beatFor(id){
 const v=V(),ch=chapterOf(id);
 let beat=TEXT.beats[id];
 // Chapter 2's choice (the wish slip) pays off in chapter 4: 柯琳 remembers what you did.
 // A reveal that lands after its key cat is already befriended (e.g. 樱桃 as the 2nd new kind) drops its "go find" lines.
 if(id.endsWith('_reveal')&&keyNew(ch)&&TEXT.keyFound?.[id]){const k=TEXT.keyFound[id],swap=(b,kk)=>({...b,...(kk.next?{next:kk.next}:{}),...(kk.cta?{cta:kk.cta}:{}),lines:b.lines.map((l,i)=>kk.lines&&kk.lines[i]?{...l,text:kk.lines[i],ifLore:undefined}:l)});
  beat={zh:swap(beat.zh,k.zh),en:swap(beat.en,k.en)};}
 // The slip echo takes over 柯琳's first line (keeping that line's backstory), so the card stays at 4 lines.
 if(id==='c4_reveal'&&v.slip&&TEXT.echo[v.slip]){const e=TEXT.echo[v.slip],put=(b,x)=>({...b,lines:b.lines.map((l,i)=>i===1?{...l,text:x.merged,ifLore:undefined}:l)});beat={zh:put(beat.zh,e.zh),en:put(beat.en,e.en)};}
 return beat;
}
function showPlay(){const v=V();if(!v||!TEXT.play||v.seen.c1_play||!v.playDue)return false;
 if(lineRead())return false;   // r15/r20: the calm tick shows it once the line is read
 v.seen.c1_play=Date.now();delete v.playDue;save();
 showCard(TEXT.play,{id:'c1_play',chapter:en()?'Tips':'提示',done:()=>{save();refreshAll();}});return true;}
function playBeat(id){
 const v=V();v.seen[id]=Date.now();
 // Supervisor (story-6 r2): c1_note is marked seen as it opens, so a reload under it must not lose the 提示 card.
 if(id==='c1_note'&&TEXT.play&&!v.seen.c1_play)v.playDue=1;
 const ch=chapterOf(id);
 if(id.endsWith('_reveal')){v.revealAt=v.revealAt||{};v.revealAt[ch]=S().catchCount|0;}
 if(id.endsWith('_open')){v.base[ch]=kinds();v.baseKey=v.baseKey||{};if(KEY[ch]){v.baseKey[ch]=countOf(KEY[ch]);v.baseDex=v.baseDex||{};v.baseDex[ch]=dexOf(KEY[ch]);}v.openFights=v.openFights||{};v.openFights[ch]=battles();}
 const beat=beatFor(id);
 const isLast=id==='c5_end',isSlip=id==='c2_end';
 showCard(beat,{id,chapter:chapterName(ch),choice:isLast?TEXT.choice:isSlip?TEXT.choice2:null,done:pick=>{
  if(isSlip)v.slip=pick==='a'?'gave':'kept';
  if(isLast){v.choice=pick==='a'?'corinne':'yard';endingCheck(true);}
  save();refreshAll();
  // First-play steer (PA 12-24): the title's four gameplay lines move to right after fight 1, each glossed (纽带, 觉醒, 工坊).
  if(id==='c1_note')setTimeout(showPlay,CARD_GAP_MS+50);   // A5: 0.6 s of quiet before the Tips card
 }});
 save();
}
function endingFor(){const v=V();if(kinds()<GOAL)return 'C';return owns('yuelian')&&v.choice==='corinne'?'B':'A';}
function endingCard(e){
 const v=V();let card_=TEXT.endings[e];
 // Every ending remembers the chapter-2 wish slip.
 if(v.slip&&TEXT.slipEnd?.[v.slip]){const x=TEXT.slipEnd[v.slip];card_={...card_,zh:{...card_.zh,lines:[...card_.zh.lines,x.zh]},en:{...card_.en,lines:[...card_.en.lines,x.en]}};}
 if(e==='A'&&card_.cause){const c=card_.cause[v.choice==='yard'?'yard':'luna'];const sub=(b,t,n)=>({...b,next:n||b.next,lines:b.lines.map(l=>l.text==='@cause'?{who:'',text:t}:l)});card_={...card_,zh:sub(card_.zh,c.zh,c.next?.zh),en:sub(card_.en,c.en,c.next?.en)};}if(e==='C'&&v.choice==='corinne'&&card_.zh.keyLine){card_={zh:{...card_.zh,lines:[...card_.zh.lines,card_.zh.keyLine]},en:{...card_.en,lines:[...card_.en.lines,card_.en.keyLine]}};}
 return card_;
}
function endingCheck(force){
 const v=V();if(!v||!v.seen.c5_end||!v.choice)return false;
 const e=endingFor();
 if(!force&&v.ending===e)return false;
 if(!force&&v.ending&&e==='C')return false;
 v.ending=e;v.endings=v.endings||{};v.endings[e]=Date.now();
 const card_=endingCard(e);
 showCard(card_,{id:'end_'+e,chapter:en()?'Ending':'结局',done:()=>{save();refreshAll();}});
 save();return true;
}
// ---------- 外婆的信: one letter a day ----------
function letterState(){
 const v=V();if(!v)return null;const l=v.letters;const d=today();
 if(l.day!==d){
  // A new day opens the next letter, unless yesterday's is still unread (it waits, no penalty).
  if(l.day==null||l.claimed){if(l.claimed)l.opened=Math.min(TEXT.letters.length,(l.opened|0)+1);l.claimed=false;l.start={catch:S().catchCount|0,battles:battles()};}
  l.day=d;
 }
 if(!l.start)l.start={catch:S().catchCount|0,battles:battles()};
 const idx=l.opened|0;const all=idx>=TEXT.letters.length;
 const def=all?null:TEXT.letters[idx];
 const done=!!def&&(def.kind==='fight'?battles()>l.start.battles:(S().catchCount|0)>l.start.catch);
 return {idx,def,done,claimed:!!l.claimed,all};
}
// Scorer B at aa40dfaba (zh 390 late run: a letter opened from the Story panel during a fight was hidden after 0.2-0.67 s,
// because a card never shows over a fight, A4): the letter button is not offered while a fight runs.
function inFight(){const g=game();return !!(g&&(g.battle||g.scene==='battle'));}
function claimLetter(){
 if(inFight())return;
 const st=letterState();if(!st||!st.def||!st.done||st.claimed)return;
 const v=V();v.letters.claimed=true;const s=S();s.fish=(s.fish|0)+LETTER_FISH;
 const t=L(st.def);
 showCard({zh:{title:st.def.zh.title,lines:[{who:'外婆',text:st.def.zh.body}],next:'🐠 +'+LETTER_FISH+' · '+(st.def.zh.tomorrow||''),cta:'收好'},
           en:{title:st.def.en.title,lines:[{who:'外婆',whoEn:'Grandma',text:st.def.en.body}],next:'🐠 +'+LETTER_FISH+' · '+(st.def.en.tomorrow||''),cta:'Keep it'}},{id:'letter',chapter:en()?'Grandma\'s letters':'外婆的信'});
 save();refreshAll();window.UI?.game?.refreshHUD?.();
}
function letterLine(){
 const st=letterState();if(!st)return '';const E=en(),n=TEXT.letters.length;
 if(st.all)return E?'All '+n+' letters read · mid-autumn is coming':'7 封信都读完了 · 中秋快到了';
 const t=L(st.def);
 if(st.claimed&&st.idx+1>=n)return E?'All '+n+' letters read · mid-autumn is coming':'7 封信都读完了 · 中秋快到了';
 if(st.claimed){const nx=TEXT.letters[st.idx+1];return (E?'📮 Tomorrow: letter '+(st.idx+2)+'/'+n:'📮 明天：第 '+(st.idx+2)+'/'+n+' 封信')+(nx?' · '+String(L(st.def).tomorrow||'').replace(E?/^(Tomorrow's letter: |Tomorrow is )/:/^(明天的信：|明天是)/,'').replace(/^./,c=>c.toUpperCase()):'');}
 return (E?'📮 Today: letter '+(st.idx+1)+'/'+n+' · ':'📮 今天：第 '+(st.idx+1)+'/'+n+' 封信 · ')+(st.done?(E?'ready to open':'可以拆开了'):t.task);
}
// ---------- the title block and the yard pill ----------
function titleBlock(){
 const intro=document.getElementById('intro');if(!intro||!S())return;
 // The one-step start tip is for a first visit only; once the first friend is made it is noise (VIP live run 12-24).
 const tip=intro.querySelector('.intro-guide');if(tip)tip.hidden=!!V()?.seen?.c1_note;
 let el=document.getElementById('cbs-title');
 if(!el){el=document.createElement('div');el.id='cbs-title';const g=intro.querySelector('.intro-guide');(g?.parentNode||intro).insertBefore(el,g||null);}
 // First play (PA first-play steer 12-24, owner: 「上来就搞得莫名其妙」): a fresh title is the logo, one line (the
 // one-step start tip) and the button. The paragraph always goes; the slogan, the four chips and the goal block wait
 // for the first friend (after fight 1 the c1_play card says the same four lines, glossed). Reset stays main.js's call
 // (it shows for any save, an unreadable one included).
 const fresh=!(S().catchCount>0),hide=(n,on)=>{if(n)n.style.display=on?'none':'';};
 hide(intro.querySelector(':scope > p:not([id])'),true);
 hide(intro.querySelector('.intro-gallery-caption'),fresh);hide(intro.querySelector('.intro-features'),fresh);
 hide(el,fresh);
 const E=en(),v=V(),k=kinds(),ch=curChapter();
 el.innerHTML='<b>'+(E?'Cats in the yard ':'院里的猫 ')+k+'/'+GOAL+'</b> · '+esc(chapterName('c'+ch))+'<br><span>'+esc(letterLine())+'</span>'+
  (v.ending?'<br><span>'+(E?'Ending reached: ':'已到达结局：')+esc(L(TEXT.endings[v.ending]).title)+'</span>':'');
}
function pill(){
 const hud=document.getElementById('hud');if(!hud||!S())return;
 let b=document.getElementById('cbs-pill');
 if(!b){b=document.createElement('button');b.type='button';b.id='cbs-pill';b.className='hud-pill';b.addEventListener('click',openStory);
  const sp=hud.querySelector('.hud-spacer');hud.insertBefore(b,sp||null);}
 const st=letterState(),dot=st&&st.def&&st.done&&!st.claimed;
 b.innerHTML='<span class="ico">📖</span><span>'+kinds()+'/'+GOAL+'</span>'+(dot?'<i class="cbs-dot"></i>':'');
 b.setAttribute('aria-label',(en()?'Story and letters · cats in the yard ':'故事和外婆的信 · 院里的猫 ')+kinds()+'/'+GOAL);
}
// A locked place says how to open it, in the map's own words (explore the place before it, or the team level).
function unlockHint(reg){const h=window.WorldMap?.unlockHint?.(reg)||'';return h?(en()?'Not open yet: ':'还没解锁：')+h:'';}
// While a chapter waits for its key cat, the place it lives keeps one roaming (the end needs that cat; a random roll must not gate it).
// Chapter 4's 焰焰 too: its natural roll is 1 in 15 per roamer, and the map's legendary trail (clues, then a tracked 焰焰) still adds its own on top.
function wantCat(rid){const v=V();if(!v||!window.__CAT_BOND_STARTED__)return null;
 for(const ch of ['c2','c3','c4','c5'])if(REGION[ch]===rid&&v.seen[ch+'_reveal']&&!v.seen[ch+'_end']&&!keyNew(ch))return KEY[ch];
 return null;}
// A chapter's key cat stays out of the normal spawns until its reveal has played, so the reveal, the clue cards and the
// end come one at a time (樱桃 as the 2nd new kind, or 幽幽 met in the creek in chapter 3, fired them back to back).
// 月月 (the true-ending cat) waits for c5_reveal too (director run 3 #21: she was a normal spawn before it).
const HOLD=Object.assign({},KEY,{c5luna:'yuelian'});
function holdCat(id){const v=V();if(!v||!window.__CAT_BOND_STARTED__)return false;
 for(const k of Object.keys(HOLD))if(HOLD[k]===id)return !v.seen[k.slice(0,2)+'_reveal'];
 return false;}
// 火山口 and 月影遗迹 open sooner once the chapter before them has ended (their gates took 5-6 fights with no story):
// half the explore target and 1 team level less, only while the story waits on that place. 樱花林 and 溪谷 keep their gates.
// Director run 3 #19: half was not enough for 月影遗迹 (6 extra 火山口 fights after a short c4), so while c5 waits on it
// the gate is open (2); 火山口 keeps the half gate (1).
function gateEase(rid){const v=V();if(!v||!window.__CAT_BOND_STARTED__)return 0;
 for(const i of [4,5])if(REGION['c'+i]===rid)return v.seen['c'+(i-1)+'_end']&&!v.seen['c'+i+'_open']?(i===5?2:1):0;
 return 0;}
// A place whose secret is not found yet shows a glow on its secret relic (drawn by the map) and says so once per visit.
function cueLore(rid){const v=V();return !!(v&&window.__CAT_BOND_STARTED__&&PLACES.includes(rid)&&!v.lore?.[rid]);}
let cuedAt=null;
function openStory(){
 const UI=window.UI;if(!UI?.panel)return;const E=en(),v=V(),k=kinds(),cur=curChapter();
 const rows=TEXT.chapters.map((c,i)=>{const n=i+1,id=c.id,done=!!v.seen[id+'_end'],open=!!v.seen[id+'_open'];
  const ready=!open&&!done&&i>0&&!!v.seen[TEXT.chapters[i-1].id+'_end'];
  const reg=window.WorldMap?.regionById?.(REGION[id]),place=E?(reg?.sub||REGION[id]):(reg?.name||REGION[id]);
  const st=done?'✓':open||ready?'▶':'🔒';
  if(ready)return '<li class="now"><b>'+st+' '+esc(L(c).name)+'</b><span>'+esc(E?'Next: go to '+place+' on the map. ':'下一步：在地图上去'+place+'。')+esc(L(c).want)+(reg?.unlock&&window.WorldMap?.isUnlocked&&!window.WorldMap.isUnlocked(REGION[id])?'<br>'+esc(unlockHint(reg)):'')+'</span></li>';
  return '<li class="'+(done?'done':open?'now':'locked')+'"><b>'+st+' '+esc(L(c).name)+'</b><span>'+(open||n===cur?esc(L(c).want):(E?'Locked: finish the chapter before it':'未解锁：先读完上一章'))+'</span></li>';}).join('');
 const ends=['B','A','C'].map(e=>{const got=v.endings?.[e];return '<li class="'+(got?'done':'locked')+'"><b>'+(got?'✓ '+esc(L(TEXT.endings[e]).title):'🔒 ？？？')+'</b></li>';}).join('');
 const st=letterState();
 const letter=st?.all?'<p>'+esc(letterLine())+'</p>':'<p>'+esc(letterLine())+'</p>'+(st?.done&&!st.claimed&&!inFight()?'<button type="button" class="btn gold" id="cbs-open-letter">'+(E?'Open today\'s letter 🐠+'+LETTER_FISH:'拆开今天的信 🐠+'+LETTER_FISH)+'</button>':'');
 UI.panel('<span class="card-close">×</span><h2>📖 '+(E?'Story':'故事')+' <span class="tiny">VIP</span></h2>'+
  '<p class="sub">'+(E?'Cats in the yard: <b>'+k+'/'+GOAL+'</b> by mid-autumn, or the yard is sold. Kittens born in the warm nest count too.':'院里的猫：<b>'+k+'/'+GOAL+'</b> 种。中秋前住不满，院子就要卖掉。暖窝里生的小猫也算。')+'</p>'+
  '<section class="cbs-letters"><h3>'+(E?'Grandma\'s letters':'外婆的信')+' <span class="tiny">'+Math.min(TEXT.letters.length,(v.letters.opened|0)+(v.letters.claimed?1:0))+'/'+TEXT.letters.length+'</span></h3>'+letter+'</section>'+
  '<section class="cbs-secrets"><h3>'+(E?'Secrets':'秘密')+' <span class="tiny">'+PLACES.filter(r=>v.lore?.[r]).length+'/'+PLACES.length+'</span></h3><ul>'+
   PLACES.map(r=>{const got=v.lore?.[r];const reg=window.WorldMap?.regionById?.(r);const place=E?(reg?.sub||r):(reg?.name||r);
    return '<li class="'+(got?'done':'locked')+'"><b>'+(got?'✓ '+esc(L(TEXT.lore[r]).title):'🔒 '+esc(place)+(E?': find the glowing ✨ thing on its map':'：去它的地图上找发光的 ✨'))+'</b></li>';}).join('')+'</ul></section>'+
  '<section class="cbs-chapters"><h3>'+(E?'Chapters':'章节')+'</h3><ol>'+rows+'</ol></section>'+
  '<section class="cbs-endings"><h3>'+(E?'Endings':'结局')+'</h3><ul>'+ends+'</ul></section>');
 document.getElementById('cbs-open-letter')?.addEventListener('click',()=>{if(inFight())return;UI.closeAll?.();claimLetter();});
}
function save(){if(!window.__CAT_BOND_STARTED__)return;try{window.State?.save?.();}catch(e){}}
function refreshAll(){try{titleBlock();pill();}catch(e){}}
// ---------- between fights: while you look for a chapter's key cat, every 2 friends bring a small story beat ----------
function hintCheck(){
 const v=V(),s=S();if(!v||!s)return false;v.hint=v.hint||{};v.revealAt=v.revealAt||{};
 for(const ch of ['c2','c3','c4','c5']){
  if(!v.seen[ch+'_reveal']||v.seen[ch+'_end'])continue;
  if(v.revealAt[ch]==null){v.revealAt[ch]=s.catchCount|0;continue;}
  const since=(s.catchCount|0)-v.revealAt[ch],list=TEXT.hints[ch]||[];
  for(let i=0;i<list.length;i++){const k=ch+'_'+i;if(v.hint[k]||since<2*(i+1))continue;showHint(ch,i,false);return true;}
 }
 return false;
}
// A clue card that plays after its key cat is already home (cluesFirst) reads that way, like a reveal's keyFound text.
function hintFor(ch,i){let h=TEXT.hints[ch][i];const k=keyNew(ch)&&TEXT.hintFound?.[ch]?.[i];if(!k)return h;
 const swap=(b,kk)=>({...b,...(kk.title?{title:kk.title}:{}),...(kk.next?{next:kk.next}:{}),lines:b.lines.map((l,j)=>kk.lines&&kk.lines[j]?{...l,text:kk.lines[j]}:l)});
 return {...h,zh:swap(h.zh,k.zh),en:swap(h.en,k.en)};}
function showHint(ch,i,chain){const v=V(),k=ch+'_'+i;v.hint=v.hint||{};v.hint[k]=Date.now();
 showCard(hintFor(ch,i),{id:'hint_'+k,chapter:chapterName(ch),done:()=>{save();refreshAll();if(chain)setTimeout(()=>{flushPos=null;flush();},CARD_GAP_MS+50);}});save();}
// A chapter that ends before its clue cards were seen (the key cat befriended right after the reveal) plays the unseen
// clue cards first, one per card, then the end card. The key cat is never held back, so no chapter can stall.
function cluesFirst(id){
 if(!id.endsWith('_end'))return false;const v=V(),ch=chapterOf(id),list=TEXT.hints[ch]||[];v.hint=v.hint||{};
 for(let i=0;i<list.length;i++)if(!v.hint[ch+'_'+i]){showHint(ch,i,true);return true;}
 return false;}
// ---------- secrets: the first find in each place tells a piece of the backstory ----------
const PLACES=['home','sakura','creek','volcano','ruins'];
function loreCheck(){
 const v=V(),s=S();if(!v||!s)return false;v.lore=v.lore||{};
 for(const rid of PLACES){
  if(v.lore[rid]||!inRegion(rid)||rid==='home'&&game()?.scene!=='map')continue;
  const n=(s.worldmap?.regions?.[rid]?.nodes||[]).length;if(n<1)continue;
  v.lore[rid]=Date.now();
  const r=window.WorldMap?.regionById?.(rid);
  showCard(TEXT.lore[rid],{id:'lore_'+rid,chapter:en()?(r?.sub||rid):(r?.name||rid),done:()=>{save();refreshAll();}});save();return true;
 }
 return false;
}
// ---------- 陈叔 at the 小卖部: his line follows the story ----------
function chenStage(){const v=V();if(!v)return 'c1';if(v.ending)return 'end';
 for(const [k,id] of [['c5','c5_open'],['c4','c4_open'],['c3b','c3_reveal'],['c3','c3_open'],['c2','c1_end']])if(v.seen[id])return k;return 'c1';}
function chenLines(){const v=V(),st=chenStage(),out=[L(TEXT.chen[st])];
 if(v?.slip&&v.seen.c3_open&&st!=='end')out.push(L(TEXT.chen[v.slip]));return out;}
if(window.UI?.openShop){const os=window.UI.openShop;window.UI.openShop=function(){const r=os.apply(this,arguments);
 try{const h=document.querySelector('#panel .card h2');if(h&&!document.querySelector('#panel .cbs-chen')){const p=document.createElement('div');p.className='cbs-chen';
  p.innerHTML=chenLines().map(t=>'<p class="cbs-line"><span class="cbs-face" aria-hidden="true">'+(en()?'C':'陈')+'</span><b>'+(en()?'Mr. Chen':'陈叔')+'</b><span>'+esc(t)+'</span></p>').join('');h.after(p);}}catch(e){}
 return r;};}
// ---------- the tick: one beat at a time, only at a calm moment ----------
let calmFor=0,last=Date.now(),lastPos=null;
function tick(){
 const now=Date.now(),dt=Math.max(0,Math.min(5,(now-last)/1000));last=now;
 const v=V();if(!v)return;
 const g=game();
 if(g&&!document.hidden&&v.seen.c1_note&&(g.scene==='yard'||g.scene==='map'||g.scene==='battle'))v.play+=dt;
 refreshAll();
 if(g&&g.scene==='map'&&!g.battle&&window.WorldMap?.mode==='region'){const c=window.WorldMap?.currentRegion,rid=c&&(c.id||c);
  if(rid){const want=wantCat(rid);if(want)try{window.WorldMap?.ensureStoryCat?.(want);}catch(e){}
   if(cuedAt!==rid&&!card&&cueLore(rid)&&!document.querySelector('#panel.open,#cb-befriend')){cuedAt=rid;g.toast?.({zh:'✨ 这里有个发光的东西：走过去捡起来，看看外婆藏了什么。',en:'✨ Something here is glowing: walk over and pick it up to find Grandma\'s secret.'});}}
 }else if(g&&g.scene==='yard')cuedAt=null;
 if(card){const hide=cardBlocked(card.hidden);if(card.hidden&&!hide)card._shownAt=Date.now();card.hidden=hide;return;}   // r20: a held card comes back only once no line is being read
 if(!calm()||lineRead()){calmFor=0;return;}   // r15/r20: a line being read is not calm (Tips opened over 开始探索)
 calmFor+=dt;if(calmFor<1.2)return;
 if(showPlay()){calmFor=0;return;}
 if(endingCheck(false))return;
 const id=nextBeat();if(id&&due(id)){calmFor=0;if(!cluesFirst(id))playBeat(id);return;}
 if(loreCheck()){calmFor=0;return;}
 if(hintCheck())calmFor=0;
}
// A beat that came due during a fight shows as the result card (a win, or a loss / runaway card) closes, before the next walk can start an encounter
// (the calm timer alone let a player who went straight on miss c2_reveal by 2 befriends).
// null = something is still up (try again later); true/false = it ran (a card showed or nothing was due).
// flushPos: where the cat stood at the last try (set as the result card closes, cleared before a clue chain's next card).
let flushPos=null;
const mapPos=()=>{const g=game(),w=g&&g.scene==='map'&&window.WorldMap?.view;return w?{x:w.px,y:w.py}:null;};
function flush(){
 const g=game(),v=V();if(!g||!v||card||document.hidden||g.battle||(g.scene!=='yard'&&g.scene!=='map'))return null;
 if(Date.now()-lastClose<CARD_GAP_MS)return null;   // A5: at least 0.6 s of quiet after a card or result closes
 const intro=document.getElementById('intro');if(intro&&!intro.classList.contains('hide'))return null;
 if(document.querySelector('#panel.open,#cb-befriend'))return null;
 if(lineRead())return null;   // r13/r20: never over a line being read
 // Supervisor (story-6 r2): never show a card mid-walk, the walk can end in an encounter under the card (calm()'s rule).
 if(g.scene==='map'){const w=window.WorldMap?.view;if(!w||w.target)return null;
  const moved=flushPos&&Math.hypot(w.px-flushPos.x,w.py-flushPos.y)>0.5;flushPos={x:w.px,y:w.py};if(moved)return null;}
 calmFor=0;
 if(endingCheck(false))return true;
 const id=nextBeat();if(id&&due(id)){if(!cluesFirst(id))playBeat(id);return true;}
 return hintCheck();
}
// Director run 3 #8: in c2 the beat after 樱桃's result card waited a whole fight. One flush at the close was not
// enough (something still up, or the beat came due a moment later), and walking on keeps the calm timer at 0. The watch
// now tries at the close and again at 0.4, 1.2 and 2.5 s, stops once a card shows, and stays armed for the next panel
// close while something is still up.
function watchResult(){
 const panel=document.getElementById('panel');if(!panel||typeof MutationObserver!=='function')return;
 let result=false;
 const tryFlush=last=>{if(!result||panel.classList.contains('open'))return;const r=flush();if(r===true||(last&&r===false))result=false;};
 let wasOpen=false;
 // Human pace A2: a result card's buttons ignore taps in its first 0.5 s (the last battle tap must not close it unread).
 let resBtn=null,resAt=0;
 panel.addEventListener('click',e=>{if(Date.now()-resAt<CARD_GUARD_MS&&e.target?.closest?.('button')){e.preventDefault();e.stopImmediatePropagation();}},true);
 new MutationObserver(()=>{if(panel.classList.contains('open')){wasOpen=true;const rb=panel.querySelector('#cr-ok,#battle-recovery-ok');if(rb){result=true;if(rb!==resBtn){resBtn=rb;resAt=Date.now();}}}
  else if(wasOpen){wasOpen=false;lastClose=Date.now();if(!result)return;flushPos=mapPos();if(result){setTimeout(()=>tryFlush(false),CARD_GAP_MS+50);setTimeout(()=>tryFlush(false),1200);setTimeout(()=>tryFlush(true),2500);}}})
  .observe(panel,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});
}
const style=document.createElement('style');
style.textContent=
'.cbs-backdrop{position:absolute;inset:0;z-index:70;background:rgba(30,18,44,.28)}.cbs-backdrop[hidden]{display:none}'+
'.cbs-card{position:absolute;left:50%;top:calc(env(safe-area-inset-top,0px) + 64px);transform:translateX(-50%);width:min(92%,420px);z-index:70;'+
'background:#fffaf2;color:#3c2f45;border-radius:16px;box-shadow:0 8px 28px rgba(40,20,60,.35);padding:12px 14px 10px;font-size:14px;line-height:1.45;overflow:auto}'+
'.cbs-head{display:flex;flex-direction:column;gap:2px;margin-bottom:6px}.cbs-ch{font-size:11px;color:#8a6fa8;letter-spacing:.05em}.cbs-head h3{margin:0;font-size:16px}'+
'.cbs-line{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:5px 0}.cbs-line b{font-size:12px;color:#7b5ea7}.cbs-line>span:last-child{flex-basis:100%}'+
'.cbs-narr{font-style:italic;color:#5a4a66}.cbs-face{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#e9dcf7;color:#6b4f93;font-size:12px;font-weight:700}'+
'.cbs-next{font-weight:700;color:#b0436e;margin:8px 0 6px}.cbs-ok,.cbs-choice button{display:block;width:100%;min-height:44px;border:0;border-radius:12px;background:#7b5ea7;color:#fff;font-size:15px;font-weight:700;margin-top:6px}'+
'.cbs-choice{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cbs-choice p{grid-column:1/-1;margin:6px 0 0;font-weight:700}.cbs-choice button{margin-top:0;font-size:14px;padding:4px 6px}.cbs-choice button+button{background:#c98a3a}'+
'.cbs-card{max-height:calc(100% - 84px)}@media (max-height:700px){.cbs-card{top:calc(env(safe-area-inset-top,0px) + 58px);font-size:13px;line-height:1.38;padding:10px 12px 8px}.cbs-line{margin:3px 0}.cbs-head{margin-bottom:3px}.cbs-next{margin:5px 0 4px}.cbs-ok,.cbs-choice button{min-height:40px}}'+
'#cbs-title{margin:8px auto 4px;max-width:340px;padding:8px 12px;border-radius:12px;background:rgba(255,255,255,.72);color:#4a3a5c;font-size:13px;line-height:1.5;text-align:center}'+
'#cbs-pill{position:relative;border:0;font:inherit;color:inherit;cursor:pointer}.cbs-dot{position:absolute;top:-2px;right:-2px;width:8px;height:8px;border-radius:50%;background:#e8536b}'+
'.cbs-chen{margin:4px 0 8px;padding:8px 10px;border-radius:12px;background:#fff6e8}.cbs-secrets ul{list-style:none;padding:0;margin:0}.cbs-secrets li{padding:4px 0;font-size:13px}.cbs-secrets li.locked{opacity:.6}'+
'.cbs-chapters ol,.cbs-endings ul{list-style:none;padding:0;margin:0}.cbs-chapters li,.cbs-endings li{display:flex;flex-direction:column;padding:6px 0;border-bottom:1px solid rgba(0,0,0,.06)}'+
'.cbs-chapters li.locked,.cbs-endings li.locked{opacity:.6}.cbs-chapters li span{font-size:12px}';
document.head.appendChild(style);
window.addEventListener('morrowwish-language-change',()=>setTimeout(()=>{refreshAll();if(document.querySelector('#panel.open .cbs-chapters'))openStory();},0));
setInterval(tick,1000);
setTimeout(refreshAll,0);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchResult);else watchResult();
window.CBStory={TEXT,HOLD,wantCat,holdCat,gateEase,beatFor,endingCard,hintFor,flush,cluesFirst,cueLore,open:openStory,hintCheck,chenLines,chenStage,loreCheck,state:V,kinds,letterState,claimLetter,due,nextBeat,endingFor,_tick:tick};
})();
