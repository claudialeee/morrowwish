// V3 opening discoveries: real map targets, optional, slot-local and independent of story proof.
(function(){
'use strict';
const fresh=()=>({chartStarted:false,parts:[],chartEcho:false,butterfly:0,seed:false,snack:null,door:false,nameplate:false,nameplateHome:false,moonleafTouched:false, keepsakes:[]});
function read(root){const saved=root?.sunlitGarden?.exploration||{};return {...fresh(),...saved,parts:[...new Set((saved.parts||[]).filter(i=>i===0||i===1))],keepsakes:[...new Set(saved.keepsakes||[])]};}
function reduce(before,event,canOpenDoor=false){
 const next={...before,parts:[...before.parts],keepsakes:[...before.keepsakes]};
 const remember=id=>{if(!next.keepsakes.includes(id))next.keepsakes.push(id);};
 switch(event){
 case 'chart-start':if(next.chartStarted)return null;next.chartStarted=true;break;
 case 'chart-0':case 'chart-1':{const i=Number(event.at(-1));if(!next.chartStarted||next.parts.includes(i))return null;next.parts.push(i);if(i===1)remember('windblown-chart');break;}
 case 'chart-echo':if(!next.parts.includes(0)||next.chartEcho)return null;next.chartEcho=true;break;
 case 'butterfly':if(next.butterfly>=3)return null;next.butterfly++;if(next.butterfly===3)remember('ear-flower');break;
 case 'seed':if(next.seed)return null;next.seed=true;remember('golden-seed');break;
 case 'snack-keep':case 'snack-eat':if(next.snack)return null;next.snack=event.slice(6);if(next.snack==='keep')remember('fish-cake');break;
 case 'door':if(!canOpenDoor||next.door)return null;next.door=true;remember('old-garden-postcard');break;
 case 'nameplate':if(next.nameplate)return null;next.nameplate=true;break;
 case 'nameplate-home':if(!canOpenDoor||next.nameplateHome)return null;next.nameplateHome=true;break;
 case 'moonleaf-touch':if(!canOpenDoor||next.moonleafTouched)return null;next.moonleafTouched=true;break;
 case 'memory-lantern':if(!canOpenDoor||next.keepsakes.includes(event))return null;remember(event);break;
 case 'memory-map':if(!canOpenDoor||next.keepsakes.includes(event))return null;remember(event);break;
 case 'revisit-qilan':case 'revisit-yahe':case 'revisit-xiaomao':if(!canOpenDoor||next.keepsakes.includes(event))return null;remember(event);break;
 default:return null;
 }return next;
}
const zh=()=>window.MorrowwishI18n?.get?.()==='zh',tr=(a,b)=>zh()?a:b;
const rootState=()=>window.State?.S;
const view=()=>window.CatBondResonance?.view?.();
function explorationUnlocked(v,completed=[]){return !!v&&(v.current?.id==='prologue:P-05'||!!v.ending||completed.includes('prologue:P-05'));}
const eligible=()=>window.__game?.scene==='yard'&&!!rootState()&&explorationUnlocked(view(),rootState()?.resonance?.completed||[]);
function covered(){return !!document.querySelector('#panel.open,.res-host,.cbcp-root:not([hidden]),#cb-player-first-intro,#cb-system-menu:not([hidden])')||!!window.__game?.yard?.placement;}
function commit(event){if(!eligible())return false;const s=rootState(),old=s.sunlitGarden,next=reduce(read(s),event,event==='door'?!!view()?.ending:!!rootState()?.resonance?.completed?.includes('harbor:H-05'));if(!next)return false;s.sunlitGarden={...(old||{}),exploration:next};try{if(window.State.save()?.ok===true)return true;}catch{}if(old===undefined)delete s.sunlitGarden;else s.sunlitGarden=old;window.__game?.toast?.({zh:'保存失败，请再试一次。',en:'Could not save. Try again.'});return false;}
const toast=(a,b)=>window.__game?.toast?.({zh:a,en:b});
const shapes={
 butterfly:'<path d="M0 0C-23-27-26-4-9 5C-25 14-12 24 0 6C12 24 25 14 9 5C26-4 23-27 0 0Z" fill="#e5b776" stroke="#996d49" stroke-width="1.1"/><path d="M0 0V10M-3-1-7-7M3-1 7-7" fill="none" stroke="#70513d" stroke-width="1.4" stroke-linecap="round"/><path d="M-15-4-9 0M15-4 9 0" stroke="#fff4d0" stroke-width="2" stroke-linecap="round"/>',
 seed:'<path d="M-5 9Q-15-1-2-7Q13-13 8 1Q4 8-5 9Z" fill="#c49b55" stroke="#8c724d"/><path d="M-5 9 4-4" stroke="#f5e2b1" stroke-width="1.4"/><path d="M-13-10v-8m-4 4h8M13 4v-8m-4 4h8" stroke="#ffe5a2" stroke-width="1.7" stroke-linecap="round"/>',
 snack:'<path d="M-19-2Q-8-15 5-6L17-13V10L5 4Q-8 15-19-2Z" fill="#d4a367" stroke="#9a7248" stroke-width="1.5"/><circle cx="-10" cy="-2" r="1.6" fill="#785c40"/><path d="M-2-6q5 4 0 8" fill="none" stroke="#f4cf91" stroke-width="2"/>',
 chart:'<path d="m-15-9 26-3 4 20-11-3-7 5-11-3z" fill="#f8e7bd" stroke="#b38d5a" stroke-width="1.2"/><path d="m-9-3 5 3 5-5 6 3m-14 8 8-3" fill="none" stroke="#83a2a2" stroke-width="1.4" stroke-linecap="round"/>',
 nameplate:'<path d="M-19-12Q-21-15-17-15H17Q21-15 19-10L17 12Q17 15 12 15H-15Q-19 15-19 11Z" fill="#bf9767" stroke="#75533e" stroke-width="1.5"/><circle cx="-13" cy="-8" r="2" fill="#694e38"/><circle cx="13" cy="-8" r="2" fill="#694e38"/><path d="M-10 1l5 3m-3-6l5 3M3 7l5-3m-3 6l5-3" fill="none" stroke="#75533e" stroke-width="1.3" stroke-linecap="round"/>',
 door:'<path d="M0-13 4-4 13 0 4 4 0 13-4 4-13 0-4-4Z" fill="#f8d98f" stroke="#b59158" stroke-width="1"/><circle r="2.5" fill="#fff8d8"/>'
};
const targets={
 butterfly:{labels:['追蝴蝶','Chase butterfly'],type:'butterfly',points:[[.36,.46],[.79,.55],[.48,.68]]},
 seed:{labels:['花丛里的亮光','Glint among flowers'],type:'seed',points:[[.87,.70]]},
 snack:{labels:['鱼饼','Fish cake'],type:'snack',points:[[.15,.56]]},
 moonleaf:{labels:['和暮铃一起碰月叶','Touch the moonleaf with Luna'],type:'seed',points:[[.76,.70]]},
 nameplate:{labels:['查看旧门牌','Old door sign'],type:'nameplate',points:[[.25,.40]]},
 door:{labels:['打不开的旧屋','Locked old house'],type:'door',points:[[.18,.37]]},
 'chart-echo':{labels:['旧铃的回应','Investigate the answering bell'],type:'door',points:[[.58,.36]]},
 'chart-0':{labels:['飞走的航图','Windblown chart'],type:'chart',points:[[.75,.36]]},
 'chart-1':{labels:['另一片航图 · 可选','Another chart piece · optional'],type:'chart',points:[[.40,.59]]},
 'memory-map':{labels:['查看旅行地图','Read journey map'],type:'chart',points:[[.30,.53]]},
 'memory-lantern':{labels:['点亮歪耳灯','Light crooked-ear lantern'],type:'door',points:[[.60,.42]]}
};
let layer=null,buttons=new Map(),owner=null,popup=null,pending=null,projection=null;
function closePopup(){popup?.remove();popup=null;}
function init(parent){if(layer)return;layer=document.createElement('div');layer.className='sg-exploration-layer';layer.setAttribute('aria-label',tr('花园探索','Garden discoveries'));parent.append(layer);
 for(const [id,target] of Object.entries(targets)){const b=document.createElement('button');b.type='button';b.className='sg-discovery sg-discovery-'+target.type;b.dataset.gardenExplore=id;b.hidden=true;b.innerHTML='<svg viewBox="-24 -24 48 48" aria-hidden="true">'+shapes[target.type]+'</svg><span class="sg-discovery-label"></span>';b.onclick=()=>interact(id);layer.append(b);buttons.set(id,b);}
}
function pulse(id){const b=buttons.get(id);if(!b)return;const cat=window.__game?.yard?.entities?.find(e=>e.cat.uid===owner?.cats?.[0]?.uid)||window.__game?.yard?.entities?.find(e=>e.cat.species==='jinjc');if(cat&&id==='butterfly'){cat.pounceT=.8;cat.setPose?.('play',.8);}window.MorrowwishAudio?.effect?.('discover');}
function signView(ending){
 if(popup)return;popup=document.createElement('section');popup.className='sg-discovery-choice sg-sign-view';popup.setAttribute('role','dialog');popup.setAttribute('aria-label',tr('旧门牌','Old door sign'));
 Object.assign(popup.style,{width:'min(360px,88vw)',maxHeight:'75vh',overflowY:'auto',boxSizing:'border-box',padding:'16px',display:'flex',flexDirection:'column',gap:'12px',background:'#fff6e2',color:'#59432f'});
 const board=document.createElement('div');Object.assign(board.style,{background:'linear-gradient(150deg,#d8b080,#b78957)',border:'3px solid #865e3f',borderRadius:'12px',padding:'18px 14px',textAlign:'center',color:'#4c311f',boxShadow:'inset 0 0 0 3px #e4c39a'});board.textContent=ending?tr('阳光花园 · 小曦和暮铃的家','Sunlit Garden · Sunny & Luna’s home'):tr('阳光花园','Sunlit Garden');
 const clue=document.createElement('p');clue.style.margin='0';clue.textContent=ending?tr('你和暮铃终于有了共同的家。','You and Luna are home at last.'):tr('背面只有磨损的爪印。这座花园以前也有猫住过吧？','Only worn paw marks remain on the back. Cats must have lived here before.');
 const close=document.createElement('button');close.type='button';close.textContent=tr('放回门牌','Put the sign back');close.onclick=closePopup;popup.append(board,clue,close);layer.append(popup);close.focus();
}
function postcardView(){
 if(popup)return;popup=document.createElement('section');popup.className='sg-discovery-choice sg-postcard-view';popup.setAttribute('role','dialog');popup.setAttribute('aria-modal','true');popup.setAttribute('aria-label',tr('旧花园明信片','Old garden postcard'));
 Object.assign(popup.style,{inset:'0',margin:'auto',transform:'none',isolation:'isolate',width:'min(560px,90vw)',maxWidth:'90%',height:'fit-content',maxHeight:'min(80vh,90%)',overflowY:'auto',boxSizing:'border-box',padding:'14px',display:'flex',flexDirection:'column',gap:'8px',background:'#f8eed9',color:'#59432f',border:'1px solid #c7ad88',borderRadius:'14px',boxShadow:'0 8px 32px #30221755'});
 const title=document.createElement('strong');title.textContent=tr('窗边的旧明信片','A postcard by the window');
 const photo=document.createElement('img');photo.className='sg-postcard-art';photo.alt=tr('阳光花园的旧明信片','Old Sunlit Garden postcard');photo.onerror=()=>{photo.hidden=true;photo.style.display='none';};Object.assign(photo.style,{display:'block',alignSelf:'center',width:'100%',height:'auto',maxHeight:'min(48vh,330px)',objectFit:'contain',borderRadius:'5px',flexShrink:'0'});for(const [key,value] of Object.entries({'filter':'none','backdrop-filter':'none','mix-blend-mode':'normal','opacity':'1','animation':'none','transition':'none','transform':'none','mask':'none','background':'none','box-shadow':'none','image-rendering':'auto'}))photo.style.setProperty(key,value,'important');photo.src='assets/garden/old-garden-postcard.webp?v=cdb8ac6350cebfbbbd675c6d910ce1a7ead59f94';
 const note=document.createElement('p');note.textContent=tr('背面写着：“修完铃就回家。罐罐在窗边，记得多留一罐。”','On the back: “Home when the bells are fixed. Canned fish by the window. Don’t forget to save an extra can.”');note.style.margin='0';
 
 const close=document.createElement('button');close.type='button';close.textContent=tr('收好明信片','Put the postcard away');close.onclick=closePopup;popup.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closePopup();}};popup.append(title,photo,note,close);layer.append(popup);close.focus();
}
function memoryView(id){
 if(popup)return;const lantern=id==='memory-lantern',s=read(owner),lit=s.keepsakes.includes(id);
 popup=document.createElement('section');popup.className='sg-discovery-choice sg-memory-view';popup.setAttribute('role','dialog');popup.setAttribute('aria-modal','true');
 const title=document.createElement('strong'),art=document.createElement('img'),copy=document.createElement('p'),action=document.createElement('button'),close=document.createElement('button');
 title.textContent=lantern?tr('小栗的歪耳灯','Pip’s crooked-ear lantern'):tr('六地旅行地图','Map of the six regions');popup.setAttribute('aria-label',title.textContent);art.src='assets/canon22-final-art/'+(lantern?'garden-lantern':'garden-route-map')+'.webp';art.alt=title.textContent;action.type=close.type='button';close.textContent=tr('放回去','Put it back');close.onclick=closePopup;
 function render(){const done=read(owner).keepsakes.includes(id);copy.textContent=lantern?(done?tr('暖暖的灯光照出歪耳小猫。暮铃：小栗看到一定会很开心！','A warm glow reveals a crooked-eared cat. Luna: Pip would be delighted!'):tr('小栗送给我们的灯，还记得千灯城的影子戏吗？','The lantern Pip gave us. Remember Lantern City’s shadow show?')):(done?tr('地图上留下了六地的爪印。暮铃：下次我们还可以一起去看望大家！','Pawprints mark all six regions. Luna: We can visit everyone again together!'):tr('栖蓝送来的地图，记录着我们一起走过的六个地方。','The map from Skye records the six places we visited together.'));action.hidden=done;action.textContent=lantern?tr('点亮灯笼','Light the lantern'):tr('标记我们的旅程','Mark our journey');art.classList.toggle('is-lit',lantern&&done);}
 action.onclick=()=>{if(owner!==rootState()||!eligible()){closePopup();return;}if(commit(id)){pulse(id);window.MorrowwishAudio?.note?.(523.25,.35,.12);render();}};
 popup.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();closePopup();}};popup.append(title,art,copy,action,close);layer.append(popup);render();(lit?close:action).focus();
}
function snackChoice(){if(popup)return;popup=document.createElement('section');popup.className='sg-discovery-choice';popup.setAttribute('role','dialog');popup.setAttribute('aria-label',tr('鱼饼','Fish cake'));
 const p=document.createElement('p');p.textContent=tr('一小块香喷喷的鱼饼。','A delicious little fish cake.');popup.append(p);
 for(const [id,a,b] of [['snack-keep','带在身上','Keep for later'],['snack-eat','现在吃掉','Eat now'],['close','暂时不拿','Leave it']]){const button=document.createElement('button');button.type='button';button.textContent=tr(a,b);button.onclick=()=>{if(owner!==rootState()||!eligible()){closePopup();return}if(id==='close'){closePopup();return}if(commit(id)){closePopup();pulse('snack');toast(id==='snack-keep'?'获得：鱼饼 ×1':'香香脆脆的，适合出门前吃。',id==='snack-keep'?'Received: Fish cake ×1':'A crisp little breakfast.');}};popup.append(button);}layer.append(popup);
}
function moonleafPose(now,start,home,target,arrived=null){const t=Math.max(0,Math.min(1,(now-start)/1200)),u=t*t*(3-2*t),back=arrived===null?0:Math.max(0,Math.min(1,(now-arrived-750)/950)),b=back*back*(3-2*back),mix=u*(1-b);return {x:home.x+(target.x-home.x)*mix,y:home.y+(target.y-home.y)*mix,touching:arrived!==null&&now-arrived<750,done:arrived!==null&&back>=1};}
function companionPose(x,y){if(pending?.id!=='moonleaf'||pending.owner!==rootState())return null;const now=performance.now();return moonleafPose(now,pending.started,{x,y},{x:pending.x+38,y:pending.y+3},pending.arrived??null);}
function cancelChase(){if(!pending)return;delete pending.cat._gardenExploreTarget;const id=pending.id;pending=null;const b=buttons.get(id);if(b)b.disabled=false;}
function explorationPlayer(game){return game?.yardPlayer?.()||null;}
function startChase(id='butterfly'){if(pending||!projection)return false;const cat=explorationPlayer(window.__game),b=buttons.get(id);if(!cat||!b||cat._gardenRest||cat._playBuildT>0){toast('小猫正在忙，等一下再追蝴蝶。','Your cat is busy. Try the butterfly again in a moment.');return false;}
 const {rect,r,w,h}=projection,ground=window.World?.gardenGround?.(w,h);if(!ground)return false;const bound=(n,a,b)=>Math.max(a,Math.min(b,n));const pt=b._gardenWorldPoint;const x=bound(pt?.x??(r.left+parseFloat(b.style.left)-rect.left)/rect.width*w,ground.left,ground.right),y=bound(pt?.y??((r.top+parseFloat(b.style.top)-rect.top)/rect.height*h+18),ground.top,ground.bottom);pending={cat,x,y,id,owner,started:performance.now(),arrived:null,lastProgress:performance.now(),bestDistance:Infinity};cat._gardenExploreTarget={x,y};b.disabled=true;return true;}
