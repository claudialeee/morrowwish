#!/usr/bin/env bash
# One targeted validation of the new modes, not part of runtime release triggers.
set -euo pipefail
bash scripts/fetch-cat-music.sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory public >/tmp/mw-focused-qa.log 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for attempt in {1..20}; do curl -fsS http://127.0.0.1:8765/pawsibly-innocent/ >/dev/null && break; sleep 1; done
PAWSIBLY_QA_MODE=layout node scripts/browser-test-pawsibly.mjs
LANGUAGE_QA_SLUGS=flip-dash node scripts/language-browser-smoke.mjs
# Exercise the real raster validator on a local Git history: same ratio, bad
# ratio, corrupt bytes. No actual game changes or release side effects.
python3 - <<'PY'
import os, pathlib, subprocess, tempfile
from PIL import Image
checker = pathlib.Path('scripts/check-release-media.py').resolve()
with tempfile.TemporaryDirectory() as tmp:
    root = pathlib.Path(tmp)
    def git(*args):
        return subprocess.check_output(['git', *args],cwd=root,text=True).strip()
    git('init','-q','-b','main')
    git('config','user.name','CI fixture')
    git('config','user.email','fixture@example.invalid')
    files = []
    for game in ('cat-bond','pawsibly-innocent'):
        p=root/'public'/game/'art.webp'
        p.parent.mkdir(parents=True)
        Image.new('RGB',(16,8),'red').save(p)
        files.append((game,p))
    git('add','.')
    git('commit','-qm','baseline')
    base=git('rev-parse','HEAD')
    for _,p in files: Image.new('RGB',(32,16),'blue').save(p)
    git('add','.')
    git('commit','-qm','same aspect')
    head=git('rev-parse','HEAD')
    for game,p in files:
        subprocess.run(['python3',str(checker),base,head,game],cwd=root,check=True)
        Image.new('RGB',(32,18),'blue').save(p)
        result=subprocess.run(['python3',str(checker),base,head,game],cwd=root,capture_output=True)
        assert result.returncode != 0 and b'Aspect ratio changed' in result.stderr, result.stderr
        p.write_bytes(b'not a valid image')
        result=subprocess.run(['python3',str(checker),base,head,game],cwd=root,capture_output=True)
        assert result.returncode != 0, 'corrupt image accepted'
        git('restore',str(p.relative_to(root)))
    print('PASS: actual media validation accepts same ratio and rejects wrong ratio/corrupt bytes for both games.')
PY
echo 'PASS: focused browser modes and media checks; no deployment or campaign replay.'
