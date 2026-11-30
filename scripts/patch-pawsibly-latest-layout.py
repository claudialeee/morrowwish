from pathlib import Path
import zipfile,hashlib,json
out=Path('release-kit/pawsibly'); css=Path('scripts/pawsibly-portable-layout.css').read_bytes()
for z in sorted(out.glob('pawsibly-*.zip')):
    if 'itch-live-wrapper' in z.name:continue
    with zipfile.ZipFile(z) as f:data={i.filename:f.read(i) for i in f.infolist() if not i.is_dir()}
    assert 'portal-layout.css' in data
    data['portal-layout.css']=css
    with zipfile.ZipFile(z,'w',zipfile.ZIP_DEFLATED) as f:
        for n,v in sorted(data.items()):f.writestr(n,v)
    with zipfile.ZipFile(z) as f:assert f.testzip() is None and 'index.html' in f.namelist()
p=out/'build-manifest.json';m=json.loads(p.read_text())
m['packages']=[{'file':z.name,'bytes':z.stat().st_size,'sha256':hashlib.sha256(z.read_bytes()).hexdigest()} for z in sorted(out.glob('pawsibly-*.zip'))]
p.write_text(json.dumps(m,indent=2)+'\n')
