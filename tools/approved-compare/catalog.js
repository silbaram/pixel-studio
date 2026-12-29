import {approvedSeries} from '../../src/effects/material-parts/approved-series.js';
import { materialCatalog, categories } from '../../src/effects/material-parts/catalog.js';
import { editionsFor, setEdition } from '../../src/effects/material-parts/editions.js';
import { createBundlePlayer, newBundle } from '../../src/effects/material-parts/bundle.js';
import { catalog, createCatalogCueProject, createGuidedCue } from '../../src/core/guided-authoring.js';
import { compileProject, frameToRGBA, renderProject } from '../../src/core/runtime.js';

const families = {
  fire:'불', ice:'얼음·냉기', lightning:'번개', explosions:'폭발', water:'물',
  scifi:'과학·에너지', melee:'근접', impacts:'충격', projectiles:'투사체',
  critters:'생물', spawn:'등장', arcane:'마법', holy:'신성', shadow:'그림자', status:'상태', nature:'자연'
};
const sources = new Map();
for (const part of materialCatalog) {
  if (!sources.has(part.source)) sources.set(part.source, []);
  sources.get(part.source).push(part);
}

// One card per approved edition. A combined effect is never split into unapproved parts.
const byId = new Map();
function add(version, source) {
  const parts = sources.get(source);
  if (!parts) throw new Error('원천 재료를 찾을 수 없습니다. ' + source);
  const { title, category, frames } = parts[0];
  if (!byId.has(version.id)) byId.set(version.id, {
    ...version, title, source, frames, family:families[category] || categories[category] || category, parts:[], effect:null
  });
  const entry = byId.get(version.id);
  if (entry.source !== source) throw new Error('둘 이상의 원천에서 쓰는 버전입니다. ' + version.id);
  return entry;
}
for (const effect of catalog.effects) {
  // Only what has an original of the library. The basic materials are compared in tools/basic-materials.
  if (effect.id.startsWith('extracted-') || !effect.upstream) continue;
  for (const version of editionsFor(effect.id)) {
    const source = effect.upstream.path.replace(/^src\/fx\//, '').replace(/\.js$/, '');
    add(version, source).effect = effect.id;
  }
}
for (const part of materialCatalog) {
  for (const version of editionsFor(part.id)) add(version, part.source).parts.push(part);
}

// Poster choices only. They never change the effect or its clock.
const poses = {
  ...Object.fromEntries(approvedSeries.map(({id,seed,pose})=>[id,[seed,pose]])),
  'pulsing-heart':[4,2],
  'radiant-star':[9,12],
  'twinkling-burst':[3,5],
  'ruby-facets':[6,18],
  'silver-glint':[7,36],
  'surging-beacon':[4,21],
  'gliding-reflection':[3,9],
  'tumbling-coins':[23,32],
  'golden-tally':[4,27],
  'amber-facets':[8,38],
  'trailing-orb':[2,20],
  'sweeping-lasers':[31,36],
  'shattering-sigil':[7,79],
  'trailing-wisp':[1,14], 'blazing-skull':[1,65],
  'soaring-feathers':[1,22], 'watchful-iris':[1,38], 'scanning-prism':[21,15],
  'wick-glow':[2,50], 'rippling-sheet':[1,32], 'fractured-skull':[9,34],
  'moonlit-wings':[1,18], 'winding-scales':[1,12], 'sprouting-ring':[6,28],
  'leaping-catch':[1,42], 'sloshing-elixir':[5,22], 'spiral-rebound':[2,13],
  'silver-shoal':[1,128], 'pitch-flame':[4,52], 'resonant-dome':[5,18],
  'springy-slime':[1,35], 'drifting-crystals':[8,22], 'inward-void':[5,19],
  'tumbling-treasure':[3,38], 'iridescent-wings':[1,39], 'refracted-ice':[21,15],
  'warm-hearth':[3,44],
  'ripple-crown':[3,9], 'crystal-drain':[8,15],
  'tidal-bell':[1,25], 'cracking-shell':[31,64], 'converging-rays':[3,34],
  'etching-splash':[6,13], 'branching-glass':[6,28], 'orbiting-runes':[8,36],
  'rolling-miasma':[3,32], 'banked-coals':[8,24], 'lifting-stones':[9,24],
  'clear-current':[2,16],
  'flickering-soul':[7,8], 'pulse-reactor':[35,4],
  'falling-beads':[3,18], 'thorn-lash':[3,16], 'bent-starlight':[4,32],
  'rising-wings':[5,67], 'trailing-stars':[13,38], 'shattered-dial':[14,47],
  'coiling-tendrils':[3,21], 'drifting-feathers':[4,19], 'pearl-corona':[3,5],
  'orbiting-skulls':[6,36], 'bursting-oil':[2,42], 'inward-spiral':[5,71],
  'cascading-foam':[5,24], 'forked-storm':[8,52], 'spiral-gate':[4,39],
  'locking-grasp':[5,34], 'luminous-spores':[9,42], 'petal-light':[4,39], 'curling-void':[6,40], 'mist-crown':[4,52], 'faceted-fall':[4,33], 'wind-and-stone':[4,8], 'golden-impact':[5,6], 'runic-pillar':[6,59],
  'hollow-wave-torn-foam':[6,41], 'torn-pulse':[1,12], 'risen-veil':[26,8],
  'gathered-strands':[5,8], 'parted-plasma':[35,4], 'fading-sparks':[6,11],
  'clapped-bolts-lit':[6,9], 'cut-edges':[5,78], 'cube-chips':[6,23],
  'swept-mist':[17,24], 'heaped-splinters':[3,61], 'torn-wake':[13,6],
  'curled-chill':[13,12], 'foot-chill':[5,84], 'flung-bolts-lit':[4,52],
  'held-path':[5,63],
  'spitting-fire-smoke':[5,77], 'skirting-dust':[5,43]
};

export const entries = Array.from(byId.values());
for (const entry of entries) {
  const pose = poses[entry.id] || [5, entry.parts[0]?.poster ?? Math.floor(entry.frames * .36)];
  entry.seed = pose[0];
  entry.poster = Math.max(0, Math.min(entry.frames-1,pose[1]));
  entry.kind = !entry.effect ? '전체 층' : !entry.parts.length ? '완성 전용' : '완성 효과';
  entry.search = [entry.id,entry.label,entry.title,entry.family,entry.source,entry.effect,
    ...entry.parts.map(t=>t.label),entry.hint].join(' ').toLowerCase().replace(/\s/g,'');
}
const recent = [...approvedSeries.filter(r=>r.folder>=39).sort((a,b)=>b.folder-a.folder).map(r=>r.id),...approvedSeries.filter(r=>r.folder<39).map(r=>r.id),'pulsing-heart','radiant-star','twinkling-burst','ruby-facets','silver-glint','surging-beacon','gliding-reflection','tumbling-coins','golden-tally','amber-facets','trailing-orb','sweeping-lasers','shattering-sigil','trailing-wisp','blazing-skull','soaring-feathers','watchful-iris','scanning-prism','wick-glow','rippling-sheet','fractured-skull','moonlit-wings','winding-scales','sprouting-ring','leaping-catch','sloshing-elixir','spiral-rebound','silver-shoal','pitch-flame','resonant-dome','springy-slime','drifting-crystals','inward-void','tumbling-treasure','iridescent-wings','refracted-ice','warm-hearth','ripple-crown','crystal-drain','tidal-bell','cracking-shell','converging-rays','etching-splash','branching-glass','orbiting-runes','rolling-miasma','banked-coals','lifting-stones','clear-current','flickering-soul','pulse-reactor','falling-beads','thorn-lash','bent-starlight','rising-wings','trailing-stars','shattered-dial','coiling-tendrils','drifting-feathers','pearl-corona','orbiting-skulls','bursting-oil','inward-spiral','cascading-foam','forked-storm','spiral-gate','locking-grasp','luminous-spores','petal-light','curling-void','mist-crown','faceted-fall','wind-and-stone','golden-impact','runic-pillar','hollow-wave-torn-foam','gathered-strands','risen-veil','torn-pulse'];
function rank(entry) {
  const i = recent.indexOf(entry.id);
  return i < 0 ? recent.length : i;
}
entries.sort((a,b) => rank(a)-rank(b) || a.title.localeCompare(b.title,'ko'));

function nativePlayer(entry, seed, approved) {
  const cue = createGuidedCue(entry.effect);
  cue.duration = entry.frames/30;
  // A seed can belong to the drawing even if the original exposes no seed control.
  const editableSeed=Object.hasOwn(cue.options,'seed');
  if(editableSeed)cue.options.seed=seed;
  setEdition(cue.options, approved ? entry.id : undefined);
  const project = createCatalogCueProject(cue,1);
  if(!editableSeed&&Object.hasOwn(project.params.upstream,'seed')){
    project.seed=seed;
    project.params.upstream.seed=seed;
  }
  const compiled = compileProject(project);
  const shift = project.provenance?.renderOffset;
  return {
    x:project.width/2+(shift?.x || 0), y:project.height/2+(shift?.y || 0),
    read:n => renderProject(project,n/30,{ compiled, planesOnly:true }).frame
  };
}
function rawPlayer(entry, seed, solo, approved) {
  // Bare rows are intentional. The library layer constructor adds studio quality presets.
  const layers = (solo ? entry.parts : sources.get(entry.source)).map(part => {
    const layer = { id:part.id, hidden:false, delay:0 };
    if (approved && entry.parts.includes(part)) setEdition(layer,entry.id);
    return layer;
  });
  const player = createBundlePlayer({ ...newBundle(), timing:'original', options:{seed}, layers });
  if (player.frames !== entry.frames) throw new Error('원본 길이가 다릅니다.');
  return { x:-player.frame.ox, y:-player.frame.oy, read:player.render };
}
export function createPair(entry, seed=entry.seed, solo=false) {
  if (solo && !entry.parts.length) throw new Error('완성 효과에만 등록된 버전입니다.');
  const players = [false,true].map(approved => !solo && entry.effect ?
    nativePlayer(entry,seed,approved) : rawPlayer(entry,seed,solo,approved));
  return function draw(n, background='#101622', light=true) {
    const frames = players.map(p=>p.read(n));
    const x = Math.max(...players.map(p=>p.x)), y = Math.max(...players.map(p=>p.y));
    const w = Math.ceil(x + Math.max(...frames.map((f,i)=>f.w-players[i].x)));
    const h = Math.ceil(y + Math.max(...frames.map((f,i)=>f.h-players[i].y)));
    const sides = frames.map((f,i)=>({
      w:f.w,h:f.h,x:Math.round(x-players[i].x),y:Math.round(y-players[i].y),
      pixels:frameToRGBA(f,light?'composite':'color',background)
    }));
    return { w,h,sides };
  };
}
