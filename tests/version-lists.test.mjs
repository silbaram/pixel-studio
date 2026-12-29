// Which effect may be drawn in which version, written down by hand from the records in
// docs/design-system and held against the lists of the studio. The tests of the single
// bundles only ask whether their own versions are where they belong. They do not notice a
// version of one effect that is let into the list of another which has drafts too. So
// here every id there is stands against every version there is. Whoever adds a version
// has to add it here as well.
import test from 'node:test';
import assert from 'node:assert/strict';
import {catalog,createGuidedCue,validateGuidedDocument} from '../src/core/guided-authoring.js';
import {materials} from '../src/effects/material-options.js';
import {newBundle,newMaterialLayer,normalizeBundle} from '../src/effects/material-parts/bundle.js';
import {materialCatalog} from '../src/effects/material-parts/catalog.js';
import {draftsFor,editionSource,editionsFor,setEdition,validateEdition} from '../src/effects/material-parts/editions.js';
import {partEffectId} from '../src/effects/material-parts/stage.js';
import {upstreamBundles} from '../src/effects/upstream-bundles.js';
import {reviewDocument} from '../tools/review-file.js';

// A material or a complete effect, and its versions in the order of the list. A material
// has them under two ids: its own, and the one of the layer in the editor.
const table=text=>new Map(text.trim().split('\n').map(line=>line.trim().split(/\s+/)).map(([id,...versions])=>[id,versions]));
const confirmed=table(`
  fireball                               a-form
  flash                                  a-form
  embers                                 a-form
  smoke                                  a-form
  lightning/ball-lightning#stroke        held-path
  pixelfx-ball-lightning                 held-path
  ice/frost-nova#snowflake               narrow-glow
  pixelfx-ice-frost-nova                 narrow-glow creeping-frost narrow-glow-frost
  ice/frost-breath#pixels                clear-strands
  ice/frost-breath#glow                  clear-strands
  ice/frost-breath#rays                  clear-strands
  pixelfx-ice-frost-breath               clear-strands
  fire/flamethrower#flame-tongue         varied-tongues
  pixelfx-fire-flamethrower              varied-tongues curled-smoke varied-tongues-smoke
  explosions/smoke-bomb#sim-vapour       rolling-lumps rolling-lumps-2
  explosions/smoke-bomb#pixels           rolling-lumps rolling-lumps-2
  pixelfx-smoke-bomb                     rolling-lumps rolling-lumps-2
  explosions/small-explosion#sim-smoke   curling-smoke curling-smoke-4
  pixelfx-small-explosion                curling-smoke curling-smoke-4 torn-fire torn-fire-curling torn-fire-curling-4
  projectiles/cannonball#cloud           rolling-gunsmoke
  projectiles/cannonball#solid           rolling-gunsmoke
  pixelfx-projectiles-cannonball         rolling-gunsmoke
  explosions/dirt-explosion#sim-smoke    rising-dirt
  pixelfx-explosions-dirt-explosion      rising-dirt landing-dust rising-dirt-landing
  melee/hammer-smash#sim-smoke           slam-dust
  pixelfx-melee-hammer-smash             slam-dust
  nature/boulder#sim-smoke               carried-dust
  pixelfx-nature-boulder                 carried-dust
  holy/smite#sim-smoke                   struck-dust
  pixelfx-holy-smite                     struck-dust
  melee/heavy-cleave#sim-smoke           cleft-dust
  pixelfx-melee-heavy-cleave             cleft-dust
  fire/flame-pillar#column               slim-core
  fire/flame-pillar#sim-smoke            skirting-dust lifted-soot lifted-soot-dust
  pixelfx-fire-flame-pillar              slim-core skirting-dust slim-core-dust lifted-soot lifted-soot-dust slim-core-soot slim-core-soot-dust torn-column slim-core-torn skirting-dust-torn slim-core-dust-torn lifted-soot-torn lifted-soot-dust-torn slim-core-soot-torn slim-core-soot-dust-torn
  lightning/charge-up#sim-smoke          spent-haze
  lightning/zap-hit#sim-smoke            contact-wisp
  lightning/zap-hit#stroke               gripping-arc-lit
  pixelfx-lightning-zap-hit              contact-wisp gripping-arc-lit gripping-arc-lit-contact-wisp
  lightning/chain-lightning#sim-smoke    link-wisps
  pixelfx-lightning-chain-lightning      link-wisps
  nature/root-snare#sim-smoke            loosened-dust
  pixelfx-nature-root-snare              loosened-dust
  status/petrified#sim-smoke             settling-dust
  nature/quake#sim-smoke                 rift-dust
  pixelfx-nature-quake                   rift-dust
  nature/earth-spike#sim-smoke           breach-dust
  pixelfx-nature-earth-spike             breach-dust
  nature/thorns#sim-smoke                trail-dust
  pixelfx-nature-thorns                  trail-dust sunken-dust trail-dust-sunken
  melee/spear-sweep#sim-smoke            wake-dust
  pixelfx-melee-spear-sweep              wake-dust
  impacts/ground-slam#sim-smoke          rolling-front
  pixelfx-impacts-ground-slam            rolling-front slam-cracks golden-impact
  pixelfx-water-waterfall               cascading-foam
  pixelfx-lightning-storm-cloud         forked-storm
  pixelfx-portal                        spiral-gate
  pixelfx-shadow-necro-skulls            orbiting-skulls
  pixelfx-nature-toxic-puddle            bursting-oil
  pixelfx-water-whirlpool                inward-spiral
  pixelfx-shadow-shadow-tendrils         coiling-tendrils
  pixelfx-holy-feather-burst             drifting-feathers
  pixelfx-shadow-eclipse                 pearl-corona
  pixelfx-holy-resurrection              rising-wings
  pixelfx-arcane-star-fall               trailing-stars
  pixelfx-arcane-time-stop               shattered-dial
  pixelfx-water-fountain                 falling-beads
  pixelfx-nature-vine-whip               thorn-lash
  pixelfx-shadow-black-hole              bent-starlight
  pixelfx-fire-spirit-flame              flickering-soul
  pixelfx-scifi-energy-core              pulse-reactor
  pixelfx-water-water-orb                clear-current
  pixelfx-nature-poison-cloud            rolling-miasma
  pixelfx-fire-brazier                   banked-coals
  pixelfx-scifi-tractor-beam             lifting-stones
  pixelfx-nature-acid-splash             etching-splash
  pixelfx-lightning-plasma-ball          branching-glass
  pixelfx-arcane-rune-circle             orbiting-runes
  pixelfx-critters-jellyfish             tidal-bell
  pixelfx-spawn-egg-hatch                cracking-shell
  pixelfx-holy-holy-pillar               converging-rays
  pixelfx-water-splash                   ripple-crown
  pixelfx-shadow-soul-drain              crystal-drain
  pixelfx-campfire                       warm-hearth
  pixelfx-pickups-chest-open             tumbling-treasure
  pixelfx-critters-butterfly             iridescent-wings
  pixelfx-ice-ice-crystal                refracted-ice
  pixelfx-critters-slime                 springy-slime
  pixelfx-ice-snowflake-burst            drifting-crystals
  pixelfx-shadow-void-orb                inward-void
  pixelfx-critters-fish-school           silver-shoal
  pixelfx-fire-torch                     pitch-flame
  pixelfx-scifi-force-field              resonant-dome
  pixelfx-critters-frog                  leaping-catch
  pixelfx-pickups-potion                 sloshing-elixir
  pixelfx-explosions-implosion           spiral-rebound
  pixelfx-critters-bat                   moonlit-wings
  pixelfx-critters-snake                 winding-scales
  pixelfx-holy-heal-aoe                  sprouting-ring
  pixelfx-critters-ghost                 rippling-sheet
  pixelfx-shadow-curse                   fractured-skull
  pixelfx-fire-candle                    wick-glow
  pixelfx-critters-bird                   soaring-feathers
  pixelfx-critters-eyeball                watchful-iris
  pixelfx-scifi-hologram                  scanning-prism
  pixelfx-critters-wisp                   trailing-wisp
  pixelfx-critters-flying-skull           blazing-skull
  pixelfx-shadow-hex-sigil                shattering-sigil
  pixelfx-pickups-crystal-shard           amber-facets
  pixelfx-pickups-xp-orb                  trailing-orb
  pixelfx-scifi-laser-grid                sweeping-lasers
  pixelfx-spawn-coin-drop                 tumbling-coins
  pixelfx-ui-coin-collect                 golden-tally
  pixelfx-pickups-coin-spin               gliding-reflection
  pixelfx-pickups-gem-spin               ruby-facets
  pixelfx-pickups-key-glint              silver-glint
  pixelfx-pickups-loot-beam              surging-beacon
  pixelfx-pickups-heart-pickup           pulsing-heart
  pixelfx-pickups-power-star             radiant-star
  pixelfx-pickups-collect-burst          twinkling-burst
  pixelfx-water-bubbles                 surfacing-bubbles
  pixelfx-water-drip                    crowned-drop
  pixelfx-water-rain-splash             rain-crowns
  pixelfx-impacts-hit-spark             splitting-sparks
  pixelfx-impacts-crit-hit              cleaved-star
  pixelfx-impacts-parry                 rebounding-blades
  pixelfx-impacts-ricochet              skimming-shot
  pixelfx-impacts-bullet-impact         chipped-wall
  pixelfx-projectiles-arrow             flexing-fletching
  pixelfx-projectiles-laser-bolt        winding-bolt
  pixelfx-projectiles-bullet-tracer     copper-tracer
  pixelfx-projectiles-plasma-shot       arcing-plasma
  pixelfx-projectiles-magic-missile     spiral-missile
  pixelfx-projectiles-rocket            rolling-exhaust
  pixelfx-melee-sword-slash             layered-crescent
  pixelfx-melee-double-slash            crossed-cuts
  pixelfx-melee-spin-slash              recoiling-arc
  pixelfx-melee-thrust                  piercing-rings
  pixelfx-melee-uppercut                springing-star
  pixelfx-melee-claw-swipe              cooling-claws
  pixelfx-melee-dagger-flurry           violet-flurry
  pixelfx-melee-scythe-reap             unraveling-scythe
  pixelfx-ui-damage-number              bouncing-damage
  pixelfx-ui-crit-number                stamped-crit
  pixelfx-ui-combo-counter              timed-combo
  pixelfx-ui-achievement                swinging-medal
  pixelfx-ui-countdown                  breaking-countdown
  pixelfx-ui-health-bar-hit             amber-loss
  pixelfx-ui-heart-lost                 split-heart
  pixelfx-status-stunned                dizzy-orbit
  pixelfx-impacts-blunt-hit             rebounding-dust
  pixelfx-melee-whip-crack              braided-whip
  pixelfx-ui-quest-complete             stamped-ribbon
  pixelfx-ui-exclamation                springing-mark
  pixelfx-status-confused               orbiting-questions
  pixelfx-status-sleep                  breathing-letters
  pixelfx-holy-halo                     gilded-orbit
  pixelfx-holy-divine-shield            gilded-sphere
  pixelfx-holy-sunburst                 radiant-spokes
  pixelfx-holy-blessing                 falling-gold
  pixelfx-holy-heal                     blooming-hearts
  pixelfx-ui-level-up                   golden-letters
  pixelfx-weather-falling-leaves        gusting-leaves
  pixelfx-weather-fireflies             meadow-lanterns
  pixelfx-weather-cherry-blossoms      drifting-blossoms
  pixelfx-weather-rain                 rippling-rain
  pixelfx-weather-snow                 turning-flakes
  pixelfx-weather-blizzard             driven-snow
  pixelfx-weather-clouds               moonlit-clouds
  pixelfx-weather-fog                  rolling-fog
  pixelfx-weather-god-rays             shifting-sunbeams
  pixelfx-weather-shooting-stars       fragmenting-stars
  pixelfx-weather-storm                return-stroke
  pixelfx-weather-aurora               flowing-curtains
  pixelfx-status-haste                 streaming-afterimages
  pixelfx-status-slowed                weighted-clock
  pixelfx-lightning-electrified        grounded-arcs
  pixelfx-status-charmed               double-beat
  pixelfx-status-rage                  seething-cracks
  pixelfx-status-cursed                coalescing-skull
  pixelfx-status-burning               flaring-embers
  pixelfx-status-poisoned              clinging-venom
  pixelfx-status-bleeding              pulsing-drops
  pixelfx-status-frozen                branching-frost
  pixelfx-arcane-blink-in              spiral-arrival
  pixelfx-arcane-blink-out             shattering-departure
  pixelfx-spawn-respawn-beam           restoring-beam
  pixelfx-spawn-disintegrate           windborne-shards
  pixelfx-spawn-soul-rise              rising-spirit
  pixelfx-scifi-scanner                scanning-relief
  pixelfx-scifi-glitch                 torn-signal
  pixelfx-scifi-warp-out               unspooling-body
  pixelfx-impacts-hit-flash            spreading-shock
  pixelfx-explosions-cartoon-pow       rubber-burst
  pixelfx-projectiles-muzzle-smg       shoved-smoke
  pixelfx-projectiles-energy-disc      hooked-saw
  pixelfx-arcane-arcane-beam           twisted-beam
  pixelfx-arcane-arcane-missiles       homing-darts splintering-darts
  pixelfx-shadow-life-steal            returning-blood
  pixelfx-spawn-poof                   bitten-puff
  pixelfx-water-ripples                second-ripple
  pixelfx-ui-confetti                  tumbling-paper
  pixelfx-transitions-burn-away        running-embers
  pixelfx-transitions-iris             leaved-iris
  pixelfx-transitions-star-iris        whirling-star
  pixelfx-transitions-diamond-wipe     locking-gems
  pixelfx-transitions-blinds           swinging-slats
  pixelfx-transitions-glitch-wipe      stalled-bands
  pixelfx-transitions-slash-wipe       severed-dark
  pixelfx-transitions-shatter-wipe     cracking-pane
  pixelfx-transitions-pixel-dissolve   locking-pixels
  pixelfx-moves-dash-strike            floor-line-dash lagging-dust
  pixelfx-moves-sword-combo            three-weights blazing-finish
  pixelfx-moves-ground-pound           lifted-floor pressed-floor
  pixelfx-moves-arrow-shot             trembling-arrow bowed-arrow
  pixelfx-moves-pistol-shots           pierced-smoke heavier-third
  pixelfx-moves-rocket-launcher        sagging-rocket piercing-blast
  pixelfx-moves-earth-stomp            rising-seam
  pixelfx-moves-fireball-throw         splashing-fire tempered-fire
  pixelfx-moves-lightning-call         answering-bolt relit-path
  pixelfx-moves-holy-smite             falling-weight bevelled-hammer
  pixelfx-moves-meteor-call            opened-rift lone-meteor driven-boulder
  pixelfx-impacts-impact-frame         parting-strokes
  pixelfx-transitions-crt-off          springing-tube
  pixelfx-moves-ice-lance-throw        rooting-lance faceted-lance
  pixelfx-shadow-grasping-hands         locking-grasp
  pixelfx-nature-spore-burst             luminous-spores
  pixelfx-nature-healing-bloom           petal-light
  pixelfx-shadow-dark-explosion          curling-void
  pixelfx-water-geyser                   mist-crown
  pixelfx-ice-icicle-fall                faceted-fall
  pixelfx-nature-tornado                 wind-and-stone
  pixelfx-arcane-magic-circle-cast       runic-pillar
  lightning/lightning-strike#smoke       scorch-haze
  pixelfx-lightning-lightning-strike     scorch-haze
  impacts/heavy-landing#sim-dust         stamped-dust
  pixelfx-impacts-heavy-landing          stamped-dust landing-cracks
  explosions/small-explosion#sim-fire    torn-fire
  explosions/grenade#sim-smoke           burst-smoke
  explosions/grenade#solid               spitting-fire
  pixelfx-explosions-grenade             burst-smoke spitting-fire spitting-fire-smoke
  explosions/nuke#sim-smoke              base-surge
  explosions/big-explosion#smoke         stacked-smoke
  explosions/big-explosion#plume         rolling-fire
  explosions/big-explosion#fire          fanned-fire
  explosions/barrel-explosion#sim-smoke  oily-smoke
  explosions/barrel-explosion#solid      drum-fire
  pixelfx-explosions-barrel-explosion    oily-smoke drum-fire drum-fire-smoke
  fire/meteor#sim-smoke                  falling-smoke
  fire/meteor#pixels                     streaming-fire
  pixelfx-fire-meteor                    falling-smoke streaming-fire streaming-fire-smoke
  projectiles/muzzle-shotgun#cloud       rolling-blast
  pixelfx-projectiles-muzzle-shotgun     rolling-blast
  projectiles/muzzle-pistol#cloud        hooked-wisp
  pixelfx-projectiles-muzzle-pistol      hooked-wisp
  projectiles/flare#cloud                lit-plume
  pixelfx-projectiles-flare              lit-plume
  projectiles/homing-missile#cloud       hanging-trail
  projectiles/homing-missile#sim-fire    flung-fire
  pixelfx-projectiles-homing-missile     hanging-trail flung-fire flung-fire-trail
  fire/fire-breath#fire-puff             forked-breath
  fire/fire-breath#smoke-puff            trailing-smoke
  fire/fire-breath#flame-tongue          licking-breath
  pixelfx-fire-fire-breath               forked-breath trailing-smoke forked-breath-smoke licking-breath forked-licking-breath licking-breath-smoke forked-licking-breath-smoke
  fire/fire-tornado#pixels               whirling-fire
  fire/fire-tornado#smoke-puff           wound-smoke
  pixelfx-fire-fire-tornado              whirling-fire wound-smoke whirling-fire-smoke
  fire/flamethrower#smoke-puff           curled-smoke
  spawn/summon-rise#sim-smoke            ringed-smoke
  pixelfx-spawn-summon-rise              ringed-smoke
  spawn/spawn-portal#sim-smoke           portal-breath
  pixelfx-spawn-spawn-portal             portal-breath
  spawn/dissolve-burn#sim-smoke          ember-smoke
  scifi/emp-blast#sim-smoke              dying-charge
  pixelfx-scifi-emp-blast                dying-charge
  scifi/jetpack#solid                    driven-smoke
  pixelfx-scifi-jetpack                  driven-smoke
  shadow/shadow-flames#solid             violet-wisps
  pixelfx-shadow-shadow-flames           violet-wisps
  fire/flame-pillar#pixels               torn-column
  fire/fire-ring#flame-tongue            waving-ring
  pixelfx-fire-fire-ring                 waving-ring
  fire/fireball#tail                     streaming-tail
  pixelfx-fireball                       streaming-tail
  ice/frost-nova#sim-vapour              creeping-frost
  spawn/shatter-death#sim-vapour         broken-chill
  explosions/firework-burst#sim-vapour   petal-haze-2
  pixelfx-explosions-firework-burst      petal-haze-2
  explosions/firework-rocket#sim-vapour  hung-haze
  scifi/warp-in#sim-vapour               parted-mist
  explosions/dirt-explosion#sim-dust     landing-dust
  nature/thorns#sim-dust                 sunken-dust
  lightning/tesla-coil#stroke            rooted-bolt-lit
  pixelfx-lightning-tesla-coil           rooted-bolt-lit
  lightning/thunderclap#stroke           clapped-bolts-lit
  lightning/charge-up#stroke             flung-bolts-lit
  lightning/thunderclap#crackle          fading-sparks
  explosions/plasma-explosion#arc        parted-plasma
  pixelfx-plasma-explosion               parted-plasma
  lightning/spark-arc#stroke             climbing-arc-lit
  pixelfx-lightning-spark-arc            climbing-arc-lit
  ice/freeze#line                        cut-edges
  ice/ice-shatter#bits-draw              cube-chips
  pixelfx-ice-ice-shatter                cube-chips
  ice/ice-spikes#bits-draw               heaped-splinters
  pixelfx-ice-ice-spikes                 heaped-splinters
  ice/blizzard-vortex#solid              swept-mist
  pixelfx-ice-blizzard-vortex            swept-mist long-gusts
  ice/blizzard-vortex#streaks            long-gusts
  ice/ice-lance#wake                     torn-wake
  ice/ice-lance#mist                     curled-chill
  pixelfx-ice-ice-lance                  torn-wake curled-chill
  ice/freeze#sim-vapour                  foot-chill
  water/wave-crash#body                  hollow-wave
  pixelfx-water-wave-crash               hollow-wave hollow-wave-torn-foam
  water/water-jet#pixels                 frayed-stream
  pixelfx-water-water-jet                frayed-stream
  nature/leaf-storm#swirl                floor-eddy
  pixelfx-nature-leaf-storm              floor-eddy
  impacts/ground-slam#line               slam-cracks
  impacts/heavy-landing#line             landing-cracks
  arcane/arcane-orb#ring                 orbit-trails
  pixelfx-arcane-orb                     orbit-trails
  impacts/shield-block#dome              bent-shell
  pixelfx-impacts-shield-block           bent-shell
  arcane/spell-charge#ring-at            gathered-strands
  pixelfx-arcane-spell-charge            gathered-strands
  pixelfx-arcane-mana-burst              torn-pulse
  pixelfx-scifi-teleporter-pad           risen-veil
`);
const reviewed=table(`
  lightning/thunderclap#sim-smoke        winding-haze
  explosions/small-explosion#sim-smoke   curling-smoke-2 curling-smoke-3
  pixelfx-small-explosion                curling-smoke-2 curling-smoke-3
  projectiles/muzzle-smg#cloud           drifting-haze
  pixelfx-projectiles-muzzle-smg         drifting-haze
  fire/flamethrower#fire-puff            curling-tip
  pixelfx-fire-flamethrower              curling-tip varied-tongues-curling-tip curled-smoke-curling-tip varied-tongues-smoke-curling-tip
  spawn/summon-rise#sim-smoke            ringed-smoke-first
  pixelfx-spawn-summon-rise              ringed-smoke-first
  explosions/firework-burst#sim-vapour   petal-haze
  pixelfx-explosions-firework-burst      petal-haze
  lightning/zap-hit#stroke               gripping-arc
  pixelfx-lightning-zap-hit              gripping-arc gripping-arc-contact-wisp
  lightning/tesla-coil#stroke            rooted-bolt
  pixelfx-lightning-tesla-coil           rooted-bolt
  lightning/charge-up#stroke             flung-bolts flung-bolts-burst
  lightning/thunderclap#stroke           clapped-bolts
  lightning/spark-arc#stroke             climbing-arc
  pixelfx-lightning-spark-arc            climbing-arc
  lightning/charge-up#crackle            clinging-sparks
  scifi/emp-blast#stroke-arc             crawling-arcs
  pixelfx-scifi-emp-blast                crawling-arcs crawling-arcs-dying-charge
  explosions/plasma-explosion#arc        relit-plasma
  pixelfx-plasma-explosion               relit-plasma
  lightning/electrified#crackle          gripping-sparks
  ice/ice-spikes#bits-draw               blade-splinters
  pixelfx-ice-ice-spikes                 blade-splinters
  ice/blizzard-vortex#solid              snow-clumps
  pixelfx-ice-blizzard-vortex            snow-clumps swept-mist-long-gusts
  ice/icicle-fall#bits-draw              icicle-stubs
  pixelfx-ice-icicle-fall                icicle-stubs
  pixelfx-ice-ice-lance                  torn-wake-curled-chill
  ice/ice-shatter#line                   slab-edges
  pixelfx-ice-ice-shatter                slab-edges cube-chips-slab-edges
  water/wave-crash#billow                torn-foam
  pixelfx-water-wave-crash               torn-foam
  water/geyser#column                    surging-column
  pixelfx-water-geyser                   surging-column
  water/splash#jet                       necked-jet
  pixelfx-water-splash                   necked-jet
  nature/tornado#solid                   swept-skirt swept-skirt-2
  nature/tornado#crown                   coiled-cloud coiled-cloud-2
  pixelfx-nature-tornado                 swept-skirt coiled-cloud swept-skirt-coiled-cloud swept-skirt-2 coiled-cloud-2 swept-skirt-2-coiled-cloud-2
  impacts/ground-slam#rock               slam-stones
  pixelfx-impacts-ground-slam            slam-stones
  explosions/dirt-explosion#rock         crumbling-clods crumbling-clods-2
  pixelfx-explosions-dirt-explosion      crumbling-clods crumbling-clods-2
  nature/earth-spike#draw-rock           spike-rubble
  pixelfx-nature-earth-spike             spike-rubble
  nature/quake#draw-rock                 heaved-slabs
  pixelfx-nature-quake                   heaved-slabs
  arcane/arcane-missiles#head            pointed-bolt pointed-bolt-2
  pixelfx-arcane-arcane-missiles         pointed-bolt pointed-bolt-2
  arcane/mana-burst#ring                 torn-pulse
  arcane/magic-circle-cast#pixels        floor-surge floor-surge-2
  pixelfx-arcane-magic-circle-cast       floor-surge floor-surge-2
  explosions/implosion#solid             folded-void
  pixelfx-explosions-implosion           folded-void
  projectiles/energy-disc#paint          wound-disc
  pixelfx-projectiles-energy-disc        wound-disc
  scifi/teleporter-pad#pixels            risen-veil
`);
// Two are confirmed for their complete effect and under review as a layer, and carry one name in both.
const split={'torn-pulse':['pixelfx-arcane-mana-burst','arcane/mana-burst#ring'],'risen-veil':['pixelfx-scifi-teleporter-pad','scifi/teleporter-pad#pixels']};
// A complete effect holds one version, so two or three of its layers that each have one need
// another for all of them. What each is made of: the complete effect, and the version of each layer.
const combined={
  'slim-core-dust':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#column':'slim-core','fire/flame-pillar#sim-smoke':'skirting-dust'}],
  'slim-core-soot':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#column':'slim-core','fire/flame-pillar#sim-smoke':'lifted-soot'}],
  'slim-core-soot-dust':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#column':'slim-core','fire/flame-pillar#sim-smoke':'lifted-soot-dust'}],
  'torn-fire-curling':['pixelfx-small-explosion',{'explosions/small-explosion#sim-fire':'torn-fire','explosions/small-explosion#sim-smoke':'curling-smoke'}],
  'torn-fire-curling-4':['pixelfx-small-explosion',{'explosions/small-explosion#sim-fire':'torn-fire','explosions/small-explosion#sim-smoke':'curling-smoke-4'}],
  'spitting-fire-smoke':['pixelfx-explosions-grenade',{'explosions/grenade#solid':'spitting-fire','explosions/grenade#sim-smoke':'burst-smoke'}],
  'drum-fire-smoke':['pixelfx-explosions-barrel-explosion',{'explosions/barrel-explosion#solid':'drum-fire','explosions/barrel-explosion#sim-smoke':'oily-smoke'}],
  'flung-fire-trail':['pixelfx-projectiles-homing-missile',{'projectiles/homing-missile#sim-fire':'flung-fire','projectiles/homing-missile#cloud':'hanging-trail'}],
  'streaming-fire-smoke':['pixelfx-fire-meteor',{'fire/meteor#pixels':'streaming-fire','fire/meteor#sim-smoke':'falling-smoke'}],
  'forked-breath-smoke':['pixelfx-fire-fire-breath',{'fire/fire-breath#fire-puff':'forked-breath','fire/fire-breath#smoke-puff':'trailing-smoke'}],
  'whirling-fire-smoke':['pixelfx-fire-fire-tornado',{'fire/fire-tornado#pixels':'whirling-fire','fire/fire-tornado#smoke-puff':'wound-smoke'}],
  'varied-tongues-smoke':['pixelfx-fire-flamethrower',{'fire/flamethrower#flame-tongue':'varied-tongues','fire/flamethrower#smoke-puff':'curled-smoke'}],
  'varied-tongues-curling-tip':['pixelfx-fire-flamethrower',{'fire/flamethrower#flame-tongue':'varied-tongues','fire/flamethrower#fire-puff':'curling-tip'}],
  'curled-smoke-curling-tip':['pixelfx-fire-flamethrower',{'fire/flamethrower#smoke-puff':'curled-smoke','fire/flamethrower#fire-puff':'curling-tip'}],
  'varied-tongues-smoke-curling-tip':['pixelfx-fire-flamethrower',{'fire/flamethrower#flame-tongue':'varied-tongues','fire/flamethrower#smoke-puff':'curled-smoke','fire/flamethrower#fire-puff':'curling-tip'}],
  'gripping-arc-contact-wisp':['pixelfx-lightning-zap-hit',{'lightning/zap-hit#stroke':'gripping-arc','lightning/zap-hit#sim-smoke':'contact-wisp'}],
  'gripping-arc-lit-contact-wisp':['pixelfx-lightning-zap-hit',{'lightning/zap-hit#stroke':'gripping-arc-lit','lightning/zap-hit#sim-smoke':'contact-wisp'}],
  'crawling-arcs-dying-charge':['pixelfx-scifi-emp-blast',{'scifi/emp-blast#stroke-arc':'crawling-arcs','scifi/emp-blast#sim-smoke':'dying-charge'}],
  'narrow-glow-frost':['pixelfx-ice-frost-nova',{'ice/frost-nova#snowflake':'narrow-glow','ice/frost-nova#sim-vapour':'creeping-frost'}],
  'rising-dirt-landing':['pixelfx-explosions-dirt-explosion',{'explosions/dirt-explosion#sim-smoke':'rising-dirt','explosions/dirt-explosion#sim-dust':'landing-dust'}],
  'trail-dust-sunken':['pixelfx-nature-thorns',{'nature/thorns#sim-smoke':'trail-dust','nature/thorns#sim-dust':'sunken-dust'}],
  'slim-core-torn':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#column':'slim-core','fire/flame-pillar#pixels':'torn-column'}],
  'skirting-dust-torn':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#sim-smoke':'skirting-dust','fire/flame-pillar#pixels':'torn-column'}],
  'slim-core-dust-torn':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#column':'slim-core','fire/flame-pillar#sim-smoke':'skirting-dust','fire/flame-pillar#pixels':'torn-column'}],
  'lifted-soot-torn':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#sim-smoke':'lifted-soot','fire/flame-pillar#pixels':'torn-column'}],
  'lifted-soot-dust-torn':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#sim-smoke':'lifted-soot-dust','fire/flame-pillar#pixels':'torn-column'}],
  'slim-core-soot-torn':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#column':'slim-core','fire/flame-pillar#sim-smoke':'lifted-soot','fire/flame-pillar#pixels':'torn-column'}],
  'slim-core-soot-dust-torn':['pixelfx-fire-flame-pillar',{'fire/flame-pillar#column':'slim-core','fire/flame-pillar#sim-smoke':'lifted-soot-dust','fire/flame-pillar#pixels':'torn-column'}],
  'forked-licking-breath':['pixelfx-fire-fire-breath',{'fire/fire-breath#fire-puff':'forked-breath','fire/fire-breath#flame-tongue':'licking-breath'}],
  'licking-breath-smoke':['pixelfx-fire-fire-breath',{'fire/fire-breath#smoke-puff':'trailing-smoke','fire/fire-breath#flame-tongue':'licking-breath'}],
  'forked-licking-breath-smoke':['pixelfx-fire-fire-breath',{'fire/fire-breath#fire-puff':'forked-breath','fire/fire-breath#smoke-puff':'trailing-smoke','fire/fire-breath#flame-tongue':'licking-breath'}],
  'torn-wake-curled-chill':['pixelfx-ice-ice-lance',{'ice/ice-lance#wake':'torn-wake','ice/ice-lance#mist':'curled-chill'}],
  'cube-chips-slab-edges':['pixelfx-ice-ice-shatter',{'ice/ice-shatter#bits-draw':'cube-chips','ice/ice-shatter#line':'slab-edges'}],
  'hollow-wave-torn-foam':['pixelfx-water-wave-crash',{'water/wave-crash#body':'hollow-wave','water/wave-crash#billow':'torn-foam'}],
  'swept-skirt-coiled-cloud':['pixelfx-nature-tornado',{'nature/tornado#solid':'swept-skirt','nature/tornado#crown':'coiled-cloud'}],
  'swept-skirt-2-coiled-cloud-2':['pixelfx-nature-tornado',{'nature/tornado#solid':'swept-skirt-2','nature/tornado#crown':'coiled-cloud-2'}],
  'swept-mist-long-gusts':['pixelfx-ice-blizzard-vortex',{'ice/blizzard-vortex#solid':'swept-mist','ice/blizzard-vortex#streaks':'long-gusts'}]
};
// Those of three layers. All others are of two.
const ofThree=['slim-core-dust-torn','slim-core-soot-torn','slim-core-soot-dust-torn','forked-licking-breath-smoke','varied-tongues-smoke-curling-tip'];
// Every shape of the basic materials is redrawn. The basic smoke has more versions of one of its shapes.
const shapes={'part-smoke':{'뭉게연기':['mixed-sizes','mixed-sizes-2']}};

