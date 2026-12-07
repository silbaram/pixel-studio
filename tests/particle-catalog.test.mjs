import test from 'node:test';
import assert from 'node:assert/strict';
import {particleCatalog,particleHarvestReport,createParticleLabDocument,createParticleLabEmitter,createParticleLabProject,serializeParticleLabDocument,parseParticleLabDocument} from '../src/effects/particle-lab.js';
import {renderProject} from '../src/core/runtime.js';
import {particleKinds,particleSourceCategories,particleCatalogAudit,queryParticleCatalog,groupEquivalentParticles,particleEffectiveSignature} from '../studio/particles/particles-catalog.js';

test('catalog audit distinguishes shared shapes from duplicate configurations', () => {
  const a = particleCatalogAudit;
  assert.equal(a.totalPresets,369);
  assert.equal(a.uniqueIds,369);
  assert.equal(a.materialPresets,15);
  assert.equal(a.sourcePresets,354);
  assert.equal(particleKinds.length,15);
  assert.equal(particleSourceCategories.length,16);
  assert.equal(a.distinctStoredConfigurations,369);
  assert.equal(a.distinctEffectiveConfigurations,369);
  assert.deepEqual(a.exactDuplicateGroups,[]);
  assert.deepEqual(a.equivalenceGroups,[]);
  assert.equal(particleHarvestReport.distinctSourceConfigurations,354);
  assert.deepEqual(particleHarvestReport.equivalenceGroups,[]);
  assert.equal(a.kindCounts.spark,65);
  assert.equal(a.categoryCounts.explosions,46);
});

test('kind, source category, origin and multilingual search intersect independently', () => {
  assert.deepEqual(queryParticleCatalog(),particleCatalog);
  assert.equal(queryParticleCatalog({origin:'material'}).length,15);
  assert.equal(queryParticleCatalog({origin:'source-preset'}).length,354);
  const sparks = queryParticleCatalog({kind:'spark',category:'explosions'});
  assert.ok(sparks.length>1);
  assert.ok(sparks.every(p=>p.kind==='spark' && p.category==='explosions'));
  assert.deepEqual(queryParticleCatalog({search:' 폭발  SPARK '}),sparks);
  assert.ok(queryParticleCatalog({search:'눈송이'}).every(p=>p.kind==='flake'));
  assert.ok(queryParticleCatalog({search:'눈송이'}).length>0);
  assert.ok(queryParticleCatalog({search:'src/fx/explosions/small-explosion.js'}).length>0);
  assert.deepEqual(queryParticleCatalog({kind:'spark',origin:'material'}).map(p=>p.id),['native-spark']);
  assert.deepEqual(queryParticleCatalog({category:'materials',origin:'source-preset'}),[]);
  assert.deepEqual(queryParticleCatalog({search:'no-such-particle'}),[]);
});

test('equivalence preserves every member and provenance; never groups by kind alone', () => {
  const a = structuredClone(particleCatalog[0]), b = structuredClone(a);
  b.id='another-spark';b.category='explosions';b.origin.path='other-source.js';
  b.defaults = Object.fromEntries(Object.entries(b.defaults).reverse());
  b.defaults.duration=2; // Burst duration is not consumed by the renderer.
  const groups=groupEquivalentParticles([a,b]);
  assert.equal(groups.length,1);
  assert.deepEqual(groups[0].memberIds,[a.id,b.id]);
  assert.deepEqual(groups[0].categories,['materials','explosions']);
  assert.strictEqual(groups[0].members[1],b);
  assert.equal(b.origin.path,'other-source.js');
  b.defaults.speed+=1;
  assert.equal(groupEquivalentParticles([a,b]).length,2);
});

test('equivalence respects color, ramp, halo and stream inputs', () => {
  const clone=kind=>structuredClone(particleCatalog.find(p=>p.id==='native-'+kind));
  const differs=(a,b)=>assert.notEqual(particleEffectiveSignature(a),particleEffectiveSignature(b));
  const a=clone('spark'),b=structuredClone(a);b.defaults.color='#123456';differs(a,b);
  b.defaults.color=a.defaults.color;b.origin.sparks=['#ffffff','#ffffff','#ffffff'];differs(a,b);
  const c=clone('dust'),d=structuredClone(c);c.defaults.colorMode=d.defaults.colorMode='native';d.defaults.color='#123456';differs(c,d);
  const e=clone('smoke'),f=structuredClone(e);e.defaults.colorMode=f.defaults.colorMode='native';f.origin.palette=['#123456'];differs(e,f);
  e.defaults.glow=f.defaults.glow=0;assert.equal(particleEffectiveSignature(e),particleEffectiveSignature(f));
  const g=clone('chunk'),h=structuredClone(g);h.origin.ramp=['#000000','#ffffff'];differs(g,h);
  const i=clone('spark'),j=structuredClone(i);i.defaults.mode=j.defaults.mode='stream';j.defaults.duration=2;differs(i,j);
});

test('all original IDs and saved documents survive filtering and auditing', () => {
  const before=JSON.stringify(particleCatalog);
  for(const preset of particleCatalog){
    const doc=createParticleLabDocument();doc.emitters=[createParticleLabEmitter(preset.id)];
    assert.deepEqual(parseParticleLabDocument(serializeParticleLabDocument(doc)),doc);
    assert.strictEqual(queryParticleCatalog({search:preset.id}).find(p=>p.id===preset.id),preset);
  }
  assert.equal(JSON.stringify(particleCatalog),before);
});

test('shared category and shape do not imply the same defaults or rendered pixels', () => {
  const [a,b]=queryParticleCatalog({kind:'spark',category:'explosions'});
  assert.notDeepEqual(a.defaults,b.defaults);
  const draw=preset=>{const d=createParticleLabDocument();d.emitters=[createParticleLabEmitter(preset.id)];return renderProject(createParticleLabProject(d),.2).rgba;};
  assert.notDeepEqual(draw(a),draw(b));
});
