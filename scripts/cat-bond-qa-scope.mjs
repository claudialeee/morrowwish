// One content-aware planner for PR and production QA. Modified modules add
// independent coverage; an unrelated edit never escalates known scopes to full.
const prefix='public/cat-bond/';
const raster=/\.(webp|png|jpe?g|avif|gif)$/i;
const visualCoverage={
    'ward-art.js':['ward-smoke','status-hitfeel-visual-smoke'],
    'ult-vfx.js':['ult-visual-smoke','status-hitfeel-visual-smoke'],
    'moon-fx.js':['ult-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke'],
    'magnetic-fx.js':['all-skills-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke'],
    'contact-fx.js':['all-skills-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke'],
    'skill-fx.js':['all-skills-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke','ult-visual-smoke'],
    'trait-fx.js':['all-skills-visual-smoke','status-hitfeel-visual-smoke','ult-visual-smoke'],
    'vfx.js':['all-skills-visual-smoke','combat-skills-visual-smoke','status-hitfeel-visual-smoke','ult-visual-smoke','duo-smoke'],
    'duo-artwork.js':['duo-smoke','single-painting-smoke','locked-duo-review','21x3-visual-qa','native-duo'],
    'duo-premium.js':['duo-smoke','single-painting-smoke','locked-duo-review','21x3-visual-qa','native-duo'],
    'duo-hero.js':['duo-smoke','single-painting-smoke','locked-duo-review','21x3-visual-qa','native-duo'],
    'duo-portraits.js':['duo-smoke','single-painting-smoke','locked-duo-review','21x3-visual-qa','native-duo']
  };
const mapChecks=['map-ui-smoke','panel-scroll-smoke','interaction-language-qa'];
const layoutChecks=['topbar-smoke','touch-smoke','panel-scroll-smoke','yard-placement-smoke','scale-smoke'];
const languageChecks=['language-audit','interaction-language-qa'];
const fullChecks=['topbar-smoke','touch-smoke','map-ui-smoke','panel-scroll-smoke','interaction-language-qa','autofight-smoke','adult-smoke','duo-smoke'];
const spriteChecks=['adult-smoke','scale-smoke'];
const file=(name)=>prefix+'js/'+name;
const sorted=xs=>[...new Set(xs)].sort();
const result=(scope,checks=[],media=false,core=false,visual=[])=>({scope,checks:sorted(checks),media,core,visual:sorted(visual)});
export function catBondQA(delta,read){
  if(!delta.length)return result('none');
  const full=()=>result('full',fullChecks,false,true);
  if(delta.length%2||delta.some((v,i)=>i%2===0&&v!=='M'))return full();
  const paths=delta.filter((_,i)=>i%2===1);
  const html=prefix+'index.html', css=prefix+'css/style.css', atlas=prefix+'assets/watercolor-cats-v2.webp';
  const hasMedia=paths.some(p=>raster.test(p));
  if(paths.every(p=>raster.test(p)))return paths.includes(atlas)?result('targeted',spriteChecks,true):result('media',[],true);
  if(paths.every(p=>p.endsWith('.css')))return result('layout',layoutChecks);
  // Only changed local asset URLs may have cache-query changes; do not
  // classify altered markup, script order or unmodified dependency bumps as UI.
  if(paths.includes(html)){
    const normalize=s=>s.replace(/((?:src|href)=["'](?:\.\/)?(?:js|css)\/[^?"']+)\?v=[^"']+(["'])/gi,(m,p,q)=>{
      const asset=prefix+p.replace(/^(?:src|href)=["'](?:\.\/)?/i,'');
      return paths.includes(asset)?p+'?v=SCOPE'+q:m;
    });
    if(normalize(read('before',html))!==normalize(read('after',html)))return full();
  }
  const dictionary=file('i18n.js');
  const literalDictionary=()=>{
    const start='  var DICT = {',end='\n  };';
    const split=s=>{const a=s.indexOf(start),b=s.indexOf(end,a+start.length);return a<0||b<0?null:{prefix:s.slice(0,a+start.length),suffix:s.slice(b),lines:s.slice(a+start.length,b).split('\n')};};
    const pair=/^\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*:\s*(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,\s*$/;
    const a=split(read('before',dictionary)),b=split(read('after',dictionary));
    return a&&b&&a.prefix===b.prefix&&a.suffix===b.suffix&&a.lines.filter(l=>!pair.test(l)).join('\n')===b.lines.filter(l=>!pair.test(l)).join('\n');
  };
  const ui=paths.includes(file('ui.js'))||paths.includes(file('worldmap.js'));
  const groups=new Set(),checks=[],visual=[];
  let core=false;
  if(ui){groups.add('map-ui');checks.push(...mapChecks);core=true;}
  for(const p of paths){
    if(p===html)continue;
    if(p===css||p.endsWith('.css')){if(!ui){groups.add('layout');checks.push(...layoutChecks);}else{checks.push('topbar-smoke','touch-smoke');}continue;}
    if(p===file('ui.js')||p===file('worldmap.js'))continue;
    if(p===dictionary){
      if(!literalDictionary())return full();
      if(!ui){groups.add('translation');checks.push(...languageChecks);}
      continue;
    }
    if(raster.test(p)){groups.add('media');if(p===atlas)checks.push(...spriteChecks);continue;}
    if(p===file('real-kittens.js')||p===file('adult-art.js')||p===file('running-cats.js')||p===file('catart.js')){
      groups.add('sprite');checks.push(...spriteChecks);core=true;continue;
    }
    const name=p.startsWith(prefix+'js/')?p.slice((prefix+'js/').length):'';
    if(Object.hasOwn(visualCoverage,name)){groups.add('visual');visual.push(...visualCoverage[name]);core=true;continue;}
    // Combat changes are covered by the deterministic combat/AI suite and
    // a real browser fight, rather than revalidating every portal and artwork.
    if(['battle.js','skills.js','battle-draw.js','traits.js'].includes(name)){
      groups.add('combat');checks.push('autofight-smoke','balance-smoke','squad-smoke','combat-skills-visual-smoke');core=true;continue;
    }
    if(['gold-coins.js'].includes(name)){groups.add('economy');checks.push('gold-smoke');core=true;continue;}
    if(['world.js','scenery.js','painted-regions.js'].includes(name)){groups.add('map-ui');checks.push('map-ui-smoke','scale-smoke','yard-placement-smoke');core=true;continue;}
    if(['game.js','state.js','data.js','growth.js','raising.js','cat-relationships.js','duo-bond.js','main.js'].includes(name))return full();
    return full();
  }
  if(!groups.size)return full();
  checks.push(...visual);
  const group=groups.size===1?[...groups][0]:'targeted';
  return result(['sprite','combat','economy'].includes(group)?'targeted':group,checks,hasMedia,core,visual);
}
