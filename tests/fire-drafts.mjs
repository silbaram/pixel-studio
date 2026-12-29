// The fire and the bolts of an effect have versions of its own beside those of its smoke, in the list of the
// confirmed ones and in that of the drafts. The tests of
// the smoke leave these out, and tests/fire-batch.test.mjs, fire-batch-2, fire-batch-3, jet-tip,
// bolt-batch-1, bolt-batch-1-lit, bolts-approved, charge-bolts, bolt-batch-2 and plasma-arcs look at them.
import {effects as first} from '../tools/fire-batch/drawings.js';
import {effects as second} from '../tools/fire-batch-2/drawings.js';
import {effects as third} from '../tools/fire-batch-3/drawings.js';
import {effects as jet} from '../tools/jet-tip/drawings.js';
import {effects as bolts} from '../tools/bolt-batch-1/drawings.js';
import {effects as lit} from '../tools/bolt-batch-1-lit/drawings.js';
import {effects as burst} from '../tools/charge-bolts/drawings.js';
import {effects as rest} from '../tools/bolt-batch-2/drawings.js';
import {effects as parted} from '../tools/plasma-arcs/drawings.js';

const fires=new Set([first,second,third,jet,bolts,lit,burst,rest,parted].flatMap(table=>Object.values(table)).filter(e=>!e.builtIn).flatMap(({edition,whole})=>[edition,...whole?.candidate?[whole.candidate]:[]]));
export const withoutFire=list=>list.filter(({id})=>!fires.has(id));
// The packaged texts that came with the second bundle of lightning, with one more drawing for its
// plasma, with the first bundle of ice, with the second drawings of two of it, with the second
// bundle of ice and with the first ones of water, of wind, of earth, of magic and of energy. What was written down
// before knows nothing of them. tests/bolt-batch-2.test.mjs,
// tests/plasma-arcs.test.mjs, tests/ice-batch-1.test.mjs, tests/ice-second.test.mjs,
// tests/ice-batch-2.test.mjs, tests/water-batch-1.test.mjs, tests/wind-batch-1.test.mjs,
// tests/earth-batch-1.test.mjs, tests/magic-batch-1.test.mjs and tests/energy-batch-1.test.mjs look at each.
export const waterTexts=['pixelfx-water-wave-crash hollow-wave','pixelfx-water-wave-crash torn-foam','pixelfx-water-wave-crash hollow-wave-torn-foam','pixelfx-water-geyser surging-column','pixelfx-water-splash necked-jet','pixelfx-water-water-jet frayed-stream'];
export const windTexts=['pixelfx-nature-tornado swept-skirt','pixelfx-nature-tornado coiled-cloud','pixelfx-nature-tornado swept-skirt-coiled-cloud','pixelfx-nature-leaf-storm floor-eddy','pixelfx-ice-blizzard-vortex long-gusts','pixelfx-ice-blizzard-vortex swept-mist-long-gusts'];
export const earthTexts=['pixelfx-impacts-ground-slam slam-stones','pixelfx-impacts-ground-slam slam-cracks','pixelfx-impacts-heavy-landing landing-cracks','pixelfx-explosions-dirt-explosion crumbling-clods','pixelfx-nature-earth-spike spike-rubble','pixelfx-nature-quake heaved-slabs'];
export const magicTexts=['pixelfx-arcane-spell-charge gathered-strands','pixelfx-arcane-orb orbit-trails','pixelfx-arcane-arcane-missiles pointed-bolt','pixelfx-arcane-mana-burst torn-pulse','pixelfx-arcane-magic-circle-cast floor-surge'];
export const energyTexts=['pixelfx-explosions-implosion folded-void','pixelfx-impacts-shield-block bent-shell','pixelfx-projectiles-energy-disc wound-disc','pixelfx-scifi-teleporter-pad risen-veil'];
// Five that were not confirmed were drawn a second time, and one more puts the two of the tornado
// together. tests/second-batch-1.test.mjs looks at them.
export const secondTexts=['pixelfx-nature-tornado swept-skirt-2','pixelfx-nature-tornado coiled-cloud-2','pixelfx-nature-tornado swept-skirt-2-coiled-cloud-2','pixelfx-explosions-dirt-explosion crumbling-clods-2','pixelfx-arcane-arcane-missiles pointed-bolt-2','pixelfx-arcane-magic-circle-cast floor-surge-2'];
// Eleven of these were approved together since, and none of the versions that put one beside another
// layer. tests/picks-approved.test.mjs holds them against the lists.
export const picks='torn-wake curled-chill foot-chill hollow-wave frayed-stream floor-eddy long-gusts slam-cracks landing-cracks orbit-trails bent-shell'.split(' ');
// Four more after them, one wherever it belongs and three for the complete effect alone. Of two of
// those the layer stays under review under the same name. tests/four-approved.test.mjs holds them.
export const four={'gathered-strands':true,'torn-pulse':'whole','risen-veil':'whole','hollow-wave-torn-foam':'whole'},alone=['torn-pulse','risen-veil'];
export const airTexts=['pixelfx-ice-ice-lance torn-wake','pixelfx-ice-ice-lance curled-chill','pixelfx-ice-ice-lance torn-wake-curled-chill','pixelfx-ice-ice-shatter slab-edges','pixelfx-ice-ice-shatter cube-chips-slab-edges'];
export const iceTexts=['pixelfx-ice-blizzard-vortex snow-clumps','pixelfx-ice-blizzard-vortex swept-mist','pixelfx-ice-ice-shatter cube-chips','pixelfx-ice-ice-spikes blade-splinters','pixelfx-ice-ice-spikes heaped-splinters','pixelfx-ice-icicle-fall icicle-stubs'];
// Complete redraws have their own registration test and no layer versions.
export const remakeTexts=['pixelfx-nature-tornado wind-and-stone','pixelfx-impacts-ground-slam golden-impact','pixelfx-arcane-magic-circle-cast runic-pillar','pixelfx-ice-icicle-fall faceted-fall','pixelfx-water-geyser mist-crown','pixelfx-shadow-dark-explosion curling-void','pixelfx-nature-healing-bloom petal-light','pixelfx-shadow-grasping-hands locking-grasp','pixelfx-nature-spore-burst luminous-spores','pixelfx-water-waterfall cascading-foam','pixelfx-lightning-storm-cloud forked-storm','pixelfx-portal spiral-gate','pixelfx-shadow-necro-skulls orbiting-skulls','pixelfx-nature-toxic-puddle bursting-oil','pixelfx-water-whirlpool inward-spiral','pixelfx-shadow-shadow-tendrils coiling-tendrils','pixelfx-holy-feather-burst drifting-feathers','pixelfx-shadow-eclipse pearl-corona','pixelfx-holy-resurrection rising-wings','pixelfx-arcane-star-fall trailing-stars','pixelfx-arcane-time-stop shattered-dial','pixelfx-water-fountain falling-beads','pixelfx-nature-vine-whip thorn-lash','pixelfx-shadow-black-hole bent-starlight','pixelfx-fire-spirit-flame flickering-soul','pixelfx-scifi-energy-core pulse-reactor','pixelfx-water-water-orb clear-current','pixelfx-nature-poison-cloud rolling-miasma','pixelfx-fire-brazier banked-coals','pixelfx-scifi-tractor-beam lifting-stones','pixelfx-nature-acid-splash etching-splash','pixelfx-lightning-plasma-ball branching-glass','pixelfx-arcane-rune-circle orbiting-runes','pixelfx-critters-jellyfish tidal-bell','pixelfx-spawn-egg-hatch cracking-shell','pixelfx-holy-holy-pillar converging-rays','pixelfx-water-splash ripple-crown','pixelfx-shadow-soul-drain crystal-drain','pixelfx-campfire warm-hearth','pixelfx-pickups-chest-open tumbling-treasure','pixelfx-critters-butterfly iridescent-wings','pixelfx-ice-ice-crystal refracted-ice','pixelfx-critters-slime springy-slime','pixelfx-ice-snowflake-burst drifting-crystals','pixelfx-shadow-void-orb inward-void','pixelfx-critters-fish-school silver-shoal','pixelfx-fire-torch pitch-flame','pixelfx-scifi-force-field resonant-dome','pixelfx-critters-frog leaping-catch','pixelfx-pickups-potion sloshing-elixir','pixelfx-explosions-implosion spiral-rebound','pixelfx-critters-bat moonlit-wings','pixelfx-critters-snake winding-scales','pixelfx-holy-heal-aoe sprouting-ring','pixelfx-critters-ghost rippling-sheet','pixelfx-shadow-curse fractured-skull','pixelfx-fire-candle wick-glow','pixelfx-critters-bird soaring-feathers','pixelfx-critters-eyeball watchful-iris','pixelfx-scifi-hologram scanning-prism','pixelfx-critters-wisp trailing-wisp','pixelfx-critters-flying-skull blazing-skull','pixelfx-shadow-hex-sigil shattering-sigil','pixelfx-pickups-crystal-shard amber-facets','pixelfx-pickups-xp-orb trailing-orb','pixelfx-scifi-laser-grid sweeping-lasers','pixelfx-spawn-coin-drop tumbling-coins','pixelfx-ui-coin-collect golden-tally','pixelfx-pickups-coin-spin gliding-reflection','pixelfx-pickups-gem-spin ruby-facets','pixelfx-pickups-key-glint silver-glint','pixelfx-pickups-loot-beam surging-beacon','pixelfx-pickups-heart-pickup pulsing-heart','pixelfx-pickups-power-star radiant-star','pixelfx-pickups-collect-burst twinkling-burst',
  'pixelfx-water-bubbles surfacing-bubbles',
  'pixelfx-water-drip crowned-drop',
  'pixelfx-water-rain-splash rain-crowns',
  'pixelfx-impacts-hit-spark splitting-sparks',
  'pixelfx-impacts-crit-hit cleaved-star',
  'pixelfx-impacts-parry rebounding-blades',
  'pixelfx-impacts-ricochet skimming-shot',
  'pixelfx-impacts-bullet-impact chipped-wall',
  'pixelfx-projectiles-arrow flexing-fletching',
  'pixelfx-projectiles-laser-bolt winding-bolt',
  'pixelfx-projectiles-bullet-tracer copper-tracer',
  'pixelfx-projectiles-plasma-shot arcing-plasma',
  'pixelfx-projectiles-magic-missile spiral-missile',
  'pixelfx-projectiles-rocket rolling-exhaust',
  'pixelfx-melee-sword-slash layered-crescent',
  'pixelfx-melee-double-slash crossed-cuts',
  'pixelfx-melee-spin-slash recoiling-arc',
  'pixelfx-melee-thrust piercing-rings',
  'pixelfx-melee-uppercut springing-star',
  'pixelfx-melee-claw-swipe cooling-claws',
  'pixelfx-melee-dagger-flurry violet-flurry',
  'pixelfx-melee-scythe-reap unraveling-scythe',
  'pixelfx-ui-damage-number bouncing-damage',
  'pixelfx-ui-crit-number stamped-crit',
  'pixelfx-ui-combo-counter timed-combo',
  'pixelfx-ui-achievement swinging-medal',
  'pixelfx-ui-countdown breaking-countdown',
  'pixelfx-ui-health-bar-hit amber-loss',
  'pixelfx-ui-heart-lost split-heart',
  'pixelfx-status-stunned dizzy-orbit',
  'pixelfx-impacts-blunt-hit rebounding-dust',
  'pixelfx-melee-whip-crack braided-whip',
  'pixelfx-ui-quest-complete stamped-ribbon',
  'pixelfx-ui-exclamation springing-mark',
  'pixelfx-status-confused orbiting-questions',
  'pixelfx-status-sleep breathing-letters',
  'pixelfx-holy-halo gilded-orbit',
  'pixelfx-holy-divine-shield gilded-sphere',
  'pixelfx-holy-sunburst radiant-spokes',
  'pixelfx-holy-blessing falling-gold',
  'pixelfx-holy-heal blooming-hearts',
  'pixelfx-ui-level-up golden-letters',
  'pixelfx-weather-falling-leaves gusting-leaves',
  'pixelfx-weather-fireflies meadow-lanterns',
  'pixelfx-weather-cherry-blossoms drifting-blossoms',
  'pixelfx-weather-rain rippling-rain',
  'pixelfx-weather-snow turning-flakes',
  'pixelfx-weather-blizzard driven-snow',
  'pixelfx-weather-clouds moonlit-clouds',
  'pixelfx-weather-fog rolling-fog',
  'pixelfx-weather-god-rays shifting-sunbeams',
  'pixelfx-weather-shooting-stars fragmenting-stars',
  'pixelfx-weather-storm return-stroke',
  'pixelfx-weather-aurora flowing-curtains',
  'pixelfx-status-haste streaming-afterimages',
  'pixelfx-status-slowed weighted-clock',
  'pixelfx-lightning-electrified grounded-arcs',
  'pixelfx-status-charmed double-beat',
  'pixelfx-status-rage seething-cracks',
  'pixelfx-status-cursed coalescing-skull',
  'pixelfx-status-burning flaring-embers',
  'pixelfx-status-poisoned clinging-venom',
  'pixelfx-status-bleeding pulsing-drops',
  'pixelfx-status-frozen branching-frost',
  'pixelfx-arcane-blink-in spiral-arrival',
  'pixelfx-arcane-blink-out shattering-departure',
  'pixelfx-spawn-respawn-beam restoring-beam',
  'pixelfx-spawn-disintegrate windborne-shards',
  'pixelfx-spawn-soul-rise rising-spirit',
  'pixelfx-scifi-scanner scanning-relief',
  'pixelfx-scifi-glitch torn-signal',
  'pixelfx-scifi-warp-out unspooling-body',
  'pixelfx-impacts-hit-flash spreading-shock',
  'pixelfx-explosions-cartoon-pow rubber-burst',
  'pixelfx-projectiles-muzzle-smg shoved-smoke',
  'pixelfx-projectiles-energy-disc hooked-saw',
  'pixelfx-arcane-arcane-beam twisted-beam',
  'pixelfx-arcane-arcane-missiles homing-darts',
  'pixelfx-shadow-life-steal returning-blood',
  'pixelfx-spawn-poof bitten-puff',
  'pixelfx-water-ripples second-ripple',
  'pixelfx-ui-confetti tumbling-paper',
  'pixelfx-transitions-burn-away running-embers',
  'pixelfx-transitions-iris leaved-iris',
  'pixelfx-transitions-star-iris whirling-star',
  'pixelfx-transitions-diamond-wipe locking-gems',
  'pixelfx-transitions-blinds swinging-slats',
  'pixelfx-transitions-glitch-wipe stalled-bands',
  'pixelfx-transitions-slash-wipe severed-dark',
  'pixelfx-transitions-shatter-wipe cracking-pane',
  'pixelfx-transitions-pixel-dissolve locking-pixels',
  'pixelfx-moves-dash-strike floor-line-dash',
  'pixelfx-moves-sword-combo three-weights',
  'pixelfx-moves-ground-pound lifted-floor',
  'pixelfx-moves-arrow-shot trembling-arrow',
  'pixelfx-moves-pistol-shots pierced-smoke',
  'pixelfx-moves-rocket-launcher sagging-rocket',
  'pixelfx-moves-earth-stomp rising-seam',
  'pixelfx-moves-fireball-throw splashing-fire',
  'pixelfx-moves-lightning-call answering-bolt',
  'pixelfx-moves-holy-smite falling-weight',
  'pixelfx-moves-meteor-call opened-rift',
  'pixelfx-impacts-impact-frame parting-strokes',
  'pixelfx-transitions-crt-off springing-tube',
  'pixelfx-moves-ice-lance-throw rooting-lance',
  'pixelfx-moves-meteor-call lone-meteor',
  'pixelfx-moves-ice-lance-throw faceted-lance',
  'pixelfx-moves-lightning-call relit-path',
  'pixelfx-moves-meteor-call driven-boulder',
  'pixelfx-moves-holy-smite bevelled-hammer',
  'pixelfx-moves-fireball-throw tempered-fire',
  'pixelfx-moves-dash-strike lagging-dust',
  'pixelfx-moves-arrow-shot bowed-arrow',
  'pixelfx-moves-pistol-shots heavier-third',
  'pixelfx-moves-sword-combo blazing-finish',
  'pixelfx-moves-ground-pound pressed-floor',
  'pixelfx-arcane-arcane-missiles splintering-darts',
  'pixelfx-moves-rocket-launcher piercing-blast'
];
// The redrawn basic materials go by one name, and four of them are effects as well: tests/basic-materials.test.mjs looks at those.
export const remakeIds=[...remakeTexts.map(row=>row.split(' ')[1]),'a-form'];
export const secondAndLaterTexts=[...secondTexts,...remakeTexts];
export const laterTexts=['pixelfx-plasma-explosion parted-plasma','pixelfx-plasma-explosion relit-plasma','pixelfx-scifi-emp-blast crawling-arcs','pixelfx-scifi-emp-blast crawling-arcs-dying-charge',...iceTexts,...airTexts,...waterTexts,...windTexts,...earthTexts,...magicTexts,...energyTexts,...secondAndLaterTexts];
