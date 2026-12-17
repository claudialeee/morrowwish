export const CASEFILES_VIEWS=(()=>{
const cases=[
['空喜船','旧俗','喜船靠岸，嫁衣和绣鞋摆得齐整，船上却没有新娘。'],
['停演前的那句台词','现实','一条语音像是演员在威胁替补。等最后一轮广播过去，就来不及澄清了。'],
['雪线下的三只铃','现实','封山后，孩子说墙上的月牙会跟着他的手动。你们要为救援队选一扇门。'],
['凌晨听见明天','现实','电台最后一晚，三卷带子同名，只有一卷能播；选错会播出从没公开的家事。'],
['快递柜里的第二张身份证','现实','来取母亲寄出的信，柜里却剩一张陌生人的证件。'],
['空座位的第四句','现实','纪念影像放完，导演的女儿认出那句话原本另有主人。'],
['红伞下的第三个人','现实','失联的人说没上车，她那把红伞却被拍在车里。'],
['第八条泳道','现实','她只游了一圈，成绩屏却用她的名字报了两个成绩。'],
['空棺过河','旧俗','三具空棺回到渡站。昨夜押走的沈杏，却没在回来的车上。'],
['无头神像','旧俗','神像没了头。天一亮守夜人就要被赶走，三只供箱却只能先开一只。'],
['喜轿里那件旧嫁衣','旧俗','喜轿里只剩旧嫁衣。新娘留了两面路牌，却不是给同一个人。'],
['夜诊簿上的空白一栏','旧俗','孩子已经喝上药，门上却钉来一张欠票。药钱究竟谁付过？'],
['停水通知背后的死人','现实','封楼前，值班房里两杯茶没动，三位来客都说没见过周叔。'],
['门口那只没有寄出的箱子','现实','白箱刚登记就被撕了封条；少掉的那页账，记着一笔旧债。'],
['白幕后的遗作','现实','三块幕布后都挂着同一幅画。撤展前只许开一次幕。'],
['末班车没有乘客','异事','发车时是零人，到站却报三人。谁还在车上？'],
['最后一场雪','现实','铜印不见了。雪地只有一串被拍下来的靴印。'],
['第七秒没有掌声','现实','她听见故去的父亲咳了两声，琴师却说刚在白天录过。'],
['消失的借阅证','现实','一封无署名请帖，退回来一张早就报失的借阅证。'],
['岛上三扇窗','现实','船只剩一次折返，码头却多出了一包该送上岛的药。'],
['倒挂的月亮','旧俗','末鼓未响，戏台上那枚缺月，忽然长圆了。'],
['冷柜里的撤展牌','现实','停电时，冷柜最深处竖起一张没人签过字的撤展牌。'],
['五只空鸟笼','旧俗','日落关门前，五只空笼在门洞等一张能照办的明札。'],
['十七层不住人','现实','空楼里多了支没点过的蜡烛，纸上写着「别忘了我」。']
];
const css=`*{box-sizing:border-box}body{margin:0;color:#f5e8d8;background:#1d1819;font:16px/1.55 system-ui,"PingFang SC","Microsoft YaHei",sans-serif}body:before{position:fixed;content:"";inset:0;pointer-events:none;background:radial-gradient(ellipse at 78% 6%,#54302699,transparent 45%),repeating-linear-gradient(153deg,#fff1 0 1px,transparent 1px 7px);opacity:.5}main{position:relative;max-width:68rem;margin:auto;padding:1.25rem}.mark{display:flex;align-items:center;gap:.65rem;letter-spacing:.16em;font-size:.8rem;font-weight:750;color:#f0d4b6}.mark i{border-radius:50%;width:10px;height:10px;background:#c06a5e;box-shadow:0 0 20px #ffa36a}.intro{display:grid;gap:2rem;align-items:center;min-height:55vh;padding:2.1rem 0}.mono{font:700 .78rem/1.4 system-ui;letter-spacing:.16em;color:#bd9d88}.title{margin:.4rem 0 .7rem;font:800 clamp(3rem,9vw,6rem)/1.02 "Songti SC",SimSun,serif;letter-spacing:-.04em}.desc{max-width:26rem;font-size:1.05rem;color:#eed7c2}.plate{background:#2e2324;border:1px solid #8d6753;border-radius:2px;box-shadow:8px 8px 0 #141111;overflow:hidden}.plate svg{display:block;width:100%;height:auto;max-height:320px}.foot{margin:2rem 0 0;padding-top:1rem;border-top:1px solid #654c47;color:#d6bbaa;font-size:.83rem}.ticket{padding:1.3rem;color:#352826;background:#f3e5d4;border-radius:4px;box-shadow:5px 5px 0 #121010;border-top:5px solid #9a4b42}.ticket h2{margin:.05rem 0 .55rem;font-size:1.32rem}.ticket p{margin:.6rem 0}.ticket form label{display:block;font-weight:700;margin-bottom:.45rem}.ticket input,.ticket button{width:100%;font:inherit;min-height:50px;border-radius:3px}.ticket input{border:1px solid #86665a;padding:.55rem;background:#fff9ef;color:#302327;font-size:16px}.ticket button{background:#753a34;color:#fff6e9;font-weight:750;border:0;margin-top:.75rem;cursor:pointer}.ticket .error{color:#892f32;font-weight:700}.tagbar{display:flex;align-items:center;flex-wrap:wrap;gap:.5rem;margin:1.1rem 0}.tagbar button{background:#33262a;color:#f4e1ca;border:1px solid #846359;border-radius:100px;font:inherit;font-size:.86rem;padding:.42rem .85rem;cursor:pointer;min-height:43px}.tagbar button[aria-pressed=true]{background:#f2ddc9;color:#412726}.rack{display:grid;gap:.95rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));padding-bottom:2rem}.card{display:flex;flex-direction:column;min-height:10.8rem;justify-content:flex-start;text-decoration:none;color:#362928;background:#f2e4d2;padding:1rem 1rem .7rem;border-top:3px solid #af6252;border-radius:3px;box-shadow:4px 4px 0 #130f12}.card:hover{background:#fff1dc}.card .number{font:700 .7rem/1 system-ui;letter-spacing:.16em;color:#814c43;display:flex;justify-content:space-between}.card h2{margin:.6rem 0 .45rem;font:800 1.33rem/1.24 "Songti SC",SimSun,serif}.card p{margin:0 0 .65rem;color:#604944;font-size:.86rem}.arrow{margin-top:auto;color:#8d443c;font-size:.8rem;font-weight:700}.card[hidden]{display:none}.library-hero{padding:2.4rem 0 1.08rem;border-bottom:1px solid #725953}.library-hero .title{font-size:clamp(2.8rem,8vw,5rem)}.library-hero p{margin:.5rem 0;color:#eed7c2}:focus-visible{outline:3px solid #d18f65;outline-offset:4px} @media(min-width:690px){main{padding:2rem}.intro{grid-template-columns:1.1fr .9fr}.ticket{max-width:32rem}.rack{gap:1.2rem}}`;
const esc=(s='')=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const wrap=(t,body)=>'<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><title>'+esc(t)+'</title><style>'+css+'</style></head><body><main><div class="mark"><i></i> 对桌案卷</div>'+body+'</main></body></html>';
const artwork='<div class="plate"><svg viewBox="0 0 470 300" role="img" aria-label="灯下，两份封签案卷平放在桌上"><defs><radialGradient id="gl"><stop stop-color="#efac72" stop-opacity=".46"/><stop offset="1" stop-color="#e69359" stop-opacity="0"/></radialGradient></defs><rect width="470" height="300" fill="#281d21"/><ellipse cx="268" cy="119" rx="202" ry="149" fill="url(#gl)"/><path d="M0 236L470 214V300H0Z" fill="#3d2928"/><g transform="translate(196 36)" fill="none" stroke="#e4a87b" stroke-width="4"><path d="M7 12Q49 -19 83 12L71 31H17Z M20 34L12 85Q47 113 79 85L70 34 M10 93L80 93 M43 98V137 M17 140H72"/><path d="M40 73q-11-11 7-33q-2 15 9 21q2 14-8 20" fill="#f7b77b"/></g><g transform="translate(42 214) rotate(-12)"><rect x="0" y="0" width="154" height="57" rx="2" fill="#e3c3a5"/><path d="M13 17h98M13 27h53" stroke="#5c4038"/><circle cx="125" cy="36" r="11" fill="#984639"/></g><g transform="translate(274 170) rotate(10)"><rect width="154" height="62" rx="2" fill="#f0d7b2"/><path d="M16 19h86M16 27h51" stroke="#5c4038"/><circle cx="119" cy="38" r="11" fill="#984639"/></g></svg></div>';
const renderUnlock=(error='')=>wrap('对桌案卷｜开启案卷','<section class="intro"><div><p class="mono">双人推理 · 二十四案</p><h1 class="title">我们各有<br>一半线索。</h1><p class="desc">一条口供，两种说法。你查你的案卷，我查我的。把证物对上，才能结案。</p></div>'+artwork+'</section><section class="ticket"><h2>打开案卷柜</h2><p>同伴打开同一个链接，输入同一个提取码。进案后，一人选甲本，一人选乙本。</p>'+(error?'<p class="error" role="alert">'+esc(error)+'</p>':'')+'<form method="post" action="/casefiles/unlock"><label for="code">提取码</label><input id="code" name="code" type="password" spellcheck="false" autocapitalize="none" autocomplete="off" maxlength="64" required><button>打开案卷柜 →</button></form></section><p class="foot">两人各用一台设备。不需要主持人，也别先看对方的案卷。</p>');
const renderLibrary=()=>wrap('对桌案卷｜案卷柜','<header class="library-hero"><div class="mono">二十四案 · 甲乙各执一份</div><h1 class="title">案卷柜</h1><p>先和同伴选同一案，再分开打开甲本、乙本。你们不必在同一间屋，但得听得见对方。</p></header><nav class="tagbar" aria-label="按题材筛选">'+['全部','旧俗','现实','异事'].map((x,i)=>'<button type="button" aria-pressed="'+(!i)+'" data-filter="'+x+'">'+x+'</button>').join('')+'<span class="mono" id="count" aria-live="polite">24 案</span></nav><section class="rack" aria-label="案卷目录">'+cases.map(([t,g,h],i)=>{const id=String(i+1).padStart(2,'0');const slug=i?'c'+id:'empty-wedding-boat';return '<a class="card" data-genre="'+esc(g)+'" href="/casefiles/'+slug+'/"><span class="number">案卷 '+id+' <span>'+esc(g)+'</span></span><h2>'+esc(t)+'</h2><p>'+esc(h)+'</p><span class="arrow">打开案卷 →</span></a>'}).join('')+'</section><script>const b=[...document.querySelectorAll("[data-filter]")],c=[...document.querySelectorAll(".card")];b.forEach(x=>x.addEventListener("click",()=>{b.forEach(y=>y.setAttribute("aria-pressed",String(y===x)));for(const a of c)a.hidden=x.dataset.filter!=="全部"&&a.dataset.genre!==x.dataset.filter;document.getElementById("count").textContent=c.filter(a=>!a.hidden).length+" 案"}))</script>');

return {
  unlock(error='',next='/casefiles/library/'){
    const page=renderUnlock(error);
    const escaped=String(next).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    return page.replace(/(<form\b[^>]*>)/i,'$1<input type="hidden" name="next" value="'+escaped+'">');
  },
  library(catalog){return renderLibrary(catalog);}
};

})();
