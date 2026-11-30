// Production-facing browser visual gate for every normal-skill identity.
// Uses the REAL battle canvas, original watercolor cats and the integrated
// CatBondSkillFX hooks. One cast+contact screenshot per skill and device.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {chromium} from 'playwright';

const origin=process.env.MOBILE_PLAYTEST_ORIGIN||'http://127.0.0.1:8765';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const spec of [
  {name:'phone',width:400,height:844,mobile:true},
  {name:'desktop',width:1180,height:760,mobile:false}
 ]){
  const page=await browser.newPage({viewport:{width:spec.width,height:spec.height},
    deviceScaleFactor:spec.mobile?2:1,isMobile:spec.mobile,hasTouch:spec.mobile});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(origin+'/cat-bond/?lang=zh',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.__game&&window.CatBondSkillFX?.ids?.length>=40
     &&window.CatBondArtworkStatus?.breedsLoaded,null,{timeout:45000});
   await page.locator('#intro-start').click();
   await page.locator('#panel.open .dex-cell').first().click();
   const ids=await page.evaluate(()=>Array.from(CatBondSkillFX.ids));
   const expected=await page.evaluate(()=>Skills.SKILLS.filter(sk=>!sk.ultCost&&!sk.isBasic).map(sk=>sk.id));
   assert.ok(ids.length>=40,'At least 40 hand-authored normal VFX must remain');
   assert.deepEqual(new Set(ids),new Set(expected),
     'Every real normal skill, including generated archetypes, must have an individual VFX ID');
   assert.ok(ids.includes('frostClaw'),
     'Approved Water Frost Claw must receive real per-skill battle VFX on both devices');
   const blueberry=await page.evaluate(()=>{
     const c=State.makeCat('lanbao',{affinity:95});
     c.level=18;c.skillAwakened=true;c.skillEdited=true;
     c.loadout=[null,'gen_elec_melee','boltArc','thunderYowl'];
     c.autoSkillLoadout=c.loadout.slice();c.learned=['mirrorWall'];
     Skills.ensureLoadout(c);
     return {primary:Skills.elementOf(c.species),secondary:Skills.secondaryOf(c.species),
       equipped:c.loadout.filter(Boolean).map(id=>Skills.skillById(id)?.element),
       native:Skills.learnableSkills(c).map(s=>s.element)};
   });
   assert.equal(blueberry.primary,'water');
   assert.equal(blueberry.secondary,null);
   assert.ok([...blueberry.equipped,...blueberry.native].every(el=>el==='water'),
     'Water/Ice Blueberry must NEVER equip old Electric saves or learn Electricity');
   const hashes=[];
   for(const id of ids){
    const record=await page.evaluate(id=>{
      const g=window.__game,sk=Skills.skillById(id);
      if(!sk||sk.ultCost)throw Error('No normal skill '+id);
      // Element-neutral utility skills (e.g. the reflect wall) match no element;
      // any painted cat can showcase them, so fall back to the roster's first.
      const native=GameData.SPECIES.find(sp=>Skills.elementOf(sp.id)===sk.element)
        ||(sk.element==='neutral'?GameData.SPECIES[0]:null);
      if(!native)throw Error('No cat for element '+sk.element);
      const cat=State.makeCat(native.id,{affinity:70});
      cat.level=15;State.S.cats=[cat];
      State.S.battlePrefs={...(State.S.battlePrefs||{}),
        manualTutorialSeen:true,tutorialSeen:true,autoBattle:false};
      g.startBattle([cat],GameData.speciesById('doudou'));
      const b=g.battle,f=b.me(),target=b.enemies[0];
      b.coach=null;b.autoMode=false;b.t=2.1;
      if(!target||!f)throw Error('No real combatants '+id);
      f.x=g.W*.32;f.y=g.H*.60;target.x=g.W*.64;target.y=g.H*.60;
      target.hp=target.maxhp=5000;target.speed=0;target.kbx=0;target.kby=0;
      target.inv=0;target.flash=0;
      b.skillStrokes=[];b.vfx.clear();
      const support=sk.kind==='heal'||sk.kind==='buff';
      const melee=sk.kind==='melee';
      const physicalBeam=['waterJet','shadowTendrils'].includes(id);
      const physicalMagnet=id==='magneticField',physicalLob=id==='arcanePulse';
      let field=null;
      const emitted=support?CatBondSkillFX.support(b,f,sk):
        CatBondSkillFX.cast(b,f,sk,0);
      if(!emitted)throw Error('Cast signature failed '+id);
      if(melee){
        // Drive ACTUAL close-range damage + physical brush VFX, rather than
        // faking a signatureCast circle at the caster and a separate magic hit.
        target.x=f.x+52;target.y=f.y;
        const before=target.hp;
        b.meleeStrike(f,0,sk,24,'#e6b7fa');
        const blades=b.vfx.fx.filter(effect=>effect.type==='slash');
        if(!(target.hp<before))throw Error('Real melee contact did not land '+id);
        const expectedRadius=64*(sk.heavy?1:.88),expectedLifetime=sk.heavy?.34:.26;
        if(blades.length!==1||Math.abs(blades[0].radius-expectedRadius)>.01||
          Math.abs(blades[0].max-expectedLifetime)>.001||blades[0].heavy!==!!sk.heavy)
          throw Error('Melee must use exactly one correct normal/heavy brush stroke '+id+': '+JSON.stringify(blades));
        if(b.skillStrokes.some(stroke=>stroke.kind==='clawSlash'||
          stroke.kind==='signatureCast'))throw Error('Duplicate melee cast layers '+id);
        if(!b.vfx.fx.some(effect=>effect.type==='contact'&&effect.skillId===id&&effect.life>0&&Math.hypot(effect.x-target.x,effect.y-target.y)<(target.r||18)+12))
          throw Error('Melee contact did not spawn its own skill accent '+id+': '+JSON.stringify({radius:target.r,contacts:b.vfx.fx.filter(v=>v.type==='contact'),renderer:!!window.CatBondContactFX}));
        // Sample mid-sweep; the first frame correctly contains no teleporting
        // fully painted slash, and the last frame is almost transparent.
        b.vfx.update(.055);
      }else if(physicalBeam){
        // Exercise the actual channel, damage ticks and contact, not a fake cast glyph.
        target.x=f.x+Math.min(150,sk.reach-30);target.y=f.y;
        b.aim=0;
        const before=target.hp;
        b.castBeam(f,0,sk,192,'#e6b7fa');
        for(let i=0;i<12;i++)b.tickBeams(1/60);
        if(!(target.hp<before)||!b.beams.some(v=>v.sk.id===id&&v.t>0)||!(f._beamRoot>0))
          throw Error('Real channel damage/root failed '+id);
        const contactKind=id==='waterJet'?'waterPierce':'shadowBindHit';
        if(!b.skillStrokes.some(v=>v.skillId===id&&v.kind===contactKind&&v.life>0))
          throw Error('Missing physical channel contact '+id);
      }else if(physicalMagnet){
        // The actual twin-pole field replaces the obsolete generic cast glyph.
        // Assert physical damage and the real non-transparent field draw.
        b.castMagneticField(f,0,sk,192,'#b5a6ff','me');
        field=b.fields.find(v=>v.kind==='magneticField'&&v.skill?.id===id);
        if(!field||Math.hypot(field.a.x-field.b.x,field.a.y-field.b.y)<24)
          throw Error('No physical magnetic field '+id);
        target.x=field.x;target.y=field.y;
        const before=target.hp;
        b.tickFields(.55);
        if(!(target.hp<before)||!(field.t>0&&field.t<field.max))
          throw Error('Magnetic field did not apply real tick damage '+id);
        if(b.skillStrokes.some(v=>v.skillId===id&&v.kind==='signatureCast'))
          throw Error('Duplicate generic magnetic cast glyph '+id);
      }else if(physicalLob){
        // Real three-shot barrage must show a ground impact AND a live
        // subsequent projectile, not a fabricated signatureCast/hit pair.
        target.x=f.x+Math.min(230,g.W*.32);target.y=f.y;
        const before=target.hp;
        b.castUmbralBarrage(f,0,sk,192,'#b89cff','me',target);
        if(b._umbralLobs.length!==(sk.lobCount||3))
          throw Error('Actual barrage did not queue all shots '+id);
        const flight=sk.lobFlight||.76;
        for(let i=0;i<Math.ceil((flight+.06)*60);i++)b.tickUmbralLobs(1/60);
        if(!(target.hp<before)||!b.skillStrokes.some(v=>v.skillId===id&&v.umbralGround&&v.life>0)||
          !b._umbralLobs.some(v=>v.launched&&v.age>0&&v.age<v.flight))
          throw Error('Barrage real damage/ground impact/flight missing '+id);
        if(b.skillStrokes.some(v=>v.skillId===id&&v.kind==='signatureCast'))
          throw Error('Duplicate generic barrage glyph '+id);
      }else if(!support&&!CatBondSkillFX.hit(b,target,sk,24,false)){
        throw Error('Contact art failed '+id);
      }
      b.skillStrokes.forEach(s=>s.life=s.max*.64);
      target.status={...(target.status||{}),burn:1.6,shock:1};
      // mirrorWall deliberately uses a physical, world-space reflect ward
      // instead of a fake circular cast burst. Verify the real shield pass
      // on the painted fighter, not a signatureCast that should not exist.
      const isMirror=id==='mirrorWall';
      if(isMirror)f.reflectT=3;
      const original=CatBondSkillFX.draw,originalWard=window.CatBondWardArt?.draw;
      let drawn=0,wardDrawn=0,meleeContactDrawn=0,beamDrawn=0,magnetDrawn=0,lobDrawn=0,groundDrawn=0;
      const originalBeam=CatBondSkillFX.drawCombatBeam,originalMagnet=window.CatBondMagneticFX?.draw,originalLob=CatBondSkillFX.drawUmbralLob;
      if(physicalMagnet){if(!originalMagnet)throw Error('Magnetic painter missing');CatBondMagneticFX.draw=function(ctx,a,b,t,alpha,...args){const ok=originalMagnet.call(this,ctx,a,b,t,alpha,...args);if(ok&&a===field.a&&b===field.b&&alpha>0)magnetDrawn++;return ok;};}
      if(physicalLob){if(!originalLob)throw Error('Barrage painter missing');CatBondSkillFX.drawUmbralLob=function(ctx,lob,...args){const ok=originalLob.call(this,ctx,lob,...args);if(ok&&lob.skill?.id===id)lobDrawn++;return ok;};}
      if(physicalBeam)CatBondSkillFX.drawCombatBeam=function(ctx,beam,...args){
        const result=originalBeam.call(this,ctx,beam,...args);
        if(beam.sk?.id===id&&result)beamDrawn++;
        return result;
      };
      CatBondSkillFX.draw=function(ctx,s,time){
        if(s?.skillId===id){drawn++;if(s.kind==='signatureHit')meleeContactDrawn++;if(s.umbralGround)groundDrawn++;}
        return original.apply(this,arguments);
      };
      if(isMirror&&originalWard)CatBondWardArt.draw=function(ctx,unit,...args){
        if(unit===f)wardDrawn++;
        return originalWard.call(this,ctx,unit,...args);
      };
      try{g.draw()}finally{
        CatBondSkillFX.draw=original;
        if(physicalBeam)CatBondSkillFX.drawCombatBeam=originalBeam;
        if(physicalMagnet)CatBondMagneticFX.draw=originalMagnet;
        if(physicalLob)CatBondSkillFX.drawUmbralLob=originalLob;
        if(isMirror&&originalWard)CatBondWardArt.draw=originalWard;
      }
      if(isMirror){
        if(wardDrawn<2||!f.reflectT)throw Error('Physical mirror wall not in real battle '+id+': '+wardDrawn);
      }else if(physicalBeam){
        if(beamDrawn<1||drawn<1)throw Error('Physical channel/contact not rendered '+id+': '+beamDrawn+'/'+drawn);
      }else if(physicalMagnet){
        if(magnetDrawn<1)throw Error('Actual magnetic field not painted '+id+': '+magnetDrawn);
      }else if(physicalLob){
        if(lobDrawn<1||groundDrawn<1)throw Error('Actual barrage flight/impact not painted '+id+': '+lobDrawn+'/'+groundDrawn);
      }else if(melee&&meleeContactDrawn!==1){
        throw Error('Expected exactly one authored melee contact draw '+id+': '+meleeContactDrawn);
      }else if(drawn<(support||melee?1:2)){
        throw Error('Signature not in actual battle '+id+': '+drawn);
      }
      if(window.CatBondUltHero||b.ultHero)throw Error('full-screen art during normal skill');
      return {id,skillName:sk.name,style:sk.kind,drawn,magnetDrawn,lobDrawn,groundDrawn,
        hasCast:b.skillStrokes.some(s=>s.kind==='signatureCast'),
        hasHit:b.skillStrokes.some(s=>s.kind==='signatureHit'),
        dimensions:[g.W,g.H]};
    },id);
    assert.ok(record.dimensions[0]>250&&record.dimensions[1]>250);
    const file='/tmp/cat-bond-all-skills-'+spec.name+'-'+id+'.png';
    await page.screenshot({path:file,animations:'disabled'});
    const bytes=fs.readFileSync(file);
    assert.ok(bytes.length>9000,'blank real-battle frame '+id);
    hashes.push(crypto.createHash('sha256').update(bytes).digest('hex'));
    console.log('SKILL-ID REAL BATTLE '+spec.name+' '+JSON.stringify(record));
   }
   assert.equal(new Set(hashes).size,ids.length,
     'All original and generated skill silhouettes must be distinct on '+spec.name);
   assert.deepEqual(errors,[],'unhandled game errors on '+spec.name);
   console.log('ALL NORMAL SKILLS PASS '+spec.name);
  }finally{await page.close();}
 }
 console.log('CAT BOND ALL SKILL-ID ARENA VISUAL QA PASS');
}finally{await browser.close();}
