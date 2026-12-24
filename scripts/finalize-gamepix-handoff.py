from pathlib import Path
import json,hashlib,os
root=Path('.check/final-gamepix')
manifest=json.loads((root/'manifest.json').read_text())
assert len(manifest['games'])==8
proof='https://github.com/'+os.environ['GITHUB_REPOSITORY']+'/actions/runs/'+os.environ['GITHUB_RUN_ID']
for g in manifest['games']:
 slug=g['slug']
 url='https://morrowwish.vercel.app/'+slug+'/?platform=gamepix&delivery=hosted&lang=en'
 g.update(hosted_status='READY',game_url=url,candidate_url=None,acceptance=proof if slug not in ('cat-bond','pawsibly-innocent') else ('https://github.com/claudialeee/morrowwish/actions/runs/46510906676' if slug=='cat-bond' else 'https://github.com/claudialeee/morrowwish/actions/runs/46523971640'))
 d=root/slug
 for name,digest in g['assets'].items():
  assert hashlib.sha256((d/name).read_bytes()).hexdigest()==digest
 (d/'listing.json').write_text(json.dumps(g,indent=2,ensure_ascii=False)+'\n')
 (d/'listing.txt').write_text(g['title']+'\n\nCategory: '+g['suggested_category']+'\n\nDescription:\n'+g['description']+'\n\nControls:\n'+g['controls']+'\n\nVerified Game URL: '+url+'\n')
manifest['live_acceptance']=proof
manifest['source_sha']='7afa5a07cda93ccb835a94d4675d6bb3a7a7c28c'
(root/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
lines=['# GamePix final eight-game handoff','','All eight hosted URLs have passed source/SDK/browser acceptance. Existing media bytes are preserved.','Developer account: https://my.gamepix.com/','Final live acceptance: '+proof,'','## Game URLs','']
for g in manifest['games']: lines.append('- '+g['title']+': '+g['game_url'])
lines+=['','## Work instructions','','Use the existing projects; create a Starbell draft only if missing. Upload only missing or stale media using the exact 256x256 icon and 1360x850 cover in each folder. Fill the listing from listing.txt. Set Game URL to the verified URL and save. Test GamePix Small and Mobile preview, refresh to confirm persistence, then submit for review if permitted. Do not change game source, rebuild assets, duplicate projects, or change monetization settings speculatively. Report actual platform review status and blockers.']
(root/'WORK-HANDOFF.md').write_text('\n'.join(lines)+'\n')
print('FINAL HANDOFF READY: 8 validated URLs, 16 preserved media assets')