const own=new Map(materialCatalog.map(p=>[partEffectId(p),p.id])),materialId=id=>own.get(id)??id;
const ids=[...new Set([...catalog.effects.map(e=>e.id),...materialCatalog.map(p=>p.id),...own.keys()])];
const wanted=(id,list)=>list.get(materialId(id))??[],allowed=id=>[...wanted(id,confirmed),...wanted(id,reviewed)];
const every=[...new Set([...confirmed.values(),...reviewed.values(),...Object.values(shapes).flatMap(o=>Object.values(o))].flat())];
const listed={editions:id=>editionsFor(id).map(e=>e.id),drafts:id=>draftsFor(id).map(e=>e.id)};
// What is wrong with the lists of one id: the two as they are, and the two as they should be.
const wrong=(id,{editions,drafts})=>[[editions(id),wanted(id,confirmed)],[drafts(id),wanted(id,reviewed)]].flatMap(([is,should])=>
  is.join()===should.join()?[]:[id+': '+is.join()+' | '+should.join()]);

test('every effect and every material has its own versions in its lists and no other',()=>{
  assert.equal(ids.length,4018);
  // Nothing in the table is misspelt, and every version of it stands somewhere.
  for(const id of [...confirmed.keys(),...reviewed.keys()])assert.ok(ids.includes(id),id);
  assert.deepEqual(ids.flatMap(id=>wrong(id,listed)),[]);
  for(const spec of materials)assert.deepEqual(Object.fromEntries(Object.entries(spec.editions).map(([style,list])=>[style,list.map(e=>e.id)])),shapes[spec.id]??{},spec.id);
  // One is either confirmed or under review, and says so. Its name is the same everywhere, but for the
  // two that are both, which say of each place what it is there.
  const names=new Map();
  for(const id of ids)for(const [list,open] of [[editionsFor(id),false],[draftsFor(id),true]])for(const e of list){
    assert.equal(e.label.endsWith(' · 검토 중')||/^curling-smoke-[23]$/.test(e.id),open,id+' '+e.id);
    const all=names.get(e.id)??names.set(e.id,new Set()).get(e.id);
    all.add(Object.hasOwn(split,e.id)?e.label.replace(/ · 검토 중$/,''):e.label);
    assert.equal(all.size,1,e.id);
  }
  const of=list=>new Set([...list.values()].flat());
  assert.deepEqual([...of(confirmed)].filter(id=>of(reviewed).has(id)).sort(),Object.keys(split).sort());
  const where=(list,version)=>[...list].filter(([,versions])=>versions.includes(version)).map(([id])=>id);
  for(const [version,places] of Object.entries(split))assert.deepEqual([...where(confirmed,version),...where(reviewed,version)],places);
});

