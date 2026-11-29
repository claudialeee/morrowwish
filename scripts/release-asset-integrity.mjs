// Cloudflare Pages Web Analytics inserts a single documented beacon into HTML.
// Compare actual bytes everywhere else: do not strip arbitrary scripts, markup,
// whitespace, or metadata. A stale build must still fail.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

const beacon=/<!-- Cloudflare Pages Analytics --><script defer src='https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js' data-cf-beacon='\{"token":\s*"[0-9a-f]{32}"\}'><\/script><!-- Cloudflare Pages Analytics -->/g;

export function equalPublishedAsset(expected,actual,rel){
 if(expected.equals(actual))return true;
 if(!/\.html$/i.test(rel))return false;
 const html=actual.toString('utf8');
 if(!Buffer.from(html,'utf8').equals(actual))return false;
 const matches=[...html.matchAll(beacon)];
 if(matches.length!==1)return false;
 const {0:insert,index}=matches[0];
 const after=index+insert.length;
 if(!/^<\/body\s*>/i.test(html.slice(after)))return false;
 // A byte-for-byte match after removing exactly one known edge insertion.
 return expected.equals(Buffer.from(html.slice(0,index)+html.slice(after),'utf8'));
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [expected,actual,rel=expected]=process.argv.slice(2);
 if(!expected||!actual)throw Error('Usage: release-asset-integrity.mjs EXPECTED ACTUAL [RELATIVE_PATH]');
 process.exitCode=equalPublishedAsset(fs.readFileSync(expected),fs.readFileSync(actual),rel)?0:1;
}
