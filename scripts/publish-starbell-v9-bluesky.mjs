const base = 'https://morrowwish.vercel.app';
const api = 'https://bsky.social/xrpc/';
const handle = process.env.MORROW_BLUESKY_HANDLE || 'morrowwishgames.bsky.social';
const password = process.env.MORROW_BLUESKY_APP_PASSWORD;
const expectedDid = 'did:plc:d55banmfpsnzmt35hqmmwha7';
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
if (!handle || !password) throw Error('BLUESKY_CREDENTIALS_MISSING: configure GitHub Actions MORROW_BLUESKY_HANDLE and MORROW_BLUESKY_APP_PASSWORD; no posts sent');
if (!/^(?:@?morrowwishgames(?:\.bsky\.social)?)$/i.test(handle)) throw Error('Wrong Bluesky account; no posts sent');

const caption="You thought this was a new journey.\nBut your story began long before you woke up.\n\nEchoes of the Starbell — free demo!\nFeedback welcome!\n\nhttps://morrowwish.vercel.app/#rpg\n\n@indiedevbot.bsky.social @newindiedevbot.bsky.social\n\n#IndieDev #CozyGames\n\nMusic: Soar — Scott Buckley (CC BY 4.0, edited).";
const video='/promo/starbell/story-trailer-en-v9-46073562456.mp4';
const link=base+'/#rpg';
const credit='Music: “Soar” by Scott Buckley (edited). Licensed under CC BY 4.0.\nSource: https://www.scottbuckley.com.au/library/soar/\nLicense: https://creativecommons.org/licenses/by/4.0/';
if([...caption].length>300)throw Error('caption too long');
async function json(url, opts={}) {
  const res=await fetch(url,{signal:AbortSignal.timeout(45000),...opts});
  const body=await res.json().catch(()=>({}));
  if(!res.ok)throw Error('Bluesky '+res.status+': '+JSON.stringify(body).slice(0,900));
  return body;
}
function facets(text) {
  const spans = [];
  const re=/https:\/\/[^\s]+|@[A-Za-z0-9_.-]+|#[A-Za-z][A-Za-z0-9]*/g;
  for (const match of text.matchAll(re)) {
    const token=match[0], index=match.index;
    const byteStart=Buffer.byteLength(text.slice(0,index),'utf8');
    const byteEnd=byteStart+Buffer.byteLength(token,'utf8');
    const mentionDids={'@indiedevbot.bsky.social':'did:plc:mxpuaozhcvmu2fazmn2lyjnj','@newindiedevbot.bsky.social':'did:plc:nptvomhr2s2m7fduabripuyj'};
    const feature=token.startsWith('#')
      ? {$type:'app.bsky.richtext.facet#tag',tag:token.slice(1)}
      : token.startsWith('@')
        ? {$type:'app.bsky.richtext.facet#mention',did:mentionDids[token]}
        : {$type:'app.bsky.richtext.facet#link',uri:token};
    if(token.startsWith('@')&&!feature.did)throw Error('Unknown bot handle: '+token);
    spans.push({index:{byteStart,byteEnd},features:[feature]});
  }
        return spans;
}
const session=await json(api+'com.atproto.server.createSession',{
  method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({identifier:handle,password})
});
if(session.did!==expectedDid)throw Error('BLUESKY_DID_MISMATCH: refuse to post to unexpected account');
const auth={'Authorization':'Bearer '+session.accessJwt,'content-type':'application/json'};
const pdsEndpoint=session.didDoc?.service?.find(x=>x.id?.endsWith('#atproto_pds'))?.serviceEndpoint;
if(!pdsEndpoint)throw Error('Bluesky session didDoc missing atproto PDS endpoint');
const serviceAud='did:web:'+new URL(pdsEndpoint).host;
const existing=await json(api+'com.atproto.repo.listRecords?'+new URLSearchParams({repo:session.did,collection:'app.bsky.feed.post',limit:'100'}),{headers:{Authorization:auth.Authorization}});