function finishChase(){if(!pending)return;const {cat,id}=pending,s=read(owner);cancelChase();if(id==='moonleaf'){if(!view()?.ending||!commit('moonleaf-touch'))return;pulse(id);toast('两片新叶舒展开来。','Two new leaves unfold.');return;}if(!commit('butterfly'))return;cat.pounceT=.8;cat.setPose?.('play',.8);pulse('butterfly');toast(s.butterfly===2?'获得纪念物：落在耳尖的花':'蝴蝶又飞到了另一处！ '+(s.butterfly+1)+'/3',s.butterfly===2?'Keepsake received: A little flower':'The butterfly flutters away! '+(s.butterfly+1)+'/3');}
function interact(id,arrived=false){if(owner!==rootState()||!eligible()||covered())return false;const b=buttons.get(id);if(!b||b.hidden)return false;
 const game=window.__game,pt=b._gardenWorldPoint;
 if(!arrived&&id!=='butterfly'&&id!=='moonleaf'&&pt&&game?.yardExploreEnabled?.()&&!game.yardNear(pt.x,pt.y,.10))return game.yardWalkTo(pt.x,pt.y,()=>interact(id,true));
 const s=read(owner);
 if(id==='butterfly'||id==='moonleaf'){closePopup();return startChase(id);}cancelChase();
 if(id==='snack'){snackChoice();return true;}closePopup();
 if(id==='memory-map'||id==='memory-lantern'){if(!journeyKeepsakes(owner,view()))return false;memoryView(id);return true;}
 if(id==='nameplate'){const ended=!!view()?.ending,event=ended?'nameplate-home':'nameplate';if(!(ended?s.nameplateHome:s.nameplate)){if(!commit(event))return false;pulse(id);}signView(ended);return true;}
 if(id==='door'){if(!view()?.ending){toast('旧屋的门还打不开。等旅程结束后，再回来看看吧。','The old house is still locked. Come back after your journey is over.');return true;}if(!s.door){if(!commit('door'))return false;pulse(id);toast('获得纪念物：旧花园明信片','Keepsake received: Old garden postcard');}postcardView();return true;}
 if(!commit(id))return false;pulse(id);

 if(id==='seed')toast('获得：浅金色种子 ×1','Received: Golden seed ×1');

 if(id==='chart-0'){window.MorrowwishAudio?.note?.(392,.4,.15);const slot=owner;setTimeout(()=>{if(rootState()===slot&&window.__game?.scene==='yard')window.MorrowwishAudio?.note?.(523.25,.55,.15)},260);toast('获得：航图碎片 · 旧铃回应了你的旋律！去看看那口铃。','Received: Chart fragment · The old bell answers your tune! Investigate the bell.');}
 if(id==='chart-echo'){window.MorrowwishAudio?.note?.(523.25,.5,.18);toast('铃绳没有动，却回了同样的音。告诉那只陌生猫！','The cord never moved, yet the bell answered. Tell the traveler!');}
 if(id==='chart-1')toast('获得纪念物：风中的航图','Keepsake received: Windblown chart');
 return true;
}
// Ending keepsakes are projections of earned scene evidence, not new checklist gates.
function journeyKeepsakes(root,v){const c=root?.resonance?.completed||[],i=root?.resonanceExploration?.interactions||{};if(!c.includes('finale:B-04'))return null;return {map:c.includes('harbor:H-05'),moonleaf:c.includes('forest:R-04'),lantern:c.includes('forge:E-04')?(i['forge:E-01:puzzle:lantern-show']?.shape??2):null,cups:root.resonance?.choices?.['sky:S-04']==='search'?3:2,flight:i['sky:S-03:puzzle:joint-flight']?.route||null};}
const finalArtCache=new Map();
function finalArt(ctx,name,x,y,w,h){if(typeof Image!=='function')return false;let im=finalArtCache.get(name);if(!im){im=new Image();im.decoding='async';im.src='assets/canon22-final-art/'+name+'.webp';finalArtCache.set(name,im);}if(!im.complete||!im.naturalWidth)return false;const s=Math.min(w/im.naturalWidth,h/im.naturalHeight),dw=im.naturalWidth*s,dh=im.naturalHeight*s;ctx.drawImage(im,x-dw/2,y-dh/2,dw,dh);return true;}
function drawJourney(ctx,w,h,art,root,v){const k=journeyKeepsakes(root,v);if(!k)return;const pos=(x,y)=>[art.x+art.width*x,art.y+art.height*y],s=Math.max(.7,Math.min(1.25,w/960));ctx.save();const place=(x,y,draw)=>{ctx.save();ctx.translate(...pos(x,y));ctx.scale(s,s);draw();ctx.restore();};const oval=(x,y,rx,ry,color)=>{ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();};
if(read(root).nameplateHome)place(.25,.40,()=>{ctx.fillStyle='#b98c62';ctx.strokeStyle='#75533e';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(-32,-17,64,34,6);ctx.fill();ctx.stroke();const name=String(root?.cats?.[0]?.nickname||'').trim();ctx.fillStyle='#543925';ctx.font='600 11px system-ui,sans-serif';ctx.textAlign='center';if(name)ctx.fillText(name,0,-5,56);for(const x of [-10,10]){const y=name?6:0;oval(x,y,4,3,'#72503a');for(const dx of [-4,0,4])oval(x+dx,y-5,1.8,2,'#72503a');}});
if(k.map)place(.30,.53,()=>{if(finalArt(ctx,'garden-route-map',0,0,86,58)){if(read(root).keepsakes.includes('revisit-qilan')||read(root).keepsakes.includes('memory-map')){oval(10,-5,5,5,'#ffe2a0');oval(10,-5,2,2,'#a86c52');}return;}ctx.fillStyle='#f4dfb3';ctx.fillRect(-23,-14,46,28);ctx.strokeStyle='#779c85';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-16,8);ctx.lineTo(-6,-4);ctx.lineTo(5,4);ctx.lineTo(17,-8);ctx.stroke();oval(17,-8,3,3,'#d39e61');});
if(k.moonleaf)place(.76,.70,()=>{if(finalArt(ctx,'garden-moonleaf',0,-23,80,94)){if(read(root).moonleafTouched||read(root).keepsakes.includes('revisit-yahe')){oval(-13,-43,3,3,'#ffecc0');oval(15,-46,3,3,'#ffecc0');}return;}oval(0,4,22,7,'#987450');ctx.strokeStyle='#719b5d';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,3);ctx.quadraticCurveTo(-4,-14,1,-25);ctx.stroke();oval(-7,-17,read(root).moonleafTouched?12:5,5,'#a8cf85');oval(8,-26,read(root).moonleafTouched?13:5,6,'#d4e5a1');if(read(root).moonleafTouched){oval(-13,-29,3,3,'#ffecc0');oval(15,-32,3,3,'#ffecc0');}});
if(k.lantern!==null)place(.60,.42,()=>{if(read(root).keepsakes.includes('memory-lantern')){const glow=ctx.createRadialGradient(0,0,3,0,0,62);glow.addColorStop(0,'#ffdd8a99');glow.addColorStop(1,'#ffdd8a00');ctx.fillStyle=glow;ctx.fillRect(-62,-62,124,124);}if(finalArt(ctx,'garden-lantern',0,0,72,82)){finalArt(ctx,read(root).keepsakes.includes('revisit-xiaomao')?'shadow-cat':(['shadow-fish','shadow-butterfly','shadow-cat'][k.lantern]||'shadow-cat'),0,0,22,20);return;}oval(0,0,17,20,'#f6bd74');oval(0,0,13,16,'#ffe1a0');ctx.fillStyle='#75553f';if(k.lantern===0){oval(0,0,7,4,'#75553f');ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(-12,-5);ctx.lineTo(-12,5);ctx.fill();}else if(k.lantern===1){oval(-4,-2,4,6,'#75553f');oval(4,-2,4,6,'#75553f');}else{oval(0,2,7,6,'#75553f');ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(-8,-9);ctx.lineTo(0,-4);ctx.lineTo(6,-10);ctx.lineTo(7,1);ctx.fill();}oval(12,-15,3,3,'#fff9cf');});
place(.48,.67,()=>{oval(0,7,30,11,'#b5966e');for(let i=0;i<k.cups;i++){const x=(i-(k.cups-1)/2)*16;if(finalArt(ctx,'garden-teacup',x,0,27,26))continue;ctx.fillStyle='#a9b8b5';ctx.fillRect(x-6,-3,12,7);oval(x,4,6,2,'#879d9b');ctx.fillStyle='#e4ae74';ctx.fillRect(x-5,-2,10,5);oval(x,-3,6,3,'#e8e4d7');oval(x,-3,4.5,1.8,'#c38a69');}});
/* Flight memory remains in the journal. */ctx.restore();}
// Place full, real touch rectangles, not guessed icon centers. Use a
// deterministic grid fallback for crowded phone/landscape layouts.
function placeMarker(px,py,bw,bh,W,H,avoid=[]){
 const clamp=(a,lo,hi)=>Math.max(lo,Math.min(Math.max(lo,hi),a)),hx=bw/2+3,hy=bh/2+3;
 const bound=(x,y)=>[clamp(x,hx,W-hx),clamp(y,hy,H-hy)];
 const rect=([x,y])=>({left:x-bw/2,top:y-bh/2,right:x+bw/2,bottom:y+bh/2});
 const overlap=(a,b)=>Math.max(0,Math.min(a.right,b.right+4)-Math.max(a.left,b.left-4))*Math.max(0,Math.min(a.bottom,b.bottom+4)-Math.max(a.top,b.top-4));
 const points=[bound(px,py)];
 for(let n=1;n<=3;n++)for(const [dx,dy] of [[0,-1],[1,0],[-1,0],[0,1],[1,-1],[-1,-1],[1,1],[-1,1]])points.push(bound(px+dx*n*(bw+5),py+dy*n*(bh+5)));
 for(let y=hy;y<=H-hy+.01;y+=bh+5)for(let x=hx;x<=W-hx+.01;x+=bw+5)points.push([x,y]);
 let best=points[0],score=Infinity;
 for(const p of points){const box=rect(p),cost=avoid.reduce((sum,b)=>sum+overlap(box,b),0)*1000+Math.hypot(p[0]-px,p[1]-py);if(cost<score){score=cost;best=p;}if(cost===0)break;}
 return {x:best[0],y:best[1],box:rect(best)};
}
function draw(parent,ctx,w,h,npcRects=[]){
 init(parent);const layerLabel=tr('花园探索','Garden discoveries');if(layer.getAttribute('aria-label')!==layerLabel)layer.setAttribute('aria-label',layerLabel);if(owner!==rootState()){cancelChase();owner=rootState();closePopup();}
 const valid=eligible()&&!covered(),s=read(owner),v=view();
 if(!valid){cancelChase();closePopup();layer.hidden=true;return;}layer.hidden=false;
 const game=window.__game,rect=game?.yardViewportRect?.()||ctx.canvas.getBoundingClientRect(),r=parent.getBoundingClientRect(),art=window.World?.gardenArtworkRect?.(w,h)||{x:0,y:0,width:w,height:h};
 if(!w||!h||!rect.width||!rect.height)return;
 if(pending&&(projection?.w!==w||projection?.h!==h||!window.__game?.yard?.entities?.includes(pending.cat)))cancelChase();
 projection={rect,r,w,h};drawJourney(ctx,w,h,art,owner,v);
 const left=Math.max(0,art.x),right=Math.min(w,art.x+art.width),top=Math.max(0,art.y),bottom=Math.min(h,art.y+art.height);
 const relative=b=>({left:b.left-r.left,top:b.top-r.top,right:b.right-r.left,bottom:b.bottom-r.top});
 const placed=[...parent.querySelectorAll('.sg-prologue-guide:not([hidden]),.sg-npc-talk-marker:not([hidden])')].map(el=>relative(el.getBoundingClientRect())).concat(npcRects);
 // Required chart pieces take precedence over optional discoveries.
 const ordered=[...buttons].sort(([a],[b])=>Number(b.startsWith('chart-'))-Number(a.startsWith('chart-')));
 for(const [id,b] of ordered){const def=targets[id],isChart=id.startsWith('chart-'),memory=id.startsWith('memory-'),keepsakes=memory?journeyKeepsakes(owner,v):null,show=memory?(id==='memory-map'?!!keepsakes?.map:!!keepsakes&&keepsakes.lantern!==null):id==='butterfly'?s.butterfly<3:id==='seed'?!s.seed:id==='snack'?!s.snack:id==='door'?true:id==='nameplate'?!v?.ending:id==='moonleaf'?!!v?.ending&&!!journeyKeepsakes(owner,v)?.moonleaf&&!s.moonleafTouched:id==='chart-echo'?s.chartStarted&&s.parts.includes(0)&&!s.chartEcho&&!v?.openingMet&&v?.current?.id==='prologue:P-05':id==='chart-1'?s.chartStarted&&s.parts.includes(0)&&!s.parts.includes(1):s.chartStarted&&!v?.openingMet&&v?.current?.id==='prologue:P-05'&&!s.parts.includes(0);
  /* director 17686126 crit 2 #3: before the first talk with the stranger, the garden shows only the main target (no side labels) */
  b.hidden=!show||isChart||(v?.current?.id==='prologue:P-05'&&!v?.openingMet&&!s.chartStarted)||!window.State?.S?.vipRpg?.firstWin;/* starbell-7 (review B1): side labels stay hidden until the first fight is won */if(b.hidden)continue;
  b.dataset.questPrimary=String(id==='nameplate'&&v?.current?.id==='prologue:P-05'&&!v?.openingMet);
  const p=def.points[id==='butterfly'?Math.min(2,s.butterfly):0];
  const wx=memory?art.x+art.width*p[0]:left+(right-left)*p[0],wy=memory?art.y+art.height*p[1]:top+(bottom-top)*p[1],ground=window.World?.gardenGround?.(w,h);
  b._gardenWorldPoint=ground?{x:Math.max(ground.left,Math.min(ground.right,wx)),y:Math.max(ground.top,Math.min(ground.bottom,wy+18))}:{x:wx,y:wy};
  const pt=b._gardenWorldPoint;if(b.dataset.questPrimary!=='true'&&!isChart&&!memory&&id!=='door'&&id!=='nameplate'&&id!=='butterfly'&&id!=='snack'&&pending?.id!==id&&game?.yardExploreEnabled?.()&&!game.yardNear(pt.x,pt.y,.28)){b.hidden=true;continue;}
  const preferredX=rect.left+wx/w*rect.width-r.left,preferredY=rect.top+wy/h*rect.height-r.top;
  const label=id==='memory-lantern'&&s.keepsakes.includes(id)?tr('欣赏歪耳灯','Admire lantern'):id==='door'&&v?.ending?(s.door?tr('重看旧明信片','Read the old postcard'):tr('新回忆！打开旧屋','New memory! Open the old house')):tr(...def.labels);
  if(b.getAttribute('aria-label')!==label){b.setAttribute('aria-label',label);b.title=label;b.querySelector('.sg-discovery-label').textContent=label;}
  if(id==='door'){const unlocked=!!v?.ending&&!s.door;const icon=b.querySelector('svg'),tag=b.querySelector('.sg-discovery-label');icon.style.filter=unlocked?'drop-shadow(0 0 6px #ffcf54)':'';tag.style.background=unlocked?'#ffe3a3':'';tag.style.color=unlocked?'#593712':'';tag.style.fontWeight=unlocked?'700':'';b.dataset.newMemory=String(unlocked);}
  const bw=b.offsetWidth||84,bh=b.offsetHeight||70;
  // A running butterfly/moonleaf action owns its target until it finishes.
  const fixed=!game?.yardExploreEnabled?.()&&pending?.id===id&&Number.isFinite(parseFloat(b.style.left))&&Number.isFinite(parseFloat(b.style.top));
  const p0=fixed?{x:parseFloat(b.style.left),y:parseFloat(b.style.top)}:placeMarker(preferredX,preferredY,bw,bh,r.width,r.height,placed);
  const {x,y}=p0;placed.push(p0.box||{left:x-bw/2,top:y-bh/2,right:x+bw/2,bottom:y+bh/2});b.style.left=x+'px';b.style.top=y+'px';

 }
 if(pending){const now=performance.now(),distance=Math.hypot(pending.cat.x-pending.x,pending.cat.y-pending.y),arrived=distance<12;if(distance<pending.bestDistance-2){pending.bestDistance=distance;pending.lastProgress=now;}
 if(pending.id==='moonleaf'){if(pending.arrived===null&&arrived&&now-pending.started>=1200){pending.arrived=now;pending.cat.setPose?.('play',.8);window.MorrowwishAudio?.effect?.('discover');}if(pending.arrived!==null){const t=now-pending.arrived;if(t<750){ctx.save();ctx.globalAlpha=Math.sin(Math.PI*t/750);/* No extra inset painting during the gesture. */ctx.strokeStyle='#f4e5a2';ctx.lineWidth=2;for(let i=0;i<6;i++){const a=i*Math.PI/3+t*.003,r=18+t*.035;ctx.beginPath();ctx.arc(pending.x+Math.cos(a)*r,pending.y-18+Math.sin(a)*r*.6,3,0,Math.PI*2);ctx.stroke();}ctx.restore();}if(t>=1700)finishChase();}else if(now-pending.started>10000){cancelChase();toast('走近月叶再试一次。','Walk closer to the moonleaf and try again.');}}
 else if(arrived)finishChase();else if(now-pending.lastProgress>15000){cancelChase();toast('蝴蝶停下来了，再试一次吧。','The butterfly is waiting. Try again.');}}
}
function reset(){cancelChase();projection=null;if(layer)layer.hidden=true;closePopup();}
window.GardenExploration=Object.freeze({draw,reset,read,reduce,explorationUnlocked,journeyKeepsakes,moonleafPose,companionPose,placeMarker,explorationPlayer,beginChart:()=>read(rootState()).chartStarted||commit('chart-start'),completeRevisit:id=>['qilan','yahe','xiaomao'].includes(id)&&!!view()?.ending&&view()?.returned?.includes(id)&&commit('revisit-'+id),chartReady:()=>{const s=read(rootState());return s.parts.includes(0)&&s.chartEcho;}});
})();