test('every pair of an effect and a version is let in or refused as the table says',()=>{
  let taken=0,refused=0;
  for(const id of ids){
    const mine=allowed(id);
    for(const edition of [...every,'no-such-version']){
      // The basic smoke is asked for one of its shapes below.
      let said=true;
      try{validateEdition(id,edition);}catch{said=false;}
      if(said!==mine.includes(edition))assert.fail(id+' '+edition+(said?' is let in':' is refused'));
      said?taken++:refused++;
    }
  }
  const pairs=[...confirmed,...reviewed].reduce((n,[id,list])=>n+list.length*(id.includes('#')?2:1),0);
  assert.deepEqual([taken,refused],[pairs,ids.length*(every.length+1)-pairs]);
  const smoke=materials.find(m=>m.id==='part-smoke');
  for(const style of smoke.options[0].values)for(const edition of every){
    const right=edition==='a-form'||(shapes['part-smoke'][style]?.includes(edition)??false);
    let said=true;
    try{validateEdition('part-smoke',edition,style);}catch{said=false;}
    assert.equal(said,right,style+' '+edition);
  }
});

test('a saved work, a bundle and a packaged text refuse the version of another effect',()=>{
  // A layer of the editor and a complete effect are what a work holds.
  const some=ids.filter(id=>!id.includes('#')&&allowed(id).length);
  assert.equal(some.length,new Set([...confirmed.keys(),...reviewed.keys()]).size);
  const refuses=(run,right,said)=>{
    let open=true;
    try{run();}catch(error){assert.match(error.message,/그림 버전|edition/,said);open=false;}
    assert.equal(open,right,said);
  };
  for(const id of some){
    const doc=reviewDocument(createGuidedCue(id),'판별'),[cue]=doc.cues,source=upstreamBundles.find(b=>b.id===id)?.source;
    validateGuidedDocument(doc);
    for(const edition of every){
      const right=allowed(id).includes(edition),said=id+' '+edition;
      setEdition(cue.options,edition);
      refuses(()=>validateGuidedDocument(doc),right,said);
      if(source)refuses(()=>editionSource(id,source,edition),right,said);
      if(!own.has(id))continue;
      const layer=newMaterialLayer(own.get(id));
      layer.edition=edition;
      refuses(()=>normalizeBundle({...newBundle(),layers:[layer]}),right,said);
    }
  }
});