const hasFacets=r=>r?.facets?.some(f=>f.features?.some(x=>x.$type==='app.bsky.richtext.facet#link'&&x.uri===link))&&r.facets.filter(f=>f.features?.some(x=>x.$type==='app.bsky.richtext.facet#mention')).length===2&&r.facets.filter(f=>f.features?.some(x=>x.$type==='app.bsky.richtext.facet#tag')).length===2;
let post=existing.records.find(r=>r.value?.text===caption&&r.value?.embed?.$type==='app.bsky.embed.video');
if(!post){
 if(existing.records.some(r=>r.value?.text?.includes('Echoes of the Starbell')&&r.value?.embed?.$type==='app.bsky.embed.video'))throw Error('Existing Starbell video detected; refuse duplicate');
 const res=await fetch(base+video,{signal:AbortSignal.timeout(120000)});if(!res.ok)throw Error('Video fetch failed '+res.status);
 const bytes=Buffer.from(await res.arrayBuffer());if(bytes.length!==18941301)throw Error('Unexpected V9 byte size: '+bytes.length);
 const svc=await json(api+'com.atproto.server.getServiceAuth?'+new URLSearchParams({aud:serviceAud,lxm:'com.atproto.repo.uploadBlob',exp:String(Math.floor(Date.now()/1000)+1800)}),{headers:{Authorization:auth.Authorization}});
 const upload=await json('https://video.bsky.app/xrpc/app.bsky.video.uploadVideo?'+new URLSearchParams({did:session.did,name:video.split('/').at(-1)}),{method:'POST',headers:{Authorization:'Bearer '+svc.token,'Content-Type':'video/mp4'},body:bytes,signal:AbortSignal.timeout(180000)});
 let blob=upload.blob||upload.jobStatus?.blob,jobId=upload.jobId||upload.jobStatus?.jobId;
 for(let i=0;!blob&&i<100;i++){await sleep(1500);const s=await json('https://video.bsky.app/xrpc/app.bsky.video.getJobStatus?'+new URLSearchParams({jobId}));const j=s.jobStatus||s;if(j.state==='JOB_STATE_FAILED')throw Error('Video processing failed');blob=j.blob;}
 if(!blob)throw Error('Video processing timed out');
 const record={$type:'app.bsky.feed.post',text:caption,createdAt:new Date().toISOString(),langs:['en'],facets:facets(caption),embed:{$type:'app.bsky.embed.video',video:blob,aspectRatio:{width:9,height:16},alt:'Echoes of the Starbell V9 official 29-second story trailer'}};
 if(!hasFacets(record))throw Error('Invalid native facets');
 post=await json(api+'com.atproto.repo.createRecord',{method:'POST',headers:auth,body:JSON.stringify({repo:session.did,collection:'app.bsky.feed.post',record})});
}
const url='https://bsky.app/profile/morrowwishgames.bsky.social/post/'+post.uri.split('/').at(-1);
console.log('POSTED '+url);
const parent={uri:post.uri,cid:post.cid};
let reply=existing.records.find(r=>r.value?.text===credit&&r.value?.reply?.parent?.uri===post.uri);
if(!reply){const record={$type:'app.bsky.feed.post',text:credit,createdAt:new Date().toISOString(),langs:['en'],facets:facets(credit),reply:{root:parent,parent}};reply=await json(api+'com.atproto.repo.createRecord',{method:'POST',headers:auth,body:JSON.stringify({repo:session.did,collection:'app.bsky.feed.post',record})});}
let verified=false;for(let i=0;i<12;i++){await sleep(2500);try{const t=await json('https://public.api.bsky.app/xrpc/app.bsky.feed.getPostThread?'+new URLSearchParams({uri:post.uri,depth:'1'}));const r=t.thread?.post?.record;const cr=t.thread?.replies?.find(x=>x.post?.uri===reply.uri)?.post?.record;if(r?.text===caption&&r.embed?.$type==='app.bsky.embed.video'&&hasFacets(r)&&cr?.text===credit&&cr.facets?.length===2){verified=true;break;}}catch{}}
if(!verified)throw Error('Posted, public verification pending '+url);
console.log('PUBLIC_VERIFIED '+url);
console.log('CREDIT_VERIFIED https://bsky.app/profile/morrowwishgames.bsky.social/post/'+reply.uri.split('/').at(-1));
