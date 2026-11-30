const did='did:plc:d55banmfpsnzmt35hqmmwha7',api='https://bsky.social/xrpc/',pub='https://public.api.bsky.app/xrpc/',rootUri='at://'+did+'/app.bsky.feed.post/3n3ihsf5z7w2w';
async function req(url,opts={}){const r=await fetch(url,{...opts,signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('HTTP '+r.status);return r.json();}
const root=await req(pub+'app.bsky.feed.getPostThread?'+new URLSearchParams({uri:rootUri,depth:'0'}));const post=root.thread?.post;if(post?.uri!==rootUri||post.author?.did!==did||post.record?.embed?.$type!=='app.bsky.embed.video')throw Error('Wrong original trailer');
const ref={uri:post.uri,cid:post.cid};
const session=await req(api+'com.atproto.server.createSession',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({identifier:'morrowwishgames.bsky.social',password:process.env.MORROW_BLUESKY_APP_PASSWORD})});if(session.did!==did)throw Error('Wrong account');
const auth={Authorization:'Bearer '+session.accessJwt};
const texts=["The full adventure is now available! 🐾\n\nExperience the complete story of Echoes of the Starbell, including the final chapter and ending — completely free!\n\nPlay now: https://morrowwish.vercel.app/#rpg","Echoes of the Starbell is now available as a full, free fantasy cat RPG! 🐾\n\nExplore a magical world, discover your past, and experience the complete story.\n\nNo downloads needed.\nPlay now: https://morrowwish.vercel.app/#rpg\n\n#CozyGames #IndieGame"];
const feed=await req(api+'com.atproto.repo.listRecords?'+new URLSearchParams({repo:did,collection:'app.bsky.feed.post',limit:'100'}));
for(let i=0;i<texts.length;i++){
 const text=texts[i];const existing=feed.records.find(x=>x.value.text===text&&(i===0?x.value.reply?.parent?.uri===rootUri:x.value.embed?.record?.uri===rootUri));
 const facets=[...text.matchAll(/https:\/\/[^\s]+|#[A-Za-z0-9]+/g)].map(m=>({index:{byteStart:Buffer.byteLength(text.slice(0,m.index)),byteEnd:Buffer.byteLength(text.slice(0,m.index+m[0].length))},features:[m[0].startsWith('https://')?{$type:'app.bsky.richtext.facet#link',uri:m[0]}:{$type:'app.bsky.richtext.facet#tag',tag:m[0].slice(1)}]}));
 if([...text].length>300||!facets.some(x=>x.features[0].uri==='https://morrowwish.vercel.app/#rpg'))throw Error('Caption validation');
 const record={$type:'app.bsky.feed.post',text,createdAt:new Date().toISOString(),langs:['en'],facets,...(i===0?{reply:{root:ref,parent:ref}}:{embed:{$type:'app.bsky.embed.record',record:ref}})};
 const uri=existing?.uri||(await req(api+'com.atproto.repo.createRecord',{method:'POST',headers:{...auth,'Content-Type':'application/json'},body:JSON.stringify({repo:did,collection:'app.bsky.feed.post',record})})).uri;
 const url='https://bsky.app/profile/morrowwishgames.bsky.social/post/'+uri.split('/').pop();
 console.log('POSTED '+(i===0?'REPLY ':'QUOTE ')+url);
 let verified=false;
 for(let j=0;j<8;j++){await new Promise(r=>setTimeout(r,1500));try{const result=await req(pub+'app.bsky.feed.getPostThread?'+new URLSearchParams({uri,depth:'0'}));const p=result.thread?.post?.record;if(p?.text===text&&(i===0?p.reply?.parent?.uri===rootUri:p.embed?.record?.uri===rootUri)&&p.facets?.some(f=>f.features.some(x=>x.uri==='https://morrowwish.vercel.app/#rpg'))){verified=true;break;}}catch{}}
 if(!verified)throw Error('Post created; public verification not confirmed '+url);console.log('PUBLIC_VERIFIED '+(i===0?'REPLY ':'QUOTE ')+url);
}
console.log('ORIGINAL_PRESERVED '+rootUri);