test('a version for several layers belongs to one effect and is made of what those layers have',()=>{
  // The redrawn pieces of the first Studio are materials of their own, not effects.
  const whole=id=>!id.includes('#'),several=[...confirmed,...reviewed].filter(([id])=>whole(id)).flatMap(([id,list])=>list.filter(v=>v!=='a-form').map(v=>[id,v]));
  for(const [id,edition] of several){
    // Whole drawings have their own clock and no selectable parts.
    const redraw={
      'surfacing-bubbles':'pixelfx-water-bubbles',
      'crowned-drop':'pixelfx-water-drip',
      'rain-crowns':'pixelfx-water-rain-splash',
      'splitting-sparks':'pixelfx-impacts-hit-spark',
      'cleaved-star':'pixelfx-impacts-crit-hit',
      'rebounding-blades':'pixelfx-impacts-parry',
      'skimming-shot':'pixelfx-impacts-ricochet',
      'chipped-wall':'pixelfx-impacts-bullet-impact',
      'flexing-fletching':'pixelfx-projectiles-arrow',
      'winding-bolt':'pixelfx-projectiles-laser-bolt',
      'copper-tracer':'pixelfx-projectiles-bullet-tracer',
      'arcing-plasma':'pixelfx-projectiles-plasma-shot',
      'spiral-missile':'pixelfx-projectiles-magic-missile',
      'rolling-exhaust':'pixelfx-projectiles-rocket',
      'layered-crescent':'pixelfx-melee-sword-slash',
      'crossed-cuts':'pixelfx-melee-double-slash',
      'recoiling-arc':'pixelfx-melee-spin-slash',
      'piercing-rings':'pixelfx-melee-thrust',
      'springing-star':'pixelfx-melee-uppercut',
      'cooling-claws':'pixelfx-melee-claw-swipe',
      'violet-flurry':'pixelfx-melee-dagger-flurry',
      'unraveling-scythe':'pixelfx-melee-scythe-reap',
      'bouncing-damage':'pixelfx-ui-damage-number',
      'stamped-crit':'pixelfx-ui-crit-number',
      'timed-combo':'pixelfx-ui-combo-counter',
      'swinging-medal':'pixelfx-ui-achievement',
      'breaking-countdown':'pixelfx-ui-countdown',
      'amber-loss':'pixelfx-ui-health-bar-hit',
      'split-heart':'pixelfx-ui-heart-lost',
      'dizzy-orbit':'pixelfx-status-stunned',
      'rebounding-dust':'pixelfx-impacts-blunt-hit',
      'braided-whip':'pixelfx-melee-whip-crack',
      'stamped-ribbon':'pixelfx-ui-quest-complete',
      'springing-mark':'pixelfx-ui-exclamation',
      'orbiting-questions':'pixelfx-status-confused',
      'breathing-letters':'pixelfx-status-sleep',
      'gilded-orbit':'pixelfx-holy-halo',
      'gilded-sphere':'pixelfx-holy-divine-shield',
      'radiant-spokes':'pixelfx-holy-sunburst',
      'falling-gold':'pixelfx-holy-blessing',
      'blooming-hearts':'pixelfx-holy-heal',
      'golden-letters':'pixelfx-ui-level-up',
      'gusting-leaves':'pixelfx-weather-falling-leaves',
      'meadow-lanterns':'pixelfx-weather-fireflies',
      'drifting-blossoms':'pixelfx-weather-cherry-blossoms',
      'rippling-rain':'pixelfx-weather-rain',
      'turning-flakes':'pixelfx-weather-snow',
      'driven-snow':'pixelfx-weather-blizzard',
      'moonlit-clouds':'pixelfx-weather-clouds',
      'rolling-fog':'pixelfx-weather-fog',
      'shifting-sunbeams':'pixelfx-weather-god-rays',
      'fragmenting-stars':'pixelfx-weather-shooting-stars',
      'return-stroke':'pixelfx-weather-storm',
      'flowing-curtains':'pixelfx-weather-aurora',
      'streaming-afterimages':'pixelfx-status-haste',
      'weighted-clock':'pixelfx-status-slowed',
      'grounded-arcs':'pixelfx-lightning-electrified',
      'double-beat':'pixelfx-status-charmed',
      'seething-cracks':'pixelfx-status-rage',
      'coalescing-skull':'pixelfx-status-cursed',
      'flaring-embers':'pixelfx-status-burning',
      'clinging-venom':'pixelfx-status-poisoned',
      'pulsing-drops':'pixelfx-status-bleeding',
      'branching-frost':'pixelfx-status-frozen',
      'spiral-arrival':'pixelfx-arcane-blink-in',
      'shattering-departure':'pixelfx-arcane-blink-out',
      'restoring-beam':'pixelfx-spawn-respawn-beam',
      'windborne-shards':'pixelfx-spawn-disintegrate',
      'rising-spirit':'pixelfx-spawn-soul-rise',
      'scanning-relief':'pixelfx-scifi-scanner',
      'torn-signal':'pixelfx-scifi-glitch',
      'unspooling-body':'pixelfx-scifi-warp-out',
      'spreading-shock':'pixelfx-impacts-hit-flash',
      'rubber-burst':'pixelfx-explosions-cartoon-pow',
      'shoved-smoke':'pixelfx-projectiles-muzzle-smg',
      'hooked-saw':'pixelfx-projectiles-energy-disc',
      'twisted-beam':'pixelfx-arcane-arcane-beam',
      'homing-darts':'pixelfx-arcane-arcane-missiles',
      'returning-blood':'pixelfx-shadow-life-steal',
      'bitten-puff':'pixelfx-spawn-poof',
      'second-ripple':'pixelfx-water-ripples',
      'tumbling-paper':'pixelfx-ui-confetti',
      'running-embers':'pixelfx-transitions-burn-away',
      'leaved-iris':'pixelfx-transitions-iris',
      'whirling-star':'pixelfx-transitions-star-iris',
      'locking-gems':'pixelfx-transitions-diamond-wipe',
      'swinging-slats':'pixelfx-transitions-blinds',
      'stalled-bands':'pixelfx-transitions-glitch-wipe',
      'severed-dark':'pixelfx-transitions-slash-wipe',
      'cracking-pane':'pixelfx-transitions-shatter-wipe',
      'locking-pixels':'pixelfx-transitions-pixel-dissolve',
      'floor-line-dash':'pixelfx-moves-dash-strike',
      'three-weights':'pixelfx-moves-sword-combo',
      'lifted-floor':'pixelfx-moves-ground-pound',
      'trembling-arrow':'pixelfx-moves-arrow-shot',
      'pierced-smoke':'pixelfx-moves-pistol-shots',
      'sagging-rocket':'pixelfx-moves-rocket-launcher',
      'rising-seam':'pixelfx-moves-earth-stomp',
      'splashing-fire':'pixelfx-moves-fireball-throw',
      'answering-bolt':'pixelfx-moves-lightning-call',
      'falling-weight':'pixelfx-moves-holy-smite',
      'opened-rift':'pixelfx-moves-meteor-call',
      'parting-strokes':'pixelfx-impacts-impact-frame',
      'springing-tube':'pixelfx-transitions-crt-off',
      'rooting-lance':'pixelfx-moves-ice-lance-throw',
      'lone-meteor':'pixelfx-moves-meteor-call',
      'faceted-lance':'pixelfx-moves-ice-lance-throw',
      'relit-path':'pixelfx-moves-lightning-call',
      'driven-boulder':'pixelfx-moves-meteor-call',
      'bevelled-hammer':'pixelfx-moves-holy-smite',
      'tempered-fire':'pixelfx-moves-fireball-throw',
      'lagging-dust':'pixelfx-moves-dash-strike',
      'bowed-arrow':'pixelfx-moves-arrow-shot',
      'heavier-third':'pixelfx-moves-pistol-shots',
      'blazing-finish':'pixelfx-moves-sword-combo',
      'pressed-floor':'pixelfx-moves-ground-pound',
      'splintering-darts':'pixelfx-arcane-arcane-missiles',
      'piercing-blast':'pixelfx-moves-rocket-launcher',
      'pulsing-heart':'pixelfx-pickups-heart-pickup','radiant-star':'pixelfx-pickups-power-star','twinkling-burst':'pixelfx-pickups-collect-burst','ruby-facets':'pixelfx-pickups-gem-spin','silver-glint':'pixelfx-pickups-key-glint','surging-beacon':'pixelfx-pickups-loot-beam','gliding-reflection':'pixelfx-pickups-coin-spin','tumbling-coins':'pixelfx-spawn-coin-drop','golden-tally':'pixelfx-ui-coin-collect','amber-facets':'pixelfx-pickups-crystal-shard','trailing-orb':'pixelfx-pickups-xp-orb','sweeping-lasers':'pixelfx-scifi-laser-grid','shattering-sigil':'pixelfx-shadow-hex-sigil','trailing-wisp':'pixelfx-critters-wisp','blazing-skull':'pixelfx-critters-flying-skull','soaring-feathers':'pixelfx-critters-bird','watchful-iris':'pixelfx-critters-eyeball','scanning-prism':'pixelfx-scifi-hologram','wick-glow':'pixelfx-fire-candle','rippling-sheet':'pixelfx-critters-ghost','fractured-skull':'pixelfx-shadow-curse','moonlit-wings':'pixelfx-critters-bat','winding-scales':'pixelfx-critters-snake','sprouting-ring':'pixelfx-holy-heal-aoe','leaping-catch':'pixelfx-critters-frog','sloshing-elixir':'pixelfx-pickups-potion','spiral-rebound':'pixelfx-explosions-implosion','silver-shoal':'pixelfx-critters-fish-school','pitch-flame':'pixelfx-fire-torch','resonant-dome':'pixelfx-scifi-force-field','springy-slime':'pixelfx-critters-slime','drifting-crystals':'pixelfx-ice-snowflake-burst','inward-void':'pixelfx-shadow-void-orb','tumbling-treasure':'pixelfx-pickups-chest-open','iridescent-wings':'pixelfx-critters-butterfly','refracted-ice':'pixelfx-ice-ice-crystal','warm-hearth':'pixelfx-campfire','ripple-crown':'pixelfx-water-splash','crystal-drain':'pixelfx-shadow-soul-drain','tidal-bell':'pixelfx-critters-jellyfish','cracking-shell':'pixelfx-spawn-egg-hatch','converging-rays':'pixelfx-holy-holy-pillar','etching-splash':'pixelfx-nature-acid-splash','branching-glass':'pixelfx-lightning-plasma-ball','orbiting-runes':'pixelfx-arcane-rune-circle','rolling-miasma':'pixelfx-nature-poison-cloud','banked-coals':'pixelfx-fire-brazier','lifting-stones':'pixelfx-scifi-tractor-beam','clear-current':'pixelfx-water-water-orb','flickering-soul':'pixelfx-fire-spirit-flame','pulse-reactor':'pixelfx-scifi-energy-core','falling-beads':'pixelfx-water-fountain','thorn-lash':'pixelfx-nature-vine-whip','bent-starlight':'pixelfx-shadow-black-hole','rising-wings':'pixelfx-holy-resurrection','trailing-stars':'pixelfx-arcane-star-fall','shattered-dial':'pixelfx-arcane-time-stop','coiling-tendrils':'pixelfx-shadow-shadow-tendrils','drifting-feathers':'pixelfx-holy-feather-burst','pearl-corona':'pixelfx-shadow-eclipse','orbiting-skulls':'pixelfx-shadow-necro-skulls','bursting-oil':'pixelfx-nature-toxic-puddle','inward-spiral':'pixelfx-water-whirlpool','cascading-foam':'pixelfx-water-waterfall','forked-storm':'pixelfx-lightning-storm-cloud','spiral-gate':'pixelfx-portal','locking-grasp':'pixelfx-shadow-grasping-hands','luminous-spores':'pixelfx-nature-spore-burst','petal-light':'pixelfx-nature-healing-bloom','curling-void':'pixelfx-shadow-dark-explosion','mist-crown':'pixelfx-water-geyser','faceted-fall':'pixelfx-ice-icicle-fall','wind-and-stone':'pixelfx-nature-tornado','golden-impact':'pixelfx-impacts-ground-slam','runic-pillar':'pixelfx-arcane-magic-circle-cast'}[edition];
    if(redraw){
      assert.equal(id,redraw);
      assert.deepEqual(ids.filter(key=>listed.editions(key).includes(edition)||listed.drafts(key).includes(edition)),[redraw]);
      continue;
    }
    const parts=combined[edition];
    if(!parts){
      const {source}=upstreamBundles.find(b=>b.id===id)??{},mine=[...confirmed,...reviewed].filter(([key,list])=>!whole(key)&&list.includes(edition)).map(([key])=>key.split('#')[0]);
      assert.ok(source&&new Set(mine).size===1&&id.endsWith(mine[0].split('/')[1]),id+' '+edition+' '+mine);
      continue;
    }
    assert.equal(parts[0],id,edition);
  }
  for(const [edition,[id,parts]] of Object.entries(combined)){
    assert.ok(allowed(id).includes(edition),edition);
    assert.equal(ids.filter(other=>listed.editions(other).includes(edition)||listed.drafts(other).includes(edition)).join(),id,edition);
    assert.ok(Object.keys(parts).length===(ofThree.includes(edition)?3:2)&&new Set(Object.keys(parts).map(key=>key.split('#')[0])).size===1);
    for(const [layer,version] of Object.entries(parts)){
      assert.ok([...listed.editions(layer),...listed.drafts(layer)].includes(version),edition+' '+layer+' '+version);
      assert.ok([...listed.editions(id),...listed.drafts(id)].includes(version),edition+' '+id+' '+version);
    }
  }
});

