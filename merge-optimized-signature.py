from pathlib import Path
import json,shutil
p=Path('latest-signature')
# Preserve the prior naturally earned save and evidence; do not overwrite its provenance.
old=p/'portrait'/'attained-save.json'
if old.exists():
    shutil.copy2(old,p/'natural-ssr-previous-earned-save.json')
a=json.loads(Path('optimized-signature-duo/report.json').read_text())
b=json.loads(Path('optimized-signature-ssr/report.json').read_text())
assert a['pass'] and b['pass']
out={'sourceCommit':a['sourceCommit'],'viewportFix':a['viewportFix'],'method':a['method']+' '+b['method'],'captures':[],'pass':False}
for name in ('landscape','portrait'):
    d=next(x for x in a['captures'] if x['name']==name);s=next(x for x in b['captures'] if x['name']==name)
    assert d['complete'] and s['complete'] and d['duo']['uses']>=1 and s['ssr']['after']>s['ssr']['before']
    rec={**s,'duo':d['duo'],'complete':True,'controlledEncounter':True,'separateTakes':True}
    out['captures'].append(rec)
    target=p/name;target.mkdir(exist_ok=True)
    for mode,files in [('duo',['duo-real.png','duo-real.mp4']),('ssr',['ssr-discovery.png','ssr-combat.png','ssr-earned.png','ssr-combat.mp4','ssr-earned.mp4'])]:
        for f in files:shutil.copy2(Path('optimized-signature-'+mode)/name/f,target/f)
    (p/(name+'-report.json')).write_text(json.dumps(rec,indent=2)+'\n')
out['pass']=True;(p/'report.json').write_text(json.dumps(out,indent=2)+'\n')
