/* Tiny Town VIP · 辞职那天 / Quit Day (DESIGN-FIGHTS.md rev 4, PA-approved 12-25).
   Day 0, before the sea town: four office fights, one per bad coworker and then the director.
   Each fight is a scene (one sentence per tap), a fight whose verb turns the foe's sin around, and a cartoon
   finisher that flattens the foe out of the story. Loaded only by the VIP index.html; stroll-ui.js starts it.
   Pace (SPEC-human-pace v2): cards wait for a tap (500 ms guard, 0.6 s after a card closes before anything new);
   coach lines wait for the player's act; timed text uses the shared readMs helper passed in by stroll-ui;
   every danger is scheduled through warnMs() (never under 1 s); at most 2 text blocks (#tfSay + #tfCoach). */
(function (G) {
  'use strict';
  var L = function (en, zh) { return { en: en, zh: zh }; };

  /* ---------- text ---------- */
  var TX = {
    chapter: L('Day 0 · Quit Day', '第 0 天 · 辞职那天'),
    open: L('Nine in the morning. You go back to hand in your letter. The lift opens. They are all there.', '早上九点，你回公司交辞职信。电梯门一开，他们都在。'),
    flashOpen: L('That night at 2 a.m., your boss texted: "On my desk by nine." You wrote back two words: "I quit."', '那天凌晨两点，周总发来：“明早九点前给我。”你只回了三个字：我辞职。'),
    go: L('Go', '走'), next: L('Continue ▸', '继续 ▸'), fight: L('Settle it', '算账'),
    retryTitle: L('Not this time', '这次没赢'),
    retry: L('The score isn\u2019t settled yet. Again?', '账还没算完。再来？'),
    again: L('Try again', '再来一次'), easier: L('Go easier', '轻松一点'), rest: L('Take a break', '先歇会儿'),
    pause: L('Paused. The office can wait.', '暂停一下。公司跑不了。'), pauseL: L('Pause', '暂停'), resume: L('Back to it', '继续'),
    arrive: L('You step off the bus. There\u2019s the sea.', '下了车，是海。'), headOut: L('Head out', '出门走走'),
    memory: L('You remember now: getting on that bus, you laughed out loud.', '你想起来了：那天坐上大巴，你笑出了声。'), backToday: L('Back to today', '回到今天'),
    hearts: L('Hearts', '心'), desk: L('Woks on your desk', '桌上的锅'), mine: L('Sheets snatched back', '抢回来的'), hers: L('Sheets she took', '被她拿走的'),
    toDesk: L('Way to his desk', '离他的桌子'), bar: L('Clock-out bar', '下班进度'), stage: L('Quit Day fight', '辞职那天'),
    laneL: L('Left lane', '左边'), laneR: L('Right lane', '右边'),
    wokLabels: [L('Late', '延期'), L('Bug', '漏洞'), L('Over budget', '超预算')],
    credit: L('Original author: you', '原作者：你'), toSea: L('To the Sea', '开往海边'), banner: L('Wise Leader', '领导英明'),
    bin: L('Recycling', '可回收'), ding: L('Ding! Home time', '叮——下班'), road: L('Leave on time', '准时下班'),
    quit: L('I quit.', '我辞职。'),
    who: { qin: L('Qin', '老秦'), lisa: L('Lisa', '丽莎'), zhuo: L('Zhuo', '小卓'), ma: L('Ma', '小马'), huang: L('Huang', '黄总监') }
  };
  var FOE = {
    qin: {
      name: L('Qin, the Blame Dodger', '甩锅王 · 老秦'), title: L('Throw the blame back', '把锅甩回去'),
      scene: [
        L('Last month the project crashed. In front of everyone, Qin pointed at you: "That was your part."', '上个月项目砸了，老秦当着全组指着你：“这块是你负责的。”'),
        L('You never touched that plan. You got the warning. He got promoted.', '那份方案你一个字都没碰过。你挨了处分，他升了组长。'),
        L('Today he blocks your desk with a stack of woks, each labelled with one of his mistakes. In this office, blame is a wok you get made to carry. "Sign for these before you go."', '今天他堵在你工位前，端着一摞锅，每口锅上写着他捅的娄子：“走之前，把锅签收一下。”')
      ],
      taunt: L('This one\u2019s on you!', '这锅你背定了！'),
      coach: L('Tap Throw back when the wok is in the gold ring', '锅进了金圈，就点「挡回去」'),
      act: L('Throw back', '挡回去'), finAct: L('Slam it', '扣上去'), finCoach: L('Hold Slam it', '按住「扣上去」'),
      fin: [L('BONG. Qin is stuck flat inside his own wok.', '当——！老秦被扣在了自己的锅底下。'), L('Nobody at the office ever saw Qin again.', '从那以后，公司里再没人见过老秦。')]
    },
    lisa: {
      name: L('Lisa, the Credit Thief', '抢功劳的 · 丽莎'), title: L('Take your credit back', '把功劳拿回来'),
      scene: [
        L('The plan you pulled three all-nighters for showed up in Lisa\u2019s presentation on Monday.', '你熬了三个通宵的方案，周一出现在丽莎的汇报里。'),
        L('The cover said: "by Lisa". The client clapped.', '封面写着：丽莎 出品。客户当场鼓掌。'),
        L('Today she\u2019s in the meeting room, sliding your files into her folder one by one: "You\u2019re leaving anyway."', '今天她坐在会议室，正把你的文件一张张往她的文件夹里塞：“反正你要走了嘛。”')
      ],
      taunt: L('Thanks for the plan, hon!', '谢谢你的方案哦～'),
      coach: L('She\u2019s reaching. Snatch that sheet back!', '她伸手了！快把那张纸抢回来！'),
      finAct: L('Show it', '放映'), finCoach: L('Tap Show it, let them all see', '点「放映」，让大家看看'),
      fin: [L('WHOOSH. Lisa is buried under the reports she copied and wheeled out with the recycling.', '哗——丽莎被自己抄来的汇报埋了，连人带纸进了回收车。')]
    },
    zhuo: {
      name: L('Zhuo, the Overtime King', '卷王 · 小卓'), title: L('Leave on time', '准时下班'),
      bridge: L('Ma says the director\u2019s in a meeting and you\u2019ll have to wait. You wait in the pantry until 5:59 p.m.', '小马说黄总在开会，让你等着。你在茶水间一直等到了下午五点五十九。'),
      scene: [
        L('Every night Zhuo posts: "Me at 2 a.m. again."', '小卓天天半夜发朋友圈：“又是凌晨两点的我。”'),
        L('Whenever you left at six, he sighed in front of the director: "Some people just don\u2019t want to work."', '你六点下班，他就在领导面前叹气：“有些人就是不想奋斗。”'),
        L('At 5:59 he shoves a new stack of tasks into your hands: "Finish these on your way out?"', '五点五十九，他把一摞新任务塞到你手里：“走之前，顺手做完吧？”')
      ],
      taunt: L('Come on, just a bit longer!', '年轻人，再坚持一下嘛！'),
      coachHold: L('Hold Clock out to fill the bar', '按住「下班」，攒满就能走'),
      coach: L('Let go to dodge', '松手躲开'),
      act: L('Clock out', '下班'), finAct: L('Push!', '推！'), finCoach: L('Tap Push!', '点「推！」'),
      fin: [L('RUMBLE. The Overtime King and his to-do roll are pressed flat as a doormat.', '轰——卷王连人带卷，被压成了一张煎饼。'), L('The roller drives off. All that\u2019s left on the road is one line: Leave on time.', '压路机开走了。路上只剩一行字：准时下班。')]
    },
    huang: {
      name: L('Director Huang', '黄总监'), title: L('Hand in the letter', '交辞职信'),
      scene: [
        L('Director Huang was your line manager. His favourite line: "This is for your own good."', '黄总监是你的直属领导，口头禅是：“我是为你好。”'),
        L('When you asked for a raise, he laughed: "Go look around. Nobody else would take you."', '你提加薪，他笑：“出去看看，没人要你。”'),
        L('The report your boss wanted by nine was Huang\u2019s job. He dumped it on you.', '周总凌晨要的那份东西，本该黄总监交，他转手就推给了你。'),
        L('Your boss is away on a trip, so the letter has to go to Director Huang.', '周总出差了，辞职信只能交给黄总监。'),
        L('At the office door, Ma the yes-man spreads his arms: "The director is busy. No one gets in!"', '办公室门口，小马张开双臂：“黄总在忙，谁也不见！”')
      ],
      p1Title: L('The yes-man shield', '马屁盾'), p2Title: L('His words', 'PUA 话术'), p3Title: L('Reach the desk', '冲到桌前'),
      maTaunt: L('Brilliant, sir!', '黄总英明！'),
      p1Coach: L('He\u2019s turned to suck up. Shove him now!', '他转身拍马屁了，现在推！'),
      p1Act: L('Shove', '推开'),
      maFin: [L('SLAP. Ma is flattened under the banner he gave the boss.', '啪——小马被自己送的锦旗盖平了。')],
      p2Coach: L('Now he talks. Pick a line and hit back.', '他开始说话了。选一句，顶回去。'),
      lines: [
        { say: L('This is for your own good.', '我是为你好。'), hit: L('If it\u2019s for my own good, start with a raise.', '为我好？那先给我涨工资。'), meek: L('You\u2019re right\u2026', '您说得对……') },
        { say: L('If you won\u2019t do it, plenty will.', '你不干，有的是人干。'), hit: L('Plenty of others? Go get them to do it.', '有的是人？那您找他们干去。'), meek: L('Let me think\u2026', '我再想想……') },
        { say: L('Young people need to put up with more.', '年轻人要多吃苦。'), hit: L('I did the suffering. You took the bonus.', '苦都让我吃了，福都让您享了。'), meek: L('OK, I\u2019ll stay late.', '好的，我加班。') },
        { say: L('Without this place, you\u2019re nothing.', '离开这儿，你什么都不是。'), hit: L('Out there, I get to be me.', '离开这儿，我才是我自己。'), meek: L('Then I\u2019ll stay\u2026', '那我不走了……') }
      ],
      p3Taunt: L('Just try walking out that door!', '你走出这个门试试！'),
      p3Coach: L('Tap left or right to switch lanes', '点左边或右边，换条道走'),
      p3Act: L('Switch lane', '换道'),
      finAct: L('Walk out', '走'), finCoach: L('Tap Walk out', '点「走」'),
      chase: L('You\u2019ll regret this!', '你会后悔的！'),
      fin: [
        L('WHOOSH. Director Huang is pressed flat as paper and blown away on the wind.', '呼——黄总监被压成了一张纸片，风一吹就飘走了。'),
        L('The doors close. Your phone lights up. Your boss: "Where are you?" You turn the screen off.', '车门关上。手机亮了，是周总：“人呢？”你按灭了屏幕。'),
        L('The city gets smaller in the window.', '窗外的城市越来越小。')
      ]
    }
  };
  var ORDER = ['qin', 'lisa', 'zhuo', 'huang'];

  /* ---------- rules (pure; node-tested by lw-fights.mjs) ---------- */
  var WARN_MIN = 1000;
  /* every threat's warning goes through here: assist ×1.5, never under the 1 s floor (F7) */
  function warnMs(ms, assist) { return Math.max(WARN_MIN, Math.round(ms * (assist ? 1.5 : 1))); }
  var NUM = {
    qin: { woks: 6, gap: 2200, flight: 1800, gold: 500, early: 400, late: 0, firstEarly: 650, firstLate: 150, lose: 3 },
    lisa: { sheets: 4, warn: 1200, gap: 2000, gapLate: 1600, two: 6, feint: 9, feintAt: 800, pairGap: 500, win: 10, lose: 3 },
    zhuo: { hold: 6000, drain: 0.05, hit: 0.4, hearts: 3, warnEarly: 1400, warnLate: 1100, pairGap: 800, fake: 6 },
    ma: { shoves: 3, face: 1400, turn: 1000, back: 1200, hearts: 3, dblWin: 800, dblGap: 400 },
    words: { hearts: 3, drift: 1200 },
    desk: { walk: 8000, throws: 7, warn: 1000, pairFrom: 4, minDiffLane: 800, knock: 1000, hearts: 3 }
  };
  /* Lisa reach i (0-based): from the 6th reach every other one uses both hands; from the 9th one in three is a feint */
  function lisaPlan(i) {
    var n = i + 1, N = NUM.lisa;
    var feint = n >= N.feint && (n - N.feint) % 3 === 1;
    var two = !feint && n >= N.two && (n - N.two) % 2 === 0;
    return { two: two, feint: feint, gap: n >= N.two ? N.gapLate : N.gap };
  }
  /* Zhuo's throws: [{at (ms of fight time), warn, fake}]; pairs land 0.8 s apart from throw 4; throw 6 falls short */
  function zhuoThrows(assist) {
    var N = NUM.zhuo, out = [], t = 2600;
    for (var k = 1; k <= 7; k++) {
      var w = warnMs(k <= 3 ? N.warnEarly : N.warnLate, assist);
      if (k <= 3) { out.push({ at: t, warn: w, fake: false }); t += w + 1500; continue; }
      if (k === 4 || k === 6) { out.push({ at: t, warn: w, fake: k === N.fake }); }
      else { out.push({ at: out[out.length - 1].at + N.pairGap, warn: w, fake: false }); t = out[out.length - 1].at + w + 1600; }
    }
    return out;
  }
  /* repeat pattern after the designed 7 (the bar is not full yet): keep pairs at the late warning */
  function zhuoMore(lastAt, assist) {
    var w = warnMs(NUM.zhuo.warnLate, assist), a = lastAt + w + 1600;
    return [{ at: a, warn: w, fake: false }, { at: a + NUM.zhuo.pairGap, warn: w, fake: false }];
  }
  /* Boss P3 throws: [{land (ms of walk time), warn, lane}]. A pair either shares a lane or lands >= 0.8 s apart,
     so a safe lane always exists (no moment threatens both lanes). rnd: a 0..1 function. */
  function deskThrows(rnd, assist) {
    var N = NUM.desk, out = [], w = warnMs(N.warn, assist), t = 1200;
    for (var k = 1; k <= N.throws; k++) {
      var lane = rnd() < 0.5 ? 0 : 1;
      if (k >= N.pairFrom && (k - N.pairFrom) % 2 === 1) {
        var prev = out[out.length - 1];
        var same = rnd() < 0.5;
        lane = same ? prev.lane : 1 - prev.lane;
        out.push({ land: prev.land + (same ? 500 : N.minDiffLane + 100), warn: w, lane: lane });
        t = out[out.length - 1].land + 800;
      } else { out.push({ land: t + w, warn: w, lane: lane }); t = t + w + 700; }
    }
    return out;
  }
  /* the walk lasts until the last throw has landed, plus a short stretch to the desk */
  function deskWalk(list) { return Math.max(NUM.desk.walk, list.length ? list[list.length - 1].land + 700 : 0); }
  /* true when at every moment at least one lane is free of a live warning-or-landing that you could not leave */
  function safeLaneOk(list) {
    for (var i = 0; i < list.length; i++) for (var j = i + 1; j < list.length; j++) {
      var a = list[i], b = list[j];
      if (a.lane !== b.lane && Math.abs(a.land - b.land) < NUM.desk.minDiffLane) return false;
    }
    return true;
  }
  function mulberry(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- art: new slots with in-style placeholders (F9). A filled slot in _shared/art/slots.json wins. ---------- */
  var SLOT_KEY = /^(?:foe|fx|fight)_[a-z_]+$/, SLOT_FILE = /^[a-z0-9][a-z0-9_-]*\.(?:webp|png|jpe?g|svg)$/, SLOTS = {};
  var SLOT_LIST = ['fight_office', 'foe_qin', 'foe_qin_flat', 'foe_lisa', 'foe_lisa_flat', 'foe_zhuo', 'foe_zhuo_flat', 'foe_huang', 'foe_huang_flat', 'foe_ma', 'foe_ma_flat',
    'fx_wok', 'fx_wok_giant', 'fx_sheet_mine', 'fx_sheet_hers', 'fx_projector', 'fx_scroll', 'fx_roller', 'fx_banner', 'fx_cup', 'fx_bus', 'fx_bin'];
  function person(gid, shirt, hair, extra, w) {
    return '<svg viewBox="0 0 100 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="tfg-' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shirt + '"/><stop offset="1" stop-color="' + shirt + '" stop-opacity=".82"/></linearGradient></defs>' +
      '<ellipse cx="50" cy="126" rx="' + (w || 30) + '" ry="4" fill="#2e3335" opacity=".12"/>' +
      '<rect x="' + (50 - (w || 26)) + '" y="58" width="' + 2 * (w || 26) + '" height="66" rx="22" fill="url(#tfg-' + gid + ')"/>' +
      '<circle cx="50" cy="36" r="22" fill="#ffd9b8"/><path d="M28 34c0-14 10-22 22-22s22 8 22 22c-6-6-14-9-22-9s-16 3-22 9z" fill="' + hair + '"/>' +
      '<circle cx="42" cy="38" r="2.6" fill="#5a4a42"/><circle cx="58" cy="38" r="2.6" fill="#5a4a42"/>' + (extra || '') + '</svg>';
  }
  var ART = {
    fight_office: '<svg viewBox="0 0 760 440" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="tfw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f0e6"/><stop offset="1" stop-color="#e9e1cf"/></linearGradient><linearGradient id="tfs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#90cee7"/><stop offset="1" stop-color="#e2eace"/></linearGradient></defs><rect width="760" height="440" fill="url(#tfw)"/><rect x="520" y="40" width="190" height="120" rx="12" fill="url(#tfs)"/><rect x="520" y="128" width="190" height="32" fill="#9fc9e6" opacity=".8"/><rect y="300" width="760" height="140" fill="#e2d6c0"/><rect x="40" y="250" width="230" height="16" rx="8" fill="#cdbb9c"/><rect x="60" y="266" width="12" height="40" fill="#cdbb9c"/><rect x="238" y="266" width="12" height="40" fill="#cdbb9c"/><rect x="80" y="70" width="120" height="80" rx="10" fill="#fff4da"/></svg>',
    foe_qin: person('qin', '#6c8fb0', '#5a4a42', '<ellipse cx="80" cy="92" rx="16" ry="7" fill="#4a4d53"/><rect x="92" y="88" width="10" height="4" rx="2" fill="#4a4d53"/>'),
    foe_lisa: person('lisa', '#ffa69f', '#7a4a3a', '<path d="M28 34c-4 20 0 34 4 40l8-4c-4-10-4-22-2-32z" fill="#7a4a3a"/><path d="M72 34c4 20 0 34-4 40l-8-4c4-10 4-22 2-32z" fill="#7a4a3a"/><rect x="66" y="84" width="26" height="32" rx="4" fill="#f78fa7"/><circle cx="50" cy="48" r="3" fill="#dc6f86"/>'),
    foe_zhuo: person('zhuo', '#a5d4a5', '#3f3a36', '<path d="M38 44q4 3 8 0M54 44q4 3 8 0" stroke="#8a7a9a" stroke-width="2" fill="none"/><rect x="58" y="90" width="34" height="22" rx="3" fill="#cfd6dc"/><rect x="60" y="92" width="30" height="14" rx="2" fill="#9fc9e6"/>'),
    foe_huang: person('huang', '#2f6f8f', '#3f3a36', '<path d="M50 60l-6 10 6 30 6-30z" fill="#dc8870"/><rect x="74" y="80" width="18" height="22" rx="5" fill="#fff4da"/><path d="M92 86q8 4 0 10" stroke="#fff4da" stroke-width="4" fill="none"/>', 32),
    foe_ma: person('ma', '#ffdb8d', '#5a4a42', '<path d="M40 50q10 8 20 0" stroke="#c0704f" stroke-width="2.5" fill="none"/><circle cx="68" cy="30" r="4" fill="#9fc9e6"/>', 20),
    fx_wok: '<svg viewBox="0 0 80 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse cx="36" cy="16" rx="32" ry="13" fill="#4a4d53"/><ellipse cx="36" cy="12" rx="26" ry="6" fill="#62666d"/><rect x="64" y="12" width="16" height="5" rx="2.5" fill="#8a6a4a"/></svg>',
    fx_wok_giant: '<svg viewBox="0 0 240 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 20h224c0 50-50 84-112 84S8 70 8 20z" fill="#4a4d53"/><ellipse cx="120" cy="20" rx="112" ry="14" fill="#62666d"/></svg>',
    fx_sheet_mine: '<svg viewBox="0 0 60 76" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="2" y="2" width="56" height="72" rx="6" fill="#fff4da"/><rect x="10" y="14" width="34" height="4" rx="2" fill="#cdbb9c"/><rect x="10" y="24" width="40" height="4" rx="2" fill="#cdbb9c"/><rect x="10" y="34" width="28" height="4" rx="2" fill="#cdbb9c"/><path d="M14 62l26-18 5 5-26 18-7 2z" fill="#2f6f8f"/><path d="M40 44l5-3 3 3-3 5z" fill="#ffdb8d"/></svg>',
    fx_sheet_hers: '<svg viewBox="0 0 60 76" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 6q6-4 13 0t13 0 13 0 13 0v64q-6 4-13 0t-13 0-13 0-13 0z" fill="#ffd6e0"/><path d="M18 50q12-10 24 0q-12 10-24 0z" fill="#dc6f86"/></svg>',
    fx_projector: '<svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M70 30L120 4v60z" fill="#fff4da" opacity=".7"/><rect x="4" y="18" width="70" height="34" rx="10" fill="#6c8fb0"/><circle cx="62" cy="35" r="10" fill="#e2eace"/></svg>',
    fx_scroll: '<svg viewBox="0 0 120 70" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="10" y="10" width="100" height="50" rx="25" fill="#fff4da"/><path d="M30 22h60M30 34h60M30 46h50" stroke="#cdbb9c" stroke-width="4" stroke-linecap="round"/></svg>',
    fx_roller: '<svg viewBox="0 0 200 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="60" y="14" width="110" height="54" rx="14" fill="#ffdb8d"/><rect x="120" y="0" width="40" height="30" rx="8" fill="#9fc9e6"/><rect x="4" y="54" width="90" height="52" rx="26" fill="#70b796"/><circle cx="148" cy="88" r="18" fill="#588a68"/></svg>',
    fx_banner: '<svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="4" y="4" width="112" height="142" rx="10" fill="#d99a14"/><rect x="14" y="14" width="92" height="122" rx="6" fill="#dc8870"/></svg>',
    fx_cup: '<svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="8" y="10" width="28" height="32" rx="6" fill="#fff4da"/><path d="M36 18q10 4 0 14" stroke="#fff4da" stroke-width="5" fill="none"/><ellipse cx="22" cy="12" rx="12" ry="3" fill="#a87a5a"/></svg>',
    fx_bus: '<svg viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="6" y="10" width="300" height="110" rx="26" fill="#2f6f8f"/><rect x="6" y="10" width="300" height="34" rx="18" fill="#90cee7"/><rect x="26" y="52" width="54" height="38" rx="8" fill="#e2eace"/><rect x="92" y="52" width="54" height="38" rx="8" fill="#e2eace"/><rect x="158" y="52" width="54" height="38" rx="8" fill="#e2eace"/><rect x="232" y="52" width="60" height="58" rx="8" fill="#e2eace"/><circle cx="70" cy="124" r="20" fill="#3f3a36"/><circle cx="246" cy="124" r="20" fill="#3f3a36"/></svg>',
    fx_bin: '<svg viewBox="0 0 90 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="10" y="20" width="70" height="76" rx="12" fill="#6cbb91"/><rect x="4" y="10" width="82" height="14" rx="7" fill="#588a68"/></svg>'
  };
  ['qin', 'lisa', 'zhuo', 'huang', 'ma'].forEach(function (k) { ART['foe_' + k + '_flat'] = ART['foe_' + k]; });
  function art(key, cls) {
    var src = SLOTS[key];
    return '<span class="tf-art ' + (cls || '') + '" data-slot="' + key + '">' + (src ? '<img src="' + src + '" alt="" draggable="false">' : (ART[key] || '')) + '</span>';
  }
  function loadSlots() {
    try {
      if (typeof fetch !== 'function') return;
      fetch('/tiny-town/_shared/art/slots.json?v=fights-1', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || typeof j !== 'object') return;
        Object.keys(j).forEach(function (k) { if (SLOT_KEY.test(k) && typeof j[k] === 'string' && SLOT_FILE.test(j[k])) SLOTS[k] = '/tiny-town/_shared/art' + '/' + j[k]; });
      }).catch(function () {});
    } catch (_) {}
  }

  /* ---------- runtime ---------- */
  var O = null;          /* options from stroll-ui */
  var st = null;         /* saved progress: {won:[], bp, loss:{}, assist:{}, done, flash} */
  var rootEl = null, stage = null, playEl = null, sayEl = null, coachEl = null, repliesEl = null, actEl = null, hudEl = null, cardEl = null;
  var raf = 0, last = 0, fightT = 0, pendCoach = null, cur = null, frozen = false, cardOpen = false, closedAt = 0, actDown = false, seq = [], sayQ = [], sayLeft = 0, active = false;
  var tr = function (o) { if (!o) return ''; var l = O && O.lang ? O.lang() : 'en'; return o[l] || o.en || ''; };
  var esc = function (s) { return (O && O.esc ? O.esc : function (x) { return String(x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); })(s); };
  var readMs = function (s) { return O && O.readMs ? O.readMs(s) : 2500; };
  function now() { return (typeof performance !== 'undefined' ? performance : Date).now(); }
  function save() { if (O && O.save) O.save(st); }

  function build() {
    rootEl = document.createElement('div'); rootEl.id = 'tfRoot'; rootEl.className = 'tf-root'; rootEl.setAttribute('data-lang', O && O.lang ? O.lang() : 'en');
    rootEl.innerHTML = '<div class="tf-stage" id="tfStage" role="region" aria-label="' + esc(tr(TX.stage)) + '">' + art('fight_office', 'tf-bg') +
      '<button type="button" class="tf-pause" id="tfPause" aria-label="' + esc(tr(TX.pauseL)) + '"><i></i><i></i></button><div class="tf-hud" id="tfHud" aria-live="polite"></div><div class="tf-play" id="tfPlay"></div>' +
      '<p class="tf-say" id="tfSay" hidden></p><p class="tf-coach" id="tfCoach" hidden></p><div class="tf-replies" id="tfReplies" hidden></div>' +
      '<button type="button" class="tf-act" id="tfAct" hidden><span class="l"></span><i class="tf-ring"></i></button></div><div class="tf-cardroot" id="tfCard"></div>';
    document.body.appendChild(rootEl);
    stage = rootEl.querySelector('#tfStage'); playEl = rootEl.querySelector('#tfPlay'); sayEl = rootEl.querySelector('#tfSay'); coachEl = rootEl.querySelector('#tfCoach');
    repliesEl = rootEl.querySelector('#tfReplies'); actEl = rootEl.querySelector('#tfAct'); hudEl = rootEl.querySelector('#tfHud'); cardEl = rootEl.querySelector('#tfCard');
    actEl.addEventListener('pointerdown', function (e) { e.preventDefault(); try { actEl.setPointerCapture(e.pointerId); } catch (_) {} press(true); });
    actEl.addEventListener('pointerup', function () { press(false); });
    actEl.addEventListener('pointercancel', function () { press(false); });
    actEl.addEventListener('lostpointercapture', function () { press(false); });
    rootEl.querySelector('#tfPause').addEventListener('click', function () { if (active && !cardOpen) pauseCard(); });
    rootEl.addEventListener('click', onClick);
    rootEl.addEventListener('pointerdown', onStageDown);
    document.addEventListener('keydown', onKey, true); document.addEventListener('keyup', onKeyUp, true);
    document.addEventListener('visibilitychange', onVis);
    document.body.classList.add('tf-on');
  }
  function teardown() {
    active = false; cancelAnimationFrame(raf); raf = 0;
    document.removeEventListener('keydown', onKey, true); document.removeEventListener('keyup', onKeyUp, true); document.removeEventListener('visibilitychange', onVis);
    if (rootEl && rootEl.parentNode) rootEl.parentNode.removeChild(rootEl);
    rootEl = stage = playEl = sayEl = coachEl = repliesEl = actEl = hudEl = cardEl = null; cur = null; seq = []; caps = []; sayQ = []; sayLeft = 0; pendCoach = null;
    document.body.classList.remove('tf-on');
  }
  function onVis() { last = 0; }

  /* ---------- text slots (at most 2 blocks: #tfSay and #tfCoach) ---------- */
  /* a foe line keeps its full reading time (shared readMs); a newer line waits behind it, never cuts it */
  /* the foe line and the coach line take turns in one place: a coach line waits for the foe line to finish, never cuts it */
  function say(o, who) { if (!o) return; sayQ.push({ x: tr(o), who: who || null }); if (sayEl.hidden && coachEl.hidden && pendCoach == null) nextSay(); }
  function nextSay() { var q = sayQ.shift(); if (q == null) { sayEl.hidden = true; sayEl.textContent = ''; freeLine(); return; }
    sayEl.innerHTML = (q.who ? '<b class="tf-who">' + esc(tr(TX.who[q.who])) + '</b>' : '') + esc(q.x); sayEl.dataset.who = q.who || ''; sayEl.hidden = false; sayLeft = readMs(q.x); }
  function sayNow(text) { sayQ.length = 0; sayEl.textContent = text; sayEl.dataset.who = text ? 'huang' : ''; sayEl.hidden = !text; sayLeft = text ? Infinity : 0; if (!text) freeLine(); } /* boss words: stay until answered */
  function coach(o) { coachEl.textContent = ''; coachEl.hidden = true; pendCoach = o ? tr(o) : null; freeLine(); }
  function freeLine() {
    if (!sayEl || !sayEl.hidden) return;
    if (pendCoach != null) { coachEl.textContent = pendCoach; coachEl.hidden = false; pendCoach = null; return; }
    if (coachEl.hidden && sayQ.length) nextSay();
  }
  function setAct(o, mode) { if (!o) { actEl.hidden = true; return; } actEl.hidden = false; actEl.dataset.mode = mode || 'tap'; actEl.querySelector('.l').textContent = tr(o); }
  function hud(items) {
    hudEl.innerHTML = items.map(function (it) {
      return '<span class="tf-hi tf-' + it.k + '" aria-label="' + esc(tr(it.label) + ' ' + it.v) + '"><i aria-hidden="true">' + (ICON[it.k] || '') + '</i><b aria-hidden="true">' + esc(it.v) + '</b></span>';
    }).join('');
  }
  var ICON = {
    heart: '<svg viewBox="0 0 24 22"><path d="M12 21C5 15 1 11 1 6.5A5.5 5.5 0 0 1 12 4a5.5 5.5 0 0 1 11 2.5C23 11 19 15 12 21z" fill="#dc8870"/></svg>',
    wok: '<svg viewBox="0 0 30 16"><ellipse cx="13" cy="7" rx="12" ry="6" fill="#4a4d53"/><rect x="22" y="5" width="8" height="3" rx="1.5" fill="#8a6a4a"/></svg>',
    mine: '<svg viewBox="0 0 24 24"><path d="M3 19l13-9 3 3-13 9-4 1z" fill="#2f6f8f"/><path d="M16 10l3-2 2 2-2 3z" fill="#d99a14"/></svg>',
    hers: '<svg viewBox="0 0 24 16"><path d="M2 8q10-9 20 0q-10 9-20 0z" fill="#dc6f86"/></svg>',
    desk: '<svg viewBox="0 0 24 18"><rect x="1" y="4" width="22" height="4" rx="2" fill="#a87a5a"/><rect x="3" y="8" width="3" height="9" fill="#a87a5a"/><rect x="18" y="8" width="3" height="9" fill="#a87a5a"/></svg>',
    bar: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#fff4da"/><path d="M12 6v6l4 3" stroke="#2f6f8f" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>'
  };

  /* ---------- cards: one sentence per tap (shared storySteps markup), 500 ms guard, buttons after the last line ---------- */
  function card(o) {
    press(false); held.act = false; cardOpen = true; frozen = true;
    var lines = (o.lines || []).map(tr), steps = O && O.storySteps ? O.storySteps(lines) : '<div class="nz-steps">' + lines.map(function (x) { return '<p class="nz-step">' + esc(x) + '</p>'; }).join('') + '</div>';
    steps = steps.replace(/data-act="storyNext"/g, 'data-tf="next"');
    var b = (o.buttons || []).map(function (x, i) { return '<button type="button" class="lw-btn' + (i === 0 ? ' primary' : '') + '" data-tf="btn" data-i="' + i + '">' + esc(tr(x.label)) + '</button>'; }).join('');
    cardEl.innerHTML = '<div class="tf-modal" role="dialog" aria-modal="true" aria-label="' + esc(tr(o.title || TX.chapter)) + '"><div class="lw-dialog tf-dialog">' +
      (o.eyebrow ? '<p class="lw-eyebrow">' + esc(tr(o.eyebrow)) + '</p>' : '') + (o.title ? '<h2>' + esc(tr(o.title)) + '</h2>' : '') +
      (o.face ? '<div class="tf-face">' + art(o.face, '') + '</div>' : '') + steps +
      '<div class="lw-row end tf-btns"' + (/<p class="nz-step"[^>]*hidden/.test(steps) ? ' hidden' : '') + '>' + b + '</div></div></div>';
    cardEl._o = o; cardEl._at = now();
    var first = cardEl.querySelector('.tf-btns .lw-btn, .nz-step-more'); if (first) try { first.focus({ preventScroll: true }); } catch (_) {}
  }
  function stepsLeft() { var ps = cardEl.querySelectorAll('.nz-step'); for (var i = 0; i < ps.length; i++) if (ps[i].hidden) return true; return false; }
  function stepNext() {
    if (now() - cardEl._at < 500) return; /* pace A2: a tap within 500 ms of a new line does nothing */
    var p = cardEl.querySelector('.nz-step[hidden]'); if (!p) return;
    p.hidden = false; cardEl._at = now();
    if (!stepsLeft()) { var m = cardEl.querySelector('.nz-step-more'); if (m) m.hidden = true; var bb = cardEl.querySelector('.tf-btns'); if (bb) { bb.hidden = false; var f = bb.querySelector('.lw-btn'); if (f) try { f.focus({ preventScroll: true }); } catch (_) {} } }
  }
  function closeCard(i) {
    var o = cardEl._o; cardEl.innerHTML = ''; cardEl._o = null; cardOpen = false; closedAt = now(); last = 0;
    var x = o && o.buttons && o.buttons[i]; if (x && x.fn) x.fn();
  }
  function onClick(e) {
    if (!cardOpen) return;
    var t = e.target.closest ? e.target.closest('[data-tf]') : null;
    if (t && t.dataset.tf === 'btn') { if (now() - cardEl._at < 500) return; closeCard(+t.dataset.i); return; }
    if (cardEl.contains(e.target)) stepNext(); /* pace C4: a tap anywhere on the card */
  }

  /* ---------- input ---------- */
  function press(on) {
    if (on === actDown) return; actDown = on; if (actEl) actEl.classList.toggle('down', on);
    if (cur && !cardOpen && cur.act) cur.act(on);
  }
  function onStageDown(e) {
    if (cardOpen || !cur || e.target.closest('#tfAct') || e.target.closest('#tfPause') || e.target.closest('.tf-replies')) return;
    var t = e.target.closest('[data-hit]');
    if (cur.tap) cur.tap(t ? t.dataset.hit : null, e);
  }
  var held = {};
  function onKey(e) {
    if (!active) return;
    var k = e.key;
    if (cardOpen) {
      if (k === ' ' || k === 'Enter') { var f = document.activeElement; if (!(f && f.closest && f.closest('#tfCard') && f.tagName === 'BUTTON')) { e.preventDefault(); stepNext(); } }
      e.stopImmediatePropagation(); return;
    }
    e.stopImmediatePropagation();
    if (k === 'Escape') { e.preventDefault(); pauseCard(); return; }
    if ((k === ' ' || k === 'Enter') && !e.repeat) { e.preventDefault(); held.act = true; press(true); return; }
    if (cur && cur.key && cur.key(k)) e.preventDefault();
  }
  function onKeyUp(e) {
    if (!active) return;
    if ((e.key === ' ' || e.key === 'Enter') && held.act) { held.act = false; press(false); e.stopImmediatePropagation(); }
  }
  function pauseCard() {
    card({ lines: [TX.pause], buttons: [{ label: TX.resume, fn: function () { frozen = !!(cur && cur.guide); } }, { label: TX.rest, fn: rest }] });
  }

  /* ---------- the loop: pauses while the tab is hidden; guided pauses freeze every fight clock (PA ruling 1) ---------- */
  function tick(t) {
    raf = 0; if (!active) return;
    var dt = last ? Math.min(50, Math.max(0, t - last)) : 0; last = t;
    if (typeof document !== 'undefined' && document.hidden) dt = 0;
    if (!cardOpen && sayLeft !== Infinity && !sayEl.hidden) { sayLeft -= dt; if (sayLeft <= 0) { sayEl.hidden = true; sayEl.textContent = ''; if (pendCoach != null) freeLine(); else nextSay(); } }
    var gap = now() - closedAt < 600; /* pace A5: nothing new for 0.6 s after a card closes */
    if (!cardOpen && !gap && !frozen) { /* guided pauses and cards freeze every fight clock and timeline (PA ruling 1) */
      for (var c = 0; c < caps.length; c++) caps[c] -= dt;
      for (var i = 0; i < seq.length; i++) { var s = seq[i]; s.t -= dt; if (s.t <= 0) { seq.splice(i--, 1); s.fn(); } }
      if (cur && !cur.lost) { fightT += dt; cur.update(dt); }
    }
    if (!cardOpen && cur && cur.draw && !cur.lost) cur.draw();
    raf = requestAnimationFrame(tick);
  }
  function after(ms, fn) { seq.push({ t: ms, fn: fn }); } /* timeline step: runs on fight time, paused with the loop */
  /* SPEC-human-pace v2 A3 for the fight layer: hold(ms, fn) runs fn after ms AND once every text on the stage has been up for its
     reading time (the shared readMs): the foe line in #tfSay and every caption sign. Every step that covers, removes or replaces
     fight text goes through here (cards after a loss or a finisher, the ding sign leaving, the banner fading). */
  var caps = [];
  function textBusy() { if (sayEl && !sayEl.hidden && sayLeft !== Infinity && sayLeft > 0) return true; for (var i = 0; i < caps.length; i++) if (caps[i] > 0) return true; return false; }
  function hold(ms, fn) { after(ms, function wait() { if (textBusy()) after(100, wait); else fn(); }); }
  function guide(o, until) { frozen = true; cur.guide = until; coach(o); }
  function unguide() { if (!cur) return; cur.guide = null; frozen = false; coach(null); }

  /* ---------- flow ---------- */
  function start(opts) {
    if (active) return; O = opts || {}; st = O.state || {}; if (!Array.isArray(st.won)) st.won = []; if (!st.loss) st.loss = {}; if (!st.assist) st.assist = {};
    st.bp = +st.bp || 0; active = true; build(); loadSlots(); last = 0; raf = requestAnimationFrame(tick);
    var first = !st.won.length && !st.bp;
    if (first) card({ eyebrow: TX.chapter, lines: st.flash ? [TX.flashOpen, TX.open] : [TX.open], buttons: [{ label: TX.go, fn: nextFoe }] });
    else nextFoe();
  }
  function nextFoe() {
    var id = ORDER.filter(function (k) { return st.won.indexOf(k) < 0; })[0];
    if (!id) return ending();
    var F = FOE[id], lines = (id === 'zhuo' ? [F.bridge] : []).concat(id === 'huang' && st.bp ? (st.bp === 1 ? [F.p2Coach] : []) : F.scene);
    if (!lines.length) return begin(id);
    card({ eyebrow: F.title, title: F.name, face: 'foe_' + id, lines: lines, buttons: [{ label: TX.fight, fn: function () { begin(id); } }] });
  }
  function begin(id) {
    clearPlay(); var a = !!st.assist[id + (id === 'huang' ? st.bp : '')];
    cur = (id === 'qin' ? Qin : id === 'lisa' ? Lisa : id === 'zhuo' ? Zhuo : [Ma, Words, Desk][st.bp])(a);
    cur.id = id; fightT = 0; frozen = false; cur.setup();
  }
  function clearPlay() { if (playEl) playEl.innerHTML = ''; seq = []; caps = []; sayQ = []; sayEl.hidden = true; sayEl.textContent = ''; sayLeft = 0; coach(null); repliesEl.hidden = true; repliesEl.innerHTML = ''; setAct(null); hudEl.innerHTML = ''; stage.className = 'tf-stage'; press(false); }
  function lose() {
    if (cur.lost) return; var id = cur.id, key = id + (id === 'huang' ? st.bp : ''); cur.over = true; cur.lost = true; press(false);
    st.loss[key] = (st.loss[key] || 0) + 1; save();
    var btns = [{ label: TX.again, fn: function () { begin(id); } }];
    if (st.loss[key] >= 2 && !st.assist[key]) btns.push({ label: TX.easier, fn: function () { st.assist[key] = true; save(); begin(id); } });
    btns.push({ label: TX.rest, fn: rest });
    hold(700, function () { card({ title: TX.retryTitle, lines: [TX.retry], buttons: btns }); });
  }
  function markWon(id) { if (st.won.indexOf(id) < 0) { if (id === 'huang') st.bp = 0; st.won.push(id); save(); } }
  function won(id, finLines, then) {
    /* the finisher card(s) wait for a tap; progress saves first, so a reload never repeats a beaten foe */
    markWon(id);
    card({ title: FOE[id].name, lines: finLines, buttons: [{ label: TX.next, fn: then || nextFoe }] });
  }
  function ending() {
    clearPlay();
    var lastCard = st.flash ? { lines: [TX.memory], buttons: [{ label: TX.backToday, fn: finish }] } : { lines: [TX.arrive], buttons: [{ label: TX.headOut, fn: finish }] };
    card(lastCard);
  }
  function finish() { st.done = true; save(); var cb = O.done; teardown(); if (cb) cb(st); }
  function rest() { save(); var cb = O.rest; teardown(); if (cb) cb(st); }

  /* ---------- helpers for fights ---------- */
  function el(cls, html, attrs) { var d = document.createElement('div'); d.className = cls; if (html) d.innerHTML = html; if (attrs) Object.keys(attrs).forEach(function (k) { d.setAttribute(k, attrs[k]); }); playEl.appendChild(d); return d; }
  /* a caption sign starts its reading clock when it is made; wok tags (tf-wl) are labels that travel with their object */
  function seen(o) { caps.push(readMs(tr(o))); } /* a caption that enters the view late is read from when it shows */
  function sign(o, cls, late) { if (cls !== 'tf-wl' && !late) seen(o); return '<span class="tf-sign ' + (cls || '') + '">' + esc(tr(o)) + '</span>'; }
  function flatten(node, key) { if (SLOTS[key + '_flat']) { node.innerHTML = art(key + '_flat'); node.classList.add('flatimg'); } node.classList.add('flat'); }
  function hearts(n) { return { k: 'heart', label: TX.hearts, v: String(Math.max(0, n)) }; }

  /* ===== Fight 1 · Qin: time a tap on each incoming wok (gold ring) ===== */
  function Qin(assist) {
    var N = NUM.qin, woks = [], made = 0, onDesk = 0, back = 0, f = { act: null };
    var foe, ring;
    f.setup = function () {
      stage.classList.add('tf-qin');
      foe = el('tf-foe tf-foe-qin', art('foe_qin'));
      setAct(FOE.qin.act, 'tap'); upd(); say(FOE.qin.taunt, 'qin');
      spawn(); 
    };
    function upd() { hud([{ k: 'wok', label: TX.desk, v: onDesk + '/' + N.lose }]); }
    function spawn() {
      if (made >= N.woks) return;
      var i = made++, slow = i === 1 || i === 2, fl = Math.round(N.flight * (slow ? 2 : 1) * (assist ? 1.5 : 1));
      fl = Math.max(fl, warnMs(N.flight, assist));
      var gold = Math.round((i < 3 ? N.firstEarly : N.gold) * (assist ? 1.5 : 1)), late = Math.round((i < 3 ? N.firstLate : N.late) * (assist ? 1.5 : 1));
      var w = { i: i, t: 0, fl: fl, gold: gold, late: late, x: 0.2 + 0.6 * ((i * 37) % 10) / 10, done: false, guided: i === 0 };
      w.node = el('tf-wok', art('fx_wok') + sign(TX.wokLabels[i % 3], 'tf-wl') + '<i class="tf-goldring"></i>', { 'data-hit': 'wok' });
      woks.push(w);
      if (made < N.woks) after(N.gap * (assist ? 1.25 : 1), spawn);
    }
    function live() { return woks.filter(function (w) { return !w.done; }); }
    function inGold(w) { return w.t >= w.fl - w.gold && w.t <= w.fl + w.late; }
    f.act = function (on) {
      if (!on) return;
      var c = live().filter(inGold).sort(function (a, b) { return a.t - b.t; })[0] || null;
      if (!c) { if (actEl) actEl.classList.add('miss'); after(200, function () { if (actEl) actEl.classList.remove('miss'); }); return; } /* early taps cost nothing */
      c.done = true; c.node.classList.add('back'); back++;
      if (cur.guide) unguide();
      after(500, function () { if (c.node.parentNode) c.node.parentNode.removeChild(c.node); foe.classList.add('hit'); after(250, function () { foe.classList.remove('hit'); }); check(); });
    };
    f.tap = function (what) { if (what === 'wok') f.act(true); };
    f.update = function (dt) {
      live().forEach(function (w) {
        w.t += dt;
        if (w.guided && w.t >= w.fl - w.gold * 0.5) { w.t = w.fl - w.gold * 0.5; w.guided = false; guide(FOE.qin.coach, 'act'); }
        if (w.t > w.fl + w.late) { w.done = true; onDesk++; w.node.classList.add('landed'); upd(); after(600, function () { if (w.node.parentNode) w.node.parentNode.removeChild(w.node); }); if (onDesk >= N.lose) { cur.over = true; return lose(); } check(); }
      });
    };
    f.draw = function () {
      woks.forEach(function (w) {
        if (w.done) return; var p = Math.min(1, w.t / w.fl);
        w.node.style.left = (w.x * 100 + (50 - w.x * 100) * p) + '%'; w.node.style.top = (14 + 62 * p - 18 * Math.sin(p * Math.PI)) + '%';
        w.node.style.setProperty('--r', String(1.8 - 0.8 * p)); w.node.classList.toggle('gold', inGold(w));
      });
    };
    function check() {
      if (cur.over || made < N.woks || live().length) return;
      cur.over = true; finisher();
    }
    function finisher() {
      markWon('qin'); setAct(FOE.qin.finAct, 'hold'); coach(FOE.qin.finCoach);
      var g = el('tf-wok-giant', art('fx_wok_giant')), held = 0; ring = actEl.querySelector('.tf-ring');
      cur.act = function (on) { cur._h = on; };
      cur.update = function (dt) { if (cur._h) { held += dt; ring.style.setProperty('--f', String(Math.min(1, held / 800))); if (held >= 800) slam(); } else if (held) { held = Math.max(0, held - dt); ring.style.setProperty('--f', String(held / 800)); } };
      function slam() {
        cur.update = function () {}; cur.act = null; coach(null); setAct(null); ring.style.setProperty('--f', '0');
        g.classList.add('slam'); after(450, function () { stage.classList.add('shake'); flatten(foe, 'foe_qin'); });
        after(1100, function () { g.classList.add('lift'); playEl.appendChild(Object.assign(document.createElement('div'), { className: 'tf-bin', innerHTML: art('fx_bin') + sign(TX.bin) })); });
        after(1900, function () { foe.classList.add('gone'); stage.classList.remove('shake'); });
        hold(2500, function () { won('qin', FOE.qin.fin); });
      }
    }
    return f;
  }

  /* ===== Fight 2 · Lisa: she reaches for your sheets; tap the sheet she is reaching for ===== */
  function Lisa(assist) {
    var N = NUM.lisa, mine = 0, hers = 0, reaches = 0, sheets = [], hands = [], foe, tower, f = {};
    f.setup = function () {
      stage.classList.add('tf-lisa');
      foe = el('tf-foe tf-foe-lisa', art('foe_lisa')); tower = el('tf-tower', '');
      var grid = el('tf-sheets', '');
      for (var i = 0; i < N.sheets; i++) { var s = document.createElement('div'); s.className = 'tf-sheet'; s.dataset.hit = 's' + i; s.innerHTML = art('fx_sheet_mine') + '<i class="tf-hand"></i>'; grid.appendChild(s); sheets.push({ node: s, busy: null }); }
      setAct(null); upd(); say(FOE.lisa.taunt, 'lisa'); after(1200, reach);
    };
    function upd() { hud([{ k: 'mine', label: TX.mine, v: mine + '/' + N.win }, { k: 'hers', label: TX.hers, v: hers + '/' + N.lose }]); }
    function free() { return sheets.map(function (s, i) { return i; }).filter(function (i) { return !sheets[i].busy; }); }
    function pick(ex) { var fr = free().filter(function (i) { return i !== ex; }); return fr.length ? fr[(reaches * 7 + hers * 3 + mine) % fr.length] : -1; }
    function reach() {
      if (cur.over) return;
      var plan = lisaPlan(reaches++), w = warnMs(N.warn, assist);
      var a = pick(-1); if (a < 0) { after(400, reach); return; }
      grab(a, w, plan.feint, reaches === 1);
      if (plan.two) { var b = pick(a); if (b >= 0) after(N.pairGap, function () { if (!cur.over) grab(b, w, false, false); }); }
      after(plan.gap * (assist ? 1.25 : 1) + (plan.two ? N.pairGap : 0), reach);
    }
    function grab(i, w, feint, guided) {
      var h = { i: i, t: 0, w: w, feint: feint, guided: guided, done: false };
      sheets[i].busy = h; sheets[i].node.classList.add('reach'); if (feint) sheets[i].node.classList.add('feint'); hands.push(h);
    }
    f.tap = function (what) {
      if (!what || what[0] !== 's') return; var i = +what.slice(1), h = sheets[i] && sheets[i].busy;
      if (!h || h.done) return; /* a sheet she is not reaching for: nothing happens */
      h.done = true; release(i);
      if (h.feint) return; /* a feint never counts */
      mine++; upd(); sheets[i].node.classList.add('saved'); after(350, function () { sheets[i].node.classList.remove('saved'); });
      if (cur.guide) unguide();
      if (mine >= N.win) { cur.over = true; finisher(); }
    };
    f.key = function (k) { if (/^[1-4]$/.test(k)) { f.tap('s' + (+k - 1)); return true; } return false; };
    function release(i) { var n = sheets[i].node; sheets[i].busy = null; n.classList.remove('reach', 'feint'); n.style.removeProperty('--g'); }
    f.update = function (dt) {
      hands.forEach(function (h) {
        if (h.done) return; h.t += dt;
        if (h.guided && h.t >= h.w * 0.5) { h.t = h.w * 0.5; h.guided = false; guide(FOE.lisa.coach, 'tap'); }
        if (h.feint && h.t >= N.feintAt) { h.done = true; release(h.i); return; }
        if (h.t >= h.w) {
          h.done = true; release(h.i); hers++; upd();
          var n = sheets[h.i].node; n.classList.add('stolen'); after(600, function () { n.classList.remove('stolen'); });
          var fl = document.createElement('div'); fl.className = 'tf-floor'; fl.innerHTML = art('fx_sheet_hers'); tower.appendChild(fl);
          if (hers >= N.lose) { cur.over = true; lose(); }
        }
      });
      hands = hands.filter(function (h) { return !h.done; });
    };
    f.draw = function () { hands.forEach(function (h) { sheets[h.i].node.style.setProperty('--g', String(Math.min(1, h.t / h.w))); }); };
    function finisher() {
      markWon('lisa'); hands.forEach(function (h) { h.done = true; release(h.i); }); hands = [];
      seq = []; setAct(FOE.lisa.finAct, 'tap'); coach(FOE.lisa.finCoach);
      for (var k = tower.children.length; k < 5; k++) { var fl = document.createElement('div'); fl.className = 'tf-floor'; fl.innerHTML = art('fx_sheet_hers'); tower.appendChild(fl); }
      cur.update = function () {};
      cur.act = function (on) {
        if (!on) return; cur.act = null; coach(null); setAct(null);
        var pj = el('tf-projector', art('fx_projector')), scr = el('tf-screen', sign(TX.credit, 'tf-credit', true));
        after(500, function () { scr.classList.add('on'); stage.classList.add('look'); seen(TX.credit); });
        after(1400, function () { tower.classList.add('wobble'); });
        after(2100, function () { tower.classList.add('fall'); foe.classList.add('buried'); stage.classList.add('shake'); });
        after(2900, function () { stage.classList.remove('shake'); var c = el('tf-cart', art('fx_bin') + sign(TX.bin)); after(readMs(tr(TX.bin)), function () { c.classList.add('roll'); }); foe.classList.add('gone'); tower.classList.add('gone'); pj.classList.add('dim'); });
        hold(3700, function () { won('lisa', FOE.lisa.fin); });
      };
    }
    return f;
  }

  /* ===== Fight 3 · Zhuo: hold to clock out against a drain; let go before each real throw lands ===== */
  function Zhuo(assist) {
    var N = NUM.zhuo, bar = 0, hp = N.hearts + (assist ? 1 : 0), list = zhuoThrows(assist), live = [], k = 0, holding = false, taught = false, foe, barEl, f = {};
    f.setup = function () {
      stage.classList.add('tf-zhuo');
      foe = el('tf-foe tf-foe-zhuo', art('foe_zhuo'));
      barEl = el('tf-clock', '<i class="tf-fill"></i>', { role: 'progressbar', 'aria-label': tr(TX.bar), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' });
      setAct(FOE.zhuo.act, 'hold'); upd(); say(FOE.zhuo.taunt, 'zhuo');
      guide(FOE.zhuo.coachHold, 'hold'); /* the clock does not start until the first hold (PA ruling 1) */
    };
    function upd() { hud([hearts(hp)]); }
    f.act = function (on) { holding = on; if (on && cur.guide === 'hold') unguide(); if (!on && cur.guide === 'release') unguide(); };
    f.update = function (dt) {
      bar = Math.max(0, Math.min(1, bar + (holding ? dt / N.hold : -N.drain * dt / 1000)));
      while (k < list.length && fightT >= list[k].at) { live.push(make(list[k])); k++; }
      if (k >= list.length && bar < 1 && !live.length) { list = list.concat(zhuoMore(list[list.length - 1].at, assist)); }
      live.forEach(function (th) {
        th.t += dt;
        if (!taught && !th.fake && holding && th.t >= th.w * 0.5) { taught = true; th.t = th.w * 0.5; guide(FOE.zhuo.coach, 'release'); return; }
        if (th.t >= th.w) {
          th.done = true; th.node.classList.add(th.fake ? 'short' : 'land');
          if (!th.fake && holding) { bar = Math.max(0, bar - N.hit); hp--; upd(); stage.classList.add('ouch'); after(300, function () { stage.classList.remove('ouch'); }); if (hp <= 0) { cur.over = true; lose(); } }
          var n = th.node; after(500, function () { if (n.parentNode) n.parentNode.removeChild(n); });
        }
      });
      live = live.filter(function (th) { return !th.done; });
      if (!cur.over && bar >= 1) { cur.over = true; finisher(); }
    };
    function make(spec) { return { t: 0, w: spec.warn, fake: spec.fake, node: el('tf-task' + (spec.fake ? ' fake' : ''), '<i class="tf-bang">!</i><i class="tf-shadow"></i>') }; }
    f.draw = function () {
      barEl.firstChild.style.width = (bar * 100).toFixed(1) + '%'; barEl.setAttribute('aria-valuenow', String(Math.round(bar * 100)));
      live.forEach(function (th) { th.node.style.setProperty('--g', String(Math.min(1, th.t / th.w))); });
    };
    function finisher() {
      markWon('zhuo'); live.forEach(function (th) { if (th.node.parentNode) th.node.parentNode.removeChild(th.node); }); live = []; holding = false;
      cur.update = function () {};
      var dg = el('tf-ding', sign(TX.ding)), sc = el('tf-scroll', art('fx_scroll'));
      after(700, function () { sc.classList.add('wrap'); foe.classList.add('rolled'); });
      hold(1500, function () {
        if (dg.parentNode) dg.parentNode.removeChild(dg); setAct(FOE.zhuo.finAct, 'tap'); coach(FOE.zhuo.finCoach);
        cur.act = function (on) {
          if (!on) return; cur.act = null; coach(null); setAct(null);
          foe.classList.add('roll'); sc.classList.add('roll');
          var r = el('tf-roller', art('fx_roller'));
          after(900, function () { r.classList.add('go'); });
          after(1600, function () { flatten(foe, 'foe_zhuo'); sc.classList.add('flat'); stage.classList.add('shake'); });
          after(2400, function () { stage.classList.remove('shake'); el('tf-road', sign(TX.road)); foe.classList.add('gone'); sc.classList.add('gone'); });
          hold(3100, function () { won('zhuo', FOE.zhuo.fin); });
        };
      });
    }
    return f;
  }

  /* ===== Boss P1 · Ma: shove him while his back is turned to flatter the boss ===== */
  function Ma(assist) {
    var N = NUM.ma, hp = N.hearts + (assist ? 1 : 0), shoves = 0, ph = 'face', t = 0, firstTurn = true, foe, ma, f = {};
    var face = Math.round(N.face), turn = warnMs(N.turn, assist), back = Math.round(N.back * (assist ? 1.5 : 1)), dblWin = Math.round(N.dblWin * (assist ? 1.5 : 1)), second = false;
    /* after his 2nd shove every bow is a quick double bow (two 0.8 s windows, the 1.0 s turn telegraph stays): shove him in both, in a row */
    function win() { return shoves >= N.shoves - 1 ? dblWin : back; }
    f.setup = function () {
      stage.classList.add('tf-boss', 'tf-p1');
      foe = el('tf-foe tf-foe-huang', art('foe_huang')); ma = el('tf-ma', art('foe_ma'), { 'data-hit': 'ma' });
      setAct(FOE.huang.p1Act, 'tap'); upd();
    };
    function upd() { hud([hearts(hp)]); }
    f.update = function (dt) {
      t += dt;
      if (ph === 'face' && t >= (second ? N.dblGap : face)) { ph = 'turn'; t = 0; ma.classList.add('turning'); }
      else if (ph === 'turn' && t >= turn) { ph = 'back'; t = 0; ma.classList.remove('turning'); ma.classList.add('back'); if (firstTurn) { firstTurn = false; say(FOE.huang.maTaunt, 'ma'); guide(FOE.huang.p1Coach, 'tap'); } }
      else if (ph === 'back' && t >= win()) { ph = 'face'; t = 0; second = false; ma.classList.remove('back'); }
    };
    f.act = function (on) { if (on) shove(); };
    f.tap = function (what) { if (what === 'ma') shove(); };
    f.key = function () { return false; };
    function shove() {
      if (cur.over) return;
      if (ph === 'back') {
        shoves++; ph = 'face'; t = 0; ma.classList.remove('back'); ma.classList.add('shoved'); after(400, function () { ma.classList.remove('shoved'); });
        if (cur.guide) unguide();
        if (shoves >= N.shoves) { if (second) { cur.over = true; return finisher(); } second = true; } /* the 3rd bow is double: shove in both windows in a row */
      } else { hp--; upd(); ma.classList.add('block'); after(350, function () { ma.classList.remove('block'); }); if (hp <= 0) { cur.over = true; lose(); } }
    }
    f.draw = function () { ma.style.setProperty('--n', String(shoves)); };
    function finisher() {
      st.bp = 1; save(); cur.update = function () {}; cur.act = null; cur.tap = null; setAct(null);
      ma.classList.add('slide'); var b = el('tf-banner', art('fx_banner') + sign(TX.banner, 'tf-bt'));
      after(800, function () { b.classList.add('fall'); caps.push(readMs(tr(TX.banner))); }); /* the banner caption is read from when it drops into view */ after(1200, function () { flatten(ma, 'foe_ma'); stage.classList.add('shake'); });
      after(1900, function () { stage.classList.remove('shake'); });
      hold(1900, function () { ma.classList.add('gone'); b.classList.add('gone'); after(600, function () { card({ title: FOE.huang.name, lines: FOE.huang.maFin.concat([FOE.huang.p2Coach]), buttons: [{ label: TX.next, fn: function () { begin('huang'); } }] }); }); });
    }
    return f;
  }

  /* ===== Boss P2 · his words: each line stops in front of you; pick the comeback (no clock) ===== */
  function Words(assist) {
    var N = NUM.words, hp = N.hearts + (assist ? 1 : 0), i = 0, foe, f = {}, waiting = false, order = [0, 1], hb = null;
    f.setup = function () { stage.classList.add('tf-boss', 'tf-p2'); foe = el('tf-foe tf-foe-huang big', art('foe_huang')); setAct(null); upd(); after(300, line); };
    function upd() { hud([hearts(hp)]); }
    function line() {
      if (cur.over) return; var Lx = FOE.huang.lines[i]; waiting = false;
      var b = el('tf-bubble', esc(tr(Lx.say))); b.classList.add('in'); repliesEl.hidden = true;
      after(N.drift, function () {
        if (cur.over) return; b.classList.add('stop'); sayNow(tr(Lx.say)); if (b.parentNode) b.parentNode.removeChild(b);
        order = (i * 5 + hp) % 2 ? [1, 0] : [0, 1];
        var opts = [Lx.hit, Lx.meek];
        repliesEl.innerHTML = order.map(function (o, n) { return '<button type="button" class="lw-btn tf-reply" data-r="' + o + '"><b>' + (n + 1) + '</b> ' + esc(tr(opts[o])) + '</button>'; }).join('');
        repliesEl.hidden = false; waiting = true;
        Array.prototype.forEach.call(repliesEl.querySelectorAll('.tf-reply'), function (bt) { bt.addEventListener('click', function () { pickR(+bt.dataset.r); }); });
      });
    }
    function pickR(r) {
      if (!waiting || cur.over || cardOpen) return; waiting = false; repliesEl.hidden = true;
      if (r === 0) {
        /* the comeback stays on screen for its reading time (shared readMs) or until a tap after 0.5 s, then the next line comes */
        sayNow(''); var txt = tr(FOE.huang.lines[i].hit); hb = { node: el('tf-hitback', esc(txt)), left: readMs(txt), full: readMs(txt) };
        foe.style.setProperty('--s', String(1 - 0.12 * (i + 1))); foe.classList.add('hit'); after(400, function () { foe.classList.remove('hit'); }); i++;
      } else { hp--; upd(); stage.classList.add('ouch'); after(300, function () { stage.classList.remove('ouch'); }); sayNow(''); if (hp <= 0) { cur.over = true; lose(); return; } after(900, line); }
    }
    function letGo() {
      if (!hb) return; var h = hb.node; hb = null; h.classList.add('go'); after(500, function () { if (h.parentNode) h.parentNode.removeChild(h); });
      if (i >= FOE.huang.lines.length) { cur.over = true; after(700, function () { st.bp = 2; save(); begin('huang'); }); } else after(700, line);
    }
    f.update = function (dt) { if (hb) { hb.left -= dt; if (hb.left <= 0) letGo(); } };
    f.tap = function () { if (hb && hb.full - hb.left >= 500) letGo(); };
    f.act = function (on) { if (on) f.tap(); };
    f.key = function (k) { if ((k === '1' || k === '2') && waiting) { pickR(order[+k - 1]); return true; } return false; };
    return f;
  }

  /* ===== Boss P3 · reach the desk: switch lanes away from each telegraphed throw ===== */
  function Desk(assist) {
    var N = NUM.desk, hp = N.hearts + (assist ? 1 : 0), lane = 0, walk = 0, list = deskThrows(mulberry(97 + (st.loss.huang2 || 0)), assist), WALK = deskWalk(list), live = [], k = 0, foe, me, path, f = {};
    f.setup = function () {
      stage.classList.add('tf-boss', 'tf-p3');
      foe = el('tf-foe tf-foe-huang far', art('foe_huang')); path = el('tf-lanes', '<i data-hit="L"></i><i data-hit="R"></i>');
      me = el('tf-me', '<i></i>');
      setAct(FOE.huang.p3Act, 'tap'); upd(); say(FOE.huang.p3Taunt, 'huang');
      guide(FOE.huang.p3Coach, 'lane');
    };
    function upd() { hud([hearts(hp), { k: 'desk', label: TX.toDesk, v: Math.max(0, Math.round((1 - walk / WALK) * 100)) + '%' }]); }
    function setLane(n) { if (n === lane) return; lane = n; me.classList.toggle('r', lane === 1); if (cur.guide === 'lane') unguide(); }
    f.act = function (on) { if (on) setLane(1 - lane); };
    f.tap = function (what) { if (what === 'L') setLane(0); else if (what === 'R') setLane(1); };
    f.key = function (k) { if (k === 'ArrowLeft' || k === 'a' || k === 'A') { setLane(0); return true; } if (k === 'ArrowRight' || k === 'd' || k === 'D') { setLane(1); return true; } return false; };
    f.update = function (dt) {
      walk = Math.min(WALK, walk + dt);
      while (k < list.length && walk >= list[k].land - list[k].warn) { live.push({ s: list[k], node: el('tf-throw ' + (list[k].lane ? 'r' : 'l'), art(k % 2 ? 'fx_cup' : 'fx_sheet_hers') + '<i class="tf-bang">!</i><i class="tf-shadow"></i>') }); k++; }
      live.forEach(function (th) {
        if (walk >= th.s.land) {
          th.done = true; th.node.classList.add('land');
          if (th.s.lane === lane) { hp--; walk = Math.max(0, walk - N.knock); stage.classList.add('ouch'); after(300, function () { stage.classList.remove('ouch'); }); if (hp <= 0) { cur.over = true; lose(); } }
          var n = th.node; after(500, function () { if (n.parentNode) n.parentNode.removeChild(n); });
          /* a knock-back must not make a later throw land early: later throws keep their own lead time */
          for (var j = k; j < list.length; j++) list[j].land = Math.max(list[j].land, walk + list[j].warn);
        }
      });
      live = live.filter(function (th) { return !th.done; }); upd();
      if (!cur.over && walk >= WALK && k >= list.length && !live.length) { cur.over = true; finisher(); }
    };
    f.draw = function () {
      stage.style.setProperty('--p', String(walk / WALK));
      live.forEach(function (th) { th.node.style.setProperty('--g', String(Math.max(0, Math.min(1, 1 - (th.s.land - walk) / th.s.warn)))); });
    };
    function finisher() {
      live.forEach(function (th) { if (th.node.parentNode) th.node.parentNode.removeChild(th.node); }); live = [];
      markWon('huang'); cur.update = function () {}; cur.tap = null; cur.key = null; setAct(null);
      hold(300, function () { card({ title: FOE.huang.name, lines: [TX.quit], buttons: [{ label: TX.next, fn: walkOut }] }); });
    }
    function walkOut() {
      clearPlay(); frozen = false; stage.classList.add('tf-boss', 'tf-street');
      var h = el('tf-foe tf-foe-huang chase', art('foe_huang'));
      setAct(FOE.huang.finAct, 'tap'); coach(FOE.huang.finCoach);
      cur = { id: 'huang', update: function () {}, act: function (on) {
        if (!on) return; cur.act = null; coach(null); setAct(null);
        stage.classList.add('out'); say(FOE.huang.chase, 'huang');
        var bus = el('tf-bus', art('fx_bus') + sign(TX.toSea, 'tf-bs', true));
        after(1600, function () { bus.classList.add('go'); });
        after(2200, function () { flatten(h, 'foe_huang'); stage.classList.add('shake'); });
        after(2900, function () { stage.classList.remove('shake'); h.classList.add('blow'); bus.classList.add('stop'); seen(TX.toSea); });
        hold(3900, function () { won('huang', FOE.huang.fin); });
      } };
    }
    return f;
  }

  var API = {
    start: start, active: function () { return active; },
    order: ORDER.slice(),
    _test: { TX: TX, FOE: FOE, NUM: NUM, warnMs: warnMs, lisaPlan: lisaPlan, zhuoThrows: zhuoThrows, zhuoMore: zhuoMore, deskThrows: deskThrows, deskWalk: deskWalk, safeLaneOk: safeLaneOk, mulberry: mulberry, SLOT_LIST: SLOT_LIST, ART: ART, SLOT_KEY: SLOT_KEY }
  };
  G.LongWayFights = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
