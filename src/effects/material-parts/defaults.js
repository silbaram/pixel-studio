import {editionsFor} from './editions.js';
// Which drawing a newly added effect or material starts with. One rule for every place that adds
// one, previews it, draws its card or resets it, in this order:
//   1. the settled A drawing,
//   2. of several confirmed versions, the one recorded here as the representative,
//   3. the only confirmed version there is.
// Drafts under review are in no list this reads, and nothing is taken because it happens to stand
// last. A second version of an effect therefore needs a row here before it can be added, which
// tests/default-versions.test.mjs asks for.
//
// This is for new cues and layers only. A saved work without a version keeps the drawing it was
// saved with: see `setEdition` and `createGuidedCue`.
export const settledA=new Map([
  ['pixelfx-moves-arrow-shot','bowed-arrow'],
  ['pixelfx-moves-dash-strike','lagging-dust'],
  ['pixelfx-moves-fireball-throw','tempered-fire'],
  ['pixelfx-moves-ground-pound','pressed-floor'],
  ['pixelfx-moves-holy-smite','bevelled-hammer'],
  ['pixelfx-moves-ice-lance-throw','faceted-lance'],
  ['pixelfx-moves-lightning-call','relit-path'],
  ['pixelfx-moves-meteor-call','driven-boulder'],
  ['pixelfx-moves-pistol-shots','heavier-third'],
  ['pixelfx-moves-sword-combo','blazing-finish'],
  ['pixelfx-arcane-arcane-missiles','splintering-darts'],
  ['pixelfx-moves-rocket-launcher','piercing-blast']
]);
// Where the drawings of one effect can be used together, this is the one that has them all.
export const representatives=new Map([
  ['pixelfx-fire-fire-breath','forked-licking-breath-smoke'],
  ['pixelfx-fire-fire-tornado','whirling-fire-smoke'],
  ['pixelfx-fire-flame-pillar','slim-core-soot-dust-torn'],
  ['pixelfx-fire-flamethrower','varied-tongues-smoke'],
  ['pixelfx-fire-meteor','streaming-fire-smoke'],
  ['pixelfx-explosions-barrel-explosion','drum-fire-smoke'],
  ['pixelfx-explosions-dirt-explosion','rising-dirt-landing'],
  ['pixelfx-explosions-grenade','spitting-fire-smoke'],
  ['pixelfx-small-explosion','torn-fire-curling-4'],
  ['pixelfx-smoke-bomb','rolling-lumps-2'],
  ['pixelfx-water-wave-crash','hollow-wave-torn-foam'],
  ['pixelfx-ice-blizzard-vortex','long-gusts'],
  ['pixelfx-ice-frost-nova','narrow-glow-frost'],
  ['pixelfx-ice-ice-lance','torn-wake'],
  ['pixelfx-lightning-zap-hit','gripping-arc-lit-contact-wisp'],
  ['pixelfx-impacts-ground-slam','golden-impact'],
  ['pixelfx-impacts-heavy-landing','landing-cracks'],
  ['pixelfx-projectiles-homing-missile','flung-fire-trail'],
  ['pixelfx-nature-thorns','trail-dust-sunken'],
  // Of a material, the version its whole effect above is made with.
  ['fire/flame-pillar#sim-smoke','lifted-soot-dust'],
  ['explosions/small-explosion#sim-smoke','curling-smoke-4'],
  ['explosions/smoke-bomb#pixels','rolling-lumps-2'],
  ['explosions/smoke-bomb#sim-vapour','rolling-lumps-2']
]);
// A material on the stage of the editor has a second name, see `partEffectId` in stage.js.
const staged=new Map([...representatives].filter(([id])=>id.includes('#'))
  .map(([id,version])=>['extracted-'+id.split('/')[1].replace('#','-'),version]));
// Ten effects are only there as materials. All of one, in order and on their own clock, make the
// whole effect.
export const materialOnly=['explosions/big-explosion','explosions/firework-rocket','explosions/nuke',
  'ice/freeze','lightning/charge-up','lightning/thunderclap','scifi/warp-in','spawn/dissolve-burn',
  'spawn/shatter-death','status/petrified'];

// Takes the ID of a complete effect or of a material, either of its two. A material nobody has redrawn has no
// version and keeps the one drawing it has. The basic Studio materials, which have versions per
// shape, are left as they are.
export function defaultEdition(id){
  const named=settledA.get(id)??representatives.get(id)??staged.get(id);
  if(named)return named;
  const confirmed=editionsFor(id);
  if(confirmed.length>1)throw Error('대표 확정판을 정하지 않은 효과입니다: '+id);
  return confirmed[0]?.id;
}
