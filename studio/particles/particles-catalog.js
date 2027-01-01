import {aliases} from '../i18n/labels.js';
import {particleCatalog} from '../../src/effects/particle-lab.js';

// Browsing metadata only: never rewrite preset IDs or saved emitter documents.
export const particleKinds = [...new Set(particleCatalog.map(p => p.kind))];
export const particleSourceCategories = [...new Set(particleCatalog.map(p => p.category))].sort();
export const particleKindLabels = {spark:'스파크',mote:'광점',streak:'궤적',flake:'눈가루',vapour:'증기',dust:'먼지',star:'별빛',ember:'잔불',smoke:'연기',fire:'화염',brand:'타는 조각',grit:'모래',shard:'파편',chunk:'덩어리',drip:'물방울'};
export const particleKindSearchNames = {spark:'스파크 불꽃 불티',mote:'광점',streak:'궤적 선',flake:'눈가루 눈송이',vapour:'증기 안개 수증기 스팀 입김',dust:'먼지 흙먼지',star:'별 별빛',ember:'불티 잔불',smoke:'연기',fire:'불꽃 화염',brand:'타는 조각',grit:'모래',shard:'파편',chunk:'덩어리 돌',drip:'물방울'};
export const particleCategoryLabels = {materials:'기본 입자 15종',explosions:'폭발',ice:'얼음',lightning:'번개',melee:'근접 공격',impacts:'충격',arcane:'비전 마법',holy:'신성',shadow:'그림자',nature:'자연',scifi:'SF',fire:'불꽃',water:'물',projectiles:'투사체',spawn:'등장',ui:'UI'};
const defaultSparks = ['#fff3a6', '#ffe26b', '#ff8a2a', '#f2561d'];
const defaultRamp = ['#1c2030', '#3a4a66', '#6e86a8', '#a8c0dc', '#e8f2ff'];
const canonical = value => Array.isArray(value) ? value.map(canonical) : value && typeof value === 'object'
  ? Object.fromEntries(Object.keys(value).sort().map(key => [key, canonical(value[key])])) : value;
const signature = value => JSON.stringify(canonical(value));

// Conservative equality of default renderer inputs, not a similarity score.
// Keep palettes even in tint mode: the renderer preserves their brightness.
// Native SMOKE and CHUNK still use particle color in the optional common halo.
export function particleEffectiveSignature(preset) {
  const options = {...preset.defaults}, kind = preset.kind, origin = preset.origin ?? {};
  if (options.mode === 'burst') delete options.duration;
  if (options.colorMode === 'native') delete options.color;
  const usesColor = !['spark', 'ember', 'fire', 'brand'].includes(kind)
    && (!['smoke', 'chunk'].includes(kind) || (options.glow > 0 && options.colorMode === 'native'));
  const palette = usesColor ? (origin.palette?.length ? origin.palette : [preset.defaults.color]) : null;
  return signature({kind, options, palette,
    sparks: ['spark', 'ember'].includes(kind) ? (origin.sparks ?? defaultSparks) : null,
    ramp: kind === 'chunk' ? (origin.ramp ?? defaultRamp) : null});
}

export function queryParticleCatalog({kind = 'all', category = 'all', origin = 'all', search = ''} = {}, catalog = particleCatalog) {
  const terms = String(search).trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  return catalog.filter(p => (kind === 'all' || p.kind === kind)
    && (category === 'all' || p.category === category)
    && (origin === 'all' || p.origin?.type === origin)
    && terms.every(term => [aliases(p.label,particleKindLabels[p.kind]), p.id, p.label, p.kind, p.category, p.description, p.origin?.path,
      particleKindSearchNames[p.kind], particleCategoryLabels[p.category]].join(' ').toLocaleLowerCase().includes(term)));
}

// Kept separate from the browsing API: v0.11 has no equivalent groups to hide.
export function groupEquivalentParticles(catalog = particleCatalog) {
  const groups = new Map();
  for (const preset of catalog) {
    const key = particleEffectiveSignature(preset);
    if (!groups.has(key)) groups.set(key, {id: preset.id, preset, members: [], memberIds: [], categories: []});
    const group = groups.get(key);
    group.members.push(preset);
    group.memberIds.push(preset.id);
    if (!group.categories.includes(preset.category)) group.categories.push(preset.category);
  }
  return [...groups.values()];
}

export function auditParticleCatalog(catalog = particleCatalog) {
  const groups = groupEquivalentParticles(catalog);
  const exact = new Map();
  for (const preset of catalog) {
    // Metadata/provenance differ by definition; compare all stored render inputs.
    const key = signature({kind: preset.kind, defaults: preset.defaults,
      palette: preset.origin?.palette ?? null, sparks: preset.origin?.sparks ?? null, ramp: preset.origin?.ramp ?? null});
    if (!exact.has(key)) exact.set(key, []);
    exact.get(key).push(preset.id);
  }
  const counts = field => Object.fromEntries([...new Set(catalog.map(p => p[field]))].map(value => [value, catalog.filter(p => p[field] === value).length]));
  return {totalPresets: catalog.length, uniqueIds: new Set(catalog.map(p => p.id)).size,
    materialPresets: catalog.filter(p => p.origin?.type === 'material').length,
    sourcePresets: catalog.filter(p => p.origin?.type === 'source-preset').length,
    distinctStoredConfigurations: exact.size, distinctEffectiveConfigurations: groups.length,
    exactDuplicateGroups: [...exact.values()].filter(ids => ids.length > 1),
    equivalenceGroups: groups.filter(g => g.members.length > 1).map(g => g.memberIds),
    kindCounts: counts('kind'), categoryCounts: counts('category')};
}
export const particleCatalogAudit = auditParticleCatalog();
