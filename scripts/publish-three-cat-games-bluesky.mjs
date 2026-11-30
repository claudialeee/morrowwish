import fs from 'node:fs';
const text="Three cat games, endless pawsibilities! 🐾\n🌟 Echoes of the Starbell — magical adventures\n⚔️ Cat Bond — collect, bond & battle\n🐟 Pawsibly Innocent — adorable mischief\n\nPlay free: https://morrowwish.vercel.app/\n\n@indiedevbot.bsky.social @newindiedevbot.bsky.social\n#CozyGames #IndieDev",did='did:plc:d55banmfpsnzmt35hqmmwha7',api='https://bsky.social/xrpc/';
async function req(url,opts={}){const r=await fetch(url,{...opts,signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
const session=await req(api+'com.atproto.server.createSession',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifier:'morrowwishgames.bsky.social',password:process.env.MORROW_BLUESKY_APP_PASSWORD})});if(session.did!==did)throw Error('Wrong account');
const auth={Authorization:'Bearer '+session.accessJwt};
const feed=await req('https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor='+encodeURIComponent(did)+'&limit=50');
const old=feed.feed.find(x=>x.post.record.text===text&&x.post.record.embed?.$type==='app.bsky.embed.images');
const mentions={'@indiedevbot.bsky.social':'did:plc:mxpuaozhcvmu2fazmn2lyjnj','@newindiedevbot.bsky.social':'did:plc:nptvomhr2s2m7fduabripuyj'};
const facets=[...text.matchAll(/https:\/\/[^\s]+|@[a-z0-9.]+|#[A-Za-z0-9]+/g)].map(m=>({index:{byteStart:Buffer.byteLength(text.slice(0,m.index)),byteEnd:Buffer.byteLength(text.slice(0,m.index+m[0].length))},features:[m[0].startsWith('https://')?{$type:'app.bsky.richtext.facet#link',uri:m[0]}:m[0].startsWith('@')?{$type:'app.bsky.richtext.facet#mention',did:mentions[m[0]]}:{$type:'app.bsky.richtext.facet#tag',tag:m[0].slice(1)}]}));
if([...text].length>300||facets.length!==5)throw Error('Caption validation failed');
let uri=old?.post.uri;
if(!uri){
 const image=fs.readFileSync('/tmp/three-cat-games.jpg');if(image.length>1000000||image.length<10000)throw Error('Invalid JPEG');
 const {blob}=await req(api+'com.atproto.repo.uploadBlob',{method:'POST',headers:{...auth,'Content-Type':'image/jpeg'},body:image});
 const record={$type:'app.bsky.feed.post',text,createdAt:new Date().toISOString(),facets,langs:['en'],embed:{$type:'app.bsky.embed.images',images:[{alt:'Watercolor poster showing three Morrow Wish cat games: Echoes of the Starbell, Cat Bond, and Pawsibly Innocent. All free browser games.',image:blob,aspectRatio:{width:1080,height:1080}}]}};
 const created=await req(api+'com.atproto.repo.createRecord',{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({repo:did,collection:'app.bsky.feed.post',record})});uri=created.uri;
}
const rkey=uri.split('/').pop(),url='https://bsky.app/profile/morrowwishgames.bsky.social/post/'+rkey;
console.log('POSTED '+url);
for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,2000));try{const t=await req('https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread?'+new URLSearchParams({uri,depth:'0'}));const p=t.thread?.post?.record;if(p?.text===text&&p?.embed?.$type==='app.bsky.embed.images'&&p.facets?.some(f=>f.features.some(x=>x.$type==='app.bsky.richtext.facet#link'&&x.uri==='https://morrowwish.vercel.app/'))&&p.facets?.filter(f=>f.features.some(x=>x.$type==='app.bsky.richtext.facet#mention')).length===2){console.log('PUBLIC_VERIFIED '+url);process.exit(0);}}catch{}}
throw Error('Post created but public verification pending '+url);