test('one wrong version in a list, one that is missing and one in the wrong list are all found',()=>{
  // The lists themselves stay as they are. Each case is a copy with one mistake.
  const cases=[];
  const change=(id,kind,list)=>cases.push([id,{...listed,[kind]:key=>key===id?list:listed[kind](key)}]);
  for(const id of ids){
    if(!allowed(id).length)continue;
    const now={editions:listed.editions(id),drafts:listed.drafts(id)};
    for(const kind of ['editions','drafts']){
      for(const edition of every)if(!allowed(id).includes(edition))change(id,kind,[...now[kind],edition]);
      for(const edition of now[kind])change(id,kind,now[kind].filter(v=>v!==edition));
    }
    for(const edition of now.drafts)cases.push([id,{editions:key=>key===id?[...now.editions,edition]:listed.editions(key),drafts:key=>key===id?now.drafts.filter(v=>v!==edition):listed.drafts(key)}]);
    // One that is confirmed put back among the drafts, one that stands in both lists, and one twice.
    for(const edition of now.editions)cases.push([id,{editions:key=>key===id?now.editions.filter(v=>v!==edition):listed.editions(key),drafts:key=>key===id?[...now.drafts,edition]:listed.drafts(key)}]);
    for(const [from,to] of [['editions','drafts'],['drafts','editions'],['editions','editions'],['drafts','drafts']])for(const edition of now[from])change(id,to,[...now[to],edition]);
  }
  assert.ok(cases.length>18000,String(cases.length));
  for(const [id,lists] of cases)assert.ok(wrong(id,lists).length>0,id);
  // The one that the tests of the bundles did not notice: the fire and the smoke of the
  // missile at the blast on the ground. Looked for among all ids it is the only mistake.
  const blast='pixelfx-small-explosion',lists={...listed,drafts:id=>id===blast?[...listed.drafts(id),'flung-fire-trail']:listed.drafts(id)};
  assert.deepEqual(ids.flatMap(id=>wrong(id,lists)),[blast+': '+[...listed.drafts(blast),'flung-fire-trail']+' | '+listed.drafts(blast)]);
  // The versions of two explosions and of two smokes inside another layer, taken for each other.
  for(const [id,edition] of [['lightning/charge-up#stroke','clapped-bolts-lit'],['pixelfx-lightning-tesla-coil','climbing-arc-lit'],['lightning/thunderclap#crackle','clinging-sparks'],['scifi/emp-blast#stroke-arc','crawling-arcs-dying-charge'],['pixelfx-plasma-explosion','crawling-arcs'],['lightning/zap-hit#stroke','gripping-arc-lit-contact-wisp'],
    ['pixelfx-explosions-grenade','drum-fire-smoke'],['pixelfx-explosions-barrel-explosion','spitting-fire'],['explosions/big-explosion#fire','spitting-fire'],['explosions/big-explosion#fire','rolling-fire'],['fire/flame-pillar#pixels','streaming-fire'],['fire/fire-breath#fire-puff','licking-breath'],['pixelfx-fire-fire-breath','torn-column'],
    
    ['explosions/big-explosion#smoke','rolling-fire'],['nature/thorns#sim-dust','landing-dust'],['pixelfx-ice-frost-nova','broken-chill'],['pixelfx-explosions-dirt-explosion','trail-dust-sunken'],['explosions/firework-burst#sim-vapour','hung-haze'],
    ['pixelfx-shadow-shadow-flames','driven-smoke'],['scifi/jetpack#solid','violet-wisps']]){
    assert.throws(()=>validateEdition(id,edition),/그림 버전|edition/,id+' '+edition);
    const lists={...listed,drafts:key=>key===id?[...listed.drafts(key),edition]:listed.drafts(key)};
    assert.deepEqual(ids.flatMap(key=>wrong(key,lists)).map(line=>line.split(': ')[0]),[id]);
  }
});
